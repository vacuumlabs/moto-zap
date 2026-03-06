import { networks } from '@btc-vision/bitcoin';
import { Address, AddressTypes, MLDSASecurityLevel, Mnemonic } from '@btc-vision/transaction';
import { MotoswapPoolClient } from 'common';
import { JSONRpcProvider, type TransactionParameters } from 'opnet';

export interface ZapInOptions {
    tokenA: string;
    tokenB: string;
    amountIn: string;
    direction: 'a_to_b' | 'b_to_a';
    caller: string;
    rpcUrl: string;
    network: 'testnet' | 'regtest';
}

export async function calculateZapIn({
    tokenA,
    tokenB,
    amountIn: amountInStr,
    direction: aToBDirection,
    caller,
    rpcUrl,
    network: networkName,
}: ZapInOptions): Promise<void> {
    const tokenAAddress = Address.fromString(tokenA);
    const tokenBAddress = Address.fromString(tokenB);
    const callerAddress = Address.fromString(caller);
    const amountToLock = BigInt(amountInStr);
    const network = networkName === 'testnet' ? networks.opnetTestnet : networks.regtest;
    const provider = new JSONRpcProvider({
        url: rpcUrl,
        network,
    });

    const poolClient = new MotoswapPoolClient({
        provider,
        caller: callerAddress,
    });
    const poolAddress = await poolClient.getPoolAddress(tokenAAddress, tokenBAddress);
    const token0 = await poolClient.getPoolToken0(poolAddress);
    const tokenAitToken0 = token0.toString() === tokenAAddress.toString();
    const direction = aToBDirection
        ? tokenAitToken0
            ? '0_to_1'
            : '1_to_0'
        : tokenAitToken0
          ? '1_to_0'
          : '0_to_1';
    const zapInResult = await poolClient.calculateZapIn(poolAddress, amountToLock, direction);
    console.info('Calculated zap in', {
        swapAmountIn: zapInResult.swapAmountIn.toString(),
        swapAmountOut: zapInResult.swapAmountOut.toString(),
        addLiquidityAmountIn: zapInResult.addLiquidityAmountIn.toString(),
        addLiquidityAmountOut: zapInResult.addLiquidityAmountOut.toString(),
        shares: zapInResult.shares.toString(),
    });
}

export interface CreateZapInTxOptions {
    tokenA: string;
    tokenB: string;
    amountIn: string;
    direction: 'a_to_b' | 'b_to_a';
    slippage: string;
    mnemonic: string;
    rpcUrl: string;
    network: 'testnet' | 'regtest';
    dryRun: boolean;
}

export async function createZapInTx({
    tokenA,
    tokenB,
    amountIn: amountInStr,
    direction: aToBDirection,
    slippage: slippageStr,
    mnemonic: mnemonicPhrase,
    rpcUrl,
    network: networkName,
    dryRun,
}: CreateZapInTxOptions): Promise<void> {
    const dryRunFlag = dryRun ?? false;
    const tokenAAddress = Address.fromString(tokenA);
    const tokenBAddress = Address.fromString(tokenB);
    const amountIn = BigInt(amountInStr);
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
    const token0 = await poolClient.getPoolToken0(poolAddress);
    const tokenAIsToken0 = token0.toString() === tokenAAddress.toString();
    const direction =
        aToBDirection === 'a_to_b'
            ? tokenAIsToken0
                ? '0_to_1'
                : '1_to_0'
            : tokenAIsToken0
              ? '1_to_0'
              : '0_to_1';

    const zapInCalculationResults = await poolClient.calculateZapIn(
        poolAddress,
        amountIn,
        direction,
    );
    const slippage = BigInt(slippageStr);
    const minLiquidity = (zapInCalculationResults.shares * (100n - slippage)) / 100n;

    console.info('Creating zap in transaction', {
        poolAddress: poolAddress.toString(),
        amountIn: amountIn.toString(),
        expectedShares: zapInCalculationResults.shares.toString(),
        minLiquidity: minLiquidity.toString(),
    });

    const zapInResult = await poolClient.zapIn(
        poolAddress,
        amountIn,
        minLiquidity,
        direction,
        wallet.address,
    );
    if (zapInResult.revert) {
        console.error('Zap in failed:', zapInResult.revert);
        return;
    }
    console.info('Zap-in', {
        lockedAmount: amountIn.toString(),
        expectedLiquidity: zapInCalculationResults.shares.toString(),
        minLiquidity: minLiquidity.toString(),
    });
    if (!dryRunFlag) {
        const txParams: TransactionParameters = {
            signer: wallet.keypair,
            mldsaSigner: wallet.mldsaKeypair,
            refundTo: wallet.p2tr,
            maximumAllowedSatToSpend: 20000n,
            feeRate: 5,
            network,
        };
        const receipt = await zapInResult.sendTransaction(txParams);
        console.info(`Zap in transaction ${receipt.transactionId} sent`);
    }
}
