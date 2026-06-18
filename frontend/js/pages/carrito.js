/**
 * carrito.js — Página del carrito (carrito.html).
 *
 * Requiere sesión. El backend guarda una fila por unidad agregada, así que acá se
 * agrupan las filas con el mismo idInventario (groupByInventario) para mostrar "x N" y
 * calcular subtotales. Quitar una variante repite eliminarProductoCarrito por cada fila
 * de esa variante. "Ir a pagar" lleva a pago.html.
 */
import { carritoApi } from '../api/carrito.api.js';
import { isLogged, getUser } from '../components/auth-guard.js';
import { openAuthModal } from '../components/auth-modal.js';
import { toast } from '../components/toast.js';
import { escapeHTML, formatPrice, imageOrPlaceholder } from '../utils/format.js';

const root = document.querySelector('[data-root]'); // contenedor del carrito / estados
const meta = document.querySelector('[data-meta]'); // texto con la cantidad de ítems

/** Estado "sin sesión": invita a loguear y reintenta cargar el carrito al hacerlo. */
function renderLoginRequired() {
  meta.textContent = '';
  root.innerHTML = `
    <div class="empty-state">
      <i data-lucide="shopping-bag"></i>
      <h3 class="empty-state__title">Iniciá sesión para ver tu carrito</h3>
      <p>Necesitás una cuenta para guardar productos y comprar.</p>
      <button type="button" class="btn btn--primary btn--lg" data-login-cta>
        <i data-lucide="log-in"></i> Ingresar
      </button>
    </div>
  `;
  root.querySelector('[data-login-cta]').addEventListener('click', () => {
    openAuthModal({ onSuccess: init });
  });
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

/** Estado "carrito vacío": invita a ir al catálogo. */
function renderEmpty() {
  meta.textContent = 'Tu carrito está vacío.';
  root.innerHTML = `
    <div class="empty-state">
      <i data-lucide="shopping-bag"></i>
      <h3 class="empty-state__title">Todavía no agregaste nada</h3>
      <p>Pasá por el catálogo y elegí lo que más te guste.</p>
      <a href="index.html" class="btn btn--primary btn--lg">
        <i data-lucide="arrow-right"></i> Ir al catálogo
      </a>
    </div>
  `;
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

/**
 * Agrupa las filas crudas del carrito por variante (idInventario). El backend guarda una
 * fila por unidad, así que esto cuenta la cantidad y junta los idCarrito de cada variante
 * (necesarios para poder borrarlas todas después).
 * @param {Array} rows - filas tal cual las devuelve obtenerProductosCarrito.
 * @returns {Array} una entrada por variante, con `cantidad` y `idCarritos`.
 */
function groupByInventario(rows) {
  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.idInventario)) {
      map.set(r.idInventario, {
        idInventario: r.idInventario,
        idProducto: r.idProducto,
        producto: r.producto,
        precio: Number(r.precio) || 0,
        imagen: r.urlImagen,
        talle: r.talle,
        color: r.color,
        cantidad: 0,
        idCarritos: [],
      });
    }
    const item = map.get(r.idInventario);
    item.cantidad += 1;
    item.idCarritos.push(r.idCarrito);
  }
  return [...map.values()];
}

/**
 * Pinta el carrito: lista de filas (una por variante, con cantidad y subtotal) más el
 * panel de resumen con el total y el botón "Ir a pagar". Cada fila tiene su botón quitar.
 * @param {Array} items - variantes ya agrupadas por groupByInventario.
 */
