// Demo guiada · Vista profesional (PC) — http://localhost:4200
import { createDemo } from './lib.mjs';

const OUT = process.env.OUT_DIR ?? '/home/rafa/projects/portal-doc-videos';
const BASE = process.env.CLINIC_URL ?? 'http://localhost:4200';

const d = await createDemo({ name: 'clinica-pc', outDir: OUT, captionStyle: 'bottom' });
const { page } = d;

/** Localiza un input/textarea por su valor actual (los formularios Angular no lo reflejan en atributos) */
async function fieldByValue(prefix, tag = 'input') {
  const idx = await page.locator(tag).evaluateAll((els, p) => els.findIndex((e) => e.value?.startsWith(p)), prefix);
  return page.locator(tag).nth(Math.max(idx, 0));
}
const btn = (t) => page.locator('button').filter({ hasText: t }).first();
const nav = (name) => page.locator('aside a, nav a').filter({ hasText: name }).first();

// ------------------------------------------------------------------ 1. acceso
await page.goto(BASE + '/login');
await page.waitForLoadState('networkidle');
await d.moveTo(900, 500, 1);
await d.say('Portal Doc · Vista profesional para la clínica.\nEl médico y el equipo trabajan desde el ordenador.', 3600);
await d.say('Entramos como la Dra. Elena López, implantóloga de la Clínica Mediterránea.', 1200);
await d.tryClick(btn(/Acceso\s+demo/), { pause: 600 });
await d.click(page.getByRole('button', { name: 'Entrar' }), { pause: 2200 });

// ------------------------------------------------------------------ 2. panel
await d.say('El panel resume el día: pacientes activos, consultas abiertas y tiempo medio de respuesta.', 1500);
await d.point(page.getByText('Pacientes activos'), { pause: 700 });
await d.point(page.getByText('Consultas abiertas'), { pause: 700 });
await d.point(page.getByText('Tiempo de respuesta'), { pause: 900 });
await d.say('Y el impacto del portal: llamadas a recepción evitadas y horas administrativas ahorradas.', 1200);
await d.point(page.getByText('Llamadas evitadas'), { pause: 900 });
await d.point(page.getByText('Horas ahorradas'), { pause: 1200 });
await d.say('«Requieren atención» destaca lo urgente: síntomas de intensidad alta o alertas del diario del paciente.', 1200);
await d.point(page.getByText('Antonio Navarro Gil').first(), { pause: 1200 });
await d.point(page.getByText('Carmen Fernández Vidal').first(), { pause: 1400 });
await d.say('A la derecha, las próximas citas, y abajo la actividad en directo de los pacientes.', 1000);
await d.point(page.getByText('Próximas citas'), { pause: 900 });
await d.scroll(520, { x: 900, y: 650 });
await d.wait(1200);
await d.say('El pipeline muestra en qué etapa del tratamiento está cada paciente.', 1000);
await d.scroll(700, { x: 900, y: 650 });
await d.wait(800);
const journeySelect = page.locator('select').first();
if (await journeySelect.count()) {
  await d.say('Podemos cambiar de tratamiento: implante dental, artroscopia de rodilla u ortodoncia invisible.', 800);
  await d.point(journeySelect, { pause: 400 });
  await journeySelect.selectOption({ index: 1 }).catch(() => {});
  await d.wait(1800);
  await journeySelect.selectOption({ index: 0 }).catch(() => {});
  await d.wait(1200);
}

// ------------------------------------------------------------------ 3. pacientes
await d.say('En Pacientes está el listado completo, con su etapa, quién tiene que actuar y la próxima cita.', 600);
await d.click(nav('Pacientes'), { pause: 2200 });
await d.say('Filtramos por quién tiene «la pelota»: la clínica, el paciente o nadie.', 600);
await d.tryClick(btn(/^\s*Clínica\s+\d+/), { pause: 1600 });
await d.tryClick(btn(/^\s*Paciente\s+\d+/), { pause: 1600 });
await d.tryClick(btn(/^\s*Todos\s+\d+/), { pause: 1000 });
await d.say('Los días en etapa se resaltan cuando superan lo habitual: así se detectan los cuellos de botella.', 2400);
await d.say('Abrimos la ficha de María García, en la etapa de diagnóstico de su implante.', 600);
await d.click(page.getByText('María García Sánchez').first(), { pause: 2200 });

