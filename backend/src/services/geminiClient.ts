import { GoogleGenerativeAI } from "@google/generative-ai";
import { SYSTEM_INSTRUCTION } from "../prompts/extractionPrompt";

/**
 * Thin wrapper around the Gemini SDK configured for deterministic, JSON-only
 * extraction: temperature 0 + `responseMimeType: application/json`.
 */

const MODEL = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";

let cachedModel: ReturnType<GoogleGenerativeAI["getGenerativeModel"]> | null =
  null;

function getModel() {
  if (cachedModel) return cachedModel;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set. Add it to backend/.env (see .env.example)."
    );
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  cachedModel = genAI.getGenerativeModel({
    model: MODEL,
    systemInstruction: SYSTEM_INSTRUCTION,
    generationConfig: {
      temperature: 0,
      responseMimeType: "application/json",
    },
  });
  return cachedModel;
}

/** Send one batch message to Gemini and return the parsed JSON array. */
export async function extractBatch(userMessage: string): Promise<unknown[]> {
  const model = getModel();
  const result = await model.generateContent(userMessage);
  const text = result.response.text();
  return parseJsonArray(text);
}

/** Parse the model's response into an array, tolerating stray fences/prose. */
export function parseJsonArray(text: string): unknown[] {
  const trimmed = text.trim();
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && typeof parsed === "object") return [parsed];
  } catch {
    // Fall through to bracket extraction.
  }
  const start = trimmed.indexOf("[");
  const end = trimmed.lastIndexOf("]");
  if (start !== -1 && end !== -1 && end > start) {
    const slice = trimmed.slice(start, end + 1);
    const parsed = JSON.parse(slice);
    if (Array.isArray(parsed)) return parsed;
  }
  throw new Error("Gemini response was not a JSON array");
}
