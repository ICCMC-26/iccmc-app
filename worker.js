/* NAMED FILES (owner 2026-12-22) — «عرض» opens a passport / visa scan under a name that means something ("PERSON visa.pdf") instead of its
   storage hash, so a save keeps that name. The ONLY server code of this site and it answers ONLY /file/…; every other address is the static
   site, exactly as before. It holds no key: it passes on the same short-lived signed link the app always opened, and keeps nothing.
   Only PDFs and pictures, with a fixed type: nothing else may ever run under the app's own address. */
const STORE='https://jsmfrwjydmhcqheulpjo.supabase.co', ROOT='/storage/v1/object/sign/documents/';
const TYPES={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};
const say=(s,t)=>new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="font:18px system-ui;text-align:center;padding:48px 16px" dir="rtl">'+t,
  {status:s,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
export default { async fetch(req,env){
  const u=new URL(req.url); if(!u.pathname.startsWith('/file/')) return env.ASSETS.fetch(req);
  if(req.method!=='GET'&&req.method!=='HEAD') return new Response(null,{status:405});
  if(u.pathname==='/file/ok') return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});      // the app asks once: is this door here?
  let src,name; try{ src=new URL(u.searchParams.get('f')||'',STORE); name=decodeURIComponent(u.pathname.slice(6)); }catch(_){ return say(400,'رابط غير صالح'); }
  const type=TYPES[(src.pathname.split('.').pop()||'').toLowerCase()];
  if(src.origin!==STORE||!src.pathname.startsWith(ROOT)||/%2e|%2f|%5c/i.test(src.pathname)||!type) return say(400,'رابط غير صالح');
  const r=await fetch(src.href,{method:req.method}); if(!r.ok) return say(410,'انتهت صلاحية الرابط — افتح الملف من جديد من بطاقة الموظف');
  const h=new Headers({'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex',
    'Content-Disposition':`inline; filename="${name.replace(/[^\x20-\x7e]|["\\]/g,'_')}"; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase())}`});
  const n=r.headers.get('Content-Length'); if(n) h.set('Content-Length',n);
  return new Response(r.body,{status:200,headers:h});
} };
