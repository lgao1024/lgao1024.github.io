/* Give each tag a consistent, pseudo-random readable color across page loads. */
(() => {
  const palette = [
    ['#28689C', '#93C9EF'], // blue
    ['#0F766E', '#7DD6C5'], // teal
    ['#704BA3', '#C4ACF3'], // violet
    ['#984563', '#EFA2BB'], // rose
    ['#916023', '#ECC18D'], // amber
    ['#47702D', '#ADD48F'], // green
    ['#4758A2', '#B3BDF5'], // indigo
    ['#854A82', '#E1ABD6']  // orchid
  ];

  function hashTag(label) {
    let hash = 2166136261;
    for (const char of label) {
      hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
    }
    return hash >>> 0;
  }

  function applyColors() {
    document.querySelectorAll('#aside-content .card-tags .card-tag-cloud a')
      .forEach(link => {
        const index = hashTag(link.dataset.tagLabel || link.textContent.trim()) % palette.length;
        const [light, dark] = palette[index];
        link.style.setProperty('--tag-cloud-color', light);
        link.style.setProperty('--tag-cloud-color-dark', dark);
      });
  }

  document.addEventListener('pjax:complete', applyColors);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyColors, { once: true });
  } else {
    applyColors();
  }
})();
