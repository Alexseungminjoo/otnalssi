import type { ClothingItem } from "./types";

type Seed = Omit<ClothingItem, "id" | "createdAt">;
const s = (
  name: string,
  category: ClothingItem["category"],
  icon: ClothingItem["icon"],
  color: string,
  colorName: string,
  material: string,
  thickness: ClothingItem["thickness"],
  warmth: number,
  tags: string[] = [],
  lastWorn?: string,
): Seed => ({ name, category, icon, color, colorName, material, thickness, warmth, tags, lastWorn });

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

/** 처음 실행 시 들어가는 예시 옷장(목업과 같은 옷들) */
export const SEED: Seed[] = [
  s("검정 롱패딩", "outer", "padding", "#2B2F38", "검정", "나일론·덕다운", "두꺼움", 5, ["windproof"], daysAgo(1)),
  s("회색 울코트", "outer", "coat", "#8C8F96", "회색", "울", "두꺼움", 4, ["fuzzy"], daysAgo(2)),
  s("네이비 숏패딩", "outer", "padding", "#2E3F6B", "네이비", "나일론·웰론", "두꺼움", 4, ["windproof"], daysAgo(9)),
  s("카키 바람막이", "outer", "jacket", "#6B7046", "카키", "나일론", "얇음", 2, ["windproof", "waterproof"], daysAgo(120)),
  s("베이지 트렌치", "outer", "coat", "#CDB48E", "베이지", "면 개버딘", "보통", 2, ["rainSensitive"], daysAgo(40)),
  s("데님 재킷", "outer", "jacket", "#5B7BA6", "연청", "데님", "보통", 2, [], daysAgo(100)),
  s("네이비 니트", "top", "knit", "#2E3F6B", "네이비", "울 혼방", "보통", 3, ["fuzzy"], daysAgo(2)),
  s("회색 후드티", "top", "hoodie", "#A3A8B2", "회색", "면 기모", "두꺼움", 3, ["fuzzy"], daysAgo(5)),
  s("흰 셔츠", "top", "tshirt", "#F4F4F0", "흰색", "면", "얇음", 1, [], daysAgo(6)),
  s("베이지 맨투맨", "top", "hoodie", "#D9C7A8", "베이지", "면", "보통", 2, [], daysAgo(95)),
  s("검정 반팔티", "top", "tshirt", "#2B2F38", "검정", "면", "얇음", 1, [], daysAgo(130)),
  s("히트텍 이너", "inner", "tshirt", "#F1F1EE", "아이보리", "발열 원단", "얇음", 2, [], daysAgo(1)),
  s("흑청 데님", "bottom", "pants", "#3A4A66", "흑청", "데님", "보통", 2, [], daysAgo(1)),
  s("기모 슬랙스", "bottom", "pants", "#4A4F5A", "차콜", "폴리 기모", "두꺼움", 3, [], daysAgo(3)),
  s("회색 와이드 슬랙스", "bottom", "pants", "#8C8F96", "회색", "폴리", "보통", 2, ["flowy"], daysAgo(20)),
  s("베이지 면바지", "bottom", "pants", "#CDB48E", "베이지", "면", "보통", 2, ["rainSensitive"], daysAgo(110)),
  s("카키 반바지", "bottom", "pants", "#6B7046", "카키", "면", "얇음", 1, [], daysAgo(100)),
  s("흰 운동화", "shoes", "sneakers", "#FAFAFA", "흰색", "가죽·캔버스", "보통", 2, ["rainSensitive"], daysAgo(1)),
  s("검정 방수 운동화", "shoes", "sneakers", "#2B2F38", "검정", "고어텍스", "보통", 2, ["waterproof"], daysAgo(15)),
  s("브라운 스웨이드 부츠", "shoes", "sneakers", "#8B6A4E", "브라운", "스웨이드", "두꺼움", 3, ["rainSensitive"], daysAgo(30)),
];

export function seedCloset(): ClothingItem[] {
  const now = new Date().toISOString();
  return SEED.map((x, i) => ({ ...x, id: `seed-${i + 1}`, createdAt: now }));
}

export const CATEGORY_LABEL: Record<ClothingItem["category"], string> = {
  outer: "아우터",
  top: "상의",
  inner: "이너",
  bottom: "하의",
  shoes: "신발",
  etc: "기타",
};

export const TAG_LABEL: Record<string, string> = {
  windproof: "방풍",
  waterproof: "방수",
  fuzzy: "기모·니트 겉감",
  flowy: "와이드·스커트",
  rainSensitive: "비에 약함",
};

export function warmthDots(n: number) {
  return "●".repeat(n) + "○".repeat(5 - n);
}
