import {
    getContract,
    MOTOSWAP_ROUTER_ABI,
    MotoSwapFactoryAbi,
    MotoswapPoolAbi,
    type BitcoinInterfaceAbi,
    type IMotoswapFactoryContract,
    type IMotoswapPoolContract,
    type IMotoswapRouterContract,
    type JSONRpcProvider,
} from 'opnet';
import type { Address } from '@btc-vision/transaction';
import {
    BASIS_POINTS,
    POOL_ROUTER_ADDRESS,
    STAKING_FEE_BPS,
    SWAP_FEE_BPS,
    ZAP_IN_CONTRACT_ADDRESS,
} from './constants.js';
import { isqrt } from './utils.js';
import ZapInAbi from './artifacts/ZapIn.abi.js';
import type { IZapIn, ZapIn } from './artifacts/ZapIn.js';

type MotoswapPoolClientOptions = {
    routerAddress?: Address;
    zapInContractAddress?: Address;
    provider: JSONRpcProvider;
    caller: Address;
};

export class MotoswapPoolClient {
    private readonly zapInContract: IZapIn;
    private readonly routerContract: IMotoswapRouterContract;
    private readonly poolContracts = new Map<Address, IMotoswapPoolContract>();
    private _factoryContract: IMotoswapFactoryContract | undefined;
    private readonly provider: JSONRpcProvider;
    private readonly caller: Address;

    constructor({
        provider,
        caller,
        routerAddress = POOL_ROUTER_ADDRESS,
        zapInContractAddress = ZAP_IN_CONTRACT_ADDRESS,
    }: MotoswapPoolClientOptions) {
        this.provider = provider;
        this.caller = caller;
        this.routerContract = getContract<IMotoswapRouterContract>(
            routerAddress,
            MOTOSWAP_ROUTER_ABI,
            provider,
            provider.network,
            caller,
        );
        this.zapInContract = getContract<IZapIn>(
            zapInContractAddress,
            ZapInAbi as BitcoinInterfaceAbi,
            provider,
            provider.network,
            caller,
        );
    }

    private async getFactoryContract(): Promise<IMotoswapFactoryContract> {
        if (!this._factoryContract) {
            const factoryAddressCallResult = await this.routerContract.factory();
            if (factoryAddressCallResult.revert) {
                throw new Error(`factoryAddress failed: ${factoryAddressCallResult.revert}`);
            }
            this._factoryContract = getContract<IMotoswapFactoryContract>(
                factoryAddressCallResult.properties.factory,
                MotoSwapFactoryAbi,
                this.provider,
                this.provider.network,
                this.caller,
            );
        }
        return this._factoryContract;
    }

    private getPoolContract(poolAddress: Address): IMotoswapPoolContract {
        let poolContract = this.poolContracts.get(poolAddress);
        if (!poolContract) {
            poolContract = getContract<IMotoswapPoolContract>(
                poolAddress,
                MotoswapPoolAbi,
                this.provider,
                this.provider.network,
                this.caller,
            );
            this.poolContracts.set(poolAddress, poolContract);
        }
        return poolContract;
    }

    async getPoolAddress(tokenA: Address, tokenB: Address): Promise<Address> {
        const factoryContract = await this.getFactoryContract();
        const poolAddressCallResult = await factoryContract.getPool(tokenA, tokenB);
        if (poolAddressCallResult.revert) {
            throw new Error(`getPool failed: ${poolAddressCallResult.revert}`);
        }
        return poolAddressCallResult.properties.pool;
    }

    async getPoolReserves(poolAddress: Address): Promise<{
        reserve0: bigint;
        reserve1: bigint;
    }> {
        const poolContract = this.getPoolContract(poolAddress);
        const reserves = await poolContract.getReserves();
        if (reserves.revert) {
            throw new Error(`getReserves failed: ${reserves.revert}`);
        }
        return {
            reserve0: reserves.properties.reserve0,
            reserve1: reserves.properties.reserve1,
        };
    }

    async getPoolToken0(poolAddress: Address): Promise<Address> {
        const poolContract = this.getPoolContract(poolAddress);
        const token0 = await poolContract.token0();
        if (token0.revert) {
            throw new Error(`getPoolToken0 failed: ${token0.revert}`);
        }
        return token0.properties.token0;
    }

    async getPoolToken1(poolAddress: Address): Promise<Address> {
        const poolContract = this.getPoolContract(poolAddress);
        const token1 = await poolContract.token1();
        if (token1.revert) {
            throw new Error(`getPoolToken1 failed: ${token1.revert}`);
        }
        return token1.properties.token1;
    }

