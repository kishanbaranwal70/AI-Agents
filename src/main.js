import './style.css';
import { MODULES, LESSONS, ORDER, NUMBER } from './course.js';
import { createStage } from './stage.js';
import { GLOSSARY, findTerm } from './glossary.js';
import { box, user, llm, agent, tool } from './lessons/nodes.js';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// progress lives only in this browser; every access is guarded because storage can be blocked
const store = {
  get(k, d = null) {
    try { const v = localStorage.getItem('aia:' + k); return v === null ? d : JSON.parse(v); } catch { return d; }
  },
  set(k, v) {
    try { localStorage.setItem('aia:' + k, JSON.stringify(v)); } catch {}
  },
  clearProgress() {
    try { Object.keys(localStorage).filter((k) => k.startsWith('aia:') && k !== 'aia:theme').forEach((k) => localStorage.removeItem(k)); } catch {}
  },
};
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 860px)');
const CHECKED = 'November 2026'; // when the facts and links in every lesson were last verified

const CHAPTERS = {
  setup: ['Setup', 'sand'], problem: ['Problem', 'red'], technique: ['Technique', 'blue'],
  tradeoff: ['Trade-off', 'amber'], insight: ['Insight', 'violet'], recap: ['Recap', 'ink'],
};
const CALLOUTS = { insight: 'Insight', tip: 'Tip', warn: 'Watch out', tradeoff: 'Trade-off', recap: 'Remember' };
const KINDS = { req: 'request', res: 'response', tool: 'tool call', data: 'data / context', bad: 'error' };

// The home page diagram cycles through three scenes; shared node ids make the boxes glide between them.
const HERO = [
  {
    cap: 'An LLM predicts the next token',
    scene: {
      nodes: { user: user(130, 270, '"Capital of France?"'), core: llm(450, 270, 'predicts the next token'), out: box(450, 450, 'Reply', '"Paris"', 'green', 'doc') },
      links: [['user', 'core'], ['core', 'out']],
      flows: [{ path: ['user', 'core', 'out'], kind: 'req', rate: 0.6 }],
    },
  },
  {
    cap: 'Tools let it act in the world',
    scene: {
      nodes: { user: user(130, 270, '"Weather in Pune?"'), core: llm(450, 270, 'asks for a tool'), t1: tool(770, 140, 'get_weather', 'Pune → 31°C'), out: box(450, 450, 'Reply', '"31°C and clear"', 'green', 'doc') },
      links: [['user', 'core'], ['core', 't1'], ['core', 'out']],
      flows: [{ path: ['user', 'core'], kind: 'req', rate: 0.4 }, { path: ['core', 't1', 'core', 'out'], kind: 'tool', rate: 0.5 }],
    },
  },
  {
    cap: 'A loop turns it into an agent',
    scene: {
      nodes: {
        user: user(130, 270, '"Fix the failing test"'), core: agent(450, 270, 'thinks, acts, observes'),
        t1: tool(770, 140, 'run_tests', '1 failed → 0'), t2: tool(770, 400, 'edit_file', 'tax.py'), out: box(450, 450, 'Done', '"All tests pass"', 'green', 'doc'),
      },
      links: [['user', 'core'], ['core', 't1'], ['core', 't2'], ['core', 'out']],
      flows: [{ path: ['user', 'core'], kind: 'req', rate: 0.3 }, { path: ['core', 't1', 'core'], kind: 'tool', rate: 0.45 }, { path: ['core', 't2', 'core'], kind: 'tool', rate: 0.35 }, { path: ['core', 'out'], kind: 'res', rate: 0.25 }],
    },
  },
];

// Three suggested routes through the course, for different starting points.
const PATHS = [
  { title: 'New to AI', icon: 'spark', blurb: 'Start from zero: what a model is, what it reads, and how it becomes an agent.', lessons: ['what-is-llm', 'tokens-context', 'prompting', 'tool-calling', 'agent-loop'] },
  { title: 'Building agents', icon: 'bot', blurb: 'You can call an API. Learn tools, retrieval, memory, MCP and multi-agent design.', lessons: ['tool-calling', 'structured-output', 'rag', 'agent-loop', 'memory', 'mcp', 'multi-agent'] },
  { title: 'Shipping to production', icon: 'shield', blurb: 'Make agents safe, measurable and affordable for real users.', lessons: ['guardrails', 'evals', 'observability', 'cost', 'security'] },
];

// Official starting points, all link-checked on CHECKED.
const OFFICIAL = [
  ['Anthropic', 'Claude Platform docs', 'https://platform.claude.com/docs/en/home'],
  ['OpenAI', 'OpenAI API docs', 'https://developers.openai.com/api/docs'],
  ['Google', 'Gemini API docs', 'https://aistudio.google.com/docs'],
  ['Model Context Protocol', 'MCP docs and spec', 'https://modelcontextprotocol.io/docs/getting-started/intro'],
  ['A2A protocol', 'Agent2Agent protocol', 'https://a2a-protocol.org/'],
  ['Agentic AI Foundation', 'Home of MCP and A2A', 'https://aaif.io/'],
  ['OpenAI', 'OpenAI Agents SDK', 'https://openai.github.io/openai-agents-python/'],
  ['Anthropic', 'Claude Agent SDK', 'https://code.claude.com/docs/en/agent-sdk/overview'],
  ['Google', 'Agent Development Kit', 'https://adk.dev/'],
  ['Hugging Face', 'LLM Course', 'https://huggingface.co/learn/llm-course/chapter1/1'],
  ['OWASP', 'Gen AI Security Project', 'https://genai.owasp.org/'],
  ['NIST', 'AI Risk Management Framework', 'https://www.nist.gov/itl/ai-risk-management-framework'],
];

// who published a source, judged from its address
function orgOf(u) {
  const { hostname: h, pathname: p } = new URL(u);
  if (h === 'arxiv.org') return 'Research paper';
  if (/(^|\.)(claude|anthropic)\.com$/.test(h)) return 'Anthropic';
  if (/(^|\.)openai\.com$|openai\.github\.io$/.test(h) || (h === 'github.com' && p.startsWith('/openai'))) return 'OpenAI';
  if (/(^|\.)google\.com$|googleblog\.com$|^adk\.dev$/.test(h)) return 'Google';
  if (h === 'github.com' && p.startsWith('/microsoft')) return 'Microsoft';
  const named = {
    'modelcontextprotocol.io': 'Model Context Protocol', 'a2a-protocol.org': 'A2A protocol', 'aaif.io': 'Agentic AI Foundation',
    'genai.owasp.org': 'OWASP', 'www.nist.gov': 'NIST', 'opentelemetry.io': 'OpenTelemetry', 'json-schema.org': 'JSON Schema',
    'pydantic.dev': 'Pydantic', 'huggingface.co': 'Hugging Face',
  };
  return named[h] || 'Article';
}
const isOfficial = (org) => org !== 'Research paper' && org !== 'Article';

const moduleOf = (id) => MODULES.find((m) => m.lessons.includes(id));
const quizOf = (id) => store.get('quiz:' + id);
const isDone = (id) => quizOf(id) !== null;
const isStarted = (id) => store.get('seen:' + id) !== null;
const totals = {
  steps: ORDER.reduce((a, id) => a + LESSONS[id].steps.length, 0),
  questions: ORDER.reduce((a, id) => a + LESSONS[id].quiz.length + LESSONS[id].steps.filter((s) => s.predict).length, 0),
  minutes: ORDER.reduce((a, id) => a + LESSONS[id].minutes, 0),
};

