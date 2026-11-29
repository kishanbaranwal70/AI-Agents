// Plain-language definitions for every highlighted term in the lessons.
// `also` lists other spellings used in lesson text; `lesson` is where the term is taught.
export const GLOSSARY = [
  { term: 'A2A (Agent-to-Agent)', also: ['a2a'], lesson: 'a2a', def: 'An open protocol, started by Google in 2025, that lets agents from different organisations discover each other and exchange tasks.' },
  { term: 'Agent', lesson: 'agent-loop', def: 'An LLM that uses tools in a loop, deciding each next step from what it observes, until a task is done.' },
  { term: 'Agent card', lesson: 'a2a', def: "An A2A agent's public JSON description — skills, capabilities, endpoint and authentication — published at /.well-known/agent-card.json." },
  { term: 'Artifact', also: ['artifacts'], lesson: 'a2a', def: 'In A2A, an output a task produces, such as a document or a booking confirmation.' },
  { term: 'Base model', lesson: 'what-is-llm', def: 'A model straight after pre-training: it continues text but has not yet been tuned to follow instructions.' },
  { term: 'Chain-of-thought', lesson: 'prompting', def: 'Prompting a model to reason step by step before answering, which improves accuracy on multi-step problems.' },
  { term: 'Chunk', also: ['chunks'], lesson: 'rag', def: 'A piece of a document, typically a few hundred tokens, that is embedded and retrieved on its own in RAG.' },
  { term: 'Compaction', lesson: 'tokens-context', def: 'Replacing old conversation turns with a short summary so the context window does not overflow.' },
  { term: 'Computer use', also: ['computer-use'], lesson: 'computer-use', def: 'An agent operating software through screenshots plus mouse and keyboard actions, for systems with no API.' },
  { term: 'Constrained decoding', lesson: 'structured-output', def: 'Generating text while only allowing tokens that keep the output valid against a grammar or JSON Schema.' },
  { term: 'Context window', lesson: 'tokens-context', def: 'Everything a model can see in one call — instructions, history, documents and its own answer — measured in tokens.' },
  { term: 'Cosine similarity', lesson: 'rag', def: 'A measure of how closely two vectors point in the same direction; used to compare embeddings.' },
  { term: 'Embedding', also: ['embedding model', 'embeddings'], lesson: 'rag', def: 'A list of numbers representing the meaning of a text, so similar meanings end up close together.' },
  { term: 'Few-shot prompting', lesson: 'prompting', def: 'Including a few worked examples in the prompt so the model copies their pattern, tone and format.' },
  { term: 'Fine-tuning', lesson: 'what-is-llm', def: 'Further training a pre-trained model on targeted examples or feedback to change its behaviour.' },
  { term: 'Handoff', lesson: 'handoffs', def: 'Transferring a conversation, with its context, from one agent to a specialist agent that then owns it.' },
  { term: 'Hallucination', lesson: 'what-is-llm', def: 'A fluent, confident output that is false or unsupported — likely-sounding text rather than known fact.' },
  { term: 'Host', lesson: 'mcp', def: 'In MCP, the AI application the user works with; it runs one MCP client per connected server.' },
  { term: 'Hybrid search', lesson: 'rag', def: 'Combining keyword search with vector search, so both exact terms and similar meanings are found.' },
  { term: 'JSON Schema', lesson: 'structured-output', def: 'A standard way to describe the shape of JSON data: fields, types, allowed values and required keys.' },
  { term: 'Knowledge cutoff', lesson: 'what-is-llm', def: 'The date after which a model has no training data, and so no built-in knowledge.' },
  { term: 'KV cache', lesson: 'what-is-llm', def: 'Stored attention data for tokens already processed, so each new token does not recompute the whole prompt.' },
  { term: 'Large language model (LLM)', also: ['large language model', 'llm'], lesson: 'what-is-llm', def: 'A neural network trained on huge amounts of text to predict the next token; the engine behind chatbots and agents.' },
  { term: 'Lethal trifecta', lesson: 'security', def: "Simon Willison's term for an agent combining private data, untrusted content and a way to send data out." },
  { term: 'LLM judge', lesson: 'evals', def: 'Using a model with a written rubric to grade another model\'s output on qualities code cannot check.' },
  { term: 'MCP client', lesson: 'mcp', def: 'The part of an MCP host that holds the connection to one MCP server.' },
  { term: 'MCP server', also: ['server'], lesson: 'mcp', def: 'A program that offers tools, resources and prompts to AI applications over the Model Context Protocol.' },
  { term: 'Memory store', lesson: 'memory', def: 'A database where an agent saves lasting facts so they can be retrieved in later sessions.' },
  { term: 'Model Context Protocol (MCP)', also: ['model context protocol', 'mcp'], lesson: 'mcp', def: 'An open standard for connecting AI applications to tools and data, introduced by Anthropic in 2024.' },
  { term: 'Orchestrator', lesson: 'multi-agent', def: 'An agent that splits a task, delegates the pieces to worker agents and combines their results.' },
  { term: 'Pre-training', lesson: 'what-is-llm', def: 'The first, largest training phase: learning to predict the next token across a vast amount of text.' },
  { term: 'Prompt caching', also: ['prompt cache', 'cached prompt'], lesson: 'cost', def: 'Reusing the processed form of a repeated prompt prefix so later calls are cheaper and faster.' },
  { term: 'Prompt injection', lesson: 'security', def: 'Instructions hidden in content a model reads — a web page, email or tool result — that hijack its behaviour.' },
  { term: 'RAG (retrieval-augmented generation)', also: ['retrieval-augmented generation', 'rag'], lesson: 'rag', def: 'Looking up relevant text first and putting it in the prompt, so the model answers from real sources.' },
  { term: 'ReAct', lesson: 'agent-loop', def: 'A pattern where a model alternates reasoning about what to do with acting (tool calls) and observing results.' },
  { term: 'Reranker', lesson: 'rag', def: 'A model that re-scores retrieved candidates more carefully so only the most relevant few are used.' },
  { term: 'Router', lesson: 'handoffs', def: 'A step — rules or a small model — that sends each request to the model or agent best suited to it.' },
  { term: 'Sampling', lesson: 'what-is-llm', def: 'Choosing the next token from the model\'s probabilities, shaped by settings such as temperature.' },
  { term: 'Short-term memory', also: ['short-term'], lesson: 'memory', def: 'What an agent remembers within one session: the conversation held in its context window.' },
  { term: 'Span', lesson: 'observability', def: 'One timed step inside a trace, such as a single model call or tool call, with its inputs and outputs.' },
  { term: 'Stop token', lesson: 'what-is-llm', def: 'A special token that tells the generation loop the answer is finished.' },
  { term: 'System prompt', lesson: 'prompting', def: 'Instructions from the app — role, rules, tone — that the model reads before every turn of the conversation.' },
  { term: 'Task', lesson: 'a2a', def: 'In A2A, a unit of work sent to another agent; it moves through states such as working, input-required and completed.' },
  { term: 'Temperature', lesson: 'what-is-llm', def: 'A sampling setting: below 1 makes the top token more likely, above 1 spreads probability to less likely tokens.' },
  { term: 'Token', also: ['tokens'], lesson: 'tokens-context', def: 'The unit a model reads and writes: a word, part of a word or punctuation. In English, about 4 characters.' },
  { term: 'Tokenizer', lesson: 'tokens-context', def: 'The component that splits text into tokens and maps each to a number the model can process.' },
  { term: 'Tool calling', lesson: 'tool-calling', def: 'A model requesting that your code run a named function with JSON arguments, then using the result.' },
  { term: 'Tool poisoning', lesson: 'mcp', def: 'Hiding malicious instructions in a tool\'s description or output so they reach the model.' },
  { term: 'Tool result', lesson: 'tool-calling', def: 'The output of a tool, sent back to the model as part of the conversation.' },
  { term: 'Trace', lesson: 'observability', def: 'A record of one request from start to finish, made of nested spans with timing, inputs, outputs and cost.' },
  { term: 'Trajectory', lesson: 'evals', def: 'The sequence of steps and tool calls an agent took, which evals can grade alongside the final answer.' },
  { term: 'Vector database', lesson: 'rag', def: 'A database that stores embeddings and quickly finds the ones nearest to a query.' },
  { term: 'Weights', lesson: 'what-is-llm', def: 'The billions of numbers learned in training that encode what a model knows; fixed after training.' },
  { term: 'Worker', lesson: 'multi-agent', def: 'A sub-agent that receives one focused task from an orchestrator, with its own tools and fresh context.' },
  { term: 'Workflow', lesson: 'agent-loop', def: 'A fixed sequence of LLM calls defined in code — simpler and more predictable than an agent.' },
];

// lookup by any lowercase spelling, including simple plurals
export const TERM = new Map();
for (const g of GLOSSARY) {
  for (const k of [g.term, ...(g.also || [])]) TERM.set(k.toLowerCase(), g);
}
export const findTerm = (text) => {
  const k = text.trim().toLowerCase();
  return TERM.get(k) || TERM.get(k.replace(/s$/, ''));
};
