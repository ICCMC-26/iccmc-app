/* ══ PRINT ON A PHONE (owner 2026-12-25) — one small card: «preparing…» → «ready» + one Print button ══
   ONE file for both doors: the Admin UI (index.html) and V3 load it; neither copies it. A computer never uses it.
   Why: the job used to be prepared BEHIND a new tab. A phone stops drawing in a page that is behind (pdf.js draws with
   requestAnimationFrame), so a passport / visa never finished; iPhone browsers print the outer page, not a frame, and measure
   vw / vh wrongly on paper. So: nothing is opened, the page stays in front, the sheets are put in THIS page (shown on paper only,
   sized in % of the real sheet), and the phone's own print window opens from a tap.
     PhonePrint.start(onClose)  → job      the card, «preparing…» (✕ → job.dead, onClose())
     job.show(html, miss?)      → Promise  the SAME print page a computer gets (door2.js adPrint · the print service) → «ready»; miss = what is not in it
     job.close()                           the card and the sheets go                                                          */
(function(root){
  'use strict';
  const T={ar:{wait:'جارٍ تجهيز الطباعة…', keep:'ابقَ في هذه الصفحة', ready:'جاهزة للطباعة', n:n=>n===1?'صفحة واحدة':n===2?'صفحتان':n<=10?n+' صفحات':n+' صفحة', go:'اطبع', x:'إغلاق'},
           en:{wait:'Preparing the print…', keep:'Stay on this page', ready:'Ready to print', n:n=>n+(n===1?' page':' pages'), go:'Print', x:'Close'}};
  const L=()=>T[document.documentElement.lang==='en'?'en':'ar'];
  const CSS=`
#ppcard{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.55)}
#ppcard .pp-b{position:relative;width:100%;max-width:320px;padding:30px 22px 22px;text-align:center;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:16px;box-shadow:var(--shadow);font-family:var(--sans)}
#ppcard .pp-x{position:absolute;top:6px;inset-inline-end:6px;width:44px;height:44px;border:0;background:none;color:var(--muted);font-size:17px;cursor:pointer}
#ppcard .pp-t{display:block;margin-top:14px;font-size:17px;font-weight:600}
#ppcard .pp-s{margin-top:4px;font-size:13.5px;color:var(--muted)}
#ppcard .pp-m{margin-top:12px;font-size:13.5px;line-height:1.6;color:var(--warn)}
#ppcard .pp-go{width:100%;min-height:48px;margin-top:18px;font-size:16px}
#ppcard .is-ready .pp-t{margin-top:4px}
#ppsheets{position:fixed;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none}
@media print{
  html.pp-on,html.pp-on body{display:block!important;position:static!important;width:auto!important;height:100%!important;min-height:0!important;max-height:none!important;margin:0!important;padding:0!important;overflow:visible!important;background:#fff!important}
  html.pp-on body>*:not(#ppsheets){display:none!important}
  html.pp-on #ppsheets{display:block!important;position:static;width:100%;height:100%;overflow:visible;opacity:1}
  #ppsheets .pg{position:relative;width:100%;height:calc(100% - 1px);overflow:hidden;break-after:page;container-type:size}
  #ppsheets .pg:last-child{break-after:auto}
  #ppsheets img{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;object-fit:contain}
  #ppsheets .pg.l img{left:50%;top:50%;width:100cqh;height:100cqw;transform:translate(-50%,-50%) rotate(-90deg)}
  #ppsheets .pg.p img{left:10mm;top:10mm;width:calc(100% - 20mm);height:calc(100% - 20mm)}
}`;
  // the print page → its sheets [{src, l: landscape, p: a passport / visa page}]; a sheet printed 5 times is ONE picture
  function sheets(html,urls){
    const i=html.indexOf('const IM=');
    if(i>=0){                                    // the print service's page: IM = the pictures, PG = the sheets in order
      const j=html.indexOf(',PG=',i), k=html.indexOf(';',j), IM=JSON.parse(html.slice(i+9,j)), PG=JSON.parse(html.slice(j+4,k));
      const U=IM.map(([t,b])=>{ const s=atob(b), a=new Uint8Array(s.length); for(let n=0;n<s.length;n++) a[n]=s.charCodeAt(n);
        const u=URL.createObjectURL(new Blob([a],{type:t})); urls.push(u); return u; });
      return PG.map(([n,l,p])=>({src:U[n],l:!!l,p:!!p}));
    }
    return [...new DOMParser().parseFromString(html,'text/html').querySelectorAll('.pg')].map(d=>({src:d.querySelector('img').getAttribute('src'),l:d.classList.contains('l'),p:d.classList.contains('p')}));
  }
  let now=null;                                  // one job at a time
  function start(onClose){
    if(now) now.close();
    const t=L(), urls=[]; let box=null;
    if(!document.getElementById('ppcss')){ const s=document.createElement('style'); s.id='ppcss'; s.textContent=CSS; document.head.appendChild(s); }
    const card=document.createElement('div'); card.id='ppcard'; card.setAttribute('role','dialog'); card.setAttribute('aria-modal','true'); card.setAttribute('aria-label',t.wait);
    card.innerHTML=`<div class="pp-b"><button class="pp-x" type="button" aria-label="${t.x}">✕</button><div class="ist-spin" aria-hidden="true"></div><b class="pp-t" aria-live="polite">${t.wait}</b><div class="pp-s">${t.keep}</div></div>`;
    document.body.appendChild(card);
    const job={dead:false,
      close(){ if(job.dead) return; job.dead=true; if(now===job) now=null; card.remove(); if(box) box.remove(); document.documentElement.classList.remove('pp-on');
        urls.forEach(u=>URL.revokeObjectURL(u)); window.removeEventListener('hashchange',job.close); document.removeEventListener('keydown',esc); if(onClose) onClose(); },
      async show(html,miss){
        if(job.dead) return; const list=sheets(html,urls); if(!list.length) throw new Error('empty');
        box=document.createElement('div'); box.id='ppsheets'; box.setAttribute('aria-hidden','true');
        const wait=list.map(x=>{ const d=document.createElement('div'), g=new Image(); d.className='pg'+(x.l?' l':'')+(x.p?' p':''); g.alt=''; d.appendChild(g); box.appendChild(d);
          return new Promise((ok,no)=>{ g.onload=ok; g.onerror=()=>no(new Error('picture')); g.src=x.src; }); });
        document.body.appendChild(box);
        await Promise.all(wait);                 // a sheet that did not load = say so, never a blank page
        if(job.dead) return;
        document.documentElement.classList.add('pp-on'); card.setAttribute('aria-label',t.ready);
        const b=card.querySelector('.pp-b'); b.classList.add('is-ready'); b.querySelector('.ist-spin').remove();
        b.querySelector('.pp-t').textContent=t.ready; b.querySelector('.pp-s').textContent=t.n(list.length);
        if(miss){ const m=document.createElement('div'); m.className='pp-m'; m.textContent=miss; b.appendChild(m); }
        const go=document.createElement('button'); go.type='button'; go.className='btn primary pp-go'; go.textContent=t.go; go.onclick=()=>window.print(); b.appendChild(go); go.focus({preventScroll:true});
      }};
    const esc=e=>{ if(e.key==='Escape'){ e.stopPropagation(); job.close(); } };
    card.querySelector('.pp-x').onclick=job.close;
    window.addEventListener('hashchange',job.close); document.addEventListener('keydown',esc);   // the phone's back button leaves the page → the job goes too
    now=job; return job;
  }
  root.PhonePrint={start};
})(window);
