/* Case Tracker PROTOTYPE, ADMIN view. SUPER minimal: the folder's name and 4 stations, nothing else (owner, 2026-12-30).
   A station is TICKED once it is finished (its closing step is done; the rule lives in steps.js). The ringed point = where it is now.
   A folder leaves once «صدور الفيزا» is ticked. No folders → one quiet empty state.
   Reads his events (same browser storage), read only: no notes, no who, no time. Tapping a circle shows that station's steps (done / left). */
(()=>{'use strict';
const T=window.TRK, {KEY,STATIONS}=T, ST=STATIONS.slice(1), LB=ST,   /* full station names on the admin phone (owner, 2026-12-30) */ END=ST.length-1, view=document.getElementById('adm-view');
let S, seen={}, leaving={}, openP=null;   // openP = {c, i}: the station whose steps are shown (one at a time)
const L=window.TRKS||{live:false}, LIVE=L.live, CK=LIVE?L.cacheKey:null;
const load=()=>{ try{ S=JSON.parse(localStorage.getItem(LIVE?CK:KEY))||{cases:[],ev:[]}; }catch(_){ S={cases:[],ev:[]}; } S.cases=S.cases.filter(c=>!c.born); };
if(!LIVE&&L.local===false){ L.wall('افتح الرابط الذي وصلك','يفتح التطبيق من الرابط الخاص بهاتفك مرة واحدة، ثم يبقى محفوظًا.'); return; }

/* reading his events: the same rules as his app */
const last=(c,s)=>{ for(let i=S.ev.length-1;i>=0;i--){ const e=S.ev[i]; if(e.c===c&&e.s===s) return e.on?e:null; } return null; };
const done=(c,k)=>!!last(c.id,k);
function pos(c){ const d=T.stationsDone(k=>done(c,k)); let a=-1; for(let i=1;i<d.length;i++) if(d[i]) a=i-1; return a; }   // furthest finished station: -1 none … END = visa issued

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* empty state (owner, 2026-12-30): a quiet outline icon, one title, one line — no cartoon, no numbers */
const EMPTY=`<div class="a-empty" role="status"><span class="a-eic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M8.5 13.5h7"/></svg></span>
  <h2>لا معاملات قيد المتابعة</h2><p>تظهر هنا كل معاملة قانونية مفتوحة والمرحلة التي وصلت إليها.</p></div>`;
const CHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

/* a stepper line (best practice): finished stations filled with a tick, the current one ringed, the rest hollow; the line runs up to where it is */
const pct=a=>Math.min(1,(a+1)/END);
/* tap a circle (owner, 2027-01-02): that station's steps, read only — what is done ✓ and what is left, no days */
const stepsOf=i=>T.STEPS.filter(s=>s.st===i+1), cnt=(c,i)=>{ const l=stepsOf(i); return [l.filter(s=>done(c,s.k)).length,l.length]; };
function panel(c,i){ const k=cnt(c,i);
  return `<div class="a-panel"><h3>${ST[i]}<small>${k[0]} من ${k[1]}</small></h3><ul>${stepsOf(i).map(s=>{ const d=done(c,s.k);
    return `<li class="${d?'done':''}${s.sys?' auto':''}"><span class="a-box" aria-hidden="true">${d?CHECK:''}</span><span>${s.t}</span><span class="a-sr">${d?'تمّت':'لم تتمّ'}</span></li>`; }).join('')}</ul></div>`; }
view.addEventListener('click',e=>{ const b=e.target.closest('.a-dot'); if(!b) return; const c=b.dataset.c, i=+b.dataset.i;
  openP=openP&&openP.c===c&&openP.i===i?null:{c,i}; draw(); });
function draw(){
  const now=Date.now();
  S.cases.forEach(c=>{ const a=pos(c); if(a<END) delete leaving[c.id];
    else if(seen[c.id]!==undefined&&!leaving[c.id]){ leaving[c.id]=now; setTimeout(draw,1700); } });   // just finished: show the full line, then let it go
  const l=S.cases.map(c=>({c,a:pos(c)})).filter(x=>x.a<END||(leaving[x.c.id]&&now-leaving[x.c.id]<1600)).reverse();
  if(!l.length){ view.innerHTML=EMPTY; seen={}; return; }  // nothing open: one calm, professional empty state
  view.innerHTML=`<div class="a-head" aria-hidden="true"><span class="a-labels">${LB.map(s=>`<span>${esc(s).replace(' ','<br>')}</span>`).join('')}</span></div>`+
    l.map(x=>{ const was=seen[x.c.id], moved=was!==undefined&&was!==x.a, out=x.a>=END;
      return `<div class="a-row${out?' a-out':moved?' a-new':''}" role="group" aria-label="${esc(x.c.name)}: ${out?'صدرت الفيزا':'عند '+ST[x.a+1]}"><b>${esc(x.c.name)}</b>
      <span class="a-line"><span class="a-fill" style="--p:${pct(moved?was:x.a)}" data-to="${pct(x.a)}" aria-hidden="true"></span>
      ${ST.map((s,i)=>{ const o=openP&&openP.c===x.c.id&&openP.i===i, k=cnt(x.c,i);
        return `<button type="button" class="a-dot${o?' sel':''}" data-c="${esc(x.c.id)}" data-i="${i}" aria-expanded="${o}" aria-label="${s}: ${k[0]} من ${k[1]}"><i class="${i<=x.a?'done':i===x.a+1?'here':''}">${i<=x.a?CHECK:''}</i></button>`; }).join('')}</span>
      ${out?'':`<span class="a-sub" aria-hidden="true">${ST.map((s,i)=>`<small>${i===x.a+1?(k=>`${k[0]} من ${k[1]}`)(cnt(x.c,i)):''}</small>`).join('')}</span>`}
      ${openP&&openP.c===x.c.id?panel(x.c,openP.i):''}</div>`; }).join('');
  requestAnimationFrame(()=>requestAnimationFrame(()=>view.querySelectorAll('.a-fill').forEach(f=>f.style.setProperty('--p',f.dataset.to))));   // the line grows to its new place
  seen={}; l.forEach(x=>{ if(x.a<END) seen[x.c.id]=x.a; });
}
/* live: a tick on his phone moves the folder at once */
addEventListener('storage',e=>{ if(!LIVE&&e.key===KEY){ load(); draw(); } else if(e.key==='tracker_theme'&&e.newValue) document.documentElement.dataset.theme=e.newValue; });
load(); draw();
/* the REAL app: read only, from the server; refreshed every 10 s while the screen is on */
if(LIVE){
  document.title='معاملاتي · الإدارة';
  async function pull(){ try{ const j=await L.call('state');
      if(j.role==='employee'){ location.replace('index.html'+location.search+location.hash); return; }
      S={cases:(j.cases||[]).map(c=>({id:c.id,name:c.name})),ev:(j.ev||[]).map(e=>({c:e.c,s:e.s,on:e.on})).concat(...(j.cases||[]).map(c=>[c.scan&&{c:c.id,s:'scan',on:true},c.visain&&{c:c.id,s:'visain',on:true}].filter(Boolean)))};
      try{ localStorage.setItem(CK,JSON.stringify(S)); }catch(_){} draw(); }
    catch(e){ if(e.denied) L.denied(e); } }
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) pull(); });
  setInterval(()=>{ if(!document.hidden) pull(); },10000); pull();
}
})();
