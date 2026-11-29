import { box, user, llm, agent, tool, store, code } from './nodes.js';

const check = (x, y, label, sub, o) => box(x, y, label, sub, 'orange', 'search', o);

export default {
  id: 'guardrails',
  title: 'Guardrails & Human Approval',
  summary: 'Checks around the model that it cannot talk its way past — and knowing when to ask a person.',
  minutes: 9,
  level: 'intermediate',
  metrics: ['Checks', 'Blocked', 'Approvals'],
  goals: [
    { text: 'Why agents need guardrails', step: 0 },
    { text: 'Input and output checks', step: 1 },
    { text: 'Least privilege', step: 3 },
    { text: 'Human approval for risky actions', step: 4 },
  ],
  steps: [
    {
      short: 'Real damage',
      chapter: 'problem',
      title: 'Agents can do real damage',
      body: [
        `Give an agent powerful tools and a misunderstanding — or an injected instruction — becomes real damage: deleted data, emails sent to the wrong people, money spent.`,
        `The model can be wrong, and it can be tricked. Your system has to assume both.`,
      ],
      callout: { kind: 'insight', text: `Guardrails are checks <em>around</em> the model, enforced by your code. The model cannot argue its way past them.` },
      metrics: { Checks: 0, Blocked: 'nothing', Approvals: 0 },
      scene: {
        nodes: {
          agent: agent(160, 270, 'has a raw SQL tool'),
          cmd: code(470, 270, 'Tool call', ['run_sql(', '  "DROP TABLE users"', ')'], { state: 'bad' }),
          db: store(770, 270, 'Production DB', 'users table', { state: 'bad' }),
        },
        links: [['agent', 'cmd'], ['cmd', 'db']],
        flows: [{ path: ['agent', 'cmd', 'db'], kind: 'bad', rate: 0.5 }],
      },
    },
    {
      short: 'Input checks',
      chapter: 'technique',
      title: 'Input guardrails',
      body: [
        `Before the main model runs, a fast check — rules or a small model — screens the request: off-topic asks, abuse, personal data that shouldn't be processed, obvious injection attempts.`,
        `Blocked requests get a polite, fixed reply. The expensive model never sees them.`,
      ],
      changes: ['+ Input check before the main model'],
      metrics: { Checks: 1, Blocked: 'off-topic, abuse' },
      scene: {
        nodes: {
          user: user(130, 270, 'any message'),
          guard: check(420, 270, 'Input check', 'topic, abuse, PII'),
          llm: llm(730, 140, 'main model'),
          block: box(730, 410, 'Blocked', 'polite refusal', 'sand', 'doc', { state: 'bad' }),
        },
        links: [['user', 'guard'], ['guard', 'llm'], ['guard', 'block']],
        flows: [{ path: ['user', 'guard', 'llm'], kind: 'req', rate: 0.6 }, { path: ['user', 'guard', 'block'], kind: 'bad', rate: 0.15 }],
      },
    },
    {
      short: 'Output checks',
      chapter: 'technique',
      title: 'Output guardrails',
      body: [
        `After the model answers, check the output before anyone sees it: personal data that leaked in, policy violations, invalid format, claims without sources.`,
        `Fix what you can automatically — redact the phone number — and block the rest.`,
      ],
      changes: ['+ Output check after the model'],
      metrics: { Checks: 2 },
      scene: {
        nodes: {
          llm: llm(140, 270, 'drafts a reply'),
          check: check(440, 270, 'Output check', 'PII, policy, format'),
          ok: box(760, 140, 'Sent', 'to the user', 'green', 'doc'),
          fix: box(760, 410, 'Rewrite', 'redact phone number', 'sand', 'doc'),
        },
        links: [['llm', 'check'], ['check', 'ok'], ['check', 'fix']],
        flows: [{ path: ['llm', 'check', 'ok'], kind: 'res', rate: 0.6 }, { path: ['llm', 'check', 'fix'], kind: 'bad', rate: 0.15 }],
      },
    },
    {
      short: 'Least privilege',
      chapter: 'technique',
      title: 'Least privilege',
      body: [
        `Give each agent only the tools and permissions its job needs: read-only where possible, limits on amounts, API tokens scoped to one account.`,
        `Then a confused or hijacked agent can only do a little harm.`,
      ],
      callout: { kind: 'tip', text: `Enforce limits in the tool's code ("refund ≤ $50"), not in the prompt. A prompt is a suggestion; code is a guarantee.` },
      changes: ['+ read_orders: read-only', '+ refund: capped at $50', '− delete_user: removed'],
      metrics: { Checks: 3 },
      scene: {
        nodes: {
          agent: agent(150, 270, 'support agent'),
          r1: tool(470, 110, 'read_orders', 'read-only', { state: 'ok' }),
          r2: tool(470, 270, 'refund', 'max $50'),
          r3: tool(470, 430, 'delete_user', 'not granted', { state: 'dim' }),
          cred: code(770, 270, 'Credentials', ['scope: orders:read', '       refunds:≤50', 'no admin access']),
        },
        links: [['agent', 'r1'], ['agent', 'r2'], ['agent', 'r3', { dashed: true }]],
        flows: [{ path: ['agent', 'r1', 'agent'], kind: 'tool', rate: 0.4 }, { path: ['agent', 'r2', 'agent'], kind: 'tool', rate: 0.25 }],
      },
      predict: {
        q: 'The agent wants to issue a $400 refund — above its $50 limit. What should happen?',
        options: ['Pause and ask a person to approve it', 'Issue it — the model decided', 'Quietly cap it at $50', 'Delete the request'],
        why: 'Out-of-policy or risky actions should go to a person, with the details they need to decide quickly.',
      },
    },
    {
      short: 'Approval',
      chapter: 'technique',
      title: 'A human in the loop',
      body: [
        `For irreversible or high-impact actions, the agent stops and asks. Show the person exactly what will happen — "Refund $400 to order #8812" — with approve and reject buttons.`,
        `The agent waits, then continues with the decision. The MCP specification makes the same point for tools: there should always be a human able to deny a tool call.`,
      ],
      callout: { kind: 'tradeoff', text: `Too many approvals and people click "yes" without reading. Save them for actions that really matter.` },
      changes: ['+ Approval step before large refunds'],
      metrics: { Approvals: 1 },
      scene: {
        nodes: {
          agent: agent(150, 270, 'wants: refund $400'),
          queue: box(450, 270, 'Approval', 'waits for a person', 'amber', 'user', { state: 'hot' }),
          human: user(760, 130, 'reviews the details', { label: 'Team lead' }),
          result: box(760, 410, 'Refund sent', 'after approval', 'green', 'doc'),
        },
        links: [['agent', 'queue'], ['queue', 'human'], ['human', 'result']],
        flows: [{ path: ['agent', 'queue', 'human', 'result'], kind: 'req', rate: 0.35 }],
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `Check inputs before the model and outputs after it.`,
        `Give agents the least privilege that works, and enforce limits in code.`,
        `Route irreversible or out-of-policy actions to a human — but only those, so approvals stay meaningful.`,
      ],
      callout: { kind: 'recap', text: `Layers, not a single wall: each guardrail catches what the others miss.` },
      scene: {
        nodes: {
          u: user(110, 200, 'asks'),
          in: check(320, 200, 'Input check'),
          ag: agent(540, 200, 'scoped tools'),
          out: check(770, 200, 'Output check'),
          hum: user(540, 420, 'approves risky steps', { label: 'Human' }),
        },
        links: [['u', 'in'], ['in', 'ag'], ['ag', 'out'], ['ag', 'hum', { dashed: true }]],
        flows: [{ path: ['u', 'in', 'ag', 'out'], kind: 'req', rate: 0.45 }],
      },
    },
  ],
  sources: [
    { t: "MCP specification: Tools (human in the loop)", u: "https://modelcontextprotocol.io/specification/latest/server/tools" },
    { t: "OWASP Top 10 for LLM applications", u: "https://genai.owasp.org/llm-top-10/" },
    { t: "Anthropic: Building effective agents", u: "https://www.anthropic.com/research/building-effective-agents" },
    { t: "Claude docs: Mitigate jailbreaks and prompt injections", u: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks" },
    { t: "NIST AI Risk Management Framework", u: "https://www.nist.gov/itl/ai-risk-management-framework" },
  ],
  quiz: [
    {
      q: 'Where must a refund limit be enforced to be reliable?',
      options: ['In the tool code', 'In the system prompt', 'In the user message', 'In the temperature'],
      why: 'Code cannot be talked out of a limit. Prompts can.',
    },
    {
      q: 'What does least privilege mean for agents?',
      options: ['Only the tools and permissions the task needs', 'Admin access, to be safe', 'The smallest model', 'Short prompts'],
      why: 'Less access means less damage when something goes wrong.',
    },
    {
      q: 'Which action most clearly needs human approval?',
      options: ['Wiring money to a new account', 'Reading a public FAQ', 'Summarising a document', 'Searching the web'],
      why: 'It is irreversible and high-impact.',
    },
    {
      q: 'What does an output guardrail catch?',
      options: [`Problems in the model's reply before the user sees it`, 'Slow API calls', 'Errors in the training data', 'Tokenizer bugs'],
      why: 'Output checks screen for leaks, policy violations and bad formats.',
    },
  ],
};
