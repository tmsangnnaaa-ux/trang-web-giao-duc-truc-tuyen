/* ---------- files to download: graded paper (Word), vocabulary tables (Excel / Word), score sheet (Excel) ----------
   Word and Excel files are written here directly (Office Open XML zipped with JSZip), so bold, italic and
   underline from the exam stay in the file and every table prints cleanly on A4. */
const JSZIP_SRC='https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
const xesc=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fileName=s=>String(s||'').normalize('NFC').replace(/[^\p{L}\p{N} ._-]+/gu,' ').replace(/\s+/g,' ').trim().slice(0,120)||'tai-lieu';
let _dl;
async function saveFile(name,blob){
  if(_dl===undefined){try{_dl=await window.claude?.use?.('downloads')??null}catch(e){_dl=null}}
  if(_dl){try{await _dl.save({filename:name,data:blob});toast('Đã tải về: '+name);return true}
    catch(e){if(e?.code==='declined')return false;if(e?.code==='rate_limited'){toast('Đang có một hộp thoại tải về, thử lại sau giây lát.');return false}
      if(e?.code==='host_unavailable'){toast('Ứng dụng này chưa lưu được file — hãy mở trang trên trình duyệt hoặc máy tính.');return false}}}
  try{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast('Đang tải: '+name);return true}
  catch(e){toast('Trình duyệt chặn tải file. Hãy đăng nhập Claude rồi thử lại.');return false}
}
async function zipIt(files,mime){
  if(!window.JSZip)await loadScript(JSZIP_SRC);
  const z=new JSZip();for(const [p,c] of Object.entries(files))z.file(p,c);
  return z.generateAsync({type:'blob',mimeType:mime,compression:'DEFLATE'});
}

