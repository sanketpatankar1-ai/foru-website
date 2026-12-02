/* Scoped stock-photo motion and illustrative step descriptions. No production calls. */
(() => {
  'use strict';
  function init(){
    const page=document.querySelector('.foru-industries-page');if(!page)return;
    page.querySelectorAll('.industry-card').forEach(card=>{
      const steps=[...card.querySelectorAll('.industry-step')];
      const description=card.querySelector('.industry-flow-description');
      let animation;
      function select(index){
        steps.forEach((step,i)=>step.setAttribute('aria-pressed',String(i===index)));
        description.textContent=steps[index].dataset.description;
        animation?.cancel();
        if(!window.ForuPerformance?.reduceMotion && !matchMedia('(prefers-reduced-motion:reduce)').matches && description.animate)
          animation=description.animate([{opacity:.35,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:230,easing:'ease-out'});
      }
      steps.forEach((step,index)=>{
        step.addEventListener('click',()=>select(index));
        step.addEventListener('keydown',event=>{
          let next;
          if(event.key==='ArrowRight'||event.key==='ArrowDown')next=(index+1)%steps.length;
          if(event.key==='ArrowLeft'||event.key==='ArrowUp')next=(index+steps.length-1)%steps.length;
          if(event.key==='Home')next=0;if(event.key==='End')next=steps.length-1;
          if(next!==undefined){event.preventDefault();steps[next].focus();select(next);}
        });
      });
    });
    if(window.ForuPerformance?.reduceMotion||!window.gsap||!window.ScrollTrigger)return;
    gsap.registerPlugin(ScrollTrigger);
    const media=gsap.matchMedia();
    media.add('(prefers-reduced-motion:no-preference)',()=>{
      page.querySelectorAll('.industry-card').forEach((card,index)=>{
        const image=card.querySelector('.industry-photo-motion');
        gsap.from(image,{opacity:.3,duration:.8,delay:(index%2)*.08,ease:'power2.out',scrollTrigger:{trigger:card,start:'top 94%',once:true}});
        const paths=[...card.querySelectorAll('.industry-route-progress')];
        const timeline=gsap.timeline({scrollTrigger:{trigger:card.querySelector('.industry-flow-map'),start:'top 95%',end:'bottom 65%',scrub:.35}});
        paths.forEach(path=>{const length=path.getTotalLength();timeline.fromTo(path,{strokeDasharray:length,strokeDashoffset:length},{strokeDashoffset:0,duration:1,ease:'none'});});
      });
    });
    media.add('(min-width:1024px) and (pointer:fine) and (prefers-reduced-motion:no-preference)',()=>{
      page.querySelectorAll('.industry-card').forEach(card=>{
        gsap.fromTo(card.querySelector('.industry-photo-motion'),{yPercent:-1.5},{yPercent:1.5,ease:'none',scrollTrigger:{trigger:card,start:'top bottom',end:'bottom top',scrub:.5}});
      });
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
