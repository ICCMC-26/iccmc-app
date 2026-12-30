/* ══ V3 — the employee door · HOME ═════════════════════════════════════════════════════════════
   Two doors (الموظفين · المعاملات) + ONE review button that exists only while something waits.
   Plan: V2.0/_guide/V3-PLAN.md. V2 is the main; V3 FETCHES from it and copies none of its logic:
     · sign-in  = the same Supabase project, key and rule as V2 (app.js lines 2–12: the session
                  lives while the tab is open, under the same storage key, so V2 ⇄ V3 in one tab
                  share it);
     · review   = V2's own 'review' bucket (v_intake_ledger), cut to the signed-in person's files
                  added since V3 started — see reviewCount();
     · theme    = V2's own stored choice (localStorage 'iccmc_theme'); the toggle writes the same key.
   الموظفين = step 3 · المعاملات = step 4 (below). The review button opens the live UI's review WALK on these same files
   (2026-12-20): straight on the first case, each confirm opens the next, the last one returns here. */
(function(){
  'use strict';

  // ⚠ must equal app.js lines 2–12. If V2's sign-in rule changes, change it here too.
  const SUPA_URL='https://jsmfrwjydmhcqheulpjo.supabase.co';
  const SUPA_KEY='sb_publishable_huim4LWiwS_UgSt77rpSPw_i22WlQxx';
  const store=(()=>{try{const s=window.sessionStorage;s.setItem('__p','1');s.removeItem('__p');return s;}catch(_){return null;}})();
  const sb=window.supabase.createClient(SUPA_URL,SUPA_KEY,
    {auth:{persistSession:!!store, autoRefreshToken:true, storageKey:'iccmc_v2_auth', storage:store||undefined}});
  const $=s=>document.querySelector(s);

  /* ── theme: V2's key, both ways ── */
  try{ if(localStorage.getItem('iccmc_theme')==='light') document.documentElement.dataset.theme='light'; }catch(_){}
  function flipTheme(){
    const light=document.documentElement.dataset.theme!=='light';
    document.documentElement.dataset.theme=light?'light':'';
    try{ localStorage.setItem('iccmc_theme',light?'light':'dark'); }catch(_){}
  }

  /* ── a quiet note at the bottom ── */
  let toastT=null;
  function note(msg){ const t=$('#v3toast'); t.textContent=msg; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'),2400); }

  /* ── the review button: shown only when > 0, never an error on this screen.
     Counts ONLY this person's own files (scan_jobs.created_by = their e-mail) added since V3
     started — V2's 'review' bucket, same meaning. Why both cuts (live, 2026-12-19): the whole
     registry had 364 files in review, all an old Aug–Nov backlog, 327 of them one editor's — a
     "364 waiting" on day one is the panic V3 exists to avoid. That old pile stays in V2. ── */
  const V3_SINCE='2026-12-19';   // ⚑ set to the day V3 goes live
  const REV_KINDS=['passport','visa'];   // what V3 takes in today; the walk (door2.js adMine) reads the SAME rule
  let revTimer=null;
  async function reviewCount(){
    try{ const {data:{session}}=await sb.auth.getSession();
      const email=((session&&session.user&&session.user.email)||'').toLowerCase(); if(!email) return 0;
      const {count,error}=await sb.from('v_intake_ledger').select('job_id',{count:'exact',head:true})
        .eq('bucket','review').in('kind',REV_KINDS).eq('created_by',email).gte('created_at',V3_SINCE);
      if(error) throw error; return count||0; }
    catch(e){ console.warn('v3 review count',e); return 0; }       // can't read it → show nothing
  }
  const REVP={n:0};                                                   // STAMPED PAPERS: this person's stamped papers waiting for a choice
  async function paperCount(){
    try{ const {data:{session}}=await sb.auth.getSession();
      const email=((session&&session.user&&session.user.email)||'').toLowerCase(); if(!email) return 0;
      const sw=await sb.from('app_settings').select('value').eq('key','stamped_mode').maybeSingle(); if(!sw.data||sw.data.value!=='on') return 0;
      const {count,error}=await sb.from('legal_dossier_papers').select('link_id',{count:'exact',head:true}).eq('state','review').eq('created_by',email);
      if(error) throw error; return count||0; }
    catch(e){ console.warn('v3 paper review count',e); return 0; }
  }
  /* UNFINISHED FOLDERS (owner 2026-12-26): a folder never saved is a preparation — it is not on the shelf, it waits in HIS review (begun here and
     left, or a WhatsApp one whose link was not used). The list is V2's own: dossier_unfinished (door2.js fdQueue reads the same). */
  async function folderCount(){
    try{ const {data,error}=await sb.rpc('dossier_unfinished'); if(error) throw error; return (data||[]).length; }
    catch(e){ console.warn('v3 unfinished count',e); return 0; }
  }
  const prepD=d=>d.status==='draft'&&!d.saved_at&&!(d.born||(d.header&&d.header.born))&&!(d.shrt||(d.header&&d.header.short));      // = door2.js prepW: never saved, not born from a stamped paper
  async function paintReview(){
    const [np,nf,nd]=await Promise.all([paperCount(),reviewCount(),folderCount()]), n=np+nf+nd, b=$('#v3rev'); REVP.n=np; REVP.d=nd;
    $('#v3revn').textContent=n>0?n.toLocaleString('en-US'):'';      // digits written the way V2 writes them
    b.hidden=!(n>0);
  }
  function startReview(){ paintReview(); clearInterval(revTimer); revTimer=setInterval(paintReview,60000); }
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&$('#v3').classList.contains('on')) paintReview(); });

  /* ══ الموظفين — the list and the employee's card (V3 step 3) ══════════════════════════════════
     FETCHES from V2, copies none of its logic:
       · the list   = V2's own roster search, search_employees_json(q) (app.js search(): the same call,
                      the same relevance order; an empty box → by name).
       · the marks  = V2's row marks cut to "on file / not on file": passport = passport_expiry known,
                      visa = soonest_visa_expiry known — the very inputs V2's docStates() reads, where no
                      date = «لا يوجد». (Live 2026-12-19: 840 of 1,645 passports, 1,302 visas.)
       · the folder = the person is in a live Door 2 folder (legal_dossier_members → legal_dossiers,
                      archived hidden) — the same read as V2's employee-card folders (door2.js pcLoad).
                      Door 1's legal papers are NOT shown in V3 (owner, 2026-12-19).
       · the card   = persons + the current visa, read-only (the app never edits or deletes a record). */
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num=n=>Number(n||0).toLocaleString('en-US');
  const initials=n=>(n||'—').split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase();   // = app.js initials()
  const CHUNK=80;                                   // rows per paint; the rest arrive as the list scrolls
  const EMP={all:[], rows:[], ready:false, showAll:false, cursor:0, seq:0, q:'', folders:null, obs:null, timer:null, scrollY:0, loaded:false};

  async function allRows(mk){   // every row, 1000 at a time (the API answers at most 1000 per call)
    let out=[]; for(let from=0;;from+=1000){ const {data,error}=await mk().range(from,from+999); if(error) throw error;
      out=out.concat(data||[]); if(!data||data.length<1000) return out; } }
  async function loadFolders(){  // person_id → his live folders, newest first
    const map=new Map();
    try{
      const ds=(await allRows(()=>sb.from('legal_dossiers').select('dossier_id,name,status,saved_at,updated_at,born:header->>born,shrt:header->>short').is('archived_at',null))).filter(d=>!prepD(d));
      const byId=new Map(ds.map(d=>[d.dossier_id,d]));
      if(byId.size){
        const ms=await allRows(()=>sb.from('legal_dossier_members').select('dossier_id,person_id').in('dossier_id',[...byId.keys()]));
        ms.forEach(m=>{ const d=byId.get(m.dossier_id); if(!d||!m.person_id) return;
          const a=map.get(m.person_id)||[]; if(!a.includes(d)) a.push(d); map.set(m.person_id,a); });
        const when=d=>String(d.saved_at||d.updated_at||'');
        map.forEach(a=>a.sort((x,y)=>when(y).localeCompare(when(x))));
      }
    }catch(e){ console.warn('v3 folders',e); }      // can't read folders → simply no folder marks
    return map;
  }

  /* ── faces, the V2 way (app.js faceUrl · primeFaceUrls · loadFace · fullFace): ONE signing call per
     painted window of rows; the initials are swapped for the photo only once it truly loads, so a
     missing or broken photo quietly keeps the initials. The frame is V2's own `.ava` (app.css). ── */
  const FACE=new Map(), FACE_TTL=50*60*1000;        // path → {url, at}; the links live 1 h, re-sign after 50 min
  const fullFace=p=>p?p.replace(/\.jpg$/i,'-full.jpg'):null;   // = app.js fullFace(): the sharp 480 px crop for the card
  const faceHit=p=>{ const c=p&&FACE.get(p); return c&&(Date.now()-c.at<FACE_TTL)?c.url:null; };
  async function signFaces(paths){
    const need=[...new Set(paths.filter(p=>p&&!faceHit(p)))]; if(!need.length) return;
    try{ const {data}=await sb.storage.from('photos').createSignedUrls(need,3600);
      (data||[]).forEach(r=>{ if(r&&r.signedUrl&&!r.error) FACE.set(r.path,{url:r.signedUrl,at:Date.now()}); }); }catch(_){}
  }
  function showFace(el,path,fallback,done){       // done(url) = a picture really loaded
    if(!el) return;
    const u=faceHit(path); if(!u){ if(fallback) showFace(el,fallback,null,done); return; }
    const img=new Image(); img.alt=''; img.decoding='async';
    img.onload=()=>{ if(el.isConnected){ el.textContent=''; el.appendChild(img); if(done) done(u); } };
    img.onerror=()=>{ FACE.delete(path); if(fallback) showFace(el,fallback,null,done); };
    img.src=u;
  }
  async function rowFaces(els){
    els=els.filter(el=>el.dataset.face); if(!els.length) return;
    await signFaces(els.map(el=>el.dataset.face));
    els.forEach(el=>showFace(el,el.dataset.face));
  }

  const mark=(on,icon,label)=>`<span class="${icon}${on?' on':''}" title="${esc(label)}"><svg><use href="#${icon}"/></svg></span>`;
  /* the passport / visa mark carries its state in colour, V2's way (owner, 2026-12-19, app.js rowMarks +
     _MKC): red = منتهٍ, yellow = قارب الانتهاء (≤ 90 days / the visa band), green DIMMED = ساري (quiet,
     so the eye lands only on problems), grey = لا يوجد. Same STATE engine as the filter's step 2. */
  const ST_WORD={valid:'ساري',soon:'قارب الانتهاء',expired:'منتهٍ'};
  function docMark(k,r){
    const icon=k==='pass'?'v-pass':'v-visa', name=k==='pass'?'جواز السفر':'التأشيرة';
    if(!HAS[k](r)) return mark(false,icon,name+' — '+(k==='pass'?'لا يوجد':'لا توجد'));
    const st=STATE[k](r);
    return `<span class="${icon} on st-${st}" title="${esc(name+' — '+ST_WORD[st])}"><svg><use href="#${icon}"/></svg></span>`;
  }
  function rowHtml(r){
    const inF=!!(EMP.folders&&EMP.folders.has(r.person_id));
    return `<button class="v3-row" type="button" data-pid="${esc(r.person_id)}">
      <span class="ava" data-face="${esc(r.photo||'')}" aria-hidden="true">${esc(initials(r.name))}</span>
      <span class="v3-nm"><span class="v3-n1"><bdi>${esc(r.name||r.person_id)}</bdi></span>${r.name_native?`<small><bdi>${esc(r.name_native)}</bdi></small>`:''}</span>
      <span class="v3-mk">${docMark('pass',r)}${docMark('visa',r)}${inF?mark(true,'v-folder','في معاملة'):'<span></span>'}</span>
    </button>`;
  }
  function moreRows(){
    const box=$('#v3list'), old=box.querySelector('.v3-sentinel');
    if(old){ if(EMP.obs) EMP.obs.unobserve(old); old.remove(); }
    const end=Math.min(EMP.cursor+CHUNK,EMP.rows.length); if(EMP.cursor>=end) return;
    const tmp=document.createElement('div'); tmp.innerHTML=EMP.rows.slice(EMP.cursor,end).map(rowHtml).join('');
    const faces=[...tmp.querySelectorAll('.ava[data-face]')];
    while(tmp.firstChild) box.appendChild(tmp.firstChild); EMP.cursor=end;
    rowFaces(faces);                                  // names paint at once; the photos follow
    if(end<EMP.rows.length){
      const s=document.createElement('div'); s.className='v3-sentinel'; box.appendChild(s);
      if(!EMP.obs) EMP.obs=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)) moreRows(); },{rootMargin:'600px 0px'});
      EMP.obs.observe(s);
    }
  }
  function paintList(){
    const n=EMP.rows.length;
    $('#v3count').innerHTML=(n?`<span><span class="num">${num(n)}</span>&nbsp;نتيجة</span>`:'<span></span>')
      +'<button class="v3-clear" id="v3clear" type="button">مسح</button>';     // V2's own wording · «مسح» = back to the calm middle
    $('#v3list').innerHTML=n?'':`<div class="v3-note">${FILT.size&&EMP.all.length?'لا أحد بهذا الاختيار.':EMP.q?'لا نتائج — جرّب اسمًا أو رقم جواز آخر.':'لا يوجد موظفون بعد.'}</div>`;
    EMP.cursor=0; moreRows();
  }
  /* ── the filter (owner, 2026-12-19). A small icon IN the search box opens it.
     STEP 1 — the row's own three marks, read EXACTLY (same test as the marks): lit = must have it,
       unlit = must NOT have it. Passport only → people with a passport and no visa and no folder;
       two lit → those two and not the third; all three → all three; nothing lit → everyone.
     STEP 2 — the expiry, offered ONLY under a lit passport / visa: الكل · ساري · قارب الانتهاء · منتهٍ.
       The states are V2's own (app.js statusFromDays · visaBandStatus · docStates): ساري = more than
       90 days left, قارب الانتهاء = 90 days or less (for a visa also the floor→ceiling band, where the
       entry date decides), منتهٍ = past it. Unlit passport/visa → its step 2 resets to الكل.
     It works on top of the search box, and stays while you open a card and come back. ── */
  const FILT=new Set(), SUB={pass:'all',visa:'all'};
  const HAS={ pass:r=>!!r.passport_expiry, visa:r=>!!r.soonest_visa_expiry,
              folder:r=>!!(EMP.folders&&EMP.folders.has(r.person_id)) };
  // = app.js daysTo · statusFromDays (keys only) · visaBandStatus · _fDoc — copied, not changed
  const daysTo=d=>{ if(!d) return null; return Math.ceil((new Date(d+'T00:00:00')-new Date())/864e5); };
  const dayKey=n=> n===null?'none' : n<0?'expired' : n<=90?'soon' : 'valid';
  function visaKey(floor,ceiling){
    if(!floor||!ceiling) return dayKey(daysTo(floor||ceiling||null));
    const dF=daysTo(floor), dC=daysTo(ceiling);
    if(dF>0) return dayKey(dF); if(dC>=0) return 'soon'; return dayKey(dC); }
  const STATE={ pass:r=>dayKey(daysTo(r.passport_expiry)), visa:r=>visaKey(r.soonest_visa_expiry,r.soonest_visa_ceiling) };
  const SUB_OPTS=[['all','الكل'],['valid','ساري'],['soon','قارب الانتهاء'],['expired','منتهٍ']];   // V2's own words
  function fHit(r){
    for(const k of ['pass','visa','folder']) if(HAS[k](r)!==FILT.has(k)) return false;
    for(const k of ['pass','visa']) if(FILT.has(k)&&SUB[k]!=='all'&&STATE[k](r)!==SUB[k]) return false;
    return true;
  }
  /* ── search-first (owner, 2026-12-19): the screen opens CALM — only the search box, in the middle, no
     names. The list appears when he types, picks a filter, or taps «عرض الكل»; the box slides up. «مسح»
     (beside the count) takes it all back to the calm middle. The roster is still read on entry, in the
     background, so «عرض الكل» and the filter answer at once; only the painting waits. ── */
  const isIdle=()=>!EMP.q&&!FILT.size&&!EMP.showAll;
  function applyFilter(){
    const idle=isIdle(); $('#v3people').classList.toggle('idle',idle);
    if(idle){ EMP.rows=[]; EMP.cursor=0; $('#v3count').innerHTML=''; $('#v3list').innerHTML=''; return; }
    if(!EMP.ready){ $('#v3count').innerHTML=''; $('#v3list').innerHTML='<div class="v3-note">…</div>'; return; }   // runSearch repaints when the roster lands
    EMP.rows=FILT.size?EMP.all.filter(fHit):EMP.all; paintList();
  }
  function clearAll(){
    $('#v3q').value=''; FILT.clear(); SUB.pass=SUB.visa='all'; EMP.showAll=false; paintChips(); openPanel(false);
    if(EMP.q) runSearch(''); else applyFilter();
  }
  function paintChips(){
    document.querySelectorAll('#v3chips .v3-chip').forEach(b=>b.setAttribute('aria-pressed',FILT.has(b.dataset.f)?'true':'false'));
    document.querySelectorAll('#v3fpanel .v3-sub').forEach(s=>{ const k=s.dataset.for;
      s.hidden=!FILT.has(k);
      s.querySelector('.v3-seg').innerHTML=SUB_OPTS.map(([v,t])=>`<button type="button" role="radio" data-k="${k}" data-v="${v}" aria-checked="${SUB[k]===v}">${t}</button>`).join(''); });
    const on=FILT.size>0; $('#v3fbtn').classList.toggle('on',on);
    $('#v3fbtn').setAttribute('aria-label',on?'تصفية — مفعّلة':'تصفية');
  }
  function openPanel(open){ $('#v3fpanel').hidden=!open; $('#v3fbtn').setAttribute('aria-expanded',open?'true':'false'); }
  async function runSearch(q,foldersP){
    EMP.q=q=String(q||'').trim(); const seq=++EMP.seq;
    let rows;
    try{ const {data,error}=await sb.rpc('search_employees_json',{q}); if(error) throw error; rows=Array.isArray(data)?data:[]; }
    catch(e){ if(seq!==EMP.seq) return; console.warn('v3 search',e); $('#v3count').textContent='';
      $('#v3list').innerHTML='<div class="v3-note">تعذّر البحث — حاول مرة أخرى.</div>'; return; }
    if(foldersP) EMP.folders=await foldersP;        // first paint waits for the folder marks (read in parallel)
    if(seq!==EMP.seq) return;                       // a newer keystroke won
    if(!q) rows=rows.slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'en'));
    EMP.all=rows; EMP.ready=true; applyFilter();
  }
  function enterPeople(){   // every entry from the home is a fresh read: new people / new folders show at once
    EMP.loaded=true; $('#v3q').value=''; EMP.q=''; EMP.rows=[]; EMP.all=[]; EMP.ready=false; EMP.showAll=false;
    FILT.clear(); SUB.pass=SUB.visa='all'; paintChips(); openPanel(false); applyFilter();   // → the calm middle
    runSearch('',loadFolders());
    if(matchMedia('(hover:hover) and (pointer:fine)').matches) $('#v3q').focus();   // computer only: no surprise phone keyboard
  }

  /* ── the card's document blocks = V2's own (app.js openEmployee: the P / V field lists, FL labels,
     cell() = a field shows ONLY when it has a value, the value exactly as stored; and app.css
     .doc / .doc-h / .grid / .cell for the look). V3 leaves out V2's status chip, «عرض» and print. ── */
  const P_FIELDS=['passport_no','passport_type','passport_issue','passport_expiry','dob','sex','nationality','place_of_birth','issuing_country','issuing_authority','national_id_no'];
  const NOFILE='لا يوجد ملف محفوظ لهذا المستند';
  const V_FIELDS=['visa_no','visa_type','visa_country','visa_issue','visa_expiry','visa_entry_days','visa_stay_days'];
  const FL={ passport_no:'رقم الجواز', passport_type:'النوع', passport_issue:'تاريخ الإصدار', passport_expiry:'تاريخ الانتهاء',
    dob:'تاريخ الميلاد', sex:'الجنس', nationality:'الجنسية', place_of_birth:'مكان الميلاد', issuing_country:'بلد الإصدار',
    issuing_authority:'جهة الإصدار', national_id_no:'الرقم الوطني', visa_no:'رقم التأشيرة', visa_type:'نوع التأشيرة',
    visa_country:'دولة التأشيرة', visa_issue:'تاريخ الإصدار', visa_expiry:'تاريخ الانتهاء', visa_entry_days:'صلاحية الدخول',
    visa_stay_days:'مدة الإقامة' };                    // = app.js FL (Arabic side), word for word
  const cell=(k,val)=>(val==null||String(val).trim()==='')?'':
    `<div class="cell"><label>${FL[k]||k}</label><div class="v">${esc(val)}</div></div>`;
  // file = is there a saved file behind «عرض»? none → the button is dim, and a tap says so (owner 2026-12-25)
  const docBlock=(icon,title,row,keys,view,file)=>`<div class="doc v3-docb">
      <div class="doc-h"><span class="v3-dic ${icon}" aria-hidden="true"><svg><use href="#${icon}"/></svg></span><span class="doc-t">${title}</span>${view?`<button class="v3-vbtn${file?'':' off'}" type="button" ${view}${file?' title="عرض الملف"':` aria-disabled="true" title="${NOFILE}"`}><svg aria-hidden="true"><use href="#v-eye"/></svg><span>عرض</span></button>`:''}</div>
      <div class="grid">${keys.map(k=>cell(k,row[k])).join('')}</div></div>`;

  const CARD={seq:0};
  async function openPerson(pid){
    const seq=++CARD.seq, body=$('#v3pbody'); body.innerHTML='<div class="v3-note">…</div>'; $('#v3print').hidden=true; CARD.pid=pid;
    let p=null, vs=[];
    try{
      const [pr,vr]=await Promise.all([
        sb.from('persons').select(['person_id','name_latin','name_native','photo','passport_scan','id_scan'].concat(P_FIELDS).join(',')).eq('person_id',pid).maybeSingle(),
        sb.from('visas').select(V_FIELDS.concat('visa_scan').join(',')).eq('person_id',pid).eq('is_current',true)]);
      if(pr.error) throw pr.error; p=pr.data; vs=(vr&&vr.data)||[];
    }catch(e){ console.warn('v3 person',e); }
    if(!EMP.folders) EMP.folders=await loadFolders();      // the card was opened straight from a link
    if(seq!==CARD.seq) return;
    if(!p){ body.innerHTML='<div class="v3-note">لم يُعثر على هذا الموظف.</div>'; return; }
    $('#v3print').hidden=false;
    // «طباعة» is prepared while the card is read (door2.js adPrep: the print service warmed for his newest folder, his files rendered on a PC)
    (window.requestIdleCallback||setTimeout)(()=>{ if(CARD.pid===pid&&CARD.seq===seq) addAsk('prep',{pid}).catch(()=>{}); },{timeout:1500});
    const name=p.name_latin||p.person_id, fs=EMP.folders.get(p.person_id)||[]; CARD.p=p;
    body.innerHTML=`
      <div class="v3-phead">
        <div class="ava v3-face" id="v3face" aria-hidden="true">${esc(initials(name))}</div>
        <h2><bdi>${esc(name)}</bdi></h2>
        ${p.name_native?`<div class="v3-native"><bdi>${esc(p.name_native)}</bdi></div>`:''}
      </div>
      ${p.passport_no?docBlock('v-pass','جواز السفر',p,P_FIELDS,'data-view="passport"',p.passport_scan||p.id_scan):'<div class="doc empty2">لا جواز مسجّل</div>'}
      ${vs.length?vs.map(v=>docBlock('v-visa','التأشيرة',v,V_FIELDS,`data-view="visa" data-key="${esc(v.visa_no||'')}"`,v.visa_scan)).join(''):'<div class="doc empty2">لا تأشيرة مسجّلة</div>'}
      ${fs.length?`<div class="doc v3-docb v3-folders">
        <div class="doc-h"><span class="v3-dic v-folder" aria-hidden="true"><svg><use href="#v-folder"/></svg></span><span class="doc-t">المعاملات</span></div>
        ${fs.map(d=>`<button class="v3-frow" type="button" data-fid="${esc(d.dossier_id)}"><span class="v3-fn"><bdi>${NM(d.name||'—')}</bdi></span><span class="v3-go" aria-hidden="true">‹</span></button>`).join('')}
      </div>`:''}`;
    if(p.photo){   // the big face = the sharp crop, the small thumb as its fallback (V2's card does the same)
      await signFaces([fullFace(p.photo),p.photo]);
      if(seq===CARD.seq) showFace($('#v3face'),fullFace(p.photo),p.photo,faceReady); }
  }

  /* ══ المعاملات — the archive (V3 step 4) ═════════════════════════════════════════════════════════
     FETCHES from V2 (Door 2), copies none of its logic, reads only — never dossier_open, so looking takes no edit lock:
       · the shelf = live folders (legal_dossiers, archived hidden), newest first, under their month; the search
                     finds a folder by its name OR by an employee inside it (name · passport no.).
       · the folder = V2's Door 2 WIZARD (owner, 2026-12-19): V3 draws V2's bar + V2's numbered steps as its tabs + ① الغلاف
                     (the folder's cover); ② الموظفون … ⑥ العلاقات العامة ARE the live UI's Door 2 pages: V2's own index.html +
                     app.js + door2.js opened in door2.js READ MODE (?d2read=<id>) in the screen under the tabs — the WhatsApp
                     kiosk's method (the app's own files, never copied), so every page is V2's own pixels. Read-only: no edit
                     lock, no save, every field locked; a roster row opens the employee's card. It opens by growing out of the
                     row that was tapped (320 ms).
                     Only a face: save · build · ZIP stay V2's, byte for byte.
       · no statuses (owner): a draft says «مسودة»; a folder whose papers aren't built shows its cover +
         employees and one quiet line instead of the papers. */
  const fmtDay=s=>{ try{ return new Date(s).toLocaleDateString('ar-IQ-u-nu-latn',{day:'2-digit',month:'2-digit',year:'numeric'}).replace(/[\u200e\u200f]/g,''); }
    catch(_){ return String(s||'').slice(0,10); } };                    // = door2.js fmtDay (+ the U+200F strip it needs inside <bdi dir=ltr>)
  const monthOf=s=>{ try{ return new Date(s).toLocaleDateString('ar-IQ-u-nu-latn',{month:'long',year:'numeric'}); }catch(_){ return ''; } };
  const isReady=d=>!!(d&&d.files&&d.files.zip&&d.build&&d.build.state==='done');     // = door2.js isReady
  const zipName=n=>(String(n||'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim()||'folder')+'.zip';   // = door2.js zipName
  const NM_RE=/^(التسلسل)\s+(.+?)(\s+رقم كتاب .+)?$/;               // = door2.js NM_RE: « رقم كتاب … 43» after the serial is Arabic
  const refOf=n=>{ const m=String(n||'').match(NM_RE); return m&&m[3]?m[3].trim():''; };
  const shortN=(n,of)=>`<span class="d2-short">⚑ ${num(n)} من ${num(+of)} موظفًا</span>`;   // = door2.js: the paper says 35, 34 rows were read (door2.css colours it)
  const waitN=n=>{ n=+n||0; return `${n===1?'موظف واحد':n===2?'موظفان':n<=10?num(n)+' موظفين':n<=99?num(n)+' موظفًا':num(n)+' موظف'}، بانتظار الاستمارة أو التعهد`; };   // = door2.js waitN: opened by a letter / a منح, its list not here yet
  const NM=n=>{ const s=String(n||''), m=s.match(NM_RE); return m?`${m[1]} <bdi dir="ltr">${esc(m[2])}</bdi>${esc(m[3]||'')}`:esc(s); };   // = door2.js NM: «التسلسل 1 (A) – n (B)», the tail reads left-to-right
  // the COVER (owner 2026-12-22): «التسلسل» on its own line, and under it «1 (name) – n (name)» IN ONE LINE, left-to-right —
  // never wrapped: fitRng() shrinks the font until the line fits the plate. Any other name stays as it was.
  const NMC=n=>{ const s=String(n||''), m=s.match(NM_RE); if(!m) return `<bdi>${esc(s)}</bdi>`;
    return `<span class="v3-cvser">${m[1]}</span><span class="v3-cvrng" dir="ltr">${m[2].split(/\s+–\s+/).map((p,i,a)=>`<span>${esc(p)}${i<a.length-1?' –':''}</span>`).join(' ')}</span>${m[3]?`<span class="v3-cvref">${esc(m[3].trim())}</span>`:''}`; };
  function fitRng(){ const r=document.querySelector('.v3-cvplate .v3-cvrng'); if(!r) return;
    r.style.fontSize=''; r.classList.remove('wrap'); if(!r.clientWidth) return;   // not on screen yet (book still opening) → the next call fits it
    let fs=parseFloat(getComputedStyle(r).fontSize);
    while(r.scrollWidth>r.clientWidth+1 && fs>11){ fs-=.5; r.style.fontSize=fs+'px'; }
    if(r.scrollWidth>r.clientWidth+1) r.classList.add('wrap'); }           // names too long even at 11px → the two ends go one under the other
  const fitSoon=()=>requestAnimationFrame(()=>{ fitRng(); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(fitRng); });
  addEventListener('resize',fitRng);
  const members=n=>`${num(n)} موظف`;                                  // = door2.js t2('members')
  /* the ZIP being prepared (owner 2026-12-20): Door 2's own build state, followed while it runs — a spinner on the folder's row and
     on its cover; when the ZIP is there, «التنزيل جاهز» shows once and fades out, and the cover gets «تنزيل المجلد (ZIP)» + «طباعة». */
  const isBusy=d=>!!(d&&d.build&&(d.build.state==='queued'||d.build.state==='building'));   // = door2.js paintList busy
  const JUST=new Map();                                               // folder id → when its ZIP became ready (the fading note)
  const justReady=d=>Date.now()-(JUST.get(d.dossier_id)||0)<4000;
  const BW={tm:null};
  function buildWatch(){
    if(BW.tm) return;
    const ids=()=>[...new Set([...SHELF.rows.filter(isBusy).map(d=>d.dossier_id),...(BOOK.d&&isBusy(BOOK.d)?[BOOK.d.dossier_id]:[])])];
    if(!ids().length) return;
    BW.tm=setTimeout(async()=>{ BW.tm=null; const want=ids(); if(!want.length) return;
      try{ const {data,error}=await sb.from('legal_dossiers').select('dossier_id,build,files').in('dossier_id',want); if(error) throw error;
        let shelf=false, book=false;
        (data||[]).forEach(x=>{
          const upd=d=>{ if(!d||d.dossier_id!==x.dossier_id) return false; const was=isBusy(d); d.build=x.build; d.files=x.files;
            if(was&&isReady(d)) JUST.set(d.dossier_id,Date.now()); return true; };
          SHELF.rows.forEach(d=>{ if(upd(d)) shelf=true; }); if(upd(BOOK.d)) book=true; });
        if(shelf) paintShelf();
        if(book&&BOOK.step===1&&$('#v3pages .v3-cover')) wizPaint();
      }catch(e){ console.warn('v3 build watch',e); }
      buildWatch(); },3000);
  }

  const SHELF={rows:[], loaded:false, q:'', seq:0, scrollY:0, showAll:false};
  async function loadShelf(){
    const seq=++SHELF.seq; SHELF.loaded=false;
    paintShelf();                                                  // calm stays calm; a list shows «…» until the read lands
    try{
      const ds=(await allRows(()=>sb.from('legal_dossiers').select('dossier_id,name,status,created_at,saved_at,updated_at,build,files,st_no:header->>st_no,sig_n:header->sig->>n,short_of:header->short->>of,born:header->>born,shrt:header->>short')
        .is('archived_at',null).order('created_at',{ascending:false}))).filter(d=>!prepD(d));
      const by=new Map(ds.map(d=>[d.dossier_id,Object.assign({},d,{members:[]})]));
      if(by.size){
        const ids=[...by.keys()];
        const [ms,ps]=await Promise.all([
          allRows(()=>sb.from('legal_dossier_members').select('dossier_id,serial,name,passport_no').in('dossier_id',ids).order('serial',{ascending:true})),
          allRows(()=>sb.from('legal_dossier_papers').select('dossier_id,paper_type,legal_papers(manh_number,manh_date)').in('dossier_id',ids).eq('state','stamped')).catch(()=>[])]);   // COMPLETE folders (owner 2026-12-28): read with the list → the mark is there at once
        ms.forEach(m=>{ const d=by.get(m.dossier_id); if(d) d.members.push(m); });
        const st=new Map(); ps.forEach(r=>{ const p=Array.isArray(r.legal_papers)?r.legal_papers[0]:r.legal_papers; if(!st.has(r.dossier_id)) st.set(r.dossier_id,{}); st.get(r.dossier_id)[r.paper_type]=p||{}; });
        by.forEach((d,id)=>{ const b=st.get(id)||{}; d.ok=d.status!=='draft'&&!!(b.istimara&&b.taahud&&b.manh&&b.manh.manh_number&&b.manh.manh_date); });   // = door2.js epComplete
      }
      if(seq!==SHELF.seq) return;
      SHELF.rows=[...by.values()]; SHELF.loaded=true; paintShelf(); buildWatch();
    }catch(e){ if(seq!==SHELF.seq) return; console.warn('v3 shelf',e);
      $('#v3shelf').innerHTML='<div class="v3-note">تعذّر فتح المعاملات — حاول مرة أخرى.</div>'; }
  }
  /* search-first (owner, 2026-12-19) = the same as الموظفين: the screen opens CALM — only the box, in the middle, no
     folders. Typing or «عرض الكل» → the box slides up and the folders appear; «مسح» brings the calm back. The shelf is
     still read on entry, in the background, so the list answers at once. */
  const shelfIdle=()=>!SHELF.q.trim()&&!SHELF.showAll&&LMODE.k!=='date';
  /* ── what the box searches (owner, 2026-12-20) — ONE choice at a time; picking one turns the others off:
       nothing picked → the folder's NAME only (employees are NOT searched unless «الموظف» is picked)
       رقم التأييد       → the station letter's number only, EXACT («5» ≠ 55)
       رقم العلاقات العامة → the relations letter's number only, EXACT — its own number (= the تأييد number + 1, as the
                            letter prints it: door2.js prNo / pr_letter.pr_number); a folder without one never shows
       الموظف           → the folders holding an employee whose name or passport number contains the text
       السنة / الشهر     → no typing: a year (newest first) + a month or «الكل» = the whole year, by the date the folder was
                            created — the same date the list groups its months by ── */
  const LMODE={k:'', y:0, mo:0};
  const ymOf=d=>{ const t=new Date(d.created_at); return isNaN(t)?[0,0]:[t.getFullYear(),t.getMonth()+1]; };
  const moName=m=>{ try{ return new Date(2000,m-1,15).toLocaleDateString('ar-IQ-u-nu-latn',{month:'long'}); }catch(_){ return String(m); } };
  function paintLDate(){ const on=LMODE.k==='date'; $('#v3ldate').hidden=!on; if(!on) return;
    const years=[...new Set(SHELF.rows.map(d=>ymOf(d)[0]).filter(Boolean))].sort((a,b)=>b-a);
    if(!LMODE.y){ LMODE.y=years[0]||new Date().getFullYear(); LMODE.mo=0; }            // a TYPED year stays, even one with no folders
    const months=[...new Set(SHELF.rows.map(ymOf).filter(([y])=>y===LMODE.y).map(([,m])=>m))].sort((a,b)=>a-b);
    // typable fields + a list to pick from (owner 2026-12-20): the list offers the years / months that HAVE folders
    $('#v3lyl').innerHTML=years.map(y=>`<option value="${y}"></option>`).join('');
    $('#v3lml').innerHTML=['الكل',...months.map(moName)].map(t=>`<option value="${esc(t)}"></option>`).join('');
    const fy=$('#v3ly'), fm=$('#v3lm');                                                // never rewrite the field being typed in
    if(document.activeElement!==fy){ fy.value=LMODE.y||''; fy.placeholder=''; }
    if(document.activeElement!==fm){ fm.value=LMODE.mo?moName(LMODE.mo):'الكل'; fm.placeholder=''; } }
  /* what was typed → a year (4 digits) / a month (1–12, its name, «اب» = «آب», the start of ONE name, «الكل» or empty = whole year);
     null = not (yet) a clear answer → nothing changes */
  const normAr=s=>latinDigits(s).toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
  const parseYear=s=>{ const t=latinDigits(s).trim(); return /^\d{4}$/.test(t)?+t:null; };
  function parseMonth(s,final){ const t=normAr(s); if(!t) return null; if(t===normAr('الكل')) return 0;   // empty = no change · «الكل» = whole year
    if(/^\d{1,2}$/.test(t)){ if(t==='1'&&!final) return null; const n=+t; return n>=1&&n<=12?n:null; }   // a lone «1» waits: 10 · 11 · 12 (12 = كانون الأول)
    const names=[...Array(12)].map((_,i)=>normAr(moName(i+1))), i=names.indexOf(t); if(i>=0) return i+1;
    const hits=names.map((n,k)=>n.startsWith(t)?k:-1).filter(k=>k>=0); return hits.length===1?hits[0]+1:null; }
  const LM_PH={'':'ابحث باسم المعاملة…', st:'اكتب رقم التأييد…', pr:'اكتب رقم العلاقات العامة…', emp:'اكتب اسم الموظف أو رقم جوازه…', date:'اختر السنة والشهر بالأسفل'};
  const LM_NONE={'':'لا معاملة بهذا الاسم.', st:'لا معاملة برقم التأييد هذا.', pr:'لا معاملة برقم العلاقات العامة هذا.', emp:'لا معاملة فيها هذا الموظف.', date:'لا معاملة في هذه الفترة.'};
  const latinDigits=s=>String(s==null?'':s).replace(/[\u0660-\u0669]/g,ch=>String(ch.charCodeAt(0)-0x660)).replace(/[\u06F0-\u06F9]/g,ch=>String(ch.charCodeAt(0)-0x6F0));
  const noKey=s=>latinDigits(s).replace(/\s+/g,'').toLowerCase();
  const stNoOf=d=>String((d.st_no!=null?d.st_no:(d.header&&d.header.st_no))||'').trim();
  const prNoOf=d=>{ const x=stNoOf(d), m=/\d+/.exec(x); return m? x.slice(0,m.index)+String(parseInt(m[0],10)+1)+x.slice(m.index+m[0].length) : ''; };   // = door2.js prNo
  function noHit(no,q){ const a=noKey(no), b=noKey(q); if(!a||!b) return false; if(a===b) return true;
    const m=/\d+/.exec(a); return /^\d+$/.test(b)&&!!m&&parseInt(m[0],10)===parseInt(b,10); }          // «55» finds «55» and «ش/55», never «555»
  function paintLMode(){ const k=LMODE.k;
    document.querySelectorAll('#v3lchips .v3-chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===k?'true':'false'));
    $('#v3lfbtn').classList.toggle('on',!!k); $('#v3lfbtn').setAttribute('aria-label',k?'تصفية — مفعّلة':'تصفية');
    $('#v3lq').placeholder=LM_PH[k]; $('#v3lq').disabled=k==='date'; paintLDate(); }
  function openLPanel(open){ $('#v3lfpanel').hidden=!open; $('#v3lfbtn').setAttribute('aria-expanded',open?'true':'false'); }
  function paintShelf(){
    const idle=shelfIdle(); $('#v3legalv').classList.toggle('idle',idle);
    if(idle){ $('#v3lcount').innerHTML=''; $('#v3shelf').innerHTML=''; return; }
    if(!SHELF.loaded){ $('#v3lcount').innerHTML=''; $('#v3shelf').innerHTML='<div class="v3-note">…</div>'; return; }
    const q=SHELF.q.trim().toLowerCase(), k=LMODE.k, hit=[];
    if(k==='date') paintLDate();                                      // the years/months follow the shelf as it loads
    SHELF.rows.forEach(d=>{
      if(k==='date'){ const [y,m]=ymOf(d); if(y===LMODE.y&&(!LMODE.mo||m===LMODE.mo)) hit.push([d,null]); return; }
      if(!q){ hit.push([d,null]); return; }                           // «عرض الكل»
      if(k==='st'){ if(noHit(stNoOf(d),q)) hit.push([d,null,'رقم التأييد '+stNoOf(d)]); return; }
      if(k==='pr'){ const p=prNoOf(d); if(noHit(p,q)) hit.push([d,null,'رقم العلاقات العامة '+p]); return; }
      if(k==='emp'){ const m=d.members.find(m=>(String(m.name||'')+' '+String(m.passport_no||'')).toLowerCase().includes(q));
        if(m) hit.push([d,m]); return; }                             // found through an employee → his name shows under the folder
      if(String(d.name||'').toLowerCase().includes(q)) hit.push([d,null]); });
    $('#v3lcount').innerHTML=(SHELF.rows.length?`<span><span class="num">${num(hit.length)}</span>&nbsp;${q||k==='date'?'نتيجة':'معاملة'}</span>`:'<span></span>')
      +'<button class="v3-clear" id="v3lclear" type="button">مسح</button>';     // = الموظفين: «مسح» = back to the calm middle
    if(!SHELF.rows.length){ $('#v3shelf').innerHTML='<div class="v3-note">لا مجلدات بعد</div>'; return; }      // = door2.js empty_h
    if(!hit.length){ $('#v3shelf').innerHTML=`<div class="v3-note">${LM_NONE[k]}</div>`; return; }
    let month=null, html='';
    hit.forEach(([d,m,tag])=>{
      const mo=monthOf(d.created_at); if(mo!==month){ html+=`<h2 class="v3-month">${esc(mo)}</h2>`; month=mo; }
      html+=`<button class="v3-row v3-shrow${NM_RE.test(d.name||'')?' ser':''}${d.ok?' ok':''}" type="button" data-fid="${esc(d.dossier_id)}">
        <span class="v3-shic" aria-hidden="true"><svg><use href="#${d.ok?'v-folder-ok':'v-folder'}"/></svg></span>
        <span class="v3-nm"><span class="v3-n1"><bdi>${NM(String(d.name||'—').replace(/\s+رقم كتاب .+$/,''))}</bdi></span>
          ${refOf(d.name)?`<small class="v3-ref">${esc(refOf(d.name))}</small>`:''}<small>${m?`<bdi>${esc(m.name||m.passport_no)}</bdi>`:tag?`<bdi>${esc(tag)}</bdi> · ${members(d.members.length)}`:`${!d.members.length&&+d.sig_n?waitN(d.sig_n):+d.short_of?shortN(d.members.length,d.short_of):members(d.members.length)} · <bdi dir="ltr" class="v3-date">${esc(fmtDay(d.created_at))}</bdi>`}</small></span>
        ${justReady(d)?'<span class="v3-zipok">التنزيل جاهز</span>':''}<span class="v3-go" aria-hidden="true">‹</span>
      </button>`; });
    $('#v3shelf').innerHTML=html;
  }
  function enterShelf(){ $('#v3lq').value=''; SHELF.q=''; SHELF.showAll=false; LMODE.k=''; paintLMode(); openLPanel(false); loadShelf();
    if(matchMedia('(hover:hover) and (pointer:fine)').matches) $('#v3lq').focus(); }   // computer only: no surprise phone keyboard
  function clearShelf(){ $('#v3lq').value=''; SHELF.q=''; SHELF.showAll=false; LMODE.k=''; paintLMode(); openLPanel(false); paintShelf(); window.scrollTo(0,0); }

  /* ── the folder = V2's wizard: V3's tabs + ① the cover; ②…⑥ = V2's Door 2 pages in read mode ── */
  const STEPS=['الغلاف','الموظفون','الاستمارة','التعهد','تأييد المحطة','العلاقات العامة'];   // ① V3's cover · ②…⑥ = door2.js t2 s2…s6
  const BOOK={id:null, d:null, n:0, seq:0, step:1, from:null, manh:false, st:[], only:[], sub:'orig', subAt:null};
  // STAMPED PAPERS (owner 2026-12-21): a stamped استمارة / تعهد = a 2nd SUB-STEP of ③ / ④. Two dots unfold under the tab when the
  // step is reached, «التالي» walks original → stamped → next step, «السابق» walks back, the dots fold away on leaving.
  // Which papers are stamped comes from V2's page («opened»); the styles are door2.css's (.d2-subs) — V3 decides nothing.
  const SUBT={3:'istimara',4:'taahud',5:'taiid',6:'alaqat'};   // 2026-12-22: ⑤ تأييد · ⑥ العلاقات get the same two dots (door2 read mode follows its SP_STEP)
  const hasSt=i=>!!(SUBT[i]&&BOOK.st.includes(SUBT[i]));
  const subsHtml=(cur,cls)=>`<span class="d2-subs${cls}" role="radiogroup" aria-label="الأصل / المختوم"><button class="d2-sub${cur==='orig'?' on':''}" data-sub="orig" type="button" role="radio" aria-checked="${cur==='orig'}" title="الأصل"></button><i class="d2-subln" aria-hidden="true"></i><button class="d2-sub st${cur==='stamp'?' on':''}" data-sub="stamp" type="button" role="radio" aria-checked="${cur==='stamp'}" title="المختوم"></button></span>`;
  function v3Next(){ if(hasSt(BOOK.step)&&BOOK.sub==='orig'){ setStep(BOOK.step,'stamp'); return; } setStep(BOOK.step+1,'orig'); }
  function v3Prev(){ if(hasSt(BOOK.step)&&BOOK.sub==='stamp'){ setStep(BOOK.step,'orig'); return; } setStep(BOOK.step-1,'stamp'); }
  // STAMPED PAPERS (owner 2026-12-20): a folder whose stamped منح came back gets a 7th tab = V2's own منح page (door2.js 'm'),
  // known from V2's page itself (its «opened» says what the folder holds stamped) — V3 decides nothing
  const steps=()=>BOOK.manh?STEPS.concat(['منح سمة الدخول']):STEPS;
  const RMOT=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  /* the wizard grows out of the row that was tapped (owner: the opening leads the user into the wizard) */
  function growIn(){
    const r=BOOK.from; BOOK.from=null; const bk=$('#v3book'); if(!r||RMOT.matches||!bk.animate) return;
    requestAnimationFrame(()=>{ const f=bk.getBoundingClientRect(); if(!f.width||!f.height) return;
      bk.animate([{transformOrigin:'0 0',transform:`translate(${r.left-f.left}px,${r.top-f.top}px) scale(${r.width/f.width},${r.height/f.height})`,opacity:.25,borderRadius:'14px'},
                  {transformOrigin:'0 0',transform:'none',opacity:1,borderRadius:'0'}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'}); });
  }
  async function openBook(id,reuse){
    if(reuse&&BOOK.id===id&&BOOK.d){ wizPaint(); return; }                   // back from an employee's card → the same step
    const seq=++BOOK.seq; Object.assign(BOOK,{id, d:null, n:0, step:1, manh:false, st:[], only:[], sub:'orig', subAt:null, ep:null, epOk:false});
    $('#v3bkt').textContent=''; $('#v3steps').innerHTML=''; $('#v3wprev').hidden=true; $('#v3wnext').hidden=true;
    frameShow(false); $('#v3pages').innerHTML='<div class="v3-note">…</div>';
    growIn();
    d2Want(id);                                                                // V2's page starts on this folder now → ② opens at once
    let d=null, n=0, ok=false;
    try{
      const [a,b,c]=await Promise.all([
        sb.from('legal_dossiers').select('dossier_id,name,status,created_at,files,build,sig_n:header->sig->>n,short_of:header->short->>of').eq('dossier_id',id).is('archived_at',null).maybeSingle(),
        sb.from('legal_dossier_members').select('serial').eq('dossier_id',id),
        sb.from('legal_dossier_papers').select('paper_type,legal_papers(manh_number,manh_date)').eq('dossier_id',id).eq('state','stamped')]);   // ENTRY PREP: complete? known with the cover → the button is there at once
      if(a.error) throw a.error; if(b.error) throw b.error;
      d=a.data; n=(b.data||[]).length;
      if(!c.error){ const by={}; (c.data||[]).forEach(r=>{ const p=Array.isArray(r.legal_papers)?r.legal_papers[0]:r.legal_papers; by[r.paper_type]=p||{}; });
        ok=!!(by.istimara&&by.taahud&&by.manh&&by.manh.manh_number&&by.manh.manh_date); }   // = door2.js epComplete
    }catch(e){ console.warn('v3 book',e); }
    if(seq!==BOOK.seq) return;
    if(!d){ $('#v3pages').innerHTML='<div class="v3-note">لم يُعثر على هذه المعاملة.</div>'; return; }
    BOOK.d=d; BOOK.n=n; BOOK.epOk=ok&&d.status!=='draft';
    $('#v3bkt').innerHTML=`<bdi>${NM(d.name||'—')}</bdi>`;
    wizPaint(); buildWatch();
    if(isReady(d)) addAsk('fwarm',{id:d.dossier_id}).catch(()=>{});   // Door 2's own warm-up → «طباعة» skips the paper conversion
    if(BOOK.epOk) epAsk(d);                                        // the copy itself is made now, so the tap copies at once
  }
  /* ENTRY PREP «نسخ للادخال» (owner 2026-12-27): only a COMPLETE folder (stamped استمارة + stamped تعهد + منح with number and date)
     shows it on the cover, beside ZIP + «طباعة». V3 decides nothing: V2's own page (door2.js epText) says whether the folder is
     complete and hands back the copy, made ahead so the tap copies at once. */
  function epAsk(d){ const id=d.dossier_id;
    BOOK.epP=addAsk('epack',{id,name:d.name||''}); BOOK.epP.then(r=>{ if(BOOK.id!==id) return; BOOK.ep=r&&r.complete?{text:r.text,at:Date.now()}:null; if(r&&!r.complete&&BOOK.epOk){ BOOK.epOk=false; if(BOOK.step===1) wizPaint(); } }).catch(()=>{}); }
  async function epCopy(btn){
    if(btn.disabled||btn.getAttribute('aria-busy')==='true') return; const id=BOOK.id;
    btn.setAttribute('aria-busy','true');                              // owner 2026-12-30: the print's spinner in place of the icon while the copy is made
    try{ let text=BOOK.ep&&Date.now()-BOOK.ep.at<3600e3?BOOK.ep.text:'';
      if(!text){ const r=await (BOOK.epP&&!BOOK.ep?BOOK.epP.catch(()=>null):null)||await addAsk('epack',{id,name:(BOOK.d&&BOOK.d.name)||''}); /* the copy made on opening, if still on its way */ text=r&&r.complete?r.text:''; if(text&&BOOK.id===id) BOOK.ep={text,at:Date.now()}; }
      if(!text) throw new Error('not complete');
      await navigator.clipboard.writeText(text); note('نُسخ — افتح بوابة السمة واضغط «ابدأ»');
    }catch(e){ console.warn('v3 entry copy',e); note('تعذّر النسخ — حاول مرة أخرى'); }
    finally{ btn.removeAttribute('aria-busy'); }
    btn.disabled=true; setTimeout(()=>{ btn.disabled=false; },1500);
  }
  async function bookRefresh(){                // after the live wizard closes on this folder: its new state + employees, V2's pages re-read
    const id=BOOK.id, seq=BOOK.seq;
    try{ const [a,b]=await Promise.all([
        sb.from('legal_dossiers').select('dossier_id,name,status,created_at,files,build,sig_n:header->sig->>n,short_of:header->short->>of').eq('dossier_id',id).is('archived_at',null).maybeSingle(),
        sb.from('legal_dossier_members').select('serial').eq('dossier_id',id)]);
      if(seq!==BOOK.seq||!a.data) return; BOOK.d=a.data; BOOK.n=(b.data||[]).length;
      $('#v3bkt').innerHTML=`<bdi>${NM(a.data.name||'—')}</bdi>`;
    }catch(e){ console.warn('v3 book refresh',e); return; }
    d2Want(id); wizPaint(); buildWatch();
  }
  function setStep(n,sub){ if(!BOOK.d) return; n=Math.max(1,Math.min(steps().length,n)); const sb2=hasSt(n)&&sub==='stamp'?'stamp':'orig';
    if(n===BOOK.step&&sb2===BOOK.sub) return; BOOK.step=n; BOOK.sub=sb2; wizPaint(); $('#v3book').scrollTop=0; }
  function wizPaint(){
    const d=BOOK.d; if(!d) return;
    const i=BOOK.step;
    const one=k=>k===i&&SUBT[k]&&BOOK.only.includes(SUBT[k])?'<span class="d2-subs"><button class="d2-sub st on" type="button" title="المختوم" tabindex="-1"></button></span>':'';   // scenario 2 (owner 2026-12-30): the stamped one alone = one ✓ dot (V2's page says which: «only»)
    const subs=k=>!hasSt(k)?one(k):k===i?subsHtml(BOOK.sub,BOOK.subAt===k?'':' in'):BOOK.subAt===k?subsHtml(BOOK.subWas||'orig',' out'):'';
    $('#v3steps').innerHTML=steps().map((t,n)=>`<span class="d2-stw"><button class="d2-step${n+1===i?' on':''}${n+1<i?' done':''}" data-step="${n+1}" type="button"><i>${n===6?'✓':n+1}</i><span>${esc(t)}</span></button>${subs(n+1)}</span>`).join('');
    BOOK.subAt=hasSt(i)?i:null; BOOK.subWas=BOOK.sub;
    document.querySelectorAll('#v3steps .d2-subs.out').forEach(x=>x.addEventListener('animationend',()=>x.remove(),{once:true}));   // fold, then go
    const on=$('#v3steps .d2-step.on'); if(on&&on.scrollIntoView) on.scrollIntoView({block:'nearest',inline:'nearest'});
    $('#v3wprev').hidden=i<=1; $('#v3wnext').hidden=i>=steps().length&&!(hasSt(i)&&BOOK.sub==='orig');
    if(i>1){ d2Step(i); return; }
    frameShow(false);
    $('#v3pages').innerHTML=`<div class="v3-cover" role="button" tabindex="0" aria-label="افتح المعاملة">
        <div class="v3-cvplate${/^التسلسل\s/.test(d.name||'')?' ser':''}"><span class="v3-cvic" aria-hidden="true"><svg><use href="#v-folder"/></svg></span>
          <h2>${NMC(d.name||'—')}</h2>
          <div class="v3-cvmeta"><span>${!BOOK.n&&+d.sig_n?esc(waitN(d.sig_n)):+d.short_of?shortN(BOOK.n,d.short_of):esc(members(BOOK.n))}</span><span aria-hidden="true">·</span><bdi dir="ltr">${esc(fmtDay(d.created_at))}</bdi></div></div>
        ${d.status==='draft'?'<span class="v3-cvstamp">مسودة</span>':''}
        ${isBusy(d)?'<div class="v3-cvprep" role="status"><i class="v3-spin" aria-hidden="true"></i>يُجهَّز ملف التنزيل…</div>'
          :`${justReady(d)?'<div class="v3-cvok" role="status">التنزيل جاهز</div>':''}${cvBar(d)}${d.status==='draft'&&!(!BOOK.n&&+d.sig_n)?'<button class="v3-cvzip" type="button" data-cont>إكمال المعاملة</button>':''}`}
        <span class="v3-cvopen">افتح <span aria-hidden="true">‹</span></span></div>`;
    fitSoon();
  }
  /* ②…⑥ = V2's own page (../index.html?d2read=<id>) under the tabs. ONE V2 page serves the whole visit: the next folder and
     every step change are sent to it by message (same origin only); it answers «opened», «person» (a roster row) and keys. */
  const D2={el:null, ready:false, at:null, want:null};          // the V2 page · the folder it shows · the folder V3 wants
  function d2Post(m){ if(D2.el&&D2.el.contentWindow) D2.el.contentWindow.postMessage(Object.assign({d2r:1},m),location.origin); }
  function d2Want(id){
    D2.want=id; D2.at=null;
    if(!D2.el){ const f=document.createElement('iframe'); f.className='v3-d2'; f.title='صفحات المعاملة'; f.hidden=true;
      f.src='../index.html?d2read='+encodeURIComponent(id)+'&step=2'; $('#v3book .d2-wrap').appendChild(f); D2.el=f; return; }
    if(D2.ready) d2Post({op:'open',id,step:BOOK.step>1?BOOK.step:2});   // not ready yet → its first «opened» asks again
  }
  /* how the folder was reached (owner 2026-12-20), sent with every step to V2's page:
       · from «الموظف» on the shelf → `flash` = what was typed: the matching employee(s) on ② flash ~3.5 s, once
       · from an employee's own card → `mark` = him: his row in the استمارة / تعهد carries the print's yellow highlighter */
  const VIA={id:null, flash:null, mark:null};
  function viaSet(id,flash,mark){ Object.assign(VIA,{id:String(id),flash:flash||null,mark:mark||null}); }
  function d2Step(i){
    if(String(D2.at)!==String(BOOK.id)){ frameShow(false); $('#v3pages').innerHTML='<div class="v3-note">…</div>'; return; }   // shows on «opened»
    const via=VIA.id===String(BOOK.id), flash=via&&i===2?VIA.flash:null; if(flash) VIA.flash=null;
    d2Post({op:'step',step:i===7?'m':i,show:BOOK.sub,mark:via?VIA.mark:null,flash}); frameShow(true);
  }
  function frameShow(on){ $('#v3book').classList.toggle('v3-onframe',on); if(D2.el) D2.el.hidden=!on; $('#v3pages').hidden=on; }
  function d2Drop(){ if(D2.el) D2.el.remove(); Object.assign(D2,{el:null, ready:false, at:null, want:null}); }
  /* «إضافة» = the live UI's own add (owner 2026-12-19): ONE V2 page in add mode (../index.html?v3add=1) shows V2's intake
     box (الموظفين: passports + compressed files) or a NEW legal folder in Door 2's wizard (المعاملات). It is made once and
     stays alive after it closes, so uploads and a folder's build go on in it; V3 only shows / hides it. */
  const ADD={el:null, ready:false, want:null, btn:null, id:null, more:null};
  function addPage(){
    if(ADD.el) return ADD.el;
    const f=document.createElement('iframe'); f.className='v3-addpg'; f.title='إضافة'; f.hidden=true;
    f.src='../index.html?v3add=1'; document.body.appendChild(f); return ADD.el=f;
  }
  function addOpen(what,btn,id,more){
    if(ADD.want) return;
    ADD.want=what; ADD.btn=btn||null; ADD.id=id||null; ADD.more=more||null;   // id = an existing empty draft · more = the choice made on its ② (src, files) if(btn) btn.setAttribute('aria-busy','true');
    addPage(); if(ADD.ready) addSend();
  }
  function addSend(){ if(ADD.want&&ADD.el) ADD.el.contentWindow.postMessage(Object.assign({d2r:1,op:ADD.want,id:ADD.id||undefined,since:V3_SINCE,kinds:REV_KINDS},ADD.more||{}),location.origin); }
  function addIdle(){ ADD.want=null; if(ADD.btn) ADD.btn.removeAttribute('aria-busy'); }
  function addShow(){
    const f=ADD.el; f.hidden=false; document.body.classList.add('v3-adding'); f.focus();
    const b=ADD.btn; if(!b||RMOT.matches||!f.animate) return; const r=b.getBoundingClientRect();
    f.animate([{transformOrigin:`${r.left+r.width/2}px ${r.top+r.height/2}px`,transform:'scale(.06)',opacity:0},
               {transformOrigin:`${r.left+r.width/2}px ${r.top+r.height/2}px`,transform:'none',opacity:1}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
  }
  function addHide(m){
    const f=ADD.el; if(f) f.hidden=true; document.body.classList.remove('v3-adding');
    const b=ADD.btn; addIdle(); if(b&&!b.closest('[hidden]')) b.focus();
    if(m.what==='folder'&&m.id){ SHELF.loaded=false; if(lastView==='legal'){ SHELF.showAll=true; loadShelf(); }   // the new folder is on the shelf at once
      if(BOOK.d&&String(BOOK.id)===String(m.id)) bookRefresh(); }                                                  // the open folder shows what was just added
    if(m.what==='people'||m.what==='review'){ EMP.loaded=false; EMP.folders=null; paintReview(); }
    if(m.what==='folder'||m.what==='folders'){ EMP.folders=null; paintReview(); }                                    // finished or removed → the review counts again
    if(m.what==='papers'){ SHELF.loaded=false; EMP.folders=null; paintReview(); if(lastView==='legal') loadShelf(); if(BOOK.d) bookRefresh(); }   // a paper's answer may make a folder                                                       // the next visit reads the new people
  }
  function addDrop(){ if(ADD.el) ADD.el.remove(); Object.assign(ADD,{el:null, ready:false}); addIdle(); document.body.classList.remove('v3-adding');
    ASK.queue.length=0; ASK.wait.forEach(w=>w.rej(new Error('closed'))); ASK.wait.clear(); }
  /* ── the card's «عرض» · «طباعة» (owner 2026-12-20) are ASKED of the same live-UI page: it finds his files with the live UI's own
     rules and engines (door2.js adFile / adPrint) and answers with the pages; V3 only shows or prints them. ── */
  const ASK={n:0, wait:new Map(), queue:[]};
  /* «تنزيل ZIP» (owner 2026-12-29): the folder ZIP + its stamped papers as JPG pages, put together by V2's own page (it has pdf.js + JSZip);
     nothing stamped / anything fails → the plain ZIP, as before. */
  async function zipGo(btn,d){
    if(!d||!d.files||!d.files.zip||btn.disabled) return; btn.disabled=true; const fn=zipName(d.name);
    try{ const r=await addAsk('zipx',{id:d.dossier_id,key:d.files.zip});
      if(r&&r.blob){ const u=URL.createObjectURL(r.blob), a=document.createElement('a'); a.href=u; a.download=fn; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),8000); }
      else await saveAs(d.files.zip,fn); }
    catch(_){ try{ await saveAs(d.files.zip,fn); }catch(e){ note('تعذّر التنزيل — حاول مرة أخرى'); } }
    finally{ btn.disabled=false; }
  }
  function addAsk(op,data){ return new Promise((res,rej)=>{ const rid=++ASK.n, msg=Object.assign({d2r:1,op,rid},data); ASK.wait.set(rid,{res,rej});
    addPage(); if(ADD.ready) askSend(msg); else ASK.queue.push(msg); }); }
  function askSend(msg){ if(ADD.ok&&ADD.el){ ADD.el.contentWindow.postMessage(msg,location.origin); return; }
    const w=ASK.wait.get(msg.rid); ASK.wait.delete(msg.rid); if(w) w.rej(new Error('signin')); }
  const isPhone=()=>/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/i.test(navigator.platform));   // = door2.js isPhone
  /* «عرض» = the ORIGINAL file in a new tab, as the live UI's «عرض» (owner 2026-12-20). The tab opens on the tap itself (a tab opened after
     a wait is blocked as a pop-up), shows «…», then goes to the file's link that the live-UI page hands back. */
  async function viewOpen(btn){
    if(btn.classList.contains('off')){ note(NOFILE); return; }
    let tab=null; try{ tab=window.open('','_blank'); if(tab){ tab.opener=null; tab.document.write('<meta name=viewport content="width=device-width"><title>…</title><body style="font:18px system-ui;text-align:center;padding:48px 16px;color:#888;background:#1c1b18" dir="rtl">جارٍ فتح الملف…'); } }catch(_){ tab=null; }
    btn.setAttribute('aria-busy','true');
    try{ const r=await addAsk('file',{pid:CARD.pid,kind:btn.dataset.view,key:btn.dataset.key||''}), u=r.urls&&r.urls[0];
      if(!u){ if(tab) tab.close(); note(NOFILE); return; }
      if(tab&&!tab.closed) tab.location.href=u; else window.open(u,'_blank','noopener');
    }catch(e){ console.warn('v3 view',e); try{ if(tab) tab.close(); }catch(_){} note('تعذّر فتح الملف — حاول مرة أخرى'); }
    finally{ btn.removeAttribute('aria-busy'); }
  }
  async function printCard(){
    const b=$('#v3print'); if(b.getAttribute('aria-busy')==='true') return; b.setAttribute('aria-busy','true');
    const job=isPhone()?PhonePrint.start(()=>b.removeAttribute('aria-busy')):null;   // a phone prepares and prints HERE (assets/phone-print.js), never behind a new tab
    try{ const r=await addAsk('print',{pid:CARD.pid});
      if(job&&job.dead) return;
      const miss=r.skipped&&r.skipped.length?'لم تُجهَّز بعد فلم تُطبع: '+r.skipped.join('، '):''; if(miss&&!(job&&r.pages&&r.html)) note(miss);   // on a phone it is said in the ready card
      if(!r.pages||!r.html){ if(job) job.close(); if(!miss) note('لا توجد ملفات للطباعة'); return; }
      if(job){ await job.show(r.html,miss); return; }
      const url=URL.createObjectURL(new Blob([r.html],{type:'text/html'})); setTimeout(()=>URL.revokeObjectURL(url),600000);
      printFrame(url);
    }catch(e){ console.warn('v3 print',e); if(job){ if(job.dead) return; job.close(); } note('تعذّرت الطباعة — حاول مرة أخرى'); }
    finally{ b.removeAttribute('aria-busy'); }
  }
  /* the cover's «طباعة» opens Door 2's print drawer (owner 2026-12-20: «the slider we know», = Door 2's «drop» drawer, its
     classes from door2.css): copies of استمارة · تعهد · تأييد · علاقات + الجوازات, then «اطبع». The numbers are Door 2's own —
     read from it (door2.js adFolderCounts) and handed back with the print (adFolderPrint remembers them, like Door 2). */
  const FP={open:false, id:null, c:null, n:null, np:null};
  const FP_F=[['ist','استمارة',''],['taa','تعهد',''],['sta','تأييد','كتاب تأييد المحطة — صفر = لا يدخل في الطباعة'],['pr','علاقات','كتاب العلاقات العامة — صفر = لا يدخل في الطباعة']];   // = door2.js t2 p_ist…p_pr_tip
  /* the cover's tools = ONE strip of equal cells with thin lines between (owner 2026-12-28: «like each one is a square in the rectangle»).
     «طباعة» opens a drawer under itself, so it sits where the drawer has room on both sides: the MIDDLE of three
     (ZIP · طباعة · نسخ للادخال, right to left), the RIGHT of two (طباعة · ZIP). «نسخ للادخال» = complete folders only. */
  function cvBar(d){
    const z=d.files&&d.files.zip?'<button class="v3-cvzip" type="button" data-zip title="تنزيل المجلد (ZIP)"><svg aria-hidden="true"><use href="#v-down"/></svg>تنزيل ZIP</button>':'',
          p=isReady(d)?fpHtml():'',
          e=BOOK.epOk?'<button class="v3-cvzip v3-cvent" type="button" data-entry title="انسخ بيانات الطلب والموظفين لأداة «الادخال السريع» في بوابة السمة"><svg aria-hidden="true"><use href="#v-pass"/></svg>نسخ للادخال</button>':'';
    const c=(e?[z,p,e]:[p,z]).filter(Boolean);
    return c.length>1?`<div class="v3-cvbar" role="group" aria-label="أدوات المجلد">${c.join('')}</div>`:(c[0]||'');
  }
  function fpHtml(){
    if(FP.id!==BOOK.id){ FP.open=false; FP.id=BOOK.id; FP.n=null; FP.np=null; }
    return `<span class="d2-pu d2-pu-drop v3-cvpu${FP.open?' is-open':''}">
      <button class="v3-cvzip v3-cvprint" type="button" data-fpk aria-expanded="${FP.open}" title="طباعة نسخ من الاستمارة والتعهد وجوازات الموظفين"><svg aria-hidden="true"><use href="#v-print"/></svg>طباعة</button>
      <div class="d2-pdr d2-pdr-drop v3-fpdr${FP.open?' open':''}"><div class="d2-pdin"><div class="d2-prow">
        ${FP_F.map(([k,l,t])=>`<label class="d2-pf"${t?` title="${t}"`:''}><span>${l}</span><input class="d2-pn" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" enterkeyhint="done" data-f="${k}" value="${FP.c?FP.c[k]:''}"></label>`).join('')}
        <label class="d2-pf d2-pfp"><input type="checkbox" data-f="pass"${!FP.c||FP.c.pass?' checked':''}><span>الجوازات</span><b dir="ltr" data-f="n">· …</b></label>
        <button class="d2-nav primary" type="button" data-f="go" title="جهّز الملف وافتح نافذة الطباعة">اطبع</button></div>
        <div class="d2-pnote" data-f="note"></div></div></div></span>`;
  }
  const fpEl=s=>$('#v3pages .v3-fpdr '+s);
  function fpSync(){                           // = door2.js pSync: the go button, the passports count, the quiet warning
    const r=$('#v3pages .v3-fpdr'); if(!r) return; const c=FP.c;
    const any=!!c&&(c.ist>0||c.taa>0||c.sta>0||c.pr>0||(c.pass&&FP.np!==0)), go=fpEl('[data-f="go"]');
    go.disabled=!any; go.title=!c?'…':any?'جهّز الملف وافتح نافذة الطباعة':'اختر ما تريد طباعته';
    const nn=fpEl('[data-f="n"]'); nn.textContent='· '+(FP.n==null?'…':FP.n); nn.classList.toggle('off',!!c&&!c.pass);
    if(c) FP_F.forEach(([k])=>{ const el=fpEl(`[data-f="${k}"]`); if(document.activeElement!==el) el.value=c[k]; });
    const miss=c&&c.pass&&FP.n!=null&&FP.np!=null&&FP.n>FP.np;
    fpEl('[data-f="note"]').innerHTML=miss?`<span class="d2-pwarn">⚠ ${num(FP.n-FP.np)} بلا جواز</span>`:'';
  }
  function fpToggle(on){
    FP.open=on==null?!FP.open:on; const u=$('#v3pages .v3-cvpu'); if(!u) return;
    u.classList.toggle('is-open',FP.open); u.querySelector('.v3-fpdr').classList.toggle('open',FP.open); u.querySelector('[data-fpk]').setAttribute('aria-expanded',FP.open);
    if(!FP.open) return;
    { const cv=u.closest('.v3-cover'), b=u.getBoundingClientRect(), r=cv&&cv.getBoundingClientRect();   // room below inside the cover? else it opens up
      u.querySelector('.v3-fpdr').classList.toggle('up',!!r&&r.bottom-b.bottom<u.querySelector('.d2-prow').scrollHeight+24); }
    fpSync();
    const id=BOOK.id; addAsk('fcounts',{id}).then(r=>{ if(BOOK.id!==id) return;
      FP.c=FP.c||{ist:r.ist,taa:r.taa,sta:r.sta,pr:r.pr,pass:r.pass}; FP.n=r.n; FP.np=r.np; fpSync(); })
      .catch(e=>{ console.warn('v3 print counts',e); });
  }
  function fpGo(){
    if(!FP.c||fpEl('[data-f="go"]').disabled) return;
    fpToggle(false); printFolder($('#v3pages [data-fpk]'),Object.assign({},FP.c));
  }
  async function printFolder(b,cnt){          // the drawer's «اطبع» = Door 2's own folder print (door2.js adFolderPrint), printed here
    if(!BOOK.d||!b||b.getAttribute('aria-busy')==='true') return; b.setAttribute('aria-busy','true');
    const job=isPhone()?PhonePrint.start(()=>b.removeAttribute('aria-busy')):null;   // a phone prepares and prints HERE (assets/phone-print.js), never behind a new tab
    try{ const r=await addAsk('fprint',{id:BOOK.d.dossier_id,c:cnt});
      if(job&&job.dead) return;
      if(!r.html){ if(job) job.close(); note('لا توجد ملفات للطباعة'); return; }
      if(job){ await job.show(r.html); return; }
      const url=URL.createObjectURL(new Blob([r.html],{type:'text/html'})); setTimeout(()=>URL.revokeObjectURL(url),600000);
      printFrame(url);
    }catch(e){ console.warn('v3 folder print',e); if(job){ if(job.dead) return; job.close(); } note('تعذّرت الطباعة — حاول مرة أخرى'); }
    finally{ b.removeAttribute('aria-busy'); }
  }
  function printFrame(url){   // = door2.js pOpen: the page in a tiny frame, every page decoded, then the browser's own print window
    const old=document.getElementById('v3pframe'); if(old) old.remove();
    const f=document.createElement('iframe'); f.id='v3pframe'; f.setAttribute('aria-hidden','true'); f.tabIndex=-1;
    f.style.cssText='position:fixed;bottom:0;left:0;width:2px;height:2px;border:0;opacity:0;pointer-events:none';
    f.onload=()=>{ const t0=Date.now(), wait=()=>{ let ok=false; try{ ok=!!f.contentWindow.__ready; }catch(_){}
      if(ok||Date.now()-t0>20000){ try{ f.contentWindow.focus(); f.contentWindow.print(); }catch(_){ note('تعذّرت الطباعة — حاول مرة أخرى'); } } else setTimeout(wait,120); }; wait(); };
    f.src=url; document.body.appendChild(f);
  }
  window.addEventListener('message',e=>{ const m=e.data;
    if(!ADD.el||e.source!==ADD.el.contentWindow||e.origin!==location.origin||!m||!m.d2r||!m.add) return;
    if(m.op==='ready'){ ADD.ready=true; ADD.ok=!!m.ok; ASK.queue.splice(0).forEach(askSend); if(!m.ok){ if(ADD.want){ addIdle(); note('تعذّر فتح الإضافة — سجّل الدخول من جديد'); } return; } addSend(); return; }
    if(m.op==='reply'){ const w=ASK.wait.get(m.rid); if(!w) return; ASK.wait.delete(m.rid); if(m.ok) w.res(m); else w.rej(new Error(m.err||'fail')); return; }
    if(m.op==='shown'){ addShow(); return; }
    if(m.op==='closed'){ if(ADD.el&&ADD.el.hidden){ addIdle(); if(m.why) note(m.why==='?'?'تعذّر فتح المعاملة — حاول مرة أخرى':m.why); if(m.what==='review'||m.what==='papers'||m.what==='folders') paintReview(); return; } addHide(m); } });
  document.addEventListener('click',e=>{ const b=e.target.closest('.v3-addbtn'); if(b) addOpen(b.dataset.add==='folder'?'folder':'people',b); });
  const addWarm=()=>{ if(ADD.el) return; (window.requestIdleCallback||setTimeout)(()=>addPage(),{timeout:1500}); };   // made while the list is read → the add opens at once
  window.addEventListener('message',e=>{ const m=e.data;
    if(!D2.el||e.source!==D2.el.contentWindow||e.origin!==location.origin||!m||!m.d2r) return;
    if(m.op==='opened'){ D2.ready=true;
      if(String(m.id)!==String(D2.want)){ d2Post({op:'open',id:D2.want,step:BOOK.step>1?BOOK.step:2}); return; }
      if(!m.ok){ if(BOOK.step>1&&!$('#v3book').hidden) $('#v3pages').innerHTML='<div class="v3-note">تعذّر فتح صفحات المعاملة — حاول مرة أخرى.</div>'; return; }
      D2.at=D2.want;
      if(String(BOOK.id)===String(D2.at)){ const st=Array.isArray(m.stamped)?m.stamped.slice().sort():[], mh=st.includes('manh')||(Array.isArray(m.only)&&m.only.includes('manh')), on1=Array.isArray(m.only)?m.only.slice().sort():[];   // STAMPED PAPERS: the منح tab + the sub-dots
        if(mh!==BOOK.manh||st.join()!==BOOK.st.join()||on1.join()!==BOOK.only.join()){ BOOK.manh=mh; BOOK.st=st; BOOK.only=on1; if(BOOK.step>steps().length) BOOK.step=1; if(!hasSt(BOOK.step)) BOOK.sub='orig';
          if(BOOK.d&&!$('#v3book').hidden){ wizPaint(); return; } } }
      if(!$('#v3book').hidden&&BOOK.step>1&&String(BOOK.id)===String(D2.at)) d2Step(BOOK.step); return; }
    if(m.op==='person'&&m.pid){ go('people/'+encodeURIComponent(m.pid)); return; }
    if(m.op==='addpeople'&&m.id){ addOpen('folder',null,m.id,{src:m.src,files:m.files,step:m.step,at:m.at}); return; }   // an empty draft's «من الجهاز» / «من السجل» (V2's page ②) · a field tapped in a draft
    if(m.op==='key'){ if(m.key==='Escape') back(); else if(m.key==='ArrowLeft') v3Next(); else v3Prev(); } });
  /* downloads under the ZIP's own names: fetch → blob → a.download (= door2.js saveAs: a signed link is cross-origin
     and would otherwise be saved under the storage name) */
  async function saveAs(key,fname){
    try{ const {data,error}=await sb.storage.from('dossiers').createSignedUrl(key,120); if(error||!data) throw error||new Error('sign');
      let href=data.signedUrl, blobUrl=null;
      try{ const r=await fetch(href); if(!r.ok) throw new Error('http '+r.status); blobUrl=URL.createObjectURL(await r.blob()); href=blobUrl; }
      catch(_){ const r2=await sb.storage.from('dossiers').createSignedUrl(key,120,{download:fname}); if(r2.data) href=r2.data.signedUrl; }
      const a=document.createElement('a'); a.href=href; a.download=fname; document.body.appendChild(a); a.click(); a.remove();
      if(blobUrl) setTimeout(()=>URL.revokeObjectURL(blobUrl),4000);
    }catch(e){ console.warn('v3 download',e); note('تعذّر التنزيل — حاول مرة أخرى'); }
  }
  /* the full-size picture viewer (#v3lb): the card's face opens big on a tap, a tap closes it (owner 2026-12-25) = the live UI's own
     (app.js loadFace → openLightbox): it opens only once a picture has really loaded, so never an empty screen */
  function faceReady(u){ const f=$('#v3face'); if(!f) return; f.classList.add('can'); f.removeAttribute('aria-hidden'); f.setAttribute('role','button'); f.tabIndex=0; f.setAttribute('aria-label','عرض الصورة'); f.dataset.url=u; }
  function lbOpen(u){ const lb=$('#v3lb'), g=new Image(); g.alt=''; g.onerror=lbClose; g.src=u; lb.innerHTML=''; lb.appendChild(g); lb.hidden=false; }
  function lbClose(){ const lb=$('#v3lb'); if(lb){ lb.hidden=true; lb.innerHTML=''; } }
  const lbOn=()=>{ const lb=$('#v3lb'); return !!(lb&&!lb.hidden); };

  /* ── where we are = the address (#people · #people/<id> · #legal · #legal/<id>), so the phone's own back button works ── */
  let depth=0, lastView='';
  /* a link made for one place (WhatsApp: «افتحه من هنا») = /v3/?open=legal/<id> — Cloudflare's sign-in keeps the part after «?» and drops the
     part after «#». Remembered once, at the first load, and opened after the user's own sign-in (owner 2026-12-26) */
  let want=(()=>{ let q=''; try{ q=new URLSearchParams(location.search).get('open')||''; }catch(_){}
    return [q,location.hash.replace(/^#/,'')].find(x=>/^(legal|people)(\/[\w-]{1,40})?$/.test(x)||/^review\/\d{1,12}$/.test(x))||''; })();   // review/<id> = that case's review itself (owner 2026-12-27)
  function go(h){ depth++; location.hash=h; }
  function back(){ if(depth>0){ depth--; history.back(); return; }
    const a=location.hash.replace(/^#/,'').split('/'); location.replace('#'+(a.length>1?a[0]:'')); }
  function route(){
    if(!$('#v3').classList.contains('on')) return;
    const [v,arg]=location.hash.replace(/^#/,'').split('/'), id=arg?decodeURIComponent(arg):'';
    const view=(v==='people'||v==='legal')?v:'', was=lastView;
    if(was==='people') EMP.scrollY=window.scrollY;                    // leaving a list → remember where it was
    if(was==='legal') SHELF.scrollY=window.scrollY;
    lbClose();
    ['#v3people','#v3person','#v3legalv','#v3book'].forEach(s=>{ $(s).hidden=true; });
    $('#v3home').hidden=!!view; document.body.classList.toggle('v3-athome',!view); if(!view) window.scrollTo(0,0);   // the home opens from its top, whole (v3.css)
    if(view==='people'&&!id){
      $('#v3people').hidden=false;
      if(!was.startsWith('people')||!EMP.loaded){ enterPeople(); window.scrollTo(0,0); }
      else requestAnimationFrame(()=>window.scrollTo(0,EMP.scrollY));      // back from a card → the same place in the list
    }else if(view==='people'){
      $('#v3person').hidden=false; window.scrollTo(0,0); openPerson(id);
    }else if(view==='legal'&&!id){
      $('#v3legalv').hidden=false;
      if(!was.startsWith('legal')||!SHELF.loaded){ enterShelf(); window.scrollTo(0,0); }
      else requestAnimationFrame(()=>window.scrollTo(0,SHELF.scrollY));    // back from a book → the same place on the shelf
    }else if(view==='legal'){
      $('#v3book').hidden=false; openBook(+id||id, was.startsWith('people/'));   // back from an employee's card → the same page
    }else if(was) paintReview();
    if((view==='people'||view==='legal')&&!id) addWarm();
    document.body.classList.toggle('v3-bookopen',view==='legal'&&!!id);
    lastView=view?(id?view+'/'+id:view):'';
  }
  window.addEventListener('hashchange',route);

  /* ── gate ⇄ home ── */
  function showHome(){ const k=document.activeElement; if(k&&k.closest&&k.closest('#gate')) k.blur();   // the phone keyboard goes away with the sign-in card
    $('#gate').style.display='none'; $('#v3').classList.add('on'); startReview();
    const rv=/^review\/(\d+)$/.exec(want||'');
    if(rv){ history.replaceState(null,'',location.pathname); want=''; route(); addOpen('folders',$('#v3rev'),+rv[1]); return; }   // = «بانتظار المراجعة», on THAT case
    if(want){ history.replaceState(null,'',location.pathname+'#'+want); want=''; }   // the link's own place, once
    route(); }
  function showGate(){ clearInterval(revTimer); $('#v3').classList.remove('on'); document.body.classList.remove('v3-athome'); $('#v3rev').hidden=true;
    depth=0; lastView=''; EMP.loaded=false; EMP.folders=null; SHELF.loaded=false; BOOK.id=null; BOOK.d=null; BOOK.seq++; lbClose(); d2Drop(); addDrop();
    if(location.hash) history.replaceState(null,'',location.pathname+location.search);
    Step2.drop(); $('#gate').style.display=''; const e=$('#email'); if(e&&!$('#gate').contains(document.activeElement)) e.focus(); }   // someone already typing keeps the place
  async function signIn(){
    const email=$('#email').value.trim(), pass=$('#pass').value, err=$('#gerr'), btn=$('#signin');
    err.style.display='none';
    if(!email||!pass){ err.textContent='اكتب البريد الإلكتروني وكلمة المرور'; err.style.display='block'; return; }
    btn.disabled=true;
    try{ const {error}=await sb.auth.signInWithPassword({email,password:pass}); if(error) throw error;
      $('#pass').value='';
      let q; try{ q=await Step2.need(sb); }catch(e){ err.textContent=await Step2.fail(sb,e); err.style.display='block'; return; }   // step 2 = V2's own (assets/step2.js)
      if(q&&!await Step2.ask(sb,q)) return;
      showHome(); }
    catch(e){ err.textContent='تعذّر الدخول — تحقّق من البريد الإلكتروني وكلمة المرور'; err.style.display='block'; }
    finally{ btn.disabled=false; }
  }
  async function signOut(){
    if(!confirm('تسجيل الخروج؟')) return;
    try{ await sb.auth.signOut(); }catch(_){}
    showGate();
  }

  /* ── wiring ── */
  $('#signin').onclick=signIn;
  ['#email','#pass'].forEach(s=>$(s).addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); signIn(); } }));
  $('#v3theme').onclick=flipTheme;
  $('#v3out').onclick=signOut;
  $('#v3emp').onclick=()=>go('people');
  $('#v3legal').onclick=()=>go('legal');
  $('#v3pbody').addEventListener('click',e=>{ const b=e.target.closest('.v3-vbtn'); if(b) viewOpen(b); });
  $('#v3pbody').addEventListener('click',e=>{ const f=e.target.closest('.v3-face.can'); if(f) lbOpen(f.dataset.url); });
  $('#v3pbody').addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&e.target.matches('.v3-face.can')){ e.preventDefault(); lbOpen(e.target.dataset.url); } });
  $('#v3lb').onclick=lbClose;
  $('#v3print').onclick=printCard;
  $('#v3rev').onclick=e=>addOpen(REVP.n>0?'papers':REVP.d>0?'folders':'review',e.currentTarget);   // the stamped papers first (door2.js spReviewOpen), then the people   // = the live UI's review walk on MY waiting files, straight on the first case (door2.js add mode)
  document.querySelectorAll('[data-back]').forEach(b=>{ b.onclick=back; });
  $('#v3q').addEventListener('input',e=>{ clearTimeout(EMP.timer); const v=e.target.value; EMP.timer=setTimeout(()=>runSearch(v),250); });
  $('#v3q').addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); clearTimeout(EMP.timer); runSearch(e.target.value); e.target.blur(); } });
  document.querySelector('.v3-search').addEventListener('click',e=>{ if(!e.target.closest('button')&&e.target.id!=='v3q') $('#v3q').focus(); });
  $('#v3fbtn').addEventListener('click',()=>openPanel($('#v3fpanel').hidden));
  $('#v3fpanel').addEventListener('click',e=>{
    const c=e.target.closest('.v3-chip'), s=e.target.closest('.v3-seg button'); if(!c&&!s) return;
    if(c){ const k=c.dataset.f; if(FILT.has(k)){ FILT.delete(k); if(k in SUB) SUB[k]='all'; } else FILT.add(k); }
    else SUB[s.dataset.k]=s.dataset.v;
    paintChips(); applyFilter(); window.scrollTo(0,0); });
  $('#v3all').addEventListener('click',()=>{ EMP.showAll=true; applyFilter(); });
  $('#v3count').addEventListener('click',e=>{ if(e.target.closest('#v3clear')) clearAll(); });
  $('#v3list').addEventListener('click',e=>{ const b=e.target.closest('.v3-row'); if(b) go('people/'+encodeURIComponent(b.dataset.pid)); });
  $('#v3pbody').addEventListener('click',e=>{ const f=e.target.closest('.v3-frow'); if(f){ BOOK.from=f.getBoundingClientRect();
    const p=CARD.p; viaSet(f.dataset.fid,null,p?{pid:p.person_id,pass:p.passport_no||null}:null);   // from HIS card → his row in yellow
    go('legal/'+encodeURIComponent(f.dataset.fid)); } });
  // المعاملات
  $('#v3lq').addEventListener('input',e=>{ SHELF.q=e.target.value; paintShelf(); window.scrollTo(0,0); });
  $('#v3lfbtn').addEventListener('click',e=>{ e.stopPropagation(); openLPanel($('#v3lfpanel').hidden); });
  $('#v3lchips').addEventListener('click',e=>{ const b=e.target.closest('.v3-chip'); if(!b) return;
    LMODE.k=LMODE.k===b.dataset.m?'':b.dataset.m;                    // one at a time · tapping the lit one = back to the folder name
    if(LMODE.k==='date'){ $('#v3lq').value=''; SHELF.q=''; LMODE.y=0; LMODE.mo=0; }   // no typing here: the box rests
    paintLMode(); openLPanel(false); paintShelf(); window.scrollTo(0,0); if(LMODE.k!=='date') $('#v3lq').focus(); });
  const ld=$('#v3ldate');
  ld.addEventListener('input',e=>{ const s=e.target;                                   // typed OR picked from the list
    if(s.id==='v3ly'){ const y=parseYear(s.value); if(y&&y!==LMODE.y){ LMODE.y=y; LMODE.mo=0; paintLDate(); paintShelf(); } }   // a new year starts on «الكل»
    else if(s.id==='v3lm'){ const m=parseMonth(s.value); if(m!=null&&m!==LMODE.mo){ LMODE.mo=m; paintLDate(); paintShelf(); } } });
  ld.addEventListener('focusin',e=>{ const s=e.target; if(s.tagName!=='INPUT') return; s.placeholder=s.value; s.value=''; });   // empty → the whole list shows
  ld.addEventListener('focusout',e=>{ const s=e.target; if(s.tagName!=='INPUT') return;
    if(s.id.endsWith('m')){ const m=parseMonth(s.value,true); if(m!=null&&m!==LMODE.mo){ LMODE.mo=m; paintShelf(); } }   // leaving / Enter settles it (a lone «1» = كانون الثاني)
    setTimeout(paintLDate,0); });                              // back to what is applied
  ld.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.tagName==='INPUT'){ e.preventDefault(); e.target.blur(); } });
  document.addEventListener('click',e=>{ if(!$('#v3lfpanel').hidden&&!e.target.closest('#v3lfpanel,#v3lfbtn')) openLPanel(false); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!$('#v3lfpanel').hidden) openLPanel(false); });
  $('#v3lall').addEventListener('click',()=>{ SHELF.showAll=true; paintShelf(); });
  $('#v3lcount').addEventListener('click',e=>{ if(e.target.closest('#v3lclear')) clearShelf(); });
  $('#v3lq').addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); e.target.blur(); } });
  document.querySelector('#v3legalv .v3-search').addEventListener('click',e=>{ if(e.target.id!=='v3lq') $('#v3lq').focus(); });
  $('#v3shelf').addEventListener('click',e=>{ const b=e.target.closest('.v3-shrow'); if(b){ BOOK.from=b.getBoundingClientRect();
    const q=LMODE.k==='emp'&&SHELF.q.trim()?SHELF.q.trim().toLowerCase():null;
    viaSet(b.dataset.fid,q,q?{q}:null);      // through «الموظف» → a short pulse on ② + the steady yellow on ② ③ ④ (same as from his card)
    go('legal/'+encodeURIComponent(b.dataset.fid)); } });
  // the folder (V2's wizard): the steps, ‹ السابق / التالي ›, the cover opens step ② (a roster row → the card comes from V2's page)
  $('#v3steps').addEventListener('click',e=>{ const d=e.target.closest('[data-sub]'); if(d){ setStep(BOOK.step,d.dataset.sub); return; }
    const b=e.target.closest('[data-step]'); if(b&&+b.dataset.step!==BOOK.step) setStep(+b.dataset.step); });
  $('#v3wprev').onclick=v3Prev;
  $('#v3wnext').onclick=v3Next;
  $('#v3pages').addEventListener('click',e=>{
    const cont=e.target.closest('[data-cont]'); if(cont){ addOpen('folder',cont,BOOK.id,{src:'edit'}); return; }      // «مسودة» → the live wizard, to finish it (owner 2026-12-25)
    if(e.target.closest('[data-zip]')){ zipGo(e.target.closest('[data-zip]'),BOOK.d); return; }
    const ent=e.target.closest('[data-entry]'); if(ent){ epCopy(ent); return; }          // ENTRY PREP: never «open the folder»
    if(e.target.closest('[data-fpk]')){ fpToggle(); return; }
    if(e.target.closest('.v3-fpdr')){ if(e.target.closest('[data-f="go"]')) fpGo(); return; }   // inside the drawer: never «open the folder» (BEFORE the strip: the drawer sits in it — «اطبع» fix 2026-12-28)
    if(e.target.closest('.v3-cvbar')) return;                                   // the strip's lines: never «open the folder»
    if(e.target.closest('.v3-cover')) setStep(2); });
  $('#v3pages').addEventListener('input',e=>{ const el=e.target; if(!el.matches('.v3-fpdr input.d2-pn')||!FP.c) return;   // = door2.js wirePrint num()
    el.value=el.value.replace(/\D/g,'').slice(0,2); const v=parseInt(el.value,10); FP.c[el.dataset.f]=isNaN(v)?0:Math.min(50,v); if(v>50) el.value='50'; fpSync(); });
  $('#v3pages').addEventListener('change',e=>{ if(e.target.matches('.v3-fpdr [data-f="pass"]')&&FP.c){ FP.c.pass=e.target.checked; fpSync(); } });
  $('#v3pages').addEventListener('focusin',e=>{ if(e.target.matches('.v3-fpdr input.d2-pn')) e.target.select(); });
  $('#v3pages').addEventListener('focusout',e=>{ if(e.target.matches('.v3-fpdr input.d2-pn')&&FP.c) e.target.value=FP.c[e.target.dataset.f]; });
  document.addEventListener('click',e=>{ if(FP.open&&!e.target.closest('.v3-cvpu')) fpToggle(false); });
  $('#v3pages').addEventListener('keydown',e=>{ if(e.key!=='Enter'&&e.key!==' ') return; const t=e.target;
    if(t.classList&&t.classList.contains('v3-cover')){ e.preventDefault(); setStep(2); return; }
    if(e.key==='Enter'&&t.matches&&t.matches('.v3-fpdr input.d2-pn')){ e.preventDefault(); t.blur(); } });
  document.addEventListener('keydown',e=>{   // ← → move between the steps (Arabic: ← = the next one)
    if($('#v3book').hidden||lbOn()||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')) return;
    if(e.target&&/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    e.preventDefault(); if(e.key==='ArrowLeft') v3Next(); else v3Prev(); });
  document.addEventListener('keydown',e=>{   // Escape = one step back (a picture closes first; a search box with text clears itself first)
    if(e.key!=='Escape'||!$('#v3').classList.contains('on')) return;
    if(ADD.el&&!ADD.el.hidden) return;                                  // the add is open: its own Escape (V2's) closes it
    if(lbOn()){ e.preventDefault(); lbClose(); return; }
    if(FP.open){ e.preventDefault(); fpToggle(false); return; }              // the print drawer closes first
    if(location.hash.length<2) return;
    if(e.target&&(e.target.id==='v3q'||e.target.id==='v3lq')&&e.target.value) return;
    e.preventDefault(); back(); });
  sb.auth.onAuthStateChange(ev=>{ if(ev==='SIGNED_OUT') showGate(); });

  /* ── boot: a session in this tab → home; otherwise the sign-in card ── */
  (async()=>{
    try{ const {data:{session}}=await sb.auth.getSession(); if(session&&session.user){
      let q=null; try{ q=await Step2.need(sb); }catch(_){}                          // cannot find out → enter as before; the database still guards
      if(q){ showGate(); if(!await Step2.ask(sb,q)) return; }
      showHome(); return; } }catch(_){}
    showGate();
  })();
})();
