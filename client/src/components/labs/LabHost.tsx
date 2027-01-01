import type { LabType } from '../../types/curriculum';
import { ClassifierLab } from './ClassifierLab';
import { NeuralNetLab } from './NeuralNetLab';
import { MazeMouseLab } from './MazeMouseLab';
import { WalkingBotsLab } from './WalkingBotsLab';
import { LlmStudioLab } from './LlmStudioLab';
import { LocalLlmHardwareLab } from './LocalLlmHardwareLab';
import { AgentLoopLab } from './AgentLoopLab';
import { McpSandboxLab } from './McpSandboxLab';
import { CorporateSafeguardsLab } from './CorporateSafeguardsLab';
import { AiCodingStudioLab } from './AiCodingStudioLab';
import { RealWorldProjectsLab } from './RealWorldProjectsLab';
import { AntigravityLab } from './AntigravityLab';

export function LabHost({ labType }: { labType: LabType }) {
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
