'use client';

import type React from 'react';
import type { Pool } from '@/types/pools';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { TokenLogo } from '@/components/TokenLogo';
import { useWalletConnect } from '@btc-vision/walletconnect';
import { Address, TransactionFactory } from '@btc-vision/transaction';
import { getContract, OP_20_ABI } from 'opnet';
import type { IOP20Contract, TransactionParameters } from 'opnet';
import {
    calculateZapInAmounts,
    type IZapInContract,
    ZAP_IN_CONTRACT_ADDRESS,
    ZapInAbi,
} from 'common';
import { getOpnetProvider } from '@/lib/motoPillPool';
import { Droplets, Loader2 } from 'lucide-react';

/** OP20 "infinite" allowance (uint256.max) so user approves once; contract does not decrement it. */
const INFINITE_ALLOWANCE =
    115792089237316195423570985008687907853269984665640564039457584007913129639935n;

export function formatTokenAmount(amount: bigint, decimals: number): string {
    if (amount === 0n) return '0';
    const str = amount.toString().padStart(decimals + 1, '0');
    const intPart = str.slice(0, -decimals) || '0';
    const fracPart = str.slice(-decimals).replace(/0+$/, '');
    if (fracPart === '') return intPart;
    const intFormatted = BigInt(intPart).toLocaleString();
    return `${intFormatted}.${fracPart.slice(0, 8)}`;
}

function parseInputToBigInt(input: string, decimals: number): bigint {
    const s = input.replace(/,/g, '').trim();
    if (!s || isNaN(Number(s))) return 0n;

    const [intStr, fracStr = ''] = s.split('.');
    const paddedFrac = fracStr.padEnd(decimals, '0').slice(0, decimals);

    try {
        return BigInt(intStr + paddedFrac);
    } catch {
        return 0n;
    }
}
type PoolInteractionProps = { pool: Pool };

type TokenChoice = 'token0' | 'token1';

