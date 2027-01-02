import type { LessonSection } from '@learn-about-ai/shared';
import { FlaskConical, GraduationCap } from 'lucide-react';
import type { ModuleRoutePane } from '../hooks/useHashRoute';

interface ModuleStepperProps {
  sections: LessonSection[];
  completedSectionIds: string[];
  pendingReviews: string[];
  mastered: boolean;
  activePane: { type: 'section'; index: number } | { type: 'lab' } | { type: 'quiz' };
  onSelectPane: (pane: ModuleRoutePane) => void;
}

export function ModuleStepper({
  sections,
  completedSectionIds,
  pendingReviews,
  mastered,
  activePane,
  onSelectPane,
}: ModuleStepperProps) {
  return (
    <nav className="module-stepper" aria-label="Module sections, lab, and quiz">
      {sections.map((sec, idx) => {
        const done = completedSectionIds.includes(sec.id);
        const flagged = pendingReviews.includes(sec.id);
        const active = activePane.type === 'section' && activePane.index === idx;
        return (
          <button
            key={sec.id}
            type="button"
            className={`step-tab ${active ? 'active' : ''} ${flagged ? 'flagged' : done ? 'done' : ''}`}
            onClick={() => onSelectPane({ type: 'section', sectionId: sec.id })}
          >
            <span className="step-num">{flagged ? '!' : done ? '✓' : idx + 1}</span>
            <span className="step-label">{sec.title}</span>
          </button>
        );
      })}

      <button
        type="button"
        className={`step-tab lab-tab ${activePane.type === 'lab' ? 'active' : ''}`}
        onClick={() => onSelectPane({ type: 'lab' })}
      >
        <FlaskConical size={15} />
        <span className="step-label">Interactive Lab</span>
      </button>

      <button
        type="button"
        className={`step-tab quiz-tab ${activePane.type === 'quiz' ? 'active' : ''} ${
          pendingReviews.length > 0 ? 'flagged' : mastered ? 'done' : ''
        }`}
        onClick={() => onSelectPane({ type: 'quiz' })}
      >
        <GraduationCap size={15} />
        <span className="step-label">
          Mastery Quiz {pendingReviews.length > 0 ? '(Review First)' : ''}
        </span>
      </button>
    </nav>
  );
}
