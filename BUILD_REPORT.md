# 데이터탐정단 — Build Report (2026-12-10 overnight, expanded 2026-12-11 00:00 KST)

## Live URL
- **https://datatamjungdan.vercel.app/**
- Alias: https://datatamjungdan-ekdrnzld-3697.vercel.app/
- Vercel project: `datatamjungdan` (prj_BrdYqxF2gfA0TEGu0G2BXNdJMZhs)
- GitHub: **https://github.com/Dmin3/datatamjungdan** (public, `main`) — main pushes auto-deploy (Vercel Git connected 2026-12-10 23:36 KST, browser-verified: "Connected Git Repository: Dmin3/datatamjungdan")

## What was built (static site, no framework)
- `index.html` — hub home: hero, stats (19 / 12 APIs / 5 score / 167 시·군·구), marquee ticker, series filter (전체/점수/탐정/예보·장터/매칭·지도) + 정렬 (출시 순서 / 점수 높은 순), all 19 project cards, hub share button
- `score.html` — 점수 시리즈 5탄 (탐지기 61 / 내땅 74 / 수돗물 82 / 갯벌 58 / 건물 71 — 모두 예시 점수), 출시 순서, API 현황표 (9 승인, 1 대기)
- `detective.html` — 탐정 시리즈 7탄 (알약탐정, 병원값탐정, 복지놓친돈찾기, 상표충돌알림, 급식알림이, 고기진품스캐너, 헌법시계)
- `forecast.html` — 예보·장터 4탄 (물때장터, 장바구니예보, 수출타이밍레이더, 작은수출상자)
- `matching.html` — 매칭·지도 3탄 (유기동물매칭, 약초밭지도, 책취향지도)
- `detector.html` — 사라지는 동네 탐지기: 예시 지역 검색 (12개 지역), 시나리오 계산기 (인구 35% + 학교 25% + 상가 20% + 집값 20%), 4개 신호
- `project-<slug>.html` × 18 — 탐지기 제외 18개 프로젝트 각각의 상세 페이지: 하는 일, 쓰는 공공 API 목록, 예시 결과/점수, 상태·난이도·출시 순서, 이전/다음 프로젝트 링크, 공유 버튼. 탐지기는 `detector.html`이 상세 페이지 역할을 합니다.
- `data.js` — 19개 프로젝트의 단일 진실 원천 (rank, series, 이름, hook, 설명, API, 상태, 난이도, 예시 점수, 상세 페이지). `app.js` — 카드 렌더링, 필터/정렬, 공유, 탐지기 검색/계산기. `styles.css`, `vercel.json` (cleanUrls).

## Design (fixed, per Frontier Design gallery research)
- Editorial premium look from contralabs.com/frontierdesign/gallery (Vellum 94%, NovaraAI 94%, Bandstand 97%, Good Creature 96%): huge serif display headline with italic accent word, small wide-tracked uppercase micro-labels, generous whitespace, hairline dividers, numbered sections 01/02/03, palette limited to 2 base colors + 1 accent, cards 20px radius, one-line meta, arrow CTA, hero → 2 CTAs → proof/numbers → full-bleed visual, marquee ticker, big footer CTA
- Palette: warm cream #FAF7F2, charcoal #171412, amber/orange accent #E8590C / #F59E0B; Georgia serif display, system sans body

## One-click sharing
- Every project card, every detail page, every series page and the hub hero has a share button.
- Behaviour: `navigator.share` when available (mobile), otherwise clipboard copy with fallback (`execCommand`) and a "링크 복사됨" toast; share failure shows a plain message asking the user to copy the address-bar URL.
- Every page (24 HTML files) carries Open Graph + Twitter meta tags (title, description, og:url, og:site_name) so shared links preview correctly. No og:image yet (no image asset) — previews will be text-only.

## Project list — verified against the hub artifact
- The 19 names/series used here were verified by inspecting the hub artifact `deiteotamjeongdan` (2026-12-11 00:00 KST inspection, confidence: confirmed): 점수 5, 탐정 7, 예보·장터 4, 매칭·지도 3, hooks/descriptions verbatim, only 사라지는 동네 탐지기 is 프로토타입 완성, 물때장터/알약탐정/장바구니예보 are 1차 출시 예정.
- **Discrepancy noted:** the expansion brief listed a different detective/forecast/matching set (창업 사기 탐지기, 내 업종 법 바뀜 알림, 단풍·벚꽃 타이밍, 낚시·바다 타이밍, 명절 휴게소, 무료로 할 수 있는 것 지도, 사람 없는 관광지 찾기). Those names do NOT appear in the verified hub artifact's 19; the hub's 19 (복지놓친돈찾기, 급식알림이, 물때장터, 수출타이밍레이더, 작은수출상자, 약초밭지도, 책취향지도 등) were used instead, per the brief's own rule ("verify against the hub artifact; do not invent a new project name silently"). The 7 names from the brief belong to the original 6 ideas / competitor-check list, not to the hub's 19.
- Hook figures ("안심 점수 87점", "40만 원 싸다", "월 23만 원") are illustrative hook copy from the hub, not measured data — marked as examples on the site where they appear.

## API status
- Score-series APIs approved 2026-12-10, expiry 2028-12-10: 9 of 10 (상수도법정수질정보, 조류경보제, 팜맵 토양검정, 토양검정 화학성 V2, 지역별 도·소매 가격정보, 조석예보, 조위관측소 최신 관측데이터, 구급통계서비스, 건축물대장정보)
- #10 용도별건물정보: pending — VWorld signup suspended since 2026-11-25, no VWorld account
- Detector APIs also approved: 주민등록인구, 상가(상권)정보, 아파트 매매 실거래가, 학교알리미
- **No API keys embedded anywhere. All scores on the site are clearly labelled 예시 점수.**

## QA — 2026-12-11 00:00 KST, local + live (script: /tmp/qa.py)
- `node --check data.js, app.js` — PASS
- Data consistency: 19 projects, series split 5/7/4/3, 19 unique ids — PASS
- Local serve (python http.server): 24 HTML pages + CSS/JS all 200 — PASS
- Internal links: 27 distinct internal links, all resolve to files in the repo — PASS
- Every project page exists and is linked (cards link to `page` field; prev/next links chain ranks 0–18) — PASS
- OG meta + share button present on all 24 pages — PASS
- No `serviceKey`/`api_key` strings anywhere — PASS
- Score pages label example scores — PASS
- Clean URLs (`/score`, `/detective`, `/forecast`, `/matching`, `/detector`): served by Vercel `cleanUrls:true` — verified live after deploy (see below); python http.server 404s on these locally, which is a local-server limitation, not a site bug.

## Bugs found and fixed
1. **Mobile nav invisible** — `.nav-links{display:none}` below 820px hid all navigation on phones. Fixed: nav wraps, links become a horizontal scroll row, the small CTA button hides instead.
2. **Duplicate footer** — generated series/project pages had two `foot-bottom` blocks (template + extra line). Fixed in generator, regenerated, verified 1 per page.
3. **Generator crash** — series metadata key was `matching` but series id is `match`, so `matching.html` failed to generate. Fixed key, regenerated all pages.
4. **Detector table overflow on mobile** — table had no scroll wrapper. Fixed: wrapped in `.table-wrap{overflow-x:auto}` with min-width.
5. **Cards had no share action and no sort** — added share button to every card, sort select (출시 순서 / 점수 높은 순) on the hub, share buttons on all series/detail pages.
6. **No OG meta** — added per-page OG/Twitter meta to all 24 pages.
7. **Score page API #5 note missing** — 지역별 도·소매 가격정보 is also used by 장바구니예보 (forecast series); added a clarifying note on the score page.

## GitHub push history
- Initial: commit 2915e59 (9 files) + a84bfaf9 (BUILD_REPORT update), 2026-12-10 23:33–23:34 KST.
- Expansion push: (see "Deploy" below for the new commit SHA).

## Deploy
- Expansion push: commit **31aff1c43cab72cf62620528d4fd964dbfc77131** (2026-12-11 00:00 KST, 27 files) — Vercel auto-deploy triggered a new production deployment **dpl_2jyaBMbaYCB7zhhjRGThLyUpaXxV**, state READY, githubCommitSha matches the push.
- Live verification 2026-12-11 00:00 KST: `/`, `/score`, `/detective`, `/forecast`, `/matching`, `/detector`, `/styles.css`, `/data.js`, `/app.js` all 200; all 18 `/project-<slug>` clean URLs 200 (the `.html` forms return 308 to the clean URL, which is Vercel `cleanUrls` behaviour). Live `/detective` contains 탐정 시리즈 content; live `/project-pill` contains 알약탐정 content and share buttons.
- Follow-up fix: shared links now copy the clean URL (no `.html`, hub shares as `/`) — commit **14ff68154d4ed29124662bc1caa84e7bc15559ae**, deployment **dpl_4ETwT9pPCyJLk18zLi3rJybaPwXw** READY/production, live `app.js` contains `cleanSharePath`. Final live check: `/`, `/detective`, `/forecast`, `/matching`, `/project-pill` all 200; live `data.js` contains all project names; series cards render client-side from `data.js` via `renderSeriesList` (static HTML holds the container).
- Follow-up push: app.js + BUILD_REPORT.md only.

## Live data — REAL API pipeline built 2026-12-11 09:00 KST, wired live 2026-12-11 11:16 KST

