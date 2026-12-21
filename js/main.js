/* ---------- events ---------- */
document.addEventListener('click',async ev=>{
  const tab=ev.target.closest('#tabs button');
  if(tab){if(S.view==='editor'&&S.edit&&S.dirty&&!(await ask('Đề có thay đổi chưa lưu. Rời trang soạn đề?','Rời đi')))return;if(S.view==='editor'&&tab.dataset.v!=='editor'){S.edit=null;S.dirty=false}if(S.vedit&&S.dirty&&!(await ask('Bộ từ vựng có thay đổi chưa lưu. Rời đi?','Rời đi')))return;if(S.thEdit&&S.dirty&&!(await ask('Chuyên đề có thay đổi chưa lưu. Rời đi?','Rời đi')))return;
    if(tab.dataset.v===S.view||S.vedit||S.thEdit){S.th=null;S.thEdit=null;S.vs=null;S.vedit=null;S.stu=null;S.dirty=false}if(tab.dataset.v==='vocab'&&S.view!=='vocab'&&((S.vt&&S.vt.done)||(S.fc&&S.fc.i>=S.fc.q.length))){S.vs=null;S.vt=null;S.fc=null}S.view=tab.dataset.v;render();scrollTo(0,0);return}
  const b=ev.target.closest('[data-act]');if(!b)return;
  const act=b.dataset.act,id=b.dataset.id,qi=+b.dataset.qi,E=S.edit;
  if(ACT[act])return ACT[act](b,ev);
  switch(act){
    case 'take':{const ex=exById(id);if(!S.me.name.trim()){if(S.teacher){S.me.name='Giáo viên (làm thử)'}else{toast('Em nhập họ tên trước khi làm bài nhé.');$('#me-name')?.focus();return}}if(!(ex.qs||[]).length){toast('Đề chưa có câu hỏi.');return}if(mySub(id)&&!(await ask('Làm lại sẽ thay thế bài cũ. Tiếp tục?','Làm lại')))return;startTake(id);break}
    case 'see':S.sv={mode:'result',eid:id};render();scrollTo(0,0);break;
    case 'home':S.sv={mode:'list'};render();break;
    case 'leave':saveDraft();S.sv={mode:'list'};render();toast('Đã lưu nháp trên máy này.');break;
    case 'submit':submit(false);break;
    case 'ai':runAI(b.dataset.ex,b.dataset.q,b.dataset.who);break;
    case 'copySub':case 'resend':{const ex=exById(id),sub=mySub(id);if(act==='resend'){S.ans=sub.ans;S.start=Date.now()-(sub.dur||0)*1000;S.sv={mode:'take',eid:id};ls.del('pt-res-'+id);await submitSilent(ex,sub);return}
      const txt=`${sub.name} – ${sub.cls}\n${ex.title}\n`+ex.qs.map((q,i)=>`Câu ${i+1}: ${ansText(q,sub.ans?.[q.id])}`).join('\n');try{await navigator.clipboard.writeText(txt);toast('Đã sao chép — gửi cho thầy cô qua Zalo/Email.')}catch(e){toast('Không sao chép được.')}break}
    case 'new':S.edit={id:null,folder:newFolderId(),title:'',subject:'',grade:'',minutes:15,desc:'',open:false,showKey:true,retry:false,qs:[],passages:[],notes:''};S.impMsg='';S.dirty=false;render();break;
    case 'newTpl':S.edit=fromTpl(b.dataset.k);if(newFolderId())S.edit.folder=newFolderId();S.impMsg='Đã dựng khung đề. Dán bài đọc vào mục “Bài đọc dùng chung”, điền nội dung từng câu — hoặc tải file Word/dán đề để thay khung.';S.dirty=true;render();scrollTo(0,0);break;
    case 'addP':E.passages.push({id:rid(),title:'',text:''});rerenderEdit();break;
    case 'delP':{const p=E.passages[+b.dataset.pi];if(await ask('Xóa bài đọc này? Các câu thuộc bài đọc vẫn được giữ.','Xóa')){E.qs.forEach(q=>{if(q.pid===p.id)q.pid=null});E.passages.splice(+b.dataset.pi,1);rerenderEdit()}break}
    case 'aiSolve':aiSolve();break;
    case 'aiVocab':aiVocab();break;
    case 'vxDel':{const v=S.edit&&S.edit._vocab;if(v){v.words=v.words.filter(w=>w.id!==b.dataset.id);markDirty();rerenderEdit()}break}
    case 'edit':{const e=exById(id);S.view='editor';S.edit=JSON.parse(JSON.stringify(e));S.edit.passages=S.edit.passages||[];S.impMsg='';S.dirty=false;render();scrollTo(0,0);break}
    case 'dup':{S.view='editor';const e=JSON.parse(JSON.stringify(exById(id)));e.id=null;e.title+=' (bản sao)';e.open=false;e.qs.forEach(q=>q.id=rid());S.edit=e;S.dirty=true;render();break}
    case 'toggle':{const e=exById(id);try{await db.doc('exams/'+id).update({open:!e.open});toast(e.open?'Đã ẩn đề.':'Đã mở đề cho học sinh.')}catch(x){toast('Chưa lưu được.')}break}
    case 'delEx':{const e=exById(id);if(await ask(`Xóa hẳn đề “${e.title}”? Bài nộp của học sinh vẫn được giữ nhưng không xem được nữa.`,'Xóa đề')){try{await db.doc('exams/'+id).delete();toast('Đã xóa đề.')}catch(x){toast('Chưa xóa được.')}}break}
    case 'addQ':E.qs.push(blankQ(b.dataset.t));rerenderQs();document.querySelectorAll('#qs .eq')[E.qs.length-1]?.scrollIntoView({block:'center'});break;
    case 'delQ':if(await ask(`Xóa câu ${qi+1}?`,'Xóa')){E.qs.splice(qi,1);rerenderQs()}break;
    case 'up':case 'down':{const j=act==='up'?qi-1:qi+1;[E.qs[qi],E.qs[j]]=[E.qs[j],E.qs[qi]];rerenderQs();break}
    case 'addOpt':E.qs[qi].opts.push('');rerenderQs();break;
    case 'delOpt':{const q=E.qs[qi],k=+b.dataset.oi;q.opts.splice(k,1);if(+q.key>=q.opts.length)q.key=Math.max(0,q.opts.length-1);else if(+q.key>k)q.key--;rerenderQs();break}
    case 'addItem':E.qs[qi].items.push({t:'',a:true});rerenderQs();break;
    case 'delItem':E.qs[qi].items.splice(+b.dataset.ii,1);rerenderQs();break;
    case 'parse':importText($('#imp').value);break;
    case 'aiGen':aiGen();break;
    case 'save':saveExam();break;
    case 'close':if(S.dirty&&!(await ask('Đóng mà không lưu thay đổi?','Đóng')))return;S.edit=null;S.dirty=false;render();break;
    case 'open':{const s=S.subs.find(x=>x.id===b.dataset.u),sub=s.exams[S.resEx];S.rv={uid:s.id,eid:S.resEx};S.rvDraft={review:JSON.parse(JSON.stringify(sub.review||{})),comment:sub.comment||''};render();scrollTo(0,0);break}
    case 'back':if(S.dirty&&!(await ask('Chưa lưu điểm và lời phê. Quay lại?','Quay lại')))return;S.rv=null;S.dirty=false;render();break;
    case 'full':case 'zero':case 'applyAI':{const qid=b.dataset.q,r=act==='full'?1:act==='zero'?0:+b.dataset.v;S.rvDraft.review[qid]={...(S.rvDraft.review[qid]||{}),r};const inp=document.querySelector(`[data-rq="${CSS.escape(qid)}"]`);if(inp)inp.value=Math.round(r*+inp.dataset.p*100)/100;rvRefresh();break}
    case 'saveRv':{const {uid,eid}=S.rv;try{await db.doc('subs/'+uid).update({exams:{[eid]:{review:S.rvDraft.review,comment:S.rvDraft.comment}}});S.dirty=false;$('#dirty').textContent='Đã lưu — học sinh thấy ngay lời phê';toast('Đã lưu điểm và lời phê.')}catch(x){toast('Chưa lưu được, thử lại.')}break}
    case 'reset':{const {uid,eid}=S.rv;if(await ask('Xóa bài nộp này để học sinh làm lại từ đầu?','Cho làm lại')){try{await db.doc('subs/'+uid).update({exams:{[eid]:null}});S.rv=null;S.dirty=false;render();toast('Học sinh có thể làm lại.')}catch(x){toast('Chưa thực hiện được.')}}break}
    case 'prac':startPrac(b.dataset.tag);break;
    case 'pracCheck':pracCheck();break;
    case 'pracNext':S.prac.i++;S.ans={};render();scrollTo(0,0);break;
    case 'pracQuit':case 'toProg':S.prac=null;S.ans={};S.sv={mode:'list'};S.view='progress';render();break;
    case 'plan':makePlan(b.dataset.u);break;
    case 'stu':S.stu=b.dataset.u;render();scrollTo(0,0);break;
    case 'stuBack':S.stu=null;render();break;
    case 'saveTnote':{try{await db.doc('subs/'+b.dataset.u).update({tnote:$('#tnote').value});toast('Đã lưu lời dặn.')}catch(e){toast('Chưa lưu được.')}break}
    case 'copyTable':{const ex=exById(S.resEx),rows=rowsFor(ex);const txt=['STT\tHọ tên\tLớp\tĐiểm\tNộp lúc',...rows.map((r,i)=>`${i+1}\t${r.sub.name||''}\t${r.sub.cls||''}\t${num(r.sc.ten)}\t${fmtT(r.sub.at)}`)].join('\n');try{await navigator.clipboard.writeText(txt);toast('Đã sao chép bảng điểm.')}catch(e){toast('Không sao chép được.')}break}
  }
});
async function submitSilent(ex,sub){S.me.name=sub.name||S.me.name;S.me.cls=sub.cls||S.me.cls;await submit(true)}

