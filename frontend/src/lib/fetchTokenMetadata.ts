import type { Network } from '@btc-vision/bitcoin/networks';
import { getContract, OP_20_ABI } from 'opnet';
import { Address } from '@btc-vision/transaction';
import type { IOP20Contract, JSONRpcProvider } from 'opnet';

export type TokenMetadata = {
    name: string;
    symbol: string;
    decimals: number;
    logoURI: string;
};

const ZERO_ADDRESS_HEX = '0x0000000000000000000000000000000000000000000000000000000000000000';

const CONTRACT_LOGO_BASE =
    'https://raw.githubusercontent.com/btc-vision/contract-logo/main/contracts';

/**
 * When contract icon() is empty or reverts, use btc-vision/contract-logo repo:
 * {CONTRACT_LOGO_BASE}/{opt1Address}.png
 */
function logoURIFromContractOrFallback(
    iconRes: string,
    address: Address,
    network: Network,
): string {
    const icon = iconRes.trim();
    if (icon && icon.length > 0) return icon;
    const opt1 = address.p2op(network);
    return `${CONTRACT_LOGO_BASE}/${opt1}.png`;
}

/**
 * Fetch token metadata (name, symbol, decimals, icon) from an OP20 contract.
 * Returns fallback values if the contract call fails.
 */
export async function fetchTokenMetadata(
    tokenAddress: string,
    provider: JSONRpcProvider,
    caller?: Address,
): Promise<TokenMetadata> {
    const fallback: TokenMetadata = {
        name: 'Unknown',
        symbol: '???',
        decimals: 18,
        logoURI: '',
    };

    try {
        const address = Address.fromString(tokenAddress, tokenAddress);
        const callerAddress = caller ?? Address.fromString(ZERO_ADDRESS_HEX, ZERO_ADDRESS_HEX);
        const network = provider.network as Network;
        const contract = getContract<IOP20Contract>(
            address,
            OP_20_ABI,
            provider,
            network,
            callerAddress,
        );

        const metadataRes = await contract.metadata();

        if (metadataRes.revert) {
            return fallback;
        }

        const metadata = metadataRes.properties;
        return {
            name: metadata.name,
            symbol: metadata.symbol,
            decimals: metadata.decimals,
            logoURI: logoURIFromContractOrFallback(metadata.icon, address, network),
        };
    } catch {
        return fallback;
    }
}
