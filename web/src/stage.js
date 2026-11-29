// Renders a lesson scene into an SVG: nodes, links between them, and packets that travel the links.
// A scene is { nodes: {id: node}, links: [[from, to, {label, dashed, bend}]], flows: [{path: [ids], kind, rate}] }.
const NS = 'http://www.w3.org/2000/svg';
export const W = 900;
export const H = 540;
const DUR = 650; // ms for nodes to glide to their new place between steps
const SPEED = 230; // packet speed, px per second
// advance widths of JetBrains Mono (0.6em) at the font sizes set in style.css
const CW = { label: 7.9, sub: 6.7, code: 6.9, tok: 7.3 };

const ICONS = {
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  model: '<path d="M12 3l2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1z"/>',
  tool: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
  db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14a8 3 0 0 0 16 0V5"/><path d="M4 12a8 3 0 0 0 16 0"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  app: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4"/><circle cx="12" cy="3" r="1"/><path d="M9 13v2M15 13v2"/>',
  plug: '<path d="M12 22v-5M9 8V2M15 8V2"/><path d="M18 8v4a6 6 0 0 1-12 0V8z"/>',
};
const BADGE = { ok: 'M-4 0l2.5 2.5L4-3', bad: 'M-3.5-3.5l7 7M3.5-3.5l-7 7' };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const r1 = (v) => Math.round(v * 10) / 10;

function layoutTokens(n) {
  const inner = (n.w || 300) - 24;
  const chips = [];
  let row = 0, cx = 0;
  for (const it of n.items) {
    const [t, flag] = Array.isArray(it) ? it : [it];
    const w = t.length * CW.tok + 14;
    if (cx && cx + w > inner) { row++; cx = 0; }
    chips.push({ t, hot: flag === 'hot', x: cx, w, row });
    cx += w + 6;
  }
  return { chips, rows: row + 1 };
}

export function nodeSize(n) {
  switch (n.type) {
    case 'tokens': return { w: n.w || 300, h: 36 + layoutTokens(n).rows * 28 };
    case 'bars': return { w: n.w || 240, h: 40 + n.items.length * 22 };
    case 'meter': return { w: n.w || 340, h: 84 };
    case 'scatter': return { w: n.w || 280, h: n.h || 220 };
    case 'code': return { w: Math.max(n.w || 160, 28 + Math.max(n.label.length, ...n.lines.map((l) => l.length)) * CW.code), h: 40 + n.lines.length * 18 };
    case 'note': return { w: n.text.length * CW.code + 8, h: 20 };
    default: return {
      w: Math.max(n.w || 150, (n.icon ? 50 : 28) + Math.max(n.label.length * CW.label, (n.sub || '').length * CW.sub)),
      h: n.sub ? 62 : 48,
    };
  }
}

