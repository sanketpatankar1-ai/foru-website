/* Single owner of homepage hero and seven-stage journey state. */
(()=>{'use strict';
function init(){
 if(document.documentElement.dataset.foruHomeReady)return;
 document.documentElement.dataset.foruHomeReady='1';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const slides=[...document.querySelectorAll('[data-showcase]')], controls=[...document.querySelectorAll('[data-showcase-select]')];
 function showcase(i){slides.forEach((s,n)=>s.hidden=n!==i);controls.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));}
 controls.forEach((b,i)=>b.addEventListener('click',()=>showcase(i)));
 // Manual controls keep all essential capability information independent of autoplay.
 const section=document.querySelector('#process'),shell=section?.querySelector('.journey-shell');
 const stages=[...document.querySelectorAll('[data-journey-stage]')],frames=[...document.querySelectorAll('[data-journey-frame]')],buttons=[...document.querySelectorAll('[data-journey-select]')];
 const captions=['Discover the requirements. Define a shared direction.','Connect applications, data and integrations around a clear architecture.','Review responsive journeys before implementation.','Build working software in reviewable milestones.','Validate the release against agreed acceptance criteria.','Prepare the environment, verify the release and retain a rollback path.','Monitor, maintain and plan the next useful improvement.'];
 let current=-1, scheduled=false, manualY=null, headingOffset=0;
 function select(i){if(i===current)return;current=i;stages.forEach((s,n)=>s.classList.toggle('is-active',n===i));frames.forEach((f,n)=>f.hidden=n!==i);buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));shell.querySelector('.journey-progress>span').style.width=((i+1)/7*100)+'%';shell.querySelector('.journey-visual-caption').textContent=captions[i];}
 function desktop(){return innerWidth>=768&&!reduced.matches&&!window.ForuPerformance?.reduceMotion;}
 function geometry(){headingOffset=80+section.querySelector('.journey-heading').offsetHeight+35;section.classList.toggle('is-scrolling',desktop());section.style.minHeight='';section.querySelector('.journey-container').style.minHeight=desktop()?(headingOffset-80+shell.offsetHeight+560)+'px':'';}
 function update(){scheduled=false;if(!desktop())return;if(manualY!==null){if(Math.abs(scrollY-manualY)<45)return;manualY=null;}const r=section.getBoundingClientRect();const span=section.offsetHeight-headingOffset-shell.offsetHeight-50;select(Math.max(0,Math.min(6,Math.floor((95-r.top-headingOffset)/Math.max(1,span)*7))));}
 if(shell&&stages.length===7){shell.classList.add('is-enhanced');select(0);geometry();buttons.forEach((b,i)=>{b.addEventListener('click',()=>{manualY=scrollY;select(i);});b.addEventListener('keydown',e=>{let next=i;if(e.key==='ArrowRight')next=(i+1)%7;else if(e.key==='ArrowLeft')next=(i+6)%7;else if(e.key==='Home')next=0;else if(e.key==='End')next=6;else return;e.preventDefault();buttons[next].focus();buttons[next].click();});});addEventListener('scroll',()=>{if(desktop()&&!scheduled){scheduled=true;requestAnimationFrame(update);}},{passive:true});addEventListener('resize',()=>{geometry();update();});reduced.addEventListener('change',()=>{geometry();update();});if(window.ResizeObserver)new ResizeObserver(geometry).observe(shell);}
 if(window.gsap&&!reduced.matches&&!window.ForuPerformance?.reduceMotion){const tl=gsap.timeline({defaults:{ease:'power3.out'}});tl.from('.section_home-hero .foru-eyebrow',{y:12,opacity:0,duration:.45}).from('.hero-line>span',{yPercent:110,stagger:.12,duration:.75},'-.2').from('.home-hero_para',{y:12,opacity:0,duration:.5},'-.45').from('.hero-showcase',{y:16,opacity:0,duration:.55},'-.3').from('.home-hero_btn',{y:10,opacity:0,duration:.4},'-.3').from('.ecosystem-scene',{y:20,opacity:0,stagger:.12,duration:.7},'-.4');if(window.ScrollTrigger){gsap.registerPlugin(ScrollTrigger);document.querySelectorAll('.ecosystem-scene').forEach((el,i)=>gsap.to(el,{y:i===1?-35:-18,ease:'none',scrollTrigger:{trigger:'.section_home-hero',start:'top top',end:'bottom top',scrub:.7}}));}}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
