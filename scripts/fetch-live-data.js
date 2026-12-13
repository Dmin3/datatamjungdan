// 데이터탐정단 — 실제 공공데이터 월간 배치
// data.go.kr 승인 API를 서버에서 호출해 data/live/*.json 을 만든다.
// - API 키는 환경변수 DATA_GO_KR_KEY 로만 받는다 (Decoding 키 사용 — URLSearchParams가
//   한 번 인코딩하므로 Encoding 키를 쓰면 이중 인코딩돼 인증이 실패한다).
// - 키는 어떤 파일에도 쓰지 않는다. 이 스크립트는 키 값을 로그에 찍지 않는다.
// - data.go.kr 인증키는 계정당 1개(Decoding/Encoding 쌍)로, 승인된 모든 API에 공통 사용한다.
//   (My Page에서 키가 서비스별로 다르게 보이면 DATA_GO_KR_KEY_<서비스> 형태의
//   별도 시크릿을 쓰도록 확장할 것 — 현재는 단일 키를 전제로 한다.)
// - 각 API 호출은 try/catch로 감싸 실패해도 전체가 죽지 않는다. 수집이
//   실패하면 이전 live 파일을 보존하고(에러 스텁으로 덮지 않는다,
//   run #13 교훈) 이전 live가 없을 때만 status:"error" 스텁을 쓴다.
//   사이트는 error/누락 시 예시로 폴백한다.
// - 호출량은 월 1회 약 20회로, 개발계정 일 10,000회 한도 안에 충분히 들어간다.
// - 로컬 테스트: .env에 DATA_GO_KR_KEY/SCHOOL_INFO_KEY를 넣고
//   `npm run fetch-detector` 처럼 --only로 일부 수집기만 빠르게 돌린다.
//   배포 전 로컬에서 먼저 검증하고, 확인된 뒤에만 전체 워크플로를 돌린다.
// - 테스트용: DATA_GO_KR_API_BASE 환경변수로 베이스 URL을 바꿀 수 있다
//   (기본값 https://apis.data.go.kr). 로컬 목 서버로 파이프라인 검증용이다.
'use strict';

const fs = require('fs');
const path = require('path');

// 로컬 테스트용 .env 로더 (의존성 없음). GitHub Actions에서는 Secrets가
// 환경변수로 들어오므로 .env가 없어도 된다. 이미 설정된 환경변수는 덮지 않는다.
// .env는 .gitignore 처리돼 있으며, 키 값은 로그에 찍지 않는다.
(function loadDotEnv() {
  try {
    const envPath = path.join(__dirname, '..', '.env');
    if (!fs.existsSync(envPath)) return;
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!m || line.trim().startsWith('#')) continue;
      const value = m[2].replace(/^["']|["']$/g, '');
      if (value && !process.env[m[1]]) process.env[m[1]] = value;
    }
  } catch (e) { /* .env 읽기 실패는 무시 — 키 없으면 main에서 명확히 종료한다 */ }
})();

const API_BASE = process.env.DATA_GO_KR_API_BASE || 'https://apis.data.go.kr';
const KEY = process.env.DATA_GO_KR_KEY || '';
// 학교알리미 키는 data.go.kr 키와 별개다 (schoolinfo.go.kr에서 발급).
// 없으면 학교 신호는 'pending'으로 두고 나머지 신호만으로 점수를 낸다.
const SCHOOL_KEY = process.env.SCHOOL_INFO_KEY || '';
const SCHOOL_BASE = process.env.SCHOOLINFO_API_BASE || 'https://www.schoolinfo.go.kr';
const OUT_DIR = path.join(__dirname, '..', 'data', 'live');

// ---- 타임아웃 (2026-12-11, run #7 행(hang) 대응) ----
// run #7(2026-12-11 13:37 KST, 커밋 b1b2501)이 25분 넘게 In progress로
// 멈췄다. 로그는 "OK apt.json (detector)" 이후 20분 넘게 진척이 없었고,
// 스크립트에 fetch 타임아웃이 없어 응답 없는 호출에 영원히 걸려 있었다.
// 그래서 모든 HTTP 요청에 20초 타임아웃을 건다. 타임아웃은 그 수집기
// 하나만 error로 만들고, 다른 수집기는 계속 돈다. 재시도는 최대 1회
// (초기 1회 + 재시도 1회), 백오프는 1초로 고정한다 — 한 신호가
// 재시도·백오프로 수 분을 먹는 일을 막기 위해서다. 여기에 더해
// 수집기 하나당 5분 상한(Promise.race)을 main()에서 걸어, 어떤
// 수집기든 5분을 넘기면 error로 기록하고 다음 수집기로 넘어간다.
const FETCH_TIMEOUT_MS = 20000;
// 수돗물 전용 타임아웃 60초 (run #12, 2026-12-13): water.json이 20초
// 타임아웃으로 실패해 스크립트가 종료 코드 1로 끝나 워크플로 전체가
// FAILURE로 표시됐다(detector.json은 커밋됐으나). 인구와 마찬가지로
// 느린 제공처 한 곳이 배치 전체를 실패로 만들지 않게 60초를 준다.
// 수돗물이 live가 아니면 종료 코드 1인 게이트 자체는 유지한다 —
// 그건 의도된 품질 게이트이고, 이번 실패는 타임아웃이 짧았던 것이다.
const WATER_TIMEOUT_MS = 60000;
// ⚠️ run #13 (2026-12-13 22:07 KST, 5m54s, 워크플로 Success, 커밋 a3842eb):
// 탐지기 수집기가 5분 상한을 넘겨, 이전의 정상 detector.json(평균 75점,
// 학교·상가·집값 live)이 6줄짜리 error 스텁으로 덮였다. 그래서 두 가지를
// 바꿨다. (1) 수집 실패 시 이전 live 파일을 절대 에러 스텁으로 덮지 않는다
// (아래 writeCollectorFailure — 이전 live가 있으면 그대로 보존하고
// lastError/lastAttemptAt만 덧붙인다). (2) 탐지기 수집기 상한을 10분으로
// 늘리고(워크플로 파일에 timeout-minutes가 없어 GitHub 기본값 360분이므로
// 워크플로 쪽 제약은 아니다), 인구 프로브를 병렬화해 예산 안에 넣는다.
// 다른 수집기는 5분 상한을 유지한다.
const COLLECTOR_TIMEOUT_MS = 5 * 60 * 1000;
const DETECTOR_COLLECTOR_TIMEOUT_MS = Number(process.env.DETECTOR_COLLECTOR_TIMEOUT_MS) || 10 * 60 * 1000;
const MAX_FETCH_ATTEMPTS = 2; // 초기 1회 + 재시도 1회
const RETRY_BACKOFF_MS = 1000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function isTimeoutError(e) {
  return Boolean(e && (e.name === 'AbortError' || /요청 시간 초과/.test(String(e.message || ''))));
}

