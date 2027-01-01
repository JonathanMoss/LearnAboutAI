import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FlaskConical,
  GraduationCap,
  Lightbulb,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api } from '../api/client';
import { CURRICULUM_VERIFIED_DATE, MODULE_REFERENCES } from '../data/references';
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
import { QuizPanel } from './QuizPanel';
import { RichBlocks, RichInline } from './RichText';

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
  const [pane, setPane] = useState<ActivePane>({ type: 'section', index: 0 });
  const [savingSection, setSavingSection] = useState(false);

  // Reset to first section (or first pending review section!) when switching modules
  useEffect(() => {
    const pending = moduleState?.pendingReviewSections ?? [];
    if (pending.length > 0) {
      const idx = module.sections.findIndex((s) => s.id === pending[0]);
      setPane({ type: 'section', index: idx >= 0 ? idx : 0 });
    } else {
      setPane({ type: 'section', index: 0 });
    }
  }, [module.id]);

  const pendingReviews = moduleState?.pendingReviewSections ?? [];

  const handleMarkSection = async (sectionId: string, advance: boolean) => {
    setSavingSection(true);
    try {
      const res = await api.completeSection(profile.id, module.id, sectionId);
      onProgressUpdated(module.id, res.completedSections, res.moduleState);

      if (advance && pane.type === 'section') {
        const remainingPending = res.moduleState?.pendingReviewSections ?? [];
        if (pendingReviews.includes(sectionId)) {
          // If learner just finished a flagged remediation review, jump to next flagged section or straight back to the Quiz!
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

        if (pane.index < module.sections.length - 1) {
          setPane({ type: 'section', index: pane.index + 1 });
        } else {
          setPane({ type: 'lab' });
        }
      }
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
  const isCurrentPendingReview = currentSection ? pendingReviews.includes(currentSection.id) : false;
  const isCurrentCompleted = currentSection ? completedSectionIds.includes(currentSection.id) : false;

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

      {/* Stepper Navigation Rail */}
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
              <span className="step-num">
                {flagged ? '!' : done ? '✓' : idx + 1}
              </span>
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

      {/* Active Content Pane */}
      {pane.type === 'section' && currentSection && (
        <article className={`lesson-card ${isCurrentPendingReview ? 'remediation-highlight' : ''}`}>
          {isCurrentPendingReview && (
            <div className="remediation-callout">
              <AlertTriangle size={18} />
              <div>
                <strong>Required Review for Missed Quiz Question</strong>
                <p>
                  Read through this concept and the highlighted Key Takeaway below, then click <strong>&quot;Confirm Section Reviewed&quot;</strong> to unlock your Mastery Quiz retry.
                </p>
              </div>
            </div>
          )}

          <div className="lesson-section-head">
            <span className="step-kicker">
              <BookOpen size={14} /> Walkthrough {pane.index + 1} of {module.sections.length} •{' '}
              {profile.readingLevel.toUpperCase()} MODE
            </span>
            <h2><RichInline text={currentSection.title} /></h2>
            <p className="lesson-tagline"><RichInline text={currentSection.tagline} /></p>
          </div>

          <div className="lesson-prose">
            <RichBlocks text={currentSection.body[profile.readingLevel]} />
          </div>

          {currentSection.bullets && (
            <ul className="lesson-bullets">
              {currentSection.bullets.map((b) => (
                <li key={b}><RichInline text={b} /></li>
              ))}
            </ul>
          )}

          <div className="takeaway-box">
            <div className="takeaway-title">
              <Sparkles size={16} /> Key Takeaway
            </div>
            <p><RichInline text={currentSection.keyTakeaway[profile.readingLevel]} /></p>
          </div>

          <div className="example-box">
            <div className="example-title">
              <Lightbulb size={15} /> Real-World Connection
            </div>
            <p><RichInline text={currentSection.realWorldExample} /></p>
          </div>

          {currentSection.callout && (
            <div className={`callout ${currentSection.callout.tone}`}>
              <strong>{currentSection.callout.label}:</strong> <RichInline text={currentSection.callout.text} />
            </div>
          )}

          <footer className="lesson-footer">
            <button
              type="button"
              className="btn btn-ghost"
              disabled={pane.index === 0}
              onClick={() => setPane({ type: 'section', index: Math.max(0, pane.index - 1) })}
            >
              <ArrowLeft size={15} /> Previous
            </button>

            <div className="btn-group">
              <button
                type="button"
                className="btn btn-primary"
                disabled={savingSection}
                onClick={() => handleMarkSection(currentSection.id, true)}
              >
                {isCurrentPendingReview ? (
                  <>
                    <CheckCircle2 size={15} /> Confirm Section Reviewed &amp; Continue
                  </>
                ) : pane.index < module.sections.length - 1 ? (
                  <>
                    {isCurrentCompleted ? 'Next Section' : 'Complete & Next Section'} <ArrowRight size={15} />
                  </>
                ) : (
                  <>
                    {isCurrentCompleted ? 'Launch Interactive Lab' : 'Complete & Launch Lab'} <FlaskConical size={15} />
                  </>
                )}
              </button>
            </div>
          </footer>
        </article>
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
          profileId={profile.id}
          module={module}
          moduleState={moduleState}
          onJumpToSection={jumpToSectionById}
          onQuizUpdated={(nextState) => onQuizUpdated(module.id, nextState)}
          onBackToTree={onBack}
        />
      )}

      {/* Primary Sources & Fact-Verification Footer */}
      {(module.references ?? MODULE_REFERENCES[module.id] ?? []).length > 0 && (
        <aside className="references-card" aria-label="Verified primary sources">
          <div className="references-head">
            <span>
              <ShieldCheck size={15} className="inline-icon" /> <strong>Verified Sources &amp; Further Reading</strong>
            </span>
            <span className="muted-tag">Curriculum checked: {CURRICULUM_VERIFIED_DATE}</span>
          </div>
          <ul className="references-list">
            {(module.references ?? MODULE_REFERENCES[module.id] ?? []).map((ref) => (
              <li key={ref.url}>
                <a href={ref.url} target="_blank" rel="noopener noreferrer">
                  {ref.title} <ExternalLink size={12} className="inline-icon" />
                </a>
                <span className="muted"> — {ref.note}</span>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </main>
  );
}
