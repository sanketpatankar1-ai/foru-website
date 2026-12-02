/* One interruptible controller for native disclosures and FAQ buttons. */
(() => {
  'use strict';
  function init() {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let refreshTimer;
    function settled() {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => window.ScrollTrigger?.refresh(), 90);
    }
    let sequence = 0;
    function disclosure(host, trigger, content, native) {
      if (!trigger || !content || host.dataset.foruDisclosure) return;
      host.dataset.foruDisclosure = 'ready';
      content.classList.add('foru-disclosure-content');
      content.id ||= `foru-disclosure-${++sequence}`;
      trigger.setAttribute('aria-controls', content.id);
      let observed = content;
      if (!native) {
        observed = document.createElement('div'); observed.className = 'foru-disclosure-inner';
        observed.append(...content.childNodes); content.append(observed);
      }
      const target = native ? host : content;
      let desired = native ? host.open : host.classList.contains('is-open');
      let heightAnimation, revealAnimation, generation = 0;
      function sync() {
        host.dataset.disclosureState = desired ? 'open' : 'closed';
        trigger.setAttribute('aria-expanded', String(desired));
        content.inert = !desired;
        if (native) host.open = desired;
        else { host.classList.toggle('is-open',desired); content.hidden = !desired; }
      }
      function cancel() {
        heightAnimation?.cancel(); revealAnimation?.cancel();
        heightAnimation = revealAnimation = null;
      }
      function finish() {
        cancel(); target.style.height = ''; content.style.opacity = ''; content.style.transform = '';
        host.classList.remove('foru-disclosure-moving'); sync(); settled();
      }
      function setOpen(open) {
        const from = target.getBoundingClientRect().height;
        const opacity = getComputedStyle(content).opacity;
        desired = open;
        const ticket = ++generation;
        cancel();
        if (!desired && content.contains(document.activeElement)) trigger.focus({preventScroll:true});
        trigger.setAttribute('aria-expanded',String(desired)); content.inert = !desired;
        if (native) host.open = true;
        else { content.hidden = false; host.classList.toggle('is-open',desired); }
        target.style.height = 'auto';
        const natural = target.getBoundingClientRect().height;
        const style = getComputedStyle(host);
        const closed = native ? trigger.getBoundingClientRect().height + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth) + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) : 0;
        const to = desired ? natural : closed;
        if (window.ForuPerformance?.reduceMotion || reduced.matches || !target.animate || Math.abs(from-to)<.5) { finish(); return; }
        host.dataset.disclosureState = 'moving';
        host.classList.add('foru-disclosure-moving');
        target.style.height = `${to}px`;
        heightAnimation = target.animate([{height:`${from}px`},{height:`${to}px`}],{
          duration:desired ? 460 : 350,easing:'cubic-bezier(.22,1,.36,1)'
        });
        revealAnimation = content.animate([{opacity:desired ? (from<=closed+1 ? 0 : opacity) : opacity,transform:'translateY(0)'},{opacity:desired ? 1 : 0,transform:`translateY(${desired ? 0 : -4}px)`}],{duration:desired ? 280 : 220,easing:'ease-out',fill:'forwards'});
        heightAnimation.onfinish = () => { if(ticket===generation) finish(); };
      }
      trigger.addEventListener('click',event => { event.preventDefault(); setOpen(!desired); });
      // Native summary already provides Enter/Space and focus semantics.
      if(native) host.addEventListener('toggle',()=>{ if(!heightAnimation && host.open!==desired){desired=host.open;sync();settled();} });
      // Only observe natural panel content, never the animated outer height.
      if(window.ResizeObserver) new ResizeObserver(()=>{
        if(heightAnimation && desired) setOpen(true);
      }).observe(observed);
      reduced.addEventListener('change',()=>{if(reduced.matches) finish();});
      sync();
    }
    document.querySelectorAll('.foru-reference details.foru-detail').forEach(host=>disclosure(host,host.querySelector(':scope > summary'),host.querySelector(':scope > div'),true));
    document.querySelectorAll('.foru-reference .faq_item').forEach(host=>disclosure(host,host.querySelector('.faq_question'),host.querySelector('.faq_answer'),false));
    // Give internal pages content-appropriate compositions without changing routes.
    const path=location.pathname;
    const kind=path.includes('/industries/')?'industries':path.includes('/our-work/')?'work':path.includes('/about-us/')?'about':null;
    if(kind)document.querySelectorAll('.foru-section[data-reference=editorial]').forEach(section=>section.dataset.cardPage=kind);
    const growth=document.querySelector('#growth .foru-ui-card');
    if(growth){
      const figure=document.createElement('figure');figure.className='foru-growth-journey';figure.style.marginLeft='0';figure.style.marginRight='0';
      figure.innerHTML='<figcaption>Illustrative customer journey · process, not results</figcaption><svg viewBox="0 0 420 90" role="img" aria-label="Discovery connects to engagement, qualification and follow-up"><path d="M25 24 H395" stroke="#c7d8b8" stroke-width="2" fill="none"/><path class="journey-route" d="M25 24 H395"/>'+['Discover','Engage','Qualify','Follow up'].map((label,i)=>`<circle cx="${25+i*123}" cy="24" r="6" fill="#f5faef" stroke="#487a4e"/><text x="${25+i*123}" y="58" text-anchor="${i===0?'start':i===3?'end':'middle'}">${label}</text>`).join('')+'</svg>';
      growth.append(figure);
      if(!window.ForuPerformance?.reduceMotion && window.gsap && window.ScrollTrigger){
        const media=gsap.matchMedia();media.add('(prefers-reduced-motion:no-preference)',()=>{
          const route=figure.querySelector('.journey-route');const length=route.getTotalLength();
          gsap.fromTo(route,{strokeDasharray:length,strokeDashoffset:length},{strokeDashoffset:0,ease:'none',scrollTrigger:{trigger:figure,start:'top 92%',end:'top 52%',scrub:.4}});
        });
      }
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
