"use client";

import { Icon } from "@/components/icons";
import { useStore, type WearLog } from "@/components/store";
import { Chip, TopNav } from "@/components/ui";
import { factors, getFlags } from "@/lib/rules";

const SENS = ["더위 많이 탐 +2", "더위 조금 탐 +1", "보통", "추위 조금 탐 +1", "추위 많이 탐 +2"];

export default function WeatherPage() {
  const s = useStore();
  const w = s.weather;
  const last = s.history[0];
  const lastItems = last ? last.itemIds.map((id) => s.closet.find((c) => c.id === id)?.name).filter(Boolean) : [];

  return (
    <div>
      <TopNav title="오늘 날씨 한눈에" />
      <p className="px-5 pb-3 text-[11px] text-muted">
        {w?.source === "live" ? "기상청 단기예보 · 에어코리아 실시간" : "시연용 데이터"} | {s.location?.name ?? "…"} 기준
        {w?.airTime ? ` · 대기 ${w.airTime.slice(11)}` : ""}
      </p>

      {!w ? (
        <p className="shimmer px-5 text-sm text-muted">{s.weatherError ?? "불러오는 중…"}</p>
      ) : (
        <>
          {/* 시간별 */}
          <section className="px-5">
            <div className="space-y-3 rounded-[20px] bg-white p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">시간별 기온</h2>
                <Chip tone="Coral">일교차 {w.range}°</Chip>
              </div>
              <div className="flex items-end justify-between">
                {w.hourly.map((h) => {
                  const hot = h.temp >= w.tmax - 1;
                  const cold = h.temp <= w.tmin + 1;
                  const minT = Math.min(...w.hourly.map((x) => x.temp));
                  return (
                    <div key={h.time} className="flex flex-col items-center gap-1.5">
                      <span className={`text-[13px] font-bold ${hot ? "text-coral" : cold ? "text-brand" : ""}`}>{h.temp}°</span>
                      <span
                        className="w-5 rounded-lg"
                        style={{ height: (h.temp - minT) * 7 + 22, background: hot ? "#FFB59F" : cold ? "#9DB5FF" : "#C9D3E6" }}
                      />
                      <Icon name={h.pty > 0 ? "umbrella" : h.wind >= 7 ? "wind" : h.sky === "맑음" ? "sun" : "cloud"} size={16} color="#8A94A6" />
                      <span className="text-[11px] font-medium text-muted">{h.time}</span>
                      <span className={`text-[10px] ${h.wind >= 7 ? "text-coral" : "text-[#A0A9B8]"}`}>{h.wind}m/s</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 반영 요인 */}
          <div className="flex items-center gap-1.5 px-5 pb-2.5 pt-[18px]">
            <Icon name="sparkle" size={16} color="#2F5BEA" />
            <h2 className="text-[15px] font-bold">오늘 코디에 반영된 날씨</h2>
          </div>
          <section className="px-5">
            <div className="divide-y divide-[#EEF1F5] rounded-2xl bg-white px-3.5">
              {factors(w, getFlags(w, s.sensitivity)).map((f) => (
                <div key={f.title} className="flex items-center gap-2.5 py-2">
                  <span className="rounded-[10px] bg-[#F2F5FA] p-[7px]">
                    <Icon name={f.icon} size={18} color="#2F5BEA" />
                  </span>
                  <div>
                    <p className="text-[13px] font-bold">{f.title}</p>
                    <p className="text-xs text-[#5B6578]">→ {f.effect}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* 피드백 */}
      <section className="px-5 pt-4">
        <div className="space-y-2.5 rounded-[20px] bg-navy p-4 text-white">
          {last ? (
            <>
              <div>
                <p className="text-[15px] font-bold">최근 코디 어땠어요?</p>
                <p className="text-xs opacity-70">
                  {lastItems.join(" + ") || "삭제된 옷"} · 체감 {last.feelsLike}° · {new Date(last.date).toLocaleDateString("ko-KR")}
                </p>
              </div>
              <div className="flex gap-2">
                {(
                  [
                    ["cold", "추웠어요"],
                    ["good", "딱 좋았어요"],
                    ["hot", "더웠어요"],
                  ] as [WearLog["feedback"], string][]
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => s.giveFeedback(0, k)}
                    className={`flex-1 rounded-[10px] py-2.5 text-[13px] ${last.feedback === k ? "bg-white font-bold text-navy" : "bg-white/12 font-medium"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div>
              <p className="text-[15px] font-bold">아직 입은 코디가 없어요</p>
              <p className="text-xs opacity-70">홈에서 &lsquo;이걸로 입을게요&rsquo;를 누르면 여기서 피드백할 수 있어요</p>
            </div>
          )}
          <p className="text-[11px] opacity-75">
            나의 추위 민감도: <b>{SENS[s.sensitivity + 2]}</b> · 피드백할수록 추천 온도가 맞춰져요
          </p>
        </div>
      </section>
    </div>
  );
}
