// 데이터탐정단 — 실제 공공데이터 월간 배치
// data.go.kr 승인 API를 서버에서 호출해 data/live/*.json 을 만든다.
// - API 키는 환경변수 DATA_GO_KR_KEY 로만 받는다 (Decoding 키 사용 — URLSearchParams가
//   한 번 인코딩하므로 Encoding 키를 쓰면 이중 인코딩돼 인증이 실패한다).
// - 키는 어떤 파일에도 쓰지 않는다. 이 스크립트는 키 값을 로그에 찍지 않는다.
// - data.go.kr 인증키는 계정당 1개(Decoding/Encoding 쌍)로, 승인된 모든 API에 공통 사용한다.
//   (My Page에서 키가 서비스별로 다르게 보이면 DATA_GO_KR_KEY_<서비스> 형태의
//   별도 시크릿을 쓰도록 확장할 것 — 현재는 단일 키를 전제로 한다.)
// - 각 API 호출은 try/catch로 감싸 실패해도 전체가 죽지 않고, 실패한 파일은
//   status:"error" + error 메시지를 담아 쓴다. 사이트는 error/누락 시 예시로 폴백한다.
// - 호출량은 월 1회 약 20회로, 개발계정 일 10,000회 한도 안에 충분히 들어간다.
// - 테스트용: DATA_GO_KR_API_BASE 환경변수로 베이스 URL을 바꿀 수 있다
//   (기본값 https://apis.data.go.kr). 로컬 목 서버로 파이프라인 검증용이다.
'use strict';

const fs = require('fs');
const path = require('path');

const API_BASE = process.env.DATA_GO_KR_API_BASE || 'https://apis.data.go.kr';
const KEY = process.env.DATA_GO_KR_KEY || '';
const OUT_DIR = path.join(__dirname, '..', 'data', 'live');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- tiny XML helpers (data.go.kr 응답은 <item>들의 평면 목록이다) ----
function parseXmlItems(xml) {
  const items = [];
  let blocks = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
  let tag = 'item';
  if (!blocks.length) { blocks = xml.match(/<row>[\s\S]*?<\/row>/g) || []; tag = 'row'; }
  for (const b of blocks) {
    const inner = b.replace(new RegExp(`^<${tag}>`), '').replace(new RegExp(`</${tag}>$`), '');
    const obj = {};
    const re = /<([A-Za-z0-9_\-]+)>([\s\S]*?)<\/\1>/g;
    let m;
    while ((m = re.exec(inner))) obj[m[1]] = m[2].trim();
    items.push(obj);
  }
  return items;
}
function xmlResultCode(xml) {
  const m = xml.match(/<resultCode>([^<]*)<\/resultCode>/);
  return m ? m[1].trim() : null;
}
function xmlTotalCount(xml) {
  const m = xml.match(/<totalCount>([^<]*)<\/totalCount>/);
  return m ? parseInt(m[1], 10) : null;
}

// ---- HTTP ----
async function fetchText(url, params, label) {
  const qs = new URLSearchParams({ serviceKey: KEY, ...params });
  const full = `${url}?${qs.toString()}`;
  const res = await fetch(full, { headers: { Accept: '*/*' } });
  const text = await res.text();
  if (!res.ok) throw new Error(`${label}: HTTP ${res.status}`);
  return text;
}
async function fetchJson(url, params, label) {
  const text = await fetchText(url, params, label);
  let data;
  try { data = JSON.parse(text); } catch (e) {
    // 일부 API(XML 전용)는 type=json을 줘도 XML을 돌려준다 — XML로 폴백 파싱한다.
    if (text.trimStart().startsWith('<')) {
      const code = xmlResultCode(text);
      if (code && normCode(code) !== '0') {
        throw new Error(`${label}: resultCode ${code}`);
      }
      return { items: parseXmlItems(text), totalCount: xmlTotalCount(text) };
    }
    throw new Error(`${label}: JSON 파싱 실패 (${String(text).slice(0, 120)})`);
  }
  const header = data?.response?.header || data?.header || {};
  const code = String(header.resultCode ?? header.resultcode ?? '00');
  if (normCode(code) !== '0') {
    throw new Error(`${label}: resultCode ${code} (${header.resultMsg || ''})`);
  }
  const body = data?.response?.body || data?.body || {};
  const items = body.items && typeof body.items === 'object'
    ? (Array.isArray(body.items.item) ? body.items.item : (body.items.item ? [body.items.item] : (Array.isArray(body.items) ? body.items : [])))
    : (Array.isArray(body.items) ? body.items : (Array.isArray(body.item) ? body.item : (body.item ? [body.item] : [])));
  return { items, totalCount: body.totalCount ?? items.length };
}
async function fetchXml(url, params, label) {
  const text = await fetchText(url, params, label);
  const code = xmlResultCode(text);
  if (code && normCode(code) !== '0') {
    throw new Error(`${label}: resultCode ${code}`);
  }
  return { items: parseXmlItems(text), totalCount: xmlTotalCount(text) };
}

