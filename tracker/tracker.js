/* Case Tracker PROTOTYPE. Invented data, saved in this browser only.
   Everything he does is an EVENT added to a list (never erased; an undo is one more event), and the screen is drawn from it.
   That is how the real one would save, so "time per step" can be added later without a rebuild.
   From far: 5 big stations. Inside a folder: the same line on top + ONE plain checklist for the station it is at (tap a point to see another). */
(()=>{'use strict';
const $=s=>document.querySelector(s), T=window.TRK, L=window.TRKS||{live:false}, LIVE=L.live, KEY=LIVE?L.cacheKey:T.KEY;
if(!LIVE&&L.local===false){ L.wall('افتح الرابط الذي وصلك','يفتح التطبيق من الرابط الخاص بهاتفك مرة واحدة، ثم يبقى محفوظًا.'); return; }

const {STEPS,STATIONS,NAMES}=T, two=n=>n.replace(' ','<br>'),   /* every station name on 2 even lines: first word, then the rest */
      SCAN=STEPS.find(x=>x.k==='scan'), VISA=STEPS.find(x=>x.k==='visain');   // the step list lives in steps.js, shared with the admin view
const SAMPLES=[
  ['موظفو محطة النخيل، الدفعة الأولى',8,41,['ZHANG TEST','LI SAMPLE']],['فريق الصيانة، محطة الرافدين',3,47,['OMAR DEMO']],
  ['مهندسو محطة الواحة',12,52,['WANG EXAMPLE','CHEN TEST']],['موظفو محطة النخيل، الدفعة الثانية',6,58,['LIU SAMPLE']],
  ['فنيو التوربينات، محطة السدرة',2,63,['ALI DEMO']],['فريق التشغيل، محطة الواحة',15,66,['SUN EXAMPLE']],
  ['مهندسو محطة الرافدين',4,71,['ZHAO TEST']],['فريق السلامة، محطة السدرة',9,74,['HU SAMPLE']]];
/* wording rule (owner, 2026-12-30): friendly look, but every word is a signal — what happened, what is next. No praise, no comfort lines. */

const fresh=()=>({cases:[],ev:[],log:{},draft:{},n:0,online:true,q:[]});
let S; try{ S=JSON.parse(localStorage.getItem(KEY))||fresh(); }catch(_){ S=fresh(); }
S.cases=S.cases.filter(c=>!c.born); S.log=S.log||{}; S.draft=S.draft||{}; S.q=S.q||[];     // only folders made BEFORE the trip are followed
const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(_){} };
let tab='open', at=null, q='', just=null, justCase=null, pickSt={}, composing=null;

/* ── small helpers ── */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const ago=n=>{ const d=new Date(); d.setDate(d.getDate()-n); return iso(d); };
const dayT=s=>s===ago(0)?'اليوم':s===ago(1)?'أمس':s.split('-').reverse().join('/');
const when=a=>{ const d=new Date(a); return `${dayT(iso(d))} · ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
const people=n=>n===1?'موظف واحد':n===2?'موظفان':n<=10?n+' موظفين':n+' موظفًا';
const casesT=n=>n===1?'معاملة واحدة':n===2?'معاملتان':n<=10?n+' معاملات':n+' معاملة';
const IC={check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',back:'<path d="m9 5 7 7-7 7"/>',
  find:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',theme:'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/>',
  many:'<path d="m3 7 2 2 3.5-4M3 16l2 2 3.5-4M12 7h9M12 16h9"/>',chev:'<path d="m6 9 6 6 6-6"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',plus:'<path d="M12 5v14M5 12h14"/>',sync:'<path d="M19 8a7.5 7.5 0 0 0-13-1.5M5 4v3h3M5 16a7.5 7.5 0 0 0 13 1.5M19 20v-3h-3"/>'};
const ic=n=>`<svg class="t-ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

/* the little folder: the registry's own folder icon, with a face */
function buddy(m){
  const L='stroke="#17150F" stroke-width="4" stroke-linecap="round" fill="none"';
  const eyes=m==='sleep'?`<path d="M42 70q6 5 12 0M76 70q6 5 12 0" ${L}/>`:m==='joy'?`<path d="M41 71q7-9 14 0M75 71q7-9 14 0" ${L}/>`
    :'<g class="eyes" fill="#17150F"><circle cx="48" cy="68" r="5"/><circle cx="82" cy="68" r="5"/></g>';
  const mouth=m==='joy'?'<path d="M52 80q13 18 26 0z" fill="#17150F"/>':m==='sleep'?`<path d="M61 84h8" ${L}/>`:`<path d="M54 81q11 10 22 0" ${L}/>`;
  const arms=m==='joy'?'M15 72 1 48M115 72l14-24':m==='sleep'?'M15 84 6 95M115 84l9 11':'M15 78 4 90M115 72l11-15';
  const z=m==='sleep'?'<g fill="var(--muted)" font-family="IBM Plex Mono,monospace" font-weight="600"><text class="z" x="101" y="22" font-size="17">z</text><text class="z z2" x="115" y="8" font-size="22">z</text></g>':'';
  return `<svg class="t-buddy" viewBox="0 0 130 122" aria-hidden="true"><path d="${arms}" stroke="var(--copper-dim)" stroke-width="6" stroke-linecap="round" fill="none"/>
  <path d="M15 32q0-9 9-9h26l11 12h45q9 0 9 9v54q0 9-9 9H24q-9 0-9-9z" fill="var(--copper-dim)"/><rect x="25" y="29" width="80" height="50" rx="4" fill="#FFFDF7"/>
  <path d="M15 50q0-7 7-7h86q7 0 7 7v49q0 9-9 9H24q-9 0-9-9z" fill="#D9B65C"/>${eyes}${mouth}
  <path d="M46 108v8M84 108v8" stroke="var(--copper-dim)" stroke-width="6" stroke-linecap="round"/>${z}</svg>`;
}

/* ── reading the events ── */
const last=(c,s)=>{ for(let i=S.ev.length-1;i>=0;i--){ const e=S.ev[i]; if(e.c===c&&e.s===s) return e.on?e:null; } return null; };
const doneAt=(c,k)=>last(c.id,k);
const full=c=>!!doneAt(c,'visain');
const hiOf=c=>{ let hi=-1; STEPS.forEach((s,i)=>{ if(doneAt(c,s.k)&&!(LIVE&&s.sys)) hi=i; }); return hi; };   // his own ticks decide «التالي»; a system tick (7) never jumps him ahead
function next(c){ if(full(c)) return null; let i=hiOf(c)+1; while(i<STEPS.length-1&&isAuto(STEPS[i])) i++; return STEPS[i]; }               // a skipped step never holds him back
const sDone=c=>T.stationsDone(k=>!!doneAt(c,k));
const forgot=c=>!doneAt(c,'scan')&&hiOf(c)>STEPS.indexOf(SCAN);          // he moved on, the stamped papers are still on his desk
const byId=id=>S.cases.find(c=>c.id===id);
const isAuto=s=>!!(s&&(s.auto||(LIVE&&s.sys)));   // real app: steps done inside our system (7, 14) tick themselves only
const cid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function add(c,s,on,extra){ const e=Object.assign({c,s,on,day:ago(0),at:new Date().toISOString(),sent:LIVE?false:S.online},extra);
  if(LIVE){ e.cid=cid(); S.q.push({t:'ev',cid:e.cid,c,s,on:e.on,day:e.day,at:e.at}); } S.ev.push(e); save(); if(LIVE) flush(); }

/* the big picture: 5 points on one line, the same stepper as the admin phone */
function mini(c){ const d=sDone(c); let a=0; d.forEach((x,i)=>{ if(x) a=i; }); const cur=a+1;
  return `<span class="t-line" role="img" aria-label="المرحلة: ${cur<STATIONS.length?STATIONS[cur]:'صدرت الفيزا'}"><span class="t-fill" style="--p:${Math.min(1,cur/(STATIONS.length-1))}"></span>
    ${NAMES.map((s,i)=>`<span class="t-node${d[i]?' done':i===cur?' cur':''}"><i>${d[i]?ic('check'):''}</i><small>${two(s)}</small></span>`).join('')}</span>`; }
/* inside a folder: the SAME line, bigger, and each station can be tapped to show its checklist (one tracker only, never a tracker inside a tracker) */
function bigLine(c,sel){ const d=sDone(c); let a=0; d.forEach((x,i)=>{ if(x) a=i; }); const cur=a+1;
  return `<div class="t-line big"><span class="t-fill" style="--p:${Math.min(1,cur/(STATIONS.length-1))}"></span>
    ${NAMES.map((s,i)=>{ const cls=`t-node${d[i]?' done':i===cur?' cur':''}${i===sel?' sel':''}`, inner=`<i>${d[i]?ic('check'):''}</i><small>${two(s)}</small>`;
      return i===0?`<span class="${cls}">${inner}</span>`:`<button class="${cls}" type="button" data-a="pick" data-c="${c.id}" data-i="${i}" aria-pressed="${i===sel}" aria-label="${STATIONS[i]}${d[i]?'، مكتملة':i===cur?'، الحالية':''}">${inner}</button>`; }).join('')}</div>`; }

/* ── screens ── */
function row(c){
  const n=next(c);   /* owner 2027-01-02: no «التالي» line and no tick from outside: he opens the folder to see and tick */
  const line=!n?`<span class="t-next"><i>اكتملت</i> ${dayT(doneAt(c,'visain').day)}</span>`:'';
  return `<article class="t-case${justCase===c.id?' t-new':''}"><button class="t-open" type="button" data-a="open" data-c="${c.id}"><b>${esc(c.name)}</b>${line}
    ${forgot(c)?'<span class="t-remind">الاستمارة والتعهد والمنح لم تُرفق بعد</span>':''}${mini(c)}</button></article>`;
}
function listHtml(all){
  const f=q.trim().toLowerCase(), hit=c=>!f||c.name.toLowerCase().includes(f)||String(c.st)===f||String(c.st+1)===f||c.who.some(w=>w.toLowerCase().includes(f));
  const l=all.filter(hit); if(!l.length) return '<div class="t-empty"><p>لا نتائج.</p></div>';
  return l.map(row).join('');
}
const tabCases=()=>S.cases.filter(c=>tab==='done'?full(c):!full(c)).reverse();
function home(){
  const open=S.cases.filter(c=>!full(c)), l=tabCases();
  const sub='';   /* owner 2027-01-02: no count line under the title */     // the empty state already says it: no repeat
  const empty=tab==='done'?`<div class="t-empty">${buddy('hi')}<h2>لا معاملات مكتملة</h2><p>تنتقل المعاملة إلى هنا عند حفظ الفيزا في النظام.</p></div>`
    :S.cases.length?`<div class="t-empty">${buddy('joy')}<h2>لا معاملات قيد الإنجاز</h2><p>تظهر المعاملة هنا عند حفظها في النظام.</p></div>`
    :`<div class="t-empty">${buddy('sleep')}<h2>لا معاملات</h2><p>تظهر المعاملة هنا عند حفظها في النظام.</p></div>`;
  return `<header class="t-top">${S.cases.length&&l.length?buddy('hi'):''}<div class="t-hi"><h1>معاملاتي</h1>${sub?`<p>${sub}</p>`:''}</div>
    <button class="t-ib" type="button" data-a="theme" aria-label="فاتح أو داكن">${ic('theme')}</button></header>
    ${S.cases.length?`<div class="t-tabs"><button type="button" data-a="tab" data-t="open" aria-pressed="${tab==='open'}">قيد الإنجاز</button><button type="button" data-a="tab" data-t="done" aria-pressed="${tab==='done'}">المكتملة</button></div>`:''}
    ${l.length>=4||q?`<label class="t-search">${ic('find')}<input id="trk-q" type="search" placeholder="الاسم أو رقم الكتاب أو موظف" aria-label="بحث" value="${esc(q)}" autocomplete="off"></label>`:''}
    <div id="trk-list">${l.length||q?listHtml(l):empty}</div>
    `;   /* owner 2027-01-02: no bulk-tick bar — every tick happens inside a folder */
}
/* one row of the checklist: a plain box + the step; the whole row is the tap target (a checklist, not a second tracker) */
function stepLi(c,s,n){
  const d=doneAt(c,s.k);
  let sub=d?dayT(d.day)+(d.sent===false?' · بانتظار الاتصال':''):'';
  if(s.sys&&!d) sub=s===VISA?'تلقائي عند حفظ الفيزا':'تلقائي عند الإرفاق في النظام';
  if(s.sys&&d&&d.sys) sub=dayT(d.day)+' · من النظام';
  if(s===SCAN&&!d&&c.papers&&c.papers.length){   /* some stamped papers are in, not all: say what is in and what is left (owner, 2027-01-02) */
    const P={istimara:'الاستمارة',taahud:'التعهد',manh:'المنح'}, and=a=>a.map(k=>P[k]).join(' و');
    sub=`أُرفق ${and(c.papers)} · بقي ${and(Object.keys(P).filter(k=>!c.papers.includes(k)))}`; }
  const body=`<span class="t-box" aria-hidden="true">${d?ic('check'):s.sys?ic('sync'):''}</span><span class="t-txt"><b>${s.t}</b>${sub?`<span>${sub}</span>`:''}</span>`;
  const cls=`t-row${d?' done':''}${n===s?' next':''}${s.sys?' auto':''}${just===c.id+s.k?' just':''}`;
  if(isAuto(s)) return `<li class="${cls}"><div class="t-rowin">${body}</div></li>`;
  return `<li class="${cls}"><button class="t-rowin" type="button" role="checkbox" aria-checked="${!!d}" data-a="${d?'edit':'tick'}" data-c="${c.id}" data-s="${s.k}">${body}</button></li>`;
}
function one(c){
  const n=next(c), cur=n?n.st:STATIONS.length-1, sel=pickSt[c.id]||cur, mine=STEPS.filter(s=>s.st===sel), k=mine.filter(s=>doneAt(c,s.k)).length;
  return `<button class="t-back" type="button" data-a="back">${ic('back')}معاملاتي</button>
    <header class="t-head">${buddy(full(c)?'joy':'hi')}<div><h1>${esc(c.name)}</h1></div></header>
    <section class="t-card">${bigLine(c,sel)}
      <h2 class="t-cardh">${STATIONS[sel]}<small>${k} من ${mine.length}</small></h2>
      <ul class="t-check">${mine.map(s=>stepLi(c,s,n)).join('')}</ul></section>${notes(c)}`;
}
/* notes: in time order, newest LAST (the chat/comment pattern), then a small «إضافة ملاحظة» that opens the box only when pressed. Private to him. */
function notes(c){ const l=(S.log[c.id]||[]).slice().reverse(), dr=S.draft[c.id]||'', open=composing===c.id||!!dr.trim();
  return `<section class="t-note"><h2>الملاحظات</h2>
    ${l.length?`<ul class="t-notes">${l.map(x=>`<li><time datetime="${x.at}">${when(x.at)}</time><p>${esc(x.t)}</p><button class="t-x" type="button" data-a="unnote" data-c="${c.id}" data-n="${x.id}" aria-label="حذف هذه الملاحظة">${ic('x')}</button></li>`).join('')}</ul>`:''}
    ${open?`<div class="t-nadd"><textarea id="trk-note" data-c="${c.id}" rows="3" placeholder="ملاحظة جديدة" aria-label="ملاحظة جديدة">${esc(dr)}</textarea>
      <div class="t-nbtns"><button class="t-main" type="button" data-a="note" data-c="${c.id}" id="trk-nOk"${dr.trim()?'':' disabled'}>حفظ</button><button class="t-soft" type="button" data-a="nclose" data-c="${c.id}">إلغاء</button></div></div>`
    :`<button class="t-addnote" type="button" data-a="compose" data-c="${c.id}">${ic('plus')}إضافة ملاحظة</button>`}</section>`; }
function draw(top){
  const v=$('#trk-view'), y=v.scrollTop, f=document.activeElement, fk=f&&f.dataset&&f.dataset.a?['a','c','s','t','i'].filter(x=>f.dataset[x]).map(x=>`[data-${x}="${f.dataset[x]}"]`).join(''):'';
  const c=at&&byId(at); v.innerHTML=c?one(c):home(); v.scrollTop=top?0:y;
  if(fk){ const g=v.querySelector(fk); if(g) g.focus({preventScroll:true}); }
  const w=S.ev.filter(e=>!e.sent).length; $('#trk-net').hidden=S.online;
  $('#trk-net').textContent=w?`غير متصل · ${w} بانتظار الإرسال`:'غير متصل · التأشير يُحفظ على الهاتف';
  if(!LIVE){ $('#trk-dNet').textContent=S.online?'Lose the signal':'Signal comes back'; $('#trk-dNet').setAttribute('aria-pressed',!S.online); }
  just=justCase=null;
}

/* ── toast · sheet · the happy moment ── */
let tt; function toast(t,undo){ const el=$('#trk-toast'); clearTimeout(tt); el.innerHTML=`<span>${t}</span>`;
  if(undo){ const b=document.createElement('button'); b.type='button'; b.textContent='تراجع'; b.onclick=()=>{ el.classList.remove('on'); undo(); }; el.append(b); }
  el.classList.add('on'); tt=setTimeout(()=>el.classList.remove('on'),undo?6000:3200); }
let from=null;
function sheet(html){ if($('#trk-sheet').hidden) from=document.activeElement; $('#trk-sheet').innerHTML=html; $('#trk-shade').hidden=$('#trk-sheet').hidden=false; $('#trk-app').inert=true; $('#trk-toast').classList.remove('on'); $('#trk-sheet').focus({preventScroll:true}); }
function shut(){ $('#trk-shade').hidden=$('#trk-sheet').hidden=true; $('#trk-app').inert=false; if(from&&from.isConnected) from.focus({preventScroll:true}); }
function party(c){ shut(); const p=$('#trk-party'); let bits=''; const col=['#D9B65C','#B8923A','#8C6E2C','#C8A046'];
  for(let i=0;i<34;i++) bits+=`<i class="t-bit" style="left:${Math.random()*100}%;background:${col[i%4]};animation-delay:${(Math.random()*1.1).toFixed(2)}s"></i>`;
  p.innerHTML=`${bits}${buddy('joy')}<h2 id="trk-partyT">اكتملت المعاملة</h2><p>${esc(c.name)}<br>حُفظت الفيزا في النظام.</p><button class="t-main" type="button">إغلاق</button>`;
  p.hidden=false; $('#trk-app').inert=true; const b=p.querySelector('button'); b.onclick=()=>{ p.hidden=true; $('#trk-app').inert=false; at=null; draw(true); }; b.focus({preventScroll:true}); }

/* a station that just got its tick: say which */
const closed=(c,before)=>{ const a=sDone(c); const i=a.findIndex((x,j)=>x&&!before[j]); return i>0?STATIONS[i]:null; };
function tick(ids,s){ const before=ids.length===1?sDone(byId(ids[0])):null;
  ids.forEach(id=>add(id,s,true)); just=ids[0]+s; if(navigator.vibrate) navigator.vibrate(12);
  if(before&&closed(byId(ids[0]),before)) delete pickSt[ids[0]];      // station finished: the checklist moves on to the next one by itself
  if(before&&full(byId(ids[0]))) return party(byId(ids[0]));   // the last step: the folder is complete
  draw(); const st=before&&closed(byId(ids[0]),before);
  const step=STEPS.find(x=>x.k===s).t, t=ids.length>1?`تم تأشير ${casesT(ids.length)}`:st?`اكتملت مرحلة ${st}`:`تم: ${step}`;
  toast(t,()=>{ ids.forEach(id=>add(id,s,false)); draw(); }); }

function editSheet(c,s){ const e=doneAt(c,s), st=STEPS.find(x=>x.k===s); if(!e) return;
  sheet(`<h2 id="trk-sheetT">${st.t}</h2><p>تاريخ الإنجاز</p><div class="t-chips"><button type="button" data-day="${ago(0)}" aria-pressed="${e.day===ago(0)}">اليوم</button><button type="button" data-day="${ago(1)}" aria-pressed="${e.day===ago(1)}">أمس</button></div>
   <div class="t-stack"><label class="t-field">تاريخ آخر<input id="dd" type="date" max="${ago(0)}" value="${e.day}"></label><button class="t-main" type="button" id="dOk">حفظ التاريخ</button><button class="t-soft" type="button" id="dUndo">إزالة التأشير</button></div>`);
  const set=d=>{ if(!d||d>ago(0)) return; add(c.id,s,true,{day:d}); shut(); draw(); toast('حُفظ التاريخ'); };
  $('#trk-sheet').querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>set(b.dataset.day)); $('#dOk').onclick=()=>set($('#dd').value);
  $('#dUndo').onclick=()=>{ add(c.id,s,false); shut(); draw(); toast('أُزيل التأشير'); }; }

function manySheet(s){
  const mine=STEPS.filter(x=>!isAuto(x)), live=S.cases.filter(c=>!full(c)&&!isAuto(next(c))).reverse();
  if(!s){ const cnt=k=>live.filter(c=>next(c).k===k).length; s=mine.slice().sort((a,b)=>cnt(b.k)-cnt(a.k))[0].k; }
  const l=live.filter(c=>!last(c.id,s)).sort((a,b)=>(next(b).k===s)-(next(a).k===s));
  sheet(`<h2 id="trk-sheetT">تأشير عدة معاملات</h2><p>اختر الخطوة ثم المعاملات.</p><div class="t-chips">${mine.map(x=>`<button type="button" data-s="${x.k}" aria-pressed="${x.k===s}">${x.t}</button>`).join('')}</div>
   ${l.length?l.map(c=>`<label class="t-pick"><input type="checkbox" value="${c.id}"><span>${esc(c.name)}</span></label>`).join(''):'<p>الخطوة مؤشّرة في كل المعاملات.</p>'}
   <div class="t-stack"><button class="t-main" type="button" id="mOk" disabled>اختر المعاملات</button><button class="t-soft" type="button" data-shut>إغلاق</button></div>`);
  const box=()=>[...$('#trk-sheet').querySelectorAll('input:checked')].map(i=>i.value);
  $('#trk-sheet').querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>manySheet(b.dataset.s));
  $('#trk-sheet').onchange=()=>{ const b=$('#mOk'); if(!b) return; const n=box().length; b.disabled=!n; b.textContent=n?`تأشير ${n===2?'معاملتين':casesT(n)}`:'اختر المعاملات'; };
  $('#mOk').onclick=()=>{ const ids=box(); shut(); tick(ids,s); }; }

