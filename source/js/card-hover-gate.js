/* Keep article-card hover motion from interrupting staggered load animation. */
(() => {
  const init = () => {
    const root = document.getElementById('recent-posts');
    if (!root) return;
    root.classList.add('card-hover-gated');

    root.querySelectorAll('.recent-post-items > .recent-post-item:not(.ads-wrap)').forEach(card => {
      if (card.dataset.hoverGateInit) return;
      card.dataset.hoverGateInit = '1';

      const animation = typeof card.getAnimations === 'function'
        ? card.getAnimations().find(item => item.animationName === 'homepageCardRise')
        : null;
      if (!animation) {
        card.classList.add('hover-ready');
        return;
      }

      const enableHover = () => {
        window.setTimeout(() => {
          if (card.isConnected) card.classList.add('hover-ready');
        }, 100);
      };
      animation.finished.then(enableHover, enableHover);
    });
  };

  document.addEventListener('pjax:complete', init);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
