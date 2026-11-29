import whatIsLlm from './lessons/what-is-llm.js';
import tokensContext from './lessons/tokens-context.js';
import prompting from './lessons/prompting.js';
import choosingModels from './lessons/choosing-models.js';
import toolCalling from './lessons/tool-calling.js';
import structuredOutput from './lessons/structured-output.js';
import rag from './lessons/rag.js';
import webSearch from './lessons/web-search.js';
import agentLoop from './lessons/agent-loop.js';
import memory from './lessons/memory.js';
import planning from './lessons/planning.js';
import guardrails from './lessons/guardrails.js';
import mcp from './lessons/mcp.js';
import a2a from './lessons/a2a.js';
import computerUse from './lessons/computer-use.js';
import multiAgent from './lessons/multi-agent.js';
import handoffs from './lessons/handoffs.js';
import sharedState from './lessons/shared-state.js';
import evals from './lessons/evals.js';
import observability from './lessons/observability.js';
import cost from './lessons/cost.js';
import security from './lessons/security.js';

export const LESSONS = Object.fromEntries(
  [whatIsLlm, tokensContext, prompting, choosingModels, toolCalling, structuredOutput, rag, webSearch, agentLoop, memory,
    planning, guardrails, mcp, a2a, computerUse, multiAgent, handoffs, sharedState, evals, observability, cost, security].map((l) => [l.id, l]),
);

export const MODULES = [
  { id: 'foundations', num: '01', title: 'Foundations', tone: 'sand', blurb: 'What a language model is, what it actually reads, and how to brief it.', lessons: ['what-is-llm', 'tokens-context', 'prompting', 'choosing-models'] },
  { id: 'abilities', num: '02', title: 'Giving Models Abilities', tone: 'green', blurb: 'Tools, structured output, retrieval and search: reaching beyond the weights.', lessons: ['tool-calling', 'structured-output', 'rag', 'web-search'] },
  { id: 'agents', num: '03', title: 'Agents', tone: 'violet', blurb: 'The loop that turns a model into an agent — plus memory, planning and guardrails.', lessons: ['agent-loop', 'memory', 'planning', 'guardrails'] },
  { id: 'connecting', num: '04', title: 'Connecting Agents', tone: 'orange', blurb: 'Standard ways to plug agents into tools, other agents and whole computers.', lessons: ['mcp', 'a2a', 'computer-use'] },
  { id: 'multi', num: '05', title: 'Multi-Agent Systems', tone: 'blue', blurb: 'Teams of agents: delegating, handing off and staying in sync.', lessons: ['multi-agent', 'handoffs', 'shared-state'] },
  { id: 'production', num: '06', title: 'Agents in Production', tone: 'teal', blurb: 'Testing, tracing, cost and security for agents that real people rely on.', lessons: ['evals', 'observability', 'cost', 'security'] },
];

// every lesson in course order, and its "module.lesson" number
export const ORDER = MODULES.flatMap((m) => m.lessons);
export const NUMBER = Object.fromEntries(MODULES.flatMap((m, i) => m.lessons.map((id, j) => [id, `${i + 1}.${j + 1}`])));
