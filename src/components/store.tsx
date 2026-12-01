"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { SCENARIOS } from "@/lib/rules";
import { seedCloset } from "@/lib/seed";
import type { ClothingItem, Location, Outfit, WeatherSummary } from "@/lib/types";

export interface WearLog {
  date: string; // ISO
  itemIds: string[];
  feelsLike: number;
  feedback?: "cold" | "good" | "hot";
}

interface Persisted {
  closet: ClothingItem[];
  sensitivity: number;
  locationId: string;
  history: WearLog[];
}

interface RecState {
  key: string;
  outfits: Outfit[];
  engine: string;
  note?: string;
  loading: boolean;
}

interface Store extends Persisted {
  ready: boolean;
  location: Location | null;
  rawWeather: WeatherSummary | null;
  weather: WeatherSummary | null; // 시나리오 적용 후
  weatherError: string | null;
  scenario: string;
  setScenario: (id: string) => void;
  setLocationId: (id: string) => void;
  locateMe: () => void;
  refreshWeather: () => void;
  addItem: (it: ClothingItem) => void;
  updateItem: (it: ClothingItem) => void;
  removeItem: (id: string) => void;
  resetCloset: () => void;
  wear: (itemIds: string[]) => void;
  giveFeedback: (index: number, fb: WearLog["feedback"]) => void;
  rec: RecState;
  recommend: (force?: boolean) => void;
}

const Ctx = createContext<Store | null>(null);
const LS_KEY = "otnalssi:v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<Persisted>({ closet: [], sensitivity: 0, locationId: "sinchon", history: [] });
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [location, setLocation] = useState<Location | null>(null);
  const [rawWeather, setRawWeather] = useState<WeatherSummary | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [scenario, setScenario] = useState("live");
  const [rec, setRec] = useState<RecState>({ key: "", outfits: [], engine: "", loading: false });
  const reqId = useRef(0);

  // 불러오기
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage 복원은 마운트 후에만 가능
      if (raw) setData(JSON.parse(raw));
      else setData((d) => ({ ...d, closet: seedCloset() }));
    } catch {
      setData((d) => ({ ...d, closet: seedCloset() }));
    }
    setReady(true);
  }, []);
  // 저장하기
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(data));
    } catch {
      /* 용량 초과 등은 무시 */
    }
  }, [data, ready]);

  const loadWeather = useCallback(async () => {
    setWeatherError(null);
    const qs = coords ? `lat=${coords.lat}&lon=${coords.lon}` : `loc=${data.locationId}`;
    try {
      const res = await fetch(`/api/weather?${qs}`);
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "날씨를 불러오지 못했어요");
      setLocation(j.location);
      setRawWeather(j.weather);
    } catch (e) {
      setWeatherError((e as Error).message);
    }
  }, [coords, data.locationId]);

  useEffect(() => {
    if (!ready) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 위치가 바뀌면 날씨를 다시 가져온다
    loadWeather();
  }, [ready, loadWeather]);

  const weather = useMemo(() => {
    if (!rawWeather) return null;
    const sc = SCENARIOS.find((s) => s.id === scenario) ?? SCENARIOS[0];
    return sc.apply(rawWeather);
  }, [rawWeather, scenario]);

  const recKey = useMemo(
    () => (weather ? `${location?.id}|${scenario}|${data.sensitivity}|${weather.feelsLike}|${data.closet.map((c) => c.id).join(",")}` : ""),
    [weather, location, scenario, data.sensitivity, data.closet],
  );

  const recommend = useCallback(
    async (force = false) => {
      if (!weather || !recKey) return;
      if (!force && rec.key === recKey && (rec.outfits.length || rec.loading)) return;
      const id = ++reqId.current;
      setRec((r) => ({ ...r, key: recKey, loading: true }));
      try {
        const res = await fetch("/api/recommend", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            weather,
            sensitivity: data.sensitivity,
            closet: data.closet.map((c) => ({ ...c, photo: undefined })),
          }),
        });
        const j = await res.json();
        if (id !== reqId.current) return;
        setRec({ key: recKey, outfits: j.outfits ?? [], engine: j.engine ?? "", note: j.note ?? j.error, loading: false });
      } catch (e) {
        if (id !== reqId.current) return;
        setRec({ key: recKey, outfits: [], engine: "", note: (e as Error).message, loading: false });
      }
    },
    [weather, recKey, rec.key, rec.outfits.length, rec.loading, data.sensitivity, data.closet],
  );

  const store: Store = {
    ...data,
    ready,
    location,
    rawWeather,
    weather,
    weatherError,
    scenario,
    setScenario,
    setLocationId: (id) => {
      setCoords(null);
      setData((d) => ({ ...d, locationId: id }));
    },
    locateMe: () => {
      if (!navigator.geolocation) return setWeatherError("이 브라우저는 위치 정보를 지원하지 않아요");
      navigator.geolocation.getCurrentPosition(
        (p) => setCoords({ lat: p.coords.latitude, lon: p.coords.longitude }),
        () => setWeatherError("위치 권한이 거부됐어요"),
      );
    },
    refreshWeather: loadWeather,
    addItem: (it) => setData((d) => ({ ...d, closet: [it, ...d.closet] })),
    updateItem: (it) => setData((d) => ({ ...d, closet: d.closet.map((c) => (c.id === it.id ? it : c)) })),
    removeItem: (id) => setData((d) => ({ ...d, closet: d.closet.filter((c) => c.id !== id) })),
    resetCloset: () => setData((d) => ({ ...d, closet: seedCloset(), history: [], sensitivity: 0 })),
    wear: (itemIds) =>
      setData((d) => {
        const now = new Date().toISOString();
        return {
          ...d,
          closet: d.closet.map((c) => (itemIds.includes(c.id) ? { ...c, lastWorn: now } : c)),
          history: [{ date: now, itemIds, feelsLike: weather?.feelsLike ?? 0 }, ...d.history].slice(0, 60),
        };
      }),
    giveFeedback: (index, fb) =>
      setData((d) => {
        const prev = d.history[index]?.feedback;
        const delta = (f?: WearLog["feedback"]) => (f === "cold" ? 1 : f === "hot" ? -1 : 0);
        const sensitivity = Math.max(-2, Math.min(2, d.sensitivity - delta(prev) + delta(fb)));
        return { ...d, sensitivity, history: d.history.map((h, i) => (i === index ? { ...h, feedback: fb } : h)) };
      }),
    rec,
    recommend,
  };

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("StoreProvider 밖에서 사용됨");
  return s;
}