- **푸시 완료 (2026-12-11 11:16 KST):** `scripts/fetch-live-data.js` 커밋 `1497d3cb`, 나머지 10개 파일 커밋 `051c3c4f` (app.js, styles.css, score.html, detector.html, project-water/soil/tidal/building.html, BUILD_REPORT.md). Vercel 자동 배포 확인: 라이브 `app.js`에 `loadLive` 포함, `/`, `/score`, `/detector`, `/project-water` 전부 200. `data/live/index.json`은 아직 404 (워크플로 미실행 — 아래 참조).
- **⚠️ 남은 블로커 1개 — 워크플로 파일이 아직 저장소에 없음:** `.github/workflows/fetch-live-data.yml`을 API로 만들면 403 `Resource not accessible by integration`이 뜬다. 원인 확인됨: Muse GitHub App 설치 권한에 `workflows`가 없어서 `.github/workflows/` 파일 생성이 거부된다 (일반 파일은 정상 생성됨 — 위 스크립트 커밋이 증거. `push_files`도 워크플로 파일이 포함되자마자 tree 생성 단계에서 403이 났다). **해결:** 브라우저로 github.com에서 직접 파일을 만든다 — Dmin3/datatamjungdan → Add file → Create new file → 경로 `.github/workflows/fetch-live-data.yml` → 로컬 `~/workspace/data-detective-site/.github/workflows/fetch-live-data.yml` 내용을 그대로 붙여넣고 main에 커밋. 이 파일에는 `push` 트리거가 들어 있어서, 파일이 커밋되는 즉시 첫 실제 데이터 수집이 자동 실행된다. GitHub MCP 커넥터에는 workflow-dispatch 도구가 없고, `gh` CLI도 로그인돼 있지 않아서 브라우저 외에는 실행 방법이 없다.
- **첫 실행 후 확인 순서:** Actions 탭에서 "Fetch live public data" 실행 → `data/live/*.json` 커밋 확인 → 라이브 수돗물 점수가 "실제 데이터 · 업데이트 날짜" 라벨로 바뀌는지 확인. API가 에러를 내면 해당 프로젝트는 예시 유지하고 에러 유형을 여기에 기록한다.
- **Architecture:** GitHub Actions monthly batch (`.github/workflows/fetch-live-data.yml`, cron `0 3 1 * *` = 매월 1일 KST 정오, + 수동 실행) → `scripts/fetch-live-data.js` (Node 24, 의존성 없음) → `data/live/*.json` 커밋 → Vercel 자동 배포. 사이트(`app.js` `loadLive()`)는 `data/live/index.json`을 먼저 읽고, status가 `live`인 파일만 실제 점수·측정값으로 표시하고 "실제 데이터 · 업데이트 날짜" 라벨을 붙인다. 파일이 없거나 실패하면 기존 예시 그대로 폴백한다 — 가짜를 진짜로 표시하지 않는다.
- **Key model (verified):** data.go.kr 인증키는 **계정당 1개(Decoding/Encoding 쌍)**로 승인된 모든 API에 공통 사용한다. 시크릿은 `DATA_GO_KR_KEY` 1개만 있으면 된다 (Decoding 키 사용 — 스크립트가 URL 인코딩을 한 번 하므로 Encoding 키를 쓰면 이중 인코딩돼 인증 실패). 키는 어떤 파일·커밋·보고서에도 없다.
- **✅ 시크릿 등록 완료 (2026-12-11 10:53 KST, 브라우저 확인):** GitHub secret `DATA_GO_KR_KEY`가 Dmin3/datatamjungdan에 생성됨 (Decoding 키, ekdrnzld 계정). 키 값은 어디에도 기록하지 않음. Muse GitHub App도 All repositories + code read/write 확인됨.
- **워크플로 트리거:** `workflow_dispatch` + 월간 cron 외에 이 워크플로 파일 자체의 push 시에도 실행되도록 `push` 트리거를 추가했다. GitHub MCP 커넥터에 workflow-dispatch 도구가 없어서, 첫 실행은 이 파일의 푸시로 트리거한다. 워크플로는 `data/live`만 커밋하므로 자기 자신을 재트리거하지 않는다.
- **Endpoints verified from data.go.kr official detail pages (2026-12-11):**
  - 수돗물: `B500001/qltWtrSvc/MonPurification` (viewType=json, year/month/BSI/SIGUN; fields RC·THMS·TU·PH·PB·HR·TC)
  - 조류경보: `1480523/nieragainstalgae/algaePreMeasure` (XML 전용, ptNoList+wmyrList+wmodList 필수)
  - 조석(고·저조): `1192136/tideFcstHghLw/GetTideFcstHghLwApiService` (obsCode, reqDate, type=json)
  - 조위관측: `1192136/dtRecent/GetDTRecentApiService` (obsCode, reqDate, min)
  - 팜맵 토양: `B552895/rest/farmmap/getFarmmapSoilAnalysisService/getCoordinateBasedSoilAnalsInfo` (positionX/Y, year)
  - 토양 V2: `1390802/SoilEnviron/SoilExam/V2/getSoilExam` (PNU_CD 필수, XML 전용, 개발 한도 1,000/일)
  - 도·소매가격: `B552845/perRegion/price` (cond[exmn_ymd::GTE/LTE], cond[sgg_cd::EQ], cond[item_cd::EQ])
  - 구급통계: `1661000/EmergencyStatisticsService/getTrafficAccidentEmgActStats` (sidoHqOgidNm, rcptYm; 개발 한도 1,000/일)
  - 건축물대장: `1613000/BldRgstHubService/getBrTitleInfo` (sigunguCd+bjdongCd 필수, _type=json)
  - 주민등록인구: `1741000/RegistrationPopulationByRegion/getRegistrationPopulationByRegion` (XML, 파라미터는 pageNo/numOfRows만)
  - 상가: `B553077/api/open/sdsc2/storeListInRadius` (cx/cy/radius, type=json)
  - 아파트 실거래: `1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade` (LAWD_CD, DEAL_YMD)
