# Especificación funcional del producto

## 1. Alcance y filosofía

Aplicación interna para una empresa de transporte de cargas terrestres en Argentina, con arquitectura preparada para comercialización futura multiempresa. Debe ser moderna, premium, sobria, rápida, intuitiva, responsive y PWA; reducir carga administrativa, eliminar duplicación y mostrar información operativa real sin inventar datos. Un dato se carga una vez, se recupera automáticamente y los formularios son breves. Computadora, tablet, iPhone y Android son objetivos. No se implementarán servicios pagos, despliegues costosos, OCR, GPS, WhatsApp ni roles avanzados sin autorización.

Configuración inicial progresiva: empresa, localidad, datos básicos, primera unidad y primer chofer opcional. Se puede omitir lo no indispensable. Valores regionales iniciales: español de Argentina, zona horaria argentina, fechas argentinas, km, litros y pesos argentinos; deben poder modificarse.

## 2. Módulos funcionales

### Dashboard

Indicadores reales y navegables: unidades activas, camiones en viaje/disponibles/en mantenimiento/fuera de servicio, choferes activos, viajes activos, rendiciones pendientes, documentación próxima a vencer/vencida y próximos mantenimientos. Accesos rápidos a viaje, rendición, chofer, vehículo, mantenimiento, documentación y combustible. Actividad reciente y alertas prioritarias. Sin gráficos cuando no haya datos suficientes.

### Choferes

Crear, editar, consultar, archivar y reactivar. Datos: nombre, apellido, DNI, CUIL, teléfono, correo, domicilio, nacimiento, ingreso, emergencia, foto, observaciones y estado. Campos mínimos razonables y prevención de duplicados. Perfil con equipo, estado, viaje, documentos, vencimientos, viajes, asignaciones y rendiciones.

Estados configurables inicialmente: disponible, en viaje, descanso, vacaciones, no disponible e inactivo. No inferir estados laborales sensibles.

Documentos de chofer: DNI frente/dorso, licencia, categorías, certificados, ART, documentos de clientes y personalizados. Tipo, número, emisión, vencimiento o sin vencimiento, imágenes múltiples, PDF, observaciones, estado e historial de renovaciones.

### Flota y asignaciones

Unidades independientes: tractor, camión rígido, semirremolque, acoplado y otros. Un tractor puede cambiar de semirremolque; un chofer puede cambiar de unidad. Datos: número interno, patente, marca, modelo, año, tipo, carrocería, chasis, motor, capacidad, tara, PB total, combustible, ejes, dimensiones, titular, fotos, estado, ubicación y última actualización. Técnicos avanzados secundarios; mínimos no bloqueantes. Carrocerías: sider, furgón, térmico, refrigerado, playo, baranda volcable, tolva, cisterna, portacontenedores y personalizadas.

Perfil de unidad: información, fotos, técnicos, chofer/equipo, estado, ubicación, viaje, último kilometraje registrado y fecha, documentos, vencimientos, viajes, asignaciones, mantenimiento, combustible, gastos y rendimiento. Semirremolques no requieren odómetro.

Asignaciones con fecha inicio/fin, chofer, unidad, semirremolque, observaciones, historial, conflictos y reemplazos temporales. Al crear viaje se recupera el equipo actual, pero puede modificarse. El viaje conserva el equipo real histórico.

Documentos de vehículos: RTO/revisión, cédula, seguro, cobertura, comprobantes, habilitaciones, titularidad, clientes y personalizados; versiones, múltiples páginas, vigencia y renovaciones sin borrar historial.

### Documentos y compartir

Sistema documental común, privado y versionado: cámara, galería, PDF, visualización, zoom, descarga, reemplazo, páginas, versiones, compartir y detección de vencidos/faltantes. Optimizar imágenes sin perder legibilidad y conservar originales cuando corresponda. OCR queda futuro.

Acciones prioritarias: **Compartir datos** desde chofer, vehículo, equipo y viaje. Permitir seleccionar campos, previsualizar, copiar todo o parcial y usar compartir nativo cuando exista. Excluir por defecto domicilio y emergencia. **Compartir documentación** permite seleccionar DNI, licencia, ART, RTO, seguros, cédulas y otros; previsualiza, advierte vencidos y ofrece compartir/descargar, ZIP o PDF agrupado según capacidades reales, sin prometer automatización de WhatsApp. Plantillas por cliente son futuras.

### Viajes y operación

Crear rápido con unidad, chofer, semirremolque, origen, destino, salida, cliente opcional y observaciones. Recuperar asignaciones. Localidades manuales, ida/vuelta y múltiples tramos; sin mapas/GPS iniciales. Estados: programado, en viaje, finalizado, cancelado. Rendición es independiente.

Durante el viaje: equipo, origen/destino, salida, tiempo, ubicación manual, estado y observaciones. Finalización: llegada, ubicación final y observaciones; no exigir km final ni bloquear disponibilidad por rendición pendiente. Historial filtrable por personas, unidades, cliente, origen, destino, fecha, estado y rendición.

