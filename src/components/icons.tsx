import type { GarmentIcon } from "@/lib/types";

const UI: Record<string, React.ReactNode> = {
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </>
  ),
  cloud: <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />,
  wind: <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2M9.6 4.6A2 2 0 1 1 11 8H2M12.6 19.4A2 2 0 1 0 14 16H2" />,
  umbrella: <path d="M22 12a10.06 10.06 1 0 0-20 0ZM12 12v8a2 2 0 0 0 4 0M12 2v1" />,
  dust: <path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2M16 17H7M17 21H9" />,
  droplet: <path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" />,
  thermo: <path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z" />,
  home: <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10" />,
  shirt: (
    <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" />
  ),
  camera: (
    <>
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </>
  ),
  user: (
    <>
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </>
  ),
  sparkle: <path d="M12 3l1.9 5.8L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.2z" />,
  refresh: <path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5" />,
  check: <path d="M20 6 9 17l-5-5" />,
  back: <path d="m15 18-6-6 6-6" />,
  pin: (
    <>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  plus: <path d="M5 12h14M12 5v14" />,
  trash: <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />,
  pencil: <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />,
  x: <path d="M18 6 6 18M6 6l12 12" />,
};

export function Icon({ name, size = 24, color = "currentColor", className }: { name: keyof typeof UI | string; size?: number; color?: string; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {UI[name] ?? UI.sun}
    </svg>
  );
}

const G: Record<GarmentIcon, React.ReactNode> = {
  tshirt: <path d="M16 6 8 10l-4 8 6 3 2-4v25h24V17l2 4 6-3-4-8-8-4c-2 4-14 4-16 0Z" />,
  knit: (
    <>
      <path d="M16 6 8 9 3 36l6 1 4-19v24h22V18l4 19 6-1-5-27-8-3c-2 4-14 4-16 0Z" />
      <path d="M13 38h22M18 22v14M24 22v14M30 22v14" fill="none" strokeOpacity={0.35} />
    </>
  ),
  padding: (
    <>
      <path d="M17 4 6 10 4 34l6 1 1-14v25h26V21l1 14 6-1-2-24-11-6-7 6Z" />
      <path d="M11 18h26M11 26h26M11 34h26M11 42h26M24 10v36" fill="none" strokeOpacity={0.35} />
    </>
  ),
  coat: (
    <>
      <path d="M17 4 6 10 4 36l6 1 1-16v25h26V21l1 16 6-1-2-26-11-6-7 8Z" />
      <path d="M24 12v34" fill="none" strokeOpacity={0.5} />
      <circle cx="27" cy="24" r="1" />
      <circle cx="27" cy="31" r="1" />
    </>
  ),
  jacket: (
    <>
      <path d="M17 5 7 10 4 34l6 1 2-14v19h24V21l2 14 6-1-3-24-10-5-7 6Z" />
      <path d="M24 11v29M12 40h24" fill="none" strokeOpacity={0.5} />
    </>
  ),
  hoodie: (
    <>
      <path d="M17 7 8 11 4 36l6 1 3-17v22h22V20l3 17 6-1-4-25-9-4c0-4-3-6-7-6s-7 2-7 6Z" />
      <path d="M18 30h12v6H18z" fill="none" strokeOpacity={0.4} />
    </>
  ),
  pants: (
    <>
      <path d="M12 4h24l2 42H27l-3-28-3 28H10Z" />
      <path d="M12 9h24" fill="none" strokeOpacity={0.4} />
    </>
  ),
  sneakers: (
    <>
      <path d="M4 30c0-6 4-10 8-10l8 2 8 8 14 2c3 1 4 4 4 6v2H4Z" />
      <path d="M4 36h42M16 24l2 4M20 25l2 4" fill="none" strokeOpacity={0.4} />
    </>
  ),
};

export function Garment({ icon, color, size = 56 }: { icon: GarmentIcon; color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill={color} stroke="#1F2A44" strokeWidth={1.5} strokeLinejoin="round" aria-hidden>
      {G[icon] ?? G.tshirt}
    </svg>
  );
}