// resultCode는 API마다 '00', '0', '000'으로 오므로 앞의 0을 떼고 비교한다.
// 단, '03' 같은 코드는 '3'이 돼 0이 아니므로 에러로 남는다.
function normCode(code) {
  const s = String(code).trim().replace(/^0+/, '');
  return s === '' ? '0' : s;
}

const num = (v) => {
  if (v === undefined || v === null || v === '') return null;
  const n = parseFloat(String(v).replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
};

// ---- 날짜 ----
function prevMonth() {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1, yyyymm: `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}` };
}
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

// ---- 점수 계산 (계산식은 공개, 기준은 법정 기준치) ----
// 수돗물: 100점에서 감점. 탁도 0.5 NTU, THMs 0.1 mg/L, 잔류염소 0.1~4.0 mg/L,
// pH 5.8~8.5, 납 0.01 mg/L, 경도 300 mg/L (먹는물 수질기준 근거).
function scoreWater(row) {
  let score = 100;
  const notes = [];
  const tc = (row.TC || '').trim();
  if (tc && tc !== '불검출') { score -= 40; notes.push(`총대장균군 ${tc}`); }
  const tu = num(row.TU);
  if (tu !== null && tu > 0.5) { score -= 15; notes.push(`탁도 ${tu} NTU (>0.5)`); }
  const thms = num(row.THMS);
  if (thms !== null && thms > 0.1) { score -= 15; notes.push(`총트리할로메탄 ${thms} mg/L (>0.1)`); }
  const rc = num(row.RC);
  if (rc !== null && (rc < 0.1 || rc > 4.0)) { score -= 10; notes.push(`잔류염소 ${rc} mg/L (기준 0.1~4.0)`); }
  const ph = num(row.PH);
  if (ph !== null && (ph < 5.8 || ph > 8.5)) { score -= 10; notes.push(`pH ${ph} (기준 5.8~8.5)`); }
  const pb = num(row.PB);
  if (pb !== null && pb > 0.01) { score -= 20; notes.push(`납 ${pb} mg/L (>0.01)`); }
  const hr = num(row.HR);
  if (hr !== null && hr > 300) { score -= 5; notes.push(`경도 ${hr} mg/L (>300)`); }
  return { score: Math.max(0, Math.min(100, score)), notes };
}
// 토양 건강도 (샘플 필지용): pH 5.5~6.5 만점, 유기물 20~30 g/kg 만점 구간, 인산 적정.
function scoreSoil(row) {
  let score = 100;
  const notes = [];
  const ph = num(row.acidity ?? row.ACIDITY);
  if (ph !== null) {
    if (ph < 5.0 || ph > 7.5) { score -= 20; notes.push(`산도(pH) ${ph}`); }
    else if (ph < 5.5 || ph > 6.5) { score -= 10; notes.push(`산도(pH) ${ph}`); }
  }
  const om = num(row.ormtCont ?? row.ORMT_CONT);
  if (om !== null && om < 20) { score -= 10; notes.push(`유기물 ${om} g/kg (<20)`); }
  const p2o5 = num(row.vdphdy ?? row.VDPHDY);
  if (p2o5 !== null && p2o5 > 1000) { score -= 10; notes.push(`유효인산 ${p2o5} mg/kg (과다)`); }
  return { score: Math.max(0, Math.min(100, score)), notes };
}
// 조석: 만조-간조 조위차(조차)가 클수록 갯벌 체류 위험이 커진다.
function scoreTide(rangeCm) {
  if (rangeCm === null) return { score: null, notes: ['조차 계산 불가'] };
  if (rangeCm <= 200) return { score: 85, notes: [`조차 ${rangeCm}cm — 완만`] };
  if (rangeCm <= 350) return { score: 70, notes: [`조차 ${rangeCm}cm — 보통`] };
  if (rangeCm <= 500) return { score: 55, notes: [`조차 ${rangeCm}cm — 큼`] };
  return { score: 40, notes: [`조차 ${rangeCm}cm — 매우 큼, 주의`] };
}
function median(arr) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

