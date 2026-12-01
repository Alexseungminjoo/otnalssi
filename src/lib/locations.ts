import type { Location } from "./types";

/** 데모용 지역 프리셋. station은 에어코리아 도시대기 측정소 이름(서울은 구 이름). */
export const LOCATIONS: Location[] = [
  { id: "sinchon", name: "서대문구 신촌동", lat: 37.5598, lon: 126.9425, station: "서대문구" },
  { id: "hongdae", name: "마포구 서교동", lat: 37.5563, lon: 126.922, station: "마포구" },
  { id: "gwanghwamun", name: "종로구 세종로", lat: 37.5759, lon: 126.9768, station: "종로구" },
  { id: "gangnam", name: "강남구 역삼동", lat: 37.4979, lon: 127.0276, station: "강남구" },
  { id: "snu", name: "관악구 신림동", lat: 37.4602, lon: 126.952, station: "관악구" },
  { id: "jamsil", name: "송파구 잠실동", lat: 37.5133, lon: 127.1001, station: "송파구" },
];

export function findLocation(id: string | null | undefined): Location {
  return LOCATIONS.find((l) => l.id === id) ?? LOCATIONS[0];
}

/** 현재 위치와 가장 가까운 프리셋(측정소 선택용) */
export function nearestLocation(lat: number, lon: number): Location {
  let best = LOCATIONS[0];
  let bestD = Infinity;
  for (const l of LOCATIONS) {
    const d = (l.lat - lat) ** 2 + (l.lon - lon) ** 2;
    if (d < bestD) {
      bestD = d;
      best = l;
    }
  }
  return best;
}
