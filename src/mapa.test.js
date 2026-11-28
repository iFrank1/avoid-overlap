import { describe, it, expect } from 'vitest';
import { estado, relacionadas, resumen, normalizar } from './mapa.js';

// --- Fixtures ---
const mapaSimple = {
  creditos: { totalMin: 20 },
  materias: [
    { id: 'a', nombre: 'Álgebra Superior Aplicada', semestre: 1, creditos: 6, requisitos: [], area: 'obligatoria' },
    { id: 'b', nombre: 'Cálculo Diferencial con Aplicaciones', semestre: 2, creditos: 6, requisitos: ['a'], area: 'obligatoria' },
    { id: 'c', nombre: 'Cálculo Integral con Aplicaciones', semestre: 3, creditos: 4, requisitos: ['b'], area: 'obligatoria' },
    { id: 'd', nombre: 'Inglés I', semestre: 1, creditos: 4, requisitos: [], area: 'ingles' },
  ],
};

// Fixture con requisitoPorcentaje (simula Vinculación)
const mapaPorcentaje = {
  creditos: { totalMin: 20 },
  materias: [
    { id: 'x', nombre: 'Materia Base', semestre: 1, creditos: 6, requisitos: [], area: 'obligatoria' },
    { id: 'y', nombre: 'Materia Base 2', semestre: 1, creditos: 8, requisitos: [], area: 'obligatoria' },
    { id: 'vinc', nombre: 'Vinculación', semestre: 7, creditos: 4, requisitos: [], area: 'practica', requisitoPorcentaje: 70 },
  ],
};

// ===== estado =====
describe('estado', () => {
  it('aprobada si el id está en aprobadas', () => {
    expect(estado('a', mapaSimple, ['a', 'b'])).toBe('aprobada');
  });

  it('disponible si todos sus requisitos están aprobados y no está aprobada', () => {
    expect(estado('b', mapaSimple, ['a'])).toBe('disponible');
  });

  it('bloqueada si algún requisito no está aprobado', () => {
    expect(estado('b', mapaSimple, [])).toBe('bloqueada');
  });

  it('disponible si no tiene requisitos y no está aprobada', () => {
    expect(estado('a', mapaSimple, [])).toBe('disponible');
  });

  it('bloqueada con requisitoPorcentaje cuando créditos son 0', () => {
    // 0 créditos < 70% de 20 → bloqueada
    expect(estado('vinc', mapaPorcentaje, [])).toBe('bloqueada');
  });

  it('disponible con requisitoPorcentaje al superar el 70%', () => {
    // x(6) + y(8) = 14 créditos = 70% de 20 → disponible
    expect(estado('vinc', mapaPorcentaje, ['x', 'y'])).toBe('disponible');
  });
});

// ===== relacionadas =====
describe('relacionadas', () => {
  it('devuelve requisitos directos y materias que abre', () => {
    const rel = relacionadas('b', mapaSimple);
    expect(rel.requisitos).toEqual(['a']);
    expect(rel.abre).toEqual(['c']);
  });

  it('materia sin requisitos tiene requisitos vacíos', () => {
    const rel = relacionadas('a', mapaSimple);
    expect(rel.requisitos).toEqual([]);
    expect(rel.abre).toContain('b');
  });
});

// ===== resumen =====
describe('resumen', () => {
  it('cuenta materias y créditos aprobados', () => {
    const r = resumen(mapaSimple, ['a', 'b']);
    expect(r.materias).toBe(2);
    expect(r.creditos).toBe(12);
    expect(r.porcentaje).toBe(60); // 12/20 * 100
  });

  it('alcanzaHito70 es true cuando >= 70%', () => {
    // 14/20 = 70%
    const r = resumen(mapaSimple, ['a', 'b', 'c', 'd']);
    expect(r.creditos).toBe(20);
    expect(r.alcanzaHito70).toBe(true);
  });

  it('alcanzaHito70 es false cuando < 70%', () => {
    const r = resumen(mapaSimple, ['a']);
    expect(r.alcanzaHito70).toBe(false);
  });
});

// ===== normalizar =====
describe('normalizar', () => {
  it('quita acentos y pasa a minúsculas (sin sufijos especiales)', () => {
    expect(normalizar('Inglés I')).toBe('ingles i');
  });

  it('elimina la frase "con aplicaciones"', () => {
    expect(normalizar('Cálculo Diferencial con Aplicaciones')).toBe('calculo diferencial');
  });

  it('elimina "y sus aplicaciones"', () => {
    expect(normalizar('Estructuras de Datos y sus Aplicaciones')).toBe('estructuras de datos');
  });

  it('elimina la palabra "aplicada" al final', () => {
    expect(normalizar('Álgebra Superior Aplicada')).toBe('algebra superior');
  });
});
