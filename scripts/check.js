// Validates the lesson data: every diagram fits the canvas without overlaps, every flow follows a link,
// every question is well formed. Run with `npm test`; `npm run build` runs it first.
import { MODULES, LESSONS } from '../src/course.js';
import { nodeSize, W, H } from '../src/stage.js';
import { withTemperature } from '../src/lessons/what-is-llm.js';
import { GLOSSARY, findTerm } from '../src/glossary.js';

const CHAPTERS = ['setup', 'problem', 'technique', 'tradeoff', 'insight', 'recap'];
const CALLOUTS = ['insight', 'tip', 'warn', 'tradeoff', 'recap'];
const KINDS = ['req', 'res', 'tool', 'data', 'bad'];
const errors = [];
const fail = (at, msg) => errors.push(`${at}: ${msg}`);

function checkQuestion(at, q) {
  if (!q.q || !q.why) fail(at, 'needs q and why');
  if (!(q.options?.length >= 2 && q.options.length <= 4)) fail(at, 'needs 2–4 options');
  else if (new Set(q.options).size !== q.options.length) fail(at, 'duplicate options');
}

function checkScene(at, scene) {
  const rects = {};
  for (const [id, n] of Object.entries(scene.nodes)) {
    const { w, h } = nodeSize(n);
    const r = { l: n.x - w / 2, r: n.x + w / 2 + 3, t: n.y - h / 2, b: n.y + h / 2 + 3 }; // +3 for the drop shadow
    if (r.l < 4 || r.t < 4 || r.r > W - 4 || r.b > H - 4) fail(at, `node "${id}" leaves the canvas (${Math.round(r.l)}..${Math.round(r.r)} × ${Math.round(r.t)}..${Math.round(r.b)})`);
    for (const [other, o] of Object.entries(rects)) {
      if (r.l < o.r + 8 && o.l < r.r + 8 && r.t < o.b + 8 && o.t < r.b + 8) fail(at, `nodes "${id}" and "${other}" overlap`);
    }
    rects[id] = r;
  }
  const linked = new Set();
  for (const [a, b] of scene.links || []) {
    if (!rects[a] || !rects[b]) fail(at, `link ${a} → ${b} names a missing node`);
    linked.add(`${a}>${b}`).add(`${b}>${a}`);
  }
  for (const f of scene.flows || []) {
    if (!KINDS.includes(f.kind || 'req')) fail(at, `unknown flow kind "${f.kind}"`);
    f.path.slice(1).forEach((v, k) => {
      if (!linked.has(`${f.path[k]}>${v}`)) fail(at, `flow hop ${f.path[k]} → ${v} has no link`);
    });
  }
}

const ids = MODULES.flatMap((m) => m.lessons);
if (new Set(ids).size !== ids.length) fail('course', 'duplicate lesson ids');
for (const id of ids) if (!LESSONS[id]) fail('course', `module lists "${id}" but there is no such lesson`);

let steps = 0, questions = 0;
for (const [id, L] of Object.entries(LESSONS)) {
  if (L.id !== id || !ids.includes(id)) fail(id, 'lesson is not listed in MODULES');
  for (const g of L.goals) if (!(g.step >= 0 && g.step < L.steps.length)) fail(id, `goal "${g.text}" points at a missing step`);
  L.steps.forEach((s, i) => {
    const at = `${id} step ${i}`;
    steps++;
    if (!s.short || !s.title || !s.body?.length) fail(at, 'needs short, title and body');
    if (!CHAPTERS.includes(s.chapter)) fail(at, `unknown chapter "${s.chapter}"`);
    if (s.callout && !CALLOUTS.includes(s.callout.kind)) fail(at, `unknown callout "${s.callout.kind}"`);
    for (const k of Object.keys(s.metrics || {})) if (!L.metrics.includes(k)) fail(at, `metric "${k}" is not in the lesson's metrics`);
    checkScene(at, s.scene);
    if (s.widget) {
      const w = s.widget;
      if (!(w.min < w.max && w.value >= w.min && w.value <= w.max) || !L.metrics.includes(w.metric)) fail(at, 'widget range or metric is invalid');
      for (const v of [w.min, w.value, w.max]) checkScene(`${at} widget=${v}`, w.scene(v));
    }
    if (s.predict) { questions++; checkQuestion(`${at} predict`, s.predict); }
  });
  if (!(L.sources?.length >= 2) || L.sources.some((x) => !x.t || !/^https:\/\//.test(x.u))) fail(id, 'needs at least 2 sources, each with a title and an https URL');
  if (L.steps.at(-1).predict) fail(id, 'the last step cannot have a predict question (nothing follows to reveal it)');
  if (!L.quiz?.length) fail(id, 'needs a quiz');
  L.quiz?.forEach((q, i) => { questions++; checkQuestion(`${id} quiz ${i}`, q); });
}

// the temperature widget must do real softmax maths: T = 1 reproduces the base odds, and every T sums to 1
const near = (x, y) => Math.abs(x - y) < 1e-9;
const t1 = withTemperature(1);
if (!near(t1[0][1], 0.86) || !near(t1[4][1], 0.02)) fail('what-is-llm', 'temperature 1 should leave the example odds unchanged');
for (const T of [0.1, 0.5, 1.5, 2]) {
  const ps = withTemperature(T).map(([, p]) => p);
  if (!near(ps.reduce((a, b) => a + b, 0), 1)) fail('what-is-llm', `temperature ${T} odds do not sum to 1`);
  if (T < 1 !== ps[0] > 0.86) fail('what-is-llm', `temperature ${T} should ${T < 1 ? 'sharpen' : 'flatten'} the odds`);
}

// every highlighted term must have a glossary entry, and every entry must point at a real lesson
for (const [id, L] of Object.entries(LESSONS)) {
  const text = JSON.stringify(L.steps.map((s) => [s.body, s.callout?.text]));
  for (const [, t] of text.matchAll(/class=\\"term\\">([^<]+)</g)) if (!findTerm(t)) fail(id, `term "${t}" has no glossary entry`);
}
for (const g of GLOSSARY) if (!LESSONS[g.lesson] || !g.def) fail('glossary', `"${g.term}" needs a definition and a real lesson`);

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} problem(s) found.`);
  process.exit(1);
}
console.log(`ok: ${Object.keys(LESSONS).length} lessons, ${steps} steps, ${questions} questions`);
