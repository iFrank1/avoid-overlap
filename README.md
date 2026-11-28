# Sin Choques

> Generador automático de horarios sin traslapes para estudiantes de la FCC-BUAP.

## El problema

Armar el horario en la FCC-BUAP implica cotejar columnas en PDFs, comparar horas a mano y equivocarse. **Sin Choques** genera todas las combinaciones válidas (sin traslapes) de las materias que eliges, en segundos.

## Demo en 3 pasos

1. Abre **[https://ifrank1.github.io/avoid-overlap/](https://ifrank1.github.io/avoid-overlap/)**
2. Selecciona tu carrera (CCO / ICC / ITI) y busca tus materias.
3. Pulsa **Generar horarios** — navega las combinaciones y copia los NRC para inscripción.

## Fuente de datos

`public/data/secciones.json` — oferta oficial FCC-BUAP Otoño 2026 extraída con `scripts/parse_pdf.py` (pdfplumber) desde el PDF de secciones.

## Configuración de Bob (IA)

```
.bob/
├── custom_modes.yaml          # Modo QA Demo (este agente)
├── rules/
│   ├── 00-proyecto.md         # Contexto del proyecto, stack, carpetas
│   ├── 01-estilo.md           # Convenciones de código (scheduler / ui)
│   └── 02-ahorro.md           # Reglas de ahorro de tokens
└── skills/
    ├── deploy-demo/SKILL.md   # Procedimiento de build + deploy
    ├── parse-horarios-pdf/SKILL.md  # Extracción de secciones del PDF
    └── sin-choques-test/SKILL.md    # Correr / agregar tests
```

## Correr localmente

```bash
npm install
npm run dev        # http://localhost:5173/avoid-overlap/
npm test           # 19 tests unitarios (Vitest)
npm run build      # Genera dist/
```

Requiere Node ≥ 18.
