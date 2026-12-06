import { Check, Heart, ShoppingCart } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { getAuthoritativeProductRating } from '../../data/catalogAuthority';
import type { Product } from '../../types/marketplace';
import { calculateBundleSavings, getDiscountPercent } from '../../utils/commerce';
import { formatDisplayCurrency, formatNaira } from '../../utils/currency';
import { formatProductTypeLabel } from '../../utils/theme';
import { DwcBadge } from '../common/DwcBadge';
import { DwcCard } from '../common/DwcCard';
import { ProductThumbnail } from '../common/ProductThumbnail';
import { RatingStars } from '../common/RatingStars';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const {
    appearance,
    products,
    navigate,
    addToCart,
    cart,
    wishlist,
    toggleWishlist,
    isOwnedByCurrentUser,
    activeMembershipPlan,
    reviews,
    displayCurrency,
    ngnPerUsd,
  } = useStore();
  const { averageRating, reviewCount } = getAuthoritativeProductRating(product.id, reviews);

  const isBundle = Boolean(product.bundleItems && product.bundleItems.length >= 2);
  const bundleInfo = isBundle ? calculateBundleSavings(product, products) : null;
  const pricingModelLabel = isBundle
    ? bundleInfo && bundleInfo.savingsPercent > 0
      ? `Bundle (${bundleInfo.includedProducts.length} items · Save ${bundleInfo.savingsPercent}%)`
      : `Bundle (${product.bundleItems?.length ?? 2} items)`
    : product.includedInMembershipTier === 'paid' && !product.isPremium
      ? 'One-time or Paid Membership'
      : 'One-time purchase';

  const isPaidMember = activeMembershipPlan?.id === 'paid';
  const effectivePrice =
    product.isPremium && isPaidMember ? Math.round(product.price * 0.5) : product.price;

  const hasActiveTimeBoundPromo = Boolean(
    appearance.announcementEnabled &&
      appearance.announcementCoupon &&
      appearance.announcementEndsAt &&
      new Date(appearance.announcementEndsAt).getTime() > Date.now()
  );

  const inCart = cart.some((c) => c.productId === product.id);
  const isWishlisted = wishlist.includes(product.id);
  const isOwned = isOwnedByCurrentUser(product.id);
  const discountPct = hasActiveTimeBoundPromo
    ? getDiscountPercent(product.price, product.originalPrice)
    : 0;

  const badgeInfo = product.featured
    ? { variant: 'featured' as const, label: 'Featured' }
    : product.id === 'prod-course-dwc-ai-vibe-coding'
      ? { variant: 'new' as const, label: 'New' }
      : null;

  return (
    <DwcCard>
      {/* Unified 16:10 Cover Image Crop */}
      <button
        type="button"
        onClick={() => navigate(`/product/${product.slug}`)}
        style={{ backgroundColor: 'var(--color-surface)' }}
        className="relative aspect-[16/10] w-full overflow-hidden rounded-t-[var(--radius-md)] text-left cursor-pointer"
      >
        <ProductThumbnail
          src={product.thumbnail}
          alt={product.title}
          type={product.type}
          className="w-full h-full transition-transform duration-300 group-hover:scale-[1.02]"
        />
        {badgeInfo && (
          <DwcBadge variant={badgeInfo.variant} className="absolute top-2 left-2 z-10">
            {badgeInfo.label}
          </DwcBadge>
        )}
      </button>

      {/* Card Body (8px grid spacing) */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="dwc-caption truncate font-medium">
              {formatProductTypeLabel(
                product.type,
                product.digitalSubType,
                product.courseData?.courseFormat
              )}{' '}
              · {product.formatLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/product/${product.slug}`)}
            className="text-left block w-full cursor-pointer"
          >
            <h3 className="dwc-h4 line-clamp-2 group-hover:underline transition-colors">
              {product.title}
            </h3>
          </button>

          <p className="dwc-caption mt-1 truncate">
            {product.instructorName} · {product.level}
          </p>

          <div className="mt-2">
            <RatingStars rating={averageRating} reviewCount={reviewCount} />
          </div>
        </div>

        {/* Bottom Price & Action Row */}
        <div
          style={{ borderColor: 'var(--color-border-subtle)' }}
          className="pt-3 border-t flex items-center justify-between gap-2"
        >
          <div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span
                style={{ color: 'var(--color-text-primary)' }}
                className="text-base font-extrabold"
              >
                {formatDisplayCurrency(effectivePrice, displayCurrency, ngnPerUsd)}
              </span>
              {displayCurrency === 'USD' && (
                <span style={{ color: 'var(--color-text-muted)' }} className="text-[11px]">
                  ({formatNaira(effectivePrice)})
                </span>
              )}
              {product.isPremium && isPaidMember ? (
                <span
                  style={{ color: 'var(--color-text-muted)' }}
                  className="text-xs line-through"
                >
                  {formatNaira(product.price)}
                </span>
              ) : discountPct > 0 ? (
                <span
                  style={{ color: 'var(--color-text-muted)' }}
                  className="text-xs line-through"
                >
                  {formatNaira(product.originalPrice)}
                </span>
              ) : null}
            </div>
            <p className="text-[11px] font-medium mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
              {pricingModelLabel}
            </p>
            {hasActiveTimeBoundPromo && discountPct > 0 && (
              <span
                style={{
                  color: 'var(--color-success)',
                  backgroundColor: 'var(--color-success-bg)',
                }}
                className="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded mt-0.5"
              >
                {discountPct}% Limited Promo
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-pressed={isWishlisted}
              aria-label={
                isWishlisted
                  ? `Remove ${product.title} from wishlist`
                  : `Save ${product.title} to wishlist`
              }
              style={
                isWishlisted
                  ? {
                      borderColor: 'var(--color-danger)',
                      backgroundColor: 'var(--color-danger-bg)',
                      color: 'var(--color-danger)',
                    }
                  : undefined
              }
              className="dwc-btn-secondary p-2"
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>

            {isOwned ? (
              <button
                type="button"
                onClick={() =>
                  navigate(product.type === 'course' ? `/learn/${product.id}` : '/library')
                }
                className="dwc-btn-secondary px-3 py-1.5 text-xs whitespace-nowrap shrink-0"
              >
                {product.type === 'course' ? 'Start Learning' : 'Access Now'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => addToCart(product)}
                style={
                  inCart
                    ? {
                        backgroundColor: 'var(--color-success)',
                        color: '#ffffff',
                      }
                    : undefined
                }
                className="dwc-btn-primary px-3 py-1.5 text-xs whitespace-nowrap shrink-0"
              >
                {inCart ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>In cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Rich Hover Preview Popover (Desktop xl+) */}
      <div
        style={{
          backgroundColor: 'var(--color-surface-elevated)',
          borderColor: 'var(--color-border)',
        }}
        className="hidden xl:block pointer-events-none opacity-0 group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity duration-150 absolute left-full top-2 ml-3 w-72 border rounded-lg shadow-xl p-5 z-30 group-nth-[3n]:left-auto group-nth-[3n]:right-full group-nth-[3n]:ml-0 group-nth-[3n]:mr-3"
        aria-hidden="true"
      >
        <p className="dwc-caption font-semibold mb-1">
          Updated {product.updatedAt} · {product.language}
        </p>
        <p className="dwc-h4 leading-snug">{product.title}</p>
        <p className="dwc-caption mt-1.5 line-clamp-2">{product.subtitle}</p>
        <ul className="mt-3 space-y-1.5">
          {product.learningOutcomes.slice(0, 3).map((item, i) => (
            <li
              key={i}
              style={{ color: 'var(--color-text-muted)' }}
              className="flex items-start gap-2 text-xs"
            >
              <Check
                style={{ color: 'var(--color-success)' }}
                className="w-3.5 h-3.5 shrink-0 mt-0.5"
              />
              <span className="line-clamp-2">{item}</span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="dwc-btn-secondary mt-4 w-full py-2 text-xs font-bold"
        >
          View Full Details
        </button>
      </div>
    </DwcCard>
  );
}
