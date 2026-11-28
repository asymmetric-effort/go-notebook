/**
 * Screenshot capture script for the go-notebook project website.
 *
 * Builds gobook from source, starts the editor server, and captures
 * screenshots of the editor UI and styled CLI output.
 *
 * Usage: bun scripts/capture-screenshots.ts
 *
 * Requires: Playwright with Chromium installed.
 *
 * Copyright (c) 2026 Asymmetric Effort, LLC. All rights reserved.
 */

import { chromium } from 'playwright';
import { spawn, execSync } from 'child_process';
import { resolve, dirname } from 'path';
import { mkdirSync, existsSync } from 'fs';
import type { ChildProcess } from 'child_process';

const SITE_DIR = resolve(dirname(import.meta.path), '..');
const ROOT_DIR = resolve(SITE_DIR, '..');
const SCREENSHOT_DIR = resolve(SITE_DIR, 'public', 'screenshots');
const PORT = 19090;
const BASE_URL = `http://localhost:${PORT}`;
const EXAMPLE_NOTEBOOK = resolve(ROOT_DIR, 'examples', 'hello.md');

function ensureDir(dir: string): void {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

/** Build gobook from source. */
function buildGobook(): string {
  console.log('Building gobook from source...');
  const binPath = resolve(ROOT_DIR, 'gobook');
  execSync('go build -o gobook ./cmd/gobook', {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });
  console.log(`Built: ${binPath}`);
  return binPath;
}

/** Start gobook serve and wait for the server to be ready. */
async function startServer(binPath: string): Promise<ChildProcess> {
  console.log(`Starting gobook serve on port ${PORT}...`);
  const proc = spawn(binPath, ['serve', EXAMPLE_NOTEBOOK, '--port', String(PORT)], {
    cwd: ROOT_DIR,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  proc.stderr?.on('data', (data: Buffer) => {
    process.stderr.write(`[gobook] ${data}`);
  });
  proc.stdout?.on('data', (data: Buffer) => {
    process.stdout.write(`[gobook] ${data}`);
  });

  // Poll until the server responds.
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    try {
      const resp = await fetch(`${BASE_URL}/api/status`);
      if (resp.ok) {
        console.log('Server is ready.');
        return proc;
      }
    } catch {
      // Not ready yet.
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  proc.kill('SIGTERM');
  throw new Error('Server did not start within 15 seconds');
}

/** Render styled CLI output as a terminal-looking HTML page and screenshot it. */
async function captureCLIScreenshot(
  page: Awaited<ReturnType<Awaited<ReturnType<typeof chromium.launch>>['newPage']>>,
  command: string,
  output: string,
  outFile: string,
): Promise<void> {
  const escaped = (s: string): string =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0f172a;">
  <div style="
    background:#1e293b;
    color:#e2e8f0;
    font-family:'JetBrains Mono','Fira Code','Cascadia Code',monospace;
    font-size:15px;
    line-height:1.6;
    padding:24px 32px;
    border-radius:12px;
    margin:24px;
    box-shadow:0 4px 24px rgba(0,0,0,0.4);
  ">
    <div style="margin-bottom:12px;">
      <span style="color:#94a3b8;">$</span>
      <span style="color:#38bdf8;font-weight:bold;"> ${escaped(command)}</span>
    </div>
    <pre style="margin:0;white-space:pre-wrap;color:#cbd5e1;">${escaped(output)}</pre>
  </div>
</body>
</html>`;

  await page.setContent(html);
  await page.setViewportSize({ width: 800, height: 500 });
  // Let fonts settle.
  await page.waitForTimeout(200);
  // Clip to the terminal div.
  const terminal = page.locator('body > div');
  // Fit viewport to content.
  const box = await terminal.boundingBox();
  if (box) {
    await page.setViewportSize({
      width: Math.ceil(box.x + box.width + 48),
      height: Math.ceil(box.y + box.height + 48),
    });
  }
  await page.screenshot({ path: outFile, fullPage: true });
  console.log(`  Captured: ${outFile}`);
}

async function main(): Promise<void> {
  ensureDir(SCREENSHOT_DIR);

  // Step 1: Build gobook.
  const binPath = buildGobook();

  // Step 2: Capture CLI screenshots (no server needed).
  console.log('\nCapturing CLI screenshots...');
  const browser = await chromium.launch();
  const cliPage = await browser.newPage();

  // gobook --version
  const versionOutput = execSync(`${binPath} --version`, { encoding: 'utf-8' }).trim();
  await captureCLIScreenshot(
    cliPage,
    'gobook --version',
    versionOutput,
    resolve(SCREENSHOT_DIR, 'cli-version.png'),
  );

  // gobook --help (first 15 lines)
  const helpOutput = execSync(`${binPath} --help`, { encoding: 'utf-8' })
    .split('\n')
    .slice(0, 15)
    .join('\n')
    .trim();
  await captureCLIScreenshot(
    cliPage,
    'gobook --help',
    helpOutput,
    resolve(SCREENSHOT_DIR, 'cli-help.png'),
  );

  await cliPage.close();

  // Step 3: Start server and capture editor screenshots.
  console.log('\nCapturing editor screenshots...');
  let server: ChildProcess | undefined;
  try {
    server = await startServer(binPath);
    const editorPage = await browser.newPage();

    // --- editor-light.png ---
    await editorPage.setViewportSize({ width: 1400, height: 900 });
    await editorPage.goto(`${BASE_URL}/editor`, { waitUntil: 'networkidle' });
    await editorPage.waitForTimeout(500);
    await editorPage.screenshot({
      path: resolve(SCREENSHOT_DIR, 'editor-light.png'),
    });
    console.log('  Captured: editor-light.png');

    // --- editor-dark.png ---
    // Click the theme toggle button.
    const themeToggle = editorPage.locator('[data-testid="theme-toggle"], button:has-text("Dark"), button:has-text("Toggle theme"), [aria-label="Toggle theme"]');
    if (await themeToggle.count() > 0) {
      await themeToggle.first().click();
      await editorPage.waitForTimeout(300);
    } else {
      // Fallback: inject dark mode via prefers-color-scheme emulation.
      await editorPage.emulateMedia({ colorScheme: 'dark' });
      await editorPage.waitForTimeout(300);
    }
    await editorPage.screenshot({
      path: resolve(SCREENSHOT_DIR, 'editor-dark.png'),
    });
    console.log('  Captured: editor-dark.png');

    // --- editor-secrets.png ---
    // Navigate to secrets view via sidebar or direct URL.
    const secretsLink = editorPage.locator('a:has-text("Secrets"), [data-testid="nav-secrets"], nav a[href*="secret"]');
    if (await secretsLink.count() > 0) {
      await secretsLink.first().click();
      await editorPage.waitForTimeout(500);
    } else {
      await editorPage.goto(`${BASE_URL}/editor#secrets`, { waitUntil: 'networkidle' });
      await editorPage.waitForTimeout(500);
    }
    await editorPage.screenshot({
      path: resolve(SCREENSHOT_DIR, 'editor-secrets.png'),
    });
    console.log('  Captured: editor-secrets.png');

    // --- editor-diagnostics.png ---
    const diagLink = editorPage.locator('a:has-text("Diagnostics"), [data-testid="nav-diagnostics"], nav a[href*="diag"]');
    if (await diagLink.count() > 0) {
      await diagLink.first().click();
      await editorPage.waitForTimeout(500);
    } else {
      await editorPage.goto(`${BASE_URL}/editor#diagnostics`, { waitUntil: 'networkidle' });
      await editorPage.waitForTimeout(500);
    }
    await editorPage.screenshot({
      path: resolve(SCREENSHOT_DIR, 'editor-diagnostics.png'),
    });
    console.log('  Captured: editor-diagnostics.png');

    // --- editor-docs-pane.png ---
    // Navigate back to main editor view first.
    await editorPage.goto(`${BASE_URL}/editor`, { waitUntil: 'networkidle' });
    await editorPage.waitForTimeout(300);
    const docsToggle = editorPage.locator('[data-testid="docs-toggle"], button:has-text("Docs"), button:has-text("Toggle docs"), [aria-label="Toggle docs"]');
    if (await docsToggle.count() > 0) {
      await docsToggle.first().click();
      await editorPage.waitForTimeout(500);
    }
    await editorPage.screenshot({
      path: resolve(SCREENSHOT_DIR, 'editor-docs-pane.png'),
    });
    console.log('  Captured: editor-docs-pane.png');

    await editorPage.close();
  } finally {
    // Step 4: Kill server.
    if (server) {
      console.log('\nStopping server...');
      server.kill('SIGTERM');
    }
  }

  await browser.close();

  // Clean up built binary.
  try {
    execSync(`rm -f ${binPath}`);
  } catch {
    // Ignore cleanup errors.
  }

  console.log('\nAll screenshots captured successfully.');
}

main().catch((err) => {
  console.error('Screenshot capture failed:', err);
  process.exit(1);
});
