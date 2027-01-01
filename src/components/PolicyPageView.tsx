import React from "react";
import { ArrowLeft, Mail, MessageCircle } from "lucide-react";
import type { AppView } from "../types/esanad";
import { useLanguage } from "../i18n/LanguageContext";
import { SECONDARY_LABELS } from "../i18n/secondaryLabels";
import { buildWhatsAppTipUrl } from "../utils/whatsapp";
import { CorrectionRequestForm } from "./CorrectionRequestForm";

type PolicyPageKind = "privacy" | "terms" | "corrections" | "transparency";

interface PolicyPageViewProps {
  kind: PolicyPageKind;
  contactEmail: string;
  whatsappTipLine?: string;
  onBack: () => void;
  onNavigate: (view: AppView) => void;
}

interface PolicySection {
  heading: string;
  body: string[];
}

const POLICY_COPY: Record<
  PolicyPageKind,
  { eyebrow: string; title: string; updated: string; intro: string; sections: PolicySection[] }
> = {
  privacy: {
    eyebrow: "Privacy Policy",
    title: "How ESANAD Check handles your data",
    updated: "Last updated: December 2026",
    intro:
      "We collect only the minimum information needed to check submitted education claims, run our editorial archive, and protect the platform from abuse.",
    sections: [
      {
        heading: "Claims, links, and media you submit",
        body: [
          "Text claims, article links, and media files you submit are processed on our server to generate a preliminary fact-check report.",
          "If you are signed in with a verified account, the report summary and cited sources are saved to the ESANAD archive. Raw video, audio, and image files are not stored permanently in our database.",
        ],
      },
      {
        heading: "Account information",
        body: [
          "When you sign in with Google or email, we store your display name, email address, account role, and optional profile photo so you can track submissions and (for editors) sign off on reports.",
          "We do not sell, rent, or share personal email addresses with third-party advertisers.",
        ],
      },
      {
        heading: "Technical logs and abuse protection",
        body: [
          "Our servers use short-lived in-memory request counters to enforce rate limits on verification and cross-check tools. We avoid third-party tracking pixels and behavioral advertising cookies.",
        ],
      },
      {
        heading: "Your choices and removal requests",
        body: [
          "You may contact our editorial team at any time to request corrections, visibility changes, or deletion of personal information linked to a submission or account.",
        ],
      },
    ],
  },
  terms: {
    eyebrow: "Terms of Use",
    title: "Using ESANAD Check responsibly",
    updated: "Last updated: December 2026",
    intro:
      "By browsing the public archive or submitting a claim for verification, you agree to these straightforward terms.",
    sections: [
      {
        heading: "Preliminary vs. editor-certified reports",
        body: [
          "Automated checks are clearly labeled as preliminary. Only reports marked Certified or Amended have been reviewed and signed off by a named human editor.",
          "Always confirm exam dates, admission cut-offs, tuition fees, and scholarship deadlines directly on the official institution or ministry portal before paying fees or submitting personal documents.",
        ],
      },
      {
        heading: "Acceptable submissions",
        body: [
          "Only submit text, links, images, audio, or video that you have the right to share for fact-checking. Do not use the platform to harass private individuals, spread malware, or overload the verification service.",
        ],
      },
      {
        heading: "Public archive and attribution",
        body: [
          "Published reports may be quoted or shared in classrooms, parent groups, and news coverage with attribution to ESANAD Check and a link back to the original report URL.",
        ],
      },
      {
        heading: "Availability and updates",
        body: [
          "We may update these terms, pause public submissions for maintenance, or hide reports that violate safety or accuracy standards. Continued use after updates means you accept the revised terms.",
        ],
      },
    ],
  },
  corrections: {
    eyebrow: "Corrections & Contact",
    title: "How to request a correction or flag a campus rumor",
    updated: "Editorial response standard",
    intro:
      "Accountability matters. If you spot an error, a newer official circular, or a viral scholarship or exam rumor circulating in your school or community, please let us know.",
    sections: [
      {
        heading: "What to include in a correction request",
        body: [
          "Share the report ID (for example, ESN-2026-0001), the exact statement in question, and a link or document showing the primary evidence you want editors to inspect.",
        ],
      },
      {
        heading: "How we handle updates",
        body: [
          "Every confirmed error or material update is recorded in the report's audit history. When an editor changes a grade or rating, the original preliminary verdict remains documented alongside the reason for the change.",
        ],
      },
      {
        heading: "Right of reply and disputes",
        body: [
          "Schools, exam boards, ministries, or individuals named in a report may write to our editorial desk with official records or clarifications. Verified responses are reviewed by an editor before publication.",
        ],
      },
    ],
  },
  transparency: {
    eyebrow: "Transparency & Funding",
    title: "Editorial independence, funding & source standards",
    updated: "IFCN-aligned public disclosure",
    intro:
      "Readers deserve to know who runs ESANAD Check, how verification decisions stay independent, and which sources we trust when checking education claims.",
    sections: [
      {
        heading: "Ownership & funding disclosure",
        body: [
          "ESANAD Check operates as an independent education verification initiative focused on helping students, parents, teachers, and journalists separate verified announcements from rumors and scams.",
          "Any future institutional grant, sponsorship, or research partnership will be disclosed publicly on this page. No donor, institution, or government agency receives editorial control over verdicts.",
        ],
      },
      {
        heading: "Non-partisanship & conflicts of interest",
        body: [
          "We apply the exact same 4-tier provenance scale and journalistic evidence rubric to ministries of education, exam boards, universities, private schools, student unions, and viral social media accounts.",
          "Editors must recuse themselves from signing off on any report involving an institution or organization with which they hold a direct financial or governance tie.",
        ],
      },
      {
        heading: "Primary source standards for education",
        body: [
          "Our verification checks prioritize official circulars, accredited university registries, recognized exam boards (e.g., WAEC, NECO, JAMB, NABTEB, national exam councils), student-aid portals, UNESCO/UNICEF/World Bank data, and peer-reviewed academic publications.",
          "Every cited web link is checked and displayed transparently so students and parents can inspect primary records directly. Missing or unconfirmed links are clearly marked as gaps rather than filled in.",
        ],
      },
    ],
  },
};

