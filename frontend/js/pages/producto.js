/**
 * producto.js — Detalle de un producto (producto.html?id=N).
 *
 * Lee el id del query string y trae todas las variantes con obtenerDatosProducto.
 * Arma selectores de talle y, según el talle elegido, los colores disponibles; muestra
 * el stock de la variante seleccionada y deshabilita la compra si es 0.
 * Incluye simulador de cuotas (1/3/6/9/12 sin interés), agregar al carrito y favorito.
 * Las acciones que requieren sesión abren el auth-modal y se reanudan tras loguear.
 */
import { productosApi } from '../api/productos.api.js';
import { carritoApi } from '../api/carrito.api.js';
import { favoritosApi } from '../api/favoritos.api.js';
import { isLogged, getUser } from '../components/auth-guard.js';
import { openAuthModal } from '../components/auth-modal.js';
import { toast } from '../components/toast.js';
import { escapeHTML, formatPrice, imageOrPlaceholder, uniq, capitalize } from '../utils/format.js';

// Opciones de cuotas sin interés que ofrece el simulador.
const CUOTAS = [1, 3, 6, 9, 12];

// Estado de la página: el producto, sus variantes y lo que el usuario tiene seleccionado.
const state = {
  product: null,
  variants: [],                  // [{talle, color, stock, idInventario}]
  talles: [],                    // talles únicos
  coloresPorTalle: new Map(),    // talle -> colores disponibles para ese talle
  selected: { talle: null, color: null },
  cuotas: 3,
  esFavorito: false,
};

/**
 * Lee y valida el id del producto del query string (?id=N).
 * @returns {number|null} id positivo o null si no es válido.
 */
function getIdFromUrl() {
  const p = new URLSearchParams(location.search);
  const id = Number(p.get('id'));
  return Number.isFinite(id) && id > 0 ? id : null;
}

/**
 * Devuelve la variante (talle+color) actualmente seleccionada, o null si falta elegir.
 * Es la base para saber el stock y qué idInventario agregar al carrito.
 * @returns {Object|null}
 */
function currentVariant() {
  if (!state.selected.talle || !state.selected.color) return null;
  return state.variants.find(
    (v) => v.talle === state.selected.talle && v.color === state.selected.color,
  ) || null;
}

/** Pinta un estado de error (producto inexistente o sin inventario) con link al catálogo. */
function renderError(message) {
  const root = document.querySelector('[data-product-root]');
  root.innerHTML = `
    <div class="empty-state">
      <i data-lucide="package-x"></i>
      <h3 class="empty-state__title">No pudimos cargar el producto</h3>
      <p>${escapeHTML(message)}</p>
      <a href="index.html" class="btn btn--secondary">Volver al catálogo</a>
    </div>
  `;
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

/**
 * Pinta toda la ficha del producto (galería, info, selectores, cuotas y acciones) y luego
 * delega en las funciones de render parcial y bindActions para la parte interactiva.
 */
function renderProduct() {
  const { product, talles, esFavorito } = state;
  const root = document.querySelector('[data-product-root]');
  root.innerHTML = `
    <nav class="breadcrumbs">
      <a href="index.html">Catálogo</a>
      <i data-lucide="chevron-right"></i>
      <span>${escapeHTML(product.categoria || '')}</span>
      <i data-lucide="chevron-right"></i>
      <span>${escapeHTML(product.producto)}</span>
    </nav>

    <div class="product-detail">
      <div class="product-detail__gallery">
        <img
          src="${escapeHTML(imageOrPlaceholder(product.imagen))}"
          alt="${escapeHTML(product.producto)}"
          onerror="this.onerror=null; this.src='assets/placeholder.svg';"
        />
      </div>

      <div class="product-detail__info">
        <span class="product-detail__category">
          ${escapeHTML(product.categoria || '')} ${product.genero ? `· ${escapeHTML(product.genero)}` : ''}
        </span>
        <h1 class="product-detail__title">${escapeHTML(product.producto)}</h1>
        <p class="product-detail__price">${formatPrice(product.precio)}</p>
        <p class="product-detail__description">${escapeHTML(product.descripcion || '')}</p>

        <div class="product-detail__section">
          <h4>Talle</h4>
          <div class="product-detail__chips" data-talle-chips></div>
        </div>

        <div class="product-detail__section">
          <h4>Color</h4>
          <div class="product-detail__chips" data-color-chips></div>
        </div>

        <div class="product-detail__stock" data-stock></div>

        <div class="product-detail__section">
          <h4>Pagá en cuotas</h4>
          <div class="cuotas">
            <div class="cuotas__pills" data-cuotas-pills>
              ${CUOTAS.map((n) => `
                <button type="button" class="filter-chip" data-cuotas="${n}" data-active="${n === state.cuotas}">
                  ${n} cuota${n === 1 ? '' : 's'}
                </button>
              `).join('')}
            </div>
            <div class="cuotas__display" data-cuotas-display></div>
          </div>
        </div>

        <div class="product-detail__actions">
          <button type="button" class="btn btn--primary btn--lg" data-add-cart>
            <i data-lucide="shopping-bag"></i>
            <span>Agregar al carrito</span>
          </button>
          <button type="button" class="btn btn--secondary btn--lg" data-fav-toggle aria-pressed="${esFavorito}">
            <i data-lucide="heart"></i>
            <span>${esFavorito ? 'En favoritos' : 'Sumar a favoritos'}</span>
          </button>
        </div>
      </div>
    </div>
  `;

  renderTalleChips();
  renderColorChips();
  renderStock();
  renderCuotas();
  bindActions();
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

/**
 * Renderiza los chips de talle. Al elegir uno, ajusta los colores disponibles para ese
 * talle (si el color actual ya no existe, pasa al primero disponible) y refresca stock.
 */
function renderTalleChips() {
  const box = document.querySelector('[data-talle-chips]');
  box.innerHTML = state.talles.map((t) => `
    <button type="button" class="filter-chip" data-talle="${escapeHTML(t)}" data-active="${state.selected.talle === t}">
      ${escapeHTML(t)}
    </button>
  `).join('');
  box.querySelectorAll('[data-talle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selected.talle = btn.dataset.talle;
      const colors = state.coloresPorTalle.get(state.selected.talle) || [];
      if (!colors.includes(state.selected.color)) {
        state.selected.color = colors[0] || null;
      }
      renderTalleChips();
      renderColorChips();
      renderStock();
    });
  });
}

