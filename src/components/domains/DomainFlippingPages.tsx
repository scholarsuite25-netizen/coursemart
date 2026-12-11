import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Lock,
  MessageCircle,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatNaira } from '../../utils/currency';
import { sanitizePlainText } from '../../utils/sanitize';
import { DEFAULT_SITE_URL } from '../../utils/seoHead';
import { buildOrganizationSchema } from '../../utils/seoSchema';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import { SeoHead } from '../common/SeoHead';

export interface DomainItem {
  name: string;
  priceNGN: number;
  priceUSD: number;
  status: 'Available' | 'Sold';
  category: string;
  tld: string;
  featured?: boolean;
  whyValuable?: string;
  listedOn: string[];
}

export interface DomainMarketplaceSettings {
  siteName: string;
  whatsappNumber: string;
  email: string;
  paystackPublicKey: string;
  stripePublicKey: string;
  paypalEmail: string;
  usdToNgnRate: number;
  commissionPercent: number;
  vipPassword: string;
  googleAnalyticsId: string;
  marketplaces: {
    afternic: { username: string; storeLink: string };
    sedo: { username: string; storeLink: string; apiKey: string };
    dan: { username: string; storeLink: string };
    atom: { username: string; storeLink: string };
    namecheap: { username: string; storeLink: string };
    flippa: { username: string; storeLink: string };
    escrow: { email: string; link: string; note?: string };
    namesilo: { username: string; storeLink: string; note?: string };
    spaceship: { username: string; storeLink: string; note?: string };
  };
}

const DEFAULT_SETTINGS: DomainMarketplaceSettings = {
  siteName: 'Digital Wealth Creators',
  whatsappNumber: '+2348034710699',
  email: 'support@digitalwealthcreators.org.ng',
  paystackPublicKey: '',
  stripePublicKey: '',
  paypalEmail: '',
  usdToNgnRate: 1500,
  commissionPercent: 15,
  vipPassword: 'DWC2026',
  googleAnalyticsId: '',
  marketplaces: {
    afternic: { username: '', storeLink: '' },
    sedo: { username: '', storeLink: '', apiKey: '' },
    dan: { username: '', storeLink: '' },
    atom: { username: '', storeLink: '' },
    namecheap: { username: '', storeLink: '' },
    flippa: { username: '', storeLink: '' },
    escrow: { email: '', link: '', note: 'For international buyers, we use Escrow.com' },
    namesilo: { username: '', storeLink: '', note: 'Commission 7.5%' },
    spaceship: { username: '', storeLink: '', note: 'Commission ~5%' },
  },
};

const FALLBACK_DOMAINS: DomainItem[] = [
  {
    name: 'aibusinessprohub.com',
    priceNGN: 225000,
    priceUSD: 150,
    status: 'Available',
    category: 'International / AI Business',
    tld: '.com',
    featured: true,
    whyValuable:
      'Brandable international .com domain built for AI business agencies, SaaS hubs, B2B consulting, and global automation platforms.',
    listedOn: [
      'Afternic',
      'Sedo',
      'Dan',
      'Atom',
      'Namecheap',
      'Flippa',
      'Escrow.com',
      'NameSilo',
      'Spaceship',
    ],
  },
  {
    name: 'test-domain-for-sale.com',
    priceNGN: 1000,
    priceUSD: 1,
    status: 'Sold',
    category: 'Test',
    tld: '.com',
    featured: false,
    whyValuable: 'Test listing placeholder. Replace with your real domain when purchased.',
    listedOn: [],
  },
];

