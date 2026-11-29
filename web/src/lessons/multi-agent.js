import { box, user, agent, tool, note, code } from './nodes.js';

const worker = (x, y, label, sub, o) => box(x, y, label, sub, 'violet', 'bot', o);
const orch = (x, y, sub, o) => agent(x, y, sub, { label: 'Orchestrator', ...o });

export default {
  id: 'multi-agent',
  title: 'Orchestrators & Workers',
  summary: 'When one agent is not enough: splitting work across agents, and what it costs.',
  minutes: 11,
  level: 'advanced',
  metrics: ['Agents', 'Tokens used', 'Wall time', 'Context / agent'],
  goals: [
    { text: 'Why one agent with every tool struggles', step: 0 },
    { text: 'Orchestrator and workers, in parallel', step: 1 },
    { text: 'Handoffs and agent-to-agent protocols', step: 3 },
    { text: 'Where multi-agent systems break', step: 5 },
  ],
  steps: [
    {
      short: 'Too many hats',
      chapter: 'problem',
      title: 'One agent, too many hats',
      body: [
        `Ask one agent to research a market, write code and review it, and it needs every tool and every instruction at once.`,
        `Its context fills with unrelated detail, and with 40 similar-sounding tools it starts picking the wrong one.`,
      ],
      metrics: { Agents: 1, 'Tokens used': '≈4× a chat', 'Wall time': '3 tasks in a row', 'Context / agent': '92%' },
      scene: {
        nodes: {
          agent: agent(450, 270, '40 tools · huge prompt', { label: 'One agent', state: 'bad' }),
          t1: tool(150, 110, 'web_search'),
          t2: tool(150, 270, 'run_code'),
          t3: tool(150, 430, 'sql_query'),
          t4: tool(750, 110, 'send_email'),
          t5: tool(750, 270, 'calendar'),
          t6: tool(750, 430, '+ 34 more'),
        },
        links: ['t1', 't2', 't3', 't4', 't5', 't6'].map((t) => ['agent', t]),
        flows: [{ path: ['agent', 't3', 'agent'], kind: 'bad', rate: 0.4 }, { path: ['agent', 't4', 'agent'], kind: 'bad', rate: 0.3 }],
      },
    },
    {
      short: 'Split the work',
      chapter: 'technique',
      title: 'Orchestrator and workers',
      body: [
        `Split the work. An <span class="term">orchestrator</span> agent breaks the task into pieces and hands each to a <span class="term">worker</span> (a sub-agent) with its own instructions, its own tools and a fresh context window.`,
        `Each worker sees only what its job needs.`,
      ],
      changes: ['+ Orchestrator', '+ 3 workers, each with its own tools', '~ Context per agent 92% → 25%'],
      metrics: { Agents: 4, 'Context / agent': '25%' },
      scene: {
        nodes: {
          orch: orch(450, 110, 'plans & delegates'),
          w1: worker(160, 390, 'Researcher', 'search tools'),
          w2: worker(450, 390, 'Coder', 'code tools'),
          w3: worker(740, 390, 'Reviewer', 'read-only tools'),
        },
        links: [['orch', 'w1'], ['orch', 'w2'], ['orch', 'w3']],
        flows: [{ path: ['orch', 'w1', 'orch'], kind: 'req', rate: 0.35 }, { path: ['orch', 'w2', 'orch'], kind: 'req', rate: 0.35 }, { path: ['orch', 'w3', 'orch'], kind: 'req', rate: 0.35 }],
      },
      predict: {
        q: 'The orchestrator sends three workers to research three competitors. What should each worker send back?',
        options: [
          'A short, focused summary of what it found',
          'Its entire transcript, every tool call included',
          `Nothing — the orchestrator reads their memory directly`,
          'The raw HTML of every page it visited',
        ],
        why: `The point of a sub-agent is a clean context. A concise summary keeps the orchestrator's context small; full transcripts would bring the original problem straight back.`,
      },
    },
    {
      short: 'Fan out',
      chapter: 'technique',
      title: 'Fan out in parallel',
      body: [
        `Independent subtasks run at the same time. Three researchers finish in roughly the time one would take.`,
        `Each returns a compact summary, and the summaries are merged into the report.`,
      ],
      callout: { kind: 'tradeoff', text: `Anthropic measured agents using about 4× the tokens of a chat, and multi-agent systems about 15×. In their research system the multi-agent setup beat a single agent by 90.2% on an internal eval — worth it for broad, valuable tasks, not small ones.` },
      changes: ['+ 3 researchers in parallel', '~ Wall time: about the slowest single task', '~ Tokens used: ≈4× → ≈15× a chat'],
      metrics: { 'Tokens used': '≈15× a chat', 'Wall time': 'slowest of 3' },
      scene: {
        nodes: {
          orch: orch(450, 90, 'splits by competitor'),
          r1: worker(160, 290, 'Researcher A', 'competitor 1'),
          r2: worker(450, 290, 'Researcher B', 'competitor 2'),
          r3: worker(740, 290, 'Researcher C', 'competitor 3'),
          rep: box(450, 460, 'Report', '3 summaries merged', 'green', 'doc'),
        },
        links: [['orch', 'r1'], ['orch', 'r2'], ['orch', 'r3'], ['r1', 'rep'], ['r2', 'rep'], ['r3', 'rep']],
        flows: ['r1', 'r2', 'r3'].map((r) => ({ path: ['orch', r, 'rep'], kind: 'data', rate: 0.4 })),
      },
    },
    {
      short: 'Handoffs',
      chapter: 'technique',
      title: 'Handoffs',
      body: [
        `Another pattern is the <span class="term">handoff</span>. A triage agent works out what the customer needs and passes the whole conversation to a specialist, which takes over.`,
        `Unlike a worker, the specialist talks to the user directly. Control moves on and doesn't come back.`,
      ],
      scene: {
        nodes: {
          user: user(130, 270, '"I was charged twice"', { label: 'Customer' }),
          triage: agent(420, 270, 'routes the request', { label: 'Triage agent' }),
          bill: agent(740, 130, 'refund tools', { label: 'Billing agent', state: 'hot' }),
          tech: agent(740, 410, 'debugging tools', { label: 'Support agent', state: 'dim' }),
        },
        links: [['user', 'triage'], ['triage', 'bill', { label: 'handoff' }], ['triage', 'tech', { dashed: true }]],
        flows: [{ path: ['user', 'triage', 'bill'], kind: 'req', rate: 0.4 }],
      },
    },
    {
      short: 'Across companies',
      chapter: 'technique',
      title: 'Agents talking to other agents',
      body: [
        `Sometimes the other agent belongs to someone else. Protocols such as <span class="term">A2A</span> (Agent-to-Agent) let agents find each other through a published "agent card", send tasks and stream back progress — without sharing their internals.`,
        `MCP connects an agent to tools; A2A connects agents to agents.`,
      ],
      scene: {
        nodes: {
          yours: agent(190, 300, 'your company', { label: 'Your travel agent' }),
          theirs: box(710, 300, 'Hotel agent', 'another company', 'blue', 'bot'),
          card: code(710, 110, 'Agent card', ['skills: book_room', 'auth: OAuth 2.0', 'endpoint: /a2a']),
        },
        links: [['yours', 'theirs', { bend: 45, label: 'task: book 2 nights' }], ['theirs', 'yours', { bend: 45, label: 'status: completed' }], ['yours', 'card', { dashed: true, label: 'discovers' }]],
        flows: [{ path: ['yours', 'theirs', 'yours'], kind: 'req', rate: 0.4 }],
      },
      predict: {
        q: 'Two coding workers are both told to "improve auth" and run in parallel on the same repo. What is most likely?',
        options: ['Conflicting or overwritten changes', 'A clean automatic merge', 'Double the speed with no downside', 'The model refuses to run two workers'],
        why: 'Workers only know what they are told. Overlapping, vague tasks lead to duplicated and contradictory work.',
      },
    },
    {
      short: 'Breakage',
      chapter: 'problem',
      title: 'Where it breaks',
      body: [
        `Workers only know what they are told. A vague task ("fix auth") leads to duplicated or contradictory work: here two coders edit the same file in different ways.`,
        `Details also get lost in summaries, like a game of telephone, and when something fails it is hard to tell which agent caused it. Anthropic notes that tasks where every agent needs the same context — including most coding — are a poor fit for multi-agent systems today.`,
      ],
      callout: { kind: 'tip', text: `Give every subtask an objective, the expected output format, the tools to use and clear boundaries ("only touch the tests"). Trace every agent's steps.` },
      changes: ['− Two workers edit auth.py at once'],
      scene: {
        nodes: {
          orch: orch(450, 100, 'task: "fix auth"', { state: 'bad' }),
          c1: worker(240, 320, 'Coder A', 'edits auth.py'),
          c2: worker(660, 320, 'Coder B', 'edits auth.py'),
          file: box(450, 470, 'auth.py', 'conflicting edits', 'sand', 'doc', { state: 'bad' }),
        },
        links: [['orch', 'c1'], ['orch', 'c2'], ['c1', 'file'], ['c2', 'file']],
        flows: [{ path: ['orch', 'c1', 'file'], kind: 'bad', rate: 0.4 }, { path: ['orch', 'c2', 'file'], kind: 'bad', rate: 0.4 }],
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'When to go multi-agent',
      body: [
        `Climb only as high as you need: a single call, then a workflow, then one agent with good tools, then several agents.`,
        `Go multi-agent when a task is too big for one context, splits into parallel parts, or needs very different tools and instructions.`,
        `Give workers precise tasks, ask for short summaries back, and trace everything.`,
      ],
      callout: { kind: 'recap', text: `More agents means more power, more tokens and more ways to fail. Earn each step.` },
      scene: {
        nodes: {
          n: note(450, 160, 'more power · more tokens · more ways to fail →'),
          l1: box(120, 300, 'One call', 'simplest', 'violet', 'model'),
          l2: box(330, 300, 'Workflow', 'fixed steps', 'violet', 'model'),
          l3: agent(550, 300, 'picks its path', { label: 'One agent' }),
          l4: agent(770, 300, 'parallel, costly', { label: 'Multi-agent' }),
        },
        links: [['l1', 'l2'], ['l2', 'l3'], ['l3', 'l4']],
        flows: [{ path: ['l1', 'l2', 'l3', 'l4'], kind: 'req', rate: 0.4 }],
      },
    },
  ],
  sources: [
    { t: "Anthropic: How we built our multi-agent research system", u: "https://www.anthropic.com/research/multi-agent-research-system" },
    { t: "Anthropic: Building effective agents", u: "https://www.anthropic.com/research/building-effective-agents" },
    { t: "Agentic AI Foundation: A2A v1.0 builder's guide, part 1", u: "https://aaif.io/blog/a2a-v1-0-a-builder-s-guide-part-1-discovery-tasks-and-clients" },
    { t: "OpenAI Agents SDK", u: "https://openai.github.io/openai-agents-python/" },
    { t: "Google Agent Development Kit (ADK)", u: "https://adk.dev/" },
  ],
  quiz: [
    {
      q: 'Why give a sub-agent its own context window?',
      options: ['So it sees only what its subtask needs', 'So it can use a different tokenizer', 'So it remembers previous users', 'Because the API requires it'],
      why: 'A focused context means better tool choices and fewer distractions.',
    },
    {
      q: 'What is the main cost of a multi-agent system?',
      options: ['Many more tokens in total, plus coordination complexity', 'It cannot use tools', 'It is always slower', 'Models cannot talk to each other'],
      why: 'Each agent has its own context and calls. Parallelism can save time, but tokens and complexity go up.',
    },
    {
      q: 'A triage agent passes a customer to a billing agent, which then talks to the customer directly. This is a…',
      options: ['Handoff', 'Fan-out', 'Embedding', 'Compaction'],
      why: 'In a handoff, control moves to the specialist. In orchestration, results come back to the orchestrator.',
    },
    {
      q: 'Which protocol is designed for agents from different organisations to work with each other?',
      options: ['A2A (Agent-to-Agent)', 'MCP', 'HTTP/3', 'RAG'],
      why: 'MCP connects agents to tools and data; A2A connects agents to other agents.',
    },
  ],
};
