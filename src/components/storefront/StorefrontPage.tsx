import { Award, BookOpen, KeyRound, PlayCircle, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { trackFunnelEvent } from '../../utils/funnelAnalytics';
import { useStore } from '../../context/StoreContext';
import {
  dedupeProductsById,
  getAuthoritativeProductRating,
} from '../../data/catalogAuthority';
import { DEFAULT_SITE_URL } from '../../utils/seoHead';
import {
  buildCourseSchema,
  buildOrganizationSchema,
  buildProductSchema,
  buildPromoterPersonSchema,
  buildWebSiteSchema,
} from '../../utils/seoSchema';
import { SeoHead } from '../common/SeoHead';
import { CatalogSection } from './CatalogSection';
import { HeroBanner } from './HeroBanner';
import { InstructorsSection } from './InstructorsSection';
import { LearnerResultsSection } from './LearnerResultsSection';
import { LearningPathsSection } from './LearningPathsSection';
import { MembershipComparisonSection } from './MembershipComparisonSection';
import { ProductCard } from './ProductCard';

export function StorefrontPage() {
  const { appearance, products, reviews, navigate } = useStore();

  useEffect(() => {
    trackFunnelEvent('homepage_view');
  }, []);

  const publishedProducts = dedupeProductsById(
    products.filter((p) => p.status === 'published')
  );
  const featuredProducts = publishedProducts.filter((p) => p.featured).slice(0, 3);
  const featuredProductIds = featuredProducts.map((p) => p.id);

  const homepageJsonLd = useMemo(() => {
    const featuredIds = new Set(featuredProductIds);
    const bestsellers = publishedProducts
      .filter((p) => !featuredIds.has(p.id))
      .sort((a, b) => (b.studentsCount || 0) - (a.studentsCount || 0))
      .slice(0, 8);
    const homepageCards = [...featuredProducts, ...bestsellers];

    const itemSchemas = homepageCards.map((product) => {
      const rating = getAuthoritativeProductRating(product.id, reviews);
      const safeRating =
        rating.averageRating > 0 && rating.reviewCount > 0 ? rating : undefined;
      return product.type === 'course'
        ? buildCourseSchema(product, DEFAULT_SITE_URL, safeRating)
        : buildProductSchema(product, DEFAULT_SITE_URL, safeRating);
    });

    return [
      buildOrganizationSchema(DEFAULT_SITE_URL),
      buildPromoterPersonSchema(DEFAULT_SITE_URL),
      buildWebSiteSchema(DEFAULT_SITE_URL),
      ...itemSchemas,
    ];
  }, [featuredProductIds, featuredProducts, publishedProducts, reviews]);

  const renderSection = (key: 'featured' | 'catalog' | 'trust') => {
    if (key === 'featured' && appearance.showFeaturedSection && featuredProducts.length > 0) {
      return (
        <section
          key="featured"
          className="max-w-[1440px] mx-auto px-4 lg:px-8 pt-12 pb-4"
        >
          <div className="flex items-baseline justify-between gap-4 mb-6">
            <div>
              <h2 className="dwc-h2">Featured Releases</h2>
              <p className="dwc-body mt-1">
                Featured courses, handbooks, templates, and commercial starter kits.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      );
    }

    if (key === 'catalog' && appearance.showCatalogSection) {
      return <CatalogSection key="catalog" excludeProductIds={featuredProductIds} />;
    }

    if (key === 'trust') {
      return null;
    }

    return null;
  };

  const renderHowItWorksAndGuarantee = () => {
    if (!appearance.showTrustStrip) return null;
    return (
      <section
        aria-labelledby="how-it-works-heading"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: 'var(--color-border-subtle)',
        }}
        className="border-y mt-8"
      >
        <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 id="how-it-works-heading" className="dwc-h2">
                How it works &amp; guarantee
              </h2>
              <p className="dwc-body mt-1">
                From instant enrolment and lab downloads to verified DWC completion certificates.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/refund-policy')}
                style={{
                  backgroundColor: 'var(--color-success-bg)',
                  color: 'var(--color-success)',
                  borderColor: 'var(--color-success)',
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border text-xs font-bold cursor-pointer hover:opacity-90 transition-opacity"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>14-day money-back &amp; fulfilment guarantee →</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/verify-certificate')}
                className="dwc-btn-secondary px-4 py-2 text-xs font-bold whitespace-nowrap"
              >
                <Award className="w-4 h-4 shrink-0" style={{ color: 'var(--color-accent)' }} />
                <span>Verify Certificate</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <PlayCircle style={{ color: 'var(--color-accent)' }} className="w-6 h-6 shrink-0" />
                <span className="dwc-caption font-bold uppercase tracking-wider">Step 01</span>
              </div>
              <h3 className="dwc-h4">Structured Text &amp; Video LMS</h3>
              <p className="dwc-body mt-1">
                Track module completion, save timestamped lecture notes, and earn verified certificates.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-3">
                <BookOpen style={{ color: 'var(--color-accent)' }} className="w-6 h-6 shrink-0" />
                <span className="dwc-caption font-bold uppercase tracking-wider">Step 02</span>
              </div>
              <h3 className="dwc-h4">Digital Products Hub</h3>
              <p className="dwc-body mt-1">
                Instant downloads across DRM-free eBooks, production Templates, and Toolkits.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-3">
                <KeyRound style={{ color: 'var(--color-accent)' }} className="w-6 h-6 shrink-0" />
                <span className="dwc-caption font-bold uppercase tracking-wider">Step 03</span>
              </div>
              <h3 className="dwc-h4">Instant License Keys</h3>
              <p className="dwc-body mt-1">
                Software purchases generate cryptographic license keys with self-serve domain seat activation.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-3">
                <ShieldCheck style={{ color: 'var(--color-accent)' }} className="w-6 h-6 shrink-0" />
                <span className="dwc-caption font-bold uppercase tracking-wider">Step 04</span>
              </div>
              <h3 className="dwc-h4">Editorial Blogs &amp; Guides</h3>
              <p className="dwc-body mt-1">
                Explore deep insights on AI, Mentorship, Leadership, Vibe Coding, and Apps Deployment.
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  };

  return (
    <main>
      <SeoHead
        title={`${appearance.brandName} — Marketplace & Learning Platform`}
        description="Build and deploy AI-powered skills that pay — structured courses, digital toolkits, and licensed software in Nigerian Naira (NGN)."
        canonical={`${DEFAULT_SITE_URL}/`}
        jsonLd={homepageJsonLd}
      />
      <HeroBanner />
      <LearningPathsSection />
      {renderHowItWorksAndGuarantee()}
      <LearnerResultsSection />
      <InstructorsSection />
      {appearance.sectionOrder.map((sectionKey) => renderSection(sectionKey))}
      <MembershipComparisonSection />
    </main>
  );
}
