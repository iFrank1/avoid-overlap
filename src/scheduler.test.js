import { describe, it, expect } from 'vitest';
import { chocan, generarHorarios, puntuar } from '../src/scheduler.js';

// --- Fixtures ---
const s = (dias, inicio, fin, nrc = '0') => ({ nrc, materia: 'M', seccion: '01', dias, inicio, fin, salon: '', profesor: '' });

describe('chocan', () => {
  it('bloques que se tocan (1000-1059 y 1100-1159) NO chocan', () => {
    // 1000-1059 → inicio=600, fin=659; 1100-1159 → inicio=660, fin=719
    const a = s(['L'], 600, 659);
    const b = s(['L'], 660, 719);
    expect(chocan(a, b)).toBe(false);
  });

  it('traslape parcial choca', () => {
    const a = s(['L'], 600, 700);
    const b = s(['L'], 650, 750);
    expect(chocan(a, b)).toBe(true);
  });

  it('días distintos no chocan aunque la franja sea idéntica', () => {
    const a = s(['L'], 600, 700);
    const b = s(['M'], 600, 700);
    expect(chocan(a, b)).toBe(false);
  });

  it('mismo bloque exacto choca', () => {
    const a = s(['L'], 600, 700);
    const b = s(['L'], 600, 700);
    expect(chocan(a, b)).toBe(true);
  });

  it('un bloque completamente dentro del otro choca', () => {
    const a = s(['X'], 600, 800);
    const b = s(['X'], 650, 750);
    expect(chocan(a, b)).toBe(true);
  });
});

describe('generarHorarios', () => {
  it('materia sin secciones devuelve []', () => {
    const result = generarHorarios(['Inexistente'], []);
    expect(result).toEqual([]);
  });

  it('sin materias elegidas devuelve [[]]', () => {
    const result = generarHorarios([], []);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual([]);
  });

  it('devuelve sólo combinaciones sin traslape', () => {
    // nrc 2 (650-800) choca con nrc 3 (701-800): inicio(2)=650 < fin(3)=800 && fin(2)=800 > inicio(3)=701
    // nrc 1 (600-700) NO choca con nrc 3 (701-800): fin(1)=700, inicio(3)=701 → 700 < 701 → false
    const secciones = [
      { ...s(['L'], 600, 700), nrc: '1', materia: 'A' },
      { ...s(['L'], 650, 800), nrc: '2', materia: 'A' },
      { ...s(['L'], 701, 800), nrc: '3', materia: 'B' },
    ];
    const result = generarHorarios(['A', 'B'], secciones);
    expect(result).toHaveLength(1);
    expect(result[0].map(x => x.nrc)).toEqual(['1', '3']);
  });

  it('respeta el límite de 200 combinaciones', () => {
    // Genera muchas secciones sin choque: materias A..E, 10 secciones cada una en días distintos
    const secciones = [];
    for (let m = 0; m < 5; m++) {
      for (let i = 0; i < 10; i++) {
        secciones.push({
          nrc: `${m}-${i}`,
          materia: `M${m}`,
          seccion: `0${i}`,
          dias: ['S'],          // día S, así nunca chocan entre materias diferentes
          inicio: i * 60,
          fin: i * 60 + 50,
          salon: '',
          profesor: '',
        });
      }
    }
    // 10^5 = 100 000 combinaciones posibles; con límite 200 debe devolver exactamente 200
    const result = generarHorarios(['M0','M1','M2','M3','M4'], secciones, 200);
    expect(result.length).toBeLessThanOrEqual(200);
    expect(result.length).toBeGreaterThan(0);
  });
});

describe('puntuar', () => {
  it('horario sin huecos tiene puntuación menor que uno con hueco', () => {
    const compacto = [
      { ...s(['L'], 600, 700), materia: 'A' },
      { ...s(['L'], 700, 800), materia: 'B' },
    ];
    const conHueco = [
      { ...s(['L'], 600, 700), materia: 'A' },
      { ...s(['L'], 800, 900), materia: 'B' },
    ];
    expect(puntuar(compacto)).toBeLessThan(puntuar(conHueco));
  });

  it('devuelve un número ≥ 0', () => {
    expect(puntuar([s(['L'], 600, 700)])).toBeGreaterThanOrEqual(0);
  });

  it('prefs.noTemprano: resta 10 por clase que empieza antes de 08:00 (480 min)', () => {
    // clase a las 07:00 (inicio=420 < 480) → debe restar 10
    const sinPref = puntuar([s(['L'], 420, 540)]);
    const conPref = puntuar([s(['L'], 420, 540)], { noTemprano: true });
    expect(conPref).toBeLessThan(sinPref);
    expect(sinPref - conPref).toBe(10);
  });

  it('prefs.diasLibres: suma 15 por cada día sin clases', () => {
    // 1 sección sólo el Lunes → 5 días libres (M X J V S) → +75
    const horario = [s(['L'], 600, 700)];
    const sinPref = puntuar(horario);
    const conPref = puntuar(horario, { diasLibres: true });
    expect(conPref - sinPref).toBe(5 * 15); // 75
  });
});

import { chocan as chocanBloques } from './scheduler.js';
import { test as t2, expect as e2 } from 'vitest';
t2('bloques: mismo día a distinta hora en otro día no choca (sin falso positivo)', () => {
  const a = { dias: ['L', 'A'], inicio: 540, fin: 659, bloques: [{ dia: 'L', inicio: 600, fin: 659 }, { dia: 'A', inicio: 540, fin: 659 }] };
  const b = { dias: ['L'], inicio: 540, fin: 599, bloques: [{ dia: 'L', inicio: 540, fin: 599 }] };
  e2(chocanBloques(a, b)).toBe(false);
});

import { mejorParcial } from './scheduler.js';
t2('mejorParcial: si dos materias siempre chocan, devuelve horarios con el máximo posible y dice cuál queda fuera', () => {
  const sec = (materia, nrc, dia, ini, fin) => ({ materia, nrc, dias: [dia], inicio: ini, fin, bloques: [{ dia, inicio: ini, fin }] });
  const secciones = [sec('A', '1', 'L', 600, 659), sec('B', '2', 'L', 600, 659), sec('C', '3', 'M', 600, 659)];
  const r = mejorParcial(['A', 'B', 'C'], secciones);
  e2(r.incluidas).toBe(2);
  e2(r.horarios.length).toBe(2);
  e2(r.fuera.every((f) => f.length === 1 && (f[0] === 'A' || f[0] === 'B'))).toBe(true);
});