/* ── taps ── */
$('#trk-view').addEventListener('click',e=>{ const b=e.target.closest('[data-a]'); if(!b) return; const {a,c:id,s,t,i,n}=b.dataset, c=id&&byId(id);
  if(a==='open'){ at=id; delete pickSt[id]; composing=null; draw(true); const k=$('.t-back'); if(k) k.focus({preventScroll:true}); } else if(a==='back'){ const id0=at; at=null; draw(true); const r=$(`.t-open[data-c="${id0}"]`); if(r) r.focus(); }
  else if(a==='tab'){ tab=t; q=''; draw(true); } else if(a==='tick') tick([id],s); else if(a==='edit') editSheet(c,s);
  else if(a==='pick'){ pickSt[id]=+i; draw(); }
  else if(a==='note'){ const tx=(S.draft[id]||'').trim(); if(!tx) return; const nn={id:LIVE?cid():'n'+Date.now(),t:tx,at:new Date().toISOString()}; (S.log[id]=S.log[id]||[]).unshift(nn); if(LIVE) S.q.push({t:'note',cid:nn.id,c:id,body:tx,at:nn.at}); S.draft[id]=''; composing=null; save(); draw(); if(LIVE) flush(); toast('حُفظت الملاحظة'); }
  else if(a==='compose'){ composing=id; draw(); const t=$('#trk-note'); if(t){ t.focus({preventScroll:true}); t.scrollIntoView({block:'center'}); } }
  else if(a==='nclose'){ S.draft[id]=''; composing=null; save(); draw(); const b2=$('.t-addnote'); if(b2) b2.focus({preventScroll:true}); }
  else if(a==='unnote'){ const l=S.log[id]||[], j=l.findIndex(x=>x.id===n); if(j<0) return; const x=l.splice(j,1)[0]; if(LIVE) S.q.push({t:'hide',cid:x.id}); save(); draw(); if(LIVE) flush();
    toast('حُذفت الملاحظة',()=>{ l.splice(j,0,x); if(LIVE) S.q.push({t:'unhide',cid:x.id}); save(); draw(); if(LIVE) flush(); }); }
  else if(a==='many') manySheet();
  else if(a==='theme'){ const r=document.documentElement, m=r.dataset.theme==='light'?'dark':'light'; r.dataset.theme=m; try{ localStorage.setItem('tracker_theme',m); }catch(_){} } });
