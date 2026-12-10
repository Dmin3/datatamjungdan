# 데이터탐정단 — Build Report (2026-12-10 overnight)

## Live URL
- **https://datatamjungdan.vercel.app/**
- Alias: https://datatamjungdan-ekdrnzld-3697.vercel.app/
- Vercel project: `datatamjungdan` (prj_BrdYqxF2gfA0TEGu0G2BXNdJMZhs)
- Deployment: dpl_4hxGfyyhZcTKcVsrDuV7n2AtHrRq — state READY, target production
- Verified 2026-12-10 ~23:10 KST: `/` 200, `/score` 200, `/detector` 200, CSS/JS 200

## What was built (static site, no framework)
- `index.html` — hub home: hero "숨은 공공데이터로, 동네를 수사합니다", 2 CTAs, stats (19 projects / 12 approved APIs / 5 score projects / 167 시·군·구), marquee ticker, series filter (전체/점수/탐정/예보·장터/매칭·지도), all 19 project cards
- `score.html` — 점수 시리즈 5탄 (사라지는 동네 탐지기 61 / 내땅작물점수 74 / 우리동네수돗물점수 82 / 갯벌안전점수 58 / 건물안전점수 71), launch order, API status table (9 approved, 1 pending)
- `detector.html` — 사라지는 동네 탐지기: example region search (12 regions), town calculator with 4 sliders (인구 35% + 학교 25% + 상가 20% + 집값 20%), 4 signals (인구/학교/상가/집값)
- `styles.css`, `data.js`, `app.js`, `vercel.json` (cleanUrls)

## Design (fixed, per Frontier Design gallery research)
- Editorial premium look from contralabs.com/frontierdesign/gallery (Vellum 94%, NovaraAI 94%, Bandstand 97%, Good Creature 96%): huge serif display headline with italic accent word, small wide-tracked uppercase micro-labels, generous whitespace, hairline dividers, numbered sections 01/02/03, palette limited to 2 base colors + 1 accent, cards 20px radius, image-first style, one-line meta, arrow CTA, hero → 2 CTAs → proof/numbers → full-bleed visual, marquee ticker, big footer CTA
- Palette: warm cream #FAF7F2, charcoal #171412, amber/orange accent #E8590C / #F59E0B; Georgia serif display, system sans body

## API status
- Score-series APIs approved 2026-12-10, expiry 2028-12-10: 9 of 10 (상수도법정수질정보, 조류경보제, 팜맵 토양검정, 토양검정 화학성 V2, 지역별 도·소매 가격정보, 조석예보, 조위관측소 최신 관측데이터, 구급통계서비스, 건축물대장정보)
- #10 용도별건물정보: pending — VWorld signup suspended since 2026-11-25, no VWorld account
- Detector APIs also approved: 주민등록인구, 상가(상권)정보, 아파트 매매 실거래가, 학교알리미
- **No API keys embedded anywhere. All scores on the site are clearly labelled 예시 점수.**

## GitHub push + Vercel auto-deploy — attempt 2026-12-10 ~23:20 KST (BLOCKED, two account-connection gaps)
- Repo created by user: **https://github.com/Dmin3/datatamjungdan** — owner Dmin3, public, default branch `main`, verified empty (409 "Git Repository is empty"). GitHub connected as Dmin3 (login Dmin3, id 80299170). No secrets in the site files (grep checked).
- **Push FAILED — 403 "Resource not accessible by integration"** on `push_files` (PUT …/contents/README.md). The Muse GitHub App installation does not include write access to the newly created repo (it was created after the install / not in the selected repositories). Fix (user, ~1 min): GitHub → Settings → Applications → Muse GitHub App (meta-muse-ai) → Repository access → add `Dmin3/datatamjungdan` (or switch to All repositories). Then re-run the push of all 9 files in `~/workspace/data-detective-site/` (BUILD_REPORT.md, README.md, app.js, data.js, detector.html, index.html, score.html, styles.css, vercel.json) to `main`. No sync record was written (failed writes never advance it).
- **Vercel link FAILED — 400 "You need to add a Login Connection to your GitHub account first"** on `create_git_project` (repo Dmin3/datatamjungdan, project datatamjungdan, team team_6YBSW5sDdOwFJzD8yCd9IRNJ, deploy:false — repo is empty so no deploy was attempted). Fix (user, ~1 min): Vercel dashboard → team ekdrnzld-3697 → Settings → Git / Login Connections → connect GitHub account Dmin3. Then re-run `create_git_project` (it reuses the existing project) and a push to `main` will auto-deploy.
- Live site unaffected: verified 2026-12-10 ~23:20 KST — `/` 200, `/score` 200. Current production deployment is still the direct file deployment dpl_4hxGfyyhZcTKcVsrDuV7n2AtHrRq.

## What remains
1. **GitHub push + Vercel link — BLOCKED on the two fixes above** (user-side, ~2 min total). After both, push files and auto-deploy works.
2. Live API batch (monthly GitHub Actions → static JSON) — not yet built; scores are examples until then.
3. Custom domain — not bought; currently on datatamjungdan.vercel.app.
