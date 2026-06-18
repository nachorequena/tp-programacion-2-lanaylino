/**
 * catalogo.js — Lógica del catálogo público (index.html).
 *
 * Carga los productos con obtenerProductos y los pinta en una grilla de product-cards.
 * Filtros (sin recargar): género y categoría se derivan del propio listado; los colores
 * se cargan aparte con obtenerDatosProducto de cada producto (cacheados) y se aplican
 * sobre la grilla. El estado de filtros se refleja en el query string de la URL.
 *
 * Sin sesión: marcar favorito abre el auth-modal. "Elegir" lleva al detalle del producto.
 */
import { productosApi } from '../api/productos.api.js';
import { favoritosApi } from '../api/favoritos.api.js';
import { createProductCard } from '../components/product-card.js';
import { openAuthModal } from '../components/auth-modal.js';
import { isLogged, getUser } from '../components/auth-guard.js';
import { toast } from '../components/toast.js';
import { uniq, capitalize, escapeHTML } from '../utils/format.js';

// Mapa de nombre de color -> hex, para pintar el "swatch" de los filtros de color.
// Si un color no está acá, se usa un tono neutro de la paleta.
const COLOR_HEX = {
  rojo: '#C44A4A', azul: '#3B5BAA', negro: '#1F1B18', blanco: '#F7F1E8',
  verde: '#4F7A55', amarillo: '#D9B144', rosa: '#D88AAB', gris: '#9A938B',
  marrón: '#8B6B4F', marron: '#8B6B4F', beige: '#E9DDCF', crudo: '#EDE1D0',
  violeta: '#7E5BAB', naranja: '#D87A4A', celeste: '#8AB4D9', bordo: '#7A2A2A',
  camel: '#C9A77D', verdeagua: '#7CC2B6',
};

// Estado de la página de catálogo.
const state = {
  products: [],                              // listado de productos (obtenerProductos)
  filters: { q: '', genero: '', categoria: '', color: '' }, // filtros activos
  favoritos: new Set(),                      // IDs de productos en favoritos del usuario
  colorByProduct: new Map(),                 // idProducto -> colores (se carga aparte)
  colorsLoaded: false,                       // si ya terminó la carga de colores
};

/**
 * Traduce un nombre de color a un valor CSS para el swatch del filtro.
 * @param {string} name
 * @returns {string} hex conocido o variable de color neutra.
 */
function cssColor(name) {
  const key = String(name || '').toLowerCase().replace(/\s+/g, '');
  return COLOR_HEX[key] || 'var(--color-accent-soft)';
}

/** Lee los filtros iniciales del query string (permite links directos a una búsqueda/categoría). */
function readUrlFilters() {
  const p = new URLSearchParams(location.search);
  state.filters.q = (p.get('q') || '').trim();
  state.filters.genero = p.get('genero') || '';
  state.filters.categoria = p.get('categoria') || '';
  state.filters.color = p.get('color') || '';
}

/** Refleja los filtros activos en la URL (sin recargar) para poder compartir/recargar el estado. */
function pushUrl() {
  const p = new URLSearchParams();
  Object.entries(state.filters).forEach(([k, v]) => {
    if (v) p.set(k, v);
  });
  const qs = p.toString();
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
}

/**
 * Aplica los filtros activos sobre los productos en memoria (todo del lado cliente).
 * El color requiere los datos de inventario cargados en colorByProduct.
 * @returns {Array} productos que pasan todos los filtros.
 */
function applyFilters() {
  const { q, genero, categoria, color } = state.filters;
  const needle = q.toLowerCase();
  return state.products.filter((p) => {
    if (q && !String(p.producto || '').toLowerCase().includes(needle)) return false;
    if (genero && p.genero !== genero) return false;
    if (categoria && p.categoria !== categoria) return false;
    if (color) {
      const colors = state.colorByProduct.get(p.idProducto) || [];
      if (!colors.map((c) => c.toLowerCase()).includes(color.toLowerCase())) return false;
    }
    return true;
  });
}

/** Click en "Elegir" de una card: lleva al detalle del producto (donde se elige variante). */
async function handleAddToCart(producto) {
  window.location.href = `producto.html?id=${producto.idProducto}`;
}

/**
 * Click en el corazón de una card. Sin sesión abre el auth-modal. Con sesión, alterna el
 * favorito con UI optimista (pinta el cambio al instante y lo revierte si el backend falla).
 * @param {Object} producto
 * @param {HTMLElement} btnEl - botón del corazón.
 */