/**
 * Renderiza los chips de color según el talle elegido (o todos si no hay talle).
 * Al elegir un color, actualiza el stock mostrado.
 */
function renderColorChips() {
  const box = document.querySelector('[data-color-chips]');
  const colors = state.selected.talle
    ? (state.coloresPorTalle.get(state.selected.talle) || [])
    : uniq([...state.coloresPorTalle.values()].flat());
  if (!colors.length) {
    box.innerHTML = `<span class="form-field__hint">Sin colores disponibles para este talle.</span>`;
    return;
  }
  box.innerHTML = colors.map((c) => `
    <button type="button" class="filter-chip" data-color="${escapeHTML(c)}" data-active="${state.selected.color === c}">
      ${escapeHTML(capitalize(c))}
    </button>
  `).join('');
  box.querySelectorAll('[data-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selected.color = btn.dataset.color;
      renderColorChips();
      renderStock();
    });
  });
}

/**
 * Muestra la disponibilidad de la variante seleccionada y habilita/deshabilita el botón
 * de agregar: sin selección completa -> deshabilitado; stock 0 -> "Sin stock"; con stock
 * -> cantidad disponible y botón activo.
 */
function renderStock() {
  const v = currentVariant();
  const box = document.querySelector('[data-stock]');
  const addBtn = document.querySelector('[data-add-cart]');
  if (!v) {
    box.innerHTML = `<span class="product-detail__stock-tag product-detail__stock-tag--muted">Elegí talle y color para ver disponibilidad</span>`;
    if (addBtn) addBtn.disabled = true;
    return;
  }
  if (v.stock <= 0) {
    box.innerHTML = `<span class="product-detail__stock-tag product-detail__stock-tag--out">Sin stock</span>`;
    if (addBtn) {
      addBtn.disabled = true;
      addBtn.querySelector('span').textContent = 'Sin stock';
    }
  } else {
    box.innerHTML = `<span class="product-detail__stock-tag product-detail__stock-tag--ok">${v.stock} disponible${v.stock === 1 ? '' : 's'}</span>`;
    if (addBtn) {
      addBtn.disabled = false;
      addBtn.querySelector('span').textContent = 'Agregar al carrito';
    }
  }
}

/**
 * Renderiza el simulador de cuotas: divide el precio por la cantidad elegida (sin interés)
 * y muestra el valor de cada cuota. Los pills permiten cambiar la cantidad.
 */
function renderCuotas() {
  const display = document.querySelector('[data-cuotas-display]');
  const total = Number(state.product.precio) || 0;
  const cuota = total / state.cuotas;
  display.innerHTML = `
    <div class="cuotas__big">
      <span class="cuotas__count">${state.cuotas}</span>
      <span class="cuotas__times">×</span>
      <span class="cuotas__amount">${formatPrice(cuota)}</span>
    </div>
    <span class="cuotas__note">Sin interés · Total ${formatPrice(total)}</span>
  `;
  document.querySelectorAll('[data-cuotas]').forEach((btn) => {
    btn.setAttribute('data-active', String(Number(btn.dataset.cuotas) === state.cuotas));
    btn.onclick = () => {
      state.cuotas = Number(btn.dataset.cuotas);
      renderCuotas();
    };
  });
}

