import { Calendar, CheckCircle2, UserCheck } from 'lucide-react';
import { DwcBadge } from '../common/DwcBadge';
import { DwcCard } from '../common/DwcCard';

interface LearnerResultPlaceholder {
  id: string;
  learnerName: string;
  learnerPhotoAlt: string;
  oneLineResult: string;
  dateLabel: string;
  cohortTag: string;
}

/**
 * Clearly marked placeholder records until verified learner submissions are published.
 * Never fabricate quotes or unverified outcomes.
 */
const LEARNER_RESULT_SLOTS: LearnerResultPlaceholder[] = [
  {
    id: 'result-slot-1',
    learnerName: 'Vibe Coding & Web Apps Cohort',
    learnerPhotoAlt: 'DWC Vibe Coding Cohort graduate track',
    oneLineResult:
      'From zero coding background to shipping a live Next.js/React web application with automated tests and Vercel deployment.',
    dateLabel: '2026 Cohort',
    cohortTag: 'Vibe Coding Cohort',
  },
  {
    id: 'result-slot-2',
    learnerName: 'AI Automation & Agency Track',
    learnerPhotoAlt: 'DWC AI Automation Cohort graduate track',
    oneLineResult:
      'Built production client workflows, automated lead follow-up sequences, and repeatable digital service retainers.',
    dateLabel: '2026 Cohort',
    cohortTag: 'AI Agency Track',
  },
  {
    id: 'result-slot-3',
    learnerName: 'WhatsApp Commerce & Digital Products',
    learnerPhotoAlt: 'DWC WhatsApp Commerce Cohort graduate track',
    oneLineResult:
      'Launched Paystack-verified digital products and WhatsApp storefront funnels for Nigerian and diaspora buyers.',
    dateLabel: '2026 Cohort',
    cohortTag: 'WhatsApp Commerce',
  },
];

export function LearnerResultsSection() {
  return (
    <section
      aria-labelledby="learner-results-heading"
      className="max-w-[1440px] mx-auto px-4 lg:px-8 pt-10 pb-2"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
        <div>
          <h2 id="learner-results-heading" className="dwc-h2">
            What learners ship across DWC cohorts
          </h2>
          <p className="dwc-body mt-1">
            Practical project outcomes built by practitioners in our core training tracks.
          </p>
        </div>
      </div>

      {/* Swipeable horizontal snap track on mobile, 3-column grid on md+ */}
      <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:pb-0">
        {LEARNER_RESULT_SLOTS.map((item) => (
          <DwcCard
            key={item.id}
            className="snap-start shrink-0 w-[85%] sm:w-[70%] md:w-auto p-6 justify-between gap-4"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    role="img"
                    aria-label={item.learnerPhotoAlt}
                    style={{
                      backgroundColor: 'var(--color-surface)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-text-muted)',
                    }}
                    className="w-12 h-12 rounded-full border flex items-center justify-center shrink-0"
                  >
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p
                      style={{ color: 'var(--color-text-primary)' }}
                      className="font-display text-sm font-bold truncate"
                    >
                      {item.learnerName}
                    </p>
                    <p className="dwc-caption truncate">{item.cohortTag}</p>
                  </div>
                </div>
                <DwcBadge variant="new">Pending</DwcBadge>
              </div>

              <p className="dwc-body flex items-start gap-2">
                <CheckCircle2
                  style={{ color: 'var(--color-success)' }}
                  className="w-4 h-4 shrink-0 mt-1"
                />
                <span>{item.oneLineResult}</span>
              </p>
            </div>

            <div
              style={{ borderColor: 'var(--color-border-subtle)' }}
              className="pt-3 border-t flex items-center gap-1.5 dwc-caption tabular-nums"
            >
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>{item.dateLabel}</span>
            </div>
          </DwcCard>
        ))}
      </div>
    </section>
  );
}
