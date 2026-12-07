#!/usr/bin/env node
/* global document, window -- used inside Playwright page.evaluate callbacks */
/**
 * Post-build smoke check against a production-like preview or the deployed site.
 *
 *   npm run build
 *   npm run preview
 *   npm run smoke
 *
 * Override the target with SMOKE_URL=https://your-site.workers.dev.
 * Exits non-zero when any observable behaviour is wrong.
 */
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

// Vite preview prints and binds `localhost`, which may resolve to IPv6 only on
// some Windows hosts; use the same host name so the default check just works.
const baseURL = process.env.SMOKE_URL ?? 'http://localhost:4173';
const screenshotPath = resolve(process.env.SMOKE_SCREENSHOT ?? 'test-results/preview-smoke.png');

const browser = await chromium.launch({
  args: ['--autoplay-policy=no-user-gesture-required'],
});

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];

  page.on('console', (message) => {
    if (message.type() === 'error') {
      const location = message.location();
      const expectedMissingReview =
        message.text().includes('status of 404') &&
        location.url === `${baseURL}/api/share/not-a-real-token/access`;
      if (!expectedMissingReview) {
        consoleErrors.push(message.text());
      }
    }
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) {
      const url = new URL(response.url());
      const expectedMissingReview =
        response.status() === 404 && url.pathname === '/api/share/not-a-real-token/access';
      if (!expectedMissingReview) {
        httpErrors.push(`${response.status()} ${response.url()}`);
      }
    }
  });

  const reviewResponse = await page.goto(`${baseURL}/review/not-a-real-token`, {
    waitUntil: 'domcontentloaded',
  });
  assert.equal(
    await reviewResponse?.headerValue('x-robots-tag'),
    'noindex, nofollow, noarchive',
    'Review pages must be noindex by default.',
  );

  const healthResponse = await page.request.get(`${baseURL}/api/health`);
  assert.equal(healthResponse.ok(), true, 'The Worker health endpoint must be available.');
  assert.equal((await healthResponse.json()).version, pkg.version);

  const downloadDenialResponse = await page.request.get(
    `${baseURL}/api/share/not-a-real-token/download/original`,
  );
  assert.equal(
    downloadDenialResponse.status(),
    404,
    'Invalid share links must deny downloads with the same privacy-safe unavailable result.',
  );

  await page.goto(baseURL, { waitUntil: 'networkidle' });

  assert.match(await page.title(), /Switchroom/);
  assert.equal(await page.locator('.site-footer__version').textContent(), `v${pkg.version}`);

  // Home page has New comparison button
  const newComparisonBtn = page.getByRole('button', { name: 'New comparison' });
  assert.equal(await newComparisonBtn.isVisible(), true);
  await newComparisonBtn.click();
  await page.waitForSelector('.slot--original');

  assert.equal(
    await page.locator('.privacy-line').getByText('Local-only listening.').isVisible(),
    true,
  );
  assert.equal(
    await page.evaluate(() => window.__switchroom === undefined),
    true,
    'The development engine hook must not exist in a production build.',
  );
  assert.equal(await page.getByRole('button', { name: 'Play', exact: true }).isDisabled(), true);

  await page
    .getByLabel('Choose Original audio file')
    .setInputFiles(resolve('tests/e2e/fixtures/original.wav'));
  await page
    .getByLabel('Choose Edited audio file')
    .setInputFiles(resolve('tests/e2e/fixtures/edited.wav'));
  await page.waitForFunction(
    () => !document.querySelector('.play-button')?.hasAttribute('disabled'),
    undefined,
    { timeout: 10_000 },
  );

  assert.equal(await page.locator('.slot__status--ready').count(), 2);
  assert.equal(await page.locator('.timeline__times .time--total').textContent(), '0:04');

  // Both real waveform lanes must finish analysis and paint in the production
  // worker bundle, not just in the dev server.
  await page.waitForFunction(
    () => document.querySelectorAll('.waveform__canvas[data-ready="true"]').length === 2,
    undefined,
    { timeout: 10_000 },
  );
  assert.equal(await page.locator('.waveform__canvas').count(), 2);
  assert.equal(await page.locator('.waveform__status').count(), 0);

  // Real peaks, not just the faint centreline: the generated fixtures are
  // constant-amplitude tones, so each lane should be substantially inked.
  const laneCoverage = await page.evaluate(() =>
    Array.from(document.querySelectorAll('.waveform__canvas')).map((canvas) => {
      const context = canvas.getContext('2d');
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let opaque = 0;
      for (let index = 3; index < pixels.length; index += 4) {
        if (pixels[index] > 0) {
          opaque += 1;
        }
      }
      return opaque / (canvas.width * canvas.height);
    }),
  );
  assert.equal(laneCoverage.length, 2);
  for (const coverage of laneCoverage) {
    assert.ok(coverage > 0.2, `Waveform lane coverage was only ${coverage}`);
  }

  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.waitForTimeout(1_000);
  assert.equal(await page.getByRole('button', { name: 'Pause', exact: true }).isVisible(), true);
  assert.notEqual(await page.locator('.timeline__times .time').first().textContent(), '0:00');
  assert.equal(
    await page.locator('#player-status').textContent(),
    'Playing Original. Switch versions at any time.',
  );

  await page.getByRole('button', { name: 'Edited', exact: true }).click();
  await page.waitForTimeout(500);
  assert.equal(
    await page.getByRole('button', { name: 'Edited', exact: true }).getAttribute('aria-pressed'),
    'true',
  );
  assert.notEqual(await page.locator('.timeline__times .time').first().textContent(), '0:00');

  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  assert.equal(await page.locator('#player-status').textContent(), 'Paused on Edited.');

  // Test v0.4.0 metadata persistence
  const titleInput = page.locator('.metadata-editor__title-input');
  await titleInput.fill('Smoke Test Comparison');
  await page.waitForTimeout(600);
  await page.waitForSelector('.save-status--saved', { timeout: 5_000 });

  // Test client preview mode
  await page.getByRole('button', { name: 'Client preview' }).click();
  assert.equal(await page.locator('.client-preview__banner').isVisible(), true);
  await page.getByRole('button', { name: 'Exit preview' }).click();
  assert.equal(await page.locator('.client-preview__banner').isVisible(), false);

  // Return to home view and verify saved workspace is listed
  await page.getByRole('button', { name: 'All comparisons' }).click();
  await page.waitForSelector('.recent-workspaces');
  assert.equal(await page.getByText('Smoke Test Comparison').isVisible(), true);

  assert.deepEqual(consoleErrors, []);
  assert.deepEqual(pageErrors, []);
  assert.deepEqual(httpErrors, []);

  await mkdir(dirname(screenshotPath), { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: screenshotPath, fullPage: true });

  console.log(`Smoke test passed against ${baseURL}`);
  console.log(`Screenshot: ${screenshotPath}`);
} finally {
  await browser.close();
}
