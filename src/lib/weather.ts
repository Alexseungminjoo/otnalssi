import "server-only";
import { toGrid } from "./grid";
import type { HourlyPoint, Location, WeatherSummary } from "./types";

const KMA_BASE = "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0";
const AIR_BASE = "https://apis.data.go.kr/B552584/ArpltnInforInqireSvc";

/** 공공데이터포털 키: 디코딩 키(그대로)·인코딩 키(%포함) 둘 다 허용 */
function keyParam(): string | null {
  const k = process.env.DATA_GO_KR_SERVICE_KEY?.trim();
  if (!k) return null;
  return k.includes("%") ? k : encodeURIComponent(k);
}

/** 한국 시간 기준 Date 성분 */
function kstParts(d = new Date()) {
  const k = new Date(d.getTime() + 9 * 3600 * 1000);
  return {
    y: k.getUTCFullYear(),
    m: k.getUTCMonth() + 1,
    d: k.getUTCDate(),
    h: k.getUTCHours(),
    min: k.getUTCMinutes(),
  };
}
const pad = (n: number) => String(n).padStart(2, "0");
function ymd(p: { y: number; m: number; d: number }) {
  return `${p.y}${pad(p.m)}${pad(p.d)}`;
}
function kstShift(hours: number) {
  return kstParts(new Date(Date.now() + hours * 3600 * 1000));
}

/** 체감온도(기상청 겨울철 산식). 기온 10°C 이하, 풍속 1.3m/s 이상일 때만 적용 */
export function feelsLike(t: number, windMs: number): number {
  if (t > 10 || windMs < 1.3) return Math.round(t);
  const v = Math.pow(windMs * 3.6, 0.16);
  return Math.round(13.12 + 0.6215 * t - 11.37 * v + 0.3965 * v * t);
}

async function getJson(url: string) {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    // 키 오류 등은 XML로 돌아온다
    const msg = text.match(/<returnAuthMsg>(.*?)<\/returnAuthMsg>/)?.[1] ?? text.slice(0, 120);
    throw new Error(`API 응답 오류: ${msg}`);
  }
}

type FcstItem = { category: string; fcstDate: string; fcstTime: string; fcstValue: string };

async function fetchVillage(nx: number, ny: number, key: string) {
  // 오늘 02시 발표분(02:10 이후 제공)에 오늘 최저·최고가 모두 들어 있다
  const now = kstParts();
  const useToday = now.h > 2 || (now.h === 2 && now.min >= 15);
  const base = useToday ? now : kstShift(-24);
  const baseDate = ymd(base);
  const baseTime = useToday ? "0200" : "2300";
  const url = `${KMA_BASE}/getVilageFcst?serviceKey=${key}&pageNo=1&numOfRows=1000&dataType=JSON&base_date=${baseDate}&base_time=${baseTime}&nx=${nx}&ny=${ny}`;
  const j = await getJson(url);
  const code = j?.response?.header?.resultCode;
  if (code !== "00") throw new Error(`단기예보 오류 ${code}: ${j?.response?.header?.resultMsg}`);
  return j.response.body.items.item as FcstItem[];
}

async function fetchNow(nx: number, ny: number, key: string) {
  // 초단기실황: 매시 정시 발표, 약 40분 후 제공
  const p = kstParts();
  const t = p.min >= 45 ? p : kstShift(-1);
  const url = `${KMA_BASE}/getUltraSrtNcst?serviceKey=${key}&pageNo=1&numOfRows=20&dataType=JSON&base_date=${ymd(t)}&base_time=${pad(t.h)}00&nx=${nx}&ny=${ny}`;
  const j = await getJson(url);
  if (j?.response?.header?.resultCode !== "00") throw new Error("초단기실황 오류");
  const out: Record<string, number> = {};
  for (const it of j.response.body.items.item as { category: string; obsrValue: string }[]) {
    out[it.category] = Number(it.obsrValue);
  }
  return { values: out, time: `${pad(t.h)}:00` };
}

