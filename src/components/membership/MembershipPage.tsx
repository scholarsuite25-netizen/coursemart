import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Crown,
  Landmark,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Coupon, MembershipPlan, PaymentMethod } from '../../types/marketplace';
import { formatNaira } from '../../utils/currency';
import { validateCouponCode } from '../../utils/commerce';
import {
  resolvePaystackChannels,
  type PaystackPaymentOptionId,
} from '../../utils/paystack';
import { TINTOL_PAYMENT_DETAILS, buildWhatsAppUrl } from '../../utils/whatsapp';
import { PaystackChannelPicker } from '../common/PaystackChannelPicker';
import { SeoHead } from '../common/SeoHead';
import { DEFAULT_SITE_URL } from '../../utils/seoHead';
import { buildBreadcrumbListSchema } from '../../utils/seoSchema';

export function MembershipPage() {
  const {
    currentUser,
    membershipPlans,
    activeUserMembership,
    activeMembershipPlan,
    subscribeMembership,
    verifyPaystackReference,
    cancelMembership,
    quickLoginAsRole,
    publicServerConfig,
    navigate,
    products,
    coupons,
    showToast,
  } = useStore();

  const [billingCycle, setBillingCycle] = useState<'annual'>('annual');
  const [checkoutPlan, setCheckoutPlan] = useState<MembershipPlan | null>(null);

  useEffect(() => {
    if (!checkoutPlan) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCheckoutPlan(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [checkoutPlan]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('paystack');
  const [paystackOption, setPaystackOption] = useState<PaystackPaymentOptionId>('all');
  const [transferRef, setTransferRef] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processingPaystack, setProcessingPaystack] = useState(false);
  const [verifyingPaystack, setVerifyingPaystack] = useState(false);
  const [paystackAuthUrl, setPaystackAuthUrl] = useState<string | null>(null);
  const [pendingPayRef, setPendingPayRef] = useState<string | null>(null);

  const handleOpenSubscribe = (plan: MembershipPlan) => {
    setError(null);
    setPaystackAuthUrl(null);
    setPendingPayRef(null);
    setCouponCode('');
    setAppliedCoupon(null);
    setCouponError(null);
    if (!currentUser) {
      showToast('Sign in or use Demo Student Sign In to subscribe');
      navigate('/login');
      return;
    }
    setCheckoutPlan(plan);
  };

  const currentPlanRawPrice =
    !checkoutPlan || checkoutPlan.id === 'free'
      ? 0
      : checkoutPlan.annualPrice;

  const discountAmount = appliedCoupon
    ? appliedCoupon.discountType === 'percent'
      ? (currentPlanRawPrice * appliedCoupon.value) / 100
      : Math.min(currentPlanRawPrice, appliedCoupon.value)
    : 0;

  const effectiveCharge = Math.max(0, currentPlanRawPrice - discountAmount);
  const isZeroBypass = appliedCoupon !== null && effectiveCharge === 0;

  const handleApplyCoupon = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = couponCode.trim().toUpperCase();
    if (!clean) {
      setCouponError('Please enter a coupon code.');
      return;
    }

    const { coupon, error: valErr } = validateCouponCode(clean, coupons, currentPlanRawPrice);
    if (!coupon || valErr) {
      setCouponError(valErr || 'Invalid or expired coupon code.');
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon(coupon);
    setCouponError(null);
    showToast(`Coupon "${coupon.code}" applied!`);
  };

  const handleConfirmSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan || processingPaystack) return;
    setError(null);
    setPaystackAuthUrl(null);

    // Instant Bypass Flow: 100% coupon or ₦0 price requires zero payment
    if (isZeroBypass || effectiveCharge === 0) {
      const couponRef = `COUPON-${appliedCoupon?.code || 'VIP100'}-${Date.now()}`;
      const res = subscribeMembership(checkoutPlan.id, billingCycle, {
        paymentMethod: 'free',
        paymentReference: couponRef,
        paystackVerified: true,
      });
      if (!res.ok) {
        setError(res.error ?? 'Unable to activate membership.');
        return;
      }
      showToast(`🎉 Congratulations! Your ${checkoutPlan.name} VIP membership is active with 100% discount!`);
      setCheckoutPlan(null);
      setCouponCode('');
      setAppliedCoupon(null);
      setTransferRef('');
      return;
    }

    if (paymentMethod === 'gtb_whatsapp' && transferRef.trim().length < 3) {
      setError('Enter your GTB transfer sender name or reference to submit.');
      return;
    }

    let payRef = transferRef;
    let paystackVerified = false;

    if ((paymentMethod === 'paystack' || paymentMethod === 'card') && currentUser) {
      setProcessingPaystack(true);
      try {
        const ref = `MEM-PSK-${Date.now()}`;
        const initRes = await fetch('/api/paystack/initialize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: currentUser.email,
            amountNgn: effectiveCharge,
            channels: resolvePaystackChannels(paystackOption),
            reference: ref,
            callbackUrl:
              typeof window !== 'undefined' ? window.location.origin + '/membership' : undefined,
            metadata: {
              planId: checkoutPlan.id,
              membershipPlanId: checkoutPlan.id,
              couponCode: appliedCoupon?.code || undefined,
              billingCycle,
              paystackOption,
            },
          }),
        });
        const initJson = (await initRes.json()) as {
          configured?: boolean;
          authorizationUrl?: string;
          reference?: string;
          error?: string;
        };
        if (!initRes.ok) {
          setError(initJson.error || 'Paystack initialization failed.');
          setProcessingPaystack(false);
          return;
        }
        payRef = initJson.reference || ref;
        setPendingPayRef(payRef);
        if (initJson.configured && initJson.authorizationUrl) {
          setPaystackAuthUrl(initJson.authorizationUrl);
        }
      } catch {
        // Safe offline fallback
      } finally {
        setProcessingPaystack(false);
      }
    }

    const res = subscribeMembership(checkoutPlan.id, billingCycle, {
      paymentMethod,
      paymentReference: payRef,
      paystackVerified,
    });
    if (!res.ok) {
      setError(res.error ?? 'Unable to complete membership subscription.');
      return;
    }
    if (paystackVerified || paymentMethod === 'gtb_whatsapp') {
      setCheckoutPlan(null);
    }
    setTransferRef('');
  };

  const includedProductsCountByTier = (tier: MembershipPlan['id']) => {
    return products.filter((p) => {
      if (p.status !== 'published') return false;
      if (tier === 'free') {
        return p.price === 0 || p.includedInMembershipTier === 'free';
      }
      return p.includedInMembershipTier === 'paid' || (p.price > 0 && !p.isPremium);
    }).length;
  };

  // SEO: OfferCatalog of membership tiers + breadcrumb JSON-LD for /membership
  const seoOfferCatalog = {
    '@context': 'https://schema.org',
    '@type': 'OfferCatalog',
    name: 'Digital Wealth Creators Membership Plans',
    url: `${DEFAULT_SITE_URL}/membership`,
    itemListElement: membershipPlans.map((plan, idx) => ({
      '@type': 'Offer',
      position: idx + 1,
      price: plan.annualPrice,
      priceCurrency: 'NGN',
      itemOffered: {
        '@type': 'Service',
        name: plan.name,
        description: plan.tagline || plan.audienceLabel || plan.name,
        provider: {
          '@type': 'Organization',
          name: 'Digital Wealth Creators',
          url: DEFAULT_SITE_URL,
        },
      },
    })),
  };

  return (
    <main className="pb-20 bg-white">
      {/* SEO: canonical, OpenGraph and OfferCatalog + breadcrumb JSON-LD */}
      <SeoHead
        title="Membership Plans — Free & 1-Year All-Access Pass (₦20,000)"
        description="Start free or unlock the 1-Year All-Access Membership (₦20,000 / year) for all standard courses & digital resources on Digital Wealth Creators, plus 50% off premium items."
        canonical={`${DEFAULT_SITE_URL}/membership`}
        ogType="website"
        jsonLd={[
          seoOfferCatalog,
          buildBreadcrumbListSchema([
            { name: 'Home', url: '/' },
            { name: 'Membership', url: '/membership' },
          ]),
        ]}
      />

      {/* Group Membership (Campus/Group) — new purchase surface */}
      <div className="px-4 sm:px-6 lg:px-8 py-6">
        <div className="max-w-3xl mx-auto p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-[#0a192f] via-[#0a192f] to-[#142a4d] border-4 border-[#d4af37]/40 text-white relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_top_right,_#f5c451,_transparent_50%)]" aria-hidden="true" />
          <div className="relative flex flex-col md:flex-row items-center justify-between gap-6 text-left">
            <div className="space-y-3 max-w-xl">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-[#f5c451]/10 text-[#f5c451] rounded-full px-3 py-1">
                🎓 Campus &amp; Group Packs
              </p>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                DWC Group Membership Pass (15 Seats, ₦75,000)
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                A Group Admin or institution representative registers up to 15 paid member seats with one lump-sum payment of ₦75,000 (₦5,000 per seat). Each assigned member receives Paid Membership access across courses and digital resources, managed via the Group Memberships panel.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/product/dwc-group-membership-15')}
              className="shrink-0 inline-flex items-center gap-2 px-6 py-3 text-sm font-bold bg-[#f5c451] hover:bg-[#d4af37] text-[#0a192f] rounded-xl shadow-lg shadow-[#f5c451]/30 transition-all cursor-pointer"
            >
              View Group Pass
            </button>
          </div>
        </div>
      </div>

      {/* Navy & Gold Centered Header */}
      <section className="bg-[#0a192f] text-white border-b-4 border-[#d4af37]">
        <div className="max-w-4xl mx-auto px-4 lg:px-8 py-12 lg:py-16 text-center space-y-5">
          <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#112240] text-[#f5c451] border border-[#d4af37]/40 mx-auto">
            <Crown className="w-3.5 h-3.5" />
            <span>Digital Wealth Creators · Simple 1-Year Membership</span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-white leading-tight text-balance">
            One Membership: ₦20,000 for 1 Full Year.
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl mx-auto">
            Start free to explore previews, or unlock our single 1-Year All-Access Membership (₦20,000/year) for all standard courses and digital resources on the website, plus 50% off premium items.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
            {!currentUser && (
              <button
                type="button"
                onClick={() => quickLoginAsRole('customer')}
                className="px-4 py-2.5 text-xs font-bold text-[#0a192f] bg-[#f5c451] hover:bg-[#e5bf45] rounded-md whitespace-nowrap shrink-0 cursor-pointer shadow"
              >
                Try with Demo Student Account
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 lg:px-8 pt-10 space-y-16">
        {/* Active Member Banner */}
        {currentUser && activeUserMembership && activeMembershipPlan && (
          <div className="p-6 rounded-xl bg-slate-50 border border-[#d4af37] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#0a192f] text-[#f5c451] flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#0a192f] uppercase tracking-wider">
                  Active Membership Pass
                </p>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  {activeMembershipPlan.name} · 1-Year All-Access Pass
                </h2>
                <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                  Automatic {activeMembershipPlan.storeDiscountPercent}% store discount active · Renews{' '}
                  {activeUserMembership.renewsAt.slice(0, 10)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/courses')}
                className="px-4 py-2 text-xs font-bold text-white bg-[#0a192f] hover:bg-[#112240] rounded-md cursor-pointer"
              >
                Browse Unlocked Courses
              </button>
              <button
                type="button"
                onClick={cancelMembership}
                className="px-4 py-2 text-xs font-bold text-rose-700 border border-rose-300 hover:bg-rose-50 rounded-md cursor-pointer"
              >
                Cancel Plan
              </button>
            </div>
          </div>
        )}

        {/* 3 Symmetrically Centered & Well-Designed Tier Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 items-stretch justify-center">
          {/* 1. Free Membership Card - High-Polish Emerald/Slate Design */}
          <div className="rounded-2xl p-6 sm:p-7 flex flex-col justify-between bg-white text-slate-900 border-2 border-emerald-500/40 hover:border-emerald-600 shadow-md hover:shadow-xl transition-all relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-bl-full -z-0 pointer-events-none" />
            <div className="space-y-4 relative z-10">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    Free Forever
                  </span>
                  <h2 className="font-display text-2xl font-black text-slate-900 mt-2">
                    Free Member
                  </h2>
                </div>
                <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  ✓
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Ideal for self-paced beginners exploring digital wealth creation, free catalog courses, and community chats.
              </p>

              <div className="pt-2 pb-4 border-b border-slate-100">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-3xl sm:text-4xl font-black text-slate-900 tabular-nums">
                    ₦0
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    / forever
                  </span>
                </div>
                <p className="text-xs text-emerald-700 font-semibold mt-1.5 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>No credit card required · Instant access</span>
                </p>
              </div>

              <ul className="space-y-2.5 text-xs sm:text-sm pt-1">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="text-slate-700">Access to all free courses (text & video formats)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="text-slate-700">Preview lessons on all catalog courses</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="text-slate-700">Download free community eBooks and toolkits</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="text-slate-700">Public discussion channels & verifiable certificate</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-4 h-4 text-slate-400 font-bold shrink-0 mt-0.5 text-center">·</span>
                  <span className="text-slate-500 italic">Pay full rate for Premium products at checkout</span>
                </li>
              </ul>
            </div>

            <div className="pt-6 relative z-10">
              {activeUserMembership?.planId === 'free' ? (
                <div className="w-full py-3 px-4 rounded-xl text-center text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Your Current Active Tier</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const freePlan = membershipPlans.find((p) => p.id === 'free');
                    if (freePlan) handleOpenSubscribe(freePlan);
                  }}
                  className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer shadow"
                >
                  Get Started Free
                </button>
              )}
            </div>
          </div>

          {/* 2. Single 1-Year All-Access Pass Card (₦20,000 / year) */}
          <div className="rounded-2xl p-6 sm:p-7 flex flex-col justify-between bg-gradient-to-b from-[#0a192f] via-[#0e2242] to-[#0a192f] text-white border-2 border-[#d4af37] shadow-2xl relative overflow-hidden">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#112240] text-[#f5c451] border border-[#263d66]">
                    1-Year All-Access
                  </span>
                  <h2 className="font-display text-2xl font-black text-white mt-2">
                    Paid Membership
                  </h2>
                </div>
                <div className="w-9 h-9 rounded-full bg-[#d4af37] text-[#0a192f] flex items-center justify-center font-bold shadow">
                  <Crown className="w-4 h-4" />
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                Full 1-year access to all standard courses and digital resources on the website, plus 50% automatic discount on Premium items.
              </p>

              <div className="pt-2 pb-4 border-b border-[#d4af37]/30">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-3xl sm:text-4xl font-black text-[#f5c451] tabular-nums">
                    ₦20,000
                  </span>
                  <span className="text-xs text-slate-300">
                    / year
                  </span>
                </div>
                <p className="text-xs text-amber-300 font-semibold mt-1.5 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-amber-400" />
                  <span>50% automatic discount on all Premium products</span>
                </p>
              </div>

              <ul className="space-y-2.5 text-xs sm:text-sm pt-1">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#f5c451] shrink-0 mt-0.5" />
                  <span className="text-slate-100">1-Year access to all standard courses (text &amp; video)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#f5c451] shrink-0 mt-0.5" />
                  <span className="text-slate-100">All standard digital resources, eBooks, templates &amp; toolkits</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#f5c451] shrink-0 mt-0.5" />
                  <span className="text-slate-100">Automatic 50% discount on products labeled Premium</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#f5c451] shrink-0 mt-0.5" />
                  <span className="text-slate-100">Full Community Chat channels &amp; Member Prompt Vault</span>
                </li>
              </ul>
            </div>

            <div className="pt-6">
              {activeUserMembership?.planId === 'paid' ? (
                <div className="w-full py-3 px-4 rounded-xl text-center text-xs font-bold bg-[#d4af37] text-[#0a192f] inline-flex items-center justify-center gap-1.5 shadow">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Your Current Active Plan</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setBillingCycle('annual');
                    const paidPlan = membershipPlans.find((p) => p.id === 'paid');
                    if (paidPlan) handleOpenSubscribe(paidPlan);
                  }}
                  className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold bg-[#d4af37] hover:bg-[#e5bf45] text-[#0a192f] transition-all cursor-pointer shadow-lg hover:shadow-xl"
                >
                  Subscribe 1-Year Pass (₦20,000 / yr)
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Detailed Benefits of Each Membership Explanation Section */}
        <section className="space-y-6 pt-4">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              Detailed Benefits of Each Membership
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Clear breakdown of who each membership is built for and what value you receive.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Free Tier Deep Dive */}
            <div className="p-6 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm">
                  1
                </div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Free Member Benefits
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong>Who it is for:</strong> Exploratory students, visitors, and curious learners testing out the platform.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-700">
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">✔</span>
                  <span><strong>Zero Financial Obligation:</strong> Completely free forever without card requirements.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">✔</span>
                  <span><strong>Open Catalog Courses:</strong> Full access to all courses marked Free, including preview lectures.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">✔</span>
                  <span><strong>Community Chat:</strong> Join open discussions with peers across Nigeria and globally.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">✔</span>
                  <span><strong>Free Certificates:</strong> Verifiable digital certificate issued upon completing free courses.</span>
                </li>
              </ul>
            </div>

            {/* Paid ₦20k 1-Year All-Access Deep Dive */}
            <div className="p-6 rounded-xl border border-[#d4af37]/60 bg-amber-50/30 space-y-3 md:col-span-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#d4af37] text-[#0a192f] flex items-center justify-center font-bold text-sm">
                  2
                </div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Paid Membership — 1-Year All-Access (₦20,000 / year)
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong>Who it is for:</strong> Builders, creators, and teams who want 1-year access to all standard courses and digital resources on the website, plus 50% off premium items.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-700">
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-700 font-bold">✔</span>
                  <span><strong>1-Year All-Access:</strong> Full access to all standard courses (₦10,000 value each) and digital resources (₦5,000 value each) for 12 months.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-700 font-bold">✔</span>
                  <span><strong>50% Premium Discount:</strong> Instant 50% discount on all products labeled Premium at checkout.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-700 font-bold">✔</span>
                  <span><strong>Member Prompt Vault &amp; Community:</strong> Access to AI prompt templates, community channels, and verifiable certificates.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Concrete Plan Comparison Matrix */}
        <section className="space-y-4">
          <div className="text-center max-w-2xl mx-auto space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
              Side-by-Side Entitlement Matrix
            </h2>
            <p className="text-xs text-slate-700 font-medium">
              Clear entitlements across Free Member, Paid Membership (₦20,000 / 1 year), and Group Membership Pass (15 seats, ₦75,000).
            </p>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white shadow-sm">
            <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap leading-none border-collapse">
              <thead className="bg-slate-100/80 border-b border-slate-200 text-xs font-bold text-slate-800 leading-none">
                <tr>
                  <th className="px-4 py-2.5 whitespace-nowrap align-middle">Capability &amp; Entitlement</th>
                  <th className="px-4 py-2.5 text-slate-900 whitespace-nowrap align-middle">Free Member</th>
                  <th className="px-4 py-2.5 text-amber-950 bg-amber-50/70 whitespace-nowrap align-middle">Paid Membership (₦20,000 / 1 yr)</th>
                  <th className="px-4 py-2.5 text-[#0a192f] bg-slate-50 whitespace-nowrap align-middle">Group Pass (15 Seats · ₦75,000)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm leading-none">
                <tr className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-2.5 font-bold text-slate-900 whitespace-nowrap align-middle">Pricing &amp; Per-Seat Cost</td>
                  <td className="px-4 py-2.5 text-slate-800 font-bold whitespace-nowrap align-middle">₦0</td>
                  <td className="px-4 py-2.5 text-amber-950 font-black bg-amber-50/40 whitespace-nowrap align-middle">₦20,000 / 1 year</td>
                  <td className="px-4 py-2.5 text-[#0a192f] font-black whitespace-nowrap align-middle">₦75,000 total (₦5,000 / seat × 15)</td>
                </tr>
                <tr className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-2.5 font-bold text-slate-900 whitespace-nowrap align-middle">Standard Courses &amp; Resources</td>
                  <td className="px-4 py-2.5 text-slate-800 font-medium whitespace-nowrap align-middle">Free previews · ₦10k course / ₦5k resource</td>
                  <td className="px-4 py-2.5 text-amber-950 font-bold bg-amber-50/40 whitespace-nowrap align-middle">100% standard catalog unlocked (1 yr)</td>
                  <td className="px-4 py-2.5 text-slate-900 font-bold whitespace-nowrap align-middle">100% standard catalog per seat</td>
                </tr>
                <tr className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-2.5 font-bold text-slate-900 whitespace-nowrap align-middle">Premium Products (isPremium)</td>
                  <td className="px-4 py-2.5 text-slate-600 font-medium whitespace-nowrap align-middle">0% discount (full price)</td>
                  <td className="px-4 py-2.5 text-emerald-800 font-bold bg-amber-50/40 whitespace-nowrap align-middle">50% automatic discount on Premium items</td>
                  <td className="px-4 py-2.5 text-emerald-800 font-bold whitespace-nowrap align-middle">50% automatic discount per active seat</td>
                </tr>
                <tr className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-2.5 font-bold text-slate-900 whitespace-nowrap align-middle">Downloads &amp; Lab Kits</td>
                  <td className="px-4 py-2.5 text-slate-800 font-medium whitespace-nowrap align-middle">Purchased items only (max 3 downloads)</td>
                  <td className="px-4 py-2.5 text-amber-950 font-bold bg-amber-50/40 whitespace-nowrap align-middle">All standard downloads + purchased kits</td>
                  <td className="px-4 py-2.5 text-slate-900 font-bold whitespace-nowrap align-middle">All standard downloads per active seat</td>
                </tr>
                <tr className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-2.5 font-bold text-slate-900 whitespace-nowrap align-middle">Member Prompt Vault</td>
                  <td className="px-4 py-2.5 text-slate-600 font-medium whitespace-nowrap align-middle">Sample prompts only</td>
                  <td className="px-4 py-2.5 text-purple-800 font-bold bg-amber-50/40 whitespace-nowrap align-middle">✔ Full Prompt Vault access</td>
                  <td className="px-4 py-2.5 text-purple-800 font-bold whitespace-nowrap align-middle">✔ Full Prompt Vault per active seat</td>
                </tr>
                <tr className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-2.5 font-bold text-slate-900 whitespace-nowrap align-middle">Community &amp; Live Events</td>
                  <td className="px-4 py-2.5 text-slate-800 font-medium whitespace-nowrap align-middle">Public channels · Event ticket pricing</td>
                  <td className="px-4 py-2.5 text-amber-950 font-bold bg-amber-50/40 whitespace-nowrap align-middle">Full community channels · Event registration</td>
                  <td className="px-4 py-2.5 text-slate-900 font-bold whitespace-nowrap align-middle">Full community + Group Admin seat desk</td>
                </tr>
                <tr className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-2.5 font-bold text-slate-900 whitespace-nowrap align-middle">Support &amp; Mentorship</td>
                  <td className="px-4 py-2.5 text-slate-800 font-medium whitespace-nowrap align-middle">Community forum &amp; Contact desk</td>
                  <td className="px-4 py-2.5 text-amber-950 font-bold bg-amber-50/40 whitespace-nowrap align-middle">Priority Mentor Q&amp;A + WhatsApp Desk</td>
                  <td className="px-4 py-2.5 text-slate-900 font-bold whitespace-nowrap align-middle">Priority Desk + Group Onboarding</td>
                </tr>
                <tr className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-4 py-2.5 font-bold text-slate-900 whitespace-nowrap align-middle">Duration, Renewal &amp; Expiry</td>
                  <td className="px-4 py-2.5 text-slate-800 font-medium whitespace-nowrap align-middle">No expiry</td>
                  <td className="px-4 py-2.5 text-amber-950 font-bold bg-amber-50/40 whitespace-nowrap align-middle">1 year (365 days) · Cancel anytime</td>
                  <td className="px-4 py-2.5 text-slate-900 font-bold whitespace-nowrap align-middle">Active while group pass is active</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5 leading-none">
            <p className="font-bold text-slate-900">
              Membership Duration, Renewal, Cancellation &amp; Expiry Policy
            </p>
            <p>
              <strong>Duration &amp; Expiry:</strong> Paid Membership is valid for <strong>1 full year (365 days)</strong> from activation and expires automatically at the end of your billing period unless renewed.
            </p>
            <p>
              <strong>Renewal &amp; Cancellation:</strong> You can cancel anytime from this page; cancellation stops future renewals while preserving your access through your current expiry date. Individual courses or resources purchased outright remain permanently accessible in My Library even after a membership expires.
            </p>
            <p>
              <strong>Premium Discount &amp; Promo Stacking:</strong> Standard courses and resources unlock at ₦0 while your Paid Membership is active. Items marked <strong>Premium</strong> require checkout at <strong>50% off</strong>; when a valid promo code is applied, the coupon applies first and the 50% member discount applies to the remaining net price of Premium items.
            </p>
          </div>
        </section>
      </div>

      {/* Membership Subscription Modal */}
      {checkoutPlan && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Subscribe to ${checkoutPlan.name}`}
        >
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-[#0a192f] text-white border-b-2 border-[#d4af37] flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                Activate {checkoutPlan.name}
              </h3>
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                aria-label="Close membership checkout"
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmSubscription} className="p-6 space-y-4">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900">{checkoutPlan.name}</p>
                  <p className="text-xs text-slate-500">
                    1-Year All-Access Membership · 50% Off Premium Products
                  </p>
                </div>
                <div className="text-right">
                  {appliedCoupon && discountAmount > 0 && (
                    <span className="block text-xs text-slate-400 line-through tabular-nums font-semibold">
                      {formatNaira(currentPlanRawPrice)}
                    </span>
                  )}
                  <span className={`font-display text-xl font-extrabold tabular-nums ${isZeroBypass ? 'text-emerald-700' : 'text-[#0a192f]'}`}>
                    {isZeroBypass ? '₦0 (FREE VIP)' : formatNaira(effectiveCharge)}
                  </span>
                </div>
              </div>

              {/* Bypass / Promo Coupon Box */}
              <div className="p-3.5 rounded-lg border border-slate-200 bg-amber-50/40 space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="membership-coupon" className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-amber-600" />
                    <span>VIP Bypass / Promo Coupon</span>
                  </label>
                  {appliedCoupon && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      {appliedCoupon.code} ({appliedCoupon.value}% OFF)
                    </span>
                  )}
                </div>

                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-2.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        <strong>{appliedCoupon.code}</strong> applied: 100% discount. No payment required!
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponCode('');
                        setCouponError(null);
                      }}
                      className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer ml-2 shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="flex gap-2">
                      <input
                        id="membership-coupon"
                        type="text"
                        value={couponCode}
                        onChange={(e) => {
                          setCouponCode(e.target.value);
                          setCouponError(null);
                        }}
                        placeholder="Enter coupon code (e.g. DWC100VIP)"
                        className="flex-1 h-9 px-3 rounded text-xs font-bold tracking-wide text-slate-900 border border-slate-300 uppercase font-mono focus:border-blue-600 focus:outline-none bg-white placeholder:font-semibold placeholder:text-slate-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyCoupon()}
                        className="px-3.5 h-9 text-xs font-bold rounded bg-[#0a192f] text-white hover:bg-[#112240] cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>

                    <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] text-slate-500 font-medium">Quick 1-Click Bypass:</span>
                      <button
                        type="button"
                        onClick={() => {
                          setCouponCode('DWC100VIP');
                          const { coupon } = validateCouponCode('DWC100VIP', coupons, currentPlanRawPrice);
                          if (coupon) {
                            setAppliedCoupon(coupon);
                            setCouponError(null);
                            showToast('Coupon "DWC100VIP" applied!');
                          }
                        }}
                        className="px-2 py-0.5 text-[11px] font-mono font-bold rounded bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 cursor-pointer"
                      >
                        DWC100VIP
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCouponCode('VIPTEST');
                          const { coupon } = validateCouponCode('VIPTEST', coupons, currentPlanRawPrice);
                          if (coupon) {
                            setAppliedCoupon(coupon);
                            setCouponError(null);
                            showToast('Coupon "VIPTEST" applied!');
                          }
                        }}
                        className="px-2 py-0.5 text-[11px] font-mono font-bold rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300 cursor-pointer"
                      >
                        VIPTEST
                      </button>
                    </div>

                    {couponError && (
                      <p className="mt-1.5 text-xs font-semibold text-rose-600">{couponError}</p>
                    )}
                  </div>
                )}
              </div>

              {isZeroBypass ? (
                <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-300 text-center space-y-1">
                  <p className="text-xs font-bold text-emerald-800 flex items-center justify-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <span>100% Free VIP Access Unlocked</span>
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    Click the button below to instantly activate your 1-Year {checkoutPlan.name} without paying any fee.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('paystack')}
                      className={`py-2.5 px-3 text-xs font-bold rounded-md border cursor-pointer ${paymentMethod === 'paystack' || paymentMethod === 'card'
                        ? 'border-[#0a192f] bg-[#0a192f] text-white'
                        : 'border-slate-300 text-slate-700'
                        }`}
                    >
                      Paystack / Instant Card
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('gtb_whatsapp')}
                      className={`py-2.5 px-3 text-xs font-bold rounded-md border cursor-pointer ${paymentMethod === 'gtb_whatsapp'
                        ? 'border-[#d4af37] bg-amber-50 text-[#0a192f]'
                        : 'border-slate-300 text-slate-700'
                        }`}
                    >
                      GTB Bank + WhatsApp
                    </button>
                  </div>

                  {(paymentMethod === 'paystack' || paymentMethod === 'card') && !paystackAuthUrl && (
                    <PaystackChannelPicker
                      selectedOption={paystackOption}
                      onSelect={setPaystackOption}
                      paystackConfigured={publicServerConfig.paystackConfigured}
                    />
                  )}

                  {paymentMethod === 'gtb_whatsapp' && (
                    <div className="p-3.5 rounded-lg bg-[#0a192f] text-white text-xs space-y-2">
                      <div className="flex items-center gap-2 text-[#f5c451] font-bold">
                        <Landmark className="w-4 h-4" />
                        <span>{TINTOL_PAYMENT_DETAILS.bankFullName}</span>
                      </div>
                      <p className="font-mono font-bold text-sm text-[#f5c451]">
                        {TINTOL_PAYMENT_DETAILS.accountNumber} · {TINTOL_PAYMENT_DETAILS.accountName}
                      </p>
                      <input
                        type="text"
                        value={transferRef}
                        onChange={(e) => setTransferRef(e.target.value)}
                        placeholder="Transfer sender name or reference"
                        className="w-full h-9 px-3 rounded bg-[#112240] border border-[#2a436e] text-white placeholder:text-slate-400"
                      />
                      <a
                        href={buildWhatsAppUrl(
                          `Hello ${TINTOL_PAYMENT_DETAILS.accountName}, I am activating the ${checkoutPlan.name} (₦20,000 1-Year All-Access Pass) membership via GTB transfer.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Send proof on WhatsApp Desk</span>
                      </a>
                    </div>
                  )}
                </>
              )}

              {error && <p className="text-xs font-semibold text-rose-700">{error}</p>}

              {paystackAuthUrl ? (
                <div className="p-4 rounded-lg bg-[#0a192f] text-white border border-[#d4af37] space-y-2.5">
                  <p className="text-xs font-bold text-[#f5c451]">
                    Complete Paystack Settlement to Activate {checkoutPlan.name}
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Your pass is held as Pending until Paystack verifies payment.
                  </p>
                  <a
                    href={paystackAuthUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 text-xs font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-md inline-flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Proceed to Paystack Checkout</span>
                  </a>
                  {pendingPayRef && (
                    <button
                      type="button"
                      disabled={verifyingPaystack}
                      onClick={async () => {
                        setVerifyingPaystack(true);
                        const check = await verifyPaystackReference(pendingPayRef);
                        setVerifyingPaystack(false);
                        if (check.verified) {
                          setCheckoutPlan(null);
                          setPaystackAuthUrl(null);
                          setPendingPayRef(null);
                        } else {
                          showToast(check.message);
                        }
                      }}
                      className="w-full py-2 px-4 text-xs font-semibold text-[#f5c451] border border-[#d4af37]/60 rounded-md inline-flex items-center justify-center gap-2 hover:bg-[#112240] cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {verifyingPaystack ? 'Checking Paystack...' : 'Verify Paystack Payment Now'}
                      </span>
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={processingPaystack}
                  className={`w-full py-3 text-sm font-bold rounded-md cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60 ${
                    isZeroBypass
                      ? 'text-white bg-emerald-700 hover:bg-emerald-800 shadow-md'
                      : 'text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45]'
                  }`}
                >
                  {isZeroBypass ? (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Instant Activate {checkoutPlan.name} (₦0 VIP Bypass)</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        {processingPaystack
                          ? 'Connecting Paystack...'
                          : paymentMethod === 'gtb_whatsapp'
                            ? 'Submit Transfer & Activate Pending Pass'
                            : publicServerConfig.paystackConfigured
                              ? 'Pay via Paystack & Activate'
                              : 'Proceed to Paystack Settlement'}
                      </span>
                    </>
                  )}
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