function drawNode(n, { w, h }) {
  const x = -w / 2, y = -h / 2;
  const frame = (cls = 'n-body') =>
    `<rect class="n-shadow" x="${x + 2}" y="${y + 3}" width="${w}" height="${h}" rx="11"/><rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="11"/>`;
  const cap = (t, right) =>
    `<text class="n-cap" x="${x + 12}" y="${y + 20}">${esc(t)}</text>` +
    (right ? `<text class="n-cap" x="${x + w - 12}" y="${y + 20}" text-anchor="end">${esc(right)}</text>` : '');

  switch (n.type) {
    case 'note':
      return `<text class="n-note" text-anchor="middle" y="4">${esc(n.text)}</text>`;
    case 'tokens':
      return frame() + cap(n.label) + layoutTokens(n).chips.map((c, k) =>
        `<g class="chip-g" style="animation-delay:${k * 45}ms"><rect class="chip${c.hot ? ' is-hot' : ''}" x="${x + 12 + c.x}" y="${y + 30 + c.row * 28}" width="${c.w}" height="22" rx="6"/>` +
        `<text class="chip-t" x="${r1(x + 12 + c.x + c.w / 2)}" y="${y + 45 + c.row * 28}" text-anchor="middle">${esc(c.t)}</text></g>`).join('');
    case 'bars': {
      // an item is [label, value 0..1, text?, start 0..1?]; a start offset turns the bars into a timeline
      const tx = x + 96, tw = w - 96 - 56;
      return frame() + cap(n.label) + n.items.map(([l, v, txt, start = 0], k) => {
        const yy = y + 32 + k * 22;
        return `<text class="n-sub" x="${x + 12}" y="${yy + 12}">${esc(l)}</text>` +
          `<rect class="bar-track" x="${tx}" y="${yy + 3}" width="${tw}" height="12" rx="3"/>` +
          `<rect class="bar${k === 0 ? ' is-top' : ''}" style="animation-delay:${k * 70}ms" x="${r1(tx + tw * start)}" y="${yy + 3}" width="${r1(Math.max(2, tw * Math.min(v, 1 - start)))}" height="12" rx="3"/>` +
          `<text class="n-sub" x="${x + w - 12}" y="${yy + 12}" text-anchor="end">${esc(txt ?? Math.round(v * 100) + '%')}</text>`;
      }).join('');
    }
    case 'meter': {
      const total = n.segs.reduce((a, s) => a + s[1], 0), over = total > 1, scale = 1 / Math.max(1, total), tw = w - 24;
      let out = frame() + cap(n.label, `${Math.round(total * 100)}% of ${n.cap}`);
      let cx = x + 12, lx = x + 12;
      for (const [l, f, tone] of n.segs) {
        const sw = tw * f * scale;
        out += `<rect class="seg" style="fill:var(--t-${tone})" x="${r1(cx)}" y="${y + 32}" width="${r1(sw)}" height="20"/>`;
        out += `<rect class="seg" style="fill:var(--t-${tone})" x="${r1(lx)}" y="${y + 62}" width="9" height="9" rx="2"/><text class="n-sub" x="${r1(lx + 13)}" y="${y + 70}">${esc(l)}</text>`;
        cx += sw;
        lx += 13 + l.length * CW.sub + 14;
      }
      out += `<rect class="bar-frame${over ? ' is-over' : ''}" x="${x + 12}" y="${y + 32}" width="${tw}" height="20" rx="4"/>`;
      if (over) out += `<text class="n-over" x="${x + w - 18}" y="${y + 46}" text-anchor="end">OVERFLOW</text>`;
      return out;
    }
    case 'scatter': {
      const px = x + 16, py = y + 34, pw = w - 32, ph = h - 50;
      return frame() + cap(n.label) + n.points.map(([u, v, l, f]) => {
        const cx = r1(px + u * pw), cy = r1(py + v * ph);
        return `<circle class="pt${f ? ' is-' + f : ''}" cx="${cx}" cy="${cy}" r="${f === 'q' ? 7 : 5}"/>` +
          `<text class="n-sub${f ? ' pt-' + f : ''}" x="${r1(cx + 10)}" y="${r1(cy + 4)}">${esc(l)}</text>`;
      }).join('');
    }
    case 'code':
      return frame('n-body n-code') + cap(n.label) +
        n.lines.map((l, k) => `<text class="code-t" x="${x + 14}" y="${y + 44 + k * 18}">${esc(l)}</text>`).join('');
    default: {
      const tx = x + (n.icon ? 42 : 14);
      return (n.state === 'hot' ? `<rect class="n-ring" x="${x}" y="${y}" width="${w}" height="${h}" rx="11"/>` : '') + frame() +
        (n.icon ? `<g class="n-icon" transform="translate(${x + 13} -10) scale(.85)">${ICONS[n.icon]}</g>` : '') +
        `<text class="n-label" x="${tx}" y="${n.sub ? -3 : 5}">${esc(n.label)}</text>` +
        (n.sub ? `<text class="n-sub" x="${tx}" y="15">${esc(n.sub)}</text>` : '') +
        (BADGE[n.state] ? `<g transform="translate(${x + w - 4} ${y + 4})"><circle class="badge" r="9"/><path class="badge-mark" d="${BADGE[n.state]}"/></g>` : '');
    }
  }
}

// where the line from a box's centre towards p leaves the box
function edge(c, s, p, pad = 5) {
  const dx = p.x - c.x, dy = p.y - c.y;
  const t = Math.min((s.w / 2 + pad) / Math.abs(dx || 1e-6), (s.h / 2 + pad) / Math.abs(dy || 1e-6));
  return t >= 1 ? c : { x: c.x + dx * t, y: c.y + dy * t };
}
function ctrlOf(a, b, bend) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  return { x: (a.x + b.x) / 2 - (dy / len) * bend, y: (a.y + b.y) / 2 + (dx / len) * bend };
}
function bez(p0, c, p2, t) {
  const u = 1 - t;
  return { x: u * u * p0.x + 2 * u * t * c.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * c.y + t * t * p2.y };
}
const ease = (k) => 1 - (1 - k) ** 3;

