import type {
  AttachmentKind,
  DetectedInputType,
  SubmittedAttachmentMeta,
} from "../types/esanad";
import {
  AUDIO_MIME_BY_FORMAT,
  GROQ_SUPPORTED_AUDIO_FORMATS,
  detectAudioContainer,
  remuxAdtsToM4a,
} from "../../shared/audioFormat";

export const MAX_ATTACHMENTS = 5;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB raw file before client resize
export const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB video for local frame sampling
export const MAX_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB audio upload check
export const MAX_AUDIO_INLINE_BYTES = 2.8 * 1024 * 1024; // Safe inline limit for serverless APIs
export const MAX_TOTAL_UPLOAD_PAYLOAD_BYTES = 3.6 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
export const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);
export const ALLOWED_AUDIO_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
  "audio/ogg",
  "audio/opus",
  "audio/flac",
  "audio/x-flac",
  "audio/webm",
  "audio/aac",
  "audio/aacp",
  "audio/x-aac",
  "audio/amr",
  "audio/3gpp",
  "audio/3gpp2",
  "audio/x-ms-wma",
  "audio/x-caf",
  "audio/aiff",
  "audio/x-aiff",
]);

export interface PreparedAttachment extends SubmittedAttachmentMeta {
  /** Resized image data URLs (1 for image, up to 4 keyframes for video). */
  frameDataUrls: string[];
  /** Base64 payload (no data: prefix) for small audio clips when inline transfer is safe. */
  audioBase64?: string;
  /** Audio format expected by multimodal APIs (mp3, wav, etc.). */
  audioFormat?: string;
  /** Client-side note if media exceeds inline limits or could not be sampled. */
  clientNote?: string;
}

export const INPUT_TYPE_LABELS: Record<
  DetectedInputType,
  { label: string; shortLabel: string; description: string }