async function handleFavorite(producto, btnEl) {
  if (!isLogged()) {
    openAuthModal({
      title: 'Iniciá sesión para guardar favoritos',
      onSuccess: async () => {
        await loadFavorites();
        renderGrid();
      },
    });
    return;
  }
  const user = getUser();
  const isFav = state.favoritos.has(producto.idProducto);
  btnEl.setAttribute('data-active', String(!isFav));
  btnEl.disabled = true;
  const res = isFav
    ? await favoritosApi.remove(user.id, producto.idProducto)
    : await favoritosApi.add(user.id, producto.idProducto);
  btnEl.disabled = false;
  if (!res.ok) {
    btnEl.setAttribute('data-active', String(isFav));
    return;
  }
  if (isFav) state.favoritos.delete(producto.idProducto);
  else state.favoritos.add(producto.idProducto);
  toast.success(isFav ? 'Quitado de favoritos' : 'Agregado a favoritos');
}

/**
 * Pinta la grilla de productos aplicando los filtros. Maneja tres casos: catálogo vacío
 * (no hay productos cargados), sin resultados (los filtros no matchean) y la grilla normal.
 * Actualiza el contador de resultados.
 */
function renderGrid() {
  const grid = document.querySelector('[data-grid]');
  const meta = document.querySelector('[data-grid-meta]');
  const list = applyFilters();
  grid.innerHTML = '';

  if (state.products.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <i data-lucide="package-open"></i>
        <h3 class="empty-state__title">El catálogo está vacío</h3>
        <p>Todavía no hay productos cargados. Un administrador puede crear el primero desde el panel.</p>
      </div>
    `;
    meta.textContent = '';
  } else if (list.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <i data-lucide="search-x"></i>
        <h3 class="empty-state__title">Sin resultados</h3>
        <p>Probá cambiar o limpiar los filtros para ver más productos.</p>
        <button type="button" class="btn btn--secondary" data-clear-all>Limpiar filtros</button>
      </div>
    `;
    meta.textContent = 'Ningún producto coincide con los filtros.';
    grid.querySelector('[data-clear-all]').addEventListener('click', resetFilters);
  } else {
    list.forEach((p) => {
      const card = createProductCard(p, {
        isFavorito: state.favoritos.has(p.idProducto),
        onAddToCart: handleAddToCart,
        onFavorite: handleFavorite,
      });
      grid.appendChild(card);
    });
    meta.textContent = `${list.length} producto${list.length === 1 ? '' : 's'}`;
  }
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

/**
 * Helper genérico que renderiza un grupo de chips de filtro dentro de un contenedor.
 * Marca como activo el que coincide con activeValue y llama a onSelect con el valor clickeado.
 * @param {HTMLElement} target - contenedor donde inyectar los chips.
 * @param {string[]} items - valores a mostrar.
 * @param {string} activeValue - valor actualmente seleccionado.
 * @param {(value:string) => void} onSelect - callback al clickear un chip.
 * @param {{withSwatch?: boolean}} [opts] - si true, agrega el cuadradito de color (para colores).
 */
function renderChipsInto(target, items, activeValue, onSelect, { withSwatch = false } = {}) {
  target.innerHTML = items.map((it) => {
    const active = it === activeValue ? 'true' : 'false';
    const swatch = withSwatch
      ? `<span class="filter-chip__swatch" style="color: ${cssColor(it)}"></span>`
      : '';
    return `<button type="button" class="filter-chip" data-active="${active}" data-value="${escapeHTML(it)}">${swatch}${escapeHTML(capitalize(it))}</button>`;
  }).join('');
  target.querySelectorAll('.filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => onSelect(btn.dataset.value));
  });
}

/**
 * Renderiza los tres grupos de filtros (género, categoría, color) derivando las opciones
 * de los productos en memoria. Cada selección alterna el filtro (volver a clickear lo quita),
 * re-renderiza filtros + grilla y sincroniza la URL. También arma el título de resultados.
 */