// Questions are written with the right answer first; each is shown in a shuffled order fixed for the page's lifetime.
const orders = new Map();
function orderFor(key, n) {
  if (!orders.has(key)) {
    const a = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    orders.set(key, a);
  }
  return orders.get(key);
}
const predictPicks = {}; // "lesson:step" -> chosen option index, or -1 when skipped

const ICON = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  theme: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  pause: '<path d="M9 5v14M15 5v14"/>',
  play: '<path d="M7 5l12 7-12 7z" fill="currentColor"/>',
  replay: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  auto: '<path d="M5 5l9 7-9 7z" fill="currentColor"/><path d="M18 5v14"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  spark: '<path d="M12 3l2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1z"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4"/><path d="M9 13v2M15 13v2"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
};
const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;

// the author's profiles; rel="me" marks them as belonging to the site's author
const AUTHOR = 'Kishan Baranwal';
const SOCIAL = [
  ['LinkedIn', 'kishanbaranwal70', 'https://www.linkedin.com/in/kishanbaranwal70/', '<path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/>'],
  ['X', '@kishanbaranwal4', 'https://x.com/kishanbaranwal4', '<path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.59-6.64 7.59H.47l8.6-9.83L0 1.15h7.59l5.25 6.93zm-1.29 19.5h2.04L6.49 3.24H4.3z"/>'],
];
const socialLinks = (cls) => SOCIAL.map(([name, handle, href, path]) =>
  `<a class="${cls}" href="${href}" target="_blank" rel="me noopener noreferrer" aria-label="${AUTHOR} on ${name} (${handle})" title="${AUTHOR} on ${name} (${handle})"><svg class="ic-brand" viewBox="0 0 24 24" aria-hidden="true">${path}</svg><span class="sn">${name}</span><span class="sh">${handle}</span></a>`).join('');
const ext = (href, inner, cls = '') => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;

document.querySelector('#app').innerHTML = `
  <button class="skip-link" type="button">Skip to content</button>
  <header class="topbar">
    <button class="menu-btn icon-btn" type="button" aria-label="Show or hide the lesson list" aria-controls="sidebar">${icon('menu')}<span class="menu-label">Lessons</span></button>
    <a class="brand" href="#/" aria-label="AI Agents course home">
      <svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#a855f7"/></linearGradient></defs><rect x="2" y="2" width="28" height="28" rx="8" fill="url(#lg)"/><path d="M16 8.5V6" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="8" y="10" width="16" height="13" rx="4" fill="#fff"/><circle cx="13" cy="16.5" r="1.7" fill="#4f46e5"/><circle cx="19" cy="16.5" r="1.7" fill="#4f46e5"/></svg>
      <span><b>AI Agents</b><small>an interactive course</small></span>
    </a>
    <nav class="top-nav" aria-label="Site">
      <a href="#/" data-nav="home">Course</a>
      <a href="#/glossary" data-nav="glossary">Glossary</a>
      <a href="#/references" data-nav="references">References</a>
    </nav>
    <div class="progress" title="Lessons completed (quiz taken)"><span class="progress-bar"><i></i></span><span class="progress-text"></span></div>
    <div class="top-social">${socialLinks('icon-btn social-icon')}</div>
    <button class="theme-btn icon-btn" type="button" aria-label="Switch between light and dark theme">${icon('theme')}</button>
  </header>
  <div class="layout">
    <nav class="sidebar" id="sidebar" aria-label="Course contents">
      <label class="side-search">${icon('search')}<input type="search" placeholder="Search lessons" aria-label="Search lessons" autocomplete="off"><kbd>/</kbd></label>
      <div class="side-links"><a href="#/glossary">${icon('book')}Glossary</a><a href="#/references">${icon('link')}References</a></div>
      <div class="side-list"></div>
      <p class="side-empty" hidden>No lessons match.</p>
      <div class="side-author"><span>Created by <b>${AUTHOR}</b></span><div class="social">${socialLinks('social-link')}</div></div>
    </nav>
    <main id="main" tabindex="-1"></main>
  </div>
  <div class="drawer-backdrop"></div>
  <div class="tip" id="term-tip" role="tooltip" hidden></div>
  <div class="toast" role="status" aria-live="polite"></div>`;

const main = $('#main');
const sidebar = $('#sidebar');
const search = $('.side-search input');
const tip = $('#term-tip');
let view = null; // the open lesson: { id, stage, step: number | 'quiz', quiz: { i, picks }, widget }
let home = null; // { stage, timer, idx, observer } while the home page is shown

/* ---------- feedback ---------- */

let toastTimer = 0;
function toast(text) {
  const t = $('.toast');
  t.textContent = text;
  t.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-on'), 1600);
}

/* ---------- motion: pause, speed, auto-play ---------- */

// Every moving diagram can be paused and slowed down (WCAG 2.2.2); the choices are remembered.
const motion = {
  paused: store.get('paused', false) === true,
  speed: [0.5, 1, 2].includes(store.get('speed')) ? store.get('speed') : 1,
  auto: store.get('autoplay', false) === true,
  timer: 0,
};

function applyMotion() {
  const s = motion.paused ? 0 : motion.speed;
  view?.stage.setSpeed(s);
  home?.stage?.setSpeed(s); // the glossary and references pages have no diagram
  for (const b of $$('.ctrl-play, .hero-pause', main)) {
    b.innerHTML = icon(motion.paused ? 'play' : 'pause');
    b.setAttribute('aria-label', motion.paused ? 'Play animation' : 'Pause animation');
    b.setAttribute('aria-pressed', String(motion.paused));
  }
  $$('[data-speed]', main).forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === motion.speed)));
  $$('.ctrl-auto', main).forEach((b) => b.setAttribute('aria-pressed', String(motion.auto)));
  scheduleAuto();
}

function togglePause() {
  motion.paused = !motion.paused;
  store.set('paused', motion.paused);
  applyMotion();
  if (home) motion.paused ? clearInterval(home.timer) : startHeroCycle();
  toast(motion.paused ? 'Paused' : `Playing at ${motion.speed}×`);
}

function setSpeed(s) {
  motion.speed = s;
  store.set('speed', s);
  if (motion.paused) { motion.paused = false; store.set('paused', false); }
  applyMotion();
  toast(`Speed ${s}×${motion.auto ? ' · auto-play paces steps to match' : ''}`);
}

// reading time for a step: about 200 words a minute, at least 6 seconds, scaled by the speed setting
function dwellMs(step) {
  const words = [...step.body, step.callout?.text || ''].join(' ').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(6000, (words / 200) * 60000) / motion.speed;
}

// Auto-play moves to the next step after the reading time, but always stops for questions and at the end.
function scheduleAuto() {
  clearTimeout(motion.timer);
  const next = $('.guide .next', main);
  next?.classList.remove('is-counting');
  if (!motion.auto || motion.paused || typeof view?.step !== 'number') return;
  const L = LESSONS[view.id], i = view.step, s = L.steps[i];
  if (s.predict && predictPicks[`${L.id}:${i}`] === undefined) return;
  if (i === L.steps.length - 1) return;
  const ms = dwellMs(s);
  if (next) {
    next.style.setProperty('--dwell', `${ms}ms`);
    void next.offsetWidth; // restart the progress fill
    next.classList.add('is-counting');
  }
  motion.timer = setTimeout(() => { location.hash = `#/${L.id}/${i + 1}`; }, ms);
}

