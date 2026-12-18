/* ---------- theory topics (chuyên đề lý thuyết) ---------- */
const lc=s=>String(s||'').trim().toLowerCase();
const thTags=t=>(t.tags||[]).map(lc);
const thVisible=()=>S.theory.filter(t=>t.open||S.teacher);
function thFor(tag){const k=lc(tag);if(!k)return null;return thVisible().find(t=>thTags(t).includes(k)||lc(t.title)===k)||null}
function thLink(tag){const t=thFor(tag);return t?`<button class="linkbtn" data-act="thOpen" data-id="${esc(t.id)}">Ôn lý thuyết: ${esc(t.title)} →</button>`:''}
const plain=s=>String(s||'').replace(/[#>*=`|_-]+/g,' ').replace(/\s+/g,' ').trim();
function thSummary(t){const l=String(t.body||'').split('\n').find(x=>x.trim()&&!/^#|^\|/.test(x.trim()));return plain(l).slice(0,140)}
function weakTags(){if(!S.mine)return [];return stats(S.mine).tagList.filter(t=>t.pct<.8).map(t=>lc(t.k))}

function vTheory(){
  if(S.thEdit)return thEditView();
  if(S.th){const t=S.theory.find(x=>x.id===S.th);if(t)return thRead(t);S.th=null}
  const weak=S.teacher?[]:weakTags(),list=thVisible(),sug=list.filter(t=>thTags(t).some(x=>weak.includes(x))||weak.includes(lc(t.title)));
  app.innerHTML=`
  <div class="sec"><h2>Lý thuyết theo chuyên đề</h2>${S.teacher?'<button class="btn" data-act="thNew">+ Chuyên đề mới</button>':''}</div>
  <input id="thQ" type="search" placeholder="Tìm chuyên đề, cấu trúc, từ khóa… (vd. đảo ngữ, since, bị động)" value="${esc(S.thQ||'')}" style="margin:6px 0 18px">
  ${sug.length?`<div class="card" style="margin-bottom:18px;border-color:var(--red)"><b class="no">Nên ôn lại — theo kết quả bài làm của em</b><div class="row">${sug.map(t=>`<button class="btn ghost sm" data-act="thOpen" data-id="${esc(t.id)}">${esc(t.title)}</button>`).join('')}</div></div>`:''}
  <div id="thList">${thListHTML()}</div>`;
}
function thListHTML(){
  const q=lc(S.thQ),list=thVisible().filter(t=>!q||lc(t.title+' '+(t.tags||[]).join(' ')+' '+t.cat+' '+t.body).includes(q));
  if(!list.length)return `<div class="empty">${S.theory.length?'Không tìm thấy chuyên đề phù hợp.':S.teacher?'Chưa có chuyên đề nào. Bấm <b>Chuyên đề mới</b> để soạn, nhập từ file Word, hoặc nhờ AI soạn.':'Thầy cô chưa đăng chuyên đề lý thuyết nào.'}</div>`;
  const cats=[...new Set(list.map(t=>t.cat||'Chung'))];
  return cats.map(c=>`<h3 style="margin:18px 0 10px">${esc(c)}</h3><div class="grid">${list.filter(t=>(t.cat||'Chung')===c).map(t=>{const rd=S.mine?.read?.[t.id];return `<button class="card tpl" data-act="thOpen" data-id="${esc(t.id)}">
    <span class="row">${!t.open?'<span class="tag r">Đang ẩn</span>':''}${rd?'<span class="tag">Đã ôn</span>':''}${(t.tags||[]).slice(0,3).map(x=>`<span class="tag" style="background:var(--soft);color:var(--mut)">${esc(x)}</span>`).join('')}</span>
    <b style="font:600 20px Lora,serif">${esc(t.title)}</b><span class="small muted">${esc(thSummary(t))}</span></button>`}).join('')}</div>`).join('');
}
function thRead(t){
  const toc=[],html=md(t.body,toc),sib=thVisible().filter(x=>(x.cat||'Chung')===(t.cat||'Chung')),i=sib.findIndex(x=>x.id===t.id);
  const st=S.mine?stats(S.mine):null,wrongTag=st?.wrong.filter(w=>w.show&&!w.fixed&&thTags(t).includes(lc(w.tag)))||[];
  const rd=S.mine?.read?.[t.id];
  app.innerHTML=`
  <div class="row" style="justify-content:space-between"><button class="btn ghost" data-act="thBack">← Tất cả chuyên đề</button>${S.teacher?`<div class="row"><button class="btn ghost sm" data-act="thEdit" data-id="${esc(t.id)}">Sửa</button></div>`:''}</div>
  <div class="thread">
    ${toc.length>2?`<aside class="toc"><b class="small muted">Mục lục</b>${toc.map(h=>`<a href="#${h.id}" data-toc="${h.id}" style="padding-left:${(h.lv-1)*12}px">${esc(plain(h.t))}</a>`).join('')}</aside>`:''}
    <article class="sheet doc">
      <div class="small muted">${esc(t.cat||'Chung')}${(t.tags||[]).length?' · '+t.tags.map(esc).join(' · '):''}</div>
      <h2 style="margin:6px 0 14px">${esc(t.title)}</h2>
      ${html||'<p class="muted">Chuyên đề chưa có nội dung.</p>'}
      <div class="row" style="margin-top:26px;border-top:1.5px dashed var(--rule);padding-top:16px">
        ${!S.teacher&&S.uid?`<button class="btn ${rd?'ghost':''}" data-act="thDone" data-id="${esc(t.id)}">${rd?'Đã ôn lúc '+fmtT(rd)+' · ôn lại xong':'Đánh dấu đã ôn xong'}</button>`:''}
        ${wrongTag.length?`<button class="btn red" data-act="prac" data-tag="${esc(wrongTag[0].tag)}">Luyện lại ${wrongTag.length} câu em từng làm sai ở chủ đề này</button>`:''}
      </div>
      <div class="row" style="justify-content:space-between;margin-top:14px">${i>0?`<button class="linkbtn" data-act="thOpen" data-id="${esc(sib[i-1].id)}">← ${esc(sib[i-1].title)}</button>`:'<span></span>'}${i<sib.length-1?`<button class="linkbtn" data-act="thOpen" data-id="${esc(sib[i+1].id)}">${esc(sib[i+1].title)} →</button>`:''}</div>
    </article>
  </div>`;
}
const TH_HELP=`# Tiêu đề lớn   ## Mục   ### Mục nhỏ
- gạch đầu dòng      1. đánh số
**in đậm**   *in nghiêng*   __gạch chân__   ==tô sáng==
> Lưu ý / mẹo (khung nổi bật)
| Cột 1 | Cột 2 |
|---|---|
| ô | ô |`;
function thEditView(){
  const t=S.thEdit,cats=[...new Set(S.theory.map(x=>x.cat).filter(Boolean))],qtags=[...new Set(S.exams.flatMap(e=>(e.qs||[]).map(q=>q.tag)).filter(Boolean))];
  app.innerHTML=`
  <div class="sec"><h2>${t.id?'Sửa chuyên đề':'Chuyên đề mới'}</h2><div class="row"><label class="btn ghost sm">Nhập từ file Word<input type="file" id="thDocx" accept=".docx" hidden></label>${sample?'<button class="btn ghost sm" data-act="thAI" id="thAIBtn">AI soạn nội dung</button>':''}</div></div>
  <div class="f2">
    <label><div class="lbl">Tên chuyên đề</div><input data-th="title" value="${esc(t.title)}" placeholder="Đảo ngữ (Inversion)"></label>
    <label><div class="lbl">Nhóm</div><input data-th="cat" value="${esc(t.cat)}" list="thCats" placeholder="Ngữ pháp"><datalist id="thCats">${['Ngữ pháp','Từ vựng','Kỹ năng đọc hiểu','Ngữ âm','Chiến lược làm bài',...cats].filter((x,i,a)=>a.indexOf(x)===i).map(c=>`<option value="${esc(c)}">`).join('')}</datalist></label>
    <label><div class="lbl">Thứ tự trong nhóm</div><input type="number" data-th="order" value="${esc(t.order??'')}" placeholder="1"></label>
  </div>
  <label style="margin-top:12px"><div class="lbl">Liên kết với chủ đề câu hỏi (ngăn cách bằng dấu phẩy) — học sinh sai câu thuộc chủ đề này sẽ được gợi ý xem lại chuyên đề</div><input data-th="tags" value="${esc((t.tags||[]).join(', '))}" list="qTags" placeholder="Đảo ngữ, Câu đồng nghĩa"><datalist id="qTags">${qtags.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>
  <label class="chk"><input type="checkbox" data-th="open" ${t.open?'checked':''}>Hiện cho học sinh</label>
  <div class="thedit">
    <label><div class="lbl">Nội dung</div><textarea id="thBody" data-th="body" rows="22" spellcheck="false" placeholder="Viết hoặc dán nội dung…">${esc(t.body)}</textarea>
      <details><summary class="small muted">Cách định dạng</summary><div class="fmt">${esc(TH_HELP)}</div></details><p id="thMsg" class="small" style="color:var(--blue)"></p></label>
    <div><div class="lbl">Xem trước</div><div class="sheet doc" id="thPrev" style="margin-top:0">${md(t.body)}</div></div>
  </div>
  <div class="foot"><div class="row end">${t.id?'<button class="btn ghost red-t" data-act="thDel">Xóa chuyên đề</button><span style="flex:1"></span>':''}<span class="small muted" id="dirty">${S.dirty?'Có thay đổi chưa lưu':''}</span><button class="btn ghost" data-act="thCancel">Đóng</button><button class="btn" data-act="thSave">Lưu chuyên đề</button></div></div>`;
}
let thPrevT;
INP.push((t)=>{
  if(t.id==='thQ'){S.thQ=t.value;$('#thList').innerHTML=thListHTML();return true}
  if(S.thEdit&&t.dataset.th){const f=t.dataset.th;S.thEdit[f]=t.type==='checkbox'?t.checked:f==='tags'?t.value.split(',').map(x=>x.trim()).filter(Boolean):t.value;markDirty();
    if(f==='body'){clearTimeout(thPrevT);thPrevT=setTimeout(()=>{const p=$('#thPrev');if(p)p.innerHTML=md(S.thEdit.body)},250)}return true}
  return false;
});
document.addEventListener('change',async e=>{
  if(e.target.id!=='thDocx'||!S.thEdit)return;const f=e.target.files[0];e.target.value='';if(!f)return;
  const m=$('#thMsg');m.textContent='Đang đọc file Word…';
  try{const body=await docxMarkdown(f);S.thEdit.body=(S.thEdit.body?S.thEdit.body+'\n\n':'')+body;if(!S.thEdit.title){const h=body.match(/^#+\s+(.+)$/m);S.thEdit.title=h?plain(h[1]):f.name.replace(/\.docx$/i,'')}S.dirty=true;thEditView();$('#thMsg').textContent='Đã nhập nội dung từ file Word. Kiểm tra lại phần xem trước.'}
  catch(err){m.textContent='Không đọc được file. Hãy dùng file .docx.'}
});
async function thAI(){
  const t=S.thEdit;if(!t.title.trim()){toast('Nhập tên chuyên đề trước.');return}
  const b=$('#thAIBtn');b.disabled=true;b.textContent='AI đang soạn…';
  const prompt=`Bạn là chuyên gia ngôn ngữ và giáo viên giỏi, soạn tài liệu lý thuyết cho học sinh THPT Việt Nam ôn thi tốt nghiệp và đánh giá năng lực.
Chuyên đề: ${t.title}${t.cat?' (nhóm: '+t.cat+')':''}${(t.tags||[]).length?'\nLiên quan các dạng câu hỏi: '+t.tags.join(', '):''}${t.body.trim()?'\nGhi chú/nội dung sẵn có của giáo viên (giữ ý, bổ sung cho đầy đủ):\n'+t.body.slice(0,3000):''}

Viết bằng tiếng Việt (ví dụ tiếng Anh nếu là môn Tiếng Anh), chính xác, súc tích, dễ ôn lại. Dùng định dạng sau: "## " cho mục, "### " mục nhỏ, "- " gạch đầu dòng, **đậm** cho cấu trúc, ==tô sáng== cho điểm hay sai, "> " cho mẹo/lưu ý, bảng "| a | b |" với dòng "|---|---|" sau tiêu đề. Không dùng định dạng nào khác.
Gồm các mục: ## Tóm tắt nhanh · ## Cấu trúc / công thức · ## Cách dùng · ## Dấu hiệu nhận biết · ## Lưu ý & ngoại lệ · ## Bẫy thường gặp trong đề thi · ## Ví dụ (có dịch nghĩa) · ## Bài tập nhanh (5 câu, đáp án và giải thích ngắn ở cuối).
Chỉ trả về JSON: {"body":"nội dung"}`;
  try{const r=await sample.json(prompt,{modelTier:'complex'});if(!r?.body)throw 0;t.body=String(r.body);S.dirty=true;thEditView();$('#thMsg').textContent='AI đã soạn nội dung — thầy cô đọc lại và chỉnh trước khi hiện cho học sinh.'}
  catch(e){toast(e?.code==='rate_limited'?'AI đang bận, thử lại sau.':'AI chưa soạn được, thử lại.');b.disabled=false;b.textContent='AI soạn nội dung'}
}
Object.assign(ACT,{
  thOpen:b=>{S.view='theory';S.th=b.dataset.id;S.thEdit=null;render();scrollTo(0,0)},
  thBack:()=>{S.th=null;render()},
  thNew:()=>{S.thEdit={id:null,title:'',cat:'',tags:[],order:'',open:false,body:''};S.dirty=false;render()},
  thEdit:b=>{S.thEdit=JSON.parse(JSON.stringify(S.theory.find(x=>x.id===b.dataset.id)));S.dirty=false;render();scrollTo(0,0)},
  thCancel:async()=>{if(S.dirty&&!(await ask('Đóng mà không lưu thay đổi?','Đóng')))return;S.thEdit=null;S.dirty=false;render()},
  thAI:()=>thAI(),
  thSave:async()=>{const t=S.thEdit;if(!t.title.trim()){toast('Hãy đặt tên chuyên đề.');return}if(!db){toast('Chưa kết nối kho dữ liệu.');return}
    const id=t.id||rid(),body={title:t.title.trim(),cat:String(t.cat||'').trim(),tags:t.tags||[],order:+t.order||0,open:!!t.open,body:String(t.body||''),at:Date.now()};
    try{await db.doc('theory/'+id).set(body);S.thEdit=null;S.dirty=false;S.th=id;toast('Đã lưu chuyên đề.');render()}catch(e){toast('Lưu chưa được, thử lại.')}},
  thDel:async()=>{const t=S.thEdit;if(!(await ask(`Xóa chuyên đề “${t.title}”?`,'Xóa')))return;try{await db.doc('theory/'+t.id).delete();S.thEdit=null;S.th=null;S.dirty=false;render();toast('Đã xóa.')}catch(e){toast('Chưa xóa được.')}},
  thDone:async b=>{try{await myUpdate({read:{[b.dataset.id]:Date.now()}});toast('Đã ghi nhận. Giỏi lắm!')}catch(e){toast('Chưa lưu được — em cần được thầy cô mời vào trang.')}},
});
document.addEventListener('click',e=>{const a=e.target.closest('[data-toc]');if(a){e.preventDefault();document.getElementById(a.dataset.toc)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}});
