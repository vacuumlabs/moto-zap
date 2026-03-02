import { Address } from '@btc-vision/transaction';
import { CallResult, OPNetEvent, IOP_NETContract } from 'opnet';

// ------------------------------------------------------------------
// Event Definitions
// ------------------------------------------------------------------
export type ZapInExecutedEvent = {
    readonly swapAmountIn: bigint;
    readonly amountOut: bigint;
    readonly liquidity: bigint;
};

// ------------------------------------------------------------------
// Call Results
// ------------------------------------------------------------------

/**
 * @description Represents the result of the zapIn function call.
 */
export type ZapIn = CallResult<
    {
        liquidity: bigint;
    },
    OPNetEvent<ZapInExecutedEvent>[]
>;

// ------------------------------------------------------------------
// IZapIn
// ------------------------------------------------------------------
export interface IZapIn extends IOP_NETContract {
    zapIn(
        poolAddress: Address,
        amountIn: bigint,
        minLiquidity: bigint,
        direction_0to1: boolean,
        to: Address,
        deadline: bigint,
    ): Promise<ZapIn>;
}
