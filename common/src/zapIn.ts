import { BASIS_POINTS, STAKING_FEE_BPS, SWAP_FEE_BPS } from './constants.js';
import { isqrt } from './utils.js';

/**
 * Pure zap-in calculation (no RPC). Given amountIn of the "in" token and pool reserves,
 * returns how much is swapped and how much is added as liquidity for each side.
 * Matches the logic used in MotoswapPoolClient.calculateZapIn and the ZapIn contract.
 */
export function calculateZapInAmounts(
    amountIn: bigint,
    reserveIn: bigint,
    reserveOut: bigint,
): {
    swapAmountIn: bigint;
    swapAmountOut: bigint;
    addLiquidityAmountIn: bigint;
    addLiquidityAmountOut: bigint;
} {
    if (reserveIn === 0n || reserveOut === 0n) {
        return {
            swapAmountIn: 0n,
            swapAmountOut: 0n,
            addLiquidityAmountIn: amountIn,
            addLiquidityAmountOut: 0n,
        };
    }

    const swapFeeNumerator = BASIS_POINTS - SWAP_FEE_BPS;
    const stakingFeeNumerator = BASIS_POINTS - STAKING_FEE_BPS;
    const basisPointsSquared = BASIS_POINTS * BASIS_POINTS;

    const A = swapFeeNumerator * stakingFeeNumerator;
    const B = basisPointsSquared + A;
    const fourF2A = 4n * basisPointsSquared * A;

    const radicand = reserveIn * (fourF2A * amountIn + B * B * reserveIn);
    const sqrtPart = isqrt(radicand);
    const numerator = sqrtPart - reserveIn * B;
    const denominator = 2n * A;
    const swapAmountIn = numerator / denominator;

    const amountInWithFee = swapAmountIn * swapFeeNumerator;
    const outNumerator = amountInWithFee * reserveOut;
    const outDenominator = reserveIn * BASIS_POINTS + amountInWithFee;
    const rawAmountOut = outNumerator / outDenominator;
    const swapAmountOut = (rawAmountOut * stakingFeeNumerator) / BASIS_POINTS;

    const addLiquidityAmountIn = amountIn - swapAmountIn;
    const addLiquidityAmountOut = swapAmountOut;

    return {
        swapAmountIn,
        swapAmountOut,
        addLiquidityAmountIn,
        addLiquidityAmountOut,
    };
}