function renderFilters() {
  const generos = uniq(state.products.map((p) => p.genero)).sort();
  const categorias = uniq(state.products.map((p) => p.categoria)).sort();
  const colores = uniq([...state.colorByProduct.values()].flat()).sort();

  renderChipsInto(
    document.querySelector('[data-filter-genero]'),
    generos,
    state.filters.genero,
    (val) => {
      state.filters.genero = val === state.filters.genero ? '' : val;
      renderFilters();
      renderGrid();
      pushUrl();
    },
  );

  renderChipsInto(
    document.querySelector('[data-filter-categoria]'),
    categorias,
    state.filters.categoria,
    (val) => {
      state.filters.categoria = val === state.filters.categoria ? '' : val;
      renderFilters();
      renderGrid();
      pushUrl();
    },
  );

  const colorBox = document.querySelector('[data-filter-color]');
  if (colores.length) {
    renderChipsInto(
      colorBox,
      colores,
      state.filters.color,
      (val) => {
        state.filters.color = val === state.filters.color ? '' : val;
        renderFilters();
        renderGrid();
        pushUrl();
      },
      { withSwatch: true },
    );
  } else {
    colorBox.innerHTML = state.colorsLoaded
      ? `<span class="form-field__hint">Sin colores cargados.</span>`
      : `<span class="form-field__hint">Cargando colores…</span>`;
  }

  const titleParts = [];
  if (state.filters.q) titleParts.push(`"${state.filters.q}"`);
  if (state.filters.categoria) titleParts.push(state.filters.categoria);
  if (state.filters.genero) titleParts.push(state.filters.genero);
  const titleEl = document.querySelector('[data-catalog-title]');
  if (titleEl) titleEl.textContent = titleParts.length ? `Resultados · ${titleParts.join(' · ')}` : 'Nuestros productos';
}

/** Limpia todos los filtros y vuelve a pintar filtros, grilla y URL. */
function resetFilters() {
  state.filters = { q: '', genero: '', categoria: '', color: '' };
  renderFilters();
  renderGrid();
  pushUrl();
}

/**
 * Carga en state.favoritos los IDs de productos marcados por el usuario (para pintar los
 * corazones activos). Si no hay sesión, deja el set vacío.
 */
async function loadFavorites() {
  state.favoritos = new Set();
  if (!isLogged()) return;
  const user = getUser();
  const res = await favoritosApi.list(user.id);
  if (res.ok && Array.isArray(res.data)) {
    res.data.forEach((f) => state.favoritos.add(f.idProducto));
  }
}

/**
 * Carga los colores de cada producto pidiendo su detalle en paralelo (obtenerProductos no
 * trae colores). Se ejecuta después del render inicial para no bloquear la primera pintura;
 * al terminar re-renderiza los filtros y, si había un filtro de color activo, la grilla.
 */
async function loadInventoryColors() {
  if (state.colorsLoaded || state.products.length === 0) return;
  const results = await Promise.all(
    state.products.map((p) => productosApi.detail(p.idProducto).then((r) => ({ id: p.idProducto, r }))),
  );
  results.forEach(({ id, r }) => {
    if (r.ok && Array.isArray(r.data)) {
      const colors = uniq(r.data.map((row) => row.color)).filter(Boolean);
      state.colorByProduct.set(id, colors);
    }
  });
  state.colorsLoaded = true;
  renderFilters();
  if (state.filters.color) renderGrid();
}

/**
 * Punto de entrada. Lee filtros de la URL, carga productos y favoritos en paralelo, pinta
 * filtros + grilla, conecta el botón de limpiar y el toggle de filtros (móvil) y lanza la
 * carga diferida de colores.
 */
async function init() {
  readUrlFilters();
  const grid = document.querySelector('[data-grid]');
  if (grid) grid.innerHTML = '<div class="spinner" style="grid-column: 1 / -1;"></div>';

  const [productsRes] = await Promise.all([
    productosApi.list(),
    loadFavorites(),
  ]);

  if (!productsRes.ok) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <i data-lucide="alert-triangle"></i>
        <h3 class="empty-state__title">No pudimos cargar el catálogo</h3>
        <p>${escapeHTML(productsRes.error || 'Error desconocido')}</p>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
    return;
  }

  state.products = productsRes.data || [];
  renderFilters();
  renderGrid();

  const clearBtn = document.querySelector('[data-clear-filters]');
  if (clearBtn) clearBtn.addEventListener('click', resetFilters);

  // Botón "Filtros" (solo visible en móvil): muestra/oculta el panel, que arranca colapsado.
  const filtersToggle = document.querySelector('[data-filters-toggle]');
  const filtersPanel = document.querySelector('[data-filters-panel]');
  if (filtersToggle && filtersPanel) {
    // En pantallas chicas, los filtros arrancan ocultos.
    if (window.innerWidth <= 880) {
      filtersPanel.setAttribute('data-open', 'false');
    }
    filtersToggle.addEventListener('click', () => {
      const isOpen = filtersPanel.getAttribute('data-open') !== 'false';
      filtersPanel.setAttribute('data-open', isOpen ? 'false' : 'true');
      filtersToggle.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
      filtersToggle.setAttribute('data-active', isOpen ? 'false' : 'true');
    });
  }

  loadInventoryColors();
}

// Al cambiar la sesión, recargar favoritos y re-pintar la grilla (corazones actualizados).
document.addEventListener('authchange', async () => {
  await loadFavorites();
  renderGrid();
});

init();
