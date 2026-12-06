/* Fisheye hover (pronounced): enlarge the selected tag and bend the nearby text. */
(() => {
  const SELECTOR = '#aside-content .card-tags .card-tag-cloud';
  const RADIUS = 220;
  const ACTIVE_SCALE = 1.35;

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
        tag.style.transform = `translate3d(0, -4px, 0) scale(${ACTIVE_SCALE})`;
        tag.style.filter = 'saturate(1.18) brightness(1.04)';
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
      const push = 20 * strength;
      const safeDistance = Math.max(distance, 1);
      const tx = (dx / safeDistance) * push;
      const ty = (dy / safeDistance) * push * .6;
      const scale = 1 + .23 * strength;
      const skewX = (dx >= 0 ? 1 : -1) * 12 * strength;
      const rotate = (dx >= 0 ? 1 : -1) * 3 * strength;

      tag.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale}) skewX(${skewX}deg) rotate(${rotate}deg)`;
      tag.style.filter = `saturate(${1 + .3 * strength})`;
      tag.style.opacity = `${.9 + .1 * strength}`;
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
