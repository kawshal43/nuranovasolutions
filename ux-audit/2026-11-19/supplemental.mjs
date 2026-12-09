import {createRequire} from 'node:module';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const require=createRequire(path.join(process.env.TEMP,'nuranova-ux-audit-tools','package.json'));
const {chromium}=require('playwright');const out=path.dirname(fileURLToPath(import.meta.url));
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const results=[];
try{
 for(const [name,route,width,theme,selector] of [
 ['software-dark','/services/software-development-web-solutions',1440,'dark',null],
 ['education-dark','/services/education-tutorials',1440,'dark',null],
 ['mobile-contact-info','/',390,'light','.c-grid > aside'],
 ['small-contact-info','/',320,'light','.c-grid > aside'],
 ['software-portfolio','/services/software-development-web-solutions',1440,'light','.portfolio-preview-row'],
 ['education-empty','/services/education-tutorials',1440,'light','.education-courses-section'],
 ]){
 if(process.argv.includes('--contact-only') && !name.includes('contact-info'))continue;
 const c=await browser.newContext({viewport:{width,height:900}});await c.addInitScript(t=>localStorage.setItem('nuranova-theme',t),theme);const p=await c.newPage();
 await p.goto('http://127.0.0.1:4173'+route,{waitUntil:'domcontentloaded'});await p.locator('.app-boot-overlay').waitFor({state:'detached',timeout:20000});
 if(selector)await p.locator(selector).first().scrollIntoViewIfNeeded({timeout:5000}).catch(()=>{});await p.waitForTimeout(1500);
 await p.screenshot({path:path.join(out,name+'.png')});
 results.push({name,infoRows:await p.locator('.c-info-value').evaluateAll(es=>es.map(e=>({text:e.textContent,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height}))),colors:await p.locator('h1').evaluateAll(es=>es.map(e=>({text:e.textContent,color:getComputedStyle(e).color,font:getComputedStyle(e).fontFamily}))),text:await p.locator('body').innerText()});await c.close();console.log(name);
 }
 // A slow decorative image must not block access to the whole page indefinitely.
 const c=await browser.newContext();const p=await c.newPage();await p.route('**/assets/pusi-*.png',()=>{});
 await p.goto('http://127.0.0.1:4173',{waitUntil:'domcontentloaded'});await p.waitForTimeout(6500);
 results.push({name:'slow-preloaded-image',overlayVisible:await p.locator('.app-boot-overlay').isVisible(),heroExists:await p.locator('#home').count()});await p.screenshot({path:path.join(out,'loader-stalled-image.png')});await c.close();
 const previous=process.argv.includes('--contact-only') ? JSON.parse(fs.readFileSync(path.join(out,'supplemental.json'),'utf8')).filter(r=>!results.some(n=>n.name===r.name)) : [];
 fs.writeFileSync(path.join(out,'supplemental.json'),JSON.stringify([...previous,...results],null,2));
}finally{await browser.close();}