Estado operativo independiente de ubicación: disponible, en viaje, esperando carga, cargando, descargando, mantenimiento y fuera de servicio. Iniciar viaje cambia a en viaje; finalizar permite elegir estado. Guardar historial de estados y ubicación con fecha/hora, sin simular GPS.

### Rendiciones y kilometraje

Rendición central: viaje, unidad, chofer, recepción, fecha efectiva, kilometraje, planillas, remitos, tickets, gastos, observaciones, fotos y PDF. Estados pendiente, recibida, incompleta y completada. Guardado parcial, faltantes, trazabilidad y actualización sin duplicados; asociación a varios viajes queda evaluable.

El kilometraje pertenece a la unidad. Primera medición establece la referencia sin usar cero ni calcular pasado. Las siguientes calculan diferencia, rechazan negativos y detectan valores menores. Fecha efectiva y fecha de carga son distintas; correcciones por procedimiento auditable; excepciones por odómetro documentadas.

Rendiciones atrasadas se ordenan por fecha efectiva. Distinguir km confirmados entre mediciones, atribuibles a viaje y pendientes; no asignar toda diferencia a un único viaje ni duplicar km. Historial: fecha, valor, rendición/viaje, diferencia, usuario y observaciones. Mostrar “último kilometraje registrado”, no tiempo real.

### Vencimientos y alertas

Centro para documentos de chofer/unidad, licencias, ART, RTO, seguros, habilitaciones, personalizados y mantenimiento por fecha. Umbrales configurables (30/15/7/1/día/vencido), estados vigente, próximo, vencido, sin vencimiento, fecha pendiente y faltante. Sin duplicados; renovar actualiza vigencia e historial. Push/correo son posteriores y no deben depender de app abierta.

### Mantenimiento

Historial por unidad, incluido semirremolque: aceite, filtros, engrase, cubiertas, frenos, suspensión, reparaciones, refrigeración, baterías, service y categorías personalizadas. Registro con unidad, tipo, fecha efectiva, km opcional, descripción, taller, costo/moneda, repuestos, fotos, facturas y observaciones; aceptar históricos y no confundir fecha efectiva con carga.

Planes configurables por unidad/tipo: km, fecha o ambos. Próximo km/fecha, restantes y alertas; el primer criterio alcanzado manda. No calcular sin mediciones suficientes. Semirremolques inicialmente por fecha/manual. Historial filtrable y costos solo si hay datos suficientes.

### Combustible, gastos y reportes

Combustible manual: unidad, chofer, fecha/hora, estación/proveedor, litros, tipo, km opcional, ticket, importe/precio opcionales, foto, viaje, tanque lleno y observaciones. Diferenciar cargado de consumido; cálculos solo con mediciones comparables, sin ceros ni falsa precisión. Indicadores: litros, km, L/100 km, km/L y evolución.

Gastos: combustible, peajes, estacionamiento, reparaciones, mantenimiento, repuestos, cubiertas, lavados, viaje y otros; asociados a unidad/chofer/viaje/rendición/mantenimiento. Fecha, concepto, importe/moneda, comprobante y observaciones. Prevenir duplicación con combustible/mantenimiento; no ser contabilidad completa.

Reportes progresivos: km, viajes, chofer, destino, actividad, mantenimiento, combustible, consumo estimado, costos, gastos, costo/km, cargado/vacío, documentos y rendiciones; filtros y exportación Excel/CSV/PDF. No mostrar métricas incalculables ni confundir costo parcial con rentabilidad.

### Búsqueda, usuarios y seguridad

Búsqueda general de choferes, patentes/números, semirremolques, viajes, documentos y rendiciones; filtros por módulo y tolerancia razonable de formatos. Roles preparados: administrador, operador, mantenimiento, chofer futuro y consulta. V1 puede iniciar con administrador; autorización backend.

Multiempresa desde el modelo: empresa, usuarios, membresías, permisos, datos y archivos aislados por tenant en backend, base y almacenamiento. Seguridad: autenticación, cifrado, archivos privados, validación tamaño/formato, URLs temporales, auditoría, backups, recuperación, secretos en entorno, sin datos reales de prueba y consideración de Ley 25.326 y normativa aplicable sin afirmar validación legal.

## 3. Requisitos no funcionales y aceptación

Responsive, PWA instalable, rápido, accesible y usable en Windows, Mac, iPhone, Android y tablets. Persistencia real, validación, errores comprensibles, permisos, aislamiento, feedback y pruebas. Casos críticos: primera rendición, fuera de orden, varios viajes entre mediciones, cambio de chofer/semirremolque, viaje finalizado con rendición pendiente, renovación y múltiples fotos, sin vencimiento, mantenimiento sin km, ticket sin importe, duplicados, archivos privados y compartir móvil.
