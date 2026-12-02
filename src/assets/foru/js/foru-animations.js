/**
 * FORU GSAP & ScrollTrigger Animation Engine
 * Provides the marquee, scroll-linked progress line,
 * sticky section switcher, floating parallax, and accordion transitions
 * within the existing Webflow layout.
 */
(function () {
  "use strict";

  function initAnimations() {
    if (document.documentElement.dataset.foruAnimationsReady) return;
    document.documentElement.dataset.foruAnimationsReady = "true";
    const prefersReduced = Boolean(window.ForuPerformance?.reduceMotion) || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasGSAP = typeof window.gsap !== "undefined";
    const hasST = typeof window.ScrollTrigger !== "undefined";

    if (hasGSAP && hasST) {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }

    // 2. Infinite Smooth Marquee (exact Cashfree marquee_track feel)
    if (hasGSAP && !prefersReduced) {
      const tracks = document.querySelectorAll(".marquee_track");
      tracks.forEach((track) => {
        const tween = window.gsap.to(track, {
          xPercent: -50,
          repeat: -1,
          duration: 26,
          ease: "none",
        });
        let visible = false;
        let hovered = false;
        const sync = () => tween.paused(!visible || hovered || document.hidden);
        tween.pause();
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(entries => {
            visible = entries[0].isIntersecting;
            sync();
          }).observe(track);
        } else { visible = true; sync(); }
        track.addEventListener('mouseenter', () => { hovered = true; sync(); });
        track.addEventListener('mouseleave', () => { hovered = false; sync(); });
        document.addEventListener('visibilitychange', sync);
      });
    }

    // 3. Scroll-Triggered Stagger Reveals for Cards & Blocks
    if (hasGSAP && hasST && !prefersReduced) {
      // Scope each reveal to its own container. Previously every .foru-grid-3
      // on the page was bound to the first grid's trigger, including hidden tabs.
      const groups = document.querySelectorAll('.collect_grid, .foru-grid-2, .foru-grid-3, #process > div > div:last-child');
      const seen = new WeakSet();
      groups.forEach(group => {
        const els = [...group.children].filter(el => el.matches('.collect_item, .foru-card') && !seen.has(el));
        if (!els.length) return;
        els.forEach(el => seen.add(el));
        window.gsap.from(els, {
          y: 28, opacity: 0, duration: .65, stagger: .07,
          ease: 'power3.out', clearProps: 'transform,opacity',
          scrollTrigger: { trigger:group, start:'top 90%', once:true }
        });
      });

      // The original clone's [collect-wrap]/[collect-link] and [hero-img]
      // hooks no longer exist on FORU. Animate its original SVG layers instead.
      document.querySelectorAll('.foru-art').forEach(art => {
        const tl = window.gsap.timeline({scrollTrigger:{trigger:art,start:'top 95%',end:'bottom 20%',scrub:1,invalidateOnRefresh:true}});
        const main = art.querySelector('.art-main');
        const device = art.querySelector('.art-device');
        const floats = art.querySelectorAll('.art-float');
        const bars = art.querySelectorAll('.art-bar');
        if (main) tl.fromTo(main,{y:12,rotation:-3},{y:-6,rotation:0,ease:'none'},0);
        if (device) tl.fromTo(device,{y:20,rotation:6},{y:-10,rotation:2,ease:'none'},0);
        if (floats.length) tl.fromTo(floats,{x:7},{x:-5,ease:'none'},0);
        if (bars.length) tl.fromTo(bars,{opacity:.35},{opacity:1,stagger:.04,ease:'none'},0);
        const chart = art.querySelector('.art-chart-line');
        if (chart) tl.fromTo(chart,{strokeDashoffset:500},{strokeDashoffset:0,ease:'none'},0);
        const nextScreens = art.querySelectorAll('.device-screen-secondary');
        const firstScreens = art.querySelectorAll('.device-screen-primary');
        if (nextScreens.length) {
          tl.fromTo(firstScreens,{opacity:1,x:0},{opacity:1,x:-260,ease:'none'},.35);
          tl.fromTo(nextScreens,{opacity:1,x:260},{opacity:1,x:0,ease:'none'},.35);
        }

      });
      const pipelineNodes = document.querySelectorAll('[data-pipeline-node]');
      if (pipelineNodes.length) window.gsap.to(pipelineNodes, {
        y:(i)=>i%2 ? -16 : 12, rotation:(i)=>i%2 ? 2 : -2,
        transformOrigin:'50% 50%', ease:'none',
        scrollTrigger:{trigger:'.foru-hero-visual',start:'top 75%',end:'bottom top',scrub:1}
      });
      // Subtle floating parallax on showcase mockups
      document.querySelectorAll(".foru-float-card").forEach((card, idx) => {
        window.gsap.to(card, {
          y: idx % 2 === 0 ? -14 : 12,
          ease: "none",
          scrollTrigger: {
            trigger: card,
            start: "top bottom",
            end: "bottom top",
            scrub: 1.2,
          },
        });
      });
    }

    if (window.IntersectionObserver) {
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => entry.target.classList.toggle('is-visible',entry.isIntersecting));
      }, {rootMargin:'40px'});
      document.querySelectorAll('.foru-art, #process .foru-card').forEach(el => observer.observe(el));
    }

    document.querySelectorAll('[data-foru-story]').forEach(story => {
      const visual = story.querySelector('.foru-story-visual');
      const last = story.querySelector('.foru-story-step:last-child');
      if (!visual || !last) return;
      function fitStory() {
        const tail = innerWidth < 768 ? 0 : Math.max(0, Math.ceil(visual.offsetHeight + 110 - innerHeight * .48 - last.offsetHeight));
        const value = tail + 'px';
        if (story.style.getPropertyValue('--story-tail') !== value) {
          story.style.setProperty('--story-tail',value);
          window.ScrollTrigger?.refresh();
        }
      }
      if (window.ResizeObserver) {
        const sizing = new ResizeObserver(fitStory);
        sizing.observe(visual); sizing.observe(last);
      }
      addEventListener('resize',fitStory);
      fitStory();
    });

    // 4. Dark Tech Section (section_dev-ex) Scroll Progress & Active Step Highlight
    const devItems = document.querySelectorAll(".dev-ex_item");
    const devFill = document.querySelector(".dev-ex_progress_fill");
    if (hasGSAP && hasST && !prefersReduced && devItems.length && devFill) {
      window.gsap.to(devFill, {
        height: "100%",
        ease: "none",
        scrollTrigger: {
          trigger: ".dev-ex_list",
          start: "top 72%",
          end: "bottom 58%",
          scrub: true,
        },
      });

      devItems.forEach((item) => {
        window.ScrollTrigger.create({
          trigger: item,
          start: "top 68%",
          end: "bottom 45%",
          onEnter: () => setActiveDev(item),
          onEnterBack: () => setActiveDev(item),
        });
      });

      function setActiveDev(active) {
        devItems.forEach((el) => el.classList.remove("is-active"));
        active.classList.add("is-active");
      }
    }

    // 5. Navigation state is maintained by foru-story.js; avoid competing
    // ScrollTrigger and native scroll writers. Anchors retain native behavior.
    // 6. FAQ Accordion Smooth Expand/Collapse with Rotating +/x Icon
    const accordions = document.querySelectorAll(".faq_accordion");
    accordions.forEach((acc) => {
      const head = acc.querySelector(".faq_accordion_head");
      const body = acc.querySelector(".faq_accordion_body");
      if (!head || !body) return;

      head.addEventListener("click", () => {
        const isOpen = acc.classList.toggle("is-open");
        head.setAttribute("aria-expanded", isOpen ? "true" : "false");
        if (isOpen) {
          body.style.maxHeight = body.scrollHeight + 24 + "px";
        } else {
          body.style.maxHeight = "0px";
        }
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAnimations);
  } else {
    initAnimations();
  }
})();
