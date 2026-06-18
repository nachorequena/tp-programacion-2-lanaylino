/**
 * admin.js — Panel de administración (admin.html). Solo rol "admin".
 *
 * Guard: sin sesión o sin rol admin muestra "acceso restringido". Tiene tres pestañas:
 *   - Crear producto: cargarProducto y luego un crearInventario por cada variante cargada.
 *   - Gestionar stock: lista productos, y al elegir uno edita el stock de cada variante
 *     con modificarStock (el backend solo permite cambiar stock, no el resto de los datos).
 *   - Categorías: crearCategoria e invalida el cache de categorías del header.
 */
import { isLogged, isAdmin } from '../components/auth-guard.js';
import { productosApi } from '../api/productos.api.js';
import { categoriasApi } from '../api/categorias.api.js';
import { toast } from '../components/toast.js';
import { escapeHTML, formatPrice, imageOrPlaceholder, capitalize } from '../utils/format.js';

const root = document.querySelector('[data-root]');

// Estado del panel: pestaña activa, datos cargados y borradores en edición.
const state = {
  tab: 'crear',            // 'crear' | 'stock' | 'categorias'
  productos: [],           // listado para la pestaña de stock
  categorias: [],          // categorías para el select y la pestaña de categorías
  draftVariants: [],       // variantes que se van agregando al crear un producto (aún sin guardar)
  selectedProductId: null, // producto elegido en la pestaña de stock
};

/** Pantalla de acceso denegado para usuarios no admin. */
function notAuthorized() {
  root.innerHTML = `
    <div class="empty-state">
      <i data-lucide="shield-alert"></i>
      <h3 class="empty-state__title">Acceso restringido</h3>
      <p>Esta sección es solo para administradores.</p>
      <a href="index.html" class="btn btn--primary btn--lg">Volver al catálogo</a>
    </div>
  `;
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

/** Devuelve el HTML de la barra de pestañas, marcando la activa según state.tab. */
function renderTabs() {
  const tabs = [
    { key: 'crear', label: 'Crear producto', icon: 'package-plus' },
    { key: 'stock', label: 'Gestionar stock', icon: 'boxes' },
    { key: 'categorias', label: 'Categorías', icon: 'tags' },
  ];
  return `
    <div class="admin-tabs" role="tablist">
      ${tabs.map((t) => `
        <button type="button" class="admin-tab" role="tab" data-tab="${t.key}" data-active="${t.key === state.tab}">
          <i data-lucide="${t.icon}"></i>
          <span>${t.label}</span>
        </button>
      `).join('')}
    </div>
  `;
}

/** Devuelve el HTML de la pestaña "Crear producto": formulario + tabla de variantes. */
function renderCrearProducto() {
  const catOptions = state.categorias
    .map((c) => `<option value="${c.id_categoria}">${escapeHTML(c.nombre)}</option>`)
    .join('');

  return `
    <div class="admin-section">
      <div class="admin-section__head">
        <h2>Cargar producto nuevo</h2>
        <p>Completá los datos del producto y agregá al menos una variante de inventario antes de confirmar.</p>
      </div>

      <form class="form admin-form" data-create-form>
        <div class="form-row">
          <div class="form-field">
            <label class="form-field__label" for="p-nombre">Nombre</label>
            <input type="text" id="p-nombre" name="nombre" class="form-control" required maxlength="255" />
          </div>
          <div class="form-field">
            <label class="form-field__label" for="p-precio">Precio</label>
            <input type="number" id="p-precio" name="precio" class="form-control" required min="0" step="100" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-field">
            <label class="form-field__label" for="p-genero">Género</label>
            <select id="p-genero" name="genero" class="form-control" required>
              <option value="Mujer">Mujer</option>
              <option value="Hombre">Hombre</option>
              <option value="Unisex">Unisex</option>
            </select>
          </div>
          <div class="form-field">
            <label class="form-field__label" for="p-categoria">Categoría</label>
            <select id="p-categoria" name="id_categoria" class="form-control" required>
              <option value="">Seleccionar categoría…</option>
              ${catOptions}
            </select>
          </div>
        </div>
        <div class="form-field">
          <label class="form-field__label" for="p-imagen">URL de imagen</label>
          <input type="url" id="p-imagen" name="imagen" class="form-control" required placeholder="https://..." maxlength="255" />
        </div>
        <div class="form-field">
          <label class="form-field__label" for="p-descripcion">Descripción</label>
          <textarea id="p-descripcion" name="descripcion" class="form-control" required maxlength="255" rows="3"></textarea>
        </div>

        <fieldset class="payment-fieldset">
          <legend>Variantes de inventario</legend>
          <div class="variants-table" data-variants-table>
            ${renderVariantsTable()}
          </div>
          <div class="variants-add">
            <input type="text" placeholder="Talle (ej: M, 40)" data-v-talle class="form-control" maxlength="20" />
            <input type="text" placeholder="Color (ej: crudo)" data-v-color class="form-control" maxlength="50" />
            <input type="number" placeholder="Stock" data-v-stock class="form-control" min="0" />
            <button type="button" class="btn btn--secondary" data-add-variant>
              <i data-lucide="plus"></i>
              Agregar
            </button>
          </div>
        </fieldset>

        <div class="form-field__error" data-error></div>
        <button type="submit" class="btn btn--primary btn--lg btn--block" data-submit>
          <i data-lucide="save"></i>
          Crear producto
        </button>
      </form>
    </div>
  `;
}

/** Devuelve el HTML de la tabla de variantes en borrador (las que se van a crear). */
function renderVariantsTable() {
  if (state.draftVariants.length === 0) {
    return `<p class="form-field__hint">Aún no agregaste variantes. Necesitás al menos una.</p>`;
  }
  return `
    <table class="data-table">
      <thead><tr><th>Talle</th><th>Color</th><th>Stock</th><th></th></tr></thead>
      <tbody>
        ${state.draftVariants.map((v, i) => `
          <tr>
            <td>${escapeHTML(v.talle)}</td>
            <td>${escapeHTML(capitalize(v.color))}</td>
            <td>${v.stock}</td>
            <td><button type="button" class="btn btn--ghost btn--sm" data-remove-variant="${i}"><i data-lucide="x"></i></button></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

/** Vuelve a pintar solo la tabla de variantes (tras agregar o quitar una) y reengancha sus botones. */
function rerenderVariants() {
  const box = root.querySelector('[data-variants-table]');
  if (box) {
    box.innerHTML = renderVariantsTable();
    bindVariantRowActions();
    if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
  }
}

/** Conecta el botón de borrar de cada fila de variante en borrador. */
function bindVariantRowActions() {
  root.querySelectorAll('[data-remove-variant]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.removeVariant);
      state.draftVariants.splice(i, 1);
      rerenderVariants();
    });
  });
}

