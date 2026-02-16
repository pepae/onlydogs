import fetch from 'node-fetch';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SHUTTER_API = 'https://shutter-api.chiado.staging.shutter.network/api';
const API_KEY = 'ffef9470a40cb81d0b3aecec7b43ac2b3e9770f164e22314ec1f2146fbd55d67';

// WXDAI Contract on Chiado
const WXDAI_CONTRACT = '0x18c8a7ec7897177e4529065a7e7b0878358b3bff';
const RECIPIENT_ADDRESS = '0x4533D16e20A0b1EA4D3d686A26F8c2627441a445';
const AMOUNT = '0x071afd498d0000'; // 0.002 WXDAI in hex

// Build trigger definition (same as successful test)
function buildTriggerDefinition() {
    // ERC20 Transfer event signature
    const transferSignature = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
    
    // Recipient padded to 32 bytes
    const recipientPadded = '0x' + RECIPIENT_ADDRESS.slice(2).padStart(64, '0');
    
    // Encode trigger definition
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
        '05' + recipientPadded.slice(2) + // topic2: recipient (padded)
        'cb' + // value condition
        '04c9' + // greater than or equal
        '04' + AMOUNT.slice(2).padStart(16, '0'); // minimum amount
    
    return encoded;
}

async function registerDog(dogIndex) {
    try {
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`🔐 Registering Dog #${dogIndex + 1}`);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        
        // Generate identity prefix (32 random bytes)
        const identityPrefix = '0x' + crypto.randomBytes(32).toString('hex');
        console.log('   Identity Prefix:', identityPrefix);
        
        // Build trigger definition
        const triggerDef = buildTriggerDefinition();
        console.log('   Trigger: WXDAI Transfer >= 0.002 to', RECIPIENT_ADDRESS);
        console.log('   Contract:', WXDAI_CONTRACT);
        
        // Register with API
        console.log('\n📡 Registering with Shutter API...');
        const url = `${SHUTTER_API}/event/register`;
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                identityPrefix: identityPrefix,
                triggerDefinition: triggerDef
            })
        });
        
        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Registration failed: ${response.status} - ${error}`);
        }
        
        const result = await response.json();
        const message = result.message || result;
        
        console.log('✅ Registration successful!\n');
        console.log('   Identity:', message.identity);
        console.log('   Eon:', message.eon);
        console.log('   Eon Key:', message.eon_key?.substring(0, 20) + '...');
        
        // Prepare identity data
        const identityData = {
            dogIndex,
            identityPrefix,
            identity: message.identity,
            eon: message.eon,
            eonKey: message.eon_key,
            triggerDefinition: triggerDef,
            registeredAt: new Date().toISOString()
        };
        
        // Load or create identities.json
        const identitiesPath = path.join(__dirname, '..', 'data', 'identities.json');
        let identities = [];
        
        if (fs.existsSync(identitiesPath)) {
            identities = JSON.parse(fs.readFileSync(identitiesPath, 'utf8'));
            console.log(`\n📂 Loaded existing identities file (${identities.length} entries)`);
        }
        
        // Check if this dog already has an identity
        const existingIndex = identities.findIndex(i => i.dogIndex === dogIndex);
        if (existingIndex >= 0) {
            console.log(`⚠️  Dog #${dogIndex + 1} already registered, updating...`);
            identities[existingIndex] = identityData;
        } else {
            identities.push(identityData);
        }
        
        // Sort by dogIndex
        identities.sort((a, b) => a.dogIndex - b.dogIndex);
        
        // Save
        fs.writeFileSync(identitiesPath, JSON.stringify(identities, null, 2));
        
        console.log(`\n✅ Saved to: ${identitiesPath}`);
        console.log(`📊 Total registered: ${identities.length} dogs`);
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('✅ REGISTRATION COMPLETE!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        
        console.log('🎯 Next steps:');
        console.log(`   1. Dog #${dogIndex + 1} is now registered`);
        console.log('   2. Make a 0.002 WXDAI payment to unlock');
        console.log('   3. Keypers will publish the decryption key');
        
        return identityData;
        
    } catch (error) {
        console.error('\n❌ Registration failed:', error.message);
        console.error('Full error:', error);
        process.exit(1);
    }
}

// Get dog index from command line or default to 0
const dogIndex = process.argv[2] ? parseInt(process.argv[2]) : 0;

if (isNaN(dogIndex) || dogIndex < 0 || dogIndex > 29) {
    console.error('❌ Invalid dog index. Use: node register-dog.js [0-29]');
    console.error('   Example: node register-dog.js 0  (registers first dog)');
    process.exit(1);
}

registerDog(dogIndex);
