# Registro de decisiones

## Decisiones de desarrollo local

- [x] La documentacion local usa SQLite para metadatos y `.data/private-documents` para archivos; no fija el proveedor de produccion.
- [x] El copiado usa `navigator.clipboard` con previsualizacion y el compartir nativo solo cuando el navegador lo soporta.

## Aprobadas

- [x] La sesión actual se limita a Etapa 0; no se implementa la aplicación.
- [x] La carpeta estaba vacía y no había repositorio o documentación previa que preservar.
- [x] El producto debe ser responsive, con posibilidad de PWA, multiempresa y almacenamiento privado.
- [x] El kilometraje pertenece a la unidad y se basa en mediciones efectivas, no en cero ni en el chofer.

## Propuestas

- [ ] Monolito modular TypeScript con backend y PostgreSQL, migraciones y validación tipada.
- [ ] Evaluar Supabase por velocidad/costo inicial; mantener alternativa portable PostgreSQL + object storage + proveedor de identidad.
- [ ] Backend con `company_id` obligatorio, políticas de tenant y autorización server-side.
- [ ] Primera implementación tras aprobación: vertical slice de fundamentos con empresa/usuario/membresía, autenticación, aislamiento y shell responsive.

## Adoptadas para la base visual actual

- [x] El frontend inicial usa React + TypeScript + Vite para iterar la estructura visual en localhost sin introducir backend prematuramente.
- [x] La base visual no utiliza datos ficticios persistentes; muestra estados vacíos y métricas sin datos.
- [x] La referencia visual es propia de este proyecto; no se tomó código, archivos ni decisiones de Fluo.
- [x] La base visual usa iconos SVG propios y no agrega una librería de iconos adicional.
- [x] Se agregó un service worker básico para cachear el shell de la PWA; la estrategia de producción queda pendiente.
- [x] Se usa SQLite nativo de Node únicamente para validar persistencia local durante desarrollo; no es una decisión de base de datos de producción.
- [x] El frontend usa una URL de API configurable (`VITE_API_URL`) y, por defecto, `http://127.0.0.1:3001` durante el desarrollo; no se mezclan endpoints de backend con la UI.
- [x] La identidad local se limita a un usuario administrador creado junto con la primera empresa; no representa autenticación ni autorización de producción.

## Pendientes de aprobación

- [ ] Nombre comercial.
- [ ] Identidad visual, paleta, tipografías y modo oscuro.
- [ ] Stack definitivo, ORM y proveedor de base de datos.
- [ ] Proveedor de almacenamiento, autenticación, hosting y backups.
- [ ] Presupuesto y costos máximos de infraestructura.
- [ ] Roles y permisos definitivos.
- [ ] Alcance de reportes y exportaciones.
- [ ] Notificaciones externas.
- [ ] Integración futura con WhatsApp/OCR/GPS.
- [ ] Estrategia comercial futura.
- [ ] Revisión legal específica de protección de datos en Argentina.

## 17 de diciembre de 2026 · Gestión documental y equipos

- La modalidad local funciona en una PC y una empresa con administrador local. La llave aleatoria se guarda fuera del proyecto, bajo el perfil del usuario. La sesión se mantiene en memoria hasta ocho horas y se identifica mediante cookie HttpOnly y SameSite Strict. La API y el cliente se sirven desde el mismo origen. El acceso local sustituye la identidad automática de desarrollo y no acredita identidad individual.
- Se conserva SQLite para los metadatos. Al actualizar, se respalda la base y se copian los adjuntos originales al directorio privado de Windows. Los nuevos adjuntos quedan fuera del proyecto. Ver [guía](USO_DOCUMENTOS.md). No se almacena información operativa en la caché del service worker.
- Hasta una unidad motriz y una remolcada por chofer. Se conservan los códigos existentes truck, tractor, trailer para semirremolque y other. Se agrega drawbar para acoplado. El cambio de equipo cierra la asignación anterior en la misma transacción.
- Correcciones y renovaciones son registros nuevos con referencia a la versión anterior. Las vistas cuentan la última versión. La lista sugerida de chofer incluye DNI, licencia y ART. Para unidades incluye RTO, seguro y cédula. No constituye una determinación legal.
- Sin paquetes nuevos. La oficina conserva Supabase y su bucket privado. La migración 004 agrega asignación transaccional con control de administrador, historial y controles de documentos. Pendiente de ejecución en un entorno autorizado.

