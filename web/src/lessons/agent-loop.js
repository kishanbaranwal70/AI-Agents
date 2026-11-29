import { box, agent, tool, note, code, meter } from './nodes.js';

const think = (x, y) => box(x, y, 'Think', 'decide the next step', 'violet', 'model');
const act = (x, y) => box(x, y, 'Act', 'call a tool', 'orange', 'tool');
const observe = (x, y) => box(x, y, 'Observe', 'read the result', 'green', 'doc');

export default {
  id: 'agent-loop',
  title: 'The Agent Loop',
  summary: 'An LLM, some tools and a loop: how agents work through tasks nobody scripted.',
  minutes: 12,
  level: 'intermediate',
  metrics: ['Iterations', 'Tool calls', 'Context used', 'Status'],
  goals: [
    { text: 'What turns an LLM into an agent', step: 0 },
    { text: 'Think, act, observe — on a real task', step: 1 },
    { text: 'How the loop ends, and the limits it needs', step: 4 },
    { text: 'When a plain workflow is the better choice', step: 6 },
  ],
  steps: [
    {
      short: 'A loop',
      chapter: 'insight',
      title: 'From one call to a loop',
      body: [
        `In the last lessons, one question needed one tool call. Real tasks need many — and you can't know in advance which ones.`,
        `An <span class="term">agent</span> is an LLM using tools in a loop: it decides the next step, sees the result, and decides again, until the job is done.`,
      ],
      callout: { kind: 'insight', text: `The loop is the whole trick. Same model, same tools — but now the model chooses the path.` },
      metrics: { Iterations: 0, 'Tool calls': 0, 'Context used': '2%', Status: 'starting' },
      scene: {
        nodes: {
          goal: box(130, 270, 'Goal', '"Fix the failing tests"', 'sand', 'user'),
          agent: agent(450, 270, 'LLM + tools + loop'),
          tools: tool(770, 270, 'Tools', 'tests, files, shell'),
        },
        links: [['goal', 'agent'], ['agent', 'tools', { bend: 45 }], ['tools', 'agent', { bend: 45 }]],
        flows: [{ path: ['goal', 'agent'], kind: 'req', rate: 0.3 }, { path: ['agent', 'tools', 'agent'], kind: 'tool', rate: 0.6 }],
      },
    },
    {
      short: 'Think, act, observe',
      chapter: 'technique',
      title: 'Think, act, observe',
      body: [
        `Each iteration has three beats. <b>Think</b>: given the goal and everything so far, what's next? <b>Act</b>: call a tool. <b>Observe</b>: the result is added to the context.`,
        `This pattern is often called <span class="term">ReAct</span> (reason + act).`,
      ],
      callout: { kind: 'tip', text: `Models that reason before acting — "thinking" or "extended thinking" modes — pick better next steps, at the cost of extra tokens.` },
      scene: {
        nodes: {
          think: think(450, 110),
          act: act(720, 390),
          obs: observe(180, 390),
          n: note(450, 300, 'repeat until done'),
        },
        links: [['think', 'act'], ['act', 'obs'], ['obs', 'think']],
        flows: [{ path: ['think', 'act', 'obs', 'think'], kind: 'tool', rate: 0.5 }],
      },
    },
    {
      short: 'Iteration 1',
      chapter: 'technique',
      title: 'Iteration 1: look around',
      body: [
        `Goal: "Fix the failing tests." The agent doesn't know which tests fail, so its first step is to find out: <code>run_tests()</code>.`,
        `The output comes back as an observation: one failure, a rounding error in the tax calculation.`,
      ],
      changes: ['+ run_tests()', '+ Observation: 1 failing test'],
      metrics: { Iterations: 1, 'Tool calls': 1, 'Context used': '6%', Status: 'working' },
      scene: {
        nodes: {
          agent: agent(160, 270, '"Which tests fail?"'),
          run: tool(520, 120, 'run_tests', 'whole suite'),
          obs: code(570, 380, 'Observation', ['FAILED test_tax_rounding', '  expected 10.35, got 10.34', '2 passed, 1 failed']),
        },
        links: [['agent', 'run'], ['run', 'obs', { dashed: true }], ['obs', 'agent']],
        flows: [{ path: ['agent', 'run', 'obs', 'agent'], kind: 'tool', rate: 0.5 }],
      },
    },
    {
      short: 'Iterations 2–4',
      chapter: 'technique',
      title: 'Iterations 2–4: work the problem',
      body: [
        `It reads the code, spots the rounding bug, edits the file and re-runs the tests. Each result shapes the next step — nobody scripted this order.`,
        `All tests pass.`,
      ],
      changes: ['+ read_file tax.py', '+ edit_file tax.py', '~ run_tests: 3 passed'],
      metrics: { Iterations: 4, 'Tool calls': 4, 'Context used': '18%' },
      scene: {
        nodes: {
          agent: agent(150, 270, 'follows the evidence'),
          read: tool(450, 110, 'read_file', 'tax.py'),
          edit: tool(450, 270, 'edit_file', 'fix rounding'),
          test: tool(450, 430, 'run_tests', '3 passed', { state: 'ok' }),
          log: code(745, 270, 'Agent log', ['1 run_tests → 1 failed', '2 read_file tax.py', '3 edit_file tax.py', '4 run_tests → 3 passed']),
        },
        links: [['agent', 'read'], ['agent', 'edit'], ['agent', 'test']],
        flows: [
          { path: ['agent', 'read', 'agent'], kind: 'tool', rate: 0.35 },
          { path: ['agent', 'edit', 'agent'], kind: 'tool', rate: 0.35 },
          { path: ['agent', 'test', 'agent'], kind: 'tool', rate: 0.35 },
        ],
      },
      predict: {
        q: 'The tests pass. What ends the loop?',
        options: [
          `The model replies without asking for a tool — it decides it's done`,
          'The loop always runs a fixed number of times',
          'The test tool returns an empty string',
          'The user closes the tab',
        ],
        why: `Your loop runs until the model's response contains no tool calls. That final message is the answer: "Fixed the rounding in tax.py; all tests pass."`,
      },
    },
    {
      short: 'Stopping',
      chapter: 'technique',
      title: 'Knowing when to stop',
      body: [
        `The loop ends when the model answers without requesting a tool. That message goes back to the user.`,
        `But a confused agent can loop for ever — retrying the same failing command and burning tokens. Always add hard limits on iterations, cost and time.`,
      ],
      callout: { kind: 'warn', text: `Agents need a budget the model can't overrule. When a limit is hit, stop and report what was done so far.` },
      changes: ['+ Final answer, no tool call', '+ Safety limits in your loop code'],
      metrics: { Status: 'done' },
      scene: {
        nodes: {
          agent: agent(190, 250, 'replies with no tool call', { state: 'ok' }),
          done: box(560, 250, 'Done', '"Fixed rounding in tax.py"', 'green', 'doc'),
          guard: code(560, 430, 'Safety limits', ['max_iterations = 25', 'max_cost = $2.00', 'timeout = 10 min']),
        },
        links: [['agent', 'done'], ['guard', 'agent', { dashed: true, label: 'or stop here' }]],
        flows: [{ path: ['agent', 'done'], kind: 'res', rate: 0.5 }],
      },
      predict: {
        q: 'Each iteration resends the whole transcript. After 30 iterations with large tool outputs, what is most likely to go wrong?',
        options: [
          'The context fills up: cost rises and the model loses track of the goal',
          'The model gets faster',
          'The tools stop responding',
          'Nothing — agents have unlimited memory',
        ],
        why: 'Every observation stays in the context. Big logs and whole files crowd out the goal and make each step slower and pricier.',
      },
    },
    {
      short: 'Context growth',
      chapter: 'tradeoff',
      title: 'The context grows every turn',
      body: [
        `Every observation stays in the context. After 30 iterations of full test logs and whole files, the window is nearly full.`,
        `Costs climb, each step slows down, and the original goal is buried under noise.`,
      ],
      callout: { kind: 'tip', text: `Trim tool outputs (the last 50 lines of a log, not 5,000), let the agent keep a short notes file, and compact old turns.` },
      metrics: { Iterations: 30, 'Tool calls': 30, 'Context used': '95%', Status: 'struggling' },
      scene: {
        nodes: {
          win: meter(450, 170, 'Context after 30 iterations', '200k', [['Goal + system', 0.05, 'violet'], ['Tool outputs', 0.72, 'orange'], ['Reasoning', 0.18, 'sand']], 640),
          agent: agent(450, 400, 'losing track of the goal', { state: 'bad' }),
        },
        links: [['win', 'agent']],
        flows: [{ path: ['win', 'agent'], kind: 'data', rate: 0.8 }],
      },
    },
    {
      short: 'Workflow?',
      chapter: 'tradeoff',
      title: 'Workflow or agent?',
      body: [
        `Not every task needs an agent. If the steps are known — classify, extract, reply — a fixed <span class="term">workflow</span> of LLM calls is cheaper, faster and easier to test.`,
        `Use an agent when the path depends on what it finds along the way: debugging, research, open-ended tasks.`,
      ],
      callout: { kind: 'tradeoff', text: `Start with the simplest thing that works: one call, then a workflow, and an agent only when you need its flexibility.` },
      scene: {
        nodes: {
          n1: note(450, 55, 'Workflow — the steps are fixed in code'),
          w1: box(150, 140, 'Classify', 'LLM call 1', 'violet', 'model'),
          w2: box(450, 140, 'Extract', 'LLM call 2', 'violet', 'model'),
          w3: box(750, 140, 'Reply', 'LLM call 3', 'violet', 'model'),
          n2: note(450, 300, 'Agent — the model picks the path'),
          ag: agent(260, 410, 'chooses each step'),
          tl: tool(640, 410, 'Tools', 'used as needed'),
        },
        links: [['w1', 'w2'], ['w2', 'w3'], ['ag', 'tl', { bend: 40 }], ['tl', 'ag', { bend: 40 }]],
        flows: [{ path: ['w1', 'w2', 'w3'], kind: 'req', rate: 0.5 }, { path: ['ag', 'tl', 'ag'], kind: 'tool', rate: 0.6 }],
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `An agent loops: think, act (call a tool), observe the result — until it replies without calling a tool.`,
        `Your loop code enforces limits on iterations, cost and time, and keeps the context lean.`,
        `If the steps are known in advance, a workflow is usually the better tool.`,
      ],
      callout: { kind: 'recap', text: `Agent = model + tools + loop + limits.` },
      scene: {
        nodes: {
          think: think(450, 110),
          act: act(720, 380),
          obs: observe(180, 380),
          n: note(450, 500, '+ limits: iterations, cost, time'),
        },
        links: [['think', 'act'], ['act', 'obs'], ['obs', 'think']],
        flows: [{ path: ['think', 'act', 'obs', 'think'], kind: 'tool', rate: 0.5 }],
      },
    },
  ],
  sources: [
    { t: "Yao et al. 2022, ReAct (arXiv 2210.03629)", u: "https://arxiv.org/abs/2210.03629" },
    { t: "Anthropic: Building effective agents", u: "https://www.anthropic.com/research/building-effective-agents" },
    { t: "OpenAI Agents SDK", u: "https://openai.github.io/openai-agents-python/" },
    { t: "Claude Agent SDK overview", u: "https://code.claude.com/docs/en/agent-sdk/overview" },
    { t: "Google Agent Development Kit (ADK)", u: "https://adk.dev/" },
  ],
  quiz: [
    {
      q: 'What makes something an agent rather than a single LLM call?',
      options: ['The model decides its next step in a loop, using tools, until done', 'It uses a bigger model', 'It has a system prompt', 'It streams its output'],
      why: 'The defining feature is the loop in which the model chooses actions based on what it observes.',
    },
    {
      q: 'How does a typical agent loop know the task is finished?',
      options: ['The model returns a response with no tool calls', 'A tool returns "done"', 'After exactly 10 iterations', 'When the context window is full'],
      why: 'The model signals completion by answering instead of asking for another tool. Limits are a backstop, not the normal exit.',
    },
    {
      q: 'Why set a maximum number of iterations?',
      options: ['A confused agent can loop for ever and burn the budget', 'Models get worse after 10 steps by design', 'APIs reject long conversations', 'To make the output longer'],
      why: 'Agents can get stuck retrying the same thing. A hard limit caps the damage.',
    },
    {
      q: 'You need to turn support emails into tickets: classify, extract fields, create the ticket. What is the best design?',
      options: ['A fixed workflow of LLM calls', 'A fully autonomous agent', 'A team of agents', 'Training a new model'],
      why: 'The steps never change, so a workflow is cheaper, faster and easier to test.',
    },
  ],
};