function useDomainsConfig() {
  const [domains, setDomains] = useState<DomainItem[]>(FALLBACK_DOMAINS);
  const [settings, setSettings] = useState<DomainMarketplaceSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/domains/data')
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { domains?: DomainItem[]; settings?: Partial<DomainMarketplaceSettings> } | null) => {
        if (!active || !json) return;
        if (Array.isArray(json.domains) && json.domains.length > 0) {
          setDomains(json.domains);
        }
        if (json.settings && typeof json.settings === 'object') {
          setSettings({
            ...DEFAULT_SETTINGS,
            ...json.settings,
            marketplaces: {
              ...DEFAULT_SETTINGS.marketplaces,
              ...(json.settings.marketplaces || {}),
            },
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return { domains, settings, setSettings, loaded };
}

export function DomainsMarketplacePage() {
  const { navigate } = useStore();
  const { domains, settings } = useDomainsConfig();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [tldFilter, setTldFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priceFilter, setPriceFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'price-asc' | 'price-desc' | 'name'>('price-asc');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(domains.map((d) => d.category)))],
    [domains]
  );
  const tlds = useMemo(() => ['All', ...Array.from(new Set(domains.map((d) => d.tld)))], [domains]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return domains
      .filter((d) => {
        if (q && !d.name.toLowerCase().includes(q) && !d.category.toLowerCase().includes(q)) {
          return false;
        }
        if (categoryFilter !== 'All' && d.category !== categoryFilter) return false;
        if (tldFilter !== 'All' && d.tld !== tldFilter) return false;
        if (statusFilter !== 'All' && d.status !== statusFilter) return false;
        if (priceFilter === 'under-400k' && d.priceNGN >= 400000) return false;
        if (priceFilter === '400k-800k' && (d.priceNGN < 400000 || d.priceNGN > 800000)) return false;
        if (priceFilter === 'over-800k' && d.priceNGN <= 800000) return false;
        return true;
      })
      .sort((a, b) => {
        if (Boolean(a.featured) !== Boolean(b.featured)) {
          return a.featured ? -1 : 1;
        }
        if (sortBy === 'price-asc') return a.priceNGN - b.priceNGN;
        if (sortBy === 'price-desc') return b.priceNGN - a.priceNGN;
        return a.name.localeCompare(b.name);
      });
  }, [domains, query, categoryFilter, tldFilter, statusFilter, priceFilter, sortBy]);

  return (
    <main className="pb-20 bg-white">
      <SeoHead
        title="Premium Domain Marketplace — Digital Wealth Creators (DWC)"
        description="Browse brandable .com, .ng, .ai, and .org domains with instant NGN Paystack checkout, USD pricing, and Escrow.com support."
        canonical={`${DEFAULT_SITE_URL}/domains`}
        ogImage={`${DEFAULT_SITE_URL}/images/dwc-logo.png`}
        jsonLd={buildOrganizationSchema(DEFAULT_SITE_URL)}
      />

      <section className="bg-[#0a192f] text-white border-b-4 border-[#d4af37]">
        <div className="max-w-6xl mx-auto px-4 lg:px-8 py-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d4af37]/15 border border-[#d4af37]/40 text-[#f5c451] text-xs font-bold uppercase tracking-wider">
              <Globe className="w-3.5 h-3.5" />
              <span>Global Domain Portfolio · 1 USD = {formatNaira(settings.usdToNgnRate)}</span>
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
              Premium Brandable Domains Ready for Instant Transfer
            </h1>
            <p className="text-sm text-slate-300">
              Buy directly in NGN (Paystack) or USD (Stripe, PayPal, Escrow.com). Every transfer is unlocked and delivered within 24 hours.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/domains/how-it-works')}
              className="px-4 py-2.5 text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg cursor-pointer"
            >
              How Transfer Works
            </button>
            <button
              type="button"
              onClick={() => navigate('/domains/sell')}
              className="px-4 py-2.5 text-xs font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-lg cursor-pointer"
            >
              Sell Your Domain ({settings.commissionPercent}% Fee)
            </button>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 lg:px-8 pt-8 space-y-6">
        {/* Search & Filters */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search domains or industry..."
              aria-label="Search domains"
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-md"
            />
          </div>
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 px-2.5 text-xs font-semibold bg-white border border-slate-300 rounded-md"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                Category: {c}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by TLD"
            value={tldFilter}
            onChange={(e) => setTldFilter(e.target.value)}
            className="h-10 px-2.5 text-xs font-semibold bg-white border border-slate-300 rounded-md"
          >
            {tlds.map((t) => (
              <option key={t} value={t}>
                TLD: {t}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by status and price"
            value={`${statusFilter}|${priceFilter}`}
            onChange={(e) => {
              const [s, p] = e.target.value.split('|');
              setStatusFilter(s);
              setPriceFilter(p);
            }}
            className="h-10 px-2.5 text-xs font-semibold bg-white border border-slate-300 rounded-md"
          >
            <option value="All|All">All Status &amp; Prices</option>
            <option value="Available|All">Available Only</option>
            <option value="Sold|All">Sold Portfolio</option>
            <option value="Available|under-400k">Under ₦400,000</option>
            <option value="Available|400k-800k">₦400,000 – ₦800,000</option>
            <option value="Available|over-800k">Above ₦800,000</option>
          </select>
          <select
            aria-label="Sort domains"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'price-asc' | 'price-desc' | 'name')}
            className="h-10 px-2.5 text-xs font-semibold bg-white border border-slate-300 rounded-md"
          >
            <option value="price-asc">Sort: Price Low → High</option>
            <option value="price-desc">Sort: Price High → Low</option>
            <option value="name">Sort: Name A → Z</option>
          </select>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((domain) => (
            <article
              key={domain.name}
              className="bg-white border border-slate-200 hover:border-[#d4af37] rounded-2xl p-6 flex flex-col justify-between gap-4 shadow-sm transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {domain.featured && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0a192f] bg-[#d4af37] px-2.5 py-0.5 rounded-full">
                        <Sparkles className="w-3 h-3" />
                        Featured
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5624d0] bg-[#5624d0]/10 px-2.5 py-0.5 rounded-full">
                      <Tag className="w-3 h-3" />
                      {domain.category}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      domain.status === 'Available'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {domain.status}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/domains/${domain.name}`)}
                  className="text-left font-display text-xl font-extrabold text-[#0a192f] hover:text-[#5624d0] break-all cursor-pointer"
                >
                  {domain.name}
                </button>
                <div className="flex items-baseline gap-2.5 tabular-nums pt-1">
                  <span className="font-display text-lg font-extrabold text-[#0a192f]">
                    {formatNaira(domain.priceNGN)}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    (${domain.priceUSD.toLocaleString()} USD)
                  </span>
                </div>
                {domain.whyValuable && (
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {domain.whyValuable}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={domain.status === 'Sold'}
                  onClick={() => navigate(`/domains/${domain.name}`)}
                  className="py-2.5 px-3 text-xs font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-lg cursor-pointer disabled:opacity-45"
                >
                  Buy Now
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/domains/${domain.name}#offer`)}
                  className="py-2.5 px-3 text-xs font-bold text-[#0a192f] border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                >
                  Make Offer
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export function DomainDetailPage({ domainName }: { domainName: string }) {
  const { navigate, showToast } = useStore();
  const { domains, settings } = useDomainsConfig();
  const domain =
    domains.find((d) => d.name.toLowerCase() === domainName.toLowerCase()) || domains[0];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [offerAmount, setOfferAmount] = useState(
    domain ? String(Math.round(domain.priceNGN * 0.8)) : ''
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paystackError, setPaystackError] = useState<string | null>(null);

  const similarDomains = useMemo(
    () => domains.filter((d) => d.name !== domain.name).slice(0, 3),
    [domains, domain.name]
  );

  // ONLY show marketplace buttons when a link is filled in settings.json / /admin/settings
  const externalMarketplaceButtons = useMemo(() => {
    const m = settings.marketplaces;
    const list: Array<{ label: string; href: string }> = [
      { label: 'Also listed on Afternic', href: m.afternic.storeLink },
      { label: 'Also listed on Sedo', href: m.sedo.storeLink },
      { label: 'Also listed on Dan', href: m.dan.storeLink },
      { label: 'Also listed on Atom', href: m.atom.storeLink },
      { label: 'Also listed on Namecheap', href: m.namecheap.storeLink },
      { label: 'Also listed on Flippa', href: m.flippa.storeLink },
      { label: 'Also listed on Escrow.com', href: m.escrow.link },
      { label: 'Also listed on NameSilo', href: m.namesilo.storeLink },
      { label: 'Also listed on Spaceship', href: m.spaceship.storeLink },
    ];
    return list.filter((item) => item.href && item.href.trim().length > 0);
  }, [settings.marketplaces]);

  const handleBuyPaystack = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      const msg = 'Enter your email address in the form below to launch Paystack Buy Now.';
      setSubmitted(false);
      setError(msg);
      setPaystackError(msg);
      window.setTimeout(() => {
        const emailEl = document.getElementById('dom-email') as HTMLInputElement | null;
        emailEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        emailEl?.focus({ preventScroll: true });
      }, 0);
      return;
    }
    setError(null);
    setPaystackError(null);
    setPaying(true);
    try {
      const resp = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          amountNgn: domain.priceNGN,
          metadata: { domainName: domain.name, customerName: name || 'Domain Buyer' },
        }),
      });
      const json = (await resp.json()) as { authorizationUrl?: string; error?: string };
      if (!resp.ok) throw new Error(json.error || 'Unable to start Paystack checkout.');
      if (json.authorizationUrl) {
        window.location.href = json.authorizationUrl;
      } else {
        showToast('Checkout initialized! Complete payment via Paystack.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Checkout error.';
      setError(msg);
      setPaystackError(msg);
    } finally {
      setPaying(false);
    }
  };

  const handleRequestEscrowLink = () => {
    setSubmitted(false);
    setError(null);
    setPaystackError(null);
    setOfferAmount(`$${domain.priceUSD} USD (Escrow.com)`);
    document.getElementById('offer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      const nameEl = document.getElementById('dom-name') as HTMLInputElement | null;
      nameEl?.focus({ preventScroll: true });
    }, 50);
  };

  const handleMakeOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPaystackError(null);
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !offerAmount.trim()) {
      setError('Please enter your name, valid email, and offer amount.');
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
          domainName: domain.name,
          offerAmount: sanitizePlainText(offerAmount, 40),
          message: sanitizePlainText(message, 400),
        }),
      });
      if (!resp.ok) throw new Error('Unable to send offer.');
      setSubmitted(true);
      showToast(`Offer submitted for ${domain.name}!`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Offer submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="pb-20 bg-white">
      <SeoHead
        title={`${domain.name} — Domain For Sale | Digital Wealth Creators`}
        description={
          domain.whyValuable ||
          `Acquire ${domain.name} for ${formatNaira(domain.priceNGN)} ($${domain.priceUSD} USD) with instant transfer.`
        }
        canonical={`${DEFAULT_SITE_URL}/domains/${domain.name}`}
        ogImage={`${DEFAULT_SITE_URL}/images/dwc-logo.png`}
        jsonLd={buildOrganizationSchema(DEFAULT_SITE_URL)}
      />

      <section className="bg-[#0a192f] text-white border-b-4 border-[#d4af37]">
        <div className="max-w-5xl mx-auto px-4 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-4">
            <button
              type="button"
              onClick={() => navigate('/domains')}
              className="text-xs font-bold text-[#f5c451] hover:underline cursor-pointer"
            >
              ← Back to All Domains
            </button>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/10 text-slate-200">
                {domain.category}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  domain.status === 'Available'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-slate-600 text-slate-200'
                }`}
              >
                {domain.status}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold break-all">
              {domain.name}
            </h1>
            <div className="flex items-baseline gap-3 tabular-nums">
              <span className="font-display text-3xl font-extrabold text-[#f5c451]">
                {formatNaira(domain.priceNGN)}
              </span>
              <span className="text-sm text-slate-300">
                (${domain.priceUSD.toLocaleString()} USD)
              </span>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-1.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#f5c451]">
                Why This Domain Is Valuable
              </h2>
              <p className="text-sm text-slate-200 leading-relaxed">
                {domain.whyValuable ||
                  'Short, brandable, and memorable domain asset ready for immediate registrar transfer.'}
              </p>
            </div>

            {domain.status === 'Available' && (
              <div className="space-y-2.5 pt-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Buy Now Options
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={paying}
                    onClick={handleBuyPaystack}
                    className="px-4 py-2.5 text-xs font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>{paying ? 'Starting Paystack...' : 'Buy Now (Paystack)'}</span>
                  </button>
                  {settings.marketplaces.escrow.link?.trim() ? (
                    <a
                      href={settings.marketplaces.escrow.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg inline-flex items-center gap-1.5"
                    >
                      <span>International Buyer? Use Escrow.com</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRequestEscrowLink}
                      className="px-4 py-2.5 text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>{`International USD ($${domain.priceUSD})? Request Escrow.com Link`}</span>
                    </button>
                  )}
                </div>
                {paystackError && (
                  <p
                    role="alert"
                    className="text-xs font-semibold text-amber-200 bg-amber-500/15 border border-amber-400/35 rounded-lg px-3 py-2"
                  >
                    {paystackError}
                  </p>
                )}
              </div>
            )}

            {externalMarketplaceButtons.length > 0 && (
              <div className="pt-2 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Verified External Listings
                </p>
                <div className="flex flex-wrap gap-2">
                  {externalMarketplaceButtons.map((btn) => (
                    <a
                      key={btn.label}
                      href={btn.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-md inline-flex items-center gap-1.5"
                    >
                      <span>{btn.label}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div
            id="offer"
            className="lg:col-span-6 bg-white text-slate-900 rounded-2xl p-6 shadow-2xl border-2 border-[#d4af37]"
          >
            {submitted ? (
              <div className="text-center py-6 space-y-4">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h2 className="font-display text-xl font-bold text-[#0a192f]">Offer Received!</h2>
                <p className="text-xs text-slate-600">
                  Your offer for <strong>{domain.name}</strong> has been logged. We respond within a few hours.
                </p>
                <a
                  href={buildWhatsAppUrl(
                    `Hello DWC! I just submitted an offer of ${offerAmount} for ${domain.name}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Fast-Track on WhatsApp</span>
                </a>
              </div>
            ) : (
              <form onSubmit={handleMakeOffer} className="space-y-3.5">
                <h2 className="font-display text-lg font-extrabold text-[#0a192f]">
                  Make an Offer or Buy Now
                </h2>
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
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (paystackError) setPaystackError(null);
                      }}
                      className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="dom-wa" className="block text-xs font-bold text-slate-700 mb-1">
                      WhatsApp Number
                    </label>
                    <input
                      id="dom-wa"
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="dom-offer" className="block text-xs font-bold text-slate-700 mb-1">
                      Your Offer (NGN or USD)
                    </label>
                    <input
                      id="dom-offer"
                      type="text"
                      required
                      value={offerAmount}
                      onChange={(e) => setOfferAmount(e.target.value)}
                      className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="dom-msg" className="block text-xs font-bold text-slate-700 mb-1">
                    Message (optional)
                  </label>
                  <textarea
                    id="dom-msg"
                    rows={2}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full p-2.5 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 text-sm font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-md cursor-pointer"
                >
                  {submitting ? 'Sending Offer...' : `Submit Offer for ${domain.name}`}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {similarDomains.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 lg:px-8 pt-12 space-y-4">
          <h2 className="font-display text-xl font-extrabold text-[#0a192f]">Similar Domains</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {similarDomains.map((sim) => (
              <button
                key={sim.name}
                type="button"
                onClick={() => navigate(`/domains/${sim.name}`)}
                className="text-left bg-slate-50 hover:bg-white border border-slate-200 hover:border-[#d4af37] rounded-xl p-4 space-y-1 cursor-pointer"
              >
                <p className="font-display font-bold text-[#0a192f]">{sim.name}</p>
                <p className="text-xs font-semibold text-slate-600">
                  {formatNaira(sim.priceNGN)} (${sim.priceUSD})
                </p>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export function DomainsHowItWorksPage() {
  const { navigate } = useStore();
  const steps = [
    {
      step: 'Step 1',
      title: 'Pay Securely',
      body: 'Complete payment in Naira via Paystack, or in USD via Stripe, PayPal, or Escrow.com.',
    },
    {
      step: 'Step 2',
      title: 'We Unlock the Domain',
      body: 'Immediately after payment confirmation, we remove the registrar lock and prepare the domain for transfer.',
    },
    {
      step: 'Step 3',
      title: 'You Receive the Transfer Code',
      body: 'We send your EPP / Authorization Code (or push directly to your registrar account).',
    },
    {
      step: 'Step 4',
      title: 'Domain Is Yours in 24 Hours',
      body: 'Accept the transfer at your preferred registrar and take full ownership within 24 hours.',
    },
  ];

  return (
    <main className="pb-20 bg-white">
      <SeoHead
        title="How Domain Transfer Works — Digital Wealth Creators"
        description="Simple 4-step domain purchase and transfer process within 24 hours, including Escrow.com protection for international buyers."
        canonical={`${DEFAULT_SITE_URL}/domains/how-it-works`}
        ogImage={`${DEFAULT_SITE_URL}/images/dwc-logo.png`}
      />
      <section className="max-w-4xl mx-auto px-4 py-12 space-y-8">
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => navigate('/domains')}
            className="text-xs font-bold text-[#5624d0] hover:underline cursor-pointer"
          >
            ← Back to Domains
          </button>
          <h1 className="font-display text-3xl font-extrabold text-[#0a192f]">
            How Domain Transfer Works
          </h1>
          <p className="text-sm text-slate-600">
            Fast, transparent ownership transfer in 4 simple steps.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {steps.map((s) => (
            <div key={s.step} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#5624d0]">
                {s.step}
              </span>
              <h2 className="font-display text-lg font-bold text-[#0a192f]">{s.title}</h2>
              <p className="text-sm text-slate-600">{s.body}</p>
            </div>
          ))}
        </div>

        <div className="bg-[#0a192f] text-white rounded-2xl p-6 border-2 border-[#d4af37] space-y-2">
          <div className="flex items-center gap-2 text-[#f5c451] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            <span>International Buyer Protection</span>
          </div>
          <h2 className="font-display text-xl font-bold">Escrow.com Protection</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            For international buyers, we use Escrow.com. Your funds are held safely by Escrow.com until the domain transfer is verified in your registrar account, protecting both buyer and seller.
          </p>
        </div>
      </section>
    </main>
  );
}

export function DomainsSellPage() {
  const { showToast, navigate } = useStore();
  const { settings } = useDomainsConfig();
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [domainName, setDomainName] = useState('');
  const [askingPrice, setAskingPrice] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await fetch('/api/domains/sell', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'sell_domain',
        ownerName: sanitizePlainText(ownerName, 100),
        email: email.trim().toLowerCase(),
        whatsapp: sanitizePlainText(whatsapp, 30),
        domainName: sanitizePlainText(domainName, 120),
        askingPrice: sanitizePlainText(askingPrice, 40),
        commissionPercent: settings.commissionPercent,
      }),
    });
    if (resp.ok) {
      setSubmitted(true);
      showToast('Domain submission received!');
    }
  };

  return (
    <main className="pb-20 bg-white">
      <SeoHead
        title="Sell Your Domain With Us — Digital Wealth Creators"
        description={`List and sell your premium domain through Digital Wealth Creators with a transparent ${settings.commissionPercent}% brokerage commission.`}
        canonical={`${DEFAULT_SITE_URL}/domains/sell`}
        ogImage={`${DEFAULT_SITE_URL}/images/dwc-logo.png`}
      />
      <section className="max-w-2xl mx-auto px-4 py-12 space-y-6">
        <button
          type="button"
          onClick={() => navigate('/domains')}
          className="text-xs font-bold text-[#5624d0] hover:underline cursor-pointer"
        >
          ← Back to Domains
        </button>
        <div className="bg-white border-2 border-[#d4af37] rounded-2xl p-6 sm:p-8 shadow-xl space-y-4">
          <h1 className="font-display text-2xl font-extrabold text-[#0a192f]">
            Sell Your Domain Through DWC
          </h1>
          <p className="text-sm text-slate-600">
            Submit your domain for listing across our buyer network. Standard brokerage commission:{' '}
            <strong>{settings.commissionPercent}%</strong> (paid only when your domain sells).
          </p>
          {submitted ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
              Thank you! Your domain has been submitted to our brokerage desk.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <input
                type="text"
                required
                placeholder="Your Full Name"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md"
              />
              <input
                type="email"
                required
                placeholder="Your Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md"
              />
              <input
                type="tel"
                placeholder="WhatsApp Number"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md"
              />
              <input
                type="text"
                required
                placeholder="Domain Name (e.g. mybrand.com)"
                value={domainName}
                onChange={(e) => setDomainName(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md"
              />
              <input
                type="text"
                required
                placeholder="Asking Price (NGN or USD)"
                value={askingPrice}
                onChange={(e) => setAskingPrice(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md"
              />
              <button
                type="submit"
                className="w-full py-3 text-sm font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-md cursor-pointer"
              >
                Submit Domain ({settings.commissionPercent}% Commission)
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}

export function AdminDomainSettingsPage() {
  const { showToast } = useStore();
  const { settings, setSettings } = useDomainsConfig();
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      const resp = await fetch('/api/domains/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (resp.ok) {
        setSavedNotice(true);
        showToast('Marketplace & payment settings saved!');
      }
    } finally {
      setSaving(false);
    }
  };

  const updateMarketplace = (
    key: keyof DomainMarketplaceSettings['marketplaces'],
    field: string,
    value: string
  ) => {
    setSettings({
      ...settings,
      marketplaces: {
        ...settings.marketplaces,
        [key]: {
          ...settings.marketplaces[key],
          [field]: value,
        },
      },
    });
  };

  return (
    <main className="pb-20 bg-slate-50">
      <SeoHead
        title="Domain Store & 9 Marketplaces Settings — DWC Admin"
        description="Configure your 9 domain marketplaces, payment keys, USD/NGN rate, and VIP password."
        canonical={`${DEFAULT_SITE_URL}/admin/settings`}
      />
      <section className="max-w-4xl mx-auto px-4 py-10 space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#0a192f] text-[#f5c451]">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#0a192f]">
              Domain Store &amp; 9 Marketplaces Settings
            </h1>
            <p className="text-xs text-slate-600">
              Paste your links below. Only filled marketplaces appear on domain detail pages.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0a192f]">
              General, Payments &amp; Currency
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Site Name</label>
                <input
                  type="text"
                  value={settings.siteName}
                  onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                  className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Number</label>
                <input
                  type="text"
                  value={settings.whatsappNumber}
                  onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                  className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Support Email</label>
                <input
                  type="email"
                  value={settings.email}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Currency Rate (1 USD = NGN)
                </label>
                <input
                  type="number"
                  value={settings.usdToNgnRate}
                  onChange={(e) =>
                    setSettings({ ...settings, usdToNgnRate: Number(e.target.value) || 1500 })
                  }
                  className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Paystack Public Key
                </label>
                <input
                  type="text"
                  value={settings.paystackPublicKey}
                  onChange={(e) => setSettings({ ...settings, paystackPublicKey: e.target.value })}
                  placeholder="pk_live_..."
                  className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Stripe Public Key
                </label>
                <input
                  type="text"
                  value={settings.stripePublicKey}
                  onChange={(e) => setSettings({ ...settings, stripePublicKey: e.target.value })}
                  placeholder="pk_live_..."
                  className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">PayPal Email</label>
                <input
                  type="email"
                  value={settings.paypalEmail}
                  onChange={(e) => setSettings({ ...settings, paypalEmail: e.target.value })}
                  className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  VIP Page Password (/vip)
                </label>
                <input
                  type="text"
                  value={settings.vipPassword}
                  onChange={(e) => setSettings({ ...settings, vipPassword: e.target.value })}
                  className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Google Analytics ID
                </label>
                <input
                  type="text"
                  value={settings.googleAnalyticsId}
                  onChange={(e) => setSettings({ ...settings, googleAnalyticsId: e.target.value })}
                  placeholder="G-XXXXXXXXXX"
                  className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Brokerage Commission (%)
                </label>
                <input
                  type="number"
                  value={settings.commissionPercent}
                  onChange={(e) =>
                    setSettings({ ...settings, commissionPercent: Number(e.target.value) || 15 })
                  }
                  className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>
          </div>

          {/* ONLY THE 9 MARKETPLACES */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-base font-bold text-[#0a192f]">
              9 Approved Domain Marketplaces
            </h2>

            {(
              [
                { key: 'afternic', label: '1. Afternic / GoDaddy' },
                { key: 'sedo', label: '2. Sedo', hasApiKey: true },
                { key: 'dan', label: '3. Dan.com' },
                { key: 'atom', label: '4. Atom.com' },
                { key: 'namecheap', label: '5. Namecheap Marketplace' },
                { key: 'flippa', label: '6. Flippa' },
                {
                  key: 'escrow',
                  label: '7. Escrow.com',
                  isEscrow: true,
                  note: 'For international buyers, we use Escrow.com',
                },
                { key: 'namesilo', label: '8. NameSilo', note: 'Commission 7.5%' },
                { key: 'spaceship', label: '9. Spaceship', note: 'Commission ~5%' },
              ] as const
            ).map((mp) => (
              <div key={mp.key} className="border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#0a192f]">{mp.label}</h3>
                  {'note' in mp && mp.note && (
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      {mp.note}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {'isEscrow' in mp && mp.isEscrow ? (
                    <>
                      <input
                        type="email"
                        placeholder="Escrow.com Email"
                        value={settings.marketplaces.escrow.email}
                        onChange={(e) => updateMarketplace('escrow', 'email', e.target.value)}
                        className="h-9 px-3 text-sm border border-slate-300 rounded-md"
                      />
                      <input
                        type="url"
                        placeholder="Escrow.com Link"
                        value={settings.marketplaces.escrow.link}
                        onChange={(e) => updateMarketplace('escrow', 'link', e.target.value)}
                        className="h-9 px-3 text-sm border border-slate-300 rounded-md"
                      />
                    </>
                  ) : (
                    <>
                      <input
                        type="text"
                        placeholder="Username"
                        value={
                          (settings.marketplaces[mp.key] as { username: string }).username || ''
                        }
                        onChange={(e) => updateMarketplace(mp.key, 'username', e.target.value)}
                        className="h-9 px-3 text-sm border border-slate-300 rounded-md"
                      />
                      <input
                        type="url"
                        placeholder="Store Link (https://...)"
                        value={
                          (settings.marketplaces[mp.key] as { storeLink: string }).storeLink || ''
                        }
                        onChange={(e) => updateMarketplace(mp.key, 'storeLink', e.target.value)}
                        className="h-9 px-3 text-sm border border-slate-300 rounded-md"
                      />
                    </>
                  )}
                </div>
                {'hasApiKey' in mp && mp.hasApiKey && (
                  <input
                    type="text"
                    placeholder="Sedo API Key"
                    value={settings.marketplaces.sedo.apiKey}
                    onChange={(e) => updateMarketplace('sedo', 'apiKey', e.target.value)}
                    className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                  />
                )}
              </div>
            ))}
          </div>

          {savedNotice && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              Settings saved successfully!
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 text-sm font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-lg cursor-pointer"
          >
            {saving ? 'Saving Settings...' : 'Save Settings'}
          </button>
        </form>
      </section>
    </main>
  );
}

export function VipPasswordPage() {
  const { navigate } = useStore();
  const [password, setPassword] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const resp = await fetch('/api/domains/vip-unlock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (resp.ok) {
      setUnlocked(true);
    } else {
      setError('Invalid VIP password.');
    }
  };

  return (
    <main className="pb-20 bg-white">
      <SeoHead
        title="VIP Private Access — Digital Wealth Creators"
        description="Private VIP portal for Digital Wealth Creators domain deals and member bonuses."
        canonical={`${DEFAULT_SITE_URL}/vip`}
      />
      <section className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border-2 border-[#d4af37] rounded-2xl p-8 shadow-xl space-y-5 text-center">
          <div className="w-12 h-12 rounded-full bg-[#0a192f] text-[#f5c451] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#0a192f]">VIP Portal</h1>
          {unlocked ? (
            <div className="space-y-4 text-left">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
                <p className="font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> VIP Access Unlocked!
                </p>
                <p className="text-xs mt-1">
                  Use code <strong>MASTERCLASS20</strong> for 20% off courses or explore our premium domain portfolio.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/domains')}
                  className="w-full py-2.5 px-4 text-xs font-bold text-[#0a192f] bg-[#d4af37] rounded-lg cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <span>Browse VIP Domains</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/downloads')}
                  className="w-full py-2.5 px-4 text-xs font-bold text-[#0a192f] border border-slate-300 rounded-lg cursor-pointer"
                >
                  Go to PDF Downloads
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleUnlock} className="space-y-3">
              {error && <p className="text-xs font-semibold text-rose-700">{error}</p>}
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter VIP Password"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md"
              />
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-md cursor-pointer"
              >
                Unlock VIP Access
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}

export function DownloadsHubPage() {
  const { navigate } = useStore();
  const docs = [
    {
      title: 'DWC Corporate AI Training Proposal (PDF)',
      desc: 'Packages for 10, 20, and 50 staff, curriculum, and NDPA 2023 governance.',
      action: () => navigate('/corporate-training'),
      label: 'Open & Download PDF',
    },
    {
      title: 'Free AI & Digital Wealth Starter Checklist',
      desc: 'Register for the Free Masterclass to unlock the starter checklist.',
      action: () => navigate('/masterclass'),
      label: 'Get Free Checklist',
    },
    {
      title: 'Domain Transfer & Escrow Guide',
      desc: 'Step-by-step guide to buying and transferring domains within 24 hours.',
      action: () => navigate('/domains/how-it-works'),
      label: 'Read Transfer Guide',
    },
  ];

  return (
    <main className="pb-20 bg-white">
      <SeoHead
        title="PDF Downloads & Guides — Digital Wealth Creators"
        description="Download Digital Wealth Creators proposals, checklists, and domain transfer guides."
        canonical={`${DEFAULT_SITE_URL}/downloads`}
      />
      <section className="max-w-4xl mx-auto px-4 py-12 space-y-6">
        <div className="flex items-center gap-3">
          <Download className="w-6 h-6 text-[#5624d0]" />
          <h1 className="font-display text-3xl font-extrabold text-[#0a192f]">
            PDF Downloads &amp; Resources
          </h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {docs.map((doc) => (
            <div
              key={doc.title}
              className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <FileText className="w-5 h-5 text-[#0a192f]" />
                <h2 className="font-display text-base font-bold text-[#0a192f]">{doc.title}</h2>
                <p className="text-xs text-slate-600">{doc.desc}</p>
              </div>
              <button
                type="button"
                onClick={doc.action}
                className="w-full py-2.5 text-xs font-bold text-[#0a192f] bg-[#d4af37] hover:bg-[#e5bf45] rounded-lg cursor-pointer"
              >
                {doc.label}
              </button>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
