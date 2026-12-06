import { useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Globe, Star, Users } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { trackFunnelEvent } from '../../utils/funnelAnalytics';
import { AB_EXPERIMENTS, getAbVariant } from '../../utils/abTesting';
import { getHeroProofStats, HERO_MEDIA_ASSETS } from '../../data/catalogAuthority';
import { formatNaira } from '../../utils/currency';

export function HeroBanner() {
  const { appearance, products, users, orders, reviews, navigate } = useStore();
  const [slideIndex, setSlideIndex] = useState(0);

  const featuredProducts = products
    .filter((p) => p.status === 'published' && p.featured)
    .slice(0, 3);
  const activeSlideProduct = featuredProducts[slideIndex] ?? featuredProducts[0];

  const proofStats = useMemo(
    () => getHeroProofStats(users, orders, reviews),
    [users, orders, reviews]
  );

  const heroVariant = useMemo(() => getAbVariant('hero_headline'), []);
  const isLegacyHeroTitle =
    !appearance.heroTitle ||
    appearance.heroTitle.startsWith('Digital Wealth Creators — High-income skills');
  const displayHeroTitle = isLegacyHeroTitle
    ? AB_EXPERIMENTS.hero_headline.variants[heroVariant].description
    : appearance.heroTitle;

  const isLegacySubtitle =
    !appearance.heroSubtitle ||
    appearance.heroSubtitle.includes('Leadership, Mentorship, and Apps Deployment');
  const displayHeroSubtitle = isLegacySubtitle
    ? 'Practical, self-paced courses and toolkits built to take complete beginners from first prompt to a live web application.'
    : appearance.heroSubtitle;

  return (
    <section
      style={{
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border-subtle)',
      }}
      className="border-b"
    >
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-6 sm:py-8 lg:py-12">
        <div
          style={{
            backgroundColor: 'var(--color-surface-elevated)',
            borderColor: 'var(--color-accent)',
            boxShadow: 'var(--shadow-card)',
            borderRadius: 'var(--radius-lg)',
          }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch border overflow-hidden"
        >
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 p-6 sm:p-8 lg:p-12 flex flex-col justify-between gap-6">
            <div>
              <p
                style={{ color: 'var(--color-text-primary)' }}
                className="dwc-caption font-bold uppercase tracking-wider mb-3 flex items-center gap-2"
              >
                <span
                  style={{ backgroundColor: 'var(--color-accent)' }}
                  className="inline-block w-2 h-2 rounded-full shrink-0"
                />
                <span>For Beginners &amp; Builders</span>
              </p>
              <h1 className="dwc-h1 tracking-tight text-balance">{displayHeroTitle}</h1>
              <p className="dwc-body mt-4 max-w-xl">{displayHeroSubtitle}</p>
            </div>

            <div className="space-y-6">
              {/* Primary & Secondary CTAs */}
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    trackFunnelEvent('hero_cta_click', { cta: 'explore_catalog' });
                    navigate('/catalog');
                  }}
                  className="dwc-btn-primary px-6 py-3 text-sm whitespace-nowrap shrink-0"
                >
                  <span>{appearance.heroCtaLabel || 'Explore Catalog'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    trackFunnelEvent('hero_cta_click', { cta: 'see_all_paths' });
                    navigate('/paths');
                  }}
                  className="dwc-btn-secondary px-5 py-3 text-sm whitespace-nowrap shrink-0"
                >
                  <span>See all paths</span>
                </button>
              </div>

              {/* Proof Strip Pulled from Live Stats Data Source */}
              <div
                style={{ borderColor: 'var(--color-border-subtle)' }}
                className="pt-4 border-t grid grid-cols-3 gap-4"
                aria-label="Platform proof statistics"
              >
                <div className="min-w-0">
                  <p className="dwc-caption flex items-center gap-1.5 font-semibold">
                    <Users className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--color-accent)' }} />
                    <span className="truncate">Learners</span>
                  </p>
                  <p
                    style={{ color: 'var(--color-text-primary)' }}
                    className="font-display text-base sm:text-lg font-extrabold tabular-nums mt-0.5"
                  >
                    {proofStats.learnerCount.toLocaleString()}
                  </p>
                </div>

                <div className="min-w-0">
                  <p className="dwc-caption flex items-center gap-1.5 font-semibold">
                    <Globe className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--color-accent)' }} />
                    <span className="truncate">Countries</span>
                  </p>
                  <p
                    style={{ color: 'var(--color-text-primary)' }}
                    className="font-display text-base sm:text-lg font-extrabold tabular-nums mt-0.5"
                  >
                    {proofStats.countriesServed}+
                  </p>
                </div>

                <div className="min-w-0">
                  <p className="dwc-caption flex items-center gap-1.5 font-semibold">
                    <Star className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--color-accent)' }} />
                    <span className="truncate">Avg Rating</span>
                  </p>
                  <p
                    style={{ color: 'var(--color-text-primary)' }}
                    className="font-display text-base sm:text-lg font-extrabold tabular-nums mt-0.5"
                  >
                    {proofStats.averageRating !== null
                      ? `${proofStats.averageRating}/5`
                      : 'Verified'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Media Showcase Carousel (AVIF/WebP <200KB + Lazy Loading) */}
          <div
            style={{ backgroundColor: 'var(--color-brand-navy)' }}
            className="lg:col-span-6 relative min-h-[260px] sm:min-h-[320px] lg:min-h-[380px]"
          >
            {slideIndex === 0 ? (
              <picture className="w-full h-full block">
                <source srcSet={HERO_MEDIA_ASSETS.avif} type="image/avif" />
                <source srcSet={HERO_MEDIA_ASSETS.webp} type="image/webp" />
                <img
                  src={HERO_MEDIA_ASSETS.jpg}
                  alt={activeSlideProduct?.title || 'Digital Wealth Creators learning workspace'}
                  width={1200}
                  height={750}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </picture>
            ) : (
              <img
                src={activeSlideProduct?.thumbnail || HERO_MEDIA_ASSETS.jpg}
                alt={activeSlideProduct?.title || 'Digital Wealth Creators featured release'}
                width={800}
                height={450}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />

            {activeSlideProduct && (
              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 flex items-end justify-between gap-4 text-white">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-200 mb-1 truncate">
                    Featured Release · {activeSlideProduct.formatLabel}
                  </p>
                  <p className="font-display text-base sm:text-lg font-bold text-white truncate">
                    {activeSlideProduct.title}
                  </p>
                  <p className="text-sm text-slate-200 tabular-nums mt-0.5">
                    {formatNaira(activeSlideProduct.price)}{' '}
                    {Boolean(
                      appearance.announcementEnabled &&
                        appearance.announcementCoupon &&
                        appearance.announcementEndsAt &&
                        new Date(appearance.announcementEndsAt).getTime() > Date.now()
                    ) &&
                      activeSlideProduct.originalPrice > activeSlideProduct.price && (
                        <span className="line-through text-slate-300 text-xs ml-1">
                          {formatNaira(activeSlideProduct.originalPrice)}
                        </span>
                      )}
                  </p>
                </div>

                {featuredProducts.length > 1 && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIndex((prev) =>
                          prev === 0 ? featuredProducts.length - 1 : prev - 1
                        )
                      }
                      aria-label="Previous featured product"
                      className="w-8 h-8 rounded-md bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIndex((prev) => (prev + 1) % featuredProducts.length)
                      }
                      aria-label="Next featured product"
                      className="w-8 h-8 rounded-md bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
