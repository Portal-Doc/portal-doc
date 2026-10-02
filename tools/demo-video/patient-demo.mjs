// Demo guiada · App del paciente (móvil) — http://localhost:8100 (marco de iPhone en escritorio)
import { createDemo } from './lib.mjs';

const OUT = process.env.OUT_DIR ?? '/home/rafa/projects/portal-doc-videos';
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
await d.say('Accede con su email y un código de un solo uso: sin contraseñas que recordar.', 1000);
await d.click(btn(/Usar datos demo/), { pause: 3200 });
if (await vis(page.locator('button, ion-button').filter({ hasText: /^\s*(Entrar|Acceder|Verificar)/ })).isVisible().catch(() => false)) {
  await d.tryClick(btn(/^\s*(Entrar|Acceder|Verificar)/), { pause: 2500 });
}

// ------------------------------------------------------------------ 2. inicio
await d.say('Lo primero que ve: «Ahora mismo». Qué está pasando con su tratamiento, en lenguaje claro.', 2600);
await d.point(vis(page.getByText('Ahora mismo')), { pause: 1600 });
await d.say('Y quién tiene que actuar. Aquí le toca a la clínica: María no necesita hacer nada.', 2600);
await d.point(vis(page.getByText('Le toca a la clínica')), { pause: 1400 });
await d.say('Debajo, el próximo paso y una fecha aproximada. Se acabó el «¿por qué no me han llamado?».', 2200);
await d.point(vis(page.getByText('Próximo paso')), { pause: 1200 });
await scroll(420);
await d.say('Su próxima cita, con hora, profesional, consulta e indicaciones para prepararla.', 2800);
await scroll(380);
await d.say('El progreso del tratamiento: etapa 3 de 6, diagnóstico.', 2600);
await scroll(380);
await d.say('«Tienes que hacer»: sus tareas pendientes y las que ya ha completado.', 2400);
await scroll(380);
await d.say('Las indicaciones importantes de su médico y accesos rápidos para consultar o registrar cómo se siente.', 2800);
await scroll(500);
await d.say('Y si es urgente, el teléfono de la clínica siempre a mano.', 2200);

// ------------------------------------------------------------------ 3. mi tratamiento
await d.say('En «Mi tratamiento» tiene el recorrido completo, paso a paso.', 600);
await d.click(tab('Mi tratamiento'), { pause: 1800 });
await d.say('Etapas completadas, la actual y las que vienen, con su duración orientativa.', 1600);
await scroll(450);
await d.say('En la etapa actual distingue lo que está haciendo la clínica de lo que tiene que hacer él.', 2600);
await scroll(500);
await d.wait(1200);
await d.say('Las indicaciones del médico, ordenadas por tipo…', 500);
await d.click(seg('Indicaciones'), { pause: 1500 });
await d.tryClick(vis(page.locator('button.pd-row')), { pause: 2400 });
await d.tryClick(btn(/Entendido/), { pause: 1200 });
await d.say('…sus documentos: informes disponibles y lo que tiene pendiente de entregar o firmar…', 500);
await d.click(seg('Documentos'), { pause: 2600 });
await d.say('…y todas sus citas.', 500);
await d.click(seg('Citas'), { pause: 2400 });

// ------------------------------------------------------------------ 4. consultas
await d.say('En «Consultas» el paciente pregunta sin llamar ni escribir por WhatsApp.', 600);
await d.click(tab('Consultas'), { pause: 2000 });
await d.say('Aquí ve el historial y las respuestas de la clínica.', 600);
await d.click(vis(page.locator('button').filter({ hasText: '¿Cuánto tarda esta fase?' })), { pause: 2400 });
await d.say('Una conversación ordenada, con el contexto de su tratamiento.', 2400);
await d.tryClick(vis(page.locator('ion-back-button')), { pause: 1500 });
await d.say('Para una nueva consulta, en vez de «Hola, quería preguntar una cosa…», la consulta va guiada.', 600);
await d.click(btn(/Nueva consulta/), { pause: 1800 });
await d.say('Primero elige el tipo: síntoma, citas, documentos, tratamiento o facturación.', 1400);
await d.click(btn(/Síntoma o molestia/), { pause: 1500 });
await d.say('Después, el motivo concreto.', 800);
await d.click(vis(page.locator('button.chip').filter({ hasText: /^\s*Dolor\s*$/ })), { pause: 1000 });
await d.click(btn(/^\s*Continuar/), { pause: 1500 });
await d.say('Si es un síntoma, indica la intensidad. Así la clínica prioriza automáticamente.', 600);
const range = vis(page.locator('ion-range'));
await d.click(range, { offset: { x: 0.42, y: 0.5 }, pause: 1400 });
await d.click(range, { offset: { x: 0.86, y: 0.5 }, pause: 1600 });
await d.say('A partir de 8 le avisa de que, si es una urgencia, llame al 112 o a la clínica.', 2400);
await d.click(range, { offset: { x: 0.5, y: 0.5 }, pause: 1200 });
await d.click(btn(/^\s*Continuar/), { pause: 1500 });
await d.say('Añade un mensaje si quiere y revisa el resumen antes de enviar.', 400);
await d.type(vis(page.locator('ion-textarea textarea, textarea')), 'Desde ayer noto más molestia al masticar por la noche.', { delay: 45 });
await d.wait(600);
await d.click(btn(/Enviar consulta/), { pause: 2400 });
await d.say('Enviada. La clínica la recibe ya clasificada y con prioridad en su bandeja.', 2200);
await d.tryClick(btn(/Volver al inicio/), { pause: 1600 });

// ------------------------------------------------------------------ 5. diario
await d.say('El «Diario» sirve para el seguimiento: cómo se encuentra cada día.', 600);
await d.click(tab('Diario'), { pause: 2000 });
await d.say('Un mensaje tranquilizador basado en sus indicaciones: qué es normal y qué no.', 2400);
await scroll(380);
await d.say('Si ya registró hoy, puede añadir otro registro en cualquier momento.', 600);
if (await btn(/Añadir|registro|Registrar/).isVisible().catch(() => false)) await d.tryClick(btn(/Añadir|registro|Registrar/), { pause: 1500 });
await d.say('Marca el dolor de 0 a 10, su estado general y los síntomas que nota.', 600);
await d.tryClick(vis(page.locator('ion-range')), { offset: { x: 0.2, y: 0.5 }, pause: 1000 });
await d.tryClick(vis(page.locator('button.face')).locator('xpath=following-sibling::button[2]'), { pause: 900 });
await d.tryClick(vis(page.locator('button.sym-chip')), { pause: 900 });
await d.tryClick(btn(/Guardar|Registrar/), { pause: 2200 });
await d.say('Y ve su evolución en un gráfico. Si registra dolor alto o un síntoma de alarma, la clínica recibe una alerta.', 600);
await scroll(500);
await d.wait(2400);
await scroll(500);
await d.wait(1400);

// ------------------------------------------------------------------ 6. perfil y cierre
await d.say('Desde su perfil consulta sus datos y los de su clínica.', 500);
await d.click(vis(page.locator('[aria-label="Abrir mi perfil"]')), { pause: 2600 });
await d.tryClick(vis(page.locator('ion-back-button')), { pause: 1200 });
await d.click(tab('Inicio'), { pause: 1500 });
await d.say('Portal Doc acompaña al paciente desde la primera consulta hasta el final del tratamiento.', 3800);

await d.finish(`${OUT}/portal-doc-demo-paciente-movil.mp4`, 'PORTAL DOC · DEMO PACIENTE (MÓVIL)');
