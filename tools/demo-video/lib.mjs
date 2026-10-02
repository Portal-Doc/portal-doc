// Utilidades para grabar demos guiadas con Playwright + subtítulos ASS quemados con ffmpeg.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const W = 1920;
const H = 1080;

/** Cursor visible + onda en cada clic (el vídeo de Playwright no pinta el ratón) */
const CURSOR_SCRIPT = `
(() => {
  if (window.__pdCursor) return; window.__pdCursor = true;
  const install = () => {
    const c = document.createElement('div');
    c.id = '__pd_cursor';
    c.innerHTML = '<svg width="30" height="30" viewBox="0 0 24 24"><path d="M4 2l16 9.5-7 1.6-3.6 6.9z" fill="#0B2230" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    Object.assign(c.style, { position: 'fixed', left: '-100px', top: '-100px', zIndex: 2147483647, pointerEvents: 'none', transform: 'translate(-4px,-2px)', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,.35))' });
    document.documentElement.appendChild(c);
    const st = document.createElement('style');
    st.textContent = '@keyframes __pdRip{from{transform:translate(-50%,-50%) scale(.2);opacity:.9}to{transform:translate(-50%,-50%) scale(1);opacity:0}} ::-webkit-scrollbar{width:0!important;height:0!important}';
    document.documentElement.appendChild(st);
    addEventListener('mousemove', e => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', e => {
      const r = document.createElement('div');
      Object.assign(r.style, { position: 'fixed', left: e.clientX + 'px', top: e.clientY + 'px', width: '54px', height: '54px', borderRadius: '50%', border: '3px solid #14B8A6', background: 'rgba(20,184,166,.18)', zIndex: 2147483646, pointerEvents: 'none', animation: '__pdRip .55s ease-out forwards' });
      document.documentElement.appendChild(r); setTimeout(() => r.remove(), 600);
    }, true);
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', install) : install();
})();
`;

