import { box, agent, tool, note, code } from './nodes.js';

export default {
  id: 'planning',
  title: 'Planning & Reflection',
  summary: 'How agents stay on track through long tasks: plan first, track progress, check their own work.',
  minutes: 9,
  level: 'intermediate',
  metrics: ['Plan steps', 'Done', 'Revisions'],
  goals: [
    { text: 'Why big tasks derail a purely reactive loop', step: 0 },
    { text: 'Writing and tracking a plan', step: 1 },
    { text: 'Replanning when reality changes', step: 3 },
    { text: 'Checking the work with real signals', step: 4 },
  ],
  steps: [
    {
      short: 'No plan',
      chapter: 'problem',
      title: 'Diving in without a plan',
      body: [
        `Given "migrate the app to v2 of the library", a purely reactive agent starts editing the first file it sees, then the next, then the next.`,
        `Twenty steps later it has lost the thread: half the modules are migrated, the tests fail and nobody knows what's left.`,
      ],
      metrics: { 'Plan steps': 0, Done: '?', Revisions: 0 },
      scene: {
        nodes: {
          task: box(140, 270, 'Task', '"Migrate the app to v2"', 'sand', 'user'),
          agent: agent(450, 270, 'edits file after file', { state: 'bad' }),
          res: code(760, 270, 'Result', ['14 files changed', 'tests: 9 failing', 'half migrated']),
        },
        links: [['task', 'agent'], ['agent', 'res']],
        flows: [{ path: ['task', 'agent', 'res'], kind: 'bad', rate: 0.5 }],
      },
    },
    {
      short: 'Plan first',
      chapter: 'technique',
      title: 'Plan first',
      body: [
        `Ask the agent to write a plan before acting: a short checklist of steps. Then it works through the list one item at a time.`,
        `Writing the plan forces it to look around first — which files use the old API, what tests exist — before changing anything.`,
      ],
      callout: { kind: 'tip', text: `Keep the plan in a file or a todo tool, not only in the conversation. It survives compaction, and you can read it too.` },
      changes: ['+ A 5-step plan'],
      metrics: { 'Plan steps': 5, Done: 0 },
      scene: {
        nodes: {
          agent: agent(150, 270, 'writes a plan first'),
          plan: code(460, 270, 'Plan', ['1. find v1 API uses', '2. update imports', '3. migrate each module', '4. run tests', '5. update docs']),
          exec: tool(770, 270, 'Execute', 'one step at a time'),
        },
        links: [['agent', 'plan'], ['plan', 'exec']],
        flows: [{ path: ['agent', 'plan', 'exec'], kind: 'data', rate: 0.45 }],
      },
    },
    {
      short: 'Track',
      chapter: 'technique',
      title: 'Track progress',
      body: [
        `As it works, the agent ticks items off and marks what it is doing now. At any moment you — and the agent — can see where it stands.`,
        `If the session is interrupted or the context is compacted, the plan says exactly where to resume.`,
      ],
      changes: ['~ Steps 1–2 done', '~ Step 3 in progress'],
      metrics: { Done: 2 },
      scene: {
        nodes: {
          plan: code(300, 270, 'Plan', ['✓ find v1 API uses', '✓ update imports', '▶ migrate each module', '· run tests', '· update docs']),
          agent: agent(680, 270, 'on step 3 of 5'),
        },
        links: [['agent', 'plan', { bend: 40, label: 'reads' }], ['plan', 'agent', { bend: 40, label: 'ticks off' }]],
        flows: [{ path: ['agent', 'plan', 'agent'], kind: 'data', rate: 0.45 }],
      },
      predict: {
        q: `While migrating, the agent finds a module that uses an API the plan didn't anticipate. What should it do?`,
        options: ['Update the plan, then continue', 'Ignore it and stick to the plan', 'Delete the module', 'Start the whole task again'],
        why: 'A plan is a hypothesis. Good agents revise it when reality disagrees, rather than forcing the old plan through.',
      },
    },
    {
      short: 'Replan',
      chapter: 'technique',
      title: 'Replan when reality changes',
      body: [
        `The agent discovers a legacy auth module with its own copy of the old API. It adds a step, reorders the rest, and carries on.`,
        `Plans that adapt beat plans that are perfect on paper.`,
      ],
      changes: ['+ Step 3a: migrate the auth module', '~ Plan v1 → v2'],
      metrics: { 'Plan steps': 6, Revisions: 1 },
      scene: {
        nodes: {
          v1: code(170, 270, 'Plan v1', ['3. migrate modules', '4. run tests', '5. update docs']),
          surprise: box(450, 110, 'Surprise', 'legacy auth module', 'amber', 'doc', { state: 'hot' }),
          v2: code(730, 270, 'Plan v2', ['3a. migrate auth (new)', '3b. migrate the rest', '4. run tests', '5. update docs']),
        },
        links: [['v1', 'v2', { label: 'revise' }], ['surprise', 'v2', { dashed: true }]],
        flows: [{ path: ['v1', 'v2'], kind: 'data', rate: 0.4 }],
      },
    },
    {
      short: 'Reflect',
      chapter: 'technique',
      title: 'Reflect: check your own work',
      body: [
        `Before declaring victory, the agent checks its result against the goal. The best checks are <b>external</b>: tests, type checkers, linters, or a second model acting as reviewer.`,
        `Only when the checks pass does it report "done". Research backs this up: models often fail to fix their own reasoning without outside feedback, while feedback from real signals (the Reflexion approach) helps.`,
      ],
      callout: { kind: 'insight', text: `Objective feedback beats self-critique. A failing test catches what "looks good to me" misses.` },
      changes: ['+ Self-review against the goal', '+ Test run: all passing'],
      metrics: { Done: 6 },
      scene: {
        nodes: {
          agent: agent(150, 270, 'drafts the change'),
          review: box(460, 140, 'Self-review', '"did I meet the goal?"', 'violet', 'search'),
          test: tool(460, 410, 'run_tests', '12 passed', { state: 'ok' }),
          done: box(770, 270, 'Done', 'verified', 'green', 'doc'),
        },
        links: [['agent', 'review'], ['agent', 'test'], ['review', 'done'], ['test', 'done']],
        flows: [{ path: ['agent', 'review', 'done'], kind: 'data', rate: 0.35 }, { path: ['agent', 'test', 'done'], kind: 'res', rate: 0.35 }],
      },
      predict: {
        q: 'Which reflection signal is the most reliable?',
        options: ['Running the test suite', 'Asking the same model "are you sure?"', 'Checking that the answer is long', 'Counting the steps taken'],
        why: 'Objective checks catch real errors. Asking "are you sure?" often just produces confident agreement.',
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `For long tasks, plan first and keep the plan outside the context, where it survives.`,
        `Track progress as you go, and revise the plan when you learn something new.`,
        `Finish by checking the work with real signals — tests beat self-assessment.`,
      ],
      callout: { kind: 'recap', text: `Plan, act, check, revise. Repeat until the checks pass.` },
      scene: {
        nodes: {
          plan: box(450, 100, 'Plan', 'a checklist', 'violet', 'doc'),
          act: box(720, 380, 'Act', 'one step', 'orange', 'tool'),
          check: box(180, 380, 'Check', 'tests, review', 'green', 'search'),
          n: note(450, 290, 'repeat until the checks pass'),
        },
        links: [['plan', 'act'], ['act', 'check'], ['check', 'plan', { label: 'revise' }]],
        flows: [{ path: ['plan', 'act', 'check', 'plan'], kind: 'data', rate: 0.45 }],
      },
    },
  ],
  sources: [
    { t: "Shinn et al. 2023, Reflexion (arXiv 2303.11366)", u: "https://arxiv.org/abs/2303.11366" },
    { t: "Huang et al. 2023, LLMs Cannot Self-Correct Reasoning Yet (arXiv 2310.01798)", u: "https://arxiv.org/abs/2310.01798" },
    { t: "Anthropic: Building effective agents", u: "https://www.anthropic.com/research/building-effective-agents" },
    { t: "Anthropic: Effective context engineering for AI agents", u: "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents" },
  ],
  quiz: [
    {
      q: 'Why write a plan before a large task?',
      options: ['It keeps the agent on track across many steps', 'It makes the model smarter', 'It shrinks the context window', 'APIs require one'],
      why: 'A plan gives the agent — and you — a map of what is done and what is left.',
    },
    {
      q: `Where should a long task's plan live?`,
      options: ['In a file or todo tool the agent updates', 'Only in the conversation', 'In the temperature setting', 'Nowhere — plans slow agents down'],
      why: 'Outside the context it survives compaction and interruptions, and humans can read it.',
    },
    {
      q: 'Reality contradicts the plan. What is the best move?',
      options: ['Revise the plan and continue', 'Follow the plan anyway', 'Abort the task', 'Switch to a bigger model'],
      why: 'Plans should change when new facts appear.',
    },
    {
      q: 'What is the best form of reflection for a coding agent?',
      options: ['Run tests and linters on its change', 'Ask itself "are you sure?" three times', 'Re-read the prompt', 'Raise the temperature'],
      why: 'External, objective checks are far more reliable than self-assessment.',
    },
  ],
};
