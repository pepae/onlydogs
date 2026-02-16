import { createWalletClient, http, parseEther, publicActions } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load test environment variables
dotenv.config({ path: join(__dirname, '..', '.env.test') });

// Chiado testnet configuration
const chiado = {
  id: 10200,
  name: 'Chiado Testnet',
  network: 'chiado',
  nativeCurrency: {
    decimals: 18,
    name: 'xDAI',
    symbol: 'xDAI',
  },
  rpcUrls: {
    default: {
      http: ['https://rpc.chiadochain.net'],
    },
    public: {
      http: ['https://rpc.chiadochain.net'],
    },
  },
  blockExplorers: {
    default: { name: 'Blockscout', url: 'https://gnosis-chiado.blockscout.com' },
  },
};

const WXDAI_ADDRESS = '0x18c8a7ec7897177e4529065a7e7b0878358b3bff';
const AMOUNT_TO_WRAP = '0.1'; // xDAI to wrap

async function wrapXDAI() {
  try {
    console.log('🔄 Wrapping xDAI to WXDAI...\n');

    // Create account from private key
    const account = privateKeyToAccount(process.env.TEST_PRIVATE_KEY);
    console.log('👛 Using wallet:', account.address);

    // Create wallet client with public actions
    const client = createWalletClient({
      account,
      chain: chiado,
      transport: http(),
    }).extend(publicActions);

    // Check xDAI balance before
    const xdaiBalance = await client.getBalance({ address: account.address });
    console.log('💰 Current xDAI balance:', (Number(xdaiBalance) / 1e18).toFixed(4), 'xDAI\n');

    if (xdaiBalance < parseEther(AMOUNT_TO_WRAP)) {
      console.error('❌ Insufficient xDAI balance!');
      console.error(`   Need: ${AMOUNT_TO_WRAP} xDAI`);
      console.error(`   Have: ${(Number(xdaiBalance) / 1e18).toFixed(4)} xDAI`);
      process.exit(1);
    }

    // Call deposit() function on WXDAI contract
    console.log(`📤 Sending ${AMOUNT_TO_WRAP} xDAI to WXDAI contract...`);
    console.log(`   Contract: ${WXDAI_ADDRESS}`);
    
    const hash = await client.sendTransaction({
      account,
      to: WXDAI_ADDRESS,
      value: parseEther(AMOUNT_TO_WRAP),
      data: '0xd0e30db0', // deposit() function signature
    });

    console.log('📝 Transaction sent:', hash);
    console.log('⏳ Waiting for confirmation...\n');

    // Wait for transaction receipt
    const receipt = await client.waitForTransactionReceipt({ hash });

    if (receipt.status === 'success') {
      console.log('✅ Transaction confirmed!');
      console.log('   Block:', receipt.blockNumber);
      console.log('   Gas used:', receipt.gasUsed.toString());
      
      // Check new balances
      const newXdaiBalance = await client.getBalance({ address: account.address });
      
      // Check WXDAI balance
      const wxdaiBalance = await client.readContract({
        address: WXDAI_ADDRESS,
        abi: [{
          name: 'balanceOf',
          type: 'function',
          stateMutability: 'view',
          inputs: [{ name: 'account', type: 'address' }],
          outputs: [{ name: 'balance', type: 'uint256' }],
        }],
        functionName: 'balanceOf',
        args: [account.address],
      });

      console.log('\n📊 New Balances:');
      console.log('   xDAI:', (Number(newXdaiBalance) / 1e18).toFixed(4), 'xDAI');
      console.log('   WXDAI:', (Number(wxdaiBalance) / 1e18).toFixed(4), 'WXDAI');
      console.log('\n🎉 Successfully wrapped', AMOUNT_TO_WRAP, 'xDAI to WXDAI!');
      console.log(`   You can now unlock ${Math.floor(Number(wxdaiBalance) / 1e18 / 0.002)} dogs! 🐕`);
      
      console.log('\n🔗 View transaction:');
      console.log(`   https://gnosis-chiado.blockscout.com/tx/${hash}`);
    } else {
      console.error('❌ Transaction failed!');
      process.exit(1);
    }

  } catch (error) {
    console.error('❌ Error wrapping xDAI:', error.message);
    if (error.shortMessage) {
      console.error('   Details:', error.shortMessage);
    }
    process.exit(1);
  }
}

wrapXDAI();
