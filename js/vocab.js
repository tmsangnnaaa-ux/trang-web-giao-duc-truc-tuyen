/* ---------- vocabulary: sets, flashcards (spaced repetition), mini tests ---------- */
const VF=[['w','Từ / cụm từ'],['pos','Loại từ'],['ipa','Phiên âm'],['lvl','Cấp độ'],['mean','Nghĩa'],['ex','Ví dụ'],['syn','Đồng nghĩa / ghi chú']];
const HEAD={w:/^(word|từ|từ vựng|vocabulary|term|word\s*\/\s*phrase|từ\s*\/\s*cụm từ|cụm từ)\b/i,pos:/(part of speech|loại từ|từ loại|^pos$|word class)/i,ipa:/(ipa|phiên âm|pronunciation|transcription)/i,lvl:/(level|cấp độ|trình độ|cefr)/i,mean:/(meaning|nghĩa|definition|vietnamese|dịch)/i,ex:/(example|ví dụ)/i,syn:/(synonym|đồng nghĩa|note|ghi chú)/i};
const isPOS=s=>/^\(?(n|v|adj|adv|prep|conj|pron|det|phr\.?\s?v|n\.?\s?phr|v\.?\s?phr|noun|verb|adjective|adverb|preposition|conjunction|pronoun|determiner|interjection|idiom|collocation|phrasal verb|(noun|verb|adjective|adverbial|prepositional) phrase|phrase|danh từ|động từ|tính từ|trạng từ|giới từ|liên từ|cụm (danh|động|tính) từ|thành ngữ|cụm từ)\.?\)?$/i.test(String(s).trim());
const isIPA=s=>/^\s*[\/\[].+[\/\]]\s*$/.test(s);
const isLvl=s=>/^(A1|A2|B1|B2|C1|C2)$/i.test(String(s).trim());
const hasVi=s=>/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(s);
const stripNo=s=>String(s||'').replace(/^\s*\d+\s*[.)]\s*/,'').trim();
const newWord=o=>({id:rid(),w:'',pos:'',ipa:'',lvl:'',mean:'',ex:'',syn:'',...o});
function guessCells(c){
  if(c.length===1)return lineWord(c[0]);
  const o={w:stripNo(c[0])};
  c.slice(1).forEach(x=>{if(!x)return;if(!o.ipa&&isIPA(x))o.ipa=x;else if(!o.pos&&isPOS(x))o.pos=x;else if(!o.lvl&&isLvl(x))o.lvl=x.toUpperCase();else if(!o.mean&&(hasVi(x)||x.split(' ').length<5))o.mean=x;else if(!o.ex&&x.split(' ').length>4&&!hasVi(x))o.ex=x;else if(!o.mean)o.mean=x;else if(!o.syn)o.syn=x});
  return o.w?newWord(o):null;
}
function lineWord(l){
  const m=String(l).match(/^(.{1,70}?)\s*(?:[:：\t]|\s[-–—]\s)\s*(.+)$/);if(!m)return null;
  const [mean,syn]=m[2].split(/\s+=\s+/);return newWord({w:stripNo(m[1]),mean:mean.trim(),syn:(syn||'').trim()});
}
function rowsToWords(rows){
  let hm=null,title='';const words=[];
  for(const r0 of rows){
    const r=r0.map(c=>String(c??'').trim());const ne=r.filter(Boolean);if(!ne.length)continue;
    if(!hm){const m={};r.forEach((c,i)=>{if(c.length>40)return;for(const [k,re] of Object.entries(HEAD))if(m[k]==null&&re.test(c)){m[k]=i;break}});
      if(m.w!=null&&Object.keys(m).length>=2){hm=m;continue}
      if(ne.length===1&&!words.length&&!lineWord(ne[0])){title=ne[0];continue}}
    const w=hm?newWord(Object.fromEntries(Object.entries(hm).map(([k,i])=>[k,k==='w'?stripNo(r[i]):(r[i]||'')]))):guessCells(ne);
    if(w&&w.w)words.push(w);
  }
  return{title,words};
}
function vocabFromTables(tables){let title='';const words=[];tables.forEach(t=>{const r=rowsToWords(t);if(!title&&r.title)title=r.title;words.push(...r.words)});return{title,words}}
function vocabFromLines(txt){return String(txt||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(lineWord).filter(Boolean)}
function parseVocabPaste(txt){
  const lines=String(txt||'').split(/\r?\n/).filter(l=>l.trim());
  if(lines.some(l=>l.includes('\t')))return rowsToWords(lines.map(l=>l.split('\t')));
  if(lines.filter(l=>l.includes('|')).length>=lines.length/2)return rowsToWords(lines.filter(l=>!/^\s*\|?\s*:?-{2,}/.test(l)).map(l=>l.trim().replace(/^\||\|$/g,'').split('|')));
  return{title:'',words:vocabFromLines(txt)};
}

/* ---- spaced repetition (SM-2 style) ---- */
const CARD_KNOWN=c=>c&&c.i>=7&&c.n>=3;
const cardState=c=>!c?'new':CARD_KNOWN(c)?'known':'learning';
const ST_TXT={new:'Mới',learning:'Đang học',known:'Đã nhớ'};
function schedule(c0,g){// g: 0 quên, 1 khó, 2 nhớ, 3 dễ
  const c={i:0,e:2.5,n:0,l:0,...(c0||{})},fresh=c.i<1;
  if(g===0){c.l++;c.n=0;c.e=Math.max(1.3,c.e-.2);c.i=0;c.d=Date.now()+60e3}
  else{
    if(g===1){c.e=Math.max(1.3,c.e-.15);c.i=fresh?1:Math.max(c.i+1,Math.round(c.i*1.2))}
    else if(g===2)c.i=fresh?2:Math.max(c.i+1,Math.round(c.i*c.e));
    else{c.e+=.15;c.i=fresh?4:Math.max(c.i+2,Math.round(c.i*c.e*1.3))}
    c.n++;c.d=today0()+c.i*DAY;
  }
  c.t=Date.now();return c;
}
const ivlTxt=(c,g)=>g===0?'<1 phút':schedule(c,g).i+' ngày';
function srsOf(id){return S.srs[id]||(S.srs[id]={cards:ls.get('pt-srs-'+id,{})||{},loaded:false})}
async function loadSrs(id){
  const s=srsOf(id);if(s.loaded||s.loading||!db||!S.uid)return s;s.loading=true;
  try{const snap=await db.doc(`subs/${S.uid}/vocab/${id}`).get();const remote=snap.exists?snap.data().cards||{}:{};
    for(const [k,v] of Object.entries(remote))if(!s.cards[k]||(v.t||0)>(s.cards[k].t||0))s.cards[k]=v;s.loaded=true}catch(e){}
  s.loading=false;return s;
}
const saveT={};
function saveSrs(id,now){
  const s=srsOf(id);ls.set('pt-srs-'+id,s.cards);clearTimeout(saveT[id]);
  const go=async()=>{if(!db||!S.uid)return;const set=S.vocab.find(v=>v.id===id);
    try{await db.doc(`subs/${S.uid}/vocab/${id}`).set({cards:s.cards,at:Date.now()});
      if(set){const c=countStates(set);const prev=S.mine?.vsum?.[id]||{};await myUpdate({vsum:{[id]:{t:set.words.length,m:c.known,l:c.learning,at:Date.now(),last:prev.last??null,best:prev.best??null,...(s.test||{})}}});s.test=null}}catch(e){}};
  if(now)return go();saveT[id]=setTimeout(go,2500);
}
function countStates(set){const cs=srsOf(set.id).cards,o={new:0,learning:0,known:0,due:0},now=Date.now();(set.words||[]).forEach(w=>{const c=cs[w.id];o[cardState(c)]++;if(c&&c.d<=now)o.due++});return o}

/* ---- views ---- */
const vVisible=()=>S.vocab.filter(v=>v.open||S.teacher);
function vVocab(){
  if(S.vedit)return vEditView();
  const set=S.vs&&S.vocab.find(v=>v.id===S.vs.id);
  if(S.vs&&!set){S.vs=null}
  if(set&&S.vs.mode==='fc')return fcView(set);
  if(set&&S.vs.mode==='test')return vtView(set);
  if(set)return vListView(set);
  const sets=vVisible();sets.forEach(s=>{const x=srsOf(s.id);if(!x.loaded&&!x.loading)loadSrs(s.id).then(()=>{if(S.view==='vocab'&&!S.vs)softRender()})});
  app.innerHTML=`
  <div class="sec"><h2>Từ vựng theo chủ đề</h2>${S.teacher?'<button class="btn" data-act="vNew">+ Bộ từ mới</button>':''}</div>
  <p class="muted" style="margin-top:0">Flashcard ôn theo lịch ngắt quãng: từ em hay quên sẽ quay lại sớm, từ đã nhớ giãn dần 2 → 5 → 12 ngày… Mỗi ngày học một ít là đủ.</p>
  ${sets.length?`<div class="grid">${sets.map(s=>{const c=countStates(s),t=(s.words||[]).length||1,cls=S.teacher?classVocab(s):null;return `<div class="card">
    <div class="row">${s.level?`<span class="tag">${esc(s.level)}</span>`:''}${!s.open?'<span class="tag r">Đang ẩn</span>':''}${c.due?`<span class="tag r">${c.due} từ đến hạn ôn</span>`:''}</div>
    <h3>${esc(s.title)}</h3><div class="muted small">${(s.words||[]).length} từ${s.desc?' · '+esc(s.desc):''}</div>
    <div class="vbar" title="Đã nhớ / đang học / mới"><i style="width:${c.known/t*100}%"></i><i class="l" style="width:${c.learning/t*100}%"></i></div>
    <div class="small muted">Đã nhớ ${c.known} · đang học ${c.learning} · mới ${c.new}${cls?` · lớp đã nhớ TB ${cls.avg}%`:''}</div>
    <div class="row"><button class="btn sm" data-act="vOpen" data-id="${esc(s.id)}" data-m="fc">Flashcard</button><button class="btn ghost sm" data-act="vOpen" data-id="${esc(s.id)}" data-m="test" ${(s.words||[]).length<4?'disabled':''}>Mini test</button><button class="btn ghost sm" data-act="vOpen" data-id="${esc(s.id)}" data-m="list">Danh sách</button></div>
  </div>`}).join('')}</div>`:`<div class="empty">${S.teacher?'Chưa có bộ từ nào. Bấm <b>Bộ từ mới</b>: dán bảng từ, tải file Word, hoặc nhờ AI tạo theo chủ đề. Bảng từ vựng trong file đề Word cũng được tự nhập khi soạn đề.':'Thầy cô chưa đăng bộ từ vựng nào.'}</div>`}`;
}
function classVocab(set){const r=S.subs.map(s=>({s,v:s.vsum?.[set.id]})).filter(x=>x.v);return{rows:r,avg:r.length?Math.round(r.reduce((a,x)=>a+(x.v.m||0)/(x.v.t||1),0)/r.length*100):0}}
function hl(ex,w){const e=esc(ex);if(!w)return e;const stem=w.length>4&&!/\s/.test(w)?w.replace(/(e|y)$/i,''):w;try{return e.replace(new RegExp('\\b('+stem.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\w*)','i'),'<mark>$1</mark>')}catch(x){return e}}
function vListView(set){
  const c=countStates(set),cs=srsOf(set.id).cards,q=lc(S.vQ),words=(set.words||[]).filter(w=>!q||lc(w.w+' '+w.mean).includes(q)),cls=S.teacher?classVocab(set):null;
  if(!srsOf(set.id).loaded)loadSrs(set.id).then(()=>{if(S.vs?.mode==='list')softRender()});
  app.innerHTML=`
  <div class="row" style="justify-content:space-between"><button class="btn ghost" data-act="vHome">← Các bộ từ</button>${S.teacher?`<button class="btn ghost sm" data-act="vEdit" data-id="${esc(set.id)}">Sửa bộ từ</button>`:''}</div>
  <div class="sec"><h2>${esc(set.title)}</h2><div class="row"><button class="btn" data-act="vOpen" data-id="${esc(set.id)}" data-m="fc">Học flashcard${c.due?` (${c.due} đến hạn)`:''}</button><button class="btn ghost" data-act="vOpen" data-id="${esc(set.id)}" data-m="test" ${(set.words||[]).length<4?'disabled':''}>Mini test</button></div></div>
  <div class="stats"><div class="stat"><b>${(set.words||[]).length}</b>từ</div><div class="stat"><b>${c.known}</b>đã nhớ</div><div class="stat"><b>${c.learning}</b>đang học</div><div class="stat r"><b>${c.due}</b>đến hạn ôn</div></div>
  ${cls?`<details class="card" style="margin-bottom:16px" ${cls.rows.length?'':'hidden'}><summary><b>Tiến độ của lớp</b> · ${cls.rows.length} học sinh · đã nhớ trung bình ${cls.avg}%</summary>
    <table class="t stack" style="margin-top:10px"><thead><tr><th>Học sinh</th><th>Lớp</th><th>Đã nhớ</th><th>Mini test gần nhất</th><th>Học gần nhất</th></tr></thead><tbody>${cls.rows.sort((a,b)=>(b.v.m||0)-(a.v.m||0)).map(x=>`<tr><td>${esc(x.s.name||'(không tên)')}</td><td>${esc(x.s.cls||'')}</td><td>${x.v.m||0}/${x.v.t||0}</td><td>${x.v.last!=null?x.v.last+'%':'–'}</td><td>${fmtT(x.v.at)}</td></tr>`).join('')}</tbody></table></details>`:''}
  <input id="vQ" type="search" placeholder="Tìm từ hoặc nghĩa…" value="${esc(S.vQ||'')}" style="margin-bottom:12px">
  <table class="t stack" id="vTable"><thead><tr><th>Từ</th><th>Loại từ</th><th>Phiên âm</th><th>Nghĩa</th><th>Ví dụ</th><th>Trạng thái</th></tr></thead><tbody>
  ${words.map(w=>{const s=cardState(cs[w.id]);return `<tr><td><b>${esc(w.w)}</b> ${canSpeak?`<button class="say" data-act="say" data-t="${esc(w.w)}" aria-label="Nghe phát âm">🔊</button>`:''}${w.lvl?` <span class="tag">${esc(w.lvl)}</span>`:''}</td><td>${esc(w.pos)}</td><td>${esc(w.ipa)}</td><td>${esc(w.mean)}${w.syn?`<div class="small muted">${esc(w.syn)}</div>`:''}</td><td class="small">${w.ex?hl(w.ex,w.w):''}</td><td><span class="tag ${s==='new'?'':s==='known'?'':'r'}" ${s==='new'?'style="background:var(--soft);color:var(--mut)"':''}>${ST_TXT[s]}</span></td></tr>`}).join('')}
  </tbody></table>`;
}

/* ---- flashcards ---- */
async function startFc(set,only){
  await loadSrs(set.id);const cs=srsOf(set.id).cards,now=Date.now(),per=+(ls.get('pt-newper',10))||10,dir=ls.get('pt-fcdir','en');
  let q;
  if(only&&only.length)q=only.slice();
  else{const due=set.words.filter(w=>cs[w.id]&&cs[w.id].d<=now).sort((a,b)=>cs[a.id].d-cs[b.id].d).slice(0,50).map(w=>w.id),news=set.words.filter(w=>!cs[w.id]).slice(0,per).map(w=>w.id);
    q=[];let a=0,b=0;while(a<due.length||b<news.length){if(a<due.length)q.push(due[a++]);if(a<due.length)q.push(due[a++]);if(b<news.length)q.push(news[b++])}}
  S.fc={id:set.id,q,i:0,flip:false,dir,cnt:[0,0,0,0],again:[],rq:{},cram:false};
  S.vs={id:set.id,mode:'fc'};render();scrollTo(0,0);
}
function fcView(set){
  const F=S.fc;if(!F||F.id!==set.id){startFc(set);return}
  const cs=srsOf(set.id).cards,wid=F.q[F.i],w=set.words.find(x=>x.id===wid);
  if(!w){// session finished
    const tot=F.cnt.reduce((a,b)=>a+b,0),nextDue=set.words.map(x=>cs[x.id]?.d).filter(d=>d>Date.now()).sort((a,b)=>a-b)[0];
    app.innerHTML=`<div class="row" style="margin:16px 0"><button class="btn ghost" data-act="vHome">← Các bộ từ</button></div>
    <div class="sheet" style="text-align:center">${tot?`<div class="big">${tot?Math.round((F.cnt[2]+F.cnt[3])/tot*100):0}%</div><h2>Xong lượt ôn: ${tot} thẻ</h2>
      <p class="muted">Quên ${F.cnt[0]} · Khó ${F.cnt[1]} · Nhớ ${F.cnt[2]} · Dễ ${F.cnt[3]}</p>`:`<h2>Hôm nay em đã ôn hết từ đến hạn</h2>`}
      ${F.again.length?`<p>Từ cần chú ý: ${[...new Set(F.again)].map(id=>`<b>${esc(set.words.find(x=>x.id===id)?.w||'')}</b>`).join(', ')}</p>`:''}
      <p class="small muted">${nextDue?'Lượt ôn tiếp theo: '+new Date(nextDue).toLocaleDateString('vi-VN',{weekday:'long',day:'2-digit',month:'2-digit'}):''}</p>
      <div class="row" style="justify-content:center"><button class="btn" data-act="vOpen" data-id="${esc(set.id)}" data-m="test" ${set.words.length<4?'disabled':''}>Làm mini test</button><button class="btn ghost" data-act="fcMore">Học thêm ${+(ls.get('pt-newper',10))||10} từ mới</button><button class="btn ghost" data-act="fcCram">Ôn trước các từ chưa đến hạn</button></div></div>`;
    saveSrs(set.id,true);return;
  }
  const c=cs[w.id],st=cardState(c),dir=F.dir==='mix'?(F.i%2?'vi':'en'):F.dir,front=dir==='en';
  const say=canSpeak?`<button class="say" data-act="say" data-t="${esc(w.w)}" aria-label="Nghe phát âm">🔊</button>`:'';
  app.innerHTML=`
  <div class="bar"><div><h3>${esc(set.title)}</h3><div class="muted small">Thẻ ${F.i+1}/${F.q.length} · <span class="tag ${st==='learning'?'r':''}" ${st==='new'?'style="background:var(--soft);color:var(--mut)"':''}>${ST_TXT[st]}</span></div></div>
    <div class="row"><select id="fcDir" aria-label="Chiều học" style="width:auto"><option value="en" ${F.dir==='en'?'selected':''}>Anh → Việt</option><option value="vi" ${F.dir==='vi'?'selected':''}>Việt → Anh</option><option value="mix" ${F.dir==='mix'?'selected':''}>Trộn</option></select>
    <select id="fcNew" aria-label="Số từ mới mỗi lượt" style="width:auto">${[5,10,15,20,30].map(n=>`<option value="${n}" ${n==(+(ls.get('pt-newper',10))||10)?'selected':''}>${n} từ mới/lượt</option>`).join('')}</select>
    <button class="btn ghost" data-act="fcStop">Dừng</button></div></div>
  <div class="prog"><i style="width:${F.i/F.q.length*100}%"></i></div>
  <div class="fcw"><div class="fc ${F.flip?'flip':''}" data-act="fcFlip" role="button" tabindex="0" aria-label="Lật thẻ">
    <div class="face">${front?`<div class="fw">${esc(w.w)}</div><div class="muted">${esc(w.ipa)}${w.pos?' · '+esc(w.pos):''}</div>${say}`:`<div class="fm">${esc(w.mean)}</div><div class="muted">${esc(w.pos)}</div><div class="small muted">Từ tiếng Anh là gì?</div>`}
      ${w.lvl?`<span class="tag lv">${esc(w.lvl)}</span>`:''}<div class="hint small muted">Chạm hoặc nhấn phím cách để lật</div></div>
    <div class="face back"><div class="fw" style="font-size:clamp(26px,5vw,38px)">${esc(w.w)} ${say}</div><div class="muted">${esc(w.ipa)}${w.pos?' · '+esc(w.pos):''}</div>
      <div class="fm">${esc(w.mean)}</div>${w.ex?`<div class="fex">${hl(w.ex,w.w)}</div>`:''}${w.syn?`<div class="small muted">${esc(w.syn)}</div>`:''}</div>
  </div></div>
  <div class="rate" ${F.flip?'':'hidden'}>${['Quên','Khó','Nhớ','Dễ'].map((t,g)=>`<button class="btn ${g===0?'red':g===3?'':'ghost'}" data-act="fcRate" data-g="${g}"><b>${t}</b><span class="small">${ivlTxt(c,g)}</span><kbd>${g+1}</kbd></button>`).join('')}</div>
  <p class="small muted" style="text-align:center">Tự nhớ lại trước khi lật thẻ — cố gắng nhớ giúp ghi nhớ lâu hơn. Phím tắt: cách = lật, 1–4 = đánh giá, S = nghe.</p>`;
  if(!F.flip&&front&&ls.get('pt-autosay',false))speak(w.w);
}
function fcRate(g){
  const F=S.fc,set=S.vocab.find(v=>v.id===F.id),wid=F.q[F.i],s=srsOf(F.id);
  s.cards[wid]=schedule(s.cards[wid],g);F.cnt[g]++;
  if(g===0){F.again.push(wid);F.rq[wid]=(F.rq[wid]||0)+1;if(F.rq[wid]<=2)F.q.splice(Math.min(F.q.length,F.i+4),0,wid)}
  F.i++;F.flip=false;saveSrs(F.id);fcView(set);
}

/* ---- mini test ---- */
function buildTest(set,only){
  const words=set.words.filter(w=>w.w&&w.mean);if(words.length<4)return null;
  const cs=srsOf(set.id).cards,now=Date.now(),n=Math.min(+(ls.get('pt-testn',10))||10,words.length);
  const wt=w=>{const c=cs[w.id];return !c?2:(c.d<=now?4:1)+(c.l||0)*2+(c.e<2.2?2:0)};
  let pool=words.slice(),pick=[];
  if(only)pick=words.filter(w=>only.includes(w.id));
  while(pick.length<n&&pool.length){pool=pool.filter(w=>!pick.includes(w));const tot=pool.reduce((a,w)=>a+wt(w),0);let r=Math.random()*tot;for(const w of pool){r-=wt(w);if(r<=0){pick.push(w);break}}}
  pick=shuffle(pick.slice(0,Math.max(n,pick.length)));
  const fillable=w=>w.ex&&new RegExp('\\b'+(w.w.length>4&&!/\s/.test(w.w)?w.w.replace(/(e|y)$/i,''):w.w).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i').test(w.ex);
  const dist=(w,f)=>{const same=shuffle(words.filter(x=>x.id!==w.id&&x.pos===w.pos&&x[f]!==w[f])),rest=shuffle(words.filter(x=>x.id!==w.id&&x[f]!==w[f]&&!same.includes(x)));return shuffle([w,...[...same,...rest].slice(0,3)]).map(x=>({id:x.id,t:x[f]}))};
  const qs=pick.map((w,k)=>{
    const types=['en2vi','en2vi','vi2en','vi2en','type','type',...(fillable(w)?['fill','fill','fill']:[]),...(canSpeak?['listen']:[])];
    const t=types[Math.floor(Math.random()*types.length)];
    return{t,wid:w.id,opts:t==='en2vi'||t==='listen'?dist(w,'mean'):t==='vi2en'||t==='fill'?dist(w,'w'):null};
  });
  if(words.length>=4&&qs.length>=6){const m=shuffle(words).slice(0,4);qs[qs.length-1]={t:'match',wids:m.map(x=>x.id),right:shuffle(m.map(x=>x.id)),pairs:{},sel:null,miss:0}}
  return qs;
}
async function startTest(set,only){
  await loadSrs(set.id);const qs=buildTest(set,only);if(!qs){toast('Bộ từ cần ít nhất 4 từ có nghĩa để làm mini test.');return}
  S.vt={id:set.id,qs,i:0,done:false};S.vs={id:set.id,mode:'test'};render();scrollTo(0,0);
}
const QT={en2vi:'Chọn nghĩa đúng',vi2en:'Chọn từ tiếng Anh đúng',type:'Gõ từ tiếng Anh',fill:'Chọn từ điền vào câu',listen:'Nghe và chọn nghĩa',match:'Ghép từ với nghĩa'};
function lev(a,b){const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length]}
function vtView(set){
  const T=S.vt;if(!T||T.id!==set.id){startTest(set);return}
  const W=id=>set.words.find(x=>x.id===id)||{};
  if(T.i>=T.qs.length)return vtEnd(set);
  const q=T.qs[T.i],w=W(q.wid),ans=q.given!=null;
  let body='';
  if(q.t==='match'){
    body=`<div class="match"><div>${q.wids.map(id=>`<button class="mt ${q.pairs[id]?'ok':q.sel===id?'sel':''}" data-act="mtL" data-id="${esc(id)}" ${q.pairs[id]?'disabled':''}>${esc(W(id).w)}</button>`).join('')}</div>
      <div>${q.right.map(id=>`<button class="mt ${Object.values(q.pairs).includes(id)?'ok':''}" data-act="mtR" data-id="${esc(id)}" ${Object.values(q.pairs).includes(id)?'disabled':''}>${esc(W(id).mean)}</button>`).join('')}</div></div>`;
  }else{
    const prompt=q.t==='en2vi'?`<div class="fw">${esc(w.w)}</div><div class="muted">${esc(w.ipa)}${w.pos?' · '+esc(w.pos):''}</div>${canSpeak?`<button class="say" data-act="say" data-t="${esc(w.w)}">🔊</button>`:''}`
      :q.t==='listen'?`<button class="btn" data-act="say" data-t="${esc(w.w)}" style="font-size:22px;padding:16px 28px">🔊 Nghe lại</button>`
      :q.t==='fill'?`<div class="fex" style="font-size:20px">${esc(w.ex).replace(new RegExp('\\b'+(w.w.length>4&&!/\s/.test(w.w)?w.w.replace(/(e|y)$/i,''):w.w).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\w*','i'),'<span class="blank">________</span>')}</div><div class="small muted">Chọn từ (ở dạng gốc) phù hợp với chỗ trống</div>`
      :`<div class="fm">${esc(w.mean)}</div><div class="muted">${esc(w.pos)}</div>`;
    const opts=q.opts?`<div class="vopts">${q.opts.map((o,k)=>{const cls=ans?(o.id===q.wid?'ok':k===q.given?'no':''):'';return `<button class="opt vo ${cls}" data-act="vtPick" data-k="${k}" ${ans?'disabled':''}><b>${L[k]}.</b> ${esc(o.t)}</button>`}).join('')}</div>`
      :`<div class="row" style="justify-content:center"><span class="hintw">${esc(w.w.split('').map((ch,i)=>i===0?ch:ch===' '?'  ':'_').join(' '))}</span><span class="small muted">(${w.w.replace(/\s/g,'').length} chữ cái)</span></div>
        <div class="row" style="max-width:520px;margin:10px auto"><input id="vtIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ từ tiếng Anh" value="${esc(q.typed||'')}" ${ans?'disabled':''} style="flex:1"><button class="btn" data-act="vtType" ${ans?'disabled':''}>Kiểm tra</button></div>`;
    body=`<div class="vprompt">${prompt}</div>${opts}`;
  }
  const fb=ans?`<div class="vfb ${q.ok?'ok':'no'}"><b class="pen" style="${q.ok?'color:var(--blue)':''}">${q.ok?(q.near?'Gần đúng! Chú ý chính tả.':'Chính xác!'):'Chưa đúng.'}</b>
    ${q.t==='match'?'':`<div><b>${esc(w.w)}</b> ${esc(w.ipa)} ${w.pos?'· '+esc(w.pos):''} — ${esc(w.mean)}</div>${w.ex?`<div class="small">${hl(w.ex,w.w)}</div>`:''}`}
    <div class="row end"><button class="btn" data-act="vtNext" id="vtNextBtn">${T.i+1<T.qs.length?'Câu tiếp →':'Xem kết quả'}</button></div></div>`:'';
  app.innerHTML=`
  <div class="bar"><div><h3>Mini test · ${esc(set.title)}</h3><div class="muted small">Câu ${T.i+1}/${T.qs.length} · ${QT[q.t]} · đúng ${T.qs.filter(x=>x.ok).length}</div></div><button class="btn ghost" data-act="vtStop">Dừng</button></div>
  <div class="prog"><i style="width:${T.i/T.qs.length*100}%"></i></div>
  <div class="sheet vtest"><div class="lbl" style="text-align:center">${QT[q.t]}</div>${body}${fb}</div>`;
  if(q.t==='listen'&&!ans)setTimeout(()=>speak(w.w),150);
  if((q.t==='type')&&!ans)$('#vtIn')?.focus();else if(ans)$('#vtNextBtn')?.focus();
}
function vtAnswer(ok,extra){const T=S.vt,q=T.qs[T.i];Object.assign(q,extra,{ok});const set=S.vocab.find(v=>v.id===T.id);vtView(set)}
function vtEnd(set){
  const T=S.vt,n=T.qs.length,ok=T.qs.filter(q=>q.ok).length,pct=Math.round(ok/n*100);
  const wrong=[...new Set(T.qs.filter(q=>!q.ok).flatMap(q=>q.t==='match'?q.wids:[q.wid]))];
  if(!T.done){T.done=true;const s=srsOf(set.id);
    T.qs.forEach(q=>{(q.t==='match'?q.wids:[q.wid]).forEach(id=>{const c=s.cards[id];if(!q.ok){s.cards[id]={...schedule(c,0),d:Date.now()}}else if(!c)s.cards[id]=schedule(null,2)})});
    const prev=S.mine?.vsum?.[set.id]||{};s.test={last:pct,best:Math.max(pct,prev.best||0)};saveSrs(set.id,true)}
  app.innerHTML=`<div class="row" style="margin:16px 0"><button class="btn ghost" data-act="vHome">← Các bộ từ</button></div>
  <div class="sheet" style="text-align:center"><div class="big">${ok}/${n}</div><h2>${pct>=90?'Xuất sắc!':pct>=70?'Tốt lắm!':pct>=50?'Khá rồi, cố thêm chút nữa!':'Cần ôn lại nhé!'}</h2>
    ${wrong.length?`<p>Từ cần ôn: ${wrong.map(id=>`<b>${esc(set.words.find(x=>x.id===id)?.w||'')}</b>`).join(', ')}</p><p class="small muted">Các từ này đã được đưa lên đầu hàng đợi flashcard.</p>`:'<p class="muted">Em làm đúng tất cả!</p>'}
    <div class="row" style="justify-content:center">${wrong.length?`<button class="btn red" data-act="fcOnly" data-w="${esc(wrong.join(','))}">Học lại ${wrong.length} từ sai bằng flashcard</button>`:''}<button class="btn ghost" data-act="vOpen" data-id="${esc(set.id)}" data-m="test">Làm bài test khác</button>
    <label class="row small" style="gap:6px">Số câu <select id="vtN" style="width:auto">${[10,15,20].map(x=>`<option ${x==(+(ls.get('pt-testn',10))||10)?'selected':''}>${x}</option>`).join('')}</select></label></div></div>`;
}

/* ---- teacher: vocabulary editor ---- */
function vRow(w,i){return `<div class="vrow">${VF.map(([f,l])=>`<input data-vw="${i}" data-vf="${f}" value="${esc(w[f])}" placeholder="${l}" aria-label="${l}" class="f-${f}">`).join('')}<button class="x" data-act="vDelW" data-i="${i}" aria-label="Xóa từ">×</button></div>`}
function vEditView(){
  const v=S.vedit;
  app.innerHTML=`
  <div class="sec"><h2>${v.id?'Sửa bộ từ':'Bộ từ mới'}</h2><span class="small muted" id="vcount">${v.words.length} từ</span></div>
  <div class="f2"><label><div class="lbl">Tên bộ từ / chủ đề</div><input data-ve="title" value="${esc(v.title)}" placeholder="Unit 3 – Music · Đề 16"></label>
    <label><div class="lbl">Cấp độ</div><input data-ve="level" value="${esc(v.level)}" list="lvls" placeholder="B1–B2"><datalist id="lvls">${['A2','B1','B2','C1','B1–B2','B2–C1'].map(x=>`<option value="${x}">`).join('')}</datalist></label>
    <label><div class="lbl">Mô tả ngắn</div><input data-ve="desc" value="${esc(v.desc)}" placeholder="Từ vựng trong bài đọc Đề 16"></label></div>
  <label class="chk"><input type="checkbox" data-ve="open" ${v.open?'checked':''}>Hiện cho học sinh</label>
  <details class="imp" ${v.words.length?'':'open'}><summary>Nhập từ: dán bảng, tải file Word hoặc nhờ AI</summary>
    <div class="row" style="margin:6px 0 10px"><label class="btn">Tải file Word (.docx)<input type="file" id="vDocx" accept=".docx" hidden></label><span class="small muted">Đọc bảng từ vựng (Word / Phrase · Part of speech · IPA · Level · Meaning · Example) và các dòng “từ: nghĩa”.</span></div>
    <textarea id="vImp" rows="6" placeholder="Dán từ Excel/Word (mỗi dòng một từ, các cột cách nhau bằng Tab hoặc |), hoặc dạng: artisan: nghệ nhân"></textarea>
    <div class="row" style="margin-top:10px"><button class="btn" data-act="vParse">Nhận dạng</button>
      ${sample?`<button class="btn ghost" data-act="vAIFill" id="vAIFill">AI bổ sung phiên âm, loại từ, ví dụ</button>
      <span class="row small" style="gap:6px">hoặc AI tạo <input id="vAIn" type="number" value="20" min="5" max="60" style="width:70px"> từ về chủ đề <input id="vAIt" placeholder="vd. Environment, B2" style="width:200px"><button class="btn ghost sm" data-act="vAIGen" id="vAIGen">Tạo</button></span>`:''}</div>
    <p id="vMsg" class="small" style="color:var(--blue);margin:8px 0 0"></p>
  </details>
  <div class="vrow vhead">${VF.map(([f,l])=>`<span class="f-${f}">${l}</span>`).join('')}<span></span></div>
  <div id="vws">${v.words.map(vRow).join('')}</div>
  <button class="btn ghost sm" data-act="vAddW">+ Thêm từ</button>
  <div class="foot"><div class="row end">${v.id?'<button class="btn ghost" data-act="vDel">Xóa bộ từ</button><span style="flex:1"></span>':''}<span class="small muted" id="dirty">${S.dirty?'Có thay đổi chưa lưu':''}</span><button class="btn ghost" data-act="vCancel">Đóng</button><button class="btn" data-act="vSave">Lưu bộ từ</button></div></div>`;
}
function vRerender(msg){const y=scrollY;vEditView();scrollTo(0,y);markDirty();if(msg)$('#vMsg').textContent=msg}
function addWords(words){const have=new Set(S.vedit.words.map(w=>lc(w.w)));const add=words.filter(w=>w.w&&!have.has(lc(w.w)));S.vedit.words.push(...add);return add.length}
INP.push(t=>{
  if(t.id==='vQ'){S.vQ=t.value;const y=scrollY;vListView(S.vocab.find(v=>v.id===S.vs.id));scrollTo(0,y);const i=$('#vQ');i.focus();i.setSelectionRange(i.value.length,i.value.length);return true}
  if(t.id==='fcDir'){S.fc.dir=t.value;ls.set('pt-fcdir',t.value);S.fc.flip=false;render();return true}
  if(t.id==='fcNew'){ls.set('pt-newper',+t.value);return true}
  if(t.id==='vtN'){ls.set('pt-testn',+t.value);return true}
  if(t.id==='vtIn'){S.vt.qs[S.vt.i].typed=t.value;return true}
  if(S.vedit&&t.dataset.ve){S.vedit[t.dataset.ve]=t.type==='checkbox'?t.checked:t.value;markDirty();return true}
  if(S.vedit&&t.dataset.vw!=null){S.vedit.words[+t.dataset.vw][t.dataset.vf]=t.value;markDirty();return true}
  return false;
});
document.addEventListener('change',async e=>{
  if(e.target.id!=='vDocx'||!S.vedit)return;const f=e.target.files[0];e.target.value='';if(!f)return;
  $('#vMsg').textContent='Đang đọc file Word…';
  try{const d=await docxParts(f),r=vocabFromTables(d.tables),extra=d.tables.length?vocabFromLines(d.after):vocabFromLines(d.text);if(!S.vedit.title&&r.title)S.vedit.title=r.title;const n=addWords([...r.words,...extra]);vRerender(`Đã thêm ${n} từ từ file Word.`)}
  catch(err){$('#vMsg').textContent='Không đọc được file. Hãy dùng file .docx.'}
});
async function vAI(kind){
  const v=S.vedit,btn=$(kind==='fill'?'#vAIFill':'#vAIGen');
  let prompt;
  if(kind==='fill'){
    const todo=v.words.filter(w=>w.w&&(!w.ipa||!w.pos||!w.ex||!w.mean)).slice(0,40);if(!todo.length){toast('Các từ đã đủ thông tin.');return}
    prompt=`Bạn là chuyên gia từ vựng tiếng Anh cho học sinh THPT Việt Nam. Bổ sung thông tin còn thiếu cho các từ sau. Giữ nguyên thông tin đã có.
${todo.map(w=>JSON.stringify({id:w.id,w:w.w,pos:w.pos,ipa:w.ipa,lvl:w.lvl,mean:w.mean,ex:w.ex})).join('\n')}
Yêu cầu: pos bằng tiếng Anh (noun, verb, adjective, adverb, phrasal verb, noun phrase, idiom…); ipa giọng Anh-Anh trong dấu / /; lvl theo CEFR (A1–C2); mean là nghĩa tiếng Việt ngắn gọn, đúng ngữ cảnh; ex là 1 câu ví dụ tự nhiên 10–18 từ có chứa đúng từ đó.
Chỉ trả về JSON: {"words":[{"id":"...","pos":"...","ipa":"...","lvl":"...","mean":"...","ex":"..."}]}`;
  }else{
    const topic=$('#vAIt').value.trim()||v.title,n=Math.min(60,+$('#vAIn').value||20);if(!topic){toast('Nhập chủ đề.');return}
    prompt=`Bạn là chuyên gia từ vựng tiếng Anh, soạn bộ từ cho học sinh THPT Việt Nam ôn thi tốt nghiệp và đánh giá năng lực.
Chủ đề / yêu cầu: ${topic}${v.level?' · cấp độ '+v.level:''}. Soạn ${n} từ/cụm từ hữu ích, hay gặp trong đề thi, không trùng với: ${v.words.map(w=>w.w).join(', ')||'(trống)'}.
Mỗi từ có: w, pos (tiếng Anh), ipa (Anh-Anh, trong / /), lvl (CEFR), mean (nghĩa tiếng Việt ngắn gọn), ex (câu ví dụ tự nhiên 10–18 từ chứa đúng từ đó), syn (1–2 từ đồng nghĩa hoặc collocation hay gặp).
Chỉ trả về JSON: {"words":[{"w":"...","pos":"...","ipa":"...","lvl":"...","mean":"...","ex":"...","syn":"..."}]}`;
  }
  btn.disabled=true;const old=btn.textContent;btn.textContent='AI đang làm…';
  try{const r=await sample.json(prompt,{modelTier:'default'});const ws=Array.isArray(r?.words)?r.words:[];
    if(kind==='fill'){let k=0;ws.forEach(a=>{const w=v.words.find(x=>x.id===a.id);if(!w)return;for(const f of ['pos','ipa','lvl','mean','ex'])if(!w[f]&&a[f]){w[f]=String(a[f]);k++}});vRerender(`AI đã bổ sung ${k} ô thông tin — kiểm tra lại trước khi lưu.`)}
    else{const n=addWords(ws.map(a=>newWord(Object.fromEntries(VF.map(([f])=>[f,String(a[f]||'')])))));vRerender(`AI đã thêm ${n} từ — kiểm tra lại trước khi lưu.`)}}
  catch(e){toast(e?.code==='rate_limited'?'AI đang bận, thử lại sau.':'AI chưa làm được, thử lại.');btn.disabled=false;btn.textContent=old}
}

Object.assign(ACT,{
  say:(b,ev)=>{ev.stopPropagation();speak(b.dataset.t)},
  vHome:()=>{S.vs=null;S.fc=null;S.vt=null;render()},
  vOpen:b=>{const set=S.vocab.find(v=>v.id===b.dataset.id);if(!set)return;S.view='vocab';S.vQ='';const m=b.dataset.m||'list';if(m==='fc')return startFc(set);if(m==='test')return startTest(set);S.vs={id:set.id,mode:'list'};render();scrollTo(0,0)},
  fcFlip:()=>{if(!S.fc)return;S.fc.flip=!S.fc.flip;const el=$('.fc');if(el){el.classList.toggle('flip',S.fc.flip);$('.rate').hidden=!S.fc.flip}},
  fcRate:b=>fcRate(+b.dataset.g),
  fcStop:()=>{saveSrs(S.fc.id,true);const id=S.fc.id;S.fc=null;S.vs={id,mode:'list'};render()},
  fcMore:()=>{const set=S.vocab.find(v=>v.id===S.fc.id);startFc(set)},
  fcCram:()=>{const set=S.vocab.find(v=>v.id===S.fc.id),cs=srsOf(set.id).cards;const ids=set.words.filter(w=>cs[w.id]).sort((a,b)=>cs[a.id].d-cs[b.id].d).slice(0,20).map(w=>w.id);if(!ids.length){toast('Chưa có từ nào đã học.');return}startFc(set,ids)},
  fcOnly:b=>{const set=S.vocab.find(v=>v.id===S.vt.id);startFc(set,b.dataset.w.split(','))},
  vtPick:b=>{const T=S.vt,q=T.qs[T.i];if(q.given!=null)return;const k=+b.dataset.k;vtAnswer(q.opts[k].id===q.wid,{given:k})},
  vtType:()=>{const T=S.vt,q=T.qs[T.i],w=S.vocab.find(v=>v.id===T.id).words.find(x=>x.id===q.wid);const a=norm($('#vtIn').value),k=norm(w.w);if(!a){$('#vtIn').focus();return}
    const d=lev(a,k);vtAnswer(d===0||(d===1&&k.length>=5),{given:a,near:d===1&&k.length>=5})},
  vtNext:()=>{S.vt.i++;vtView(S.vocab.find(v=>v.id===S.vt.id))},
  vtStop:()=>{const id=S.vt.id;S.vt=null;S.vs={id,mode:'list'};render()},
  mtL:b=>{const q=S.vt.qs[S.vt.i];q.sel=b.dataset.id;vtView(S.vocab.find(v=>v.id===S.vt.id))},
  mtR:b=>{const T=S.vt,q=T.qs[T.i];if(!q.sel)return toast('Chọn một từ ở cột trái trước.');if(b.dataset.id===q.sel){q.pairs[q.sel]=b.dataset.id;q.sel=null;if(Object.keys(q.pairs).length===q.wids.length)return vtAnswer(q.miss===0,{given:1});vtView(S.vocab.find(v=>v.id===T.id))}else{q.miss++;b.classList.add('shake');setTimeout(()=>b.classList.remove('shake'),400)}},
  vNew:()=>{S.vedit={id:null,title:'',desc:'',level:'',open:false,words:[]};S.dirty=false;render()},
  vEdit:b=>{S.vedit=JSON.parse(JSON.stringify(S.vocab.find(v=>v.id===b.dataset.id)));S.dirty=false;render();scrollTo(0,0)},
  vAddW:()=>{S.vedit.words.push(newWord());vRerender();const r=document.querySelectorAll('#vws .vrow');r[r.length-1]?.querySelector('input')?.focus()},
  vDelW:b=>{S.vedit.words.splice(+b.dataset.i,1);vRerender()},
  vParse:()=>{const r=parseVocabPaste($('#vImp').value);if(!r.words.length){$('#vMsg').textContent='Không nhận ra từ nào. Mỗi dòng một từ, cột cách nhau bằng Tab hoặc |, hoặc dạng “từ: nghĩa”.';return}if(!S.vedit.title&&r.title)S.vedit.title=r.title;const n=addWords(r.words);vRerender(`Đã thêm ${n} từ${r.words.length>n?` (bỏ qua ${r.words.length-n} từ trùng)`:''}.`)},
  vAIFill:()=>vAI('fill'),vAIGen:()=>vAI('gen'),
  vCancel:async()=>{if(S.dirty&&!(await ask('Đóng mà không lưu thay đổi?','Đóng')))return;S.vedit=null;S.dirty=false;render()},
  vSave:async()=>{const v=S.vedit;if(!v.title.trim()){toast('Hãy đặt tên bộ từ.');return}if(!db){toast('Chưa kết nối kho dữ liệu.');return}
    const id=v.id||rid(),words=v.words.filter(w=>w.w.trim()).map(w=>Object.fromEntries([['id',w.id||rid()],...VF.map(([f])=>[f,String(w[f]||'').trim()])]));
    try{await db.doc('vocab/'+id).set({title:v.title.trim(),desc:String(v.desc||''),level:String(v.level||''),open:!!v.open,words,at:Date.now()});S.vedit=null;S.dirty=false;S.vs={id,mode:'list'};toast('Đã lưu bộ từ.');render()}catch(e){toast(e?.code==='invalid_argument'?'Bộ từ quá lớn — hãy chia thành nhiều bộ nhỏ hơn.':'Lưu chưa được, thử lại.')}},
  vDel:async()=>{const v=S.vedit;if(!(await ask(`Xóa bộ từ “${v.title}”? Tiến độ học của học sinh với bộ này cũng không xem được nữa.`,'Xóa')))return;try{await db.doc('vocab/'+v.id).delete();S.vedit=null;S.vs=null;S.dirty=false;render();toast('Đã xóa.')}catch(e){toast('Chưa xóa được.')}},
});
document.addEventListener('keydown',e=>{
  if(S.view!=='vocab'||!$('#dlg').hidden)return;const typing=/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
  if(S.vs?.mode==='fc'&&S.fc&&!typing){
    if(e.key===' '||e.key==='Enter'){e.preventDefault();ACT.fcFlip()}
    else if(S.fc.flip&&/^[1-4]$/.test(e.key))fcRate(+e.key-1);
    else if(e.key.toLowerCase()==='s'){const set=S.vocab.find(v=>v.id===S.fc.id),w=set?.words.find(x=>x.id===S.fc.q[S.fc.i]);if(w)speak(w.w)}
  }
  if(S.vs?.mode==='test'&&S.vt&&e.key==='Enter'){const q=S.vt.qs[S.vt.i];if(!q)return;if(q.given!=null){e.preventDefault();ACT.vtNext()}else if(q.t==='type'&&document.activeElement?.id==='vtIn'){e.preventDefault();ACT.vtType()}}
});
