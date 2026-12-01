"use client";

import Link from "next/link";
import { useState } from "react";
import { Garment, Icon } from "@/components/icons";
import { useStore } from "@/components/store";
import { Chip, ClothingCard } from "@/components/ui";
import { CATEGORY_LABEL, TAG_LABEL, warmthDots } from "@/lib/seed";
import type { Category, ClothingItem } from "@/lib/types";

const ORDER: Category[] = ["outer", "top", "inner", "bottom", "shoes", "etc"];
const DAY = 86400000;

export default function ClosetPage() {
  const s = useStore();
  const [filter, setFilter] = useState<Category | "all">("all");
  const [open, setOpen] = useState<ClothingItem | null>(null);

  // 렌더 중 Date.now() 대신 가장 최근 착용일을 기준으로 삼는다
  const ref = Math.max(0, ...s.closet.map((c) => (c.lastWorn ? Date.parse(c.lastWorn) : 0)), ...s.closet.map((c) => Date.parse(c.createdAt) || 0));
  const unused = s.closet.filter((c) => !c.lastWorn || ref - Date.parse(c.lastWorn) > 90 * DAY);
  const counts = ORDER.map((c) => [c, s.closet.filter((i) => i.category === c).length] as const).filter(([, n]) => n > 0);
  const shown = filter === "all" ? counts.map(([c]) => c) : [filter];

  return (
    <div>
      <header className="flex items-center justify-between px-5 pb-3 pt-5">
        <div className="flex items-baseline gap-2">
          <h1 className="text-2xl font-bold">내 옷장</h1>
          <span className="text-[15px] font-medium text-muted">{s.closet.length}벌</span>
        </div>
        <Link href="/add" className="flex items-center gap-1.5 rounded-full bg-navy py-2 pl-3 pr-3.5 text-[13px] font-bold text-white">
          <Icon name="camera" size={16} color="#fff" />옷 추가
        </Link>
      </header>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-5 pb-3">
        <Chip tone={filter === "all" ? "Navy" : "Gray"} onClick={() => setFilter("all")}>
          전체 {s.closet.length}
        </Chip>
        {counts.map(([c, n]) => (
          <Chip key={c} tone={filter === c ? "Navy" : "Gray"} onClick={() => setFilter(c)}>
            {CATEGORY_LABEL[c]} {n}
          </Chip>
        ))}
      </div>

      {unused.length > 0 && (
        <div className="px-5 pb-1">
          <div className="flex items-center gap-2.5 rounded-[14px] bg-[#FFEEE8] px-3.5 py-3">
            <Icon name="sparkle" size={18} color="#E2553A" />
            <div>
              <p className="text-[13px] font-bold">3개월째 안 입은 옷이 {unused.length}벌 있어요</p>
              <p className="text-xs text-[#8A5A4E]">{unused.slice(0, 3).map((u) => u.name).join(", ")} …</p>
            </div>
          </div>
        </div>
      )}

      {shown.map((c) => {
        const list = s.closet.filter((i) => i.category === c);
        if (!list.length) return null;
        return (
          <section key={c}>
            <div className="flex items-center gap-1.5 px-5 pb-2.5 pt-4">
              <h2 className="text-base font-bold">{CATEGORY_LABEL[c]}</h2>
              <span className="text-sm font-medium text-[#A0A9B8]">{list.length}</span>
            </div>
            <div className="grid grid-cols-3 gap-[11px] px-5">
              {list.map((it) => (
                <ClothingCard key={it.id} item={it} onClick={() => setOpen(it)} />
              ))}
            </div>
          </section>
        );
      })}

      <div className="px-5 pt-8 text-center">
        <button
          type="button"
          onClick={() => confirm("예시 옷장으로 되돌릴까요? 추가한 옷과 피드백 기록이 지워져요.") && s.resetCloset()}
          className="text-xs text-muted underline"
        >
          예시 옷장으로 초기화
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/40" onClick={() => setOpen(null)}>
          <div className="w-full max-w-[430px] rounded-t-3xl bg-white p-5 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-4">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#F2F5FA]">
                {open.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- 로컬 data URL 썸네일
                  <img src={open.photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Garment icon={open.icon} color={open.color} size={64} />
                )}
              </div>
              <div className="flex-1 space-y-1">
                <p className="text-lg font-bold">{open.name}</p>
                <p className="text-sm text-muted">
                  {CATEGORY_LABEL[open.category]} · {open.colorName} · {open.material} · {open.thickness}
                </p>
                <p className="text-sm">보온 {warmthDots(open.warmth)}</p>
                <div className="flex flex-wrap gap-1">
                  {open.tags.map((t) => (
                    <Chip key={t} tone="Blue">
                      {TAG_LABEL[t] ?? t}
                    </Chip>
                  ))}
                </div>
                <p className="text-xs text-muted">
                  마지막 착용: {open.lastWorn ? new Date(open.lastWorn).toLocaleDateString("ko-KR") : "기록 없음"}
                </p>
              </div>
              <button type="button" aria-label="닫기" onClick={() => setOpen(null)}>
                <Icon name="x" size={22} color="#8A94A6" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                s.removeItem(open.id);
                setOpen(null);
              }}
              className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#FFEEE8] py-3 text-sm font-bold text-coral"
            >
              <Icon name="trash" size={16} color="#E2553A" />
              옷장에서 빼기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
