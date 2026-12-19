import type { IncomingMessage, ServerResponse } from "http";

const MAX_BODY_BYTES = 64 * 1024;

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

export async function readJsonBody(
  req: NodeApiRequest
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
  // Vercel's Node runtime often pre-parses req.body for application/json
  if (req.body !== undefined) {
    if (typeof req.body === "string") {
      if (Buffer.byteLength(req.body, "utf8") > MAX_BODY_BYTES) {
        return { ok: false, status: 413, error: "Request payload exceeds the 64 KB limit." };
      }
      try {
        return { ok: true, data: req.body ? JSON.parse(req.body) : {} };
      } catch {
        return { ok: false, status: 400, error: "Malformed JSON request payload." };
      }
    }
    if (Buffer.isBuffer(req.body)) {
      if (req.body.byteLength > MAX_BODY_BYTES) {
        return { ok: false, status: 413, error: "Request payload exceeds the 64 KB limit." };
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
      if (totalBytes > MAX_BODY_BYTES) {
        finish({ ok: false, status: 413, error: "Request payload exceeds the 64 KB limit." });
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
