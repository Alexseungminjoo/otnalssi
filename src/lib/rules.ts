import type { ClothingItem, Outfit, WeatherSummary } from "./types";

export const PM_LABEL = ["", "좋음", "보통", "나쁨", "매우나쁨"];

/** 추위 민감도(-2 더위 많이 탐 … +2 추위 많이 탐)를 반영한 '옷 기준 온도' */
export function effectiveTemp(w: WeatherSummary, sensitivity: number) {
  return w.feelsLike - sensitivity * 2;
}

export interface WeatherFlags {
  effTemp: number;
  outerWarmth: [number, number] | null; // 필요한 아우터 보온 범위, null이면 아우터 불필요
  topWarmth: [number, number];
  needInner: boolean;
  layering: boolean;
  windy: boolean;
  rainy: boolean;
  dusty: boolean;
}

export function getFlags(w: WeatherSummary, sensitivity = 0): WeatherFlags {
  const t = effectiveTemp(w, sensitivity);
  let outerWarmth: [number, number] | null;
  let topWarmth: [number, number];
  if (t >= 23) {
    outerWarmth = null;
    topWarmth = [1, 1];
  } else if (t >= 17) {
    outerWarmth = [1, 2];
    topWarmth = [1, 2];
  } else if (t >= 12) {
    outerWarmth = [2, 3];
    topWarmth = [1, 3];
  } else if (t >= 6) {
    outerWarmth = [3, 4];
    topWarmth = [2, 4];
  } else {
    outerWarmth = [4, 5];
    topWarmth = [2, 5];
  }
  return {
    effTemp: t,
    outerWarmth,
    topWarmth,
    needInner: t <= 2,
    layering: w.range >= 10,
    windy: w.windMax >= 7,
    rainy: w.rain,
    dusty: (w.pm10Grade ?? 0) >= 3,
  };
}

export interface Alert {
  tone: "Coral" | "Blue" | "Gray";
  text: string;
}

export function alerts(w: WeatherSummary, f: WeatherFlags): Alert[] {
  const a: Alert[] = [];
  if (f.layering) a.push({ tone: "Coral", text: `일교차 ${w.range}° · 벗기 쉬운 레이어드` });
  if (f.windy) a.push({ tone: "Blue", text: `바람 ${w.windMax}m/s · 방풍 아우터` });
  if (f.rainy) a.push({ tone: "Blue", text: `강수확률 ${w.popMax}% · 우산 챙기기` });
  if (f.dusty) a.push({ tone: "Gray", text: `미세먼지 ${PM_LABEL[w.pm10Grade ?? 3]} · 마스크 챙기기` });
  if (!a.length) a.push({ tone: "Gray", text: "특이사항 없음 · 편하게 입어요" });
  return a;
}

/** 날씨 영향 요인 → 옷차림 판단 (상세 화면용) */
export function factors(w: WeatherSummary, f: WeatherFlags) {
  const list: { icon: string; title: string; effect: string }[] = [];
  list.push({
    icon: "thermo",
    title: `체감온도 ${w.feelsLike}°`,
    effect: f.outerWarmth ? `보온 ${f.outerWarmth[0]} 이상 아우터` : "아우터 없이 가볍게",
  });
  list.push({
    icon: "sun",
    title: `일교차 ${w.range}°`,
    effect: f.layering ? "벗기 쉬운 레이어드" : "한 겹으로 충분",
  });
  list.push({
    icon: "wind",
    title: `최대 풍속 ${w.windMax}m/s (${w.windMaxTime})`,
    effect: f.windy ? "와이드 바지·스커트 주의, 방풍 우선" : "바람 영향 적음",
  });
  if (f.rainy) list.push({ icon: "umbrella", title: `강수확률 ${w.popMax}%`, effect: "방수 아우터, 스웨이드·캔버스 신발 제외" });
  list.push({
    icon: "dust",
    title: `미세먼지 ${PM_LABEL[w.pm10Grade ?? 0] || "정보 없음"}${w.pm10 ? ` (${w.pm10}㎍/㎥)` : ""}`,
    effect: f.dusty ? "기모 겉감 제외 · 마스크" : "신경 쓰지 않아도 돼요",
  });
  return list;
}

