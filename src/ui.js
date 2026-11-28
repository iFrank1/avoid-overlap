// ui.js — interacción DOM, sin lógica de negocio
import { generarHorarios, mejorParcial } from './scheduler.js';
let parcial = null; // { incluidas, fuera } cuando no caben todas
import { disponibles, avance, excedeCreditos, cargarAprobadas, guardarAprobadas } from './trayectoria.js';
import { initMapaUI } from './mapaUI.js';
import { normalizar, estado as estadoMapa } from './mapa.js';
import mapaICC from '../public/data/mapa_ICC.json';

// ===== Constantes =====
// En el PDF oficial de la FCC, miércoles = 'A'
const DAYS = ['L', 'M', 'A', 'J', 'V', 'S'];
const DAY_LABEL = { L: 'Lun', M: 'Mar', A: 'Mié', J: 'Jue', V: 'Vie', S: 'Sáb' };
const START_MIN = 420;  // 07:00
const END_MIN = 1260;   // 21:00
const SLOT_MIN = 30;    // cada fila = 30 min
const TOTAL_SLOTS = (END_MIN - START_MIN) / SLOT_MIN; // 28 filas
const SLOT_PX = 20;     // altura de cada slot en px

const COLORS = [0,1,2,3,4,5,6,7,8,9,10,11];

// ===== Estado =====
let allSecciones = [];    // secciones crudas del JSON
let normedSecciones = []; // secciones normalizadas para scheduler
let metaData = {};        // periodo, fuente
let selectedCareer = 'CCO';
let selectedMaterias = []; // nombres de materias elegidas
let materiaColorMap = {};  // materia → índice de color
let colorCounter = 0;
let horarios = [];        // resultados de generarHorarios
let currentIdx = 0;       // índice del horario visible

// Trayectoria
let planICC = null;       // datos de plan_ICC.json
let aprobadas = [];       // claves aprobadas por el estudiante

// ===== Referencias DOM =====
const careerTabsEl = document.getElementById('career-tabs');
const subjectInput = document.getElementById('subject-input');
const suggestionsEl = document.getElementById('suggestions');
const chipsWrap = document.getElementById('chips-wrap');
const chipsEmpty = document.getElementById('chips-empty');
const btnGenerate = document.getElementById('btn-generate');
const resultsSection = document.getElementById('results-section');
const resultsCount = document.getElementById('results-count');
const navLabel = document.getElementById('nav-label');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const weekGrid = document.getElementById('week-grid');
const nrcList = document.getElementById('nrc-list');
const btnCopy = document.getElementById('btn-copy');
const appFooter = document.getElementById('app-footer');
const prefNoTemprano = document.getElementById('pref-no-temprano');
const prefDiasLibres = document.getElementById('pref-dias-libres');
const prefSinHuecos = document.getElementById('pref-sin-huecos');

// Trayectoria DOM
const appTabsEl = document.getElementById('app-tabs');
const tabHorarios = document.getElementById('tab-horarios');
const tabTrayectoria = document.getElementById('tab-trayectoria');
const tabMapa = document.getElementById('tab-mapa');
const progressBar = document.getElementById('progress-bar');
const progressInfo = document.getElementById('progress-info');
const hitosWrap = document.getElementById('hitos-wrap');
const creditosWarning = document.getElementById('creditos-warning');
const trayectoriaSemestres = document.getElementById('trayectoria-semestres');

// ===== Helpers =====

/** Convierte minutos desde medianoche → "HH:MM" */
function minToHHMM(min) {
  const h = String(Math.floor(min / 60)).padStart(2, '0');
  const m = String(min % 60).padStart(2, '0');
  return `${h}:${m}`;
}

/** Normaliza una sección cruda (con bloques[]) al formato que espera scheduler */
function normalizarSeccion(sec) {
  const dias = [...new Set(sec.bloques.map((b) => b.dia))];
  const inicio = Math.min(...sec.bloques.map((b) => b.inicio));
  const fin = Math.max(...sec.bloques.map((b) => b.fin));
  return { ...sec, dias, inicio, fin };
}

