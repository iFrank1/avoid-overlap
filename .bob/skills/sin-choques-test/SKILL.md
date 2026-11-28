---
name: sin-choques-test
description: Usa este skill cuando necesites correr, agregar o depurar tests de scheduler.js. Activalo con frases como "correr tests", "agregar test", "falla un test" o "verificar cobertura".
---

# sin-choques-test

Pasos para gestionar los tests unitarios de `src/scheduler.js` con Vitest.

## Pasos

1. **Verificar que Vitest está configurado**
   Revisa `package.json` (sólo el bloque `"scripts"` y `"devDependencies"`) para confirmar que `vitest` está instalado y el script `test` apunta a él.

2. **Correr la suite completa**
   Ejecuta `npm test` (o `npx vitest run`) y captura la salida completa.

3. **Identificar fallos**
   Si hay tests en rojo, lee `src/scheduler.test.js` en el rango de líneas indicado por el error. No leas el archivo completo.

4. **Localizar la función fallida en scheduler.js**
   Usa `grep` con el nombre de la función para encontrar su línea exacta en `src/scheduler.js`, luego lee sólo ese fragmento.

5. **Aplicar la corrección mínima**
   Usa `apply_diff` o `search_and_replace` para corregir únicamente la función fallida. No tocar funciones adyacentes.

6. **Re-correr los tests**
   Ejecuta `npm test` de nuevo y confirma que todos pasan antes de reportar éxito.

7. **Agregar un test nuevo (si se solicitó)**
   Añade el caso al final de `src/scheduler.test.js` con `insert_content`. Vuelve al paso 6.
