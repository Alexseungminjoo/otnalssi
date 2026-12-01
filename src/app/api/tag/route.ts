import { generateJson, gemini } from "@/lib/gemini";

const SYSTEM = `너는 옷 사진을 보고 옷장 관리용 태그를 붙이는 도우미야. 사진 속 대표 옷 한 벌만 분석해.
- category: outer(아우터) | top(상의) | inner(내복·히트텍 같은 이너) | bottom(하의) | shoes(신발) | etc
- icon: tshirt | knit | padding | coat | jacket | hoodie | pants | sneakers 중 가장 비슷한 모양
- color: 대표 색의 hex(#RRGGBB), colorName: 한국어 색 이름(예: 카키, 네이비)
- name: "색 + 종류" 형태의 짧은 한국어 이름(예: 카키 바람막이)
- material: 추정 소재(예: 나일론, 울, 면, 데님), thickness: 얇음|보통|두꺼움
- warmth: 보온 점수 1~5 (반팔 1, 셔츠 1~2, 니트·후드 3, 울코트 4, 롱패딩 5)
- tags: 해당되는 것만 — windproof(방풍), waterproof(방수·생활방수), fuzzy(기모·니트처럼 먼지가 잘 붙는 겉감), flowy(와이드 바지·플레어 스커트), rainSensitive(스웨이드·캔버스·밝은 색처럼 비에 약함)
- recommend: 이 옷이 어울리는 날씨 한 줄(예: "10~17°C · 바람·비 오는 날")`;

const SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string" },
    category: { type: "string", enum: ["outer", "top", "inner", "bottom", "shoes", "etc"] },
    icon: { type: "string", enum: ["tshirt", "knit", "padding", "coat", "jacket", "hoodie", "pants", "sneakers"] },
    color: { type: "string" },
    colorName: { type: "string" },
    material: { type: "string" },
    thickness: { type: "string", enum: ["얇음", "보통", "두꺼움"] },
    warmth: { type: "integer", minimum: 1, maximum: 5 },
    tags: { type: "array", items: { type: "string", enum: ["windproof", "waterproof", "fuzzy", "flowy", "rainSensitive"] } },
    recommend: { type: "string" },
  },
  required: ["name", "category", "icon", "color", "colorName", "material", "thickness", "warmth", "tags", "recommend"],
};

export async function POST(request: Request) {
  const { image } = (await request.json()) as { image?: string };
  const m = image?.match(/^data:(image\/[a-z+]+);base64,(.+)$/);
  if (!m) return Response.json({ error: "이미지가 필요해요" }, { status: 400 });
  if (m[2].length > 3_000_000) return Response.json({ error: "이미지가 너무 커요" }, { status: 413 });
  if (!gemini()) return Response.json({ error: "GEMINI_API_KEY가 없어 자동 태깅을 할 수 없어요. 직접 입력해 주세요." }, { status: 503 });
  try {
    const tag = await generateJson<Record<string, unknown>>({
      system: SYSTEM,
      parts: [{ inlineData: { mimeType: m[1], data: m[2] } }, { text: "이 옷을 분석해서 태그를 붙여 줘." }],
      schema: SCHEMA,
    });
    return Response.json({ tag });
  } catch (e) {
    return Response.json({ error: `AI 분석 실패: ${(e as Error).message}` }, { status: 502 });
  }
}
