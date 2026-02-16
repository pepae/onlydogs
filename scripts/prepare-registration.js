import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('🔐 PREPARING IDENTITY REGISTRATION');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

// Load listings
const listingsPath = path.join(__dirname, '..', 'data', 'listings.json');
const listings = JSON.parse(fs.readFileSync(listingsPath, 'utf8'));

console.log(`Loaded ${listings.listings.length} dogs\n`);
console.log('📝 Note: Identity registration requires the browser SDK.');
console.log('   Open http://localhost:3001/register-dogs.html to register identities.\n');

// WXDAI Contract on Chiado
const WXDAI_CONTRACT = '0x18c8a7ec7897177e4529065a7e7b0878358b3bff';
const RECIPIENT_ADDRESS = '0x4533D16e20A0b1EA4D3d686A26F8c2627441a445';
const AMOUNT = '0x071afd498d0000'; // 0.002 WXDAI in hex

// Create registration HTML page
const registerHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Register Dog Identities</title>
    <style>
        body { 
            font-family: system-ui, -apple-system, sans-serif; 
            padding: 40px; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: #1e293b;
            min-height: 100vh;
        }
        .container {
            max-width: 1000px;
            margin: 0 auto;
            background: white;
            border-radius: 16px;
            padding: 40px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        }
        h1 { margin-bottom: 20px; }
        .info { background: #dbeafe; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #0ea5e9; }
        button { 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
            color: white; 
            border: none; 
            padding: 15px 30px; 
            border-radius: 8px; 
            cursor: pointer; 
            font-size: 16px;
            font-weight: bold;
            margin: 10px 5px;
        }
        button:hover { transform: translateY(-2px); transition: transform 0.2s; }
        button:disabled { opacity: 0.5; cursor: not-allowed; }
        .log { padding: 8px; margin: 5px 0; border-radius: 4px; font-family: 'Courier New', monospace; font-size: 13px; }
        .success { background: #dcfce7; color: #166534; font-weight: bold; }
        .error { background: #fee2e2; color: #991b1b; font-weight: bold; }
        .info-log { background: #dbeafe; color: #0369a1; }
        .section { background: #f3f4f6; color: #374151; font-weight: bold; margin-top: 15px; }
        .progress { background: #e0e7ff; padding: 15px; border-radius: 8px; margin: 20px 0; }
        .progress-bar { background: #ddd; height: 30px; border-radius: 15px; overflow: hidden; margin-top: 10px; }
        .progress-fill { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); height: 100%; transition: width 0.3s; text-align: center; line-height: 30px; color: white; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔐 Register Dog Identities</h1>
        <div class="info">
            <strong>Configuration:</strong><br>
            • WXDAI Contract: ${WXDAI_CONTRACT}<br>
            • Recipient: ${RECIPIENT_ADDRESS}<br>
            • Amount: 0.002 WXDAI<br>
            • Total Dogs: ${listings.listings.length}
        </div>

        <div>
            <button onclick="registerOne()" id="registerOneBtn">Register First Dog (#1)</button>
            <button onclick="registerAll()" id="registerAllBtn">Register All Dogs</button>
            <button onclick="downloadIdentities()" id="downloadBtn" style="background: #10b981;" disabled>💾 Download identities.json</button>
        </div>

        <div class="progress" id="progressContainer" style="display: none;">
            <div><strong>Progress:</strong> <span id="progressText">0 / ${listings.listings.length}</span></div>
            <div class="progress-bar">
                <div class="progress-fill" id="progressBar" style="width: 0%">0%</div>
            </div>
        </div>
        
        <div id="log"></div>
    </div>

    <script src="blst.js"></script>
    <script type="module">
        import * as shutterSDK from './shutter-sdk-browser.js';
        
        const listings = ${JSON.stringify(listings.listings, null, 2)};
        const registeredIdentities = [];

        const API_KEY = 'ffef9470a40cb81d0b3aecec7b43ac2b3e9770f164e22314ec1f2146fbd55d67';
        const CHIADO_API = 'https://shutter-api.chiado.staging.shutter.network/api';
        const WXDAI_CONTRACT = '${WXDAI_CONTRACT}';
        const RECIPIENT_ADDRESS = '${RECIPIENT_ADDRESS}';
        const AMOUNT = '${AMOUNT}';

        function log(msg, type = 'info-log') {
            const logDiv = document.getElementById('log');
            const entry = document.createElement('div');
            entry.className = 'log ' + type;
            entry.textContent = msg;
            logDiv.appendChild(entry);
            console.log(msg);
            logDiv.scrollTop = logDiv.scrollHeight;
        }

        function updateProgress(current, total) {
            const container = document.getElementById('progressContainer');
            const text = document.getElementById('progressText');
            const bar = document.getElementById('progressBar');
            
            container.style.display = 'block';
            text.textContent = \`\${current} / \${total}\`;
            const percent = Math.round((current / total) * 100);
            bar.style.width = percent + '%';
            bar.textContent = percent + '%';
        }

        function buildTriggerDefinition() {
            // ERC20 Transfer event signature: Transfer(address indexed from, address indexed to, uint256 value)
            const transferSignature = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
            
            // Recipient padded to 32 bytes (topic3)
            const recipientPadded = '0x' + RECIPIENT_ADDRESS.slice(2).padStart(64, '0');
            
            // Encode trigger definition (same format as successful test)
            const encoded = 
                '0x01' + // event-based trigger type
                'f86d' + // RLP encoding prefix
                '94' + WXDAI_CONTRACT.slice(2) + // contract address
                'f8' + // RLP list prefix
                '56' + // length
                'e2' + // topic length prefix
                '05' + transferSignature.slice(2) + // topic1: Transfer signature
                'e4' + // topic length prefix
                '02' + // match type (any)
                '05' + recipientPadded.slice(2) + // topic3: recipient (padded)
                'cb' + // value condition
                '04c9' + // greater than or equal
                '04' + AMOUNT.slice(2).padStart(16, '0'); // minimum amount
            
            return encoded;
        }

        async function registerDogIdentity(dogIndex) {
            const dog = listings[dogIndex];
            log(\`\\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\`, 'section');
            log(\`Registering Dog #\${dogIndex + 1}: \${dog.name}\`, 'section');
            log(\`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\`, 'section');
            
            try {
                // Generate identity prefix (32 random bytes)
                const identityPrefixArray = new Uint8Array(32);
                crypto.getRandomValues(identityPrefixArray);
                const identityPrefix = '0x' + Array.from(identityPrefixArray).map(b => b.toString(16).padStart(2, '0')).join('');
                log(\`   Identity Prefix: \${identityPrefix.substring(0, 20)}...\`, 'info-log');
                
                // Build trigger definition
                const triggerDef = buildTriggerDefinition();
                log(\`   Trigger: WXDAI Transfer >= 0.002 to \${RECIPIENT_ADDRESS.substring(0, 10)}...\`, 'info-log');
                
                // Register with API
                log('   📡 Calling /register_event_identity...', 'info-log');
                const response = await fetch(\`\${CHIADO_API}/register_event_identity\`, {
                    method: 'POST',
                    headers: {
                        'Authorization': \`Bearer \${API_KEY}\`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        identityPrefix: identityPrefix,
                        triggerDefinition: triggerDef
                    })
                });
                
                if (!response.ok) {
                    const error = await response.text();
                    throw new Error(\`Registration failed: \${response.status} - \${error}\`);
                }
                
                const result = await response.json();
                const message = result.message || result;
                
                log(\`   ✅ Registration successful!\`, 'success');
                log(\`   Identity: \${message.identity}\`, 'success');
                log(\`   Eon: \${message.eon}\`, 'success');
                if (message.eon_key) {
                    log(\`   Eon Key: \${message.eon_key.substring(0, 20)}...\`, 'success');
                }
                
                // Store identity data
                const identityData = {
                    dogIndex,
                    dogName: dog.name,
                    identityPrefix,
                    identity: message.identity,
                    eon: message.eon,
                    eonKey: message.eon_key || null,
                    triggerDefinition: triggerDef,
                    registeredAt: new Date().toISOString()
                };
                
                registeredIdentities.push(identityData);
                
                // Enable download button if we have identities
                document.getElementById('downloadBtn').disabled = false;
                
                return identityData;
                
            } catch (error) {
                log(\`   ❌ Registration failed: \${error.message}\`, 'error');
                console.error(error);
                throw error;
            }
        }

        window.registerOne = async function() {
            const btn = document.getElementById('registerOneBtn');
            btn.disabled = true;
            
            try {
                await registerDogIdentity(0);
                log(\`\\n🎉 First dog registered successfully!\`, 'success');
                log(\`   You can now test payment/decryption or register all dogs.\`, 'info-log');
            } catch (error) {
                log(\`❌ Failed to register: \${error.message}\`, 'error');
            } finally {
                btn.disabled = false;
            }
        };

        window.registerAll = async function() {
            const btn = document.getElementById('registerAllBtn');
            const oneBtn = document.getElementById('registerOneBtn');
            btn.disabled = true;
            oneBtn.disabled = true;
            
            document.getElementById('log').innerHTML = '';
            log('🔐 Starting bulk registration...', 'section');
            log(\`Total dogs to register: \${listings.length}\\n\`, 'info-log');
            
            let successCount = 0;
            let errorCount = 0;
            
            for (let i = 0; i < listings.length; i++) {
                try {
                    await registerDogIdentity(i);
                    successCount++;
                    updateProgress(i + 1, listings.length);
                    
                    // Rate limiting: 2 second delay between registrations
                    if (i < listings.length - 1) {
                        log(\`   ⏳ Waiting 2 seconds before next registration...\\n\`, 'info-log');
                        await new Promise(resolve => setTimeout(resolve, 2000));
                    }
                    
                } catch (error) {
                    errorCount++;
                    updateProgress(i + 1, listings.length);
                }
            }
            
            log(\`\\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\`, 'section');
            log(\`✅ REGISTRATION COMPLETE!\`, 'section');
            log(\`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\`, 'section');
            log(\`\\n📊 Results:\`, 'info-log');
            log(\`   ✅ Success: \${successCount}\`, 'success');
            if (errorCount > 0) {
                log(\`   ❌ Errors: \${errorCount}\`, 'error');
            }
            log(\`   Total Registered: \${registeredIdentities.length}\\n\`, 'info-log');
            log(\`💾 Click "Download identities.json" to save the identities\`, 'info-log');
            
            btn.disabled = false;
            oneBtn.disabled = false;
        };

        window.downloadIdentities = function() {
            if (registeredIdentities.length === 0) {
                alert('No identities to download!');
                return;
            }
            
            // Sort by dogIndex
            const sorted = registeredIdentities.sort((a, b) => a.dogIndex - b.dogIndex);
            
            const json = JSON.stringify(sorted, null, 2);
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'identities.json';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            log(\`\\n💾 Downloaded identities.json with \${sorted.length} identities\`, 'success');
            log(\`📁 Save this file as: data/identities.json\`, 'info-log');
        };
    </script>
</body>
</html>`;

const outputPath = path.join(__dirname, '..', 'register-dogs.html');
fs.writeFileSync(outputPath, registerHtml);

console.log('✅ Created register-dogs.html');
console.log(`📁 File: ${outputPath}\n`);
console.log('🚀 Next steps:');
console.log('   1. npm start (start proxy server)');
console.log('   2. Open http://localhost:3001/register-dogs.html');
console.log('   3. Click "Register First Dog (#1)" or "Register All Dogs"');
console.log('   4. Download identities.json and save as data/identities.json');
console.log('');
