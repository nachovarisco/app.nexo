# Registro de sesiones

## 2026-12-13 — Archivo documental remoto preparado

Migración de bucket privado y catálogo con permisos por membresía. La pantalla de oficina permite al administrador importar desde localhost y a los miembros descargar desde Storage. La compilación pasó y la salida estática no contiene adjuntos. Sin sesión autenticada de oficina ni de hosting en las pestañas disponibles: todavía no se ejecutaron importación, prueba remota de aislamiento ni publicación. Los originales locales se conservan.

## 2026-12-13 — Acceso de oficina

Pantalla de ingreso Supabase independiente de la API local. Consulta únicamente las membresías del usuario y permite cerrar sesión. Compilación correcta y ruta local HTTP 200. El ingreso con la contraseña del usuario y su empresa efectiva quedan por verificar. Sin migración de documentos ni despliegue.

## 2026-12-13 — Preparación del primer usuario de oficina

Migración SQL local de empresas/membresías con lectura por usuario y sin escritura desde el cliente. No aplicada al proyecto remoto; falta verificar permisos y vincular la identidad correcta antes de migrar documentos.

## 2026-12-13 — Conexión inicial a Supabase

Cliente oficial en el frontend, configuración pública local y comprobación manual desde Configuración. Build correcto y consulta de solo lectura a Auth verificada (HTTP 200). No se migraron datos, sesiones ni adjuntos. Próximo paso: login de oficina y autorización por empresa antes de migrar.

## 2026-12-13 — Uso documental en oficina

Ficha de chofer: vínculo persistente con tractor/camión y consulta de sus documentos sin copiar archivos. La API conserva fechas de inicio/fin y rechaza conflictos. Saludo basado en la sesión; viajes y combustible anunciados como próximos. Pruebas: compilación y API aislada con alta de vínculo, consulta, conflicto 409 y desvinculación. Sin despliegue externo; faltan identidad real y alojamiento privado.

## 2026-12-13 — Vencimientos en fichas

La ficha documental distingue vencido, vence hoy, próximo (30 días), vigente, sin vencimiento y fecha pendiente según el día en Argentina. Build verificado; carga local de RTO y tamaño de adjuntos comprobados por API. Una fila por imagen hasta implementar adjuntos múltiples. Pendiente: prueba visual en dispositivo.

## 2026-12-13 - Documentacion y compartir datos en desarrollo local

- Objetivo: habilitar documentacion de choferes/unidades y copia de informacion operativa.
- Implementado: documentos asociados, tipo, numero, fechas, sin vencimiento, notas, archivo PDF/JPG/PNG/WEBP, limite de 10 MB, listado y apertura; previsualizacion y copia al portapapeles de chofer, unidad y equipo combinado.
- Archivos: `server/index.ts`, `src/App.tsx`, `src/styles.css`, `docs/CHECKLIST.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`.
- Pruebas: `npm run build`; `/api/health`; `/api/documents` sin empresa devuelve `setupRequired: true`; API reiniciada en localhost.
- Limitaciones: falta probar archivos reales, movil y una empresa real; faltan versiones, renovaciones y almacenamiento de produccion.
- Proximo paso: cargar una empresa, chofer y unidad reales y probar el flujo completo.

## 2026-12-03 — Etapa 0

- **Objetivo:** procesar el prompt maestro, inspeccionar el repositorio y dejar documentación permanente.
- **Funcionalidades implementadas:** ninguna; la programación quedó expresamente detenida.
- **Archivos creados:** `AGENTS.md`, `docs/PRODUCT_SPEC.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`, `docs/ROADMAP.md`, `docs/CHECKLIST.md`, `docs/DECISIONS.md`, `docs/SESSION_LOG.md`, `docs/BACKLOG.md`.
- **Inspección:** carpeta sin contenido accesible; no existe Git ni proyecto previo detectable.
- **Pruebas:** no aplican; no se modificó código ejecutable.
- **Problemas/limitaciones:** no se pudo contrastar arquitectura existente ni analizar Fluo por falta de repositorio y referencia proporcionada. `rg` no está instalado; se usó PowerShell equivalente.
- **Decisiones:** se documentó una arquitectura propuesta, no aprobada; no se instalaron dependencias ni se contrataron servicios.
- **Próximo paso:** revisar y aprobar o ajustar stack, proveedor y alcance del vertical slice de Etapa 1.

