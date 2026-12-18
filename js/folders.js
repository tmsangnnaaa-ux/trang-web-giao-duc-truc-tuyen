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

/* exam bank (tab "Ngân hàng đề"): everyone browses folders; teacher also manages */
const visEx=()=>S.exams.filter(e=>e.open||S.teacher);
const fCountV=id=>{const d=fDesc(id);return visEx().filter(e=>d.has(exFolder(e))).length};
function fTree(){
  const cur=S.fold||'';const open=new Set(cur&&cur!=='_none'?fPath(cur).map(f=>f.id):[]);
  const show=f=>S.teacher||fCountV(f.id)>0;
  const node=(f,d)=>{const ks=fKids(f.id).filter(show),on=f.id===cur;
    return `<button class="fnode ${on?'on':''}" style="padding-left:${12+d*16}px" data-act="fOpen" data-id="${esc(f.id)}"><span class="fic">${ks.length?(open.has(f.id)?'▾':'▸'):'·'}</span><span class="fnm">${esc(f.name)}</span><span class="fct">${fCountV(f.id)}</span></button>${open.has(f.id)||on?ks.map(k=>node(k,d+1)).join(''):''}`};
  const none=visEx().filter(e=>!exFolder(e)).length;
  return `<nav class="ftree" aria-label="Thư mục đề">
    <button class="fnode ${cur===''?'on':''}" data-act="fOpen" data-id=""><span class="fic">◇</span><span class="fnm">Tất cả đề</span><span class="fct">${visEx().length}</span></button>
    ${GR.filter(show).map(g=>node(g,0)).join('')}
    ${none?`<button class="fnode ${cur==='_none'?'on':''}" data-act="fOpen" data-id="_none"><span class="fic">◦</span><span class="fnm">Chưa xếp thư mục</span><span class="fct">${none}</span></button>`:''}
  </nav>`;
}
function bankCard(e,showPath){
  const s=mySub(e.id),sc=s&&score(e,s),fid=exFolder(e);
  const n=S.teacher?S.subs.filter(x=>x.exams?.[e.id]).length:0,nk=(e.qs||[]).filter(q=>q.nokey).length;
  const stu=s?`<button class="btn" data-act="see" data-id="${esc(e.id)}">Xem bài đã chấm</button>${e.retry||S.teacher?`<button class="btn ghost" data-act="take" data-id="${esc(e.id)}">Làm lại</button>`:''}`:`<button class="btn" data-act="take" data-id="${esc(e.id)}">${S.teacher?'Làm thử':'Bắt đầu làm bài'}</button>`;
  return `<div class="card">
    <div class="row">${S.teacher?`<span class="tag ${e.open?'':'r'}">${e.open?'Đang mở':'Đang ẩn với học sinh'}</span>`:''}${showPath&&fid?`<span class="tag">${esc(fName(fid))}</span>`:''}${e.subject?`<span class="tag">${esc(e.subject)}</span>`:''}${FORMATS[e.format]?`<span class="tag">${FORMATS[e.format]}</span>`:''}${S.teacher&&nk?`<span class="tag r">${nk} câu chưa có đáp án</span>`:''}</div>
    <h3>${esc(e.title||'Đề chưa đặt tên')}</h3>
    <div class="muted small">${(e.qs||[]).length} câu${(e.passages||[]).length?' · '+e.passages.length+' bài đọc':''} · ${+e.minutes?e.minutes+' phút':'không giới hạn thời gian'}${S.teacher?' · '+n+' bài nộp':''}</div>
    ${s?`<div><span class="pen">${num(sc.ten)}/10</span> <span class="muted small">${sc.pending?'· còn '+sc.pending+' câu chờ chấm':'· đã chấm'}</span></div>`:''}
    ${S.teacher?`<label class="mv"><span class="small muted">Thư mục</span><select id="mv-${esc(e.id)}" data-mv="${esc(e.id)}" aria-label="Chuyển đề sang thư mục">${fOptions(fid)}</select></label>`:''}
    ${S.teacher?'':`<div class="row">${stu}</div>`}
    ${S.teacher?`<div class="row tools"><button class="btn sm" data-act="edit" data-id="${esc(e.id)}">Sửa trong Soạn đề</button><button class="btn ghost sm" data-act="take" data-id="${esc(e.id)}">Làm thử</button><button class="btn ghost sm" data-act="toggle" data-id="${esc(e.id)}">${e.open?'Ẩn đề':'Mở đề'}</button><button class="btn ghost sm" data-act="dup" data-id="${esc(e.id)}">Nhân bản</button><button class="x" title="Xóa đề" aria-label="Xóa đề" data-act="delEx" data-id="${esc(e.id)}">×</button></div>`:''}
  </div>`;
}
function vList(){
  if(S.fold==null&&S.loaded&&S.exams.length){const g=gradeOfCls(S.me.cls);S.fold=!S.teacher&&g&&fCountV(g)?g:''}
  let cur=S.fold||'';if(cur&&cur!=='_none'&&!fById(cur))cur=S.fold='';
  const f=cur&&cur!=='_none'?fById(cur):null,q=norm(S.fq||''),all=visEx();
  let list=cur===''?all:cur==='_none'?all.filter(e=>!exFolder(e)):all.filter(e=>exFolder(e)===cur);
  if(q)list=all.filter(e=>norm(e.title).includes(q)||norm(e.subject).includes(q)||norm(fName(exFolder(e))).includes(q));
  if(cur===''&&!q&&!S.teacher)list=list.slice().sort((a,b)=>(!!mySub(a.id))-(!!mySub(b.id)));
  const kids=(f?fKids(f.id):cur===''?GR:[]).filter(k=>S.teacher||fCountV(k.id)>0);
  const crumbs=`<div class="crumb"><button class="linkbtn" data-act="fOpen" data-id="">Ngân hàng đề</button>${f?fPath(f.id).map(p=>` <span class="muted">›</span> ${p.id===f.id?`<b>${esc(p.name)}</b>`:`<button class="linkbtn" data-act="fOpen" data-id="${esc(p.id)}">${esc(p.name)}</button>`}`).join(''):cur==='_none'?' <span class="muted">›</span> <b>Chưa xếp thư mục</b>':''}</div>`;
  const form=S.teacher&&S.fForm?`<div class="card fform"><label><div class="lbl">${S.fForm.ren?'Đổi tên thư mục':'Tên thư mục mới trong “'+esc(fById(S.fForm.parent)?.name||'')+'”'}</div><input id="fName" value="${esc(S.fForm.name||'')}" placeholder="vd. Kiểm tra giữa kỳ I" maxlength="80"></label><div class="row end"><button class="btn ghost" data-act="fCancel">Hủy</button><button class="btn" data-act="fSave">${S.fForm.ren?'Lưu tên':'Tạo thư mục'}</button></div></div>`:'';
  const tools=S.teacher&&f?`<button class="btn ghost sm" data-act="fNew" data-id="${esc(f.id)}">+ Thư mục con</button>${f.root?'':`<button class="btn ghost sm" data-act="fRen" data-id="${esc(f.id)}">Đổi tên</button><button class="btn ghost sm" data-act="fDel" data-id="${esc(f.id)}">Xóa thư mục</button>`}<button class="btn sm" data-act="composeIn" data-id="${esc(f.id)}">+ Soạn đề vào đây</button>`:S.teacher?`<button class="btn sm" data-act="composeIn" data-id="">+ Soạn đề mới</button>`:'';
  app.innerHTML=`
  ${S.teacher?'':`<div class="me">
    <label><div class="lbl">Họ và tên học sinh</div><input id="me-name" value="${esc(S.me.name)}" placeholder="Nguyễn Văn An" autocomplete="name"></label>
    <label><div class="lbl">Lớp</div><input id="me-cls" value="${esc(S.me.cls)}" placeholder="10A1"></label>
  </div>`}
  <div class="sec"><h2>${f?esc(f.name):cur==='_none'?'Chưa xếp thư mục':'Ngân hàng đề'}</h2><input id="fq" class="fq" type="search" placeholder="Tìm đề theo tên…" value="${esc(S.fq||'')}" aria-label="Tìm đề"></div>
  <div class="fbank">
    ${fTree()}
    <div class="fmain">
      <div class="row fhead">${crumbs}<span style="flex:1"></span>${tools}</div>
      ${form}
      ${kids.length&&!q?`<div class="fgrid">${kids.map(k=>`<button class="fcard" data-act="fOpen" data-id="${esc(k.id)}"><span class="ficon" aria-hidden="true"></span><b>${esc(k.name)}</b><span class="small muted">${fCountV(k.id)} đề${fKids(k.id).length?' · '+fKids(k.id).length+' thư mục':''}</span></button>`).join('')}</div>`:''}
      <div class="lbl" style="margin:22px 0 8px">${q?'Kết quả tìm kiếm':cur===''?'Tất cả đề':'Đề trong thư mục này'} · ${list.length}</div>
      ${list.length?`<div class="grid">${list.map(e=>bankCard(e,cur===''||!!q)).join('')}</div>`:`<div class="empty">${!S.loaded?'Đang tải danh sách đề…':q?'Không tìm thấy đề phù hợp.':S.teacher?(f?'Thư mục này chưa có đề. Bấm <b>+ Soạn đề vào đây</b>, hoặc chuyển đề có sẵn vào bằng ô “Thư mục” trên mỗi đề.':'Chưa có đề nào. Mở thẻ <b>Soạn đề</b> để thêm đề đầu tiên.'):(f?'Thư mục này chưa có đề đang mở.':'Thầy cô chưa mở đề nào. Hãy quay lại sau nhé.')}</div>`}
    </div>
  </div>`;
  if(matchMedia('(max-width:820px)').matches){const on=$('.ftree .fnode.on'),t=$('.ftree');if(on&&t)t.scrollLeft=on.offsetLeft-t.clientWidth/2+on.offsetWidth/2}
}

