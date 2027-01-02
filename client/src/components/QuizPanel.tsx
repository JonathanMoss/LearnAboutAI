import {
  type ModuleDefinition,
  type ModuleProgressState,
  getActiveQuizQuestions,
  getQuizVariantForAttempt,
  shuffleQuizOptions,
} from '@learn-about-ai/shared';
import { Award } from 'lucide-react';
import { useMemo, useState } from 'react';
import { api } from '../api/client';
import { QuizRemediationLock } from './QuizRemediationLock';
import { type GradedResult, QuizResultsView } from './QuizResultsView';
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
  const variantMode = getQuizVariantForAttempt(attempts);

  const activeQuestions = useMemo(() => {
    return getActiveQuizQuestions(module, variantMode).map((q) =>
      shuffleQuizOptions(q, `${profileId}:${module.id}:${q.id}:${attempts}`)
    );
  }, [attempts, module, profileId, variantMode]);

  const sectionLookup = useMemo(
    () => Object.fromEntries(module.sections.map((s) => [s.id, s])),
    [module.sections]
  );

  const allAnswered = activeQuestions.every((q) => typeof answers[q.id] === 'number');

  const handleSubmit = async () => {
    if (!allAnswered || submitting || isRemediationLocked) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.submitQuiz(profileId, { moduleId: module.id, answers });
      setResult({
        score: res.score,
        total: res.total,
        passed: res.passed,
        details: res.details,
      });
      onQuizUpdated(res.moduleState);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isRemediationLocked && !result) {
    return (
      <QuizRemediationLock
        pendingReviewSections={pendingReviewSections}
        sectionLookup={sectionLookup}
        onJumpToSection={onJumpToSection}
      />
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
            {variantMode === 'retry' ? 'Fresh Variant Questions' : 'Mastery Check'} •{' '}
            {activeQuestions.length} Questions
          </span>
          <h2>{module.title} — Mastery Quiz</h2>
          <p className="muted">
            Score{' '}
            <strong>
              {activeQuestions.length}/{activeQuestions.length}
            </strong>{' '}
            to earn the <strong>{module.badgeName}</strong> badge. Any missed question will guide
            you straight to the exact tutorial section to review before retrying!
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
          const pickedOriginalIdx = answers[q.id];
          return (
            <fieldset key={q.id} className="question-block">
              <legend className="question-prompt">
                <span className="q-num">Q{qIdx + 1}</span>
                <span>
                  <RichInline text={q.prompt} />
                </span>
              </legend>
              <div className="option-list">
                {q.options.map((opt, displayIdx) => {
                  const originalIdx = q.optionOrder[displayIdx];
                  const isSelected = pickedOriginalIdx === originalIdx;
                  return (
                    <label
                      key={`${q.id}-${originalIdx}`}
                      className={`option-choice ${isSelected ? 'selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        checked={isSelected}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: originalIdx }))}
                      />
                      <span>
                        <RichInline text={opt} />
                      </span>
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
