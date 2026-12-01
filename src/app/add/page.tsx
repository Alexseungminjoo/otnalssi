"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Garment, Icon } from "@/components/icons";
import { useStore } from "@/components/store";
import { Chip, PrimaryButton, TopNav } from "@/components/ui";
import { CATEGORY_LABEL, TAG_LABEL, warmthDots } from "@/lib/seed";
import type { Category, ClothingItem, GarmentIcon } from "@/lib/types";

type Draft = Omit<ClothingItem, "id" | "createdAt"> & { recommend?: string };

const EMPTY: Draft = {
  name: "",
  category: "top",
  icon: "tshirt",
  color: "#A3A8B2",
  colorName: "",
  material: "",
  thickness: "보통",
  warmth: 3,
  tags: [],
};
const ICONS: GarmentIcon[] = ["tshirt", "knit", "hoodie", "jacket", "coat", "padding", "pants", "sneakers"];

/** 이미지를 긴 변 기준으로 줄여 JPEG data URL로 */
function shrink(file: File, max: number, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * r);
      c.height = Math.round(img.height * r);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", quality));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

export default function AddPage() {
  const s = useStore();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "analyzing" | "done" | "manual">("idle");
  const [error, setError] = useState<string | null>(null);
  const [d, setD] = useState<Draft>(EMPTY);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  async function onFile(f: File | undefined) {
    if (!f) return;
    setError(null);
    setStatus("analyzing");
    try {
      const [big, thumb] = await Promise.all([shrink(f, 768), shrink(f, 240, 0.7)]);
      setPhoto(thumb);
      const res = await fetch("/api/tag", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: big }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "분석 실패");
      setD({ ...EMPTY, ...j.tag, warmth: Math.max(1, Math.min(5, Number(j.tag.warmth) || 3)) });
      setStatus("done");
    } catch (e) {
      setError((e as Error).message);
      setStatus("manual");
    }
  }

  function save() {
    const item: ClothingItem = {
      ...d,
      name: d.name.trim() || `${d.colorName} ${CATEGORY_LABEL[d.category]}`.trim(),
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      photo: photo ?? undefined,
    };
    delete (item as Draft).recommend;
    s.addItem(item);
    router.push("/closet");
  }

  const showForm = status === "done" || status === "manual";

  return (
    <div className="flex min-h-[calc(100dvh-6rem)] flex-col">
      <TopNav title="옷 등록" />

      {/* 사진 영역 */}
      <div className="px-5">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="relative flex h-[240px] w-full items-center justify-center overflow-hidden rounded-[20px] bg-[#E9EDF4]"
        >
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- 사용자가 고른 로컬 사진 미리보기
            <img src={photo} alt="등록할 옷" className="h-full w-full object-contain" />
          ) : status === "manual" ? (
            <Garment icon={d.icon} color={d.color} size={150} />
          ) : (
            <div className="flex flex-col items-center gap-2 text-muted">
              <Icon name="camera" size={40} color="#8A94A6" />
              <span className="text-sm font-medium">눌러서 옷 사진 찍기 / 고르기</span>
              <span className="text-xs">바닥이나 옷걸이에 펼쳐서 찍으면 정확해요</span>
            </div>
          )}
          {/* 스캔 코너 */}
          {(photo || status === "manual") &&
            ["left-[18%] top-[10%] border-l-4 border-t-4 rounded-tl-lg", "right-[18%] top-[10%] border-r-4 border-t-4 rounded-tr-lg", "right-[18%] bottom-[10%] border-r-4 border-b-4 rounded-br-lg", "left-[18%] bottom-[10%] border-l-4 border-b-4 rounded-bl-lg"].map((c) => (
              <span key={c} className={`absolute h-7 w-7 border-brand ${c}`} />
            ))}
          {status === "analyzing" && <span className="scanline absolute inset-x-[18%] h-0.5 bg-brand shadow-[0_0_12px_#2F5BEA]" />}
          {photo && (
            <span className="absolute left-4 top-4">
              <Chip tone="Navy">{status === "analyzing" ? "AI 분석 중…" : status === "done" ? "✓ AI 분석 완료" : "직접 입력"}</Chip>
            </span>
          )}
          {photo && (
            <span className="absolute bottom-4 right-4 flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-medium">
              <Icon name="camera" size={14} color="#1F2A44" />
              다시 찍기
            </span>
          )}
        </button>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        {status === "idle" && (
          <button type="button" onClick={() => setStatus("manual")} className="mt-3 w-full text-center text-sm font-medium text-brand">
            사진 없이 직접 입력할게요
          </button>
        )}
        {error && <p className="mt-2 text-xs text-coral">{error}</p>}
      </div>

      {showForm && (
        <>
          <div className="space-y-1 px-5 pb-2.5 pt-[18px]">
            <div className="flex items-center gap-1.5">
              <Icon name="sparkle" size={18} color="#2F5BEA" />
              <h2 className="text-[17px] font-bold">{status === "done" ? "AI 분석 결과" : "옷 정보 입력"}</h2>
            </div>
            <p className="text-xs text-muted">{status === "done" ? "틀린 항목은 눌러서 바로 고칠 수 있어요" : "보온 점수만 정확하면 추천이 잘 돼요"}</p>
          </div>
          <div className="px-5">
            <div className="divide-y divide-[#EEF1F5] rounded-2xl bg-white px-4">
              <Row label="이름">
                <input value={d.name} onChange={(e) => set("name", e.target.value)} placeholder="예: 카키 바람막이" className="w-40 text-right text-sm font-bold outline-none" />
              </Row>
              <Row label="종류">
                <select value={d.category} onChange={(e) => set("category", e.target.value as Category)} className="text-right text-sm font-bold outline-none">
                  {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Row>
              <Row label="모양">
                <div className="flex gap-1">
                  {ICONS.map((ic) => (
                    <button key={ic} type="button" onClick={() => set("icon", ic)} className={`rounded-md p-0.5 ${d.icon === ic ? "bg-[#EAF0FF] ring-1 ring-brand" : ""}`}>
                      <Garment icon={ic} color={d.color} size={22} />
                    </button>
                  ))}
                </div>
              </Row>
              <Row label="색상">
                <label className="flex items-center gap-1.5">
                  <input type="color" value={d.color} onChange={(e) => set("color", e.target.value)} aria-label="색상 고르기" className="h-6 w-6 cursor-pointer rounded-full border border-line bg-transparent p-0" />
                  <input value={d.colorName} onChange={(e) => set("colorName", e.target.value)} placeholder="카키" className="w-20 text-right text-sm font-bold outline-none" />
                </label>
              </Row>
              <Row label="소재">
                <input value={d.material} onChange={(e) => set("material", e.target.value)} placeholder="나일론" className="w-36 text-right text-sm font-bold outline-none" />
              </Row>
              <Row label="두께">
                <div className="flex gap-1">
                  {(["얇음", "보통", "두꺼움"] as const).map((t) => (
                    <Chip key={t} tone={d.thickness === t ? "Navy" : "Gray"} onClick={() => set("thickness", t)}>
                      {t}
                    </Chip>
                  ))}
                </div>
              </Row>
              <Row label="보온 점수">
                <div className="flex items-center gap-2">
                  <input type="range" min={1} max={5} value={d.warmth} onChange={(e) => set("warmth", Number(e.target.value))} className="w-24 accent-navy" />
                  <span className="text-sm font-bold">
                    {warmthDots(d.warmth)} {d.warmth}/5
                  </span>
                </div>
              </Row>
              <Row label="특징">
                <div className="flex flex-wrap justify-end gap-1">
                  {Object.entries(TAG_LABEL).map(([k, v]) => (
                    <Chip key={k} tone={d.tags.includes(k) ? "Blue" : "Gray"} onClick={() => set("tags", d.tags.includes(k) ? d.tags.filter((t) => t !== k) : [...d.tags, k])}>
                      {v}
                    </Chip>
                  ))}
                </div>
              </Row>
              {d.recommend && (
                <Row label="추천 날씨">
                  <span className="text-sm font-bold text-brand">{d.recommend}</span>
                </Row>
              )}
            </div>
          </div>
          <div className="flex-1" />
          <div className="px-5 pt-5">
            <PrimaryButton onClick={save} className="w-full py-4 text-[15px]">
              <Icon name="check" size={18} color="#fff" />
              옷장에 추가하기
            </PrimaryButton>
          </div>
        </>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-[46px] items-center justify-between gap-3 py-2.5">
      <span className="shrink-0 text-[13px] text-muted">{label}</span>
      {children}
    </div>
  );
}
