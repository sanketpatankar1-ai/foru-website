/* Original rendered artwork + reversible native-scroll graphics, not rigged 3D. */
(() => {
  'use strict';
  const script = document.currentScript;
  const imageRoot = new URL('../images/', script.src);
  function init() {
    const hero = document.querySelector('.section_home-hero');
    if (!hero || window.ForuPerformance?.reduceMotion || !matchMedia('(min-width:1024px)').matches || hero.querySelector('.foru-characters')) return;
    const layer = document.createElement('div');
    layer.className = 'foru-characters';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = ['builder', 'innovator'].map((name, i) => `
      <figure class="foru-character foru-character--${name}">
        <svg class="foru-character-path" viewBox="0 0 300 450"><path d="${i ? 'M100 70 C0 180,280 220,70 430' : 'M200 80 C320 180,0 270,240 430'}"/><circle r="3"/></svg>
        <img src="${new URL('hero-' + name + '.webp', imageRoot)}" width="${i ? 315 : 498}" height="800" alt="" decoding="async" fetchpriority="low"/>
        <span class="foru-character-symbol">${i ? 'AI' : '&lt;/&gt;'}</span>
        <span class="foru-character-symbol">${i ? '✓' : '{ }'}</span>
        <span class="foru-character-symbol">${i ? '↗' : 'API'}</span>
      </figure>`).join('');
    hero.append(layer);
    if (!window.gsap || !window.ScrollTrigger) return; // Images remain visible without animation runtime.
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add('(min-width:1024px) and (prefers-reduced-motion:no-preference)', () => {
      const figures = [...layer.querySelectorAll('.foru-character')];
      const symbols = [...layer.querySelectorAll('.foru-character-symbol')];
      gsap.from(symbols, { y:8, scale:0.94, opacity:0, stagger:0.09, duration:0.7, ease:'power2.out' });
      const timeline = gsap.timeline({defaults:{ease:'none'}, scrollTrigger:{
        trigger:hero, start:'top top', end:'bottom top', scrub:0.55, invalidateOnRefresh:true
      }});
      figures.forEach((figure, i) => {
        timeline.to(figure, { y:()=>hero.offsetHeight * (i ? -0.06 : -0.05), x:i ? -12 : 12, duration:0.7 }, 0)
          .to(figure, { x:i ? 45 : -45, opacity:0, duration:0.3 }, 0.7);
        const path = figure.querySelector('path');
        const dot = figure.querySelector('circle');
        const length = path.getTotalLength();
        const travel = {progress:0};
        timeline.to(figure.querySelector('svg'), {opacity:0.8,duration:0.25},0.2)
          .to(travel,{progress:1,duration:0.55,onUpdate:()=>{
            const point=path.getPointAtLength(travel.progress*length);
            dot.setAttribute('cx',point.x); dot.setAttribute('cy',point.y);
          }},0.25);
        [...figure.querySelectorAll('.foru-character-symbol')].forEach((symbol,j) => {
          timeline.to(symbol,{x:(i ? -1 : 1)*(12+j*8),y:80+j*25,scale:0.85,duration:0.65},j*0.06)
            .to(symbol,{opacity:0,duration:0.18},0.65+j*0.04);
        });
      });
      return () => { timeline.kill(); };
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
