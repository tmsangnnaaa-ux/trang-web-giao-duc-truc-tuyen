/* ---------- exam folders: Lớp 6–12 + teacher-made subfolders ---------- */
const GRADES=[6,7,8,9,10,11,12];
const GR=GRADES.map(n=>({id:'g'+n,name:'Lớp '+n,parent:null,root:true}));
const fById=id=>GR.find(f=>f.id===id)||S.folders.find(f=>f.id===id);
const fKids=id=>S.folders.filter(f=>f.parent===id&&fById(f.parent)).sort((a,b)=>a.name.localeCompare(b.name,'vi',{numeric:true}));
function exFolder(e){
  if(e.folder&&fById(e.folder))return e.folder;
  const m=/(?:^|\D)(6|7|8|9|10|11|12)(?:\D|$)/.exec(e.grade||'');return m?'g'+m[1]:'';
}
function fPath(id){const p=[];let f=fById(id),k=0;while(f&&k++<20){p.unshift(f);f=f.parent?fById(f.parent):null}return p}
function fDesc(id){const out=new Set([id]);const go=x=>fKids(x).forEach(k=>{if(!out.has(k.id)){out.add(k.id);go(k.id)}});go(id);return out}
const fCount=id=>{const d=fDesc(id);return S.exams.filter(e=>d.has(exFolder(e))).length};
const fName=id=>fPath(id).map(f=>f.name).join(' › ');
function fOptions(sel){
  const out=[`<option value="" ${sel?'':'selected'}>Chưa xếp thư mục</option>`];
  const add=(f,d)=>{out.push(`<option value="${esc(f.id)}" ${f.id===sel?'selected':''}>${'— '.repeat(d)}${esc(f.name)}</option>`);fKids(f.id).forEach(k=>add(k,d+1))};
  GR.forEach(g=>add(g,0));return out.join('');
}
function gradeOfCls(c){const m=/^\s*(6|7|8|9|10|11|12)\D?/.exec(c||'');return m?'g'+m[1]:''}

