import {createRequire} from 'node:module';import path from 'node:path';
const require=createRequire(path.join(process.env.TEMP,'nuranova-ux-audit-tools','package.json'));
const {chromium}=require('playwright');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 for(const [name,width,height,theme,route,selector] of [
  ['desktop-top',1440,900,'light','/',null],['mobile-top',390,844,'light','/',null],['contact-small',320,740,'light','/','#contact'],
  ['software-dark-top',1440,900,'dark','/services/software-development-web-solutions',null],['education-dark-top',1440,900,'dark','/services/education-tutorials',null],['photography-top',1440,900,'light','/services/photography-services',null],
 ]){
  const c=await browser.newContext({viewport:{width,height}});await c.addInitScript(t=>localStorage.setItem('nuranova-theme',t),theme);
  const p=await c.newPage();await p.route('**/api/auth/me',r=>r.fulfill({status:401,contentType:'application/json',body:'{"message":"Not signed in"}'}));await p.route('**/api/courses/public',r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
  await p.goto('http://127.0.0.1:4174'+route,{waitUntil:'domcontentloaded'});await p.locator('#main-content h1').first().waitFor();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
  if(selector)await p.locator(selector).scrollIntoViewIfNeeded();
  await p.screenshot({path:'ux-audit/2026-11-19/after/'+name+'.png'});
  console.log(name+': '+(await p.locator('h1').first().innerText()).replaceAll('\n',' / '));await c.close();
 }
}finally{await browser.close();}
