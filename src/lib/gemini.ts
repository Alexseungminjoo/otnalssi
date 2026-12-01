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
  const res = await ai.models.generateContent({
    model: GEMINI_MODEL,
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
}
