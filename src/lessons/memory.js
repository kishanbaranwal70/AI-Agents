import { box, user, app, agent, store, code, meter } from './nodes.js';

const assistant = (x, y, sub, o) => agent(x, y, sub, { label: 'Assistant', ...o });

export default {
  id: 'memory',
  title: 'Memory',
  summary: 'The model remembers nothing. Here is how agents seem to remember anyway.',
  minutes: 10,
  level: 'intermediate',
  metrics: ['Remembers', 'Memory items', 'Prompt size'],
  goals: [
    { text: 'Why every session starts blank', step: 0 },
    { text: 'Short-term vs long-term memory', step: 1 },
    { text: 'Saving and recalling facts', step: 2 },
    { text: 'Kinds of memory, and how they go wrong', step: 4 },
  ],
  steps: [
    {
      short: 'Blank slate',
      chapter: 'problem',
      title: 'Every session starts blank',
      body: [
        `On Monday the user mentions they're vegetarian. On Friday, in a new conversation, the assistant suggests chicken tikka.`,
        `Nothing was "forgotten" — it was never stored. The model is stateless, and Monday's context window is gone.`,
      ],
      callout: { kind: 'insight', text: `Memory is not a feature of the model. It's something your system builds around it.` },
      metrics: { Remembers: 'nothing', 'Memory items': 0, 'Prompt size': '1k' },
      scene: {
        nodes: {
          mon: box(150, 140, 'Monday', `"I'm vegetarian"`, 'sand', 'user'),
          fri: box(150, 400, 'Friday', '"Dinner ideas?"', 'sand', 'user'),
          agent: assistant(470, 270, 'new session, blank slate'),
          reply: box(780, 270, 'Reply', '"Try chicken tikka"', 'sand', 'doc', { state: 'bad' }),
        },
        links: [['mon', 'agent', { dashed: true, label: 'session ended' }], ['fri', 'agent'], ['agent', 'reply']],
        flows: [{ path: ['fri', 'agent', 'reply'], kind: 'req', rate: 0.5 }],
      },
    },
    {
      short: 'Short-term',
      chapter: 'setup',
      title: 'Short-term memory is the context',
      body: [
        `Within one session, memory is easy: the conversation history in the context window. That's <span class="term">short-term</span> (or working) memory.`,
        `It vanishes when the session ends — and, as you saw, it can't grow for ever.`,
      ],
      metrics: { Remembers: 'this session' },
      scene: {
        nodes: {
          win: meter(450, 180, `This session's context`, '200k', [['System', 0.04, 'violet'], ['Conversation', 0.3, 'sand']], 600),
          agent: assistant(450, 410, 'remembers within the session'),
        },
        links: [['win', 'agent']],
        flows: [{ path: ['win', 'agent'], kind: 'data', rate: 0.6 }],
      },
    },
    {
      short: 'Save',
      chapter: 'technique',
      title: 'Long-term memory: write it down',
      body: [
        `Give the agent a <code>save_memory</code> tool, or run a background step after each conversation that pulls out lasting facts.`,
        `"User is vegetarian" goes into a long-term <span class="term">memory store</span> — a database, often with embeddings so it can be searched by meaning.`,
      ],
      callout: { kind: 'tradeoff', text: `Not everything deserves saving. "User is vegetarian": yes. "User said hi": no. Save too much and recall gets noisy.` },
      changes: ['+ save_memory tool', '+ Memory store: 1 item'],
      metrics: { 'Memory items': 1 },
      scene: {
        nodes: {
          user: user(130, 270, `"I'm vegetarian"`),
          agent: assistant(430, 270, 'spots a lasting fact'),
          mem: store(750, 270, 'Memory store', '1 item'),
          call: code(430, 445, 'Tool call', ['save_memory({', '  "fact": "vegetarian"', '})']),
        },
        links: [['user', 'agent'], ['agent', 'mem', { label: 'save_memory' }], ['agent', 'call', { dashed: true }]],
        flows: [{ path: ['user', 'agent', 'mem'], kind: 'data', rate: 0.5 }],
      },
      predict: {
        q: 'Next Friday a new session starts. How does "User is vegetarian" reach the model?',
        options: [
          'The app retrieves relevant memories and adds them to the prompt',
          'The model learned it into its weights',
          'The user has to repeat it',
          `It's stored in the temperature setting`,
        ],
        why: 'Long-term memory works like RAG over your own past: search the store, then put the matches into the context.',
      },
    },
    {
      short: 'Recall',
      chapter: 'technique',
      title: 'Recall',
      body: [
        `When a new session starts, the app searches memory for anything relevant and adds it to the system prompt: "Known about this user: vegetarian."`,
        `The model is still stateless. It just looks as if it remembers.`,
      ],
      changes: ['+ Memory search at the start of the session', '~ Prompt includes 1 remembered fact'],
      metrics: { Remembers: 'across sessions', 'Prompt size': '1.1k' },
      scene: {
        nodes: {
          fri: box(130, 120, 'Friday', '"Dinner ideas?"', 'sand', 'user'),
          app: app(430, 120, 'searches memory'),
          mem: store(750, 120, 'Memory store', 'match: vegetarian'),
          agent: assistant(430, 400, 'prompt includes the fact', { state: 'ok' }),
          reply: box(750, 400, 'Reply', '"Try paneer tikka"', 'green', 'doc'),
        },
        links: [['fri', 'app'], ['app', 'mem'], ['app', 'agent', { label: 'question + memories' }], ['agent', 'reply']],
        flows: [{ path: ['fri', 'app', 'mem', 'app', 'agent', 'reply'], kind: 'data', rate: 0.4 }],
      },
    },
    {
      short: 'Kinds',
      chapter: 'technique',
      title: 'Three kinds of memory',
      body: [
        `<b>Semantic</b> memory holds facts: preferences, names, settings. <b>Episodic</b> memory holds what happened: "last time, the deploy failed at step 3". <b>Procedural</b> memory holds how to do things: instructions and learned skills, often in the system prompt or in notes files.`,
        `The three categories come from cognitive science and are used in the CoALA framework for language agents. Most products start with semantic memory; coding agents lean on procedural memory — a project notes file that loads into every session.`,
      ],
      callout: { kind: 'tip', text: `A plain notes file the agent can read and edit is often all the "memory system" you need.` },
      scene: {
        nodes: {
          sem: store(150, 140, 'Semantic', 'facts: "vegetarian"'),
          epi: store(450, 140, 'Episodic', 'what happened before'),
          pro: box(750, 140, 'Procedural', 'how to do things', 'green', 'doc'),
          agent: agent(450, 400, 'pulls in what it needs'),
        },
        links: [['sem', 'agent'], ['epi', 'agent'], ['pro', 'agent']],
        flows: [{ path: ['sem', 'agent'], kind: 'data', rate: 0.4 }, { path: ['epi', 'agent'], kind: 'data', rate: 0.4 }, { path: ['pro', 'agent'], kind: 'data', rate: 0.4 }],
      },
      predict: {
        q: 'The store holds "vegetarian" (saved in March) and "eats fish now" (saved in October). What is the best way to handle it?',
        options: [
          'Update the old memory: keep the newer fact and its date',
          'Keep both and let the model guess',
          'Delete every memory about food',
          'Always trust the first memory saved',
        ],
        why: 'Memories need maintenance. Newer, dated facts should replace older ones, or the agent will act on stale information.',
      },
    },
    {
      short: 'Stale',
      chapter: 'tradeoff',
      title: 'Memories go stale',
      body: [
        `People change. Months later the user says "I eat fish now". Two memories now disagree, and the assistant may follow the wrong one.`,
        `Good memory systems update or replace old facts, record dates, and let users see and delete what is remembered.`,
      ],
      callout: { kind: 'warn', text: `Memory is personal data. Ask before storing sensitive details, and make "forget this" actually work.` },
      changes: ['+ A newer fact contradicts an older one'],
      metrics: { 'Memory items': 2 },
      scene: {
        nodes: {
          mem: store(450, 130, 'Memory store', '2 facts disagree', { state: 'bad' }),
          old: code(220, 320, 'Saved 2025-03', ['"User is vegetarian"']),
          now: code(680, 320, 'Saved 2026-10', ['"I eat fish now"']),
          agent: assistant(450, 460, 'which one is true?', { state: 'bad' }),
        },
        links: [['old', 'mem'], ['now', 'mem'], ['mem', 'agent']],
        flows: [{ path: ['old', 'mem', 'agent'], kind: 'data', rate: 0.4 }, { path: ['now', 'mem', 'agent'], kind: 'data', rate: 0.4 }],
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `Short-term memory is the context window. Long-term memory is a store your system writes to and searches.`,
        `Facts, past events and instructions are different kinds of memory; a notes file covers a lot.`,
        `Memories need updating, dating and a way to forget.`,
      ],
      callout: { kind: 'recap', text: `The model itself remembers nothing. Your system remembers for it.` },
      scene: {
        nodes: {
          win: meter(300, 150, 'Short-term: context window', '200k', [['Conversation', 0.3, 'sand']], 420),
          mem: store(720, 150, 'Long-term', 'store + search'),
          agent: assistant(500, 400, 'looks like it remembers'),
        },
        links: [['win', 'agent'], ['agent', 'mem', { bend: 40, label: 'save' }], ['mem', 'agent', { bend: 40, label: 'recall' }]],
        flows: [{ path: ['agent', 'mem', 'agent'], kind: 'data', rate: 0.5 }],
      },
    },
  ],
  sources: [
    { t: "Sumers et al. 2023, Cognitive Architectures for Language Agents (CoALA) (arXiv 2309.02427)", u: "https://arxiv.org/abs/2309.02427" },
    { t: "Packer et al. 2023, MemGPT (arXiv 2310.08560)", u: "https://arxiv.org/abs/2310.08560" },
    { t: "Anthropic: Effective context engineering for AI agents", u: "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents" },
  ],
  quiz: [
    {
      q: `Where does an agent's short-term memory live?`,
      options: ['In the context window of the current session', 'In the model weights', 'In the tokenizer', 'In a vector database'],
      why: 'Within a session, the conversation history in the context is the memory.',
    },
    {
      q: 'How does long-term memory reach the model in a new session?',
      options: ['Relevant memories are retrieved and added to the prompt', 'The model fine-tunes itself after each chat', 'The provider keeps the session open', 'It is encoded in the temperature'],
      why: 'The app searches its store and puts the matches into the context. The model is still stateless.',
    },
    {
      q: 'Which of these is most worth storing as long-term memory?',
      options: ['"Prefers metric units"', '"Said good morning"', 'Every chat transcript, unfiltered', `Today's weather`],
      why: 'Lasting preferences help in future sessions. Small talk and short-lived data just add noise.',
    },
    {
      q: 'A project notes file that loads into every session of a coding agent is an example of…',
      options: ['Procedural memory', 'Episodic memory', 'Short-term memory', 'Model weights'],
      why: 'It tells the agent how to work in this project: procedures and conventions.',
    },
  ],
};
