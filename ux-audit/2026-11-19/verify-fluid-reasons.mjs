import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(path.join(os.tmpdir(),'nuranova-ux-audit-tools','package.json'));const {chromium}=require('playwright');
const out='ux-audit/2026-11-19/fluid-reason-cards';fs.mkdirSync(out,{recursive:true});const checks=[],errors=[];const check=(name,value)=>{assert.ok(value,name);checks.push({name,passed:true});console.log('PASS '+name);};
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const prepare=async(context)=>{await context.addInitScript(()=>localStorage.setItem('nuranova-theme','light'));const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.route('**/api/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{}'}));await p.goto('http://127.0.0.1:4174');await p.locator('.app-boot-overlay').waitFor({state:'detached',timeout:20000});await p.locator('.why-us-grid').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await p.waitForTimeout(1500);return p;};
try{
 const c=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});const p=await prepare(c);const cards=p.locator('.why-card');
 check('All six original reason cards retained',await cards.count()===6);
 for(let i=0;i<6;i++){
  const card=cards.nth(i);await card.scrollIntoViewIfNeeded();await p.waitForTimeout(100);const r=await card.boundingBox();
  await p.mouse.move(r.x+r.width*.78,r.y+r.height*.4);await p.waitForTimeout(360);
  check('Card '+(i+1)+' responds with fluid movement',await card.evaluate(e=>Math.abs(parseFloat(e.style.getPropertyValue('--ui-fluid-x')))>0.2&&parseFloat(e.style.getPropertyValue('--ui-fluid-angle'))>.1));
  await p.mouse.move(8,100);await p.waitForTimeout(1200);
  check('Card '+(i+1)+' settles and stops its animation loop',await card.evaluate(e=>!e.hasAttribute('data-fluid-active')&&e.style.getPropertyValue('--ui-fluid-x')===''));
 }
 const first=cards.first();await first.scrollIntoViewIfNeeded();const r=await first.boundingBox();await p.mouse.move(r.x+r.width*.7,r.y+r.height*.4);await p.waitForTimeout(1200);
 check('Stationary pointer stops scheduling motion frames',await first.evaluate(e=>!e.hasAttribute('data-fluid-active')&&parseFloat(e.style.getPropertyValue('--ui-fluid-presence'))>.99));
 await p.locator('.why-us-grid').screenshot({path:out+'/fluid-light.png'});
 await p.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));await p.locator('.why-us-grid').screenshot({path:out+'/fluid-dark.png'});
 await p.emulateMedia({reducedMotion:'reduce'});await p.waitForTimeout(100);
 check('Reduced motion clears spring state immediately',await first.evaluate(e=>e.style.getPropertyValue('--ui-fluid-x')===''&&getComputedStyle(e).rotate==='none'));
 await p.mouse.move(r.x+r.width*.8,r.y+r.height*.7);await p.waitForTimeout(100);check('Reduced motion does not restart on hover',await first.evaluate(e=>e.style.getPropertyValue('--ui-fluid-presence')===''));
 await p.emulateMedia({reducedMotion:'no-preference'});await p.waitForTimeout(100);await p.mouse.move(r.x+r.width*.6,r.y+r.height*.4);await p.waitForTimeout(150);check('Motion preference can be re-enabled',await first.evaluate(e=>parseFloat(e.style.getPropertyValue('--ui-fluid-presence'))>0));
 await p.locator('.project-start').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));await p.waitForTimeout(200);check('Off-screen cards release motion state',await first.evaluate(e=>e.style.getPropertyValue('--ui-fluid-presence')===''));
 await c.close();

 const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});const m=await prepare(mobile);const toggle=m.locator('.why-card-toggle').first();
 await toggle.scrollIntoViewIfNeeded();await toggle.tap();check('Mobile tap expands original card details',await toggle.getAttribute('aria-expanded')==='true');
 check('Touch creates a soft ripple without pointer tilt',await m.locator('.why-card').first().evaluate(e=>e.querySelector('.ui-fluid-wave').getAnimations().length>0&&Math.abs(parseFloat(e.style.getPropertyValue('--ui-fluid-angle'))||0)<.001));
 await toggle.tap();check('Mobile accordion still collapses',await toggle.getAttribute('aria-expanded')==='false');
 await toggle.scrollIntoViewIfNeeded();const touchRect=await toggle.boundingBox(),before=await m.evaluate(()=>scrollY);const client=await mobile.newCDPSession(m);
 const x=touchRect.x+touchRect.width*.5,y=Math.min(650,touchRect.y+touchRect.height*.6);
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 for(let step=1;step<=5;step++){await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-step*30}]});await m.waitForTimeout(20);}
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await m.waitForTimeout(250);
 check('Touch scrolling remains native',await m.evaluate(()=>scrollY)>before+30);
 for(const width of [320,390,768,1024,1440]){await m.setViewportSize({width,height:900});await m.waitForTimeout(100);check('Cards fit viewport '+width,await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 await mobile.close();
 check('No browser runtime errors',errors.length===0);fs.writeFileSync(out+'/checks.json',JSON.stringify({checks,errors},null,2));
}finally{await browser.close();}
