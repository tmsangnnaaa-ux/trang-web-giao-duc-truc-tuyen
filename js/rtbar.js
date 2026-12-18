/* ---------- formatting toolbar for the teacher's text fields ----------
   Markup it writes (rendered by inl/rich/md in core.js):
   **đậm**  *nghiêng*  __gạch chân__  [size=20]cỡ chữ[/size]
   [left] [center] [right] [justify] … [/…] for alignment, Enter for a new line. */
const RT_SEL='textarea[data-f=text],textarea[data-f=exp],input[data-f=sec],input[data-oi],textarea[data-pf=text],input[data-pf=title],textarea[data-e=notes],textarea[data-e=head],input[data-e=desc],#thBody,input[data-f=t]';
const RT_SIZES=[['','Cỡ chữ'],['14','Nhỏ · 14'],['16','Vừa · 16'],['18','Lớn · 18'],['20','20'],['24','24'],['28','28'],['32','Rất lớn · 32']];
const ico=(d)=>`<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="${d}" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>`;
const AL={left:'M3 5h14M3 9h9M3 13h14M3 17h9',center:'M3 5h14M5.5 9h9M3 13h14M5.5 17h9',right:'M3 5h14M8 9h9M3 13h14M8 17h9',justify:'M3 5h14M3 9h14M3 13h14M3 17h14'};
let rtF=null,rtHide=0;
const rtBar=document.createElement('div');rtBar.id='rtbar';rtBar.hidden=true;rtBar.setAttribute('role','toolbar');rtBar.setAttribute('aria-label','Định dạng chữ');
rtBar.innerHTML=`<div class="rtrow">
  <button type="button" data-rt="b" title="In đậm (Ctrl+B)"><b>B</b></button>
  <button type="button" data-rt="i" title="In nghiêng (Ctrl+I)"><i style="font-family:var(--serif);font-size:19px">I</i></button>
  <button type="button" data-rt="u" title="Gạch chân (Ctrl+U)"><u>U</u></button>
  <select id="rtSize" aria-label="Cỡ chữ">${RT_SIZES.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select>
  <span class="rtsep"></span>
  ${['left','center','right','justify'].map(a=>`<button type="button" data-rt="al" data-a="${a}" title="${{left:'Canh trái',center:'Canh giữa',right:'Canh phải',justify:'Canh đều hai bên'}[a]}">${ico(AL[a])}</button>`).join('')}
  <span class="rtsep"></span>
  <button type="button" data-rt="nl" title="Tách dòng (Enter)">${ico('M16 4v6a3 3 0 0 1-3 3H5M8 9.5 4.5 13 8 16.5')}<span>Xuống dòng</span></button>
  <button type="button" data-rt="clr" title="Xóa định dạng phần đã chọn">${ico('M4 16h7M7 4h9M11.5 4 8 16M4 4l12 12')}<span>Xóa định dạng</span></button>
  <button type="button" data-rt="pv" class="rtpv" aria-pressed="true" title="Bật/tắt xem trước">Xem trước</button>
</div><div class="rtprev" id="rtPrev"></div>`;
document.body.appendChild(rtBar);
let rtShowPv=ls.get('pt-rtpv',true);

function rtShow(el){clearTimeout(rtHide);rtF=el;rtBar.hidden=false;rtBar.querySelector('[data-rt=nl]').disabled=el.tagName!=='TEXTAREA';rtPreview();document.body.classList.add('rt-on')}
function rtPreview(){
  const p=$('#rtPrev'),pv=rtBar.querySelector('.rtpv');pv.setAttribute('aria-pressed',rtShowPv);
  if(!rtF||!rtShowPv){p.hidden=true;return}
  const v=rtF.value||'';p.hidden=false;
  p.innerHTML=`<span class="lbl">Xem trước</span><div class="rtbody">${v.trim()?(rtF.id==='thBody'?md(v):rtF.dataset.pf==='text'?paras(v):rich(v)):'<span class="muted">Chưa có nội dung</span>'}</div>`;
}
document.addEventListener('focusin',e=>{const t=e.target;if(t.matches&&t.matches(RT_SEL))rtShow(t);else if(!rtBar.contains(t)&&!rtBar.hidden){rtBar.hidden=true;document.body.classList.remove('rt-on')}});
document.addEventListener('focusout',e=>{if(e.target===rtF){rtHide=setTimeout(()=>{const a=document.activeElement;if(!rtBar.contains(a)&&a!==rtF){rtBar.hidden=true;document.body.classList.remove('rt-on')}},180)}});
document.addEventListener('input',e=>{if(e.target===rtF)rtPreview()},true);
rtBar.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});

