import { useMemo, useState } from 'react';
import { ArrowRight, Award, BookOpen, Lock } from 'lucide-react';
import { api } from '../api/client';
import type { ModuleDefinition, ModuleProgressState } from '../types/curriculum';
import { shuffleQuizOptions } from '../utils/quizShuffle';
import { QuizResultsView, type GradedResult } from './QuizResultsView';
import { RichInline } from './RichText';

interface QuizPanelProps {
  profileId: string;
  module: ModuleDefinition;
  moduleState: ModuleProgressState | undefined;
  onJumpToSection: (sectionId: string) => void;
  onQuizUpdated: (nextState: ModuleProgressState) => void;
  onBackToTree: () => void;
}

export function QuizPanel({
  profileId,
  module,
  moduleState,
  onJumpToSection,
  onQuizUpdated,
  onBackToTree,
}: QuizPanelProps) {
  const quizScopeKey = `${profileId}:${module.id}`;
  const [trackedScope, setTrackedScope] = useState(quizScopeKey);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GradedResult | null>(null);

  if (trackedScope !== quizScopeKey) {
    setTrackedScope(quizScopeKey);
    setAnswers({});
    setResult(null);
    setError(null);
  }

  const pendingReviewSections = moduleState?.pendingReviewSections ?? [];
  const isRemediationLocked = pendingReviewSections.length > 0;
  const attempts = moduleState?.attempts ?? 0;
  const useRetryVariants = attempts > 0;

  const activeQuestions = useMemo(() => {
    return module.quiz.map((q) => {
      const base =
        useRetryVariants && q.retryVariant
          ? { id: q.id, sectionId: q.sectionId, ...q.retryVariant }
          : {
              id: q.id,
              sectionId: q.sectionId,
              prompt: q.prompt,
              options: q.options,
              correctIndex: q.correctIndex,
              explanation: q.explanation,
            };
      return shuffleQuizOptions(base, `${profileId}:${module.id}:${q.id}:${attempts}`);
    });
  }, [attempts, module.id, module.quiz, profileId, useRetryVariants]);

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
      return {
        questionId: q.id,
        sectionId: q.sectionId,
        sectionTitle: sectionLookup[q.sectionId]?.title ?? 'Lesson Section',
        prompt: q.prompt,
        selectedIndex,
        correctIndex: q.correctIndex,
        correct: selectedIndex === q.correctIndex,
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

  if (result) {
    return (
      <QuizResultsView
        badgeName={module.badgeName}
        result={result}
        onJumpToSection={onJumpToSection}
        onBackToTree={onBackToTree}
        onRetry={() => {
          setAnswers({});
          setResult(null);
          setError(null);
        }}
      />
    );
  }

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
                    <label key={`${q.id}-${optIdx}`} className={`option-choice ${isSelected ? 'selected' : ''}`}>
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
