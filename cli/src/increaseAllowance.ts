import { networks } from '@btc-vision/bitcoin';
import { Address, AddressTypes, MLDSASecurityLevel, Mnemonic } from '@btc-vision/transaction';
import { getContract, JSONRpcProvider, OP_20_ABI, type IOP20Contract } from 'opnet';

// 2^256 - 1
export const INFINITE_ALLOWANCE =
    115792089237316195423570985008687907853269984665640564039457584007913129639935n;

export interface IncreaseAllowanceOptions {
    token: string;
    contract: string;
    amount?: string;
    mnemonic: string;
    rpcUrl: string;
    network: 'testnet' | 'regtest';
}

export async function createIncreaseAllowanceTx({
    token,
    contract,
    amount: amountStr,
    mnemonic: mnemonicPhrase,
    rpcUrl,
    network: networkName,
}: IncreaseAllowanceOptions): Promise<void> {
    const tokenAddress = Address.fromString(token);
    const contractAddress = Address.fromString(contract);
    const amount = amountStr ? BigInt(amountStr) : INFINITE_ALLOWANCE;
    const network = networkName === 'testnet' ? networks.opnetTestnet : networks.regtest;
    const provider = new JSONRpcProvider({
        url: rpcUrl,
        network,
    });
    const mnemonic = new Mnemonic(mnemonicPhrase, '', network, MLDSASecurityLevel.LEVEL2);
    const wallet = mnemonic.deriveOPWallet(AddressTypes.P2TR, 0);

    const tokenContract = getContract<IOP20Contract>(
        tokenAddress,
        OP_20_ABI,
        provider,
        network,
        wallet.address,
    );
    console.info(
        `Increasing allowance for contract ${contractAddress.toString()} to ${amount === INFINITE_ALLOWANCE ? 'infinite' : amount.toString()}`,
    );
    const allowance = await tokenContract.increaseAllowance(contractAddress, amount);
    if (allowance.revert) {
        console.error('Increase allowance failed:', allowance.revert);
        return;
    }
    const sendAllowanceTx = await allowance.sendTransaction({
        signer: wallet.keypair,
        mldsaSigner: wallet.mldsaKeypair,
        refundTo: wallet.p2tr,
        maximumAllowedSatToSpend: 20000n,
        feeRate: 100,
        network,
    });
    console.info(`Increase allowance transaction ${sendAllowanceTx.transactionId} sent`);
}