> = {
  text_claim: {
    label: "Text Claim",
    shortLabel: "Text",
    description: "Routed to proposition decomposition and live web-grounded verification.",
  },
  article_url: {
    label: "News Article URL",
    shortLabel: "Article URL",
    description: "Retrieves accessible article metadata and excerpts before tracing claims.",
  },
  image: {
    label: "Image Evidence",
    shortLabel: "Image",
    description: "Analyses visible content, embedded text, and contextual cues.",
  },
  video: {
    label: "Video Recording",
    shortLabel: "Video",
    description: "Extracts visual keyframes for inspection and checks speech availability.",
  },
  audio: {
    label: "Audio Recording",
    shortLabel: "Audio",
    description: "Submits audio for transcription and claim extraction where supported.",
  },
  mixed: {
    label: "Combined Multimodal Evidence",
    shortLabel: "Mixed",
    description: "Processes text, links, and media together inside one verification case.",
  },
};

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "";
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function extractUrlsFromText(text: string): string[] {
  const regex = /https?:\/\/[^\s<>"')\]}]+/gi;
  const matches = text.match(regex) ?? [];
  const seen = new Set<string>();
  const valid: string[] = [];

  for (const raw of matches) {
    const trimmed = raw.replace(/[.,;:!?]+$/, "");
    try {
      const parsed = new URL(trimmed);
      if (
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        !parsed.username &&
        !parsed.password &&
        parsed.hostname.includes(".")
      ) {
        const canonical = parsed.toString();
        if (!seen.has(canonical)) {
          seen.add(canonical);
          valid.push(canonical);
        }
      }
    } catch {
      // Skip malformed URL-like text
    }
  }
  return valid.slice(0, 4);
}

export function detectSubmissionInput(
  rawText: string,
  explicitUrls: string[],
  attachments: Array<{ kind: AttachmentKind }>
): {
  type: DetectedInputType;
  allUrls: string[];
  hasMeaningfulText: boolean;
  counts: { urls: number; images: number; videos: number; audio: number };
} {
  const inlineUrls = extractUrlsFromText(rawText);
  const allUrls = Array.from(
    new Set([...explicitUrls.map((u) => u.trim()).filter(Boolean), ...inlineUrls])
  ).slice(0, 4);

  // Strip URLs out to check if user also supplied substantive text beyond a pasted link
  const textWithoutUrls = rawText
    .replace(/https?:\/\/[^\s<>"')\]}]+/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  const hasMeaningfulText = textWithoutUrls.length >= 4;

  const images = attachments.filter((a) => a.kind === "image").length;
  const videos = attachments.filter((a) => a.kind === "video").length;
  const audio = attachments.filter((a) => a.kind === "audio").length;

  const activeModalities: DetectedInputType[] = [];
  if (hasMeaningfulText) activeModalities.push("text_claim");
  if (allUrls.length > 0) activeModalities.push("article_url");
  if (images > 0) activeModalities.push("image");
  if (videos > 0) activeModalities.push("video");
  if (audio > 0) activeModalities.push("audio");

  const type: DetectedInputType =
    activeModalities.length > 1
      ? "mixed"
      : activeModalities[0] ?? "text_claim";

  return {
    type,
    allUrls,
    hasMeaningfulText,
    counts: { urls: allUrls.length, images, videos, audio },
  };
}

export function classifyFileKind(file: File): AttachmentKind | null {
  const mime = (file.type || "").toLowerCase();
  const name = file.name.toLowerCase();

  if (ALLOWED_IMAGE_TYPES.has(mime) || /\.(jpe?g|png|webp|gif)$/.test(name)) {
    return "image";
  }
  if (ALLOWED_VIDEO_TYPES.has(mime) || /\.(mp4|webm|mov)$/.test(name)) {
    return "video";
  }
  if (
    mime.startsWith("audio/") ||
    ALLOWED_AUDIO_TYPES.has(mime) ||
    /\.(mp3|wav|m4a|m4b|m4r|ogg|oga|opus|flac|aac|mpeg|mpga|amr|3gp|3gpp|wma|caf|aiff?|spx)$/.test(name)
  ) {
    return "audio";
  }
  return null;
}

export function getDisplayHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function validateAttachmentFile(file: File): {
  ok: true;
  kind: AttachmentKind;
} | { ok: false; error: string } {
  const kind = classifyFileKind(file);
  if (!kind) {
    return {
      ok: false,
      error: `"${file.name}" is not a supported file format. Upload JPG, PNG, WebP, GIF images; MP4, WebM, MOV videos; or any standard audio voice note (MP3, WAV, M4A, AAC, OGG, OPUS, FLAC, AMR, 3GP, WebM, etc.).`,
    };
  }
  if (file.size <= 0) {
    return { ok: false, error: `"${file.name}" appears to be empty.` };
  }
  if (kind === "image" && file.size > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: `"${file.name}" (${formatFileSize(file.size)}) exceeds the 8 MB image limit.`,
    };
  }
  if (kind === "video" && file.size > MAX_VIDEO_BYTES) {
    return {
      ok: false,
      error: `"${file.name}" (${formatFileSize(file.size)}) exceeds the 25 MB video limit.`,
    };
  }
  if (kind === "audio" && file.size > MAX_AUDIO_BYTES) {
    return {
      ok: false,
      error: `"${file.name}" (${formatFileSize(file.size)}) exceeds the 15 MB audio limit.`,
    };
  }
  return { ok: true, kind };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image file."));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to read file contents."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file contents."));
    reader.readAsDataURL(file);
  });
}

function canvasToJpegDataUrl(
  source: HTMLImageElement | HTMLVideoElement,
  sourceWidth: number,
  sourceHeight: number,
  maxDimension: number,
  quality: number
): string {
  const scale = Math.min(1, maxDimension / Math.max(sourceWidth, sourceHeight, 1));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable in this browser.");
  }
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

