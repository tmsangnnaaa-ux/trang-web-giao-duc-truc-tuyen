/* ---------- Word (.docx) import ----------
   Uses mammoth (loaded on demand) to turn the file into HTML, then walks it:
   underline → __text__, bold → **text**, tables kept as rows of cells. */
const MAMMOTH='https://cdn.jsdelivr.net/npm/mammoth@1.13.0/mammoth.browser.min.js';
async function docxHtml(file){
  if(!window.mammoth)await loadScript(MAMMOTH);
  const r=await window.mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()},{styleMap:['u => u'],ignoreEmptyParagraphs:true});
  return new DOMParser().parseFromString(r.value,'text/html');
}
function inlineMd(node,bold){
  let s='';
  for(const n of node.childNodes){
    if(n.nodeType===3)s+=n.nodeValue;
    else if(n.tagName==='U'){const u=inlineMd(n,bold);const m=u.match(/^(\s*)(.*?)(\s*)$/s);s+=m[2]?m[1]+'__'+m[2]+'__'+m[3]:u}
    else if(n.tagName==='STRONG'&&bold)s+='**'+inlineMd(n,bold)+'**';
    else if(n.tagName==='EM'&&bold){const u=inlineMd(n,bold);const m=u.match(/^(\s*)(.*?)(\s*)$/s);s+=m[2]?m[1]+'*'+m[2]+'*'+m[3]:u}
    else if(n.tagName==='BR')s+='\n';
    else if(!/^(OL|UL|TABLE)$/.test(n.tagName))s+=inlineMd(n,bold);
  }
  return s.replace(/([A-Za-z0-9])____(?=[A-Za-z0-9])/g,'$1').replace(/[ \t]+/g,' ');
}
const rowsOf=t=>[...t.rows].map(tr=>[...tr.cells].map(td=>td.textContent.replace(/\s+/g,' ').trim()));
// exam/vocab files: plain lines before the first table, tables, and lines after them
async function docxParts(file){
  const doc=await docxHtml(file),before=[],tables=[],after=[];
  const walk=el=>{
    if(el.tagName==='TABLE'){tables.push(rowsOf(el));return}
    if(/^(OL|UL)$/.test(el.tagName)){[...el.children].forEach(walk);return}
    const sub=[...el.children].filter(c=>/^(OL|UL|TABLE)$/.test(c.tagName));
    (tables.length?after:before).push(...inlineMd(el,false).split('\n'));
    sub.forEach(walk);
  };
  [...doc.body.children].forEach(walk);
  return{text:before.join('\n'),tables,after:after.join('\n')};
}
// exam files: every paragraph in reading order with bold / italic / underline kept as markup.
// Boxed text (passages, headers in tables) is read cell by cell; only a vocabulary table is kept apart.
const isVocabTable=r=>r.length>=2&&r.some(x=>x.length>=2)&&r.slice(0,2).some(x=>/\bword\b|phrase|meaning|nghĩa|từ vựng|vocabulary|\bipa\b|part of speech|từ loại/i.test(x.join(' ')));
const tidyMk=s=>s.replace(/([^*\s])\*\*\*\*(?=[^*\s])/g,'$1');
async function docxExam(file){
  const doc=await docxHtml(file),lines=[],tables=[],after=[];let afterVocab=false;
  const put=t=>(afterVocab?after:lines).push(...tidyMk(t).split('\n'));
  const walk=el=>{
    const tg=el.tagName;
    if(tg==='TABLE'){const r=rowsOf(el);if(isVocabTable(r)){tables.push(r);afterVocab=true;return}
      [...el.rows].forEach(tr=>[...tr.cells].forEach(td=>{if(td.children.length)[...td.children].forEach(walk);else put(inlineMd(td,true))}));return}
    if(tg==='OL'||tg==='UL'){[...el.children].forEach(li=>{put('• '+inlineMd(li,true).trim());[...li.children].filter(c=>/^(OL|UL|TABLE)$/.test(c.tagName)).forEach(walk)});return}
    put(inlineMd(el,true));
    [...el.children].filter(c=>/^(OL|UL|TABLE)$/.test(c.tagName)).forEach(walk);
  };
  [...doc.body.children].forEach(walk);
  return{text:lines.join('\n'),tables,after:after.join('\n')};
}
// split a file holding several exam codes (mã đề) into one text per code
function splitCodes(text){
  const ls=text.split('\n'),plain=l=>l.replace(/\*+|__/g,'').trim();
  let parts=[],cur=[];
  for(const l of ls){if(/^-*\s*THE END\s*-*$/i.test(plain(l))||/^-{3,}\s*hết\s*-{3,}$/i.test(plain(l))){parts.push(cur);cur=[];continue}cur.push(l)}
  parts.push(cur);parts=parts.filter(p=>p.some(l=>/^(?:câu|question)\s*\d+/i.test(plain(l))));
  if(parts.length<=1){ // no end markers: cut before each repeated "MÃ ĐỀ" header
    const idx=[];ls.forEach((l,i)=>{if(/^mã\s*đề\b/i.test(plain(l)))idx.push(i)});
    if(idx.length>1){parts=[];idx.forEach((s,k)=>{let a=s;while(a>0&&a>(k?idx[k-1]:0)&&!/^(?:câu|question)\s*\d+/i.test(plain(ls[a-1]))&&plain(ls[a-1]).length<120&&!/[.?!]$/.test(plain(ls[a-1])))a--;if(k===0)a=0;const b=k+1<idx.length?idx[k+1]:ls.length;parts.push([a,b])});
      parts=parts.map(([a,b],k)=>{let e=b;if(k+1<parts.length){e=parts[k+1][0]}return ls.slice(a,e)})}
    else parts=[ls];
  }
  return parts.map(p=>p.join('\n'));
}
// header lines before the first section → exam metadata
function headMeta(pre){
  const plain=pre.map(l=>l.replace(/\*+|__/g,'').replace(/\s+/g,' ').trim()).filter(Boolean),all=plain.join('\n'),o={};
  const code=all.match(/mã\s*đề\s*(?:thi)?\s*[:：]?\s*([A-Z0-9-]{2,10})/i);if(code)o.code=code[1];
  const min=all.match(/(\d{2,3})\s*phút/i);if(min)o.minutes=+min[1];
  const sub=all.match(/môn\s*(?:thi)?\s*[:：]\s*([^–\-\n]+?)(?:\s*[–-]\s*(lớp\s*\d{1,2}))?\s*$/im);if(sub){o.subject=sub[1].trim();if(o.subject===o.subject.toUpperCase())o.subject=o.subject.toLowerCase().replace(/(^|\s)(\S)/g,(m,a,b)=>a+b.toUpperCase());if(sub[2])o.grade=sub[2].replace(/^l/,'L')}
  if(!o.grade){const g=all.match(/lớp\s*(6|7|8|9|10|11|12)\b/i);if(g)o.grade='Lớp '+g[1]}
  const t=plain.find(l=>/^(đề|bài kiểm tra|kiểm tra|exam|test)(?=\s|$|\d)/i.test(l)&&!/format|chuẩn/i.test(l));
  if(t){const s=t===t.toUpperCase()?t.charAt(0)+t.slice(1).toLowerCase():t;o.title=s.replace(/^đề/i,'Đề')}
  o.head=pre.filter(l=>l.trim()&&!/^\**\s*(họ,?\s*tên|số báo danh)/i.test(l.trim())).map(l=>l.trim()).join('\n');
  return o;
}
// theory files: headings, lists, bold/underline and tables → markdown-lite
async function docxMarkdown(file){
  const doc=await docxHtml(file),out=[];
  const walk=(el,depth)=>{
    const tg=el.tagName;
    if(/^H[1-6]$/.test(tg)){out.push('#'.repeat(Math.min(3,+tg[1]))+' '+inlineMd(el,true).trim(),'');return}
    if(tg==='TABLE'){const r=rowsOf(el);if(r.length){out.push('| '+r[0].join(' | ')+' |','|'+r[0].map(()=>'---').join('|')+'|',...r.slice(1).map(x=>'| '+x.join(' | ')+' |'),'')}return}
    if(tg==='OL'||tg==='UL'){[...el.children].forEach((li,i)=>{out.push((tg==='OL'?(i+1)+'. ':'- ')+inlineMd(li,true).trim());[...li.children].filter(c=>/^(OL|UL)$/.test(c.tagName)).forEach(c=>walk(c,depth+1))});out.push('');return}
    const t=inlineMd(el,true).trim();if(t)out.push(t,'');
  };
  [...doc.body.children].forEach(el=>walk(el,0));
  return out.join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