## 2026-12-03 — Base visual y localhost

- **Objetivo:** iniciar este proyecto nuevo con estructura y estética base, separado de Fluo.
- **Funcionalidades implementadas:** shell responsive, navegación lateral, dashboard vacío, tarjetas de estado, primeros pasos, actividad reciente, acciones rápidas, estados vacíos de módulos y manifest inicial PWA.
- **Archivos principales:** `package.json`, `package-lock.json`, `tsconfig*.json`, `vite.config.ts`, `index.html`, `public/manifest.webmanifest`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/vite-env.d.ts`.
- **Dependencias:** React, React DOM, TypeScript, Vite, plugin React y tipados de React.
- **Pruebas realizadas:** `npm run build` completó correctamente; servidor Vite iniciado en `http://localhost:5173/`; carga visual verificada; navegación a “Choferes” verificada.
- **Problemas detectados:** backend, persistencia, autenticación, tenant, PWA completa, datos reales y módulos operativos siguen pendientes. Los iconos actuales son símbolos tipográficos provisionales.
- **Decisiones tomadas:** usar Vite para la base visual actual; no tocar Fluo ni otras carpetas; no detener procesos externos porque no había Node activo ni conflicto en puertos habituales.
- **Próximo paso:** aprobar/ajustar la dirección visual y definir el backend antes de conectar datos reales.

## 2026-12-03 — Consolidación visual y PWA

- **Objetivo:** continuar la Etapa 1 sobre el proyecto nuevo sin tocar Fluo.
- **Funcionalidades implementadas:** iconografía SVG consistente, registro de service worker, caché básica del shell PWA y reglas de exclusión para dependencias/builds.
- **Archivos modificados:** `src/App.tsx`, `src/main.tsx`, `src/styles.css`, `public/sw.js`, `.gitignore`, `docs/ROADMAP.md`, `docs/CHECKLIST.md`, `docs/DECISIONS.md`.
- **Pruebas realizadas:** `npm run build` completó correctamente; carga de localhost verificada; navegación visual verificada; service worker registrado con scope `http://localhost:5173/`.
- **Problemas pendientes:** manifest sin iconos instalables, sin backend, persistencia, autenticación, tenant ni datos reales.
- **Próximo paso:** definir e implementar el backend mínimo de empresa/usuario/membresía y autenticación, o continuar refinando el sistema visual si se prefiere aprobar la estética primero.

## 2026-12-03 — Backend local de desarrollo

- **Objetivo:** avanzar la base técnica sin contratar servicios ni fijar aún el proveedor de producción.
- **Funcionalidades implementadas:** API local Node/TypeScript, SQLite nativo, tabla inicial `companies`, `GET /api/health`, `GET /api/companies` y `POST /api/companies` con validación mínima.
- **Archivos modificados:** `package.json`, `package-lock.json`, `tsconfig.node.json`, `.gitignore`, `server/index.ts`, `docs/ARCHITECTURE.md`, `docs/CHECKLIST.md`, `docs/DECISIONS.md`.
- **Pruebas realizadas:** `npm install`; `npm run build`; API iniciada en `http://localhost:3001`; health respondió `status=ok`; listado de empresas respondió vacío sin sembrar datos.
- **Limitaciones:** API solo local y sin autenticación/autorización; SQLite y `node:sqlite` son provisionales para desarrollo; aún falta modelo de usuario/membresía, migraciones, tenant y seguridad.
- **Próximo paso:** diseñar e implementar autenticación y empresa/usuario/membresía con una decisión explícita de proveedor antes de usar datos reales.

## 2026-12-03 — Configuración inicial de empresa

- **Objetivo:** conectar el primer flujo persistente entre la interfaz y la API local.
- **Funcionalidades implementadas:** carga inicial de empresa, modal responsive, validación de nombre obligatorio, creación mediante `POST /api/companies`, lectura mediante `GET /api/companies` y reflejo del nombre en el espacio de trabajo.
- **Archivos modificados:** `src/App.tsx`, `src/styles.css`, `vite.config.ts`, `docs/CHECKLIST.md`, `docs/DECISIONS.md`.
- **Pruebas realizadas:** `npm run build`; apertura del modal desde “Configurá tu empresa”; API local verificada; no se guardaron datos ficticios.
- **Limitaciones:** todavía no hay usuario autenticado, membresías, permisos ni aislamiento multiempresa; la empresa se muestra como primera empresa local.
- **Próximo paso:** implementar identidad local de desarrollo y membresía administrador, manteniendo la separación necesaria para luego reemplazar SQLite por el proveedor aprobado.

