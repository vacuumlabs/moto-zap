import { readFileSync } from 'node:fs';
import { networks } from '@btc-vision/bitcoin';
import {
    AddressTypes,
    MLDSASecurityLevel,
    Mnemonic,
    TransactionFactory,
} from '@btc-vision/transaction';
import { JSONRpcProvider } from 'opnet';

// Configuration
const RPC_URL = process.env.RPC_URL ?? 'https://testnet.opnet.org';
const MNEMONIC_PHRASE = process.env.MNEMONIC_PHRASE;
const NETWORK = process.env.NETWORK ?? 'opnetTestnet';
const WASM_PATH = './build/ZapIn.wasm';

async function deployContract() {
    if (!MNEMONIC_PHRASE) {
        throw new Error('MNEMONIC_PHRASE is not set');
    }
    if (!Object.keys(networks).includes(NETWORK)) {
        throw new Error('NETWORK is not set or invalid');
    }
    console.log('🚀 Starting contract deployment...\n');

    const network = networks[NETWORK as keyof typeof networks];
    const mnemonic = new Mnemonic(MNEMONIC_PHRASE, '', network, MLDSASecurityLevel.LEVEL2);
    const wallet = mnemonic.deriveOPWallet(AddressTypes.P2TR, 0);
    console.log(`📍 Deploying from: ${wallet.p2tr}\n`);

    // 3. Setup provider
    const provider = new JSONRpcProvider({
        url: RPC_URL,
        network: network,
    });

    // 4. Get challenge (required for ML-DSA signatures)
    const challenge = await provider.getChallenge();

    // 5. Get UTXOs and filter for mature ones
    const blockHeight = await provider.getBlockNumber();
    console.log(`blockHeight ${blockHeight}`);
    console.log('balance:', await provider.getBalance(wallet.p2tr));
    const utxos = await provider.utxoManager.getUTXOs({
        address: wallet.p2tr,
    });
    console.log(`Found ${utxos.length} UTXOs`);
    if (utxos.length === 0) {
        throw new Error('No UTXOs available. Mine some blocks first!');
    }

    const totalSats = utxos.reduce((sum, utxo) => sum + utxo.value, 0n);
    console.log(`💰 Using ${utxos.length} UTXOs (${totalSats} sats)\n`);

    // 6. Read contract bytecode
    const bytecode = readFileSync(WASM_PATH);
    console.log(`📦 Bytecode: ${bytecode.length} bytes\n`);

    // 8. Create and sign deployment transaction
    const factory = new TransactionFactory();

    console.log('✍️  Signing deployment...');
    const deployment = await factory.signDeployment({
        from: wallet.p2tr,
        utxos: utxos,
        signer: wallet.keypair,
        mldsaSigner: wallet.mldsaKeypair,
        network: network,
        feeRate: 5,
        priorityFee: 0n,
        gasSatFee: 100_000n,
        bytecode: bytecode,
        challenge: challenge,
        linkMLDSAPublicKeyToAddress: true,
        revealMLDSAPublicKey: true,
    });

    console.log(`   Contract address: ${deployment.contractAddress}`);
    console.log(`   Contract public key: ${deployment.contractPubKey}\n`);

    // 9. Broadcast transactions
    console.log('📡 Broadcasting transactions...');

    const commitTx = await provider.sendRawTransaction(deployment.transaction[0], false);
    console.log(`   Commit: ${JSON.stringify(commitTx)}`);

    const revealTx = await provider.sendRawTransaction(deployment.transaction[1], false);
    console.log(`   Reveal: ${JSON.stringify(revealTx)}`);

    // 10. Verify success
    if (commitTx.success && revealTx.success) {
        console.log('\n✅ Deployment successful! Wait until a block with SC will be mined.');
        console.log(`\n📍 Contract Address: ${deployment.contractAddress}`);
    } else {
        console.error('\n❌ Deployment failed!');
        console.error('   Commit:', commitTx);
        console.error('   Reveal:', revealTx);
        throw new Error('Transaction broadcast failed');
    }
}

deployContract()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error('\n💥 Deployment failed:', error);
        process.exit(1);
    });