// ---- 각 API 수집 (샘플은 작게, 출처·파라미터를 파일에 기록) ----
const WATER_TARGETS = [
  { bsi: '경기도', sigun: '화성시' },
  { bsi: '경기도', sigun: '용인시' },
  { bsi: '경기도', sigun: '의정부시' },
  { bsi: '충청남도', sigun: '천안시' },
  { bsi: '경상북도', sigun: '영주시' },
  { bsi: '강원특별자치도', sigun: '태백시' },
];

async function findLatestWaterMonth() {
  // 법정수질은 월별 공표라 전월 데이터가 아직 없을 수 있다(공표 지연).
  // 문서 샘플 지역(의정부시)으로 최근 8개월을 거슬러 올라가며 데이터가 있는
  // 가장 최근 월을 찾는다. 없으면 전월을 그대로 쓴다(전 지역 no-data로 기록).
  const now = new Date();
  for (let back = 1; back <= 8; back++) {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const year = d.getFullYear(), month = d.getMonth() + 1;
    try {
      const { items } = await fetchJson(
        `${API_BASE}/B500001/qltWtrSvc/MonPurification`,
        { viewType: 'json', year: String(year), month: String(month).padStart(2, '0'), BSI: '경기도', SIGUN: '의정부시', numOfRows: '1', pageNo: '1' },
        '수돗물 공표월 탐색');
      if (items.length) return { year, month };
    } catch (_) { /* 다음 월로 */ }
    await sleep(300);
  }
  const p = prevMonth();
  return { year: p.year, month: p.month };
}

async function collectWater() {
  const { year, month } = await findLatestWaterMonth();
  const regions = [];
  for (const t of WATER_TARGETS) {
    await sleep(300);
    const { items } = await fetchJson(
      `${API_BASE}/B500001/qltWtrSvc/MonPurification`,
      { viewType: 'json', year: String(year), month: String(month).padStart(2, '0'), BSI: t.bsi, SIGUN: t.sigun, numOfRows: '10', pageNo: '1' },
      `수돗물 ${t.sigun}`);
    if (!items.length) { regions.push({ name: t.sigun, province: t.bsi, status: 'no-data' }); continue; }
    const row = items[0];
    const { score, notes } = scoreWater(row);
    regions.push({
      name: t.sigun, province: t.bsi, score, notes,
      plant: row.FCLT_NAM || null, sampledDate: row.COLL_DAT || null,
      measured: {
        residualChlorine: num(row.RC), turbidity: num(row.TU), hardness: num(row.HR),
        thms: num(row.THMS), ph: num(row.PH), lead: num(row.PB),
        totalColiform: row.TC || null,
      },
    });
  }
  const scored = regions.filter((r) => typeof r.score === 'number');
  return {
    file: 'water.json', project: 'water', projectName: '우리동네수돗물점수',
    source: '한국수자원공사_상수도법정수질정보 조회 서비스 (data.go.kr)',
    api: 'https://apis.data.go.kr/B500001/qltWtrSvc/MonPurification',
    period: { year, month },
    periodNote: '법정수질 월별 공표 지연 때문에 데이터가 있는 가장 최근 월을 사용한다. 해당 월에도 없는 지역은 no-data로 표기한다.',
    averageScore: scored.length ? Math.round(scored.reduce((a, r) => a + r.score, 0) / scored.length) : null,
    regions,
  };
}

