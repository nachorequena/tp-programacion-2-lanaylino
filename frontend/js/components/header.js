import { getUser, isAdmin, isLogged, logout } from './auth-guard.js';
import { bindThemeToggle, getCurrentTheme } from './theme.js';
import { productosApi } from '../api/productos.api.js';
import { escapeHTML } from '../utils/format.js';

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
  const themeLabel = getCurrentTheme() === 'dark' ? 'Modo claro' : 'Modo oscuro';
  const initials = logged && user
    ? ((user.nombre || '').charAt(0) + (user.apellido || '').charAt(0)).toUpperCase()
    : 'U';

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
          <a href="favoritos.html" class="icon-btn header-item-mobile-hide" aria-label="Mis favoritos">
            <i data-lucide="heart"></i>
          </a>
          <a href="carrito.html" class="icon-btn" aria-label="Mi carrito">
            <i data-lucide="shopping-bag"></i>
          </a>
          <a href="perfil.html" class="user-chip icon-btn--user-text header-item-mobile-hide" aria-label="Mi perfil">
            <i data-lucide="user"></i>
            <span>${escapeHTML(user.nombre.split(' ')[0] || 'Mi cuenta')}</span>
          </a>
          ${admin ? `
            <a href="admin.html" class="btn btn--secondary btn--sm header-item-mobile-hide" aria-label="Gestionar productos">
              <i data-lucide="settings"></i>
              <span>Gestionar</span>
            </a>
          ` : ''}
          <button type="button" class="icon-btn header-item-mobile-hide" data-logout-btn aria-label="Cerrar sesión">
            <i data-lucide="log-out"></i>
          </button>
        ` : `
          <a href="favoritos.html" class="icon-btn header-item-mobile-hide" aria-label="Mis favoritos">
            <i data-lucide="heart"></i>
          </a>
          <a href="carrito.html" class="icon-btn" aria-label="Mi carrito">
            <i data-lucide="shopping-bag"></i>
          </a>
          <a href="login.html" class="btn btn--primary btn--sm header-item-mobile-hide">
            <i data-lucide="log-in"></i>
            <span>Ingresar</span>
          </a>
        `}
        <button type="button" class="icon-btn site-header__search-toggle header-item-mobile-hide" data-mobile-search-toggle aria-label="Buscar">
          <i data-lucide="search"></i>
        </button>
        <button type="button" class="icon-btn header-item-mobile-hide" data-theme-toggle aria-label="Cambiar tema">
          <i data-lucide="${themeIcon}"></i>
        </button>
        <button type="button" class="icon-btn site-header__hamburger" data-hamburger aria-label="Abrir menú" aria-expanded="false">
          <i data-lucide="menu"></i>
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

    <div class="nav-drawer" data-nav-drawer aria-hidden="true">
      <div class="nav-drawer__header">
        <a href="index.html" class="brand brand--drawer">
          Lana <span class="brand__ampersand">&</span> Lino
        </a>
        <button type="button" class="icon-btn" data-drawer-close aria-label="Cerrar menú">
          <i data-lucide="x"></i>
        </button>
      </div>

      <div class="nav-drawer__search">
        <form class="search-form" data-drawer-search-form role="search">
          <input
            type="search"
            name="q"
            placeholder="Buscar productos..."
            aria-label="Buscar"
            data-drawer-search-input
          />
          <button type="submit" class="search-form__submit" aria-label="Buscar">
            <i data-lucide="search"></i>
          </button>
        </form>
      </div>

      <nav class="nav-drawer__nav">
        ${logged ? `
          <div class="nav-drawer__user">
            <div class="nav-drawer__avatar">${escapeHTML(initials)}</div>
            <div class="nav-drawer__user-info">
              <span class="nav-drawer__user-name">${escapeHTML((user.nombre || '') + ' ' + (user.apellido || ''))}</span>
              <span class="nav-drawer__user-role">${escapeHTML(user.rol || '')}</span>
            </div>
          </div>
          <div class="nav-drawer__divider"></div>
        ` : ''}

        <a href="index.html" class="nav-drawer__item">
          <i data-lucide="layout-grid"></i>
          Catálogo
        </a>
        <a href="favoritos.html" class="nav-drawer__item">
          <i data-lucide="heart"></i>
          Favoritos
        </a>
        <a href="carrito.html" class="nav-drawer__item">
          <i data-lucide="shopping-bag"></i>
          Carrito
        </a>

        ${logged ? `
          <a href="perfil.html" class="nav-drawer__item">
            <i data-lucide="user"></i>
            Mi perfil
          </a>
          ${admin ? `
            <a href="admin.html" class="nav-drawer__item">
              <i data-lucide="settings"></i>
              Gestionar productos
            </a>
          ` : ''}
          <div class="nav-drawer__divider"></div>
          <button type="button" class="nav-drawer__item nav-drawer__item--danger" data-drawer-logout>
            <i data-lucide="log-out"></i>
            Cerrar sesión
          </button>
        ` : `
          <div class="nav-drawer__divider"></div>
          <a href="login.html" class="nav-drawer__item nav-drawer__item--primary">
            <i data-lucide="log-in"></i>
            Iniciar sesión
          </a>
        `}
      </nav>

      <div class="nav-drawer__footer">
        <button type="button" class="nav-drawer__theme-btn" data-drawer-theme-toggle>
          <i data-lucide="${themeIcon}"></i>
          ${themeLabel}
        </button>
      </div>
    </div>

    <div class="nav-drawer__overlay" data-drawer-overlay></div>
  `;
}