/* ---- Word (.docx) ---- */
// markdown-lite (**b**, *i*, __u__, ==mark==) → runs
function wRuns(text,o={}){
  const box=document.createElement('div');box.innerHTML=inl(String(text??''));let out='';
  const walk=(n,f)=>{for(const c of n.childNodes){
    if(c.nodeType===3){const parts=c.nodeValue.split('\n');parts.forEach((t,k)=>{if(k)out+='<w:r><w:br/></w:r>';if(t)out+=wRun(t,f,o)})}
    else if(c.nodeType===1){const t=c.tagName;walk(c,{b:f.b||t==='B'||t==='STRONG',i:f.i||t==='I'||t==='EM',u:f.u||t==='U',m:f.m||t==='MARK'})}}};
  walk(box,{b:!!o.b,i:!!o.i,u:false,m:false});return out;
}
function wRun(t,f,o={}){return `<w:r><w:rPr>${f.b?'<w:b/>':''}${f.i?'<w:i/>':''}${f.u?'<w:u w:val="single"/>':''}${f.m?'<w:highlight w:val="yellow"/>':''}${o.color?`<w:color w:val="${o.color}"/>`:''}${o.sz?`<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>`:''}</w:rPr><w:t xml:space="preserve">${xesc(t)}</w:t></w:r>`}
function wP(content,o={}){return `<w:p><w:pPr>${o.keep?'<w:keepNext/>':''}${o.ind?`<w:ind w:left="${o.ind}"/>`:''}<w:spacing w:before="${o.before||0}" w:after="${o.after??80}"/>${o.shade?`<w:shd w:val="clear" w:color="auto" w:fill="${o.shade}"/>`:''}${o.align?`<w:jc w:val="${o.align}"/>`:''}</w:pPr>${content}</w:p>`}
const wT=(text,o={})=>wP(wRuns(text,o),o);
function wTable(head,rows,widths){
  const tw=widths.reduce((a,b)=>a+b,0);
  const cell=(c,w,hd)=>`<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${hd?'<w:shd w:val="clear" w:color="auto" w:fill="DCEFE9"/>':''}</w:tcPr>${String(c??'').split('\n').map(l=>wP(wRuns(l,{b:hd}),{after:0})).join('')||wP('',{after:0})}</w:tc>`;
  const row=(r,hd)=>`<w:tr>${hd?'<w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>':'<w:trPr><w:cantSplit/></w:trPr>'}${r.map((c,k)=>cell(c,widths[k],hd)).join('')}</w:tr>`;
  const b='w:val="single" w:sz="4" w:space="0" w:color="8FA9A0"';
  return `<w:tbl><w:tblPr><w:tblW w:w="${tw}" w:type="dxa"/><w:tblBorders><w:top ${b}/><w:left ${b}/><w:bottom ${b}/><w:right ${b}/><w:insideH ${b}/><w:insideV ${b}/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${head?row(head,true):''}${rows.map(r=>row(r,false)).join('')}</w:tbl>${wP('',{after:60})}`;
}
async function docxBlob(body,land){
  const W=land?16838:11906,H=land?11906:16838;
  const NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  return zipIt({
    '[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
    '_rels/.rels':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/_rels/document.xml.rels':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    'word/styles.xml':`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`,
    'word/document.xml':`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}<w:sectPr><w:pgSz w:w="${W}" w:h="${H}"${land?' w:orient="landscape"':''}/><w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1100" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>`
  },'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
}

/* ---- Excel (.xlsx) ---- */
const colL=n=>{let s='';n++;while(n){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
const xPlain=s=>{const d=document.createElement('div');d.innerHTML=inl(String(s??''));return d.textContent};
async function xlsxBlob(sheetName,head,rows,widths,title){
  let r=0;const out=[];
  const cell=(v,c,st)=>typeof v==='number'?`<c r="${colL(c)}${r}" s="${st}"><v>${v}</v></c>`:`<c r="${colL(c)}${r}" t="inlineStr" s="${st}"><is><t xml:space="preserve">${xesc(v)}</t></is></c>`;
  if(title){r++;out.push(`<row r="${r}" ht="24" customHeight="1">${cell(title,0,3)}</row>`);r++;out.push(`<row r="${r}"/>`)}
  r++;const hr=r;out.push(`<row r="${r}">${head.map((h,c)=>cell(h,c,1)).join('')}</row>`);
  rows.forEach(row=>{r++;out.push(`<row r="${r}">${row.map((v,c)=>cell(v,c,2)).join('')}</row>`)});
  const last=colL(head.length-1);
  const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${hr}" topLeftCell="A${hr+1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w,c)=>`<col min="${c+1}" max="${c+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${out.join('')}</sheetData><autoFilter ref="A${hr}:${last}${r}"/><pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
  const nm=xesc(String(sheetName).replace(/[\\/?*\[\]:]/g,' ').slice(0,31)||'Sheet1');
  return zipIt({
    '[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    '_rels/.rels':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/_rels/workbook.xml.rels':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    'xl/workbook.xml':`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${nm}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${nm.replace(/'/g,"''")}'!$A$${hr}:$${last}$${r}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">'${nm.replace(/'/g,"''")}'!$${hr}:$${hr}</definedName></definedNames></workbook>`,
    'xl/styles.xml':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="12"/><name val="Times New Roman"/></font><font><b/><sz val="12"/><name val="Times New Roman"/></font><font><b/><sz val="15"/><name val="Times New Roman"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCEFE9"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF8FA9A0"/></left><right style="thin"><color rgb="FF8FA9A0"/></right><top style="thin"><color rgb="FF8FA9A0"/></top><bottom style="thin"><color rgb="FF8FA9A0"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
    'xl/worksheets/sheet1.xml':sheet
  },'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

/* ---- the graded paper ---- */
async function exportResult(eid){
  const ex=exById(eid),sub=mySub(eid);if(!ex||!sub){toast('Chưa có bài làm để tải.');return}
  toast('Đang tạo file Word…');
  const show=ex.showKey!==false,sc=score(ex,sub),ps={};(ex.passages||[]).forEach(p=>ps[p.id]=p);
  const RED='C0392B',BLUE='1F6F5C',GREY='666666';let b='',open=null;
  (ex.head||'').split('\n').filter(l=>l.trim()).forEach(l=>b+=wT(l,{align:'center',after:0}));
  b+=wT('**'+String(ex.title||'Bài làm').replace(/\*/g,'')+'**',{align:'center',sz:32,before:160,after:160});
  const right=Object.values(sc.per).filter(r=>r===1).length;
  b+=wTable(null,[[`**Họ và tên:** ${sub.name||''}`,`**Lớp:** ${sub.cls||''}`],[`**Nộp lúc:** ${fmtT(sub.at)}`,`**Thời gian làm:** ${Math.round((sub.dur||0)/60)} phút`],[`**Điểm:** ${num(sc.ten)}/10 (${num(sc.earned)}/${num(sc.max)} điểm)`,`**Số câu đúng:** ${right}/${(ex.qs||[]).length}${sc.pending?` · ${sc.pending} câu chờ chấm`:''}`]],[4900,4900]);
  if(sub.comment)b+=wP(wRuns('Lời phê: '+sub.comment,{i:true,color:RED}),{after:120});
  if(!show)b+=wT('*Thầy cô chưa công bố đáp án cho đề này — file chỉ gồm bài làm của em.*',{color:GREY});
  (ex.qs||[]).forEach((q,i)=>{
    if(q.sec)b+=wT('**'+q.sec.replace(/\*+/g,'')+'**',{i:true,before:200,keep:true,shade:'EEF6F3'});
    const pid=q.pid&&ps[q.pid]?q.pid:null;
    if(pid&&pid!==open){const p=ps[pid];if(p.title)b+=wT(p.title,{b:true,align:'center',before:120,keep:true});String(p.text||'').split(/\n+/).filter(l=>l.trim()).forEach(l=>b+=wT(l.replace(/^\[(left|center|right|justify)\]|\[\/(left|center|right|justify)\]$/g,''),{align:'both'}))}
    open=pid;
    const a=sub.ans?.[q.id],r=sc.per[q.id],p=+q.points||1,rv=sub.review?.[q.id];
    b+=wP(wRun(`Câu ${qNo(q,i)}. `,{b:true},{color:BLUE})+wRuns(q.text||''),{before:160,keep:true,after:40});
    if(q.type==='mc')(q.opts||[]).forEach((o,k)=>{const pick=a!=null&&a!==''&&+a===k,ok=+q.key===k;
      b+=wP(wRun(`${L[k]}. `,{b:true})+wRuns(o)+(pick?wRun('   ← em chọn',{i:true},{color:show?(ok?BLUE:RED):GREY}):'')+(show&&ok?wRun('   ✓ đáp án đúng',{b:true},{color:BLUE}):''),{ind:360,after:20})});
    else if(q.type==='tf')b+=wTable(['Ý','Mệnh đề','Em chọn',...(show?['Đáp án']:[])],(q.items||[]).map((it,k)=>[LS[k]+')',it.t,a?.[k]==null?'—':a[k]?'Đúng':'Sai',...(show?[it.a?'Đúng':'Sai']:[])]),show?[600,6200,1500,1500]:[600,7700,1500]);
    else{b+=wP(wRun('Bài làm: ',{b:true})+wRuns(ansText(q,a)),{ind:360});if(show)b+=wP(wRun(q.type==='essay'?'Đáp án mẫu / tiêu chí: ':'Đáp án: ',{b:true},{color:BLUE})+wRuns(keyText(q)),{ind:360})}
    const verdict=r==null?'Chờ thầy cô chấm':r>=1?'Đúng ✓':r<=0?'Sai ✗':'Đúng một phần';
    b+=wP(wRun('Kết quả: ',{b:true})+wRun(`${verdict} — ${r==null?'?':num(r*p)}/${num(p)} điểm`,{b:true},{color:r==null?GREY:r>=1?BLUE:RED}),{ind:360,after:40});
    if(show&&q.exp)b+=wP(wRun('Giải thích: ',{b:true,i:true})+wRuns(q.exp,{i:true}),{ind:360,shade:'F4FAF7'});
    if(rv?.note)b+=wP(wRun('Thầy cô sửa: '+rv.note,{i:true},{color:RED}),{ind:360});
  });
  if(show&&ex.notes)b+=wT('**Ghi chú mở rộng của thầy cô**',{before:240})+String(ex.notes).split('\n').filter(l=>l.trim()).map(l=>wT(l)).join('');
  try{await saveFile(fileName(`Bai lam ${sub.name||''} - ${ex.title||''}`)+'.docx',await docxBlob(b))}catch(e){console.error(e);toast('Chưa tạo được file, thử lại.')}
}

/* ---- vocabulary ---- */
function vCols(set,blank){const ws=set.words||[];const has=f=>ws.some(w=>String(w[f]||'').trim());
  const cols=[['n','STT',5,500],['w','Từ / cụm từ',22,2600],...(has('pos')?[['pos','Loại từ',10,1100]]:[]),...(has('ipa')?[['ipa','Phiên âm',16,1900]]:[]),['mean','Nghĩa',30,blank?4200:3300],...(!blank&&has('ex')?[['ex','Ví dụ',40,4200]]:[]),...(!blank&&has('syn')?[['syn','Đồng nghĩa / ghi chú',24,2400]]:[]),...(!blank&&has('lvl')?[['lvl','Cấp độ',8,900]]:[])];
  return cols}
async function exportVocab(id,kind){
  const set=S.vocab.find(v=>v.id===id);if(!set||!(set.words||[]).length){toast('Bộ từ chưa có từ nào.');return}
  toast(kind==='xlsx'?'Đang tạo file Excel…':'Đang tạo file Word…');
  const blank=kind==='quiz',cols=vCols(set,blank),ws=set.words;
  try{
    if(kind==='xlsx'){await saveFile(fileName('Tu vung - '+set.title)+'.xlsx',await xlsxBlob(set.title||'Từ vựng',cols.map(c=>c[1]),ws.map((w,i)=>cols.map(c=>c[0]==='n'?i+1:xPlain(w[c[0]]||''))),cols.map(c=>c[2]),set.title));return}
    const land=cols.length>5,full=land?14600:9700,base=cols.reduce((a,c)=>a+c[3],0),wd=cols.map(c=>Math.round(c[3]*full/base));
    let b=wT('**'+String(set.title||'Từ vựng').replace(/\*/g,'')+'**',{align:'center',sz:30,after:60});
    b+=wT(`*${ws.length} từ${set.desc?' · '+String(set.desc).replace(/\*/g,''):''}*`,{align:'center',color:'666666',after:160});
    if(blank)b+=wT('Họ và tên: ……………………………………………   Lớp: …………   Điểm: ………',{after:160})+wT('*Viết nghĩa tiếng Việt của mỗi từ vào cột “Nghĩa”.*',{after:120});
    b+=wTable(cols.map(c=>blank&&c[0]==='mean'?'Nghĩa (học sinh điền)':c[1]),ws.map((w,i)=>cols.map(c=>c[0]==='n'?String(i+1):blank&&c[0]==='mean'?'\n':c[0]==='w'?'**'+String(w.w||'').replace(/\*/g,'')+'**':String(w[c[0]]||''))),wd);
    if(blank){b+=`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`+wT('**Đáp án**',{align:'center',sz:28,after:120});
      b+=wTable(['STT','Từ / cụm từ','Nghĩa'],ws.map((w,i)=>[String(i+1),w.w||'',w.mean||'']),[700,3600,5400])}
    await saveFile(fileName((blank?'Phieu kiem tra tu vung - ':'Bang tu vung - ')+set.title)+'.docx',await docxBlob(b,land&&!blank));
  }catch(e){console.error(e);toast('Chưa tạo được file, thử lại.')}
}
const vExportBar=id=>`<div class="card vexp"><b>Xuất dữ liệu để in</b><span class="small muted">Bảng từ có STT, từ, loại từ, phiên âm, nghĩa, ví dụ — mở bằng Excel / Word / Google Docs rồi in.</span><div class="row"><button class="btn sm" data-act="vExport" data-id="${esc(id)}" data-k="xlsx">Excel (.xlsx)</button><button class="btn ghost sm" data-act="vExport" data-id="${esc(id)}" data-k="docx">Word – bảng từ vựng</button><button class="btn ghost sm" data-act="vExport" data-id="${esc(id)}" data-k="quiz">Word – phiếu kiểm tra (ẩn nghĩa, kèm đáp án)</button></div></div>`;
{const _v=vListView;vListView=function(set){_v(set);const st=app.querySelector('.stats');if(st)st.insertAdjacentHTML('afterend',vExportBar(set.id))}}

/* ---- teacher: score sheet ---- */
async function exportScores(){
  const ex=exById(S.resEx);if(!ex)return;const rows=rowsFor(ex);if(!rows.length){toast('Chưa có bài nộp.');return}
  const qs=ex.qs||[];
  try{await saveFile(fileName('Bang diem - '+ex.title)+'.xlsx',await xlsxBlob('Bảng điểm',['STT','Họ và tên','Lớp','Điểm (thang 10)','Số câu đúng','Nộp lúc','Thời gian (phút)',...qs.map((q,i)=>'Câu '+qNo(q,i))],
    rows.map((r,i)=>[i+1,r.sub.name||'',r.sub.cls||'',r.sc.ten,Object.values(r.sc.per).filter(x=>x===1).length,fmtT(r.sub.at),Math.round((r.sub.dur||0)/60),...qs.map(q=>{const v=r.sc.per[q.id];return v==null?'chờ':v>=1?'Đ':v<=0?'S':String(Math.round(v*100))+'%'})]),
    [6,26,8,10,10,16,10,...qs.map(()=>7)],'Bảng điểm – '+(ex.title||'')))}catch(e){console.error(e);toast('Chưa tạo được file, thử lại.')}
}
{const _v=vResults;vResults=function(){_v();const c=app.querySelector('[data-act="copyTable"]');if(c)c.insertAdjacentHTML('afterend',' <button class="btn sm" data-act="exportScores">Tải bảng điểm (Excel)</button>')}}

/* ---- after submitting: offer the paper with key & explanations ---- */
{const _v=vResult;vResult=function(ex){_v(ex);const sub=mySub(ex.id);if(!sub)return;
  const show=ex.showKey!==false,sc=app.querySelector('.score');
  const bar=`<div class="card dlbar${S.justSub===ex.id?' hi':''}"><div><b>${S.justSub===ex.id?'Em đã nộp bài!':'Tải bài làm về máy'}</b><div class="small muted">File Word gồm bài làm của em${show?', đáp án đúng và lời giải từng câu':''} — để ôn lại hoặc in ra.</div></div><button class="btn" data-act="dlResult" data-id="${esc(ex.id)}">Tải bài làm (Word)</button></div>`;
  if(sc)sc.insertAdjacentHTML('afterend',bar);
  if(S.justSub===ex.id&&!S.askedDl){S.askedDl=ex.id;setTimeout(async()=>{if(S.sv.mode!=='result'||S.sv.eid!==ex.id)return;
    if(await ask(`Nộp bài xong! Em có muốn tải bài làm${show?' kèm đáp án và lời giải':''} về máy (file Word) không?`,'Tải về'))exportResult(ex.id)},600)}
}}

Object.assign(ACT,{
  dlResult:b=>exportResult(b.dataset.id),
  vExport:b=>exportVocab(b.dataset.id,b.dataset.k),
  exportScores:()=>exportScores(),
});
