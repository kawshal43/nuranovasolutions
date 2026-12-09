import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(path.join(os.tmpdir(),'nuranova-ux-audit-tools','package.json'));const {chromium}=require('playwright');
const routes=['/','/services/software-development-web-solutions','/services/design-creative-media','/services/photography-services','/services/video-production-editing','/services/education-tutorials'];
const checks=[],errors=[];const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const c=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});await c.addInitScript(()=>localStorage.setItem('nuranova-theme','light'));const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/api/**',r=>r.fulfill({status:r.request().url().includes('/auth/me')?401:200,contentType:'application/json',body:r.request().url().includes('/auth/me')?'{}':'[]'}));
 const scroll=async y=>{await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await p.waitForTimeout(110);};
 const hidden=()=>p.locator('header.navbar').getAttribute('data-scroll-hidden');
 for(const width of [1440,390]){
  await p.setViewportSize({width,height:900});
  for(const route of routes){
   await p.goto('http://127.0.0.1:4174'+route);await p.locator('.app-boot-overlay').waitFor({state:'detached',timeout:20000});await scroll(0);
   const originalSpace=await p.locator('.navbar-spacer').evaluate(e=>e.getBoundingClientRect().height);
   await scroll(900);assert.equal(await hidden(),'true');assert.ok(await p.locator('header.navbar').evaluate(e=>e.getBoundingClientRect().bottom<0));
   await p.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));await p.waitForTimeout(100);assert.equal(await p.locator('.navbar-spacer').evaluate(e=>e.getBoundingClientRect().height),originalSpace);
   await scroll(700);assert.equal(await hidden(),'false');await scroll(705);assert.equal(await hidden(),'false');await scroll(730);assert.equal(await hidden(),'true');
   await scroll(500);assert.equal(await hidden(),'false');await scroll(0);assert.equal(await hidden(),'false');
   checks.push({route,width,downHides:true,upReveals:true,smallJitterIgnored:true,layoutStable:true,visibleAtTop:true});console.log('PASS '+width+' '+route);
  }
 }
 await scroll(900);await p.getByRole('link',{name:'NuraNova home',exact:true}).focus();await p.waitForTimeout(80);assert.equal(await hidden(),'false');
 await p.getByRole('button',{name:'Open navigation menu'}).click();await scroll(1100);assert.equal(await hidden(),'false');assert.ok(await p.getByRole('dialog',{name:'Navigation menu'}).isVisible());await p.keyboard.press('Escape');
 await p.setViewportSize({width:1440,height:900});await p.goto('http://127.0.0.1:4174/services/photography-services');await p.locator('.app-boot-overlay').waitFor({state:'detached',timeout:20000});await p.emulateMedia({reducedMotion:'no-preference'});
 await scroll(900);await p.waitForTimeout(320);assert.ok(await p.locator('header.navbar').evaluate(e=>e.getBoundingClientRect().bottom<0));await scroll(700);await p.waitForTimeout(320);assert.ok(await p.locator('header.navbar').evaluate(e=>e.getBoundingClientRect().top>=0));
 await p.getByRole('navigation',{name:'Main navigation',exact:true}).getByRole('link',{name:'Contact',exact:true}).click();await p.waitForTimeout(1700);assert.equal(await hidden(),'false');assert.equal(await p.locator('header.navbar').getAttribute('data-active-section'),'contact');assert.ok(await p.locator('#bloom-enquiry').evaluate(e=>e.getBoundingClientRect().top>=document.querySelector('header.navbar').getBoundingClientRect().bottom-1));
 assert.equal(errors.length,0);const out='ux-audit/2026-11-19/liquid-navigation/scroll-direction';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/checks.json',JSON.stringify({checks,keyboardRevealPassed:true,menuRemainsVisiblePassed:true,motionPassed:true,contactNavigationPassed:true,errors},null,2));console.log('PASS keyboard access, menu pinning, animation, and contact navigation.');await c.close();
}finally{await browser.close();}
