import {createRequire} from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
const require=createRequire(path.join(process.env.TEMP,'nuranova-ux-audit-tools','package.json'));
const {chromium}=require('playwright');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage();
 await page.goto('https://kawshal.vercel.app',{waitUntil:'domcontentloaded'});
 await page.waitForTimeout(1000);
 const evidence=[];
 for(const route of ['', '/projects/the-seed-animation','/projects/advertisement-video','/projects/social-media-design-pack']) {
  if(route) { await page.goto('https://kawshal.vercel.app',{waitUntil:'domcontentloaded'}); await page.locator('a[href=\"'+route+'\"]').last().click(); }
  await page.waitForTimeout(600);
  const data=await page.evaluate(()=>({url:location.href,text:document.body.innerText.slice(-4500),backgrounds:[...new Set([...document.querySelectorAll('*')].map(e=>getComputedStyle(e).backgroundImage).filter(v=>v.includes('url(')))],images:[...document.images].map(i=>({alt:i.alt,src:i.currentSrc||i.src})),media:[...document.querySelectorAll('video,source,iframe')].map(e=>({tag:e.tagName,src:e.src})),links:[...document.querySelectorAll('a')].map(e=>({text:e.textContent.trim(),href:e.href}))}));
  evidence.push(data);console.log(JSON.stringify({url:data.url,text:route?data.text.slice(0,1100):undefined,backgrounds:data.backgrounds,images:[...new Map(data.images.map(i=>[i.src,i])).values()].slice(0,16),media:data.media,links:route?data.links.filter(x=>!/kawshal.vercel.app|mailto:|wa.me|facebook|github/.test(x.href)):[]}));
 }
 fs.writeFileSync('ux-audit/2026-11-19/portfolio-source.json',JSON.stringify(evidence,null,2));
}finally{await browser.close();}
