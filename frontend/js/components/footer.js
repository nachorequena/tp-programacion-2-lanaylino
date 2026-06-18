/**
 * footer.js — Pie de página compartido por todas las pantallas.
 *
 * Contenido estático (marca, contacto, redes). Se inyecta con renderFooter('#site-footer')
 * y luego inicializa los iconos de Lucide. El año del copyright se calcula solo.
 */
/**
 * Devuelve el HTML del footer (marca, contacto, redes y línea inferior con el año actual).
 * Es contenido fijo; no depende de sesión ni de datos del backend.
 * @returns {string}
 */
function buildFooterHTML() {
  return `
    <div class="container">
      <div class="site-footer__grid">
        <div class="site-footer__col">
          <h4>Lana &amp; Lino</h4>
          <p style="font-size: var(--text-sm); line-height: 1.6;">
            Indumentaria con identidad. Prendas hechas para durar, con materiales nobles
            y diseño atemporal.
          </p>
        </div>
        <div class="site-footer__col">
          <h4>Contacto</h4>
          <ul>
            <li>
              <a href="mailto:hola@lanaylino.com">
                <i data-lucide="mail"></i>
                hola@lanaylino.com
              </a>
            </li>
            <li>
              <a href="https://wa.me/5491100000000" target="_blank" rel="noopener">
                <i data-lucide="message-circle"></i>
                +54 9 11 0000-0000
              </a>
            </li>
            <li>
              <a href="tel:+541100000000">
                <i data-lucide="phone"></i>
                (011) 0000-0000
              </a>
            </li>
          </ul>
        </div>
        <div class="site-footer__col">
          <h4>Seguinos</h4>
          <div class="site-footer__social">
            <a href="https://instagram.com" target="_blank" rel="noopener" aria-label="Instagram">
              <i data-lucide="camera"></i>
            </a>
            <a href="https://facebook.com" target="_blank" rel="noopener" aria-label="Facebook">
              <i data-lucide="thumbs-up"></i>
            </a>
            <a href="https://tiktok.com" target="_blank" rel="noopener" aria-label="TikTok">
              <i data-lucide="music"></i>
            </a>
          </div>
        </div>
      </div>
      <div class="site-footer__bottom">
        Desarrollado por el equipo Lana &amp; Lino &middot; ${new Date().getFullYear()}
      </div>
    </div>
  `;
}

/**
 * Inyecta el footer en el contenedor indicado, le pone la clase de estilo y crea los
 * iconos de Lucide. Cada página la llama una vez al cargar.
 * @param {string} [targetSelector='#site-footer'] - selector del contenedor destino.
 */
export function renderFooter(targetSelector = '#site-footer') {
  const target = document.querySelector(targetSelector);
  if (!target) return;
  target.className = 'site-footer';
  target.innerHTML = buildFooterHTML();
  if (window.lucide) window.lucide.createIcons({ nameAttr: 'data-lucide' });
}
