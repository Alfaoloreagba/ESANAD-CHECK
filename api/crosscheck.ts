import type { ServerResponse } from "http";
import { handleCrossCheckRequest } from "../server/engine.ts";
import { verifyFirebaseBearerToken } from "../server/firebaseAuth.ts";
import {
  getClientKey,
  readJsonBody,
  sendJson,
  type NodeApiRequest,
} from "../server/httpHelpers.ts";

export default async function handler(
  req: NodeApiRequest,
  res: ServerResponse
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed." }, { Allow: "POST" });
    return;
  }

  const authHeader =
    typeof req.headers.authorization === "string"
      ? req.headers.authorization
      : Array.isArray(req.headers.authorization)
        ? req.headers.authorization[0]
        : undefined;
  const authResult = await verifyFirebaseBearerToken(authHeader);
  if (!authResult.ok) {
    sendJson(res, authResult.status, { error: authResult.error });
    return;
  }

  const parsed = await readJsonBody(req);
  if (!parsed.ok) {
    sendJson(res, parsed.status, { error: parsed.error });
    return;
  }

  const rateKey = `uid:${authResult.uid}:${getClientKey(req)}`;
  const result = await handleCrossCheckRequest(parsed.data, rateKey);
  sendJson(res, result.status, result.body, result.headers);
}
