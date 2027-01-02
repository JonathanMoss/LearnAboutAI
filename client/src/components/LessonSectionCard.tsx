import type { LessonSection, ReadingLevel } from '@learn-about-ai/shared';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import { RichBlocks, RichInline } from './RichText';

interface LessonSectionCardProps {
  section: LessonSection;
  index: number;
  totalSections: number;
  readingLevel: ReadingLevel;
  isPendingReview: boolean;
  isCompleted: boolean;
  saving: boolean;
  error: string | null;
  onPrevious: () => void;
  onCompleteAndAdvance: () => void;
}

export function LessonSectionCard({
  section,
  index,
  totalSections,
  readingLevel,
  isPendingReview,
  isCompleted,
  saving,
  error,
  onPrevious,
  onCompleteAndAdvance,
}: LessonSectionCardProps) {
  return (
    <article className={`lesson-card ${isPendingReview ? 'remediation-highlight' : ''}`}>
      {isPendingReview && (
        <div className="remediation-callout">
          <AlertTriangle size={18} />
          <div>
            <strong>Required Review for Missed Quiz Question</strong>
            <p>
              Read through this concept and the highlighted Key Takeaway below, then click{' '}
              <strong>&quot;Confirm Section Reviewed&quot;</strong> to unlock your Mastery Quiz
              retry.
            </p>
          </div>
        </div>
      )}

      <div className="lesson-section-head">
        <span className="step-kicker">
          <BookOpen size={14} /> Walkthrough {index + 1} of {totalSections} •{' '}
          {readingLevel.toUpperCase()} MODE
        </span>
        <h2>
          <RichInline text={section.title} />
        </h2>
        <p className="lesson-tagline">
          <RichInline text={section.tagline} />
        </p>
      </div>

      <div className="lesson-prose">
        <RichBlocks text={section.body[readingLevel]} />
      </div>

      {section.bullets && (
        <ul className="lesson-bullets">
          {section.bullets.map((b) => (
            <li key={b}>
              <RichInline text={b} />
            </li>
          ))}
        </ul>
      )}

      <div className="takeaway-box">
        <div className="takeaway-title">
          <Sparkles size={16} /> Key Takeaway
        </div>
        <p>
          <RichInline text={section.keyTakeaway[readingLevel]} />
        </p>
      </div>

      <div className="example-box">
        <div className="example-title">
          <Lightbulb size={15} /> Real-World Connection
        </div>
        <p>
          <RichInline text={section.realWorldExample} />
        </p>
      </div>

      {section.callout && (
        <div className={`callout ${section.callout.tone}`}>
          <strong>{section.callout.label}:</strong> <RichInline text={section.callout.text} />
        </div>
      )}

      {error && <p className="error-banner">{error}</p>}

      <footer className="lesson-footer">
        <button type="button" className="btn btn-ghost" disabled={index === 0} onClick={onPrevious}>
          <ArrowLeft size={15} /> Previous
        </button>

        <div className="btn-group">
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving}
            onClick={onCompleteAndAdvance}
          >
            {isPendingReview ? (
              <>
                <CheckCircle2 size={15} /> Confirm Section Reviewed &amp; Continue
              </>
            ) : index < totalSections - 1 ? (
              <>
                {isCompleted ? 'Next Section' : 'Complete & Next Section'} <ArrowRight size={15} />
              </>
            ) : (
              <>
                {isCompleted ? 'Launch Interactive Lab' : 'Complete & Launch Lab'}{' '}
                <FlaskConical size={15} />
              </>
            )}
          </button>
        </div>
      </footer>
    </article>
  );
}
