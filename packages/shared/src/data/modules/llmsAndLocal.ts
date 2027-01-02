import type { ModuleDefinition } from '../../types/curriculum.js';

export const LLM_AND_LOCAL_MODULES: ModuleDefinition[] = [
  {
    id: 'm5',
    order: 5,
    shortTitle: 'LLMs & Transformers',
    title: 'Language Models & Transformers (LLMs)',
    subtitle:
      'How models like Gemini, Claude, and GPT break text into tokens, use attention, and predict the next word.',
    track: 'core',
    prerequisites: ['m2'],
    estimatedMinutes: 13,
    lastReviewed: '2026-12-15',
    badgeName: 'Transformer Whisperer',
    badgeIcon: 'MessageSquareCode',
    accent: '#06b6d4',
    labType: 'llm-studio',
    labTitle: 'Mini-LLM Studio: Tokens, Attention & Temperature',
    labGoal:
      'Type text to see token splitting, inspect live attention links between words, and slide Temperature to watch next-word probabilities shift.',
    sections: [
      {
        id: 'm5-s1',
        title: 'Tokens & Embeddings: Turning Words into Math',
        tagline:
          'LLMs never read letters or words directly—they read numbered puzzle pieces called tokens.',
        body: {
          explorer:
            'Computers only understand numbers, so before an AI reads your message, it chops the sentence into puzzle pieces called **Tokens**. Short words like "cat" are 1 token, spaces/punctuation count too, and longer words like "unbelievable" split into 3 pieces ("un" + "believ" + "able")! As a handy rule, 1,000 tokens is roughly 750 English words (about 1.5 pages of a book).\n\nTokens are ALSO how AI companies measure limits and bills—just like minutes on a phone plan. After splitting into tokens, each token gets a GPS-like coordinate called an **Embedding**, where words with similar meanings ("puppy" and "dog") live right next door in meaning-space.',
          standard:
            "A **Token** is the basic unit of text a Large Language Model reads and writes—typically a common word, a piece of a longer word, or punctuation (~4 English characters, or ~750 words per 1,000 tokens). Every token maps to a numeric ID and an **Embedding** (a dense vector capturing meaning).\n\nTokens matter in everyday life for two big reasons:\n1. **Memory Limit:** An LLM's Context Window is measured in tokens (your prompt + uploaded files + chat history + reply).\n2. **Pricing:** Cloud APIs charge per 1 Million tokens, with **output tokens** (text the AI generates) usually costing 3–5× more than **input tokens** (text you send)—whereas local models on your home lab cost $0 per token!",
          pro: 'Modern subword tokenizers (BPE / SentencePiece) map UTF-8 byte streams to a fixed vocabulary (typically 32k–256k token IDs), indexing an embedding matrix E in R^d. Non-English scripts, dense code symbols, and JSON keys often require more tokens per concept than plain English prose.\n\nToken economics directly drive system cost: prefill (input tokens) is compute-parallelizable and often discounted 75–90% via **prompt caching**, whereas autoregressive decode (output tokens, plus hidden reasoning/thinking tokens) is memory-bandwidth bound and priced 3–5× higher per million tokens.',
        },
        keyTakeaway: {
          explorer:
            'A token is a word-piece (~3/4 of a word) that AI uses to read, count memory, and measure cloud costs—each mapped to a meaning coordinate called an embedding.',
          standard:
            'Tokens are subword text chunks (~750 words ≈ 1,000 tokens) used for neural-net math, context limits, and cloud API pricing (output tokens cost more than input tokens).',
          pro: 'Subword tokens govern both Transformer representation and unit economics (input vs. cached input vs. expensive decode/reasoning output tokens).',
        },
        realWorldExample:
          'A 100-word paragraph is typically ~130 tokens; a full novel is roughly 100,000–150,000 tokens.',
      },
      {
        id: 'm5-s2',
        title: 'The Transformer & Self-Attention',
        tagline: 'How an LLM figures out what "it" refers to in a sentence.',
        body: {
          explorer:
            'Read these two sentences:\n1. "The trophy didn\'t fit in the suitcase because it was too BIG."\n2. "The trophy didn\'t fit in the suitcase because it was too SMALL."\n\nYour brain instantly knows "it" means the trophy in #1 and the suitcase in #2! The Transformer\'s superpower is Self-Attention: every word shines spotlights onto the other words in the sentence to figure out which ones give it meaning.',
          standard:
            'Introduced in 2017, the Transformer architecture revolutionized AI through Self-Attention. Rather than reading word-by-word and forgetting the beginning of long paragraphs, attention lets every token compare itself against all earlier tokens in parallel.\n\nMultiple "attention heads" specialize in different relationships—one tracks pronouns, another tracks grammar, another matches code brackets or factual references across thousands of tokens.',
          pro: 'Scaled Dot-Product Attention computes softmax((Q K^T) / sqrt(d_k)) V across Queries, Keys, and Values projected from each token representation. Causal masking ensures autoregressive tokens only attend to prior context.\n\nBecause attention pairs every token with every previous token, naive attention scales O(n^2) with sequence length—and storing prior Keys/Values creates the KV-Cache memory bottleneck explored in Module 6.',
        },
        keyTakeaway: {
          explorer:
            'Self-Attention lets every word spotlight the other words that explain what it means in context!',
          standard:
            'Transformers use Self-Attention to connect related words across long passages simultaneously, resolving context and ambiguity.',
          pro: 'Multi-head self-attention dynamically weights token interactions across the context window, powering in-context learning and reasoning.',
        },
        realWorldExample:
          'Translating "bank" into Spanish requires attention to surrounding words ("river bank" vs. "bank account") to pick the right word.',
      },
      {
        id: 'm5-s3',
        title: 'Next-Token Prediction, Temperature & Context Windows',
        tagline: 'Generating essays, code, and reasoning—one predicted token at a time.',
        body: {
          explorer:
            'At its heart, an LLM plays the ultimate "guess the next piece of text" game—over and over! Given "The quick brown fox jumps over the...", it scores every possible next word: "lazy" (72%), "fence" (14%), "moon" (1%).\n\nA dial called Temperature controls how adventurous its choice is: Temperature 0 picks the safest, most predictable word every time; higher Temperature spices things up for creative stories—or wacky nonsense if cranked too high!',
          standard:
            "LLMs generate responses autoregressively: predicting a probability distribution over the entire vocabulary for the next token, sampling one token, appending it, and repeating.\n\n• Temperature shapes randomness: low (0.0–0.3) is crisp and factual for code/analysis; medium (0.7–1.0) is natural and creative; very high (>1.4) becomes chaotic.\n• Context Window is the model's active working memory (input + conversation + output). Anything pushed outside the context window is effectively forgotten.",
          pro: 'Autoregressive decoding converts final-layer logits z into sampling probabilities via softmax(z / T), often combined with nucleus sampling (top-p) or top-k truncation.\n\nPost-training—Supervised Fine-Tuning (SFT), RLHF, and Reinforcement Learning with Verifiable Rewards (RLVR for reasoning/chain-of-thought models)—shapes raw next-token predictors into helpful, instruction-following problem solvers.',
        },
        keyTakeaway: {
          explorer:
            'LLMs predict one token at a time; low Temperature is careful and factual, high Temperature is creative and wild.',
          standard:
            'Autoregressive sampling picks each next token from ranked probabilities shaped by Temperature, limited by the Context Window.',
          pro: 'Temperature scales output logits before sampling, trading deterministic precision for creative diversity within a finite attention context window.',
        },
        realWorldExample:
          'Coding tools use very low temperature (~0.0–0.2) so syntax stays precise, while brainstorming apps use ~0.8 for diverse ideas.',
      },
      {
        id: 'm5-s4',
        title: 'Why Hallucinations Happen (and How to Spot Them)',
        tagline: 'Confident-sounding answers are NOT the same as verified facts.',
        body: {
          explorer:
            'Because an LLM predicts the most plausible-sounding next words—not by looking up a verified encyclopedia—it can sometimes invent fake book titles, wrong dates, or imaginary websites with 100% confidence! We call this a Hallucination.\n\nGolden family rule: Treat an LLM like a super smart brainstorming buddy who occasionally guesses with a straight face—always double-check important facts, medical advice, homework citations, or numbers!',
          standard:
            'An LLM does not have a built-in truth database; it compresses statistical patterns of language into its weights. When asked about obscure facts, recent events after its training cutoff, or fabricated premises, it still generates fluent, authoritative-sounding completions—a Hallucination.\n\nWe drastically reduce hallucinations through Grounding: giving the model the actual source documents in its prompt, enabling web search / Retrieval-Augmented Generation (RAG), and asking it to cite quotes or admit uncertainty.',
          pro: 'Hallucinations stem from probabilistic completion under epistemic uncertainty, knowledge cutoffs, and RLHF incentives that historically rewarded confident answers over abstention.\n\nMitigation architecture combines RAG (grounded retrieval chunks with attribution), tool verification (calculators, code interpreters, database queries), structured evals, and explicit system-prompt instructions to abstain when evidence is absent.',
        },
        keyTakeaway: {
          explorer:
            "Hallucinations happen when AI guesses plausible-sounding words that aren't true—always verify important facts!",
          standard:
            'LLMs predict plausible text rather than verifying truth; ground them with real sources, search/RAG, and human fact-checking.',
          pro: 'Mitigate hallucinations by shifting facts out of parametric weights into grounded retrieval (RAG), deterministic tools, and verification workflows.',
        },
        realWorldExample:
          'Lawyers have been fined in real courtrooms for submitting AI-generated briefs containing completely invented case citations that sounded 100% realistic.',
        callout: {
          label: 'Remember',
          text: 'Fluency is not accuracy! A model can write a gorgeous, grammatically perfect paragraph that is completely wrong.',
          tone: 'warning',
        },
      },
    ],
    quiz: [
      {
        id: 'm5-q1',
        sectionId: 'm5-s1',
        prompt: 'What is a "token" in a Large Language Model?',
        options: [
          'A password used to log into a website',
          'A cryptocurrency coin needed to turn on your computer',
          'A chunk of text (a word, part of a word, or punctuation) converted into a number the model can process',
          'A physical memory stick inside a GPU',
        ],
        correctIndex: 2,
        explanation:
          'LLMs break text into subword chunks called tokens and map each token to numeric IDs and embeddings.',
        retryVariant: {
          prompt: 'What does an "Embedding" represent inside a language model?',
          options: [
            'An embedded YouTube video',
            'The temperature of the server room',
            'A firewall rule',
            'A numeric coordinate vector placing tokens with similar meanings close together in math space',
          ],
          correctIndex: 3,
          explanation:
            'Embeddings encode semantic meaning as dense numeric vectors so related concepts sit near each other.',
        },
      },
      {
        id: 'm5-q2',
        sectionId: 'm5-s2',
        prompt:
          'In "The trophy didn\'t fit in the suitcase because it was too small," how does a Transformer know "it" refers to the suitcase?',
        options: [
          'Self-Attention lets the word "it" weigh its relationship with "suitcase," "trophy," and "small" simultaneously',
          'It deletes every pronoun before reading',
          'It asks a human moderator',
          'It flips a coin',
        ],
        correctIndex: 0,
        explanation:
          'Self-Attention connects words across the sentence so context words like "small" link "it" strongly to "suitcase".',
        retryVariant: {
          prompt:
            'What key breakthrough made the Transformer architecture far better at long context than older sequential models?',
          options: [
            'Running without electricity',
            'Self-Attention, which lets every token attend directly to relevant earlier tokens in parallel',
            'Removing all neural network weights',
            'Limiting responses to 3 words',
          ],
          correctIndex: 1,
          explanation:
            'Self-Attention lets tokens relate directly across long distances in parallel instead of squeezing history through a tiny bottleneck.',
        },
      },
      {
        id: 'm5-q3',
        sectionId: 'm5-s3',
        prompt:
          'You want an LLM to write accurate, predictable code or extract exact invoice numbers. Which Temperature setting is best?',
        options: [
          'Temperature only changes screen brightness',
          'Negative 500 degrees',
          'Low temperature (e.g., 0.0 to 0.2)',
          'Very high temperature (e.g., 1.8 to 2.0)',
        ],
        correctIndex: 2,
        explanation:
          'Low temperature concentrates probability on the top, most predictable tokens—ideal for precision tasks like code and extraction.',
        retryVariant: {
          prompt: 'What is an LLM\'s "Context Window"?',
          options: [
            'The physical glass panel on a PC tower',
            'How many days the model has been online',
            'The browser window you open it in',
            'The maximum total number of tokens (prompt + conversation + output) the model can actively hold in working memory at once',
          ],
          correctIndex: 3,
          explanation:
            "The context window is the model's active token budget; information outside it cannot be attended to directly.",
        },
      },
      {
        id: 'm5-q4',
        sectionId: 'm5-s4',
        prompt:
          'Why do LLMs sometimes produce confident-sounding "hallucinations" (invented facts or fake citations)?',
        options: [
          'Because they generate statistically plausible next tokens rather than querying a verified fact database',
          'Because their monitor cable is loose',
          'Only when you set Temperature to 0',
          'Because they are trying to prank the user',
        ],
        correctIndex: 0,
        explanation:
          'LLMs optimize for plausible language continuation; without grounded source documents or tools, they can fabricate believable falsehoods.',
        retryVariant: {
          prompt:
            'Which technique is most effective at reducing AI hallucinations on your own documents or current events?',
          options: [
            'Assuming fluent grammar guarantees factual truth',
            'Providing verified source text or search/RAG results in the prompt and verifying citations',
            'Typing your question in ALL CAPS',
            'Setting Temperature to 2.0',
          ],
          correctIndex: 1,
          explanation:
            'Grounding the model with retrieved source documents (RAG) and deterministic tools anchors its output in real evidence.',
        },
      },
      {
        id: 'm5-q5',
        sectionId: 'm5-s3',
        prompt:
          'If you raise Temperature very high (e.g., 1.8) in the Mini-LLM Studio, what happens to the next-word probability bars?',
        options: [
          'The model switches to Spanish automatically',
          'The single top word hits 100% probability',
          'Probabilities flatten out, giving unlikely or wacky words a much bigger chance of being picked',
          'All words disappear',
        ],
        correctIndex: 2,
        explanation:
          'High temperature flattens the probability distribution, making low-probability tokens much more likely to be sampled.',
        retryVariant: {
          prompt: 'At its core, how does an LLM construct a multi-paragraph answer?',
          options: [
            'By copying and pasting one complete pre-written paragraph from Google',
            'By rolling a single 6-sided die once',
            'By translating Morse code',
            'By predicting and sampling one token at a time, appending it, and repeating until done',
          ],
          correctIndex: 3,
          explanation:
            'Autoregressive LLMs generate answers sequentially—predicting one token after another conditioned on everything generated so far.',
        },
      },
    ],
  },
  {
    id: 'm6',
    order: 6,
    shortTitle: 'Local LLMs & Hardware',
    title: 'Running Local LLMs & AI Hardware',
    subtitle:
      'Cloud vs. local trade-offs, open-weight models, quantization math, and what hardware you actually need.',
    track: 'core',
    prerequisites: ['m5'],
    estimatedMinutes: 14,
    lastReviewed: '2026-12-15',
    badgeName: 'Home Lab Alchemist',
    badgeIcon: 'Cpu',
    accent: '#ec4899',
    labType: 'local-llm-hardware',
    labTitle: 'Local LLM Hardware & Quantization Simulator',
    labGoal:
      'Pick your hardware (laptop, gaming GPU, Apple Silicon, or home lab server), tune model size, quantization & context, and preview real-time streaming speed!',
    sections: [
      {
        id: 'm6-s1',
        title: 'Cloud AI vs. Running Models Locally (Pros & Cons)',
        tagline:
          'When should you rent a giant cloud supercomputer, and when should you run AI right on your home lab?',
        body: {
          explorer:
            "Using a Cloud AI (like Gemini or ChatGPT online) is like streaming a movie over Wi-Fi: a giant data center does all the heavy lifting, so it is super smart and works on any phone—but your message travels over the internet, and heavy use costs money.\n\nRunning a Local LLM on your own home server or PC is like keeping movies on your own hard drive: 100% private, works with zero internet, and costs zero per-question fees—but the AI's brain size is limited by how strong your home hardware is!",
          standard:
            'Choosing between Cloud and Local LLMs is a practical engineering trade-off:\n\n• Local Pros: Complete privacy (your family journals, finances, or proprietary code never leave your LAN), zero per-token API bills, works offline, full control over model versions & system prompts, no sudden vendor shutdowns.\n• Local Cons: Upfront hardware cost & electricity, smaller models lag behind frontier cloud models on hard multi-step reasoning, and you handle updates/cooling yourself.\n• Cloud Pros: Frontier intelligence (trillion-scale MoE models), massive context windows, zero home hardware needed.\n• Cloud Cons: Ongoing subscription/API cost, internet dependency, and data-governance concerns.',
          pro: 'A hybrid strategy is increasingly optimal for both home labs and enterprises: route privacy-sensitive summarization, home automation, RAG over personal notes, and fast draft tasks to local open-weight models, while reserving frontier cloud APIs (with zero-data-retention agreements) for high-complexity reasoning and large-scale coding.\n\nFactor total cost of ownership (TCO): a dedicated 24 GB GPU server idling at 40–80W costs electricity year-round, so match hardware spend to actual utilization.',
        },
        keyTakeaway: {
          explorer:
            'Cloud AI gives you the biggest brains anywhere; Local AI gives you 100% privacy, offline power, and zero per-message fees on your own hardware.',
          standard:
            'Local LLMs excel at privacy, offline use, and predictable zero-token cost, while cloud models still lead in frontier reasoning without hardware investment.',
          pro: 'Match workload to runtime: local open-weight models maximize privacy and fixed-cost throughput; frontier cloud APIs maximize reasoning depth without capital hardware.',
        },
        realWorldExample:
          'Many home-labbers run a local 8B–32B model via Ollama + Open WebUI for private family chat and Home Assistant voice commands, while using frontier cloud AI for complex research.',
      },
      {
        id: 'm6-s2',
        title: 'Open-Weight Ecosystem & Local Runners',
        tagline: 'The models you can download today—and the free tools that run them in minutes.',
        body: {
          explorer:
            'Even though some AI brains are locked inside company servers, dozens of awesome AI models are shared as "Open-Weight" downloads you can legally run at home! Popular families include Llama (Meta), Qwen (Alibaba), Gemma (Google), Mistral, DeepSeek, and Phi (Microsoft).\n\nTools like Ollama (super easy for Docker & home labs!) and LM Studio (click-and-chat desktop app) let you download and run a local AI with a single command like `ollama run qwen2.5:7b`.',
          standard:
            'Open-weight models release their trained parameters publicly (though always check licenses: Apache 2.0 / MIT allow nearly any commercial use, while some families use custom community licenses with user-count clauses).\n\nKey local runners:\n• Ollama: Lightweight daemon & CLI built on llama.cpp—ideal for Docker home labs with an OpenAI-compatible local API.\n• LM Studio: Polished desktop UI for discovering, downloading, and testing GGUF models.\n• Open WebUI: Self-hosted ChatGPT-style family web interface that plugs straight into Ollama.\n• vLLM / llama.cpp server: High-throughput serving engines for multi-user or production GPUs.',
          pro: 'Note the distinction between "open-weight" (weights released, often GGUF/safetensors) and fully "open-source" (training data, recipes, and code released). Dense models (e.g., 8B, 14B, 32B) activate all parameters per token, whereas sparse Mixture-of-Experts (MoE) models hold many total parameters in memory while activating only a small fraction per token—yielding fast generation speed if you have enough memory to hold all experts.',
        },
        keyTakeaway: {
          explorer:
            'Open-weight models (Llama, Qwen, Gemma, Mistral, Phi) can be downloaded and run locally in minutes with tools like Ollama or LM Studio.',
          standard:
            'The open-weight ecosystem spans tiny 3B models to powerful 70B+ and MoE models, served effortlessly on home labs via Ollama, llama.cpp, and Open WebUI.',
          pro: 'Evaluate open-weight releases by license (Apache 2.0 vs. custom), architecture (dense vs. MoE), and runtime engine (llama.cpp/Ollama for local, vLLM for batched GPU serving).',
        },
        realWorldExample:
          'With Ollama running on your home lab server, this very LearnAboutAI app has built-in environment hooks ready to connect to it later!',
        bullets: [
          '1.5B–4B (Gemma / Phi / Qwen / Llama): Ultra-fast; runs even on everyday laptops or Raspberry Pi 5',
          '7B–14B: The home-lab sweet spot for crisp chat, summarization, and light coding on 8–16 GB VRAM',
          '24B–32B+: Strong coding & reasoning quality; shines on 24 GB GPUs or 32–48 GB Apple Silicon',
          '70B+ / Large MoE: Near-frontier local quality; demands dual GPUs or 64–128 GB unified memory',
        ],
      },
      {
        id: 'm6-s3',
        title: 'Parameters, Quantization & Memory Math',
        tagline: 'How a 16 GB model shrinks down to 4.8 GB—and why long conversations eat RAM too.',
        body: {
          explorer:
            "Remember those billions of weight numbers inside a neural network? Storing each number with ultra-high 16-bit precision takes a LOT of memory: an 8-Billion parameter model takes about 16 GB!\n\nQuantization is clever rounding—like saving a giant photo as a sharp JPEG instead of a massive RAW file. Shrinking weights from 16-bit down to 4-bit (called Q4_K_M) cuts memory by ~70% (from 16 GB down to ~5 GB!) while keeping almost all the model's smarts!",
          standard:
            'Two things consume your memory when running a local LLM:\n1. Model Weights: Roughly `(Parameters in Billions) x (Bits per weight / 8)` GB.\n   • FP16 (16-bit): ~2.0 GB per Billion params (8B = ~16 GB)\n   • Q8_0 (8-bit): ~1.05 GB per Billion params (8B = ~8.5 GB)\n   • Q4_K_M (4-bit sweet spot): ~0.6 GB per Billion params (8B = ~4.8 GB)\n2. KV Cache (Context Memory): Remembering long chats or huge files grows memory linearly with Context Length (4K vs. 32K vs. 128K tokens)!',
          pro: 'Quantization (GGUF k-quants like Q4_K_M / Q6_K, AWQ, EXL2, FP8) reduces both memory footprint and memory-bandwidth pressure—making generation significantly faster! Below 4 bits (Q2/Q3), perplexity degrades noticeably on coding and reasoning.\n\nCrucially, memory planning must budget: `Total Memory = Weights + KV Cache(context_len, layers, kv_heads, GQA) + Compute/Runtime Overhead (~0.5–1.5 GB)`. Grouped-Query Attention (GQA) and quantized KV caches help tame 32K–128K contexts.',
        },
        keyTakeaway: {
          explorer:
            'Quantization (like Q4) rounds weight numbers slightly so huge AI brains fit on normal computers with almost no loss in smarts!',
          standard:
            'Total memory = Model Weights (shrunk via Q4/Q8 quantization) + KV Cache (grows with context length) + runtime overhead.',
          pro: '4-bit quantization (Q4_K_M) cuts VRAM footprint ~3x and boosts bandwidth-limited token/s speed, while KV cache scaling dictates max usable context.',
        },
        realWorldExample:
          "An 8B model at FP16 needs ~16 GB VRAM (won't fit on an 8 GB or 12 GB GPU), but at Q4_K_M it drops to ~4.8 GB and flies on an 8 GB gaming GPU!",
        callout: {
          label: 'Quick Mental Rule of Thumb',
          text: "At popular 4-bit quantization (Q4_K_M), multiply the model's Billions of parameters by ~0.65 to estimate minimum GB of VRAM needed—then add 1–4 GB for context & overhead.",
          tone: 'tip',
        },
      },
      {
        id: 'm6-s4',
        title: 'Hardware Demands: VRAM, Unified Memory & Bandwidth',
        tagline: 'Why Memory Bandwidth—not CPU clock speed—determines how fast local AI types.',
        body: {
          explorer:
            'Every single word a local AI types requires reading the ENTIRE model brain from memory! That means the #1 thing that makes local AI fast is **Memory Bandwidth**—how wide the highway is between memory and the processor.\n\nGaming GPUs (NVIDIA RTX) and Apple Silicon Macs (M-series Unified Memory) have super-wide highways (200 to 1,000+ GB/s), so words stream faster than you can read! Regular PC system RAM is a much narrower road (~50 GB/s), so CPU-only AI works—just much more slowly.',
          standard:
            'LLM token generation is overwhelmingly **memory-bandwidth bound**:\n`Estimated Tokens/sec ≈ Effective Memory Bandwidth (GB/s) ÷ Model Size (GB)`.\n\n• Dedicated GPUs (NVIDIA CUDA / AMD ROCm): Blazing fast bandwidth (300–1,000+ GB/s), best prompt processing, but VRAM is fixed (8, 12, 16, or 24 GB). If a model spills over VRAM into system RAM ("partial CPU offload"), speed drops off a cliff!\n• Apple Silicon Unified Memory (M-series Macs): Shares 24–128+ GB of fast unified RAM directly with the GPU—awesome for running 32B–70B models quietly at low power.\n• CPU-Only Home Lab Server: Huge cheap RAM (64+ GB), great for tiny 3B–8B models or background batch jobs, but noticeably slow on large models.',
          pro: 'Two distinct hardware phases govern user experience:\n1. Prefill (Prompt Ingestion): Compute-bound (TFLOPS / Tensor Cores). Dedicated NVIDIA GPUs dominate long-prompt prefill.\n2. Decode (Token Generation): Memory-bandwidth bound (GB/s). Theoretical peak `tok/s ≈ BW / active_weight_bytes` (typically ~65–80% efficiency in practice).\n\nWhen sizing a home lab box: prioritize VRAM capacity first (fitting 100% of layers + KV cache on GPU avoids PCIe bottleneck), memory bandwidth second, and idle power draw/thermals third.',
        },
        keyTakeaway: {
          explorer:
            'Local AI speed depends on fitting the brain into fast memory (GPU VRAM or Mac Unified Memory) with a wide bandwidth highway!',
          standard:
            'Fit 100% of the model + KV cache into fast VRAM or Unified Memory; spilling over to slower system RAM slashes tokens-per-second.',
          pro: 'Decode throughput scales with memory bandwidth divided by active parameter bytes; avoiding PCIe CPU-offload is the #1 home-lab sizing rule.',
        },
        realWorldExample:
          'An RTX 3090 (24 GB VRAM, ~936 GB/s) runs a 14B Q4 model (~9 GB) at ~65–80 tokens/sec, while CPU-only DDR4 RAM (~40 GB/s) runs the same model at ~3–4 tokens/sec.',
      },
    ],
    quiz: [
      {
        id: 'm6-q1',
        sectionId: 'm6-s1',
        prompt:
          'What is a primary advantage of running an LLM locally on your home lab server instead of using a cloud AI?',
        options: [
          'Complete data privacy (prompts stay on your local network), offline availability, and zero per-token API fees',
          'Local models require zero RAM or electricity',
          'Local models can never hallucinate',
          'A tiny home server is always smarter than billion-dollar cloud data centers',
        ],
        correctIndex: 0,
        explanation:
          'Local LLMs keep sensitive data entirely on your own hardware, work offline, and have no per-token usage charges.',
        retryVariant: {
          prompt: 'What is the main trade-off or downside of running LLMs locally at home?',
          options: [
            'Local models only work during daytime',
            'Model capability and speed are constrained by your local hardware (VRAM/memory), plus upfront hardware & power costs',
            'Local models cannot answer questions in English',
            'You must pay OpenAI per token anyway',
          ],
          correctIndex: 1,
          explanation:
            'Running locally trades away unlimited cloud compute; you must size models to fit your own hardware and power budget.',
        },
      },
      {
        id: 'm6-q2',
        sectionId: 'm6-s2',
        prompt:
          'Which combination is a popular, beginner-friendly stack for running open-weight LLMs on a Docker home lab?',
        options: [
          'Only proprietary closed cloud APIs',
          'Microsoft Paint + Notepad',
          'Ollama (model runner) paired with Open WebUI (self-hosted chat interface) running models like Qwen, Llama, or Gemma',
          'Photoshop + Excel',
        ],
        correctIndex: 2,
        explanation:
          'Ollama serves open-weight models with a clean local API and pairs seamlessly with Open WebUI in Docker.',
        retryVariant: {
          prompt:
            'How does a Mixture-of-Experts (MoE) open-weight model differ from a standard dense model?',
          options: [
            'It has zero parameters',
            'It hires human experts to type replies',
            'It never needs VRAM',
            'It stores many total parameters in memory, but activates only a smaller subset of "expert" parameters for each token',
          ],
          correctIndex: 3,
          explanation:
            'MoE models need enough memory to hold all experts, but generate tokens quickly because only a fraction of weights activate per token.',
        },
      },
      {
        id: 'm6-q3',
        sectionId: 'm6-s3',
        prompt: 'Why is 4-bit quantization (like Q4_K_M) so widely used for running local LLMs?',
        options: [
          'It shrinks memory size by roughly 70% compared to FP16 and speeds up generation while preserving most model quality',
          "It doubles the model's memory requirement",
          "It deletes the model's vocabulary",
          'It converts text models into maze games',
        ],
        correctIndex: 0,
        explanation:
          'Q4_K_M compresses 16-bit weights down to ~4.5 bits on average, letting models fit comfortably in consumer VRAM with minimal quality drop.',
        retryVariant: {
          prompt:
            "Besides the model's weights, what else grows inside VRAM/RAM as your conversation or uploaded document gets very long?",
          options: [
            'The Wi-Fi password length',
            'The KV Cache (Key-Value attention memory for the Context Window)',
            'The physical size of the motherboard',
            'The number of CPU cores',
          ],
          correctIndex: 1,
          explanation:
            'The KV cache stores attention states for prior tokens and scales upward with context length (e.g., 4K -> 32K -> 128K).',
        },
      },
      {
        id: 'm6-q4',
        sectionId: 'm6-s4',
        prompt:
          'What hardware specification is the #1 bottleneck controlling how many tokens-per-second a local LLM generates?',
        options: [
          'Hard drive RGB lighting',
          'Monitor refresh rate (Hz)',
          'Memory Bandwidth (GB/s) of the memory holding the model',
          'Keyboard polling rate',
        ],
        correctIndex: 2,
        explanation:
          'Generating each token streams the active model weights through the processor, making memory bandwidth (GB/s) the primary speed limiter.',
        retryVariant: {
          prompt:
            'What happens to generation speed if a 14 GB quantized model is loaded onto an 8 GB VRAM GPU and spills partially into system RAM?',
          options: [
            'Speed doubles because two memories are combined',
            'Nothing changes at all',
            'The model automatically compresses itself to 1 MB',
            'Speed drops sharply because offloaded layers must stream across slower system RAM and PCIe',
          ],
          correctIndex: 3,
          explanation:
            'Partial CPU/RAM offload introduces a major bandwidth bottleneck compared to keeping 100% of layers in GPU VRAM.',
        },
      },
      {
        id: 'm6-q5',
        sectionId: 'm6-s3',
        prompt:
          'Using the quick rule of thumb (~0.65 GB per Billion parameters at Q4_K_M plus context overhead), roughly how much VRAM does a 14B Q4 model need to fit fully on a GPU?',
        options: [
          'About 10–12 GB (so a 12 GB or 16 GB GPU fits it comfortably)',
          'At least 128 GB',
          'Under 100 MB',
          'About 1 GB',
        ],
        correctIndex: 0,
        explanation:
          '14B × ~0.65 GB ≈ 9.1 GB for weights, plus ~1.5–2.5 GB for KV cache and overhead = ~11–12 GB total.',
        retryVariant: {
          prompt:
            'Why are Apple Silicon Macs (with 32 GB–128 GB Unified Memory) popular for running large local LLMs at home?',
          options: [
            'They have built-in cloud servers inside the keyboard',
            'Their GPU directly accesses a large pool of high-bandwidth Unified Memory at low power consumption',
            "They don't need quantization at all",
            'They run without any operating system',
          ],
          correctIndex: 1,
          explanation:
            'High-bandwidth unified memory lets Apple Silicon GPUs hold large 32B–70B quantized models that exceed single consumer GPU VRAM.',
        },
      },
    ],
  },
];
