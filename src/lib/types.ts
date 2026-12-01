export type Category = "outer" | "top" | "inner" | "bottom" | "shoes" | "etc";

export type GarmentIcon =
  | "tshirt"
  | "knit"
  | "padding"
  | "coat"
  | "jacket"
  | "hoodie"
  | "pants"
  | "sneakers";

/** 옷장에 등록된 옷 한 벌 */
export interface ClothingItem {
  id: string;
  name: string;
  category: Category;
  icon: GarmentIcon;
  color: string; // hex
  colorName: string;
  material: string;
  thickness: "얇음" | "보통" | "두꺼움";
  warmth: number; // 1~5
  /** windproof | waterproof | fuzzy(기모·니트 겉감) | flowy(와이드·스커트) | rainSensitive(스웨이드·캔버스·밝은 색) */
  tags: string[];
  photo?: string; // 작은 썸네일 data URL
  lastWorn?: string; // ISO date
  createdAt: string;
}

export interface HourlyPoint {
  time: string; // "15시"
  temp: number;
  wind: number;
  pop: number;
  sky: "맑음" | "구름많음" | "흐림";
  pty: number; // 0 없음 1 비 2 비/눈 3 눈 4 소나기
}

export interface WeatherSummary {
  temp: number;
  feelsLike: number;
  tmin: number;
  tmax: number;
  range: number;
  windNow: number;
  windMax: number;
  windMaxTime: string;
  popMax: number;
  humidity: number;
  sky: string;
  rain: boolean;
  description: string;
  hourly: HourlyPoint[];
  pm10?: number;
  pm25?: number;
  pm10Grade?: number; // 1 좋음 2 보통 3 나쁨 4 매우나쁨
  airTime?: string;
  baseTime: string;
  source: "live" | "demo";
  notes: string[];
}

export interface Outfit {
  title: string;
  itemIds: string[];
  reason: string;
}

export interface Location {
  id: string;
  name: string;
  lat: number;
  lon: number;
  station: string; // 에어코리아 측정소명
}
