# Portal Doc

> La capa de experiencia que acompaña al paciente durante todo su tratamiento.

La clínica conoce perfectamente el proceso; el paciente no. Portal Doc le responde en todo momento a
*¿qué está pasando?, ¿cuál es el siguiente paso?, ¿tengo que hacer algo?* — y así reduce llamadas a
recepción, WhatsApps y seguimiento manual en Excel o papel.

| Parte | Para quién | Formato | Stack | Local |
|---|---|---|---|---|
| `patient-app/` | Paciente | Móvil · iOS y Android | Angular 20 + Ionic 8 + Capacitor 7 | http://localhost:8100 |
| `clinic-web/` | Médico / clínica | Escritorio (PC) | Angular 20 | http://localhost:4200 |
| `api/` | — | REST + Swagger | NestJS 11 | http://localhost:3000/api · `/docs` |
| `shared/` | — | Contrato de tipos | TypeScript | — |

## Arrancar en local

```bash
npm run install:all   # instala api, patient-app y clinic-web
./dev.sh              # levanta las tres partes
```

Accesos demo:
- **Paciente** (María García): `maria.garcia@email.com` · código `123456`
- **Clínica** (Dra. Elena López): `elena.lopez@clinicamediterranea.es` · contraseña `demo`

En el PC la app del paciente se muestra dentro de un marco de iPhone; en el móvil, a pantalla completa.

## MVP

**Paciente:** estado «Ahora mismo» y próximo paso · timeline del tratamiento · tareas e instrucciones ·
documentos y citas · consultas estructuradas (categoría → motivo → intensidad → mensaje) · diario de
seguimiento post-tratamiento con evolución del dolor.

**Clínica:** panel con KPIs y «requieren atención» · pacientes con filtros · ficha con stepper del journey,
edición del estado con vista previa en vivo del móvil, tareas, instrucciones, documentos, citas, diario y
consultas · bandeja de consultas priorizada · editor de journeys (plantillas) · analytics de puntos de fricción.

## Datos de demo
Clínica Mediterránea (Valencia), 4 profesionales, 3 journeys (implante dental, artroscopia de rodilla,
ortodoncia invisible), 16 pacientes y ~85 consultas. Las fechas son relativas al día de arranque.
`npm --prefix api run seed:reset` vuelve al estado inicial.

## Contrato
`shared/models.ts` es la fuente de verdad de los tipos; `npm run sync:models` lo copia a las tres apps.
Endpoints en [API.md](API.md).

## Móvil nativo
```bash
cd patient-app
npm run cap:sync        # build + sync android/ios
npx cap open android    # Android Studio
npx cap open ios        # Xcode (en Mac, tras `pod install`)
```
