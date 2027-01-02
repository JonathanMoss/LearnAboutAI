import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { RichInline } from './RichText';

export interface GradedResult {
  score: number;
  total: number;
  passed: boolean;
  details: Array<{
    questionId: string;
    sectionId: string;
    sectionTitle: string;
    prompt: string;
    selectedIndex: number;
    correctIndex: number;
    correct: boolean;
    explanation: string;
  }>;
}

interface QuizResultsViewProps {
  badgeName: string;
  result: GradedResult;
  onJumpToSection: (sectionId: string) => void;
  onBackToTree: () => void;
  onRetry: () => void;
}

export function QuizResultsView({
  badgeName,
  result,
  onJumpToSection,
  onBackToTree,
  onRetry,
}: QuizResultsViewProps) {
  const missedDetails = result.details.filter((d) => !d.correct);

  return (
    <section className="quiz-card">
      <div className={`result-banner ${result.passed ? 'passed' : 'needs-review'}`}>
        {result.passed ? <Award size={32} /> : <AlertTriangle size={32} />}
        <div>
          <h2>
            {result.passed
              ? `Mastery Unlocked! (${result.score}/${result.total}) — "${badgeName}" Badge Earned!`
              : `Score: ${result.score}/${result.total} — Let's Review Missed Concepts!`}
          </h2>
          <p>
            {result.passed
              ? 'Awesome work! You demonstrated complete understanding of every concept in this module.'
              : 'Review each linked tutorial section below and mark it reviewed to unlock your fresh retry quiz.'}
          </p>
        </div>
      </div>

      <div className="graded-list">
        {result.details.map((d, idx) => (
          <div key={d.questionId} className={`graded-item ${d.correct ? 'ok' : 'wrong'}`}>
            <div className="graded-item-top">
              <span className="graded-icon">
                {d.correct ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
              </span>
              <div className="graded-text">
                <strong>
                  Q{idx + 1}. <RichInline text={d.prompt} />
                </strong>
                <p><RichInline text={d.explanation} /></p>
              </div>
            </div>
            {!d.correct && (
              <div className="graded-remediation-row">
                <span>Concept covered in: <strong>{d.sectionTitle}</strong></span>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={() => onJumpToSection(d.sectionId)}
                >
                  <BookOpen size={14} /> Review This Section
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="quiz-footer-actions">
        {result.passed ? (
          <>
            <button type="button" className="btn btn-primary" onClick={onBackToTree}>
              Back to Skill Tree <ArrowRight size={15} />
            </button>
            <button type="button" className="btn btn-ghost" onClick={onRetry}>
              <RotateCcw size={14} /> Practice Again
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (missedDetails[0]) onJumpToSection(missedDetails[0].sectionId);
            }}
          >
            <BookOpen size={15} /> Start Reviewing Flagged Material
          </button>
        )}
      </div>
    </section>
  );
}
