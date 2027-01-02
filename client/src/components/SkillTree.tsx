import { getVisibleModules } from '@learn-about-ai/shared';
import type {
  ModuleDefinition,
  Profile,
  ProgressSnapshot,
  ReadingLevel,
} from '@learn-about-ai/shared';
import {
  AlertTriangle,
  Award,
  Bot,
  CheckCircle2,
  Code2,
  Compass,
  Cpu,
  Dna,
  Download,
  Globe,
  MessageSquareCode,
  Network,
  Play,
  Plug,
  Rocket,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { RichInline } from './RichText';
import { SpacedReviewBanner } from './SpacedReviewBanner';

interface SkillTreeProps {
  profile: Profile;
  progress: ProgressSnapshot;
  onOpenModule: (moduleId: string) => void;
  onOpenSection?: (moduleId: string, sectionId: string) => void;
  onCompleteReview?: (moduleId: string, sectionId: string) => void;
  onOpenResources: () => void;
  onChangeReadingLevel: (level: ReadingLevel) => void;
}

const ICON_MAP: Record<string, typeof Sparkles> = {
  Sparkles,
  Network,
  Compass,
  Dna,
  MessageSquareCode,
  Cpu,
  Bot,
  Plug,
  ShieldCheck,
  Code2,
  Globe,
  Rocket,
};

interface TreeTier {
  title: string;
  subtitle: string;
  moduleIds: string[];
}

const TIERS: TreeTier[] = [
  {
    title: 'Tier 1 — Foundations',
    subtitle: 'How machines learn patterns and build neural networks',
    moduleIds: ['m1', 'm2'],
  },
  {
    title: 'Tier 2 — Live AI Brains in Action',
    subtitle: 'Reinforcement Learning, Natural Selection & Language Models',
    moduleIds: ['m3', 'm4', 'm5'],
  },
  {
    title: 'Tier 3 — Modern AI Systems & Hardware',
    subtitle: 'Running local models at home, AI Agents & MCP',
    moduleIds: ['m6', 'm7', 'm8'],
  },
  {
    title: 'Tier 4 — Real-World Impact & Maker Projects',
    subtitle: 'AI for humanity, private Home Assistant automations, 3D printing & family games',
    moduleIds: ['m11'],
  },
  {
    title: 'Tier 5 — Optional Applied & Platform Tracks',
    subtitle: 'Safe enterprise adoption, AI-assisted coding mastery & Google Antigravity (v2.4.31)',
    moduleIds: ['m9', 'm10', 'm12'],
  },
];

export function SkillTree({
  profile,
  progress,
  onOpenModule,
  onOpenSection,
  onCompleteReview,
  onOpenResources,
  onChangeReadingLevel,
}: SkillTreeProps) {
  const visibleModules = getVisibleModules(profile);
  const visibleMap = new Map(visibleModules.map((m) => [m.id, m]));

  const masteredCount = visibleModules.filter((m) => progress.modules[m.id]?.mastered).length;
  const pctComplete = visibleModules.length
    ? Math.round((masteredCount / visibleModules.length) * 100)
    : 0;

  // Recommended next module: first with pending review, else first not yet mastered
  const recommendedModule: ModuleDefinition | undefined =
    visibleModules.find((m) => (progress.modules[m.id]?.pendingReviewSections.length ?? 0) > 0) ??
    visibleModules.find((m) => !progress.modules[m.id]?.mastered) ??
    visibleModules[0];

  return (
    <main className="page-container">
      {/* Hero Progress & Badge Shelf */}
      <section className="hero-dashboard">
        <div className="hero-left">
          <span className="eyebrow-pill">
            <Award size={14} /> {masteredCount} of {visibleModules.length} Modules Mastered (
            {pctComplete}%)
          </span>
          <h1>Welcome back, {profile.name}!</h1>
          <p className="hero-sub">
            Follow the skill tree in order—or jump straight into any interactive lab that sparks
            your curiosity. Earn a Mastery Badge on each module by passing its quiz with 5/5!
          </p>

          <div className="progress-bar-wrap">
            <progress max={visibleModules.length} value={masteredCount}>
              {pctComplete}%
            </progress>
          </div>

          <div className="hero-actions">
            {recommendedModule && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenModule(recommendedModule.id)}
              >
                <Play size={16} />
                {(progress.modules[recommendedModule.id]?.pendingReviewSections.length ?? 0) > 0
                  ? `Review Flagged Concepts: ${recommendedModule.shortTitle}`
                  : masteredCount === visibleModules.length
                    ? `Revisit ${recommendedModule.shortTitle}`
                    : `Continue: ${recommendedModule.order}. ${recommendedModule.shortTitle}`}
              </button>
            )}

            <button type="button" className="btn btn-ghost" onClick={onOpenResources}>
              <Download size={15} /> Downloads &amp; Certificate
            </button>

            <div className="depth-switcher" role="group" aria-label="Reading depth">
              <span className="depth-switcher-label">Reading Depth:</span>
              {(['explorer', 'standard', 'pro'] as ReadingLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`chip-btn ${profile.readingLevel === lvl ? 'active' : ''}`}
                  onClick={() => onChangeReadingLevel(lvl)}
                >
                  {lvl === 'explorer' ? 'Explorer' : lvl === 'standard' ? 'Standard' : 'Pro'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="badge-shelf">
          <span className="control-label">Mastery Badges Earned</span>
          <div className="badge-grid">
            {visibleModules.map((m) => {
              const mastered = Boolean(progress.modules[m.id]?.mastered);
              const Icon = ICON_MAP[m.badgeIcon] ?? Sparkles;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`badge-token ${mastered ? 'earned' : 'locked'}`}
                  style={{ '--node-accent': m.accent } as React.CSSProperties}
                  onClick={() => onOpenModule(m.id)}
                  title={`${m.badgeName} — ${m.title}`}
                >
                  <div className="badge-icon-ring">
                    <Icon size={18} />
                  </div>
                  <span>{m.badgeName}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Spaced-Repetition Refresher Queue */}
      <SpacedReviewBanner
        dueReviews={progress.dueReviews ?? []}
        onReviewSection={(moduleId, sectionId) => {
          if (onOpenSection) onOpenSection(moduleId, sectionId);
          else onOpenModule(moduleId);
        }}
        onMarkRefreshed={(moduleId, sectionId) => {
          onCompleteReview?.(moduleId, sectionId);
        }}
      />

      {/* Skill Tree Tiers */}
      <section className="skill-tree-section" aria-label="Interactive AI Curriculum Skill Tree">
        {TIERS.map((tier, tierIdx) => {
          const tierModules = tier.moduleIds
            .map((id) => visibleMap.get(id))
            .filter((m): m is ModuleDefinition => Boolean(m));
          if (tierModules.length === 0) return null;

          return (
            <div key={tier.title} className="tree-tier">
              {tierIdx > 0 && (
                <div className="tier-connector" aria-hidden="true">
                  <div className="connector-line" />
                  <div className="connector-arrow" />
                </div>
              )}

              <div className="tier-header">
                <h2>{tier.title}</h2>
                <span>{tier.subtitle}</span>
              </div>

              <div className="tree-nodes-grid">
                {tierModules.map((m) => {
                  const state = progress.modules[m.id];
                  const completedCount = (progress.completedSections[m.id] ?? []).length;
                  const totalSections = m.sections.length;
                  const pendingReviews = state?.pendingReviewSections.length ?? 0;
                  const mastered = Boolean(state?.mastered);
                  const missingPrereqTitles = m.prerequisites
                    .filter((pid) => visibleMap.has(pid) && !progress.modules[pid]?.mastered)
                    .map((pid) => visibleMap.get(pid)!.shortTitle);
                  const prereqsDone = missingPrereqTitles.length === 0;
                  const Icon = ICON_MAP[m.badgeIcon] ?? Sparkles;

                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={`skill-node ${mastered ? 'mastered' : pendingReviews > 0 ? 'needs-review' : ''}`}
                      style={{ '--node-accent': m.accent } as React.CSSProperties}
                      onClick={() => onOpenModule(m.id)}
                    >
                      <div className="node-top">
                        <div className="node-icon-box">
                          <Icon size={20} />
                        </div>
                        <div className="node-status-group">
                          {m.track !== 'core' && (
                            <span className="track-pill">
                              {m.track === 'corporate'
                                ? 'Corporate Track'
                                : m.track === 'coding'
                                  ? 'Coding Track'
                                  : 'Optional • Antigravity'}
                            </span>
                          )}
                          {mastered ? (
                            <span className="status-pill mastered">
                              <CheckCircle2 size={13} /> Mastered
                            </span>
                          ) : pendingReviews > 0 ? (
                            <span className="status-pill review">
                              <AlertTriangle size={13} /> Review {pendingReviews}
                            </span>
                          ) : completedCount > 0 ? (
                            <span className="status-pill progress">
                              {completedCount}/{totalSections} Steps
                            </span>
                          ) : (
                            <span className="status-pill ready">
                              {prereqsDone ? 'Recommended' : 'Open Lab'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="node-body">
                        <span className="node-order">
                          Module {m.order} • ~{m.estimatedMinutes} min
                        </span>
                        <h3>{m.title}</h3>
                        <p>
                          <RichInline text={m.subtitle} />
                        </p>
                        {!mastered && completedCount === 0 && missingPrereqTitles.length > 0 && (
                          <span className="prereq-hint">
                            Recommended first: {missingPrereqTitles.join(', ')}
                          </span>
                        )}
                      </div>

                      <div className="node-footer">
                        <span className="lab-chip">
                          🧪 <RichInline text={m.labTitle} />
                        </span>
                        {state && state.attempts > 0 && (
                          <span className="score-chip">
                            Best Quiz: {state.bestScore}/{state.totalQuestions}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>
    </main>
  );
}
