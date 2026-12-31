import type { DetectedInputType, ReviewStatus, VerdictGrade } from "../types/esanad";
import type { LanguageCode } from "./languages";

export interface TranslationBundle {
  nav: {
    verify: string;
    archive: string;
    review: string;
    methodology: string;
    submitClaim: string;
    openMenu: string;
    closeMenu: string;
    selectLanguage: string;
    homeAria: string;
  };
  footer: {
    tagline: string;
  };
  intake: {
    eyebrow: string;
    tagline: string;
    heading: string;
    subheading: string;
    placeholder: string;
    attachTitle: string;
    imageTitle: string;
    videoTitle: string;
    audioTitle: string;
    urlTitle: string;
    addUrl: string;
    urlPlaceholder: string;
    urlInvalidError: string;
    autoDetectHint: string;
    detectedPrefix: string;
    shortcutHint: string;
    verifyButton: string;
    verifyingButton: string;
    tryLabel: string;
    dropTitle: string;
    dropSubtitle: string;
    processingFiles: string;
    errorHeading: string;
    caseCreatedTitle: string;
    preliminaryNotice: string;
    detectedLinkPrefix: string;
    autoDetectDomain: string;
    inputTypeLabels: Record<DetectedInputType, { label: string; shortLabel: string }>;
    stages: Record<DetectedInputType, [string, string, string, string]>;
    stats: {
      publishedDossiers: string;
      humanCertified: string;
      inReview: string;
      standardLabel: string;
      standardValue: string;
    };
    recent: {
      eyebrow: string;
      heading: string;
      browseArchive: string;
      openDossier: string;
    };
  };
  archive: {
    eyebrow: string;
    heading: string;
    subheading: string;
    showingCount: (shown: number, total: number) => string;
    searchPlaceholder: string;
    allVerdicts: string;
    allReviewStates: string;
    certifiedFilter: string;
    needsReviewFilter: string;
    emptyTitle: string;
    emptyBody: string;
    resetFilters: string;
    verifyNew: string;
    provenanceLabel: string;
    nodesLabel: string;
    editorLabel: string;
    sourcesAudited: string;
    inspectReport: string;
  };
  review: {
    eyebrow: string;
    heading: string;
    subheading: string;
    inQueue: string;
    certifiedAmended: string;
    awaitingTitle: string;
    openCount: string;
    queueClearTitle: string;
    queueClearBody: string;
    preliminaryAiGrade: string;
    openQuestions: string;
    inspectChain: string;
    adjudicateSignOff: string;
    signedLogTitle: string;
    certifiedCount: string;
    signedBy: string;
    reopen: string;
    viewDossier: string;
    editorialBoardEyebrow: string;
    namedAccountability: string;
    overrideStandardTitle: string;
    overrideStandardBody: string;
  };
  methodology: {
    eyebrow: string;
    heading: string;
    intro: string;
    scopeTitle: string;
    scopeBody: string;
    verifyNow: string;
    plateCaption: string;
    pillarsEyebrow: string;
    pillarsHeading: string;
    pillars: Array<{
      index: string;
      term: string;
      modernParallel: string;
      description: string;
    }>;
    scaleEyebrow: string;
    scaleHeading: string;
    charterEyebrow: string;
    charterHeading: string;
    charterBody: string;
  };
  dossier: {
    backToArchive: string;
    backToReview: string;
    copyCitation: string;
    citationCopied: string;
    exportMarkdown: string;
    printDossier: string;
    loggedPrefix: string;
    certifiedBannerTitle: string;
    signedOffBy: string;
    preliminaryBannerTitle: string;
    preliminaryBannerBody: string;
    journalisticVerdictLabel: string;
    provenanceAssessmentLabel: string;
    chainLabel: string;
    confLabel: string;
    executiveSummary: string;
    methodNoticeTitle: string;
    methodNoticeBody: string;
    section01Title: string;
    submittedEvidence: string;
    userProvidedUrl: string;
    attachedMedia: string;
    urlExtractedTitle: string;
    urlUnavailableTitle: string;
    mediaLimitationTitle: string;
  };
  verdictLabels: Record<VerdictGrade, string>;
  reviewStatusLabels: Record<ReviewStatus, string>;
  domains: Record<string, string>;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    nav: {
      verify: "Verify Claim",
      archive: "Archive",
      review: "Review Desk",
      methodology: "Methodology",
      submitClaim: "Submit Claim",
      openMenu: "Open navigation menu",
      closeMenu: "Close navigation menu",
      selectLanguage: "Select language",
      homeAria: "ESANAD Check home",
    },
    footer: {
      tagline:
        "Education fact-checking, Isnad-inspired source verification, and human-accountable editorial review.",
    },
    intake: {
      eyebrow: "Education Fact-Checking & Source Verification",
      tagline: "Check school news, exams & scholarships. Trace the official source.",
      heading: "What education claim would you like to check?",
      subheading:
        "Paste a scholarship link, exam notice, school policy, screenshot, video, or voice note to verify it against official records.",
      placeholder:
        "Enter an exam notice, scholarship offer, fee policy, or news link — or drop a screenshot, video, or voice note...",
      attachTitle: "Attach supported file (image, video, or audio)",
      imageTitle: "Upload photo or screenshot",
      videoTitle: "Upload video clip (key frames extracted)",
      audioTitle: "Upload audio clip",
      urlTitle: "Add a reference link",
      addUrl: "Add",
      urlPlaceholder: "https://example.org/news-article",
      urlInvalidError: "Enter a valid public website address starting with http:// or https://.",
      autoDetectHint: "Supports text claims, links, images, videos, and audio",
      detectedPrefix: "Detected",
      shortcutHint: "Ctrl + Enter to submit",
      verifyButton: "Verify",
      verifyingButton: "Verifying",
      tryLabel: "Try:",
      dropTitle: "Drop an image, video, or audio file to attach",
      dropSubtitle: "Up to 5 files per check",
      processingFiles: "Preparing preview and checking file format...",
      errorHeading: "Verification could not be completed",
      caseCreatedTitle: "Check started — reviewing sources",
      preliminaryNotice:
        "AI findings are preliminary and go to the Review Desk for a named human editor to verify and approve.",
      detectedLinkPrefix: "Detected link",
      autoDetectDomain: "Auto-Detect",
      inputTypeLabels: {
        text_claim: { label: "Text Claim", shortLabel: "Text" },
        article_url: { label: "News Article URL", shortLabel: "Article URL" },
        image: { label: "Image Evidence", shortLabel: "Image" },
        video: { label: "Video Recording", shortLabel: "Video" },
        audio: { label: "Audio Recording", shortLabel: "Audio" },
        mixed: { label: "Combined Multimodal Evidence", shortLabel: "Mixed" },
      },
      stages: {
        text_claim: [
          "Breaking the claim into clear factual points",
          "Searching live sources and checking links",
          "Tracing documented sources (marking gaps clearly)",
          "Drafting preliminary AI report for human review",
        ],
        article_url: [
          "Reading accessible article details and text",
          "Pulling key factual claims from the page",
          "Searching live sources and tracing the origin",
          "Drafting preliminary AI report for human review",
        ],
        image: [
          "Inspecting the image, visible text, and context",
          "Pulling checkable claims from the image",
          "Searching live sources and checking links",
          "Drafting preliminary AI report for human review",
        ],
        video: [
          "Reviewing video key frames and file details",
          "Spotting claims and source clues",
          "Searching live sources and checking links",
          "Drafting preliminary AI report for human review",
        ],
        audio: [
          "Checking audio playback and spoken content",
          "Spotting checkable statements in the clip",
          "Searching live sources and tracing source links",
          "Drafting preliminary AI report for human review",
        ],
        mixed: [
          "Reading combined links, text, and media files",
          "Matching claims across all uploaded items",
          "Searching live sources and tracing the origin",
          "Drafting preliminary AI report for human review",
        ],
      },
      stats: {
        publishedDossiers: "Total Reports",
        humanCertified: "Human-Certified Reports",
        inReview: "In Editorial Review",
        standardLabel: "Verification Standard",
        standardValue: "4-Tier Isnad Scale",
      },
      recent: {
        eyebrow: "RECENT FACT-CHECK REPORTS",
        heading: "Explore verified source chains",
        browseArchive: "Browse Full Archive",
        openDossier: "Open Report",
      },
    },
    archive: {
      eyebrow: "PUBLIC FACT-CHECK REGISTRY",
      heading: "Fact-Check Report Archive",
      subheading:
        "Every checked claim, source trail, credibility score, and editor decision is saved publicly so anyone can inspect how a verdict was reached.",
      showingCount: (shown, total) => `Showing ${shown} of ${total} ${total === 1 ? "report" : "reports"}`,
      searchPlaceholder: "Search by report ID, claim, headline, or topic...",
      allVerdicts: "All Grades",
      allReviewStates: "All Review States",
      certifiedFilter: "Certified & Amended",
      needsReviewFilter: "Pending Review",
      emptyTitle: "No reports match your filters",
      emptyBody:
        "Clear your search to browse every saved report, or submit a new claim to check.",
      resetFilters: "Reset Filters",
      verifyNew: "Check a New Claim",
      provenanceLabel: "Source Trail",
      nodesLabel: "links",
      editorLabel: "Editor",
      sourcesAudited: "sources checked",
      inspectReport: "Open Full Report",
    },
    review: {
      eyebrow: "EDITORIAL GOVERNANCE · TAWTHIQ REVIEW DESK",
      heading: "Human Review Desk",
      subheading:
        "Automated tools gather sources quickly, but no ESANAD Check report is certified until a named human editor checks the original evidence and signs off on the verdict.",
      inQueue: "In Queue",
      certifiedAmended: "Certified & Amended",
      awaitingTitle: "Awaiting Editor Sign-Off",
      openCount: "open",
      queueClearTitle: "Review queue is clear",
      queueClearBody:
        "All submitted fact-check reports have been reviewed and signed off by human editors.",
      preliminaryAiGrade: "Preliminary AI Grade",
      openQuestions: "OPEN QUESTIONS FOR EDITOR",
      inspectChain: "Inspect Full Source Chain",
      adjudicateSignOff: "Review & Sign Off",
      signedLogTitle: "Certified Reports Log",
      certifiedCount: "certified",
      signedBy: "Signed by",
      reopen: "Re-open",
      viewDossier: "View Report",
      editorialBoardEyebrow: "EDITORIAL BOARD",
      namedAccountability: "Named Accountability",
      overrideStandardTitle: "Corrections & Override Policy",
      overrideStandardBody:
        "Whenever an editor changes an automated grade, ESANAD Check keeps both the original AI result and the editor's signed explanation in the public history.",
    },
    methodology: {
      eyebrow: "OUR METHOD · CLASSICAL RIGOR FOR MODERN FACT-CHECKING",
      heading: "How the Isnad framework guides every report.",
      intro:
        "For over a thousand years, classical Islamic transmission scholars refused to accept a claim on hearsay alone. They asked for a clear chain of sources (Isnad), checked the reliability of each narrator ('Ilm al-Rijal), and examined the text itself (Matn). ESANAD Check brings that same transparent discipline to modern fact-checking with human editors.",
      scopeTitle: "Scope Note:",
      scopeBody:
        "Classical Hadith terms are adapted here strictly as a transparent framework for checking modern news sources and origins. ESANAD Check does not issue Islamic Hadith rulings, and it separates every factual verdict from its source-chain grade.",
      verifyNow: "Verify a Claim Now",
      plateCaption: "Fig. 2 — Precision instruments & preserved transmission folios",
      pillarsEyebrow: "HOW WE CHECK CLAIMS",
      pillarsHeading: "Four pillars of clear source verification",
      pillars: [
        {
          index: "01",
          term: "Isnad (Chain of Sources)",
          modernParallel: "Tracing the Origin",
          description:
            "Every claim is traced step by step backward through each post, article, and outlet to the earliest verifiable original record (Asl).",
        },
        {
          index: "02",
          term: "Ittisal vs. Inqita' (Continuity)",
          modernParallel: "Spotting Missing Links",
          description:
            "A complete chain (Muttasil) links each source directly to the one it cites. Anonymous jumps, unlinked screenshots, or broken references reveal gaps (Inqita').",
        },
        {
          index: "03",
          term: "'Adalah & Dabt (Integrity & Accuracy)",
          modernParallel: "Checking Source Reliability",
          description:
            "Each source is scored on two fronts: independence and accountability ('Adalah), alongside accurate quoting and factual precision (Dabt).",
        },
        {
          index: "04",
          term: "Matn & Mutaba'at (Text & Cross-Checks)",
          modernParallel: "Independent Fact-Checking",
          description:
            "Even a well-cited claim is checked against independent records, datasets, and eyewitness accounts (Mutaba'at) to catch subtle errors ('Ilal).",
        },
      ],
      scaleEyebrow: "GRADING SCALE",
      scaleHeading: "Four-tier Isnad grading scale",
      charterEyebrow: "HUMAN ACCOUNTABILITY",
      charterHeading: "AI speeds up research; named editors own the verdict.",
      charterBody:
        "Automated tools are great at finding original records, spotting copied quotes, and comparing sources across languages. Still, responsibility belongs to people, not algorithms. Every report clearly separates preliminary AI findings from Human Certified verdicts, logs every editorial change in full, and links every source for public inspection.",
    },
    dossier: {
      backToArchive: "Back to Archive",
      backToReview: "Back to Review Desk",
      copyCitation: "Copy Citation",
      citationCopied: "Citation Copied",
      exportMarkdown: "Export Report (.md)",
      printDossier: "Print Report",
      loggedPrefix: "Logged",
      certifiedBannerTitle: "Human-Certified Editorial Decision:",
      signedOffBy: "Signed off by",
      preliminaryBannerTitle: "AI Preliminary Assessment — Not Yet Human Certified:",
      preliminaryBannerBody:
        "These findings were generated automatically from retrieved sources and await review by a named human editor.",
      journalisticVerdictLabel: "FACT-CHECK VERDICT",
      provenanceAssessmentLabel: "SOURCE-CHAIN GRADE (ISNAD)",
      chainLabel: "Chain",
      confLabel: "Confidence",
      executiveSummary: "SUMMARY",
      methodNoticeTitle: "Method Note:",
      methodNoticeBody:
        "Classical Hadith terms (Isnad, Muttasil, Munqati', 'Adalah, Dabt, Matn) are used here strictly as a transparent guide for checking modern news sources — not as Islamic Hadith rulings.",
      section01Title: "01. Claim & Textual Analysis (Matn)",
      submittedEvidence: "Submitted Evidence",
      userProvidedUrl: "User reference link",
      attachedMedia: "Attached Media",
      urlExtractedTitle: "Article content read",
      urlUnavailableTitle: "Submitted link could not be read directly",
      mediaLimitationTitle: "Media reading limit",
    },
    verdictLabels: {
      sahih: "Verified (Sahih)",
      hasan: "Supported (Hasan)",
      daif: "Weak Provenance (Da'if)",
      mawdu: "Fabricated (Mawdu')",
    },
    reviewStatusLabels: {
      pending_review: "Pending Review",
      in_peer_review: "In Peer Review",
      certified: "Human Certified",
      amended: "Amended & Certified",
    },
    domains: {
      "Auto-Detect": "Auto-Detect",
      "Admissions & Exams": "Admissions & Exams",
      "Scholarships & Aid": "Scholarships & Aid",
      "School Policies & Fees": "School Policies & Fees",
      "Accreditation & Degrees": "Accreditation & Degrees",
      "Curriculum & Science": "Curriculum & Science",
      "Campus Safety & EdTech": "Campus Safety & EdTech",
      "Public Policy": "Public Policy",
      "Science & Health": "Science & Health",
      "Historical & Quotes": "Historical & Quotes",
      "Economics & Trade": "Economics & Trade",
      "Media & Viral": "Media & Viral",
      Geopolitics: "Geopolitics",
    },
  },

  ar: {
    nav: {
      verify: "التحقق من الادعاء",
      archive: "الأرشيف",
      review: "مكتب المراجعة",
      methodology: "المنهجية",
      submitClaim: "تقديم ادعاء",
      openMenu: "فتح قائمة التنقل",
      closeMenu: "إغلاق قائمة التنقل",
      selectLanguage: "اختر اللغة",
      homeAria: "الصفحة الرئيسية لإسناد تشك",
    },
    footer: {
      tagline: "توثيق سلسلة المصادر المستلهم من علم الإسناد وأرشيف تحريري خاضع للمساءلة البشرية.",
    },
    intake: {
      eyebrow: "مكتب التحقق الموحد متعدد الوسائط",
      tagline: "مساحة واحدة. كل ادعاء. تحقق قائم على الأدلة.",
      heading: "ما الذي تود التحقق منه؟",
      subheading:
        "ألصق رابطًا، أو أدخل ادعاءً، أو ارفع صورة أو مقطع فيديو أو تسجيلًا صوتيًا للتحقق الذكي.",
      placeholder:
        "أدخل ادعاءً أو اقتباسًا أو رابط مقال إخباري — أو اسحب وأرفق صورة أو فيديو أو تسجيلًا صوتيًا...",
      attachTitle: "إرفاق ملف مدعوم (صورة أو فيديو أو صوت)",
      imageTitle: "رفع صورة فوتوغرافية أو لقطة شاشة",
      videoTitle: "رفع مقطع فيديو (تُستخرج الإطارات المرئية)",
      audioTitle: "رفع تسجيل صوتي",
      urlTitle: "إدراج رابط مرجعي",
      addUrl: "إضافة",
      urlPlaceholder: "https://example.org/news-article",
      urlInvalidError: "أدخل رابط موقع إلكتروني عامًا صالحًا (http أو https).",
      autoDetectHint: "يكتشف تلقائيًا النصوص والروابط والصور والفيديو والصوت",
      detectedPrefix: "تم الكشف عن",
      shortcutHint: "Ctrl + Enter للإرسال",
      verifyButton: "تحقق",
      verifyingButton: "جارٍ التحقق",
      tryLabel: "جرّب:",
      dropTitle: "أفلت الصورة أو الفيديو أو الصوت لإرفاقه",
      dropSubtitle: "حتى 5 ملفات لكل ملف تحقق",
      processingFiles: "جارٍ تجهيز المعاينة والتحقق من صيغة الملف...",
      errorHeading: "تعذّر إكمال التحقق",
      caseCreatedTitle: "تم إنشاء ملف التحقق — جارٍ التحقيق",
      preliminaryNotice:
        "تُعدّ النتائج الأولية الصادرة عن الذكاء الاصطناعي تقييمًا مبدئيًا وتُحال تلقائيًا إلى مكتب المراجعة البشرية للاعتماد التحريري.",
      detectedLinkPrefix: "رابط مكتشف",
      autoDetectDomain: "كشف تلقائي",
      inputTypeLabels: {
        text_claim: { label: "ادعاء نصي", shortLabel: "نص" },
        article_url: { label: "رابط مقال إخباري", shortLabel: "رابط مقال" },
        image: { label: "دليل مصوّر", shortLabel: "صورة" },
        video: { label: "تسجيل فيديو", shortLabel: "فيديو" },
        audio: { label: "تسجيل صوتي", shortLabel: "صوت" },
        mixed: { label: "أدلة متعددة الوسائط", shortLabel: "متعدد" },
      },
      stages: {
        text_claim: [
          "تفكيك الادعاء إلى قضايا واقعية قابلة للتحقق المستقل",
          "البحث في المصادر الحية والتحقق من روابط الاستشهاد",
          "تتبع سلسلة الرواية المدعومة بالأدلة مع إظهار الحلقات المجهولة",
          "إعداد ملف أولي للمراجعة البشرية التحريرية",
        ],
        article_url: [
          "جلب بيانات المقال المتاحة ومقتطفات النشر",
          "استخراج الادعاءات القابلة للتحقق من المصدر",
          "البحث في المصادر الحية وتتبع سلسلة النقل",
          "إعداد ملف أولي للمراجعة البشرية التحريرية",
        ],
        image: [
          "فحص محتوى الصورة والنصوص الظاهرة والقرائن السياقية",
          "استخراج الادعاءات الواقعية من الدليل البصري",
          "البحث في المصادر الحية والتحقق من روابط الاستشهاد",
          "إعداد ملف أولي للمراجعة البشرية التحريرية",
        ],
        video: [
          "مراجعة الإطارات البصرية المستخرجة وبيانات المقطع",
          "تحديد الادعاءات وفحص قرائن المصدر",
          "البحث في المصادر الحية والتحقق من روابط الاستشهاد",
          "إعداد ملف أولي للمراجعة البشرية التحريرية",
        ],
        audio: [
          "فحص إمكانية التفريغ الصوتي واستخراج الكلام",
          "تحديد العبارات القابلة للتحقق من التسجيل",
          "البحث في المصادر الحية وتتبع روابط المصدر",
          "إعداد ملف أولي للمراجعة البشرية التحريرية",
        ],
        mixed: [
          "معالجة الروابط والنصوص والوسائط المرفقة معًا",
          "ربط الادعاءات المستخرجة عبر جميع الصيغ المقدمة",
          "البحث في المصادر الحية وتتبع سلسلة الأدلة",
          "إعداد ملف أولي للمراجعة البشرية التحريرية",
        ],
      },
      stats: {
        publishedDossiers: "الملفات المنشورة",
        humanCertified: "تقارير معتمدة بشريًا",
        inReview: "قيد المراجعة التحريرية",
        standardLabel: "معيار التحقق",
        standardValue: "مقياس إسناد الرباعي",
      },
      recent: {
        eyebrow: "أحدث ملفات التحقق",
        heading: "استكشف سلاسل النقل المدقّقة",
        browseArchive: "تصفح الأرشيف الكامل",
        openDossier: "فتح الملف",
      },
    },
    archive: {
      eyebrow: "سجل التحقق العام",
      heading: "أرشيف الملفات الموثقة",
      subheading:
        "يُحفظ كل ادعاء وسلسلة نقله وتدقيق مصداقية مصادره والقرار التحريري البشري بشفافية للاطلاع العام.",
      showingCount: (shown, total) => `عرض ${shown} من أصل ${total} ملفًا`,
      searchPlaceholder: "ابحث برقم الملف أو الادعاء أو العنوان...",
      allVerdicts: "جميع الأحكام",
      allReviewStates: "جميع حالات المراجعة",
      certifiedFilter: "معتمد بشريًا / معدّل",
      needsReviewFilter: "بانتظار / قيد المراجعة",
      emptyTitle: "لا توجد ملفات مطابقة لمرشحات البحث",
      emptyBody: "امسح كلمات البحث لعرض السجل الكامل، أو قدّم ادعاءً جديدًا للتحقق الفوري.",
      resetFilters: "إعادة ضبط المرشحات",
      verifyNew: "تحقق من ادعاء جديد",
      provenanceLabel: "السند",
      nodesLabel: "حلقات",
      editorLabel: "المحرر",
      sourcesAudited: "مصادر مدققة",
      inspectReport: "عرض التقرير الكامل",
    },
    review: {
      eyebrow: "الحوكمة التحريرية · مكتب المساءلة والتوثيق",
      heading: "مكتب المراجعة والمساءلة البشرية",
      subheading:
        "يسرّع التتبع الآلي الوصول إلى الأدلة الأولية، غير أن أي حكم في إسناد تشك لا يُعتمد للنشر العام إلا بعد أن يفحصه محرر بشري مسمّى ويوقّع سجل التدقيق الدائم.",
      inQueue: "في الانتظار",
      certifiedAmended: "معتمد / معدّل",
      awaitingTitle: "بانتظار الاعتماد التحريري",
      openCount: "مفتوح",
      queueClearTitle: "قائمة المراجعة فارغة",
      queueClearBody: "تمت مراجعة وتوقيع جميع ملفات التحقق من قِبل المحررين.",
      preliminaryAiGrade: "تقييم الذكاء الاصطناعي الأولي",
      openQuestions: "أسئلة مفتوحة للمحرر البشري",
      inspectChain: "فحص السلسلة والمصادر كاملة",
      adjudicateSignOff: "البتّ والتوقيع",
      signedLogTitle: "سجل المساءلة الموقّع",
      certifiedCount: "معتمد",
      signedBy: "وقّعه",
      reopen: "إعادة فتح",
      viewDossier: "عرض الملف",
      editorialBoardEyebrow: "هيئة التحرير",
      namedAccountability: "مساءلة بأسماء صريحة",
      overrideStandardTitle: "معيار التصحيح والتعديل",
      overrideStandardBody:
        "عند تعديل محرر بشري لتقييم آلي، يحتفظ إسناد تشك بالتقييم الآلي الأصلي وتعليل المحرر الموقّع معًا في السجل العام لضمان الشفافية الكاملة.",
    },
    methodology: {
      eyebrow: "المنهجية العلمية · صرامة التراث للتحقق الحديث",
      heading: "كيف يحكم إطار الإسناد كل تقرير تحقق.",
      intro:
        "على مدى أكثر من ألف عام، رفض علماء النقد الحديثي قبول الأخبار بمجرد الادعاء، فاشترطوا إسنادًا واضحًا وفحصًا لنزاهة وضبط كل ناقل ونقدًا للمتن. يترجم إسناد تشك هذا الانضباط المعرفي إلى صحافة تحقق مدعومة بالذكاء الاصطناعي ومعتمدة بشريًا.",
      scopeTitle: "ملاحظة نطاقية:",
      scopeBody:
        "تُستخدم مصطلحات الحديث الكلاسيكية هنا حصريًا كإطار تحليلي لتقييم تسلسل المصادر الصحفية، ولا يُصدر الموقع أحكامًا شرعية في تصحيح الحديث النبوي أو تضعيفه.",
      verifyNow: "تحقق من ادعاء الآن",
      plateCaption: "شكل 2 — أدوات دقيقة ومخطوطات محفوظة لسلاسل النقل",
      pillarsEyebrow: "البنية الأساسية للتحقق",
      pillarsHeading: "أربع ركائز لتتبع السند بشفافية",
      pillars: [
        {
          index: "01",
          term: "الإسناد (سلسلة النقل)",
          modernParallel: "تتبع المصدر الرقمي وسلالته",
          description:
            "يُتتبع كل تصريح زمنيًا إلى الوراء عبر جميع الوسائط والمنصات للوصول إلى أقدم سجل أولي قابل للتحقق.",
        },
        {
          index: "02",
          term: "الاتصال مقابل الانقطاع",
          modernParallel: "كشف فجوات النسبة",
          description:
            "يربط الإسناد المتصل كل مصدر بما سبقه مباشرةً، بينما تكشف اللقطات المبتورة والاقتباسات غير الموثقة مواضع الانقطاع.",
        },
        {
          index: "03",
          term: "العدالة والضبط",
          modernParallel: "تدقيق مصداقية المصادر",
          description:
            "يُقيَّم كل مصدر وفق الاستقلالية التحريرية والمساءلة (العدالة) ودقة النقل والأرقام والتواريخ (الضبط).",
        },
        {
          index: "04",
          term: "المتن والمتابعات",
          modernParallel: "التقاطع والتحقق المستقل",
          description:
            "يُفحص نص الادعاء نفسه مقابل السجلات الأولية وقواعد البيانات المستقلة لرصد التحريفات والعلل الخفية.",
        },
      ],
      scaleEyebrow: "تصنيف الأحكام",
      scaleHeading: "مقياس إسناد الرباعي",
      charterEyebrow: "ميثاق المساءلة البشرية",
      charterHeading: "الذكاء الاصطناعي يسرّع البحث؛ والإنسان المسمّى يملك الحكم.",
      charterBody:
        "تبرع نماذج التحقق الآلي في العثور على السجلات الأولية ومقارنة المصادر عبر اللغات، لكن المسؤولية التحريرية لا تُفوَّض لخوارزمية. يفصل كل ملف بين النتيجة الأولية والاعتماد البشري الموقّع.",
    },
    dossier: {
      backToArchive: "العودة إلى الأرشيف",
      backToReview: "العودة إلى مكتب المراجعة",
      copyCitation: "نسخ الاستشهاد",
      citationCopied: "تم النسخ",
      exportMarkdown: "تصدير التقرير (.md)",
      printDossier: "طباعة الملف",
      loggedPrefix: "تاريخ القيد",
      certifiedBannerTitle: "قرار تحريري معتمد بشريًا:",
      signedOffBy: "وقّعه",
      preliminaryBannerTitle: "تقييم أولي بالذكاء الاصطناعي — لم يُعتمد بشريًا بعد:",
      preliminaryBannerBody:
        "أُعدّت النتائج أدناه تلقائيًا من المصادر المتاحة وتنتظر توقيع محرر مسمّى في مكتب المراجعة البشرية.",
      journalisticVerdictLabel: "حكم التحقق الصحفي الحديث",
      provenanceAssessmentLabel: "تقييم السند المستلهم من الإسناد",
      chainLabel: "السلسلة",
      confLabel: "الثقة",
      executiveSummary: "الملخص التنفيذي",
      methodNoticeTitle: "تنبيه منهجي:",
      methodNoticeBody:
        "تُستخدم مصطلحات علم الحديث هنا كمعيار تحريري لتتبع المصادر فقط ولا تمثل أحكامًا شرعية على الأحاديث النبوية.",
      section01Title: "01. تحليل الادعاءات والنص (المتن)",
      submittedEvidence: "الأدلة المقدّمة",
      userProvidedUrl: "الرابط المرجعي الذي قدّمه المستخدم",
      attachedMedia: "الوسائط المرفقة",
      urlExtractedTitle: "تم استخراج محتوى المقال",
      urlUnavailableTitle: "تعذّر الوصول المباشر إلى الرابط",
      mediaLimitationTitle: "قيد في معالجة الوسائط",
    },
    verdictLabels: {
      sahih: "موثّق (صحيح)",
      hasan: "مدعوم بأدلة (حسن)",
      daif: "سند ضعيف (ضعيف)",
      mawdu: "مفبرك (موضوع)",
    },
    reviewStatusLabels: {
      pending_review: "بانتظار المراجعة",
      in_peer_review: "في مراجعة الأقران",
      certified: "معتمد بشريًا",
      amended: "معدّل ومعتمد",
    },
    domains: {
      "Auto-Detect": "كشف تلقائي",
      "Admissions & Exams": "القبول والامتحانات",
      "Scholarships & Aid": "المنح والمساعدات",
      "School Policies & Fees": "السياسات والرسوم",
      "Accreditation & Degrees": "الاعتماد والشهادات",
      "Curriculum & Science": "المناهج والعلوم",
      "Campus Safety & EdTech": "أمن الجامعات والتقنية",
      "Public Policy": "السياسات العامة",
      "Science & Health": "العلوم والصحة",
      "Historical & Quotes": "التاريخ والاقتباسات",
      "Economics & Trade": "الاقتصاد والتجارة",
      "Media & Viral": "الإعلام والمحتوى الرائج",
      Geopolitics: "الجيوسياسة",
    },
  },

  fr: {
    nav: {
      verify: "Vérifier",
      archive: "Archives",
      review: "Révision",
      methodology: "Méthodologie",
      submitClaim: "Soumettre",
      openMenu: "Ouvrir le menu",
      closeMenu: "Fermer le menu",
      selectLanguage: "Choisir la langue",
      homeAria: "Accueil ESANAD Check",
    },
    footer: {
      tagline:
        "Vérification de provenance inspirée de l'Isnad et archives éditoriales sous responsabilité humaine.",
    },
    intake: {
      eyebrow: "Bureau unifié de vérification multimodale",
      tagline: "Un seul espace. Chaque affirmation. Une vérification fondée sur des preuves.",
      heading: "Que souhaitez-vous vérifier ?",
      subheading:
        "Collez un lien, saisissez une affirmation ou importez une image, une vidéo ou un enregistrement audio.",
      placeholder:
        "Saisissez une affirmation, une citation ou un lien d'article — ou déposez une image, une vidéo ou un audio...",
      attachTitle: "Joindre un fichier pris en charge (image, vidéo ou audio)",
      imageTitle: "Importer une photo ou capture d'écran",
      videoTitle: "Importer une vidéo (images clés extraites)",
      audioTitle: "Importer un enregistrement audio",
      urlTitle: "Insérer un lien de référence",
      addUrl: "Ajouter",
      urlPlaceholder: "https://exemple.org/article",
      urlInvalidError: "Saisissez une adresse web publique http(s) valide.",
      autoDetectHint: "Détecte automatiquement texte, liens, images, vidéos et audio",
      detectedPrefix: "Détecté",
      shortcutHint: "Ctrl + Entrée pour envoyer",
      verifyButton: "Vérifier",
      verifyingButton: "Analyse...",
      tryLabel: "Essayer :",
      dropTitle: "Déposez une image, vidéo ou audio à joindre",
      dropSubtitle: "Jusqu'à 5 fichiers par dossier",
      processingFiles: "Préparation de l'aperçu et validation du fichier...",
      errorHeading: "La vérification n'a pas pu aboutir",
      caseCreatedTitle: "Dossier créé — investigation en cours",
      preliminaryNotice:
        "Les conclusions de l'IA sont préliminaires et transmises automatiquement au Bureau de révision humaine.",
      detectedLinkPrefix: "Lien détecté",
      autoDetectDomain: "Détection auto",
      inputTypeLabels: {
        text_claim: { label: "Affirmation texte", shortLabel: "Texte" },
        article_url: { label: "Lien d'article", shortLabel: "URL" },
        image: { label: "Preuve image", shortLabel: "Image" },
        video: { label: "Vidéo", shortLabel: "Vidéo" },
        audio: { label: "Audio", shortLabel: "Audio" },
        mixed: { label: "Preuves multimodales combinées", shortLabel: "Mixte" },
      },
      stages: {
        text_claim: [
          "Découpage de l'affirmation en propositions vérifiables",
          "Recherche dans les sources en ligne et contrôle des liens",
          "Traçage de la chaîne de transmission sans liens inventés",
          "Rédaction du dossier préliminaire pour révision humaine",
        ],
        article_url: [
          "Récupération des métadonnées et extraits accessibles",
          "Extraction des affirmations vérifiables de l'article",
          "Recherche de sources et traçage de la provenance",
          "Rédaction du dossier préliminaire pour révision humaine",
        ],
        image: [
          "Inspection du contenu visuel et du texte intégré",
          "Extraction des affirmations factuelles visibles",
          "Recherche de sources et contrôle des citations",
          "Rédaction du dossier préliminaire pour révision humaine",
        ],
        video: [
          "Examen des images clés extraites et métadonnées",
          "Identification des affirmations et indices d'origine",
          "Recherche de sources et contrôle des citations",
          "Rédaction du dossier préliminaire pour révision humaine",
        ],
        audio: [
          "Vérification de la transcription audio disponible",
          "Identification des déclarations vérifiables",
          "Recherche de sources et traçage de la provenance",
          "Rédaction du dossier préliminaire pour révision humaine",
        ],
        mixed: [
          "Traitement combiné des liens, textes et médias",
          "Recoupement des affirmations sur tous les formats",
          "Recherche de sources et traçage de la chaîne de preuves",
          "Rédaction du dossier préliminaire pour révision humaine",
        ],
      },
      stats: {
        publishedDossiers: "Dossiers publiés",
        humanCertified: "Rapports certifiés",
        inReview: "En révision éditoriale",
        standardLabel: "Norme de vérification",
        standardValue: "Échelle Isnad à 4 niveaux",
      },
      recent: {
        eyebrow: "DOSSIERS RÉCENTS",
        heading: "Consultez les chaînes de transmission auditées",
        browseArchive: "Voir toutes les archives",
        openDossier: "Ouvrir le dossier",
      },
    },
    archive: {
      eyebrow: "REGISTRE PUBLIC DE VÉRIFICATION",
      heading: "Archives des dossiers vérifiés",
      subheading:
        "Chaque affirmation soumise, sa chaîne de transmission, l'audit des sources et la décision éditoriale humaine sont archivés en toute transparence.",
      showingCount: (shown, total) => `${shown} sur ${total} dossiers affichés`,
      searchPlaceholder: "Rechercher par ID, affirmation, titre ou rubrique...",
      allVerdicts: "Tous les verdicts",
      allReviewStates: "Tous les statuts",
      certifiedFilter: "Certifié / Amendé",
      needsReviewFilter: "En attente / En révision",
      emptyTitle: "Aucun dossier ne correspond à vos filtres",
      emptyBody: "Réinitialisez les filtres ou soumettez une nouvelle affirmation à vérifier.",
      resetFilters: "Réinitialiser",
      verifyNew: "Vérifier une affirmation",
      provenanceLabel: "Provenance",
      nodesLabel: "nœuds",
      editorLabel: "Éditeur",
      sourcesAudited: "sources auditées",
      inspectReport: "Consulter le rapport",
    },
    review: {
      eyebrow: "GOUVERNANCE ÉDITORIALE · BUREAU TAWTHIQ",
      heading: "Bureau de révision et responsabilité humaine",
      subheading:
        "L'automatisation accélère la collecte de preuves, mais aucun verdict ESANAD Check n'est certifié publiquement sans validation par un éditeur humain nommé.",
      inQueue: "En file",
      certifiedAmended: "Certifiés / Amendés",
      awaitingTitle: "En attente de validation éditoriale",
      openCount: "ouverts",
      queueClearTitle: "La file de révision est vide",
      queueClearBody: "Tous les dossiers ont été examinés et signés par des éditeurs.",
      preliminaryAiGrade: "Note IA préliminaire",
      openQuestions: "QUESTIONS POUR L'ÉDITEUR HUMAIN",
      inspectChain: "Inspecter la chaîne complète",
      adjudicateSignOff: "Statuer et signer",
      signedLogTitle: "Journal des décisions signées",
      certifiedCount: "certifiés",
      signedBy: "Signé par",
      reopen: "Rouvrir",
      viewDossier: "Voir le dossier",
      editorialBoardEyebrow: "COMITÉ ÉDITORIAL",
      namedAccountability: "Responsabilité nominative",
      overrideStandardTitle: "Norme de correction",
      overrideStandardBody:
        "Lorsqu'un éditeur modifie une évaluation automatisée, ESANAD Check conserve les deux versions et la justification signée dans le journal public.",
    },
    methodology: {
      eyebrow: "MÉTHODOLOGIE · RIGUEUR CLASSIQUE POUR LA VÉRIFICATION MODERNE",
      heading: "Comment le cadre Isnad régit chaque rapport.",
      intro:
        "Depuis plus d'un millénaire, la critique classique de la transmission exige une chaîne d'attribution explicite (Isnad), l'examen de chaque source et l'analyse du texte (Matn). ESANAD Check adapte cette discipline à un journalisme vérifié par l'humain.",
      scopeTitle: "Note de portée :",
      scopeBody:
        "La terminologie classique est utilisée uniquement comme grille analytique journalistique de provenance, sans émettre d'avis religieux d'authentification.",
      verifyNow: "Vérifier une affirmation",
      plateCaption: "Fig. 2 — Instruments de précision et manuscrits de transmission",
      pillarsEyebrow: "ARCHITECTURE DE VÉRIFICATION",
      pillarsHeading: "Quatre piliers d'analyse transparente",
      pillars: [
        {
          index: "01",
          term: "Isnad (Chaîne de transmission)",
          modernParallel: "Provenance numérique",
          description:
            "Chaque déclaration est remontée chronologiquement jusqu'à sa source primaire vérifiable.",
        },
        {
          index: "02",
          term: "Ittisal vs Inqita' (Continuité)",
          modernParallel: "Détection des ruptures",
          description:
            "Une chaîne continue relie chaque source à sa précédente ; les captures isolées révèlent les ruptures.",
        },
        {
          index: "03",
          term: "'Adalah & Dabt (Intégrité & Précision)",
          modernParallel: "Audit de crédibilité",
          description:
            "Chaque source est évaluée selon son indépendance, sa transparence et sa fidélité factuelle.",
        },
        {
          index: "04",
          term: "Matn & Mutaba'at (Texte & Corroboration)",
          modernParallel: "Recoupement indépendant",
          description:
            "Le fond du propos est confronté aux registres officiels et sources indépendantes.",
        },
      ],
      scaleEyebrow: "TAXONOMIE DES VERDICTS",
      scaleHeading: "Échelle de classification Isnad à quatre niveaux",
      charterEyebrow: "CHARTE DE RESPONSABILITÉ",
      charterHeading: "L'IA accélère l'enquête ; des humains nommés assument le verdict.",
      charterBody:
        "Les modèles automatisés facilitent la recherche, mais chaque dossier sépare clairement l'analyse préliminaire de la certification humaine signée.",
    },
    dossier: {
      backToArchive: "Retour aux archives",
      backToReview: "Retour au bureau de révision",
      copyCitation: "Copier la citation",
      citationCopied: "Citation copiée",
      exportMarkdown: "Exporter (.md)",
      printDossier: "Imprimer",
      loggedPrefix: "Enregistré",
      certifiedBannerTitle: "Décision éditoriale certifiée par un humain :",
      signedOffBy: "Signé par",
      preliminaryBannerTitle: "Évaluation IA préliminaire — Non encore certifiée :",
      preliminaryBannerBody:
        "Les conclusions ci-dessous ont été générées automatiquement et attendent la signature d'un éditeur humain.",
      journalisticVerdictLabel: "VERDICT JOURNALISTIQUE MODERNE",
      provenanceAssessmentLabel: "ÉVALUATION DE PROVENANCE (ISNAD)",
      chainLabel: "Chaîne",
      confLabel: "Conf.",
      executiveSummary: "RÉSUMÉ EXÉCUTIF",
      methodNoticeTitle: "Note méthodologique :",
      methodNoticeBody:
        "Les termes classiques (Isnad, Muttasil, Munqati', 'Adalah, Dabt, Matn) servent uniquement de grille journalistique de provenance.",
      section01Title: "01. Analyse point par point et textuelle (Matn)",
      submittedEvidence: "PREUVES SOUMISES",
      userProvidedUrl: "Lien de référence fourni",
      attachedMedia: "MÉDIAS JOINTS",
      urlExtractedTitle: "Contenu de l'article extrait",
      urlUnavailableTitle: "Impossible d'extraire directement ce lien",
      mediaLimitationTitle: "Limite de traitement média",
    },
    verdictLabels: {
      sahih: "Vérifié (Sahih)",
      hasan: "Étayé (Hasan)",
      daif: "Preuve faible (Da'if)",
      mawdu: "Fabriqué (Mawdu')",
    },
    reviewStatusLabels: {
      pending_review: "En attente de révision",
      in_peer_review: "En révision par les pairs",
      certified: "Certifié par un humain",
      amended: "Amendé et certifié",
    },
    domains: {
      "Auto-Detect": "Détection auto",
      "Admissions & Exams": "Admissions & Examens",
      "Scholarships & Aid": "Bourses & Aides",
      "School Policies & Fees": "Politiques & Frais",
      "Accreditation & Degrees": "Accréditation & Diplômes",
      "Curriculum & Science": "Programmes & Sciences",
      "Campus Safety & EdTech": "Sécurité & EdTech",
      "Public Policy": "Politique publique",
      "Science & Health": "Sciences & Santé",
      "Historical & Quotes": "Histoire & Citations",
      "Economics & Trade": "Économie & Commerce",
      "Media & Viral": "Médias & Viral",
      Geopolitics: "Géopolitique",
    },
  },

  ha: {
    nav: {
      verify: "Bincika Magana",
      archive: "Ajiya",
      review: "Teburin Duba",
      methodology: "Hanyar Aiki",
      submitClaim: "Tura Magana",
      openMenu: "Buɗe menu",
      closeMenu: "Rufe menu",
      selectLanguage: "Zaɓi harshe",
      homeAria: "Shafin gida na ESANAD Check",
    },
    footer: {
      tagline:
        "Binciken tushen labari mai tsarin Isnad da ajiyar edita mai ɗaukar nauyi na ɗan adam.",
    },
    intake: {
      eyebrow: "Teburin Tabbatarwa na Bai-ɗaya",
      tagline: "Wuri guda. Kowane da'awa. Tabbatarwa bisa hujja.",
      heading: "Me kake son tantancewa?",
      subheading:
        "Manna hanyar haɗi (link), shigar da magana, ko loda hoto, bidiyo ko murya don bincike mai zurfi.",
      placeholder:
        "Shigar da da'awa, zance, ko hanyar haɗin labari — ko sanya hoto, bidiyo, ko murya...",
      attachTitle: "Haɗa fayil (hoto, bidiyo, ko murya)",
      imageTitle: "Loda hoto ko hoton allo",
      videoTitle: "Loda bidiyo (za a cire hotuna daga ciki)",
      audioTitle: "Loda rikodin murya",
      urlTitle: "Saka hanyar haɗin tushe",
      addUrl: "Ƙara",
      urlPlaceholder: "https://misali.org/labari",
      urlInvalidError: "Shigar da adireshin yanar gizo mai inganci (http ko https).",
      autoDetectHint: "Yana gano rubutu, hanyoyin haɗi, hotuna, bidiyo da murya da kansa",
      detectedPrefix: "An gano",
      shortcutHint: "Ctrl + Enter don turawa",
      verifyButton: "Tantance",
      verifyingButton: "Ana Bincike",
      tryLabel: "Gwada:",
      dropTitle: "Ajiye hoto, bidiyo, ko murya don haɗawa",
      dropSubtitle: "Har zuwa fayiloli 5 a kowane bincike",
      processingFiles: "Ana shirya samfoti da duba nau'in fayil...",
      errorHeading: "Ba a kammala binciken ba",
      caseCreatedTitle: "An buɗe fayil ɗin bincike — ana aiki",
      preliminaryNotice:
        "Sakamakon farko daga AI shiri ne kawai kuma ana tura shi kai tsaye zuwa Teburin Editoci don tabbatarwar ɗan adam.",
      detectedLinkPrefix: "Link da aka gano",
      autoDetectDomain: "Gano da kanka",
      inputTypeLabels: {
        text_claim: { label: "Da'awar Rubutu", shortLabel: "Rubutu" },
        article_url: { label: "Hanyar Haɗin Labari", shortLabel: "URL" },
        image: { label: "Hujjar Hoto", shortLabel: "Hoto" },
        video: { label: "Rikodin Bidiyo", shortLabel: "Bidiyo" },
        audio: { label: "Rikodin Murya", shortLabel: "Murya" },
        mixed: { label: "Haɗaɗɗun Hujjoji", shortLabel: "Haɗe" },
      },
      stages: {
        text_claim: [
          "Rarraba maganar zuwa abubuwan da za a iya bincika su",
          "Nemo tushen labarai da tabbatar da hanyoyin haɗi",
          "Bin diddigin sarkar isar da labari bisa hujja",
          "Shirya rahoton farko don dubawar edita",
        ],
        article_url: [
          "Ɗauko bayanan labarin da suke a bayyane",
          "Ciro da'awar da za a iya tantancewa",
          "Nemo tushen labarai da bin diddigin sarka",
          "Shirya rahoton farko don dubawar edita",
        ],
        image: [
          "Duba abun cikin hoto da rubutun da ke ciki",
          "Ciro da'awar gaskiya daga hujjar hoto",
          "Nemo tushen labarai da tabbatar da links",
          "Shirya rahoton farko don dubawar edita",
        ],
        video: [
          "Duba hotunan da aka ciro daga bidiyo",
          "Gano da'awa da alamun tushen labari",
          "Nemo tushen labarai da tabbatar da links",
          "Shirya rahoton farko don dubawar edita",
        ],
        audio: [
          "Duba ikon rubuta muryar da ke cikin fayil",
          "Gano kalaman da za a iya tantancewa",
          "Nemo tushen labarai da bin sarkar hujja",
          "Shirya rahoton farko don dubawar edita",
        ],
        mixed: [
          "Sarrafa links, rubutu da fayilolin da aka haɗa tare",
          "Haɗa da'awar da aka ciro daga dukkan nau'ikan",
          "Nemo tushen labarai da bin diddigin sarka",
          "Shirya rahoton farko don dubawar edita",
        ],
      },
      stats: {
        publishedDossiers: "Rahotannin da aka buga",
        humanCertified: "Wanda ɗan adam ya tabbatar",
        inReview: "A teburin edita",
        standardLabel: "Ma'aunin Tantancewa",
        standardValue: "Matakai 4 na Isnad",
      },
      recent: {
        eyebrow: "SABBIN RAHOTANNIN BINCIKE",
        heading: "Duba sarkar tushen labaran da aka bincika",
        browseArchive: "Duba Dukkan Ajiya",
        openDossier: "Buɗe Rahoto",
      },
    },
    archive: {
      eyebrow: "RAJISTAR BINCIKE TA JAMA'A",
      heading: "Ajiyar Rahotannin da aka Tabbatar",
      subheading:
        "Ana adana kowace magana da sarkar tushen ta da shawarar edita cikin gaskiya don jama'a su duba.",
      showingCount: (shown, total) => `Ana nuna ${shown} cikin ${total} rahotanni`,
      searchPlaceholder: "Bincika ta lamba, magana, kanun labari...",
      allVerdicts: "Duk Hukunce-hukunce",
      allReviewStates: "Duk Yanayin Duba",
      certifiedFilter: "An Tabbatar / Gyara",
      needsReviewFilter: "Ana Jira / Ana Duba",
      emptyTitle: "Babu rahoton da ya dace da bincikenka",
      emptyBody: "Sake saita matattara ko tura sabuwar magana don bincike.",
      resetFilters: "Sake Saita",
      verifyNew: "Tantance Sabuwar Magana",
      provenanceLabel: "Asali",
      nodesLabel: "matakai",
      editorLabel: "Edita",
      sourcesAudited: "tushe da aka duba",
      inspectReport: "Duba Cikakken Rahoto",
    },
    review: {
      eyebrow: "SHUGABANCIN EDITA · TEBURIN AMINCI",
      heading: "Teburin Duba da Nauyin Ɗan Adam",
      subheading:
        "Na'ura tana taimakawa da sauri, amma ba a tabbatar da kowane hukunci ba sai edita ɗan adam ya duba tushensa kuma ya sa hannu.",
      inQueue: "A Layi",
      certifiedAmended: "An Tabbatar / Gyara",
      awaitingTitle: "Ana Jiran Sa Hannun Edita",
      openCount: "a buɗe",
      queueClearTitle: "Babu rahoto a layin dubawa",
      queueClearBody: "Editoci sun duba kuma sun sa hannu kan dukkan rahotanni.",
      preliminaryAiGrade: "Sakamon Farko na AI",
      openQuestions: "TAMBAYOYI GA EDITA",
      inspectChain: "Duba Cikakkiyar Sarka da Tushe",
      adjudicateSignOff: "Yanke Hukunci & Sa Hannu",
      signedLogTitle: "Rajistar Hukunce-hukunce masu Sa Hannu",
      certifiedCount: "tabbatattu",
      signedBy: "Sa hannun",
      reopen: "Sake buɗewa",
      viewDossier: "Duba Rahoto",
      editorialBoardEyebrow: "KWAMITIN EDITOCI",
      namedAccountability: "Nauyi mai Suna",
      overrideStandardTitle: "Ka'idar Gyara",
      overrideStandardBody:
        "Idan edita ya gyara sakamakon AI, ana adana duka biyun da dalilin gyaran a bayyane.",
    },
    methodology: {
      eyebrow: "TSARIN AIKI · KA'IDAR ISNAD A ZAMANIN YAU",
      heading: "Yadda tsarin Isnad ke jagorantar kowane rahoto.",
      intro:
        "Malamai sun shahara da binciken sarkar isar da labari (Isnad) da halayyar masu ruwaito shi. ESANAD Check yana amfani da wannan tsari don aikin jarida mai gaskiya da aminci.",
      scopeTitle: "Bayani:",
      scopeBody:
        "Ana amfani da kalmomin Isnad a matsayin tsarin nazarin tushen labaran jarida ne kawai, ba hukuncin ingancin Hadisi ba.",
      verifyNow: "Tantance Magana Yanzu",
      plateCaption: "Hoto na 2 — Kayan aikin bincike da tsofaffin rubuce-rubuce",
      pillarsEyebrow: "GINSHIKAN BINCIKE",
      pillarsHeading: "Ginshiƙai huɗu na binciken tushen labari",
      pillars: [
        {
          index: "01",
          term: "Isnad (Sarkar Isarwa)",
          modernParallel: "Tushen Labari na Zamani",
          description: "Bin diddigin magana har zuwa ainihin inda ta fara.",
        },
        {
          index: "02",
          term: "Ittisal vs Inqita'",
          modernParallel: "Gano Giɓin Tushe",
          description: "Sarka mai haɗuwa tana nuna tushe bayyananne; hoto mara tushe yana nuna giɓi.",
        },
        {
          index: "03",
          term: "'Adalah & Dabt",
          modernParallel: "Tantance Aminci da Daidaito",
          description: "Duba 'yancin kowace kafa da daidaiton lambobi da kalamanta.",
        },
        {
          index: "04",
          term: "Matn & Mutaba'at",
          modernParallel: "Tantance Abun Ciki",
          description: "Gwada maganar da bayanan hukuma da wasu tushe masu zaman kansu.",
        },
      ],
      scaleEyebrow: "MATSAYIN HUKUNCI",
      scaleHeading: "Ma'aunin Isnad mai matakai huɗu",
      charterEyebrow: "YARJEJENIYAR ƊAN ADAM",
      charterHeading: "AI yana saurin bincike; ɗan adam ne ke da alhakin hukunci.",
      charterBody:
        "Kowane rahoto yana raba sakamakon farko na AI da tabbatarwar edita ɗan adam.",
    },
    dossier: {
      backToArchive: "Koma Ajiya",
      backToReview: "Koma Teburin Duba",
      copyCitation: "Kwafi",
      citationCopied: "An Kwafi",
      exportMarkdown: "Fitar da Rahoto (.md)",
      printDossier: "Buga Rahoto",
      loggedPrefix: "An yi rajista",
      certifiedBannerTitle: "Hukuncin Edita Ɗan Adam:",
      signedOffBy: "Sa hannun",
      preliminaryBannerTitle: "Sakamakon Farko na AI — Ba a Tabbatar da Shi Ba:",
      preliminaryBannerBody:
        "An samar da wannan rahoto ta atomatik kuma yana jiran sa hannun edita ɗan adam.",
      journalisticVerdictLabel: "HUKUNCIN JARIDA NA ZAMANI",
      provenanceAssessmentLabel: "KIMANTAWAR ASALI (ISNAD)",
      chainLabel: "Sarka",
      confLabel: "Tabbaci",
      executiveSummary: "TAƘAITACCEN BAYANI",
      methodNoticeTitle: "Sanarwar Hanyar Aiki:",
      methodNoticeBody:
        "Kalmomin Isnad a nan tsarin binciken aikin jarida ne kawai, ba hukuncin addini na Hadisi ba.",
      section01Title: "01. Binciken Magana da Abun Ciki (Matn)",
      submittedEvidence: "HUJJOJIN DA AKA TURA",
      userProvidedUrl: "Hanyar haɗin da mai amfani ya bayar",
      attachedMedia: "FAYILOLIN DA AKA HAƊA",
      urlExtractedTitle: "An ciro bayanin labari",
      urlUnavailableTitle: "Ba a iya ciro bayanin link ɗin kai tsaye ba",
      mediaLimitationTitle: "Iyakar sarrafa fayil",
    },
    verdictLabels: {
      sahih: "Tabbatacce (Sahih)",
      hasan: "Mai Hujja (Hasan)",
      daif: "Mai Rauni (Da'if)",
      mawdu: "Ƙirƙirarre / Ƙarya (Mawdu')",
    },
    reviewStatusLabels: {
      pending_review: "Ana Jiran Duba",
      in_peer_review: "Ana Duba na Musamman",
      certified: "Ɗan Adam ya Tabbatar",
      amended: "An Gyara kuma An Tabbatar",
    },
    domains: {
      "Auto-Detect": "Gano da kanka",
      "Admissions & Exams": "Shiga & Jarabawa",
      "Scholarships & Aid": "Tallafin Karatu",
      "School Policies & Fees": "Dokoki & Kuɗin Makaranta",
      "Accreditation & Degrees": "Amincewa & Digiri",
      "Curriculum & Science": "Manhaja & Kimiyya",
      "Campus Safety & EdTech": "Tsaron Makaranta & Fasaha",
      "Public Policy": "Manufofin Jama'a",
      "Science & Health": "Kimiyya & Lafiya",
      "Historical & Quotes": "Tarihi & Zantuka",
      "Economics & Trade": "Tattalin Arziki",
      "Media & Viral": "Kafafen Yaɗa Labarai",
      Geopolitics: "Siyasar Duniya",
    },
  },

  yo: {
    nav: {
      verify: "Ṣe Àyẹ̀wò",
      archive: "Àkójọpọ̀",
      review: "Tábìlì Àyẹ̀wò",
      methodology: "Ìlànà",
      submitClaim: "Fi Ẹ̀sùn Ránṣẹ́",
      openMenu: "Ṣí àtòjọ",
      closeMenu: "Pa àtòjọ",
      selectLanguage: "Yan èdè",
      homeAria: "Ilé ESANAD Check",
    },
    footer: {
      tagline:
        "Ìṣàyẹ̀wò orísun ìròyìn tí a fún ní ìlànà Isnad àti àkójọpọ̀ àṣẹ olóòtú ènìyàn.",
    },
    intake: {
      eyebrow: "Tábìlì Ìṣàyẹ̀wò Onírúurú Ìròyìn",
      tagline: "Ààyè kan. Gbogbo ìpè. Ìṣàyẹ̀wò lórí ẹ̀rí.",
      heading: "Kí ni o fẹ́ ṣe àyẹ̀wò rẹ̀?",
      subheading:
        "Lẹ link kan, tẹ ìpè tàbí ọ̀rọ̀ kan, tàbí gbé àwòrán, fídíò tàbí ohùn sókè fún àyẹ̀wò tó dájú.",
      placeholder:
        "Tẹ ìpè, ọ̀rọ̀ sísọ, tàbí link ìròyìn — tàbí gbé àwòrán, fídíò, tàbí ohùn síbí...",
      attachTitle: "So fáìlì pọ̀ (àwòrán, fídíò, tàbí ohùn)",
      imageTitle: "Gbé àwòrán sókè",
      videoTitle: "Gbé fídíò sókè (a ó yọ àwòrán lára rẹ̀)",
      audioTitle: "Gbé àkọsílẹ̀ ohùn sókè",
      urlTitle: "Fi link orísun kún un",
      addUrl: "Fi kún un",
      urlPlaceholder: "https://apẹẹrẹ.org/iroyin",
      urlInvalidError: "Tẹ àdírẹ́sì ayélujára http(s) tó wúlò.",
      autoDetectHint: "Yóò dá ọ̀rọ̀, link, àwòrán, fídíò àti ohùn mọ̀ fúnra rẹ̀",
      detectedPrefix: "A ti rí",
      shortcutHint: "Ctrl + Enter láti ránṣẹ́",
      verifyButton: "Ṣàyẹ̀wò",
      verifyingButton: "Ń ṣàyẹ̀wò...",
      tryLabel: "Gbìyànjú:",
      dropTitle: "Ju àwòrán, fídíò, tàbí ohùn síbí",
      dropSubtitle: "Títí dé fáìlì 5 fún ẹ̀ẹ̀kan",
      processingFiles: "Ń ṣe àyẹ̀wò àti ìpèsè fáìlì...",
      errorHeading: "A kò lè parí àyẹ̀wò náà",
      caseCreatedTitle: "A ti dá àkọsílẹ̀ sílẹ̀ — àyẹ̀wò ń lọ lọ́wọ́",
      preliminaryNotice:
        "Àbájáde AI jẹ́ àyẹ̀wò àkọ́kọ́ nìkan; a ó rán an sí Tábìlì Àyẹ̀wò fún ìfọwọ́sí olóòtú ènìyàn.",
      detectedLinkPrefix: "Link tí a rí",
      autoDetectDomain: "Ìdámọ̀ aládàáṣe",
      inputTypeLabels: {
        text_claim: { label: "Ọ̀rọ̀ Ìpè", shortLabel: "Ọ̀rọ̀" },
        article_url: { label: "Link Ìròyìn", shortLabel: "URL" },
        image: { label: "Ẹ̀rí Àwòrán", shortLabel: "Àwòrán" },
        video: { label: "Fídíò", shortLabel: "Fídíò" },
        audio: { label: "Ohùn", shortLabel: "Ohùn" },
        mixed: { label: "Ẹ̀rí Alákòpọ̀", shortLabel: "Àkòpọ̀" },
      },
      stages: {
        text_claim: [
          "Pípín ọ̀rọ̀ sí apá tí a lè ṣàyẹ̀wò lọ́tọ̀ọ̀tọ̀",
          "Wíwá orísun lórí ayélujára àti àyẹ̀wò àwọn link",
          "Títọpa orísun ìròyìn láì ṣẹ̀dá èké",
          "Kíkọ ìròyìn àkọ́kọ́ fún àyẹ̀wò olóòtú ènìyàn",
        ],
        article_url: [
          "Gbígbà àkóónú àti àlàyé ìròyìn tó ṣí sílẹ̀",
          "Yíyọ àwọn ọ̀rọ̀ tí a lè ṣàyẹ̀wò jáde",
          "Wíwá orísun àti títọpa ìtànká ìròyìn",
          "Kíkọ ìròyìn àkọ́kọ́ fún àyẹ̀wò olóòtú ènìyàn",
        ],
        image: [
          "Àyẹ̀wò àwòrán àti ọ̀rọ̀ inú rẹ̀",
          "Yíyọ àwọn òtítọ́ tó ṣeé ṣàyẹ̀wò jáde",
          "Wíwá orísun àti àyẹ̀wò link",
          "Kíkọ ìròyìn àkọ́kọ́ fún àyẹ̀wò olóòtú ènìyàn",
        ],
        video: [
          "Àyẹ̀wò àwòrán tí a yọ látinú fídíò",
          "Ìdámọ̀ àwọn ìpè àti àmì orísun",
          "Wíwá orísun àti àyẹ̀wò link",
          "Kíkọ ìròyìn àkọ́kọ́ fún àyẹ̀wò olóòtú ènìyàn",
        ],
        audio: [
          "Àyẹ̀wò bí a ṣe lè kọ ohùn sílẹ̀",
          "Ìdámọ̀ àwọn gbólóhùn tó ṣeé ṣàyẹ̀wò",
          "Wíwá orísun àti títọpa ẹ̀rí",
          "Kíkọ ìròyìn àkọ́kọ́ fún àyẹ̀wò olóòtú ènìyàn",
        ],
        mixed: [
          "Ṣíṣe àyẹ̀wò gbogbo link, ọ̀rọ̀ àti fáìlì papọ̀",
          "Síso àwọn ẹ̀rí pọ̀ láti gbogbo ọ̀nà",
          "Wíwá orísun àti títọpa orísun ìròyìn",
          "Kíkọ ìròyìn àkọ́kọ́ fún àyẹ̀wò olóòtú ènìyàn",
        ],
      },
      stats: {
        publishedDossiers: "Ìròyìn tí a tẹ̀ jáde",
        humanCertified: "Ènìyàn ti fọwọ́ sí i",
        inReview: "Lábẹ́ àyẹ̀wò olóòtú",
        standardLabel: "Òṣùwọ̀n Àyẹ̀wò",
        standardValue: "Ìpele 4 Isnad",
      },
      recent: {
        eyebrow: "ÀWỌN ÀYẸ̀WÒ TUNTUN",
        heading: "Ṣàbẹ̀wò àwọn ìtọpa orísun tí a ti ṣàyẹ̀wò",
        browseArchive: "Wo Gbogbo Àkójọpọ̀",
        openDossier: "Ṣí Ìròyìn",
      },
    },
    archive: {
      eyebrow: "ÀKỌ́SÍLẸ̀ ÀYẸ̀WÒ FÚN GBOGBO ÈNÌYÀN",
      heading: "Àkójọpọ̀ Àwọn Ìròyìn Tí A Fọwọ́ Sí",
      subheading:
        "Gbogbo ìpè, ìtọpa orísun, àyẹ̀wò òtítọ́ orísun àti ìpinnu olóòtú ènìyàn ni a fi pamọ́ ní gbangba.",
      showingCount: (shown, total) => `Ń fi ${shown} hàn nínú ${total}`,
      searchPlaceholder: "Ṣe àwárí nípa ID, ìpè, tàbí àkọlé...",
      allVerdicts: "Gbogbo Ìdájọ́",
      allReviewStates: "Gbogbo Ipò",
      certifiedFilter: "A fọwọ́ sí / Ṣe àtúnṣe",
      needsReviewFilter: "Ń dúró / Lábẹ́ àyẹ̀wò",
      emptyTitle: "Kò sí ìròyìn tó bá àwárí rẹ mu",
      emptyBody: "Tú àwárí rẹ ṣe tàbí fi ìpè tuntun ránṣẹ́.",
      resetFilters: "Tún ṣètò",
      verifyNew: "Ṣàyẹ̀wò Ìpè Tuntun",
      provenanceLabel: "Orísun",
      nodesLabel: "ìsopọ̀",
      editorLabel: "Olóòtú",
      sourcesAudited: "orísun tí a ṣàyẹ̀wò",
      inspectReport: "Wo Ìròyìn Kíkún",
    },
    review: {
      eyebrow: "ÌṢÀKÓSO OLÓÒTÚ · TÁBÌLÌ ÌJÁBỌ̀",
      heading: "Tábìlì Àyẹ̀wò Àti Ìdáhùn Ènìyàn",
      subheading:
        "Ẹ̀rọ máa ń yára wá ẹ̀rí, àmọ́ kò sí ìdájọ́ ESANAD Check tí a máa fọwọ́ sí fún gbogbo ènìyàn láì jẹ́ pé olóòtú ènìyàn bọwọ́ lu ú.",
      inQueue: "Lórí ìlà",
      certifiedAmended: "Fọwọ́ sí / Àtúnṣe",
      awaitingTitle: "Ń Dúró De Ìfọwọ́sí Olóòtú",
      openCount: "ṣí sílẹ̀",
      queueClearTitle: "Ìlà àyẹ̀wò ti mọ́",
      queueClearBody: "Àwọn olóòtú ti ṣàyẹ̀wò àti fọwọ́ sí gbogbo ìròyìn.",
      preliminaryAiGrade: "Ìpele Àkọ́kọ́ AI",
      openQuestions: "ÀWỌN ÌBÉÈRÈ FÚN OLÓÒTÚ",
      inspectChain: "Wo Gbogbo Ìsopọ̀ & Orísun",
      adjudicateSignOff: "Pinnu & Bọwọ́ lu",
      signedLogTitle: "Àkọsílẹ̀ Àwọn Ìpinnu Tí A Fọwọ́ Sí",
      certifiedCount: "fọwọ́ sí",
      signedBy: "Tí ó bọwọ́ lu:",
      reopen: "Tún ṣí",
      viewDossier: "Wo Ìròyìn",
      editorialBoardEyebrow: "ÌGBÌMỌ̀ OLÓÒTÚ",
      namedAccountability: "Ìdáhùn Nípa Orúkọ",
      overrideStandardTitle: "Ìlànà Àtúnṣe",
      overrideStandardBody:
        "Nígbà tí olóòtú bá ṣe àtúnṣe sí ìpinnu AI, a máa ń fi méjèèjì pamọ́ ní gbangba.",
    },
    methodology: {
      eyebrow: "ÌLÀNÀ ÌMỌ̀ · ÒTÍTỌ́ FÚN ÀYẸ̀WÒ ÒDE-ÒNÍ",
      heading: "Bí ìlànà Isnad ṣe ń darí gbogbo ìròyìn àyẹ̀wò.",
      intro:
        "Fún ẹgbẹ̀rún ọdún ju bẹ́ẹ̀ lọ, àwọn onímọ̀ kọ̀ láti gba ìròyìn láì sí orísun tó dájú (Isnad). ESANAD Check lo ọ̀nà yìí fún ìṣàyẹ̀wò ìròyìn òde-òní.",
      scopeTitle: "Àkíyèsí:",
      scopeBody:
        "A ń lo àwọn ọ̀rọ̀ Isnad gẹ́gẹ́ bí ìlànà ìtọpa ìròyìn nìkan, kì í ṣe ìdájọ́ ẹ̀sìn lórí Hadíìsì.",
      verifyNow: "Ṣàyẹ̀wò Nísinsìnyí",
      plateCaption: "Àwòrán 2 — Àwọn ohun èlò ìṣàyẹ̀wò àti ìwé àtijọ́",
      pillarsEyebrow: "Ọ̀PÁ ÌṢÀKÓSO ÀYẸ̀WÒ",
      pillarsHeading: "Ọ̀pá mẹ́rin ti àyẹ̀wò orísun",
      pillars: [
        {
          index: "01",
          term: "Isnad (Ìsopọ̀ Orísun)",
          modernParallel: "Ìtọpa Orísun Lórí Ayélujára",
          description: "A máa ń tọpa ìròyìn padà sí orísun àkọ́kọ́ tó ṣeé fọkàn tán.",
        },
        {
          index: "02",
          term: "Ittisal vs Inqita'",
          modernParallel: "Rírí Àlàfo Orísun",
          description: "Ìsopọ̀ pípé fi orísun hàn kedere; àwòrán láì sí link fi àlàfo hàn.",
        },
        {
          index: "03",
          term: "'Adalah & Dabt",
          modernParallel: "Ìṣàyẹ̀wò Ìgbẹ́kẹ̀lé Orísun",
          description: "A máa ń ṣe àyẹ̀wò òmìnira àti òótọ́ nọ́mbà àti ọ̀rọ̀ orísun kọ̀ọ̀kan.",
        },
        {
          index: "04",
          term: "Matn & Mutaba'at",
          modernParallel: "Ìfẹsẹ̀múlẹ̀ Aládàáṣe",
          description: "A máa ń fi ọ̀rọ̀ ìpè wé àwọn àkọsílẹ̀ àkọ́kọ́ àti orísun mìíràn.",
        },
      ],
      scaleEyebrow: "ÌPÈLÈ ÌDÁJỌ́",
      scaleHeading: "Òṣùwọ̀n ìpele mẹ́rin ti Isnad",
      charterEyebrow: "ÀDÉHÙN ÌDÁHÙN ÈNÌYÀN",
      charterHeading: "AI ń ṣe ìwádìí kíákíá; ènìyàn ni ó ni ìdájọ́.",
      charterBody:
        "Gbogbo ìròyìn máa ń ya àyẹ̀wò àkọ́kọ́ AI sọ́tọ̀ sí ìfọwọ́sí olóòtú ènìyàn.",
    },
    dossier: {
      backToArchive: "Padà sí Àkójọpọ̀",
      backToReview: "Padà sí Tábìlì Àyẹ̀wò",
      copyCitation: "Da àkọsílẹ̀",
      citationCopied: "Ti da àkọsílẹ̀",
      exportMarkdown: "Gbé jáde (.md)",
      printDossier: "Tẹ̀ jáde",
      loggedPrefix: "Ti kọ sílẹ̀",
      certifiedBannerTitle: "Ìpinnu Olóòtú Ènìyàn:",
      signedOffBy: "Bọwọ́ lu nípasẹ̀",
      preliminaryBannerTitle: "Àyẹ̀wò Àkọ́kọ́ AI — Kò Tíì Gba Ìfọwọ́sí Ènìyàn:",
      preliminaryBannerBody:
        "Àbájáde yìí wá láti ọ̀dọ̀ AI ó sì ń dúró de ìfọwọ́sí olóòtú ènìyàn.",
      journalisticVerdictLabel: "ÌDÁJỌ́ ÌRÒYÌN ÒDE-ÒNÍ",
      provenanceAssessmentLabel: "ÀYẸ̀WÒ ORÍSUN (ISNAD)",
      chainLabel: "Ìsopọ̀",
      confLabel: "Ìdánilójú",
      executiveSummary: "ÀKÓPỌ̀ ÌRÒYÌN",
      methodNoticeTitle: "Àkíyèsí Ìlànà:",
      methodNoticeBody:
        "Àwọn ọ̀rọ̀ Isnad níbí jẹ́ ìlànà ìtọpa ìròyìn nìkan, kì í ṣe ìdájọ́ Hadíìsì.",
      section01Title: "01. Àyẹ̀wò Ọ̀rọ̀ àti Àkóónú (Matn)",
      submittedEvidence: "Ẹ̀RÍ TÍ A RÁNṢẸ́",
      userProvidedUrl: "Link orísun tí olùlò fi ránṣẹ́",
      attachedMedia: "FÁÌLÌ TÍ A SO PỌ̀",
      urlExtractedTitle: "A ti yọ àkóónú ìròyìn",
      urlUnavailableTitle: "A kò lè wọ link náà tààrà",
      mediaLimitationTitle: "Ààlà àyẹ̀wò fáìlì",
    },
    verdictLabels: {
      sahih: "Òtítọ́ Tó Dájú (Sahih)",
      hasan: "Tó Ní Ẹ̀rí (Hasan)",
      daif: "Aláìlágbára (Da'if)",
      mawdu: "Irọ́ / Àtọwọ́dá (Mawdu')",
    },
    reviewStatusLabels: {
      pending_review: "Ń dúró de àyẹ̀wò",
      in_peer_review: "Àyẹ̀wò ẹgbẹ́",
      certified: "Ènìyàn fọwọ́ sí",
      amended: "Ṣe àtúnṣe & Fọwọ́ sí",
    },
    domains: {
      "Auto-Detect": "Ìdámọ̀ aládàáṣe",
      "Admissions & Exams": "Ìgbàwọlé & Ìdánwò",
      "Scholarships & Aid": "Sikọ́láṣíìpù & Ìrànlọ́wọ́",
      "School Policies & Fees": "Ìlànà & Owó Ilé-ìwé",
      "Accreditation & Degrees": "Ìfọwọ́sí & Ìwé-ẹ̀rí",
      "Curriculum & Science": "Ẹ̀kọ́ & Sáyẹ́ǹsì",
      "Campus Safety & EdTech": "Ààbò Ọgbà & Ìmọ̀-ẹ̀rọ",
      "Public Policy": "Ìlànà Ìjọba",
      "Science & Health": "Sáyẹ́ǹsì & Ìlera",
      "Historical & Quotes": "Ìtàn & Ọ̀rọ̀",
      "Economics & Trade": "Ọrọ̀-Ajé",
      "Media & Viral": "Ìròyìn & Àwùjọ",
      Geopolitics: "Ìṣèlú Àgbáyé",
    },
  },

  ig: {
    nav: {
      verify: "Nyochaa Okwu",
      archive: "Ebe Nchekwa",
      review: "Oche Nyocha",
      methodology: "Ụzọ Ọrụ",
      submitClaim: "Zipu Okwu",
      openMenu: "Mepee menu",
      closeMenu: "Mechie menu",
      selectLanguage: "Họrọ asụsụ",
      homeAria: "Ụlọ ESANAD Check",
    },
    footer: {
      tagline:
        "Nyocha isi mmalite ozi n'ụdị Isnad na ebe nchekwa nke ndị nchịkọta akụkọ na-aza ajụjụ maka ya.",
    },
    intake: {
      eyebrow: "Oche Nyocha Ihe Ọmụma Dị Iche Iche",
      tagline: "Otu ebe. Okwu ọ bụla. Nyocha dabere na ihe akaebe.",
      heading: "Gịnị ka ị chọrọ ịnyocha?",
      subheading:
        "Tinye link, dee okwu, ma ọ bụ bulite foto, vidiyo ma ọ bụ ọdịyo maka nyocha ziri ezi.",
      placeholder:
        "Tinye okwu, nkwupụta, ma ọ bụ link akụkọ — ma ọ bụ wụnye foto, vidiyo ma ọ bụ ọdịyo...",
      attachTitle: "Tinye faịlụ (foto, vidiyo, ma ọ bụ ọdịyo)",
      imageTitle: "Bulite foto ma ọ bụ screenshot",
      videoTitle: "Bulite vidiyo (a ga-ewepụta foto site na ya)",
      audioTitle: "Bulite ndekọ olu",
      urlTitle: "Tinye link ntụaka",
      addUrl: "Tinye",
      urlPlaceholder: "https://example.org/akuko",
      urlInvalidError: "Tinye adreesị weebụ http(s) ziri ezi.",
      autoDetectHint: "Ọ na-amata ederede, link, foto, vidiyo na ọdịyo n'onwe ya",
      detectedPrefix: "Achọpụtara",
      shortcutHint: "Ctrl + Enter iji zipu",
      verifyButton: "Nyochaa",
      verifyingButton: "Na-enyocha...",
      tryLabel: "Nwalee:",
      dropTitle: "Wụnye foto, vidiyo ma ọ bụ ọdịyo ebe a",
      dropSubtitle: "Ruo faịlụ 5 maka otu nyocha",
      processingFiles: "Na-akwadebe nlele na ịlele ụdị faịlụ...",
      errorHeading: "Enweghị ike imecha nyocha ahụ",
      caseCreatedTitle: "Emepela akwụkwọ nyocha — ọrụ na-aga n'ihu",
      preliminaryNotice:
        "Nsonaazụ AI bụ nyocha mbụ naanị; a na-eziga ya na Oche Nyocha maka nkwado onye nchịkọta akụkọ.",
      detectedLinkPrefix: "Link achọpụtara",
      autoDetectDomain: "Chọpụta n'onwe ya",
      inputTypeLabels: {
        text_claim: { label: "Okwu Ederede", shortLabel: "Ederede" },
        article_url: { label: "Link Akụkọ", shortLabel: "URL" },
        image: { label: "Ihe Akaebe Foto", shortLabel: "Foto" },
        video: { label: "Vidiyo", shortLabel: "Vidiyo" },
        audio: { label: "Ọdịyo", shortLabel: "Ọdịyo" },
        mixed: { label: "Ihe Akaebe Ngwakọta", shortLabel: "Ngwakọta" },
      },
      stages: {
        text_claim: [
          "Ịkewa okwu ahụ n'ime akụkụ a ga-enyocha",
          "Ịchọ isi mmalite na ịlele link ntụaka",
          "Ịchọpụta usoro nnyefe ozi dabere na akaebe",
          "Ịkwadebe akụkọ mbụ maka nyocha onye nchịkọta akụkọ",
        ],
        article_url: [
          "Inweta ozi akụkọ ndị a na-enweta n'efu",
          "Iwepụta okwu a ga-enyocha site na ya",
          "Ịchọ isi mmalite na ịlele ebe o si bịa",
          "Ịkwadebe akụkọ mbụ maka nyocha onye nchịkọta akụkọ",
        ],
        image: [
          "Ileba anya n'ihe dị na foto na ederede dị n'ime ya",
          "Iwepụta eziokwu a ga-enyocha site na foto",
          "Ịchọ isi mmalite na ịlele link",
          "Ịkwadebe akụkọ mbụ maka nyocha onye nchịkọta akụkọ",
        ],
        video: [
          "Ileba anya na foto ndị ewepụtara na vidiyo",
          "Ịmata okwu na akara isi mmalite",
          "Ịchọ isi mmalite na ịlele link",
          "Ịkwadebe akụkọ mbụ maka nyocha onye nchịkọta akụkọ",
        ],
        audio: [
          "Ịlele ma a ga-edepụta olu ahụ n'ederede",
          "Ịmata okwu ndị a ga-enyocha",
          "Ịchọ isi mmalite na ịlele ebe o si bịa",
          "Ịkwadebe akụkọ mbụ maka nyocha onye nchịkọta akụkọ",
        ],
        mixed: [
          "Ịrụ ọrụ na link, ederede na faịlụ niile ọnụ",
          "Ijikọta okwu sitere n'ụdị akaebe niile",
          "Ịchọ isi mmalite na ịlele usoro akaebe",
          "Ịkwadebe akụkọ mbụ maka nyocha onye nchịkọta akụkọ",
        ],
      },
      stats: {
        publishedDossiers: "Akụkọ ebipụtara",
        humanCertified: "Nke mmadụ kwadoro",
        inReview: "Na nyocha ndị nchịkọta",
        standardLabel: "Ụkpụrụ Nyocha",
        standardValue: "Ọkwa 4 nke Isnad",
      },
      recent: {
        eyebrow: "AKỤKỌ NYOCHA ỌHỤRỤ",
        heading: "Lee usoro isi mmalite ozi enyochara",
        browseArchive: "Lee Ebe Nchekwa Niile",
        openDossier: "Mepee Akụkọ",
      },
    },
    archive: {
      eyebrow: "NDENYE NYOCHA ỌHA",
      heading: "Ebe Nchekwa Akụkọ Enyochara",
      subheading:
        "A na-echekwa okwu ọ bụla, usoro o si bịa, na mkpebi onye nchịkọta akụkọ n'ụzọ doro anya maka ọha mmadụ.",
      showingCount: (shown, total) => `Na-egosi ${shown} n'ime ${total}`,
      searchPlaceholder: "Chọọ site na ID, okwu, ma ọ bụ isiokwu...",
      allVerdicts: "Mkpebi Niile",
      allReviewStates: "Ọnọdụ Niile",
      certifiedFilter: "A kwadoro / Gbanwere",
      needsReviewFilter: "Na-eche / Na nyocha",
      emptyTitle: "Enweghị akụkọ kwekọrọ na ihe ị chọrọ",
      emptyBody: "Hichapụ ihe nzacha ma ọ bụ zipu okwu ọhụrụ ka enyochaa.",
      resetFilters: "Tọgharia",
      verifyNew: "Nyochaa Okwu Ọhụrụ",
      provenanceLabel: "Isi Mmalite",
      nodesLabel: "njikọ",
      editorLabel: "Onye Nchịkọta",
      sourcesAudited: "isi mmalite enyochara",
      inspectReport: "Lee Akụkọ Zuru Ezu",
    },
    review: {
      eyebrow: "ỌCHỊCHỊ NCHỊKỌTA · OCHE AKỤKỌ",
      heading: "Oche Nyocha na Ịza Ajụjụ Mmadụ",
      subheading:
        "AI na-enyere aka ịchọta ihe akaebe ngwa ngwa, mana onye nchịkọta akụkọ ga-enyocha ma bịanye aka tupu ekwupụta mkpebi ọha.",
      inQueue: "N'ahịrị",
      certifiedAmended: "Kwadoro / Gbanwere",
      awaitingTitle: "Na-eche Mbinye Aka Onye Nchịkọta",
      openCount: "meghere",
      queueClearTitle: "Ahịrị nyocha dị ọcha",
      queueClearBody: "Ndị nchịkọta akụkọ enyochala ma bịanye aka n'akụkọ niile.",
      preliminaryAiGrade: "Ọkwa Mbụ nke AI",
      openQuestions: "AJỤJỤ MAKA ONYE NCHỊKỌTA",
      inspectChain: "Lee Usoro & Isi Mmalite Niile",
      adjudicateSignOff: "Kpebie & Bịanye Aka",
      signedLogTitle: "Ndenye Mkpebi Ebinyere Aka",
      certifiedCount: "kwadoro",
      signedBy: "Onye bịanyere aka:",
      reopen: "Mepee ọzọ",
      viewDossier: "Lee Akụkọ",
      editorialBoardEyebrow: "NDỊ NCHỊKỌTA AKỤKỌ",
      namedAccountability: "Ọrụ Nwere Aha",
      overrideStandardTitle: "Ụkpụrụ Ndezigharị",
      overrideStandardBody:
        "Mgbe onye nchịkọta gbanwere mkpebi AI, a na-echekwa ha abụọ na ihe kpatara ya n'ihu ọha.",
    },
    methodology: {
      eyebrow: "ỤZỌ ỌRỤ · ỤKPỤRỤ ISNAD N'OGE UGBUA",
      heading: "Otu usoro Isnad si eduzi akụkọ nyocha ọ bụla.",
      intro:
        "Kemgbe ọtụtụ narị afọ, ndị ọkà mmụta ajụla ịnakwere akụkọ na-enweghị isi mmalite doro anya (Isnad). ESANAD Check na-eji usoro a n'ọrụ nta akụkọ.",
      scopeTitle: "Rịba ama:",
      scopeBody:
        "Okwu Isnad ebe a bụ usoro nyocha isi mmalite akụkọ naanị, ọ bụghị mkpebi okpukperechi nke Hadith.",
      verifyNow: "Nyochaa Okwu Ugbu a",
      plateCaption: "Foto 2 — Ngwaọrụ nyocha na akwụkwọ ochie",
      pillarsEyebrow: "OGIDI NYOCHA",
      pillarsHeading: "Ogidi anọ nke nyocha isi mmalite ozi",
      pillars: [
        {
          index: "01",
          term: "Isnad (Usoro Nnyefe)",
          modernParallel: "Isi Mmalite Ozi Dijitalụ",
          description: "Ịchọpụta ebe okwu si malite ruo na ndekọ mbụ ziri ezi.",
        },
        {
          index: "02",
          term: "Ittisal vs Inqita'",
          modernParallel: "Ịchọpụta Oghere",
          description: "Usoro jikọtara ọnụ na-egosi isi mmalite doro anya.",
        },
        {
          index: "03",
          term: "'Adalah & Dabt",
          modernParallel: "Nyocha Ntụkwasị Obi",
          description: "Ileba anya na nnwere onwe na izi ezi nke isi mmalite ọ bụla.",
        },
        {
          index: "04",
          term: "Matn & Mutaba'at",
          modernParallel: "Nnyocha Ihe Akaebe",
          description: "Itule okwu na ndekọ gọọmentị na isi mmalite ndị ọzọ nọọrọ onwe ha.",
        },
      ],
      scaleEyebrow: "ỌKWA MKPEBI",
      scaleHeading: "Ọkwa anọ nke Isnad",
      charterEyebrow: "NKWA MMADỤ",
      charterHeading: "AI na-eme nchọpụta ngwa ngwa; mmadụ nwe mkpebi.",
      charterBody:
        "Akụkọ ọ bụla na-ekewapụ nsonaazụ mbụ AI na nkwado onye nchịkọta akụkọ.",
    },
    dossier: {
      backToArchive: "Laghachi n'Ebe Nchekwa",
      backToReview: "Laghachi n'Oche Nyocha",
      copyCitation: "Detuo",
      citationCopied: "Edetuola",
      exportMarkdown: "Bupụ Akụkọ (.md)",
      printDossier: "Bipụta",
      loggedPrefix: "Edebere",
      certifiedBannerTitle: "Mkpebi Onye Nchịkọta Kwadoro:",
      signedOffBy: "Mbinye aka nke",
      preliminaryBannerTitle: "Nyocha Mbụ AI — Onye Mmadụ Akwadobeghị:",
      preliminaryBannerBody:
        "Nsonaazụ dị n'okpuru sitere na AI ma na-eche mbinye aka onye nchịkọta akụkọ.",
      journalisticVerdictLabel: "MKPEBI AKỤKỌ ỌHỤRỤ",
      provenanceAssessmentLabel: "NYOCHA ISI MMALITE (ISNAD)",
      chainLabel: "Njikọ",
      confLabel: "Ntụkwasị Obi",
      executiveSummary: "Nchịkọta Akụkọ",
      methodNoticeTitle: "Ọkwa Ụzọ Ọrụ:",
      methodNoticeBody:
        "A na-eji okwu Isnad ebe a dị ka ụkpụrụ nyocha akụkọ naanị, ọ bụghị mkpebi Hadith.",
      section01Title: "01. Nyocha Okwu na Ihe Dị N'ime Ya (Matn)",
      submittedEvidence: "IHE AKAEBE EZIPỤRỤ",
      userProvidedUrl: "Link ntụaka onye ọrụ nyere",
      attachedMedia: "FAỊLỤ ETINYERE",
      urlExtractedTitle: "Ewepụtara ọdịnaya akụkọ",
      urlUnavailableTitle: "Enweghị ike inweta ọdịnaya link a ozugbo",
      mediaLimitationTitle: "Mmachibido nyocha faịlụ",
    },
    verdictLabels: {
      sahih: "Eziokwu Ekwadoro (Sahih)",
      hasan: "Nwere Akaebe (Hasan)",
      daif: "Adighị Ike (Da'if)",
      mawdu: "Ụgha / Arụrụ Arụ (Mawdu')",
    },
    reviewStatusLabels: {
      pending_review: "Na-eche Nyocha",
      in_peer_review: "Na Nyocha Ndị Ọrụ",
      certified: "Mmadụ Kwadoro",
      amended: "Gbanwere ma Kwado",
    },
    domains: {
      "Auto-Detect": "Chọpụta n'onwe ya",
      "Admissions & Exams": "Nbanye & Ule",
      "Scholarships & Aid": "Scholarship & Enyemaka",
      "School Policies & Fees": "Iwu & Ụgwọ Ụlọ Akwụkwọ",
      "Accreditation & Degrees": "Nkwado & Asambodo",
      "Curriculum & Science": "Usoro Ọmụmụ & Sayensị",
      "Campus Safety & EdTech": "Nchekwa & Nkà na Ụzụ",
      "Public Policy": "Iwu Ọha",
      "Science & Health": "Sayensị & Ahụike",
      "Historical & Quotes": "Akụkọ Ihe Mere Eme",
      "Economics & Trade": "Akụ na Ụba",
      "Media & Viral": "Mgbasa Ozi",
      Geopolitics: "Ndọrọ Ndọrọ Ụwa",
    },
  },
};
