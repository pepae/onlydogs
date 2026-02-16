import { chromium } from 'playwright';

async function testRegistration() {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🧪 TESTING REGISTRATION PAGE');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    const errors = [];
    const consoleMessages = [];
    const failedRequests = [];

    // Track console messages
    page.on('console', msg => {
        const text = msg.text();
        consoleMessages.push({ type: msg.type(), text });
        console.log(`[${msg.type()}] ${text}`);
    });

    // Track JavaScript errors
    page.on('pageerror', error => {
        errors.push(error.message);
        console.error('❌ JavaScript Error:', error.message);
    });

    // Track failed requests
    page.on('requestfailed', request => {
        failedRequests.push({
            url: request.url(),
            failure: request.failure()
        });
        console.error('❌ Failed Request:', request.url(), request.failure());
    });

    // Track network requests
    page.on('response', async response => {
        if (!response.ok() && response.url().includes('api')) {
            console.error(`❌ API Error: ${response.url()} - ${response.status()}`);
            try {
                const body = await response.text();
                console.error(`   Response: ${body.substring(0, 200)}`);
            } catch (e) {}
        }
    });

    try {
        console.log('📝 Loading registration page...');
        await page.goto('http://localhost:3001/register-dogs.html', { 
            waitUntil: 'networkidle',
            timeout: 30000 
        });
        console.log('✅ Page loaded\n');

        // Check page elements
        console.log('📝 Checking page elements...');
        const title = await page.textContent('h1');
        console.log(`   Title: "${title}"`);
        
        const registerOneBtn = await page.locator('#registerOneBtn');
        if (await registerOneBtn.count() > 0) {
            console.log('   ✅ Register One button found');
        } else {
            console.log('   ❌ Register One button NOT found');
        }

        const registerAllBtn = await page.locator('#registerAllBtn');
        if (await registerAllBtn.count() > 0) {
            console.log('   ✅ Register All button found');
        } else {
            console.log('   ❌ Register All button NOT found');
        }

        // Wait a moment for scripts to load
        await page.waitForTimeout(2000);

        console.log('\n📝 Clicking "Register First Dog (#1)" button...\n');
        await registerOneBtn.click();

        // Wait for registration to complete (or fail)
        await page.waitForTimeout(10000);

        // Check for success or error messages
        const logs = await page.locator('.log').allTextContents();
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('📊 REGISTRATION LOG OUTPUT:');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        logs.forEach(log => console.log(log));

        // Check for success indicators
        const successLogs = logs.filter(log => log.includes('✅') || log.includes('successful'));
        const errorLogs = logs.filter(log => log.includes('❌') || log.includes('failed'));

        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('📊 TEST RESULTS:');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`Success messages: ${successLogs.length}`);
        console.log(`Error messages: ${errorLogs.length}`);
        console.log(`JavaScript errors: ${errors.length}`);
        console.log(`Failed requests: ${failedRequests.length}`);

        if (errorLogs.length > 0) {
            console.log('\n❌ ERRORS FOUND:');
            errorLogs.forEach(err => console.log(`   ${err}`));
        }

        if (errors.length > 0) {
            console.log('\n❌ JAVASCRIPT ERRORS:');
            errors.forEach(err => console.log(`   ${err}`));
        }

        if (failedRequests.length > 0) {
            console.log('\n❌ FAILED REQUESTS:');
            failedRequests.forEach(req => console.log(`   ${req.url}: ${req.failure?.errorText}`));
        }

        // Take screenshot
        await page.screenshot({ path: 'test-registration-screenshot.png', fullPage: true });
        console.log('\n📸 Screenshot saved: test-registration-screenshot.png');

        // Check if download button is enabled (indicates success)
        const downloadBtn = await page.locator('#downloadBtn');
        const isDisabled = await downloadBtn.getAttribute('disabled');
        
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        if (successLogs.length > 0 && errorLogs.length === 0 && isDisabled === null) {
            console.log('✅ REGISTRATION TEST PASSED!');
        } else {
            console.log('❌ REGISTRATION TEST FAILED!');
            if (errorLogs.length > 0) {
                console.log('   Reason: Error messages detected');
            }
            if (isDisabled !== null) {
                console.log('   Reason: Download button still disabled (no identities registered)');
            }
        }
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    } catch (error) {
        console.error('\n❌ Test failed with error:', error.message);
        await page.screenshot({ path: 'test-registration-error.png', fullPage: true });
    } finally {
        await browser.close();
    }
}

testRegistration().catch(console.error);
