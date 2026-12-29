# Revisión de uso de Gestión Nexo

28 de diciembre de 2026 · [Guía de uso](USO_DOCUMENTOS.md) · [Pendientes](BACKLOG.md)

## Conclusiones

La primera tarea que conviene proteger es la carga de documentos. Una persona puede completar varias fechas y elegir fotos antes de tocar la cruz por error. Hoy tendría que repetir el trabajo. La segunda prioridad es recuperar una baja equivocada sin perder una renovación posterior. Antes de automatizar cargas o avisos conviene poder verificar y recuperar los datos.

Se revisaron los recorridos que ofrece la aplicación, los formularios, los permisos y el comportamiento en pantallas angostas. Se usaron datos de práctica en Chrome y pruebas de interfaz, API y base de datos. Es una evaluación de uso basada en tareas. Falta observar a personal administrativo trabajando sin asistencia. Las prioridades estiman el daño de un error y la frecuencia esperable de la tarea. No se midieron tiempos ni tasas de abandono de usuarios reales.

**P1** cubre riesgos de pérdida de trabajo, errores operativos y barreras de acceso. **P2** reduce trabajo repetido o esperas. **P3** reúne ajustes de menor urgencia. La dificultad baja implica un cambio localizado, la media afecta varias pantallas o pruebas y la alta requiere coordinar reglas de negocio, permisos o recuperación.

## Cambios aplicados

| Prioridad | Tarea y problema detectado | Solución que ya se puede usar | Impacto | Dificultad |
|---|---|---|---|---|
| P1 | Seleccionar datos al compartir movía la página. Al reemplazar la imagen, la vista previa cambiaba de alto y movía los controles. | El espacio de la imagen permanece estable. Se agrupan cambios rápidos y se bloquea el envío del PNG anterior mientras se actualiza. | Alto | Media |
| P1 | Registrar una ART obligaba a buscar una ficha ajena al documento. | Se puede elegir la empresa como titular, incluso sin choferes ni flota. Se conservaron las asociaciones anteriores. | Alto | Alta |
| P1 | Encontrar una póliza por vencimiento exigía revisar fichas por separado. | Se combinan titular, tipo, categoría opcional, texto, vigencia y fechas. Los filtros menos usados se despliegan a pedido. | Alto | Media |
| P1 | Revisar vencimientos desde el resumen llevaba a una lista general. | La campana y Vencimientos abren las alertas. Los estados llevan texto, color y contadores pulsables. Las renovaciones cuentan una sola vez. | Alto | Baja |
| P1 | Retirar un documento o liberar un camión podía afectar la ficha equivocada. | La confirmación identifica al titular o al equipo. Se distingue retirar una versión de retirar la serie completa. Cada equipo se puede quitar por separado. | Alto | Media |
| P1 | Aprender con registros reales podía provocar cambios involuntarios. | La bienvenida opcional ofrece 17 acciones y Ayuda ofrece cuatro prácticas breves. El foco y el resaltado siguen la acción. Se conserva el avance individual. | Alto | Alta |
| P2 | El personal tenía que interpretar etiquetas pequeñas y nombres técnicos. | Se agrandaron etiquetas, botones y controles de cierre. Se muestra el permiso en castellano y se pide confirmar al archivar o reactivar un chofer. | Medio | Baja |
| P2 | Una planilla sencilla obligaba a interpretar columnas opcionales. | Las plantillas simples contienen solo los datos esenciales. La vista previa conserva las diferencias y la opción de ajustar columnas. | Alto | Media |
| P2 | Consultar tareas de taller pendientes exigía buscar por fuera de la ficha. | Mantenimiento tiene acceso desde el resumen y desde Flota. Los km aproximados son opcionales y hay un filtro de trabajos pendientes. | Alto | Media |
| P2 | Al escribir en el buscador se revisaba repetidamente toda la documentación para calcular faltantes. | Se reutiliza un índice por titular y tipo. Los faltantes sugeridos quedan separados de los documentos filtrados. | Medio | Baja |

## Propuestas pendientes, en orden recomendado