async function collectAlgae() {
  // 조류경보제는 XML 전용, 지점코드(ptNoList)+연·월이 필수다. 지점 코드 목록은
  // 참고문서 xlsx에 있어 v1에서는 문서 샘플 지점(3012A07) 1곳만 조회해 원본을 저장하고,
  // 어떤 지역 점수에도 쓰지 않는다.
  const d = new Date();
  const { items } = await fetchXml(
    `${API_BASE}/1480523/nieragainstalgae/algaePreMeasure`,
    { pageNo: '1', numOfRows: '10', resultType: 'XML', ptNoList: '3012A07', wmyrList: String(d.getFullYear()), wmodList: String(d.getMonth() + 1).padStart(2, '0') },
    '조류경보제');
  return {
    file: 'algae.json', project: 'water', projectName: '우리동네수돗물점수(조류경보 보조)',
    source: '기후에너지환경부 국립환경과학원_조류경보제 조회서비스 (data.go.kr)',
    api: 'https://apis.data.go.kr/1480523/nieragainstalgae/algaePreMeasure',
    note: '샘플 지점(문서 샘플 코드 3012A07) 원본만 저장. 지역 점수에는 미반영 — 지점 코드 목록 확보 후 v2에서 지역 매핑.',
    sampleStation: '3012A07', items: items.slice(0, 10),
  };
}

async function collectTide() {
  const reqDate = todayStr();
  const hl = await fetchJson(
    `${API_BASE}/1192136/tideFcstHghLw/GetTideFcstHghLwApiService`,
    { type: 'json', obsCode: 'DT_0018', reqDate, numOfRows: '10', pageNo: '1' },
    '조석예보(고·저조)');
  const levels = hl.items.map((it) => num(it.hl ?? it.tideLevel ?? it.predTideLvl ?? it.tideLvl)).filter((v) => v !== null);
  const range = levels.length >= 2 ? Math.round(Math.max(...levels) - Math.min(...levels)) : null;
  const { score, notes } = scoreTide(range);
  await sleep(300);
  const obs = await fetchJson(
    `${API_BASE}/1192136/dtRecent/GetDTRecentApiService`,
    { type: 'json', obsCode: 'DT_0018', reqDate, min: '60', numOfRows: '10', pageNo: '1' },
    '조위관측소 최신 관측데이터');
  return {
    file: 'tidal.json', project: 'tidal', projectName: '갯벌안전점수',
    source: '해양수산부 국립해양조사원_조석예보(고·저조) + 조위관측소 최신 관측데이터 (data.go.kr)',
    api: 'https://apis.data.go.kr/1192136/tideFcstHghLw/GetTideFcstHghLwApiService',
    note: '샘플 예보지점 DT_0018(문서 샘플 코드) 기준. 지점 코드 목록 확보 후 v2에서 갯벌별 지점으로 확장.',
    date: reqDate, station: 'DT_0018', tideRangeCm: range, score, notes,
    highLow: hl.items.slice(0, 6), latestObservation: obs.items[0] || null,
  };
}

