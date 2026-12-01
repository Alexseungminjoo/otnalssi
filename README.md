# 옷날씨 👕☀️

**내 옷장에 실제로 있는 옷**으로 오늘 날씨에 맞는 코디를 추천하는 웹앱 (VERY 데모데이 프로토타입)

- 날씨 판단: 공공데이터(기상청 단기예보·초단기실황, 한국환경공단 에어코리아) + 규칙 엔진
- 스타일 판단: Gemini API (색 조합·레이어링·추천 이유), 옷 사진 자동 태깅
- 키가 없어도 **시연용 데이터 + 규칙 기반 추천**으로 동작해요

## 화면

| 경로 | 내용 |
|---|---|
| `/` | 오늘 날씨 카드, 경고 칩, AI 코디 3개, 시연용 날씨 시나리오(비/강풍/한여름) |
| `/closet` | 내 옷장(카테고리 필터, 3개월 안 입은 옷 안내, 상세·삭제) |
| `/add` | 사진 촬영 → Gemini 비전 태깅 → 수정 후 등록 (직접 입력도 가능) |
| `/weather` | 시간별 기온·풍속, 코디에 반영된 날씨 요인, 착용 피드백(추위 민감도 보정) |

옷장·피드백 기록은 브라우저 `localStorage`에 저장돼요(로그인 없음).

## 공공데이터 활용

| 데이터 | 제공 | 사용 값 |
|---|---|---|
| 기상청_단기예보 조회서비스 (`getVilageFcst`, `getUltraSrtNcst`) | 기상청 | 기온, 최저·최고, 풍속, 강수확률·형태, 하늘상태, 습도 |
| 에어코리아_대기오염정보 (`getMsrstnAcctoRltmMesureDnsty`) | 한국환경공단 | PM10·PM2.5 농도와 등급 |

- 위경도 → 기상청 격자(nx, ny)는 `src/lib/grid.ts`
- 체감온도는 기상청 겨울철 산식 `src/lib/weather.ts`
- 날씨 → 옷 판단 규칙은 `src/lib/rules.ts`

## 실행

```bash
npm install
cp .env.example .env.local   # 키 입력
npm run dev
```

### 환경변수

| 이름 | 설명 |
|---|---|
| `DATA_GO_KR_SERVICE_KEY` | 공공데이터포털 일반 인증키(디코딩 키 권장). 두 API 모두 활용신청 필요 |
| `GEMINI_API_KEY` | Google AI Studio API 키 |
| `GEMINI_MODEL` | (선택) 기본값 `gemini-3.8-flash` |

## 배포

Vercel에서 이 저장소를 Import → Environment Variables에 위 키 입력 → Deploy.
