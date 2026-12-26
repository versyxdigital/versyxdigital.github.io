// The film of OMG OS: plays by itself while it can be seen, unless the
// visitor asked for less motion, and has a button to stop it.

(function () {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  for (const video of document.querySelectorAll('video[data-film]')) {
    const button = video.closest('.window').querySelector('[data-film-toggle]');
    let wanted = !calm.matches;
    const show = () => (button.textContent = wanted ? 'Pause' : 'Play');
    let visible = false;
    const apply = () => {
      if (wanted && visible) video.play().catch(() => ((wanted = false), show()));
      else video.pause();
    };
    button.addEventListener('click', () => {
      wanted = !wanted;
      show();
      apply();
    });
    new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      apply();
    }).observe(video);
    show();
  }
})();
