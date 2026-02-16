# Event-Based Decryption Debugging Checklist

## Quick Diagnosis

If decryption fails with **"identity has not been registerd yet"**, work through this checklist:

## ✅ 1. Trigger Compilation Issues

### Check Your Code

```javascript
// ❌ WRONG - These will cause failures
const AMOUNT = '2000000000000000';  // String!
eventSig: 'Transfer(address indexed from, address indexed to, uint256 amount)'  // Too verbose

// ✅ CORRECT
const AMOUNT = 2000000000000000;  // Number!
eventSig: 'Transfer(address,address,uint256)'  // Canonical format
```

### Verify Trigger Body

```javascript
const triggerBody = {
    contract: WXDAI_CONTRACT,  // Must be valid contract address
    eventSig: 'Transfer(address,address,uint256)',
    arguments: [
        {
            name: 'to',
            op: 'eq',
            bytes: paddedAddress  // Must be 32-byte padded (64 hex chars)
        },
        {
            name: 'amount',
            op: 'gte',
            number: AMOUNT  // ⚠️ MUST BE NUMBER, NOT STRING!
        }
    ]
};

// Log it to verify
console.log('Trigger body:', JSON.stringify(triggerBody, null, 2));
```

### Expected Compilation Result

```javascript
// Response from /event/compile_trigger_definition
{
  "trigger_definition": "0x01f86d94..." // Hex-encoded RLP
}
```

## ✅ 2. Registration Issues

### Check Registration Request

```javascript
{
  "identityPrefix": "0x...",  // 32 random bytes (64 hex chars)
  "triggerDefinition": "0x01f86d94...",  // From compilation
  "ttl": 100  // Number of blocks
}
```

### Expected Registration Response

```javascript
{
  "identity": "0x...",
  "eon": 10,
  "eon_key": "0x...",
  "identity_prefix": "0x...",
  "tx_hash": "0x..."
}
```

### Verify Registration TX

1. Get TX hash from response
2. Check on Blockscout: `https://gnosis-chiado.blockscout.com/tx/[TX_HASH]`
3. Confirm TX is **confirmed** (not pending)
4. Look for registration event logs

## ✅ 3. Payment/Event Trigger Issues

### Verify Payment Transaction

```javascript
// Your payment must match ALL trigger conditions
// Contract: Where the Transfer event is emitted
// Event: Transfer(address,address,uint256)
// Condition 1: to == RECIPIENT_ADDRESS
// Condition 2: amount >= AMOUNT

// For WXDAI transfer:
const transferData = '0xa9059cbb' +  // transfer(address,uint256)
    RECIPIENT_ADDRESS.slice(2).padStart(64, '0') +
    parseInt(AMOUNT).toString(16).padStart(64, '0');
```

### Check Payment TX on Blockscout

1. Get your payment TX hash
2. Open: `https://gnosis-chiado.blockscout.com/tx/[PAYMENT_TX]`
3. Go to "Logs" tab
4. Find "Transfer" event
5. Verify:
   - `from`: Your wallet address
   - `to`: RECIPIENT_ADDRESS (should match your trigger)
   - `value`: Amount transferred (should be ≥ your trigger amount)

### Common Payment Issues

❌ **Wrong recipient**: Payment sent to different address than trigger  
❌ **Amount too small**: Sent 0.001 but trigger requires ≥ 0.002  
❌ **Wrong contract**: Sent native xDAI instead of WXDAI transfer  
❌ **Wrong chain**: Sent on mainnet instead of Chiado testnet  

## ✅ 4. Keyper Detection Issues

### Check Keyper Status

Keypers monitor for events that match registered triggers. They check:

1. ✅ Contract address matches
2. ✅ Event signature matches (topic0)
3. ✅ All argument conditions match
4. ✅ TTL hasn't expired

### Monitor for Key Publication

```javascript
// Poll for decryption key availability
async function waitForKey(identity, eon, maxAttempts = 30) {
    for (let i = 0; i < maxAttempts; i++) {
        try {
            const response = await fetch(
                `/api/decrypt_commitment`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ identity, encryptedCommitment: testData, eon })
                }
            );
            
            if (response.ok) {
                console.log('✅ Key is available!');
                return true;
            }
            
            const errorText = await response.text();
            console.log(`Attempt ${i + 1}: ${errorText.substring(0, 100)}`);
        } catch (err) {
            console.log(`Attempt ${i + 1}: Network error`);
        }
        
        await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    return false;
}
```

### Typical Wait Times

- **Chiado**: 5-20 seconds after payment TX confirms
- **Mainnet**: 10-30 seconds after payment TX confirms
- **If longer**: Check Blockscout for event logs, verify trigger conditions

## ✅ 5. Decryption Issues

### Verify Inputs

```javascript
const decryptRequest = {
    identity: window.testState.identity,  // From registration
    encryptedCommitment: window.testState.encryptedData,  // From encryption
    eon: window.testState.eon  // From registration
};

console.log('Decryption request:', decryptRequest);
```

