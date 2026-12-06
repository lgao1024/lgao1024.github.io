/* Per-grapheme fisheye: keep the real text and line breaks untouched.
 * An aria-hidden visual glyph layer morphs smoothly between hovered labels;
 * each character has its own position-dependent scale, squeeze and drift.
 */
(() => {
  const SELECTOR = '#aside-content .card-tags .card-tag-cloud';
  const NEIGHBOR_RADIUS = 150;
  let dispose = () => {};

  const smoothstep = value => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  };

  const graphemes = text => {
    if (typeof Intl.Segmenter === 'function') {
      return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)]
        .map(part => ({ text: part.segment, index: part.index }));
    }
    let index = 0;
    return [...text].map(character => {
      const item = { text: character, index };
      index += character.length;
      return item;
    });
  };

  function init() {
    dispose();
    dispose = () => {};

    const cloud = document.querySelector(SELECTOR);
    if (!cloud || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const links = [...cloud.querySelectorAll('a')];
    if (!links.length) return;

    const controller = new AbortController();
    const { signal } = controller;
    let active = null;
    let focused = null;
    let rebuildFrame = null;
    const items = [];

    // Measure actual rendered glyph locations via DOM Range before adding
    // overlays. The original text remains accessible and occupies its usual
    // layout space, so no font-size changes or line wrapping can occur.
    links.forEach(link => {
      const textNode = [...link.childNodes].find(node =>
        node.nodeType === 3 && node.textContent.trim()
      );
      if (!textNode) return;

      link.dataset.tagLabel = link.textContent.trim();
      const linkRect = link.getBoundingClientRect();
      const range = document.createRange();
      const glyphs = [];

      for (const part of graphemes(textNode.textContent)) {
        range.setStart(textNode, part.index);
        range.setEnd(textNode, part.index + part.text.length);
        const rect = range.getBoundingClientRect();
        if (!rect.width || !rect.height) continue;
        const visual = document.createElement('span');
        visual.className = 'tag-cloud-glyph';
        visual.setAttribute('aria-hidden', 'true');
        visual.textContent = part.text;
        visual.style.left = `${(rect.left - linkRect.left).toFixed(2)}px`;
        visual.style.top = `${(rect.top - linkRect.top).toFixed(2)}px`;
        glyphs.push({
          visual,
          x: link.offsetLeft + rect.left - linkRect.left,
          y: link.offsetTop + rect.top - linkRect.top,
          width: rect.width,
          height: rect.height
        });
      }
      range.detach?.();
      if (!glyphs.length) return;

      const item = {
        link, glyphs,
        left: link.offsetLeft,
        top: link.offsetTop,
        right: link.offsetLeft + link.offsetWidth,
        bottom: link.offsetTop + link.offsetHeight
      };
      items.push(item);
      const overlay = document.createDocumentFragment();
      glyphs.forEach(glyph => overlay.appendChild(glyph.visual));
      link.appendChild(overlay);
      link.classList.add('tag-glyph-ready');
    });

    if (!items.length) {
      controller.abort();
      return;
    }

    function deform(target) {
      if (active === target) return;
      active = target;
      const anchor = items.find(item => item.link === target);

      for (const item of items) {
        const isActive = item === anchor;
        item.link.classList.toggle('tag-cloud-hovered', isActive);
        if (!anchor) {
          item.glyphs.forEach(glyph => { glyph.visual.style.transform = ''; });
          continue;
        }

        if (isActive) {
          // The very first glyph stays fixed. Subsequent glyphs progressively
          // enlarge from the left edge; cumulative expansion pushes later
          // glyphs right without shifting the entire word from its center.
          const first = item.glyphs[0].x;
          const last = item.glyphs[item.glyphs.length - 1].x;
          const span = Math.max(last - first, 1);
          let accumulated = 0;
          item.glyphs.forEach(glyph => {
            const progress = item.glyphs.length === 1
              ? 1 : Math.max(0, Math.min(1, (glyph.x - first) / span));
            const strength = smoothstep(progress);
            const sx = 1 + .26 * strength;
            const sy = 1 + .32 * strength;
            const tx = accumulated + 6 * progress * progress;
            const ty = -3 * strength;
            const skew = 3.5 * strength;
            glyph.visual.style.transform =
              `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)}) skewX(${skew.toFixed(2)}deg)`;
            accumulated += (sx - 1) * glyph.width;
          });
          continue;
        }

        // Distance is calculated PER GLYPH from the selected tag's original
        // rectangle. Two letters in one nearby label can compress differently.
        item.glyphs.forEach(glyph => {
          const left = glyph.x;
          const top = glyph.y;
          const right = left + glyph.width;
          const bottom = top + glyph.height;
          const dx = Math.max(0, anchor.left - right, left - anchor.right);
          const dy = Math.max(0, anchor.top - bottom, top - anchor.bottom);
          const distance = Math.hypot(dx, dy * 1.35);
          const strength = smoothstep(1 - distance / NEIGHBOR_RADIUS);
          if (strength < .001) {
            glyph.visual.style.transform = '';
            return;
          }

          const centerX = left + glyph.width / 2;
          const centerY = top + glyph.height / 2;
          const anchorX = (anchor.left + anchor.right) / 2;
          const anchorY = (anchor.top + anchor.bottom) / 2;
          const sx = 1 - .30 * strength;
          const sy = 1 - .12 * strength;
          const tx = Math.sign(centerX - anchorX) * 7 * strength;
          const ty = Math.sign(centerY - anchorY) * 2.5 * strength;
          const skew = Math.sign(centerX - anchorX) * 4 * strength;

          glyph.visual.style.transform =
            `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)}) skewX(${skew.toFixed(2)}deg)`;
        });
      }
    }

    function pointerTarget(event) {
      const link = event.target.closest?.('a');
      return link && cloud.contains(link) ? link : null;
    }

    // Stable original hit areas, not moving glyphs, determine the selection.
    // Switching labels changes transform targets without first resetting.
    cloud.addEventListener('pointerover', event => {
      if (event.pointerType === 'touch' || focused) return;
      const link = pointerTarget(event);
      if (link) deform(link);
    }, { signal });

    cloud.addEventListener('pointerleave', () => {
      if (!focused) deform(null);
    }, { signal });

    cloud.addEventListener('focusin', event => {
      const link = pointerTarget(event);
      if (!link) return;
      focused = link;
      deform(link);
    }, { signal });
    cloud.addEventListener('focusout', () => {
      requestAnimationFrame(() => {
        if (signal.aborted) return;
        const link = document.activeElement.closest?.('a');
        focused = link && cloud.contains(link) ? link : null;
        deform(focused);
      });
    }, { signal });

    const rebuild = () => {
      if (rebuildFrame !== null) cancelAnimationFrame(rebuildFrame);
      rebuildFrame = requestAnimationFrame(() => {
        if (!signal.aborted) init();
      });
    };
    window.addEventListener('resize', rebuild, { signal, passive: true });
    // Rebuild only when fonts actually finish loading; .ready on each
    // rebuild would resolve immediately and cause an endless init loop.
    document.fonts?.addEventListener?.('loadingdone', rebuild, { signal });

    dispose = () => {
      controller.abort();
      if (rebuildFrame !== null) cancelAnimationFrame(rebuildFrame);
      items.forEach(item => {
        item.glyphs.forEach(glyph => glyph.visual.remove());
        item.link.classList.remove('tag-glyph-ready', 'tag-cloud-hovered');
      });
    };

    const hovered = links.find(link => link.matches(':hover'));
    if (hovered) deform(hovered);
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
