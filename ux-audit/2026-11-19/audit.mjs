import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Audit dependencies live outside the application. No production files are changed.
const require = createRequire(path.join(process.env.TEMP, 'nuranova-ux-audit-tools', 'package.json'));
const { chromium } = require('playwright');
const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const out = path.dirname(fileURLToPath(import.meta.url));
const base = process.env.AUDIT_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const results = [];
const errors = [];
const scenarios = [
  ['home-desktop', '/', 1440, 900, 'light'],
  ['home-mobile', '/', 390, 844, 'light'],
  ['home-small', '/', 320, 740, 'light'],
  ['home-tablet', '/', 768, 1024, 'light'],
  ['home-dark', '/', 1440, 900, 'dark'],
  ['software-desktop', '/services/software-development-web-solutions', 1440, 900, 'light'],
  ['software-mobile', '/services/software-development-web-solutions', 390, 844, 'light'],
  ['design-desktop', '/services/design-creative-media', 1440, 900, 'light'],
  ['marketing-desktop', '/services/product-brand-marketing', 1440, 900, 'light'],
  ['photography-desktop', '/services/photography-services', 1440, 900, 'light'],
  ['photography-mobile', '/services/photography-services', 390, 844, 'light'],
  ['ai-desktop', '/services/video-production-editing', 1440, 900, 'light'],
  ['education-desktop', '/services/education-tutorials', 1440, 900, 'light'],
  ['education-mobile', '/services/education-tutorials', 390, 844, 'light'],
  ['unknown-route', '/does-not-exist', 1440, 900, 'light'],
];
try {
  for (const [name, route, width, height, theme] of scenarios) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    await context.addInitScript(t => localStorage.setItem('nuranova-theme', t), theme);
    const page = await context.newPage();
    page.on('pageerror', e => errors.push({ scenario: name, type: 'pageerror', message: e.message }));
    page.on('requestfailed', r => errors.push({ scenario: name, type: 'requestfailed', url: r.url(), message: r.failure()?.errorText }));
    page.on('response', r => { if(r.status() >= 400) errors.push({ scenario: name, type: 'http', status: r.status(), url: r.url() }); });
    const start = Date.now();
    await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.locator('.app-boot-overlay').waitFor({ state: 'detached', timeout: 20000 }).catch(() => {});
    const bootMs = Date.now() - start;
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(out, name + '-top.png') });
    for (let y = 0; y < await page.evaluate(() => document.documentElement.scrollHeight); y += height * .75) {
      await page.evaluate(y => window.scrollTo(0, y), y);
      await page.waitForTimeout(100);
    }
    await page.waitForTimeout(700);
    if (route === '/') {
      for (const [label, selector] of [['services', '#services-grid'], ['about', '#about'], ['packages', '.project-start'], ['contact', '#get-in-touch'], ['footer', 'footer']]) {
        await page.locator(selector).first().scrollIntoViewIfNeeded();
        await page.waitForTimeout(label === 'about' ? 3200 : 550);
        await page.screenshot({ path: path.join(out, name + '-' + label + '.png') });
      }
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    await page.addScriptTag({ content: axeSource });
    const axe = await page.evaluate(async () => {
      const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
      return { violations: r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, helpUrl: v.helpUrl, nodes: v.nodes.map(n => ({ target: n.target, html: n.html, failureSummary: n.failureSummary })) })), incomplete: r.incomplete.map(v => ({id:v.id, count:v.nodes.length})) };
    });
    const dom = await page.evaluate(() => {
      const visible = e => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none';
      const ids = [...document.querySelectorAll('[id]')].map(e => e.id);
      return {
        url: location.href, title: document.title, viewport: [innerWidth, innerHeight], pageHeight: document.documentElement.scrollHeight, scrollWidth: document.documentElement.scrollWidth,
        duplicateIds: [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))],
        headings: [...document.querySelectorAll('h1,h2,h3')].map(e => ({tag:e.tagName,text:e.textContent.trim(),visible:visible(e)})),
        brokenImages: [...document.images].filter(i => !i.complete || !i.naturalWidth).map(i => i.src),
        brokenLocalAnchors: [...document.querySelectorAll('a[href^="#"]')].filter(a => a.hash && !document.getElementById(a.hash.slice(1))).map(a => ({text:a.textContent.trim(),href:a.getAttribute('href')})),
        tinyControls: [...document.querySelectorAll('button,a,input,textarea')].filter(visible).map(e => ({tag:e.tagName,text:(e.textContent || e.getAttribute('aria-label') || e.getAttribute('placeholder') || '').trim().slice(0,70),w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height)})).filter(e => e.w < 24 || e.h < 24),
        overflow: [...document.querySelectorAll('body *')].filter(e => visible(e) && !e.closest('[aria-hidden="true"]') && !['svg','path','g'].includes(e.tagName)).map(e => ({tag:e.tagName,cls:String(e.className).slice(0,90),left:Math.round(e.getBoundingClientRect().left),right:Math.round(e.getBoundingClientRect().right)})).filter(r => r.left < -3 || r.right > innerWidth + 3).slice(0,35),
        text: document.body.innerText,
        resources: performance.getEntriesByType('resource').map(r => ({url:r.name,bytes:r.transferSize,duration:Math.round(r.duration)})),
        runningAnimations: document.getAnimations().filter(a => a.playState === 'running').length,
      };
    });
    results.push({ name, bootMs, ...dom, axe });
    fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ results, errors }, null, 2));
    console.log(JSON.stringify({ name, bootMs, height:dom.pageHeight, duplicateIds:dom.duplicateIds, brokenAnchors:dom.brokenLocalAnchors, violations:axe.violations.map(v=>[v.id,v.nodes.length]), errors:errors.filter(e=>e.scenario===name).length }));
    await context.close();
  }
} finally { await browser.close(); }
