import { ABIDataTypes, BitcoinAbiTypes, OP_NET_ABI } from 'opnet';

export const ZapInEvents = [
    {
        name: 'ZapInExecuted',
        values: [
            { name: 'swapAmountIn', type: ABIDataTypes.UINT256 },
            { name: 'amountOut', type: ABIDataTypes.UINT256 },
            { name: 'liquidity', type: ABIDataTypes.UINT256 },
        ],
        type: BitcoinAbiTypes.Event,
    },
];

export const ZapInAbi = [
    {
        name: 'zapIn',
        inputs: [
            { name: 'poolAddress', type: ABIDataTypes.ADDRESS },
            { name: 'amountIn', type: ABIDataTypes.UINT256 },
            { name: 'minLiquidity', type: ABIDataTypes.UINT256 },
            { name: 'direction_0to1', type: ABIDataTypes.BOOL },
            { name: 'to', type: ABIDataTypes.ADDRESS },
            { name: 'deadline', type: ABIDataTypes.UINT64 },
        ],
        outputs: [{ name: 'liquidity', type: ABIDataTypes.UINT256 }],
        type: BitcoinAbiTypes.Function,
    },
    ...ZapInEvents,
    ...OP_NET_ABI,
];

export default ZapInAbi;
