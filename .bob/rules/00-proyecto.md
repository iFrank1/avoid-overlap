# 00 — Proyecto: Sin Choques

## Problema
Los estudiantes de la FCC-BUAP arman su horario a mano cotejando columnas en PDFs, lo que genera traslapes y horas perdidas. Sin Choques genera automáticamente combinaciones válidas (sin traslapes) a partir de la oferta oficial de secciones.

## Usuarios objetivo
Estudiantes de licenciatura de la FCC-BUAP que eligen materias en el periodo Otoño 2026.

## Stack
| Capa | Tecnología |
|---|---|
| Frontend | HTML + JavaScript (Vite, sin frameworks) |
| Datos | `public/data/secciones.json` |
| Parser | `scripts/parse_pdf.py` (pdfplumber) |
| Despliegue | GitHub Pages o Vercel (sitio estático) |

## Estructura de carpetas
```
avoid-overlap/
├── public/
│   └── data/
│       └── secciones.json       # oferta normalizada
├── src/
│   ├── scheduler.js             # lógica pura: detección y resolución de traslapes
│   └── ui.js                    # interacción DOM, sin lógica de negocio
├── scripts/
│   ├── parse_pdf.py             # extrae secciones del PDF oficial → secciones.json
│   └── data/raw/                # PDFs originales (NO leer con Bob)
├── index.html
├── vite.config.js
└── package.json
```

## Dataset inicial
- Fuente: oferta oficial FCC-BUAP Otoño 2026 (PDF)
- Destino normalizado: `public/data/secciones.json`
- Schema mínimo por sección:
  ```json
  {
    "nrc": "12345",
    "materia": "Cálculo Diferencial",
    "seccion": "01",
    "dias": ["L", "X"],
    "horaInicio": "07:00",
    "horaFin": "09:00",
    "salon": "CU-101",
    "profesor": "Apellido Nombre"
  }
  ```

## Restricciones del proyecto
- Presupuesto de tiempo: ~3 horas de sesión.
- Bobcoins limitados: minimizar llamadas a herramientas y longitud de respuestas.
- No agregar dependencias npm sin aprobación explícita del usuario.
