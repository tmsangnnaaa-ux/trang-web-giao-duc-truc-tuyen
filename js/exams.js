/* ---------- views ---------- */
const qNo=(q,i)=>q.no||i+1;
// renders questions grouped by section headers and shared reading passages
function sheet(ex,fn){
  const ps={};(ex.passages||[]).forEach(p=>ps[p.id]=p);
  let out='',open=null;
  const close=()=>{if(open){out+='</div></div>';open=null}};
  (ex.qs||[]).forEach((q,i)=>{
    if(q.sec){close();out+=`<div class="sech">${rich(q.sec)}</div>`}
    const pid=q.pid&&ps[q.pid]?q.pid:null;
    if(pid!==open){close();if(pid){const p=ps[pid];out+=`<div class="pg"><div class="psg"><div class="psg-in">${p.title?`<h4>${inl(p.title)}</h4>`:''}${paras(p.text)}</div></div><div class="pq"><button class="psgbtn" data-act="psgShow" data-p="${esc(pid)}">Xem lại bài đọc${p.title?': '+esc(String(p.title).replace(/[*_]/g,'').slice(0,40)):''}</button>`;open=pid}}
    out+=fn(q,i);
  });
  close();return out;
}
function render(){
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.view));
  document.body.dataset.view=S.view;document.body.dataset.mode=S.view==='student'?S.sv.mode:(S.view==='vocab'&&S.vs?.mode)||'';
  if(S.view==='editor'&&S.teacher)return S.edit?vEdit():vExList();
  if(S.view==='results'&&S.teacher)return S.rv?vReview():vResults();
  if(S.view==='students'&&S.teacher)return vStudents();
  if(S.view==='progress')return vProgress(S.mine,S.uid,false);
  if(S.view==='theory')return vTheory();
  if(S.view==='vocab')return vVocab();
  const m=S.sv.mode, ex=exById(S.sv.eid);
  if(m==='take'&&ex)return vTake(ex);
  if(m==='result'&&ex)return vResult(ex);
  if(m==='practice')return vPractice();
  vList();
}
function busy(){const a=document.activeElement;return a&&app.contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)}
function softRender(){
  if(S.view==='student'&&(S.sv.mode==='take'||S.sv.mode==='practice'))return;
  if(S.view==='editor'&&S.edit)return;
  if(S.view==='results'&&S.rv)return;
  if(S.view==='theory'&&S.thEdit)return;
  if(S.view==='vocab'&&(S.vedit||S.vs?.mode==='fc'||S.vs?.mode==='test'))return;
  if(busy())return;
  render();
}

/* student: take */
function qTake(q,i){
  const a=S.ans[q.id];let body='';
  if(q.type==='mc')body=(q.opts||[]).map((o,k)=>`<label class="opt"><input type="radio" name="q-${esc(q.id)}" data-qa="${esc(q.id)}" value="${k}" ${+a===k&&a!==''&&a!=null?'checked':''}><span><b>${L[k]}.</b> ${rich(o)}</span></label>`).join('');
  else if(q.type==='tf')body=`<table class="tf">${(q.items||[]).map((it,k)=>`<tr><td><b>${LS[k]})</b> ${rich(it.t)}</td><td><span class="seg"><label><input type="radio" name="t-${esc(q.id)}-${k}" data-qt="${esc(q.id)}" data-k="${k}" value="1" ${a?.[k]===true?'checked':''}>Đúng</label><label><input type="radio" name="t-${esc(q.id)}-${k}" data-qt="${esc(q.id)}" data-k="${k}" value="0" ${a?.[k]===false?'checked':''}>Sai</label></span></td></tr>`).join('')}</table>`;
  else if(q.type==='short')body=`<input data-qa="${esc(q.id)}" value="${esc(a??'')}" placeholder="Nhập câu trả lời" autocomplete="off" spellcheck="false">`;
  else body=`<textarea data-qa="${esc(q.id)}" rows="6" placeholder="Viết bài làm của em ở đây…" spellcheck="false">${esc(a??'')}</textarea>`;
  return `<div class="q" id="q-${esc(q.id)}"><div><span class="qn">Câu ${esc(qNo(q,i))}</span> <span class="muted small">· ${q.err?'Tìm lỗi sai':TYPES[q.type]} · ${num(+q.points||1)} điểm</span></div><div class="qt">${rich(q.text)}</div>${body}</div>`;
}
function answered(ex){return (ex.qs||[]).filter(q=>{const a=S.ans[q.id];if(q.type==='tf')return a&&a.some(v=>v!=null);return a!=null&&String(a).trim()!==''}).length}
function vTake(ex){
  app.innerHTML=`
  <div class="bar tbar"><div class="tinfo"><h3>${esc(ex.title)}</h3><div class="muted small">${esc(S.me.name||'Chưa nhập tên')}${S.me.cls?' · Lớp '+esc(S.me.cls):''}</div></div>
  <div class="tact">${+ex.minutes?'<span class="timer" id="timer"></span>':''}<button class="btn ghost sm qnavb" data-act="qnav" title="Xem danh sách câu"><span id="prog">Đã làm ${answered(ex)}/${(ex.qs||[]).length}</span></button><button class="btn ghost sm" data-act="leave" title="Lưu nháp và thoát"><span class="tl">Lưu nháp &amp; thoát</span><span class="ts">Thoát</span></button><button class="btn red" data-act="submit">Nộp bài</button></div></div>
  ${!S.me.name?`<div class="me" style="margin-top:16px"><label><div class="lbl">Họ và tên học sinh (bắt buộc)</div><input id="me-name" value="" placeholder="Nguyễn Văn An"></label><label><div class="lbl">Lớp</div><input id="me-cls" value="${esc(S.me.cls)}" placeholder="10A1"></label></div>`:''}
  ${ex.desc?`<p class="muted">${esc(ex.desc)}</p>`:''}
  <div class="sheet">${headHtml(ex,true)}${sheet(ex,(q,i)=>qTake(q,i))}</div>
  <div class="row end" style="margin-top:18px"><button class="btn red" data-act="submit">Nộp bài</button></div>`;
  tick();
}
function tick(){
  const el=$('#timer'),ex=exById(S.sv.eid);if(!el||!ex)return;
  const left=Math.max(0,Math.round(+ex.minutes*60-(Date.now()-S.start)/1000));
  el.textContent=`${String(Math.floor(left/60)).padStart(2,'0')}:${String(left%60).padStart(2,'0')}`;
  el.classList.toggle('low',left<=60);
  if(left<=0&&!tick.fired){tick.fired=true;toast('Hết giờ — bài được nộp tự động.');submit(true)}
}
setInterval(tick,1000);
function saveDraft(){if(S.sv.mode==='take')ls.set('pt-d-'+S.sv.eid,{ans:S.ans,start:S.start})}

async function startTake(eid){
  const ex=exById(eid);if(!ex)return;
  const d=ls.get('pt-d-'+eid,null);
  S.ans=d?.ans||{};S.start=d?.start||Date.now();tick.fired=false;
  S.sv={mode:'take',eid};render();scrollTo(0,0);
}
async function submit(force){
  const ex=exById(S.sv.eid);if(!ex)return;
  if(!S.me.name.trim()){toast('Em hãy nhập họ và tên trước khi nộp.');$('#me-name')?.focus();if(!force)return}
  const n=(ex.qs||[]).length,done=answered(ex);
  if(!force&&!(await ask(done<n?`Em còn ${n-done} câu chưa làm. Vẫn nộp bài?`:'Nộp bài ngay? Sau khi nộp em sẽ thấy kết quả chấm.', 'Nộp bài')))return;
  const old=mySub(ex.id),prev=[...(old?.prev||[]),...(old&&old.at?[{at:old.at,ten:score(ex,old).ten}]:[])].slice(-20);
  const res={prev,ans:S.ans,at:Date.now(),dur:Math.round((Date.now()-S.start)/1000),name:S.me.name.trim(),cls:S.me.cls.trim(),review:null,comment:null};
  ls.set('pt-res-'+ex.id,res);ls.del('pt-d-'+ex.id);
  S.sv={mode:'result',eid:ex.id};S.ans={};S.justSub=ex.id;S.askedDl=null;render();scrollTo(0,0);
  try{
    if(!db||!S.uid)throw 0;
    const ref=db.doc('subs/'+S.uid),snap=await ref.get();
    if(snap.exists){await ref.update({exams:{[ex.id]:null}});await ref.update({name:res.name,cls:res.cls,exams:{[ex.id]:res}})}
    else await ref.set({name:res.name,cls:res.cls,exams:{[ex.id]:res}});
    ls.del('pt-res-'+ex.id);toast('Đã nộp bài cho thầy cô.');
  }catch(e){res.unsent=true;ls.set('pt-res-'+ex.id,res);render();toast('Chưa gửi được bài lên máy chủ.')}
}

