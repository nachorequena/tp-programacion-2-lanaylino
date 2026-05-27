import { escapeHTML, formatPrice, imageOrPlaceholder } from '../utils/format.js';

export function createProductCard(producto, {
  isFavorito = false,
  onFavorite,
  onAddToCart,
  showFavorite = true,
} = {}) {
  const card = document.createElement('article');
  card.className = 'product-card';
  card.dataset.productId = String(producto.idProducto);

  card.innerHTML = `
    <div class="product-card__image-wrap">
      <a href="producto.html?id=${producto.idProducto}" aria-label="Ver detalle de ${escapeHTML(producto.producto)}">
        <img
          class="product-card__image"
          src="${escapeHTML(imageOrPlaceholder(producto.imagen))}"
          alt="${escapeHTML(producto.producto)}"
          loading="lazy"
          onerror="this.onerror=null; this.src='assets/placeholder.svg';"
        />
      </a>
      ${showFavorite ? `
        <button
          type="button"
          class="product-card__fav"
          data-fav-btn
          data-active="${isFavorito ? 'true' : 'false'}"
          aria-label="${isFavorito ? 'Quitar de favoritos' : 'Agregar a favoritos'}"
        >
          <i data-lucide="heart"></i>
        </button>
      ` : ''}
    </div>
    <div class="product-card__body">
      <span class="product-card__category">
        ${escapeHTML(producto.categoria || '—')}
        ${producto.genero ? ` · ${escapeHTML(producto.genero)}` : ''}
      </span>
      <h3 class="product-card__title">
        <a href="producto.html?id=${producto.idProducto}">${escapeHTML(producto.producto)}</a>
      </h3>
      <span class="product-card__price">${formatPrice(producto.precio)}</span>
      <div class="product-card__actions">
        <button type="button" class="btn btn--primary" data-add-btn>
          <i data-lucide="shopping-bag"></i>
          <span>Elegir</span>
        </button>
      </div>
    </div>
  `;

  const favBtn = card.querySelector('[data-fav-btn]');
  if (favBtn && onFavorite) {
    favBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onFavorite(producto, favBtn);
    });
  }

  const addBtn = card.querySelector('[data-add-btn]');
  if (addBtn && onAddToCart) {
    addBtn.addEventListener('click', (e) => {
      e.preventDefault();
      onAddToCart(producto);
    });
  }

  return card;
}

export function refreshProductCardIcons(scope = document) {
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}
