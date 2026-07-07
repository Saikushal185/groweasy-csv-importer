import type { ImportResult, ProgressEvent, RawRow } from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

/**
 * Stream the import over SSE so the UI can show incremental progress. Falls back
 * gracefully: if streaming isn't available the caller can use `importRows`.
 */
export async function importRowsStream(
  rows: RawRow[],
  onProgress: (event: ProgressEvent) => void,
  signal?: AbortSignal
): Promise<ImportResult> {
  const res = await fetch(`${API_BASE}/api/import/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rows }),
    signal,
  });

  if (!res.ok || !res.body) {
    const message = await safeError(res);
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult: ImportResult | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";
    for (const chunk of chunks) {
      const line = chunk.trim();
      if (!line.startsWith("data:")) continue;
      const event = JSON.parse(line.slice(5).trim()) as ProgressEvent;
      onProgress(event);
      if (event.type === "done" && event.result) finalResult = event.result;
      if (event.type === "error") throw new Error(event.message ?? "Import failed");
    }
  }

  if (!finalResult) throw new Error("Stream ended without a result");
  return finalResult;
}

/** Non-streaming import — simpler fallback. */
export async function importRows(rows: RawRow[]): Promise<ImportResult> {
  const res = await fetch(`${API_BASE}/api/import`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rows }),
  });
  if (!res.ok) throw new Error(await safeError(res));
  return (await res.json()) as ImportResult;
}

async function safeError(res: Response): Promise<string> {
  try {
    const body = await res.json();
    return body.error ?? `Request failed (${res.status})`;
  } catch {
    return `Request failed (${res.status})`;
  }
}