/* student/teacher: result sheet */
function qResult(ex,q,i,sub,showKey,who){
  const sc=score(ex,sub).per[q.id],a=sub.ans?.[q.id],p=+q.points||1,rv=sub.review?.[q.id];
  const mk=sc==null?'<span class="mark muted">?</span>':sc>=1?'<span class="mark ok">✓</span>':sc<=0?'<span class="mark no">✗</span>':'<span class="mark no">½</span>';
  let your='';
  if(q.type==='mc')your=(q.opts||[]).map((o,k)=>{const pick=a!=null&&a!==''&&+a===k,right=+q.key===k;return `<div class="opt" style="cursor:default;${pick?'border-color:'+(right?'var(--blue)':'var(--red)')+';background:'+(right?'var(--bluesoft)':'var(--redsoft)'):showKey&&right?'border-color:var(--blue)':''}"><span><b>${L[k]}.</b> ${rich(o)} ${pick?'<span class="muted small">← em chọn</span>':''}${showKey&&right?' <span class="pen ok" style="color:var(--blue)">đáp án</span>':''}</span></div>`}).join('')+(a==null||a===''?'<div class="ans">(bỏ trống)</div>':'');
  else if(q.type==='tf')your=`<table class="tf">${(q.items||[]).map((it,k)=>{const v=a?.[k],ok=v===it.a;return `<tr><td><b>${LS[k]})</b> ${esc(it.t)}</td><td style="white-space:nowrap">${v==null?'—':v?'Đúng':'Sai'} <span class="${ok?'ok':'no'}" style="font-family:'Patrick Hand';font-size:22px">${ok?'✓':'✗'}</span>${showKey&&!ok?` <span class="small ok">(${it.a?'Đúng':'Sai'})</span>`:''}</td></tr>`}).join('')}</table>`;
  else your=`<div class="lbl">Bài làm</div><div class="ans">${esc(ansText(q,a))}</div>${showKey?`<div class="key"><div class="lbl">${q.type==='essay'?'Đáp án mẫu / tiêu chí':'Đáp án chấp nhận'}</div>${esc(keyText(q))}</div>`:''}`;
  const aiKey=`${ex.id}:${q.id}:${who}`;
  const canAI=sample&&(q.type==='short'||q.type==='essay'||(sc!=null&&sc<1));
  return `<div class="q">${mk}
    <div class="row" style="justify-content:space-between"><div><span class="qn">Câu ${esc(qNo(q,i))}</span> <span class="muted small">· ${q.err?'Tìm lỗi sai':TYPES[q.type]}${q.tag?' · '+esc(q.tag):''}</span></div><span class="small"><b>${sc==null?'chờ chấm':num(sc*p)}</b> / ${num(p)} điểm</span></div>
    <div class="qt">${rich(q.text)}</div>${your}
    ${showKey&&q.exp?`<div class="exp"><b>Giải thích:</b> ${rich(q.exp)}</div>`:''}
    ${rv?.note?`<div class="pen">✎ ${esc(rv.note)}</div>`:''}
    ${sc!=null&&sc<1&&who==='me'?thLink(q.tag):''}
    ${canAI?`<div class="row" style="margin-top:8px"><button class="btn ghost sm" data-act="ai" data-ex="${esc(ex.id)}" data-q="${esc(q.id)}" data-who="${esc(who)}">${q.type==='short'||q.type==='essay'?'AI chấm gợi ý & chữa lỗi':'AI giải thích vì sao sai'}</button></div>`:''}
    <div id="ai-${esc(aiKey)}">${S.ai[aiKey]?aiHTML(S.ai[aiKey],who!=='me'):''}</div>
  </div>`;
}
function vResult(ex){
  const sub=mySub(ex.id);if(!sub){S.sv={mode:'list'};return vList()}
  const sc=score(ex,sub),show=ex.showKey!==false;
  app.innerHTML=`
  <div class="row" style="justify-content:space-between"><button class="btn ghost" data-act="home">← Danh sách đề</button>${ex.retry?`<button class="btn ghost" data-act="take" data-id="${esc(ex.id)}">Làm lại</button>`:''}</div>
  ${sub.unsent?`<div class="note" style="margin-top:14px;border-radius:10px">Bài chưa gửi được cho thầy cô (cần được mời vào trang với quyền chỉnh sửa). <button class="btn sm" data-act="copySub" data-id="${esc(ex.id)}">Sao chép bài làm</button> <button class="btn sm ghost" data-act="resend" data-id="${esc(ex.id)}">Gửi lại</button></div>`:''}
  <div class="sheet">${headHtml(ex,true)}
    <div class="score"><div class="big">${num(sc.ten)}</div><div><h2>${esc(ex.title)}</h2><div class="muted">${esc(sub.name||'')}${sub.cls?' · Lớp '+esc(sub.cls):''} · nộp ${fmtT(sub.at)} · ${Math.round((sub.dur||0)/60)} phút</div>
    <div>Đúng <b>${Object.values(sc.per).filter(r=>r===1).length}/${(ex.qs||[]).length}</b> câu · ${num(sc.earned)}/${num(sc.max)} điểm${sc.pending?` · <b class="no">${sc.pending} câu tự luận chờ thầy cô chấm</b>`:''}</div></div></div>
    ${sub.comment?`<p class="pen" style="margin-top:14px">Lời phê: ${esc(sub.comment)}</p>`:''}
    ${!show?'<p class="muted small">Thầy cô chưa công bố đáp án cho đề này.</p>':''}
    ${sheet(ex,(q,i)=>qResult(ex,q,i,sub,show,'me'))}
    ${show&&ex.notes?`<div class="callout" style="margin-top:18px"><b>Ghi chú mở rộng của thầy cô</b><br>${inl(ex.notes).replace(/\n/g,'<br>')}</div>`:''}
    ${ex.vocabSet&&S.vocab.some(v=>v.id===ex.vocabSet)?`<div class="row" style="margin-top:14px"><button class="btn ghost" data-act="vOpen" data-id="${esc(ex.vocabSet)}" data-m="fc">Học từ vựng của đề này bằng flashcard</button></div>`:''}
  </div>`;
}

/* ---------- AI ---------- */
function aiHTML(r,teacher){
  if(r.err)return `<div class="ai">${esc(r.err)}</div>`;
  if(r.wait)return `<div class="ai muted">AI đang đọc bài…</div>`;
  const v=String(r.ket_luan||'');
  return `<div class="ai"><div class="row"><span class="tag ${/^đúng$/i.test(v)?'':'r'}">AI: ${esc(v||'nhận xét')}</span>${r.ty_le!=null?`<span class="small">mức đạt ≈ ${Math.round(+r.ty_le*100)}%</span>`:''}${teacher&&r.ty_le!=null?`<button class="btn sm" data-act="applyAI" data-q="${esc(r.qid)}" data-v="${+r.ty_le}">Dùng mức điểm này</button>`:''}</div>
  ${(r.loi||[]).length?`<ul>${r.loi.map(e=>`<li><del>${esc(e.sai)}</del> → <ins>${esc(e.sua)}</ins>${e.ly_do?` <span class="small muted">— ${esc(e.ly_do)}</span>`:''}</li>`).join('')}</ul>`:''}
  ${r.ban_sua?`<div class="lbl" style="margin-top:6px">Bản đã sửa</div><div class="pen" style="color:var(--blue);white-space:pre-wrap">${esc(r.ban_sua)}</div>`:''}
  ${r.nhan_xet?`<p style="margin:8px 0 0">${esc(r.nhan_xet)}</p>`:''}
  <div class="small muted" style="margin-top:6px">Gợi ý của AI — thầy cô là người quyết định điểm cuối cùng.</div></div>`;
}
async function runAI(eid,qid,who){
  const ex=exById(eid),q=ex?.qs.find(x=>x.id===qid);if(!q||!sample)return;
  const sub=who==='prac'?{ans:S.ans}:who==='me'?mySub(eid):S.subs.find(s=>s.id===who)?.exams?.[eid];
  const key=`${eid}:${qid}:${who}`,box=document.getElementById('ai-'+key);
  const set=r=>{S.ai[key]=r;if(box)box.innerHTML=aiHTML(r,who!=='me'&&who!=='prac')};
  set({wait:1});
  const prompt=`Bạn là giáo viên giỏi, đồng thời là chuyên gia ngôn ngữ. Hãy chấm và chữa câu trả lời của học sinh một cách chính xác, công bằng, mang tính khích lệ.
Môn: ${ex.subject||'(không ghi)'} · Đề: ${ex.title}
Loại câu: ${TYPES[q.type]}
Câu hỏi: ${q.text}
${q.type==='mc'?'Các phương án:\n'+q.opts.map((o,k)=>L[k]+'. '+o).join('\n'):''}${q.type==='tf'?'Các mệnh đề:\n'+q.items.map((it,k)=>LS[k]+') '+it.t).join('\n'):''}
Đáp án / tiêu chí của giáo viên: ${keyText(q)}
${q.exp?'Giải thích của giáo viên: '+q.exp:''}
Bài làm của học sinh: ${ansText(q,sub?.ans?.[qid])}

Yêu cầu: xác định đúng/sai; với câu trả lời ngắn, chấp nhận cách diễn đạt tương đương về nghĩa và đúng ngữ pháp dù khác đáp án; chỉ ra từng lỗi cụ thể (chính tả, ngữ pháp, dùng từ, kiến thức, lập luận) và cách sửa; viết lại bản đã sửa hoàn chỉnh bằng đúng ngôn ngữ của bài làm. Lời nhận xét và lý do viết bằng tiếng Việt, ngắn gọn.
Chỉ trả về JSON: {"ket_luan":"Đúng"|"Sai"|"Đúng một phần","ty_le":số từ 0 đến 1,"loi":[{"sai":"đoạn sai nguyên văn","sua":"cách sửa","ly_do":"lý do ngắn"}],"ban_sua":"bài làm đã sửa (để trống nếu không cần)","nhan_xet":"2-3 câu nhận xét, hướng dẫn cách tiến bộ"}`;
  try{const r=await sample.json(prompt,{modelTier:'default'});set({...(r||{}),qid,loi:Array.isArray(r?.loi)?r.loi:[]})}
  catch(e){set({err:e?.code==='rate_limited'?'AI đang bận, thử lại sau ít phút.':e?.code==='not_granted'?'Chưa cho phép dùng AI trên trang này.':'AI chưa trả lời được, hãy thử lại.'})}
}

