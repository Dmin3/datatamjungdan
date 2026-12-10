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
  const gauge = p.score!=null ? `<div class="gauge"><i style="width:${p.score}%"></i></div><div style="font-size:13px;color:var(--muted)">예시 점수 <b style="color:var(--ink)">${p.score}점</b></div>` : '';
  const hook = p.hook ? `<p class="hook">“${p.hook}”</p>` : '';
  return `<article class="card reveal in"><div class="meta">${p.seriesName} · ${p.launch||''}</div><h3>${p.name}</h3>${hook}<p>${p.desc}</p>${gauge}<div class="foot"><span><span class="badge ${p.series}">${p.seriesName}</span> · ${p.status}</span><span class="card-actions"><button type="button" class="share-btn" data-share="${p.page}" data-title="${p.name} — 데이터탐정단" aria-label="${p.name} 공유하기">공유</button><a class="arrow" href="${p.page}">보기 →</a></span></div></article>`;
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
  const n=document.getElementById('count'); if(n) n.textContent=list.length+'개 프로젝트';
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
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('in')}),{threshold:.1});
  document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
  const q=document.getElementById('q');
  const list=document.getElementById('regions');
  function renderRegions(filter){
    if(!list) return;
    const rows=REGIONS.filter(r=>!filter||r.name.includes(filter));
    list.innerHTML=rows.length?rows.map(r=>`<tr><td>${r.rank}위</td><td><b>${r.name}</b></td><td>${r.score}점</td><td>${r.stage}</td></tr>`).join(''):'<tr><td colspan="4">예시 데이터에 없는 지역입니다. (실제 데이터 연결 후 전체 167개 시·군·구를 검색할 수 있습니다)</td></tr>';
  }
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
