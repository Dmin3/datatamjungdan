function cardHTML(p){
  const gauge = p.score!=null ? `<div class="gauge"><i style="width:${p.score}%"></i></div><div style="font-size:13px;color:var(--muted)">예시 점수 <b style="color:var(--ink)">${p.score}점</b></div>` : '';
  return `<article class="card reveal in"><div class="meta">${p.no} · ${p.seriesName}</div><h3>${p.name}</h3><p>${p.desc}</p>${gauge}<div class="foot"><span><span class="badge ${p.series}">${p.seriesName}</span> · ${p.status}</span><a class="arrow" href="${p.page}">보기 →</a></div></article>`;
}
function renderCards(filter){
  const el=document.getElementById('cards'); if(!el) return;
  const list=PROJECTS.filter(p=>!filter||filter==='all'||p.series===filter);
  el.innerHTML=list.map(cardHTML).join('');
  const n=document.getElementById('count'); if(n) n.textContent=list.length+'개 프로젝트';
}
document.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('.chip').forEach(c=>c.addEventListener('click',()=>{
    document.querySelectorAll('.chip').forEach(x=>x.classList.remove('active'));
    c.classList.add('active'); renderCards(c.dataset.filter);
  }));
  renderCards('all');
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('in')}),{threshold:.1});
  document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
  // detector search
  const q=document.getElementById('q');
  const list=document.getElementById('regions');
  function renderRegions(filter){
    if(!list) return;
    const rows=REGIONS.filter(r=>!filter||r.name.includes(filter));
    list.innerHTML=rows.length?rows.map(r=>`<tr><td>${r.rank}위</td><td><b>${r.name}</b></td><td>${r.score}점</td><td>${r.stage}</td></tr>`).join(''):'<tr><td colspan="4">예시 데이터에 없는 지역입니다. (실제 데이터 연결 후 전체 167개 시·군·구를 검색할 수 있습니다)</td></tr>';
  }
  if(q) q.addEventListener('input',()=>renderRegions(q.value.trim()));
  renderRegions('');
  // calculator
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
