# 02 — Reglas de ahorro (Bobcoins y tiempo)

## Ediciones de código
- **Siempre usar `apply_diff` o `search_and_replace`** para modificar archivos existentes. Nunca reescribir un archivo completo salvo que sea nuevo.
- Producir el cambio mínimo que resuelve el problema. No refactorizar código adyacente no solicitado.

## Lectura de archivos
- **Nunca leer ni acceder a `scripts/data/raw/`** (PDFs crudos, archivos pesados).
- Leer sólo los fragmentos relevantes usando rangos de línea o `context_focus_query`.
- No abrir `public/data/secciones.json` completo; usar rangos cortos si se necesita verificar el schema.

## Respuestas
- **Máximo 10 líneas de texto** salvo cuando el contenido principal sea código.
- Ir directo al grano: sin introducciones, sin resúmenes al final, sin frases de cortesía.
- Toda la comunicación con el usuario en **español**.

## Herramientas
- Agrupar llamadas independientes en el mismo turno para reducir round-trips.
- No llamar a `read_file` antes de editar si ya se conoce el contenido exacto a cambiar.
- Preferir `grep` sobre `read_file` para localizar símbolos o patrones.

## Prioridades cuando haya que elegir
1. Corregir errores que rompen la app.
2. Implementar lo pedido explícitamente.
3. Todo lo demás (limpieza, optimización, mejoras no solicitadas) → no hacer.