/**
 * Agrega la variante seleccionada al carrito. Si no hay variante válida o sin stock, no
 * hace nada. Si no hay sesión, abre el auth-modal y reintenta esta misma acción al loguear.
 */
async function addCurrentToCart() {
  const v = currentVariant();
  if (!v || v.stock <= 0) return;

  if (!isLogged()) {
    openAuthModal({
      title: 'Iniciá sesión para comprar',
      onSuccess: () => addCurrentToCart(),
    });
    return;
  }
  const user = getUser();
  const addBtn = document.querySelector('[data-add-cart]');
  if (addBtn) addBtn.disabled = true;
  const res = await carritoApi.add(user.id, v.idInventario);
  if (addBtn) addBtn.disabled = false;
  if (res.ok) toast.success('Producto agregado al carrito');
}

/**
 * Marca o desmarca el producto como favorito (según el estado actual). Sin sesión abre el
 * auth-modal y reintenta al loguear. Actualiza el botón sin recargar la página.
 */
async function toggleFavorite() {
  if (!isLogged()) {
    openAuthModal({
      title: 'Iniciá sesión para guardar favoritos',
      onSuccess: () => toggleFavorite(),
    });
    return;
  }
  const user = getUser();
  const btn = document.querySelector('[data-fav-toggle]');
  btn.disabled = true;
  const wasFav = state.esFavorito;
  const res = wasFav
    ? await favoritosApi.remove(user.id, state.product.idProducto)
    : await favoritosApi.add(user.id, state.product.idProducto);
  btn.disabled = false;
  if (!res.ok) return;
  state.esFavorito = !wasFav;
  btn.setAttribute('aria-pressed', String(state.esFavorito));
  btn.querySelector('span').textContent = state.esFavorito ? 'En favoritos' : 'Sumar a favoritos';
  toast.success(state.esFavorito ? 'Agregado a favoritos' : 'Quitado de favoritos');
}

/** Conecta los botones de agregar al carrito y de favorito a sus handlers. */
function bindActions() {
  document.querySelector('[data-add-cart]')?.addEventListener('click', addCurrentToCart);
  document.querySelector('[data-fav-toggle]')?.addEventListener('click', toggleFavorite);
}

/**
 * Consulta si este producto está entre los favoritos del usuario y actualiza state.esFavorito.
 * No hace nada si no hay sesión o todavía no se cargó el producto.
 */
async function checkFavorite() {
  if (!isLogged() || !state.product) return;
  const user = getUser();
  const res = await favoritosApi.list(user.id);
  if (res.ok && Array.isArray(res.data)) {
    state.esFavorito = res.data.some((f) => f.idProducto === state.product.idProducto);
  }
}

/**
 * Punto de entrada. Lee el id de la URL, trae todas las variantes (una fila por talle/color),
 * arma el producto y los índices de talles/colores, preselecciona el primer talle y color,
 * verifica si es favorito y finalmente renderiza la ficha.
 */
async function init() {
  const id = getIdFromUrl();
  if (!id) {
    renderError('No se especificó un producto.');
    return;
  }
  const root = document.querySelector('[data-product-root]');
  root.innerHTML = '<div class="spinner"></div>';

  const res = await productosApi.detail(id);
  if (!res.ok || !Array.isArray(res.data) || res.data.length === 0) {
    renderError(res.error || 'El producto no existe o no tiene inventario.');
    return;
  }
  const rows = res.data;
  const first = rows[0];

  state.product = {
    idProducto: id,
    producto: first.producto,
    descripcion: first.descripcion,
    precio: first.precio,
    genero: first.genero,
    imagen: first.imagen,
    idCategoria: first.idCategoria,
    categoria: first.categoria,
  };
  state.variants = rows.map((r) => ({
    talle: r.talle,
    color: r.color,
    stock: Number(r.stock) || 0,
    idInventario: r.idInventario,
  }));
  state.talles = uniq(state.variants.map((v) => v.talle));
  state.coloresPorTalle = new Map(
    state.talles.map((t) => [t, uniq(state.variants.filter((v) => v.talle === t).map((v) => v.color))]),
  );
  state.selected.talle = state.talles[0] || null;
  state.selected.color = state.coloresPorTalle.get(state.selected.talle)?.[0] || null;
  document.title = `${state.product.producto} — Lana & Lino`;

  await checkFavorite();
  renderProduct();
}

// Al cambiar la sesión (ej: login desde el modal) re-chequea el favorito y actualiza el botón
// sin re-renderizar toda la ficha (para no perder el talle/color que el usuario ya eligió).
document.addEventListener('authchange', () => {
  checkFavorite().then(() => {
    const btn = document.querySelector('[data-fav-toggle]');
    if (btn) {
      btn.setAttribute('aria-pressed', String(state.esFavorito));
      btn.querySelector('span').textContent = state.esFavorito ? 'En favoritos' : 'Sumar a favoritos';
    }
  });
});

init();
