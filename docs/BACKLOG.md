# Backlog futuro y fuera de alcance inicial

- Integración autorizada con WhatsApp Business para recepción de tickets.
- OCR de tickets y documentación con validación humana y estados de confianza.
- Plantillas de documentación por cliente.
- Portal/experiencia limitada para choferes.
- Notificaciones push y correo programado.
- GPS y seguimiento, solo con requisitos de privacidad y costos claros.
- Acumulación verificable de km de semirremolques.
- Reportes avanzados, costos por km y exportaciones ampliadas.
- Integraciones externas con clientes, mapas, proveedores o contabilidad.
- Planes SaaS, suscripciones y comercialización multiempresa.
- MFA, SSO y controles empresariales avanzados si la operación lo requiere.
- Modo oscuro y personalización visual luego de aprobar la identidad.

Estas ideas no deben implementarse automáticamente. Cada una requiere alcance, dependencias, riesgos, costos y autorización propia.

## Pendientes de documentación y equipos · 17 de diciembre de 2026

- Verificar con navegador y dispositivos físicos los formularios, teclado móvil, PDF, cámara, descarga ZIP y compartir nativo. Evaluar HEIC si se requiere.
- Ensayar restauración de Supabase en entorno de prueba. Probar roles adicionales, cambios de equipo y versiones concurrentes. La carga directa en Storage valida MIME y tamaño, queda pendiente validar firmas en servidor y limpiar subidas sin ficha si falla la escritura.
- Evaluar requisitos de faltantes por tipo de unidad y empresa. La lista actual es orientativa.
- Verificar restauración integral de base y archivos en otra PC, resguardo cifrado, política de backups y acceso individual. La llave local es para una PC de confianza.
- Restablecer caché del shell con actualización de recursos versionados. Mantener privadas las solicitudes de datos y archivos.

## Traslado y carga inicial · 18 de diciembre de 2026

- Probar el selector de archivos, apertura del navegador y persistencia después de una carga real en la PC de trabajo. Acordar una única copia operativa hasta habilitar sincronización y respaldos periódicos.
- Revisar fotos apartadas, tomas redundantes, transcripciones, fechas pendientes y discrepancias de tipo de unidad. Confirmar el personal y los equipos actuales. Las páginas de algunas RTO preexistentes siguen separadas.
- Mantener separadas las seis imágenes pendientes de identificación hasta revisar su titularidad y legibilidad.

## Oficina en línea · 20 de diciembre de 2026

- Comprobar el acceso en Vercel desde otra computadora y revisar si existen cambios posteriores en alguna copia portátil. Definir una política de respaldo del catálogo remoto y sus archivos.

## Importación de planillas · 20 de diciembre de 2026

- Contrastar encabezados y formatos con las primeras planillas reales. Verificar la primera carga administrativa autorizada en oficina y la presentación en pantalla pequeña. Evaluar carga diferida del lector y otros módulos para reducir el tamaño del paquete inicial de JavaScript, que superó la advertencia de 500 kB de Vite.
- Windows conservó la carpeta temporal de pruebas de Excel tras rechazarse su eliminación. El servidor de prueba quedó detenido.

## Listados · 21 de diciembre de 2026

- Probar selección por tipo, apertura de ficha y regreso con filtros en un celular físico con la sesión autorizada. Revisar la unidad con tipo Otro antes de reclasificarla.

## Revisión de carga y tarjeta · 21 de diciembre de 2026

- Revisar los celulares de las filas 44 y 46 del listado de choferes, el teléfono faltante de la fila 52 y la identificación incompleta de la fila 32. Confirmar nombres compuestos en las altas pendientes. La fila 40 de la flota difiere de la categoría documentada y se conservó como acoplado.
- Verificar descarga y envío nativo de PNG en teléfono físico. Evaluar campos separados para titular y domicilio si se requieren consultas por localidad o reutilizar contactos entre unidades.

## Dos equipos · 21 de diciembre de 2026

- En la siguiente apertura del servidor local verificar la actualización automática del esquema SQLite. La migración se probó en una base aislada y el reinicio de la instancia local fue bloqueado por la política automática. Verificar el carrusel en un celular físico.

## 28 de diciembre de 2026 · Services, asignaciones, documentos y Excel

- Verificar en teléfono físico la primera carga de service y la descarga y apertura de plantillas de Excel. Revisar el primer uso real de los botones de baja con la sesión administradora.
- Definir plazos de conservación, recuperación y purga de originales retirados junto con la política de copias de seguridad. La oficina dispone de papelera desde la migración 009. Queda evaluar una recuperación equivalente en la instalación local.
- Los planes preventivos, costos y alertas automáticas por fecha o kilometraje permanecen fuera de este registro básico.

## 28 de diciembre de 2026 · Documentos de empresa, tarjeta y ayuda

- Seguir la [auditoría priorizada](AUDITORIA_UX.md). Validar los avisos de descarte y la recuperación de versiones en un teléfono físico.
- Validar con perfiles de prueba y teléfono físico la selección de fotos, la apertura de documentación empresarial, la continuidad del recorrido entre equipos, el foco y el zoom. Observar al personal administrativo completar las tareas propuestas.
- Medir la carga inicial y las lecturas de la oficina al volver a la pestaña. Evaluar la carga diferida de tareas poco frecuentes y conservar la validación de archivos publicados.

## 28 de diciembre de 2026 · Equipo

- Resolver el uso empresarial del alojamiento antes de habilitar la operación habitual. El plan Hobby de Vercel está limitado al uso personal no comercial. No se autorizaron gastos.
- Validar creación y rotación de la contraseña común por el titular y recuperación del acceso privado. Evaluar limitación de frecuencia del directorio y de activación. Probar reintentos si Auth crea el usuario pero falla el vínculo.
- Revisar los casos del informe privado con sus originales. Definir destino cifrado para el respaldo y plazos de conservación. No incluir adjuntos personales en el control de versiones.
- Evaluar recordatorios programados solo si se definen canal, destinatarios y autorización. Actualmente se muestran avisos en la aplicación. Revisar carga diferida del paquete principal y la experiencia con letra ampliada.
