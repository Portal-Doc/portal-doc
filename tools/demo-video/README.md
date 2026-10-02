# Vídeos demo con subtítulos

Graba recorridos guiados de las dos apps (cursor visible, clics, subtítulos en español quemados en el vídeo + `.srt`).

Requisitos: las tres partes levantadas (`./dev.sh` en la raíz), `ffmpeg` con libass y `npx playwright install chromium`.

```bash
npm install
npm --prefix ../../api run seed:reset   # datos de demo limpios (reinicia la API después)
npm run clinic    # → ../../../portal-doc-videos/portal-doc-demo-clinica-pc.mp4
npm run patient   # → ../../../portal-doc-videos/portal-doc-demo-paciente-movil.mp4
```

- `lib.mjs`: captura por CDP con la marca de tiempo real de cada fotograma (vídeo y subtítulos sincronizados), cursor y efecto de clic, y render con ffmpeg (H.264, 1920×1080, 30 fps).
- `clinic-demo.mjs` / `patient-demo.mjs`: guiones. Cada `d.say()` es un subtítulo.
- `probe.mjs`: lista los botones y campos visibles de cada ruta (ayuda para escribir guiones).
- Variables: `OUT_DIR`, `TMP_DIR`, `CLINIC_URL`, `PATIENT_URL`.

La grabación modifica datos (envía una consulta, responde otra, añade un registro al diario): ejecuta `seed:reset` al terminar.
