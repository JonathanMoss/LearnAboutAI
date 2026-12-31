/**
 * Optional future LLM provider interface.
 * LearnAboutAI runs 100% self-contained without any external LLM or API key.
 * When you later configure LLM_PROVIDER=ollama (or openai) in docker-compose.yml,
 * this module provides the clean hook for live tutoring or real MCP demos.
 */

export interface LlmStatus {
  enabled: boolean;
  provider: 'none' | 'ollama' | 'openai';
  model: string | null;
}

export function getLlmStatus(): LlmStatus {
  const provider = (process.env.LLM_PROVIDER || 'none').toLowerCase();
  if (provider === 'ollama' && process.env.OLLAMA_BASE_URL) {
    return {
      enabled: true,
      provider: 'ollama',
      model: process.env.OLLAMA_MODEL || 'llama3.2',
    };
  }
  if (provider === 'openai' && process.env.OPENAI_API_KEY) {
    return {
      enabled: true,
      provider: 'openai',
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    };
  }
  return { enabled: false, provider: 'none', model: null };
}
