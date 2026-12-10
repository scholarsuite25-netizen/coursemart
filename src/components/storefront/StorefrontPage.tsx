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

const HOMEPAGE_FAQS = [
  {
    question: 'What is AI training?',
    answer:
      'AI training teaches students, professionals, and business teams how to use Artificial Intelligence tools in plain English to write faster, automate repetitive tasks, build digital products, and improve workplace productivity without needing prior coding experience.',
  },
  {
    question: 'How much is AI training in Nigeria?',
    answer:
      'At Digital Wealth Creators (DWC), you can start with our Free Masterclass, enroll in AI for Beginners for ₦10,000 (₦8,000 for masterclass attendees), AI for Executives for ₦25,000, or book corporate team cohorts starting at ₦250,000 for 10 staff.',
  },
  {
    question: 'Where can I learn AI training in Nigeria and online?',
    answer:
      'Digital Wealth Creators (DWC) offers self-paced online courses, live masterclasses, and on-site corporate workshops across Nigeria and worldwide at digitalwealthcreators.org.ng.',
  },
  {
    question: 'Do I need coding or technical experience before joining?',
    answer:
      'No. Our beginner and business tracks are built for non-technical learners—educators, SMEs, office staff, and entrepreneurs—using step-by-step Nigerian-context examples.',
  },
  {
    question: 'Can DWC train my company or school staff?',
    answer:
      'Yes. We deliver tailored 10-staff, 20-staff, and 50-staff corporate AI and NDPA 2023 compliance training both on-site across Nigeria and live online. Visit /corporate-training to download our proposal PDF or request a quote.',
  },
] as const;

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

    const faqSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: HOMEPAGE_FAQS.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    };

    return [
      buildOrganizationSchema(DEFAULT_SITE_URL),
      buildPromoterPersonSchema(DEFAULT_SITE_URL),
      buildWebSiteSchema(DEFAULT_SITE_URL),
      faqSchema,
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
      <section aria-labelledby="homepage-faq-heading" className="py-12 border-t border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 lg:px-8 space-y-6">
          <div>
            <span className="dwc-caption font-bold uppercase tracking-wider text-[#5624d0]">
              Frequently Asked Questions
            </span>
            <h2 id="homepage-faq-heading" className="dwc-h2 mt-1">
              Common Questions About AI Training in Nigeria
            </h2>
          </div>
          <div className="space-y-3">
            {HOMEPAGE_FAQS.map((faq) => (
              <details
                key={faq.question}
                className="group bg-slate-50 border border-slate-200 rounded-xl p-4 open:bg-white open:border-[#d4af37]"
              >
                <summary className="font-display text-sm sm:text-base font-bold text-[#0a192f] cursor-pointer list-none flex items-center justify-between gap-4">
                  <span>{faq.question}</span>
                  <span className="text-xs font-bold text-[#5624d0] group-open:rotate-45 transition-transform">
                    +
                  </span>
                </summary>
                <p className="text-sm text-slate-700 leading-relaxed mt-3 pt-3 border-t border-slate-200">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
