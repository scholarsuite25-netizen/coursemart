import { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileText,
  GraduationCap,
  MessageCircle,
  Quote,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatDisplayCurrency, formatNaira } from '../../utils/currency';
import { trackFunnelEvent } from '../../utils/funnelAnalytics';
import { DEFAULT_SITE_URL } from '../../utils/seoHead';
import { buildCourseSchema, buildOrganizationSchema } from '../../utils/seoSchema';
import { sanitizePlainText } from '../../utils/sanitize';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import { SeoHead } from '../common/SeoHead';

export function MasterclassPage() {
  const { showToast, navigate } = useStore();
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanName = sanitizePlainText(name, 100);
    const cleanWhatsapp = sanitizePlainText(whatsapp, 30);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName || !cleanWhatsapp || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter your full name, WhatsApp number, and a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      const resp = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          whatsapp: cleanWhatsapp,
          email: cleanEmail,
          source: 'masterclass',
        }),
      });
      if (!resp.ok) throw new Error('Unable to register right now.');
      setSubmitted(true);
      showToast('Seat reserved for the Free DWC Masterclass!');
      navigate('/masterclass/thank-you');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit registration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="pb-20 bg-white">
      <SeoHead
        title="Free AI & Vibe Coding Masterclass — Digital Wealth Creators (DWC)"
        description="Reserve your free seat in the Digital Wealth Creators (DWC) live AI & Vibe Coding Masterclass with Samuel B. Omotoso."
        canonical={`${DEFAULT_SITE_URL}/masterclass`}
        ogImage={`${DEFAULT_SITE_URL}/images/dwc-logo.png`}
        jsonLd={buildOrganizationSchema(DEFAULT_SITE_URL)}
      />

      <section className="bg-[#0a192f] text-white border-b-4 border-[#d4af37]">
        <div className="max-w-5xl mx-auto px-4 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/40 text-[#f5c451] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Free Live &amp; On-Demand Class</span>
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
              AI Literacy &amp; Digital Wealth Masterclass
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Learn how Nigerian professionals, educators, and founders use practical AI workflows and Vibe Coding to build real digital products and income streams — with zero prior coding required.
            </p>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-200 pt-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Live demonstration: turning an idea into a deployed web app</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Practical AI tools for SMEs, educators, and consultants</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Free replay link &amp; starter checklist sent via WhatsApp and email</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-5 bg-white text-slate-900 rounded-2xl p-6 shadow-2xl border-2 border-[#d4af37]">
            {submitted ? (
              <div className="space-y-4 text-center py-4">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h2 className="font-display text-xl font-bold text-[#0a192f]">Seat Reserved!</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  We have saved your registration. Join our WhatsApp class updates or explore our full courses below.
                </p>
                <a
                  href={buildWhatsAppUrl(`Hello DWC! I just registered for the Free Masterclass (${name}).`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-600 rounded-md inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Join WhatsApp Group</span>
                </a>
                <button
                  type="button"
                  onClick={() => navigate('/courses')}
                  className="w-full py-2.5 px-4 text-xs font-bold text-[#0a192f] border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  Browse All Courses
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#0a192f]">
                    Reserve Your Free Seat
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">100% free access. Instant confirmation.</p>
                </div>
                {error && (
                  <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded p-2.5">
                    {error}
                  </p>
                )}
                <div>
                  <label htmlFor="mc-name" className="block text-xs font-bold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    id="mc-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="mc-wa" className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp Number
                  </label>
                  <input
                    id="mc-wa"
                    type="tel"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+234 803 000 0000"
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="mc-email" className="block text-xs font-bold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    id="mc-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 text-sm font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-md cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Reserving Seat...' : 'Register Free Now'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 lg:px-8 pt-12">
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5624d0]">
            Student Feedback
          </span>
          <h2 className="font-display text-2xl font-extrabold text-[#0a192f] mt-1">
            What Past Participants Say
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {COURSE_TESTIMONIALS.map((t) => (
            <blockquote
              key={t.name}
              className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <Quote className="w-5 h-5 text-[#d4af37]" />
                <p className="text-sm text-slate-700 leading-relaxed">“{t.quote}”</p>
              </div>
              <footer className="pt-2 border-t border-slate-200">
                <p className="text-xs font-bold text-[#0a192f]">{t.name}</p>
                <p className="text-[11px] text-slate-500">{t.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
    </main>
  );
}

export function MasterclassThankYouPage() {
  const { navigate } = useStore();
  const whatsappGroupHref = buildWhatsAppUrl(
    'Hello Digital Wealth Creators! I just registered for the Free Masterclass and want to join the WhatsApp Group.'
  );

  return (
    <main className="pb-20 bg-white">
      <SeoHead
        title="Seat Reserved — Join Masterclass WhatsApp Group | Digital Wealth Creators"
        description="Thank you for registering for the Free Digital Wealth Creators (DWC) Masterclass. Join the WhatsApp Group for class link and updates."
        canonical={`${DEFAULT_SITE_URL}/masterclass/thank-you`}
        ogImage={`${DEFAULT_SITE_URL}/images/dwc-logo.png`}
      />

      <section className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border-2 border-[#d4af37] shadow-xl p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0a192f]">
            Thank You — Your Seat Is Reserved!
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-lg mx-auto">
            Your registration for the Free AI &amp; Digital Wealth Masterclass has been saved. Click the button below to join the WhatsApp group and receive your live class link, reminders, and starter checklist.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={whatsappGroupHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-6 py-3.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg inline-flex items-center justify-center gap-2 shadow-md transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
              <span>Join WhatsApp Group</span>
            </a>
            <button
              type="button"
              onClick={() => navigate('/courses/ai-for-beginners?code=MASTERCLASS20')}
              className="w-full sm:w-auto px-6 py-3.5 text-sm font-bold text-[#0a192f] border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Explore AI for Beginners
            </button>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200 text-left bg-[#0a192f] text-white rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#d4af37]/20 text-[#f5c451] text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Special Attendee Offer</span>
              </span>
              <span className="text-xs font-mono font-bold bg-white/10 px-2.5 py-1 rounded text-[#f5c451]">
                Code: MASTERCLASS20
              </span>
            </div>
            <h2 className="font-display text-xl font-extrabold">
              Masterclass attendees get 20% off
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Lock in your 20% masterclass attendee discount right now using code <strong>MASTERCLASS20</strong> via Paystack checkout:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('/courses/ai-for-beginners?code=MASTERCLASS20')}
                className="w-full py-3 px-4 text-xs sm:text-sm font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <CreditCard className="w-4 h-4 shrink-0" />
                <span>AI for Beginners — ₦8,000 (Paystack)</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/courses/ai-for-executives?code=MASTERCLASS20')}
                className="w-full py-3 px-4 text-xs sm:text-sm font-bold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <CreditCard className="w-4 h-4 shrink-0" />
                <span>AI for Executives — ₦20,000 (Paystack)</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 lg:px-8 pt-12">
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5624d0]">
            Student Feedback
          </span>
          <h2 className="font-display text-2xl font-extrabold text-[#0a192f] mt-1">
            What Past Participants Say
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {COURSE_TESTIMONIALS.map((t) => (
            <blockquote
              key={t.name}
              className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <Quote className="w-5 h-5 text-[#d4af37]" />
                <p className="text-sm text-slate-700 leading-relaxed">“{t.quote}”</p>
              </div>
              <footer className="pt-2 border-t border-slate-200">
                <p className="text-xs font-bold text-[#0a192f]">{t.name}</p>
                <p className="text-[11px] text-slate-500">{t.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
    </main>
  );
}

const COURSE_TRACKS = {
  'ai-for-beginners': {
    slug: 'ai-for-beginners',
    title: 'AI for Beginners: Practical Everyday Productivity & Digital Skills',
    priceNgn: 10000,
    subtitle:
      'Step-by-step foundational training for students, educators, and professionals starting from scratch with AI tools and modern digital workflows.',
    outcomes: [
      'Master structured prompting for writing, research, and daily work',
      'Automate repetitive office, teaching, and administrative tasks',
      'Build and publish your first AI-assisted web project or digital resource',
      'Earn an official verifiable DWC Certificate upon completion',
    ],
  },
  'ai-for-executives': {
    slug: 'ai-for-executives',
    title: 'AI for Executives: Strategy, Governance & Enterprise Deployment',
    priceNgn: 25000,
    subtitle:
      'Executive-level program led by Samuel B. Omotoso & DWC Faculty covering AI governance, ROI roadmaps, workforce upskilling, and NDPA 2023 compliance.',
    outcomes: [
      'Design department-wide AI adoption roadmaps with measurable ROI',
      'Establish NDPA 2023 data privacy and enterprise AI governance guardrails',
      'Lead high-impact digital transformation across teams and institutions',
      'Includes executive templates, policy frameworks, and DWC certification',
    ],
  },
} as const;

const COURSE_TESTIMONIALS = [
  {
    name: 'Adebayo O. (Placeholder — Replace Later)',
    role: 'Educator & School Administrator, Ibadan',
    quote:
      'Before this training I thought AI was only for programmers. Within one weekend I built a working digital resource hub for my students.',
  },
  {
    name: 'Chidinma E. (Placeholder — Replace Later)',
    role: 'SME Founder, Lagos',
    quote:
      'The step-by-step Nigerian-context workflows saved my team at least 10 hours every week on customer replies, proposals, and marketing.',
  },
  {
    name: 'Tunde K. (Placeholder — Replace Later)',
    role: 'Operations Lead, Abuja',
    quote:
      'Clear, practical, and zero fluff. Paystack enrollment was instant and the NDPA 2023 governance checklist alone was worth the fee.',
  },
] as const;

function formatCountdown(msRemaining: number) {
  const totalSeconds = Math.max(0, Math.floor(msRemaining / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
  };
}

export function CourseTrackCheckoutPage({
  track,
}: {
  track: 'ai-for-beginners' | 'ai-for-executives';
}) {
  const { displayCurrency, ngnPerUsd, showToast, navigate } = useStore();
  const info = COURSE_TRACKS[track];
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [discountCode, setDiscountCode] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return (params.get('code') || '').trim().toUpperCase();
    }
    return '';
  });
  const [msRemaining, setMsRemaining] = useState(48 * 60 * 60 * 1000);
  const [loading, setLoading] = useState(false);
  const [payUrl, setPayUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const key = 'dwc_masterclass_offer_deadline';
    let deadline = Date.now() + 48 * 60 * 60 * 1000;
    try {
      const saved = window.localStorage.getItem(key);
      if (saved && Number(saved) > Date.now()) {
        deadline = Number(saved);
      } else {
        window.localStorage.setItem(key, String(deadline));
      }
    } catch {
      // ignore storage errors
    }
    const tick = () => setMsRemaining(Math.max(0, deadline - Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hasMasterclassDiscount = discountCode.trim().toUpperCase() === 'MASTERCLASS20';
  const finalPriceNgn = hasMasterclassDiscount ? Math.round(info.priceNgn * 0.8) : info.priceNgn;
  const countdown = formatCountdown(msRemaining);

  const handleEnrollAndPay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanName = sanitizePlainText(name, 100);
    const cleanEmail = email.trim().toLowerCase();
    const cleanWhatsapp = sanitizePlainText(whatsapp, 30);
    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter your full name and valid email address.');
      return;
    }

    setLoading(true);
    try {
      await fetch('/api/enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          whatsapp: cleanWhatsapp,
          courseSlug: info.slug,
          courseTitle: info.title,
          priceNgn: finalPriceNgn,
          discountCode: hasMasterclassDiscount ? 'MASTERCLASS20' : '',
        }),
      }).catch(() => {});

      trackFunnelEvent('checkout_started', {
        trackSlug: info.slug,
        totalNgn: finalPriceNgn,
      });

      const psResp = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          amountNgn: finalPriceNgn,
          reference: `DWC-${info.slug.toUpperCase().slice(0, 10)}-${Date.now().toString(36)}`,
          callbackUrl: `${typeof window !== 'undefined' ? window.location.origin : DEFAULT_SITE_URL}/library?tab=orders`,
          metadata: {
            trackSlug: info.slug,
            customerName: cleanName,
            whatsapp: cleanWhatsapp,
            discountCode: hasMasterclassDiscount ? 'MASTERCLASS20' : '',
          },
        }),
      });
      const psJson = (await psResp.json()) as {
        authorizationUrl?: string;
        configured?: boolean;
        error?: string;
      };
      if (!psResp.ok) {
        throw new Error(psJson.error || 'Unable to initialize Paystack checkout.');
      }
      if (psJson.authorizationUrl) {
        setPayUrl(psJson.authorizationUrl);
        window.location.href = psJson.authorizationUrl;
      } else {
        showToast('Enrollment recorded! Complete settlement via WhatsApp or Paystack.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Checkout initialization failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="pb-20 bg-white">
      <SeoHead
        title={`${info.title} — Digital Wealth Creators (DWC)`}
        description={info.subtitle}
        canonical={`${DEFAULT_SITE_URL}/courses/${info.slug}`}
        ogImage={`${DEFAULT_SITE_URL}/images/dwc-logo.png`}
        jsonLd={buildCourseSchema(
          {
            id: `track-${info.slug}`,
            slug: info.slug,
            title: info.title,
            subtitle: info.subtitle,
            description: info.subtitle,
            type: 'course',
            category: 'AI',
            instructorId: 'inst-omotoso',
            instructorName: 'Samuel B. Omotoso',
            instructorRole: 'Lead Promoter',
            instructorAvatar: '/images/dwc-logo.png',
            price: info.priceNgn,
            originalPrice: info.priceNgn * 2,
            rating: 4.9,
            reviewCount: 0,
            studentsCount: 0,
            thumbnail: '/images/dwc-logo.png',
            level: track === 'ai-for-executives' ? 'Advanced' : 'Beginner',
            language: 'English',
            updatedAt: '2026-12-10',
            status: 'published',
            featured: true,
            learningOutcomes: [...info.outcomes],
            requirements: ['Internet-connected laptop or smartphone'],
            formatLabel: 'Self-Paced + Live Support',
          },
          DEFAULT_SITE_URL
        )}
      />

      <section className="bg-[#0a192f] text-white border-b-4 border-[#d4af37]">
        <div className="max-w-5xl mx-auto px-4 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/40 text-[#f5c451] text-xs font-bold uppercase tracking-wider">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>One-Time Purchase · Instant Access</span>
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
              {info.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{info.subtitle}</p>
            <div className="flex flex-wrap items-baseline gap-3 pt-1 tabular-nums">
              <span className="font-display text-3xl font-extrabold text-[#f5c451]">
                {formatDisplayCurrency(finalPriceNgn, displayCurrency, ngnPerUsd)}
              </span>
              {hasMasterclassDiscount && (
                <span className="text-sm line-through text-slate-400">
                  {formatDisplayCurrency(info.priceNgn, displayCurrency, ngnPerUsd)}
                </span>
              )}
              {displayCurrency === 'USD' && (
                <span className="text-xs text-slate-300">({formatNaira(finalPriceNgn)})</span>
              )}
              <span className="text-xs text-slate-400">One-time payment</span>
            </div>

            <div className="inline-flex flex-wrap items-center gap-3 px-4 py-2.5 rounded-xl bg-white/10 border border-[#d4af37]/40 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#f5c451]">
                <Clock className="w-4 h-4" />
                <span>Masterclass 20% Off Offer Ends In:</span>
              </span>
              <span className="font-mono font-extrabold text-white tracking-wider tabular-nums">
                {countdown.hours}h : {countdown.minutes}m : {countdown.seconds}s
              </span>
              <span className="text-slate-300">
                Use code <strong className="text-[#f5c451]">MASTERCLASS20</strong>
              </span>
            </div>
            <ul className="space-y-2.5 pt-2 text-xs sm:text-sm text-slate-200">
              {info.outcomes.map((o) => (
                <li key={o} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{o}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 bg-white text-slate-900 rounded-2xl p-6 shadow-2xl border-2 border-[#d4af37]">
            <form onSubmit={handleEnrollAndPay} className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#0a192f]">
                  Enroll &amp; Pay with Paystack
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cards, Bank Transfer, and USSD accepted via Paystack.
                </p>
              </div>
              {error && (
                <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded p-2.5">
                  {error}
                </p>
              )}
              <div>
                <label htmlFor="enr-name" className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  id="enr-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="enr-email" className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  id="enr-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="enr-wa" className="block text-xs font-bold text-slate-700 mb-1">
                  WhatsApp Number (optional)
                </label>
                <input
                  id="enr-wa"
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+234 803 000 0000"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="enr-code" className="block text-xs font-bold text-slate-700 mb-1">
                  Masterclass Discount Code (optional)
                </label>
                <input
                  id="enr-code"
                  type="text"
                  value={discountCode}
                  onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                  placeholder="MASTERCLASS20 for 20% off"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md uppercase"
                />
                {hasMasterclassDiscount && (
                  <p className="text-[11px] font-semibold text-emerald-700 mt-1">
                    20% Masterclass discount applied ({formatNaira(finalPriceNgn)})
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 text-sm font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-md inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <CreditCard className="w-4 h-4" />
                <span>{loading ? 'Connecting to Paystack...' : `Pay ${formatNaira(finalPriceNgn)} Now`}</span>
              </button>
              {payUrl && (
                <a
                  href={payUrl}
                  className="block text-center text-xs font-bold text-[#5624d0] underline"
                >
                  Continue to Paystack Checkout →
                </a>
              )}
              <button
                type="button"
                onClick={() => navigate('/courses')}
                className="w-full text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
              >
                Explore full catalog
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 lg:px-8 pt-12">
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5624d0]">
            Student Feedback
          </span>
          <h2 className="font-display text-2xl font-extrabold text-[#0a192f] mt-1">
            What Past Participants Say
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {COURSE_TESTIMONIALS.map((t) => (
            <blockquote
              key={t.name}
              className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <Quote className="w-5 h-5 text-[#d4af37]" />
                <p className="text-sm text-slate-700 leading-relaxed">“{t.quote}”</p>
              </div>
              <footer className="pt-2 border-t border-slate-200">
                <p className="text-xs font-bold text-[#0a192f]">{t.name}</p>
                <p className="text-[11px] text-slate-500">{t.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
    </main>
  );
}

const CORPORATE_PRICING_TIERS = [
  {
    name: 'Starter Team (10 Staff)',
    staffCount: '10 staff',
    priceNgn: 250000,
    perStaff: '₦25,000 per staff',
    format: '1-Day Intensive (On-site Anywhere in Nigeria / Live Virtual) + 30-Day Replay & Templates',
  },
  {
    name: 'Growth Team (20 Staff)',
    staffCount: '20 staff',
    priceNgn: 450000,
    perStaff: '₦22,500 per staff',
    format: '2-Day Hands-On Bootcamp + Department Workflow Playbooks + Certificates',
  },
  {
    name: 'Enterprise Cohort (50 Staff)',
    staffCount: '50 staff',
    priceNgn: 950000,
    perStaff: '₦19,000 per staff',
    format: 'Custom Multi-Department Program + Executive AI Governance & NDPA 2023 Audit',
  },
] as const;

const IBADAN_PARTNER_LOGOS = [
  { name: 'National Tech Collective', tag: 'Placeholder Logo 1' },
  { name: 'Nigerian SME Alliance', tag: 'Placeholder Logo 2' },
  { name: 'Premier Educators Network', tag: 'Placeholder Logo 3' },
  { name: 'Executive Business Group', tag: 'Placeholder Logo 4' },
] as const;

export function CorporateTrainingPage() {
  const { showToast } = useStore();
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [teamSize, setTeamSize] = useState('10 staff (₦250,000)');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownloadProposalPdf = () => {
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>DWC Corporate AI Training Proposal</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0a192f; margin: 40px; line-height: 1.5; }
    h1 { font-size: 24px; margin-bottom: 4px; }
    h2 { font-size: 16px; margin-top: 24px; border-bottom: 2px solid #d4af37; padding-bottom: 4px; }
    .meta { color: #475569; font-size: 12px; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; font-size: 13px; }
    th { background: #0a192f; color: #fff; }
  </style>
</head>
<body>
  <h1>Corporate AI &amp; Digital Productivity Training Proposal</h1>
  <div class="meta">Digital Wealth Creators (DWC) · Lead Trainer: Samuel B. Omotoso · CAC Reg. No.: IBZ031596 · support@digitalwealthcreators.org.ng · +234 803 471 0699</div>

  <h2>1. What We Teach</h2>
  <ul>
    <li><strong>AI Productivity for Staff:</strong> Document drafting, reporting, customer support, and daily workflow speed.</li>
    <li><strong>No-Code &amp; Automation Workflows:</strong> Turning repetitive admin processes into automated systems.</li>
    <li><strong>Executive AI Strategy &amp; NDPA 2023 Governance:</strong> Safe data handling, policy frameworks, and ROI roadmaps.</li>
  </ul>

  <h2>2. Who We Have Trained (Editable Placeholders)</h2>
  <ul>
    <li>[Placeholder Client 1 — e.g., Secondary &amp; Tertiary Educators Cohort, Nigeria]</li>
    <li>[Placeholder Client 2 — e.g., SME Operations &amp; Admin Teams, Nationwide]</li>
    <li>[Placeholder Client 3 — e.g., Youth &amp; Professional Digital Skills Fellows (2,000+ trained)]</li>
  </ul>

  <h2>3. Corporate Training Packages</h2>
  <table>
    <thead>
      <tr><th>Package</th><th>Team Size</th><th>Investment</th><th>Deliverables</th></tr>
    </thead>
    <tbody>
      ${CORPORATE_PRICING_TIERS.map(
        (t) =>
          `<tr><td>${t.name}</td><td>${t.staffCount}</td><td>₦${t.priceNgn.toLocaleString()} (${t.perStaff})</td><td>${t.format}</td></tr>`
      ).join('')}
    </tbody>
  </table>

  <p style="margin-top:24px;font-size:12px;color:#475569;">To confirm dates or customize this proposal, visit https://digitalwealthcreators.org.ng/corporate-training or message +234 803 471 0699.</p>
</body>
</html>`;
    const popup = window.open('', '_blank', 'width=900,height=700');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
      popup.focus();
      setTimeout(() => popup.print(), 300);
    } else {
      window.print();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!companyName.trim() || !contactName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please provide your company name, contact person, and valid work email.');
      return;
    }
    setSubmitting(true);
    try {
      const resp = await fetch('/api/corporate-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: sanitizePlainText(companyName, 120),
          contactName: sanitizePlainText(contactName, 100),
          email: email.trim().toLowerCase(),
          whatsapp: sanitizePlainText(whatsapp, 30),
          teamSize: sanitizePlainText(teamSize, 40),
          notes: sanitizePlainText(notes, 400),
        }),
      });
      if (!resp.ok) throw new Error('Unable to submit booking request.');
      setSubmitted(true);
      showToast('Corporate training request received!');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="pb-20 bg-white">
      <SeoHead
        title="Corporate & Institutional AI Training — Digital Wealth Creators (DWC)"
        description="Book Samuel B. Omotoso and the DWC Faculty for bespoke corporate AI training, workforce upskilling, and executive workshops."
        canonical={`${DEFAULT_SITE_URL}/corporate-training`}
        ogImage={`${DEFAULT_SITE_URL}/images/dwc-logo.png`}
        jsonLd={buildOrganizationSchema(DEFAULT_SITE_URL)}
      />

      <section className="bg-[#0a192f] text-white border-b-4 border-[#d4af37]">
        <div className="max-w-5xl mx-auto px-4 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/40 text-[#f5c451] text-xs font-bold uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5" />
              <span>Corporate &amp; Institutional Training</span>
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
              Book DWC for Your Organization
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Equip your staff, educators, or leadership team with hands-on AI literacy, automation workflows, and corporate governance led by Samuel B. Omotoso (FCIA, MILR, M.Sc. Social Work, PGD Mass Comm, B.A. English, MNIM).
            </p>
            <div className="space-y-2.5 pt-2 text-xs sm:text-sm text-slate-200">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#f5c451] shrink-0" />
                <span>On-site (Nigeria) or live virtual cohorts for 10 to 500+ staff</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Tailored to your sector, workflows, and NDPA 2023 compliance</span>
              </div>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleDownloadProposalPdf}
                className="px-5 py-3 text-xs sm:text-sm font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-lg inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Corporate Proposal (PDF)</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white text-slate-900 rounded-2xl p-6 shadow-2xl border-2 border-[#d4af37]">
            {submitted ? (
              <div className="space-y-4 text-center py-6">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h2 className="font-display text-xl font-bold text-[#0a192f]">Booking Request Received</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Thank you! Our executive desk will respond within 24 hours with a tailored training proposal and available dates.
                </p>
                <a
                  href={buildWhatsAppUrl(
                    `Hello DWC! We submitted a Corporate Training request for ${companyName} (${teamSize}).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-600 rounded-md"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Fast-Track on WhatsApp</span>
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-[#0a192f]">
                    Request Quote
                  </h2>
                  <p className="text-xs text-slate-500">CAC Reg. No.: IBZ031596 · Instant Google Sheet Sync</p>
                </div>
                {error && (
                  <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded p-2.5">
                    {error}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="corp-company" className="block text-xs font-bold text-slate-700 mb-1">
                      Company / Organization
                    </label>
                    <input
                      id="corp-company"
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Organization name"
                      className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="corp-contact" className="block text-xs font-bold text-slate-700 mb-1">
                      Contact Person
                    </label>
                    <input
                      id="corp-contact"
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Full name"
                      className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="corp-email" className="block text-xs font-bold text-slate-700 mb-1">
                      Work Email
                    </label>
                    <input
                      id="corp-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="corp-wa" className="block text-xs font-bold text-slate-700 mb-1">
                      WhatsApp / Phone
                    </label>
                    <input
                      id="corp-wa"
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="+234 803 000 0000"
                      className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="corp-size" className="block text-xs font-bold text-slate-700 mb-1">
                    Estimated Team Size
                  </label>
                  <select
                    id="corp-size"
                    value={teamSize}
                    onChange={(e) => setTeamSize(e.target.value)}
                    className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value="10 staff (₦250,000)">10 staff — ₦250,000</option>
                    <option value="20 staff (₦450,000)">20 staff — ₦450,000</option>
                    <option value="50 staff (₦950,000)">50 staff — ₦950,000</option>
                    <option value="50+ staff (Custom Quote)">50+ staff — Custom Quote</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="corp-notes" className="block text-xs font-bold text-slate-700 mb-1">
                    Training Goals &amp; Preferred Dates
                  </label>
                  <textarea
                    id="corp-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Tell us about your team's goals, preferred format (in-person/virtual), and timeline..."
                    className="w-full p-2.5 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 text-sm font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-md cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Submitting Quote Request...' : 'Request Quote'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 lg:px-8 pt-12 space-y-12">
        {/* Trusted by teams across Nigeria & worldwide */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Trusted by teams across Nigeria &amp; beyond
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {IBADAN_PARTNER_LOGOS.map((logo) => (
              <div
                key={logo.name}
                className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col items-center justify-center gap-1"
              >
                <Building2 className="w-5 h-5 text-[#0a192f]" />
                <span className="text-xs font-bold text-[#0a192f]">{logo.name}</span>
                <span className="text-[10px] text-slate-400">{logo.tag}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Corporate Proposal Overview & Pricing */}
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#5624d0]">
                Corporate Training Proposal
              </span>
              <h2 className="font-display text-2xl font-extrabold text-[#0a192f] mt-1">
                What We Teach, Past Cohorts &amp; Team Pricing
              </h2>
            </div>
            <button
              type="button"
              onClick={handleDownloadProposalPdf}
              className="px-4 py-2.5 text-xs font-bold text-white bg-[#0a192f] hover:bg-[#13294b] rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#f5c451]" />
              <span>Download Proposal as PDF</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-[#0a192f]">What We Teach</h3>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Practical AI Productivity for Operations, Admin, Sales &amp; Teaching Teams</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>No-Code &amp; Workflow Automation (Reports, Customer Replies, SOPs)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Executive AI Strategy, Risk Control &amp; NDPA 2023 Data Compliance</span>
                </li>
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-[#0a192f]">
                Who We Have Trained (Editable Placeholders)
              </h3>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
                  <span>[Placeholder Organization 1 — Educators &amp; School Leaders Nationwide]</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
                  <span>[Placeholder Organization 2 — Corporate &amp; SME Operations Teams]</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
                  <span>2,000+ Educators, Librarians &amp; Youths Trained Across Nigeria</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {CORPORATE_PRICING_TIERS.map((tier) => (
              <div
                key={tier.name}
                className="bg-white border-2 border-slate-200 hover:border-[#d4af37] rounded-xl p-6 flex flex-col justify-between space-y-4 transition-colors"
              >
                <div className="space-y-2">
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#5624d0]">
                    {tier.staffCount}
                  </span>
                  <h3 className="font-display text-lg font-extrabold text-[#0a192f]">{tier.name}</h3>
                  <p className="font-display text-2xl font-extrabold text-[#0a192f] tabular-nums">
                    {formatNaira(tier.priceNgn)}
                  </p>
                  <p className="text-xs font-semibold text-emerald-700">{tier.perStaff}</p>
                  <p className="text-xs text-slate-600 leading-relaxed pt-1">{tier.format}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTeamSize(`${tier.staffCount} (${formatNaira(tier.priceNgn)})`);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="w-full py-2.5 px-4 text-xs font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-lg cursor-pointer"
                >
                  Request Quote for {tier.staffCount}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 lg:px-8 pt-12">
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5624d0]">
            Student Feedback
          </span>
          <h2 className="font-display text-2xl font-extrabold text-[#0a192f] mt-1">
            What Past Participants Say
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {COURSE_TESTIMONIALS.map((t) => (
            <blockquote
              key={t.name}
              className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <Quote className="w-5 h-5 text-[#d4af37]" />
                <p className="text-sm text-slate-700 leading-relaxed">“{t.quote}”</p>
              </div>
              <footer className="pt-2 border-t border-slate-200">
                <p className="text-xs font-bold text-[#0a192f]">{t.name}</p>
                <p className="text-[11px] text-slate-500">{t.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
    </main>
  );
}

export function DomainsOfferPage() {
  const { showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [domainName, setDomainName] = useState('');
  const [offerNgn, setOfferNgn] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !domainName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter your name, valid email, and the domain name.');
      return;
    }
    setSubmitting(true);
    try {
      const resp = await fetch('/api/domain-offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: sanitizePlainText(name, 100),
          email: email.trim().toLowerCase(),
          whatsapp: sanitizePlainText(whatsapp, 30),
          notes: `Domain: ${sanitizePlainText(domainName, 120)} | Offer: ${sanitizePlainText(offerNgn || 'Negotiable', 60)}`,
        }),
      });
      if (!resp.ok) throw new Error('Unable to submit domain offer.');
      setSubmitted(true);
      showToast('Domain offer submitted!');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="pb-20 bg-white">
      <SeoHead
        title="Premium Domain Acquisition & Offers — Digital Wealth Creators (DWC)"
        description="Submit a domain acquisition offer or custom domain inquiry directly to Digital Wealth Creators (DWC)."
        canonical={`${DEFAULT_SITE_URL}/domains`}
        ogImage={`${DEFAULT_SITE_URL}/images/dwc-logo.png`}
        jsonLd={buildOrganizationSchema(DEFAULT_SITE_URL)}
      />

      <section className="bg-[#0a192f] text-white border-b-4 border-[#d4af37]">
        <div className="max-w-3xl mx-auto px-4 lg:px-8 py-12 lg:py-16 space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold">
              Domain Acquisition &amp; Offer Desk
            </h1>
            <p className="text-sm text-slate-300">
              Submit an offer or domain transfer inquiry directly to our portfolio desk.
            </p>
          </div>
          <div className="bg-white text-slate-900 rounded-2xl p-6 shadow-2xl border-2 border-[#d4af37]">
            {submitted ? (
              <div className="text-center py-6 space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h2 className="font-display text-xl font-bold text-[#0a192f]">Offer Received</h2>
                <p className="text-xs text-slate-600">
                  We have logged your offer for <strong>{domainName}</strong> and will respond within 24 hours.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {error && (
                  <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded p-2.5">
                    {error}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="dom-name" className="block text-xs font-bold text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      id="dom-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="dom-email" className="block text-xs font-bold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      id="dom-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="dom-domain" className="block text-xs font-bold text-slate-700 mb-1">
                      Domain Name
                    </label>
                    <input
                      id="dom-domain"
                      type="text"
                      required
                      value={domainName}
                      onChange={(e) => setDomainName(e.target.value)}
                      placeholder="e.g. brandname.org.ng"
                      className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="dom-offer" className="block text-xs font-bold text-slate-700 mb-1">
                      Offer Amount (NGN / USD)
                    </label>
                    <input
                      id="dom-offer"
                      type="text"
                      value={offerNgn}
                      onChange={(e) => setOfferNgn(e.target.value)}
                      placeholder="e.g. ₦250,000"
                      className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="dom-wa" className="block text-xs font-bold text-slate-700 mb-1">
                      WhatsApp (optional)
                    </label>
                    <input
                      id="dom-wa"
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="+234 803 000 0000"
                      className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 text-sm font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-md cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Submitting Offer...' : 'Submit Domain Offer'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 lg:px-8 pt-12">
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5624d0]">
            Student Feedback
          </span>
          <h2 className="font-display text-2xl font-extrabold text-[#0a192f] mt-1">
            What Past Participants Say
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {COURSE_TESTIMONIALS.map((t) => (
            <blockquote
              key={t.name}
              className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <Quote className="w-5 h-5 text-[#d4af37]" />
                <p className="text-sm text-slate-700 leading-relaxed">“{t.quote}”</p>
              </div>
              <footer className="pt-2 border-t border-slate-200">
                <p className="text-xs font-bold text-[#0a192f]">{t.name}</p>
                <p className="text-[11px] text-slate-500">{t.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
    </main>
  );
}
