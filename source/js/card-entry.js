/* Keep 200ms start cadence: hovered card completes its hover transition in that beat. */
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

    function scheduleNext() {
      if (!alive || timer !== null || nextIndex >= states.length) return;
      timer = setTimeout(() => {
        timer = null;
        startNext();
      }, STAGGER);
    }

    function finish(index, scheduleAfterHover = false) {
      if (!alive) return;
      const item = states[index];
      if (item.status === 'done') return;

      item.status = 'done';
      item.animation?.cancel();
      item.animation = null;
      item.card.classList.remove('card-enter-pending');

      // The hover animation itself takes one 200ms beat. Resume as soon
      // as it ends, rather than adding a second 200ms wait.
      if (scheduleAfterHover) startNext();
    }

    function animateHover(index, fromCurrent = false) {
      if (!alive) return;
      const item = states[index];
      if (item.status === 'done' || item.status === 'hover-playing') return;

      // Only the most recently started card controls the next entrance.
      // Hovering an older, already-playing card must not reset the schedule.
      const controlsNext = index === nextIndex - 1 && nextIndex < states.length;
      if (controlsNext && timer !== null) {
        clearTimeout(timer);
        timer = null;
      }

      const card = item.card;
      const computed = getComputedStyle(card);
      const normalShadow = computed.getPropertyValue('--card-box-shadow').trim()
        || '0 1px 2px rgba(0, 0, 0, .1)';
      const hoverShadow = computed.getPropertyValue('--card-hover-box-shadow').trim()
        || '0 12px 20px -4px rgba(0, 0, 0, .15)';
      const from = fromCurrent ? {
        opacity: computed.opacity,
        translate: computed.translate === 'none' ? '0 0' : computed.translate,
        transform: computed.transform,
        boxShadow: computed.boxShadow
      } : {
        opacity: '0',
        translate: '0 24px',
        transform: 'translate3d(0, 0, 0)',
        boxShadow: normalShadow
      };

      item.animation?.cancel();
      item.status = 'hover-playing';
      card.classList.remove('card-enter-pending');

      const animation = card.animate([
        from,
        {
          opacity: 1,
          translate: '0 0',
          transform: 'translate3d(0, -2px, 0)',
          boxShadow: hoverShadow
        }
      ], {
        duration: STAGGER,
        easing: 'cubic-bezier(.22, .61, .36, 1)',
        fill: 'both'
      });
      item.animation = animation;
      animation.finished.then(() => finish(index, controlsNext), () => {});
    }

    function startNext() {
      if (!alive || nextIndex >= states.length) return;
      const index = nextIndex++;
      const item = states[index];
      if (item.card.matches(':hover')) {
        // Hover is applied only at this card's normal turn, never early.
        animateHover(index);
        return;
      }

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

      // Ordinary entrances still overlap at their original 200ms interval.
      scheduleNext();
    }

    root.classList.add('card-entrance-managed');
    states.forEach((item, index) => {
      item.card.classList.add('card-enter-pending');
      item.card.addEventListener('mouseenter', () => {
        // A waiting card stays hidden until its scheduled turn.
        // A playing card blends into its hover state rather than snapping.
        if (item.status === 'playing') animateHover(index, true);
      }, { signal: controller.signal });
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
