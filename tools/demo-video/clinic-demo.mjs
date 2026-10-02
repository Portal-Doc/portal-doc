// Demo guiada · Vista profesional (PC) — http://localhost:4200
import { createDemo } from './lib.mjs';

const OUT = process.env.OUT_DIR ?? '/home/rafa/projects/portal-doc/videos';
const BASE = process.env.CLINIC_URL ?? 'http://localhost:4200';

const d = await createDemo({ name: 'clinica-pc', outDir: OUT, captionStyle: 'bottom' });
const { page } = d;

/** Localiza un input/textarea por su valor actual (los formularios Angular no lo reflejan en atributos) */
async function fieldByValue(prefix, tag = 'input') {
  const idx = await page.locator(tag).evaluateAll((els, p) => els.findIndex((e) => e.value?.startsWith(p)), prefix);
  return page.locator(tag).nth(Math.max(idx, 0));
}
const btn = (t) => page.locator('button').filter({ hasText: t }).filter({ visible: true }).first();
const link = (t) => page.locator('a').filter({ hasText: t }).filter({ visible: true }).first();
const nav = (name) => page.locator('aside a, nav a').filter({ hasText: name }).first();

// ------------------------------------------------------------------ 1. acceso
await page.goto(BASE + '/login');
await page.waitForLoadState('networkidle');
await d.moveTo(900, 500, 1);
await d.say('Portal Doc · Vista para la clínica.\nEl médico y el equipo trabajan desde el ordenador.', 3600);
await d.say('Entramos como la Dra. Elena López, de la Clínica Mediterránea.', 1000);
await d.tryClick(btn(/Acceso\s*demo/), { pause: 600 });
await d.click(btn(/^\s*Entrar/), { pause: 2200 });

// ------------------------------------------------------------------ 2. hoy
await d.say('«Hoy» muestra solo lo que necesita atención: sin curva de aprendizaje.', 1400);
await d.say('Tres indicadores: consultas por responder, pacientes que esperan a la clínica y citas próximas.', 600);
await d.point(page.getByText('Consultas por responder').first(), { pause: 900 });
await d.point(page.getByText('Esperan a la clínica').first(), { pause: 900 });
await d.point(page.getByText('Citas próximas').first(), { pause: 1200 });
await d.say('Debajo, «Requieren atención»: síntomas urgentes y pacientes esperando, cada uno con su acción.', 900);
await d.point(page.getByText('Antonio Navarro Gil').first(), { pause: 900 });
await d.point(link(/^\s*Responder\s*$/), { pause: 1100 });
await d.point(link(/Actualizar estado/), { pause: 1300 });
await d.say('Y a la derecha, las próximas citas de la semana.', 2200);

// ------------------------------------------------------------------ 3. pacientes
await d.say('En «Pacientes», cada paciente con su tratamiento, su etapa, a quién le toca y su próxima cita.', 600);
await d.click(nav('Pacientes'), { pause: 2400 });
await d.say('Un filtro basta para ver a quién está esperando la clínica.', 400);
await d.tryClick(btn(/Le toca a la clínica/), { pause: 2000 });
await d.tryClick(btn(/Requieren atención/), { pause: 1800 });
await d.tryClick(btn(/^\s*Todos/), { pause: 1000 });
await d.say('Abrimos la ficha de María García: implante dental, en la etapa de diagnóstico.', 500);
await d.click(page.getByText('María García Sánchez').first(), { pause: 2200 });

// ------------------------------------------------------------------ 4. ficha
await d.say('Arriba, su tratamiento por etapas. Con «Avanzar etapa» el paciente recibe el nuevo estado al momento.', 700);
await d.point(page.getByText('Diagnóstico').first(), { pause: 1100 });
await d.point(btn(/Avanzar etapa/), { pause: 1700 });
await d.say('«¿Qué ve el paciente?»: solo tres cosas. Qué está pasando, el próximo paso y a quién le toca.', 900);
await d.point(page.getByText('¿Qué ve el paciente?').first(), { pause: 1000 });
await d.say('A la derecha, la vista previa exacta de su móvil. Si cambiamos el próximo paso, se actualiza al instante.', 400);
await d.type(await fieldByValue('Recibirás'), ' Te avisaremos por aquí.', { delay: 60, end: true });
await d.wait(1300);
await d.say('Si le toca al paciente, su app se lo dice claramente.', 400);
await d.tryClick(btn(/^\s*Paciente\s*$/), { pause: 2200 });
await d.tryClick(btn(/^\s*Clínica\s*$/), { pause: 1300 });
await d.say('Con «Publicar» le llegaría al momento. Para la demo, lo dejamos como estaba.', 400);
await d.type(await fieldByValue('Recibirás'), '', { delay: 0 });
await page.keyboard.press('End');
for (let i = 0; i < ' Te avisaremos por aquí.'.length; i++) await page.keyboard.press('Backspace');
await d.wait(1200);

await d.say('Debajo, todo su seguimiento en cuatro pestañas: sus consultas…', 300);
await d.click(btn(/^\s*Consultas\s*$/), { pause: 1700 });
await d.say('…tareas e indicaciones…', 300);
await d.click(btn(/^\s*Tareas e indicaciones/), { pause: 1700 });
await d.say('…el diario de dolor que registra el paciente desde casa…', 300);
await d.click(btn(/^\s*Seguimiento/), { pause: 2200 });
await d.say('…y sus citas y documentos.', 300);
await d.click(btn(/^\s*Citas y documentos/), { pause: 2000 });

// ------------------------------------------------------------------ 5. consultas
await d.say('«Consultas» sustituye a las llamadas y los WhatsApps: llegan ordenadas y las urgentes, arriba.', 600);
await d.click(nav('Consultas'), { pause: 2200 });
await d.click(btn(/Antonio Navarro Gil/), { pause: 1600 });
await d.say('Cada consulta llega con su contexto: motivo, intensidad del síntoma y etapa del tratamiento.', 2200);
await d.say('Se responde con un clic gracias a las respuestas rápidas.', 400);
await d.tryClick(btn(/Venir a revisión/), { pause: 1500 });
await d.tryClick(btn(/^\s*Responder\s*$/), { pause: 2000 });
await d.say('Y la respuesta llega al paciente en su app.', 1600);

// ------------------------------------------------------------------ 6. gestión
await d.say('En «Tratamientos», la clínica define una vez cada recorrido: etapas, duración y lo que verá el paciente.', 600);
await d.click(nav('Tratamientos'), { pause: 2200 });
await d.click(page.locator('a').filter({ hasText: 'Implante dental' }).first(), { pause: 2000 });
await d.scroll(500, { x: 900, y: 600 });
await d.wait(1600);
await d.say('Y «Informes» mide el impacto: llamadas evitadas, tiempo de respuesta y dónde se atascan los pacientes.', 600);
await d.click(nav('Informes'), { pause: 2400 });
await d.scroll(550, { x: 900, y: 600 });
await d.wait(2000);

// ------------------------------------------------------------------ 7. alta y cierre
await d.say('Dar de alta a un paciente lleva segundos: nombre, contacto y tratamiento.', 400);
await d.click(btn(/Nuevo paciente/), { pause: 2600 });
await page.keyboard.press('Escape');
await d.wait(700);
await d.click(nav('Hoy'), { pause: 1200 });
await d.say('Portal Doc: menos incertidumbre para el paciente y menos trabajo administrativo para la clínica.', 3800);

await d.finish(`${OUT}/portal-doc-demo-clinica-pc.mp4`, 'PORTAL DOC · DEMO CLÍNICA (PC)');
