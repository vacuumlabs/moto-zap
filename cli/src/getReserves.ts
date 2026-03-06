import { networks } from '@btc-vision/bitcoin';
import { Address } from '@btc-vision/transaction';
import { MotoswapPoolClient } from 'common';
import { JSONRpcProvider } from 'opnet';

export interface GetReservesOptions {
    tokenA: string;
    tokenB: string;
    caller: string;
    rpcUrl: string;
    network: 'testnet' | 'regtest';
}

export async function getReserves({
    tokenA,
    tokenB,
    caller,
    rpcUrl,
    network: networkName,
}: GetReservesOptions): Promise<void> {
    const network = networkName === 'testnet' ? networks.opnetTestnet : networks.regtest;
    const provider = new JSONRpcProvider({
        url: rpcUrl,
        network,
    });
    const poolClient = new MotoswapPoolClient({
        provider,
        caller: Address.fromString(caller),
    });
    const poolAddress = await poolClient.getPoolAddress(
        Address.fromString(tokenA),
        Address.fromString(tokenB),
    );
    const [token0, token1, reserves] = await Promise.all([
        poolClient.getPoolToken0(poolAddress),
        poolClient.getPoolToken1(poolAddress),
        poolClient.getPoolReserves(poolAddress),
    ]);
    console.info('Reserves:', {
        token0: {
            address: token0.toString(),
            reserve: reserves.reserve0.toString(),
        },
        token1: {
            address: token1.toString(),
            reserve: reserves.reserve1.toString(),
        },
    });
}
