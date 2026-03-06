import {
    Blockchain,
    BytesWriter,
    Calldata,
    OP_NET,
    Revert,
    SafeMath,
    TransferHelper,
    U256_BYTE_LENGTH,
} from '@btc-vision/btc-runtime/runtime';
import { PoolHelper } from './poolHelper';
import { calculateSwapAmountOut, calculateZapInSwapAmount } from './utils';
import { u256 } from '@btc-vision/as-bignum/assembly';
import { ZapInExecutedEvent } from './events/zapInExecuted';

export class ZapIn extends OP_NET {
    constructor() {
        super();
    }

    @method(
        { name: 'poolAddress', type: ABIDataTypes.ADDRESS },
        { name: 'amountIn', type: ABIDataTypes.UINT256 },
        { name: 'minLiquidity', type: ABIDataTypes.UINT256 },
        { name: 'direction_0to1', type: ABIDataTypes.BOOL },
        { name: 'to', type: ABIDataTypes.ADDRESS },
        { name: 'deadline', type: ABIDataTypes.UINT64 },
    )
    @emit('ZapInExecuted')
    @returns({ name: 'liquidity', type: ABIDataTypes.UINT256 })
    public zapIn(calldata: Calldata): BytesWriter {
        const caller = Blockchain.tx.sender;
        const poolAddress = calldata.readAddress();
        const amountIn = calldata.readU256();
        const minLiquidity = calldata.readU256();
        const direction_0to1 = calldata.readBoolean();
        const to = calldata.readAddress();
        const deadline = calldata.readU64();

        if (deadline < Blockchain.block.number) {
            throw new Revert('Transaction expired: deadline is not met');
        }

        const token0 = PoolHelper.token0(poolAddress);
        const token1 = PoolHelper.token1(poolAddress);
        const reserves = PoolHelper.getReserves(poolAddress);
        const tokenIn = direction_0to1 ? token0 : token1;
        const tokenOut = direction_0to1 ? token1 : token0;
        const reserveIn = direction_0to1 ? reserves.reserve0 : reserves.reserve1;
        const reserveOut = direction_0to1 ? reserves.reserve1 : reserves.reserve0;

        // calculate swap amounts for zap-in
        const zapInSwapAmountIn = calculateZapInSwapAmount(amountIn, reserveIn);
        const amountOut = calculateSwapAmountOut(zapInSwapAmountIn, reserveIn, reserveOut);

        // transfer input token to pool
        TransferHelper.transferFrom(tokenIn, caller, poolAddress, zapInSwapAmountIn);
        // execute swap
        if (direction_0to1) {
            PoolHelper.swap(poolAddress, u256.Zero, amountOut, this.address, new Uint8Array(0));
        } else {
            PoolHelper.swap(poolAddress, amountOut, u256.Zero, this.address, new Uint8Array(0));
        }

        // transfer both input and output tokens to pool
        TransferHelper.transferFrom(
            tokenIn,
            caller,
            poolAddress,
            SafeMath.sub(amountIn, zapInSwapAmountIn),
        );
        TransferHelper.transfer(tokenOut, poolAddress, amountOut);
        // mint liquidity to recipient
        const liquidity = PoolHelper.mint(poolAddress, to);

        // check if liquidity is less than expected minimum liquidity
        if (u256.lt(liquidity, minLiquidity)) {
            throw new Revert('minLiquidity not met');
        }

        Blockchain.emit(new ZapInExecutedEvent(zapInSwapAmountIn, amountOut, liquidity));

        const writer = new BytesWriter(U256_BYTE_LENGTH);
        writer.writeU256(liquidity);
        return writer;
    }
}
