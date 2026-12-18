// Renders the icon, splash and Play Store graphics from inline SVG with Chrome.
// Run: node scripts/make-assets.mjs && npx @capacitor/assets generate --android
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const G = '#4A7560';
const CREAM = '#F6F5F1';
const leaf = (fg, vein) => `
  <path d="M256 140c-70 44-96 104-82 158 12 46 48 74 82 74s70-28 82-74c14-54-12-114-82-158z" fill="${fg}"/>
  <path d="M256 196v168" stroke="${vein}" stroke-width="14" stroke-linecap="round"/>
  <path d="M256 262l-38-30M256 304l38-30" stroke="${vein}" stroke-width="12" stroke-linecap="round"/>`;
const ring = (c) => `<circle cx="256" cy="256" r="150" fill="none" stroke="${c}" stroke-width="16" opacity=".35"/>`;

const svgs = {
  'assets/icon-only.png': [1024, 1024, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${G}"/>${ring(CREAM)}${leaf(CREAM, G)}</svg>`],
  'assets/icon-background.png': [1024, 1024, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${G}"/></svg>`],
  // Adaptive foreground: artwork kept inside the central safe zone.
  'assets/icon-foreground.png': [1024, 1024, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><g transform="translate(256 256) scale(.62) translate(-256 -256)">${ring(CREAM)}${leaf(CREAM, G)}</g></svg>`],
  'assets/splash.png': [2732, 2732, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2732 2732"><rect width="2732" height="2732" fill="${CREAM}"/><g transform="translate(1110 1110)"><svg width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="128" fill="${G}"/>${ring(CREAM)}${leaf(CREAM, G)}</svg></g></svg>`],
  'assets/splash-dark.png': [2732, 2732, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2732 2732"><rect width="2732" height="2732" fill="#121614"/><g transform="translate(1110 1110)"><svg width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="128" fill="${G}"/>${ring(CREAM)}${leaf(CREAM, G)}</svg></g></svg>`],
  'store/store-icon-512.png': [512, 512, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${G}"/>${ring(CREAM)}${leaf(CREAM, G)}</svg>`],
};

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
for (const [file, [w, h, svg]] of Object.entries(svgs)) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0">${svg.replace('<svg ', `<svg width="${w}" height="${h}" `)}</body></html>`);
  await page.screenshot({ path: file, omitBackground: true });
  console.log('wrote', file);
}

// Feature graphic 1024x500
const font = fs.readFileSync('src/assets/fonts/inter-latin-wght-normal.woff2').toString('base64');
await page.setViewportSize({ width: 1024, height: 500 });
await page.setContent(`<html><head><style>
@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}
body{margin:0;width:1024px;height:500px;background:${CREAM};font-family:Inter;display:flex;align-items:center;gap:56px;padding:0 80px;box-sizing:border-box;color:#22302A;overflow:hidden;position:relative}
.blob{position:absolute;border-radius:50%;filter:blur(2px)}
h1{font-size:54px;line-height:1.05;margin:0;font-weight:750;letter-spacing:-1px}
p{font-size:24px;color:#5F6B65;margin:18px 0 0;line-height:1.35}
.tags{margin-top:26px;display:flex;gap:10px}.tags span{background:#E2EDE5;color:${G};font-weight:650;font-size:17px;padding:8px 16px;border-radius:99px}
</style></head><body>
<div class="blob" style="width:520px;height:520px;right:-160px;top:-180px;background:#E2EDE5"></div>
<div class="blob" style="width:300px;height:300px;right:120px;bottom:-170px;background:#ECE9F6"></div>
<svg width="210" height="210" viewBox="0 0 512 512" style="flex:none;position:relative"><rect width="512" height="512" rx="128" fill="${G}"/>${ring(CREAM)}${leaf(CREAM, G)}</svg>
<div style="position:relative"><h1>Burnout Emotional<br/>Management</h1><p>Notice how you really feel. Ease the pressure.<br/>Make room for rest.</p>
<div class="tags"><span>Private</span><span>Offline</span><span>No account</span></div></div>
</body></html>`);
await page.waitForTimeout(200);
await page.screenshot({ path: 'store/store-feature-1024x500.png' });
console.log('wrote store/store-feature-1024x500.png');
await browser.close();
