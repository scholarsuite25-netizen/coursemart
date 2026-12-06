import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  Bot,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Copy,
  Crown,
  Database,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  MessageSquare,
  Package,
  Paintbrush,
  Plus,
  RotateCcw,
  Share2,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  Users,
  Youtube,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type {
  BlogCategory,
  BlogPost,
  Coupon,
  DigitalResourceSubType,
  MembershipPlan,
  MembershipTierId,
  OrderStatus,
  Product,
  ProductType,
  ShowcaseSite,
  StorefrontAppearance,
  UserMembership,
  UserRole,
  WhatsAppGroup,
} from '../../types/marketplace';
import {
  BLOG_CATEGORY_ITEMS,
  DIGITAL_SUBMENU_ITEMS,
  filterAndSortBlogPosts,
  getDigitalSubType,
} from '../../utils/catalogAndBlogs';
import { MEDIA_LIBRARY_ASSETS } from '../../utils/editorial';
import { formatNaira } from '../../utils/currency';
import { formatProductTypeLabel } from '../../utils/theme';
import { isValidWhatsAppInviteUrl, TINTOL_PAYMENT_DETAILS } from '../../utils/whatsapp';
import { BlogEditorModal } from '../blog/BlogEditorModal';
import { EmailBroadcastPanel } from './EmailBroadcastPanel';
import { EventsManagerPanel } from './EventsManagerPanel';
import { ProductEditorModal } from './ProductEditorModal';
import { YouTubeRepurposerModal } from './YouTubeRepurposerModal';
import { SocialQueuePanel } from './SocialQueuePanel';
import { BackupsPanel } from './BackupsPanel';
import { GroupMembershipPanel } from './GroupMembershipPanel';
import { TutorialsManagerPanel } from './TutorialsManagerPanel';
import { CommunityModerationPanel } from './CommunityModerationPanel';
import { AutomationAgentsPanel } from './AutomationAgentsPanel';
import { AffiliateManagementPanel } from './AffiliateManagementPanel';
import { WhatsAppMemberImporterPanel } from './WhatsAppMemberImporterPanel';
import { AppointmentsTable } from '../promoter/AppointmentsTable';

type AdminTab =
  | 'dashboard'
  | 'products'
  | 'events'
  | 'group-memberships'
  | 'tutorials'
  | 'backups'
  | 'appointments'
  | 'blogs'
  | 'email'
  | 'social'
  | 'automation'
  | 'orders'
  | 'coupons'
  | 'membership'
  | 'affiliates'
  | 'showcase'
  | 'community'
  | 'whatsapp'
  | 'users'
  | 'appearance';

