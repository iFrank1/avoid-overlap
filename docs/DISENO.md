# DISEÑO — Sin Choques (FCC-BUAP Otoño 2026)

## 1. Historias de usuario

| ID | Historia | Criterio de aceptación |
|----|----------|------------------------|
| U1 | Como estudiante, selecciono las materias que quiero cursar | El selector muestra todas las materias únicas del JSON; puedo marcar ≥ 1 |
| U2 | Como estudiante, obtengo todas las combinaciones sin traslape | El botón "Generar" devuelve sólo horarios donde ningún par de secciones comparte día y franja horaria |
| U3 | Como estudiante, veo el horario en una tabla semanal (L–V) | Cada resultado se renderiza en una rejilla con franjas de 1 h; las celdas muestran materia y salón |
| U4 | Como estudiante, los resultados aparecen ordenados por calidad | El orden por defecto usa la función `puntuar`; las combinaciones con huecos mínimos aparecen primero |
| U5 | Como estudiante, si hay más de 200 combinaciones se muestra un aviso | Se indica "Mostrando 200 de N combinaciones" y se enlaza a un filtro adicional |

## 2. Modelo de datos — `public/data/secciones.json`

Colección de objetos. Las horas se almacenan en **minutos desde medianoche** para simplificar la comparación aritmética.

```
Campo        Tipo      Ejemplo   Descripción
─────────────────────────────────────────────────────────────
nrc          string    "12345"   Clave única de sección
materia      string    "Cálculo Diferencial"
seccion      string    "01"
dias         string[]  ["L","X"] L M X J V S
inicio       number    420       07:00 → 7×60
fin          number    540       09:00 → 9×60
salon        string    "CU-101"
profesor     string    "Apellido Nombre"
```

> El parser `scripts/parse_pdf.py` convierte HH:MM → minutos al generar el JSON.

## 3. Firmas de `src/scheduler.js`

```
chocan(a, b) → boolean
  a, b : sección con {dias, inicio, fin}
  true si comparten al menos un día Y sus franjas se solapan (inicio < finOtro && fin > inicioOtro)

generarHorarios(materiasElegidas, secciones, limite = 200) → Horario[]
  materiasElegidas : string[]   — nombres de materias seleccionadas
  secciones        : Seccion[]  — catálogo completo
  limite           : number     — máximo de resultados a devolver
  Horario[]        : array de arrays de secciones (una por materia elegida)

puntuar(horario) → number
  horario : Seccion[]
  Devuelve un entero ≥ 0; menor es mejor.
  Criterios en orden de peso: huecos entre clases, días con una sola clase, inicio antes de 07:30
```

## 4. Algoritmo — backtracking con poda

```
función generarHorarios(materiasElegidas, secciones, limite):
  candidatosPorMateria ← agrupar secciones por materia, filtrar por materiasElegidas
  resultados ← []

  función backtrack(índice, horarioActual):
    si len(resultados) ≥ limite → retornar   // poda por límite
    si índice = len(materiasElegidas):
      resultados.push(copia de horarioActual)
      retornar
    para cada sección en candidatosPorMateria[índice]:
      si ninguna sección en horarioActual choca con sección:  // poda por conflicto
        horarioActual.push(sección)
        backtrack(índice + 1, horarioActual)
        horarioActual.pop()

  backtrack(0, [])
  retornar resultados.sort((a,b) → puntuar(a) - puntuar(b))
```

La poda ocurre en dos momentos: (a) al detectar choque se abandona esa rama; (b) al alcanzar `limite` se corta todo el árbol restante.

## 5. Riesgos y recortes

| Riesgo | Probabilidad | Mitigación |
|--------|-------------|------------|
| PDF con formato irregular → parser falla | Alta | Revisar 10 filas manualmente antes de confiar en el JSON |
| Explosión combinatoria (> 10 materias, muchas secciones) | Media | El límite de 200 y la poda lo contienen; advertir al usuario si se alcanza |
| Renderizado lento de muchas tablas | Baja | Renderizar sólo las primeras 20; paginar con "Ver más" |

**Si vamos tarde, recortar en este orden:**
1. Función `puntuar` y ordenamiento → mostrar resultados sin ordenar.
2. Vista de tabla semanal → mostrar lista de texto con días/horas.
3. Filtro adicional (U5) → mostrar sólo las primeras 200 sin aviso.