/* teacher: exam bank with folder tree */
function fTree(){
  const cur=S.fold||'';const open=new Set(cur?fPath(cur).map(f=>f.id):[]);
  const node=(f,d)=>{const ks=fKids(f.id),on=f.id===cur;
    return `<button class="fnode ${on?'on':''}" style="padding-left:${12+d*16}px" data-act="fOpen" data-id="${esc(f.id)}"><span class="fic">${ks.length?(open.has(f.id)?'▾':'▸'):'·'}</span><span class="fnm">${esc(f.name)}</span><span class="fct">${fCount(f.id)}</span></button>${open.has(f.id)||on?ks.map(k=>node(k,d+1)).join(''):''}`};
  const none=S.exams.filter(e=>!exFolder(e)).length;
  return `<nav class="ftree" aria-label="Thư mục đề">
    <button class="fnode ${cur===''?'on':''}" data-act="fOpen" data-id=""><span class="fic">◇</span><span class="fnm">Tất cả đề</span><span class="fct">${S.exams.length}</span></button>
    ${GR.map(g=>node(g,0)).join('')}
    ${none?`<button class="fnode ${cur==='_none'?'on':''}" data-act="fOpen" data-id="_none"><span class="fic">◦</span><span class="fnm">Chưa xếp thư mục</span><span class="fct">${none}</span></button>`:''}
  </nav>`;
}
function exCard(e){
  const n=S.subs.filter(s=>s.exams?.[e.id]).length,nk=(e.qs||[]).filter(q=>q.nokey).length,fid=exFolder(e);
  return `<div class="card">
    <div class="row"><span class="tag ${e.open?'':'r'}">${e.open?'Đang mở cho học sinh':'Đang ẩn'}</span>${e.subject?`<span class="tag">${esc(e.subject)}</span>`:''}${FORMATS[e.format]?`<span class="tag">${FORMATS[e.format]}</span>`:''}${nk?`<span class="tag r">${nk} câu chưa có đáp án</span>`:''}</div>
    <h3>${esc(e.title||'Đề chưa đặt tên')}</h3>
    <div class="muted small">${(e.qs||[]).length} câu${(e.passages||[]).length?' · '+e.passages.length+' bài đọc':''} · ${+e.minutes?e.minutes+' phút':'không giới hạn'} · ${n} bài nộp</div>
    <label class="mv"><span class="small muted">Thư mục</span><select id="mv-${esc(e.id)}" data-mv="${esc(e.id)}" aria-label="Chuyển đề sang thư mục">${fOptions(fid)}</select></label>
    <div class="row"><button class="btn sm" data-act="edit" data-id="${esc(e.id)}">Sửa đề</button><button class="btn ghost sm" data-act="toggle" data-id="${esc(e.id)}">${e.open?'Ẩn đề':'Mở đề'}</button><button class="btn ghost sm" data-act="dup" data-id="${esc(e.id)}">Nhân bản</button><button class="x" title="Xóa đề" aria-label="Xóa đề" data-act="delEx" data-id="${esc(e.id)}">×</button></div>
  </div>`;
}
function vExList(){
  let cur=S.fold||'';if(cur&&cur!=='_none'&&!fById(cur))cur=S.fold='';
  const f=cur&&cur!=='_none'?fById(cur):null;
  const q=norm(S.fq||'');
  let list=cur===''?S.exams:cur==='_none'?S.exams.filter(e=>!exFolder(e)):S.exams.filter(e=>exFolder(e)===cur);
  if(q)list=(cur===''?S.exams:list).filter(e=>norm(e.title).includes(q)||norm(e.subject).includes(q));
  const kids=f?fKids(f.id):cur===''?GR:[];
  const crumbs=`<div class="crumb"><button class="linkbtn" data-act="fOpen" data-id="">Ngân hàng đề</button>${f?fPath(f.id).map(p=>` <span class="muted">›</span> ${p.id===f.id?`<b>${esc(p.name)}</b>`:`<button class="linkbtn" data-act="fOpen" data-id="${esc(p.id)}">${esc(p.name)}</button>`}`).join(''):cur==='_none'?' <span class="muted">›</span> <b>Chưa xếp thư mục</b>':''}</div>`;
  const form=S.fForm?`<div class="card fform"><label><div class="lbl">${S.fForm.ren?'Đổi tên thư mục':'Tên thư mục mới trong “'+esc(fById(S.fForm.parent)?.name||'')+'”'}</div><input id="fName" value="${esc(S.fForm.name||'')}" placeholder="vd. Kiểm tra giữa kỳ I" maxlength="80"></label><div class="row end"><button class="btn ghost" data-act="fCancel">Hủy</button><button class="btn" data-act="fSave">${S.fForm.ren?'Lưu tên':'Tạo thư mục'}</button></div></div>`:'';
  app.innerHTML=`<div class="sec"><h2>${f?esc(f.name):cur==='_none'?'Chưa xếp thư mục':'Ngân hàng đề'}</h2><input id="fq" class="fq" type="search" placeholder="Tìm đề theo tên…" value="${esc(S.fq||'')}" aria-label="Tìm đề"></div>
  <div class="fbank">
    ${fTree()}
    <div class="fmain">
      <div class="row fhead">${crumbs}<span style="flex:1"></span>${f?`<button class="btn ghost sm" data-act="fNew" data-id="${esc(f.id)}">+ Thư mục con</button>${f.root?'':`<button class="btn ghost sm" data-act="fRen" data-id="${esc(f.id)}">Đổi tên</button><button class="btn ghost sm" data-act="fDel" data-id="${esc(f.id)}">Xóa thư mục</button>`}`:''}</div>
      ${form}
      ${kids.length&&!q?`<div class="fgrid">${kids.map(k=>`<button class="fcard" data-act="fOpen" data-id="${esc(k.id)}"><span class="ficon" aria-hidden="true"></span><b>${esc(k.name)}</b><span class="small muted">${fCount(k.id)} đề${fKids(k.id).length?' · '+fKids(k.id).length+' thư mục':''}</span></button>`).join('')}</div>`:''}
      <div class="lbl" style="margin:18px 0 8px">Tạo đề mới${f?' trong “'+esc(f.name)+'”':''}</div>
      <div class="grid tpls">
        <button class="card tpl" data-act="new"><b>+ Đề trống</b><span class="small muted">Tự soạn, dán đề hoặc tải file Word (.docx)</span></button>
        <button class="card tpl" data-act="newTpl" data-k="thpt"><b>+ Khung đề THPT QG 2026 – Tiếng Anh</b><span class="small muted">40 câu trắc nghiệm · 50 phút · 6 phần theo cấu trúc đề của Bộ GD&ĐT</span></button>
        <button class="card tpl" data-act="newTpl" data-k="dgnl"><b>+ Khung đề ĐGNL ĐHQG-HCM – Tiếng Anh</b><span class="small muted">Câu 31–60 · điền từ, tìm lỗi sai, câu đồng nghĩa, 2 bài đọc</span></button>
      </div>
      ${(cur!==''||q)?`<div class="lbl" style="margin:22px 0 8px">${q?'Kết quả tìm kiếm':'Đề trong thư mục này'} · ${list.length}</div>`:`<div class="lbl" style="margin:22px 0 8px">Tất cả đề · ${list.length}</div>`}
      ${list.length?`<div class="grid">${list.map(exCard).join('')}</div>`:`<div class="empty">${q?'Không tìm thấy đề phù hợp.':f?'Thư mục này chưa có đề. Tạo đề mới ở trên, hoặc chuyển đề có sẵn vào bằng ô “Thư mục” trên mỗi đề.':'Chưa có đề nào. Chọn một khung đề ở trên, hoặc tạo đề trống rồi tải file Word lên.'}</div>`}
    </div>
  </div>`;
  if(matchMedia('(max-width:820px)').matches){const on=$('.ftree .fnode.on'),t=$('.ftree');if(on&&t)t.scrollLeft=on.offsetLeft-t.clientWidth/2+on.offsetWidth/2}
}
const newFolderId=()=>S.fold&&S.fold!=='_none'&&fById(S.fold)?S.fold:'';