/**
 * Conecta la pestaña "Crear producto": el botón para agregar variantes al borrador (con
 * validación y chequeo de combinación talle+color repetida) y el submit del formulario.
 */
function bindCrearProducto() {
  const form = root.querySelector('[data-create-form]');
  const errorEl = root.querySelector('[data-error]');
  const submitBtn = root.querySelector('[data-submit]');

  // Agregar una variante (talle + color + stock) al borrador, validando antes.
  root.querySelector('[data-add-variant]').addEventListener('click', () => {
    const talle = root.querySelector('[data-v-talle]').value.trim();
    const color = root.querySelector('[data-v-color]').value.trim().toLowerCase();
    const stock = Number(root.querySelector('[data-v-stock]').value);
    if (!talle || !color || !Number.isFinite(stock) || stock < 0) {
      toast.warning('Completá talle, color y stock (>= 0)');
      return;
    }
    if (state.draftVariants.some((v) => v.talle === talle && v.color === color)) {
      toast.warning('Ya cargaste esa combinación de talle + color');
      return;
    }
    state.draftVariants.push({ talle, color, stock });
    root.querySelector('[data-v-talle]').value = '';
    root.querySelector('[data-v-color]').value = '';
    root.querySelector('[data-v-stock]').value = '';
    rerenderVariants();
  });

  bindVariantRowActions();

  // Submit: crea el producto y, con el id devuelto, crea cada variante de inventario.
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.textContent = '';
    if (state.draftVariants.length === 0) {
      errorEl.textContent = 'Tenés que agregar al menos una variante de inventario.';
      return;
    }
    const data = Object.fromEntries(new FormData(form));
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i data-lucide="loader"></i> Creando…';
    if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });

    // Paso 1: crear el producto. El backend devuelve el idProducto recién creado.
    const payload = {
      nombre: data.nombre,
      descripcion: data.descripcion,
      precio: Number(data.precio),
      genero: data.genero,
      id_categoria: Number(data.id_categoria),
      imagen: data.imagen,
    };
    const res = await productosApi.create(payload);
    if (!res.ok || !res.data || !res.data[0]) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i data-lucide="save"></i> Crear producto';
      if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
      errorEl.textContent = res.error || 'No pudimos crear el producto.';
      return;
    }
    // Paso 2: crear todas las variantes en paralelo, asociadas a ese idProducto.
    const idProducto = res.data[0].idProducto;
    const inventarioResults = await Promise.all(
      state.draftVariants.map((v) =>
        productosApi.createInventory({
          talle: v.talle,
          color: v.color,
          stock: v.stock,
          id_producto: idProducto,
        }),
      ),
    );
    const failed = inventarioResults.filter((r) => !r.ok).length;
    if (failed) {
      toast.warning(`Producto creado, pero ${failed} variante${failed === 1 ? '' : 's'} falló al cargar.`);
    } else {
      toast.success('Producto creado con sus variantes');
    }
    // Limpia el borrador, invalida caches y salta a la pestaña de stock ya actualizada.
    state.draftVariants = [];
    state.productos = [];
    sessionStorage.removeItem('lanaylino:categorias'); // el header recalculará categorías
    state.tab = 'stock';
    await loadProductos();
    render();
  });
}

