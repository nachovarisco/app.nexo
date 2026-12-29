# Documentación y equipos en esta PC

Para el acceso institucional, consultá la [guía de la oficina](GUIA_OFICINA.md). Los pasos siguientes corresponden a la instalación local.

## Ingresar

1. Abrí [Gestión Nexo](http://127.0.0.1:3001/). Si no responde, hacé doble clic en **Iniciar Nexo.cmd** en la carpeta del proyecto. Dejá esa ventana abierta y volvé al enlace. También se puede ejecutar `npm start` desde la carpeta del proyecto.
2. Elegí **Copiar ruta del archivo** y después **Seleccionar archivo**. Pegá la ruta en el campo de nombre del archivo, elegí **Abrir** y luego **Ingresar**. La ruta es `%LOCALAPPDATA%\GestionNexo\acceso.txt`.
3. La llave da acceso de administrador en esta PC. No la envíes ni la adjuntes a una ficha. Cerrá sesión al terminar. La sesión dura hasta ocho horas y caduca al reiniciar el servidor.

## Practicar sin tocar datos de trabajo

En **Resumen**, elegí **Empezar recorrido**. También podés entrar en **Ayuda** desde la barra superior. Seguí la indicación y usá el control resaltado para avanzar. La práctica muestra datos de ejemplo y solo guarda el avance. En la oficina, cada usuario tiene su propio progreso para cada empresa. Si comparten la misma cuenta, comparten ese avance.

**Atrás** vuelve al paso anterior. **Pausar** o Escape interrumpe la práctica. Para continuar, abrí **Ayuda** y elegí **Retomar**. **Reiniciar** vuelve al primer paso. Si elegís **Omitir**, el recorrido sigue disponible en **Ayuda**. También hay prácticas cortas de choferes y equipos, búsqueda de camiones, vencimientos y services.

## Buscar una ficha

En **Choferes** la lista se ordena por apellido. Para buscar por nombre, cambiá el orden a **Nombre A–Z** o escribí en el buscador.

Al entrar en **Flota** elegí una de las cuatro tarjetas de **Tractores**, **Semis**, **Chasis** o **Acoplados**. En pantallas angostas deslizá las tarjetas o usá las flechas. Cada cantidad responde a los filtros. Con **Ver todas las unidades** se abren los grupos juntos. Las unidades de tipo Otro se encuentran en el enlace **Otros**. También podés buscar directamente desde la vista inicial. Cada grupo se ordena por patente o, si la unidad todavía no tiene patente, por interno. También podés elegir **Marca A–Z**.

Tocá una fila para abrir la ficha y consultar sus documentos. Al volver al listado de esa sección se conservan los filtros y el orden.

## Armar un equipo

1. En **Flota** buscá la unidad por patente o interno antes de cargarla. Los filtros **Sin modelo**, **Sin año** y **Sin asignación** ayudan a localizar fichas pendientes. Cada unidad tiene su propia ficha y sus propios documentos. Si figura como **Otro**, verificá el tipo antes de modificarlo en **Editar ficha**.
2. En **Choferes** abrí el chofer y elegí **+ Asignar camión**. Se puede asociar un chasis (camión rígido) solo o con acoplado, o un tractor solo o con semirremolque.
3. Elegí **Guardar equipo**. Si el chofer usa más camiones, repetí **+ Asignar otro camión** por cada uno. Una unidad motriz o remolcada solo puede estar en un equipo a la vez.
4. La lista muestra las patentes de todos sus equipos. Desde la ficha, seleccioná el equipo por patente antes de consultar documentos, abrir la tarjeta o cambiar unidades. **Cambiar equipo** actúa solo sobre el seleccionado. Para liberar solo el remolque, elegí **Sin segunda unidad** y guardá. Para liberar el equipo completo usá **Quitar asignación** desde el chofer o la unidad y revisá las patentes antes de aceptar. Las asignaciones anteriores figuran en el historial. El cambio conserva la documentación de cada ficha.
5. **Compartir datos** permite elegir campos y ver el texto antes de copiarlo. Domicilio y contacto de emergencia se excluyen al principio.

## Compartir una tarjeta

1. Abrí una ficha desde **Choferes** o **Flota** y elegí **Ver tarjeta**. Aparecen las personas y unidades del equipo seleccionado. Si todavía no hay asignación, se usa solo la ficha abierta.
2. Ingresá un destino si corresponde. Solo dura mientras está abierta la tarjeta. Desplegá los grupos para elegir qué campos incluir. El DNI, el CUIT/CUIL y los datos de domicilio del conductor empiezan ocultos.
3. Revisá la vista previa. **Copiar imagen** permite pegarla en un chat. Si el navegador impide la copia, usá **Descargar PNG**. **Compartir imagen** aparece si el equipo admite enviar archivos desde el navegador. **Copiar texto** usa los mismos datos que la imagen.
4. Revisá quién va a recibir la información. La descarga y el portapapeles quedan fuera del acceso protegido de Nexo. La tarjeta no contiene documentos adjuntos ni observaciones internas.

En **Editar ficha** podés completar localidad y provincia junto al domicilio, o los datos de contacto del titular junto a su nombre. En **Asignar camión**, buscá por patente, elegí la unidad motriz, verificá si corresponde una segunda unidad y guardá.

## Registrar un service

En **Mantenimiento** elegí **+ Registrar service** y buscá la unidad. Desde la ficha de **Flota** la unidad ya queda elegida. Indicá la fecha en que se hizo el trabajo. Si conocés los kilómetros aproximados, escribilos sin puntos ni comas. Si los desconocés, dejá el campo vacío.

Anotá qué se hizo, qué quedó pendiente o ambas cosas. Guardá el service. En el historial, usá **Solo con trabajos pendientes** para revisar lo que falta. Con **Editar service** podés corregir el registro. Si el trabajo se hizo en otra fecha, conviene registrarlo como otro service y actualizar la anotación pendiente. Los kilómetros aproximados se muestran solo en el historial de mantenimiento.

## Documentos

### Registrar una ART o una cláusula de la empresa

1. Si tu cuenta tiene acceso a varias empresas, elegí primero aquella en la que vas a trabajar. En **Documentación**, abrí **Corresponde a** y elegí **Empresa**. Así podés cargar documentación aunque no haya choferes ni unidades.
2. Como administrador, tocá **+ Agregar documento** y elegí el tipo. Para un documento distinto, elegí **Otro** y escribí su nombre.
3. La categoría es opcional. Podés elegir una o usar **Crear o editar categorías**. Por ejemplo, podés agrupar ART y póliza bajo la categoría «Seguros». La categoría nueva queda seleccionada. Completá las fechas y los archivos disponibles y elegí **Guardar documento**.
4. Para clasificar una versión ya cargada, usá **Detalles y archivos → Editar**. Para cambiar el nombre de una categoría, usá **Documentación → Categorías → Editar nombre**. El nuevo nombre aparece en todos los documentos que usan esa categoría.

### Encontrar un vencimiento

En **Corresponde a**, elegí **Choferes** o **Vehículos** para limitar el listado de titulares. Combiná la búsqueda por texto, el titular y la vigencia con **Tipo, categoría y fecha de vencimiento**. Ambas fechas del intervalo se incluyen. Los documentos sin fecha de vencimiento quedan fuera de ese intervalo.

Tocá **Vencidos**, **Vencen en 30 días** o **Vigentes** para consultar ese grupo. El segundo incluye los que vencen hoy. La campana abre las alertas. **Limpiar filtros** vuelve al listado del contexto actual. Para ubicar los documentos antiguos que todavía no clasificaste, usá **Sin categoría**.

### Archivos y versiones

- Desde una ficha elegí el titular o **Equipo completo**. En el menú **Documentación** también podés revisar toda la empresa.
- Elegí **Agregar documento**. Para DNI podés seleccionar frente y dorso juntos o agregar uno después del otro. PDF, JPG, PNG y WEBP hasta 10 MB por archivo, 12 adjuntos y 30 MB por versión.
- En **Detalles y archivos**, **Editar** corrige datos y mantiene los adjuntos que elijas. **Renovar** crea una versión nueva. Adjuntá los nuevos originales o indicá que quedan pendientes. **Versiones anteriores** conserva los archivos previos.
- Como administrador, elegí **Eliminar documento** en la ficha o en **Documentación**. Revisá el titular y la fecha antes de aceptar. Si hay más versiones, la anterior volverá a aparecer con su vencimiento, salvo que marques la opción de eliminar todas. Para quitar una versión vieja sin afectar la actual, abrí **Versiones anteriores** y elegí **Eliminar esta versión**. Las bajas retiran los registros de la aplicación y mantienen los originales privados para auditoría.
- La fecha pendiente y el documento sin vencimiento son estados diferentes. La lista de faltantes es una sugerencia operativa. Las alertas de hasta 30 días usan fecha argentina y aparecen dentro de la aplicación.
- Para enviar un conjunto, marcá los documentos visibles, elegí **Compartir o descargar** y revisá titulares y vencimientos antes de preparar los originales. Cambiar filtros limpia la selección. El límite de la selección es 100 MB. El ZIP queda en Descargas. Compartir directamente depende del navegador.
- Las descargas son copias sin protección de la sesión. Controlá el acceso a la carpeta de destino.

## Resguardo

La base activa es `.data/gestion-nexo.sqlite` dentro del proyecto. Los adjuntos activos están en `%LOCALAPPDATA%\GestionNexo\documentos`. Para respaldar la operación, con la aplicación y el servidor cerrados copiá ambos a un lugar privado y protegido. Conservá juntos la base y los archivos de la misma fecha. No incluyas la llave de acceso en paquetes para compartir. No publiques la carpeta del proyecto.

El respaldo previo a la primera migración está en `%LOCALAPPDATA%\GestionNexo\respaldo-previo-*.sqlite`. Los originales anteriores permanecen en `.data/private-documents`. Ese respaldo no contiene cambios posteriores. El servidor local solo escucha en esta PC. Quienes tengan acceso al perfil de Windows pueden leer los archivos del disco.

## Oficina

La sesión de oficina y la local son independientes. La versión de oficina requiere las migraciones en orden hasta `supabase/migrations/202612280008_documentos_ayuda.sql`, una cuenta con membresía y pruebas de permisos. No se sincronizan automáticamente los datos locales. La importación manual desde Configuración requiere ambas sesiones, la misma empresa y un administrador. Conserva identificadores y copia documentos y fichas faltantes. Si hay coincidencias de DNI o patente con identificadores distintos, revisalas antes de importar. Las asignaciones y los services no se copian.

## Copia de trabajo para Windows x64

Extraé el ZIP completo en una PC autorizada y ejecutá **Abrir Nexo.cmd**. La primera vez elegí la llave de traslado que recibiste por separado. Dejá abierta la ventana. En http://127.0.0.1:3002/ pulsá **Copiar ruta del archivo**, seleccioná el campo de archivo y pegá esa ruta en **Nombre de archivo**. La llave para entrar desde el navegador queda en `%LOCALAPPDATA%\GestionNexoTrabajo\acceso.txt`.

Usá **Editar ficha** para corregir los datos importados. En **Documentación**, desplegá **Sin registrar en la lista sugerida** para ver los faltantes y usá **Cargar**. Revisá los filtros de fecha y la carpeta `%LOCALAPPDATA%\GestionNexoTrabajo\revision`. Contiene el control del ZIP y los pendientes.

Al volver a abrir, el programa usa la base de esa cuenta de Windows. Las computadoras son independientes. Elegí una para seguir cargando. Al cerrar el servidor, respaldá las carpetas `.data` y `documentos` de `%LOCALAPPDATA%\GestionNexoTrabajo` juntas en un medio cifrado. El ZIP de traslado queda con la información inicial. Protegé el perfil y el disco de Windows, donde se restauran los documentos sin cifrado adicional.

## Publicación de la oficina

1. Revisar en el proyecto autorizado las tablas, políticas y el bucket privado. Verificar el respaldo y aplicar únicamente las migraciones faltantes en orden. Ejecutar `supabase/checks/office.sql` para validar permisos básicos. Comprobar además el aislamiento entre empresas con cuentas de prueba. La cuenta administradora debe estar confirmada y asociada al mismo UUID de empresa que la base local.
2. Para actualizar la web personal en Vercel, ejecutar `npm run build:personal` con la URL y clave pública en .env.local. Desde la carpeta temporal indicada, revisar `vercel deploy --project gestion-nexo-personal --prod --dry --yes` y publicar con el mismo comando sin `--dry`. Nunca publicar la carpeta del proyecto, el ZIP de trabajo ni SQL privado.
3. Abrir en el mismo navegador el acceso local y luego `http://127.0.0.1:3001/oficina`. En la sesión administradora de la oficina, ir a Configuración e importar. Mantener la pestaña abierta. Si se interrumpe la transferencia, se puede reanudar. Si una ficha ya tiene datos distintos, resolver la diferencia antes de continuar.
4. Verificar el resultado en https://gestion-nexo-personal.vercel.app desde otra computadora. Actualizar para consultar cambios. Las nuevas cargas compartidas se hacen en la oficina. Una copia local o portátil se mantiene independiente. Cerrar sesión al terminar.

## Después de la migración

Para continuar las cargas, ingresá en [Gestión Nexo](https://gestion-nexo-personal.vercel.app/) con el correo y la contraseña de Nexo. En **Documentación**, abrí **Sin registrar en la lista sugerida** y elegí **Cargar** junto a la ficha que corresponda. Si ya hay una versión y querés actualizar su vigencia, usá **Renovar**. El listado muestra la última versión y las anteriores se consultan desde los detalles. La lista sugerida es orientativa.

La oficina en línea es la referencia para las cargas nuevas. Las copias de la PC y del ZIP de trabajo conservan su propio estado y no se actualizan automáticamente.

## Importar choferes y unidades desde Excel

En la web, abrí **Choferes** o **Flota** y elegí **Importar Excel**. Solo aparece para administradores. Elegí **Descargar plantilla simple .xlsx** para ver solo los títulos esenciales. También podés descargar la planilla completa o usar un archivo propio .xlsx o .csv. Si tenés un .xls antiguo, guardalo como .xlsx. Límite de 5 MB y 2.500 filas de datos por hoja. Usá una fila por ficha, títulos al comienzo y valores en vez de fórmulas. Se leen las filas visibles. Para conservar ceros iniciales, usá texto para teléfonos, internos y códigos.

- En Choferes usá DNI de 7 u 8 dígitos, nombre y apellido. Podés agregar teléfono, CUIL, correo, fecha de nacimiento, ingreso, domicilio, emergencia y observaciones. Para nombres completos sin coma, verificá la separación y marcá las filas manualmente. Usá fechas de Excel o DD/MM/AAAA.
- En Flota usá patente argentina y tipo de unidad. Separá cada tractor, semirremolque, chasis o acoplado en su propia fila. Si faltan tipos y todas las altas corresponden al mismo, elegilo en la pantalla. Completá los demás campos técnicos disponibles.
- Si los títulos no coinciden o hay varias hojas, abrí **Ajustar importación** para cambiar la hoja, fila de títulos o columnas. La vista previa distingue fichas nuevas, datos a completar, filas omitidas y diferencias para revisar. Confirmá solo las filas deseadas. La selección abarca todas las páginas y filtros.
- Se guarda por fila. Si la conexión se corta, revisá el resultado y volvé a importar. Las fichas existentes se identifican por DNI o patente y solo se completan campos vacíos. Para modificar un valor existente, usá Editar ficha. Las altas quedan disponibles al guardar. No se crean asignaciones ni documentos con la planilla.
