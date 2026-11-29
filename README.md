# AI Agents — an interactive course

[![CI](https://github.com/kishanbaranwal70/AI-Agents/actions/workflows/ci.yml/badge.svg)](https://github.com/kishanbaranwal70/AI-Agents/actions/workflows/ci.yml)
[![Live site](https://img.shields.io/badge/live-ai--agents--course-4f46e5)](https://ai-agents-course-sage.vercel.app)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue)](LICENSE)
[![Content: CC BY 4.0](https://img.shields.io/badge/content-CC%20BY%204.0-lightgrey)](LICENSE-CONTENT.md)

Learn how large language models and AI agents really work, one animated diagram at a time. Each lesson is a short sequence of steps: you watch requests, tool calls and data move through the system, predict what happens next, and finish with a quiz.

**[Open the course →](https://ai-agents-course-sage.vercel.app)**

![The course home page](docs/home.png)

## What's inside

**22 lessons in 6 modules** — 142 diagram steps, 128 questions (40 predict-the-next-step, 88 quiz), 55 glossary terms and 85 cited sources. About 3½ hours in total.

| Module | Lessons |
| --- | --- |
| **01 Foundations** | 1.1 What an LLM Actually Does · 1.2 Tokens & Context Windows · 1.3 Prompting & System Prompts · 1.4 Choosing a Model |
| **02 Giving Models Abilities** | 2.1 Tool Calling · 2.2 Structured Output · 2.3 Retrieval-Augmented Generation · 2.4 Search & Browsing |
| **03 Agents** | 3.1 The Agent Loop · 3.2 Memory · 3.3 Planning & Reflection · 3.4 Guardrails & Human Approval |
| **04 Connecting Agents** | 4.1 Model Context Protocol · 4.2 Agent-to-Agent (A2A) · 4.3 Computer & Browser Use |
| **05 Multi-Agent Systems** | 5.1 Orchestrators & Workers · 5.2 Handoffs & Routing · 5.3 Shared State & Coordination |
| **06 Agents in Production** | 6.1 Evaluating Agents · 6.2 Tracing & Observability · 6.3 Cost & Latency · 6.4 Prompt Injection & Security |

Not sure where to start? The home page suggests three paths: **New to AI**, **Building agents** and **Shipping to production**.

![A lesson: the diagram on the left, the reading panel on the right](docs/lesson.png)

## Features

- **Animated diagrams** with play/pause, 0.5×/1×/2× speed, replay, auto-play and full screen. The view zooms to fit each step.
- **Predict, then see** — questions before key steps, with explanations; a quiz with a full answer review closes every lesson.
- **Live widgets** — for example, a temperature slider that runs the real softmax calculation.
- **Glossary tooltips** — hover over or tap any highlighted term; a searchable [glossary](https://ai-agents-course-sage.vercel.app/#/glossary) lists all 55.
- **Sources on every lesson** — official docs and specifications from Anthropic, OpenAI, Google, MCP and A2A, plus research papers, collected on a [references page](https://ai-agents-course-sage.vercel.app/#/references).
- **Built for every learner** — light and dark themes, keyboard shortcuts, a resizable reading panel, mobile layouts, screen-reader labels and reduced-motion support. Progress is saved in the browser, with no account.

![Dark mode, with the live temperature widget](docs/lesson-dark.png)

## Accuracy

Facts were checked against primary sources in November 2026. Numbers in the lessons are either cited or calculated from stated assumptions — worked cost examples, for instance, use OpenAI's GPT-5 launch prices (August 2025) and say so. Illustrative values, such as example next-token odds, are labelled as examples. Spotted an error? Please [open an issue](https://github.com/kishanbaranwal70/AI-Agents/issues).

## Run it locally

Requires Node.js 18 or newer.

```sh
git clone https://github.com/kishanbaranwal70/AI-Agents.git
cd AI-Agents
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server at http://localhost:5173 |
| `npm test` | Validates every lesson: diagram layout, links, questions, sources and glossary terms |
| `npm run build` | Runs the checks, then builds the static site into `dist/` |
| `npm run preview` | Serves the production build locally |

## Project structure

```text
.
├── index.html            page shell, fonts and theme bootstrap
├── src/
│   ├── main.js           app: routing, pages, lesson player, quiz
│   ├── stage.js          SVG diagram engine: nodes, links, packets, camera
│   ├── style.css         theme and layout
│   ├── course.js         modules and lesson order
│   ├── glossary.js       term definitions
│   └── lessons/          one file per lesson, plus node builders
├── scripts/check.js      lesson validator (npm test)
├── docs/                 README screenshots
└── .github/workflows/    CI: checks and build on every push
```

Built with plain JavaScript and [Vite](https://vite.dev); no framework or runtime dependencies.

## Deployment

The site is a static build deployed on [Vercel](https://vercel.com). Vercel detects Vite automatically: it runs `npm run build` (which runs the lesson checks first) and serves `dist/`. Any static host works the same way.

## Contributing

Corrections, clearer explanations and new lessons are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how lessons are written, the accuracy rules and what the checks enforce.

## Author

Created by **Kishan Baranwal** — [LinkedIn](https://www.linkedin.com/in/kishanbaranwal70/) · [X](https://x.com/kishanbaranwal4)

## License

- Code: [MIT](LICENSE)
- Lesson content (text, questions, diagrams, glossary) and images in `docs/`: [CC BY 4.0](LICENSE-CONTENT.md)

Product names are trademarks of their respective owners. This course is independent and not affiliated with or endorsed by any company it mentions.
