// scheduler.js — lógica pura: sin DOM, sin fetch, sin efectos secundarios

/**
 * Determina si dos secciones se solapan en tiempo y día.
 * @param {{ dias: string[], inicio: number, fin: number }} a
 * @param {{ dias: string[], inicio: number, fin: number }} b
 * @returns {boolean}
 */
export function chocan(a, b) {
  const comparteDia = a.dias.some((d) => b.dias.includes(d));
  if (!comparteDia) return false;
  // Solapan si inicio < fin del otro Y fin > inicio del otro
  return a.inicio < b.fin && a.fin > b.inicio;
}

/**
 * Genera todas las combinaciones de secciones sin traslape.
 * @param {string[]} materiasElegidas
 * @param {Seccion[]} secciones
 * @param {number} limite
 * @returns {Seccion[][]}
 */
export function generarHorarios(materiasElegidas, secciones, limite = 200) {
  if (materiasElegidas.length === 0) return [[]];

  // Agrupar por materia, filtrar sólo las elegidas
  const candidatosPorMateria = materiasElegidas.map((materia) =>
    secciones.filter((s) => s.materia === materia)
  );

  // Si alguna materia no tiene secciones no hay combinaciones posibles
  if (candidatosPorMateria.some((c) => c.length === 0)) return [];

  const resultados = [];

  function backtrack(indice, horarioActual) {
    if (resultados.length >= limite) return;
    if (indice === materiasElegidas.length) {
      resultados.push([...horarioActual]);
      return;
    }
    for (const seccion of candidatosPorMateria[indice]) {
      const hayChoque = horarioActual.some((s) => chocan(s, seccion));
      if (!hayChoque) {
        horarioActual.push(seccion);
        backtrack(indice + 1, horarioActual);
        horarioActual.pop();
      }
      if (resultados.length >= limite) return;
    }
  }

  backtrack(0, []);
  return resultados.sort((a, b) => puntuar(a) - puntuar(b));
}

/**
 * Calcula la penalización de un horario. Menor es mejor.
 * Criterios: huecos entre clases, días con una sola clase, inicio antes de 07:30 (450 min).
 * @param {Seccion[]} horario
 * @returns {number}
 */
export function puntuar(horario) {
  if (horario.length === 0) return 0;

  let penalizacion = 0;

  // Agrupar secciones por día
  const porDia = new Map();
  for (const sec of horario) {
    for (const dia of sec.dias) {
      if (!porDia.has(dia)) porDia.set(dia, []);
      porDia.get(dia).push(sec);
    }
  }

  for (const [, bloques] of porDia) {
    // Ordenar por inicio
    bloques.sort((a, b) => a.inicio - b.inicio);

    // Día con una sola clase: penalizar
    if (bloques.length === 1) penalizacion += 10;

    // Sumar huecos entre clases consecutivas
    for (let i = 1; i < bloques.length; i++) {
      const hueco = bloques[i].inicio - bloques[i - 1].fin;
      if (hueco > 0) penalizacion += hueco;
    }

    // Inicio antes de 07:30 (450 min)
    if (bloques[0].inicio < 450) penalizacion += 20;
  }

  return penalizacion;
}