### Expected Decryption Response

```javascript
{
  "decrypted_message": "0x..." // or "message": "0x..."
}
```

### Verify Decrypted Data

```javascript
// Convert hex back to bytes
const hexStr = decryptedHex.startsWith('0x') ? decryptedHex.slice(2) : decryptedHex;
const decryptedBytes = new Uint8Array(
    hexStr.match(/.{1,2}/g).map(byte => parseInt(byte, 16))
);

// Compare with original
console.log('Original length:', originalBytes.length);
console.log('Decrypted length:', decryptedBytes.length);
console.log('Match:', decryptedBytes.every((b, i) => b === originalBytes[i]));
```

## 🔍 Advanced Debugging

### Enable Verbose Logging

```javascript
// In proxy-server.js, add detailed logging
app.post('/api/compile_event_trigger', async (req, res) => {
    console.log('=== COMPILE TRIGGER ===');
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    // ... rest of handler
});

app.post('/api/register_event_identity', async (req, res) => {
    console.log('=== REGISTER IDENTITY ===');
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    // ... rest of handler
});
```

### Check Proxy Server Logs

Look for errors in the proxy server console output:
- Compilation failures
- Registration failures
- Network timeouts
- API rate limiting

### Test Trigger Compilation Manually

```bash
curl -X POST http://localhost:3001/api/compile_event_trigger \
  -H "Content-Type: application/json" \
  -d '{
    "contract": "0x18c8a7ec7897177e4529065a7e7b0878358b3bff",
    "eventSig": "Transfer(address,address,uint256)",
    "arguments": [
      {
        "name": "to",
        "op": "eq",
        "bytes": "0x0000000000000000000000004533d16e20a0b1ea4d3d686a26f8c2627441a445"
      },
      {
        "name": "amount",
        "op": "gte",
        "number": 2000000000000000
      }
    ]
  }'
```

### Verify Trigger Definition

Compare your generated trigger definition with a known working one:

```javascript
// From wxdai-test-data.json (working)
const workingTrigger = "0x01f86d9418c8a7ec7897177e4529065a7e7b0878358b3bfff856e480e205a0ddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3efe402e205a00000000000000000000000004533d16e20a0b1ea4d3d686a26f8c2627441a445cb04c90487071afd498d0000";

// Your generated trigger
const yourTrigger = "0x...";

console.log('Working trigger:', workingTrigger);
console.log('Your trigger:', yourTrigger);
console.log('Match:', workingTrigger === yourTrigger);
```

## 📊 Testing Matrix

| Test Case | Expected Result |
|-----------|----------------|
| Amount as number | ✅ Works |
| Amount as string | ❌ Fails |
| Event sig: `Transfer(address,address,uint256)` | ✅ Works |
| Event sig: `Transfer(address indexed from, address indexed to, uint256 amount)` | ⚠️ May work but inconsistent |
| Payment exactly matches amount | ✅ Works |
| Payment greater than amount | ✅ Works (we use `gte`) |
| Payment less than amount | ❌ Fails (event not matched) |
| Wrong recipient | ❌ Fails (event not matched) |
| TTL expired | ❌ Fails (registration expired) |

## 🆘 Still Not Working?

### Check These Common Issues

1. **Network**: Are you on Chiado testnet (Chain ID 10200)?
2. **WXDAI**: Are you transferring WXDAI token, not native xDAI?
3. **Balance**: Do you have enough WXDAI for the payment?
4. **Gas**: Do you have enough xDAI for gas?
5. **Proxy**: Is `proxy-server.js` running?
6. **API Key**: Is your API key valid? (Check proxy-server.js)
7. **Rate Limit**: Are you hitting rate limits? (Use Chiado for testing)

### Get Help

1. Check browser console for JavaScript errors
2. Check proxy server console for API errors
3. View TX on Blockscout to verify events
4. Compare your trigger definition with working examples
5. Test with minimal example first (text message, not image)

### Reference Working Example

See `test-wxdai-complete.html` - this uses a pre-registered identity that is known to work.

## 🎯 Success Indicators

When everything is working correctly:

```
✅ Step 1: Identity registered (TX confirmed)
✅ Step 2: Data encrypted successfully  
✅ Step 3: Payment TX sent and confirmed
✅ Step 4: Keypers detect event within 30 seconds
✅ Step 5: Decryption key available
✅ Step 6: Data decrypts perfectly
```

Console log example:
```
[Step 1] ✅ Identity: 0x3a3e392...
[Step 2] ✅ Encrypted! (467234 chars)
[Step 3] ✅ Payment TX: 0xd4df39a...
[Step 4] ⏳ Waiting for keypers... (attempt 1/30)
[Step 4] ⏳ Waiting for keypers... (attempt 3/30)
[Step 5] ✅ Decryption key is ready!
[Step 6] ✅ Decrypted 176543 bytes
[Step 6] ✅ PERFECT MATCH! Images are identical!
```
