import type { VerificationDossier } from "../types/esanad";
import {
  CHAIN_COMPLETENESS_LABELS,
  computeCompositeCredibility,
  deriveJournalisticVerdict,
  deriveProvenanceAssessment,
  isSafeHttpUrl,
  LINK_STATUS_META,
  REVIEW_STATUS_META,
  URL_STATUS_META,
} from "./verdictMeta";

export function buildMarkdownReport(dossier: VerificationDossier): string {
  const journalistic = deriveJournalisticVerdict(dossier);
  const provenance = deriveProvenanceAssessment(dossier);
  const review = REVIEW_STATUS_META[dossier.humanReview.status];

  const propositionsSection =
    dossier.claimBreakdown && dossier.claimBreakdown.length > 0
      ? dossier.claimBreakdown
          .map(
            (prop, idx) =>
              `${idx + 1}. **[${prop.ratingLabel}]** ${prop.proposition}\n` +
              `   - Evidence: ${prop.evidenceSummary}` +
              (prop.supportingSources.length > 0
                ? `\n   - Sources: ${prop.supportingSources.join(", ")}`
                : "") +
              (prop.verifiedUrls.length > 0
                ? `\n   - Verified URLs: ${prop.verifiedUrls
                    .filter((u) => isSafeHttpUrl(u.url))
                    .map((u) => u.url)
                    .join(", ")}`
                : "")
          )
          .join("\n\n")
      : `1. **[${journalistic.label}]** ${dossier.matnAnalysis.coreAssertion}\n   - Record: ${dossier.matnAnalysis.verifiedRecord}`;

  const distortionsSection =
    dossier.matnAnalysis.textualDistortions.length > 0
      ? `\n- **Textual Distortions & Omissions:**\n` +
        dossier.matnAnalysis.textualDistortions.map((d) => `  - ${d}`).join("\n")
      : "";

  const chainSection = dossier.isnadChain
    .map((link) => {
      const statusMeta = LINK_STATUS_META[link.linkStatus];
      const statusText = statusMeta.arabicTerm
        ? `${statusMeta.label} (${statusMeta.arabicTerm})`
        : statusMeta.label;
      return (
        `${link.order}. **${link.transmitter}** (${link.stage} — ${link.date})\n` +
        `   - Continuity: ${statusText} | Integrity ('Adalah): ${link.adalahRating} | Accuracy (Dabt): ${link.dabtRating}\n` +
        `   - Record: ${link.summary}` +
        (link.evidenceBasis ? `\n   - Evidence basis: ${link.evidenceBasis}` : "") +
        (isSafeHttpUrl(link.citationUrl)
          ? `\n   - Reference (${URL_STATUS_META[link.urlStatus ?? "verified_citation"].label}): ${link.citationUrl}`
          : link.urlStatus === "unverified_removed"
          ? `\n   - Reference: Unverified link removed`
          : "")
      );
    })
    .join("\n\n");

  const defectsSection =
    dossier.defectsIdentified.length > 0
      ? `\n\n## Evidentiary & Provenance Defects ('Ilal)\n` +
        dossier.defectsIdentified
          .map((d) => `- **[${d.severity}] ${d.term}:** ${d.explanation}`)
          .join("\n")
      : "";

  const sourcesSection = dossier.sourceAssessments
    .map(
      (src) =>
        `- **${src.name}** (${src.sourceType} | Stance: ${src.stance} | Composite: ${computeCompositeCredibility(src)}/100)\n` +
        `  - Indep: ${src.independence} | Prec: ${src.precision} | Primary Access: ${src.primaryAccess} | Transparency: ${src.transparency} | Corroboration: ${src.corroboration}\n` +
        `  - Rationale: ${src.notes}` +
        (src.criteriaBasis
          ? `\n  - Criteria Basis: Indep (${src.criteriaBasis.independence}); Prec (${src.criteriaBasis.precision}); Access (${src.criteriaBasis.primaryAccess}); Transp (${src.criteriaBasis.transparency}); Corrob (${src.criteriaBasis.corroboration})`
          : "") +
        (isSafeHttpUrl(src.url) ? `\n  - URL: ${src.url}` : "")
    )
    .join("\n");

  const evidenceSection = dossier.evidenceCrossChecks
    .map(
      (ev) =>
        `- [${ev.kind.toUpperCase()}] **${ev.title}** (${ev.sourceName}, ${ev.date}): ${ev.detail}` +
        (isSafeHttpUrl(ev.sourceUrl) ? ` (${ev.sourceUrl})` : "")
    )
    .join("\n");

  const urlAuditSection = dossier.urlValidation
    ? `\n\n## Source Link Integrity Check\n` +
      `- In-report verified links: ${dossier.urlValidation.verifiedCitationUrls}\n` +
      `- User reference links: ${dossier.urlValidation.userProvidedUrls}\n` +
      `- Unverified links removed: ${dossier.urlValidation.unverifiedUrlsRemoved}`
    : "";

  const reviewQuestionsSection =
    dossier.humanReviewQuestions.length > 0
      ? `\n\n## Open Questions for Editor\n` +
        dossier.humanReviewQuestions.map((q, idx) => `${idx + 1}. ${q}`).join("\n")
      : "";

  const citationsSection =
    dossier.groundedCitations.length > 0
      ? `\n\n## Retrieved Sources\n` +
        dossier.groundedCitations
          .filter((c) => isSafeHttpUrl(c.url))
          .map((c) => `- ${c.title || c.url}: ${c.url}`)
          .join("\n")
      : "";

  const auditSection = dossier.auditTrail
    .map(
      (entry) =>
        `- ${entry.timestamp} | ${entry.actor} (${entry.actorRole}): ${entry.action} — ${entry.rationale}`
    )
    .join("\n");

  const completenessText =
    CHAIN_COMPLETENESS_LABELS[provenance.chainCompleteness] ?? provenance.chainCompleteness;

  return [
    `# ESANAD Check — Fact-Check Report ${dossier.accessionNumber}`,
    ``,
    `**Headline:** ${dossier.headline}`,
    `**Editorial Status:** ${review.label}`,
    `**Fact-Check Verdict:** ${journalistic.label}`,
    `**Source-Chain Grade (Isnad):** ${provenance.label} (Chain: ${completenessText})`,
    `**Confidence:** ${dossier.confidenceScore}%`,
    `**Assigned Editor:** ${dossier.humanReview.assignedEditor}, ${dossier.humanReview.editorTitle}`,
    `**Category:** ${dossier.category}`,
    ...(dossier.detectedInputType
      ? [`**Input Type:** ${dossier.detectedInputType.replace(/_/g, " ")}`]
      : []),
    ...(dossier.submittedAttachments && dossier.submittedAttachments.length > 0
      ? [
          `**Submitted Attachments:** ${dossier.submittedAttachments
            .map((a) => `${a.name} (${a.kind})`)
            .join(", ")}`,
        ]
      : []),
    ``,
    `> *Method Note: Classical Hadith terms are used here strictly as a transparent guide for checking modern news sources — not as Islamic Hadith rulings.*`,
    ``,
    `## Submitted Claim`,
    `> ${dossier.claimText}`,
    ``,
    `## Summary`,
    dossier.executiveSummary,
    ``,
    `## Claim-by-Claim Breakdown`,
    propositionsSection,
    ``,
    `## Textual Analysis (Matn)`,
    `- **Core Claim:** ${dossier.matnAnalysis.coreAssertion}`,
    `- **Verified Record:** ${dossier.matnAnalysis.verifiedRecord}`,
    `- **Context:** ${dossier.matnAnalysis.contextNotes}${distortionsSection}`,
    ``,
    `## Chain of Transmission (Isnad)`,
    chainSection + defectsSection,
    ``,
    `## Source Credibility Assessment`,
    sourcesSection,
    ``,
    `## Cross-Checked Evidence (Mutaba'at)`,
    evidenceSection + urlAuditSection + reviewQuestionsSection + citationsSection,
    ``,
    `## Human Accountability & History`,
    auditSection,
  ].join("\n");
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
