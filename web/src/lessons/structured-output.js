import { box, llm, tool, store, note, code } from './nodes.js';

export default {
  id: 'structured-output',
  title: 'Structured Output',
  summary: 'Getting reliable JSON instead of prose, so your code can use what the model says.',
  minutes: 8,
  level: 'beginner',
  metrics: ['Parse errors', 'Fields', 'Retries'],
  goals: [
    { text: 'Why free text breaks your code', step: 0 },
    { text: 'Schemas and guaranteed structure', step: 1 },
    { text: 'Validating values and retrying', step: 2 },
    { text: 'Field order and room to think', step: 4 },
  ],
  steps: [
    {
      short: 'Free text',
      chapter: 'problem',
      title: 'Free text breaks your code',
      body: [
        `You want four fields out of every email: name, company, phone and whether it's urgent. Ask in plain words and the model replies in prose — worded differently every time.`,
        `Your parser handles most replies, then breaks on the next one.`,
      ],
      metrics: { 'Parse errors': 'frequent', Fields: '?', Retries: 0 },
      scene: {
        nodes: {
          email: code(170, 270, 'Email', [`"Hi, I'm Priya from`, `Globex. Call me on`, `+91 98…, it's urgent!"`]),
          llm: llm(450, 270, 'writes prose'),
          out: code(740, 270, 'Model reply', ['Sure! The sender is', 'Priya (Globex). Her', 'phone number is…'], { state: 'bad' }),
        },
        links: [['email', 'llm'], ['llm', 'out']],
        flows: [{ path: ['email', 'llm', 'out'], kind: 'bad', rate: 0.5 }],
      },
    },
    {
      short: 'Schema',
      chapter: 'technique',
      title: 'Ask for JSON that matches a schema',
      body: [
        `Give the model a <span class="term">JSON Schema</span>: the fields, their types, which are required. Many APIs offer a structured-output mode that guarantees the reply matches it.`,
        `Under the hood this uses <span class="term">constrained decoding</span>: at each step the model may only pick tokens that keep the JSON valid. OpenAI introduced this as Structured Outputs in August 2024; other providers now offer similar modes.`,
      ],
      callout: { kind: 'insight', text: `With strict structured output, malformed JSON becomes impossible. Parse errors drop to zero.` },
      changes: ['+ JSON Schema with 4 fields', '~ Malformed output becomes impossible'],
      metrics: { 'Parse errors': 'none (by design)', Fields: 4 },
      scene: {
        nodes: {
          schema: code(180, 150, 'Schema', ['name: string', 'company: string', 'phone: string', 'urgent: boolean']),
          email: box(180, 410, 'Email', `"Hi, I'm Priya…"`, 'sand', 'doc'),
          llm: llm(470, 280, 'fills the schema'),
          json: code(750, 280, 'Output', ['{"name": "Priya",', ' "company": "Globex",', ' "phone": "+91 98…",', ' "urgent": true}']),
        },
        links: [['schema', 'llm'], ['email', 'llm'], ['llm', 'json']],
        flows: [{ path: ['email', 'llm', 'json'], kind: 'data', rate: 0.5 }, { path: ['schema', 'llm'], kind: 'data', rate: 0.3 }],
      },
      predict: {
        q: 'The output is valid JSON that matches the schema. Is the data guaranteed to be correct?',
        options: ['No — the shape is guaranteed, not the facts', 'Yes — valid JSON means correct data', 'Only at temperature 0', 'Only for true/false fields'],
        why: 'A schema guarantees structure. The model can still put a wrong number into a perfectly valid field, so check the values too.',
      },
    },
    {
      short: 'Validate',
      chapter: 'technique',
      title: 'Validate the values',
      body: [
        `Check values in code: formats, ranges, allowed values, rules across fields. Libraries such as Pydantic or Zod do this in a few lines.`,
        `If a check fails, send the error back to the model — "phone: must start with a country code" — and let it correct itself. One retry is usually enough.`,
      ],
      changes: ['+ Validator', '+ Retry with the error message'],
      metrics: { Retries: 'only when a check fails' },
      scene: {
        nodes: {
          llm: llm(140, 270, 'fills the schema'),
          val: tool(440, 270, 'Validator', 'phone format, enums'),
          ok: store(760, 130, 'CRM', 'record saved'),
          bad: box(760, 410, 'Error', '"phone: bad format"', 'red', 'doc', { state: 'bad' }),
        },
        links: [['llm', 'val'], ['val', 'ok'], ['val', 'bad'], ['bad', 'llm', { bend: -90, label: 'retry with the error' }]],
        flows: [{ path: ['llm', 'val', 'ok'], kind: 'data', rate: 0.6 }, { path: ['llm', 'val', 'bad', 'llm'], kind: 'bad', rate: 0.2 }],
      },
    },
    {
      short: 'Tools too',
      chapter: 'technique',
      title: 'Tool calls are structured output',
      body: [
        `Tool calling (lesson 3) is the same mechanism: a tool's input schema is a structured-output schema, and the model fills it in.`,
        `The same rules apply: tight schemas, enums for fixed choices, and validation before you act.`,
      ],
      callout: { kind: 'tip', text: `Prefer enums ("low" | "high") over free text, keep schemas flat, and describe every field. Descriptions are instructions.` },
      scene: {
        nodes: {
          llm: llm(160, 270, 'emits tool arguments'),
          call: code(470, 270, 'tool_use', ['create_ticket({', '  "priority": "high",', '  "team": "billing"', '})']),
          sys: box(770, 270, 'Ticket system', undefined, 'blue', 'app'),
        },
        links: [['llm', 'call'], ['call', 'sys']],
        flows: [{ path: ['llm', 'call', 'sys'], kind: 'tool', rate: 0.5 }],
      },
    },
    {
      short: 'Room to think',
      chapter: 'tradeoff',
      title: 'Structure versus reasoning',
      body: [
        `Forcing an instant one-field answer can hurt accuracy on hard questions: the model has to commit before it has thought.`,
        `Let it reason first — with a thinking mode, or a <code>reasoning</code> field placed <em>before</em> the answer field — then emit the structure.`,
      ],
      callout: { kind: 'tradeoff', text: `Field order matters. The model writes JSON top to bottom, so put reasoning before the conclusion.` },
      scene: {
        nodes: {
          rigid: code(250, 250, 'Rigid', ['{"answer": 42}'], { state: 'bad' }),
          room: code(650, 250, 'Room to think', ['{"reasoning": "…",', ' "answer": 42}']),
          n: note(450, 420, 'reasoning first, answer last'),
        },
        links: [['rigid', 'room', { label: 'better' }]],
      },
      predict: {
        q: 'You need one of three labels: "bug", "feature" or "question". What is the best schema for that field?',
        options: ['An enum with exactly those three values', 'A free-text string', 'A number from 1 to 3 with no description', 'A list of any strings'],
        why: 'An enum makes invalid labels impossible and tells the model exactly what the options are.',
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `Use a JSON Schema and a strict structured-output mode for anything code will read.`,
        `The schema guarantees shape, not truth: validate values, and retry with the error message.`,
        `Use enums for fixed choices, and let the model reason before it commits to an answer.`,
      ],
      callout: { kind: 'recap', text: `Schema for shape, validation for truth, retry for recovery.` },
      scene: {
        nodes: {
          text: box(110, 270, 'Text', 'messy input', 'sand', 'doc'),
          llm: llm(320, 270, 'schema-guided'),
          json: box(530, 270, 'JSON', 'valid shape', 'violet', 'doc'),
          val: tool(740, 270, 'Validator', 'checks values'),
        },
        links: [['text', 'llm'], ['llm', 'json'], ['json', 'val']],
        flows: [{ path: ['text', 'llm', 'json', 'val'], kind: 'data', rate: 0.5 }],
      },
    },
  ],
  sources: [
    { t: "OpenAI: Introducing Structured Outputs in the API", u: "https://openai.com/index/introducing-structured-outputs-in-the-api/" },
    { t: "JSON Schema", u: "https://json-schema.org/" },
    { t: "Pydantic docs", u: "https://pydantic.dev/docs/" },
    { t: "OpenAI docs: Structured outputs", u: "https://developers.openai.com/api/docs/guides/structured-outputs" },
    { t: "Claude docs: Structured outputs", u: "https://platform.claude.com/docs/en/build-with-claude/structured-outputs" },
    { t: "Gemini API docs: Structured outputs", u: "https://aistudio.google.com/docs/structured-output" },
  ],
  quiz: [
    {
      q: 'What does a strict JSON schema guarantee?',
      options: ['The output has the right structure', 'The facts in it are correct', 'The answer is short', 'No hallucinations'],
      why: 'Structure is enforced while decoding; correctness still needs checking.',
    },
    {
      q: 'Validation fails on one field. What is the best next step?',
      options: ['Send the error back to the model and retry', 'Crash the request', 'Silently drop the field', 'Raise the temperature'],
      why: 'Models fix specific, well-described errors reliably, usually in one retry.',
    },
    {
      q: 'How do tool calls relate to structured output?',
      options: ['Tool inputs are generated against a schema — the same mechanism', 'They are unrelated', 'Tools only accept free text', 'Tools bypass the model'],
      why: 'A tool definition is a schema the model fills in.',
    },
    {
      q: 'Why put a "reasoning" field before the "answer" field?',
      options: ['The model writes top to bottom, so it thinks before it concludes', 'JSON requires alphabetical order', 'It makes output shorter', 'Parsers read the last field first'],
      why: 'Whatever comes first is written first. Reasoning that comes after the answer cannot change it.',
    },
  ],
};
