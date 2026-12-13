// 인구 API 파서 로컬 단위 테스트 — 키 없이, 캡처된 원시응답 구조를 본뜬
// 픽스처로 검증한다. 실행: npm test  (또는 node scripts/test-pop-parser.js)
//
// 픽스처 근거 (run #15, 2026-12-13 detector.json 에러 원시응답):
// - 봉투 {"Response":{"head":{"resultCode":"0","totalCount":"120",...},
//   "items":{"item":[...]}}} — Response 대문자. 기존 파서가 못 읽어
//   "응답 행 없음 totalCount=0"이 됐다.
// - lv3-real: totalCount 120, 첫 행 새솔동 totNmprCnt 27171 (읍면동 행)
// - lv2-real: totalCount 55, totNmprCnt 1186468, stdgNm "" (시군구 집계 행)
// - lv6-gu(패딩 코드): totalCount 1, totNmprCnt 1002350
'use strict';

const {
  parseJsonEnvelope, aggregateMonthlyPop, regionTotalFromAgg,
  validRegionTotal, DETECTOR_REGIONS, monthlyPopRowFields,
} = require('./fetch-live-data.js');

let failures = 0;
function check(name, cond, detail = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  if (!cond) failures++;
}
const hwaseong = DETECTOR_REGIONS[0];

// --- 픽스처 1: lv3-real (대문자 Response, 읍면동 120행) ---
const guPrefixes = ['41591', '41593', '41595', '41597']; // 화성 만세·효행·병점·동탄구
const lv3Rows = [{ statsYm: '202611', stdgCd: '4159110100', admmCd: '4159110100', ctpvNm: '경기도', sggNm: '만세구', stdgNm: '새솔동', totNmprCnt: '27171' }];
for (let i = 1; i < 120; i++) {
  const gu = guPrefixes[i % 4];
  lv3Rows.push({
    statsYm: '202611', stdgCd: `${gu}${String(100 + i)}00`, admmCd: `${gu}${String(100 + i)}00`,
    ctpvNm: '경기도', sggNm: '화성시', stdgNm: `동${i}`, totNmprCnt: String(8000 + i),
  });
}
const lv3Sum = lv3Rows.reduce((a, r) => a + Number(r.totNmprCnt), 0);
const lv3 = parseJsonEnvelope({
  Response: {
    head: { resultCode: '0', resultMsg: 'NORMAL SERVICE', totalCount: '120', numOfRows: '100', pageNo: '1' },
    items: { item: lv3Rows.slice(0, 100) }, // 1페이지 100행, totalCount 120
  },
});
check('lv3 대문자 Response 봉투: 행 추출', lv3.items.length === 100, `${lv3.items.length}행`);
check('lv3 head.totalCount 읽기', lv3.totalCount === 120, `totalCount=${lv3.totalCount}`);
check('lv3 resultCode 0', lv3.resultCode === '0');
check('lv3 첫 행 새솔동 27171', monthlyPopRowFields(lv3.items[0]).total === 27171
  && monthlyPopRowFields(lv3.items[0]).stdgName === '새솔동');
const lv3Agg = aggregateMonthlyPop(lv3Rows); // 2페이지까지 모은 120행 전체
const lv3Hit = regionTotalFromAgg(lv3Agg, hwaseong);
check('lv3 읍면동 합산 = 화성 합계', lv3Hit && lv3Hit.value === lv3Sum, `${lv3Hit && lv3Hit.value} (기대 ${lv3Sum})`);
check('lv3 합계 검증 범위 통과', validRegionTotal(lv3Hit.value));

