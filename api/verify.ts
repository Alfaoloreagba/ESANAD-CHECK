import type { ServerResponse } from "http";
import { handleVerifyRequest } from "../server/engine.ts";
import {
  getClientKey,
  readJsonBody,
  sendJson,
  VERIFY_MAX_BODY_BYTES,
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

  const parsed = await readJsonBody(req, VERIFY_MAX_BODY_BYTES);
  if (!parsed.ok) {
    sendJson(res, parsed.status, { error: parsed.error });
    return;
  }

  const result = await handleVerifyRequest(parsed.data, getClientKey(req));
  sendJson(res, result.status, result.body, result.headers);
}
