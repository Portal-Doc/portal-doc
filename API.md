# Portal Doc API — contrato REST

Base URL: `http://localhost:3000/api` · Swagger: `http://localhost:3000/docs`
Tipos: `shared/models.ts`. Autenticación demo: `Authorization: Bearer <token>` (devuelto por login).

## Auth
| Método | Ruta | Body | Respuesta |
|---|---|---|---|
| POST | /auth/patient/login | `{ email, code }` (demo: `maria.garcia@email.com` / `123456`) | AuthSession |
| POST | /auth/clinic/login | `{ email, password }` (demo: `elena.lopez@clinicamediterranea.es` / `demo`) | AuthSession |

## Público / meta
| GET | /clinic | — | Clinic |
| GET | /professionals | — | Professional[] |

## Paciente (token de paciente)
| Método | Ruta | Body | Respuesta |
|---|---|---|---|
| GET | /me | — | Patient |
| GET | /me/journey | — | PatientJourney |
| PATCH | /me/actions/:actionId | `{ done }` | PatientJourney |
| POST | /me/instructions/:id/read | — | PatientJourney |
| GET | /me/inquiries | — | Inquiry[] (más reciente primero) |
| POST | /me/inquiries | CreateInquiryDto | Inquiry |
| POST | /me/inquiries/:id/messages | `{ text }` | Inquiry |
| GET | /me/checkins | — | CheckIn[] (orden cronológico asc) |
| POST | /me/checkins | CreateCheckInDto | CheckIn |

## Clínica (token de profesional)
| Método | Ruta | Body | Respuesta |
|---|---|---|---|
| GET | /patients?q=&actor=&attention=&templateId= | — | PatientSummary[] |
| POST | /patients | CreatePatientDto | PatientSummary |
| GET | /patients/:id | — | Patient |
| GET | /patients/:id/journey | — | PatientJourney |
| GET | /patients/:id/checkins | — | CheckIn[] |
| GET | /patients/:id/inquiries | — | Inquiry[] |
| POST | /journeys/:id/advance | — | PatientJourney |
| POST | /journeys/:id/back | — | PatientJourney |
| PATCH | /journeys/:id/status | UpdateStatusDto | PatientJourney |
| POST | /journeys/:id/instructions | CreateInstructionDto | PatientJourney |
| POST | /journeys/:id/actions | CreateActionDto | PatientJourney |
| PATCH | /journeys/:id/actions/:actionId | `{ done }` | PatientJourney |
| POST | /journeys/:id/appointments | CreateAppointmentDto | PatientJourney |
| GET | /inquiries?status=open\|answered\|closed | — | InquiryWithContext[] |
| POST | /inquiries/:id/reply | ReplyDto | InquiryWithContext |
| PATCH | /inquiries/:id | `{ status?, assignedTo? }` | InquiryWithContext |
| GET | /templates | — | JourneyTemplate[] |
| GET | /templates/:id | — | JourneyTemplate |
| POST | /templates | JourneyTemplate sin id | JourneyTemplate |
| PUT | /templates/:id | JourneyTemplate | JourneyTemplate |
| GET | /analytics/overview | — | AnalyticsOverview |
| GET | /activity?limit=20 | — | ActivityEvent[] |

Errores: `{ statusCode, message }`. 401 sin token válido.
Persistencia: JSON en `api/data/db.json` (se regenera con seed si no existe; `npm run seed:reset`).
