import {
  type DueConceptReview,
  MODULE_REFERENCES,
  type ModuleDefinition,
  type ModuleProgressState,
  type Profile,
  type ReadingLevel,
} from '@learn-about-ai/shared';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  FlaskConical,
  Printer,
} from 'lucide-react';
import { useState } from 'react';
import { api } from '../api/client';
import {
  buildModuleStudyGuide,
  openPrintableHandout,
  triggerFileDownload,
} from '../data/resources';
import type { ModuleRoutePane } from '../hooks/useHashRoute';
import { LessonSectionCard } from './LessonSectionCard';
import { ModuleReferencesAside } from './ModuleReferencesAside';
import { ModuleStepper } from './ModuleStepper';
import { QuizPanel } from './QuizPanel';
import { RichInline } from './RichText';
import { LabHost } from './labs/LabHost';

interface ModuleViewProps {
  profile: Profile;
  module: ModuleDefinition;
  routePane?: ModuleRoutePane;
  completedSectionIds: string[];
  moduleState: ModuleProgressState | undefined;
  onSelectPane?: (pane: ModuleRoutePane) => void;
  onBack: () => void;
  onChangeReadingLevel: (level: ReadingLevel) => void;
  onProgressUpdated: (
    moduleId: string,
    completedSections: string[],
    moduleState: ModuleProgressState | null,
    dueReviews?: DueConceptReview[]
  ) => void;
  onQuizUpdated: (moduleId: string, nextState: ModuleProgressState) => void;
}

type ActivePane = { type: 'section'; index: number } | { type: 'lab' } | { type: 'quiz' };

function resolveActivePane(
  sections: ModuleDefinition['sections'],
  pendingReviews: string[],
  routePane?: ModuleRoutePane
): ActivePane {
  if (routePane?.type === 'lab') return { type: 'lab' };
  if (routePane?.type === 'quiz') return { type: 'quiz' };
  if (routePane?.type === 'section') {
    const idx = sections.findIndex((s) => s.id === routePane.sectionId);
    if (idx >= 0) return { type: 'section', index: idx };
  }
  if (pendingReviews.length > 0) {
    const idx = sections.findIndex((s) => s.id === pendingReviews[0]);
    return { type: 'section', index: idx >= 0 ? idx : 0 };
  }
  return { type: 'section', index: 0 };
}