/** Devuelve materias únicas de las secciones del carrera activa, ordenadas */
function materiasDeCarrera(career) {
  const set = new Set(
    allSecciones
      .filter((s) => s.programas && s.programas.includes(career))
      .map((s) => s.materia)
  );
  return [...set].sort();
}

/** Asigna un índice de color a una materia nueva */
function colorIdx(materia) {
  if (!(materia in materiaColorMap)) {
    materiaColorMap[materia] = COLORS[colorCounter % COLORS.length];
    colorCounter++;
  }
  return materiaColorMap[materia];
}

// ===== Carga inicial =====
const fetchPlan = fetch('./data/plan_ICC.json')
  .then((r) => (r.ok ? r.json() : null))
  .catch(() => null);

Promise.all([
  fetch('./data/secciones.json').then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }),
  fetchPlan,
]).then(([secData, planData]) => {
  allSecciones = secData.secciones || [];
  normedSecciones = allSecciones.map(normalizarSeccion);
  metaData = { periodo: secData.periodo, fuente: secData.fuente, campus: secData.campus };
  planICC = planData;  // null si no existe
  aprobadas = cargarAprobadas();
  renderFooter();
  try {
    renderTrayectoria();
  } catch (e) {
    // Si plan_ICC.json tiene otro formato, la app de horarios sigue funcionando
    console.error('Trayectoria:', e);
    planICC = null;
    document.querySelector('.app-tab[data-tab="trayectoria"]')?.classList.add('hidden');
  }
  // Inicializar mapa curricular
  try {
    const normedMap = new Map();
    for (const sec of allSecciones) {
      const normed = normalizar(sec.materia);
      if (!normedMap.has(normed)) normedMap.set(normed, sec.materia);
    }
    initMapaUI({
      seccionesNormalizadas: Array.from(normedMap.keys()),
      nombreOriginalMap: normedMap,
      onAddMateria: (nombre) => addMateria(nombre),
    });
  } catch (e) {
    console.error('MapaUI:', e);
  }
}).catch((err) => {
  document.getElementById('app').innerHTML =
    `<p class="status-msg">Error al cargar datos: ${err.message}</p>`;
});

// Cuando el mapa cambia aprobadas, refrescar sugerencias del buscador
window.addEventListener('aprobadas-cambiaron', () => {
  const q = subjectInput.value.trim().toLowerCase();
  if (!q) return;
  const materias = materiasDeCarrera(selectedCareer);
  const trayInfo = materiasDisponiblesICC();
  const matches = materias
    .filter((m) => m.toLowerCase().includes(q) && !selectedMaterias.includes(m))
    .slice(0, 14);
  renderSuggestions(matches, trayInfo);
});

// ===== Footer =====
function renderFooter() {
  appFooter.innerHTML =
    `Datos: <a href="${metaData.fuente}" target="_blank" rel="noopener">Oferta oficial FCC-BUAP</a> · ${metaData.periodo} · ${metaData.campus}`;
  // Ocultar pestaña de trayectoria si no hay plan cargado
  if (!planICC) {
    const btnTray = document.querySelector('.app-tab[data-tab="trayectoria"]');
    if (btnTray) btnTray.classList.add('hidden');
  }
}

// ===== Pestañas principales =====
appTabsEl.addEventListener('click', (e) => {
  const tab = e.target.closest('.app-tab');
  if (!tab) return;
  document.querySelectorAll('.app-tab').forEach((t) => t.classList.remove('active'));
  tab.classList.add('active');
  const name = tab.dataset.tab;
  tabHorarios.classList.toggle('hidden', name !== 'horarios');
  tabTrayectoria.classList.toggle('hidden', name !== 'trayectoria');
  tabMapa.classList.toggle('hidden', name !== 'mapa');
});