function scoreItem(it: ClothingItem, f: WeatherFlags): number {
  let s = 0;
  if (it.category === "outer" && f.outerWarmth) {
    const [lo, hi] = f.outerWarmth;
    s -= it.warmth < lo ? (lo - it.warmth) * 3 : it.warmth > hi ? (it.warmth - hi) * 2 : 0;
  }
  if (it.category === "top") {
    const [lo, hi] = f.topWarmth;
    s -= it.warmth < lo ? (lo - it.warmth) * 2 : it.warmth > hi ? (it.warmth - hi) * 2 : 0;
    if (f.layering && it.thickness !== "두꺼움") s += 1;
  }
  if (it.category === "bottom" && f.effTemp < 8) s += it.warmth >= 2 ? 1 : -1;
  if (f.windy && it.tags.includes("windproof")) s += 2;
  if (f.windy && it.tags.includes("flowy")) s -= 3;
  if (f.rainy && it.tags.includes("waterproof")) s += 2;
  if (f.rainy && it.tags.includes("rainSensitive")) s -= 4;
  // 비 오는 날 아우터: 방수 아닌 옷은 감점, 울·기모처럼 젖으면 무거운 겉감은 추가 감점
  if (f.rainy && it.category === "outer" && !it.tags.includes("waterproof")) s -= it.tags.includes("fuzzy") ? 2 : 1;
  if (f.dusty && it.category === "outer" && it.tags.includes("fuzzy")) s -= 3;
  // 오래 안 입은 옷은 살짝 가산(옷장 활용)
  if (!it.lastWorn) s += 0.3;
  return s;
}

/** 날씨에 맞지 않는 옷을 거르고 카테고리별 후보를 점수순으로 */
export function candidates(closet: ClothingItem[], f: WeatherFlags) {
  const by = (c: ClothingItem["category"]) =>
    closet
      .filter((i) => i.category === c)
      .map((i) => ({ item: i, score: scoreItem(i, f) }))
      .filter((x) => x.score > -4)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.item);
  return {
    outer: f.outerWarmth ? by("outer") : [],
    top: by("top"),
    inner: f.needInner ? by("inner") : [],
    bottom: by("bottom"),
    shoes: by("shoes"),
  };
}

/** AI를 못 쓸 때의 규칙 기반 코디 */
export function ruleOutfits(closet: ClothingItem[], w: WeatherSummary, sensitivity: number): Outfit[] {
  const f = getFlags(w, sensitivity);
  const c = candidates(closet, f);
  const outs: Outfit[] = [];
  for (let k = 0; k < 3; k++) {
    const pick = <T,>(arr: T[]) => (arr.length ? arr[k % arr.length] : undefined);
    const items = [pick(c.outer), pick(c.top), pick(c.inner), pick(c.bottom), pick(c.shoes)].filter(Boolean) as ClothingItem[];
    if (!items.length) break;
    const key = items.map((i) => i.id).join(",");
    if (outs.some((o) => o.itemIds.join(",") === key)) continue;
    const reasons: string[] = [`체감 ${w.feelsLike}°에 맞춰 보온 점수를 골랐어요.`];
    if (f.layering) reasons.push("일교차가 커서 벗기 쉬운 겹쳐 입기로 구성했어요.");
    if (f.windy) reasons.push("바람이 강해 방풍 소재를 우선했어요.");
    if (f.rainy) reasons.push("비 소식이 있어 젖기 쉬운 신발은 뺐어요.");
    if (f.dusty) reasons.push("미세먼지가 나빠 기모 겉옷은 뺐어요.");
    outs.push({ title: ["기본 추천", "다른 조합", "하나 더"][k], itemIds: items.map((i) => i.id), reason: reasons.join(" ") });
  }
  return outs;
}

/** 시연용 날씨 시나리오 */
export const SCENARIOS: { id: string; label: string; apply: (w: WeatherSummary) => WeatherSummary }[] = [
  { id: "live", label: "실시간", apply: (w) => w },
  {
    id: "rain",
    label: "비 오는 날",
    apply: (w) => ({ ...w, temp: 12, feelsLike: 11, tmin: 9, tmax: 14, range: 5, rain: true, popMax: 90, sky: "비", description: "비 · 하루 종일", windMax: 4, pm10: 20, pm10Grade: 1 }),
  },
  {
    id: "wind",
    label: "강풍 + 큰 일교차",
    apply: (w) => ({ ...w, temp: 9, feelsLike: 5, tmin: 2, tmax: 15, range: 13, rain: false, popMax: 10, windMax: 11, windMaxTime: "15시", sky: "맑음", description: "맑음 · 강풍 주의" }),
  },
  {
    id: "summer",
    label: "한여름",
    apply: (w) => ({ ...w, temp: 31, feelsLike: 33, tmin: 25, tmax: 33, range: 8, rain: false, popMax: 20, windMax: 3, sky: "맑음", description: "맑음 · 무더위", pm10: 35, pm10Grade: 2 }),
  },
];