async function fetchAir(station: string, key: string) {
  const url = `${AIR_BASE}/getMsrstnAcctoRltmMesureDnsty?serviceKey=${key}&returnType=json&numOfRows=1&pageNo=1&stationName=${encodeURIComponent(station)}&dataTerm=DAILY&ver=1.0`;
  const j = await getJson(url);
  // 키 미등록·권한 없음 등 게이트웨이 오류는 OpenAPI_ServiceResponse로 온다
  const gw = j?.OpenAPI_ServiceResponse?.cmmMsgHeader;
  if (gw) throw new Error(`${gw.returnAuthMsg ?? gw.errMsg ?? "게이트웨이 오류"} (${gw.returnReasonCode ?? "?"})`);
  const header = j?.response?.header;
  if (header && header.resultCode !== "00") throw new Error(`${header.resultCode} ${header.resultMsg}`);
  const it = j?.response?.body?.items?.[0];
  if (!it) throw new Error(`측정소 '${station}' 데이터 없음 (totalCount=${j?.response?.body?.totalCount ?? "?"}, keys=${Object.keys(j ?? {}).join(",")})`);
  const num = (v: string) => (v && v !== "-" ? Number(v) : undefined);
  const pm10 = num(it.pm10Value);
  return {
    pm10,
    pm25: num(it.pm25Value),
    pm10Grade: num(it.pm10Grade) ?? (pm10 !== undefined ? pm10Grade(pm10) : undefined),
    time: String(it.dataTime ?? ""),
  };
}

export function pm10Grade(v: number) {
  return v <= 30 ? 1 : v <= 80 ? 2 : v <= 150 ? 3 : 4;
}

const SKY: Record<string, HourlyPoint["sky"]> = { "1": "맑음", "3": "구름많음", "4": "흐림" };

function summarize(items: FcstItem[], now: { values: Record<string, number>; time: string } | null): WeatherSummary {
  const p = kstParts();
  const today = ymd(p);
  const byTime = new Map<string, Record<string, string>>();
  let tmin: number | undefined;
  let tmax: number | undefined;
  for (const it of items) {
    if (it.fcstDate !== today) continue;
    if (it.category === "TMN") tmin = Number(it.fcstValue);
    if (it.category === "TMX") tmax = Number(it.fcstValue);
    const row = byTime.get(it.fcstTime) ?? {};
    row[it.category] = it.fcstValue;
    byTime.set(it.fcstTime, row);
  }
  const hoursAll = [...byTime.entries()]
    .filter(([, r]) => r.TMP !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([t, r]) => ({
      hour: Number(t.slice(0, 2)),
      temp: Number(r.TMP),
      wind: Number(r.WSD ?? 0),
      pop: Number(r.POP ?? 0),
      sky: SKY[r.SKY] ?? "맑음",
      pty: Number(r.PTY ?? 0),
      reh: Number(r.REH ?? 0),
    }));
  if (!hoursAll.length) throw new Error("오늘 예보 데이터가 없어요");

  const temps = hoursAll.map((h) => h.temp);
  tmin ??= Math.min(...temps);
  tmax ??= Math.max(...temps);
  // 활동 시간(현재~24시) 기준 풍속·강수
  const active = hoursAll.filter((h) => h.hour >= Math.min(p.h, 21));
  const windPeak = active.reduce((a, b) => (b.wind > a.wind ? b : a), active[0] ?? hoursAll[0]);
  const popMax = Math.max(...active.map((h) => h.pop), 0);
  const cur = hoursAll.find((h) => h.hour >= p.h) ?? hoursAll[hoursAll.length - 1];

  const temp = now?.values.T1H ?? cur.temp;
  const windNow = now?.values.WSD ?? cur.wind;
  const humidity = now?.values.REH ?? cur.reh;
  const rainNow = (now?.values.PTY ?? cur.pty) > 0;
  const rain = rainNow || popMax >= 60 || active.some((h) => h.pty > 0);

  const hourly: HourlyPoint[] = hoursAll
    .filter((h) => [9, 12, 15, 18, 21, 23].includes(h.hour))
    .map((h) => ({ time: `${h.hour === 23 ? 24 : h.hour}시`, temp: h.temp, wind: h.wind, pop: h.pop, sky: h.sky, pty: h.pty }));

  const sky = rainNow ? "비" : cur.sky;
  const descParts = [sky];
  if (windPeak.wind >= 7) descParts.push(`${windPeak.hour >= 12 ? "오후" : "오전"} 바람 강함`);
  else if (rain && !rainNow) descParts.push(`강수확률 ${popMax}%`);

  return {
    temp: Math.round(temp),
    feelsLike: feelsLike(temp, windNow),
    tmin: Math.round(tmin),
    tmax: Math.round(tmax),
    range: Math.round(tmax - tmin),
    windNow: Math.round(windNow * 10) / 10,
    windMax: Math.round(windPeak.wind * 10) / 10,
    windMaxTime: `${windPeak.hour}시`,
    popMax,
    humidity: Math.round(humidity),
    sky,
    rain,
    description: descParts.join(" · "),
    hourly,
    baseTime: now?.time ?? `${pad(p.h)}:00`,
    source: "live",
    notes: [],
  };
}

