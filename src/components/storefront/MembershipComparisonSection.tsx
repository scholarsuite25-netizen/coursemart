import { useMemo } from 'react';
import { ArrowRight, Check, Crown, Minus } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { SEED_MEMBERSHIP_PLANS } from '../../data/seedData';
import { getAbVariant } from '../../utils/abTesting';
import { formatNaira } from '../../utils/currency';
import { DwcBadge } from '../common/DwcBadge';
import { DwcCard } from '../common/DwcCard';

interface ComparisonRow {
  feature: string;
  freeValue: string | null;
  paidValue: string;
}

export function MembershipComparisonSection() {
  const { navigate, activeMembershipPlan, membershipPlans } = useStore();
  const planSource = membershipPlans.length > 0 ? membershipPlans : SEED_MEMBERSHIP_PLANS;
  const paidPlan = planSource.find((p) => p.id === 'paid') ?? SEED_MEMBERSHIP_PLANS.find((p) => p.id === 'paid');
  const isPaidRecommended = Boolean(paidPlan?.featured ?? true);
  const recommendedBadgeLabel = paidPlan?.recommendedBadge || 'Most Popular';
  const annualPrice = paidPlan?.annualPrice ?? 20000;
  const discountPct = paidPlan?.storeDiscountPercent ?? 50;
  const isPaidMember = activeMembershipPlan?.id === 'paid';
  const layoutVariant = useMemo(() => getAbVariant('membership_layout'), []);

  const rows: ComparisonRow[] = [
    {
      feature: 'Catalog access',
      freeValue: 'Free courses & public digital guides',
      paidValue: 'All standard courses, eBooks, templates & toolkits',
    },
    {
      feature: 'Discount %',
      freeValue: '0% (standard pricing)',
      paidValue: `${discountPct}% automatic discount on all premium items`,
    },
    {
      feature: 'Certificate verification',
      freeValue: 'Public verification portal',
      paidValue: 'Verified DWC completion certificates included',
    },
    {
      feature: 'Community access',
      freeValue: 'Public discussion boards',
      paidValue: 'Full member forums, prompt vault & study groups',
    },
    {
      feature: 'Mastermind calls',
      freeValue: null,
      paidValue: 'Live monthly mastermind & Q&A sessions',
    },
    {
      feature: 'Price',
      freeValue: '₦0 / forever',
      paidValue: `${formatNaira(annualPrice)} / year`,
    },
  ];

  return (
    <section
      id="membership-comparison"
      aria-labelledby="membership-comparison-heading"
      className="max-w-[1440px] mx-auto px-4 lg:px-8 py-6"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-4">
        <div>
          <p className="dwc-caption uppercase tracking-wider font-bold mb-1">
            Simple Membership Tiers
          </p>
          <h2 id="membership-comparison-heading" className="dwc-h2">
            Free vs Paid Member
          </h2>
          <p className="dwc-body mt-1 max-w-2xl">
            Start free or unlock full standard catalog access, live mastermind sessions, and{' '}
            {discountPct}% off every premium release with one annual pass.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/membership')}
          className="dwc-btn-primary inline-flex items-center gap-2 shrink-0 self-start md:self-auto"
        >
          <Crown className="w-4 h-4 shrink-0" />
          <span>{isPaidMember ? 'Manage Membership' : 'Become a Paid Member'}</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </div>

      {layoutVariant === 'B' ? (
        <div
          data-ab-variant="B"
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          <DwcCard className="p-6 justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="dwc-h3">Free Member</h3>
                <span className="font-display text-2xl font-extrabold tabular-nums">
                  ₦0 <span className="text-xs font-medium text-slate-500">/ forever</span>
                </span>
              </div>
              <p className="dwc-body">
                Explore free introductory courses, public guides, and community discussions.
              </p>
              <ul className="space-y-1.5 text-sm leading-snug">
                {rows.map((row) => (
                  <li key={row.feature} className="flex items-start gap-2">
                    {row.freeValue ? (
                      <Check
                        className="w-4 h-4 mt-0.5 shrink-0"
                        style={{ color: 'var(--color-success)' }}
                      />
                    ) : (
                      <Minus
                        className="w-4 h-4 mt-0.5 shrink-0"
                        style={{ color: 'var(--color-text-muted)' }}
                      />
                    )}
                    <span>
                      <strong>{row.feature}:</strong> {row.freeValue ?? 'Not included'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => navigate('/catalog')}
              className="dwc-btn-secondary w-full"
            >
              Browse free catalog
            </button>
          </DwcCard>

          <DwcCard
            className={`p-6 justify-between gap-6 ${
              isPaidRecommended
                ? 'border-2 border-[#d4af37] shadow-lg ring-1 ring-[#d4af37]/40 md:-translate-y-1 transition-transform'
                : ''
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2">
                  <h3 className="dwc-h3">Paid Member</h3>
                  {isPaidRecommended && (
                    <DwcBadge variant="featured">{recommendedBadgeLabel}</DwcBadge>
                  )}
                </span>
                <span className="font-display text-2xl font-extrabold tabular-nums">
                  {formatNaira(annualPrice)}{' '}
                  <span className="text-xs font-medium text-slate-500">/ 1-yr membership</span>
                </span>
              </div>
              <p className="dwc-body">
                Full standard catalog access, live mastermind calls, and {discountPct}% off every
                premium release.
              </p>
              <ul className="space-y-1.5 text-sm leading-snug">
                {rows.map((row) => (
                  <li key={row.feature} className="flex items-start gap-2">
                    <Check
                      className="w-4 h-4 mt-0.5 shrink-0"
                      style={{ color: 'var(--color-success)' }}
                    />
                    <span>
                      <strong>{row.feature}:</strong> {row.paidValue}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => navigate('/membership')}
              className="dwc-btn-primary w-full"
            >
              {isPaidMember ? 'View Member Benefits' : `Unlock for ${formatNaira(annualPrice)}/yr`}
            </button>
          </DwcCard>
        </div>
      ) : (
        <div
          data-ab-variant="A"
          style={{
            backgroundColor: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
          }}
          className="border rounded-[var(--radius-md)] overflow-hidden shadow-sm"
        >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                style={{
                  backgroundColor: '#0a192f',
                  borderColor: 'var(--color-border)',
                }}
                className="border-b text-white"
              >
                <th scope="col" className="py-2.5 px-4 text-xs font-bold uppercase tracking-wider">
                  Benefit
                </th>
                <th scope="col" className="py-2.5 px-4 text-sm font-bold">
                  Free Member
                </th>
                <th scope="col" className="py-2.5 px-4 text-sm font-bold">
                  <span className="inline-flex items-center gap-2">
                    <span className="text-[#f5c451]">Paid Member (1-Year Membership)</span>
                    {isPaidRecommended && (
                      <DwcBadge variant="featured">{recommendedBadgeLabel}</DwcBadge>
                    )}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.feature}
                  style={{ borderColor: 'var(--color-border-subtle)' }}
                  className="border-b last:border-b-0"
                >
                  <th
                    scope="row"
                    style={{ color: 'var(--color-text-primary)' }}
                    className="py-2 px-4 text-sm font-semibold leading-tight whitespace-nowrap"
                  >
                    {row.feature}
                  </th>
                  <td
                    style={{ color: 'var(--color-text-secondary)' }}
                    className="py-2 px-4 text-sm leading-tight"
                  >
                    {row.freeValue === null ? (
                      <span
                        className="inline-flex items-center gap-1.5"
                        style={{ color: 'var(--color-text-muted)' }}
                      >
                        <Minus className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Not included</span>
                      </span>
                    ) : (
                      row.freeValue
                    )}
                  </td>
                  <td
                    style={{ color: 'var(--color-text-primary)' }}
                    className="py-2 px-4 text-sm font-semibold leading-tight"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Check
                        className="w-4 h-4 shrink-0"
                        style={{ color: 'var(--color-success)' }}
                        aria-hidden="true"
                      />
                      <span>{row.paidValue}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div
          style={{
            backgroundColor: 'var(--color-surface-elevated)',
            borderColor: 'var(--color-border-subtle)',
          }}
          className="px-4 py-2.5 border-t flex flex-col sm:flex-row items-center justify-between gap-2"
        >
          <p className="dwc-caption">
            Paid Membership pays for itself in 1–2 premium purchases and covers a full 12 months.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/catalog')}
              className="dwc-btn-secondary text-xs"
            >
              Browse free catalog
            </button>
            <button
              type="button"
              onClick={() => navigate('/membership')}
              className="dwc-btn-primary text-xs"
            >
              {isPaidMember ? 'View Member Benefits' : `Unlock for ${formatNaira(annualPrice)}/yr`}
            </button>
          </div>
        </div>
        </div>
      )}
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600">
        <span>Transparent terms before you subscribe or buy:</span>
        <button
          type="button"
          onClick={() => navigate('/privacy')}
          className="font-semibold text-[#0a192f] underline hover:text-[#5624d0] cursor-pointer"
        >
          Privacy Policy (NDPA 2023)
        </button>
        <button
          type="button"
          onClick={() => navigate('/refund-policy')}
          className="font-semibold text-[#0a192f] underline hover:text-[#5624d0] cursor-pointer"
        >
          Refund Policy
        </button>
      </div>
    </section>
  );
}