// ------------------------------------------------------------------ 4. ficha del paciente
await d.say('Arriba, el journey completo: las etapas hechas, la actual y las siguientes.', 900);
await d.point(page.getByText('Diagnóstico').first(), { pause: 1200 });
await d.point(btn('Avanzar etapa'), { pause: 1500 });
await d.say('Con «Avanzar etapa» el paciente recibe automáticamente el nuevo estado y sus instrucciones.', 2000);
await d.say('Aquí la clínica redacta lo que el paciente verá en su móvil: qué está pasando y qué viene después.', 900);
await d.point(page.getByText('Estado visible para el paciente'), { pause: 900 });
await d.say('A la derecha, la vista previa en directo de la app del paciente.', 1500);
await d.point(page.getByText('Vista del paciente'), { pause: 1200 });
await d.say('Si cambiamos el próximo paso, la vista previa se actualiza al instante.', 400);
await d.type(await fieldByValue('Recibirás'), ' Te avisaremos por aquí.', { delay: 60, end: true });
await d.wait(1200);
await d.say('También indicamos quién tiene que actuar. Si le toca al paciente, su app se lo dice claramente.', 500);
await d.tryClick(btn(/El paciente\s*Tiene tareas/), { pause: 2200 });
await d.tryClick(btn(/La clínica\s*Estamos/), { pause: 1400 });
await d.say('Para la demo descartamos los cambios; con «Publicar» llegarían al paciente al momento.', 400);
await d.tryClick(btn('Descartar'), { pause: 1400 });

await d.say('Debajo tenemos todo el seguimiento: tareas del paciente y de la clínica…', 400);
await d.click(btn(/^\s*Tareas/), { pause: 1600 });
await d.say('…instrucciones enviadas, con su estado de lectura…', 300);
await d.click(btn(/^\s*Instrucciones/), { pause: 1800 });
await d.say('…documentos, como el informe del TAC o los consentimientos…', 300);
await d.click(btn(/^\s*Documentos/), { pause: 1800 });
await d.say('…y las citas programadas.', 300);
await d.click(btn(/^\s*Citas/), { pause: 1800 });
await d.say('En Seguimiento vemos la evolución del dolor y del bienestar que registra el paciente en su diario.', 300);
await d.click(btn(/^\s*Seguimiento/), { pause: 1200 });
await d.scroll(450, { x: 900, y: 650 });
await d.wait(2400);
await d.say('Y en Consultas, el historial de dudas de esta paciente.', 300);
await d.click(page.locator('main button, section button').filter({ hasText: /^\s*Consultas/ }).last(), { pause: 2400 });

// ------------------------------------------------------------------ 5. bandeja de consultas
await d.say('La bandeja de Consultas sustituye a las llamadas y WhatsApps: todo ordenado y priorizado.', 600);
await d.click(nav('Consultas'), { pause: 2000 });
await d.say('Las consultas llegan estructuradas: categoría, motivo e intensidad del síntoma.', 600);
await d.tryClick(btn(/^\s*Urgentes/), { pause: 1400 });
await d.click(btn(/Antonio\s+Navarro\s+Gil/), { pause: 1800 });
await d.say('A la derecha, el hilo con el contexto: tratamiento, etapa y lo que ha registrado el paciente.', 2400);
await d.say('Respondemos con un clic gracias a las respuestas rápidas…', 400);
await d.tryClick(btn('Venir a revisión'), { pause: 1500 });
await d.say('…y la respuesta llega al paciente en su app.', 300);
await d.tryClick(page.locator('button').filter({ hasText: /^\s*Responder\s*$/ }).first(), { pause: 2000 });

// ------------------------------------------------------------------ 6. journeys
await d.say('En Journeys la clínica diseña sus tratamientos como plantillas reutilizables.', 600);
await d.click(nav('Journeys'), { pause: 2000 });
await d.click(page.locator('a').filter({ hasText: 'Implante dental' }).first(), { pause: 2000 });
await d.say('Cada etapa define lo que verá el paciente: descripción, duración orientativa, mensaje e instrucciones.', 1200);
await d.scroll(600, { x: 900, y: 600 });
await d.wait(1500);
await d.scroll(600, { x: 900, y: 600 });
await d.say('Se pueden reordenar, añadir o quitar etapas. Los cambios aplican a los pacientes nuevos.', 2600);

// ------------------------------------------------------------------ 7. analytics
await d.say('Analytics muestra los puntos de fricción del proceso.', 600);
await d.click(nav('Analytics'), { pause: 2200 });
await d.say('Cómo las consultas pasan del teléfono al portal semana a semana…', 2400);
await d.scroll(550, { x: 900, y: 600 });
await d.say('…y en qué etapas se concentran las dudas, con recomendaciones para reducirlas.', 2800);
await d.scroll(600, { x: 900, y: 600 });
await d.say('También la duración real frente a la prevista: aquí se ve dónde se atasca el proceso.', 2600);
await d.scroll(700, { x: 900, y: 600 });
await d.wait(1600);

// ------------------------------------------------------------------ 8. alta de paciente
await d.say('Dar de alta a un paciente lleva segundos: datos básicos, tratamiento y profesional.', 400);
await d.click(btn('Nuevo paciente'), { pause: 2600 });
await page.keyboard.press('Escape');
await d.wait(800);
await d.click(nav('Panel'), { pause: 1200 });
await d.say('Portal Doc: menos incertidumbre para el paciente y menos trabajo administrativo para la clínica.', 3800);

await d.finish(`${OUT}/portal-doc-demo-clinica-pc.mp4`, 'PORTAL DOC · DEMO CLÍNICA (PC)');