// ===== Selector de carrera =====
careerTabsEl.addEventListener('click', (e) => {
  const tab = e.target.closest('.career-tab');
  if (!tab) return;
  selectedCareer = tab.dataset.career;
  document.querySelectorAll('.career-tab').forEach((t) => t.classList.remove('active'));
  tab.classList.add('active');
  // Limpiar materias que ya no pertenecen a la nueva carrera
  const validas = new Set(materiasDeCarrera(selectedCareer));
  selectedMaterias = selectedMaterias.filter((m) => validas.has(m));
  renderChips();
  hideSuggestions();
  subjectInput.value = '';
});

// ===== Buscador =====

/** Lee las aprobadas del mapa desde localStorage */
function cargarAprobadasMapa() {
  try {
    return JSON.parse(localStorage.getItem('aprobadasMapa') || '[]');
  } catch {
    return [];
  }
}

/** Devuelve info de candados del mapa para ICC */
function materiasDisponiblesICC() {
  if (selectedCareer !== 'ICC') return null;
  const aprobadasMapa = cargarAprobadasMapa();
  return { aprobadasMapa };
}

subjectInput.addEventListener('input', () => {
  const q = subjectInput.value.trim().toLowerCase();
  if (!q) { hideSuggestions(); return; }
  const materias = materiasDeCarrera(selectedCareer);
  const trayInfo = materiasDisponiblesICC();

  const matches = materias
    .filter((m) => m.toLowerCase().includes(q) && !selectedMaterias.includes(m))
    .slice(0, 14);

  renderSuggestions(matches, trayInfo);
});

subjectInput.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') hideSuggestions();
  if (e.key === 'Enter') {
    const focused = suggestionsEl.querySelector('.focused');
    if (focused) addMateria(focused.dataset.materia);
  }
  if (e.key === 'ArrowDown') moveFocus(1);
  if (e.key === 'ArrowUp') moveFocus(-1);
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-wrap')) hideSuggestions();
});

function moveFocus(dir) {
  const items = [...suggestionsEl.querySelectorAll('.suggestion-item')];
  if (!items.length) return;
  const focused = suggestionsEl.querySelector('.focused');
  let idx = focused ? items.indexOf(focused) + dir : (dir > 0 ? 0 : items.length - 1);
  idx = Math.max(0, Math.min(items.length - 1, idx));
  items.forEach((el) => el.classList.remove('focused'));
  items[idx].classList.add('focused');
  items[idx].scrollIntoView({ block: 'nearest' });
}

function renderSuggestions(materias, trayInfo = null) {
  if (!materias.length) { hideSuggestions(); return; }
  suggestionsEl.innerHTML = materias.map((m) => {
    if (trayInfo) {
      // Buscar la materia en el mapa por nombre normalizado
      const normedM = normalizar(m);
      const entradaMapa = mapaICC.materias.find((e) => normalizar(e.nombre) === normedM);
      if (entradaMapa) {
        const est = estadoMapa(entradaMapa.id, mapaICC, trayInfo.aprobadasMapa);
        if (est === 'bloqueada') {
          // Buscar nombre del primer requisito no cumplido (o hito de porcentaje)
          let reqNombre = '';
          if (entradaMapa.requisitoPorcentaje != null) {
            reqNombre = `${entradaMapa.requisitoPorcentaje}% de créditos`;
          } else {
            const reqId = entradaMapa.requisitos.find((r) => !trayInfo.aprobadasMapa.includes(r));
            if (reqId) {
              const reqMat = mapaICC.materias.find((e) => e.id === reqId);
              reqNombre = reqMat ? reqMat.nombre : reqId;
            }
          }
          return `<div class="suggestion-item bloqueada" role="option" data-materia="" aria-disabled="true">` +
            `<span class="lock-icon">🔒</span>${m}` +
            (reqNombre ? `<span class="requisito-hint">· req: ${reqNombre}</span>` : '') +
            `</div>`;
        }
      }
    }
    return `<div class="suggestion-item" role="option" data-materia="${m}">${m}</div>`;
  }).join('');
  suggestionsEl.classList.remove('hidden');
}