## 18 de diciembre de 2026 · Traslado local

- Las altas documentales pueden quedar pendientes hasta que el administrador confirme las fichas. Las versiones previas se conservan y los adjuntos dudosos se separan. Un documento de viaje histórico no crea asignaciones actuales.
- La copia para Windows se genera fuera del repositorio con una instantánea, adjuntos y control de la revisión cifrados con AES-256-GCM y llave aleatoria de 32 bytes aparte. Se extrae al perfil de Windows en una carpeta temporal, se valida y se renombra. La instalación usa otra llave local y no restaura sobre datos existentes. El paquete de trabajo se compila con VITE_NEXO_TRANSFER=1 y sin cliente de nube activo. No hay sincronización ni cifrado adicional de la base restaurada.

## 20 de diciembre de 2026 · Oficina en línea

- Se aprobó un alojamiento gratuito apto para uso empresarial y Supabase. Se eligió Netlify Free para los archivos estáticos. La cuenta de Vercel disponible es Hobby. No se contrataron planes ni se modificaron otros proyectos.
- La publicación usará solo la salida de `npm run build:office`, con destino de conexión limitado al proyecto de Supabase y acceso de oficina con correo y contraseña. El acceso administrativo requiere una identidad confirmada y una membresía de la empresa. La sesión web se guarda en sessionStorage y la vista vuelve a consultar datos al recuperar foco fuera de un diálogo.
- El copiado inicial preserva los identificadores de fichas, documentos y originales. Comprueba por SHA-256 los bytes, incluido el caso de un mismo adjunto en dos versiones. No hay sincronización bidireccional de las bases locales. La oficina será la fuente compartida después de verificar la migración.

## 20 de diciembre de 2026 · Uso personal

- El usuario aclaró el uso personal, gratuito y de una sola persona. Se eligió su cuenta Vercel Hobby y se descartó el despliegue en Netlify. El alojamiento contiene solo el cliente. La información operativa continúa en la PC hasta verificar el backend y la única membresía administrativa en Supabase.
- La preparación para Vercel crea un directorio temporal aislado con una lista de archivos permitidos. La URL pública sirve el ingreso. La autorización de los datos corresponde a Supabase. Revisar el alojamiento si cambia el uso a comercial.

## 20 de diciembre de 2026 · Catálogo remoto existente

- Se reutilizó la única membresía administradora confirmada. La empresa y los 29 registros originales coinciden con el archivo local. No fue necesario recrear cuentas, tablas iniciales, documentos ni el bucket.
- La migración 005 permite completar el vínculo con una versión anterior en registros del catálogo inicial. Requiere rol administrador, misma empresa, mismo titular y tipo, orden de fechas y ausencia de ciclos. Registra quién hizo la vinculación y cuándo. Se preservan las páginas y el registro original.

## 20 de diciembre de 2026 · Importación de planillas

- Lectura local de .xlsx y .csv con APIs del navegador y sin instalar paquetes. Se verifica el tamaño, el contenido descomprimido y el CRC de las partes leídas. No se ejecutan fórmulas ni se siguen vínculos externos. El libro original queda en el equipo.
- Una fila por ficha. DNI y patente son las claves de comparación para importación. Permitir altas pendientes y completar solo campos vacíos, sin reemplazar la documentación, las asignaciones ni datos en conflicto. Se vuelve a leer el catálogo antes de confirmar. Se utilizan las rutas administrativas actuales y, en oficina, las políticas de la empresa y actualizaciones condicionadas a campos nulos.
- El guardado es incremental y permite reintento. No se transportan archivos de Excel al servidor. El selector de columnas, la hoja y el tipo por defecto se eligen en cada operación.

