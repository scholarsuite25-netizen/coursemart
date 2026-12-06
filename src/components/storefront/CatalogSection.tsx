import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { dedupeProductsById, getCatalogCounts } from '../../data/catalogAuthority';
import { ProductCard } from './ProductCard';

interface CatalogSectionProps {
  excludeProductIds?: string[];
}

export function CatalogSection({ excludeProductIds = [] }: CatalogSectionProps) {
  const { products, navigate } = useStore();

  const catalogCounts = useMemo(() => getCatalogCounts(products), [products]);

  const bestsellers = useMemo(() => {
    const excluded = new Set(excludeProductIds);
    const uniquePublished = dedupeProductsById(
      products.filter((p) => p.status === 'published')
    ).filter((p) => !excluded.has(p.id));

    return [...uniquePublished]
      .sort((a, b) => {
        if (Boolean(b.featured) !== Boolean(a.featured)) {
          return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
        }
        return (b.studentsCount ?? 0) - (a.studentsCount ?? 0);
      })
      .slice(0, 8);
  }, [products, excludeProductIds]);

  return (
    <section
      id="catalog-section"
      aria-labelledby="bestsellers-heading"
      className="max-w-[1440px] mx-auto px-4 lg:px-8 py-12"
    >
      <div
        style={{ borderColor: 'var(--color-border-subtle)' }}
        className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b mb-6"
      >
        <div>
          <h2 id="bestsellers-heading" className="dwc-h2">
            Bestsellers
          </h2>
          <p className="dwc-body mt-1">
            Top courses, handbooks, templates, and toolkits from our {catalogCounts.totalPublished}-item catalog ({catalogCounts.coursesCount} courses · {catalogCounts.digitalProductsCount} digital products · {catalogCounts.softwareCount} software).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {bestsellers.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      <div className="mt-8 flex justify-center">
        <button
          type="button"
          onClick={() => navigate('/catalog')}
          className="dwc-btn-primary px-6 py-3 text-sm"
        >
          <span>View full catalog</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
