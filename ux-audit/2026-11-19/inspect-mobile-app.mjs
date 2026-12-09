import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
const require=createRequire(path.join(os.tmpdir(),'nuranova-ux-audit-tools/package.json'));
const {chromium}=require('playwright');
const routes=['/','/services/software-development-web-solutions','/services/design-creative-media','/services/photography-services','/services/video-production-editing','/services/education-tutorials'];
const out='ux-audit/2026-11-19/mobile-app';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
p.on('pageerror',e=>console.log('ERROR '+e.message));
await p.route('**/api/**',r=>r.fulfill({status:r.request().url().includes('/auth/me')?401:200,contentType:'application/json',body:r.request().url().includes('/auth/me')?'{}':'[]'}));
const results=[];
for(const route of routes){
 await p.goto('http://127.0.0.1:4175'+route);await p.waitForFunction(()=>!document.querySelector('.page-loading'));await p.waitForTimeout(250);
 const name=route==='/'?'home':route.split('/').pop();
 await p.screenshot({path:out+'/'+name+'-top.png'});
 const metrics=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,smallText:[...document.querySelectorAll('main p,main span')].filter(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return r.width>0&&r.height>0&&!e.closest('[aria-hidden="true"]')&&e.children.length===0&&(e.textContent||'').trim().length>18&&parseFloat(s.fontSize)<14}).map(e=>({class:e.className,size:getComputedStyle(e).fontSize,text:e.textContent.trim().slice(0,35)})).filter((e,i,a)=>a.findIndex(x=>x.class===e.class)===i).slice(0,15),smallControls:[...document.querySelectorAll('main button,main a,main summary,.services-page a')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&r.height<43&&r.width<43}).map(e=>({text:(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,45),class:e.className,w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height)})).slice(0,30)}));
 results.push({route,...metrics});console.log(JSON.stringify(results.at(-1)));
 for(const selector of route==='/'?['.services-grid','.why-us-capabilities','.c-form']:route.includes('photography')?['.bc-services-grid','.bc-package-segment','.bc-enquiry-form']:route.includes('education')?['.education-landing-actions']:route.includes('video')?['.ai-capability-console','.ai-lab-interface']:['.sx-offer-grid','.sx-enquiry-form']){
  const node=p.locator(selector).first();if(await node.count()){await node.scrollIntoViewIfNeeded();await p.waitForTimeout(150);await p.screenshot({path:out+'/'+name+'-'+selector.replaceAll('.','')+'.png'});}
 }
}
fs.writeFileSync(out+'/inspection.json',JSON.stringify(results,null,2));await browser.close();
