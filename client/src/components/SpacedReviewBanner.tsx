import type { DueConceptReview } from '@learn-about-ai/shared';
import { BookOpen, CheckCircle2, Clock } from 'lucide-react';

interface SpacedReviewBannerProps {
  dueReviews: DueConceptReview[];
  onReviewSection: (moduleId: string, sectionId: string) => void;
  onMarkRefreshed: (moduleId: string, sectionId: string) => void;
}

export function SpacedReviewBanner({
  dueReviews,
  onReviewSection,
  onMarkRefreshed,
}: SpacedReviewBannerProps) {
  if (dueReviews.length === 0) return null;

  return (
    <section className="spaced-review-card" aria-label="Spaced repetition refresher queue">
      <div className="spaced-review-head">
        <Clock size={18} />
        <div>
          <h2>Ready for a quick refresher ({dueReviews.length})</h2>
          <p className="muted">
            Revisiting previously missed concepts a few days later locks them into long-term memory.
          </p>
        </div>
      </div>

      <div className="spaced-review-list">
        {dueReviews.map((item) => (
          <div key={`${item.moduleId}:${item.sectionId}`} className="spaced-review-item">
            <div>
              <strong>{item.sectionTitle}</strong>
              <span className="muted">
                {' '}
                — {item.moduleTitle} (interval: {item.intervalDays}d)
              </span>
            </div>
            <div className="btn-group">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onReviewSection(item.moduleId, item.sectionId)}
              >
                <BookOpen size={14} /> Review
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onMarkRefreshed(item.moduleId, item.sectionId)}
              >
                <CheckCircle2 size={14} /> Mark Refreshed
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