## 2026-12-03 — Primer flujo frontend/API

- **Objetivo:** avanzar desde el shell visual hacia una configuración inicial utilizable.
- **Funcionalidades implementadas:** lectura de empresas al iniciar, modal de configuración, creación persistente de empresa desde la UI, reflejo del nombre en el workspace y manejo de errores de validación.
- **Archivos modificados:** `src/App.tsx`, `src/styles.css`, `vite.config.ts`, `docs/DECISIONS.md`.
- **Pruebas realizadas:** `npm run build`; API health y listado de empresas; carga del frontend en localhost; apertura del diálogo de configuración; no se persistieron datos de prueba.
- **Problemas detectados:** el proxy de Vite no resultó confiable en esta versión, por lo que el frontend usa `VITE_API_URL` con fallback local y CORS restringido.
- **Próximo paso:** agregar identidad local de desarrollo y membresía administrador sin presentar aún una falsa autenticación de producción.

## 2026-12-03 — Identidad y membresía de desarrollo

- **Objetivo:** preparar la relación empresa–usuario–rol sin afirmar seguridad de producción.
- **Funcionalidades implementadas:** tablas `users` y `memberships`, creación transaccional de administrador local junto con la empresa, endpoint `GET /api/session` y reflejo de “Administrador local” o “Sin sesión” en la UI.
- **Archivos modificados:** `server/index.ts`, `src/App.tsx`, `docs/ARCHITECTURE.md`, `docs/CHECKLIST.md`, `docs/DECISIONS.md`.
- **Pruebas realizadas:** `npm run build`; API reiniciada; `/api/session` devuelve `user: null` sin empresas; frontend muestra “Sin sesión”; no se insertaron datos de prueba.
- **Limitaciones:** no hay login, contraseñas, cookies/sesiones seguras, recuperación, autorización completa ni aislamiento real por tenant.
- **Próximo paso:** decidir proveedor de autenticación y base de datos de producción antes de implementar credenciales reales.

## 2026-12-03 — Vertical slice de choferes

- **Objetivo:** comenzar Etapa 2 con un módulo operativo pequeño y dependiente de empresa.
- **Funcionalidades implementadas:** tabla `drivers`, índice único de DNI por empresa, `GET /api/drivers`, `POST /api/drivers`, listado visual, estado vacío, alta modal, campos mínimos nombre/apellido y campos opcionales DNI/teléfono.
- **Archivos modificados:** `server/index.ts`, `src/App.tsx`, `src/styles.css`, `docs/CHECKLIST.md`, `docs/ARCHITECTURE.md`.
- **Pruebas realizadas:** `npm run build`; API `/api/drivers` devuelve `setupRequired: true` sin empresa; navegación visual a Choferes; el módulo bloquea correctamente el alta hasta configurar empresa.
- **Limitaciones:** no hay edición, archivado, reactivación, perfil, estados configurables ni autenticación de producción.
- **Próximo paso:** configurar una empresa real de desarrollo desde la interfaz y probar alta de chofer sin datos ficticios; luego agregar edición y archivado.

## 2026-12-04 — Gestión local de choferes

- **Objetivo:** continuar el vertical slice de choferes sin crear datos ficticios.
- **Funcionalidades implementadas:** edición persistente, archivado/reactivación, ficha rápida, búsqueda por nombre/DNI/teléfono y filtro por estado en desarrollo local.
- **Archivos modificados:** `server/index.ts`, `src/App.tsx`, `src/styles.css`, `docs/CHECKLIST.md`.
- **Pruebas realizadas:** `npm run build`; `GET /api/drivers` responde `200` con `setupRequired: true`; `POST /api/drivers` sin empresa responde `409`; API reiniciada en `http://localhost:3001`.
- **Limitaciones:** no se creó una empresa ni un chofer de prueba; la API sigue siendo local y sin autenticación de producción, autorización completa ni aislamiento multiempresa real.
- **Próximo paso:** configurar la empresa real desde la interfaz, cargar el primer chofer real y validar el flujo completo de edición/archivado; luego continuar con unidades.

