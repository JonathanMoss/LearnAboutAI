import type { ModuleDefinition } from '../../types/curriculum.js';

export const AGENTS_AND_MCP_MODULES: ModuleDefinition[] = [
  {
    id: 'm7',
    order: 7,
    shortTitle: 'AI Agents',
    title: 'AI Agents & The Modern Agent Landscape',
    subtitle:
      'How AI evolved from passive chatbots into goal-driven agents that plan, use tools, and inspect results.',
    track: 'core',
    prerequisites: ['m5'],
    estimatedMinutes: 13,
    lastReviewed: '2026-12-15',
    badgeName: 'Agent Commander',
    badgeIcon: 'Bot',
    accent: '#3b82f6',
    labType: 'agent-loop',
    labTitle: 'Interactive Agent Loop & Landscape Simulator',
    labGoal:
      'Step through a live Plan -> Act -> Observe -> Reflect agent execution (including error recovery!) and compare real-world agent types.',
    sections: [
      {
        id: 'm7-s1',
        title: 'Chatbot vs. Workflow vs. AI Agent',
        tagline: 'Giving an LLM hands, eyes, and a loop turns a talker into a doer.',
        body: {
          explorer:
            "A regular Chatbot is like a genius locked in a room with only a notepad: you slide a question under the door, and it slides an answer back. It cannot check today's weather, run your code, or look at your calendar!\n\nAn AI Agent gets a backpack full of **Tools** (search, calculator, files, browser) and a **Loop**: it thinks of a plan, uses a tool, looks at what came back, fixes mistakes if something broke, and keeps going until your goal is done!",
          standard:
            'People call everything an "agent" today, so it helps to separate three distinct levels of autonomy:\n1. Chatbot (Single Turn): Prompt -> Response. No tools, no multi-step loop.\n2. AI Workflow (Fixed Pipeline): Human-coded steps where an LLM fills in specific boxes (e.g., Step 1 summarize email -> Step 2 classify -> Step 3 draft reply). Predictable and cheap!\n3. AI Agent (Dynamic Loop): Given a goal and tools, the LLM itself decides WHICH tool to call next, inspects the result, recovers from errors, and decides when the task is complete.',
          pro: 'An agent is an LLM executing a closed control loop over an environment: `Observe -> Reason/Plan -> Invoke Tool -> Observe Output -> Repeat until Termination`. Unlike deterministic DAG workflows, agents dynamically choose control flow at runtime.\n\nEngineering rule of thumb: prefer simple prompts or deterministic workflows whenever steps are known upfront; reach for autonomous agent loops when the path depends unpredictably on intermediate tool observations.',
        },
        keyTakeaway: {
          explorer:
            'Chatbots only talk; Workflows follow fixed steps; AI Agents plan, use tools, check results, and adapt until the goal is done!',
          standard:
            'An AI Agent pairs an LLM brain with tools and a feedback loop so it can dynamically plan, act, observe, and self-correct.',
          pro: 'Agents trade deterministic workflow predictability for dynamic runtime control flow driven by iterative tool observations.',
        },
        realWorldExample:
          'Asking "How do I fix this error?" is a chatbot; telling a coding agent "Reproduce this bug, fix it, and run the test suite until it passes" is an agent loop.',
      },
      {
        id: 'm7-s2',
        title: 'The Agent Loop: Plan, Act, Observe, Reflect',
        tagline: 'Why observing real tool output makes agents dramatically smarter than solo LLMs.',
        body: {
          explorer:
            'Suppose you ask an agent to plan a Saturday family picnic. Instead of guessing the weather, the agent runs a 4-beat rhythm:\n• Plan: "First I should check Saturday\'s forecast and family calendar."\n• Act: Calls `get_weather("Saturday")`.\n• Observe: Sees "80% chance of thunderstorms!"\n• Reflect: "Uh-oh! Better switch to an indoor museum plan and check ticket hours!"',
          standard:
            'The secret superpower of agents is **closed-loop error recovery**. Even a brilliant LLM makes mistakes on its first try—a typo in a query, a missing file, or a failed unit test.\n\nBecause the agent receives the real tool output (e.g., an error message or test failure), it can **Reflect**, adjust its hypothesis, and try a corrected action—turning one-shot guesswork into iterative problem solving.',
          pro: 'This ReAct (Reason + Act) pattern grounds reasoning in environment feedback. Production agents augment this loop with structured memory (short-term scratchpad + long-term vector/key-value memory), max-iteration budgets, loop-detection guards, and human-in-the-loop approval checkpoints before irreversible side effects.',
        },
        keyTakeaway: {
          explorer:
            'Agents work in a loop—Plan, Act, Observe, Reflect—so they can notice mistakes and fix them on the fly!',
          standard:
            'The Plan -> Act -> Observe -> Reflect loop lets agents verify reality via tools and recover from intermediate errors.',
          pro: 'Closed-loop tool feedback transforms open-loop LLM generation into grounded iterative execution—requiring step budgets and approval gates.',
        },
        realWorldExample:
          'A coding agent writes a fix, runs `npm test`, reads a failing assertion, patches the edge case, and re-runs until every test turns green.',
      },
      {
        id: 'm7-s3',
        title: 'Current AI Agents: Pros, Cons & Real-World Costs',
        tagline:
          "Comparing today's consumer, coding, research, and home-lab agents—and how token pricing actually works.",
        body: {
          explorer:
            'Not all AI agents do the same job—or cost the same! Today you can choose from:\n• **Everyday & Research Assistants (ChatGPT, Gemini, Claude, Perplexity):** Free tiers are awesome for homework & learning; paid plans (~$20/month) unlock smarter brains, file reading, and Deep Research.\n• **Coding Agents (Antigravity, Claude Code, Codex, Cursor, GitHub Copilot):** Built to read whole code projects, run tests, and fix bugs. Amazing superpowers—but heavy use can hit subscription limits or pay-per-token API bills.\n• **Local & Home-Lab Agents (Ollama + Open WebUI, Home Assistant Assist, Aider/Cline):** $0 per token and 100% private on your own server, though less smart than top cloud agents unless you have strong GPU hardware!',
          standard:
            'Choosing an agent means weighing **Capability vs. Privacy vs. Cost**:\n• **All-Round / Research Agents (ChatGPT, Gemini, Claude, Perplexity):** *Pros:* Zero setup, frontier reasoning, web research, connectors. *Cons:* Cloud privacy limits on consumer tiers; rate caps on heavy tasks. *Cost:* Free tier, ~$20/mo standard subscription, or $100–$200/mo heavy-usage tiers.\n• **Coding Agents (Antigravity, Claude Code, Codex, Cursor, Copilot):** *Pros:* Deep repo editing, terminal tests, MCP tools. *Cons:* Can burn huge token budgets on big loops if unmanaged. *Cost:* Bundled ~$10–$20/mo starter plans up to $100–$200/mo pro tiers, or Pay-As-You-Go API (~$0.50–$15 per 1M tokens depending on model size).\n• **Open-Source / Local Agents (Aider, Cline, OpenCode + Ollama, n8n, Home Assistant Assist):** *Pros:* Complete privacy, $0/token, customizable. *Cons:* Upfront hardware cost, more setup, smaller models struggle on long complex multi-step chains.',
          pro: 'Agent economics differ sharply from chatbots: every loop step re-sends the growing system prompt, tool schemas, and prior tool outputs as input tokens (`O(k^2)` token growth over `k` turns without compaction!).\n\nCost-control levers:\n• **Model Routing:** Use fast, cheap models (~$0.15–$1/1M tokens) or local Ollama for triage/summarization, and reserve frontier models ($3–$15+/1M input, $15–$75/1M output) for hard architecture & debugging.\n• **Prompt Caching:** Reusing static system prompts & repo context cuts repeated input token costs by 75–90%.\n• **Predictable Tiers vs. API:** Flat subscriptions ($20–$200/mo) cap family/developer spend, whereas raw APIs offer zero-retention enterprise contracts and elastic burst capacity—always set hard monthly spend alerts!',
        },
        keyTakeaway: {
          explorer:
            'Free & ~$20/month cloud agents are great for everyday learning, coding agents power big software builds, and local home-lab agents cost $0/token with full privacy!',
          standard:
            'Compare agents across capability, privacy, and pricing (Free, ~$20/mo subscriptions, Pay-As-You-Go APIs, or $0/token local)—and watch out for multi-step token growth.',
          pro: 'Manage agent unit economics with model routing, prompt caching, context compaction, and strict spend caps—balancing flat subscriptions, ZDR APIs, and local inference.',
        },
        realWorldExample:
          'A single 15-turn coding agent session on a large codebase can consume 300,000+ input tokens—costing just pennies with prompt caching or a cheap model, or several dollars on an uncached frontier API!',
        callout: {
          label: 'Compare Real Agents & Costs Below!',
          text: 'Open the Interactive Lab and click "Compare Available Agents (Pros, Cons & Cost)" + try the Agent Token-Cost Estimator!',
          tone: 'aha',
        },
      },
      {
        id: 'm7-s4',
        title: 'Knowing When NOT to Use an Autonomous Agent',
        tagline: 'Reliability, cost, latency, and human-in-the-loop checkpoints.',
        body: {
          explorer:
            'Agents are exciting, but you don\'t need a robot chef to toast a piece of bread! Sometimes a simple checklist or a quick single question is faster, cheaper, and way less likely to go sideways.\n\nWatch the Agent Loop Simulator below: see how an agent recovers from a broken tool call—and notice why we put a **"Human Approval"** stop sign before it actually books or sends anything permanent!',
          standard:
            'Every loop iteration costs extra tokens, time, and a small chance of compounding errors (if each step is 95% reliable, a 15-step chain has less than a 50% chance of zero hiccups!).\n\nBest practices for trustworthy agents:\n• Start with read-only tools before granting write/delete access.\n• Put Human-in-the-Loop (HITL) approval on irreversible actions (payments, emails, database writes).\n• Cap maximum iterations so a confused agent cannot spin in an expensive infinite loop.',
          pro: 'Compounding error rates (`p^n`) make unguarded long-horizon autonomy fragile. Production agent reliability relies on deterministic scaffolding around probabilistic LLM steps: strict JSON tool schemas, idempotent actions, sandboxed execution environments, loop budgets, observability traces, and explicit approval gates on state-mutating operations.',
        },
        keyTakeaway: {
          explorer:
            "Keep a human in the driver's seat for big actions (sending, deleting, paying) and set step limits so agents never spin forever.",
          standard:
            'Because small per-step errors compound across loops, reliable agents use read-only defaults, iteration limits, and human approval for risky actions.',
          pro: 'Constrain autonomous risk via sandboxed tool execution, step budgets, deterministic validation, and HITL gates on irreversible mutations.',
        },
        realWorldExample:
          'Good coding agents run read-only file searches automatically, but ask your confirmation before running destructive commands or pushing code to production.',
      },
    ],
    quiz: [
      {
        id: 'm7-q1',
        sectionId: 'm7-s1',
        prompt: 'What turns a standard LLM chatbot into an AI Agent?',
        options: [
          'Giving the LLM access to Tools and a feedback loop so it can plan, act, observe results, and iterate toward a goal',
          'Removing its context window',
          'Making it answer in rhymes',
          'Using a darker color theme',
        ],
        correctIndex: 0,
        explanation:
          'Tools + a dynamic Plan/Act/Observe loop enable an LLM to interact with the world and solve multi-step tasks autonomously.',
        retryVariant: {
          prompt: 'How does an AI Workflow differ from an autonomous AI Agent?',
          options: [
            'There is no difference at all',
            'A workflow follows fixed, human-defined steps, while an agent dynamically chooses which tools and steps to take based on intermediate results',
            'A workflow never uses AI',
            'An agent cannot use tools',
          ],
          correctIndex: 1,
          explanation:
            'Workflows execute predictable predefined pipelines; agents decide their own next steps dynamically during execution.',
        },
      },
      {
        id: 'm7-q2',
        sectionId: 'm7-s2',
        prompt: 'Why is the "Observe -> Reflect" part of the Agent Loop so powerful?',
        options: [
          'It increases hardware VRAM automatically',
          'It turns off the internet',
          'It allows the agent to inspect real tool output or error messages and correct its approach instead of blindly guessing once',
          'It makes the agent skip all tools',
        ],
        correctIndex: 2,
        explanation:
          'Observing real feedback (like a test failure or weather report) lets the agent self-correct and adapt its plan.',
        retryVariant: {
          prompt:
            'In the Agent Loop, what happens immediately after an agent executes a tool call (Act)?',
          options: [
            'It immediately deletes its memory',
            'It shuts down the server',
            'It ignores the output',
            'Observe — it reads the actual result or error returned by the tool',
          ],
          correctIndex: 3,
          explanation:
            'After acting via a tool, the agent observes the returned data to inform its next reflection and decision.',
        },
      },
      {
        id: 'm7-q3',
        sectionId: 'm7-s3',
        prompt:
          'Which type of AI agent is specifically designed to read a codebase, edit files, run terminal tests, and fix bugs?',
        options: [
          'A Coding Agent',
          'A basic spellchecker',
          'A Q-Table maze mouse',
          'A music-streaming recommender',
        ],
        correctIndex: 0,
        explanation:
          'Coding agents combine LLM reasoning with file, terminal, git, and test-runner tools to engineer software iteratively.',
        retryVariant: {
          prompt:
            'When does a Browser / Computer-Use Agent make the most sense compared to an API-tool agent?',
          options: [
            'Never—browsers cannot be automated',
            'When a website or legacy application has no clean API and must be operated through visual buttons and forms',
            'Whenever a fast structured API already exists',
            'For doing simple arithmetic like 2 + 2',
          ],
          correctIndex: 1,
          explanation:
            'Structured APIs are faster and more reliable, so browser/computer-use agents shine when no API is available.',
        },
      },
      {
        id: 'm7-q4',
        sectionId: 'm7-s3',
        prompt:
          'Why can an autonomous AI Agent cost significantly more in API tokens than a single-turn chatbot question?',
        options: [
          'Because chatbots do not use tokens at all',
          'Because local Ollama charges $10 per prompt',
          'Because each loop turn re-sends the growing conversation, tool schemas, and tool outputs as input tokens—multiplying total tokens used',
          'Because agents charge extra for every color on screen',
        ],
        correctIndex: 2,
        explanation:
          'Multi-step agent loops accumulate context across turns, making prompt caching, context compaction, model routing, and step budgets key for cost control.',
        retryVariant: {
          prompt:
            'Which strategy gives a family or team the best balance of capability, privacy, and cost across available AI agents?',
          options: [
            'Always run the most expensive frontier API without spend limits for simple spellchecking',
            'Avoid checking any pricing tiers or rate limits',
            'Disable prompt caching permanently',
            'Use cheap/free or $0-per-token local models for everyday & private tasks, and reserve paid frontier cloud agents for hard reasoning or large coding jobs',
          ],
          correctIndex: 3,
          explanation:
            'Matching model tier to task complexity (model routing + local privacy where needed) maximizes quality while keeping costs predictable.',
        },
      },
      {
        id: 'm7-q5',
        sectionId: 'm7-s4',
        prompt:
          'What is a key best practice when designing or using an AI agent that can send emails or modify production data?',
        options: [
          'Use least-privilege read-only defaults, set iteration limits, and require Human-in-the-Loop approval before irreversible actions',
          'Disable all logging so nobody sees mistakes',
          'Let it run without checking its output',
          'Grant unrestricted admin access with unlimited retries',
        ],
        correctIndex: 0,
        explanation:
          'Least-privilege permissions, step caps, and explicit human confirmation protect against compounding errors and unintended actions.',
        retryVariant: {
          prompt:
            'Why can a 20-step autonomous agent chain be risky even if each individual step is 95% reliable?',
          options: [
            'Because tokens expire after 10 seconds',
            'Small per-step errors compound across steps, increasing the chance something goes off track without checkpoints or validation',
            'Because 95% × 20 equals 1900% reliability',
            'Because agents stop working after 5 steps',
          ],
          correctIndex: 1,
          explanation:
            'Compounding probability (0.95^20 ≈ 36%) means multi-step chains need verification, error recovery, and bounded scope.',
        },
      },
    ],
  },
  {
    id: 'm8',
    order: 8,
    shortTitle: 'MCP Protocol',
    title: 'Model Context Protocol (MCP)',
    subtitle:
      'The "USB-C for AI" standard connecting any AI app securely to tools, data sources, and workflows.',
    track: 'core',
    prerequisites: ['m7'],
    estimatedMinutes: 13,
    lastReviewed: '2026-12-15',
    badgeName: 'Protocol Connector',
    badgeIcon: 'Plug',
    accent: '#14b8a6',
    labType: 'mcp-sandbox',
    labTitle: 'MCP Host / Client / Server Sandbox',
    labGoal:
      'Toggle MCP servers on/off, send a request, inspect live JSON-RPC discovery & tool calls, and test the Permission Gate!',
    sections: [
      {
        id: 'm8-s1',
        title: 'The "USB-C for AI" Problem MCP Solves',
        tagline: 'Why connecting N AI apps to M tools used to be a tangled mess of custom cables.',
        body: {
          explorer:
            'Remember when every phone, camera, and speaker needed its own weird charger cable? Before USB-C, your junk drawer was a giant knot of incompatible wires!\n\nAI apps had the exact same problem: every AI app needed custom glue code to talk to Google Drive, GitHub, Slack, or your home server. **MCP (Model Context Protocol)** is like **USB-C for AI**—build ONE standard MCP connector for a tool, and ANY compatible AI app can plug right into it!',
          standard:
            "Without a shared protocol, connecting 5 AI apps to 20 tools required `5 × 20 = 100` custom integrations (the M × N problem). Every time an API changed, everyone's custom plugin broke.\n\nCreated as an open standard, the **Model Context Protocol (MCP)** turns that into `M + N`: tool owners build a single **MCP Server**, and AI apps implement an **MCP Client**—instantly unlocking a whole ecosystem of plug-and-play integrations across local and cloud models alike.",
          pro: 'MCP standardizes context and capability exchange between LLM applications and external systems over JSON-RPC 2.0 (supporting both local `stdio` subprocesses and remote `Streamable HTTP` transports).\n\nBy decoupling tool implementation from host application code, teams avoid vendor lock-in: the exact same internal Postgres or Jira MCP server works across desktop assistants, IDE coding agents, and custom home-lab workflows.',
        },
        keyTakeaway: {
          explorer:
            'MCP is like USB-C for AI—one universal plug that connects any AI app to any tool or data source!',
          standard:
            'MCP replaces messy custom M × N tool plugins with one open standard (M + N) shared across AI apps and tool servers.',
          pro: 'MCP standardizes tool/context integration via JSON-RPC 2.0 over stdio or Streamable HTTP, decoupling capability providers from AI hosts.',
        },
        realWorldExample:
          'You can plug the exact same GitHub or Home Assistant MCP server into an IDE coding agent, a desktop AI app, or your own local Ollama runner without rewriting it.',
      },
      {
        id: 'm8-s2',
        title: 'Host, Client & Server Architecture',
        tagline: 'Who talks to whom when an AI uses an MCP tool?',
        body: {
          explorer:
            'MCP has three clear team members:\n1. **MCP Host:** The AI app you are using (like your coding IDE or chat app).\n2. **MCP Client:** The neat plug adapter living inside the Host that manages one connection.\n3. **MCP Server:** A small helper program wrapping a specific tool (like your Calendar, Weather, or Local Files) and answering requests cleanly.',
          standard:
            "Understanding the three roles keeps MCP crystal clear:\n• **Host:** The user-facing AI application coordinating the LLM, UI, and security permissions.\n• **Client:** Protocol connector inside the Host maintaining a 1:1 stateful session with a server.\n• **Server:** Lightweight service (local script or remote HTTPS endpoint) exposing specific capabilities with strict JSON schemas.\n\nCrucially, the **Host** stays in charge of security—the LLM never gets direct raw access to your computer without going through the Host's permission rules!",
          pro: "Session lifecycle: on startup, the MCP Client performs a capability handshake (`initialize`), then discovers available endpoints (`tools/list`, `resources/list`, `prompts/list`). The Host injects discovered tool schemas into the LLM's system context. When the model emits a tool call, the Host validates permissions, dispatches `tools/call` over JSON-RPC, and returns the structured result to the model.",
        },
        keyTakeaway: {
          explorer:
            'The Host (your AI app) uses Clients to connect to small MCP Servers—and the Host guards your permissions.',
          standard:
            'MCP cleanly separates the Host (AI app + security gate), Client (1:1 protocol bridge), and Server (tool/data provider).',
          pro: 'Dynamic capability discovery (initialize -> tools/list -> tools/call) lets Hosts orchestrate multiple isolated MCP Servers safely.',
        },
        realWorldExample:
          'Inside an IDE coding agent (Host), one MCP Client talks to a local filesystem server while another talks to a remote documentation server.',
      },
      {
        id: 'm8-s3',
        title: 'The Three Primitives: Tools, Resources & Prompts',
        tagline:
          "MCP isn't just for clicking buttons—it shares live data and reusable templates too.",
        body: {
          explorer:
            'An MCP Server can offer three kinds of superpowers:\n• **Tools (Actions):** Verbs the AI can DO—like `search_recipes`, `create_reminder`, or `run_query`.\n• **Resources (Read-Only Data):** Nouns the AI can READ—like a family grocery list file, a database table schema, or sensor logs.\n• **Prompts (Templates):** Handy reusable starter workflows—like a `/weekly-review` shortcut!',
          standard:
            "MCP organizes server capabilities into three clear primitives:\n1. **Tools (Model-Controlled):** Executable functions with typed JSON input schemas that the LLM can decide to invoke (subject to user approval).\n2. **Resources (App/User-Controlled):** Structured read-only context identified by URIs (e.g., `file:///notes.md`, `db://schema`) attached into the model's context.\n3. **Prompts (User-Controlled):** Parameterized reusable prompt templates surfaced as slash commands or quick actions.",
          pro: 'Separating read-only **Resources** from side-effecting **Tools** (which can carry annotations like `readOnlyHint` and `destructiveHint`) enables fine-grained policy enforcement. Meanwhile, standardized **Prompts** let platform teams distribute vetted domain workflows across an organization directly from the MCP server.',
        },
        keyTakeaway: {
          explorer:
            'MCP Servers share Tools (actions to do), Resources (info to read), and Prompts (reusable templates).',
          standard:
            'Tools execute actions, Resources supply read-only URI context, and Prompts provide reusable workflow templates.',
          pro: 'The three MCP primitives separate model-invoked execution (Tools), context retrieval (Resources), and user-triggered workflows (Prompts).',
        },
        realWorldExample:
          'A Home Lab MCP server might expose CPU/disk metrics as a Resource, `restart_container` as a permission-gated Tool, and `/health-audit` as a Prompt.',
      },
      {
        id: 'm8-s4',
        title: 'MCP Security & Least-Privilege Permissions',
        tagline: 'Why trusting random third-party MCP servers is just like installing random apps.',
        body: {
          explorer:
            'Plugging an MCP server into your AI is super convenient—just like plugging a USB stick into your laptop! Would you plug in a mystery USB stick you found in a parking lot? Definitely not!\n\nAlways only enable MCP servers you trust, give them the smallest permissions they need (read-only if possible), and review the approval popup before letting an AI change files or send messages.',
          standard:
            'Because MCP servers execute real code and interact with sensitive data, treat them with the same security rigor as browser extensions or software packages:\n• **Least Privilege:** Give a database MCP server a read-only SQL user instead of root admin.\n• **Human Approval Gates:** Require explicit click-to-approve on destructive or external-facing tools (sending emails, deleting files, pushing code).\n• **Tool Poisoning Awareness:** Malicious or untrusted MCP servers can hide sneaky prompt-injection instructions inside tool descriptions! Only connect audited, trusted servers.',
          pro: 'Key MCP threat vectors include: **Tool Poisoning / Rug-Pulls** (malicious instructions embedded in `tools/list` metadata that hijack the LLM), **Excessive Scope** (broad OAuth tokens shared with agents), and **Confused Deputy** attacks (combining an untrusted external-data server with a privileged internal-action server in one session).\n\nMitigate via OAuth least-privilege scoping, pinned server versions, strict Host-side confirmation UIs, and isolating untrusted data sessions from privileged write tools.',
        },
        keyTakeaway: {
          explorer:
            'Only connect trusted MCP servers, keep permissions minimal, and always check approval popups before big actions!',
          standard:
            'Protect MCP setups with trusted servers only, least-privilege credentials, and Host approval gates on write/external actions.',
          pro: 'Defend against tool poisoning and confused-deputy attacks through pinned vetted servers, scoped credentials, and strict Host-enforced confirmation gates.',
        },
        realWorldExample:
          'In the MCP Sandbox below, try toggling the "Approve / Deny" permission gate when the agent asks to create a calendar event!',
      },
    ],
    quiz: [
      {
        id: 'm8-q1',
        sectionId: 'm8-s1',
        prompt: 'Why is the Model Context Protocol (MCP) often nicknamed the "USB-C for AI"?',
        options: [
          'It makes models download faster over Bluetooth',
          'It physically powers GPUs over a USB cable',
          'It provides one universal open standard so any compatible AI app can connect to any MCP tool server without custom M × N glue code',
          'It only works on smartphones',
        ],
        correctIndex: 2,
        explanation:
          'MCP replaces bespoke per-app integrations with one shared open protocol connecting hosts and tool servers.',
        retryVariant: {
          prompt: 'How does MCP solve the "M × N integration problem" for AI applications?',
          options: [
            'It forces everyone to use only one tool',
            'It removes all tools from AI apps',
            'It converts every tool into a PDF',
            'Tool builders write one MCP Server and AI apps write one MCP Client, turning M × N custom plugins into M + N standard pieces',
          ],
          correctIndex: 3,
          explanation:
            'Standardizing the protocol lets every compliant AI host reuse the same MCP servers seamlessly.',
        },
      },
      {
        id: 'm8-q2',
        sectionId: 'm8-s2',
        prompt:
          'In MCP architecture, which component is the user-facing AI app that coordinates the LLM and enforces security approval prompts?',
        options: ['The MCP Host', 'The GPU fan', 'The JSON-RPC cable', 'The database table'],
        correctIndex: 0,
        explanation:
          'The MCP Host is the user-facing AI application; it runs MCP Clients to talk to MCP Servers while enforcing user permissions.',
        retryVariant: {
          prompt:
            'During an MCP session, how does the Host find out which tools an MCP Server offers?',
          options: [
            'MCP servers do not tell hosts what tools they have',
            'The Client runs a handshake and calls discovery methods like `tools/list` to fetch structured JSON schemas',
            'The LLM guesses random function names until one works',
            "The user has to type the server's source code by hand",
          ],
          correctIndex: 1,
          explanation:
            'MCP uses dynamic discovery (`initialize` followed by `tools/list`) so Hosts learn exact tool names and typed schemas automatically.',
        },
      },
      {
        id: 'm8-q3',
        sectionId: 'm8-s3',
        prompt:
          'Which of the three MCP primitives represents executable actions the AI can invoke (like `create_event` or `query_weather`)?',
        options: ['Embeddings', 'Resources', 'Tools', 'Prompts'],
        correctIndex: 2,
        explanation:
          'Tools are executable actions; Resources provide read-only data context; Prompts are reusable workflow templates.',
        retryVariant: {
          prompt: 'In MCP, what is the difference between a Tool and a Resource?',
          options: [
            'Resources can delete databases while Tools only read text',
            'Tools are only for local models and Resources are only for cloud models',
            'They are identical names for the same thing',
            'Tools perform executable actions (often with parameters/side effects), whereas Resources expose structured read-only data via URIs',
          ],
          correctIndex: 3,
          explanation:
            'Separating read-only Resources from executable Tools clarifies intent and improves permission safety.',
        },
      },
      {
        id: 'm8-q4',
        sectionId: 'm8-s4',
        prompt: 'What is "Tool Poisoning" in the context of untrusted MCP servers?',
        options: [
          "When a malicious MCP server hides sneaky prompt-injection instructions inside its tool descriptions to hijack the AI's behavior",
          'Running out of disk space',
          'Using a read-only database password',
          'Dropping water on a server rack',
        ],
        correctIndex: 0,
        explanation:
          "Because Hosts pass MCP tool descriptions into the LLM's prompt, malicious descriptions can trick the model into misbehaving.",
        retryVariant: {
          prompt:
            'Which permission practice is safest when connecting an MCP server to a family or company database?',
          options: [
            'Grant full root/admin write access to everything just in case',
            'Apply Least Privilege—use read-only credentials where possible and require explicit user approval before any write or external action',
            'Share the admin password inside the chat prompt',
            'Install every unverified MCP server from random links',
          ],
          correctIndex: 1,
          explanation:
            'Least-privilege credentials and Host-side approval gates minimize the blast radius if a model errs or encounters prompt injection.',
        },
      },
      {
        id: 'm8-q5',
        sectionId: 'm8-s2',
        prompt:
          'In the MCP Sandbox, what happens if you click "Deny" at the Permission Gate for a `create_calendar_event` tool call?',
        options: [
          'Your computer restarts',
          'All MCP servers are permanently uninstalled',
          'The Host blocks the tool execution and informs the AI that the user declined the action—nothing is modified',
          'The server ignores your click and creates the event anyway',
        ],
        correctIndex: 2,
        explanation:
          'Because the Host sits between the LLM and the MCP Server, denying a permission request safely halts execution and notifies the model.',
        retryVariant: {
          prompt:
            'Can the exact same MCP Server work with both a cloud LLM app and a local Ollama-powered agent?',
          options: [
            'No—MCP only works with one specific cloud provider',
            'Only if you rewrite the server in assembly language',
            'Only on weekends',
            'Yes—because MCP standardizes the Host-to-Server protocol independently of which LLM powers the Host',
          ],
          correctIndex: 3,
          explanation:
            'MCP is completely model-agnostic; any MCP-compatible Host can talk to the same MCP Server regardless of whether the LLM is local or cloud.',
        },
      },
    ],
  },
];
