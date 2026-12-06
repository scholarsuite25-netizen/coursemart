import { Mail, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ISSUER_NAME } from '../../utils/certificateUtils';
import { TINTOL_PAYMENT_DETAILS, buildCallUrl, buildWhatsAppUrl } from '../../utils/whatsapp';
import { SeoHead } from '../common/SeoHead';
import { DEFAULT_SITE_URL } from '../../utils/seoHead';

export type TrustPolicyMode = 'privacy' | 'terms' | 'refund-policy' | 'contact';

interface TrustPolicyPageProps {
  mode: TrustPolicyMode;
}

export function TrustPolicyPage({ mode }: TrustPolicyPageProps) {
  const { navigate } = useStore();

  const titles: Record<TrustPolicyMode, string> = {
    privacy: 'Privacy Notice (NDPA 2023)',
    terms: 'Terms of Use & Membership Policy',
    'refund-policy': 'Refund & Digital Fulfillment Policy',
    contact: 'Organisation Identity & Learner Support',
  };

  return (
    <main className="max-w-4xl mx-auto px-4 lg:px-8 py-12 space-y-8">
      <SeoHead
        title={`${titles[mode]} — Digital Wealth Creators (DWC)`}
        description={`${titles[mode]} for Digital Wealth Creators (DWC), digitalwealthcreators.org.ng.`}
        canonical={`${DEFAULT_SITE_URL}/${mode}`}
      />

      <div className="bg-[#0a192f] text-white rounded-2xl p-6 sm:p-8 border-b-4 border-[#d4af37] space-y-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#f5c451]">
          <ShieldCheck className="w-4 h-4" />
          <span>{ISSUER_NAME}</span>
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold">{titles[mode]}</h1>
        <p className="text-xs sm:text-sm text-slate-300">
          Official trust, compliance, and learner support information for digitalwealthcreators.org.ng.
        </p>
      </div>

      <nav aria-label="Trust and policy sections" className="flex flex-wrap gap-2">
        {(
          [
            { id: 'contact', label: 'Support & Identity' },
            { id: 'privacy', label: 'Privacy Notice' },
            { id: 'terms', label: 'Terms of Use' },
            { id: 'refund-policy', label: 'Refund Policy' },
          ] as Array<{ id: TrustPolicyMode; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => navigate(`/${item.id}`)}
            className={`px-3.5 py-2 text-xs font-bold rounded-md border cursor-pointer ${
              mode === item.id
                ? 'bg-[#0a192f] text-[#f5c451] border-[#0a192f]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {mode === 'privacy' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4 text-sm text-slate-700 leading-relaxed">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Data Protection &amp; Privacy Notice (NDPA 2023)
          </h2>
          <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
            Business Owner Review Notice: Please confirm that every data category listed below matches your operational data practices and add your official CAC registration number.
          </p>
          <p>
            <strong>Digital Wealth Creators (DWC)</strong> collects and processes the following categories of personal and technical data strictly to operate{' '}
            <code>digitalwealthcreators.org.ng</code>:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Account &amp; Signup Information:</strong> Full name, email address, securely hashed password, optional WhatsApp phone number, course progress, quiz scores, and issued certificate records.
            </li>
            <li>
              <strong>Payment &amp; Order Verification Data:</strong> Order IDs, Paystack transaction references, settlement status, and billing amounts. Card and bank checkout via Paystack is handled directly inside Paystack’s PCI-DSS environment — DWC never stores raw card numbers or CVV codes.
            </li>
            <li>
              <strong>Analytics &amp; Conversion Telemetry:</strong> First-party funnel events (hero CTA clicks, cart actions, checkout milestones), A/B test variant assignments, and (when consented) privacy-respecting session/heatmap instrumentation.
            </li>
            <li>
              <strong>Cookies &amp; Local Storage:</strong> Essential session cookies, cookie-consent preferences (<code>dwc_cookie_consent_v1</code>), and 30-day referral/affiliate attribution cookies (<code>dwc_aff_ref</code>, <code>dwc_user_ref</code>).
            </li>
          </ul>
          <p>
            To request data access, correction, or deletion under the Nigeria Data Protection Act
            (NDPA 2023), email{' '}
            <a
              href="mailto:support@digitalwealthcreators.org.ng"
              className="font-semibold text-[#5624d0] hover:underline"
            >
              support@digitalwealthcreators.org.ng
            </a>
            .
          </p>
        </section>
      )}

      {mode === 'terms' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4 text-sm text-slate-700 leading-relaxed">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Terms of Use, Pricing &amp; Certificate Issuance
          </h2>
          <p>
            All prices on Digital Wealth Creators (DWC) are billed in{' '}
            <strong>Nigerian Naira (NGN / ₦)</strong>: courses at ₦10,000, digital resources at
            ₦5,000, 1-Year Paid Membership at ₦20,000/year, and 15-seat Group Membership Pass at
            ₦75,000 (₦5,000/seat).
          </p>
          <p>
            Purchased digital resources and lab packs are licensed for personal learning use (up to 3
            downloads per purchased item) and may not be redistributed publicly.
          </p>
          <p>
            Certificates are issued by <strong>{ISSUER_NAME}</strong> solely upon 100% completion of
            required lessons and passing scores (80%+) on all graded module quizzes. Certificates
            can be verified anytime at{' '}
            <button
              type="button"
              onClick={() => navigate('/verify-certificate')}
              className="font-semibold text-[#5624d0] hover:underline cursor-pointer"
            >
              /verify-certificate
            </button>
            .
          </p>
        </section>
      )}

      {mode === 'refund-policy' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4 text-sm text-slate-700 leading-relaxed">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Refund &amp; Digital Fulfillment Policy
          </h2>
          <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
            Business Owner Review Notice: Please confirm your exact refund eligibility window and approval criteria with support before publishing as final.
          </p>
          <p>
            Because courses, source lab ZIPs, and downloadable toolkits grant immediate digital
            access upon payment verification, please review the free lesson previews and course
            curriculum before purchase.
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Eligibility Window:</strong> Refund requests may be submitted within{' '}
              <strong>7 days</strong> of purchase for duplicate charges, failed digital fulfillment, or unresolved technical access issues.
            </li>
            <li>
              <strong>How to Request:</strong> Submit a refund request directly from your{' '}
              <strong>Library → Orders</strong> tab or email{' '}
              <a
                href="mailto:support@digitalwealthcreators.org.ng"
                className="font-semibold text-[#5624d0] hover:underline"
              >
                support@digitalwealthcreators.org.ng
              </a>{' '}
              with your Order ID and reason.
            </li>
            <li>
              <strong>How Refunds Are Issued:</strong> Once approved by an administrator in the DWC
              Admin Panel, access to the refunded course/product is automatically revoked and the
              payment record is updated; Paystack card/bank refunds settle back to the original
              payment method within 5–7 business days.
            </li>
          </ul>
          <p>
            Paid Membership (₦20,000 / 1 year) may be cancelled anytime from{' '}
            <button
              type="button"
              onClick={() => navigate('/membership')}
              className="font-semibold text-[#5624d0] hover:underline cursor-pointer"
            >
              /membership
            </button>{' '}
            to prevent future renewal while retaining access through your active expiry date.
          </p>
        </section>
      )}

      {mode === 'contact' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5 text-sm text-slate-700">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Organisation Identity &amp; Learner Support
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="font-bold text-slate-900 flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#0a192f]" />
                <span>Support Email</span>
              </p>
              <a
                href="mailto:support@digitalwealthcreators.org.ng"
                className="text-xs sm:text-sm font-semibold text-[#5624d0] hover:underline break-all"
              >
                support@digitalwealthcreators.org.ng
              </a>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="font-bold text-slate-900 flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#0a192f]" />
                <span>Phone &amp; WhatsApp Desk</span>
              </p>
              <div className="flex flex-wrap gap-3 text-xs font-semibold">
                <a href={buildCallUrl()} className="text-[#0a192f] hover:underline">
                  +234 803 471 0699
                </a>
                <a
                  href={buildWhatsAppUrl('Hello Digital Wealth Creators Support, I need assistance.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 hover:underline inline-flex items-center gap-1"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp Support</span>
                </a>
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#0a192f]" />
                <span>Operating Currency &amp; Settlement</span>
              </p>
              <p className="text-xs text-slate-600">
                Nigerian Naira (NGN / ₦) via Paystack &amp; {TINTOL_PAYMENT_DETAILS.bankName} (
                {TINTOL_PAYMENT_DETAILS.accountName})
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0a192f]" />
                <span>Certificate Issuer</span>
              </p>
              <p className="text-xs text-slate-600">
                {ISSUER_NAME} ·{' '}
                <button
                  type="button"
                  onClick={() => navigate('/verify-certificate')}
                  className="font-semibold text-[#5624d0] hover:underline cursor-pointer"
                >
                  Verify a Certificate
                </button>
              </p>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
