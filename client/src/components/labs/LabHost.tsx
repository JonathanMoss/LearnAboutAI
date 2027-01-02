import { lazy, Suspense } from 'react';
import type { LabType } from '@learn-about-ai/shared';

const ClassifierLab = lazy(() =>
  import('./ClassifierLab').then((m) => ({ default: m.ClassifierLab }))
);
const NeuralNetLab = lazy(() =>
  import('./NeuralNetLab').then((m) => ({ default: m.NeuralNetLab }))
);
const MazeMouseLab = lazy(() =>
  import('./MazeMouseLab').then((m) => ({ default: m.MazeMouseLab }))
);
const WalkingBotsLab = lazy(() =>
  import('./WalkingBotsLab').then((m) => ({ default: m.WalkingBotsLab }))
);
const LlmStudioLab = lazy(() =>
  import('./LlmStudioLab').then((m) => ({ default: m.LlmStudioLab }))
);
const LocalLlmHardwareLab = lazy(() =>
  import('./LocalLlmHardwareLab').then((m) => ({ default: m.LocalLlmHardwareLab }))
);
const AgentLoopLab = lazy(() =>
  import('./AgentLoopLab').then((m) => ({ default: m.AgentLoopLab }))
);
const McpSandboxLab = lazy(() =>
  import('./McpSandboxLab').then((m) => ({ default: m.McpSandboxLab }))
);
const CorporateSafeguardsLab = lazy(() =>
  import('./CorporateSafeguardsLab').then((m) => ({ default: m.CorporateSafeguardsLab }))
);
const AiCodingStudioLab = lazy(() =>
  import('./AiCodingStudioLab').then((m) => ({ default: m.AiCodingStudioLab }))
);
const RealWorldProjectsLab = lazy(() =>
  import('./RealWorldProjectsLab').then((m) => ({ default: m.RealWorldProjectsLab }))
);
const AntigravityLab = lazy(() =>
  import('./AntigravityLab').then((m) => ({ default: m.AntigravityLab }))
);

function renderLab(labType: LabType) {
  switch (labType) {
    case 'classifier':
      return <ClassifierLab />;
    case 'neural-net':
      return <NeuralNetLab />;
    case 'maze-mouse':
      return <MazeMouseLab />;
    case 'walking-bots':
      return <WalkingBotsLab />;
    case 'llm-studio':
      return <LlmStudioLab />;
    case 'local-llm-hardware':
      return <LocalLlmHardwareLab />;
    case 'agent-loop':
      return <AgentLoopLab />;
    case 'mcp-sandbox':
      return <McpSandboxLab />;
    case 'corporate-safeguards':
      return <CorporateSafeguardsLab />;
    case 'ai-coding-studio':
      return <AiCodingStudioLab />;
    case 'real-world-projects':
      return <RealWorldProjectsLab />;
    case 'antigravity-studio':
      return <AntigravityLab />;
  }
}

export function LabHost({ labType }: { labType: LabType }) {
  return (
    <Suspense fallback={<div className="loading-screen">Loading interactive lab...</div>}>
      {renderLab(labType)}
    </Suspense>
  );
}
