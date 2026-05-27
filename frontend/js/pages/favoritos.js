import { favoritosApi } from '../api/favoritos.api.js';
import { productosApi } from '../api/productos.api.js';
import { isLogged, getUser } from '../components/auth-guard.js';
import { createProductCard } from '../components/product-card.js';
import { openAuthModal } from '../components/auth-modal.js';
import { toast } from '../components/toast.js';
import { escapeHTML } from '../utils/format.js';

const root = document.querySelector('[data-root]');
const meta = document.querySelector('[data-meta]');

function renderLoginRequired() {
  meta.textContent = '';
  root.innerHTML = `
    <div class="empty-state">
      <i data-lucide="heart"></i>
      <h3 class="empty-state__title">Iniciá sesión para ver tus favoritos</h3>
      <p>Guardá las prendas que más te gustan y volvé a ellas cuando quieras.</p>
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

function renderEmpty() {
  meta.textContent = 'Aún no tenés favoritos.';
  root.innerHTML = `
    <div class="empty-state">
      <i data-lucide="heart-off"></i>
      <h3 class="empty-state__title">Sin favoritos todavía</h3>
      <p>Explorá el catálogo y tocá el corazón en los productos que te interesen.</p>
      <a href="index.html" class="btn btn--primary btn--lg">
        <i data-lucide="shopping-bag"></i> Ir al catálogo
      </a>
    </div>
  `;
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

function renderGrid(productos) {
  meta.textContent = `${productos.length} producto${productos.length === 1 ? '' : 's'}`;
  const grid = document.createElement('div');
  grid.className = 'product-grid';
  productos.forEach((p) => {
    const card = createProductCard(p, {
      isFavorito: true,
      onFavorite: handleRemove,
      onAddToCart: (prod) => { window.location.href = `producto.html?id=${prod.idProducto}`; },
    });
    grid.appendChild(card);
  });
  root.innerHTML = '';
  root.appendChild(grid);
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

async function handleRemove(producto, btnEl) {
  const user = getUser();
  btnEl.disabled = true;
  const res = await favoritosApi.remove(user.id, producto.idProducto);
  if (!res.ok) {
    btnEl.disabled = false;
    return;
  }
  const card = btnEl.closest('.product-card');
  if (card) card.remove();
  toast.success('Quitado de favoritos');
  const remaining = root.querySelectorAll('.product-card').length;
  if (remaining === 0) renderEmpty();
  else meta.textContent = `${remaining} producto${remaining === 1 ? '' : 's'}`;
}

async function init() {
  if (!isLogged()) {
    renderLoginRequired();
    return;
  }
  const user = getUser();
  root.innerHTML = '<div class="spinner"></div>';
  meta.textContent = 'Cargando…';

  const favRes = await favoritosApi.list(user.id);
  if (!favRes.ok) {
    root.innerHTML = `<div class="empty-state"><i data-lucide="alert-triangle"></i><h3 class="empty-state__title">Error</h3><p>${escapeHTML(favRes.error || '')}</p></div>`;
    if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
    return;
  }
  const ids = (favRes.data || []).map((f) => f.idProducto);
  if (ids.length === 0) {
    renderEmpty();
    return;
  }

  const details = await Promise.all(ids.map((id) => productosApi.detail(id).then((r) => ({ id, r }))));
  const productos = details
    .filter(({ r }) => r.ok && Array.isArray(r.data) && r.data.length > 0)
    .map(({ id, r }) => {
      const first = r.data[0];
      return {
        idProducto: id,
        producto: first.producto,
        descripcion: first.descripcion,
        precio: first.precio,
        genero: first.genero,
        imagen: first.imagen,
        idCategoria: first.idCategoria,
        categoria: first.categoria,
      };
    });

  if (productos.length === 0) renderEmpty();
  else renderGrid(productos);
}

document.addEventListener('authchange', init);
init();
