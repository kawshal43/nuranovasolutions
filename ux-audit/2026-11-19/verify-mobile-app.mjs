import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { serviceCatalog } from "../../src/data/services.js";
import { serviceRecaps } from "../../src/data/serviceRecaps.js";

const require = createRequire(path.join(os.tmpdir(), "nuranova-ux-audit-tools/package.json"));
const { chromium } = require("playwright");
const origin = "http://127.0.0.1:4175";
const output = "ux-audit/2026-11-19/mobile-app";
fs.mkdirSync(output, { recursive: true });
const routes = ["/", ...serviceCatalog.map((service) => "/services/" + service.slug)];
const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const errors = [], checks = [];
let account = null;
try {
  const context = await browser.newContext({ isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/api/**", (route) => route.fulfill({ status: route.request().url().includes("/auth/me") && !account ? 401 : 200, contentType: "application/json", body: JSON.stringify(route.request().url().includes("/auth/me") ? account || {} : []) }));
  const open = async (route) => {
    await page.goto(origin + route);
    await page.waitForFunction(() => document.querySelector("#home,main") && !document.querySelector(".page-loading"));
  };
  for (const viewport of [{ width: 320, height: 694 }, { width: 900, height: 390 }]) {
    await page.setViewportSize(viewport);
    for (const route of routes) {
      await open(route);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `Overflow: ${viewport.width} ${route}`);
      assert.ok(await page.locator(".mobile-bottom-nav").isVisible());
      assert.ok(!(await page.locator(".desktop-nav").isVisible()));
      assert.equal(await page.locator("[data-fluid-surface]").count(), 0);
      if (route !== "/") assert.ok(await page.getByRole("link", { name: "Back to services", exact: true }).isVisible());
      const badTargets = await page.evaluate(() => [...document.querySelectorAll("main button,main summary,.service-actions a")].filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== "hidden" && rect.height < 43;
      }).map((element) => ({ text: element.textContent.trim().slice(0, 45), height: element.getBoundingClientRect().height })));
      assert.equal(badTargets.length, 0, JSON.stringify({ route, viewport, badTargets }));
      await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      await page.waitForTimeout(100);
      assert.ok((await page.locator("header.navbar").boundingBox()).y >= -1);
      assert.ok((await page.locator(".mobile-bottom-nav").boundingBox()).y > 0);
      checks.push({ route, viewport, noOverflow: true, touchTargets: true, persistentNavigation: true });
      console.log(`PASS touch layout ${viewport.width}×${viewport.height} ${route}`);
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  for (const service of serviceCatalog) {
    await open("/#service-page");
    const card = page.locator(".service-card", { has: page.locator(`#card-${service.slug}`) });
    assert.equal(await card.locator(".service-recap-list li").count(), 3);
    assert.deepEqual((await card.locator(".service-recap-list li").allTextContents()).map((text) => text.trim()), serviceRecaps[service.slug].features);
    const link = card.getByRole("link", { name: `Explore ${service.title}`, exact: true });
    assert.equal(await link.getAttribute("href"), "/services/" + service.slug);
    await link.click();
    await page.waitForURL(origin + "/services/" + service.slug);
    await page.waitForFunction(() => !document.querySelector(".page-loading"));
    await page.getByRole("link", { name: "Back to services", exact: true }).click();
    await page.waitForURL(origin + "/#service-page");
  }

  for (const slug of ["software-development-web-solutions", "design-creative-media"]) {
    await open("/services/" + slug);
    const offer = page.locator(".sx-offer-card").nth(1);
    await offer.click();
    assert.equal(await offer.getAttribute("aria-pressed"), "true");
    assert.notEqual(await page.locator(".sx-enquiry-form select").inputValue(), "website");
    await page.locator(".sx-offer-detail button").click();
    assert.ok(await page.locator(".sx-enquiry-form select").evaluate((element) => document.activeElement === element));
    const tabs = page.locator(".sx-jumpnav");
    assert.ok((await tabs.boundingBox()).height < 80, "Section tabs must stay compact");
  }
  await open("/services/photography-services");
  await page.locator(".bc-package-segment button").nth(1).click();
  await page.locator(".bc-package-card button").first().click();
  assert.notEqual(await page.locator(".bc-enquiry-form select").first().inputValue(), "group");
  await page.waitForTimeout(1700);
  await page.screenshot({ path: output + "/photography-enquiry-final.png" });

  await open("/services/video-production-editing");
  await page.getByRole("tab", { name: /AI Characters/ }).click();
  assert.equal(await page.getByRole("tab", { name: /AI Characters/ }).getAttribute("aria-selected"), "true");
  assert.ok(await page.getByRole("heading", { name: "Characters made for your brand" }).isVisible());
  await page.getByRole("tab", { name: /Final Film/ }).click();
  assert.ok(await page.getByRole("heading", { name: "Finish it like a production." }).isVisible());

  for (const viewport of [{ width: 320, height: 694 }, { width: 900, height: 390 }]) {
    await page.setViewportSize(viewport);
    await open("/services/education-tutorials");
    await page.getByRole("button", { name: "Login", exact: true }).click();
    const modal = page.getByRole("dialog", { name: "Login to education platform" });
    const bounds = await modal.boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= viewport.width + 1 && bounds.height <= viewport.height);
    await modal.getByRole("button", { name: "Register", exact: true }).click();
    await page.getByRole("dialog", { name: "Create education platform account" }).getByRole("button", { name: "Close", exact: true }).click();
    account = { id: 17, username: "qa", fullName: "QA Learner", email: "qa@example.test", role: "USER", bio: "" };
    await open("/services/education-tutorials");
    await page.getByRole("button", { name: "Update Profile", exact: true }).click();
    const profile = page.getByRole("dialog", { name: "Profile settings" });
    const profileBounds = await profile.boundingBox();
    assert.ok(profileBounds.x >= 0 && profileBounds.x + profileBounds.width <= viewport.width + 1 && profileBounds.height <= viewport.height);
    await profile.getByRole("button", { name: "Password", exact: true }).click();
    assert.ok(await profile.getByText("Current Password", { exact: true }).isVisible());
    await page.keyboard.press("Escape");
    account = null;
  }

  // A deliberately slow route chunk verifies enquiry deep links wait for content.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/assets/StudioServicePage-*.js", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1600));
    await route.continue();
  });
  await open("/");
  await page.getByRole("link", { name: "Enquire about Software & Web Solutions", exact: true }).click();
  await page.locator("#sx-enquiry").waitFor();
  await page.waitForTimeout(1700);
  const enquiryTop = await page.locator("#sx-enquiry").evaluate((element) => element.getBoundingClientRect().top);
  assert.ok(enquiryTop >= 120 && enquiryTop < 180, `Slow-load enquiry top: ${enquiryTop}`);
  await page.unroute("**/assets/StudioServicePage-*.js");

  // Hover content at desktop size in both themes; inspect text and its parent box.
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  desktop.on("pageerror", (error) => errors.push(error.message));
  await desktop.route("**/api/**", (route) => route.fulfill({ status: route.request().url().includes("/auth/me") ? 401 : 200, contentType: "application/json", body: "[]" }));
  const selectors = [".service-card", ".sx-offer-card", ".sx-offer-card", ".ai-principle-grid article", ".bc-service-tile", ".education-feature-grid article"];
  for (const theme of ["light", "dark"]) {
    for (const [index, route] of routes.entries()) {
      await desktop.goto(origin + route);
      await desktop.waitForFunction(() => !document.querySelector(".page-loading"));
      await desktop.evaluate((value) => { document.documentElement.setAttribute("data-theme", value); localStorage.setItem("nuranova-theme", value); }, theme);
      const box = desktop.locator(selectors[index]).first();
      await box.scrollIntoViewIfNeeded();
      await desktop.waitForTimeout(700);
      const before = await box.boundingBox();
      await box.hover();
      await desktop.waitForTimeout(300);
      const after = await box.boundingBox();
      assert.ok(Math.abs(before.x - after.x) < 0.1 && Math.abs(before.y - after.y) < 0.1 && Math.abs(before.width - after.width) < 0.1 && Math.abs(before.height - after.height) < 0.1);
      const style = await box.evaluate((element) => { const style = getComputedStyle(element); return { filter: style.filter, transform: style.transform, rotate: style.rotate, scale: style.scale }; });
      assert.deepEqual(style, { filter: "none", transform: "none", rotate: "none", scale: "none" });
      assert.equal(await desktop.locator("[data-fluid-surface]").count(), 0);
      checks.push({ route, theme, sharpHover: true });
      console.log(`PASS sharp hover ${theme} ${route}`);
    }
  }
  assert.equal(errors.length, 0, JSON.stringify(errors));
  fs.writeFileSync(output + "/checks.json", JSON.stringify({ checks, serviceRecaps: true, serviceLinks: true, backNavigation: true, enquirySelection: true, delayedDeepLink: true, aiTabs: true, authAndProfile: true, apiMocked: true, errors }, null, 2));
  console.log("PASS service summaries, navigation, project/package selection, AI controls, login/register/profile, and delayed enquiry links.");
} finally {
  await browser.close();
}
