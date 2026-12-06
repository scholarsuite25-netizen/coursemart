import { useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { HERO_BANNER_IMAGE } from '../../data/seedData';
import { formatNaira } from '../../utils/currency';

export function HeroBanner() {
  const { appearance, products, navigate } = useStore();
  const [slideIndex, setSlideIndex] = useState(0);

  const featuredProducts = products.filter((p) => p.status === 'published' && p.featured).slice(0, 3);
  const activeSlideProduct = featuredProducts[slideIndex] ?? featuredProducts[0];

  const scrollToCatalog = () => {
    document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      style={{
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border-subtle)',
      }}
      className="border-b"
    >
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8 lg:py-12">
        <div
          style={{
            backgroundColor: 'var(--color-surface-elevated)',
            borderColor: 'var(--color-accent)',
            boxShadow: 'var(--shadow-card)',
            borderRadius: 'var(--radius-lg)',
          }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border overflow-hidden"
        >
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-between">
            <div>
              <p
                style={{ color: 'var(--color-text-primary)' }}
                className="dwc-caption font-bold uppercase tracking-wider mb-3 flex items-center gap-2"
              >
                <span
                  style={{ backgroundColor: 'var(--color-accent)' }}
                  className="inline-block w-2 h-2 rounded-full"
                />
                <span>Courses · Digital Products · Licensed Software · Blogs</span>
              </p>
              <h1 className="dwc-h1 tracking-tight text-balance">
                {appearance.heroTitle}
              </h1>
              <p className="dwc-body mt-4 max-w-xl">
                {appearance.heroSubtitle}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="dwc-btn-primary px-6 py-3 text-sm whitespace-nowrap shrink-0"
              >
                <span>{appearance.heroCtaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {activeSlideProduct && (
                <button
                  type="button"
                  onClick={() => navigate(`/product/${activeSlideProduct.slug}`)}
                  className="dwc-btn-secondary px-5 py-3 text-sm whitespace-nowrap shrink-0"
                >
                  <span>Inspect Featured Release</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Media Showcase Carousel */}
          <div
            style={{ backgroundColor: 'var(--color-brand-navy)' }}
            className="lg:col-span-6 relative min-h-[280px] lg:min-h-[380px]"
          >
            <img
              src={slideIndex === 0 ? HERO_BANNER_IMAGE : activeSlideProduct?.thumbnail || HERO_BANNER_IMAGE}
              alt={activeSlideProduct?.title || 'Digital Wealth Creators featured workspace'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />

            {activeSlideProduct && (
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-white">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-200 mb-1">
                    Featured Release · {activeSlideProduct.formatLabel}
                  </p>
                  <p className="font-display text-lg font-bold text-white truncate">
                    {activeSlideProduct.title}
                  </p>
                  <p className="text-sm text-slate-200 tabular-nums mt-0.5">
                    {formatNaira(activeSlideProduct.price)}{' '}
                    <span className="line-through text-slate-400 text-xs ml-1">
                      {formatNaira(activeSlideProduct.originalPrice)}
                    </span>
                  </p>
                </div>

                {featuredProducts.length > 1 && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIndex((prev) =>
                          prev === 0 ? featuredProducts.length - 1 : prev - 1
                        )
                      }
                      aria-label="Previous featured product"
                      className="w-8 h-8 rounded-md bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIndex((prev) => (prev + 1) % featuredProducts.length)
                      }
                      aria-label="Next featured product"
                      className="w-8 h-8 rounded-md bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer"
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
