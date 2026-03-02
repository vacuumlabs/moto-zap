import { Command } from 'commander';
import { createAddLiquidityTx } from './addLiquidity.js';
import { getReserves } from './getReserves.js';
import { createSwapTx } from './swap.js';
import { calculateZapIn, createZapInTx } from './zapIn.js';
import { createIncreaseAllowanceTx } from './increaseAllowance.js';

const program = new Command();

program.name('motoswap').description('CLI to work with MotoSwap pools on OPNet testnet');

program
    .command('get-reserves')
    .description('Get reserves for a pool')
    .requiredOption('-a, --tokenA <address>', 'TokenA contract address (32-byte hex)')
    .requiredOption('-b, --tokenB <address>', 'TokenB contract address (32-byte hex)')
    .requiredOption('-c, --caller <address>', 'Caller address (32-byte hex)')
    .requiredOption('-r, --rpc-url <url>', 'RPC URL', 'https://testnet.opnet.org')
    .requiredOption('-n, --network <name>', 'Network: testnet or regtest', 'testnet')
    .action(getReserves);

program
    .command('swap')
    .description('Swap tokens')
    .requiredOption('-a, --tokenA <address>', 'TokenA contract address (32-byte hex)')
    .requiredOption('-b, --tokenB <address>', 'TokenB contract address (32-byte hex)')
    .requiredOption('-i, --amountIn <amount>', 'Amount in')
    .requiredOption('-o, --amountOutMin <amount>', 'Amount out minimum')
    .requiredOption('-d, --direction <direction>', 'Direction: a_to_b or b_to_a')
    .requiredOption('-m, --mnemonic <words>', 'Mnemonic phrase')
    .requiredOption('-r, --rpc-url <url>', 'RPC URL', 'https://testnet.opnet.org')
    .requiredOption('-n, --network <name>', 'Network: testnet or regtest', 'testnet')
    .option('--dry-run', "Dry run: don't send transaction")
    .action(createSwapTx);

program
    .command('add-liquidity')
    .description('Add liquidity to a pool')
    .requiredOption('-a, --tokenA <address>', 'TokenA contract address (32-byte hex)')
    .requiredOption('-b, --tokenB <address>', 'TokenB contract address (32-byte hex)')
    .option('--amountA <amount>', 'Desired amount of token A')
    .option('--amountB <amount>', 'Desired amount of token B')
    .requiredOption('-s, --slippage <percentage>', 'Slippage tolerance (e.g. 10 for 10%)')
    .requiredOption('-m, --mnemonic <words>', 'Mnemonic phrase')
    .requiredOption('-r, --rpc-url <url>', 'RPC URL', 'https://testnet.opnet.org')
    .requiredOption('-n, --network <name>', 'Network: testnet or regtest', 'testnet')
    .option('--dry-run', "Dry run: don't send transaction")
    .action(createAddLiquidityTx);

program
    .command('calculate-zap-in')
    .description('Calculate zap in for a pool')
    .requiredOption('-a, --tokenA <address>', 'TokenA contract address (32-byte hex)')
    .requiredOption('-b, --tokenB <address>', 'TokenB contract address (32-byte hex)')
    .requiredOption('-i, --amountIn <amount>', 'Amount in')
    .requiredOption('-d, --direction <direction>', 'Direction: a_to_b or b_to_a')
    .requiredOption('-c, --caller <address>', 'Caller address')
    .requiredOption('-r, --rpc-url <url>', 'RPC URL', 'https://testnet.opnet.org')
    .requiredOption('-n, --network <name>', 'Network: testnet or regtest', 'testnet')
    .action(calculateZapIn);

program
    .command('zap-in')
    .description(
        'Zap in: add liquidity with a single token (swap portion to pair, then add liquidity)',
    )
    .requiredOption('-a, --tokenA <address>', 'TokenA contract address (32-byte hex)')
    .requiredOption('-b, --tokenB <address>', 'TokenB contract address (32-byte hex)')
    .requiredOption('-i, --amountIn <amount>', 'Amount in (single token)')
    .requiredOption('-d, --direction <direction>', 'Direction: a_to_b or b_to_a')
    .requiredOption('-s, --slippage <percentage>', 'Slippage tolerance (e.g. 10 for 10%)')
    .requiredOption('-m, --mnemonic <words>', 'Mnemonic phrase')
    .requiredOption('-r, --rpc-url <url>', 'RPC URL', 'https://testnet.opnet.org')
    .requiredOption('-n, --network <name>', 'Network: testnet or regtest', 'testnet')
    .option('--dry-run', "Dry run: don't send transaction")
    .action(createZapInTx);

program
    .command('increase-allowance')
    .description('Increase allowance for a contract')
    .requiredOption('-t, --token <address>', 'Token contract address (32-byte hex)')
    .requiredOption('-c, --contract <address>', 'Contract address (32-byte hex)')
    .option('--amount <amount>', 'Amount')
    .requiredOption('-m, --mnemonic <words>', 'Mnemonic phrase')
    .requiredOption('-r, --rpc-url <url>', 'RPC URL', 'https://testnet.opnet.org')
    .requiredOption('-n, --network <name>', 'Network: testnet or regtest', 'testnet')
    .action(createIncreaseAllowanceTx);

void program.parseAsync();
