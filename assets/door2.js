/* ══════════════════════════════════════════════════════════════════════════════════════════
   DOOR 2 — «المجلدات القانونية» · own script (app.js is NOT touched — isolation principle).

   The legal section is a HALLWAY with two doors:
     Door 1 = today's legal section (استمارة · تعهد · منح) — auto-selected, byte-for-byte the same.
     Door 2 = the legal folders: one roster → استمارة + تعهد (Word) + «الأسماء» pictures, visa-ready.

   Hooks WITHOUT a line in app.js: setLaw() already toggles #blaw.on, applyLang() already writes
   <html lang>; both are observed here. Everything else Door 2 needs from the app is used as a
   LIBRARY (pure helpers: t · esc · tv · toast · sha256 · istFmtDate · istDef1 · istResCountry ·
   istHasVisa · istRepPhoto · openPicker · ikBuildReview · istWake · istAwaitRender) or as a SERVICE:
     · the INTAKE LINE (ledger → bucket → worker → ikCommitSerial) reads every device file exactly as
       the drop box does — same hash dedup, same quota, same gate, same registry commit;
     · the RENDER LINE (istimara_renders → the worker fills the real Word template).
   Door 2's data lives in its OWN tables (legal_dossiers · legal_dossier_members) through its OWN
   RPCs (dossier_open/save/release/archive) and its OWN bucket (dossiers = a second copy of each file).
   ══════════════════════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  const T={
    ar:{door1:'المعاملات', door1s:'استمارة · تعهد · منح', door2:'المجلدات القانونية', door2s:'مجلدات جاهزة للتأشيرة',
        q:'ابحث باسم المجلد…', add:'＋ مجلد جديد', empty_h:'لا مجلدات بعد',
        empty:'كل مجلد = استمارة + تعهد بصيغة Word، ومجلد «الأسماء» بصورة الجواز والصورة الشخصية لكل موظف.',
        none:'لا مجلد بهذا الاسم', none_st:'لا مجلد برقم التأييد هذا', none_pr:'لا مجلد برقم العلاقات العامة هذا', none_emp:'لا مجلد فيه هذا الموظف',
        f_btn:'تصفية', f_st:'رقم التأييد', f_pr:'رقم العلاقات العامة', f_emp:'الموظف', f_date:'السنة / الشهر', f_year:'السنة', f_month:'الشهر', f_all:'الكل',
        q_st:'اكتب رقم التأييد…', q_pr:'اكتب رقم العلاقات العامة…', q_emp:'اكتب اسم الموظف أو رقم جوازه…', q_date:'اختر السنة والشهر بالأسفل', none_date:'لا مجلد في هذه الفترة', hall:'أبواب القسم القانوني', arch:'أرشفة', arch_q:n=>`أرشفة المجلد «${n}»؟ يختفي من القائمة ولا يُحذف.`,
        show_arch:'المؤرشفة', st_draft:'مسودة', st_saved:'محفوظ', st_arch:'مؤرشف', members:n=>`${n} موظف`, open:'فتح',
        locked:(by)=>`قيد التحرير بواسطة ${by||'مستخدم آخر'}`,
        s1:'اسم المجلد', s2:'الموظفون', s3:'الاستمارة', s4:'التعهد', s5:'تأييد المحطة', s6:'العلاقات العامة', s7:'حفظ', pr_word_fn:'كتاب العلاقات العامة', pr_auto_no:'يُولَّد تلقائيًا = رقم تأييد المحطة + 1 — لا يُعدَّل', pr_date_tip:'تاريخ مشترك مع كتاب تأييد المحطة — تعديله هنا يغيّره في الكتابين', p_pr:'علاقات', p_pr_tip:'كتاب العلاقات العامة — صفر = لا يدخل في الطباعة', st_no_need:'اكتب «العدد» في كتاب تأييد المحطة أولًا', st_need_ph:'مطلوب', st_auto:'يُملأ تلقائيًا من قائمة الموظفين — لا يُعدَّل', st_date_tip:'تاريخ اليوم — تعديله هنا يغيّره في كتاب العلاقات العامة أيضاً',date_fmt:'اكتب التاريخ هكذا: يوم/شهر/سنة — مثال 8/12/2026',date_fmt_ph:'يوم/شهر/سنة', st_locked:'ثابت — لا يُعدَّل', st_word_fn:'كتاب تأييد المحطة', st_edit:'نص افتراضي — يمكنك تعديله',p_sta:'تأييد', p_sta_tip:'كتاب تأييد المحطة — صفر = لا يدخل في الطباعة',
        name_ph:'مثال: دفعة شنغهاي — تشرين الثاني', name_need:'اكتب اسم المجلد أولًا',
        src_q:'من أين نضيف الموظفين؟', src_reg:'من السجل', src_reg_s:'ابحث واختر موظفين مسجّلين', src_pc:'من الجهاز',
        src_pc_s:'ملفات جوازات PDF أو صور — أو مجلد كامل', pc_folder:'اختر مجلدًا كاملًا', pc_drop:'أو اسحب الملفات أو المجلدات إلى هنا',
        roster_h:n=>`القائمة — ${n} موظف`, roster_empty:'لم يُضَف أحد بعد', need_rows:'أضِف موظفًا واحدًا على الأقل', need_paper:'بانتظار الاستمارة أو التعهد', sh_of:(n,o)=>`${n} من ${o} موظفًا`, sh_row:'لم يُقرأ من الورقة', sh_do:'أكمل', sh_pass:'رقم الجواز', sh_name:'الاسم كما في الورقة', sh_put:'إضافة', sh_full:'القائمة كاملة، لا أحد ناقص', sh_see:'عرض الورقة', sh_ask:'أكمل الناقص من الورقة، أو أكّد أن القائمة كاملة', sh_dup:'هذا الجواز موجود في القائمة', sh_needp:'اكتب رقم الجواز', sh_needn:'الجواز غير موجود في السجل، اكتب الاسم', sh_gone:'تغيّر المجلد، افتحه من جديد',
        rm:'إزالة', back:'‹ السابق', next:'التالي ›', save:'حفظ المجلد', lv_q:'لم يُحفظ المجلد بعد. إن خرجت الآن فلن يُحفظ منه شيء.', lv_q2:'لم يُحفظ المجلد بعد. يبقى في «المراجعة» حتى تكمله.', lv_q3:'لم يُحفظ المجلد بعد. يبقى في القائمة حتى تكمله.', lv_back:'العودة', lv_drop:'خروج بلا حفظ', lv_later:'لاحقًا', lv_kept:'تعذّر إزالته الآن — تجده في «المراجعة».', fr_t:'مجلد لم يكتمل', fr_of:(i,n)=>`${i} من ${n}`, fr_n:n=>`الموظفون: ${n}`, fr_wa:'من واتساب', fr_here:'من الموقع', fr_go:'أكمل المجلد', fr_drop:'إزالة المجلد', fr_drop_q:'لن يُحفظ هذا المجلد، ويُزال. متأكد؟', fr_yes:'نعم، أزله', fr_no:'لا', fr_gone:'أُزيل المجلد', fr_fail:'تعذّر — حاول مرة أخرى', fr_x:'إغلاق', saved:'حُفظ المجلد ✓', draft_saved:'حُفظت المسودة', no_change:'لا تغيير — المجلد كما هو',
        kd_building:'يُبنى المجلد…', kd_building_s:'الصور وملفات Word — دقيقة تقريبًا', kd_done:'المجلد جاهز', kd_done_s:'نزّله أو اطبعه من هنا',
        kd_dl:'تنزيل المجلد', kd_dl_done:'نُزِّل المجلد ✓', kd_edit:'تعديل الأوراق', kd_err:'تعذّر بناء المجلد', kd_retry:'أعد المحاولة',
        kd_review:'هذا الموظف يحتاج مراجعة — راجعه من رابط المراجعة في المحادثة', kd_locked:'الاسم والموظفون من المحادثة — للعرض فقط',
        word:'تصدير Word', word_wait:'يُجهَّز ملف Word…', word_fail:'تعذّر التصدير — حاول مجددًا', word_done:'نُزِّل الملف ✓', dl:'تنزيل', f_word_s:'مستند قابل للتعديل', f_jpg:'صورة', f_jpg_s:'صورة JPG لكل صفحة', jpg_wait:'تُجهَّز الصور…', jpg_done:n=>n===1?'نُزِّلت الصورة ✓':`نُزِّلت ${n} صور ✓`, jpg_save:'احفظ المجلد أولًا، ثم نزّل الكتاب كصورة',
        gate:n=>`${n} صف يحتاج مراجعة أو إزالة قبل المتابعة`, gate_both:n=>`${n} صف يحتاج مراجعة أو إزالة، ورقم «العدد» في كتاب تأييد المحطة غير مكتوب`, gate_empty:n=>`${n} صف لم يكتمل في الاستمارة، أكمل الخانات المضيئة`, src_reading:'تُقرأ الاستمارة المرسلة…', src_used:(n,o)=>`الاستمارة المرسلة: طابقت ${n} من ${o}`, src_pic:'قُرئت من صورة، راجعها', src_left:n=>`${n} في قائمتهم بلا جواز هنا`, src_other:(n,f)=>(n===1?'ملف واحد لم يُستخدم':`${n} ملفات لم تُستخدم`)+': '+f, src_fail:n=>n===1?'ملف واحد لم يُقرأ الآن':`${n} ملفات لم تُقرأ الآن`, src_again:'أعد المحاولة', src_doc:'ملف Word قديم (doc)، احفظه بصيغة docx ثم أضفه', gate_src:'الاستمارة المرسلة ما زالت تُقرأ، انتظر لحظة', gate_reading:n=>`${n} ملف ما زال قيد القراءة — انتظر اكتماله`,
        dup:'هذا الجواز موجود في المجلد', reading:'قيد القراءة', review:'تحتاج مراجعة', refused:'مرفوض', pre:'موجودة مسبقًا',
        fill_down:'نسخ إلى الصفوف تحتها', close_q:'تغييرات غير محفوظة — حفظ كمسودة؟',
        closed:'إغلاق', p_ist:'الاستمارة', p_taa:'التعهد',
        pick_add:n=>`إضافة ${n} إلى المجلد`, rv_of:(k,n)=>`⚑ ${k} / ${n}`, rv_prev:'‹ السابق', rv_next:'التالي ›', rv_done:'اكتملت مراجعة المجلد ✓',
        none_ok:n=>`${n} ملفًا لا يصلح (صورة أو PDF أو Excel أو Word)`,
        arc_type:'نوع غير مدعوم داخل الأرشيف', arc_big:'الملف أكبر من 20 ميغابايت', arc_nested:'أرشيف داخل أرشيف — فُكّه أولًا', arc_many:'الأرشيف يحوي أكثر من 150 ملفًا', arc_huge:'حجم الأرشيف بعد الفك كبير جدًا', arc_locked:'تعذّر فتح الأرشيف — محمي بكلمة مرور أو تالف', arc_fail:'تعذّر فكّ الأرشيف', arc_srv_big:'الأرشيف أكبر من 50 ميغابايت',
        b_building:(k,n)=>`يُبنى… ${k}/${n}`, b_papers:'تُكتب الأوراق…', b_done:'جاهز', b_error:'تعذّر البناء', b_queued:'في الطابور…',
        b_zip:'⤓ تنزيل المجلد (ZIP)', b_print:'طباعة', b_entry:'نسخ للادخال', b_entry_tip:'انسخ بيانات الطلب والموظفين لأداة «الادخال السريع» في بوابة السمة', b_entry_ok:'نُسخ ✓', b_entry_err:'تعذّر النسخ — حاول مرة أخرى', p_tip:'طباعة نسخ من الاستمارة والتعهد وجوازات الموظفين', p_ist:'استمارة', p_taa:'تعهد', p_pass:'الجوازات', p_go:'اطبع', p_gotip:'جهّز الملف وافتح نافذة الطباعة', p_miss:n=>`⚠ ${n} بلا جواز`, p_stale:'التعديلات غير المحفوظة لا تدخل في الطباعة — احفظ ثم اطبع', p_ready:n=>`${n} صفحة`, p_reopen:'فتح', p_manual:'لم تُفتح نافذة الطباعة تلقائيًا — اضغط «فتح الملف» ثم اطبع', p_wait:'جارٍ تجهيز الملف…', p_tapopen:'الملف جاهز — اضغط «فتح» ثم اطبع من قائمة الهاتف', p_fail:'تعذّر تجهيز الطباعة', p_signin:'سجّل الدخول من جديد', p_empty:'اختر ما تريد طباعته', b_rebuild:'إعادة البناء', b_weak:n=>`صورة شخصية ضعيفة (من صورة الجواز الصغيرة): ${n}`, b_missing:n=>`بلا صورة: ${n}`,
        b_started:'بدأ بناء المجلد — الصور وملفات Word', b_fail:'تعذّر الاتصال بخدمة البناء',
        flag_ph:'يُكتب عند المراجعة', ph_add:'صورة شخصية', ph_tip:'أرفق صورة شخصية لهذا الموظف (تُستعمل بدل المقطوعة من الجواز)', ph_set:'أُرفقت الصورة — احفظ المجلد لتدخل فيه', ph_has:'صورة مرفقة ✓',
        v_contents:'المحتوى', v_edit:'تعديل', v_nopics:'بلا صور', v_dl:'تنزيل هذا الملف', v_building:'المجلد قيد البناء — حاول بعد قليل',
        v_built:()=>'بُني', v_onedrive:'نُسخ إلى OneDrive', v_onedrive_no:'لم يُنسخ إلى OneDrive', v_open_od:'فتح في OneDrive',
        v_exp:()=>'ينتهي', v_noport:'بلا صورة شخصية', v_nopass:'بلا صورة جواز', v_weakp:'صورة شخصية ضعيفة', v_hint:'هذا ما ستجده عند فتح ملف ZIP', v_fold:'طيّ الكل', v_unfold:'فتح الكل'},
    en:{door1:'Procedures', door1s:'Istimara · Taahud · Grant', door2:'Legal folders', door2s:'Visa-ready folders',
        q:'Search by folder name…', add:'＋ New folder', empty_h:'No folders yet',
        empty:'Each folder = Istimara + Taahud as Word, and a «Names» folder with the passport page and portrait of every employee.',
        none:'No folder by that name', none_st:'No folder with that station-letter number', none_pr:'No folder with that relations-letter number', none_emp:'No folder holds that employee',
        f_btn:'Filter', f_st:'Station-letter no.', f_pr:'Relations-letter no.', f_emp:'Employee', f_date:'Year / month', f_year:'Year', f_month:'Month', f_all:'All',
        q_st:'Type the station-letter number…', q_pr:'Type the relations-letter number…', q_emp:'Type the employee’s name or passport number…', q_date:'Pick the year and month below', none_date:'No folder in that period', hall:'Legal section doors', arch:'Archive', arch_q:n=>`Archive folder “${n}”? It leaves the list; nothing is deleted.`,
        show_arch:'Archived', st_draft:'Draft', st_saved:'Saved', st_arch:'Archived', members:n=>`${n} employees`, open:'Open',
        locked:(by)=>`Being edited by ${by||'another user'}`,
        s1:'Folder name', s2:'Employees', s3:'Istimara', s4:'Taahud', s5:'Station letter', s6:'Relations letter', s7:'Save', pr_word_fn:'كتاب العلاقات العامة', pr_auto_no:'Generated automatically = the station letter’s number + 1 — not editable', pr_date_tip:'Shared with the station letter — changing it here changes both letters', p_pr:'Relations', p_pr_tip:'Public-relations letter — zero = not in the print', st_no_need:'Type the letter number (العدد) in the station letter first', st_need_ph:'required', st_auto:'Filled automatically from the employees list — not editable', st_date_tip:'Today’s date — changing it here changes the relations letter too',date_fmt:'Type the date as day/month/year — e.g. 8/12/2026',date_fmt_ph:'day/month/year', st_locked:'Fixed — not editable', st_word_fn:'كتاب تأييد المحطة', st_edit:'Default text — you can edit it',p_sta:'Letter', p_sta_tip:'Station letter — zero = not in the print',
        name_ph:'e.g. Shanghai batch — November', name_need:'Type the folder name first',
        src_q:'Where do the employees come from?', src_reg:'From the registry', src_reg_s:'Search and pick registered employees', src_pc:'From this device',
        src_pc_s:'Passport PDFs or images — or a whole folder', pc_folder:'Pick a whole folder', pc_drop:'or drop files or folders here',
        roster_h:n=>`Roster — ${n} employees`, roster_empty:'Nobody added yet', need_rows:'Add at least one employee', need_paper:'Waiting for the istimara or the taahud', sh_of:(n,o)=>`${n} of ${o} employees`, sh_row:'Not read from the paper', sh_do:'Complete', sh_pass:'Passport number', sh_name:'Name as on the paper', sh_put:'Add', sh_full:'The list is complete, nobody is missing', sh_see:'Show the paper', sh_ask:'Complete the missing row from the paper, or confirm the list is complete', sh_dup:'This passport is already in the list', sh_needp:'Type the passport number', sh_needn:'The passport is not in the registry, type the name', sh_gone:'The folder changed, open it again',
        rm:'Remove', back:'‹ Back', next:'Next ›', save:'Save folder', lv_q:'The folder is not saved yet. If you leave now, nothing of it is kept.', lv_q2:'The folder is not saved yet. It stays in «Review» until you finish it.', lv_q3:'The folder is not saved yet. It stays in the list until you finish it.', lv_back:'Go back', lv_drop:'Leave without saving', lv_later:'Later', lv_kept:'Could not remove it now — it is in «Review».', fr_t:'Unfinished folder', fr_of:(i,n)=>`${i} of ${n}`, fr_n:n=>`Employees: ${n}`, fr_wa:'from WhatsApp', fr_here:'from the site', fr_go:'Finish the folder', fr_drop:'Remove the folder', fr_drop_q:'This folder will not be saved, and is removed. Sure?', fr_yes:'Yes, remove it', fr_no:'No', fr_gone:'Folder removed', fr_fail:'Could not — try again', fr_x:'Close', saved:'Folder saved ✓', draft_saved:'Draft saved', no_change:'No changes — the folder is as it was',
        kd_building:'Building the folder…', kd_building_s:'Pictures and Word files — about a minute', kd_done:'The folder is ready', kd_done_s:'Download or print it here',
        kd_dl:'Download folder', kd_dl_done:'Folder downloaded ✓', kd_edit:'Edit the papers', kd_err:'The folder could not be built', kd_retry:'Try again',
        kd_review:'This employee needs review — use the review link in the chat', kd_locked:'Name and employees come from the chat — view only',
        word:'Export Word', word_wait:'Preparing the Word file…', word_fail:'Export failed — try again', word_done:'Downloaded ✓', dl:'Download', f_word_s:'Editable document', f_jpg:'Picture', f_jpg_s:'One JPG per page', jpg_wait:'Preparing the pictures…', jpg_done:n=>n===1?'Picture downloaded ✓':`${n} pictures downloaded ✓`, jpg_save:'Save the folder first, then download the letter as a picture',
        gate:n=>`${n} row(s) need review or removal before continuing`, gate_both:n=>`${n} row(s) need review or removal, and the station letter’s number (العدد) is not typed`, gate_empty:n=>`${n} row(s) of the istimara are not complete, fill the glowing cells`, src_reading:'Reading the istimara they sent…', src_used:(n,o)=>`Their istimara: matched ${n} of ${o}`, src_pic:'read from a picture, please check it', src_left:n=>`${n} in their list without a passport here`, src_other:(n,f)=>(n===1?'1 file wasn’t used':`${n} files weren’t used`)+': '+f, src_fail:n=>n===1?'1 file couldn’t be read now':`${n} files couldn’t be read now`, src_again:'Try again', src_doc:'An old Word file (.doc): save it as .docx, then add it', gate_src:'Their istimara is still being read, one moment', gate_reading:n=>`${n} file(s) still being read — wait for them`,
        dup:'This passport is already in the folder', reading:'Reading', review:'Needs review', refused:'Refused', pre:'Already in the system',
        fill_down:'Copy to the rows below', close_q:'Unsaved changes — save as draft?',
        closed:'Close', p_ist:'Istimara', p_taa:'Taahud',
        pick_add:n=>`Add ${n} to the folder`, rv_of:(k,n)=>`⚑ ${k} / ${n}`, rv_prev:'‹ Previous', rv_next:'Next ›', rv_done:'Folder review complete ✓',
        none_ok:n=>`${n} file(s) not usable (image, PDF, Excel or Word)`,
        arc_type:'Unsupported type inside the archive', arc_big:'File is larger than 20 MB', arc_nested:'An archive inside an archive — unpack it first', arc_many:'The archive holds more than 150 files', arc_huge:'The archive is too large once unpacked', arc_locked:'Could not open the archive — password-protected or damaged', arc_fail:'Could not unpack the archive', arc_srv_big:'The archive is larger than 50 MB',
        b_building:(k,n)=>`Building… ${k}/${n}`, b_papers:'Writing the papers…', b_done:'Ready', b_error:'Build failed', b_queued:'Queued…',
        b_zip:'⤓ Download folder (ZIP)', b_print:'Print', b_entry:'Copy for entry', b_entry_tip:'Copy the request and the employees for the «quick entry» tool on the visa portal', b_entry_ok:'Copied ✓', b_entry_err:'Could not copy — try again', p_tip:"Print copies of the Istimara, the Taahud and the employees' passports", p_ist:'Istimara', p_taa:'Taahud', p_pass:'Passports', p_go:'Print', p_gotip:'Prepare the file and open the print window', p_miss:n=>`⚠ ${n} no passport`, p_stale:'Unsaved edits are not in the print — save, then print', p_ready:n=>`${n} pages`, p_reopen:'Open', p_manual:'The print window did not open by itself — press “Open the file”, then print', p_wait:'Preparing the file…', p_tapopen:'File ready — tap “Open”, then print from the phone menu', p_fail:'Could not prepare the print', p_signin:'Please sign in again', p_empty:'Choose what to print', b_rebuild:'Rebuild', b_weak:n=>`Weak portrait (cut from the small passport photo): ${n}`, b_missing:n=>`No picture: ${n}`,
        b_started:'Building the folder — pictures and Word files', b_fail:'Could not reach the build service',
        flag_ph:'typed at review', ph_add:'Portrait', ph_tip:'Attach a portrait for this employee (used instead of the one cut from the passport)', ph_set:'Portrait attached — save the folder to put it in', ph_has:'Portrait attached ✓',
        v_contents:'Contents', v_edit:'Edit', v_nopics:'No pictures', v_dl:'Download this file', v_building:'The folder is still building — try again shortly',
        v_built:()=>'Built', v_onedrive:'Copied to OneDrive', v_onedrive_no:'Not copied to OneDrive', v_open_od:'Open in OneDrive',
        v_exp:()=>'expires', v_noport:'No portrait', v_nopass:'No passport page', v_weakp:'Weak portrait', v_hint:'This is what you will find when you open the ZIP', v_fold:'Collapse all', v_unfold:'Expand all'}
  };
  const $=s=>document.querySelector(s);
  // KIOSK MODE (WhatsApp «المجلدات القانونية»): the bot serves THIS wizard to a chat user, behind its own ticket + PIN, with a seam in
  // place of the Supabase client (every call goes through the bot, locked to ONE folder). Steps ①② are view-only (the chat did them),
  // the wizard opens on ③, and after «حفظ» a done screen offers the download + print. Without window.__D2_KIOSK__ nothing below changes.
  const K=window.__D2_KIOSK__||null;
  // owner 2026-12-28: a WhatsApp link to an EMAIL folder = the review, the same way as V3's «المراجعة» (first gap · «التالي» = the gaps only · a ring on each)
  const KE=()=>!!(K&&W&&W.header&&W.header.email_message_id);
  // READ MODE (V3 = the employee door, owner 2026-12-19): this page, opened INSIDE V3's screen with ?d2read=<folder id>, paints
  // ONLY the wizard's pages ②…⑥ of that folder — drawn by the code below, so they are the wizard's own pixels — READ-ONLY: it
  // never takes the edit lock (it reads the tables directly, like viewOpen), never saves, every field is locked, and V3 keeps its
  // own bar + step tabs and moves the step by message. Outside an iframe, or without ?d2read, nothing below changes.
  const RO=(()=>{ try{ const v=new URLSearchParams(location.search).get('d2read'); return (v&&window.parent!==window)?v:null; }catch(_){ return null; } })();
  // ADD MODE (V3, owner 2026-12-19): this page, opened INSIDE V3 with ?v3add=1, is V3's «إضافة» — the live UI's OWN add,
  // untouched: V3 asks for the employee intake (#intake) or a NEW legal folder (this wizard), the app behind stays hidden,
  // and closing tells V3. The page stays alive in V3 after it closes, so uploads and a folder's build go on.
  const AD=(()=>{ try{ return new URLSearchParams(location.search).get('v3add')==='1'&&window.parent!==window; }catch(_){ return false; } })();
  const lang=()=>document.documentElement.lang==='en'?'en':'ar';
  const t2=(k,...a)=>{ const v=(T[lang()]||T.ar)[k]; return typeof v==='function'?v(...a):(v||''); };
  // the app's helpers are top-level let/const/function in a classic script: visible by NAME in this global
  // scope but NOT as window properties — so probe by name (indirect eval sees global lexical bindings)
  const has=n=>{ try{ return (0,eval)('typeof '+n)!=='undefined'; }catch(_){ return false; } };
  const E=s=>has('esc')?esc(s):String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const say=m=>{ if(has('toast')) toast(m); else console.info(m); };
  const T1=(k,...a)=>has('t')?t(k,...a):k;                 // the app's own labels (ist_c_name …) — same words as Door 1
  const fmtD=s=>has('istFmtDate')?istFmtDate(s):String(s||'');
  const TV=v=>has('tv')?tv(v):v;
  // Door 2's OWN service (Cloud Run `iccmc-dossier`): builds the pictures + Word + ZIP after Save
  const D2_SVC='https://iccmc-dossier-597451901566.europe-west1.run.app';

  /* ── the hallway ──────────────────────────────────────────────────────────────────────── */
  let door='door1';
  const ICON_SCALE='<svg class="ic"><use href="#i-scale"/></svg>';
  // one-stroke folder on the app's 24-grid (same weight as the header icons) — crisp at 24 px
  const ICON_FOLDER='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 6.5A1.5 1.5 0 0 1 5 5h4.2l2 2.2H19a1.5 1.5 0 0 1 1.5 1.5v8.8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M3.5 10.5h17"/></svg>';
  function paint(){
    const d1=$('#door-1'), d2=$('#door-2'); if(!d1||!d2) return;
    d1.innerHTML=`${ICON_SCALE}<span>${t2('door1')}</span>`; d2.innerHTML=`${ICON_FOLDER}<span>${t2('door2')}</span>`;
    d1.title=t2('door1s'); d2.title=t2('door2s');
    d1.classList.toggle('on',door==='door1'); d2.classList.toggle('on',door==='door2');
    d1.setAttribute('aria-selected',door==='door1'); d2.setAttribute('aria-selected',door==='door2');
    const nav=$('#law-doors'); if(nav) nav.setAttribute('aria-label',t2('hall'));
    barPaint();
    const a=$('#d2-add'); if(a) a.textContent=t2('add');
    const ar=$('#d2-arch-t'); if(ar) ar.textContent=t2('show_arch');
    paintList();
    if(W) wizPaint();
    if(V) viewPaint();
  }
  function select(d){ door=(d==='door2')?'door2':'door1'; document.body.classList.toggle('door2',door==='door2'); paint(); if(door==='door2') loadList(); }
  function onLaw(on){ document.body.classList.toggle('lawmode',!!on); if(on) select('door1'); else { door='door1'; document.body.classList.remove('door2'); paint(); } }

  /* ── the folder list ──────────────────────────────────────────────────────────────────── */
  const L={rows:[], q:'', arch:false, loaded:false, justDone:new Set(), mode:'', mem:null, y:0, mo:0};
  // «السنة / الشهر»: no typing — a year (newest first) + a month or «الكل» (= the whole year), by the folder's created date
  const ymOf=d=>{ const t=new Date(d.created_at); return isNaN(t)?[0,0]:[t.getFullYear(),t.getMonth()+1]; };
  const moName=m=>{ try{ return new Date(2000,m-1,15).toLocaleDateString(lang()==='ar'?'ar-IQ-u-nu-latn':'en-GB',{month:'long'}); }catch(_){ return String(m); } };
  /* THE FOLDERS' SEARCH BAR — one bar, two homes (owner 2026-12-23: the review's folder window searches JUST like this list).
     S = what is typed / picked + the rows it works on (the list's own = L) · p = the ids' prefix ('d2-' = the list, 'd2w-' = the window) */
  const barHtml=(p='d2-')=>`<label class="d2-sbox"><svg class="ic"><use href="#i-search"/></svg><input id="${p}q" autocomplete="off" spellcheck="false">
          <button class="fbtn d2-fbtn" id="${p}fbtn" type="button" aria-expanded="false" aria-controls="${p}fchips"><svg class="ic"><use href="#i-filter"/></svg><span></span></button></label>`;
  const barMore=(p='d2-')=>`<div class="d2-fchips" id="${p}fchips" role="group" hidden><button class="fchip" type="button" data-m="st"></button><button class="fchip" type="button" data-m="pr"></button><button class="fchip" type="button" data-m="emp"></button><button class="fchip" type="button" data-m="date"></button></div>
      <div class="d2-fdate" id="${p}fdate" hidden></div>`;
  function barPaint(S=L,p='d2-'){
    const q=$('#'+p+'q'); if(q){ q.placeholder=t2(S.mode?'q_'+S.mode:'q'); q.disabled=S.mode==='date'; }
    const fb=$('#'+p+'fbtn'); if(fb){ fb.querySelector('span').textContent=t2('f_btn'); fb.classList.toggle('on',!!S.mode); }
    document.querySelectorAll('#'+p+'fchips [data-m]').forEach(b=>{ b.textContent=t2('f_'+b.dataset.m); b.classList.toggle('on',b.dataset.m===S.mode); b.setAttribute('aria-pressed',b.dataset.m===S.mode?'true':'false'); }); }
  function barWire(S,p,list,all,root){                                  // list() = repaint the rows · all() = the bar + the rows · root = where a press outside closes the choices
    $('#'+p+'q').oninput=e=>{ S.q=e.target.value; list(); };
    const fOpen=o=>{ $('#'+p+'fchips').hidden=!o; $('#'+p+'fbtn').setAttribute('aria-expanded',o?'true':'false'); };
    $('#'+p+'fbtn').onclick=e=>{ e.preventDefault(); e.stopPropagation(); fOpen($('#'+p+'fchips').hidden); };
    $('#'+p+'fchips').onclick=e=>{ const b=e.target.closest('[data-m]'); if(!b) return;
      S.mode=S.mode===b.dataset.m?'':b.dataset.m;                     // one at a time · tapping the lit one = back to the folder name
      if(S.mode==='date'){ $('#'+p+'q').value=''; S.q=''; S.y=0; S.mo=0; } else paintDate(S,p);   // no typing there: the box rests
      fOpen(false); all(); if(S.mode==='emp'&&!S.mem) loadMembers(S,list); if(S.mode!=='date') $('#'+p+'q').focus(); };
    const fd=$('#'+p+'fdate');
    if(fd&&!fd.dataset.wired){ fd.dataset.wired='1';
      fd.addEventListener('input',e=>{ const s=e.target;                                // typed OR picked from the list
        if(s.id===p+'fy'){ const y=parseYear(s.value); if(y&&y!==S.y){ S.y=y; S.mo=0; list(); } }   // a new year starts on «الكل»
        else if(s.id===p+'fm'){ const m=parseMonth(s.value); if(m!=null&&m!==S.mo){ S.mo=m; list(); } } });
      fd.addEventListener('focusin',e=>{ const s=e.target; if(s.tagName!=='INPUT') return; s.placeholder=s.value; s.value=''; });   // empty → the whole list shows
      fd.addEventListener('focusout',e=>{ const s=e.target; if(s.tagName!=='INPUT') return;
        if(s.id.endsWith('m')){ const m=parseMonth(s.value,true); if(m!=null&&m!==S.mo){ S.mo=m; list(); } }   // leaving / Enter settles it (a lone «1» = كانون الثاني)
        setTimeout(()=>paintDate(S,p),0); });                       // back to what is applied
      fd.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.tagName==='INPUT'){ e.preventDefault(); e.target.blur(); } }); }
    root.addEventListener('click',e=>{ const f=$('#'+p+'fchips'); if(f&&!f.hidden&&!e.target.closest('#'+p+'fchips,#'+p+'fbtn')) fOpen(false); }); }
  // does a folder answer what is typed / picked — and what to say beside it
  const stOf=d=>String((d.st_no!=null?d.st_no:(d.header&&d.header.st_no))||'').trim();
  function barHit(S=L){ const q=S.q.trim().toLowerCase(), k=S.mode;
    return d=>k==='date' ? (([y,m])=>y===S.y&&(!S.mo||m===S.mo))(ymOf(d)) : !q ? true : k==='st' ? noHit(stOf(d),q) : k==='pr' ? noHit(prNo(stOf(d)),q) : k==='emp' ? !!empHit(d,q,S) : String(d.name||'').toLowerCase().includes(q); }
  function barWhy(S=L){ const q=S.q.trim().toLowerCase(), k=S.mode;
    return d=>{ if(!q||!k) return ''; if(k==='st') return ' · '+E(t2('f_st'))+' '+E(stOf(d)); if(k==='pr') return ' · '+E(t2('f_pr'))+' '+E(prNo(stOf(d)));
      const m=empHit(d,q,S); return m?` · <bdi>${E(m.name||m.passport_no||'')}</bdi>`:''; }; }
  const barNone=(S=L)=>S.mode==='emp'&&S.q.trim()&&!S.mem?'…':t2(S.mode?'none_'+S.mode:'none');
  function paintDate(S=L,p='d2-'){ const box=$('#'+p+'fdate'); if(!box) return; const on=S.mode==='date'; box.hidden=!on; if(!on) return;
    const rows=S.rows.filter(d=>S.arch?d.status==='archived':d.status!=='archived');
    const years=[...new Set(rows.map(d=>ymOf(d)[0]).filter(Boolean))].sort((a,b)=>b-a);
    if(!S.y){ S.y=years[0]||new Date().getFullYear(); S.mo=0; }                         // a TYPED year stays, even one with no folders
    const months=[...new Set(rows.map(ymOf).filter(([y])=>y===S.y).map(([,m])=>m))].sort((a,b)=>a-b);
    /* two compact fields (owner 2026-12-20: many years side by side is not effective) — TYPABLE, with a list to pick from that
       offers the years / months that HAVE folders. Built once; later paints only refresh the lists and the field not being typed in. */
    if(!$('#'+p+'fy')||box.dataset.lang!==lang()){ box.dataset.lang=lang();
      box.innerHTML=`<label class="d2-fdl">${t2('f_year')}<input class="d2-fsel" id="${p}fy" list="${p}fyl" inputmode="numeric" autocomplete="off"><datalist id="${p}fyl"></datalist></label>
      <label class="d2-fdl">${t2('f_month')}<input class="d2-fsel d2-fselm" id="${p}fm" list="${p}fml" autocomplete="off"><datalist id="${p}fml"></datalist></label>`; }
    $('#'+p+'fyl').innerHTML=years.map(y=>`<option value="${y}"></option>`).join('');
    $('#'+p+'fml').innerHTML=[t2('f_all'),...months.map(moName)].map(t=>`<option value="${E(t)}"></option>`).join('');
    const fy=$('#'+p+'fy'), fm=$('#'+p+'fm');
    if(document.activeElement!==fy){ fy.value=S.y||''; fy.placeholder=''; }
    if(document.activeElement!==fm){ fm.value=S.mo?moName(S.mo):t2('f_all'); fm.placeholder=''; } }
  /* what was typed → a year (4 digits) / a month (1–12, its name, «اب» = «آب», the start of ONE name, «الكل»/All or empty = whole year);
     null = not (yet) a clear answer → nothing changes */
  const normMo=s=>latinDigits(s).toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
  const parseYear=s=>{ const t=latinDigits(s).trim(); return /^\d{4}$/.test(t)?+t:null; };
  function parseMonth(s,final){ const t=normMo(s); if(!t) return null; if(t===normMo(t2('f_all'))) return 0;   // empty = no change · «الكل» = whole year
    if(/^\d{1,2}$/.test(t)){ if(t==='1'&&!final) return null; const n=+t; return n>=1&&n<=12?n:null; }   // a lone «1» waits: 10 · 11 · 12 (12 = كانون الأول)
    const names=[...Array(12)].map((_,i)=>normMo(moName(i+1))), i=names.indexOf(t); if(i>=0) return i+1;
    const hits=names.map((n,k)=>n.startsWith(t)?k:-1).filter(k=>k>=0); return hits.length===1?hits[0]+1:null; }
  /* what the list's search box searches (owner, 2026-12-20) — ONE choice at a time, picking one turns the others off:
       nothing picked → the folder's NAME only (as always) · st → the station letter's number, EXACT («5» ≠ 55)
       pr → the relations letter's OWN number (= the station number + 1, prNo — exactly what its letter prints), EXACT; a
            folder without one never shows · emp → the folders holding an employee whose name or passport number contains it */
  const latinDigits=s=>String(s==null?'':s).replace(/[\u0660-\u0669]/g,ch=>String(ch.charCodeAt(0)-0x660)).replace(/[\u06F0-\u06F9]/g,ch=>String(ch.charCodeAt(0)-0x6F0));
  const noKey=s=>latinDigits(s).replace(/\s+/g,'').toLowerCase();
  function noHit(no,q){ const a=noKey(no), b=noKey(q); if(!a||!b) return false; if(a===b) return true;
    const m=/\d+/.exec(a); return /^\d+$/.test(b)&&!!m&&parseInt(m[0],10)===parseInt(b,10); }          // «55» finds «55» and «ش/55», never «555»
  async function loadMembers(S=L,done=paintList){                                       // only while «الموظف» is picked: names + passports of every listed folder
    const ids=S.rows.map(d=>d.dossier_id); if(!ids.length||!has('sb')){ S.mem=new Map(); return; }
    const mem=new Map(); let from=0;
    try{ for(;;){ const {data,error}=await sb.from('legal_dossier_members').select('dossier_id,serial,name,passport_no').in('dossier_id',ids)
          .order('dossier_id',{ascending:true}).order('serial',{ascending:true}).range(from,from+999); if(error) throw error;
        (data||[]).forEach(m=>{ if(!mem.has(m.dossier_id)) mem.set(m.dossier_id,[]); mem.get(m.dossier_id).push(m); });
        if(!data||data.length<1000) break; from+=1000; }
      S.mem=mem; }catch(e){ console.warn('door2 members',e); S.mem=S.mem||new Map(); }
    done(); }
  /* a SHORT-LIVED MARKER (owner 2026-12-20): a folder reached through «الموظف» flashes the matching employee(s) the first time its
     employee list is shown — ~3.5 s, then it fades. FLASH = {id, q}, used once. */
  let FLASH=null, FL_ON=null;                                       // FLASH = waiting · FL_ON = showing (survives repaints until it ends)
  function flashApply(items,id){                                     // items = [[element, name, passport]]
    if(FLASH&&String(FLASH.id)===String(id)){ FL_ON={id,q:FLASH.q,until:Date.now()+3500,first:true}; FLASH=null;
      setTimeout(()=>document.querySelectorAll('.d2-flash').forEach(el=>el.classList.add('d2-flash-out')),3500);
      setTimeout(()=>{ document.querySelectorAll('.d2-flash').forEach(el=>el.classList.remove('d2-flash','d2-flash-out')); FL_ON=null; },4500); }
    if(!FL_ON||String(FL_ON.id)!==String(id)||Date.now()>FL_ON.until) return;
    const on=items.filter(([el,nm,pp])=>el&&(String(nm||'')+' '+String(pp||'')).toLowerCase().includes(FL_ON.q)).map(x=>x[0]);
    on.forEach(el=>el.classList.add('d2-flash'));
    if(FL_ON.first&&on.length){ FL_ON.first=false; requestAnimationFrame(()=>on[0].scrollIntoView({block:'nearest'})); } }
  /* THE EMPLOYEE(S) in yellow (owner 2026-12-20) — the print's highlighter on ② الموظفون, ③ الاستمارة and ④ التعهد, whichever way
     the folder was reached: from an employee's OWN card (V3) → MARK {id, pid, pass} = him · through «الموظف» (V3 shelf or this list)
     → MARK {id, q} = everyone whose name / passport holds what was typed (the same test the filter used). Lasts the folder visit. */
  let MARK=null;
  const passKey=s=>String(s||'').replace(/[\s-]/g,'').toUpperCase();
  const isMarked=r=>!!(MARK&&W&&String(MARK.id)===String(W.id)&&r&&((MARK.pid&&r.person_id===MARK.pid)||(MARK.pass&&passKey(r.passport_no)===passKey(MARK.pass))
    ||(MARK.q&&(String(r.name||'')+' '+String(r.passport_no||'')).toLowerCase().includes(MARK.q))));
  const empHit=(d,q,S=L)=>((S.mem&&S.mem.get(d.dossier_id))||[]).find(m=>(String(m.name||'')+' '+String(m.passport_no||'')).toLowerCase().includes(q));
  async function loadList(){
    if(!has('sb')) return;
    try{
      const {data,error}=await sb.from('legal_dossiers')
        .select('dossier_id,name,status,created_at,saved_at,updated_at,editing_by,editing_at,build,files,st_no:header->>st_no,sig_n:header->sig->>n,short_of:header->short->>of,legal_dossier_members(count)')
        .order('updated_at',{ascending:false}).limit(500);     // last edited/saved on top — the universal order
      if(error) throw error;
      // a build that just finished while the list was watching says «جاهز ✓» once, then the mark disappears:
      // no spinner = ready. (Only the transition is announced — a folder opened later shows nothing.)
      const was={}; L.rows.forEach(d=>{ was[d.dossier_id]=d.build&&d.build.state; });
      L.rows=(data||[]).map(d=>({...d, n:(d.legal_dossier_members&&d.legal_dossier_members[0]&&d.legal_dossier_members[0].count)||0}));
      L.rows.forEach(d=>{ const now=d.build&&d.build.state;
        if((was[d.dossier_id]==='building'||was[d.dossier_id]==='queued') && now==='done'){ L.justDone.add(d.dossier_id);
          setTimeout(()=>{ L.justDone.delete(d.dossier_id); paintList(); },4000); } });
      L.loaded=true;
    }catch(e){ console.warn('door2 list',e); say((e&&e.message)||String(e)); }
    paintList(); if(L.mode==='emp') loadMembers();
    spRevChip();                                                       // STAMPED PAPERS: «⚑ … للمراجعة (n)» when something waits
    // a folder still building → the list refreshes itself until it is done (one timer, never two)
    clearTimeout(L.tm); if(L.rows.some(d=>d.build&&(d.build.state==='building'||d.build.state==='queued'))) L.tm=setTimeout(loadList,4000);
  }
  // the build mark: a SPINNER while the service works (no words), nothing when ready, «جاهز ✓» once at the
  // moment it finishes, a red chip only when it failed (that one needs a human)
  const buildMark=(b,id)=>{ if(!b||!b.state) return '';
    if(b.state==='building'||b.state==='queued') return `<span class="ist-spin d2-spin" title="${E(b.step==='papers'?t2('b_papers'):t2('b_building',b.done||0,b.n||0))}"></span>`;
    if(b.state==='error') return `<span class="d2-chipst refused" title="${E(b.error||'')}">✕ ${t2('b_error')}</span>`;
    if(b.state==='done'&&id!=null&&L.justDone.has(id)) return `<span class="d2-chipst ok d2-fade">✓ ${t2('b_done')}</span>`;
    return ''; };
  /* ── PRINT (after Save): a Print button beside the ZIP + a drawer — استمارة copies · تعهد copies · الجوازات (+ how many).
     THREE homes, one engine:  card (the folder list)  → the drawer slides SIDEWAYS out of the button, into the card's free space
                               folder (Contents)       → the drawer DROPS DOWN under the button, the button's own width, clear of the edit switch
                               wizard strip (editing)  → the drawer is one row under the strip
     Door 2's print service (Cloud Run iccmc-dossier-print) puts them in ONE PDF in that order, so the browser's own dialog says Copies = 1 and only
     needs Print. Copies/include are remembered per PC. The papers are the folder's own files (the ZIP's bytes), read fresh each time. ── */
  const D2_PRINT='https://iccmc-dossier-print-597451901566.europe-west1.run.app';
  const ICON_PRINT='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9V3.5h10V9"/><rect x="4" y="9" width="16" height="8" rx="1.5"/><path d="M7 14h10v6.5H7z"/></svg>';
  const P={open:null,busy:false,ist:5,taa:3,sta:0,pr:0,pass:true,url:null,pages:0,last:null,cnt:{}};   // open = the ONE unit that is open ('c<id>' card · 'v' folder · 'w' wizard)
  try{ const sv=JSON.parse(localStorage.getItem('d2_print')||'null'); if(sv){ const c=v=>Number.isInteger(v)?Math.max(0,Math.min(50,v)):null;
    if(c(sv.ist)!==null) P.ist=c(sv.ist); if(c(sv.taa)!==null) P.taa=c(sv.taa); if(c(sv.sta)!==null) P.sta=c(sv.sta); if(c(sv.pr)!==null) P.pr=c(sv.pr); if(typeof sv.pass==='boolean') P.pass=sv.pass; } }catch(_){}
  const pSave=()=>{ try{ localStorage.setItem('d2_print',JSON.stringify({ist:P.ist,taa:P.taa,sta:P.sta,pr:P.pr,pass:P.pass})); }catch(_){} };
  const pChev='<svg class="d2-pch" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  const pBtn=(key,id,variant)=>'<button class="d2-nav d2-pbtn" type="button" data-pk="'+key+'" data-pid="'+id+'" aria-expanded="'+(P.open===key)+'" title="'+E(t2('p_tip'))+'">'+(variant==='side'?pChev:'')+ICON_PRINT+'<span>'+t2('b_print')+'</span>'+(variant==='drop'?pChev:'')+'</button>';
  const pDrawer=(key,id,variant)=>'<div class="d2-pdr d2-pdr-'+variant+(P.open===key?' open':'')+'" data-pk="'+key+'" data-pid="'+id+'"><div class="d2-pdin"><div class="d2-prow">'
    +'<label class="d2-pf"><span>'+t2('p_ist')+'</span><input class="d2-pn" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" enterkeyhint="done" data-f="ist" value="'+P.ist+'"></label>'
    +'<label class="d2-pf"><span>'+t2('p_taa')+'</span><input class="d2-pn" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" enterkeyhint="done" data-f="taa" value="'+P.taa+'"></label>'
    +'<label class="d2-pf" title="'+E(t2('p_sta_tip'))+'"><span>'+t2('p_sta')+'</span><input class="d2-pn" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" enterkeyhint="done" data-f="sta" value="'+P.sta+'"></label>'
    +'<label class="d2-pf" title="'+E(t2('p_pr_tip'))+'"><span>'+t2('p_pr')+'</span><input class="d2-pn" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" enterkeyhint="done" data-f="pr" value="'+P.pr+'"></label>'
    +'<label class="d2-pf d2-pfp"><input type="checkbox" data-f="pass"'+(P.pass?' checked':'')+'><span>'+t2('p_pass')+'</span><b dir="ltr" data-f="n">· …</b></label>'
    +'<button class="d2-nav primary" data-f="go" type="button" title="'+E(t2('p_gotip'))+'">'+t2('p_go')+'</button></div>'
    +'<div class="d2-pnote" data-f="note"></div></div></div>';
  // card + folder: the button and its drawer travel as one unit (the drawer is placed by CSS per variant)
  const pUnit=(variant,id)=>{ const key=variant==='side'?'c'+id:'v';
    return '<span class="d2-pu d2-pu-'+variant+(P.open===key?' is-open':'')+'">'+(variant==='side'?pDrawer(key,id,'side')+pBtn(key,id,'side'):pBtn(key,id,'drop')+pDrawer(key,id,'drop'))+'</span>'; };
  const pRoot=key=>document.querySelector('.d2-pdr[data-pk="'+key+'"]');
  function pSync(key){                       // go button + the quiet note, from the current numbers
    const r=pRoot(key); if(!r) return;
    const id=+r.dataset.pid, c=P.cnt[id]||{n:null,np:null}, f=n=>r.querySelector('[data-f="'+n+'"]');
    const any=P.ist>0||P.taa>0||P.sta>0||P.pr>0||(P.pass&&c.np!==0), go=f('go');
    go.disabled=P.busy||!any; go.title=any?t2('p_gotip'):t2('p_empty');
    const nn=f('n'); nn.textContent='· '+(c.n==null?'…':c.n); nn.classList.toggle('off',!P.pass);
    [['ist',P.ist],['taa',P.taa],['sta',P.sta],['pr',P.pr]].forEach(([n,v])=>{ const el=f(n); if(document.activeElement!==el) el.value=v; }); f('pass').checked=P.pass;
    const parts=[];
    if(key==='w'&&W&&W.dirty) parts.push('<span class="d2-pwarn">'+E(t2('p_stale'))+'</span>');
    if(P.pass&&c.n!=null&&c.np!=null&&c.n>c.np) parts.push('<span class="d2-pwarn">'+E(t2('p_miss',c.n-c.np))+'</span>');
    if(P.last===key&&P.pages&&P.url) parts.push('<span>'+E(t2('p_ready',P.pages))+'</span> <a href="'+E(P.url)+'" target="_blank" rel="noopener" title="'+E(t2('p_gotip'))+'">'+E(t2('p_reopen'))+'</a>');
    f('note').innerHTML=parts.join(' · '); r.classList.toggle('has-note',parts.length>0);
  }
  const pSyncAll=()=>document.querySelectorAll('.d2-pdr[data-pk]').forEach(r=>pSync(r.dataset.pk));
  const pWarmAt={};                          // dossier id -> when its papers were last pre-converted on the print service
  async function pWarm(id){                  // fire-and-forget: the service converts the two papers into its cache while the owner picks the numbers → the real print skips LibreOffice
    if(Date.now()-(pWarmAt[id]||0)<240000) return; pWarmAt[id]=Date.now();
    try{ const {data:{session}}=await sb.auth.getSession(); if(!session) return;
      fetch(D2_PRINT+'/warm',{method:'POST',headers:{'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({dossier_id:id})}).catch(()=>{}); }catch(_){} }
  async function pCounts(key){               // how many employees + how many have a passport page, fresh from the folder
    const r=pRoot(key); if(!r) return; const id=+r.dataset.pid; pWarm(id);
    try{ const {data,error}=await sb.from('legal_dossier_members').select('passport_jpg').eq('dossier_id',id); if(error) throw error;
      P.cnt[id]={n:(data||[]).length,np:(data||[]).filter(m=>m.passport_jpg).length}; }catch(e){ console.warn('door2 print counts',e); }
    pSync(key);
  }
  function wirePrint(key){
    const b=document.querySelector('.d2-pbtn[data-pk="'+key+'"]'), r=pRoot(key); if(!b||!r) return;
    b.onclick=e=>{ e.stopPropagation(); P.open=(P.open===key?null:key);
      document.querySelectorAll('.d2-pdr[data-pk]').forEach(x=>x.classList.toggle('open',x.dataset.pk===P.open));
      document.querySelectorAll('.d2-pbtn[data-pk]').forEach(x=>x.setAttribute('aria-expanded',x.dataset.pk===P.open));
      document.querySelectorAll('.d2-pu').forEach(u=>u.classList.toggle('is-open',!!P.open&&!!u.querySelector('.d2-pdr[data-pk="'+P.open+'"]'))); if(P.open===key) pCounts(key); };
    const f=n=>r.querySelector('[data-f="'+n+'"]');
    const num=(n,k)=>{ const el=f(n);
      el.onfocus=()=>el.select();
      el.oninput=()=>{ el.value=el.value.replace(/\D/g,'').slice(0,2); const v=parseInt(el.value,10); P[k]=isNaN(v)?0:Math.min(50,v); if(v>50) el.value='50'; pSave(); pSyncAll(); };
      el.onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); el.blur(); } };
      el.onblur=()=>{ el.value=P[k]; }; };
    num('ist','ist'); num('taa','taa'); num('sta','sta'); num('pr','pr');
    f('pass').onchange=e=>{ P.pass=e.target.checked; pSave(); pSyncAll(); };
    f('go').onclick=()=>pRun(key);
    pSync(key); if(P.open===key) pCounts(key);
  }
  const wirePrintAll=()=>document.querySelectorAll('.d2-pbtn[data-pk]').forEach(b=>wirePrint(b.dataset.pk));
  // phones: a hidden frame cannot print there and a page behind a new tab stops drawing → the sheets are printed from this page itself (phone-print.js, 2026-12-25)
  const isPhone=()=>/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/i.test(navigator.platform));
  async function pRun(key){
    const r=pRoot(key); if(P.busy||!r) return; const id=+r.dataset.pid, go=()=>{ const x=pRoot(key); return x&&x.querySelector('[data-f="go"]'); };
    P.busy=true; busyBtn(go(),true); pSyncAll();
    const ac=new AbortController(), job=isPhone()?PhonePrint.start(()=>ac.abort()):null;   // a phone prepares and prints HERE (phone-print.js), never behind a new tab
    try{
      const {data:{session}}=await sb.auth.getSession(); if(!session) throw new Error(t2('p_signin'));
      const to=setTimeout(()=>ac.abort(),150000); let res;
      try{ res=await fetch(D2_PRINT+'/print',{method:'POST',signal:ac.signal,headers:{'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},
        body:JSON.stringify({dossier_id:id,istimara:P.ist,taahud:P.taa,station:P.sta,pr:P.pr,passports:P.pass,as:'html'})}); } finally{ clearTimeout(to); }
      if(!res.ok){ let m=''; try{ m=(await res.json()).error||''; }catch(_){} throw new Error(m||('http '+res.status)); }
      if(job){ const h=await res.text(); if(P.url) URL.revokeObjectURL(P.url); P.url=null; await job.show(h); return; }
      const blob=await res.blob(), pages=+res.headers.get('X-Print-Pages')||0, url=URL.createObjectURL(blob), html=/html/i.test(blob.type);
      if(P.url) URL.revokeObjectURL(P.url); P.url=url; P.pages=pages; P.last=key; pOpen(url,html);
    }catch(e){ if(job&&job.dead) return; console.warn('door2 print',e); if(job) job.close(); say(t2('p_fail')+((e&&e.message)?' — '+e.message:'')); }
    finally{ P.busy=false; busyBtn(go(),false,t2('p_go')); pSyncAll(); }
  }
  // the browser's own print window, with the job loaded in a hidden frame, then print(). The desktop job is an HTML page on @page A4
  // (vector pages): the browser FITS it to the printer's paper — a PDF prints at actual size, and an A4 page came out cut on Letter
  function pOpen(url,html){
    const old=document.getElementById('d2-pframe'); if(old) old.remove();
    const f=document.createElement('iframe'); f.id='d2-pframe'; f.setAttribute('aria-hidden','true'); f.tabIndex=-1;
    f.style.cssText='position:fixed;bottom:0;left:0;width:2px;height:2px;border:0;opacity:0;pointer-events:none';
    let fired=false; const manual=()=>say(t2('p_manual'));
    const go=()=>{ try{ f.contentWindow.focus(); f.contentWindow.print(); }catch(e){ manual(); } };
    f.onload=()=>{ if(fired) return; fired=true;
      if(!html){ setTimeout(go,600); return; }
      const t0=Date.now(), wait=()=>{ let ok=false; try{ ok=!!f.contentWindow.__ready; }catch(_){}   // every page decoded, then print
        if(ok||Date.now()-t0>20000) go(); else setTimeout(wait,120); }; wait(); };
    setTimeout(()=>{ if(!fired) manual(); },15000);
    f.src=url; document.body.appendChild(f);
  }

  // save a stored file under EXACTLY the name it has inside the ZIP: fetch the bytes -> same-origin blob -> a.download is honoured
  // (a signed storage link is cross-origin, so the browser would otherwise name the file after the storage key: istimara.docx / folder.zip)
  async function saveAs(key,fname){
    const {data,error}=await sb.storage.from('dossiers').createSignedUrl(key,120); if(error||!data) throw error||new Error('sign');
    let href=data.signedUrl, blobUrl=null;
    try{ const r=await fetch(href); if(!r.ok) throw new Error('http '+r.status); blobUrl=URL.createObjectURL(await r.blob()); href=blobUrl; }
    catch(e){ console.warn('door2 saveAs: fell back to the plain link',e); const r2=await sb.storage.from('dossiers').createSignedUrl(key,120,{download:fname}); if(r2.data) href=r2.data.signedUrl; }
    const a=document.createElement('a'); a.href=href; a.download=fname; document.body.appendChild(a); a.click(); a.remove();
    if(blobUrl) setTimeout(()=>URL.revokeObjectURL(blobUrl),4000);
  }
  const zipName=n=>(String(n||'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim()||'folder')+'.zip';   // the OneDrive twin is named the same way
  /* a folder born from a dropped paper is named «التسلسل 1 (A) – n (B)» (DB _dossier_born). In the RTL page the latin names
     and numbers scramble, so the tail after «التسلسل» is isolated LEFT-TO-RIGHT (owner 2026-12-22). Display only: the stored
     name is untouched (ZIP / OneDrive names stay clean). NM → html · NMI → an <input> value (isolate marks, stripped on input). */
  const NM_RE=/^(التسلسل)\s+(.+?)(\s+رقم كتاب .+)?$/;           // 2026-12-22: « رقم كتاب … 43» after the serial is Arabic → outside the LTR part
  const NM=n=>{ const s=String(n||''), m=s.match(NM_RE); return m?`${m[1]} <bdi dir="ltr">${E(m[2])}</bdi>${E(m[3]||'')}`:E(s); };
  const NMI=n=>{ const s=String(n||''), m=s.match(NM_RE); return m?`${m[1]} \u2066${m[2]}\u2069${m[3]||''}`:s; };
  const waitN=n=>{ n=+n||0; return lang()==='ar'?`${n===1?'موظف واحد':n===2?'موظفان':n<=10?n+' موظفين':n<=99?n+' موظفًا':n+' موظف'}، بانتظار الاستمارة أو التعهد`:`${n} employees, waiting for the istimara or the taahud`; };
  const NMX=s=>String(s||'').replace(/[\u2066-\u2069]/g,'');
  /* The folder ZIP + its STAMPED papers as pictures (owner 2026-12-29): the built ZIP stays as it is (Word papers + pictures) and, at download
     time, gets «الأوراق المختومة/<paper>/1.jpg, 2.jpg…» — one JPG per page of each stamped scan. Added HERE, not at build time: a folder is
     stamped after it is built. Nothing stamped (or anything fails) → the plain ZIP, exactly as before. → Blob, or null = use the plain ZIP. */
  const STAMP_DIR='الأوراق المختومة', STAMP_NAME={istimara:'الاستمارة', taahud:'التعهد', manh:'المنح', station:'كتاب تأييد المحطة', pr:'كتاب العلاقات العامة'};
  async function zipStamped(id, zipKey){
    const {data,error}=await sb.from('legal_dossier_papers').select('paper_type,legal_papers(scan_path)').eq('dossier_id',id).eq('state','stamped');
    if(error) throw error;
    const ps=(data||[]).map(r=>({t:r.paper_type, k:(Array.isArray(r.legal_papers)?r.legal_papers[0]:r.legal_papers||{}).scan_path})).filter(x=>x.k);
    if(!ps.length) return null;
    await ensureLib('jszip');
    const zr=await sb.storage.from('dossiers').download(zipKey); if(zr.error) throw zr.error;
    const z=await JSZip.loadAsync(zr.data), top=(Object.keys(z.files)[0]||'').split('/')[0], root=top?top+'/':'';
    const order=['istimara','taahud','manh','station','pr']; ps.sort((a,b)=>(order.indexOf(a.t)+99)%99-(order.indexOf(b.t)+99)%99);
    for(const p of ps){
      const r=await sb.storage.from('documents').download(p.k); if(r.error) throw r.error;
      const pages=await pagesAsJpg(r.data), dir=`${root}${STAMP_DIR}/${STAMP_NAME[p.t]||p.t}/`;
      pages.forEach((b,i)=>z.file(`${dir}${i+1}.jpg`,b));
    }
    return z.generateAsync({type:'blob',compression:'STORE',mimeType:'application/zip'});   // JPGs are already compressed
  }
  async function downloadZip(id, files, name){
    if(!files||!files.zip) return;
    try{ const b=await zipStamped(id,files.zip).catch(e=>{ console.warn('door2 zip+stamped: plain ZIP',e); return null; });
      if(b) saveBlob(b,zipName(name)); else await saveAs(files.zip,zipName(name)); }
    catch(e){ say((e&&e.message)||String(e)); }
  }
  async function startBuild(id){
    try{ const {data:{session}}=await sb.auth.getSession(); if(!session) throw new Error(T1('ik_auth'));
      // the spinner must be there the instant Save is pressed — the folder row is marked «queued» by the
      // client itself (the service overwrites it with «building» a moment later), and the list row in hand
      // is marked too, so the card never shows an empty slot while the service wakes up
      try{ await sb.from('legal_dossiers').update({build:{state:'queued',at:new Date().toISOString()}}).eq('dossier_id',id); }catch(_){}
      { const r=L.rows.find(x=>x.dossier_id===id); if(r){ r.build={state:'queued'}; paintList(); } }
      clearTimeout(L.tm); L.tm=setTimeout(loadList,2500);          // and the list starts following the row from here
      fetch(D2_SVC+'/build',{method:'POST',headers:{'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({dossier_id:id})}).catch(()=>{});
      say(t2('b_started'));
    }catch(e){ say(t2('b_fail')); }
  }
  const fmtDay=s=>{ try{ return new Date(s).toLocaleDateString(lang()==='ar'?'ar-IQ-u-nu-latn':'en-GB',{day:'2-digit',month:'2-digit',year:'numeric'}); }catch(_){ return String(s||'').slice(0,10); } };
  function paintList(){
    const box=$('#d2-list'); if(!box) return;
    if(L.mode==='date') paintDate();
    const hit=barHit(), why=barWhy();
    const rows=L.rows.filter(d=>(L.arch?d.status==='archived':d.status!=='archived') && hit(d));
    if(!L.rows.length){ box.innerHTML=`<div class="d2-empty" id="d2-empty"><b>${t2('empty_h')}</b>${t2('empty')}</div>`; return; }
    if(!rows.length){ box.innerHTML=`<div class="d2-empty"><b>${L.arch?t2('st_arch'):barNone()}</b></div>`; return; }
    box.innerHTML=rows.map(d=>{
      const lock=d.editing_by && d.editing_at && (Date.now()-new Date(d.editing_at).getTime()<15*60e3);
      const busy=!!(d.build&&(d.build.state==='building'||d.build.state==='queued'));   // spinning → not clickable
      const canP=!busy&&d.status==='saved'&&d.files&&d.files.istimara&&d.files.taahud&&d.build&&d.build.state==='done';
      return `<div class="row d2-row${busy?' busy':''}${canP?' d2-hasp':''}" ${busy?'':`data-open="${d.dossier_id}"`}>
        <div class="ava d2-ava">${ICON_FOLDER}</div>
        <div class="who"><div class="nm">${NM(d.name)}${lock?` <span class="d2-lock" title="${E(t2('locked',d.editing_by))}">✎ ${E(d.editing_by||'')}</span>`:''}</div>
          <div class="sub">${fmtDay(d.created_at)} · ${!d.n&&+d.sig_n?waitN(d.sig_n):+d.short_of?`<span class="d2-short">⚑ ${t2('sh_of',d.n,+d.short_of)}</span>`:t2('members',d.n)}${why(d)}</div></div>
        <div class="d2-slot">${buildMark(d.build,d.dossier_id)}${canP?pUnit('side',d.dossier_id):''}${(d.files&&d.files.zip&&d.build&&d.build.state==='done')?`<button class="d2-zipbtn" data-zip="${d.dossier_id}" title="${E(t2('b_zip'))}">⤓ ZIP</button>`:''}</div>
      </div>`; }).join('');
    // no archive / remove control here on purpose: the app's UI never deletes or hides a record — a folder
    // leaves the list only by an admin at the database (dossier_archive stays an admin-side RPC)
    // a BUILT folder opens on its CONTENTS (read-only, no edit lock); a draft / unbuilt one opens the wizard as before
    box.querySelectorAll('[data-open]').forEach(el=>el.onclick=e=>{ if(e.target.closest('[data-zip],.d2-pu')) return;
      const id=+el.dataset.open, d=L.rows.find(x=>x.dossier_id===id);
      FLASH=(L.mode==='emp'&&L.q.trim())?{id,q:L.q.trim().toLowerCase()}:null; MARK=FLASH?{id,q:FLASH.q}:null;   // through «الموظف» → also the steady yellow on ② ③ ④
      if(isReady(d)) viewOpen(id); else wizOpen(id); });
    box.querySelectorAll('[data-zip]').forEach(b=>b.onclick=()=>{ const d=L.rows.find(x=>x.dossier_id===+b.dataset.zip); if(d) downloadZip(d.dossier_id,d.files,d.name); });
    wirePrintAll();
  }

  /* ── the folder's CONTENTS — read-only: the ZIP's tree drawn inside the app ───────────────────────
     Same names, same order, same «NN – NAME» labels as the build writes into the ZIP (build.py:
     members by serial, NN = position, label = name || passport_no || NN; a picture exists only if the
     build produced it). Reads the tables directly — never dossier_open — so LOOKING takes no edit lock.
     «تعديل» hands over to the wizard, which is untouched. */
  /* ENTRY PREP «نسخ للادخال» (owner 2026-12-27): ONLY a COMPLETE folder — stamped استمارة + stamped تعهد + a منح with its number AND
     date — gives the visa-portal tool («الادخال السريع») its copy: page 1 (منح number/date, the stamped استمارة, the منح) and every
     employee for page 2 (passport data + the folder's two pictures). READ-ONLY: it reads and signs links, it writes nothing.
     Pictures travel as signed links (EP_HOURS), not inside the copy (33 people = 8.4 MB). The page-2 address is NOT copied: the employee
     fills it once in the portal. Page 1 gets 5 files: استمارة, تعهد («رفع أخرى»), منح, and the two fixed papers (EP_FIXED). Names + country codes come from the passport's machine line (MRZ), as the portal wants them. */
  // The two papers that are the same in EVERY entry (owner 2026-12-29): saved ONCE in storage, never per folder. Swap a file = same name.
  const EP_FIXED={address:'entry-static/address.jpg', other:'entry-static/other.jpg'};   // address = the company information page · other = the ID cards (owner 2026-12-29)
  /* PAPERS AS PICTURES (owner 2026-12-29: "lighter to their system"): a PDF (or PNG) becomes one JPG per page, drawn here with the app's own pdf.js.
     Shared by the entry copy, the wizard's «صورة» download and the folder ZIP's stamped pages. → [Blob image/jpeg, …] */
  const JPG_W=1240, JPG_Q=0.85;                                     // A4 at 150 dpi: sharp to read, light to send
  const toJpg=c=>new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error('jpg')),'image/jpeg',JPG_Q));
  async function pagesAsJpg(blob){
    const head=new Uint8Array(await blob.slice(0,5).arrayBuffer()), isPdf=String.fromCharCode(...head).startsWith('%PDF');
    if(!isPdf){                                                     // already a picture: JPG as it is, anything else redrawn as JPG
      if(/jpe?g/i.test(blob.type)||(head[0]===0xFF&&head[1]===0xD8)) return [blob.type==='image/jpeg'?blob:new Blob([blob],{type:'image/jpeg'})];
      const im=await createImageBitmap(blob), c=document.createElement('canvas'); c.width=im.width; c.height=im.height;
      const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(im,0,0); return [await toJpg(c)];
    }
    if(!has('ensurePdfjs')) throw new Error('pdfjs'); await ensurePdfjs(); if(!window.pdfjsLib) throw new Error('pdfjs');
    const pdf=await pdfjsLib.getDocument({data:await blob.arrayBuffer()}).promise, out=[];
    for(let i=1;i<=pdf.numPages;i++){
      const pg=await pdf.getPage(i), v0=pg.getViewport({scale:1}), vp=pg.getViewport({scale:JPG_W/v0.width}), c=document.createElement('canvas');
      c.width=Math.round(vp.width); c.height=Math.round(vp.height); const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height);
      await pg.render({canvasContext:g,viewport:vp}).promise; out.push(await toJpg(c)); c.width=c.height=0;
    }
    return out;
  }
  const blobUrl=b=>new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(b); });
  const EP_HOURS=3, EP={};                                            // folder id → {at, text} (a ready copy, re-made after an hour)
  async function epComplete(id){
    const {data,error}=await sb.from('legal_dossier_papers').select('paper_type,legal_papers(scan_path,manh_number,manh_date)').eq('dossier_id',id).eq('state','stamped');
    if(error) throw error;
    const by={}; (data||[]).forEach(r=>{ const p=Array.isArray(r.legal_papers)?r.legal_papers[0]:r.legal_papers; if(p) by[r.paper_type]=p; });   // the embed is ONE object (paper_id unique)
    return (by.istimara&&by.taahud&&by.manh&&by.manh.manh_number&&by.manh.manh_date)?by:null;
  }
  async function epBuild(id,name){
    const by=await epComplete(id); if(!by) return null;
    const ms=await sb.from('legal_dossier_members').select('serial,person_id,passport_no,hand,passport_jpg,portrait_jpg').eq('dossier_id',id).order('serial'); if(ms.error) throw ms.error;
    const rows=ms.data||[], ids=rows.map(m=>m.person_id).filter(Boolean);
    const ps=ids.length?await sb.from('persons').select('person_id,name_latin,dob,sex,passport_no,passport_type,passport_issue_d,passport_expiry_d,mrz').in('person_id',ids):{data:[]}; if(ps.error) throw ps.error;
    const P=new Map((ps.data||[]).map(p=>[p.person_id,p])), S=EP_HOURS*3600, U={};
    const keys=[...new Set(rows.flatMap(m=>[m.portrait_jpg,m.passport_jpg]).filter(Boolean))];
    if(keys.length){ const r=await sb.storage.from('dossiers').createSignedUrls(keys,S); if(r.error) throw r.error; (r.data||[]).forEach(x=>{ if(x.signedUrl&&x.path) U[x.path]=x.signedUrl; }); }
    const doc=async k=>{ const r=await sb.storage.from('documents').createSignedUrl(k,S); if(r.error) throw r.error; return r.data.signedUrl; };
    const fixed=async k=>{ const r=await sb.storage.from('documents').createSignedUrl(k,S); return r.error?'':r.data.signedUrl; };   // a missing fixed paper = the tool asks for it, the copy still works
    const pages=async(k,base,more)=>{ const r=await sb.storage.from('documents').download(k); if(r.error) throw r.error;   // a stamped paper → JPG pages: page 1 for its row, the rest via «رفع أخرى»
      const ps=await pagesAsJpg(r.data); for(let i=1;i<ps.length;i++) more.push({data:await blobUrl(ps[i]), name:base+'-'+(i+1)+'.jpg'}); return blobUrl(ps[0]); };
    const employees=rows.map(m=>{ const p=P.get(m.person_id)||{}, h=m.hand||{}, z=String(p.mrz||'').replace(/\s/g,'').toUpperCase(), l1=z.length>=88?z.slice(0,44):'', l2=z.length>=88?z.slice(44,88):'';
      let last='', first='';
      if(l1){ const nm=l1.slice(5).split('<<'); last=(nm[0]||'').replace(/</g,' ').trim(); first=nm.slice(1).join(' ').replace(/</g,' ').replace(/\s+/g,' ').trim(); }
      else { const w=String(p.name_latin||'').trim().split(/\s+/); last=w.length>1?w.pop():''; first=w.join(' '); }
      return { ref:'ICCMC-'+id+'-'+m.serial, serial:m.serial, first_name:first, last_name:last,
        nationality:l2?l2.slice(10,13).replace(/</g,''):'', issuing_country:l1?l1.slice(2,5).replace(/</g,''):'',
        sex:p.sex==='انثى'?'F':p.sex==='ذكر'?'M':'', dob:p.dob||'', profession:h.profession||'', residence_country:h.res_country||'',
        passport_no:String(p.passport_no||m.passport_no||'').toUpperCase(), passport_type:p.passport_type==='P'?'O':(p.passport_type||''),
        issue_date:p.passport_issue_d||'', expiry_date:p.passport_expiry_d||'', photo:U[m.portrait_jpg]||'', passport_scan:U[m.passport_jpg]||'' }; });
    const now=Date.now(), more=[];
    return { kind:'entry-prep-pack', version:3, id:'dossier-'+id, label:name||'', created_at:new Date(now).toISOString(), expires_at:new Date(now+(EP_HOURS*3600-600)*1000).toISOString(),
      application:{}, request:{ letter_no:String(by.manh.manh_number), letter_date:String(by.manh.manh_date).slice(0,10),
        names_list:await pages(by.istimara.scan_path,'استمارة',more), names_list_name:'استمارة-1.jpg', entry_letter:await pages(by.manh.scan_path,'منح',more), entry_letter_name:'منح-1.jpg',   /* owner 2026-12-30: Arabic names on the portal */
        names_list_2:await pages(by.taahud.scan_path,'تعهد',more), names_list_2_name:'تعهد-1.jpg',
        address_file:await fixed(EP_FIXED.address), address_file_name:'عنوان السكن.jpg', other_file:await fixed(EP_FIXED.other), other_file_name:'مستمسكات منتظر.jpg', more },
      employees };
  }
  async function epText(id,name){ const c=EP[id]; if(c&&Date.now()-c.at<3600e3) return c.text;   // null = not a complete folder
    const p=await epBuild(id,name); const text=p?JSON.stringify(p):null; EP[id]={at:Date.now(),text}; return text; }
  async function epCopy(btn,id,name){                                 // the clipboard wants the tap itself: the copy is usually ready before it
    if(!btn||btn.disabled) return; const label=t2('b_entry');
    try{ const text=await epText(id,name); if(!text) throw new Error('not complete'); await navigator.clipboard.writeText(text);
      btn.textContent=t2('b_entry_ok'); }
    catch(e){ console.warn('door2 entry copy',e); btn.textContent=t2('b_entry_err'); }
    btn.disabled=true; setTimeout(()=>{ btn.textContent=label; btn.disabled=false; },2000);
  }

  let V=null;   // {id,name,files,build,members:[{i,name,passport_no,nationality,passport_expiry,passport_jpg,portrait_jpg}],urls,imgs,openP,namesOpen}
  const ICON_DOC='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20z"/><path d="M14 3.5V8h4"/></svg>';
  const isReady=d=>!!(d&&d.files&&d.files.zip&&d.build&&d.build.state==='done');
  async function signMany(paths){
    const out={}, ps=[...new Set(paths.filter(Boolean))]; if(!ps.length) return out;
    try{ const {data,error}=await sb.storage.from('dossiers').createSignedUrls(ps,3600); if(error) throw error;
      (data||[]).forEach(o=>{ if(o&&o.signedUrl&&o.path) out[o.path]=o.signedUrl; }); }catch(e){ console.warn('door2 sign',e); }
    return out; }
  async function downloadFile(key,fname){
    try{ await saveAs(key,fname); }
    catch(e){ say((e&&e.message)||String(e)); } }
  const fmtSize=n=>{ n=+n; if(!n) return ''; return n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB'; };
  async function viewOpen(id){
    if(!has('sb')) return false;
    try{
      const [a,b]=await Promise.all([
        sb.from('legal_dossiers').select('dossier_id,name,status,files,build').eq('dossier_id',id).single(),
        sb.from('legal_dossier_members').select('serial,name,passport_no,nationality,passport_expiry,passport_jpg,portrait_jpg').eq('dossier_id',id).order('serial',{ascending:true})]);
      if(a.error) throw a.error; if(b.error) throw b.error;
      const d=a.data; if(!isReady(d)){ say(t2('v_building')); return false; }
      V={id:d.dossier_id, name:d.name, files:d.files, build:d.build, members:(b.data||[]).map((m,k)=>({...m,i:k+1})), urls:{}, imgs:[], openP:new Set(), namesOpen:true};
      let ov=$('#d2-view'); if(!ov){ ov=document.createElement('div'); ov.id='d2-view'; document.body.appendChild(ov); }
      ov.classList.add('on'); document.body.style.overflow='hidden'; document.addEventListener('keydown',viewKey);
      viewPaint();
      const me=V; me.urls=await signMany(me.members.flatMap(m=>[m.portrait_jpg,m.passport_jpg]));
      if(V===me) viewPaint();                                   // second paint: the pictures
      if(V===me) stpViewLine(me.id);                            // STAMPED PAPERS: one line under the tree (not part of the ZIP)
      return true;
    }catch(e){ console.warn('door2 view',e); say((e&&e.message)||String(e)); return false; }
  }
  function viewClose(){
    lbClose(); V=null; const ov=$('#d2-view'); if(ov){ ov.classList.remove('on'); ov.innerHTML=''; }
    if(!W&&!pcHolds()) document.body.style.overflow=''; document.removeEventListener('keydown',viewKey); }
  // the full-size viewer walks EVERY picture of the folder (passport then portrait, person by person): ‹ › or the arrow keys
  let LB=null;
  function viewKey(e){
    if(e.key==='Escape'){ e.stopPropagation(); if(LB) lbClose(); else viewClose(); return; }
    if(LB&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){ const rtl=lang()==='ar'; lbStep((e.key==='ArrowRight')===rtl?-1:1); e.preventDefault(); } }
  function lbOpen(k){ if(!V||!V.imgs[k]||!V.urls[V.imgs[k].path]) return; LB={k}; lbPaint(); }
  function lbStep(d){ if(!LB||!V) return; const n=V.imgs.length; let k=LB.k+d; while(k>=0&&k<n&&!V.urls[V.imgs[k].path]) k+=d; if(k>=0&&k<n){ LB.k=k; lbPaint(); } }
  function lbPaint(){
    if(!LB||!V) return; let lb=$('#d2-lb'); if(!lb){ lb=document.createElement('div'); lb.id='d2-lb'; document.body.appendChild(lb); }
    const it=V.imgs[LB.k], n=V.imgs.length, rtl=lang()==='ar';
    lb.innerHTML=`<button class="d2-lbx" id="d2-lb-x" type="button" title="${E(t2('closed'))}">✕</button>
      <button class="d2-lbn" id="d2-lb-prev" type="button" ${LB.k<=0?'disabled':''}>‹</button>
      <figure><img src="${E(V.urls[it.path])}" alt=""><figcaption><bdi dir="ltr">${E(it.cap)}</bdi> · <bdi dir="ltr">${LB.k+1} / ${n}</bdi></figcaption></figure>
      <button class="d2-lbn" id="d2-lb-next" type="button" ${LB.k>=n-1?'disabled':''}>›</button>`;   // ‹ › are bidi-MIRRORED glyphs: inside dir=rtl they flip by themselves, so no manual swap
    lb.dir=rtl?'rtl':'ltr';   // own direction from the app language (it lives on <body>, which may not be RTL): «next» always on the reading-forward side, arrow pointing that way
    lb.classList.add('on'); lb.onclick=e=>{ if(e.target===lb||e.target.tagName==='FIGURE') lbClose(); };
    $('#d2-lb-x').onclick=lbClose; $('#d2-lb-prev').onclick=()=>lbStep(-1); $('#d2-lb-next').onclick=()=>lbStep(1);
  }
  function lbClose(){ LB=null; const lb=$('#d2-lb'); if(lb){ lb.classList.remove('on'); lb.innerHTML=''; } }
  const busyBtn=(b,on,label)=>{ if(!b) return; b.disabled=!!on; b.classList.toggle('busy',!!on); b.innerHTML=on?'<span class="ist-spin d2-spin"></span>':label; };
  // The tree = the ZIP: <folder>/ · استمارة.docx · تعهد.docx · الأسماء/ · NN – NAME/ · passport.jpg · portrait.jpg
  // (same names, same order, same numbering as build.py writes them). Everything is open on arrival, like an extracted ZIP.
  function viewPaint(){
    const ov=$('#d2-view'); if(!ov||!V) return;
    const bd=V.build||{}, weak=new Set(bd.weak||[]);
    const odWarn=(bd.mirror&&bd.mirror!=='done')?`<span class="d2-vchip">⚠ ${t2('v_onedrive_no')}</span>`:'';
    const chev=(show,o)=>`<span class="d2-vchev${o?' o':''}">${show?'›':''}</span>`;
    const fileRow=(key,fname)=>V.files[key]?`<div class="d2-ti"><div class="d2-vrow d2-vfile"><span class="d2-vic">${ICON_DOC}</span><bdi class="d2-vfn" dir="ltr">${E(fname)}</bdi><button class="d2-vdl" data-dl="${key}" data-fn="${E(fname)}" type="button" title="${E(t2('v_dl'))}">⤓</button></div></div>`:'';
    V.imgs=[];
    const add=(p,cap)=>{ if(!p) return -1; V.imgs.push({path:p,cap}); return V.imgs.length-1; };
    const people=V.members.map(m=>{
      const nn=String(m.i).padStart(2,'0'), label=`${nn} – ${m.name||m.passport_no||nn}`;
      const pp=m.passport_jpg, pt=m.portrait_jpg, pics=!!(pp||pt), open=pics&&V.openP.has(m.i);
      const ip=add(pp,label+' / passport.jpg'), ir=add(pt,label+' / portrait.jpg');
      const chip=!pics?`<span class="d2-vchip bad">⚑ ${t2('v_nopics')}</span>`:!pt?`<span class="d2-vchip bad">⚑ ${t2('v_noport')}</span>`:!pp?`<span class="d2-vchip bad">⚑ ${t2('v_nopass')}</span>`:weak.has(m.i)?`<span class="d2-vchip">⚑ ${t2('v_weakp')}</span>`:'';
      const tile=(i,p,fname,cls)=>!p?'':(V.urls[p]
        ?`<button class="d2-vfl ${cls}" data-img="${i}" type="button"><span class="d2-vthumb"><img src="${E(V.urls[p])}" alt="" loading="lazy" decoding="async"></span><bdi class="d2-vcap" dir="ltr">${fname}</bdi></button>`
        :`<span class="d2-vfl ${cls} empty"><span class="d2-vthumb"></span><bdi class="d2-vcap" dir="ltr">${fname}</bdi></span>`);
      const head=`<button class="d2-vrow d2-vfolder" data-mi="${m.i}" type="button" ${pics?`data-p="${m.i}" aria-expanded="${open}"`:'disabled'}>${chev(pics,open)}<span class="d2-vic">${ICON_FOLDER}</span><span class="d2-vtx"><span class="d2-vname"><bdi>${E(label)}</bdi></span></span>${chip}</button>`;
      return `<div class="d2-ti">${head}${open?`<div class="d2-tc"><div class="d2-ti d2-tiles">${tile(ip,pp,'passport.jpg','wide')}${tile(ir,pt,'portrait.jpg','sq')}</div></div>`:''}</div>`;
    }).join('');
    const anyOpen=V.members.some(m=>(m.passport_jpg||m.portrait_jpg)&&V.openP.has(m.i));
    ov.innerHTML=`<div class="ist-wrap d2-wrap">
      <div class="ist-bar d2-bar">
        <button class="icon" id="d2v-close" title="${E(t2('closed'))}">✕</button>
        <div class="ist-t">${ICON_FOLDER}<span class="ist-tnm">${NM(V.name||'')}</span></div>
        <span class="spacer"></span>
        <div class="d2-seg"><button class="on" type="button" aria-current="true">${t2('v_contents')}</button><button id="d2v-edit" type="button">${t2('v_edit')}</button></div>
        ${V.ep?`<button class="d2-nav" id="d2v-ep" type="button" title="${E(t2('b_entry_tip'))}">${t2('b_entry')}</button>`:''}${(V.files&&V.files.istimara&&V.files.taahud)?pUnit('drop',V.id):''}<button class="d2-nav primary" id="d2v-zip" type="button">${t2('b_zip')}</button>
      </div>
      <div class="d2-vbody"><div class="d2-tree">
        <div class="d2-vrow d2-vroot"><span class="d2-vic big">${ICON_FOLDER}</span><span class="d2-vtx"><span class="d2-vname big"><bdi>${NM(V.name||'')}</bdi></span></span>${odWarn}</div>
        <div class="d2-tc">
          ${fileRow('istimara','استمارة.docx')}${fileRow('taahud','تعهد.docx')}${fileRow('station','كتاب تأييد المحطة.docx')}${fileRow('pr','كتاب العلاقات العامة.docx')}
          <div class="d2-ti">
            <div class="d2-vgrp"><button class="d2-vrow d2-vfolder" id="d2v-names" type="button" aria-expanded="${V.namesOpen}">${chev(true,V.namesOpen)}<span class="d2-vic">${ICON_FOLDER}</span><span class="d2-vtx"><span class="d2-vname">الأسماء</span></span><span class="d2-muted">${V.members.length}</span></button>
              ${V.namesOpen&&V.members.length>1?`<button class="d2-vmini" id="d2v-all" type="button">${t2(anyOpen?'v_fold':'v_unfold')}</button>`:''}</div>
            ${V.namesOpen?`<div class="d2-tc">${people}</div>`:''}
          </div>
        </div>
      </div></div></div>`;
    const keep=fn=>()=>{ const y=ov.scrollTop; fn(); viewPaint(); ov.scrollTop=y; };
    $('#d2v-close').onclick=viewClose;
    $('#d2v-zip').onclick=()=>downloadZip(V.id,V.files,V.name);
    if($('#d2v-ep')) $('#d2v-ep').onclick=e=>epCopy(e.currentTarget,V.id,V.name);
    if(V.ep===undefined){ const me=V; me.ep=false;                     // ENTRY PREP: asked once per opening; the copy is made ahead, so the tap copies at once
      epText(me.id,me.name).then(t=>{ if(t&&V===me){ me.ep=true; const y=ov.scrollTop; viewPaint(); ov.scrollTop=y; } }).catch(e=>console.warn('door2 entry check',e)); }
    wirePrintAll();
    // «تعديل»: the button shows it is working; the wizard opens first (it may refuse — someone else holds the lock) and only then does Contents step aside
    const eb=$('#d2v-edit');
    eb.onclick=async()=>{ if(eb.disabled||!V) return; busyBtn(eb,true); const id=V.id;
      try{ await wizOpen(id); }catch(e){ console.warn('door2 edit',e); }
      if(W) viewClose(); else busyBtn(eb,false,t2('v_edit')); };
    $('#d2v-names').onclick=keep(()=>{ V.namesOpen=!V.namesOpen; });
    const all=$('#d2v-all'); if(all) all.onclick=keep(()=>{ const ids=V.members.filter(m=>m.passport_jpg||m.portrait_jpg).map(m=>m.i);
      if(anyOpen) V.openP.clear(); else ids.forEach(i=>V.openP.add(i)); });
    ov.querySelectorAll('[data-p]').forEach(x=>x.onclick=keep(()=>{ const i=+x.dataset.p; if(V.openP.has(i)) V.openP.delete(i); else V.openP.add(i); }));
    ov.querySelectorAll('[data-dl]').forEach(x=>x.onclick=()=>downloadFile(V.files[x.dataset.dl],x.dataset.fn));
    ov.querySelectorAll('[data-img]').forEach(x=>x.onclick=()=>lbOpen(+x.dataset.img));
    if(FLASH||FL_ON) flashApply([...ov.querySelectorAll('[data-mi]')].map(el=>{ const m=V.members[+el.dataset.mi-1]; return [el,m&&m.name,m&&m.passport_no]; }),V.id);
  }

  /* ── the wizard: ① اسم المجلد → ② الموظفون → ③ الاستمارة → ④ التعهد → ⑤ حفظ ─────────── */
  let W=null;   // {id,name,status,header,hand,rows:[{person_id,passport_no,name,nationality,passport_expiry,hand,row_state,scan_hash,scan_job_id,src_path, _status,_job,_file…}],step,paper,photo,dirty}
  const PAPERS=()=>has('IST_PAPERS')?IST_PAPERS:null;
  const def1=(k,p)=>has('istDef1')?(istDef1(k,p)||''):'';
  const defs=(k,p)=>has('istDefs')?(istDefs(k,p)||[]):[];
  function freshHeader(){ const H={company:'',company_nat:'',addr:'',purpose:'',stay:'',visatype:'',authorized:'',project:'',to_line:'',intro:'',body:''}, pre={};
    Object.keys(H).forEach(k=>{ const v=def1(k,'istimara'); if(v){ H[k]=v; pre[k]=1; } });
    if(has('IST_AUTHORIZED')){ H.authorized=(0,eval)('IST_AUTHORIZED'); pre.authorized=1; }   // the consistent «المخول» name (owner, 2026-11-03)
    return {H,pre}; }
  function rowFromMember(m){
    const st=m.row_state||'ok';
    return {person_id:m.person_id, passport_no:m.passport_no||'', name:m.name||'', nationality:m.nationality||'', passport_expiry:m.passport_expiry||'',
            hand:m.hand||{}, _mem:1, row_state:st, scan_hash:m.scan_hash||null, scan_job_id:m.scan_job_id||null, src_path:m.src_path||null,
            portrait_src:m.portrait_src||null, portrait_tier:m.portrait_tier||null,
            _pre:{}, _status: st==='reading'?'processing': st==='refused'?'refused': st==='review'?'review':'landed', _hash:m.scan_hash||null, _file:null};
  }
  async function wizOpen(id){
    if(!has('sb')) return;
    if(has('istLoadDefaults')) { try{ await istLoadDefaults(); }catch(_){} }
    let d=null, members=[];
    if(id){
      try{ const {data,error}=await sb.rpc('dossier_open',{p_id:id}); if(error) throw error;
        if(!data||!data.ok){ const why=data&&data.why==='locked'?t2('locked',data.by):'?'; say(why); return why; }      // V3 repeats it: this page is hidden there
        d=data.dossier; members=data.members||[]; }
      catch(e){ say((e&&e.message)||String(e)); return; }
    }
    W=wizState(d,members); W._was=!!(d&&d.dossier_id);                                 // begun earlier (V3 «المراجعة» · the list) → «لاحقًا» on leaving
    if(d&&d.header&&d.header.photo) W.photo=d.header.photo;                      // the folder's own picture, as saved
    else if(has('istRepPhoto')){ try{ W.photo=await istRepPhoto()||null; }catch(_){} }
    if(d&&d.status==='saved') W._fp0=fingerprint();                              // the folder as it opened (see wizSave)
    let ov=$('#d2-wiz'); if(!ov){ ov=document.createElement('div'); ov.id='d2-wiz'; document.body.appendChild(ov); }
    ov.classList.add('on'); document.body.style.overflow='hidden';
    document.addEventListener('keydown',wizKey);
    STP={id:null,on:false,by:{}};
    wizPaint();
    if(W.id){ const me=W; stpLoad(W.id).then(x=>{ if(x&&W===me) wizPaint(); }); }
    if(W.rows.some(r=>r._hash && (r.row_state==='reading'||r.row_state==='review'))) ensureWatch();   // heal rows left mid-read
    if(!K&&!bornW()&&W.status==='draft') W.rows.forEach(r=>{ if(r.row_state==='ok'&&!r.hand.visited) facts(r,r,r.person_id||null); });      // «هل سبق» is always answered (owner 2026-12-26)
    if(srcs().length&&srcOn()){ srcMatch(); srcs().filter(x=>x.s==='reading').forEach(x=>{ if(x.k) srcRead(x); else x.s='fail'; }); repaintRow(); }   // their istimara, left mid-read
  }
  function wizState(d,members){
    const fh=freshHeader();
    // owner 2026-12-26: NO standard value for a person's five hand columns. They come from the sender's own istimara (matched by the passport) or stay
    // empty; only «هل سبق زيارة العراق» falls back to our visas (facts). Before, «مهندس» / «مطار بغداد» stood on the FOLDER for everybody: a finished
    // folder keeps them, moved onto its own people (so nobody added later gets them); a draft drops them. The WhatsApp wizard (K) too, since 2026-12-26.
    const rows=members.map(rowFromMember); let hand=(d&&d.hand)||{};
    { if(d&&d.status==='saved') rows.forEach(r=>Object.keys(hand).forEach(k=>{ if(hand[k]&&!r.hand[k]) r.hand={...r.hand,[k]:hand[k]}; })); hand={};
      const va=(d&&d.header&&d.header.va)||[]; rows.forEach(r=>{ if(r.hand.visited&&va.includes(r.passport_no)) r._pre.visited=1; }); }      // still OUR answer, not a typed one → their istimara may replace it
    return { id:d?d.dossier_id:null, name:d?d.name:'', status:d?d.status:'draft',
        header:Object.assign(fh.H, (d&&d.header)||{}), _pre:d?{}:fh.pre, hand,
        rows, step:d?(d.header&&(d.header.short||(!K&&d.header.born==='stamped'&&!members.length))?2:3):1, paper:'istimara', photo:null, dirty:false,
        files:(d&&d.files)||null, build:(d&&d.build)||null };
  }
  function wizKey(e){ if(e.key==='Escape'&&!document.querySelector('#istpick.on')&&!document.querySelector('#ikreview.on')){ e.stopPropagation(); wizClose(); } }
  // leaving mid-work asks, exactly as Door 1's sheet does: Save · Discard · Cancel (backdrop = cancel)
  function wizClose(){
    if(!W||K||RO) return;
    if(has('istPkClose')) istPkClose();   // a picker still open must close by its own path (drops its key handler)
    if(prepW()&&!W._toView){ leaveAsk(); return; }
    if(!(W.dirty && W.rows.length && W.name.trim())){ wizCloseNow(); return; }
    const ov=$('#d2-wiz'); if(!ov){ wizCloseNow(); return; }
    const dlg=document.createElement('div'); dlg.className='ist-dlg-wrap';
    dlg.innerHTML=`<div class="ist-dlg"><div class="ist-dlg-t">${E(T1('ist_close_q'))}</div>
      <div class="ist-dlg-btns"><button class="ist-btn primary" data-a="save" type="button">${E(T1('ist_save'))}</button>
        <button class="ist-btn" data-a="discard" type="button">${E(T1('ist_discard'))}</button>
        <button class="ist-btn ghost" data-a="cancel" type="button">${E(T1('ist_cancel'))}</button></div></div>`;
    ov.appendChild(dlg);
    const done=()=>dlg.remove();
    dlg.querySelector('[data-a="save"]').onclick=async()=>{ if(W.status==='saved'&&gateEmpty()){ stay(); return; } await wizSave(W.status==='saved'?'saved':'draft',true); if(W&&W.dirty) return; done(); say(T1('ist_saved')); wizCloseNow(); };
    dlg.querySelector('[data-a="discard"]').onclick=()=>{ done(); wizCloseNow(); };
    const stay=()=>{ if(W) W._toView=false; busyBtn($('#d2-toview'),false,t2('v_contents')); done(); };   // stay in the wizard → the Contents hand-over is off
    dlg.querySelector('[data-a="cancel"]').onclick=stay;
    dlg.onclick=e=>{ if(e.target===dlg) stay(); };
  }
  /* owner 2026-12-26 — NO HALF-MADE FOLDERS. A folder never saved is a preparation, not a record. Leaving a new one asks «العودة» or
     «خروج بلا حفظ»: the preparation is ignored (dossier_drop removes it; the passports read stay in the registry, as always). One begun earlier
     (V3's «المراجعة», a WhatsApp one, the Admin UI list) asks «العودة» or «لاحقًا» and waits where it was. A tab simply closed leaves it in the
     review. Untouched, byte for byte: a folder once saved, one born from a stamped paper, the WhatsApp wizard (K), the read-only pages (RO). */
  const prepW=()=>!!(W&&W.status==='draft'&&!bornW()&&!(W.header&&W.header.short));
  async function dropPrep(id){ if(!id) return true;
    try{ const {data,error}=await sb.rpc('dossier_drop',{p_id:id}); if(error) throw error; return !!data; }catch(e){ console.warn('door2 drop',e); return false; } }
  function leaveAsk(){
    const fresh=!W._was;
    if(fresh?(!W.id&&!W.rows.length):!W.dirty){ wizCloseNow(); return; }          // nothing kept anywhere yet · nothing changed → just close
    const ov=$('#d2-wiz'); if(!ov){ wizCloseNow(); return; }
    if(ov.querySelector('.ist-dlg-wrap')) return;                                  // already asking (a second Escape)
    const dlg=document.createElement('div'); dlg.className='ist-dlg-wrap';
    dlg.innerHTML=`<div class="ist-dlg"><div class="ist-dlg-t">${E(t2(fresh?'lv_q':AD?'lv_q2':'lv_q3'))}</div>
      <div class="ist-dlg-btns"><button class="ist-btn primary" data-a="back" type="button">${E(t2('lv_back'))}</button>
        <button class="ist-btn" data-a="go" type="button">${E(t2(fresh?'lv_drop':'lv_later'))}</button></div></div>`;
    ov.appendChild(dlg);
    const back=()=>{ if(W) W._toView=false; dlg.remove(); };
    dlg.querySelector('[data-a="back"]').onclick=back;
    dlg.onclick=e=>{ if(e.target===dlg) back(); };
    dlg.querySelector('[data-a="go"]').onclick=async e=>{ const b=e.currentTarget; if(b.disabled||!W) return; b.disabled=true;
      if(fresh){ const id=W.id, ok=await dropPrep(id); if(!W) return; if(ok) W.id=null; else say(t2('lv_kept'));   // could not → it waits in the review, never lost
        dlg.remove(); wizCloseNow(); return; }
      if(W.dirty) await wizSave('draft',true); if(W&&W.dirty){ b.disabled=false; return; }    // «لاحقًا»: what was typed is kept, the folder waits
      dlg.remove(); wizCloseNow(); };
  }
  /* V3 «المراجعة» — the person's OWN unfinished folders (dossier_unfinished: their e-mail, or their WhatsApp number): one card at a time,
     «أكمل المجلد» opens the wizard on its first gap · «إزالة المجلد» removes it after one «متأكد؟» (owner 2026-12-26: no note line). */
  let FDR=null;
  async function fdQueue(){ if(!has('sb')) return [];
    try{ const {data,error}=await sb.rpc('dossier_unfinished'); if(error) throw error; return data||[]; }catch(e){ console.warn('door2 unfinished',e); return []; } }
  async function fdReviewOpen(want){ const rows=await fdQueue(); if(!rows.length) return 0;
    const at=want?rows.findIndex(r=>+r.dossier_id===+want):-1;            // a link made for ONE case (WhatsApp, owner 2026-12-27): straight into it,
    FDR={rows,i:at<0?0:at}; fdPaint();                                     // whatever else waits; not in the list (saved/gone) → the list as always
    if(at>=0){ const g=$('#d2-fdrv [data-go]'); if(g) g.click(); }        // = the user's own «أكمل المجلد»: locked → its card stays, with the word why
    return rows.length; }
  function fdClose(){ const w=$('#d2-fdrv'); if(w){ w.classList.remove('on'); w.innerHTML=''; } FDR=null; }
  function fdPaint(){
    let w=$('#d2-fdrv'); if(!w){ w=document.createElement('div'); w.id='d2-fdrv'; document.body.appendChild(w); }
    if(!FDR||FDR.i>=FDR.rows.length){ fdClose(); adPost({op:'closed',what:'folders'}); return; }
    const r=FDR.rows[FDR.i], F=FDR;
    w.className='d2-sprv on';
    w.innerHTML=`<div class="d2-sprv-card"><div class="d2-splb-bar"><b>${E(t2('fr_t'))}</b>${F.rows.length>1?`<span class="d2-sprv-of">${E(t2('fr_of',F.i+1,F.rows.length))}</span>`:''}<span class="spacer"></span><button class="icon" type="button" data-x="1" title="${E(t2('fr_x'))}">✕</button></div>
      <div class="d2-sprv-body"><div class="d2-spcc"><div class="d2-spcn">${ICON_FOLDER}<span><b><bdi>${NM(r.name)}</bdi></b></span></div>
        <div class="d2-fdact"><button class="d2-nav primary" type="button" data-go="1">${E(t2('fr_go'))}</button><button class="d2-nav" type="button" data-drop="1">${E(t2('fr_drop'))}</button></div>
        <div class="d2-fdact" data-sure="1" hidden><span>${E(t2('fr_drop_q'))}</span><button class="d2-nav" type="button" data-yes="1">${E(t2('fr_yes'))}</button><button class="d2-splnk" type="button" data-no="1">${E(t2('fr_no'))}</button></div></div></div></div>`;
    const q=s=>w.querySelector(s), acts=w.querySelectorAll('.d2-fdact');
    q('[data-x]').onclick=()=>{ fdClose(); adPost({op:'closed',what:'folders'}); };
    q('[data-drop]').onclick=()=>{ acts[0].hidden=true; acts[1].hidden=false; q('[data-no]').focus(); };
    q('[data-no]').onclick=()=>{ acts[1].hidden=true; acts[0].hidden=false; };
    q('[data-yes]').onclick=async e=>{ const b=e.currentTarget; if(b.disabled) return; b.disabled=true;
      if(!await dropPrep(+r.dossier_id)){ b.disabled=false; say(t2('fr_fail')); return; }
      if(FDR!==F) return; F.rows.splice(F.i,1); say(t2('fr_gone')); fdPaint(); };
    q('[data-go]').onclick=async e=>{ const b=e.currentTarget; if(b.disabled) return; b.disabled=true;
      const why=await wizOpen(+r.dossier_id);
      if(!W){ b.disabled=false; if(why) say(why); return; }                          // locked or gone → the card stays
      fdClose(); W._gap=true;                                                         // «التالي» walks the gaps only, then saves
      if(!W.rows.length){ W.step=2; wizPaint(); } else if(W.header&&W.header.email_message_id){                     // from the email door: the name is typed by the user (owner 2026-12-27)
        const subj=String(W.header.email_subject||'').trim().slice(0,80)||'—';
        if(W.name.trim()===subj||W.name.trim()==='—'){ W._nameDraft=W.name; W.name=''; }   // still the subject → empty; a name typed earlier stays
        W.step=1; wizPaint(); }
      else if(W.name.trim()) gateStop();   // straight on its first gap, as «حفظ» would guide
    };
    q('[data-go]').focus();
  }
  async function wizCloseNow(){
    if(!W) return;
    const adId=W.id, adSt=W.status;                                    // add mode: what V3 is told when the wizard closes
    if(K){ const id=W.id; if(_watch){ clearInterval(_watch); _watch=null; } W=null; const ov=$('#d2-wiz'); if(ov){ ov.classList.remove('on'); ov.innerHTML=''; }
      document.removeEventListener('keydown',wizKey); kDone(id); return; }
    const toView=W._toView?W.id:null;       // the wizard's «المحتوى» switch: Contents paints FIRST (it sits above the wizard), THEN the wizard closes and
    if(toView) await viewOpen(toView);      // releases its lock behind it — the folder list never flashes between the two
    if(!W) return;
    if(W.id){ try{ await sb.rpc('dossier_release',{p_id:W.id}); }catch(_){} }
    if(_watch){ clearInterval(_watch); _watch=null; }
    W=null; const ov=$('#d2-wiz'); if(ov){ ov.classList.remove('on'); ov.innerHTML=''; } document.body.style.overflow=(V||pcHolds())?'hidden':'';
    document.removeEventListener('keydown',wizKey);
    if(AD) adPost({op:'closed',what:'folder',id:adId,status:adId?adSt:null});
    await loadList();
  }
  const readingRows=()=>W.rows.filter(r=>r.row_state==='reading');
  function wizGo(step){
    if(!W) return;
    if(step>1 && !W.name.trim()){ say(t2('name_need')); W.step=1; wizPaint(); return; }
    if(step>2 && !W.rows.length && !(bornW()&&SP_STEP[step]&&stpHas(SP_STEP[step]))){ say(needRowsT()); W.step=2; wizPaint(); return; }
    if(step>=7){
      if(gateStop()) return;
      wizSave('saved'); return; }
    if(step===3) W.paper='istimara'; if(step===4) W.paper='taahud'; if(step===5) W.paper='station'; if(step===6) W.paper='pr';
    W.step=Math.max(1,Math.min(6,step)); wizPaint();
  }
  // what stops «حفظ»: true = stopped, and the user stands where the gap is. The WhatsApp wizard asks it once on opening too: its link is only sent for a gap
  function gateStop(){
      if(bornW()) W._sv={};                                                       // «حفظ» guides to dot 1: what is missing is typed there, never on the scan
      if(shortW()){ say(t2('sh_ask')); W.step=2; wizPaint(); return true; }       // scenario 2: a missed row is answered before the folder is finished
      const nr=readingRows().length; if(nr){ say(t2('gate_reading',nr)); return true; }
      // owner 2026-12-20: «حفظ» GUIDES — rows first (to the استمارة, every unchecked row marked), and a missing «العدد» is named in the
      // same message and waits, gently marked, on the تأييد page (a one-time call the first time that page opens)
      if(srcBusy()){ say(t2('gate_src')); return true; }
      const n=badRows().length, noSt=noStNo();
      if(noSt) W._callSt=true;
      if(n){ say(t2(noSt?'gate_both':'gate',n)); W.paper='istimara'; W.step=3; wizPaint(); wizScrollBad(); return true; }
      if(gateEmpty()) return true;                                                 // every row of the استمارة first, then the letter's number
      if(noSt){ say(t2('st_no_need')); W.paper='station'; W.step=5; wizPaint(); return true; }   // the letter's number is mandatory: no save without it
      return false;
  }
  function wizScrollBad(){ const el=document.querySelector('#d2-wiz tr.d2-bad'); if(el) el.scrollIntoView({block:'center'}); }
  function wizPaint(){
    const ov=$('#d2-wiz'); if(!ov||!W) return;
    if(has('istPkClose') && ov.querySelector('#istpick')) istPkClose();   // never wipe an open picker without its close
    const SN=W.step==='m'?6.5:W.step;                                  // the منح page sits after ⑥ (STAMPED PAPERS)
    const steps=[1,2,3,4,5,6,7].map(i=>`<span class="d2-stw"><button class="d2-step${W.step===i?' on':''}${i<SN?' done':''}${needStep(i)?' d2-need':''}" data-step="${i}" type="button"><i>${i}</i><span>${t2('s'+i)}</span></button>${stpStepSubs(i)}</span>`+(i===6?stpManhStep():'')).join('');
    W._subAt=(SP_STEP[W.step]&&stpHas(SP_STEP[W.step])&&!stpOnly(SP_STEP[W.step]))?W.step:null;     // STAMPED PAPERS: the step whose dots are unfolded now
    const body = W.step==='m' ? stpManhSheet() : W.step===1 ? wizStep1() : W.step===2 ? wizStep2() : stpNone() ? `<div class="d2-q">${stpNoneHtml()}</div>` : (W.step===5||W.step===6) ? (stpShow()?stpSheet():wizLetter(W.step===6?'pr':'st')) : wizSheet();
    const prev = (W.step==='m'||W.step>1) ? `<button class="d2-nav" id="d2-prev" type="button">${t2('back')}</button>` : '';
    const next = `<button class="d2-nav primary" id="d2-next" type="button">${nextLbl()}</button>`;
    ov.innerHTML=`<div class="ist-wrap d2-wrap">
      <div class="ist-bar d2-bar">
        ${(K||RO)?'':`<button class="icon" id="d2-close" title="${E(t2('closed'))}">✕</button>`}
        <div class="ist-t">${ICON_FOLDER}<span class="ist-tnm">${W.name?NM(W.name):E(t2('s1'))}</span></div>
        <span class="spacer"></span>
        ${(!K&&!RO&&W.id&&W.status==='saved'&&isReady(W))?`<div class="d2-seg"><button id="d2-toview" type="button">${t2('v_contents')}</button><button class="on" type="button" aria-current="true">${t2('v_edit')}</button></div>`:''}
        <div class="d2-navs">${prev}${next}</div>
      </div>
      <div class="d2-stepsrow"><nav class="d2-steps" aria-label="steps">${steps}</nav></div>
      <div class="d2-body">${body}</div></div>`;
    const cl=$('#d2-close'); if(cl) cl.onclick=wizClose;
    const tv=$('#d2-toview'); if(tv) tv.onclick=()=>{ if(tv.disabled) return; busyBtn(tv,true); W._toView=true; wizClose(); };
    const nx=$('#d2-next'); if(nx) nx.onclick=wizNext;
    const pv=$('#d2-prev'); if(pv) pv.onclick=wizPrev;
    ov.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{ const n=+b.dataset.step; if(n!==W.step&&SP_STEP[n]&&W._sv) delete W._sv[SP_STEP[n]]; wizGo(n); });
    ov.querySelectorAll('[data-sub]').forEach(b=>b.onclick=()=>{ const t=SP_STEP[W.step]; if(!t) return; W._sv=W._sv||{}; W._sv[t]=b.dataset.sub; wizPaint(); });
    ov.querySelectorAll('.d2-subs.out').forEach(x=>x.addEventListener('animationend',()=>x.remove(),{once:true}));   // the left step's dots fold, then go
    ov.querySelectorAll('[data-stepm]').forEach(b=>b.onclick=()=>{ W.step='m'; ov.scrollTop=0; wizPaint(); });
    if(W.step===1&&(!K||KE())){ const inp=$('#d2-name'); inp.oninput=()=>{ W.name=NMX(inp.value); W.dirty=true; kNext(); }; inp.onkeydown=e=>{ if(e.key==='Enter') wizGo(2); }; inp.focus(); }
    if(W.step===2) wireStep2();
    if(W.step===2&&MARK) document.querySelectorAll('#d2-roster .d2-rrow:not(.d2-miss)').forEach((el,i)=>el.classList.toggle('d2-hl',isMarked(W.rows[i])));
    if(W.step===2&&(FLASH||FL_ON)) flashApply([...document.querySelectorAll('#d2-roster .d2-rrow:not(.d2-miss)')].map((el,i)=>[el,W.rows[i]&&W.rows[i].name,W.rows[i]&&W.rows[i].passport_no]),W.id);
    if(W.step>=3&&W.step<5&&!stpShow()&&!stpNone()) wireSheet();
    if((W.step>=3&&W.step<=6)||W.step==='m') stpWire();
    if(RO&&W.step>=2&&W.step<5){ const hl=document.querySelector('#d2-tbody tr.d2-hl, #d2-roster .d2-rrow.d2-hl'); if(hl) requestAnimationFrame(()=>hl.scrollIntoView({block:'center'})); }
    if((W.step===5||W.step===6)&&!stpNone()&&(!stpShow()||stpMeta())) wireLetter();
    if(RO) roLock();
    if(W.step===5&&W._callSt&&!RO){ const f=$('#d2-st-no'); W._callSt=false;   // guided here by «حفظ»: the empty «العدد» glows once, the cursor waits in it
      if(f){ f.classList.add('st-call'); f.scrollIntoView({block:'center'}); f.focus({preventScroll:true}); f.addEventListener('animationend',()=>f.classList.remove('st-call'),{once:true}); } }
  }
  /* ── the PAPERS on a phone move exactly like Door 1's manual استمارة/تعهد (Ibrahim 2026-12-10): the true-size paper, one finger pans,
     the phone's OWN pinch zooms. Door 2's own two-finger paper zoom (2026-12-08) and its touch lock are removed. ── */
  function wizStep1(){ return `<div class="d2-q"><label class="d2-lbl" for="d2-name">${t2('s1')}</label>
    <input class="d2-in" id="d2-name" value="${E(NMI(W.name))}" placeholder="${E(t2('name_ph'))}" autocomplete="off"${K&&!KE()?' readonly':''}>${K&&!KE()?`<div class="d2-klock">${t2('kd_locked')}</div>`:''}</div>`; }
  // the step-② chip for a parked row is PRESSABLE: review here (same pane) or later in the sheet — either way
  const stateChip=(r,i)=>r.row_state==='reading'?`<span class="d2-chipst reading">${E(has('istRowStatusTxt')?(istRowStatusTxt(r)||t2('reading')):t2('reading'))}</span>`
    : r.row_state==='review'?`<button class="d2-chipst review d2-rvchip" data-rv="${i}" type="button" title="${E(T1('rv_ask'))}">⚑ ${t2('review')}</button>`
    : r.row_state==='refused'?`<span class="d2-chipst refused" title="${E(r._err||'')}">✕ ${t2('refused')}${r._err?' · '+E(r._err):''}</span>`
    : r._preexisting?`<span class="d2-chipst ok">✓ ${t2('pre')}</span>`:'';
  /* read mode (V3): a row opens that employee's card ONLY if he is in the registry now (owner 2026-12-20). A row never registered, or whose
     employee was removed, is faded, says so, and opens nothing — one read of persons for the whole roster. */
  async function roRows(){
    const els=[...document.querySelectorAll('#d2-roster .d2-rrow:not(.d2-miss)')], rows=W.rows.slice();
    const ids=[...new Set(rows.map(r=>r&&r.person_id).filter(Boolean))]; let have=new Set(ids);
    try{ if(ids.length){ const {data,error}=await sb.from('persons').select('person_id').in('person_id',ids); if(!error) have=new Set((data||[]).map(x=>x.person_id)); } }catch(_){}
    if(W.rows!==rows&&W.rows.length!==rows.length) return;
    els.forEach((el,i)=>{ const r=rows[i]; if(!el.isConnected) return;
      if(r&&r.person_id&&have.has(r.person_id)){ el.classList.remove('d2-nreg'); el.style.cursor='pointer'; el.removeAttribute('title'); el.onclick=()=>roPost({op:'person',pid:r.person_id}); }
      else{ el.classList.add('d2-nreg'); el.style.cursor=''; el.onclick=null; el.title=lang()==='ar'?'غير موجود في السجل بعد':'Not in the registry yet'; } });
  }
  /* SCENARIO 2 (owner 2026-12-23): a folder OPENED by a stamped paper gets its employees from the stamped استمارة / تعهد only — nobody is
     added or removed by hand. One hand-added person would stop the paper from filling the list (DB _dossier_fill) and change how the folder is recognised. */
  const bornW=()=>!!(W&&W.header&&W.header.born==='stamped');
  const waitHtml=()=>{ const g=bornW()?stpGot():''; return `<div class="d2-empty slim${g?' d2-got':''}">${g}${bornW()?needRowsT():t2('roster_empty')}</div>`; };   // «وصل كتاب منح سمة الدخول فقط» + what the folder waits for (owner 2026-12-26)
  const needRowsT=()=>{ const n=W&&W.header&&W.header.sig&&+W.header.sig.n; return !bornW()?t2('need_rows'):n?waitN(n):t2('need_paper'); };
  /* A MISSED ROW IS NEVER SILENT (2026-12-23): the paper's own numbers say 35 and 34 rows were read → header.short {of, miss:[17]} (DB _dossier_fill).
     The gap stands in the list at its printed serial; the other roster paper fills it by itself, or a person types that one row from the paper. */
  const shortW=()=>bornW()&&W.rows.length&&W.header.short&&+W.header.short.of>W.rows.length?W.header.short:null;
  function shortHtml(){
    const h=shortW(), miss=(h.miss||[]).map(Number), can=!K&&!RO, F=W._fix; let ri=0; const out=[];
    const gap=s=>{ const k=s||0, open=can&&F&&F.s===k;
      return `<div class="d2-rrow d2-miss${open?' open':''}"><b>${s||'؟'}</b>${open
        ?`<input class="d2-in" id="d2-fx-p" dir="ltr" autocomplete="off" placeholder="${E(t2('sh_pass'))}" value="${E(F.p||'')}"><input class="d2-in" id="d2-fx-n" dir="auto" autocomplete="off" placeholder="${E(t2('sh_name'))}" value="${E(F.n||'')}"><button class="d2-nav primary" id="d2-fx-go" type="button">${t2('sh_put')}</button>`
        :`<span class="d2-rnm">${t2('sh_row')}</span>${K?'':`<button class="d2-nav" ${RO?'id="d2-ro-fix"':`data-fix="${k}"`} type="button">${t2('sh_do')}</button>`}`}</div>`; };
    const row=(r,no)=>`<div class="d2-rrow"><b>${no}</b><span class="d2-rnm">${E(r.name||'…')}</span><small>${E(r.passport_no||'')}${r.passport_no?' · ':''}${E(TV(r.nationality||''))}</small></div>`;
    if(miss.length) for(let s=1;s<=+h.of;s++){ if(miss.includes(s)) out.push(gap(s)); else if(W.rows[ri]) out.push(row(W.rows[ri++],s)); }
    while(ri<W.rows.length) out.push(row(W.rows[ri++],ri));
    if(!miss.length) out.unshift(gap(0));
    const see=[3,4].find(i=>stpHas(SP_STEP[i]));
    return `<div class="d2-lbl d2-short">⚑ ${t2('sh_of',W.rows.length,+h.of)}</div><div class="d2-roster" id="d2-roster">${out.join('')}</div>${can?`<div class="d2-shorts">${see?`<button type="button" data-shsee="${see}">${t2('sh_see')}</button>`:''}<button type="button" id="d2-shfull">${t2('sh_full')}</button></div>`:''}`;
  }
  function wireShort(){
    const p=$('#d2-fx-p'), n=$('#d2-fx-n'), keep=()=>{ if(W._fix&&p){ W._fix.p=p.value; W._fix.n=n.value; } };
    const send=async(a,b)=>{ if(b.disabled) return; b.disabled=true; const me=W;
      try{ const {data,error}=await sb.rpc('dossier_short',{p_id:W.id,...a}); if(error) throw error; if(W!==me) return;
        if(data.row) W.rows.splice(data.pos-1,0,rowFromMember(data.row));
        if(data.short) W.header.short=data.short; else delete W.header.short;
        if(data.name) W.name=data.name; if(W.status==='saved') W.dirty=true;            // a finished folder: its files are rebuilt when it is saved
        W._fix=null; wizPaint(); }
      catch(e){ b.disabled=false; const m=(e&&e.message)||String(e), k={short_dup:'sh_dup',short_pass:'sh_needp',short_name:'sh_needn',short_gone:'sh_gone'}[m]; say(k?t2(k):m); if(k==='sh_needn'&&n) n.focus(); else if(p) p.focus(); } };
    document.querySelectorAll('#d2-wiz [data-fix]').forEach(b=>b.onclick=()=>{ const F=W._fix={s:+b.dataset.fix,p:'',n:''}, me=W; wizPaint(); const i=$('#d2-fx-p'); if(i) i.focus();
      if(F.s) sb.rpc('dossier_missing',{p_folder:W.id}).then(({data,error})=>{ if(error) throw error; const m=(data||[]).find(x=>+x.serial===F.s);   // the منح names the first and the last one → what is known of him is already written
        if(!m||W!==me||W._fix!==F||F.p||F.n) return; F.p=m.passport||''; F.n=m.name||''; wizPaint(); const j=$(F.p?'#d2-fx-go':'#d2-fx-p'); if(j) j.focus(); }).catch(e=>console.warn('missing',e)); });
    const go=$('#d2-fx-go'); if(go){ p.oninput=n.oninput=keep; go.onclick=()=>send({p_serial:W._fix.s||null,p_passport:p.value.trim(),p_name:n.value.trim()},go); p.onkeydown=n.onkeydown=e=>{ if(e.key==='Enter') go.onclick(); }; }
    const f=$('#d2-shfull'); if(f) f.onclick=()=>send({p_full:true},f);
    const s=$('#d2-wiz [data-shsee]'); if(s) s.onclick=()=>{ const t=SP_STEP[+s.dataset.shsee]; W._sv=W._sv||{}; W._sv[t]='stamp'; wizGo(+s.dataset.shsee); };   // the stamped paper itself, not ours
  }
  function wizStep2(){
    const roster=W.rows.length? `<div class="d2-roster" id="d2-roster">${W.rows.map((r,i)=>`<div class="d2-rrow${r.row_state!=='ok'?' '+r.row_state:''}"><b>${i+1}</b><span class="d2-rnm">${E(r.name||(r._file&&r._file.name)||'…')}</span><small>${E(r.passport_no||'')}${r.passport_no?' · ':''}${E(TV(r.nationality||''))}</small>${stateChip(r,i)}${(K||RO||bornW())?'':`<button class="ist-rowx sm" data-rm="${i}" title="${E(t2('rm'))}">✕</button>`}</div>`).join('')}</div>`
      : waitHtml();
    if(bornW()) return `<div class="d2-q" id="d2-step2">${shortW()?shortHtml():(W.rows.length?`<div class="d2-lbl">${t2('roster_h',W.rows.length)}</div>`:'')+roster}</div>`;   // scenario 2: the list, or what it waits for
    // V3 read mode (owner 2026-12-20): an EMPTY DRAFT shows the wizard's own «من أين نضيف الموظفين؟» at once — a choice opens this
    // same draft in the live wizard (add mode) at ② and carries on there: «من الجهاز» picks the files HERE (the tap is here), «من السجل» opens its search
    if(RO&&!W.rows.length&&W.status==='draft') return `<div class="d2-q" id="d2-step2"><div class="d2-lbl">${t2('src_q')}</div>
      <div class="ist-src-opts d2-src">
        <button class="ist-src-opt" id="d2-ro-pc" type="button"><span class="ist-src-ic">⬆</span><b>${t2('src_pc')}</b></button>
        <button class="ist-src-opt" id="d2-ro-reg" type="button"><span class="ist-src-ic">⌕</span><b>${t2('src_reg')}</b></button>
      </div>
      <div class="d2-lbl">${t2('roster_h',0)}</div>${roster}</div>`;
    if(RO) return `<div class="d2-q" id="d2-step2"><div class="d2-lbl">${t2('roster_h',W.rows.length)}</div>${roster}</div>`;   // = the kiosk's step ②, without its chat line
    if(K) return `<div class="d2-q" id="d2-step2"><div class="d2-klock">${t2('kd_locked')}</div><div class="d2-lbl">${t2('roster_h',W.rows.length)}</div>${roster}</div>`;
    return `<div class="d2-q" id="d2-step2"><div class="d2-lbl">${t2('src_q')}</div>
      <div class="ist-src-opts d2-src">
        <button class="ist-src-opt" id="d2-src-pc" type="button"><span class="ist-src-ic">⬆</span><b>${t2('src_pc')}</b></button>
        <button class="ist-src-opt" id="d2-src-reg" type="button"><span class="ist-src-ic">⌕</span><b>${t2('src_reg')}</b></button>
      </div>
      ${''/* «📁 اختر مجلدًا كاملًا» removed (owner 2026-12-20) — a whole folder can still be dropped on the page */}
      <div class="d2-src-note" id="d2-src-note">${srcHtml()}</div><div class="d2-lbl">${t2('roster_h',W.rows.length)}</div>${roster}</div>`;
  }
  function wireStep2(){
    if(RO){ roRows(); return; }   // a row → that employee's card in V3
    if(K){ document.querySelectorAll('#d2-wiz [data-rv]').forEach(b=>b.onclick=()=>openReview(+b.dataset.rv)); return; }
    if(shortW()){ wireShort(); return; }
    if(bornW()){ document.querySelectorAll('#d2-wiz [data-rv]').forEach(b=>b.onclick=()=>openReview(+b.dataset.rv)); return; }
    $('#d2-src-reg').onclick=pickRegistry; srcPaint();
    $('#d2-src-pc').onclick=()=>pickDevice(false);
    const sf=$('#d2-src-folder'); if(sf) sf.onclick=()=>pickDevice(true);
    const z=$('#d2-step2');
    z.ondragover=e=>{ e.preventDefault(); z.classList.add('over'); }; z.ondragleave=()=>z.classList.remove('over');
    z.ondrop=async e=>{ e.preventDefault(); z.classList.remove('over'); const fs=await filesFromDrop(e.dataTransfer); if(fs.length) addFromDevice(fs); };
    document.querySelectorAll('#d2-wiz [data-rm]').forEach(b=>b.onclick=()=>removeRow(+b.dataset.rm));
    document.querySelectorAll('#d2-wiz [data-rv]').forEach(b=>b.onclick=()=>openReview(+b.dataset.rv));
  }
  const inRoster=r=>{ const no=String((r&&r.passport_no)||'').trim(), pid=r&&r.person_id;
    return W.rows.some(x=>(pid&&x.person_id===pid)||(no&&String(x.passport_no||'').trim()===no)); };
  function pickRegistry(){
    if(bornW()) return;
    if(!has('openPicker')){ say('picker'); return; }
    openPicker({host:$('#d2-wiz'), title:t2('src_reg'), isIn:inRoster, addLabel:n=>t2('pick_add',n),
                onConfirm:async rows=>{ await addFromRegistry(rows);
                  // repaint AFTER the picker has closed itself (returning false → istPkClose). Repainting inside
                  // this callback destroyed #istpick before its close ran, so its keydown handler (which eats
                  // Space to tick a row) stayed alive and no field in the sheet could take a space.
                  setTimeout(()=>{ if(!W) return; if(W.step>=3) renderRows(); else wizPaint(); },0);
                  return false; }});
  }
  async function addFromRegistry(sel){
    const ids=sel.map(r=>r.person_id); let people=[];
    try{ const {data,error}=await sb.from('persons').select('person_id,name_latin,nationality,passport_no,passport_expiry,issuing_country').in('person_id',ids);
         if(error) throw error; people=data||[]; }catch(e){ say((e&&e.message)||String(e)); return; }
    const byId=new Map(people.map(p=>[p.person_id,p])); let n=0; const short=[];
    for(const id of ids){ const p=byId.get(id)||sel.find(r=>r.person_id===id); if(!p) continue;
      if(inRoster({person_id:id,passport_no:p.passport_no})) continue;
      if(has('istVisaShort')&&istVisaShort(p.passport_expiry)){ short.push(istVisaWho({name:p.name_latin||p.name, passport_no:p.passport_no, passport_expiry:p.passport_expiry})); continue; }   // the visa rule
      const row={person_id:id, name:p.name_latin||p.name||'', nationality:p.nationality||'', passport_no:p.passport_no||'',
                 passport_expiry:p.passport_expiry||'', hand:{}, row_state:'ok', _status:'landed', _pre:{}};
      W.rows.push(row); n++; facts(row, p, id);
    }
    if(n){ W.dirty=true; if(srcOn()) srcMatch(); }            // the caller repaints once the picker is gone
    if(short.length) say(T1('ist_visa_skip',short.join(' · ')));
  }
  // «هل سبق زيارة العراق»: the sender's istimara if it says, else any visa on file → «نعم», none → «كلا» (owner 2026-12-26). The country of residence is no longer
  // taken from the passport
  function facts(row, f, pid){
    if(!has('istHasVisa')) return;
    const ask=pid||K ? Promise.resolve(pid||(has('istPidByPassport')?istPidByPassport(row.passport_no):null)).then(p=>p?istHasVisa(p):null)
      : (async()=>{ const no=String(row.passport_no||'').trim(); if(!no) return null;                        // nobody in the registry with this passport = no visa of ours either → «كلا»
          const {data,error}=await sb.from('persons').select('person_id').eq('passport_no',no).limit(2); if(error) return null; return !(data||[]).length?false:data.length===1?istHasVisa(data[0].person_id):null; })();
    ask.then(v=>{ if(v===null||v===undefined||!W) return;
      if(!row.hand.visited||row._pre.visited){ row.hand.visited=row._srcV||(v?'نعم':'كلا'); row._pre.visited=1; if(W.step>=3) renderRows(); else wizPaint(); } }).catch(()=>{});
  }

  /* ── FROM THE DEVICE: files or whole folders → the INTAKE LINE, as a service ─────────────────
     Exactly the drop box's path: content hash → ledger row (quota answers here; an already-settled
     file answers «موجودة مسبقًا» without a second read) → the intake bucket → the worker reads it →
     the row fills → the intake's own commit registers the person. A scan that needs a human PARKS
     the row (⚑) until it is reviewed in the same review pane the inbox uses. Door 2 adds ONE thing:
     a second copy of the file into its own bucket, for the pictures (slice 4). */
  const isDoc=f=>((has('IK_OK')?IK_OK:/^(image\/|application\/pdf)/).test(f.type)||/\.pdf$/i.test(f.name));
  const maxB=()=>has('IK_MAX')?IK_MAX:200*1024*1024;
  function pickDevice(folder,then){              // then: V3's read page hands the picked files on (default = this wizard's own intake)
    const inp=document.createElement('input'); inp.type='file'; inp.multiple=true;
    if(folder) inp.webkitdirectory=true; else inp.accept='image/*,application/pdf,.xlsx,.xlsm,.xls,.docx,.zip,.rar,.7z,.tar,.gz,.tgz,.bz2,.xz,.tbz2,.txz,application/zip,application/x-rar-compressed,application/vnd.rar,application/x-7z-compressed,application/gzip,application/x-tar';
    inp.onchange=()=>{ const fs=Array.from(inp.files||[]); if(fs.length) (then||addFromDevice)(fs); }; inp.click();
  }
  async function filesFromDrop(dt){                      // folders dropped → walked recursively, flattened
    const out=[]; const items=[...((dt&&dt.items)||[])];
    const entries=items.map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean);
    if(!entries.length) return [...((dt&&dt.files)||[])];
    const walk=async en=>{
      if(en.isFile) await new Promise(r=>en.file(f=>{ out.push(f); r(); },()=>r()));
      else if(en.isDirectory){ const rd=en.createReader(); let batch;
        do{ batch=await new Promise(r=>rd.readEntries(r,()=>r([]))); for(const e of batch) await walk(e); }while(batch.length); } };
    for(const en of entries) await walk(en);
    return out;
  }
  /* ── COMPRESSED FILES (the WhatsApp bot's feature, here): ZIP is opened right in the browser; every other kind
     (7z · rar · tar · gz · bz2 · xz …) is staged in storage and opened by the dossier service (bsdtar, same engine as the bot).
     What comes out is flattened into plain files and goes through the SAME intake path as any picked file; what cannot
     be used becomes a «✕ مرفوض · reason» row naming the file — so the user is told exactly what was left out. */
  const ARC_RE=/\.(zip|rar|7z|tar|tgz|gz|bz2|xz|tbz2|txz)$/i, isArc=f=>!!f&&ARC_RE.test(f.name||'');
  const ARC_MAX_ENT=150, ARC_MAX_UNC=250*1024*1024, ARC_SRV_MAX=50*1024*1024, ARC_MEMBER_MAX=20*1024*1024;
  const ARC_MIME={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',bmp:'image/bmp',tif:'image/tiff',tiff:'image/tiff'};
  const arcJunk=n=>/(^|\/)(\.[^\/]*|__MACOSX|thumbs\.db|desktop\.ini)(\/|$)/i.test(n);
  const arcErr=m=>{ const e=new Error(m); e.arc=true; return e; };
  const arcBase=p=>String(p).split('/').filter(Boolean).pop()||String(p);
  async function unzipLocal(a){
    if(!has('ensureLib')) throw new Error('nolib');
    await ensureLib('jszip'); const z=await JSZip.loadAsync(a);                      // throws on encrypted / corrupt → the server tries next
    const ents=Object.values(z.files).filter(e=>!e.dir&&!arcJunk(e.name));
    if(ents.length>ARC_MAX_ENT) throw arcErr(t2('arc_many'));
    let tot=0; ents.forEach(e=>{ tot+=(e._data&&e._data.uncompressedSize)||0; }); if(tot>ARC_MAX_UNC) throw arcErr(t2('arc_huge'));
    const out={files:[],refused:[]};
    for(const e of ents){
      const nm=arcBase(e.name), ext=(e.name.match(/\.([A-Za-z0-9]+)$/)||[,''])[1].toLowerCase();
      if(ARC_RE.test(e.name)){ out.refused.push({name:nm,err:t2('arc_nested')}); continue; }
      const mt=ARC_MIME[ext]||(srcOn()&&SRC_MIME[ext]); if(!mt){ out.refused.push({name:nm,err:t2('arc_type')}); continue; }
      if(e._data&&e._data.uncompressedSize>ARC_MEMBER_MAX){ out.refused.push({name:nm,err:t2('arc_big')}); continue; }
      out.files.push(new File([await e.async('blob')],nm,{type:mt}));
    }
    return out;
  }
  async function unpackServer(a){
    if(a.size>ARC_SRV_MAX) throw arcErr(t2('arc_srv_big'));
    const {data:{session}}=await sb.auth.getSession(); if(!session) throw arcErr(T1('ik_auth'));
    const key=`${W.id}/arc/${Date.now().toString(36)}-${Math.random().toString(36).slice(2,6)}-${a.name.replace(/[^\w.\-]+/g,'_')}`;
    const up=await sb.storage.from('dossiers').upload(key,a,{upsert:true,contentType:'application/octet-stream'});
    if(up.error) throw arcErr(t2('arc_fail'));
    const staged=[key];
    try{
      const r=await fetch(D2_SVC+'/unpack',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({dossier_id:W.id,key,...(srcOn()?{office:true}:{})})});
      const j=await r.json().catch(()=>({}));
      if(!r.ok||!j.ok) throw arcErr(t2('arc_'+(j.reason||'fail'))||t2('arc_fail'));
      const out={files:[],refused:(j.refused||[]).map(x=>({name:arcBase(String(x.name).split(' › ').join('/')),err:t2('arc_'+x.reason)||t2('arc_type')}))};
      for(const m of (j.members||[])){ staged.push(m.path);
        const {data,error}=await sb.storage.from('dossiers').download(m.path);
        if(error||!data){ out.refused.push({name:m.name,err:t2('arc_fail')}); continue; }
        out.files.push(new File([data],arcBase(String(m.name).split(' › ').join('/')),{type:m.type||ARC_MIME[(m.path.match(/\.(\w+)$/)||[,''])[1]]||''})); }
      return out;
    } finally { sb.storage.from('dossiers').remove(staged).catch(()=>{}); }          // best effort: the staging copies never linger
  }
  async function unpackOne(a){
    if(/\.zip$/i.test(a.name)){ try{ return await unzipLocal(a); }catch(e){ if(e&&e.arc) throw e; } }   // browser can't open it (encrypted/odd) → the server tries
    if(has('ikaLocalArc')){ try{ return await ikaLocalArc(a,r=>t2('arc_'+r),srcOn()?SRC_MIME:null); }       // every other kind in the browser too (app.js, the same rules)
      catch(e){ if(e&&e.arc) throw e; console.warn('door2 archive: the browser could not open it — the server tries',a.name,e); } }
    return await unpackServer(a);
  }
  async function expandArchives(arcs){
    const out={files:[],refused:[]};
    for(const a of arcs){
      const ph={person_id:null,name:'',nationality:'',passport_no:'',passport_expiry:'',hand:{},row_state:'reading',_status:'processing',_pct:0,_stage:'',_err:'',_file:a,_pre:{}};
      W.rows.push(ph); repaintRow();
      let res; try{ res=await unpackOne(a); }catch(e){ res={err:(e&&e.arc&&e.message)||t2('arc_fail')}; console.warn('door2 archive',a.name,e); }
      const at=W.rows.indexOf(ph); if(at>=0) W.rows.splice(at,1);
      if(!W) return out;
      if(res.err){ out.refused.push({name:a.name,err:res.err}); continue; }
      out.files.push(...res.files); res.refused.forEach(x=>out.refused.push({name:x.name,err:x.err}));
    }
    return out;
  }
  async function addFromDevice(files){
    if(bornW()) return;
    if(!W) return;
    files=files.filter(f=>f && !/^(\.|~\$)/.test(f.name) && !/^(thumbs\.db|desktop\.ini)$/i.test(f.name));
    if(!files.length) return;
    if(!W.id){ await wizSave('draft',true); if(!W.id) return; }      // the folder needs its id for its own copies
    let arcRefused=[], arcAdded=0;
    if(files.some(isArc)){                                           // compressed files → opened first, their members join the batch
      const ex=await expandArchives(files.filter(isArc)); if(!W) return;
      files=files.filter(f=>!isArc(f)).concat(ex.files.filter(f=>!/^~\$/.test(f.name))); arcRefused=ex.refused; arcAdded=ex.files.length;
      for(const x of arcRefused) W.rows.push({person_id:null,name:'',nationality:'',passport_no:'',passport_expiry:'',hand:{},row_state:'refused',_status:'refused',_err:x.err,_file:{name:x.name},_pre:{}});
      W.dirty=true;
      if(!files.length){ if(W.step>=3) renderRows(); else wizPaint(); return; }
    }
    const office=files.filter(f=>isSrc(f)&&f.size<=ARC_MEMBER_MAX); if(office.length){ files=files.filter(f=>!office.includes(f)); office.forEach(f=>srcAdd(f,f.name)); if(!files.length) return; }   // Excel · Word → the AI's look, never the passport line
    const usable=files.filter(f=>isDoc(f)&&f.size<=maxB());
    let take=usable, block=[], q=null;
    if(has('ikQuotaSplit')){ try{ ({take,block,q}=await ikQuotaSplit(usable)); }catch(_){} }
    const blocked=new Set(block);
    if(q&&block.length) say(take.length?T1('ik_quota_left',take.length,q.limit):T1('ik_quota',q.limit));
    const bad=files.length-usable.length; if(bad) say(t2('none_ok',bad));
    const queue=[];
    for(const f of files){
      const row={person_id:null,name:'',nationality:'',passport_no:'',passport_expiry:'',hand:{},row_state:'reading',
                 _status:'uploading',_pct:0,_stage:'',_err:'',_file:f,_pre:{}};
      W.rows.push(row);
      if(!isDoc(f)||f.size>maxB()){ row.row_state='refused'; row._status='refused'; row._err=f.size>maxB()?T1('ik_big'):/\.doc$/i.test(f.name)?t2('src_doc'):T1('ik_bad'); continue; }
      if(blocked.has(f)){ row.row_state='refused'; row._status='refused'; row._err=T1('ik_quota',q&&q.limit); continue; }
      queue.push([f,row]);
    }
    W.dirty=true; if(W.step>=3) renderRows(); else wizPaint();
    drain(queue);
  }
  let _up=0;
  async function drain(queue){
    while(queue.length){
      while(_up>=4) await new Promise(r=>setTimeout(r,250));
      const [f,row]=queue.shift(); _up++;
      ingest(f,row).catch(e=>{ row.row_state='refused'; row._status='refused'; row._err=(e&&e.message)||T1('ist_read_fail'); repaintRow(); })
        .finally(()=>{ _up--; });
    }
  }
  function repaintRow(){ if(!W) return; if(W.step>=3) renderRows(); else { const r=$('#d2-roster'); if(r||W.step===2) wizPaint(); } }
  async function ingest(file,row){
    const hash=await sha256(file); if(!hash) throw new Error('hash'); row._hash=hash; row.scan_hash=hash;
    const {data:{session}}=await sb.auth.getSession(); if(!session) throw new Error(T1('ik_auth'));
    const safe=file.name.replace(/[^\w.\-]+/g,'_');
    const path=`${Date.now().toString(36)}${Math.random().toString(36).slice(2,5)}-d2-${safe}`;         // a plain passport name (no legal-form marker)
    const lj={hash, file, batch:null, ...(srcOn()?{door:'d2'}:{})};             // «d2»: this box asks for passports — anything else is read here, never by the stamped papers
    if(!await ikLedgerRow(lj,path)) throw new Error(lj._quota ? lj._ledgerErr : (T1('ik_ledger')||lj._ledgerErr||'ledger'));
    copyToFolder(file,hash,row).catch(()=>{});                 // Door 2's own copy — never blocks the line
    if(lj._pre){ row._preexisting=true; row._status='processing'; row._stage=''; }   // settled already → its job is read back, no upload
    else{
      await new Promise((res,rej)=>{ const xhr=new XMLHttpRequest();
        xhr.open('POST',`${SUPA_URL}/storage/v1/object/${IK_BUCKET}/${encodeURIComponent(path)}`);
        xhr.setRequestHeader('apikey',SUPA_KEY); xhr.setRequestHeader('Authorization',`Bearer ${session.access_token}`);
        xhr.setRequestHeader('x-upsert','true'); if(file.type) xhr.setRequestHeader('Content-Type',file.type);
        xhr.upload.onprogress=e=>{ if(e.lengthComputable){ row._pct=Math.round(e.loaded/e.total*100); repaintRow(); } };
        xhr.onload=()=>(xhr.status>=200&&xhr.status<300)?res():rej(new Error('HTTP '+xhr.status));
        xhr.onerror=()=>rej(new Error('network')); xhr.send(file); });
      row._status='processing'; row._stage='';
    }
    repaintRow(); ensureWatch();
  }
  async function copyToFolder(file,hash,row){
    if(!W||!W.id) return;
    const ext=(file.name.match(/\.(pdf|jpe?g|png|webp|tiff?)$/i)||[,'bin'])[1].toLowerCase();
    const key=`${W.id}/src/${hash}.${ext}`;
    const {error}=await sb.storage.from('dossiers').upload(key, file, {upsert:true, contentType:file.type||undefined});
    if(!error){ row.src_path=key; W.dirty=true; }
  }
  // ONE reconciler for the folder (the drop box's design): one query for every pending hash, every 2.5 s
  let _watch=null;
  const pending=()=>W?W.rows.filter(r=>r._hash && (r.row_state==='reading'||(r.row_state==='review'&&!r._job))):[];
  function ensureWatch(){
    if(_watch) return; const t0=Date.now();
    _watch=setInterval(async()=>{
      if(!W||!pending().length){ clearInterval(_watch); _watch=null; return; }
      if(document.hidden) return;
      const waited=Date.now()-t0; if(waited>180000 && (waited/2500)%3>=1) return;
      try{ await reconcile(); }catch(_){}
    },2500);
    reconcile().catch(()=>{});
  }
  async function reconcile(){
    const pend=pending(); if(!pend.length) return;
    const hashes=[...new Set(pend.map(r=>r._hash))]; let jobs=[];
    try{ const {data}=await sb.from('scan_jobs').select('job_id,status,fields,doc_type,image_path,field_conf,flagged,error_msg,image_hash')
          .in('image_hash',hashes).order('created_at',{ascending:false}); jobs=data||[]; }catch(_){ return; }
    const byHash={}; for(const j of jobs) if(!byHash[j.image_hash]) byHash[j.image_hash]=j;
    let dirty=false;
    for(const row of pend){ const j=byHash[row._hash]; if(!j) continue; if(await applyJob(row,j)) dirty=true; }
    if(dirty) repaintRow();
  }
  // what ONE row's job means — the same rules as Door 1's sheet (istApply), written against Door 2's row
  async function applyJob(row,j){
    if(row._stage!==j.status) row._stage=j.status;
    row.scan_job_id=j.job_id;
    if(srcOn()&&(String(j.doc_type||'').startsWith('legal')||j.status==='packet-split')&&(row._file||row.src_path)){ srcFromRow(row); return true; }      // not a passport → the AI looks
    if(j.status==='failed'){ row.row_state='refused'; row._status='refused'; row._err=j.error_msg||T1('ist_read_fail'); return true; }
    if(j.status==='legal-review' || String(j.doc_type||'').startsWith('legal')){      // passports only — a legal paper is refused here, clearly
      row.row_state='refused'; row._status='refused'; row._err=T1('ist_not_passport'); row._job=j; return true; }
    const f=j.fields||{};
    if(f.passport_no||f.name_latin){
      Object.assign(row,{name:f.name_latin||'', nationality:f.nationality||'', passport_no:f.passport_no||'', passport_expiry:f.passport_expiry||''});
      // the same passport twice in one folder → this row is refused quietly, the first keeps the place
      const twin=W.rows.find(x=>x!==row && x.row_state!=='refused' && x.passport_no && x.passport_no===row.passport_no);
      if(twin){ row.row_state='refused'; row._status='refused'; row._err=t2('dup'); row._job=j; return true; }
      if(j.status==='pending-review'||j.status==='needs-linking'){
        // THE PANE'S RULE, here too: a FLAGGED field is a GUESS about what is printed (the worker read the
        // page's vertical personal number as a passport number at 0.60) — it is never shown as if true. The
        // cell stays EMPTY until the reviewer types it; ikDoAdd then writes the typed value back into the row.
        const fl=new Set(j.flagged||[]); row._flag={};
        [['name_latin','name'],['nationality','nationality'],['passport_no','passport_no'],['passport_expiry','passport_expiry']]
          .forEach(([src,k])=>{ if(fl.has(src)||fl.has(k)){ row[k]=''; row._flag[k]=1; } });
        row.row_state='review'; row._status='review'; row._job=j; return true; }
      if(row._committing) return true;
      row._committing=true; row._status='committing'; repaintRow();
      try{ const res=await ikCommitSerial(j,{...f});                  // the intake's own commit — the person enters the registry
           if(res&&res.defer){ row.row_state='review'; row._status='review'; row._job=j; } else landed(row,f,res&&res.pid); }
      catch(_){ landed(row,f,null); }
      row._committing=false; return true;
    }
    return true;
  }
  function srcFromRow(row){                                          // the page leaves the roster and goes to the AI; only THIS box's own job goes with it (the same file may wait in the stamped papers)
    const i=W.rows.indexOf(row); if(i<0) return; W.rows.splice(i,1);
    sb.from('scan_jobs').delete().eq('image_hash',row._hash).eq('fields->>_door','d2').not('status','in','(done,committed)').then(()=>{},()=>{});
    srcAdd(row._file,(row._file&&row._file.name)||String(row.src_path).split('/').pop(),row.src_path);
  }
  function landed(row,f,pid){
    row.row_state='ok'; row._status='landed'; row._job=null; row._flag=null; if(pid) row.person_id=pid; W.dirty=true;
    const vs=has('istVisaShort')?istVisaShort(row.passport_expiry):'';
    if(vs){ row.row_state='refused'; row._status='refused'; row._err=istVisaMsg(vs); return; }   // in the registry, NOT in the papers (visa rule)
    facts(row, f, row.person_id||null); if(srcOn()&&srcs().length) srcMatch();
  }
  async function removeRow(i){
    const row=W.rows[i]; if(!row) return;
    // an UNCOMMITTED scan leaves with its row (no leak into the review queue) — the drop box's own rule
    if(row._hash && row._status!=='landed' && row.row_state!=='ok'){
      try{ await sb.from('scan_jobs').delete().eq('image_hash',row._hash).not('status','in','(done,committed)'); }catch(_){}
    }
    W.rows.splice(i,1); W.dirty=true; repaintRow();
  }

  /* ── REVIEW: the inbox's own pane, opened on this folder's row; ‹ › and auto-advance are Door 2's ── */
  let _rvIdx=-1, _rvObs=null;
  const reviewIdx=()=>W.rows.map((r,i)=>r.row_state==='review'&&r._job?i:-1).filter(i=>i>=0);
  function openReview(i){
    if(RO) return;
    if(K&&!K.review){ say(t2('kd_review')); return; }      // a WhatsApp folder kiosk in review mode (K.review) = V3's own review here (owner 2026-12-30)
    const row=W&&W.rows[i]; if(!row||!row._job){ say(T1('ist_read_fail')); return; }
    if(!has('ikBuildReview')) return;
    _rvIdx=i;
    _rvJob={ id:'d2-'+i, job:row._job, file:row._file||{name:(row.name||row.passport_no||'passport')}, _scanUrl:null, _istRow:row }; _rvShowAll=false;
    ikBuildReview(); $('#ikreview').classList.add('on'); document.body.style.overflow='hidden';
    paintRvBar(); watchReview();
  }
  function paintRvBar(){
    let bar=$('#d2-rvbar'); if(!bar){ bar=document.createElement('div'); bar.id='d2-rvbar'; document.body.appendChild(bar); }
    const list=reviewIdx(), k=list.indexOf(_rvIdx);
    bar.innerHTML=`<button type="button" id="d2-rv-prev" ${k<=0?'disabled':''}>${t2('rv_prev')}</button><b>${t2('rv_of',k+1,list.length)}</b><button type="button" id="d2-rv-next" ${k<0||k>=list.length-1?'disabled':''}>${t2('rv_next')}</button>`;
    bar.classList.add('on');
    $('#d2-rv-prev').onclick=()=>{ const l=reviewIdx(), k2=l.indexOf(_rvIdx); if(k2>0) jumpReview(l[k2-1]); };
    $('#d2-rv-next').onclick=()=>{ const l=reviewIdx(), k2=l.indexOf(_rvIdx); if(k2<l.length-1) jumpReview(l[k2+1]); };
  }
  function jumpReview(i){ _rvJump=true; if(has('closeIkReview')) closeIkReview(); _rvJump=false; openReview(i); }
  let _rvJump=false;
  function watchReview(){
    if(_rvObs) return; const pane=$('#ikreview'); if(!pane) return;
    _rvObs=new MutationObserver(()=>{ if(pane.classList.contains('on')) return; if(_rvJump) return; onReviewClosed(); });
    _rvObs.observe(pane,{attributes:true,attributeFilter:['class']});
  }
  function onReviewClosed(){
    const bar=$('#d2-rvbar'); if(bar) bar.classList.remove('on');
    if(!W){ return; }
    document.body.style.overflow='hidden';                        // the wizard is still open underneath
    const row=W.rows[_rvIdx];
    if(row && row._status==='landed' && row.row_state==='review'){   // ikDoAdd wrote the corrected data back → the row lands
      landed(row, {nationality:row.nationality, issuing_country:''}, null);
      if(has('istPidByPassport')) istPidByPassport(row.passport_no).then(p=>{ if(p&&W){ row.person_id=p; } }).catch(()=>{});
      repaintRow();
      const next=reviewIdx()[0];
      if(next!==undefined) setTimeout(()=>openReview(next),150);    // another case waits → it opens by itself
      else say(t2('rv_done'));
    } else repaintRow();
    _rvIdx=-1;
  }

  /* ── the sheet: ONE roster, two papers (same classes as Door 1's sheet → same look) ──── */
  function wizSheet(){
    if(stpShow()) return stpSheet();                                     // the stamped copy (STAMPED PAPERS below) — the dots switch back
    const PP=PAPERS(); if(!PP) return '<div class="d2-empty">IST_PAPERS?</div>';
    const P=PP[W.paper], H=W.header;
    const frow=f=>`<div class="ist-frow"><span class="ist-lbl">${T1(f.lab)}:</span><span class="ist-fw"><input class="ist-in${W._pre[f.k]?' ist-pre':''}" data-h="${f.k}" value="${E(H[f.k]||'')}" placeholder="${f.ph?E(T1(f.ph)):''}">`
      +(defs(f.k,W.paper).length?`<button class="ist-pick" data-pick="${f.k}" tabindex="-1" type="button"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>`:'')+`</span></div>`;
    const txt=i=>{ const x=(P.texts||[])[i]; if(!x) return ''; const v=(H[x.k]!=null&&H[x.k]!=='')?H[x.k]:T1(x.d);
      return `<div class="ist-tx${x.cls?' '+x.cls:''}" contenteditable="plaintext-only" data-h="${x.k}">${E(v)}</div>`; };
    // the representative's photo box: click = pick a picture from the device (same affordance as Door 1), ✕ = clear
    const photoBox=P.photo?`<div class="ist-photo${W.photo?' has-img':''}" id="d2-photo" title="${E(T1('ist_photo'))}">${W.photo?`<img src="${W.photo}" alt=""><button class="ist-ph-x" id="d2-ph-x" type="button" title="${E(t2('rm'))}">✕</button>`:`<span class="ist-ph-hint">${E(T1('ist_photo'))}<br>＋</span>`}</div>`:'';
    const undertaking=W.paper==='taahud'?'':`<div class="ist-undertaking">${T1('ist_undertaking_pre')} <input class="ist-in ist-in-name" data-h="authorized" value="${E(H.authorized||'')}"> ${T1('ist_undertaking_post')}</div>`;
    const authSig=W.paper==='taahud'?'':`<div class="ist-sig"><div class="ist-sig-lbl">${T1('ist_sig_auth')}</div><input class="ist-in ist-in-name ist-sig-name" data-h="authorized" value="${E(H.authorized||'')}"></div>`;
    const heads=P.cols.map(c=>`<th${c.hand?' class="ist-hcol"':''}>${T1(c.lab)}</th>`).join('');
    const cgroup=P.cols.map(c=>`<col class="c-${c.k}">`).join('');
    const tabs=`<div class="d2-papers">${stpDots()}<span class="spacer"></span>
      ${dlMenu('')}</div>`;
    return `${tabs}<div class="ist-stage"><div class="ist-page${P.land?'':' portrait'}" id="d2-page"><div class="ist-body">
      ${photoBox}${P.logo?`<img class="ist-logo" src="${P.logo}" alt="">`:''}${txt(0)}
      <div class="ist-title">${T1(P.title)}</div>
      ${P.fields.length?`<div class="ist-fields">${P.fields.map(frow).join('')}</div>`:''}
      ${(P.texts||[]).slice(1).map((x,i)=>txt(i+1)).join('')}
      <table class="ist-table ${W.paper}"><colgroup>${cgroup}</colgroup><thead><tr>${heads}</tr></thead><tbody id="d2-tbody"></tbody></table>
      ${undertaking}</div>
      <div class="ist-foot"><div class="ist-sig">${W.paper==='taahud'?'':`<div class="ist-sig-lbl">${T1('ist_sig_mgr')}</div>`}
        <div class="ist-sig-sub">${T1('ist_sig_mgr_title')}</div><div class="ist-sig-sub ist-sig-name-static">${T1(W.paper==='taahud'?'taa_mgr_name':'ist_mgr_name')}</div><div class="ist-sig-sub">${T1('ist_mgr_role')}</div></div>${authSig}</div>
    </div></div>`;
  }

  /* ── the third paper: «كتاب تأييد المحطة» — a LETTER (no roster table) that quotes the roster ───────────────
     STATIC lines = the owner's wording, editable (header keys st_*; cleared → the original returns), except the logo and
     the regional-manager block. DYNAMIC: العدد (typed, mandatory) · التاريخ (today, editable) · {count} {first} {last_no} {last}
     — drawn as locked chips inside the sentence, filled from the roster, saved as tokens in the text. The same strings live
     in the service (lib/station_letter.py DEFAULTS), so a build / «تصدير Word» / print all say the same thing. */
  const ST_DEF={
    st_to1:'الى / وزارة الكهرباء', st_to2:'الشركة العامة  لانتاج الطاقة الكهربائية  /المنطقة الوسطى -مشاريع الإنتاج',
    st_to3:'السادة إدارة مشروع  المنصورية /الدورة المركبة', st_to4:'عنايـــــــــــه السيد مدير المشروع المحترم',
    st_subject:'م/ تأييد', st_greet:'تحيــه وتقديــر وبعــد ...',
    st_body1:'يرجى تفضلكم بتأييد الحاجة لمنتسبي شركة شنغهاي المنفذة للمشروع داخل الموقع البالغ عددهم ({count}) شخص ليتسنى لنا ترويج سمة دخول متعددة لمدة سنة',
    st_body2:'علمآ ان نفاذية عقد مشروع المنصورية /الدورة المركبة تبدأ في 24/9/2025 تاريخ استلام موقع العمل مع إضافة مدة العقد البالغة (840)يوم مع إضافة فترة الضمان والاشراف والتشغيل والصيانة فان العقد يبقى فعالآ لغاية  12/1/2030 استنادآ الى كتاب وزارة الكهرباء المرقم 61062 بتاريخ 30/8/2026 المرفق نسخة منه طيآ .',
    st_close:'مع التقدير ..', st_att_hdr:'المرفقات /',
    st_att1:'استمارة معلومات تبدأ بالتسلسل 1 ({first}) وتنتهي بالتسلسل رقم {last_no} ({last})',
    st_att2:'نسخة من كتاب الشركة العامة لانتاج الطاقة الكهربائية -المنطقة الوسطى -مشاريع الانتاج',
    /* the fourth paper «كتاب العلاقات العامة» (same strings as lib/pr_letter.py DEFAULTS) */
    pr_to1:'الى / وزارة الكهرباء', pr_to2:'قسم العلاقات العامة', pr_greet:'تهديكم شركتنا اطيب التحيات', pr_subject:'م/ سمات دخول',
    pr_body1:'يرجى التفضل بالموافقة على منح سمة دخول ( متعددة لمدة سنة واحدة ) للسادة من منتسبي مجموعة شانغهاي الصينية للكهرباء الى العراق عن طريق سفارتينا في ( عمان - بكين ) المتعاقدة مع وزارتكم والمدرجة تفاصيلهم في الاستمارة المرفقة لغرض التنفيذ والاشراف والمتابعة لتنفيذ مشاريع الدورات المركبة ( المنصورية ) ونخول السيد ( منتظر ليث خليل ) ممثل الشركة بالمتابعة ,علما أن نفاذية العقد تبدأ من تاريخ24/9/2025 تاريخ استلام موقع العمل مع إضافة فترة الضمان والاشراف والتشغيل والصيانة فان العقد يبقى فعالآ لغاية 12/1/2030 استنادآ الى كتاب وزارة الكهرباء المرقم 61062 بتاريخ 30/8/2026 المرفق نسخة منه طيآ .',
    pr_body2:'تتعهد الشركة بتحمل تكاليف السفر للمومأ اليهم وعدم تسرب العمالة خارج نطاق العمل وبمراجعة وزارة العمل والشؤون الاجتماعية وحجرهم في أماكن مخصصة لمدة 14 يوم.',
    pr_close:'مع التقدير ...', pr_att_hdr:'المرفقات /',
    pr_att1:'استمارة معلومات تبدأ بالتسلسل 1 ({first}) وتنتهي بالتسلسل رقم {last_no} ({last})',
    pr_att2:'تعهد الإقامة', pr_att3:'نسخة الجوازات عدد {count}', pr_att4:'مستمسكات المخول', pr_att5:'تاييد مدير الموقع', pr_att6:'نسخة من كتاب الوزارة /نفاذية عقد' };
  /* the relations letter's number = the station letter's + 1, automatic (same rule as lib/pr_letter.py pr_number) */
  const prNo=v=>{ const x=String(v||'').trim(), m=/\d+/.exec(x); return m? x.slice(0,m.index)+String(parseInt(m[0],10)+1)+x.slice(m.index+m[0].length) : ''; };
  const ST_TOK=/\{(count|first|last_no|last)\}/g;
  const stToday=()=>{ const d=new Date(Date.now()+3*3600e3); return d.getUTCDate()+'/'+(d.getUTCMonth()+1)+'/'+d.getUTCFullYear(); };   // Baghdad, d/m/yyyy
  function stFacts(){ const rs=(W?W.rows:[]).filter(r=>r.row_state==='ok'||r.row_state==='review'), nm=r=>String((r&&r.name)||'').trim();
    return {count:rs.length, first:rs.length?nm(rs[0]):'', last:rs.length?nm(rs[rs.length-1]):'', last_no:rs.length}; }
  const stVal=k=>{ const v=W&&W.header[k]; return (v!=null&&String(v).trim()!=='')?String(v):ST_DEF[k]; };
  // The serial line (استمارة معلومات تبدأ بالتسلسل … وتنتهي بالتسلسل … ) : only the lead-in is editable; from «بالتسلسل» to the end is LOCKED
  const LOCK_KEYS={st_att1:1,pr_att1:1}, LOCK_AT='بالتسلسل';
  const lockSuffix=k=>{ const d=ST_DEF[k]; return d.slice(d.indexOf(LOCK_AT)); };
  const lockPrefix=k=>{ const v=stVal(k), i=v.indexOf(LOCK_AT); return i>=0? v.slice(0,i) : ST_DEF[k].slice(0,ST_DEF[k].indexOf(LOCK_AT)); };
  function stTok(src){ const f=stFacts(); let out='', pos=0, m; ST_TOK.lastIndex=0;
    while((m=ST_TOK.exec(src))){ out+=E(src.slice(pos,m.index)); const lat=(m[1]==='first'||m[1]==='last');
      out+=`<span class="st-chip${lat?' lat':''}" contenteditable="false" data-tok="${m[1]}" title="${E(t2('st_auto'))}"><bdi${lat?' dir="ltr"':''}>${E(String(f[m[1]]))}</bdi></span>`; pos=m.index+m[0].length; }
    return out+E(src.slice(pos)); }
  const lockHtml=k=>`<span class="st-lock" contenteditable="false" data-lock="1" title="${E(t2('st_locked'))}">${stTok(lockSuffix(k))}</span>`;
  function stHtml(k){ return LOCK_KEYS[k]? E(lockPrefix(k))+lockHtml(k) : stTok(stVal(k)); }
  // a select-all + delete can take the locked tail with it — put it straight back, caret stays in the lead-in
  function stRelock(el){ const k=el.dataset.st; if(!LOCK_KEYS[k]||el.querySelector('[data-lock]')) return;
    el.insertAdjacentHTML('beforeend',lockHtml(k)); const lk=el.querySelector('[data-lock]'), r=document.createRange(); r.setStartBefore(lk); r.collapse(true); const sel=getSelection(); sel.removeAllRanges(); sel.addRange(r); }
  function stSer(el){ let o=''; const k=el.dataset&&el.dataset.st; const walk=n=>{ n.childNodes.forEach(c=>{
      if(c.nodeType===3) o+=c.nodeValue; else if(c.nodeType===1){ if(c.dataset&&c.dataset.lock&&LOCK_KEYS[k]){ o=o.replace(/\s+$/,'')+' '+lockSuffix(k); }
        else if(c.dataset&&c.dataset.tok) o+='{'+c.dataset.tok+'}'; else if(c.tagName==='BR') o+=' '; else walk(c); } }); };
    walk(el); if(LOCK_KEYS[k]&&!el.querySelector('[data-lock]')) o=o.replace(/\s+$/,'')+' '+lockSuffix(k);
    return o.replace(/\u00a0/g,' ').replace(/\s*\n\s*/g,' '); }
  const stIsBlank=(el,k)=>{ const s=stSer(el).trim(); return !s || (LOCK_KEYS[k] && s===lockSuffix(k).trim()); };
  function stChips(){ const f=stFacts(); document.querySelectorAll('#d2-wiz .st-chip[data-tok]').forEach(c=>{ const b=c.querySelector('bdi'); if(b) b.textContent=String(f[c.dataset.tok]); }); }
  function wizLetter(kind){
    const H=W.header, pr=kind==='pr';
    if(!String(H.st_date||'').trim()&&!H.st_auto&&!(bornW()&&(!STP.done||STP.by.taiid))) H.st_date=stToday();           // «today», filled once; the user may change it (never over a number that came from a stamped letter, nor when that letter is here and its date was not read)
    Object.keys(LOCK_KEYS).forEach(k=>{ if(H[k]!=null&&String(H[k]).trim()!==''&&String(H[k]).indexOf(LOCK_AT)>=0){ const v=String(H[k]), i=v.indexOf(LOCK_AT); H[k]=v.slice(0,i).replace(/\s+$/,'')+' '+lockSuffix(k); } });   // the locked part always = the original wording
    delete H.pr_att3;                                                  // fixed line: always the original wording
    if('pr_date' in H) delete H.pr_date;                               // ONE date for both letters (old folders' separate relations date is dropped)
    const FIXED={pr_att3:1};                                         // whole line locked (the passports count)
    const tx=(k,cls,chips)=>`<div class="ist-tx st-tx${FIXED[k]?' st-fixed':''}${cls?' '+cls:''}" contenteditable="${FIXED[k]?'false':chips?'true':'plaintext-only'}" spellcheck="false" data-st="${k}" title="${E(t2(FIXED[k]?'st_locked':'st_edit'))}">${chips?stHtml(k):E(stVal(k))}</div>`;
    const need=!String(H.st_no||'').trim();
    const meta = pr
      ? `<label class="st-m"><span>العدد</span><input class="ist-in st-in st-auto" id="d2-pr-no" value="${E(prNo(H.st_no))}" readonly tabindex="-1" title="${E(t2('pr_auto_no'))}"></label>
          <label class="st-m st-dm"><span>التاريخ</span><input class="ist-in st-in st-date" id="d2-pr-date" data-sth="st_date" value="${E(H.st_date||'')}" placeholder="${E(t2('date_fmt_ph'))}" autocomplete="off" inputmode="text" dir="ltr" maxlength="30"><span class="st-dtip">${t2('date_fmt')}</span></label>`
      : `<label class="st-m"><span>العدد</span><input class="ist-in st-in${need?' st-need':''}" id="d2-st-no" data-sth="st_no" value="${E(H.st_no||'')}" placeholder="${E(t2('st_need_ph'))}" autocomplete="off" inputmode="text" maxlength="40"></label>
          <label class="st-m st-dm"><span>التاريخ</span><input class="ist-in st-in st-date" id="d2-st-date" data-sth="st_date" value="${E(H.st_date||'')}" placeholder="${E(t2('date_fmt_ph'))}" autocomplete="off" inputmode="text" dir="ltr" maxlength="30"><span class="st-dtip">${t2('date_fmt')}</span></label>`;
    const lines = pr
      ? `${tx('pr_to1','to')}${tx('pr_to2','to')}${tx('pr_greet','to')}
        ${tx('pr_subject','mid')}
        ${tx('pr_body1','body')}${tx('pr_body2','body')}
        ${tx('pr_close','mid')}
        ${tx('pr_att_hdr','att-h')}
        <div class="st-att">${tx('pr_att1','att',1)}</div>
        <div class="st-att">${tx('pr_att2','att')}</div><div class="st-att">${tx('pr_att3','att',1)}</div>
        <div class="st-att">${tx('pr_att4','att')}</div><div class="st-att">${tx('pr_att5','att')}</div><div class="st-att">${tx('pr_att6','att')}</div>`
      : `${tx('st_to1','to')}${tx('st_to2','to')}${tx('st_to3','to')}${tx('st_to4','to')}
        ${tx('st_subject','mid')}${tx('st_greet','')}
        ${tx('st_body1','body',1)}${tx('st_body2','body',1)}
        ${tx('st_close','mid')}
        ${tx('st_att_hdr','att-h')}
        <div class="st-att"><span class="st-dash">-</span>${tx('st_att1','att',1)}</div>
        <div class="st-att"><span class="st-dash">-</span>${tx('st_att2','att small')}</div>`;
    return `<div class="d2-papers"><span class="spacer"></span>
      ${dlMenu(kind)}</div>
      <div class="ist-stage"><div class="ist-page portrait st-page${pr?' pr-page':''}" id="d2-page"><div class="ist-body">
        <img class="ist-logo" src="assets/taahud-logo.jpg" alt="" title="${E(t2('st_locked'))}">
        <div class="st-meta">${meta}</div>
        ${lines}</div>
        <div class="ist-foot st-foot"><div class="ist-sig" title="${E(t2('st_locked'))}"><div class="ist-sig-sub">${T1('ist_sig_mgr_title')}</div><div class="ist-sig-sub ist-sig-name-static">${T1('ist_mgr_name')}</div><div class="ist-sig-sub">${T1('ist_mgr_role')}</div></div></div>
      </div></div>`;
  }
  function wireLetter(){
    const ov=$('#d2-wiz');
    ov.querySelectorAll('[data-sth]').forEach(inp=>inp.addEventListener('input',()=>{ const k=inp.dataset.sth;
      W.header[k]=inp.value;
      if(k==='st_date'){ const bad=!!inp.value.trim()&&!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(inp.value.trim()); inp.classList.toggle('st-bad',bad); }   // gentle nudge only — never blocks
      W.dirty=true; if(inp.id==='d2-st-no') inp.classList.toggle('st-need',!inp.value.trim()); kNext(); }));
    ov.querySelectorAll('.st-date').forEach(inp=>{ const chk=()=>inp.classList.toggle('st-bad',!!inp.value.trim()&&!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(inp.value.trim())); chk();
      inp.addEventListener('blur',()=>{ if(!inp.value.trim()){ inp.value=W.header.st_date=stToday(); W.dirty=true; } chk(); }); });   // emptied → today again
    ov.querySelectorAll('.st-tx[data-st]').forEach(el=>{
      el.addEventListener('input',()=>{ stRelock(el); W.header[el.dataset.st]=stSer(el); W.dirty=true; });
      el.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); el.blur(); } });                 // one paragraph per line: Enter never splits it
      el.addEventListener('paste',e=>{ e.preventDefault(); const t=((e.clipboardData||window.clipboardData).getData('text')||'').replace(/\s*[\r\n]+\s*/g,' '); document.execCommand('insertText',false,t); });
      el.addEventListener('blur',()=>{ if(stIsBlank(el,el.dataset.st)){ delete W.header[el.dataset.st]; el.innerHTML=stHtml(el.dataset.st); } });   // emptied → the original wording returns
    });
    dlWire(f=>exportLetter($('#d2-word').dataset.kind,f));
    ov.scrollTop=0;
  }
  async function exportLetter(kind,fmt){
    if(!W||!W.rows.length){ say(needRowsT()); return; }
    if(fmt==='jpg'&&(!W.id||W.dirty)){ say(t2('jpg_save')); return; }   // the picture comes from the print service = the SAVED folder
    const ov=$('#d2-wiz'), wait=document.createElement('div'); wait.className='ist-wait';
    wait.innerHTML=`<div class="ist-wait-box"><div class="ist-spin"></div><div class="ist-wait-t">${E(t2(fmt==='jpg'?'jpg_wait':'word_wait'))}</div></div>`; ov.appendChild(wait);
    try{
      const {data:{session}}=await sb.auth.getSession(); if(!session) throw new Error(T1('ik_auth'));
      if(fmt==='jpg'){
        const res=await fetch(D2_PRINT+'/print',{method:'POST',headers:{'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},
          body:JSON.stringify({dossier_id:W.id,istimara:0,taahud:0,station:kind==='pr'?0:1,pr:kind==='pr'?1:0,passports:false,cover:false,as:'pdf'})});
        if(!res.ok) throw new Error('http '+res.status);
        say(t2('jpg_done',await savePages(await res.blob(),`${W.name||'folder'} — ${t2(kind==='pr'?'pr_word_fn':'st_word_fn')}`))); return;
      }
      const hd={}; Object.keys(W.header).forEach(k=>{ if(k.indexOf('st_')===0||k.indexOf('pr_')===0) hd[k]=W.header[k]; });   // the relations letter reads the station letter's number/date too
      const names=W.rows.filter(r=>r.row_state==='ok'||r.row_state==='review').map(r=>r.name||'');
      const res=await fetch(D2_SVC+'/letter',{method:'POST',headers:{'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({header:hd,names,kind:kind==='pr'?'pr':'st'})});
      if(!res.ok) throw new Error('http '+res.status);
      const blob=await res.blob(), url=URL.createObjectURL(blob), a=document.createElement('a');
      a.href=url; a.download=`${W.name||'folder'} — ${t2(kind==='pr'?'pr_word_fn':'st_word_fn')}.docx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),4000);
      say(t2('word_done'));
    }catch(e){ console.warn('door2 letter word',e); say(t2('word_fail')); }
    finally{ wait.remove(); }
  }
  /* ── «الاستمارة الصينية» (owner 2026-12-25): what the Chinese side sends beside the passports ─────────────────────────
     Only in a new معاملة's step ②/③. A PASSPORT keeps today's road and its four columns come only from OUR scan. Any other file
     (Excel · Word · a PDF or photo the line says is not a passport) is looked at by an AI in Door 2's own service (/source-list):
     unrelated → one quiet line; their istimara → its people come back in one fixed form, and THIS code matches them and fills
     المهنة · العنوان · المنفذ · بلد الاقامة · هل سبق. No such file → nothing below runs and the folder is exactly as before.
     W.header.src = [{k:key, n:file name, s:reading|used|other|fail, how, r:[people]}] — kept while the folder is a draft, dropped by «حفظ». */
  const SRC_MIME={xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',xlsm:'application/vnd.ms-excel.sheet.macroEnabled.12',xls:'application/vnd.ms-excel',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
  const srcExt=f=>(String((f&&f.name)||'').match(/\.([A-Za-z0-9]+)$/)||[,''])[1].toLowerCase();
  const srcOn=()=>!!W&&!K&&!RO&&!bornW(), isSrc=f=>!!SRC_MIME[srcExt(f)];
  const srcs=()=>(W&&W.header&&W.header.src)||[], srcBusy=()=>srcOn()?srcs().filter(x=>x.s==='reading').length:0;
  function srcHtml(){
    if(!srcOn()||!srcs().length) return '';
    const S=srcs(), by=s=>S.filter(x=>x.s===s), names=l=>E(l.map(x=>x.n).join(' · ')), out=[];
    if(by('reading').length) out.push(`<div class="d2-srcl" title="${names(by('reading'))}"><span class="ist-spin"></span>${t2('src_reading')}</div>`);
    if(by('used').length){ const ok=W.rows.filter(r=>r.row_state==='ok'), full=ok.filter(r=>r._srcM).length, {left}=srcMatch(true);
      out.push(`<div class="d2-srcl ok" title="${names(by('used'))}">✓ ${t2('src_used',full,ok.length)}${by('used').some(x=>x.how==='picture')?' · '+t2('src_pic'):''}</div>`);
      if(left.length) out.push(`<div class="d2-srcl" title="${E(left.map(p=>[p.name,p.passport].filter(Boolean).join(' ')).join(' · '))}">${t2('src_left',left.length)}</div>`); }
    if(by('other').length) out.push(`<div class="d2-srcl" title="${names(by('other'))}">${t2('src_other',by('other').length,`<bdi>${names(by('other').slice(0,2))}</bdi>${by('other').length>2?' …':''}`)}</div>`);
    if(by('fail').length) out.push(`<div class="d2-srcl warn" title="${names(by('fail'))}">${t2('src_fail',by('fail').length)} <button class="d2-srcagain" type="button">${t2('src_again')}</button></div>`);
    return out.join('');
  }
  function srcPaint(){ const el=$('#d2-src-note'); if(!el) return; el.innerHTML=srcHtml();
    const b=el.querySelector('.d2-srcagain'); if(b) b.onclick=()=>srcs().filter(x=>x.s==='fail').forEach(x=>{ x.s='reading'; srcRead(x); }); }
  async function srcAdd(file,name,key){                              // one file that is not a passport → its copy in the folder → the AI's look
    const me=W, e={k:key||null,n:name,s:'reading',ap:[]};         // ap = whose row this file has already written over (see srcFill)
    W.header.src=[...srcs(),e]; W.dirty=true; repaintRow();
    try{
      if(!key){ const h=await sha256(file); if(!h) throw new Error('hash'); const ext=srcExt({name}); key=`${me.id}/src/${h}.${ext}`;
        const {error}=await sb.storage.from('dossiers').upload(key,file,{upsert:true,contentType:SRC_MIME[ext]||file.type||undefined}); if(error) throw error; }
      if(W!==me) return;
      const old=srcs().find(x=>x!==e&&x.k===key&&x.s!=='fail');        // the same file again → no second reading, but it is a new drop: it writes over once more, as the newest
      if(old){ W.header.src=srcs().filter(x=>x!==e&&x!==old).concat(old); if(old.s==='used'){ old.ap=[]; srcMatch(); } repaintRow(); return; }
      W.header.src=srcs().filter(x=>x===e||x.k!==key); e.k=key;
    }catch(err){ console.warn('door2 source',err); e.s='fail'; if(W===me) repaintRow(); return; }
    await srcRead(e);
  }
  async function srcRead(e){
    const me=W; let j=null; srcPaint();
    try{ const {data:{session}}=await sb.auth.getSession(); if(!session||!e.k) throw new Error('auth');
      const r=await fetch(D2_SVC+'/source-list',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({dossier_id:me.id,key:e.k})});
      j=await r.json(); }catch(err){ console.warn('door2 source',err); }
    if(W!==me||!srcs().includes(e)) return;
    const ppl=j&&j.ok&&Array.isArray(j.people)?j.people.filter(p=>p&&typeof p==='object'):null;
    if(ppl&&j.kind==='istimara'&&ppl.length){ e.s='used'; e.how=j.how; e.r=ppl; srcMatch(); }
    else e.s=(ppl||(j&&(j.reason==='open'||j.reason==='type')))?'other':'fail';
    if(e.s==='fail'&&W.step!==2) say(t2('src_fail',srcs().filter(x=>x.s==='fail').length));       // the note itself lives in ② only (owner 2026-12-25)
    W.dirty=true; repaintRow();
  }
  /* THE MATCH — the code's job, never the AI's. The number and the name are judged together, small typos allowed; one side at least must be
     exact. Two people who could fit, or a number and a name that point to different people → nobody is filled and the user decides. */
  /* ⟦FOLDER RULES⟧ — the WhatsApp bot cuts this block out of this very file and RUNS it (bot/folder_rules.py), so a folder sent in the chat is filled
     and judged by the same words. Keep it pure: only W, srcs() and PAPERS() from outside, no screen and no database. */
  const srcNo=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  const srcNm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z]+/g,' ').trim().split(' ').filter(Boolean);
  function srcDist(a,b){ if(Math.abs(a.length-b.length)>2) return 9; let p2=null, p=[...Array(b.length+1).keys()];       // typing slips: a letter added, lost, changed or swapped
    for(let i=1;i<=a.length;i++){ const c=[i]; for(let j=1;j<=b.length;j++){ let v=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));
        if(p2&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) v=Math.min(v,p2[j-2]+1); c.push(v); } p2=p; p=c; } return p[b.length]; }
  function srcName(a,b){ const x=srcNm(a), y=srcNm(b); if(!x.length||!y.length) return 'none';
    const s=l=>[...l].sort().join(''), j=x.join(''), k=y.join(''); if(j===k||s(x)===s(y)) return 'same';
    const slip=Math.max(1,Math.min(2,Math.floor(Math.min(j.length,k.length)/6)));
    if(Math.min(srcDist(j,k),srcDist(s(x),s(y)))<=slip) return 'close';
    return x.some(t=>t.length>1&&y.includes(t))?'part':'differ'; }
  function srcFit(p,r){ const a=srcNo(p.passport), b=srcNo(r.passport_no), n=srcName(p.name,r.name);
    if(a&&b){ if(a===b) return n==='differ'?0:3; return a.length>=7&&b.length>=7&&srcDist(a,b)<=1&&n==='same'?2:0; }
    return !a&&b&&n==='same'?2:0; }
  function srcMatch(dry){
    const ppl=[], from=[], IDK=['name','passport']; srcs().filter(x=>x.s==='used').forEach((x,xi)=>(x.r||[]).forEach(p=>{               // the same person said twice is one person: one number and a name that agrees; without numbers, one exact name in two files
      const no=srcNo(p.passport), i=ppl.findIndex((y,k)=>{ const m=srcNo(y.passport), n=srcName(y.name,p.name); return no?m===no&&n!=='differ':!m&&n==='same'&&from[k]!==xi; });
      const at=i>=0?i:ppl.push({_by:{},_src:[]})-1; if(i<0) from.push(xi);
      Object.keys(p).forEach(k=>{ if(p[k]&&(!ppl[at][k]||!IDK.includes(k))){ ppl[at][k]=p[k]; ppl[at]._by[k]=x; } }); if(!ppl[at]._src.includes(x)) ppl[at]._src.push(x); }));      // two files disagree → the newest drop
    const rows=ppl.length?W.rows.filter(r=>r.row_state==='ok'):[], fit=ppl.map(p=>rows.map(r=>srcFit(p,r))), taken=new Set(), ord=new Map();
    rows.forEach((r,j)=>{ const col=fit.map(l=>l[j]), best=Math.max(0,...col), at=col.map((v,i)=>v===best?i:-1).filter(i=>i>=0);
      const i=best&&at.length===1?at[0]:-1, m=i>=0&&fit[i].filter(v=>v>=best).length===1?ppl[i]:null;
      col.forEach((v,x)=>{ if(v&&(m?x===i:true)) taken.add(x); });
      if(!dry){ r._srcM=!!m; if(m){ srcFill(r,m); ord.set(r,i); } } });
    // owner 2026-12-30: ONE istimara of theirs that holds everyone → the rows take its order, line by line; otherwise the order stays as it came
    // (the passport files, lowest name to highest: the chat sorts them, the wizard keeps the drop)
    const one=!dry&&rows.length&&ord.size===rows.length?srcs().filter(x=>x.s==='used').find(x=>rows.every(r=>ppl[ord.get(r)]._src.includes(x))):null;
    if(one){ const line=m=>one.r.findIndex(p=>{ const a=srcNo(p.passport), b=srcNo(m.passport); return a&&b?a===b:srcName(p.name,m.name)==='same'; });
      const pos=new Map(W.rows.map((r,k)=>[r,k])), key=r=>ord.has(r)?line(ppl[ord.get(r)]):1e6+pos.get(r); W.rows.sort((a,b)=>key(a)-key(b)||pos.get(a)-pos.get(b)); }
    return {left:ppl.filter((p,i)=>!taken.has(i))};
  }
  // Owner 2026-12-26: dropping their istimara WRITES OVER whatever stands in a matched person's five columns — typed or ours — wherever it gives a
  // value; where it gives none, what is there stays. Once per file and person: a cell the user corrects AFTER the drop is his, also when the draft is reopened.
  function srcFill(r,m){
    r.hand=r.hand||{}; r._pre=r._pre||{};
    const ids=[r.person_id,srcNo(r.passport_no)].filter(Boolean), fresh=f=>{ const x=m._by[f]; return !!(x&&x.ap&&!ids.some(i=>x.ap.includes(i))); };
    [['profession','profession'],['addr_iraq','address'],['border','border'],['res_country','res_country']].forEach(([k,f])=>{
      const v=String(m[f]||'').trim(); if(!v) return;
      if(fresh(f)||!(k in r.hand)||r._pre[k]){ r.hand[k]=v; r._pre[k]=1; } });
    r._srcV=(m.visited==='نعم'||m.visited==='كلا')?m.visited:null;     // theirs, if it says; else ours (facts)
    if(r._srcV&&(fresh('visited')||!r.hand.visited||r._pre.visited)){ r.hand.visited=r._srcV; r._pre.visited=1; }
    m._src.forEach(x=>{ if(x.ap) ids.forEach(i=>{ if(!x.ap.includes(i)) x.ap.push(i); }); });
  }
  const handVal=(r,k)=>(r.hand&&r.hand[k])||W.hand[k]||'';      // row override → folder value → empty
  const badRows=()=>W.rows.filter(r=>r.row_state==='review'||r.row_state==='refused');
  const rowNeeds=r=>PAPERS()?PAPERS().istimara.cols.filter(c=>c.k!=='_ser'&&!String((c.hand?handVal(r,c.k):r[c.k])||'').trim()):[];
  const emptyRows=()=>W.rows.filter(r=>r.row_state==='ok'&&rowNeeds(r).length);
  const noStNo=()=>!String(W.header.st_no||'').trim();
  /* ⟦/FOLDER RULES⟧ */
  // «حفظ» waits until every row of the استمارة is filled (owner 2026-12-25) — the same guiding way as العدد, in the WhatsApp wizard too (2026-12-26).
  // Papers born from a stamped copy keep their own rules; a finished folder opened and closed unchanged is never asked.
  function gateEmpty(){
    if(RO||bornW()||(W.status==='saved'&&W._fp0&&fingerprint()===W._fp0)) return false;
    const n=emptyRows().length; if(!n) return false;
    say(t2('gate_empty',n)); W._need=true; if(stpHas('istimara')){ W._sv=W._sv||{}; W._sv.istimara='orig'; } W.paper='istimara'; W.step=3; wizPaint();
    const c=document.querySelector('#d2-tbody .d2-needc'); if(c){ c.scrollIntoView({block:'center',inline:'center'}); c.focus({preventScroll:true}); }
    return true; }
  const needCls=v=>W._need&&!String(v||'').trim()?' d2-needc':'';
  function needMark(inp){ if(!W._need) return; const e=!inp.value.trim(); inp.classList.toggle('d2-needc',e);
    const tr=inp.closest('tr'); if(tr) tr.classList.toggle('d2-needr',!!tr.querySelector('.d2-needc')); }
  function renderRows(){
    if(!W) return; const tb=$('#d2-tbody'); if(!tb){ if(W.step===5||W.step===6) stChips(); return; }
    const P=PAPERS()[W.paper], COLS=P.cols, N=COLS.length;
    tb.innerHTML=W.rows.map((r,i)=>{
      const x=(K||RO||bornW())?'':`<button class="d2-x" data-rm="${i}" type="button" title="${E(t2('rm'))}">✕</button>`;
      // a row still travelling the line: the same stage text the drop box shows
      if(r._status==='uploading'||r._status==='processing'||r._status==='committing')
        return `<tr class="ist-row-busy d2-bad"><td class="d2-ser"><span>${i+1}</span>${x}</td><td colspan="${N-1}">${E(has('istRowStatusTxt')?istRowStatusTxt(r):'…')} <small class="d2-fn">${E((r._file&&r._file.name)||'')}</small></td></tr>`;
      if(r.row_state==='refused')
        return `<tr class="ist-row-err d2-bad"><td class="d2-ser"><span>${i+1}</span>${x}</td><td colspan="${N-1}">✕ ${E(r._err||t2('refused'))} <small class="d2-fn">${E((r._file&&r._file.name)||r.name||'')}</small></td></tr>`;
      const bad=r.row_state==='review';
      const badge=bad?` <button class="ist-review" data-rv="${i}" type="button" title="${E(T1('rv_ask'))}">⚑ ${E(T1('ik_review'))}</button>`:'';
      const cell=c=>{
        if(c.hand){ const own=!!(r.hand&&r.hand[c.k]), v=handVal(r,c.k), pre=(r._pre&&r._pre[c.k])||(!own&&!!W.hand[c.k]);
          return `<td class="ist-hcell"><input class="ist-hin${pre?' ist-pre':''}${needCls(v)}" data-ri="${i}" data-rk="${c.k}" value="${E(v)}" placeholder=""><button class="ist-handle" data-pick="${c.k}" data-ri="${i}" tabindex="-1" type="button"></button></td>`; }
        // EVERY passport column is editable here (a wrong letter gets the paper refused at the counter);
        // it edits the folder's roster only — the registry is never written from this table.
        if(c.k==='_ser'){
          // a weak/missing portrait (after a build) or an attached one → a small picture mark; click = attach a portrait for this row
          const weakRow=W.build&&W.build.state==='done'&&((W.build.weak||[]).includes(i+1)||(W.build.missing||[]).includes(i+1));
          const ph=r.portrait_src?`<button class="d2-ph has" data-ph="${i}" type="button" title="${E(t2('ph_has'))}">◉</button>`:weakRow?`<button class="d2-ph" data-ph="${i}" type="button" title="${E(t2('ph_tip'))}">◎</button>`:'';
          return `<td class="d2-ser"><span>${i+1}</span>${ph}${x}</td>`; }
        const ph=k=>` class="ist-ein${bad?'':needCls(r[k])}"`;   // a flagged cell is simply BLANK (owner: no note in the cell) until the reviewer types it
        if(c.k==='nationality') return `<td class="ist-ecell"><input${ph('nationality')} data-ri="${i}" data-rk="nationality" value="${E(r.nationality?TV(r.nationality):'')}"></td>`;
        if(c.k==='passport_expiry') return `<td class="ist-ecell"><input${ph('passport_expiry')} data-ri="${i}" data-rk="passport_expiry" value="${E(fmtD(r.passport_expiry)||'')}"></td>`;
        // the name cell is a flex row: the input takes the width, the ⚑ sits at the cell's END — the same spot on every row
        if(c.k==='name') return `<td class="ist-ecell d2-namecell"><input${ph('name')} data-ri="${i}" data-rk="name" value="${E(r.name||'')}">${badge}</td>`;
        return `<td class="ist-ecell"><input${ph(c.k)} data-ri="${i}" data-rk="${c.k}" value="${E(r[c.k]||'')}"></td>`; };
      return `<tr class="${bad?'d2-bad d2-review':W._need&&rowNeeds(r).length?'d2-needr':''}${isMarked(r)?' d2-hl':''}">${COLS.map(cell).join('')}</tr>`;
    }).join('')+((K||RO||bornW())?'':`<tr class="ist-addrow"><td colspan="${N}" class="ist-drop slim" id="d2-drop">＋ ${E(T1('ist_add_more'))}</td></tr>`);
    tb.querySelectorAll('.ist-hin').forEach(inp=>inp.oninput=()=>{ const r=W.rows[+inp.dataset.ri]; if(!r) return; r.hand=r.hand||{}; r.hand[inp.dataset.rk]=inp.value; if(r._pre) delete r._pre[inp.dataset.rk]; inp.classList.remove('ist-pre'); needMark(inp); W.dirty=true; kNext(); });
    tb.querySelectorAll('.ist-ein').forEach(inp=>inp.oninput=()=>{ const r=W.rows[+inp.dataset.ri]; if(r){ r[inp.dataset.rk]=inp.value; needMark(inp); W.dirty=true; kNext(); } });
    tb.querySelectorAll('.ist-handle').forEach(b=>b.onclick=e=>{ e.stopPropagation(); cellMenu(b); });
    tb.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>removeRow(+b.dataset.rm));
    tb.querySelectorAll('[data-rv]').forEach(b=>b.onclick=()=>openReview(+b.dataset.rv));
    tb.querySelectorAll('[data-ph]').forEach(b=>b.onclick=()=>attachPortrait(+b.dataset.ph));
    // «＋ أضِف موظفين»: the same question as Door 1 — from the device or from the registry; a drop = the device
    const dz=$('#d2-drop'); if(dz){
      dz.onclick=chooseSource;
      dz.ondragover=e=>{ e.preventDefault(); dz.classList.add('over'); }; dz.ondragleave=()=>dz.classList.remove('over');
      dz.ondrop=async e=>{ e.preventDefault(); dz.classList.remove('over'); const fs=await filesFromDrop(e.dataTransfer); if(fs.length) addFromDevice(fs); };
    }
    if(RO) roLock();
  }
  // Door 2's copy of Door 1's source question (same classes → same look), hosted in the wizard
  function chooseSource(){
    let o=$('#d2-src'); if(!o){ o=document.createElement('div'); o.id='d2-src'; $('#d2-wiz').appendChild(o); }
    o.innerHTML=`<div class="ist-src-box" role="dialog" aria-label="${E(t2('src_q'))}">
      <div class="ist-src-q">${E(t2('src_q'))}</div>
      <div class="ist-src-opts">
        <button class="ist-src-opt" data-src="pc" type="button"><span class="ist-src-ic">⬆</span><b>${E(t2('src_pc'))}</b></button>
        <button class="ist-src-opt" data-src="reg" type="button"><span class="ist-src-ic">⌕</span><b>${E(t2('src_reg'))}</b></button>
      </div></div>`;
    const close=()=>{ o.classList.remove('on'); document.removeEventListener('keydown',onKey); };
    const onKey=e=>{ if(e.key==='Escape'){ e.stopPropagation(); close(); } };
    o.onclick=e=>{ const b=e.target.closest('[data-src]');
      if(b){ close(); if(b.dataset.src==='pc') pickDevice(false); else pickRegistry(); return; }
      if(!e.target.closest('.ist-src-box')) close(); };
    document.addEventListener('keydown',onKey);
    o.classList.add('on'); const first=o.querySelector('[data-src="pc"]'); if(first) first.focus();
  }
  // a portrait the user attaches for ONE row → Door 2's bucket (<id>/src/portrait-NN-…), used by the next build
  function attachPortrait(i){
    const row=W&&W.rows[i]; if(!row) return;
    const inp=document.createElement('input'); inp.type='file'; inp.accept='image/*';
    inp.onchange=async()=>{ const f=inp.files&&inp.files[0]; if(!f) return;
      try{ if(!W.id){ await wizSave('draft',true); if(!W.id) return; }
        const ext=(f.name.match(/\.(jpe?g|png|webp)$/i)||[,'jpg'])[1].toLowerCase();
        const key=`${W.id}/src/portrait-${String(i+1).padStart(2,'0')}-${Date.now().toString(36)}.${ext}`;
        const {error}=await sb.storage.from('dossiers').upload(key, f, {upsert:true, contentType:f.type||undefined}); if(error) throw error;
        row.portrait_src=key; W.dirty=true; renderRows(); say(t2('ph_set'));
      }catch(e){ say((e&&e.message)||String(e)); } };
    inp.click();
  }
  function cellMenu(btn){
    document.querySelectorAll('.ist-menu').forEach(m=>m.remove());
    const k=btn.dataset.pick, ri=btn.dataset.ri, isRow=ri!==undefined&&ri!=='', list=defs(k,W.paper);
    const m=document.createElement('div'); m.className='ist-menu';
    m.innerHTML=list.map(d=>`<button data-v="${E(d.value)}" type="button"><span>${E(d.value)}</span><em>${d.seen?('×'+d.seen):''}</em></button>`).join('')
      +(isRow?`${list.length?'<div class="ist-mdiv"></div>':''}<button class="ist-mfill" data-fill="1" type="button"><span>⤓ ${E(t2('fill_down'))}</span><em></em></button>`:'');   // same menu as Door 1: the ranked defaults + ⤓ fill-down
    (btn.closest('.ist-hcell')||btn.parentNode).appendChild(m);
    m.querySelectorAll('button').forEach(b=>b.onclick=e=>{ e.stopPropagation(); m.remove();
      if(isRow){ const r=W.rows[+ri]; const cur=r?handVal(r,k):'';
        if(b.dataset.fill){ for(let j=+ri+1;j<W.rows.length;j++){ W.rows[j].hand=W.rows[j].hand||{}; W.rows[j].hand[k]=cur; if(W.rows[j]._pre) delete W.rows[j]._pre[k]; } W.dirty=true; renderRows(); return; }
        if(r){ r.hand=r.hand||{}; r.hand[k]=b.dataset.v; if(r._pre) delete r._pre[k]; } W.dirty=true; renderRows(); }
      else { W.header[k]=b.dataset.v; delete W._pre[k]; document.querySelectorAll('#d2-wiz .ist-in[data-h="'+k+'"]').forEach(o=>{ o.value=b.dataset.v; o.classList.remove('ist-pre'); }); W.dirty=true; } });
    setTimeout(()=>document.addEventListener('click',function off(){ m.remove(); document.removeEventListener('click',off); },{once:true}),0);
  }
  function wireSheet(){
    renderRows();
    const ov=$('#d2-wiz');
    ov.querySelectorAll('.ist-pick').forEach(b=>b.onclick=e=>{ e.stopPropagation(); cellMenu(b); });
    ov.querySelectorAll('.ist-in[data-h]').forEach(inp=>inp.addEventListener('input',()=>{ const k=inp.dataset.h; delete W._pre[k]; inp.classList.remove('ist-pre'); W.header[k]=inp.value; W.dirty=true;
      ov.querySelectorAll('.ist-in[data-h="'+k+'"]').forEach(o=>{ if(o!==inp) o.value=inp.value; }); }));
    ov.querySelectorAll('.ist-tx[data-h]').forEach(el=>el.addEventListener('input',()=>{ W.header[el.dataset.h]=el.textContent; W.dirty=true; }));
    dlWire(exportWord);
    // the photo box: click → pick an image from the device → data URL (the export carries it); ✕ → clear
    const ph=$('#d2-photo'); if(ph&&!RO){
      ph.onclick=e=>{ if(e.target.closest('#d2-ph-x')){ W.photo=null; W.dirty=true; wizPaint(); return; }
        const inp=document.createElement('input'); inp.type='file'; inp.accept='image/*';
        inp.onchange=()=>{ const f=inp.files&&inp.files[0]; if(!f) return; const fr=new FileReader();
          fr.onload=()=>{ W.photo=fr.result; W.dirty=true; wizPaint(); }; fr.readAsDataURL(f); };
        inp.click(); }; }
    ov.scrollTop=0;
  }

  /* ── Word: the existing render line, used as a SERVICE (same row shape as Door 1's export) ── */
  /* «تنزيل» (owner 2026-12-29): one button opens the list — Word (first, the usual) · صورة = one JPG per page, saved as separate pictures
     (no ZIP). Same look as the kiosk's export list. Used by the four papers' steps of the wizard (V2 · V3 · the WhatsApp kiosks). */
  function dlMenu(kind){                                              // a split button (owner 2026-12-29): «Word» downloads at once · the arrow flips and offers «صورة»
    return `<div class="ist-menuwrap d2-dlw"><div class="ist-btn2 ist-exp2 d2-split" id="d2-word"${kind?` data-kind="${kind}"`:''}>`
      +`<button class="d2-main" type="button" data-fmt="docx"><svg viewBox="0 0 24 24" class="ist-bic"><path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14"/></svg><span>Word</span></button>`
      +`<button class="d2-cvb ist-cv" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="${E(t2('dl'))}"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button></div>`
      +`<div class="ist-fmenu hide" role="menu"><button type="button" role="menuitem" data-fmt="jpg"><b>${t2('f_jpg')}</b><span>${t2('f_jpg_s')}</span></button></div></div>`;
  }
  function dlWire(run){
    const sp=$('#d2-word'), mw=sp&&sp.parentNode, m=mw&&mw.querySelector('.ist-fmenu'), cv=sp&&sp.querySelector('.d2-cvb'), main=sp&&sp.querySelector('.d2-main'); if(!m||!cv||!main) return;
    const out=e=>{ if(!mw.contains(e.target)) shut(); };               // a click OUTSIDE closes; the arrow's own click toggles (no close-then-reopen)
    const shut=()=>{ m.classList.add('hide'); mw.classList.remove('open'); cv.setAttribute('aria-expanded','false'); document.removeEventListener('click',out,true); };
    main.onclick=e=>{ e.stopPropagation(); shut(); run('docx'); };
    cv.onclick=e=>{ e.stopPropagation(); if(!m.classList.contains('hide')) return shut(); m.classList.remove('hide'); mw.classList.add('open'); cv.setAttribute('aria-expanded','true'); setTimeout(()=>document.addEventListener('click',out,true),0); };
    m.querySelectorAll('[data-fmt]').forEach(x=>x.onclick=e=>{ e.stopPropagation(); shut(); run(x.dataset.fmt); });
  }
  function saveBlob(blob,name){ const url=URL.createObjectURL(blob), a=document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),8000); }
  async function savePages(blob,base){                               // PDF → one JPG per page, each saved on its own (the browser may ask once to allow several)
    const ps=await pagesAsJpg(blob);
    for(let i=0;i<ps.length;i++){ saveBlob(ps[i],ps.length>1?`${base} — ${i+1}.jpg`:`${base}.jpg`); if(i<ps.length-1) await new Promise(r=>setTimeout(r,350)); }
    return ps.length;
  }
  async function exportWord(fmt){
    if(!W||!W.rows.length){ say(needRowsT()); return; }
    const H=W.header, ov=$('#d2-wiz'), wait=document.createElement('div'); wait.className='ist-wait';
    wait.innerHTML=`<div class="ist-wait-box"><div class="ist-spin"></div><div class="ist-wait-t">${E(t2(fmt==='jpg'?'jpg_wait':'word_wait'))}</div></div>`; ov.appendChild(wait);
    try{
      const rows=W.rows.filter(r=>r.row_state==='ok'||r.row_state==='review');
      const jpg=fmt==='jpg';
      const data={ paper:W.paper, format:jpg?'pdf':'docx', company:H.company||'', company_nat:H.company_nat||'', addr:H.addr||'', purpose:H.purpose||'',
        stay:H.stay||'', visatype:H.visatype||'', authorized:H.authorized||'', project:H.project||'', to_line:H.to_line||'', intro:H.intro||'', body:H.body||'',
        photo:W.paper==='istimara'?(W.photo||''):'',
        rows:rows.map(r=>({ name:r.name||'', nationality:r.nationality?TV(r.nationality):'', passport_no:r.passport_no||'', passport_expiry:fmtD(r.passport_expiry)||'',
          addr_iraq:handVal(r,'addr_iraq'), border:handVal(r,'border'), profession:handVal(r,'profession'), res_country:handVal(r,'res_country'), visited:handVal(r,'visited') })) };
      const {data:ins,error:ie}=await sb.from('istimara_renders').insert({data}).select('id').single(); if(ie||!ins) throw new Error((ie&&ie.message)||'insert');
      if(has('istWake')) istWake(ins.id).catch(()=>{});
      const row=await istAwaitRender(ins.id);
      const {data:sig,error:se}=await sb.storage.from('documents').createSignedUrl(row._key,120); if(se||!sig) throw new Error('sign');
      const blob=await (await fetch(sig.signedUrl)).blob(), base=`${W.name||'folder'} — ${W.paper==='taahud'?'تعهد':'استمارة'}`;
      if(jpg){ say(t2('jpg_done',await savePages(blob,base))); return; }
      saveBlob(blob,base+'.docx');
      say(t2('word_done'));
    }catch(e){ console.warn('door2 word',e); say(t2('word_fail')); }
    finally{ wait.remove(); }
  }

  /* ── Save = Door 2's own RPC, one transaction, serial = position ─────────────────────── */
  // exactly what Save sends — also the folder's fingerprint: a finished folder opened in «تعديل» and saved with
  // nothing changed (same fingerprint as when it opened) is NOT re-saved and NOT rebuilt — the wizard just closes
  function savePayload(status){
    const rows=W.rows.map(r=>({person_id:r.person_id||null, passport_no:r.passport_no||'', name:r.name||'', nationality:r.nationality||'', passport_expiry:r.passport_expiry||'',
      hand:r.hand||{}, row_state:r.row_state||'ok', scan_job_id:r.scan_job_id||null, scan_hash:r.scan_hash||null, src_path:r.src_path||null, portrait_src:r.portrait_src||null,
      passport_jpg:r.passport_jpg||null, portrait_jpg:r.portrait_jpg||null, portrait_tier:r.portrait_tier||null}));
    const header={...W.header, photo:W.photo||''};                   // the folder's picture travels with its header
    const va=status==='saved'||W.status==='saved'?[]:W.rows.filter(r=>r.passport_no&&r._pre&&r._pre.visited&&r.hand&&r.hand.visited).map(r=>r.passport_no);
    if(va.length) header.va=va; else delete header.va;               // a draft remembers whose «visited» is our own answer
    if(status==='saved') delete header.src;                         // their list served its purpose: a finished folder does not keep it
    return {p_name:(!W.name.trim()&&status==='draft'&&W._nameDraft)||W.name, p_header:header, p_hand:W.hand, p_rows:rows};
  }
  const fingerprint=()=>JSON.stringify(savePayload());
  async function wizSave(status,quiet){
    if(!W) return;
    if(status==='saved' && !quiet && W._fp0 && W.status==='saved' && isReady(W) && fingerprint()===W._fp0){
      say(t2('no_change')); await wizCloseNow(); return; }          // nothing changed → no save, no rebuild, the built files stay
    try{
      const {data,error}=await sb.rpc('dossier_save',{p_id:W.id, p_status:status, ...savePayload(status)});
      if(error) throw error;
      W.id=data; W.status=status; W.dirty=false;
      if(!quiet){ say(status==='saved'?t2('saved'):t2('draft_saved'));
        if(status==='saved'){ const id=W.id; if(K){ await kBuildStart(id); await wizCloseNow(); return; } await wizCloseNow(); startBuild(id); } }   // saved → the list shows the spinner at once, then Door 2's service builds
    }catch(e){ console.warn('door2 save',e); const m=(e&&e.message)||String(e), v=m.match(/passport_visa_short:\s*(.*)$/);
      say(v?T1('ist_visa_gate',v[1]):m); }
  }

  /* ── boot ─────────────────────────────────────────────────────────────────────────────── */
  function build(){
    const nav=$('#law-doors'), room=$('#door2'); if(!nav||!room) return false;
    nav.setAttribute('role','tablist');
    nav.innerHTML=`<button class="door on" id="door-1" role="tab" type="button"></button><button class="door" id="door-2" role="tab" type="button"></button>`;
    room.innerHTML=`<div class="d2-head">
        ${barHtml()}
        <button class="d2-add" id="d2-add" type="button"></button></div>
      ${barMore()}
      <div id="d2-list"></div>`;
    $('#door-1').onclick=()=>select('door1'); $('#door-2').onclick=()=>select('door2');
    $('#d2-add').onclick=()=>wizOpen(null);
    barWire(L,'d2-',paintList,paint,document);
    return true;
  }
  /* SEAMLESS SPINNERS — while a folder builds, the list / wizard strip / print button repaint every few seconds and every repaint
     creates a NEW spinner element, which restarts its turn at 0° (a visible hitch). Every spinner is therefore given the phase of
     the shared clock the moment it appears, so a re-created one carries on from exactly where the old one was. */
  function spinPhase(el){ const T=(parseFloat(getComputedStyle(el).animationDuration)||.8)*1000; el.style.animationDelay=(-(performance.now()%T))+'ms'; }
  function watchSpinners(){
    new MutationObserver(ms=>{ for(const m of ms) for(const n of m.addedNodes){ if(n.nodeType!==1) continue;
      if(n.classList&&n.classList.contains('ist-spin')) spinPhase(n); if(n.querySelectorAll) n.querySelectorAll('.ist-spin').forEach(spinPhase); } })
      .observe(document.body,{childList:true,subtree:true}); }
  /* ── KIOSK: the done screen — the folder is built here, then downloaded / printed from here (nothing is sent to the chat) ── */
  const KD={id:null, st:null, tm:null, dl:false, fail:false};
  async function kBuildStart(id){
    KD.id=id; KD.st='queued'; KD.dl=false; KD.fail=false;     // the bot marks the folder «queued» BEFORE it answers, so the first poll never sees the old build
    try{ const r=await fetch(D2_SVC+'/build',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({dossier_id:id})});
         if(!r.ok) throw new Error('http '+r.status); }
    catch(e){ console.warn('door2 kiosk build',e); KD.st='error'; KD.fail=true; kPaint(); }
  }
  async function kPoll(){
    clearTimeout(KD.tm); if(!KD.id) return;
    if(KD.fail){ KD.st='error'; kPaint(); return; }
    try{ const {data,error}=await sb.from('legal_dossiers').select('dossier_id,name,status,files,build').eq('dossier_id',KD.id).single(); if(error) throw error;
      const b=(data&&data.build)||{}; KD.name=data&&data.name; KD.st=isReady(data)?'done':(b.state==='error'?'error':(b.state||KD.st||'queued')); }
    catch(e){ console.warn('door2 kiosk poll',e); }
    kPaint(); if(KD.st!=='done'&&KD.st!=='error') KD.tm=setTimeout(kPoll,3000);
  }
  function kDone(id){ KD.id=id; let ov=$('#d2-kd'); if(!ov){ ov=document.createElement('div'); ov.id='d2-kd'; document.body.appendChild(ov); }
    ov.classList.add('on'); document.body.style.overflow='hidden'; kPaint(); kPoll(); }
  function kPaint(){
    const ov=$('#d2-kd'); if(!ov||!ov.classList.contains('on')) return;
    const st=KD.st, done=st==='done', err=st==='error', open=ov.querySelector('.d2-pu.is-open');
    if(done&&open) return;                    // never repaint under an open print drawer (its numbers are being typed)
    const card=done?`<div class="d2-kd-ok">✓</div><div class="d2-kd-t">${t2('kd_done')}</div><div class="d2-kd-s">${t2('kd_done_s')}</div>
        <div class="d2-kd-acts"><button class="d2-nav primary d2-kd-dl" id="d2-kd-dl" type="button"${KD.dl?' disabled':''}><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14"/></svg><span>${KD.dl?t2('kd_dl_done'):t2('kd_dl')}</span></button>${pUnit('drop',KD.id)}</div>`
      : err?`<div class="d2-kd-bad">!</div><div class="d2-kd-t">${t2('kd_err')}</div><div class="d2-kd-acts"><button class="d2-nav primary" id="d2-kd-retry" type="button">${t2('kd_retry')}</button></div>`
      : `<div class="ist-spin d2-kd-spin"></div><div class="d2-kd-t">${t2('kd_building')}</div><div class="d2-kd-s">${t2('kd_building_s')}</div>`;
    ov.innerHTML=`<div class="ist-wrap d2-wrap"><div class="ist-bar d2-bar"><div class="ist-t">${ICON_FOLDER}<span class="ist-tnm">${E(KD.name||'')}</span></div></div>
      <div class="d2-kd-body"><div class="d2-kd-card">${card}</div></div></div>`;   // no «تعديل الأوراق»: a saved folder is never edited (owner 2026-12-28)
    const dl=$('#d2-kd-dl'); if(dl) dl.onclick=async()=>{ if(KD.dl) return; busyBtn(dl,true);
      try{ await K.download(); KD.dl=true; }catch(e){ say((e&&e.message)||String(e)); } finally{ kPaint(); } };
    const rt=$('#d2-kd-retry'); if(rt) rt.onclick=()=>{ kBuildStart(KD.id); kPoll(); };
    const ed=$('#d2-kd-edit'); if(ed) ed.onclick=async()=>{ clearTimeout(KD.tm); busyBtn(ed,true); const id=KD.id;
      await wizOpen(id); if(W){ ov.classList.remove('on'); ov.innerHTML=''; } else busyBtn(ed,false,t2('kd_edit')); };
    if(done) wirePrintAll();
  }
  function kioskInit(){
    watchSpinners();
    new MutationObserver(()=>{ paint(); kPaint(); }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    Promise.resolve(K.ready).then(()=>wizOpen(K.id)).then(()=>{ if(!(W&&W.status==='draft')) return;
      if(KE()){ W._gap=true; const subj=String(W.header.email_subject||'').trim().slice(0,80)||'—';     // the email folder: V3's review, step for step (fdPaint «data-go»)
        if(W.name.trim()===subj||W.name.trim()==='—'){ W._nameDraft=W.name; W.name=''; }
        if(!W.rows.length){ W.step=2; wizPaint(); } else if(!W.name.trim()){ W.step=1; wizPaint(); } else gateStop(); return; }
      if(W.rows.length) gateStop(); }).catch(()=>{});   // the link is sent for a gap: stand on it at once
  }
  /* ── the EMPLOYEE CARD's folders (V3 plan, step 1) ──────────────────────────────────────────────
     The registry's employee card (#detail, painted by app.js renderDetail) gains ONE card: the Door 2
     folders this person is in. Tap a folder = open it exactly as the folders list does (built →
     Contents, otherwise → the wizard). app.js is NOT touched: renderDetail rewrites #detail's innerHTML,
     so an observer on #detail adds the card after each paint (and again when the language flips).
     Reads only — legal_dossier_members.person_id → legal_dossiers, archived hidden — no lock, no write.
     No folder → no card at all (nothing new on the screen for most people). */
  const PC={pid:null, want:null, rows:[], open:false};
  const pcHolds=()=>!!document.querySelector('#detail.on');   // the card is still open under Door 2 → keep the page locked
  const curPid=()=>{ try{ const p=has('CURRENT_P')?(0,eval)('CURRENT_P'):null; return (p&&p.person_id)||null; }catch(_){ return null; } };
  async function pcLoad(pid){
    try{
      const a=await sb.from('legal_dossier_members').select('dossier_id').eq('person_id',pid);
      if(a.error) throw a.error;
      const ids=[...new Set((a.data||[]).map(r=>r.dossier_id))];
      let rows=[];
      if(ids.length){
        const b=await sb.from('legal_dossiers').select('dossier_id,name,status,files,build,saved_at,updated_at').in('dossier_id',ids).is('archived_at',null);
        if(b.error) throw b.error;
        rows=(b.data||[]).sort((x,y)=>String(y.saved_at||y.updated_at||'').localeCompare(String(x.saved_at||x.updated_at||'')));   // newest first, like the list
      }
      if(PC.want!==pid) return;                                   // another employee was opened meanwhile
      PC.pid=pid; PC.rows=rows; pcSync();
    }catch(e){ console.warn('door2 employee folders',e); if(PC.want===pid) PC.want=null; }
  }
  function pcSync(){
    const det=$('#detail'); if(!det||!det.classList.contains('on')||!has('sb')) return;
    const sheet=det.querySelector('.d-sheet'), pid=curPid(); if(!sheet||!pid) return;
    if(PC.pid!==pid){ if(PC.want!==pid){ PC.want=pid; pcLoad(pid); } return; }
    if(sheet.querySelector('.d2-efcard')||!PC.rows.length) return;
    const el=document.createElement('div'); el.className='doc d2-efcard';
    el.innerHTML=`<div class="doc-h"><span class="doc-t">${ICON_FOLDER}<span>${E(t2('door2'))}</span></span></div>`
      +PC.rows.map(d=>`<button type="button" class="d2-efrow" data-pc="${d.dossier_id}" title="${E(t2('open'))}"><span class="d2-efnm">${NM(d.name||'—')}</span><span class="d2-efgo" aria-hidden="true">›</span></button>`).join('');
    sheet.insertBefore(el, sheet.querySelector('.hx-card'));      // after the legal card, before the history cards
    el.querySelectorAll('[data-pc]').forEach(b=>b.onclick=()=>{ const d=PC.rows.find(x=>x.dossier_id===+b.dataset.pc); if(!d) return;
      if(isReady(d)) viewOpen(d.dossier_id); else wizOpen(d.dossier_id); });
  }
  function cardInit(){
    const det=$('#detail'); if(!det) return;
    new MutationObserver(()=>{ const now=det.classList.contains('on');
      if(now&&!PC.open){ PC.pid=null; PC.want=null; }            // a fresh open reads the folders again (one may have just been added)
      PC.open=now; pcSync(); }).observe(det,{childList:true,attributes:true,attributeFilter:['class']});
    new MutationObserver(()=>{ const c=$('#detail .d2-efcard'); if(c) c.remove(); pcSync(); }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    // Escape on a folder opened OVER the card must close that folder only. app.js's Escape handler sits on
    // document BEFORE Door 2's and would close the card underneath too — so take the key one step earlier
    // (window, capture) and close Door 2's top layer here. Only while the card is open; every other path is as before.
    window.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||!pcHolds()) return;
      if(V){ e.stopPropagation(); if(LB) lbClose(); else viewClose(); return; }
      if(!W||document.querySelector('#istpick.on,#ikreview.on')) return;   // the app's own pop-ups keep their own Escape
      e.stopPropagation(); const src=$('#d2-src.on'); if(src) src.classList.remove('on'); else wizClose();
    },true);
  }
  /* ── STAMPED PAPERS (owner 2026-12-20 · plan V2.0/_guide/STAMPED-PAPERS-PLAN.md) ─────────────────────────────────────
     A paper the ministry stamped comes back through the ONE pump door («إضافة»). The database (schema-stamped-papers.sql,
     trigger on scan_jobs → dossier_take_paper) finds its folder with Door 1's own method — both ends agree + the passports
     overlap + the count — and keeps it in legal_dossier_papers: 'stamped' (the folder's stamped copy) or 'review' (a 3rd
     copy · several identical folders · a partial match). Here, read-only, are only its FACE and the review's answer:
       · ③ ④: two small dots — الأصل (the built paper, today's page, untouched) · المختوم (the scan, a «مختوم» stamp on it)
       · the منح (the 5th paper, pumped only): its own page after ⑥, shown only when the folder has it
       · the review: one case at a time; the answer goes to dossier_paper_decide (the database decides, never this page)
     Everything here is OFF while app_settings.stamped_mode ≠ 'on' (the switch): nothing is read, nothing is drawn.
     Save · build · ZIP are not touched. */
  const SPT={ar:{not_yet:'لم يصل مختومًا بعد',orig:'الأصل',stamp:'المختوم',mark:'مختوم',got:l=>`وصل ${l.join(' و')} فقط`,g_manh:'كتاب منح سمة الدخول',manh:'منح سمة الدخول',istimara:'الاستمارة',taahud:'التعهد',taiid:'كتاب تأييد المحطة',alaqat:'كتاب العلاقات العامة',
      loading:'… جاري فتح النسخة المختومة',nofile:'تعذّر فتح هذه النسخة',stamped_set:'الأوراق المختومة',view:'عرض',
      rv_chip:n=>`⚑ أوراق مختومة للمراجعة (${n})`,rv_t:'مراجعة ورقة مختومة',rv_of:(i,n)=>`${i} من ${n}`,
      rv_third:(t,f)=>`أُدخلت ${t} للمجلد «${f}» مرتين. أيّ النسختين هي المختومة؟`,
      ch_one:t=>`هذه النسخة من ${t} تشبه هذا المجلد، هل هي له؟`,ch_many:t=>`هذه النسخة من ${t} تشبه أكثر من مجلد، لأيّها هي؟`,ch_h1:'تشبه هذا المجلد، هل هي له؟',ch_hn:'تشبه أكثر من مجلد، لأيّها هي؟',
      ch_add:'إضافة إلى هذا المجلد',ch_new:'فتح مجلد جديد',ms_no:n=>`الناقص رقم ${n}`,ms_p:'رقم الجواز',ms_registry:'من السجل',ms_paper:'من ورقة أخرى لهم',ms_ask:'اكتب رقم الجواز، أو اتركه لتكمله لاحقًا',ms_dup:'هذا الجواز موجود في الورقة',ms_bad:'رقم الجواز غير مكتمل',ms_in:n=>`✓ في السجل: ${n}`,ms_left:n=>`لم يُضَف رقم ${n}، أكمله من المجلد`,bl_gap:(p,f,k)=>`المنح يذكر ${p} موظفًا والمجلد فيه ${f}: أضف ${k}`,bl_no:i=>`الناقص ${i}`,bl_s:'التسلسل',bl_n:'الاسم',bl_p:'رقم الجواز',bl_need:'اكتب التسلسل والاسم ورقم الجواز',bl_sbad:n=>`التسلسل من 1 إلى ${n}`,bl_sdup:'هذا التسلسل مكرر',bl_pdup:'هذا الجواز موجود في المجلد',ist_t:'استمارة المجلد',ta_t:'تعهد المجلد',ch_rest:n=>`مجلدات أخرى تشبهها (${n})`,
      rv_cur:'النسخة الأولى التي أُدخلت',rv_new:'النسخة الثانية (الآن)',rv_this:'هذه هي المختومة',rv_none:'ولا واحدة منها مختومة',
      rv_newf:'مجلد جديد لها',rv_done:'تمّت المراجعة',
      rv_ends:'الأول والأخير متطابقان',rv_end1:'طرف واحد متطابق',rv_cnt:(a,b)=>`العدد ${a} / ${b}`,rv_ov:p=>`${p}% من الجوازات`,
      rv_close:'إغلاق',members:n=>`${n} موظف`,saved_new:'أُنشئ مجلد جديد لها',kept:'بقي كل شيء كما هو',
      rv_nomatch:t=>`لم يُعثر على مجلد لهذه النسخة من ${t}. إن حُفظ مجلدها بعد إدخالها فاضغط «أعد البحث»، وإلا افتح لها مجلدًا جديدًا.`,
      rv_retry:'أعد البحث',rv_aside:'ضعها جانبًا',rv_stillno:'ما زال لا يوجد مجلد مطابق — تبقى في المراجعة',rv_found:'وُجد مجلدها ✓',
      rv_num_ok:'العدد والتاريخ مطابقان',rv_num_bad:'العدد أو التاريخ مختلف',
      unknown:'ورقة غير معروفة',passport:'جواز سفر',visa:'سمة دخول (فيزا)',uncl:'التسلسل غير واضح',m_no:'رقم المنح',m_dt:'تاريخ المنح',l_no:'العدد',l_dt:'التاريخ',
      pg_hole:(a,b)=>`⚠ الورقة ناقصة: الصفحة التي فيها التسلسل ${a}–${b} غير موجودة. أرسلها لتكتمل.`,ty_q:'لم نتمكن من معرفة نوع الورقة. ما هي؟',ty_ask:'ما نوع هذه الورقة؟',ty_guess:t=>`نظنّها ${t}. هل هذا صحيح؟`,ty_two:(a,b)=>`هل هي ${a} أم ${b}؟`,ty_yes:'نعم، صحيح',ty_no:'لا، نوع آخر',ty_else:'نوع آخر',ty_none:'ليست من هذه',ty_back:'رجوع',
      more:'عرض المزيد',less:'إخفاء',ed_link:'القراءة غير صحيحة؟',ed_q:'صحّح ما يلزم ثم أكّد',g_type:'النوع',unread:'غير واضح',f_fail:'تعذّر البحث عن مجلدها، حاول مرة أخرى',f_now:'وُجد مجلد يشبهها الآن، يرجى اختياره',to_new:(a,b)=>`فُتح مجلد جديد: التسلسل ${a} – ${b}`,to_old:n=>`أُضيفت إلى المجلد: ${n}`,s_bad:(b,a)=>`الرقم الأخير (${b}) أصغر من الأول (${a})`,
      rt_old:'مجلد موجود',rt_pick:'اختر المجلد',rt_chg:'تغيير',rt_more:'الخيار الآخر',pk_t:'اختر المجلد القانوني',pk_near:'الأقرب إلى هذه الورقة',pk_all:'كل المجلدات',pk_none:'لا مجلدات بعد',as_q:'ورقة لا تخصّ أيّ مجلد؟',
      w_fit:x=>`لا تطابق هذا المجلد تمامًا: ${x}`,w_ends0:'الأول والأخير مختلفان',w_ends1:'أحد الاسمين (الأول أو الأخير) مختلف',w_cnt:(a,b)=>`العدد في الورقة ${a} وفي المجلد ${b}`,w_unread:'التسلسل غير مكتمل، تأكّد أنه المجلد الصحيح',w_new:'يوجد مجلد يشبهها، تأكّد قبل فتح مجلد جديد',w_like:n=>n===1?'يوجد مجلد يشبهها، تأكّد منه':'يوجد أكثر من مجلد يشبهها',
      ty_wait:'… تُقرأ الورقة من جديد',ty_fail:'تعذّرت القراءة، حاول مرة أخرى',ty_people:t=>`قُرئت كـ${t}، وستجدها مع الجوازات والسمات`,
      fi_q:'التسلسل غير واضح، يرجى كتابته',fi_no:'العدد غير واضح، يرجى كتابته',fi_both:'التسلسل والعدد غير واضحين، يرجى كتابتهما',fi_empty:t=>`لم نجد في هذه الصورة بيانات ${t}. يرجى كتابة التسلسل.`,
      ser:'التسلسل',first:'الأول',last:'الأخير',s_no:'الرقم',s_nm:'الاسم',also:v=>`قُرئ أيضًا: ${v}`,
      
      mh_q:'اكتب رقم المنح وتاريخه',mh_f:'مجلدها',mh_go:'تأكيد',mh_dph:'يوم/شهر/سنة',mh_dbad:'اكتب التاريخ هكذا: 25/12/2026',mh_need:'اكتب التسلسل كاملًا لفتح مجلد جديد',
      rv_draft:(t,f)=>`لم يُعثر على مجلد محفوظ لهذه النسخة من ${t}، لكن المجلد غير المحفوظ «${f}» يشبهها. احفظه ثم اضغط «أعد البحث»، أو افتح لها مجلدًا جديدًا.`,rv_want:(a,b)=>`العدد ${a} والمتوقع ${b}`,rv_dbad:'التاريخ مختلف'},
    en:{not_yet:'Not received stamped yet',orig:'Original',stamp:'Stamped',mark:'STAMPED',got:l=>`Only ${l.join(' and ')} arrived`,g_manh:'the entry-visa grant',manh:'Entry-visa grant',istimara:'the istimara',taahud:'the taahud',taiid:'the station letter',alaqat:'the relations letter',
      loading:'… opening the stamped copy',nofile:'This copy could not be opened',stamped_set:'Stamped papers',view:'View',
      rv_chip:n=>`⚑ Stamped papers to review (${n})`,rv_t:'Review a stamped paper',rv_of:(i,n)=>`${i} of ${n}`,
      rv_third:(t,f)=>`${t} was added to «${f}» twice. Which of the two copies is the stamped one?`,
      ch_one:t=>`This copy of ${t} looks like this folder. Does it belong to it?`,ch_many:t=>`This copy of ${t} looks like more than one folder. Which one is it?`,ch_h1:'It looks like this folder. Does it belong to it?',ch_hn:'It looks like more than one folder. Which one is it?',
      ch_add:'Add to this folder',ch_new:'Open a new folder',ms_no:n=>`Missing: number ${n}`,ms_p:'Passport number',ms_registry:'from the registry',ms_paper:'from another paper of theirs',ms_ask:'Type the passport number, or leave it for later',ms_dup:'This passport is already on the paper',ms_bad:'The passport number is not complete',ms_in:n=>`✓ In the registry: ${n}`,ms_left:n=>`Number ${n} was not added, complete it in the folder`,bl_gap:(p,f,k)=>`The grant names ${p} employees and the folder has ${f}: add ${k}`,bl_no:i=>`Missing ${i}`,bl_s:'Serial',bl_n:'Name',bl_p:'Passport number',bl_need:'Type the serial, the name and the passport number',bl_sbad:n=>`Serial from 1 to ${n}`,bl_sdup:'This serial is repeated',bl_pdup:'This passport is already in the folder',ist_t:'The folder\'s istimara',ta_t:'The folder\'s taahud',ch_rest:n=>`Other folders that look like it (${n})`,
      rv_cur:'First copy added',rv_new:'Second copy (now)',rv_this:'This is the stamped one',rv_none:'None of them is stamped',
      rv_newf:'A new folder for it',rv_done:'Review done',
      rv_ends:'first and last agree',rv_end1:'one end agrees',rv_cnt:(a,b)=>`count ${a} / ${b}`,rv_ov:p=>`${p}% of passports`,
      rv_close:'Close',members:n=>`${n} employees`,saved_new:'A new folder was made for it',kept:'Nothing changed',
      rv_nomatch:t=>`No folder was found for this copy of ${t}. If its folder was saved after it came in, press «Look again»; otherwise open a new folder for it.`,
      rv_retry:'Look again',rv_aside:'Set it aside',rv_stillno:'Still no matching folder — it stays in the review',rv_found:'Its folder was found ✓',
      rv_num_ok:'number and date agree',rv_num_bad:'number or date differs',
      unknown:'Unknown paper',passport:'Passport',visa:'Visa',uncl:'The serial is not clear',m_no:'Grant number',m_dt:'Grant date',l_no:'Number',l_dt:'Date',
      pg_hole:(a,b)=>`⚠ This paper is incomplete: the page with serials ${a}–${b} is missing. Send it to complete the paper.`,ty_q:'We could not tell what this paper is. What is it?',ty_ask:'What is this paper?',ty_guess:t=>`We think it is ${t}. Is that right?`,ty_two:(a,b)=>`Is it ${a} or ${b}?`,ty_yes:'Yes, correct',ty_no:'No, another type',ty_else:'Another type',ty_none:'None of these',ty_back:'Back',
      more:'Show more',less:'Show less',ed_link:'Incorrect read?',ed_q:'Correct what is wrong, then confirm',g_type:'Type',unread:'not clear',f_fail:'Its folder could not be looked up, please try again',f_now:'A folder that looks like it was just found, please choose',to_new:(a,b)=>`A new folder was opened: serial ${a} – ${b}`,to_old:n=>`Added to the folder: ${n}`,s_bad:(b,a)=>`The last number (${b}) is smaller than the first (${a})`,
      rt_old:'An existing folder',rt_pick:'Choose the folder',rt_chg:'Change',rt_more:'The other option',pk_t:'Choose the legal folder',pk_near:'Closest to this paper',pk_all:'All folders',pk_none:'No folders yet',as_q:'A paper that belongs to no folder?',
      w_fit:x=>`It does not fully match this folder: ${x}`,w_ends0:'first and last differ',w_ends1:'one of the two names (first or last) differs',w_cnt:(a,b)=>`${a} on the paper, ${b} in the folder`,w_unread:'The serial is not complete, make sure this is the right folder',w_new:'A folder that looks like it exists, check before opening a new one',w_like:n=>n===1?'A folder looks like it, please check it':'More than one folder looks like it',
      ty_wait:'… reading the paper again',ty_fail:'It could not be read, please try again',ty_people:t=>`Read as: ${t}. You will find it with the passports and visas`,
      fi_q:'The serial is not clear, please type it',fi_no:'The number is not clear, please type it',fi_both:'The serial and the number are not clear, please type them',fi_empty:t=>`We found no data of ${t} in this picture. Please type the serial.`,
      ser:'Serial',first:'First',last:'Last',s_no:'No.',s_nm:'Name',also:v=>`also read as: ${v}`,
      
      mh_q:'Type the grant’s number and date',mh_f:'Its folder',mh_go:'Confirm',mh_dph:'day/month/year',mh_dbad:'Type the date like this: 25/12/2026',mh_need:'Type the whole serial to open a new folder',
      rv_draft:(t,f)=>`No saved folder was found for this copy of ${t}, but the unsaved folder «${f}» looks like it. Save it then press «Look again», or open a new folder for it.`,rv_want:(a,b)=>`number ${a}, expected ${b}`,rv_dbad:'date differs'}};
  const sp=(k,...a)=>{ const v=(SPT[lang()]||SPT.ar)[k]; return typeof v==='function'?v(...a):v; };
  const SP_LETTER=t=>t==='taiid'||t==='alaqat';                       // the company's two letters
  const SP_TYPE=t=>sp(['manh','taahud','taiid','alaqat','unknown','passport','visa'].includes(t)?t:'istimara');
  let STP={id:null,on:false,by:{}};                                    // the open folder's stamped copies {paper_type: link}
  let SP_ON=null;                                                      // the switch — re-read on EVERY folder open / list / review: a page
                                                                       // kept alive (V3's frames) must see it flip without a reload
  async function spSwitch(){
    try{ const {data}=await sb.from('app_settings').select('value').eq('key','stamped_mode').maybeSingle(); SP_ON=!!(data&&data.value==='on'); }
    catch(_){ SP_ON=false; }
    return SP_ON;
  }
  async function stpLoad(id){                                           // → true when the folder has something stamped
    STP={id,on:false,by:{},born:false};
    if(!id||!has('sb')) return false;
    if(!await spSwitch()){ STP.done=true; return false; }
    try{
      const [{data,error},bq]=await Promise.all([
        sb.from('legal_dossier_papers').select('link_id,paper_type,score,created_at,legal_papers(scan_path,created_at,manh_number,manh_date)').eq('dossier_id',id).eq('state','stamped'),
        sb.from('legal_dossiers').select('born:header->>born').eq('dossier_id',id).maybeSingle()]);
      if(error) throw error;
      if(STP.id!==id) return false;
      STP.born=!!(bq&&bq.data&&bq.data.born==='stamped');                 // SCENARIO 2: the folder was OPENED by a dropped paper
      (data||[]).forEach(r=>{ if(r.legal_papers&&r.legal_papers.scan_path) STP.by[r.paper_type]={link_id:r.link_id,path:r.legal_papers.scan_path,at:r.created_at,no:r.legal_papers.manh_number,dt:r.legal_papers.manh_date,unclear:!!(r.score&&r.score.unclear)}; });
      STP.done=true; STP.on=Object.keys(STP.by).length>0; return STP.on;
    }catch(e){ console.warn('stamped load',e); return false; }
  }
  const stpHas=t=>!!(W&&STP.on&&STP.id===W.id&&STP.by[t]);
  /* ONE RULE FOR EVERY SCENARIO (owner 2026-12-26; replaces «scenario 2 = stamped only», 2026-12-20): dot 1 = the system's version, dot 2 = the
     stamped paper, only when there is one. No 2nd dot = not stamped. The one exception: a folder whose employees are not known yet (only a منح
     or a letter came) has nothing to make dot 1 from → the stamped letter stands alone until the استمارة / تعهد comes. */
  // owner 2026-12-30: SCENARIO 2 (a folder OPENED by a dropped stamped paper) shows ONLY the stamped paper — one ✓ dot, no system copy; a step
  // whose stamped paper has not come yet says «لم يصل مختومًا بعد». SCENARIO 1 (made in the system) is unchanged: dot 1 ours, dot 2 the stamped.
  const stpOnlyT=t=>!!(STP.born&&STP.by[t]&&t!=='manh');
  const stpOnly=t=>stpHas(t)&&stpOnlyT(t);
  // only a منح / a letter came: nobody is known yet → every page of ours says so (V3 can walk onto ③…⑥; here wizGo stops at ②)
  const stpNone=()=>!!(bornW()&&STP.done&&STP.id===W.id&&SP_STEP[W.step]&&!stpHas(SP_STEP[W.step]));
  const stpNoneHtml=()=>W.rows.length?`<div class="d2-empty slim">${E(sp('not_yet'))}</div>`:waitHtml();
  const stpGot=()=>{ if(K||!W||!STP.on||STP.id!==W.id||STP.by.istimara||STP.by.taahud) return '';   // ② says first what did arrive
    const l=['manh','taiid','alaqat'].filter(t=>STP.by[t]).map(t=>sp(t==='manh'?'g_manh':t)); return l.length?`<b>${E(sp('got',l))}</b>`:''; };
  const stpT=()=>W&&SP_STEP[W.step];                                    // the paper type of the step on screen (③ ④ ⑤ ⑥)
  const stpShow=()=>{ const t=stpT(); return !!(t&&stpHas(t)&&(stpOnly(t)||((W._sv&&W._sv[t])||'orig')==='stamp')); };
  // owner 2026-12-21: the two copies are SUB-STEPS of ③ / ④ — two dots unfold under the step tab when it is reached, «التالي» walks
  // original → stamped → the next step, «السابق» walks back (landing on the stamped one), and the dots fold away on leaving.
  // The built paper comes first (today's page, his yellow row). The sheet only names which copy is shown.
  const SP_STEP={3:'istimara',4:'taahud',5:'taiid',6:'alaqat'};       // 2026-12-22: ⑤ تأييد المحطة · ⑥ العلاقات العامة get the same two dots
  const stpDots=()=>'';                                                // owner 2026-12-21: no word on the sheet — the dots + the «مختوم» mark say it
  const stpSubsHtml=(cur,cls)=>`<span class="d2-subs${cls}" role="radiogroup" aria-label="${E(sp('orig'))} / ${E(sp('stamp'))}"><button class="d2-sub${cur==='orig'?' on':''}" data-sub="orig" type="button" role="radio" aria-checked="${cur==='orig'}" title="${E(sp('orig'))}"></button><i class="d2-subln" aria-hidden="true"></i><button class="d2-sub st${cur==='stamp'?' on':''}" data-sub="stamp" type="button" role="radio" aria-checked="${cur==='stamp'}" title="${E(sp('stamp'))}"></button></span>`;
  function stpStepSubs(i){                                              // the dots under step i: unfolding (just reached), still, or folding (just left)
    const t=SP_STEP[i]; if(!t||!W||!stpHas(t)) return '';
    if(stpOnly(t)) return W.step===i?`<span class="d2-subs"><button class="d2-sub st on" data-sub="stamp" type="button" role="radio" aria-checked="true" title="${E(sp('stamp'))}"></button></span>`:'';   // scenario 2: the stamped one alone, one ✓ dot
    const cur=(W._sv&&W._sv[t])||'orig';
    if(W.step===i) return stpSubsHtml(cur,W._subAt===i?'':' in');
    if(W._subAt===i) return stpSubsHtml(cur,' out');
    return '';
  }
  /* owner 2026-12-26 — the WhatsApp wizard (K): its link is sent for a gap, so once nothing is left to fill «التالي» becomes «✓ حفظ المجلد»
     and saves at once (through the same gateStop → wizSave). owner 2026-12-27 — the same for a folder opened from «المراجعة» (W._gap): «التالي»
     goes only where something is needed (gateStop), then saves. A folder opened from the list keeps today's «التالي» walk, byte for byte. */
  const gapW=()=>!!(K||(W&&W._gap));
  const kReady=()=>!!(gapW()&&W&&(W.step==='m'||W.step>=3)&&W.name.trim()&&W.rows.length&&!shortW()&&!readingRows().length&&!srcBusy()
                      &&!badRows().length&&!emptyRows().length&&!noStNo());
  const nextLbl=()=>(kReady()||!(W.step<6||(W.step===6&&stpHas('manh'))))?`✓ ${t2('save')}`:t2('next');
  function kNext(){ if(!gapW()) return; const b=$('#d2-next'); if(b) b.textContent=nextLbl(); gapMarks(); }
  // the step circles that still need something. «المراجعة» (W._gap): ① name · ② a missed row · ③ the استمارة's refused/empty rows · ⑤ «العدد»;
  // otherwise today's one mark (⑤ after «حفظ» called for the number), unchanged
  function needStep(i){
    if(!(W._gap&&(!K||KE()))) return i===5&&W._callSt&&noStNo();
    return i===1?!W.name.trim():i===2?shortW():i===3?!!(W.rows.length&&(badRows().length||emptyRows().length)):i===5?noStNo():false; }
  function gapMarks(){ if(!W||!W._gap||(K&&!KE())) return; document.querySelectorAll('#d2-wiz .d2-step[data-step]').forEach(b=>b.classList.toggle('d2-need',needStep(+b.dataset.step))); }    // after each typed cell / number
  function wizNext(){
    if(!W) return; if(kReady()){ wizGo(7); return; }
    if(W._gap&&(!K||KE())){ if(W.step===1&&!W.name.trim()){ say(t2('name_need')); return; } if(!W.rows.length&&!bornW()){ wizGo(W.step===1?2:3); return; } if(!gateStop()) wizGo(7); return; }   // «المراجعة»: the next gap, or ✓ حفظ
    const t=SP_STEP[W.step];
    if(t&&stpHas(t)&&!stpOnly(t)&&((W._sv&&W._sv[t])||'orig')==='orig'){ W._sv=W._sv||{}; W._sv[t]='stamp'; wizPaint(); return; }   // → the 2nd dot, same step
    if(W.step===6&&stpHas('manh')){ W.step='m'; const o=$('#d2-wiz'); if(o) o.scrollTop=0; wizPaint(); return; }       // ⑥ → منح → ✓ حفظ
    const n=W.step==='m'?7:W.step+1; if(SP_STEP[n]&&W._sv) delete W._sv[SP_STEP[n]];                                   // a new step starts on its original
    wizGo(n);
  }
  function wizPrev(){
    if(!W) return; const t=SP_STEP[W.step];
    if(t&&stpHas(t)&&!stpOnly(t)&&W._sv&&W._sv[t]==='stamp'){ W._sv[t]='orig'; wizPaint(); return; }                     // ← the 1st dot, same step
    const n=W.step==='m'?6:W.step-1, tn=SP_STEP[n]; if(tn&&stpHas(tn)){ W._sv=W._sv||{}; W._sv[tn]='stamp'; }          // back lands on the step's last dot
    wizGo(n);
  }
  // the scan pages of one stamped copy (Door 1's own renderer: a PDF → its pages, a picture → itself), «مختوم» on the first
  // (not in the review: there the question IS which copy is stamped)
  const spPages=(id)=>`<div class="d2-scan" id="${id}"><div class="d2-empty">${E(sp('loading'))}</div></div>`;
  async function spFill(id,path,thumb){
    const box=document.getElementById(id); if(!box) return;
    let urls=[]; try{ urls=has('scanImagesAll')?await scanImagesAll(path,0,thumb?1.4:2.2):[]; }catch(e){ console.warn('stamped scan',e); }
    const el=document.getElementById(id); if(!el) return;
    el.innerHTML=urls.length?urls.map((u,i)=>`<div class="d2-scanpg">${i===0&&!thumb?`<span class="d2-stampmk">${E(sp('mark'))}</span>`:''}<img src="${E(u)}" alt="" decoding="async"></div>`).join('')
      :`<div class="d2-empty">${E(sp('nofile'))}</div>`;
  }
  /* a stamped-only تأييد has no built page to type on, yet «حفظ» needs the folder's «العدد» (and the العلاقات = it + 1): the same two fields sit
     over the scan, filled by the DB from the letter itself; empty (unread number) → typed here. Not in V3's read mode: there the scan says it. */
  const stpMeta=()=>(RO||!W||W.step!==5||!stpOnly('taiid'))?'':`<div class="d2-stpmeta">
      <label class="st-m"><span>العدد</span><input class="ist-in st-in${String(W.header.st_no||'').trim()?'':' st-need'}" id="d2-st-no" data-sth="st_no" value="${E(W.header.st_no||'')}" placeholder="${E(t2('st_need_ph'))}" autocomplete="off" inputmode="text" maxlength="40"></label>
      <label class="st-m st-dm"><span>التاريخ</span><input class="ist-in st-in st-date" id="d2-st-date" data-sth="st_date" value="${E(W.header.st_date||'')}" placeholder="${E(t2('date_fmt_ph'))}" autocomplete="off" inputmode="text" dir="ltr" maxlength="30"></label></div>`;
  const spDay=d=>d?String(d).slice(0,10).split('-').reverse().map(x=>+x).join('/'):'';
  const stpUncl=t=>STP.by[t]&&STP.by[t].unclear?`<div class="d2-spuncl">${E(sp('uncl'))}</div>`:'';
  const stpManhMeta=()=>{ const m=STP.by.manh||{}; return (m.no||m.dt)?`<div class="d2-stpmeta d2-stpro"><span class="st-m"><span>${E(sp('m_no'))}</span><b dir="ltr">${E(m.no||'—')}</b></span><span class="st-m"><span>${E(sp('m_dt'))}</span><b dir="ltr">${E(spDay(m.dt)||'—')}</b></span></div>`:''; };
  // owner 2026-12-29: a STAMPED paper downloads only as pictures (one JPG per page) — one gold button, no list
  const stpDl=()=>`<div class="d2-papers"><span class="spacer"></span><button class="ist-btn2 ist-exp2" id="d2-stjpg" type="button"><svg viewBox="0 0 24 24" class="ist-bic"><path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14"/></svg><span>${E(t2('f_jpg'))}</span></button></div>`;
  const stpSheet=()=>`${stpDl()}${stpMeta()}${stpUncl(stpT())}<div class="ist-stage">${spPages('d2-scanbox')}</div>`;
  const stpManhSheet=()=>`${stpDl()}${stpManhMeta()}${stpUncl('manh')}<div class="ist-stage">${spPages('d2-scanbox')}</div>`;
  const STP_FILE={istimara:'الاستمارة المختومة',taahud:'التعهد المختوم',taiid:'كتاب تأييد المحطة المختوم',alaqat:'كتاب العلاقات العامة المختوم',manh:'المنح'};
  function stpWire(){                                                    // after wizPaint on ③ ④ ⑦(منح)
    const ov=$('#d2-wiz'); if(!ov||!W) return;
    ov.querySelectorAll('[data-dot]').forEach(b=>b.onclick=()=>{ const t=stpT(); if(!t) return; W._sv=W._sv||{}; W._sv[t]=b.dataset.dot; wizPaint(); });
    if(stpShow()) spFill('d2-scanbox',STP.by[stpT()].path);
    else if(W.step==='m'&&stpHas('manh')) spFill('d2-scanbox',STP.by.manh.path);
    const dl=$('#d2-stjpg'); if(dl) dl.onclick=async()=>{ const t=W.step==='m'?'manh':stpT(), it=t&&STP.by[t]; if(!it||dl.disabled) return;
      dl.disabled=true; const lbl=dl.querySelector('span'), was=lbl.textContent; lbl.textContent=t2('jpg_wait');
      try{ const r=await sb.storage.from('documents').download(it.path); if(r.error) throw r.error;
        const n=await savePages(r.data,`${STP_FILE[t]||t} — ${(W.name||'').trim()||W.id}`); say(t2('jpg_done')(n)); }
      catch(e){ console.warn('stamped jpg',e); say(sp('nofile')); }
      finally{ dl.disabled=false; lbl.textContent=was; } };
  }
  const stpManhStep=()=>!stpHas('manh')?'':`<button class="d2-step d2-step-m${W.step==='m'?' on':''}" data-stepm="1" type="button"><i>✓</i><span>${E(sp('manh'))}</span></button>`;
  // the folder's contents (read-only view): one quiet line under the tree — the ZIP's tree itself is untouched
  async function stpViewLine(id){
    const ov=$('#d2-view'); if(!ov||!V||V.id!==id) return;
    if(!await stpLoad(id)||!V||V.id!==id) return;
    const tree=ov.querySelector('.d2-tree'); if(!tree||ov.querySelector('#d2-stpline')) return;
    const line=document.createElement('div'); line.id='d2-stpline'; line.className='d2-stpline';
    line.innerHTML=`<span class="d2-stpl">${E(sp('stamped_set'))}</span>`+['istimara','taahud','taiid','alaqat','manh'].filter(t=>STP.by[t])
      .map(t=>`<button class="d2-vmini" type="button" data-stpv="${t}">✓ ${E(t==='istimara'?(T1('lg_istimara')||'استمارة'):t==='taahud'?(T1('lg_taahud')||'تعهد'):sp(t))}</button>`).join('');
    tree.after(line);
    line.querySelectorAll('[data-stpv]').forEach(b=>b.onclick=()=>spLight(STP.by[b.dataset.stpv].path,b.textContent.replace('✓','').trim()));
  }
  // a big look at one copy (contents line + the review's «عرض»)
  function spLight(path,title){
    let w=$('#d2-splb'); if(!w){ w=document.createElement('div'); w.id='d2-splb'; document.body.appendChild(w); }
    w.className='d2-splb on'; w.innerHTML=`<div class="d2-splb-bar"><b>${E(title||'')}</b><span class="spacer"></span><button class="icon" type="button" data-x="1">✕</button></div>${spPages('d2-splbpg')}`;
    const close=()=>{ w.classList.remove('on'); w.innerHTML=''; document.removeEventListener('keydown',esc,true); };
    const esc=e=>{ if(e.key==='Escape'){ e.stopPropagation(); close(); } };
    w.querySelector('[data-x]').onclick=close; w.onclick=e=>{ if(e.target===w) close(); };
    document.addEventListener('keydown',esc,true); spFill('d2-splbpg',path);
  }

  /* the REVIEW — Admin UI: a chip above the folder list (all waiting cases) · V3: «مراجعة» in add mode (the person's own) */
  const SPQ_COLS='link_id,paper_id,paper_type,dossier_id,state,reason,candidates,score,created_by,created_at,legal_papers(scan_path,row_count,first_name,last_name,interval_from,interval_to,letter_no,letter_date,manh_number,manh_date,alt_read,type_by,unsure)';
  async function spQueue(mine){
    if(!has('sb')) return [];
    if(!await spSwitch()) return [];
    try{
      let q=sb.from('legal_dossier_papers').select(SPQ_COLS)
        .eq('state','review');
      if(mine){ const {data:s}=await sb.auth.getSession(), me=s&&s.session&&s.session.user&&s.session.user.email; if(!me) return []; q=q.eq('created_by',String(me).toLowerCase()); }
      const {data,error}=await q.order('created_at',{ascending:true}).limit(100); if(error) throw error; return data||[];
    }catch(e){ console.warn('stamped queue',e); return []; }
  }
  async function spRevChip(){
    const list=$('#d2-list'); if(!list) return;
    await spSwitch(); const n=SP_ON?(await spQueue(false)).length:0;
    let c=$('#d2-sprev');
    if(!n){ if(c) c.remove(); return; }
    if(!c){ c=document.createElement('button'); c.id='d2-sprev'; c.type='button'; c.className='d2-sprev'; list.before(c); c.onclick=()=>spReviewOpen(false); }
    c.textContent=sp('rv_chip',n);
  }
  let SPR=null;                                                          // {rows,i,mine,onDone,names}
  async function spReviewOpen(mine,onDone,firstPaper){
    let rows=await spQueue(mine);
    if(!rows.length){ say(lang()==='ar'?'لا شيء بانتظار مراجعتك':'Nothing waiting for your review'); if(onDone) onDone(0); return 0; }
    const i0=firstPaper?rows.findIndex(r=>String(r.paper_id)===String(firstPaper)):-1;   // opened from a row in the add box → start on THAT paper
    if(i0>0) rows=rows.slice(i0).concat(rows.slice(0,i0));
    SPR={rows,i:0,mine,onDone,n:0}; await spRevPaint(); return rows.length;
  }
  /* the add box's «⚖ تحتاج مراجعة ›» row (owner 2026-12-21): the SAME review as the button — V3 (add mode) = the person's own, Admin UI = all */
  window.d2SpReviewAt=(paperId,onDone)=>spReviewOpen(document.documentElement.classList.contains('v3-addmode'),onDone,paperId);
  /* 2026-12-23 THREE LEVELS (owner: «signals, not noise»):
       ① the first view = ONLY what a person must answer (a منح: its number + date · a box that was not read clearly · a real doubt)
       ② «عرض المزيد»  = what the system filled, to read
       ③ «القراءة غير صحيحة؟» = the whole form from its beginning: type → serial → number → folder (and «ضعها جانبًا»)
     Hidden never means unseen: two readings that differ are asked in ①; a page only ONE reader could read opens ② by itself; a folder search
     that failed is said (it never becomes a silent new folder); a new folder is searched for once more at the click. */
  async function spRevPaint(){
    let w=$('#d2-sprv'); if(!w){ w=document.createElement('div'); w.id='d2-sprv'; document.body.appendChild(w); }
    if(!SPR||SPR.i>=SPR.rows.length){ spRevClose(); return; }
    const r=SPR.rows[SPR.i], typ=SP_TYPE(r.paper_type), lp=r.legal_papers||{}, S=SPR;
    const turn=S.seq=(S.seq||0)+1, here=()=>SPR===S&&S.rows[S.i]===r, live1=()=>here()&&S.seq===turn;
    let keep=w.classList.contains('on')&&w._paper===r.paper_id&&!!w.querySelector('.d2-spside .d2-spform');   // the same paper → its scan stays, only the form changes
    if(!keep){
      w.className='d2-sprv on'; w.innerHTML=`<div class="d2-sprv-card"><div class="d2-splb-bar"><b>${E(sp('rv_t'))}</b><span class="d2-sprv-of">${E(sp('rv_of',SPR.i+1,SPR.rows.length))}</span><span class="spacer"></span><button class="icon" type="button" data-x="1" title="${E(sp('rv_close'))}">✕</button></div><div class="d2-sprv-body"><div class="d2-empty">…</div></div></div>`;
      w.querySelector('[data-x]').onclick=spRevClose; w._paper=r.paper_id;
    }
    const body=w.querySelector('.d2-sprv-body');
    const manh=r.paper_type==='manh', letter=SP_LETTER(r.paper_type), roster=['istimara','taahud'].includes(r.paper_type);
    const CH_MAX=4, near=l=>(l||[]).filter(c=>c.score&&(c.score.strong||c.score.partial)).sort((a,b)=>(b.score.strong?1:0)-(a.score.strong?1:0)||b.dossier_id-a.dossier_id);
    // the folders this paper may belong to · a failed search is remembered as failed, never as «no folder»
    const search=async(data)=>{ try{ const {data:l,error}=await sb.rpc('dossier_paper_candidates',data?{p_paper:r.paper_id,p_data:data}:{p_paper:r.paper_id}); if(error) throw error; return l||[]; }catch(e){ console.warn('stamped cands',e); return null; } };
    const upP=t=>String(t||'').replace(/[^A-Za-z0-9]/g,'').toUpperCase();
    const foldInfo=id=>(r._fi=r._fi||{})[id]||(r._fi[id]=Promise.all([
        sb.from('legal_dossier_members').select('passport_no').eq('dossier_id',+id).then(x=>x.error?null:x.data||[],()=>null),
        sb.from('legal_dossier_papers').select('paper_type,legal_papers(scan_path)').eq('dossier_id',+id).eq('state','stamped').in('paper_type',['istimara','taahud']).then(x=>x.error?[]:x.data||[],()=>[])])
      .then(([m,p])=>{ const by={}; p.forEach(x=>{ const q=Array.isArray(x.legal_papers)?x.legal_papers[0]:x.legal_papers; if(q&&q.scan_path) by[x.paper_type]=q.scan_path; });
        const v={pass:m?new Set(m.map(x=>upP(x.passport_no)).filter(Boolean)):null,n:m?m.length:null,ist:by.istimara?{t:'istimara',path:by.istimara}:by.taahud?{t:'taahud',path:by.taahud}:null};
        (r._fiv=r._fiv||{})[id]=v; return v; }));
    if(r.paper_type!=='unknown'&&!r._all){                              // once per question; a repaint of the same one is instant
      const [l,ro]=await Promise.all([search(),roster&&!r._ros?sb.from('legal_papers').select('roster').eq('paper_id',r.paper_id).maybeSingle().then(x=>x.data&&x.data.roster,()=>null):null]);
      r._all=l; if(roster&&!r._ros) r._ros=Array.isArray(ro)?ro:[];
      r._miss={}; if(['check','which','manh'].includes(r.reason)) await Promise.all(near(l).slice(0,CH_MAX).filter(c=>c.score.paper_n!=null&&c.score.folder_n!=null&&+c.score.paper_n!==+c.score.folder_n).map(async c=>{      // one of the two has fewer people → the last/first person's name may be known (DB dossier_missing)
        try{ const {data,error}=await sb.rpc('dossier_missing',{p_folder:c.dossier_id,p_paper:r.paper_id}); if(error) throw error; r._miss[c.dossier_id]=data||[]; }catch(e){ console.warn('stamped missing',e); } }));   // not known → «أكمل» in the folder, as before
      if(manh) await Promise.all(near(l).slice(0,CH_MAX).map(c=>foldInfo(c.dossier_id).catch(()=>null)));                                         // + their real rows, for the empty rows to add (owner 2027-01-01)
    }
    if(!live1()) return;
    const all=(r._all||[]).slice(), known=l=>{ (l||[]).forEach(c=>{ if(!all.some(x=>Number(x.dossier_id)===Number(c.dossier_id))) all.push(c); }); };
    const fname=id=>{ const c=all.find(x=>Number(x.dossier_id)===Number(id)); return c?c.name:('#'+id); };
    const copy=(title,id,btn)=>`<div class="d2-spcopy"><div class="d2-spct">${E(title)}</div>${spPages(id)}${btn||''}</div>`;
    const side=(q,html,foot,tail)=>{ const t=r.paper_type==='unknown'?sp('unknown'):typ, hole=/^pages:(\d+)-(\d+)/.exec(lp.unsure||''), form=`${hole?`<small class="bad" style="display:block;margin-bottom:8px">${E(sp('pg_hole',hole[1],hole[2]))}</small>`:''}${html}${foot?`<div class="d2-spfoot">${foot}</div>`:''}${tail||''}`;
      if(keep){ body.querySelector('.d2-spq').textContent=q; body.querySelector('.d2-spcopy .d2-spct').textContent=t; body.querySelector('.d2-spform').innerHTML=form; }
      else body.innerHTML=`<p class="d2-spq">${E(q)}</p><div class="d2-spgrid d2-spside">${copy(t,'d2-spc1','')}${manh?'<div class="d2-spist" hidden></div>':''}<div class="d2-spform">${form}</div></div>`; };
    const btn=(k,attr,prim)=>`<button class="d2-nav${prim?' primary':''}" type="button" ${attr}>${E(sp(k))}</button>`;
    const lnk=(k,attr)=>`<button class="d2-splnk" type="button" ${attr}>${E(sp(k))}</button>`;
    const sc=s=>{ s=s||{}; const bits=[]; if(s.num==='ok') bits.push(sp('rv_num_ok')); else if(s.num==='bad'&&s.want_no!=null&&lp.letter_no!=null) bits.push(sp('rv_want',lp.letter_no,s.want_no)); else if(s.num==='bad') bits.push(sp('rv_num_bad')); if(s.date==='bad') bits.push(sp('rv_dbad'));
      if(s.ends===2) bits.push(sp('rv_ends')); else if(s.ends===1) bits.push(sp('rv_end1'));
      if(s.paper_n!=null&&s.folder_n!=null) bits.push(sp('rv_cnt',s.paper_n,s.folder_n)); if(s.overlap!=null) bits.push(sp('rv_ov',Math.round(s.overlap*100))); return bits.join(' · '); };
    const mode=r.reason==='type'?'type':r.reason;
    /* what happened to THIS paper: still in the review with another question → stay on it; settled → say where it went, then the next one */
    async function after(d,quiet,msg){
      let row=null; try{ const {data,error}=await sb.from('legal_dossier_papers').select(SPQ_COLS).eq('paper_id',r.paper_id).maybeSingle(); if(error) throw error; row=data; }catch(e){ console.warn('stamped re-read',e); }
      if(msg) say(msg(row));
      if(!here()) return;
      if(row&&row.state==='review'&&!quiet){ SPR.rows[SPR.i]=row; return spRevPaint(); }
      if(!row||row.state!=='review') SPR.n++;
      SPR.i++; spRevPaint();
    }
    const went=(d,row)=>{                                               // «فُتح مجلد جديد: التسلسل 1 – 35» — the person did not decide it, so it is said
      if(d==='born'||d==='retry:born'){ const p=(row&&row.legal_papers)||{}, a=p.interval_from??D().fs, b=p.interval_to??D().ls; return a&&b?sp('to_new',a,b):sp('saved_new'); }
      if(d==='stamped'||d==='retry:stamped'){ const c=row&&all.find(x=>Number(x.dossier_id)===Number(row.dossier_id)); return c?sp('to_old',c.name):sp('rv_found'); }
      return d==='none'||d==='kept'?sp('kept'):sp('rv_done'); };
    async function go(args,b,then){ const old=b?b.innerHTML:''; if(b) busyBtn(b,true);
      try{ const {data,error}=await sb.rpc('dossier_paper_decide',Object.assign({p_link:r.link_id},args)); if(error) throw error;
        const d=String(data||''), same=args.p_choice==='retry'&&d==='retry:review:'+r.reason, open=/review:/.test(d), more=then&&d==='stamped'?await then():'';   // «أعد البحث» and still nothing → it stays, on to the next
        await after(d,same,open&&!same?null:row=>same?sp('rv_stillno'):went(d,row)+(more?' · '+more:'')); }
      catch(e){ if(b) busyBtn(b,false,old); say((e&&e.message)||String(e)); } }
    async function asType(t,b){                                          // the type is named → the same file is read again AS that type
      if(t===r.paper_type) return go({p_choice:'type_ok'},b);
      const f=body.querySelector('.d2-spform'); f.innerHTML=`<div class="d2-spwait"><span class="ist-spin d2-spin"></span>${E(sp('ty_wait'))}</div>`;
      let ok=false;
      try{ const q=await sb.rpc('dossier_reread_begin',{p_link:r.link_id}); if(q.error) throw q.error;
        const {data:s}=await sb.auth.getSession(), tk=s&&s.session&&s.session.access_token;
        const res=await fetch(IST_WORKER,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+(tk||'')},body:JSON.stringify({action:'reread_as',id:r.link_id,as:t})});
        ok=res.ok; if(!ok) await sb.rpc('dossier_reread_fail',{p_link:r.link_id});
      }catch(e){ console.warn('reread',e); }
      if(!here()) return;
      if(!ok){ say(sp('ty_fail')); return after('',false); }
      if(t==='passport'||t==='visa') say(sp('ty_people',sp(t)));
      else say(sp('rv_done'));
      after('',false);
    }
    // ── what was read, and what the person typed over it ──
    const SER=['fs','fn','ls','ln'];
    const rows=(r._ros||[]).filter(x=>x&&(x.serial||x.passport||x.name)).map(x=>[/^\d+$/.test(x.serial||'')?+x.serial:0,x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
    const byRows=rows.some(x=>x.passport||x.name);                       // الاستمارة / التعهد: the table's rows were read → they are the serial, nothing to type
    function D(){ if(!r._d){ const a=rows[0]||{}, z=rows[rows.length-1]||{};
        r._d=byRows?{fs:a.serial??'',fn:a.name||'',ls:z.serial??'',ln:z.name||'',no:'',dt:''}
          :{fs:lp.interval_from??'',fn:lp.first_name||'',ls:lp.interval_to??'',ln:lp.last_name||'',no:(manh?lp.manh_number:lp.letter_no)??'',dt:spDay(manh?lp.manh_date:lp.letter_date)}; } return r._d; }
    const blank=k=>!String(D()[k]??'').trim();
    const dig=v=>String(v??'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).trim();
    function iso(v){ const s=dig(v); let m=s.match(/^(\d{1,2})\D(\d{1,2})\D(\d{4})$/), y,mo,da; if(m){ da=+m[1]; mo=+m[2]; y=+m[3]; } else if((m=s.match(/^(\d{4})\D(\d{1,2})\D(\d{1,2})$/))){ y=+m[1]; mo=+m[2]; da=+m[3]; } else return null;
      const t=new Date(Date.UTC(y,mo-1,da)); if(t.getUTCMonth()!==mo-1||t.getUTCDate()!==da||y<2015||t>Date.now()+864e5) return null; return t.toISOString().slice(0,10); }
    const serOk=()=>{ const d=D(), a=+dig(d.fs), b=+dig(d.ls); return a>0&&b>=a&&b<=9999&&!!String(d.fn).trim()&&!!String(d.ln).trim(); };
    const serBad=()=>{ const a=+dig(D().fs), b=+dig(D().ls); return a>0&&b>0&&b<a; };
    const noOk=()=>manh?/^[0-9][0-9/\- ]*$/.test(dig(D().no)):/^\d{1,6}$/.test(dig(D().no));
    const dtOk=()=>!!iso(D().dt);
    const serData=()=>{ const d=D(); return {fs:dig(d.fs),fn:d.fn,ls:dig(d.ls),ln:d.ln}; };
    const numData=()=>manh?{no:dig(D().no),dt:iso(D().dt)}:letter?{no:noOk()?dig(D().no):'',dt:iso(D().dt)||''}:{};
    // the two readings (the second reader's = the row, Google's = alt_read) → where they differ: the database's own rule (_lp_differs)
    const abc=t=>String(t||'').toUpperCase().replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[^A-Z一-鿿ء-ي]+/g,'');
    function differs(){ const a=lp.alt_read, o=[]; if(!a) return o;
      if(a.interval_from!=null&&+a.interval_from!==+(lp.interval_from??NaN)) o.push('fs'); if(a.interval_to!=null&&+a.interval_to!==+(lp.interval_to??NaN)) o.push('ls');
      [['fn','first_name'],['ln','last_name']].forEach(([k,c])=>{ const x=abc(lp[c]), y=abc(a[c]); if(x&&y&&!x.includes(y)&&!y.includes(x)) o.push(k); }); return o; }
    const oneEye=(manh||letter)&&!['interval_from','interval_to','first_name','last_name'].every(c=>(lp.alt_read||{})[c]!=null);   // not confirmed by two readers
    const marks=mode==='fill'?((r.score||{}).differs||[]):manh?differs():[];
    if(!r._ask){                                                         // the boxes of ① — fixed when the paper is opened, so nothing jumps while typing
      let a=mode==='fill'?((r.score||{}).need||[]).concat(marks):manh?SER.filter(k=>blank(k)||marks.includes(k)):[];
      if((mode==='fill'||manh)&&serBad()) a=a.concat('fs','ls');
      if(mode==='fill'&&!a.length) a=SER.slice();
      if(letter&&a.includes('no')&&blank('dt')) a=a.concat('dt');
      r._ask=manh?['no','dt'].concat(a):a;
    }
    // ── the pieces ──
    function serHtml(keys){ const d=D(), a=lp.alt_read||{}, alt={fs:a.interval_from,fn:a.first_name,ls:a.interval_to,ln:a.last_name};
      const f=(k,cls,ph)=>`<input class="d2-in ${cls}${blank(k)||marks.includes(k)?' need':''}" data-sf="${k}" value="${E(d[k])}" placeholder="${E(sp(ph))}" autocomplete="off" ${cls==='n'?'inputmode="numeric" dir="ltr" maxlength="4"':'dir="auto" maxlength="120"'}>`;
      const line=(t,n,m)=>{ const ks=[n,m].filter(k=>keys.includes(k)); if(!ks.length) return ''; const h=ks.filter(k=>marks.includes(k)&&alt[k]!=null).map(k=>alt[k]);
        return `<div class="d2-spsr${ks.length===1?' solo':''}"><span>${E(sp(t))}</span>${keys.includes(n)?f(n,'n','s_no'):''}${keys.includes(m)?f(m,'t','s_nm'):''}</div>${h.length?`<small dir="auto">${E(sp('also',h.join(' · ')))}</small>`:''}`; };
      const x=line('first','fs','fn')+line('last','ls','ln'); return x?`<div class="d2-spser"><div class="d2-spct">${E(sp('ser'))}</div>${x}<small class="bad" id="d2-spbad"></small></div>`:''; }
    function numHtml(keys){ const d=D(), need=k=>blank(k)?' need':'';
      const n=keys.includes('no')?`<label><span>${E(sp(manh?'m_no':'l_no'))}</span><input class="d2-in big${need('no')}" data-sf="no" value="${E(d.no)}" autocomplete="off" inputmode="numeric" dir="ltr" maxlength="20"></label>`:'';
      const t=keys.includes('dt')?`<label><span>${E(sp(manh?'m_dt':'l_dt'))}</span><input class="d2-in big${manh?need('dt'):''}" data-sf="dt" value="${E(d.dt)}" placeholder="${E(sp('mh_dph'))}" autocomplete="off" inputmode="text" dir="ltr" maxlength="12"><small id="d2-spdt"></small></label>`:'';
      return n||t?`<div class="d2-spnum">${n}${t}</div>`:''; }
    function dtHint(){ const el=$('#d2-spdt'); if(!el) return; const v=String(D().dt).trim(), i=iso(v); el.classList.toggle('bad',!!v&&!i&&dig(v).length>=8);
      el.textContent=i?new Date(i+'T12:00:00').toLocaleDateString(lang()==='ar'?'ar-IQ-u-nu-latn':'en-GB',{day:'numeric',month:'long',year:'numeric'}):(v&&dig(v).length>=8?sp('mh_dbad'):''); }   // the month in words → a swapped day/month is seen at once
    function serHint(){ const el=$('#d2-spbad'); if(el) el.textContent=serBad()?sp('s_bad',dig(D().ls),dig(D().fs)):''; }
    function wireFields(on){ body.querySelectorAll('[data-sf]').forEach(i=>i.oninput=()=>{ const k=i.dataset.sf; D()[k]=i.value; if(SER.includes(k)||(letter&&(k==='no'||k==='dt'))) r._typed=true;
        i.classList.toggle('need',!i.value.trim()&&!(k==='dt'&&!manh)); if(k==='dt') dtHint(); serHint(); on(k); }); dtHint(); serHint(); }
    // ② what the system filled — to read. `skip` = the boxes already on screen
    function tailHtml(skip,fold,noEdit){
      const v=k=>blank(k)?`<i>${E(sp('unread'))}</i>`:`<bdi>${E(D()[k])}</bdi>`, L=[[sp('g_type'),E(typ)]];
      const any=SER.some(k=>!blank(k))||(letter&&(!blank('no')||!blank('dt')));
      if(!any) return noEdit||mode==='type'?'':`<div class="d2-spmore">${lnk('ed_link','data-edit="1"')}</div>`;            // nothing was read → nothing to show, only the way to correct it
      [['first','fs','fn'],['last','ls','ln']].forEach(([t,n,m])=>{ const ks=[n,m].filter(k=>!skip.includes(k)); if(ks.length) L.push([sp(t),ks.every(blank)?v(n):ks.filter(k=>!blank(k)).map(v).join(' · ')]); });
      if(letter){ if(!skip.includes('no')) L.push([sp('l_no'),v('no')]); if(!skip.includes('dt')) L.push([sp('l_dt'),v('dt')]); }
      if(fold) L.push([sp('mh_f'),'<span id="d2-spfold"></span>']);
      if(r._more===undefined) r._more=mode!=='type'&&(oneEye||!!lp.unsure);                                                    // read once only → shown without a click
      return `<div class="d2-spmore"><button class="d2-splnk" type="button" data-more="1" aria-expanded="${!!r._more}">${E(sp(r._more?'less':'more'))}</button>
        <div class="d2-spgot"${r._more?'':' hidden'}><dl>${L.map(([a,b])=>`<div><dt>${E(a)}</dt><dd>${b}</dd></div>`).join('')}</dl>${noEdit?'':lnk('ed_link','data-edit="1"')}</div></div>`; }
    /* «مجلدها» — ONE box (owner 2026-12-23). A legal paper has two routes only: an existing folder or a new one. The box says the route the
       system chose; the arrow opens the other one; «مجلد موجود» opens a small window to search the legal folders (the look of the wizard's «اختر من السجل»).
       The system chooses when there is no doubt (exactly one real match · or none at all → a new one), and leaves the box open when there is.
       `quiet` = ① of a منح: the box stays hidden, ② says what the system chose; a real doubt shows the choices instead (choicesHtml).
       A person's own choice is never changed by the system. Returns {chk,live,confirm}. */
    const whichHtml=()=>`<div id="d2-spwhich"><div class="d2-spct">${E(sp('mh_f'))}</div><div class="d2-sprt" id="d2-sprt"></div><small id="d2-spwarn"></small></div>`;
    const diffs=s=>{ const b=[]; s=s||{};
      if(byRows||(!blank('fn')&&!blank('ln'))){ if(s.ends===0) b.push(sp('w_ends0')); else if(s.ends===1) b.push(sp('w_ends1')); } if(s.count_ok===false&&s.paper_n!=null&&s.folder_n!=null&&+s.paper_n!==+s.folder_n) b.push(sp('w_cnt',s.paper_n,s.folder_n));
      if(s.num==='bad') b.push(s.want_no!=null&&!blank('no')?sp('rv_want',dig(D().no),s.want_no):sp('rv_num_bad')); if(s.date==='bad') b.push(sp('rv_dbad')); if(s.overlap!=null&&s.overlap<.6) b.push(sp('rv_ov',Math.round(s.overlap*100)));
      return b; };
    /* ① «this folder, or a new one?» (owner 2026-12-23): the folders that look like the paper, each with its own button, and «فتح مجلد جديد» once below.
       One press settles it. The box with the arrow + the search window is only in ③, where a person corrects. */
    const choicesHtml=(l,head)=>`${head?`<div class="d2-spct">${E(sp(l.length>1?'ch_hn':'ch_h1'))}</div>`:''}${l.slice(0,CH_MAX).map(c=>{ const s=c.score||{}, why=s.strong?sc(s):diffs(s).join(' · ')||(!byRows&&!serOk()?sp('w_unread'):'');
        return `<div class="d2-spcc"><div class="d2-spcn">${ICON_FOLDER}<span><b><bdi>${NM(c.name)}</bdi></b>${why?`<small>${E(why)}</small>`:''}</span></div>${missHtml(c)}${blHtml(c,1)}<button class="d2-nav${l.length===1?' primary':''}" type="button" data-fold="${c.dossier_id}">${E(sp('ch_add'))}</button></div>`; }).join('')}
      ${l.length>CH_MAX?`<button class="d2-splnk" type="button" data-rest="1">${E(sp('ch_rest',l.length-CH_MAX))}</button>`:''}<button class="d2-nav" type="button" data-fold="new">${E(sp('ch_new'))}</button><small class="bad" data-newwhy="1"></small>`;
    /* the one missing person the منح names: his number, name and passport number — found (another paper of theirs, or the registry) or typed. The box
       stays a box, because in the folder a person added by mistake cannot be taken out. Left empty → «أكمل» in the folder. */
    const missHtml=c=>(r._typed?[]:(r._miss||{})[c.dossier_id]||[]).map((m,i)=>`<div class="d2-spms"><small>${E(sp('ms_no',m.serial))}</small><b><bdi>${NM(m.name)}</bdi></b>
        <input class="d2-in" dir="ltr" autocomplete="off" maxlength="20" placeholder="${E(sp('ms_p'))}" aria-label="${E(sp('ms_p'))}" value="${E(m.passport||'')}" data-ms="${i}"><small data-msw="${i}">${E(m.passport?'✓ '+sp('ms_'+m.src):sp('ms_ask'))}</small></div>`).join('');
    function missRead(card,id){                                          // → [{serial, passport, name}] · null = something typed is wrong
      const l=(r._miss||{})[id]||[], up=t=>String(t||'').replace(/[^A-Za-z0-9]/g,'').toUpperCase(), out=[]; let bad=null;
      card.querySelectorAll('[data-ms]').forEach(i=>{ const m=l[+i.dataset.ms], v=up(i.value), w=card.querySelector(`[data-msw="${i.dataset.ms}"]`); if(!v) return;
        const e=v.length<6||!/\d/.test(v)?'ms_bad':(r._ros||[]).some(x=>up(x.passport)===v)||out.some(o=>o.passport===v)?'ms_dup':''; if(e){ w.textContent=sp(e); w.className='bad'; bad=bad||i; return; }
        out.push({serial:m.serial,passport:v,name:v===up(m.passport)?m.name:m.said}); });
      if(bad){ bad.focus(); return null; } return out; }
    const missAdd=(id,l)=>async()=>{ const left=[]; for(const m of l){ try{ const {error}=await sb.rpc('dossier_short',{p_id:+id,p_serial:m.serial,p_passport:m.passport,p_name:m.name}); if(error) throw error; }catch(e){ console.warn('stamped missing add',e); left.push(m.serial); } }
      return left.length?sp('ms_left',left.join(' · ')):''; };                                                                                        // the same step as «أكمل» in the folder
    /* owner 2027-01-01: the منح names more people than the folder and no paper says WHO → one empty row per missing person (serial, name,
       passport number), the folder's استمارة beside the منح to read them from. The folder's button waits until every row is filled. */
    const haveN=c=>{ const v=(r._fiv||{})[c.dossier_id]; return v&&v.n!=null?v.n:+((c.score||{}).folder_n); };
    const gapOf=c=>{ const s=(c&&c.score)||{}; if(!manh||s.paper_n==null||(s.folder_n==null&&haveN(c)==null)) return 0;
      const k=+s.paper_n-haveN(c)-(r._typed?[]:(r._miss||{})[c.dossier_id]||[]).length; return k>0&&k<=30?k:0; };
    const blHtml=(c,shut)=>{ const k=gapOf(c); if(!k) return ''; const s=c.score, id=c.dossier_id, v=((r._bl=r._bl||{})[id]=r._bl[id]||[]), ks=(r._typed?[]:(r._miss||{})[id]||[]).map(m=>m.serial).join(',');
      return `<div class="d2-spbl" data-bl="${id}" data-of="${+s.paper_n}" data-ks="${E(ks)}"${shut&&!r._blOpen?.[id]&&!v.some(x=>x&&(x.s||x.n||x.p))?' hidden':''}><div class="d2-spblh">${E(sp('bl_gap',+s.paper_n,haveN(c),+s.paper_n-haveN(c)))}</div>${Array.from({length:k},(_,i)=>{ const x=v[i]||{};
        return `<div class="d2-spblr" data-blr="${i}"><small>${E(sp('bl_no',i+1))}</small><div class="d2-spblf"><input class="d2-in" data-blk="s" dir="ltr" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="${E(sp('bl_s'))}" aria-label="${E(sp('bl_s'))}" value="${E(x.s||'')}">`
          +`<input class="d2-in" data-blk="n" dir="ltr" autocomplete="off" maxlength="80" placeholder="${E(sp('bl_n'))}" aria-label="${E(sp('bl_n'))}" value="${E(x.n||'')}"><input class="d2-in" data-blk="p" dir="ltr" autocomplete="off" maxlength="20" placeholder="${E(sp('bl_p'))}" aria-label="${E(sp('bl_p'))}" value="${E(x.p||'')}"></div><small data-blw></small></div>`; }).join('')}</div>`; };
    function blRead(h,loud){                                             // → {ok, list:[{serial,passport,name}]} · the rows nobody touched yet stay quiet unless «loud»
      const id=h.dataset.bl, of=+h.dataset.of, ks=(h.dataset.ks||'').split(',').filter(Boolean).map(Number), fi=(r._fiv||{})[id], out=[], seenS=new Set(ks), seenP=new Set(); let ok=true, bad=null;
      h.querySelectorAll('[data-blr]').forEach(row=>{ const g=k=>row.querySelector(`[data-blk="${k}"]`), si=g('s'), ni=g('n'), pi=g('p'), w=row.querySelector('[data-blw]');
        const s=si.value.trim(), n=ni.value.trim(), p=upP(pi.value), reg=pi.dataset.reg&&pi.dataset.reg===p, any=s||n||pi.value.trim();
        let e='', at=null;
        if(!s||!n&&!reg||!p){ e='bl_need'; at=!s?si:!p?pi:ni; }
        else if(!/^\d{1,4}$/.test(s)||+s<1||+s>of){ e='bl_sbad'; at=si; }
        else if(seenS.has(+s)){ e='bl_sdup'; at=si; }
        else if(p.length<6||!/\d/.test(p)){ e='ms_bad'; at=pi; }
        else if(fi&&fi.pass&&fi.pass.has(p)){ e='bl_pdup'; at=pi; }
        else if(seenP.has(p)){ e='ms_dup'; at=pi; }
        if(e){ ok=false; bad=bad||at; if(any||loud){ w.textContent=e==='bl_sbad'?sp(e,of):sp(e); w.className='bad'; } else { w.textContent=''; w.className=''; } return; }
        seenS.add(+s); seenP.add(p); w.className=''; w.textContent=reg?sp('ms_in',pi.dataset.regn||p):'';
        out.push({serial:+s,passport:p,name:n}); });
      if(!ok&&loud&&bad) bad.focus();
      return {ok,list:out}; }
    const blOk=card=>{ const h=card&&card.querySelector('[data-bl]'); return !h||h.hidden||blRead(h).ok; };   // shut rows: the first press opens them
    function blWire(host,upd){                                           // typing keeps the rows (a repaint redraws them) · a passport the registry knows brings its name
      host.querySelectorAll('[data-bl]').forEach(h=>{ const id=h.dataset.bl; foldInfo(id).then(()=>{ if(h.isConnected) upd(); });
        h.querySelectorAll('[data-blr]').forEach(row=>{ const i=+row.dataset.blr, g=k=>row.querySelector(`[data-blk="${k}"]`), pi=g('p'), ni=g('n');
          const keep=()=>{ (r._bl[id]=r._bl[id]||[])[i]={s:g('s').value,n:ni.value,p:pi.value}; };
          row.querySelectorAll('input').forEach(x=>x.addEventListener('input',()=>{ keep(); upd(); }));
          pi.addEventListener('input',()=>{ const v=upP(pi.value); delete pi.dataset.reg; clearTimeout(pi._t); if(v.length<6) return;
            pi._t=setTimeout(()=>sb.from('persons').select('name_latin').eq('passport_no',v).limit(1).then(({data})=>{ if(!pi.isConnected||upP(pi.value)!==v||!data||!data[0]) return;
              pi.dataset.reg=v; pi.dataset.regn=data[0].name_latin||v; if(!ni.value.trim()&&data[0].name_latin){ ni.value=data[0].name_latin; keep(); } upd(); },()=>{}),350); }); }); }); }
    const blAdd=async(id,l)=>{ const left=[]; for(const m of l.slice().sort((a,b)=>a.serial-b.serial)){       // low serial first → each one lands at its final place
        try{ const {data,error}=await sb.rpc('dossier_short_at',{p_id:+id,p_serial:m.serial,p_passport:m.passport,p_name:m.name}); if(error) throw error; if(!data) throw new Error('no answer'); }catch(e){ console.warn('stamped blank add',e); left.push(m.serial); } }
      return left.length?sp('ms_left',left.join(' · ')):''; };
    async function showIst(id){                                          // the folder's استمارة (or its تعهد) beside the منح
      const g=body.querySelector('.d2-spside'), hold=body.querySelector('.d2-spist'); if(!g||!hold) return;
      const key=id?String(id):''; if(hold.dataset.id===key) return; hold.dataset.id=key;
      const off=()=>{ hold.hidden=true; hold.innerHTML=''; g.classList.remove('d2-sp3'); };
      if(!key) return off();
      const fi=await foldInfo(id); if(!hold.isConnected||hold.dataset.id!==key) return;
      if(!fi.ist) return off();
      const t=sp(fi.ist.t==='istimara'?'ist_t':'ta_t'); hold.innerHTML=copy(t,'d2-spc2',''); hold.hidden=false; g.classList.add('d2-sp3');
      spFill('d2-spc2',fi.ist.path,true); const sc2=hold.querySelector('.d2-scan'); if(sc2) sc2.addEventListener('click',()=>spLight(fi.ist.path,t)); }
    function wireChoices(host,args){                                      // while one is being saved the others wait
      const upd=()=>{ if(host._busy) return; if(host._chk) return host._chk(); host.querySelectorAll('[data-fold]').forEach(b=>{ if(b.dataset.fold!=='new') b.disabled=!blOk(b.closest('.d2-spcc')); }); };
      host.querySelectorAll('[data-fold]').forEach(b=>b.onclick=async()=>{ const id=b.dataset.fold, card=b.closest('.d2-spcc'), ms=card?missRead(card,id):[]; if(!ms) return;
        const bh=id!=='new'&&card&&card.querySelector('[data-bl]');
        if(bh&&bh.hidden){ bh.hidden=false; (r._blOpen=r._blOpen||{})[id]=1; showIst(id); upd(); const i1=bh.querySelector('input'); if(i1) i1.focus(); return; }   // several folders: choosing one opens its empty rows
        const bl=bh?blRead(bh,true):null; if(bl&&!bl.ok) return;
        const then=ms.length||(bl&&bl.list.length)?async()=>[ms.length?await missAdd(id,ms)():'',bl&&bl.list.length?await blAdd(id,bl.list):''].filter(Boolean).join(' · '):null;
        const x=args(id), oth=[...host.querySelectorAll('button,input')].filter(o=>o!==b&&!o.disabled); host._busy=true; oth.forEach(o=>o.disabled=true);
        try{ await go(x,b,then); } finally{ host._busy=false; oth.forEach(o=>o.disabled=false); upd(); } });
      blWire(host,upd); upd(); const f1=host.querySelector('[data-bl]:not([hidden])'); showIst(f1?f1.dataset.bl:null);
      host.querySelectorAll('[data-ms]').forEach(i=>i.oninput=()=>{ const w=i.parentElement.querySelector('[data-msw]'); w.className=''; w.textContent=i.value.trim()?'':sp('ms_ask');
        const v=i.value.replace(/[^A-Za-z0-9]/g,'').toUpperCase(); clearTimeout(i._t); if(v.length<6) return;                                       // whose passport is it? — a slip of one digit may be somebody else
        i._t=setTimeout(()=>sb.from('persons').select('name_latin').eq('passport_no',v).limit(1).then(({data})=>{ if(i.isConnected&&i.value.replace(/[^A-Za-z0-9]/g,'').toUpperCase()===v&&data&&data[0]&&!w.className) w.textContent=sp('ms_in',data[0].name_latin||v); },()=>{}),350); });
      const m=host.querySelector('[data-rest]'); if(m) m.onclick=()=>{ r._edit=true; spRevPaint(); }; }
    function folder(ok,valid,{quiet,args,onPick}={}){
      const box=$('#d2-sprt'), wrap=$('#d2-spwhich'), warn=$('#d2-spwarn'), ch=$('#d2-spch');
      let src=r._all, failed=false, tm=null, seq=0, stale=false;
      if(ch) ch._chk=()=>chk();
      const data=()=>r._typed&&!byRows?Object.assign(serData(),letter?numData():{}):null;
      const chk=()=>{ ok.disabled=!(!failed&&valid()&&r._pick); tell();
        if(ch&&!ch.hidden&&!ch._busy){ const v=!stale&&valid(); ch.querySelectorAll('[data-fold]').forEach(b=>b.disabled=!v||(b.dataset.fold==='new'?!byRows&&!serOk():!blOk(b.closest('.d2-spcc')))); ch.querySelector('[data-newwhy]').textContent=byRows||serOk()?'':sp('mh_need'); } };
      const cur=()=>(src||[]).concat(all).find(c=>String(c.dossier_id)===String(r._pick));
      // the quiet warning: it says what does not fit, it never blocks
      function tell(){ let m=''; const p=r._pick, l=near(src);
        if(failed) m=''; else if(p==='new') m=!byRows&&!serOk()?sp('mh_need'):l.length?sp('w_new'):'';
        else if(p){ const s=(cur()||{}).score||{};
          const unread=!byRows&&!serOk();                                       // a full match needs no warning, unless a person has emptied the serial since
          if(unread&&r._typed) m=sp('w_unread');
          else if(!s.strong){ const b=diffs(s); m=b.length?sp('w_fit',b.join(' · ')):unread?sp('w_unread'):''; } }
        else if(l.length) m=sp('w_like',l.length);
        warn.textContent=m; warn.className=m?'bad':''; }
      function draw(){                                                    // the box itself
        const p=r._pick, fold=$('#d2-spfold');
        if(failed){ box.innerHTML=`<div class="d2-spfail"><span>${E(sp('f_fail'))}</span>${btn('rv_retry','data-again="1"')}</div>`; box.querySelector('[data-again]').onclick=()=>live(0); if(fold) fold.textContent='—'; return chk(); }
        const nm=p&&p!=='new'?`<bdi>${NM(fname(p))}</bdi>`:'';
        if(fold) fold.innerHTML=p==='new'?E(sp('rv_newf')):nm||'—';
        const other=(p!=='new'?`<button type="button" role="option" data-route="new">${E(sp('rv_newf'))}</button>`:''), old=(!nm?`<button type="button" role="option" data-route="old">${E(sp('rt_old'))}</button>`:'');
        box.innerHTML=`<div class="d2-sprt-b${p?'':' need'}"><button type="button" class="d2-sprt-n" data-main="1">${nm?ICON_FOLDER:''}<span>${p==='new'?E(sp('rv_newf')):nm||E(sp('rt_pick'))}</span>${nm?`<em>${E(sp('rt_chg'))}</em>`:''}</button>
          <button type="button" class="d2-sprt-a" data-arrow="1" aria-haspopup="listbox" aria-expanded="false" title="${E(sp('rt_more'))}">▾</button></div><div class="d2-sprt-m" role="listbox" hidden>${old}${other}</div>`;
        const menu=box.querySelector('.d2-sprt-m'), arrow=box.querySelector('[data-arrow]');
        const flip=on=>{ menu.hidden=!on; arrow.setAttribute('aria-expanded',on); document.removeEventListener('pointerdown',away,true); if(on) document.addEventListener('pointerdown',away,true); };
        const away=e=>{ if(!box.isConnected||!box.contains(e.target)) flip(false); };
        arrow.onclick=()=>flip(menu.hidden);
        box.querySelector('[data-main]').onclick=()=>p==='new'?flip(menu.hidden):(flip(false),windowOpen());   // a folder's name (or «اختر المجلد») → the window
        menu.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{ flip(false); if(b.dataset.route==='new') choose('new'); else windowOpen(); });
        if(onPick) onPick(p,cur(),!!(ch&&!ch.hidden)); chk(); }
      const choose=v=>{ r._pick=v; r._picked=true; draw(); };
      const list=(l,found)=>{ failed=!l; stale=false; if(l){ src=l; known(l); if(!r._typed) r._all=l; }
        const n=near(l), st=n.filter(c=>c.score.strong), had=r._picked&&r._pick;
        if(!had){ r._picked=false; r._pick=failed?null:st.length===1?st[0].dossier_id:!n.length&&(byRows||serOk())?'new':null; }
        const doubt=!!quiet&&!failed&&!had&&n.length>0&&(st.length!==1||!!found);                                              // ① a real doubt → the choices take the place of «تأكيد»
        wrap.hidden=!!quiet&&!failed&&!had; if(ch){ ch.hidden=!doubt; ok.parentElement.hidden=doubt; ch.innerHTML=doubt?choicesHtml(n,1):''; if(doubt) wireChoices(ch,args); } draw(); };
      const live=wait=>{ clearTimeout(tm); ok.disabled=true; stale=true; if(ch&&!ch._busy) ch.querySelectorAll('[data-fold]').forEach(b=>b.disabled=true); const me=++seq; tm=setTimeout(async()=>{ const l=r._typed&&!byRows&&!serOk()?[]:await search(data());
          if(me===seq&&here()&&box.isConnected) list(l); },wait); };
      /* the window: the folder list's OWN search bar + «تصفية» (barHtml …), the folders that look like this paper first, then all in the list's order.
         One press chooses and closes; «تأكيد» stays the person's */
      function windowOpen(){
        const m=document.createElement('div'); m.className='d2-sppk'; $('#d2-sprv').appendChild(m);
        m.innerHTML=`<div class="pk-box" role="dialog" aria-modal="true" aria-label="${E(sp('pk_t'))}"><div class="pk-hd"><b>${E(sp('pk_t'))}</b><span class="spacer"></span><button class="icon" type="button" data-px="1" title="${E(sp('rv_close'))}">✕</button></div>
          <div class="d2-spbar">${barHtml('d2w-')}${barMore('d2w-')}</div><div class="pk-list"></div></div>`;
        const box2=m.querySelector('.pk-list'), S={rows:[],q:'',mode:'',mem:null,y:0,mo:0}; let info=null, cand=src&&src.length?src:all;
        const fill=()=>{ const by=new Map(cand.map(c=>[Number(c.dossier_id),c]));
          S.rows=!info?cand.slice().sort((a,b)=>b.dossier_id-a.dossier_id):info.filter(d=>by.has(Number(d.dossier_id))).map(d=>({...d,score:by.get(Number(d.dossier_id)).score})); };
        const close=()=>{ m.remove(); document.removeEventListener('keydown',key,true); }, key=e=>{ if(!m.isConnected) return close(); if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(); } };
        const paint=()=>{ if(!m.isConnected) return; if(S.mode==='date') paintDate(S,'d2w-');
          const open=S.rows.filter(barHit(S)), why=barWhy(S), top=near(open), rest=open.filter(c=>!top.includes(c));
          const row=(d,n)=>`<button type="button" class="pk-row d2-sppr${String(d.dossier_id)===String(r._pick)?' on':''}" data-fid="${d.dossier_id}">${ICON_FOLDER}<span class="pk-who"><b><bdi>${NM(d.name)}</bdi></b><small>${n?E(sc(d.score)):d.created_at?`${fmtDay(d.created_at)} · ${!d.n&&+d.sig_n?waitN(d.sig_n):t2('members',d.n)}`:''}${why(d)}</small></span></button>`;
          box2.innerHTML=open.length?(top.length?`<div class="d2-spph">${E(sp('pk_near'))}</div>${top.map(d=>row(d,1)).join('')}`:'')+(rest.length?`${top.length?`<div class="d2-spph">${E(sp('pk_all'))}</div>`:''}${rest.slice(0,200).map(d=>row(d)).join('')}`:'')
            :`<div class="pk-empty">${E(!info&&S.mode?'…':S.rows.length?barNone(S):sp('pk_none'))}</div>`; };
        const allp=()=>{ barPaint(S,'d2w-'); paint(); };
        box2.onclick=e=>{ const b=e.target.closest('[data-fid]'); if(!b) return; const id=+b.dataset.fid; known(cand); close(); if(here()&&box.isConnected) choose(id); };
        barWire(S,'d2w-',paint,allp,m); fill(); allp();
        m.querySelector('[data-px]').onclick=close; m.addEventListener('click',e=>{ if(e.target===m) close(); }); document.addEventListener('keydown',key,true); if(matchMedia('(pointer:fine)').matches) $('#d2w-q').focus();
        // a folder saved a minute ago is here too, and a deleted one is not (the same facts and order as the list)
        Promise.all([search(r._typed&&!byRows&&!serOk()?null:data()),sb.from('legal_dossiers').select('dossier_id,name,status,created_at,st_no:header->>st_no,sig_n:header->sig->>n,legal_dossier_members(count)')
            .is('archived_at',null).neq('status','archived').order('updated_at',{ascending:false}).limit(1000).then(x=>x.error?null:x.data,()=>null)]).then(([l,d])=>{ if(!m.isConnected) return;
          if(l) cand=l; if(Array.isArray(d)&&d.length) info=d.map(x=>({...x,n:(x.legal_dossier_members&&x.legal_dossier_members[0]&&x.legal_dossier_members[0].count)||0}));
          fill(); if(S.mode==='emp') loadMembers(S,paint); allp(); }); }
      if(r._typed) live(0); else list(r._all);
      return {chk,live:()=>live(450),
        async confirm(send){                                             // the system's own «new folder» → one more look: its folder may have been saved while this page was open
          if(r._pick==='new'&&!r._picked){ const old=ok.innerHTML; busyBtn(ok,true); const l=await search(data()); if(!here()||!box.isConnected) return; busyBtn(ok,false,old);
            if(!l||near(l).length){ if(l) say(sp('f_now')); list(l,true); if(!quiet) wrap.hidden=false; return; } }
          send(); }}; }
    // what the person leaves with a folder: an existing one may be chosen though the serial cannot be read (then the folder says so) · a new one needs it
    const serBit=()=>byRows?{}:r._pick!=='new'&&!serOk()?{unclear:true}:serData();

    // ── ① one question per paper ──
    function spRevType(){
      const two=/^type:(\w+)/.exec(lp.unsure||''), unk=r.paper_type==='unknown', other=two&&two[1]!==r.paper_type?two[1]:null, open=unk||r._other;
      const T=['istimara','taahud','taiid','alaqat','manh','passport','visa'], b1=t=>`<button class="d2-nav" type="button" data-type="${t}">${E(SP_TYPE(t))}</button>`;
      const no='<button class="d2-nav" type="button" data-other="1">'+E(sp(other?'ty_else':'ty_no'))+'</button>';
      if(open) side(sp(unk?'ty_q':'ty_ask'),`<div class="d2-sptypes">${T.filter(t=>unk||(t!==r.paper_type&&t!==other)).map(t=>`<button class="d2-chip" type="button" data-type="${t}">${E(SP_TYPE(t))}</button>`).join('')}</div>`,
        btn('ty_none','data-none="1"')+(unk?'':lnk('ty_back','data-unother="1"')));
      else if(other) side(sp('ty_two',typ,SP_TYPE(other)),'',b1(r.paper_type)+b1(other)+no,tailHtml([],false));
      else side(sp('ty_guess',typ),'',`<button class="d2-nav primary" type="button" data-type="${E(r.paper_type)}">${E(sp('ty_yes'))}</button>`+no,tailHtml([],false));
      body.querySelectorAll('[data-other]').forEach(b=>b.onclick=()=>{ r._other=true; spRevPaint(); });
      body.querySelectorAll('[data-unother]').forEach(b=>b.onclick=()=>{ r._other=false; spRevPaint(); });
    }
    function spRevFill(){
      const ask=r._ask, ser=ask.some(k=>SER.includes(k)), no=ask.includes('no'), empty=SER.every(k=>((r.score||{}).need||[]).includes(k))&&!letter;
      side(empty?sp('fi_empty',typ):sp(ser&&no?'fi_both':no?'fi_no':'fi_q'),serHtml(ask)+numHtml(ask),btn('mh_go','id="d2-spok"',1),tailHtml(ask,false));
      const ok=$('#d2-spok'), chk=()=>{ ok.disabled=!((!ser||serOk())&&!serBad()&&(!no||noOk())&&(blank('dt')||dtOk()||!ask.includes('dt'))); };
      wireFields(chk); chk();
      ok.onclick=()=>go({p_choice:'fill',p_data:Object.assign(serData(),no?numData():{})},ok);
    }
    function spRevManh(){                                                 // every منح: a person types its number and date; the rest only when it is not sure
      const ask=r._ask;
      side(sp('mh_q')+(ask.length>2?' · '+sp('fi_q'):''),numHtml(ask)+serHtml(ask)+whichHtml()+'<div id="d2-spbl"></div><div class="d2-spch" id="d2-spch" hidden></div>',btn('mh_go','id="d2-spok"',1),tailHtml(ask,true));
      const args=p=>{ const x=Object.assign(p==='new'||serOk()?serData():{unclear:true},numData()); return p==='new'?{p_choice:'new',p_data:x}:{p_folder:+p,p_data:x}; };
      const blBox=()=>{ const h=$('#d2-spbl'); return h&&h.firstElementChild; };
      let F=null;
      const onPick=(p,c,doubt)=>{ const h=$('#d2-spbl'); if(!h) return; const k=!doubt&&p&&p!=='new'&&c?gapOf(c):0, key=k?p+':'+k:'';   // a chosen folder that is short of people
        if(h.dataset.key!==key){ h.dataset.key=key; h.innerHTML=k?`<div class="d2-spcc">${blHtml(c,1)}</div>`:''; h.hidden=!k||!!(h.querySelector('[data-bl]')||{}).hidden; if(k) blWire(h,()=>F&&F.chk()); }
        if(!doubt){ const o=h.querySelector('[data-bl]:not([hidden])'); showIst(o?p:null); }
        if(!doubt&&p&&p!=='new'&&c&&!(r._fiv||{})[p]) foldInfo(p).then(()=>{ if(r._pick===p&&F){ onPick(p,c,false); F.chk(); } },()=>{}); };
      const ok=$('#d2-spok'); F=folder(ok,()=>noOk()&&dtOk()&&!serBad()&&(r._pick!=='new'||serOk())&&(r._pick==='new'||blOk(blBox())),{quiet:true,args,onPick});
      wireFields(k=>SER.includes(k)?F.live():F.chk());
      ok.onclick=()=>{ const bh=r._pick!=='new'&&blBox()&&blBox().querySelector('[data-bl]');
        if(bh&&bh.hidden){ bh.hidden=false; (r._blOpen=r._blOpen||{})[r._pick]=1; $('#d2-spbl').hidden=false; showIst(r._pick); F.chk(); const i1=bh.querySelector('input'); if(i1) i1.focus(); return; }   // the folder is chosen → now its rows + its istimara
        const bl=bh?blRead(bh,true):null; if(bl&&!bl.ok) return;
        F.confirm(()=>go(args(r._pick),ok,bl&&bl.list.length?()=>blAdd(r._pick,bl.list):null)); };
      const f=body.querySelector('[data-sf="no"]'); if(f&&!f.value&&!keep&&matchMedia('(pointer:fine)').matches) f.focus({preventScroll:true});
    }
    // ── ③ the whole form, from its beginning ──
    function spRevEdit(){
      const T=['istimara','taahud','taiid','alaqat','manh','passport','visa'], num=manh||letter?numHtml(['no','dt']):'';
      side(sp('ed_q'),`<div class="d2-spct">${E(sp('g_type'))}</div><div class="d2-sptypes">${T.map(t=>`<button class="d2-chip${t===r.paper_type?' on':''}" type="button" ${t===r.paper_type?'aria-current="true"':`data-type="${t}"`}>${E(SP_TYPE(t))}</button>`).join('')}</div>`
          +(byRows?'':serHtml(SER))+num+whichHtml(),
        btn('mh_go','id="d2-spok"',1)+btn('ty_back','data-unedit="1"'),
        `<div class="d2-spaside">${E(sp('as_q'))} <button class="d2-splnk" type="button" data-none="1">${E(sp('rv_aside'))}</button></div>`);   // not a route: small, by itself, for a paper that belongs nowhere
      const ok=$('#d2-spok');
      const valid=()=>{ const isNew=r._pick==='new'; if(!byRows&&(serBad()||(isNew&&!serOk()))) return false;
        if(manh) return noOk()&&dtOk(); if(letter) return (blank('dt')||dtOk())&&(blank('no')?!isNew:noOk()); return true; };
      const F=folder(ok,valid);
      wireFields(k=>SER.includes(k)||letter?F.live():F.chk());
      ok.onclick=()=>F.confirm(()=>go(Object.assign(r._pick==='new'?{p_choice:'new'}:{p_folder:+r._pick},byRows?{}:{p_data:Object.assign(serBit(),numData())}),ok));
      body.querySelector('[data-unedit]').onclick=()=>{ const n=manh?{no:D().no,dt:D().dt}:{}; r._edit=r._typed=r._picked=false; r._pick=null; r._d=null; Object.assign(D(),n); spRevPaint(); };   // back = the reading as it was
    }
    const askNone=()=>{ const dr=r.score&&r.score.draft;                 // a wizard's unsaved draft looks like its folder
      side(dr?sp('rv_draft',typ,dr):sp('rv_nomatch',typ),'',btn('rv_retry','data-retry="1"',1)+btn('rv_newf','data-new="1"'),tailHtml([],false)); };
    function spRevWhich(){                                                // a real doubt about the folder → the choices, one press
      const l=near(r._all); if(!l.length) return askNone();               // the folder it looked like is gone since
      side(sp(l.length>1?'ch_many':'ch_one',typ),`<div class="d2-spch" id="d2-spch">${choicesHtml(l)}</div>`,'',tailHtml([],false));
      wireChoices($('#d2-spch'),p=>p==='new'?{p_choice:'new'}:{p_folder:+p});
    }

    if(r._edit) spRevEdit();
    else if(mode==='type') spRevType(); else if(mode==='fill') spRevFill(); else if(mode==='manh') spRevManh();
    else if(mode==='third'){
      let cur=null;
      try{ const {data}=await sb.from('legal_dossier_papers').select('link_id,legal_papers(scan_path)').eq('dossier_id',r.dossier_id).eq('paper_type',r.paper_type).eq('state','stamped').maybeSingle(); cur=data; }catch(_){}
      if(!live1()) return;
      keep=false;
      body.innerHTML=`<p class="d2-spq">${E(sp('rv_third',typ,fname(r.dossier_id)))}</p>
        <div class="d2-spgrid">${cur?copy(sp('rv_cur'),'d2-spc0',`<button class="d2-nav" type="button" data-pick="${cur.link_id}">${E(sp('rv_this'))}</button>`):''}
          ${copy(sp('rv_new'),'d2-spc1',`<button class="d2-nav" type="button" data-pick="${r.link_id}">${E(sp('rv_this'))}</button>`)}</div>
        <div class="d2-spfoot"><button class="d2-nav" type="button" data-none="1">${E(sp('rv_none'))}</button></div>`;
      if(cur&&cur.legal_papers) spFill('d2-spc0',cur.legal_papers.scan_path,true);
    } else if(!r._all){                                                  // which folder? — and the search itself failed
      side(sp('f_fail'),'',btn('rv_retry','data-look="1"',1)); body.querySelector('[data-look]').onclick=()=>spRevPaint();
    } else if(mode==='nomatch') askNone();
    else spRevWhich();
    if(!live1()) return;
    body.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>go({p_pick:+b.dataset.pick},b));
    body.querySelectorAll('[data-none]').forEach(b=>b.onclick=()=>go({p_choice:'none'},b));
    body.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>go({p_choice:'new'},b));
    body.querySelectorAll('[data-retry]').forEach(b=>b.onclick=()=>go({p_choice:'retry'},b));
    body.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>asType(b.dataset.type,b));
    body.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{ r._edit=true; spRevPaint(); });
    body.querySelectorAll('[data-more]').forEach(b=>b.onclick=()=>{ r._more=!r._more; b.setAttribute('aria-expanded',r._more); b.textContent=sp(r._more?'less':'more'); b.parentElement.querySelector('.d2-spgot').hidden=!r._more; });
    if(keep) return;                                                     // the scan is already on screen
    spFill('d2-spc1',lp.scan_path,true);
    body.querySelectorAll('.d2-scan').forEach(s=>s.addEventListener('click',()=>{ const id=s.id, p=id==='d2-spc1'?lp.scan_path:null; if(p) spLight(p,typ); }));
  }
  function spRevClose(){
    const w=$('#d2-sprv'); if(w){ w.classList.remove('on'); w.innerHTML=''; }
    const s=SPR; SPR=null; if(!s) return;
    if(!s.mine&&has('sb')) loadList();
    if(s.onDone) s.onDone(s.n);
  }

  /* ── READ MODE (see RO above): the pages ②…⑥ of one folder, read-only, for V3's screen ─────────────────── */
  const RO_PAPER={3:'istimara',4:'taahud',5:'station',6:'pr'};          // = wizGo's step → paper
  let roSeq=0;
  const roPost=m=>{ try{ window.parent.postMessage(Object.assign({d2r:1},m),location.origin); }catch(_){} };
  function roLock(){                                                    // every field locked; the look is untouched
    const ov=$('#d2-wiz'); if(!ov) return;
    ov.querySelectorAll('input,textarea').forEach(i=>{ i.readOnly=true; i.tabIndex=-1; });
    ov.querySelectorAll('[contenteditable]').forEach(el=>el.setAttribute('contenteditable','false'));
  }
  function roGo(s,show){ if(!W) return; if(SP_STEP[+s]){ W._sv=W._sv||{}; W._sv[SP_STEP[+s]]=show==='stamp'?'stamp':'orig'; } if(s==='m'){ W.step='m'; const o=$('#d2-wiz'); if(o) o.scrollTop=0; wizPaint(); return; } s=Math.max(2,Math.min(6,+s||2)); if(RO_PAPER[s]) W.paper=RO_PAPER[s]; W.step=s; const ov=$('#d2-wiz'); if(ov) ov.scrollTop=0; wizPaint(); }
  async function roOpen(id,step){
    const seq=++roSeq; id=(+id)||id;
    if(has('istLoadDefaults')){ try{ await istLoadDefaults(); }catch(_){} }
    let d=null, members=[];
    try{
      const a=await sb.from('legal_dossiers').select('*').eq('dossier_id',id).maybeSingle(); if(a.error) throw a.error; d=a.data;
      const b=await sb.from('legal_dossier_members').select('*').eq('dossier_id',id).order('serial',{ascending:true}); if(b.error) throw b.error; members=b.data||[];
    }catch(e){ console.warn('door2 read',e); }
    if(seq!==roSeq) return;
    if(!d){ roPost({op:'opened',id,ok:false}); return; }
    W=wizState(d,members);
    if(d.header&&d.header.photo) W.photo=d.header.photo;                 // = wizOpen
    else if(has('istRepPhoto')){ try{ W.photo=await istRepPhoto()||null; }catch(_){} }
    if(seq!==roSeq) return;
    let ov=$('#d2-wiz'); if(!ov){ ov=document.createElement('div'); ov.id='d2-wiz'; document.body.appendChild(ov); }
    ov.classList.add('on','d2-ro','d2-bare'); document.body.style.overflow='hidden';
    await stpLoad(W.id); if(seq!==roSeq) return;
    roGo(step); roPost({op:'opened',id,ok:true,stamped:Object.keys(STP.by).filter(t=>!stpOnlyT(t)),only:Object.keys(STP.by).filter(t=>stpOnlyT(t))});   // V3 draws dots from this: two dots for «stamped», one ✓ dot for «only» (scenario 2, owner 2026-12-30)
  }
  function roInit(){
    document.documentElement.classList.add('d2-readmode');
    window.addEventListener('message',e=>{ const m=e.data;
      if(e.origin!==location.origin||e.source!==window.parent||!m||!m.d2r) return;
      if(m.op==='open') roOpen(m.id,m.step);
      else if(m.op==='step'){ MARK=(m.mark&&W)?{id:W.id,pid:m.mark.pid||null,pass:m.mark.pass||null,q:m.mark.q?String(m.mark.q).toLowerCase():null}:null;
        if(m.flash&&W) FLASH={id:W.id,q:String(m.flash).toLowerCase()}; roGo(m.step,m.show); } });
    document.addEventListener('click',e=>{ if(!W||!W.id) return; const id=W.id;
      if(e.target.closest('#d2-ro-pc')) pickDevice(false,fs=>roPost({op:'addpeople',id,src:'pc',files:fs}));
      else if(e.target.closest('#d2-ro-reg')) roPost({op:'addpeople',id,src:'reg'});
      else if(e.target.closest('#d2-ro-fix')) roPost({op:'addpeople',id,src:'fix'});      // scenario 2: the missed row is typed in the live wizard, on ②
      else if(W.status==='draft'){ const f=e.target.closest('#d2-wiz input,#d2-wiz textarea,#d2-wiz [contenteditable]');   // «مسودة» (owner 2026-12-25): a tap on any field goes on writing there, in the live wizard; a saved folder stays read-only
        if(f) roPost({op:'addpeople',id,src:'edit',step:W.step,at:{id:f.id||null,ri:f.dataset.ri||null,rk:f.dataset.rk||null,sth:f.dataset.sth||null}}); } });
    document.addEventListener('keydown',e=>{ if(e.key==='Escape'||e.key==='ArrowLeft'||e.key==='ArrowRight'){ e.preventDefault(); roPost({op:'key',key:e.key}); } });   // V3's keys work here too
    (async()=>{ for(let i=0;i<400&&!has('sb');i++) await new Promise(r=>setTimeout(r,50));
      if(!has('sb')){ roPost({op:'opened',id:RO,ok:false}); return; }
      roOpen(RO,+new URLSearchParams(location.search).get('step')||2); })();
  }
  /* ── ADD MODE (see AD above): V3's «إضافة» = the live UI's own add ─────────────────────────────────────── */
  const adPost=m=>{ try{ window.parent.postMessage(Object.assign({d2r:1,add:1},m),location.origin); }catch(_){} };
  // for now V3 takes passports (pictures · PDF) and compressed files only — no Word/Excel legal papers (owner 2026-12-19)
  const AD_ACCEPT='image/*,application/pdf,.zip,.rar,.7z,.tar,.tgz,.gz,.bz2,.xz,.tbz2,.txz,application/zip,application/x-zip-compressed,application/x-rar-compressed,application/vnd.rar,application/x-7z-compressed,application/x-tar,application/gzip,application/x-gzip,application/x-bzip2,application/x-xz';
  function adPeople(){
    const ik=$('#intake'); if(!ik||!has('openIntake')) return adPost({op:'closed',what:'people'});
    const inp=$('#dz-input'); if(inp) inp.accept=AD_ACCEPT;
    const s=$('#dz-s'); if(s){ s.textContent=''; s.hidden=true; }      // owner 2026-12-21: one line only — «انقر أو اسحب الملفات هنا»
    openIntake(); adPost({op:'shown',what:'people'});
  }
  /* «مراجعة» in V3 (owner 2026-12-20): the review opens STRAIGHT on the case and, once it is confirmed, the next one
     opens by itself until none are left. It is the live UI's own REVIEW WALK (_rvWalk → rvOpenAt → ikDoAdd →
     rvAfterCommit), only handed a different queue: the signed-in person's OWN passports/visas waiting for review
     (never the shared backlog). The same walk serves a card's «مراجعة ›» inside the add box, starting at that card. */
  let adMode=null, ADQ={since:null,kinds:['passport','visa']};   // V3 sends its rule (since · kinds) with every request — ONE rule for its count and this walk
  async function adMine(){
    try{ const {data:s}=await sb.auth.getSession(), me=s&&s.session&&s.session.user&&s.session.user.email; if(!me) return [];
      let q=sb.from('v_intake_ledger').select('job_id,doc_type,kind,image_hash,image_path,fields,status,created_at')
        .eq('bucket','review').in('kind',ADQ.kinds).eq('created_by',String(me).toLowerCase());
      if(ADQ.since) q=q.gte('created_at',ADQ.since);
      const {data,error}=await q.order('created_at',{ascending:true}).limit(200);
      if(error) throw error; return data||[];
    }catch(e){ console.warn('v3 review queue',e); return []; }
  }
  async function adWalk(rows,firstJob){
    if(!has('rvOpenAt')||!rows.length) return false;
    const i=firstJob?rows.findIndex(r=>String(r.job_id)===String(firstJob)):0; if(i<0) return false;
    const ord=rows.slice(i).concat(rows.slice(0,i));
    _rvWalk={items:ord.map(r=>({kind:r.kind,hash:r.image_hash||(r.fields&&r.fields.scan_hash)||'',job_id:r.job_id,row:r})),pos:0};
    await rvOpenAt(0); return true;
  }
  async function adReview(){
    const rows=await adMine();
    if(!rows.length){ say(lang()==='ar'?'لا شيء بانتظار مراجعتك':'Nothing waiting for your review'); return adPost({op:'closed',what:'review',n:0}); }
    adMode='review'; await adWalk(rows); adPost({op:'shown',what:'review',n:rows.length});
  }
  function adReviewHooks(){
    // what the walk commits is also ticked in the add box (the walk opens by job, so the box's own card is told here)
    if(typeof window.rvAfterCommit==='function'){ const after0=window.rvAfterCommit;
      window.rvAfterCommit=async function(){ try{ const it=_rvWalk&&_rvWalk.items[_rvWalk.pos], ik=has('IK')?(0,eval)('IK'):[];
          if(it) for(const x of ik){
            if((x.job&&String(x.job.job_id)===String(it.job_id))||(it.hash&&x.hash===it.hash)){ x.state='landed'; x.stage=null; if(x.hash&&has('_ikPending')) delete (0,eval)('_ikPending')[x.hash]; }
            if(x.kids) for(const k of x.kids) if(String(k.job_id)===String(it.job_id)){ k.status='done'; x.kidsSettled=false; } }
        }catch(_){}
        return after0.apply(this,arguments); }; }
    // a card's «مراجعة ›» in the add box → the same walk, starting at that card (falls back to the single card if it is not in the queue)
    document.addEventListener('click',async e=>{
      const b=e.target.closest('#intake [data-review],#intake [data-kidreview]'); if(!b) return;
      let jid=b.getAttribute('data-kidreview');
      if(!jid){ try{ const ik=(0,eval)('IK'), c=ik.find(x=>x.id===+b.dataset.review); jid=c&&c.job&&c.job.job_id; }catch(_){} }
      if(!jid) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if(!await adWalk(await adMine(),jid)){ if(b.hasAttribute('data-kidreview')) openKidReview(jid); else openIkReview(+b.dataset.review); }
    },true);
    // the walk is over (last case confirmed, or ✕) → back to V3, but only when V3 opened it as «مراجعة»
    const rv=$('#ikreview'); if(rv) new MutationObserver(()=>{ if(adMode!=='review'||rv.classList.contains('on')) return;
      setTimeout(()=>{ if(adMode==='review'&&!rv.classList.contains('on')){ adMode=null; adPost({op:'closed',what:'review'}); } },250);
    }).observe(rv,{attributes:true,attributeFilter:['class']});
  }
  /* An employee's FILES for V3's card (owner 2026-12-20): «عرض» opens his passport / visa file (the original, in a new tab); «طباعة» prints his passport
     + visa files, then the papers of the LAST MADE live legal folder he is in (Door 2 only). All the live UI's own engines: fetchEmployee (the ONE
     employee loader) → PRINT_DOCS (which file is his passport / his CURRENT visa) → scanImagesAll (a PDF → its pages) →
     Door 2's print service (the folder's استمارة + تعهد, one copy each, no other employee's passport). V3 only shows the pages. */
  const adScale=3.5;                                        // = the print dossier's scale, so a view then a print reuse the cache
  function adPaths(d,kind,key){
    const doc=(PRINT_DOCS||[]).find(x=>x.scanTitle===(kind==='visa'?'pv_visa':'pv_passport')); if(!doc) return [];
    let recs=doc.records(d.p,d.vs).filter(r=>r&&doc.has(r));
    if(kind==='visa'&&key){ const hit=recs.filter(r=>String(r.visa_no)===String(key)); if(hit.length) recs=hit; }
    return recs.map(r=>doc.scan(r)).filter(Boolean);
  }
  async function adPages(paths){ const out=[]; for(const ph of paths){ try{ (await scanImagesAll(ph,0,adScale)).filter(Boolean).forEach(s=>out.push(s)); }catch(e){ console.warn('v3 file',e); } } return out; }
  async function adFile(m){   // «عرض» = the ORIGINAL file, as the live UI's «عرض» opens it (openDocScan → docUrl: a signed link, opened as-is)
    const d=await fetchEmployee(m.pid); if(!d) throw new Error('nf');
    const urls=[], fn=docNames(d.p,d.vs); for(const ph of adPaths(d,m.kind,m.key)){ const u=await docUrlNamed(ph,fn[ph]); if(u) urls.push(u); }
    return {urls};
  }
  async function adNewest(pid){                 // his live Door 2 folders, newest first → the newest that HAS papers + the newer unfinished ones' names
    const {data:ms}=await sb.from('legal_dossier_members').select('dossier_id,name,passport_no').eq('person_id',pid);
    const ids=[...new Set((ms||[]).map(x=>x.dossier_id))]; if(!ids.length) return {f:null,skipped:[]};
    const {data:ds}=await sb.from('legal_dossiers').select('dossier_id,name,files,build,created_at').in('dossier_id',ids).is('archived_at',null)
      .order('created_at',{ascending:false});
    const live=ds||[], at=live.findIndex(isReady);
    const f=at<0?null:live[at], me=f&&(ms||[]).find(x=>x.dossier_id===f.dossier_id);   // HIS row in that folder = what its papers print
    return {f, mark:me?[me.passport_no,me.name].filter(Boolean):[], skipped:live.slice(0,at<0?live.length:at).map(f=>f.name||('#'+f.dossier_id))};
  }
  /* SPEED (owner 2026-12-20: «it takes a noticeable time to open the print»). Measured: one passport/visa PDF → print pages ≈ 1.4 s
     (pdf.js + JPEG), and the folder's papers need the print service, which converts the Word papers again after it has slept.
     So the card's opening prepares: the service is warmed for his newest folder (Door 2's own pWarm), and on a computer his
     passport + visa pages are rendered while he reads the card; «طباعة» then runs whatever is left side by side. */
  const ADP={pid:null,at:0,emp:null,scans:null}, ADF={pid:null,at:0,p:null};
  function adPrepScans(pid,force){
    if(!force&&ADP.pid===pid&&ADP.scans&&Date.now()-ADP.at<300000) return ADP;
    ADP.pid=pid; ADP.at=Date.now(); ADP.emp=fetchEmployee(pid);
    ADP.scans=ADP.emp.then(d=>d?Promise.all([adPages(adPaths(d,'passport')),adPages(adPaths(d,'visa'))]):[[],[]]);
    ADP.scans.catch(()=>{ if(ADP.pid===pid) ADP.pid=null; }); return ADP;
  }
  function adPrepFolder(pid,tok,force){        // his newest folder's papers, fetched once from the print service (it converts them while he reads the card)
    if(!force&&ADF.pid===pid&&ADF.p&&Date.now()-ADF.at<300000) return ADF.p;
    ADF.pid=pid; ADF.at=Date.now(); ADF.p=adFolderPages(pid,tok);
    ADF.p.then(r=>{ if(ADF.pid===pid&&r.pages.length===0&&r.skipped.length) ADF.pid=null; },()=>{ if(ADF.pid===pid) ADF.pid=null; });
    return ADF.p;
  }
  async function adPrep(m){
    const {data:{session}}=await sb.auth.getSession(); if(!session) return {};
    adPrepFolder(m.pid,session.access_token,true);
    if(!isPhone()) adPrepScans(m.pid,true);         // a phone renders on the tap (no heavy work while the card is only read)
    return {};
  }
  /* V3 cover «طباعة» (owner 2026-12-20: «exactly as the Admin UI's Door 2 print»): the SAME job pRun sends — the copies this PC
     remembers in Door 2's drawer (استمارة · تعهد · تأييد · علاقات) + the members' passports — as the print page; V3 prints it. */
  async function adFolderCounts(m){            // V3's drawer opens: Door 2's remembered copies + how many employees / passports (= pCounts)
    const id=+m.id; pWarm(id);
    const {data,error}=await sb.from('legal_dossier_members').select('passport_jpg').eq('dossier_id',id); if(error) throw error;
    P.cnt[id]={n:(data||[]).length,np:(data||[]).filter(x=>x.passport_jpg).length};
    return {ist:P.ist,taa:P.taa,sta:P.sta,pr:P.pr,pass:P.pass,n:P.cnt[id].n,np:P.cnt[id].np};
  }
  async function adFolderPrint(m){
    if(m.c&&typeof m.c==='object'){ const c=v=>Number.isInteger(v)?Math.max(0,Math.min(50,v)):null;   // the numbers chosen in V3's drawer → remembered like Door 2's own
      ['ist','taa','sta','pr'].forEach(k=>{ if(c(m.c[k])!==null) P[k]=c(m.c[k]); }); if(typeof m.c.pass==='boolean') P.pass=m.c.pass; pSave(); }
    const {data:{session}}=await sb.auth.getSession(); if(!session) throw new Error('signin');
    const ac=new AbortController(), to=setTimeout(()=>ac.abort(),150000); let res;
    try{ res=await fetch(D2_PRINT+'/print',{method:'POST',signal:ac.signal,headers:{'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'},
      body:JSON.stringify({dossier_id:+m.id,istimara:P.ist,taahud:P.taa,station:P.sta,pr:P.pr,passports:P.pass,as:'html'})}); } finally{ clearTimeout(to); }
    if(!res.ok){ let e=''; try{ e=(await res.json()).error||''; }catch(_){} throw new Error(e||('http '+res.status)); }
    return {html:await res.text(), pages:+res.headers.get('X-Print-Pages')||0};
  }
  async function adFolderPages(pid,tok){        // [{src,l,p}] of his LAST MADE live folder (owner 2026-12-20: only the newest, never all) + its name if not built yet
    const pages=[];                               // «legal paper» in V3 = his place in a Door 2 legal folder — never Door 1's batches
    // the newest folder that HAS papers; a newer one still a draft / building is named in the note, never printed half-made
    const nw=await adNewest(pid), skipped=nw.skipped;
    for(const f of (nw.f?[nw.f]:[])){
      try{
        const ac=new AbortController(), to=setTimeout(()=>ac.abort(),150000); let res;
        try{ res=await fetch(D2_PRINT+'/print',{method:'POST',signal:ac.signal,headers:{'Authorization':'Bearer '+tok,'Content-Type':'application/json'},
          body:JSON.stringify({dossier_id:f.dossier_id,istimara:1,taahud:1,station:f.files&&f.files.station?1:0,pr:f.files&&f.files.pr?1:0,
            more:true,mark:nw.mark,passports:false,as:'html'})}); } finally{ clearTimeout(to); }
        if(!res.ok) throw new Error('http '+res.status);
        const h=await res.text(), i=h.indexOf('const IM='), j=h.indexOf(',PG=',i), k=h.indexOf(';',j);
        const IM=JSON.parse(h.slice(i+9,j)), PG=JSON.parse(h.slice(j+4,k));
        PG.forEach(([n,l])=>pages.push({src:'data:'+IM[n][0]+';base64,'+IM[n][1],l:!!l}));
      }catch(e){ console.warn('v3 print folder',f.dossier_id,e); skipped.push(f.name||('#'+f.dossier_id)); }
    }
    return {pages,skipped};
  }
  async function adPrint(m){
    const {data:{session}}=await sb.auth.getSession(); if(!session) throw new Error('signin');
    const P=adPrepScans(m.pid), fo0=adPrepFolder(m.pid,session.access_token);      // what the card prepared is reused; the rest starts NOW, side by side
    const d=await P.emp; if(!d) throw new Error('nf');
    const [[pp,vp],fo]=await Promise.all([P.scans,fo0]), pages=[];
    pp.concat(vp).forEach(s=>pages.push({src:s,p:true})); fo.pages.forEach(x=>pages.push(x));
    if(!pages.length) return {pages:0,skipped:fo.skipped};
    // the print service's own sheet (pack.py make_pack_html): the sheet IS the printer's paper, margin 0, each page fitted inside it,
    // a landscape paper turned a quarter, a passport/visa page kept 10 mm off the edge
    const esc2=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;');
    const html='<!doctype html><html><head><meta charset="utf-8"><title> </title><style>@page{margin:0}html,body{margin:0;padding:0;background:#fff}'
      +'.pg{position:relative;width:100vw;height:100vh;overflow:hidden;break-after:page}.pg:last-child{break-after:auto}'
      +'.pg img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain}'
      +'.pg.l img{left:50%;top:50%;width:100vh;height:100vw;transform:translate(-50%,-50%) rotate(-90deg)}'
      +'.pg.p img{left:10mm;top:10mm;width:calc(100% - 20mm);height:calc(100% - 20mm)}</style></head><body>'
      +pages.map(x=>'<div class="pg'+(x.l?' l':'')+(x.p?' p':'')+'"><img src="'+esc2(x.src)+'" alt=""></div>').join('')
      +'<script>Promise.all([...document.images].map(g=>g.decode().catch(()=>{}))).then(()=>{window.__ready=true;if(window.top===window)setTimeout(()=>print(),300);});<\/script></body></html>';
    return {html,pages:pages.length,skipped:fo.skipped};
  }
  // the review's title (جواز السفر · التأشيرة · a legal paper) gets its kind's icon — the same icons as V3's card
  const AD_IC={
    pass:'<svg viewBox="0 0 24 24"><rect x="4.5" y="2.5" width="15" height="19" rx="2.2"/><circle cx="12" cy="10" r="3.9"/><path d="M8.1 10h7.8M12 6.1c-1.25 1.1-1.9 2.4-1.9 3.9s.65 2.8 1.9 3.9M12 6.1c1.25 1.1 1.9 2.4 1.9 3.9s-.65 2.8-1.9 3.9M9 17.6h6"/></svg>',
    visa:'<svg viewBox="0 0 34 24" class="w"><rect x="1.5" y="3.5" width="31" height="17" rx="3"/><text x="17" y="15.4" text-anchor="middle" font-family="IBM Plex Mono, ui-monospace, Consolas, monospace" font-size="9.6" font-weight="600" letter-spacing=".8" fill="currentColor" stroke="none">VISA</text></svg>',
    folder:'<svg viewBox="0 0 24 24"><path d="M3 7.5V18a1.5 1.5 0 0 0 1.5 1.5h15A1.5 1.5 0 0 0 21 18V9.5A1.5 1.5 0 0 0 19.5 8h-7.3l-2-2.5H4.5A1.5 1.5 0 0 0 3 7z"/></svg>'};
  function adKindIcons(){
    const tag=()=>document.querySelectorAll('.lr-walk-t:not([data-v3ic])').forEach(el=>{
      let k='folder';
      if(el.closest('#ikreview')){ let dt=''; try{ const j=(0,eval)('_rvJob'); dt=String(j&&j.job&&j.job.doc_type||''); }catch(_){}
        k=dt==='passport'?'pass':dt==='visa'?'visa':'folder'; }
      el.setAttribute('data-v3ic',k); el.insertAdjacentHTML('afterbegin','<span class="v3-kic" aria-hidden="true">'+AD_IC[k]+'</span>'); });
    new MutationObserver(tag).observe(document.body,{childList:true,subtree:true}); tag();
  }
  function adEdit(m){                                                  // the page and the field that were tapped in V3's read page
    if(m.step) roGo(m.step,'orig'); else if(!W.rows.length) roGo(2);
    const a=m.at||{}, q=s=>{ try{ return s&&document.querySelector('#d2-wiz '+s); }catch(_){ return null; } }, c=v=>CSS.escape(String(v));
    const f=(a.id&&q('#'+c(a.id)))||(a.ri!=null&&a.rk&&q(`[data-ri="${c(a.ri)}"][data-rk="${c(a.rk)}"]`))||(a.sth&&q(`[data-sth="${c(a.sth)}"]`));
    if(f) setTimeout(()=>{ if(f.isConnected){ f.scrollIntoView({block:'center',inline:'center'}); f.focus({preventScroll:true}); } },320); }      // after V3 has shown this page
  function adInit(){
    document.documentElement.classList.add('v3-addmode');
    if(typeof window.ikAdd==='function'){ const ikAdd0=window.ikAdd;          // a dropped Word/Excel file is set aside, with a word why
      window.ikAdd=files=>{ const all=Array.from(files||[]), keep=all.filter(f=>!/\.(xlsx|docx)$/i.test(f.name||''));
        if(keep.length<all.length) say(lang()==='ar'?'هنا: صور الجوازات أو PDF أو ملفات مضغوطة فقط':'Here: passport pictures, PDF or compressed files only'); return keep.length?ikAdd0(keep):Promise.resolve(); }; }
    adReviewHooks(); adKindIcons();
    const ik=$('#intake'); if(ik){ let was=false; new MutationObserver(()=>{ const on=ik.classList.contains('on');
      if(was&&!on) adPost({op:'closed',what:'people'}); was=on; }).observe(ik,{attributes:true,attributeFilter:['class']}); }
    window.addEventListener('message',async e=>{ const m=e.data;
      if(e.origin!==location.origin||e.source!==window.parent||!m||!m.d2r) return;
      if(m.since) ADQ.since=String(m.since); if(Array.isArray(m.kinds)&&m.kinds.length) ADQ.kinds=m.kinds.map(String);
      if(m.op==='people') adPeople();
      else if(m.op==='review') adReview();
      else if(m.op==='papers'){ const q=await spQueue(true);                    // none left (settled elsewhere) → the unfinished folders, then the people's review
        if(!q.length){ if(await fdReviewOpen()) adPost({op:'shown',what:'folders'}); else adReview(); } else { const n=await spReviewOpen(true,k=>adPost({op:'closed',what:'papers',n:k})); if(n) adPost({op:'shown',what:'papers',n}); } }
      else if(m.op==='folders'){ if(await fdReviewOpen(m.id)) adPost({op:'shown',what:'folders'}); else adReview(); }   // owner 2026-12-26: unfinished folders
      else if(m.op==='pcount'){ const rid=m.rid; adPost({op:'reply',rid,ok:true,n:(await spQueue(true)).length}); }
      else if(m.op==='fwarm'){ pWarm(+m.id); }
      else if(m.op==='zipx'){ const rid=m.rid; try{ const blob=await zipStamped(+m.id,m.key); adPost({op:'reply',rid,ok:true,blob}); }catch(e){ console.warn('door2 zipx',e); adPost({op:'reply',rid,ok:true,blob:null}); } }   // V3 cover ZIP: + the stamped papers as pictures
      else if(m.op==='epack'){ const rid=m.rid; try{ const text=await epText(+m.id,m.name||''); adPost({op:'reply',rid,ok:true,complete:!!text,text:text||''}); }catch(e){ console.warn('door2 epack',e); adPost({op:'reply',rid,ok:false}); } }   // V3 cover: ENTRY PREP copy of a complete folder                                   // V3 cover of a ready folder: Door 2's own warm-up
      else if(m.op==='file'||m.op==='print'||m.op==='prep'||m.op==='fprint'||m.op==='fcounts'){ const rid=m.rid;
        try{ adPost(Object.assign({op:'reply',rid,ok:true},await (m.op==='file'?adFile(m):m.op==='prep'?adPrep(m):m.op==='fprint'?adFolderPrint(m):m.op==='fcounts'?adFolderCounts(m):adPrint(m)))); }
        catch(err){ console.warn('v3 '+m.op,err); adPost({op:'reply',rid,ok:false,err:String(err&&err.message||err)}); } }
      else if(m.op==='folder'){ if(W) return adPost({op:'shown',what:'folder'}); let why;
        if(m.id&&m.src==='edit'){ why=await wizOpen(+m.id); if(W) adEdit(m); }          // V3: «مسودة» goes on exactly where it was tapped
        else if(m.id){ why=await wizOpen(+m.id); if(W){ W._gap=true; W.step=2; wizPaint();            // V3: an existing draft, straight on ② «الموظفون», carrying on the choice made there
          if(m.src==='reg') pickRegistry(); else if(m.src==='pc'&&Array.isArray(m.files)&&m.files.length) addFromDevice(m.files); } }
        else { await wizOpen(null); if(W) W._gap=true; }   // owner 2026-12-27: V3's new folder walks like the review «التالي» = the gaps only, then ✓ حفظ
        adPost({op:W?'shown':'closed',what:'folder',why:W?undefined:why}); } });
    (async()=>{ for(let i=0;i<400&&!has('sb');i++) await new Promise(r=>setTimeout(r,50));
      let ok=false; try{ const {data}=await sb.auth.getSession(); ok=!!(data&&data.session); }catch(_){}
      adPost({op:'ready',ok}); })();
  }
  function init(){
    if(RO){ roInit(); return; }
    if(AD) adInit();
    if(K){ kioskInit(); return; }
    watchSpinners();
    cardInit();
    const blaw=$('#blaw'); if(!blaw||!build()) return;
    let was=blaw.classList.contains('on');   // EDGE-triggered: the app re-sets this class on repaints without changing it
    new MutationObserver(()=>{ const now=blaw.classList.contains('on'); if(now!==was){ was=now; onLaw(now); } }).observe(blaw,{attributes:true,attributeFilter:['class']});
    new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    onLaw(blaw.classList.contains('on'));
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
