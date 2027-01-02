import type { LabType } from '@learn-about-ai/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { describe, expect, it } from 'vitest';
import { LabHost } from './LabHost';
import { LlmStudioLab } from './LlmStudioLab';

async function renderLazyLab(labType: LabType, strict = false) {
  const node = strict ? (
    <StrictMode>
      <LabHost labType={labType} />
    </StrictMode>
  ) : (
    <LabHost labType={labType} />
  );
  const view = render(node);
  await waitFor(() => {
    expect(screen.queryByText(/Loading interactive lab/i)).not.toBeInTheDocument();
  });
  return view;
}

const ALL_LABS: LabType[] = [
  'classifier',
  'neural-net',
  'maze-mouse',
  'walking-bots',
  'llm-studio',
  'local-llm-hardware',
  'agent-loop',
  'mcp-sandbox',
  'corporate-safeguards',
  'ai-coding-studio',
  'real-world-projects',
  'antigravity-studio',
];

describe('Interactive Labs Suite', () => {
  it.each(ALL_LABS)('renders %s lab cleanly via LabHost', async (labType) => {
    const { container, unmount } = await renderLazyLab(labType);
    expect(container.firstElementChild).not.toBeNull();
    unmount();
  });

  // [BDD: Running neural network training without StrictMode state corruption]
  it('NeuralNetLab increments epochs by exactly 20 under StrictMode and handles controls', async () => {
    const user = userEvent.setup();
    const { container } = await renderLazyLab('neural-net', true);
    await user.click(screen.getByRole('button', { name: /\+20 Epochs/i }));
    expect(screen.getByText('20')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Auto-Train/i }));
    await user.click(screen.getByRole('button', { name: /Pause/i }));
    await user.click(screen.getByRole('button', { name: /AND Puzzle/i }));
    await user.click(screen.getByRole('button', { name: /^OR Puzzle$/i }));
    const sliders = container.querySelectorAll('input[type="range"]');
    for (const s of sliders) fireEvent.change(s, { target: { value: '1.8' } });
    const probeBtns = container.querySelectorAll('button.chip-btn');
    for (const b of Array.from(probeBtns).slice(-4)) fireEvent.click(b);
    await user.click(screen.getByRole('button', { name: /Reset/i }));
  });

  it('ClassifierLab switches models, datasets, active class, test toggle, and paints points', async () => {
    const user = userEvent.setup();
    const { container } = await renderLazyLab('classifier');
    await user.click(screen.getByRole('button', { name: /K=1/i }));
    await user.click(screen.getByRole('button', { name: /K=5/i }));
    await user.click(screen.getByRole('button', { name: /Linear/i }));
    await user.click(screen.getByRole('button', { name: /Noisy/i }));
    await user.click(screen.getAllByRole('button', { name: /Curved Ring/i })[0]);
    await user.click(screen.getByRole('button', { name: /Clean Split/i }));
    await user.click(screen.getByRole('button', { name: /Reset/i }));

    const canvas = container.querySelector('canvas')!;
    canvas.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 480,
        height: 320,
        right: 480,
        bottom: 320,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
    fireEvent.pointerDown(canvas, { clientX: 120, clientY: 120 });
    await user.click(screen.getByRole('button', { name: /Amber/i }));
    fireEvent.pointerDown(canvas, { clientX: 300, clientY: 200 });
    await user.click(screen.getByRole('button', { name: /Blue/i }));
    fireEvent.keyDown(canvas, { key: 'ArrowRight' });
    fireEvent.keyDown(canvas, { key: 'ArrowLeft' });
    fireEvent.keyDown(canvas, { key: 'ArrowDown' });
    fireEvent.keyDown(canvas, { key: 'ArrowUp' });
    fireEvent.keyDown(canvas, { key: 'Enter' });
    expect(screen.getByText(/Added blue point/i)).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox'));
  });

  it('MazeMouseLab runs episodes, paints every brush, adjusts sliders, and resets brain', async () => {
    const user = userEvent.setup();
    const { container } = await renderLazyLab('maze-mouse');
    await user.click(screen.getByRole('button', { name: /\+50 Episodes/i }));
    await user.click(screen.getByRole('button', { name: /Starter/i }));
    await user.click(screen.getByRole('button', { name: /Trap Gauntlet/i }));
    await user.click(screen.getByRole('button', { name: /Pause/i }));

    const canvas = container.querySelector('canvas')!;
    canvas.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 550,
        height: 405,
        right: 550,
        bottom: 405,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
    for (const label of [/🧱 Wall/i, /⚡ Trap/i, /🧀 Cheese/i, /🚩 Start/i, /🧹 Erase/i]) {
      await user.click(screen.getByRole('button', { name: label }));
      fireEvent.pointerDown(canvas, { clientX: 120, clientY: 120 });
    }
    fireEvent.keyDown(canvas, { key: 'ArrowRight' });
    fireEvent.keyDown(canvas, { key: 'ArrowDown' });
    fireEvent.keyDown(canvas, { key: 'ArrowLeft' });
    fireEvent.keyDown(canvas, { key: 'ArrowUp' });
    fireEvent.keyDown(canvas, { key: ' ' });
    for (const slider of container.querySelectorAll('input[type="range"]')) {
      fireEvent.change(slider, { target: { value: '0.5' } });
    }
    for (const cb of container.querySelectorAll('input[type="checkbox"]')) {
      await user.click(cb);
    }
    await user.click(screen.getByRole('button', { name: /Reset Brain/i }));
  });

  it('WalkingBotsLab fast-forwards generations, adjusts gravity & sliders, and resets', async () => {
    const user = userEvent.setup();
    const { container } = await renderLazyLab('walking-bots');
    await user.click(screen.getByRole('button', { name: /\+5 Generations/i }));
    await user.click(screen.getByRole('button', { name: /Pause/i }));
    for (const btn of screen.getAllByRole('button')) {
      if (/Earth|Mars|Moon/i.test(btn.textContent ?? '')) {
        await user.click(btn);
      }
    }
    for (const slider of container.querySelectorAll('input[type="range"]')) {
      fireEvent.change(slider, { target: { value: '2' } });
    }
    await user.click(screen.getByRole('button', { name: /Fresh Population/i }));
  });

  it('LlmStudioLab exercises tokenizer, self-attention spotlight, and deterministic temperature sampler', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<LlmStudioLab rng={() => 0.12} />);
    const input = screen.getByRole('textbox');
    await user.clear(input);
    await user.type(input, 'Hello AI world');
    expect(screen.getByText('Hello', { selector: 'span.token-text' })).toBeInTheDocument();

    // Self-Attention Spotlight tab
    await user.click(screen.getByRole('button', { name: /Self-Attention Spotlight/i }));
    expect(screen.getByText('QUERY')).toBeInTheDocument();
    const attnButtons = screen
      .getAllByRole('button')
      .filter((b) => b.className.includes('chip-btn'));
    for (const b of attnButtons.slice(3)) {
      await user.click(b);
    }

    // Next-Token & Temperature tab (greedy low temp + probabilistic injected rng + fallback)
    await user.click(screen.getByRole('button', { name: /Next-Token & Temperature/i }));
    await user.click(screen.getByRole('button', { name: /Prompt #2/i }));
    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '0.05' } });
    await user.click(screen.getByRole('button', { name: /Sample Next Token/i }));
    fireEvent.change(slider, { target: { value: '0.9' } });
    await user.click(screen.getByRole('button', { name: /Sample Next Token/i }));
    unmount();

    // Fallback when rng returns 0.99999
    render(<LlmStudioLab rng={() => 0.99999} />);
    await user.click(screen.getByRole('button', { name: /Next-Token & Temperature/i }));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '1.4' } });
    await user.click(screen.getByRole('button', { name: /Sample Next Token/i }));
    expect(screen.getByRole('button', { name: /Sample Next Token/i })).toBeInTheDocument();
  });

  it('LocalLlmHardwareLab switches hardware, model, quant, context, and previews streaming', async () => {
    const user = userEvent.setup();
    await renderLazyLab('local-llm-hardware');
    await user.click(screen.getByRole('button', { name: /Mac Mini/i }));
    await user.click(screen.getByRole('button', { name: /Everyday Laptop/i }));
    await user.click(screen.getByRole('button', { name: /128K/i }));
    await user.click(screen.getByRole('button', { name: /70B/i }));
    await user.click(screen.getByRole('button', { name: /FP16/i }));
    expect(screen.getByText(/Out of Memory/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Gaming PC/i }));
    await user.click(screen.getByRole('button', { name: /8B/i }));
    await user.click(screen.getByRole('button', { name: /Q4_K_M/i }));
    await user.click(screen.getByRole('button', { name: /^4K$/i }));
    for (const btn of screen.getAllByRole('button')) {
      if (/Preview|Reset/i.test(btn.textContent ?? '')) {
        await user.click(btn);
      }
    }
  });

  it('AgentLoopLab runs full loop with approve/decline, landscape tab, and cost estimator', async () => {
    const user = userEvent.setup();
    const { container } = await renderLazyLab('agent-loop');

    // Step to APPROVAL gate, test Decline Action, then Approve Action & Finish, then Replay Loop
    for (let i = 0; i < 8; i++) {
      const nextBtn = screen.queryByRole('button', { name: /Next Loop Beat/i });
      if (nextBtn) {
        await user.click(nextBtn);
      } else {
        break;
      }
    }
    await user.click(screen.getByRole('button', { name: /Decline Action/i }));
    expect(screen.getByText(/Safe Stop!/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Approve Action & Finish/i }));
    await user.click(screen.getByRole('button', { name: /Replay Loop/i }));
    await user.click(screen.getByRole('button', { name: /1\. PLAN/i }));

    // Landscape tab & Cost estimator tab
    await user.click(screen.getByRole('button', { name: /Available Agents/i }));
    await user.click(screen.getByRole('button', { name: /Agent Token-Cost Estimator/i }));
    for (const slider of container.querySelectorAll('input[type="range"]')) {
      fireEvent.change(slider, { target: { value: '12' } });
    }
    for (const btn of screen.getAllByRole('button')) {
      if (/Local|Budget|Frontier/i.test(btn.textContent ?? '')) {
        fireEvent.click(btn);
      }
    }
    for (const cb of container.querySelectorAll('input[type="checkbox"]')) {
      fireEvent.click(cb);
    }
    await user.click(screen.getByRole('button', { name: /Interactive Agent Loop/i }));
  });

  it('McpSandboxLab runs flow, approves and denies write tool calls, and handles unplugged server', async () => {
    const user = userEvent.setup();
    await renderLazyLab('mcp-sandbox');
    await user.click(screen.getByRole('button', { name: /Send Prompt/i }));
    expect(screen.getByText(/Host Permission Prompt/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Approve Tool Call/i }));
    expect(screen.getByText(/Approved!/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Send Prompt/i }));
    await user.click(screen.getByRole('button', { name: /^Deny$/i }));
    expect(screen.getByText(/Denied safely!/i)).toBeInTheDocument();

    const checkboxes = screen.getAllByRole('checkbox');
    await user.click(checkboxes[1]);
    await user.click(screen.getByRole('button', { name: /Send Prompt/i }));
    expect(screen.getByText(/Capability Missing/i)).toBeInTheDocument();
  });

  it('CorporateSafeguardsLab completes redaction, prompt injection, and triage tabs', async () => {
    const user = userEvent.setup();
    await renderLazyLab('corporate-safeguards');
    // Toggle false positive then restore, then redact all 3 real items
    await user.click(screen.getByRole('button', { name: /Please summarize/i }));
    await user.click(screen.getByRole('button', { name: /\[OVER-REDACTED\]/i }));
    await user.click(screen.getByRole('button', { name: 'Sarah Jenkins' }));
    await user.click(screen.getByRole('button', { name: 'sarah.jenkins@acme-client.com' }));
    await user.click(screen.getByRole('button', { name: 'api_key_demo_98a7f2b4c1d0' }));
    expect(screen.getByText(/Clean Prompt!/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Catch Indirect Prompt Injection/i }));
    await user.click(screen.getByRole('button', { name: /Option A/i }));
    await user.click(screen.getByRole('button', { name: /Option B/i }));
    expect(screen.getByText(/Defense in Depth!/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Traffic-Light Data Triage/i }));
    const publicBtns = screen.getAllByRole('button', { name: /Approved Public AI/i });
    await user.click(publicBtns[0]);
    expect(screen.getByText(/Spot on!/i)).toBeInTheDocument();
  });

  it('AiCodingStudioLab exercises prompt builder, diff detective, and spec comparison', async () => {
    const user = userEvent.setup();
    const { container } = await renderLazyLab('ai-coding-studio');
    await user.click(screen.getByRole('button', { name: /Bug Fix/i }));
    await user.click(screen.getByRole('button', { name: /Refactor/i }));
    for (const cb of container.querySelectorAll('input[type="checkbox"]')) {
      fireEvent.click(cb);
    }
    const enableAll = screen.queryByRole('button', { name: /Enable All|100/i });
    if (enableAll) fireEvent.click(enableAll);
    await user.click(screen.getByRole('button', { name: /Copy/i }));

    await user.click(screen.getByRole('button', { name: /Diff Detective/i }));
    await user.click(screen.getByRole('button', { name: /export function findUserByEmail/i }));
    await user.click(screen.getByRole('button', { name: /super-clean-sql-helper/i }));
    await user.click(screen.getByRole('button', { name: /SELECT id, name/i }));
    await user.click(screen.getByRole('button', { name: /expect\(true\)\.toBe\(true\)/i }));

    const specTab = screen
      .getAllByRole('button')
      .find((b) => /Vibe|Spec/i.test(b.textContent ?? ''));
    if (specTab) await user.click(specTab);
    for (const b of screen.getAllByRole('button')) {
      if (/Vague|Spec-First/i.test(b.textContent ?? '')) fireEvent.click(b);
    }
  });

  it('RealWorldProjectsLab exercises CAD sliders, Home Assistant YAML, Game specs, and Humanity', async () => {
    const user = userEvent.setup();
    const { container } = await renderLazyLab('real-world-projects');
    for (const slider of container.querySelectorAll('input[type="range"]')) {
      fireEvent.change(slider, { target: { value: '22' } });
    }
    const labelInput = container.querySelector('input[type="text"]');
    if (labelInput) fireEvent.change(labelInput, { target: { value: 'AI' } });
    for (const btn of screen.getAllByRole('button')) {
      if (/Copy|Download/i.test(btn.textContent ?? '')) fireEvent.click(btn);
    }

    await user.click(screen.getByRole('button', { name: /Home Assistant YAML/i }));
    for (const btn of screen.getAllByRole('button')) {
      if (/Garage|Washer|Solar|Copy|Download/i.test(btn.textContent ?? '')) fireEvent.click(btn);
    }
    for (const cb of container.querySelectorAll('input[type="checkbox"]')) {
      fireEvent.click(cb);
    }

    await user.click(screen.getByRole('button', { name: /Family Game Blueprint/i }));
    for (const btn of screen.getAllByRole('button')) {
      if (/Platformer|Space|Puzzle|Godot|HTML5|Copy/i.test(btn.textContent ?? ''))
        fireEvent.click(btn);
    }

    await user.click(screen.getByRole('button', { name: /AI for Humanity/i }));
    expect(screen.getByText(/Protein Folding/i)).toBeInTheDocument();
  });

  it('AntigravityLab exercises models, permission simulator, and slash command explorer', async () => {
    const user = userEvent.setup();
    const { container } = await renderLazyLab('antigravity-studio');

    // Models tab controls
    for (const btn of screen.getAllByRole('button')) {
      if (
        /Hydrogen|Carbon|Neon|Orchestrator|Low|Medium|High|Extra|Bug|Feature|Quick/i.test(
          btn.textContent ?? ''
        )
      ) {
        fireEvent.click(btn);
      }
    }

    // Permissions tab
    const permTab = screen
      .getAllByRole('button')
      .find((b) => /Permission/i.test(b.textContent ?? ''));
    if (permTab) await user.click(permTab);
    for (const btn of screen.getAllByRole('button')) {
      if (/Request Review|Auto|Turbo/i.test(btn.textContent ?? '')) fireEvent.click(btn);
    }
    for (const cb of container.querySelectorAll('input[type="checkbox"]')) {
      fireEvent.click(cb);
    }

    // Slash commands tab
    const slashTab = screen.getAllByRole('button').find((b) => /Slash/i.test(b.textContent ?? ''));
    if (slashTab) await user.click(slashTab);
    for (const btn of screen.getAllByRole('button')) {
      if (/All|Plan|Verify|Context|\/plan|\/browser/i.test(btn.textContent ?? ''))
        fireEvent.click(btn);
    }
  });
});