export function ModuleView({
  profile,
  module,
  routePane,
  completedSectionIds,
  moduleState,
  onSelectPane,
  onBack,
  onChangeReadingLevel,
  onProgressUpdated,
  onQuizUpdated,
}: ModuleViewProps) {
  const pendingReviews = moduleState?.pendingReviewSections ?? [];
  const [trackedModuleId, setTrackedModuleId] = useState(module.id);
  const [localPane, setLocalPane] = useState<ActivePane>(() =>
    resolveActivePane(module.sections, pendingReviews, routePane)
  );
  const [savingSection, setSavingSection] = useState(false);
  const [sectionError, setSectionError] = useState<string | null>(null);

  if (trackedModuleId !== module.id) {
    setTrackedModuleId(module.id);
    setSectionError(null);
    setLocalPane(resolveActivePane(module.sections, pendingReviews, routePane));
  }

  const pane = onSelectPane
    ? resolveActivePane(module.sections, pendingReviews, routePane)
    : localPane;

  const setPane = (next: ModuleRoutePane) => {
    if (onSelectPane) {
      onSelectPane(next);
    } else {
      setLocalPane(resolveActivePane(module.sections, pendingReviews, next));
    }
  };

  const handleMarkSection = async (sectionId: string, advance: boolean) => {
    setSavingSection(true);
    setSectionError(null);
    try {
      const res = await api.completeSection(profile.id, module.id, sectionId);
      onProgressUpdated(module.id, res.completedSections, res.moduleState, res.dueReviews);
      if (advance && pane.type === 'section') {
        const remainingPending = res.moduleState?.pendingReviewSections ?? [];
        if (pendingReviews.includes(sectionId)) {
          setPane(
            remainingPending.length > 0
              ? { type: 'section', sectionId: remainingPending[0] }
              : { type: 'quiz' }
          );
          return;
        }
        setPane(
          pane.index < module.sections.length - 1
            ? { type: 'section', sectionId: module.sections[pane.index + 1].id }
            : { type: 'lab' }
        );
      }
    } catch (err) {
      setSectionError(err instanceof Error ? err.message : 'Failed to save section progress.');
    } finally {
      setSavingSection(false);
    }
  };

  const jumpToSectionById = (sectionId: string) => {
    if (module.sections.some((s) => s.id === sectionId)) {
      setPane({ type: 'section', sectionId });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const currentSection = pane.type === 'section' ? module.sections[pane.index] : null;
  const refs = module.references ?? MODULE_REFERENCES[module.id] ?? [];

  return (
    <main
      className="page-container module-layout"
      style={{ '--node-accent': module.accent } as React.CSSProperties}
    >
      <div className="module-topbar">
        <div className="btn-group">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
            <ArrowLeft size={15} /> Skill Tree
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() =>
              openPrintableHandout(
                `Module ${module.order}: ${module.title}`,
                buildModuleStudyGuide(module, profile.readingLevel)
              )
            }
          >
            <Printer size={14} /> Print / PDF
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() =>
              triggerFileDownload(
                `LearnAboutAI-Module${module.order}-${module.id}-${profile.readingLevel}.md`,
                buildModuleStudyGuide(module, profile.readingLevel)
              )
            }
          >
            <Download size={14} /> Study Guide (.md)
          </button>
        </div>

        <div className="depth-switcher" role="group" aria-label="Lesson reading depth">
          <span className="depth-switcher-label">Depth:</span>
          {(['explorer', 'standard', 'pro'] as ReadingLevel[]).map((lvl) => (
            <button
              key={lvl}
              type="button"
              className={`chip-btn ${profile.readingLevel === lvl ? 'active' : ''}`}
              onClick={() => onChangeReadingLevel(lvl)}
            >
              {lvl === 'explorer' ? 'Explorer (11+)' : lvl === 'standard' ? 'Standard' : 'Pro'}
            </button>
          ))}
        </div>
      </div>

      <header className="module-header-card">
        <div className="module-header-meta">
          <span className="eyebrow-pill">
            Module {module.order} • ~{module.estimatedMinutes} min
          </span>
          {moduleState?.mastered && (
            <span className="status-pill mastered">
              <CheckCircle2 size={13} /> Mastered: {module.badgeName}
            </span>
          )}
          {pendingReviews.length > 0 && (
            <span className="status-pill review">
              <AlertTriangle size={13} /> {pendingReviews.length} Concept Review(s) Needed
            </span>
          )}
        </div>
        <h1>{module.title}</h1>
        <p>
          <RichInline text={module.subtitle} />
        </p>
      </header>

      <ModuleStepper
        sections={module.sections}
        completedSectionIds={completedSectionIds}
        pendingReviews={pendingReviews}
        mastered={Boolean(moduleState?.mastered)}
        activePane={pane}
        onSelectPane={setPane}
      />

      {pane.type === 'section' && currentSection && (
        <LessonSectionCard
          section={currentSection}
          index={pane.index}
          totalSections={module.sections.length}
          readingLevel={profile.readingLevel}
          isPendingReview={pendingReviews.includes(currentSection.id)}
          isCompleted={completedSectionIds.includes(currentSection.id)}
          saving={savingSection}
          error={sectionError}
          onPrevious={() => {
            const prevIdx = Math.max(0, pane.index - 1);
            setPane({ type: 'section', sectionId: module.sections[prevIdx].id });
          }}
          onCompleteAndAdvance={() => handleMarkSection(currentSection.id, true)}
        />
      )}

      {pane.type === 'lab' && (
        <section className="lab-card">
          <div className="lab-card-header">
            <div>
              <span className="eyebrow-pill">
                <FlaskConical size={14} /> Hands-On Sandbox
              </span>
              <h2>{module.labTitle}</h2>
              <p className="muted">
                <RichInline text={module.labGoal} />
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setPane({ type: 'quiz' })}
            >
              Ready for Mastery Quiz <ArrowRight size={14} />
            </button>
          </div>
          <LabHost labType={module.labType} />
        </section>
      )}

      {pane.type === 'quiz' && (
        <QuizPanel
          key={`${profile.id}-${module.id}`}
          profileId={profile.id}
          module={module}
          moduleState={moduleState}
          onJumpToSection={jumpToSectionById}
          onQuizUpdated={(nextState) => onQuizUpdated(module.id, nextState)}
          onBackToTree={onBack}
        />
      )}

      <ModuleReferencesAside references={refs} lastReviewed={module.lastReviewed} />
    </main>
  );
}
