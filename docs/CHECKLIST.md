# Checklist de desarrollo

## Etapa 0

- [x] Analizar requerimientos completos.
- [x] Inspeccionar repositorio existente.
- [x] Crear instrucciones permanentes.
- [x] Crear especificación funcional.
- [x] Proponer arquitectura y modelo conceptual.
- [x] Proponer sistema de diseño preliminar.
- [x] Crear hoja de ruta.
- [x] Crear registro de decisiones, sesiones y backlog.
- [x] Identificar costos, dependencias y decisiones pendientes.
- [ ] Obtener aprobación del usuario para implementar.

## Etapa 1 — fundamentos

- [ ] Aprobar tecnologías/proveedores de backend y servicios.
- [x] Configurar proyecto frontend y carpetas base.
- [x] Crear backend local de desarrollo con endpoint de salud y persistencia inicial de empresas.
- [x] Conectar configuración inicial de empresa entre frontend y API local.
- [x] Crear identidad y membresía de desarrollo local (sin autenticación de producción).
- [ ] Configurar PostgreSQL, migraciones y backups.
- [ ] Configurar autenticación y sesión segura.
  - Pantalla /oficina con correo, contraseña, consulta de membresías y cierre de sesión. Falta verificar el ingreso con cuenta autorizada y aislamiento entre empresas.
  - Cliente Supabase configurado y servicio Auth accesible. Login de usuarios y protección de datos aún pendientes.
- [ ] Implementar empresa, membresía y aislamiento backend/RLS.
  - Migración inicial de empresas y membresías preparada; pendiente aplicar y verificar en Supabase. Crear una cuenta no otorga membresía automáticamente.
- [ ] Configurar variables de entorno y manejo de secretos.
- [x] Implementar shell, navegación y componentes visuales base.
- [ ] Implementar PWA completa con service worker y estrategia de caché segura. (El service worker retira la caché anterior para evitar servir una versión obsoleta. Pendientes iconos y caché de recursos versionados.)
- [x] Implementar responsive y estados vacíos visuales.
- [ ] Implementar estados de carga y manejo de errores de datos.
- [ ] Verificar seguridad inicial y pruebas de tenant.

## Etapa 2 — choferes y flota

- [x] Listas adaptables por apellido o nombre y por patente o marca, con grupos por tipo, filtros y acceso a fichas. Publicadas en la oficina personal.

- [x] Listado y alta básica de choferes en desarrollo local.
- [x] Edición, archivado/reactivación, ficha rápida y filtros de choferes en desarrollo local.
- [ ] Listado/alta/edición/perfil de chofer en producción.
- [ ] Archivar/reactivar chofer y prevenir duplicados.
- [x] Importación de choferes y flota desde .xlsx y .csv con plantillas, vista previa, detección de coincidencias y prueba de persistencia en base aislada.
- [x] Mostrar y descargar el formato mínimo de Excel para choferes y flota, con detección automática y altas sin confirmación posterior.
- [x] Verificar las planillas reales y la primera importación autorizada en Supabase con lotes revisados y sin duplicados.
- [x] Tarjeta con logo, datos seleccionables, destino temporal, copia como imagen o texto y descarga PNG. Verificados generación y portapapeles en Chrome de escritorio.
- [ ] Verificar compartir archivo en dispositivos móviles físicos.
- [ ] Estados de chofer configurables.
- [ ] Listado/alta/edición/perfil de unidad.
- [x] Listado y alta mínima de unidades en desarrollo local.
- [ ] Tipos, carrocerías personalizadas y datos técnicos opcionales.
- [ ] Semirremolque independiente sin odómetro obligatorio.
- [ ] Asignaciones, reemplazos, fechas e historial.
  - [x] Asignación de múltiples camiones por chofer, sin tope de dos, con control de exclusividad y baja independiente desde ambas fichas. Se probaron cuatro equipos en local y Supabase.
  - [x] Cuatro accesos en Flota, categorías deslizables, selección de equipo para documentos y tarjeta. Verificación visual con datos sintéticos.
- [ ] Detectar conflictos simultáneos.
- [ ] Búsqueda y filtros.

