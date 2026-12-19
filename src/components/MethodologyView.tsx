import React, { useState } from "react";
import { ArrowRight, BookOpen } from "lucide-react";
import { EDITORIAL_IMAGES } from "../data/seedDossiers";
import { VERDICT_META } from "../utils/verdictMeta";
import type { VerdictGrade } from "../types/esanad";

interface MethodologyViewProps {
  onStartNewVerification: () => void;
}

const PILLARS = [
  {
    index: "01",
    term: "Isnad (Chain of Transmission)",
    modernParallel: "Digital Provenance & Source Lineage",
    description:
      "Every statement is traced chronologically backward from its circulating form through every relay, press outlet, and intermediary to the earliest verifiable primary record (Asl).",
  },
  {
    index: "02",
    term: "Ittisal vs. Inqita' (Continuity)",
    modernParallel: "Detecting Attribution Gaps",
    description:
      "A continuous chain (Muttasil) connects each transmitter directly to its cited predecessor. Anonymous leaps, unlinked screenshots, or posthumous quotes expose chain ruptures (Inqita').",
  },
  {
    index: "03",
    term: "'Adalah & Dabt (Integrity & Precision)",
    modernParallel: "Source Credibility Auditing",
    description:
      "Each transmitter is independently audited on two axes: institutional independence and editorial accountability ('Adalah), alongside historical quotation fidelity and data precision (Dabt).",
  },
  {
    index: "04",
    term: "Matn & Mutaba'at (Text & Corroboration)",
    modernParallel: "Independent Cross-Checking",
    description:
      "Even a well-sourced chain is cross-examined on substance (Matn) against independent primary registries, datasets, and eyewitness archives (Mutaba'at) to detect subtle distortions ('Ilal).",
  },
];

export const MethodologyView: React.FC<MethodologyViewProps> = ({
  onStartNewVerification,
}) => {
  const [plateFailed, setPlateFailed] = useState(false);

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 lg:py-14 space-y-16">
      {/* Editorial Header Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
          <p className="text-xs font-mono text-[#5E5A54]">
            SCHOLARLY METHODOLOGY · CLASSICAL RIGOR FOR MODERN VERIFICATION
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1A1918] leading-[1.1]">
            How the Isnad framework governs every verification report.
          </h1>
          <p className="text-base text-[#5E5A54] leading-relaxed max-w-2xl">
            For over a millennium, scholars of classical Islamic transmission criticism refused to
            accept a report on assertion alone. They demanded an explicit chain of attribution
            (Isnad), biographical scrutiny of every transmitter (&apos;Ilm al-Rijal), and critical
            examination of the text itself (Matn). ESANAD Check translates this transparent
            epistemic discipline into AI-assisted, human-certified journalism.
          </p>
          <p className="text-xs text-[#5E5A54] bg-white border border-[#E5DFD5] px-4 py-3 max-w-2xl leading-relaxed">
            <strong className="text-[#1A1918] font-semibold">Scope Note:</strong> Classical Hadith
            terminology is adapted strictly as an analytical framework for journalistic provenance
            and source-lineage evaluation. ESANAD Check does not issue formal Islamic Hadith
            authentication rulings, and separates every modern factual verdict from its provenance
            traceability grade.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onStartNewVerification}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1B365D] rounded-md hover:bg-[#132846] transition-colors whitespace-nowrap"
            >
              <span>Verify a Claim Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <figure className="h-full flex flex-col bg-white border border-[#E5DFD5] p-3">
            <div className="relative flex-1 min-h-[260px] overflow-hidden bg-[#F3EFE8]">
              {!plateFailed ? (
                <img
                  src={EDITORIAL_IMAGES.methodologyPlate}
                  alt="Engraved antique brass astrolabe beside preserved archival manuscript folios on pale limestone"
                  referrerPolicy="no-referrer"
                  onError={() => setPlateFailed(true)}
                  className="w-full h-full lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#F3EFE8] to-[#E5DFD5]">
                  <BookOpen className="w-10 h-10 text-[#1B365D] mb-3" />
                  <p className="font-serif text-xl text-[#1A1918]">
                    Classical Transmission Criticism
                  </p>
                </div>
              )}
            </div>
            <figcaption className="pt-3 px-1 flex items-center justify-between text-xs text-[#5E5A54]">
              <span className="font-serif italic">
                Fig. 2 — Precision instruments &amp; preserved transmission folios
              </span>
              <span className="font-mono">PLATE II</span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Four Verification Pillars */}
      <section className="space-y-6">
        <div className="pb-4 border-b border-[#E5DFD5]">
          <p className="text-xs font-mono text-[#5E5A54]">CORE VERIFICATION ARCHITECTURE</p>
          <h2 className="mt-1 font-serif text-3xl font-semibold text-[#1A1918]">
            Four pillars of transparent lineage verification
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PILLARS.map((pillar) => (
            <article
              key={pillar.index}
              className="bg-white border border-[#E5DFD5] p-6 space-y-3"
            >
              <div className="flex items-center justify-between text-xs font-mono text-[#5E5A54]">
                <span>{pillar.index}.</span>
                <span className="text-[#1B365D] font-sans font-medium">
                  {pillar.modernParallel}
                </span>
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#1A1918]">
                {pillar.term}
              </h3>
              <p className="text-sm text-[#5E5A54] leading-relaxed">{pillar.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 5-Tier Isnad Grading Scale */}
      <section className="space-y-6">
        <div className="pb-4 border-b border-[#E5DFD5]">
          <p className="text-xs font-mono text-[#5E5A54]">VERDICT TAXONOMY</p>
          <h2 className="mt-1 font-serif text-3xl font-semibold text-[#1A1918]">
            Five-tier Isnad classification scale
          </h2>
        </div>

        <div className="bg-white border border-[#E5DFD5] divide-y divide-[#E5DFD5]">
          {(Object.keys(VERDICT_META) as VerdictGrade[]).map((grade) => {
            const meta = VERDICT_META[grade];
            return (
              <div
                key={grade}
                className="p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline"
              >
                <div className="md:col-span-4">
                  <span className={`font-serif text-2xl font-semibold ${meta.inkClass}`}>
                    {meta.arabicTerm}
                  </span>
                  <span className="mx-2 text-[#C8BFB1]" aria-hidden="true">
                    /
                  </span>
                  <span className="text-sm font-semibold text-[#1A1918]">
                    {meta.englishLabel}
                  </span>
                </div>
                <p className="md:col-span-8 text-sm text-[#5E5A54] leading-relaxed">
                  {meta.shortDescription}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Human-in-the-Loop Editorial Charter */}
      <section className="bg-white border border-[#E5DFD5] p-8 sm:p-10 space-y-4">
        <p className="text-xs font-mono text-[#1B365D]">HUMAN ACCOUNTABILITY CHARTER</p>
        <h2 className="font-serif text-3xl font-semibold text-[#1A1918]">
          AI accelerates discovery; named humans own the verdict.
        </h2>
        <p className="text-sm sm:text-base text-[#5E5A54] leading-relaxed max-w-3xl">
          Automated verification models excel at locating primary registries, detecting copied
          quotations, and surfacing conflicting sources across languages. However, accountability
          cannot be outsourced to an algorithm. Every ESANAD Check dossier separates preliminary AI
          findings from Human Certified publication, records every editorial override verbatim, and
          exposes all underlying citations for independent public audit.
        </p>
      </section>
    </div>
  );
};
