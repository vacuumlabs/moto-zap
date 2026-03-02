import { networks } from '@btc-vision/bitcoin';
import { Address, AddressTypes, MLDSASecurityLevel, Mnemonic } from '@btc-vision/transaction';
import { MotoswapPoolClient } from 'common';
import { JSONRpcProvider, type TransactionParameters } from 'opnet';

export interface SwapOptions {
    tokenA: string;
    tokenB: string;
    amountIn: string;
    amountOutMin: string;
    direction: 'a_to_b' | 'b_to_a';
    mnemonic: string;
    rpcUrl: string;
    network: 'testnet' | 'regtest';
    dryRun: boolean;
}

export async function createSwapTx({
    tokenA,
    tokenB,
    amountIn: amountInStr,
    amountOutMin: amountOutMinStr,
    direction: aToBDirection,
    mnemonic: mnemonicPhrase,
    rpcUrl,
    network: networkName,
    dryRun,
}: SwapOptions): Promise<void> {
    const tokenAAddress = Address.fromString(tokenA);
    const tokenBAddress = Address.fromString(tokenB);
    const amountIn = BigInt(amountInStr);
    const amountOutMin = BigInt(amountOutMinStr);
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
    const tokenAitToken0 = token0.toString() === tokenAAddress.toString();
    const direction =
        aToBDirection === 'a_to_b'
            ? tokenAitToken0
                ? '0_to_1'
                : '1_to_0'
            : tokenAitToken0
              ? '1_to_0'
              : '0_to_1';
    const outAmount = await poolClient.getAmountOut(poolAddress, amountIn, direction);
    if (outAmount < amountOutMin) {
        console.error('Amount out is less than minimum amount out');
        return;
    }
    console.info('Creating swap transaction', {
        poolAddress: poolAddress.toString(),
        amountIn: amountIn.toString(),
        expectedOutAmount: outAmount.toString(),
        amountOutMin: amountOutMin.toString(),
    });
    const swap = await poolClient.swap(
        poolAddress,
        BigInt(amountIn),
        BigInt(amountOutMin),
        direction,
        wallet.address,
    );
    if (swap.revert) {
        console.error('Swap failed:', swap.revert);
        return;
    }
    if (!dryRun) {
        const txParams: TransactionParameters = {
            signer: wallet.keypair,
            mldsaSigner: wallet.mldsaKeypair,
            refundTo: wallet.p2tr,
            maximumAllowedSatToSpend: 20000n,
            feeRate: 100,
            network,
        };
        const sendSwapTx = await swap.sendTransaction(txParams);
        console.info(`Swap transaction ${sendSwapTx.transactionId} sent`);
    }
}
