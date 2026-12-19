import type { VerificationDossier } from "../types/esanad";

export const EDITORIAL_IMAGES = {
  heroArchive: "/src/assets/images/hero_archival_manuscript_1797606500808.jpg",
  methodologyPlate: "/src/assets/images/methodology_lineage_plate_1797606500722.jpg",
  reviewerNadia: "/src/assets/images/reviewer_nadia_portrait_1797606499889.jpg",
  reviewerTariq: "/src/assets/images/reviewer_tariq_portrait_1797606503273.jpg",
} as const;

export const SAMPLE_CLAIMS_FOR_INTAKE = [
  {
    label: "Historical Attribution",
    domain: "Historical & Quotes",
    claim:
      "The University of al-Qarawiyyin in Fez, Morocco, founded in 859 CE by Fatima al-Fihri, is recognized by UNESCO as the oldest continually operating degree-granting university in the world.",
    sourceUrl: "https://whc.unesco.org/en/list/170/",
  },
  {
    label: "Viral Misattribution",
    domain: "Media & Viral",
    claim:
      "Albert Einstein once warned that if honeybees disappeared off the surface of the globe, humanity would have only four years left to live.",
    sourceUrl: "",
  },
  {
    label: "Science & Energy Data",
    domain: "Science & Health",
    claim:
      "The James Webb Space Telescope captured its first deep-field infrared image of galaxy cluster SMACS 0723 in July 2022.",
    sourceUrl: "https://science.nasa.gov/mission/webb/",
  },
  {
    label: "Unverified Health Claim",
    domain: "Science & Health",
    claim:
      "A 2025 clinical study in Switzerland proved that drinking warm saltwater every morning reverses Type 2 diabetes within 30 days without medication.",
    sourceUrl: "",
  },
];

