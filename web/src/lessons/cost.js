import { box, llm, note, meter } from './nodes.js';

export default {
  id: 'cost',
  title: 'Cost & Latency',
  summary: 'Where the money and the seconds go in an agent — and the levers that win them back.',
  minutes: 9,
  level: 'advanced',
  metrics: ['Cost / task', 'Input tokens', 'Cached'],
  goals: [
    { text: 'Where agent costs come from', step: 0 },
    { text: 'Prompt caching', step: 1 },
    { text: 'Smaller models and faster responses', step: 2 },
    { text: 'Balancing quality, cost and latency', step: 4 },
  ],
  steps: [
    {
      short: 'Where it goes',
      chapter: 'setup',
      title: 'Where the money goes',
      body: [
        `Take a 20-step agent run: an 8,000-token prefix (system prompt and tool definitions), and each step adds 300 tokens of model output and 2,000 of tool output. Every step resends everything so far, so the run reads 597,000 input tokens but writes only 6,000.`,
        `At GPT-5's launch prices ($1.25 per million input, $10 per million output), output is 8× pricier per token — yet input is 93% of the $0.81 bill.`,
      ],
      metrics: { 'Cost / task': '$0.81', 'Input tokens': '597k', Cached: '0' },
      scene: {
        nodes: {
          bars: { type: 'bars', x: 450, y: 240, w: 520, label: 'Cost of one 20-step agent run', items: [['input', 0.926, '$0.75'], ['output', 0.074, '$0.06']] },
          n: note(450, 410, 'GPT-5 launch prices (Aug 2025) · context resent every step'),
        },
        links: [],
      },
    },
    {
      short: 'Caching',
      chapter: 'technique',
      title: 'Prompt caching',
      body: [
        `The system prompt, tool definitions and earlier turns are identical from one call to the next. With <span class="term">prompt caching</span>, the provider reuses that prefix: GPT-5 charged $0.125 per million cached input tokens, a tenth of the normal price, and Anthropic charges 0.1× for cache reads on most models (plus a premium to write the cache).`,
        `In our run, 545,300 of the 597,000 input tokens are cache hits. The cost drops from $0.81 to $0.19, and cached prompts are processed faster too.`,
      ],
      callout: { kind: 'tip', text: `Put stable content first and changing content last, so the cached prefix stays as long as possible.` },
      changes: ['+ Prompt caching on the stable prefix', '~ Run cost $0.81 → $0.19'],
      metrics: { 'Cost / task': '$0.19', Cached: '545k (91%)' },
      scene: {
        nodes: {
          win: meter(450, 140, 'Prompt for step 20', '200k', [['Cached prefix', 0.247, 'green'], ['New this step', 0.0115, 'orange']], 560),
          bars: { type: 'bars', x: 450, y: 390, w: 440, label: 'Cost of the whole run', items: [['no cache', 1, '$0.81'], ['cached', 0.24, '$0.19']] },
        },
        links: [['win', 'bars']],
      },
      predict: {
        q: 'You add the current timestamp at the top of the system prompt. What happens to caching?',
        options: ['It breaks: the prefix changes on every call', 'Nothing changes', 'Caching gets faster', 'Only output tokens are affected'],
        why: 'Caches match an exact prefix, so one changed token at the start makes everything after it a cache miss. Put anything that changes — dates, user names — at the end.',
      },
    },
    {
      short: 'Small models',
      chapter: 'technique',
      title: 'Small models where possible',
      body: [
        `Send easy sub-steps to small models. Here GPT-5 nano ($0.05 per million input) shrinks each 2,000-token tool output to a 400-token summary — half a cent for the whole run.`,
        `The large model now reads 293,000 input tokens instead of 597,000, and the run costs $0.13. Keep the large model for planning and hard reasoning, and check with your evals that the summaries keep what it needs.`,
      ],
      changes: ['+ GPT-5 nano summarises tool output', '~ Input 597k → 293k tokens'],
      metrics: { 'Cost / task': '$0.13', 'Input tokens': '293k', Cached: '272k (93%)' },
      scene: {
        nodes: {
          big: llm(160, 270, 'plans and reasons', { label: 'Large model', tone: 'rust' }),
          s1: box(500, 130, 'Small model', 'classify & extract', 'green', 'model'),
          s2: box(500, 410, 'Small model', 'summarise tool output', 'green', 'model'),
        },
        links: [['big', 's1'], ['big', 's2']],
        flows: [{ path: ['big', 's1', 'big'], kind: 'req', rate: 0.4 }, { path: ['big', 's2', 'big'], kind: 'req', rate: 0.4 }],
      },
    },
    {
      short: 'Latency',
      chapter: 'technique',
      title: 'Cut the waiting',
      body: [
        `Run independent tool calls in parallel. Stream the response so people see progress immediately. Ask for concise output, and cap the number of iterations.`,
        `How fast it <em>feels</em> matters as much as how fast it is.`,
      ],
      changes: ['+ Parallel tool calls', '+ Streaming', '~ Shorter answers'],
      scene: {
        nodes: {
          par: box(160, 270, 'Parallel tools', '3 calls at once', 'orange', 'tool'),
          stream: box(450, 270, 'Streaming', 'show tokens early', 'blue', 'app'),
          short: box(740, 270, 'Shorter output', 'ask for concise', 'violet', 'doc'),
        },
        links: [['par', 'stream'], ['stream', 'short']],
        flows: [{ path: ['par', 'stream', 'short'], kind: 'res', rate: 0.5 }],
      },
      predict: {
        q: 'Users say the agent "feels slow", although the total time is fine. What is the cheapest fix?',
        options: ['Stream progress and partial results as they happen', 'Use a bigger model', 'Add more tools', 'Raise the maximum output length'],
        why: 'Waiting in silence feels long. Showing steps and streaming text improves perceived speed at no extra cost.',
      },
    },
    {
      short: 'Triangle',
      chapter: 'tradeoff',
      title: 'Quality, cost, latency',
      body: [
        `Every lever trades something. Bigger models usually raise quality and cost; reasoning usually raises quality and latency; small models cut both but can lower quality.`,
        `Measure all three with your evals before and after each change.`,
      ],
      callout: { kind: 'tradeoff', text: `Optimise for what users feel. A support chat needs speed; an overnight research report needs quality.` },
      scene: {
        nodes: {
          q: box(450, 100, 'Quality', undefined, 'violet', 'model'),
          c: box(200, 420, 'Cost', undefined, 'green', 'db'),
          l: box(700, 420, 'Latency', undefined, 'blue', 'cpu'),
          n: note(450, 300, 'pick your balance per task'),
        },
        links: [['q', 'c'], ['c', 'l'], ['l', 'q']],
        flows: [{ path: ['q', 'c', 'l', 'q'], kind: 'data', rate: 0.35 }],
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `Input tokens usually dominate agent costs, so cache stable prefixes and keep the context lean.`,
        `Route easy steps to small models. Parallelise, stream and keep outputs short.`,
        `Measure quality, cost and latency together, every time you change something.`,
      ],
      callout: { kind: 'recap', text: `Same task, about a sixth of the cost — as long as your evals confirm the quality holds.` },
      scene: {
        nodes: {
          bars: { type: 'bars', x: 450, y: 250, w: 520, label: 'Same 20-step run, after each change', items: [['before', 1, '$0.81'], ['caching', 0.24, '$0.19'], ['summaries', 0.16, '$0.13']] },
          n: note(450, 420, 'GPT-5 launch prices (Aug 2025) · 84% cheaper overall'),
        },
        links: [],
      },
    },
  ],
  sources: [
    { t: "OpenAI: Introducing GPT-5 for developers (launch prices)", u: "https://openai.com/index/introducing-gpt-5-for-developers/" },
    { t: "OpenAI docs: Prompt caching", u: "https://developers.openai.com/api/docs/guides/prompt-caching" },
    { t: "Claude docs: Prompt caching", u: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching" },
    { t: "Claude docs: Pricing", u: "https://platform.claude.com/docs/en/about-claude/pricing" },
    { t: "Gemini API docs: Context caching", u: "https://aistudio.google.com/docs/caching" },
  ],
  quiz: [
    {
      q: 'In an agent loop, what usually dominates cost?',
      options: ['Input tokens resent on every iteration', 'Output tokens', 'Tool execution time', 'Network bandwidth'],
      why: 'The same prompt and history are sent again on every step, so input tokens pile up far faster than output.',
    },
    {
      q: 'How do you keep prompt caching effective?',
      options: ['Stable content first, changing content last', 'Put timestamps first', 'Shuffle the prompt each call', 'Turn off tools'],
      why: 'Caching works on an exact prefix match.',
    },
    {
      q: 'Which step is a good fit for a small model?',
      options: ['Summarising a long tool output', 'Planning a complex migration', 'A final legal review', 'Nothing — always use the largest'],
      why: 'Summarising is easy and frequent, so savings add up.',
    },
    {
      q: 'What is the best way to improve perceived latency?',
      options: ['Stream progress and partial results', 'Hide all output until done', 'Use a bigger model', 'Add retries'],
      why: 'Visible progress makes the same wait feel much shorter.',
    },
  ],
};
