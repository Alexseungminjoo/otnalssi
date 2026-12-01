"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Garment, Icon } from "./icons";
import type { ClothingItem } from "@/lib/types";
import { warmthDots } from "@/lib/seed";

const CHIP: Record<string, string> = {
  Blue: "bg-[#EAF0FF] text-[#2F5BEA]",
  Coral: "bg-[#FFEEE8] text-[#E2553A]",
  Gray: "bg-[#EEF1F5] text-[#556074]",
  Navy: "bg-navy text-white",
};

export function Chip({ tone = "Gray", children, onClick }: { tone?: keyof typeof CHIP | string; children: React.ReactNode; onClick?: () => void }) {
  const cls = `inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${CHIP[tone] ?? CHIP.Gray}`;
  return onClick ? (
    <button type="button" onClick={onClick} className={cls}>
      {children}
    </button>
  ) : (
    <span className={cls}>{children}</span>
  );
}

/** width를 주지 않으면 부모(그리드 칸) 너비를 채운다 */
export function ClothingCard({ item, width, onClick }: { item: ClothingItem; width?: number; onClick?: () => void }) {
  const tag = `${item.tags.includes("fuzzy") && item.category === "top" ? "기모" : "보온"} ${warmthDots(item.warmth)}`;
  return (
    <button
      type="button"
      onClick={onClick}
      style={width ? { width } : undefined}
      className="flex min-w-0 shrink-0 flex-col gap-1.5 rounded-[14px] border border-line bg-white p-2 pb-2.5 text-left"
    >
      <div className="flex h-20 w-full items-center justify-center overflow-hidden rounded-[10px] bg-[#F2F5FA]">
        {item.photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- 로컬 data URL 썸네일
          <img src={item.photo} alt={item.name} className="h-full w-full object-cover" />
        ) : (
          <Garment icon={item.icon} color={item.color} />
        )}
      </div>
      <span className="truncate text-xs font-medium text-navy">{item.name}</span>
      <span className="truncate text-[10px] text-muted">{tag}</span>
    </button>
  );
}

export function StatusSpacer() {
  return <div className="h-3" />;
}

export function TopNav({ title, back = "/" }: { title: string; back?: string }) {
  return (
    <div className="flex items-center gap-1 px-3 pb-2 pt-4">
      <Link href={back} aria-label="뒤로" className="p-1">
        <Icon name="back" size={24} color="#1F2A44" />
      </Link>
      <h1 className="text-[17px] font-bold text-navy">{title}</h1>
    </div>
  );
}

const TABS = [
  { href: "/", label: "오늘", icon: "home" },
  { href: "/closet", label: "옷장", icon: "shirt" },
  { href: "/add", label: "등록", icon: "camera" },
  { href: "/weather", label: "날씨", icon: "sun" },
];

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto flex h-[76px] max-w-[430px] justify-between border-t border-line bg-white px-8 pt-2.5 pb-[env(safe-area-inset-bottom)]">
      {TABS.map((t) => {
        const on = t.href === "/" ? path === "/" : path.startsWith(t.href);
        const col = on ? "#2F5BEA" : "#A0A9B8";
        return (
          <Link key={t.href} href={t.href} className="flex flex-col items-center gap-1">
            <Icon name={t.icon} size={24} color={col} />
            <span className={`text-[11px] ${on ? "font-bold" : "font-medium"}`} style={{ color: col }}>
              {t.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

export function PrimaryButton({ children, onClick, disabled, className = "" }: { children: React.ReactNode; onClick?: () => void; disabled?: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center justify-center gap-1.5 rounded-xl bg-navy py-3.5 text-sm font-bold text-white disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}
