import { box, user, agent, tool, code } from './nodes.js';

export default {
  id: 'evals',
  title: 'Evaluating Agents',
  summary: 'Replacing "it worked when I tried it" with a test set, graders and a number you can trust.',
  minutes: 10,
  level: 'advanced',
  metrics: ['Test cases', 'Pass rate', 'Confidence'],
  goals: [
    { text: 'Why trying it by hand is not enough', step: 0 },
    { text: 'Building a test set', step: 1 },
    { text: 'Code graders and LLM judges', step: 2 },
    { text: 'Grading the path, not just the answer', step: 4 },
  ],
  steps: [
    {
      short: 'By hand',
      chapter: 'problem',
      title: '"It worked when I tried it"',
      body: [
        `Agents are non-deterministic and the space of possible inputs is huge. Trying three examples by hand misses most failures.`,
        `Worse, every prompt tweak can quietly fix one case and break two others.`,
      ],
      metrics: { 'Test cases': 3, 'Pass rate': '?', Confidence: 'low' },
      scene: {
        nodes: {
          you: user(150, 270, 'tried 3 prompts', { label: 'You' }),
          agent: agent(450, 270, '"looks good"'),
          prod: box(760, 270, 'Production', 'fails 1 in 8 users', 'sand', 'globe', { state: 'bad' }),
        },
        links: [['you', 'agent'], ['agent', 'prod']],
        flows: [{ path: ['you', 'agent', 'prod'], kind: 'bad', rate: 0.45 }],
      },
    },
    {
      short: 'Test set',
      chapter: 'technique',
      title: 'Build a test set',
      body: [
        `Collect realistic inputs: common cases, edge cases and past failures. For each one, write down what a good outcome looks like.`,
        `Start with 20–50 cases. Add one every time you find a bug.`,
      ],
      changes: ['+ Eval set: 120 cases'],
      metrics: { 'Test cases': 120 },
      scene: {
        nodes: {
          cases: code(210, 270, 'eval set · 120 cases', ['- refund within 30 days', '- refund after 60 days', '- order not found', '- angry customer', '- non-English request']),
          agent: agent(540, 270, 'runs every case'),
          res: box(790, 270, 'Results', 'one per case', 'green', 'doc'),
        },
        links: [['cases', 'agent'], ['agent', 'res']],
        flows: [{ path: ['cases', 'agent', 'res'], kind: 'data', rate: 0.8 }],
      },
    },
    {
      short: 'Graders',
      chapter: 'technique',
      title: 'Grade the outputs',
      body: [
        `Grade with code wherever you can: was the right tool called? Is the JSON valid? Is the number right?`,
        `For fuzzy qualities — tone, helpfulness — use an <span class="term">LLM judge</span> with a clear rubric, and spot-check it against human ratings.`,
      ],
      callout: { kind: 'warn', text: `Here the code check catches a real bug: day 45 is outside the 30-day refund window.` },
      changes: ['+ Code check: refund rule', '+ LLM judge: tone rubric'],
      metrics: { 'Pass rate': '82%' },
      scene: {
        nodes: {
          out: code(170, 270, 'Agent output', ['"Refund approved for', 'order #77 (day 45)."']),
          g1: tool(490, 130, 'Code check', 'refund rule correct?', { state: 'bad' }),
          g2: box(490, 410, 'LLM judge', 'tone: polite? (rubric)', 'violet', 'model', { state: 'ok' }),
          score: box(790, 270, 'Score', '1 of 2 checks pass', 'green', 'doc'),
        },
        links: [['out', 'g1'], ['out', 'g2'], ['g1', 'score'], ['g2', 'score']],
        flows: [{ path: ['out', 'g1', 'score'], kind: 'bad', rate: 0.35 }, { path: ['out', 'g2', 'score'], kind: 'res', rate: 0.35 }],
      },
      predict: {
        q: 'You changed the prompt and the pass rate went from 82% to 85% on 40 cases. Is that a real improvement?',
        options: ['Not necessarily — that is within noise; run more cases or repeat runs', 'Yes, 3 points is clearly better', `No — prompts can't change pass rates`, 'Only if the temperature is 0'],
        why: 'With 40 cases, one case is worth 2.5 points, and the standard error of an 83% pass rate is about 6 points. Repeat runs or grow the set before trusting a small gain.',
      },
    },
    {
      short: 'Every change',
      chapter: 'technique',
      title: 'Run evals on every change',
      body: [
        `Treat evals like tests: run the suite whenever a prompt, model or tool changes, and compare with the last version before you ship.`,
        `Regressions show up in the numbers before users ever see them.`,
      ],
      changes: ['+ Eval run in CI', '~ v13 regression caught before release'],
      metrics: { 'Pass rate': '88%', Confidence: 'measured' },
      scene: {
        nodes: {
          change: box(130, 270, 'Prompt change', undefined, 'sand', 'doc'),
          ci: box(400, 270, 'CI eval run', '120 cases × 3', 'blue', 'cpu'),
          dash: { type: 'bars', x: 720, y: 270, w: 290, label: 'Pass rate by version', items: [['v12', 0.82, '82%'], ['v13', 0.79, '79% ✗'], ['v14', 0.88, '88%']] },
        },
        links: [['change', 'ci'], ['ci', 'dash']],
        flows: [{ path: ['change', 'ci', 'dash'], kind: 'data', rate: 0.5 }],
      },
    },
    {
      short: 'Trajectory',
      chapter: 'technique',
      title: 'Grade the path, not just the answer',
      body: [
        `For agents, the final answer isn't everything. Check the <span class="term">trajectory</span>: did it use the right tools, in a sensible order, avoid forbidden actions, and stay within its budget of steps and cost?`,
      ],
      callout: { kind: 'tip', text: `Turn real production traces (next lesson) into new test cases. Real failures make the best evals.` },
      scene: {
        nodes: {
          traj: code(240, 270, 'Trajectory', ['1 search_orders("77")', '2 get_policy()', '3 issue_refund(77)', '4 reply → customer']),
          checks: code(640, 270, 'Checks', ['✓ looked up policy first', '✗ refunded outside window', '✓ 4 steps (budget 8)']),
        },
        links: [['traj', 'checks', { label: 'graded' }]],
        flows: [{ path: ['traj', 'checks'], kind: 'data', rate: 0.5 }],
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `Build a test set from real and edge cases, and keep growing it from failures.`,
        `Grade with code where possible and an LLM judge with a rubric where not. Check trajectories as well as answers.`,
        `Run the suite on every change, and be wary of small differences on small sets.`,
      ],
      callout: { kind: 'recap', text: `If you can't measure it, you can't improve it — or know when you broke it.` },
      scene: {
        nodes: {
          cases: box(450, 90, 'Test set', 'real + edge cases', 'green', 'doc'),
          agent: agent(760, 300, 'runs them'),
          grade: box(450, 460, 'Graders', 'code + LLM judge', 'violet', 'search'),
          fix: box(140, 300, 'Fix', 'prompt, tools, model', 'sand', 'tool'),
        },
        links: [['cases', 'agent'], ['agent', 'grade'], ['grade', 'fix'], ['fix', 'cases']],
        flows: [{ path: ['cases', 'agent', 'grade', 'fix', 'cases'], kind: 'data', rate: 0.4 }],
      },
    },
  ],
  sources: [
    { t: "Claude docs: Define success criteria and build evaluations", u: "https://platform.claude.com/docs/en/test-and-evaluate/develop-tests" },
    { t: "Zheng et al. 2023, Judging LLM-as-a-Judge (arXiv 2306.05685)", u: "https://arxiv.org/abs/2306.05685" },
    { t: "Miller 2024, Adding Error Bars to Evals (arXiv 2411.00640)", u: "https://arxiv.org/abs/2411.00640" },
    { t: "OpenAI docs: Evals", u: "https://developers.openai.com/api/docs/guides/evals" },
  ],
  quiz: [
    {
      q: 'Why are manual spot-checks not enough for agents?',
      options: ['Outputs vary and the space of inputs is huge', `Agents can't be tested`, 'Spot-checks are too expensive', 'Models forbid testing'],
      why: 'A handful of tries cannot represent thousands of real conversations.',
    },
    {
      q: 'When should you grade with code rather than an LLM judge?',
      options: ['Whenever the check is objective: values, tool calls, format', 'Never', 'Only for tone', 'Only in production'],
      why: 'Code is exact, cheap and consistent. Save judges for subjective qualities.',
    },
    {
      q: 'A 3-point gain on 40 cases from a single run is…',
      options: ['Possibly noise — use more cases or repeated runs', 'Definitely significant', 'Always a regression', 'Impossible'],
      why: 'Small samples of non-deterministic systems swing by several points.',
    },
    {
      q: 'What does trajectory evaluation check?',
      options: ['The steps and tool calls the agent took, not just the answer', 'Only the token count', 'The font of the answer', `The model's training data`],
      why: 'A right answer reached by a forbidden action is still a failure.',
    },
  ],
};
