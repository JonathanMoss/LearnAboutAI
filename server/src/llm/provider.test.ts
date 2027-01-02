import { afterEach, describe, expect, it } from 'vitest';
import { getLlmStatus } from './provider.js';

function unsetEnv(key: string): void {
  Reflect.deleteProperty(process.env, key);
}

describe('getLlmStatus', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('defaults to disabled when LLM_PROVIDER is unset', () => {
    unsetEnv('LLM_PROVIDER');
    unsetEnv('OLLAMA_BASE_URL');
    unsetEnv('OPENAI_API_KEY');
    expect(getLlmStatus()).toEqual({ enabled: false, provider: 'none', model: null });
  });

  it('enables ollama with default or custom model when base URL is configured', () => {
    process.env.LLM_PROVIDER = 'OLLAMA';
    process.env.OLLAMA_BASE_URL = 'http://localhost:11434';
    unsetEnv('OLLAMA_MODEL');
    expect(getLlmStatus()).toEqual({ enabled: true, provider: 'ollama', model: 'llama3.2' });

    process.env.OLLAMA_MODEL = 'qwen2.5:7b';
    expect(getLlmStatus()).toEqual({ enabled: true, provider: 'ollama', model: 'qwen2.5:7b' });
  });

  it('stays disabled for ollama when OLLAMA_BASE_URL is missing', () => {
    process.env.LLM_PROVIDER = 'ollama';
    unsetEnv('OLLAMA_BASE_URL');
    expect(getLlmStatus()).toEqual({ enabled: false, provider: 'none', model: null });
  });

  it('enables openai when OPENAI_API_KEY is configured', () => {
    process.env.LLM_PROVIDER = 'openai';
    process.env.OPENAI_API_KEY = 'test-placeholder';
    unsetEnv('OPENAI_MODEL');
    expect(getLlmStatus()).toEqual({ enabled: true, provider: 'openai', model: 'gpt-4o-mini' });

    process.env.OPENAI_MODEL = 'gpt-4.1-mini';
    expect(getLlmStatus()).toEqual({ enabled: true, provider: 'openai', model: 'gpt-4.1-mini' });
  });

  it('stays disabled for openai when key is missing or provider is unknown', () => {
    process.env.LLM_PROVIDER = 'openai';
    unsetEnv('OPENAI_API_KEY');
    expect(getLlmStatus()).toEqual({ enabled: false, provider: 'none', model: null });

    process.env.LLM_PROVIDER = 'unknown';
    expect(getLlmStatus()).toEqual({ enabled: false, provider: 'none', model: null });
  });
});
