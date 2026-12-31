/**
 * Lazy-loaded free client-side OCR using tesseract.js.
 * Reads text directly out of uploaded screenshots, exam circulars, and scholarship
 * flyers in the browser so text-only reasoning models + live web search can verify
 * image-only submissions without requiring paid vision API credits.
 */

const MAX_OCR_FRAMES = 2;
const MAX_OCR_CHARS = 2500;
const OCR_TIMEOUT_MS = 25_000;

function cleanOcrText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractTextFromImageFrames(
  frameDataUrls: string[]
): Promise<string> {
  const frames = frameDataUrls
    .filter((u) => typeof u === "string" && u.startsWith("data:image/"))
    .slice(0, MAX_OCR_FRAMES);
  if (frames.length === 0) return "";

  let worker: Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>> | null = null;
  try {
    const tesseract = await import("tesseract.js");
    worker = await tesseract.createWorker("eng");

    const chunks: string[] = [];
    for (const frame of frames) {
      const result = await Promise.race([
        worker.recognize(frame),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), OCR_TIMEOUT_MS)),
      ]);
      const text = cleanOcrText(result?.data?.text ?? "");
      if (text.length >= 4) {
        chunks.push(text);
      }
    }

    return chunks.join("\n\n").slice(0, MAX_OCR_CHARS).trim();
  } catch {
    // Graceful fallback: never block submission if WASM/worker/CDN is unavailable
    return "";
  } finally {
    if (worker) {
      try {
        await worker.terminate();
      } catch {
        // Ignore termination cleanup errors
      }
    }
  }
}
