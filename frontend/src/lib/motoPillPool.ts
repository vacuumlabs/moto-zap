import * as bitcoinNetworks from '@btc-vision/bitcoin/networks';
import { Address } from '@btc-vision/transaction';
import { JSONRpcProvider } from 'opnet';
import { MOTO_TOKEN_ADDRESS, MotoswapPoolClient, PILL_TOKEN_ADDRESS } from 'common';
import { fetchTokenMetadata } from '@/lib/fetchTokenMetadata';
import type { Pool } from '@/types/pools';

/** OPNet testnet network from @btc-vision/bitcoin (use subpath for browser compatibility). */
const opnetTestnet = bitcoinNetworks.opnetTestnet;

const DEFAULT_RPC_URL = 'https://testnet.opnet.org';
const ZERO_ADDRESS_HEX = '0x0000000000000000000000000000000000000000000000000000000000000000';

function ensureRpcUrl(url: unknown): string {
    if (typeof url === 'string' && url.length > 0) return url;
    return DEFAULT_RPC_URL;
}

/** Create a JSON RPC provider and network for contract calls (e.g. zap in). */
export function getOpnetProvider(rpcUrl?: string): JSONRpcProvider {
    const url = ensureRpcUrl(rpcUrl);
    return new JSONRpcProvider({
        url: url,
        network: opnetTestnet,
    });
}

/** Module-level cache so getPoolInfo can resolve by pool address without re-fetching. */
let cachedPool: Pool | null = null;

/**
 * Build the single MOTO/PILL pool: fetches pool address from factory,
 * reserves from pool, and token metadata (name, symbol, decimals, icon) from OP20 contracts.
 * Uses placeholder BTC prices for add-liquidity preview.
 */
export async function getMotoPillPool(rpcUrl?: string): Promise<Pool> {
    if (cachedPool) {
        return cachedPool;
    }

    const url = ensureRpcUrl(rpcUrl);
    const provider = getOpnetProvider(url);
    const caller = Address.fromString(ZERO_ADDRESS_HEX, ZERO_ADDRESS_HEX);

    const poolClient = new MotoswapPoolClient({
        provider,
        caller,
    });

    const motoAddress = Address.fromString(MOTO_TOKEN_ADDRESS, MOTO_TOKEN_ADDRESS);
    const pillAddress = Address.fromString(PILL_TOKEN_ADDRESS, PILL_TOKEN_ADDRESS);

    const poolAddress = await poolClient.getPoolAddress(motoAddress, pillAddress);
    const poolAddressStr = poolAddress.toString();

    const [reserves, motoMeta, pillMeta] = await Promise.all([
        poolClient.getPoolReserves(poolAddress),
        fetchTokenMetadata(MOTO_TOKEN_ADDRESS, provider, caller),
        fetchTokenMetadata(PILL_TOKEN_ADDRESS, provider, caller),
    ]);

    // AMM convention: token0 < token1 by address. 0xb09f... (PILL) < 0xfd44... (MOTO).
    const token0 = {
        address: PILL_TOKEN_ADDRESS,
        name: pillMeta.name,
        symbol: pillMeta.symbol,
        decimals: pillMeta.decimals,
        logoURI: pillMeta.logoURI,
    };
    const token1 = {
        address: MOTO_TOKEN_ADDRESS,
        name: motoMeta.name,
        symbol: motoMeta.symbol,
        decimals: motoMeta.decimals,
        logoURI: motoMeta.logoURI,
    };

    const pool: Pool = {
        address: poolAddressStr,
        token0,
        token1,
        reserve0: reserves.reserve0.toString(),
        reserve1: reserves.reserve1.toString(),
        token0BtcPrice: '0.00005',
        token1BtcPrice: '0.000025',
    };

    cachedPool = pool;
    return pool;
}

/**
 * Return the cached MOTO/PILL pool if already loaded, or null.
 * Used by getPoolInfo to resolve by id without forcing a fetch.
 */
export function getCachedMotoPillPool(): Pool | null {
    return cachedPool;
}

/**
 * Clear the cached pool (e.g. when switching network or for tests).
 */
export function clearMotoPillPoolCache(): void {
    cachedPool = null;
}
