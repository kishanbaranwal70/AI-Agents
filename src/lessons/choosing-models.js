import { box, llm, note, meter } from './nodes.js';

const tier = (x, y, label, sub, tone, o) => box(x, y, label, sub, tone, 'model', o);

export default {
  id: 'choosing-models',
  title: 'Choosing a Model',
  summary: 'Quality, cost and speed: picking the right model for each job — and switching when you need to.',
  minutes: 8,
  level: 'beginner',
  metrics: ['Cost / 1k tasks', 'Models used', 'Thinking'],
  goals: [
    { text: 'The trade-off between model sizes', step: 0 },
    { text: 'Measuring on the axes that matter', step: 1 },
    { text: 'Routing requests by difficulty', step: 2 },
    { text: 'When reasoning models pay off', step: 4 },
  ],
  steps: [
    {
      short: 'No single best',
      chapter: 'setup',
      title: 'There is no single best model',
      body: [
        `Providers offer families of models: small ones that are fast and cheap, mid-size workhorses, and large frontier models that are the most capable — and the slowest and most expensive.`,
        `Many also offer a reasoning mode, where the model thinks longer before answering.`,
      ],
      callout: { kind: 'insight', text: `Choosing a model is a trade between quality, speed and cost — and you make it per task, not once per app.` },
      metrics: { 'Cost / 1k tasks': '—', 'Models used': '—', Thinking: 'off' },
      scene: {
        nodes: {
          small: tier(150, 270, 'Small model', 'fast · cheap', 'green'),
          mid: tier(450, 270, 'Mid model', 'balanced', 'violet'),
          large: tier(750, 270, 'Large model', 'smartest · slowest', 'rust'),
          n: note(450, 420, 'most providers offer a range like this'),
        },
        links: [['small', 'mid'], ['mid', 'large']],
        flows: [{ path: ['small', 'mid', 'large'], kind: 'req', rate: 0.4 }],
      },
    },
    {
      short: 'Compare',
      chapter: 'technique',
      title: 'Compare on the axes that matter',
      body: [
        `For each candidate, measure three things on <em>your</em> tasks: quality (does it get them right?), cost per task (tokens × price) and latency (time to first token and total time).`,
        `The differences are large. At launch (August 2025), OpenAI's GPT-5 cost 25× more per token than GPT-5 nano. For a task with 2,000 input and 500 output tokens, that is $7.50 versus $0.30 per thousand tasks.`,
      ],
      callout: { kind: 'tip', text: `Public benchmarks are a starting point. Your own test set — see "Evaluating Agents" — is what decides.` },
      metrics: { 'Cost / 1k tasks': '$0.30–$7.50', 'Models used': '1 of 3' },
      scene: {
        nodes: {
          q: { type: 'bars', x: 170, y: 260, w: 250, label: 'Input $ per 1M tokens', items: [['nano', 0.04, '$0.05'], ['mini', 0.2, '$0.25'], ['GPT-5', 1, '$1.25']] },
          c: { type: 'bars', x: 450, y: 260, w: 250, label: 'Output $ per 1M tokens', items: [['nano', 0.04, '$0.40'], ['mini', 0.2, '$2'], ['GPT-5', 1, '$10']] },
          l: { type: 'bars', x: 730, y: 260, w: 250, label: 'Per 1k tasks (2k in/500 out)', items: [['nano', 0.04, '$0.30'], ['mini', 0.2, '$1.50'], ['GPT-5', 1, '$7.50']] },
          n: note(450, 420, 'OpenAI GPT-5 family, launch prices (Aug 2025) — prices change'),
        },
        links: [],
      },
      predict: {
        q: 'A classifier sorts 2 million support emails a month into 5 categories. Which model tier is the likely fit?',
        options: ['A small, fast model — if it passes your tests', 'The largest model available', 'A reasoning model with long thinking', 'It makes no difference'],
        why: 'Simple, high-volume tasks rarely need frontier intelligence. A small model can be over 20× cheaper per token, and usually faster; an eval confirms it is good enough.',
      },
    },
    {
      short: 'Routing',
      chapter: 'technique',
      title: 'Route by difficulty',
      body: [
        `A <span class="term">router</span> — simple rules or a cheap classifier — sends easy requests to a small model and hard ones to a large model.`,
        `Another pattern is escalation: try the small model first, and retry with a larger one when the answer fails validation or the model says it is unsure.`,
      ],
      changes: ['+ Router', '~ 80% of traffic → small model', '~ $7.50 → $1.74 per 1k tasks'],
      metrics: { 'Cost / 1k tasks': '$1.74', 'Models used': 'nano + GPT-5' },
      scene: {
        nodes: {
          req: box(120, 270, 'Request', undefined, 'sand', 'user'),
          router: box(360, 270, 'Router', 'classifies difficulty', 'orange', 'cpu'),
          small: tier(690, 130, 'Small model', '80% of traffic', 'green'),
          large: tier(690, 410, 'Large model', 'the hard 20%', 'rust'),
        },
        links: [['req', 'router'], ['router', 'small'], ['router', 'large']],
        flows: [{ path: ['req', 'router', 'small'], kind: 'req', rate: 0.8 }, { path: ['req', 'router', 'large'], kind: 'req', rate: 0.25 }],
      },
    },
    {
      short: 'Other factors',
      chapter: 'technique',
      title: 'What else to check',
      body: [
        `Beyond quality, cost and speed: is the <b>context window</b> big enough for your documents? Is <b>tool calling</b> reliable? Does it accept <b>images, audio or PDFs</b>? Does it have a <b>reasoning</b> mode?`,
        `Practical limits matter too: rate limits, where the data is processed, and how long the model will stay available.`,
      ],
      callout: { kind: 'warn', text: `Models change fast. Keep the model name in config, not scattered through code, and re-run your evals whenever you switch.` },
      scene: {
        nodes: {
          ctx: box(250, 140, 'Context size', 'fits your docs?', 'blue', 'doc'),
          tools: box(650, 140, 'Tool use', 'reliable calls?', 'orange', 'tool'),
          modal: box(250, 400, 'Modalities', 'images, audio, PDFs', 'violet', 'app'),
          reason: box(650, 400, 'Reasoning', 'thinks before answering', 'violet', 'model'),
          n: note(450, 270, 'check what your task needs'),
        },
        links: [],
      },
    },
    {
      short: 'Reasoning',
      chapter: 'tradeoff',
      title: 'Reasoning models',
      body: [
        `Reasoning (or "extended thinking") models spend extra tokens working through a problem before they answer. Gains are big on maths, code and planning, and small on simple tasks.`,
        `Thinking tokens are billed as output tokens. Providers let you limit them: Anthropic with a thinking budget in tokens, OpenAI with a reasoning-effort setting.`,
      ],
      callout: { kind: 'tradeoff', text: `You pay for thinking tokens and wait for them. Spend them where mistakes are expensive.` },
      changes: ['+ Thinking budget: 16k tokens', '~ Up to +$160 per 1k tasks at $10 per 1M output'],
      metrics: { 'Cost / 1k tasks': 'up to $167.50', 'Models used': 'GPT-5', Thinking: '16k budget' },
      scene: {
        nodes: {
          llm: llm(160, 270, 'reasoning mode', { label: 'Model' }),
          think: meter(510, 140, 'Thinking budget', '16k', [['Thinking', 0.6, 'violet'], ['Answer', 0.08, 'green']], 440),
          ans: box(510, 410, 'Answer', 'fewer mistakes on hard tasks', 'green', 'doc'),
        },
        links: [['llm', 'think'], ['think', 'ans']],
        flows: [{ path: ['llm', 'think', 'ans'], kind: 'data', rate: 0.5 }],
      },
      predict: {
        q: 'Your app uses the large model everywhere and costs are too high. What is the best first step?',
        options: [
          'Measure which tasks a smaller model handles just as well, then route those',
          'Switch everything to the smallest model at once',
          'Lower the temperature',
          'Shorten every answer to one sentence',
        ],
        why: 'Measure, then move only the tasks that pass your evals on a cheaper model. Switching blindly trades cost for silent quality loss.',
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `Bigger isn't always better: compare quality, cost and latency on your own tasks.`,
        `Route easy work to small models and escalate hard cases. Reserve reasoning for problems where it pays.`,
        `Keep model choice in config and re-test whenever you change it.`,
      ],
      callout: { kind: 'recap', text: `Start small, measure, and move up only when the evals say you need to.` },
      scene: {
        nodes: {
          small: tier(150, 270, 'Small model', 'start here', 'green'),
          mid: tier(450, 270, 'Mid model', 'if quality lags', 'violet'),
          large: tier(750, 270, 'Large model', 'hard cases only', 'rust'),
          n: note(450, 420, 'start small · measure · move up when needed'),
        },
        links: [['small', 'mid', { label: 'escalate' }], ['mid', 'large', { label: 'escalate' }]],
        flows: [{ path: ['small', 'mid', 'large'], kind: 'req', rate: 0.3 }],
      },
    },
  ],
  sources: [
    { t: "OpenAI: Introducing GPT-5 for developers (launch prices)", u: "https://openai.com/index/introducing-gpt-5-for-developers/" },
    { t: "Claude docs: Pricing", u: "https://platform.claude.com/docs/en/about-claude/pricing" },
    { t: "Claude docs: Extended thinking", u: "https://platform.claude.com/docs/en/build-with-claude/extended-thinking" },
    { t: "Claude docs: Models overview", u: "https://platform.claude.com/docs/en/models/overview" },
    { t: "OpenAI docs: Models", u: "https://developers.openai.com/api/docs/models" },
    { t: "Gemini API docs: Models", u: "https://aistudio.google.com/docs/models" },
    { t: "OpenAI docs: Reasoning models", u: "https://developers.openai.com/api/docs/guides/reasoning" },
  ],
  quiz: [
    {
      q: 'Which three things do you usually trade off when choosing a model?',
      options: ['Quality, cost and latency', 'Font, colour and size', 'Tokens, weights and layers', 'Temperature, top-p and seed'],
      why: 'Better models usually cost more and respond more slowly. You pick the balance per task.',
    },
    {
      q: 'What is the best evidence for choosing between two models for your app?',
      options: ['Running both on your own test set', 'A public leaderboard alone', 'The larger parameter count', 'The more recent release date'],
      why: 'Only your tasks, graded your way, tell you which model is good enough.',
    },
    {
      q: 'What is model routing?',
      options: ['Sending each request to a model suited to its difficulty', 'Load-balancing across data centres', 'Picking a model at random', 'Training a model on maps'],
      why: 'Routing sends easy requests to cheap models and hard requests to capable ones.',
    },
    {
      q: 'When are reasoning models most worth their cost?',
      options: ['Hard multi-step problems where mistakes are expensive', 'Short greetings', 'Spell checking', 'Simple classification'],
      why: 'Extra thinking pays off when the problem has many steps to get right.',
    },
  ],
};
