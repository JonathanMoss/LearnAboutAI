import type { ModuleDefinition, Profile } from '../types/curriculum.ts';

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildMasteryCertificateSvg(
  profile: Profile,
  masteredModules: ModuleDefinition[],
  totalVisible: number,
  issueDate: Date = new Date()
): string {
  const safeName = escapeXml(profile.name);
  const dateStr = escapeXml(
    issueDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  );
  const badgeLine =
    masteredModules.length > 0
      ? masteredModules
          .map((m) => m.badgeName)
          .slice(0, 6)
          .join(' • ') + (masteredModules.length > 6 ? ` + ${masteredModules.length - 6} more` : '')
      : 'AI Explorer In Progress';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 640" width="960" height="640">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e1b4b"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#6366f1"/>
      <stop offset="50%" stop-color="#10b981"/>
      <stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
  </defs>
  <rect width="960" height="640" rx="24" fill="url(#bg)"/>
  <rect x="26" y="26" width="908" height="588" rx="18" fill="none" stroke="url(#gold)" stroke-width="4"/>
  <rect x="40" y="40" width="880" height="560" rx="12" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="1.5"/>

  <text x="480" y="106" text-anchor="middle" fill="#a5b4fc" font-family="system-ui, sans-serif" font-size="18" font-weight="700" letter-spacing="4">LEARNABOUTAI • FAMILY AI ACADEMY</text>
  <text x="480" y="168" text-anchor="middle" fill="#ffffff" font-family="Georgia, serif" font-size="44" font-weight="700">Certificate of AI Mastery</text>
  <text x="480" y="220" text-anchor="middle" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="19">This proudly recognizes that</text>

  <text x="480" y="294" text-anchor="middle" fill="#fbbf24" font-family="Georgia, serif" font-size="52" font-weight="700">${safeName}</text>
  <line x1="250" y1="316" x2="710" y2="316" stroke="url(#gold)" stroke-width="2.5"/>

  <text x="480" y="366" text-anchor="middle" fill="#e2e8f0" font-family="system-ui, sans-serif" font-size="21">
    has mastered ${masteredModules.length} of ${totalVisible} AI Academy Modules (${escapeXml(profile.readingLevel.toUpperCase())} Depth)
  </text>
  <text x="480" y="412" text-anchor="middle" fill="#6ee7b7" font-family="system-ui, sans-serif" font-size="16" font-weight="600">
    ${escapeXml(badgeLine)}
  </text>

  <rect x="170" y="458" width="620" height="68" rx="12" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.14)"/>
  <text x="480" y="488" text-anchor="middle" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="14">
    Covering Machine Learning, Neural Networks, Reinforcement Learning, Neuroevolution,
  </text>
  <text x="480" y="510" text-anchor="middle" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="14">
    LLMs, Local AI Hardware, AI Agents, MCP, Real-World Projects &amp; Responsible AI
  </text>

  <text x="120" y="572" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="14">Issued: ${dateStr}</text>
  <text x="840" y="572" text-anchor="end" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="14">Self-Hosted Home Lab Edition</text>
</svg>`;
}
