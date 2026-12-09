import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { bloomPhotoCategories } from '../../src/data/bloomPhotography.js';
const require = createRequire(path.join(os.tmpdir(), 'nuranova-ux-audit-tools', 'package.json'));
const { chromium } = require('playwright');
const axePath = require.resolve('axe-core/axe.min.js');
const out = 'ux-audit/2026-11-19/bloom-cards';
fs.mkdirSync(out, { recursive: true });
const checks = [], layouts = [], accessibility = [], errors = [];
const check = (name, value) => { assert.ok(value, name); checks.push({ name, passed: true }); console.log('PASS ' + name); };
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  await c.addInitScript(() => { localStorage.setItem('nuranova-theme', 'light'); window.open = (url) => { window.__enquiryURL = url; return null; }; });
  const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message));
  await p.route('**/api/**', r => r.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
  await p.goto('http://127.0.0.1:4174/services/photography-services');
  await p.locator('.app-boot-overlay').waitFor({ state: 'detached', timeout: 20000 });
  check('Exact Bloom Capture slogan is the page heading', (await p.locator('h1').innerText()).replace(/\s+/g, ' ').toLowerCase() === 'where moments bloom into memories.');
  check('All six services are categorised', await p.locator('.bc-service-tile').count() === 6);
  check('Three graduation packages', await p.locator('.bc-package-card').count() === 3);
  const graduationCards = p.locator('.bc-package-card');
  for (const [name, price, allowance] of [['Group','3,750','15 edited photos per person'], ['Individual','8,750','30 edited photos'], ['Couple','14,750','30 edited photos per person']]) {
    const text = await graduationCards.filter({has: p.getByRole('heading',{name,exact:true})}).innerText();
    check(name + ' package price and allowance', text.includes(price) && text.includes(allowance));
  }
  check('Separate graduation video add-on includes shooting, editing and one minute', (await p.locator('.bc-video-addon').innerText()).includes('Rs. 15,000') && (await p.locator('.bc-video-addon').innerText()).includes('1-minute'));
  const selector = p.locator('.bc-enquiry-form select');
  for (const [service, category, packageId] of [['Preshoots','celebrations','preshoot'],['Weddings','celebrations','wedding'],['Events','celebrations','events'],['Birthdays','celebrations','birthday'],['Videography','video','videography'],['Graduation','graduation','individual']]) {
    await p.locator('.bc-service-tile').filter({has:p.getByRole('heading',{name:service,exact:true})}).click();
    check(service + ' opens matching category and enquiry selection', await p.locator('.bc-packages-'+category).count() === 1 && await selector.inputValue() === packageId);
  }
  await p.getByRole('button',{name:'Enquire about couple',exact:true}).click();
  check('Package enquiry carries couple selection', await selector.inputValue() === 'couple');
  await p.getByRole('checkbox',{name:/Add graduation video/}).check();
  check('Couple plus video total is Rs. 29,750', (await p.locator('.bc-enquiry-total strong').innerText()) === 'Rs. 29,750');
  await selector.selectOption('group'); await p.getByRole('spinbutton',{name:'Number of people'}).fill('4');
  await p.getByRole('checkbox',{name:/Add graduation video/}).check();
  check('Four group members plus video total is Rs. 30,000', (await p.locator('.bc-enquiry-total strong').innerText()) === 'Rs. 30,000');
  await p.getByRole('textbox',{name:/Location/}).fill('Kandy & Peradeniya');
  await p.getByRole('textbox',{name:/Anything else/}).fill('Group #4: morning session & video.');
  await p.getByRole('button',{name:'Continue on WhatsApp'}).click();
  let url = new URL(await p.evaluate(()=>window.__enquiryURL)); let message = url.searchParams.get('text');
  check('WhatsApp uses confirmed number and exact chosen details', url.pathname === '/94763307535' && message.includes('Rs. 30,000') && message.includes('4 people') && message.includes('Kandy & Peradeniya') && message.includes('Group #4: morning session & video.'));
  await selector.selectOption('events');
  check('Custom services use guide budget without graduation video or fake total', (await p.locator('.bc-enquiry-total').innerText()).includes('Guide budget') && await p.getByRole('checkbox',{name:/Add graduation video/}).count() === 0);
  await p.getByRole('checkbox',{name:'Framing',exact:true}).check(); await p.getByRole('checkbox',{name:'Up to 5 cameras',exact:true}).check();
  await p.getByRole('checkbox',{name:'Videography',exact:true}).check();
  await p.getByRole('button',{name:'Continue on WhatsApp'}).click();
  message = new URL(await p.evaluate(()=>window.__enquiryURL)).searchParams.get('text');
  check('Photo, video, finishing and camera requests combined in one enquiry', message.includes('Framing') && message.includes('Videography') && message.includes('Up to 5 cameras') && message.includes('Guide budget: Rs. 30,000') && message.includes('confirm a quote'));
  await selector.selectOption('wedding'); check('Switching package clears previous service requests', await p.getByRole('checkbox',{name:'Framing',exact:true}).isChecked() === false);
  await p.getByRole('button',{name:'Weddings & celebrations',exact:true}).click();
  check('Four custom photography package budgets', await p.locator('.bc-package-card').count() === 4 && (await p.locator('.bc-packages-grid').innerText()).includes('Rs. 60,000'));
  await p.getByRole('button',{name:'Videography',exact:true}).click();
  check('Standalone video is Rs. 20,000 with shooting, editing and colour', (await p.locator('.bc-package-card').innerText()).includes('Rs. 20,000') && (await p.locator('.bc-package-card').innerText()).includes('Video shooting') && (await p.locator('.bc-package-card').innerText()).includes('Colour grading'));
  await p.locator('#bloom-gallery').scrollIntoViewIfNeeded();
  check('First gallery page shows nine original shoots', await p.locator('.bc-photo').count() === 9);
  await p.getByRole('button',{name:'Discover more',exact:true}).click(); check('Gallery loads additional photos', await p.locator('.bc-photo').count() === 18);
  await p.getByLabel('Collection',{exact:true}).selectOption('2'); check('Portrait session two contains eight photos', await p.locator('.bc-photo').count() === 8);
  const firstPhoto = p.locator('.bc-photo').first(); await firstPhoto.click();
  await p.locator('.bc-lightbox > img').evaluate(e=>e.decode());
  check('Full-resolution viewer opens and receives focus', await p.locator('.bc-lightbox').evaluate(e=>e.open && e.contains(document.activeElement)) && await p.locator('.bc-lightbox > img').evaluate(e=>e.naturalWidth>0));
  await p.keyboard.press('ArrowRight');check('Right arrow advances photo', (await p.locator('.bc-viewer-controls').innerText()).includes('2 / 8'));
  await p.keyboard.press('ArrowLeft');check('Left arrow returns photo', (await p.locator('.bc-viewer-controls').innerText()).includes('1 / 8'));
  await p.getByRole('button',{name:'Close photo viewer'}).focus();await p.keyboard.press('Shift+Tab');check('Native dialog traps keyboard focus', await p.getByRole('button',{name:'Next photograph'}).evaluate(e=>e===document.activeElement));
  await p.keyboard.press('Escape'); await p.waitForTimeout(100); check('Escape closes, restores focus and scroll', await p.locator('.bc-lightbox').evaluate(e=>!e.open) && await firstPhoto.evaluate(e=>e===document.activeElement) && await p.evaluate(()=>document.body.style.overflow!=='hidden'));
  await p.getByRole('button',{name:/^Graduation\s*34$/}).click();await p.getByLabel('Collection',{exact:true}).selectOption('2');
  check('Graduation session starts with nine photos', await p.locator('.bc-photo').count() === 9);
  await p.getByRole('button',{name:'Discover more',exact:true}).click(); check('All thirteen graduation session photos reachable', await p.locator('.bc-photo').count() === 13);
  await p.locator('.bc-faq summary').first().click();check('Frequently asked questions expand', await p.locator('.bc-faq details').first().evaluate(e=>e.open));
  const portraitCount=bloomPhotoCategories.reduce((n,c)=>n+c.images.length,0);check('All seventy source photos retained',portraitCount===70);
  for (const category of bloomPhotoCategories) for (const photo of category.images) { assert.ok(fs.existsSync('public'+photo.src)); assert.ok(fs.existsSync('public'+photo.fullSrc)); }
  check('All 140 optimised gallery assets exist',true);
  const layoutCheck=async (width, theme, state)=>{
    const measurement=await p.evaluate(()=>({width:innerWidth,doc:document.documentElement.scrollWidth,issues:[...document.querySelectorAll('.bc-package-card,.bc-service-tile,.bc-enquiry-form,.bc-segment')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0 && (r.left<-.5||r.right>innerWidth+.5);}).map(e=>e.className)}));
    assert.ok(measurement.doc<=width && measurement.issues.length===0,JSON.stringify({width,theme,state,...measurement}));
    layouts.push({width,theme,state,passed:true});
  };
  for(const theme of ['light','dark']){
    await p.evaluate(theme=>document.documentElement.setAttribute('data-theme',theme),theme);
    for(const width of [320,360,390,768,1024,1440,1920,2560]){
      await p.setViewportSize({width,height:900});
      for(const state of ['Graduation','Weddings & celebrations','Videography']){
        await p.getByRole('button',{name:state,exact:true}).click();await layoutCheck(width,theme,state);
      }
    }
  }
  check('48 viewport, theme, and package combinations fit without horizontal overflow', layouts.length===48);
  await p.addScriptTag({path:axePath});
  for(const theme of ['light','dark']){
    await p.evaluate(theme=>document.documentElement.setAttribute('data-theme',theme),theme);
    await p.setViewportSize({width:1440,height:1000});
    for(const state of ['Graduation','Weddings & celebrations','Videography']){
      await p.getByRole('button',{name:state,exact:true}).click();
      const result=await p.evaluate(async()=>window.axe.run('.bc-page',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}));
      accessibility.push({theme,state,violations:result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});
    }
  }
  fs.writeFileSync(out+'/checks.json',JSON.stringify({checks,layouts,accessibility,errors},null,2));
  console.log('ACCESSIBILITY '+JSON.stringify(accessibility));
  check('No browser runtime errors',errors.length===0);
  check('No automated WCAG A/AA violations in the photography page',accessibility.every(r=>r.violations.length===0));
  check('Reduced-motion preference disables decorative animation',await p.locator('.bc-art-label').evaluate(e=>getComputedStyle(e).animationName==='none'));
  await p.locator('.bc-photo img').evaluateAll(async images => {
    for (const image of images) image.loading = 'eager';
    await Promise.all(images.map(image => image.decode()));
  });
  check('Every displayed gallery photograph decodes successfully',await p.locator('.bc-photo img').evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0)));
  for(const theme of ['light','dark']){
    await p.evaluate(theme=>document.documentElement.setAttribute('data-theme',theme),theme);
    await p.getByRole('button',{name:'Graduation',exact:true}).click();
    await selector.selectOption('individual');await p.setViewportSize({width:1440,height:1000});await p.evaluate(()=>scrollTo(0,0));
    await p.waitForTimeout(350);
    await p.screenshot({path:out+'/hero-'+theme+'-final.png'});
    for(const [id,name] of [['bloom-services','services'],['bloom-packages','packages'],['bloom-gallery','gallery'],['bloom-enquiry','enquiry']]){
      await p.locator('#'+id).evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));await p.waitForTimeout(350);await p.screenshot({path:out+'/'+name+'-'+theme+'-final.png'});
    }
    await p.setViewportSize({width:390,height:844});await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(500);await p.screenshot({path:out+'/mobile-'+theme+'-final.png'});
    await p.locator('#bloom-packages').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));await p.waitForTimeout(350);await p.screenshot({path:out+'/packages-mobile-'+theme+'-final.png'});
  }
  fs.writeFileSync(out+'/checks.json',JSON.stringify({checks,layouts,accessibility,errors},null,2));
  await c.close();
}finally{await browser.close();}
