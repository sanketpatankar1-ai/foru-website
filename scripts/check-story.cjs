// Geometry-driven interaction regression in a small DOM harness.
// Does not replace browser layout or device acceptance.
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
function element() {
  const classes = new Set();
  return {dataset:{}, style:{}, hidden:false, attrs:{}, handlers:{},
    classList:{ toggle(k,on) { if(on) classes.add(k); else classes.delete(k); }, contains:k=>classes.has(k) },
    setAttribute(k,v){this.attrs[k]=v;},
    addEventListener(k,f){this.handlers[k]=f;},
    querySelectorAll(){return [];},
    querySelector(){return null;},
    scrollIntoView(options){this.scrolled=options;}
  };
}
for(const reduced of [false,true]) {
  let scrollY=0;
  const listeners={}; const raf=[];
  const steps=Array.from({length:5},(_,i)=>{
    const el=element(); el.button=element();
    el.querySelector=()=>el.button;
    el.getBoundingClientRect=()=>({top:100+i*210-scrollY});
    return el;
  });
  const frames=steps.map(()=>{const el=element();el.nodes=steps.map(element);el.querySelectorAll=()=>el.nodes;return el;});
  const story=element(); story.getBoundingClientRect=()=>({top:100-scrollY,bottom:1200-scrollY});
  story.querySelectorAll=s=>s.includes('step')?steps:frames;
  const doc={querySelectorAll:s=>s==='[data-foru-story]'?[story]:[],querySelector:()=>null};
  const context={document:doc,window:{matchMedia:()=>({matches:reduced})},innerHeight:900,innerWidth:1440,
    addEventListener:(k,f)=>{(listeners[k]??=[]).push(f);},requestAnimationFrame:f=>raf.push(f),MutationObserver:class{},};
  vm.runInNewContext(readFileSync(require('node:path').join(__dirname,'../src/assets/foru/js/foru-story.js'),'utf8'),context);
  const flush=()=>{while(raf.length)raf.shift()();}; flush();
  const at=y=>{scrollY=y;listeners.scroll.forEach(f=>f());flush();};
  const verify=index=>{
    assert.equal(story.dataset.activeStep,String(index));
    assert.deepEqual(frames.map(f=>f.hidden),frames.map((_,i)=>i!==index));
    assert.equal(steps[index].button.attrs['aria-pressed'],'true');
    assert.equal(frames[index].nodes[index].classList.contains('is-active'),true);
  };
  at(0);verify(1); // activation line is 48% down viewport
  at(520);verify(4);
  at(100);verify(2); // reverse scrolling restores both copy and graphic
  steps[3].button.handlers.click();verify(3);
  assert.equal(steps[3].scrolled.behavior,reduced?'instant':'smooth');
  context.innerWidth=390;
  steps[0].button.handlers.click();verify(0); // mobile selection also changes visible frame
  assert.equal(steps[0].scrolled.block,'start');
}
console.log('PASS: workflow forward/reverse scrolling, manual selection, single visible frame, graphic marker and reduced-motion behavior.');
