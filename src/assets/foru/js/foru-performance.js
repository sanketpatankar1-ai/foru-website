/* Shared device budget. Essential controls never depend on decorative motion. */
(() => {
  'use strict';
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const constrained = matchMedia('(max-width: 767px)').matches ||
    (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4) ||
    (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4) ||
    Boolean(connection?.saveData) || /^(slow-2g|2g|3g)$/.test(connection?.effectiveType || '');
  window.ForuPerformance = Object.freeze({
    lightweight: constrained,
    get reduceMotion() { return constrained || motion.matches; }
  });
  const policy = () => { root.dataset.foruMotion = window.ForuPerformance.reduceMotion ? 'light' : 'full'; };
  policy();
  motion.addEventListener('change', policy);
  const visibility = () => { root.dataset.foruHidden = String(document.hidden); };
  document.addEventListener('visibilitychange', visibility);
  visibility();
  // Pause SVG/CSS loops when their artwork is outside the viewport.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { entry.target.dataset.foruVisible = String(entry.isIntersecting); });
    });
    document.querySelectorAll('.section_home-hero').forEach(el => observer.observe(el));
  }
})();
