import {
    Blockchain,
    BytesWriter,
    encodeSelector,
    SELECTOR_BYTE_LENGTH,
    Address,
    Selector,
    ADDRESS_BYTE_LENGTH,
    U256_BYTE_LENGTH,
    U32_BYTE_LENGTH,
} from '@btc-vision/btc-runtime/runtime';
import { u256 } from '@btc-vision/as-bignum/assembly';

export const getReservesSignature = 'getReserves()';
export const token0Signature = 'token0()';
export const token1Signature = 'token1()';
export const swapSignature = 'swap(uint256,uint256,address,bytes)';
export const mintSignature = 'mint(address)';

export class GetReservesResult {
    public reserve0: u256;
    public reserve1: u256;
    public blockTimestampLast: u64;

    constructor(reserve0: u256, reserve1: u256, blockTimestampLast: u64) {
        this.reserve0 = reserve0;
        this.reserve1 = reserve1;
        this.blockTimestampLast = blockTimestampLast;
    }
}

export class PoolHelper {
    public static getReservesSelector(): Selector {
        return encodeSelector(getReservesSignature);
    }

    public static token0Selector(): Selector {
        return encodeSelector(token0Signature);
    }

    public static token1Selector(): Selector {
        return encodeSelector(token1Signature);
    }

    public static swapSelector(): Selector {
        return encodeSelector(swapSignature);
    }

    public static mintSelector(): Selector {
        return encodeSelector(mintSignature);
    }

    public static getReserves(pool: Address): GetReservesResult {
        const calldata = new BytesWriter(SELECTOR_BYTE_LENGTH);
        calldata.writeSelector(PoolHelper.getReservesSelector());
        const response = Blockchain.call(pool, calldata);
        const responseData = response.data;
        return new GetReservesResult(
            responseData.readU256(),
            responseData.readU256(),
            responseData.readU64(),
        );
    }

    public static token0(pool: Address): Address {
        const calldata = new BytesWriter(SELECTOR_BYTE_LENGTH);
        calldata.writeSelector(PoolHelper.token0Selector());
        const response = Blockchain.call(pool, calldata);
        const responseData = response.data;
        return responseData.readAddress();
    }

    public static token1(pool: Address): Address {
        const calldata = new BytesWriter(SELECTOR_BYTE_LENGTH);
        calldata.writeSelector(PoolHelper.token1Selector());
        const response = Blockchain.call(pool, calldata);
        const responseData = response.data;
        return responseData.readAddress();
    }

    public static swap(
        pool: Address,
        amount0Out: u256,
        amount1Out: u256,
        to: Address,
        data: Uint8Array,
    ): void {
        const calldata = new BytesWriter(
            SELECTOR_BYTE_LENGTH +
                U256_BYTE_LENGTH +
                U256_BYTE_LENGTH +
                ADDRESS_BYTE_LENGTH +
                U32_BYTE_LENGTH + // data length
                data.length,
        );
        calldata.writeSelector(PoolHelper.swapSelector());
        calldata.writeU256(amount0Out);
        calldata.writeU256(amount1Out);
        calldata.writeAddress(to);
        calldata.writeBytesWithLength(data);
        Blockchain.call(pool, calldata);
    }

    public static mint(pool: Address, to: Address): u256 {
        const calldata = new BytesWriter(SELECTOR_BYTE_LENGTH + ADDRESS_BYTE_LENGTH);
        calldata.writeSelector(PoolHelper.mintSelector());
        calldata.writeAddress(to);
        const response = Blockchain.call(pool, calldata);
        return response.data.readU256();
    }
}