function rtSet(v,s,e){const el=rtF;el.value=v;el.focus();el.setSelectionRange(s,e);el.dispatchEvent(new Event('input',{bubbles:true}))}
// wrap each selected line in a/b (inline styles never cross a line); toggles off when already wrapped
function rtWrap(a,b,ph){
  const el=rtF;if(!el)return;let v=el.value,s=el.selectionStart,e=el.selectionEnd;
  if(s===e){
    if(v.slice(s-a.length,s)===a&&v.slice(e,e+b.length)===b){rtSet(v.slice(0,s-a.length)+v.slice(e+b.length),s-a.length,s-a.length);return}
    rtSet(v.slice(0,s)+a+ph+b+v.slice(e),s+a.length,s+a.length+ph.length);return}
  const sel=v.slice(s,e);
  if(v.slice(s-a.length,s)===a&&v.slice(e,e+b.length)===b){rtSet(v.slice(0,s-a.length)+sel+v.slice(e+b.length),s-a.length,e-a.length);return}
  if(sel.startsWith(a)&&sel.endsWith(b)&&sel.length>=a.length+b.length){const inner=sel.slice(a.length,sel.length-b.length);rtSet(v.slice(0,s)+inner+v.slice(e),s,s+inner.length);return}
  const out=sel.split('\n').map(l=>{const m=l.match(/^(\s*)(.*?)(\s*)$/);return m[2]?m[1]+a+m[2]+b+m[3]:l}).join('\n');
  rtSet(v.slice(0,s)+out+v.slice(e),s,s+out.length);
}
const ALRE=/\[\/?(left|center|right|justify)\]/g;
function rtAlign(a){
  const el=rtF;if(!el)return;const v=el.value;let s=el.selectionStart,e=el.selectionEnd;
  if(el.tagName==='TEXTAREA'){s=v.lastIndexOf('\n',s-1)+1;const n=v.indexOf('\n',Math.max(e-(e>s&&v[e-1]==='\n'?1:0),s));e=n<0?v.length:n}else{s=0;e=v.length}
  // grow to an existing alignment block around the lines
  let pre=v.slice(0,s),post=v.slice(e);const om=pre.match(/\[(left|center|right|justify)\]\n?$/),cm=post.match(/^\n?\[\/(left|center|right|justify)\]/);
  if(om&&cm){pre=pre.slice(0,-om[0].length);post=post.slice(cm[0].length)}
  const body=v.slice(s,e).replace(ALRE,'').replace(/^\n+|\n+$/g,'');
  const multi=body.includes('\n');
  const blk=a==='left'?body:multi?`[${a}]\n${body}\n[/${a}]`:`[${a}]${body}[/${a}]`;
  rtSet(pre+blk+post,pre.length,pre.length+blk.length);
}
function rtSize(n){
  const el=rtF;if(!el)return;const v=el.value,s=el.selectionStart,e=el.selectionEnd;
  if(!n){const sel=v.slice(s,e).replace(/\[\/?size(=\d{2})?\]/g,'');rtSet(v.slice(0,s)+sel+v.slice(e),s,s+sel.length);return}
  const sel=v.slice(s,e).replace(/\[\/?size(=\d{2})?\]/g,'');
  if(!sel){const ph='chữ',o=`[size=${n}]`;rtSet(v.slice(0,s)+o+ph+'[/size]'+v.slice(e),s+o.length,s+o.length+ph.length);return}
  const out=sel.split('\n').map(l=>{if(!l.trim()||ALRE.test(l.trim())&&!/^\[(left|center|right|justify)\].*\[\/\1\]$/.test(l.trim())){ALRE.lastIndex=0;return l}ALRE.lastIndex=0;const m=l.trim().match(/^\[(left|center|right|justify)\](.*)\[\/\1\]$/);return m?`[${m[1]}][size=${n}]${m[2]}[/size][/${m[1]}]`:`[size=${n}]${l}[/size]`}).join('\n');rtSet(v.slice(0,s)+out+v.slice(e),s,s+out.length);
}
function rtClear(){
  const el=rtF;if(!el)return;const v=el.value;let s=el.selectionStart,e=el.selectionEnd;if(s===e){s=0;e=v.length}
  const sel=v.slice(s,e).replace(/\*\*(.+?)\*\*/g,'$1').replace(/__(.+?)__/g,'$1').replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g,'$1$2').replace(/\[\/?size(=\d{2})?\]/g,'').replace(ALRE,'');
  rtSet(v.slice(0,s)+sel+v.slice(e),s,s+sel.length);
}
rtBar.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!rtF)return;const k=b.dataset.rt;
  if(k==='b')rtWrap('**','**','chữ đậm');else if(k==='i')rtWrap('*','*','chữ nghiêng');else if(k==='u')rtWrap('__','__','chữ gạch chân');
  else if(k==='al')rtAlign(b.dataset.a);
  else if(k==='nl'){const el=rtF,v=el.value,s=el.selectionStart;rtSet(v.slice(0,s)+'\n'+v.slice(el.selectionEnd),s+1,s+1)}
  else if(k==='clr')rtClear();
  else if(k==='pv'){rtShowPv=!rtShowPv;ls.set('pt-rtpv',rtShowPv);rtPreview();rtF.focus()}
});
$('#rtSize').addEventListener('change',e=>{const n=e.target.value;e.target.value='';if(rtF){rtF.focus();rtSize(n)}});
document.addEventListener('keydown',e=>{
  if(e.target!==rtF||!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase();
  if(k==='b'){e.preventDefault();rtWrap('**','**','chữ đậm')}else if(k==='i'){e.preventDefault();rtWrap('*','*','chữ nghiêng')}else if(k==='u'){e.preventDefault();rtWrap('__','__','chữ gạch chân')}
});
