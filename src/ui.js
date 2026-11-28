// Punto de entrada de la UI — sin lógica de negocio

const statusEl = document.getElementById('status');

fetch('./data/secciones.json')
  .then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  })
  .then((data) => {
    const total = Array.isArray(data.secciones) ? data.secciones.length : 0;
    statusEl.textContent = `Total de secciones disponibles: ${total}`;
  })
  .catch((err) => {
    statusEl.textContent = `Error al cargar secciones: ${err.message}`;
  });