## 2026-12-04 — Base local de flota

- **Objetivo:** continuar con el siguiente módulo sin salir del alcance de desarrollo local.
- **Funcionalidades implementadas:** tabla de unidades, listado vacío dependiente de empresa, alta mínima de camión rígido/tractor/semirremolque/otro con identificador, patente, marca y modelo opcionales.
- **Archivos modificados:** `server/index.ts`, `src/App.tsx`, `src/styles.css`, `docs/CHECKLIST.md`.
- **Pruebas realizadas:** `npm run build`; `GET /api/health`; `GET /api/vehicles` responde `200` con `setupRequired: true`; API reiniciada en localhost.
- **Limitaciones:** aún no hay edición, perfiles técnicos completos, asignaciones, documentación ni aislamiento/autenticación de producción.
- **Próximo paso:** cargar datos reales de empresa, validar choferes y unidades en conjunto, y luego implementar asignaciones con historial.

## 17 de diciembre de 2026 · Documentos de choferes y unidades

- Se unificaron las pantallas de fichas, centro documental y resumen. Se corrigieron la compilación y la navegación. Se incorporaron edición de fichas, equipo de dos unidades, filtros por titular, versiones, múltiples adjuntos, selección, vista previa, ZIP y vencimientos.
- SQLite conserva los registros anteriores. La primera ejecución generó un respaldo previo y copias verificadas de los originales fuera del proyecto. Se inició el servicio local y se compararon las 29 descargas con sus archivos previos. Coincidieron los bytes y los titulares. Se mantuvieron las 11 unidades y los 2 choferes sin inventar asignaciones.
- Pasaron npm run build y npm test. Las pruebas cubren renderizado React de fichas, vigencias, paquete ZIP, sesión, aislamiento, conflictos, cambios de equipo, originales anteriores, renovaciones, rechazo de datos inválidos y reinicio en una base temporal. Lectura adicional de un ZIP de prueba con System.IO.Compression. La API real devolvió 401 después de cerrar sesión y 404 al solicitar la base como archivo estático.
- El navegador automatizado y el control de escritorio no estuvieron disponibles. El renderizado se verificó sin interacción visual. No se aplicó SQL a la oficina, no se subieron documentos ni se efectuó un despliegue externo. Ver próximos pasos en BACKLOG.md.

## 18 de diciembre de 2026 · Carga inicial y traslado

- Se respaldó SQLite y se revisaron 224 imágenes. Se separaron 19 copias idénticas, 25 tomas redundantes y 6 pendientes. Se importaron 174 adjuntos para 93 registros, incluidas versiones anteriores. Una foto sirve a dos documentos del mismo titular. Se conservaron 29 documentos anteriores y se comprobaron los bytes de las 203 descargas privadas. Se reutilizaron seis fichas por patente. Se dejaron pendientes de confirmación las altas nuevas, sin asignaciones inferidas.
- Se preparó fuera del proyecto un paquete local para Windows x64. La restauración aislada recuperó la base y los archivos. Se verificaron las descargas, el rechazo de una llave errónea y de contenido alterado, el reinicio sin reemplazo y la integridad del ZIP. El ensayo simuló la selección del archivo y la apertura del navegador. Pasaron la compilación y las cinco pruebas automáticas.
- Sin despliegue, sincronización ni carga a servicios externos. Falta la prueba interactiva en el destino y la revisión humana de la clasificación y las fechas.

## 20 de diciembre de 2026 · Preparación de la oficina

- Se comprobó el plan de Vercel y el acceso a Auth de Supabase. Consultas sin sesión y sin extraer registros devolvieron denegación para empresas y documentos. La API no tenía disponibles las tablas de flota e historial.
- Se preparó un paquete de siete archivos públicos para Netlify en una carpeta separada. Se verificaron sus hashes. Se generaron fuera del repositorio el SQL de las migraciones 003 y 004, controles de permisos y vinculación del administrador solo por correo confirmado. No se ejecutó SQL remoto.
- Se corrigió la omisión de fichas sin documentos, se agregaron reanudación y verificación de versiones. Ensayo con destino simulado en memoria y lectura de la API local, 55 fichas, 122 versiones, 203 archivos y cero versiones adicionales al repetir. Pasaron seis pruebas automáticas y la compilación para oficina. La ruta local /oficina respondió 200. Sin pruebas de navegador, publicación o transferencia real.
- Pendientes las conexiones a Supabase y Netlify, inspección del destino, pruebas de permisos y alta de la identidad, publicación, importación y acceso desde otra computadora.

