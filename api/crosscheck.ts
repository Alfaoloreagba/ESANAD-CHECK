import type { ServerResponse } from "http";
import { handleCrossCheckRequest } from "../server/engine.js";
import {
  getClientKey,
  readJsonBody,
  sendJson,
  type NodeApiRequest,
} from "../server/httpHelpers.js";

export default async function handler(
  req: NodeApiRequest,
  res: ServerResponse
): Promise<void> {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed." }, { Allow: "POST" });
    return;
  }

  const parsed = await readJsonBody(req);
  if (!parsed.ok) {
    sendJson(res, parsed.status, { error: parsed.error });
    return;
  }

  const result = await handleCrossCheckRequest(parsed.data, getClientKey(req));
  sendJson(res, result.status, result.body, result.headers);
}
