/* Stable fisheye tag interaction: transform-only magnification and neighbor squeeze.
 * Geometry is measured from the ORIGINAL inline layout, never from transformed
 * positions. The active label is anchored; closer neighbors compress more.
 */
(() => {
  const SELECTOR = '#aside-content .card-tags .card-tag-cloud';
  const ACTIVE_SCALE = 1.23;
  const RADIUS = 150;
  const SQUEEZE_X = .28;
  const SQUEEZE_Y = .065;
  let dispose = () => {};

  function init() {
    dispose();
    dispose = () => {};

    const cloud = document.querySelector(SELECTOR);
    if (!cloud || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const links = Array.from(cloud.querySelectorAll('a'));
    if (!links.length) return;

    const controller = new AbortController();
    const { signal } = controller;
    let items = [];
    let active = null;
    let focused = null;
    let frame = null;

    function measure() {
      // offsetLeft/Top and offsetWidth/Height are unaffected by transforms:
      // labels stay on the same lines even while the fish-eye effect animates.
      items = links.map(link => {
        const left = link.offsetLeft;
        const top = link.offsetTop;
        const width = link.offsetWidth;
        const height = link.offsetHeight;
        return {
          link, left, top, width, height,
          right: left + width,
          bottom: top + height,
          x: left + width / 2,
          y: top + height / 2
        };
      });
    }

    const distanceToPoint = (item, x, y) => Math.hypot(
      Math.max(item.left - x, 0, x - item.right),
      Math.max(item.top - y, 0, y - item.bottom)
    );

    function pickTag(x, y) {
      let closest = null;
      let nearest = Infinity;
      for (const item of items) {
        const distance = distanceToPoint(item, x, y);
        if (distance < nearest) {
          closest = item;
          nearest = distance;
        }
      }
      // In the small gaps between tags, keep the current target until the
      // pointer clearly enters its neighbor's area (4px hysteresis).
      if (active && closest?.link !== active) {
        const previous = items.find(item => item.link === active);
        if (previous && distanceToPoint(previous, x, y) <= nearest + 4 &&
            distanceToPoint(previous, x, y) < 14) {
          return active;
        }
      }
      return nearest <= 9 ? closest.link : null;
    }

    function distanceBetween(a, b) {
      const dx = Math.max(0, a.left - b.right, b.left - a.right);
      const dy = Math.max(0, a.top - b.bottom, b.top - a.bottom);
      return Math.hypot(dx, dy * 1.35);
    }

    function applyEffect(target, force = false) {
      if (!force && active === target) return;
      active = target;
      const anchor = items.find(item => item.link === target);

      for (const item of items) {
        const { link } = item;
        link.classList.toggle('tag-cloud-hovered', !!anchor && link === target);

        if (!anchor) {
          link.style.transform = '';
          continue;
        }
        if (link === target) {
          link.style.transform = `translate3d(0, -2px, 0) scale(${ACTIVE_SCALE})`;
          continue;
        }

        // Smooth proximity falloff based on original bounding-box edges.
        // A long neighbor can be squeezed more than a shorter, farther one.
        const distance = distanceBetween(anchor, item);
        const t = Math.max(0, 1 - distance / RADIUS);
        const influence = t * t * (3 - 2 * t);
        if (influence < .001) {
          link.style.transform = '';
          continue;
        }

        const sx = 1 - SQUEEZE_X * influence;
        const sy = 1 - SQUEEZE_Y * influence;
        const dx = item.x - anchor.x;
        const dy = item.y - anchor.y;
        const sameRow = Math.abs(dy) < (anchor.height + item.height) * .4;
        const horizontalGap = Math.max(0, Math.abs(dx) - (anchor.width + item.width) / 2);
        const growth = (ACTIVE_SCALE - 1) * anchor.width / 2;
        const saved = (1 - sx) * item.width / 2;
        const necessaryPush = sameRow ? Math.max(0, growth - saved - horizontalGap + 3) : 0;
        const tx = Math.sign(dx) * Math.min(18, (2 + necessaryPush) * influence);
        const ty = Math.sign(dy) * (sameRow ? 0 : 3 * influence);

        link.style.transform =
          `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
      }
    }

    function onPointerMove(event) {
      if (event.pointerType === 'touch' || focused) return;
      const rect = cloud.getBoundingClientRect();
      applyEffect(pickTag(event.clientX - rect.left, event.clientY - rect.top));
    }

    cloud.addEventListener('pointermove', onPointerMove, { signal, passive: true });
    cloud.addEventListener('pointerleave', () => {
      if (!focused) applyEffect(null);
    }, { signal });

    cloud.addEventListener('focusin', event => {
      const link = event.target.closest('a');
      if (!link || !cloud.contains(link)) return;
      focused = link;
      applyEffect(link);
    }, { signal });
    cloud.addEventListener('focusout', () => {
      requestAnimationFrame(() => {
        if (!cloud.isConnected) return;
        const link = document.activeElement.closest?.('a');
        focused = link && cloud.contains(link) ? link : null;
        if (focused) applyEffect(focused);
        else applyEffect(null);
      });
    }, { signal });

    function remeasure() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = null;
        measure();
        applyEffect(active, true);
      });
    }

    window.addEventListener('resize', remeasure, { signal, passive: true });
    document.fonts?.ready.then(() => {
      if (!signal.aborted) remeasure();
    });

    measure();
    dispose = () => {
      controller.abort();
      if (frame !== null) cancelAnimationFrame(frame);
      items.forEach(item => {
        item.link.style.transform = '';
        item.link.classList.remove('tag-cloud-hovered');
      });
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