- **Scoring (public formulas in the script):** 수돗물 100점 감점식 (탁도>0.5 −15, THMs>0.1 −15, 대장균군 검출 −40, 잔류염소 0.1~4.0 밖 −10, pH 5.8~8.5 밖 −10, 납>0.01 −20, 경도>300 −5). 토양 건강도 (pH 5.5~6.5 최적, 유기물, 유효인산). 갯벌 조차 구간별 점수 (≤200cm 85, ≤350cm 70, ≤500cm 55, 초과 40).
- **Sample scope (v1, honest limits):** 수돗물은 6개 시·군(화성·용인·의정부·천안·영주·태백) 전월 법정수질. 조석/조류/토양/건물/집값/상가/구급은 문서 샘플 코드 1곳 기준 원본 + 점수 (지점·필지·법정동 코드 목록 확보 후 v2에서 지역 확장). 주민등록인구 API는 **시도 단위 연말 인구**라 탐지기 시·군·구 점수에는 직접 못 쓰고 원본만 저장한다. 학교알리미는 data.go.kr 키가 아니라 schoolinfo.go.kr 별도 키라 이번 배치에 포함하지 않았다 — 나중에 `SCHOOL_INFO_KEY` 시크릿으로 추가해야 한다. 용도별건물정보(#10)는 VWorld 가입 중단으로 여전히 불가.
- **Verification done (2026-12-11):** `node --check` 통과. 키 없이 실행 → 종료 코드 2, 파일 미생성 확인. 점수 함수 단위 테스트 (깨끗한 수질 100점, 오염 샘플 0점, 토양/조차/중위수) 통과. XML 파서 버그 1건 발견·수정 (`<item>` 태그 자체를 필드로 읽음). 로컬 목 data.go.kr 서버로 10개 수집기 전수 실행 → exit 0, `waterLive=true`, 11개 JSON 생성 확인 후 **목 데이터는 전부 삭제** (실제 데이터로 오인되지 않게). DOM 심으로 `loadLive()` 검증 7/7 PASS (카드 점수·게이지·라벨, 히어로 점수, live-box 내용). 로컬 서빙: 전 페이지 200, `data/live/index.json` 404 시 예시 폴백 확인.
- **Files added:** `scripts/fetch-live-data.js`, `.github/workflows/fetch-live-data.yml`, `data/live/.gitkeep`, `app.js` live 로딩, `styles.css` `.live-box`, `score.html`·`project-water/soil/tidal/building.html`·`detector.html`에 `data-live-*` 훅.

## Live-data batch fix — 2026-12-11 11:25 KST (first run analysis + fixes, not yet live)
- First workflow run (#1, Success, 32s, updatedAt 2026-12-11T02:24:25Z) proved: 8 files status live, 2 error, water live-but-empty.
  - soil.json error: 팜맵 토양검정이 `type=json`을 줘도 XML을 돌려주고, 데이터 없는 좌표/연도에는 resultCode 3(NODATA)이 왔다. 스크립트는 JSON 파싱을 시도해 실패했다.
  - apt.json error: 아파트 실거래가 API는 XML 전용인데 스크립트가 JSON 파싱을 시도했다. 응답은 resultCode 000 OK였다.
  - water.json live but averageScore null, 6개 지역 전부 2026-11 no-data: 전월(11월) 법정수질이 아직 공표되지 않은 공표 지연이 원인으로 보인다(파라미터 BSI/SIGUN은 문서 샘플과 일치).
- Fixes (scripts/fetch-live-data.js only; workflow file untouched):
  1. `fetchJson`에 XML 폴백 추가 + resultCode 정규화(`00`/`0`/`000` 모두 정상으로 인정, `03`은 여전히 에러).
  2. 수돗물: 문서 샘플 지역(의정부시)으로 최근 8개월을 거슬러 데이터가 있는 가장 최근 월을 먼저 찾고, 그 월로 6개 지역을 조회한다. 없는 지역은 no-data로 남긴다.
  3. 토양: 팜맵을 XML로 조회하고, 연도 미지정 → 2025 → 2024 → … 순으로, 좌표 2곳까지 시도해 데이터가 있는 해를 찾는다. 토양 V2 실패 시 팜맵만으로 점수를 낸다(보조로 격하).
  4. 아파트: XML로 직접 받아 파싱하고, 거래금액은 `dealAmount`/`거래금액` 둘 다 받는다.
- Mock 검증 (로컬 목 data.go.kr 서버, 임시 복사본에서만 실행, 목 데이터는 삭제됨): 10개 수집기 전부 OK, exit 0. 수돗물은 11월 빈 응답 → 9월 데이터로 averageScore 100(목 데이터가 깨끗한 값이라 100점, 실제 값 아님), 태백시는 no-data 유지. 토양은 2024년 데이터로 score 100, V2 없음에도 팜맵만으로 성공. 아파트는 XML 2건으로 중위값 105,000만원. 목 테스트 중 `resultCode 000` 거부 버그 1건을 추가로 발견·수정했다.
- 아직 라이브 미반영: 수정 스크립트를 GitHub main에 푸시해야 한다. 워크플로는 스크립트 변경에 자동 실행되지 않는다(스케줄 월 1회, workflow_dispatch, 또는 워크플로 파일 push 시만 실행). 다음 실행은 GitHub Actions에서 수동 실행(workflow_dispatch)해야 하며, 그 실행이 성공하고 `data/live/*.json`이 고쳐진 뒤에야 수정이 라이브로 확인된다. 그전까지는 "수정 완료"가 아니라 "수정본 푸시 완료, 다음 실행 대기" 상태다.
- 여전히 샘플 수준인 것: live 파일 중 지역 점수가 있는 것은 수돗물(6개 지역)·토양(샘플 필지 1곳)뿐이고, 나머지는 문서 샘플 지점/필지 1곳 원본이다. 지역 확장은 v2.

## Detector — real API connection (2026-12-11 12:00 KST, code pushed, live run pending)

- **New collector:** `scripts/fetch-live-data.js` `collectDetector()` → `data/live/detector.json` — 12개 지역(화성·용인·김포·천안·청주·군산·영주·태백·고흥·신안·울릉·세종)마다 인구·학교·상가·집값 4개 신호로 점수를 계산한다. 가중합 인구 35% + 학교 25% + 상가 20% + 집값 20%, 없는 신호는 가중치를 제외하고 재정규화한다. 단계: 75+ 양호, 55+ 보통, 40+ 주의, 30+ 위험, 그 외 고위험.
- **Per-signal sources (all real, labelled in the file):**
  - 인구 — 행정안전부 통계연보 지역별 주민등록인구. **이 API는 시도 단위 연말 인구만 준다(공식 문서 + 2026-09 실호출 기록 확인). 시·군·구 월별 인구는 승인된 API에 없다.** 그래서 인구 신호는 시도별 전년 대비 증감률(대용, `real-sido`로 표기)이다. 예: 경기도 +2.21% → 100점, 전북 −2.2% → 15점. XML 파서도 일반화했다(태그명·속성 달라도 반복 레코드 파싱) — 이전 live `population.json`의 rows가 비어 있던 원인이다.
  - 집값 — 아파트 실거래가, 구별 LAWD_CD 조회 후 합산(중위값 + 전월 거래건수). LAWD 코드 공식 코드표 확인: 용인 41461/41463/41465, 천안 44131/44133, 청주 43111~43114, 화성 41590, 김포 41570, 의정부 41150(미사용), 군산 45130, 영주 47210, 태백 42180, 고흥 46810, 신안 46860, 울릉 47940, 세종 36110. 집값 점수는 거래건수 로그 스케일(200건=100점)이다.
  - 상가 — 상가(상권)정보 `storeListInRadius`, 시청 기준 반경 3km 내 상가 수(totalCount). 좌표는 공개 시청 위치 기준 근사값(스크립트에 기록)이며 밀도 대용 신호다. v2에서 공식 주소 지오코딩으로 정밀화 예정. 상가 점수는 로그 스케일(10,000곳=100점).
  - 학교 — 학교알리미 공시정보 `openApi.do?apiType=0(학교기본정보)&sidoCode&sggCode`(시도 41 경기/44 충남/43 충북/45 전북/47 경북/42 강원/46 전남/36 세종, sggCode=LAWD 코드). **아직 미연결:** `SCHOOL_INFO_KEY` 시크릿이 GitHub에 없고, 워크플로 파일에도 해당 env가 없다. 키가 없으면 학교 신호는 `pending`으로 두고 나머지 3개 신호만으로 점수를 낸다(가중치 재정규화). 브라우저로 처리해야 할 일(부모 에이전트): ① schoolinfo.go.kr 내 정보에서 인증키 확인 → GitHub Dmin3/datatamjungdan Secrets에 `SCHOOL_INFO_KEY`로 저장(키 값은 어디에도 적지 말 것) ② `.github/workflows/fetch-live-data.yml`에 `SCHOOL_INFO_KEY: ${{ secrets.SCHOOL_INFO_KEY }}` env 한 줄 추가(워크플로 파일은 API로 만들 수 없어 브라우저로만 수정 가능) ③ Actions → Run workflow로 수동 실행.
- **Site wiring:** `app.js`에 `applyDetectorLive()` 추가 — `detector.json`이 있으면 지역 표를 실제 점수로 교체하고, 히어로 전국 평균을 실제 평균으로 바꾸고, 검색 안내 문구를 실제 데이터 문구로 바꾼다. 없으면 기존 예시 12개 지역 그대로. `detector.html`의 신호별 live-box 3개를 `detector.json` 종합 박스 1개로 교체하고, 점수 기준·출처 문구를 실제/예시 구분 문구로 바꿨다. `score.html` 탐지기 카드도 `detector.json` 평균 점수를 받는다.
- **Verification (mock, 2026-12-11):** 로컬 목 data.go.kr + schoolinfo 서버로 전수 실행 → exit 0, 11개 파일 전부 live, `detector.json` 12개 지역 전부 점수·단계 산출(모의 평균 66점). 단위 테스트: 인구 증감률 점수(+2.2%→100, 0%→75, −1%→45), 로그 스케일, 단계, 시도 추이, 일반 XML 파서 전부 통과. 목 데이터는 전부 삭제했고 키 값은 어떤 파일에도 없다.
- **Not yet live:** 수정 스크립트를 main에 푸시한 뒤 GitHub Actions → "Fetch live public data" → Run workflow 수동 실행이 필요하다(워크플로는 스크립트 변경에 자동 실행되지 않는다). 실행 성공 후 `data/live/detector.json`이 실제 값으로 바뀌고 나서야 라이브 확인이 된다. 학교 신호는 위 브라우저 작업이 끝난 뒤의 실행부터 실제 데이터가 된다.

## Detector live fix — 학교·인구 신호 파싱 수정 (2026-12-11 12:41 KST, 수정본 푸시 완료, 다음 워크플로 실행 대기)

- **운영 증거 (2026-12-11 12:41 KST, `data/live/detector.json` updatedAt 2026-12-11T03:39:18Z, averageScore 68, schoolKeyPresent true):** 상가·집값은 동작(화성시 상가 766곳/72점, 아파트 거래 0건/0점)했지만 학교·인구는 전 지역 null이었다.
- **학교 버그 — 성공을 에러로 던졌다:** 학교알리미 `resultCode`는 data.go.kr식 `"00"`이 아니라 문자열 `"success"`/`"fail"`이다. 이전 코드는 `"00"`/`"0"`만 성공으로 인정해 성공 응답까지 `학교알리미: resultCode success` 에러로 던졌고, 학교급별 폴백도 같은 검사를 써서 전 지역이 error였다. 수정: `"success"`(대소문자 무시)·`"00"`·`"0"`·`"000"`을 성공으로 인정하고, `"fail"`이면 `resultMsg`를 포함한 에러를 남긴다. 운영에서 `fail`이었던 군산·태백은 학교급 미지정 조회 실패 후 초·중·고·특수·그외(02/03/04/05/06)별 합산으로 복구되도록 했고, 한 학교급 실패가 전체를 죽이지 않으며, 구가 여러 개인 지역은 구별로 따로 조회해 성공한 구만 합산한다.
- **인구 버그 — 두 겹:** ① 실제 응답은 표준 `<body>/<items>`가 아니라 `<response><head><RESULT><resultCode>..</resultCode></RESULT><totalCount/></head><row><seq/><regi>경기도</regi><wrttimeid>2024</wrttimeid><population_tot>..</population_tot>...</row>` 형태인데, `popRowFields`는 한글/영문 필드명만 찾아 `regi`·`wrttimeid`를 못 읽어 연도가 null이 되고 모든 시도 추이가 비었다. 실제 필드명(`regi`, `wrttimeid`, `population_tot`)을 우선 매칭하도록 수정했다. ② 인구 API가 게이트웨이 오류 봉투 `<OpenAPI_ServiceResponse><cmmMsgHeader><errMsg>HTTP_ERROR</errMsg><returnAuthMsg>HTTP 에러</returnAuthMsg><returnReasonCode>04</returnReasonCode></cmmMsgHeader></OpenAPI_ServiceResponse>`를 돌려줬는데(04 = 허용되지 않은 HTTP 요청이거나 기관 API 응답 처리 실패), `fetchXml`이 봉투를 검사하지 않아 파서가 봉투를 데이터 행 1개(`{cmmMsgHeader: ...}`)로 오인해 `population.json`이 status live로 기록됐다. 수정: `xmlGatewayError()`로 봉투를 검사해 `주민등록인구: HTTP_ERROR (returnReasonCode 04): HTTP 에러` 형태로 던지고, `parseXmlItems`도 봉투를 받으면 빈 배열을 돌려준다. `collectPopulation`은 `numOfRows` 1000 단발에서 100건씩 페이지네이션 + 실패 페이지 1회 재시도로 바꿨다(큰 페이지가 기관 API 04를 유발할 수 있어). 그래도 실패하면 `population.json`은 status error로 기록되고, `detector.json` 인구 신호는 조용한 `missing`이 아니라 `level:"error"` + 에러 문구로 표기된다.
- **Mock 검증 (실제 응답 형태 그대로 재현, /tmp 목 서버, 목 데이터 삭제됨):** ① 인구: `head`+`row` XML 16행(8개 시도×2개 연도) → 경기도 +2.22%, 충청남도 −0.95% 추이 계산 확인. ② 학교: `"success"` JSON은 개수 집계, 군산 패턴(`fail` 후 학교급별 10+5+3+1+0=19) 합산 확인. ③ `collectDetector` 전수: 12개 지역 전부 인구 추이·학교 수·점수 산출(모의 평균 51점 — 모의값이라 실제 점수 아님), 화성 아파트 거래 0건 유지. ④ 게이트웨이 오류 모드: 인구 04 봉투 → `collectPopulation`이 04를 명시하며 throw, `detector.json` 인구 신호 `level:"error"`, 학교·상가·집값은 그대로 live.
- **아직 라이브 아님:** 수정본을 main에 푸시한 뒤 GitHub Actions → "Fetch live public data" → Run workflow 수동 실행이 필요하다. 실행 성공 후 `data/live/detector.json`의 학교 `count`·인구 `trendPct`가 실제 값으로 바뀌는지 확인해야 한다. 인구 API가 운영에서 04를 계속 내면 인구 신호는 `error`로 남고 나머지 3개 신호만으로 점수가 나온다(기관 측 문제라 코드로 우회할 수 없다).

## Detector fix #2 — 학교 코드표·인구 04 근본 원인 규명 (2026-12-11 13:00 KST, 수정본 푸시 완료, 다음 워크플로 실행 대기)

- **운영 증거 (2026-12-11 12:52 KST, `detector.json` updatedAt 2026-12-11T03:49:40Z, 평균 72점):** 학교 10/12 live, 군산·태백만 error(`resultCode fail — 해당 시도 및 시군구에 데이터가 존재하지 않습니다.`), 인구 전 지역 error(`HTTP_ERROR returnReasonCode 04`).
- **학교 근본 원인 — 학교알리미 코드는 법정동 코드와 다르다.** 공식 코드표(`schoolinfo.go.kr` 시도시군구코드.xlsx, 2026-12-11 직접 다운로드·전수 확인)에서 확인:
  - 강원특별자치도 sido **51**(구 42 폐기), 태백시 **51190**(구 42180 폐기) — 2023년 특별자치도 전환 이후 구 코드는 API에서 존재하지 않는다. 그래서 태백만 fail이었다.
  - 전북특별자치도 sido **52**(구 45 폐기), 군산시 **52130**(구 45130 폐기) — 2024년 전환 이후 구 코드 폐기. 그래서 군산만 fail이었다.
  - 전남은 코드표에 '전남광주통합특별시' sido **12**로 표기됨(고흥 12740, 신안 12870). 단 통합특별시는 아직 법 시행 전이라 구 코드(46/46810·46860)가 현재 API에서 동작하므로 신 코드 우선·구 코드 폴백으로 둔다.
  - 화성시는 4개 구(41591 만세구/41593 효행구/41595 병점구/41597 동탄구)로 쪼개졌다고 표기돼 있으나 구 코드 41590이 현재 API에서 동작하므로(화성 학교 195 live 확인됨) 신 4개 구 합산 우선·구 코드 폴백으로 둔다.
  - 나머지 10개 지역의 학교알리미 코드는 법정동 코드와 동일함을 코드표에서 전수 확인했다(용인 41461/41463/41465, 천안 44131/44133, 청주 43111~43114, 김포 41570, 영주 47210, 울릉 47940, 세종 36110).
- **학교 수정:** `DETECTOR_REGIONS`에 `schoolSets` 추가 — 시도할 (sidoCode, sggCode) 묶음의 우선순위 목록. `fetchSchoolRegion()`이 묶음을 순서대로 시도해 합계가 0보다 큰 첫 묶음을 쓰고, 사용한 코드를 `codesUsed`로 detector.json에 표기한다. 한 구의 실패가 지역 전체를 죽이지 않는다.
- **인구 04 근본 원인 — 요청 형태 문제가 아니라 제공처 측 오류다.** 공식 스웨거(`data.go.kr/data/15107303/openapi.do`, 2026-12-11 확인)에서 이 오퍼레이션의 파라미터는 ServiceKey·pageNo·numOfRows 딱 3개뿐이고, 우리 요청은 그 3개만 보낸다. 스웨거 응답코드 정의에 4 = "HTTP 에러"로 명시돼 있어, 04는 게이트웨이가 상류 기관 API(data.mois.go.kr) 호출에 실패했을 때 내는 오류다. 코드로 우회할 수 없는 제공처 측 문제다.
- **인구 수정 (할 수 있는 범위 내에서 최대한):** ① 페이지 크기를 스웨거 기본값인 numOfRows=10으로 줄였다(큰 페이지가 상류 API를 실패시킬 수 있다는 가설 — 이전 100건 페이지도 04였다). ② 페이지마다 최대 3회까지 지수 백오프(1s·2s·3s)로 재시도한다. ③ 그래도 실패하면 이전 실행의 detector.json에 남아 있는 시도 추이를 level:**"stale"**로 재사용하고 `staleAsOf`(출처 실행 시점)를 함께 표기한다 — 추이를 지어내지 않는다.
  - **중요한 한계:** 지금까지 인구 API가 단 한 번도 성공한 적이 없다. GitHub 히스토리 전수 확인 결과 `data/live/population.json`의 rows는 모든 실행에서 0건이었다(초기에는 게이트웨이 봉투를 행으로 오인해 live로 잘못 기록되기도 했다). 그래서 **현재 저장소에는 재사용할 stale 추이가 없다.** 다음 실행에서 인구 API가 한 번이라도 성공하면 그다음 실패부터 stale이 동작한다. 그전까지 인구 신호는 error로 남고 점수는 학교·상가·집값 3개 신호로 계산된다.
  - **대안 API 검토:** 승인된 13개 API 중 시·군·구(또는 시도) 인구를 주는 것은 이 API뿐이다. `행정안전부_지역별(법정동) 성별 연령별 주민등록 인구수`(파일데이터 자동변환 OpenAPI, 월간, 시군구 단위)는 시군구 월별 인구를 줄 수 있는 후보이나 **미승인 상태라 새로 활용신청이 필요하다 — 사용자가 결정할 일**이다. 이번 수정에서는 신청하지 않았다.
- **Mock 검증 (실제 응답 형태 그대로 재현, /tmp 목 서버, 목 데이터 삭제됨):** ① 인구 04 한 번 후 성공 → 재시도로 경기도 +2.19% 추이 계산, level real-sido. ② 학교: 군산 52/52130=19 live, 태백 51/51190=12 live, 화성 신 4개 구 합산 195(구 코드 41590 미호출 확인), 고흥 12/12740 fail → 46/46810 폴백 29, 용인 201 유지. ③ 인구 전면 장애 + 이전 detector.json 있음 → level stale, staleAsOf 기록, 추이 동일. ④ 인구 장애 + 이전 파일 없음 → level error, trendPct null(지어내지 않음), 나머지 3개 신호로 점수 계산. 전부 통과.
- **아직 라이브 아님:** 수정본을 main에 푸시한 뒤 GitHub Actions → "Fetch live public data" → Run workflow 수동 실행이 필요하다. 실행 성공 후 확인할 것: `detector.json`에서 군산·태백 학교 count가 실제 값인지, 화성 학교 수가 195 근처인지(신 구 코드 합산), 인구 trendPct가 들어왔는지(04가 재시도로 뚫렸는지) 또는 stale/error인지.

## Timeout fix — run #7 행(hang) 대응 (2026-12-11 14:05 KST, 수정본 푸시 완료, 재실행 대기)

- **운영 증거:** 워크플로 run #7(2026-12-11 13:37 KST, 커밋 b1b2501)이 25분 넘게 In progress로 멈췄다. 이전 실행은 32초~2분 13초에 끝났다. 로그는 water/algae/tidal/soil/price/fire/building/commercial/apt OK, population FAIL(HTTP_ERROR 04)까지 나온 뒤 "OK apt.json (detector)" 이후 20분 넘게 진척이 없었다. `data/live/detector.json`은 갱신되지 않았다(updatedAt 2026-12-11T03:49:40Z 그대로). 스크립트에 fetch 타임아웃이 없고 워크플로에도 시간 제한이 없어, 응답 없는 호출에 영원히 걸려 있었다. run #7은 별도로 취소 중이다.
- **수정 (`scripts/fetch-live-data.js`):**
  - 모든 HTTP 요청에 20초 타임아웃(`AbortController` 경유 `fetchWithTimeout()`, 상수 `FETCH_TIMEOUT_MS`)을 걸었다. 적용 범위: data.go.kr 전 호출(`fetchText` 경유)과 학교알리미 직접 호출(`fetchSchoolCount`의 `callOnce`) 전부. 타임아웃은 해당 수집기 하나만 `요청 시간 초과 (20초)` error로 만들고, 다른 수집기는 계속 돈다.
  - 재시도 상한: 인구 페이지 재시도를 3회(지수 백오프 1s·2s·3s)에서 최대 1회(백오프 1초 고정)로 줄였다. 타임아웃 에러는 재시도하지 않는다 — 응답 없는 서버에 같은 호출을 반복하는 것이 행의 원인 중 하나였다.
  - 학교 폴백 단축: 학교알리미 전체 조회가 타임아웃이면 학교급별(02~06) 폴백을 하지 않고 바로 던진다. 학교급별 조회 중 타임아웃이 나면 남은 학교급 호출을 중단한다. 지역별 학교 조회에는 90초 상한(`fetchSchoolRegion`)을 걸었다.
  - 탐색 상한: 수돗물 공표월 탐색 90초, 토양 좌표·연도 탐색 120초, 인구 전체 수집 180초, 인구 페이지 상한 50페이지.
  - 수집기당 5분 상한: `main()`에서 각 수집기를 `Promise.race`로 5분 안에 끝내도록 했다. 5분을 넘기면 해당 파일만 error로 기록하고 다음 수집기로 넘어간다.
- **Mock 검증 (2026-12-11 14:05 KST, /tmp 목 서버, 실제 키 미사용, 목 데이터 없음):** ① 응답 없는 엔드포인트 → 20.0초에 타임아웃 에러. ② 25초 뒤 응답하는 느린 엔드포인트 → 20.0초에 타임아웃 에러. ③ 정상 엔드포인트 → 즉시 성공. ④ 응답 없는 data.go.kr 목에 `collectPopulation` → 20.0초에 `주민등록인구: 요청 시간 초과 (20초)` 에러로 종료(무한 행 없음). ⑤ 응답 없는 schoolinfo 목에 `fetchSchoolCount` → 20.3초에 타임아웃 에러로 종료(학교급 폴백을 타지 않음 — 폴백을 탔으면 120초 이상 걸렸을 것이다). `node --check` 통과.
- **아직 라이브 아님:** 수정본을 main에 푸시한 뒤 GitHub Actions → "Fetch live public data" → Run workflow 수동 실행이 필요하다. 실행 성공 후 `data/live/detector.json`의 updatedAt이 갱신되고 군산·태백 학교 count가 들어왔는지 확인해야 한다. 인구 API 04는 제공처 측 문제라 타임아웃 수정과 별개로 계속 error일 수 있다.

## Detector — 시군구 월별 인구 실측 전환 (2026-12-11 16:54 KST 승인, 코드 푸시 완료, 다음 워크플로 실행 대기)

- **신규 승인 API (2026-12-11 16:54 KST 확인):** 행정안전부_법정동별(행정동 통반단위) 성/연령별 주민등록 인구수 — 개발계정, 자동승인, 만료 2028-12-11. 승인 총 13건(기존 12건 + 1건). 같은 data.go.kr 계정 키(`DATA_GO_KR_KEY`, Decoding)를 쓴다. 키 값은 어디에도 없다.
- **엔드포인트 (공식 카탈로그 JSON에서 확인):** `https://apis.data.go.kr/1741000/stdgSexdAgePpltn` (data.go.kr/catalog/15108074/openapi.json의 `contentUrl`). 파라미터: `type=json`, `srchFrYm`/`srchToYm`(조회시작/종료년월 YYYYMM, 최대 3개월 범위 — 단월로 조회하므로 범위 제한에 안 걸림), `lv`(조회결과구분), `regSeCd=1`(등록구분 전체).
- **⚠️ lv 값 주의:** 공식 문서에 "광역시도 단…"까지만 노출돼 시군구 단위가 2라는 것을 단정할 수 없다. 그래서 lv=2를 1순위로 시도하되 응답 행 형태를 검증한다(12개 지역 중 10개 이상 매칭 + 합계 500~2,000,000 범위). 검증 실패 시 lv=3을 한 번 시도하고, 그래도 안 되면 구 연보 시도 추이로 폴백한다. 잘못된 lv가 조용히 잘못된 숫자를 만드는 일은 없도록 검증 실패는 에러로 던진다.
- **구현 (`scripts/fetch-live-data.js`, `collectMonthlyPopulation` 신규):**
  - 최신 월을 전월부터 최대 4개월 거슬러 찾는다(공표 지연 대비). 각 후보 월마다 같은 월의 1년 전도 조회해 전년 동월 대비 증감률을 구한다. 호출량: 후보 월당 최신+1년 전 2회(+페이지네이션, lv=2면 시군구 약 229행이라 1페이지).
  - 응답 필드명은 영문/한글 어느 쪽이어도 잡히도록 정규식 매칭(총인구수 `totPpltnCo`/`총인구수`, 행정기관코드 `admmCd`, 시도명 `ctprvnNm`/`시도명`, 시군구명 `signguNm`/`시군구명`, 법정동명 `stdgNm`/`법정동명`, 통/반, 통계년월).
  - 지역 매칭은 행정기관코드 앞 5자리(시군구 코드)로 한다. 구가 있는 시(용인 41461/41463/41465, 천안 44131/44133, 청주 43111~43114)는 구 합산이 시 합계가 된다. 코드가 없는 행은 시군구명으로 폴백 매칭한다.
  - 집계 로직: 법정동/통반 단위 행이면 합산하고, 집계 행(법정동·통·반이 모두 빈 행)과 상세 행이 섞여 있으면 집계 행만 쓴다(두 배 방지).
  - 점수는 기존 공식 그대로(0%→75, +0.5%→90, −1%→45, −2%→15, 선형 보간). `detector.json` 인구 신호는 `level:"real"`, `month`/`prevMonth`(YYYYMM), `source`가 새 API로 바뀐다. `period`에도 `populationMonth`/`populationPrevMonth`/`populationLv`가 들어간다.
  - 폴백 순서: 월별 실측 → 구 연보 시도 추이(`level:"real-sido"`) → 이전 실행 추이 stale(지역 이름 기준, `level:"real"`/`"real-sido"`인 항목만) → error. 월별 API가 성공하면 연보 API는 호출하지 않는다(연보 API는 제공처 04 오류가 계속되고 있어 불필요한 호출을 줄인다).
  - 타임아웃/상한 준수: 개별 요청 20초, 월별 수집 전체 180초, 수집기당 5분 상한(기존 메커니즘 그대로).
- **Mock 검증 (2026-12-11, /tmp 목 서버, 실제 키 미사용, 목 데이터 삭제됨):**
  - A) `collectDetector` 전수: 최신 월 202611 + 1년 전 202511, 영문 키 JSON — 12개 지역 전부 실측 인구·증감률·점수 산출(모의 평균 53점 — 모의값이라 실제 점수 아님). 화성 950,000명 +0.32%→85점, 용인 3개 구 합산 1,080,000명 −0.83%→50점, 군산 −2.99%→15점, 세종 +2.63%→100점. 월별 성공 시 연보 API 호출 0회 확인.
  - B) 한글 키 행 단위 테스트: 필드 파싱, 법정동 상세 행 합산(고흥 30,000+30,000=60,000), 집계 행+상세 행 혼합 시 집계 행만 사용(신안 38,000, 두 배 아님), 용인 3개 구 합산 1,080,000 확인.
  - C) 월별 API 04 봉투 → 연보 시도 추이 폴백(`level:"real-sido"`, 경기 +0.74%) 확인.
  - D) 최신 월 빈 응답 → 202610으로 한 달 거슬러 올라가 조회 확인.
  - `node --check` 통과. 테스트 중 하네스 실수로 env 설정 순서가 틀려 실제 data.go.kr에 TESTKEY로 요청이 나간 적이 있으나(400 응답), 실제 키는 사용되지 않았고 이후 하네스를 수정해 목 서버로만 검증했다.
