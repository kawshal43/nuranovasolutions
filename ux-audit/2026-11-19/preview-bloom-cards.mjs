import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(path.join(os.tmpdir(), 'nuranova-ux-audit-tools', 'package.json'));
const { chromium } = require('playwright');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const out = 'ux-audit/2026-11-19/bloom-cards'; fs.mkdirSync(out, { recursive: true });
try {
 const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
 await context.addInitScript(() => localStorage.setItem('nuranova-theme', 'light'));
 const p = await context.newPage();
 await p.route('**/api/**', r => r.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
 const errors=[]; p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:4174/services/photography-services');
 await p.locator('.app-boot-overlay').waitFor({ state: 'detached', timeout: 20000 });
 await p.waitForTimeout(900);
 await p.screenshot({ path: out + '/hero-desktop.png' });
 for (const [id, name] of [['bloom-services','services'],['bloom-packages','packages'],['bloom-gallery','gallery'],['bloom-enquiry','enquiry']]) {
   await p.locator('#'+id).scrollIntoViewIfNeeded(); await p.waitForTimeout(750);
   await p.screenshot({ path: out + '/' + name + '-desktop.png' });
 }
 await p.setViewportSize({width:390,height:844}); await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(500);
 await p.screenshot({path:out+'/hero-mobile.png'});
 await p.screenshot({path:out+'/full-mobile.png',fullPage:true});
 await p.getByRole('button',{name:'Switch to dark mode'}).click();
 await p.setViewportSize({width:1440,height:1000});await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(500);
 await p.screenshot({path:out+'/hero-dark.png'});
 console.log(JSON.stringify({errors}));
 await context.close();
} finally { await browser.close(); }