export const PolicyPageView: React.FC<PolicyPageViewProps> = ({
  kind,
  contactEmail,
  whatsappTipLine,
  onBack,
  onNavigate,
}) => {
  const { language } = useLanguage();
  const labels = SECONDARY_LABELS[language].policyTabs;
  const page = POLICY_COPY[kind];
  const tipLineUrl = buildWhatsAppTipUrl(whatsappTipLine);

  return (
    <div className="max-w-4xl mx-auto px-6 py-10 sm:py-14 space-y-10">
      <div className="space-y-4 pb-8 border-b border-[#DCE3EF]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1436A0] hover:text-[#EA580C] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
          <span>{labels.backToVerify}</span>
        </button>

        <p className="text-xs font-mono font-medium text-[#EA580C] tracking-wider uppercase">
          {page.eyebrow}
        </p>
        <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#0B1E59] leading-tight">
          {page.title}
        </h1>
        <p className="text-xs font-mono text-[#4C5B73]">{page.updated}</p>
        <p className="text-base text-[#334155] leading-relaxed max-w-2xl">
          {page.intro}
        </p>
      </div>

      <div className="flex flex-wrap gap-5 text-xs font-semibold border-b border-[#DCE3EF] pb-4">
        {(
          [
            ["transparency", labels.transparency],
            ["privacy", labels.privacy],
            ["terms", labels.terms],
            ["corrections", labels.corrections],
          ] as Array<[PolicyPageKind, string]>
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            type="button"
            onClick={() => onNavigate(tabKey)}
            className={`pb-1 transition-colors border-b-2 ${
              kind === tabKey
                ? "text-[#0B1E59] border-[#EA580C]"
                : "text-[#4C5B73] border-transparent hover:text-[#1436A0]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-8">
        {page.sections.map((section) => (
          <section key={section.heading} className="space-y-2.5">
            <h2 className="font-serif text-2xl font-semibold text-[#0B1E59]">
              {section.heading}
            </h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="text-sm sm:text-[15px] text-[#334155] leading-relaxed">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>

      {kind === "corrections" && (
        <section id="submit-correction" className="scroll-mt-24">
          <CorrectionRequestForm mode="page" />
        </section>
      )}

      <section className="esanad-card rounded-lg p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif text-xl font-semibold text-[#0B1E59]">
            {labels.contactHeading}
          </h2>
          <p className="text-sm text-[#4C5B73]">
            {labels.contactBody}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {tipLineUrl && (
            <a
              href={tipLineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#0F6A3C] text-white text-xs font-semibold hover:bg-[#0B532F] transition-colors shrink-0"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Tip Line</span>
            </a>
          )}
          <a
            href={`mailto:${contactEmail}`}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#1436A0] text-white text-xs font-semibold hover:bg-[#0E287A] transition-colors shrink-0"
          >
            <Mail className="w-4 h-4" />
            <span>{contactEmail}</span>
          </a>
        </div>
      </section>
    </div>
  );
};
