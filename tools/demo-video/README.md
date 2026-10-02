# Vídeos demo con subtítulos

Graba recorridos guiados de las dos apps (cursor visible, clics, subtítulos quemados en el vídeo + `.srt`). Los vídeos se guardan fuera del repositorio, en `../videos/` (carpeta paraguas `portal-doc/`).

Requisitos: las tres partes levantadas (`./dev.sh` en la raíz), `ffmpeg` con libass y `npx playwright install chromium`.

```bash
npm install
npm --prefix ../../api run seed:reset   # datos de demo limpios (reinicia la API después)
npm run clinic    # → ../../../videos/portal-doc-demo-clinica-pc.mp4
npm run patient   # → ../../../videos/portal-doc-demo-paciente-movil.mp4
```

- `lib.mjs`: captura por CDP con la marca de tiempo real de cada fotograma (vídeo y subtítulos sincronizados), cursor y efecto de clic, y render con ffmpeg (H.264, 1920×1080, 30 fps).
- `clinic-demo.mjs` / `patient-demo.mjs`: guiones. Cada `d.say()` es un subtítulo.
- `probe.mjs`: lista los botones y campos visibles de cada ruta (ayuda para escribir guiones).
- Variables: `OUT_DIR`, `TMP_DIR`, `CLINIC_URL`, `PATIENT_URL`, `CAPTION_LANG`.
- **Otros idiomas de subtítulos**: `CAPTION_LANG=de npm run all` graba la app igual (en español) pero con los rótulos traducidos según `captions/de.json` (clave = frase española del guion, valor = traducción). La salida lleva sufijo: `…-de.mp4` y `subtitulos/…-de.srt`. Si falta una frase en el diccionario se avisa por consola y se deja en español.

La grabación modifica datos (envía una consulta, responde otra, añade un registro al diario): ejecuta `seed:reset` al terminar.
