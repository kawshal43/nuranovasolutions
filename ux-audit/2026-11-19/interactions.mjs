import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const require = createRequire(path.join(process.env.TEMP,'nuranova-ux-audit-tools','package.json'));
const {chromium}=require('playwright');
const out=path.dirname(fileURLToPath(import.meta.url));
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const base='http://127.0.0.1:4173';
const result={};
const page=await browser.newPage({viewport:{width:1440,height:900}});
const open=async(route='/')=>{await page.goto(base+route,{waitUntil:'domcontentloaded'});await page.locator('.app-boot-overlay').waitFor({state:'detached',timeout:15000});};
const focus=()=>page.evaluate(()=>({tag:document.activeElement.tagName,cls:document.activeElement.className,text:document.activeElement.textContent?.trim().slice(0,80),insideDialog:!!document.activeElement.closest('[role="dialog"]')}));
try {
 await open();
 result.initialNav=await page.locator('.nav-links a.active').allTextContents();
 result.navScroll=[];
 for(const selector of ['#home','#service-page','#about','#contact']){
   await page.evaluate(s=>window.scrollTo({top:document.querySelector(s).getBoundingClientRect().top+scrollY-80,behavior:'instant'}),selector);
   await page.waitForTimeout(250);
   result.navScroll.push({selector,active:await page.locator('.nav-links a.active').allTextContents(),positions:await page.evaluate(()=>[...document.querySelectorAll('#home,#service-page,#about,main#contact')].map(e=>({id:e.id,offsetTop:e.offsetTop,absoluteTop:Math.round(e.getBoundingClientRect().top+scrollY)})))});
 }
 let dialogText='';let contactRequests=[];
 page.on('dialog',async d=>{dialogText=d.message();await d.accept();});
 const onRequest=r=>{if(['POST','PUT','PATCH'].includes(r.method()))contactRequests.push(r.url());};
 page.on('request',onRequest);
 await page.locator('.c-form [name="name"]').fill('Local UX audit');
 await page.locator('.c-form [name="email"]').fill('audit@example.invalid');
 await page.locator('.c-form [name="subject"]').fill('Local verification');
 await page.locator('.c-form [name="message"]').fill('Testing the demo UI locally.');
 await page.locator('.c-send').click();
 result.contact={dialogText,contactRequests,nameAfter:await page.locator('.c-form [name="name"]').inputValue()};
 page.off('request',onRequest);
 result.packageActions=await page.locator('.web-price-card button,.web-price-card a').count();
 await page.locator('.web-package-types button').nth(1).click();
 result.packageSelection=await page.evaluate(()=>[...document.querySelectorAll('.web-package-types button')].map(e=>({text:e.textContent,pressed:e.getAttribute('aria-pressed'),selected:e.getAttribute('aria-selected'),cls:e.className})));
 await page.locator('.c-comment-input').fill('UX audit temporary local comment');
 await page.locator('.c-comment-btn').click();
 await page.locator('.c-comment-action').filter({hasText:'Like'}).first().click({clickCount:3,delay:100});
 result.commentsBefore=await page.locator('.c-comments-list').innerText();
 await open();
 result.commentsAfterReload=await page.locator('.c-comments-list').innerText();
 await page.setViewportSize({width:390,height:844});
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.keyboard.press('Tab');
 result.mobileFirstTab=await focus();
 await page.locator('.menu-btn').click();
 await page.waitForTimeout(700);
 await page.screenshot({path:path.join(out,'mobile-menu-open.png')});
 result.menuFocusAfterOpen=await focus();
 result.menuTabSequence=[];
 for(let i=0;i<6;i++){await page.keyboard.press('Tab');result.menuTabSequence.push(await focus());}
 await page.keyboard.press('Escape');
 result.menuClosedOnEscape=await page.locator('.menu-btn').getAttribute('aria-expanded');
 await page.setViewportSize({width:1440,height:900});
 await open('/services/software-development-web-solutions');
 await page.locator('footer a').filter({hasText:'About Us'}).click();
 result.detailFooterNavigation={url:page.url(),aboutElements:await page.locator('#about').count(),y:await page.evaluate(()=>scrollY)};
 await page.locator('.portfolio-preview-actions button').first().click();
 result.portfolioFocusAfterOpen=await focus();
 await page.keyboard.press('Tab');result.portfolioNextTab=await focus();
 await page.keyboard.press('Escape');
 result.portfolioExternalLinks=await page.locator('.portfolio-preview-section a').count();
 await open('/services/photography-services');
 const firstTab=page.locator('[role="tab"]').first();await firstTab.focus();await page.keyboard.press('ArrowRight');
 result.photoAfterArrowRight={focus:await focus(),selected:await page.locator('[role="tab"][aria-selected="true"]').innerText()};
 await page.locator('.photo-story-frame').first().click();result.photoFocusAfterOpen=await focus();
 await page.keyboard.press('Tab');result.photoNextTab=await focus();await page.keyboard.press('Escape');
 await open('/services/education-tutorials');
 result.educationButtons=await page.locator('button').allTextContents();
 const login=page.getByRole('button',{name:'Login',exact:true}).first();
 if(await login.count()){
  await login.click();result.authFocusAfterOpen=await focus();
  await page.keyboard.press('Escape');result.authEscapeCloses=await page.locator('[role="dialog"]').count()===0;
  await page.screenshot({path:path.join(out,'education-login.png')});
  result.authTabSequence=[];for(let i=0;i<12;i++){await page.keyboard.press('Tab');result.authTabSequence.push(await focus());}
 }
 await page.emulateMedia({reducedMotion:'reduce'});await open('/#contact');
 await page.locator('.c-hero').scrollIntoViewIfNeeded();await page.waitForTimeout(200);
 result.reducedMotion={contactHeading:await page.locator('.c-title').innerText(),contactButton:await page.locator('.c-btn-typed').innerText(),runningAnimations:await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length)};
 await page.screenshot({path:path.join(out,'contact-reduced-motion-after-200ms.png')});
 fs.writeFileSync(path.join(out,'interactions.json'),JSON.stringify(result,null,2));
 console.log(JSON.stringify(result,null,2));
}finally{await browser.close();}
const noGL=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-webgl']});
try{
 const p=await noGL.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(base+'/services/software-development-web-solutions',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3500);
 result.noWebGL={errors:errs,text:(await p.locator('body').innerText()).slice(0,250),rootChildren:await p.locator('#root > *').count()};
 await p.screenshot({path:path.join(out,'software-no-webgl.png')});
 fs.writeFileSync(path.join(out,'interactions.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result.noWebGL));
}finally{await noGL.close();}
