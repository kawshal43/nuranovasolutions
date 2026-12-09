import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import { bloomPhotoCategories } from '../../src/data/bloomPhotography.js';
const require=createRequire(path.join(os.tmpdir(),'nuranova-ux-audit-tools','package.json'));
const {chromium}=require('playwright');
const out='ux-audit/2026-11-19/restored-bloom';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const checks=[];const check=(name,value)=>{assert.ok(value,name);checks.push({name,passed:true});console.log('PASS '+name);};
const base=process.env.BLOOM_URL || 'http://127.0.0.1:4174';
try{
 const context=await browser.newContext({viewport:{width:1440,height:900}});const p=await context.newPage();
 await context.addInitScript(()=>localStorage.setItem('nuranova-theme','light'));
 await p.route('**/api/auth/me',r=>r.fulfill({status:401,contentType:'application/json',body:'{"message":"Not authenticated"}'}));
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const open=async route=>{await p.goto(base+route,{waitUntil:'domcontentloaded'});await p.locator('.app-boot-overlay').waitFor({state:'detached',timeout:20000});await p.waitForTimeout(700);};
 await open('/');check('Original hero and Explore More restored',await p.locator('.hero-title-img').first().isVisible()&&await p.getByRole('button',{name:'Explore More',exact:true}).count()===1);check('Rejected portfolio layout absent',await p.locator('.selected-work-grid,.hero-web-frame').count()===0);await p.screenshot({path:out+'/original-home-desktop.png'});
 await open('/services/photography-services');check('Bloom Capture hero branding visible',await p.locator('.bloom-hero-logo').isVisible());check('Two supplied photography categories',await p.locator('.photo-category-tabs button').count()===2);check('All seventy photos connected',bloomPhotoCategories.reduce((n,c)=>n+c.images.length,0)===70);
 for(const [source,target] of [['bloom capture logo.png','logo-dark.png'],['bloom capture logoWhite.png','logo-light.png'],['bloom capture logo withslogan.png','logo-with-slogan.png']])check('Original logo preserved: '+target,fs.readFileSync('D:/BloomCapture/'+source).equals(fs.readFileSync('public/services/bloom-capture/'+target)));
 await p.screenshot({path:out+'/bloom-hero-desktop.png'});
 await p.locator('#photo-work').scrollIntoViewIfNeeded();await p.waitForTimeout(500);
 check('First page shows twelve shoot photos',await p.locator('.photo-story-frame').count()===12);
 await p.getByRole('button',{name:'Explore more photographs'}).click();check('More photos load',await p.locator('.photo-story-frame').count()===24);
 await p.getByRole('button',{name:'Session 2 (8)',exact:true}).click();check('Shoot session filtering works',await p.locator('.photo-story-frame').count()===8);
 await p.locator('.photo-story-frame').first().click();await p.locator('.photo-lightbox img').evaluate(e=>e.decode());check('Large photo opens',await p.locator('.photo-lightbox img').evaluate(e=>e.naturalWidth>0));check('Viewer receives keyboard focus',await p.getByRole('button',{name:'Close photo viewer'}).evaluate(e=>e===document.activeElement));
 await p.keyboard.press('ArrowRight');check('Keyboard advances photograph',/2 \/ 8/.test(await p.locator('.bloom-viewer-navigation').innerText()));await p.keyboard.press('Escape');check('Escape returns to photo trigger',await p.locator('.photo-story-frame').first().evaluate(e=>e===document.activeElement));
 await p.getByRole('tab',{name:/Graduation/}).click();check('Graduation contains 34 photos',await p.getByRole('tab',{name:/Graduation/}).innerText().then(t=>t.includes('34')));check('Two graduation sessions available',await p.locator('.bloom-album-filters button').count()===3);await p.getByRole('button',{name:'Session 2 (13)',exact:true}).click();check('Graduation session filtering works',await p.locator('.photo-story-frame').count()===12);await p.getByRole('button',{name:'Explore more photographs'}).click();check('All thirteen session photos reachable',await p.locator('.photo-story-frame').count()===13);
 await p.locator('.photo-work-heading').scrollIntoViewIfNeeded();await p.waitForTimeout(500);await p.screenshot({path:out+'/bloom-graduation-desktop.png'});
 await p.locator('.photo-contact').scrollIntoViewIfNeeded();await p.waitForTimeout(400);await p.screenshot({path:out+'/bloom-slogan-desktop.png'});check('Slogan logo connected',await p.locator('.bloom-slogan-crop img').evaluate(e=>e.complete&&e.naturalWidth>0));
 await p.setViewportSize({width:390,height:844});await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(400);await p.screenshot({path:out+'/bloom-mobile.png'});check('Mobile page has no horizontal overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.setViewportSize({width:1440,height:900});await p.getByRole('button',{name:'Switch to dark mode'}).click();await p.locator('#photo-work').scrollIntoViewIfNeeded();check('White logo used for dark gallery',await p.locator('.bloom-logo-light').isVisible()&&!await p.locator('.bloom-logo-dark').isVisible());await p.screenshot({path:out+'/bloom-dark-gallery.png'});
 for(const category of bloomPhotoCategories)for(const photo of category.images){assert.ok(fs.existsSync('public'+photo.src));assert.ok(fs.existsSync('public'+photo.fullSrc));}
 check('Every gallery preview and large view exists',true);check('No browser runtime errors',errors.length===0);
 fs.writeFileSync(out+'/checks.json',JSON.stringify({checks,errors},null,2));await context.close();
}finally{await browser.close();}
