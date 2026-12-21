# Sistema de diseño preliminar

Estado: propuesta; la identidad visual y paleta definitiva requieren aprobación. Inspiración en Fluo solo si se facilita una referencia real.

## Dirección

Premium, sobria, minimalista, clara y operacional. Priorizar contenido y acciones; evitar dashboard genérico, exceso de tarjetas, tablas protagonistas, gradientes fuertes, sombras pesadas, saturación, formularios largos y botones pequeños.

## Tokens iniciales por definir

- Tipografía sans moderna y legible, con escala clara para título, sección, cuerpo, ayuda y estados.
- Paleta neutral cálida/fría con un color de acción y semánticos para éxito, advertencia, error e información; no usar color como único indicador.
- Espaciado consistente basado en múltiplos de 4/8 px, radios moderados y sombras sutiles.
- Contraste WCAG AA como mínimo; foco visible y targets táctiles cómodos.
- Modo claro primero; modo oscuro como decisión posterior sin duplicar componentes.

## Componentes y experiencia

Shell responsive, navegación lateral en escritorio y navegación inferior móvil para acciones principales; breadcrumbs donde ayuden. Componentes: botón, campo, selector, fecha, upload, badge de estado, drawer/modal, confirmación destructiva, toast, empty state, skeleton, lista filtrable, detalle por secciones y timeline histórica.

Cada acción debe dar feedback. Los errores deben explicar cómo corregirlos. Los campos opcionales no bloquean. Los datos secundarios se colapsan. Documentos y acciones “Compartir datos”/“Compartir documentación” deben ser visibles en contextos pertinentes. No mostrar gráficos sin datos confiables.
