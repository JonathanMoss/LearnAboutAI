import {
  type FamilyProfileSummary,
  MODULE_MAP,
  type PaginatedAttemptsResponse,
  type Profile,
  getAvatarEmoji,
} from '@learn-about-ai/shared';
import { ArrowLeft, BarChart3, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api/client';

interface FamilyDashboardProps {
  activeProfile: Profile | null;
  onBack: () => void;
  onJumpToSection: (moduleId: string, sectionId: string) => void;
}

const PAGE_SIZE = 10;

export function FamilyDashboard({ activeProfile, onBack, onJumpToSection }: FamilyDashboardProps) {
  const [summaries, setSummaries] = useState<FamilyProfileSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attemptsPage, setAttemptsPage] = useState<PaginatedAttemptsResponse | null>(null);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .getFamilySummary()
      .then((list) => {
        if (active) setSummaries(list);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load family summary.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeProfile) {
      setAttemptsPage(null);
      return;
    }
    let active = true;
    api
      .getAttempts(activeProfile.id, PAGE_SIZE, offset)
      .then((res) => {
        if (active) setAttemptsPage(res);
      })
      .catch(() => {
        if (active) setAttemptsPage(null);
      });
    return () => {
      active = false;
    };
  }, [activeProfile, offset]);

  return (
    <main className="page-container">
      <div className="module-topbar">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
          <ArrowLeft size={15} /> Back
        </button>
      </div>

      <header className="module-header-card">
        <span className="eyebrow-pill">
          <BarChart3 size={14} /> Household Learning Overview
        </span>
        <h1>Family Progress Dashboard</h1>
        <p className="muted">
          Track mastery badges, quiz activity, and concepts worth reviewing across every learner
          profile on your home lab.
        </p>
      </header>

      {error && <p className="error-banner">{error}</p>}

      {loading ? (
        <div className="loading-screen">Loading family progress...</div>
      ) : summaries.length === 0 ? (
        <section className="family-empty-card">
          <p className="muted">
            No family profiles yet. Create a profile to start tracking mastery progress.
          </p>
        </section>
      ) : (
        <section className="family-grid" aria-label="Family learner progress cards">
          {summaries.map((s) => {
            const pct = s.totalVisibleModules
              ? Math.round((s.masteredCount / s.totalVisibleModules) * 100)
              : 0;
            const isActive = activeProfile?.id === s.profileId;
            return (
              <article key={s.profileId} className={`family-card ${isActive ? 'active' : ''}`}>
                <div className="family-card-head">
                  <span className="mini-avatar large" style={{ backgroundColor: s.color }}>
                    {getAvatarEmoji(s.avatar)}
                  </span>
                  <div>
                    <h2>
                      {s.name} {s.hasPin && <Lock size={14} aria-label="PIN protected" />}
                    </h2>
                    <span className="muted">
                      {s.readingLevel.toUpperCase()} depth • {s.totalAttempts} quiz attempt(s)
                    </span>
                  </div>
                </div>

                <div className="family-progress-row">
                  <span>
                    <strong>{s.masteredCount}</strong> / {s.totalVisibleModules} mastered ({pct}%)
                  </span>
                  {s.lastActivityAt && (
                    <span className="muted">
                      Last quiz: {new Date(s.lastActivityAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <progress max={Math.max(1, s.totalVisibleModules)} value={s.masteredCount}>
                  {pct}%
                </progress>

                {s.strugglingSections.length > 0 && (
                  <div className="family-struggle-list">
                    <span className="control-label">Most Missed Concepts</span>
                    {s.strugglingSections.map((item) => (
                      <div
                        key={`${item.moduleId}:${item.sectionId}`}
                        className="family-struggle-row"
                      >
                        <span>
                          {item.sectionTitle} <small className="muted">({item.missCount}×)</small>
                        </span>
                        {isActive && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => onJumpToSection(item.moduleId, item.sectionId)}
                          >
                            Review
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {activeProfile && attemptsPage && attemptsPage.total > 0 && (
        <section className="family-history-card" aria-label="Recent quiz attempt history">
          <div className="family-history-head">
            <h2>
              {activeProfile.name}&apos;s Quiz Attempt History ({attemptsPage.total})
            </h2>
            <div className="btn-group">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={offset === 0}
                onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
              >
                <ChevronLeft size={14} /> Newer
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={offset + PAGE_SIZE >= attemptsPage.total}
                onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
              >
                Older <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <ul className="family-attempts-list">
            {attemptsPage.attempts.map((a) => (
              <li key={a.id} className="family-attempt-row">
                <div>
                  <strong>{MODULE_MAP[a.moduleId]?.title ?? a.moduleId}</strong>
                  <span className="muted"> — {new Date(a.createdAt).toLocaleString()}</span>
                </div>
                <span className={`status-pill ${a.passed ? 'mastered' : 'review'}`}>
                  {a.score}/{a.total} {a.passed ? 'Passed' : 'Review'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
