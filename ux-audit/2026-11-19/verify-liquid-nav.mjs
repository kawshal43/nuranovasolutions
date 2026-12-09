import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire(path.join(os.tmpdir(),'nuranova-ux-audit-tools','package.json'));const {chromium}=require('playwright');
const base='http://127.0.0.1:4174',out='ux-audit/2026-11-19/liquid-navigation';fs.mkdirSync(out,{recursive:true});
const checks=[],layouts=[],accessibility=[],errors=[];const check=(name,value)=>{assert.ok(value,name);checks.push({name,passed:true});console.log('PASS '+name);};
let signedIn=false,admin=false,logoutFails=false;
const routes=['/','/services/software-development-web-solutions','/services/design-creative-media','/services/photography-services','/services/video-production-editing','/services/education-tutorials'];
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const c=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 await c.addInitScript(()=>localStorage.setItem('nuranova-theme','light'));
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/api/**',r=>{
  const pathname=new URL(r.request().url()).pathname;let status=200,body=[];
  if(pathname==='/api/auth/me'){status=signedIn?200:401;body=signedIn?{id:17,username:'qa',fullName:'QA Learner',email:'qa@example.test',role:admin?'ADMIN':'USER',bio:''}:{message:'Not authenticated'};}
  if(pathname==='/api/auth/logout'){status=logoutFails?503:200;body={message:logoutFails?'Try later':'Signed out'};if(!logoutFails)signedIn=false;}
  if(pathname==='/api/admin/dashboard')body={};
  return r.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
 });
 const open=async route=>{await p.goto(base+route,{waitUntil:'domcontentloaded'});await p.locator('.app-boot-overlay').waitFor({state:'detached',timeout:20000});await p.waitForTimeout(350);};
 const mainNav=()=>p.getByRole('navigation',{name:'Main navigation',exact:true});
 const active=()=>p.locator('header.navbar').getAttribute('data-active-section');
 const position=async id=>p.locator('[id="'+id+'"]').first().evaluate(e=>({top:(e.closest('section')||e).getBoundingClientRect().top,bar:document.querySelector('header.navbar').getBoundingClientRect().bottom}));
 await open('/');check('Home is active on initial homepage',await active()==='home');
 check('Brand is an accessible homepage link',await p.getByRole('link',{name:'NuraNova home',exact:true}).getAttribute('href')==='/#home');
 await p.screenshot({path:out+'/home-light-desktop.png'});
 await p.evaluate(()=>window.__navigationSentinel=42);
 for(const [name,id]of [['Services','service-page'],['About Us','about'],['Contact','contact'],['Home','home']]){
  await mainNav().getByRole('link',{name,exact:true}).click();await p.waitForTimeout(180);
  check('Homepage '+name+' navigation updates active state',await active()===id);
  check('Homepage '+name+' navigation avoids document reload',await p.evaluate(()=>window.__navigationSentinel)===42);
 }
 await p.locator('#about').evaluate(e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-130,behavior:'instant'}));await p.waitForTimeout(200);check('Manual scroll uses document coordinates for nested sections',await active()==='about');
 await p.keyboard.press('Home');await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.waitForTimeout(200);check('Manual scroll back to top restores Home',await active()==='home');
 await mainNav().getByRole('link',{name:'Services',exact:true}).hover();await p.waitForTimeout(80);
 check('Liquid lens aligns with hovered link',await p.evaluate(()=>{const lens=document.querySelector('.nav-pill').getBoundingClientRect(),link=[...document.querySelectorAll('.desktop-nav a')].find(e=>e.textContent==='Services').getBoundingClientRect();return Math.abs(lens.left-link.left)<2&&Math.abs(lens.width-link.width)<2;}));
 await p.mouse.move(10,500);await p.waitForTimeout(80);check('Liquid lens returns to active section',await p.evaluate(()=>Math.abs(document.querySelector('.nav-pill').getBoundingClientRect().left-document.querySelector('.desktop-nav a[aria-current]').getBoundingClientRect().left)<2));
 for(const route of routes.slice(1)){
  await open(route);check(route.split('/').at(-1)+' starts with Services active',await active()==='service-page');await p.evaluate(()=>window.__navigationSentinel=42);
  const contact=mainNav().getByRole('link',{name:'Contact',exact:true});const href=await contact.getAttribute('href');await contact.click();await p.waitForTimeout(200);
  const local=!route.includes('education');
  check(route.split('/').at(-1)+' Contact reaches correct page',new URL(p.url()).pathname===(local?route:'/')&&await active()==='contact'&&await p.evaluate(()=>window.__navigationSentinel)===42);
  const target=href.split('#')[1],pos=await position(target);check(route.split('/').at(-1)+' contact heading clears navigation',pos.top>=pos.bar-5&&pos.top<=pos.bar+45);
  await p.goBack();await p.waitForTimeout(250);check(route.split('/').at(-1)+' browser Back returns to service',new URL(p.url()).pathname===route);
 }
 for(const route of routes){
  await open(route);
  for(const theme of ['light','dark']){
   await p.evaluate(t=>document.documentElement.setAttribute('data-theme',t),theme);
   for(const width of [320,390,768,839,840,1024,1440,2560]){
    await p.setViewportSize({width,height:1000});await p.waitForTimeout(100);
    const fit=await p.locator('header.navbar').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&e.scrollWidth<=e.clientWidth+1;});assert.ok(fit,route+' '+theme+' '+width);layouts.push({route,theme,width,passed:true});
    if(width===1440){await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});const axe=await p.evaluate(()=>window.axe.run('header.navbar',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}));accessibility.push({route,theme,violations:axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});}
   }
  }
 }
 check('Navigation fits all 96 route, width, and theme combinations',layouts.length===96);
 await p.setViewportSize({width:1440,height:1000});await open('/services/photography-services');await p.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));await p.screenshot({path:out+'/photography-dark-desktop.png'});
 await mainNav().getByRole('link',{name:'Contact',exact:true}).click();await p.waitForTimeout(250);check('Navigation strengthens its glass on scroll',await p.locator('header.navbar').getAttribute('data-scrolled')==='true');await p.screenshot({path:out+'/photography-contact-dark-desktop.png'});
 await p.setViewportSize({width:390,height:844});await open('/services/software-development-web-solutions');
 check('Closed mobile menu is absent from accessibility tree',await p.getByRole('dialog',{name:'Navigation menu',exact:true}).count()===0&&await mainNav().isVisible()===false);
 await p.getByRole('link',{name:'NuraNova home',exact:true}).focus();await p.keyboard.press('Tab');check('Mobile keyboard skips hidden desktop links',await p.getByRole('button',{name:'Switch to dark mode'}).evaluate(e=>e===document.activeElement));
 await p.getByRole('button',{name:'Open navigation menu'}).click();const dialog=p.getByRole('dialog',{name:'Navigation menu',exact:true});
 check('Mobile menu opens as a modal with focus',await dialog.isVisible()&&await dialog.evaluate(e=>e.contains(document.activeElement))&&await p.evaluate(()=>document.body.style.overflow==='hidden'));
 await dialog.getByRole('button',{name:'Close navigation menu'}).focus();await p.keyboard.press('Shift+Tab');check('Mobile menu contains keyboard focus',await dialog.getByRole('link',{name:/Contact/}).evaluate(e=>e===document.activeElement));
 await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});let a=await p.evaluate(()=>window.axe.run('.mobile-nav-dialog',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}));accessibility.push({route:'mobile-menu',theme:'light',violations:a.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});
 await p.screenshot({path:out+'/mobile-menu-light.png'});await p.keyboard.press('Escape');await p.waitForTimeout(80);check('Escape closes mobile menu and restores focus and scrolling',!await dialog.isVisible()&&await p.getByRole('button',{name:'Open navigation menu'}).evaluate(e=>e===document.activeElement)&&await p.evaluate(()=>document.body.style.overflow!=='hidden'));
 await p.getByRole('button',{name:'Open navigation menu'}).click();await p.mouse.click(4,300);check('Clicking outside mobile menu closes it',!await dialog.isVisible());
 await p.getByRole('button',{name:'Open navigation menu'}).click();await dialog.getByRole('link',{name:/Contact/}).click();await p.waitForTimeout(180);check('Mobile Contact keeps service context and closes menu',new URL(p.url()).hash==='#sx-enquiry'&&!await dialog.isVisible()&&await active()==='contact');
 await p.getByRole('button',{name:'Open navigation menu'}).click();await p.setViewportSize({width:1024,height:768});await p.waitForTimeout(100);check('Resizing to desktop closes mobile menu and unlocks scroll',!await dialog.isVisible()&&await p.evaluate(()=>document.body.style.overflow!=='hidden'));
 await p.setViewportSize({width:390,height:360});await p.getByRole('button',{name:'Open navigation menu'}).click();check('Mobile menu fits short landscape screens',await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth;}));await p.keyboard.press('Escape');
 signedIn=true;await p.setViewportSize({width:1440,height:1000});await open('/services/design-creative-media');
 const account=p.getByRole('button',{name:'Account menu for QA Learner'});await account.click();check('Account menu has a label and receives focus',await p.getByRole('menu',{name:'Account options'}).isVisible()&&await p.getByRole('menuitem',{name:'Go to profile'}).evaluate(e=>e===document.activeElement));
 await p.keyboard.press('ArrowDown');check('Account menu arrow keys navigate options',await p.getByRole('menuitem',{name:'Settings',exact:true}).evaluate(e=>e===document.activeElement));await p.keyboard.press('End');check('Account menu End reaches last action',await p.getByRole('menuitem',{name:'Log Out',exact:true}).evaluate(e=>e===document.activeElement));await p.keyboard.press('Escape');check('Escape restores account trigger focus',await account.evaluate(e=>e===document.activeElement));
 await account.click();await p.getByRole('menuitem',{name:'Settings',exact:true}).click();await p.getByRole('dialog',{name:'Profile settings'}).waitFor();check('Settings opens correct education account panel',new URL(p.url()).search.includes('tab=password')&&await p.getByText('Current Password',{exact:true}).isVisible());await p.locator('.education-profile-modal-close').click();
 await p.setViewportSize({width:320,height:844});await account.click();check('Signed-in mobile account popup fits screen',await p.locator('.navbar-account-menu').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;}));
 await p.setViewportSize({width:320,height:360});await p.waitForTimeout(100);check('Account options remain scrollable on short screens',await p.locator('.navbar-account-menu').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight&&e.scrollWidth<=e.clientWidth));await p.setViewportSize({width:320,height:844});await p.keyboard.press('Escape');
 await p.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));await account.click();await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});a=await p.evaluate(()=>window.axe.run('.navbar-account-menu',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}));accessibility.push({route:'account-menu',theme:'dark',violations:a.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});await p.screenshot({path:out+'/account-dark-mobile.png'});await p.keyboard.press('Escape');
 admin=true;await open('/services/software-development-web-solutions');await account.click();check('Administrator workspace actions preserved',await p.getByRole('menuitem',{name:'Admin Panel'}).isVisible()&&await p.getByRole('menuitem',{name:'Learner View'}).isVisible());
 logoutFails=true;await p.getByRole('menuitem',{name:'Log Out',exact:true}).click();check('Failed sign out stays recoverable with visible feedback',await p.getByRole('alert').isVisible()&&await account.isVisible());logoutFails=false;await p.getByRole('menuitem',{name:'Log Out',exact:true}).click();await p.waitForTimeout(200);check('Successful sign out resets account and returns home',new URL(p.url()).pathname==='/'&&await p.getByRole('button',{name:'Account menu for QA Learner'}).count()===0);
 await p.setViewportSize({width:1440,height:1000});await open('/');await p.emulateMedia({reducedMotion:'no-preference'});await p.mouse.move(700,40);await p.waitForTimeout(80);check('Pointer highlights respond without moving navigation controls',await p.locator('header.navbar').evaluate(e=>e.style.getPropertyValue('--glass-light-x')!==''));
 await mainNav().getByRole('link',{name:'Services',exact:true}).hover();await p.waitForTimeout(100);check('Liquid lens deforms during motion',await p.locator('.nav-pill-core').evaluate(e=>e.getAnimations().length>0));await p.emulateMedia({reducedMotion:'reduce'});await mainNav().getByRole('link',{name:'Contact',exact:true}).hover();check('Reduced motion disables liquid animation',await p.locator('.nav-pill-core').evaluate(e=>e.getAnimations().length===0));
 check('No browser runtime errors',errors.length===0);
 fs.writeFileSync(out+'/checks.json',JSON.stringify({checks,layouts,accessibility,errors},null,2));console.log('ACCESSIBILITY '+JSON.stringify(accessibility));
 check('No detected navigation WCAG A/AA violations',accessibility.every(r=>r.violations.length===0));fs.writeFileSync(out+'/checks.json',JSON.stringify({checks,layouts,accessibility,errors},null,2));await c.close();
}finally{await browser.close();}
