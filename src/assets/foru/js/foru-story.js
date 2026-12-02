/** A single state drives copy, workflow markers and graphics in either scroll direction.
 * Native disclosures and the first illustration remain usable without GSAP. */
function initForuStory() {
  'use strict';
  if (document.documentElement) {
    if (document.documentElement.dataset.foruStoryReady) return;
    document.documentElement.dataset.foruStoryReady = 'devices-4';
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const refresh = () => window.ScrollTrigger?.refresh();
  document.querySelectorAll('details').forEach(el => el.addEventListener('toggle', () => { if (!el.dataset.foruDisclosure) refresh(); }));
  document.querySelectorAll('[data-foru-story]').forEach(story => {
    const steps = [...story.querySelectorAll('[data-story-step]')];
    const frames = [...story.querySelectorAll('[data-story-frame]')];
    let active = -1;
    function select(index) {
      if (active === index) return;
      active = index;
      story.dataset.activeStep = String(index);
      steps.forEach((el, i) => {
        el.classList.toggle('is-active', i === index);
        el.querySelector('button').setAttribute('aria-pressed', String(i === index));
      });
      frames.forEach((el, i) => {
        el.hidden = i !== index;
        el.querySelectorAll('.foru-flow li').forEach((node, n) => node.classList.toggle('is-active', n === index));
      });
    }
    // Recompute against current geometry, including after disclosures resize the page.
    let pending = false;
    function update() {
      pending = false;
      const bounds = story.getBoundingClientRect();
      const visible = bounds.top < innerHeight && bounds.bottom > 0;
      story.classList.toggle('is-in-view', visible);
      if (!visible) { select(bounds.bottom <= 0 ? steps.length - 1 : 0); return; }
      let next = 0;
      const visual = story.querySelector('.foru-story-visual');
      // On small screens the sticky graphic occupies the old activation line.
      const line = innerWidth < 768 && visual
        ? Math.min(innerHeight - 56, visual.getBoundingClientRect().bottom + 32)
        : innerHeight * .48;
      steps.forEach((el, i) => { if (el.getBoundingClientRect().top <= line) next = i; });
      select(next);
    }
    function schedule() { if (!pending) { pending = true; requestAnimationFrame(update); } }
    steps.forEach((el, i) => {
      el.querySelector('button').addEventListener('click', () => {
        select(i);
        if (innerWidth < 768) {
          const visual = story.querySelector('.foru-story-visual');
          if (visual) el.style.scrollMarginTop = `${visual.offsetHeight + 88}px`;
        }
        el.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block:innerWidth >= 768 ? 'center' : 'start' });
      });
    });
    if (window.IntersectionObserver) {
      let visible = false;
      new IntersectionObserver(entries => { visible = entries[0].isIntersecting; schedule(); }).observe(story);
      addEventListener('scroll', () => { if (visible) schedule(); }, { passive:true });
    } else addEventListener('scroll', schedule, { passive:true });
    addEventListener('resize', schedule);
    addEventListener('pageshow', schedule);
    if (window.ResizeObserver) new ResizeObserver(schedule).observe(story);
    select(0); schedule();
  });
  // Section navigation stays meaningful with reduced motion or unavailable GSAP.
  const pills = [...document.querySelectorAll('.s-nav_link[data-target]')];
  const dev = [...document.querySelectorAll('.dev-ex_item')];
  let trackingPending = false;
  let activePill;
  let activeDev = -1;
  function trackSections() {
    trackingPending = false;
    let selected = pills[0];
    pills.forEach(link => {
      const section = document.getElementById(link.dataset.target);
      if (section && section.getBoundingClientRect().top <= innerHeight * .55) selected = link;
    });
    if (selected !== activePill) {
      activePill = selected;
      pills.forEach(link => {
      const current = link === selected;
      link.classList.toggle('is-active',current);
      if (current) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current');
    });
    }
    if (dev.length && (window.ForuPerformance?.reduceMotion || reduced.matches || !window.ScrollTrigger)) {
      let index = 0;
      dev.forEach((item,i) => { if (item.getBoundingClientRect().top <= innerHeight*.68) index = i; });
      if (index === activeDev) return;
      activeDev = index;
      dev.forEach((item,i) => item.classList.toggle('is-active', i === index));
      const fill = document.querySelector('.dev-ex_progress_fill');
      if (fill) fill.style.height = `${((index+1)/dev.length)*100}%`;
    }
  }
  function scheduleTracking() { if (!trackingPending) { trackingPending = true; requestAnimationFrame(trackSections); } }
  if (pills.length || dev.length) {
    addEventListener('scroll',scheduleTracking,{passive:true});
    addEventListener('resize',scheduleTracking);
    trackSections();
  }
  // Standard tab semantics, roving focus and synchronized panel graphics.
  [['data-foru-ind-tab','data-foru-ind-panel'],['data-foru-faq-tab','data-foru-faq-panel']].forEach(([tabAttr,panelAttr]) => {
    const tabs = [...document.querySelectorAll(`[${tabAttr}]`)];
    if (!tabs.length) return;
    tabs[0].parentElement.setAttribute('role','tablist');
    tabs[0].parentElement.setAttribute('aria-label',tabAttr.includes('ind') ? 'Industry solutions' : 'Frequently asked questions');
    const activate = tab => {
      tabs.forEach(t => {
        const current = t === tab;
        t.setAttribute('aria-selected', String(current)); t.tabIndex = current ? 0 : -1;
        const panel = document.querySelector(`[${panelAttr}="${t.getAttribute(tabAttr)}"]`);
        t.classList.toggle('w--current', current);
        t.classList.toggle('is-active', current);
        if (panel) {
          panel.hidden = !current;
          panel.style.display = current ? (tabAttr.includes('ind') ? 'grid' : 'block') : 'none';
          panel.classList.toggle('w--tab-active', current);
        }
      });
      refresh();
    };
    tabs.forEach((tab,i) => {
      const key = tab.getAttribute(tabAttr);
      tab.id = `${tabAttr}-${key}`; tab.setAttribute('role','tab');
      const panel = document.querySelector(`[${panelAttr}="${key}"]`);
      if (panel) {
        panel.id = `${panelAttr}-${key}`; panel.setAttribute('role','tabpanel');
        panel.setAttribute('aria-labelledby',tab.id); tab.setAttribute('aria-controls',panel.id);
      }
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown',ev => {
        let next;
        if (ev.key === 'ArrowRight') next = (i+1)%tabs.length;
        if (ev.key === 'ArrowLeft') next = (i+tabs.length-1)%tabs.length;
        if (ev.key === 'Home') next = 0;
        if (ev.key === 'End') next = tabs.length-1;
        if (next !== undefined) { ev.preventDefault(); tabs[next].focus(); tabs[next].click(); }
      });
    });
    activate(tabs[0]);
  });
  // FAQ semantics and motion are owned by foru-cards.js.
  document.querySelectorAll('.navbar_dropdown-toggle').forEach(toggle => {
    toggle.addEventListener('keydown',ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle.click(); } });
  });
  // Make the technology illustration explain the active engineering layer.
  const devItems = [...document.querySelectorAll('.dev-ex_item')];
  const tech = document.querySelector('[data-tech-diagram]');
  if (tech && devItems.length) {
    tech.parentElement.classList.add('foru-tech-visual');
    const caption = document.createElement('div'); caption.className = 'foru-tech-caption';
    tech.after(caption);
    const descriptions = ['Responsive interfaces connect customers to the right task, including accessible forms and clear loading and error states.', 'Authenticated APIs enforce permissions and validation before reading or updating the shared business database.', 'Controlled automation connects systems; deployment pipelines and monitoring make releases and failures visible.'];
    let activeLayer = -1;
    const sync = () => {
      const index = Math.max(0,devItems.findIndex(el => el.classList.contains('is-active')));
      if (index === activeLayer) return;
      activeLayer = index;
      caption.replaceChildren();
      const heading = document.createElement('strong'); heading.textContent = devItems[index].querySelector('strong').textContent;
      caption.append(heading,document.createTextNode(descriptions[index]));
      tech.querySelectorAll('[data-tech-layer]').forEach(layer => layer.classList.toggle('is-active', Number(layer.dataset.techLayer) === index));
    };
    new MutationObserver(sync).observe(document.querySelector('.dev-ex_list'),{subtree:true,attributes:true,attributeFilter:['class']});
    sync();
  }
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initForuStory, {once:true});
} else {
  initForuStory();
}
