import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(path.join(os.tmpdir(), "nuranova-ux-audit-tools/package.json"));
const { chromium } = require("playwright");
const origin = process.env.AUDIT_URL || "http://127.0.0.1:4175";
const output = "ux-audit/2026-11-19/performance-mobile";
fs.mkdirSync(output, { recursive: true });
const routes = ["/", "/services/software-development-web-solutions", "/services/design-creative-media", "/services/photography-services", "/services/video-production-editing", "/services/education-tutorials"];
const checks = [], errors = [], failedAssets = [];
const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });

try {
  const context = await browser.newContext();
  await context.addInitScript(() => localStorage.setItem("nuranova-theme", "light"));
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.url().startsWith(origin) && response.status() >= 400 && !response.url().includes("/api/"))
      failedAssets.push({ url: response.url(), status: response.status() });
  });
  await page.route("**/api/**", (route) => route.fulfill({ status: route.request().url().includes("/auth/me") ? 401 : 200, contentType: "application/json", body: route.request().url().includes("/auth/me") ? "{}" : "[]" }));

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of routes) {
      await page.goto(origin + route);
      await page.locator("main, #home").first().waitFor();
      await page.waitForFunction(() => !document.querySelector(".page-loading"));
      await page.waitForTimeout(150);
      assert.equal(await page.locator(".app-boot-overlay").count(), 0);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(overflow <= 1, `${width} ${route}: horizontal overflow ${overflow}`);
      assert.equal(await page.getByRole("button", { name: "Open navigation menu" }).count(), 0);
      assert.equal(await page.getByRole("navigation", { name: "Mobile navigation", exact: true }).isVisible(), width < 840);
      if (width < 840) {
        assert.equal(await page.locator("[data-fluid-surface]").count(), 0);
        assert.equal(await page.locator(".floating-icons-container").count(), 0);
        const bounds = await page.locator(".mobile-bottom-nav").boundingBox();
        assert.ok(Math.abs(bounds.y + bounds.height - 844) < 1);
        for (const link of await page.locator(".mobile-bottom-nav a").all()) {
          const target = await link.boundingBox();
          assert.ok(target.width >= 44 && target.height >= 44);
        }
      }
      if (route === "/" && width === 390) {
        const metrics = await page.evaluate(() => {
          const resources = performance.getEntriesByType("resource").filter((item) => item.name.startsWith(location.origin));
          return { readyMs: Math.round(performance.now()), requests: resources.length, encodedBytes: resources.reduce((sum, item) => sum + item.encodedBodySize, 0), modelRequests: resources.filter((item) => /\.glb$/.test(item.name)).length, serviceCodeRequests: resources.filter((item) => /(?:EducationPlatform|BloomPhotography|StudioServicePage|CreativeServiceDetail)-.*\.js$/.test(item.name)).length };
        });
        assert.equal(metrics.modelRequests, 0);
        assert.equal(metrics.serviceCodeRequests, 0);
        assert.ok(metrics.encodedBytes < 500_000, `Mobile initial payload: ${metrics.encodedBytes}`);
        fs.writeFileSync(output + "/after.json", JSON.stringify(metrics, null, 2));
        await page.screenshot({ path: output + "/mobile-home.png" });
      }
      checks.push({ width, route, noOverflow: true, navigation: true });
      console.log(`PASS ${width} ${route}`);
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + "/");
  const bottom = page.getByRole("navigation", { name: "Mobile navigation", exact: true });
  for (const [name, target] of [["Services", "service-page"], ["About", "about"], ["Contact", "contact"], ["Home", "home"]]) {
    await bottom.getByRole("link", { name, exact: true }).click();
    await page.waitForTimeout(1600);
    assert.equal(await bottom.getByRole("link", { name, exact: true }).getAttribute("aria-current"), "location");
    const top = await page.locator("#" + target).evaluate((element) => element.getBoundingClientRect().top);
    assert.ok(top >= -2 && top < 140, `${target}: scroll target top ${top}`);
  }
  await bottom.getByRole("link", { name: "About", exact: true }).click();
  await page.waitForTimeout(1600);
  const capabilities = page.locator(".why-us-capabilities");
  await capabilities.scrollIntoViewIfNeeded();
  assert.equal(await capabilities.locator(".ui-fluid-layer").count(), 0);
  for (const chip of await capabilities.locator(":scope > span").all()) {
    assert.equal(await chip.evaluate((element) => getComputedStyle(element).boxShadow), "none");
  }
  await page.screenshot({ path: output + "/mobile-about.png" });

  await page.goto(origin + "/services/photography-services");
  await page.locator(".bc-page").waitFor();
  assert.equal(await page.locator(".bc-lightbox img, .bc-viewer img").count(), 0);
  assert.equal(await page.evaluate(() => performance.getEntriesByType("resource").filter((item) => item.name.includes("-large-")).length), 0);
  const firstPhoto = page.locator(".bc-photo").first();
  await firstPhoto.scrollIntoViewIfNeeded();
  const thumbnail = firstPhoto.locator("img");
  await thumbnail.evaluate((image) => image.decode());
  assert.ok((await thumbnail.getAttribute("srcset")).includes("360w"));
  await firstPhoto.click();
  const viewer = page.getByRole("dialog", { name: "Bloom Capture photo viewer" });
  await viewer.waitFor({ state: "visible" });
  await viewer.locator("img").evaluate((image) => image.decode());
  assert.ok((await viewer.locator("img").getAttribute("src")).includes("-large-"));
  const firstSource = await viewer.locator("img").getAttribute("src");
  await page.keyboard.press("ArrowRight");
  assert.notEqual(await viewer.locator("img").getAttribute("src"), firstSource);
  await page.keyboard.press("Escape");
  await viewer.waitFor({ state: "hidden" });
  assert.equal(await viewer.locator("img").count(), 0);
  await bottom.getByRole("link", { name: "Contact", exact: true }).click();
  await page.waitForTimeout(1600);
  assert.equal(new URL(page.url()).hash, "#bloom-enquiry");
  assert.equal(await bottom.getByRole("link", { name: "Contact", exact: true }).getAttribute("aria-current"), "location");
  await bottom.getByRole("link", { name: "Services", exact: true }).click();
  await page.waitForTimeout(1600);
  assert.equal(new URL(page.url()).pathname, "/");
  assert.equal(new URL(page.url()).hash, "#service-page");

  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of ["/", "/services/photography-services", "/services/education-tutorials"]) {
      await page.goto(origin + route);
      await page.waitForFunction(() => !document.querySelector(".page-loading"));
      await page.getByRole("button", { name: "Switch to dark mode" }).click();
      assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      if (route === "/services/photography-services") await page.screenshot({ path: `${output}/${width}-photography-dark.png` });
    }
  }

  await page.setViewportSize({ width: 1440, height: 844 });
  await page.goto(origin + "/");
  await page.locator(".why-us-capabilities").scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  assert.equal(await page.locator(".why-us-capabilities .ui-fluid-layer").count(), 0);
  await page.locator(".why-us-capabilities").screenshot({ path: output + "/desktop-capabilities.png" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(100);
  assert.equal(await page.locator("[data-fluid-surface]").count(), 0);
  assert.equal(await page.locator(".floating-icons-container").count(), 0);
  assert.equal(errors.length, 0, JSON.stringify(errors));
  assert.equal(failedAssets.length, 0, JSON.stringify(failedAssets));
  fs.writeFileSync(output + "/checks.json", JSON.stringify({ checks, mobileLinks: true, crossPageLinks: true, galleryOnDemand: true, galleryKeyboard: true, themes: true, reducedMotion: true, flatCapabilities: true, errors, failedAssets }, null, 2));
  console.log("PASS bottom navigation, cross-page navigation, photo viewer, themes, reduced motion, and flat labels.");
} finally {
  await browser.close();
}
