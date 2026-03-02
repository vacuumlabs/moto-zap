import { u256 } from '@btc-vision/as-bignum/assembly/integer/u256';
import { BytesWriter, NetEvent, U256_BYTE_LENGTH } from '@btc-vision/btc-runtime/runtime';

@final
export class ZapInExecutedEvent extends NetEvent {
    constructor(swapAmountIn: u256, amountOut: u256, liquidity: u256) {
        const data: BytesWriter = new BytesWriter(U256_BYTE_LENGTH * 3);
        data.writeU256(swapAmountIn);
        data.writeU256(amountOut);
        data.writeU256(liquidity);
        super('ZapInExecuted', data);
    }
}
