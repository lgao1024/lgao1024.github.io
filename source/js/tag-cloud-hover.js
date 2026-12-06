/* Fisheye-like hover: enlarge the selected tag and softly move its neighbors. */
(() => {
  const SELECTOR = '#aside-content .card-tags .card-tag-cloud';
  const RADIUS = 180;
  const ACTIVE_SCALE = 1.22;

  function resetTag(tag) {
    tag.classList.remove('tag-cloud-hovered');
    tag.style.transform = '';
    tag.style.filter = '';
    tag.style.opacity = '';
  }

  function resetCloud(cloud) {
    cloud.querySelectorAll('a').forEach(resetTag);
  }

  function applyEffect(cloud, activeTag) {
    const tags = Array.from(cloud.querySelectorAll('a'));
    if (!tags.includes(activeTag)) return;

    // offset positions ignore visual transforms, so repeated hovers don't
    // accumulate distortion or change the actual tag layout.
    const centerX = activeTag.offsetLeft + activeTag.offsetWidth / 2;
    const centerY = activeTag.offsetTop + activeTag.offsetHeight / 2;

    tags.forEach(tag => {
      if (tag === activeTag) {
        tag.classList.add('tag-cloud-hovered');
        tag.style.transform = `translate3d(0, -2px, 0) scale(${ACTIVE_SCALE})`;
        tag.style.filter = 'saturate(1.08) brightness(1.02)';
        tag.style.opacity = '1';
        return;
      }

      tag.classList.remove('tag-cloud-hovered');
      const dx = tag.offsetLeft + tag.offsetWidth / 2 - centerX;
      const dy = tag.offsetTop + tag.offsetHeight / 2 - centerY;
      const distance = Math.hypot(dx, dy);

      if (distance > RADIUS) {
        tag.style.transform = '';
        tag.style.filter = '';
        tag.style.opacity = '';
        return;
      }

      const strength = 1 - distance / RADIUS;
      const push = 10 * strength;
      const safeDistance = Math.max(distance, 1);
      const tx = (dx / safeDistance) * push;
      const ty = (dy / safeDistance) * push * .45;
      const scale = 1 + .14 * strength;
      const skewX = (dx >= 0 ? 1 : -1) * 8 * strength;
      const rotate = (dx >= 0 ? 1 : -1) * 2 * strength;

      tag.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale}) skewX(${skewX}deg) rotate(${rotate}deg)`;
      tag.style.filter = `saturate(${1 + .22 * strength})`;
      tag.style.opacity = `${.88 + .12 * strength}`;
    });
  }

  function bindCloud(cloud) {
    if (cloud.dataset.hoverBound === '1') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cloud.dataset.hoverBound = '1';

    cloud.querySelectorAll('a').forEach(tag => {
      tag.addEventListener('mouseenter', () => applyEffect(cloud, tag));
      tag.addEventListener('focus', () => applyEffect(cloud, tag));
    });

    cloud.addEventListener('mouseleave', () => resetCloud(cloud));
    cloud.addEventListener('focusout', () => {
      requestAnimationFrame(() => {
        if (!cloud.contains(document.activeElement)) resetCloud(cloud);
      });
    });
  }

  function init() {
    document.querySelectorAll(SELECTOR).forEach(bindCloud);
  }

  document.addEventListener('pjax:complete', init);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
