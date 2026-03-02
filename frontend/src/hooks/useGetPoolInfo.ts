'use client';

import { getPoolInfo } from '@/lib/poolInfo';
import type { Pool } from '@/types/pools';
import { useMemo } from 'react';

/**
 * Hook that returns pool info for the given pool address (from mocked pools).
 */
export function useGetPoolInfo(poolAddress: string | undefined): Pool | undefined {
    return useMemo(() => (poolAddress ? getPoolInfo(poolAddress) : undefined), [poolAddress]);
}
