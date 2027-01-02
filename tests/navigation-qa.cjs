const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
 const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'));
 const server = http.createServer((req,res) => {
   if (req.url === '/') { res.writeHead(200, {'content-type':'text/html; charset=utf-8'}); res.end(html); }
   else { res.writeHead(404); res.end(); }
 });
 await new Promise(r => server.listen(0, '127.0.0.1', r));
 const url = 'http://127.0.0.1:' + server.address().port + '/';
 const browser = await chromium.launch({headless:true});
 try {
  for (const mobile of [false,true]) {
   const page = await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile});
   await page.route('**/*', route => route.request().url() === url ? route.continue() : route.abort());
   await page.goto(url, {waitUntil:'domcontentloaded'});
   const groups = page.locator('#navMenu details.nav-group');
   const first = groups.nth(0), second = groups.nth(1);
   const open = el => el.evaluate(x=>x.open);
   if (mobile) await page.locator('#burger').click();
   await first.locator('summary').click();
   assert.equal(await open(first), true);
   await second.locator('summary').click();
   await page.waitForTimeout(100);
   assert.equal(await open(first), false);
   assert.equal(await open(second), true);
   await page.keyboard.press('Escape');
   assert.equal(await open(second), false);
   await first.locator('summary').click();
   if (mobile) {
    await page.locator('#navMenu').dispatchEvent('pointerdown', {pointerType:'touch'});
    assert.equal(await open(first), false);
    assert.equal(await page.locator('#burger').getAttribute('aria-expanded'), 'false');
   } else {
    await page.locator('h1').first().click();
    assert.equal(await open(first), false);
    await first.locator('summary').click();
    await page.mouse.move(5, 300);
    await page.waitForTimeout(250);
    assert.equal(await open(first), false);
   }
   await page.close();
  }
 } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
