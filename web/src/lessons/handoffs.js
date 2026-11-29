import { box, user, agent, note, meter } from './nodes.js';

const spec = (x, y, label, sub, o) => agent(x, y, sub, { label, ...o });

export default {
  id: 'handoffs',
  title: 'Handoffs & Routing',
  summary: 'Passing a conversation to the right specialist agent — without making the user repeat themselves.',
  minutes: 8,
  level: 'advanced',
  metrics: ['Agents', 'Prompt size', 'Tools per agent'],
  goals: [
    { text: 'Why one agent for everything struggles', step: 0 },
    { text: 'Routers and specialists', step: 1 },
    { text: 'Handoff versus delegation', step: 3 },
    { text: 'Handling routing mistakes', step: 4 },
  ],
  steps: [
    {
      short: 'One prompt',
      chapter: 'problem',
      title: 'One prompt for everything',
      body: [
        `A single support agent that handles billing, technical problems and sales needs every policy and every tool in one prompt.`,
        `Rules for one area bleed into another, the prompt keeps growing, and quality drops everywhere.`,
      ],
      metrics: { Agents: 1, 'Prompt size': '8k tokens', 'Tools per agent': 30 },
      scene: {
        nodes: {
          prompt: meter(480, 110, 'System prompt', '8k', [['Billing', 0.3, 'green'], ['Tech', 0.35, 'blue'], ['Sales', 0.25, 'orange']], 520),
          user: user(150, 340, '"Charged twice"', { label: 'Customer' }),
          bot: agent(480, 340, 'billing + tech + sales', { label: 'Support bot', state: 'bad' }),
        },
        links: [['prompt', 'bot'], ['user', 'bot']],
        flows: [{ path: ['user', 'bot'], kind: 'req', rate: 0.4 }],
      },
    },
    {
      short: 'Router',
      chapter: 'technique',
      title: 'A router and specialists',
      body: [
        `A <span class="term">router</span> — a small model or simple rules — reads the request and picks a specialist.`,
        `Each specialist has a short, focused prompt and only its own tools.`,
      ],
      changes: ['+ Router', '+ 3 specialist agents', '~ Prompt 8k → 2k each'],
      metrics: { Agents: 4, 'Prompt size': '~2k each', 'Tools per agent': '~10' },
      scene: {
        nodes: {
          user: user(130, 270, '"I was charged twice"', { label: 'Customer' }),
          router: box(410, 270, 'Router', 'classifies intent', 'orange', 'cpu'),
          bill: spec(730, 110, 'Billing agent', 'refund tools'),
          tech: spec(730, 270, 'Tech agent', 'debugging tools'),
          sales: spec(730, 430, 'Sales agent', 'pricing tools'),
        },
        links: [['user', 'router'], ['router', 'bill'], ['router', 'tech'], ['router', 'sales']],
        flows: [{ path: ['user', 'router', 'bill'], kind: 'req', rate: 0.5 }],
      },
      predict: {
        q: 'Mid-conversation, the customer switches from billing to "the app crashes when I log in". What should the billing agent do?',
        options: ['Hand off to the tech agent, with the conversation so far', 'Answer with billing tools anyway', 'End the chat', 'Ask the customer to start a new chat'],
        why: 'A handoff moves the conversation to whoever has the right tools — without making the customer repeat themselves.',
      },
    },
    {
      short: 'Handoff',
      chapter: 'technique',
      title: 'The handoff',
      body: [
        `A handoff is just a tool call — the OpenAI Agents SDK, for example, exposes each handoff as a tool named like <code>transfer_to_tech_agent</code>. Your code switches the active agent and passes along the conversation, or a summary of it.`,
        `The tech agent now owns the chat and talks to the customer directly.`,
      ],
      callout: { kind: 'tip', text: `Pass a short handoff note — what's known, what's been tried — so the next agent doesn't ask the same questions again.` },
      changes: ['+ transfer_to_tech("login crash")'],
      scene: {
        nodes: {
          bill: spec(220, 150, 'Billing agent', 'hands off'),
          tech: spec(680, 150, 'Tech agent', 'takes over', { state: 'hot' }),
          user: user(450, 420, '"App crashes on login"', { label: 'Customer' }),
        },
        links: [['bill', 'tech', { label: 'handoff + note' }], ['tech', 'user'], ['user', 'bill', { dashed: true }]],
        flows: [{ path: ['bill', 'tech', 'user'], kind: 'req', rate: 0.4 }],
      },
    },
    {
      short: 'vs delegation',
      chapter: 'insight',
      title: 'Handoff versus delegation',
      body: [
        `<b>Handoff</b>: control moves to the specialist and stays there. The specialist talks to the user.`,
        `<b>Delegation</b> (orchestrator and workers): the specialist does a sub-task and returns a result. The orchestrator keeps talking to the user.`,
      ],
      callout: { kind: 'insight', text: `Use handoffs for "who should own this conversation?" and delegation for "who can do this piece of work?".` },
      scene: {
        nodes: {
          n1: note(230, 70, 'Handoff'),
          a: spec(230, 190, 'Agent A', 'triage'),
          b: spec(230, 410, 'Agent B', 'talks to user now'),
          n2: note(670, 70, 'Delegation'),
          o: spec(670, 190, 'Orchestrator', 'stays in charge'),
          w: box(670, 410, 'Worker', 'returns a result', 'violet', 'bot'),
        },
        links: [['a', 'b', { label: 'handoff' }], ['o', 'w', { bend: 40, label: 'task' }], ['w', 'o', { bend: 40, label: 'result' }]],
        flows: [{ path: ['a', 'b'], kind: 'req', rate: 0.35 }, { path: ['o', 'w', 'o'], kind: 'req', rate: 0.35 }],
      },
    },
    {
      short: 'Mistakes',
      chapter: 'tradeoff',
      title: 'When routing goes wrong',
      body: [
        `Routers misclassify. "Cancel my plan" could be billing or sales.`,
        `Let agents hand back to triage when a request isn't theirs, send low-confidence cases to a person or a general agent, and log every route so you can improve the router.`,
      ],
      callout: { kind: 'warn', text: `Watch for ping-pong: two agents passing the same customer back and forth. Cap the number of handoffs per conversation.` },
      changes: ['+ Fallback to a person when confidence is low', '+ Hand-back to triage'],
      scene: {
        nodes: {
          user: user(140, 270, '"Cancel my plan"', { label: 'Customer' }),
          router: box(420, 270, 'Router', '70% confident', 'orange', 'cpu'),
          sales: spec(730, 110, 'Sales agent', 'wrong owner', { state: 'bad' }),
          bill: spec(730, 270, 'Billing agent', 'right owner', { state: 'ok' }),
          human: user(730, 430, 'when unsure', { label: 'Human' }),
        },
        links: [['user', 'router'], ['router', 'sales', { dashed: true }], ['router', 'bill'], ['router', 'human']],
        flows: [{ path: ['user', 'router', 'bill'], kind: 'req', rate: 0.45 }, { path: ['user', 'router', 'human'], kind: 'req', rate: 0.15 }],
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `Split one overloaded agent into a router and focused specialists.`,
        `A handoff transfers ownership of the conversation, with a note so nobody starts from zero.`,
        `Plan for mistakes: hand-back, human fallback, a cap on handoffs, and logs.`,
      ],
      callout: { kind: 'recap', text: `Right agent, right tools, full context — and a person when in doubt.` },
      scene: {
        nodes: {
          user: user(120, 270, 'asks', { label: 'Customer' }),
          triage: spec(390, 270, 'Triage', 'routes'),
          bill: spec(710, 110, 'Billing agent', 'refunds'),
          tech: spec(710, 270, 'Tech agent', 'debugging'),
          sales: spec(710, 430, 'Sales agent', 'plans & pricing'),
        },
        links: [['user', 'triage'], ['triage', 'bill'], ['triage', 'tech'], ['triage', 'sales']],
        flows: [{ path: ['user', 'triage', 'tech'], kind: 'req', rate: 0.4 }],
      },
    },
  ],
  sources: [
    { t: "OpenAI Agents SDK: Handoffs", u: "https://openai.github.io/openai-agents-python/handoffs/" },
    { t: "Anthropic: Building effective agents", u: "https://www.anthropic.com/research/building-effective-agents" },
    { t: "OpenAI docs: Building agents", u: "https://developers.openai.com/api/docs/guides/agents" },
  ],
  quiz: [
    {
      q: 'Why split one support agent into specialists?',
      options: ['Shorter, focused prompts and fewer tools per agent', 'To use more tokens', 'Specialists need no prompts', 'To avoid routing'],
      why: 'Focused agents make fewer mistakes and are easier to improve one at a time.',
    },
    {
      q: 'After a handoff, who talks to the user?',
      options: ['The specialist that received it', 'The original agent', 'Nobody', 'The router'],
      why: 'Ownership of the conversation moves with the handoff.',
    },
    {
      q: 'What should travel with a handoff?',
      options: ['The conversation, or a concise handoff note', 'Nothing — a fresh start is cleaner', 'The model weights', `Only the user's name`],
      why: 'Context stops the customer having to repeat themselves.',
    },
    {
      q: 'How do you protect against wrong routes?',
      options: ['Hand-back, a fallback for low confidence, and a cap on handoffs', 'A higher temperature', 'Remove the router', 'Never log routes'],
      why: 'Routers will err; the system should recover gracefully.',
    },
  ],
};
