import { CURRICULUM_VERIFIED_DATE } from '@learn-about-ai/shared';
import type { DownloadableResource } from './resources.ts';

export const CORE_DOWNLOADABLE_RESOURCES: DownloadableResource[] = [
  {
    id: 'family-glossary',
    title: 'Family AI Quick-Reference Poster & Glossary',
    subtitle:
      'Plain-English definitions of AI, ML, Neural Nets, RL, LLMs, Quantization, Agents & MCP—ideal to print or keep on tablets.',
    category: 'Family Guide',
    filename: 'LearnAboutAI-Family-Quick-Reference.md',
    mime: 'text/markdown;charset=utf-8',
    printable: true,
    content: `# LearnAboutAI — Family AI Quick-Reference & Glossary
*Last verified: ${CURRICULUM_VERIFIED_DATE}*

## The Big Picture (From Broad to Specific)
- **Artificial Intelligence (AI):** Any computer system doing tasks that normally take human smarts.
- **Machine Learning (ML):** AI that discovers patterns from example data instead of following hand-coded if/else rules.
- **Deep Learning / Neural Networks:** Layers of tiny math switches ("neurons") connected by learned numbers called **weights** and **biases** (parameters).
- **Reinforcement Learning (RL):** Learning by trial, error, rewards (+points), and penalties (-points)—like our AI Maze Mouse.
- **Neuroevolution:** Evolving whole crowds of neural-network brains using natural selection, crossover, and mutation—like our Walking Bots.
- **Large Language Model (LLM):** A Transformer neural network trained to predict the next piece of text (**token**) using **Self-Attention**.
- **AI Agent:** An LLM equipped with **Tools** and a **Plan → Act → Observe → Reflect** loop to finish multi-step goals.
- **MCP (Model Context Protocol):** The "USB-C for AI"—one open standard connecting AI apps safely to tools, files, and services.

## Key Terms Everyone Should Know
| Term | Plain-English Meaning |
|---|---|
| **Overfitting** | Memorizing practice examples instead of learning the general rule (fails on new tests!). |
| **Token** | A word or piece of a word converted into a number (~4 characters / ~0.75 English words). |
| **Temperature** | Creativity dial: low (0.0–0.2) = precise & predictable; high (0.8–1.2) = creative; very high = chaotic. |
| **Hallucination** | Confident-sounding text an AI invented that isn't true—always check important facts! |
| **Quantization (Q4/Q8)** | Smart rounding of model weights so big AI brains fit on home computers (~70% smaller at Q4_K_M). |
| **Prompt Injection** | Sneaky instructions hidden in text/emails/PDFs trying to hijack an AI agent. |

## Golden Family AI Habits
1. **Co-Pilot, Never Autopilot:** Humans own the final answer—verify dates, math, medical info, and citations.
2. **Protect Private Info:** Never paste passwords, home addresses, or private work secrets into unapproved public AI chats.
3. **Keep Humans on Big Actions:** Always review before an agent sends an email, modifies important files, or buys anything.
`,
  },
  {
    id: 'local-llm-chart',
    title: 'Local LLM Hardware & Quantization Sizing Cheat Sheet',
    subtitle:
      'VRAM/Unified Memory sizing table (3B to 70B), quantization trade-offs, bandwidth speed formula, and starter Ollama commands.',
    category: 'Home Lab',
    filename: 'LearnAboutAI-Local-LLM-Hardware-Guide.md',
    mime: 'text/markdown;charset=utf-8',
    printable: true,
    content: `# Local LLM Hardware & Quantization Sizing Guide
*Last verified: ${CURRICULUM_VERIFIED_DATE}*

## Quick Memory Formula
\`Total Memory Needed ≈ Model Weights + KV Cache (Context) + ~1 GB Runtime Overhead\`

- **FP16 (16-bit):** ~2.0 GB per Billion parameters (baseline quality, huge footprint)
- **Q8_0 (8-bit):** ~1.06 GB per Billion parameters (virtually lossless)
- **Q4_K_M (4-bit — Home Lab Sweet Spot):** ~0.62 GB per Billion parameters (~95% quality retained, ~3x smaller & faster!)

## Practical Sizing Table (at Q4_K_M, ~8K–16K Context)
| Model Size | Weight Size | Recommended VRAM / Unified Pool | Great Hardware Match | Example Open-Weight Families |
|---|---:|---:|---|---|
| **3B–4B** | ~2.2 GB | 4–6 GB | Everyday Laptop, Mini PC, Pi 5 | Llama 3.2 3B, Qwen 2.5 3B, Gemma 3 4B |
| **7B–8B** | ~4.9 GB | 8 GB | RTX 3060/4060, 16 GB Mac | Llama 3.1 8B, Qwen 3 8B, Mistral 7B |
| **14B** | ~8.7 GB | 12–16 GB | RTX 4070 (12 GB), RTX 4060 Ti 16 GB | Qwen 2.5 14B, Phi-4 14B, DeepSeek-R1 14B |
| **27B–32B** | ~19.8 GB | 24–32 GB | RTX 3090/4090 (24 GB), 32–48 GB Mac | Qwen 2.5 Coder 32B, Gemma 3 27B |
| **70B** | ~43.4 GB | 48–64+ GB | Dual 24 GB GPUs or 64–128 GB Mac | Llama 3.3 70B, Qwen 72B |

## Speed Rule of Thumb
LLM text generation is **memory-bandwidth bound**:
\`Estimated Tokens/sec ≈ (Memory Bandwidth GB/s × 0.7) ÷ Active Model Size (GB)\`
- Keep **100% of layers + KV cache** inside GPU VRAM or Apple Silicon Unified Memory.
- Spilling even 25% of layers into slower DDR4/DDR5 system RAM ("CPU offload") cuts speed dramatically.

## Starter Home Lab Commands (Ollama)
\`\`\`bash
# Pull & chat with a fast 8B local model
ollama run qwen2.5:7b

# Check which layers are on GPU vs CPU right now
ollama ps

# Serve locally for Open WebUI / Home Assistant / LearnAboutAI
# Default API endpoint: http://<homelab-ip>:11434
\`\`\`
`,
  },
  {
    id: 'safety-charter',
    title: 'Family & Workplace AI Safety Charter',
    subtitle:
      'Traffic-light data rules (Green / Amber / Red), PII redaction checklist, and defense against indirect prompt injection.',
    category: 'Safety',
    filename: 'LearnAboutAI-AI-Safety-Charter.md',
    mime: 'text/markdown;charset=utf-8',
    printable: true,
    content: `# Family & Corporate AI Safety Charter
*Print, customize, and keep next to your workstation or home computer!*

## Traffic-Light Data Classification
- **🟢 GREEN (Public / Non-Sensitive):** Homework concept questions, recipe ideas, public code snippets, general brainstorming.
  - *Allowed on:* Any approved consumer, enterprise, or local AI tool.
- **🟡 AMBER (Internal / Personal Family Docs):** Company project plans, internal meeting notes, family budgets, private journals.
  - *Allowed on:* **Enterprise Zero-Data-Retention (ZDR)** accounts OR **100% Local Home Lab Models** (Ollama) ONLY. Never paste into free consumer accounts!
- **🔴 RED (Secrets, Credentials & Regulated PII):** Passwords, API keys, bank/card numbers, government IDs, customer personal records, medical IDs.
  - *Rule:* **NEVER paste into AI prompts.** Redact with placeholders like \`[CUSTOMER_NAME]\` or \`[REDACTED_KEY]\` first.

## The "Lethal Trifecta" Agent Safeguard
Never let an AI agent combine all three without human confirmation:
1. Reading untrusted external text (emails, websites, third-party PDFs)
2. Accessing private internal files or databases
3. Calling external write/send tools (sending emails, posting online, deleting files, spending money)

## 4-Step Verification Checklist Before Shipping AI Work
- [ ] **PII & Secrets Scrubbed?** No names, keys, or confidential data leaked.
- [ ] **Facts & Numbers Checked?** Dates, calculations, citations, and policies verified against real primary sources.
- [ ] **Tools / Permissions Reviewed?** Every write/external agent action approved intentionally.
- [ ] **Human Ownership Confirmed?** You read, understood, and stand behind the final output.
`,
  },
  {
    id: 'agents-md-template',
    title: 'Starter AGENTS.md File for AI Coding Projects',
    subtitle:
      'Drop this ready-to-edit rules file into any software repository so coding agents follow your conventions and safety checks.',
    category: 'Coding',
    filename: 'AGENTS.md',
    mime: 'text/markdown;charset=utf-8',
    printable: true,
    content: `# AGENTS.md — Repository Rules for AI Coding Agents

## Project Overview
- **Purpose:** <1-sentence summary of what this app does>
- **Tech Stack:** <e.g., TypeScript, React + Vite, Node 22 + Express, SQLite>
- **Run Tests:** \`npm test\`
- **Typecheck / Build:** \`npm run build\`

## Engineering Principles (Required)
1. **Plan Before Large Edits:** For changes touching >2 files or schema/API contracts, outline a concise plan and wait for confirmation before coding.
2. **Small, Focused Diffs:** Keep edits tightly scoped to the requested task. Do not opportunistically refactor unrelated files.
3. **Never Weaken Tests:** When fixing a bug, reproduce it with a failing test first, fix the root cause, and verify all tests pass without deleting or loosening existing assertions.
4. **Security & Dependencies:**
   - Never hardcode secrets, tokens, or credentials.
   - Always use parameterized SQL queries—never string-concatenate user input into SQL.
   - Do not add new third-party dependencies without confirming the package name exists and explaining why it is needed.
5. **Git Hygiene:** Assume the user reviews every \`git diff\`. Keep code readable, modular, and free of duplicated copy-paste helpers.

## Verification Checklist Before Finishing
- [ ] Typecheck passes with zero errors
- [ ] Automated tests pass (and new behavior is covered)
- [ ] Diff reviewed for edge cases, security, and clarity
`,
  },
];