## Etapa 3 — documentos y compartir

- [ ] Almacenamiento privado por empresa.
  - Preparados bucket privado, políticas por membresía, importación de adjuntos con comprobación SHA-256 y descarga desde oficina. Pendiente aplicar SQL y verificar con usuarios reales y sin sesión.
- [ ] Documentos de chofer y vehículo.
  - [x] Baja lógica por administrador de una versión o de toda la cadena. Verificados el historial, el acceso a adjuntos compartidos y el rechazo sin sesión.
- [ ] Versiones, renovaciones, múltiples imágenes y PDF.
- [ ] Cámara, galería, visualización, descarga y URLs temporales.
- [ ] Estados de vencimiento/faltante y validación de archivos.
  - Vigencias probadas por fecha argentina, lista orientativa de faltantes y filtro sin adjunto. Falta validación visual en dispositivos.
- [ ] Compartir datos: selección, previsualización y portapapeles.
- [ ] Compartir documentación: selección, advertencia y alternativas.
- [ ] Verificar capacidades reales en iPhone/Android.
- [ ] [Futuro] Plantillas por cliente.

## Etapa 4 — viajes y operación

- [ ] Crear viaje y recuperar asignaciones.
- [ ] Origen/destino, tramos y cliente opcional.
- [ ] Estados programado/en viaje/finalizado/cancelado.
- [ ] Ubicación manual e historial de estados.
- [ ] Finalizar sin exigir km ni cerrar rendición.
- [ ] Historial, filtros y preservación del equipo efectivo.

## Etapa 5 — rendiciones y km

- [ ] Crear/editar rendición parcial.
- [ ] Adjuntar planillas, remitos, tickets y comprobantes.
- [ ] Primera medición sin usar cero.
- [ ] Mediciones posteriores y diferencias.
- [ ] Reglas de no negativos y menor que anterior.
- [ ] Corrección auditable y odómetro reemplazado.
- [ ] Rendiciones fuera de orden.
- [ ] Diferenciar km confirmados, atribuibles y pendientes.
- [ ] Prevenir duplicación y recalcular derivados.
- [ ] Historial de mediciones y último km registrado.

## Etapa 6 — dashboard y alertas

- [ ] Indicadores reales navegables.
- [ ] Viajes activos, rendiciones pendientes y actividad.
- [ ] Documentos/mantenimientos próximos y vencidos.
- [ ] Umbrales configurables y centro de notificaciones.
- [ ] Evitar alertas duplicadas.
- [ ] [Futuro] Push/correo programado.

## Etapa 7 — mantenimiento

- [x] Registro y edición de services por unidad con fecha efectiva, km estimados opcionales, trabajos realizados y pendientes. Historial con filtro por unidad y pendientes.

- [ ] Categorías y registros con fecha efectiva.
- [ ] Km opcional, taller, costo, repuestos y comprobantes.
- [ ] Historial y filtros.
- [ ] Plan por km, fecha y ambos.
- [ ] Próximo mantenimiento, restantes y criterio primero.
- [ ] Integración con nuevas mediciones.
- [ ] Semirremolques por fecha/manual.

## Etapa 8 — combustible y gastos

- [ ] Registro manual de tickets y fotos.
- [ ] Litros, km/importe/precio opcionales.
- [ ] Diferenciar cargado/consumido.
- [ ] Indicadores sin falsa precisión ni división por cero.
- [ ] Gastos asociados y prevención de duplicados.
- [ ] [Futuro] WhatsApp Business/OCR con validación humana.

## Etapa 9 — reportes y calidad

- [ ] Reportes por unidad, chofer y período.
- [ ] Exportaciones CSV/Excel/PDF.
- [ ] Optimización y revisión UX con flota real.
- [ ] Pruebas de seguridad, privacidad y regresión.
- [ ] Backups, restauración y recuperación.

## Etapa 10 — futuro

- [ ] OCR documental.
- [ ] Plantillas de cliente.
- [ ] GPS.
- [ ] Portal limitado de chofer.
- [ ] Notificaciones externas.
- [ ] Automatización WhatsApp autorizada.
- [ ] Comercialización multiempresa.