function toggleAuto() {
  motion.auto = !motion.auto;
  store.set('autoplay', motion.auto);
  if (motion.auto && motion.paused) { motion.paused = false; store.set('paused', false); }
  applyMotion();
  toast(motion.auto ? 'Auto-play on: steps advance by themselves and stop at questions' : 'Auto-play off');
}

/* ---------- glossary tooltips ---------- */

// highlighted terms in lesson text become buttons that show their definition
const linkTerms = (html) =>
  html.replace(/<span class="term">([^<]+)<\/span>/g, (m, t) => (findTerm(t) ? `<button type="button" class="term" data-term="${esc(t)}">${t}</button>` : m));

let tipFor = null;
function showTip(btn) {
  const g = findTerm(btn.dataset.term);
  if (!g) return;
  tipFor = btn;
  tip.innerHTML = `<b>${esc(g.term)}</b><span>${esc(g.def)}</span><small>Taught in lesson ${NUMBER[g.lesson]} · ${esc(LESSONS[g.lesson].title)}</small>`;
  tip.hidden = false;
  const r = btn.getBoundingClientRect(), w = Math.min(320, innerWidth - 24);
  tip.style.width = `${w}px`;
  tip.style.left = `${Math.max(12, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 12))}px`;
  const below = r.bottom + 10 + tip.offsetHeight < innerHeight;
  tip.style.top = `${below ? r.bottom + 8 : r.top - tip.offsetHeight - 8}px`;
  tip.classList.toggle('is-above', !below);
  btn.setAttribute('aria-describedby', 'term-tip');
}
function hideTip() {
  tipFor?.removeAttribute('aria-describedby');
  tipFor = null;
  tip.hidden = true;
}

/* ---------- sidebar ---------- */

function renderSidebar(activeId) {
  $('.side-list', sidebar).innerHTML = MODULES.map((m) => `
    <section class="mod">
      <h3 class="mod-head"><span class="mod-num tone-${m.tone}">${m.num}</span>${esc(m.title)}</h3>
      <ul>${m.lessons.map((id) => {
        const q = quizOf(id), active = id === activeId;
        const cls = q ? ' is-done' : isStarted(id) ? ' is-started' : '';
        const words = `${id} ${LESSONS[id].title} ${LESSONS[id].summary} ${m.title}`.toLowerCase();
        return `<li data-search="${esc(words)}"><a class="ls${cls}${active ? ' is-active' : ''}" href="#/${id}"${active ? ' aria-current="page"' : ''}>
          <span class="ls-dot" aria-hidden="true"></span><span class="ls-title">${esc(LESSONS[id].title)}</span>${q ? `<span class="ls-score" aria-label="quiz score">${q.score}/${q.total}</span>` : ''}</a></li>`;
      }).join('')}</ul>
    </section>`).join('');
  filterSidebar();
  const done = ORDER.filter(isDone).length;
  $('.progress-bar i').style.width = `${(done / ORDER.length) * 100}%`;
  $('.progress-text').textContent = `${done}/${ORDER.length}`;
}

function filterSidebar() {
  const q = search.value.trim().toLowerCase();
  let any = false;
  for (const mod of $$('.mod', sidebar)) {
    let shown = 0;
    for (const li of $$('li', mod)) {
      li.hidden = !!q && !li.dataset.search.includes(q);
      if (!li.hidden) shown++;
    }
    mod.hidden = shown === 0;
    any ||= shown > 0;
  }
  $('.side-empty', sidebar).hidden = any;
}

const setDrawer = (open) => document.body.classList.toggle('drawer-open', open);

/* ---------- pages without the sidebar: home, glossary, references ---------- */

function teardown() {
  clearTimeout(motion.timer);
  hideTip();
  view?.stage.destroy();
  if (home) { home.stage?.destroy(); clearInterval(home.timer); home.observer?.disconnect(); }
  view = home = null;
}

function widePage(name, title, html) {
  teardown();
  document.body.classList.add('is-wide');
  document.body.dataset.page = name;
  document.title = title;
  main.innerHTML = `<div class="page page-in">${html}</div>`;
  main.scrollTop = 0;
  renderSidebar(null);
}

// fade sections in as they scroll into view
function observeReveals() {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -6% 0px' });
  $$('.reveal', main).forEach((el) => io.observe(el));
  return io;
}

function tile(id) {
  const L = LESSONS[id], q = quizOf(id);
  const status = q
    ? `<span class="tile-st is-done">${icon('check')}${q.score}/${q.total}</span>`
    : isStarted(id) ? '<span class="tile-st is-started">In progress</span>' : `<span class="tile-st">${L.level}</span>`;
  return `<a class="tile" href="#/${id}">
    <span class="tile-top"><span class="tile-no">${NUMBER[id]}</span>${status}</span>
    <span class="tile-title">${esc(L.title)}</span>
    <span class="tile-sum">${esc(L.summary)}</span>
    <span class="tile-meta">${L.minutes} min · ${L.steps.length} steps <span class="tile-go" aria-hidden="true">${icon('arrow')}</span></span>
  </a>`;
}

function pathCard(p) {
  const next = p.lessons.find((id) => !isDone(id)) || p.lessons[0];
  const done = p.lessons.filter(isDone).length;
  const mins = p.lessons.reduce((a, id) => a + LESSONS[id].minutes, 0);
  return `<article class="learn-path reveal">
    <div class="lp-head"><span class="lp-icon">${icon(p.icon)}</span><div><h3>${p.title}</h3><span class="muted">${p.lessons.length} lessons · ~${mins} min${done ? ` · ${done} done` : ''}</span></div></div>
    <p>${p.blurb}</p>
    <ol class="lp-steps">${p.lessons.map((id) => `<li class="${isDone(id) ? 'is-done' : ''}"><a href="#/${id}"><span>${NUMBER[id]}</span>${esc(LESSONS[id].title)}</a></li>`).join('')}</ol>
    <a class="btn-ghost lp-go" href="#/${next}">${done ? 'Continue' : 'Start'} this path ${icon('arrow')}</a>
  </article>`;
}

const officialCard = ([org, title, u]) =>
  ext(u, `<span class="oc-org">${esc(org)}</span><span class="oc-title">${esc(title)}</span><span class="oc-host">${esc(new URL(u).hostname.replace(/^www\./, ''))} ${icon('external')}</span>`, 'official-card');

