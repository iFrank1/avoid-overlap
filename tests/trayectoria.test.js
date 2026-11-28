import { describe, it, expect } from 'vitest';
import { disponibles, avance, excedeCreditos } from '../src/trayectoria.js';

// --- Plan mínimo para pruebas ---
const plan = {
  totalCreditos: 100,
  maxCreditosSemestre: 30,
  hitos: {
    servicioSocial:      { porcentaje: 70, label: 'Servicio Social' },
    practicaProfesional: { porcentaje: 70, label: 'Práctica Profesional' },
  },
  materias: [
    { clave: 'A', nombre: 'Álgebra', creditos: 10, semestre: 1, requisito: null },
    { clave: 'B', nombre: 'Cálculo', creditos: 10, semestre: 1, requisito: null },
    { clave: 'C', nombre: 'Física',  creditos: 10, semestre: 2, requisito: 'A' },
    { clave: 'D', nombre: 'Redes',   creditos: 10, semestre: 3, requisito: 'C' },
    { clave: 'E', nombre: 'SO',      creditos: 60, semestre: 4, requisito: 'B' },
  ],
};

describe('disponibles', () => {
  it('sin aprobar nada devuelve solo las sin requisito', () => {
    const result = disponibles(plan, []);
    expect(result).toEqual(['A', 'B']);
  });

  it('al aprobar A desbloquea C pero no D', () => {
    const result = disponibles(plan, ['A']);
    // A ya no aparece; C está disponible; D sigue bloqueada (requiere C)
    expect(result).toContain('C');
    expect(result).not.toContain('A');
    expect(result).not.toContain('D');
  });
});

describe('avance', () => {
  it('sin aprobar nada da 0 créditos y 0%', () => {
    const result = avance(plan, []);
    expect(result.creditos).toBe(0);
    expect(result.porcentaje).toBe(0);
    expect(result.hitos).toHaveLength(0);
  });

  it('al aprobar ≥ 70 créditos activa los hitos de Servicio Social y Práctica', () => {
    // A(10)+B(10)+C(10)+D(10)+E(60)=100; tomamos A+B+C+D+E = 100 créditos → 100%
    // Para 70%: necesitamos ≥70 créditos → E=60 + B=10 = 70 → exactamente 70%
    const result = avance(plan, ['B', 'E']); // 10+60=70 → 70%
    expect(result.porcentaje).toBe(70);
    expect(result.hitos).toContain('Servicio Social');
    expect(result.hitos).toContain('Práctica Profesional');
  });
});

describe('excedeCreditos', () => {
  it('selección dentro del límite devuelve false', () => {
    // A(10)+B(10)+C(10) = 30 = maxCreditosSemestre → no excede
    expect(excedeCreditos(plan, ['A', 'B', 'C'])).toBe(false);
  });

  it('selección que supera el límite devuelve true', () => {
    // A(10)+B(10)+C(10)+D(10) = 40 > 30
    expect(excedeCreditos(plan, ['A', 'B', 'C', 'D'])).toBe(true);
  });
});
