import { box, user, llm, store, note } from './nodes.js';

const PROMPT = ['The', 'capital', 'of', 'France', 'is'];
// Example next-token probabilities at temperature 1 (made up for illustration, not from a real model).
const BASE = [['Paris', 0.86], ['a', 0.05], ['the', 0.04], ['located', 0.03], ['famous', 0.02]];

// Softmax with temperature: p_i ∝ exp(z_i / T). With z_i = log p_i this is p_i^(1/T), renormalised.
export function withTemperature(T) {
  const w = BASE.map(([t, p]) => [t, p ** (1 / T)]);
  const z = w.reduce((a, [, v]) => a + v, 0);
  return w.map(([t, v]) => [t, v / z]);
}
const pct = (p) => `${(p * 100).toFixed(p < 0.095 && p > 0 ? 1 : 0)}%`;
const tempScene = (T) => ({
  nodes: {
    llm: llm(190, 270, 'outputs the odds'),
    probs: { type: 'bars', x: 560, y: 270, w: 320, label: `Temperature ${T.toFixed(1)} · top 5`, items: withTemperature(T).map(([t, p]) => [t, p, pct(p)]) },
    n: note(560, 425, 'example scores · real softmax maths'),
  },
  links: [['llm', 'probs']],
  flows: [{ path: ['llm', 'probs'], kind: 'req', rate: 0.5 }],
});

