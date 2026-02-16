import { chromium } from 'playwright';

async function testApp() {
  console.log('🚀 Starting OnlyDogs App Test...\n');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  const errors = [];
  const failedResources = [];
  
  // Listen to console errors
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push('Console Error: ' + msg.text());
    }
  });
  
  // Listen to page errors
  page.on('pageerror', error => {
    errors.push('Page Error: ' + error.message);
  });
  
  // Listen to failed requests
  page.on('response', response => {
    if (!response.ok() && response.status() !== 304) {
      failedResources.push(`${response.status()} - ${response.url()}`);
    }
  });
  
  try {
    console.log('📝 Test 1: Loading main page...');
    await page.goto('http://localhost:3001/index.html', { timeout: 10000 });
    
    // Wait a bit for page to load
    await page.waitForTimeout(2000);
    
    console.log('✅ Page loaded\n');
    
    console.log('📝 Test 2: Checking for header...');
    const header = await page.$('text=OnlyDogs');
    if (header) {
      console.log('✅ Header found\n');
    } else {
      throw new Error('Header not found');
    }
    
    console.log('📝 Test 3: Checking for wallet connection button...');
    const walletBtn = await page.$('text=Connect Wallet');
    if (walletBtn) {
      console.log('✅ Wallet button found\n');
    } else {
      throw new Error('Wallet button not found');
    }
    
    console.log('📝 Test 4: Checking gallery loading...');
    await page.waitForTimeout(2000);
    
    const loading = await page.$('#loading');
    const loadingVisible = await loading?.isVisible();
    
    const gallery = await page.$('#gallery');
    
    console.log(`   Loading element visible: ${loadingVisible}`);
    console.log(`   Gallery element exists: ${!!gallery}\n`);
    
    console.log('📝 Test 5: Checking for dog cards...');
    await page.waitForTimeout(1000);
    const dogCards = await page.$$('.dog-card');
    console.log(`   Found ${dogCards.length} dog cards\n`);
    
    if (dogCards.length === 0) {
      console.log('⚠️  No dog cards loaded. Checking console errors...\n');
    }
    
    // Take screenshot
    await page.screenshot({ path: 'test-app-screenshot.png', fullPage: true });
    console.log('📸 Screenshot saved: test-app-screenshot.png\n');
    
    
    if (failedResources.length > 0) {
      console.log('⚠️  Failed Resource Requests:\n');
      failedResources.forEach(res => console.log('   -', res));
      console.log('');
    }
    // Check for errors
    if (errors.length > 0) {
      console.log('❌ JavaScript Errors Found:\n');
      errors.forEach(error => console.log('   -', error));
      console.log('');
    } else {
      console.log('✅ No JavaScript errors detected\n');
    }
    
    // Get page content for debugging
    const bodyText = await page.textContent('body');
    const hasLoadingText = bodyText.includes('Loading dogs...');
    const hasFailedText = bodyText.includes('Failed to load dogs');
    
    if (hasLoadingText && dogCards.length === 0) {
      console.log('⚠️  Still showing "Loading dogs..." and no cards loaded\n');
    } else if (hasFailedText) {
      console.log('❌ Error message: "Failed to load dogs"\n');
    }
    
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    if (dogCards.length === 30 && errors.length === 0) {
      console.log('✅ APP TEST PASSED!');
    } else if (dogCards.length === 30) {
      console.log('⚠️  APP LOADED SUCCESSFULLY (minor warnings)');
    } else {
      console.log('❌ APP TEST FAILED');
    }
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
  } catch (error) {
    console.error('\n❌ TEST FAILED:', error.message);
    console.error('Full error:', error);
    
    // Take error screenshot
    await page.screenshot({ path: 'test-app-error.png', fullPage: true });
    console.log('📸 Error screenshot saved: test-app-error.png\n');
    
    if (errors.length > 0) {
      console.log('JavaScript Errors:');
      errors.forEach(error => console.log('   -', error));
    }
  } finally {
    await browser.close();
  }
}

testApp().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