async function populateCategoriesDropdown(dropdownEl) {
  const categories = await loadCategories();
  if (!categories.length) return;
  const items = categories
    .map((c) => `<a class="category-menu__item" href="index.html?categoria=${encodeURIComponent(c)}">${escapeHTML(c)}</a>`)
    .join('');
  dropdownEl.insertAdjacentHTML('beforeend', items);
}

function bindHeader(headerEl) {
  const currentQ = new URLSearchParams(window.location.search).get('q') || '';

  /* ---- Desktop search ---- */
  const searchForm = headerEl.querySelector('[data-search-form]');
  const searchInput = headerEl.querySelector('[data-search-input]');
  if (searchInput) searchInput.value = currentQ;
  searchForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = (searchInput?.value || '').trim();
    const target = new URL('index.html', window.location.href);
    if (q) target.searchParams.set('q', q);
    window.location.href = target.toString();
  });

  /* ---- Mobile search bar (tablets) ---- */
  const mobileSearchBar = headerEl.querySelector('[data-mobile-search-bar]');
  const mobileSearchToggle = headerEl.querySelector('[data-mobile-search-toggle]');
  const mobileSearchForm = headerEl.querySelector('[data-mobile-search-form]');
  const mobileSearchInput = headerEl.querySelector('[data-mobile-search-input]');
  if (mobileSearchInput) mobileSearchInput.value = currentQ;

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

  /* ---- Category dropdown ---- */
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

  /* ---- Desktop theme toggle ---- */
  const themeToggle = headerEl.querySelector('[data-theme-toggle]');
  bindThemeToggle(themeToggle);

  /* ---- Desktop logout ---- */
  const logoutBtn = headerEl.querySelector('[data-logout-btn]');
  logoutBtn?.addEventListener('click', () => logout('index.html'));

  /* ---- Nav drawer ---- */
  const drawer = headerEl.querySelector('[data-nav-drawer]');
  const drawerOverlay = headerEl.querySelector('[data-drawer-overlay]');
  const hamburger = headerEl.querySelector('[data-hamburger]');
  const drawerClose = headerEl.querySelector('[data-drawer-close]');

  function openDrawer() {
    drawer.setAttribute('data-open', 'true');
    drawerOverlay.setAttribute('data-open', 'true');
    drawer.removeAttribute('aria-hidden');
    hamburger?.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    drawer.setAttribute('data-open', 'false');
    drawerOverlay.setAttribute('data-open', 'false');
    drawer.setAttribute('aria-hidden', 'true');
    hamburger?.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  hamburger?.addEventListener('click', openDrawer);
  drawerClose?.addEventListener('click', closeDrawer);
  drawerOverlay?.addEventListener('click', closeDrawer);

  const _escHandler = (e) => { if (e.key === 'Escape') closeDrawer(); };
  document.addEventListener('keydown', _escHandler);

  /* ---- Drawer search ---- */
  const drawerSearchForm = headerEl.querySelector('[data-drawer-search-form]');
  const drawerSearchInput = headerEl.querySelector('[data-drawer-search-input]');
  if (drawerSearchInput) drawerSearchInput.value = currentQ;
  drawerSearchForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = (drawerSearchInput?.value || '').trim();
    const target = new URL('index.html', window.location.href);
    if (q) target.searchParams.set('q', q);
    window.location.href = target.toString();
  });

  /* ---- Drawer theme toggle ---- */
  const drawerThemeBtn = headerEl.querySelector('[data-drawer-theme-toggle]');
  bindThemeToggle(drawerThemeBtn);

  /* ---- Drawer logout ---- */
  const drawerLogout = headerEl.querySelector('[data-drawer-logout]');
  drawerLogout?.addEventListener('click', () => {
    closeDrawer();
    logout('index.html');
  });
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
