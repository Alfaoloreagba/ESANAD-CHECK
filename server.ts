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
import { verifyFirebaseBearerToken } from "./server/firebaseAuth.ts";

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
    try {
      const clientKey = req.ip || req.socket.remoteAddress || "unknown";
      const result = await handleVerifyRequest(req.body, clientKey);
      sendEngineResult(res, result);
    } catch (err) {
      console.error("[/api/verify] unexpected error:", err instanceof Error ? err.message : err);
      if (!res.headersSent) {
        res.status(500).json({ error: "Unexpected error while verifying this claim. Please retry." });
      }
    }
  });

  app.post("/api/crosscheck", async (req: Request, res: Response) => {
    try {
      const authResult = await verifyFirebaseBearerToken(req.headers.authorization);
      if (!authResult.ok) {
        res.status(authResult.status).json({ error: authResult.error });
        return;
      }
      const clientIp = req.ip || req.socket.remoteAddress || "unknown";
      const rateKey = `uid:${authResult.uid}:${clientIp}`;
      const result = await handleCrossCheckRequest(req.body, rateKey);
      sendEngineResult(res, result);
    } catch (err) {
      console.error("[/api/crosscheck] unexpected error:", err instanceof Error ? err.message : err);
      if (!res.headersSent) {
        res.status(500).json({ error: "Unexpected error while running the cross-check. Please retry." });
      }
    }
  });

  app.get("/report/:id", (req: Request, res: Response) => {
    const rawId = typeof req.params.id === "string" ? req.params.id.trim() : "";
    if (!/^[a-zA-Z0-9_-]{3,40}$/.test(rawId)) {
      res.status(400).json({ error: "Invalid report identifier." });
      return;
    }
    res.redirect(302, `/?view=verify&dossier=${encodeURIComponent(rawId)}`);
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: "spa",
    });

    // Vite 8 still injects /@vite/client and defaults hmrPort to 24678 in middlewareMode
    // even when hmr: false and ws: false are set. Patch only the transport connect/send
    // calls so CSS injection and exports keep working with zero failed WebSocket errors.
    app.get("/@vite/client", async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const transformed = await vite.transformRequest("/@vite/client");
        if (!transformed) {
          next();
          return;
        }
        const patched = transformed.code
          .replace("async connect(handlers) {", "async connect() { return;")
          .replace("wsTransport.send(data);", "/* no-op when HMR WebSocket is disabled */")
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            "else return;"
          )
          .replace("async function ping() {", "async function ping() { return true;");
        res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.send(patched);
      } catch (err) {
        next(err);
      }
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
