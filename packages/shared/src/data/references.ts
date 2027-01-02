import type { ReferenceLink } from '../types/curriculum.js';

export const CURRICULUM_VERIFIED_DATE = 'December 2026';
export const CURRICULUM_VERIFIED_ISO = '2026-12-15';

export const MODULE_REFERENCES: Record<string, ReferenceLink[]> = {
  m1: [
    {
      title: 'Google Machine Learning Crash Course',
      url: 'https://developers.google.com/machine-learning/crash-course',
      note: 'Free visual foundation on features, loss, and overfitting.',
    },
    {
      title: 'Scikit-Learn User Guide (Supervised Learning)',
      url: 'https://scikit-learn.org/stable/supervised_learning.html',
      note: 'Authoritative reference for linear classifiers & KNN.',
    },
  ],
  m2: [
    {
      title: '3Blue1Brown — Neural Networks Video Series',
      url: 'https://www.3blue1brown.com/topics/neural-networks',
      note: 'Best visual intuition for weights, layers, and backpropagation.',
    },
    {
      title: 'TensorFlow Playground',
      url: 'https://playground.tensorflow.org/',
      note: 'Classic browser neural-network sandbox.',
    },
  ],
  m3: [
    {
      title: 'Sutton & Barto — Reinforcement Learning (2nd Ed., Free PDF)',
      url: 'http://incompleteideas.net/book/the-book-2nd.html',
      note: 'The foundational textbook on MDPs, Q-Learning, and TD methods.',
    },
  ],
  m4: [
    {
      title: 'Nature of Code — Genetic Algorithms (Free Online Book)',
      url: 'https://natureofcode.com/genetic-algorithms/',
      note: 'Accessible interactive guide to fitness, selection, crossover, and mutation.',
    },
    {
      title: 'NASA Evolved Antenna (ST5 Mission)',
      url: 'https://www.nasa.gov/missions/st5/',
      note: 'Real-world spacecraft hardware designed via evolutionary algorithms.',
    },
  ],
  m5: [
    {
      title: 'Attention Is All You Need (Vaswani et al., 2017)',
      url: 'https://arxiv.org/abs/1706.03762',
      note: 'Original Transformer paper introducing self-attention.',
    },
    {
      title: 'Andrej Karpathy — Intro to Large Language Models',
      url: 'https://www.youtube.com/watch?v=zjkBMFhNj_g',
      note: 'Clear, accurate walkthrough of tokenization, training, and hallucinations.',
    },
  ],
  m6: [
    {
      title: 'Ollama Documentation & Model Library',
      url: 'https://ollama.com/library',
      note: 'Official catalog of open-weight models and local serving setup.',
    },
    {
      title: 'llama.cpp Quantization Reference (GGUF)',
      url: 'https://github.com/ggml-org/llama.cpp',
      note: 'Source reference for Q4_K_M, Q8_0, KV cache, and hardware backends.',
    },
  ],
  m7: [
    {
      title: 'Anthropic — Building Effective Agents',
      url: 'https://www.anthropic.com/research/building-effective-agents',
      note: 'Clear distinction between workflows vs. autonomous agents and guardrails.',
    },
    {
      title: 'ReAct: Synergizing Reasoning and Acting in Language Models',
      url: 'https://arxiv.org/abs/2210.03629',
      note: 'Foundational paper behind the Plan -> Act -> Observe agent loop.',
    },
  ],
  m8: [
    {
      title: 'Model Context Protocol — Official Specification',
      url: 'https://modelcontextprotocol.io/',
      note: 'Canonical spec for Host, Client, Server, Tools, Resources, and Prompts.',
    },
  ],
  m9: [
    {
      title: 'OWASP Top 10 for LLM Applications',
      url: 'https://genai.owasp.org/llm-top-10/',
      note: 'Industry-standard security reference on Prompt Injection and Sensitive Data Disclosure.',
    },
    {
      title: 'NIST AI Risk Management Framework (AI RMF)',
      url: 'https://www.nist.gov/itl/ai-risk-management-framework',
      note: 'Enterprise governance, accountability, and verification standards.',
    },
  ],
  m10: [
    {
      title: 'OWASP Secure Coding Practices',
      url: 'https://owasp.org/www-project-secure-coding-practices-quick-reference-guide/',
      note: 'Essential review checks (parameterized SQL, input validation, dependency safety).',
    },
    {
      title: 'AGENTS.md Open Convention',
      url: 'https://agents.md/',
      note: 'Standard markdown format for giving coding agents clean project instructions.',
    },
  ],
  m11: [
    {
      title: 'Home Assistant Assist (Local Voice Pipeline)',
      url: 'https://www.home-assistant.io/voice_control/',
      note: 'Official docs for running Whisper + Ollama + Piper locally.',
    },
    {
      title: 'OpenSCAD Parametric 3D CAD',
      url: 'https://openscad.org/documentation.html',
      note: 'Free open-source scriptable 3D CAD tool for 3D printing.',
    },
    {
      title: 'AlphaFold Protein Structure Database',
      url: 'https://alphafold.ebi.ac.uk/',
      note: 'Open database of 200M+ AI-predicted protein structures.',
    },
  ],
  m12: [
    {
      title: 'Google Antigravity — Models & Thinking Levels',
      url: 'https://antigravity.google/docs/models',
      note: 'Official guide to Gemini Neon, Carbon, Hydrogen, Orchestrator & effort levels.',
    },
    {
      title: 'Google Antigravity — Agent Permissions & Sandbox',
      url: 'https://antigravity.google/docs/permissions',
      note: 'Official reference for Request Review, Auto, Turbo, and Deny > Ask > Allow precedence.',
    },
    {
      title: 'Google Antigravity — Slash Commands & Cheat Sheet',
      url: 'https://antigravity.google/docs/slash-commands',
      note: 'Complete guide to /plan, /grill-me, /browser, /compact, /btw, /learn & CLI commands.',
    },
  ],
};