/* ---------- teacher: exam list ---------- */
const FORMATS={thpt:'Khung THPT QG 2026',dgnl:'Khung ĐGNL',hk12:'Cuối kì lớp 12 · format 2026'};
const blankQ=t=>({id:rid(),type:t||'mc',text:'',opts:t==='mc'||!t?['','','','']:[],key:t==='mc'||!t?0:'',items:t==='tf'?[{t:'',a:true},{t:'',a:true},{t:'',a:true},{t:'',a:true}]:[],points:t==='tf'?1:t==='essay'?2:t==='short'?0.5:0.25,exp:'',tag:'',no:'',sec:'',pid:null,err:false});
function clean(q){
  const type=TYPES[q.type]?q.type:'essay';
  const o={id:q.id||rid(),type,text:String(q.text||'').trim(),opts:[],key:'',items:[],points:+String(q.points??'').replace(',','.')||1,exp:String(q.exp||''),tag:String(q.tag||'').trim(),
    no:q.no==null?'':String(q.no).trim(),sec:String(q.sec||'').trim(),pid:q.pid||null,err:!!q.err&&type==='mc',nokey:!!q.nokey,aiKey:!!q.aiKey,tagAuto:!!q.tagAuto,aiChk:q.aiChk?1:0,aiFix:!!q.aiFix,aiOld:q.aiFix?String(q.aiOld||''):'',aiDoubt:q.aiDoubt?String(q.aiDoubt):''};
  if(type==='mc'){o.opts=(q.opts||[]).map(String);o.key=Math.min(Math.max(0,parseInt(q.key)||0),Math.max(0,o.opts.length-1))}
  else if(type==='tf')o.items=(q.items||[]).map(it=>({t:String(it.t||''),a:it.a===true||it.a==='true'}));
  else o.key=String(q.key??'');
  return o;
}
/* exam frameworks */
const TPL={
  thpt:{title:'Đề thi tốt nghiệp THPT 2026 – Tiếng Anh',subject:'Tiếng Anh',grade:'Lớp 12',minutes:50,pts:.25,parts:[
    {from:1,to:6,sec:'Read the following advertisement and mark the letter A, B, C or D on your answer sheet to indicate the option that best fits each of the numbered blanks from 1 to 6.',p:'Quảng cáo / thông báo',tag:'Điền từ – văn bản ngắn'},
    {from:7,to:12,sec:'Read the following leaflet and mark the letter A, B, C or D on your answer sheet to indicate the option that best fits each of the numbered blanks from 7 to 12.',p:'Tờ rơi',tag:'Điền từ – văn bản ngắn'},
    {from:13,to:17,sec:'Mark the letter A, B, C or D on your answer sheet to indicate the best arrangement of utterances or sentences to make a meaningful exchange or text in each of the following questions from 13 to 17.',tag:'Sắp xếp câu / hội thoại'},
    {from:18,to:22,sec:'Read the following passage and mark the letter A, B, C or D on your answer sheet to indicate the option that best fits each of the numbered blanks from 18 to 22.',p:'Đoạn văn điền câu',tag:'Điền câu vào đoạn văn'},
    {from:23,to:30,sec:'Read the following passage and mark the letter A, B, C or D on your answer sheet to indicate the correct answer to each of the following questions from 23 to 30.',p:'Bài đọc 1',tag:'Đọc hiểu'},
    {from:31,to:40,sec:'Read the following passage and mark the letter A, B, C or D on your answer sheet to indicate the correct answer to each of the following questions from 31 to 40.',p:'Bài đọc 2',tag:'Đọc hiểu nâng cao'}]},
  hk12:null,
  dgnl:{title:'ĐGNL ĐHQG-HCM – Phần Tiếng Anh',subject:'Tiếng Anh',grade:'Lớp 12',minutes:40,pts:.25,parts:[
    {from:31,to:35,sec:'Questions 31–35: Choose a suitable word or phrase (A, B, C, or D) to fill in each blank.',tag:'Ngữ pháp – từ vựng'},
    {from:36,to:40,sec:'Questions 36–40: Find the error (A, B, C, or D) in each sentence.',tag:'Tìm lỗi sai',err:1},
    {from:41,to:45,sec:'Questions 41–45: Which of the following best restates each of the given sentences?',tag:'Câu đồng nghĩa'},
    {from:46,to:52,sec:'Questions 46–52: Read the passage carefully.',p:'Bài đọc 1',tag:'Đọc hiểu'},
    {from:53,to:60,sec:'Questions 53–60: Read the passage carefully.',p:'Bài đọc 2',tag:'Đọc hiểu'}]}
};
TPL.hk12={...TPL.thpt,title:'Đề kiểm tra cuối học kì 1 – Tiếng Anh 12',head:'**ĐỀ KIỂM TRA CUỐI HỌC KÌ 1**\n*(Chương trình Global Success – GDPT 2018)*\n**MÃ ĐỀ: …**\n**ĐỀ THI CHUẨN FORMAT BỘ GD&ĐT 2026**\n**Môn: TIẾNG ANH – Lớp 12**\n*Thời gian làm bài: 50 phút (không kể thời gian phát đề)*'};
function fromTpl(k){
  const T=TPL[k],e={id:null,title:T.title,subject:T.subject,grade:T.grade,minutes:T.minutes,format:k,head:T.head||'',code:'',desc:'',open:false,showKey:true,retry:false,qs:[],passages:[],notes:''};
  T.parts.forEach(pt=>{let pid=null;if(pt.p){pid=rid();e.passages.push({id:pid,title:pt.p,text:''})}
    for(let n=pt.from;n<=pt.to;n++){const q=blankQ('mc');Object.assign(q,{no:String(n),points:T.pts,tag:pt.tag,tagAuto:true,pid,err:!!pt.err,nokey:true,sec:n===pt.from?pt.sec:''});e.qs.push(q)}});
  return e;
}
/* official header block printed on top of the paper */
function headHtml(ex,me){
  if(!ex.head||!ex.head.trim())return '';
  return `<div class="ehead">${ex.head.split('\n').filter(l=>l.trim()).map(l=>`<div>${rich(l)}</div>`).join('')}${me?`<div class="ehname"><b>Họ, tên thí sinh:</b> ${esc(S.me.name||'…………………………')}${S.me.cls?` &nbsp; <b>Lớp:</b> ${esc(S.me.cls)}`:''}</div>`:''}</div>`;
}
/* error-identification: options = the underlined parts before (A)…(D) */
function syncErr(q){
  const segs=[];
  for(let k=0;k<4;k++){const m=q.text.match(new RegExp('__([^_\\n]+?)__\\**\\s*\\('+L[k]+'\\)'));if(m)segs.push(m[1].trim().replace(/^\*+|\*+$/g,''));else{
    const w=q.text.match(new RegExp('([^\\s()_*]+)\\**\\s*\\('+L[k]+'\\)'));if(!w)return false;q.text=q.text.replace(w[0],'__'+w[1]+'__ ('+L[k]+')');segs.push(w[1])}}
  q.opts=segs;return true;
}

