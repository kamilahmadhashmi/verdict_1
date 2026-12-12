import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const loadPlaywright = createRequire(import.meta.url);
const { chromium } = loadPlaywright(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const base = process.env.VERDICT_URL || 'http://localhost:3107';
  fs.mkdirSync('verification', { recursive: true });
  try {
    for (const [width, height] of [[1440, 900], [768, 1024], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.goto(base);
      await page.getByRole('heading', { name: 'VERDICT', exact: true }).waitFor();
      await page.locator('#pkg-title').waitFor();
      await page.waitForFunction(() => [...document.querySelectorAll('.masthead-item')].every(el => getComputedStyle(el).opacity === '1'));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.screenshot({ path: `verification/workspace-${width}.png`, fullPage: true });
    }
    const health = await (await page.request.get(`${base}/api/health`)).json();
    if (!health.modelConfigured && !health.runnerConfigured) {
      await page.getByRole('button', { name: 'Run Audit', exact: true }).click();
      await page.getByText('Needs Review', { exact: true }).waitFor();
      await page.locator('#fixture-select').selectOption('distinct-budget-corrected');
      await page.getByRole('button', { name: 'Rerun Audit', exact: true }).click();
      await page.getByText('Resolved findings (0)', { exact: true }).waitFor();
      await page.getByText('Resolved findings (0)', { exact: true }).click();
      await page.locator('details[open]').getByText('No findings in this group.', { exact: true }).waitFor();
      console.log('PASS: real local audit API with unconfigured providers, two revisions, expandable comparison.');
    } else {
      console.log('SKIP: live provider calls require separate integration verification.');
    }
    await page.evaluate(() => localStorage.clear());
    await page.route('**/api/health', route => route.fulfill({ status: 503, body: '{}' }));
    await page.reload();
    await page.getByText('status unavailable', { exact: true }).first().waitFor();

    let release;
    const pending = new Promise(resolve => { release = resolve; });
    let received;
    const started = new Promise(resolve => { received = resolve; });
    await page.route('**/api/audit', async route => {
      received();
      await pending;
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    });
    await page.getByRole('button', { name: 'Run Audit', exact: true }).click();
    await started;
    assert.equal(await page.locator('#pkg-title').isDisabled(), true);
    assert.equal(await page.locator('#fixture-select').isDisabled(), true);
    release();
    await page.getByText('The server returned an invalid or mismatched audit report. Please retry.').waitFor();
    assert.equal(await page.locator('#pkg-title').isEnabled(), true);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await page.getByRole('button', { name: /Reference Code/ }).click();
    assert.equal(errors.length, 0, errors.join('\n'));
    console.log('PASS: three viewports, overflow, health failure, audit edit lock, invalid response recovery, reduced-motion artifact navigation, no page errors. API failure responses were intercepted fixtures.');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