| Prioridad | Área y situación | Cambio propuesto y comprobación de éxito | Impacto | Dificultad |
|---|---|---|---|---|
| P1 | Formularios. La cruz o Escape cierran incluso después de cargar fotos o escribir. | Preguntar si se quieren descartar cambios solo cuando se modificó el formulario. Probar que al elegir continuar se conservan campos, fotos y posición. Evitar el cierre durante un guardado. | Alto | Media |
| P1 | Respaldo. Una copia de la base por sí sola deja afuera los originales privados. | Ensayar en un entorno aislado la recuperación conjunta de base, versiones, permisos y archivos. Verificar que cada adjunto abra con la cuenta correcta y registrar la fecha de la prueba. | Alto | Alta |
| P1 | Bajas. La aplicación oculta el documento retirado y el administrador carece de una acción para recuperarlo. | Definir retención y responsables. Proponer una papelera de acceso restringido con vista previa, historial y resolución de conflictos si ya existe una renovación. Requiere aprobación antes de cambiar el tratamiento de los originales. | Alto | Alta |
| P1 | Accesibilidad. Un ancho reducido en Chrome no reproduce el teclado del celular, la cámara ni un lector de pantalla. | Probar con teclado, lector, zoom al 200 % y teléfono real. Verificar foco al cerrar diálogos, menú lateral, tamaño del texto, campos de fecha y compartir archivos. | Alto | Media |
| P2 | Acceso y configuración. Las copias locales y la oficina son independientes. Una carga en el lugar equivocado puede pasar inadvertida. | Mantener visible el destino junto a la confirmación de importación y mostrar el resultado por empresa. Probar que el operador identifique dónde se guardó una ficha. | Alto | Baja |
| P2 | Documentación. Es fácil perder una combinación de filtros al abrir una ficha y volver. | Conservar filtros y posición al regresar. Descartar la selección de archivos por seguridad y limpiar todo al cambiar de empresa o cerrar sesión. | Medio | Media |
| P2 | Categorías. Clasificar el archivo existente requiere editar una ficha a la vez. | Diseñar una vista previa por lote con cantidad, titulares y categoría anterior. Solicitar aprobación para versionado y reversión antes de tocar registros. | Alto | Alta |
| P2 | Excel. Si se interrumpe una carga, hay que volver a revisar la planilla. | Ofrecer una descarga voluntaria de las filas con problemas, su número y una indicación concreta. Evitar incluir información sensible innecesaria. Probar una reimportación sin duplicados. | Medio | Media |
| P2 | Choferes y flota. Varias patentes en una misma ficha requieren comprobar qué equipo está seleccionado. | Mantener visibles las patentes elegidas en la cabecera al desplazarse entre documentos y tarjeta. Comprobarlo con tres equipos y en pantalla chica. | Medio | Baja |
| P2 | Mantenimiento. Se anotan trabajos pendientes como texto libre. | Definir con la empresa qué trabajo admite aviso, fecha y kilometraje de referencia. Generar avisos únicamente con esos datos confirmados y permitir cerrar la tarea. | Medio | Alta |
| P2 | Rendimiento. La oficina consulta el conjunto de datos al recuperar el foco sin un diálogo abierto. El JavaScript inicial pesa 574 kB, unos 177 kB comprimidos. | Medir primero en una conexión lenta. Evitar consultas simultáneas redundantes y evaluar cargar Excel y exportaciones al abrirlas. Adaptar la comprobación del paquete de publicación si se divide el código. | Medio | Media |
| P3 | Navegación. Viajes, Combustible y Reportes aparecen deshabilitados. | Evaluar agruparlos como funciones futuras. Mantener las opciones hasta validar el cambio de navegación con el usuario. | Bajo | Baja |

## Cómo validar con personal administrativo

Hacer la prueba con datos ficticios y una cuenta de cada perfil. Pedir que la persona complete estas tareas sin indicarle el camino. Anotar dónde se detiene, cuántas veces retrocede, qué palabra interpreta mal y si necesita ayuda.

1. Desde una oficina vacía, registrar una ART de empresa, crear la categoría Seguros y encontrarla por fecha.
2. Distinguir una póliza vencida de una sin fecha. Renovar la vencida y recuperar la versión anterior desde el historial.
3. Abrir un chofer con varios equipos, elegir el segundo, preparar una tarjeta sin DNI y volver a la ficha. Verificar qué datos se enviarían sin compartir nada.
4. Cargar un service sin kilometraje conocido y encontrar la unidad por el trabajo pendiente.
5. Interrumpir una práctica, cerrar sesión y retomarla desde otra computadora. Comprobar que otra cuenta conserva su propio avance.
6. Con acceso de lectura, localizar el documento usando el teclado y verificar que no se ofrezcan acciones de edición.

## Evidencia y límites

- En Chrome a 390 px se comprobó que el desplazamiento de la tarjeta permaneció en 404 px al marcar y desmarcar un dato, durante la actualización y al terminar. A 360 px se completó la bienvenida y se reanudó una práctica desde Ayuda.
- Las pruebas automáticas verificaron los filtros, la vista de lectura, la migración local, la persistencia y los permisos. En Supabase se ensayaron las operaciones con datos temporales que se revirtieron. Se comprobó el rechazo del acceso anónimo.
- La publicación se verificó por HTTPS. Quedan pendientes la validación con usuarios reales, una sesión web autenticada de extremo a extremo, tecnologías de asistencia y dispositivos físicos. No se modificaron documentos de trabajo para ensayar estas tareas.

## Revisión del 28 de diciembre · Equipo

| Situación observada | Cambio aplicado | Verificación pendiente |
|---|---|---|
| Cerrar un formulario puede hacer perder lo escrito | Aviso de descarte en diálogos con formulario y aviso del navegador al salir | Probar interrupciones y suspensión en teléfono físico |
| Un recorrido largo dificulta buscar una sola tarea | Ayuda por sección, buscador, pasos escritos y prácticas separadas, pausa y reanudación | Observar al equipo completar una renovación |
| Volver desde una ficha mueve el listado | Conservar directorio, filtros y posición de retorno dentro de la sección | Probar listas extensas con zoom |
| No se distinguía quién cambiaba un vencimiento | Actividad con hora argentina, responsable y campos de cambio permitidos | Verificar nombres de los usuarios tras la activación |
| Se requería soporte para recuperar documentos | Papelera con validación de versión y confirmación | Probar un historial de varias renovaciones con el equipo |
| Los controles de lectura podían confundirse con los de edición | Permisos de escritura en servidor y acciones visibles por rol | Revisar periódicamente quién puede descargar documentación |

La prueba de pantalla angosta usó 360 píxeles en Chrome con datos de ejemplo. Se verificaron la apertura de ayuda, el resaltado, el avance interactivo, la pausa y el acceso a la práctica individual de licencia.
