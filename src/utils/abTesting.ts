export type AbExperimentId = 'hero_headline' | 'membership_layout';
export type AbVariant = 'A' | 'B';

export const AB_SAMPLE_SIZE_PER_VARIANT = 200;
const AB_STORAGE_KEY = 'dwc_ab_assignments_v1';

export interface AbExperimentMeta {
  id: AbExperimentId;
  name: string;
  sampleSizeTargetPerVariant: number;
  variants: Record<AbVariant, { label: string; description: string }>;
}

export const AB_EXPERIMENTS: Record<AbExperimentId, AbExperimentMeta> = {
  hero_headline: {
    id: 'hero_headline',
    name: 'Homepage Hero Headline',
    sampleSizeTargetPerVariant: AB_SAMPLE_SIZE_PER_VARIANT,
    variants: {
      A: {
        label: 'Control (Outcome Timeline)',
        description: 'Build and deploy AI-powered skills that pay — in weeks, not years.',
      },
      B: {
        label: 'Challenger (Action & First Asset)',
        description:
          'Master AI, Vibe Coding, and WhatsApp Commerce — ship your first income-ready asset this month.',
      },
    },
  },
  membership_layout: {
    id: 'membership_layout',
    name: 'Membership Pricing Layout',
    sampleSizeTargetPerVariant: AB_SAMPLE_SIZE_PER_VARIANT,
    variants: {
      A: {
        label: 'Control (Comparison Table)',
        description: 'Side-by-side Free vs Paid Member feature comparison table.',
      },
      B: {
        label: 'Challenger (Two-Card Pricing)',
        description: 'Two-column Free vs Paid Member pricing cards with visual checkmarks.',
      },
    },
  },
};

export function getAllAbAssignments(): Record<AbExperimentId, AbVariant> {
  if (typeof window === 'undefined') {
    return { hero_headline: 'A', membership_layout: 'A' };
  }
  try {
    const raw = window.localStorage.getItem(AB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Record<AbExperimentId, AbVariant>>;
      if (
        (parsed.hero_headline === 'A' || parsed.hero_headline === 'B') &&
        (parsed.membership_layout === 'A' || parsed.membership_layout === 'B')
      ) {
        return {
          hero_headline: parsed.hero_headline,
          membership_layout: parsed.membership_layout,
        };
      }
    }
    const created: Record<AbExperimentId, AbVariant> = {
      hero_headline: Math.random() < 0.5 ? 'A' : 'B',
      membership_layout: Math.random() < 0.5 ? 'A' : 'B',
    };
    window.localStorage.setItem(AB_STORAGE_KEY, JSON.stringify(created));
    return created;
  } catch {
    return { hero_headline: 'A', membership_layout: 'A' };
  }
}

export function getAbVariant(experimentId: AbExperimentId): AbVariant {
  return getAllAbAssignments()[experimentId];
}
