// src/mapaUI.js — UI del mapa curricular (sin lógica de negocio)
import mapaData from '../public/data/mapa_ICC.json';
import { estado, relacionadas, resumen, normalizar } from './mapa.js';

// ===== Estado =====
let aprobadas = [];
let seccionesNombres = new Set(); // nombres normalizados con secciones en Otoño 2026
let onAddMateriaCallback = null;  // callback para agregar al generador de horarios
let nombreOriginalMap = new Map(); // nombre normalizado → nombre original en secciones.json

// ===== Colores por área =====
const AREA_COLOR = {
  'obligatoria':      { bg: 'var(--surface)', border: 'var(--border)', text: 'var(--text)' },
  'ingles':           { bg: '#eff6ff', border: '#3b82f6', text: '#1e40af' },
  'formacion-general':{ bg: '#faf5ff', border: '#8b5cf6', text: '#6d28d9' },
  'optativa':         { bg: '#fff7ed', border: '#f97316', text: '#9a3412' },
  'practica':         { bg: '#f0fdf4', border: '#10b981', text: '#065f46' },
};

// ===== Persistencia localStorage =====
function cargarAprobadas() {
  try {
    return JSON.parse(localStorage.getItem('aprobadasMapa') || '[]');
  } catch {
    return [];
  }
}

function guardarAprobadas() {
  try {
    localStorage.setItem('aprobadasMapa', JSON.stringify(aprobadas));
  } catch {
    // sin espacio / modo privado: ignorar
  }
}

// ===== Inicialización pública =====
/**
 * @param {Object} opts
 * @param {string[]} opts.seccionesNormalizadas - nombres normalizados de secciones disponibles
 * @param {Map} opts.nombreOriginalMap - normed → nombre original
 * @param {Function} opts.onAddMateria - callback(nombreOriginal) al agregar al generador
 */
export function initMapaUI({ seccionesNormalizadas = [], nombreOriginalMap: nom = new Map(), onAddMateria } = {}) {
  aprobadas = cargarAprobadas();
  seccionesNombres = new Set(seccionesNormalizadas);
  nombreOriginalMap = nom;
  onAddMateriaCallback = onAddMateria || null;
  renderMapa();
}

// ===== Render principal =====
function renderMapa() {
  const container = document.getElementById('tab-mapa');
  if (!container) return;

  const r = resumen(mapaData, aprobadas);

  container.innerHTML = '';

  // --- Encabezado de resumen ---
  const header = document.createElement('div');
  header.className = 'mapa-header';
  header.innerHTML = `
    <span class="mapa-stat">${r.materias} de 49 materias · ${r.creditos} créditos · ${r.porcentaje}%</span>
    <span class="mapa-hito ${r.alcanzaHito70 ? 'alcanzado' : 'pendiente'}">
      ${r.alcanzaHito70 ? '✓' : '🔒'} Vinculación (70%)
    </span>
  `;
  container.appendChild(header);

  // --- Tabla de semestres ---
  const tableWrap = document.createElement('div');
  tableWrap.className = 'mapa-scroll';

  const table = document.createElement('div');
  table.className = 'mapa-grid';

  // Bandas de nivel
  const bandas = document.createElement('div');
  bandas.className = 'mapa-bandas';
  bandas.innerHTML = `
    <div class="mapa-banda basico" style="grid-column: 1 / 5">Nivel básico · 126 créditos<br><small>Semestres 1–4</small></div>
    <div class="mapa-banda formativo" style="grid-column: 5 / 10">Nivel formativo · 161 créditos<br><small>Semestres 5–9</small></div>
  `;
  table.appendChild(bandas);

  // Encabezados de semestre
  const headers = document.createElement('div');
  headers.className = 'mapa-semestre-headers';
  for (let s = 1; s <= 9; s++) {
    const h = document.createElement('div');
    h.className = 'mapa-sem-header';
    h.textContent = `Semestre ${s}`;
    headers.appendChild(h);
  }
  table.appendChild(headers);

  // Columnas de materias
  const cols = document.createElement('div');
  cols.className = 'mapa-cols';

  for (let sem = 1; sem <= 9; sem++) {
    const col = document.createElement('div');
    col.className = 'mapa-col';
    const materiasEnSem = mapaData.materias.filter((m) => m.semestre === sem);
    for (const mat of materiasEnSem) {
      col.appendChild(crearBotonMateria(mat));
    }
    cols.appendChild(col);
  }

  table.appendChild(cols);
  tableWrap.appendChild(table);
  container.appendChild(tableWrap);
}