function renderCart(items) {
  const total = items.reduce((acc, it) => acc + it.precio * it.cantidad, 0);
  const totalUnits = items.reduce((acc, it) => acc + it.cantidad, 0);
  meta.textContent = `${totalUnits} ítem${totalUnits === 1 ? '' : 's'}`;

  const layout = document.createElement('div');
  layout.className = 'cart-layout';

  const list = document.createElement('div');
  list.className = 'cart-list';
  items.forEach((it) => {
    const row = document.createElement('article');
    row.className = 'cart-row';
    row.dataset.inv = String(it.idInventario);
    row.innerHTML = `
      <a href="producto.html?id=${it.idProducto}" class="cart-row__image-wrap">
        <img src="${escapeHTML(imageOrPlaceholder(it.imagen))}" alt="${escapeHTML(it.producto)}"
             onerror="this.onerror=null; this.src='assets/placeholder.svg';" />
      </a>
      <div class="cart-row__body">
        <a class="cart-row__title" href="producto.html?id=${it.idProducto}">${escapeHTML(it.producto)}</a>
        <div class="cart-row__meta">
          <span class="chip">Talle ${escapeHTML(it.talle)}</span>
          <span class="chip">Color ${escapeHTML(it.color)}</span>
          <span class="chip chip--primary">x${it.cantidad}</span>
        </div>
        <span class="cart-row__unit">${formatPrice(it.precio)} c/u</span>
      </div>
      <div class="cart-row__totals">
        <span class="cart-row__subtotal">${formatPrice(it.precio * it.cantidad)}</span>
        <button type="button" class="btn btn--ghost btn--sm" data-remove>
          <i data-lucide="trash-2"></i>
          <span>Quitar</span>
        </button>
      </div>
    `;
    row.querySelector('[data-remove]').addEventListener('click', () => removeAllOfVariant(it));
    list.appendChild(row);
  });

  const summary = document.createElement('aside');
  summary.className = 'cart-summary';
  summary.innerHTML = `
    <h3>Resumen</h3>
    <div class="cart-summary__line">
      <span>Subtotal (${totalUnits} ítem${totalUnits === 1 ? '' : 's'})</span>
      <span>${formatPrice(total)}</span>
    </div>
    <div class="cart-summary__line">
      <span>Envío</span>
      <span class="cart-summary__muted">Se calcula al pagar</span>
    </div>
    <hr />
    <div class="cart-summary__total">
      <span>Total</span>
      <span>${formatPrice(total)}</span>
    </div>
    <a href="pago.html" class="btn btn--primary btn--lg btn--block">
      <i data-lucide="credit-card"></i>
      Ir a pagar
    </a>
    <a href="index.html" class="btn btn--ghost btn--block">Seguir comprando</a>
  `;

  layout.appendChild(list);
  layout.appendChild(summary);
  root.innerHTML = '';
  root.appendChild(layout);
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

/**
 * Quita por completo una variante del carrito. Como el backend guardó una fila por unidad,
 * dispara un eliminarProductoCarrito por cada idCarrito de esa variante (en paralelo) y
 * después recarga el carrito. Avisa si alguna eliminación falló.
 * @param {Object} item - variante agrupada (incluye idCarritos).
 */
async function removeAllOfVariant(item) {
  const user = getUser();
  const row = root.querySelector(`[data-inv="${item.idInventario}"]`);
  if (row) {
    row.querySelector('[data-remove]').disabled = true;
  }
  const results = await Promise.all(
    item.idCarritos.map(() => carritoApi.remove(user.id, item.idInventario)),
  );
  const failed = results.filter((r) => !r.ok).length;
  if (failed > 0) {
    toast.error(`No pudimos quitar ${failed} fila${failed === 1 ? '' : 's'}.`);
  } else {
    toast.success('Quitado del carrito');
  }
  await init();
}

/**
 * Punto de entrada. Sin sesión muestra el CTA de login. Con sesión trae el carrito,
 * y si tiene filas las agrupa y renderiza; si está vacío, muestra el estado vacío.
 */
async function init() {
  if (!isLogged()) {
    renderLoginRequired();
    return;
  }
  const user = getUser();
  root.innerHTML = '<div class="spinner"></div>';
  meta.textContent = 'Cargando…';

  const res = await carritoApi.list(user.id);
  if (!res.ok) {
    root.innerHTML = `<div class="empty-state"><i data-lucide="alert-triangle"></i><h3 class="empty-state__title">Error</h3><p>${escapeHTML(res.error || '')}</p></div>`;
    if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
    return;
  }
  const rows = Array.isArray(res.data) ? res.data : [];
  if (rows.length === 0) {
    renderEmpty();
    return;
  }
  const grouped = groupByInventario(rows);
  renderCart(grouped);
}

// Recargar al cambiar la sesión (ej: login desde el modal) y al iniciar la página.
document.addEventListener('authchange', init);
init();