export function AdminDashboardPage() {
  const {
    currentUser,
    products,
    blogPosts,
    tutorials,
    groupMemberships,
    orders,
    licenses,
    coupons,
    users,
    whatsappGroups,
    appearance,
    membershipPlans,
    userMemberships,
    affiliates,
    affiliateConversions,
    affiliatePayouts,
    showcaseSites,
    adminSessionVerified,
    navigate,
    logout,
    upsertProduct,
    deleteProduct,
    duplicateProduct,
    upsertBlogPost,
    deleteBlogPost,
    toggleBlogPostStatus,
    deleteBlogComment,
    updateOrderStatus,
    resolveOrderRefund,
    toggleLicenseStatus,
    upsertCoupon,
    deleteCoupon,
    upsertWhatsAppGroup,
    deleteWhatsAppGroup,
    toggleWhatsAppGroupStatus,
    updateMembershipPlan,
    assignMembershipByAdmin,
    updateAffiliateCommissionRate,
    updateAffiliateConversionStatus,
    updateAffiliatePayoutStatus,
    upsertShowcaseSite,
    toggleShowcaseSite,
    deleteShowcaseSite,
    updateUserRole,
    updateAppearance,
    resetDemoDatabase,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('tab');
      if (p === 'appointments' || p === 'bookings' || p === 'facilitator') return 'appointments';
      if (p === 'events') return 'events';
      if (p === 'products') return 'products';
      if (p === 'blogs') return 'blogs';
      if (p === 'email') return 'email';
      if (p === 'orders') return 'orders';
    }
    return 'dashboard';
  });
  const [paymentLogs, setPaymentLogs] = useState<
    Array<{
      id: string;
      timestamp: string;
      stage: string;
      outcome: string;
      reference: string;
      email?: string;
      amountNgn?: number;
      message: string;
    }>
  >([]);
  const [adminSessionTier, setAdminSessionTier] = useState<'superadmin' | 'admin'>('superadmin');
  const [funnelReport, setFunnelReport] = useState<{
    totalEvents: number;
    counts: Record<string, number>;
    stages: Array<{ id: string; label: string; count: number }>;
  } | null>(null);
  const [abReport, setAbReport] = useState<
    Array<{
      id: string;
      name: string;
      sampleSizeTargetPerVariant: number;
      sampleSizeReached: boolean;
      status: string;
      variants: Record<
        'A' | 'B',
        {
          variant: 'A' | 'B';
          exposures: number;
          signups: number;
          checkoutsStarted: number;
          signupRatePct: number;
          checkoutRatePct: number;
        }
      >;
    }>
  >([]);
  const [abandonedSummary, setAbandonedSummary] = useState<{
    activeCarts: number;
    convertedCarts: number;
    totalSent: number;
    opened: number;
    clicked: number;
    converted: number;
  } | null>(null);
  const [retentionSummary, setRetentionSummary] = useState<{
    activeEnrollments: number;
    totalSent: number;
    opened: number;
    clicked: number;
    converted: number;
  } | null>(null);
  const [fraudLogs, setFraudLogs] = useState<
    Array<{
      id: string;
      type: string;
      orderId: string;
      email: string;
      cardLast4?: string;
      reason: string;
      status: string;
      timestamp: string;
    }>
  >([]);
  const [reconciliationReport, setReconciliationReport] = useState<{
    checkedAt: string;
    paidOrdersChecked: number;
    settlementsChecked: number;
    mismatchCount: number;
    mismatches: Array<{ kind: string; orderId?: string; reference: string; amountNgn: number; email?: string }>;
  } | null>(null);
  const [uptimeStatus, setUptimeStatus] = useState<{
    checkedAt: string;
    allHealthy: boolean;
    results: Array<{ name: string; url: string; ok: boolean; status: number; latencyMs: number }>;
  } | null>(null);

  useEffect(() => {
    if (!adminSessionVerified) return;
    fetch('/api/auth/admin/session')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { authenticated?: boolean; adminTier?: 'superadmin' | 'admin' } | null) => {
        if (d?.authenticated && d.adminTier) setAdminSessionTier(d.adminTier);
      })
      .catch(() => {});
  }, [adminSessionVerified]);

  useEffect(() => {
    if (!adminSessionVerified || activeTab !== 'dashboard') return;
    fetch('/api/admin/payment-logs')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; logs?: typeof paymentLogs } | null) => {
        if (data?.ok && Array.isArray(data.logs)) {
          setPaymentLogs(data.logs);
        }
      })
      .catch(() => {});
    fetch('/api/admin/funnel-report')
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            totalEvents?: number;
            counts?: Record<string, number>;
            stages?: Array<{ id: string; label: string; count: number }>;
          } | null
        ) => {
          if (data?.ok && Array.isArray(data.stages)) {
            setFunnelReport({
              totalEvents: data.totalEvents ?? 0,
              counts: data.counts ?? {},
              stages: data.stages,
            });
          }
        }
      )
      .catch(() => {});
    fetch('/api/admin/ab-report')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; experiments?: typeof abReport } | null) => {
        if (data?.ok && Array.isArray(data.experiments)) {
          setAbReport(data.experiments);
        }
      })
      .catch(() => {});
    fetch('/api/admin/abandoned-carts')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; summary?: typeof abandonedSummary } | null) => {
        if (data?.ok && data.summary) {
          setAbandonedSummary(data.summary);
        }
      })
      .catch(() => {});
    fetch('/api/admin/retention')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; summary?: typeof retentionSummary } | null) => {
        if (data?.ok && data.summary) {
          setRetentionSummary(data.summary);
        }
      })
      .catch(() => {});
    fetch('/api/admin/fraud-logs')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; logs?: typeof fraudLogs } | null) => {
        if (data?.ok && Array.isArray(data.logs)) {
          setFraudLogs(data.logs);
        }
      })
      .catch(() => {});
    fetch('/api/admin/reconciliation')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; latest?: typeof reconciliationReport } | null) => {
        if (data?.ok && data.latest) {
          setReconciliationReport(data.latest);
        }
      })
      .catch(() => {});
    fetch('/api/admin/uptime')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; latest?: typeof uptimeStatus } | null) => {
        if (data?.ok && data.latest) {
          setUptimeStatus(data.latest);
        }
      })
      .catch(() => {});
  }, [adminSessionVerified, activeTab]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined);
  const [isYouTubeRepurposerOpen, setIsYouTubeRepurposerOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState<BlogPost | null | undefined>(undefined);
  const [productSearch, setProductSearch] = useState('');
  const [productTypeFilter, setProductTypeFilter] = useState<ProductType | 'all'>('all');
  const [digitalSubFilter, setDigitalSubFilter] = useState<DigitalResourceSubType | 'all'>('all');
  const [blogCategoryFilter, setBlogCategoryFilter] = useState<BlogCategory | 'all'>('all');
  const [blogSearch, setBlogSearch] = useState('');

  // Coupon creation state
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'fixed'>('percent');
  const [newCouponValue, setNewCouponValue] = useState('25');
  const [newCouponMinSpend, setNewCouponMinSpend] = useState('30');

  // WhatsApp Group creation state
  const [waName, setWaName] = useState('');
  const [waUrl, setWaUrl] = useState('');
  const [waCategory, setWaCategory] = useState<WhatsAppGroup['category']>('course');
  const [waVisibility, setWaVisibility] = useState<WhatsAppGroup['visibility']>('public');
  const [waProductId, setWaProductId] = useState('');
  const [waMaxMembers, setWaMaxMembers] = useState('500');
  const [waDescription, setWaDescription] = useState('');
  const [waError, setWaError] = useState<string | null>(null);

  // Membership assignment & plan draft state
  const [assignUserId, setAssignUserId] = useState('');
  const [assignPlanId, setAssignPlanId] = useState<MembershipTierId>('paid');
  const [assignStatus, setAssignStatus] = useState<UserMembership['status']>('active');
  const [planDrafts, setPlanDrafts] = useState<Record<MembershipTierId, MembershipPlan>>(() =>
    membershipPlans.reduce(
      (acc, plan) => ({ ...acc, [plan.id]: { ...plan } }),
      {} as Record<MembershipTierId, MembershipPlan>
    )
  );

  // Showcase Site CRUD state
  const [showId, setShowId] = useState<string | null>(null);
  const [showName, setShowName] = useState('');
  const [showUrl, setShowUrl] = useState('');
  const [showImage, setShowImage] = useState<string>(MEDIA_LIBRARY_ASSETS[0]?.url || '');
  const [showOrder, setShowOrder] = useState('1');
  const [showError, setShowError] = useState<string | null>(null);

  // Appearance draft state (strictly sanitized to DIGITAL WEALTH CREATORS)
  const [appearanceDraft, setAppearanceDraft] = useState<StorefrontAppearance>(() => ({
    ...appearance,
    brandName: (!appearance.brandName || appearance.brandName.toLowerCase().includes('coursemart'))
      ? 'DIGITAL WEALTH CREATORS'
      : appearance.brandName,
  }));

  const analytics = useMemo(() => {
    const completedOrders = orders.filter((o) => o.status === 'completed');
    const grossRevenue = completedOrders.reduce((sum, o) => sum + o.total, 0);
    const activeLicenses = licenses.filter((l) => l.status === 'active').length;
    const totalEnrollments = products.reduce((sum, p) => sum + p.studentsCount, 0);

    const revByType: Record<ProductType, number> = { course: 0, ebook: 0, software: 0 };
    completedOrders.forEach((o) =>
      o.items.forEach((item) => {
        revByType[item.productType] += item.price;
      })
    );
    const maxTypeRev = Math.max(1, revByType.course, revByType.ebook, revByType.software);

    return {
      grossRevenue,
      completedCount: completedOrders.length,
      activeLicenses,
      totalEnrollments,
      revByType,
      maxTypeRev,
    };
  }, [orders, licenses, products]);

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <main className="min-h-screen bg-[#f0f0f1] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#c3c4c7] p-8 text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-[#1d2327]">
            Administrator Authentication Required
          </h1>
          <p className="text-sm text-slate-600">
            Access to the operations command center requires verified administrator credentials and an active server session.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
            <button
              type="button"
              onClick={() => navigate('/admin-login')}
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
            >
              Sign In via Admin Portal
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-5 py-2.5 text-xs font-bold text-[#1d2327] border border-[#8c8f94] rounded-sm hover:bg-slate-50 cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </main>
    );
  }

  const filteredProducts = products.filter((p) => {
    if (productTypeFilter !== 'all' && p.type !== productTypeFilter) return false;
    if (
      productTypeFilter === 'ebook' &&
      digitalSubFilter !== 'all' &&
      getDigitalSubType(p) !== digitalSubFilter
    ) {
      return false;
    }
    if (productSearch.trim()) {
      const q = productSearch.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.instructorName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredBlogs = filterAndSortBlogPosts(blogPosts, {
    category: blogCategoryFilter,
    search: blogSearch,
    includeDrafts: true,
  });

  const allBlogComments = blogPosts.flatMap((post) =>
    post.comments.map((comment) => ({
      postId: post.id,
      postTitle: post.title,
      postSlug: post.slug,
      comment,
    }))
  );

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newCouponCode.trim().toUpperCase();
    if (!cleanCode) return;
    const newC: Coupon = {
      id: `coup-${Date.now()}`,
      code: cleanCode,
      discountType: newCouponType,
      value: Math.max(1, Number(newCouponValue) || 10),
      minSpend: Math.max(0, Number(newCouponMinSpend) || 0),
      active: true,
      usageCount: 0,
      maxUses: 500,
      expiresAt: '2028-12-31T23:59:59Z',
    };
    upsertCoupon(newC);
    setNewCouponCode('');
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const next = [...appearanceDraft.sectionOrder];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    const temp = next[index];
    next[index] = next[target];
    next[target] = temp;
    setAppearanceDraft((prev) => ({ ...prev, sectionOrder: next }));
  };

  const handleCreateWhatsAppGroup = (e: React.FormEvent) => {
    e.preventDefault();
    setWaError(null);
    if (!waName.trim()) {
      setWaError('Group name is required.');
      return;
    }
    if (!isValidWhatsAppInviteUrl(waUrl)) {
      setWaError('Enter a valid https://chat.whatsapp.com/... or https://wa.me/... invite link.');
      return;
    }
    const newGroup: WhatsAppGroup = {
      id: `wag-${Date.now()}`,
      name: waName.trim(),
      description:
        waDescription.trim() ||
        'Managed WhatsApp community for students, announcements, and peer support.',
      inviteUrl: waUrl.trim(),
      category: waCategory,
      productId: waProductId || undefined,
      membersCount: 1,
      maxMembers: Math.max(10, Number(waMaxMembers) || 500),
      active: true,
      visibility: waVisibility,
      createdAt: new Date().toISOString(),
    };
    upsertWhatsAppGroup(newGroup);
    setWaName('');
    setWaUrl('');
    setWaProductId('');
    setWaDescription('');
  };

  const handleShowcaseFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setShowError('Please upload an image under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setShowImage(reader.result);
        setShowError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveShowcaseSite = (e: React.FormEvent) => {
    e.preventDefault();
    setShowError(null);
    if (!showName.trim()) {
      setShowError('Website name is required.');
      return;
    }
    const cleanUrl = showUrl.trim();
    if (!/^https?:\/\/\S+/i.test(cleanUrl)) {
      setShowError('Website URL must start with https:// or http://');
      return;
    }
    const cleanImage = showImage.trim() || MEDIA_LIBRARY_ASSETS[0]?.url || '';
    if (!cleanImage) {
      setShowError('Select or upload a website preview image.');
      return;
    }
    const existing = showId ? showcaseSites.find((s) => s.id === showId) : undefined;
    const site: ShowcaseSite = {
      id: existing?.id || `show-${Date.now()}`,
      name: showName.trim(),
      url: cleanUrl,
      image: cleanImage,
      active: existing ? existing.active : true,
      order: Math.max(1, Number(showOrder) || showcaseSites.length + 1),
      createdAt: existing?.createdAt || new Date().toISOString(),
    };
    upsertShowcaseSite(site);
    setShowId(null);
    setShowName('');
    setShowUrl('');
    setShowImage(MEDIA_LIBRARY_ASSETS[0]?.url || '');
    setShowOrder(String(showcaseSites.length + 2));
  };

  interface NavItem {
    id: AdminTab | 'link-instructor' | 'link-promoter' | 'link-vault' | 'link-verify';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    badgeColor?: string;
    route?: string;
  }

  interface NavSection {
    title: string;
    items: NavItem[];
  }

  const navSections: NavSection[] = [
    {
      title: 'Commerce & Operations',
      items: [
        { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
        { id: 'products', label: 'Products & Courses', icon: Package, badge: products.length },
        {
          id: 'orders',
          label: 'Orders & Licenses',
          icon: ShoppingBag,
          badge: orders.filter((o) => o.status === 'pending').length || undefined,
          badgeColor: 'bg-amber-400 text-slate-950 font-bold',
        },
        { id: 'coupons', label: 'Discount Coupons', icon: Tag, badge: coupons.length },
        { id: 'membership', label: 'Membership Tiers', icon: Crown },
        { id: 'affiliates', label: 'Affiliates Program', icon: Share2 },
      ],
    },
    {
      title: 'Learning & Curriculum',
      items: [
        { id: 'events', label: 'Events & Masterclasses', icon: Calendar },
        { id: 'group-memberships', label: 'Group Memberships', icon: Users, badge: groupMemberships.length },
        { id: 'tutorials', label: 'Tutorials & Guides', icon: BookOpen, badge: tutorials.length },
        { id: 'backups', label: 'Backups', icon: Database },
        { id: 'appointments', label: 'Facilitator Bookings', icon: CalendarCheck },
        {
          id: 'link-instructor',
          label: 'Instructor LMS Studio',
          icon: GraduationCap,
          route: '/instructor',
        },
        {
          id: 'link-promoter',
          label: 'Promoter & Speaker Hub',
          icon: Award,
          route: '/promoter',
        },
        {
          id: 'link-vault',
          label: 'Member Prompt Vault',
          icon: KeyRound,
          route: '/vault',
        },
        {
          id: 'link-verify',
          label: 'Certificate Registry',
          icon: CheckCircle2,
          route: '/verify-certificate',
        },
      ],
    },
    {
      title: 'Editorial & Marketing',
      items: [
        { id: 'blogs', label: 'Blogs & Articles', icon: FileText, badge: blogPosts.length },
        { id: 'email', label: 'Email Broadcast', icon: Mail },
        { id: 'social', label: 'Social Media Queue', icon: Sparkles },
        { id: 'automation', label: 'Automation Agents', icon: Bot },
        { id: 'showcase', label: 'Client Showcase', icon: Globe, badge: showcaseSites.length },
      ],
    },
    {
      title: 'Community & System',
      items: [
        { id: 'community', label: 'Community Forum', icon: MessageSquare },
        { id: 'whatsapp', label: 'WhatsApp Groups', icon: MessageCircle, badge: whatsappGroups.length },
        { id: 'users', label: 'Users & Roles', icon: Users, badge: users.length },
        { id: 'appearance', label: 'Appearance & Theme', icon: Paintbrush },
      ],
    },
  ];

  const navItems = navSections.flatMap((s) =>
    s.items.filter((i) => !i.route)
  ) as Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }>;

  return (
    <div className="min-h-screen bg-[#f0f0f1] flex flex-col">
      {/* Admin Console Top Bar */}
      <header className="h-10 bg-[#1d2327] text-white px-4 flex items-center justify-between text-xs border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="px-1.5 py-0.5 rounded bg-[#d4af37] text-[#0a192f] font-black text-[10px] tracking-wider font-display shadow-xs">
              DWC
            </span>
            <span className="font-display font-bold text-white whitespace-nowrap text-xs">
              DIGITAL WEALTH CREATORS · Admin
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-slate-300 hover:text-[#72aee6] whitespace-nowrap cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Visit Site</span>
          </button>
          <button
            type="button"
            onClick={() => setEditingProduct(null)}
            className="hidden sm:inline-flex items-center gap-1 text-slate-300 hover:text-[#72aee6] whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Product</span>
          </button>
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden sm:inline text-slate-300">
            Howdy, <strong className="text-white">{currentUser.name}</strong>
          </span>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </header>

      {/* Mobile Sticky Module Bar */}
      <div className="md:hidden bg-[#1d2327] border-b border-slate-800 px-4 py-2.5 flex items-center justify-between text-xs text-white">
        <button
          type="button"
          onClick={() => setMobileNavOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-[#2c3338] hover:bg-[#32393e] text-white font-bold cursor-pointer"
          aria-expanded={mobileNavOpen}
        >
          <Menu className="w-4 h-4 text-[#72aee6]" />
          <span>All Modules Menu ({activeTab.toUpperCase()})</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
              mobileNavOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
        <span className="text-[11px] text-slate-400 font-mono">
          {navSections.reduce((acc, s) => acc + s.items.length, 0)} Total Modules
        </span>
      </div>

      <div className="flex-1 flex flex-col md:flex-row">
        {/* Admin Dark Sidebar - Displays All Modules */}
        <aside
          className={`w-full md:w-[240px] bg-[#1d2327] text-slate-200 shrink-0 md:sticky md:top-10 md:h-[calc(100vh-40px)] md:overflow-y-auto border-r border-slate-800 flex flex-col justify-between ${
            mobileNavOpen ? 'block' : 'hidden md:flex'
          }`}
          aria-label="Admin navigation"
        >
          <div>
            <div className="p-3 bg-[#161c20] border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-[#d4af37] text-[#0a192f] font-black text-[9px] flex items-center justify-center font-display">
                  DWC
                </span>
                <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                  Admin Modules ({navSections.reduce((acc, s) => acc + s.items.length, 0)})
                </span>
              </div>
              <span className="text-[9px] text-emerald-400 font-mono font-bold bg-emerald-950/60 px-1.5 py-0.5 rounded">
                Active
              </span>
            </div>

            <nav className="p-2 space-y-4">
              {navSections.map((sec) => (
                <div key={sec.title} className="space-y-1">
                  <p className="px-3 text-[10px] font-bold tracking-wider uppercase text-slate-500 font-mono">
                    {sec.title}
                  </p>
                  <div className="space-y-0.5">
                    {sec.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (item.route) {
                              navigate(item.route);
                            } else {
                              setActiveTab(item.id as AdminTab);
                            }
                            setMobileNavOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-sm text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#2271b1] text-white shadow-xs'
                              : 'text-slate-300 hover:bg-[#2c3338] hover:text-[#72aee6]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {item.badge !== undefined && (
                              <span
                                className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums ${
                                  item.badgeColor || 'bg-slate-700 text-slate-300'
                                }`}
                              >
                                {item.badge}
                              </span>
                            )}
                            {item.route && (
                              <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </div>

          <div className="p-3 border-t border-slate-800 bg-[#161c20] space-y-2">
            <button
              type="button"
              onClick={resetDemoDatabase}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold text-slate-300 border border-slate-700 rounded-sm hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Seed Database</span>
            </button>
            <div className="text-[10px] text-slate-500 text-center font-mono">
              DIGITAL WEALTH CREATORS © 2026
            </div>
          </div>
        </aside>

        {/* Main Admin Content Canvas */}
        <main className="flex-1 p-5 sm:p-7 space-y-6 overflow-x-hidden">
          {/* 1. DASHBOARD OVERVIEW */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-2xl font-bold text-[#1d2327]">Dashboard</h1>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('products');
                    setEditingProduct(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New Product</span>
                </button>
              </div>

              {/* 4 KPI Metaboxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-[#c3c4c7] p-4 rounded-sm">
                  <p className="text-xs font-semibold text-slate-500">Gross Store Revenue</p>
                  <p className="font-display text-2xl font-extrabold text-[#1d2327] mt-1 tabular-nums">
                    {formatNaira(analytics.grossRevenue)}
                  </p>
                </div>
                <div className="bg-white border border-[#c3c4c7] p-4 rounded-sm">
                  <p className="text-xs font-semibold text-slate-500">Completed Orders</p>
                  <p className="font-display text-2xl font-extrabold text-[#1d2327] mt-1 tabular-nums">
                    {analytics.completedCount}
                  </p>
                </div>
                <div className="bg-white border border-[#c3c4c7] p-4 rounded-sm">
                  <p className="text-xs font-semibold text-slate-500">Active License Keys</p>
                  <p className="font-display text-2xl font-extrabold text-[#1d2327] mt-1 tabular-nums">
                    {analytics.activeLicenses}
                  </p>
                </div>
                <div className="bg-white border border-[#c3c4c7] p-4 rounded-sm">
                  <p className="text-xs font-semibold text-slate-500">Total Learners & Buyers</p>
                  <p className="font-display text-2xl font-extrabold text-[#1d2327] mt-1 tabular-nums">
                    {analytics.totalEnrollments.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Metabox Split: Revenue by Format & Recent Orders */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <section className="lg:col-span-5 bg-white border border-[#c3c4c7] rounded-sm">
                  <div className="px-4 py-3 border-b border-[#c3c4c7]">
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Revenue by Product Format
                    </h2>
                  </div>
                  <div className="p-4 space-y-4">
                    {(['course', 'ebook', 'software'] as ProductType[]).map((t) => {
                      const val = analytics.revByType[t];
                      const pct = Math.round((val / analytics.maxTypeRev) * 100);
                      const typeTitle =
                        t === 'ebook' ? 'Digital Products' : formatProductTypeLabel(t);
                      return (
                        <div key={t} className="space-y-1.5">
                          <div className="flex justify-between text-xs font-semibold text-slate-700 tabular-nums">
                            <span>{typeTitle}</span>
                            <span>{formatNaira(val)}</span>
                          </div>
                          <div className="h-2.5 bg-slate-100 rounded-sm overflow-hidden">
                            <div
                              className="h-full bg-[#2271b1]"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="lg:col-span-7 bg-white border border-[#c3c4c7] rounded-sm">
                  <div className="px-4 py-3 border-b border-[#c3c4c7] flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Recent Marketplace Orders
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-semibold text-[#2271b1] hover:underline cursor-pointer"
                    >
                      View all orders
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="px-4 py-2.5">Order</th>
                          <th className="px-4 py-2.5">Customer</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 tabular-nums">
                        {orders.slice(0, 5).map((ord) => (
                          <tr key={ord.id}>
                            <td className="px-4 py-2.5 font-mono font-bold text-[#2271b1]">
                              {ord.id}
                            </td>
                            <td className="px-4 py-2.5 text-slate-800">{ord.customerName}</td>
                            <td className="px-4 py-2.5 capitalize font-semibold text-emerald-700">
                              {ord.status}
                            </td>
                            <td className="px-4 py-2.5 text-right font-bold">
                              {formatNaira(ord.total)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>

              {/* Metabox Split: Failed/Pending Payments & New Signups */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <section className="lg:col-span-7 bg-white border border-[#c3c4c7] rounded-sm">
                  <div className="px-4 py-3 border-b border-[#c3c4c7] flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Failed, Abandoned &amp; Pending Payments
                    </h2>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Support &amp; Refund Audit
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    {(() => {
                      const flaggedLogs = paymentLogs
                        .filter((l) => l.outcome !== 'success')
                        .slice(0, 5);
                      if (flaggedLogs.length === 0) {
                        const pendingOrRefunded = orders
                          .filter((o) => o.status === 'pending' || o.status === 'refunded')
                          .slice(0, 5);
                        if (pendingOrRefunded.length === 0) {
                          return (
                            <p className="p-4 text-xs text-slate-500">
                              No failed or pending payment attempts recorded.
                            </p>
                          );
                        }
                        return (
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                              <tr>
                                <th className="px-4 py-2.5">Ref / Order</th>
                                <th className="px-4 py-2.5">Customer</th>
                                <th className="px-4 py-2.5">Status</th>
                                <th className="px-4 py-2.5 text-right">Amount</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 tabular-nums">
                              {pendingOrRefunded.map((ord) => (
                                <tr key={ord.id}>
                                  <td className="px-4 py-2.5 font-mono text-slate-700">
                                    {ord.paymentReference || ord.id}
                                  </td>
                                  <td className="px-4 py-2.5 text-slate-800">{ord.customerEmail}</td>
                                  <td className="px-4 py-2.5 capitalize font-semibold text-amber-700">
                                    {ord.status}
                                  </td>
                                  <td className="px-4 py-2.5 text-right font-bold">
                                    {formatNaira(ord.total)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        );
                      }
                      return (
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                            <tr>
                              <th className="px-4 py-2.5">Reference</th>
                              <th className="px-4 py-2.5">Customer</th>
                              <th className="px-4 py-2.5">Outcome</th>
                              <th className="px-4 py-2.5">Reason</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {flaggedLogs.map((log) => (
                              <tr key={log.id}>
                                <td className="px-4 py-2.5 font-mono text-[11px] text-slate-700">
                                  {log.reference}
                                </td>
                                <td className="px-4 py-2.5 text-slate-800">{log.email || '—'}</td>
                                <td className="px-4 py-2.5 capitalize font-bold text-rose-700">
                                  {log.outcome}
                                </td>
                                <td className="px-4 py-2.5 text-slate-600 truncate max-w-[200px]">
                                  {log.message}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      );
                    })()}
                  </div>
                </section>

                <section className="lg:col-span-5 bg-white border border-[#c3c4c7] rounded-sm">
                  <div className="px-4 py-3 border-b border-[#c3c4c7] flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      New Signups
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('users')}
                      className="text-xs font-semibold text-[#2271b1] hover:underline cursor-pointer"
                    >
                      Manage users
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {[...users]
                      .sort(
                        (a, b) =>
                          new Date(b.joinedAt || 0).getTime() - new Date(a.joinedAt || 0).getTime()
                      )
                      .slice(0, 5)
                      .map((u) => (
                        <div key={u.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">{u.name}</p>
                            <p className="text-[11px] text-slate-500 truncate">{u.email}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold capitalize text-[10px]">
                              {u.role}
                            </span>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              {u.joinedAt ? new Date(u.joinedAt).toLocaleDateString() : 'Recent'}
                            </p>
                          </div>
                        </div>
                      ))}
                  </div>
                </section>
              </div>

              {/* Conversion Funnel & Drop-off Report */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Conversion Funnel &amp; Drop-Off Report
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Privacy-respecting telemetry: Homepage → Catalog/Path → Product → Cart → Checkout → Payment Success
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-600 tabular-nums">
                    {funnelReport ? `${funnelReport.totalEvents} recorded events` : 'Loading telemetry...'}
                  </span>
                </div>
                <div className="p-4 space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {(
                      funnelReport?.stages ?? [
                        { id: 'homepage', label: 'Homepage', count: 0 },
                        { id: 'discovery', label: 'Catalog / Learning Path', count: 0 },
                        { id: 'product', label: 'Product Page', count: 0 },
                        { id: 'cart', label: 'Add to Cart', count: 0 },
                        { id: 'checkout', label: 'Checkout Started', count: 0 },
                        { id: 'payment', label: 'Payment Success', count: 0 },
                      ]
                    ).map((stage, idx, arr) => {
                      const prevCount = idx > 0 ? arr[idx - 1].count : stage.count;
                      const convPct =
                        idx === 0 || prevCount === 0
                          ? null
                          : Math.min(100, Math.round((stage.count / prevCount) * 100));
                      return (
                        <div
                          key={stage.id}
                          className="p-3 rounded-sm border border-slate-200 bg-slate-50 space-y-1"
                        >
                          <p className="text-[11px] font-semibold text-slate-500 truncate">
                            {idx + 1}. {stage.label}
                          </p>
                          <p className="font-display text-xl font-extrabold text-[#1d2327] tabular-nums">
                            {stage.count}
                          </p>
                          {convPct !== null && (
                            <p className="text-[10px] font-semibold text-slate-600 tabular-nums">
                              {convPct}% from prev step
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-500">Hero CTA Clicks:</span>{' '}
                      <strong className="tabular-nums">{funnelReport?.counts.hero_cta_click ?? 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Path Clicks:</span>{' '}
                      <strong className="tabular-nums">{funnelReport?.counts.learning_path_click ?? 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Add to Cart:</span>{' '}
                      <strong className="tabular-nums">{funnelReport?.counts.add_to_cart ?? 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Payment Failed:</span>{' '}
                      <strong className="text-rose-700 tabular-nums">{funnelReport?.counts.payment_failed ?? 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Signup Started:</span>{' '}
                      <strong className="tabular-nums">{funnelReport?.counts.signup_started ?? 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Signup Completed:</span>{' '}
                      <strong className="text-emerald-700 tabular-nums">{funnelReport?.counts.signup_completed ?? 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Order Bump Accept:</span>{' '}
                      <strong className="text-[#0a192f] tabular-nums">
                        {funnelReport?.counts.order_bump_accepted ?? 0}/{funnelReport?.counts.order_bump_shown ?? 0}{' '}
                        ({funnelReport?.counts.order_bump_shown
                          ? Math.round(((funnelReport.counts.order_bump_accepted ?? 0) / funnelReport.counts.order_bump_shown) * 100)
                          : 0}%)
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Post-Purchase Upsell:</span>{' '}
                      <strong className="text-[#0a192f] tabular-nums">
                        {funnelReport?.counts.post_purchase_upsell_accepted ?? 0}/{funnelReport?.counts.post_purchase_upsell_shown ?? 0}{' '}
                        ({funnelReport?.counts.post_purchase_upsell_shown
                          ? Math.round(((funnelReport.counts.post_purchase_upsell_accepted ?? 0) / funnelReport.counts.post_purchase_upsell_shown) * 100)
                          : 0}%)
                      </strong>
                    </div>
                  </div>
                </div>
              </section>

              {/* A/B Experiment Results */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      A/B Experiment Results (Sample Size Guard: 200 / variant)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Tracks signup and checkout-started conversion per variant without switching on early numbers.
                    </p>
                  </div>
                </div>
                <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {(abReport.length > 0
                    ? abReport
                    : [
                        {
                          id: 'hero_headline',
                          name: 'Homepage Hero Headline',
                          sampleSizeTargetPerVariant: 200,
                          sampleSizeReached: false,
                          status: 'collecting_data',
                          variants: {
                            A: { variant: 'A' as const, exposures: 0, signups: 0, checkoutsStarted: 0, signupRatePct: 0, checkoutRatePct: 0 },
                            B: { variant: 'B' as const, exposures: 0, signups: 0, checkoutsStarted: 0, signupRatePct: 0, checkoutRatePct: 0 },
                          },
                        },
                        {
                          id: 'membership_layout',
                          name: 'Membership Pricing Layout',
                          sampleSizeTargetPerVariant: 200,
                          sampleSizeReached: false,
                          status: 'collecting_data',
                          variants: {
                            A: { variant: 'A' as const, exposures: 0, signups: 0, checkoutsStarted: 0, signupRatePct: 0, checkoutRatePct: 0 },
                            B: { variant: 'B' as const, exposures: 0, signups: 0, checkoutsStarted: 0, signupRatePct: 0, checkoutRatePct: 0 },
                          },
                        },
                      ]
                  ).map((exp) => (
                    <div key={exp.id} className="border border-slate-200 rounded-sm p-4 space-y-3 bg-slate-50">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-xs font-bold text-slate-900">{exp.name}</h3>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            exp.sampleSizeReached
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {exp.sampleSizeReached ? 'Sample Reached' : 'Collecting Data'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        {(['A', 'B'] as const).map((v) => {
                          const stat = exp.variants[v];
                          return (
                            <div key={v} className="bg-white border border-slate-200 rounded p-2.5 space-y-1 tabular-nums">
                              <p className="font-bold text-slate-900">Variant {v}</p>
                              <p className="text-[11px] text-slate-600">
                                Exposures: <strong>{stat.exposures}</strong> / {exp.sampleSizeTargetPerVariant}
                              </p>
                              <p className="text-[11px] text-slate-600">
                                Signups: <strong>{stat.signups}</strong> ({stat.signupRatePct}%)
                              </p>
                              <p className="text-[11px] text-slate-600">
                                Checkout Started: <strong>{stat.checkoutsStarted}</strong> ({stat.checkoutRatePct}%)
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Abandoned Cart Recovery Sequence Report */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Abandoned-Cart Recovery (1h → 24h → 72h Incentive)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Automated email/WhatsApp follow-ups stop immediately upon payment conversion.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/abandoned-carts/process', { method: 'POST' });
                      const data = (await resp.json()) as { dispatched?: number };
                      showToast(`Recovery check complete: ${data.dispatched ?? 0} reminder(s) sent.`);
                      const refresh = await fetch('/api/admin/abandoned-carts');
                      const rJson = (await refresh.json()) as { summary?: typeof abandonedSummary };
                      if (rJson.summary) setAbandonedSummary(rJson.summary);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Recovery Check Now
                  </button>
                </div>
                <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs tabular-nums">
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Active Carts</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {abandonedSummary?.activeCarts ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Reminders Sent</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {abandonedSummary?.totalSent ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Opened</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {abandonedSummary?.opened ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Clicked</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {abandonedSummary?.clicked ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Converted</p>
                    <p className="font-display text-xl font-extrabold text-emerald-700">
                      {abandonedSummary?.converted ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Recovered Carts</p>
                    <p className="font-display text-xl font-extrabold text-emerald-700">
                      {abandonedSummary?.convertedCarts ?? 0}
                    </p>
                  </div>
                </div>
              </section>

              {/* Post-Purchase Retention & Cross-Sell Automation */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Post-Purchase Retention &amp; Cross-Sell (Welcome · 7d Path · 14d Re-engage · 30/60/90d Win-Back)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Stops automatically when the learner logs in, resumes progress, or completes the course.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/retention/process', { method: 'POST' });
                      const data = (await resp.json()) as { sentCount?: number };
                      showToast(`Retention check complete: ${data.sentCount ?? 0} message(s) sent.`);
                      const refresh = await fetch('/api/admin/retention');
                      const rJson = (await refresh.json()) as { summary?: typeof retentionSummary };
                      if (rJson.summary) setRetentionSummary(rJson.summary);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Retention Check Now
                  </button>
                </div>
                <div className="p-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs tabular-nums">
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Active Enrollments</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {retentionSummary?.activeEnrollments ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Messages Sent</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {retentionSummary?.totalSent ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Opened</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {retentionSummary?.opened ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Clicked</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {retentionSummary?.clicked ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Converted</p>
                    <p className="font-display text-xl font-extrabold text-emerald-700">
                      {retentionSummary?.converted ?? 0}
                    </p>
                  </div>
                </div>
              </section>

              {/* Fraud, Declined Payments & Chargebacks */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7]">
                  <h2 className="font-display text-sm font-bold text-[#1d2327]">
                    Fraud Holds, Declined Payments &amp; Chargebacks
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Logs velocity holds, Paystack declined payments, and chargeback disputes with order ID, email, card last 4 digits, and timestamp.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Type</th>
                        <th className="px-3 py-2 font-semibold">Order / Ref</th>
                        <th className="px-3 py-2 font-semibold">Email</th>
                        <th className="px-3 py-2 font-semibold">Card Last 4</th>
                        <th className="px-3 py-2 font-semibold">Reason</th>
                        <th className="px-3 py-2 font-semibold">Timestamp</th>
                        <th className="px-3 py-2 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {fraudLogs.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-3 py-5 text-center text-slate-500">
                            No declined payments, fraud holds, or chargebacks recorded.
                          </td>
                        </tr>
                      ) : (
                        fraudLogs.slice(0, 20).map((f) => (
                          <tr key={f.id}>
                            <td className="px-3 py-2 font-semibold uppercase text-[10px]">{f.type}</td>
                            <td className="px-3 py-2 font-mono text-[11px]">{f.orderId}</td>
                            <td className="px-3 py-2">{f.email}</td>
                            <td className="px-3 py-2 font-mono">{f.cardLast4 ? `•••• ${f.cardLast4}` : '—'}</td>
                            <td className="px-3 py-2 text-slate-600 max-w-xs truncate">{f.reason}</td>
                            <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{f.timestamp.slice(0, 19).replace('T', ' ')}</td>
                            <td className="px-3 py-2 text-right">
                              {f.status !== 'resolved' ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await fetch(`/api/admin/fraud-logs/${f.id}/resolve`, { method: 'POST' });
                                    setFraudLogs((prev) =>
                                      prev.map((x) => (x.id === f.id ? { ...x, status: 'resolved' } : x))
                                    );
                                  }}
                                  className="px-2 py-1 text-[11px] font-semibold text-white bg-[#2271b1] rounded cursor-pointer"
                                >
                                  Resolve
                                </button>
                              ) : (
                                <span className="text-[11px] text-emerald-700 font-semibold">Resolved</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Payment Reconciliation Automation */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Paystack Settlement Reconciliation Report
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Cross-checks Paystack settlement records against completed admin orders and flags mismatches.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/admin/reconciliation/run', { method: 'POST' });
                      const d = (await resp.json()) as { report?: typeof reconciliationReport };
                      if (d.report) {
                        setReconciliationReport(d.report);
                        showToast(`Reconciliation complete: ${d.report.mismatchCount} mismatch(es) found.`);
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Reconciliation Now
                  </button>
                </div>
                <div className="p-4 space-y-3 text-xs">
                  {reconciliationReport ? (
                    <>
                      <div className="grid grid-cols-3 gap-3 tabular-nums">
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Paid Orders Checked</p>
                          <p className="font-display text-lg font-extrabold">{reconciliationReport.paidOrdersChecked}</p>
                        </div>
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Settlements Checked</p>
                          <p className="font-display text-lg font-extrabold">{reconciliationReport.settlementsChecked}</p>
                        </div>
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Mismatches Flagged</p>
                          <p
                            className={`font-display text-lg font-extrabold ${
                              reconciliationReport.mismatchCount > 0 ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {reconciliationReport.mismatchCount}
                          </p>
                        </div>
                      </div>
                      {reconciliationReport.mismatches.length > 0 && (
                        <ul className="space-y-1 text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded p-3">
                          {reconciliationReport.mismatches.slice(0, 10).map((m, i) => (
                            <li key={`${m.reference}-${i}`}>
                              <strong>{m.kind}</strong> · Ref: <span className="font-mono">{m.reference}</span>
                              {m.orderId ? ` · Order: ${m.orderId}` : ''} · {formatNaira(m.amountNgn)}
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  ) : (
                    <p className="text-slate-500">Click "Run Reconciliation Now" to generate today&apos;s report.</p>
                  )}
                </div>
              </section>

              {/* Uptime Monitoring & Alerting */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Uptime Monitoring (Homepage, Checkout &amp; Webhook)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Monitor <code className="font-mono">/api/uptime/health</code> in UptimeRobot/Better Uptime; alerts email &amp; webhook immediately on failure.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/uptime/check', { method: 'POST' });
                      const d = (await resp.json()) as { record?: typeof uptimeStatus };
                      if (d.record) {
                        setUptimeStatus(d.record);
                        showToast(d.record.allHealthy ? 'All endpoints healthy.' : 'Downtime detected — alert dispatched!');
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Uptime Probe
                  </button>
                </div>
                <div className="p-4 text-xs">
                  {uptimeStatus ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {uptimeStatus.results.map((r) => (
                        <div key={r.name} className="p-3 rounded-sm border border-slate-200 bg-slate-50 flex items-center justify-between">
                          <div>
                            <p className="font-bold text-slate-900">{r.name}</p>
                            <p className="text-[11px] text-slate-500">{r.latencyMs}ms · HTTP {r.status}</p>
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm ${
                              r.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {r.ok ? 'UP' : 'DOWN'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-500">Click "Run Uptime Probe" to test Homepage, Checkout, and Webhook health.</p>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* 2. PRODUCTS CRUD */}
          {activeTab === 'products' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-2xl font-bold text-[#1d2327]">Products</h1>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsYouTubeRepurposerOpen(true)}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 rounded-sm inline-flex items-center gap-1.5 cursor-pointer shadow-sm transition"
                  >
                    <Youtube className="w-3.5 h-3.5" />
                    <span>Repurpose YouTube Video</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add New</span>
                  </button>
                </div>
              </div>

              <div className="bg-white border border-[#c3c4c7] p-3 rounded-sm flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'course', label: 'Video Courses' },
                      { id: 'ebook', label: 'Digital Products' },
                      { id: 'software', label: 'Software & License' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setProductTypeFilter(t.id);
                        if (t.id !== 'ebook') setDigitalSubFilter('all');
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer ${
                        productTypeFilter === t.id
                          ? 'bg-[#2271b1] text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}

                  {productTypeFilter === 'ebook' && (
                    <select
                      aria-label="Filter digital resource subtype"
                      value={digitalSubFilter}
                      onChange={(e) =>
                        setDigitalSubFilter(e.target.value as DigitalResourceSubType | 'all')
                      }
                      className="h-8 px-2 text-xs border border-[#8c8f94] rounded-sm bg-white"
                    >
                      <option value="all">All Digital Subtypes</option>
                      {DIGITAL_SUBMENU_ITEMS.map((sub) => (
                        <option key={sub.subType} value={sub.subType}>
                          {sub.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search products..."
                  aria-label="Filter admin products"
                  className="h-8 px-3 text-xs border border-[#8c8f94] rounded-sm bg-white"
                />
              </div>

              <div className="bg-white border border-[#c3c4c7] rounded-sm overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-[#c3c4c7] text-slate-700 font-bold">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Price</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 tabular-nums">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#2271b1] text-sm">{p.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {p.instructorName} · {p.studentsCount.toLocaleString()} buyers
                          </p>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {formatProductTypeLabel(p.type, p.digitalSubType)}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{p.category}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {formatNaira(p.price)}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              upsertProduct({
                                ...p,
                                status: p.status === 'published' ? 'draft' : 'published',
                              })
                            }
                            className={`font-bold capitalize underline cursor-pointer ${
                              p.status === 'published' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {p.status}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingProduct(p)}
                              aria-label={`Edit ${p.title}`}
                              className="p-1.5 text-[#2271b1] hover:bg-blue-50 rounded cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => duplicateProduct(p.id)}
                              aria-label={`Duplicate ${p.title}`}
                              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProduct(p.id)}
                              aria-label={`Delete ${p.title}`}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2B. BLOGS & COMMENTS CMS */}
          {activeTab === 'blogs' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#1d2327]">
                    Blogs & Reader Comments CMS
                  </h1>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Publish editorial articles across AI, Mentorship, Leadership, Vibe Coding, and
                    Apps Deployment, link matching products, and moderate comments.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingBlog(null)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Write New Article</span>
                </button>
              </div>

              <div className="bg-white border border-[#c3c4c7] p-3 rounded-sm flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBlogCategoryFilter('all')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer ${
                      blogCategoryFilter === 'all'
                        ? 'bg-[#2271b1] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    All ({blogPosts.length})
                  </button>
                  {BLOG_CATEGORY_ITEMS.map((cat) => (
                    <button
                      key={cat.category}
                      type="button"
                      onClick={() => setBlogCategoryFilter(cat.category)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer ${
                        blogCategoryFilter === cat.category
                          ? 'bg-[#2271b1] text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {cat.category}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  value={blogSearch}
                  onChange={(e) => setBlogSearch(e.target.value)}
                  placeholder="Search articles..."
                  aria-label="Filter admin blog articles"
                  className="h-8 px-3 text-xs border border-[#8c8f94] rounded-sm bg-white"
                />
              </div>

              <div className="bg-white border border-[#c3c4c7] rounded-sm overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-[#c3c4c7] text-slate-700 font-bold">
                    <tr>
                      <th className="px-4 py-3">Article Title</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Author</th>
                      <th className="px-4 py-3">Linked Items</th>
                      <th className="px-4 py-3">Comments</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 tabular-nums">
                    {filteredBlogs.map((post) => (
                      <tr key={post.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#2271b1] text-sm">{post.title}</p>
                          <p className="text-[11px] text-slate-500">
                            /blog/{post.slug} · {post.readTimeMinutes} min read
                          </p>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-800">{post.category}</td>
                        <td className="px-4 py-3 text-slate-700">{post.authorName}</td>
                        <td className="px-4 py-3 text-slate-700">
                          {post.relatedProductIds.length} products
                        </td>
                        <td className="px-4 py-3 text-slate-700">{post.comments.length}</td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => toggleBlogPostStatus(post.id)}
                            className={`font-bold capitalize underline cursor-pointer ${
                              post.status === 'published' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {post.status}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => navigate(`/blog/${post.slug}`)}
                              aria-label={`Open ${post.title}`}
                              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingBlog(post)}
                              aria-label={`Edit ${post.title}`}
                              className="p-1.5 text-[#2271b1] hover:bg-blue-50 rounded cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteBlogPost(post.id)}
                              aria-label={`Delete ${post.title}`}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Reader Comments Moderation Panel */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-x-auto">
                <div className="px-4 py-3 border-b border-[#c3c4c7] font-display text-sm font-bold text-[#1d2327] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#2271b1]" />
                  <span>Recent Reader Comments Moderation ({allBlogComments.length})</span>
                </div>
                {allBlogComments.length === 0 ? (
                  <p className="p-5 text-xs text-slate-500">No reader comments yet.</p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                      <tr>
                        <th className="px-4 py-2.5">Reader</th>
                        <th className="px-4 py-2.5">Article</th>
                        <th className="px-4 py-2.5">Comment</th>
                        <th className="px-4 py-2.5 text-right">Moderation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {allBlogComments.map(({ postId, postTitle, postSlug, comment }) => (
                        <tr key={comment.id}>
                          <td className="px-4 py-2.5 font-semibold text-slate-900">
                            {comment.userName}
                            <span className="block text-[10px] text-slate-500 capitalize">
                              {comment.userRole}
                            </span>
                          </td>
                          <td className="px-4 py-2.5">
                            <button
                              type="button"
                              onClick={() => navigate(`/blog/${postSlug}`)}
                              className="text-[#2271b1] hover:underline font-medium text-left cursor-pointer"
                            >
                              {postTitle}
                            </button>
                          </td>
                          <td className="px-4 py-2.5 text-slate-700 max-w-md">{comment.body}</td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => deleteBlogComment(postId, comment.id)}
                              className="px-2.5 py-1 text-xs font-semibold text-rose-700 border border-rose-200 rounded-sm hover:bg-rose-50 cursor-pointer"
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>

              {/* Fraud, Declined Payments & Chargebacks */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7]">
                  <h2 className="font-display text-sm font-bold text-[#1d2327]">
                    Fraud Holds, Declined Payments &amp; Chargebacks
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Logs velocity holds, Paystack declined payments, and chargeback disputes with order ID, email, card last 4 digits, and timestamp.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Type</th>
                        <th className="px-3 py-2 font-semibold">Order / Ref</th>
                        <th className="px-3 py-2 font-semibold">Email</th>
                        <th className="px-3 py-2 font-semibold">Card Last 4</th>
                        <th className="px-3 py-2 font-semibold">Reason</th>
                        <th className="px-3 py-2 font-semibold">Timestamp</th>
                        <th className="px-3 py-2 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {fraudLogs.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-3 py-5 text-center text-slate-500">
                            No declined payments, fraud holds, or chargebacks recorded.
                          </td>
                        </tr>
                      ) : (
                        fraudLogs.slice(0, 20).map((f) => (
                          <tr key={f.id}>
                            <td className="px-3 py-2 font-semibold uppercase text-[10px]">{f.type}</td>
                            <td className="px-3 py-2 font-mono text-[11px]">{f.orderId}</td>
                            <td className="px-3 py-2">{f.email}</td>
                            <td className="px-3 py-2 font-mono">{f.cardLast4 ? `•••• ${f.cardLast4}` : '—'}</td>
                            <td className="px-3 py-2 text-slate-600 max-w-xs truncate">{f.reason}</td>
                            <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{f.timestamp.slice(0, 19).replace('T', ' ')}</td>
                            <td className="px-3 py-2 text-right">
                              {f.status !== 'resolved' ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await fetch(`/api/admin/fraud-logs/${f.id}/resolve`, { method: 'POST' });
                                    setFraudLogs((prev) =>
                                      prev.map((x) => (x.id === f.id ? { ...x, status: 'resolved' } : x))
                                    );
                                  }}
                                  className="px-2 py-1 text-[11px] font-semibold text-white bg-[#2271b1] rounded cursor-pointer"
                                >
                                  Resolve
                                </button>
                              ) : (
                                <span className="text-[11px] text-emerald-700 font-semibold">Resolved</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Payment Reconciliation Automation */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Paystack Settlement Reconciliation Report
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Cross-checks Paystack settlement records against completed admin orders and flags mismatches.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/admin/reconciliation/run', { method: 'POST' });
                      const d = (await resp.json()) as { report?: typeof reconciliationReport };
                      if (d.report) {
                        setReconciliationReport(d.report);
                        showToast(`Reconciliation complete: ${d.report.mismatchCount} mismatch(es) found.`);
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Reconciliation Now
                  </button>
                </div>
                <div className="p-4 space-y-3 text-xs">
                  {reconciliationReport ? (
                    <>
                      <div className="grid grid-cols-3 gap-3 tabular-nums">
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Paid Orders Checked</p>
                          <p className="font-display text-lg font-extrabold">{reconciliationReport.paidOrdersChecked}</p>
                        </div>
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Settlements Checked</p>
                          <p className="font-display text-lg font-extrabold">{reconciliationReport.settlementsChecked}</p>
                        </div>
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Mismatches Flagged</p>
                          <p
                            className={`font-display text-lg font-extrabold ${
                              reconciliationReport.mismatchCount > 0 ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {reconciliationReport.mismatchCount}
                          </p>
                        </div>
                      </div>
                      {reconciliationReport.mismatches.length > 0 && (
                        <ul className="space-y-1 text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded p-3">
                          {reconciliationReport.mismatches.slice(0, 10).map((m, i) => (
                            <li key={`${m.reference}-${i}`}>
                              <strong>{m.kind}</strong> · Ref: <span className="font-mono">{m.reference}</span>
                              {m.orderId ? ` · Order: ${m.orderId}` : ''} · {formatNaira(m.amountNgn)}
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  ) : (
                    <p className="text-slate-500">Click "Run Reconciliation Now" to generate today&apos;s report.</p>
                  )}
                </div>
              </section>

              {/* Uptime Monitoring & Alerting */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Uptime Monitoring (Homepage, Checkout &amp; Webhook)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Monitor <code className="font-mono">/api/uptime/health</code> in UptimeRobot/Better Uptime; alerts email &amp; webhook immediately on failure.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/uptime/check', { method: 'POST' });
                      const d = (await resp.json()) as { record?: typeof uptimeStatus };
                      if (d.record) {
                        setUptimeStatus(d.record);
                        showToast(d.record.allHealthy ? 'All endpoints healthy.' : 'Downtime detected — alert dispatched!');
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Uptime Probe
                  </button>
                </div>
                <div className="p-4 text-xs">
                  {uptimeStatus ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {uptimeStatus.results.map((r) => (
                        <div key={r.name} className="p-3 rounded-sm border border-slate-200 bg-slate-50 flex items-center justify-between">
                          <div>
                            <p className="font-bold text-slate-900">{r.name}</p>
                            <p className="text-[11px] text-slate-500">{r.latencyMs}ms · HTTP {r.status}</p>
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm ${
                              r.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {r.ok ? 'UP' : 'DOWN'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-500">Click "Run Uptime Probe" to test Homepage, Checkout, and Webhook health.</p>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* 3. ORDERS & LICENSES */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-[#1d2327]">
                Orders & License Key Registry
              </h1>

              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-x-auto">
                <div className="px-4 py-3 border-b border-[#c3c4c7] font-display text-sm font-bold text-[#1d2327]">
                  Orders ({orders.length})
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                    <tr>
                      <th className="px-4 py-3">Order ID</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Items</th>
                      <th className="px-4 py-3">Payment / Ref</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3">Status & Verification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 tabular-nums">
                    {orders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="px-4 py-3 font-mono font-bold text-[#2271b1]">
                          {ord.id}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{ord.customerName}</p>
                          <p className="text-[11px] text-slate-500">{ord.customerEmail}</p>
                          {ord.orderNotes && (
                            <p className="text-[11px] text-slate-600 mt-1 italic">
                              Note: {ord.orderNotes}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          <p>{ord.items.map((i) => i.variantName ? `${i.productTitle} (${i.variantName})` : i.productTitle).join(', ')}</p>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {ord.affiliateCode && (
                              <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded-sm">
                                Ref: {ord.affiliateCode}
                              </span>
                            )}
                            {Boolean(ord.membershipDiscount && ord.membershipDiscount > 0) && (
                              <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-sm">
                                Member -{formatNaira(ord.membershipDiscount ?? 0)}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          <p className="font-semibold">
                            {ord.paymentMethod === 'gtb_whatsapp'
                              ? 'GTB + WhatsApp'
                              : ord.paymentMethod === 'paystack'
                              ? 'Paystack'
                              : 'Card'}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500">
                            {ord.paymentReference || ord.couponCode || '—'}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right font-bold">{formatNaira(ord.total)}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              aria-label={`Order status for ${ord.id}`}
                              value={ord.status}
                              onChange={(e) =>
                                updateOrderStatus(ord.id, e.target.value as OrderStatus)
                              }
                              className="h-8 px-2 text-xs border border-[#8c8f94] rounded-sm bg-white"
                            >
                              <option value="completed">Completed</option>
                              <option value="pending">Pending</option>
                              <option value="refunded">Refunded</option>
                            </select>
                            {ord.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => updateOrderStatus(ord.id, 'completed')}
                                className="h-8 px-2.5 text-[11px] font-bold text-white bg-emerald-700 hover:bg-emerald-600 rounded-sm inline-flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Verify Payment & Unlock</span>
                              </button>
                            )}
                            {ord.refundStatus && ord.refundStatus !== 'none' && (
                              <span
                                className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm ${
                                  ord.refundStatus === 'requested'
                                    ? 'bg-amber-100 text-amber-800'
                                    : ord.refundStatus === 'approved'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                Refund: {ord.refundStatus}
                              </span>
                            )}
                          </div>
                          {ord.refundStatus === 'requested' && (
                            <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded-sm space-y-1.5">
                              {ord.refundReason && (
                                <p className="text-[11px] text-amber-900">
                                  Reason: {ord.refundReason}
                                </p>
                              )}
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => resolveOrderRefund(ord.id, 'approved')}
                                  className="px-2 py-1 text-[11px] font-bold text-white bg-emerald-700 hover:bg-emerald-600 rounded-sm cursor-pointer"
                                >
                                  Approve Refund
                                </button>
                                <button
                                  type="button"
                                  onClick={() => resolveOrderRefund(ord.id, 'declined')}
                                  className="px-2 py-1 text-[11px] font-bold text-rose-700 bg-white border border-rose-300 hover:bg-rose-50 rounded-sm cursor-pointer"
                                >
                                  Decline Refund
                                </button>
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-x-auto">
                <div className="px-4 py-3 border-b border-[#c3c4c7] font-display text-sm font-bold text-[#1d2327] flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#2271b1]" />
                  <span>Issued Software License Keys ({licenses.length})</span>
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                    <tr>
                      <th className="px-4 py-3">License Key</th>
                      <th className="px-4 py-3">Software Product</th>
                      <th className="px-4 py-3">Seats Used</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 tabular-nums">
                    {licenses.map((lic) => (
                      <tr key={lic.id}>
                        <td className="px-4 py-3 font-mono font-bold text-slate-900">
                          {lic.key}
                        </td>
                        <td className="px-4 py-3 text-slate-800">
                          {lic.productTitle} ({lic.tierName})
                        </td>
                        <td className="px-4 py-3">
                          {lic.activatedDomains.length} / {lic.maxSeats}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`font-bold capitalize ${
                              lic.status === 'active' ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {lic.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleLicenseStatus(lic.id)}
                            className="px-2.5 py-1 border border-[#8c8f94] rounded-sm hover:bg-slate-50 font-semibold cursor-pointer"
                          >
                            {lic.status === 'active' ? 'Revoke Key' : 'Restore Key'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              {/* Fraud, Declined Payments & Chargebacks */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7]">
                  <h2 className="font-display text-sm font-bold text-[#1d2327]">
                    Fraud Holds, Declined Payments &amp; Chargebacks
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Logs velocity holds, Paystack declined payments, and chargeback disputes with order ID, email, card last 4 digits, and timestamp.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Type</th>
                        <th className="px-3 py-2 font-semibold">Order / Ref</th>
                        <th className="px-3 py-2 font-semibold">Email</th>
                        <th className="px-3 py-2 font-semibold">Card Last 4</th>
                        <th className="px-3 py-2 font-semibold">Reason</th>
                        <th className="px-3 py-2 font-semibold">Timestamp</th>
                        <th className="px-3 py-2 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {fraudLogs.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-3 py-5 text-center text-slate-500">
                            No declined payments, fraud holds, or chargebacks recorded.
                          </td>
                        </tr>
                      ) : (
                        fraudLogs.slice(0, 20).map((f) => (
                          <tr key={f.id}>
                            <td className="px-3 py-2 font-semibold uppercase text-[10px]">{f.type}</td>
                            <td className="px-3 py-2 font-mono text-[11px]">{f.orderId}</td>
                            <td className="px-3 py-2">{f.email}</td>
                            <td className="px-3 py-2 font-mono">{f.cardLast4 ? `•••• ${f.cardLast4}` : '—'}</td>
                            <td className="px-3 py-2 text-slate-600 max-w-xs truncate">{f.reason}</td>
                            <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{f.timestamp.slice(0, 19).replace('T', ' ')}</td>
                            <td className="px-3 py-2 text-right">
                              {f.status !== 'resolved' ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await fetch(`/api/admin/fraud-logs/${f.id}/resolve`, { method: 'POST' });
                                    setFraudLogs((prev) =>
                                      prev.map((x) => (x.id === f.id ? { ...x, status: 'resolved' } : x))
                                    );
                                  }}
                                  className="px-2 py-1 text-[11px] font-semibold text-white bg-[#2271b1] rounded cursor-pointer"
                                >
                                  Resolve
                                </button>
                              ) : (
                                <span className="text-[11px] text-emerald-700 font-semibold">Resolved</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Payment Reconciliation Automation */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Paystack Settlement Reconciliation Report
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Cross-checks Paystack settlement records against completed admin orders and flags mismatches.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/admin/reconciliation/run', { method: 'POST' });
                      const d = (await resp.json()) as { report?: typeof reconciliationReport };
                      if (d.report) {
                        setReconciliationReport(d.report);
                        showToast(`Reconciliation complete: ${d.report.mismatchCount} mismatch(es) found.`);
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Reconciliation Now
                  </button>
                </div>
                <div className="p-4 space-y-3 text-xs">
                  {reconciliationReport ? (
                    <>
                      <div className="grid grid-cols-3 gap-3 tabular-nums">
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Paid Orders Checked</p>
                          <p className="font-display text-lg font-extrabold">{reconciliationReport.paidOrdersChecked}</p>
                        </div>
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Settlements Checked</p>
                          <p className="font-display text-lg font-extrabold">{reconciliationReport.settlementsChecked}</p>
                        </div>
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Mismatches Flagged</p>
                          <p
                            className={`font-display text-lg font-extrabold ${
                              reconciliationReport.mismatchCount > 0 ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {reconciliationReport.mismatchCount}
                          </p>
                        </div>
                      </div>
                      {reconciliationReport.mismatches.length > 0 && (
                        <ul className="space-y-1 text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded p-3">
                          {reconciliationReport.mismatches.slice(0, 10).map((m, i) => (
                            <li key={`${m.reference}-${i}`}>
                              <strong>{m.kind}</strong> · Ref: <span className="font-mono">{m.reference}</span>
                              {m.orderId ? ` · Order: ${m.orderId}` : ''} · {formatNaira(m.amountNgn)}
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  ) : (
                    <p className="text-slate-500">Click "Run Reconciliation Now" to generate today&apos;s report.</p>
                  )}
                </div>
              </section>

              {/* Uptime Monitoring & Alerting */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Uptime Monitoring (Homepage, Checkout &amp; Webhook)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Monitor <code className="font-mono">/api/uptime/health</code> in UptimeRobot/Better Uptime; alerts email &amp; webhook immediately on failure.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/uptime/check', { method: 'POST' });
                      const d = (await resp.json()) as { record?: typeof uptimeStatus };
                      if (d.record) {
                        setUptimeStatus(d.record);
                        showToast(d.record.allHealthy ? 'All endpoints healthy.' : 'Downtime detected — alert dispatched!');
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Uptime Probe
                  </button>
                </div>
                <div className="p-4 text-xs">
                  {uptimeStatus ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {uptimeStatus.results.map((r) => (
                        <div key={r.name} className="p-3 rounded-sm border border-slate-200 bg-slate-50 flex items-center justify-between">
                          <div>
                            <p className="font-bold text-slate-900">{r.name}</p>
                            <p className="text-[11px] text-slate-500">{r.latencyMs}ms · HTTP {r.status}</p>
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm ${
                              r.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {r.ok ? 'UP' : 'DOWN'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-500">Click "Run Uptime Probe" to test Homepage, Checkout, and Webhook health.</p>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* 4. COUPONS ENGINE */}
          {activeTab === 'coupons' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-[#1d2327]">
                Marketing Coupons Engine
              </h1>

              <form
                onSubmit={handleCreateCoupon}
                className="bg-white border border-[#c3c4c7] p-5 rounded-sm grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
              >
                <div>
                  <label htmlFor="new-coupon-code" className="block text-xs font-bold text-slate-700 mb-1">
                    Coupon Code
                  </label>
                  <input
                    id="new-coupon-code"
                    type="text"
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value)}
                    placeholder="SPRING25"
                    className="w-full h-9 px-3 text-xs font-mono uppercase border border-[#8c8f94] rounded-sm"
                  />
                </div>
                <div>
                  <label htmlFor="new-coupon-type" className="block text-xs font-bold text-slate-700 mb-1">
                    Discount Type
                  </label>
                  <select
                    id="new-coupon-type"
                    value={newCouponType}
                    onChange={(e) => setNewCouponType(e.target.value as 'percent' | 'fixed')}
                    className="w-full h-9 px-2 text-xs border border-[#8c8f94] rounded-sm bg-white"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed Cart (₦)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="new-coupon-val" className="block text-xs font-bold text-slate-700 mb-1">
                    Discount Value
                  </label>
                  <input
                    id="new-coupon-val"
                    type="number"
                    value={newCouponValue}
                    onChange={(e) => setNewCouponValue(e.target.value)}
                    className="w-full h-9 px-3 text-xs tabular-nums border border-[#8c8f94] rounded-sm"
                  />
                </div>
                <div>
                  <label htmlFor="new-coupon-min" className="block text-xs font-bold text-slate-700 mb-1">
                    Min Spend (₦)
                  </label>
                  <input
                    id="new-coupon-min"
                    type="number"
                    value={newCouponMinSpend}
                    onChange={(e) => setNewCouponMinSpend(e.target.value)}
                    className="w-full h-9 px-3 text-xs tabular-nums border border-[#8c8f94] rounded-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 px-4 text-xs font-bold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                >
                  Create Coupon
                </button>
              </form>

              <div className="bg-white border border-[#c3c4c7] rounded-sm overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                    <tr>
                      <th className="px-4 py-3">Code</th>
                      <th className="px-4 py-3">Discount</th>
                      <th className="px-4 py-3">Min Spend</th>
                      <th className="px-4 py-3">Usage</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 tabular-nums">
                    {coupons.map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-3 font-mono font-bold text-[#2271b1]">{c.code}</td>
                        <td className="px-4 py-3 font-semibold">
                          {c.discountType === 'percent' ? `${c.value}% off` : `${formatNaira(c.value)} off`}
                        </td>
                        <td className="px-4 py-3">{formatNaira(c.minSpend)}</td>
                        <td className="px-4 py-3">
                          {c.usageCount} / {c.maxUses}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => upsertCoupon({ ...c, active: !c.active })}
                            className={`font-bold underline cursor-pointer ${
                              c.active ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            {c.active ? 'Active' : 'Paused'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => deleteCoupon(c.id)}
                            aria-label={`Delete coupon ${c.code}`}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. AUTOMATION AGENTS PANEL */}
          {activeTab === 'automation' && <AutomationAgentsPanel />}

          {/* 4A. COMMUNITY MODERATION PANEL */}
          {activeTab === 'community' && <CommunityModerationPanel />}

          {/* 4B. WHATSAPP GROUPS MANAGEMENT */}
          {activeTab === 'whatsapp' && (
            <div className="space-y-6">
              <WhatsAppMemberImporterPanel />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#1d2327]">
                    WhatsApp Groups & Communities
                  </h1>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Manage cohort groups, VIP buyer channels, and settlement desk links (
                    {TINTOL_PAYMENT_DETAILS.bankName} {TINTOL_PAYMENT_DETAILS.accountNumber} ·{' '}
                    {TINTOL_PAYMENT_DETAILS.phoneDisplay}).
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleCreateWhatsAppGroup}
                className="bg-white border border-[#c3c4c7] p-5 rounded-sm space-y-4"
              >
                <h2 className="font-display text-sm font-bold text-[#1d2327] border-b border-slate-200 pb-2">
                  Create WhatsApp Group Invite
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label
                      htmlFor="wa-group-name"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      Group Name
                    </label>
                    <input
                      id="wa-group-name"
                      type="text"
                      value={waName}
                      onChange={(e) => setWaName(e.target.value)}
                      placeholder="e.g. TypeScript Mastery Cohort"
                      className="w-full h-9 px-3 text-xs border border-[#8c8f94] rounded-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wa-group-url"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      WhatsApp Invite URL
                    </label>
                    <input
                      id="wa-group-url"
                      type="url"
                      value={waUrl}
                      onChange={(e) => setWaUrl(e.target.value)}
                      placeholder="https://chat.whatsapp.com/..."
                      className="w-full h-9 px-3 text-xs font-mono border border-[#8c8f94] rounded-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wa-group-category"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      Category
                    </label>
                    <select
                      id="wa-group-category"
                      value={waCategory}
                      onChange={(e) => setWaCategory(e.target.value as WhatsAppGroup['category'])}
                      className="w-full h-9 px-2 text-xs border border-[#8c8f94] rounded-sm bg-white"
                    >
                      <option value="course">Course Cohort</option>
                      <option value="ebook">eBook Readers</option>
                      <option value="software">Software Licensees</option>
                      <option value="vip">VIP Buyers</option>
                      <option value="general">Public Community</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="wa-group-visibility"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      Access Rule
                    </label>
                    <select
                      id="wa-group-visibility"
                      value={waVisibility}
                      onChange={(e) =>
                        setWaVisibility(e.target.value as WhatsAppGroup['visibility'])
                      }
                      className="w-full h-9 px-2 text-xs border border-[#8c8f94] rounded-sm bg-white"
                    >
                      <option value="public">Public (Storefront Footer + Library)</option>
                      <option value="enrolled_only">Enrolled / Verified Buyers Only</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-4">
                    <label
                      htmlFor="wa-group-product"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      Linked Product (optional)
                    </label>
                    <select
                      id="wa-group-product"
                      value={waProductId}
                      onChange={(e) => setWaProductId(e.target.value)}
                      className="w-full h-9 px-2 text-xs border border-[#8c8f94] rounded-sm bg-white"
                    >
                      <option value="">All / General Storefront</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="wa-group-max"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      Max Members
                    </label>
                    <input
                      id="wa-group-max"
                      type="number"
                      value={waMaxMembers}
                      onChange={(e) => setWaMaxMembers(e.target.value)}
                      className="w-full h-9 px-3 text-xs tabular-nums border border-[#8c8f94] rounded-sm"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label
                      htmlFor="wa-group-desc"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      Description
                    </label>
                    <input
                      id="wa-group-desc"
                      type="text"
                      value={waDescription}
                      onChange={(e) => setWaDescription(e.target.value)}
                      placeholder="Purpose of this WhatsApp group..."
                      className="w-full h-9 px-3 text-xs border border-[#8c8f94] rounded-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="w-full h-9 px-4 text-xs font-bold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                    >
                      Add Group
                    </button>
                  </div>
                </div>

                {waError && (
                  <p className="text-xs font-semibold text-rose-700">{waError}</p>
                )}
              </form>

              <div className="bg-white border border-[#c3c4c7] rounded-sm overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                    <tr>
                      <th className="px-4 py-3">Group Name & Description</th>
                      <th className="px-4 py-3">Category / Linked Product</th>
                      <th className="px-4 py-3">Visibility</th>
                      <th className="px-4 py-3">Members</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 tabular-nums">
                    {whatsappGroups.map((g) => {
                      const linkedProd = products.find((p) => p.id === g.productId);
                      return (
                        <tr key={g.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <p className="font-bold text-[#1d2327] text-sm">{g.name}</p>
                            <p className="text-[11px] text-slate-500 max-w-md">{g.description}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold capitalize text-slate-800">{g.category}</p>
                            <p className="text-[11px] text-slate-500">
                              {linkedProd ? linkedProd.title : 'General Storefront'}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() =>
                                upsertWhatsAppGroup({
                                  ...g,
                                  visibility:
                                    g.visibility === 'public' ? 'enrolled_only' : 'public',
                                })
                              }
                              className="underline font-semibold text-[#2271b1] cursor-pointer"
                            >
                              {g.visibility === 'public' ? 'Public' : 'Enrolled Only'}
                            </button>
                          </td>
                          <td className="px-4 py-3 font-mono">
                            {g.membersCount} / {g.maxMembers}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => toggleWhatsAppGroupStatus(g.id)}
                              className={`font-bold underline cursor-pointer ${
                                g.active ? 'text-emerald-700' : 'text-slate-500'
                              }`}
                            >
                              {g.active ? 'Active' : 'Paused'}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  if (typeof navigator !== 'undefined' && navigator.clipboard) {
                                    navigator.clipboard.writeText(g.inviteUrl).catch(() => {});
                                  }
                                  showToast(`Copied invite link for ${g.name}`);
                                }}
                                aria-label={`Copy invite link for ${g.name}`}
                                className="p-1.5 text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <a
                                href={g.inviteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open ${g.name} invite`}
                                className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                              <button
                                type="button"
                                onClick={() => deleteWhatsAppGroup(g.id)}
                                aria-label={`Delete ${g.name}`}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 5. USERS & ROLES */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <h1 className="font-display text-2xl font-bold text-[#1d2327]">Users & Roles</h1>
              <div className="bg-white border border-[#c3c4c7] rounded-sm overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Joined</th>
                      <th className="px-4 py-3">Orders</th>
                      <th className="px-4 py-3">Newsletter</th>
                      <th className="px-4 py-3">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 tabular-nums">
                    {users.map((u) => {
                      const orderCount = orders.filter((o) => o.userId === u.id).length;
                      const isRowSuperadmin =
                        (u as unknown as { adminTier?: string }).adminTier === 'superadmin' ||
                        u.email.toLowerCase() === 'superadmin@digitalwealthcreators.org.ng';
                      const lockSuperadmin = isRowSuperadmin && adminSessionTier !== 'superadmin';
                      return (
                        <tr key={u.id}>
                          <td className="px-4 py-3 font-bold text-[#1d2327]">
                            <span>{u.name}</span>
                            {isRowSuperadmin && (
                              <span className="ml-2 px-1.5 py-0.5 text-[10px] font-bold uppercase bg-amber-100 text-amber-900 rounded-sm">
                                Superadmin
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{u.email}</td>
                          <td className="px-4 py-3 text-slate-500">{u.joinedAt.slice(0, 10)}</td>
                          <td className="px-4 py-3">{orderCount}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 text-[10px] font-bold rounded-sm ${
                                u.newsletterOptIn
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {u.newsletterOptIn ? 'Opted In' : 'No'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <select
                              aria-label={`Role for ${u.name}`}
                              value={u.role}
                              disabled={lockSuperadmin}
                              title={lockSuperadmin ? 'Superadmin cannot be modified or removed by Admin' : undefined}
                              onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)}
                              className="h-8 px-2 text-xs border border-[#8c8f94] rounded-sm bg-white disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              <option value="customer">Customer / Student</option>
                              <option value="instructor">Instructor / Vendor</option>
                              <option value="admin">{isRowSuperadmin ? 'Superadmin' : 'Admin'}</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. STOREFRONT APPEARANCE & PAGE BUILDER */}
          {activeTab === 'appearance' && (
            <div className="space-y-6 max-w-4xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#1d2327]">
                    Storefront Appearance & Page Builder
                  </h1>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Customize announcement bar, hero copy, accent theme, and homepage section order.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      updateAppearance(appearanceDraft);
                      navigate('/');
                    }}
                    className="px-4 py-2 text-xs font-bold text-[#2271b1] border border-[#2271b1] bg-white rounded-sm hover:bg-blue-50 cursor-pointer"
                  >
                    Publish & Preview Site
                  </button>
                  <button
                    type="button"
                    onClick={() => updateAppearance(appearanceDraft)}
                    className="px-4 py-2 text-xs font-bold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Hero & Identity Metabox */}
                <section className="bg-white border border-[#c3c4c7] p-5 rounded-sm space-y-4">
                  <h2 className="font-display text-sm font-bold text-[#1d2327] border-b border-slate-200 pb-2">
                    Hero & Brand Settings
                  </h2>
                  <div>
                    <label htmlFor="admin-brand-name" className="block text-xs font-bold text-slate-700 mb-1">
                      Site / Brand Name
                    </label>
                    <input
                      id="admin-brand-name"
                      type="text"
                      value={appearanceDraft.brandName}
                      onChange={(e) =>
                        setAppearanceDraft((p) => ({ ...p, brandName: e.target.value }))
                      }
                      className="w-full h-9 px-3 text-xs border border-[#8c8f94] rounded-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-hero-title" className="block text-xs font-bold text-slate-700 mb-1">
                      Hero Headline
                    </label>
                    <input
                      id="admin-hero-title"
                      type="text"
                      value={appearanceDraft.heroTitle}
                      onChange={(e) =>
                        setAppearanceDraft((p) => ({ ...p, heroTitle: e.target.value }))
                      }
                      className="w-full h-9 px-3 text-xs border border-[#8c8f94] rounded-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-hero-sub" className="block text-xs font-bold text-slate-700 mb-1">
                      Hero Subtitle
                    </label>
                    <textarea
                      id="admin-hero-sub"
                      rows={3}
                      value={appearanceDraft.heroSubtitle}
                      onChange={(e) =>
                        setAppearanceDraft((p) => ({ ...p, heroSubtitle: e.target.value }))
                      }
                      className="w-full p-2.5 text-xs border border-[#8c8f94] rounded-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-accent" className="block text-xs font-bold text-slate-700 mb-1">
                      Primary Accent Palette
                    </label>
                    <select
                      id="admin-accent"
                      value={appearanceDraft.accentTheme}
                      onChange={(e) =>
                        setAppearanceDraft((p) => ({
                          ...p,
                          accentTheme: e.target.value as StorefrontAppearance['accentTheme'],
                        }))
                      }
                      className="w-full h-9 px-2 text-xs border border-[#8c8f94] rounded-sm bg-white"
                    >
                      <option value="indigo">Udemy Indigo (#5624d0)</option>
                      <option value="emerald">Emerald Studio (#0f766e)</option>
                      <option value="cobalt">Cobalt Pro (#1d4ed8)</option>
                    </select>
                  </div>
                </section>

                {/* Announcement Bar & Modular Sections */}
                <div className="space-y-5">
                  <section className="bg-white border border-[#c3c4c7] p-5 rounded-sm space-y-3">
                    <h2 className="font-display text-sm font-bold text-[#1d2327] border-b border-slate-200 pb-2">
                      Announcement Bar
                    </h2>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={appearanceDraft.announcementEnabled}
                        onChange={(e) =>
                          setAppearanceDraft((p) => ({
                            ...p,
                            announcementEnabled: e.target.checked,
                          }))
                        }
                        className="accent-[#2271b1]"
                      />
                      <span>Enable Promotional Top Bar</span>
                    </label>
                    <div>
                      <label htmlFor="admin-promo-text" className="block text-xs font-bold text-slate-700 mb-1">
                        Banner Text
                      </label>
                      <input
                        id="admin-promo-text"
                        type="text"
                        value={appearanceDraft.announcementText}
                        onChange={(e) =>
                          setAppearanceDraft((p) => ({
                            ...p,
                            announcementText: e.target.value,
                          }))
                        }
                        className="w-full h-9 px-3 text-xs border border-[#8c8f94] rounded-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="admin-promo-code" className="block text-xs font-bold text-slate-700 mb-1">
                          Featured Coupon
                        </label>
                        <input
                          id="admin-promo-code"
                          type="text"
                          value={appearanceDraft.announcementCoupon}
                          onChange={(e) =>
                            setAppearanceDraft((p) => ({
                              ...p,
                              announcementCoupon: e.target.value.toUpperCase(),
                            }))
                          }
                          className="w-full h-9 px-3 text-xs font-mono border border-[#8c8f94] rounded-sm"
                        />
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={appearanceDraft.announcementCountdownEnabled}
                            onChange={(e) =>
                              setAppearanceDraft((p) => ({
                                ...p,
                                announcementCountdownEnabled: e.target.checked,
                              }))
                            }
                            className="accent-[#2271b1]"
                          />
                          <span>Show Fixed Campaign Countdown</span>
                        </label>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="admin-promo-ends" className="block text-xs font-bold text-slate-700 mb-1">
                        Campaign End Timestamp (ISO UTC)
                      </label>
                      <input
                        id="admin-promo-ends"
                        type="text"
                        value={appearanceDraft.announcementEndsAt ?? '2026-11-26T23:59:59Z'}
                        onChange={(e) =>
                          setAppearanceDraft((p) => ({
                            ...p,
                            announcementEndsAt: e.target.value,
                          }))
                        }
                        placeholder="2026-11-26T23:59:59Z"
                        className="w-full h-9 px-3 text-xs font-mono border border-[#8c8f94] rounded-sm"
                      />
                    </div>
                  </section>

                  <section className="bg-white border border-[#c3c4c7] p-5 rounded-sm space-y-3">
                    <h2 className="font-display text-sm font-bold text-[#1d2327] border-b border-slate-200 pb-2">
                      Homepage Section Builder
                    </h2>
                    <div className="space-y-2">
                      {appearanceDraft.sectionOrder.map((sec, idx) => {
                        const isVisible =
                          sec === 'featured'
                            ? appearanceDraft.showFeaturedSection
                            : sec === 'catalog'
                            ? appearanceDraft.showCatalogSection
                            : appearanceDraft.showTrustStrip;
                        const label =
                          sec === 'featured'
                            ? 'Featured Releases Grid'
                            : sec === 'catalog'
                            ? 'Filterable Digital Catalog'
                            : 'Platform Value & Trust Strip';

                        return (
                          <div
                            key={sec}
                            className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-sm text-xs"
                          >
                            <label className="inline-flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isVisible}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setAppearanceDraft((p) => ({
                                    ...p,
                                    showFeaturedSection:
                                      sec === 'featured' ? checked : p.showFeaturedSection,
                                    showCatalogSection:
                                      sec === 'catalog' ? checked : p.showCatalogSection,
                                    showTrustStrip: sec === 'trust' ? checked : p.showTrustStrip,
                                  }));
                                }}
                                className="accent-[#2271b1]"
                              />
                              <span>{label}</span>
                            </label>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveSection(idx, -1)}
                                aria-label={`Move ${label} up`}
                                className="p-1 border border-slate-300 bg-white rounded-sm disabled:opacity-40 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === appearanceDraft.sectionOrder.length - 1}
                                onClick={() => moveSection(idx, 1)}
                                aria-label={`Move ${label} down`}
                                className="p-1 border border-slate-300 bg-white rounded-sm disabled:opacity-40 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </div>
              </div>
            </div>
          )}

          {/* 8. MEMBERSHIP MANAGEMENT */}
          {activeTab === 'membership' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#1d2327]">
                    Membership Plans & Member Passes
                  </h1>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Configure monthly/annual plan pricing, automatic store discount rates, and user access tiers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/membership')}
                  className="px-3.5 py-2 text-xs font-bold text-[#1d2327] bg-white border border-[#8c8f94] hover:bg-slate-50 rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>View Public Membership Page</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {membershipPlans.map((plan) => {
                  const draft = planDrafts[plan.id] || plan;
                  return (
                    <section
                      key={plan.id}
                      className="bg-white border border-[#c3c4c7] rounded-sm p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                        <div>
                          <h2 className="font-display text-sm font-bold text-[#1d2327]">
                            {plan.name}
                          </h2>
                          <p className="text-[11px] text-slate-500">{plan.audienceLabel}</p>
                        </div>
                        <span className="px-2 py-0.5 text-[10px] font-mono uppercase font-bold bg-slate-100 text-slate-700 rounded-sm">
                          {plan.id}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Standard 1-Year (₦)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={draft.annualPrice}
                            onChange={(e) =>
                              setPlanDrafts((prev) => ({
                                ...prev,
                                [plan.id]: { ...draft, annualPrice: Number(e.target.value) || 0 },
                              }))
                            }
                            className="w-full h-8 px-2 border border-[#8c8f94] rounded-sm text-xs tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Master Class 1-Year (₦)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={draft.masterclassPrice ?? (draft.id === 'paid' ? 25000 : 0)}
                            onChange={(e) =>
                              setPlanDrafts((prev) => ({
                                ...prev,
                                [plan.id]: { ...draft, masterclassPrice: Number(e.target.value) || 0 },
                              }))
                            }
                            className="w-full h-8 px-2 border border-[#8c8f94] rounded-sm text-xs tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Premium Discount (%)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={60}
                            value={draft.storeDiscountPercent}
                            onChange={(e) =>
                              setPlanDrafts((prev) => ({
                                ...prev,
                                [plan.id]: {
                                  ...draft,
                                  storeDiscountPercent: Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                                },
                              }))
                            }
                            className="w-full h-8 px-2 border border-[#8c8f94] rounded-sm text-xs tabular-nums"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Tagline
                        </label>
                        <input
                          type="text"
                          value={draft.tagline}
                          onChange={(e) =>
                            setPlanDrafts((prev) => ({
                              ...prev,
                              [plan.id]: { ...draft, tagline: e.target.value },
                            }))
                          }
                          className="w-full h-8 px-2 border border-[#8c8f94] rounded-sm text-xs"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(draft.featured)}
                            onChange={(e) =>
                              setPlanDrafts((prev) => ({
                                ...prev,
                                [plan.id]: {
                                  ...draft,
                                  featured: e.target.checked,
                                  recommendedBadge:
                                    e.target.checked && !draft.recommendedBadge
                                      ? 'Most Popular'
                                      : draft.recommendedBadge,
                                },
                              }))
                            }
                            className="accent-[#0a192f]"
                          />
                          <span>Highlight as Recommended (&quot;Most Popular&quot;)</span>
                        </label>
                      </div>

                      <button
                        type="button"
                        onClick={() => updateMembershipPlan(draft)}
                        className="w-full py-2 text-xs font-bold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                      >
                        Save {plan.name} Settings
                      </button>
                    </section>
                  );
                })}
              </div>

              <section className="bg-white border border-[#c3c4c7] rounded-sm p-4 space-y-4">
                <h2 className="font-display text-sm font-bold text-[#1d2327]">
                  Assign / Update Member Pass
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Account User
                    </label>
                    <select
                      aria-label="Select member account"
                      value={assignUserId || users[0]?.id || ''}
                      onChange={(e) => setAssignUserId(e.target.value)}
                      className="w-full h-9 px-2.5 text-xs border border-[#8c8f94] rounded-sm bg-white"
                    >
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.email})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Membership Tier
                    </label>
                    <select
                      aria-label="Select membership tier"
                      value={assignPlanId}
                      onChange={(e) => setAssignPlanId(e.target.value as MembershipTierId)}
                      className="w-full h-9 px-2.5 text-xs border border-[#8c8f94] rounded-sm bg-white"
                    >
                      {membershipPlans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Pass Status
                    </label>
                    <select
                      aria-label="Select pass status"
                      value={assignStatus}
                      onChange={(e) => setAssignStatus(e.target.value as UserMembership['status'])}
                      className="w-full h-9 px-2.5 text-xs border border-[#8c8f94] rounded-sm bg-white"
                    >
                      <option value="active">Active</option>
                      <option value="pending">Pending Verification</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      assignMembershipByAdmin(assignUserId || users[0]?.id || '', assignPlanId, assignStatus)
                    }
                    className="h-9 px-4 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-600 rounded-sm cursor-pointer"
                  >
                    Apply Member Pass
                  </button>
                </div>

                <div className="overflow-x-auto pt-2 border-t border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                      <tr>
                        <th className="px-3 py-2.5">Member</th>
                        <th className="px-3 py-2.5">Plan</th>
                        <th className="px-3 py-2.5">Billing</th>
                        <th className="px-3 py-2.5">Payment Ref</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5 text-right">Quick Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {userMemberships.map((m) => {
                        const account = users.find((u) => u.id === m.userId);
                        const plan = membershipPlans.find((p) => p.id === m.planId);
                        return (
                          <tr key={m.id}>
                            <td className="px-3 py-2.5">
                              <p className="font-semibold text-slate-900">{account?.name || m.userId}</p>
                              <p className="text-[11px] text-slate-500">{account?.email}</p>
                            </td>
                            <td className="px-3 py-2.5 font-semibold text-[#1d2327]">
                              {plan?.name || m.planId}
                            </td>
                            <td className="px-3 py-2.5 uppercase text-[11px] text-slate-600">
                              {m.billingCycle}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600">
                              {m.paymentReference || 'Admin Assigned'}
                            </td>
                            <td className="px-3 py-2.5">
                              <span
                                className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm ${
                                  m.status === 'active'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : m.status === 'pending'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {m.status}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right space-x-1.5">
                              {m.status !== 'active' && (
                                <button
                                  type="button"
                                  onClick={() => assignMembershipByAdmin(m.userId, m.planId, 'active')}
                                  className="px-2 py-1 text-[11px] font-bold text-white bg-emerald-700 hover:bg-emerald-600 rounded-sm cursor-pointer"
                                >
                                  Activate
                                </button>
                              )}
                              {m.status === 'active' && (
                                <button
                                  type="button"
                                  onClick={() => assignMembershipByAdmin(m.userId, m.planId, 'cancelled')}
                                  className="px-2 py-1 text-[11px] font-semibold text-rose-700 border border-rose-200 hover:bg-rose-50 rounded-sm cursor-pointer"
                                >
                                  Cancel
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Post-Purchase Retention & Cross-Sell Automation */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Post-Purchase Retention &amp; Cross-Sell (Welcome · 7d Path · 14d Re-engage · 30/60/90d Win-Back)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Stops automatically when the learner logs in, resumes progress, or completes the course.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/retention/process', { method: 'POST' });
                      const data = (await resp.json()) as { sentCount?: number };
                      showToast(`Retention check complete: ${data.sentCount ?? 0} message(s) sent.`);
                      const refresh = await fetch('/api/admin/retention');
                      const rJson = (await refresh.json()) as { summary?: typeof retentionSummary };
                      if (rJson.summary) setRetentionSummary(rJson.summary);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Retention Check Now
                  </button>
                </div>
                <div className="p-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs tabular-nums">
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Active Enrollments</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {retentionSummary?.activeEnrollments ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Messages Sent</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {retentionSummary?.totalSent ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Opened</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {retentionSummary?.opened ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Clicked</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {retentionSummary?.clicked ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Converted</p>
                    <p className="font-display text-xl font-extrabold text-emerald-700">
                      {retentionSummary?.converted ?? 0}
                    </p>
                  </div>
                </div>
              </section>

              {/* Fraud, Declined Payments & Chargebacks */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7]">
                  <h2 className="font-display text-sm font-bold text-[#1d2327]">
                    Fraud Holds, Declined Payments &amp; Chargebacks
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Logs velocity holds, Paystack declined payments, and chargeback disputes with order ID, email, card last 4 digits, and timestamp.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Type</th>
                        <th className="px-3 py-2 font-semibold">Order / Ref</th>
                        <th className="px-3 py-2 font-semibold">Email</th>
                        <th className="px-3 py-2 font-semibold">Card Last 4</th>
                        <th className="px-3 py-2 font-semibold">Reason</th>
                        <th className="px-3 py-2 font-semibold">Timestamp</th>
                        <th className="px-3 py-2 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {fraudLogs.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-3 py-5 text-center text-slate-500">
                            No declined payments, fraud holds, or chargebacks recorded.
                          </td>
                        </tr>
                      ) : (
                        fraudLogs.slice(0, 20).map((f) => (
                          <tr key={f.id}>
                            <td className="px-3 py-2 font-semibold uppercase text-[10px]">{f.type}</td>
                            <td className="px-3 py-2 font-mono text-[11px]">{f.orderId}</td>
                            <td className="px-3 py-2">{f.email}</td>
                            <td className="px-3 py-2 font-mono">{f.cardLast4 ? `•••• ${f.cardLast4}` : '—'}</td>
                            <td className="px-3 py-2 text-slate-600 max-w-xs truncate">{f.reason}</td>
                            <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{f.timestamp.slice(0, 19).replace('T', ' ')}</td>
                            <td className="px-3 py-2 text-right">
                              {f.status !== 'resolved' ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await fetch(`/api/admin/fraud-logs/${f.id}/resolve`, { method: 'POST' });
                                    setFraudLogs((prev) =>
                                      prev.map((x) => (x.id === f.id ? { ...x, status: 'resolved' } : x))
                                    );
                                  }}
                                  className="px-2 py-1 text-[11px] font-semibold text-white bg-[#2271b1] rounded cursor-pointer"
                                >
                                  Resolve
                                </button>
                              ) : (
                                <span className="text-[11px] text-emerald-700 font-semibold">Resolved</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Payment Reconciliation Automation */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Paystack Settlement Reconciliation Report
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Cross-checks Paystack settlement records against completed admin orders and flags mismatches.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/admin/reconciliation/run', { method: 'POST' });
                      const d = (await resp.json()) as { report?: typeof reconciliationReport };
                      if (d.report) {
                        setReconciliationReport(d.report);
                        showToast(`Reconciliation complete: ${d.report.mismatchCount} mismatch(es) found.`);
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Reconciliation Now
                  </button>
                </div>
                <div className="p-4 space-y-3 text-xs">
                  {reconciliationReport ? (
                    <>
                      <div className="grid grid-cols-3 gap-3 tabular-nums">
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Paid Orders Checked</p>
                          <p className="font-display text-lg font-extrabold">{reconciliationReport.paidOrdersChecked}</p>
                        </div>
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Settlements Checked</p>
                          <p className="font-display text-lg font-extrabold">{reconciliationReport.settlementsChecked}</p>
                        </div>
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Mismatches Flagged</p>
                          <p
                            className={`font-display text-lg font-extrabold ${
                              reconciliationReport.mismatchCount > 0 ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {reconciliationReport.mismatchCount}
                          </p>
                        </div>
                      </div>
                      {reconciliationReport.mismatches.length > 0 && (
                        <ul className="space-y-1 text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded p-3">
                          {reconciliationReport.mismatches.slice(0, 10).map((m, i) => (
                            <li key={`${m.reference}-${i}`}>
                              <strong>{m.kind}</strong> · Ref: <span className="font-mono">{m.reference}</span>
                              {m.orderId ? ` · Order: ${m.orderId}` : ''} · {formatNaira(m.amountNgn)}
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  ) : (
                    <p className="text-slate-500">Click "Run Reconciliation Now" to generate today&apos;s report.</p>
                  )}
                </div>
              </section>

              {/* Uptime Monitoring & Alerting */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Uptime Monitoring (Homepage, Checkout &amp; Webhook)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Monitor <code className="font-mono">/api/uptime/health</code> in UptimeRobot/Better Uptime; alerts email &amp; webhook immediately on failure.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/uptime/check', { method: 'POST' });
                      const d = (await resp.json()) as { record?: typeof uptimeStatus };
                      if (d.record) {
                        setUptimeStatus(d.record);
                        showToast(d.record.allHealthy ? 'All endpoints healthy.' : 'Downtime detected — alert dispatched!');
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Uptime Probe
                  </button>
                </div>
                <div className="p-4 text-xs">
                  {uptimeStatus ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {uptimeStatus.results.map((r) => (
                        <div key={r.name} className="p-3 rounded-sm border border-slate-200 bg-slate-50 flex items-center justify-between">
                          <div>
                            <p className="font-bold text-slate-900">{r.name}</p>
                            <p className="text-[11px] text-slate-500">{r.latencyMs}ms · HTTP {r.status}</p>
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm ${
                              r.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {r.ok ? 'UP' : 'DOWN'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-500">Click "Run Uptime Probe" to test Homepage, Checkout, and Webhook health.</p>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* 9. AFFILIATE PROGRAM MANAGEMENT */}
          {activeTab === 'affiliates' && (
            <AffiliateManagementPanel />
          )}

          {/* 10. SHOWCASE SITES MANAGEMENT */}
          {activeTab === 'showcase' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#1d2327]">
                    Showcase Directory Manager
                  </h1>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Manage minimal Showcase cards displaying website screenshot, website name, live URL, and Visit button.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/showcase')}
                  className="px-3.5 py-2 text-xs font-bold text-[#1d2327] bg-white border border-[#8c8f94] hover:bg-slate-50 rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Showcase Page</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleSaveShowcaseSite}
                  className="lg:col-span-5 bg-white border border-[#c3c4c7] rounded-sm p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      {showId ? 'Edit Showcase Website' : 'Add Showcase Website'}
                    </h2>
                    {showId && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowId(null);
                          setShowName('');
                          setShowUrl('');
                          setShowImage(MEDIA_LIBRARY_ASSETS[0]?.url || '');
                          setShowOrder('1');
                        }}
                        className="text-[11px] font-semibold text-[#2271b1] hover:underline cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Website Name *
                    </label>
                    <input
                      type="text"
                      value={showName}
                      onChange={(e) => setShowName(e.target.value)}
                      placeholder="e.g., Tintol Cloud Studio"
                      className="w-full h-9 px-3 text-xs border border-[#8c8f94] rounded-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Website URL *
                    </label>
                    <input
                      type="url"
                      value={showUrl}
                      onChange={(e) => setShowUrl(e.target.value)}
                      placeholder="https://example.com"
                      className="w-full h-9 px-3 text-xs font-mono border border-[#8c8f94] rounded-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Website Preview Image (URL, Preset, or Upload)
                    </label>
                    <div className="flex items-center gap-2 mb-2">
                      <select
                        aria-label="Choose curated showcase preview image"
                        value={MEDIA_LIBRARY_ASSETS.some((m) => m.url === showImage) ? showImage : ''}
                        onChange={(e) => {
                          if (e.target.value) setShowImage(e.target.value);
                        }}
                        className="flex-1 h-8 px-2 text-xs border border-[#8c8f94] rounded-sm bg-white"
                      >
                        <option value="">Select preset screenshot...</option>
                        {MEDIA_LIBRARY_ASSETS.map((asset) => (
                          <option key={asset.id} value={asset.url}>
                            {asset.label}
                          </option>
                        ))}
                      </select>
                      <label className="h-8 px-3 text-[11px] font-bold text-[#1d2327] bg-slate-100 border border-[#8c8f94] rounded-sm inline-flex items-center gap-1 cursor-pointer hover:bg-slate-200">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleShowcaseFileUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={showImage}
                      onChange={(e) => setShowImage(e.target.value)}
                      placeholder="https://... or /assets/..."
                      className="w-full h-9 px-3 text-xs border border-[#8c8f94] rounded-sm"
                    />
                    {showImage && (
                      <div className="mt-2 aspect-video w-full overflow-hidden rounded-sm border border-slate-200 bg-slate-100">
                        <img
                          src={showImage}
                          alt="Showcase preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Display Order
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={showOrder}
                      onChange={(e) => setShowOrder(e.target.value)}
                      className="w-24 h-8 px-2 text-xs border border-[#8c8f94] rounded-sm tabular-nums"
                    />
                  </div>

                  {showError && (
                    <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 p-2 rounded-sm">
                      {showError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2.5 text-xs font-bold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    {showId ? 'Update Showcase Site' : 'Publish Showcase Site'}
                  </button>
                </form>

                <section className="lg:col-span-7 bg-white border border-[#c3c4c7] rounded-sm overflow-x-auto">
                  <div className="px-4 py-3 border-b border-[#c3c4c7] font-display text-sm font-bold text-[#1d2327]">
                    Showcase Directory ({showcaseSites.length})
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                      <tr>
                        <th className="px-4 py-2.5">Preview</th>
                        <th className="px-4 py-2.5">Website & URL</th>
                        <th className="px-4 py-2.5">Order</th>
                        <th className="px-4 py-2.5">Visibility</th>
                        <th className="px-4 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {showcaseSites.map((site) => (
                        <tr key={site.id}>
                          <td className="px-4 py-2.5">
                            <img
                              src={site.image}
                              alt={site.name}
                              className="w-16 h-10 object-cover rounded-sm border border-slate-200 bg-slate-100"
                            />
                          </td>
                          <td className="px-4 py-2.5">
                            <p className="font-semibold text-slate-900">{site.name}</p>
                            <p className="text-[11px] font-mono text-slate-500 truncate max-w-[200px]">
                              {site.url}
                            </p>
                          </td>
                          <td className="px-4 py-2.5 tabular-nums">{site.order}</td>
                          <td className="px-4 py-2.5">
                            <button
                              type="button"
                              onClick={() => toggleShowcaseSite(site.id)}
                              className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm cursor-pointer ${
                                site.active
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {site.active ? 'Visible' : 'Hidden'}
                            </button>
                          </td>
                          <td className="px-4 py-2.5 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => {
                                setShowId(site.id);
                                setShowName(site.name);
                                setShowUrl(site.url);
                                setShowImage(site.image);
                                setShowOrder(String(site.order));
                              }}
                              className="text-[#2271b1] hover:underline font-semibold cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteShowcaseSite(site.id)}
                              className="text-rose-700 hover:underline font-semibold cursor-pointer"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>

              {/* Conversion Funnel & Drop-off Report */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Conversion Funnel &amp; Drop-Off Report
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Privacy-respecting telemetry: Homepage → Catalog/Path → Product → Cart → Checkout → Payment Success
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-600 tabular-nums">
                    {funnelReport ? `${funnelReport.totalEvents} recorded events` : 'Loading telemetry...'}
                  </span>
                </div>
                <div className="p-4 space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {(
                      funnelReport?.stages ?? [
                        { id: 'homepage', label: 'Homepage', count: 0 },
                        { id: 'discovery', label: 'Catalog / Learning Path', count: 0 },
                        { id: 'product', label: 'Product Page', count: 0 },
                        { id: 'cart', label: 'Add to Cart', count: 0 },
                        { id: 'checkout', label: 'Checkout Started', count: 0 },
                        { id: 'payment', label: 'Payment Success', count: 0 },
                      ]
                    ).map((stage, idx, arr) => {
                      const prevCount = idx > 0 ? arr[idx - 1].count : stage.count;
                      const convPct =
                        idx === 0 || prevCount === 0
                          ? null
                          : Math.min(100, Math.round((stage.count / prevCount) * 100));
                      return (
                        <div
                          key={stage.id}
                          className="p-3 rounded-sm border border-slate-200 bg-slate-50 space-y-1"
                        >
                          <p className="text-[11px] font-semibold text-slate-500 truncate">
                            {idx + 1}. {stage.label}
                          </p>
                          <p className="font-display text-xl font-extrabold text-[#1d2327] tabular-nums">
                            {stage.count}
                          </p>
                          {convPct !== null && (
                            <p className="text-[10px] font-semibold text-slate-600 tabular-nums">
                              {convPct}% from prev step
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-500">Hero CTA Clicks:</span>{' '}
                      <strong className="tabular-nums">{funnelReport?.counts.hero_cta_click ?? 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Path Clicks:</span>{' '}
                      <strong className="tabular-nums">{funnelReport?.counts.learning_path_click ?? 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Add to Cart:</span>{' '}
                      <strong className="tabular-nums">{funnelReport?.counts.add_to_cart ?? 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Payment Failed:</span>{' '}
                      <strong className="text-rose-700 tabular-nums">{funnelReport?.counts.payment_failed ?? 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Signup Started:</span>{' '}
                      <strong className="tabular-nums">{funnelReport?.counts.signup_started ?? 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Signup Completed:</span>{' '}
                      <strong className="text-emerald-700 tabular-nums">{funnelReport?.counts.signup_completed ?? 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Order Bump Accept:</span>{' '}
                      <strong className="text-[#0a192f] tabular-nums">
                        {funnelReport?.counts.order_bump_accepted ?? 0}/{funnelReport?.counts.order_bump_shown ?? 0}{' '}
                        ({funnelReport?.counts.order_bump_shown
                          ? Math.round(((funnelReport.counts.order_bump_accepted ?? 0) / funnelReport.counts.order_bump_shown) * 100)
                          : 0}%)
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Post-Purchase Upsell:</span>{' '}
                      <strong className="text-[#0a192f] tabular-nums">
                        {funnelReport?.counts.post_purchase_upsell_accepted ?? 0}/{funnelReport?.counts.post_purchase_upsell_shown ?? 0}{' '}
                        ({funnelReport?.counts.post_purchase_upsell_shown
                          ? Math.round(((funnelReport.counts.post_purchase_upsell_accepted ?? 0) / funnelReport.counts.post_purchase_upsell_shown) * 100)
                          : 0}%)
                      </strong>
                    </div>
                  </div>
                </div>
              </section>

              {/* A/B Experiment Results */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      A/B Experiment Results (Sample Size Guard: 200 / variant)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Tracks signup and checkout-started conversion per variant without switching on early numbers.
                    </p>
                  </div>
                </div>
                <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {(abReport.length > 0
                    ? abReport
                    : [
                        {
                          id: 'hero_headline',
                          name: 'Homepage Hero Headline',
                          sampleSizeTargetPerVariant: 200,
                          sampleSizeReached: false,
                          status: 'collecting_data',
                          variants: {
                            A: { variant: 'A' as const, exposures: 0, signups: 0, checkoutsStarted: 0, signupRatePct: 0, checkoutRatePct: 0 },
                            B: { variant: 'B' as const, exposures: 0, signups: 0, checkoutsStarted: 0, signupRatePct: 0, checkoutRatePct: 0 },
                          },
                        },
                        {
                          id: 'membership_layout',
                          name: 'Membership Pricing Layout',
                          sampleSizeTargetPerVariant: 200,
                          sampleSizeReached: false,
                          status: 'collecting_data',
                          variants: {
                            A: { variant: 'A' as const, exposures: 0, signups: 0, checkoutsStarted: 0, signupRatePct: 0, checkoutRatePct: 0 },
                            B: { variant: 'B' as const, exposures: 0, signups: 0, checkoutsStarted: 0, signupRatePct: 0, checkoutRatePct: 0 },
                          },
                        },
                      ]
                  ).map((exp) => (
                    <div key={exp.id} className="border border-slate-200 rounded-sm p-4 space-y-3 bg-slate-50">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-xs font-bold text-slate-900">{exp.name}</h3>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            exp.sampleSizeReached
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {exp.sampleSizeReached ? 'Sample Reached' : 'Collecting Data'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        {(['A', 'B'] as const).map((v) => {
                          const stat = exp.variants[v];
                          return (
                            <div key={v} className="bg-white border border-slate-200 rounded p-2.5 space-y-1 tabular-nums">
                              <p className="font-bold text-slate-900">Variant {v}</p>
                              <p className="text-[11px] text-slate-600">
                                Exposures: <strong>{stat.exposures}</strong> / {exp.sampleSizeTargetPerVariant}
                              </p>
                              <p className="text-[11px] text-slate-600">
                                Signups: <strong>{stat.signups}</strong> ({stat.signupRatePct}%)
                              </p>
                              <p className="text-[11px] text-slate-600">
                                Checkout Started: <strong>{stat.checkoutsStarted}</strong> ({stat.checkoutRatePct}%)
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Abandoned Cart Recovery Sequence Report */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Abandoned-Cart Recovery (1h → 24h → 72h Incentive)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Automated email/WhatsApp follow-ups stop immediately upon payment conversion.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/abandoned-carts/process', { method: 'POST' });
                      const data = (await resp.json()) as { dispatched?: number };
                      showToast(`Recovery check complete: ${data.dispatched ?? 0} reminder(s) sent.`);
                      const refresh = await fetch('/api/admin/abandoned-carts');
                      const rJson = (await refresh.json()) as { summary?: typeof abandonedSummary };
                      if (rJson.summary) setAbandonedSummary(rJson.summary);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Recovery Check Now
                  </button>
                </div>
                <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs tabular-nums">
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Active Carts</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {abandonedSummary?.activeCarts ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Reminders Sent</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {abandonedSummary?.totalSent ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Opened</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {abandonedSummary?.opened ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Clicked</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {abandonedSummary?.clicked ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Converted</p>
                    <p className="font-display text-xl font-extrabold text-emerald-700">
                      {abandonedSummary?.converted ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Recovered Carts</p>
                    <p className="font-display text-xl font-extrabold text-emerald-700">
                      {abandonedSummary?.convertedCarts ?? 0}
                    </p>
                  </div>
                </div>
              </section>

              {/* Post-Purchase Retention & Cross-Sell Automation */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Post-Purchase Retention &amp; Cross-Sell (Welcome · 7d Path · 14d Re-engage · 30/60/90d Win-Back)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Stops automatically when the learner logs in, resumes progress, or completes the course.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/retention/process', { method: 'POST' });
                      const data = (await resp.json()) as { sentCount?: number };
                      showToast(`Retention check complete: ${data.sentCount ?? 0} message(s) sent.`);
                      const refresh = await fetch('/api/admin/retention');
                      const rJson = (await refresh.json()) as { summary?: typeof retentionSummary };
                      if (rJson.summary) setRetentionSummary(rJson.summary);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Retention Check Now
                  </button>
                </div>
                <div className="p-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs tabular-nums">
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Active Enrollments</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {retentionSummary?.activeEnrollments ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Messages Sent</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {retentionSummary?.totalSent ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Opened</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {retentionSummary?.opened ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Clicked</p>
                    <p className="font-display text-xl font-extrabold text-[#1d2327]">
                      {retentionSummary?.clicked ?? 0}
                    </p>
                  </div>
                  <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                    <p className="text-[11px] text-slate-500">Converted</p>
                    <p className="font-display text-xl font-extrabold text-emerald-700">
                      {retentionSummary?.converted ?? 0}
                    </p>
                  </div>
                </div>
              </section>

              {/* Fraud, Declined Payments & Chargebacks */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7]">
                  <h2 className="font-display text-sm font-bold text-[#1d2327]">
                    Fraud Holds, Declined Payments &amp; Chargebacks
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Logs velocity holds, Paystack declined payments, and chargeback disputes with order ID, email, card last 4 digits, and timestamp.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Type</th>
                        <th className="px-3 py-2 font-semibold">Order / Ref</th>
                        <th className="px-3 py-2 font-semibold">Email</th>
                        <th className="px-3 py-2 font-semibold">Card Last 4</th>
                        <th className="px-3 py-2 font-semibold">Reason</th>
                        <th className="px-3 py-2 font-semibold">Timestamp</th>
                        <th className="px-3 py-2 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {fraudLogs.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-3 py-5 text-center text-slate-500">
                            No declined payments, fraud holds, or chargebacks recorded.
                          </td>
                        </tr>
                      ) : (
                        fraudLogs.slice(0, 20).map((f) => (
                          <tr key={f.id}>
                            <td className="px-3 py-2 font-semibold uppercase text-[10px]">{f.type}</td>
                            <td className="px-3 py-2 font-mono text-[11px]">{f.orderId}</td>
                            <td className="px-3 py-2">{f.email}</td>
                            <td className="px-3 py-2 font-mono">{f.cardLast4 ? `•••• ${f.cardLast4}` : '—'}</td>
                            <td className="px-3 py-2 text-slate-600 max-w-xs truncate">{f.reason}</td>
                            <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{f.timestamp.slice(0, 19).replace('T', ' ')}</td>
                            <td className="px-3 py-2 text-right">
                              {f.status !== 'resolved' ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await fetch(`/api/admin/fraud-logs/${f.id}/resolve`, { method: 'POST' });
                                    setFraudLogs((prev) =>
                                      prev.map((x) => (x.id === f.id ? { ...x, status: 'resolved' } : x))
                                    );
                                  }}
                                  className="px-2 py-1 text-[11px] font-semibold text-white bg-[#2271b1] rounded cursor-pointer"
                                >
                                  Resolve
                                </button>
                              ) : (
                                <span className="text-[11px] text-emerald-700 font-semibold">Resolved</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Payment Reconciliation Automation */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Paystack Settlement Reconciliation Report
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Cross-checks Paystack settlement records against completed admin orders and flags mismatches.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/admin/reconciliation/run', { method: 'POST' });
                      const d = (await resp.json()) as { report?: typeof reconciliationReport };
                      if (d.report) {
                        setReconciliationReport(d.report);
                        showToast(`Reconciliation complete: ${d.report.mismatchCount} mismatch(es) found.`);
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Reconciliation Now
                  </button>
                </div>
                <div className="p-4 space-y-3 text-xs">
                  {reconciliationReport ? (
                    <>
                      <div className="grid grid-cols-3 gap-3 tabular-nums">
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Paid Orders Checked</p>
                          <p className="font-display text-lg font-extrabold">{reconciliationReport.paidOrdersChecked}</p>
                        </div>
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Settlements Checked</p>
                          <p className="font-display text-lg font-extrabold">{reconciliationReport.settlementsChecked}</p>
                        </div>
                        <div className="p-3 rounded-sm border border-slate-200 bg-slate-50">
                          <p className="text-[11px] text-slate-500">Mismatches Flagged</p>
                          <p
                            className={`font-display text-lg font-extrabold ${
                              reconciliationReport.mismatchCount > 0 ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {reconciliationReport.mismatchCount}
                          </p>
                        </div>
                      </div>
                      {reconciliationReport.mismatches.length > 0 && (
                        <ul className="space-y-1 text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded p-3">
                          {reconciliationReport.mismatches.slice(0, 10).map((m, i) => (
                            <li key={`${m.reference}-${i}`}>
                              <strong>{m.kind}</strong> · Ref: <span className="font-mono">{m.reference}</span>
                              {m.orderId ? ` · Order: ${m.orderId}` : ''} · {formatNaira(m.amountNgn)}
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  ) : (
                    <p className="text-slate-500">Click "Run Reconciliation Now" to generate today&apos;s report.</p>
                  )}
                </div>
              </section>

              {/* Uptime Monitoring & Alerting */}
              <section className="bg-white border border-[#c3c4c7] rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-[#c3c4c7] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#1d2327]">
                      Uptime Monitoring (Homepage, Checkout &amp; Webhook)
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Monitor <code className="font-mono">/api/uptime/health</code> in UptimeRobot/Better Uptime; alerts email &amp; webhook immediately on failure.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/uptime/check', { method: 'POST' });
                      const d = (await resp.json()) as { record?: typeof uptimeStatus };
                      if (d.record) {
                        setUptimeStatus(d.record);
                        showToast(d.record.allHealthy ? 'All endpoints healthy.' : 'Downtime detected — alert dispatched!');
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-sm cursor-pointer"
                  >
                    Run Uptime Probe
                  </button>
                </div>
                <div className="p-4 text-xs">
                  {uptimeStatus ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {uptimeStatus.results.map((r) => (
                        <div key={r.name} className="p-3 rounded-sm border border-slate-200 bg-slate-50 flex items-center justify-between">
                          <div>
                            <p className="font-bold text-slate-900">{r.name}</p>
                            <p className="text-[11px] text-slate-500">{r.latencyMs}ms · HTTP {r.status}</p>
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm ${
                              r.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {r.ok ? 'UP' : 'DOWN'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-500">Click "Run Uptime Probe" to test Homepage, Checkout, and Webhook health.</p>
                  )}
                </div>
              </section>
            </div>
          )}
          {/* 11. EVENTS & ATTENDEE ROSTER */}
          {activeTab === 'events' && <EventsManagerPanel />}
          {activeTab === 'group-memberships' && <GroupMembershipPanel />}
          {activeTab === 'tutorials' && <TutorialsManagerPanel />}
          {activeTab === 'backups' && <BackupsPanel />}

          {/* 11B. FACILITATOR APPOINTMENTS & BOOKINGS */}
          {activeTab === 'appointments' && (
            <div className="space-y-4">
              <AppointmentsTable
                title="Facilitator Appointments & Booking Management"
                subtitle="Official engagement roster for S. B. OMOTOSO (FCIA, MILR, MSc, MNIM). Review booking inquiries, enforce date availability, toggle Accept or Decline, and dispatch WhatsApp notifications."
                showAdminControls={true}
              />
            </div>
          )}

          {/* 12. EMAIL BROADCAST STUDIO */}
          {activeTab === 'email' && <EmailBroadcastPanel />}

          {/* 13. SOCIAL DISTRIBUTION QUEUE */}
          {activeTab === 'social' && <SocialQueuePanel />}
        </main>
      </div>

      {editingProduct !== undefined && (
        <ProductEditorModal
          initialProduct={editingProduct}
          instructorId={currentUser.id}
          instructorName={currentUser.name}
          onSave={(saved) => {
            upsertProduct(saved);
            setEditingProduct(undefined);
          }}
          onClose={() => setEditingProduct(undefined)}
        />
      )}

      {isYouTubeRepurposerOpen && (
        <YouTubeRepurposerModal
          isOpen={isYouTubeRepurposerOpen}
          onClose={() => setIsYouTubeRepurposerOpen(false)}
        />
      )}

      {editingBlog !== undefined && (
        <BlogEditorModal
          initialPost={editingBlog}
          authorId={currentUser.id}
          authorName={currentUser.name}
          authorRole={currentUser.title ?? 'Managing Editor'}
          products={products}
          onSave={(saved) => {
            upsertBlogPost(saved);
            setEditingBlog(undefined);
          }}
          onClose={() => setEditingBlog(undefined)}
        />
      )}
    </div>
  );
}
