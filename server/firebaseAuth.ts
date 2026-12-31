import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FIREBASE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let cachedProjectId: string | null = null;
let cachedCerts: { map: Record<string, string>; expiresAtMs: number } | null = null;

function resolveFirebaseProjectId(): string | null {
  if (cachedProjectId) return cachedProjectId;

  const envId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.VITE_FIREBASE_PROJECT_ID?.trim() ||
    "";
  if (envId) {
    cachedProjectId = envId;
    return cachedProjectId;
  }

  try {
    const configPath = path.resolve(__dirname, "..", "firebase-applet-config.json");
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf8")) as {
        projectId?: unknown;
      };
      if (typeof parsed.projectId === "string" && parsed.projectId.trim()) {
        cachedProjectId = parsed.projectId.trim();
        return cachedProjectId;
      }
    }
  } catch {
    // Fall through to null if config cannot be read
  }

  return null;
}

async function fetchGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < cachedCerts.expiresAtMs) {
    return cachedCerts.map;
  }

  const response = await fetch(FIREBASE_CERTS_URL, {
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`Unable to fetch Firebase public keys (HTTP ${response.status}).`);
  }

  const certs = (await response.json()) as Record<string, string>;
  const cacheControl = response.headers.get("cache-control") ?? "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSec = maxAgeMatch ? Math.max(60, Number.parseInt(maxAgeMatch[1], 10)) : 3600;

  cachedCerts = {
    map: certs,
    expiresAtMs: now + ttlSec * 1000,
  };
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const raw = Buffer.from(segment, "base64url").toString("utf8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export type VerifiedTokenResult =
  | { ok: true; uid: string; email?: string; emailVerified: boolean }
  | { ok: false; status: number; error: string };

export async function verifyFirebaseBearerToken(
  authHeader: string | undefined
): Promise<VerifiedTokenResult> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      ok: false,
      status: 401,
      error: "Please sign in to run a targeted live cross-check.",
    };
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token || token.length > 8192) {
    return { ok: false, status: 401, error: "Invalid authentication token." };
  }

  const projectId = resolveFirebaseProjectId();
  if (!projectId) {
    return {
      ok: false,
      status: 503,
      error: "Authentication verification is not configured on this server.",
    };
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    return { ok: false, status: 401, error: "Malformed authentication token." };
  }

  const [headerB64, payloadB64, sigB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: unknown; kid?: unknown }>(headerB64);
  const payload = decodeBase64UrlJson<{
    aud?: unknown;
    iss?: unknown;
    sub?: unknown;
    exp?: unknown;
    iat?: unknown;
    email?: unknown;
    email_verified?: unknown;
  }>(payloadB64);

  if (!header || !payload || header.alg !== "RS256" || typeof header.kid !== "string") {
    return { ok: false, status: 401, error: "Unsupported or malformed authentication token." };
  }

  let certs: Record<string, string>;
  try {
    certs = await fetchGooglePublicCerts(false);
    if (!certs[header.kid]) {
      certs = await fetchGooglePublicCerts(true);
    }
  } catch {
    return {
      ok: false,
      status: 503,
      error: "Unable to validate sign-in right now. Please try again shortly.",
    };
  }

  const cert = certs[header.kid];
  if (!cert) {
    return { ok: false, status: 401, error: "Your sign-in session could not be verified." };
  }

  const signingInput = `${headerB64}.${payloadB64}`;
  let isSigValid = false;
  try {
    const signature = Buffer.from(sigB64, "base64url");
    isSigValid = crypto.verify(
      "RSA-SHA256",
      Buffer.from(signingInput, "utf8"),
      cert,
      signature
    );
  } catch {
    isSigValid = false;
  }
  if (!isSigValid) {
    return { ok: false, status: 401, error: "Authentication token signature is invalid." };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;

  if (payload.aud !== projectId) {
    return { ok: false, status: 401, error: "Authentication token audience mismatch." };
  }
  if (payload.iss !== expectedIssuer) {
    return { ok: false, status: 401, error: "Authentication token issuer mismatch." };
  }
  if (typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 128) {
    return { ok: false, status: 401, error: "Authentication token subject is missing." };
  }
  if (typeof payload.exp !== "number" || payload.exp <= nowSec) {
    return { ok: false, status: 401, error: "Your sign-in session expired. Please sign in again." };
  }
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 60) {
    return { ok: false, status: 401, error: "Authentication token timestamp is invalid." };
  }

  return {
    ok: true,
    uid: payload.sub,
    email: typeof payload.email === "string" ? payload.email : undefined,
    emailVerified: Boolean(payload.email_verified),
  };
}
