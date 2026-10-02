// Genera el dossier comercial en PDF (A4) a partir de dossier.html.
// Uso: node build-pdf.mjs   ·   CONTACTO="email · teléfono" node build-pdf.mjs
import { chromium } from '../../tools/demo-video/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.OUT ?? join(here, '../../../comercial/Portal-Doc-dossier-comercial.pdf');
const contacto = process.env.CONTACTO ?? 'Escríbenos y te enseñamos Portal Doc con los tratamientos de tu clínica.';

const tmp = join(here, '.dossier.tmp.html');
writeFileSync(tmp, readFileSync(join(here, 'dossier.html'), 'utf8').replace('{{CONTACTO}}', contacto));
mkdirSync(dirname(out), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(tmp).href, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true });
await browser.close();
rmSync(tmp);
console.log(`✔ ${out}`);
