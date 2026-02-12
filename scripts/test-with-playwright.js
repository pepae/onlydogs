import { chromium } from 'playwright';

async function runTest() {
  console.log('🚀 Starting Playwright test...\n');
  
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  // Listen to console logs from the page
  page.on('console', msg => {
    if (msg.type() === 'log') {
      console.log('Browser:', msg.text());
    }
  });
  
  try {
    console.log('📝 Navigating to test page...');
    await page.goto('http://localhost:3001/test-wxdai-complete.html');
    
    console.log('⏳ Waiting for page to load...');
    await page.waitForSelector('button', { timeout: 10000 });
    
    console.log('🖱️  Clicking test button...');
    await page.click('button');
    
    console.log('⏳ Waiting for test to complete...');
    // Wait for either success banner or error
    await page.waitForSelector('.success-banner.show, .log.error', { timeout: 60000 });
    
    // Check if success banner is visible
    const successBanner = await page.$('.success-banner.show');
    
    if (successBanner) {
      console.log('\n✅ TEST PASSED!');
      console.log('🎉 Success banner is visible!');
      
      // Get all logs
      const logs = await page.$$eval('.log', elements => 
        elements.map(el => ({ type: el.className, text: el.textContent }))
      );
      
      console.log('\n📋 Test Results:');
      const successLogs = logs.filter(log => log.type.includes('success'));
      successLogs.forEach(log => console.log('✅', log.text));
      
    } else {
      console.log('\n❌ TEST FAILED!');
      
      // Get error logs
      const errorLogs = await page.$$eval('.log.error', elements => 
        elements.map(el => el.textContent)
      );
      
      console.log('Errors:');
      errorLogs.forEach(log => console.log('❌', log));
    }
    
    console.log('\n✅ Test automation complete');
    
  } catch (error) {
    console.error('\n❌ Playwright test failed:', error.message);
    throw error;
  } finally {
    await browser.close();
  }
}

runTest().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
