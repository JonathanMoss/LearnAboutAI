import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Lock,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import type { ModuleDefinition, ModuleProgressState } from '../types/curriculum';
import { RichInline } from './RichText';

interface QuizPanelProps {
  profileId: string;
  module: ModuleDefinition;
  moduleState: ModuleProgressState | undefined;
  onJumpToSection: (sectionId: string) => void;
  onQuizUpdated: (nextState: ModuleProgressState) => void;
  onBackToTree: () => void;
}

interface GradedResult {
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

export function QuizPanel({
  profileId,
  module,
  moduleState,
  onJumpToSection,
  onQuizUpdated,
  onBackToTree,
}: QuizPanelProps) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GradedResult | null>(null);

  const pendingReviewSections = moduleState?.pendingReviewSections ?? [];
  const isRemediationLocked = pendingReviewSections.length > 0;
  const useRetryVariants = (moduleState?.attempts ?? 0) > 0;

  const activeQuestions = useMemo(() => {
    return module.quiz.map((q) => {
      if (useRetryVariants && q.retryVariant) {
        return {
          id: q.id,
          sectionId: q.sectionId,
          ...q.retryVariant,
        };
      }
      return {
        id: q.id,
        sectionId: q.sectionId,
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      };
    });
  }, [module.quiz, useRetryVariants]);

  const sectionLookup = useMemo(
    () => Object.fromEntries(module.sections.map((s) => [s.id, s])),
    [module.sections]
  );

  const allAnswered = activeQuestions.every((q) => typeof answers[q.id] === 'number');

  const handleSubmit = async () => {
    if (!allAnswered || submitting || isRemediationLocked) return;
    setError(null);
    setSubmitting(true);

    const details = activeQuestions.map((q) => {
      const selectedIndex = answers[q.id];
      const correct = selectedIndex === q.correctIndex;
      return {
        questionId: q.id,
        sectionId: q.sectionId,
        sectionTitle: sectionLookup[q.sectionId]?.title ?? 'Lesson Section',
        prompt: q.prompt,
        selectedIndex,
        correctIndex: q.correctIndex,
        correct,
        explanation: q.explanation,
      };
    });

    const score = details.filter((d) => d.correct).length;
    const total = details.length;
    const missedSections = Array.from(new Set(details.filter((d) => !d.correct).map((d) => d.sectionId)));
    const missedQuestionIds = details.filter((d) => !d.correct).map((d) => d.questionId);

    try {
      const res = await api.submitQuiz(profileId, {
        moduleId: module.id,
        score,
        total,
        missedSections,
        missedQuestionIds,
      });
      setResult({ score, total, passed: res.passed, details });
      onQuizUpdated(res.moduleState);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForRetry = () => {
    setAnswers({});
    setResult(null);
    setError(null);
  };

  // Show mandatory remediation gate if sections are still pending review
  if (isRemediationLocked && !result) {
    return (
      <section className="quiz-card remediation-lock">
        <div className="remediation-header">
          <Lock size={24} />
          <div>
            <h2>Review Required Before Retrying Quiz</h2>
            <p>
              To help every concept stick, review the highlighted section(s) linked to the question(s) you missed last time and click <strong>&quot;Confirm Section Reviewed&quot;</strong>—then this quiz will unlock immediately with fresh questions!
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

  // Show graded results screen
  if (result) {
    const missedDetails = result.details.filter((d) => !d.correct);
    return (
      <section className="quiz-card">
        <div className={`result-banner ${result.passed ? 'passed' : 'needs-review'}`}>
          {result.passed ? <Award size={32} /> : <AlertTriangle size={32} />}
          <div>
            <h2>
              {result.passed
                ? `Mastery Unlocked! (${result.score}/${result.total}) — "${module.badgeName}" Badge Earned!`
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
              <button type="button" className="btn btn-ghost" onClick={resetForRetry}>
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

  // Active quiz form
  return (
    <section className="quiz-card">
      <div className="quiz-intro">
        <div>
          <span className="eyebrow-pill">
            {useRetryVariants ? 'Fresh Variant Questions' : 'Mastery Check'} • {activeQuestions.length} Questions
          </span>
          <h2>{module.title} — Mastery Quiz</h2>
          <p className="muted">
            Score <strong>{activeQuestions.length}/{activeQuestions.length}</strong> to earn the <strong>{module.badgeName}</strong> badge. Any missed question will guide you straight to the exact tutorial section to review before retrying!
          </p>
        </div>
        {moduleState?.mastered && (
          <span className="status-pill mastered">
            <Award size={14} /> Already Mastered
          </span>
        )}
      </div>

      <div className="question-stack">
        {activeQuestions.map((q, qIdx) => {
          const picked = answers[q.id];
          return (
            <fieldset key={q.id} className="question-block">
              <legend className="question-prompt">
                <span className="q-num">Q{qIdx + 1}</span>
                <span><RichInline text={q.prompt} /></span>
              </legend>
              <div className="option-list">
                {q.options.map((opt, optIdx) => {
                  const isSelected = picked === optIdx;
                  return (
                    <label
                      key={`${q.id}-${optIdx}`}
                      className={`option-choice ${isSelected ? 'selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        checked={isSelected}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      />
                      <span><RichInline text={opt} /></span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </div>

      {error && <p className="error-banner">{error}</p>}

      <div className="quiz-footer-actions">
        <span className="muted">
          Answered {Object.keys(answers).length} / {activeQuestions.length}
        </span>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!allAnswered || submitting}
          onClick={handleSubmit}
        >
          {submitting ? 'Checking Answers...' : 'Submit Mastery Quiz'}
        </button>
      </div>
    </section>
  );
}
