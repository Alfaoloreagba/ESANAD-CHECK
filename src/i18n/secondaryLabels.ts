import type { VerdictGrade } from "../types/esanad";
import type { LanguageCode } from "./languages";

export interface SecondaryLabels {
  howItWorks: Array<{ step: string; title: string; body: string }>;
  footer: {
    privacy: string;
    terms: string;
    corrections: string;
    transparency: string;
    signIn: string;
    myAccount: string;
    adminConsole: string;
  };
  topBar: {
    signIn: string;
    signOut: string;
    myAccount: string;
    admin: string;
    adminConsole: string;
    signInCreate: string;
    verified: string;
    unverified: string;
  };
  verdictDescriptions: Record<VerdictGrade, string>;
  verdictShortLabels: Record<VerdictGrade, string>;
  archive: {
    allCategories: string;
    sortNewest: string;
    sortReviewed: string;
    sortConfidence: string;
    sortLabel: string;
  };
  educationCard: {
    eyebrow: string;
    academicSession: string;
    officialPortal: string;
    openPortal: string;
    redFlagsTitle: string;
    riskHigh: string;
    riskModerate: string;
    riskLow: string;
    shareHeading: string;
    shareWhatsApp: string;
    shareX: string;
    shareFacebook: string;
  };
  educationSamples: Array<{ label: string; text: string }>;
  report: {
    section02Title: string;
    section03Title: string;
    section04Title: string;
    jump02: string;
    jump03: string;
    jump04: string;
    jump05: string;
    jump06: string;
    reportSections: string;
    humanAccountability: string;
    signInToCrossCheck: string;
  };
  auth: {
    signIn: string;
    createAccount: string;
    signInWithEmail: string;
    backToSignIn: string;
  };
  adminTabs: {
    overview: string;
    dossiers: string;
    corrections: string;
    team: string;
    settings: string;
    audit: string;
  };
  policyTabs: {
    privacy: string;
    terms: string;
    corrections: string;
    transparency: string;
    backToVerify: string;
    contactHeading: string;
    contactBody: string;
  };
  transparencyHighlights: {
    eyebrow: string;
    heading: string;
    items: Array<{ title: string; body: string }>;
  };
}