Object.assign(ACT,{
  fOpen:b=>{S.fold=b.dataset.id||'';S.fForm=null;S.fq='';render()},
  fNew:b=>{S.fForm={parent:b.dataset.id,name:''};render();$('#fName')?.focus()},
  fRen:b=>{const f=fById(b.dataset.id);S.fForm={ren:f.id,name:f.name};render();$('#fName')?.select()},
  fCancel:()=>{S.fForm=null;render()},
  fSave:async()=>{
    const F=S.fForm;if(!F)return;const name=($('#fName')?.value||'').trim().replace(/\s+/g,' ');
    if(!name){toast('Hãy đặt tên thư mục.');return}
    const sib=fKids(F.ren?fById(F.ren).parent:F.parent).filter(x=>x.id!==F.ren);
    if(sib.some(x=>norm(x.name)===norm(name))){toast('Đã có thư mục cùng tên ở đây.');return}
    if(!db){toast('Chưa kết nối kho dữ liệu.');return}
    try{
      if(F.ren){await db.doc('folders/'+F.ren).update({name});toast('Đã đổi tên.')}
      else{const id=rid();await db.doc('folders/'+id).set({name,parent:F.parent,at:Date.now()});S.folders.push({id,name,parent:F.parent});toast('Đã tạo thư mục.')}
      S.fForm=null;render();
    }catch(e){toast('Chưa lưu được, thử lại.')}
  },
  fDel:async b=>{
    const f=fById(b.dataset.id);if(!f||f.root)return;
    const exs=S.exams.filter(e=>e.folder===f.id),ks=fKids(f.id),par=fById(f.parent);
    const what=[exs.length?exs.length+' đề':'',ks.length?ks.length+' thư mục con':''].filter(Boolean).join(' và ');
    if(!(await ask(`Xóa thư mục “${f.name}”?${what?` ${what} bên trong sẽ được chuyển lên “${par?.name||'thư mục cha'}”, không bị xóa.`:''}`,'Xóa thư mục')))return;
    try{
      for(const e of exs)await db.doc('exams/'+e.id).update({folder:f.parent});
      for(const k of ks)await db.doc('folders/'+k.id).update({parent:f.parent});
      await db.doc('folders/'+f.id).delete();
      S.fold=f.parent;S.fForm=null;toast('Đã xóa thư mục.');render();
    }catch(e){toast('Chưa xóa được, thử lại.')}
  },
  sGrade:b=>{S.sg=b.dataset.id||'';render()},
});
INP.push((t)=>{
  if(t.dataset.mv){const id=t.dataset.mv,v=t.value;if(!db)return true;
    db.doc('exams/'+id).update({folder:v}).then(()=>toast(v?'Đã chuyển đề vào “'+fName(v)+'”.':'Đã bỏ đề khỏi thư mục.')).catch(()=>toast('Chưa chuyển được.'));return true}
  if(t.id==='fq'){S.fq=t.value;const pos=t.selectionStart;render();const n=$('#fq');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}return true}
  return false;
});
document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.id==='fName'){ev.preventDefault();ACT.fSave()}if(ev.key==='Escape'&&ev.target.id==='fName'){S.fForm=null;render()}});

/* student: grade filter chips above the exam list */
function sGradeBar(list){
  const has=GR.filter(g=>list.some(e=>exFolder(e)===g.id||fDesc(g.id).has(exFolder(e))));
  if(!has.length)return {bar:'',list};
  if(S.sg===undefined){const mine=gradeOfCls(S.me.cls);S.sg=has.some(g=>g.id===mine)?mine:''}
  if(S.sg&&!has.some(g=>g.id===S.sg))S.sg='';
  const d=S.sg?fDesc(S.sg):null;
  const out=d?list.filter(e=>d.has(exFolder(e))):list;
  return {list:out,bar:`<div class="chips" role="group" aria-label="Lọc theo lớp"><button class="chip ${S.sg?'':'on'}" data-act="sGrade" data-id="">Tất cả</button>${has.map(g=>`<button class="chip ${S.sg===g.id?'on':''}" data-act="sGrade" data-id="${g.id}">${g.name}</button>`).join('')}</div>`};
}