## 21 de diciembre de 2026 · Listas de choferes y unidades

- Se ordenan las fichas disponibles para la empresa en el navegador con las reglas de español de Argentina y comparación numérica. Choferes usa apellido y nombre. Flota mantiene grupos por tipo y ordena por patente o interno. Se puede seleccionar nombre o marca como alternativa.
- Chasis es la etiqueta de `truck`. Se conservan los códigos de los equipos, las asignaciones y la compatibilidad de importación. Las unidades con tipo Otro siguen visibles en Otros hasta su revisión. No se infieren cambios de tipo.

## 21 de diciembre de 2026 · Identidad y tarjeta del equipo

- Se usa la marca facilitada para el acceso, la navegación y el encabezado centrado de la tarjeta. El navegador genera un PNG con Canvas y lo mantiene en memoria mientras está abierto el diálogo. El contenido se determina por el equipo activo y una lista limitada de campos, sin notas o adjuntos. Los datos fiscales y de domicilio del conductor requieren selección explícita. Destino es transitorio.
- Para conservar compatibilidad con el esquema desplegado se almacenan en address la calle, localidad y provincia y en holder el nombre, CUIT, teléfono y correo del titular, separados por barra vertical con espacios. Las fichas anteriores con un solo valor siguen siendo legibles. Se mantienen los límites de tamaño del servidor. Los contactos del titular corresponden a la unidad informada, sin extenderlos al resto de la flota.
- La oficina es la fuente actual de la carga. Se conservaron las fichas documentadas, completando campos vacíos y corrigiendo la categoría Otro con la planilla. No se dedujeron asignaciones por cercanía de filas.

## 21 de diciembre de 2026 · Dos equipos activos por chofer

- Se reemplaza la regla de un equipo único por hasta dos equipos independientes. Cada uno tiene una unidad motriz y una remolcada compatible opcional. Una unidad no puede aparecer en dos equipos activos. Se conservan las asignaciones e historial previos en la posición 1.
- Las posiciones 1 y 2 identifican equipos independientes, sin prioridad operativa. La migración 006 añade la posición a la clave por empresa y chofer. El administrador opera mediante nexo_assign_slot, con bloqueo del chofer, control de versión, unidad anterior y registro histórico. El cliente antiguo queda impedido de cambiar equipos si existe la posición 2.
- Las dos combinaciones se muestran simultáneamente. La tarjeta y la documentación usan solo la seleccionada. Al cambiar se limpia la selección de adjuntos. En Flota se abren las listas desde cuatro tarjetas o mediante búsqueda.

## 28 de diciembre de 2026 · Services, asignaciones, documentos y Excel

- La migración 007 reemplaza el tope de dos equipos por posiciones enteras positivas. Al agregar, se reutiliza la primera libre. Se conserva la exclusividad de las unidades y se cierra la asignación elegida en el historial.
- Las fichas importadas quedan disponibles al guardar. Las antiguas con estado pending pasan a available. Las archivadas se conservan. El estado describe la ficha y no confirma la disponibilidad para un viaje. Las plantillas mínimas y las completas usan el mismo lector.
- El service se vincula a una sola unidad de la empresa. Los km son aproximados y opcionales, sin incidencia en las mediciones de rendiciones. La fecha efectiva se separa de la creación. La edición verifica la revisión y registra usuario y fecha de la última modificación.
- Las bajas de documentos son lógicas y exclusivas del administrador. Se guarda la referencia anterior con autor y fecha de baja y se reconecta la cadena visible. Las versiones retiradas quedan fuera de las consultas de la aplicación. Se impide descargar los originales usados exclusivamente por versiones retiradas. No se realiza una purga física.

## 28 de diciembre de 2026 · Documentos de empresa, tarjeta y ayuda