/* text-format parser: sections, shared passages, inline options, error questions, answer keys */
function parse(txt){
  const out=[],passages=[],pre=[],keys={};let cur=null,sec=null,last='text',mode='q';
  const HEAD=/^(?:questions?|câu)\s*\d+\s*(?:[-–—]|to|đến)\s*\d+\b/i, HEAD2=/^(?:phần|part|section)\s+[\dIVX]+\b|^(?:read the following|mark the letter|choose the (?:word|best|correct|option)|find the error|which of the following best)/i;
  const newQ=(no,text)=>({no,text,opts:[],items:[],key:'',exp:'',points:0,star:-1,type:null,tag:'',sec:'',pid:null});
  const isOptLine=l=>/^\*?\s*[A-H]\s*[.)]\s+\S/.test(l)&&/\s\*?\s*[B-H]\s*[.)]\s+\S/.test(l);
  const optLine=(c,l)=>{const parts=l.split(/(?:^|\s+)(\*?)\s*([A-H])\s*[.)]\s+/);for(let k=1;k+2<parts.length;k+=3){if(parts[k])c.star=c.opts.length;let o=parts[k+2].trim();if(/\*$/.test(o)&&!/\*\*$/.test(o)){c.star=c.opts.length;o=o.replace(/\s*\*$/,'')}c.opts.push(o)}};
  const push=()=>{if(!cur)return;let t=cur.type,err=false;
    if(!t&&!cur.opts.length&&/\(A\)/.test(cur.text)&&/\(B\)/.test(cur.text)&&/\(C\)/.test(cur.text)&&/\(D\)/.test(cur.text)){const tmp={text:cur.text};if(syncErr(tmp)){cur.text=tmp.text;cur.opts=tmp.opts;err=true;t='mc'}}
    if(!t){if(cur.opts.length)t='mc';else if(cur.items.length)t='tf';else if(/^(đúng|sai|true|false|t|f|đ|s)$/i.test(cur.key.trim())){t='tf';cur.items=[{t:cur.text.trim(),a:/^(đúng|true|t|đ)$/i.test(cur.key.trim())}];cur.text='Xác định mệnh đề sau Đúng hay Sai:'}else if(cur.key)t='short';else t='essay'}
    if(t==='mc'&&cur.items.length){cur.text+='\n'+cur.items.map((it,i)=>LS[i]+') '+it.t).join('\n');cur.items=[]}
    const q={no:cur.no,sec:cur.sec,pid:cur.pid,err,tag:cur.tag||'',type:t,text:cur.text.trim(),opts:cur.opts,items:cur.items,points:cur.points||(t==='tf'?1:t==='essay'?2:t==='short'?0.5:0.25),exp:cur.exp.trim(),key:cur.key.trim()};
    if(t==='mc'){const kc=cur.key.trim().toUpperCase().charAt(0),k=cur.star>=0?cur.star:kc?L.indexOf(kc):-1;q.key=k>=0?k:0;q.nokey=k<0}
    if(t==='tf'&&cur.key&&cur.items.length>1){const m=cur.key.match(/[đsĐStTfF]/g);if(m&&m.length===cur.items.length)cur.items.forEach((it,i)=>it.a=/[đĐtT]/.test(m[i]))}
    out.push(clean(q));cur=null};
  for(const raw of String(txt).replace(/\u00a0/g,' ').split(/\r?\n/)){
    let line=raw.trim();if(!line)continue;let m;
    line=line.replace(/^\*\*((?:câu|question)\s*\d+\s*[:.)])\s*([A-H]\s*[.)])\s*\*\*/i,'**$1** **$2**').replace(/\*\*\(([A-H])\)\s*\*\*/g,'($1)').replace(/\*\*([A-H])([.)])\s*\*\*/g,'$1$2');
    const plain=line.replace(/\*{1,3}|__/g,'').trim();
    if(/^(?:bảng\s*)?đáp\s*án(?:\s+(?:đề|chi tiết).*)?\s*[:：]?\s*$/i.test(plain)){push();mode='keys';continue}
    if(mode==='keys'){for(const k of plain.matchAll(/(\d+)\s*[.\-:)]?\s*([A-H])\b/g))keys[k[1]]=k[2];continue}
    if(HEAD.test(plain)||(HEAD2.test(plain)&&(!cur||cur.opts.length||cur.items.length))){push();sec={title:line,lines:[],pid:null,used:false};continue}
    if((m=plain.match(/^(?:câu|question|bài|q)\s*(\d+)\s*[:.)\-]?\s*(.*)$/i))&&(m=[m[0],m[1],line.replace(/^[*_\s]*(?:câu|question|bài|q)[*_\s]*\d+[*_\s]*[:.)\-]?[*_]*\s*/i,'')])){push();cur=newQ(m[1],m[2]);last='text';if(isOptLine(cur.text)){const t=cur.text;cur.text='';optLine(cur,t);last='opt'}
      const tm=cur.text.match(/^\((trắc nghiệm|đúng\s*\/\s*sai|trả lời ngắn|tự luận)\)\s*/i);if(tm){cur.type={'trắc nghiệm':'mc','trả lời ngắn':'short','tự luận':'essay'}[tm[1].toLowerCase()]||'tf';cur.text=cur.text.slice(tm[0].length)}
      if(sec){if(!sec.used){cur.sec=sec.title;sec.used=true}
        if(sec.lines.length&&!sec.pid){const ls=sec.lines.slice(),hasT=ls.length>1&&ls[0].length<100&&!/[.?!]$/.test(ls[0]);const p={id:rid(),title:hasT?ls.shift():'',text:ls.join('\n')};passages.push(p);sec.pid=p.id}
        cur.pid=sec.pid}
      continue}
    if(!cur){(sec?sec.lines:pre).push(line);continue}
    if(m=plain.match(/^(?:đáp án|đa|answer|key)\s*[:：]\s*(.*)$/i)){cur.key=m[1];last='key';continue}
    if(m=line.match(/^(?:giải thích|lời giải|hướng dẫn|hd|explain)\s*[:：]\s*(.*)$/i)){cur.exp=m[1];last='exp';continue}
    if(m=line.match(/^(?:chủ đề|kỹ năng|kĩ năng|tag|topic)\s*[:：]\s*(.*)$/i)){cur.tag=m[1].trim();continue}
    if(m=line.match(/^(?:điểm|points?)\s*[:：]\s*([\d.,]+)/i)){cur.points=+m[1].replace(',','.');continue}
    if(isOptLine(line)){optLine(cur,line);last='opt';continue}
    if(m=line.match(/^(\*?)\s*([A-H])\s*[.)]\s+(.*)$/)){if(m[1])cur.star=cur.opts.length;cur.opts.push(m[3].replace(/\s*\*$/,()=>{cur.star=cur.opts.length;return''}));last='opt';continue}
    if(m=line.match(/^([a-h])\s*\)\s+(.*)$/)){let t=m[2],a=true;const am=t.match(/\s*[\(\[]\s*(đúng|sai|đ|s|true|false|t|f)\s*[\)\]]\s*$/i);if(am){a=/^(đúng|đ|true|t)$/i.test(am[1]);t=t.slice(0,am.index)}cur.items.push({t,a});last='item';continue}
    if(last==='exp')cur.exp+='\n'+line;else if(last==='key')cur.key+=' '+line;else if(last==='opt'&&cur.opts.length)cur.opts[cur.opts.length-1]+=' '+line;else cur.text+=(cur.text?'\n':'')+line;
  }
  push();
  const qs=out.filter(q=>q.text||q.opts.length||q.items.length);
  qs.forEach(q=>{const k=keys[q.no];if(k&&q.type==='mc'){const i=L.indexOf(k);if(i>=0&&i<q.opts.length){q.key=i;q.nokey=false}}});
  return{qs,passages,pre,title:(pre.map(l=>l.replace(/\*+|__/g,'').trim()).find(l=>/^(đề|bài kiểm tra|kiểm tra|exam|test)(?=\s|$|\d)/i.test(l))||'').replace(/^ĐỀ/,'Đề').replace(/SỐ/,'số')};
}
const SAMPLE_FMT=`ĐỀ SỐ 1
Questions 1–2: Choose a suitable word or phrase (A, B, C, or D) to fill in each blank.
Câu 1: She ___ to school every day.
A. go  *B. goes  C. going  D. gone
Giải thích: Chủ ngữ số ít, thì hiện tại đơn → goes.
Chủ đề: Thì hiện tại đơn

Câu 2: Find the error: The furniture (A) that __were__ (B) delivered __is__ (C) modern (D).
Đáp án: B

Questions 3–4: Read the passage carefully.
Tên bài đọc (dòng ngắn, không chấm câu)
Đoạn văn của bài đọc…
Câu 3: What is the main idea?
A. … B. … C. … D. …
Câu 4: Viết dạng quá khứ của "buy".
Đáp án: bought | had bought

BẢNG ĐÁP ÁN
1.B 2.B 3.C`;

