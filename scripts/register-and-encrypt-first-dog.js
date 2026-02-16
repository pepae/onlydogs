/**
 * Register a BRAND NEW identity for the first dog and encrypt it
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import fetch from 'node-fetch';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROXY_URL = 'http://localhost:3001';
const WXDAI_CONTRACT = '0x18c8a7ec7897177e4529065a7e7b0878358b3bff';
const RECIPIENT_ADDRESS = '0x4533D16e20A0b1EA4D3d686A26F8c2627441a445';  
const AMOUNT_DECIMAL = 2000000000000000; // Must be number, not string!

async function main() {
    console.log('🐕 Creating BRAND NEW identity for first dog\n');
    
    // Step 1: Generate random identity prefix
    console.log('🎲 Step 1: Generating random identity prefix...');
    const identityPrefixArray = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
        identityPrefixArray[i] = Math.floor(Math.random() * 256);
    }
    const identityPrefix = '0x' + Array.from(identityPrefixArray).map(b => b.toString(16).padStart(2, '0')).join('');
    console.log(`   ${identityPrefix.substring(0, 30)}...`);
    
    // Step 2: Compile trigger definition
    console.log('\n📝 Step 2: Compiling trigger definition...');
    const paddedAddress = '0x' + RECIPIENT_ADDRESS.slice(2).toLowerCase().padStart(64, '0');
    const triggerBody = {
        contract: WXDAI_CONTRACT,
        eventSig: 'Transfer(address indexed from, address indexed to, uint256 value)',
        arguments: [
            { name: 'to', op: 'eq', bytes: paddedAddress },
            { name: 'value', op: 'gte', number: String(AMOUNT_DECIMAL) }
        ]
    };
    
    console.log('Trigger compilation request:', JSON.stringify(triggerBody, null, 2));
    
    const compileResp = await fetch(`${PROXY_URL}/api/compile_event_trigger`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(triggerBody)
    });
    
    if (!compileResp.ok) {
        throw new Error(`Compile failed: ${await compileResp.text()}`);
    }
    
    const compileResult = await compileResp.json();
    const triggerDef = compileResult.trigger_definition || compileResult.triggerDefinition;
    console.log(`   ✅ Trigger: ${triggerDef.substring(0, 30)}...`);
    
    // Step 3: Register with Shutter
    console.log('\n📡 Step 3: Registering NEW identity with Shutter...');
    const registerResp = await fetch(`${PROXY_URL}/api/register_event_identity`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            identityPrefix: identityPrefix,
            triggerDefinition: triggerDef
        })
    });
    
    if (!registerResp.ok) {
        throw new Error(`Registration failed: ${await registerResp.text()}`);
    }
    
    const registerResult = await registerResp.json();
    const identity = registerResult.identity;
    const eon = registerResult.eon;
    const eonKey = registerResult.eon_key;
    
    console.log(`   ✅ Identity: ${identity}`);
    console.log(`   ✅ Eon: ${eon}`);
    console.log(`   ✅ Eon Key: ${eonKey.substring(0, 30)}...`);
    
    // Step 4: Verify registration
    console.log('\n🔍 Step 4: Verifying identity is registered...');
    const verifyResp = await fetch(`${PROXY_URL}/api/decrypt_commitment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            identity: identity,
            encryptedCommitment: '0x' + '00'.repeat(100), // dummy data
            eon: eon
        })
    });
    
    const verifyText = await verifyResp.text();
    if (verifyText.includes('identity has not been registerd yet')) {
        throw new Error('Registration failed - identity not found!');
    }
    console.log('   ✅ Identity IS registered with Shutter!');
    
    // Step 5: Encrypt dog image
    console.log('\n🔒 Step 5: Encrypting dog image...');
    console.log('   Opening browser to use Shutter SDK...');
    
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    
    // Navigate to a page that has the SDK
    await page.goto('http://localhost:3001/encrypt-first-dog.html');
    await page.waitForLoadState('networkidle');
    
    // Inject our encryption code
    const encryptedData = await page.evaluate(async ({ identity, eonKey, imagePath }) => {
        // Load image
        const response = await fetch(imagePath);
        const blob = await response.blob();
        const arrayBuffer = await blob.arrayBuffer();
        const imageBytes = new Uint8Array(arrayBuffer);
        const imageHex = '0x' + Array.from(imageBytes).map(b => b.toString(16).padStart(2, '0')).join('');
        
        // Generate sigma
        const sigmaArray = new Uint8Array(32);
        crypto.getRandomValues(sigmaArray);
        const sigma = '0x' + Array.from(sigmaArray).map(b => b.toString(16).padStart(2, '0')).join('');
        
        // Encrypt
        const shutterSDK = window.shutterSDK || await import('./shutter-sdk-browser.js');
        const encrypted = await shutterSDK.encryptData(imageHex, identity, eonKey, sigma);
        
        return encrypted;
    }, { identity, eonKey, imagePath: 'images/dogs/dog-1_00001_.jpg' });
    
    await browser.close();
    
    console.log(`   ✅ Encrypted! (${encryptedData.length} chars)`);
    
    // Step 6: Update files
    console.log('\n💾 Step 6: Saving to files...');
    
    // Update listings.json
    const listingsPath = path.join(__dirname, '..', 'data', 'listings.json');
    const listings = JSON.parse(fs.readFileSync(listingsPath, 'utf8'));
    listings.listings[0].identity = identity;
    listings.listings[0].eon = eon;
    listings.listings[0].eonKey = eonKey;
    listings.listings[0].encryptedImage = encryptedData;
    fs.writeFileSync(listingsPath, JSON.stringify(listings, null, 2));
    console.log('   ✅ Updated listings.json');
    
    // Create/update identities.json
    const identitiesPath = path.join(__dirname, '..', 'data', 'identities.json');
    const identitiesData = {
        identities: [{
            dogIndex: 0,
            dogName: listings.listings[0].name,
            identityPrefix: identityPrefix,
            identity: identity,
            eon: eon,
            eonKey: eonKey,
            triggerDefinition: triggerDef,
            registeredAt: new Date().toISOString()
        }]
    };
    fs.writeFileSync(identitiesPath, JSON.stringify(identitiesData, null, 2));
    console.log('   ✅ Created identities.json');
    
    console.log('\n🎉 SUCCESS!');
    console.log('═══════════════════════════════════════════════════════');
    console.log('✅ Registered BRAND NEW identity with Shutter');
    console.log('✅ Verified identity is registered');
    console.log('✅ Encrypted first dog with NEW identity');
    console.log('✅ Saved to listings.json and identities.json');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`\nIdentity: ${identity}`);
    console.log('\n📋 Next: Try unlocking in the app!\n');
}

main().catch(error => {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
    process.exit(1);
});
