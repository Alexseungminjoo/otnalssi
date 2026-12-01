import "server-only";
import { GoogleGenAI } from "@google/genai";

export const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";

let client: GoogleGenAI | null = null;
export function gemini(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  client ??= new GoogleGenAI({ apiKey: key });
  return client;
}

/** JSON 스키마를 강제해서 호출하고 파싱까지 */
export async function generateJson<T>(opts: {
  system: string;
  parts: ({ text: string } | { inlineData: { mimeType: string; data: string } })[];
  schema: object;
}): Promise<T> {
  const ai = gemini();
  if (!ai) throw new Error("GEMINI_API_KEY가 없어요");
  let lastErr: unknown;
  // 과부하(503)·한도(429)면 다음 모델로 넘어간다
  for (const model of [...new Set([GEMINI_MODEL, ...FALLBACK_MODELS])]) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts: opts.parts }],
        config: {
          systemInstruction: opts.system,
          responseMimeType: "application/json",
          responseJsonSchema: opts.schema,
          temperature: 0.7,
        },
      });
      const text = res.text;
      if (!text) throw new Error("Gemini 응답이 비어 있어요");
      return JSON.parse(text) as T;
    } catch (e) {
      lastErr = e;
      if (!/\b(503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand)\b/i.test(String((e as Error).message))) throw e;
    }
  }
  throw lastErr;
}

const FALLBACK_MODELS = ["gemini-3.6-flash", "gemini-3.5-flash-lite"];