async function collectSoil() {
  // 팜맵 토양검정은 XML 전용에 가깝다(type=json을 줘도 XML이 오고,
  // 데이터가 없는 좌표/연도에는 resultCode 3(NODATA)이 온다).
  // 문서 샘플 좌표로 연도를 거슬러 올라가며 데이터가 있는 해를 찾는다.
  const nowYear = new Date().getFullYear();
  const coords = [
    { x: '986405', y: '1896178', label: '문서 샘플 좌표' },
    { x: '962619', y: '1859606', label: '팜맵 문서 샘플 좌표 2' },
  ];
  let farm = null, farmAttempt = null;
  outer:
  for (const c of coords) {
    const years = [null, nowYear - 1, nowYear - 2, nowYear - 3, nowYear - 4, nowYear - 5];
    for (const y of years) {
      await sleep(300);
      const params = { type: 'xml', positionX: c.x, positionY: c.y, numOfRows: '10', pageNo: '1' };
      if (y) params.year = String(y);
      try {
        const res = await fetchXml(
          `${API_BASE}/B552895/rest/farmmap/getFarmmapSoilAnalysisService/getCoordinateBasedSoilAnalsInfo`,
          params, '팜맵 토양검정');
        if (res.items.length) { farm = res; farmAttempt = { ...c, year: y || '미지정' }; break outer; }
      } catch (e) {
        farmAttempt = { ...c, year: y || '미지정', lastError: String(e.message) };
        // resultCode 3 = 해당 좌표/연도에 데이터 없음 — 다음 연도/좌표로 계속
        continue;
      }
    }
  }
  if (!farm || !farm.items.length) {
    throw new Error(`팜맵 토양검정: 시도한 좌표/연도에 데이터 없음 (마지막 시도: ${JSON.stringify(farmAttempt)})`);
  }
  // 토양검정 V2는 보조다. 실패하거나 빈 결과여도 팜맵만으로 점수를 낸다.
  let v2 = { items: [] };
  try {
    await sleep(300);
    v2 = await fetchXml(
      `${API_BASE}/1390802/SoilEnviron/SoilExam/V2/getSoilExam`,
      { PNU_CD: '5115034022100750001' },
      '토양검정 화학성 V2');
  } catch (_) { v2 = { items: [] }; }
  const row = { ...(farm.items[0] || {}), ...(v2.items[0] || {}) };
  const { score, notes } = scoreSoil(row);
  return {
    file: 'soil.json', project: 'soil', projectName: '내땅작물점수',
    source: '농림수산식품교육문화정보원_팜맵기반 토양검정 + 농촌진흥청_토양검정 화학성 V2 (data.go.kr)',
    api: 'https://apis.data.go.kr/B552895/rest/farmmap/getFarmmapSoilAnalysisService/getCoordinateBasedSoilAnalsInfo',
    note: '샘플 필지(문서 샘플 좌표) 기준 토양 건강도. 데이터가 있는 가장 최근 연도를 사용한다. 지역별 점수는 필지 목록(PNU) 확보 후 v2에서 확장.',
    sampleParcel: { coordinate: [Number(farmAttempt.x), Number(farmAttempt.y)], year: farmAttempt.year, pnu: '5115034022100750001', soilV2Used: v2.items.length > 0 },
    score, notes,
    measured: {
      ph: num(row.acidity), organicMatter: num(row.ormtCont), availablePhosphate: num(row.vdphdy),
      potassium: num(row.rlfzKlusq), sampleYear: row.pickYr || row.stDe || null,
    },
    raw: { farmmap: farm.items[0] || null, soilV2: v2.items[0] || null },
  };
}

async function collectPrice() {
  const now = new Date();
  const end = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const start = new Date(now.getTime() - 6 * 86400000);
  const startStr = `${start.getFullYear()}${String(start.getMonth() + 1).padStart(2, '0')}${String(start.getDate()).padStart(2, '0')}`;
  const { items } = await fetchJson(
    `${API_BASE}/B552845/perRegion/price`,
    { returnType: 'json', 'cond[exmn_ymd::GTE]': startStr, 'cond[exmn_ymd::LTE]': end, 'cond[sgg_cd::EQ]': '1101', 'cond[item_cd::EQ]': '111', numOfRows: '100', pageNo: '1' },
    '지역별 도·소매가격');
  const prices = items.map((it) => {
    const keys = Object.keys(it);
    const avgKey = keys.find((k) => /avg/i.test(k)) || keys.find((k) => /prc/i.test(k));
    return avgKey ? num(it[avgKey]) : null;
  }).filter((v) => v !== null);
  return {
    file: 'price.json', project: 'cart', projectName: '장바구니예보(가격 원본)',
    source: '한국농수산식품유통공사_지역별 품목별 도·소매가격정보 (data.go.kr)',
    api: 'https://apis.data.go.kr/B552845/perRegion/price',
    note: '샘플: 종로구(sgg 1101) 품목코드 111, 최근 7일. 품목 코드표 확보 후 v2에서 품목별 확장.',
    period: { from: startStr, to: end }, region: '1101', itemCode: '111',
    count: items.length, averagePrice: prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : null,
    minPrice: prices.length ? Math.min(...prices) : null, maxPrice: prices.length ? Math.max(...prices) : null,
    items: items.slice(0, 20),
  };
}

