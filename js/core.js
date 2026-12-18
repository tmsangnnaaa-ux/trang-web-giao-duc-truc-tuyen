const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rid=()=>Math.random().toString(36).slice(2,10);
const L='ABCDEFGH', LS='abcdefgh';
const TYPES={mc:'Trắc nghiệm',tf:'Đúng / Sai',short:'Trả lời ngắn',essay:'Tự luận'};
const ls={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const fmtT=t=>t?new Date(t).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'}):'';
const num=x=>(Math.round(x*100)/100).toString().replace('.',',');

let db=null,user=null,sample=null,unsubMine=null;
const S={folders:[],fold:null,fForm:null,fq:'',theory:[],vocab:[],th:null,thEdit:null,vs:null,vedit:null,fc:null,vt:null,srs:{},exams:[],subs:[],mine:null,uid:null,teacher:false,view:'student',sv:{mode:'list',eid:null},ans:{},start:0,edit:null,dirty:false,resEx:null,rv:null,rvDraft:null,me:ls.get('pt-me',{name:'',cls:''}),loaded:false,ai:{}};

/* ---------- helpers ---------- */
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),3200)}
function note(m){const n=$('#note');n.hidden=!m;n.textContent=m||''}
function ask(msg,yes='Đồng ý'){return new Promise(r=>{$('#dlgMsg').textContent=msg;$('#dlgYes').textContent=yes;$('#dlg').hidden=false;$('#dlgYes').focus();const done=v=>{$('#dlg').hidden=true;$('#dlgYes').onclick=$('#dlgNo').onclick=null;r(v)};$('#dlgYes').onclick=()=>done(true);$('#dlgNo').onclick=()=>done(false)})}
const exById=id=>S.exams.find(e=>e.id===id);
const norm=s=>String(s??'').normalize('NFC').toLowerCase().replace(/[’‘`´]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ').replace(/^[\s.,;:!?]+|[\s.,;:!?]+$/g,'').trim();

/* ---------- grading ---------- */
function auto(q,a){
  if(q.type==='mc') return a==null||a===''?0:(+a===+q.key?1:0);
  if(q.type==='tf'){const n=(q.items||[]).length;if(!n)return 0;let c=0;q.items.forEach((it,i)=>{if(a&&a[i]!=null&&a[i]===it.a)c++});return n===4?[0,.1,.25,.5,1][c]:c/n}
  if(q.type==='short'){if(a==null||!String(a).trim())return 0;return String(q.key||'').split('|').map(norm).filter(Boolean).includes(norm(a))?1:0}
  return a&&String(a).trim()?null:0;
}
function score(ex,sub){
  let earned=0,max=0,pending=0;const per={};
  (ex.qs||[]).forEach(q=>{const p=+q.points||1;max+=p;const rv=sub?.review?.[q.id];const r=rv&&rv.r!=null?+rv.r:auto(q,sub?.ans?.[q.id]);per[q.id]=r;if(r==null)pending++;else earned+=r*p});
  return{earned,max,pending,per,ten:max?Math.round(earned/max*100)/10:0};
}
function ansText(q,a){
  if(q.type==='mc')return a==null||a===''?'(bỏ trống)':`${L[a]}. ${q.opts?.[a]??''}`;
  if(q.type==='tf')return (q.items||[]).map((it,i)=>`${LS[i]}) ${a?.[i]==null?'—':a[i]?'Đúng':'Sai'}`).join('; ');
  return a!=null&&String(a).trim()?String(a):'(bỏ trống)';
}
function keyText(q){
  if(q.type==='mc')return q.key==null?'(chưa đặt)':`${L[q.key]}. ${q.opts?.[q.key]??''}`;
  if(q.type==='tf')return (q.items||[]).map((it,i)=>`${LS[i]}) ${it.a?'Đúng':'Sai'}`).join('; ');
  if(q.type==='short')return String(q.key||'').split('|').map(s=>s.trim()).filter(Boolean).join('  /  ')||'(chưa đặt)';
  return q.key||'(không có đáp án mẫu)';
}
const mySub=eid=>{const s=S.mine?.exams?.[eid];return s||ls.get('pt-res-'+eid,null)};

/* ---------- registries: modules add actions & input handlers ---------- */
const ACT={},INP=[];
/* ---------- rich text ---------- */
const UL=/__(?=[^_\s])([^_\n]+?)(?<=[^_\s])__/g;
// inline: escape, then __underline__, **bold**, *italic*, ==mark==, `code`
function inl(s){
  return esc(s).replace(UL,'<u>$1</u>').replace(/\*\*\*(?=\S)(.+?)(?<=\S)\*\*\*/g,'<b><i>$1</i></b>').replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g,'<b>$1</b>').replace(/(^|[^*\w])\*(?=\S)([^*\n]+?)(?<=\S)\*(?![*\w])/g,'$1<i>$2</i>').replace(/==(?=\S)(.+?)(?<=\S)==/g,'<mark>$1</mark>').replace(/`([^`\n]+)`/g,'<code>$1</code>')
    .replace(/\[size=(\d{2})\]([\s\S]*?)\[\/size\]/g,(m,n,t)=>`<span style="font-size:${Math.min(40,Math.max(12,+n))}px">${t}</span>`)
    .replace(/\[(left|center|right|justify)\]\n?([\s\S]*?)\n?\[\/\1\]/g,'<div class="al" style="text-align:$1">$2</div>');
}
// paragraphs (one per line), keeping [center]…[/center] blocks whole
function paras(t){t=String(t||'');const out=[],re=/\[(left|center|right|justify)\][\s\S]*?\[\/\1\]/g;let last=0,m;const push=x=>x.split(/\n+/).forEach(l=>{if(l.trim())out.push(`<p>${rich(l)}</p>`)});while((m=re.exec(t))){push(t.slice(last,m.index));out.push(rich(m[0]));last=re.lastIndex}push(t.slice(last));return out.join('')}
// question / option text: underline + bold, keep line breaks; error markers (A) bold
const rich=s=>inl(s).replace(/\(([A-H])\)/g,'<b class="em">($1)</b>');
// markdown-lite for theory pages
function md(src,toc){
  const lines=String(src||'').replace(/\r/g,'').split('\n'),out=[];let i=0,h=0;
  const para=[];const flush=()=>{if(para.length){out.push(`<p>${para.map(inl).join('<br>')}</p>`);para.length=0}};
  while(i<lines.length){
    const l=lines[i];let m;
    if(!l.trim()){flush();i++;continue}
    if(m=l.match(/^\s*\[(left|center|right|justify)\]/)){flush();const tag=m[1],buf=[];while(i<lines.length){buf.push(lines[i]);if(lines[i].includes('[/'+tag+']')){i++;break}i++}const inner=buf.join('\n').replace(new RegExp('^\\s*\\['+tag+'\\]'),'').replace(new RegExp('\\[\\/'+tag+'\\]\\s*$'),'');out.push(`<div class="al" style="text-align:${tag}">${md(inner)}</div>`);continue}
    if(m=l.match(/^(#{1,3})\s+(.*)$/)){flush();const id='h-'+(h++);toc&&toc.push({lv:m[1].length,t:m[2],id});out.push(`<h${m[1].length+1} id="${id}">${inl(m[2])}</h${m[1].length+1}>`);i++;continue}
    if(/^\s*[-*+]\s+/.test(l)||/^\s*\d+[.)]\s+/.test(l)){flush();const ol=/^\s*\d/.test(l),it=[];while(i<lines.length&&(/^\s*[-*+]\s+/.test(lines[i])||/^\s*\d+[.)]\s+/.test(lines[i]))){it.push(`<li>${inl(lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/,''))}</li>`);i++}out.push(ol?`<ol>${it.join('')}</ol>`:`<ul>${it.join('')}</ul>`);continue}
    if(/^>\s?/.test(l)){flush();const b=[];while(i<lines.length&&/^>\s?/.test(lines[i])){b.push(inl(lines[i].replace(/^>\s?/,'')));i++}out.push(`<div class="callout">${b.join('<br>')}</div>`);continue}
    if(/^\s*\|.*\|\s*$/.test(l)){flush();const rows=[];while(i<lines.length&&/^\s*\|.*\|\s*$/.test(lines[i])){rows.push(lines[i].trim().slice(1,-1).split('|').map(c=>c.trim()));i++}
      const hd=rows.length>1&&rows[1].every(c=>/^:?-{2,}:?$/.test(c));const body=hd?rows.slice(2):rows;
      out.push(`<div class="scroll"><table class="t md">${hd?`<thead><tr>${rows[0].map(c=>`<th>${inl(c)}</th>`).join('')}</tr></thead>`:''}<tbody>${body.map(r=>`<tr>${r.map(c=>`<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);continue}
    para.push(l);i++;
  }
  flush();return out.join('');
}
/* ---------- writes to the viewer's own record ---------- */
async function myUpdate(data){
  if(!db||!S.uid)throw new Error('offline');
  const ref=db.doc('subs/'+S.uid),snap=await ref.get();
  if(snap.exists)return ref.update(data);
  return ref.set({name:S.me.name||'',cls:S.me.cls||'',...data});
}
/* ---------- speech ---------- */
const canSpeak=typeof speechSynthesis!=='undefined';
function speak(t,lang='en-US'){if(!canSpeak||!t)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(String(t));u.lang=lang;u.rate=.92;const v=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.startsWith(lang.slice(0,2)));if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}}
function loadScript(src){return new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`)){res();return}const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('load'));document.head.appendChild(s)})}
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const DAY=864e5;
const today0=()=>{const d=new Date();d.setHours(0,0,0,0);return d.getTime()};
