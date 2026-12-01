import { generateJson, gemini } from "@/lib/gemini";
import { candidates, getFlags, ruleOutfits, PM_LABEL } from "@/lib/rules";
import type { ClothingItem, Outfit, WeatherSummary } from "@/lib/types";

interface Body {
  weather: WeatherSummary;
  closet: ClothingItem[];
  sensitivity?: number;
  occasion?: string;
}

const SYSTEM = `너는 사용자의 실제 옷장에 있는 옷만으로 오늘 코디를 짜 주는 스타일리스트야.
규칙:
- 반드시 제공된 후보 목록의 id만 사용해. 없는 옷을 지어내지 마.
- 코디 하나에는 카테고리별로 최대 한 벌(아우터/상의/이너/하의/신발).
- 날씨 판단(보온·바람·비·미세먼지)은 이미 후보 필터링에 반영돼 있으니, 너는 색 조합·TPO·레이어링 완성도를 고려해 조합해.
- 서로 다른 코디 3개를 만들고, 각 코디의 title은 12자 이내의 한국어, reason은 날씨 수치를 언급하며 2문장 이내 친근한 존댓말로.`;

const SCHEMA = {
  type: "object",
  properties: {
    outfits: {
      type: "array",
      minItems: 1,
      maxItems: 3,
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          itemIds: { type: "array", items: { type: "string" } },
          reason: { type: "string" },
        },
        required: ["title", "itemIds", "reason"],
      },
    },
  },
  required: ["outfits"],
};

export async function POST(request: Request) {
  const body = (await request.json()) as Body;
  const { weather: w, closet } = body;
  const sensitivity = Math.max(-2, Math.min(2, body.sensitivity ?? 0));
  if (!w || !Array.isArray(closet)) return Response.json({ error: "잘못된 요청" }, { status: 400 });

  const fallback = () => ruleOutfits(closet, w, sensitivity);
  if (!gemini()) return Response.json({ outfits: fallback(), engine: "rule", note: "Gemini 키가 없어 규칙 기반으로 추천했어요" });

  const f = getFlags(w, sensitivity);
  const c = candidates(closet, f);
  const fmt = (i: ClothingItem) =>
    `- id=${i.id} | ${i.name} | ${i.colorName} | ${i.material} | 두께 ${i.thickness} | 보온 ${i.warmth}/5${i.tags.length ? ` | ${i.tags.join(",")}` : ""}`;
  const section = (label: string, list: ClothingItem[]) => (list.length ? `[${label}]\n${list.slice(0, 8).map(fmt).join("\n")}` : `[${label}] (해당 없음)`);

  const prompt = `오늘 날씨: 기온 ${w.temp}°, 체감 ${w.feelsLike}°, 최저 ${w.tmin}° / 최고 ${w.tmax}° (일교차 ${w.range}°), 최대 풍속 ${w.windMax}m/s(${w.windMaxTime}), 강수확률 ${w.popMax}%, 미세먼지 ${PM_LABEL[w.pm10Grade ?? 0] || "정보 없음"}.
판단: ${[
    f.outerWarmth ? `아우터 보온 ${f.outerWarmth.join("~")}` : "아우터 불필요",
    f.layering && "레이어드 필요",
    f.windy && "강풍",
    f.rainy && "비",
    f.dusty && "미세먼지 나쁨",
    sensitivity > 0 && "사용자가 추위를 많이 탐",
    sensitivity < 0 && "사용자가 더위를 많이 탐",
  ]
    .filter(Boolean)
    .join(", ")}
${body.occasion ? `오늘 일정: ${body.occasion}\n` : ""}
후보(점수 높은 순):
${section("아우터", c.outer)}
${section("상의", c.top)}
${section("이너", c.inner)}
${section("하의", c.bottom)}
${section("신발", c.shoes)}`;

  try {
    const res = await generateJson<{ outfits: Outfit[] }>({ system: SYSTEM, parts: [{ text: prompt }], schema: SCHEMA });
    const valid = new Set(closet.map((i) => i.id));
    const outfits = res.outfits
      .map((o) => ({ ...o, itemIds: o.itemIds.filter((id) => valid.has(id)) }))
      .filter((o) => o.itemIds.length);
    if (!outfits.length) throw new Error("유효한 코디가 없어요");
    return Response.json({ outfits, engine: "gemini" });
  } catch (e) {
    return Response.json({ outfits: fallback(), engine: "rule", note: `AI 호출 실패로 규칙 기반 추천: ${(e as Error).message}` });
  }
}