async function collectFire() {
  const { yyyymm } = prevMonth();
  const { items, totalCount } = await fetchJson(
    `${API_BASE}/1661000/EmergencyStatisticsService/getTrafficAccidentEmgActStats`,
    { resultType: 'json', sidoHqOgidNm: '인천소방본부', rcptYm: yyyymm, numOfRows: '100', pageNo: '1' },
    '구급통계');
  const dispatches = items.reduce((a, it) => a + (num(it.gutCo) || 0), 0);
  const transfers = items.reduce((a, it) => a + (num(it.trnfCo) || 0), 0);
  return {
    file: 'fire.json', project: 'tidal', projectName: '갯벌·건물안전점수(구급통계 보조)',
    source: '소방청_구급통계서비스 (data.go.kr)',
    api: 'https://apis.data.go.kr/1661000/EmergencyStatisticsService/getTrafficAccidentEmgActStats',
    note: '샘플: 인천소방본부, 교통사고 구급통계 오퍼레이션. 시도본부별 전체 집계는 v2에서 확장.',
    period: yyyymm, headquarters: '인천소방본부', totalCount,
    dispatches, transfers, itemCount: items.length,
  };
}

async function collectBuilding() {
  const { items, totalCount } = await fetchJson(
    `${API_BASE}/1613000/BldRgstHubService/getBrTitleInfo`,
    { sigunguCd: '11680', bjdongCd: '10300', bun: '0012', ji: '0000', _type: 'json', numOfRows: '10', pageNo: '1' },
    '건축물대장');
  return {
    file: 'building.json', project: 'building', projectName: '건물안전점수',
    source: '국토교통부_건축HUB_건축물대장정보 서비스 (data.go.kr)',
    api: 'https://apis.data.go.kr/1613000/BldRgstHubService/getBrTitleInfo',
    note: '샘플 필지(강남구 11680/10300, 번지 0012) 표제부 원본. 건물 단위 점수는 주소→지번 매핑 후 v2에서 확장.',
    sampleParcel: { sigunguCd: '11680', bjdongCd: '10300', bun: '0012', ji: '0000' },
    totalCount, record: items[0] || null,
  };
}

async function collectPopulation() {
  const { items, totalCount } = await fetchXml(
    `${API_BASE}/1741000/RegistrationPopulationByRegion/getRegistrationPopulationByRegion`,
    { pageNo: '1', numOfRows: '100' },
    '주민등록인구');
  return {
    file: 'population.json', project: 'detector', projectName: '사라지는 동네 탐지기(인구 원본)',
    source: '행정안전부_통계연보_지역별 주민등록인구 (data.go.kr)',
    api: 'https://apis.data.go.kr/1741000/RegistrationPopulationByRegion/getRegistrationPopulationByRegion',
    note: '통계연보 기준 시도 단위 연말 인구. 시·군·구 월별 인구는 이 API에 없어 탐지기 지역 점수에는 직접 쓰지 않고 원본만 저장.',
    totalCount, rows: items.slice(0, 100),
  };
}

async function collectCommercial() {
  const { items, totalCount } = await fetchJson(
    `${API_BASE}/B553077/api/open/sdsc2/storeListInRadius`,
    { type: 'json', cx: '127.027621', cy: '37.497942', radius: '500', numOfRows: '100', pageNo: '1' },
    '상가(상권)정보');
  const byIndustry = {};
  for (const it of items) {
    const k = it.indsMclsNm || it.indsLclsNm || '기타';
    byIndustry[k] = (byIndustry[k] || 0) + 1;
  }
  return {
    file: 'commercial.json', project: 'detector', projectName: '사라지는 동네 탐지기(상가 원본)',
    source: '소상공인시장진흥공단_상가(상권)정보_API (data.go.kr)',
    api: 'https://apis.data.go.kr/B553077/api/open/sdsc2/storeListInRadius',
    note: '샘플: 강남역 반경 500m 상가. 지역별 상가 수는 행정동 단위 조회(storeListInDong)로 v2에서 확장.',
    sampleLocation: { name: '강남역', cx: 127.027621, cy: 37.497942, radiusM: 500 },
    totalCount, storeCount: items.length, byIndustry,
  };
}

