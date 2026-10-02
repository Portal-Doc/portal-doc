import { chromium } from 'playwright';
const [base, email, secret, ...routes] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
await page.goto(base);
await page.waitForTimeout(1500);
const btn = page.getByRole('button', { name: /Acceso demo|Usar datos demo/ }).first();
if (await btn.count()) await btn.click();
await page.waitForTimeout(800);
for (const sel of ['button:has-text("Entrar")', 'button:has-text("Continuar")', 'button:has-text("Acceder")']) { const b = page.locator(sel).first(); if (await b.isVisible().catch(()=>false)) { await b.click().catch(()=>{}); await page.waitForTimeout(1500);} }
await page.waitForTimeout(2000);
for (const r of routes) {
  await page.goto(base + r); await page.waitForTimeout(2500);
  const items = await page.evaluate(() => [...document.querySelectorAll('button, a, [role=tab], ion-tab-button, ion-segment-button, input, textarea, select, ion-chip, [role=button]')].filter(e => e.offsetParent !== null || e.tagName.startsWith('ION')).map(e => `${e.tagName.toLowerCase()}${e.getAttribute('type')?'['+e.getAttribute('type')+']':''}: ${(e.getAttribute('aria-label') || e.innerText || e.getAttribute('placeholder') || e.getAttribute('formcontrolname') || '').replace(/\s+/g,' ').trim().slice(0,70)}`));
  console.log(`\n=== ${r} (${page.url()})\n` + [...new Set(items)].join('\n'));
}
await browser.close();
