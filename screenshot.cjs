// Serves the production build, drives it in a real Chromium, verifies the
// resume builder end to end, then takes viewport-only screenshots (desktop
// 1280x800, mobile 390x844).
const { chromium } = require('playwright-core');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const CHROME = '/home/hatch/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';
const PORT = 4177, URL = `http://127.0.0.1:${PORT}/`;
const wait = () => new Promise((res, rej) => { const t = Date.now(); const tick = () => require('http').get(URL, r => { r.resume(); res(); }).on('error', () => Date.now() - t > 20000 ? rej(new Error('no server')) : setTimeout(tick, 300)); tick(); });

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', path.join(__dirname, 'dist')], { cwd: __dirname, stdio: 'ignore' });
  await wait();
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  const external = [];
  const results = [];
  const check = (name, ok, extra) => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'} - ${name}${extra !== undefined ? ' :: ' + extra : ''}`); };
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => console.log('page error:', e.message));
    page.on('request', r => { const u = r.url(); if (!u.startsWith(URL)) external.push(u); });
    await page.goto(URL, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="preview"]');
    await page.waitForTimeout(500);

    // 1. Prefilled resume renders (real profile)
    const previewText = await page.locator('[data-testid="preview"]').innerText();
    check('prefilled name renders', previewText.includes('Aayush Poonia'));
    check('prefilled headline renders', previewText.includes('Ethical Hacker'));
    check('prefilled education renders', previewText.includes('Vidya Knowledge Park'));
    check('prefilled internship renders', previewText.includes('Cognifyz'));
    check('prefilled project renders', previewText.includes('Phishing Detection System'));
    check('prefilled hackathon renders', previewText.includes('Rajasthan Police Hackathon'));

    // 2. Editing a field updates the live preview
    await page.getByLabel('Full name').fill('Aayush Poonia (Edited)');
    await page.waitForTimeout(300);
    const afterEdit = await page.locator('[data-testid="preview"]').innerText();
    check('editing name updates preview', afterEdit.includes('Aayush Poonia (Edited)'));
    await page.getByLabel('Full name').fill('Aayush Poonia');

    // 3. Add a project entry, then remove it
    const before = (await page.locator('[data-testid="preview"]').innerText()).match(/Projects/g);
    await page.getByRole('button', { name: '+ Add project' }).click();
    await page.waitForTimeout(200);
    const newName = page.getByLabel('Project name').last();
    await newName.fill('Test Project XYZ');
    await page.waitForTimeout(300);
    const afterAdd = await page.locator('[data-testid="preview"]').innerText();
    check('add entry shows in preview', afterAdd.includes('Test Project XYZ'));
    // Remove the entry we just added (last Remove in Projects section)
    const projectsBlock = page.locator('.section-block', { hasText: 'Projects' });
    await projectsBlock.locator('.entry').last().getByRole('button', { name: 'Remove' }).click();
    await page.waitForTimeout(300);
    const afterRemove = await page.locator('[data-testid="preview"]').innerText();
    check('remove entry hides it from preview', !afterRemove.includes('Test Project XYZ'));

    // 4. Save/load via localStorage (auto-save on change)
    const stored = await page.evaluate(() => localStorage.getItem('resume-builder-data-v1'));
    const parsed = JSON.parse(stored || 'null');
    check('auto-save writes localStorage', parsed && parsed.personal && parsed.personal.name === 'Aayush Poonia');
    // Reload: saved data loads back
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="preview"]');
    const afterReload = await page.locator('[data-testid="preview"]').innerText();
    check('reload loads saved resume', afterReload.includes('Aayush Poonia') && afterReload.includes('DefenSight'));

    // 5. Layout switch changes preview
    await page.getByLabel('Layout').selectOption('two');
    await page.waitForTimeout(300);
    const twoCol = await page.locator('[data-testid="preview"]').evaluate((el) => el.classList.contains('sheet-two'));
    check('two-column layout applies', twoCol);
    await page.getByLabel('Layout').selectOption('single');

    // 6. Export JSON produces a downloadable resume file
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export JSON' }).click();
    const download = await downloadPromise;
    const dlPath = path.join(__dirname, 'test-export.json');
    await download.saveAs(dlPath);
    const exported = JSON.parse(fs.readFileSync(dlPath, 'utf8'));
    check('export JSON contains profile', exported.personal.name === 'Aayush Poonia' && exported.projects.length === 6);
    fs.unlinkSync(dlPath);

    // 7. Import JSON replaces the resume
    const importData = JSON.stringify({
      personal: { name: 'Import Test', headline: 'Tester', location: '', email: '', linkedin: '', github: '' },
      summary: '', education: [], experience: [], projects: [], skills: [], achievements: [],
    });
    fs.writeFileSync(path.join(__dirname, 'test-import.json'), importData);
    await page.locator('input[type="file"]').setInputFiles(path.join(__dirname, 'test-import.json'));
    await page.waitForTimeout(400);
    const afterImport = await page.locator('[data-testid="preview"]').innerText();
    check('import JSON loads new resume', afterImport.includes('Import Test'));
    fs.unlinkSync(path.join(__dirname, 'test-import.json'));
    // Restore the real profile via Reset
    await page.getByRole('button', { name: 'Reset' }).click();
    await page.waitForTimeout(300);
    const afterReset = await page.locator('[data-testid="preview"]').innerText();
    check('reset restores sample resume', afterReset.includes('Aayush Poonia'));

    // 8. Print stylesheet present (media print rules in built CSS)
    const css = fs.readFileSync(path.join(__dirname, 'dist', 'assets', fs.readdirSync(path.join(__dirname, 'dist', 'assets')).find((f) => f.endsWith('.css'))), 'utf8');
    check('print stylesheet present', css.includes('@media print') || css.includes('@mediaprint'));

    check('zero external network requests', external.length === 0, external.join(', ') || 'none');

    await page.waitForTimeout(400);
    // Reload for a clean screenshot: no status bar, saved resume intact.
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="preview"]');
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(__dirname, 'screenshot-desktop.png') });

    // Mobile viewport
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const mob = await mobCtx.newPage();
    mob.on('pageerror', e => console.log('mobile page error:', e.message));
    await mob.goto(URL, { waitUntil: 'networkidle' });
    await mob.waitForSelector('[data-testid="preview"]');
    await mob.waitForTimeout(600);
    const mobText = await mob.locator('[data-testid="preview"]').innerText();
    check('mobile renders prefilled resume', mobText.includes('Aayush Poonia'));
    const overflow = await mob.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    check('mobile no horizontal overflow', !overflow);
    await mob.screenshot({ path: path.join(__dirname, 'screenshot-mobile.png') });

    const failed = results.filter((r) => !r.ok);
    console.log(`\nBROWSER CHECKS: ${results.length - failed.length}/${results.length} passed`);
    if (failed.length) { console.log('FAILED:', failed.map((f) => f.name).join(', ')); process.exitCode = 1; }
    console.log('ALL BROWSER TESTS DONE');
  } finally { await browser.close(); server.kill(); }
})().catch(e => { console.error('TEST FAILED:', e); process.exit(1); });
