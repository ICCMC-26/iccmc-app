/* ONE step list for BOTH views (the legal employee's app and the admin view). Edit here only.
   STATIONS = the 5 big points. Station 0 ticks itself when the folder is saved; the admin view shows stations 1–4.
   t   = what the legal employee sees and ticks (the owner's own steps, 2026-12-30; 15 since 2027-01-02).
   st  = the big station this small step belongs to.
   end = the step that ticks its station (owner's rule: station done when this step is done, even if earlier ones were skipped).
   sys = done inside OUR system, so in the REAL app the system adds this tick (drawn with the automatic box):
         7 when الاستمارة + التعهد are attached in the registry · 14 when the visa is saved in the registry.
         Steps on outside portals or offices stay his (9 «الإدخال» is the government portal). In this prototype every sys step stays tickable, to test (owner, 2026-12-30).
   auto= not tickable by him at all (none for now; the real app sets it on the sys steps). */
window.TRK={
  KEY:'tracker_proto_v2',
  STATIONS:['وصلت إلى التطبيق','تأييد مدير المحطة','وزارة الكهرباء','الموافقة الأمنية','صدور الفيزا'],
  NAMES:['التطبيق','تأييد مدير المحطة','وزارة الكهرباء','الموافقة الأمنية','صدور الفيزا'],   // full station names on BOTH phones (owner, 2027-01-02)
  STEPS:[
    {k:'print', t:'طباعة المعاملة',                               st:1},
    {k:'copy',  t:'وضع نسخة في المجلد الورقي',                    st:1},
    {k:'taiid', t:'أخذ تأييد مدير المحطة',                         st:1, end:1},
    {k:'send',  t:'إرسال المعاملة إلى وزارة الكهرباء',             st:2},
    {k:'recv',  t:'استلام المعاملة (كتاب منح سمة الدخول)',          st:2, end:1},
    {k:'scanp', t:'مسح الاستمارة والتعهد والمنح المختومين',        st:3},           // owner 2027-01-02: scan first …
    {k:'scan',  t:'إرفاق الاستمارة والتعهد والمنح المختومين في التطبيق', st:3, sys:1}, // … then attach (real app: added by the registry; prototype: tickable) …
    {k:'file',  t:'وضع الاستمارة والتعهد والمنح المختومين في مجلدها الورقي', st:3},    // … then the paper archive
    {k:'fees',  t:'تجهيز الرسوم (الدفع الإلكتروني/الضمانات)',       st:3},
    {k:'entry', t:'الإدخال + الدفع الإلكتروني',                     st:3},
    {k:'moe',   t:'موافقة وزارة الكهرباء (مدقق الشركات)',           st:3},
    {k:'iqama', t:'قُدّمت إلى الإقامة (انتظار الموافقة الأمنية)',     st:3},
    {k:'ins',   t:'دفع التأمينات',                                  st:3, end:1},
    {k:'visa',  t:'وصول الفيزا',                                    st:4, end:1},   // the admin view lets the folder go here
    {k:'visain',t:'إدخال الفيزا للنظام',                            st:4, sys:1}], // real app: added by the registry; his folder goes to «المكتملة» here
  /* which of the 5 stations are ticked, given "is this step done?" — the ONE rule both phones use */
  stationsDone(isDone){ return this.STATIONS.map((_,i)=>i===0||this.STEPS.some(s=>s.st===i&&s.end&&isDone(s.k))); }
};