function deriveAudioFormat(file: File): string {
  const mime = (file.type || "").toLowerCase();
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (mime.includes("wav") || ext === "wav") return "wav";
  if (mime.includes("flac") || ext === "flac") return "flac";
  if (mime.includes("opus") || ext === "opus") return "opus";
  if (mime.includes("ogg") || ext === "ogg" || ext === "oga") return "ogg";
  if (mime.includes("mp4") || mime.includes("m4a") || ext === "m4a" || ext === "mp4" || ext === "m4b" || ext === "m4r") return "m4a";
  if (mime.includes("aac") || ext === "aac") return "aac";
  if (mime.includes("webm") || ext === "webm") return "webm";
  if (mime.includes("amr") || ext === "amr") return "amr";
  if (mime.includes("3gpp") || ext === "3gp" || ext === "3gpp") return "3gp";
  if (mime.includes("wma") || ext === "wma") return "wma";
  if (mime.includes("caf") || ext === "caf") return "caf";
  if (mime.includes("aiff") || ext === "aiff" || ext === "aif") return "aiff";
  if (ext === "mpeg" || ext === "mpga") return ext;
  if (mime.includes("mpeg") || mime.includes("mp3") || ext === "mp3") return "mp3";
  return ext && /^[a-z0-9]{2,5}$/.test(ext) ? ext : "mp3";
}

function encodeMonoWavBytes(samples: Float32Array, sampleRate: number): Uint8Array {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, "data");
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Uint8Array(buffer);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Transcodes browser-decodable audio (such as Android/iOS .aac voice notes)
 * into compact 16 kHz mono WAV so Groq Whisper accepts it without server ffmpeg.
 */
async function transcodeAudioToWavBase64(
  file: File
): Promise<{ base64: string; sizeBytes: number; durationSec?: number } | null> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  try {
    const arrayBuf = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
    const targetRate = 16_000;
    // Cap at 85s so 16kHz mono 16-bit WAV stays under ~2.7 MB inline upload budget
    const maxDurationSec = Math.min(decoded.duration, 85);
    const frameCount = Math.max(1, Math.floor(maxDurationSec * targetRate));
    const offline = new OfflineAudioContext(1, frameCount, targetRate);
    const src = offline.createBufferSource();
    src.buffer = decoded;
    src.connect(offline.destination);
    src.start(0);
    const rendered = await offline.startRendering();
    const wavBytes = encodeMonoWavBytes(rendered.getChannelData(0), targetRate);
    if (wavBytes.length > MAX_AUDIO_INLINE_BYTES) return null;
    return {
      base64: bytesToBase64(wavBytes),
      sizeBytes: wavBytes.length,
      durationSec: decoded.duration,
    };
  } catch {
    return null;
  } finally {
    void ctx.close().catch(() => {});
  }
}

function readAudioDuration(url: string): Promise<number | undefined> {
  return new Promise((resolve) => {
    const audio = document.createElement("audio");
    audio.preload = "metadata";
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(undefined);
    }, 3000);
    const cleanup = () => {
      window.clearTimeout(timer);
      audio.src = "";
    };
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : undefined;
      cleanup();
      resolve(dur);
    };
    audio.onerror = () => {
      cleanup();
      resolve(undefined);
    };
    audio.src = url;
  });
}