    async getAmountOut(
        poolAddress: Address,
        amountIn: bigint,
        direction: '0_to_1' | '1_to_0',
    ): Promise<bigint> {
        const reserves = await this.getPoolReserves(poolAddress);
        const amountOut = await this.routerContract.getAmountOut(
            amountIn,
            direction === '0_to_1' ? reserves.reserve0 : reserves.reserve1,
            direction === '0_to_1' ? reserves.reserve1 : reserves.reserve0,
        );
        if (amountOut.revert) {
            throw new Error(`getAmountOut failed: ${amountOut.revert}`);
        }
        return amountOut.properties.amountOut;
    }

    async swap(
        poolAddress: Address,
        amountIn: bigint,
        amountOutMin: bigint,
        direction: '0_to_1' | '1_to_0',
        to: Address,
        expiration: bigint = 5n,
    ): ReturnType<
        IMotoswapRouterContract['swapExactTokensForTokensSupportingFeeOnTransferTokens']
    > {
        const [poolToken0, poolToken1, currentBlock] = await Promise.all([
            this.getPoolToken0(poolAddress),
            this.getPoolToken1(poolAddress),
            this.provider.getBlockNumber(),
        ]);
        return this.routerContract.swapExactTokensForTokensSupportingFeeOnTransferTokens(
            amountIn,
            amountOutMin,
            direction === '0_to_1' ? [poolToken0, poolToken1] : [poolToken1, poolToken0],
            to,
            currentBlock + expiration,
        );
    }

    async quote(amountIn: bigint, reserveA: bigint, reserveB: bigint): Promise<bigint> {
        const quote = await this.routerContract.quote(amountIn, reserveA, reserveB);
        if (quote.revert) {
            throw new Error(`quote failed: ${quote.revert}`);
        }
        return quote.properties.quote;
    }

    async addLiquidity(
        tokenA: Address,
        tokenB: Address,
        amountADesired: bigint,
        amountBDesired: bigint,
        amountAMin: bigint,
        amountBMin: bigint,
        to: Address,
        expiration: bigint = 5n,
    ): ReturnType<IMotoswapRouterContract['addLiquidity']> {
        const currentBlock = await this.provider.getBlockNumber();
        return this.routerContract.addLiquidity(
            tokenA,
            tokenB,
            amountADesired,
            amountBDesired,
            amountAMin,
            amountBMin,
            to,
            currentBlock + expiration,
        );
    }

    async getPoolTotalLiquidity(poolAddress: Address): Promise<bigint> {
        const poolContract = this.getPoolContract(poolAddress);
        const totalLiquidity = await poolContract.totalSupply();
        if (totalLiquidity.revert) {
            throw new Error(`getTotalLiquidity failed: ${totalLiquidity.revert}`);
        }
        return totalLiquidity.properties.totalSupply;
    }

    async calculateZapIn(
        poolAddress: Address,
        amountIn: bigint,
        direction: '0_to_1' | '1_to_0',
    ): Promise<{
        swapAmountIn: bigint;
        swapAmountOut: bigint;
        addLiquidityAmountIn: bigint;
        addLiquidityAmountOut: bigint;
        shares: bigint;
    }> {
        const [reserves, totalSupply] = await Promise.all([
            this.getPoolReserves(poolAddress),
            this.getPoolTotalLiquidity(poolAddress),
        ]);
        const reserveIn = direction === '0_to_1' ? reserves.reserve0 : reserves.reserve1;
        const reserveOut = direction === '0_to_1' ? reserves.reserve1 : reserves.reserve0;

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
        const reserveInAfterSwap = reserveIn + swapAmountIn;
        const reserveOutAfterSwapOut = reserveOut - rawAmountOut;
        const sharesFromAmountIn = (totalSupply * addLiquidityAmountIn) / reserveInAfterSwap;
        const sharesFromAmountOut = (totalSupply * addLiquidityAmountOut) / reserveOutAfterSwapOut;
        const shares =
            sharesFromAmountIn < sharesFromAmountOut ? sharesFromAmountIn : sharesFromAmountOut;
        return {
            swapAmountIn,
            swapAmountOut,
            addLiquidityAmountIn,
            addLiquidityAmountOut,
            shares,
        };
    }

    async zapIn(
        poolAddress: Address,
        amountIn: bigint,
        amountOutMin: bigint,
        direction: '0_to_1' | '1_to_0',
        to: Address,
        expiration: bigint = 5n,
    ): Promise<ZapIn> {
        const currentBlock = await this.provider.getBlockNumber();
        return this.zapInContract.zapIn(
            poolAddress,
            amountIn,
            amountOutMin,
            direction === '0_to_1',
            to,
            currentBlock + expiration,
        );
    }
}
