/* ══ STEP 2 SIGN-IN (owner 2026-12-23) — the 6-digit code after the password ══
   ONE file for both doors: the Admin UI (index.html) and V3 load it; neither copies it.
   Who is asked = public.users.code_required (Supabase → Table Editor → users). The DATABASE is the guard (my_role()
   wants the code too) — this only draws the step. First time: a QR to link an authenticator app; later: only the code.
     Step2.need(sb)          → null (nothing to ask) | {factorId, qr?, secret?}      throws = could not find out
     Step2.ask(sb, need)     → true (code accepted) | false (went back → signed out)
     Step2.fail(sb, error)   → the sentence to show when need() threw at sign-in (and the half session is closed)    */
(function(root){
  'use strict';
  const T={
    ar:{code:'رمز التحقق', sub:'افتح تطبيق المصادقة واكتب الرمز المكوّن من 6 أرقام', link:'اربط هاتفك — مرة واحدة فقط',
        linkSub:'امسح الرمز بتطبيق مصادقة مثل Google Authenticator، ثم اكتب الأرقام الستة التي تظهر فيه', key:'أو اكتب هذا المفتاح في التطبيق',
        go:'تأكيد ›', wait:'… جارٍ التحقق', back:'رجوع', bad:'الرمز غير صحيح — اكتب الرمز الظاهر الآن في التطبيق', six:'اكتب 6 أرقام',
        many:'محاولات كثيرة — انتظر دقيقة ثم حاول مجددًا', net:'تعذّر الاتصال — حاول مجددًا', cant:'تعذّر فتح خطوة التحقق — تواصل مع المسؤول'},
    en:{code:'Verification code', sub:'Open your authenticator app and type the 6-digit code', link:'Link your phone — only once',
        linkSub:'Scan this with an authenticator app such as Google Authenticator, then type the 6 digits it shows', key:'Or type this key into the app',
        go:'Confirm ›', wait:'… Checking', back:'Back', bad:'Wrong code — type the one showing in the app now', six:'Type 6 digits',
        many:'Too many tries — wait a minute, then try again', net:'Could not connect — try again', cant:'The verification step could not open — contact your administrator'}};
  const L=()=>T[document.documentElement.lang==='en'?'en':'ar'];
  const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const digits=s=>String(s).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-0x660).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-0x6F0).replace(/\D/g,'').slice(0,6);

  async function need(sb){
    const lv=await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if(lv.error) throw lv.error;
    if(!lv.data.currentLevel||lv.data.currentLevel==='aal2') return null;            // no session, or the code was already given
    const me=await sb.from('users').select('code_required').limit(1).maybeSingle();   // the row rule returns only this person's own row
    if(me.error){ if(me.error.code==='42703') return null; throw me.error; }          // the column is not there yet → as before
    if(!me.data||!me.data.code_required) return null;
    const f=await sb.auth.mfa.listFactors(); if(f.error) throw f.error;
    const mine=(f.data.all||[]).filter(x=>x.factor_type==='totp'), linked=mine.find(x=>x.status==='verified');
    if(linked) return {factorId:linked.id};
    for(const x of mine) await sb.auth.mfa.unenroll({factorId:x.id});                 // a QR shown before and never finished
    const n=await sb.auth.mfa.enroll({factorType:'totp',issuer:'ALAMIN',friendlyName:'ALAMIN '+Date.now().toString(36)}); if(n.error) throw n.error;
    return {factorId:n.data.id, qr:n.data.totp.qr_code, secret:n.data.totp.secret};
  }

  function ask(sb,q){
    const t=L(), card=document.querySelector('#gate .gate-card'); drop();
    const box=document.createElement('form'); box.className='gate-2'; box.noValidate=true; box.autocomplete='off';
    box.innerHTML=(q.qr?`<b class="g2-t">${E(t.link)}</b><p class="g2-s">${E(t.linkSub)}</p><img class="g2-qr" alt="QR" src="${E(q.qr)}">
        <p class="g2-k">${E(t.key)}<code dir="ltr">${E(String(q.secret||'').replace(/(.{4})(?=.)/g,'$1 '))}</code></p>`
      :`<b class="g2-t">${E(t.code)}</b><p class="g2-s">${E(t.sub)}</p>`)
      +`<input class="g2-code" name="code" dir="ltr" inputmode="numeric" autocomplete="one-time-code" maxlength="12" placeholder="••••••" aria-label="${E(t.code)}">
        <button class="btn primary" type="submit">${E(t.go)}</button><div class="err-box" role="alert"></div>
        <button class="g2-back" type="button">${E(t.back)}</button>`;
    card.classList.add('step2'); card.appendChild(box);
    const inp=box.querySelector('.g2-code'), go=box.querySelector('.btn'), err=box.querySelector('.err-box');
    const say=m=>{ err.textContent=m||''; err.style.display=m?'block':'none'; inp.classList.toggle('bad',!!m); };
    setTimeout(()=>inp.focus(),60);
    return new Promise(done=>{
      let busy=false;
      const end=ok=>{ drop(); done(ok); };
      inp.addEventListener('input',()=>{ inp.value=digits(inp.value); say(''); if(inp.value.length===6) box.requestSubmit(); });
      box.addEventListener('submit',async e=>{ e.preventDefault(); if(busy) return;
        const code=digits(inp.value); if(code.length!==6){ say(t.six); inp.focus(); return; }
        busy=true; go.disabled=true; inp.readOnly=true; go.textContent=t.wait; say('');
        let r; try{ r=await sb.auth.mfa.challengeAndVerify({factorId:q.factorId,code}); }catch(x){ r={error:x}; }
        busy=false; go.disabled=false; inp.readOnly=false; go.textContent=t.go;
        if(!box.isConnected) return;                                                    // «رجوع» was pressed meanwhile
        if(!r.error){ try{ sb.realtime.setAuth(r.data.access_token); }catch(_){}        // the live updates speak with the full session too
          return end(true); }
        const st=r.error.status; say(st===429?t.many:(st>=400&&st<500)?t.bad:t.net); inp.value=''; inp.focus(); });
      box.querySelector('.g2-back').addEventListener('click',async()=>{ end(false); try{ await sb.auth.signOut({scope:'local'}); }catch(_){} });
    });
  }
  function drop(){ document.querySelectorAll('.gate-2').forEach(x=>x.remove()); const c=document.querySelector('#gate .gate-card'); if(c) c.classList.remove('step2'); }
  async function fail(sb,e){ try{ await sb.auth.signOut({scope:'local'}); }catch(_){}
    const st=e&&e.status; return st>=400&&st<500?L().cant:L().net; }
  root.Step2={need,ask,fail,drop};
})(window);
