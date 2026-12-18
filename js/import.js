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
