import { Address } from '@btc-vision/transaction';

/** Router contract address (single-hex form per OPNet instantiating-contracts doc). */
const POOL_ROUTER_HEX = '0x0e6ff1f2d7db7556cb37729e3738f4dae82659b984b2621fab08e1111b1b937a';
export const POOL_ROUTER_ADDRESS: Address = Address.fromString(POOL_ROUTER_HEX, POOL_ROUTER_HEX);

/** ZapIn contract address (single-hex form per OPNet instantiating-contracts doc). */
const ZAP_IN_HEX = '0x605dc19e8395d4420479454a3713e1e51629bb77a1500e5cd2a7e2ca2df36b5c';
export const ZAP_IN_CONTRACT_ADDRESS: Address = Address.fromString(ZAP_IN_HEX, ZAP_IN_HEX);
export const MOTO_TOKEN_ADDRESS =
    '0xfd4473840751d58d9f8b73bdd57d6c5260453d5518bd7cd02d0a4cf3df9bf4dd';
export const PILL_TOKEN_ADDRESS =
    '0xb09fc29c112af8293539477e23d8df1d3126639642767d707277131352040cbb';

export const SWAP_FEE_BPS = 3n;
export const STAKING_FEE_BPS = 2n;
export const BASIS_POINTS = 1000n;