$('#trk-view').addEventListener('input',e=>{ if(e.target.id==='trk-q'){ q=e.target.value; $('#trk-list').innerHTML=listHtml(tabCases()); }
  else if(e.target.id==='trk-note'){ S.draft[e.target.dataset.c]=e.target.value; save(); $('#trk-nOk').disabled=!e.target.value.trim(); } });
$('#trk-shade').onclick=shut; $('#trk-sheet').addEventListener('click',e=>{ if(e.target.closest('[data-shut]')) shut(); });
document.addEventListener('keydown',e=>{ if(e.key!=='Escape') return; if(!$('#trk-party').hidden) $('#trk-party button').click(); else if(!$('#trk-sheet').hidden) shut(); else if(at){ at=null; draw(true); } });

/* ── the demo panel: the outside world ── */
function made(x){ const i=S.n++, m=SAMPLES[i%SAMPLES.length], r=Math.floor(i/SAMPLES.length); const c=Object.assign({id:'c'+i,name:m[0]+(r?` (${r+1})`:''),n:m[1],st:m[2]+r*40,who:m[3],day:ago(0)},x); S.cases.push(c); save(); return c; }
const arrive=c=>{ tab='open'; at=null; q=''; justCase=c.id; draw(true); toast('وصلت معاملة جديدة'); };
const attach=c=>{ if(!last(c.id,'scan')) add(c.id,'scan',true,{sent:true}); };   // the registry ticks step 7 (real app)
const pick=want=>(at&&byId(at)&&!full(byId(at))&&byId(at))||S.cases.slice().reverse().find(x=>!full(x)&&(next(x)===want||want===SCAN&&forgot(x)))||S.cases.find(x=>!full(x));
const D={
  new(){ arrive(made()); },
  many(){ const cs=[...Array(6)].map((_,i)=>made({day:ago(12-i)}));
    const go=(c,n)=>STEPS.slice(0,n).forEach((s,i)=>{ if(!s.auto) add(c.id,s.k,true,{day:ago(Math.max(0,8-i))}); });
    go(cs[0],12); go(cs[1],6); go(cs[2],4); go(cs[3],3); go(cs[4],9); go(cs[5],1);
    S.log[cs[1].id]=[{id:'n1',t:'أراجعهم يوم الأحد، الشباك 3',at:new Date(Date.now()-864e5).toISOString()}]; save(); tab='open'; at=null; draw(true); },
  pc(){ const c=pick(SCAN); if(!c) return toast('لا معاملات مفتوحة'); const before=sDone(c); attach(c); draw(); const st=closed(c,before); toast(st?`اكتملت مرحلة ${st}`:'أُرفقت الاستمارة والتعهد'); },
  visa(){ const c=pick(VISA); if(!c) return toast('لا معاملات مفتوحة'); add(c.id,'visain',true,{sent:true}); draw(); party(c); },
  net(){ S.online=!S.online; const w=S.ev.filter(e=>!e.sent).length; if(S.online) S.ev.forEach(e=>e.sent=true); save(); draw(); if(S.online) toast(w?`متصل · أُرسل ${w===1?'تأشير واحد':w===2?'تأشيران':w+' تأشيرات'}`:'متصل'); },
  reopen(){ location.reload(); },
  admin(){ window.open('both.html','trk-both'); },
  reset(){ S=fresh(); save(); at=null; q=''; tab='open'; pickSt={}; composing=null; draw(true); } };
