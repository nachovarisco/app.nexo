# Arquitectura propuesta

Nota de desarrollo local: los metadatos documentales actuales se guardan en SQLite y los archivos bajo `.data/private-documents`, fuera del repositorio, con validacion de MIME y limite de tamano. Es una estrategia provisoria; produccion requiere object storage privado, URLs temporales, autorizacion server-side y claves por empresa.

Estado: propuesta para aprobación; no implementada.

## Estado actual de desarrollo

Existe un backend local mínimo en `server/index.ts`, ejecutable con `npm run api`, sobre Node 24 y SQLite nativo. Expone salud, empresas y una identidad/membresía de desarrollo para validar la estructura de persistencia local. No incluye autenticación real, autorización completa, aislamiento multiempresa, migraciones versionadas ni datos de producción; no debe exponerse fuera de localhost.

## Recomendación

Un monolito modular web con TypeScript: Next.js (App Router) para frontend y endpoints/BFF, React, una librería de componentes propia basada en el sistema visual aprobado, validación con Zod y pruebas unitarias/integración/e2e. PostgreSQL como fuente de verdad, migraciones versionadas y ORM tipado (Prisma o Drizzle, pendiente). PWA con service worker solo para caché segura de interfaz; nunca usar almacenamiento local como fuente única.

Para acelerar la primera versión con bajo costo, evaluar Supabase como proveedor integrado de PostgreSQL, autenticación y almacenamiento privado, sujeto a revisión de costos, residencia, backups y lock-in. Alternativa portable: PostgreSQL administrado + proveedor S3-compatible + Auth.js/servicio de identidad. No contratar ni configurar aún.

## Capas y límites

- UI: rutas responsive, formularios cortos, estados de carga/error/vacío, accesibilidad y acciones de compartir.
- Dominio: reglas de asignaciones, viajes, documentos, vencimientos, rendiciones, kilometraje y mantenimiento sin depender de la UI.
- Aplicación: casos de uso y permisos.
- Persistencia: repositorios, transacciones y migraciones.
- Archivos: metadatos en PostgreSQL; binarios privados en object storage con claves por empresa y entidad; URLs temporales.
- Auditoría: actor, empresa, acción, entidad, fecha y cambios relevantes; sin secretos ni documentos en logs.

## Modelo conceptual

`companies` → `memberships` → `users/roles`; `companies` → `drivers`, `units`, `trips`, `documents`, `settlements`, `odometer_readings`, `state_events`, `locations`, `fuel_entries`, `maintenance_records`, `maintenance_plans`, `expenses`, `alerts`, `notifications`, `audit_log`.

Entidades auxiliares: `unit_types`, `body_types`, `assignments`, `document_types`, `document_versions`, `attachments`, `trip_legs`, `maintenance_types`, `customers`. Cada entidad de negocio lleva `company_id`, timestamps y estado/archivado donde corresponda.

El primer vertical slice operativo ya utiliza `drivers.company_id` y la membresía local para resolver el contexto de empresa. Esta protección todavía depende de la identidad de desarrollo y debe reemplazarse por autorización de servidor antes de producción.

Fuentes de verdad: asignaciones son históricas; el viaje guarda una instantánea del equipo efectivo; documento vigente se deriva de versiones; kilometraje se deriva de mediciones válidas ordenadas por fecha efectiva y se puede mantener una proyección sincronizada dentro de transacción; ubicación/estado son eventos históricos con un estado actual derivado; indicadores son cálculos, no entradas manuales.

Restricciones: claves únicas por empresa (patente, DNI si corresponde, número de ticket con reglas de incertidumbre), fechas válidas, no negativos, no solapamiento de asignaciones incompatibles, `company_id` obligatorio y autorización backend/RLS. Rendiciones y km requieren idempotencia y auditoría para correcciones.

## Multiempresa, autenticación y seguridad

Resolver empresa mediante membresía autenticada, nunca desde un parámetro confiado del cliente. Filtrar y autorizar en servidor y, si el proveedor lo permite, reforzar con Row Level Security. Prefijos de almacenamiento por tenant. Sesiones seguras, MFA como opción futura, rate limiting, validación MIME/extensión/tamaño, antivirus o escaneo antes de publicación, headers seguros, CSRF donde aplique y control de acceso mínimo.

Backups automáticos del proveedor y pruebas de restauración deben definirse antes de producción. Variables de entorno y secretos fuera de Git. Revisión específica de privacidad argentina antes de usar datos reales.

## Evolución

Empezar como monolito modular para velocidad y bajo costo. Extraer workers/colas solo cuando alertas, archivos, exportaciones o integraciones lo justifiquen. Preparar eventos internos e idempotencia para futura WhatsApp/OCR, sin implementar esa integración ahora.

## Dependencias principales

Fundamentos y tenant preceden a todos los módulos; choferes/flota preceden a documentos, asignaciones y viajes; viajes preceden a rendiciones; mediciones preceden a indicadores de km, combustible y mantenimiento por km; almacenamiento precede a documentación y comprobantes; alertas consumen documentos, mantenimiento y configuración.