function showHome() {
  const last = LESSONS[store.get('last')] ? store.get('last') : null;
  const done = ORDER.filter(isDone).length;
  const cta = last ? `Continue: ${esc(LESSONS[last].title)}` : 'Start the course';
  widePage('home', 'AI Agents — an interactive course', `
    <section class="hero">
      <div class="hero-bg" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="hero-copy">
        <span class="pill"><i class="pulse-dot"></i>${ORDER.length} lessons · free · facts checked ${CHECKED}</span>
        <h1>See how <em>AI agents</em> really work.</h1>
        <p class="lede">From next-token prediction to tool calls, retrieval, memory, MCP and teams of agents. Every idea is an animated diagram you step through — and you predict what happens before it does.</p>
        <div class="hero-cta">
          <a class="btn-pop btn-lg" href="#/${last || ORDER[0]}">${cta} ${icon('arrow')}</a>
          <button type="button" class="btn-ghost btn-lg" data-scroll=".paths">Find your starting point</button>
        </div>
        <dl class="stats">
          <div><dt>Lessons</dt><dd data-n="${ORDER.length}">${ORDER.length}</dd></div>
          <div><dt>Diagram steps</dt><dd data-n="${totals.steps}">${totals.steps}</dd></div>
          <div><dt>Questions</dt><dd data-n="${totals.questions}">${totals.questions}</dd></div>
          <div><dt>Glossary terms</dt><dd data-n="${GLOSSARY.length}">${GLOSSARY.length}</dd></div>
        </dl>
      </div>
      <figure class="window">
        <div class="window-bar" aria-hidden="true"><i></i><i></i><i></i><span>live diagram</span></div>
        <svg class="stage-svg hero-svg" role="img" aria-label="Animated diagram: how a model becomes an agent"></svg>
        <figcaption class="hero-cap">
          <span class="cap-text" aria-live="polite"></span>
          <span class="cap-dots">${HERO.map((h, k) => `<button type="button" data-hero="${k}" aria-label="Show: ${esc(h.cap)}"></button>`).join('')}</span>
          <button type="button" class="icon-btn hero-pause"></button>
        </figcaption>
      </figure>
    </section>

    <section class="features">
      <article class="feature reveal">
        <div class="feat-art art-flow" aria-hidden="true"><svg viewBox="0 0 220 90"><rect x="10" y="28" width="62" height="34" rx="9" class="tone-blue"/><rect x="148" y="28" width="62" height="34" rx="9" class="tone-violet"/><path d="M76 45H144"/><circle class="fa-dot" cx="80" cy="45" r="5.5"/></svg></div>
        <h3>Watch ideas move</h3>
        <p>Every concept is a diagram you can pause, slow down, replay or auto-play. Watch requests, tool calls and data flow between the parts.</p>
      </article>
      <article class="feature reveal">
        <div class="feat-art art-predict" aria-hidden="true"><span></span><span class="is-ans"></span><span></span></div>
        <h3>Predict, then see</h3>
        <p>Before the diagram moves on, you guess what happens next. Being wrong first is how ideas stick.</p>
      </article>
      <article class="feature reveal">
        <div class="feat-art art-ring" aria-hidden="true"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="30" class="ring-track"/><circle cx="40" cy="40" r="30" class="ring-fill"/></svg><b>4/4</b></div>
        <h3>Check yourself</h3>
        <p>A quiz closes every lesson and explains every answer. Terms have tap-to-define tooltips, and every claim links to its source.</p>
      </article>
    </section>

    <section class="paths">
      <header class="section-head reveal">
        <span class="eyebrow">Start where you are</span>
        <h2>Pick a path that fits you</h2>
        <p>Three suggested routes. Or follow the full course below, in order.</p>
      </header>
      <div class="path-grid">${PATHS.map(pathCard).join('')}</div>
    </section>

    <section class="path">
      <header class="section-head reveal">
        <span class="eyebrow">The full course</span>
        <h2>Six modules, from tokens to production</h2>
        <p>${done ? `You've completed ${done} of ${ORDER.length} lessons. Nice work.` : 'Take them in order, or jump to whatever you need today.'}</p>
      </header>
      <ol class="path-list">${MODULES.map((m) => {
        const n = m.lessons.filter(isDone).length;
        return `<li class="path-mod tone-${m.tone} reveal">
          <div class="path-rail"><span class="path-num">${m.num}</span></div>
          <div class="path-body">
            <div class="path-top"><h3>${esc(m.title)}</h3><span class="path-prog"><span class="mini-bar"><i style="width:${(n / m.lessons.length) * 100}%"></i></span>${n}/${m.lessons.length}</span></div>
            <p>${esc(m.blurb)}</p>
            <div class="tiles">${m.lessons.map(tile).join('')}</div>
          </div>
        </li>`;
      }).join('')}</ol>
    </section>

    <section class="resources">
      <header class="section-head reveal">
        <span class="eyebrow">Go to the source</span>
        <h2>Official docs and standards</h2>
        <p>The primary references this course is built on. Every lesson also lists its own sources.</p>
      </header>
      <div class="official-grid reveal">${OFFICIAL.slice(0, 8).map(officialCard).join('')}</div>
      <p class="reveal"><a class="text-link" href="#/references">See all ${new Set(ORDER.flatMap((id) => LESSONS[id].sources.map((s) => s.u))).size} references ${icon('arrow')}</a></p>
    </section>

    <section class="cta-band reveal">
      <h2>Ready when you are.</h2>
      <p>About ${Math.round(totals.minutes / 60)} hours end to end — or ten minutes at a time.</p>
      <a class="btn-pop btn-lg" href="#/${last || ORDER[0]}">${cta} ${icon('arrow')}</a>
    </section>
    ${footer()}`);

  home = { stage: createStage($('.hero-svg', main)), timer: 0, idx: 0, observer: observeReveals() };
  showHeroScene(0);
  applyMotion();
  startHeroCycle();
  const win = $('.window', main);
  win.addEventListener('mouseenter', () => clearInterval(home?.timer));
  win.addEventListener('mouseleave', startHeroCycle);
  countUp();
}

const footer = () => `
  <footer class="foot">
    <div class="foot-author"><span>Created by <b>${AUTHOR}</b></span><div class="social">${socialLinks('social-link')}</div></div>
    <nav aria-label="Footer"><a href="#/">Course</a><a href="#/glossary">Glossary</a><a href="#/references">References</a></nav>
    <span>Facts and links checked ${CHECKED}. Progress is stored only in this browser.</span>
    <button type="button" class="link-btn reset-progress">Reset progress</button>
  </footer>`;

function showHeroScene(k) {
  home.idx = k;
  home.stage.render(HERO[k].scene);
  const cap = $('.cap-text', main);
  cap.textContent = HERO[k].cap;
  cap.classList.remove('is-new');
  void cap.offsetWidth;
  cap.classList.add('is-new');
  $$('.cap-dots button', main).forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
}

function startHeroCycle() {
  if (!home?.stage) return;
  clearInterval(home.timer);
  if (!reduceMotion.matches && !motion.paused) home.timer = setInterval(() => showHeroScene((home.idx + 1) % HERO.length), 4800);
}

function countUp() {
  if (reduceMotion.matches) return;
  const els = $$('.stats dd', main), t0 = performance.now();
  const frame = (now) => {
    const k = Math.min(1, (now - t0) / 1100), e = 1 - (1 - k) ** 3;
    for (const el of els) el.textContent = Math.round(Number(el.dataset.n) * e);
    if (k < 1 && document.contains(els[0])) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function showGlossary() {
  const sorted = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term));
  const letters = [...new Set(sorted.map((g) => g.term[0].toUpperCase()))];
  widePage('glossary', 'Glossary · AI Agents', `
    <header class="page-head">
      <span class="eyebrow">Glossary</span>
      <h1>${GLOSSARY.length} terms, in plain language</h1>
      <p>Every highlighted term in the lessons, with a short definition and the lesson that teaches it. In a lesson, hover over or tap a highlighted term to see its definition.</p>
      <label class="page-search">${icon('search')}<input type="search" placeholder="Filter terms" aria-label="Filter glossary terms" autocomplete="off"></label>
      <div class="az" role="group" aria-label="Jump to letter">${letters.map((l) => `<button type="button" data-letter="${l}">${l}</button>`).join('')}</div>
    </header>
    <div class="gloss-list">${sorted.map((g) => `
      <article class="gloss reveal" data-search="${esc(`${g.term} ${(g.also || []).join(' ')} ${g.def}`.toLowerCase())}" data-first="${g.term[0].toUpperCase()}">
        <h2>${esc(g.term)}</h2>
        <p>${esc(g.def)}</p>
        <a class="text-link" href="#/${g.lesson}">Lesson ${NUMBER[g.lesson]}: ${esc(LESSONS[g.lesson].title)} ${icon('arrow')}</a>
      </article>`).join('')}</div>
    <p class="page-empty" hidden>No terms match.</p>
    ${footer()}`);
  home = { observer: observeReveals() };
}

function showReferences() {
  const all = new Map(); // url -> { t, u, org, lessons }
  for (const id of ORDER) for (const s of LESSONS[id].sources) {
    const r = all.get(s.u) || { ...s, org: orgOf(s.u), lessons: [] };
    r.lessons.push(id);
    all.set(s.u, r);
  }
  const refs = [...all.values()];
  const official = refs.filter((r) => isOfficial(r.org));
  const orgs = [...new Set(official.map((r) => r.org))].sort((a, b) => official.filter((r) => r.org === b).length - official.filter((r) => r.org === a).length);
  const item = (r) => `<li data-search="${esc(`${r.t} ${r.org}`.toLowerCase())}">${ext(r.u, `${esc(r.t)} ${icon('external')}`, 'ref-link')}
    <span class="ref-where">${r.lessons.map((id) => `<a href="#/${id}" title="${esc(LESSONS[id].title)}">${NUMBER[id]}</a>`).join('')}</span></li>`;
  widePage('references', 'References · AI Agents', `
    <header class="page-head">
      <span class="eyebrow">References</span>
      <h1>Every source, in one place</h1>
      <p>${refs.length} references cited across the course: ${official.length} official docs and specifications, plus research papers and articles. All links were checked ${CHECKED}. The numbers next to each link are the lessons that cite it.</p>
      <label class="page-search">${icon('search')}<input type="search" placeholder="Filter references" aria-label="Filter references" autocomplete="off"></label>
    </header>
    <section class="ref-section">
      <h2>Start here: official documentation</h2>
      <div class="official-grid">${OFFICIAL.map(officialCard).join('')}</div>
    </section>
    <section class="ref-section">
      <h2>Official docs and specifications, by publisher</h2>
      <div class="ref-cols">${orgs.map((o) => `<div class="ref-group"><h3>${esc(o)}</h3><ul>${official.filter((r) => r.org === o).map(item).join('')}</ul></div>`).join('')}</div>
    </section>
    <section class="ref-section">
      <h2>Research papers</h2>
      <ul class="ref-flat">${refs.filter((r) => r.org === 'Research paper').map(item).join('')}</ul>
    </section>
    <section class="ref-section">
      <h2>Articles and interactive explainers</h2>
      <ul class="ref-flat">${refs.filter((r) => r.org === 'Article').map(item).join('')}</ul>
    </section>
    <p class="page-empty" hidden>No references match.</p>
    ${footer()}`);
}

function filterPage(q) {
  q = q.trim().toLowerCase();
  let shown = 0;
  for (const el of $$('[data-search]', main)) {
    el.hidden = !!q && !el.dataset.search.includes(q);
    if (!el.hidden) shown++;
  }
  for (const g of $$('.ref-group, .ref-section', main)) if ($$('[data-search]', g).length) g.hidden = $$('[data-search]', g).every((x) => x.hidden);
  const empty = $('.page-empty', main);
  if (empty) empty.hidden = shown > 0;
}

/* ---------- lesson ---------- */

function mountLesson(L) {
  teardown();
  document.body.classList.remove('is-wide');
  document.body.dataset.page = 'lesson';
  const canFull = document.fullscreenEnabled;
  main.innerHTML = `
    <section class="lesson page-in">
      <div class="stage">
        <div class="stage-frame">
          <svg class="stage-svg" role="img"></svg>
          <div class="metrics" aria-label="Metrics"></div>
          <div class="legend" aria-label="Legend"></div>
          <div class="stage-ctrl" role="group" aria-label="Animation controls">
            <button type="button" class="ctrl-play" title="Pause or play (P)"></button>
            <span class="ctrl-speed" role="group" aria-label="Speed">${[0.5, 1, 2].map((s) => `<button type="button" data-speed="${s}" title="Speed ${s}×">${s}×</button>`).join('')}</span>
            <button type="button" class="ctrl-replay" aria-label="Replay this step" title="Replay this step">${icon('replay')}</button>
            <button type="button" class="ctrl-auto" aria-label="Auto-play steps" title="Auto-play: advance steps automatically">${icon('auto')}<span>Auto</span></button>
            ${canFull ? `<button type="button" class="ctrl-full" aria-label="Full-screen diagram" title="Full-screen diagram">${icon('expand')}</button>` : ''}
          </div>
        </div>
      </div>
      <div class="splitter" role="separator" aria-orientation="vertical" aria-label="Resize the reading panel" aria-valuemin="${GUIDE_MIN}" tabindex="0" title="Drag to resize · double-click to reset"><i></i></div>
      <aside class="guide" aria-label="Lesson"></aside>
    </section>`;
  view = { id: L.id, stage: createStage($('.stage-svg', main)), step: -1, quiz: { i: 0, picks: [] }, widget: {} };
}

const metricsAt = (L, i) => Object.assign({}, ...L.steps.slice(0, i + 1).map((s) => s.metrics || {}));
const widgetValue = (s, i) => view.widget[i] ?? s.widget.value;
const sceneAt = (s, i) => (s.widget ? s.widget.scene(widgetValue(s, i)) : s.scene);

function renderStage(L, i) {
  const s = L.steps[i];
  $('.stage-svg', main).classList.remove('is-live');
  view.stage.render(sceneAt(s, i));
  $('.stage-svg', main).setAttribute('aria-label', `Diagram: ${s.title}`);
  const now = metricsAt(L, i), before = i > 0 ? metricsAt(L, i - 1) : now;
  if (s.widget) now[s.widget.metric] = widgetValue(s, i).toFixed(1);
  $('.metrics', main).innerHTML = L.metrics.map((k) =>
    `<div class="metric${String(now[k]) !== String(before[k]) ? ' is-changed' : ''}"><span>${esc(k)}</span><b>${esc(now[k] ?? '—')}</b></div>`).join('');
  const kinds = [...new Set((s.scene.flows || []).map((f) => f.kind || 'req'))];
  $('.legend', main).innerHTML = kinds.map((k) => `<span class="lg"><i class="dot k-${k}"></i>${KINDS[k]}</span>`).join('');
}

function header(L, current) {
  const m = moduleOf(L.id), seen = store.get('seen:' + L.id, 0);
  const pct = current === 'quiz' ? 100 : ((current + 1) / (L.steps.length + 1)) * 100;
  return `
    <div class="crumb"><span class="tone-${m.tone} crumb-num">${m.num}</span>${esc(m.title)} <span aria-hidden="true">·</span> Lesson ${NUMBER[L.id]}</div>
    <h1 class="lesson-title">${esc(L.title)}</h1>
    <div class="meta">${L.minutes} min · ${L.level} · ${L.steps.length} steps</div>
    <div class="lesson-bar" role="progressbar" aria-label="Lesson progress" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
    <ol class="timeline" aria-label="Steps">
      ${L.steps.map((s, j) => `<li><a class="tl${j === current ? ' is-active' : ''}${j <= seen ? ' is-seen' : ''}" href="#/${L.id}/${j}" title="${esc(s.short)}"${j === current ? ' aria-current="step"' : ''}><span class="sr">Step ${j + 1}: ${esc(s.short)}</span><span aria-hidden="true">${j + 1}</span></a></li>`).join('')}
      <li><a class="tl tl-quiz${current === 'quiz' ? ' is-active' : ''}${isDone(L.id) ? ' is-seen' : ''}" href="#/${L.id}/quiz"${current === 'quiz' ? ' aria-current="step"' : ''}>Quiz</a></li>
    </ol>`;
}

function question(key, q, picked, eyebrow) {
  const done = picked !== undefined;
  const verdict = picked === 0 ? 'Right.' : picked === -1 ? 'The answer:' : 'Not quite.';
  return `
    <section class="ask${done ? ' is-done' : ''}" data-key="${key}">
      <div class="eyebrow">${eyebrow}</div>
      <p class="ask-q">${esc(q.q)}</p>
      <div class="opts" role="group" aria-label="Answers">
        ${orderFor(key, q.options.length).map((k, n) => `<button type="button" class="opt${done ? (k === 0 ? ' is-right' : k === picked ? ' is-wrong' : ' is-off') : ''}" data-k="${k}"${done ? ' disabled' : ''}><span class="opt-key" aria-hidden="true">${done && k === 0 ? icon('check') : 'ABCD'[n]}</span><span>${esc(q.options[k])}</span></button>`).join('')}
      </div>
      <div class="reveal-box" aria-live="polite">${done ? `<b>${verdict}</b> ${esc(q.why)}` : ''}</div>
    </section>`;
}

function sourcesBlock(L, open) {
  const items = L.sources.map((s) => ({ ...s, org: orgOf(s.u) }));
  const list = (rows) => rows.map((s) => `<li>${ext(s.u, esc(s.t))}${isOfficial(s.org) ? `<span class="src-org">${esc(s.org)}</span>` : ''}</li>`).join('');
  const off = items.filter((s) => isOfficial(s.org)), other = items.filter((s) => !isOfficial(s.org));
  return `
  <details class="sources"${open ? ' open' : ''}>
    <summary>Sources &amp; official references <span>(${items.length})</span></summary>
    ${off.length ? `<h4>Official docs &amp; specs</h4><ul>${list(off)}</ul>` : ''}
    ${other.length ? `<h4>Papers &amp; articles</h4><ul>${list(other)}</ul>` : ''}
    <p class="checked">Facts and links checked ${CHECKED}. Prices and specs change — follow the links for current details. <a href="#/references">All references</a></p>
  </details>`;
}

const guideHTML = (head, body, foot) =>
  `<div class="guide-head">${head}</div><div class="guide-body">${body}</div>${foot ? `<div class="guide-foot">${foot}</div>` : ''}`;

function renderGuide(L, i) {
  const s = L.steps[i], [chLabel, chTone] = CHAPTERS[s.chapter], last = i === L.steps.length - 1;
  const key = `${L.id}:${i}`, picked = predictPicks[key], blocked = s.predict && picked === undefined;
  const chg = (c) => ({ '+': 'add', '−': 'del', '-': 'del' })[c[0]] || 'mod';
  $('.guide', main).innerHTML = guideHTML(header(L, i), `
    ${i === 0 ? `<div class="goals"><p class="summary">${esc(L.summary)}</p><div class="eyebrow">In this lesson</div><ul>${L.goals.map((g) => `<li><a href="#/${L.id}/${g.step}">${esc(g.text)}</a></li>`).join('')}</ul></div>` : ''}
    <span class="chapter chapter--${chTone}">${chLabel}</span>
    <h2 class="step-title">${s.title}</h2>
    <div class="body">${s.body.map((t) => `<p>${linkTerms(t)}</p>`).join('')}</div>
    ${s.widget ? `<div class="widget"><label for="widget-range"><span class="eyebrow">Try it · ${esc(s.widget.label)}</span><output>${widgetValue(s, i).toFixed(1)}</output></label>
      <input id="widget-range" type="range" min="${s.widget.min}" max="${s.widget.max}" step="${s.widget.step}" value="${widgetValue(s, i)}">
      <div class="widget-scale" aria-hidden="true"><span>${s.widget.min} · sharper</span><span>flatter · ${s.widget.max}</span></div><p class="widget-note">${esc(s.widget.note)}</p></div>` : ''}
    ${s.callout ? `<div class="callout callout--${s.callout.kind}"><div class="eyebrow">${CALLOUTS[s.callout.kind]}</div><p>${linkTerms(s.callout.text)}</p></div>` : ''}
    ${s.changes ? `<ul class="changes" aria-label="What changed">${s.changes.map((c) => `<li class="chg chg--${chg(c)}">${esc(c)}</li>`).join('')}</ul>` : ''}
    ${s.predict ? question(key, s.predict, picked, 'Predict before you continue') : ''}
    ${sourcesBlock(L, s.chapter === 'recap')}`, `
    <div class="nav">
      <a class="btn-ghost" href="${i ? `#/${L.id}/${i - 1}` : '#/'}">← ${i ? 'Back' : 'Course'}</a>
      <span class="foot-hint hint"><kbd>←</kbd> <kbd>→</kbd> step · <kbd>P</kbd> pause${s.predict ? ' · <kbd>A</kbd>–<kbd>D</kbd> answer' : ''}</span>
      <span class="nav-right">
        ${blocked ? '<button type="button" class="btn-ghost skip">Skip</button>' : ''}
        <a class="btn-pop next${blocked ? ' is-disabled' : ''}"${blocked ? ' aria-disabled="true"' : ''} href="#/${L.id}/${last ? 'quiz' : i + 1}">${last ? 'Take the quiz' : 'Next'} ${icon('arrow')}</a>
      </span>
    </div>`);
}

const RING = 2 * Math.PI * 32;

function renderQuiz(L) {
  const qz = view.quiz, n = L.quiz.length;
  const top = `<span class="chapter chapter--ink">Quiz</span><h2 class="step-title">Check your understanding</h2>`;
  if (qz.i < n) {
    const picked = qz.picks[qz.i];
    $('.guide', main).innerHTML = guideHTML(header(L, 'quiz'), top +
      `<div class="quiz-dots" aria-hidden="true">${L.quiz.map((_, k) => `<i class="${k < qz.i ? (qz.picks[k] === 0 ? 'is-right' : 'is-wrong') : k === qz.i ? 'is-now' : ''}"></i>`).join('')}</div>` +
      question(`quiz:${L.id}:${qz.i}`, L.quiz[qz.i], picked, `Question ${qz.i + 1} of ${n}`), `
      <div class="nav">
        <a class="btn-ghost" href="#/${L.id}/${L.steps.length - 1}">← Lesson</a>
        <span class="foot-hint hint"><kbd>A</kbd>–<kbd>D</kbd> answer · <kbd>Enter</kbd> continue</span>
        <button type="button" class="btn-pop quiz-next"${picked === undefined ? ' disabled' : ''}>${qz.i === n - 1 ? 'See my score' : 'Next question'} ${icon('arrow')}</button>
      </div>`);
    return;
  }
  const score = qz.picks.filter((k) => k === 0).length;
  const next = ORDER[ORDER.indexOf(L.id) + 1];
  const msg = score === n ? 'Perfect score.' : score >= n / 2 ? 'Solid. Read the explanations for the ones you missed.' : 'Worth another pass — the explanations below will help.';
  $('.guide', main).innerHTML = guideHTML(header(L, 'quiz'), top + `
    <div class="score">
      <svg class="score-ring" viewBox="0 0 80 80" aria-hidden="true"><circle class="ring-track" cx="40" cy="40" r="32"/><circle class="ring-fill" cx="40" cy="40" r="32" style="--len:${RING};--off:${RING * (1 - score / n)}"/></svg>
      <div><b>${score} / ${n}</b><span>${msg}</span></div>
    </div>
    <ol class="review">${L.quiz.map((q, k) => {
      const ok = qz.picks[k] === 0;
      return `<li class="${ok ? 'is-right' : 'is-wrong'}"><details${ok ? '' : ' open'}><summary><span class="sr">${ok ? 'Correct: ' : 'Missed: '}</span>${esc(q.q)}</summary>
        ${ok ? '' : `<p class="rv-yours">Your answer: ${esc(q.options[qz.picks[k]])}</p>`}
        <p class="rv-right">Answer: ${esc(q.options[0])}</p><p class="rv-why">${esc(q.why)}</p></details></li>`;
    }).join('')}</ol>
    ${sourcesBlock(L, false)}`, `
    <div class="nav">
      <button type="button" class="btn-ghost quiz-retake">Retake</button>
      ${next ? `<a class="btn-pop" href="#/${next}">Next: ${esc(LESSONS[next].title)} ${icon('arrow')}</a>` : `<a class="btn-pop" href="#/">Finish the course ${icon('arrow')}</a>`}
    </div>`);
}

// the guide content slides in on navigation, but not when it re-renders after an answer
const animateGuide = (on) => $('.guide', main)?.classList.toggle('enter', on && !reduceMotion.matches);

function confetti() {
  if (reduceMotion.matches) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  box.setAttribute('aria-hidden', 'true');
  const colors = ['#6366f1', '#a855f7', '#06b6d4', '#22c55e', '#f59e0b', '#ec4899'];
  box.innerHTML = Array.from({ length: 80 }, (_, k) =>
    `<i style="--l:${Math.random() * 100}%;--x:${(Math.random() - 0.5) * 260}px;--r:${Math.random() * 720 - 360}deg;--t:${1.6 + Math.random() * 1.2}s;--d:${Math.random() * 0.4}s;--c:${colors[k % colors.length]}"></i>`).join('');
  document.body.append(box);
  setTimeout(() => box.remove(), 3400);
}

/* ---------- resizable reading panel ---------- */

const GUIDE_MIN = 360;
const guideMax = () => Math.min(900, Math.round(innerWidth * 0.62));
function setGuideWidth(px, save) {
  const w = Math.round(Math.min(guideMax(), Math.max(GUIDE_MIN, px)));
  document.documentElement.style.setProperty('--guide-w', `${w}px`);
  $('.splitter', main)?.setAttribute('aria-valuenow', String(w));
  if (save) store.set('guideW', w);
  return w;
}
function resetGuideWidth() {
  document.documentElement.style.removeProperty('--guide-w');
  store.set('guideW', null);
  toast('Reading panel reset to its default width');
}
main.addEventListener('pointerdown', (e) => {
  const bar = e.target.closest('.splitter');
  if (!bar || e.button !== 0) return;
  e.preventDefault();
  bar.setPointerCapture(e.pointerId);
  document.body.classList.add('is-resizing');
  // measured from where the drag started, so the panel doesn't jump when the handle is grabbed
  const start = $('.guide', main).getBoundingClientRect().width, x0 = e.clientX;
  const move = (ev) => setGuideWidth(start + x0 - ev.clientX);
  const up = (ev) => {
    bar.removeEventListener('pointermove', move);
    document.body.classList.remove('is-resizing');
    setGuideWidth(start + x0 - ev.clientX, true);
  };
  bar.addEventListener('pointermove', move);
  bar.addEventListener('pointerup', up, { once: true });
});
main.addEventListener('dblclick', (e) => { if (e.target.closest('.splitter')) resetGuideWidth(); });
main.addEventListener('keydown', (e) => {
  if (!e.target.matches('.splitter')) return;
  const now = $('.guide', main).getBoundingClientRect().width;
  const delta = { ArrowLeft: 32, ArrowRight: -32 }[e.key];
  if (delta) setGuideWidth(now + delta, true);
  else if (e.key === 'Home') resetGuideWidth();
  else return;
  e.preventDefault();
  e.stopPropagation(); // arrows here resize; they must not also change the step
});

/* ---------- routing ---------- */

function route() {
  const [id, sub] = location.hash.replace(/^#\/?/, '').split('/');
  setDrawer(false);
  hideTip();
  for (const a of $$('.top-nav a')) a.toggleAttribute('aria-current', a.dataset.nav === (LESSONS[id] ? 'home' : id || 'home'));
  if (id === 'glossary') return showGlossary();
  if (id === 'references') return showReferences();
  const L = LESSONS[id];
  if (!L) return showHome();
  if (view?.id !== id) {
    mountLesson(L);
    document.body.classList.toggle('side-collapsed', sideCollapsed());
  }
  document.title = `${L.title} · AI Agents`;
  store.set('last', id);
  animateGuide(true);
  if (sub === 'quiz') {
    if (view.step !== 'quiz') renderStage(L, L.steps.length - 1);
    view.step = 'quiz';
    renderQuiz(L);
  } else {
    const i = Math.min(Math.max(parseInt(sub, 10) || 0, 0), L.steps.length - 1);
    view.step = i;
    store.set('seen:' + id, Math.max(i, store.get('seen:' + id, 0)));
    renderStage(L, i);
    renderGuide(L, i);
  }
  $('.guide-body', main).scrollTop = 0;
  if (narrow.matches) main.scrollTop = 0;
  renderSidebar(id);
  applyMotion();
}

function answer(key, k) {
  const L = LESSONS[view.id];
  animateGuide(false);
  if (key.startsWith('quiz:')) {
    view.quiz.picks[view.quiz.i] = k;
    renderQuiz(L);
    $('.quiz-next', main)?.focus();
  } else {
    predictPicks[key] = k;
    renderGuide(L, view.step);
    $('.next', main)?.focus();
    scheduleAuto();
  }
}

function nextQuestion() {
  const L = LESSONS[view.id];
  view.quiz.i++;
  animateGuide(true);
  if (view.quiz.i === L.quiz.length) {
    const score = view.quiz.picks.filter((k) => k === 0).length;
    store.set('quiz:' + L.id, { score: Math.max(score, quizOf(L.id)?.score ?? 0), total: L.quiz.length });
    renderSidebar(L.id);
    if (score / L.quiz.length >= 0.75) confetti();
  }
  renderQuiz(L);
  $('.guide-body', main).scrollTop = 0;
}

/* ---------- events ---------- */

main.addEventListener('click', (e) => {
  const t = e.target;
  const term = t.closest('.term');
  if (term) return tipFor === term ? hideTip() : showTip(term);
  const opt = t.closest('.opt');
  if (opt) return answer(opt.closest('.ask').dataset.key, Number(opt.dataset.k));
  if (t.closest('.skip')) return answer(`${view.id}:${view.step}`, -1);
  if (t.closest('.is-disabled')) {
    e.preventDefault();
    toast('Answer the question first — or press Skip');
    return $('.opt', main)?.focus();
  }
  if (t.closest('.quiz-next')) return nextQuestion();
  if (t.closest('.quiz-retake')) {
    view.quiz = { i: 0, picks: [] };
    for (const k of orders.keys()) if (k.startsWith(`quiz:${view.id}:`)) orders.delete(k);
    animateGuide(true);
    return renderQuiz(LESSONS[view.id]);
  }
  if (t.closest('.ctrl-play, .hero-pause')) return togglePause();
  const sp = t.closest('[data-speed]');
  if (sp) return setSpeed(Number(sp.dataset.speed));
  if (t.closest('.ctrl-auto')) return toggleAuto();
  if (t.closest('.ctrl-replay') && typeof view?.step === 'number') {
    view.stage.reset();
    renderStage(LESSONS[view.id], view.step);
    applyMotion();
    return toast('Replaying this step');
  }
  if (t.closest('.ctrl-full')) {
    const frame = $('.stage-frame', main);
    return document.fullscreenElement ? document.exitFullscreen() : frame.requestFullscreen?.().catch(() => toast('Full screen is not available here'));
  }
  const hero = t.closest('[data-hero]');
  if (hero) { showHeroScene(Number(hero.dataset.hero)); return startHeroCycle(); }
  const letter = t.closest('[data-letter]');
  if (letter) return $(`.gloss[data-first="${letter.dataset.letter}"]:not([hidden])`, main)?.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  const scroll = t.closest('[data-scroll]');
  if (scroll) return $(scroll.dataset.scroll, main)?.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  if (t.closest('.reset-progress') && confirm('Reset all lesson progress and quiz scores?')) {
    store.clearProgress();
    route();
    toast('Progress reset');
  }
});

// definitions on hover and keyboard focus, as well as on tap
main.addEventListener('mouseover', (e) => { const term = e.target.closest('.term'); if (term && term !== tipFor) showTip(term); });
main.addEventListener('mouseout', (e) => { if (e.target.closest('.term') && !e.relatedTarget?.closest?.('.term')) hideTip(); });
main.addEventListener('focusin', (e) => { if (e.target.matches('.term')) showTip(e.target); });
main.addEventListener('focusout', (e) => { if (e.target.matches('.term')) hideTip(); });
// keep an open definition attached to its term while the panel scrolls; drop it once the term leaves the view
main.addEventListener('scroll', () => {
  if (!tipFor) return;
  const r = tipFor.getBoundingClientRect();
  r.bottom < 0 || r.top > innerHeight ? hideTip() : showTip(tipFor);
}, true);

main.addEventListener('input', (e) => {
  if (e.target.matches('.page-search input')) return filterPage(e.target.value);
  // live widgets (the temperature slider): recompute the diagram as the value moves
  if (e.target.id !== 'widget-range' || typeof view?.step !== 'number') return;
  const s = LESSONS[view.id].steps[view.step], v = Number(e.target.value);
  view.widget[view.step] = v;
  $('.widget output', main).textContent = v.toFixed(1);
  $('.stage-svg', main).classList.add('is-live');
  view.stage.render(s.widget.scene(v));
  const metric = $$('.metric', main).find((m) => m.firstElementChild.textContent === s.widget.metric);
  if (metric) metric.lastElementChild.textContent = v.toFixed(1);
});

addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return;
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  if (e.key === 'Escape') {
    setDrawer(false);
    hideTip();
    if (typing) e.target.blur();
    return;
  }
  if (typing) return;
  if (e.key.toLowerCase() === 'p' && !e.shiftKey && (view || home?.stage)) return togglePause();
  if (e.key === '/' && view) {
    e.preventDefault();
    if (narrow.matches) setDrawer(true);
    document.body.classList.remove('side-collapsed');
    return search.focus();
  }
  if (!view) return;
  // A–D pick an answer in the visible question
  const letter = 'abcd'.indexOf(e.key.toLowerCase());
  if (letter >= 0 && !e.shiftKey) {
    const opts = $$('.opt:not(:disabled)', main);
    if (opts[letter]) { e.preventDefault(); opts[letter].click(); }
    return;
  }
  if (view.step === 'quiz') {
    if (e.key === 'Enter' && e.target === document.body) $('.quiz-next:not(:disabled)', main)?.click();
    return;
  }
  const L = LESSONS[view.id], i = view.step;
  if (e.key === 'ArrowRight' && !e.shiftKey) {
    if (L.steps[i].predict && predictPicks[`${L.id}:${i}`] === undefined) { toast('Answer the question first — or press Skip'); return $('.opt', main)?.focus(); }
    location.hash = `#/${L.id}/${i + 1 < L.steps.length ? i + 1 : 'quiz'}`;
  } else if (e.key === 'ArrowLeft' && !e.shiftKey && i > 0) {
    location.hash = `#/${L.id}/${i - 1}`;
  }
});