// 모든 fetch는 이 함수를 통한다. 기본 20초 안에 응답이 없으면 AbortController로
// 끊고, 타임아웃임을 알 수 있는 에러를 던진다. timeoutMs를 주면 그 값을 쓴다
// (시군구 월별 인구처럼 제공처가 느린 호출 전용 — run #11에서 lv=3이 20초에
// 타임아웃돼, 인구 조회는 60초를 쓴다).
async function fetchWithTimeout(url, options = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (e) {
    if (e && e.name === 'AbortError') {
      const err = new Error(`요청 시간 초과 (${timeoutMs / 1000}초)`);
      err.name = 'TimeoutError';
      throw err;
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// ---- tiny XML helpers (data.go.kr 응답은 <item>들의 평면 목록이다) ----
// 일부 API는 <item>이 아닌 태그로 반복 레코드를 돌려주거나, 태그에 속성이
// 붙어 있다. 그래서 속성 허용 + 가장 많이 반복되는 태그를 레코드로 삼는
// 일반 폴백까지 둔다.
function parseXmlItems(xml) {
  // 게이트웨이 오류 봉투는 데이터가 아니므로 레코드를 만들지 않는다.
  if (xmlGatewayError(xml)) return [];
  const strip = xml.replace(/<\?xml[^?]*\?>/g, '');
  const body = (strip.match(/<body[^>]*>([\s\S]*)<\/body>/i) || [null, strip])[1];
  const itemsArea = (body.match(/<items[^>]*>([\s\S]*)<\/items>/i) || [null, body])[1];
  let blocks = itemsArea.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) || [];
  let tag = 'item';
  if (!blocks.length) { blocks = itemsArea.match(/<row\b[^>]*>[\s\S]*?<\/row>/gi) || []; tag = 'row'; }
  if (blocks.length) return blocks.map((b) => parseXmlBlock(b, tag));
  // 일반 폴백: items 영역 안에서 가장 자주 반복되는 태그를 레코드로 삼는다.
  // (게이트웨이 오류 봉투 <cmmMsgHeader> 등은 레코드가 아니므로 제외한다.)
  const counts = {};
  const tagRe = /<([A-Za-z][\w.\-:]*)(\s[^>]*)?>/g;
  let m;
  while ((m = tagRe.exec(itemsArea))) {
    const t = m[1];
    if (/^(items|body|response|header|head|RESULT|resultCode|resultMsg|totalCount|numOfRows|pageNo|cmmMsgHeader|errMsg|returnAuthMsg|returnReasonCode|OpenAPI_ServiceResponse)$/i.test(t)) continue;
    counts[t] = (counts[t] || 0) + 1;
  }
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (!best || best[1] < 1) return [];
  const recTag = best[0];
  const recs = itemsArea.match(new RegExp(`<${recTag}\\b[^>]*>[\\s\\S]*?<\\/${recTag}>`, 'gi')) || [];
  return recs.map((b) => parseXmlBlock(b, recTag));
}
function parseXmlBlock(block, tag) {
  const inner = block.replace(new RegExp(`^<${tag}\\b[^>]*>`, 'i'), '').replace(new RegExp(`</${tag}>$`, 'i'), '');
  const obj = {};
  const re = /<([A-Za-z0-9_\-가-힣]+)>([\s\S]*?)<\/\1>/g;
  let m;
  while ((m = re.exec(inner))) {
    const v = m[2].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
    if (!(m[1] in obj)) obj[m[1]] = v;
  }
  return obj;
}
function xmlResultCode(xml) {
  const m = xml.match(/<resultCode>([^<]*)<\/resultCode>/);
  return m ? m[1].trim() : null;
}
function xmlTotalCount(xml) {
  const m = xml.match(/<totalCount>([^<]*)<\/totalCount>/);
  return m ? parseInt(m[1], 10) : null;
}
// data.go.kr 게이트웨이 오류 봉투:
// <OpenAPI_ServiceResponse><cmmMsgHeader><errMsg>HTTP_ERROR</errMsg>
// <returnAuthMsg>...</returnAuthMsg><returnReasonCode>04</returnReasonCode>
// </cmmMsgHeader></OpenAPI_ServiceResponse>
// 정상 응답과 구조가 달라, 검사하지 않으면 파서가 봉투를 데이터 행으로
// 오인한다(실제 운영에서 인구 API가 이렇게 '성공'으로 기록된 것이 버그였다).
// 04 HTTP_ERROR = "허용되지 않은 HTTP 요청이거나 기관 API 응답 처리 실패".
function xmlGatewayError(xml) {
  const header = xml.match(/<cmmMsgHeader>([\s\S]*?)<\/cmmMsgHeader>/);
  if (!header) return null;
  const pick = (tag) => {
    const m = header[1].match(new RegExp(`<${tag}>([^<]*)</${tag}>`));
    return m ? m[1].trim() : '';
  };
  const code = pick('returnReasonCode');
  const err = pick('errMsg');
  const msg = pick('returnAuthMsg');
  return `${err || 'GATEWAY_ERROR'} (returnReasonCode ${code || '?'})${msg ? `: ${msg}` : ''}`;
}
// 학교알리미 성공 코드: "success" 문자열(또는 "00"/"0"/"000").
function isSchoolSuccessCode(code) {
  const s = String(code ?? '').trim().toLowerCase();
  if (!s) return false;
  return s === 'success' || normCode(s) === '0';
}

// ---- HTTP ----
// 원시 응답 진단용 스니펫: 키를 마스킹하고 공백을 접어 500자까지.
// run #12에서 인구 API가 전 패턴·전 월 "응답 행 없음"이었는데,
// 제공처가 실제로 무엇을 돌려줬는지 detector.json에 남지 않아
// 원인을 확정할 수 없었다. 빈 응답일 때 이 스니펫을 에러에 담는다.
function rawSnippet(text, maxLen = 500) {
  let t = String(text ?? '');
  if (KEY) t = t.split(KEY).join('[KEY]');
  if (SCHOOL_KEY) t = t.split(SCHOOL_KEY).join('[KEY]');
  t = t.replace(/\s+/g, ' ').trim();
  return t.length > maxLen ? t.slice(0, maxLen) + '…' : t;
}
async function fetchText(url, params, label, timeoutMs = FETCH_TIMEOUT_MS) {
  const qs = new URLSearchParams({ serviceKey: KEY, ...params });
  const full = `${url}?${qs.toString()}`;
  let res;
  try {
    res = await fetchWithTimeout(full, { headers: { Accept: '*/*' } }, timeoutMs);
  } catch (e) {
    if (isTimeoutError(e)) throw new Error(`${label}: 요청 시간 초과 (${timeoutMs / 1000}초)`);
    throw e;
  }
  const text = await res.text();
  // ⚠️ HTTP 에러는 본문 첫 300자를 함께 남긴다. 게이트웨이/제공처가
  // 돌려주는 cmmMsgHeader(resultCode·resultMsg)가 400의 진짜 원인을
  // 말해주기 때문이다. 이전에는 "HTTP 400"만 남겨 원인을 알 수 없었다
  // (run #10의 400이 사실은 "서비스 없음" 12번이었음을 뒤늦게 알았다).
  // 본문에 키가 찍혀 있을 가능성에 대비해 키 문자열은 마스킹한다.
  if (!res.ok) {
    const snippet = rawSnippet(text, 300);
    const err = new Error(`${label}: HTTP ${res.status}${snippet ? ` — ${snippet}` : ''}`);
    err.httpStatus = res.status;
    err.rawSnippet = rawSnippet(text);
    throw err;
  }
  return text;
}
// JSON 봉투 파싱. 표준 data.go.kr 봉투는
// {response:{header:{resultCode},body:{items:{item:[...]},totalCount}}}이지만,
// ⚠️ run #15 (2026-12-13) 원시응답 캡처로 확정: 인구 API 실제 봉투는
// {"Response":{"head":{"resultCode":"0","totalCount":"120",...},
// "items":{"item":[...]}}} 로 Response가 대문자다. API는 실제로 데이터를
// 주고 있었다(lv3-real totalCount 120·새솔동 27,171명, lv2-real 55행,
// lv6-gu 패딩 코드 1행 1,002,350명). 기존 파서가 소문자 response만 봐서
// 행을 못 찾고 "응답 행 없음 totalCount=0"으로 처리했다 — stdgCd 값의
// 문제가 아니었다. 그래서 봉투 키는 전부 대소문자 무관하게 찾는다.
// 주민등록 인구 API(1741000/stdgSexdAgePpltn, 제공처 rdoa.jumin.go.kr)의
// 공식 스펙 resList는 head + items뿐이다(body/header가 없다). 즉 실제
// 응답은 {head:{resultCode,totalCount,...},items:{item:[...]}} 또는
// {response:{head:...,items:...}} 형태일 수 있다. 이전 파서는
// response.body만 봐서, 행이 있어도 items를 못 찾아 전 패턴·전 월
// "응답 행 없음"이 됐다(run #12, 2026-12-13 — 경로·타임아웃을 고친 뒤에도
// 모든 패턴이 빈 행이었던 가장 그럴듯한 원인. lv2-nationwide처럼
// stdgCd를 안 보낸 패턴까지 빈 행이었으므로 stdgCd 패딩 문제만으로는
// 설명이 안 된다). 그래서 head/header, body/items의 모든 조합을 받는다.
// 봉투 키를 대소문자 무관하게 찾는다 (Response/response, Items/items 등).
function pickCI(obj, name) {
  if (!obj || typeof obj !== 'object') return undefined;
  if (obj[name] !== undefined) return obj[name];
  const lower = name.toLowerCase();
  const key = Object.keys(obj).find((k) => k.toLowerCase() === lower);
  return key ? obj[key] : undefined;
}
function extractJsonItems(container) {
  if (!container || typeof container !== 'object') return [];
  if (Array.isArray(container)) return container;
  const items = pickCI(container, 'items');
  if (Array.isArray(items)) return items;
  if (items && typeof items === 'object') {
    const item = pickCI(items, 'item');
    if (Array.isArray(item)) return item;
    if (item && typeof item === 'object') return [item];
    // items가 숫자 키 객체인 경우
    const vals = Object.values(items).filter((v) => v && typeof v === 'object');
    if (vals.length && vals.every((v) => !Array.isArray(v))) return vals;
  }
  const item = pickCI(container, 'item');
  if (Array.isArray(item)) return item;
  if (item && typeof item === 'object') return [item];
  const list = pickCI(container, 'list');
  if (Array.isArray(list)) return list;
  return [];
}
function parseJsonEnvelope(data) {
  if (Array.isArray(data)) return { items: data, totalCount: data.length, resultCode: '00', resultMsg: '' };
  const root = (data && typeof data === 'object') ? data : {};
  const respRaw = pickCI(root, 'response');
  const resp = (respRaw && typeof respRaw === 'object') ? respRaw : root;
  const head = pickCI(resp, 'head') || pickCI(resp, 'header')
    || pickCI(root, 'head') || pickCI(root, 'header') || {};
  const bodyRaw = pickCI(resp, 'body');
  const body = (bodyRaw && typeof bodyRaw === 'object') ? bodyRaw : resp;
  let items = extractJsonItems(body);
  if (!items.length && body !== resp) items = extractJsonItems(resp);
  if (!items.length && resp !== root) items = extractJsonItems(root);
  const totalRaw = pickCI(head, 'totalCount') ?? pickCI(body, 'totalCount')
    ?? pickCI(resp, 'totalCount') ?? pickCI(root, 'totalCount');
  const totalCount = totalRaw === undefined || totalRaw === null || totalRaw === ''
    ? items.length : (parseInt(totalRaw, 10) || 0);
  return {
    items,
    totalCount,
    resultCode: String(pickCI(head, 'resultCode') ?? pickCI(root, 'resultCode') ?? '00'),
    resultMsg: pickCI(head, 'resultMsg') || pickCI(root, 'resultMsg') || '',
  };
}
// resultCode 실패도 HTTP 상태·resultMsg·원시응답 첫 500자(키 마스킹)를
// 함께 남긴다. run #14(2026-12-13)에서 인구 API가 전 월 resultCode 3
// (NODATA_ERROR)이었는데, 이 경로는 원시응답 캡처를 우회해 detector.json에
// "resultCode 3"만 남았다 — 제공처가 실제로 무엇을 돌려줬는지(봉투 모양,
// resultMsg 문구)를 알 수 없어 원인 확정이 또 한 실행 늦어졌다.
function resultCodeError(label, code, msg, text, httpStatus = 200) {
  const snippet = rawSnippet(text);
  const err = new Error(
    `${label}: resultCode ${code}${msg ? ` (${msg})` : ''}`
    + ` [HTTP ${httpStatus} 원시응답: ${snippet || '(없음)'}]`);
  err.httpStatus = httpStatus;
  err.resultCode = String(code);
  err.resultMsg = msg || '';
  err.rawSnippet = snippet;
  return err;
}
function xmlResultMsg(xml) {
  const m = xml.match(/<resultMsg>([^<]*)<\/resultMsg>/);
  return m ? m[1].trim() : '';
}
async function fetchJson(url, params, label, timeoutMs = FETCH_TIMEOUT_MS) {
  const text = await fetchText(url, params, label, timeoutMs);
  let data;
  try { data = JSON.parse(text); } catch (e) {
    // 일부 API(XML 전용)는 type=json을 줘도 XML을 돌려준다 — XML로 폴백 파싱한다.
    if (text.trimStart().startsWith('<')) {
      const gw = xmlGatewayError(text);
      if (gw) throw new Error(`${label}: ${gw} [HTTP 200 원시응답: ${rawSnippet(text)}]`);
      const code = xmlResultCode(text);
      if (code && normCode(code) !== '0') {
        throw resultCodeError(label, code, xmlResultMsg(text), text);
      }
      return { items: parseXmlItems(text), totalCount: xmlTotalCount(text), httpStatus: 200, rawSnippet: rawSnippet(text), format: 'xml' };
    }
    throw new Error(`${label}: JSON 파싱 실패 (${rawSnippet(text, 200)})`);
  }
  // 게이트웨이 오류 봉투는 JSON으로도 온다(2026-12-13 더미 키 프로브:
  // {"OpenAPI_ServiceResponse":{"cmmMsgHeader":{errMsg,returnReasonCode}}}).
  // 검사하지 않으면 resultCode 기본값 '00' + 빈 행으로 오인한다.
  const gwHeader = data && data.OpenAPI_ServiceResponse && data.OpenAPI_ServiceResponse.cmmMsgHeader;
  if (gwHeader) {
    const err = new Error(
      `${label}: ${gwHeader.errMsg || 'GATEWAY_ERROR'} (returnReasonCode ${gwHeader.returnReasonCode || '?'})`
      + `${gwHeader.returnAuthMsg ? `: ${gwHeader.returnAuthMsg}` : ''}`
      + ` [HTTP 200 원시응답: ${rawSnippet(text)}]`);
    err.httpStatus = 200;
    err.rawSnippet = rawSnippet(text);
    throw err;
  }
  const parsed = parseJsonEnvelope(data);
  if (normCode(parsed.resultCode) !== '0') {
    throw resultCodeError(label, parsed.resultCode, parsed.resultMsg, text);
  }
  return { items: parsed.items, totalCount: parsed.totalCount, httpStatus: 200, rawSnippet: rawSnippet(text), format: 'json' };
}
async function fetchXml(url, params, label) {
  const text = await fetchText(url, params, label);
  const gw = xmlGatewayError(text);
  if (gw) throw new Error(`${label}: ${gw} [HTTP 200 원시응답: ${rawSnippet(text)}]`);
  const code = xmlResultCode(text);
  if (code && normCode(code) !== '0') {
    throw resultCodeError(label, code, xmlResultMsg(text), text);
  }
  return { items: parseXmlItems(text), totalCount: xmlTotalCount(text), httpStatus: 200, rawSnippet: rawSnippet(text), format: 'xml' };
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
  // 탐색 상한 90초: 월마다 최대 20초 타임아웃이라 8개월을 다
  // 시도하면 160초까지 갈 수 있어, 90초가 지나면 전월로 폴백한다.
  const searchDeadline = Date.now() + 90000;
  for (let back = 1; back <= 8; back++) {
    if (Date.now() > searchDeadline) break;
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const year = d.getFullYear(), month = d.getMonth() + 1;
    try {
      const { items } = await fetchJson(
        `${API_BASE}/B500001/qltWtrSvc/MonPurification`,
        { viewType: 'json', year: String(year), month: String(month).padStart(2, '0'), BSI: '경기도', SIGUN: '의정부시', numOfRows: '1', pageNo: '1' },
        '수돗물 공표월 탐색', WATER_TIMEOUT_MS);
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
      `수돗물 ${t.sigun}`, WATER_TIMEOUT_MS);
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
  // 탐색 상한 120초: 좌표 2곳 × 연도 6개 = 최대 12회 호출이라
  // 타임아웃이 겹치면 수 분이 걸릴 수 있다.
  const soilDeadline = Date.now() + 120000;
  outer:
  for (const c of coords) {
    const years = [null, nowYear - 1, nowYear - 2, nowYear - 3, nowYear - 4, nowYear - 5];
    for (const y of years) {
      if (Date.now() > soilDeadline) break outer;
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

async function collectPopulation(deadlineMs = 180000) {
  // 이 API는 시도 단위 연말 인구만 돌려준다(시·군·구 단위 없음 — 공식 문서 및
  // 2026-09 실호출 기록 확인). 연도×시도 행을 전부 받아 시도별 추이를 낸다.
  // 실제 응답은 표준 <body>/<items>가 아니라
  // <response><head><RESULT><resultCode>..</resultCode></RESULT>
  // <totalCount>..</totalCount></head><row><seq/><regi>경기도</regi>
  // <wrttimeid>2024</wrttimeid><population_tot>..</population_tot>
  // <population_man/>..<population_female/>..<houshol/>..</row>..</response>
  // 형태다.
  // ⚠️ 04 원인 규명 (2026-12-11, 공식 스웨거 확인): 이 오퍼레이션의
  // 파라미터는 ServiceKey·pageNo·numOfRows 딱 3개뿐이다. 우리 요청은
  // 그 3개만 보내므로 요청 형태 문제는 아니다. 스웨거 응답코드 정의에
  // 4 = "HTTP 에러"로 돼 있어, 04는 data.go.kr 게이트웨이가 상류 기관
  // API(data.mois.go.kr) 호출에 실패했을 때 내는 제공처 측 오류다.
  // 그래서 이번 수정은 (a) 스웨거 기본값인 numOfRows=10으로 페이지 크기를
  // 줄이고 (큰 페이지가 상류 API를 실패시킬 수 있다), (b) 페이지마다
  // 최대 3회까지 지수 백오프로 재시도한다. 그래도 안 되면 error로 기록하고
  // 탐지기는 이전 실행의 추이를 level:"stale"로 재사용한다(아래 참조).
  // 게이트웨이 오류 봉투(cmmMsgHeader)는 fetchXml이 에러로 던지므로,
  // 여기서 잡히면 population.json은 status:"error"로 기록된다.
  const rows = [];
  let totalCount = null;
  let page = 1;
  // 전체 수집 상한 180초: 페이지마다 최대 2회 시도(20초 타임아웃)라
  // 페이지가 많아져도 이 수집기가 수 분을 먹지 않는다.
  const popDeadline = Date.now() + deadlineMs;
  while (true) {
    if (Date.now() > popDeadline) throw new Error(`주민등록인구: 수집 시간 제한(${Math.round(deadlineMs / 1000)}초) 초과`);
    const params = { pageNo: String(page), numOfRows: '10' };
    let res = null;
    let lastErr = null;
    for (let attempt = 0; attempt < MAX_FETCH_ATTEMPTS; attempt++) {
      try {
        res = await fetchXml(
          `${API_BASE}/1741000/RegistrationPopulationByRegion/getRegistrationPopulationByRegion`,
          params, '주민등록인구');
        break;
      } catch (e) {
        lastErr = e;
        if (isTimeoutError(e)) break; // 타임아웃은 재시도해도 같은 결과일 가능성이 크다
        if (attempt + 1 < MAX_FETCH_ATTEMPTS) await sleep(RETRY_BACKOFF_MS);
      }
    }
    if (!res) throw lastErr;
    if (totalCount === null) totalCount = res.totalCount;
    rows.push(...res.items);
    if (!res.items.length) break;
    if (totalCount !== null && rows.length >= totalCount) break;
    if (page >= 50) break; // 안전장치 (10건씩 ~300행 가정)
    page++;
    await sleep(300);
  }
  return {
    file: 'population.json', project: 'detector', projectName: '사라지는 동네 탐지기(인구 원본)',
    source: '행정안전부_통계연보_지역별 주민등록인구 (data.go.kr)',
    api: 'https://apis.data.go.kr/1741000/RegistrationPopulationByRegion/getRegistrationPopulationByRegion',
    note: '통계연보 기준 시도 단위 연말 인구. 시·군·구 월별 인구는 이 API에 없어 탐지기 지역 점수에는 직접 쓰지 않고, 시도별 전년 대비 증감률을 인구 신호(대용)로 쓴다.',
    totalCount, rows: rows.slice(0, 1000),
    rawFieldSample: rows[0] ? Object.keys(rows[0]) : [],
  };
}

// 인구 행에서 지역·연도·인구수 필드를 찾는다.
// 실제 필드명(공식 스웨거 정의): regi(지역), wrttimeid(기준년도),
// population_tot(인구수_계), population_man, population_female, houshol(세대수).
// 이전 코드는 한글/영문 필드명만 찾아 regi·wrttimeid를 못 읽어 연도가 null이
// 되고 모든 시도 추이가 비어 있었다.
function popRowFields(row) {
  const keys = Object.keys(row);
  const find = (re) => keys.find((k) => re.test(k));
  const regionKey = find(/^regi$/i) || find(/지역|region|ctprvn|area/i) || keys[0];
  const yearKey = find(/^wrttimeid$/i) || find(/연도|년도|year|stdr|기준/i);
  const popKey = find(/^population_tot$/i) || find(/인구수|인구|population_tot|tot|pop/i) || keys.find((k) => /계$/.test(k));
  return {
    region: regionKey ? String(row[regionKey]).trim() : '',
    year: yearKey ? parseInt(String(row[yearKey]).replace(/[^0-9]/g, ''), 10) : null,
    pop: popKey ? num(row[popKey]) : null,
  };
}
function sidoTrend(rows, sidoMatch) {
  // 시도별 연도별 인구에서 가장 최근 2개 연도의 증감률을 구한다.
  // sidoMatch: API 지역명에 들어 있는 부분 문자열 목록
  // (예: 충청남도는 '충청남도', 전북은 '전라북도' 또는 '전북특별자치도').
  const byYear = {};
  for (const r of rows) {
    const f = popRowFields(r);
    if (!f.region || !f.year || f.pop === null) continue;
    if (!sidoMatch.some((s) => f.region.includes(s))) continue;
    byYear[f.year] = f.pop;
  }
  const years = Object.keys(byYear).map(Number).sort((a, b) => b - a);
  if (years.length < 2) return { latestYear: years[0] || null, latestPop: byYear[years[0]] ?? null, prevYear: null, prevPop: null, trendPct: null };
  const [y1, y0] = years;
  const trendPct = byYear[y0] ? +(((byYear[y1] - byYear[y0]) / byYear[y0]) * 100).toFixed(2) : null;
  return { latestYear: y1, latestPop: byYear[y1], prevYear: y0, prevPop: byYear[y0], trendPct };
}
// 인구 증감률(%) → 0~100점. 0%면 75점, +0.5%면 90점, -1%면 45점, -2%면 15점.
function scorePopTrend(pct) {
  if (pct === null || pct === undefined) return null;
  const pts = [[-2, 15], [-1.5, 30], [-1, 45], [-0.5, 60], [0, 75], [0.5, 90], [1, 100]];
  if (pct <= pts[0][0]) return pts[0][1];
  if (pct >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    if (pct >= x0 && pct <= x1) return Math.round(y0 + ((pct - x0) / (x1 - x0)) * (y1 - y0));
  }
  return null;
}
// ---- 시군구 월별 인구 (신규 API, 2026-12-11 승인) ----
// 행정안전부_법정동별(행정동 통반단위) 성/연령별 주민등록 인구수
// (개발계정, 자동승인, 만료 2028-12-11, 승인 총 13건).
// 근본 원인 - 게이트웨이 경로에 오퍼레이션명이 빠졌다 (2026-12-11,
// run #10 400 전수 분석, 더미 키로 게이트웨이 직접 프로브해 확인).
// 카탈로그 openapi.json의 contentUrl은
//   https://apis.data.go.kr/1741000/stdgSexdAgePpltn
// 인데, 이 경로로 호출하면 게이트웨이가 서비스를 찾지 못해
//   HTTP 400 + NO_OPENAPI_SERVICE_ERROR (returnReasonCode 12,
//   "해당 오픈API 서비스가 없거나 폐기됨")를 돌려준다.
//   파라미터와 무관하게 400이 났다(type 대소문자·lv·stdgCd 유무를
//   바꿔도 전부 동일). 반면 오퍼레이션명을 붙인 경로
//   https://apis.data.go.kr/1741000/stdgSexdAgePpltn/selectStdgSexdAgePpltn
//   (스웨거 oprtinUrl의 경로 부분과 gwSvcNm selectStdgSexdAgePpltn이
//   일치)는 같은 더미 키에 HTTP 403 + SERVICE_KEY_IS_NOT_REGISTERED_ERROR
//   (returnReasonCode 30)를 돌려준다 - 게이트웨이가 서비스를 찾고
//   키 검증 단계까지 간 것이다. 즉 run #9/#10의 400은 파라미터 오류가
//   아니라 경로 오류였다. 이전 수정(e74256c)이 지목한 stdgCd 누락·
//   numOfRows 1000·필드명 불일치는 스펙상 맞는 지적이었으나(아래 참조)
//   run #10의 400 원인이 아니었다 - 요청이 제공처에 닿지도 않았기
//   때문이다. 그래서 월 탐색이 202611→202608까지 거슬러 간 것도
//   공표 지연이 아니라, 모든 월이 경로 400이었기 때문이다
//   (에러 문구에 보이는 202608은 시도한 마지막 월일 뿐이다).
//   파일데이터 버전 _20261130이 있어 최신 월은 202611일 가능성이 크다.
// 파라미터는 공식 상세 스펙
// (https://www.data.go.kr/tcs/dss/selectApiDataDetailView.do?publicDataPk=15108074,
// swaggerOprtinVOs, 2026-12-11 원본 HTML에서 직접 추출해 확인):
//   - serviceKey: 필수.
//   - stdgCd(법정동코드): 필수. 예시값 1111014000(10자리 실제 법정동 코드).
//     주의: 스펙이 '법정동코드'라고만 하고, lv=6(단일 시군구)일 때
//     시군구 코드(+00000, 예: 4159000000)를 받는지 실제 법정동 코드를
//     요구하는지 명시하지 않는다. 유효한 키 없이 이를 검증할 방법이
//     없어, 아래 5가지 조회 패턴을 순서대로 프로브하고 화성시 기준
//     검증(코드/이름 매칭 + 합계 500~2,000,000)을 통과한 첫 패턴을
//     쓴다. 패딩 코드가 제공처에서 거부되면 그때의 에러 본문이
//     fetchText에 의해 로그에 남으므로 다음 수정 때 원인을 알 수 있다.
//   - srchFrYm/srchToYm(조회시작/종료년월): 필수. 예시값 "202210"
//     (YYYYMM, 점 없음). srchFrYm은 2022.10부터, srchToYm은 3개월
//     기간 내 - 단월 조회(srchFrYm == srchToYm)는 범위 제한에 안 걸린다.
//   - lv(조회결과구분): 1 광역시도, 2 시군구, 3 읍면동, 4 읍면동 통반
//     (기본값 4), 5 단일 시도, 6 단일 시군구, 7 단일 리동.
//   - regSeCd(등록구분): 1 전체(기본값 1), 2 거주자, 3 거주불명자, 4 재외국민.
//   - type: XML, JSON(기본값 XML) - 스펙 표기 그대로 대문자 'JSON'을 보낸다.
//     (게이트웨이는 type 대소문자·생략 모두에서 서비스를 찾았으므로,
//     type은 run #10의 400 원인이 아니다.)
//   - numOfRows: 1~100(기본값 10). 1000을 보내면 스펙 위반이다.
//   - pageNo: 기본값 1.
// 응답 행 필드(스펙 resList 기준): statsYm(통계년월), stdgCd(법정동코드),
// ctpvNm(시도명), sggNm(시군구명), stdgNm(법정동명), liNm(리명),
// admmCd(행정기관코드), dongNm(행정동명), tong, ban,
// totNmprCnt(총인구수), maleNmprCnt, femlNmprCnt, 연령별 ….
// 파일데이터 직접 다운로드 대안 검토 (2026-12-11): 같은 데이터의 월간
// CSV(행정안전부_지역별(법정동) 성별 연령별 주민등록 인구수_20261130,
// 18,628행)는 "로그인 없이 다운로드"로 표기돼 있으나, 실제 다운로드
// 흐름은 다운로드 횟수 제한 모달 + 자동등록방지 문자(CAPTCHA) 확인
// (/cmm/cmm/check-reset.json)을 거치므로 GitHub Actions 배치에서
// 자동화할 수 없다. 월별 파일 버전 탐색도 별도 작업이 필요하다.
// 그래서 파일데이터 경로는 채택하지 않고 OpenAPI 경로 수정을 택한다.
const MONTHLY_POP_URL = `${API_BASE}/1741000/stdgSexdAgePpltn/selectStdgSexdAgePpltn`;
// 시군구 월별 인구 전용 타임아웃 60초 (run #11, 2026-12-11): 제공처(mois
// 백엔드)가 lv=3 읍면동 조회에 20초 넘게 걸려 타임아웃됐다. 다른 API는
// 기본 20초를 유지한다. 월별 수집 전체 상한은 180초, 수집기 상한 5분은 그대로다.
const POP_TIMEOUT_MS = Number(process.env.POP_TIMEOUT_MS) || 60000;
const MONTHLY_POP_DEADLINE_MS = Number(process.env.MONTHLY_POP_DEADLINE_MS) || 180000;
// 구/시도 범위 조회에서 전체 행 수가 이 값을 넘으면 제공처가 stdgCd를
// 무시하고 전국 단위 행을 돌려주는 것으로 보고 패턴 실패로 처리한다
// (lv=2 전국은 ~229행, lv=3 화성 읍면동은 수십 행 수준이다).
const MONTHLY_POP_SUSPICIOUS_TOTAL = 5000;
// ⚠️ run #14 (2026-12-13 22:25 KST, 10m36s, Success, 커밋 03ee3d1):
// 탐지기는 복원됐으나(평균 75점, 학교·상가·집값 live) 인구는 전 지역
// error였다. 에러 전문: "시군구 월별 인구: 유효한 월 없음 — 202611:
// resultCode 3 || 202610: resultCode 3 || 202609: resultCode 3 ||
// 202608: resultCode 3". resultCode 3은 data.go.kr NODATA_ERROR다 —
// 요청은 받아들여지는데(경로·키·파라미터 형식 통과) 그 조건의 데이터가
// 없다는 뜻이다. 전 월·전 패턴이 NODATA면 월 공표 지연이 아니라 조회
// 조건 자체가 데이터와 안 맞는 것이다. 가장 그럴듯한 원인은 stdgCd다:
// 스펙 예시는 실제 법정동 코드 1111014000(종로구 사직동)인데, 우리는
// 시군구 코드에 00000을 붙인 패딩 코드(4159000000)를 보냈다. 이 코드는
// 행정표준코드표에는 상위 코드로 존재하지만(경기도 화성시), 주민등록
// 인구 제공처(rdoa.jumin.go.kr)는 읍면동 단위 실제 법정동 코드로만
// 조회되는 것으로 보인다. stdgCd 없이 보낸 lv2-nationwide도 필수
// 파라미터 누락이라 같은 NODATA였다. 그래서 이번 수정은 지역마다
// 공식 코드표(행정표준코드관리시스템 code.go.kr 법정동코드 조회,
// 2026-12-13 확인)에서 가져온 실제 대표 법정동 코드(popStdg, 구가 있는
// 시는 구마다 1개)를 stdgCd로 보내는 패턴을 1순위로 둔다.
// 주의: 2026년 코드 변경이 반영된 코드표 기준이라 화성시는 4개 구
// (만세 41591·효행 41593·병점 41595·동탄 41597), 군산은 52130(전북
// 특별자치도), 태백은 51190(강원 특별자치도), 고흥 12740·신안 12870
// (전남광주통합특별시)이다. 전년 동월 데이터가 구 코드로 남아 있을 수
// 있어 매칭은 신·구 접두사를 모두 받되 신 코드를 우선하고, 패딩 패턴
// (lv6-gu)도 폴백으로 남긴다.
// 조회 패턴. scope가 'real'이면 지역 popStdg(실제 법정동 코드)마다 조회,
// 'gu'면 구 코드마다 stdgCd=구코드+'00000'(패딩)으로 조회한다.
// lv=4(통반)는 대표 법정동 하나의 통반만 돌아올 수 있어, 행들의
// 법정동명이 3종 미만이면 좁은 범위 조회로 보고 패턴 실패 처리한다
// (동 하나의 인구를 시 전체로 오인하지 않기 위해서다).
const MONTHLY_POP_PATTERNS = [
  { id: 'lv6-real', lv: '6', scope: 'real' },
  { id: 'lv3-real', lv: '3', scope: 'real' },
  { id: 'lv2-real', lv: '2', scope: 'real' },
  { id: 'lv4-real', lv: '4', scope: 'real' },
  { id: 'lv6-gu', lv: '6', scope: 'gu' },
];

function ymShift(yyyymm, deltaMonths) {
  const y = Number(String(yyyymm).slice(0, 4));
  const m = Number(String(yyyymm).slice(4, 6));
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// 월별 인구 응답 행에서 필드를 찾는다. 응답 필드명은 공식 스펙 키
// (totNmprCnt, statsYm, stdgCd, ctpvNm, sggNm, stdgNm, admmCd)가
// 우선이고, 이전 코드가 쓰던 키는 폴백으로만 둔다.
function monthlyPopRowFields(row) {
  const keys = Object.keys(row);
  const find = (...res) => keys.find((k) => res.some((re) => re.test(k)));
  const codeKey = find(/^admmCd$/i, /행정기관코드/);
  let codeRaw = codeKey ? String(row[codeKey]).replace(/[^0-9]/g, '') : '';
  // admmCd가 비어 있는 행은 stdgCd(법정동코드) 접두사로 매칭한다.
  // run #15 lv6-real은 행 1개가 왔는데도 매칭에 실패했다 — 코드 필드가
  // 비었거나 예상과 달랐을 가능성을 폴백으로 흡수한다.
  if (codeRaw.length < 5) {
    const stdgKey = find(/^stdgCd$/i, /법정동코드/);
    const stdgRaw = stdgKey ? String(row[stdgKey]).replace(/[^0-9]/g, '') : '';
    if (stdgRaw.length >= 5) codeRaw = stdgRaw;
  }
  const totalKey = find(/^totNmprCnt$/i) || find(/^totPpltnCo$/i, /총인구수/) || find(/^ppltnCo$/i) || find(/^계$/);
  const monthKey = find(/^statsYm$/i, /통계년월|srchYm|stdrYm|기준연월|crtrYm/i);
  return {
    sigunguCode: codeRaw.length >= 5 ? codeRaw.slice(0, 5) : null,
    sigunguName: (() => { const k = find(/^sggNm$/i, /^signguNm$/i, /시군구명/); return k ? String(row[k]).trim() : ''; })(),
    sidoName: (() => { const k = find(/^ctpvNm$/i, /^ctprvnNm$/i, /시도명/); return k ? String(row[k]).trim() : ''; })(),
    stdgName: (() => { const k = find(/^stdgNm$/i, /법정동명/); return k ? String(row[k]).trim() : ''; })(),
    tong: (() => { const k = find(/^(tong|통)$/i); return k ? String(row[k]).trim() : ''; })(),
    ban: (() => { const k = find(/^(ban|반)$/i); return k ? String(row[k]).trim() : ''; })(),
    total: totalKey ? num(row[totalKey]) : null,
    month: monthKey ? String(row[monthKey]).replace(/[^0-9]/g, '') : null,
  };
}

// 월별 인구 행들을 시군구 코드별로 합산한다. 응답이 법정동/통반
// 단위 행이면 행들이 지역을 분할하므로 합산하면 시군구 합계가 된다.
// 단, 집계 행(법정동·통·반이 모두 빈 행)과 상세 행이 섞여 있으면
// 집계 행만 쓴다 — 둘 다 합산하면 두 배가 되기 때문이다.
function aggregateMonthlyPop(items) {
  const groups = new Map();
  for (const it of items) {
    const f = monthlyPopRowFields(it);
    if (f.total === null) continue;
    const key = f.sigunguCode || (f.sigunguName ? `name:${f.sidoName}/${f.sigunguName}` : null);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, { rows: [], names: new Set() });
    const g = groups.get(key);
    g.rows.push(f);
    if (f.sigunguName) g.names.add(f.sigunguName);
  }
  const byCode = new Map();
  const byName = new Map();
  for (const [key, g] of groups) {
    const aggregate = g.rows.filter((f) => !f.stdgName && !f.tong && !f.ban);
    const use = (aggregate.length === 1 && g.rows.length > 1) ? aggregate : g.rows;
    const total = use.reduce((a, f) => a + (f.total || 0), 0);
    const name = [...g.names][0] || '';
    if (key.startsWith('name:')) { if (name) byName.set(name, total); }
    else { byCode.set(key, { total, name }); if (name) byName.set(name, total); }
  }
  return { byCode, byName };
}

// 지역의 인구 접두사 목록. 신 코드(popStdg 앞 5자리)를 우선하고,
// 구 코드(lawd)는 전년 동월 데이터가 구 코드로 남아 있을 때를 위한
// 폴백이다. 화성(41591~41597/41590)·군산(52130/45130)·태백(51190/42180)·
// 고흥(12740/46810)·신안(12870/46860)처럼 코드가 바뀐 지역이 있다.
function popPrefixes(region) {
  const fresh = [...new Set((region.popStdg || []).map((c) => String(c).slice(0, 5)))];
  const legacy = (region.lawd || []).filter((c) => !fresh.includes(c));
  return { fresh, legacy, all: [...fresh, ...legacy] };
}

// 집계 결과에서 한 지역의 합계와, 그 합계가 커버한 접두사를 구한다.
// 신 접두사 행이 하나라도 있으면 신 접두사만 합산하고(구 접두사 행과
// 이중 합산 방지), 없을 때만 구 접두사를 합산한다. 코드가 없는 행은
// 시군구명으로 폴백 매칭한다. covered를 돌려주는 이유: lv=2처럼 한 번의
// 조회가 여러 구를 한꺼번에 돌려주는 패턴에서, 구마다 조회해 같은
// 합계를 중복으로 더하지 않기 위해서다.
function regionTotalFromAgg(agg, region) {
  const { fresh, legacy } = popPrefixes(region);
  const sumPrefixes = (prefixes) => {
    let total = 0;
    const covered = [];
    for (const cd of prefixes) {
      const hit = agg.byCode.get(cd);
      if (hit) { total += hit.total; covered.push(cd); }
    }
    return { total, covered };
  };
  const freshHit = sumPrefixes(fresh);
  if (freshHit.covered.length) return { value: freshHit.total, covered: freshHit.covered };
  const legacyHit = sumPrefixes(legacy);
  if (legacyHit.covered.length) return { value: legacyHit.total, covered: legacyHit.covered };
  const byName = agg.byName.get(region.name);
  if (byName !== undefined && byName !== null) return { value: byName, covered: [] };
  return null;
}

// 집계 결과를 탐지기 12개 지역에 매칭한다. 구가 있는 시(용인·천안·
// 청주·화성)는 구 코드 합산이 시 합계가 되고, 나머지는 시·군 코드 1개다.
function matchMonthlyPopToRegions(agg) {
  const out = {};
  for (const r of DETECTOR_REGIONS) {
    const hit = regionTotalFromAgg(agg, r);
    out[r.name] = hit ? { value: hit.value } : null;
  }
  return out;
}

function validRegionTotal(v) {
  return typeof v === 'number' && v > 500 && v < 2000000;
}

// 한 번의 월별 인구 조회(페이지네이션 포함). stdgCd가 null이면 보내지
// 않는다. numOfRows는 스펙 상한 100, type은 스펙 표기 'JSON'이다.
// 제공처가 느려 60초 타임아웃(POP_TIMEOUT_MS)을 쓰되, 전체 인구 예산
// (deadline) 남은 시간을 넘겨 기다리지는 않는다 — 호출 하나가 예산을
// 통째로 먹는 일을 막기 위해서다 (run #13).
// XML 폴백은 opts.xmlFallback일 때만 한다. 이전에는 빈 행인 모든
// 패턴·모든 월에서 JSON(최대 60초)+XML(최대 60초)을 순차로 기다려
// 프로브만으로 수 분을 썼다. 이제 XML 폴백은 첫 패턴(lv6-gu) 프로브
// 한 번만 하고, 채택된 형식이 XML이면 이후 지역 조회는 처음부터
// XML로 간다(opts.format='XML').
async function fetchMonthlyPopItems(yyyymm, lv, stdgCd, deadline, opts = {}) {
  const format = opts.format === 'XML' ? 'XML' : 'JSON';
  const params = { type: format, srchFrYm: yyyymm, srchToYm: yyyymm, lv, regSeCd: '1', numOfRows: '100', pageNo: '1' };
  if (stdgCd) params.stdgCd = stdgCd;
  const label = `시군구 월별 인구 ${yyyymm}(lv=${lv}${stdgCd ? `, stdgCd=${stdgCd}` : ', stdgCd 없음'})`;
  const items = [];
  let totalCount = null;
  let page = 1;
  let firstRaw = null;
  let firstStatus = null;
  let resultFormat = null;
  const remainingMs = () => deadline - Date.now();
  const callTimeoutMs = () => Math.max(1, Math.min(POP_TIMEOUT_MS, remainingMs()));
  while (true) {
    if (remainingMs() <= 0) throw new Error(`시군구 월별 인구(${yyyymm}, lv=${lv}): 수집 시간 제한 초과`);
    let res;
    if (format === 'XML') {
      const xmlText = await fetchText(MONTHLY_POP_URL, { ...params, pageNo: String(page) }, label, callTimeoutMs());
      const gw = xmlGatewayError(xmlText);
      if (gw) throw new Error(`${label}: ${gw} [HTTP 200 원시응답: ${rawSnippet(xmlText)}]`);
      const code = xmlResultCode(xmlText);
      if (code && normCode(code) !== '0') throw resultCodeError(label, code, xmlResultMsg(xmlText), xmlText);
      res = { items: parseXmlItems(xmlText), totalCount: xmlTotalCount(xmlText), httpStatus: 200, rawSnippet: rawSnippet(xmlText), format: 'xml' };
    } else {
      res = await fetchJson(MONTHLY_POP_URL, { ...params, pageNo: String(page) }, label, callTimeoutMs());
    }
    if (firstRaw === null) { firstRaw = res.rawSnippet || null; firstStatus = res.httpStatus || 200; }
    // JSON으로 행이 0개면 XML로 한 번 더 조회한다. 스펙 기본값이 XML이고
    // 제공처(rdoa.jumin.go.kr) JSON 봉투가 표준과 달라 파서가 행을 놓칠
    // 수 있기 때문이다(run #12 전 패턴 빈 행). XML 파서는 <items><item>을
    // 봉투 위치와 무관하게 찾으므로 이 폴백이 봉투 차이를 흡수한다.
    // 단, 이 폴백은 첫 패턴 프로브에서만 한다(opts.xmlFallback).
    if (!res.items.length && page === 1 && opts.xmlFallback && remainingMs() > 1000) {
      try {
        const xmlText = await fetchText(MONTHLY_POP_URL, { ...params, type: 'XML', pageNo: '1' }, label, callTimeoutMs());
        const gw = xmlGatewayError(xmlText);
        const code = xmlResultCode(xmlText);
        if (gw || (code && normCode(code) !== '0')) {
          // XML 폴백까지 resultCode로 실패하면 그 진단(코드·메시지·원시응답)을
          // 빈 행 에러에 함께 남긴다 — 조용히 버리지 않는다(run #14).
          const diag = gw
            ? `${gw} [HTTP 200 원시응답: ${rawSnippet(xmlText)}]`
            : `resultCode ${code} (${xmlResultMsg(xmlText)}) [HTTP 200 원시응답: ${rawSnippet(xmlText)}]`;
          firstRaw = firstRaw ? `${firstRaw} || XML폴백: ${diag}` : diag;
        } else {
          const xmlItems = parseXmlItems(xmlText);
          if (xmlItems.length) {
            res = { items: xmlItems, totalCount: xmlTotalCount(xmlText), httpStatus: 200, rawSnippet: rawSnippet(xmlText), format: 'xml-fallback' };
          } else if (!firstRaw) {
            firstRaw = rawSnippet(xmlText);
          }
        }
      } catch (e) {
        const diag = String(e && e.message ? e.message : e);
        firstRaw = firstRaw ? `${firstRaw} || XML폴백 실패: ${diag}` : diag;
      }
    }
    if (totalCount === null) {
      totalCount = res.totalCount;
      // 구/시도 범위 조회인데 전국 단위 행 수가 오면 stdgCd가 무시된 것이다.
      if (totalCount !== null && totalCount > MONTHLY_POP_SUSPICIOUS_TOTAL) {
        throw new Error(`시군구 월별 인구(${yyyymm}, lv=${lv}, stdgCd=${stdgCd || '없음'}): 전체 행 수 ${totalCount} — stdgCd 무시 의심`);
      }
    }
    items.push(...res.items);
    if (res.format) resultFormat = res.format;
    if (!res.items.length) break;
    if (totalCount !== null && items.length >= totalCount) break;
    if (page >= 50) break;
    page++;
    await sleep(300);
  }
  if (!items.length) {
    // 진단 캡처(run #12 교훈): 빈 행이면 제공처 원시 응답 첫 500자
    // (키 마스킹)와 HTTP 상태·totalCount를 에러에 담는다. 다음 실행의
    // detector.json만으로 봉투 차이인지, 진짜 0건인지 확정할 수 있다.
    const err = new Error(
      `시군구 월별 인구(${yyyymm}, lv=${lv}): 응답 행 없음`
      + ` [HTTP ${firstStatus ?? '?'} totalCount=${totalCount ?? '?'} 원시응답: ${firstRaw || '(없음)'}]`);
    err.httpStatus = firstStatus;
    err.rawSnippet = firstRaw;
    err.emptyRows = true;
    throw err;
  }
  return { items, totalCount, format: resultFormat };
}

// 패턴 하나로 한 지역의 월별 인구 합계를 구한다.
// cache에는 채택된 응답 형식(__popFormat)도 기록한다: 프로브가 XML
// 폴백으로 성공했으면 지역 조회는 JSON 빈 행을 다시 기다리지 않고
// 처음부터 XML로 간다. XML 폴백 자체는 첫 패턴(lv6-real)에서만 한다.
// scope 'real'은 지역의 실제 대표 법정동 코드(popStdg, 구마다 1개)를,
// scope 'gu'는 패딩 코드(시군구 코드+00000)를 stdgCd로 보낸다.
// 한 번의 조회가 여러 구를 한꺼번에 돌려주는 패턴(lv=2 등)에서는
// 이미 커버한 접두사를 다시 더하지 않는다 — 구마다 조회해 같은
// 합계를 중복 합산하는 일을 막기 위해서다.
async function monthlyPopTotalForRegion(yyyymm, region, pattern, cache, deadline) {
  const knownFormat = cache.get('__popFormat');
  const opts = knownFormat === 'xml-fallback' || knownFormat === 'xml'
    ? { format: 'XML' }
    : { xmlFallback: pattern.id === 'lv6-real' };
  const stdgCodes = pattern.scope === 'real'
    ? (region.popStdg && region.popStdg.length ? region.popStdg : region.lawd.map((cd) => `${cd}00000`))
    : region.lawd.map((cd) => `${cd}00000`);
  const { all: allPrefixes } = popPrefixes(region);
  const covered = new Set();
  let total = 0;
  let lastError = null;
  for (const stdgCd of stdgCodes) {
    // 이미 전 접두사가 커버됐으면 남은 코드 조회는 중복이다.
    if (allPrefixes.length && allPrefixes.every((p) => covered.has(p))) break;
    let r;
    try {
      r = await fetchMonthlyPopItems(yyyymm, pattern.lv, stdgCd, deadline, opts);
    } catch (e) {
      lastError = e;
      // 구가 여러 개인 지역에서 한 구만 실패하면 나머지로 계속하되,
      // 하나도 성공하지 못하면 마지막 에러를 그대로 던진다.
      if (stdgCodes.length > 1 && covered.size > 0) continue;
      throw e;
    }
    if (r.format) cache.set('__popFormat', r.format);
    // lv=4(통반) 좁은 범위 가드: 대표 법정동 하나의 통반만 돌아오면
    // 행들의 법정동명이 1종뿐이다. 그 합계는 동 인구일 뿐 시 전체가
    // 아니므로 패턴 실패로 처리한다. 울릉군처럼 읍면동이 3개뿐인
    // 지역도 lv=3에서는 3종이 나오므로 기준은 3종 미만이다.
    if (pattern.lv === '4') {
      const names = new Set(r.items.map((it) => monthlyPopRowFields(it).stdgName).filter(Boolean));
      if (names.size < 3) {
        throw new Error(`시군구 월별 인구(${yyyymm}, ${pattern.id}, stdgCd=${stdgCd}): 법정동명 ${names.size}종뿐 — 대표 법정동 하나의 통반만 조회된 좁은 범위라 지역 합계로 쓸 수 없음`);
      }
    }
    const hit = regionTotalFromAgg(aggregateMonthlyPop(r.items), region);
    if (!hit || !(hit.value > 0)) {
      const err = new Error(`시군구 월별 인구(${yyyymm}, ${pattern.id}, stdgCd=${stdgCd}): ${region.name} 매칭 실패 (행 ${r.items.length}개, 전체 ${r.totalCount ?? '?'})`);
      lastError = err;
      if (stdgCodes.length > 1 && covered.size > 0) continue;
      throw err;
    }
    // 이번 응답이 새로 커버한 접두사가 있을 때만 합계를 더한다.
    // (lv=2 응답이 전 구를 포함하면 첫 조회에서 전부 커버되고,
    //  이후 구 조회는 위 break로 건너뛴다.)
    const newCovered = hit.covered.filter((p) => !covered.has(p));
    if (newCovered.length || !hit.covered.length) {
      total += hit.value;
      for (const p of hit.covered) covered.add(p);
      if (!hit.covered.length) break; // 이름 매칭 합계는 지역 전체로 본다
    }
  }
  if (!(total > 0)) throw lastError || new Error(`시군구 월별 인구(${yyyymm}, ${pattern.id}): ${region.name} 합계 없음`);
  return total;
}

// 화성시를 기준으로 패턴을 프로브한다. 검증(합계가 합리적 범위)을
// 통과한 첫 패턴을 그 월의 패턴으로 채택한다.
// ⚠️ run #11 교훈: 타임아웃이 나면 프로브 전체를 중단하지 않는다.
// 시간 초과한 패턴은 slowPatterns에 기록해 다음 월 프로브에서 건너뛰고,
// 다른 패턴을 계속 시도한다. 한 번의 느린 호출이 전체 월 탐색을
// 죽이지 않게 하기 위해서다.
async function probeMonthlyPopPattern(yyyymm, deadline, slowPatterns = new Set()) {
  const probe = DETECTOR_REGIONS[0]; // 화성시
  // ⚠️ run #13 교훈: 5개 패턴을 순차로 프로브하면 느린 제공처에서
  // 패턴당 최대 60초×5, 여기에 4개월 탐색이 겹쳐 탐지기 5분 상한을
  // 넘겼다. 패턴 프로브는 병렬로 돌린다 — 벽시계로는 가장 느린
  // 패턴 하나(최대 60초)만큼만 걸린다. 채택은 우선순위 순으로
  // 검증 통과한 첫 패턴이다. 패턴마다 자기 cache를 써서 병렬 조회가
  // 서로의 전국 캐시·형식 기록을 덮지 않는다.
  const candidates = MONTHLY_POP_PATTERNS.filter((p) => !slowPatterns.has(p.id));
  const skipped = MONTHLY_POP_PATTERNS
    .filter((p) => slowPatterns.has(p.id))
    .map((p) => `${p.id}: 건너뜀(이전 월에서 시간 초과)`);
  const settled = await Promise.allSettled(candidates.map(async (pattern) => {
    const cache = new Map();
    const total = await monthlyPopTotalForRegion(yyyymm, probe, pattern, cache, deadline);
    if (!validRegionTotal(total)) throw new Error(`검증 실패: ${probe.name} 합계 ${total}이 합리적 범위를 벗어남`);
    // 프로브 지역 화성시 실측 합계는 1,002,350명이다(run #15 lv6-gu 1행).
    // 구 하나(≈25만)나 동 하나의 부분 합계가 패턴으로 채택되는 것을 막기
    // 위해 프로브에만 하한 50만을 둔다. lv3 읍면동 합산·lv2 4구 집계·
    // lv6 구별 합산 모두 정상이면 100만 안팎이 나와야 한다.
    if (total < 500000) throw new Error(`검증 실패: ${probe.name} 합계 ${total} — 부분 합계(구/동 단위) 의심`);
    return { pattern, cache, probeTotal: total, probeRegion: probe.name };
  }));
  const errors = [...skipped];
  let allEmpty = candidates.length > 0;
  let rawKept = false;
  for (let i = 0; i < settled.length; i++) {
    const s = settled[i];
    if (s.status === 'fulfilled') return s.value;
    if (isTimeoutError(s.reason)) slowPatterns.add(candidates[i].id);
    if (!(s.reason && s.reason.emptyRows)) allEmpty = false;
    // 원시응답(500자)은 첫 실패 패턴 것만 남긴다. 패턴마다 붙이면
    // 에러 문구가 수천 자로 불어나 detector.json이 비대해진다.
    // resultCode·resultMsg·HTTP 상태는 모든 패턴에 남는다.
    let msg = String((s.reason && s.reason.message) || s.reason || '');
    if (msg.includes('원시응답:')) {
      if (rawKept) msg = stripRawSnippet(msg);
      else rawKept = true;
    }
    errors.push(`${candidates[i].id}: ${msg}`);
  }
  const err = new Error(`시군구 월별 인구(${yyyymm}): 모든 조회 패턴 실패 — ${errors.join(' | ')}`);
  // 전 패턴이 빈 행이면 그 월 데이터가 진짜 없는 것으로 보고 다음
  // (이전) 월로 넘어간다. 타임아웃·오류가 섞였으면 제공처 문제일
  // 수 있어 월을 거슬러도 같은 실패가 반복되므로, 호출자가 예산을
  // 보고 판단할 수 있게 표시해 둔다.
  err.allEmptyRows = allEmpty;
  throw err;
}

// 채택된 패턴이 한 지역에서 실패하면 대안 패턴을 딱 하나만 더 시도한다.
// 이전에는 나머지 4개 패턴을 순차로 전부 시도해, 느린 제공처에서
// 지역 하나가 수 분을 먹었다(run #13). 프로브에서 화성시로 검증된
// 패턴이면 다른 지역에서도 같은 모양으로 동작해야 정상이고, 타임아웃
// 뒤에 또 다른 느린 패턴을 거는 것은 예산만 태운다.
async function monthlyPopTotalWithFallback(yyyymm, region, pattern, cache, deadline, slowPatterns = new Set()) {
  // 대안은 scope가 다른 패턴을 우선한다. 실제 법정동 코드(real)로
  // 실패하면 패딩 코드(gu)를, 그 반대면 실제 코드를 시도해야
  // 전년 동월 데이터가 구 코드로 남아 있는 경우까지 흡수한다.
  const alt = MONTHLY_POP_PATTERNS.find((p) => p.id !== pattern.id && p.scope !== pattern.scope && !slowPatterns.has(p.id))
    || MONTHLY_POP_PATTERNS.find((p) => p.id !== pattern.id && !slowPatterns.has(p.id));
  const tries = alt ? [pattern, alt] : [pattern];
  let lastErr = null;
  for (const p of tries) {
    if (slowPatterns.has(p.id)) continue;
    try {
      const v = await monthlyPopTotalForRegion(yyyymm, region, p, cache, deadline);
      if (!validRegionTotal(v)) throw new Error(`검증 실패: ${region.name} 합계 ${v}`);
      return { value: v, patternId: p.id };
    } catch (e) {
      lastErr = e;
      if (isTimeoutError(e)) { slowPatterns.add(p.id); break; }
    }
  }
  throw lastErr || new Error(`시군구 월별 인구(${yyyymm}): ${region.name} 조회 실패`);
}

// 에러 문구 끝의 " [HTTP n 원시응답: …]" 부분을 떼어낸다.
// 원시응답은 첫 실패 패턴·첫 월에만 남기고 나머지는 코드·메시지만
// 남겨, 진단 정보는 유지하면서 에러 문구 길이를 통제한다.
function stripRawSnippet(text) {
  return String(text || '').replace(/ \[HTTP \d+ 원시응답: [\s\S]*$/, ' [원시응답 생략]');
}

// 프로브 에러 문구를 detector.json에 남길 짧은 요약으로 줄인다.
// 반복되는 라벨(월·lv·stdgCd)을 지운다. run #10/#11에서는 마지막
// 에러만 남아 앞선 월·패턴의 실패 원인을 알 수 없었기 때문에,
// 이제는 월별 요약을 전부 에러 문구에 담는다. 원시응답 500자가
// 포함될 수 있어 상한은 2200자로 둔다(run #14: resultCode 경로에서
// 원시응답이 빠져 "resultCode 3"만 남았던 문제의 재발 방지).
function shortPopSummary(text, maxLen = 2200) {
  let s = String(text || '');
  s = s.replace(/시군구 월별 인구 \d{6}\([^)]*\): /g, '');
  s = s.replace(/시군구 월별 인구\([^)]*\): /g, '');
  s = s.replace(/\s+/g, ' ').trim();
  return s.length > maxLen ? s.slice(0, maxLen) + '…' : s;
}

// 시군구 월별 인구 수집: 최신 월을 전월부터 최대 4개월 거슬러
// 찾는다(공표 지연 대비 — 2026-12-11 기준 파일데이터 20261130이 있어
// 202611이 최신 월일 가능성이 크다). 각 후보 월마다 같은 월의 1년
// 전도 조회해 전년 동월 대비 증감률을 구한다. 단월 조회라 3개월
// 범위 제한에 걸리지 않는다.
// ⚠️ run #11 교훈: 한 월의 프로브에서 타임아웃이 나도 월 탐색을
// 중단하지 않고 다음 월로 넘어간다. 시간 초과 패턴은 slowPatterns에
// 기록해 이후 월에서 다시 시도하지 않는다. 모든 월이 실패하면
// 월별 프로브 요약(패턴별 결과)을 전부 에러 문구에 담아, 다음
// 실패 때 detector.json만으로 원인을 알 수 있게 한다.
async function collectMonthlyPopulation() {
  const deadline = Date.now() + MONTHLY_POP_DEADLINE_MS;
  const startYm = prevMonth().yyyymm;
  const slowPatterns = new Set();
  const monthSummaries = [];
  for (let back = 0; back < 4; back++) {
    // 예산이 거의 없으면 월 탐색을 더 하지 않는다. 최신 월을 먼저
    // 프로브하고, 전 패턴이 빈 행이라 그 월 데이터가 진짜 없을 때만
    // 이전 월로 거슬러 가는 것이 원칙이다. 타임아웃·오류로 실패한
    // 월은 예산이 남을 때만 다음 월을 시도한다(run #13: 4개월×5패턴
    // 순차 탐색이 탐지기 상한을 넘겼다).
    if (back > 0 && deadline - Date.now() < 10000) break;
    const ym = ymShift(startYm, -back);
    try {
      const { pattern, cache, probeTotal, probeRegion } = await probeMonthlyPopPattern(ym, deadline, slowPatterns);
      const prevYm = ymShift(ym, -12);
      // 지역별 조회는 병렬로 한다. 제공처가 느릴 때(프로브 lv3 25초+)
      // 순차 조회는 12개 지역×전월·당월 호출이 180초 상한을 넘기기
      // 때문이다. 프로브 지역(화성시)의 당월 값은 프로브 결과를 재사용한다.
      const entries = await Promise.all(DETECTOR_REGIONS.map(async (r) => {
        // 당월과 전년 동월도 병렬로 조회한다.
        const [cur, prev] = await Promise.all([
          (r.name === probeRegion)
            ? Promise.resolve({ value: probeTotal, patternId: pattern.id })
            : monthlyPopTotalWithFallback(ym, r, pattern, cache, deadline, slowPatterns),
          monthlyPopTotalWithFallback(prevYm, r, pattern, cache, deadline, slowPatterns).catch(() => null),
        ]);
        const value = cur.value;
        const prevValue = prev ? prev.value : null;
        const trendPct = (value !== null && prevValue) ? +(((value - prevValue) / prevValue) * 100).toFixed(2) : null;
        return [r.name, { value, prevValue, trendPct, month: ym, prevMonth: prevYm, pattern: cur.patternId }];
      }));
      const byRegion = Object.fromEntries(entries);
      const okCount = Object.values(byRegion).filter((v) => validRegionTotal(v.value)).length;
      if (okCount < 10) throw new Error(`시군구 월별 인구(${ym}, ${pattern.id}): 12개 지역 중 ${okCount}개만 유효한 합계`);
      return { month: ym, prevMonth: prevYm, lv: pattern.lv, pattern: pattern.id, byRegion };
    } catch (e) {
      let summary = shortPopSummary(e.message);
      // 원시응답 진단은 첫 월 것만 남긴다(월마다 500자씩 쌓이면
      // detector.json 에러가 비대해진다). 패턴별 결과는 전부 남는다.
      // 원시응답 JSON 안에 ']'가 있어 정규식으로 구간을 자르면 깨지므로,
      // 패턴 구분자 ' | '로 나눠 각 조각의 원시응답 꼬리를 떼어낸다.
      if (monthSummaries.length > 0) {
        summary = summary.split(' | ').map((part) => stripRawSnippet(part)).join(' | ');
      }
      monthSummaries.push(`${ym}: ${summary}`);
    }
    await sleep(300);
  }
  throw new Error(`시군구 월별 인구: 유효한 월 없음 — ${monthSummaries.join(' || ')}`);
}
function scoreLogScale(n, refMax) {
  if (n === null || n === undefined) return null;
  return Math.max(0, Math.min(100, Math.round(100 * Math.log10(1 + n) / Math.log10(1 + refMax))));
}
function detectorStage(score) {
  if (score === null) return null;
  if (score >= 75) return '양호';
  if (score >= 55) return '보통';
  if (score >= 40) return '주의';
  if (score >= 30) return '위험';
  return '고위험';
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

// ---- 탐지기 12개 지역 ----
// lawdCd: 아파트 실거래가용 5자리 시군구 코드(법정동 기준, 공식 코드표
// 확인: 용인 41461/41463/41465, 천안 44131/44133, 청주 43111~43114, 그 외 단수).
// center: 상가 반경 조회용 시청/군청 기준 좌표(위도, 경도 — 공개 시청 위치 기준
// 근사값, 반경 3km 밀도 대용 신호이므로 v2에서 공식 주소 지오코딩으로 정밀화).
// sidoMatch: 인구 API 시도명 매칭용 부분 문자열, sidoCode: 학교알리미 시도 코드.
// ⚠️ 학교알리미 코드는 법정동 코드와 다르다! 공식 코드표
// (schoolinfo.go.kr 시도시군구코드.xlsx, 2026-12-11 다운로드 확인):
//  - 강원특별자치도 sido 51 (구 42 폐기), 태백시 51190 (구 42180 폐기)
//  - 전북특별자치도 sido 52 (구 45 폐기), 군산시 52130 (구 45130 폐기)
//  - 전남은 '전남광주통합특별시' sido 12로 표기됨(고흥 12740, 신안 12870)
//    — 단 통합특별시는 아직 법 시행 전이라 구 코드(46/46810·46860)가
//    현재 API에서 동작하므로, 신 코드를 먼저 시도하고 실패하면 구 코드로
//    폴백한다. 화성시도 4개 구(41591/41593/41595/41597)로 쪼개졌다고
//    표기돼 있으나 구 코드 41590이 현재 API에서 동작하므로 폴백으로 둔다.
// schoolSets: 시도할 (sidoCode, sggCode) 묶음의 우선순위 목록. 한 묶음은
// 합산할 구 코드들의 집합이다. 묶음 내 코드가 하나라도 성공해 합계가
// 0보다 크면 그 묶음을 쓰고, 아니면 다음 묶음을 시도한다.
// popStdg: 시군구 월별 인구 API(stdgSexdAgePpltn) stdgCd용 실제 대표
// 법정동 코드. 행정표준코드관리시스템(code.go.kr) 법정동코드 조회에서
// 2026-12-13에 지역별로 확인한 첫 읍면동 코드다(구가 있는 시는 구마다
// 1개): 화성 만세구 새솔동 4159110100·효행구 배양동 4159310100·
// 병점구 진안동 4159510100·동탄구 능동 4159710100, 용인 처인구 김량장동
// 4146110100·기흥구 신갈동 4146310100·수지구 풍덕천동 4146510100,
// 김포 북변동 4157010100, 천안 동남구 대흥동 4413110100·서북구 와촌동
// 4413310100, 청주 상당구 영동 4311110100·서원구 사직동 4311210100·
// 흥덕구 운천동 4311310400·청원구 우암동 4311410100, 군산 해망동
// 5213010100, 영주 영주동 4721010100, 태백 황지동 5119010100,
// 고흥 고흥읍 1274025000, 신안 지도읍 1287025000, 울릉 울릉읍
// 4794025000, 세종 반곡동 3611010100. 패딩 코드(시군구+00000)는
// run #14에서 전 월 resultCode 3(NODATA)이었다.
const DETECTOR_REGIONS = [
  { name: '화성시', province: '경기도', sidoMatch: ['경기'], lawd: ['41590'], popStdg: ['4159110100', '4159310100', '4159510100', '4159710100'], cx: 126.767, cy: 37.199, schoolSets: [[['41', '41591'], ['41', '41593'], ['41', '41595'], ['41', '41597']], [['41', '41590']]] },
  { name: '용인시', province: '경기도', sidoMatch: ['경기'], lawd: ['41461', '41463', '41465'], popStdg: ['4146110100', '4146310100', '4146510100'], cx: 127.177, cy: 37.241, schoolSets: [[['41', '41461'], ['41', '41463'], ['41', '41465']]] },
  { name: '김포시', province: '경기도', sidoMatch: ['경기'], lawd: ['41570'], popStdg: ['4157010100'], cx: 126.716, cy: 37.615, schoolSets: [[['41', '41570']]] },
  { name: '천안시', province: '충청남도', sidoMatch: ['충청남도'], lawd: ['44131', '44133'], popStdg: ['4413110100', '4413310100'], cx: 127.114, cy: 36.815, schoolSets: [[['44', '44131'], ['44', '44133']]] },
  { name: '청주시', province: '충청북도', sidoMatch: ['충청북도'], lawd: ['43111', '43112', '43113', '43114'], popStdg: ['4311110100', '4311210100', '4311310400', '4311410100'], cx: 127.489, cy: 36.642, schoolSets: [[['43', '43111'], ['43', '43112'], ['43', '43113'], ['43', '43114']]] },
  { name: '군산시', province: '전라북도', sidoMatch: ['전라북도', '전북특별자치도'], lawd: ['45130'], popStdg: ['5213010100'], cx: 126.737, cy: 35.968, schoolSets: [[['52', '52130']], [['45', '45130']]] },
  { name: '영주시', province: '경상북도', sidoMatch: ['경상북도'], lawd: ['47210'], popStdg: ['4721010100'], cx: 128.624, cy: 36.806, schoolSets: [[['47', '47210']]] },
  { name: '태백시', province: '강원특별자치도', sidoMatch: ['강원'], lawd: ['42180'], popStdg: ['5119010100'], cx: 128.986, cy: 37.165, schoolSets: [[['51', '51190']], [['42', '42180']]] },
  { name: '고흥군', province: '전라남도', sidoMatch: ['전라남도'], lawd: ['46810'], popStdg: ['1274025000'], cx: 127.285, cy: 34.608, schoolSets: [[['12', '12740']], [['46', '46810']]] },
  { name: '신안군', province: '전라남도', sidoMatch: ['전라남도'], lawd: ['46860'], popStdg: ['1287025000'], cx: 126.385, cy: 34.827, schoolSets: [[['12', '12870']], [['46', '46860']]] },
  { name: '울릉군', province: '경상북도', sidoMatch: ['경상북도'], lawd: ['47940'], popStdg: ['4794025000'], cx: 130.906, cy: 37.484, schoolSets: [[['47', '47940']]] },
  { name: '세종시', province: '세종특별자치시', sidoMatch: ['세종'], lawd: ['36110'], popStdg: ['3611010100'], cx: 127.289, cy: 36.480, schoolSets: [[['36', '36110']]] },
];

// 학교알리미 지역 학교 수: schoolSets의 묶음을 우선순위대로 시도한다.
// 묶음 내 구 코드별로 fetchSchoolCount를 호출해 성공한 구만 합산하고,
// 합계가 0보다 크면 그 묶음을 결과로 쓴다. 모든 묶음이 실패하면 에러를
// 모아 던진다. 사용한 코드 묶음은 codesUsed로 남겨 detector.json에 표기한다.
async function fetchSchoolRegion(region) {
  const sets = region.schoolSets || region.lawd.map((cd) => [[region.sidoCode, cd]]);
  const allErrors = [];
  // 한 지역 학교 조회 상한 90초: 묶음·구 코드가 많아도 이 지역에서
  // 수 분을 먹지 않는다.
  const regionDeadline = Date.now() + 90000;
  for (let si = 0; si < sets.length; si++) {
    const set = sets[si];
    let total = 0;
    let ok = false;
    const used = [];
    const errors = [];
    for (const [sidoCode, sggCode] of set) {
      if (Date.now() > regionDeadline) throw new Error(`학교알리미: ${region.name} 조회 시간 제한(90초) 초과`);
      try {
        const one = await fetchSchoolCount(sidoCode, sggCode);
        if (one.count !== null && one.count > 0) { total += one.count; ok = true; used.push(`${sidoCode}/${sggCode}`); }
        else if (one.count === 0) { used.push(`${sidoCode}/${sggCode}=0`); }
      } catch (e) { errors.push(`${sidoCode}/${sggCode}: ${String(e.message).replace(SCHOOL_KEY, '[KEY]')}`); }
    }
    if (ok && total > 0) return { count: total, codesUsed: used, setIndex: si, failedInSet: errors };
    allErrors.push(...errors);
  }
  throw new Error(allErrors.join(' | ') || '학교 수 조회 결과 없음');
}

// 학교알리미: https://www.schoolinfo.go.kr/openApi.do?apiKey=..&apiType=0(학교기본정보)
// &sidoCode=..&sggCode=.. — JSON {resultCode, resultMsg, list:[...]}.
// ⚠️ resultCode는 data.go.kr식 "00"이 아니라 문자열 "success"/"fail"이다.
// 이전 코드는 "00"/"0"만 성공으로 인정해 성공 응답까지 에러로 던졌다
// ("학교알리미: resultCode success"가 전 지역 에러의 정체).
// "fail"인 지역(운영에서 군산·태백)은 학교급 미지정 조회가 실패한 것일 수
// 있어 초·중·고·특수·그외별로 나눠 합산하고, 그래도 안 되면 resultMsg를
// 포함한 에러를 남긴다. 한 학교급만 실패해도 전체를 죽이지 않는다.
async function fetchSchoolCount(sidoCode, sggCode) {
  const base = `${SCHOOL_BASE}/openApi.do`;
  const callOnce = async (kind) => {
    await sleep(300);
    const params = { apiKey: SCHOOL_KEY, apiType: '0', sidoCode, sggCode };
    if (kind) params.schulKndCode = kind;
    const url = `${base}?${new URLSearchParams(params).toString()}`;
    let res;
    try {
      res = await fetchWithTimeout(url, { headers: { Accept: '*/*' } });
    } catch (e) {
      if (isTimeoutError(e)) throw new Error(`학교알리미: 요청 시간 초과 (${FETCH_TIMEOUT_MS / 1000}초)`);
      throw e;
    }
    const text = await res.text();
    if (!res.ok) throw new Error(`학교알리미: HTTP ${res.status}`);
    const trimmed = text.trimStart();
    if (trimmed.startsWith('{')) {
      const data = JSON.parse(text);
      const code = data.resultCode ?? data.RESULT?.resultCode;
      const msg = data.resultMsg ?? data.RESULT?.resultMsg ?? '';
      if (!isSchoolSuccessCode(code)) {
        throw new Error(`학교알리미: resultCode ${code}${msg ? ` (${msg})` : ''}`);
      }
      const rawList = data.list ?? data.items ?? [];
      const list = Array.isArray(rawList) ? rawList : [rawList];
      return list.length;
    }
    if (trimmed.startsWith('<')) {
      const gw = xmlGatewayError(text);
      if (gw) throw new Error(`학교알리미: ${gw}`);
      const code = xmlResultCode(text);
      if (code && !isSchoolSuccessCode(code)) {
        const msg = (text.match(/<resultMsg>([^<]*)<\/resultMsg>/) || [])[1] || '';
        throw new Error(`학교알리미: resultCode ${code}${msg ? ` (${msg})` : ''}`);
      }
      return parseXmlItems(text).length;
    }
    throw new Error(`학교알리미: 응답 파싱 실패 (${String(text).slice(0, 80)})`);
  };
  // 1차: 학교급 미지정(전체) 조회. 실패하면 한 번 재시도한 뒤
  // 초·중·고·특수·그외별로 나눠 합산한다. 단, 타임아웃은 재시도·
  // 학교급별 폴백을 하지 않고 바로 던진다 — 응답 없는 서버에
  // 같은 호출을 5번 더 거는 것이 run #7의 행(hang) 원인 중 하나다.
  let lastError = null;
  for (let attempt = 0; attempt < MAX_FETCH_ATTEMPTS; attempt++) {
    try {
      const count = await callOnce(null);
      if (count > 0) return { count, byKind: null };
      lastError = new Error('학교알리미: 전체 조회 결과가 비어 있음');
      break; // 빈 결과는 재시도보다 학교급별 조회가 낫다
    } catch (e) {
      lastError = e;
      if (isTimeoutError(e)) throw e;
      if (attempt + 1 < MAX_FETCH_ATTEMPTS) await sleep(RETRY_BACKOFF_MS);
    }
  }
  const byKind = {};
  let total = 0;
  let okKinds = 0;
  for (const kind of ['02', '03', '04', '05', '06']) {
    try {
      const c = await callOnce(kind);
      byKind[kind] = c;
      total += c;
      okKinds++;
    } catch (e) {
      lastError = e;
      if (isTimeoutError(e)) break; // 타임아웃이면 남은 학교급 호출 중단
    }
  }
  if (okKinds > 0 && total > 0) return { count: total, byKind };
  throw lastError || new Error('학교알리미: 학교 수 조회 실패');
}

async function collectDetector() {
  const { yyyymm } = prevMonth();
  // 1) 인구: 시군구 월별 실측(신규 API, stdgSexdAgePpltn)이 1순위.
  // 실패하면 구 연보 시도 추이로 폴백하고, 그것도 안 되면 이전
  // 실행의 추이를 level:"stale"로 재사용한다 — 어느 경로든 추이를
  // 지어내지 않는다. 월별 API가 성공하면 연보 API는 호출하지 않는다
  // (연보 API는 제공처 04 오류가 계속되고 있어 불필요한 호출을 줄인다).
  let monthlyPop = null;
  let popError = null;
  try {
    monthlyPop = await collectMonthlyPopulation();
  } catch (e) { popError = String(e.message).replace(KEY, '[KEY]'); }
  let popRows = [];
  if (!monthlyPop) {
    try {
      // 연보 폴백은 45초만 준다. 계속 04를 내는 제공처에 탐지기
      // 예산을 통째로 쓰지 않기 위해서다(run #13).
      const pop = await collectPopulation(45000);
      popRows = pop.rows || [];
    } catch (e) { popRows = []; popError = popError ? `${popError} | 연보 폴백 실패: ${String(e.message).replace(KEY, '[KEY]')}` : String(e.message).replace(KEY, '[KEY]'); }
  }
  // 이전 실행의 detector.json에서 인구 추이를 읽어 둔다.
  // 이번 인구 API가 실패했을 때만 level:"stale"로 재사용한다.
  // 지역 이름 기준으로 저장한다(이전에는 시도 기준이었으나, 월별
  // 실측은 지역 단위라 시도 키로는 재사용할 수 없기 때문이다).
  const stalePop = {};
  try {
    const prev = JSON.parse(fs.readFileSync(path.join(OUT_DIR, 'detector.json'), 'utf8'));
    for (const reg of prev.regions || []) {
      const sig = reg.signals && reg.signals.population;
      if (sig && typeof sig.trendPct === 'number' && (sig.level === 'real' || sig.level === 'real-sido')) {
        stalePop[reg.name] = {
          trendPct: sig.trendPct, latestYear: sig.latestYear, latestPop: sig.value,
          prevYear: sig.prevYear, prevPop: null, asOf: prev.updatedAt || null,
          month: sig.month || null, prevMonth: sig.prevMonth || null,
        };
      }
    }
  } catch (_) { /* 이전 파일이 없으면 stale 없음 */ }
  // 지역별 집값·상가·학교 조회는 병렬로 한다. 12개 지역을 순차로
  // 돌면 느린 제공처 하나가 탐지기 전체를 상한 너머로 밀어낸다(run #13).
  const regions = await Promise.all(DETECTOR_REGIONS.map(async (r) => {
    // 2) 집값: 구별 실거래가 조회 후 합산(중위값은 전 구 거래 합산 기준).
    let apt = { medianManwon: null, dealCount: null, status: 'error', error: null };
    try {
      const amounts = [];
      let deals = 0;
      for (const cd of r.lawd) {
        await sleep(300);
        const { items, totalCount } = await fetchXml(
          `${API_BASE}/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade`,
          { LAWD_CD: cd, DEAL_YMD: yyyymm, numOfRows: '100', pageNo: '1' },
          `아파트 실거래가 ${r.name}(${cd})`);
        for (const it of items) {
          const v = num(it.dealAmount ?? it['거래금액']);
          if (v !== null) amounts.push(v);
        }
        deals += totalCount ?? items.length;
      }
      apt = { medianManwon: median(amounts), dealCount: deals, status: 'live', error: null, lawdCodes: r.lawd };
    } catch (e) { apt = { medianManwon: null, dealCount: null, status: 'error', error: String(e.message).replace(KEY, '[KEY]') }; }
    // 3) 상가: 시청 기준 반경 3km 내 상가 수(totalCount가 전체 수).
    let com = { count: null, status: 'error', error: null };
    try {
      await sleep(300);
      const res = await fetchJson(
        `${API_BASE}/B553077/api/open/sdsc2/storeListInRadius`,
        { type: 'json', cx: String(r.cx), cy: String(r.cy), radius: '3000', numOfRows: '1', pageNo: '1' },
        `상가 ${r.name}`);
      com = { count: res.totalCount ?? res.items.length, status: 'live', error: null };
    } catch (e) { com = { count: null, status: 'error', error: String(e.message).replace(KEY, '[KEY]') }; }
    // 4) 학교: 키가 있을 때만 학교알리미 코드표 기준 학교 수.
    // schoolSets의 묶음을 우선순위대로 시도한다(강원 51/전북 52 등
    // 특별자치도 코드 변경, 전남광주통합 12, 화성 4개 구 분할 대응).
    let sch = { count: null, status: 'pending', error: null, codesUsed: null };
    if (SCHOOL_KEY) {
      try {
        const res = await fetchSchoolRegion(r);
        sch = { count: res.count, status: 'live', error: res.failedInSet.length ? `일부 코드 실패(무시됨): ${res.failedInSet.join(' | ')}` : null, codesUsed: res.codesUsed };
      } catch (e) { sch = { count: null, status: 'error', error: String(e.message).replace(SCHOOL_KEY, '[KEY]'), codesUsed: null }; }
    }
    // 인구 신호: 1순위 시군구 월별 실측(전년 동월 대비 증감률),
    // 실패 시 구 연보 시도 추이(대용), 그래도 안 되면 이전 실행 추이
    // stale 재사용. 어느 경로든 출처·수준(level)을 표기한다.
    let trend;
    let popLevel;
    let popSource = '행정안전부_법정동별(행정동 통반단위) 성/연령별 주민등록 인구수 (data.go.kr, 시군구 월별 실측)';
    let popMonth = null;
    let popPrevMonth = null;
    let staleAsOf = null;
    if (monthlyPop) {
      const mp = monthlyPop.byRegion[r.name];
      trend = {
        latestYear: mp ? Number(String(mp.month).slice(0, 4)) : null,
        latestPop: mp ? mp.value : null,
        prevYear: mp ? Number(String(mp.prevMonth).slice(0, 4)) : null,
        prevPop: mp ? mp.prevValue : null,
        trendPct: mp ? mp.trendPct : null,
      };
      popLevel = (mp && mp.value !== null) ? 'real' : 'error';
      popMonth = monthlyPop.month;
      popPrevMonth = monthlyPop.prevMonth;
    } else {
      trend = sidoTrend(popRows, r.sidoMatch);
      popLevel = trend.trendPct !== null ? 'real-sido' : (popError ? 'error' : 'missing');
      popSource = '행정안전부 통계연보 지역별 주민등록인구(시도 단위 연말 인구)';
      if (trend.trendPct === null && stalePop[r.name]) {
        const st = stalePop[r.name];
        trend = { latestYear: st.latestYear, latestPop: st.latestPop, prevYear: st.prevYear, prevPop: st.prevPop, trendPct: st.trendPct };
        popLevel = 'stale';
        staleAsOf = st.asOf;
        popMonth = st.month;
        popPrevMonth = st.prevMonth;
        popSource = '이전 실행의 인구 추이 재사용(출처 실행 시점 표기)';
      }
    }
    const popScore = scorePopTrend(trend.trendPct);
    const schoolScore = sch.count !== null ? scoreLogScale(sch.count, 150) : null;
    const comScore = com.count !== null ? scoreLogScale(com.count, 10000) : null;
    const aptScore = apt.dealCount !== null ? scoreLogScale(apt.dealCount, 200) : null;
    // 가중합(인구 35 + 학교 25 + 상가 20 + 집값 20) — 없는 신호는 가중치를 제외하고 재정규화.
    const parts = [
      { w: 35, s: popScore }, { w: 25, s: schoolScore }, { w: 20, s: comScore }, { w: 20, s: aptScore },
    ].filter((p) => p.s !== null);
    const wSum = parts.reduce((a, p) => a + p.w, 0);
    const score = parts.length ? Math.round(parts.reduce((a, p) => a + p.w * p.s, 0) / wSum) : null;
    return {
      name: r.name, province: r.province, lawdCodes: r.lawd, score, stage: detectorStage(score),
      signals: {
        population: { score: popScore, value: trend.latestPop, trendPct: trend.trendPct, latestYear: trend.latestYear, prevYear: trend.prevYear, month: popMonth, prevMonth: popPrevMonth, error: popError, staleAsOf, source: popSource, level: popLevel },
        school: { score: schoolScore, count: sch.count, status: sch.status, error: sch.error, codesUsed: sch.codesUsed, source: '학교알리미 공시정보(학교기본정보)', level: sch.status === 'live' ? 'real' : sch.status },
        commercial: { score: comScore, count: com.count, radiusM: 3000, center: { cx: r.cx, cy: r.cy }, status: com.status, error: com.error, source: '소상공인시장진흥공단 상가(상권)정보(반경 조회)', level: com.status === 'live' ? 'real' : 'error' },
        apt: { score: aptScore, medianManwon: apt.medianManwon, dealCount: apt.dealCount, period: yyyymm, status: apt.status, error: apt.error, source: '국토교통부 아파트 매매 실거래가', level: apt.status === 'live' ? 'real' : 'error' },
      },
      weightsUsed: parts.map((p) => p.w),
    };
  }));
  const scored = regions.filter((r) => typeof r.score === 'number');
  return {
    file: 'detector.json', project: 'detector', projectName: '사라지는 동네 탐지기',
    source: 'data.go.kr 주민등록인구(시군구 월별)·상가·아파트 실거래가 + 학교알리미 공시정보',
    period: { aptMonth: yyyymm, populationMonth: monthlyPop ? monthlyPop.month : null, populationPrevMonth: monthlyPop ? monthlyPop.prevMonth : null, populationLv: monthlyPop ? monthlyPop.lv : null, populationPattern: monthlyPop ? monthlyPop.pattern : null },
    note: '인구 신호는 시군구 월별 실측이다: 행정안전부_법정동별 성/연령별 주민등록 인구수(1741000/stdgSexdAgePpltn/selectStdgSexdAgePpltn — 카탈로그 contentUrl에는 오퍼레이션명이 빠져 있어 bare 경로로는 게이트웨이 400/12 "서비스 없음"이 났다. 2026-12-11 더미 키 프로브로 확인하고 경로를 고쳤다, lv=2 시군구 단위, 단월 조회, 등록구분 전체, stdgCd 필수·numOfRows≤100 — 공식 상세 스펙 확인)에서 최신 월과 1년 전 동월의 시군구 합계를 구해 전년 동월 대비 증감률로 점수를 낸다. run #14(2026-12-13)에서는 패딩 코드(시군구+00000) 전 패턴·전 월이 resultCode 3(NODATA)이어서, stdgCd를 행정표준코드표의 실제 대표 법정동 코드로 바꾸고 lv6/lv3/lv2/lv4-실코드 패턴을 화성시 기준으로 프로브해 검증된 첫 패턴을 쓴다(채택 패턴은 period.populationPattern). resultCode 실패에도 HTTP 상태·resultMsg·원시응답 첫 500자를 에러에 남긴다. run #12(2026-12-13)에서는 전 패턴·전 월이 응답 행 없음이었는데, 스펙 resList가 head+items뿐이라 JSON 봉투가 표준 response.body와 달라 파서가 행을 놓친 것으로 보고 봉투 파싱을 head/items까지 넓히고 JSON 빈 행 시 XML 폴백 조회와 원시응답(키 마스킹 500자) 진단을 넣었다. run #11(2026-12-11)에서 lv=3이 20초 타임아웃으로 월 탐색 전체가 중단돼, 인구 조회 전용 타임아웃을 60초로 늘리고 시간 초과 패턴은 이후 월에서 건너뛰며, 실패 시 월별 프로브 요약(패턴별 결과)을 에러 문구에 전부 담는다. 월별 API가 실패하면 구 연보 시도 추이(level:"real-sido")로 폴백하고, 그것도 안 되면 이전 실행의 추이를 level:"stale"로 재사용하고 출처 시점을 표기한다(추이를 지어내지 않는다). 상가 신호는 시청 기준 반경 3km 내 상가 수, 집값 신호는 전월 실거래 건수(로그 스케일), 학교 신호는 학교 수(로그 스케일, 학교알리미 공식 시도시군구코드표 기준 — 강원 51/전북 52 특별자치도 코드 적용)다. 학교 신호는 SCHOOL_INFO_KEY 시크릿이 등록돼야 실제 데이터가 된다.',
    schoolKeyPresent: Boolean(SCHOOL_KEY),
    averageScore: scored.length ? Math.round(scored.reduce((a, r) => a + r.score, 0) / scored.length) : null,
    regions,
  };
}

// 수집기 메타: 실패했을 때 어떤 파일을 건드릴지 함수 이름에서 추측하지
// 않는다. 이전에는 collectTide 실패 시 tide.json(존재하지 않는 파일)에
// 스텁을 쓰는 식으로 이름 규칙에 기대고 있었다. 탐지기는 인구 프로브
// 예산 때문에 상한이 10분이고, 나머지는 5분이다.
const COLLECTORS = [
  { file: 'water.json', collect: collectWater },
  { file: 'algae.json', collect: collectAlgae },
  { file: 'tidal.json', collect: collectTide },
  { file: 'soil.json', collect: collectSoil },
  { file: 'price.json', collect: collectPrice },
  { file: 'fire.json', collect: collectFire },
  { file: 'building.json', collect: collectBuilding },
  { file: 'population.json', collect: collectPopulation },
  { file: 'commercial.json', collect: collectCommercial },
  { file: 'apt.json', collect: collectApt },
  { file: 'detector.json', collect: collectDetector, timeoutMs: DETECTOR_COLLECTOR_TIMEOUT_MS },
];

// 파일 쓰기는 임시 파일 + rename으로 원자적으로 한다. 쓰다 죽은
// 반쪽 JSON이 라이브에 남지 않게 하기 위해서다.
function writeJsonAtomic(filePath, obj) {
  const tmp = `${filePath}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2) + '\n');
  fs.renameSync(tmp, filePath);
}

function readPreviousLive(file, outDir = OUT_DIR) {
  try {
    const prev = JSON.parse(fs.readFileSync(path.join(outDir, file), 'utf8'));
    return prev && prev.status === 'live' ? prev : null;
  } catch (_) { return null; }
}

// ⚠️ 가장 중요한 수정 (run #13, 2026-12-13): 수집이 실패하거나
// 시간 초과해도 이전 live 파일을 에러 스텁으로 덮지 않는다.
// 이전 live가 있으면 지역·점수를 그대로 보존하고, status는 'live'로
// 유지한 채(사이트 loadLive가 status live인 파일만 읽는다) 원래
// updatedAt(데이터 신선도를 속이지 않는다)에 lastAttemptAt/lastError만
// 덧붙인다. 이전 live가 없을 때만 에러 스텁을 쓴다. 느린 제공처
// 한 곳이 라이브 사이트를 비우는 일은 다시 없어야 한다.
function writeCollectorFailure(file, msg, updatedAt, outDir = OUT_DIR) {
  const filePath = path.join(outDir, file);
  const prev = readPreviousLive(file, outDir);
  if (prev) {
    const preserved = { ...prev, preserved: true, lastAttemptAt: updatedAt, lastError: msg };
    writeJsonAtomic(filePath, preserved);
    return {
      status: 'live', preserved: true, project: prev.project || file.replace('.json', ''),
      updatedAt: prev.updatedAt || updatedAt, lastAttemptAt: updatedAt, lastError: msg,
    };
  }
  const out = { updatedAt, status: 'error', error: msg, project: file.replace('.json', '') };
  writeJsonAtomic(filePath, out);
  return { status: 'error', error: msg, updatedAt };
}

async function runCollectors(collectors = COLLECTORS, updatedAt = new Date().toISOString(), outDir = OUT_DIR) {
  fs.mkdirSync(outDir, { recursive: true });
  const manifest = { updatedAt, source: 'data.go.kr', files: {} };
  // --only 로컬 테스트가 기존 매니페스트의 다른 파일 항목을 지우지 않게 병합한다.
  if (collectors.length < COLLECTORS.length) {
    try {
      const prev = JSON.parse(fs.readFileSync(path.join(outDir, 'index.json'), 'utf8'));
      if (prev && prev.files) manifest.files = { ...prev.files };
    } catch (e) { /* 기존 매니페스트 없음 */ }
  }
  let waterLive = false;
  for (const meta of collectors) {
    const label = meta.collect.name;
    const timeoutMs = meta.timeoutMs || COLLECTOR_TIMEOUT_MS;
    try {
      // 수집기당 상한(탐지기 10분, 그 외 5분): 어떤 수집기든 상한을
      // 넘기면 실패로 기록하고 다음 수집기로 넘어간다. run #7처럼
      // 워크플로 전체가 멈추는 일을 막는 마지막 안전장치다.
      // Promise.race는 underlying 작업을 취소하지 않지만, 수집기는
      // 파일을 직접 쓰지 않고 데이터만 돌려주므로 늦게 끝나도
      // 라이브 파일을 덮지 않는다.
      const data = await Promise.race([
        meta.collect(),
        new Promise((_, reject) => setTimeout(
          () => reject(new Error(`${label}: 수집 시간 제한(${timeoutMs >= 60000 ? `${Math.round(timeoutMs / 60000)}분` : `${Math.round(timeoutMs / 1000)}초`}) 초과`)),
          timeoutMs)),
      ]);
      const out = { updatedAt, status: 'live', ...data };
      writeJsonAtomic(path.join(outDir, data.file), out);
      manifest.files[data.file] = { status: 'live', project: data.project, updatedAt };
      if (data.file === 'water.json') waterLive = true;
      console.log(`OK ${data.file} (${data.project})`);
    } catch (e) {
      const msg = String(e && e.message ? e.message : e).replace(KEY, '[KEY]');
      console.error(`FAIL ${meta.file}: ${msg}`);
      try {
        manifest.files[meta.file] = writeCollectorFailure(meta.file, msg, updatedAt, outDir);
      } catch (_) {
        manifest.files[meta.file] = { status: 'error', error: msg, updatedAt };
      }
    }
    await sleep(300);
  }
  writeJsonAtomic(path.join(outDir, 'index.json'), manifest);
  return { manifest, waterLive };
}

async function main() {
  if (!KEY) {
    console.error('ERROR: DATA_GO_KR_KEY가 없습니다.');
    console.error('  로컬: cp .env.example .env 후 .env에 data.go.kr Decoding 키를 넣으세요 (.env는 GitHub에 올라가지 않습니다).');
    console.error('  GitHub Actions: Secrets에 DATA_GO_KR_KEY를 등록하세요.');
    process.exit(2);
  }
  // 로컬 빠른 테스트: --only=detector / --only=water,detector 처럼 일부 수집기만 실행.
  // 전체 워크플로를 돌리지 않고 파라미터를 빠르게 검증하기 위한 것이다.
  const onlyArg = process.argv.find((a) => a.startsWith('--only='));
  let collectors = COLLECTORS;
  if (onlyArg) {
    const wanted = onlyArg.slice('--only='.length).split(',').map((x) => x.trim()).filter(Boolean);
    collectors = COLLECTORS.filter((c) => wanted.includes(c.file.replace(/\.json$/, '')) || wanted.includes(c.file));
    if (!collectors.length) {
      console.error(`ERROR: --only=${wanted.join(',')} 에 맞는 수집기가 없습니다. 가능한 값: ${COLLECTORS.map((c) => c.file.replace(/\.json$/, '')).join(', ')}`);
      process.exit(2);
    }
    console.log(`--only 모드: ${collectors.map((c) => c.file).join(', ')} 만 수집합니다.`);
  }
  const updatedAt = new Date().toISOString();
  const { waterLive } = await runCollectors(collectors, updatedAt, OUT_DIR);
  console.log(`DONE updatedAt=${updatedAt} waterLive=${waterLive}`);
  const ranWater = collectors.some((c) => c.file === 'water.json');
  if (ranWater && !waterLive) { console.error('ERROR: 수돗물 점수가 live가 아니므로 종료 코드 1'); process.exit(1); }
}

if (require.main === module) main();

module.exports = { parseJsonEnvelope, extractJsonItems, pickCI, rawSnippet, fetchJson, WATER_TIMEOUT_MS, scoreWater, scoreSoil, scoreTide, median, parseXmlItems, num, findLatestWaterMonth, scorePopTrend, scoreLogScale, detectorStage, sidoTrend, popRowFields, DETECTOR_REGIONS, fetchSchoolCount, fetchSchoolRegion, collectPopulation, collectDetector, collectMonthlyPopulation, monthlyPopRowFields, aggregateMonthlyPop, matchMonthlyPopToRegions, ymShift, xmlGatewayError, isSchoolSuccessCode, fetchWithTimeout, isTimeoutError, FETCH_TIMEOUT_MS, COLLECTOR_TIMEOUT_MS, DETECTOR_COLLECTOR_TIMEOUT_MS, COLLECTORS, runCollectors, writeCollectorFailure, readPreviousLive, writeJsonAtomic, POP_TIMEOUT_MS, MONTHLY_POP_DEADLINE_MS, MONTHLY_POP_PATTERNS, validRegionTotal, fetchMonthlyPopItems, monthlyPopTotalForRegion, probeMonthlyPopPattern, shortPopSummary, popPrefixes, regionTotalFromAgg, stripRawSnippet, resultCodeError, monthlyPopTotalWithFallback };