- **아직 라이브 아님:** 수정본을 main에 푸시한 뒤 GitHub Actions → "Fetch live public data" → Run workflow 수동 실행이 필요하다(워크플로는 스크립트 변경에 자동 실행되지 않는다). 실행 성공 후 확인할 것: `data/live/detector.json`의 `period.populationMonth`가 202611(또는 그에 준하는 최신 월)인지, 인구 신호 `level`이 `"real"`인지, `trendPct`가 지역별 실측 증감률인지. lv=2가 실제로 시군구 단위가 아니면 첫 실행에서 월별 수집이 실패하고 연보 폴백으로 남을 수 있다 — 그 경우 로그의 lv 관련 에러 문구를 보고 lv 값을 조정해야 한다.

## Detector — 시군구 월별 인구 HTTP 400 수정 (run #9, 2026-12-11 17:06 KST)

- **운영 증거:** 워크플로 run #9(2026-12-11 17:06 KST, detector.json updatedAt 2026-12-11T08:07:05.297Z, 평균 75점)에서 12개 지역 인구 신호가 전부 level "error", 에러 `시군구 월별 인구 202608(lv=3): HTTP 400 | 연보 폴백 실패: 주민등록인구: HTTP_ERROR (returnReasonCode 04)`. period.populationMonth/PrevMonth/Lv 전부 null. 학교·상가·집값 신호는 live였다.
- **근본 원인 3가지 — 공식 상세 스펙에서 확인** (https://www.data.go.kr/tcs/dss/selectApiDataDetailView.do?publicDataPk=15108074, swaggerOprtinVOs; 이전 코드는 상세 페이지 요약 + wikidocs 정리만 보고 추측했다):
  1. `stdgCd`(법정동코드)가 **필수**인데 이전 코드는 아예 보내지 않았다 → 매 호출 HTTP 400. 월 탐색이 202611→202608까지 거슬러 간 것은 공표 지연이 아니라 모든 월이 400이었기 때문이다.
  2. `numOfRows` 범위가 **1~100**인데 이전 코드는 1000을 보냈다 → 이것만으로도 HTTP 400 사유였다.
  3. 응답 필드명이 스펙과 달랐다: 실제 키는 `totNmprCnt`(총인구수), `statsYm`, `ctpvNm`, `sggNm`, `stdgNm`, `admmCd`인데 이전 코드는 `totPpltnCo`/`총인구수`, `ctprvnNm`, `signguNm`를 찾아 400이 고쳐져도 총인구수를 못 읽었을 것이다.
- **공식 스펙으로 확정된 파라미터:** 엔드포인트 `https://apis.data.go.kr/1741000/stdgSexdAgePpltn`(카탈로그 openapi.json `contentUrl` 재확인). `serviceKey` 필수, `stdgCd` 필수(예시값 1111014000, 10자리 법정동 코드), `srchFrYm`/`srchToYm` 필수(srchFrYm 2022.10부터, srchToYm은 3개월 기간 내 — 단월 조회는 범위 제한에 안 걸림), `lv`: 1 광역시도 / **2 시군구** / 3 읍면동 / 4 읍면동 통반(기본값 4) / 5 단일 시도 / **6 단일 시군구** / 7 단일 리동 → lv=2가 시군구 단위라는 이전 추측이 맞았고 lv=3은 읍면동이었다. `regSeCd`: 1 전체(기본값), `type`: XML/JSON(기본값 XML — 스펙 표기 그대로 대문자 `JSON`을 보낸다), `numOfRows`: 1~100(기본값 10), `pageNo`: 기본값 1.
- **수정 (`scripts/fetch-live-data.js`):**
  - `stdgCd`를 필수로 보내고 `numOfRows`를 100으로, `type`을 `JSON`으로 바꿨다.
  - 응답 필드 매핑을 스펙 키 우선(`totNmprCnt`, `statsYm`, `ctpvNm`, `sggNm`, `stdgNm`, `admmCd`)으로 고쳤다(구 키는 폴백으로만 둔다).
  - stdgCd 값이 스펙에 '법정동코드'라고만 하고 lv=6일 때 시군구 코드(+00000)를 받는지 실제 법정동 코드를 요구하는지 명시돼 있지 않아, 5가지 조회 패턴을 순서대로 프로브하고 화성시 기준으로 검증(코드/이름 매칭 + 합계 500~2,000,000)한 첫 패턴을 그 월의 패턴으로 채택한다: `lv6-gu`(lv=6, stdgCd=구코드+00000, 구별 조회) → `lv2-gu`(lv=2, 같은 stdgCd) → `lv2-nationwide`(lv=2, stdgCd 없이 전국 1회 조회 후 전 지역 재사용) → `lv2-sido`(lv=2, stdgCd=시도2자리+00000000) → `lv3-gu`(lv=3, 읍면동 행 합산). 채택된 패턴이 특정 지역에서 실패하면 나머지 패턴을 그 지역에 한해 시도한다. 채택 패턴은 `period.populationPattern`에 기록한다.
  - 월 탐색은 전월(202611)부터 최대 4개월 거슬러 찾는 기존 로직 유지. 파일데이터 `지역별(법정동) 성별 연령별 주민등록 인구수_20261130`이 존재해 202611이 최신 월일 가능성이 크다.
- **Mock 검증 (2026-12-11, /tmp 목 서버, 실제 키 미사용, 목 데이터 삭제됨):** 스펙을 그대로 흉내 낸 목(필수 stdgCd 누락·numOfRows>100이면 HTTP 400, 스펙 필드명으로 응답). ① 구 파라미터(stdgCd 없음, numOfRows=1000) → HTTP 400 재현(run #9과 동일). ② 정상 경로: 패턴 `lv6-gu` 채택, 월 202611, 12개 지역 전부 실측(화성 980,000명 +1.03%, 용인 3개 구 합산 1,080,000명). ③ lv=6이 패딩된 stdgCd를 거부하는 엄격한 목 → `lv2-gu`로 폴백 채택, 12개 지역 전부 실측. `node --check` 통과.
- **아직 라이브 아님:** 수정본을 main에 푸시한 뒤 GitHub Actions → "Fetch live public data" → Run workflow 수동 실행이 필요하다. 실행 성공 후 확인할 것: `data/live/detector.json`의 `period.populationMonth`가 202611인지, 인구 신호 `level`이 `"real"`인지, `period.populationPattern`이 어떤 패턴인지(어떤 패턴이 실제 API에서 통했는지 — 다음 수정 때 중요하다). 모든 패턴이 실패하면 로그의 패턴별 에러 문구를 보고 stdgCd 값을 조정해야 한다(예: 실제 법정동 코드 필요 여부).

## Detector — 시군구 월별 인구 HTTP 400 진짜 원인 규명 (run #10, 2026-12-11 17:19 KST)

- **운영 증거:** 워크플로 run #10(2026-12-11 17:19 KST, 5m45s, Success, detector.json updatedAt 2026-12-11T08:19:54.172Z)에서 12개 지역 인구 신호가 전부 level "error". 에러: `시군구 월별 인구(202608): 모든 조회 패턴 실패 — lv6-gu: … HTTP 400 | lv2-gu: … HTTP 400 | lv2-nationwide: … HTTP 400 | lv2-sido: … HTTP 400 | lv3-gu: … HTTP 400 | 연보 폴백 실패: 주민등록인구: HTTP_ERROR (returnReasonCode 04)`. period.populationMonth/PrevMonth/Lv/Pattern 전부 null. e74256c 수정(run #9 원인 3가지) 이후에도 5개 패턴 전부가 400이었다.
- **정정 — run #9 원인 분석은 틀렸다.** e74256c가 지목한 stdgCd 누락·numOfRows 1000·필드명 불일치는 스펙상 맞는 지적이었으나, run #10의 400 원인이 아니었다. 요청이 제공처에 닿지도 않았기 때문이다.
- **진짜 근본 원인 — 게이트웨이 경로에 오퍼레이션명이 빠졌다.** 공식 상세 페이지 원본 HTML에서 `swaggerOprtinVOs` 전문을 직접 추출해 확인한 결과, 오퍼레이션은 `oprtinUrl: https://rdoa.jumin.go.kr/stdgSexdAgePpltn/selectStdgSexdAgePpltn`, `gwSvcNm: selectStdgSexdAgePpltn`이다. 카탈로그 openapi.json의 `contentUrl`(`https://apis.data.go.kr/1741000/stdgSexdAgePpltn`)에는 오퍼레이션명이 없고, 이전 코드는 이 경로를 그대로 썼다. 더미 키(TESTKEY, 실제 키 아님)로 게이트웨이를 직접 프로브한 결과:
  - bare 경로 `/1741000/stdgSexdAgePpltn` → **HTTP 400 + `NO_OPENAPI_SERVICE_ERROR` (returnReasonCode 12, "해당 오픈API 서비스가 없거나 폐기됨")**. type 대소문자·lv·stdgCd 유무를 바꿔도 전부 동일 — 파라미터와 무관하게 서비스 자체를 찾지 못한다.
  - 오퍼레이션 경로 `/1741000/stdgSexdAgePpltn/selectStdgSexdAgePpltn` → **HTTP 403 + `SERVICE_KEY_IS_NOT_REGISTERED_ERROR` (returnReasonCode 30, "등록되지 않은 서비스키")**. 게이트웨이가 서비스를 찾고 키 검증 단계까지 간 것이다. 대조군(수돗물 API + 더미 키, StanReginCd + 더미 키)도 403/30으로, 400/12는 이 서비스 경로에만 난다.
  - 즉 run #9/#10의 400은 파라미터 검증 실패가 아니라 **서비스 경로 미존재**였다.
- **월 탐색이 202608에 멈춘 이유:** 공표 지연이 아니다. 탐색은 전월(202611)부터 4개월을 거슬러 시도하는데 모든 월이 경로 400이었고, 에러 문구에는 마지막으로 시도한 월(202608)이 남았을 뿐이다. 파일데이터 버전 `_20261130`이 있어 최신 월은 202611일 가능성이 크다.
- **공식 스펙 전문 (원본 HTML에서 추출, 추측 없음):** 요청 파라미터 — `serviceKey` 필수, `stdgCd` 필수(예시 1111014000, 10자리 실제 법정동 코드), `srchFrYm` 필수(예시 "202210", YYYYMM), `srchToYm` 필수(3개월 기간 내), `lv` 옵션(1 광역시도 / 2 시군구 / 3 읍면동 / 4 읍면동 통반(기본값) / 5 단일 시도 / 6 단일 시군구 / 7 단일 리동), `regSeCd` 옵션(1 전체 기본값), `type` 옵션(XML/JSON, 기본값 XML), `numOfRows` 옵션(1~100, 기본값 10), `pageNo` 옵션(기본값 1). 응답 필드 — `statsYm`, `stdgCd`, `ctpvNm`, `sggNm`, `stdgNm`, `liNm`, `admmCd`, `dongNm`, `tong`, `ban`, `totNmprCnt`, `maleNmprCnt`, `femlNmprCnt`, 연령별 필드. `type`은 게이트웨이가 대소문자·생략 모두에서 서비스를 찾았으므로 run #10의 400 원인이 아니다(스펙 표기 그대로 대문자 `JSON` 유지).
- **남은 미지수 — stdgCd 패딩 코드.** 스펙이 lv=6일 때 시군구 코드(+00000, 예: 4159000000)를 받는지 실제 법정동 코드를 요구하는지 명시하지 않는다. 유효한 키 없이 검증할 방법이 없다. 5가지 패턴 프로브는 그대로 두고, 다음 실행에서 패딩 코드가 제공처에 거부되면 그 에러 본문이 로그에 남도록 `fetchText`를 고쳤다(아래).
- **파일데이터 직접 다운로드 대안 — 채택하지 않음.** 같은 데이터의 월간 CSV(`_20261130`, 18,628행)는 "로그인 없이 다운로드"로 표기돼 있으나, 실제 다운로드 흐름은 다운로드 횟수 제한 모달 + 자동등록방지 문자(CAPTCHA) 확인(`/cmm/cmm/check-reset.json`)을 거치므로 GitHub Actions 배치에서 자동화할 수 없다. 월별 파일 버전 탐색도 별도 작업이다.
- **수정 (`scripts/fetch-live-data.js`):**
  1. `MONTHLY_POP_URL`을 `https://apis.data.go.kr/1741000/stdgSexdAgePpltn/selectStdgSexdAgePpltn`으로 고쳤다(오퍼레이션명 추가). 주석에 게이트웨이 프로브 증거(400/12 vs 403/30)를 기록했다.
  2. `fetchText`가 HTTP 에러 시 응답 본문 첫 300자를 에러 메시지에 함께 남기도록 했다(키 문자열은 마스킹). 이전에는 "HTTP 400"만 남겨 원인을 알 수 없었다. 다음 실행에서 제공처가 stdgCd 등을 거부하면 그 메시지가 로그에 남는다.
  3. `detector.json` note에 수정된 경로와 400/12 경위를 기록했다.
- **Mock 검증 (2026-12-11, /tmp 목 서버, 실제 키 미사용, 목 데이터 삭제됨):** 목이 실제 게이트웨이 동작을 그대로 흉내 냈다(bare 경로 → 400/12 본문, 오퍼레이션 경로 → 스펙 필드 JSON). ① ok 모드 16개 검사 전부 통과: `collectMonthlyPopulation` 성공, 월 202611(202608 아님), 패턴 `lv6-gu` 채택, 12개 지역 전부 실측(화성 980,000명 +1.01%, 용인 3개 구 합산 1,080,000명), `collectDetector` 전수에서 인구 신호 12개 전부 level "real", period.populationMonth 202611·populationPattern lv6-gu, 인구 에러 없음. ② error400 모드: 오퍼레이션 경로가 400 + 제공처 본문("법정동코드 형식이 올바르지 않습니다")을 돌려주면 에러 메시지에 그 본문이 포함됨을 확인. `node --check` 통과.
- **아직 라이브 아님:** 수정본을 main에 푸시한 뒤 GitHub Actions → "Fetch live public data" → Run workflow 수동 실행이 필요하다. 실행 성공 후 확인할 것: `data/live/detector.json`의 `period.populationMonth`가 202611인지, 인구 신호 `level`이 `"real"`인지, `period.populationPattern`이 무엇인지. 만약 모든 패턴이 또 실패하면, 이번에는 로그의 패턴별 에러 본문(제공처 메시지)이 stdgCd 문제인지 알려줄 것이다 — 그 경우 실제 법정동 코드(지역별 대표 법정동 10자리)를 확보해 stdgCd를 교체해야 한다.

## Detector — 시군구 월별 인구 lv=3 타임아웃 수정 (run #11, 2026-12-11 17:38 KST)

- **운영 증거:** 워크플로 run #11(2026-12-11 17:38 KST, 5m31s, Success, run id 48746619789, head 0e93b211 "게이트웨이 경로에 오퍼레이션명 추가", detector.json updatedAt 2026-12-11T08:38:25.063Z, 평균 75점)에서 12개 지역 인구 신호가 전부 level "error". 에러 전문(라이브 파일에서 확인, 브라우저 요약본의 절단본이 아님): `시군구 월별 인구 202608(lv=3, stdgCd=4159000000): 요청 시간 초과 (20초) | 연보 폴백 실패: 주민등록인구: HTTP_ERROR (returnReasonCode 04)`. period.populationMonth/PrevMonth/Lv/Pattern 전부 null.
- **실패 양상은 바뀌었다 (run #10과 비교):** run #10(head e74256ca)에서는 5개 패턴 전부가 HTTP 400(경로 400/12, 서비스 없음)이었으나, run #11에서는 오퍼레이션 경로 수정 후 lv=3이 400이 아니라 20초 타임아웃으로 바뀌었다. 게이트웨이가 서비스를 찾은 뒤 제공처 응답 단계에서 느려진 것이다. 단, lv6/lv2/lv2-nationwide/lv2-sido가 202608에 어떻게 빨리 실패했는지는 detector.json에 남지 않았다(프로브가 타임아웃을 만나면 앞선 패턴 에러를 버리고 타임아웃만 던졌기 때문).
- **실제 워크플로 로그는 읽지 못했다 (정직한 기록):** 시도한 방법 — GitHub MCP 도구 목록에 Actions/로그 도구가 없음, 미인증 `GET /actions/runs/48746619789/logs` → 403, `gh` CLI 미로그인, MCP `ui_get`은 라벨/담당자용이라 로그를 못 가져옴, `browser.open`으로 실행 페이지 조회 시 상태/소요시간만 나오고 로그 본문은 없음. 0e93b211 커밋이 HTTP 에러 본문 300자 캡처를 넣어뒀으므로, 로그에는 빠른 실패 4개 패턴의 제공처 본문이 들어 있다. 다음 실패 원인 확정에는 브라우저 또는 인증된 `gh run view --log`로 로그를 직접 확인해야 한다.
- **"202608"은 공표 지연의 증거가 아니다.** `prevMonth()`는 202611이고 월 탐색은 202611→202610→202609→202608 순으로 4개월을 시도한다. 앞선 3개월은 타임아웃이 아닌 빠른 실패로 프로브가 끝났고, 202608에서 lv=3 타임아웃이 나자 탐색이 중단돼 마지막 월만 에러 문구에 남았다. 앞선 월들의 실패 이유(행 없음인지 400인지)는 detector.json에서 알 수 없었다. 가장 그럴듯한 해석은: 202611~202609는 해당 월 데이터가 아직 없어 빨리 실패하고, 202608은 데이터가 있어 lv=3이 실제로 계산을 시작하다 느려졌다는 것이나, 로그 없이는 가설이다.
- **lv=3만 느린 이유 (가설, 로그로 확정 필요):** lv6/lv2/lv2-sido는 패딩 stdgCd(4159000000/4100000000)가 유효한 10자리 법정동 코드가 아니라 빨리 거부됐을 가능성이 크고(스펙 예시는 실제 법정동 코드 1111014000), lv2-nationwide는 stdgCd 필수 누락으로 400일 가능성이 크다. lv=3은 요청이 받아들여졌으나 읍면동 단위 조회가 mois 백엔드에서 20초를 넘겼다(연보 API도 같은 백엔드에서 04를 내는, 느리고 불안정한 제공처다).
- **수정 (`scripts/fetch-live-data.js`):**
  1. 인구 조회 전용 타임아웃 60초(`POP_TIMEOUT_MS`) — `fetchWithTimeout`에 타임아웃 인자를 추가했고, 다른 API는 20초 유지. 수집기 상한 5분·월별 상한 180초는 그대로.
  2. 타임아웃이 프로브/월 탐색 전체를 중단하지 않는다 — `probeMonthlyPopPattern`과 `monthlyPopTotalWithFallback`에서 타임아웃은 패턴 실패로 기록하고 다음 패턴으로 넘어가며, 시간 초과한 패턴은 `slowPatterns`에 넣어 이후 월에서 건너뛴다. `collectMonthlyPopulation`도 타임아웃에 중단하지 않고 4개월을 전부 시도한다.
  3. 실패 시 월별 프로브 요약(`shortPopSummary`)을 에러 문구에 전부 담는다 — run #10/#11에서는 마지막 에러만 남아 앞선 월·패턴의 실패 원인을 알 수 없었기 때문이다. 이제 다음 실패는 detector.json만으로 월별·패턴별 원인을 알 수 있다.
  4. 구/시도 범위 조회에서 `totalCount > 5000`이면 stdgCd 무시 의심으로 패턴 실패 처리(전국 단위 행이 오는 것을 막는다).
  5. 프로브에서 이미 받은 화성시 당월 합계를 재사용하고(`probeTotal`), 12개 지역 당월·전월 조회를 병렬(`Promise.all`)로 바꿨다 — 순차 조회는 느린 제공처에서 180초 상한을 넘기기 때문이다.
- **Mock 검증 (2026-12-11, /tmp 목 서버, 실제 키 미사용, 목 데이터 삭제됨):** run #11 재현 목(202611~202609 행 없음, 202608은 lv6/lv2 400·lv3 25초 지연 후 화성 행). A) 26.0초 만에 성공, 월 202608·패턴 lv3-gu 채택, 12개 지역 전부 실측(화성 950,000명 +0.5%, 군산 260,000명 +0.5%, 세종 390,000명 +0.5%). B) lv3이 70초 지연되는 목: 타임아웃은 단 한 번(60초)만 나고 나머지 3개월은 lv3을 건너뛰어 61.3초 만에 종료, 에러 문구에 4개월 요약 + "건너뜀" 전부 포함. C) totalCount 20000 목: 가드 발동으로 1.3초 만에 패턴 실패. `node --check` 통과.
- **아직 라이브 아님:** 수정본을 main에 푸시한 뒤 GitHub Actions → "Fetch live public data" → Run workflow 수동 실행이 필요하다. 실행 성공 후 확인할 것: `data/live/detector.json`의 `period.populationMonth`(202608인지, 202611이면 공표 지연 가설이 틀린 것), 인구 신호 `level`이 `"real"`인지, `period.populationPattern`이 무엇인지. 만약 또 실패하면, 이번에는 에러 문구에 월별·패턴별 요약이 전부 담기므로 detector.json만으로 다음 원인을 알 수 있다. 그래도 원인 확정이 안 되면 워크플로 로그(제공처 에러 본문)를 직접 확인해야 한다. stdgCd 패딩 코드 거부 여부가 로그에서 확인되면, 다음 수정은 지역별 실제 법정동 코드(10자리) 확보가 된다.

## Detector — 시군구 월별 인구 빈 행 수정 + 수돗물 타임아웃 (run #12, 2026-12-13 22:00 KST)

- **운영 증거:** 워크플로 run #12(2026-12-13 22:00 KST, 4m15s, 전체 FAILURE — water.json이 20초 타임아웃으로 실패해 스크립트가 종료 코드 1로 끝남. detector.json은 커밋됨, updatedAt 2026-12-13T13:00:38.153Z, 평균 75점). 인구 에러 전문: `시군구 월별 인구: 유효한 월 없음 — 202611: 모든 조회 패턴 실패 — lv6-gu: 응답 행 없음 | lv2-gu: 응답 행 없음 | lv2-nationwide: 응답 행 없음 | lv2-sido: 응답 행 없음 | lv3-gu: 응답 행 없음 || 202610: (동일) || 202609: (동일) || 202608: (동일) | 연보 폴백 실패: 주민등록인구: HTTP_ERROR (returnReasonCode 04)`. 즉 오퍼레이션 경로는 맞고(400/12 없음), 60초 타임아웃도 동작했으며(타임아웃 없음), 요청은 받아들여지는데 전 패턴·전 월이 0행이다.
- **가설 판정 (공식 스펙 재확인, 2026-12-13 상세 페이지 원본 HTML `swaggerOprtinVOs` 직접 추출):**
  1. **JSON 봉투 차이 — 가장 유력.** 스펙 `resList`는 `head`(pageNo/resultCode/resultMsg/totalCount/numOfRows) + `items`(`item` 하위: statsYm/stdgCd/ctpvNm/sggNm/stdgNm/liNm/admmCd/dongNm/tong/ban/totNmprCnt/…)뿐이고 표준 data.go.kr 봉투의 `response.header/body`가 없다. 이전 `fetchJson`은 `data.response.body.items.item`만 봐서, 실제 응답이 `{head:{...},items:{item:[...]}}` 또는 `{response:{head:...,items:...}}`이면 행이 있어도 0행으로 읽는다. lv2-nationwide(stdgCd 없음)까지 빈 행이었으므로 stdgCd 패딩 문제만으로는 설명이 안 되고, 전 패턴 공통 원인은 파서다.
  2. stdgCd 패딩(4159000000) 거부 가능성 — 스펙 예시는 실제 법정동 코드 1111014000이라 여전히 미지수이나, 위 이유로 단독 원인은 아니다.
  3. 날짜 형식 — 스펙 예시값 `"202210"`(YYYYMM, 점 없음)이라 기존 형식이 맞다.
  4. type 대문자 JSON — 스펙 표기 그대로(XML/JSON, 기본값 XML)라 맞다. 단 JSON 봉투가 깨져 있으면 XML이 안전하므로 폴백을 넣었다(아래).
  5. regSeCd=1(전체, 기본값) — 필터로 전부 걸러질 값이 아니다.
- **수정 (`scripts/fetch-live-data.js`):**
  1. `parseJsonEnvelope()`/`extractJsonItems()` 신설 — `head`/`header`, `body`/`items`의 모든 조합(`{head,items}`, `{response:{head,items}}`, 표준 `{response:{header,body}}`, 배열 루트, `items` 배열/단일 객체/숫자 키 객체, `list`)에서 행과 totalCount·resultCode를 읽는다. `fetchJson`이 이를 쓴다(다른 수집기의 표준 봉투 동작은 그대로).
  2. **XML 폴백:** 인구 JSON 조회 1페이지가 0행이면 `type=XML`로 한 번 더 조회해 `<items><item>`을 파싱한다(봉투 위치 무관). 행이 나오면 그걸 쓴다.
  3. **진단 캡처:** 그래도 0행이면 에러에 `[HTTP 상태 totalCount=… 원시응답: 첫 500자(키 마스킹)]`를 담는다. `fetchJson`/`fetchXml`/`fetchText`가 `rawSnippet`(키 마스킹)·`httpStatus`를 함께 돌려주고, 월별 요약은 첫 월의 원시응답만 남겨 detector.json 비대화를 막는다(`shortPopSummary` 한도 600→1400자). 다음 실행이 또 실패하면 detector.json만으로 제공처 실제 응답을 확정할 수 있다.
  4. **수돗물 타임아웃 60초**(`WATER_TIMEOUT_MS`) — 공표월 탐색과 지역 조회 모두 적용. 수돗물이 live가 아니면 종료 코드 1인 게이트는 의도된 품질 게이트로 보고 유지했고, run #12 실패 원인은 타임아웃이 짧았던 것으로 판단해 그쪽만 고쳤다(작은 안전한 변경).
- **Mock 검증 (2026-12-13, /tmp 목 서버, 실제 키 미사용):** ① 봉투 단위 테스트 — `{head,items}` / `{response:{head,items}}` 단일 행 / 표준 `{response:{header,body}}` 전부 행 확보. ② head/items 봉투 목으로 `collectMonthlyPopulation` 전수 — 월 202611, 패턴 lv6-gu, 화성 980,000명 +1.01%, 용인 3개 구 합산 1,080,000명, 12개 지역 전부 유효. ③ JSON 빈 행 + XML 행 목 — XML 폴백으로 행 확보. ④ 전 응답 빈 행 + 키 에코 목 — 에러에 HTTP 200·totalCount·원시응답 포함, 키는 `[KEY]`로 마스킹됨을 확인. `node --check` 통과.
- **아직 라이브 아님:** 수정본을 main에 푸시한 뒤 GitHub Actions → "Fetch live public data" → Run workflow 수동 실행이 필요하다. 실행 후 확인할 것: `period.populationMonth`/`populationPattern`, 인구 `level`이 `"real"`인지, water.json이 live로 워크플로가 성공하는지. 또 빈 행이면 에러의 원시응답이 다음 원인을 확정한다(그 경우 stdgCd 실제 법정동 코드 교체가 다음 수정이다).



## Detector — live 파일 덮어쓰기 방지 + 타임아웃 구조 수정 (run #13, 2026-12-13 22:07 KST)

- **운영 증거:** 워크플로 run #13(2026-12-13 22:07 KST, 5m54s, 워크플로 Success, 커밋 a3842eb)에서 `data/live/detector.json`이 6줄짜리 error 스텁(`status:"error"`, `error:"collectDetector: 수집 시간 제한(5분) 초과"`, updatedAt 2026-12-13T13:08:00.292Z)으로 덮였다. 이전 정상 파일(평균 75점, 학교·상가·집값 live, 인구 error)은 사라졌다. **다음 성공 실행이 복원하기 전까지 라이브 detector.json은 이 error 스텁 상태다.**
- **원인:** 인구 프로브가 5개 패턴 × 4개월을 순차로 돌고, 빈 행인 모든 패턴·월에서 JSON(최대 60초)+XML 폴백(최대 60초)을 기다렸으며, 지역별 폴백도 나머지 패턴을 전부 순차 시도했다. 여기에 연보 폴백(최대 180초)과 12개 지역 순차 조회가 겹쳐 탐지기 5분 상한을 넘겼고, 실패 핸들러가 이전 live 파일을 무조건 에러 스텁으로 덮었다.
- **수정 (`scripts/fetch-live-data.js`):**
  1. **이전 live 파일 보존 (가장 중요):** 수집 실패·시간 초과 시 이전 `data/live/<file>.json`이 `status:"live"`이면 지역·점수·원래 `updatedAt`을 그대로 두고 `preserved:true` + `lastAttemptAt`/`lastError`만 덧붙인다. `index.json` 매니페스트도 `status:"live", preserved:true`로 기록해 사이트가 보존된 파일을 계속 읽는다. 이전 live가 없을 때만 에러 스텁을 쓴다. 전 수집기에 적용했고, 파일 쓰기는 임시 파일+rename으로 원자화했다. 수집기→파일 매핑은 함수 이름 추측(`collectTide`→`tide.json` 오타 포함)을 버리고 명시 테이블로 바꿨다.
  2. **인구 프로브 병렬화:** 최신 월부터 프로브하되 5개 패턴을 `Promise.allSettled`로 병렬 실행하고 우선순위 순 첫 검증 통과 패턴을 채택한다. 전 패턴 빈 행일 때만 그 월 데이터가 진짜 없는 것으로 보고 이전 월로 거슬러 가며, 예산(180초)이 10초 미만 남으면 월 탐색을 멈춘다. 각 호출 타임아웃은 남은 예산으로 캡을 씌운다.
  3. **XML 폴백 축소:** JSON 빈 행 시 XML 폴백은 첫 패턴(lv6-gu) 프로브에서만 한다. 채택 형식이 XML이면 지역 조회는 처음부터 XML로 간다. 원시응답 진단 캡처(키 마스킹 500자)는 그대로 유지했다.
  4. **지역 폴백 축소:** 채택 패턴 실패 시 대안 패턴을 하나만 더 시도하고, 타임아웃 뒤에는 추가 패턴을 걸지 않는다. 당월·전년 동월 조회와 12개 지역 집값·상가·학교 조회를 병렬화했다. 연보 폴백은 45초로 제한했다.
  5. **탐지기 수집기 상한 10분** (그 외 5분 유지). 워크플로 파일에 `timeout-minutes`가 없어 GitHub 기본값 360분이므로 워크플로 쪽 제약은 아니며, 워크플로 파일은 건드리지 않았다.
- **Mock 검증 (2026-12-13, /tmp 목 서버, 실제 키 미사용):** ① 느린 인구 제공처(3초 지연, 타임아웃 1초로 축소해 시뮬레이션) — 병렬 프로브가 2.2초 만에 실패로 종료(순차였다면 패턴×월 수십 초). ② 수집기 타임아웃(100ms 상한, 5초 행) — 이전 live detector.json(평균 75점, 원래 updatedAt) 보존 확인, 이전 파일 없는 water.json은 에러 스텁. ③ 정상 빠른 경로 — 월 202611, 패턴 lv6-gu, 화성 100,000명 +1.01%, 12개 지역 전부 유효. `node --check` 통과.
- **아직 라이브 아님:** 수정본을 main에 푸시한 뒤 GitHub Actions → "Fetch live public data" → Run workflow 수동 실행이 필요하다. 실행 성공 후 `data/live/detector.json`이 error 스텁에서 정상 파일로 복원됐는지, 인구 `level`이 `"real"`인지 확인할 것. 인구가 또 실패해도 이번에는 이전 live 파일이 보존돼야 한다(단, 현재 라이브 파일 자체가 이미 error 스텁이라 보존할 이전 live가 없는 상태 — 다음 성공 실행이 먼저 정상 파일을 만들어야 보존이 동작한다).

## Detector — 시군구 월별 인구 NODATA(resultCode 3) 수정 (run #14, 2026-12-13 22:25 KST)

- **운영 증거:** 워크플로 run #14(2026-12-13 22:25 KST, 10m36s, Success, 커밋 03ee3d1)에서 detector.json이 정상 파일로 복원됐다(updatedAt 2026-12-13T13:26:05.283Z, 평균 75점, 학교·상가·집값 real). 그러나 인구는 전 지역 error였고 에러 전문은 `시군구 월별 인구: 유효한 월 없음 — 202611: resultCode 3 || 202610: resultCode 3 || 202609: resultCode 3 || 202608: resultCode 3 | 연보 폴백 실패: 주민등록인구: HTTP_ERROR (returnReasonCode 04)`였다. resultCode 3은 data.go.kr NODATA_ERROR — 요청은 받아들여지는데(경로·키·파라미터 형식 통과) 그 조건의 데이터가 없다는 뜻이다. 전 월이 NODATA이므로 공표 지연이 아니라 조회 조건이 데이터와 안 맞는 것이다. 원시응답 캡처는 이 에러에 없었다(resultCode 경로가 캡처를 우회했다).
- **스펙 재확인 (2026-12-13, 공식 상세 페이지 swaggerOprtinVOs 원본 추출):** 필수 파라미터는 serviceKey·stdgCd·srchFrYm·srchToYm뿐이고, stdgCd 예시값은 실제 법정동 코드 `1111014000`(종로구 사직동), srchFrYm 예시 `202210`(YYYYMM, 2022.10부터), srchToYm은 3개월 기간 내(단월 조회 가능), lv 1 광역시도/2 시군구/3 읍면동/4 읍면동 통반(기본값)/5 단일 시도/6 단일 시군구/7 단일 리동, regSeCd 기본값 1(전체), type 기본값 XML, numOfRows 1~100. 즉 빠진 필수 파라미터는 없고, 단월 조회와 regSeCd=1은 스펙대로다. 남은 변수는 stdgCd 값 자체다: 우리는 시군구 코드+00000 패딩 코드(4159000000)를 보냈는데, 스펙 예시는 읍면동 단위 실제 법정동 코드다. 패딩 코드는 행정표준코드표에 상위 코드로 존재하지만 주민등록 제공처(rdoa.jumin.go.kr)는 실제 법정동 코드로만 조회되는 것으로 보인다(가설 — 유효한 키 없이 직접 검증 불가, 다음 실행이 검증한다). stdgCd 없이 보낸 lv2-nationwide는 필수 누락이라 같은 NODATA였다.
- **수정 (`scripts/fetch-live-data.js`):**
  1. **실제 대표 법정동 코드 패턴을 1순위로:** 행정표준코드관리시스템(code.go.kr) 법정동코드 조회에서 2026-12-13에 지역별 첫 읍면동 코드를 확인해 `DETECTOR_REGIONS[].popStdg`에 넣었다(구가 있는 시는 구마다 1개). 화성 만세구 새솔동 4159110100·효행구 배양동 4159310100·병점구 진안동 4159510100·동탄구 능동 4159710100, 용인 처인구 김량장동 4146110100·기흥구 신갈동 4146310100·수지구 풍덕천동 4146510100, 김포 북변동 4157010100, 천안 동남구 대흥동 4413110100·서북구 와촌동 4413310100, 청주 상당구 영동 4311110100·서원구 사직동 4311210100·흥덕구 운천동 4311310400·청원구 우암동 4311410100, 군산 해망동 5213010100, 영주 영주동 4721010100, 태백 황지동 5119010100, 고흥 고흥읍 1274025000, 신안 지도읍 1287025000, 울릉 울릉읍 4794025000, 세종 반곡동 3611010100. 패턴 순서는 lv6-real → lv3-real → lv2-real → lv4-real → lv6-gu(패딩 폴백)다. stdgCd 필수라 lv2-nationwide·lv2-sido·lv2-gu·lv3-gu 패딩 패턴은 제거했다.
  2. **신·구 코드 매칭:** 2026년 코드 변경(화성 4개 구 41591~41597, 군산 52130, 태백 51190, 고흥 12740·신안 12870 전남광주통합)으로 응답 접두사가 lawd(구 코드)와 다를 수 있어, 매칭은 popStdg 접두사를 우선하고 구 접두사는 전년 동월 폴백으로만 쓴다(이중 합산 방지). 한 조회가 여러 구를 돌려주는 패턴에서는 이미 커버한 접두사를 다시 더하지 않는다.
  3. **lv=4 좁은 범위 가드:** 통반 조회가 대표 법정동 하나의 통반만 돌려주면 행들의 법정동명이 1종뿐이므로, 3종 미만이면 패턴 실패로 처리해 동 인구를 시 전체로 오인하지 않는다.
  4. **resultCode 실패 원시 캡처:** 모든 resultCode 실패 경로(JSON·XML·XML 폴백·게이트웨이 JSON 봉투)에서 HTTP 상태·resultMsg·원시응답 첫 500자(키 마스킹)를 에러에 남긴다. 원시응답은 첫 실패 패턴·첫 월에만 남기고 나머지는 코드·메시지만 남겨 에러 길이를 통제한다. 지역 폴백 대안은 scope가 다른 패턴(real↔gu)을 우선해 전년 동월 구 코드 데이터까지 흡수한다. 병렬 프로브·60초 타임아웃·이전 live 보존 가드는 그대로다.
- **Mock 검증 (2026-12-13, /tmp 목 서버, 실제 키 미사용, 19개 검사 전부 통과):** 패딩 코드·stdgCd 누락에는 resultCode 3, 실제 법정동 코드에는 lv6 집계 행을 돌려주는 목에서 `collectMonthlyPopulation` 성공 — 월 202611, 패턴 lv6-real, 화성 1,000,000명(4개 구 합산), 용인 1,080,000명, 군산 신 코드 매칭, 12개 지역 전부 유효, 전년 대비 약 +1.00%. 전 패턴 NODATA 목에서는 에러에 resultCode 3·NODATA_ERROR·HTTP 200·원시응답·패턴 id·4개월이 전부 포함됨을 확인. lv4 좁은 범위(법정동명 1종) 거부, lv3 읍면동 합산, 패딩 패턴 NODATA 원시 캡처도 확인. `node --check` 통과. 더미 키 게이트웨이 프로브로 오퍼레이션 경로가 여전히 403/30(서비스 존재, 키 검증 단계)임도 재확인했다.
- **아직 라이브 아님:** 수정본을 main에 푸시한 뒤 GitHub Actions → "Fetch live public data" → Run workflow 수동 실행이 필요하다. 실행 후 `period.populationMonth`·`period.populationPattern`과 인구 `level:"real"` 여부를 확인할 것. 또 NODATA이면 이번에는 에러에 원시응답·resultMsg가 남으므로, 그 본문을 보고 stdgCd 해석(예: 리 코드까지 필요한지, lv별 코드 단위)을 확정해야 한다 — 그 전까지 실제 법정동 코드 가설은 검증된 사실이 아니다.

## What remains
1. **Live-data fix not yet live (2026-12-11 14:05):** 수정된 `scripts/fetch-live-data.js`(타임아웃 수정 포함)를 main에 푸시한 뒤, GitHub Actions → "Fetch live public data" → Run workflow (workflow_dispatch)로 수동 실행해야 한다. run #7은 타임아웃이 없어 25분 넘게 멈춰 취소 중이다. 워크플로는 스크립트 변경에 자동 실행되지 않는다. 실행 성공 후 `data/live/*.json`이 고쳐졌는지 확인해야 수정이 라이브로 확인된다. (워크플로 파일 자체는 2026-12-11 브라우저로 생성돼 첫 실행 #1 성공함.)
2. Custom domain — not bought; currently on datatamjungdan.vercel.app.
3. og:image — no share preview image yet; add a branded image and `og:image` tags if a preview thumbnail is wanted.
4. Real interactive tools per project (e.g. working pill finder, welfare matcher) — detail pages currently describe the experience with example results; the only working interactive tools are the detector search + calculator.
5. School Info (`SCHOOL_INFO_KEY` separate secret) and VWorld #10 용도별건물정보 (signup suspended) — not in this batch.

## 2026-12-13 밤 — 지수 2개로 정리 + 로컬 테스트 환경

사용자 결정: 점수 시리즈만, 그중 우리 동네 소멸 지수(사라지는 동네 탐지기)와
우리 동네 수돗물 지수 2개만 남긴다. 탐정/예보/매칭 시리즈와
내땅작물·갯벌·건물안전은 사이트에서 제거. 작업 방식 변경: 배포 전에
로컬호스트로 웹을 켜서 API를 붙이고 테스트한 뒤 빠르게 고쳐 배포한다.
전체 워크플로(5~10분)를 추측마다 돌리지 않는다.

### 제거/유지
- 유지: `index.html`(지수 2개 허브로 재작성), `detector.html`(우리 동네 소멸 지수),
  `project-water.html`(우리 동네 수돗물 지수), `app.js`, `data.js`(프로젝트 2개만),
  `styles.css`, `vercel.json`, `scripts/fetch-live-data.js`, 워크플로 파일(미수정),
  `data/live/`(미수정 — 운영 배치가 소유).
- 제거: score/detective/forecast/matching + project-* 17개 = 21개 페이지를
  홈 리다이렉트 스텁(noindex + meta refresh + canonical)으로 교체.
  push_files가 파일 삭제를 지원하지 않고, 이미 공유된 링크가 깨지지 않게 하기 위함.
  네비게이션은 허브/소멸 지수/수돗물 지수 3개만 남겼다.
- 정직한 표기: 수돗물 실제 100점(2026-11, 측정 5곳, 화성시 제외),
  소멸 지수 평균 75점·12개 지역·인구 미반영 명시, 승인 API 13개.
  운영 detector.json/water.json 실측값과 대조해 정적 표기가 일치함을 확인했다.

### 로컬 테스트 환경
- `scripts/serve.js` + `package.json`: `npm start` → http://localhost:4173
  (의존성 없음, cleanUrls 동작, .env 서빙 차단, no-store).
- `scripts/fetch-live-data.js`: 로컬 `.env` 자동 로드(환경변수 우선, 키 미출력),
  `--only=detector`/`--only=water` 부분 실행, --only 시 기존 매니페스트 병합,
  키 없으면 안내와 함께 종료 코드 2. `.env.example` 추가, `.gitignore`에 `.env` 처리.
- 로컬 사용법은 README에 기록.

### 로컬 검증 (2026-12-13)
- 테스트 사본(/tmp)에 운영 data/live JSON을 복사해 서버 실행:
  /, /detector, /project-water, 스텁 페이지, data/live/*.json 전부 200,
  /.env 404, 없는 페이지 404.
- DOM 스텁 하네스로 app.js 실행: 카드 정확히 2개, 제거 프로젝트 없음,
  인구 미반영 표기, live 수돗물 100점/탐지기 75점 적용, 지역표 실제 12곳 — 전부 PASS, 에러 없음.
- 키 없이 `node scripts/fetch-live-data.js --only=detector` → 종료 코드 2 + .env 안내 확인.
  더미 .env로는 키 검사를 통과해 수집기 이름 오류까지 진행됨을 확인(실제 키 미사용).

### 인구 API 파서 버그 확정·수정 (run #15 원시응답)
- 원인: 인구 API 실제 봉투는 {"Response":{"head":{resultCode:"0",
  totalCount:"120"},"items":{"item":[...]}}} 로 Response가 대문자였다.
  API는 데이터를 주고 있었다(lv3-real 120행·새솔동 27,171명, lv2-real
  55행·stdgNm "" 집계 행, lv6-gu 패딩 코드 1행 1,002,350명).
  기존 파서가 소문자 response만 봐서 "응답 행 없음 totalCount=0" 처리.
  stdgCd 값의 문제가 아니었다.
- 수정: 봉투 키 전부 대소문자 무관 조회(pickCI), head.totalCount 읽기,
  행 코드 admmCd 없을 때 stdgCd 접두사 폴백(lv6-real 1행 매칭 실패 대응),
  화성 프로브 합계 하한 50만(실측 1,002,350 — 구/동 부분 합계 채택 방지).
- 판단: 패턴 순서 lv6-real → lv3-real → lv2-real 유지. lv3 읍면동
  120행 합산(2페이지)과 lv2 경기도 55행 중 화성 4구 집계 합산 둘 다
  코드 기준으로 올바르게 동작한다. 검증 기준(행 수 상한 5,000,
  합계 500~2,000,000)은 실제 응답(120/55/1행, 합계 약 100만)과 맞는다.
- 로컬 테스트: scripts/test-pop-parser.js (`npm test`, 키 불필요).
  위 원시응답 구조 픽스처 13개 검사 전부 통과. 전체 워크플로는 돌리지
  않았고, 인구 live 여부는 다음 전체 실행 전까지 확정하지 않는다.
