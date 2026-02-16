import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('🔐 ENCRYPTING DOG IMAGES');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

// Load identities
const identitiesPath = path.join(__dirname, '..', 'data', 'identities.json');
if (!fs.existsSync(identitiesPath)) {
    console.error('❌ Identities not found. Run register-all-dogs.js first!');
    process.exit(1);
}

const identities = JSON.parse(fs.readFileSync(identitiesPath, 'utf8'));
console.log(`Loaded ${identities.length} identities\n`);

// Load listings
const listingsPath = path.join(__dirname, '..', 'data', 'listings.json');
const listings = JSON.parse(fs.readFileSync(listingsPath, 'utf8'));

console.log('📝 Note: Image encryption requires the browser SDK.');
console.log('   Open http://localhost:3001/encrypt-dogs.html to encrypt images.\n');

console.log('After encryption, update listings.json with encrypted data.\n');

// Create encryption HTML page
const encryptHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Encrypt Dog Images</title>
    <style>
        body { font-family: monospace; padding: 40px; background: #1e293b; color: #e2e8f0; }
        button { background: #667eea; color: white; border: none; padding: 12px 24px; border-radius: 6px; cursor: pointer; font-size: 16px; }
        .log { padding: 8px; margin: 5px 0; border-radius: 4px; }
        .success { background: #166534; color: #dcfce7; }
        .error { background: #991b1b; color: #fee2e2; }
        .info { background: #0369a1; color: #dbeafe; }
    </style>
</head>
<body>
    <h1>🔐 Encrypt Dog Images</h1>
    <button onclick="encryptAll()">Start Encryption</button>
    <div id="log"></div>

    <script src="blst.js"></script>
    <script type="module">
        import * as shutterSDK from './shutter-sdk-browser.js';
        
        const identities = ${JSON.stringify(identities, null, 2)};
        const listings = ${JSON.stringify(listings.listings, null, 2)};

        function log(msg, type = 'info') {
            const logDiv = document.getElementById('log');
            const entry = document.createElement('div');
            entry.className = 'log ' + type;
            entry.textContent = msg;
            logDiv.appendChild(entry);
            console.log(msg);
        }

        async function encryptImage(imageUrl, identity) {
            // Load image as bytes
            const response = await fetch(imageUrl);
            const blob = await response.blob();
            const arrayBuffer = await blob.arrayBuffer();
            const bytes = new Uint8Array(arrayBuffer);
            
            // Convert to hex
            const hex = '0x' + Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
            
            // Generate sigma
            const sigmaArray = new Uint8Array(32);
            crypto.getRandomValues(sigmaArray);
            const sigma = '0x' + Array.from(sigmaArray).map(b => b.toString(16).padStart(2, '0')).join('');
            
            // Encrypt (using identity, not identityPrefix - same as successful test!)
            const encrypted = await shutterSDK.encryptData(
                hex,
                identity.identity,
                identity.eonKey,
                sigma
            );
            
            return encrypted;
        }

        window.encryptAll = async function() {
            log('Starting encryption process...');
            const results = [];
            
            for (let i = 0; i < listings.length; i++) {
                try {
                    log(\`\\n📝 Encrypting dog #\${i + 1}: \${listings[i].name}...\`, 'info');
                    
                    const imageUrl = 'images/dogs/' + listings[i].image;
                    const encrypted = await encryptImage(imageUrl, identities[i]);
                    
                    results.push({
                        ...listings[i],
                        encryptedImage: encrypted
                    });
                    
                    log(\`   ✅ Encrypted! Length: \${encrypted.length} chars\`, 'success');
                    
                } catch (error) {
                    log(\`   ❌ Failed: \${error.message}\`, 'error');
                    results.push(listings[i]);
                }
            }
            
            // Download results
            log('\\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
            log('✅ Encryption complete!', 'success');
            log('Downloading encrypted-listings.json...');
            
            const blob = new Blob([JSON.stringify({ listings: results }, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'encrypted-listings.json';
            a.click();
            
            log('📁 Save this file as data/listings.json', 'success');
        };
    </script>
</body>
</html>`;

// Save encryption page
const encryptPagePath = path.join(__dirname, '..', 'encrypt-dogs.html');
fs.writeFileSync(encryptPagePath, encryptHtml);

console.log('✅ Created encryption page: encrypt-dogs.html');
console.log('📝 To encrypt images:');
console.log('   1. Start proxy: node scripts/proxy-server.js');
console.log('   2. Open: http://localhost:3001/encrypt-dogs.html');
console.log('   3. Click "Start Encryption"');
console.log('   4. Save downloaded file as data/listings.json\n');
