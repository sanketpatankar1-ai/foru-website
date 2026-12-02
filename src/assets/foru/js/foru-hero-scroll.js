/* Landing-page artwork only. Keep existing colors, layout and hero controls. */
(() => {
  'use strict';
  function init() {
    const hero = document.querySelector('.section_home-hero');
    const artwork = hero?.querySelector('.hero-ecosystem');
    if (!artwork || window.ForuPerformance?.reduceMotion || !window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const compact = matchMedia('(max-width: 767px)').matches;
      const scenes = [...artwork.querySelectorAll('.ecosystem-scene > svg')];
      const timeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: artwork,
          start: 'top 95%',
          end: 'top 38%',
          scrub: 0.65,
          invalidateOnRefresh: true
        }
      });
      scenes.forEach((scene, index) => {
        timeline.fromTo(scene, {
          x: index === 1 ? 0 : (index === 0 ? -1 : 1) * (compact ? 16 : 46),
          y: index === 1 ? 28 : 42,
          scale: index === 1 ? 0.91 : 0.95,
          rotation: index === 1 ? 0 : (index === 0 ? -2 : 2),
          transformOrigin: '50% 75%'
        }, { x: 0, y: 0, scale: 1, rotation: 0, duration: 1 }, index === 1 ? 0.12 : 0);
      });
      const wave = artwork.querySelector('.ecosystem-wave');
      if (wave) timeline.fromTo(wave, { scaleX: 0.9, transformOrigin: '50% 50%' }, { scaleX: 1, duration: 1 }, 0);
      // GSAP's media context restores the exact original styles when reduced motion is enabled.
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

/* Scroll selects the existing capability cards; manual dots remain available. */
(() => {
  'use strict';
  function initShowcaseScroll() {
    const showcase = document.querySelector('.section_home-hero .hero-showcase');
    const slides = [...(showcase?.querySelectorAll('[data-showcase]') || [])];
    const controls = [...(showcase?.querySelectorAll('[data-showcase-select]') || [])];
    if (slides.length < 2 || controls.length !== slides.length || window.ForuPerformance?.reduceMotion) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let selected = slides.findIndex(slide => !slide.hidden);
    let scheduled = false;
    let manualScroll = null;
    let start = 0;
    let end = 1;
    function measure() {
      const top = showcase.getBoundingClientRect().top + scrollY;
      start = Math.max(0, top - innerHeight * 0.72);
      end = Math.max(start + 180, top - 100);
    }
    function select(index) {
      if (index === selected) return;
      const direction = index > selected ? 1 : -1;
      selected = index;
      slides.forEach((slide, i) => {
        if (window.gsap) gsap.killTweensOf(slide.children);
        slide.hidden = i !== index;
      });
      controls.forEach((control, i) => control.setAttribute('aria-pressed', String(i === index)));
      if (window.gsap && !reduced.matches) {
        gsap.fromTo(slides[index].children, { x: 22 * direction, opacity: 0.5 }, {
          x: 0, opacity: 1, duration: 0.3, ease: 'power2.out', clearProps: 'opacity,transform'
        });
      }
    }
    function update() {
      scheduled = false;
      if (manualScroll !== null) {
        if (Math.abs(scrollY - manualScroll) < 36) return;
        manualScroll = null;
      }
      const progress = Math.max(0, Math.min(1, (scrollY - start) / (end - start)));
      select(Math.min(slides.length - 1, Math.floor(progress * slides.length)));
    }
    controls.forEach((control, i) => control.addEventListener('click', () => {
      selected = i;
      manualScroll = scrollY;
      if (window.gsap) slides.forEach(slide => {
        gsap.killTweensOf(slide.children);
        gsap.set(slide.children, { clearProps: 'opacity,transform' });
      });
    }));
    measure();
    addEventListener('scroll', () => {
      if (!scheduled) { scheduled = true; requestAnimationFrame(update); }
    }, { passive: true });
    addEventListener('resize', measure);
    addEventListener('load', measure, { once: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initShowcaseScroll, { once: true });
  else initShowcaseScroll();
})();