export default {
  id: 'what-is-llm',
  title: 'What an LLM Actually Does',
  summary: 'Next-token prediction: the one trick underneath chatbots, tools and agents.',
  minutes: 8,
  level: 'beginner',
  metrics: ['Model runs', 'Text so far', 'Temperature', 'Knowledge'],
  goals: [
    { text: 'What goes in and what comes out', step: 0 },
    { text: 'Why text comes out one token at a time', step: 1 },
    { text: 'What temperature really changes', step: 3 },
    { text: 'Where knowledge — and hallucination — comes from', step: 4 },
  ],
  steps: [
    {
      short: 'Text in, text out',
      chapter: 'setup',
      title: 'Text in, text out',
      body: [
        `A <span class="term">large language model</span> (LLM) is, at heart, a function. Text goes in; a guess about what text should come next comes out.`,
        `It was trained by reading an enormous amount of text and getting better and better at one game: <em>predict the next word</em>.`,
      ],
      callout: { kind: 'insight', text: `Chat, tool use, coding assistants, agents — everything in this course is built on that one move, repeated.` },
      metrics: { 'Model runs': 1, 'Text so far': '"…France is"', Temperature: '—', Knowledge: 'in the weights' },
      scene: {
        nodes: {
          you: user(140, 270, '"The capital of France is"', { label: 'You' }),
          llm: llm(460, 270, 'a very big function'),
          out: box(770, 270, 'Output', '"Paris"', 'green', 'doc'),
        },
        links: [['you', 'llm'], ['llm', 'out']],
        flows: [{ path: ['you', 'llm', 'out'], kind: 'req', rate: 0.6 }],
      },
    },
    {
      short: 'One token',
      chapter: 'technique',
      title: 'One token at a time',
      body: [
        `The model doesn't see words. It sees <span class="term">tokens</span>: chunks of text, often a whole word or part of one.`,
        `It reads every token so far and outputs a probability for <em>every</em> token in its vocabulary — 100,000 to 200,000 of them in OpenAI's recent tokenizers. Here, "Paris" is the clear favourite.`,
        `Tokens usually carry their leading space, so " Paris" and "Paris" are different tokens. (The odds shown are made-up examples; real values depend on the model.)`,
      ],
      callout: { kind: 'tip', text: `The key word is <b>probability</b>. The model never looks up an answer; it scores how likely each possible continuation is.` },
      changes: ['+ A probability for every token in the vocabulary', '~ Top guess: "Paris" at 86%'],
      scene: {
        nodes: {
          ctx: { type: 'tokens', x: 190, y: 270, w: 300, label: 'Input tokens', items: PROMPT },
          llm: llm(470, 270, 'scores every token'),
          probs: { type: 'bars', x: 735, y: 270, w: 240, label: 'Next-token odds (example)', items: BASE },
        },
        links: [['ctx', 'llm'], ['llm', 'probs']],
        flows: [{ path: ['ctx', 'llm', 'probs'], kind: 'req', rate: 0.6 }],
      },
      predict: {
        q: `The model picked "Paris". How does it produce the word after that?`,
        options: [
          'It adds "Paris" to the input and runs the whole model again',
          'It generates the rest of the sentence in the same pass',
          'It looks the rest of the sentence up in a database',
          'It waits for you to type the next word',
        ],
        why: `Generation is a loop: pick a token, append it, run the model again. A 500-token answer means 500 runs — which is why long answers take longer than long questions. (Work for earlier tokens is cached, so each run only processes the newest one.)`,
      },
    },
    {
      short: 'The loop',
      chapter: 'technique',
      title: 'The generation loop',
      body: [
        `The chosen token is appended to the input, and the model runs again on the longer text. Then again. And again.`,
        `This continues until the model produces a special <span class="term">stop token</span> or hits a length limit.`,
        `The work already done for earlier tokens is kept in a cache (the <span class="term">KV cache</span>), so each run only processes the newest token — but it is still one model run per output token. The prompt itself is processed in one parallel pass.`,
      ],
      callout: { kind: 'tip', text: `This is why chat apps <b>stream</b> their replies: each token can be shown the moment it is picked.` },
      changes: ['+ Loop: output becomes input', '~ Model runs: one per output token'],
      metrics: { 'Model runs': 2, 'Text so far': '"…is Paris"' },
      scene: {
        nodes: {
          ctx: { type: 'tokens', x: 190, y: 270, w: 300, label: 'Input tokens', items: [...PROMPT, ['Paris', 'hot']] },
          llm: llm(470, 270, 'scores every token'),
          probs: { type: 'bars', x: 735, y: 270, w: 240, label: 'Next-token odds (example)', items: [['.', 0.71], [',', 0.18], ['and', 0.06], ['—', 0.05]] },
        },
        links: [['ctx', 'llm'], ['llm', 'probs'], ['probs', 'ctx', { bend: -170, label: 'append & repeat' }]],
        flows: [{ path: ['ctx', 'llm', 'probs', 'ctx'], kind: 'req', rate: 0.7 }],
      },
    },
    {
      short: 'Temperature',
      chapter: 'technique',
      title: 'Picking from the guesses',
      body: [
        `The model only produces scores. A separate step, <span class="term">sampling</span>, turns them into probabilities and picks one token.`,
        `<span class="term">Temperature</span> divides the scores before they become probabilities. Below 1 the odds sharpen, so the top token almost always wins; above 1 they flatten, so unlikely tokens are picked more often. Drag the slider to see the real calculation.`,
        `Some reasoning models fix the temperature and don't let you change it.`,
      ],
      callout: { kind: 'tradeoff', text: `Use low temperature for extraction, classification and code; higher for brainstorming. It's a randomness knob, not an intelligence knob.` },
      metrics: { Temperature: '1.0' },
      widget: {
        label: 'Temperature', min: 0.1, max: 2, step: 0.1, value: 1, metric: 'Temperature', scene: tempScene,
        note: 'probability ∝ exp(score ÷ temperature), then rescaled to sum to 100%',
      },
      scene: tempScene(1),
      predict: {
        q: `The model's training data ends in 2024. You ask about something that happened last week. With no tools, what does it do?`,
        options: [
          'Writes the most plausible-sounding answer — which may be invented',
          'Always says it does not know',
          'Searches the web automatically',
          'Forwards the question to a human',
        ],
        why: `Without tools, the weights are all it has. Models are trained to admit uncertainty, but nothing guarantees it: a confident, wrong answer is still "likely text". That's a hallucination.`,
      },
    },
    {
      short: 'Knowledge',
      chapter: 'insight',
      title: 'Where the knowledge lives',
      body: [
        `During <span class="term">pre-training</span>, the model plays the next-token game on a vast slice of the internet, books and code. Facts, grammar and reasoning patterns get squeezed into billions of numbers or more: the <span class="term">weights</span>.`,
        `After training the weights are frozen. The model knows nothing after its <span class="term">knowledge cutoff</span>, and nothing about your private data.`,
      ],
      callout: { kind: 'warn', text: `When the model doesn't know, it still produces the most likely-sounding text. That's a <b>hallucination</b> — and the reason later lessons add tools and retrieval.` },
      changes: ['+ Weights: knowledge frozen at training time', '− No live data, no private data'],
      metrics: { Knowledge: 'frozen at cutoff' },
      scene: {
        nodes: {
          data: box(120, 270, 'Training text', 'trillions of tokens', 'green', 'doc'),
          train: box(335, 270, 'Training', 'weeks on GPUs', 'orange', 'cpu'),
          weights: store(550, 270, 'Weights', 'frozen after training', { tone: 'violet' }),
          q: box(770, 270, 'Your question', `"Last week's news?"`, 'sand', 'user', { state: 'bad' }),
        },
        links: [['data', 'train'], ['train', 'weights'], ['weights', 'q', { dashed: true, label: 'cutoff' }]],
        flows: [{ path: ['data', 'train', 'weights'], kind: 'data', rate: 0.8 }],
      },
    },
    {
      short: 'Assistants',
      chapter: 'technique',
      title: 'From text completer to assistant',
      body: [
        `A freshly pre-trained <span class="term">base model</span> just continues text. Ask it a question and it might reply with three more questions.`,
        `<span class="term">Fine-tuning</span> on example conversations, plus feedback on which replies are better — originally from people (RLHF), now also from other models and automatic checks — turns it into an assistant that follows instructions.`,
        `Under the hood, a chat is still one document. Role markers (the exact ones differ between models) such as <code>&lt;user&gt;</code> and <code>&lt;assistant&gt;</code> separate the turns, and the model continues after <code>&lt;assistant&gt;</code>.`,
      ],
      callout: { kind: 'insight', text: `A "conversation" is a formatting trick. The model is still predicting the next token of one long transcript.` },
      scene: {
        nodes: {
          base: llm(140, 150, 'continues any text', { label: 'Base model' }),
          tune: box(450, 150, 'Fine-tuning', 'instructions + feedback', 'orange', 'tool'),
          chat: llm(760, 150, 'follows instructions', { label: 'Chat model', state: 'hot' }),
          doc: {
            type: 'tokens', x: 450, y: 390, w: 600, label: 'What the chat model actually reads',
            items: [['<system>', 'hot'], 'You are a helpful assistant.', ['<user>', 'hot'], 'Capital of France?', ['<assistant>', 'hot']],
          },
        },
        links: [['base', 'tune'], ['tune', 'chat'], ['chat', 'doc', { dashed: true, label: 'continues' }]],
        flows: [{ path: ['base', 'tune', 'chat'], kind: 'data', rate: 0.6 }],
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `An LLM predicts the next token from everything before it, using knowledge frozen into its weights.`,
        `It writes by looping: pick a token, append, repeat. Temperature controls how adventurous the picks are.`,
        `On its own it can't look anything up or take any action. Next: what it actually reads — tokens and the context window.`,
      ],
      callout: { kind: 'recap', text: `Mental model: a brilliant autocomplete with a fixed memory and no hands.` },
      scene: {
        nodes: {
          you: user(150, 330, '"Capital of France?"', { label: 'You' }),
          llm: llm(450, 330, 'next-token predictor'),
          out: box(750, 330, 'Reply', 'one token at a time', 'green', 'doc'),
          weights: store(450, 120, 'Weights', 'frozen knowledge'),
        },
        links: [['you', 'llm'], ['llm', 'out'], ['out', 'llm', { bend: 80, label: 'append & repeat' }], ['weights', 'llm']],
        flows: [{ path: ['you', 'llm', 'out'], kind: 'req', rate: 0.5 }, { path: ['out', 'llm'], kind: 'req', rate: 0.5 }],
      },
    },
  ],
  sources: [
    { t: "Vaswani et al. 2017, Attention Is All You Need (arXiv 1706.03762)", u: "https://arxiv.org/abs/1706.03762" },
    { t: "Ouyang et al. 2022, training to follow instructions with human feedback (arXiv 2203.02155)", u: "https://arxiv.org/abs/2203.02155" },
    { t: "OpenAI Help: Understanding and counting tokens", u: "https://help.openai.com/en/articles/4936856-understanding-and-counting-tokens" },
    { t: "Transformer Explainer (interactive)", u: "https://poloclub.github.io/transformer-explainer/" },
    { t: "Hugging Face LLM Course", u: "https://huggingface.co/learn/llm-course/chapter1/1" },
    { t: "OpenAI tiktoken tokenizer (GitHub)", u: "https://github.com/openai/tiktoken" },
  ],
  quiz: [
    {
      q: 'What does a language model output each time it runs?',
      options: ['A probability for every possible next token', 'The complete answer to the question', 'A database query', 'One word chosen completely at random'],
      why: 'One run produces one probability distribution over the vocabulary. The sampler then picks a token from it.',
    },
    {
      q: 'Why does a 1,000-token answer take longer to produce than a 1,000-token question takes to read?',
      options: ['Output needs one model run per token; input is read in one pass', 'Output tokens are physically bigger', 'The model checks each output word online', 'Input tokens are cached forever'],
      why: 'The prompt is processed in parallel, but every output token needs its own run of the model.',
    },
    {
      q: 'You want the same JSON extracted from invoices every time. Which temperature fits best?',
      options: ['Low, close to 0', 'High, around 1.5', 'It makes no difference', 'Temperature only changes speed'],
      why: 'Low temperature makes the model pick its top choice almost every time, which is what you want for repeatable extraction.',
    },
    {
      q: 'Why might a model confidently state something false?',
      options: ['It produces likely-sounding text even when its weights lack the answer', 'It is lying on purpose', 'Its temperature was set to 0', 'It ran out of tokens'],
      why: `The model has no built-in "do I actually know this?" check. Plausible text and true text are not the same thing.`,
    },
  ],
};
