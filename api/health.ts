import type { ServerResponse } from "http";
import { getHealthPayload } from "../server/engine.ts";
import { sendJson, type NodeApiRequest } from "../server/httpHelpers.ts";

export default function handler(req: NodeApiRequest, res: ServerResponse): void {
  if (req.method !== "GET" && req.method !== "HEAD") {
    sendJson(res, 405, { error: "Method not allowed." }, { Allow: "GET, HEAD" });
    return;
  }
  sendJson(res, 200, getHealthPayload());
}
