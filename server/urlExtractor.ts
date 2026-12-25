import { lookup } from "dns/promises";
import net from "net";
import { neutralizePromptDelimiters, parseSafeExternalUrl } from "./validation.ts";

export interface UrlExtractionResult {
  url: string;
  status: "extracted" | "unavailable" | "skipped";
  title?: string;
  publisher?: string;
  author?: string;
  publishedAt?: string;
  excerpt?: string;
  httpStatus?: number;
  reason?: string;
}

const MAX_REDIRECTS = 3;
const FETCH_TIMEOUT_MS = 8_000;
const MAX_RESPONSE_BYTES = 1_200_000;
const MAX_EXCERPT_CHARS = 4_200;

function isPrivateIpAddress(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) {
    const parts = ip.split(".").map((n) => Number.parseInt(n, 10));
    if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true; // Multicast & reserved
    return false;
  }
  if (family === 6) {
    const lower = ip.toLowerCase();
    if (lower === "::" || lower === "::1") return true;
    if (lower.startsWith("fe80:") || lower.startsWith("fc") || lower.startsWith("fd")) return true;
    if (lower.startsWith("ff")) return true;
    if (lower.startsWith("::ffff:")) {
      const mappedV4 = lower.slice(7);
      if (net.isIP(mappedV4) === 4) {
        return isPrivateIpAddress(mappedV4);
      }
      return true;
    }
    return false;
  }
  return true;
}

async function assertPublicHost(urlString: string): Promise<string | null> {
  const safe = parseSafeExternalUrl(urlString);
  if (!safe) return null;

  let parsed: URL;
  try {
    parsed = new URL(safe);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) {
    return isPrivateIpAddress(host) ? null : safe;
  }

  try {
    const records = await lookup(host, { all: true, verbatim: true });
    if (!records || records.length === 0) return null;
    for (const record of records) {
      if (isPrivateIpAddress(record.address)) {
        return null;
      }
    }
    return safe;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000
        ? String.fromCodePoint(code)
        : " ";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x110000
        ? String.fromCodePoint(code)
        : " ";
    });
}