async function sampleVideoFrames(file: File): Promise<{
  frames: string[];
  thumbnail?: string;
  durationSec?: number;
  width?: number;
  height?: number;
  clientNote?: string;
}> {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error("Video metadata timed out.")), 8000);
      video.onloadedmetadata = () => {
        window.clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timer);
        reject(new Error("This video format could not be decoded in the browser."));
      };
      video.src = objectUrl;
    });

    const durationSec = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : undefined;
    const width = video.videoWidth || undefined;
    const height = video.videoHeight || undefined;

    if (!width || !height) {
      return {
        frames: [],
        durationSec,
        clientNote: "Video dimensions could not be read; no visual frames were extracted.",
      };
    }

    const seekPositions = durationSec
      ? durationSec < 2
        ? [0.1]
        : [
            durationSec * 0.1,
            durationSec * 0.35,
            durationSec * 0.65,
            durationSec * 0.9,
          ]
      : [0];

    const frames: string[] = [];
    for (const pos of seekPositions) {
      try {
        await new Promise<void>((resolve, reject) => {
          const timer = window.setTimeout(() => reject(new Error("Frame seek timed out.")), 4000);
          video.onseeked = () => {
            window.clearTimeout(timer);
            resolve();
          };
          video.onerror = () => {
            window.clearTimeout(timer);
            reject(new Error("Frame seek failed."));
          };
          video.currentTime = Math.max(0, Math.min(pos, (durationSec ?? 1) - 0.05));
        });
        const frameUrl = canvasToJpegDataUrl(video, width, height, 960, 0.72);
        frames.push(frameUrl);
      } catch {
        // Keep any frames already extracted
      }
    }

    const thumbnail = frames[0]
      ? await loadImageElement(frames[0])
          .then((img) => canvasToJpegDataUrl(img, img.naturalWidth, img.naturalHeight, 260, 0.62))
          .catch(() => undefined)
      : undefined;

    return {
      frames,
      thumbnail,
      durationSec,
      width,
      height,
      clientNote:
        frames.length > 0
          ? `Extracted ${frames.length} visual ${frames.length === 1 ? "keyframe" : "keyframes"}. Audio-track transcription from video files is not performed directly; add a transcript or separate audio clip if needed.`
          : "No visual frames could be extracted from this video file.",
    };
  } catch (err: unknown) {
    return {
      frames: [],
      clientNote:
        err instanceof Error
          ? err.message
          : "Could not sample video frames in this browser.",
    };
  } finally {
    video.src = "";
    URL.revokeObjectURL(objectUrl);
  }
}

export async function prepareAttachment(file: File): Promise<PreparedAttachment> {
  const check = validateAttachmentFile(file);
  if (!check.ok) {
    throw new Error(check.error);
  }

  const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const kind = check.kind;

  if (kind === "image") {
    const rawDataUrl = await readFileAsDataUrl(file);
    const img = await loadImageElement(rawDataUrl);
    const width = img.naturalWidth;
    const height = img.naturalHeight;
    const uploadFrame = canvasToJpegDataUrl(img, width, height, 1280, 0.78);
    const preview = canvasToJpegDataUrl(img, width, height, 280, 0.68);
    return {
      id,
      name: file.name,
      kind,
      mimeType: "image/jpeg",
      sizeBytes: file.size,
      width,
      height,
      frameCount: 1,
      previewDataUrl: preview,
      frameDataUrls: [uploadFrame],
    };
  }

  if (kind === "video") {
    const sampled = await sampleVideoFrames(file);
    return {
      id,
      name: file.name,
      kind,
      mimeType: file.type || "video/mp4",
      sizeBytes: file.size,
      width: sampled.width,
      height: sampled.height,
      durationSec: sampled.durationSec,
      frameCount: sampled.frames.length,
      previewDataUrl: sampled.thumbnail,
      frameDataUrls: sampled.frames,
      clientNote: sampled.clientNote,
    };
  }

  // Audio: sniff real container bytes, losslessly wrap raw ADTS .aac -> .m4a,
  // or transcode any non-native/oversized audio via browser Web Audio API to 16 kHz mono WAV.
  const objUrl = URL.createObjectURL(file);
  const durationSec = await readAudioDuration(objUrl).finally(() =>
    URL.revokeObjectURL(objUrl)
  );
  const derivedFormat = deriveAudioFormat(file);
  const rawBytes = new Uint8Array(await file.arrayBuffer());
  const detectedContainer = detectAudioContainer(rawBytes, derivedFormat);

  // 1) Raw ADTS .aac: wrap losslessly into standard .m4a (instant, zero quality loss)
  if (detectedContainer === "aac_adts") {
    const m4aBytes = remuxAdtsToM4a(rawBytes);
    if (m4aBytes && m4aBytes.length <= MAX_AUDIO_INLINE_BYTES) {
      return {
        id,
        name: file.name,
        kind,
        mimeType: "audio/mp4",
        sizeBytes: file.size,
        durationSec,
        frameDataUrls: [],
        audioBase64: bytesToBase64(m4aBytes),
        audioFormat: "m4a",
      };
    }
  }

  // 2) Already a Whisper-native container within inline upload budget (use real sniffed format!)
  if (
    GROQ_SUPPORTED_AUDIO_FORMATS.has(detectedContainer) &&
    rawBytes.length <= MAX_AUDIO_INLINE_BYTES
  ) {
    return {
      id,
      name: file.name,
      kind,
      mimeType: AUDIO_MIME_BY_FORMAT[detectedContainer] || file.type || `audio/${detectedContainer}`,
      sizeBytes: file.size,
      durationSec,
      frameDataUrls: [],
      audioBase64: bytesToBase64(rawBytes),
      audioFormat: detectedContainer,
    };
  }

  // 3) Exotic format (.amr, .3gp, .wma, .caf, .aiff, etc.), un-remuxed ADTS, or oversized clip:
  //    try browser Web Audio transcoding to compact 16 kHz mono WAV.
  const converted = await transcodeAudioToWavBase64(file);
  if (converted) {
    return {
      id,
      name: file.name,
      kind,
      mimeType: "audio/wav",
      sizeBytes: file.size,
      durationSec: durationSec ?? converted.durationSec,
      frameDataUrls: [],
      audioBase64: converted.base64,
      audioFormat: "wav",
    };
  }

  if (file.size > MAX_AUDIO_INLINE_BYTES) {
    return {
      id,
      name: file.name,
      kind,
      mimeType: file.type || `audio/${derivedFormat}`,
      sizeBytes: file.size,
      durationSec,
      frameDataUrls: [],
      audioFormat: derivedFormat,
      clientNote: `Audio file (${formatFileSize(file.size)}) exceeds the 2.8 MB inline transcription limit. Trim or compress the clip, or paste its transcript directly.`,
    };
  }

  // 4) Last resort: forward bytes to server (server also runs ADTS->M4A remux & Gemini fallback)
  return {
    id,
    name: file.name,
    kind,
    mimeType: file.type || `audio/${derivedFormat}`,
    sizeBytes: file.size,
    durationSec,
    frameDataUrls: [],
    audioBase64: bytesToBase64(rawBytes),
    audioFormat: detectedContainer !== "unknown" && detectedContainer !== "aac_adts"
      ? detectedContainer
      : derivedFormat,
  };
}

