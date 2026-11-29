import { box, llm, agent, note, code } from './nodes.js';

export default {
  id: 'computer-use',
  title: 'Computer & Browser Use',
  summary: 'Agents that look at a screen, click and type — for the many systems that have no API.',
  minutes: 8,
  level: 'advanced',
  metrics: ['Actions', 'Screenshots', 'Reliability'],
  goals: [
    { text: 'When there is no API', step: 0 },
    { text: 'The see-then-act loop', step: 1 },
    { text: 'Browser agents and page structure', step: 2 },
    { text: 'Sandboxing and approvals', step: 4 },
  ],
  steps: [
    {
      short: 'No API',
      chapter: 'setup',
      title: 'When there is no API',
      body: [
        `Plenty of systems have no API: an old internal tool, a supplier portal, a government website. A person uses them by looking and clicking.`,
        `Anthropic released computer use for Claude in October 2024; OpenAI followed with its Computer-Using Agent in January 2025.`,
        `<span class="term">Computer-use</span> agents do the same: they look at the screen, then click, type and scroll.`,
      ],
      metrics: { Actions: 0, Screenshots: 0, Reliability: '—' },
      scene: {
        nodes: {
          agent: agent(160, 270, 'needs to file a form'),
          app: box(460, 270, 'Legacy web app', 'no API', 'blue', 'app', { state: 'bad' }),
          screen: code(760, 270, 'Screen', ['[ Name    ______ ]', '[ Date    ______ ]', '[     Submit     ]']),
        },
        links: [['agent', 'app', { dashed: true }], ['app', 'screen']],
      },
    },
    {
      short: 'See, act',
      chapter: 'technique',
      title: 'See, then act',
      body: [
        `The model receives a screenshot and decides one action: click at (412, 230), type "Priya", scroll down, press Enter.`,
        `Your harness performs the action, takes a new screenshot, and the loop continues until the task is done.`,
      ],
      changes: ['+ Screenshot → model → action loop'],
      metrics: { Actions: 1, Screenshots: 1 },
      scene: {
        nodes: {
          shot: box(450, 110, 'Screenshot', 'what is on screen?', 'violet', 'app'),
          model: llm(720, 380, 'decides the next action'),
          act: box(180, 380, 'Action', 'click (412, 230)', 'orange', 'tool'),
        },
        links: [['shot', 'model'], ['model', 'act'], ['act', 'shot']],
        flows: [{ path: ['shot', 'model', 'act', 'shot'], kind: 'tool', rate: 0.45 }],
      },
      predict: {
        q: 'Why is this much slower than calling an API?',
        options: ['Every action needs a screenshot and a model call', 'Screens are encrypted', 'Mouse clicks are expensive', 'Models cannot read text'],
        why: 'A form an API fills in one request can take 15 see-act cycles, each a full model call with an image.',
      },
    },
    {
      short: 'Browser',
      chapter: 'technique',
      title: 'Browser agents',
      body: [
        `In a browser, agents can also read the page's structure — the DOM or the accessibility tree — and act on elements by name: "click the Submit button".`,
        `That is faster and much more reliable than guessing pixel coordinates.`,
      ],
      callout: { kind: 'tip', text: `Prefer, in order: a real API, then browser automation on page structure, then pixels.` },
      changes: ['+ Page structure instead of pixels'],
      metrics: { Actions: 6, Screenshots: 2, Reliability: 'better' },
      scene: {
        nodes: {
          agent: agent(150, 270, 'browser agent'),
          dom: code(460, 270, 'Page structure', ['button "Submit"   #12', 'input  "Email"    #7', 'link   "Pricing"  #3']),
          browser: box(770, 270, 'Browser', 'headless Chrome', 'blue', 'globe'),
        },
        links: [['agent', 'dom'], ['dom', 'browser', { label: 'click #12' }]],
        flows: [{ path: ['agent', 'dom', 'browser', 'dom', 'agent'], kind: 'tool', rate: 0.4 }],
      },
    },
    {
      short: 'Fragile',
      chapter: 'tradeoff',
      title: 'Slow and fragile',
      body: [
        `Layouts change, pop-ups appear, pages load slowly. Each of these can derail a flow that worked yesterday.`,
        `And every action costs a model call, often with a screenshot attached. Filling one 5-field form takes about one call with an API, but around a dozen with clicks and typing.`,
      ],
      callout: { kind: 'tradeoff', text: `Computer use is a powerful fallback, not a first choice. If an API exists, use it.` },
      metrics: { Reliability: 'fragile' },
      scene: {
        nodes: {
          bars: { type: 'bars', x: 450, y: 250, w: 440, label: 'Model calls to submit a 5-field form', items: [['API', 1 / 11, '1'], ['page actions', 6 / 11, '≈6'], ['pixels', 1, '≈11']] },
          n: note(450, 420, 'roughly one call per action: fill ×5 + submit, or click + type ×5 + submit'),
        },
        links: [],
      },
    },
    {
      short: 'Sandbox',
      chapter: 'problem',
      title: 'Sandbox it',
      body: [
        `An agent clicking around a real desktop can read anything on screen and do anything you can do.`,
        `Run it in an isolated virtual machine or container, with an allow-list of sites, no saved passwords, and approval before purchases or sends.`,
      ],
      callout: { kind: 'warn', text: `Pages the agent looks at can contain injected instructions. On screen they look like any other text.` },
      changes: ['+ Sandbox VM', '+ Site allow-list', '− Access to your real accounts'],
      scene: {
        nodes: {
          agent: agent(160, 270, 'controls a computer'),
          sandbox: box(470, 270, 'Sandbox VM', 'no personal data', 'green', 'cpu'),
          web: box(770, 130, 'Allowed sites', 'allow-list', 'blue', 'globe'),
          bank: box(770, 410, 'Your bank', 'blocked', 'sand', 'globe', { state: 'bad' }),
        },
        links: [['agent', 'sandbox'], ['sandbox', 'web'], ['sandbox', 'bank', { dashed: true }]],
        flows: [{ path: ['agent', 'sandbox', 'web'], kind: 'tool', rate: 0.4 }],
      },
      predict: {
        q: 'The agent must buy a plane ticket for you. What is the safest set-up?',
        options: [
          'A sandboxed browser that pauses for your approval before paying',
          'Your everyday browser with saved cards',
          'Full desktop access so it can find what it needs',
          'No limits, but a long system prompt',
        ],
        why: 'Isolation limits what it can reach, and an approval step stops costly mistakes and injected instructions.',
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `Computer-use agents loop: screenshot, decide, act.`,
        `In browsers, acting on page structure is faster and sturdier than pixels. An API beats both.`,
        `Always sandbox, allow-list, and ask before anything costly.`,
      ],
      callout: { kind: 'recap', text: `API first, page structure second, pixels last — and a sandbox every time.` },
      scene: {
        nodes: {
          api: box(150, 270, 'API', 'best', 'green', 'tool'),
          dom: box(450, 270, 'Browser DOM', 'good', 'blue', 'globe'),
          px: box(750, 270, 'Pixels', 'last resort', 'violet', 'app'),
          n: note(450, 420, 'always: sandbox + approvals'),
        },
        links: [['api', 'dom', { label: 'fallback' }], ['dom', 'px', { label: 'fallback' }]],
        flows: [{ path: ['api', 'dom', 'px'], kind: 'req', rate: 0.3 }],
      },
    },
  ],
  sources: [
    { t: "Claude docs: Computer use tool", u: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool" },
    { t: "Anthropic: Developing a computer use model", u: "https://www.anthropic.com/news/developing-computer-use" },
    { t: "OpenAI: Computer-Using Agent", u: "https://openai.com/index/computer-using-agent/" },
    { t: "Microsoft Playwright MCP (acts on page structure)", u: "https://github.com/microsoft/playwright-mcp" },
    { t: "OpenAI docs: Computer use", u: "https://developers.openai.com/api/docs/guides/tools-computer-use" },
  ],
  quiz: [
    {
      q: 'When does computer use make sense?',
      options: ['The system has no usable API', 'There is a clean REST API', 'You need maximum speed', 'For pure maths questions'],
      why: 'It is the fallback for systems that only have a user interface.',
    },
    {
      q: 'What happens in each step of a screenshot-based agent?',
      options: ['Screenshot → the model decides → the harness acts', `Downloading the app's source code`, 'Training a vision model', 'One API call'],
      why: 'The loop repeats until the task is done.',
    },
    {
      q: 'Why are DOM-based browser agents usually more reliable than pixel-based ones?',
      options: ['They act on named elements, not coordinates', 'They use bigger screens', `They don't need a model`, 'They ignore the page'],
      why: 'Element names survive small layout changes; coordinates do not.',
    },
    {
      q: 'What is a key safety practice for computer-use agents?',
      options: ['Run them in a sandbox, with approval for risky actions', 'Give them your main account', 'Turn off logging', 'Let them install anything'],
      why: 'Isolation plus approvals limits both mistakes and attacks.',
    },
  ],
};
