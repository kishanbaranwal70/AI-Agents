# Contributing

Thanks for helping improve the course. Corrections to facts, broken links and clearer explanations are the most valuable contributions.

## Set up

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # validates every lesson (see "What npm test checks")
npm run build    # runs the checks, then writes the static site to dist/
```

Requires Node.js 18 or newer.

## How a lesson is built

Each lesson is one file in [`src/lessons/`](src/lessons). A lesson has goals, a list of steps, sources and a quiz. Each step has:

| Field | What it is |
| --- | --- |
| `scene` | The diagram: `nodes` on a 900 × 540 canvas, `links` between them, and `flows` that animate packets along the links |
| `chapter`, `title`, `body` | The reading panel text. `chapter` is one of `setup`, `problem`, `technique`, `tradeoff`, `insight`, `recap` |
| `callout` | Optional highlighted note: `insight`, `tip`, `warn`, `tradeoff` or `recap` |
| `changes` | Optional "what changed" list (`+` added, `−` removed, `~` changed) |
| `metrics` | Values for the metric chips; unchanged values carry over from earlier steps |
| `predict` | Optional question asked before the next step |
| `widget` | Optional live control, such as the temperature slider in [`what-is-llm.js`](src/lessons/what-is-llm.js) |

Node builders (`box`, `llm`, `agent`, `tool`, `code`, `meter`, …) live in [`src/lessons/nodes.js`](src/lessons/nodes.js). Bar items are `[label, value, text, start]`; setting `start` (0–1) turns a bar chart into a timeline, as in the tracing lesson.

## Adding a lesson

1. Copy an existing file in `src/lessons/`.
2. Write every question with **the correct answer first** (`options[0]`). The page shuffles the order.
3. Add at least two `sources: [{ t, u }]`, preferring official docs, specifications and papers.
4. Wrap key terms in `<span class="term">…</span>` and add each one to [`src/glossary.js`](src/glossary.js).
5. Import the lesson in [`src/course.js`](src/course.js) and list its id in a module.
6. Run `npm test` and fix anything it reports.

## What `npm test` checks

- Every diagram node fits on the canvas and no two nodes overlap.
- Every animated flow follows an existing link.
- Every question has 2–4 unique options and an explanation.
- Every lesson has at least two `https` sources, and every highlighted term has a glossary entry.
- Live widgets render correctly at their minimum, default and maximum values, and the temperature widget's softmax maths is correct.

CI runs the same checks and a production build on every push and pull request.

## Accuracy rules

- Every number is either cited or derived from stated assumptions, and the note under each chart says which. Worked cost examples use OpenAI's GPT-5 launch prices (August 2025) and say so.
- Values that are not real measurements, such as next-token odds, are labelled as examples.
- Prefer primary sources. Check that every link loads before adding it.
- When you re-verify facts and links, update `CHECKED` in [`src/main.js`](src/main.js).

## Pull requests

Keep each pull request focused on one change, describe what you verified, and make sure `npm test` and `npm run build` pass.

By contributing, you agree that code is licensed under the [MIT License](LICENSE) and lesson content under [CC BY 4.0](LICENSE-CONTENT.md).
