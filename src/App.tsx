import React, { Suspense, lazy, useEffect } from 'react';
import { MessageCircle } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import { AnnouncementBar } from './components/storefront/AnnouncementBar';
import { CartDrawer } from './components/storefront/CartDrawer';
import { Footer } from './components/storefront/Footer';
import { Header } from './components/storefront/Header';
import { StorefrontPage } from './components/storefront/StorefrontPage';
import { PwaInstallPrompt } from './components/common/PwaInstallPrompt';
import { CookieConsentBanner } from './components/common/CookieConsentBanner';

const EnquiryAssistantWidget = lazy(() =>
  import('./components/storefront/EnquiryAssistantWidget').then((m) => ({
    default: m.EnquiryAssistantWidget,
  }))
);

import { parseAppRoute } from './utils/catalogAndBlogs';
import { initSessionRecording } from './utils/sessionRecording';
import { buildWhatsAppUrl } from './utils/whatsapp';

// Route-level code splitting: only the shell and the default landing page load
// up front; every other page arrives as its own chunk on first navigation.
const AdminDashboardPage = lazy(() =>
  import('./components/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const LoginPage = lazy(() =>
  import('./components/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const BlogPostPage = lazy(() =>
  import('./components/blog/BlogPostPage').then((m) => ({ default: m.BlogPostPage }))
);
const BlogsPage = lazy(() =>
  import('./components/blog/BlogsPage').then((m) => ({ default: m.BlogsPage }))
);
const AffiliatesPage = lazy(() =>
  import('./components/affiliates/AffiliatesPage').then((m) => ({ default: m.AffiliatesPage }))
);
const EventsPage = lazy(() =>
  import('./components/events/EventsPage').then((m) => ({ default: m.EventsPage }))
);
const TrustPolicyPage = lazy(() =>
  import('./components/storefront/TrustPolicyPage').then((m) => ({
    default: m.TrustPolicyPage,
  }))
);
const InstructorStudioPage = lazy(() =>
  import('./components/instructor/InstructorStudioPage').then((m) => ({
    default: m.InstructorStudioPage,
  }))
);
const CoursePlayerPage = lazy(() =>
  import('./components/lms/CoursePlayerPage').then((m) => ({ default: m.CoursePlayerPage }))
);
const LibraryPage = lazy(() =>
  import('./components/lms/LibraryPage').then((m) => ({ default: m.LibraryPage }))
);
const MembershipPage = lazy(() =>
  import('./components/membership/MembershipPage').then((m) => ({ default: m.MembershipPage }))
);
const ShowcasePage = lazy(() =>
  import('./components/showcase/ShowcasePage').then((m) => ({ default: m.ShowcasePage }))
);
const CatalogLandingPage = lazy(() =>
  import('./components/storefront/CatalogLandingPage').then((m) => ({
    default: m.CatalogLandingPage,
  }))
);
const ProductDetailPage = lazy(() =>
  import('./components/storefront/ProductDetailPage').then((m) => ({
    default: m.ProductDetailPage,
  }))
);
const CommunityPage = lazy(() =>
  import('./components/community/CommunityPage').then((m) => ({ default: m.CommunityPage }))
);
const SalesFunnelPage = lazy(() =>
  import('./components/funnel/SalesFunnelPage').then((m) => ({ default: m.SalesFunnelPage }))
);
const MasterclassPage = lazy(() =>
  import('./components/funnel/LeadCapturePages').then((m) => ({ default: m.MasterclassPage }))
);
const MasterclassThankYouPage = lazy(() =>
  import('./components/funnel/LeadCapturePages').then((m) => ({
    default: m.MasterclassThankYouPage,
  }))
);
const CourseTrackCheckoutPage = lazy(() =>
  import('./components/funnel/LeadCapturePages').then((m) => ({
    default: m.CourseTrackCheckoutPage,
  }))
);
const CorporateTrainingPage = lazy(() =>
  import('./components/funnel/LeadCapturePages').then((m) => ({
    default: m.CorporateTrainingPage,
  }))
);
const DomainsOfferPage = lazy(() =>
  import('./components/funnel/LeadCapturePages').then((m) => ({
    default: m.DomainsOfferPage,
  }))
);
const DomainsMarketplacePage = lazy(() =>
  import('./components/domains/DomainFlippingPages').then((m) => ({
    default: m.DomainsMarketplacePage,
  }))
);
const DomainDetailPage = lazy(() =>
  import('./components/domains/DomainFlippingPages').then((m) => ({
    default: m.DomainDetailPage,
  }))
);
const DomainsHowItWorksPage = lazy(() =>
  import('./components/domains/DomainFlippingPages').then((m) => ({
    default: m.DomainsHowItWorksPage,
  }))
);
const DomainsSellPage = lazy(() =>
  import('./components/domains/DomainFlippingPages').then((m) => ({
    default: m.DomainsSellPage,
  }))
);
const AdminDomainSettingsPage = lazy(() =>
  import('./components/domains/DomainFlippingPages').then((m) => ({
    default: m.AdminDomainSettingsPage,
  }))
);
const VipPasswordPage = lazy(() =>
  import('./components/domains/DomainFlippingPages').then((m) => ({
    default: m.VipPasswordPage,
  }))
);
const DownloadsHubPage = lazy(() =>
  import('./components/domains/DomainFlippingPages').then((m) => ({
    default: m.DownloadsHubPage,
  }))
);
const MemberPromptVaultPage = lazy(() =>
  import('./components/vault/MemberPromptVaultPage').then((m) => ({
    default: m.MemberPromptVaultPage,
  }))
);
const TutorialDetailPage = lazy(() =>
  import('./components/tutorials/TutorialDetailPage').then((m) => ({
    default: m.TutorialDetailPage,
  }))
);

const promoterModules = import.meta.glob<{
  default?: React.ComponentType<any>;
  PromoterProfilePage?: React.ComponentType<any>;
}>('./components/promoter/PromoterProfilePage.{tsx,ts,jsx,js}');

const verifyModules = import.meta.glob<{
  default?: React.ComponentType<any>;
  VerifyCertificatePage?: React.ComponentType<any>;
}>('./components/lms/VerifyCertificatePage.{tsx,ts,jsx,js}');

const PromoterProfilePage = lazy(async () => {
  const keys = Object.keys(promoterModules);
  if (keys.length > 0 && promoterModules[keys[0]]) {
    const mod = await promoterModules[keys[0]]();
    return { default: mod.PromoterProfilePage || mod.default || (() => null) };
  }
  return {
    default: () => (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Executive Promoter Profile</h1>
        <p className="text-sm text-slate-500 mt-2">S. B. OMOTOSO (FCIA, MILR, MSc, MNIM) — Loading...</p>
      </div>
    ),
  };
});

const VerifyCertificatePage = lazy(async () => {
  const keys = Object.keys(verifyModules);
  if (keys.length > 0 && verifyModules[keys[0]]) {
    const mod = await verifyModules[keys[0]]();
    return { default: mod.VerifyCertificatePage || mod.default || (() => null) };
  }
  return {
    default: () => (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Certificate Verification</h1>
        <p className="text-sm text-slate-500 mt-2">Authenticating credential...</p>
      </div>
    ),
  };
});

function PageFallback() {
  return (
    <div
      className="min-h-[40vh] flex items-center justify-center"
      role="status"
      aria-label="Loading page"
    >
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
    </div>
  );
}

function AppRouter() {
  const { route, toastMessage } = useStore();
  const parsed = parseAppRoute(route);

  // Preload course detail, course player, and library chunks in background after
  // initial paint so clicking any course opens instantaneously with zero spinner.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import('./components/storefront/ProductDetailPage');
      void import('./components/lms/CoursePlayerPage');
      void import('./components/lms/LibraryPage');
    }, 300);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    initSessionRecording(route);
  }, [route]);

  const isLoginPage = parsed.page === 'login' || parsed.page === 'admin-login';
  const isStandaloneShell =
    parsed.page === 'admin' ||
    parsed.page === 'admin-login' ||
    parsed.page === 'learn' ||
    parsed.page === 'funnel';

  let content: React.ReactNode = <StorefrontPage />;

  switch (parsed.page) {
    case 'login':
      content = <LoginPage mode="standard" />;
      break;
    case 'admin-login':
      content = <LoginPage mode="admin" />;
      break;
    case 'admin':
      content = <AdminDashboardPage />;
      break;
    case 'library':
      content = <LibraryPage />;
      break;
    case 'instructor':
      content = <InstructorStudioPage />;
      break;
    case 'learn':
      content = <CoursePlayerPage productId={parsed.productId} />;
      break;
    case 'product':
      content = <ProductDetailPage slug={parsed.slug} />;
      break;
    case 'catalog':
      content = <CatalogLandingPage scope={{ kind: 'all' }} />;
      break;
    case 'courses':
      content = <CatalogLandingPage scope={{ kind: 'courses' }} />;
      break;
    case 'digital-hub':
      content = <CatalogLandingPage scope={{ kind: 'digital-hub' }} />;
      break;
    case 'digital-sub':
      content = (
        <CatalogLandingPage
          key={parsed.subType}
          scope={{ kind: 'digital-sub', subType: parsed.subType }}
        />
      );
      break;
    case 'software':
      content = <CatalogLandingPage scope={{ kind: 'software' }} />;
      break;
    case 'membership':
      content = <MembershipPage />;
      break;
    case 'affiliates':
      content = <AffiliatesPage />;
      break;
    case 'showcase':
      content = <ShowcasePage />;
      break;
    case 'events':
      content = <EventsPage />;
      break;
    case 'blogs-hub':
      content = <BlogsPage />;
      break;
    case 'blogs-category':
      content = <BlogsPage key={parsed.category} activeCategory={parsed.category} />;
      break;
    case 'blog-detail':
      content = <BlogPostPage key={parsed.slug} slug={parsed.slug} />;
      break;
    case 'community':
      content = (
        <CommunityPage
          initialView={parsed.subView}
          initialChannelId={parsed.channelId}
          initialThreadId={parsed.threadId}
        />
      );
      break;
    case 'funnel':
      content = <SalesFunnelPage key={parsed.slug} slug={parsed.slug} />;
      break;
    case 'vault':
      content = <MemberPromptVaultPage initialCategory={parsed.category} />;
      break;
    case 'tutorials-hub':
      content = <TutorialDetailPage />;
      break;
    case 'tutorial-detail':
      content = <TutorialDetailPage key={parsed.slug} slug={parsed.slug} />;
      break;
    case 'promoter':
      content = <PromoterProfilePage />;
      break;
    case 'masterclass':
      content = <MasterclassPage />;
      break;
    case 'masterclass-thank-you':
      content = <MasterclassThankYouPage />;
      break;
    case 'course-track':
      content = <CourseTrackCheckoutPage track={parsed.track} />;
      break;
    case 'corporate-training':
      content = <CorporateTrainingPage />;
      break;
    case 'domains':
      content = <DomainsMarketplacePage />;
      break;
    case 'domain-detail':
      content = <DomainDetailPage domainName={parsed.domainName} />;
      break;
    case 'domains-how-it-works':
      content = <DomainsHowItWorksPage />;
      break;
    case 'domains-sell':
      content = <DomainsSellPage />;
      break;
    case 'admin-settings':
      content = <AdminDomainSettingsPage />;
      break;
    case 'vip':
      content = <VipPasswordPage />;
      break;
    case 'downloads':
      content = <DownloadsHubPage />;
      break;
    case 'verify-certificate':
      content = <VerifyCertificatePage certificateId={parsed.certificateId} />;
      break;
    case 'trust-policy':
      content = <TrustPolicyPage mode={parsed.mode} />;
      break;
    case 'home':
    default:
      content = <StorefrontPage />;
      break;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 dark:bg-[#0b1329] dark:text-slate-100 transition-colors w-full max-w-full overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[#d4af37] focus:text-[#0a192f] focus:font-bold focus:rounded-md focus:shadow-lg"
      >
        Skip to main content
      </a>
      {!isStandaloneShell && (
        <>
          <AnnouncementBar />
          <Header />
        </>
      )}

      <div id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <Suspense fallback={<PageFallback />}>{content}</Suspense>
      </div>

      {!isStandaloneShell && <Footer />}

      {!isStandaloneShell && !isLoginPage && (
        <Suspense fallback={null}>
          <EnquiryAssistantWidget />
        </Suspense>
      )}

      <a
        href={buildWhatsAppUrl(
          'Hello Digital Wealth Creators! I have a question about the Free Masterclass & AI courses.'
        )}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Digital Wealth Creators on WhatsApp"
        className="fixed bottom-6 left-6 z-40 h-12 px-4 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-2xl border border-emerald-400/40 flex items-center gap-2 hover:scale-105 transition-all duration-200"
      >
        <MessageCircle className="w-5 h-5 shrink-0" />
        <span className="text-xs font-bold tracking-wide">WhatsApp Us</span>
      </a>

      {!isLoginPage && <PwaInstallPrompt />}

      {!isLoginPage && <CookieConsentBanner />}

      <CartDrawer />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-md shadow-xl border border-slate-700"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
