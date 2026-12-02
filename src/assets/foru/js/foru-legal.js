/* Page-scoped document navigation; no animations or external requests. */
(() => {
  const page = document.querySelector('.foru-legal');
  if (!page) return;
  const navigation = document.querySelector('.navbar_component');
  const sections = [...page.querySelectorAll('article section[id]')];
  const links = [...page.querySelectorAll('nav a[href^="#"]')];
  let offset = 110;
  const setOffset = () => {
    offset = Math.ceil(navigation?.getBoundingClientRect().height || 86) + 24;
    document.body.style.setProperty('--legal-offset', `${offset}px`);
  };
  setOffset();
  if (navigation && 'ResizeObserver' in window) new ResizeObserver(setOffset).observe(navigation);
  let pending = false;
  let activeId;
  const update = () => {
    pending = false;
    // Sections follow document order: binary search avoids measuring every paragraph block.
    let low = 0;
    let high = sections.length - 1;
    let index = 0;
    while (low <= high) {
      const mid = (low + high) >> 1;
      if (sections[mid].getBoundingClientRect().top <= offset + 12) {
        index = mid;
        low = mid + 1;
      } else high = mid - 1;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3) index = sections.length - 1;
    const id = sections[index]?.id;
    if (id === activeId) return;
    activeId = id;
    for (const link of links) {
      if (link.hash === `#${id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };
  window.addEventListener('scroll', () => {
    if (!pending) { pending = true; requestAnimationFrame(update); }
  }, {passive: true});
  window.addEventListener('resize', () => { setOffset(); update(); });
  for (const link of links) link.addEventListener('click', () => {
    page.querySelector('.foru-legal-mobile')?.removeAttribute('open');
    // Re-align after collapsing the mobile TOC; preserve native URL/history navigation.
    requestAnimationFrame(() => {
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      target.setAttribute('tabindex', '-1');
      target.focus({preventScroll: true});
      target.scrollIntoView({block: 'start', behavior: 'instant'});
      update();
    });
  });
  update();
})();
