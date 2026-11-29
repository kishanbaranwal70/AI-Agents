import { box, note, code } from './nodes.js';

const ag = (x, y, label, sub, o) => box(x, y, label, sub, 'violet', 'bot', o);

export default {
  id: 'shared-state',
  title: 'Shared State & Coordination',
  summary: 'Keeping a team of agents on the same page: task boards, atomic claims and shared notes.',
  minutes: 8,
  level: 'advanced',
  metrics: ['Agents', 'Conflicts', 'Source of truth'],
  goals: [
    { text: 'Why agents drift apart', step: 0 },
    { text: 'A shared task board', step: 1 },
    { text: 'Claiming work without races', step: 2 },
    { text: 'What coordination costs', step: 4 },
  ],
  steps: [
    {
      short: 'Drift',
      chapter: 'problem',
      title: 'Everyone has a different picture',
      body: [
        `Each agent knows only what is in its own context. Agent A thinks three tasks are left, agent B thinks five; really there are two.`,
        `Without shared state, agents redo each other's work, overwrite each other and report progress that contradicts.`,
      ],
      metrics: { Agents: 2, Conflicts: 3, 'Source of truth': 'none' },
      scene: {
        nodes: {
          a: ag(170, 140, 'Agent A', 'thinks: 3 tasks left'),
          b: ag(170, 400, 'Agent B', 'thinks: 5 tasks left'),
          truth: box(700, 270, 'Reality', '2 tasks left', 'sand', 'doc', { state: 'bad' }),
        },
        links: [['a', 'truth', { dashed: true, label: '?' }], ['b', 'truth', { dashed: true, label: '?' }]],
      },
    },
    {
      short: 'Task board',
      chapter: 'technique',
      title: 'A shared task board',
      body: [
        `Give the team one place to read and write: a task board in a database, a file, an issue tracker.`,
        `Agents claim a task before starting it and mark it done when they finish. Anyone can see who is doing what.`,
      ],
      changes: ['+ tasks.json: the single source of truth'],
      metrics: { Agents: 3, Conflicts: 0, 'Source of truth': 'task board' },
      scene: {
        nodes: {
          board: code(450, 270, 'tasks.json', ['#1 parse logs    done   A', '#2 find errors   doing  B', '#3 write report  todo', '#4 email team    todo']),
          a: ag(150, 130, 'Agent A', 'finished #1'),
          b: ag(150, 410, 'Agent B', 'working on #2'),
          c: ag(760, 270, 'Agent C', 'about to claim #3'),
        },
        links: [['a', 'board'], ['b', 'board'], ['c', 'board']],
        flows: [{ path: ['a', 'board'], kind: 'data', rate: 0.3 }, { path: ['b', 'board'], kind: 'data', rate: 0.3 }, { path: ['board', 'c'], kind: 'data', rate: 0.3 }],
      },
      predict: {
        q: 'Agents A and C try to claim task #3 at the same moment. How do you prevent double work?',
        options: [
          'An atomic claim: the store accepts the first and rejects the second',
          'Ask both agents to be careful',
          'Let both do it and keep the better result',
          'Use a bigger model',
        ],
        why: 'Coordination needs a real lock or compare-and-set in code. Instructions in a prompt do not prevent race conditions.',
      },
    },
    {
      short: 'Atomic claims',
      chapter: 'technique',
      title: 'Claim work atomically',
      body: [
        `Use your database's guarantees: a conditional update ("set owner = A where owner is empty"), a version number, or a lock.`,
        `The first claim wins. The second gets "already taken" and picks another task.`,
      ],
      changes: ['+ Conditional update on claim', '− Agent C: claim rejected'],
      scene: {
        nodes: {
          a: ag(160, 140, 'Agent A', 'claim #3 → ok', { state: 'ok' }),
          c: ag(160, 400, 'Agent C', 'claim #3 → taken', { state: 'bad' }),
          board: code(570, 270, 'tasks.json', ['#3 write report', '   owner:   A', '   version: 8']),
        },
        links: [['a', 'board', { label: 'claim @ v7' }], ['c', 'board', { label: 'claim @ v7' }]],
        flows: [{ path: ['a', 'board'], kind: 'res', rate: 0.4 }, { path: ['c', 'board', 'c'], kind: 'bad', rate: 0.3 }],
      },
    },
    {
      short: 'Shared notes',
      chapter: 'technique',
      title: 'A blackboard for findings',
      body: [
        `Agents also share what they learn. On a shared "blackboard" of notes, one agent records that the API is rate-limited to 10 requests a second; the others read it instead of finding out the hard way.`,
      ],
      callout: { kind: 'tip', text: `Keep entries short and dated, and record who wrote them. It's a team wiki, not a dump of transcripts.` },
      changes: ['+ Shared notes'],
      scene: {
        nodes: {
          notes: code(450, 130, 'shared notes', ['- API rate limit: 10/s', '- logs from 3 May missing', '- report draft: /out/r.md']),
          a: ag(180, 410, 'Agent A', 'writes findings'),
          b: ag(450, 410, 'Agent B', 'reads before starting'),
          c: ag(720, 410, 'Agent C', 'adds a warning'),
        },
        links: [['a', 'notes'], ['notes', 'b'], ['c', 'notes']],
        flows: [{ path: ['a', 'notes', 'b'], kind: 'data', rate: 0.35 }, { path: ['c', 'notes'], kind: 'data', rate: 0.25 }],
      },
    },
    {
      short: 'Costs',
      chapter: 'tradeoff',
      title: 'Coordination costs',
      body: [
        `Every agent that reads the shared state spends tokens on it, and more writers mean more contention.`,
        `The number of pairs that can collide grows fast: n agents make n × (n − 1) ÷ 2 pairs — 1 for two agents, 10 for five, 45 for ten.`,
      ],
      callout: { kind: 'tradeoff', text: `The best coordination is needing none: split work so agents touch different files or records.` },
      scene: {
        nodes: {
          bars: { type: 'bars', x: 450, y: 250, w: 460, label: 'Pairs of agents that can collide', items: [['2 agents', 1 / 45, '1'], ['3 agents', 3 / 45, '3'], ['5 agents', 10 / 45, '10'], ['10 agents', 1, '45']] },
          n: note(450, 420, 'n agents → n × (n − 1) ÷ 2 pairs'),
        },
        links: [],
      },
      predict: {
        q: 'What is the best way to reduce conflicts between parallel agents?',
        options: ['Split the work so agents touch different files or records', 'Add more agents', 'Give them one shared context window', 'Turn off the task board'],
        why: 'Partitioning removes the contention at its source; locks only manage it.',
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `Agents need one shared source of truth: a task board they read and write.`,
        `Claim work atomically, in code. Share findings as short, dated notes.`,
        `Coordination isn't free — partition the work so agents rarely collide.`,
      ],
      callout: { kind: 'recap', text: `One board, atomic claims, short notes, separate lanes.` },
      scene: {
        nodes: {
          board: code(450, 270, 'shared state', ['tasks · claims · notes']),
          a: ag(150, 110, 'Agent A', 'lane: logs'),
          b: ag(750, 110, 'Agent B', 'lane: errors'),
          c: ag(450, 450, 'Agent C', 'lane: report'),
        },
        links: [['a', 'board'], ['b', 'board'], ['c', 'board']],
        flows: ['a', 'b', 'c'].map((x) => ({ path: [x, 'board', x], kind: 'data', rate: 0.3 })),
      },
    },
  ],
  sources: [
    { t: "Anthropic: How we built our multi-agent research system", u: "https://www.anthropic.com/research/multi-agent-research-system" },
    { t: "Wikipedia: Blackboard system", u: "https://en.wikipedia.org/wiki/Blackboard_system" },
    { t: "Wikipedia: Compare-and-swap", u: "https://en.wikipedia.org/wiki/Compare-and-swap" },
    { t: "Google Agent Development Kit (ADK)", u: "https://adk.dev/" },
  ],
  quiz: [
    {
      q: 'Why do multi-agent systems need shared state?',
      options: ['Each agent only sees its own context', 'To use more memory', 'Agents share weights', 'MCP requires it'],
      why: 'Without a common record, agents work from different pictures of reality.',
    },
    {
      q: 'What is the best way to stop two agents claiming the same task?',
      options: ['An atomic, conditional update in the store', 'A polite instruction in the prompt', 'Running them more slowly', 'Random delays alone'],
      why: 'Only the store can guarantee that exactly one claim wins.',
    },
    {
      q: 'What belongs on a shared blackboard?',
      options: ['Short, dated findings others can use', 'Full transcripts of every agent', 'Model weights', 'API keys'],
      why: 'Concise notes are cheap to read and useful to everyone.',
    },
    {
      q: 'Why can adding agents slow a system down?',
      options: ['Coordination and conflicts grow with team size', 'Models get tired', 'Tokens get bigger', 'Networks refuse extra agents'],
      why: 'More agents mean more reading, more claims and more collisions.',
    },
  ],
};