async function collectApt() {
  // 아파트 실거래가 API는 XML 전용이다(type=json을 줘도 XML이 온다).
  // XML로 받아 파싱하고, 거래금액 필드는 영문(dealAmount)/한글(거래금액) 둘 다 받는다.
  const { yyyymm } = prevMonth();
  const { items, totalCount } = await fetchXml(
    `${API_BASE}/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade`,
    { LAWD_CD: '11680', DEAL_YMD: yyyymm, numOfRows: '100', pageNo: '1' },
    '아파트 매매 실거래가');
  const amounts = items.map((it) => num(it.dealAmount ?? it['거래금액'])).filter((v) => v !== null);
  return {
    file: 'apt.json', project: 'detector', projectName: '사라지는 동네 탐지기(집값 원본)',
    source: '국토교통부_아파트 매매 실거래가 자료 (data.go.kr)',
    api: 'https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade',
    note: '샘플: 강남구(11680) 전월 거래. 금액 단위는 만원. 지역별 집값 신호는 법정동 코드 목록으로 v2에서 확장.',
    period: yyyymm, region: '11680', totalCount,
    dealCount: items.length,
    medianDealAmountManwon: median(amounts),
    averageDealAmountManwon: amounts.length ? Math.round(amounts.reduce((a, b) => a + b, 0) / amounts.length) : null,
    minDealAmountManwon: amounts.length ? Math.min(...amounts) : null,
    maxDealAmountManwon: amounts.length ? Math.max(...amounts) : null,
  };
}

const COLLECTORS = [
  collectWater, collectAlgae, collectTide, collectSoil, collectPrice,
  collectFire, collectBuilding, collectPopulation, collectCommercial, collectApt,
];

async function main() {
  if (!KEY) {
    console.error('ERROR: DATA_GO_KR_KEY 환경변수가 없습니다. GitHub Secrets에 data.go.kr Decoding 키를 DATA_GO_KR_KEY로 등록하고 다시 실행하세요.');
    process.exit(2);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const updatedAt = new Date().toISOString();
  const manifest = { updatedAt, source: 'data.go.kr', files: {} };
  let waterLive = false;
  for (const collect of COLLECTORS) {
    const label = collect.name;
    try {
      const data = await collect();
      const out = { updatedAt, status: 'live', ...data };
      fs.writeFileSync(path.join(OUT_DIR, data.file), JSON.stringify(out, null, 2) + '\n');
      manifest.files[data.file] = { status: 'live', project: data.project, updatedAt };
      if (data.file === 'water.json') waterLive = true;
      console.log(`OK ${data.file} (${data.project})`);
    } catch (e) {
      const file = `${label.replace('collect', '').toLowerCase()}.json`;
      const msg = String(e && e.message ? e.message : e).replace(KEY, '[KEY]');
      console.error(`FAIL ${file}: ${msg}`);
      const out = { updatedAt, status: 'error', error: msg, project: file.replace('.json', '') };
      try { fs.writeFileSync(path.join(OUT_DIR, file), JSON.stringify(out, null, 2) + '\n'); } catch (_) {}
      manifest.files[file] = { status: 'error', error: msg, updatedAt };
    }
    await sleep(300);
  }
  fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`DONE updatedAt=${updatedAt} waterLive=${waterLive}`);
  if (!waterLive) { console.error('ERROR: 수돗물 점수가 live가 아니므로 종료 코드 1'); process.exit(1); }
}

if (require.main === module) main();

module.exports = { scoreWater, scoreSoil, scoreTide, median, parseXmlItems, num, findLatestWaterMonth };
