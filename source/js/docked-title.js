/* Dock each post's heading into the existing Butterfly navbar on scroll. */
(() => {
  let current = null;
  let scheduled = false;

  function updatePosition() {
    scheduled = false;
    if (!current || !current.heading.isConnected || !current.nav.isConnected) return;

    const { header, heading, nav } = current;
    // Wait until the original title clears the navbar, avoiding two visible copies.
    const shouldDock = heading.getBoundingClientRect().bottom <= nav.offsetHeight + 8;
    header.classList.toggle('post-title-docked', shouldDock);
  }

  function requestUpdate() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(updatePosition);
    }
  }

  function updateWidth() {
    if (!current || !current.nav.isConnected) return;

    const { nav, label } = current;
    const navRect = nav.getBoundingClientRect();
    const menusRect = nav.querySelector('#menus')?.getBoundingClientRect();
    const brandRect = nav.querySelector('#blog-info .nav-site-title')?.getBoundingClientRect();
    const menusLeft = menusRect ? menusRect.left : navRect.right - 28;

    let available;
    if (window.innerWidth <= 768) {
      available = menusLeft - navRect.left - 32;
    } else {
      const center = navRect.left + navRect.width / 2;
      const brandRight = brandRect ? brandRect.right : navRect.left + 120;
      available = Math.min(680, 2 * (center - brandRight - 16), 2 * (menusLeft - center - 16));
    }

    label.style.maxWidth = Math.max(0, Math.floor(available)) + 'px';
  }

  function init() {
    const header = document.getElementById('page-header');
    const nav = document.getElementById('nav');
    const heading = document.querySelector('#body-wrap.post #post-info .post-title');

    current = null;
    header?.classList.remove('post-title-docked');
    nav?.querySelector('.nav-post-title')?.remove();
    if (!header || !nav || !heading) return;

    // Only take the h1 text, not the optional edit-link icon.
    const titleText = [...heading.childNodes]
      .filter(node => node.nodeType === 3)
      .map(node => node.textContent.trim())
      .join(' ')
      .trim() || document.title.split(' | ')[0].trim();
    if (!titleText) return;

    const label = document.createElement('span');
    label.className = 'nav-post-title';
    label.textContent = titleText;
    label.setAttribute('aria-hidden', 'true');
    nav.appendChild(label);

    current = { header, heading, nav, label };
    updateWidth();
    requestUpdate();
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', () => {
    updateWidth();
    requestUpdate();
  }, { passive: true });
  document.addEventListener('pjax:complete', init);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
