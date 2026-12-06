import { useMemo } from 'react';
import { ArrowRight, BookOpen, Clock, Layers } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { trackFunnelEvent } from '../../utils/funnelAnalytics';
import type { Product } from '../../types/marketplace';
import { DwcBadge, type DwcBadgeVariant } from '../common/DwcBadge';
import { DwcCard } from '../common/DwcCard';
import { ProductThumbnail } from '../common/ProductThumbnail';
import { ProductCard } from './ProductCard';

interface LearningPathConfig {
  id: string;
  name: string;
  outcome: string;
  filterCategory: string;
  badge?: { variant: DwcBadgeVariant; label: string };
}

const LEARNING_PATH_CONFIGS: LearningPathConfig[] = [
  {
    id: 'path-vibe-coding',
    name: 'Vibe Coding & AI App Builder',
    outcome: 'Go from your first AI prompt to a live, payment-verified web app in any niche.',
    filterCategory: 'Vibe Coding',
    badge: { variant: 'featured', label: 'Featured' },
  },
  {
    id: 'path-ai-agency',
    name: 'AI Automation Agency',
    outcome: 'Launch a high-ticket AI automation agency with pitch decks, pricing, and workflows.',
    filterCategory: 'AI & Automation',
    badge: { variant: 'new', label: 'New' },
  },
  {
    id: 'path-whatsapp-commerce',
    name: 'WhatsApp Commerce & Funnels',
    outcome: 'Turn daily WhatsApp status views and broadcasts into automated ₦1M+ sales funnels.',
    filterCategory: 'WhatsApp & E-Commerce',
  },
  {
    id: 'path-copywriting',
    name: 'Direct-Response Copywriting',
    outcome: 'Write persuasive landing pages, email sequences, and ads for global clients.',
    filterCategory: 'Copywriting & Freelance',
  },
  {
    id: 'path-wealth-creation',
    name: 'Wealth Creation & Client Growth',
    outcome: 'Convert inbound enquiries into paying clients and build USD-hedged digital income.',
    filterCategory: 'Wealth Creation',
  },
];

function summarizePathProducts(matched: Product[]) {
  const courses = matched.filter((p) => p.type === 'course');
  const totalHours = matched.reduce((sum, p) => sum + (p.courseData?.totalHours ?? 0), 0);
  const roundedHours = Math.round(totalHours * 10) / 10;
  const uniqueLevels = Array.from(new Set(matched.map((p) => p.level).filter(Boolean)));
  const levelLabel =
    uniqueLevels.length === 1
      ? uniqueLevels[0]
      : uniqueLevels.includes('Beginner')
        ? 'Beginner+'
        : 'All Levels';

  return {
    courseCount: courses.length,
    itemCount: matched.length,
    totalHours: roundedHours,
    levelLabel,
  };
}

export function LearningPathsSection() {
  const { products, setFilters, navigate } = useStore();

  const paths = useMemo(() => {
    const published = products.filter((p) => p.status === 'published');
    return LEARNING_PATH_CONFIGS.map((cfg) => {
      const matched = published.filter((p) => p.category === cfg.filterCategory);
      const coverProduct = matched.find((p) => p.type === 'course') ?? matched[0];
      return {
        ...cfg,
        matched,
        coverProduct,
        stats: summarizePathProducts(matched),
      };
    }).filter((p) => p.matched.length > 0 && p.coverProduct);
  }, [products]);

  const bundles = useMemo(
    () =>
      products.filter(
        (p) => p.status === 'published' && Array.isArray(p.bundleItems) && p.bundleItems.length >= 2
      ),
    [products]
  );

  if (paths.length === 0) return null;

  const handleViewPath = (filterCategory: string) => {
    trackFunnelEvent('learning_path_click', { category: filterCategory });
    setFilters((prev) => ({
      ...prev,
      type: 'all',
      category: filterCategory,
      search: '',
    }));
    navigate('/catalog');
  };

  return (
    <section
      aria-labelledby="learning-paths-heading"
      className="max-w-[1440px] mx-auto px-4 lg:px-8 pt-10 pb-2"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
        <div>
          <h2 id="learning-paths-heading" className="dwc-h2">
            Learning Paths
          </h2>
          <p className="dwc-body mt-1">
            Follow a curated outcome-based track built from our existing courses and toolkits.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        {paths.map((path) => {
          const cover = path.coverProduct!;
          return (
            <DwcCard key={path.id}>
              {/* Consistent 16:9 Cover Crop */}
              <button
                type="button"
                onClick={() => handleViewPath(path.filterCategory)}
                style={{ backgroundColor: 'var(--color-surface)' }}
                className="relative aspect-video w-full overflow-hidden rounded-t-[var(--radius-md)] text-left cursor-pointer"
              >
                <ProductThumbnail
                  src={cover.thumbnail}
                  alt={`${path.name} learning path cover`}
                  type={cover.type}
                  className="w-full h-full transition-transform duration-300 group-hover:scale-[1.02]"
                />
                {path.badge && (
                  <DwcBadge variant={path.badge.variant} className="absolute top-2 left-2 z-10">
                    {path.badge.label}
                  </DwcBadge>
                )}
              </button>

              {/* Card Content (8px grid spacing) */}
              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="dwc-h4 leading-snug">{path.name}</h3>
                  <p className="dwc-caption mt-1.5 line-clamp-2">{path.outcome}</p>
                </div>

                <div className="space-y-3">
                  {/* Metadata Row Pulled from Live Product Data */}
                  <div
                    style={{ borderColor: 'var(--color-border-subtle)' }}
                    className="pt-3 border-t flex flex-wrap items-center gap-x-3 gap-y-1 dwc-caption tabular-nums"
                  >
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {path.stats.courseCount > 0
                          ? `${path.stats.courseCount} ${path.stats.courseCount === 1 ? 'course' : 'courses'}`
                          : `${path.stats.itemCount} items`}
                      </span>
                    </span>
                    {path.stats.totalHours > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>{path.stats.totalHours}h</span>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 shrink-0" />
                      <span>{path.stats.levelLabel}</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleViewPath(path.filterCategory)}
                    className="dwc-btn-secondary w-full py-2 px-3 text-xs font-bold justify-between"
                  >
                    <span>View path</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </DwcCard>
          );
        })}
      </div>

      {bundles.length > 0 && (
        <div className="mt-10 space-y-4">
          <div>
            <h3 className="dwc-h3">Curated Course &amp; Toolkit Bundles</h3>
            <p className="dwc-body mt-1">
              Save with multi-item bundles configured for complete skill tracks.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {bundles.map((bundle) => (
              <ProductCard key={bundle.id} product={bundle} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
