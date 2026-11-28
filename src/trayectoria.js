// trayectoria.js — gestión de trayectoria académica del estudiante
// TODO: implementar persistencia (localStorage) y validación de créditos

/**
 * Carga la trayectoria guardada del estudiante.
 * @returns {{ materiasCursadas: string[], creditosAcumulados: number }}
 */
export function cargarTrayectoria() {
  // TODO: leer de localStorage
}

/**
 * Guarda la trayectoria del estudiante.
 * @param {string[]} materiasCursadas
 * @param {number} creditosAcumulados
 */
export function guardarTrayectoria(materiasCursadas, creditosAcumulados) {
  // TODO: persistir en localStorage
}

/**
 * Verifica si una materia ya fue cursada.
 * @param {string} materia
 * @param {string[]} materiasCursadas
 * @returns {boolean}
 */
export function yaCursada(materia, materiasCursadas) {
  // TODO: implementar
}