## 20 de diciembre de 2026 · Publicación personal

- Compilación con npm run build:personal, seis pruebas aprobadas, inspección previa de seis archivos y publicación estática de gestion-nexo-personal en Vercel Hobby. La URL https://gestion-nexo-personal.vercel.app y /oficina devolvieron 200. HTML, JS, CSS, manifiesto y service worker coincidieron byte a byte con la compilación. Se comprobaron encabezados de protección y 404 para la configuración local, SQLite y la API de la PC.
- Supabase Auth respondió. La API rechazó las lecturas anónimas de empresas y archivo documental. El historial de asignaciones sigue sin estar disponible. Quedan pendientes los permisos administrativos, el inicio de sesión de prueba, la revisión de la cuenta y la migración de los 203 adjuntos privados. Sin transferencia de documentos ni contratación de planes. No se probó la interfaz en un navegador.

## 20 de diciembre de 2026 · Activación de la oficina

- Se confirmó el proyecto de Supabase en la sesión del usuario, una membresía de administrador y la coincidencia de la empresa, de 29 documentos previos y de sus 29 originales por identificador y tamaño. Se aplicaron las migraciones 003 a 005 en una transacción. Pasaron los controles de permisos, lectura de registros y denegación de lectura y escritura cruzada con una segunda empresa temporal. Se revirtieron los datos de prueba antes de confirmar la transacción.
- Se corrigió la importación de vínculos históricos del catálogo antiguo. Pasaron la compilación de oficina y las seis pruebas. El usuario inició sesión en la oficina desde la PC. Se comprobaron por consulta independiente los identificadores de los 13 choferes y 42 unidades en la nube.
- La web publicada muestra el formulario de ingreso y apunta al mismo proyecto verificado. Las siete tablas devolvieron 401 sin sesión. La ruta de acceso público de un original y la de descarga sin sesión devolvieron 400 sin entregar el archivo.

## 20 de diciembre de 2026 · Migración completada

- La oficina informó verificación completa de 55 fichas, 122 versiones y 203 archivos. Se añadieron 93 versiones a las 29 iniciales. Se verificó cada original por SHA-256 tras descargarlo con la sesión de oficina.
- Una consulta de lectura independiente confirmó 13 choferes, 42 unidades, 122 versiones, 203 archivos, 105 documentos actuales y una membresía. Coincidieron los cinco controles independientes respecto a SQLite sobre identificadores de choferes y unidades, registros con titular, versión anterior y fechas, archivos con tamaños y páginas en orden por documento.
- En la pantalla Documentación desde la oficina autenticada se comprobaron 105 registros actuales, 16 vencidos, 7 próximos a 30 días y la lista sugerida con 77 entradas. Se conserva la base local. No se migraron imágenes pendientes ni se infirieron equipos. Queda por probar la entrada desde otro dispositivo.

## 20 de diciembre de 2026 · Excel en Choferes y Flota

- Añadidos dos importadores con plantillas, selección de hoja y títulos, asociación de columnas, estado por fila y confirmación. Los conflictos se excluyen de la carga. Se preservan las fichas anteriores y las altas se marcan pendientes.
- Pasaron las diez pruebas de Node y la compilación. Prueba en Chrome sobre una base local temporal con dos archivos .xlsx comprimidos. Se guardó un chofer, se omitió una copia, se excluyó una fila sin DNI y se crearon un tractor y un semirremolque. Se comprobaron los totales al recargar. Se cerró la sesión y se detuvo el servidor temporal. La revisión automática rechazó borrar la carpeta temporal con los ejemplos sintéticos.
- Se publicó en Vercel únicamente el paquete estático revisado. Se verificaron respuestas HTTPS y coincidencia de los recursos publicados con los compilados. No se guardaron filas de prueba en la oficina real. Falta probar las planillas reales del usuario y el flujo en móvil.

## 21 de diciembre de 2026 · Choferes y flota en listas