export const SEED_DOSSIERS: VerificationDossier[] = [
  {
    id: "dossier-0412",
    accessionNumber: "ESN-2026-0412",
    submittedAt: "2026-12-12T09:15:00Z",
    claimText:
      "The University of al-Qarawiyyin in Fez, founded in 859 CE by Fatima al-Fihri, is recognized by UNESCO and Guinness World Records as the oldest continually operating degree-granting institution of higher learning.",
    submittedSourceUrl: "https://whc.unesco.org/en/list/170/",
    headline:
      "UNESCO and Historical Chronicles Confirm Al-Qarawiyyin's 859 CE Founding and Continuous Operation",
    category: "Historical & Quotes",
    verdictGrade: "sahih",
    verdictLabel: "Verified (Sahih)",
    confidenceScore: 95,
    journalisticVerdict: {
      rating: "true",
      label: "True",
      rationale:
        "UNESCO World Heritage records and Guinness World Records both confirm the 859 CE founding attribution and continuous-operation designation for al-Qarawiyyin.",
    },
    provenanceAssessment: {
      grade: "sahih",
      label: "Verified (Sahih)",
      chainCompleteness: "partial",
      rationale:
        "Traces back to Ibn Abi Zar's 1326 CE chronicle and two independent modern institutional registries; the submitted public relay carries no separate origin link.",
    },
    claimBreakdown: [
      {
        id: "p-412-1",
        proposition: "The University of al-Qarawiyyin in Fez was founded in 859 CE by Fatima al-Fihri.",
        rating: "mostly_true",
        ratingLabel: "Mostly True",
        evidenceSummary:
          "Widely accepted based on the 14th-century chronicle Rawd al-Qirtas (1326 CE); historians note the original 859 CE foundation began as a mosque-madrasa that evolved into a modern state university.",
        supportingSources: ["UNESCO World Heritage Centre", "Encyclopaedia Britannica"],
        verifiedUrls: [
          { url: "https://whc.unesco.org/en/list/170/", origin: "user_provided" },
        ],
      },
      {
        id: "p-412-2",
        proposition: "UNESCO and Guinness World Records recognize it as the oldest continually operating degree-granting institution.",
        rating: "true",
        ratingLabel: "True",
        evidenceSummary:
          "Both institutional registries explicitly document al-Qarawiyyin with this designation in their published archival entries.",
        supportingSources: ["UNESCO World Heritage Centre", "Guinness World Records"],
        verifiedUrls: [
          { url: "https://whc.unesco.org/en/list/170/", origin: "user_provided" },
          {
            url: "https://www.guinnessworldrecords.com/world-records/oldest-university",
            origin: "verified_citation",
          },
        ],
      },
    ],
    urlValidation: {
      verifiedCitationUrls: 5,
      userProvidedUrls: 1,
      unverifiedUrlsRemoved: 0,
      removedUrlsSample: [],
    },
    executiveSummary:
      "The claim traces through an unbroken scholarly and institutional chain from the 14th-century Fez chronicle Rawd al-Qirtas to formal UNESCO World Heritage documentation and Guinness World Records. While modern historians debate the exact date when the mosque-madrasa formalized degree-like ijazah charters, UNESCO's recognition of its 859 CE founding and continuous educational operation is directly verifiable.",
    matnAnalysis: {
      coreAssertion:
        "Al-Qarawiyyin in Fez was founded in 859 CE by Fatima al-Fihri and is officially recognized by UNESCO and Guinness World Records as the oldest continuously operating degree-granting university.",
      verifiedRecord:
        "UNESCO's Medina of Fez World Heritage listing and Guinness World Records explicitly credit al-Qarawiyyin (founded 859 CE) with this institutional designation, resting on medieval North African historiography led by Ibn Abi Zar (1326 CE).",
      textualDistortions: [],
      contextNotes:
        "Academic historians distinguish between the 859 CE founding as a congregational mosque-school and its formal integration into Morocco's state university system in 1963; the claim accurately frames the statement around UNESCO and Guinness recognition.",
    },
    isnadChain: [
      {
        id: "l-412-1",
        order: 1,
        stage: "Primary Origin (Asl)",
        transmitter: "Ibn Abi Zar — Rawd al-Qirtas Chronicle",
        role: "14th-Century Marinid Historian",
        date: "1326 CE",
        locationOrMedium: "Fez Manuscript Archive",
        linkStatus: "muttasil",
        adalahRating: "High",
        dabtRating: "Moderate",
        summary:
          "Earliest surviving comprehensive chronicle recording Fatima al-Fihri's endowment of the al-Qarawiyyin mosque in Ramadan 245 AH (859 CE).",
        evidenceBasis: "Referenced in UNESCO's Medina of Fez World Heritage documentation.",
        relationshipVerified: true,
        citationUrl: "https://whc.unesco.org/en/list/170/",
        urlStatus: "user_provided",
      },
      {
        id: "l-412-2",
        order: 2,
        stage: "Institutional Archive",
        transmitter: "UNESCO World Heritage Centre",
        role: "Intergovernmental Cultural Registry",
        date: "1981-10-26",
        locationOrMedium: "Medina of Fez Dossier No. 170",
        linkStatus: "muttasil",
        adalahRating: "High",
        dabtRating: "High",
        summary:
          "Formally inscribed the Medina of Fez and cited al-Qarawiyyin as the oldest university in the world in continuous educational operation.",
        evidenceBasis: "Directly verified against official UNESCO World Heritage Centre inscription page.",
        relationshipVerified: true,
        citationUrl: "https://whc.unesco.org/en/list/170/",
        urlStatus: "user_provided",
      },
      {
        id: "l-412-3",
        order: 3,
        stage: "Institutional Archive",
        transmitter: "Guinness World Records Archival Verification",
        role: "Global Reference Registry",
        date: "2016-06-14",
        locationOrMedium: "Official Registry Record",
        linkStatus: "muttasil",
        adalahRating: "High",
        dabtRating: "High",
        summary:
          "Independent archival entry confirming al-Qarawiyyin as the oldest existing and continually operating educational institution issuing academic qualifications.",
        evidenceBasis: "Directly confirmed on the Guinness World Records official registry entry.",
        relationshipVerified: true,
        citationUrl:
          "https://www.guinnessworldrecords.com/world-records/oldest-university",
        urlStatus: "verified_citation",
      },
      {
        id: "l-412-4",
        order: 4,
        stage: "Wire / Journalistic Relay",
        transmitter: "Submitted Public Statement",
        role: "Circulating Educational Summary",
        date: "2026-12-12",
        locationOrMedium: "Direct Claim Submission",
        linkStatus: "unverified",
        adalahRating: "Unknown",
        dabtRating: "High",
        summary:
          "Accurately reproduces both the 859 CE date and the exact institutional attributions to UNESCO and Guinness World Records without embellishment.",
        evidenceBasis: "User-submitted statement; matches cited institutional wording with no separate external URL.",
        relationshipVerified: false,
        citationUrl: "",
        urlStatus: "none",
      },
    ],
    sourceAssessments: [
      {
        id: "s-412-1",
        name: "UNESCO World Heritage Centre — Medina of Fez",
        url: "https://whc.unesco.org/en/list/170/",
        urlStatus: "user_provided",
        sourceType: "Official Registry",
        independence: 95,
        precision: 92,
        primaryAccess: 94,
        transparency: 96,
        corroboration: 95,
        stance: "Corroborates",
        notes: "Authoritative international heritage inscription directly documenting al-Qarawiyyin's founding and lineage.",
        criteriaBasis: {
          independence: "Intergovernmental UN cultural body with formal multilateral review.",
          precision: "Distinguishes historical foundation year (859 CE) from heritage inscription record.",
          primaryAccess: "Directly archives state nomination dossiers and conservation evaluations.",
          transparency: "Publicly accessible dossier number, dates, and inscription criteria.",
          corroboration: "Aligns with Guinness World Records and Britannica historical summaries.",
        },
      },
      {
        id: "s-412-2",
        name: "Guinness World Records",
        url: "https://www.guinnessworldrecords.com/world-records/oldest-university",
        urlStatus: "verified_citation",
        sourceType: "Official Registry",
        independence: 88,
        precision: 90,
        primaryAccess: 85,
        transparency: 87,
        corroboration: 92,
        stance: "Corroborates",
        notes: "Maintains the verified global record explicitly cited in the submitted claim.",
        criteriaBasis: {
          independence: "Independent commercial reference registry without institutional affiliation to Fez.",
          precision: "Explicitly frames the qualification around continuous operation.",
          primaryAccess: "Relies on secondary scholarly and archival documentation rather than original manuscripts.",
          transparency: "Published public record page citing institutional criteria.",
          corroboration: "Corroborates UNESCO's continuous-operation characterization.",
        },
      },
      {
        id: "s-412-3",
        name: "Encyclopaedia Britannica — Al-Qarawiyyin",
        url: "https://www.britannica.com/topic/al-Qarawiyyin",
        urlStatus: "verified_citation",
        sourceType: "Peer-Reviewed Study",
        independence: 92,
        precision: 91,
        primaryAccess: 84,
        transparency: 90,
        corroboration: 93,
        stance: "Contextualizes",
        notes: "Confirms the 859 CE founding and adds historiographical context regarding medieval ijazah certification.",
        criteriaBasis: {
          independence: "Editorially reviewed encyclopedia with academic contributors.",
          precision: "Notes scholarly debate over modern university vs. classical ijazah terminology.",
          primaryAccess: "Synthesizes peer-reviewed medieval North African historiography.",
          transparency: "Named editors, revision timestamps, and bibliographic notes.",
          corroboration: "Consistent with UNESCO and North African chronicle dates.",
        },
      },
    ],
    evidenceCrossChecks: [
      {
        id: "e-412-1",
        kind: "corroboration",
        title: "UNESCO Inscription Confirms Founding Date & Status",
        detail:
          "UNESCO's official brief on the Medina of Fez identifies al-Qarawiyyin, founded in 859 CE, as one of the principal spiritual and educational centres of the historic Islamic world and the oldest continuously operating university.",
        sourceName: "UNESCO World Heritage Centre",
        sourceUrl: "https://whc.unesco.org/en/list/170/",
        date: "1981 (Updated 2024)",
      },
      {
        id: "e-412-2",
        kind: "context",
        title: "Historiographical Nuance on Modern University Terminology",
        detail:
          "Historians of medieval education note that institutional degrees evolved gradually from personal scholarly authorizations (ijazat), while affirming unbroken teaching on the site since the 9th century.",
        sourceName: "Encyclopaedia Britannica",
        sourceUrl: "https://www.britannica.com/topic/al-Qarawiyyin",
        date: "2024",
      },
    ],
    defectsIdentified: [],
    humanReviewQuestions: [
      "Confirm UNESCO citation still reflects current wording on the Medina of Fez registry page.",
      "Verify whether historiographical nuance around the term 'university' is clearly noted without undermining the verified attribution.",
    ],
    groundedCitations: [
      { url: "https://whc.unesco.org/en/list/170/", title: "UNESCO — Medina of Fez" },
      {
        url: "https://www.guinnessworldrecords.com/world-records/oldest-university",
        title: "Guinness World Records — Oldest University",
      },
    ],
    humanReview: {
      status: "certified",
      assignedEditor: "Dr. Nadia Al-Mansoor",
      editorTitle: "Senior Verification Editor",
      editorPortrait: EDITORIAL_IMAGES.reviewerNadia,
      reviewedAt: "2026-12-12T14:40:00Z",
      editorialNotes:
        "Primary registry records inspected directly. Attribution is exact and contextual nuance on classical ijazah charters is transparently documented. Certified as Sahih.",
      verdictOverridden: false,
      originalAiVerdict: "sahih",
      checklist: {
        primarySourceInspected: true,
        chainGapsConfirmed: true,
        sourceIndependenceAudited: true,
        verbatimQuotesVerified: true,
      },
    },
    auditTrail: [
      {
        id: "a-412-1",
        timestamp: "2026-12-12T09:15:00Z",
        actor: "ESANAD Verification Engine",
        actorRole: "Automated Isnad Analysis",
        action: "Initial Chain Trace & Evidence Synthesis",
        rationale:
          "Traced claim across 4 connected links to UNESCO registry and medieval chronicle; recommended Sahih (95% confidence).",
        verdictAtStep: "sahih",
      },
      {
        id: "a-412-2",
        timestamp: "2026-12-12T14:40:00Z",
        actor: "Dr. Nadia Al-Mansoor",
        actorRole: "Senior Verification Editor",
        action: "Certified & Published",
        rationale:
          "Directly inspected UNESCO dossier No. 170 and Guinness registry wording. Approved for public archive.",
        verdictAtStep: "sahih",
      },
    ],
  },
  {
    id: "dossier-0415",
    accessionNumber: "ESN-2026-0415",
    submittedAt: "2026-12-14T11:22:00Z",
    claimText:
      "Albert Einstein warned: 'If the bee disappeared off the surface of the globe, then man would only have four years of life left. No more bees, no more pollination, no more plants, no more animals, no more man.'",
    headline:
      "Viral 'Four Years Without Bees' Quote Has No Record in Einstein's Archives and Originated in a 1994 Pamphlet",
    category: "Historical & Quotes",
    verdictGrade: "mawdu",
    verdictLabel: "Fabricated / False (Mawdu')",
    confidenceScore: 98,
    journalisticVerdict: {
      rating: "false",
      label: "False",
      rationale:
        "No manuscript, letter, lecture, or interview in the Albert Einstein Archives supports this quotation, and the literal four-year extinction claim is also scientifically unsupported.",
    },
    provenanceAssessment: {
      grade: "mawdu",
      label: "Fabricated / False (Mawdu')",
      chainCompleteness: "incomplete",
      rationale:
        "A 39-year posthumous rupture separates Einstein's death in 1955 from the earliest known print attribution in a 1994 Brussels protest pamphlet.",
    },
    claimBreakdown: [
      {
        id: "p-415-1",
        proposition: "Albert Einstein issued the 'four years left to live' warning about honeybees.",
        rating: "false",
        ratingLabel: "False",
        evidenceSummary:
          "Archival investigators and the Albert Einstein Archives found zero matching documents prior to Einstein's death in 1955.",
        supportingSources: ["Quote Investigator", "Snopes Fact-Check Archive"],
        verifiedUrls: [
          {
            url: "https://quoteinvestigator.com/2013/08/27/einstein-bees/",
            origin: "verified_citation",
          },
          {
            url: "https://www.snopes.com/fact-check/einstein-on-bees/",
            origin: "verified_citation",
          },
        ],
      },
      {
        id: "p-415-2",
        proposition: "Humanity would survive only four years if honeybees disappeared.",
        rating: "false",
        ratingLabel: "False",
        evidenceSummary:
          "Staple cereal grains including wheat, rice, and maize are wind-pollinated, contradicting the literal four-year extinction forecast despite serious biodiversity risks.",
        supportingSources: ["Snopes Fact-Check Archive"],
        verifiedUrls: [
          {
            url: "https://www.snopes.com/fact-check/einstein-on-bees/",
            origin: "verified_citation",
          },
        ],
      },
    ],
    urlValidation: {
      verifiedCitationUrls: 5,
      userProvidedUrls: 0,
      unverifiedUrlsRemoved: 0,
      removedUrlsSample: [],
    },
    executiveSummary:
      "The quotation attributed to Albert Einstein exhibits a complete break in transmission (Inqita') spanning nearly four decades after Einstein's death in 1955. Archival audits by the Albert Einstein Archives at Hebrew University and quote historians trace its earliest printed attribution to a 1994 European beekeepers' demonstration pamphlet in Brussels.",
    matnAnalysis: {
      coreAssertion:
        "Albert Einstein authored or delivered the quoted warning that humanity would survive only four years after the extinction of bees.",
      verifiedRecord:
        "Neither the Collected Papers of Albert Einstein nor the Albert Einstein Archives contain any manuscript, letter, lecture, or interview matching this quote. Earlier 1941–1965 agricultural journals attributed a similar remark to Maurice Maeterlinck or anonymous apiculturists.",
      textualDistortions: [
        "Posthumous misattribution (Tadlis / False Attribution) grafting Einstein's name onto an ecological slogan 39 years after his death.",
        "Ecological exaggeration: staple cereal crops (wheat, rice, corn) are wind-pollinated, contradicting the literal four-year extinction claim.",
      ],
      contextNotes:
        "Pollinator decline poses a genuine threat to global agricultural biodiversity and nutrition, even though the Einstein quotation itself is demonstrably apocryphal.",
    },
    isnadChain: [
      {
        id: "l-415-1",
        order: 1,
        stage: "Primary Origin (Asl)",
        transmitter: "Albert Einstein Archives (1879–1955)",
        role: "Authoritative Personal Papers",
        date: "1955-04-18",
        locationOrMedium: "Hebrew University / Princeton Archive",
        linkStatus: "munqati",
        adalahRating: "High",
        dabtRating: "High",
        summary:
          "Complete absence of any bee-extinction remark across Einstein's digitized letters, speeches, and notebooks prior to his death in 1955.",
        evidenceBasis: "Archival absence documented by Quote Investigator and Albert Einstein Archives.",
        relationshipVerified: false,
        citationUrl: "https://quoteinvestigator.com/2013/08/27/einstein-bees/",
        urlStatus: "verified_citation",
      },
      {
        id: "l-415-2",
        order: 2,
        stage: "Commentary / Secondary",
        transmitter: "UNAF Beekeepers' Protest Pamphlet",
        role: "French Apicultural Trade Leaflet",
        date: "1994-01-20",
        locationOrMedium: "Brussels Protest Handout",
        linkStatus: "mudallas",
        adalahRating: "Low",
        dabtRating: "Low",
        summary:
          "Earliest documented print appearance attaching Einstein's name to the four-year bee warning without citing any publication, date, or source work.",
        evidenceBasis: "Identified in historical periodical tracing with no primary citation to Einstein.",
        relationshipVerified: false,
        citationUrl: "https://quoteinvestigator.com/2013/08/27/einstein-bees/",
        urlStatus: "verified_citation",
      },
      {
        id: "l-415-3",
        order: 3,
        stage: "Wire / Journalistic Relay",
        transmitter: "International News Columns & Documentary Features",
        role: "Uncritical Secondary Repetition",
        date: "2007-2012",
        locationOrMedium: "Print & Broadcast Media",
        linkStatus: "munqati",
        adalahRating: "Moderate",
        dabtRating: "Low",
        summary:
          "Repeated widely during coverage of Colony Collapse Disorder without tracing back to primary Einstein correspondence.",
        evidenceBasis: "Documented secondary circulation lacking primary archival attribution.",
        relationshipVerified: false,
        citationUrl: "https://www.snopes.com/fact-check/einstein-on-bees/",
        urlStatus: "verified_citation",
      },
      {
        id: "l-415-4",
        order: 4,
        stage: "Viral Amplification",
        transmitter: "Social Media Graphics & Quote Aggregators",
        role: "Unsourced Viral Meme",
        date: "2026-12-14",
        locationOrMedium: "Cross-Platform Social Feeds",
        linkStatus: "mudallas",
        adalahRating: "Low",
        dabtRating: "Low",
        summary:
          "Continues circulating as a verbatim Einstein quote paired with his portrait and zero archival provenance.",
        evidenceBasis: "Unsourced social circulation; no traceable link back to any Einstein publication.",
        relationshipVerified: false,
        citationUrl: "",
        urlStatus: "none",
      },
    ],
    sourceAssessments: [
      {
        id: "s-415-1",
        name: "Quote Investigator — Archival Provenance Audit",
        url: "https://quoteinvestigator.com/2013/08/27/einstein-bees/",
        urlStatus: "verified_citation",
        sourceType: "Investigative Press",
        independence: 95,
        precision: 96,
        primaryAccess: 94,
        transparency: 97,
        corroboration: 96,
        stance: "Contradicts",
        notes: "Chronological archival trace documenting the 1941–1994 textual evolution and absence in Einstein's works.",
        criteriaBasis: {
          independence: "Independent quotation-research archive with no advocacy stake.",
          precision: "Provides exact print dates, page numbers, and verbatim historical excerpts.",
          primaryAccess: "Inspects digitized 20th-century periodical and book scans directly.",
          transparency: "Full chronological bibliography and inline source citations.",
          corroboration: "Matches Snopes and Albert Einstein Archives curator statement.",
        },
      },
      {
        id: "s-415-2",
        name: "Snopes Fact-Check Archive",
        url: "https://www.snopes.com/fact-check/einstein-on-bees/",
        urlStatus: "verified_citation",
        sourceType: "Investigative Press",
        independence: 91,
        precision: 92,
        primaryAccess: 88,
        transparency: 93,
        corroboration: 95,
        stance: "Contradicts",
        notes: "Quotes Albert Einstein Archives curator confirming no evidence Einstein ever uttered the statement.",
        criteriaBasis: {
          independence: "IFCN-style independent fact-checking publication.",
          precision: "Distinguishes false Einstein attribution from genuine pollinator decline concerns.",
          primaryAccess: "Includes direct response from Albert Einstein Archives curator.",
          transparency: "Published methodology, update timestamps, and linked references.",
          corroboration: "Independently confirms Quote Investigator's timeline.",
        },
      },
    ],
    evidenceCrossChecks: [
      {
        id: "e-415-1",
        kind: "contradiction",
        title: "Albert Einstein Archives Confirms Zero Matching Manuscripts",
        detail:
          "Archivists overseeing Einstein's estate confirmed to investigators that there is no evidence Einstein ever wrote or spoke the bee-extinction warning, noting he had no documented expertise in entomology.",
        sourceName: "Snopes / Albert Einstein Archives",
        sourceUrl: "https://www.snopes.com/fact-check/einstein-on-bees/",
        date: "2013 (Reviewed 2024)",
      },
      {
        id: "e-415-2",
        kind: "contradiction",
        title: "39-Year Posthumous Transmission Gap Identified",
        detail:
          "Lexical database searches across 20th-century periodicals reveal the quote first linked to Einstein in a 1994 European beekeepers' leaflet, 39 years after his passing.",
        sourceName: "Quote Investigator",
        sourceUrl: "https://quoteinvestigator.com/2013/08/27/einstein-bees/",
        date: "2013-08-27",
      },
    ],
    defectsIdentified: [
      {
        term: "Inqita' (39-Year Broken Transmission Chain)",
        severity: "Critical",
        explanation:
          "No contemporaneous source links the quotation to Albert Einstein during his lifetime (1879–1955).",
      },
      {
        term: "False Authority Attribution (Wad')",
        severity: "Critical",
        explanation:
          "A modern advocacy slogan was retroactively assigned to a prominent physicist to borrow rhetorical credibility.",
      },
    ],
    humanReviewQuestions: [
      "Verify that no newly digitized post-2023 correspondence in Princeton's Einstein Papers contradicts this finding.",
      "Ensure the summary clearly distinguishes between the fabricated quote and real scientific concern for pollinators.",
    ],
    groundedCitations: [
      {
        url: "https://quoteinvestigator.com/2013/08/27/einstein-bees/",
        title: "Quote Investigator — If the Bee Disappeared",
      },
      {
        url: "https://www.snopes.com/fact-check/einstein-on-bees/",
        title: "Snopes — Did Albert Einstein Say Humanity Would Die Without Bees?",
      },
    ],
    humanReview: {
      status: "certified",
      assignedEditor: "Tariq Al-Jazairi",
      editorTitle: "Lead Archival Fact-Checker",
      editorPortrait: EDITORIAL_IMAGES.reviewerTariq,
      reviewedAt: "2026-12-14T16:05:00Z",
      editorialNotes:
        "Classic textbook case of posthumous false attribution (Mawdu'). Archival gap verified across Princeton Einstein Papers index and 1994 UNAF leaflet trace.",
      verdictOverridden: false,
      originalAiVerdict: "mawdu",
      checklist: {
        primarySourceInspected: true,
        chainGapsConfirmed: true,
        sourceIndependenceAudited: true,
        verbatimQuotesVerified: true,
      },
    },
    auditTrail: [
      {
        id: "a-415-1",
        timestamp: "2026-12-14T11:22:00Z",
        actor: "ESANAD Verification Engine",
        actorRole: "Automated Isnad Analysis",
        action: "Initial Chain Trace & Evidence Synthesis",
        rationale:
          "Identified 39-year transmission rupture after Einstein's death and traced earliest attribution to 1994 pamphlet. Recommended Mawdu' (98%).",
        verdictAtStep: "mawdu",
      },
      {
        id: "a-415-2",
        timestamp: "2026-12-14T16:05:00Z",
        actor: "Tariq Al-Jazairi",
        actorRole: "Lead Archival Fact-Checker",
        action: "Certified & Published",
        rationale:
          "Confirmed absence in digitized Einstein Papers index and approved verdict for permanent archive.",
        verdictAtStep: "mawdu",
      },
    ],
  },
  {
    id: "dossier-0417",
    accessionNumber: "ESN-2026-0417",
    submittedAt: "2026-12-16T08:40:00Z",
    claimText:
      "A 2025 European cardiology study proved that drinking warm lemon water before breakfast reduces arterial plaque by 40% within 60 days.",
    headline:
      "No Clinical Trial or European Cardiology Registry Supports 40% Arterial Plaque Reduction from Lemon Water",
    category: "Science & Health",
    verdictGrade: "daif",
    verdictLabel: "Weak / Unverified (Da'if)",
    confidenceScore: 91,
    journalisticVerdict: {
      rating: "unverified",
      label: "Unverified / Insufficient Evidence",
      rationale:
        "No matching 2025 peer-reviewed study or trial identifier exists in PubMed or European Heart Journal catalogs, and the claimed 40% / 60-day effect conflicts with clinical benchmarks.",
    },
    provenanceAssessment: {
      grade: "daif",
      label: "Weak / Unverified (Da'if)",
      chainCompleteness: "incomplete",
      rationale:
        "Origin rests on an anonymous study reference with zero author, DOI, or registry link; queued for human editorial review on whether to retain Da'if or escalate.",
    },
    claimBreakdown: [
      {
        id: "p-417-1",
        proposition: "A 2025 European cardiology study was published on warm lemon water and arterial plaque.",
        rating: "unverified",
        ratingLabel: "Unverified / Insufficient Evidence",
        evidenceSummary:
          "No study with matching authors, journal, DOI, or registry number was located in PubMed or European Society of Cardiology catalogs.",
        supportingSources: ["PubMed Index", "European Heart Journal"],
        verifiedUrls: [
          { url: "https://pubmed.ncbi.nlm.nih.gov/", origin: "verified_citation" },
          { url: "https://academic.oup.com/eurheartj", origin: "verified_citation" },
        ],
        statusNote: "No primary record located",
      },
      {
        id: "p-417-2",
        proposition: "Warm lemon water reduces arterial plaque by 40% within 60 days.",
        rating: "false",
        ratingLabel: "False",
        evidenceSummary:
          "Established intravascular imaging benchmarks show even intensive pharmacologic therapy achieves far smaller plaque regression over much longer horizons.",
        supportingSources: ["European Heart Journal"],
        verifiedUrls: [
          { url: "https://academic.oup.com/eurheartj", origin: "verified_citation" },
        ],
      },
    ],
    urlValidation: {
      verifiedCitationUrls: 4,
      userProvidedUrls: 0,
      unverifiedUrlsRemoved: 0,
      removedUrlsSample: [],
    },
    executiveSummary:
      "The claim invokes an unnamed '2025 European cardiology study' without author names, institution, DOI, or clinical registry number. Searches across PubMed, the European Society of Cardiology journal catalog, and ClinicalTrials.gov locate no human study demonstrating a 40% arterial plaque regression from warm lemon water.",
    matnAnalysis: {
      coreAssertion:
        "A peer-reviewed 2025 European medical study proved warm lemon water reduces human arterial plaque by 40% in 60 days.",
      verifiedRecord:
        "No matching randomized controlled trial or observational study exists in major peer-reviewed cardiology literature. Clinically verified atherosclerotic plaque regression requires intensive lipid-lowering therapy over months to years and rarely exceeds 1–5% atheroma volume change in 60 days.",
      textualDistortions: [
        "Anonymous Authority ('a 2025 European cardiology study') concealing an unverifiable origin.",
        "Implausible clinical magnitude (40% plaque reversal in 60 days) unsupported by cardiovascular physiology.",
      ],
      contextNotes:
        "Citrus polyphenols and dietary vitamin C are studied for general endothelial health, which wellness aggregators frequently exaggerate into unverified plaque-reversal claims.",
    },
    isnadChain: [
      {
        id: "l-417-1",
        order: 1,
        stage: "Primary Origin (Asl)",
        transmitter: "Unidentified '2025 European Study' (Not Located)",
        role: "Missing Primary Scientific Record",
        date: "2025 (Unconfirmed)",
        locationOrMedium: "No DOI / No Registry Entry",
        linkStatus: "munqati",
        adalahRating: "Unknown",
        dabtRating: "Unknown",
        summary:
          "No paper matching the claimed authors, timeline, intervention, or 40% plaque reduction outcome could be found in PubMed or ESC archives.",
        evidenceBasis: "Anonymous origin gap — no DOI, author list, or trial registration retrieved.",
        relationshipVerified: false,
        citationUrl: "",
        urlStatus: "none",
      },
      {
        id: "l-417-2",
        order: 2,
        stage: "Commentary / Secondary",
        transmitter: "Wellness Newsletter & Health Aggregator Blogs",
        role: "Unattributed Secondary Relay",
        date: "2026-09",
        locationOrMedium: "Lifestyle Web Portals",
        linkStatus: "mudallas",
        adalahRating: "Low",
        dabtRating: "Low",
        summary:
          "Circulated generic claims citing 'European heart doctors' while linking to affiliate supplement pages rather than peer-reviewed journals.",
        evidenceBasis: "No verifiable scholarly citation attached to secondary blog claims.",
        relationshipVerified: false,
        citationUrl: "",
        urlStatus: "none",
      },
      {
        id: "l-417-3",
        order: 3,
        stage: "Viral Amplification",
        transmitter: "Short-Form Health Video Posts",
        role: "Social Media Amplification",
        date: "2026-12-16",
        locationOrMedium: "Messaging & Video Feeds",
        linkStatus: "unknown",
        adalahRating: "Unknown",
        dabtRating: "Low",
        summary:
          "Repeated exact '40% in 60 days' figure as an established clinical fact without naming a single researcher or journal.",
        evidenceBasis: "Source transmission path remains undocumented across circulating posts.",
        relationshipVerified: false,
        citationUrl: "",
        urlStatus: "none",
      },
    ],
    sourceAssessments: [
      {
        id: "s-417-1",
        name: "European Heart Journal (ESC Publications)",
        url: "https://academic.oup.com/eurheartj",
        urlStatus: "verified_citation",
        sourceType: "Peer-Reviewed Study",
        independence: 97,
        precision: 96,
        primaryAccess: 98,
        transparency: 96,
        corroboration: 95,
        stance: "Contradicts",
        notes: "Flagship European cardiology publication contains no 2025 trial supporting lemon water plaque regression.",
        criteriaBasis: {
          independence: "Peer-reviewed European Society of Cardiology journal with strict COI disclosure.",
          precision: "Requires preregistered clinical endpoints and statistical peer review.",
          primaryAccess: "Direct publisher of original cardiovascular clinical trials.",
          transparency: "Full bibliographic metadata and open trial identifiers.",
          corroboration: "Matches negative search results across PubMed.",
        },
      },
      {
        id: "s-417-2",
        name: "National Library of Medicine — PubMed Index",
        url: "https://pubmed.ncbi.nlm.nih.gov/",
        urlStatus: "verified_citation",
        sourceType: "Official Registry",
        independence: 98,
        precision: 97,
        primaryAccess: 98,
        transparency: 97,
        corroboration: 97,
        stance: "Contradicts",
        notes: "Biomedical index yields zero human clinical trials corroborating the 40% / 60-day claim.",
        criteriaBasis: {
          independence: "U.S. government public biomedical bibliographic database.",
          precision: "Standardized MeSH indexing across peer-reviewed literature.",
          primaryAccess: "Directly aggregates indexed biomedical journal citations.",
          transparency: "Open public search with PMID/DOI verification.",
          corroboration: "Consistent with European Heart Journal catalog.",
        },
      },
    ],
    evidenceCrossChecks: [
      {
        id: "e-417-1",
        kind: "contradiction",
        title: "Zero Matching Trials in Biomedical Registries",
        detail:
          "Structured queries for citrus/lemon water interventions measuring coronary or carotid atheroma volume across 2024–2026 indexed journals return zero supporting clinical studies.",
        sourceName: "PubMed Biomedical Literature Database",
        sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/",
        date: "2026-12-16",
      },
      {
        id: "e-417-2",
        kind: "context",
        title: "Clinical Benchmarks for Plaque Regression",
        detail:
          "Peer-reviewed intravascular ultrasound trials show measurable plaque regression requires sustained high-intensity statin or PCSK9 therapy over 12–24 months, far removed from a 60-day beverage protocol.",
        sourceName: "European Heart Journal",
        sourceUrl: "https://academic.oup.com/eurheartj",
        date: "2025",
      },
    ],
    defectsIdentified: [
      {
        term: "Jahalah (Anonymous Primary Source)",
        severity: "Critical",
        explanation:
          "Invokes an unnamed 'European study' with zero verifiable bibliographic identifiers (no author, journal, or DOI).",
      },
      {
        term: "Inqita' (Missing Clinical Evidence Chain)",
        severity: "Material",
        explanation:
          "No verifiable bridge connects legitimate citrus flavonoid nutrition research to the claimed 40% plaque reversal figure.",
      },
    ],
    humanReviewQuestions: [
      "Should this dossier be upgraded from Da'if (Unverified) to Mawdu' (Fabricated) after final medical-editor confirmation?",
      "Confirm whether any non-English European preprint exists that might have been misread by wellness blogs.",
    ],
    groundedCitations: [
      { url: "https://academic.oup.com/eurheartj", title: "European Heart Journal" },
      { url: "https://pubmed.ncbi.nlm.nih.gov/", title: "PubMed — National Library of Medicine" },
    ],
    humanReview: {
      status: "pending_review",
      assignedEditor: "Dr. Nadia Al-Mansoor",
      editorTitle: "Senior Verification Editor",
      editorPortrait: EDITORIAL_IMAGES.reviewerNadia,
      checklist: {
        primarySourceInspected: true,
        chainGapsConfirmed: true,
        sourceIndependenceAudited: false,
        verbatimQuotesVerified: false,
      },
    },
    auditTrail: [
      {
        id: "a-417-1",
        timestamp: "2026-12-16T08:40:00Z",
        actor: "ESANAD Verification Engine",
        actorRole: "Automated Isnad Analysis",
        action: "Queued for Human Editorial Adjudication",
        rationale:
          "Failed to locate cited 2025 study in PubMed or ESC catalog. Flagged Da'if and queued for health-desk human review to decide between Da'if and Mawdu'.",
        verdictAtStep: "daif",
      },
    ],
  },
  {
    id: "dossier-0419",
    accessionNumber: "ESN-2026-0419",
    submittedAt: "2026-12-15T15:10:00Z",
    claimText:
      "Global solar photovoltaic electricity generation surpassed 2,000 terawatt-hours in 2024, effectively doubling its global output in roughly three years.",
    headline:
      "Ember and IEA Grid Datasets Substantiate Global Solar Generation Passing 2,000 TWh in 2024",
    category: "Economics & Trade",
    verdictGrade: "hasan",
    verdictLabel: "Substantiated (Hasan)",
    confidenceScore: 91,
    journalisticVerdict: {
      rating: "mostly_true",
      label: "Mostly True",
      rationale:
        "Both Ember's Global Electricity Review and the IEA confirm global solar generation crossed 2,000 TWh in 2024, with minor estimation variance for behind-the-meter rooftop capacity.",
    },
    provenanceAssessment: {
      grade: "hasan",
      label: "Substantiated (Hasan)",
      chainCompleteness: "complete",
      rationale:
        "Connected institutional chain from national grid metering through two independent international energy datasets; minor provisional grid revisions keep grade at Hasan.",
    },
    claimBreakdown: [
      {
        id: "p-419-1",
        proposition: "Global solar PV electricity generation surpassed 2,000 TWh in 2024.",
        rating: "true",
        ratingLabel: "True",
        evidenceSummary:
          "Ember's 2025 Global Electricity Review documents ~2,131 TWh of solar generation in 2024, independently echoed by IEA reporting.",
        supportingSources: ["Ember Energy", "International Energy Agency"],
        verifiedUrls: [
          {
            url: "https://ember-energy.org/latest-insights/global-electricity-review-2025/",
            origin: "verified_citation",
          },
          {
            url: "https://www.iea.org/reports/global-energy-review-2025",
            origin: "verified_citation",
          },
        ],
      },
      {
        id: "p-419-2",
        proposition: "Global solar output roughly doubled in three years.",
        rating: "mostly_true",
        ratingLabel: "Mostly True",
        evidenceSummary:
          "Comparing ~1,048 TWh in 2021 to ~2,131 TWh in 2024 confirms an approximate doubling over three calendar years, subject to small rooftop-estimate revisions.",
        supportingSources: ["Ember Energy"],
        verifiedUrls: [
          {
            url: "https://ember-energy.org/latest-insights/global-electricity-review-2025/",
            origin: "verified_citation",
          },
        ],
      },
    ],
    urlValidation: {
      verifiedCitationUrls: 5,
      userProvidedUrls: 0,
      unverifiedUrlsRemoved: 0,
      removedUrlsSample: [],
    },
    executiveSummary:
      "Independent energy registries from Ember's Global Electricity Review and the International Energy Agency confirm global solar generation crossed the 2,000 TWh threshold in 2024 after registering just over 1,000 TWh in 2021. Graded Hasan (Substantiated) because minor revisions across smaller national grids continue to refine exact final decimals.",
    matnAnalysis: {
      coreAssertion:
        "Worldwide solar electricity output exceeded 2,000 TWh in 2024, approximately doubling since 2021.",
      verifiedRecord:
        "Ember's Global Electricity Review (2025 edition covering 2024 full-year data) documents global solar output reaching ~2,131 TWh in 2024 compared to ~1,048 TWh in 2021—a doubling within three calendar years.",
      textualDistortions: [],
      contextNotes:
        "Distributed rooftop solar estimates vary slightly between national statistical agencies and IEA/Ember models, creating a ~2–3% methodological variance that does not alter the core milestone.",
    },
    isnadChain: [
      {
        id: "l-419-1",
        order: 1,
        stage: "Primary Origin (Asl)",
        transmitter: "National Grid Operators & Energy Ministries",
        role: "Primary Metering Authorities",
        date: "2025-02",
        locationOrMedium: "National Power Statistics (88+ Countries)",
        linkStatus: "muttasil",
        adalahRating: "High",
        dabtRating: "High",
        summary:
          "Monthly and annual metered generation filings covering over 92% of global electricity demand.",
        evidenceBasis: "Aggregated primary metering records cited in Ember's 2025 open dataset.",
        relationshipVerified: true,
        citationUrl: "https://ember-energy.org/latest-insights/global-electricity-review-2025/",
        urlStatus: "verified_citation",
      },
      {
        id: "l-419-2",
        order: 2,
        stage: "Institutional Archive",
        transmitter: "Ember — Global Electricity Review 2025",
        role: "Independent Energy Think Tank",
        date: "2025-04-08",
        locationOrMedium: "Open-Access Dataset & Report",
        linkStatus: "muttasil",
        adalahRating: "High",
        dabtRating: "High",
        summary:
          "Compiled national filings and modeled estimates showing solar reached 2,131 TWh (6.9% of global electricity) in 2024, doubling from 2021.",
        evidenceBasis: "Directly verified against Ember's published Global Electricity Review 2025.",
        relationshipVerified: true,
        citationUrl: "https://ember-energy.org/latest-insights/global-electricity-review-2025/",
        urlStatus: "verified_citation",
      },
      {
        id: "l-419-3",
        order: 3,
        stage: "Institutional Archive",
        transmitter: "International Energy Agency (IEA)",
        role: "Intergovernmental Energy Agency",
        date: "2025-03-24",
        locationOrMedium: "Global Energy Review 2025",
        linkStatus: "muttasil",
        adalahRating: "High",
        dabtRating: "High",
        summary:
          "Independently corroborated global solar PV crossing 2,000 TWh in 2024 and leading global electricity generation growth.",
        evidenceBasis: "Directly verified against IEA Global Energy Review 2025.",
        relationshipVerified: true,
        citationUrl: "https://www.iea.org/reports/global-energy-review-2025",
        urlStatus: "verified_citation",
      },
    ],
    sourceAssessments: [
      {
        id: "s-419-1",
        name: "Ember — Global Electricity Review",
        url: "https://ember-energy.org/latest-insights/global-electricity-review-2025/",
        urlStatus: "verified_citation",
        sourceType: "Official Registry",
        independence: 93,
        precision: 92,
        primaryAccess: 91,
        transparency: 96,
        corroboration: 95,
        stance: "Corroborates",
        notes: "Publishes downloadable country-by-country CSV datasets with explicit methodology notes for estimated grids.",
        criteriaBasis: {
          independence: "Non-profit energy research body publishing open-license datasets.",
          precision: "Reports exact TWh totals with explicit flags for modeled vs. metered countries.",
          primaryAccess: "Compiles national ministry and transmission-operator filings directly.",
          transparency: "Open CSV downloads and documented methodology notes.",
          corroboration: "Aligns closely with independent IEA annual figures.",
        },
      },
      {
        id: "s-419-2",
        name: "International Energy Agency (IEA)",
        url: "https://www.iea.org/reports/global-energy-review-2025",
        urlStatus: "verified_citation",
        sourceType: "Official Registry",
        independence: 94,
        precision: 95,
        primaryAccess: 95,
        transparency: 92,
        corroboration: 96,
        stance: "Corroborates",
        notes: "Cross-checks global renewable output using separate ministerial reporting channels.",
        criteriaBasis: {
          independence: "Intergovernmental energy organization with member-state governance.",
          precision: "Standardized international energy accounting definitions.",
          primaryAccess: "Direct annual reporting channels from national energy ministries.",
          transparency: "Published annual review methodology and assumptions.",
          corroboration: "Cross-confirms Ember's >2,000 TWh milestone.",
        },
      },
    ],
    evidenceCrossChecks: [
      {
        id: "e-419-1",
        kind: "corroboration",
        title: "Ember Records 2,131 TWh Global Solar Generation in 2024",
        detail:
          "Ember's open dataset reports solar generation climbed from 1,048 TWh in 2021 to 2,131 TWh in 2024, confirming both the 2,000 TWh milestone and three-year doubling.",
        sourceName: "Ember Energy",
        sourceUrl: "https://ember-energy.org/latest-insights/global-electricity-review-2025/",
        date: "2025-04-08",
      },
      {
        id: "e-419-2",
        kind: "context",
        title: "Behind-the-Meter Rooftop Modeling Variance",
        detail:
          "Because residential behind-the-meter solar is estimated in several emerging markets, final reconciled totals shift marginally by 1–3% in subsequent annual releases.",
        sourceName: "International Energy Agency",
        sourceUrl: "https://www.iea.org/reports/global-energy-review-2025",
        date: "2025-03-24",
      },
    ],
    defectsIdentified: [
      {
        term: "Minor Statistical Revision Window",
        severity: "Minor",
        explanation:
          "Roughly 7–8% of smaller national grids rely on provisional estimates until delayed ministerial filings settle.",
      },
    ],
    humanReviewQuestions: [
      "Verify Ember vs. IEA variance does not affect the 2,000 TWh milestone claim.",
    ],
    groundedCitations: [
      {
        url: "https://ember-energy.org/latest-insights/global-electricity-review-2025/",
        title: "Ember — Global Electricity Review 2025",
      },
      {
        url: "https://www.iea.org/reports/global-energy-review-2025",
        title: "IEA — Global Energy Review 2025",
      },
    ],
    humanReview: {
      status: "certified",
      assignedEditor: "Tariq Al-Jazairi",
      editorTitle: "Lead Archival Fact-Checker",
      editorPortrait: EDITORIAL_IMAGES.reviewerTariq,
      reviewedAt: "2026-12-15T18:20:00Z",
      editorialNotes:
        "Both Ember and IEA independently confirm >2,000 TWh. Retaining Hasan grade rather than Sahih strictly due to the documented behind-the-meter modeling caveat.",
      verdictOverridden: false,
      originalAiVerdict: "hasan",
      checklist: {
        primarySourceInspected: true,
        chainGapsConfirmed: true,
        sourceIndependenceAudited: true,
        verbatimQuotesVerified: true,
      },
    },
    auditTrail: [
      {
        id: "a-419-1",
        timestamp: "2026-12-15T15:10:00Z",
        actor: "ESANAD Verification Engine",
        actorRole: "Automated Isnad Analysis",
        action: "Initial Chain Trace & Evidence Synthesis",
        rationale:
          "Cross-checked Ember 2025 dataset and IEA Global Energy Review; recommended Hasan (91%).",
        verdictAtStep: "hasan",
      },
      {
        id: "a-419-2",
        timestamp: "2026-12-15T18:20:00Z",
        actor: "Tariq Al-Jazairi",
        actorRole: "Lead Archival Fact-Checker",
        action: "Certified & Published",
        rationale:
          "Confirmed open CSV figures directly. Certified as Hasan with methodology caveat preserved.",
        verdictAtStep: "hasan",
      },
    ],
  },
  {
    id: "dossier-0421",
    accessionNumber: "ESN-2026-0421",
    submittedAt: "2026-12-17T13:05:00Z",
    claimText:
      "Automated biometric border gates introduced under the EU Entry/Exit System reduced average airport passport-control wait times by 35% during initial rollout.",
    headline:
      "Conflicting Port Logs Leave EU Biometric Gate Wait-Time Reduction Claim Unresolved",
    category: "Public Policy",
    verdictGrade: "muallaq",
    verdictLabel: "Disputed / Needs Review (Mu'allaq)",
    confidenceScore: 54,
    journalisticVerdict: {
      rating: "mixed",
      label: "Mixed / Partly Supported",
      rationale:
        "Pilot benchmarks show faster repeat-lane scanning for pre-enrolled travelers, while airport operator associations document initial queue bottlenecks for first-time registrants.",
    },
    provenanceAssessment: {
      grade: "muallaq",
      label: "Disputed / Needs Review (Mu'allaq)",
      chainCompleteness: "partial",
      rationale:
        "Primary official EU-wide quarterly throughput logs remain pending, creating conflicting intermediary claims held for human peer review.",
    },
    claimBreakdown: [
      {
        id: "p-421-1",
        proposition: "Biometric border gates speed up processing for repeat-enrolled travelers in pilot lanes.",
        rating: "mostly_true",
        ratingLabel: "Mostly True",
        evidenceSummary:
          "Controlled hardware pilot summaries describe faster repeat-passenger scan throughput once biometric profiles are already registered.",
        supportingSources: ["European Commission EES Portal"],
        verifiedUrls: [
          { url: "https://travel-europe.europa.eu/ees_en", origin: "verified_citation" },
        ],
      },
      {
        id: "p-421-2",
        proposition: "Average overall airport passport-control wait times dropped 35% during initial rollout.",
        rating: "unverified",
        ratingLabel: "Unverified / Insufficient Evidence",
        evidenceSummary:
          "No consolidated EU-wide audit verifies a net 35% reduction across all passengers, and ACI Europe flagged temporary peak enrollment queues.",
        supportingSources: ["ACI Europe"],
        verifiedUrls: [
          { url: "https://www.aci-europe.org/", origin: "verified_citation" },
        ],
        statusNote: "Awaiting quarterly eu-LISA logs",
      },
    ],
    urlValidation: {
      verifiedCitationUrls: 4,
      userProvidedUrls: 0,
      unverifiedUrlsRemoved: 0,
      removedUrlsSample: [],
    },
    executiveSummary:
      "Initial vendor press releases cited 35% faster processing per repeat-enrolled traveler at selected pilot lanes, whereas airport operator associations reported initial enrollment bottlenecks increasing peak queues for first-time non-EU passengers. Because authoritative EU-wide quarterly metrics are still being consolidated, this claim is held as Mu'allaq pending human peer review.",
    matnAnalysis: {
      coreAssertion:
        "EU Entry/Exit System biometric border gates cut average airport passport wait times by 35% across initial rollout.",
      verifiedRecord:
        "No consolidated EU-wide audit confirms a net 35% reduction across all passengers. Pilot throughput gains apply to pre-enrolled repeat travelers rather than total queue times during initial biometric capture.",
      textualDistortions: [
        "Scope generalization: equating individual e-gate scan speed for repeat travelers with overall average airport wait times.",
      ],
      contextNotes:
        "Phased rollout across Schengen external borders began with mixed infrastructure readiness across air, rail, and ferry ports.",
    },
    isnadChain: [
      {
        id: "l-421-1",
        order: 1,
        stage: "Primary Origin (Asl)",
        transmitter: "Biometric Kiosk Pilot Benchmarks",
        role: "Airport Hardware Trial Summary",
        date: "2025-11",
        locationOrMedium: "Vendor Technical Whitepaper",
        linkStatus: "muttasil",
        adalahRating: "Moderate",
        dabtRating: "Moderate",
        summary:
          "Reported up to 35% faster per-passenger transaction speed exclusively for previously registered biometric travelers in controlled lanes.",
        evidenceBasis: "Scope documented against official EU Entry/Exit System overview portal.",
        relationshipVerified: true,
        citationUrl: "https://travel-europe.europa.eu/ees_en",
        urlStatus: "verified_citation",
      },
      {
        id: "l-421-2",
        order: 2,
        stage: "Wire / Journalistic Relay",
        transmitter: "Aviation Trade Briefings",
        role: "Industry Trade Press",
        date: "2026-04",
        locationOrMedium: "Trade Newsletters",
        linkStatus: "mudallas",
        adalahRating: "Moderate",
        dabtRating: "Low",
        summary:
          "Condensed the repeat-traveler benchmark into a headline figure without preserving first-time registration queue delays reported by ACI Europe.",
        evidenceBasis: "Secondary briefing omits distinction between initial enrollment and repeat scans.",
        relationshipVerified: false,
        citationUrl: "https://travel-europe.europa.eu/ees_en",
        urlStatus: "verified_citation",
      },
      {
        id: "l-421-3",
        order: 3,
        stage: "Viral Amplification",
        transmitter: "Policy Commentary Thread",
        role: "Public Social Commentary",
        date: "2026-12-17",
        locationOrMedium: "Online Forum",
        linkStatus: "unverified",
        adalahRating: "Unknown",
        dabtRating: "Low",
        summary:
          "Presented the 35% drop as an established system-wide average across European airports.",
        evidenceBasis: "No external source link or dataset citation supplied in the circulating thread.",
        relationshipVerified: false,
        citationUrl: "",
        urlStatus: "none",
      },
    ],
    sourceAssessments: [
      {
        id: "s-421-1",
        name: "European Commission — Official EES Portal",
        url: "https://travel-europe.europa.eu/ees_en",
        urlStatus: "verified_citation",
        sourceType: "Official Registry",
        independence: 84,
        precision: 90,
        primaryAccess: 96,
        transparency: 88,
        corroboration: 85,
        stance: "Contextualizes",
        notes: "Details phased deployment goals without publishing an aggregate 35% wait-time reduction figure.",
        criteriaBasis: {
          independence: "Official program operator; moderately discounted for institutional perspective.",
          precision: "Precisely separates initial registration steps from automated follow-up crossings.",
          primaryAccess: "Direct policy authority overseeing EES rollout rules.",
          transparency: "Public traveler guidance portal, though aggregate port logs are published separately.",
          corroboration: "Consistent with operational caveats raised by airport operators.",
        },
      },
      {
        id: "s-421-2",
        name: "ACI Europe — Airport Operations Briefings",
        url: "https://www.aci-europe.org/",
        urlStatus: "verified_citation",
        sourceType: "Official Registry",
        independence: 86,
        precision: 88,
        primaryAccess: 92,
        transparency: 85,
        corroboration: 87,
        stance: "Contradicts",
        notes: "Documented temporary queue spikes during initial biometric enrollment at major hubs.",
        criteriaBasis: {
          independence: "Airport operator trade association independent of border-hardware vendors.",
          precision: "Reports operational queue friction at major arrival hubs.",
          primaryAccess: "Gathers firsthand operational reports directly from European member airports.",
          transparency: "Published industry briefings; granular airport-level datasets not fully open.",
          corroboration: "Echoed by multiple national port transition warnings.",
        },
      },
    ],
    evidenceCrossChecks: [
      {
        id: "e-421-1",
        kind: "context",
        title: "Repeat-Lane Speed vs. First-Time Registration Queue",
        detail:
          "Operational briefings highlight a sharp split between initial fingerprint/facial capture times and subsequent automated pass-throughs, preventing a single net reduction claim.",
        sourceName: "European Commission EES Documentation",
        sourceUrl: "https://travel-europe.europa.eu/ees_en",
        date: "2026",
      },
      {
        id: "e-421-2",
        kind: "contradiction",
        title: "Airport Operators Cited Peak Bottlenecks During Phased Launch",
        detail:
          "European airport associations warned that first-time registration temporarily lengthened border processing during peak arrival waves until kiosk utilization stabilized.",
        sourceName: "ACI Europe",
        sourceUrl: "https://www.aci-europe.org/",
        date: "2026",
      },
    ],
    defectsIdentified: [
      {
        term: "Partial-Scope Generalization",
        severity: "Material",
        explanation:
          "Pilot lane throughput for already-enrolled passengers was generalized into an all-passenger airport wait-time metric.",
      },
    ],
    humanReviewQuestions: [
      "Obtain latest quarterly eu-LISA operational throughput report before finalizing whether to regrade as Da'if.",
      "Clarify conflict of interest weight on original hardware vendor benchmark.",
    ],
    groundedCitations: [
      { url: "https://travel-europe.europa.eu/ees_en", title: "European Union — Entry/Exit System" },
      { url: "https://www.aci-europe.org/", title: "ACI Europe — Airport Council International" },
    ],
    humanReview: {
      status: "in_peer_review",
      assignedEditor: "Tariq Al-Jazairi",
      editorTitle: "Lead Archival Fact-Checker",
      editorPortrait: EDITORIAL_IMAGES.reviewerTariq,
      editorialNotes:
        "Awaiting Q4 consolidated airport queue statistics from eu-LISA before moving out of Mu'allaq status.",
      checklist: {
        primarySourceInspected: true,
        chainGapsConfirmed: true,
        sourceIndependenceAudited: true,
        verbatimQuotesVerified: false,
      },
    },
    auditTrail: [
      {
        id: "a-421-1",
        timestamp: "2026-12-17T13:05:00Z",
        actor: "ESANAD Verification Engine",
        actorRole: "Automated Isnad Analysis",
        action: "Flagged Conflicting Primary Records",
        rationale:
          "Vendor pilot metrics contradict airport operator queue reports. Classified Mu'allaq (54% confidence) pending human review.",
        verdictAtStep: "muallaq",
      },
      {
        id: "a-421-2",
        timestamp: "2026-12-17T16:30:00Z",
        actor: "Tariq Al-Jazairi",
        actorRole: "Lead Archival Fact-Checker",
        action: "Escalated to Secondary Peer Review",
        rationale:
          "Requested direct confirmation against eu-LISA quarterly port logs prior to final certification.",
        verdictAtStep: "muallaq",
      },
    ],
  },
];
