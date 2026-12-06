import { useState } from 'react';
import { BookOpen, CheckCircle2, Crown, Download, ExternalLink, Headphones, Image, Plus, Sparkles, Trash2, Video, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  INSTRUCTOR_AVATAR,
  TEMPLATES_TOOLKIT_COVER,
} from '../../data/seedData';
import type {
  CourseLecture,
  CourseModule,
  DifficultyLevel,
  DigitalProductVariant,
  DigitalResourceSubType,
  EbookChapter,
  MembershipTierId,
  Product,
  ProductPriority,
  ProductStatus,
  ProductType,
} from '../../types/marketplace';
import { ALL_PRODUCT_TOPICS, DIGITAL_SUBMENU_ITEMS } from '../../utils/catalogAndBlogs';
import {
  calculateDepthBasedSuggestedPrice,
  migrateLegacyTier,
  validateCourseCurriculum,
} from '../../utils/commerce';
import { formatNaira } from '../../utils/currency';
import { getProviderLabel, resolveDownloadUrl, resolveMediaUrl } from '../../utils/mediaResolver';
import { generateProductCoverDataUri } from '../../utils/coverGenerator';

interface ProductEditorModalProps {
  initialProduct: Product | null;
  instructorName: string;
  instructorId: string;
  onSave: (product: Product) => void;
  onClose: () => void;
}

const DEFAULT_THUMBNAILS: Record<ProductType, string> = {
  course: '/src/assets/images/course_fullstack_architecture_1794890415282.jpg',
  ebook: '/src/assets/images/ebook_typescript_handbook_1794890416886.jpg',
  software: '/src/assets/images/software_ui_kit_1794890416149.jpg',
};