suggestionsEl.addEventListener('click', (e) => {
  const item = e.target.closest('.suggestion-item');
  if (item && item.dataset.materia) addMateria(item.dataset.materia);
});

function hideSuggestions() {
  suggestionsEl.classList.add('hidden');
  suggestionsEl.innerHTML = '';
}

// ===== Chips =====
function addMateria(materia) {
  if (!materia || selectedMaterias.includes(materia)) return;
  selectedMaterias.push(materia);
  colorIdx(materia); // asignar color
  renderChips();
  subjectInput.value = '';
  hideSuggestions();
}

function removeMateria(materia) {
  selectedMaterias = selectedMaterias.filter((m) => m !== materia);
  renderChips();
}

function renderChips() {
  // Limpiar todo excepto el span de vacío
  chipsWrap.innerHTML = '';
  if (selectedMaterias.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'status-msg';
    empty.id = 'chips-empty';
    empty.textContent = 'Ninguna materia elegida aún';
    chipsWrap.appendChild(empty);
    btnGenerate.disabled = true;
    return;
  }
  selectedMaterias.forEach((m) => {
    const ci = colorIdx(m);
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.style.background = `var(--c${ci}t)`;
    chip.style.color = `var(--c${ci})`;
    chip.innerHTML =
      `${m}<button class="chip-remove" aria-label="Quitar ${m}" data-materia="${m}">×</button>`;
    chipsWrap.appendChild(chip);
  });
  btnGenerate.disabled = false;
}

chipsWrap.addEventListener('click', (e) => {
  const btn = e.target.closest('.chip-remove');
  if (btn) removeMateria(btn.dataset.materia);
});

// ===== Generar horarios =====
btnGenerate.addEventListener('click', () => {
  const secciones = normedSecciones.filter(
    (s) => s.programas && s.programas.includes(selectedCareer)
  );
  const prefs = {
    noTemprano: prefNoTemprano.checked,
    diasLibres: prefDiasLibres.checked,
    sinHuecos: prefSinHuecos.checked,
  };
  horarios = generarHorarios(selectedMaterias, secciones, 200, prefs);
  parcial = null;
  if (horarios.length === 0 && selectedMaterias.length > 1) {
    const r = mejorParcial(selectedMaterias, secciones, 50, prefs);
    if (r.incluidas > 0) {
      horarios = r.horarios;
      parcial = { incluidas: r.incluidas, fuera: r.fuera };
    }
  }
  currentIdx = 0;
  renderResults();
});

// ===== Renderizar resultados =====
function renderResults() {
  if (horarios.length === 0) {
    resultsCount.textContent = '0 horarios sin choques';
    resultsSection.classList.remove('hidden');
    weekGrid.innerHTML = '<p class="status-msg" style="grid-column:1/-1;padding:1.5rem">No se encontraron combinaciones sin traslapes.</p>';
    nrcList.innerHTML = '';
    btnPrev.disabled = true;
    btnNext.disabled = true;
    navLabel.textContent = '0 / 0';
    return;
  }
  const total = horarios.length;
  resultsCount.textContent = parcial
    ? `No caben las ${selectedMaterias.length} sin choques. Mejor opción: ${parcial.incluidas} de ${selectedMaterias.length} materias (${total} horario${total !== 1 ? 's' : ''}). Queda fuera: ${parcial.fuera[currentIdx].join(', ')}`
    : `${total} horario${total !== 1 ? 's' : ''} sin choques`;
  navLabel.textContent = `${currentIdx + 1} / ${total}`;
  btnPrev.disabled = currentIdx === 0;
  btnNext.disabled = currentIdx === total - 1;
  resultsSection.classList.remove('hidden');
  renderGrid(horarios[currentIdx]);
  renderNRC(horarios[currentIdx]);
}