- Incorporados los listados por apellido y por tipo de unidad, el orden seleccionable, los filtros con cantidades, las asignaciones, el conteo de documentos actuales y el regreso desde la ficha con filtros. Sin cambios en la base de datos.
- Pasaron las 12 pruebas y la compilación de oficina personal. Se revisó en Chrome la presentación del HTML generado con datos sintéticos y los estilos compilados en marcos de 360 y 800 píxeles. Falta verificar en un celular físico.
- Se publicó el paquete de seis archivos de la oficina personal en Vercel. Se comprobó la igualdad de los recursos servidos con la compilación y la respuesta 404 para rutas de la API local, la base de datos y el archivo de configuración local.

## 21 de diciembre de 2026 · Carga en oficina y tarjeta de equipo

- Se contrastaron contra el catálogo los dos Excel. La planilla de flota carecía de cabecera. Se omitieron dos repeticiones de patente y una de DNI, y una fila de chofer sin DNI ni nombre completo. Se prepararon lotes privados fuera del proyecto y se importaron con la sesión administrativa de la oficina. Altas de 13 choferes y 25 unidades, con 12 fichas de chofer y 2 de flota completadas. Los dos celulares en conflicto se dejaron sin completar, con observación de revisión.
- Se corrigió la unidad de tipo Otro a Chasis y se vinculó el tractor confirmado al conductor sin segunda unidad. Tras recargar, la oficina mostró 26 choferes, 67 unidades (29 semis, 33 tractores, 3 chasis y 2 acoplados) y 105 documentos actuales. La copia SQLite anterior no se modificó.
- Se actualizó la identidad visual y se agregó la tarjeta, la edición de domicilio y titular y la búsqueda de unidad al asignar. Pasaron las 14 pruebas y la compilación. Se publicaron solo los seis recursos permitidos, verificados por HTTPS. En Chrome se verificó la vista del equipo real tras recargar, la exclusión de dirección y segunda unidad y la generación de PNG. Con datos de prueba se revisaron las vistas ancha y angosta, el destino y la copia del PNG al portapapeles. No se envió ninguna tarjeta a terceros.

## 21 de diciembre de 2026 · Flota por tipo y asignaciones simultáneas

- Migración 006 y comprobación dual_teams en la misma transacción en Supabase. Pasaron los controles de permisos, aislamiento, dos equipos, exclusividad, protección de clientes antiguos, desvinculación e historial. Se revirtieron los datos de prueba antes de confirmar. Se conservó la asignación previa. Las peticiones sin sesión a las asignaciones y al procedimiento recibieron 401.
- En Chrome con datos sintéticos se verificaron cuatro tarjetas, cambio de categoría en pantalla angosta, las dos combinaciones simultáneas, cambio de documentos y la imagen del segundo equipo sin patentes del primero. Pasaron 15 pruebas de Node y la compilación. Publicación estática en Vercel.
- La revisión automática bloqueó detener y reiniciar el servidor local anterior. La copia de esta PC indica que debe reiniciarse antes de habilitar la segunda asignación. La oficina en Vercel funciona independientemente.

## 28 de diciembre de 2026 · Services, asignaciones, documentos y Excel

- Implementación en React, SQLite y Supabase. Se habilitó Mantenimiento, la consulta desde Flota, las bajas de documentos, el cambio y cierre de equipos independientes y la importación simplificada de fichas.
- Pasaron 16 pruebas de Node y la compilación personal. Incluyen el cambio de esquema SQLite, cuatro equipos, control de versiones, validaciones, adjuntos, aislamiento y persistencia tras reinicio. En Chrome se revisaron los formularios y la ficha a 360 px con datos sintéticos y se leyeron ambos XLSX simples con el importador. Se ajustaron los botones de descarga para móvil.
- Se ensayó la migración 007 con reversión y luego se aplicó junto con dual_teams.sql y flota.sql. Se revirtieron las altas de prueba. La comprobación posterior de lectura con permisos de la empresa mostró 25 asignaciones activas, 123 versiones y 205 archivos. No hubo bajas de documentos reales. Las consultas anónimas de services y documentos y ambas funciones nuevas devolvieron 401.
- Se publicaron los seis archivos permitidos de la oficina personal en Vercel. Se verificaron por HTTPS los contenidos, las cabeceras y los 404 de la API local y de la configuración. Sin carga operativa con sesión web real ni prueba en un teléfono físico.

