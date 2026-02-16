# Event-Based Decryption Trigger Fix

## Problem Summary

The `test-full-onlydogs-flow.html` and other event-based registration flows were failing with the error:
**"identity has not been registerd yet"** (note the typo from the API)

### Root Causes

#### 1. **Critical Bug: AMOUNT was a String instead of Number**

```javascript
// ❌ WRONG - This was causing the issue
const AMOUNT = '2000000000000000';  

// ✅ CORRECT - Must be a number
const AMOUNT = 2000000000000000;
```

When compiling the event trigger definition, the Shutter API expects:
```javascript
{
    name: 'amount',
    op: 'gte',
    number: 2000000000000000  // <-- Must be JavaScript number, not string!
}
```

**Impact**: When AMOUNT was a string, the trigger compilation created an **incorrect trigger definition**. This meant:
- Registration appeared to succeed
- Encryption worked (it doesn't depend on the event)
- Payment transaction was sent successfully
- **BUT**: Keypers couldn't match the payment event to the registered trigger
- No decryption key was published
- Decryption failed with "identity not registered"

#### 2. **Event Signature Format**

The event signature was overly complex:
```javascript
// ❌ Too verbose (though it might work)
eventSig: 'Transfer(address indexed from, address indexed to, uint256 amount)'

// ✅ Canonical format (cleaner, more standard)
eventSig: 'Transfer(address,address,uint256)'
```

The canonical signature is the standard format used for event topic0 hashing in Ethereum.

## Understanding Shutter Event-Based Decryption

### The Flow

1. **Register Identity** with event trigger
   - Define: contract address, event signature, event arguments
   - Keypers store this trigger but DON'T publish keys yet

2. **Encrypt Data** with the identity
   - Use identity, eon, and eon_key from registration
   - Data is encrypted but can't be decrypted yet

3. **Trigger the Event** (make the payment)
   - Send WXDAI transfer that matches the trigger conditions
   - Keypers monitor the blockchain for matching events

4. **Keypers Detect Event**
   - When event matches ALL conditions (contract, signature, arguments)
   - Keypers publish the decryption key for that identity

5. **Decrypt Data**
   - Now the decryption key is available
   - Data can be decrypted successfully

### Why the String Bug Broke Everything

The trigger definition is **RLP-encoded** and includes the numeric comparisons. When you pass a string instead of a number:
- The JavaScript `number: '2000000000000000'` gets serialized incorrectly
- The compiled trigger definition doesn't match the actual event data
- Keypers see the Transfer event but their condition matching fails
- They never publish the key
- Your identity exists but has no associated decryption key

## Files Fixed

### HTML Files
1. ✅ `test-full-onlydogs-flow.html`
2. ✅ `reset-and-register.html`
3. ✅ `register-dogs.html`

### JavaScript Files
1. ✅ `scripts/register-and-encrypt-first-dog.js`

### Changes Made

For each file:
```javascript
// Changed from:
const AMOUNT = '2000000000000000';
eventSig: 'Transfer(address indexed from, address indexed to, uint256 amount)'

// Changed to:
const AMOUNT = 2000000000000000;
eventSig: 'Transfer(address,address,uint256)'
```

## How to Test

1. **Start the proxy server:**
   ```bash
   cd scripts
   node proxy-server.js
   ```

2. **Open test page:**
   ```
   http://localhost:3001/test-full-onlydogs-flow.html
   ```

3. **Expected Flow:**
   - Step 1: Register → Should complete with identity
   - Step 2: Encrypt → Should show encrypted image
   - Step 3: Preview → Should show blurred/locked
   - Step 4: Pay → Should complete transaction
   - Step 5: Wait → Should detect key within 20-40 seconds
   - Step 6: Decrypt → Should show original image

## Shutter API Reference

### Event Trigger Compilation

**Endpoint**: `POST /event/compile_trigger_definition`

**Request Body**:
```json
{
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
}
```

**Key Points**:
- `bytes`: Must be hex string (use padded address for address types)
- `number`: Must be JavaScript number (NOT string!)
- `op`: Can be 'lt', 'lte', 'eq', 'gte', 'gt' for numbers; only 'eq' for bytes

### Event Identity Registration

**Endpoint**: `POST /event/register_identity`

**Request Body**:
```json
{
  "identityPrefix": "0x...",
  "triggerDefinition": "0x01f86d94...",
  "ttl": 100
}
```

**Response**:
```json
{
  "identity": "0x...",
  "eon": 10,
  "eon_key": "0x...",
  "tx_hash": "0x..."
}
```

### Getting Decryption Key

**Endpoint**: `GET /event/get_decryption_key?identity=0x...&eon=10`

**When Available**: Only AFTER the event has been detected and matched by keypers

## Additional Notes

### JavaScript Number Limits

JavaScript can safely represent integers up to `2^53 - 1` (about 9 quadrillion):
- Max safe integer: `9,007,199,254,740,991`
- Our amount: `2,000,000,000,000,000` (2 quadrillion)
- ✅ Well within safe range

For amounts larger than `Number.MAX_SAFE_INTEGER`, you'd need to use BigInt or keep as string and handle specially.

### WXDAI Contract Details

- **Contract**: `0x18c8a7ec7897177e4529065a7e7b0878358b3bff` (Chiado)
- **Standard**: ERC20
- **Event**: `Transfer(address indexed from, address indexed to, uint256 value)`
- **Topic0**: `keccak256("Transfer(address,address,uint256)")`

### Testing Tips

1. **Check TX on Blockscout**: 
   ```
   https://gnosis-chiado.blockscout.com/tx/[YOUR_TX_HASH]
   ```

2. **Verify Event Logs**: Look for Transfer event with your recipient address

3. **Wait Time**: Keypers typically publish keys within 10-30 seconds after event

4. **TTL**: Time-to-live is measured in blocks (TTL=100 means ~100 blocks or ~8 minutes on Chiado)

## Success Criteria

✅ Registration completes with identity  
✅ Encryption produces encrypted data  
✅ Payment transaction confirms on-chain  
✅ Keypers detect event and publish key  
✅ Decryption returns original data  
✅ Decrypted image matches original pixel-perfect  

## Related Documentation

- Shutter API: https://github.com/shutter-network/shutter-api
- Rolling Shutter Spec: https://github.com/shutter-network/rolling-shutter/blob/main/docs/event.md
- Chiado Explorer: https://gnosis-chiado.blockscout.com/
