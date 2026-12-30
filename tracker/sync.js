/* معاملاتي: the phone key + the one server door. Loaded before tracker.js / admin.js.
   The link you send = #k=<one-time code>. First open: the server spends the code and gives THIS phone its own key.
   The key is kept on the phone and written into the address as #d=<key> (never sent to any server), so iPhone's
   «Add to Home Screen» carries it into the app. A forwarded link is already spent → refused.
   No code and no key → the pages run as the local PROTOTYPE (invented data). Demo frames (?embed=1) use #d= and store nothing. */
window.TRKS=(()=>{ 'use strict';
  const API='https://jsmfrwjydmhcqheulpjo.supabase.co/functions/v1/tracker', KK='tracker_key', embed=/[?&]embed=1/.test(location.search);
  const mk=location.hash.match(/(?:^#|&)k=([0-9a-f]{48})/), md=location.hash.match(/(?:^#|&)d=([0-9a-f]{48})/);
  const stored=()=>{ try{ return localStorage.getItem(KK); }catch(_){ return null; } };
  const keep=x=>{ if(embed) return; try{ localStorage.setItem(KK,x); }catch(_){} try{ history.replaceState(null,'',location.pathname+location.search+'#d='+x); }catch(_){} };
  async function post(b){
    let r; try{ r=await fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b),cache:'no-store'}); }
    catch(_){ const e=new Error('offline'); e.offline=true; throw e; }
    const j=await r.json().catch(()=>({}));
    if(r.status===403){ const e=new Error(j.error||'denied'); e.denied=true; e.used=j.error==='tracker:used'; throw e; }
    if(!r.ok){ const e=new Error('server'); e.offline=true; throw e; }
    return j; }
  let k=null, ready=Promise.resolve();
  if(md){ k=md[1]; keep(k); }
  else if(mk){ ready=(async()=>{ try{ const j=await post({op:'claim',code:mk[1]}); k=j.key; keep(k); }
      catch(e){ const s=stored(); if(e.used&&s){ k=s; keep(s); } else throw e; } })(); }   // he taps the same link again on his own phone: his key is already here
  else if(!embed) k=stored();
  async function call(op,body){ await ready; return post({k,op,body}); }
  const local=/^(localhost|127\.|\[::1\])/.test(location.hostname);
  const T={ live:!!(md||mk||k), local, embed, call,
    cacheKey:embed?'tracker_live_embed_'+(md?md[1].slice(0,8):'x'):'tracker_live',
    forget(){ if(embed) return; try{ localStorage.removeItem(KK); localStorage.removeItem('tracker_live'); }catch(_){} },
    /* a whole-screen message (no link on the real site, a spent link, or a switched-off phone) */
    wall(title,line){ document.body.innerHTML=`<main style="min-height:100dvh;display:grid;place-content:center;text-align:center;padding:24px;font-family:var(--sans);color:var(--ink);background:var(--bg)">
      <h1 style="font-size:18px;margin:0 0 6px">${title}</h1><p style="margin:0;color:var(--muted);font-size:14.5px;line-height:1.7;max-width:32ch">${line}</p></main>`; },
    denied(e){ T.forget(); if(e&&e.used) T.wall('هذا الرابط استُخدم من قبل','الرابط يعمل مرة واحدة على هاتف واحد. اطلب رابطًا جديدًا من الإدارة.');
      else T.wall('هذا الرابط لم يعد يعمل','اطلب رابطًا جديدًا من الإدارة.'); } };
  return T;
})();
/* installable: register the offline copy (not inside demo frames) */
if('serviceWorker' in navigator && !/[?&]embed=1/.test(location.search) && window.TRKS.live) addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