## Estado local de documentacion y compartir

- [x] Registro local de documentos asociados a chofer/unidad con tipo, numero, fechas y notas.
- [x] Adjuntar y abrir localmente PDF/JPG/PNG/WEBP con limite de 10 MB.
- [x] Copiar datos basicos de chofer, unidad y equipo combinado en desarrollo local.
- [x] Persistencia y consulta local de versiones, renovaciones y varios archivos, con prueba de reinicio.
- [x] Validación local de fechas, orden cronológico, límite de tamaño, extensión y firma de archivos.
- [x] Verificación local de bloqueo de descargas sin sesión y separación por empresa y ficha.
- [x] Pruebas locales de combinaciones, conflictos, edición de modelo e historial de equipo.
- [x] Carga local revisada con respaldo, trazabilidad por archivo, control de coincidencias y verificación de descargas.
- [x] Restauración aislada de una copia cifrada con protección contra reemplazo y pruebas de integridad.
- [ ] Abrir el paquete de traslado en la PC de destino y verificar el flujo interactivo completo.
- [ ] Validación interactiva en escritorio y móvil de cámara, selección, zoom, PDF y compartir.
- [x] Ensayo en memoria de importación reanudable con fichas sin adjuntos, versiones, errores de integridad y originales compartidos.
- [x] Compilación y comprobación del contenido del paquete estático para Netlify.
- [x] Aplicar las migraciones 003, 004 y 005 y comprobar el acceso del administrador, el rechazo anónimo y el aislamiento con una segunda empresa de prueba.
- [ ] Probar en oficina todo el ciclo de asignación, desvinculación y renovaciones simultáneas.
- [x] Publicar el cliente personal en Vercel Hobby y verificar su contenido y encabezados por HTTPS.
- [x] Confirmar una sola membresía administradora y verificar la pantalla de acceso en Vercel.
- [x] Completar la importación y contrastar con el origen las fichas, versiones, fechas, archivos, vínculos y orden de páginas.
- [ ] Verificar el ingreso a Vercel con la cuenta autorizada desde otra computadora.
- Guía para operar y respaldar la instalación en [Uso de documentación](USO_DOCUMENTOS.md).

## Revisión de uso del 28 de diciembre de 2026

- [x] Verificar en Chrome que la tarjeta conserve la posición al seleccionar y desmarcar campos a 390 px.
- [x] Agregar titular empresa y categorías por empresa. Verificar documentos previos, edición de categorías, permisos y filtros combinados.
- [x] Probar el recorrido de bienvenida, la pausa y la reanudación de una práctica corta con datos de ejemplo. Comprobar persistencia e independencia del avance en las bases.
- [x] Ejecutar la migración 008 y sus controles de aislamiento, publicar la oficina y comparar los archivos por HTTPS.
- [x] Registrar hallazgos, impacto y dificultad en la [auditoría de uso](AUDITORIA_UX.md).
- [ ] Comprobar en teléfono físico, con una cuenta de prueba, la reanudación desde otro dispositivo y la apertura de adjuntos de empresa.

## 28 de diciembre de 2026 · Equipo

- [x] Ensayar 009 y comprobar permisos, empresa, progreso, desactivación, auditoría y recuperación de documentos en Supabase.
- [x] Respaldar originales privados, simular la carga y comparar cada resultado con el plan y los datos previos.
- [x] Probar navegación de ayuda con datos sintéticos y el selector institucional publicado. Verificar compilación y publicación aislada.
- [x] Probar la migración 010 con perfiles elegibles después del ingreso común, permisos limitados, sesiones simultáneas e historial de perfil declarado.
- [ ] Validar el primer ingreso compartido después de que el titular cree la contraseña de la oficina desde Usuarios.
- [ ] Revisar servicio de correo de recuperación y alojamiento habilitado para uso comercial.

## Criterio de completitud

Cada casilla solo se marca cuando la funcionalidad está implementada, persistida, validada, autorizada, probada, documentada, segura y sin regresiones. Código generado por sí solo no alcanza.
