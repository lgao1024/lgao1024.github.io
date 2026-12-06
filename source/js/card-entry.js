/* Fixed 200ms card start schedule; hovering ends only that card's entrance. */
(() => {
  const DURATION = 600;
  const STAGGER = 200;
  let dispose = () => {};

  function init() {
    dispose();
    dispose = () => {};

    const root = document.getElementById('recent-posts');
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const cards = Array.from(root.querySelectorAll(
      '.recent-post-items > .recent-post-item:not(.ads-wrap)'
    ));
    if (!cards.length || typeof cards[0].animate !== 'function') return;

    const states = cards.map(card => ({ card, status: 'pending', animation: null }));
    const controller = new AbortController();
    const timers = [];
    let alive = true;

    function finish(index) {
      if (!alive) return;
      const item = states[index];
      if (item.status === 'done') return;

      item.status = 'done';
      item.animation?.cancel();
      item.animation = null;
      item.card.classList.remove('card-enter-pending');
    }

    function startCard(index) {
      if (!alive) return;
      const item = states[index];
      // Hovering a card early only skips that card; other scheduled start
      // times remain at their original index * 200ms offsets.
      if (item.status === 'done') return;

      item.status = 'playing';
      item.card.classList.remove('card-enter-pending');

      const animation = item.card.animate([
        { opacity: 0, translate: '0 24px' },
        { opacity: 1, translate: '0 0' }
      ], {
        duration: DURATION,
        easing: 'cubic-bezier(.22, .61, .36, 1)',
        fill: 'both'
      });
      item.animation = animation;
      animation.finished.then(() => finish(index), () => {});
    }

    root.classList.add('card-entrance-managed');
    states.forEach((item, index) => {
      item.card.classList.add('card-enter-pending');
      item.card.addEventListener('mouseenter', () => finish(index), {
        signal: controller.signal
      });
    });

    dispose = () => {
      alive = false;
      timers.forEach(clearTimeout);
      controller.abort();
      states.forEach(item => {
        item.animation?.cancel();
        item.card.classList.remove('card-enter-pending');
      });
      root.classList.remove('card-entrance-managed');
    };

    // The schedule is based on card order, not on the previous card's finish.
    startCard(0);
    for (let index = 1; index < states.length; index++) {
      timers.push(setTimeout(() => startCard(index), index * STAGGER));
    }

    // A reload may occur while the mouse is already resting on a card.
    states.forEach((item, index) => {
      if (item.card.matches(':hover')) finish(index);
    });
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
