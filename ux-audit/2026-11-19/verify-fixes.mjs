import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require=createRequire(path.join(process.env.TEMP,'nuranova-ux-audit-tools','package.json'));
const {chromium}=require('playwright');
const axe=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const dir='ux-audit/2026-11-19/after';fs.mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const results=[];
const routes=[['home','/'],['software','/services/software-development-web-solutions'],['design','/services/design-creative-media'],['marketing','/services/product-brand-marketing'],['photography','/services/photography-services'],['film','/services/video-production-editing'],['education','/services/education-tutorials'],['privacy','/privacy'],['terms','/terms'],['404','/missing-page']];
try{
 for(const [name,route] of routes){
  for(const [width,height,theme] of [[1440,900,'light'],[390,844,'dark'],[320,740,'light']]){
   if(process.argv.includes('--smoke')&&!['home','education','photography'].includes(name))continue;
   const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});await c.addInitScript(t=>localStorage.setItem('nuranova-theme',t),theme);
   const page=await c.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/api/auth/me',r=>r.fulfill({status:401,contentType:'application/json',body:'{"message":"Not signed in"}'}));
   await page.route('**/api/courses/public',r=>r.fulfill({status:503,contentType:'application/json',body:'{"message":"Unavailable"}'}));
   await page.goto((process.env.AUDIT_URL || 'http://127.0.0.1:4173')+route,{waitUntil:'domcontentloaded'});
   await page.locator('#main-content h1').first().waitFor({timeout:20000});await page.waitForTimeout(500);
   await page.screenshot({path:dir+'/'+name+'-'+width+'-'+theme+'.png',fullPage:true});
   await page.addScriptTag({content:axe});
   const accessibility=await page.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,html:n.html,reason:n.failureSummary}))}));});
   const dom=await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return{title:document.title,height:document.documentElement.scrollHeight,width:document.documentElement.scrollWidth,viewport:innerWidth,duplicateIds:ids.filter((id,i)=>ids.indexOf(id)!==i),brokenImages:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src),brokenAnchors:[...document.querySelectorAll('a[href^="#"]')].filter(e=>e.hash&&!document.getElementById(e.hash.slice(1))).map(e=>e.outerHTML),animationCount:document.getAnimations().filter(a=>a.playState==='running').length,h1:document.querySelectorAll('h1').length};});
   results.push({name,width,height,theme,errors,accessibility,...dom});
   fs.writeFileSync(dir+'/verification.json',JSON.stringify(results,null,2));
   console.log(JSON.stringify({name,width,theme,errors,accessibility:accessibility.map(a=>[a.id,a.nodes.length]),overflow:dom.width>dom.viewport,brokenImages:dom.brokenImages.length}));
   await c.close();
  }
 }
}finally{await browser.close();}