$('#trk-demo').addEventListener('click',e=>{ const b=e.target.closest('[data-d]'); if(!b) return; if(!$('#trk-party').hidden){ $('#trk-party').hidden=true; $('#trk-app').inert=false; } if(!$('#trk-sheet').hidden) shut(); panel(false); D[b.dataset.d](); });
const panel=on=>{ $('#trk-demo').classList.toggle('on',on); $('#trk-demoTab').setAttribute('aria-expanded',on); };
$('#trk-demoTab').onclick=()=>panel(!$('#trk-demo').classList.contains('on'));

/* ── the REAL app: the server is the truth; his ticks and notes wait in an outbox when there is no signal ── */
const bagDay=a=>new Date(new Date(a).getTime()+3*36e5).toISOString().slice(0,10);   // Baghdad day of a system time
function apply(j){
  if(j.role==='admin'){ location.replace('admin.html'+location.search+location.hash); return; }
  const was=new Set(S.cases.filter(full).map(c=>c.id));
  S.cases=(j.cases||[]).map(c=>({id:c.id,name:c.name,n:c.n||0,st:c.st||'—',who:c.who||[],day:c.day,papers:c.papers||[]}));
  const sys=[]; (j.cases||[]).forEach(c=>{ if(c.scan) sys.push({c:c.id,s:'scan',on:true,day:bagDay(c.scan),at:c.scan,sent:true,sys:true});
    if(c.visain) sys.push({c:c.id,s:'visain',on:true,day:bagDay(c.visain),at:c.visain,sent:true,sys:true}); });
  const got=new Set((j.ev||[]).map(e=>e.cid)), mineEv=(j.ev||[]).map(e=>Object.assign(e,{sent:true}));
  S.ev=sys.concat(mineEv, S.ev.filter(e=>!e.sent&&!got.has(e.cid)));
  const log={}; (j.notes||[]).forEach(n=>(log[n.c]=log[n.c]||[]).push({id:n.id,t:n.t,at:n.at}));
  S.q.forEach(x=>{ if(x.t==='note'&&!(log[x.c]||[]).some(n=>n.id===x.cid)) (log[x.c]=log[x.c]||[]).unshift({id:x.cid,t:x.body,at:x.at});
    if(x.t==='hide') Object.values(log).forEach(l=>{ const i=l.findIndex(n=>n.id===x.cid); if(i>=0) l.splice(i,1); }); });
  S.log=log; if(at&&!byId(at)) at=null; save();
  const now=S.cases.filter(c=>full(c)&&!was.has(c.id)); if(now.length&&j._again) toast(`اكتملت المعاملة: ${esc(now[0].name)}`);
  if(!$('#trk-sheet').hidden||document.activeElement&&document.activeElement.id==='trk-note') return;   // never redraw under his fingers
  draw();
}
let busy=false, pulled=false;
async function flush(){ if(!LIVE||busy||!S.q.length) return; busy=true;
  try{ const items=S.q.slice(0,50), r=await L.call('push',{items}), ok=new Set(r.done||[]);
    S.q=S.q.filter(x=>!ok.has(x.cid)); S.ev.forEach(e=>{ if(ok.has(e.cid)) e.sent=true; });
    const w=!S.online; S.online=true; save(); draw(); if(w) toast('متصل · أُرسل التأشير'); busy=false; if(S.q.length) flush(); }
  catch(e){ busy=false; fail(e); } }
async function sync(){ if(!LIVE) return; await flush();
  try{ const j=await L.call('state'); j._again=pulled; pulled=true; const w=!S.online; S.online=true; apply(j); if(w) draw(); }
  catch(e){ fail(e); } }
function fail(e){ if(e&&e.denied){ L.denied(e); return; }
  if(S.online){ S.online=false; save(); draw(); } }
if(LIVE){
  document.title='معاملاتي'; $('#trk-demo').hidden=$('#trk-demoTab').hidden=true; S.online=navigator.onLine!==false;
  addEventListener('online',sync); addEventListener('offline',()=>{ S.online=false; draw(); });
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) sync(); });
  setInterval(()=>{ if(!document.hidden) sync(); },30000);
  sync();
}
draw(true);
})();