btnPrev.addEventListener('click', () => { if (currentIdx > 0) { currentIdx--; renderResults(); } });
btnNext.addEventListener('click', () => { if (currentIdx < horarios.length - 1) { currentIdx++; renderResults(); } });

// ===== Cuadrícula semanal =====
function renderGrid(horario) {
  weekGrid.innerHTML = '';

  // Cabecera
  const headerTime = document.createElement('div');
  headerTime.className = 'grid-header';
  weekGrid.appendChild(headerTime);
  DAYS.forEach((d) => {
    const h = document.createElement('div');
    h.className = 'grid-header';
    h.textContent = DAY_LABEL[d];
    weekGrid.appendChild(h);
  });

  // Crear filas de slots (cada slot = SLOT_MIN minutos)
  // Usamos un arreglo de celdas por columna para colocar bloques después
  const cells = {}; // dayKey → array de celdas (una por slot)
  DAYS.forEach((d) => { cells[d] = []; });

  for (let i = 0; i < TOTAL_SLOTS; i++) {
    const slotMin = START_MIN + i * SLOT_MIN;
    // Celda de hora (solo en la hora exacta)
    const timeCell = document.createElement('div');
    timeCell.className = 'time-cell';
    timeCell.style.height = `${SLOT_PX}px`;
    if (slotMin % 60 === 0) {
      timeCell.textContent = minToHHMM(slotMin);
    }
    weekGrid.appendChild(timeCell);

    // Celdas de días
    DAYS.forEach((d) => {
      const cell = document.createElement('div');
      cell.className = 'grid-cell';
      cell.style.height = `${SLOT_PX}px`;
      weekGrid.appendChild(cell);
      cells[d].push({ el: cell, min: slotMin });
    });
  }

  // Colocar bloques de clase
  horario.forEach((sec) => {
    const ci = colorIdx(sec.materia);
    const bg = `var(--c${ci}t)`;
    const color = `var(--c${ci})`;

    // Usar los bloques originales para posicionar exactamente
    const originalSec = allSecciones.find((s) => s.nrc === sec.nrc) || sec;
    const bloques = originalSec.bloques || sec.bloques || [];

    bloques.forEach((bloque) => {
      const colCells = cells[bloque.dia];
      if (!colCells) return;

      const topSlot = Math.round((bloque.inicio - START_MIN) / SLOT_MIN);
      const heightSlots = Math.round((bloque.fin - bloque.inicio) / SLOT_MIN);
      if (topSlot < 0 || topSlot >= TOTAL_SLOTS) return;

      const refCell = colCells[topSlot];
      if (!refCell) return;

      const block = document.createElement('div');
      block.className = 'class-block';
      block.style.background = bg;
      block.style.color = color;
      block.style.top = '1px';
      block.style.height = `${heightSlots * SLOT_PX - 2}px`;
      block.innerHTML =
        `<span>${sec.materia.length > 14 ? sec.materia.slice(0, 13) + '…' : sec.materia}</span>` +
        `<span class="class-block-nrc">${sec.nrc}</span>`;
      refCell.el.appendChild(block);
    });
  });
}

// ===== Caja de NRC =====
function renderNRC(horario) {
  nrcList.innerHTML = horario.map((sec) => {
    const ci = colorIdx(sec.materia);
    return `<div class="nrc-item" style="border-color:var(--c${ci}t)">
      <strong>${sec.nrc}</strong>
      <span>${sec.materia}</span>
    </div>`;
  }).join('');
}

btnCopy.addEventListener('click', () => {
  if (!horarios[currentIdx]) return;
  const text = horarios[currentIdx].map((s) => s.nrc).join('\n');
  navigator.clipboard.writeText(text).then(() => {
    btnCopy.textContent = '¡Copiado!';
    btnCopy.classList.add('copied');
    setTimeout(() => {
      btnCopy.textContent = 'Copiar';
      btnCopy.classList.remove('copied');
    }, 2000);
  });
});

