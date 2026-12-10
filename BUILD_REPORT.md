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

## GitHub push — RETRY SUCCEEDED 2026-12-10 23:32 KST
- Both blockers fixed by the user (browser-verified): Muse GitHub App installed on Dmin3, Repository access = All repositories (permissions: read metadata, read/write code, issues, pull requests); Vercel team ekdrnzld-3697 Settings → Git shows GitHub Dmin3 Connected, Vercel GitHub App installationId 191304135, Only select repositories: Dmin3/datatamjungdan.
- Repo re-checked empty (409 "Git Repository is empty") immediately before push. All 9 files pushed to `main` in one snapshot commit **2915e5971cee9e8ef6bf6e1e6ac470978fb320d0** ("Initial site: 데이터탐정단 hub + score series + detector (static, example scores)"), verified via list_commits. Sync record saved at `~/workspace/data-detective-site.muse-github-snapshot-sync.json`.
- Repo: **https://github.com/Dmin3/datatamjungdan**

## Vercel auto-deploy link — STILL BLOCKED (connector limitation, not account)
- `create_git_project` (repo Dmin3/datatamjungdan, project datatamjungdan, team team_6YBSW5sDdOwFJzD8yCd9IRNJ, deploy:true) failed **409 "Project datatamjungdan already exists"** — the tool only creates a project, it cannot link an already-existing project to Git. `update_project` has no `gitRepository` field, and the connector exposes no delete-project or link-existing-project tool. Vercel docs point to `vercel git connect` (CLI) / dashboard for existing projects.
- **Fix (one dashboard step, ~1 min):** Vercel dashboard → project datatamjungdan → Settings → Git → Connect Git Repository → select **Dmin3/datatamjungdan**. After that, pushes to `main` auto-deploy. Alternative (not taken, destructive): delete the project and re-create it via `create_git_project`, which would lose the current deployment/domain assignment.
- Live site unaffected: verified 2026-12-10 23:33 KST — `/` 200, `/score` 200, `/detector` 200. Current production deployment is still the direct file deployment dpl_4hxGfyyhZcTKcVsrDuV7n2AtHrRq.

## What remains
1. **Vercel Git link — one dashboard step above.** After it, `main` pushes auto-deploy.
2. Live API batch (monthly GitHub Actions → static JSON) — not yet built; scores are examples until then.
3. Custom domain — not bought; currently on datatamjungdan.vercel.app.
