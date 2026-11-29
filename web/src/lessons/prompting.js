import { box, user, llm, code } from './nodes.js';

export default {
  id: 'prompting',
  title: 'Prompting & System Prompts',
  summary: 'How to brief a model so it does what you meant, not just what you said.',
  minutes: 9,
  level: 'beginner',
  metrics: ['Prompt parts', 'Answer quality', 'Tokens'],
  goals: [
    { text: 'Why vague prompts get generic answers', step: 0 },
    { text: 'System prompts vs user messages', step: 1 },
    { text: 'The parts of a good brief, and examples', step: 2 },
    { text: 'Letting the model think before it answers', step: 4 },
  ],
  steps: [
    {
      short: 'Vague in',
      chapter: 'problem',
      title: 'Vague in, vague out',
      body: [
        `The model only knows what is in its context. "Summarise this" leaves out who the summary is for, how long it should be and what matters most.`,
        `So the model fills the gaps with the most typical answer: generic, medium length, polite.`,
      ],
      callout: { kind: 'insight', text: `Prompting is writing a brief for a very capable colleague who has zero context about you, your users or your goals.` },
      metrics: { 'Prompt parts': 1, 'Answer quality': 'generic', Tokens: '40' },
      scene: {
        nodes: {
          user: user(140, 270, '"Summarise this"', { label: 'You' }),
          llm: llm(460, 270, 'has to guess'),
          reply: box(770, 270, 'Reply', 'generic, 400 words', 'sand', 'doc', { state: 'bad' }),
        },
        links: [['user', 'llm'], ['llm', 'reply']],
        flows: [{ path: ['user', 'llm', 'reply'], kind: 'req', rate: 0.5 }],
      },
    },
    {
      short: 'System prompt',
      chapter: 'technique',
      title: 'The system prompt',
      body: [
        `Most APIs separate the <span class="term">system prompt</span> from the conversation. The system prompt sets the role, rules and tone for every turn; user messages are the individual requests.`,
        `Your app writes the system prompt once. The user never sees it, but the model reads it before every reply.`,
      ],
      callout: { kind: 'tip', text: `Keep stable instructions in the system prompt. They apply everywhere, and an unchanging prefix is cheap to cache.` },
      changes: ['+ System prompt with role and rules'],
      metrics: { 'Prompt parts': 2, 'Answer quality': 'on-brand' },
      scene: {
        nodes: {
          sys: code(250, 150, 'System prompt', ['You are a support assistant', 'for Acme. Be concise.', 'Never promise refunds.']),
          usr: code(250, 400, 'User message', ['"My order is late"']),
          llm: llm(640, 270, 'follows both'),
        },
        links: [['sys', 'llm'], ['usr', 'llm']],
        flows: [{ path: ['sys', 'llm'], kind: 'data', rate: 0.4 }, { path: ['usr', 'llm'], kind: 'req', rate: 0.4 }],
      },
    },
    {
      short: 'Anatomy',
      chapter: 'technique',
      title: 'Anatomy of a good brief',
      body: [
        `Strong prompts usually cover four things: the <b>role</b> (who the model is), the <b>context</b> (facts it needs), the <b>task</b> (what to do, and why) and the <b>format</b> (what the answer should look like).`,
        `Separate the parts clearly. Tags such as <code>&lt;context&gt;…&lt;/context&gt;</code> help the model tell your instructions from the material it is working on.`,
      ],
      callout: { kind: 'tip', text: `Explain <em>why</em>. "Keep it under 50 words because it is shown in a phone notification" works better than "be brief".` },
      changes: ['+ Role', '+ Context', '+ Task', '+ Format'],
      metrics: { 'Prompt parts': 4, 'Answer quality': 'focused', Tokens: '350' },
      scene: {
        nodes: {
          role: box(150, 100, 'Role', 'who the model is', 'violet', 'user'),
          ctx: box(150, 220, 'Context', 'facts it needs', 'green', 'db'),
          task: box(150, 340, 'Task', 'what to do, and why', 'orange', 'tool'),
          fmt: box(150, 460, 'Format', 'shape of the answer', 'blue', 'doc'),
          llm: llm(620, 280, 'a clear brief'),
        },
        links: [['role', 'llm'], ['ctx', 'llm'], ['task', 'llm'], ['fmt', 'llm']],
        flows: ['role', 'ctx', 'task', 'fmt'].map((p) => ({ path: [p, 'llm'], kind: 'data', rate: 0.35 })),
      },
      predict: {
        q: 'You want every reply in a consistent style and length. What helps most?',
        options: ['Show 2–3 examples of ideal replies', 'Write "BE CONSISTENT" in capitals', 'Raise the temperature', 'Make the prompt as short as possible'],
        why: 'Examples (few-shot prompting) show tone, length and format far more precisely than adjectives can.',
      },
    },
    {
      short: 'Examples',
      chapter: 'technique',
      title: `Show, don't tell: examples`,
      body: [
        `<span class="term">Few-shot prompting</span> means including a few example inputs with ideal outputs. The model picks up the pattern — tone, length, structure — and follows it.`,
        `Two or three good examples often beat a page of style rules.`,
      ],
      callout: { kind: 'warn', text: `The model copies examples closely, including their mistakes and their length. Make them varied and make them good.` },
      changes: ['+ 2 example question–answer pairs'],
      metrics: { 'Prompt parts': 5, 'Answer quality': 'consistent', Tokens: '600' },
      scene: {
        nodes: {
          ex1: code(200, 140, 'Example 1', ['Q: Where is my parcel?', 'A: It ships Tuesday;', '   tracking is in your email.']),
          ex2: code(200, 390, 'Example 2', ['Q: Can I change the size?', 'A: Yes, until it ships.']),
          llm: llm(540, 265, 'copies the pattern'),
          out: box(780, 265, 'Reply', 'same style', 'green', 'doc'),
        },
        links: [['ex1', 'llm'], ['ex2', 'llm'], ['llm', 'out']],
        flows: [{ path: ['ex1', 'llm', 'out'], kind: 'data', rate: 0.4 }, { path: ['ex2', 'llm'], kind: 'data', rate: 0.4 }],
      },
    },
    {
      short: 'Think first',
      chapter: 'tradeoff',
      title: 'Let it think before answering',
      body: [
        `For multi-step problems — calculations, policy checks, debugging — ask the model to reason step by step before giving its answer (known as <span class="term">chain-of-thought</span> prompting), or switch on a model's extended-thinking mode.`,
        `Keep the reasoning separate from the final answer so your app can show just the answer.`,
      ],
      callout: { kind: 'tradeoff', text: `Thinking costs tokens and time. Use it for hard problems, not for "what's the capital of France?".` },
      changes: ['+ Reasoning before the answer', '~ Tokens 600 → 1.4k'],
      metrics: { 'Answer quality': 'correct', Tokens: '1.4k' },
      scene: {
        nodes: {
          llm: llm(170, 270, 'reasons, then answers'),
          think: code(490, 140, 'Thinking', ['Order placed 2 May.', 'Policy: returns ≤ 30 days.', 'Today 20 May → eligible.']),
          ans: box(490, 410, 'Answer', '"Yes, you can return it"', 'green', 'doc'),
        },
        links: [['llm', 'think'], ['think', 'ans']],
        flows: [{ path: ['llm', 'think', 'ans'], kind: 'data', rate: 0.45 }],
      },
      predict: {
        q: `Your prompt says "Do NOT mention competitors", and the model still does. What usually works better?`,
        options: [
          'Say what to do instead, and why: "Only discuss our products, because…"',
          'Repeat the rule in capitals three times',
          'Delete the rule',
          'Increase the maximum output length',
        ],
        why: 'Positive, explained instructions give the model a target. Bare prohibitions can even prime the very thing you want to avoid.',
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `The system prompt sets role, rules and tone; user messages carry each request.`,
        `A good brief covers role, context, task and format — and says why. Examples show the style better than adjectives.`,
        `For hard problems, let the model reason first. State what you want rather than only what you don't.`,
      ],
      callout: { kind: 'recap', text: `A good prompt reads like a good brief: who, what, why, and what "done" looks like.` },
      scene: {
        nodes: {
          sys: box(150, 120, 'System prompt', 'role + rules', 'violet', 'doc'),
          ex: box(150, 270, 'Examples', '2–3 ideal replies', 'sand', 'doc'),
          usr: user(150, 420, 'the actual question'),
          llm: llm(470, 270, 'a clear brief'),
          out: box(770, 270, 'Reply', 'on target', 'green', 'doc'),
        },
        links: [['sys', 'llm'], ['ex', 'llm'], ['usr', 'llm'], ['llm', 'out']],
        flows: [{ path: ['usr', 'llm', 'out'], kind: 'req', rate: 0.45 }, { path: ['sys', 'llm'], kind: 'data', rate: 0.3 }],
      },
    },
  ],
  sources: [
    { t: "Claude docs: Prompt engineering overview", u: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview" },
    { t: "OpenAI docs: Prompt engineering", u: "https://developers.openai.com/api/docs/guides/prompt-engineering" },
    { t: "Brown et al. 2020, Language Models are Few-Shot Learners (arXiv 2005.14165)", u: "https://arxiv.org/abs/2005.14165" },
    { t: "Wei et al. 2022, Chain-of-Thought Prompting (arXiv 2201.11903)", u: "https://arxiv.org/abs/2201.11903" },
    { t: "Hugging Face LLM Course", u: "https://huggingface.co/learn/llm-course/chapter1/1" },
  ],
  quiz: [
    {
      q: 'What belongs in a system prompt?',
      options: ['The role, rules and tone for the whole conversation', `The user's latest question`, 'The model weights', 'Random examples from the internet'],
      why: 'The system prompt holds stable instructions that apply to every turn.',
    },
    {
      q: 'Why do few-shot examples work so well?',
      options: ['They show the exact style and format you want', 'They retrain the model', 'They make calls cheaper', 'They switch off hallucinations'],
      why: 'Models are excellent at continuing patterns. Examples are the clearest pattern you can give.',
    },
    {
      q: 'When is asking the model to reason first most worth it?',
      options: ['Multi-step problems such as calculations or policy checks', 'Simple lookups', 'Greetings', 'Translating a single word'],
      why: 'Reasoning helps when the answer depends on several steps. For trivial tasks it only adds cost.',
    },
    {
      q: 'What is the best way to stop an unwanted behaviour?',
      options: ['Describe the behaviour you want, and why', 'Write NEVER in capitals', 'Use a higher temperature', 'Cut the system prompt to one line'],
      why: 'A clear target with a reason generalises better than a list of prohibitions.',
    },
  ],
};
