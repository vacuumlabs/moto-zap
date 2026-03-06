/**
 * Integer square root (floor)
 */
export function isqrt(n: bigint): bigint {
    if (n < 0n) throw new Error('isqrt only supports non-negative values');
    if (n < 2n) return n;

    let x0 = n;
    let x1 = (x0 + n / x0) >> 1n;

    while (x1 < x0) {
        x0 = x1;
        x1 = (x0 + n / x0) >> 1n;
    }

    return x0;
}
