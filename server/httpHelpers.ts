import type { IncomingMessage, ServerResponse } from "http";

const DEFAULT_MAX_BODY_BYTES = 64 * 1024;
export const VERIFY_MAX_BODY_BYTES = Math.floor(4.5 * 1024 * 1024);

export type NodeApiRequest = IncomingMessage & {
  body?: unknown;
  method?: string;
  headers: IncomingMessage["headers"];
};

export function applySecurityHeaders(res: ServerResponse): void {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
}

export function sendJson(
  res: ServerResponse,
  status: number,
  body: Record<string, unknown>,
  extraHeaders?: Record<string, string>
): void {
  applySecurityHeaders(res);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      res.setHeader(k, v);
    }
  }
  res.end(JSON.stringify(body));
}

export function getClientKey(req: NodeApiRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]?.trim()) {
    return forwarded[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function formatLimitLabel(maxBytes: number): string {
  if (maxBytes >= 1024 * 1024) {
    return `${(maxBytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.round(maxBytes / 1024)} KB`;
}

export async function readJsonBody(
  req: NodeApiRequest,
  maxBytes: number = DEFAULT_MAX_BODY_BYTES
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
  const limitLabel = formatLimitLabel(maxBytes);

  // Vercel's Node runtime often pre-parses req.body for application/json
  if (req.body !== undefined) {
    if (typeof req.body === "string") {
      if (Buffer.byteLength(req.body, "utf8") > maxBytes) {
        return { ok: false, status: 413, error: `Request payload exceeds the ${limitLabel} limit.` };
      }
      try {
        return { ok: true, data: req.body ? JSON.parse(req.body) : {} };
      } catch {
        return { ok: false, status: 400, error: "Malformed JSON request payload." };
      }
    }
    if (Buffer.isBuffer(req.body)) {
      if (req.body.byteLength > maxBytes) {
        return { ok: false, status: 413, error: `Request payload exceeds the ${limitLabel} limit.` };
      }
      try {
        const text = req.body.toString("utf8");
        return { ok: true, data: text ? JSON.parse(text) : {} };
      } catch {
        return { ok: false, status: 400, error: "Malformed JSON request payload." };
      }
    }
    return { ok: true, data: req.body };
  }

  return await new Promise((resolve) => {
    let totalBytes = 0;
    const chunks: Buffer[] = [];
    let settled = false;

    const finish = (
      result: { ok: true; data: unknown } | { ok: false; status: number; error: string }
    ) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    req.on("data", (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.byteLength;
      if (totalBytes > maxBytes) {
        finish({ ok: false, status: 413, error: `Request payload exceeds the ${limitLabel} limit.` });
        req.destroy();
        return;
      }
      chunks.push(buf);
    });

    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8").trim();
        finish({ ok: true, data: raw ? JSON.parse(raw) : {} });
      } catch {
        finish({ ok: false, status: 400, error: "Malformed JSON request payload." });
      }
    });

    req.on("error", () => {
      finish({ ok: false, status: 400, error: "Failed to read request payload." });
    });
  });
}
