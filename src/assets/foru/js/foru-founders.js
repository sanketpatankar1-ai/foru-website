/* One-shot fan-out; static HTML is the fallback for unavailable motion libraries. */
(() => {
  'use strict';
  const section = document.querySelector('.founders-section');
  if (!section || window.ForuPerformance?.reduceMotion || !window.gsap || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();
  media.add({desktop: '(min-width: 768px)', mobile: '(max-width: 767px)', motion: '(prefers-reduced-motion: no-preference)'}, context => {
    if (!context.conditions.motion) return;
    const cards = section.querySelectorAll('.founder-panel');
    const center = section.querySelector('.founder-center');
    const left = section.querySelector('.founder-left');
    const right = section.querySelector('.founder-right');
    const clear = () => {
      section.classList.remove('is-revealing');
      gsap.set(cards, {clearProps: 'transform,opacity,visibility'});
    };
    try {
      const tl = gsap.timeline({
        scrollTrigger: {trigger: section, start: 'top 80%', once: true, invalidateOnRefresh: true},
        onStart: () => section.classList.add('is-revealing'),
        onComplete: clear
      });
      if (context.conditions.desktop) {
        // offsetLeft is untransformed layout geometry: refreshes cannot accumulate offsets.
        const offset = card => center.offsetLeft + center.offsetWidth / 2 - card.offsetLeft - card.offsetWidth / 2;
        tl.from(center, {y: 100, scale: .94, opacity: 0, duration: .8, ease: 'power3.out'})
          .addLabel('fanOut')
          .from(left, {x: () => offset(left), scale: .94, opacity: 0, duration: .9, ease: 'power3.out'}, 'fanOut')
          .from(right, {x: () => offset(right), scale: .94, opacity: 0, duration: .9, ease: 'power3.out'}, 'fanOut');
      } else {
        tl.from(cards, {y: 24, opacity: 0, duration: .6, stagger: .1, ease: 'power3.out'});
      }
      return clear;
    } catch (error) { clear(); }
  });
})();
