// Small builders for scene nodes so lesson files stay readable. `o` overrides any field (label, state…).
export const box = (x, y, label, sub, tone = 'sand', icon, o = {}) => ({ x, y, label, sub, tone, icon, ...o });
export const user = (x, y, sub, o) => box(x, y, 'User', sub, 'sand', 'user', o);
export const llm = (x, y, sub, o) => box(x, y, 'LLM', sub, 'violet', 'model', o);
export const app = (x, y, sub, o) => box(x, y, 'Your app', sub, 'blue', 'app', o);
export const agent = (x, y, sub, o) => box(x, y, 'Agent', sub, 'rust', 'bot', o);
export const tool = (x, y, label, sub, o) => box(x, y, label, sub, 'orange', 'tool', o);
export const store = (x, y, label, sub, o) => box(x, y, label, sub, 'green', 'db', o);
export const note = (x, y, text) => ({ type: 'note', x, y, text });
export const code = (x, y, label, lines, o) => ({ type: 'code', x, y, label, lines, ...o });
export const meter = (x, y, label, cap, segs, w) => ({ type: 'meter', x, y, label, cap, segs, w });
