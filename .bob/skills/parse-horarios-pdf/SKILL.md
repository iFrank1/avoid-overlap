---
name: parse-horarios-pdf
description: Usa este skill cuando necesites extraer la oferta de secciones del PDF oficial de la FCC-BUAP y generar public/data/secciones.json. Activalo con la frase "parsear PDF" o "generar secciones.json".
---

# parse-horarios-pdf

Pasos para convertir el PDF de horarios de la FCC-BUAP en `public/data/secciones.json`.

## Pasos

1. **Verificar dependencia pdfplumber**
   Ejecuta `python -m pip show pdfplumber`; si no está instalado, corre `pip install pdfplumber`.

2. **Revisar el script existente**
   Lee `scripts/parse_pdf.py` (sólo las primeras 60 líneas) para confirmar la ruta de entrada y el schema de salida.

3. **Localizar el PDF**
   Confirma con el usuario la ruta exacta del PDF dentro de `scripts/data/raw/`. No leas ese directorio completo.

4. **Correr el parser**
   Ejecuta: `python scripts/parse_pdf.py --input "scripts/data/raw/<archivo>.pdf" --output public/data/secciones.json`
   Captura stdout/stderr y muéstralo.

5. **Validar el JSON generado**
   Lee las primeras 20 líneas de `public/data/secciones.json` y verifica que cada entrada tenga: `nrc`, `materia`, `seccion`, `dias`, `horaInicio`, `horaFin`.

6. **Reportar resultado**
   Indica cuántas secciones se extrajeron y si hubo advertencias de filas no parseadas.
