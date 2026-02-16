# OnlyDogs - WXDAI-Gated Dog Gallery

🐕 **Premium AI-generated dog art unlocked with WXDAI payments on Chiado testnet**

Built with [Shutter Network](https://shutter.network) encryption.

---

## ✅ Validated & Working

**Complete end-to-end test passed:**
- Encryption with Shutter SDK ✅
- WXDAI payment trigger ✅  
- Keyper decryption key publication ✅
- API decryption ✅

📄 **Test file:** [test-wxdai-complete.html](test-wxdai-complete.html)  
🤖 **Automated:** `npm test`

---

## 🚀 Quick Start

```bash
# Install
npm install

# Setup (register identities + prepare encryption)
npm run register
npm run encrypt

# Start server
npm start
```

Open http://localhost:3001/encrypt-dogs.html → Encrypt images → Save as `data/listings.json`

Then open http://localhost:3001 to use the app!

---

## 📖 Documentation

- **[QUICKSTART.md](QUICKSTART.md)** - Get started in 5 minutes
- **[README.md](README.md)** - Full documentation

---

## 🎨 Features

- 30 unique AI-generated dog images
- Shutter Network encryption
- WXDAI payment gating (0.002 per image)
- Instant decryption after payment
- MetaMask integration
- Chiado testnet

---

## 🔐 How It Works

1. **Encrypt** - Images encrypted with unique Shutter identities
2. **Display** - Gallery shows blurred previews
3. **Pay** - User pays 0.002 WXDAI to unlock
4. **Decrypt** - Keypers publish key, image revealed

---

## 📁 Structure

```
├── index.html                   # Main app
├── app.js                       # Frontend logic
├── test-wxdai-complete.html     # Validated test
├── scripts/
│   ├── proxy-server.js          # API server
│   ├── register-all-dogs.js     # Setup identities
│   ├── prepare-encryption.js    # Encryption tool
│   └── test-with-playwright.js  # Automated test
├── images/dogs/                 # 30 dog images
└── data/
    ├── listings.json            # Metadata + encrypted data
    └── identities.json          # Shutter identities
```

---

## 🛠 NPM Scripts

- `npm start` - Start proxy server
- `npm test` - Run automated tests
- `npm run register` - Register 30 identities
- `npm run encrypt` - Prepare encryption tool

---

## 🌐 Configuration

**Chiado Testnet:**
- WXDAI: `0x18c8a7ec7897177e4529065a7e7b0878358b3bff`
- Recipient: `0x4533D16e20A0b1EA4D3d686A26F8c2627441a445`
- Price: 0.002 WXDAI per unlock

**Shutter API:**
- Chiado Staging API
- Key stored in proxy-server.js

---

## 📝 License

MIT

---

**Built with ❤️ using Shutter Network**
