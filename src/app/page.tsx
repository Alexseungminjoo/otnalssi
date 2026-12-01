"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { useStore } from "@/components/store";
import { Chip, ClothingCard } from "@/components/ui";
import { LOCATIONS } from "@/lib/locations";
import { PM_LABEL, SCENARIOS, alerts, getFlags } from "@/lib/rules";

function today() {
  const d = new Date();
  const w = "일월화수목금토"[d.getDay()];
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${w}요일 · ${d.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" })}`;
}

export default function Home() {
  const s = useStore();
  const { weather: w, rec, recommend } = s;
  const [idx, setIdx] = useState(0);
  const [worn, setWorn] = useState(false);
  const [now, setNow] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 시간은 클라이언트에서만 표시(하이드레이션 불일치 방지)
    setNow(today());
  }, []);
  useEffect(() => {
    recommend();
  }, [recommend]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 새 추천이 오면 첫 코디부터
    setIdx(0);
    setWorn(false);
  }, [rec.key]);

  const flags = w ? getFlags(w, s.sensitivity) : null;
  const outfit = rec.outfits[idx % Math.max(rec.outfits.length, 1)];
  const items = outfit ? outfit.itemIds.map((id) => s.closet.find((c) => c.id === id)).filter((x) => !!x) : [];

  return (
    <div>
      {/* 헤더 */}
      <header className="flex items-center justify-between px-5 pb-2.5 pt-5">
        <div>
          <p className="text-xs text-muted">{now || " "}</p>
          <div className="flex items-center gap-1">
            <Icon name="pin" size={18} color="#2F5BEA" />
            <select
              aria-label="지역 선택"
              value={s.location?.id ?? s.locationId}
              onChange={(e) => (e.target.value === "gps" ? s.locateMe() : s.setLocationId(e.target.value))}
              className="appearance-none bg-transparent text-xl font-bold text-navy outline-none"
            >
              {LOCATIONS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
              <option value="gps">📍 현재 위치로</option>
            </select>
          </div>
        </div>
        <button type="button" onClick={s.refreshWeather} aria-label="날씨 새로고침" className="rounded-full bg-white p-2.5">
          <Icon name="refresh" size={20} color="#1F2A44" />
        </button>
      </header>

      {/* 날씨 카드 */}
      <section className="px-5">
        <Link
          href="/weather"
          className="block rounded-3xl bg-[linear-gradient(135deg,#3D6BF5,#7FA8FF)] px-5 pb-3.5 pt-[18px] text-white"
        >
          {!w ? (
            <div className="shimmer h-[178px]">
              <p className="text-sm">{s.weatherError ?? "기상청 날씨 불러오는 중…"}</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-4">
                <span className="text-[60px] font-bold leading-none tracking-tight">{w.temp}°</span>
                <div className="space-y-0.5">
                  <p className="text-sm font-bold">{w.description}</p>
                  <p className="text-[13px] font-medium">체감온도 {w.feelsLike}°</p>
                  <p className="text-xs opacity-85">
                    최고 {w.tmax}° / 최저 {w.tmin}° · 일교차 {w.range}°
                  </p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {[
                  ["wind", `${w.windMax}m/s`, "최대 풍속"],
                  ["umbrella", `${w.popMax}%`, "강수확률"],
                  ["dust", PM_LABEL[w.pm10Grade ?? 0] || "-", "미세먼지"],
                  ["droplet", `${w.humidity}%`, "습도"],
                ].map(([ic, v, l]) => (
                  <div key={l} className="flex flex-col items-center gap-1 rounded-[14px] bg-white/18 py-2.5">
                    <Icon name={ic} size={20} color="#fff" />
                    <span className="text-sm font-bold">{v}</span>
                    <span className="text-[11px] opacity-85">{l}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[10px] opacity-75">
                {w.source === "live" ? `기상청 단기예보 · 에어코리아 | ${w.baseTime} 기준` : "시연용 데이터 (API 키 설정 전)"}
                {s.scenario !== "live" && " · 시나리오 적용 중"}
              </p>
            </>
          )}
        </Link>
      </section>

      {/* 시나리오 (데모용) */}
      <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto px-5">
        <span className="shrink-0 self-center text-[11px] font-medium text-muted">시나리오</span>
        {SCENARIOS.map((sc) => (
          <Chip key={sc.id} tone={s.scenario === sc.id ? "Navy" : "Gray"} onClick={() => s.setScenario(sc.id)}>
            {sc.label}
          </Chip>
        ))}
      </div>

      {/* 경고 칩 */}
      {w && flags && (
        <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto px-5">
          {alerts(w, flags).map((a) => (
            <Chip key={a.text} tone={a.tone}>
              {a.text}
            </Chip>
          ))}
        </div>
      )}

      {/* 오늘의 코디 */}
      <div className="flex items-center justify-between px-5 pb-2 pt-4">
        <div className="flex items-center gap-1.5">
          <h2 className="text-lg font-bold">오늘의 코디</h2>
          <Chip tone="Navy">
            {rec.engine === "gemini" ? "AI 추천" : rec.engine === "rule" ? "규칙 추천" : "추천"} · 내 옷장 {s.closet.length}벌 중
          </Chip>
        </div>
        <button type="button" onClick={() => s.recommend(true)} className="flex items-center gap-1 text-xs font-medium text-muted">
          <Icon name="refresh" size={14} color="#8A94A6" />
          다시
        </button>
      </div>

      <section className="px-5">
        <div className="space-y-3 rounded-[20px] bg-white py-3.5 pl-4">
          {rec.loading || (!outfit && !rec.note) ? (
            <div className="shimmer space-y-3 pr-4">
              <p className="text-[15px] font-bold">옷장에서 코디를 고르는 중…</p>
              <div className="flex gap-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-[138px] w-24 rounded-[14px] bg-[#F2F5FA]" />
                ))}
              </div>
            </div>
          ) : !outfit ? (
            <p className="pr-4 text-sm text-muted">{rec.note ?? "추천할 코디가 없어요. 옷장에 옷을 추가해 주세요."}</p>
          ) : (
            <>
              <div className="flex items-center justify-between pr-4">
                <h3 className="text-[15px] font-bold">
                  코디 {"ABC"[idx]} · {outfit.title}
                </h3>
                <span className="text-xs font-medium text-[#A0A9B8]">
                  {idx + 1} / {rec.outfits.length}
                </span>
              </div>
              <div className="no-scrollbar flex gap-2 overflow-x-auto pr-4">
                {items.map((it) => (
                  <ClothingCard key={it.id} item={it} width={96} />
                ))}
              </div>
              <div className="pr-4">
                <div className="flex gap-2 rounded-xl bg-[#F2F5FA] p-3">
                  <Icon name="sparkle" size={16} color="#2F5BEA" className="mt-0.5 shrink-0" />
                  <p className="text-xs leading-relaxed text-[#3D475C]">{outfit.reason}</p>
                </div>
                {rec.note && <p className="mt-1.5 text-[10px] text-muted">{rec.note}</p>}
              </div>
              <div className="flex gap-2 pr-4">
                <button
                  type="button"
                  disabled={worn}
                  onClick={() => {
                    s.wear(outfit.itemIds);
                    setWorn(true);
                  }}
                  className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-navy py-3 text-sm font-bold text-white disabled:bg-[#2F5BEA]"
                >
                  {worn ? (
                    <>
                      <Icon name="check" size={16} color="#fff" /> 오늘 입은 옷으로 저장됨
                    </>
                  ) : (
                    "이걸로 입을게요"
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIdx((i) => (i + 1) % rec.outfits.length);
                    setWorn(false);
                  }}
                  className="rounded-xl bg-[#EEF1F5] px-[18px] py-3 text-sm font-medium"
                >
                  다른 코디
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
