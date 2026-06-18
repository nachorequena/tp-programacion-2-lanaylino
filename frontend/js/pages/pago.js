/**
 * pago.js — Checkout simulado (pago.html).
 *
 * Requiere sesión. Muestra el resumen del carrito (agrupado) y un formulario de pago:
 * transferencia (sin datos extra) o débito/crédito (pide datos de tarjeta, validados en
 * el cliente). NO hay transacción real: al confirmar muestra "Pago aprobado", vacía el
 * carrito (eliminarProductoCarrito por cada fila) y vuelve al catálogo.
 */
import { carritoApi } from '../api/carrito.api.js';
import { isLogged, getUser } from '../components/auth-guard.js';
import { openAuthModal } from '../components/auth-modal.js';
import { openModal, closeModal } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { escapeHTML, formatPrice, imageOrPlaceholder } from '../utils/format.js';

const root = document.querySelector('[data-root]');
// Estado del checkout: ítems del carrito agrupados, total y método de pago elegido.
const state = {
  items: [],
  total: 0,
  metodo: 'transferencia',
};

/**
 * Agrupa las filas del carrito por variante (idInventario), igual que en carrito.js:
 * cuenta cantidad y guarda los idCarrito para poder vaciar el carrito al pagar.
 * @param {Array} rows
 * @returns {Array} variantes con cantidad e idCarritos.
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
    const it = map.get(r.idInventario);
    it.cantidad += 1;
    it.idCarritos.push(r.idCarrito);
  }
  return [...map.values()];
}

/** Estado "sin sesión": invita a loguear y reintenta cargar el checkout al hacerlo. */
function renderLoginRequired() {
  root.innerHTML = `
    <div class="empty-state">
      <i data-lucide="lock"></i>
      <h3 class="empty-state__title">Iniciá sesión para pagar</h3>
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

/** Estado "carrito vacío": no hay nada para pagar, invita a volver al catálogo. */
function renderEmpty() {
  root.innerHTML = `
    <div class="empty-state">
      <i data-lucide="shopping-bag"></i>
      <h3 class="empty-state__title">No hay nada para pagar</h3>
      <p>Tu carrito está vacío. Sumá algunos productos antes de continuar.</p>
      <a href="index.html" class="btn btn--primary btn--lg">
        <i data-lucide="arrow-right"></i> Ir al catálogo
      </a>
    </div>
  `;
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

/**
 * Pinta la pantalla de checkout: el formulario de pago (método + datos de tarjeta) a la
 * izquierda y el resumen del pedido a la derecha. Luego engancha los eventos con bindFormEvents.
 */
function renderCheckout() {
  const totalUnits = state.items.reduce((acc, it) => acc + it.cantidad, 0);

  const layout = document.createElement('div');
  layout.className = 'cart-layout';

  const formCol = document.createElement('div');
  formCol.innerHTML = `
    <form class="form payment-form" data-payment-form>
      <fieldset class="payment-fieldset">
        <legend>Método de pago</legend>
        <div class="payment-methods">
          <label class="payment-method">
            <input type="radio" name="metodo" value="transferencia" checked />
            <span>
              <i data-lucide="landmark"></i>
              Transferencia
            </span>
          </label>
          <label class="payment-method">
            <input type="radio" name="metodo" value="debito" />
            <span>
              <i data-lucide="credit-card"></i>
              Tarjeta de débito
            </span>
          </label>
          <label class="payment-method">
            <input type="radio" name="metodo" value="credito" />
            <span>
              <i data-lucide="credit-card"></i>
              Tarjeta de crédito
            </span>
          </label>
        </div>
      </fieldset>

      <fieldset class="payment-fieldset" data-card-fields hidden>
        <legend>Datos de la tarjeta</legend>
        <div class="form-field">
          <label class="form-field__label" for="card-number">Número de tarjeta</label>
          <input type="text" id="card-number" name="card-number" class="form-control" placeholder="1234 5678 9012 3456" inputmode="numeric" autocomplete="cc-number" />
        </div>
        <div class="form-row">
          <div class="form-field">
            <label class="form-field__label" for="card-exp">Vencimiento</label>
            <input type="text" id="card-exp" name="card-exp" class="form-control" placeholder="MM/AA" inputmode="numeric" autocomplete="cc-exp" />
          </div>
          <div class="form-field">
            <label class="form-field__label" for="card-cvv">CVV</label>
            <input type="text" id="card-cvv" name="card-cvv" class="form-control" placeholder="123" inputmode="numeric" autocomplete="cc-csc" maxlength="4" />
          </div>
        </div>
        <div class="form-field">
          <label class="form-field__label" for="card-name">Nombre en la tarjeta</label>
          <input type="text" id="card-name" name="card-name" class="form-control" placeholder="Nombre completo" autocomplete="cc-name" />
        </div>
      </fieldset>

      <fieldset class="payment-fieldset" data-transfer-info>
        <legend>Datos de transferencia</legend>
        <p class="form-field__hint">
          Al confirmar te enviamos los datos bancarios al email registrado. Se acredita en 24-48 hs hábiles.
        </p>
      </fieldset>

      <button type="submit" class="btn btn--primary btn--lg btn--block" data-submit disabled>
        <i data-lucide="lock"></i>
        Pagar ${formatPrice(state.total)}
      </button>
    </form>
  `;

  const summaryCol = document.createElement('aside');
  summaryCol.className = 'cart-summary';
  summaryCol.innerHTML = `
    <h3>Tu orden</h3>
    <div class="payment-items">
      ${state.items.map((it) => `
        <div class="payment-item">
          <img src="${escapeHTML(imageOrPlaceholder(it.imagen))}" alt="${escapeHTML(it.producto)}"
               onerror="this.onerror=null; this.src='assets/placeholder.svg';" />
          <div class="payment-item__body">
            <span class="payment-item__name">${escapeHTML(it.producto)}</span>
            <span class="payment-item__variant">${escapeHTML(it.talle)} · ${escapeHTML(it.color)} · x${it.cantidad}</span>
          </div>
          <span class="payment-item__sub">${formatPrice(it.precio * it.cantidad)}</span>
        </div>
      `).join('')}
    </div>
    <hr />
    <div class="cart-summary__line">
      <span>Subtotal (${totalUnits} ítem${totalUnits === 1 ? '' : 's'})</span>
      <span>${formatPrice(state.total)}</span>
    </div>
    <div class="cart-summary__total">
      <span>Total</span>
      <span>${formatPrice(state.total)}</span>
    </div>
  `;

  layout.appendChild(formCol);
  layout.appendChild(summaryCol);
  root.innerHTML = '';
  root.appendChild(layout);

  bindFormEvents();
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

/**
 * Valida el formulario de pago. Por transferencia siempre es válido; con tarjeta exige
 * número (13-19 dígitos), vencimiento MM/AA, CVV (3-4 dígitos) y nombre. Se usa para
 * habilitar/deshabilitar el botón de pagar y para frenar el submit.
 * @returns {boolean}
 */
function isFormValid() {
  const cardFields = root.querySelector('[data-card-fields]');
  const submitBtn = root.querySelector('[data-submit]');
  if (state.metodo === 'transferencia') return true;
  const number = root.querySelector('#card-number')?.value.trim();
  const exp = root.querySelector('#card-exp')?.value.trim();
  const cvv = root.querySelector('#card-cvv')?.value.trim();
  const name = root.querySelector('#card-name')?.value.trim();
  if (!number || !exp || !cvv || !name) return false;
  const digits = number.replace(/\s+/g, '');
  if (!/^\d{13,19}$/.test(digits)) return false;
  if (!/^\d{2}\/?\d{2}$/.test(exp)) return false;
  if (!/^\d{3,4}$/.test(cvv)) return false;
  if (name.length < 3) return false;
  return true;
}

/** Habilita o deshabilita el botón de pagar según la validez actual del formulario. */
function updateSubmitState() {
  const btn = root.querySelector('[data-submit]');
  if (!btn) return;
  btn.disabled = !isFormValid();
}

/**
 * Conecta los eventos del formulario: cambio de método de pago (muestra/oculta los datos
 * de tarjeta vs. la info de transferencia), revalidación en cada input y el submit.
 */
function bindFormEvents() {
  const form = root.querySelector('[data-payment-form]');
  const cardFields = root.querySelector('[data-card-fields]');
  const transferInfo = root.querySelector('[data-transfer-info]');

  form.querySelectorAll('input[name="metodo"]').forEach((r) => {
    r.addEventListener('change', () => {
      state.metodo = r.value;
      const requiresCard = state.metodo !== 'transferencia';
      cardFields.toggleAttribute('hidden', !requiresCard);
      transferInfo.toggleAttribute('hidden', requiresCard);
      updateSubmitState();
    });
  });
  cardFields.toggleAttribute('hidden', true);
  transferInfo.toggleAttribute('hidden', false);

  ['#card-number', '#card-exp', '#card-cvv', '#card-name'].forEach((sel) => {
    root.querySelector(sel)?.addEventListener('input', updateSubmitState);
  });

  form.addEventListener('submit', confirmPayment);
  updateSubmitState();
}

/**
 * Confirma el pago (simulado). Valida, muestra estado de procesando, espera un breve
 * tiempo para simular la transacción, vacía el carrito (un eliminarProductoCarrito por cada
 * fila de cada variante) y muestra el modal de éxito que devuelve al catálogo.
 * No hay cobro ni creación de pedido real en el backend.
 * @param {Event} e
 */
async function confirmPayment(e) {
  e.preventDefault();
  if (!isFormValid()) return;
  const submitBtn = root.querySelector('[data-submit]');
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i data-lucide="loader"></i> Procesando…';
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });

  await new Promise((r) => setTimeout(r, 600)); // simula el tiempo de procesamiento

  // Vacía el carrito: una eliminación por cada fila (idCarrito) de cada variante.
  const user = getUser();
  const removals = state.items.flatMap((it) =>
    it.idCarritos.map(() => carritoApi.remove(user.id, it.idInventario)),
  );
  await Promise.all(removals);

  openModal({
    title: 'Pago aprobado con éxito',
    body: `
      <div class="payment-success">
        <div class="payment-success__icon"><i data-lucide="check"></i></div>
        <p>Pago aprobado con éxito. Te enviamos los detalles a tu email.</p>
        <p class="payment-success__total">${formatPrice(state.total)}</p>
        <button type="button" class="btn btn--primary btn--lg btn--block" data-success-continue>
          Volver al catálogo
        </button>
      </div>
    `,
    dismissible: false,
  });
  document.querySelector('[data-success-continue]').addEventListener('click', () => {
    closeModal();
    window.location.href = 'index.html';
  });
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

/**
 * Punto de entrada. Sin sesión muestra el CTA de login. Con sesión trae el carrito; si está
 * vacío muestra el estado vacío, y si tiene ítems los agrupa, calcula el total y renderiza
 * el checkout.
 */
async function init() {
  if (!isLogged()) {
    renderLoginRequired();
    return;
  }
  const user = getUser();
  root.innerHTML = '<div class="spinner"></div>';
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
  state.items = groupByInventario(rows);
  state.total = state.items.reduce((acc, it) => acc + it.precio * it.cantidad, 0);
  renderCheckout();
}

init();
