// scheduler.js — lógica pura: sin DOM, sin fetch, sin efectos secundarios

/**
 * Determina si dos secciones se solapan en tiempo y día.
 * @param {{ dias: string[], inicio: number, fin: number }} a
 * @param {{ dias: string[], inicio: number, fin: number }} b
 * @returns {boolean}
 */
export function chocan(a, b) {
  // Si hay bloques reales por día, compara bloque contra bloque (más preciso)
  if (Array.isArray(a.bloques) && Array.isArray(b.bloques) && a.bloques.length && b.bloques.length) {
    return a.bloques.some((p) =>
      b.bloques.some((q) => p.dia === q.dia && p.inicio < q.fin && q.inicio < p.fin)
    );
  }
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
export function generarHorarios(materiasElegidas, secciones, limite = 200, prefs = {}) {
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
  return resultados.sort((a, b) => puntuar(a, prefs) - puntuar(b, prefs));
}

/**
 * Calcula la puntuación de un horario considerando preferencias opcionales.
 * Menor es mejor.
 * @param {Seccion[]} horario
 * @param {{ noTemprano?: boolean, diasLibres?: boolean, sinHuecos?: boolean }} [prefs]
 * @returns {number}
 */
export function puntuar(horario, prefs = {}) {
  if (horario.length === 0) return 0;

  let puntuacion = 0;

  const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S'];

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

    // Día con una sola clase: penalizar (criterio base)
    if (bloques.length === 1) puntuacion += 10;

    // Horas muertas entre clases: -1 por cada 60 min de hueco
    for (let i = 1; i < bloques.length; i++) {
      const hueco = bloques[i].inicio - bloques[i - 1].fin;
      if (hueco > 0) {
        if (prefs.sinHuecos) {
          puntuacion -= Math.floor(hueco / 60);
        } else {
          puntuacion += hueco; // comportamiento original
        }
      }
    }

    // Inicio antes de 07:30 (450 min): penalización base
    if (bloques[0].inicio < 450) puntuacion += 20;

    // prefs.noTemprano: -10 por cada clase que empiece antes de 08:00 (480 min)
    if (prefs.noTemprano) {
      for (const bloque of bloques) {
        if (bloque.inicio < 480) puntuacion -= 10;
      }
    }
  }

  // prefs.diasLibres: +15 por cada día de la semana sin clases
  if (prefs.diasLibres) {
    const diasConClase = porDia.size;
    const diasLibres = DIAS_SEMANA.length - diasConClase;
    puntuacion += diasLibres * 15;
  }

  return puntuacion;
}

/**
 * Si no caben todas las materias sin choques, busca los horarios que incluyan
 * el MAYOR número posible de ellas. Devuelve también qué materias quedaron fuera.
 * @returns {{ horarios: Seccion[][], incluidas: number, fuera: string[][] }}
 */
export function mejorParcial(materiasElegidas, secciones, limite = 50, prefs = {}) {
  const candidatos = materiasElegidas.map((m) => secciones.filter((s) => s.materia === m));
  let mejor = 0;
  let resultados = [];
  let pasos = 0;
  function bt(i, actual, omitidas) {
    if (++pasos > 200000) return;
    // poda: aunque metiera todas las restantes no supera al mejor
    if (actual.length + (materiasElegidas.length - i) < mejor) return;
    if (i === materiasElegidas.length) {
      if (actual.length > mejor) { mejor = actual.length; resultados = []; }
      if (actual.length === mejor && resultados.length < limite) {
        resultados.push({ horario: [...actual], fuera: [...omitidas] });
      }
      return;
    }
    for (const sec of candidatos[i]) {
      if (!actual.some((s) => chocan(s, sec))) {
        actual.push(sec);
        bt(i + 1, actual, omitidas);
        actual.pop();
      }
    }
    omitidas.push(materiasElegidas[i]);
    bt(i + 1, actual, omitidas);
    omitidas.pop();
  }
  bt(0, [], []);
  resultados.sort((a, b) => puntuar(a.horario, prefs) - puntuar(b.horario, prefs));
  return {
    horarios: resultados.map((r) => r.horario),
    incluidas: mejor,
    fuera: resultados.map((r) => r.fuera),
  };
}