function extractMetaContent(html: string, keys: string[]): string | undefined {
  const metaRegex = /<meta\s+[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = metaRegex.exec(html)) !== null) {
    const tag = match[0];
    const keyMatch = tag.match(/(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i);
    if (!keyMatch) continue;
    const attrKey = keyMatch[1].toLowerCase().trim();
    if (!keys.includes(attrKey)) continue;
    const contentMatch = tag.match(/content\s*=\s*["']([\s\S]*?)["']/i);
    if (contentMatch && contentMatch[1].trim()) {
      return neutralizePromptDelimiters(decodeHtmlEntities(contentMatch[1]).replace(/\s+/g, " ")).slice(0, 240);
    }
  }
  return undefined;
}

function extractHtmlTitle(html: string): string | undefined {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match || !match[1]) return undefined;
  const cleaned = neutralizePromptDelimiters(
    decodeHtmlEntities(match[1].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ")
  ).slice(0, 200);
  return cleaned || undefined;
}

function htmlToPlainText(html: string): string {
  // Prefer <article> or <main> block if present and reasonably substantial
  const articleMatch = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
  const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  const scope =
    articleMatch && articleMatch[1].length > 500
      ? articleMatch[1]
      : mainMatch && mainMatch[1].length > 500
      ? mainMatch[1]
      : html;

  const stripped = scope
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|iframe|form|nav|footer|aside)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/?(p|div|br|h[1-6]|li|blockquote|section|tr)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");

  const decoded = decodeHtmlEntities(stripped)
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();

  return neutralizePromptDelimiters(decoded).slice(0, MAX_EXCERPT_CHARS);
}

async function readBoundedText(response: Response, maxBytes: number): Promise<string> {
  if (!response.body) {
    return (await response.text()).slice(0, maxBytes);
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      if (total + value.byteLength > maxBytes) {
        chunks.push(value.subarray(0, Math.max(0, maxBytes - total)));
        total = maxBytes;
        await reader.cancel().catch(() => undefined);
        break;
      }
      chunks.push(value);
      total += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }

  return new TextDecoder("utf-8", { fatal: false }).decode(
    Buffer.concat(chunks.map((c) => Buffer.from(c)))
  );
}

export async function extractArticleFromUrl(rawUrl: string): Promise<UrlExtractionResult> {
  const safeInitial = parseSafeExternalUrl(rawUrl);
  if (!safeInitial) {
    return {
      url: rawUrl,
      status: "unavailable",
      reason: "URL is not a valid public http(s) address.",
    };
  }

  let currentUrl = safeInitial;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const allowedUrl = await assertPublicHost(currentUrl);
    if (!allowedUrl) {
      return {
        url: safeInitial,
        status: "unavailable",
        reason: "Destination host could not be verified as a public web address.",
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(allowedUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; ESANAD-Check-Verifier/1.0)",
          Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1",
          "Accept-Language": "en-US,en;q=0.9",
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location || hop === MAX_REDIRECTS) {
          return {
            url: safeInitial,
            status: "unavailable",
            httpStatus: response.status,
            reason: "Too many redirects or missing redirect destination.",
          };
        }
        try {
          currentUrl = new URL(location, allowedUrl).toString();
          continue;
        } catch {
          return {
            url: safeInitial,
            status: "unavailable",
            httpStatus: response.status,
            reason: "Invalid redirect address returned by the server.",
          };
        }
      }

      if (!response.ok) {
        const statusText =
          response.status === 401 || response.status === 403
            ? "Access blocked or paywalled by the publisher"
            : response.status === 404
            ? "Page not found"
            : `Publisher server returned HTTP ${response.status}`;
        return {
          url: safeInitial,
          status: "unavailable",
          httpStatus: response.status,
          reason: `${statusText} (HTTP ${response.status}).`,
        };
      }

      const contentType = (response.headers.get("content-type") || "").toLowerCase();
      if (
        !contentType.includes("text/html") &&
        !contentType.includes("application/xhtml+xml") &&
        !contentType.includes("text/plain")
      ) {
        return {
          url: safeInitial,
          status: "unavailable",
          httpStatus: response.status,
          reason: `Unsupported content type (${contentType || "unknown"}) for direct article extraction.`,
        };
      }

      const bodyText = await readBoundedText(response, MAX_RESPONSE_BYTES);
      if (contentType.includes("text/plain")) {
        const cleaned = neutralizePromptDelimiters(bodyText.trim()).slice(0, MAX_EXCERPT_CHARS);
        return {
          url: safeInitial,
          status: cleaned.length > 20 ? "extracted" : "unavailable",
          publisher: new URL(allowedUrl).hostname.replace(/^www\./, ""),
          excerpt: cleaned || undefined,
          httpStatus: response.status,
          reason: cleaned.length > 20 ? undefined : "Retrieved document contained no readable text.",
        };
      }

      const title =
        extractMetaContent(bodyText, ["og:title", "twitter:title"]) ?? extractHtmlTitle(bodyText);
      const description = extractMetaContent(bodyText, [
        "og:description",
        "description",
        "twitter:description",
      ]);
      const publisher =
        extractMetaContent(bodyText, ["og:site_name", "application-name"]) ??
        new URL(allowedUrl).hostname.replace(/^www\./, "");
      const author = extractMetaContent(bodyText, ["author", "article:author"]);
      const publishedAt = extractMetaContent(bodyText, [
        "article:published_time",
        "publishdate",
        "pubdate",
        "dc.date",
        "date",
      ]);

      const plainExcerpt = htmlToPlainText(bodyText);
      const combinedExcerpt =
        plainExcerpt.length >= 120
          ? plainExcerpt
          : [description, plainExcerpt].filter(Boolean).join("\n").slice(0, MAX_EXCERPT_CHARS);

      if (!title && combinedExcerpt.length < 40) {
        return {
          url: safeInitial,
          status: "unavailable",
          httpStatus: response.status,
          reason:
            "Page loaded but no readable article text was accessible (may require JavaScript or login).",
        };
      }

      return {
        url: safeInitial,
        status: "extracted",
        title,
        publisher,
        author,
        publishedAt,
        excerpt: combinedExcerpt || undefined,
        httpStatus: response.status,
      };
    } catch (err: unknown) {
      const errName = (err as { name?: string })?.name;
      return {
        url: safeInitial,
        status: "unavailable",
        reason:
          errName === "AbortError"
            ? "Connection to the publisher timed out after 8 seconds."
            : "Could not retrieve content from the submitted URL (network or access error).",
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    url: safeInitial,
    status: "unavailable",
    reason: "Redirect limit reached while accessing the URL.",
  };
}
