# OnlyDogs - WXDAI-Gated Dog NFTs

Premium AI-generated dog art unlocked with WXDAI payments on Chiado testnet using Shutter encryption.

## 🎉 Successful Test

The complete encryption → payment → decryption cycle has been validated:
- ✅ Encrypt images with Shutter SDK
- ✅ WXDAI payment triggers event
- ✅ Keypers detect Transfer and publish decryption key
- ✅ API decrypts and reveals image

See [test-wxdai-complete.html](test-wxdai-complete.html) for the successful test case.

## 📁 Project Structure

```
onlydogs/
├── index.html              # Main gallery page
├── app.js                  # Frontend logic
├── test-wxdai-complete.html # Successful test case
├── wxdai-test-data.json    # Test validation data
├── scripts/
│   ├── proxy-server.js     # API proxy server
│   ├── test-with-playwright.js # Automated test
│   ├── register-all-dogs.js # Register 30 identities
│   └── prepare-encryption.js # Create encryption tool
├── images/
│   └── dogs/              # 30 dog images
└── data/
    ├── listings.json      # Dog metadata + encrypted data
    └── identities.json    # Shutter identities (generated)
```

## 🚀 Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Register Identities

Register 30 Shutter identities (one per dog):

```bash
node scripts/register-all-dogs.js
```

This creates `data/identities.json` with identity data for each dog.

### 3. Encrypt Images

Generate the encryption tool:

```bash
node scripts/prepare-encryption.js
```

Then:
1. Start proxy: `node scripts/proxy-server.js`
2. Open: http://localhost:3001/encrypt-dogs.html
3. Click "Start Encryption"
4. Save downloaded file as `data/listings.json`

### 4. Start the App

```bash
node scripts/proxy-server.js
```

Open: http://localhost:3001

## 🧪 Run Tests

Automated test with Playwright:

```bash
node scripts/test-with-playwright.js
```

Or open the manual test:
- http://localhost:3001/test-wxdai-complete.html

## 🔐 How It Works

### Encryption Flow
1. Each dog image is encrypted with its unique Shutter identity
2. Encrypted data is stored in `listings.json`
3. Gallery shows blurred images

### Payment Flow
1. User clicks "Unlock Now" on a dog
2. MetaMask prompts for 0.002 WXDAI payment
3. Transfer to recipient address triggers Shutter event
4. Keypers detect event and publish decryption key

### Decryption Flow
1. App polls for decryption key
2. Once available, calls `/decrypt_commitment` API
3. Image decrypted and revealed to user
4. Unlock status saved in localStorage

## 📝 Key Files

- **test-wxdai-complete.html** - Proven working test case
- **app.js** - Production app (mirrors test logic)
- **proxy-server.js** - API proxy with decrypt endpoint
- **wxdai-test-data.json** - Validated test data

## 🔑 Configuration

Contract addresses (Chiado testnet):
- WXDAI: `0x18c8a7ec7897177e4529065a7e7b0878358b3bff`
- Recipient: `0x4533D16e20A0b1EA4D3d686A26F8c2627441a445`
- Price: 0.002 WXDAI per image

Shutter API:
- Base URL: `https://shutter-api.chiado.staging.shutter.network/api`
- API Key: Configured in `proxy-server.js`

## 🎯 Production Deployment

1. Register all 30 identities
2. Encrypt all 30 images
3. Deploy static files (HTML/JS/CSS/images)
4. Run proxy server on backend
5. Point frontend to production proxy URL

## ⚠️ Important Notes

- Uses Chiado testnet (not mainnet)
- Each dog requires separate WXDAI payment
- Decryption keys published by Keypers ~30 seconds after payment
- Unlocked images stored in browser localStorage
- Proxy server required for API calls (CORS)

## 🐕 Dog Images

30 AI-generated dog images in `images/dogs/`:
- dog-1_00001_.png through dog-30_00001_.png
- Generated with ComfyUI using themed prompts
- Each has unique metadata in listings.json
