import Web3 from 'web3';

const WXDAI_CONTRACT = '0x18c8a7ec7897177e4529065a7e7b0878358b3bff';
const TEST_ADDRESS = '0xe7ff826db218235a78ec29b193071ad9fc70920f';
const RPC_URL = 'https://rpc.chiadochain.net';

const web3 = new Web3(RPC_URL);

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('💰 CHECKING BALANCES');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
console.log('Address:', TEST_ADDRESS);
console.log('');

async function checkBalances() {
  try {
    // Check xDAI balance
    const xdaiBalance = await web3.eth.getBalance(TEST_ADDRESS);
    const xdaiInEther = web3.utils.fromWei(xdaiBalance, 'ether');
    console.log('xDAI Balance:', xdaiInEther, 'xDAI');
    
    // Check WXDAI balance
    const wxdaiABI = [{
      name: 'balanceOf',
      type: 'function',
      stateMutability: 'view',
      inputs: [{ name: 'account', type: 'address' }],
      outputs: [{ name: '', type: 'uint256' }]
    }];
    
    const contract = new web3.eth.Contract(wxdaiABI, WXDAI_CONTRACT);
    const wxdaiBalance = await contract.methods.balanceOf(TEST_ADDRESS).call();
    const wxdaiInEther = web3.utils.fromWei(wxdaiBalance, 'ether');
    
    console.log('WXDAI Balance:', wxdaiInEther, 'WXDAI');
    console.log('');
    
    const needed = web3.utils.toWei('0.002', 'ether');
    if (BigInt(wxdaiBalance) < BigInt(needed)) {
      console.log('⚠️  WARNING: WXDAI balance too low!');
      console.log('   Need: 0.002 WXDAI');
      console.log('   Have:', wxdaiInEther, 'WXDAI');
      console.log('');
      
      if (parseFloat(xdaiInEther) >= 0.002) {
        console.log('💡 You have xDAI! Wrap it to WXDAI:');
        console.log('   1. Go to WXDAI contract on block explorer');
        console.log('   2. Call deposit() function with 0.002 xDAI');
        console.log('   3. Or use: https://wrapped.com');
      } else {
        console.log('❌ Insufficient xDAI for wrapping');
        console.log('   Get testnet xDAI from: https://gnosisfaucet.com');
      }
    } else {
      console.log('✅ Sufficient WXDAI balance for payment!');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkBalances();
