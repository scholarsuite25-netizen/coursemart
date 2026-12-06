import type { Order, Product, ProductReview, UserAccount } from '../types/marketplace';

export const FLAT_COURSE_PRICE = 10000;
export const FLAT_RESOURCE_PRICE = 5000;
export const MEMBERSHIP_ANNUAL_PRICE = 20000;
export const GROUP_PASS_PRODUCT_ID = 'prod-group-membership';
export const GROUP_PASS_TOTAL_PRICE = 75000;
export const GROUP_PASS_SEATS = 15;
export const GROUP_PASS_PER_SEAT_PRICE = GROUP_PASS_TOTAL_PRICE / GROUP_PASS_SEATS; // 5000

export const FLAGSHIP_VIBE_CODING_ID = 'prod-course-dwc-ai-vibe-coding';
export const DWC_AUTHOR_NAME = 'Digital Wealth Creators (DWC)';
export const DWC_AUTHOR_ROLE = 'Official DWC Curriculum & Engineering Team';

/**
 * Single authoritative normalizer applied to seed and cached catalog products.
 * Enforces flat-rate pricing (₦10,000 courses, ₦5,000 resources, ₦75,000 15-seat Group Pass),
 * unifies author identity under Digital Wealth Creators (DWC), clears unsupported static bestseller flags,
 * and keeps flagship course format labels accurate across text-only and hybrid text+video editions.
 */
export function normalizeCatalogProduct(product: Product): Product {
  if (product.id === GROUP_PASS_PRODUCT_ID) {
    return {
      ...product,
      title: `DWC Group Membership Pass (${GROUP_PASS_SEATS} Seats, ₦${GROUP_PASS_TOTAL_PRICE.toLocaleString()})`,
      subtitle: `One Group Admin pass covering ${GROUP_PASS_SEATS} paid member seats at ₦${GROUP_PASS_PER_SEAT_PRICE.toLocaleString()} per seat (₦${GROUP_PASS_TOTAL_PRICE.toLocaleString()} total).`,
      description: `DWC Group Membership Pass: pay ₦${GROUP_PASS_TOTAL_PRICE.toLocaleString()} once for ${GROUP_PASS_SEATS} paid member seats (₦${GROUP_PASS_PER_SEAT_PRICE.toLocaleString()} per seat). Your Group Admin manages all ${GROUP_PASS_SEATS} seat assignments via the Group Memberships panel, granting each seated member full Paid Membership entitlements.`,
      instructorName: DWC_AUTHOR_NAME,
      instructorRole: DWC_AUTHOR_ROLE,
      instructorAvatar: product.instructorAvatar || '/images/avatars/sb-omotoso.jpg',
      price: GROUP_PASS_TOTAL_PRICE,
      originalPrice: Math.max(product.originalPrice || 0, GROUP_PASS_TOTAL_PRICE),
      formatLabel: `Group Pass (${GROUP_PASS_SEATS} Seats · ₦${GROUP_PASS_PER_SEAT_PRICE.toLocaleString()}/seat)`,
      bestseller: false,
    };
  }

  const flatPrice = product.type === 'course' ? FLAT_COURSE_PRICE : FLAT_RESOURCE_PRICE;

  if (product.id === FLAGSHIP_VIBE_CODING_ID) {
    const hasAnyVideo = Boolean(
      product.courseData?.modules?.some((m) =>
        m.lectures?.some((l) => Boolean(l.videoUrl && l.videoUrl.trim()))
      )
    );
    const effectiveFormat =
      hasAnyVideo ||
      product.courseData?.courseFormat === 'mixed' ||
      product.courseData?.courseFormat === 'multimedia'
        ? 'mixed'
        : 'text';
    return {
      ...product,
      instructorName: DWC_AUTHOR_NAME,
      instructorRole: DWC_AUTHOR_ROLE,
      price: flatPrice,
      originalPrice: Math.max(product.originalPrice || 0, flatPrice),
      formatLabel:
        effectiveFormat === 'mixed'
          ? 'Text & Video Curriculum · 33 Lessons · 23 Lab Files'
          : 'Self-Paced Text Curriculum (Video Walkthroughs Coming Soon) · 33 Lessons · 23 Lab Files',
      bestseller: false,
      courseData: product.courseData
        ? {
            ...product.courseData,
            courseFormat: effectiveFormat,
          }
        : product.courseData,
    };
  }

  return {
    ...product,
    instructorName: DWC_AUTHOR_NAME,
    instructorRole: DWC_AUTHOR_ROLE,
    price: flatPrice,
    originalPrice: Math.max(product.originalPrice || 0, flatPrice),
    bestseller: false,
  };
}

/**
 * Computes average rating and review count strictly from real stored reviews.
 * Returns { averageRating: 0, reviewCount: 0 } when no reviews exist.
 */
export function getAuthoritativeProductRating(
  productId: string,
  reviews: ProductReview[]
): { averageRating: number; reviewCount: number } {
  const productReviews = Array.isArray(reviews)
    ? reviews.filter((r) => r.productId === productId)
    : [];
  if (productReviews.length === 0) {
    return { averageRating: 0, reviewCount: 0 };
  }
  const sum = productReviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
  const averageRating = Math.round((sum / productReviews.length) * 10) / 10;
  return { averageRating, reviewCount: productReviews.length };
}

export function dedupeProductsById(products: Product[]): Product[] {
  const seen = new Set<string>();
  const out: Product[] = [];
  for (const p of Array.isArray(products) ? products : []) {
    if (!p?.id || seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
  }
  return out;
}

/**
 * Computes live catalogue counts from published products.
 */
export function getCatalogCounts(products: Product[]): {
  totalPublished: number;
  coursesCount: number;
  digitalProductsCount: number;
  softwareCount: number;
} {
  const published = dedupeProductsById(products).filter((p) => p.status === 'published');
  return {
    totalPublished: published.length,
    coursesCount: published.filter((p) => p.type === 'course').length,
    digitalProductsCount: published.filter((p) => p.type === 'ebook').length,
    softwareCount: published.filter((p) => p.type === 'software').length,
  };
}

export const HERO_MEDIA_ASSETS = {
  avif: '/images/hero-workspace.avif',
  webp: '/images/hero-workspace.webp',
  jpg: '/images/hero-workspace.jpg',
} as const;

export interface HeroProofStats {
  learnerCount: number;
  countriesServed: number;
  averageRating: number | null;
  verifiedReviewCount: number;
}

/**
 * Computes homepage proof strip stats strictly from live store records.
 */
export function getHeroProofStats(
  users: UserAccount[],
  orders: Order[],
  reviews: ProductReview[]
): HeroProofStats {
  const learnerEmails = new Set<string>();
  for (const u of Array.isArray(users) ? users : []) {
    if (u.role === 'customer' && u.email) {
      learnerEmails.add(u.email.trim().toLowerCase());
    }
  }
  for (const o of Array.isArray(orders) ? orders : []) {
    if (o.status === 'completed' && o.customerEmail) {
      learnerEmails.add(o.customerEmail.trim().toLowerCase());
    }
  }

  const validReviews = Array.isArray(reviews)
    ? reviews.filter((r) => typeof r.rating === 'number' && r.rating > 0)
    : [];
  const averageRating =
    validReviews.length > 0
      ? Math.round(
          (validReviews.reduce((sum, r) => sum + r.rating, 0) / validReviews.length) * 10
        ) / 10
      : null;

  return {
    learnerCount: learnerEmails.size,
    countriesServed: 1, // Nigeria primary market; international learners supported via UTC/timezone selector
    averageRating,
    verifiedReviewCount: validReviews.length,
  };
}
