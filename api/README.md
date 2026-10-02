# Portal Doc · API

NestJS 11 · REST bajo `/api` · Swagger en `/docs` · validación con class-validator.

```bash
npm install
npm run start:dev     # http://localhost:3000/api
npm run seed:reset    # borra data/db.json; se regenera con datos de demo al arrancar
```

- `src/domain`: modelos (copia de `shared/models.ts`), lógica del journey y servicios (pacientes, consultas, plantillas, analytics).
- `src/store`: almacén JSON (`data/db.json`) y seed con fechas relativas a hoy. La interfaz está aislada para pasar a Postgres sin tocar los servicios.
- `src/auth`: token HMAC firmado, guard global con roles `patient` / `clinic`.
- `src/portal`: endpoints de la app del paciente (`/me/*`) y meta (`/clinic`, `/professionals`, `/health`).
- `src/clinic`: endpoints de la clínica (pacientes, journeys, consultas, plantillas, analytics, actividad).

Variables: `PORT` (3000), `AUTH_SECRET`, `DB_FILE`, `RESET_DB=1`.
