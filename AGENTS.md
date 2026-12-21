# Instrucciones permanentes para agentes

## Objetivo

Construir una aplicación web responsive, instalable como PWA, para gestionar de forma simple y segura una empresa argentina de transporte terrestre: choferes, flota, asignaciones, documentos, viajes, rendiciones, kilometraje, combustible, mantenimiento, gastos, alertas y reportes. Debe servir primero a una empresa real y conservar una arquitectura preparada para múltiples empresas independientes, sin convertirla prematuramente en un ERP complejo ni en un producto SaaS sobredimensionado.

## Reglas de trabajo

- Trabajar incrementalmente por etapas y respetar el alcance aprobado.
- Antes de implementar, leer este archivo, [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md), [docs/ROADMAP.md](docs/ROADMAP.md), [docs/CHECKLIST.md](docs/CHECKLIST.md) y [docs/DECISIONS.md](docs/DECISIONS.md).
- Consultar dependencias y decisiones pendientes antes de elegir una tecnología o ampliar el alcance.
- Implementar únicamente la tarea autorizada; no modificar funcionalidades ajenas ni tomar decisiones irreversibles de marca, infraestructura o integraciones.
- No instalar dependencias ni contratar servicios sin autorización.
- Una información debe cargarse una sola vez y reutilizarse mediante relaciones claras.
- Preferir automatizaciones determinísticas antes que IA. No inventar datos, métricas ni estados sensibles.
- Mantener separación de responsabilidades, componentes reutilizables, validación, manejo de errores y trazabilidad.
- Toda nueva funcionalidad debe contemplar persistencia, permisos, aislamiento por empresa, estados vacíos, errores y dispositivos móviles cuando corresponda.

## Código y seguridad

- Usar TypeScript y convenciones consistentes cuando se apruebe el stack.
- Mantener nombres de dominio claros en español o inglés de forma consistente; documentar decisiones.
- Validar entradas en cliente y servidor. La autorización siempre se verifica en backend.
- Todo registro operativo debe incluir empresa propietaria y auditoría cuando sea relevante.
- Los documentos y fotografías son privados: validar formato/tamaño, almacenar fuera del repositorio y servir mediante acceso temporal o equivalente.
- No incluir secretos, credenciales ni datos personales reales en el repositorio, fixtures, logs o pruebas.
- No usar localStorage como única persistencia de información operativa o sensible.
- Considerar cifrado en tránsito, copias de seguridad, recuperación y normativa argentina de protección de datos; no afirmar cumplimiento legal sin revisión específica.

## Diseño

- Seguir la dirección visual inspirada en Fluo únicamente si el usuario proporciona código o capturas; no asumir acceso.
- Priorizar claridad, espacios, jerarquía, contraste, botones cómodos, feedback, estados vacíos útiles y microinteracciones discretas.
- Evitar estética de ERP antiguo, exceso de tablas/tarjetas, gradientes y sombras exagerados, saturación, formularios largos e iconos decorativos.
- Evaluar navegación lateral en escritorio e inferior en móvil. Mantener claro qué es dato real, estimado o pendiente.
- La identidad, paleta y modo oscuro quedan sujetos a aprobación.

## Cierre de cada implementación

1. Ejecutar pruebas proporcionales al cambio y no declarar pruebas no realizadas.
2. Verificar regresiones, permisos, privacidad y responsive cuando aplique.
3. Actualizar [docs/CHECKLIST.md](docs/CHECKLIST.md), [docs/SESSION_LOG.md](docs/SESSION_LOG.md) y [docs/DECISIONS.md](docs/DECISIONS.md) si corresponde.
4. Registrar problemas pendientes en [docs/BACKLOG.md](docs/BACKLOG.md).
5. Informar qué se hizo, qué se verificó y cuál es el siguiente paso.

Una funcionalidad no está terminada por el solo hecho de tener código: debe funcionar, persistir datos, validar entradas, respetar permisos, no exponer información, contar con pruebas apropiadas y estar documentada.