// ===== Trayectoria =====

/** Renderiza toda la pestaña Mi trayectoria */
function renderTrayectoria() {
  if (!planICC) return;
  renderAvance();
  renderSemestres();
}

/** Actualiza barra de avance e hitos */
function renderAvance() {
  const info = avance(planICC, aprobadas);
  progressBar.style.width = `${info.porcentaje}%`;
  progressInfo.textContent = `${info.creditos} créditos · ${info.porcentaje}%`;

  // Hitos
  hitosWrap.innerHTML = '';
  const hitos = Array.isArray(planICC.hitos) ? planICC.hitos : Object.values(planICC.hitos || {});
  const alcanzados = (info.hitos || []).map((h) => (typeof h === 'string' ? h : h.label || h.nombre));
  for (const hito of hitos) {
    const label = hito.label || hito.nombre;
    const pct = hito.porcentaje ?? hito.porcentajeCreditos;
    const badge = document.createElement('span');
    const alcanzado = alcanzados.includes(label);
    badge.className = `hito-badge ${alcanzado ? 'alcanzado' : 'pendiente'}`;
    badge.textContent = `${alcanzado ? '✓' : '○'} ${label} (${pct}%)`;
    hitosWrap.appendChild(badge);
  }

  // Advertencia de créditos si hay materias seleccionadas
  const seleccionClaves = selectedMaterias.flatMap((nombre) => {
    const e = planICC.materias.find((m) => m.nombre === nombre);
    return e ? [e.clave] : [];
  });
  if (seleccionClaves.length > 0 && excedeCreditos(planICC, seleccionClaves)) {
    creditosWarning.classList.remove('hidden');
  } else {
    creditosWarning.classList.add('hidden');
  }
}

/** Renderiza la lista de semestres con checkboxes */
function renderSemestres() {
  if (!planICC) return;
  trayectoriaSemestres.innerHTML = '';

  // Agrupar por semestre
  const porSemestre = new Map();
  for (const m of planICC.materias) {
    const sem = m.semestre ?? 1;
    if (!porSemestre.has(sem)) porSemestre.set(sem, []);
    porSemestre.get(sem).push(m);
  }

  for (const [sem, materias] of [...porSemestre.entries()].sort((a, b) => a[0] - b[0])) {
    const block = document.createElement('div');
    block.className = 'semestre-block';

    const title = document.createElement('div');
    title.className = 'semestre-title';
    title.textContent = `Semestre ${sem}`;
    block.appendChild(title);

    for (const m of materias) {
      const row = document.createElement('div');
      row.className = 'materia-row';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.id = `tray-${m.clave}`;
      cb.checked = aprobadas.includes(m.clave);
      cb.addEventListener('change', () => onAprobadasChange(m.clave, cb.checked));

      const nombre = document.createElement('span');
      nombre.className = 'materia-nombre';
      nombre.textContent = m.nombre;

      const clave = document.createElement('span');
      clave.className = 'materia-clave';
      clave.textContent = m.clave;

      const creds = document.createElement('span');
      creds.className = 'materia-creditos';
      creds.textContent = `${m.creditos} cr`;

      row.appendChild(cb);
      row.appendChild(nombre);
      row.appendChild(clave);
      row.appendChild(creds);
      block.appendChild(row);
    }

    trayectoriaSemestres.appendChild(block);
  }
}

/** Callback al marcar/desmarcar una materia como aprobada */
function onAprobadasChange(clave, checked) {
  if (checked) {
    if (!aprobadas.includes(clave)) aprobadas.push(clave);
  } else {
    aprobadas = aprobadas.filter((c) => c !== clave);
  }
  guardarAprobadas(aprobadas);
  renderAvance();
}