import { box, user, llm, app, store, note, meter } from './nodes.js';

export default {
  id: 'tokens-context',
  title: 'Tokens & Context Windows',
  summary: 'What the model can see in one call, why it forgets, and what every token costs.',
  minutes: 9,
  level: 'beginner',
  metrics: ['Context used', 'Input tokens', 'Cost / call', 'First token'],
  goals: [
    { text: 'How text becomes tokens', step: 0 },
    { text: 'What the context window is — and why models are stateless', step: 1 },
    { text: 'How tokens drive cost and latency', step: 3 },
    { text: 'What to do when the window fills up', step: 4 },
  ],
  steps: [
    {
      short: 'Tokens',
      chapter: 'setup',
      title: 'Models read tokens, not words',
      body: [
        `Before the model sees anything, a <span class="term">tokenizer</span> splits the text into tokens and turns each one into a number.`,
        `Common words are usually one token, rare words split into pieces, and a token usually includes its leading space. OpenAI's rule of thumb for English: <b>1 token ≈ 4 characters ≈ ¾ of a word</b>.`,
      ],
      callout: { kind: 'tip', text: `Code, non-English text and long numbers often use more tokens per character. Measure with the real tokenizer before you estimate costs.` },
      metrics: { 'Context used': '—', 'Input tokens': 5, 'Cost / call': '—', 'First token': 'fast' },
      scene: {
        nodes: {
          text: box(200, 170, 'Your text', '"Tokenization is weird."', 'sand', 'doc'),
          tk: box(530, 170, 'Tokenizer', 'text → token IDs', 'orange', 'cpu'),
          toks: { type: 'tokens', x: 450, y: 380, w: 420, label: '5 tokens (OpenAI o200k tokenizer)', items: ['Token', ['ization', 'hot'], 'is', 'weird', '.'] },
        },
        links: [['text', 'tk'], ['tk', 'toks']],
        flows: [{ path: ['text', 'tk', 'toks'], kind: 'data', rate: 0.6 }],
      },
    },
    {
      short: 'The window',
      chapter: 'setup',
      title: 'The context window',
      body: [
        `The <span class="term">context window</span> is everything the model can see in a single run: instructions, conversation, documents, the question — and the answer it is writing.`,
        `Depending on the model, that is roughly 100,000 to over 1,000,000 tokens. It sounds huge until you paste in a codebase.`,
      ],
      callout: { kind: 'insight', text: `If it isn't in the context window, the model doesn't know it. There is no other input.` },
      metrics: { 'Context used': '56%', 'Input tokens': '112k' },
      scene: {
        nodes: {
          win: meter(450, 190, 'Context window', '200k', [['System prompt', 0.04, 'violet'], ['Conversation', 0.2, 'sand'], ['Documents', 0.3, 'green'], ['Question', 0.02, 'orange']], 640),
          llm: llm(450, 410, 'sees only this window'),
        },
        links: [['win', 'llm']],
        flows: [{ path: ['win', 'llm'], kind: 'data', rate: 0.6 }],
      },
      predict: {
        q: 'A user has been chatting with your app for an hour. On message 200, what does the app send to the model?',
        options: [
          'The whole conversation so far — or a trimmed version of it',
          'Only message 200; the model remembers the rest',
          'A session ID the model looks up',
          'Nothing extra; the model keeps the connection open',
        ],
        why: 'Models are stateless. Every call is a fresh start, so the app has to resend whatever the model should know.',
      },
    },
    {
      short: 'Stateless',
      chapter: 'technique',
      title: 'Models are stateless',
      body: [
        `The model keeps nothing between calls. Each request is a fresh start.`,
        `So your app stores the conversation and sends all of it again — every message, every time. "Memory" in a chat app is just the app re-sending history.`,
      ],
      callout: { kind: 'tip', text: `Because each call resends the same opening (system prompt, earlier turns), providers offer <b>prompt caching</b>: a repeated prefix is processed once and reused cheaply.` },
      changes: ['+ The app stores the history', '~ Every call resends all 199 earlier messages'],
      scene: {
        nodes: {
          user: user(130, 270, 'message #200'),
          app: app(420, 270, 'rebuilds the prompt'),
          hist: store(420, 450, 'History', '199 earlier messages'),
          llm: llm(740, 270, 'no memory'),
        },
        links: [['user', 'app'], ['app', 'hist'], ['app', 'llm']],
        flows: [
          { path: ['user', 'app'], kind: 'req', rate: 0.4 },
          { path: ['app', 'hist', 'app', 'llm'], kind: 'data', rate: 0.5 },
          { path: ['llm', 'app', 'user'], kind: 'res', rate: 0.4 },
        ],
      },
    },
    {
      short: 'Cost',
      chapter: 'tradeoff',
      title: 'Every token costs money and time',
      body: [
        `You pay for every input token and every output token, on every call. Output tokens cost more each: at GPT-5's launch prices, $10 per million versus $1.25 for input.`,
        `Long inputs also make you wait: the model has to process the whole prompt before it can write its first token.`,
      ],
      callout: { kind: 'tradeoff', text: `A long context is convenient but slow and expensive. Send what the task needs, not everything you have.` },
      metrics: { 'Context used': '91%', 'Input tokens': '181k', 'Cost / call': '$0.23', 'First token': 'slow' },
      scene: {
        nodes: {
          cost: { type: 'bars', x: 250, y: 260, w: 320, label: 'Input cost per call', items: [['msg 10', 0.056, '$0.013'], ['msg 50', 0.255, '$0.058'], ['msg 100', 0.503, '$0.114'], ['msg 200', 1, '$0.226']] },
          ttft: { type: 'bars', x: 650, y: 260, w: 320, label: 'Tokens sent per call', items: [['msg 10', 0.056, '10.1k'], ['msg 50', 0.255, '46.1k'], ['msg 100', 0.503, '91.1k'], ['msg 200', 1, '181.1k']] },
          n: note(450, 430, 'assumes a 2k system prompt, ~900 tokens per turn, $1.25 per 1M input'),
        },
        links: [],
      },
    },
    {
      short: 'Overflow',
      chapter: 'problem',
      title: 'The window fills up',
      body: [
        `Eventually the history no longer fits. The API rejects the request, or a naive app silently cuts the oldest messages — including the user's name and their original goal.`,
        `Even before it is full, very long contexts hurt quality: models often use information in the middle of a long context less reliably than information at the start or end — the "lost in the middle" effect.`,
      ],
      callout: { kind: 'warn', text: `More context isn't free accuracy. Past a point, irrelevant tokens make answers worse.` },
      changes: ['+ Large tool outputs pasted into the chat', '− Request rejected: too many tokens'],
      metrics: { 'Context used': '107%', 'Input tokens': '214k' },
      scene: {
        nodes: {
          win: meter(450, 190, 'Context window', '200k', [['System', 0.04, 'violet'], ['Conversation', 0.78, 'sand'], ['Tool output', 0.25, 'orange']], 640),
          llm: llm(450, 410, 'request rejected', { state: 'bad' }),
        },
        links: [['win', 'llm']],
        flows: [{ path: ['win', 'llm'], kind: 'bad', rate: 0.6 }],
      },
      predict: {
        q: 'The conversation is about to overflow the window. Which approach keeps the important facts?',
        options: [
          'Summarise older turns into a short note; keep recent turns word for word',
          'Drop the oldest messages',
          'Raise the temperature',
          'Switch to a smaller model',
        ],
        why: 'A summary compresses what mattered in old turns into a few hundred tokens, while recent turns stay exact.',
      },
    },
    {
      short: 'Compaction',
      chapter: 'technique',
      title: 'Managing the context',
      body: [
        `<span class="term">Compaction</span>: when the history gets long, a model summarises the older turns. The summary plus the last few turns replace the full transcript.`,
        `Other tools: trim bulky tool outputs, and keep big documents outside the prompt, fetching only the relevant parts. That's RAG, two lessons from now.`,
      ],
      callout: { kind: 'tradeoff', text: `Summaries lose detail. Keep anything that must survive exactly — IDs, decisions, the user's goal — in a pinned note.` },
      changes: ['+ Summariser compresses 150k tokens to 1.5k', '~ Context used 107% → 22%'],
      metrics: { 'Context used': '22%', 'Input tokens': '44k', 'Cost / call': '$0.055', 'First token': 'fast again' },
      scene: {
        nodes: {
          hist: store(140, 150, 'Old turns', '150k tokens', { tone: 'sand' }),
          sum: llm(445, 150, 'a cheap model call', { label: 'Summariser' }),
          note: box(750, 150, 'Summary', '1.5k tokens', 'green', 'doc'),
          win: meter(450, 390, 'Next prompt', '200k', [['System', 0.04, 'violet'], ['Summary', 0.01, 'green'], ['Recent turns', 0.15, 'sand'], ['Question', 0.02, 'orange']], 600),
        },
        links: [['hist', 'sum'], ['sum', 'note'], ['note', 'win']],
        flows: [{ path: ['hist', 'sum', 'note', 'win'], kind: 'data', rate: 0.6 }],
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `Models read tokens — roughly ¾ of a word each — and can only see what fits in the context window.`,
        `They are stateless: your app resends everything they need on every call, and pays for every token.`,
        `When the window fills, compact: summarise old turns, trim tool output, fetch documents on demand.`,
      ],
      callout: { kind: 'recap', text: `The context is the model's whole world. Curate it as if it costs money — because it does.` },
      scene: {
        nodes: {
          win: meter(450, 170, 'A well-kept context', '200k', [['System', 0.04, 'violet'], ['Summary', 0.01, 'green'], ['Recent', 0.15, 'sand'], ['Question', 0.02, 'orange']], 620),
          app: app(660, 410, 'curates the context'),
          llm: llm(240, 410, 'reads tokens'),
        },
        links: [['app', 'win', { label: 'builds' }], ['win', 'llm']],
        flows: [{ path: ['app', 'win', 'llm'], kind: 'data', rate: 0.5 }],
      },
    },
  ],
  sources: [
    { t: "OpenAI Help: Understanding and counting tokens", u: "https://help.openai.com/en/articles/4936856-understanding-and-counting-tokens" },
    { t: "Liu et al. 2023, Lost in the Middle (arXiv 2307.03172)", u: "https://arxiv.org/abs/2307.03172" },
    { t: "Claude docs: Prompt caching", u: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching" },
    { t: "OpenAI docs: Prompt caching", u: "https://developers.openai.com/api/docs/guides/prompt-caching" },
    { t: "OpenAI: Introducing GPT-5 for developers (launch prices)", u: "https://openai.com/index/introducing-gpt-5-for-developers/" },
    { t: "Claude docs: Context windows", u: "https://platform.claude.com/docs/en/build-with-claude/context-windows" },
    { t: "Gemini API docs: Long context", u: "https://aistudio.google.com/docs/long-context" },
    { t: "OpenAI tiktoken tokenizer (GitHub)", u: "https://github.com/openai/tiktoken" },
  ],
  quiz: [
    {
      q: 'Roughly how many tokens are 300 words of English?',
      options: ['About 400', 'About 75', 'About 3,000', 'Exactly 300'],
      why: '1 token is about ¾ of a word, so 300 words is about 400 tokens.',
    },
    {
      q: 'Your chatbot "forgets" what the user said three hours ago. What is the most likely cause?',
      options: ['Those messages were trimmed from the context the app sends', `The model's weights changed`, 'The temperature was too low', 'The tokenizer deleted them'],
      why: `The model only knows what is in the current context. If the app stopped sending those messages, they are gone.`,
    },
    {
      q: 'In a long chat, which change cuts both cost and time-to-first-token the most?',
      options: ['Summarise old turns so fewer input tokens are sent', 'Ask for shorter answers', 'Raise the temperature', 'Add more role markers'],
      why: 'Input size drives both. Shorter answers help total time, but the big win in a long chat is sending less history.',
    },
    {
      q: 'What does prompt caching speed up?',
      options: ['A long prompt prefix that repeats across calls', `The model's training`, 'Calls whose prompts are completely different each time', 'Running tools'],
      why: 'The provider keeps the processed form of a repeated prefix (system prompt, earlier turns) and reuses it.',
    },
  ],
};
