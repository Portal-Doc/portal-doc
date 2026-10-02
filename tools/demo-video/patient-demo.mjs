// Demo guiada · App del paciente (móvil) — http://localhost:8100 (marco de iPhone en escritorio)
import { createDemo } from './lib.mjs';

const OUT = process.env.OUT_DIR ?? '/home/rafa/projects/portal-doc/videos';
const BASE = process.env.PATIENT_URL ?? 'http://localhost:8100';

const d = await createDemo({ name: 'paciente-movil', outDir: OUT, captionStyle: 'side' });
const { page } = d;
// Ionic mantiene en el DOM las páginas anteriores: trabajamos solo con lo visible
const vis = (loc) => loc.filter({ visible: true }).first();
const btn = (t) => vis(page.locator('button, ion-button').filter({ hasText: t }));
const tab = (t) => vis(page.locator('ion-tab-button').filter({ hasText: t }));
const seg = (t) => vis(page.locator('ion-segment-button').filter({ hasText: t }));
const PHONE = { x: 1158, y: 560 };
const scroll = (dy) => d.scroll(dy, { ...PHONE, step: 40, delay: 22 });

// ------------------------------------------------------------------ 1. acceso
await page.goto(BASE + '/login');
await page.waitForLoadState('networkidle');
await d.moveTo(1500, 540, 1);
await d.say('Portal Doc · App del paciente\n\nAsí lo vive el paciente desde su móvil (iPhone y Android).', 3800);
await d.say('Entra con su email y un código de un solo uso: sin contraseñas que recordar.', 1000);
await d.click(btn(/Usar datos demo/), { pause: 3400 });

// ------------------------------------------------------------------ 2. inicio
await d.say('Lo primero que ve: «Ahora mismo». Qué está pasando con su tratamiento, en lenguaje claro.', 2600);
await d.point(vis(page.getByText('Ahora mismo')), { pause: 1400 });
await d.say('Y a quién le toca. Aquí, a la clínica: María no necesita hacer nada.', 2400);
await d.point(vis(page.getByText('Le toca a la clínica')), { pause: 1200 });
await d.say('El próximo paso, con una fecha aproximada. Se acabó el «¿por qué no me han llamado?».', 2600);
await scroll(380);
await d.say('Su próxima cita, en una línea: día, hora y lugar.', 2400);
await scroll(380);
await d.say('Abajo, cómo se encuentra hoy y un único botón grande para preguntar: «Tengo una duda».', 2800);
await scroll(400);
await d.wait(1200);

// ------------------------------------------------------------------ 3. mi tratamiento
await d.say('«Mi tratamiento»: el recorrido completo, paso a paso.', 500);
await d.click(tab('Mi tratamiento'), { pause: 1800 });
await d.say('Etapas hechas, la actual y las que vienen. En la actual, qué hace la clínica y qué tiene que hacer él.', 1800);
await scroll(450);
await d.wait(1400);
await d.say('Las indicaciones de su médico, siempre a mano…', 400);
await d.click(seg('Indicaciones'), { pause: 1400 });
await d.tryClick(vis(page.locator('button.pd-row')), { pause: 2200 });
await d.tryClick(btn(/Entendido/), { pause: 1000 });
await d.say('…y sus documentos: lo disponible y lo que falta por entregar.', 400);
await d.click(seg('Documentos'), { pause: 2400 });

// ------------------------------------------------------------------ 4. consultas
await d.say('En «Consultas» pregunta sin llamar ni escribir por WhatsApp, y ve las respuestas.', 600);
await d.click(tab('Consultas'), { pause: 1800 });
await d.click(btn(/¿Cuánto tarda esta fase\?\s*Respondida/), { pause: 2200 });
await d.say('Una conversación ordenada, con el contexto de su tratamiento.', 2200);
await d.tryClick(vis(page.locator('ion-back-button')), { pause: 1400 });
await d.say('Una consulta nueva va guiada en dos pasos. Primero: ¿sobre qué es?', 600);
await d.click(btn(/Nueva consulta/), { pause: 1700 });
await d.click(btn(/Síntoma o molestia/), { pause: 1300 });
await d.click(vis(page.locator('button').filter({ hasText: /^\s*Dolor\s*$/ })), { pause: 1500 });
await d.say('Si es un síntoma, indica cuánto le molesta. Así la clínica prioriza sola.', 500);
const range = vis(page.locator('ion-range'));
await d.click(range, { offset: { x: 0.4, y: 0.5 }, pause: 1300 });
await d.click(range, { offset: { x: 0.86, y: 0.5 }, pause: 1500 });
await d.say('A partir de 8 le recuerda que, si es urgente, llame al 112 o a la clínica.', 2400);
await d.click(range, { offset: { x: 0.5, y: 0.5 }, pause: 1000 });
await d.say('Escribe su mensaje y la envía.', 300);
await d.type(vis(page.locator('ion-textarea textarea, textarea')), 'Desde ayer noto más molestia al masticar por la noche.', { delay: 45 });
await d.click(btn(/^\s*Enviar\s*$/), { pause: 2200 });
await d.say('Enviada. La clínica la recibe clasificada y con prioridad.', 2000);
await d.tryClick(btn(/Volver al inicio/), { pause: 1600 });

// ------------------------------------------------------------------ 5. diario
await d.say('Tras una intervención, apunta cada día cuánto le duele, desde Inicio.', 600);
await scroll(900);
await d.click(btn(/Hoy: dolor|Cómo te encuentras/), { pause: 2000 });
await d.tryClick(btn(/Apuntar otra vez/), { pause: 1400 });
await d.say('Un gesto: el nivel de dolor y, si quiere, una nota.', 400);
await d.tryClick(vis(page.locator('ion-range')), { offset: { x: 0.2, y: 0.5 }, pause: 1200 });
await d.tryClick(btn(/Guardar/), { pause: 2000 });
await d.say('Ve su evolución. Si el dolor es alto o nota algo de alarma, la clínica recibe un aviso.', 600);
await scroll(450);
await d.wait(2200);

// ------------------------------------------------------------------ 6. cierre
await d.tryClick(btn(/Inicio/), { pause: 1500 });
await d.say('Portal Doc acompaña al paciente desde la primera consulta hasta el final del tratamiento.', 3800);

await d.finish(`${OUT}/portal-doc-demo-paciente-movil.mp4`, 'PORTAL DOC · DEMO PACIENTE (MÓVIL)');
