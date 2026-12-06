/* Stagger homepage cards, interrupting a card's entrance as soon as it is hovered. */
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
    let alive = true;
    let timer = null;
    let nextIndex = 0;
    let lastStarted = -1;

    function finish(index, interrupted = false) {
      if (!alive) return;
      const item = states[index];
      if (item.status === 'done') return;

      item.status = 'done';
      item.animation?.cancel();
      item.animation = null;
      item.card.classList.remove('card-enter-pending');

      // If the hovered card was current (or next in line), restart the
      // 200ms gap from the mouse-enter event rather than its old start time.
      if (interrupted && timer !== null &&
          (index === lastStarted || index === nextIndex)) {
        clearTimeout(timer);
        timer = setTimeout(startNext, STAGGER);
      }
    }

    function startNext() {
      if (!alive) return;
      timer = null;
      while (nextIndex < states.length && states[nextIndex].status === 'done') {
        nextIndex++;
      }
      if (nextIndex >= states.length) return;

      const index = nextIndex++;
      const item = states[index];
      lastStarted = index;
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

      if (nextIndex < states.length) {
        timer = setTimeout(startNext, STAGGER);
      }
    }

    root.classList.add('card-entrance-managed');
    states.forEach((item, index) => {
      item.card.classList.add('card-enter-pending');
      item.card.addEventListener('mouseenter', () => finish(index, true), {
        signal: controller.signal
      });
    });

    dispose = () => {
      alive = false;
      clearTimeout(timer);
      controller.abort();
      states.forEach(item => {
        item.animation?.cancel();
        item.card.classList.remove('card-enter-pending');
      });
      root.classList.remove('card-entrance-managed');
    };

    startNext();
    // A reload may occur while the mouse is already resting on a card.
    states.forEach((item, index) => {
      if (item.card.matches(':hover')) finish(index, true);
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