document.addEventListener('input',ev=>{
  const t=ev.target;
  for(const h of INP)if(h(t,ev))return;
  if(t.id==='me-name'||t.id==='me-cls'){S.me[t.id==='me-name'?'name':'cls']=t.value;ls.set('pt-me',S.me);return}
  if(t.dataset.qa!=null){const q=exById(S.sv.eid)?.qs.find(x=>x.id===t.dataset.qa);S.ans[t.dataset.qa]=q?.type==='mc'?+t.value:t.value;upd();return}
  if(t.dataset.qt!=null){const k=t.dataset.qt,a=S.ans[k]||(S.ans[k]=[]);const q=exById(S.sv.eid)?.qs.find(x=>x.id===k);while(a.length<(q?.items.length||0))a.push(null);a[+t.dataset.k]=t.value==='1';upd();return}
  if(t.id==='resEx'){S.resEx=t.value;render();return}
  if(t.id==='clsSel'){S.cls=t.value;render();return}
  if(t.id==='goalIn')return;
  if(S.edit&&t.dataset.e){const f=t.dataset.e;if(f==='_vmk'){S.edit._vocab.mk=t.checked;return}S.edit[f]=t.type==='checkbox'?t.checked:t.value;markDirty();return}
  if(S.edit&&t.dataset.pi!=null){S.edit.passages[+t.dataset.pi][t.dataset.pf]=t.value;markDirty();return}
  if(S.edit&&t.dataset.qi!=null&&t.closest('#qs')){
    const q=S.edit.qs[+t.dataset.qi];
    if(t.dataset.oi!=null)q.opts[+t.dataset.oi]=t.value;
    else if(t.dataset.ii!=null){const it=q.items[+t.dataset.ii];if(t.dataset.f==='a'){it.a=t.value==='1';q.nokey=false;q.aiKey=false;q.aiFix=false;q.aiDoubt=''}else it.t=t.value}
    else if(t.dataset.f==='type'){const nq=blankQ(t.value);nq.id=q.id;nq.text=q.text;nq.exp=q.exp;S.edit.qs[+t.dataset.qi]=nq;rerenderQs();return}
    else if(t.dataset.f==='key'&&q.type==='mc'){q.key=+t.value;q.nokey=false;q.aiKey=false;q.aiFix=false;q.aiDoubt=''}
    else if(t.dataset.f==='err'){q.err=t.checked;if(q.err&&!syncErr(q))toast('Viết câu có 4 phần dạng __từ__ (A) … __từ__ (D) để tạo phương án.');rerenderQs();return}
    else if(t.dataset.f==='pid')q.pid=t.value||null;
    else if(t.dataset.f==='text'&&q.err){q.text=t.value;if(syncErr(q))document.querySelectorAll(`[data-qi="${t.dataset.qi}"][data-oi]`).forEach((x,k)=>x.value=q.opts[k]??'')}
    else if(t.dataset.f==='key'){q.key=t.value;if(t.value.trim()){q.nokey=false;q.aiKey=false;q.aiFix=false;q.aiDoubt=''}}
    else if(t.dataset.f==='tag'){q.tag=t.value;q.tagAuto=false}
    else if(t.dataset.f==='points')q.points=+t.value;
    else q[t.dataset.f]=t.value;
    markDirty();return}
  if(S.rv){
    if(t.dataset.rq){const v=t.value.trim();const cur=S.rvDraft.review[t.dataset.rq]||{};cur.r=v===''?null:Math.min(1,Math.max(0,+v.replace(',','.')/ +t.dataset.p));S.rvDraft.review[t.dataset.rq]=cur;rvRefresh()}
    else if(t.dataset.rn){const cur=S.rvDraft.review[t.dataset.rn]||{r:null};cur.note=t.value;S.rvDraft.review[t.dataset.rn]=cur;markDirty()}
    else if(t.id==='rvC'){S.rvDraft.comment=t.value;markDirty()}
  }
});
let dT;function upd(){const ex=exById(S.sv.eid);const p=$('#prog');if(p&&ex)p.textContent=`Đã làm ${answered(ex)}/${ex.qs.length}`;if(!$('#sheetDlg').hidden&&S.bs==='qnav')ACT.qnav();clearTimeout(dT);dT=setTimeout(saveDraft,400)}
document.addEventListener('change',async ev=>{const t=ev.target;if(t.id!=='goalIn'||!db||!S.uid)return;const g=Math.min(10,Math.max(0,+t.value||0));if(g===(+S.mine?.goal||0))return;try{await db.doc('subs/'+S.uid).update({goal:g});toast(g?'Đã lưu mục tiêu '+num(g)+' điểm.':'Đã bỏ mục tiêu.')}catch(e){toast('Chưa lưu được mục tiêu.')}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#dlg').hidden)$('#dlgNo').click()});
addEventListener('claude:export',e=>{if(S.view==='results'&&S.teacher){const ex=exById(S.resEx);if(ex)e.detail.setRows('table.t',rowsFor(ex).map(r=>({'Học sinh':r.sub.name||'','Lớp':r.sub.cls||'','Điểm':num(r.sc.ten),'Nộp lúc':fmtT(r.sub.at),'Chờ chấm':String(r.sc.pending)})))}});

/* ---------- boot ---------- */
function start(d){
  if(d&&d.view){Object.assign(S,{view:d.view,sv:d.sv||S.sv,ans:d.ans||{},start:d.start||0,edit:d.edit||null,dirty:!!d.dirty,resEx:d.resEx||null,rv:d.rv||null,rvDraft:d.rvDraft||null,prac:d.prac||null,stu:d.stu||null,cls:d.cls||'',th:d.th||null,thEdit:d.thEdit||null,vs:d.vs||null,fold:d.fold??null,vedit:d.vedit||null,fc:d.fc||null,vt:d.vt||null})}
  render();
  window.claude?.hot?.snapshot?.(()=>({view:S.view,sv:S.sv,ans:S.ans,start:S.start,edit:S.edit,dirty:S.dirty,resEx:S.resEx,rv:S.rv,rvDraft:S.rvDraft,prac:S.prac,stu:S.stu,cls:S.cls,th:S.th,thEdit:S.thEdit,vs:S.vs,vedit:S.vedit,fc:S.fc,vt:S.vt,fold:S.fold}));
  connect();
}
async function connect(){
  const C=window.claude;
  if(!C?.use){note('Trang đang ở chế độ xem thử: chưa kết nối kho dữ liệu nên đề và bài làm chưa được lưu.');S.loaded=true;render();return}
  const timer=setTimeout(()=>{if(!S.loaded)note('Chưa kết nối được kho dữ liệu — đang thử lại…')},10000);
  C.use('sample').then(s=>{sample=s;softRender()}).catch(()=>{});
  user=await C.use('user').catch(()=>null);
  S.teacher=!!(await user?.isOwner?.().catch(()=>false));
  S.uid=await user?.id?.().catch(()=>null);
  if(S.teacher){document.querySelectorAll('#tabs [hidden]').forEach(b=>b.hidden=false);$('#sub').textContent='Thầy cô: soạn đề, mở đề cho lớp, xem bài nộp và sửa bằng bút đỏ'}
  else if(['editor','results','students'].includes(S.view))S.view='student';
  render();
  if(!S.teacher&&!S.me.name){try{const m=await user?.me?.();if(m?.name&&!S.me.name){S.me.name=m.name;ls.set('pt-me',S.me)}}catch(e){}}
  db=await C.use('db').catch(()=>null);
  if(!db){clearTimeout(timer);note('Hãy đăng nhập Claude để làm bài và lưu kết quả.');S.loaded=true;render();return}
  db.collection('exams').onSnapshot(snap=>{
    S.exams=snap.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.at||0)-(a.at||0));
    if(!snap.metadata.fromCache){S.loaded=true;clearTimeout(timer);note('')}
    softRender();
  },e=>{clearTimeout(timer);S.loaded=true;note('Không đọc được danh sách đề.');render()});
  db.collection('theory').onSnapshot(snap=>{S.theory=snap.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(a.cat||'').localeCompare(b.cat||'','vi')||(+a.order||0)-(+b.order||0)||(a.title||'').localeCompare(b.title||'','vi'));softRender()},()=>{});
  db.collection('folders').onSnapshot(snap=>{S.folders=snap.docs.map(d=>({...d.data(),id:d.id})).filter(f=>f.name);softRender()},()=>{});
  db.collection('vocab').onSnapshot(snap=>{S.vocab=snap.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.at||0)-(a.at||0));softRender()},()=>{});
  if(S.teacher){
    db.collection('subs').onSnapshot(snap=>{S.subs=snap.docs.map(d=>({...d.data(),id:d.id}));softRender()},()=>{});
  }
  if(S.uid){
    db.doc('subs/'+S.uid).onSnapshot(snap=>{S.mine=snap.exists?snap.data():null;softRender()},()=>{});
  }
}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
