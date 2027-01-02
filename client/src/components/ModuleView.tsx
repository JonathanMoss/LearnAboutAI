import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  FlaskConical,
  GraduationCap,
  Printer,
} from 'lucide-react';
import { api } from '../api/client';
import { MODULE_REFERENCES } from '../data/references';
import {
  buildModuleStudyGuide,
  openPrintableHandout,
  triggerFileDownload,
} from '../data/resources';
import type {
  ModuleDefinition,
  ModuleProgressState,
  Profile,
  ReadingLevel,
} from '../types/curriculum';
import { LabHost } from './labs/LabHost';
import { LessonSectionCard } from './LessonSectionCard';
import { ModuleReferencesAside } from './ModuleReferencesAside';
import { QuizPanel } from './QuizPanel';
import { RichInline } from './RichText';

interface ModuleViewProps {
  profile: Profile;
  module: ModuleDefinition;
  completedSectionIds: string[];
  moduleState: ModuleProgressState | undefined;
  onBack: () => void;
  onChangeReadingLevel: (level: ReadingLevel) => void;
  onProgressUpdated: (
    moduleId: string,
    completedSections: string[],
    moduleState: ModuleProgressState | null
  ) => void;
  onQuizUpdated: (moduleId: string, nextState: ModuleProgressState) => void;
}

type ActivePane = { type: 'section'; index: number } | { type: 'lab' } | { type: 'quiz' };

function getInitialPane(
  sections: ModuleDefinition['sections'],
  pendingReviews: string[]
): ActivePane {
  if (pendingReviews.length > 0) {
    const idx = sections.findIndex((s) => s.id === pendingReviews[0]);
    return { type: 'section', index: idx >= 0 ? idx : 0 };
  }
  return { type: 'section', index: 0 };
}

export function ModuleView({
  profile,
  module,
  completedSectionIds,
  moduleState,
  onBack,
  onChangeReadingLevel,
  onProgressUpdated,
  onQuizUpdated,
}: ModuleViewProps) {
  const pendingReviews = moduleState?.pendingReviewSections ?? [];
  const [trackedModuleId, setTrackedModuleId] = useState(module.id);
  const [pane, setPane] = useState<ActivePane>(() => getInitialPane(module.sections, pendingReviews));
  const [savingSection, setSavingSection] = useState(false);
  const [sectionError, setSectionError] = useState<string | null>(null);

  if (trackedModuleId !== module.id) {
    setTrackedModuleId(module.id);
    setSectionError(null);
    setPane(getInitialPane(module.sections, pendingReviews));
  }

  const handleMarkSection = async (sectionId: string, advance: boolean) => {
    setSavingSection(true);
    setSectionError(null);
    try {
      const res = await api.completeSection(profile.id, module.id, sectionId);
      onProgressUpdated(module.id, res.completedSections, res.moduleState);

      if (advance && pane.type === 'section') {
        const remainingPending = res.moduleState?.pendingReviewSections ?? [];
        if (pendingReviews.includes(sectionId)) {
          if (remainingPending.length > 0) {
            const nextIdx = module.sections.findIndex((s) => s.id === remainingPending[0]);
            if (nextIdx >= 0) {
              setPane({ type: 'section', index: nextIdx });
              return;
            }
          }
          setPane({ type: 'quiz' });
          return;
        }
        setPane(
          pane.index < module.sections.length - 1
            ? { type: 'section', index: pane.index + 1 }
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
    const idx = module.sections.findIndex((s) => s.id === sectionId);
    if (idx >= 0) {
      setPane({ type: 'section', index: idx });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const currentSection = pane.type === 'section' ? module.sections[pane.index] : null;
  const refs = module.references ?? MODULE_REFERENCES[module.id] ?? [];

  return (
    <main className="page-container module-layout" style={{ '--node-accent': module.accent } as React.CSSProperties}>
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
        <p><RichInline text={module.subtitle} /></p>
      </header>

      <nav className="module-stepper" aria-label="Module sections, lab, and quiz">
        {module.sections.map((sec, idx) => {
          const done = completedSectionIds.includes(sec.id);
          const flagged = pendingReviews.includes(sec.id);
          const active = pane.type === 'section' && pane.index === idx;
          return (
            <button
              key={sec.id}
              type="button"
              className={`step-tab ${active ? 'active' : ''} ${flagged ? 'flagged' : done ? 'done' : ''}`}
              onClick={() => setPane({ type: 'section', index: idx })}
            >
              <span className="step-num">{flagged ? '!' : done ? '✓' : idx + 1}</span>
              <span className="step-label">{sec.title}</span>
            </button>
          );
        })}

        <button
          type="button"
          className={`step-tab lab-tab ${pane.type === 'lab' ? 'active' : ''}`}
          onClick={() => setPane({ type: 'lab' })}
        >
          <FlaskConical size={15} />
          <span className="step-label">Interactive Lab</span>
        </button>

        <button
          type="button"
          className={`step-tab quiz-tab ${pane.type === 'quiz' ? 'active' : ''} ${
            pendingReviews.length > 0 ? 'flagged' : moduleState?.mastered ? 'done' : ''
          }`}
          onClick={() => setPane({ type: 'quiz' })}
        >
          <GraduationCap size={15} />
          <span className="step-label">
            Mastery Quiz {pendingReviews.length > 0 ? '(Review First)' : ''}
          </span>
        </button>
      </nav>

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
          onPrevious={() => setPane({ type: 'section', index: Math.max(0, pane.index - 1) })}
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
              <p className="muted"><RichInline text={module.labGoal} /></p>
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

      <ModuleReferencesAside references={refs} />
    </main>
  );
}