## 28 de diciembre de 2026 · Documentos de empresa, tarjeta y ayuda

- Se revisaron los recorridos de uso y se actualizaron la guía y la [auditoría](AUDITORIA_UX.md). Se corrigió la variación de altura de la tarjeta y se agregaron los documentos empresariales, las categorías, los filtros combinables y los accesos directos a alertas y mantenimiento.
- En Chrome con datos de ejemplo a 390 px el desplazamiento del diálogo se mantuvo en 404 px al marcar y desmarcar DNI. A 360 px se completaron 17 pasos, se interrumpió y continuó el recorrido y se retomó la práctica de vencimientos en el segundo paso. Se probó teclado. La persistencia se comprobó por separado en las bases.
- Pasaron las 18 pruebas de Node y la compilación personal. Las pruebas incluyen el esquema anterior, aislamiento, filtros combinados, usuario de lectura, documentos de empresa sin flota, progreso y reinicio de la API local en una base de prueba. Vite avisó que el paquete principal supera 500 kB.
- Con la ampliación autorizada se ensayó la migración 008 con reversión y se aplicó con los controles de supabase/checks/documentos_ayuda.sql. Se revirtieron las altas temporales. Se mantuvieron las 123 versiones originales, sin categorías automáticas ni avances de prueba. Los accesos anónimos a categorías, progreso y la función de categorías devolvieron 401.
- Se revisó la lista de seis archivos estáticos, se publicó en gestion-nexo-personal.vercel.app y se verificaron por HTTPS los contenidos de inicio, oficina, estilos, script, manifiesto y service worker, las cabeceras y las respuestas 404 para la API local y la configuración privada. No se usó una cuenta operativa para probar cargas ni se probó en hardware móvil. La base real de esta PC se actualizará al iniciar la versión nueva del servidor local.

## 28 de diciembre de 2026 · Perfiles, práctica e importación privada

- Revisados esquema, relaciones, políticas y acceso a originales. Se respaldó el catálogo operativo visible y los objetos privados únicos, con verificación de contenido. Se simuló el lote y se excluyeron identidades, vigencias o títulos dudosos. Los resultados y las copias quedaron fuera del repositorio y de la publicación.
- Aplicada 009 en la oficina tras probar con reversión. Función nexo-activar publicada. Se prepararon tres perfiles sin contraseña inicial ni membresía activa, conservando el acceso privado. Se probaron en transacciones revertidas los roles, la auditoría, la restauración, los códigos de un uso, la recuperación, el aislamiento de progreso, empresa y archivos, y el rechazo de la sesión previa.
- Verificadas las 104 operaciones de la carga contra el plan, la conservación del historial y los conteos con responsable en auditoría. No hubo eliminaciones ni cambios a los choferes.
- Pasaron 20 pruebas automáticas y build:personal. Se revisó una pantalla angosta con datos sintéticos. Se publicaron solo seis archivos estáticos y configuración de la salida aislada. Se comparó por HTTPS el contenido servido en ambas rutas y sus recursos. Se comprobó el selector de tres perfiles. Las contraseñas reales y el correo de recuperación quedan sin probar.
- Ver [guía para el equipo](GUIA_OFICINA.md). El proyecto de alojamiento personal requiere revisar la habilitación para uso comercial antes del uso empresarial. No se contrató ningún servicio.

## 29 de diciembre de 2026 · Simplificación del ingreso

- Probado y aplicado el esquema 010. Verificados dos inicios simultáneos en una empresa ficticia con reversión de las pruebas. Se comprobó que el permiso compartido no aumenta al elegir un nombre, que la selección se puede cambiar y que el progreso, las preferencias y la actividad se asocian al perfil.
- Se respetaron las 176 versiones y el acceso privado. La selección diaria prescinde de códigos y contraseñas personales. Se actualizó la guía de uso.
- Pasaron las 20 pruebas y la compilación. Falta que el titular configure la contraseña real desde su sesión privada y compruebe el ingreso habitual.
- Publicación actualizada en Vercel. Se verificaron las dos rutas y los recursos por HTTPS, el formulario público y el rechazo de la consulta anónima de perfiles y gestión de contraseña.
