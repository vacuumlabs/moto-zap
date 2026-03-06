import { getCachedMotoPillPool } from '@/lib/motoPillPool';
import type { Pool } from '@/types/pools';

/**
 * Resolves pool by address. Returns the MOTO/PILL pool when id matches
 * the cached pool's address (from getMotoPillPool). Call getMotoPillPool()
 * first (e.g. on Pools page load) to populate the cache.
 */
export function getPoolInfo(poolAddress: string): Pool | undefined {
    const normalized = poolAddress?.trim().toLowerCase();
    if (!normalized) return undefined;

    const cached = getCachedMotoPillPool();
    if (!cached) return undefined;

    return cached.address.toLowerCase() === normalized ? cached : undefined;
}
