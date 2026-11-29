import { box, user, llm, app, tool, store, note, meter } from './nodes.js';

export default {
  id: 'rag',
  title: 'Retrieval-Augmented Generation',
  summary: 'Give the model the right paragraphs from your own documents, right when it needs them.',
  minutes: 11,
  level: 'intermediate',
  metrics: ['Searched', 'Tokens sent', 'Answer'],
  goals: [
    { text: 'Why you can\'t just paste every document in', step: 1 },
    { text: 'Embeddings: meaning as coordinates', step: 2 },
    { text: 'Indexing, retrieval and generation', step: 3 },
    { text: 'Why retrieval misses, and how to fix it', step: 5 },
  ],
  steps: [
    {
      short: 'Not in the weights',
      chapter: 'problem',
      title: `Your docs aren't in the weights`,
      body: [
        `The model learned from the public internet, not from your help centre. Ask about your refund policy and it will describe a typical one — confidently.`,
        `You need to hand the model the right facts at question time.`,
      ],
      callout: { kind: 'insight', text: `<span class="term">Retrieval-augmented generation</span> (RAG): look up the relevant text first, then let the model answer from it.` },
      metrics: { Searched: 'nothing', 'Tokens sent': '20', Answer: 'a guess' },
      scene: {
        nodes: {
          user: user(140, 250, '"Can I get my money back?"', { label: 'Customer' }),
          llm: llm(460, 250, 'never saw your docs'),
          reply: box(770, 250, 'Reply', '"Usually 30 days…"', 'sand', 'doc', { state: 'bad' }),
          docs: box(460, 440, 'Help centre', '2,000 articles', 'green', 'doc', { state: 'dim' }),
        },
        links: [['user', 'llm'], ['llm', 'reply'], ['docs', 'llm', { dashed: true, label: 'not connected' }]],
        flows: [{ path: ['user', 'llm', 'reply'], kind: 'req', rate: 0.5 }],
      },
    },
    {
      short: 'Paste it all?',
      chapter: 'problem',
      title: 'Why not paste everything in?',
      body: [
        `Three million tokens of articles won't fit in the context window — and even if they did, every question would cost dollars and take ages.`,
        `The refund policy is one paragraph. You need a way to find <em>that paragraph</em>.`,
      ],
      changes: ['+ All 2,000 articles in the prompt', '− Request too large'],
      metrics: { Searched: 'everything', 'Tokens sent': '3M' },
      scene: {
        nodes: {
          docs: box(140, 190, 'Help centre', '2,000 articles · 3M tok', 'green', 'doc'),
          win: meter(580, 190, 'Context window', '200k', [['All articles', 15, 'green']], 520),
          llm: llm(580, 410, 'request too large', { state: 'bad' }),
        },
        links: [['docs', 'win'], ['win', 'llm']],
        flows: [{ path: ['docs', 'win', 'llm'], kind: 'bad', rate: 0.6 }],
      },
    },
    {
      short: 'Embeddings',
      chapter: 'technique',
      title: 'Embeddings: meaning as coordinates',
      body: [
        `An <span class="term">embedding model</span> turns a piece of text into a long list of numbers — commonly a few hundred to a few thousand of them. Each text becomes a point in a space with that many dimensions.`,
        `Texts with similar meanings land close together, even when they share no words: "refund policy" sits next to "money back", far away from "office wifi".`,
      ],
      callout: { kind: 'tip', text: `Closeness is usually measured with <span class="term">cosine similarity</span>: how closely two vectors point the same way.` },
      scene: {
        nodes: {
          txt: box(140, 270, 'Chunk', '"refund within 30 days"', 'sand', 'doc'),
          emb: box(410, 270, 'Embedder', 'text → 1,024 numbers', 'orange', 'cpu'),
          sc: {
            type: 'scatter', x: 715, y: 270, w: 300, h: 260, label: 'Meaning space (2D sketch)',
            points: [[0.12, 0.22, 'refund policy', 'hot'], [0.24, 0.08, 'returns', 'hot'], [0.2, 0.38, 'money back', 'hot'], [0.7, 0.74, 'office wifi'], [0.6, 0.55, 'printer setup'], [0.55, 0.12, 'shipping times'], [0.35, 0.92, 'holiday rota']],
          },
        },
        links: [['txt', 'emb'], ['emb', 'sc']],
        flows: [{ path: ['txt', 'emb', 'sc'], kind: 'data', rate: 0.6 }],
      },
    },
    {
      short: 'Index',
      chapter: 'technique',
      title: 'Index once, ahead of time',
      body: [
        `Before any question arrives, split every document into <span class="term">chunks</span> of a few hundred tokens, embed each chunk, and store the vectors in a <span class="term">vector database</span>.`,
        `This runs once, and again whenever a document changes.`,
      ],
      callout: { kind: 'tradeoff', text: `Chunk size matters. Too small and a chunk loses its context; too big and it drags irrelevant text into the prompt.` },
      changes: ['+ Chunker', '+ Embedder', '+ Vector DB: 3M tokens ÷ 300 = 10,000 vectors'],
      scene: {
        nodes: {
          docs: box(110, 270, 'Help centre', '2,000 articles', 'green', 'doc'),
          chunk: tool(330, 270, 'Chunker', '~300-token pieces'),
          emb: box(550, 270, 'Embedder', 'chunk → vector', 'orange', 'cpu'),
          vdb: store(775, 270, 'Vector DB', '10,000 vectors'),
          n: note(450, 430, 'runs once, then whenever a document changes'),
        },
        links: [['docs', 'chunk'], ['chunk', 'emb'], ['emb', 'vdb']],
        flows: [{ path: ['docs', 'chunk', 'emb', 'vdb'], kind: 'data', rate: 0.8 }],
      },
      predict: {
        q: `A customer asks "Can I get my money back?" The policy page never uses the word "money". Will vector search find it?`,
        options: [
          `Yes — the question's embedding lands near the refund text`,
          'No — search needs an exact keyword match',
          'Only if the temperature is high',
          'Only if the page is short',
        ],
        why: `Embeddings capture meaning, not spelling. "Money back" and "refund" are neighbours in embedding space.`,
      },
    },
    {
      short: 'Retrieve',
      chapter: 'technique',
      title: 'Retrieve, then generate',
      body: [
        `At question time: embed the question, find the nearest chunks, and put them into the prompt with an instruction such as "Answer using only these sources, and cite them."`,
        `The model now answers from your actual policy, and can point to where it found it.`,
      ],
      callout: { kind: 'insight', text: `RAG turns "what does the model remember?" into "what can we find?" — which is much easier to fix and to keep up to date.` },
      changes: ['+ Question embedded and matched', '+ Top 3 chunks added to the prompt', '~ Answer cites its source'],
      metrics: { Searched: '10,000 chunks', 'Tokens sent': '1.2k', Answer: 'grounded' },
      scene: {
        nodes: {
          user: user(130, 120, '"money back?"', { label: 'Customer' }),
          app: app(420, 120, 'embeds the question'),
          vdb: store(730, 120, 'Vector DB', 'returns top 3 chunks'),
          llm: llm(420, 400, 'answers from the chunks'),
          ans: box(130, 400, 'Answer', '"Yes, within 30 days [1]"', 'green', 'doc'),
        },
        links: [['user', 'app'], ['app', 'vdb'], ['app', 'llm', { label: 'question + 3 chunks' }], ['llm', 'ans']],
        flows: [{ path: ['user', 'app', 'vdb', 'app', 'llm', 'ans'], kind: 'req', rate: 0.4 }],
      },
    },
    {
      short: 'Misses',
      chapter: 'tradeoff',
      title: 'When retrieval misses',
      body: [
        `Embeddings are weak at exact strings: error codes, product IDs, names. <span class="term">Hybrid search</span> runs keyword search alongside vector search and merges the results.`,
        `A <span class="term">reranker</span> then re-scores the top candidates more carefully, so only the best few reach the model.`,
      ],
      callout: { kind: 'warn', text: `Most bad RAG answers are retrieval failures, not model failures. Check what was retrieved before you tune the prompt.` },
      changes: ['+ Keyword search', '+ Reranker', '~ Top 5 chunks, not top 3'],
      metrics: { 'Tokens sent': '2k' },
      scene: {
        nodes: {
          q: box(120, 270, 'Question', '"error E-4012"', 'sand', 'user'),
          kw: box(360, 140, 'Keyword search', 'exact terms, IDs', 'orange', 'search'),
          vec: box(360, 400, 'Vector search', 'similar meaning', 'orange', 'search'),
          rr: box(590, 270, 'Reranker', 're-scores top 50', 'violet', 'cpu'),
          llm: llm(790, 270, 'top 5 chunks'),
        },
        links: [['q', 'kw'], ['q', 'vec'], ['kw', 'rr'], ['vec', 'rr'], ['rr', 'llm']],
        flows: [{ path: ['q', 'kw', 'rr', 'llm'], kind: 'data', rate: 0.5 }, { path: ['q', 'vec', 'rr', 'llm'], kind: 'data', rate: 0.5 }],
      },
      predict: {
        q: 'Retrieval returned three chunks, but none of them contains the answer. What should a well-prompted model do?',
        options: [
          `Say it couldn't find the answer in the documents`,
          'Answer confidently from general knowledge',
          'Paraphrase the closest chunk as if it were the answer',
          'Ask for a higher temperature',
        ],
        why: `"I couldn't find that in our docs" beats a plausible guess. Tell the model explicitly that this answer is allowed.`,
      },
    },
    {
      short: 'Recap',
      chapter: 'recap',
      title: 'Recap',
      body: [
        `Index ahead of time: chunk your documents, embed the chunks, store the vectors.`,
        `At question time, retrieve the closest chunks (hybrid search and a reranker help) and let the model answer from them, with citations.`,
        `When the sources don't contain the answer, the model should say so.`,
      ],
      callout: { kind: 'recap', text: `Retrieve the right few paragraphs, then generate. When answers are wrong, fix retrieval first.` },
      scene: {
        nodes: {
          docs: box(130, 140, 'Your docs', 'chunked + embedded', 'green', 'doc'),
          vdb: store(450, 140, 'Vector DB', 'searchable by meaning'),
          user: user(130, 400, 'asks'),
          app: app(450, 400, 'retrieves top chunks'),
          llm: llm(770, 400, 'answers with sources'),
        },
        links: [['docs', 'vdb'], ['user', 'app'], ['vdb', 'app'], ['app', 'llm']],
        flows: [{ path: ['docs', 'vdb'], kind: 'data', rate: 0.4 }, { path: ['user', 'app', 'vdb', 'app', 'llm'], kind: 'req', rate: 0.4 }],
      },
    },
  ],
  sources: [
    { t: "Lewis et al. 2020, Retrieval-Augmented Generation (arXiv 2005.11401)", u: "https://arxiv.org/abs/2005.11401" },
    { t: "Anthropic: Contextual retrieval (hybrid search and reranking)", u: "https://www.anthropic.com/research/contextual-retrieval" },
    { t: "OpenAI docs: Embeddings", u: "https://developers.openai.com/api/docs/guides/embeddings" },
    { t: "Gemini API docs: Embeddings", u: "https://aistudio.google.com/docs/embeddings" },
    { t: "Claude docs: Embeddings", u: "https://platform.claude.com/docs/en/build-with-claude/embeddings" },
  ],
  quiz: [
    {
      q: 'What does an embedding represent?',
      options: ['The meaning of a text, as a vector of numbers', 'The text compressed into a zip file', 'How many tokens the text has', 'A summary written by the LLM'],
      why: 'Similar meanings give nearby vectors, which is what makes search by meaning possible.',
    },
    {
      q: 'When is the document index built?',
      options: ['Ahead of time, and refreshed when documents change', 'From scratch on every question', 'During model training', 'Only when retrieval fails'],
      why: 'Embedding thousands of chunks is slow, so it happens before questions arrive. Only the question is embedded at query time.',
    },
    {
      q: 'Users search for order IDs like "ORD-88412" and get irrelevant results. What helps most?',
      options: ['Add keyword search alongside vector search (hybrid)', 'Use bigger chunks', 'Raise the temperature', 'Fine-tune the model on order IDs'],
      why: 'IDs have no "meaning" for an embedding to capture. Exact keyword matching handles them well.',
    },
    {
      q: 'A RAG answer is wrong. What should you check first?',
      options: ['Which chunks were retrieved for that question', `The model's temperature`, 'The tokenizer', 'How long the answer is'],
      why: `If the right text wasn't retrieved, no prompt can fix it.`,
    },
  ],
};
