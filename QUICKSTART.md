# OnlyDogs - Quick Start Guide

## 🎯 Overview

OnlyDogs is a web app where users pay 0.002 WXDAI to unlock premium dog images using Shutter encryption on Chiado testnet.

## ✅ Verified Working

The complete flow has been tested and validated:
1. ✅ Image encrypted with Shutter SDK
2. ✅ WXDAI payment triggers Shutter event
3. ✅ Keypers detect Transfer and publish key
4. ✅ API decrypts image successfully

See [test-wxdai-complete.html](test-wxdai-complete.html) - Run with Playwright: `node scripts/test-with-playwright.js`

## 🚀 Get Started

### Option 1: Automated Setup

```bash
setup.bat
```

### Option 2: Manual Setup

```bash
# Install dependencies
npm install

# Register 30 Shutter identities
node scripts/register-all-dogs.js

# Prepare encryption tool
node scripts/prepare-encryption.js

# Start server
node scripts/proxy-server.js
```

### Encrypt Images

1. Open: http://localhost:3001/encrypt-dogs.html
2. Click "Start Encryption"
3. Save as `data/listings.json`

### Launch App

Open: http://localhost:3001

## 📱 Using the App

1. **Connect Wallet** - MetaMask on Chiado testnet
2. **Browse Dogs** - 30 AI-generated dogs (blurred)
3. **Unlock** - Pay 0.002 WXDAI to decrypt
4. **Enjoy** - High-res image revealed

## 🔧 Development

**Test Suite:**
```bash
node scripts/test-with-playwright.js
```

**Manual Test:**
http://localhost:3001/test-wxdai-complete.html

## 📊 Status

- [x] Image generation (30 dogs)
- [x] Encryption/decryption tested
- [x] Payment flow validated
- [x] Full app built
- [ ] Identities registered (run setup)
- [ ] Images encrypted (run encryption tool)

## 🔑 Key Files

- `index.html` - Main gallery
- `app.js` - Frontend logic (mirrors test)
- `scripts/proxy-server.js` - Backend API
- `test-wxdai-complete.html` - Working test case
- `data/listings.json` - Dog metadata + encrypted images

## 💡 Tips

- Chiado testnet only (free test ETH/WXDAI)
- Each unlock requires separate payment
- Unlocked images cached in localStorage
- Decryption takes ~30 seconds after payment