search.addEventListener('input', filterSidebar);
search.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') $('.side-list li:not([hidden]) a', sidebar)?.click();
});
$('.menu-btn').addEventListener('click', () => {
  if (narrow.matches) return setDrawer(!document.body.classList.contains('drawer-open'));
  const collapsed = !document.body.classList.contains('side-collapsed');
  document.body.classList.toggle('side-collapsed', collapsed);
  store.set('collapsed', collapsed);
});
$('.drawer-backdrop').addEventListener('click', () => setDrawer(false));
$('.skip-link').addEventListener('click', () => main.focus());
document.addEventListener('fullscreenchange', () => $('.ctrl-full', main)?.setAttribute('aria-pressed', String(!!document.fullscreenElement)));

// theme switch: a circular reveal from the button where the browser supports view transitions
$('.theme-btn').addEventListener('click', (e) => {
  const root = document.documentElement;
  const flip = () => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    store.set('theme', root.dataset.theme);
    $('meta[name="theme-color"]')?.setAttribute('content', dark ? '#f7f8fc' : '#0b1020');
  };
  if (!document.startViewTransition || reduceMotion.matches) return flip();
  const r = e.currentTarget.getBoundingClientRect();
  root.style.setProperty('--vt-x', `${r.left + r.width / 2}px`);
  root.style.setProperty('--vt-y', `${r.top + r.height / 2}px`);
  document.startViewTransition(flip);
});

const sideCollapsed = () => store.get('collapsed') ?? innerWidth < 1600;
document.body.classList.toggle('side-collapsed', sideCollapsed());
if (store.get('guideW')) setGuideWidth(store.get('guideW'));
addEventListener('hashchange', route);
route();
