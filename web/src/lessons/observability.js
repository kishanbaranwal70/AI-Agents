import { box, user, llm, agent, store, code } from './nodes.js';

export default {
  id: 'observability',
  title: 'Tracing & Observability',
  summary: 'Seeing exactly what your agent did, step by step, so you can debug it and keep it healthy.',
  minutes: 9,
  level: 'advanced',
  metrics: ['Spans', 'Latency', 'Cost'],
  goals: [
    { text: 'Why agents are black boxes without tracing', step: 0 },
    { text: 'Traces and spans', step: 1 },
    { text: 'Finding the failing step', step: 3 },
    { text: 'Dashboards and alerts', step: 4 },
  ],
  steps: [
    {
      short: 'Black box',
      chapter: 'problem',
      title: 'A black box',
      body: [
        `A customer reports a wrong answer. Which tools ran? What did they return? What exactly did the model see?`,
        `Without records, you can only guess — and agents rarely fail the same way twice.`,
      ],
      metrics: { Spans: 0, Latency: '?', Cost: '?' },
      scene: {
        nodes: {
          user: user(140, 270, '"Wrong answer!"', { label: 'Customer' }),
          agent: agent(450, 270, 'did… something'),
          you: user(760, 270, 'no idea why', { label: 'You', state: 'bad' }),
        },
        links: [['user', 'agent'], ['agent', 'you', { dashed: true }]],
        flows: [{ path: ['user', 'agent'], kind: 'bad', rate: 0.4 }],
      },
    },
    {
      short: 'Traces',
      chapter: 'technique',
      title: 'Traces and spans',
      body: [
        `A <span class="term">trace</span> records one request from start to finish. Each step — model call, tool call, retrieval — is a <span class="term">span</span> with its start time, duration, inputs, outputs, tokens and cost.`,
        `Spans nest, so you see both the timeline and the tree. These are the same ideas as in distributed tracing tools such as OpenTelemetry.`,
      ],
      changes: ['+ Trace with 6 spans'],
      metrics: { Spans: 6, Latency: '6.2 s', Cost: '$0.031' },
      scene: {
        nodes: {
          trace: {
            type: 'bars', x: 450, y: 270, w: 620, label: 'Trace #a91f · 6.2 s',
            items: [['agent turn', 1, '6.2 s', 0], ['llm call 1', 0.16, '1.0 s', 0.02], ['search_docs', 0.12, '0.7 s', 0.2], ['llm call 2', 0.26, '1.6 s', 0.33], ['issue_refund', 0.22, '1.4 s', 0.6], ['llm call 3', 0.12, '0.8 s', 0.84]],
          },
        },
        links: [],
      },
    },
    {
      short: 'What to record',
      chapter: 'technique',
      title: 'What to record',
      body: [
        `Record the full prompt and response, tool inputs and outputs, token counts, latency, cost, model version and any errors.`,
        `Then you can replay exactly what the model saw when it went wrong.`,
      ],
      callout: { kind: 'warn', text: `Traces contain user data. Redact secrets and personal details, restrict who can read them, and delete them on a schedule.` },
      scene: {
        nodes: {
          s1: code(250, 270, 'span: llm call 2', ['model: mid-size', 'input: 3.1k tokens', 'output: 240 tokens', 'latency: 1.6 s', 'prompt + response']),
          s2: code(650, 270, 'span: search_docs', ['query: "refund 60 days"', 'results: 3 chunks', 'top score: 0.41 (low)']),
        },
        links: [['s2', 's1', { label: 'feeds' }]],
        flows: [{ path: ['s2', 's1'], kind: 'data', rate: 0.4 }],
      },
      predict: {
        q: 'In the trace, search_docs returned chunks with a low score (0.41) and the model answered anyway. Where is the bug most likely?',
        options: ['Retrieval — the right document was not found', 'The tokenizer', `The model's temperature`, `The customer's browser`],
        why: 'The trace points at the failing span. A low score means retrieval missed the policy; fix that, then add the case to your evals.',
      },
    },
    {
      short: 'Find the bug',
      chapter: 'technique',
      title: 'Find the failing step',
      body: [
        `With the trace open, the cause is clear: retrieval returned the wrong chunks, and the prompt didn't tell the model it could say "I couldn't find that".`,
        `Two fixes: better retrieval, and permission to admit gaps.`,
      ],
      callout: { kind: 'tip', text: `Save this trace as an eval case so the bug can never quietly come back.` },
      scene: {
        nodes: {
          q: user(110, 270, '"refund at 60 days?"', { label: 'Question' }),
          ret: box(370, 270, 'search_docs', 'score 0.41: weak', 'orange', 'search', { state: 'bad' }),
          llm: llm(620, 270, 'answers anyway'),
          ans: box(805, 270, 'Answer', 'wrong policy', 'sand', 'doc', { state: 'bad' }),
        },
        links: [['q', 'ret'], ['ret', 'llm'], ['llm', 'ans']],
        flows: [{ path: ['q', 'ret', 'llm', 'ans'], kind: 'bad', rate: 0.45 }],
      },
    },
    {
      short: 'Dashboards',
      chapter: 'technique',
      title: 'Dashboards and alerts',
      body: [
        `Aggregate traces into metrics: latency percentiles, cost per conversation, tool error rates, loop counts and user feedback.`,
        `Alert when they jump. Here a tool started failing on Wednesday, and agents retried it in loops.`,
      ],
      changes: ['+ p95 latency and cost dashboards', '+ Alert on Wednesday spike'],
      metrics: { Latency: 'p95 7.2 s', Cost: '$0.11 / chat' },
      scene: {
        nodes: {
          lat: { type: 'bars', x: 250, y: 170, w: 340, label: 'p95 latency by day', items: [['Mon', 0.4, '3.1 s'], ['Tue', 0.42, '3.3 s'], ['Wed', 0.9, '7.2 s']] },
          cost: { type: 'bars', x: 650, y: 170, w: 340, label: 'Cost per conversation', items: [['Mon', 0.3, '$0.04'], ['Tue', 0.32, '$0.04'], ['Wed', 0.85, '$0.11']] },
          alert: box(450, 420, 'Alert', 'Wed: tool retry loops', 'amber', 'doc', { state: 'hot' }),
        },
        links: [['lat', 'alert'], ['cost', 'alert']],
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `Trace every request: each model and tool call becomes a span with inputs, outputs, timing and cost.`,
        `Use traces to find the failing step, then turn the failure into an eval case.`,
        `Aggregate into dashboards and alerts — and treat traces as sensitive data.`,
      ],
      callout: { kind: 'recap', text: `You can't fix what you can't see. Trace everything, alert on what matters.` },
      scene: {
        nodes: {
          agent: agent(150, 270, 'emits spans'),
          store: store(450, 270, 'Trace store', 'every step recorded'),
          dash: box(760, 130, 'Dashboards', 'latency, cost, errors', 'blue', 'app'),
          evals: box(760, 410, 'Eval set', 'failures → tests', 'green', 'doc'),
        },
        links: [['agent', 'store'], ['store', 'dash'], ['store', 'evals']],
        flows: [{ path: ['agent', 'store', 'dash'], kind: 'data', rate: 0.45 }, { path: ['agent', 'store', 'evals'], kind: 'data', rate: 0.2 }],
      },
    },
  ],
  sources: [
    { t: "OpenTelemetry: Traces", u: "https://opentelemetry.io/docs/concepts/signals/traces/" },
    { t: "Anthropic: How we built our multi-agent research system", u: "https://www.anthropic.com/research/multi-agent-research-system" },
    { t: "Claude Agent SDK overview", u: "https://code.claude.com/docs/en/agent-sdk/overview" },
  ],
  quiz: [
    {
      q: 'What is a span?',
      options: ['One timed step in a trace, such as a model or tool call', 'A kind of token', `A model's context window`, 'A dashboard'],
      why: 'Spans are the building blocks of a trace.',
    },
    {
      q: 'Why record the exact prompt the model saw?',
      options: ['To replay and debug what actually happened', 'To train a new model straight away', 'It is legally required everywhere', 'To make answers longer'],
      why: 'Most agent bugs come down to what was — or wasn\'t — in the context.',
    },
    {
      q: 'What should you do with sensitive data in traces?',
      options: ['Redact it and restrict access', 'Publish it', 'Ignore it', 'Put it in the system prompt'],
      why: 'Traces are logs of user conversations and deserve the same care.',
    },
    {
      q: 'Agents suddenly cost three times more per conversation. What is a likely cause visible in traces?',
      options: ['A tool failing and the agent retrying it in loops', 'The font changed', 'Users typing faster', 'The tokenizer got cheaper'],
      why: 'Loops multiply model calls, and traces show them immediately.',
    },
  ],
};
