const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = name => fs.readFileSync(path.join(__dirname, '../../src/assets/foru/js/', name), 'utf8');

function policy(options = {}) {
  const listeners = {};
  const root = {dataset: {}};
  const hero = {dataset: {}};
  const motion = {matches: Boolean(options.reduced), addEventListener: (_, fn) => { listeners.motion = fn; }};
  const context = {
    navigator: {deviceMemory: options.memory, hardwareConcurrency: options.cores, connection: options.connection},
    matchMedia: query => query.includes('reduced-motion') ? motion : {matches: Boolean(options.mobile)},
    document: {documentElement: root, hidden: false, addEventListener: (name, fn) => { listeners[name] = fn; }, querySelectorAll: () => [hero]},
    IntersectionObserver: class { constructor(fn) { listeners.intersection = fn; } observe() {} }
  };
  context.window = context;
  vm.runInNewContext(source('foru-performance.js'), context);
  return {context, root, hero, motion, listeners};
}

for (const [name, options, expected] of [
  ['desktop', {memory: 8, cores: 8}, false],
  ['unknown hardware desktop', {}, false],
  ['phone', {mobile: true, memory: 8, cores: 8}, true],
  ['low memory', {memory: 2, cores: 8}, true],
  ['limited CPU', {cores: 4, memory: 8}, true],
  ['Data Saver', {connection: {saveData: true}}, true],
  ['slow connection', {connection: {effectiveType: '3g'}}, true],
  ['reduced motion', {reduced: true, cores: 8}, true]
]) test('motion budget: ' + name, () => {
  const {context, root} = policy(options);
  assert.equal(context.ForuPerformance.reduceMotion, expected);
  assert.equal(root.dataset.foruMotion, expected ? 'light' : 'full');
});

test('visibility and changed accessibility preference update animation state', () => {
  const {context, root, hero, listeners, motion} = policy();
  context.document.hidden = true;
  listeners.visibilitychange();
  assert.equal(root.dataset.foruHidden, 'true');
  listeners.intersection([{target: hero, isIntersecting: false}]);
  assert.equal(hero.dataset.foruVisible, 'false');
  motion.matches = true;
  listeners.motion();
  assert.equal(root.dataset.foruMotion, 'light');
});

for (const lightweight of [false, true]) test('hidden mobile artwork never creates image elements: ' + lightweight, () => {
  const context = {
    URL,
    document: {currentScript: {src: 'https://foru.services/assets/foru/js/foru-hero-characters.js'}, readyState: 'complete', querySelector: () => ({}), createElement: () => { throw Error('Hidden artwork must not load'); }},
    matchMedia: () => ({matches: false}),
    ForuPerformance: {reduceMotion: lightweight}
  };
  context.window = context;
  vm.runInNewContext(source('foru-hero-characters.js'), context);
});

test('47-section legal navigation uses logarithmic reads and skips unchanged link writes', () => {
  let reads = 0, writes = 0, scroll = 0;
  const handlers = {}, raf = [];
  const sections = Array.from({length: 47}, (_, i) => ({id: 'section-' + i, getBoundingClientRect: () => { reads++; return {top: i * 400 - scroll}; }}));
  const links = sections.map(s => ({hash: '#' + s.id, setAttribute: () => writes++, removeAttribute: () => writes++, addEventListener() {}}));
  const page = {querySelectorAll: query => query.startsWith('article') ? sections : links};
  const context = {
    document: {querySelector: query => query === '.foru-legal' ? page : null, documentElement: {scrollHeight: 20000}, body: {style: {setProperty() {}}}},
    innerHeight: 800, scrollY: 0,
    addEventListener: (name, fn) => { handlers[name] = fn; },
    requestAnimationFrame: fn => raf.push(fn)
  };
  context.window = context;
  vm.runInNewContext(source('foru-legal.js'), context);
  assert.ok(reads <= 6);
  reads = 0; writes = 0;
  handlers.scroll(); handlers.scroll();
  assert.equal(raf.length, 1, 'scroll events share one frame');
  raf.shift()();
  assert.ok(reads <= 6);
  assert.equal(writes, 0);
  scroll = 5000; context.scrollY = scroll;
  handlers.scroll(); raf.shift()();
  assert.ok(writes > 0, 'active section updates after scrolling');
});

test('marquee pauses offscreen, while hovered, and in a hidden tab', () => {
  const handlers = {}, trackHandlers = {};
  let intersect, paused = null;
  const track = {addEventListener: (name, fn) => { trackHandlers[name] = fn; }};
  const tween = {pause: () => { paused = true; }, paused: value => { paused = value; }};
  const context = {
    document: {readyState: 'complete', documentElement: {dataset: {}}, hidden: false,
      querySelectorAll: query => query === '.marquee_track' ? [track] : [], querySelector: () => null,
      addEventListener: (name, fn) => { handlers[name] = fn; }},
    matchMedia: () => ({matches: false}), gsap: {to: () => tween},
    IntersectionObserver: class { constructor(fn) { this.callback = fn; } observe(target) { if (target === track) intersect = this.callback; } }
  };
  context.window = context;
  vm.runInNewContext(source('foru-animations.js'), context);
  assert.equal(paused, true);
  intersect([{isIntersecting: true}]); assert.equal(paused, false);
  trackHandlers.mouseenter(); assert.equal(paused, true);
  trackHandlers.mouseleave(); assert.equal(paused, false);
  context.document.hidden = true; handlers.visibilitychange(); assert.equal(paused, true);
  context.document.hidden = false; handlers.visibilitychange(); assert.equal(paused, false);
  intersect([{isIntersecting: false}]); assert.equal(paused, true);
});
