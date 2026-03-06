export type Token = {
    address: string;
    name: string;
    symbol: string;
    decimals: number;
    logoURI: string;
};

export type Pool = {
    address: string;
    token0: Token;
    token1: Token;
    /** Reserve of token0 in token units (for ratio display / add liquidity calc) */
    reserve0?: string;
    /** Reserve of token1 in token units */
    reserve1?: string;
    /** Mock: BTC per 1 token0 (for "BTC amount" → token amounts) */
    token0BtcPrice?: string;
    /** Mock: BTC per 1 token1 */
    token1BtcPrice?: string;
};
