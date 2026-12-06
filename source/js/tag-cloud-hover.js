/* Motion Primitives / React Bits Dock-inspired distance-to-size magnification.
 * Change the label's actual font size (not its transform) so inline layout
 * can make room for neighbors. No skew, rotation or overlapping transforms.
 */
(() => {
  const SELECTOR = '#aside-content .card-tags .card-tag-cloud';
  const RADIUS = 185;
  const MAX_SCALE = 1.27;
  let dispose = () => {};

  function init() {
    dispose();
    dispose = () => {};

    const cloud = document.querySelector(SELECTOR);
    if (!cloud || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const links = [...cloud.querySelectorAll('a')];
    if (!links.length) return;

    const controller = new AbortController();
    const { signal } = controller;
    let frame = null;
    let pointer = null;
    let focusTag = null;

    const items = links.map(link => ({
      link,
      originalSize: link.style.fontSize,
      baseSize: parseFloat(getComputedStyle(link).fontSize),
      centerX: 0,
      centerY: 0,
      appliedSize: null
    }));

    const measure = () => {
      const origin = cloud.getBoundingClientRect();
      items.forEach(item => {
        const rect = item.link.getBoundingClientRect();
        item.centerX = rect.left - origin.left + rect.width / 2;
        item.centerY = rect.top - origin.top + rect.height / 2;
      });
    };

    const reset = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      items.forEach(item => {
        item.link.style.fontSize = item.originalSize;
        item.link.classList.remove('tag-cloud-hovered');
        item.appliedSize = null;
      });
    };

    function render(x, y) {
      frame = null;
      let nearest = null;
      let nearestDistance = Infinity;

      items.forEach(item => {
        // Distance falloff inspired by magnifying dock controls, adapted
        // to two-dimensional, wrapping text instead of a one-row icon dock.
        const dx = item.centerX - x;
        const dy = (item.centerY - y) * 1.3;
        const distance = Math.hypot(dx, dy);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = item;
        }

        const closeness = Math.max(0, 1 - distance / RADIUS);
        const smooth = closeness * closeness * (3 - 2 * closeness);
        const target = item.baseSize * (1 + (MAX_SCALE - 1) * smooth);

        if (item.appliedSize === null || Math.abs(target - item.appliedSize) >= .08) {
          item.link.style.fontSize = `${target.toFixed(2)}px`;
          item.appliedSize = target;
        }
      });
      items.forEach(item =>
        item.link.classList.toggle('tag-cloud-hovered', item === nearest && nearestDistance < RADIUS)
      );
    }

    function requestRender(x, y) {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => render(x, y));
    }

    function onPointerMove(event) {
      if (event.pointerType === 'touch' || focusTag) return;
      pointer = { x: event.clientX, y: event.clientY };
      const origin = cloud.getBoundingClientRect();
      requestRender(pointer.x - origin.left, pointer.y - origin.top);
    }

    cloud.addEventListener('pointermove', onPointerMove, { signal });
    cloud.addEventListener('pointerleave', () => {
      pointer = null;
      if (!focusTag) reset();
    }, { signal });

    cloud.addEventListener('focusin', event => {
      const tag = event.target.closest('a');
      if (!tag || !cloud.contains(tag)) return;
      focusTag = tag;
      const item = items.find(value => value.link === tag);
      if (item) requestRender(item.centerX, item.centerY);
    }, { signal });

    cloud.addEventListener('focusout', () => {
      requestAnimationFrame(() => {
        if (!cloud.isConnected) return;
        focusTag = cloud.contains(document.activeElement) ? document.activeElement : null;
        if (!focusTag) reset();
      });
    }, { signal });

    const onResize = () => {
      reset();
      // Measure the new wrapped positions without animated size changes.
      cloud.classList.add('tag-cloud-measuring');
      measure();
      cloud.classList.remove('tag-cloud-measuring');
      if (pointer) {
        const origin = cloud.getBoundingClientRect();
        requestRender(pointer.x - origin.left, pointer.y - origin.top);
      }
    };
    window.addEventListener('resize', onResize, { signal, passive: true });

    measure();
    dispose = () => {
      controller.abort();
      reset();
    };
  }

  document.addEventListener('pjax:complete', init);
  document.addEventListener('pjax:send', () => {
    dispose();
    dispose = () => {};
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
