// trayectoria.js — gestión de trayectoria académica del estudiante
// Funciones puras: sin DOM, sin fetch, sin efectos secundarios.

/**
 * Devuelve las claves de materias cuyo requisito está cubierto
 * (o no tienen requisito) y que aún no han sido aprobadas.
 * @param {{ materias: Array<{ clave: string, requisito: string|null }> }} plan
 * @param {string[]} aprobadas — claves aprobadas
 * @returns {string[]}
 */
export function disponibles(plan, aprobadas) {
  const aprobSet = new Set(aprobadas);
  return plan.materias
    .filter((m) => {
      if (aprobSet.has(m.clave)) return false; // ya aprobada
      if (m.requisito === null) return true;    // sin requisito
      return aprobSet.has(m.requisito);         // requisito cubierto
    })
    .map((m) => m.clave);
}

/**
 * Calcula créditos acumulados, porcentaje y hitos alcanzados.
 * @param {{ totalCreditos: number, hitos: object, materias: Array<{ clave: string, creditos: number }> }} plan
 * @param {string[]} aprobadas
 * @returns {{ creditos: number, porcentaje: number, hitos: string[] }}
 */
export function avance(plan, aprobadas) {
  const aprobSet = new Set(aprobadas);
  const creditos = plan.materias
    .filter((m) => aprobSet.has(m.clave))
    .reduce((acc, m) => acc + m.creditos, 0);

  const porcentaje = plan.totalCreditos > 0
    ? Math.round((creditos / plan.totalCreditos) * 100)
    : 0;

  const hitosAlcanzados = [];
  for (const [, hito] of Object.entries(plan.hitos)) {
    if (porcentaje >= hito.porcentaje) {
      hitosAlcanzados.push(hito.label);
    }
  }

  return { creditos, porcentaje, hitos: hitosAlcanzados };
}

/**
 * Verifica si la selección de materias supera el máximo de créditos por semestre.
 * @param {{ maxCreditosSemestre: number, materias: Array<{ clave: string, creditos: number }> }} plan
 * @param {string[]} seleccion — claves de materias seleccionadas
 * @returns {boolean} true si excede el límite
 */
export function excedeCreditos(plan, seleccion) {
  const selSet = new Set(seleccion);
  const total = plan.materias
    .filter((m) => selSet.has(m.clave))
    .reduce((acc, m) => acc + m.creditos, 0);
  return total > plan.maxCreditosSemestre;
}

/**
 * Carga las materias aprobadas desde localStorage.
 * @returns {string[]}
 */
export function cargarAprobadas() {
  try {
    const raw = localStorage.getItem('trayectoria_aprobadas');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Guarda las materias aprobadas en localStorage.
 * @param {string[]} aprobadas
 */
export function guardarAprobadas(aprobadas) {
  try {
    localStorage.setItem('trayectoria_aprobadas', JSON.stringify(aprobadas));
  } catch {
    // localStorage no disponible (modo privado u otros)
  }
}
