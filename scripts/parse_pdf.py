"""Convierte el PDF oficial de secciones (FCC-BUAP) a public/data/secciones.json.

Uso:
  py scripts\\parse_pdf.py --input data\\raw\\secciones_otono2026.pdf --output public\\data\\secciones.json
  py scripts\\parse_pdf.py --input data\\raw\\secciones_otono2026.pdf --output public\\data\\secciones.json --debug

Formato esperado de cada fila (una por día de clase):
  CCO,ICC 25085 CCOS 005 Ensamblador OO1 1 L 1000-1059
"""
import argparse
import json
import random
import re
import sys
from pathlib import Path

import pdfplumber

DIAS_VALIDOS = "LMAJVSD"  # L lun, M mar, A mie, J jue, V vie, S sab, D dom

FILA = re.compile(
    r"^(?P<prog>[A-Z]{2,4}(?:\s*,\s*[A-Z]{2,4})*)\s+"
    r"(?P<nrc>\d{4,6})\s+"
    r"(?P<clave>[A-Z]{3,5})\s*-?\s*(?P<num>\d{3,4})\s+"
    r"(?P<materia>.+?)\s+"
    r"(?P<secc>[A-Z0-9]{2,4})\s+"
    r"(?P<campus>\d{1,2})\s+"
    r"(?P<dias>[LMAJVSD]{1,7})\s+"
    r"(?P<ini>\d{1,2}:?\d{2})\s*-\s*(?P<fin>\d{1,2}:?\d{2})\s*$"
)


def a_minutos(hhmm: str) -> int:
    hhmm = hhmm.replace(":", "").zfill(4)
    return int(hhmm[:2]) * 60 + int(hhmm[2:])


def lineas_del_pdf(ruta: Path):
    with pdfplumber.open(ruta) as pdf:
        for pagina in pdf.pages:
            # 1) Intento por tablas (respeta columnas aunque la materia tenga espacios)
            tablas = pagina.extract_tables() or []
            filas_tabla = 0
            for tabla in tablas:
                for fila in tabla:
                    celdas = [(c or "").replace("\n", " ").strip() for c in fila]
                    if any(celdas):
                        filas_tabla += 1
                        yield " ".join(c for c in celdas if c)
            # 2) Si la página no trae tablas detectables, usa el texto plano
            if filas_tabla == 0:
                for linea in (pagina.extract_text() or "").splitlines():
                    yield linea


def parsear(ruta: Path):
    secciones = {}
    fallidas = []
    for linea in lineas_del_pdf(ruta):
        linea = re.sub(r"\s+", " ", linea).strip()
        if not linea:
            continue
        m = FILA.match(linea)
        if not m:
            # encabezados y títulos no cuentan como error
            if re.search(r"\d{4,6}", linea) and re.search(r"\d{3,4}\s*-\s*\d{3,4}", linea):
                fallidas.append(linea)
            continue
        g = m.groupdict()
        nrc = g["nrc"]
        sec = secciones.setdefault(nrc, {
            "nrc": nrc,
            "clave": f'{g["clave"]} {g["num"]}',
            "materia": g["materia"].strip(),
            "seccion": g["secc"],
            "programas": [p.strip() for p in g["prog"].split(",")],
            "bloques": [],
        })
        for dia in g["dias"]:
            bloque = {"dia": dia, "inicio": a_minutos(g["ini"]), "fin": a_minutos(g["fin"])}
            if bloque not in sec["bloques"]:
                sec["bloques"].append(bloque)
    return list(secciones.values()), fallidas


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--output", required=True)
    ap.add_argument("--debug", action="store_true", help="muestra las primeras 20 líneas crudas del PDF")
    args = ap.parse_args()

    entrada = Path(args.input)
    if not entrada.exists():
        sys.exit(f"No existe {entrada}. Descarga el PDF primero.")

    if args.debug:
        print("=== Primeras 20 líneas crudas ===")
        for i, l in enumerate(lineas_del_pdf(entrada)):
            if i >= 20:
                break
            print(repr(l))
        print("=================================")

    secciones, fallidas = parsear(entrada)
    salida = Path(args.output)
    salida.parent.mkdir(parents=True, exist_ok=True)
    salida.write_text(json.dumps({
        "periodo": "Otoño 2026",
        "campus": "CU San Manuel",
        "fuente": "https://secreacademica.cs.buap.mx/horarios/Otono2026/SECCIONES_CON_CUPO_OTONO_2026_CU_SAN_MANUEL.pdf",
        "secciones": secciones,
    }, ensure_ascii=False, indent=1), encoding="utf-8")

    print(f"Secciones: {len(secciones)}  |  Bloques: {sum(len(s['bloques']) for s in secciones)}")
    for s in random.sample(secciones, min(3, len(secciones))):
        print(f"  {s['nrc']} {s['clave']} {s['materia']} {s['seccion']} {s['programas']} {s['bloques']}")
    if fallidas:
        Path("data").mkdir(exist_ok=True)
        Path("data/errores.txt").write_text("\n".join(fallidas), encoding="utf-8")
        print(f"Filas no leídas: {len(fallidas)} (ver data/errores.txt). Primeras 5:")
        for l in fallidas[:5]:
            print("  ", repr(l))
    print(f"OK -> {salida}")


if __name__ == "__main__":
    main()