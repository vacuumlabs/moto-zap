import { u256 } from '@btc-vision/as-bignum/assembly';
import { SafeMath } from '@btc-vision/btc-runtime/runtime';

const BPS = u256.fromU32(1000); // bps is 1000
const SWAP_FEE_BPS = u256.fromU32(3); // swap fee is 0.3%
const STAKING_FEE_BPS = u256.fromU32(2); // staking fee is 0.2%
const SWAP_FEE_NUMERATOR = SafeMath.sub(BPS, SWAP_FEE_BPS); // 997
const STAKING_FEE_NUMERATOR = SafeMath.sub(BPS, STAKING_FEE_BPS); // 998

/**
 * Calculates the amount of tokens received after a swap.
 *
 * Uniswap V2 output formula:
 * ⌊amountIn * 997 * reserveOut / (reserveIn * 1000 + amountIn * 997)⌋
 *
 * Motoswap additionally applies a staking fee to the swap output,
 * so the final received amount is:
 *
 * swapAmountOut =
 *    ⌊ ⌊ amountIn * 997 * reserveOut / (reserveIn * 1000 + amountIn * 997) ⌋ * 998 / 1000 ⌋
 */
export function calculateSwapAmountOut(amountIn: u256, reserveIn: u256, reserveOut: u256): u256 {
    const amountInWithFee = SafeMath.mul(amountIn, SWAP_FEE_NUMERATOR);
    const outNumerator = SafeMath.mul(amountInWithFee, reserveOut);
    const outDenominator = SafeMath.add(SafeMath.mul(reserveIn, BPS), amountInWithFee);
    const rawAmountOut = SafeMath.div(outNumerator, outDenominator);
    return SafeMath.div(SafeMath.mul(rawAmountOut, STAKING_FEE_NUMERATOR), BPS);
}

/**
 * Calculates the optimal swapAmountIn for a single-sided zap-in.
 *
 * We swap x from amountIn so the remaining tokens match the pool ratio
 * after the swap:
 *   (amountIn − x) / amountOut(x) = (reserveIn + x) / (reserveOut − rawOut(x))
 *
 * Swap output:
 *   rawOut(x)   = ⌊ x * 997 * reserveOut / (reserveIn * 1000 + x * 997) ⌋
 *   amountOut(x) = ⌊ rawOut(x) * 998 / 1000 ⌋
 *
 * Staking fee leaves the pool, so:
 *   reserveIn'  = reserveIn + x
 *   reserveOut' = reserveOut − rawOut(x)
 *
 * Substituting and simplifying (reserveOut cancels), we get the quadratic:
 *   A·x² + reserveIn·B·x − reserveIn·F·amountIn = 0
 *
 * , where:
 *   F = BPS²
 *   A = SWAP_FEE_NUMERATOR * STAKING_FEE_NUMERATOR
 *   B = F + A
 *
 * Taking the positive root:
 *   x = ( √( reserveIn * (4·F·A·amountIn + B²·reserveIn) ) − reserveIn·B ) / (2·A)
 */
export function calculateZapInSwapAmount(amountIn: u256, reserveIn: u256): u256 {
    const F = SafeMath.mul(BPS, BPS);
    const A = SafeMath.mul(SWAP_FEE_NUMERATOR, STAKING_FEE_NUMERATOR);
    const B = SafeMath.add(F, A);
    const fourF2A = SafeMath.shl(SafeMath.mul(F, A), 2);
    const reserveIn2B = SafeMath.mul(reserveIn, B);
    const radicand = SafeMath.mul(
        reserveIn,
        SafeMath.add(SafeMath.mul(fourF2A, amountIn), SafeMath.mul(reserveIn2B, B)),
    );
    const sqrtPart = SafeMath.sqrt(radicand);
    const numerator = SafeMath.sub(sqrtPart, reserveIn2B);
    const denominator = SafeMath.shl(A, 1);
    return SafeMath.div(numerator, denominator);
}
