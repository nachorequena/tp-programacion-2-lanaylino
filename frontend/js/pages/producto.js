import { productosApi } from '../api/productos.api.js';
import { carritoApi } from '../api/carrito.api.js';
import { favoritosApi } from '../api/favoritos.api.js';
import { isLogged, getUser } from '../components/auth-guard.js';
import { openAuthModal } from '../components/auth-modal.js';
import { toast } from '../components/toast.js';
import { escapeHTML, formatPrice, imageOrPlaceholder, uniq, capitalize } from '../utils/format.js';

const CUOTAS = [1, 3, 6, 9, 12];

const state = {
  product: null,
  variants: [],
  talles: [],
  coloresPorTalle: new Map(),
  selected: { talle: null, color: null },
  cuotas: 3,
  esFavorito: false,
};

function getIdFromUrl() {
  const p = new URLSearchParams(location.search);
  const id = Number(p.get('id'));
  return Number.isFinite(id) && id > 0 ? id : null;
}

function currentVariant() {
  if (!state.selected.talle || !state.selected.color) return null;
  return state.variants.find(
    (v) => v.talle === state.selected.talle && v.color === state.selected.color,
  ) || null;
}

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

function bindActions() {
  document.querySelector('[data-add-cart]')?.addEventListener('click', addCurrentToCart);
  document.querySelector('[data-fav-toggle]')?.addEventListener('click', toggleFavorite);
}

async function checkFavorite() {
  if (!isLogged() || !state.product) return;
  const user = getUser();
  const res = await favoritosApi.list(user.id);
  if (res.ok && Array.isArray(res.data)) {
    state.esFavorito = res.data.some((f) => f.idProducto === state.product.idProducto);
  }
}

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