/* ---------- teacher: editor ---------- */
function qEdit(q,i,n){
  const E=S.edit;let body='';
  if(q.type==='mc')body=`<div class="lbl">${q.err?'Phương án = 4 phần gạch chân trong câu (viết __phần__ (A) … (D) trong nội dung câu)':'Phương án — chọn nút tròn ở đáp án đúng'}</div>${q.opts.map((o,k)=>`<div class="oi"><input type="radio" name="k-${esc(q.id)}" data-qi="${i}" data-f="key" value="${k}" ${+q.key===k&&!q.nokey?'checked':''} aria-label="Đáp án đúng ${L[k]}"><span class="l">${L[k]}.</span><input data-qi="${i}" data-oi="${k}" value="${esc(o)}" placeholder="Phương án ${L[k]}"><button class="x" data-act="delOpt" data-qi="${i}" data-oi="${k}" aria-label="Xóa phương án">×</button></div>`).join('')}${q.opts.length<8?`<div><button class="btn ghost sm" data-act="addOpt" data-qi="${i}">+ Phương án</button></div>`:''}`;
  else if(q.type==='tf')body=`<div class="lbl">Các ý (chấm theo thang Bộ GD&ĐT nếu đủ 4 ý: 1 ý 10%, 2 ý 25%, 3 ý 50%, 4 ý 100%)</div>${q.items.map((it,k)=>`<div class="ti"><b class="qn">${LS[k]})</b><input data-qi="${i}" data-ii="${k}" data-f="t" value="${esc(it.t)}" placeholder="Mệnh đề ${LS[k]}"><select data-qi="${i}" data-ii="${k}" data-f="a"><option value="1" ${it.a?'selected':''}>Đúng</option><option value="0" ${!it.a?'selected':''}>Sai</option></select><button class="x" data-act="delItem" data-qi="${i}" data-ii="${k}" aria-label="Xóa ý">×</button></div>`).join('')}<div><button class="btn ghost sm" data-act="addItem" data-qi="${i}">+ Ý</button></div>`;
  else if(q.type==='short')body=`<label><div class="lbl">Đáp án chấp nhận — nhiều cách ghi, ngăn cách bởi dấu |  (không phân biệt hoa thường, dấu chấm cuối)</div><input data-qi="${i}" data-f="key" value="${esc(q.key)}" placeholder="bought | had bought"></label>`;
  else body=`<label><div class="lbl">Đáp án mẫu / tiêu chí chấm (dùng cho thầy cô và AI gợi ý chấm)</div><textarea data-qi="${i}" data-f="key" rows="3">${esc(q.key)}</textarea></label>`;
  return `<div class="eq${q.nokey?' warn':''}">
    ${q.sec?`<div class="sech" style="margin:0">${rich(q.sec)}</div>`:''}
    <div class="hd"><b class="qn">Câu</b><input data-qi="${i}" data-f="no" value="${esc(q.no)}" placeholder="${i+1}" style="width:64px" aria-label="Số câu"><select data-qi="${i}" data-f="type" aria-label="Loại câu">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}" ${q.type===k?'selected':''}>${v}</option>`).join('')}</select>
    ${q.type==='mc'?`<label class="chk small" style="min-height:0"><input type="checkbox" data-qi="${i}" data-f="err" ${q.err?'checked':''}>Tìm lỗi sai</label>`:''}
    <label class="row small" style="gap:6px">Điểm <input type="number" step="0.05" min="0" style="width:84px" data-qi="${i}" data-f="points" value="${esc(q.points)}"></label>
    ${q.nokey?'<span class="tag r">Chưa có đáp án</span>':q.aiFix?`<span class="tag r">AI sửa đáp án: ${esc(q.aiOld||'?')} → ${esc(aiKeyStr(q))}</span><button class="btn ghost sm" data-act="aiRevert" data-qi="${i}">Giữ đáp án cũ ${esc(q.aiOld||'')}</button>`:q.aiDoubt?`<span class="tag r">AI nghi ngờ: AI chọn ${esc(q.aiDoubt)}</span>`:q.aiKey?'<span class="tag">AI điền đáp án – hãy kiểm tra</span>':q.aiChk?'<span class="tag">AI đã kiểm tra ✓</span>':''}
    <span style="flex:1"></span><button class="x" data-act="up" data-qi="${i}" ${i?'':'disabled'} aria-label="Lên">↑</button><button class="x" data-act="down" data-qi="${i}" ${i<n-1?'':'disabled'} aria-label="Xuống">↓</button><button class="x" data-act="delQ" data-qi="${i}" aria-label="Xóa câu">🗑</button></div>
    <textarea data-qi="${i}" data-f="text" rows="2" placeholder="Nội dung câu hỏi (gạch chân: __từ__ · in đậm: **từ**)">${esc(q.text)}</textarea>
    ${body}
    <div class="f2"><label><div class="lbl">Giải thích / lời giải (hiện cho học sinh sau khi nộp)</div><textarea data-qi="${i}" data-f="exp" rows="2">${esc(q.exp)}</textarea></label>
    <label><div class="lbl">Chủ đề / kỹ năng (để theo dõi tiến bộ)</div><input data-qi="${i}" data-f="tag" value="${esc(q.tag||'')}" list="tagList" placeholder="vd. Thì hiện tại hoàn thành"></label></div>
    <details${q.sec||q.pid?' open':''}><summary class="small muted">Phần &amp; bài đọc</summary><div class="f2" style="margin-top:8px">
      <label><div class="lbl">Hướng dẫn phần (hiện ngay trước câu này)</div><input data-qi="${i}" data-f="sec" value="${esc(q.sec)}" placeholder="Questions 31–35: Choose a suitable word…"></label>
      <label><div class="lbl">Thuộc bài đọc</div><select data-qi="${i}" data-f="pid"><option value="">(không)</option>${(E.passages||[]).map((p,k)=>`<option value="${esc(p.id)}" ${q.pid===p.id?'selected':''}>Bài đọc ${k+1}${p.title?': '+esc(p.title.slice(0,40)):''}</option>`).join('')}</select></label></div></details>
  </div>`;
}
function pEdit(p,k){return `<div class="eq"><div class="hd"><b class="qn">Bài đọc ${k+1}</b><span class="small muted">${S.edit.qs.filter(q=>q.pid===p.id).length} câu dùng bài này</span><span style="flex:1"></span><button class="x" data-act="delP" data-pi="${k}" aria-label="Xóa bài đọc">🗑</button></div>
  <input data-pi="${k}" data-pf="title" value="${esc(p.title)}" placeholder="Tiêu đề bài đọc (có thể để trống)">
  <textarea data-pi="${k}" data-pf="text" rows="6" placeholder="Dán nội dung bài đọc. Mỗi đoạn một dòng. Chỗ trống: (1) ______ · gạch chân: __từ__">${esc(p.text)}</textarea></div>`}
function vxCard(e){
  const set=e.vocabSet&&S.vocab.find(v=>v.id===e.vocabSet),vx=e._vocab,can=sample&&e.qs.length&&(!e.subject||/anh|english/i.test(e.subject));
  if(!vx&&!can&&!set)return '';
  const chips=vx?vx.words.map(w=>`<span class="vxc" title="${esc(w.mean||'')}">${esc(w.w)}<button class="x" data-act="vxDel" data-id="${esc(w.id)}" aria-label="Bỏ ${esc(w.w)}">×</button></span>`).join(''):'';
  return `<div class="card vxcard" style="margin:12px 0"><div class="row" style="justify-content:space-between;align-items:center"><b>Từ vựng của đề</b>${can?`<button class="btn ghost sm" data-act="aiVocab" id="aiVocabBtn">AI tách từ &amp; cụm từ cần học</button>`:''}</div>
    ${set?`<p class="small muted" style="margin:6px 0 0">Đề đang gắn bộ “${esc(set.title)}” (${set.words.length} từ). Từ mới tách được sẽ thêm vào bộ này khi lưu đề.</p>`:''}
    ${vx?`<label class="chk" style="flex-direction:row;margin:8px 0"><input type="checkbox" data-e="_vmk" ${vx.mk?'checked':''}>Khi lưu đề, ${set?'thêm':'tạo bộ từ vựng “'+esc(vx.auto?vocabTitleOf(e):vx.title)+'” gồm'} ${vx.words.length} từ/cụm từ để học sinh học bằng flashcard và mini test</label>
      <details${vx.words.length<=40?' open':''}><summary class="small">Xem / bỏ bớt từ (${vx.words.length})</summary><div class="vxl">${chips||'<span class="small muted">Chưa có từ nào.</span>'}</div></details>`:`<p class="small muted" style="margin:6px 0 0">AI đọc bài đọc, câu hỏi và phương án để chọn từ khoá, collocation, cụm động từ, thành ngữ… kèm nghĩa theo ngữ cảnh, phiên âm và câu ví dụ lấy từ chính đề.</p>`}
  </div>`;
}
function vEdit(){
  const e=S.edit;e.passages=e.passages||[];const tot=e.qs.reduce((s,q)=>s+(+q.points||0),0),nk=e.qs.filter(q=>q.nokey).length;
  app.innerHTML=`
  <div class="sec"><h2>${e.id&&exById(e.id)?'Sửa đề':'Đề mới'}</h2><span class="muted small" id="eqc">${e.qs.length} câu · tổng ${num(tot)} điểm (quy về thang 10)</span></div>
  <div class="f2">
    <label><div class="lbl">Tên đề</div><input data-e="title" value="${esc(e.title)}" placeholder="Kiểm tra 15 phút – Unit 3"></label>
    <label><div class="lbl">Môn</div><input data-e="subject" value="${esc(e.subject)}" placeholder="Tiếng Anh"></label>
    <label><div class="lbl">Thư mục</div><select id="e-folder" data-e="folder">${fOptions(e.folder||exFolder(e))}</select></label>
    <label><div class="lbl">Thời gian (phút, 0 = không giới hạn)</div><input type="number" min="0" data-e="minutes" value="${esc(e.minutes)}"></label>
  </div>
  <label style="margin-top:12px"><div class="lbl">Phần đầu đề (in trên đầu tờ đề: tên kì thi, mã đề, môn, thời gian) — để trống nếu không cần</div><textarea data-e="head" rows="3" placeholder="**ĐỀ KIỂM TRA CUỐI HỌC KÌ 1**&#10;**MÃ ĐỀ: 1205**">${esc(e.head||'')}</textarea></label>
  <label style="margin-top:12px"><div class="lbl">Hướng dẫn cho học sinh</div><input data-e="desc" value="${esc(e.desc)}" placeholder="Đọc kỹ đề, làm hết các câu rồi bấm Nộp bài."></label>
  <div class="row" style="margin-top:6px">
    <label class="chk"><input type="checkbox" data-e="open" ${e.open?'checked':''}>Mở cho học sinh làm</label>
    <label class="chk"><input type="checkbox" data-e="showKey" ${e.showKey!==false?'checked':''}>Hiện đáp án &amp; giải thích sau khi nộp</label>
    <label class="chk"><input type="checkbox" data-e="retry" ${e.retry?'checked':''}>Cho làm lại</label>
  </div>
  <details class="imp" ${e.qs.length&&!S.impMsg?'':'open'}><summary>Nhập đề: tải file Word, dán đề hoặc nhờ AI soạn</summary>
    <div class="row" style="margin:6px 0 10px"><label class="btn">Tải file Word (.docx)<input type="file" id="docx" accept=".docx" hidden></label>${sample&&e.qs.length?'<button class="btn ghost" data-act="aiSolve">AI giải &amp; kiểm tra đáp án</button>':''}<span class="small muted">${sample?'AI tự đọc cấu trúc của mọi dạng đề — không cần theo mẫu: các phần, bài đọc dùng chung, trắc nghiệm, đúng/sai, điền từ, tự luận, nhiều mã đề, bảng đáp án, lời giải. Chữ và định dạng giữ nguyên theo file.':'Nhận dạng: phần “Questions 31–35…”, bài đọc dùng chung, phương án trên một dòng, câu tìm lỗi sai (phần gạch chân), bảng từ vựng, bảng đáp án.'}</span></div>
    <p class="small muted">Hoặc dán đề vào ô dưới rồi bấm <b>Nhận dạng đề</b>.${sample?' AI sẽ tự hiểu bố cục đề.':''} Khi không có AI: đánh dấu đáp án đúng bằng dấu * trước phương án, dòng “Đáp án: B”, hoặc “BẢNG ĐÁP ÁN” ở cuối. Đề không theo mẫu hoặc chỉ là một chủ đề → <b>AI soạn / chuyển đề</b>.</p>
    <details><summary class="small">Xem mẫu định dạng</summary><div class="fmt">${esc(SAMPLE_FMT)}</div></details>
    <textarea id="imp" rows="7" placeholder="Dán đề vào đây…"></textarea>
    <div class="row" style="margin-top:10px"><button class="btn" data-act="parse">Nhận dạng đề</button>${sample?`<button class="btn ghost" data-act="aiGen">AI soạn / chuyển đề</button><label class="row small" style="gap:6px">số câu khi soạn theo chủ đề <input id="aiN" type="number" min="1" max="40" value="10" style="width:80px"></label>`:''}</div>
    <p id="impMsg" class="small" style="margin:8px 0 0;color:var(--blue)">${esc(S.impMsg||'')}</p>
  </details>
  ${nk?`<div class="note" style="border-radius:10px;margin:12px 0;text-align:left"><b>${nk} câu chưa có đáp án.</b> Chọn đáp án ở từng câu${sample?', hoặc để AI giải và điền đáp án kèm giải thích (thầy cô kiểm tra lại trước khi mở đề).':'.'} ${sample?`<button class="btn sm" data-act="aiSolve" id="aiSolveBtn">AI giải, điền đáp án &amp; lời giải</button>`:''}</div>`:''}
  ${e._more&&e._more.length?`<div class="note" style="border-radius:10px;margin:12px 0;text-align:left"><b>File có ${e._more.length+1} mã đề:</b> ${[e.code||'1',...e._more.map(x=>x.code||'?')].map(esc).join(', ')}. Đang mở mã ${esc(e.code||'đầu tiên')}; khi bấm <b>Lưu đề</b>, ${e._more.length} mã còn lại (${e._more.map(x=>x.qs.length+' câu').join(', ')}) cũng được lưu thành đề riêng trong cùng thư mục, cùng cài đặt.</div>`:''}
  ${vxCard(e)}
  <h3 style="margin:22px 0 4px">Bài đọc dùng chung</h3><p class="small muted" style="margin:0">Bài đọc hiện bên cạnh các câu hỏi của nó (màn hình rộng) để học sinh vừa đọc vừa làm.</p>
  <div id="ps">${e.passages.map(pEdit).join('')}</div><button class="btn ghost sm" data-act="addP">+ Bài đọc</button>
  <h3 style="margin:22px 0 4px">Câu hỏi</h3>
  <datalist id="tagList">${[...new Set(S.exams.flatMap(x=>(x.qs||[]).map(q=>q.tag)).concat(e.qs.map(q=>q.tag)).filter(Boolean))].map(t=>`<option value="${esc(t)}">`).join('')}</datalist>
  <div id="qs">${e.qs.map((q,i)=>qEdit(q,i,e.qs.length)).join('')}</div>
  <div class="row"><span class="small muted">Thêm câu:</span>${Object.entries(TYPES).map(([k,v])=>`<button class="btn ghost sm" data-act="addQ" data-t="${k}">+ ${v}</button>`).join('')}</div>
  <label style="margin-top:18px"><div class="lbl">Ghi chú mở rộng (hiện cho học sinh sau khi nộp, vd. nghĩa các cụm động từ)</div><textarea data-e="notes" rows="3">${esc(e.notes||'')}</textarea></label>
  <div class="foot"><div class="row end"><span class="small muted" id="dirty">${S.dirty?'Có thay đổi chưa lưu':''}</span><button class="btn ghost" data-act="close">Đóng</button><button class="btn" data-act="save">Lưu đề</button></div></div>`;
}
function rerenderQs(){const y=scrollY;$('#qs').innerHTML=S.edit.qs.map((q,i)=>qEdit(q,i,S.edit.qs.length)).join('');scrollTo(0,y);markDirty()}
function rerenderEdit(){const y=scrollY;vEdit();scrollTo(0,y);markDirty()}
function markDirty(){S.dirty=true;const c=$('#eqc');if(c&&S.edit)c.textContent=`${S.edit.qs.length} câu · tổng ${num(S.edit.qs.reduce((s,q)=>s+(+q.points||0),0))} điểm (quy về thang 10)`;const d=$('#dirty');if(d)d.textContent='Có thay đổi chưa lưu'}
function mergeParsed(r){
  const E=S.edit;E.passages=E.passages||[];E.qs.push(...r.qs);E.passages.push(...r.passages);if(!E.title&&r.title)E.title=r.title;
  const nk=r.qs.filter(q=>q.nokey).length;
  S.impMsg=`Đã thêm ${r.qs.length} câu${r.passages.length?', '+r.passages.length+' bài đọc':''}${nk?` · ${nk} câu chưa có đáp án`:''}. Kiểm tra lại bên dưới.`;
}
function examFromText(t){
  const r=parse(t),m=headMeta(r.pre||[]);
  return{r,m,title:[m.title||r.title,m.subject&&!/tiếng anh/i.test(m.title||'')?m.subject+(m.grade?' '+m.grade.replace(/^Lớp\s*/,''):''):(m.grade&&!/lớp/i.test(m.title||'')?'Tiếng Anh '+m.grade.replace(/^Lớp\s*/,''):''),m.code?'Mã đề '+m.code:''].filter(Boolean).join(' – ')};
}
// any layout: Claude reads the structure (see aiimport.js); the fixed-rule reader is the fallback
async function readExamText(text,say){
  if(sample&&String(text).trim()){
    try{const ex=await aiReadExam(text,(k,n)=>say(`AI đang đọc cấu trúc đề… ${k}/${n} phần`));if(ex.length)return{ex,ai:true}}
    catch(e){console.warn('AI read',e);if(e?.code==='rate_limited')say('AI đang bận, dùng nhận dạng thường…')}
  }
  return{ex:splitCodes(text).map(examFromText).filter(x=>x.r.qs.length),ai:false};
}
const leftNote=x=>x.left&&x.left.length?'— Các dòng AI chưa xếp vào câu nào (thầy cô xem lại) —\n'+x.left.join('\n'):'';
async function importDocx(f){
  if(!f)return;const say=t=>{const m=$('#impMsg');if(m)m.textContent=t};say('Đang đọc file Word…');
  try{
    const d=await docxExam(f),{ex,ai}=await readExamText(d.text,say);
    if(!ex.length&&!d.tables.length)throw new Error('empty');
    const E=S.edit;E.passages=E.passages||[];
    const blank=E.qs.length&&E.qs.every(q=>!String(q.text||'').trim()&&!(q.opts||[]).some(o=>String(o).trim()));
    if(blank){E.qs=[];E.passages=[]}
    if(ex.length){const f0=ex[0];mergeParsed(f0.r);
      if(blank||!E.title||E.title===TPL[E.format]?.title)E.title=f0.title||E.title;
      if(f0.m.head)E.head=f0.m.head;if(f0.m.code)E.code=f0.m.code;if(f0.m.minutes)E.minutes=f0.m.minutes;
      if(f0.m.subject&&!E.subject)E.subject=f0.m.subject;if(f0.m.grade)E.grade=f0.m.grade;
      if(!ai&&(ex.length===40||f0.r.qs.length===40))E.format=E.format||'thpt';
      const extra=[f0.notes,leftNote(f0)].filter(Boolean).join('\n\n');if(extra)E.notes=[E.notes,extra].filter(Boolean).join('\n\n');
      E._more=ex.slice(1).map(x=>({title:x.title,head:x.m.head||'',code:x.m.code||'',minutes:x.m.minutes||E.minutes,subject:x.m.subject||E.subject,grade:x.m.grade||E.grade,qs:x.r.qs,passages:x.r.passages,notes:x.notes||''}));
      if(ai)S.impMsg=aiSummary(ex)+(f0.left?.length?` Có ${f0.left.length} dòng AI chưa xếp vào câu nào, đã chép vào ô Ghi chú.`:'');
      else{if(sample)S.impMsg+=' (AI chưa đọc được file, đã dùng nhận dạng theo mẫu.)';if(E._more.length)S.impMsg+=` File có ${ex.length} mã đề.`}}
    const v=vocabFromTables(d.tables),extra=vocabFromLines(d.after);
    if(d.after.trim())E.notes=[E.notes,d.after.trim()].filter(Boolean).join('\n');
    const words=[...v.words,...extra];
    if(words.length){E._vocab={title:v.title&&v.title===v.title.toUpperCase()?v.title.charAt(0)+v.title.slice(1).toLowerCase().replace(/đề (\d+)/i,'Đề $1'):v.title||('Từ vựng – '+(E.title||f.name.replace(/\.docx$/i,''))),words,mk:true};S.impMsg+=` Nhận ${words.length} từ vựng.`}
    S.dirty=true;rerenderEdit();
    if(sample&&ex.length)(async()=>{await aiNormalize();await aiVocab()})();
  }catch(e){console.error(e);say('Không đọc được file. Hãy dùng file .docx (Word 2007 trở lên), hoặc mở file và dán nội dung vào ô bên dưới.')}
}
// pasted text: same reader
async function importText(txt){
  const say=t=>{const m=$('#impMsg');if(m)m.textContent=t};
  if(!txt.trim()){say('Hãy dán đề vào ô trên.');return}
  const {ex,ai}=await readExamText(txt,say);
  const r={qs:ex.flatMap(x=>x.r.qs),passages:ex.flatMap(x=>x.r.passages),title:ex[0]?.title||''};
  if(!r.qs.length){say('Không nhận ra câu nào'+(sample?'.':' — xem lại mẫu định dạng.'));return}
  const E=S.edit;
  if(E.qs.length&&E.qs.every(q=>!q.text.trim())&&await ask('Thay khung đề trống bằng các câu vừa nhận dạng?','Thay khung')){E.qs=[];E.passages=[]}
  mergeParsed(r);if(ai)S.impMsg=aiSummary(ex)+' Kiểm tra lại bên dưới.';
  const extra=ex.map(x=>[x.notes,leftNote(x)].filter(Boolean).join('\n\n')).filter(Boolean).join('\n\n');if(extra)E.notes=[E.notes,extra].filter(Boolean).join('\n\n');
  rerenderEdit();
  if(sample&&r.qs.length)(async()=>{await aiNormalize();await aiVocab()})();
}
document.addEventListener('change',e=>{if(e.target.id==='docx'&&S.edit){importDocx(e.target.files[0]);e.target.value=''}});
// AI solves every question on its own (it is NOT shown the current key), then compares.
// Missing keys are filled; a key the AI disagrees with is corrected and flagged (old key kept in aiOld so the
// teacher can switch back with one click). Question text, options and passages are never rewritten.
const AI_WARN=/cho sẵn|ghi sẵn|được cung cấp|Lưu ý|LƯU Ý|có vẻ sai/;
function aiKeyStr(q){return q.type==='mc'?L[+q.key]:q.type==='tf'?q.items.map(it=>it.a?'Đ':'S').join(''):String(q.key||'')}
function aiApply(q,a,st){
  const ks=String(a.key??'').trim(),conf=String(a.conf||'').toLowerCase(),sure=!/thấp|low/.test(conf),exp=String(a.exp||'').trim();
  let agree=false,newKey=null;
  if(q.type==='mc'){const kk=L.indexOf(ks.replace(/[^A-Ha-h]/g,'').toUpperCase().charAt(0));if(kk<0||kk>=q.opts.length)return;
    if(q.nokey){q.key=kk;q.nokey=false;q.aiKey=true;st.filled++}else if(+q.key===kk)agree=true;else newKey=kk}
  else if(q.type==='tf'){const m=ks.match(/[đsĐStTfF]/g);if(!m||m.length!==q.items.length)return;const v=m.map(c=>/[đĐtT]/.test(c));
    if(q.nokey){q.items.forEach((it,i)=>it.a=v[i]);q.nokey=false;q.aiKey=true;st.filled++}else if(q.items.every((it,i)=>it.a===v[i]))agree=true;else newKey=v}
  else if(q.type==='short'){if(!ks)return;
    if(q.nokey){q.key=ks;q.nokey=false;q.aiKey=true;st.filled++}
    else if(ks.split('|').map(norm).some(x=>String(q.key||'').split('|').map(norm).includes(x)))agree=true;
    else{q.aiDoubt=ks;st.doubt++}}
  if(newKey!=null&&st.verify){st.verify.push({q,a,newKey});return}
  if(newKey!=null){
    if(sure){q.aiOld=aiKeyStr(q);if(q.type==='mc')q.key=newKey;else q.items.forEach((it,i)=>it.a=newKey[i]);q.aiFix=true;q.aiKey=true;delete q.aiDoubt;if(exp)q.exp=exp;st.fixed++}
    else{q.aiDoubt=q.type==='mc'?L[newKey]:newKey.map(x=>x?'Đ':'S').join('');st.doubt++}
  }
  if(agree){delete q.aiDoubt;st.ok++}
  q.aiChk=1;
  if(exp&&(!q.exp||AI_WARN.test(q.exp)))q.exp=exp;
  if((!q.tag||q.tagAuto)&&a.tag){q.tag=String(a.tag);q.tagAuto=false}
}
async function aiSolveExam(E,onStep){
  const todo=E.qs.filter(q=>q.type==='mc'&&q.opts.filter(o=>String(o).trim()).length>1||q.type==='tf'&&q.items.length||q.type==='short'&&(String(q.text).trim()||q.pid));
  const st={done:0,solved:0,filled:0,fixed:0,doubt:0,ok:0};
  for(let k=0;k<todo.length;k+=10){
    const batch=todo.slice(k,k+10);onStep&&onStep(k,todo.length);
    const pids=[...new Set(batch.map(q=>q.pid).filter(Boolean))];
    const passTxt=pids.map(id=>{const p=(E.passages||[]).find(x=>x.id===id);return p?`[Bài đọc ${id}] ${p.title||''}\n${p.text}`:''}).join('\n\n');
    const qTxt=batch.map(q=>`#${q.id} | Câu ${q.no||''}${q.pid?' (dựa vào bài đọc '+q.pid+')':''}${q.err?' [TÌM LỖI SAI — 4 phần gạch chân viết dạng __...__]':''}${q.type==='tf'?' [ĐÚNG/SAI từng ý]':q.type==='short'?' [TRẢ LỜI NGẮN]':''}\n${q.sec?'Yêu cầu: '+q.sec+'\n':''}${q.text}\n${q.type==='mc'?q.opts.map((o,j)=>L[j]+'. '+o).join('\n'):q.type==='tf'?q.items.map((it,j)=>LS[j]+') '+it.t).join('\n'):''}`).join('\n\n');
    const prompt=`Bạn là giáo viên ${E.subject||'Tiếng Anh'} giỏi, chuyên luyện thi tốt nghiệp THPT và đánh giá năng lực. Hãy TỰ GIẢI chính xác từng câu dưới đây (ký hiệu **đậm**, *nghiêng*, __gạch chân__ là định dạng của đề gốc).
${passTxt?'BÀI ĐỌC:\n'+passTxt+'\n\n':''}CÂU HỎI:
${qTxt}

Cách làm cho mỗi câu: đọc kỹ yêu cầu (CLOSEST/OPPOSITE, NOT/TRUE, refers to, best fits…), đối chiếu với bài đọc hoặc quy tắc ngữ pháp, loại trừ từng phương án sai rồi mới chọn.
- Trắc nghiệm: chọn 1 đáp án đúng nhất (A/B/C/D).
- [ĐÚNG/SAI từng ý]: chuỗi Đ/S theo thứ tự các ý (vd "ĐSSĐ").
- [TRẢ LỜI NGẮN]: đáp án ngắn, nhiều cách chấp nhận ngăn bởi |.
- exp: lời giải bằng tiếng Việt, 1–3 câu: vì sao đáp án đúng (quy tắc ngữ pháp, nghĩa từ, hoặc dẫn chứng trong bài đọc) và vì sao các phương án khác sai; câu tìm lỗi sai thì nêu cách sửa. Không nhắc tới "đáp án cho sẵn".
- conf: "cao" nếu chắc chắn, "vừa", hoặc "thấp" nếu câu mơ hồ.
- tag: chủ đề ngắn, thống nhất (vd. Điền từ – văn bản ngắn, Sắp xếp câu / hội thoại, Điền câu vào đoạn văn, Đọc hiểu – ý chính, Đọc hiểu – từ vựng, Đọc hiểu – quy chiếu, Đọc hiểu – chi tiết, Đọc hiểu – suy luận, Mệnh đề quan hệ, Cụm động từ, Từ loại, Lượng từ, Rút gọn mệnh đề, Collocation).
Không viết lại đề. Chỉ trả về JSON: {"answers":[{"id":"mã sau dấu #","key":"…","conf":"cao|vừa|thấp","exp":"…","tag":"…"}]}`;
    const r=await sample.json(prompt,{modelTier:'complex'});
    st.verify=[];
    (r?.answers||[]).forEach(a=>{const q=E.qs.find(x=>x.id===String(a.id).replace(/^#/,''));if(!q)return;aiApply(q,a,st);st.done++});
    // a disagreement with the stored key is looked at a second time, both answers side by side, before anything changes
    const V=st.verify;st.verify=null;
    if(V.length){
      const show=v=>v.q.type==='mc'?L[v.newKey]:v.newKey.map(x=>x?'Đ':'S').join('');
      const vTxt=V.map(v=>{const q=v.q;return `#${q.id} | Câu ${q.no||''}${q.pid?' (bài đọc '+q.pid+')':''}${q.err?' [TÌM LỖI SAI]':''}${q.type==='tf'?' [ĐÚNG/SAI từng ý]':''}\n${q.sec?'Yêu cầu: '+q.sec+'\n':''}${q.text}\n${q.type==='mc'?q.opts.map((o,j)=>L[j]+'. '+o).join('\n'):q.items.map((it,j)=>LS[j]+') '+it.t).join('\n')}\nĐáp án đang lưu: ${aiKeyStr(q)} · Một lời giải khác cho ra: ${show(v)}`}).join('\n\n');
      let r2=null;
      try{r2=await sample.json(`Bạn là giám khảo chấm thi ${E.subject||'Tiếng Anh'} rất cẩn thận. Với mỗi câu dưới đây có hai đáp án mâu thuẫn. Hãy đọc lại kỹ yêu cầu, bài đọc và từng phương án, rồi quyết định đáp án ĐÚNG (có thể là một trong hai hoặc phương án khác).
${passTxt?'BÀI ĐỌC:\n'+passTxt+'\n\n':''}${vTxt}

Chỉ trả về JSON: {"answers":[{"id":"mã sau dấu #","key":"đáp án đúng","conf":"cao|vừa|thấp","exp":"lời giải tiếng Việt 1–3 câu: vì sao đúng, vì sao phương án kia sai"}]}`,{modelTier:'complex'})}catch(e){}
      V.forEach(v=>{const a2=(r2?.answers||[]).find(x=>String(x.id).replace(/^#/,'')===v.q.id);
        const k2=String(a2?.key??'').trim(),same=v.q.type==='mc'?L.indexOf(k2.replace(/[^A-Ha-h]/g,'').toUpperCase().charAt(0))===v.newKey:(k2.match(/[đsĐStTfF]/g)||[]).map(c=>/[đĐtT]/.test(c)).join()===v.newKey.join();
        if(a2&&same)aiApply(v.q,{...a2,conf:/thấp/.test(String(a2.conf||''))||/thấp/.test(String(v.a.conf||''))?'thấp':'cao'},st);
        else if(a2&&k2)aiApply(v.q,{...a2,conf:'thấp'},st);
        else aiApply(v.q,{...v.a,conf:'thấp'},st)});
    }
  }
  st.solved=st.filled;return st;
}
async function aiNormalize(){
  const E=S.edit;if(!sample){toast('Cần đăng nhập Claude để dùng AI.');return}
  const all=[E,...(E._more||[])],btn=$('#aiSolveBtn');if(btn)btn.disabled=true;
  const say=t=>{S.impMsg=t;const m=$('#impMsg');if(m)m.textContent=t};
  let solved=0,done=0,fixed=0,doubt=0;const base=(S.impMsg||'').replace(/\s*AI (đã|đang) (chuẩn hoá|giải|kiểm tra)[\s\S]*$/,'');
  try{for(let i=0;i<all.length;i++){const r=await aiSolveExam(all[i],(k,n)=>say(`${base} AI đang giải & kiểm tra đáp án${all.length>1?' mã '+(all[i].code||i+1):''}: ${k}/${n} câu…`));solved+=r.filled;done+=r.done;fixed+=r.fixed;doubt+=r.doubt;all[i].aiChecked=Date.now()}
    say(`${base} AI đã tự giải ${done} câu${solved?`, điền đáp án cho ${solved} câu`:''}${fixed?`, sửa ${fixed} đáp án sai (nhãn đỏ “AI sửa đáp án” — bấm để giữ đáp án cũ nếu cần)`:''}${doubt?`, ${doubt} câu AI chưa chắc (nhãn “AI nghi ngờ”)`:''}; lời giải đã ghi vào từng câu. Câu chữ và định dạng giữ nguyên theo file gốc.`)}
  catch(e){say(`${base} ${e?.code==='rate_limited'?'AI đang bận':'AI chưa chuẩn hoá xong'} (${done} câu đã xong) — bấm “AI chuẩn hoá” để làm tiếp.`)}
  S.dirty=true;rerenderEdit();
}
const aiSolve=aiNormalize;
async function saveExam(){
  const e=S.edit;if(!e.title.trim()){toast('Hãy đặt tên đề.');return}
  if(!db){toast('Chưa kết nối kho dữ liệu, chưa lưu được.');return}
  const bad=e.qs.findIndex(q=>!q.text.trim()&&!q.pid&&!(q.opts||[]).some(o=>String(o).trim())||(q.type==='mc'&&q.opts.filter(o=>o.trim()).length<2)||(q.type==='tf'&&!q.items.length));
  if(bad>=0&&!(await ask(`Câu ${qNo(e.qs[bad],bad)} còn thiếu nội dung hoặc phương án. Vẫn lưu?`,'Vẫn lưu')))return;
  const nk=e.qs.filter(q=>q.nokey).length;
  if(nk&&e.open&&!(await ask(`${nk} câu chưa có đáp án nhưng đề đang mở cho học sinh. Vẫn lưu?`,'Vẫn lưu')))return;
  const id=e.id||rid();const body=JSON.parse(JSON.stringify({...e,qs:e.qs.map(clean),minutes:+e.minutes||0,at:Date.now()}));delete body.id;delete body._vocab;delete body._more;
  try{
    const vset=e.vocabSet&&S.vocab.find(v=>v.id===e.vocabSet);
    if(e._vocab&&e._vocab.mk&&vset){const have=new Set(vset.words.map(w=>lc(w.w))),add=e._vocab.words.filter(w=>w.w&&!have.has(lc(w.w)));
      if(add.length){const vb=JSON.parse(JSON.stringify({...vset,words:[...vset.words,...add],at:Date.now()}));delete vb.id;await db.doc('vocab/'+vset.id).set(vb);toast(`Đã thêm ${add.length} từ vào bộ từ vựng của đề.`)}delete e._vocab}
    else if(e._vocab&&e._vocab.mk&&e._vocab.words.length){const vid=rid();await db.doc('vocab/'+vid).set({title:e._vocab.auto?vocabTitleOf(e):e._vocab.title,desc:'Từ vựng đi kèm '+e.title,level:'',open:true,words:e._vocab.words,at:Date.now()});body.vocabSet=vid;e.vocabSet=vid;delete e._vocab;toast('Đã tạo bộ từ vựng.')}
    await db.doc('exams/'+id).set(body);S.edit.id=id;
    if(e._more&&e._more.length){const n=e._more.length;for(const x of e._more){const xid=rid();const xb=JSON.parse(JSON.stringify({...body,...x,qs:x.qs.map(clean),passages:x.passages||[],at:Date.now()}));delete xb._more;await db.doc('exams/'+xid).set(xb)}delete e._more;toast(`Đã lưu ${n+1} mã đề.`)}S.dirty=false;toast('Đã lưu đề.');const d=$('#dirty');if(d)d.textContent='Đã lưu';
  }catch(err){toast(err?.code==='quota_exceeded'?'Kho dữ liệu đã đầy.':'Lưu chưa được, thử lại.')}
}
async function aiGen(){
  const txt=$('#imp').value.trim(),msg=$('#impMsg');if(!txt){toast('Hãy dán đề hoặc ghi chủ đề.');return}
  const n=+$('#aiN').value||10;msg.textContent='AI đang soạn đề…';
  const prompt=`Bạn là chuyên gia ra đề và giáo viên giàu kinh nghiệm. Chuyển nội dung dưới đây thành câu hỏi thi dạng JSON.
- Nếu nội dung là một đề có sẵn: chuyển trung thành, giữ nguyên câu chữ và thứ tự, không thêm bớt câu; nếu đề ghi đáp án thì dùng đáp án đó; nếu không, tự giải và điền đáp án đúng.
- Nếu nội dung là chủ đề hoặc yêu cầu: soạn ${n} câu chính xác, rõ ràng, đa dạng mức độ (nhận biết, thông hiểu, vận dụng), phù hợp chương trình phổ thông Việt Nam.
Loại câu: "mc" trắc nghiệm 1 đáp án; "tf" đúng/sai nhiều ý (thường 4 ý); "short" trả lời ngắn (một từ, cụm từ, con số); "essay" tự luận/viết câu/viết đoạn.
Chỉ trả về JSON: {"questions":[{"type":"mc|tf|short|essay","text":"nội dung câu hỏi","opts":["phương án",...] (chỉ mc, không ghi chữ A/B ở đầu),"key": (mc: số thứ tự đáp án đúng, bắt đầu từ 0; short: đáp án, nhiều cách chấp nhận ngăn bởi |; essay: đáp án mẫu hoặc tiêu chí chấm),"items":[{"t":"mệnh đề","a":true}] (chỉ tf),"points":số điểm,"exp":"giải thích ngắn bằng tiếng Việt","tag":"chủ đề/kỹ năng ngắn gọn, dùng thống nhất giữa các câu (vd. Thì hiện tại hoàn thành, Đọc hiểu, Từ vựng)"}]}
Nội dung:
"""
${txt}
"""`;
  try{const r=await sample.json(prompt,{modelTier:'complex'});const qs=(r?.questions||[]).map(clean);if(!qs.length)throw 0;S.edit.qs.push(...qs);S.impMsg=`AI đã thêm ${qs.length} câu — thầy cô kiểm tra lại đáp án trước khi mở đề.`;rerenderEdit()}
  catch(e){msg.textContent=e?.code==='rate_limited'?'AI đang bận, thử lại sau.':'AI chưa soạn được, hãy thử lại hoặc dùng Nhận dạng đề.'}
}

/* ---------- teacher: results ---------- */
function rowsFor(ex){return S.subs.filter(s=>s.exams?.[ex.id]).map(s=>{const sub=s.exams[ex.id];return{uid:s.id,sub,sc:score(ex,sub)}}).sort((a,b)=>(a.sub.cls||'').localeCompare(b.sub.cls||'')||(a.sub.name||'').localeCompare(b.sub.name||'','vi'))}
function vResults(){
  if(!S.exams.length){app.innerHTML='<div class="empty">Chưa có đề nào.</div>';return}
  const ex=exById(S.resEx)||S.exams[0];S.resEx=ex.id;
  const rows=rowsFor(ex),n=rows.length,avg=n?rows.reduce((s,r)=>s+r.sc.ten,0)/n:0,pend=rows.filter(r=>r.sc.pending).length;
  const qrate=(ex.qs||[]).map((q,i)=>{const v=rows.map(r=>r.sc.per[q.id]).filter(x=>x!=null);return{i,rate:v.length?v.reduce((a,b)=>a+b,0)/v.length:null}});
  app.innerHTML=`
  <div class="sec"><h2>Bài nộp &amp; chấm</h2><label style="width:min(100%,360px)"><span class="lbl">Chọn đề</span><select id="resEx">${S.exams.map(e=>`<option value="${esc(e.id)}" ${e.id===ex.id?'selected':''}>${esc(e.title||'Đề chưa đặt tên')}</option>`).join('')}</select></label></div>
  <div class="stats">
    <div class="stat"><b>${n}</b>bài đã nộp</div>
    <div class="stat"><b>${n?num(Math.round(avg*10)/10):'–'}</b>điểm trung bình</div>
    <div class="stat"><b>${n?num(Math.max(...rows.map(r=>r.sc.ten))):'–'}</b>cao nhất</div>
    <div class="stat r"><b>${pend}</b>bài chờ chấm tự luận</div>
  </div>
  ${n?`<h3 style="margin:18px 0 8px">Tỉ lệ làm đúng từng câu</h3><p class="small muted" style="margin:0 0 8px">Câu tô đỏ (dưới 50%) là phần kiến thức cả lớp cần ôn lại.</p>
  ${qrate.map(r=>`<div class="hbar ${r.rate!=null&&r.rate<.5?'lo':''}"><span style="background:none">Câu ${r.i+1}</span><span><i style="width:${r.rate==null?0:Math.round(r.rate*100)}%"></i></span><b>${r.rate==null?'chờ':Math.round(r.rate*100)+'%'}</b></div>`).join('')}`:''}
  <div class="sec"><h3>Danh sách học sinh</h3>${n?'<button class="btn ghost sm" data-act="copyTable">Sao chép bảng điểm (dán vào Excel)</button>':''}</div>
  ${n?`<table class="t stack"><thead><tr><th>Học sinh</th><th>Lớp</th><th>Điểm</th><th>Nộp lúc</th><th>Trạng thái</th><th></th></tr></thead><tbody>
  ${rows.map(r=>`<tr><td><b>${esc(r.sub.name||'(không tên)')}</b></td><td>${esc(r.sub.cls||'')}</td><td><span class="pen">${num(r.sc.ten)}</span></td><td>${fmtT(r.sub.at)}</td><td>${r.sc.pending?`<span class="tag r">${r.sc.pending} câu chờ chấm</span>`:r.sub.review||r.sub.comment?'<span class="tag">Đã sửa bài</span>':'<span class="tag">Chấm tự động</span>'}</td><td><button class="btn sm" data-act="open" data-u="${esc(r.uid)}">Xem &amp; sửa bài</button></td></tr>`).join('')}
  </tbody></table>`:'<div class="empty">Chưa có học sinh nào nộp bài cho đề này.</div>'}`;
}
function vReview(){
  const {uid,eid}=S.rv,ex=exById(eid),s=S.subs.find(x=>x.id===uid),sub0=s?.exams?.[eid];
  if(!ex||!sub0){S.rv=null;return vResults()}
  const d=S.rvDraft,sub={...sub0,review:d.review};const sc=score(ex,sub);
  app.innerHTML=`
  <div class="row" style="justify-content:space-between"><button class="btn ghost" data-act="back">← Danh sách bài nộp</button><button class="btn ghost" data-act="reset">Cho học sinh làm lại</button></div>
  <div class="sheet">
    <div class="score"><div class="big" id="rvTen">${num(sc.ten)}</div><div><h2>${esc(sub.name||'(không tên)')}${sub.cls?' · '+esc(sub.cls):''}</h2><div class="muted">${esc(ex.title)} · nộp ${fmtT(sub.at)} · ${Math.round((sub.dur||0)/60)} phút</div><div id="rvPts">${num(sc.earned)}/${num(sc.max)} điểm${sc.pending?` · <b class="no">${sc.pending} câu chưa chấm</b>`:''}</div></div></div>
    ${(ex.qs||[]).map((q,i)=>{const p=+q.points||1,r=d.review[q.id]||{};const a=auto(q,sub.ans?.[q.id]);
      return qResult(ex,q,i,sub,true,uid)+`<div class="eq" style="margin-top:-6px;background:var(--soft)">
        <div class="row small"><b>Chấm câu ${esc(qNo(q,i))}:</b> tự động ${a==null?'chưa chấm':num(a*p)+'/'+num(p)}
          <label class="row" style="gap:6px">· điểm thầy cô <input type="number" step="0.05" min="0" max="${p}" style="width:90px" data-rq="${esc(q.id)}" data-p="${p}" value="${r.r!=null?esc(Math.round(r.r*p*100)/100):''}" placeholder="tự động"></label>
          <button class="btn ghost sm" data-act="full" data-q="${esc(q.id)}">Đủ điểm</button><button class="btn ghost sm" data-act="zero" data-q="${esc(q.id)}">0 điểm</button></div>
        <label><div class="lbl">Lời sửa bằng bút đỏ cho câu này</div><input class="pen" style="font-size:19px" data-rn="${esc(q.id)}" value="${esc(r.note||'')}" placeholder="vd. Sai thì: phải dùng quá khứ đơn"></label>
      </div>`}).join('')}
    <label style="margin-top:16px"><div class="lbl">Lời phê chung</div><textarea id="rvC" class="pen" rows="3">${esc(d.comment||'')}</textarea></label>
  </div>
  <div class="foot"><div class="row end"><span class="small muted" id="dirty"></span><button class="btn" data-act="saveRv">Lưu điểm &amp; lời phê</button></div></div>`;
}
function rvRefresh(){const {uid,eid}=S.rv,ex=exById(eid),s=S.subs.find(x=>x.id===uid);if(!ex||!s)return;const sc=score(ex,{...s.exams[eid],review:S.rvDraft.review});$('#rvTen').textContent=num(sc.ten);$('#rvPts').innerHTML=`${num(sc.earned)}/${num(sc.max)} điểm${sc.pending?` · <b class="no">${sc.pending} câu chưa chấm</b>`:''}`;markDirty()}