- La migración 008 incorpora la empresa activa como titular. El identificador del titular debe coincidir con el de la empresa de la sesión. El selector de empresa de la oficina delimita el espacio de trabajo. El filtro de titular se aplica dentro de ese espacio.
- Cada versión admite una categoría opcional de su empresa. Solo administradores crean y renombran categorías. El cambio de nombre conserva el identificador y comprueba el nombre anterior. Se conservan los tipos y los titulares existentes, sin reclasificaciones automáticas. Las importaciones nuevas reutilizan las categorías por nombre.
- Las alertas cuentan versiones actuales y usan el calendario argentino. El intervalo de búsqueda incluye ambos extremos. El día de hoy se incluye entre los que vencen en los próximos 30 días.
- La práctica usa los componentes de la aplicación con datos sintéticos, sin acceso a originales ni escritura operativa. La única escritura del recorrido guarda paso y estado por cuenta, empresa y recorrido. En una PC con una llave local compartida, el progreso corresponde a ese usuario local.
- La vista previa de la tarjeta conserva su espacio al recalcularse. Solo la imagen correspondiente a la selección actual admite copia, descarga o envío desde los botones.

## 28 de diciembre de 2026 · Equipo y auditoría en la oficina

- El correo institucional selecciona un directorio de empresa. La consulta anónima devuelve alias e identificadores de perfiles habilitados, sin correo personal, permisos ni apellidos. Conocer el correo permite enumerar esos alias. Seleccionar un alias no concede permisos. Cada persona tiene un usuario de Auth con identificador técnico independiente. La cuenta privada queda separada y conserva la administración. No es necesario ingresar la contraseña del buzón.
- La migración 009 amplía las membresías y usa permisos por empresa en RLS y funciones de escritura. Las bajas y recuperaciones de perfiles invalidan sesiones anteriores para esa empresa. Los perfiles nuevos no tienen membresía utilizable hasta que termina el alta. Solo el administrador principal gestiona a otros miembros y la papelera. La cuenta privada no se puede desactivar desde el directorio. Consulta incluye la lectura de documentos y la descarga de originales autorizados.
- La función nexo-activar valida la petición, consume un código de un solo uso con vigencia de 30 minutos y utiliza Auth Admin en el servidor. No se guarda el código en claro en la base. El administrador debe verificar la identidad al entregar el código. Si falla la recuperación después del consumo, volver a generar el código. La recuperación privada por correo depende de la configuración de envío y de URLs de Auth.
- Los disparadores registran actor, fecha, entidad, acción y una selección de cambios. Se omiten números personales, archivos, contraseñas y texto libre de talleres. No se reconstruye autoría histórica. Los avisos son internos y se recalculan con los datos disponibles. El avatar utiliza iniciales y color.
- El acceso individual y la recuperación corresponden a la oficina. Se conserva la llave de la instalación local. Las prácticas tienen datos sintéticos y guardan solo estado y paso. Los formularios en diálogo advierten al cerrar si se detectaron cambios. No se guardan borradores sensibles en el navegador.

## 29 de diciembre de 2026 · Un solo ingreso de oficina

La preferencia actual reemplaza la activación de cada perfil de la decisión 009. Una cuenta institucional con contraseña común recibe el permiso operativo o de consulta. El acceso privado administra la contraseña común, los perfiles, el permiso y la papelera. La cuenta técnica se crea o actualiza al guardar la contraseña común. La aplicación consume internamente una autorización efímera mediante la función existente. Ningún usuario debe copiar un código ni ingresar una segunda contraseña para elegir perfil.

La migración 010 vincula la selección a la sesión firmada de Supabase. El directorio anónimo devuelve solo el identificador técnico del grupo. El nombre elegido conserva su avance y preferencias sin otorgar privilegios. La auditoría distingue cuenta autenticada y perfil declarado. La elección no prueba autoría individual. Cualquier integrante con la clave común puede seleccionar otro perfil, ver sus preferencias y actuar bajo su nombre. Ocultar un perfil no revoca el acceso de alguien que conoce la clave. Cambiar la contraseña común desde la administración privada invalida las sesiones anteriores de la oficina.