export function estimateAttachmentsPayloadBytes(
  attachments: PreparedAttachment[]
): number {
  let bytes = 0;
  for (const att of attachments) {
    for (const frame of att.frameDataUrls) {
      bytes += frame.length;
    }
    if (att.audioBase64) {
      bytes += att.audioBase64.length;
    }
  }
  return bytes;
}

export function getVerificationStages(type: DetectedInputType): string[] {
  switch (type) {
    case "article_url":
      return [
        "Fetching accessible article metadata & publication excerpt",
        "Extracting independently verifiable claims from the source",
        "Searching live sources & tracing chain of transmission",
        "Drafting preliminary AI dossier for human editorial review",
      ];
    case "image":
      return [
        "Inspecting image content, visible text & contextual cues",
        "Extracting verifiable factual claims from the visual evidence",
        "Searching live sources & validating citation URLs",
        "Drafting preliminary AI dossier for human editorial review",
      ];
    case "video":
      return [
        "Reviewing extracted visual keyframes & media metadata",
        "Identifying claims & checking source provenance clues",
        "Searching live sources & validating citation URLs",
        "Drafting preliminary AI dossier for human editorial review",
      ];
    case "audio":
      return [
        "Checking audio transcription capability & extracting speech",
        "Identifying verifiable statements from the recording",
        "Searching live sources & tracing provenance links",
        "Drafting preliminary AI dossier for human editorial review",
      ];
    case "mixed":
      return [
        "Processing combined links, text & attached media evidence",
        "Cross-linking extracted claims across all submitted formats",
        "Searching live sources & tracing evidence-only lineage",
        "Drafting preliminary AI dossier for human editorial review",
      ];
    case "text_claim":
    default:
      return [
        "Breaking statement into independently verifiable propositions",
        "Searching live sources & validating citation URLs",
        "Tracing evidence-only lineage (marking unknown links explicitly)",
        "Drafting preliminary AI dossier for human editorial review",
      ];
  }
}
