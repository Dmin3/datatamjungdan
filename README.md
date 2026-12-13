# 데이터탐정단

숨은 공공데이터(data.go.kr)로 만든 두 개의 지수. 정적 사이트, 무료 호스팅(Vercel).
라이브: https://datatamjungdan.vercel.app/

- **우리 동네 소멸 지수** (`detector.html`) — 사라지는 동네 탐지기. 학교·상가·집값 실측 12개 지역, 인구 신호는 아직 미반영.
- **우리 동네 수돗물 지수** (`project-water.html`) — 상수도 법정수질 실제 데이터. 2026-11 측정 5곳 평균 100점, 화성시 제외.
- 허브 홈 (`index.html`) — 지수 2개만 보여준다.
- 그 외 옛 프로젝트 페이지(탐정/예보/매칭, 내땅작물·갯벌·건물안전 등)는 2026-12-13 정리로 홈 리다이렉트 스텁이 됐다. 공유됐던 링크가 깨지지 않게 하기 위해서다.
- 공유: 모든 카드·페이지에 원클릭 공유 버튼 (navigator.share → 클립보드 복사 + "링크 복사됨" 토스트). Open Graph / Twitter 메타 태그 포함.
- 승인된 공공 API 13개. API 키는 페이지에 노출하지 않는다.

## 로컬에서 테스트하기 (배포 전 필수)

작업 방식: **로컬호스트에서 먼저 띄워 API를 붙이고 테스트한 뒤, 확인되면 배포한다.**
전체 GitHub 워크플로(5~10분)를 추측마다 돌리지 않는다.

```bash
cd data-detective-site
npm start            # http://localhost:4173  (PORT=3000 npm start 로 변경 가능)
```

- 소멸 지수: http://localhost:4173/detector
- 수돗물 지수: http://localhost:4173/project-water

의존성은 없다. Node 18+만 있으면 된다. `data/live/*.json`이 로컬에 없으면
페이지는 정적 표기(수돗물 100점 실제 데이터, 소멸 지수 평균 75점·인구 미반영)로
보이고, 실제 JSON이 있으면 `app.js`가 그 값으로 교체한다.

## API를 로컬에서 테스트하기

키는 코드/채팅에 넣지 않는다. 로컬 `.env` 파일에만 둔다 (`.gitignore` 처리됨).

```bash
cp .env.example .env   # .env를 열어 DATA_GO_KR_KEY(Decoding 키), SCHOOL_INFO_KEY 입력
npm run fetch-detector # 소멸 지수 수집기만 실행 -> data/live/detector.json 갱신
npm run fetch-water    # 수돗물 수집기만 실행
npm run fetch-live     # 전체 수집기 실행 (월간 배치와 동일)
```

- 키가 없으면 스크립트는 명확한 에러와 함께 종료 코드 2로 끝난다.
- `--only=detector,water` 처럼 일부 수집기만 골라 빠르게 파라미터를 검증할 수 있다.
- 로컬에서 만든 `data/live/*.json`은 테스트용이다. 운영 데이터는 GitHub Actions
  월간 배치가 만들며, 로컬 결과물을 그대로 커밋하지 않는다.

## 배포

main 브랜치에 푸시하면 Vercel이 자동 배포한다.
`.github/workflows/fetch-live-data.yml`은 월 1회(1일 12:00 KST) 실제 데이터를
수집해 `data/live/`에 커밋한다. 워크플로 파일은 GitHub 웹 UI에서만 수정한다
(Muse GitHub App에 workflows 권한이 없음).
