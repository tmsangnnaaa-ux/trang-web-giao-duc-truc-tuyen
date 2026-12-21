/* ---------- AI reads the structure of any exam file ----------
   No fixed template: Claude looks at the numbered lines of the file and says what each part is
   (header, instructions, shared passage, question, options, answer key, solutions, notes).
   Claude only points at the text. Every word shown to students is taken back from the file itself,
   so the bold, italic and underline of the original stay exactly as they were. */

// ---- the file as characters, each with its formatting (bold 1, italic 2, underline 4, highlight 8)
function mkModel(lines){
  const ch=[],fl=[],ls=[],le=[];
  lines.forEach((l,k)=>{
    if(k){ch.push('\n');fl.push(0)}
    ls.push(ch.length);
    const box=document.createElement('div');box.innerHTML=inl(l);
    const walk=(n,f)=>{for(const c of n.childNodes){
      if(c.nodeType===3){for(const x of c.nodeValue){ch.push(x);fl.push(f)}}
      else if(c.nodeType===1){const t=c.tagName;walk(c,f|(t==='B'||t==='STRONG'?1:0)|(t==='I'||t==='EM'?2:0)|(t==='U'?4:0)|(t==='MARK'?8:0))}}};
    walk(box,0);le.push(ch.length);
  });
  // normalised copy for searching: one space for any run of spaces/new lines, straight quotes and dashes
  const nm=[],nmLow=[],map=[];
  for(let i=0;i<ch.length;i++){const c=normCh(ch[i]);if(c===' '&&(!nm.length||nm[nm.length-1]===' '))continue;for(const x of c){nm.push(x);const lo=x.toLowerCase();nmLow.push(lo.length===1?lo:x);map.push(i)}}
  return{ch,fl,ls,le,ns:nm.join(''),nl:nmLow.join(''),map};
}
function normCh(c){
  if(/\s|\u00a0|\u200b/.test(c))return ' ';
  if(/[‘’ʼ′`]/.test(c))return "'";if(/[“”″]/.test(c))return '"';if(/[–—−]/.test(c))return '-';if(c==='…')return '...';
  return c;
}
function normStr(s){
  const box=document.createElement('div');box.innerHTML=inl(String(s||''));
  let o='';for(const c of box.textContent){const n=normCh(c);if(n===' '&&(o===''||o.endsWith(' ')))continue;o+=n}
  return o.trim();
}
// characters [a,b) back to markup, formatting runs closed on every line
function mkSlice(M,a,b){
  let out='',i=a;
  const wrap=(t,f)=>{
    if(!f||!t.trim())return t;
    const m=t.match(/^(\s*)([\s\S]*?)(\s*)$/);let x=m[2];
    if(f&4&&!/^[_\s.…]+$/.test(x))x='__'+x+'__';
    if(f&8)x='=='+x+'==';
    if((f&3)===3)x='***'+x+'***';else if(f&1)x='**'+x+'**';else if(f&2)x='*'+x+'*';
    return m[1]+x+m[3];
  };
  while(i<b){
    if(M.ch[i]==='\n'){out+='\n';i++;continue}
    const f=M.fl[i];let j=i;while(j<b&&M.fl[j]===f&&M.ch[j]!=='\n')j++;
    out+=wrap(M.ch.slice(i,j).join(''),f);i=j;
  }
  return out.replace(/[ \t]+\n/g,'\n').trim();
}
// find text the AI quoted, at or after `from` (normalised index); returns {a,b} in characters
function anchor(M,str,from,lo){
  const s=normStr(str);if(!s)return null;
  const isW=c=>c&&/[\p{L}\p{N}]/u.test(c);
  const look=(hay,needle,start,limit)=>{let i=hay.indexOf(needle,start);
    while(i>=0&&(limit==null||i<=limit)){
      const okL=!isW(needle[0])||!isW(hay[i-1]),okR=!isW(needle[needle.length-1])||!isW(hay[i+needle.length]);
      if(okL&&okR)return i;i=hay.indexOf(needle,i+1)}
    return -1};
  const span=(i,len)=>({a:M.map[i],b:M.map[i+len-1]+1,n:i+len});
  for(const st of [from,lo||0]){
    let i=look(M.ns,s,st);if(i>=0)return span(i,s.length);
    i=look(M.nl,s.toLowerCase(),st);if(i>=0)return span(i,s.length);
  }
  // loose match: same beginning and end, small differences in the middle
  if(s.length>=30){const sl=s.toLowerCase(),h=sl.slice(0,24),t=sl.slice(-16);
    for(const st of [from,lo||0]){const i=look(M.nl,h,st);if(i<0)continue;
      const j=M.nl.indexOf(t,i+h.length);if(j>=0&&j-i<=s.length*1.4+40)return span(i,j+t.length-i)}}
  return null;
}

// ---- asking Claude, a part of the file at a time
const AI_CHUNK_LINES=110,AI_CHUNK_CHARS=9000;
function aiChunks(lines){
  const plain=l=>l.replace(/\*+|__|==/g,'').trim();
  const starts=l=>/^(?:câu|question|bài|part|phần|section|exercise|task|[IVX]{1,4}[.)]|\d{1,3}\s*[.):])/i.test(plain(l));
  const out=[];let s=0;
  while(s<lines.length){
    let e=s,chars=0;while(e<lines.length&&e-s<AI_CHUNK_LINES&&chars+lines[e].length<=AI_CHUNK_CHARS){chars+=lines[e].length;e++}
    if(e===s)e=s+1;
    if(e<lines.length){let c=e;while(c>s+Math.floor((e-s)*.55)&&!starts(lines[c]))c--;if(c>s+Math.floor((e-s)*.55))e=c}
    out.push([s,e]);s=e;
  }
  return out;
}
function aiPrompt(lines,s,e,ctx){
  const shown=lines.slice(s,e).map((l,k)=>`[${s+k+1}] ${l}`).join('\n');
  return `Bạn là chuyên gia số hoá đề thi, nhiều năm làm việc với mọi loại đề của Việt Nam và quốc tế.
Dưới đây là dòng ${s+1}–${e} (tổng ${lines.length} dòng) của một file đề đã chuyển sang văn bản; mỗi dòng có số thứ tự [n]. Ký hiệu định dạng gốc: **đậm**, *nghiêng*, __gạch chân__.
Đề có thể theo BẤT KỲ khuôn mẫu nào: đề tốt nghiệp THPT, đánh giá năng lực, giữa kì, cuối kì, đề của trường, sách bài tập, đề luyện IELTS/TOEIC, đề tự luận, đề nhiều mã đề, đề kèm đáp án và lời giải… Không áp khuôn có sẵn: hãy nhận ra cấu trúc thật của đoạn này và liệt kê, theo đúng thứ tự xuất hiện, các mục sau trong "items":
- {"t":"code","code":"1205"} khi bắt đầu một mã đề hoặc một đề khác trong cùng file.
- {"t":"head","from":n,"to":m} các dòng đầu đề (trường, kì thi, môn, thời gian, mã đề…); không gồm dòng Họ tên / Số báo danh.
- {"t":"meta","title":"tên đề ngắn gọn","subject":"môn","grade":"Lớp …","minutes":số phút} nếu đoạn có các thông tin này.
- {"t":"sec","from":n,"to":m} tiêu đề phần hoặc lời dẫn / yêu cầu chung cho một nhóm câu.
- {"t":"psg","from":n,"to":m,"titled":true|false} bài đọc, đoạn văn, hội thoại, thông báo, bảng… dùng chung cho nhiều câu; titled=true nếu dòng đầu là tên bài.
- {"t":"q","no":"số câu như trong đề","type":"mc|tf|short|essay","stem":"…","opts":[…],"items":[…],"key":…,"err":false,"points":null} một câu hỏi:
  • type: "mc" chọn một phương án; "tf" nhiều mệnh đề Đúng/Sai; "short" điền từ, chia dạng từ, trả lời ngắn, câu nối/sắp xếp không có phương án; "essay" viết lại câu, viết đoạn, tự luận.
  • stem: đề bài của câu, CHÉP NGUYÊN VĂN, bỏ phần "Câu 1:", "Question 1.", "1." ở đầu và không gồm các phương án; để "" nếu câu chỉ có phương án (như điền chỗ trống trong bài đọc).
  • opts (chỉ mc): các phương án CHÉP NGUYÊN VĂN, bỏ chữ cái "A." "B)" ở đầu. items (chỉ tf): các mệnh đề chép nguyên văn, bỏ "a)" ở đầu.
  • key: đáp án nếu file ghi ngay tại câu (dấu *, gạch chân/đậm đánh dấu đáp án, dòng "Đáp án: …"): mc "A"…; tf chuỗi như "ĐSĐĐ"; short/essay nội dung đáp án. File không ghi thì null — KHÔNG tự giải.
  • err=true khi là câu tìm lỗi sai: các phần gạch chân có ký hiệu (A) (B) (C) (D) nằm trong câu; khi đó stem là cả câu.
  • points: số điểm nếu đề ghi riêng cho câu, nếu không thì null.
- {"t":"keys","from":n,"to":m,"code":"mã đề hoặc \\"\\"","map":{"1":"B","2":"C"}} khi gặp bảng hoặc danh sách đáp án (from/to là các dòng của bảng, kể cả dòng tiêu đề "ĐÁP ÁN"; chép đúng từng câu).
- {"t":"exp","no":"số câu","from":n,"to":m} lời giải / hướng dẫn chi tiết của một câu.
- {"t":"note","from":n,"to":m} nội dung khác không phải câu hỏi (ghi chú, từ vựng, phần dành cho giáo viên).
Quy tắc: chép nguyên văn từng chữ và dấu câu, giữ chỗ trống ____; không sửa chính tả, không dịch, không thêm hay bớt câu; có thể bỏ ký hiệu ** * __ khi chép. Bỏ qua dòng trang trí (---, HẾT, THE END) và dòng Họ tên / Số báo danh. Nếu đoạn bắt đầu giữa chừng một bài đọc hay một câu, cứ ghi tiếp từ dòng đầu của đoạn.
${ctx?'Ngữ cảnh ngay trước đoạn này: '+ctx+'\n':''}
ĐOẠN FILE:
${shown}

Chỉ trả về JSON: {"items":[…]}`;
}
async function aiAsk(prompt){
  let last;
  for(let t=0;t<2;t++){
    try{const r=await sample.json(prompt,{modelTier:'complex'});if(r&&Array.isArray(r.items))return r.items;last=new Error('shape')}
    catch(e){last=e;if(e?.code==='not_granted')break;if(e?.code==='rate_limited')await new Promise(r=>setTimeout(r,4000))}
  }
  throw last;
}

// ---- the whole file → one or more exams, same shape as examFromText()
async function aiReadExam(text,onStep){
  if(!sample)throw {code:'not_granted'};
  const lines=String(text||'').replace(/\u00a0/g,' ').split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
  if(!lines.length)return[];
  const M=mkModel(lines),chunks=aiChunks(lines),res=new Array(chunks.length);
  const ctxOf=k=>{if(!k)return '';const [s]=chunks[k];const back=lines.slice(Math.max(0,s-4),s).map(l=>l.replace(/\*+|__/g,'').slice(0,140));return back.join(' / ')};
  let next=0,done=0;onStep&&onStep(0,chunks.length);
  const worker=async()=>{while(next<chunks.length){const k=next++;const [s,e]=chunks[k];res[k]=await aiAsk(aiPrompt(lines,s,e,ctxOf(k)));done++;onStep&&onStep(done,chunks.length)}};
  await Promise.all([worker(),worker(),worker()]);
  return aiAssemble(lines,M,chunks,res);
}
function aiAssemble(lines,M,chunks,res){
  const N=lines.length,cov=new Uint8Array(M.ch.length);
  const ln=v=>{const n=parseInt(v);return n>=1&&n<=N?n-1:null};
  const range=it=>{let a=ln(it.from),b=ln(it.to??it.from);if(a==null)return null;if(b==null||b<a)b=a;return[a,b]};
  const take=([a,b])=>{cov.fill(1,M.ls[a],M.le[b]);return lines.slice(a,b+1).join('\n')};
  const newEx=()=>({code:'',head:[],meta:{},qs:[],passages:[],keys:{},exps:{},notes:[],sec:null,pid:null,lastPsg:-2});
  const exams=[newEx()];let cur=exams[0],cursor=0,low=0;
  const nAt=lineEnd=>{let i=M.map.findIndex(x=>x>=M.le[lineEnd]);return i<0?M.ns.length:i};
  let qa=-1,qb=-1;
  const anc=(s,tail)=>{const r=anchor(M,s,cursor,low);if(r){if(tail){const e=M.le[lineOf(r.b-1)];if(/^[\s.…_\-–—→:()]*$/.test(M.ch.slice(r.b,e).join(''))){r.b=e;r.n=Math.max(r.n,M.map.findIndex(x=>x>=e)<0?M.ns.length:M.map.findIndex(x=>x>=e))}}cursor=r.n;cov.fill(1,r.a,r.b);if(qa<0||r.a<qa)qa=r.a;if(r.b>qb)qb=r.b;return mkSlice(M,r.a,r.b)}return null};
  const lineOf=i=>{let k=0;while(k+1<M.ls.length&&M.ls[k+1]<=i)k++;return k};
  const stripNo=s=>String(s||'').replace(/^[*_\s]*(?:(?:câu|question|bài|q)[*_\s]*\d{1,3}(?!\d)[*_\s]*[:.)\-]?|\d{1,3}[*_\s]*[:.)])[*_\s]*/i,'').trim();
  const stripLet=s=>String(s||'').replace(/^[*_\s]*[A-Ha-h][*_\s]*[.)][*_\s]*/,'').trim();
  chunks.forEach(([s],k)=>{
    low=M.ls[s]!=null?Math.max(0,M.map.findIndex(x=>x>=M.ls[s])):0;if(cursor<low)cursor=low;
    for(const it of res[k]||[]){
      const t=it&&it.t;
      if(t==='code'){const c=String(it.code||'').trim();if(cur.qs.length){cur=newEx();exams.push(cur)}if(c)cur.code=c;continue}
      if(t==='meta'){for(const f of ['title','subject','grade','minutes'])if(it[f]&&!cur.meta[f])cur.meta[f]=it[f];continue}
      if(t==='keys'){const kr=range(it);if(kr)take(kr);const c=String(it.code||'').trim(),tg=(c&&exams.find(x=>x.code===c))||(cur.qs.length?cur:[...exams].reverse().find(x=>x.qs.length))||cur;
        for(const [n,v] of Object.entries(it.map||{}))if(v!=null&&String(v).trim())tg.keys[String(n).trim()]=String(v).trim();continue}
      const r=range(it);
      if(t==='head'&&r){if(cur.qs.length){cur=newEx();exams.push(cur)}cur.head.push(take(r));cursor=Math.max(cursor,nAt(r[1]));continue}
      if(t==='sec'&&r){cur.sec={title:take(r),used:false};cur.pid=null;cursor=Math.max(cursor,nAt(r[1]));continue}
      if(t==='psg'&&r){let [a,b]=r;
        const prev=cur.passages[cur.passages.length-1];
        if(prev&&cur.pid===prev.id&&cur.lastPsg===a-1){prev.text+='\n'+take([a,b])}
        else{let title='';if(it.titled&&b>a){title=take([a,a]);a++}const p={id:rid(),title,text:take([a,b])};cur.passages.push(p);cur.pid=p.id}
        cur.lastPsg=r[1];cursor=Math.max(cursor,nAt(r[1]));continue}
      if(t==='exp'&&r){const no=String(it.no||'').trim();if(no)cur.exps[no]=take(r);else cur.notes.push(take(r));continue}
      if(t==='note'&&r){cur.notes.push(take(r));continue}
      if(t!=='q')continue;
      qa=qb=-1;
      let type=['mc','tf','short','essay'].includes(it.type)?it.type:(it.opts&&it.opts.length?'mc':'essay');
      const stemAi=stripNo(it.stem);const stem=stemAi?anc(stemAi,1)??stemAi:'';
      const q={no:String(it.no??'').trim(),type,text:stem,opts:[],items:[],key:'',exp:'',tag:'',points:+it.points||0,sec:'',pid:cur.pid,err:false,nokey:false};
      if(type==='mc'){q.opts=(it.opts||[]).map(o=>{const x=stripLet(o);return anc(x)??x});
        if(it.err){const tmp={text:q.text};if(syncErr(tmp)){q.text=tmp.text;q.opts=tmp.opts;q.err=true}}
        if(q.opts.length<2&&!q.err)type=q.type='short';}
      if(type==='tf'){q.items=(it.items||[]).map(x=>{const v=stripLet(typeof x==='string'?x:x?.t);return{t:anc(v)??v,a:true}});if(!q.items.length)type=q.type='short'}
      q.rawKey=it.key==null?'':String(it.key).trim();
      if(cur.sec&&!cur.sec.used){q.sec=cur.sec.title;cur.sec.used=true}
      if(qa>=0)cov.fill(1,M.ls[lineOf(qa)],qb);
      if(!q.text&&!q.opts.length&&!q.items.length)continue;
      cur.qs.push(q);
    }
  });
  // lines nothing pointed at are kept for the teacher, never dropped
  const left=[];lines.forEach((l,k)=>{let c=0;for(let i=M.ls[k];i<M.le[k];i++)c+=cov[i];const len=M.le[k]-M.ls[k];
    const p=l.replace(/\*+|__|==/g,'').trim();
    if(len&&c/len<.5&&!/^[-–—_=.*\s]*(?:hết|the end|end)?[-–—_=.*\s]*$/i.test(p)&&!/^(?:họ,?\s*(?:và\s*)?tên|số báo danh|sbd)\b/i.test(p))left.push(l)});
  const out=exams.filter(x=>x.qs.length).map(x=>{
    const qs=x.qs.map(q=>{
      const k=q.rawKey||x.keys[q.no]||'';delete q.rawKey;
      if(q.type==='mc'){const L0=String(k).replace(/[*_\s().]/g,'').toUpperCase().charAt(0),i=L.indexOf(L0);if(i>=0&&i<q.opts.length){q.key=i}else{q.key=0;q.nokey=true}}
      else if(q.type==='tf'){const m=String(k).match(/[đsĐStTfF]/g);if(m&&m.length===q.items.length)q.items.forEach((it,i)=>it.a=/[đĐtT]/.test(m[i]));else q.nokey=true}
      else if(q.type==='short'){q.key=k;if(!k)q.nokey=true}
      else q.key=k;
      if(x.exps[q.no])q.exp=x.exps[q.no];
      if(!q.points)q.points=q.type==='tf'?1:q.type==='essay'?2:q.type==='short'?.5:.25;
      return clean(q);
    });
    const pre=x.head.join('\n').split('\n'),m=headMeta(pre);
    const am=x.meta;if(am.title)m.title=String(am.title);if(am.subject&&!m.subject)m.subject=String(am.subject);
    if(am.grade&&!m.grade){const g=String(am.grade).match(/\d{1,2}/);if(g)m.grade='Lớp '+g[0]}
    if(+am.minutes&&!m.minutes)m.minutes=+am.minutes;if(x.code)m.code=x.code;
    const title=[m.title,m.code&&!new RegExp(m.code).test(m.title||'')?'Mã đề '+m.code:''].filter(Boolean).join(' – ');
    return{r:{qs,passages:x.passages,pre,title:m.title||''},m,title,notes:x.notes.join('\n\n')};
  });
  if(out.length&&left.length)out[0].left=left;
  return out;
}
function aiSummary(ex){
  const n={mc:0,tf:0,short:0,essay:0};let ps=0,nk=0;
  ex.forEach(x=>{x.r.qs.forEach(q=>{n[q.type]++;if(q.nokey)nk++});ps+=x.r.passages.length});
  const parts=[n.mc&&n.mc+' trắc nghiệm',n.tf&&n.tf+' đúng/sai',n.short&&n.short+' trả lời ngắn',n.essay&&n.essay+' tự luận'].filter(Boolean).join(', ');
  return `AI đã đọc cấu trúc đề${ex.length>1?` (${ex.length} mã đề)`:''}: ${parts}${ps?`, ${ps} bài đọc`:''}${nk?` · ${nk} câu chưa có đáp án trong file`:''}.`;
}

/* ---------- AI picks the words and phrases worth learning from an exam ----------
   Reads the passages, questions and options, keeps the sentence each word came from as its example,
   and gathers everything into the exam's vocabulary set (flashcards + mini tests). */
const plainMk=s=>String(s||'').replace(/\[\/?(?:size|left|center|right|justify)(?:=\d+)?\]/g,'').replace(/\*+|__|==/g,'').trim();
function examBlocks(E){
  const out=[],used=new Set();
  const qLine=q=>{const k=q.type==='mc'&&!q.nokey?` (đáp án: ${L[+q.key]})`:q.type==='short'&&q.key?` (đáp án: ${q.key})`:'';
    return `Câu ${q.no||''}: ${plainMk(q.text)}${q.opts.length?'\n'+q.opts.map((o,j)=>L[j]+'. '+plainMk(o)).join('   '):''}${q.items.length?'\n'+q.items.map((it,j)=>LS[j]+') '+plainMk(it.t)).join('\n'):''}${k}`};
  (E.qs||[]).forEach(q=>{
    if(q.pid&&!used.has(q.pid)){used.add(q.pid);const k=(E.passages||[]).findIndex(p=>p.id===q.pid),p=E.passages[k];if(p)out.push(`[Bài đọc ${k+1}] ${plainMk(p.title)}\n${plainMk(p.text)}`)}
    out.push(qLine(q));
  });
  (E.passages||[]).forEach((p,k)=>{if(!used.has(p.id)&&plainMk(p.text))out.push(`[Bài đọc ${k+1}] ${plainMk(p.title)}\n${plainMk(p.text)}`)});
  return out;
}
async function aiExamVocab(E,onStep){
  const blocks=examBlocks(E),parts=[];let cur='';
  for(const b of blocks){if(cur&&cur.length+b.length>12000){parts.push(cur);cur=''}cur+=(cur?'\n\n':'')+b}
  if(cur.trim())parts.push(cur);
  const have=new Set([...(E._vocab?.words||[]),...((E.vocabSet&&S.vocab.find(v=>v.id===E.vocabSet)?.words)||[])].map(w=>lc(w.w)));
  const got=[],per=Math.max(15,Math.min(35,Math.round(45/parts.length)));
  for(let k=0;k<parts.length;k++){
    onStep&&onStep(k,parts.length);
    const prompt=`Bạn là giáo viên Tiếng Anh giỏi, chuyên giúp học sinh Việt Nam học từ vựng qua đề thi.
Dưới đây là ${parts.length>1?`phần ${k+1}/${parts.length} của `:''}một đề thi${E.grade?' '+E.grade:''}${E.title?` (“${plainMk(E.title)}”)`:''}. Hãy chọn TỪ VỰNG CẦN HỌC trong đề: những từ và cụm từ học sinh cần biết để hiểu bài đọc và làm đúng các câu — từ khoá trong bài đọc, collocation, cụm động từ (phrasal verb), thành ngữ, cấu trúc cố định, từ trong phương án đúng và phương án gây nhiễu đáng học, từ cần đổi dạng (word form).
Không chọn từ quá dễ (cấp A1–A2 thông dụng), tên riêng, số liệu. Ưu tiên cụm từ nguyên vẹn như trong đề (vd "raise awareness of", "be committed to"). Tối đa ${per} mục, không trùng với: ${[...have].slice(0,150).join(', ')||'(chưa có)'}.
Mỗi mục: w (đúng dạng trong đề hoặc dạng gốc của cụm), pos (tiếng Anh: noun, verb, adjective, adverb, phrasal verb, noun phrase, collocation, idiom…), ipa (Anh-Anh, trong / /; với cụm dài có thể để ""), lvl (CEFR A2–C2), mean (nghĩa tiếng Việt ngắn gọn, đúng nghĩa trong ngữ cảnh của đề), ex (CHÉP NGUYÊN câu trong đề có chứa từ đó; nếu câu quá dài thì chép đoạn ngắn quanh từ), syn (1–2 từ đồng nghĩa hoặc trái nghĩa / collocation hay gặp), src (vd "Câu 12" hoặc "Bài đọc 2").

ĐỀ:
"""
${parts[k]}
"""
Chỉ trả về JSON: {"words":[{"w":"","pos":"","ipa":"","lvl":"","mean":"","ex":"","syn":"","src":""}]}`;
    const r=await sample.json(prompt,{modelTier:'default'});
    for(const a of (Array.isArray(r?.words)?r.words:[])){
      const w=String(a?.w||'').trim();if(!w||have.has(lc(w)))continue;have.add(lc(w));
      const syn=[a.syn,a.src?'('+a.src+')':''].filter(x=>String(x||'').trim()).join(' ');
      got.push(newWord({w,pos:String(a.pos||''),ipa:String(a.ipa||''),lvl:String(a.lvl||'').toUpperCase().slice(0,2),mean:String(a.mean||''),ex:String(a.ex||''),syn}));
    }
  }
  return got;
}
const vocabTitleOf=E=>'Từ vựng – '+(plainMk(E.title)||'đề mới');
async function aiVocab(){
  const E=S.edit;if(!E||!sample)return;
  if(E.subject&&!/anh|english/i.test(E.subject)){return}
  if(!(E.qs||[]).length){toast('Đề chưa có câu nào.');return}
  const say=t=>{S.impMsg=t;const m=$('#impMsg');if(m)m.textContent=t};const base=S.impMsg?S.impMsg+' ':'';
  const btn=$('#aiVocabBtn');if(btn){btn.disabled=true;btn.textContent='AI đang tách từ vựng…'}
  try{
    const ws=await aiExamVocab(E,(k,n)=>say(`${base}AI đang tách từ vựng${n>1?` (${k+1}/${n})`:''}…`));
    if(ws.length){if(!E._vocab)E._vocab={title:vocabTitleOf(E),words:[],mk:true,auto:true};E._vocab.words.push(...ws);E._vocab.mk=true;E._vocab.ai=(E._vocab.ai||0)+ws.length}
    say(`${base}${ws.length?`AI đã tách ${ws.length} từ/cụm từ cần học → bộ “${E._vocab.title}”${E.vocabSet?' (thêm vào bộ từ vựng sẵn có của đề)':''}; lưu đề để học sinh học bằng flashcard.`:'AI không tìm thêm từ mới cần học.'}`);
    S.dirty=true;
  }catch(e){say(`${base}${e?.code==='rate_limited'?'AI đang bận':'AI chưa tách được'} từ vựng — bấm “AI tách từ vựng” để thử lại.`)}
  rerenderEdit();
}
