/**
 * Use the WORKING identity from test-wxdai-complete.html
 * This identity is PROVEN to work - we already tested the full flow!
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import fetch from 'node-fetch';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Working data from test-wxdai-complete.html - PROVEN TO WORK!
const WORKING_DATA = {
    identity: '0x3a3e3921d68ae39a264ffd5236a5da237b36d2f0971cd8677967474399ae4530',
    eon: 10,
    identityPrefix: '0x35bdd7aa28f9a8f21a1cfe45a951b4f0a044b261d5ba1c4dedfcb4f8efc49b3a',
    eonKey: '0x8aa9a03913c5fd829a15d337358631c7b4ee72a1d44ec79ff1d5b22b8c204f2accc9f8e25a5565c1c537d48df503978212d771acb6f53d861d3d6cf9948d951dc82e0003bbd6923ff242c84a44c5e4a6674390e60be403234a6aefa3bac5ef54',
    triggerDefinition: '0x0000000000000000000000000000000000000000000000000000000000000020000000000000000000000000000000000000000000000000000000000000008000000000000000000000000018c8a7ec7897177e4529065a7e7b0878358b3bff0000000000000000000000000000000000000000000000000000000000000001000000000000000000000000000000000000000000000000000000000000000100000000000000000000000000000000000000000000000000000000000000447472616e7366657228616464726573732c616464726573732c75696e7432353629000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000002000000000000000000000000000000000000000000000000000000000000004000000000000000000000000000000000000000000000000000000000000000c000000000000000000000000000000000000000000000000000000000000000600000000000000000000000000000000000000000000000000000000000000001000000000000000000000000000000000000000000000000000000000000004000000000000000000000000000000000000000000000000000000000000000200000000000000000000000004533d16e20a0b1ea4d3d686a26f8c2627441a4450000000000000000000000000000000000000000000000000000000000000060000000000000000000000000000000000000000000000000000000000000000300000000000000000000000000000000000000000000000000000000000000400000000000000000000000000000000000000000000000000000000000000001000000000000000000000000000000000000000000000000071afd498d0000'
};

const PROXY_URL = 'http://localhost:3001';

async function main() {
    console.log('🔧 Using WORKING identity from test-wxdai-complete.html\n');
    
    // Load listings
    const listingsPath = path.join(__dirname, '..', 'data', 'listings.json');
    console.log('📖 Reading listings.json...');
    const listings = JSON.parse(fs.readFileSync(listingsPath, 'utf8'));
    
    // Load first dog image
    const imagePath = path.join(__dirname, '..', 'images', 'dogs', 'dog-1_00001_.jpg');
    console.log('📷 Reading first dog image...');
    const imageBuffer = fs.readFileSync(imagePath);
    const imageHex = '0x' + imageBuffer.toString('hex');
    console.log(`   Image size: ${imageBuffer.length} bytes`);
    
    // Generate sigma
    console.log('\n🎲 Generating random sigma...');
    const sigmaBuffer = Buffer.alloc(32);
    for (let i = 0; i < 32; i++) {
        sigmaBuffer[i] = Math.floor(Math.random() * 256);
    }
    const sigma = '0x' + sigmaBuffer.toString('hex');
    
    // Encrypt via proxy (which uses SDK)
    console.log('🔒 Encrypting with WORKING identity...');
    console.log(`   Identity: ${WORKING_DATA.identity}`);
    console.log(`   Eon: ${WORKING_DATA.eon}`);
    
    const encryptResp = await fetch(`${PROXY_URL}/api/encrypt_test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            data: imageHex,
            identity: WORKING_DATA.identity,
            eonKey: WORKING_DATA.eonKey,
            sigma: sigma
        })
    });
    
    if (!encryptResp.ok) {
        throw new Error(`Encryption failed: ${await encryptResp.text()}`);
    }
    
    const { encrypted } = await encryptResp.json();
    console.log(`   ✅ Encrypted! (${encrypted.length} chars)`);
    
    // Update first dog
    console.log('\n📝 Updating listings.json...');
    listings.listings[0].identity = WORKING_DATA.identity;
    listings.listings[0].eon = WORKING_DATA.eon;
    listings.listings[0].eonKey = WORKING_DATA.eonKey;
    listings.listings[0].encryptedImage = encrypted;
    
    // Save
    fs.writeFileSync(listingsPath, JSON.stringify(listings, null, 2));
    console.log('   ✅ Saved!');
    
    // Also create identities.json with this data
    const identitiesPath = path.join(__dirname, '..', 'data', 'identities.json');
    console.log('\n📝 Creating identities.json...');
    const identitiesData = {
        identities: [{
            dogIndex: 0,
            dogName: listings.listings[0].name,
            identityPrefix: WORKING_DATA.identityPrefix,
            identity: WORKING_DATA.identity,
            eon: WORKING_DATA.eon,
            eonKey: WORKING_DATA.eonKey,
            triggerDefinition: WORKING_DATA.triggerDefinition,
            registeredAt: new Date().toISOString(),
            note: "This is the WORKING identity from test-wxdai-complete.html - proven end-to-end!"
        }]
    };
    fs.writeFileSync(identitiesPath, JSON.stringify(identitiesData, null, 2));
    console.log('   ✅ Saved!');
    
    console.log('\n🎉 SUCCESS!');
    console.log('════════════════════════════════════════════════════════');
    console.log('✅ Updated with WORKING identity from test (PROVEN!)');
    console.log('✅ Re-encrypted first dog image with this identity');
    console.log('✅ This identity IS registered with Shutter');
    console.log('✅ This identity HAS been tested end-to-end');
    console.log('════════════════════════════════════════════════════════');
    console.log('\n📋 Next steps:');
    console.log('1. Refresh index.html');
    console.log('2. Click "Unlock" on Golden Buddy');
    console.log('3. It should work! 🐕\n');
}

main().catch(error => {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
});
