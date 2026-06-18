/**
 * product-card.js — Tarjeta de producto reutilizable (catálogo y favoritos).
 *
 * createProductCard(producto, opts) devuelve un nodo <article> con imagen, categoría,
 * título, precio y acciones. Recibe callbacks para mantenerse desacoplada de la página:
 *   - onFavorite(producto, btn) : click en el corazón
 *   - onAddToCart(producto)     : click en "Elegir" (suele llevar al detalle)
 *   - isFavorito / showFavorite : estado y visibilidad del corazón
 */
import { escapeHTML, formatPrice, imageOrPlaceholder } from '../utils/format.js';

/**
 * Construye y devuelve la tarjeta de un producto como nodo <article> listo para insertar.
 * Todos los datos del producto se escapan con escapeHTML al armar el HTML. La imagen tiene
 * fallback doble: imageOrPlaceholder() para URL vacía y onerror para URL rota.
 * Los handlers se enganchan acá pero la lógica la pone la página vía callbacks, así la
 * tarjeta sirve igual en el catálogo (agregar) que en favoritos (quitar).
 *
 * @param {Object} producto - debe tener idProducto, producto (nombre), precio, imagen, categoria, genero.
 * @param {Object} [opts]
 * @param {boolean} [opts.isFavorito=false] - pinta el corazón como activo.
 * @param {(producto:Object, btn:HTMLElement) => void} [opts.onFavorite] - click en el corazón.
 * @param {(producto:Object) => void} [opts.onAddToCart] - click en "Elegir".
 * @param {boolean} [opts.showFavorite=true] - muestra u oculta el botón de favorito.
 * @returns {HTMLElement} el <article> de la tarjeta.
 */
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

  // Corazón de favorito: preventDefault + stopPropagation para no disparar el link de la tarjeta.
  const favBtn = card.querySelector('[data-fav-btn]');
  if (favBtn && onFavorite) {
    favBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onFavorite(producto, favBtn);
    });
  }

  // Botón "Elegir": delega en el callback de la página (normalmente ir al detalle).
  const addBtn = card.querySelector('[data-add-btn]');
  if (addBtn && onAddToCart) {
    addBtn.addEventListener('click', (e) => {
      e.preventDefault();
      onAddToCart(producto);
    });
  }

  return card;
}

/**
 * Reinicializa los iconos de Lucide. Se llama después de insertar tarjetas en el DOM,
 * ya que Lucide reemplaza los <i data-lucide> existentes al momento de ejecutarse.
 * @param {Document|HTMLElement} [scope=document]
 */
export function refreshProductCardIcons(scope = document) {
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}
