import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(path.join(os.tmpdir(),'nuranova-ux-audit-tools','package.json'));const {chromium}=require('playwright');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await p.addInitScript(()=>localStorage.setItem('nuranova-theme','dark'));
 await p.route('**/api/**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(r.request().url().includes('/auth/me')?{id:17,username:'qa',fullName:'QA Learner',email:'qa@example.test',role:'USER',bio:''}:[])}));
 await p.goto('http://127.0.0.1:4174/services/education-tutorials');await p.locator('.app-boot-overlay').waitFor({state:'detached',timeout:20000});
 await p.getByRole('button',{name:'Update Profile',exact:true}).click();await p.getByRole('dialog',{name:'Profile settings'}).waitFor();
 assert.ok(await p.locator('.education-profile-form input[name="username"]').inputValue()==='qa');
 for(const theme of ['light','dark']){
  await p.evaluate(t=>document.documentElement.setAttribute('data-theme',t),theme);
  for(const width of [390,1440]){
   await p.setViewportSize({width,height:1000});await p.waitForTimeout(300);
   const fit=await p.locator('.education-profile-modal').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;});assert.ok(fit);
   if(theme==='dark')assert.ok(await p.locator('.education-profile-modal').evaluate(e=>!getComputedStyle(e).backgroundColor.startsWith('rgb(255')));
   await p.screenshot({path:'ux-audit/2026-11-19/service-pages/education-profile-'+theme+'-'+width+'.png'});
  }
 }
 await p.getByRole('button',{name:'Password',exact:true}).click();assert.ok(await p.getByText('Current Password',{exact:true}).isVisible());
 console.log('PASS Account styling at mobile/desktop in both themes; existing profile and password forms retained. No write action performed.');
 await p.close();
}finally{await browser.close();}
