import React, { useState } from "react";
import { ArrowRight, BookOpen, Download, PlayCircle } from "lucide-react";
import { SITE_ASSETS } from "../data/siteAssets";
import { VERDICT_META } from "../utils/verdictMeta";
import type { VerdictGrade } from "../types/esanad";
import { useLanguage } from "../i18n/LanguageContext";
import { SECONDARY_LABELS } from "../i18n/secondaryLabels";

interface MethodologyViewProps {
  onStartNewVerification: () => void;
}

export const MethodologyView: React.FC<MethodologyViewProps> = ({
  onStartNewVerification,
}) => {
  const { language, t } = useLanguage();
  const [plateFailed, setPlateFailed] = useState(false);

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 lg:py-14 space-y-16">
      {/* Editorial Royal Blue Header Split */}
      <section className="rounded-xl bg-gradient-to-br from-[#0B1E59] via-[#112B7C] to-[#1436A0] text-white p-8 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch shadow-[0_18px_48px_-22px_rgba(11,30,89,0.55)]">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
          <p className="text-xs font-mono font-medium text-[#FB923C] tracking-wider">
            {t.methodology.eyebrow}
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-white leading-[1.08]">
            {t.methodology.heading}
          </h1>
          <p className="text-base text-white/80 leading-relaxed max-w-2xl">
            {t.methodology.intro}
          </p>
          <p className="text-xs text-white/85 bg-white/10 border border-white/15 rounded-md px-4 py-3 max-w-2xl leading-relaxed">
            <strong className="text-[#FED7AA] font-semibold">
              {t.methodology.scopeTitle}{" "}
            </strong>
            {t.methodology.scopeBody}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onStartNewVerification}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] shadow-[0_8px_20px_-8px_rgba(234,88,12,0.7)] transition-colors whitespace-nowrap"
            >
              <span>{t.methodology.verifyNow}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <figure className="h-full flex flex-col bg-white border border-[#DCE3EF] p-3">
            <div className="relative flex-1 min-h-[260px] overflow-hidden bg-[#EDF1F8]">
              {!plateFailed ? (
                <img
                  src={SITE_ASSETS.methodologyPlate}
                  alt="Engraved antique brass astrolabe beside preserved archival manuscript folios on pale limestone"
                  referrerPolicy="no-referrer"
                  onError={() => setPlateFailed(true)}
                  className="w-full h-full lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#EDF1F8] to-[#DCE3EF]">
                  <BookOpen className="w-10 h-10 text-[#1436A0] mb-3" />
                  <p className="font-serif text-xl text-[#0F172A]">
                    {t.methodology.plateCaption}
                  </p>
                </div>
              )}
            </div>
            <figcaption className="pt-3 px-1 flex items-center justify-between text-xs text-[#4C5B73]">
              <span className="font-serif italic">{t.methodology.plateCaption}</span>
              <span className="font-mono">PLATE II</span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Voiceover Video Walkthrough & Download */}
      <section
        id="walkthrough"
        className="esanad-card rounded-xl p-6 sm:p-8 space-y-6 border-t-[3px] border-t-[#EA580C]"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#EA580C] uppercase tracking-wider">
              <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Guided Video Tour • 1:59 HD • CC</span>
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#0F172A]">
              Watch the Voiceover Walkthrough
            </h2>
            <p className="text-sm text-[#4C5B73] max-w-2xl">
              A narrated step-by-step tour covering multi-format claim submission, live official-source checks, scholarship scam red flags, Isnad source chains, human editorial review, and installing ESANAD Check like an app.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="/esanad-explainer.srt"
              download="ESANAD-Check-Explainer-EN.srt"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1436A0] bg-white border border-[#DCE3EF] rounded-md hover:bg-[#EDF1F8] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Captions (SRT)</span>
            </a>
            <a
              href={
                language === "fr"
                  ? "/esanad-explainer-fr.vtt"
                  : language === "ar"
                    ? "/esanad-explainer-ar.vtt"
                    : language === "ha"
                      ? "/esanad-explainer-ha.vtt"
                      : "/esanad-explainer.vtt"
              }
              download={`ESANAD-Check-Explainer-${
                language === "fr" || language === "ar" || language === "ha"
                  ? language.toUpperCase()
                  : "EN"
              }.vtt`}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1436A0] bg-white border border-[#DCE3EF] rounded-md hover:bg-[#EDF1F8] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                VTT (
                {language === "fr" || language === "ar" || language === "ha"
                  ? language.toUpperCase()
                  : "EN"}
                )
              </span>
            </a>
            <a
              href="/esanad-explainer.mp4"
              download="ESANAD-Check-Explainer.mp4"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-md hover:bg-[#C2410C] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download Video (MP4)</span>
            </a>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#DCE3EF] bg-[#0B1E59] aspect-video shadow-[0_14px_36px_-18px_rgba(11,30,89,0.45)]">
          <video
            controls
            preload="metadata"
            playsInline
            poster="/esanad-explainer-poster.jpg"
            className="w-full h-full object-contain block"
          >
            <source src="/esanad-explainer.mp4" type="video/mp4" />
            <track
              kind="captions"
              src="/esanad-explainer.vtt"
              srcLang="en"
              label="English"
              default={language !== "fr" && language !== "ar" && language !== "ha"}
            />
            <track
              kind="captions"
              src="/esanad-explainer-fr.vtt"
              srcLang="fr"
              label="Français"
              default={language === "fr"}
            />
            <track
              kind="captions"
              src="/esanad-explainer-ar.vtt"
              srcLang="ar"
              label="العربية"
              default={language === "ar"}
            />
            <track
              kind="captions"
              src="/esanad-explainer-ha.vtt"
              srcLang="ha"
              label="Hausa"
              default={language === "ha"}
            />
            Your browser does not support embedded video playback.{" "}
            <a href="/esanad-explainer.mp4" download="ESANAD-Check-Explainer.mp4">
              Download the explainer video (MP4)
            </a>
            .
          </video>
        </div>
        <p className="text-xs text-[#55657E]">
          Narration audio is in English; click the <strong className="text-[#0F172A]">CC</strong>{" "}
          menu on the player to switch subtitles between English, Français, العربية, and Hausa.
        </p>
      </section>

      {/* Four Verification Pillars */}
      <section className="space-y-6">
        <div className="pb-4 border-b border-[#DCE3EF]">
          <p className="text-xs font-mono text-[#4C5B73]">{t.methodology.pillarsEyebrow}</p>
          <h2 className="mt-1 font-serif text-3xl font-semibold text-[#0F172A]">
            {t.methodology.pillarsHeading}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {t.methodology.pillars.map((pillar) => (
            <article
              key={pillar.index}
              className="esanad-card rounded-lg border-t-[3px] border-t-[#1436A0] p-6 space-y-3"
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-semibold text-[#1436A0]">{pillar.index}.</span>
                <span className="text-[#EA580C] font-sans font-semibold">
                  {pillar.modernParallel}
                </span>
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#0F172A]">
                {pillar.term}
              </h3>
              <p className="text-sm text-[#4C5B73] leading-relaxed">{pillar.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 4-Tier Isnad Grading Scale */}
      <section className="space-y-6">
        <div className="pb-4 border-b border-[#DCE3EF]">
          <p className="text-xs font-mono text-[#4C5B73]">{t.methodology.scaleEyebrow}</p>
          <h2 className="mt-1 font-serif text-3xl font-semibold text-[#0F172A]">
            {t.methodology.scaleHeading}
          </h2>
        </div>

        <div className="bg-white border border-[#DCE3EF] divide-y divide-[#DCE3EF]">
          {(Object.keys(VERDICT_META) as VerdictGrade[]).map((grade) => {
            const meta = VERDICT_META[grade];
            return (
              <div
                key={grade}
                className="p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline"
              >
                <div className="md:col-span-4 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  {language === "en" ? (
                    <>
                      <span className={`font-serif text-2xl font-semibold ${meta.inkClass}`}>
                        {meta.arabicTerm}
                      </span>
                      <span className="text-[#BCC7DC]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-sm font-semibold text-[#0F172A]">
                        {meta.englishLabel}
                      </span>
                    </>
                  ) : (
                    <span className={`font-serif text-xl font-semibold ${meta.inkClass}`}>
                      {t.verdictLabels[grade]}
                    </span>
                  )}
                </div>
                <p className="md:col-span-8 text-sm text-[#4C5B73] leading-relaxed">
                  {SECONDARY_LABELS[language].verdictDescriptions[grade]}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Editorial Independence & Transparency Highlights (IFCN-aligned) */}
      <section className="space-y-6">
        <div className="pb-4 border-b border-[#DCE3EF]">
          <p className="text-xs font-mono text-[#EA580C]">
            {SECONDARY_LABELS[language].transparencyHighlights.eyebrow}
          </p>
          <h2 className="mt-1 font-serif text-3xl font-semibold text-[#0F172A]">
            {SECONDARY_LABELS[language].transparencyHighlights.heading}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SECONDARY_LABELS[language].transparencyHighlights.items.map((item) => (
            <article
              key={item.title}
              className="bg-white border border-[#DCE3EF] border-t-2 border-t-[#1436A0] rounded-lg p-6 space-y-2.5"
            >
              <h3 className="font-serif text-xl font-semibold text-[#0B1E59]">
                {item.title}
              </h3>
              <p className="text-sm text-[#4C5B73] leading-relaxed">
                {item.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Human-in-the-Loop Editorial Charter */}
      <section className="rounded-xl bg-[#0B1E59] text-white p-8 sm:p-10 space-y-4 border-t-[3px] border-t-[#EA580C] shadow-[0_18px_44px_-22px_rgba(11,30,89,0.55)]">
        <p className="text-xs font-mono font-medium text-[#FB923C] tracking-wider">
          {t.methodology.charterEyebrow}
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
          {t.methodology.charterHeading}
        </h2>
        <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-3xl">
          {t.methodology.charterBody}
        </p>
      </section>
    </div>
  );
};