/* compose tab (teacher): templates + recent drafts; saves into a bank folder */
function vExList(){
  if(S.nf===undefined)S.nf=S.fold&&S.fold!=='_none'&&fById(S.fold)?S.fold:'';
  if(S.nf&&!fById(S.nf))S.nf='';
  const recent=S.exams.slice().sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,8);
  app.innerHTML=`<div class="sec"><h2>Soạn đề</h2><button class="linkbtn" data-act="toBank" data-id="">Mở Ngân hàng đề →</button></div>
  <div class="card cdest"><label><div class="lbl">Đề mới sẽ được lưu vào thư mục</div><select id="nf">${fOptions(S.nf)}</select></label>
    <span class="small muted">Lưu xong, đề hiện ngay trong <b>Ngân hàng đề</b> ở thư mục này. Học sinh chỉ thấy đề khi thầy cô bật “Mở cho học sinh làm”.</span></div>
  <div class="lbl" style="margin:18px 0 8px">Chọn cách bắt đầu</div>
  <div class="grid tpls">
    <button class="card tpl" data-act="new"><b>+ Đề trống</b><span class="small muted">Tự soạn, dán đề hoặc tải file Word (.docx)</span></button>
    <button class="card tpl" data-act="newTpl" data-k="thpt"><b>+ Khung đề THPT QG 2026 – Tiếng Anh</b><span class="small muted">40 câu trắc nghiệm · 50 phút · 6 phần theo cấu trúc đề của Bộ GD&ĐT</span></button>
    <button class="card tpl" data-act="newTpl" data-k="hk12"><b>+ Đề cuối học kì – Lớp 12 (format 2026)</b><span class="small muted">40 câu · 50 phút · phần đầu đề có mã đề · nhập file Word nhiều mã đề, AI chuẩn hoá, giữ nguyên in đậm</span></button>
    <button class="card tpl" data-act="newTpl" data-k="dgnl"><b>+ Khung đề ĐGNL ĐHQG-HCM – Tiếng Anh</b><span class="small muted">Câu 31–60 · điền từ, tìm lỗi sai, câu đồng nghĩa, 2 bài đọc</span></button>
  </div>
  <div class="sec"><h2 style="font-size:24px">Đề soạn gần đây</h2><span class="muted small">${S.exams.length} đề trong ngân hàng</span></div>
  ${recent.length?`<div class="scroll"><table class="t stack"><thead><tr><th>Đề</th><th>Thư mục</th><th>Trạng thái</th><th></th></tr></thead><tbody>${recent.map(e=>{const fid=exFolder(e),nk=(e.qs||[]).filter(q=>q.nokey).length;return `<tr><td><b>${esc(e.title||'Đề chưa đặt tên')}</b><div class="small muted">${(e.qs||[]).length} câu${nk?' · '+nk+' câu chưa có đáp án':''}</div></td><td>${fid?`<button class="linkbtn" data-act="toBank" data-id="${esc(fid)}">${esc(fName(fid))}</button>`:'<span class="muted">Chưa xếp</span>'}</td><td><span class="tag ${e.open?'':'r'}">${e.open?'Đang mở':'Đang ẩn'}</span></td><td><div class="row end"><button class="btn sm" data-act="edit" data-id="${esc(e.id)}">Sửa</button><button class="btn ghost sm" data-act="dup" data-id="${esc(e.id)}">Nhân bản</button></div></td></tr>`}).join('')}</tbody></table></div>`:`<div class="empty">Chưa có đề nào. Chọn một cách bắt đầu ở trên.</div>`}`;
}
const newFolderId=()=>S.nf&&fById(S.nf)?S.nf:'';

Object.assign(ACT,{
  fOpen:b=>{S.fold=b.dataset.id||'';S.fForm=null;S.fq='';render();scrollTo(0,0)},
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
  toBank:b=>{S.fold=b.dataset.id||'';S.fq='';S.view='student';S.sv={mode:'list',eid:null};render();scrollTo(0,0)},
  composeIn:b=>{S.nf=b.dataset.id||'';S.edit=null;S.view='editor';render();scrollTo(0,0)},
});
INP.push((t)=>{
  if(t.dataset.mv){const id=t.dataset.mv,v=t.value;if(!db)return true;
    db.doc('exams/'+id).update({folder:v}).then(()=>toast(v?'Đã chuyển đề vào “'+fName(v)+'”.':'Đã bỏ đề khỏi thư mục.')).catch(()=>toast('Chưa chuyển được.'));return true}
  if(t.id==='nf'){S.nf=t.value;return true}
  if(t.id==='fq'){S.fq=t.value;const pos=t.selectionStart;render();const n=$('#fq');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}return true}
  return false;
});
document.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.id==='fName'){ev.preventDefault();ACT.fSave()}if(ev.key==='Escape'&&ev.target.id==='fName'){S.fForm=null;render()}});

