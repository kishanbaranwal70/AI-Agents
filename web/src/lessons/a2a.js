import { box, user, agent, store, code } from './nodes.js';

const remote = (x, y, label, sub, o) => box(x, y, label, sub, 'blue', 'bot', o);

export default {
  id: 'a2a',
  title: 'Agent-to-Agent (A2A)',
  summary: 'How agents from different companies find each other and work together on tasks.',
  minutes: 8,
  level: 'advanced',
  metrics: ['Agents', 'Task state', 'Shared internals'],
  goals: [
    { text: 'Why agents need a common language', step: 0 },
    { text: 'Agent cards: discovering what an agent can do', step: 1 },
    { text: 'Tasks, status updates and input-required', step: 2 },
    { text: 'Opaque agents and how A2A relates to MCP', step: 4 },
  ],
  steps: [
    {
      short: 'Walls',
      chapter: 'problem',
      title: 'Agents behind walls',
      body: [
        `Your travel agent needs a hotel, a flight and a car. Each vendor runs its own agent, with its own tools, data and API.`,
        `Without a standard, you write custom integration code for every vendor — and they each work differently.`,
        `Google introduced the A2A protocol in April 2025. It is now governed under the Linux Foundation, in the Agentic AI Foundation alongside MCP.`,
      ],
      metrics: { Agents: 4, 'Task state': '—', 'Shared internals': '—' },
      scene: {
        nodes: {
          yours: agent(170, 270, 'needs a hotel', { label: 'Your agent' }),
          h1: remote(720, 110, 'Hotel agent', 'vendor A'),
          h2: remote(720, 270, 'Airline agent', 'vendor B'),
          h3: remote(720, 430, 'Car agent', 'vendor C'),
        },
        links: [['yours', 'h1', { dashed: true, label: '?' }], ['yours', 'h2', { dashed: true, label: '?' }], ['yours', 'h3', { dashed: true, label: '?' }]],
      },
    },
    {
      short: 'Agent cards',
      chapter: 'technique',
      title: 'Agent cards',
      body: [
        `In the <span class="term">A2A</span> (Agent-to-Agent) protocol, each agent publishes an <span class="term">agent card</span> at <code>/.well-known/agent-card.json</code>: a JSON document listing its skills, its capabilities, where to reach it and how to authenticate.`,
        `Your agent reads the card to learn what the other agent can do and how to talk to it.`,
      ],
      changes: ['+ Agent card published by the hotel agent'],
      scene: {
        nodes: {
          card: code(450, 130, 'agent-card.json', ['name: "Hotel agent"', 'skills: [book_room, …]', 'capabilities: streaming', 'securitySchemes: OAuth 2.0']),
          yours: agent(170, 390, 'reads the card', { label: 'Your agent' }),
          theirs: remote(730, 390, 'Hotel agent', 'publishes its card'),
        },
        links: [['theirs', 'card', { dashed: true, label: 'publishes' }], ['yours', 'card', { label: 'reads' }]],
        flows: [{ path: ['card', 'yours'], kind: 'data', rate: 0.4 }],
      },
    },
    {
      short: 'Tasks',
      chapter: 'technique',
      title: 'Tasks, not function calls',
      body: [
        `Your agent sends a <span class="term">task</span>: a message describing what it wants. The remote agent works on it — sometimes for minutes — and streams status updates back.`,
        `When it finishes, it returns <span class="term">artifacts</span>: the results, such as a booking confirmation. A task can also end as failed, canceled or rejected, or pause for authentication. Agents talk over JSON-RPC, gRPC or plain HTTP+JSON.`,
      ],
      changes: ['+ Task sent: "book 2 nights in Pune"'],
      metrics: { 'Task state': 'working' },
      scene: {
        nodes: {
          yours: agent(170, 260, 'sends a task', { label: 'Your agent' }),
          theirs: remote(730, 260, 'Hotel agent', 'works on it'),
          states: code(450, 450, 'Task lifecycle', ['submitted → working →', 'input-required → completed']),
        },
        links: [['yours', 'theirs', { bend: 45, label: 'task' }], ['theirs', 'yours', { bend: 45, label: 'status updates' }]],
        flows: [{ path: ['yours', 'theirs', 'yours'], kind: 'req', rate: 0.4 }],
      },
      predict: {
        q: 'The hotel agent needs to know whether you want breakfast included. What happens in A2A?',
        options: [`The task moves to "input-required" and asks your agent`, 'It guesses', 'The task fails', `It reads your agent's memory`],
        why: 'Tasks can pause for input. Your agent answers — or asks its own user — and the task resumes.',
      },
    },
    {
      short: 'Input required',
      chapter: 'technique',
      title: 'When the other agent needs more',
      body: [
        `The task pauses in the <code>input-required</code> state with a question. Your agent asks its user, sends the answer, and the hotel agent finishes the booking.`,
        `This back-and-forth is what makes A2A different from a plain API call.`,
      ],
      changes: ['~ Task: input-required → completed', '+ Artifact: booking confirmation'],
      metrics: { 'Task state': 'completed' },
      scene: {
        nodes: {
          user: user(170, 100, '"Yes, please"'),
          yours: agent(170, 300, 'relays the question', { label: 'Your agent' }),
          theirs: remote(730, 300, 'Hotel agent', 'resumes the task'),
          result: box(730, 460, 'Booking', 'confirmation #H-221', 'green', 'doc'),
        },
        links: [['theirs', 'yours', { bend: 45, label: '"Breakfast included?"' }], ['yours', 'theirs', { bend: 45, label: '"Yes"' }], ['user', 'yours'], ['theirs', 'result']],
        flows: [{ path: ['theirs', 'yours', 'theirs', 'result'], kind: 'req', rate: 0.35 }],
      },
    },
    {
      short: 'Opaque',
      chapter: 'tradeoff',
      title: 'Opaque by design',
      body: [
        `The remote agent's prompts, tools and data stay private. You see only its card, its messages and its artifacts.`,
        `That protects both companies, but it means you have to trust — and verify — what comes back.`,
      ],
      callout: { kind: 'tip', text: `MCP connects an agent to tools and data. A2A connects an agent to other agents. Many systems use both.` },
      metrics: { 'Shared internals': 'none' },
      scene: {
        nodes: {
          yours: agent(170, 230, 'sees messages only', { label: 'Your agent' }),
          theirs: remote(720, 230, 'Hotel agent', 'public interface'),
          inside: store(720, 430, 'Their tools & data', 'not visible', { state: 'dim', tone: 'sand' }),
        },
        links: [['yours', 'theirs', { label: 'A2A' }], ['theirs', 'inside', { dashed: true }]],
        flows: [{ path: ['yours', 'theirs', 'yours'], kind: 'req', rate: 0.35 }],
      },
      predict: {
        q: 'Your agent needs to read files from your own Google Drive. Which protocol fits?',
        options: ['MCP — it connects an agent to tools and data', 'A2A — it connects agents to agents', 'Neither', 'Both are required'],
        why: 'Drive is a data source, not another agent. MCP is the standard way to connect it.',
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `Agents publish cards describing their skills, endpoint and authentication.`,
        `They exchange tasks that can run for a while, stream status, ask for input and return artifacts.`,
        `Each side's internals stay private. Use MCP for tools and data, and A2A for other agents.`,
      ],
      callout: { kind: 'recap', text: `A2A lets agents collaborate like companies do: through a clear interface, not by sharing their insides.` },
      scene: {
        nodes: {
          planner: agent(170, 270, 'plans the trip', { label: 'Trip planner' }),
          h1: remote(720, 110, 'Hotel agent', 'booked'),
          h2: remote(720, 270, 'Airline agent', 'booked'),
          h3: remote(720, 430, 'Car agent', 'booked'),
        },
        links: [['planner', 'h1'], ['planner', 'h2'], ['planner', 'h3']],
        flows: ['h1', 'h2', 'h3'].map((h) => ({ path: ['planner', h, 'planner'], kind: 'req', rate: 0.3 })),
      },
    },
  ],
  sources: [
    { t: "A2A protocol specification", u: "https://a2a-protocol.org/latest/specification/" },
    { t: "Agentic AI Foundation: A2A v1.0 builder's guide, part 1", u: "https://aaif.io/blog/a2a-v1-0-a-builder-s-guide-part-1-discovery-tasks-and-clients" },
    { t: "Google: Announcing the Agent2Agent protocol", u: "https://developers.googleblog.com/en/a2a-a-new-era-of-agent-interoperability/" },
  ],
  quiz: [
    {
      q: 'What does an agent card describe?',
      options: [`An agent's skills, endpoint and authentication`, `The agent's model weights`, `A user's preferences`, `A tool's source code`],
      why: 'It is how other agents discover what this agent can do and how to reach it.',
    },
    {
      q: 'How does A2A differ from MCP?',
      options: ['A2A connects agents to agents; MCP connects agents to tools and data', 'They are the same thing', 'A2A replaces HTTP', 'MCP is only for images'],
      why: 'They solve different connection problems and are often used together.',
    },
    {
      q: 'A remote agent needs a missing detail mid-task. Which state does the task enter?',
      options: ['input-required', 'failed', 'deleted', 'completed'],
      why: 'The task pauses until the requesting side supplies the answer.',
    },
    {
      q: 'Why are remote agents opaque?',
      options: ['Each side keeps its prompts, tools and data private', 'A2A forbids messages', 'To save tokens', 'Agents have no internals'],
      why: 'Companies can cooperate without exposing how their agents work.',
    },
  ],
};