export const SECONDARY_LABELS: Record<LanguageCode, SecondaryLabels> = {
  en: {
    howItWorks: [
      {
        step: "01",
        title: "Submit an education claim",
        body: "Paste a scholarship link, exam notice, school circular, screenshot, video, or voice note.",
      },
      {
        step: "02",
        title: "Verify official records",
        body: "We cross-check exam boards, ministries, universities, and trusted research, and flag scam signals.",
      },
      {
        step: "03",
        title: "Human editor signs off",
        body: "Every automated check stays preliminary until a named editor reviews and approves it.",
      },
    ],
    footer: {
      privacy: "Privacy",
      terms: "Terms",
      corrections: "Corrections",
      transparency: "Transparency",
      signIn: "Sign In",
      myAccount: "My Account",
      adminConsole: "Admin Console",
    },
    topBar: {
      signIn: "Sign In",
      signOut: "Sign Out",
      myAccount: "My Account",
      admin: "Admin",
      adminConsole: "Admin Console",
      signInCreate: "Sign In / Create Account",
      verified: "Verified",
      unverified: "Unverified",
    },
    verdictDescriptions: {
      sahih:
        "Complete, unbroken chain of reliable, independent sources leading back to an official record with no major defects.",
      hasan:
        "Supported by credible reporting and a mostly clear source path, though a minor link or precision gap remains.",
      daif:
        "Missing source links, unverified origin, or conflicting evidence prevent independent confirmation.",
      mawdu:
        "Official records directly contradict the claim, or its supposed origin and portal links are fabricated.",
    },
    verdictShortLabels: {
      sahih: "Verified (Sahih)",
      hasan: "Supported (Hasan)",
      daif: "Weak (Da'if)",
      mawdu: "Fabricated (Mawdu')",
    },
    archive: {
      allCategories: "All Topics",
      sortNewest: "Newest First",
      sortReviewed: "Recently Reviewed",
      sortConfidence: "Highest Confidence",
      sortLabel: "Sort reports",
    },
    educationCard: {
      eyebrow: "Education Verification & Safety",
      academicSession: "Academic Session",
      officialPortal: "Official Source to Confirm",
      openPortal: "Visit Official Portal",
      redFlagsTitle: "Scam / Misinformation Red Flags",
      riskHigh: "High scam risk",
      riskModerate: "Caution advised",
      riskLow: "Verify officially before acting",
      shareHeading: "Share This Fact-Check",
      shareWhatsApp: "WhatsApp",
      shareX: "Share on X",
      shareFacebook: "Facebook",
    },
    educationSamples: [
      {
        label: "Scholarship notice",
        text: "Urgent: Federal Government opens 2026/2027 student scholarship portal offering ₦250,000 grants — pay a processing fee before Friday to secure a slot.",
      },
      {
        label: "Exam date claim",
        text: "WAEC and JAMB have postponed all 2026 national examinations nationwide by two months due to a circular from the Ministry of Education.",
      },
      {
        label: "University policy",
        text: "UNESCO reports that sub-Saharan Africa still faces a multi-million teacher shortage needed to achieve universal primary and secondary education by 2030.",
      },
    ],
    report: {
      section02Title: "02. Chain of Transmission (Isnad)",
      section03Title: "03. Source Credibility Assessment",
      section04Title: "04. Cross-Checked Evidence (Mutaba'at)",
      jump02: "Chain of Transmission",
      jump03: "Source Credibility Assessment",
      jump04: "Cross-Checked Evidence",
      jump05: "Review & Sign Off",
      jump06: "Audit History",
      reportSections: "Report Sections",
      humanAccountability: "Human Accountability",
      signInToCrossCheck: "Please sign in to run a targeted live cross-check.",
    },
    auth: {
      signIn: "Sign In",
      createAccount: "Create Account",
      signInWithEmail: "Sign In with Email",
      backToSignIn: "Back to Sign In",
    },
    adminTabs: {
      overview: "Overview",
      dossiers: "Reports & Queue",
      corrections: "Corrections & Tips",
      team: "Users & Roles",
      settings: "Site Settings",
      audit: "Audit Log",
    },
    policyTabs: {
      privacy: "Privacy Policy",
      terms: "Terms of Use",
      corrections: "Corrections & Contact",
      transparency: "Transparency & Funding",
      backToVerify: "Back to Verify Claim",
      contactHeading: "Contact the editorial desk",
      contactBody: "Send corrections, campus rumor tips, privacy inquiries, or press questions directly to our team.",
    },
    transparencyHighlights: {
      eyebrow: "Editorial Independence",
      heading: "Non-Partisanship, Funding & Source Standards",
      items: [
        {
          title: "Funding & Ownership",
          body: "ESANAD Check operates independently. Any institutional grant, sponsorship, or partnership is disclosed publicly and never grants editorial control over verdicts.",
        },
        {
          title: "Non-Partisanship",
          body: "Editors apply the exact same evidence rubric to government ministries, exam boards, universities, student unions, and viral social accounts.",
        },
        {
          title: "Primary Education Sources",
          body: "We prioritize official circulars, accredited university registries, exam-board portals, UNESCO/UNICEF data, and peer-reviewed research over blogs or forwarded messages.",
        },
      ],
    },
  },
  ar: {
    howItWorks: [
      {
        step: "01",
        title: "أرسل ادعاءً تعليمياً",
        body: "الصق رابط منحة أو إعلان امتحان أو تعميماً مدرسياً أو لقطة شاشة أو مقطعاً صوتياً.",
      },
      {
        step: "02",
        title: "تحقق من السجلات الرسمية",
        body: "نفحص هيئات الامتحانات والوزارات والجامعات والأبحاث الموثوقة ونكشف علامات الاحتيال.",
      },
      {
        step: "03",
        title: "اعتماد محرر بشري",
        body: "يبقى كل فحص آلي أولياً إلى أن يتحقق منه محرر بالاسم ويعتمده.",
      },
    ],
    footer: {
      privacy: "الخصوصية",
      terms: "الشروط",
      corrections: "التصحيحات",
      transparency: "الشفافية",
      signIn: "تسجيل الدخول",
      myAccount: "حسابي",
      adminConsole: "لوحة الإدارة",
    },
    topBar: {
      signIn: "تسجيل الدخول",
      signOut: "تسجيل الخروج",
      myAccount: "حسابي",
      admin: "الإدارة",
      adminConsole: "لوحة الإدارة",
      signInCreate: "تسجيل الدخول / إنشاء حساب",
      verified: "موثّق",
      unverified: "غير موثّق",
    },
    verdictDescriptions: {
      sahih: "سلسلة متصلة وموثوقة من مصادر مستقلة تعود إلى سجل رسمي دون علل جوهرية.",
      hasan: "مدعوم بتقارير موثوقة ومسار مصادر واضح غالباً مع فجوة طفيفة في الدقة أو الاتصال.",
      daif: "روابط مفقودة أو مصدر غير موثق أو أدلة متضاربة تمنع التحقق المستقل.",
      mawdu: "السجلات الرسمية تنفي الادعاء مباشرة أو يتضح أن مصدره وروابطه مختلقة.",
    },
    verdictShortLabels: {
      sahih: "موثّق (صحيح)",
      hasan: "مدعوم (حسن)",
      daif: "ضعيف (ضعيف)",
      mawdu: "مختلق (موضوع)",
    },
    archive: {
      allCategories: "جميع المواضيع",
      sortNewest: "الأحدث أولاً",
      sortReviewed: "الأحدث مراجعة",
      sortConfidence: "الأعلى ثقة",
      sortLabel: "ترتيب التقارير",
    },
    educationCard: {
      eyebrow: "التحقق التعليمي والسلامة",
      academicSession: "العام الدراسي",
      officialPortal: "المصدر الرسمي للتأكد",
      openPortal: "زيارة البوابة الرسمية",
      redFlagsTitle: "مؤشرات الاحتيال أو التضليل",
      riskHigh: "خطر احتيال مرتفع",
      riskModerate: "يُنصح بالحذر",
      riskLow: "تحقق رسمياً قبل التقديم",
      shareHeading: "مشاركة هذا التحقق",
      shareWhatsApp: "واتساب",
      shareX: "مشاركة على X",
      shareFacebook: "فيسبوك",
    },
    educationSamples: [
      {
        label: "إعلان منحة",
        text: "عاجل: إعلان منحة دراسية حكومية للعام 2026/2027 تطلب دفع رسوم معالجة قبل يوم الجمعة لضمان المقعد.",
      },
      {
        label: "موعد امتحان",
        text: "تأجيل جميع الامتحانات الوطنية لعام 2026 لمدة شهرين بموجب تعميم صادر عن وزارة التعليم.",
      },
      {
        label: "تقرير تعليمي",
        text: "تشير اليونسكو إلى أن إفريقيا جنوب الصحراء لا تزال تواجه نقصاً بملايين المعلمين لتحقيق التعليم الشامل بحلول 2030.",
      },
    ],
    report: {
      section02Title: "02. سلسلة النقل (الإسناد)",
      section03Title: "03. تقييم مصداقية المصادر",
      section04Title: "04. الأدلة المتقاطعة (المتابعات)",
      jump02: "سلسلة النقل",
      jump03: "تقييم المصادر",
      jump04: "الأدلة المتقاطعة",
      jump05: "المراجعة والاعتماد",
      jump06: "سجل التدقيق",
      reportSections: "أقسام التقرير",
      humanAccountability: "المساءلة البشرية",
      signInToCrossCheck: "يرجى تسجيل الدخول لإجراء فحص متقاطع مباشر.",
    },
    auth: {
      signIn: "تسجيل الدخول",
      createAccount: "إنشاء حساب",
      signInWithEmail: "الدخول بالبريد الإلكتروني",
      backToSignIn: "العودة لتسجيل الدخول",
    },
    adminTabs: {
      overview: "نظرة عامة",
      dossiers: "التقارير والطابور",
      corrections: "التصحيحات والبلاغات",
      team: "المستخدمون والأدوار",
      settings: "إعدادات الموقع",
      audit: "سجل التدقيق",
    },
    policyTabs: {
      privacy: "سياسة الخصوصية",
      terms: "شروط الاستخدام",
      corrections: "التصحيحات والتواصل",
      transparency: "الشفافية والتمويل",
      backToVerify: "العودة للتحقق",
      contactHeading: "تواصل مع هيئة التحرير",
      contactBody: "أرسل التصحيحات أو بلاغات الشائعات المدرسية أو استفسارات الخصوصية مباشرة إلى فريقنا.",
    },
    transparencyHighlights: {
      eyebrow: "الاستقلالية التحريرية",
      heading: "الحياد والتمويل ومعايير المصادر",
      items: [
        {
          title: "التمويل والملكية",
          body: "تعمل منصة ESANAD Check باستقلالية تامة، ويُفصح علناً عن أي منحة أو شراكة دون منح أي جهة تدخلاً تحريرياً.",
        },
        {
          title: "الحياد والموضوعية",
          body: "نطبق نفس معيار الأدلة على الوزارات وهيئات الامتحانات والجامعات والمنشورات المتداولة.",
        },
        {
          title: "المصادر التعليمية الأولية",
          body: "نعطي الأولوية للتعاميم الرسمية وبوابات الامتحانات وبيانات اليونسكو واليونيسف والأبحاث المحكّمة.",
        },
      ],
    },
  },
  fr: {
    howItWorks: [
      {
        step: "01",
        title: "Soumettre une info éducative",
        body: "Collez un lien de bourse, une circulaire d'examen, une capture d'écran, vidéo ou note vocale.",
      },
      {
        step: "02",
        title: "Vérifier les archives officielles",
        body: "Nous recoupont ministères, jurys d'examen, universités et recherches, et détectons les arnaques.",
      },
      {
        step: "03",
        title: "Validation par un éditeur",
        body: "Chaque analyse automatisée reste préliminaire jusqu'à la signature d'un rédacteur identifié.",
      },
    ],
    footer: {
      privacy: "Confidentialité",
      terms: "Conditions",
      corrections: "Corrections",
      transparency: "Transparence",
      signIn: "Connexion",
      myAccount: "Mon compte",
      adminConsole: "Console admin",
    },
    topBar: {
      signIn: "Connexion",
      signOut: "Déconnexion",
      myAccount: "Mon compte",
      admin: "Admin",
      adminConsole: "Console admin",
      signInCreate: "Connexion / Créer un compte",
      verified: "Vérifié",
      unverified: "Non vérifié",
    },
    verdictDescriptions: {
      sahih: "Chaîne complète et ininterrompue de sources fiables remontant à un document officiel.",
      hasan: "Étayé par des sources crédibles avec un cheminement majoritairement clair mais une lacune mineure.",
      daif: "Maillons manquants, origine non vérifiée ou éléments contradictoires empêchant la confirmation.",
      mawdu: "Les documents officiels contredisent directement l'affirmation ou ses liens sont fabriqués.",
    },
    verdictShortLabels: {
      sahih: "Vérifié (Sahih)",
      hasan: "Étayé (Hasan)",
      daif: "Faible (Da'if)",
      mawdu: "Fabriqué (Mawdu')",
    },
    archive: {
      allCategories: "Tous les sujets",
      sortNewest: "Plus récents",
      sortReviewed: "Récemment révisés",
      sortConfidence: "Plus forte confiance",
      sortLabel: "Trier les rapports",
    },
    educationCard: {
      eyebrow: "Vérification Éducation & Sécurité",
      academicSession: "Année académique",
      officialPortal: "Portail officiel à consulter",
      openPortal: "Ouvrir le portail officiel",
      redFlagsTitle: "Signaux d'arnaque ou d'intox",
      riskHigh: "Risque d'arnaque élevé",
      riskModerate: "Prudence recommandée",
      riskLow: "Vérifier sur le site officiel",
      shareHeading: "Partager cette vérification",
      shareWhatsApp: "WhatsApp",
      shareX: "Partager sur X",
      shareFacebook: "Facebook",
    },
    educationSamples: [
      {
        label: "Avis de bourse",
        text: "Urgent : Un portail de bourses étudiantes 2026/2027 demande des frais de dossier avant vendredi pour garantir une place.",
      },
      {
        label: "Calendrier d'examen",
        text: "Les examens nationaux 2026 sont reportés de deux mois selon une circulaire attribuée au ministère de l'Éducation.",
      },
      {
        label: "Politique éducative",
        text: "L'UNESCO estime que l'Afrique subsaharienne manque encore de millions d'enseignants pour atteindre l'éducation universelle d'ici 2030.",
      },
    ],
    report: {
      section02Title: "02. Chaîne de transmission (Isnad)",
      section03Title: "03. Crédibilité des sources",
      section04Title: "04. Preuves recoupées (Mutaba'at)",
      jump02: "Chaîne de transmission",
      jump03: "Crédibilité des sources",
      jump04: "Preuves recoupées",
      jump05: "Révision et signature",
      jump06: "Historique d'audit",
      reportSections: "Sections du rapport",
      humanAccountability: "Responsabilité humaine",
      signInToCrossCheck: "Veuillez vous connecter pour lancer une vérification ciblée.",
    },
    auth: {
      signIn: "Connexion",
      createAccount: "Créer un compte",
      signInWithEmail: "Connexion par e-mail",
      backToSignIn: "Retour à la connexion",
    },
    adminTabs: {
      overview: "Aperçu",
      dossiers: "Rapports et file",
      corrections: "Corrections & Signalements",
      team: "Utilisateurs et rôles",
      settings: "Paramètres du site",
      audit: "Journal d'audit",
    },
    policyTabs: {
      privacy: "Confidentialité",
      terms: "Conditions",
      corrections: "Corrections & Contact",
      transparency: "Transparence & Financement",
      backToVerify: "Retour à la vérification",
      contactHeading: "Contacter la rédaction",
      contactBody: "Envoyez corrections, signalements de rumeurs scolaires ou questions de confidentialité à notre équipe.",
    },
    transparencyHighlights: {
      eyebrow: "Indépendance éditoriale",
      heading: "Impartialité, financement et sources",
      items: [
        {
          title: "Financement et propriété",
          body: "ESANAD Check fonctionne de manière indépendante. Toute subvention ou partenariat est publié sans influence éditoriale.",
        },
        {
          title: "Impartialité",
          body: "La même grille de preuves s'applique aux ministères, jurys d'examen, universités et publications virales.",
        },
        {
          title: "Sources éducatives primaires",
          body: "Nous privilégions les circulaires officielles, portails universitaires, UNESCO/UNICEF et revues scientifiques.",
        },
      ],
    },
  },
  ha: {
    howItWorks: [
      {
        step: "01",
        title: "Aika da'awar ilimi",
        body: "Manna hanyar tallafin karatu, sanarwar jarabawa, takardar makaranta, hoto ko sautin murya.",
      },
      {
        step: "02",
        title: "Binciki sahihan bayanai",
        body: "Muna duba hukumomin jarabawa, ma'aikatu, jami'o'i da bincike tare da gano alamun zamba.",
      },
      {
        step: "03",
        title: "Edita ya sa hannu",
        body: "Kowane binciken na'ura na farko ne har sai editan da aka ambata sunansa ya tabbatar da shi.",
      },
    ],
    footer: {
      privacy: "Sirri",
      terms: "Sharuɗɗa",
      corrections: "Gyara",
      transparency: "Gaskiya",
      signIn: "Shiga",
      myAccount: "Asusu na",
      adminConsole: "Kwamandan Admin",
    },
    topBar: {
      signIn: "Shiga",
      signOut: "Fita",
      myAccount: "Asusu na",
      admin: "Admin",
      adminConsole: "Kwamandan Admin",
      signInCreate: "Shiga / Buɗe Asusu",
      verified: "An tabbatar",
      unverified: "Ba a tabbatar ba",
    },
    verdictDescriptions: {
      sahih: "Cikakkiyar sarkar majiyoyi masu zaman kansu da suka haɗu zuwa tushen hukuma ba tare da matsala ba.",
      hasan: "Ana samun goyon baya daga majiyoyi masu inganci duk da ƙaramar giɓi a daidaito ko haɗi.",
      daif: "Rashin cikakken haɗin majiya, tushen da ba a tabbatar ba ko shaidun da suka ci karo sun hana tabbatarwa.",
      mawdu: "Tushen hukuma sun karyata da'awar kai tsaye ko kuma an ƙirƙiri hanyoyin ta da gangan.",
    },
    verdictShortLabels: {
      sahih: "Sahih (An tabbatar)",
      hasan: "Hasan (Mai goyon baya)",
      daif: "Da'if (Raunana)",
      mawdu: "Mawdu' (Ƙirƙira)",
    },
    archive: {
      allCategories: "Duk Batutuwa",
      sortNewest: "Mafi Sabo",
      sortReviewed: "Na Baya-bayan Nan",
      sortConfidence: "Mafi Tabbaci",
      sortLabel: "Jera rahotanni",
    },
    educationCard: {
      eyebrow: "Tabbatar da Ilimi da Tsaro",
      academicSession: "Zangon Karatu",
      officialPortal: "Shafin Hukuma don Tabbatarwa",
      openPortal: "Bude Shafin Hukuma",
      redFlagsTitle: "Alamun Zamba ko Ƙarya",
      riskHigh: "Babban haɗarin zamba",
      riskModerate: "Yi hattara",
      riskLow: "Tabbatar a shafin hukuma",
      shareHeading: "Raba Wannan Bincike",
      shareWhatsApp: "WhatsApp",
      shareX: "Raba a X",
      shareFacebook: "Facebook",
    },
    educationSamples: [
      {
        label: "Tallafin karatu",
        text: "Gaggawa: Gwamnati ta buɗe tallafin karatu na 2026/2027 — a biya kuɗin aiki kafin ranar Juma'a don samun gurbi.",
      },
      {
        label: "Ranar jarabawa",
        text: "An ɗage duk jarabawar WAEC da JAMB ta 2026 na tsawon watanni biyu bisa wata takarda daga Ma'aikatar Ilimi.",
      },
      {
        label: "Rahoton ilimi",
        text: "UNESCO ta ruwaito cewa yankin Saharar Afirka yana buƙatar miliyoyin malamai domin cimma ilimin bai-ɗaya zuwa 2030.",
      },
    ],
    report: {
      section02Title: "02. Sarkar Ruwaitowa (Isnad)",
      section03Title: "03. Kimanta Amincin Majiyoyi",
      section04Title: "04. Shaidun da Aka Daidaita (Mutaba'at)",
      jump02: "Sarkar Ruwaitowa",
      jump03: "Kimanta Majiyoyi",
      jump04: "Shaidun Daidaitawa",
      jump05: "Duba da Sa Hannu",
      jump06: "Tarihin Bincike",
      reportSections: "Sassan Rahoto",
      humanAccountability: "Alhakin Edita",
      signInToCrossCheck: "Da fatan za a shiga don gudanar da bincike na musamman.",
    },
    auth: {
      signIn: "Shiga",
      createAccount: "Buɗe Asusu",
      signInWithEmail: "Shiga da Imel",
      backToSignIn: "Koma Shiga",
    },
    adminTabs: {
      overview: "Taƙaice",
      dossiers: "Rahotanni da Layi",
      corrections: "Gyara da Bayanai",
      team: "Masu Amfani da Matsayi",
      settings: "Saitunan Shafi",
      audit: "Tarihin Ayyuka",
    },
    policyTabs: {
      privacy: "Sirri",
      terms: "Sharuɗɗa",
      corrections: "Gyara da Tuntuɓa",
      transparency: "Gaskiya da Kuɗaɗe",
      backToVerify: "Koma Bincike",
      contactHeading: "Tuntuɓi Ƙungiyar Edita",
      contactBody: "Aika gyare-gyare, jita-jitar makaranta ko tambayoyin sirri kai tsaye zuwa ga ƙungiyarmu.",
    },
    transparencyHighlights: {
      eyebrow: "Cin Gashin Kan Edita",
      heading: "Adalci, Kuɗaɗe da Ka'idojin Majiya",
      items: [
        {
          title: "Kuɗaɗe da Mallaka",
          body: "ESANAD Check tana aiki da kanta. Duk wani tallafi ko haɗin gwiwa ana bayyana shi a fili ba tare da katsalandan ba.",
        },
        {
          title: "Rashin Nuna Bambanci",
          body: "Muna amfani da ma'auni guda ga ma'aikatu, hukumomin jarabawa, jami'o'i da saƙonnin kafafen sadarwa.",
        },
        {
          title: "Sahihan Majiyoyin Ilimi",
          body: "Muna fifita takardun hukuma, shafukan jarabawa, bayanan UNESCO/UNICEF da binciken kimiyya.",
        },
      ],
    },
  },
  yo: {
    howItWorks: [
      {
        step: "01",
        title: "Fi ẹ̀sùn ẹ̀kọ́ ránṣẹ́",
        body: "Lẹ ìjápọ̀ sikọ́láṣíìpù, ìfilọ̀ ìdánwò, ìwé ilé-ìwé, àwòrán ojú-ìbòjú tàbí ohùn sí ibi kan.",
      },
      {
        step: "02",
        title: "Ṣàyẹ̀wò àkọsílẹ̀ ìjọba",
        body: "A ṣàyẹ̀wò àjọ ìdánwò, ilé-iṣẹ́ ẹ̀kọ́, yunifásítì àti ìwádìí, a sì tọ́ka àmì jìbìtì.",
      },
      {
        step: "03",
        title: "Olóòtú á fọwọ́ sí i",
        body: "Gbogbo àyẹ̀wò ẹ̀rọ jẹ́ ti ìbẹ̀rẹ̀ títí olóòtú kan tí a dárúkọ á fi fọwọ́ sí i.",
      },
    ],
    footer: {
      privacy: "Àṣírí",
      terms: "Àwọn Òfin",
      corrections: "Àtúnṣe",
      transparency: "Ìṣòótọ́",
      signIn: "Wọlé",
      myAccount: "Àkọọ́lẹ̀ mi",
      adminConsole: "Ìṣàkóso",
    },
    topBar: {
      signIn: "Wọlé",
      signOut: "Jáde",
      myAccount: "Àkọọ́lẹ̀ mi",
      admin: "Ìṣàkóso",
      adminConsole: "Ìṣàkóso",
      signInCreate: "Wọlé / Ṣẹ̀dá Àkọọ́lẹ̀",
      verified: "Ti fìdí rẹ̀ múlẹ̀",
      unverified: "Kò tíì fìdí múlẹ̀",
    },
    verdictDescriptions: {
      sahih: "Ìtọ́ka orísun tó pé, tó ṣeé gbẹ́kẹ̀lé tí kò já láti orísun ìjọba láìní àbùkù pàtàkì.",
      hasan: "Orísun tó ṣeé gbẹ́kẹ̀lé ṣe àtìlẹ́yìn rẹ̀, bí ó tilẹ̀ jẹ́ pé àlàfo kékeré kan ṣì wà.",
      daif: "Àwọn ìjápọ̀ tó sọnù, orísun tí a kò fìdí rẹ̀ múlẹ̀ tàbí ẹ̀rí tó tako ara wọn dènà ìdánilójú.",
      mawdu: "Àkọsílẹ̀ ìjọba tako ẹ̀sùn náà tààrà tàbí àwọn ìjápọ̀ rẹ̀ jẹ́ àfọwọ́ṣe.",
    },
    verdictShortLabels: {
      sahih: "Sahih (Ìjẹ́rìí)",
      hasan: "Hasan (Àtìlẹ́yìn)",
      daif: "Da'if (Aláìlágbára)",
      mawdu: "Mawdu' (Ìtàn-irọ́)",
    },
    archive: {
      allCategories: "Gbogbo Kókó",
      sortNewest: "Tuntun Àkọ́kọ́",
      sortReviewed: "Àyẹ̀wò Àìpẹ́",
      sortConfidence: "Ìdánilójú Tó Ga",
      sortLabel: "Tò àwọn ìròyìn",
    },
    educationCard: {
      eyebrow: "Àyẹ̀wò Ẹ̀kọ́ & Ààbò",
      academicSession: "Sáà Ẹ̀kọ́",
      officialPortal: "Ojú-òpó Ìjọba fún Ìfìdí",
      openPortal: "Ṣí Ojú-òpó Ìjọba",
      redFlagsTitle: "Àmì Jìbìtì tàbí Ìròyìn Irọ́",
      riskHigh: "Ewu jìbìtì tó ga",
      riskModerate: "Ṣọ́ra",
      riskLow: "Ṣàyẹ̀wò ní ojú-òpó ìjọba",
      shareHeading: "Pín Àyẹ̀wò Yìí",
      shareWhatsApp: "WhatsApp",
      shareX: "Pín lórí X",
      shareFacebook: "Facebook",
    },
    educationSamples: [
      {
        label: "Ìkéde sikọ́láṣíìpù",
        text: "Pàjáwìrì: Ìjọba ti ṣí ojú-òpó sikọ́láṣíìpù 2026/2027 — san owó ìforúkọsílẹ̀ kí ọjọ́ Ẹtì tó parí.",
      },
      {
        label: "Ọjọ́ ìdánwò",
        text: "WAEC àti JAMB ti sun gbogbo ìdánwò 2026 síwájú fún oṣù méjì gẹ́gẹ́ bí ìwé ilé-iṣẹ́ ẹ̀kọ́.",
      },
      {
        label: "Ìròyìn ẹ̀kọ́",
        text: "UNESCO sọ pé Áfíríkà gúúsù Sahara ṣì nílò ọ̀pọ̀ mílíọ̀nù olùkọ́ láti dé ẹ̀kọ́ gbogboogbò ní 2030.",
      },
    ],
    report: {
      section02Title: "02. Ẹ̀wọ̀n Ìtànkálẹ̀ (Isnad)",
      section03Title: "03. Ìwọ̀n Ìgbẹ́kẹ̀lé Orísun",
      section04Title: "04. Ẹ̀rí Àbájáde Àyẹ̀wò (Mutaba'at)",
      jump02: "Ẹ̀wọ̀n Ìtànkálẹ̀",
      jump03: "Ìwọ̀n Orísun",
      jump04: "Ẹ̀rí Àyẹ̀wò",
      jump05: "Àyẹ̀wò & Ìfọwọ́sí",
      jump06: "Ìtàn Àyẹ̀wò",
      reportSections: "Àwọn Abala Ìròyìn",
      humanAccountability: "Ojúṣe Olóòtú",
      signInToCrossCheck: "Jọ̀wọ́ wọlé láti ṣe àyẹ̀wò kíkún lórí kókó yìí.",
    },
    auth: {
      signIn: "Wọlé",
      createAccount: "Ṣẹ̀dá Àkọọ́lẹ̀",
      signInWithEmail: "Wọlé pẹ̀lú Ímeèlì",
      backToSignIn: "Padà sí Ìwọlé",
    },
    adminTabs: {
      overview: "Àkópọ̀",
      dossiers: "Ìròyìn & Ìlà",
      corrections: "Àtúnṣe & Ìròyìn",
      team: "Àwọn Olùlò & Ipa",
      settings: "Ètò Ojú-òpó",
      audit: "Àkọsílẹ̀ Ìṣe",
    },
    policyTabs: {
      privacy: "Àṣírí",
      terms: "Àwọn Òfin",
      corrections: "Àtúnṣe & Ìbánisọ̀rọ̀",
      transparency: "Ìṣòótọ́ & Owó",
      backToVerify: "Padà sí Àyẹ̀wò",
      contactHeading: "Kàn sí Ẹgbẹ́ Olóòtú",
      contactBody: "Fi àtúnṣe, àhesọ ilé-ìwé tàbí ìbéèrè àṣírí ránṣẹ́ tààrà sí ẹgbẹ́ wa.",
    },
    transparencyHighlights: {
      eyebrow: "Òmìnira Olóòtú",
      heading: "Àìṣègbé, Ìnáwó & Ìlànà Orísun",
      items: [
        {
          title: "Ìnáwó & Nini",
          body: "ESANAD Check ń ṣiṣẹ́ ní òmìnira. A máa ń sọ àtìlẹ́yìn owó tàbí àjọṣepọ̀ ní gbangba láìní ìdàrúdàpọ̀ èdè.",
        },
        {
          title: "Àìṣègbé",
          body: "A lo ìwọ̀n ẹ̀rí kan náà fún ilé-iṣẹ́ ìjọba, àjọ ìdánwò, yunifásítì àti ìròyìn àwùjọ.",
        },
        {
          title: "Orísun Ẹ̀kọ́ Àkọ́kọ́",
          body: "A kọ́kọ́ lo ìwé ìjọba, ojú-òpó ìdánwò, dátà UNESCO/UNICEF àti ìwádìí onímọ̀.",
        },
      ],
    },
  },
  ig: {
    howItWorks: [
      {
        step: "01",
        title: "Zipụ nkwupụta agụmakwụkwọ",
        body: "Debe njikọ scholarship, ọkwa ule, akwụkwọ ụlọ akwụkwọ, foto ihuenyo ma ọ bụ ndekọ olu.",
      },
      {
        step: "02",
        title: "Lelee ndekọ gọọmentị",
        body: "Anyị na-enyocha ụlọ ọrụ ule, ministri, mahadum na nyocha, ma gosi akara wayo.",
      },
      {
        step: "03",
        title: "Onye nchịkọta akụkọ kwadoro",
        body: "Nyocha ọ bụla nke kọmputa bụ nke mbụ ruo mgbe onye nchịkọta akụkọ nwere aha kwadoro ya.",
      },
    ],
    footer: {
      privacy: "Nzuzo",
      terms: "Usoro",
      corrections: "Mmezi",
      transparency: "Nghọta",
      signIn: "Banye",
      myAccount: "Akaụntụ m",
      adminConsole: "Njikwa Admin",
    },
    topBar: {
      signIn: "Banye",
      signOut: "Pụọ",
      myAccount: "Akaụntụ m",
      admin: "Admin",
      adminConsole: "Njikwa Admin",
      signInCreate: "Banye / Mepụta Akaụntụ",
      verified: "Ekwenyere",
      unverified: "Ekwenyebeghị",
    },
    verdictDescriptions: {
      sahih: "Usoro isi mmalite zuru ezu nke na-alaghachi na ndekọ gọọmentị na-enweghị nnukwu ntụpọ.",
      hasan: "Isi mmalite a pụrụ ịtụkwasị obi kwadoro ya, n'agbanyeghị obere oghere n'izizi.",
      daif: "Njikọ efuru, isi mmalite a na-ekwenyebeghị ma ọ bụ ihe akaebe na-emegiderịta onwe ha egbochiri nkwenye.",
      mawdu: "Ndekọ gọọmentị na-agbagha nkwupụta ahụ kpọmkwem ma ọ bụ a rụpụtara njikọ ya n'ụgha.",
    },
    verdictShortLabels: {
      sahih: "Sahih (Ekwenyere)",
      hasan: "Hasan (Akwadoro)",
      daif: "Da'if (Adịghị ike)",
      mawdu: "Mawdu' (Ụgha)",
    },
    archive: {
      allCategories: "Isiokwu Niile",
      sortNewest: "Kacha Ọhụrụ",
      sortReviewed: "Nyocha Nso Nso A",
      sortConfidence: "Ntụkwasị Obi Kacha Elu",
      sortLabel: "Hazie akụkọ",
    },
    educationCard: {
      eyebrow: "Nyocha Agụmakwụkwọ & Nchekwa",
      academicSession: "Oge Agụmakwụkwọ",
      officialPortal: "Saịtị Gọọmentị Maka Nkwenye",
      openPortal: "Gaa Saịtị Gọọmentị",
      redFlagsTitle: "Akara Wayo ma ọ bụ Asịrị",
      riskHigh: "Nnukwu ihe ize ndụ wayo",
      riskModerate: "Kpachara anya",
      riskLow: "Kwenye na saịtị gọọmentị",
      shareHeading: "Kekọrịta Nyocha A",
      shareWhatsApp: "WhatsApp",
      shareX: "Kekọrịta na X",
      shareFacebook: "Facebook",
    },
    educationSamples: [
      {
        label: "Ọkwa scholarship",
        text: "Ọsọ ọsọ: Gọọmentị emepeela saịtị scholarship 2026/2027 — kwụọ ụgwọ nhazi tupu Fraịdee ka ị nweta ohere.",
      },
      {
        label: "Ụbọchị ule",
        text: "WAEC na JAMB eyigharịala ule niile nke 2026 ọnwa abụọ site n'akwụkwọ ozi nke Ministri Agụmakwụkwọ.",
      },
      {
        label: "Akụkọ agụmakwụkwọ",
        text: "UNESCO na-egosi na Africa nọ n'okpuru Sahara ka chọrọ ọtụtụ nde ndị nkuzi tupu 2030.",
      },
    ],
    report: {
      section02Title: "02. Usoro Mbufe (Isnad)",
      section03Title: "03. Ntụle Ntụkwasị Obi Isi Mmalite",
      section04Title: "04. Ihe Akaebe A Nyochaara (Mutaba'at)",
      jump02: "Usoro Mbufe",
      jump03: "Ntụle Isi Mmalite",
      jump04: "Ihe Akaebe",
      jump05: "Nyocha na Nkwado",
      jump06: "Akụkọ Nyocha",
      reportSections: "Akụkụ Akụkọ",
      humanAccountability: "Ọrụ Onye Nchịkọta",
      signInToCrossCheck: "Biko banye ka ị mee nyocha pụrụ iche na nke a.",
    },
    auth: {
      signIn: "Banye",
      createAccount: "Mepụta Akaụntụ",
      signInWithEmail: "Banye na Email",
      backToSignIn: "Laghachi na Nbanye",
    },
    adminTabs: {
      overview: "Nchịkọta",
      dossiers: "Akụkọ na Ahịrị",
      corrections: "Mmezi na Ntụnye",
      team: "Ndị Ọrụ na Ọrụ",
      settings: "Ntọala Saịtị",
      audit: "Ndekọ Nyocha",
    },
    policyTabs: {
      privacy: "Nzuzo",
      terms: "Usoro",
      corrections: "Mmezi na Kọntaktị",
      transparency: "Nghọta na Ego",
      backToVerify: "Laghachi na Nyocha",
      contactHeading: "Kpọtụrụ Ndị Nchịkọta Akụkọ",
      contactBody: "Zipụ mmezi, asịrị ụlọ akwụkwọ ma ọ bụ ajụjụ nzuzo ozugbo na ndị otu anyị.",
    },
    transparencyHighlights: {
      eyebrow: "Nnwere Onwe Nchịkọta",
      heading: "Enweghị Mmasị, Ego & Ụkpụrụ Isi Mmalite",
      items: [
        {
          title: "Ego & Nwe",
          body: "ESANAD Check na-arụ ọrụ n'onwe ya. A na-ekwupụta onyinye ma ọ bụ mmekọrịta ọ bụla n'ihu ọha.",
        },
        {
          title: "Enweghị Mmasị",
          body: "Anyị na-etinye otu ụkpụrụ ihe akaebe maka ministri, ụlọ ọrụ ule, mahadum na mgbasa ozi.",
        },
        {
          title: "Isi Mmalite Agụmakwụkwọ",
          body: "Anyị na-ebute akwụkwọ gọọmentị, saịtị ule, data UNESCO/UNICEF na nyocha sayensị ụzọ.",
        },
      ],
    },
  },
};
