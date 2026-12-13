function toast(msg){
  let t=document.getElementById('toast');
  if(!t){t=document.createElement('div');t.id='toast';document.body.appendChild(t);}
  t.textContent=msg;t.classList.add('show');
  clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2200);
}
async function copyText(text){
  try{await navigator.clipboard.writeText(text);return true;}
  catch(e){
    try{const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();return true;}
    catch(e2){return false;}
  }
}
function cleanSharePath(u){
  if(!u) return '';
  if(u==='index.html') return '';
  return u.replace(/\.html$/,'');
}
async function shareUrl(url,title){
  const full=new URL(cleanSharePath(url),location.href).href;
  if(navigator.share){
    try{await navigator.share({title:title||document.title,url:full});return;}
    catch(e){if(e&&e.name==='AbortError')return;}
  }
  const ok=await copyText(full);
  toast(ok?'링크 복사됨':'링크 복사에 실패했어요. 주소창 URL을 복사해주세요.');
}
function cardHTML(p){
  const gauge = p.score!=null ? `<div class="gauge" data-live-gauge><i style="width:${p.score}%"></i></div><div style="font-size:13px;color:var(--muted)"><span data-live-label>${p.scoreLabel || '예시 점수'}</span> <b style="color:var(--ink)" data-live-score>${p.score}점</b></div>` : '';
  const hook = p.hook ? `<p class="hook">“${p.hook}”</p>` : '';
  return `<article class="card reveal in" data-live-project="${p.id}"><div class="meta">${p.seriesName} · ${p.launch||''}</div><h3>${p.name}</h3>${hook}<p>${p.desc}</p>${gauge}<div class="foot"><span><span class="badge ${p.series}">${p.seriesName}</span> · ${p.status}</span><span class="card-actions"><button type="button" class="share-btn" data-share="${p.page}" data-title="${p.name} — 데이터탐정단" aria-label="${p.name} 공유하기">공유</button><a class="arrow" href="${p.page}">보기 →</a></span></div></article>`;
}
// ---- 실제 데이터 (data/live/*.json) — 없거나 실패하면 예시 그대로 둔다 ----
// live 파일 스키마: {updatedAt, status:"live", project, averageScore?, score?, regions?, ...}
// 점수가 있는 파일만 카드/히어로 점수를 바꾼다. status가 "live"가 아니면 건드리지 않는다.
const LIVE_SCORE_FILES = { water: 'water.json', detector: 'detector.json' };
// 탐지기 실제 지역(없으면 data.js의 예시 REGIONS를 쓴다).
let liveRegions = null;
function applyDetectorLive(d) {
  if (!Array.isArray(d.regions) || !d.regions.length) return;
  liveRegions = d.regions.map((r, i) => ({ rank: i + 1, name: r.name, score: r.score, stage: r.stage, live: true }));
  const avg = typeof d.averageScore === 'number' ? d.averageScore : null;
  const avgCell = document.querySelector('[data-detector-avg]');
  if (avgCell && avg !== null) {
    const b = avgCell.querySelector('b'); const s = avgCell.querySelector('span');
    if (b) b.textContent = avg;
    if (s) s.textContent = d.regions.length + '개 지역 평균 · 실제 데이터';
  }
  const note = document.querySelector('#search .sec-head p:last-child');
  if (note) {
    // 인구 신호 수준은 배치 결과(regions[].signals.population.level)를 그대로 따른다.
    // 수집 실패(error/missing)면 반영됐다고 쓰지 않는다.
    const levels = d.regions.map(r => r.signals && r.signals.population && r.signals.population.level);
    let popText = '인구 신호는 수집에 실패해 아직 점수에 반영되지 않았습니다.';
    if (levels.length && levels.every(l => l === 'real')) popText = '인구는 시·군·구 월별 실측(전년 동월 대비)입니다.';
    else if (levels.some(l => l === 'real')) popText = '인구는 일부 지역만 시·군·구 월별 실측이 반영됐습니다.';
    else if (levels.some(l => l === 'real-sido')) popText = '인구는 시도 단위 연말 인구 추이(대용)입니다.';
    else if (levels.some(l => l === 'stale')) popText = '인구는 이전 실행의 추이를 재사용했습니다.';
    note.textContent = '아래는 실제 공공데이터로 계산한 ' + d.regions.length + '개 지역 점수입니다. 업데이트 ' + fmtDate(d.updatedAt) + '. 학교·상가·집값은 지역별 실측이고, ' + popText;
  }
  const q = document.getElementById('q');
  renderRegions(q ? q.value.trim() : '');
}
function fmtDate(iso){ try{ return new Date(iso).toISOString().slice(0,10); }catch(e){ return ''; } }
function applyLiveScore(projectId, score, updatedAt){
  if (typeof score !== 'number') return;
  document.querySelectorAll(`[data-live-project="${projectId}"]`).forEach(card => {
    const b = card.querySelector('[data-live-score]') || card.querySelector('.score-row b');
    const g = card.querySelector('[data-live-gauge] i') || card.querySelector('.gauge i');
    const l = card.querySelector('[data-live-label]') || card.querySelector('.score-row span');
    if (b) b.textContent = score + '점';
    if (g) g.style.width = score + '%';
    if (l) l.textContent = '실제 데이터 · ' + fmtDate(updatedAt);
  });
  document.querySelectorAll(`[data-live-hero="${projectId}"]`).forEach(hero => {
    const em = hero.querySelector('h2 em');
    const micro = hero.querySelector('.micro');
    const g = hero.querySelector('.gauge i');
    const note = hero.querySelector('p:not(.micro)');
    if (em) em.textContent = score + '점';
    if (micro) micro.textContent = '실제 데이터 · 업데이트 ' + fmtDate(updatedAt);
    if (g) g.style.width = score + '%';
    if (note) note.textContent = '실제 공공데이터로 계산한 점수입니다. 월 1회 배치로 갱신됩니다.';
  });
  document.querySelectorAll(`[data-live-note="${projectId}"]`).forEach(note => {
    note.innerHTML = '이 페이지의 점수는 실제 공공데이터로 계산했습니다(업데이트 ' + fmtDate(updatedAt) + '). 월 1회 배치로 갱신됩니다. 출처: data.go.kr';
  });
}
function liveBoxHTML(d){
  const date = fmtDate(d.updatedAt);
  let rows = '';
  if (Array.isArray(d.regions)) {
    rows = '<ul>' + d.regions.filter(r => typeof r.score === 'number')
      .map(r => `<li>${r.name} — <b>${r.score}점</b>${r.notes && r.notes.length ? ' (' + r.notes.join(', ') + ')' : ''}</li>`).join('') + '</ul>';
    if (!rows.includes('<li>')) rows = '<p>이번 배치에서 점수를 낸 지역이 없습니다.</p>';
  } else if (typeof d.score === 'number') {
    rows = `<p>샘플 기준 점수 <b>${d.score}점</b>${d.notes ? ' — ' + d.notes.join(', ') : ''}</p>`;
  } else if (typeof d.medianDealAmountManwon === 'number') {
    rows = `<p>거래 ${d.dealCount}건 · 중위 거래가 <b>${d.medianDealAmountManwon.toLocaleString()}만 원</b> (${d.period})</p>`;
  } else if (typeof d.storeCount === 'number') {
    rows = `<p>상가 ${d.storeCount}곳 (반경 ${d.sampleLocation ? d.sampleLocation.radiusM + 'm' : ''})</p>`;
  } else if (Array.isArray(d.rows)) {
    rows = '<ul>' + d.rows.slice(0, 8).map(r => `<li>${Object.values(r).join(' · ')}</li>`).join('') + '</ul>';
  }
  const note = d.note ? `<p style="font-size:13px">${d.note}</p>` : '';
  return `<p class="micro">실제 데이터 · 업데이트 ${date}</p>${rows}${note}<p style="font-size:12px;color:var(--muted)">출처: ${d.source || ''}</p>`;
}
async function loadLive(){
  let manifest;
  try {
    const res = await fetch('data/live/index.json');
    if (!res.ok) return;
    manifest = await res.json();
  } catch (e) { return; }
  if (!manifest || !manifest.files) return;
  for (const [file, meta] of Object.entries(manifest.files)) {
    if (meta.status !== 'live') continue;
    let d;
    try {
      const res = await fetch('data/live/' + file);
      if (!res.ok) continue;
      d = await res.json();
    } catch (e) { continue; }
    if (!d || d.status !== 'live') continue;
    const score = typeof d.averageScore === 'number' ? d.averageScore : (typeof d.score === 'number' ? d.score : null);
    if (score !== null && LIVE_SCORE_FILES[d.project]) applyLiveScore(d.project, score, d.updatedAt);
    if (d.project === 'detector') applyDetectorLive(d);
    document.querySelectorAll(`[data-live-file="${file}"]`).forEach(box => { box.innerHTML = liveBoxHTML(d); });
  }
}
function currentFilter(){const a=document.querySelector('.chip.active');return a?a.dataset.filter:'all';}
function renderCards(filter){
  const el=document.getElementById('cards'); if(!el) return;
  let list=PROJECTS.filter(p=>!filter||filter==='all'||p.series===filter);
  const sortEl=document.getElementById('sort');
  const sort=sortEl?sortEl.value:'rank';
  if(sort==='score') list=list.slice().sort((a,b)=>(b.score||0)-(a.score||0));
  else list=list.slice().sort((a,b)=>a.rank-b.rank);
  el.innerHTML=list.map(cardHTML).join('');
  const n=document.getElementById('count'); if(n) n.textContent=list.length+'개 지수';
}
function renderSeriesList(seriesId){
  const el=document.getElementById('series-cards'); if(!el) return;
  const list=PROJECTS.filter(p=>p.series===seriesId).slice().sort((a,b)=>a.rank-b.rank);
  el.innerHTML=list.map(cardHTML).join('');
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-share]');
  if(b){e.preventDefault();shareUrl(b.getAttribute('data-share'),b.getAttribute('data-title')||document.title);}
});
function renderRegions(filter) {
  const list = document.getElementById('regions');
  if (!list) return;
  const rows = (liveRegions || REGIONS).filter(r => !filter || r.name.includes(filter));
  list.innerHTML = rows.length ? rows.map(r => `<tr><td>${r.rank}위</td><td><b>${r.name}</b></td><td>${r.score}점</td><td>${r.stage}</td></tr>`).join('') : '<tr><td colspan="4">해당 지역이 없습니다. (현재 측정 지역 12곳만 검색할 수 있습니다)</td></tr>';
}
document.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('.chip').forEach(c=>c.addEventListener('click',()=>{
    document.querySelectorAll('.chip').forEach(x=>x.classList.remove('active'));
    c.classList.add('active'); renderCards(c.dataset.filter);
  }));
  const sortEl=document.getElementById('sort');
  if(sortEl) sortEl.addEventListener('change',()=>renderCards(currentFilter()));
  renderCards('all');
  const seriesEl=document.getElementById('series-cards');
  if(seriesEl) renderSeriesList(seriesEl.dataset.series);
  loadLive();
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('in')}),{threshold:.1});
  document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
  const q=document.getElementById('q');
  if(q) q.addEventListener('input',()=>renderRegions(q.value.trim()));
  renderRegions('');
  const ids=['pop','school','shop','price'];
  function calc(){
    const get=id=>{const el=document.getElementById(id); return el?+el.value:50};
    ids.forEach(id=>{const el=document.getElementById(id+'-v'); if(el) el.textContent=get(id)});
    const s=Math.round(get('pop')*.35+get('school')*.25+get('shop')*.2+get('price')*.2);
    const out=document.getElementById('calc-score'); if(out) out.textContent=s+'점';
    const st=document.getElementById('calc-stage'); if(st) st.textContent=s>=75?'양호 — 지금은 안전한 동네':s>=55?'보통 — 신호를 지켜볼 동네':s>=40?'주의 — 변화가 필요한 동네':'위험 — 소멸 신호가 강한 동네';
  }
  ids.forEach(id=>{const el=document.getElementById(id); if(el) el.addEventListener('input',calc)});
  calc();
});
