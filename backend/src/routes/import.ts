import { Router, type NextFunction, type Request, type RequestHandler, type Response } from "express";
import multer from "multer";
import { z } from "zod";
import { parseCsv } from "../services/csvParser";
import { extractRecords } from "../services/extractor";
import type { RawRecord } from "../types";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB, matching the UI hint.
});

export const importRouter = Router();

/** Forward async handler rejections to Express's error middleware. */
const asyncHandler =
  (fn: RequestHandler): RequestHandler =>
  (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

/** Accept either a raw CSV file (multipart) or pre-parsed rows (JSON body). */
const RowsBody = z.object({
  rows: z.array(z.record(z.string(), z.any())).min(1),
});

function rowsFromRequest(req: Request): RawRecord[] {
  if (req.file) {
    return parseCsv(req.file.buffer);
  }
  if (typeof req.body?.csv === "string" && req.body.csv.trim() !== "") {
    return parseCsv(req.body.csv);
  }
  const parsed = RowsBody.safeParse(req.body);
  if (parsed.success) {
    return parsed.data.rows.map((r) =>
      Object.fromEntries(
        Object.entries(r).map(([k, v]) => [k, v == null ? "" : String(v)])
      )
    );
  }
  return [];
}

/** POST /api/import — synchronous extraction, returns the full result. */
importRouter.post(
  "/import",
  upload.single("file"),
  asyncHandler(async (req: Request, res: Response) => {
    const rows = rowsFromRequest(req);
    if (rows.length === 0) {
      return res
        .status(400)
        .json({ error: "No records found. Upload a CSV file or send { rows } / { csv }." });
    }
    const result = await extractRecords(rows);
    res.json(result);
  })
);

/** POST /api/import/stream — same, but streams per-batch progress via SSE. */
importRouter.post(
  "/import/stream",
  upload.single("file"),
  async (req: Request, res: Response) => {
    const rows = rowsFromRequest(req);
    if (rows.length === 0) {
      return res
        .status(400)
        .json({ error: "No records found. Upload a CSV file or send { rows } / { csv }." });
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const send = (data: unknown) => res.write(`data: ${JSON.stringify(data)}\n\n`);

    try {
      const result = await extractRecords(rows, { onProgress: send });
      send({ type: "done", result });
    } catch (err) {
      send({ type: "error", message: (err as Error).message });
    } finally {
      res.end();
    }
  }
);
