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

// Load listings
const listingsPath = path.join(__dirname, '..', 'data', 'listings.json');
const listings = JSON.parse(fs.readFileSync(listingsPath, 'utf8'));

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('🔐 REGISTERING ONLYDOGS IDENTITIES');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
console.log(`Total dogs to register: ${listings.listings.length}\n`);

// Build trigger definition
function buildTriggerDefinition() {
    // ERC20 Transfer event signature
    const transferSignature = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
    
    // Event definition: Transfer(address indexed from, address indexed to, uint256 value)
    // topic1 = transferSignature
    // topic2 = any address (we don't care who sends)
    // topic3 = RECIPIENT_ADDRESS (padded to 32 bytes)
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

async function registerIdentity(dogIndex) {
    try {
        console.log(`\n📝 Registering dog #${dogIndex + 1}...`);
        
        // Generate identity prefix (32 random bytes)
        const identityPrefix = '0x' + crypto.randomBytes(32).toString('hex');
        console.log(`   Identity Prefix: ${identityPrefix}`);
        
        // Build trigger definition
        const triggerDef = buildTriggerDefinition();
        console.log(`   Trigger: WXDAI Transfer >= 0.002 to ${RECIPIENT_ADDRESS}`);
        
        // Register with API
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
        
        console.log(`   ✅ Registered!`);
        console.log(`   Identity: ${message.identity}`);
        console.log(`   Eon: ${message.eon}`);
        
        return {
            dogIndex,
            identityPrefix,
            identity: message.identity,
            eon: message.eon,
            eonKey: message.eon_key,
            triggerDefinition: triggerDef
        };
        
    } catch (error) {
        console.error(`   ❌ Failed to register dog #${dogIndex + 1}:`, error.message);
        return null;
    }
}

async function registerAll() {
    const identities = [];
    
    for (let i = 0; i < listings.listings.length; i++) {
        const identity = await registerIdentity(i);
        if (identity) {
            identities.push(identity);
        }
        
        // Add delay to avoid rate limiting
        if (i < listings.listings.length - 1) {
            console.log('   ⏳ Waiting 2 seconds...');
            await new Promise(resolve => setTimeout(resolve, 2000));
        }
    }
    
    // Save identities
    const outputPath = path.join(__dirname, '..', 'data', 'identities.json');
    fs.writeFileSync(outputPath, JSON.stringify(identities, null, 2));
    
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`✅ Successfully registered ${identities.length}/${listings.listings.length} identities`);
    console.log(`📁 Saved to: ${outputPath}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    if (identities.length < listings.listings.length) {
        console.log('⚠️  Some registrations failed. Retry those manually.\n');
    }
}

registerAll().catch(error => {
    console.error('\n❌ Registration failed:', error);
    process.exit(1);
});