// ===== Botón de materia =====
function crearBotonMateria(mat) {
  const est = estado(mat.id, mapaData, aprobadas);
  const color = AREA_COLOR[mat.area] || AREA_COLOR['obligatoria'];
  const normed = normalizar(mat.nombre);
  const tieneSeccion = seccionesNombres.has(normed);

  const btn = document.createElement('button');
  btn.className = `mapa-materia ${est}`;
  btn.dataset.id = mat.id;
  btn.setAttribute('aria-pressed', est === 'aprobada' ? 'true' : 'false');
  btn.setAttribute('aria-label', mat.nombre);

  // Estilos por área y estado
  applyBtnStyle(btn, mat, est, color);

  // Contenido interno
  const nombre = document.createElement('span');
  nombre.className = 'mat-nombre';
  nombre.textContent = mat.nombre + (mat.verificar ? '' : '');
  btn.appendChild(nombre);

  if (mat.verificar) {
    const asterisco = document.createElement('sup');
    asterisco.className = 'mat-verificar';
    asterisco.textContent = '*';
    asterisco.title = 'Requisito por validar';
    btn.appendChild(asterisco);
  }

  const creds = document.createElement('span');
  creds.className = 'mat-creditos';
  creds.textContent = `${mat.creditos} cr`;
  btn.appendChild(creds);

  // Punto de "se ofrece este periodo"
  if (tieneSeccion) {
    const dot = document.createElement('span');
    dot.className = 'mat-ofrecida';
    dot.title = 'Se ofrece en Otoño 2026';
    btn.appendChild(dot);
  }

  // Botón "+" para agregar al generador (solo si hay sección disponible)
  if (tieneSeccion && onAddMateriaCallback) {
    const addBtn = document.createElement('button');
    addBtn.className = 'mat-add-btn';
    addBtn.textContent = '+';
    addBtn.title = 'Agregar al generador de horarios';
    addBtn.setAttribute('aria-label', `Agregar ${mat.nombre} al generador`);
    addBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const nombreOrig = nombreOriginalMap.get(normed) || mat.nombre;
      onAddMateriaCallback(nombreOrig);
    });
    btn.appendChild(addBtn);
  }

  // Clic: toggle aprobada
  btn.addEventListener('click', () => {
    if (aprobadas.includes(mat.id)) {
      aprobadas = aprobadas.filter((a) => a !== mat.id);
    } else {
      aprobadas.push(mat.id);
    }
    guardarAprobadas();
    window.dispatchEvent(new CustomEvent('aprobadas-cambiaron'));
    renderMapa();
  });

  // Hover: resaltar relacionadas
  btn.addEventListener('mouseenter', () => highlightRelacionadas(mat.id, true));
  btn.addEventListener('mouseleave', () => highlightRelacionadas(mat.id, false));
  btn.addEventListener('focus', () => highlightRelacionadas(mat.id, true));
  btn.addEventListener('blur', () => highlightRelacionadas(mat.id, false));

  return btn;
}

function applyBtnStyle(btn, mat, est, color) {
  if (est === 'aprobada') {
    btn.style.background = '#d1fae5';
    btn.style.borderColor = '#10b981';
    btn.style.color = '#065f46';
    btn.style.textDecoration = 'line-through';
    btn.style.opacity = '1';
  } else if (est === 'disponible') {
    btn.style.background = color.bg;
    btn.style.borderColor = color.border;
    btn.style.color = color.text;
    btn.style.textDecoration = 'none';
    btn.style.opacity = '1';
  } else {
    // bloqueada
    btn.style.background = '#f3f4f6';
    btn.style.borderColor = '#d1d5db';
    btn.style.color = '#9ca3af';
    btn.style.textDecoration = 'none';
    btn.style.opacity = '0.7';
  }
}

// ===== Highlight de relacionadas =====
function highlightRelacionadas(id, activar) {
  const { requisitos, abre } = relacionadas(id, mapaData);
  const relacionadosSet = new Set([...requisitos, ...abre, id]);

  document.querySelectorAll('.mapa-materia').forEach((btn) => {
    const bid = btn.dataset.id;
    if (!activar) {
      btn.classList.remove('rel-highlight', 'rel-dim');
    } else if (relacionadosSet.has(bid)) {
      btn.classList.add('rel-highlight');
      btn.classList.remove('rel-dim');
    } else {
      btn.classList.add('rel-dim');
      btn.classList.remove('rel-highlight');
    }
  });
}
