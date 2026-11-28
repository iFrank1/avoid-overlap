# 01 — Estilo de código

## Separación de responsabilidades
- `src/scheduler.js` — **lógica pura únicamente**: detección de traslapes, generación de combinaciones, filtros. Sin referencias al DOM. Exporta funciones nombradas.
- `src/ui.js` — **interacción con el DOM únicamente**: renderiza resultados, maneja eventos. Importa funciones de `scheduler.js`.

## Reglas de scheduler.js
1. Cada función debe ser pura (sin efectos secundarios ni mutación de argumentos).
2. Toda función exportada debe tener al menos un test unitario en `src/scheduler.test.js`.
3. No usar `fetch` ni acceder a `document`/`window`.

## Reglas de ui.js
1. No contener lógica de negocio (cálculos, filtros, validaciones de horario).
2. Puede importar `secciones.json` directamente vía `import` estático de Vite.
3. Manipulación del DOM: preferir `textContent` sobre `innerHTML` salvo plantillas controladas.

## Dependencias
- **No agregar ninguna dependencia npm nueva sin preguntar explícitamente al usuario.**
- Usar APIs nativas del navegador (Array, Map, Set, fetch si aplica).
- Vitest ya está aprobado para tests.

## Formato
- Indentación: 2 espacios.
- Punto y coma al final de cada sentencia.
- Nombres de variables y funciones en camelCase en inglés.
- Comentarios de sección en español.

## Tests
- Archivo: `src/scheduler.test.js`
- Runner: Vitest (`npm test`)
- Cada función exportada de `scheduler.js` requiere mínimo un caso feliz y un caso borde.
