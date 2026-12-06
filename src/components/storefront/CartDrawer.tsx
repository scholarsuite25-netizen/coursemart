import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Crown,
  KeyRound,
  Landmark,
  MessageCircle,
  Phone,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { LicenseKey, Order, PaymentMethod } from '../../types/marketplace';
import { calculateExtendedCartTotals } from '../../utils/commerce';
import { formatDisplayCurrency, formatNaira } from '../../utils/currency';
import {
  getPaystackOptionLabel,
  resolvePaystackChannels,
  type PaystackPaymentOptionId,
} from '../../utils/paystack';
import { formatProductTypeLabel, getAccentTheme } from '../../utils/theme';
import {
  TINTOL_PAYMENT_DETAILS,
  buildBankTransferWhatsAppMessage,
  buildCallUrl,
  buildWhatsAppUrl,
} from '../../utils/whatsapp';
import { PaystackChannelPicker } from '../common/PaystackChannelPicker';
import { ProductThumbnail } from '../common/ProductThumbnail';
import { trackFunnelEvent } from '../../utils/funnelAnalytics';
import { getClientDeviceFingerprint, sanitizePlainText } from '../../utils/sanitize';

export function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    products,
    coupons,
    appliedCouponCode,
    setAppliedCouponCode,
    addToCart,
    removeFromCart,
    currentUser,
    activeUserMembership,
    activeMembershipPlan,
    activeReferralCode,
    quickLoginAsRole,
    completeCheckout,
    verifyPaystackReference,
    publicServerConfig,
    navigate,
    appearance,
    showToast,
    displayCurrency,
    ngnPerUsd,
  } = useStore();

  const accent = getAccentTheme(appearance.accentTheme);
  const [couponInput, setCouponInput] = useState(appliedCouponCode);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('paystack');
  const [paystackOption, setPaystackOption] = useState<PaystackPaymentOptionId>('all');
  const [transferRef, setTransferRef] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [paystackAuthUrl, setPaystackAuthUrl] = useState<string | null>(null);
  const [isProcessingPaystack, setIsProcessingPaystack] = useState(false);
  const [isVerifyingPaystack, setIsVerifyingPaystack] = useState(false);
  const [completedReceipt, setCompletedReceipt] = useState<{
    order: Order;
    licenses: LicenseKey[];
  } | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [verifyFeedback, setVerifyFeedback] = useState<{
    outcome: 'failed' | 'abandoned' | 'pending' | 'unconfigured' | 'error';
    message: string;
  } | null>(null);
  const [recoveryEmail, setRecoveryEmail] = useState(currentUser?.email || '');
  const [recoveryWhatsapp, setRecoveryWhatsapp] = useState('');
  const [recoverySaved, setRecoverySaved] = useState(false);
  const [acceptedBumpProductId, setAcceptedBumpProductId] = useState<string | null>(null);
  const [upsellLoading, setUpsellLoading] = useState(false);
  const [upsellHandledId, setUpsellHandledId] = useState<string | null>(null);
  const trackedBumpShownRef = useRef<string | null>(null);
  const trackedUpsellShownRef = useRef<string | null>(null);
  const checkoutInFlightRef = useRef(false);

  const getActiveCartSessionId = () => {
    try {
      const existing = window.sessionStorage.getItem('dwc_active_cart_id_v1');
      if (existing) return existing;
      const next = `ac_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      window.sessionStorage.setItem('dwc_active_cart_id_v1', next);
      return next;
    } catch {
      return 'ac_guest';
    }
  };

  useEffect(() => {
    if (currentUser?.email && !recoveryEmail) {
      setRecoveryEmail(currentUser.email);
    }
  }, [currentUser?.email, recoveryEmail]);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const getOrCreateCheckoutIdempotencyKey = (userId: string) => {
    const signature = [
      userId,
      paymentMethod,
      appliedCouponCode || 'none',
      totals.grandTotal,
      cart.map((c) => `${c.productId}:${c.variantId || ''}:${c.tierId || ''}`).sort().join(','),
    ].join('|');
    const storageKey = 'dwc_checkout_idem_v1';
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { signature?: string; key?: string; createdAt?: number };
        if (
          parsed.signature === signature &&
          parsed.key &&
          typeof parsed.createdAt === 'number' &&
          Date.now() - parsed.createdAt < 20 * 60_000
        ) {
          return parsed.key;
        }
      }
      const nextKey = `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify({ signature, key: nextKey, createdAt: Date.now() })
      );
      return nextKey;
    } catch {
      return `idem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }
  };

  const clearCheckoutIdempotencyKey = () => {
    try {
      window.sessionStorage.removeItem('dwc_checkout_idem_v1');
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (!isCartOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCartOpen(false);
        setCompletedReceipt(null);
        setCheckoutError(null);
        return;
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  const isPaidMember = activeUserMembership?.status === 'active' && activeUserMembership.planId === 'paid';
  const userTier: 'free' | 'paid' = isPaidMember ? 'paid' : 'free';

  const enrichedCart = cart.map((item) => {
    const prod = products.find((p) => p.id === item.productId);
    return {
      ...item,
      isPremium: item.isPremium ?? prod?.isPremium ?? false,
    };
  });

  const totals = calculateExtendedCartTotals(
    enrichedCart,
    coupons,
    appliedCouponCode,
    userTier,
    0
  );

  // Resolve one-click Order Bump from items currently in cart
  const activeOrderBump = (() => {
    for (const item of cart) {
      const parentProd = products.find((p) => p.id === item.productId);
      if (!parentProd?.orderBumpProductId) continue;
      const bumpProd = products.find((p) => p.id === parentProd.orderBumpProductId);
      if (!bumpProd) continue;
      const inCartAlready = cart.some((c) => c.productId === bumpProd.id);
      if (inCartAlready && acceptedBumpProductId !== bumpProd.id) continue;
      const bumpPrice =
        typeof parentProd.orderBumpPriceNgn === 'number' && parentProd.orderBumpPriceNgn >= 0
          ? parentProd.orderBumpPriceNgn
          : bumpProd.price;
      const headline =
        parentProd.orderBumpHeadline ||
        `Add ${bumpProd.title} for ${formatNaira(bumpPrice)} more`;
      return {
        parentProductId: parentProd.id,
        bumpProduct: bumpProd,
        bumpPrice,
        headline,
        isChecked: acceptedBumpProductId === bumpProd.id && inCartAlready,
      };
    }
    return null;
  })();

  // Resolve Post-Purchase Upsell for completed order
  const activePostPurchaseUpsell = (() => {
    if (!completedReceipt || completedReceipt.order.status !== 'completed') return null;
    const purchasedIds = new Set(completedReceipt.order.items.map((i) => i.productId));
    for (const item of completedReceipt.order.items) {
      const parentProd = products.find((p) => p.id === item.productId);
      if (!parentProd?.postPurchaseUpsellProductId) continue;
      const upsellProd = products.find((p) => p.id === parentProd.postPurchaseUpsellProductId);
      if (!upsellProd || purchasedIds.has(upsellProd.id)) continue;
      if (upsellHandledId === upsellProd.id) continue;
      const upsellPrice =
        typeof parentProd.postPurchaseUpsellPriceNgn === 'number' &&
        parentProd.postPurchaseUpsellPriceNgn >= 0
          ? parentProd.postPurchaseUpsellPriceNgn
          : Math.round(upsellProd.price * 0.7);
      const headline =
        parentProd.postPurchaseUpsellHeadline ||
        `One-Time Post-Purchase Offer: Add ${upsellProd.title}`;
      return {
        parentProductId: parentProd.id,
        upsellProduct: upsellProd,
        upsellPrice,
        headline,
      };
    }
    return null;
  })();

  useEffect(() => {
    if (isCartOpen && activeOrderBump && trackedBumpShownRef.current !== activeOrderBump.bumpProduct.id) {
      trackedBumpShownRef.current = activeOrderBump.bumpProduct.id;
      trackFunnelEvent('order_bump_shown', {
        bumpProductId: activeOrderBump.bumpProduct.id,
        parentProductId: activeOrderBump.parentProductId,
        priceNgn: activeOrderBump.bumpPrice,
      });
    }
  }, [isCartOpen, activeOrderBump]);

  useEffect(() => {
    if (
      completedReceipt?.order.status === 'completed' &&
      activePostPurchaseUpsell &&
      trackedUpsellShownRef.current !== activePostPurchaseUpsell.upsellProduct.id
    ) {
      trackedUpsellShownRef.current = activePostPurchaseUpsell.upsellProduct.id;
      trackFunnelEvent('post_purchase_upsell_shown', {
        upsellProductId: activePostPurchaseUpsell.upsellProduct.id,
        priceNgn: activePostPurchaseUpsell.upsellPrice,
      });
    }
  }, [completedReceipt, activePostPurchaseUpsell]);

  const handleToggleOrderBump = () => {
    if (!activeOrderBump) return;
    if (activeOrderBump.isChecked) {
      removeFromCart(activeOrderBump.bumpProduct.id);
      setAcceptedBumpProductId(null);
    } else {
      addToCart(activeOrderBump.bumpProduct, undefined, undefined, activeOrderBump.bumpPrice);
      setAcceptedBumpProductId(activeOrderBump.bumpProduct.id);
      trackFunnelEvent('order_bump_accepted', {
        bumpProductId: activeOrderBump.bumpProduct.id,
        parentProductId: activeOrderBump.parentProductId,
        priceNgn: activeOrderBump.bumpPrice,
      });
    }
  };

  const handleAcceptPostPurchaseUpsell = async () => {
    if (!activePostPurchaseUpsell || !completedReceipt) return;
    const { upsellProduct, upsellPrice } = activePostPurchaseUpsell;
    setUpsellLoading(true);
    trackFunnelEvent('post_purchase_upsell_accepted', {
      upsellProductId: upsellProduct.id,
      priceNgn: upsellPrice,
      orderId: completedReceipt.order.id,
    });
    try {
      const resp = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: completedReceipt.order.customerEmail,
          amountNgn: upsellPrice,
          reference: `UPSELL-${completedReceipt.order.id}-${Date.now().toString(36)}`,
          callbackUrl: typeof window !== 'undefined' ? `${window.location.origin}/library?tab=orders` : undefined,
          metadata: {
            upsellForOrderId: completedReceipt.order.id,
            upsellParentProductId: activePostPurchaseUpsell.parentProductId,
            items: [{ productId: upsellProduct.id, quantity: 1 }],
          },
        }),
      });
      const data = (await resp.json()) as {
        configured?: boolean;
        authorizationUrl?: string;
        reference?: string;
      };
      if (data.configured && data.authorizationUrl) {
        setUpsellHandledId(upsellProduct.id);
        window.open(data.authorizationUrl, '_blank', 'noopener,noreferrer');
        showToast(`1-click checkout opened for "${upsellProduct.title}"`);
      } else {
        addToCart(upsellProduct, undefined, undefined, upsellPrice);
        setCompletedReceipt(null);
        setUpsellHandledId(upsellProduct.id);
        showToast(`"${upsellProduct.title}" added at ${formatNaira(upsellPrice)} — ready for checkout!`);
      }
    } catch {
      addToCart(upsellProduct, undefined, undefined, upsellPrice);
      setCompletedReceipt(null);
      setUpsellHandledId(upsellProduct.id);
    } finally {
      setUpsellLoading(false);
    }
  };

  // Capture abandoned-cart contact & items automatically before checkout starts
  useEffect(() => {
    if (!isCartOpen || cart.length === 0) return;
    const cleanEmail = (recoveryEmail || currentUser?.email || '').trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return;
    const timer = window.setTimeout(() => {
      fetch('/api/abandoned-carts/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cartId: getActiveCartSessionId(),
          email: cleanEmail,
          whatsappNumber: sanitizePlainText(recoveryWhatsapp, 24) || undefined,
          items: cart.map((c) => {
            const prod = products.find((p) => p.id === c.productId);
            return {
              productId: c.productId,
              title: prod?.title || c.productId,
              priceNgn: c.unitPrice,
            };
          }),
          totalNgn: totals.grandTotal,
        }),
      })
        .then((r) => {
          if (r.ok) setRecoverySaved(true);
        })
        .catch(() => {});
    }, 600);
    return () => window.clearTimeout(timer);
  }, [isCartOpen, cart, recoveryEmail, recoveryWhatsapp, currentUser?.email, totals.grandTotal]);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedCouponCode(couponInput.trim().toUpperCase());
  };

  const handleCopyGtbAccount = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(TINTOL_PAYMENT_DETAILS.accountNumber).catch(() => {});
    }
    setCopiedAccount(true);
    showToast(`Copied GTB Account ${TINTOL_PAYMENT_DETAILS.accountNumber}`);
    window.setTimeout(() => setCopiedAccount(false), 2000);
  };

  const executeCheckoutForUser = async (overrideUser?: typeof currentUser) => {
    if (checkoutInFlightRef.current) return;
    checkoutInFlightRef.current = true;
    setCheckoutError(null);
    setPaystackAuthUrl(null);
    const activeUser = overrideUser ?? currentUser;
    if (!activeUser) {
      checkoutInFlightRef.current = false;
      setCheckoutError('Sign in to complete checkout, or use Demo Student Checkout below.');
      return;
    }

    let paystackRef = transferRef;
    // A zero-total cart (100% coupon like VIPTEST/DWC100VIP, or free products)
    // requires no payment. Mark it verified so the order is completed and the
    // items are delivered into the customer's Learning & Digital Library.
    let paystackVerified = totals.grandTotal === 0;
    setVerifyFeedback(null);
    trackFunnelEvent('checkout_started', {
      paymentMethod,
      totalNgn: totals.grandTotal,
      itemCount: cart.length,
    });

    if ((paymentMethod === 'paystack' || paymentMethod === 'card') && totals.grandTotal > 0) {
      setIsProcessingPaystack(true);
      const idempotencyKey = getOrCreateCheckoutIdempotencyKey(activeUser.id);
      try {
        const resp = await fetch('/api/paystack/initialize', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': idempotencyKey,
          },
          body: JSON.stringify({
            email: activeUser.email,
            amountNgn: totals.grandTotal,
            channels: resolvePaystackChannels(paystackOption),
            idempotencyKey,
            deviceFingerprint: getClientDeviceFingerprint(),
            reference: `CM-${idempotencyKey.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24)}`,
            callbackUrl: typeof window !== 'undefined' ? window.location.origin + '/library?tab=orders' : undefined,
            metadata: {
              paystackOption,
              userId: activeUser.id,
              couponCode: appliedCouponCode || undefined,
              items: cart.map((c) => ({
                productId: c.productId,
                variantId: c.variantId,
                tierId: c.tierId,
                quantity: 1,
              })),
            },
          }),
        });
        const data = (await resp.json()) as {
          mode?: string;
          configured?: boolean;
          authorizationUrl?: string;
          reference?: string;
          error?: string;
        };
        if (!resp.ok) {
          trackFunnelEvent('payment_failed', { stage: 'initialize', paymentMethod, totalNgn: totals.grandTotal });
          setCheckoutError(
            data.error || 'Paystack initialization failed. Please check your details and retry.'
          );
          setIsProcessingPaystack(false);
          checkoutInFlightRef.current = false;
          return;
        }
        paystackRef = data.reference || paystackRef;
        if (data.configured && data.authorizationUrl) {
          setPaystackAuthUrl(data.authorizationUrl);
        }
      } catch {
        trackFunnelEvent('payment_failed', { stage: 'network', paymentMethod, totalNgn: totals.grandTotal });
        setCheckoutError(
          'Network error or timeout connecting to Paystack. Your card was not charged — please retry.'
        );
        setIsProcessingPaystack(false);
        checkoutInFlightRef.current = false;
        return;
      } finally {
        setIsProcessingPaystack(false);
      }
    }

    const channelNote =
      paymentMethod !== 'gtb_whatsapp' ? `Paystack (${getPaystackOptionLabel(paystackOption)})` : '';
    const mergedOrderNotes = [sanitizePlainText(orderNotes, 300), channelNote]
      .filter(Boolean)
      .join(' · ');

    const res = completeCheckout(overrideUser ?? undefined, {
      paymentMethod,
      paymentReference: sanitizePlainText(paystackRef, 100),
      senderName: sanitizePlainText(activeUser.name, 100),
      orderNotes: mergedOrderNotes,
      paystackVerified,
    });
    checkoutInFlightRef.current = false;
    if (!res.ok || !res.order) {
      setCheckoutError(res.error ?? 'Unable to complete checkout.');
      return;
    }
    clearCheckoutIdempotencyKey();
    if (res.order.status === 'completed') {
      trackFunnelEvent('payment_success', {
        paymentMethod,
        totalNgn: res.order.total,
      });
      fetch('/api/abandoned-carts/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cartId: getActiveCartSessionId(),
          email: res.order.customerEmail,
        }),
      }).catch(() => {});
      fetch('/api/referrals/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referredEmail: res.order.customerEmail,
          orderId: res.order.id,
          orderTotalNgn: res.order.total,
        }),
      }).catch(() => {});
      const firstItem = res.order.items[0];
      if (firstItem) {
        const sameCategoryNext = products.find(
          (p) =>
            p.status === 'published' &&
            p.id !== firstItem.productId &&
            p.category === products.find((x) => x.id === firstItem.productId)?.category &&
            !res.order!.items.some((oi) => oi.productId === p.id)
        );
        fetch('/api/retention/enroll', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: res.order.userId,
            email: res.order.customerEmail,
            whatsappNumber: sanitizePlainText(recoveryWhatsapp, 24) || undefined,
            productId: firstItem.productId,
            productTitle: firstItem.productTitle,
            nextPathProductId: sameCategoryNext?.id,
            nextPathProductTitle: sameCategoryNext?.title,
            purchasedProductIds: res.order.items.map((i) => i.productId),
          }),
        }).catch(() => {});
      }
    }
    setCompletedReceipt({
      order: res.order,
      licenses: res.generatedLicenses ?? [],
    });
    setTransferRef('');
    setOrderNotes('');
  };

  const handleCheckout = () => {
    void executeCheckoutForUser(undefined);
  };

  const handleDemoStudentCheckout = () => {
    setCheckoutError(null);
    const demoUser = quickLoginAsRole('customer');
    if (!demoUser) {
      setCheckoutError('Demo student account unavailable.');
      return;
    }
    void executeCheckoutForUser(demoUser);
  };

  const closeDrawer = () => {
    setCompletedReceipt(null);
    setPaystackAuthUrl(null);
    setCheckoutError(null);
    setIsCartOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart and checkout"
    >
      <div
        ref={drawerRef}
        className="w-full max-w-md min-w-0 bg-white h-full flex flex-col shadow-2xl overflow-x-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#0a192f] text-white border-b-2 border-[#d4af37] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#f5c451]" />
            <h2 className="font-display text-lg font-bold text-white">
              {completedReceipt
                ? completedReceipt.order.status === 'pending'
                  ? paystackAuthUrl
                    ? 'Complete Paystack Settlement'
                    : 'Awaiting GTB Transfer Proof'
                  : 'Order Confirmed'
                : `Shopping Cart (${cart.length})`}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart drawer"
            className="p-1.5 text-slate-300 hover:text-[#f5c451] rounded-md hover:bg-[#112240] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Receipt View After Purchase */}
        {completedReceipt ? (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {completedReceipt.order.status === 'pending' ? (
              completedReceipt.order.paymentMethod !== 'gtb_whatsapp' ? (
                <div className="p-5 rounded-xl bg-[#0a192f] text-white border-2 border-[#d4af37] space-y-4">
                  <div className="flex items-center gap-2.5 text-[#f5c451] font-bold text-base">
                    <CreditCard className="w-5 h-5 shrink-0" />
                    <span>Order {completedReceipt.order.id} · Paystack Payment Required</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    <strong>Zero Access Without Payment:</strong> Your order is recorded as{' '}
                    <strong className="text-amber-400">Pending Settlement</strong>. Course and product
                    access remains locked until actual payment is completed and verified.
                  </p>
                  {paystackAuthUrl ? (
                    <a
                      href={paystackAuthUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3 px-4 text-xs font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-md inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Proceed to Paystack Checkout ({formatNaira(completedReceipt.order.total)})</span>
                    </a>
                  ) : (
                    <div className="p-3 bg-[#112240] border border-[#233554] rounded-md text-xs space-y-1 text-slate-300">
                      <p className="font-semibold text-[#f5c451]">Live Gateway Pending Verification</p>
                      <p>Reference: <code className="font-mono text-white select-all">{completedReceipt.order.paymentReference || 'N/A'}</code></p>
                      <p className="text-[11px] text-slate-400">
                        Once you finish payment on Paystack, click the verification button below or have an Admin confirm in the Admin Console.
                      </p>
                    </div>
                  )}
                  {completedReceipt.order.paymentReference && (
                    <button
                      type="button"
                      disabled={isVerifyingPaystack}
                      onClick={async () => {
                        setIsVerifyingPaystack(true);
                        setVerifyFeedback(null);
                        const check = await verifyPaystackReference(
                          completedReceipt.order.paymentReference!
                        );
                        setIsVerifyingPaystack(false);
                        if (check.verified) {
                          trackFunnelEvent('payment_success', {
                            paymentMethod,
                            totalNgn: completedReceipt.order.total,
                          });
                          fetch('/api/abandoned-carts/convert', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              cartId: getActiveCartSessionId(),
                              email: completedReceipt.order.customerEmail,
                            }),
                          }).catch(() => {});
                          setVerifyFeedback(null);
                          setCompletedReceipt((prev) =>
                            prev ? { ...prev, order: { ...prev.order, status: 'completed' } } : prev
                          );
                          setPaystackAuthUrl(null);
                        } else {
                          const outcome =
                            check.paymentOutcome && check.paymentOutcome !== 'success'
                              ? check.paymentOutcome
                              : 'pending';
                          if (outcome === 'failed' || outcome === 'abandoned' || outcome === 'error') {
                            trackFunnelEvent('payment_failed', { stage: 'verify', outcome });
                          }
                          setVerifyFeedback({ outcome, message: check.message });
                          showToast(check.message);
                        }
                      }}
                      className="w-full py-2.5 px-4 text-xs font-semibold text-[#f5c451] border border-[#d4af37]/60 rounded-md inline-flex items-center justify-center gap-2 hover:bg-[#112240] cursor-pointer disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {isVerifyingPaystack
                          ? 'Checking Paystack Settlement...'
                          : verifyFeedback
                            ? 'Retry Paystack Verification'
                            : 'I Completed Payment — Verify Now'}
                      </span>
                    </button>
                  )}
                  {verifyFeedback && (
                    <div
                      role="alert"
                      className={`p-3 rounded-md border text-xs space-y-1 ${
                        verifyFeedback.outcome === 'failed' || verifyFeedback.outcome === 'error'
                          ? 'bg-rose-950/80 border-rose-500/60 text-rose-100'
                          : 'bg-amber-950/70 border-amber-400/60 text-amber-100'
                      }`}
                    >
                      <p className="font-bold">
                        {verifyFeedback.outcome === 'failed'
                          ? 'Payment Declined / Failed'
                          : verifyFeedback.outcome === 'abandoned'
                            ? 'Payment Abandoned'
                            : verifyFeedback.outcome === 'error'
                              ? 'Verification Network Error'
                              : 'Payment Pending Confirmation'}
                      </p>
                      <p>{verifyFeedback.message}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-5 rounded-xl bg-[#0a192f] text-white border-2 border-[#d4af37] space-y-4">
                  <div className="flex items-center gap-2.5 text-[#f5c451] font-bold text-base">
                    <Clock className="w-5 h-5 shrink-0" />
                    <span>Order {completedReceipt.order.id} · Pending GTB Verification</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    <strong>Safety Verification Rule:</strong> Downloads and courses remain locked
                    until an Admin verifies your GTB transfer of{' '}
                    <strong className="text-[#f5c451] tabular-nums">
                      {formatNaira(completedReceipt.order.total)}
                    </strong>{' '}
                    and clicks Verify GTB & Unlock.
                  </p>

                  <div className="bg-[#112240] border border-[#233554] rounded-lg p-3.5 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Bank</span>
                      <span className="font-bold text-white">
                        {TINTOL_PAYMENT_DETAILS.bankFullName}
                      </span>
                    </div>
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-slate-400">Account Number</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-extrabold text-sm text-[#f5c451] select-all">
                          {TINTOL_PAYMENT_DETAILS.accountNumber}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyGtbAccount}
                          aria-label="Copy GTBank account number"
                          className="p-1 text-slate-300 hover:text-[#f5c451] bg-[#0a192f] rounded cursor-pointer"
                        >
                          {copiedAccount ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Account Name</span>
                      <span className="font-bold text-white">
                        {TINTOL_PAYMENT_DETAILS.accountName}
                      </span>
                    </div>
                  </div>

                  <a
                    href={buildWhatsAppUrl(
                      buildBankTransferWhatsAppMessage({
                        orderId: completedReceipt.order.id,
                        customerName: completedReceipt.order.customerName,
                        customerEmail: completedReceipt.order.customerEmail,
                        items: completedReceipt.order.items.map((i) => i.productTitle),
                        total: completedReceipt.order.total,
                        paymentReference: completedReceipt.order.paymentReference,
                      })
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 px-4 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Send Transfer Receipt on WhatsApp</span>
                  </a>

                  <a
                    href={buildCallUrl()}
                    className="w-full py-2.5 px-4 text-xs font-semibold text-[#f5c451] border border-[#d4af37]/60 rounded-md inline-flex items-center justify-center gap-2 hover:bg-[#112240]"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Payment Desk ({TINTOL_PAYMENT_DETAILS.phoneDisplay})</span>
                  </a>
                </div>
              )
            ) : (
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
                <div className="flex items-center gap-2.5 text-emerald-800 font-bold text-base">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>Order {completedReceipt.order.id} Confirmed</span>
                </div>
                <p className="text-sm text-emerald-900">
                  Instant access unlocked for <strong>{completedReceipt.order.customerName}</strong> (
                  {completedReceipt.order.customerEmail}). Total paid:{' '}
                  <strong className="tabular-nums">
                    {formatNaira(completedReceipt.order.total)}
                  </strong>
                </p>
                <div className="space-y-1.5 pt-1">
                  <p className="text-xs font-bold text-emerald-900">How to access your items:</p>
                  {completedReceipt.order.items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between gap-2 bg-white border border-emerald-200 rounded-md px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-slate-900 truncate">
                        {item.productTitle}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          closeDrawer();
                          navigate(
                            item.productType === 'course'
                              ? `/learn/${item.productId}`
                              : '/library'
                          );
                        }}
                        className="font-bold text-emerald-800 hover:underline shrink-0 cursor-pointer"
                      >
                        {item.productType === 'course' ? 'Start Course →' : 'Download →'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Itemized Receipt Breakdown */}
            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-2 text-xs tabular-nums">
              <p className="font-bold text-slate-900">Itemized Receipt Summary</p>
              {completedReceipt.order.items.map((item) => (
                <div key={item.productId} className="flex justify-between text-slate-700">
                  <span className="truncate pr-2">
                    {item.productTitle}
                    {item.variantName ? ` (${item.variantName})` : ''}
                  </span>
                  <span className="font-semibold shrink-0">{formatNaira(item.price)}</span>
                </div>
              ))}
              <div className="border-t border-slate-200 pt-2 flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatNaira(completedReceipt.order.subtotal)}</span>
              </div>
              {completedReceipt.order.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon Savings</span>
                  <span>-{formatNaira(completedReceipt.order.discount)}</span>
                </div>
              )}
              {(completedReceipt.order.membershipDiscount ?? 0) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Membership Discount</span>
                  <span>-{formatNaira(completedReceipt.order.membershipDiscount!)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-slate-900 pt-1">
                <span>Total Charged</span>
                <span>{formatNaira(completedReceipt.order.total)}</span>
              </div>
              {completedReceipt.order.orderNotes && (
                <p className="text-[11px] text-slate-500 pt-1">
                  Note: {completedReceipt.order.orderNotes}
                </p>
              )}
            </div>

            {completedReceipt.licenses.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#5624d0]" />
                  <span>Generated Software License Keys</span>
                </h3>
                {completedReceipt.licenses.map((lic) => (
                  <div
                    key={lic.id}
                    className="p-4 border border-slate-200 rounded-lg bg-slate-50 space-y-1"
                  >
                    <p className="text-xs font-semibold text-slate-700">
                      {lic.productTitle} · {lic.tierName}
                    </p>
                    <p className="font-mono text-sm font-bold text-slate-900 select-all">
                      {lic.key}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {lic.maxSeats} activation seat(s) ready
                    </p>
                  </div>
                ))}
              </div>
            )}

            {activePostPurchaseUpsell && (
              <div className="p-4 rounded-xl border-2 border-[#d4af37] bg-amber-50 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800">
                    One-Time Post-Purchase Offer
                  </span>
                  <span className="text-xs font-extrabold text-[#0a192f] tabular-nums">
                    {formatNaira(activePostPurchaseUpsell.upsellPrice)}{' '}
                    {activePostPurchaseUpsell.upsellProduct.price > activePostPurchaseUpsell.upsellPrice && (
                      <span className="line-through text-slate-400 font-normal ml-1">
                        {formatNaira(activePostPurchaseUpsell.upsellProduct.price)}
                      </span>
                    )}
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900">
                  {activePostPurchaseUpsell.headline}
                </p>
                <p className="text-xs text-slate-600 line-clamp-2">
                  {activePostPurchaseUpsell.upsellProduct.subtitle}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={upsellLoading}
                    onClick={handleAcceptPostPurchaseUpsell}
                    className="flex-1 py-2.5 px-3 text-xs font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-md cursor-pointer disabled:opacity-60"
                  >
                    {upsellLoading
                      ? 'Preparing 1-Click Offer...'
                      : `Add to my order (${formatNaira(activePostPurchaseUpsell.upsellPrice)})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setUpsellHandledId(activePostPurchaseUpsell.upsellProduct.id)}
                    className="px-3 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    No thanks
                  </button>
                </div>
              </div>
            )}

            {completedReceipt.order.status === 'completed' && (
              <div className="p-4 rounded-lg border border-indigo-200 bg-indigo-50/70 space-y-1.5">
                <p className="text-xs font-bold text-indigo-950">
                  Refer a friend &amp; earn wallet credit
                </p>
                <p className="text-[11px] text-indigo-800">
                  Share your personal referral link from your Digital Library dashboard so friends get a welcome credit on their first purchase and you earn credit too.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    navigate('/library');
                  }}
                  className="text-xs font-bold text-indigo-900 underline cursor-pointer"
                >
                  Get my referral link →
                </button>
              </div>
            )}

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  navigate('/library');
                }}
                className={`w-full py-3 px-4 text-sm font-bold text-white ${accent.primaryBg} ${accent.primaryHoverBg} rounded-md cursor-pointer`}
              >
                Open My Digital Library
              </button>
              <button
                type="button"
                onClick={closeDrawer}
                className="w-full py-2.5 px-4 text-sm font-semibold text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="font-display text-base font-bold text-slate-900">
                    Your cart is empty
                  </p>
                  <p className="text-sm text-slate-500">
                    Explore courses, digital products, and software tools to add items.
                  </p>
                </div>
              ) : (
                cart.map((item) => {
                  const prod = products.find((p) => p.id === item.productId);
                  if (!prod) return null;
                  return (
                    <div
                      key={item.productId}
                      className="flex items-start gap-3.5 pb-4 border-b border-slate-100"
                    >
                      <div className="w-20 h-15 rounded overflow-hidden shrink-0 bg-slate-100">
                        <ProductThumbnail
                          src={prod.thumbnail}
                          alt={prod.title}
                          type={prod.type}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-900 line-clamp-2">
                          {prod.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {formatProductTypeLabel(prod.type, prod.digitalSubType, prod.courseData?.courseFormat)}
                          {item.tierName ? ` · ${item.tierName}` : ''}
                          {item.variantName ? ` · ${item.variantName}` : ''}
                        </p>
                        {item.sku && (
                          <p className="text-[11px] font-mono text-slate-400">SKU: {item.sku}</p>
                        )}
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                            {formatNaira(item.unitPrice)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.productId)}
                            aria-label={`Remove ${prod.title} from cart`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-800 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Totals + Coupon + Order Note + Payment Method + Checkout */}
            {cart.length > 0 && (
              <div className="p-6 border-t border-slate-200 bg-slate-50 space-y-3.5 overflow-y-auto max-h-[64vh]">
                {isPaidMember && (
                  <div className="flex items-center justify-between text-xs bg-[#0a192f] text-[#f5c451] px-3 py-2 rounded-md">
                    <span className="inline-flex items-center gap-1.5 font-bold">
                      <Crown className="w-3.5 h-3.5" />
                      Paid Member Perk Active
                    </span>
                    <span className="font-bold tabular-nums">
                      -50% on Premium Products
                    </span>
                  </div>
                )}

                {activeReferralCode && (
                  <p className="text-[11px] font-semibold text-emerald-700">
                    Partner Referral Attribution Active: <code className="font-mono">{activeReferralCode}</code>
                  </p>
                )}

                {!currentUser && (
                  <div className="p-3 rounded-md border border-slate-200 bg-white space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900">
                        Save Cart &amp; Receipt Contact
                      </p>
                      {recoverySaved && (
                        <span className="text-[10px] font-semibold text-emerald-700">
                          Cart saved
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="cart-recovery-email" className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                          Email Address
                        </label>
                        <input
                          id="cart-recovery-email"
                          type="email"
                          value={recoveryEmail}
                          onChange={(e) => setRecoveryEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full h-8 px-2.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-900"
                        />
                      </div>
                      <div>
                        <label htmlFor="cart-recovery-wa" className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                          WhatsApp (optional)
                        </label>
                        <input
                          id="cart-recovery-wa"
                          type="tel"
                          value={recoveryWhatsapp}
                          onChange={(e) => setRecoveryWhatsapp(e.target.value)}
                          placeholder="+234 803 000 0000"
                          className="w-full h-8 px-2.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                  <label htmlFor="cart-coupon-input" className="text-xs font-bold text-slate-700">
                    Coupon Code (optional, e.g. WELCOME10)
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="cart-coupon-input"
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter coupon code"
                        aria-invalid={Boolean(totals.couponError)}
                        aria-describedby={totals.couponError ? 'cart-coupon-error' : undefined}
                        className="w-full h-9 pl-8 pr-3 text-sm font-mono font-bold tracking-wide text-slate-900 uppercase bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900 placeholder:font-semibold placeholder:text-slate-500"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 h-9 text-xs font-bold text-slate-900 border border-slate-900 rounded-md hover:bg-white cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                  {totals.couponError && (
                    <p id="cart-coupon-error" role="alert" className="text-xs font-medium text-rose-700">{totals.couponError}</p>
                  )}
                  {totals.appliedCoupon && (
                    <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold">
                      <span>
                        Coupon {totals.appliedCoupon.code} applied (
                        {totals.appliedCoupon.discountType === 'percent'
                          ? `${totals.appliedCoupon.value}% off`
                          : `${formatNaira(totals.appliedCoupon.value)} off`}
                        )
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCouponInput('');
                          setAppliedCouponCode('');
                        }}
                        className="underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </form>

                {/* Order Notes */}
                <div>
                  <label htmlFor="cart-order-notes" className="block text-xs font-bold text-slate-700 mb-1">
                    Order Notes / Invoice Memo (optional)
                  </label>
                  <input
                    id="cart-order-notes"
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="e.g., Company billing name or team onboarding request"
                    className="w-full h-8 px-3 text-xs bg-white border border-slate-300 rounded-md"
                  />
                </div>

                {/* Payment Method Switcher */}
                <div className="space-y-2 pt-1 border-t border-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-700">Payment Method</p>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Currency: Nigerian Naira (NGN / ₦)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Accepted: Paystack (Visa, Mastercard, Verve, Bank Transfer, USSD) &amp; Direct GTB Transfer.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('paystack')}
                      className={`px-3 py-2 rounded-md border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        paymentMethod === 'paystack' || paymentMethod === 'card'
                          ? 'bg-[#0a192f] text-[#f5c451] border-[#0a192f]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Paystack / Card</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('gtb_whatsapp')}
                      className={`px-3 py-2 rounded-md border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        paymentMethod === 'gtb_whatsapp'
                          ? 'bg-[#0a192f] text-[#f5c451] border-[#0a192f]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <Landmark className="w-3.5 h-3.5" />
                      <span>GTB + WhatsApp</span>
                    </button>
                  </div>

                  {(paymentMethod === 'paystack' || paymentMethod === 'card') && (
                    <PaystackChannelPicker
                      selectedOption={paystackOption}
                      onSelect={setPaystackOption}
                      paystackConfigured={publicServerConfig.paystackConfigured}
                    />
                  )}

                  {paymentMethod === 'gtb_whatsapp' && (
                    <div className="bg-[#0a192f] text-white border border-[#d4af37] rounded-lg p-3.5 space-y-2.5 text-xs">
                      <p className="font-bold text-[#f5c451]">
                        Direct Bank Transfer Invoice
                      </p>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Place your order below to generate your invoice and reveal official GTBank
                        account details for transfer verification.
                      </p>
                      <div>
                        <label
                          htmlFor="gtb-transfer-ref"
                          className="block text-[11px] font-semibold text-slate-300 mb-1"
                        >
                          Transfer Reference / Sender Name (optional)
                        </label>
                        <input
                          id="gtb-transfer-ref"
                          type="text"
                          value={transferRef}
                          onChange={(e) => setTransferRef(e.target.value)}
                          placeholder="e.g. GTB-NIP-48921 / Sender Name"
                          className="w-full h-8 px-2.5 text-xs bg-[#112240] border border-[#263d66] rounded text-white placeholder:text-slate-400 focus:outline-none focus:border-[#d4af37]"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {activeOrderBump && (
                  <label className="flex items-start gap-2.5 p-3 rounded-lg border-2 border-dashed border-[#d4af37] bg-amber-50/70 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeOrderBump.isChecked}
                      onChange={handleToggleOrderBump}
                      className="mt-0.5 accent-[#0a192f] w-4 h-4 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#0a192f]">
                        {activeOrderBump.headline}
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                        One-click add-on: {activeOrderBump.bumpProduct.title} (
                        <span className="font-bold tabular-nums">
                          +{formatNaira(activeOrderBump.bumpPrice)}
                        </span>
                        )
                      </p>
                    </div>
                  </label>
                )}

                <div className="space-y-1.5 pt-2 border-t border-slate-200 text-sm tabular-nums">
                  <div className="flex justify-between text-slate-600">
                    <span>Product Subtotal</span>
                    <span>{formatNaira(totals.subtotal)}</span>
                  </div>
                  {totals.discount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-medium">
                      <span>
                        Coupon Discount ({totals.appliedCoupon?.code})
                      </span>
                      <span>-{formatNaira(totals.discount)}</span>
                    </div>
                  )}
                  {totals.membershipDiscount > 0 && (
                    <div className="space-y-0.5">
                      <div className="flex justify-between text-emerald-700 font-medium">
                        <span>Paid Member Discount (50% on Premium items)</span>
                        <span>-{formatNaira(totals.membershipDiscount)}</span>
                      </div>
                      {totals.discount > 0 && (
                        <p className="text-[11px] text-slate-500">
                          Combines sequentially: coupon applies first, then 50% member discount on remaining Premium net price.
                        </p>
                      )}
                    </div>
                  )}
                  <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1.5 border-t border-slate-200">
                    <span>Final Amount Before Payment</span>
                    <span>
                      {formatNaira(totals.grandTotal)}
                      {displayCurrency === 'USD' && (
                        <span className="ml-1.5 text-xs font-semibold text-slate-500">
                          (≈ {formatDisplayCurrency(totals.grandTotal, 'USD', ngnPerUsd)})
                        </span>
                      )}
                    </span>
                  </div>
                  {displayCurrency === 'USD' && (
                    <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
                      USD is shown for price display only. Checkout settles in Nigerian Naira (NGN) via Paystack pending international processor activation.
                    </p>
                  )}
                  <div className="pt-1 flex items-center justify-between text-[11px] text-slate-600">
                    <span>Questions before paying?</span>
                    <a
                      href={buildWhatsAppUrl(
                        `Hello Digital Wealth Creators! I have a question about my cart (${cart
                          .map((c) => products.find((p) => p.id === c.productId)?.title || c.productId)
                          .slice(0, 2)
                          .join(', ')}) before checking out.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackFunnelEvent('chat_initiated', {
                          source: 'cart_checkout_whatsapp',
                          totalNgn: totals.grandTotal,
                        })
                      }
                      className="font-bold text-emerald-700 hover:underline inline-flex items-center gap-1"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>Chat on WhatsApp</span>
                    </a>
                  </div>
                </div>

                {checkoutError && (
                  <div
                    role="alert"
                    className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-md p-3 space-y-2"
                  >
                    <p>{checkoutError}</p>
                    <button
                      type="button"
                      onClick={handleCheckout}
                      disabled={isProcessingPaystack}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-rose-700 hover:bg-rose-600 text-white rounded cursor-pointer disabled:opacity-60"
                    >
                      <span>Retry Payment</span>
                    </button>
                  </div>
                )}

                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={isProcessingPaystack}
                    onClick={handleCheckout}
                    className={`w-full py-3 px-4 text-sm font-bold rounded-md transition-colors cursor-pointer disabled:opacity-60 ${
                      paymentMethod === 'gtb_whatsapp'
                        ? 'bg-[#0a192f] hover:bg-[#112240] text-[#f5c451] border border-[#d4af37]'
                        : `text-white ${accent.primaryBg} ${accent.primaryHoverBg}`
                    }`}
                  >
                    {isProcessingPaystack
                      ? 'Connecting Paystack...'
                      : paymentMethod === 'gtb_whatsapp'
                      ? `Place GTB Transfer Order (${formatNaira(totals.grandTotal)})`
                      : `Pay with Paystack (${formatNaira(totals.grandTotal)})`}
                  </button>

                  {!currentUser && (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          const current =
                            typeof window !== 'undefined'
                              ? `${window.location.pathname}${window.location.search}`
                              : '/';
                          try {
                            window.sessionStorage.setItem('dwc_reopen_cart', '1');
                          } catch {
                            // ignore storage errors
                          }
                          setIsCartOpen(false);
                          navigate(
                            current && !current.startsWith('/login')
                              ? `/login?returnTo=${encodeURIComponent(current)}`
                              : '/login'
                          );
                        }}
                        className="w-full py-2.5 px-4 text-xs font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-md cursor-pointer"
                      >
                        Sign In &amp; Return to Checkout
                      </button>
                      {!import.meta.env.PROD && (
                        <button
                          type="button"
                          onClick={handleDemoStudentCheckout}
                          className="w-full py-2.5 px-4 text-xs font-bold text-slate-800 border border-slate-300 bg-white rounded-md hover:bg-slate-50 cursor-pointer"
                        >
                          Instant Demo Student Checkout (Alex Rivera)
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
