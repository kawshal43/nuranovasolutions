import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require=createRequire(path.join(process.env.TEMP,'nuranova-ux-audit-tools','package.json'));
const {chromium}=require('playwright');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
fs.mkdirSync('public/work',{recursive:true});
try {
  for(const [name,url] of [['portfolio','https://kawshal.vercel.app'],['nuranova','https://nuranova.vercel.app']]) {
    const page=await browser.newPage({viewport:{width:1280,height:860},deviceScaleFactor:1});
    try {
      const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
      await page.waitForTimeout(3500);
      const text=await page.locator('body').innerText();
      if(response.status()>=400 || /deployment could not be found|site not found/i.test(text))throw new Error('Unavailable project');
      await page.locator('.app-boot-overlay').waitFor({state:'detached',timeout:8000}).catch(()=>{});
      await page.screenshot({path:'public/work/'+name+'.png'});
      console.log(name+': '+response.status()+' '+await page.title());
    } catch(error) {console.log(name+': '+error.message);}
    await page.close();
  }
} finally {await browser.close();}