export async function createDemo({ name, outDir, captionStyle = 'bottom' }) {
  /** Idioma de los subtítulos (CAPTION_LANG=de, en…). La app se graba igual; solo cambia el texto de los rótulos. */
  const lang = (process.env.CAPTION_LANG ?? 'es').toLowerCase();
  const suffix = lang === 'es' ? '' : `-${lang}`;
  let dict = {};
  if (lang !== 'es') {
    const dictFile = new URL(`./captions/${lang}.json`, import.meta.url);
    if (!existsSync(dictFile)) throw new Error(`No existe el diccionario de subtítulos captions/${lang}.json`);
    dict = JSON.parse(readFileSync(dictFile, 'utf8'));
  }
  const translate = (text) => {
    if (lang === 'es') return text;
    if (dict[text]) return dict[text];
    console.warn(`[${name}] sin traducción ${lang}: ${JSON.stringify(text)}`);
    return text;
  };
  const tmp = join(process.env.TMP_DIR ?? outDir, `.tmp-${name}${suffix}`);
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });

  const browser = await chromium.launch({ args: ['--hide-scrollbars', '--force-color-profile=srgb'] });
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    locale: 'es-ES',
    timezoneId: 'Europe/Madrid',
  });
  await context.addInitScript(CURSOR_SCRIPT);
  const page = await context.newPage();
  // Captura por CDP: cada fotograma se guarda con su instante real → vídeo y subtítulos sincronizados
  const cdp = await context.newCDPSession(page);
  const frames = [];
  let frameNo = 0;
  cdp.on('Page.screencastFrame', async ({ data, sessionId }) => {
    const file = join(tmp, `f${String(frameNo++).padStart(6, '0')}.jpg`);
    writeFileSync(file, Buffer.from(data, 'base64'));
    frames.push({ t: Date.now() - t0, file });
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  const t0 = Date.now();
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  const cues = [];
  let mouse = { x: W / 2, y: H / 2 };

  const now = () => Date.now() - t0;
  const wait = (ms) => page.waitForTimeout(ms);

  const demo = {
    page,
    wait,
    /** Muestra un subtítulo hasta el siguiente (o hasta `end()`) y espera `hold` ms para que se lea */
    async say(text, hold = 2600) {
      const t = now();
      if (cues.length && cues[cues.length - 1].end == null) cues[cues.length - 1].end = t;
      cues.push({ start: t, end: null, text: translate(text) });
      await wait(hold);
    },
    endCaption() {
      if (cues.length && cues[cues.length - 1].end == null) cues[cues.length - 1].end = now();
    },
    async moveTo(x, y, steps = 28) {
      await page.mouse.move(x, y, { steps });
      mouse = { x, y };
    },
    async point(locator, { pause = 500 } = {}) {
      const el = locator.first();
      await el.waitFor({ state: 'visible', timeout: 10000 });
      await demo.reveal(el);
      const b = await el.boundingBox();
      if (!b) return;
      await demo.moveTo(b.x + Math.min(b.width / 2, 60 + b.width * 0.15), b.y + b.height / 2);
      await wait(pause);
    },
    async click(locator, { pause = 900, before = 250, offset } = {}) {
      const el = locator.first();
      await el.waitFor({ state: 'visible', timeout: 10000 });
      await demo.reveal(el);
      const b = await el.boundingBox();
      if (!b) throw new Error('sin bounding box');
      const x = offset ? b.x + offset.x * b.width : b.x + b.width / 2;
      const y = offset ? b.y + offset.y * b.height : b.y + b.height / 2;
      await demo.moveTo(x, y);
      await wait(before);
      await page.mouse.down();
      await wait(70);
      await page.mouse.up();
      await wait(pause);
    },
    /** Intenta un clic; si el elemento no existe, sigue la demo y lo apunta en consola */
    async tryClick(locator, opts) {
      try {
        await demo.click(locator, opts);
        return true;
      } catch (e) {
        console.warn(`[${name}] no se pudo pulsar: ${locator} → ${e.message.split('\n')[0]}`);
        return false;
      }
    },
    async type(locator, text, { clear = false, delay = 55, end = false } = {}) {
      await demo.click(locator, { pause: 300 });
      if (end) await page.keyboard.press('End');
      if (clear) {
        await page.keyboard.press('Control+A');
        await page.keyboard.press('Backspace');
        await wait(200);
      }
      await page.keyboard.type(text, { delay });
      await wait(500);
    },
    /** Lleva el elemento al centro de su contenedor con scroll suave si está fuera de vista */
    async reveal(el) {
      const moved = await el.evaluate((node) => {
        const r = node.getBoundingClientRect();
        const vh = window.innerHeight;
        if (r.top >= 70 && r.bottom <= vh - 150) return false;
        node.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return true;
      });
      if (moved) await wait(900);
    },
    /** Scroll suave con la rueda en la posición del ratón (o en x,y) */
    async scroll(dy, { x, y, step = 60, delay = 16 } = {}) {
      if (x != null) await demo.moveTo(x, y, 15);
      const n = Math.max(1, Math.round(Math.abs(dy) / step));
      for (let i = 0; i < n; i++) {
        await page.mouse.wheel(0, Math.sign(dy) * step);
        await wait(delay);
      }
      await wait(500);
    },
    async finish(outFile, title) {
      if (suffix) outFile = outFile.replace(/\.mp4$/, `${suffix}.mp4`);
      demo.endCaption();
      await wait(600);
      await cdp.send('Page.stopScreencast').catch(() => {});
      const total = now();
      await context.close();
      await browser.close();
      // lista concat con la duración real de cada fotograma
      const list = join(tmp, 'frames.txt');
      const rows = frames.map((f, i) => {
        const next = i + 1 < frames.length ? frames[i + 1].t : total;
        const start = i === 0 ? 0 : f.t;
        return `file '${f.file}'\nduration ${Math.max(0.001, (next - start) / 1000).toFixed(3)}`;
      });
      rows.push(`file '${frames[frames.length - 1].file}'`);
      writeFileSync(list, rows.join('\n') + '\n');
      const ass = join(tmp, 'subs.ass');
      writeFileSync(ass, buildAss(cues, captionStyle, title));
      // el .srt va aparte (subtitulos/) para que el reproductor no lo cargue encima de los subtítulos incrustados
      const srtDir = join(dirname(outFile), 'subtitulos');
      mkdirSync(srtDir, { recursive: true });
      writeFileSync(join(srtDir, `${name}${suffix}.srt`), buildSrt(cues));
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-vf', `fps=30,scale=${W}:${H}:flags=lanczos,format=yuv420p,ass=${ass}`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outFile]);
      rmSync(tmp, { recursive: true, force: true });
      console.log(`✔ ${outFile} (${(total / 1000).toFixed(0)} s, ${frames.length} fotogramas, ${cues.length} subtítulos)`);
    },
  };
  return demo;
}

// ---------------------------------------------------------------- subtítulos
const ts = (ms, sep) => {
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const rest = ms % 1000;
  return sep === ','
    ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(rest).padStart(3, '0')}`
    : `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(Math.floor(rest / 10)).padStart(2, '0')}`;
};

function buildSrt(cues) {
  return cues.map((c, i) => `${i + 1}\n${ts(c.start, ',')} --> ${ts(c.end, ',')}\n${c.text}\n`).join('\n');
}

function buildAss(cues, style, title) {
  // bottom: banda inferior centrada (PC) · side: columna a la derecha del móvil
  const main =
    style === 'side'
      ? 'Style: Main,DejaVu Sans,34,&H00FFFFFF,&H00FFFFFF,&H00756F0F,&H20756F0F,-1,0,0,0,100,100,0,0,3,20,0,4,1440,70,0,1'
      : 'Style: Main,DejaVu Sans,38,&H00FFFFFF,&H00FFFFFF,&H00302210,&H38302210,-1,0,0,0,100,100,0,0,3,18,0,2,260,260,42,1';
  const head = `[Script Info]
ScriptType: v4.00+
PlayResX: ${W}
PlayResY: ${H}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
${main}
Style: Tag,DejaVu Sans,24,&H00FFFFFF,&H00FFFFFF,&H00756F0F,&H00756F0F,-1,0,0,0,100,100,1,0,3,10,0,${style === 'side' ? '7,40,40,30' : '9,40,40,96'},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  const end = cues.length ? cues[cues.length - 1].end : 0;
  const lines = cues.map((c) => `Dialogue: 0,${ts(c.start)},${ts(c.end)},Main,,0,0,0,,{\\fad(180,120)}${c.text.replace(/\n/g, '\\N')}`);
  if (title && process.env.DEMO_TAG) lines.unshift(`Dialogue: 1,${ts(0)},${ts(end)},Tag,,0,0,0,,${title}`);
  return head + lines.join('\n') + '\n';
}

export function cleanTmp(outDir) {
  for (const f of readdirSync(outDir)) if (f.startsWith('.tmp-')) rmSync(join(outDir, f), { recursive: true, force: true });
}
export { renameSync };
