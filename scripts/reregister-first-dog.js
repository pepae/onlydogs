// Re-register first dog with SDK to get correct identity
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function reregisterFirstDog() {
    console.log('🔄 Re-registering first dog with Shutter SDK...\n');
    
    const browser = await chromium.launch({ headless: false });
    const page = await browser.newPage();
    
    // Load the registration page
    const htmlPath = path.join(__dirname, '..', 'register-dogs.html');
    await page.goto(`file://${htmlPath}`);
    
    // Wait for page to load
    await page.waitForTimeout(1000);
    
    console.log('📄 Page loaded, registering first dog...');
    
    // Click register first dog button
    await page.click('#registerFirstBtn');
    
    // Wait for registration to complete (look for success message)
    await page.waitForSelector('.log-entry.success:has-text("Registration successful!")', { timeout: 30000 });
    
    console.log('✅ Registration complete!\n');
    
    // Get the downloaded identities data from the page
    await page.waitForTimeout(1000);
    
    // Click download button
    await page.click('#downloadBtn');
    
    console.log('📥 Identities downloaded, check your Downloads folder');
    console.log('⚠️  Copy the downloaded identities.json to data/identities.json');
    
    await page.waitForTimeout(2000);
    
    await browser.close();
    
    console.log('\n✅ Done! Now:');
    console.log('1. Check your Downloads folder for identities.json');
    console.log('2. Copy it to onlydogs/data/identities.json');
    console.log('3. Re-encrypt the first dog with the new identity');
}

reregisterFirstDog().catch(console.error);