let uid = 0;
export function createStage(svg) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const marker = `arr${++uid}`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `<defs><marker id="${marker}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="arrow-head" d="M0 1L9 5L0 9z"/></marker></defs><g></g><g></g><g></g>`;
  const [linksG, pktsG, nodesG] = svg.querySelectorAll(':scope > g');

  const nodeEls = new Map(), linkEls = new Map();
  let size = {}, from = {}, to = {}, pos = {}, links = [], flows = [], packets = [];
  let t0 = 0, last = 0, raf = 0, speed = 1;
  const glide = () => DUR / (speed || 1); // boxes glide slower at 0.5× and faster at 2×

  // The camera: the viewBox frames the scene's content at the canvas's own aspect ratio, so the diagram
  // fills the space it is given instead of floating in empty canvas. It never zooms past 1.6× or out past
  // the content, and glides between steps with the nodes.
  let cam = { x: 0, y: 0, w: W, h: H }, camFrom = cam, camTo = cam;
  function frameScene() {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const grow = (x, y, hw = 0, hh = 0) => { x0 = Math.min(x0, x - hw); x1 = Math.max(x1, x + hw); y0 = Math.min(y0, y - hh); y1 = Math.max(y1, y + hh); };
    for (const id in to) grow(to[id].x, to[id].y, size[id].w / 2 + 3, size[id].h / 2 + 3);
    for (const l of links) if (l.bend && to[l.a] && to[l.b]) {
      const A = to[l.a], B = to[l.b], c = ctrlOf(A, B, l.bend);
      grow((A.x + B.x) / 4 + c.x / 2, (A.y + B.y) / 4 + c.y / 2 + 8); // the curve's furthest point, plus its label
    }
    if (x0 === Infinity) return { x: 0, y: 0, w: W, h: H };
    const pad = 34, cw = svg.clientWidth || W, ch = svg.clientHeight || H, ar = cw / ch;
    let w = Math.max(x1 - x0 + pad * 2, W / 1.6), h = Math.max(y1 - y0 + pad * 2, H / 1.6);
    if (w / h < ar) w = h * ar; else h = w / ar;
    return { x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h };
  }
  const setCam = (c) => { cam = c; svg.setAttribute('viewBox', `${r1(c.x)} ${r1(c.y)} ${r1(c.w)} ${r1(c.h)}`); };
  const resize = new ResizeObserver(() => { if (Object.keys(to).length) { camTo = camFrom = frameScene(); setCam(camTo); } });
  resize.observe(svg);

  function layout(now) {
    const k = reduce ? 1 : ease(Math.min(1, (now - t0) / glide()));
    setCam({ x: camFrom.x + (camTo.x - camFrom.x) * k, y: camFrom.y + (camTo.y - camFrom.y) * k, w: camFrom.w + (camTo.w - camFrom.w) * k, h: camFrom.h + (camTo.h - camFrom.h) * k });
    for (const [id, g] of nodeEls) {
      const a = from[id], b = to[id];
      pos[id] = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
      g.setAttribute('transform', `translate(${r1(pos[id].x)} ${r1(pos[id].y)})`);
    }
    for (const l of links) {
      const A = pos[l.a], B = pos[l.b], c = l.bend ? ctrlOf(A, B, l.bend) : null;
      const s = edge(A, size[l.a], c || B), e = edge(B, size[l.b], c || A);
      const { path, text } = linkEls.get(l.key);
      path.setAttribute('d', c ? `M${r1(s.x)} ${r1(s.y)}Q${r1(c.x)} ${r1(c.y)} ${r1(e.x)} ${r1(e.y)}` : `M${r1(s.x)} ${r1(s.y)}L${r1(e.x)} ${r1(e.y)}`);
      if (text) {
        const m = c ? bez(s, c, e, 0.5) : { x: (s.x + e.x) / 2, y: (s.y + e.y) / 2 };
        text.setAttribute('x', r1(m.x));
        text.setAttribute('y', r1(m.y - 6));
      }
    }
  }

  function segment(u, v) {
    const A = pos[u], B = pos[v];
    const l = links.find((x) => x.a === u && x.b === v) || links.find((x) => x.a === v && x.b === u);
    const c = l?.bend ? ctrlOf(pos[l.a], pos[l.b], l.bend) : null;
    const len = c ? Math.hypot(c.x - A.x, c.y - A.y) + Math.hypot(B.x - c.x, B.y - c.y) : Math.hypot(B.x - A.x, B.y - A.y);
    return { at: (t) => (c ? bez(A, c, B, t) : { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t }), len: Math.max(len, 1) };
  }

  // a node gives a small bump when a packet arrives
  function hit(id) {
    nodeEls.get(id)?.firstChild?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 320 / (speed || 1), easing: 'ease-out' });
  }

  function stepPackets(dt) {
    for (const f of flows) {
      f.acc += dt * (f.rate ?? 0.7);
      if (f.acc >= 1) {
        f.acc -= 1;
        const el = document.createElementNS(NS, 'circle');
        el.setAttribute('class', `pkt k-${f.kind || 'req'}`);
        el.setAttribute('r', '5.5');
        pktsG.append(el);
        packets.push({ f, i: 0, t: 0, el });
      }
    }
    packets = packets.filter((p) => {
      let seg = segment(p.f.path[p.i], p.f.path[p.i + 1]);
      p.t += (dt * SPEED) / seg.len;
      while (p.t >= 1) {
        p.t -= 1;
        hit(p.f.path[++p.i]);
        if (p.i >= p.f.path.length - 1) { p.el.remove(); return false; }
        seg = segment(p.f.path[p.i], p.f.path[p.i + 1]);
      }
      const q = seg.at(p.t);
      p.el.setAttribute('cx', r1(q.x));
      p.el.setAttribute('cy', r1(q.y));
      return true;
    });
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0) * speed;
    last = now;
    if (now - t0 <= glide() + 40) layout(now);
    stepPackets(dt);
    raf = requestAnimationFrame(tick);
  }

  function render(scene) {
    const now = performance.now();
    from = { ...pos };
    to = {};
    size = {};
    let fresh = 0;
    for (const [id, n] of Object.entries(scene.nodes)) {
      to[id] = { x: n.x, y: n.y };
      size[id] = nodeSize(n);
      if (!from[id]) from[id] = to[id];
      const html = `<g class="n-inner">${drawNode(n, size[id])}</g>`;
      const cls = `node tone-${n.tone || (n.type ? 'plain' : 'sand')}${n.state ? ' is-' + n.state : ''}`;
      let g = nodeEls.get(id);
      if (!g) {
        g = document.createElementNS(NS, 'g');
        g.setAttribute('class', cls + ' is-fresh');
        g.style.setProperty('--d', `${fresh++ * 70}ms`); // new nodes arrive one after another
        g.setAttribute('transform', `translate(${n.x} ${n.y})`);
        g.innerHTML = html;
        nodesG.append(g);
        nodeEls.set(id, g);
      } else {
        const changed = g.dataset.html !== html;
        g.setAttribute('class', cls + (changed ? ' is-changed' : ''));
        if (changed) g.innerHTML = html;
      }
      g.dataset.html = html;
    }
    for (const [id, g] of nodeEls) if (!to[id]) { g.remove(); nodeEls.delete(id); delete pos[id]; delete from[id]; }

    links = (scene.links || []).map(([a, b, o = {}]) => ({ a, b, ...o, key: `${a}>${b}` }));
    const keep = new Set(links.map((l) => l.key));
    for (const [key, el] of linkEls) if (!keep.has(key)) { el.g.remove(); linkEls.delete(key); }
    for (const l of links) {
      let el = linkEls.get(l.key);
      if (!el) {
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'link-in');
        g.innerHTML = `<path marker-end="url(#${marker})"/><text class="link-label" text-anchor="middle"></text>`;
        linksG.append(g);
        el = { g, path: g.firstChild, text: g.lastChild };
        linkEls.set(l.key, el);
      }
      el.path.setAttribute('class', `link${l.dashed ? ' is-dashed' : ''}`);
      el.text.textContent = l.label || '';
    }

    for (const p of packets) p.el.remove();
    packets = [];
    flows = reduce ? [] : (scene.flows || []).map((f, k) => ({ ...f, acc: 1 - k * 0.3 }));
    camFrom = cam;
    camTo = frameScene();
    t0 = now;
    layout(reduce ? now + DUR : now);
  }

  // drop everything on the canvas so the next render plays the scene from the start
  function reset() {
    for (const p of packets) p.el.remove();
    packets = [];
    for (const g of [linksG, nodesG]) g.replaceChildren();
    nodeEls.clear();
    linkEls.clear();
    pos = {};
  }

  // 0 pauses packets and CSS animations; 0.5 / 1 / 2 change the packet speed
  function setSpeed(s) {
    speed = s;
    svg.classList.toggle('is-paused', s === 0);
    svg.style.setProperty('--speed', String(s || 1)); // CSS animations in the diagram divide their durations by this
  }

  if (!reduce) raf = requestAnimationFrame(tick);
  return { render, reset, setSpeed, destroy: () => { cancelAnimationFrame(raf); resize.disconnect(); } };
}