/** Devuelve el HTML de la pestaña "Gestionar stock": buscador + lista + panel de detalle. */
function renderGestionarStock() {
  return `
    <div class="admin-section">
      <div class="admin-section__head">
        <h2>Gestionar stock</h2>
        <p>Buscá un producto y modificá el stock de cada variante.</p>
        <div class="admin-info">
          <i data-lucide="info"></i>
          <span>El backend solo permite modificar el stock. Nombre, precio, descripción, categoría e imagen no se pueden editar después de creados.</span>
        </div>
      </div>

      <input type="search" class="form-control" placeholder="Buscar por nombre…" data-stock-search />

      <div class="admin-grid">
        <div class="admin-list" data-products-list></div>
        <div class="admin-detail" data-product-detail>
          <div class="empty-state" style="padding: var(--space-6) var(--space-4);">
            <i data-lucide="package"></i>
            <p>Elegí un producto de la izquierda para ver y editar sus variantes.</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Conecta la pestaña "Gestionar stock": el buscador (filtra la lista en el cliente) y la
 * selección de un producto (carga sus variantes en el panel de detalle).
 */
function bindGestionarStock() {
  const search = root.querySelector('[data-stock-search]');
  const listEl = root.querySelector('[data-products-list]');

  // Pinta la lista de productos aplicando el texto del buscador. Se redefine como closure
  // para reusarse en cada tecleo y al seleccionar (refresca el resaltado del activo).
  function renderList() {
    const q = search.value.trim().toLowerCase();
    const filtered = state.productos.filter((p) =>
      !q || String(p.producto).toLowerCase().includes(q),
    );
    if (filtered.length === 0) {
      listEl.innerHTML = `<p class="form-field__hint" style="padding: var(--space-3)">Sin productos.</p>`;
      return;
    }
    listEl.innerHTML = filtered.map((p) => `
      <button type="button" class="admin-list__item" data-pid="${p.idProducto}" data-active="${state.selectedProductId === p.idProducto}">
        <img src="${escapeHTML(imageOrPlaceholder(p.imagen))}" alt=""
             onerror="this.onerror=null; this.src='assets/placeholder.svg';" />
        <div>
          <span class="admin-list__name">${escapeHTML(p.producto)}</span>
          <span class="admin-list__meta">${escapeHTML(p.categoria || '')} · ${formatPrice(p.precio)}</span>
        </div>
      </button>
    `).join('');
    listEl.querySelectorAll('[data-pid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedProductId = Number(btn.dataset.pid);
        renderList();
        loadVariants(state.selectedProductId);
      });
    });
  }
  search.addEventListener('input', renderList);
  renderList();
}

/**
 * Carga las variantes de un producto y arma el panel de detalle con un input de stock por
 * fila y su botón guardar (cada uno llama a modificarStock para esa variante).
 * @param {number} id - idProducto seleccionado.
 */
async function loadVariants(id) {
  const detailEl = root.querySelector('[data-product-detail]');
  detailEl.innerHTML = '<div class="spinner"></div>';
  const res = await productosApi.detail(id);
  if (!res.ok || !Array.isArray(res.data) || res.data.length === 0) {
    detailEl.innerHTML = `<p class="form-field__hint">Sin variantes cargadas para este producto.</p>`;
    return;
  }
  const rows = res.data;
  const first = rows[0];
  detailEl.innerHTML = `
    <div class="admin-detail__head">
      <img src="${escapeHTML(imageOrPlaceholder(first.imagen))}" alt=""
           onerror="this.onerror=null; this.src='assets/placeholder.svg';" />
      <div>
        <h3>${escapeHTML(first.producto)}</h3>
        <span class="chip">${escapeHTML(first.categoria || '')}</span>
        <span class="chip">${escapeHTML(first.genero || '')}</span>
      </div>
    </div>
    <table class="data-table">
      <thead><tr><th>Talle</th><th>Color</th><th>Stock</th><th></th></tr></thead>
      <tbody>
        ${rows.map((r) => `
          <tr data-inv="${r.idInventario}">
            <td>${escapeHTML(r.talle)}</td>
            <td>${escapeHTML(capitalize(r.color))}</td>
            <td>
              <input type="number" class="form-control" min="0" value="${r.stock}" data-stock-input />
            </td>
            <td>
              <button type="button" class="btn btn--primary btn--sm" data-save-stock>
                <i data-lucide="save"></i>
                Guardar
              </button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
  // Cada botón "Guardar" actualiza el stock de su fila (su idInventario) por separado.
  detailEl.querySelectorAll('[data-save-stock]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const row = btn.closest('[data-inv]');
      const idInv = Number(row.dataset.inv);
      const stockInput = row.querySelector('[data-stock-input]');
      const newStock = Number(stockInput.value);
      if (!Number.isFinite(newStock) || newStock < 0) {
        toast.warning('Ingresá un stock válido (>= 0)');
        return;
      }
      btn.disabled = true;
      const res = await productosApi.updateStock({ id_inventario: idInv, stock: newStock });
      btn.disabled = false;
      if (res.ok) toast.success('Stock actualizado');
    });
  });
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

/** Devuelve el HTML de la pestaña "Categorías": formulario de alta + lista de existentes. */
function renderCategorias() {
  return `
    <div class="admin-section">
      <div class="admin-section__head">
        <h2>Categorías</h2>
        <p>Crear nuevas categorías para clasificar productos.</p>
      </div>

      <form class="form admin-form" data-cat-form>
        <div class="form-field">
          <label class="form-field__label" for="cat-nombre">Nombre de la categoría</label>
          <input type="text" id="cat-nombre" name="nombre" class="form-control" required maxlength="50" />
        </div>
        <div class="form-field__error" data-error></div>
        <button type="submit" class="btn btn--primary" data-submit>
          <i data-lucide="plus"></i>
          Crear categoría
        </button>
      </form>

      <h3 style="font-family: var(--font-display); margin-top: var(--space-5);">Existentes</h3>
      <ul class="cat-list">
        ${state.categorias.map((c) => `
          <li><span class="chip">#${c.id_categoria}</span> ${escapeHTML(c.nombre)}</li>
        `).join('') || '<li class="form-field__hint">Aún no hay categorías.</li>'}
      </ul>
    </div>
  `;
}

/** Conecta el formulario de alta de categoría: crea, invalida cache y recarga la pestaña. */
function bindCategorias() {
  const form = root.querySelector('[data-cat-form]');
  const errorEl = root.querySelector('[data-error]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.textContent = '';
    const nombre = (new FormData(form).get('nombre') || '').toString().trim();
    if (!nombre) return;
    const res = await categoriasApi.create(nombre);
    if (!res.ok) {
      errorEl.textContent = res.error || 'No pudimos crear la categoría.';
      return;
    }
    toast.success('Categoría creada');
    form.reset();
    sessionStorage.removeItem('lanaylino:categorias'); // el header recalculará categorías
    await loadCategorias();
    render();
  });
}

/** Carga el listado de productos en el estado (para la pestaña de stock). */
async function loadProductos() {
  const res = await productosApi.list();
  state.productos = res.ok && Array.isArray(res.data) ? res.data : [];
}

/** Carga las categorías en el estado (para el select de crear y la lista de categorías). */
async function loadCategorias() {
  const res = await categoriasApi.list();
  state.categorias = res.ok && Array.isArray(res.data) ? res.data : [];
}

/**
 * Renderiza la pestaña activa: arma tabs + contenido, conecta el cambio de pestaña y luego
 * engancha los eventos propios de esa pestaña. Se vuelve a llamar en cada navegación interna.
 */
function render() {
  let content;
  if (state.tab === 'crear') content = renderCrearProducto();
  else if (state.tab === 'stock') content = renderGestionarStock();
  else content = renderCategorias();

  root.innerHTML = renderTabs() + content;

  // Cambio de pestaña: actualiza el estado, limpia la selección y re-renderiza.
  root.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tab = btn.dataset.tab;
      state.selectedProductId = null;
      render();
    });
  });

  // Engancha los eventos según la pestaña que se está mostrando.
  if (state.tab === 'crear') bindCrearProducto();
  else if (state.tab === 'stock') bindGestionarStock();
  else bindCategorias();

  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}

/**
 * Punto de entrada. Guard: si no hay sesión o no es admin, muestra acceso restringido.
 * Si pasa, carga productos y categorías en paralelo y renderiza el panel.
 */
async function init() {
  if (!isLogged() || !isAdmin()) {
    notAuthorized();
    return;
  }
  root.innerHTML = '<div class="spinner"></div>';
  await Promise.all([loadProductos(), loadCategorias()]);
  render();
}

init();
