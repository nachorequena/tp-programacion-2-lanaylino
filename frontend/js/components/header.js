import { getUser, isAdmin, isLogged, logout } from './auth-guard.js';
import { bindThemeToggle, getCurrentTheme } from './theme.js';
import { productosApi } from '../api/productos.api.js';

const CACHE_KEY = 'lanaylino:categorias';

function getCategoriesFromCache() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function loadCategories() {
  const cached = getCategoriesFromCache();
  if (cached) return cached;
  const { ok, data } = await productosApi.list();
  if (!ok || !Array.isArray(data)) return [];
  const unique = [...new Set(data.map((p) => p.categoria).filter(Boolean))].sort();
  sessionStorage.setItem(CACHE_KEY, JSON.stringify(unique));
  return unique;
}

function buildHeaderHTML() {
  const user = getUser();
  const logged = isLogged();
  const admin = isAdmin();
  const themeIcon = getCurrentTheme() === 'dark' ? 'sun' : 'moon';

  return `
    <div class="container site-header__inner">
      <div class="site-header__left">
        <form class="search-form" role="search" data-search-form>
          <input
            type="search"
            name="q"
            placeholder="Buscar productos..."
            aria-label="Buscar productos"
            data-search-input
          />
          <button type="submit" class="search-form__submit" aria-label="Buscar">
            <i data-lucide="search"></i>
          </button>
        </form>

        <div class="category-menu" data-category-menu>
          <button type="button" class="category-menu__trigger" data-category-trigger aria-haspopup="true" aria-expanded="false">
            <i data-lucide="layout-grid"></i>
            <span>Categorías</span>
            <i data-lucide="chevron-down"></i>
          </button>
          <div class="category-menu__dropdown" data-category-dropdown role="menu">
            <a class="category-menu__item" href="index.html">Todos los productos</a>
          </div>
        </div>
      </div>

      <a href="index.html" class="brand" aria-label="Lana y Lino, ir al inicio">
        Lana <span class="brand__ampersand">&</span> Lino
      </a>

      <div class="site-header__right">
        ${logged ? `
          <a href="favoritos.html" class="icon-btn" aria-label="Mis favoritos">
            <i data-lucide="heart"></i>
          </a>
          <a href="carrito.html" class="icon-btn" aria-label="Mi carrito">
            <i data-lucide="shopping-bag"></i>
          </a>
          <a href="perfil.html" class="user-chip icon-btn--user-text" aria-label="Mi perfil">
            <i data-lucide="user"></i>
            <span>${user.nombre.split(' ')[0] || 'Mi cuenta'}</span>
          </a>
          ${admin ? `
            <a href="admin.html" class="btn btn--secondary btn--sm" aria-label="Gestionar productos">
              <i data-lucide="settings"></i>
              <span>Gestionar</span>
            </a>
          ` : ''}
          <button type="button" class="icon-btn" data-logout-btn aria-label="Cerrar sesión">
            <i data-lucide="log-out"></i>
          </button>
        ` : `
          <a href="favoritos.html" class="icon-btn" aria-label="Mis favoritos">
            <i data-lucide="heart"></i>
          </a>
          <a href="carrito.html" class="icon-btn" aria-label="Mi carrito">
            <i data-lucide="shopping-bag"></i>
          </a>
          <a href="login.html" class="btn btn--primary btn--sm">
            <i data-lucide="log-in"></i>
            <span>Ingresar</span>
          </a>
        `}
        <button type="button" class="icon-btn site-header__search-toggle" data-mobile-search-toggle aria-label="Buscar">
          <i data-lucide="search"></i>
        </button>
        <button type="button" class="icon-btn" data-theme-toggle aria-label="Cambiar tema">
          <i data-lucide="${themeIcon}"></i>
        </button>
      </div>
    </div>

    <div class="site-header__mobile-search" data-mobile-search-bar hidden>
      <div class="container">
        <form class="search-form search-form--mobile" data-mobile-search-form role="search">
          <input
            type="search"
            name="q"
            placeholder="Buscar productos..."
            aria-label="Buscar productos"
            data-mobile-search-input
          />
          <button type="submit" class="search-form__submit" aria-label="Buscar">
            <i data-lucide="search"></i>
          </button>
        </form>
      </div>
    </div>
  `;
}

async function populateCategoriesDropdown(dropdownEl) {
  const categories = await loadCategories();
  if (!categories.length) return;
  const items = categories
    .map((c) => `<a class="category-menu__item" href="index.html?categoria=${encodeURIComponent(c)}">${c}</a>`)
    .join('');
  dropdownEl.insertAdjacentHTML('beforeend', items);
}

function bindHeader(headerEl) {
  const searchForm = headerEl.querySelector('[data-search-form]');
  const searchInput = headerEl.querySelector('[data-search-input]');
  const mobileSearchBar = headerEl.querySelector('[data-mobile-search-bar]');
  const mobileSearchToggle = headerEl.querySelector('[data-mobile-search-toggle]');
  const mobileSearchForm = headerEl.querySelector('[data-mobile-search-form]');
  const mobileSearchInput = headerEl.querySelector('[data-mobile-search-input]');

  const currentQ = new URLSearchParams(window.location.search).get('q') || '';
  if (searchInput) searchInput.value = currentQ;
  if (mobileSearchInput) mobileSearchInput.value = currentQ;

  searchForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = (searchInput?.value || '').trim();
    const target = new URL('index.html', window.location.href);
    if (q) target.searchParams.set('q', q);
    window.location.href = target.toString();
  });

  mobileSearchToggle?.addEventListener('click', () => {
    const isHidden = mobileSearchBar.hasAttribute('hidden');
    mobileSearchBar.toggleAttribute('hidden', !isHidden);
    if (isHidden) setTimeout(() => mobileSearchInput?.focus(), 50);
  });

  mobileSearchForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = (mobileSearchInput?.value || '').trim();
    const target = new URL('index.html', window.location.href);
    if (q) target.searchParams.set('q', q);
    window.location.href = target.toString();
  });

  const categoryMenu = headerEl.querySelector('[data-category-menu]');
  const categoryTrigger = headerEl.querySelector('[data-category-trigger]');
  const categoryDropdown = headerEl.querySelector('[data-category-dropdown]');

  if (categoryMenu && categoryTrigger) {
    categoryTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = categoryMenu.getAttribute('data-open') === 'true';
      categoryMenu.setAttribute('data-open', open ? 'false' : 'true');
      categoryTrigger.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
    document.addEventListener('click', (e) => {
      if (!categoryMenu.contains(e.target)) {
        categoryMenu.setAttribute('data-open', 'false');
        categoryTrigger.setAttribute('aria-expanded', 'false');
      }
    });
    populateCategoriesDropdown(categoryDropdown);
  }

  const themeToggle = headerEl.querySelector('[data-theme-toggle]');
  bindThemeToggle(themeToggle);

  const logoutBtn = headerEl.querySelector('[data-logout-btn]');
  logoutBtn?.addEventListener('click', () => logout('index.html'));
}

export function renderHeader(targetSelector = '#site-header') {
  const target = document.querySelector(targetSelector);
  if (!target) return;
  target.className = 'site-header';
  target.innerHTML = buildHeaderHTML();
  bindHeader(target);
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

document.addEventListener('authchange', () => {
  const target = document.querySelector('#site-header');
  if (target) renderHeader('#site-header');
});