// --- 픽스처 2: lv2-real (경기도 시군구 집계 55행) ---
const lv2Rows = [
  { statsYm: '202611', stdgCd: '4111000000', admmCd: '4111000000', ctpvNm: '경기도', sggNm: '수원시', stdgNm: '', totNmprCnt: '1186468' },
  // 화성 4개 구 집계 행 (합계 1,002,350 = lv6-gu 실측과 맞춤)
  { statsYm: '202611', stdgCd: '4159100000', admmCd: '4159100000', ctpvNm: '경기도', sggNm: '만세구', stdgNm: '', totNmprCnt: '250000' },
  { statsYm: '202611', stdgCd: '4159300000', admmCd: '4159300000', ctpvNm: '경기도', sggNm: '효행구', stdgNm: '', totNmprCnt: '200000' },
  { statsYm: '202611', stdgCd: '4159500000', admmCd: '4159500000', ctpvNm: '경기도', sggNm: '병점구', stdgNm: '', totNmprCnt: '252350' },
  { statsYm: '202611', stdgCd: '4159700000', admmCd: '4159700000', ctpvNm: '경기도', sggNm: '동탄구', stdgNm: '', totNmprCnt: '300000' },
];
for (let i = lv2Rows.length; i < 55; i++) {
  lv2Rows.push({ statsYm: '202611', stdgCd: `41${String(100 + i)}00000`, admmCd: `41${String(100 + i)}00000`, ctpvNm: '경기도', sggNm: `시군${i}`, stdgNm: '', totNmprCnt: '100000' });
}
const lv2 = parseJsonEnvelope({
  Response: { head: { resultCode: '0', totalCount: '55' }, items: { item: lv2Rows } },
});
check('lv2 행 55개 / totalCount 55', lv2.items.length === 55 && lv2.totalCount === 55);
const lv2Hit = regionTotalFromAgg(aggregateMonthlyPop(lv2.items), hwaseong);
check('lv2 화성 4구 집계 합산', lv2Hit && lv2Hit.value === 1002350, `${lv2Hit && lv2Hit.value}`);
check('lv2 합계 검증 범위 통과', validRegionTotal(lv2Hit.value));

// --- 픽스처 3: lv6-gu 패딩 코드 (1행, 화성 전체) ---
const lv6gu = parseJsonEnvelope({
  Response: {
    head: { resultCode: '0', totalCount: '1' },
    items: { item: [{ statsYm: '202611', stdgCd: '4159000000', admmCd: '4159000000', ctpvNm: '경기도', sggNm: '화성시', stdgNm: '', totNmprCnt: '1002350' }] },
  },
});
const lv6Hit = regionTotalFromAgg(aggregateMonthlyPop(lv6gu.items), hwaseong);
check('lv6-gu 1행 매칭 (구 코드 폴백)', lv6Hit && lv6Hit.value === 1002350, `${lv6Hit && lv6Hit.value}`);

// --- 픽스처 4: lv6-real 매칭 실패 재현 — admmCd 비고 sggNm이 구 이름 ---
const lv6realRow = { statsYm: '202611', stdgCd: '4159110100', admmCd: '', ctpvNm: '경기도', sggNm: '만세구', stdgNm: '', totNmprCnt: '250000' };
const lv6realHit = regionTotalFromAgg(aggregateMonthlyPop([lv6realRow]), hwaseong);
check('lv6-real admmCd 없음 → stdgCd 폴백 매칭', lv6realHit && lv6realHit.value === 250000,
  `${lv6realHit && lv6realHit.value}`);

// --- 픽스처 5: 표준 소문자 봉투 회귀 ---
const std = parseJsonEnvelope({
  response: {
    header: { resultCode: '00', resultMsg: 'NORMAL SERVICE' },
    body: { items: { item: [{ a: 1 }, { a: 2 }] }, totalCount: 2 },
  },
});
check('표준 봉투 회귀', std.items.length === 2 && std.totalCount === 2 && std.resultCode === '00');

// --- 픽스처 6: 대문자 봉투의 resultCode 3 (NODATA)도 읽힌다 ---
const nodata = parseJsonEnvelope({
  Response: { head: { resultCode: '3', resultMsg: 'NODATA_ERROR', totalCount: '0' }, items: { item: [] } },
});
check('대문자 봉투 resultCode 3 감지', nodata.resultCode === '3' && nodata.items.length === 0 && nodata.totalCount === 0);

// --- 픽스처 7: item이 단일 객체인 경우 ---
const single = parseJsonEnvelope({
  Response: { head: { resultCode: '0', totalCount: '1' }, items: { item: { totNmprCnt: '9000' } } },
});
check('item 단일 객체', single.items.length === 1 && single.totalCount === 1);

console.log(failures ? `\n${failures}개 실패` : '\n전부 통과');
process.exit(failures ? 1 : 0);
