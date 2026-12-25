import "dotenv/config";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import {
  getHealthPayload,
  handleCrossCheckRequest,
  handleVerifyRequest,
} from "./server/engine.ts";
import { applySecurityHeaders } from "./server/httpHelpers.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function sendEngineResult(
  res: Response,
  result: { status: number; body: Record<string, unknown>; headers?: Record<string, string> }
): void {
  if (result.headers) {
    for (const [k, v] of Object.entries(result.headers)) {
      res.setHeader(k, v);
    }
  }
  res.status(result.status).json(result.body);
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  // Baseline security headers
  app.use((_req: Request, res: Response, next: NextFunction) => {
    applySecurityHeaders(res);
    next();
  });

  app.use("/api/verify", express.json({ limit: "4.5mb" }));
  app.use(express.json({ limit: "64kb" }));

  // Return structured JSON errors for malformed or oversized JSON payloads
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    const parseErr = err as { type?: string; status?: number };
    if (
      parseErr?.type === "entity.parse.failed" ||
      (err instanceof SyntaxError && parseErr?.status === 400)
    ) {
      res.status(400).json({ error: "Malformed JSON request payload." });
      return;
    }
    if (parseErr?.type === "entity.too.large") {
      res.status(413).json({
        error: "Submission payload exceeds the allowed upload limit (4.5 MB for multimodal verification).",
      });
      return;
    }
    next(err);
  });

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json(getHealthPayload());
  });

  app.post("/api/verify", async (req: Request, res: Response) => {
    const clientKey = req.ip || req.socket.remoteAddress || "unknown";
    const result = await handleVerifyRequest(req.body, clientKey);
    sendEngineResult(res, result);
  });

  app.post("/api/crosscheck", async (req: Request, res: Response) => {
    const clientKey = req.ip || req.socket.remoteAddress || "unknown";
    const result = await handleCrossCheckRequest(req.body, clientKey);
    sendEngineResult(res, result);
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ESANAD Check server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start ESANAD Check server:", err);
  process.exit(1);
});
