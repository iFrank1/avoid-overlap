// src/mapa.js — lógica pura del mapa curricular (sin DOM)

/**
 * Devuelve el estado de una materia.
 * @param {string} id
 * @param {Object} mapa - objeto mapa_ICC.json
 * @param {string[]} aprobadas - array de ids aprobados
 * @returns {"aprobada"|"disponible"|"bloqueada"}
 */
export function estado(id, mapa, aprobadas) {
  if (aprobadas.includes(id)) return 'aprobada';
  const materia = mapa.materias.find((m) => m.id === id);
  if (!materia) return 'bloqueada';
  const cumple = materia.requisitos.every((req) => aprobadas.includes(req));
  if (!cumple) return 'bloqueada';
  if (materia.requisitoPorcentaje != null) {
    const { creditos } = resumen(mapa, aprobadas);
    if (creditos < mapa.creditos.totalMin * (materia.requisitoPorcentaje / 100)) return 'bloqueada';
  }
  return 'disponible';
}

/**
 * Devuelve requisitos directos de id y materias que se abren al aprobar id.
 * @param {string} id
 * @param {Object} mapa
 * @returns {{ requisitos: string[], abre: string[] }}
 */
export function relacionadas(id, mapa) {
  const materia = mapa.materias.find((m) => m.id === id);
  const requisitos = materia ? materia.requisitos.slice() : [];
  const abre = mapa.materias
    .filter((m) => m.requisitos.includes(id))
    .map((m) => m.id);
  return { requisitos, abre };
}

/**
 * Resumen de avance sobre créditos totales mínimos.
 * @param {Object} mapa
 * @param {string[]} aprobadas
 * @returns {{ materias: number, creditos: number, porcentaje: number, alcanzaHito70: boolean }}
 */
export function resumen(mapa, aprobadas) {
  const aprobSet = new Set(aprobadas);
  let creditos = 0;
  let materias = 0;
  for (const m of mapa.materias) {
    if (aprobSet.has(m.id)) {
      creditos += m.creditos;
      materias++;
    }
  }
  const totalMin = mapa.creditos.totalMin;
  const porcentaje = Math.round((creditos / totalMin) * 100);
  const alcanzaHito70 = creditos >= totalMin * 0.7;
  return { materias, creditos, porcentaje, alcanzaHito70 };
}

/**
 * Normaliza un nombre de materia para enlace con secciones.json:
 * minúsculas, sin acentos, sin "con aplicaciones", "y sus aplicaciones", "aplicada".
 * @param {string} nombre
 * @returns {string}
 */
export function normalizar(nombre) {
  return nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')     // quitar diacríticos
    .replace(/\s+con aplicaciones/g, '') // "con aplicaciones"
    .replace(/\s+y sus aplicaciones/g, '')// "y sus aplicaciones"
    .replace(/\s+aplicada/g, '')          // "aplicada" al final
    .replace(/\s{2,}/g, ' ')
    .trim();
}