/** 키가 없거나 호출 실패 시 쓰는 시연용 데이터(목업과 같은 값) */
export function demoWeather(note?: string): WeatherSummary {
  return {
    temp: 3,
    feelsLike: -2,
    tmin: -4,
    tmax: 7,
    range: 11,
    windNow: 3.2,
    windMax: 8,
    windMaxTime: "18시",
    popMax: 10,
    humidity: 45,
    sky: "맑음",
    rain: false,
    description: "맑음 · 오후 바람 강함",
    hourly: [
      { time: "9시", temp: -2, wind: 2, pop: 0, sky: "맑음", pty: 0 },
      { time: "12시", temp: 4, wind: 4, pop: 0, sky: "맑음", pty: 0 },
      { time: "15시", temp: 7, wind: 7, pop: 10, sky: "맑음", pty: 0 },
      { time: "18시", temp: 3, wind: 8, pop: 10, sky: "구름많음", pty: 0 },
      { time: "21시", temp: 0, wind: 5, pop: 0, sky: "맑음", pty: 0 },
      { time: "24시", temp: -3, wind: 2, pop: 0, sky: "맑음", pty: 0 },
    ],
    pm10: 92,
    pm25: 41,
    pm10Grade: 3,
    airTime: "",
    baseTime: "07:30",
    source: "demo",
    notes: note ? [note] : [],
  };
}

export async function getWeather(loc: Location, lat?: number, lon?: number): Promise<WeatherSummary> {
  const key = keyParam();
  if (!key) return demoWeather("공공데이터 키가 없어 시연용 데이터를 보여줘요");
  const { nx, ny } = toGrid(lat ?? loc.lat, lon ?? loc.lon);

  const [village, now, air] = await Promise.allSettled([
    fetchVillage(nx, ny, key),
    fetchNow(nx, ny, key),
    fetchAir(loc.station, key),
  ]);
  if (village.status === "rejected") {
    return demoWeather(`기상청 호출 실패(${(village.reason as Error).message}) · 시연용 데이터`);
  }
  const w = summarize(village.value, now.status === "fulfilled" ? now.value : null);
  if (air.status === "fulfilled") {
    w.pm10 = air.value.pm10;
    w.pm25 = air.value.pm25;
    w.pm10Grade = air.value.pm10Grade;
    w.airTime = air.value.time;
  } else {
    w.notes.push(`에어코리아 호출 실패: ${(air.reason as Error).message}`);
  }
  return w;
}