export function ProductEditorModal({
  initialProduct,
  instructorName,
  instructorId,
  onSave,
  onClose,
}: ProductEditorModalProps) {
  const { products: allCatalogProducts } = useStore();
  const [title, setTitle] = useState(initialProduct?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialProduct?.subtitle ?? '');
  const [description, setDescription] = useState(initialProduct?.description ?? '');
  const [type, setType] = useState<ProductType>(initialProduct?.type ?? 'course');
  const [digitalSubType, setDigitalSubType] = useState<DigitalResourceSubType>(
    initialProduct?.digitalSubType ?? 'ebook'
  );
  const [category, setCategory] = useState(initialProduct?.category ?? 'AI');
  const [price, setPrice] = useState(String(initialProduct?.price ?? 45000));
  const [originalPrice, setOriginalPrice] = useState(
    String(initialProduct?.originalPrice ?? 90000)
  );
  const [level, setLevel] = useState<DifficultyLevel>(initialProduct?.level ?? 'Intermediate');
  const [status, setStatus] = useState<ProductStatus>(initialProduct?.status ?? 'published');
  const [featured, setFeatured] = useState(initialProduct?.featured ?? false);
  const [isPremium, setIsPremium] = useState(initialProduct?.isPremium ?? false);
  const [priorityValue, setPriorityValue] = useState<ProductPriority>(initialProduct?.priority ?? 'normal');
  const [copyProtectionEnabled, setCopyProtectionEnabled] = useState(
    initialProduct?.copyProtectionEnabled ?? false
  );
  const [includedInMembershipTier, setIncludedInMembershipTier] = useState<MembershipTierId | ''>(
    initialProduct?.includedInMembershipTier
      ? migrateLegacyTier(initialProduct.includedInMembershipTier)
      : ''
  );
  const [isBundle, setIsBundle] = useState<boolean>(
    Boolean(initialProduct?.bundleItems && initialProduct.bundleItems.length >= 2)
  );
  const [bundleItems, setBundleItems] = useState<string[]>(initialProduct?.bundleItems ?? []);
  const [orderBumpProductId, setOrderBumpProductId] = useState(
    initialProduct?.orderBumpProductId ?? ''
  );
  const [orderBumpPriceNgn, setOrderBumpPriceNgn] = useState(
    initialProduct?.orderBumpPriceNgn !== undefined ? String(initialProduct.orderBumpPriceNgn) : ''
  );
  const [orderBumpHeadline, setOrderBumpHeadline] = useState(
    initialProduct?.orderBumpHeadline ?? ''
  );
  const [postPurchaseUpsellProductId, setPostPurchaseUpsellProductId] = useState(
    initialProduct?.postPurchaseUpsellProductId ?? ''
  );
  const [postPurchaseUpsellPriceNgn, setPostPurchaseUpsellPriceNgn] = useState(
    initialProduct?.postPurchaseUpsellPriceNgn !== undefined
      ? String(initialProduct.postPurchaseUpsellPriceNgn)
      : ''
  );
  const [postPurchaseUpsellHeadline, setPostPurchaseUpsellHeadline] = useState(
    initialProduct?.postPurchaseUpsellHeadline ?? ''
  );
  const [variants, setVariants] = useState<DigitalProductVariant[]>(
    initialProduct?.variants ?? []
  );
  const [outcomesText, setOutcomesText] = useState(
    initialProduct?.learningOutcomes.join('\n') ??
      'Master production-grade architecture patterns\nApply clean domain boundaries'
  );
  const [resourceFormat, setResourceFormat] = useState(
    initialProduct?.digitalResourceMeta?.deliverableFormat ?? 'Notion + Markdown + JSON Pack'
  );
  const [resourceCompat, setResourceCompat] = useState(
    initialProduct?.digitalResourceMeta?.compatibility ?? 'Notion, Cursor, Claude, GitHub, VS Code'
  );
  const [resourceAssetsText, setResourceAssetsText] = useState(
    initialProduct?.digitalResourceMeta?.includedAssets.join('\n') ??
      'Structured template files\nStep-by-step quickstart README'
  );
  const [downloadUrl, setDownloadUrl] = useState(
    initialProduct?.downloadUrl ??
      initialProduct?.digitalResourceMeta?.downloadUrl ??
      initialProduct?.ebookData?.downloadUrl ??
      initialProduct?.softwareData?.downloadUrl ??
      ''
  );

  // Course modules
  const [modules, setModules] = useState<CourseModule[]>(
    initialProduct?.courseData?.modules ?? [
      {
        id: `mod-${Date.now()}`,
        title: 'Module 1: Core Foundations',
        lectures: [
          {
            id: `lec-${Date.now()}`,
            title: '1.1 Architecture Walkthrough',
            durationMinutes: 15,
            isPreview: true,
            summary: 'Overview of project structure and primary design constraints.',
            keyTakeaways: ['Module boundaries', 'Clean contracts'],
          },
        ],
      },
    ]
  );

  // eBook chapters
  const [ebookPages, setEbookPages] = useState(
    String(initialProduct?.ebookData?.pages ?? 240)
  );
  const [chapters, setChapters] = useState<EbookChapter[]>(
    initialProduct?.ebookData?.chapters ?? [
      {
        id: `ch-${Date.now()}`,
        number: 1,
        title: 'Foundational Principles',
        pages: 42,
        previewExcerpt:
          'Every durable codebase begins with explicit boundaries between domain rules and external I/O adapters.',
      },
    ]
  );

  // Software metadata
  const [swVersion, setSwVersion] = useState(initialProduct?.softwareData?.version ?? '1.0.0');
  const [swPlatforms, setSwPlatforms] = useState(
    initialProduct?.softwareData?.platforms.join(', ') ?? 'macOS, Windows, Linux'
  );

  const [error, setError] = useState<string | null>(null);

  const handleAddModule = () => {
    setModules((prev) => [
      ...prev,
      {
        id: `mod-${Date.now()}`,
        title: `Module ${prev.length + 1}: New Section`,
        lectures: [
          {
            id: `lec-${Date.now()}`,
            title: `${prev.length + 1}.1 New Lecture`,
            durationMinutes: 12,
            isPreview: false,
            summary: 'Structured lecture module.',
            keyTakeaways: ['Core takeaway'],
          },
        ],
      },
    ]);
  };

  const handleAddLecture = (moduleIdx: number) => {
    setModules((prev) =>
      prev.map((m, i) =>
        i === moduleIdx
          ? {
              ...m,
              lectures: [
                ...m.lectures,
                {
                  id: `lec-${Date.now()}-${m.lectures.length}`,
                  title: `${moduleIdx + 1}.${m.lectures.length + 1} Lesson Title`,
                  durationMinutes: 15,
                  isPreview: false,
                  summary: 'Detailed walkthrough lesson.',
                  keyTakeaways: ['Practical takeaway'],
                },
              ],
            }
          : m
      )
    );
  };

  const handleDeleteLecture = (moduleIdx: number, lectureIdx: number) => {
    setModules((prev) =>
      prev.map((m, i) =>
        i === moduleIdx
          ? {
              ...m,
              lectures: m.lectures.filter((_, j) => j !== lectureIdx),
            }
          : m
      )
    );
  };

  const handleUpdateLecture = (
    moduleIdx: number,
    lectureIdx: number,
    patch: Partial<CourseLecture>
  ) => {
    setModules((prev) =>
      prev.map((m, i) =>
        i === moduleIdx
          ? {
              ...m,
              lectures: m.lectures.map((l, j) => (j === lectureIdx ? { ...l, ...patch } : l)),
            }
          : m
      )
    );
  };

  const handleToggleModuleQuiz = (moduleIdx: number) => {
    setModules((prev) =>
      prev.map((m, i) => {
        if (i !== moduleIdx) return m;
        if (m.quiz) {
          return { ...m, quiz: undefined };
        }
        return {
          ...m,
          quiz: {
            id: `quiz-${Date.now()}-${moduleIdx}`,
            title: `${m.title} Checkpoint`,
            passingScore: 80,
            questions: [
              {
                id: `q-${Date.now()}-1`,
                prompt: 'What is the primary architectural takeaway from this section?',
                options: [
                  'Skip automated checks before deployment',
                  'Enforce clear module boundaries and validation contracts',
                  'Couple UI markup directly to database queries',
                  'Ignore customer edge cases',
                ],
                correctIndex: 1,
                explanation: 'Clear domain boundaries and validation contracts keep systems maintainable.',
              },
              {
                id: `q-${Date.now()}-2`,
                prompt: 'Which practice ensures consistent results when applying this section?',
                options: [
                  'Documenting checklists and verifying outputs before advancing',
                  'Relying on guesswork without testing',
                  'Skipping error handling',
                  'Hardcoding secret keys in client code',
                ],
                correctIndex: 0,
                explanation: 'Checklist verification prevents regressions and reinforces mastery.',
              },
              {
                id: `q-${Date.now()}-3`,
                prompt: 'What passmark is required on each section quiz to earn the course certificate?',
                options: ['50%', '60%', '80%', '40%'],
                correctIndex: 2,
                explanation: 'All section quizzes require at least an 80% passmark for certification.',
              },
            ],
          },
        };
      })
    );
  };

  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: `var-${Date.now()}`,
        name: prev.length === 0 ? 'Personal Standard Edition' : `Team / Extended Edition ${prev.length + 1}`,
        sku: `CM-DIG-${Math.floor(100 + Math.random() * 900)}`,
        format: 'PDF + Source Archive',
        priceDelta: prev.length === 0 ? 0 : 25000,
        licenseType: prev.length === 0 ? 'Personal' : 'Team',
        downloadLimit: 3,
      },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError('Product title must be at least 3 characters.');
      return;
    }
    const parsedPrice = Number(price);
    const parsedOriginal = Number(originalPrice);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Enter a valid non-negative price.');
      return;
    }

    if (type === 'course') {
      const curriculumValidation = validateCourseCurriculum(modules);
      if (!curriculumValidation.valid) {
        setError(curriculumValidation.errors[0]);
        return;
      }
    }

    const slug =
      initialProduct?.slug ??
      `${title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')}-${Math.floor(100 + Math.random() * 900)}`;

    const totalMinutes = modules.reduce(
      (sum, m) => sum + m.lectures.reduce((ls, l) => ls + l.durationMinutes, 0),
      0
    );
    const totalHours = Math.round((totalMinutes / 60) * 10) / 10 || 4.5;

    const allLectures = modules.flatMap((m) => m.lectures);
    const totalLecturesCount = allLectures.length;
    const hasVideo = allLectures.some((l) => Boolean(l.videoUrl && l.videoUrl.trim().length > 0));
    const hasAudio = allLectures.some((l) => l.lectureType === 'audio' || Boolean(l.audioUrl && l.audioUrl.trim().length > 0));
    const hasInfographic = allLectures.some((l) => l.lectureType === 'infographic' || l.lectureType === 'image' || Boolean(l.infographicUrl || l.imageUrl));
    const hasTextOnly = allLectures.some((l) => l.lectureType === 'text' || l.lectureType === 'article' || (!l.videoUrl && !l.audioUrl && Boolean(l.textContent)));
    const isMultimedia =
      allLectures.some((l) => l.lectureType === 'multimedia') ||
      (hasVideo && (hasAudio || hasInfographic || hasTextOnly)) ||
      (hasAudio && (hasInfographic || hasTextOnly));

    const courseFormat: 'text' | 'video' | 'mixed' | 'audio' | 'infographic' | 'multimedia' =
      isMultimedia
        ? 'multimedia'
        : hasAudio && !hasVideo
        ? 'audio'
        : hasInfographic && !hasVideo
        ? 'infographic'
        : !hasVideo
        ? 'text'
        : hasTextOnly
        ? 'mixed'
        : 'video';

    const resolvedDigitalSub = type === 'ebook' ? digitalSubType : undefined;

    const formatLabel =
      type === 'course'
        ? courseFormat === 'multimedia'
          ? `${totalLecturesCount} Lessons · Multimedia (Video, Audio, Text & Infographics)`
          : courseFormat === 'audio'
          ? `${totalLecturesCount} Audio Lessons · Podcast`
          : courseFormat === 'infographic'
          ? `${totalLecturesCount} Lessons · Infographics & Visuals`
          : courseFormat === 'text'
          ? `${totalLecturesCount} Text Lessons · Reading`
          : courseFormat === 'mixed'
          ? `${totalLecturesCount} Lessons · Mixed (Video & Text)`
          : `${totalHours} Hours Video`
        : type === 'ebook'
        ? resolvedDigitalSub === 'template'
          ? `Template · ${resourceFormat}`
          : resolvedDigitalSub === 'toolkit'
          ? `Toolkit · ${resourceFormat}`
          : `${ebookPages || 200} Pages · PDF / EPUB`
        : `v${swVersion} ZIP + License`;

    const resolvedThumbnail =
      initialProduct?.thumbnail ||
      generateProductCoverDataUri({
        title: title.trim() || 'Digital Wealth Release',
        subtitle: subtitle.trim() || undefined,
        type,
        digitalSubType: resolvedDigitalSub,
        category,
        authorName: initialProduct?.instructorName ?? instructorName,
      });

    const totalHoursCalc =
      Math.round(
        (modules.reduce(
          (acc, m) => acc + m.lectures.reduce((s, l) => s + l.durationMinutes, 0),
          0
        ) /
          60) *
          10
      ) / 10;
    const depthRec = calculateDepthBasedSuggestedPrice({
      type,
      moduleCount: modules.length,
      totalHours: totalHoursCalc,
    });

    if (isBundle && bundleItems.length < 2) {
      setError('Select at least 2 courses/products to create a bundle.');
      return;
    }

    const builtProduct: Product = {
      id: initialProduct?.id ?? `prod-${Date.now()}`,
      slug,
      title: title.trim(),
      priority: priorityValue,
      subtitle: subtitle.trim() || 'Comprehensive digital release ready for immediate access.',
      description:
        description.trim() ||
        'Built for practitioners seeking clean production patterns and immediate hands-on execution.',
      type,
      digitalSubType: resolvedDigitalSub,
      category,
      instructorId: initialProduct?.instructorId ?? instructorId,
      instructorName: initialProduct?.instructorName ?? instructorName,
      instructorRole: initialProduct?.instructorRole ?? 'Senior Educator & Creator',
      instructorAvatar: initialProduct?.instructorAvatar ?? INSTRUCTOR_AVATAR,
      price: parsedPrice,
      originalPrice: Number.isNaN(parsedOriginal) ? parsedPrice : Math.max(parsedPrice, parsedOriginal),
      rating: initialProduct?.rating ?? 4.8,
      reviewCount: initialProduct?.reviewCount ?? 12,
      studentsCount: initialProduct?.studentsCount ?? 1,
      thumbnail: resolvedThumbnail,
      level,
      language: initialProduct?.language ?? 'English',
      updatedAt: new Date().toISOString().slice(0, 10),
      status,
      featured,
      isPremium,
      pricingModel: isBundle ? 'bundle' : 'one_time',
      contentDepthTier: depthRec.depthTier,
      ...(isBundle ? { bundleItems } : { bundleItems: undefined }),
      orderBumpProductId: orderBumpProductId || undefined,
      orderBumpPriceNgn:
        orderBumpProductId && orderBumpPriceNgn.trim()
          ? Math.max(0, Number(orderBumpPriceNgn) || 0)
          : undefined,
      orderBumpHeadline: orderBumpProductId && orderBumpHeadline.trim() ? orderBumpHeadline.trim() : undefined,
      postPurchaseUpsellProductId: postPurchaseUpsellProductId || undefined,
      postPurchaseUpsellPriceNgn:
        postPurchaseUpsellProductId && postPurchaseUpsellPriceNgn.trim()
          ? Math.max(0, Number(postPurchaseUpsellPriceNgn) || 0)
          : undefined,
      postPurchaseUpsellHeadline:
        postPurchaseUpsellProductId && postPurchaseUpsellHeadline.trim()
          ? postPurchaseUpsellHeadline.trim()
          : undefined,
      bestseller: initialProduct?.bestseller ?? false,
      copyProtectionEnabled,
      formatLabel,
      downloadUrl: downloadUrl.trim() || undefined,
      includedInMembershipTier: includedInMembershipTier || undefined,
      variants: type === 'ebook' && variants.length > 0 ? variants : undefined,
      bundleProductIds: initialProduct?.bundleProductIds,
      downloadLimit:
        type === 'ebook' && variants.length > 0
          ? variants[0].downloadLimit
          : initialProduct?.downloadLimit,
      galleryImages: initialProduct?.galleryImages,
      targetAudience: initialProduct?.targetAudience,
      learningOutcomes: outcomesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      requirements: initialProduct?.requirements ?? ['No special prerequisites required'],
      courseData:
        type === 'course'
          ? {
              totalHours,
              courseFormat,
              modules,
              announcements: initialProduct?.courseData?.announcements,
              promoHighlights: initialProduct?.courseData?.promoHighlights,
            }
          : undefined,
      ebookData:
        type === 'ebook' && resolvedDigitalSub === 'ebook'
          ? {
              pages: Number(ebookPages) || 200,
              formats: ['PDF', 'EPUB', 'MOBI'],
              isbn: initialProduct?.ebookData?.isbn ?? '978-1-958204-99-5',
              fileSize: initialProduct?.ebookData?.fileSize ?? '14.2 MB',
              downloadUrl: downloadUrl.trim() || undefined,
              chapters,
            }
          : undefined,
      digitalResourceMeta:
        type === 'ebook' && resolvedDigitalSub !== 'ebook'
          ? {
              deliverableFormat: resourceFormat.trim() || 'ZIP + Markdown',
              downloadUrl: downloadUrl.trim() || undefined,
              itemsCountLabel:
                initialProduct?.digitalResourceMeta?.itemsCountLabel ??
                `${resourceAssetsText.split('\n').filter((s) => s.trim()).length || 4} Included Assets`,
              compatibility: resourceCompat.trim() || 'Cross-platform',
              includedAssets: resourceAssetsText
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
            }
          : undefined,
      softwareData:
        type === 'software'
          ? {
              version: swVersion || '1.0.0',
              downloadUrl: downloadUrl.trim() || undefined,
              platforms: swPlatforms
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
              fileSize: initialProduct?.softwareData?.fileSize ?? '32.0 MB (.zip)',
              licenseTiers: initialProduct?.softwareData?.licenseTiers ?? [
                {
                  id: `tier-solo-${Date.now()}`,
                  name: 'Personal Solo License',
                  seats: 1,
                  priceMultiplier: 1,
                  description: '1 production domain · Lifetime point updates',
                },
                {
                  id: `tier-team-${Date.now()}`,
                  name: 'Team License',
                  seats: 5,
                  priceMultiplier: 1.8,
                  description: 'Up to 5 production domains · Priority support',
                },
              ],
              releases: initialProduct?.softwareData?.releases ?? [
                {
                  version: swVersion || '1.0.0',
                  date: new Date().toISOString().slice(0, 10),
                  highlights: ['Initial production release with license key activation'],
                },
              ],
            }
          : undefined,
    };

    onSave(builtProduct);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={initialProduct ? 'Edit product' : 'Create new product'}
    >
      <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {initialProduct ? `Edit: ${initialProduct.title}` : 'Add New Digital Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product editor"
            className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="prod-title" className="block text-xs font-bold text-slate-700 mb-1">
                Product Title
              </label>
              <input
                id="prod-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Modern React Performance Engineering"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="prod-subtitle" className="block text-xs font-bold text-slate-700 mb-1">
                Short Subtitle
              </label>
              <input
                id="prod-subtitle"
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Concise value proposition shown on cards and hero..."
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label htmlFor="prod-type" className="block text-xs font-bold text-slate-700 mb-1">
                Product Type
              </label>
              <select
                id="prod-type"
                value={type}
                onChange={(e) => setType(e.target.value as ProductType)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="course">Video Training Course</option>
                <option value="ebook">Digital Product (eBook, Template, Toolkit)</option>
                <option value="software">Software Package + License Keys</option>
              </select>
            </div>

            {type === 'ebook' && (
              <div>
                <label htmlFor="prod-digital-subtype" className="block text-xs font-bold text-slate-700 mb-1">
                  Digital Resource Subtype
                </label>
                <select
                  id="prod-digital-subtype"
                  value={digitalSubType}
                  onChange={(e) => setDigitalSubType(e.target.value as DigitalResourceSubType)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md bg-white"
                >
                  {DIGITAL_SUBMENU_ITEMS.map((item) => (
                    <option key={item.subType} value={item.subType}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="prod-category" className="block text-xs font-bold text-slate-700 mb-1">
                Topic / Category
              </label>
              <select
                id="prod-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md bg-white"
              >
                {Array.from(new Set([...ALL_PRODUCT_TOPICS, category])).map((topic) => (
                  <option key={topic} value={topic}>
                    {topic}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              {(() => {
                const totalHoursCalc =
                  Math.round(
                    (modules.reduce(
                      (acc, m) => acc + m.lectures.reduce((s, l) => s + l.durationMinutes, 0),
                      0
                    ) /
                      60) *
                      10
                  ) / 10;
                const rec = calculateDepthBasedSuggestedPrice({
                  type,
                  moduleCount: modules.length,
                  totalHours: totalHoursCalc,
                });
                return (
                  <>
                    <div>
                      <span className="font-bold text-slate-800">Content-Depth Price Advisor:</span>{' '}
                      <span className="text-slate-600">
                        {rec.tierLabel} · Suggested{' '}
                        <strong className="text-[#0a192f]">{formatNaira(rec.suggestedPrice)}</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPrice(String(rec.suggestedPrice));
                        setOriginalPrice(String(Math.round(rec.suggestedPrice * 1.4)));
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold bg-[#0a192f] text-[#f5c451] rounded cursor-pointer"
                    >
                      Use Suggested ({formatNaira(rec.suggestedPrice)})
                    </button>
                  </>
                );
              })()}
            </div>

            <div>
              <label htmlFor="prod-price" className="block text-xs font-bold text-slate-700 mb-1">
                Sale Price (₦)
              </label>
              <input
                id="prod-price"
                type="number"
                step="100"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full h-10 px-3 text-sm tabular-nums border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label htmlFor="prod-orig-price" className="block text-xs font-bold text-slate-700 mb-1">
                Original List Price (₦)
              </label>
              <input
                id="prod-orig-price"
                type="number"
                step="100"
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                className="w-full h-10 px-3 text-sm tabular-nums border border-slate-300 rounded-md"
              />
            </div>

            {/* Bundle Builder (2+ courses/products) */}
            <div className="sm:col-span-2 p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-2.5">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBundle}
                  onChange={(e) => setIsBundle(e.target.checked)}
                  className="accent-[#0a192f]"
                />
                <span>Configure as Multi-Course / Product Bundle (2+ items at a discounted price)</span>
              </label>
              {isBundle && (
                <div className="space-y-2 pt-1">
                  <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-white p-2 rounded border border-slate-200">
                    {allCatalogProducts
                      .filter((p) => p.id !== initialProduct?.id && p.status === 'published')
                      .map((p) => {
                        const checked = bundleItems.includes(p.id);
                        return (
                          <label
                            key={p.id}
                            className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer truncate"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setBundleItems((prev) =>
                                  checked ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                                )
                              }
                              className="accent-[#0a192f]"
                            />
                            <span className="truncate">
                              {p.title} ({formatNaira(p.price)})
                            </span>
                          </label>
                        );
                      })}
                  </div>
                  {(() => {
                    const combined = bundleItems.reduce((sum, id) => {
                      const prod = allCatalogProducts.find((p) => p.id === id);
                      return sum + (prod?.price ?? 0);
                    }, 0);
                    const currentNum = Number(price) || 0;
                    const savings = Math.max(0, combined - currentNum);
                    return (
                      <p className="text-[11px] text-slate-600 tabular-nums">
                        Selected: <strong>{bundleItems.length}</strong> items · Combined value:{' '}
                        <strong>{formatNaira(combined)}</strong> · Bundle savings:{' '}
                        <strong className="text-emerald-700">{formatNaira(savings)}</strong>
                      </p>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* Order Bump & Post-Purchase Upsell Config */}
            <div className="sm:col-span-2 p-3 rounded-lg border border-amber-200 bg-amber-50/50 space-y-3">
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Checkout Order Bump &amp; Post-Purchase Upsell
                </p>
                <p className="text-[11px] text-slate-600">
                  Offer a 1-click add-on checkbox inside the cart and/or an immediate post-payment upsell.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label htmlFor="prod-order-bump-id" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Checkout Order Bump Add-On
                  </label>
                  <select
                    id="prod-order-bump-id"
                    value={orderBumpProductId}
                    onChange={(e) => setOrderBumpProductId(e.target.value)}
                    className="w-full h-9 px-2 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="">None</option>
                    {allCatalogProducts
                      .filter((p) => p.id !== initialProduct?.id)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({formatNaira(p.price)})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="prod-order-bump-price" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Bump Price (₦)
                  </label>
                  <input
                    id="prod-order-bump-price"
                    type="number"
                    min="0"
                    value={orderBumpPriceNgn}
                    onChange={(e) => setOrderBumpPriceNgn(e.target.value)}
                    placeholder="e.g. 2000"
                    disabled={!orderBumpProductId}
                    className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-md bg-white disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="prod-order-bump-headline" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Bump Checkbox Label
                  </label>
                  <input
                    id="prod-order-bump-headline"
                    type="text"
                    value={orderBumpHeadline}
                    onChange={(e) => setOrderBumpHeadline(e.target.value)}
                    placeholder="Add toolkit for ₦2,000 more"
                    disabled={!orderBumpProductId}
                    className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-md bg-white disabled:bg-slate-100"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-amber-200/70">
                <div>
                  <label htmlFor="prod-upsell-id" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Post-Purchase Upsell Item
                  </label>
                  <select
                    id="prod-upsell-id"
                    value={postPurchaseUpsellProductId}
                    onChange={(e) => setPostPurchaseUpsellProductId(e.target.value)}
                    className="w-full h-9 px-2 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="">None</option>
                    {allCatalogProducts
                      .filter((p) => p.id !== initialProduct?.id)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({formatNaira(p.price)})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="prod-upsell-price" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Upsell Discounted Price (₦)
                  </label>
                  <input
                    id="prod-upsell-price"
                    type="number"
                    min="0"
                    value={postPurchaseUpsellPriceNgn}
                    onChange={(e) => setPostPurchaseUpsellPriceNgn(e.target.value)}
                    placeholder="e.g. 5000"
                    disabled={!postPurchaseUpsellProductId}
                    className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-md bg-white disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="prod-upsell-headline" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Upsell Offer Headline
                  </label>
                  <input
                    id="prod-upsell-headline"
                    type="text"
                    value={postPurchaseUpsellHeadline}
                    onChange={(e) => setPostPurchaseUpsellHeadline(e.target.value)}
                    placeholder="Special 1-click post-purchase offer"
                    disabled={!postPurchaseUpsellProductId}
                    className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-md bg-white disabled:bg-slate-100"
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="prod-level" className="block text-xs font-bold text-slate-700 mb-1">
                Difficulty / Scope
              </label>
              <select
                id="prod-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as DifficultyLevel)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="All Levels">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label htmlFor="prod-status" className="block text-xs font-bold text-slate-700 mb-1">
                Publication Status
              </label>
              <select
                id="prod-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="published">Published (Live on Storefront)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>

            {/* 3-Way Segmented Access Toggle: Free | Paid | Premium */}
            <div className="col-span-full">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Pricing & Membership Access Model (Select Classification)
              </label>
              <div className="grid grid-cols-3 gap-2.5 p-1.5 bg-slate-100 rounded-xl border border-slate-200">
                {/* 1. Free Item Button */}
                <button
                  type="button"
                  onClick={() => {
                    setIncludedInMembershipTier('free');
                    setIsPremium(false);
                    setPrice('0');
                  }}
                  className={`py-2.5 px-3 rounded-lg text-xs font-bold transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    includedInMembershipTier === 'free' && !isPremium
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/60'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Free Item</span>
                  </span>
                  <span className="text-[10px] font-normal opacity-90">₦0 · Free for All</span>
                </button>

                {/* 2. Standard Paid Item Button */}
                <button
                  type="button"
                  onClick={() => {
                    setIncludedInMembershipTier('paid');
                    setIsPremium(false);
                    if (Number(price) === 0) setPrice('10000');
                  }}
                  className={`py-2.5 px-3 rounded-lg text-xs font-bold transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    includedInMembershipTier === 'paid' && !isPremium
                      ? 'bg-[#0a192f] text-[#f5c451] border border-[#d4af37]/60 shadow-md'
                      : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/60'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5" />
                    <span>Paid Item</span>
                  </span>
                  <span className="text-[10px] font-normal opacity-90">Free for Paid Members</span>
                </button>

                {/* 3. Premium Item Button */}
                <button
                  type="button"
                  onClick={() => {
                    setIncludedInMembershipTier('');
                    setIsPremium(true);
                    if (Number(price) === 0) setPrice('25000');
                  }}
                  className={`py-2.5 px-3 rounded-lg text-xs font-bold transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    isPremium
                      ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-md'
                      : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/60'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Premium Item</span>
                  </span>
                  <span className="text-[10px] font-semibold opacity-90">50% Off for Paid Members</span>
                </button>
              </div>

              <div className="mt-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                {isPremium ? (
                  <p className="text-amber-800 font-medium">
                    ⭐ <strong>Premium Classification:</strong> Labeled with Gold Premium badge. Non-members pay full rate ({formatNaira(Number(price) || 0)}); all Paid members (Standard ₦10k and Master Class ₦25k tiers) automatically receive an instant <strong>50% discount ({formatNaira(Math.round((Number(price) || 0) * 0.5))})</strong> at checkout!
                  </p>
                ) : includedInMembershipTier === 'paid' ? (
                  <p className="text-[#0a192f] font-medium">
                    💎 <strong>Standard Paid Classification:</strong> Non-members purchase at normal checkout price ({formatNaira(Number(price) || 0)}). All active Paid Members unlock this item automatically at 100% discount.
                  </p>
                ) : (
                  <p className="text-emerald-800 font-medium">
                    🎁 <strong>Free Classification:</strong> 100% free of charge (₦0) for every visitor and member without payment checkout.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-[#2271b1]"
              />
              <span>Feature on Storefront Homepage</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <span>Bundle Priority:</span>
              <select
                value={priorityValue}
                onChange={(e) => setPriorityValue(e.target.value as ProductPriority)}
                className="px-2 py-1 border border-[#8c8f94] rounded-sm text-xs text-slate-900 bg-white"
              >
                <option value="high">High</option>
                <option value="normal">Normal</option>
                <option value="low">Low</option>
              </select>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={copyProtectionEnabled}
                onChange={(e) => setCopyProtectionEnabled(e.target.checked)}
                className="accent-[#2271b1]"
              />
              <span>Enable LMS Content & Anti-Copy Protection</span>
            </label>
          </div>

          <div>
            <label htmlFor="prod-desc" className="block text-xs font-bold text-slate-700 mb-1">
              Full Description
            </label>
            <textarea
              id="prod-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label htmlFor="prod-outcomes" className="block text-xs font-bold text-slate-700 mb-1">
              Key Learning Outcomes / Features (one per line)
            </label>
            <textarea
              id="prod-outcomes"
              rows={3}
              value={outcomesText}
              onChange={(e) => setOutcomesText(e.target.value)}
              className="w-full p-3 text-sm border border-slate-300 rounded-md"
            />
          </div>

          {/* Course Curriculum Builder - Supports Text, Video, and Mixed Formats */}
          {type === 'course' && (
            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Curriculum Modules & Lectures
                  </h3>
                  <p className="text-[11px] text-slate-600 font-medium">
                    Build multimedia courses combining video, audio/podcasts, text/articles, images/infographics, and downloadable toolkits.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddModule}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-slate-900 rounded cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Module</span>
                </button>
              </div>
              {modules.map((mod, mIdx) => (
                <div key={mod.id} className="bg-white border border-slate-200 rounded p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={mod.title}
                      onChange={(e) =>
                        setModules((prev) =>
                          prev.map((m, i) => (i === mIdx ? { ...m, title: e.target.value } : m))
                        )
                      }
                      aria-label={`Module ${mIdx + 1} title`}
                      className="flex-1 h-8 px-2.5 text-xs font-bold border border-slate-300 rounded"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddLecture(mIdx)}
                      className="px-2.5 h-8 text-xs font-semibold text-[#2271b1] border border-[#2271b1] rounded hover:bg-blue-50 cursor-pointer"
                    >
                      + Lecture
                    </button>
                    {modules.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setModules((prev) => prev.filter((_, i) => i !== mIdx))
                        }
                        aria-label="Remove module"
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-3 pl-2">
                    {mod.lectures.map((lec, lIdx) => {
                      const media = lec.videoUrl ? resolveMediaUrl(lec.videoUrl) : null;
                      const currentFormat = lec.lectureType ?? (lec.videoUrl ? 'video' : 'text');
                      return (
                        <div
                          key={lec.id}
                          className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2.5"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-slate-500 w-5 shrink-0">
                              #{lIdx + 1}
                            </span>
                            <input
                              type="text"
                              value={lec.title}
                              placeholder="Lecture title..."
                              onChange={(e) =>
                                handleUpdateLecture(mIdx, lIdx, { title: e.target.value })
                              }
                              aria-label={`Lecture ${lIdx + 1} title`}
                              className="flex-1 h-8 px-2.5 text-xs bg-white border border-slate-200 rounded"
                            />
                            <input
                              type="number"
                              value={lec.durationMinutes}
                              onChange={(e) =>
                                handleUpdateLecture(mIdx, lIdx, {
                                  durationMinutes: Number(e.target.value) || 5,
                                })
                              }
                              aria-label="Lecture minutes"
                              className="w-14 h-8 px-2 text-xs bg-white tabular-nums border border-slate-200 rounded"
                            />
                            <span className="text-[11px] text-slate-500 shrink-0">min</span>
                            <label className="flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer shrink-0 ml-1">
                              <input
                                type="checkbox"
                                checked={lec.isPreview}
                                onChange={(e) =>
                                  handleUpdateLecture(mIdx, lIdx, { isPreview: e.target.checked })
                                }
                                className="w-3.5 h-3.5 rounded border-slate-300 text-[#5624d0]"
                              />
                              Preview
                            </label>
                            {mod.lectures.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteLecture(mIdx, lIdx)}
                                aria-label="Delete lecture"
                                className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {/* Lecture Format Switcher: Video, Audio, Text, Infographic, Multimedia */}
                          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200/60">
                            <span className="text-[11px] font-bold text-slate-700">Lesson Type:</span>
                            <div className="inline-flex flex-wrap items-center p-0.5 bg-slate-200/80 rounded-md gap-0.5">
                              <button
                                type="button"
                                onClick={() => handleUpdateLecture(mIdx, lIdx, { lectureType: 'video' })}
                                className={`px-2 py-1 text-[10px] font-bold rounded transition-colors cursor-pointer flex items-center gap-1 ${
                                  currentFormat === 'video'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-700 hover:text-slate-900'
                                }`}
                              >
                                <Video className="w-3 h-3 text-red-600" />
                                <span>Video</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateLecture(mIdx, lIdx, { lectureType: 'audio' })}
                                className={`px-2 py-1 text-[10px] font-bold rounded transition-colors cursor-pointer flex items-center gap-1 ${
                                  currentFormat === 'audio'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-700 hover:text-slate-900'
                                }`}
                              >
                                <Headphones className="w-3 h-3 text-amber-600" />
                                <span>Audio</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateLecture(mIdx, lIdx, { lectureType: 'text' })}
                                className={`px-2 py-1 text-[10px] font-bold rounded transition-colors cursor-pointer flex items-center gap-1 ${
                                  currentFormat === 'text' || currentFormat === 'article'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-700 hover:text-slate-900'
                                }`}
                              >
                                <BookOpen className="w-3 h-3 text-blue-600" />
                                <span>Text</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateLecture(mIdx, lIdx, { lectureType: 'infographic' })}
                                className={`px-2 py-1 text-[10px] font-bold rounded transition-colors cursor-pointer flex items-center gap-1 ${
                                  currentFormat === 'infographic' || currentFormat === 'image'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-700 hover:text-slate-900'
                                }`}
                              >
                                <Image className="w-3 h-3 text-emerald-600" />
                                <span>Infographic/Image</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateLecture(mIdx, lIdx, { lectureType: 'multimedia' })}
                                className={`px-2 py-1 text-[10px] font-bold rounded transition-colors cursor-pointer flex items-center gap-1 ${
                                  currentFormat === 'multimedia' || currentFormat === 'mixed'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-700 hover:text-slate-900'
                                }`}
                              >
                                <Sparkles className="w-3 h-3 text-purple-600" />
                                <span>Multimedia</span>
                              </button>
                            </div>
                          </div>

                          {/* Video Stream URL Input (for video, mixed, or multimedia) */}
                          {(currentFormat === 'video' || currentFormat === 'mixed' || currentFormat === 'multimedia') && (
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                              <div className="flex-1 flex items-center gap-1.5">
                                <Video className="w-3.5 h-3.5 text-red-600 shrink-0" />
                                <input
                                  type="url"
                                  value={lec.videoUrl ?? ''}
                                  placeholder="Paste YouTube Unlisted, Google Drive, Vimeo, or MP4 video link..."
                                  onChange={(e) =>
                                    handleUpdateLecture(mIdx, lIdx, { videoUrl: e.target.value })
                                  }
                                  className="flex-1 h-7 px-2 text-[11px] bg-white border border-slate-200 rounded focus:border-[#5624d0] focus:ring-1 focus:ring-[#5624d0]"
                                />
                              </div>
                              {media && lec.videoUrl ? (
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded shrink-0 ${
                                    media.provider === 'youtube'
                                      ? 'bg-red-50 text-red-700 border border-red-200'
                                      : media.provider === 'google-drive'
                                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                      : media.provider === 'vimeo'
                                      ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  }`}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                  {getProviderLabel(media.provider)}
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-500 shrink-0 italic">
                                  Canvas Narrator & Watermark Active
                                </span>
                              )}
                            </div>
                          )}

                          {/* Audio Stream URL Input (for audio or multimedia) */}
                          {(currentFormat === 'audio' || currentFormat === 'multimedia') && (
                            <div className="flex items-center gap-1.5 pt-1">
                              <Headphones className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              <input
                                type="url"
                                value={lec.audioUrl ?? ''}
                                placeholder="Paste MP3, WAV, SoundCloud, or Podcast audio stream URL..."
                                onChange={(e) =>
                                  handleUpdateLecture(mIdx, lIdx, { audioUrl: e.target.value })
                                }
                                className="flex-1 h-7 px-2 text-[11px] bg-white border border-slate-200 rounded focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                              />
                            </div>
                          )}

                          {/* Infographic / Image URL Input (for infographic, image, or multimedia) */}
                          {(currentFormat === 'infographic' || currentFormat === 'image' || currentFormat === 'multimedia') && (
                            <div className="flex items-center gap-1.5 pt-1">
                              <Image className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <input
                                type="url"
                                value={lec.infographicUrl ?? lec.imageUrl ?? ''}
                                placeholder="Paste Infographic, Architecture Diagram, or Slide Image URL (PNG/JPG/SVG/WebP)..."
                                onChange={(e) =>
                                  handleUpdateLecture(mIdx, lIdx, {
                                    infographicUrl: e.target.value,
                                    imageUrl: e.target.value,
                                  })
                                }
                                className="flex-1 h-7 px-2 text-[11px] bg-white border border-slate-200 rounded focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                              />
                            </div>
                          )}

                          {/* Text/Article Reading Content textarea (for text, infographic, audio, or multimedia) */}
                          {(currentFormat === 'text' ||
                            currentFormat === 'article' ||
                            currentFormat === 'mixed' ||
                            currentFormat === 'multimedia' ||
                            currentFormat === 'infographic' ||
                            currentFormat === 'image' ||
                            currentFormat === 'audio') && (
                            <div className="space-y-1 pt-1">
                              <div className="flex items-center justify-between">
                                <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                                  <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                                  <span>
                                    {currentFormat === 'audio'
                                      ? 'Audio Show Notes / Transcript'
                                      : currentFormat === 'infographic' || currentFormat === 'image'
                                      ? 'Infographic Analysis & Explanatory Notes'
                                      : 'Text Lesson Content (Reading/Article/Guide/Code)'}
                                  </span>
                                </label>
                                <span className="text-[10px] text-slate-500 font-mono">Supports formatted text & markdown</span>
                              </div>
                              <textarea
                                rows={4}
                                value={lec.textContent ?? lec.summary ?? ''}
                                placeholder="Write the complete reading lesson, step-by-step instructions, code snippets, formulas, or study material here..."
                                onChange={(e) =>
                                  handleUpdateLecture(mIdx, lIdx, { textContent: e.target.value })
                                }
                                className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded leading-relaxed focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-sans"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Optional Graded Module Quiz */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-600">
                        {mod.quiz
                          ? `Module Quiz: ${mod.quiz.questions.length} question(s) · Pass ${mod.quiz.passingScore}%`
                          : 'No assessment quiz attached'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleModuleQuiz(mIdx)}
                        className="text-[11px] font-bold text-[#2271b1] hover:underline cursor-pointer"
                      >
                        {mod.quiz ? 'Remove Quiz' : '+ Attach Graded Quiz'}
                      </button>
                    </div>
                    {mod.quiz && mod.quiz.questions[0] && (
                      <div className="bg-slate-50 p-2.5 rounded border border-slate-200 space-y-2">
                        <input
                          type="text"
                          value={mod.quiz.title}
                          onChange={(e) =>
                            setModules((prev) =>
                              prev.map((m, i) =>
                                i === mIdx && m.quiz
                                  ? { ...m, quiz: { ...m.quiz, title: e.target.value } }
                                  : m
                              )
                            )
                          }
                          placeholder="Quiz title"
                          className="w-full h-8 px-2.5 text-xs font-bold bg-white border border-slate-200 rounded"
                        />
                        <input
                          type="text"
                          value={mod.quiz.questions[0].prompt}
                          onChange={(e) =>
                            setModules((prev) =>
                              prev.map((m, i) =>
                                i === mIdx && m.quiz
                                  ? {
                                      ...m,
                                      quiz: {
                                        ...m.quiz,
                                        questions: m.quiz.questions.map((q, qi) =>
                                          qi === 0 ? { ...q, prompt: e.target.value } : q
                                        ),
                                      },
                                    }
                                  : m
                              )
                            )
                          }
                          placeholder="First quiz question prompt"
                          className="w-full h-8 px-2.5 text-xs bg-white border border-slate-200 rounded"
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* eBook Specific Fields */}
          {type === 'ebook' && digitalSubType === 'ebook' && (
            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  eBook Specifications & Chapters
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setChapters((prev) => [
                      ...prev,
                      {
                        id: `ch-${Date.now()}`,
                        number: prev.length + 1,
                        title: `Chapter ${prev.length + 1}`,
                        pages: 30,
                        previewExcerpt: 'Chapter preview excerpt text...',
                      },
                    ])
                  }
                  className="px-3 py-1.5 text-xs font-bold text-white bg-slate-900 rounded cursor-pointer"
                >
                  + Add Chapter
                </button>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Total Pages</label>
                <input
                  type="number"
                  value={ebookPages}
                  onChange={(e) => setEbookPages(e.target.value)}
                  className="w-32 h-9 px-3 text-xs tabular-nums bg-white border border-slate-300 rounded"
                />
              </div>
              <div className="space-y-2">
                {chapters.map((ch, idx) => (
                  <div key={ch.id} className="flex items-center gap-2 bg-white p-2 rounded border border-slate-200">
                    <span className="text-xs font-mono text-slate-500 px-1">#{ch.number}</span>
                    <input
                      type="text"
                      value={ch.title}
                      onChange={(e) =>
                        setChapters((prev) =>
                          prev.map((c, i) => (i === idx ? { ...c, title: e.target.value } : c))
                        )
                      }
                      className="flex-1 h-8 px-2 text-xs border border-slate-200 rounded"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Templates / Toolkits Specific Fields */}
          {type === 'ebook' && digitalSubType !== 'ebook' && (
            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-3">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Resource Pack Specifications ({digitalSubType})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Deliverable Format
                  </label>
                  <input
                    type="text"
                    value={resourceFormat}
                    onChange={(e) => setResourceFormat(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Compatibility
                  </label>
                  <input
                    type="text"
                    value={resourceCompat}
                    onChange={(e) => setResourceCompat(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Included Assets (one per line)
                </label>
                <textarea
                  rows={3}
                  value={resourceAssetsText}
                  onChange={(e) => setResourceAssetsText(e.target.value)}
                  className="w-full p-2.5 text-xs bg-white border border-slate-300 rounded"
                />
              </div>
            </div>
          )}

          {/* Digital Product Editions / Variants (SKU, Price Delta, Download Limit) */}
          {type === 'ebook' && (
            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Digital Editions & License Variants
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Configure Personal, Team, or Agency SKUs with download quotas and pricing deltas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddVariant}
                  className="px-3 py-1.5 text-xs font-bold text-white bg-slate-900 rounded cursor-pointer"
                >
                  + Add Edition
                </button>
              </div>
              {variants.length > 0 && (
                <div className="space-y-2">
                  {variants.map((v, vIdx) => (
                    <div
                      key={v.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-white p-2.5 rounded border border-slate-200 items-center"
                    >
                      <input
                        type="text"
                        value={v.name}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, idx) =>
                              idx === vIdx ? { ...item, name: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Edition name"
                        className="sm:col-span-4 h-8 px-2 text-xs border border-slate-200 rounded"
                      />
                      <input
                        type="text"
                        value={v.sku}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, idx) =>
                              idx === vIdx ? { ...item, sku: e.target.value.toUpperCase() } : item
                            )
                          )
                        }
                        placeholder="SKU"
                        className="sm:col-span-3 h-8 px-2 text-xs font-mono border border-slate-200 rounded"
                      />
                      <input
                        type="number"
                        step="1"
                        value={v.priceDelta}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, idx) =>
                              idx === vIdx ? { ...item, priceDelta: Number(e.target.value) || 0 } : item
                            )
                          )
                        }
                        placeholder="+₦ delta"
                        title="Price delta (₦)"
                        className="sm:col-span-2 h-8 px-2 text-xs tabular-nums border border-slate-200 rounded"
                      />
                      <input
                        type="number"
                        min={1}
                        value={v.downloadLimit}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, idx) =>
                              idx === vIdx
                                ? { ...item, downloadLimit: Math.max(1, Number(e.target.value) || 10) }
                                : item
                            )
                          )
                        }
                        title="Max downloads"
                        className="sm:col-span-2 h-8 px-2 text-xs tabular-nums border border-slate-200 rounded"
                      />
                      <button
                        type="button"
                        onClick={() => setVariants((prev) => prev.filter((_, idx) => idx !== vIdx))}
                        aria-label={`Remove variant ${v.name}`}
                        className="sm:col-span-1 p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer justify-self-end"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Software Specific Fields */}
          {type === 'software' && (
            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Package Version
                </label>
                <input
                  type="text"
                  value={swVersion}
                  onChange={(e) => setSwVersion(e.target.value)}
                  className="w-full h-9 px-3 text-xs font-mono bg-white border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Supported Platforms (comma-separated)
                </label>
                <input
                  type="text"
                  value={swPlatforms}
                  onChange={(e) => setSwPlatforms(e.target.value)}
                  className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded"
                />
              </div>
            </div>
          )}

          {/* Deliverable Direct Download / Google Drive Link */}
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Download className="w-4 h-4 text-[#2271b1]" />
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Deliverable File Download (Google Drive / Direct URL)
                </h3>
              </div>
              {downloadUrl && (
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                  Active Direct Deliverable
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600">
              Paste your Google Drive share link, S3/CDN link, or direct file URL. Google Drive links are automatically converted into a 1-click instant direct download link for customers upon purchase.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="url"
                value={downloadUrl}
                placeholder="https://drive.google.com/file/d/... or https://..."
                onChange={(e) => setDownloadUrl(e.target.value)}
                onBlur={(e) => {
                  const resolved = resolveDownloadUrl(e.target.value);
                  if (resolved !== e.target.value) {
                    setDownloadUrl(resolved);
                  }
                }}
                className="flex-1 h-9 px-3 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]"
              />
              {downloadUrl && (
                <a
                  href={resolveDownloadUrl(downloadUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3 text-xs font-bold bg-white text-slate-700 border border-slate-300 rounded hover:bg-slate-100 inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Test Download
                </a>
              )}
            </div>
            {downloadUrl && downloadUrl.includes('drive.google.com') && (
              <p className="text-[11px] text-emerald-600 font-medium">
                Google Drive link auto-optimized for 1-click direct download.
              </p>
            )}
          </div>

          {error && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 p-3 rounded">
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold text-white bg-[#2271b1] hover:bg-[#135e96] rounded-md cursor-pointer"
            >
              {initialProduct ? 'Save Changes' : 'Publish Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
