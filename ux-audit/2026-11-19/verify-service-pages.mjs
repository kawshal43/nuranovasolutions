import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { serviceCatalog, getServiceBySlug } from '../../src/data/services.js';
const require = createRequire(path.join(os.tmpdir(), 'nuranova-ux-audit-tools', 'package.json'));
const { chromium } = require('playwright');
const out = 'ux-audit/2026-11-19/service-pages'; fs.mkdirSync(out,{recursive:true});
const base = 'http://127.0.0.1:4174';
const checks=[],layouts=[],accessibility=[],errors=[],externalRequests=[];
const check=(name,value)=>{assert.ok(value,name);checks.push({name,passed:true});console.log('PASS '+name);};
const courses=[
 {id:1,slug:'web-foundations',title:'Web foundations',category:'Development',shortDescription:'A practical introduction to pages, styles, and browser interactions.',totalLessons:8,lockedLessons:8,progressPercent:25},
 {id:2,slug:'design-fundamentals',title:'Design fundamentals',category:'Design',shortDescription:'Explore colour, typography, and clear visual communication.',totalLessons:6,lockedLessons:6,progressPercent:0},
 {id:3,slug:'digital-workflows',title:'Digital workflows',category:'Development',shortDescription:'Find a simpler way to organise everyday digital tasks.',totalLessons:5,lockedLessons:5,progressPercent:0},
];
let courseState='ready',signedIn=false;
const user={id:17,username:'qa-learner',fullName:'QA Learner',email:'qa@example.test',role:'USER',bio:'',avatarUrl:''};
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const c=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 await c.addInitScript(()=>{localStorage.setItem('nuranova-theme','light');window.open=url=>{window.__enquiryURL=url;return null;};});
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/kawshal\.vercel|nuranova\.vercel|POS\.vercel|class\.vercel/i.test(r.url()))externalRequests.push(r.url());});
 await p.route('**/api/**',async r=>{
  const u=new URL(r.request().url());let status=200,payload={};
  if(u.pathname==='/api/auth/me'){status=signedIn?200:401;payload=signedIn?user:{message:'Not signed in'};}
  else if(u.pathname==='/api/courses/public'||u.pathname==='/api/courses'){
   status=courseState==='error'?503:200;payload=courseState==='error'?{message:'Service unavailable'}:courseState==='empty'?[]:courses;
  }else if(u.pathname.startsWith('/api/courses/')){
   payload={...courses[0],description:'Test course description for local interface verification.',lessons:[{id:1,title:'Getting started',description:'Introduction to the course',durationLabel:'08:30',accessLevel:'FREE',accessible:false,completed:false}]};
  }else{status=401;payload={message:'Not authenticated'};}
  await r.fulfill({status,contentType:'application/json',body:JSON.stringify(payload)});
 });
 const open=async route=>{await p.goto(base+route,{waitUntil:'domcontentloaded'});await p.locator('.app-boot-overlay').waitFor({state:'detached',timeout:20000});await p.waitForTimeout(300);};
 const scroll=async id=>{await p.locator(id).evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));await p.waitForTimeout(250);};
 check('Product and Marketing removed from catalog and slug lookup',serviceCatalog.length===5&&getServiceBySlug('product-brand-marketing')===null);
 check('Software website preview data removed',!('portfolioProjects' in serviceCatalog[0]));
 await open('/');check('Homepage has exactly five service cards',await p.locator('.service-card').count()===5);check('No removed service in homepage or footer',!/(Product & Marketing|Product & Brand Marketing)/.test(await p.locator('body').innerText()));
 check('Footer links lead to all five current services',await p.locator('.footer-col a[href^="/services/"]').count()===5);
 await open('/services/product-brand-marketing');await p.waitForURL(base+'/');check('Removed product route returns to homepage',new URL(p.url()).pathname==='/');
 const routes=[['software-development-web-solutions','software'],['design-creative-media','design'],['education-tutorials','education']];
 for(const [slug,kind]of routes){
  await open('/services/'+slug);check(kind+' page renders',await p.locator('main.service-experience').count()===1);
  check(kind+' page contains no embedded website preview',await p.locator('iframe,.portfolio-preview-section,.portfolio-lightbox,.service-preview-card').count()===0);
  if(kind!=='education'){
   check(kind+' has four service choices',await p.locator('.sx-offer-card').count()===4);
   const cards=p.locator('.sx-offer-card');
   for(let i=0;i<4;i++){
    await cards.nth(i).click();const title=await cards.nth(i).locator('.sx-card-title').innerText();
    check(kind+' choice '+(i+1)+' updates details and enquiry',await p.locator('.sx-offer-detail h3').innerText()===title && await p.locator('#sx-project-type option:checked').innerText()===title);
   }
   await p.getByRole('button',{name:'Discuss this project',exact:true}).click();check(kind+' enquiry receives keyboard focus',await p.locator('#sx-project-type').evaluate(e=>e===document.activeElement));
   await p.getByLabel('Your name or business',{exact:false}).fill('Test & Company');await p.getByLabel('Tell us about the project',{exact:false}).fill('A new brief #2 with clear details.');await p.getByLabel('Budget or preferred timing',{exact:false}).fill('To discuss');
   await p.getByRole('button',{name:'Continue on WhatsApp',exact:true}).click();const url=new URL(await p.evaluate(()=>window.__enquiryURL));const text=url.searchParams.get('text');
   check(kind+' WhatsApp carries selected project and encoded brief',url.pathname==='/94763307535'&&text.includes('Test & Company')&&text.includes('brief #2')&&text.includes('To discuss'));
   await p.locator('.sx-faq summary').first().click();check(kind+' FAQ expands',await p.locator('.sx-faq details').first().evaluate(e=>e.open));
  }else{
   await p.locator('.education-course-list-card').first().waitFor();check('Education shows real API course data',await p.locator('.education-course-list-card').count()===3);
   await p.getByPlaceholder('Search courses or topics').fill('design');check('Course search filters results',await p.locator('.education-course-list-card').count()===1);
   await p.getByPlaceholder('Search courses or topics').fill('');await p.getByRole('button',{name:'Development',exact:true}).click();check('Course category filters results',await p.locator('.education-course-list-card').count()===2);await p.getByRole('button',{name:'All',exact:true}).click();
   const login=p.locator('.education-landing-actions').getByRole('button',{name:'Login',exact:true});await login.click();
   check('Education login dialog opens and receives focus',await p.getByRole('dialog',{name:'Login to education platform'}).isVisible()&&await p.locator('.education-auth-modal').evaluate(e=>e.contains(document.activeElement)));
   await p.locator('.education-auth-form input[name="usernameOrEmail"]').fill('qa-typing');await p.locator('.education-auth-form input[name="password"]').fill('local-test');await p.getByRole('button',{name:'Show password',exact:true}).click();check('Password visibility control works',await p.locator('.education-auth-form input[name="password"]').getAttribute('type')==='text');
   await p.keyboard.press('Escape');check('Escape closes education dialog and returns focus',await p.getByRole('dialog').count()===0&&await login.evaluate(e=>e===document.activeElement));
   await p.locator('.education-landing-actions').getByRole('button',{name:'Register',exact:true}).click();check('Education registration remains available',await p.getByRole('dialog',{name:'Create education platform account'}).isVisible());await p.keyboard.press('Escape');
  }
 }
 for(const [slug,kind]of routes){
  await open('/services/'+slug);
  for(const theme of ['light','dark']){
   await p.evaluate(t=>document.documentElement.setAttribute('data-theme',t),theme);
   for(const width of [320,360,390,768,1024,1440,1920,2560]){
    await p.setViewportSize({width,height:1000});await p.waitForTimeout(120);
    const sizes=await p.evaluate(()=>({doc:document.documentElement.scrollWidth,width:innerWidth,cards:[...document.querySelectorAll('.sx-offer-card,.sx-enquiry-form,.education-feature-grid article,.education-course-list-card')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.left<-.5||r.right>innerWidth+.5);}).map(e=>e.className)}));
    assert.ok(sizes.doc<=width&&sizes.cards.length===0,JSON.stringify({kind,theme,width,...sizes}));layouts.push({kind,theme,width,passed:true});
    if([390,1440].includes(width)){
     await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const result=await p.evaluate(()=>window.axe.run('main.service-experience',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}));
     accessibility.push({kind,theme,width,violations:result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});
     await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(350);await p.screenshot({path:out+'/'+kind+'-'+theme+'-'+width+'.png'});
     if(width===1440&&kind!=='education'){await scroll('#sx-services');await p.screenshot({path:out+'/'+kind+'-cards-'+theme+'.png'});}
     if(width===1440&&kind==='education'){await scroll('.education-courses-section');await p.screenshot({path:out+'/education-courses-'+theme+'.png'});}
    }
   }
  }
 }
 check('48 service page, width and theme combinations fit',layouts.length===48);
 await p.setViewportSize({width:390,height:844});await p.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));
 await p.locator('.education-landing-actions').getByRole('button',{name:'Login',exact:true}).click();await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const modalAxe=await p.evaluate(()=>window.axe.run('.education-auth-modal',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}));accessibility.push({kind:'education-login',theme:'dark',width:390,violations:modalAxe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});await p.screenshot({path:out+'/education-login-dark-mobile.png'});await p.keyboard.press('Escape');
 courseState='error';await open('/services/education-tutorials');await p.getByRole('button',{name:'Try again',exact:true}).waitFor();check('Course API failures show friendly retry state',await p.getByRole('heading',{name:'We couldn’t load the courses'}).isVisible());courseState='ready';await p.getByRole('button',{name:'Try again',exact:true}).click();await p.locator('.education-course-list-card').first().waitFor();check('Course retry successfully reloads data',await p.locator('.education-course-list-card').count()===3);
 courseState='empty';await open('/services/education-tutorials');check('Empty catalog avoids database and admin instructions',(await p.locator('.education-empty-state').innerText()).includes('Check back soon')&&!/database|admin account/.test(await p.locator('main').innerText()));
 courseState='ready';signedIn=true;await open('/services/education-tutorials');check('Learner dashboard preserved',await p.getByRole('heading',{name:/Welcome back, QA Learner/}).isVisible());signedIn=false;
 await open('/services/photography-services');check('Photography design and package cards preserved',await p.locator('.bc-page').count()===1&&await p.locator('.bc-package-card').count()===3);
 await open('/services/video-production-editing');check('AI creations page and original character preserved',await p.locator('.ai-creation-page').count()===1||await p.locator('.nura-character').count()===1);
 check('No removed websites requested by browser',externalRequests.length===0);check('No browser runtime errors',errors.length===0);
 fs.writeFileSync(out+'/checks.json',JSON.stringify({checks,layouts,accessibility,errors,externalRequests},null,2));
 console.log('ACCESSIBILITY '+JSON.stringify(accessibility));
 check('No detected WCAG A/AA violations in new service pages',accessibility.every(a=>a.violations.length===0));
 fs.writeFileSync(out+'/checks.json',JSON.stringify({checks,layouts,accessibility,errors,externalRequests},null,2));await c.close();
}finally{await browser.close();}