export function PoolInteraction({ pool }: PoolInteractionProps): React.JSX.Element {
    const { walletAddress } = useWalletConnect();
    const [selectedToken, setSelectedToken] = useState<TokenChoice>('token0');
    const [tokenAmount, setTokenAmount] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successTxId, setSuccessTxId] = useState<string | null>(null);
    /** True if allowance tx has been submitted and is pending confirmation. */
    const [allowanceSubmitted, setAllowanceSubmitted] = useState(false);

    const selected = pool[selectedToken];
    const tokenAmountNum = parseInputToBigInt(tokenAmount, selected.decimals);
    const canAdd = tokenAmountNum > 0n;
    const canSubmit = canAdd && Boolean(walletAddress) && !loading;

    const walletNotRegisteredMessage = `Wallet not yet registered on network, or you may have insufficient balance. Receive some ${selected.symbol} (e.g. from a faucet), then try again.`;
    /** Shown when wallet never received BTC (address not found on network). */
    const walletNeverReceivedBtcMessage = `Wallet not yet registered on network, or you may have insufficient balance. Receive some BTC (e.g. from a faucet), then try again.`;

    // Reset wallet-dependent state when wallet/account changes (OPNet frontend best practice)
    useEffect(() => {
        setError(null);
        setSuccessTxId(null);
        setAllowanceSubmitted(false);
    }, [walletAddress]);

    const reserve0 = useMemo(() => BigInt(pool.reserve0 ?? '0'), [pool.reserve0]);
    const reserve1 = useMemo(() => BigInt(pool.reserve1 ?? '0'), [pool.reserve1]);

    const zapIn = useMemo(() => {
        if (tokenAmountNum <= 0n || (reserve0 === 0n && reserve1 === 0n)) return null;
        const reserveIn = selectedToken === 'token0' ? reserve0 : reserve1;
        const reserveOut = selectedToken === 'token0' ? reserve1 : reserve0;
        return calculateZapInAmounts(tokenAmountNum, reserveIn, reserveOut);
    }, [tokenAmountNum, selectedToken, reserve0, reserve1]);

    const amount0 = zapIn
        ? selectedToken === 'token0'
            ? zapIn.addLiquidityAmountIn
            : zapIn.addLiquidityAmountOut
        : 0n;
    const amount1 = zapIn
        ? selectedToken === 'token0'
            ? zapIn.addLiquidityAmountOut
            : zapIn.addLiquidityAmountIn
        : 0n;

    const handleAddLiquidity = useCallback(async (): Promise<void> => {
        if (tokenAmountNum <= 0n) return;
        if (!walletAddress) {
            setError('Connect your wallet first.');
            return;
        }
        setError(null);
        setSuccessTxId(null);
        setLoading(true);
        try {
            const provider = getOpnetProvider();
            const userAddress = await provider.getPublicKeyInfo(walletAddress, false);
            if (!userAddress) {
                setError(walletNeverReceivedBtcMessage);
                return;
            }

            const tokenAddressHex =
                selectedToken === 'token0' ? pool.token0.address : pool.token1.address;
            const tokenAddress = Address.fromString(tokenAddressHex, tokenAddressHex);
            const zapInContractAddress = ZAP_IN_CONTRACT_ADDRESS;

            const txParams: TransactionParameters = {
                signer: null,
                mldsaSigner: null,
                refundTo: walletAddress,
                network: provider.network,
                maximumAllowedSatToSpend: 100_000n,
                feeRate: 100,
            };
            const tokenContract = getContract<IOP20Contract>(
                tokenAddress,
                OP_20_ABI,
                provider,
                provider.network,
                userAddress,
            );

            // Check balance: show "Insufficient MOTO" or "Insufficient PILL" before any tx
            const balanceRes = await tokenContract.balanceOf(userAddress);
            const balance = balanceRes.revert ? 0n : (balanceRes.properties?.balance ?? 0n);
            if (balance < tokenAmountNum) {
                setError(`Insufficient ${selected.symbol}`);
                return;
            } // When allowance is needed we only send approve tx (zap-in would fail until inclusion). When already allowed we only send zap-in.
            const allowanceRes = await tokenContract.allowance(userAddress, zapInContractAddress);
            const needApprove =
                allowanceRes.revert || allowanceRes.properties.remaining < tokenAmountNum;

            if (needApprove && !allowanceSubmitted) {
                // Only send approve tx; do not zap in (allowance needs time to be included).
                // Use infinite allowance so the user only has to approve once.
                const approveSimulation = await tokenContract.increaseAllowance(
                    zapInContractAddress,
                    INFINITE_ALLOWANCE,
                );
                if (approveSimulation.revert) {
                    setError(`Approval failed: ${approveSimulation.revert}`);
                    return;
                }
                await approveSimulation.sendTransaction(txParams);
                setAllowanceSubmitted(true);
            }

            // Allowance sufficient: send only zap-in tx
            const contract = getContract<IZapInContract>(
                zapInContractAddress,
                ZapInAbi as import('opnet').BitcoinInterfaceAbi,
                provider,
                provider.network,
                userAddress,
            );
            const poolAddress = Address.fromString(pool.address, pool.address);
            const direction_0to1 = selectedToken === 'token0';
            const minLiquidity = 0n;
            const currentBlock = await provider.getBlockNumber();
            const deadline = currentBlock + 20n;

            const zapInFunctionName = 'zapIn' as const;
            const zapInArgs: Parameters<IZapInContract[typeof zapInFunctionName]> = [
                poolAddress,
                tokenAmountNum,
                minLiquidity,
                direction_0to1,
                userAddress,
                deadline,
            ];
            if (needApprove) {
                // in this case we cannot simulate the zap-in tx because the allowance tx might not yet be confirmed
                const encoded = contract.encodeCalldata(zapInFunctionName, [...zapInArgs]);

                const utxos = await provider.utxoManager.getUTXOs({
                    address: walletAddress,
                });
                if (!utxos.length) {
                    setError(walletNeverReceivedBtcMessage);
                    return;
                }
                const randomBytes = new Uint8Array(32);
                if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
                    crypto.getRandomValues(randomBytes);
                }
                const transactionFactory = new TransactionFactory();
                const contractAddress = contract.address.toString();
                const interactionResponse = await transactionFactory.signInteraction({
                    from: walletAddress,
                    to: contractAddress,
                    contract: contractAddress,
                    utxos,
                    network: provider.network,
                    feeRate: 100,
                    priorityFee: 0n,
                    gasSatFee: 20_000n,
                    calldata: encoded,
                    randomBytes,
                });
                if (interactionResponse.fundingTransaction) {
                    const broadcastResult = await provider.sendRawTransaction(
                        interactionResponse.fundingTransaction,
                        false,
                    );
                    if (!broadcastResult.success) {
                        setError(broadcastResult.error ?? 'Funding transaction broadcast failed');
                        return;
                    }
                }
                const broadcastResult = await provider.sendRawTransaction(
                    interactionResponse.interactionTransaction,
                    false,
                );
                if (!broadcastResult.success) {
                    setError(broadcastResult.error ?? 'Zap-in transaction broadcast failed');
                    return;
                }
                setSuccessTxId(broadcastResult.result ?? null);
            } else {
                const zapInSimulation = await contract[zapInFunctionName](...zapInArgs);

                if (zapInSimulation.revert) {
                    setError(`Zap in failed: ${zapInSimulation.revert}`);
                    return;
                }
                const receipt = await zapInSimulation.sendTransaction(txParams);
                setSuccessTxId(receipt.transactionId);
            }
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            if (
                message.includes('No valid address content found') ||
                message.includes('getPublicKeysInfoRaw')
            ) {
                setError(walletNotRegisteredMessage);
            } else {
                setError(message);
            }
        } finally {
            setLoading(false);
        }
    }, [
        tokenAmountNum,
        walletAddress,
        pool.address,
        pool.token0.address,
        pool.token1.address,
        selectedToken,
        walletNotRegisteredMessage,
        walletNeverReceivedBtcMessage,
    ]);

    const shortAddress = `${pool.address.slice(0, 6)}…${pool.address.slice(-4)}`;

    return (
        <div className="space-y-8">
            <header>
                <div className="flex items-center gap-4">
                    <div className="flex -space-x-3">
                        <TokenLogo
                            symbol={pool.token0.symbol}
                            logoURI={pool.token0.logoURI}
                            size="md"
                            className="z-10"
                        />
                        <TokenLogo
                            symbol={pool.token1.symbol}
                            logoURI={pool.token1.logoURI}
                            size="md"
                            className="z-0"
                        />
                    </div>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                                {pool.token0.symbol}{' '}
                                <span className="text-muted-foreground font-light mx-1">/</span>{' '}
                                {pool.token1.symbol}
                            </h1>
                            <Badge
                                variant="outline"
                                className="bg-primary/10 text-primary border-primary/20"
                            >
                                Pool
                            </Badge>
                        </div>
                        <p className="font-mono text-sm text-muted-foreground mt-1">
                            {shortAddress}
                        </p>
                    </div>
                </div>
            </header>

            <Card className="border-border bg-background/50 backdrop-blur-sm shadow-[0_0_30px_rgba(231,32,118,0.05)]">
                <CardHeader>
                    <CardTitle className="font-display text-xl uppercase tracking-wider flex items-center gap-2">
                        <Droplets className="h-5 w-5 text-primary" />
                        Zap In
                    </CardTitle>
                    <CardDescription className="font-light text-muted-foreground">
                        Add MOTO or PILL to zap into this pool.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <label className="block text-sm font-display tracking-widest uppercase text-muted-foreground">
                            Token to add
                        </label>
                        <div className="flex rounded-xl border border-border bg-secondary/30 p-1 gap-1">
                            <button
                                type="button"
                                onClick={() => setSelectedToken('token0')}
                                className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-3 px-4 font-display font-bold transition-all ${
                                    selectedToken === 'token0'
                                        ? 'bg-primary text-primary-foreground shadow-md'
                                        : 'bg-transparent text-muted-foreground hover:text-foreground hover:bg-background/50'
                                }`}
                            >
                                <TokenLogo
                                    symbol={pool.token0.symbol}
                                    logoURI={pool.token0.logoURI}
                                    size="sm"
                                    className="h-8 w-8 shrink-0"
                                />
                                {pool.token0.symbol}
                            </button>
                            <button
                                type="button"
                                onClick={() => setSelectedToken('token1')}
                                className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-3 px-4 font-display font-bold transition-all ${
                                    selectedToken === 'token1'
                                        ? 'bg-primary text-primary-foreground shadow-md'
                                        : 'bg-transparent text-muted-foreground hover:text-foreground hover:bg-background/50'
                                }`}
                            >
                                <TokenLogo
                                    symbol={pool.token1.symbol}
                                    logoURI={pool.token1.logoURI}
                                    size="sm"
                                    className="h-8 w-8 shrink-0"
                                />
                                {pool.token1.symbol}
                            </button>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label
                            htmlFor="token-amount"
                            className="block text-sm font-display tracking-widest uppercase text-muted-foreground"
                        >
                            Amount ({selected.symbol})
                        </label>
                        <div className="relative">
                            <Input
                                id="token-amount"
                                type="text"
                                inputMode="decimal"
                                placeholder="0.00"
                                value={tokenAmount}
                                onChange={(e) => setTokenAmount(e.target.value)}
                                className="h-14 bg-secondary/50 border-border text-xl font-mono focus-visible:ring-primary focus-visible:border-primary pl-4 pr-20"
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 font-display text-sm font-bold text-primary">
                                <TokenLogo
                                    symbol={selected.symbol}
                                    logoURI={selected.logoURI}
                                    size="sm"
                                    className="h-6 w-6 text-xs"
                                />
                                {selected.symbol}
                            </div>
                        </div>
                    </div>

                    {tokenAmountNum > 0n && zapIn && (
                        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 animate-in fade-in slide-in-from-bottom-2 space-y-3">
                            <p className="text-xs font-display font-bold uppercase tracking-widest text-primary">
                                Estimated deposit (zap in)
                            </p>
                            <p className="text-sm text-muted-foreground">
                                Out of {formatTokenAmount(tokenAmountNum, selected.decimals)}{' '}
                                {selected.symbol},{' '}
                                {formatTokenAmount(zapIn.swapAmountIn, selected.decimals)} will be
                                swapped for{' '}
                                {formatTokenAmount(
                                    zapIn.addLiquidityAmountOut,
                                    pool[selectedToken === 'token0' ? 'token1' : 'token0'].decimals,
                                )}{' '}
                                {pool[selectedToken === 'token0' ? 'token1' : 'token0'].symbol}.
                            </p>
                            <div className="flex flex-col gap-3 font-mono text-sm pt-1">
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">
                                        {pool.token0.symbol}
                                    </span>
                                    <span className="text-foreground font-bold">
                                        {formatTokenAmount(amount0, pool.token0.decimals)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">
                                        {pool.token1.symbol}
                                    </span>
                                    <span className="text-foreground font-bold">
                                        {formatTokenAmount(amount1, pool.token1.decimals)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="space-y-1">
                            <p className="text-sm text-destructive font-medium" role="alert">
                                {error}
                            </p>
                        </div>
                    )}
                    {successTxId && (
                        <p className="text-sm text-primary font-medium">
                            Transaction sent: {successTxId}
                        </p>
                    )}

                    <Button
                        type="button"
                        onClick={() => {
                            void handleAddLiquidity();
                        }}
                        disabled={!canSubmit}
                        className="w-full min-w-0 h-14 text-lg font-display tracking-widest uppercase bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_15px_rgba(231,32,118,0.3)] transition-all disabled:opacity-50"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                Sending…
                            </>
                        ) : !walletAddress ? (
                            'Connect wallet to zap in'
                        ) : (
                            'Confirm Zap In'
                        )}
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
