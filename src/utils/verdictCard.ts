import type { JournalisticRating, VerificationDossier } from "../types/esanad";
import {
  deriveJournalisticVerdict,
  formatShortDate,
  isSafeHttpUrl,
  REVIEW_STATUS_META,
} from "./verdictMeta";

const LOGO_PATH = "/assets/aistudio/SAVE_20261223_082009_986421e3.png";

const VERDICT_PALETTE: Record<
  JournalisticRating,
  { bg: string; fg: string; badge: string }
> = {
  true: { bg: "#0F6A3C", fg: "#FFFFFF", badge: "TRUE" },
  mostly_true: { bg: "#15803D", fg: "#FFFFFF", badge: "MOSTLY TRUE" },
  mixed: { bg: "#B45309", fg: "#FFFFFF", badge: "MISLEADING / MIXED" },
  unverified: { bg: "#475569", fg: "#FFFFFF", badge: "UNVERIFIED" },
  mostly_false: { bg: "#C2410C", fg: "#FFFFFF", badge: "MOSTLY FALSE" },
  false: { bg: "#B91C1C", fg: "#FFFFFF", badge: "FALSE" },
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = "";

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length === maxLines - 1) {
        let last = word;
        const rest = words.slice(i + 1).join(" ");
        if (rest) last = `${word} ${rest}`;
        while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
          last = last.slice(0, -1).trimEnd();
        }
        lines.push(`${last}…`);
        return lines;
      }
      current = word;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function extractDomain(url?: string): string | null {
  if (!url || !isSafeHttpUrl(url)) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export async function generateVerdictCardBlob(
  dossier: VerificationDossier
): Promise<Blob> {
  const SIZE = 1080;
  const PAD = 72;
  const CONTENT_W = SIZE - PAD * 2;

  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context is not available in this browser.");

  const journalistic = deriveJournalisticVerdict(dossier);
  const palette = VERDICT_PALETTE[journalistic.rating] ?? VERDICT_PALETTE.unverified;
  const reviewMeta = REVIEW_STATUS_META[dossier.humanReview.status];

  // Background
  ctx.fillStyle = "#F6F8FC";
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Subtle decorative card shell
  drawRoundedRect(ctx, 36, 36, SIZE - 72, SIZE - 72, 24);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#DCE3EF";
  ctx.stroke();

  // Top Royal Blue + Orange Accent Bar
  ctx.save();
  drawRoundedRect(ctx, 36, 36, SIZE - 72, 18, 9);
  ctx.clip();
  ctx.fillStyle = "#0B1E59";
  ctx.fillRect(36, 36, (SIZE - 72) * 0.72, 18);
  ctx.fillStyle = "#EA580C";
  ctx.fillRect(36 + (SIZE - 72) * 0.72, 36, (SIZE - 72) * 0.28, 18);
  ctx.restore();

  // Header Row: Official Logo + Accession Meta
  const logoImg = await loadImage(LOGO_PATH);
  if (logoImg) {
    const targetH = 62;
    const ratio = logoImg.width / Math.max(1, logoImg.height);
    const targetW = Math.min(260, targetH * ratio);
    ctx.drawImage(logoImg, PAD, 84, targetW, targetH);
  } else {
    ctx.fillStyle = "#0B1E59";
    ctx.font = 'bold 34px Georgia, "Times New Roman", serif';
    ctx.fillText("ESANAD Check", PAD, 128);
  }

  ctx.textAlign = "right";
  ctx.fillStyle = "#EA580C";
  ctx.font = 'bold 20px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(dossier.accessionNumber, SIZE - PAD, 110);
  ctx.fillStyle = "#4C5B73";
  ctx.font = '500 18px ui-sans-serif, system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${formatShortDate(dossier.submittedAt)}  •  ${dossier.category}`,
    SIZE - PAD,
    138
  );
  ctx.textAlign = "left";

  // Divider
  ctx.fillStyle = "#DCE3EF";
  ctx.fillRect(PAD, 168, CONTENT_W, 2);

  // Verdict Banner
  const bannerY = 198;
  const bannerH = 98;
  drawRoundedRect(ctx, PAD, bannerY, CONTENT_W, bannerH, 16);
  ctx.fillStyle = palette.bg;
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.font = '600 17px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
  ctx.fillText("FACT-CHECK VERDICT", PAD + 30, bannerY + 34);

  ctx.fillStyle = palette.fg;
  ctx.font = 'bold 42px Georgia, "Times New Roman", serif';
  const verdictText = journalistic.label || palette.badge;
  ctx.fillText(verdictText, PAD + 30, bannerY + 78);

  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.font = 'bold 22px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`${dossier.confidenceScore}% CONF.`, SIZE - PAD - 30, bannerY + 46);
  ctx.font = '500 17px ui-sans-serif, system-ui, -apple-system, sans-serif';
  ctx.fillText(
    reviewMeta.isHumanCertified ? "EDITOR CERTIFIED" : "PRELIMINARY CHECK",
    SIZE - PAD - 30,
    bannerY + 76
  );
  ctx.textAlign = "left";

  let cursorY = bannerY + bannerH + 34;

  // Optional Education Scam Risk Alert Strip
  const riskLevel = dossier.educationContext?.scamRiskLevel;
  if (riskLevel === "high" || riskLevel === "moderate") {
    const stripH = 48;
    drawRoundedRect(ctx, PAD, cursorY, CONTENT_W, stripH, 10);
    ctx.fillStyle = riskLevel === "high" ? "#FEF2F2" : "#FFFBEB";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = riskLevel === "high" ? "#FCA5A5" : "#FCD34D";
    ctx.stroke();

    ctx.fillStyle = riskLevel === "high" ? "#B91C1C" : "#92400E";
    ctx.font = 'bold 19px ui-sans-serif, system-ui, -apple-system, sans-serif';
    ctx.fillText(
      riskLevel === "high"
        ? "ALERT: HIGH EDUCATION SCAM RISK — DO NOT PAY UNVERIFIED FEES"
        : "CAUTION: VERIFY DEADLINES & FEES ON OFFICIAL PORTALS FIRST",
      PAD + 20,
      cursorY + 31
    );
    cursorY += stripH + 28;
  }

  // Headline
  ctx.fillStyle = "#0B1E59";
  ctx.font = 'bold 42px Georgia, "Times New Roman", serif';
  const headlineLines = wrapLines(ctx, dossier.headline, CONTENT_W, 3);
  for (const line of headlineLines) {
    ctx.fillText(line, PAD, cursorY + 38);
    cursorY += 54;
  }

  cursorY += 20;

  // Thin accent rule
  ctx.fillStyle = "#EA580C";
  ctx.fillRect(PAD, cursorY, 84, 4);
  cursorY += 28;

  // Executive Summary
  ctx.fillStyle = "#334155";
  ctx.font = '400 25px ui-sans-serif, system-ui, -apple-system, sans-serif';
  const summaryLines = wrapLines(ctx, dossier.executiveSummary, CONTENT_W, 5);
  for (const line of summaryLines) {
    ctx.fillText(line, PAD, cursorY + 24);
    cursorY += 38;
  }

  // Top Verified Source Card near bottom
  const topSource =
    dossier.groundedCitations.find((c) => isSafeHttpUrl(c.url)) ||
    dossier.sourceAssessments.find((s) => isSafeHttpUrl(s.url));
  const sourceDomain = extractDomain(topSource?.url);
  const sourceTitle =
    (topSource && "title" in topSource && topSource.title) ||
    (topSource && "name" in topSource && topSource.name) ||
    sourceDomain;

  const sourceBoxY = 824;
  drawRoundedRect(ctx, PAD, sourceBoxY, CONTENT_W, 92, 12);
  ctx.fillStyle = "#EDF1F8";
  ctx.fill();

  ctx.fillStyle = "#1436A0";
  ctx.font = 'bold 16px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
  ctx.fillText("TOP VERIFIED SOURCE", PAD + 24, sourceBoxY + 32);

  ctx.fillStyle = "#0F172A";
  ctx.font = '600 22px ui-sans-serif, system-ui, -apple-system, sans-serif';
  const sourceLabel = sourceTitle
    ? `${sourceTitle}${sourceDomain && !String(sourceTitle).includes(sourceDomain) ? ` (${sourceDomain})` : ""}`
    : "See full source chain & audit trail inside the report";
  const sourceLines = wrapLines(ctx, String(sourceLabel), CONTENT_W - 48, 1);
  ctx.fillText(sourceLines[0] || "", PAD + 24, sourceBoxY + 67);

  // Footer Bar
  const footerY = 944;
  drawRoundedRect(ctx, 36, footerY, SIZE - 72, 100, 0);
  ctx.save();
  drawRoundedRect(ctx, 36, footerY, SIZE - 72, 100, 22);
  ctx.clip();
  ctx.fillStyle = "#0B1E59";
  ctx.fillRect(36, footerY - 24, SIZE - 72, 124);
  ctx.restore();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = 'bold 20px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
  ctx.fillText("VERIFY BEFORE YOU SHARE  •  ESANAD CHECK", PAD, footerY + 46);

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = '400 18px ui-sans-serif, system-ui, -apple-system, sans-serif';
  const originHost =
    typeof window !== "undefined" ? window.location.host : "esanad-check.app";
  ctx.fillText(
    `Independent Education Fact-Checking  •  ${originHost}/report/${dossier.accessionNumber}`,
    PAD,
    footerY + 76
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to encode verdict card PNG."));
    }, "image/png");
  });
}

export async function downloadVerdictCardPng(
  dossier: VerificationDossier
): Promise<void> {
  const blob = await generateVerdictCardBlob(dossier);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ESANAD-${dossier.accessionNumber}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function shareVerdictCardImage(
  dossier: VerificationDossier
): Promise<"shared" | "downloaded" | "cancelled"> {
  const blob = await generateVerdictCardBlob(dossier);
  const filename = `ESANAD-${dossier.accessionNumber}.png`;
  const journalistic = deriveJournalisticVerdict(dossier);
  const reportUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/report/${encodeURIComponent(dossier.accessionNumber)}`
      : "";
  const shareText = `${dossier.headline} — ${journalistic.label} (${dossier.accessionNumber})${
    reportUrl ? `\n${reportUrl}` : ""
  }`;

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    const file = new File([blob], filename, { type: "image/png" });
    const canShareFiles =
      typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
    if (canShareFiles) {
      try {
        await navigator.share({
          files: [file],
          title: `ESANAD Check: ${dossier.accessionNumber}`,
          text: shareText,
        });
        return "shared";
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return "cancelled";
        }
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "downloaded";
}
