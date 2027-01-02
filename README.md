<div align="center">

# 🧠 LearnAboutAI — Family AI Academy

**A self-hosted, single-container Docker learning platform that takes learners from ages 11 to 52 from core AI intuition to hands-on mastery of Neural Networks, Reinforcement Learning, Neuroevolution, LLMs, Local AI Hardware, Agents, MCP, Real-World Projects, Corporate Safeguards, AI-Assisted Coding, and Google Antigravity.**

[![Docker](https://img.shields.io/badge/Docker-Single%20Container-2496ED?logo=docker&logoColor=white)](#quick-start-docker--home-lab)
[![Node.js](https://img.shields.io/badge/Node.js-24%20LTS-339933?logo=node.js&logoColor=white)](#architecture)
[![React](https://img.shields.io/badge/React-19%20%2B%20TypeScript-61DAFB?logo=react&logoColor=black)](#architecture)
[![SQLite](https://img.shields.io/badge/Storage-Built--in%20SQLite-003B57?logo=sqlite&logoColor=white)](#data-persistence--backups)
[![Self-Contained](https://img.shields.io/badge/100%25-Self--Contained%20%28Zero%20GPU%29-10b981)](#why-learnaboutai)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

</div>

---

## Table of Contents

- [Why LearnAboutAI?](#why-learnaboutai)
- [Key Features](#key-features)
- [12-Module Curriculum & Interactive Labs](#12-module-curriculum--interactive-labs)
- [Mastery Quiz & Mandatory Remediation Loop](#mastery-quiz--mandatory-remediation-loop)
- [Downloadable Family Toolkit & Certificates](#downloadable-family-toolkit--certificates)
- [Quick Start (Docker / Home Lab)](#quick-start-docker--home-lab)
- [Architecture](#architecture)
- [Data Persistence & Backups](#data-persistence--backups)
- [Accuracy & Automated Verification](#accuracy--automated-verification)
- [Optional Future Local LLM (Ollama) Hookup](#optional-future-local-llm-ollama-hookup)
- [Local Development](#local-development)
- [Security & Privacy Design](#security--privacy-design)
- [License](#license)

---

## Why LearnAboutAI?

AI is reshaping school, work, home labs, and software engineering—yet most resources are either too shallow ("just type better prompts") or too academic (dense graduate math). **LearnAboutAI** bridges the gap for the whole household:

- **Built for Ages 11 to 52:** Every walkthrough section adapts seamlessly between **Explorer** (visual analogies for ages ~11–14), **Standard** (clear everyday depth), and **Pro** (technical, architectural, and workplace depth).
- **Learn by Seeing & Tweaking:** All 12 interactive labs run at 60 FPS directly in the browser—no server GPU or external API keys required.
- **100% Private on Your Home Lab:** Runs cleanly on a mini-PC, NAS, Linux server, or ARM64 Raspberry Pi in one lightweight Docker container.

---

## Key Features

- **Netflix-Style Family Profiles:** Local profiles with custom avatars, accent colors, reading depth presets, optional salted-`scrypt` 4-digit PINs, and per-profile switches for the optional **Corporate AI**, **AI Coding**, and **Google Antigravity** tracks.
- **Visual Skill Tree & Mastery Badges:** Tiered progression map tracking section completion, quiz scores, flagged reviews, and earned badges.
- **12 Guided Walkthroughs + 12 Live Simulations:** Including a drawable Q-Learning **Maze Mouse**, 24-bot **Neuroevolution Walking Bots**, **Local LLM Hardware & Speed Simulator**, **Mini-LLM Tokenizer & Attention Studio**, **Agent Loop & Token-Cost Estimator**, **MCP JSON-RPC Sandbox**, a **Real-World 3D OpenSCAD / Home Assistant / Game Studio**, and a **Google Antigravity (v2.4.31) Configurator & Permission Simulator**.
- **Mastery Quizzes with Mandatory Remediation:** Missed answers lock quiz retry (enforced both in the UI and with HTTP `409` on the backend) until the learner revisits and confirms the exact linked tutorial section—then unlocks fresh variant questions!
- **Downloadable Toolkit & Certificates:** Export printable cheat sheets, a starter `AGENTS.md` file, real 3D-printable `.scad` models, Home Assistant `.yaml` automations, per-module study guides, and personalized SVG Mastery Certificates.
- **System / Light / Dark Theme Support:** Follows your OS color scheme by default with a 3-state override (`System` / `Light` / `Dark`).

---

## 12-Module Curriculum & Interactive Labs

```mermaid
flowchart TD
    M1["1. AI & ML Basics"] --> M2["2. Neural Networks"]
    M2 --> M3["3. Maze Mouse (RL)"]
    M2 --> M4["4. Walking Bots (Evolution)"]
    M2 --> M5["5. LLMs & Transformers"]
    M5 --> M6["6. Local LLMs & Hardware"]
    M5 --> M7["7. AI Agents & Costs"]
    M7 --> M8["8. MCP Protocol"]
    M6 --> M11["11. Real-World AI & Maker Projects"]
    M7 --> M11
    M6 --> M9["9. Corporate AI & Safeguards (Optional)"]
    M7 --> M9
    M8 --> M10["10. AI-Assisted Coding (Optional)"]
    M10 --> M12["12. Google Antigravity v2.4.31 (Optional)"]
```

| # | Module | Track | Badge | Interactive Browser Lab |
|---|---|---|---|---|
| **1** | **What is AI & Machine Learning?** | Core | Pattern Seeker | **Pattern Classifier Sandbox:** Linear vs. K=1 (overfitting) vs. K=5 with held-out test diamonds |
| **2** | **Neural Networks & Deep Learning** | Core | Network Architect | **Live Neural Net Playground:** Real backpropagation on XOR/AND/OR with live activations, 2D surface & loss curve |
| **3** | **Reinforcement Learning: The Maze Mouse** | Core | Maze Master | **AI Maze Mouse (Q-Learning):** Editable walls/traps/cheese, live Q-value heatmap arrows, $\epsilon$/$\alpha$/$\gamma$/speed sliders & `+50 Episodes` burst |
| **4** | **Neuroevolution & Natural Selection: Walking Bots** | Core | Evolutionary Engineer | **Walking Bots Physics Lab:** 24 neural-net stick walkers evolving across generations (Earth/Mars/Moon), live leader motor firing & fitness graph |
| **5** | **Language Models & Transformers (LLMs)** | Core | Transformer Whisperer | **Mini-LLM Studio:** Live subword Tokenizer (with token economics), Self-Attention spotlight & Temperature probability sampler |
| **6** | **Running Local LLMs & AI Hardware** | Core | Home Lab Alchemist | **Local LLM Hardware & Speed Simulator:** Hardware presets, `FP16`–`Q3` quantization, VRAM + KV-cache breakdown bar & live streaming tokens/sec preview |
| **7** | **AI Agents & The Modern Agent Landscape** | Core | Agent Commander | **Agent Loop & Cost Studio:** Plan → Act → Observe → Reflect → Human Approval loop, Available Agents Pros/Cons/Cost matrix & Token-Cost Estimator |
| **8** | **Model Context Protocol (MCP)** | Core | Protocol Connector | **MCP Host / Client / Server Sandbox:** Plug/unplug mock MCP servers, live JSON-RPC trace & interactive Approve/Deny Host Permission Gate |
| **9** | **Using AI in a Corporate Context & Safeguards** | Corporate | AI Guardian | **Corporate Safeguards Lab:** Interactive PII/secret redaction bench, indirect prompt-injection defense & Green/Amber/Red data triage |
| **10** | **Best Practices: AI-Assisted Coding** | Coding | AI Software Craftsperson | **AI Coding Workflow Studio:** Interactive Dev Prompt & Test-Regime Builder (live 0–100 score + risk audit), Code Diff Detective (SQLi, slopsquatting & gutted assertions) & Vibe vs. Spec-First comparison |
| **11** | **Real-World AI: Humanity, Smart Homes & Maker Projects** | Core | Real-World Builder | **Real-World Project Studio:** Downloadable parametric 3D-printable OpenSCAD (`.scad`), Home Assistant `.yaml` builder, family game specs & Humanity Impact explorer |
| **12** | **Using Google Antigravity (v2.4.31 Baseline)** | Optional (Antigravity) | Antigravity Pilot | **Antigravity Configurator & Permission Simulator:** Model & thinking-level advisor (`Hydrogen`/`Carbon`/`Neon`/`Orchestrator`), live `Deny > Ask > Allow` policy evaluator (`Request Review`/`Auto`/`Turbo`) & `/` slash command explorer |

---

## Mastery Quiz & Mandatory Remediation Loop

Every module concludes with a Mastery Quiz (`62 primary questions + 62 fresh retry variants = 124 questions` total):

1. Every quiz question maps directly to the exact `sectionId` that teaches that concept.
2. Scoring **5/5** awards the module's **Mastery Badge**.
3. Missing any question flags its linked section(s) for review and **locks quiz retries** (enforced on both client and server via HTTP `409 Conflict`).
4. Learners click **Review This Section**, revisit the highlighted concept & Key Takeaway, confirm review, and immediately unlock fresh variant questions to earn mastery.

---

## Downloadable Family Toolkit & Certificates

Open **Resources** from the top navigation bar (or **Study Guide** inside any module) to download or print:

- **Personalized Mastery Certificate (`.svg`)** displaying the learner's name, mastered badges, reading depth, and issue date
- **Family AI Quick-Reference Poster & Glossary** (`.md` + Print/PDF view)
- **Local LLM Hardware & Quantization Sizing Cheat Sheet** (`.md` + Print/PDF view)
- **Available AI Agents: Pros, Cons & Cost Comparison Sheet** (`.md` + Print/PDF view)
- **Family & Workplace AI Safety Charter** (`.md` + Print/PDF view)
- **Starter `AGENTS.md` Rules File** ready to drop into real software repositories
- **AI Software Dev Prompt & Testing Regime Cheat Sheet** (`.md` + Print/PDF view)
- **Google Antigravity Quick-Reference One-Pager (v2.4.31)** (`.md` + Print/PDF view)
- **Home Lab, 3D Printing & Game Creation Prompt Pack** (`.md` + Print/PDF view)
- **Per-Module Study Guides (`.md`)** dynamically tailored to your chosen `Explorer` / `Standard` / `Pro` depth + JSON progress export

---

## Quick Start (Docker / Home Lab)

### Prerequisites
- Docker and Docker Compose (`docker compose`) on any `x86_64` or `ARM64` host (Linux server, NAS, mini-PC, Raspberry Pi, macOS, or Windows).

### 1. Clone & Start
```bash
git clone https://github.com/JonathanMoss/LearnAboutAI.git
cd LearnAboutAI
docker compose up -d --build
```

### 2. Open in Your Browser
Visit **http://localhost:3000** (or `http://<your-server-ip>:3000` from any tablet or laptop on your home LAN).

### Custom Port & Bind Address
If port `3000` is already in use on your home lab, or if you want to bind to localhost behind a reverse proxy (e.g., Nginx):
```bash
APP_BIND_ADDR=127.0.0.1 APP_PORT=8080 docker compose up -d --build
```

### Updating to Latest Changes
```bash
git pull
docker compose up -d --build
```
Your family profiles and progress persist safely inside the named Docker volume `learnai_data`.

---

## Architecture

```text
LearnAboutAI/
├── Dockerfile                  # 4-stage build (shared -> verify + Vite build -> Server tsc -> Slim Node 24 runtime)
├── docker-compose.yml          # Hardened home lab deployment (read_only rootfs, /tmp tmpfs, learnai_data volume)
├── packages/
│   └── shared/                 # Shared curriculum data, types, DTO validators & unified Markdown AST
├── server/
│   └── src/
│       ├── index.ts            # Express server serving /api/* + compiled SPA + /api/health
│       ├── db.ts               # Built-in Node 24 node:sqlite (WAL mode, zero native C++ addons)
│       ├── migrations.ts       # Ordered PRAGMA user_version migrations
│       ├── auth/               # Salted scrypt PIN crypto & HMAC session cookies
│       ├── repositories/       # Prepared SQLite repositories (profiles, progress, reviews)
│       ├── services/           # Progress JSON importer & quiz grading helpers
│       ├── routes/
│       │   ├── profiles.ts     # Profile CRUD, PIN verification & family summary
│       │   └── progress.ts     # Section progress, server grading, 409 lock, reviews, attempts & import
│       └── llm/provider.ts     # Optional future Ollama / OpenAI adapter hook (disabled by default)
└── client/
    ├── scripts/
    │   └── verify-curriculum.ts # Automated curriculum integrity & simulation convergence tests
    └── src/
        ├── data/               # Downloadable toolkit resources
        ├── components/         # ProfilePicker, SkillTree, FamilyDashboard, ModuleView, QuizPanel, ResourcesHub
        └── components/labs/    # 12 lazy-loaded interactive Canvas/UI labs
```

---

## Data Persistence & Backups

All profiles, badges, section completions, and quiz history live in `/app/data/learnai.db` inside the named Docker volume `learnai_data`.

- **Back up the SQLite database (WAL-safe snapshot via `VACUUM INTO`):**
  ```bash
  docker exec learn-about-ai node server/dist/scripts/backup.js /tmp/learnai-backup.db
  docker cp learn-about-ai:/tmp/learnai-backup.db ./learnai-backup-$(date +%F).db
  docker exec learn-about-ai rm -f /tmp/learnai-backup.db
  ```
  *(Avoid copying `/app/data/learnai.db` directly while running in WAL mode, as recent writes may still live in `learnai.db-wal`.)*
- **Inspect container health:**
  ```bash
  curl http://localhost:3000/api/health
  ```

---

## Accuracy & Automated Verification

Every Docker build automatically runs `npm run verify` ([`client/scripts/verify-curriculum.ts`](client/scripts/verify-curriculum.ts)) against the production engines before compiling the production bundle, validating:

- **Curriculum Integrity:** All 12 modules, 62 primary questions, 62 retry variants, zero broken `sectionId` remediation links, valid prerequisites, and authoritative primary-source references on every module.
- **Production Simulation Mathematical Accuracy:**
  - Neural Network XOR backpropagation converges (`MSE < 0.02`).
  - Local LLM VRAM & KV-cache sizing formulas match real GGUF footprints (e.g., `8B Q4_K_M` fits 8 GB VRAM, `14B Q4_K_M @ 16K` fits 12 GB VRAM, `14B Q4_K_M @ 128K` exceeds 12 GB due to KV cache).
  - Q-Learning Maze Mouse converges reliably to a short path on the maze grid.

### Containerized QA, Coverage (≥90%), Linting & Playwright E2E

All quality checks run strictly inside Docker via [`docker-compose.test.yml`](docker-compose.test.yml) and [`.github/workflows/ci.yml`](.github/workflows/ci.yml), backed by Gherkin BDD specs in [`features/`](features/):

```bash
# Build, Biome check (lint + format), strict TypeScript (incl. e2e/), verify, BDD, Vitest coverage (>=90%) & npm audit (root + e2e/)
docker compose -f docker-compose.test.yml run --rm --build check

# Lint Dockerfiles with Hadolint
docker run --rm -i hadolint/hadolint:v2.12.0-alpine < Dockerfile
docker run --rm -i hadolint/hadolint:v2.12.0-alpine < Dockerfile.test

# Scan production image for fixable HIGH/CRITICAL vulnerabilities with Trivy
docker build -t learn-about-ai:ci .
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:0.77.0 image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 learn-about-ai:ci

# Build production image & run Playwright E2E suite against hardened read-only container
docker compose -f docker-compose.test.yml up --build --abort-on-container-exit --exit-code-from e2e e2e
docker compose -f docker-compose.test.yml down -v
```

---

## Optional Future Local LLM (Ollama) Hookup

LearnAboutAI runs **100% offline and self-contained** by default. When you are ready to connect a local Ollama instance on your home lab for future live-model extensions, uncomment these lines in [`docker-compose.yml`](docker-compose.yml):

```yaml
environment:
  - LLM_PROVIDER=ollama
  - OLLAMA_BASE_URL=http://host.docker.internal:11434
  - OLLAMA_MODEL=llama3.2
```

---

## Local Development

Requires Node.js 24+:

```bash
# Install workspace dependencies and build shared package
npm ci
npm run build:shared

# Terminal 1 — Backend API (port 3000)
npm --workspace=server run dev

# Terminal 2 — Frontend Vite Dev Server (port 5173, proxied to /api)
npm run verify
npm --workspace=client run dev
```

---

## Security & Privacy Design

- **Zero Telemetry & Zero External Calls:** All lessons, simulations, quizzes, and downloads run locally on your LAN.
- **Trusted LAN Only:** LearnAboutAI is designed for trusted home networks and does **not** implement multi-user internet authentication. Do not expose this container directly to the public internet without placing it behind an authenticating reverse proxy (HTTPS + access control).
- **Hardened Non-Root Container Runtime:** The production image runs as the unprivileged `node` user with `read_only: true` root filesystem, a bounded `noexec,nosuid` `/tmp` `tmpfs`, `cap_drop: ALL`, `no-new-privileges:true`, and a built-in Docker `HEALTHCHECK`. Set `APP_BIND_ADDR=127.0.0.1` when fronting with a reverse proxy.
- **Safe PIN Handling & Session Cookies:** Optional 4-digit profile PINs are hashed server-side with per-profile random salts via async `crypto.scrypt` and verified with `crypto.timingSafeEqual`; `pin_hash` is never returned in API responses. Successful PIN verification issues an `HttpOnly`, `SameSite=Lax`, HMAC-SHA256 signed session cookie (2-hour TTL) required for editing, deleting, or reading/updating progress on that PIN-protected profile. Set `SESSION_SECRET` in the environment if you want sessions to survive container restarts.
- **Parameterized SQL Everywhere:** All SQLite queries use parameterized placeholders (`?`).

---

## License

This project is licensed under the **GNU General Public License v3.0 (GPL-3.0)** — see the [LICENSE](LICENSE) file for full details.
