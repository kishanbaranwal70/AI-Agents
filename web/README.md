# AI Agents — an interactive course

Step-through animated diagrams explaining LLMs and AI agents, with a "predict what happens next" question in most lessons and a quiz at the end of each one.

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # checks the lesson data: layouts fit, links exist, questions are well formed
npm run build    # runs the checks, then writes a static site to dist/ (deploys as-is to Vercel/Netlify)
```

## Adding a lesson

1. Copy a file in `src/lessons/`. Each step has a `scene` (nodes on a 900×540 canvas, links, and `flows` that animate packets along links), body text, an optional `callout`, `changes`, `metrics` and `predict` question.
2. In every question, **`options[0]` is the correct answer**. The page shuffles the order.
3. Import it in `src/course.js`, add it to `LESSONS`, and list its id in a module's `lessons`.
4. Add `sources: [{ t, u }]` with at least two primary sources (specs, official docs, papers). `npm test` rejects lessons without them.
5. Run `npm test`. It reports any node that overlaps another or leaves the canvas.

## Accuracy rules

- Every number is either cited or derived from stated assumptions; the note under each chart says which. Worked cost examples use OpenAI's GPT-5 launch prices (August 2025) and say so.
- Example values that aren't real measurements (such as next-token odds) are labelled as examples.
- Update `CHECKED` in `src/main.js` whenever you re-verify facts and links.
- A step can have a live `widget` (see the temperature slider in `what-is-llm.js`); its scene is checked at the slider's minimum, default and maximum.

Bar items are `[label, value, text, start]`. Setting `start` (0–1) turns a bar chart into a timeline, as in the tracing lesson.

Progress and quiz scores are kept in the browser's localStorage only. There's a "Reset progress" link at the bottom of the home page.

Keyboard: `←` `→` step through a lesson, `A`–`D` answer a question, `P` pauses animations, `/` searches lessons, `Esc` closes the menu.

Diagram controls: pause/play, speed (0.5×, 1×, 2× — scales packets, gliding boxes and every diagram animation), replay, auto-play (advances steps after their reading time at ~200 words a minute, divided by the speed, and always stops at questions) and full screen.

Pages: `#/glossary` (every highlighted term; hover or tap a term in a lesson for its definition) and `#/references` (every source, official docs grouped by publisher). Add a term to `src/glossary.js` whenever a lesson highlights a new one — `npm test` fails otherwise.
