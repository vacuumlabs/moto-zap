import { networks } from '@btc-vision/bitcoin';
import { Address, AddressTypes, MLDSASecurityLevel, Mnemonic } from '@btc-vision/transaction';
import { MotoswapPoolClient } from 'common';
import { JSONRpcProvider, type TransactionParameters } from 'opnet';

export interface AddLiquidityOptions {
    tokenA: string;
    tokenB: string;
    amountA?: string;
    amountB?: string;
    slippage: string;
    mnemonic: string;
    rpcUrl: string;
    network: 'testnet' | 'regtest';
    dryRun: boolean;
}

export async function createAddLiquidityTx({
    tokenA,
    tokenB,
    amountA: amountAStr,
    amountB: amountBStr,
    slippage: slippageStr,
    mnemonic: mnemonicPhrase,
    rpcUrl,
    network: networkName,
    dryRun,
}: AddLiquidityOptions): Promise<void> {
    const tokenAAddress = Address.fromString(tokenA);
    const tokenBAddress = Address.fromString(tokenB);
    if (!amountAStr && !amountBStr) {
        console.error('Either amountA or amountB must be provided');
        return;
    }
    const network = networkName === 'testnet' ? networks.opnetTestnet : networks.regtest;
    const provider = new JSONRpcProvider({
        url: rpcUrl,
        network,
    });
    const mnemonic = new Mnemonic(mnemonicPhrase, '', network, MLDSASecurityLevel.LEVEL2);
    const wallet = mnemonic.deriveOPWallet(AddressTypes.P2TR, 0);

    const poolClient = new MotoswapPoolClient({
        provider,
        caller: wallet.address,
    });
    const poolAddress = await poolClient.getPoolAddress(tokenAAddress, tokenBAddress);
    const [token0, reserves] = await Promise.all([
        poolClient.getPoolToken0(poolAddress),
        poolClient.getPoolReserves(poolAddress),
    ]);
    const reserveA =
        token0.toString() === tokenAAddress.toString() ? reserves.reserve0 : reserves.reserve1;
    const reserveB =
        token0.toString() === tokenBAddress.toString() ? reserves.reserve0 : reserves.reserve1;
    let amountADesired = amountAStr ? BigInt(amountAStr) : undefined;
    let amountBDesired = amountBStr ? BigInt(amountBStr) : undefined;
    if (!amountADesired && amountBDesired !== undefined) {
        amountADesired = await poolClient.quote(amountBDesired, reserveB, reserveA);
    }
    if (!amountBDesired && amountADesired !== undefined) {
        amountBDesired = await poolClient.quote(amountADesired, reserveA, reserveB);
    }
    if (amountADesired === undefined || amountBDesired === undefined) {
        console.error('Could not resolve amountA/amountB');
        return;
    }

    const slippage = BigInt(slippageStr);
    const amountAMin = (amountADesired * (100n - slippage)) / 100n;
    const amountBMin = (amountBDesired * (100n - slippage)) / 100n;
    const addLiquidityResult = await poolClient.addLiquidity(
        tokenAAddress,
        tokenBAddress,
        amountADesired,
        amountBDesired,
        amountAMin,
        amountBMin,
        wallet.address,
    );
    if (addLiquidityResult.revert) {
        console.error('Add liquidity failed:', addLiquidityResult.revert);
        return;
    }
    const { amountA, amountB, liquidity } = addLiquidityResult.properties;
    console.info('Creating add liquidity transaction', {
        amountA: amountA.toString(),
        amountB: amountB.toString(),
        minAmountA: amountAMin.toString(),
        minAmountB: amountBMin.toString(),
        liquidityShares: liquidity.toString(),
    });
    if (!dryRun) {
        const txParams: TransactionParameters = {
            signer: wallet.keypair,
            mldsaSigner: wallet.mldsaKeypair,
            refundTo: wallet.p2tr,
            maximumAllowedSatToSpend: 20000n,
            feeRate: 100,
            network,
        };
        const sendAddLiquidityTx = await addLiquidityResult.sendTransaction(txParams);
        console.info(`Add liquidity transaction ${sendAddLiquidityTx.transactionId} sent`);
    }
}
