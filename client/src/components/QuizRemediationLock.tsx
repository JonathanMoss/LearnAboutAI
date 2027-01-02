import type { LessonSection } from '@learn-about-ai/shared';
import { ArrowRight, BookOpen, Lock } from 'lucide-react';

interface QuizRemediationLockProps {
  pendingReviewSections: string[];
  sectionLookup: Record<string, LessonSection>;
  onJumpToSection: (sectionId: string) => void;
}

export function QuizRemediationLock({
  pendingReviewSections,
  sectionLookup,
  onJumpToSection,
}: QuizRemediationLockProps) {
  return (
    <section className="quiz-card remediation-lock">
      <div className="remediation-header">
        <Lock size={24} />
        <div>
          <h2>Review Required Before Retrying Quiz</h2>
          <p>
            To help every concept stick, review the highlighted section(s) linked to the question(s)
            you missed last time and click <strong>&quot;Confirm Section Reviewed&quot;</strong>
            —then this quiz will unlock immediately with fresh questions!
          </p>
        </div>
      </div>

      <div className="remediation-list">
        {pendingReviewSections.map((secId) => {
          const sec = sectionLookup[secId];
          return (
            <div key={secId} className="remediation-item">
              <div>
                <span className="status-pill review">Needs Review</span>
                <strong>{sec?.title ?? secId}</strong>
                <p className="muted">{sec?.tagline}</p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onJumpToSection(secId)}
              >
                <BookOpen size={14} /> Review Section <ArrowRight size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
