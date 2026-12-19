/* ---------- phone & desktop helpers: bottom sheet, question palette, passage viewer ---------- */
function bsOpen(kind,title,html){S.bs=kind;$('#bsTitle').textContent=title;$('#bsBody').innerHTML=html;const d=$('#sheetDlg');d.hidden=false;document.body.classList.add('bs-on');d.querySelector('.x').focus({preventScroll:true})}
function bsClose(){S.bs=null;$('#sheetDlg').hidden=true;document.body.classList.remove('bs-on')}
$('#sheetDlg').addEventListener('click',e=>{if(e.target.id==='sheetDlg')bsClose()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheetDlg').hidden)bsClose()});
Object.assign(ACT,{
  bsClose:()=>bsClose(),
  qnav:()=>{const ex=exById(S.sv.eid);if(!ex)return;
    const done=q=>{const a=S.ans[q.id];return q.type==='tf'?a&&a.some(v=>v!=null):a!=null&&String(a).trim()!==''};
    const n=answered(ex),tot=ex.qs.length;
    const html=`<p class="small muted" style="margin:0 0 12px">Đã làm <b>${n}</b>/${tot} câu · bấm số câu để chuyển tới.</p>
      <div class="qgrid">${ex.qs.map((q,i)=>`<button class="qpal ${done(q)?'ok':''}" data-act="qgo" data-id="${esc(q.id)}" aria-label="Câu ${esc(qNo(q,i))}${done(q)?', đã làm':', chưa làm'}">${esc(qNo(q,i))}</button>`).join('')}</div>
      <div class="row small muted" style="margin-top:12px;gap:16px"><span><i class="qdot ok"></i>Đã làm</span><span><i class="qdot"></i>Chưa làm</span></div>
      ${n<tot?`<button class="btn ghost" style="width:100%;margin-top:14px" data-act="qgo" data-id="${esc((ex.qs.find(q=>!done(q))||{}).id||'')}">Tới câu chưa làm đầu tiên</button>`:''}`;
    if(S.bs==='qnav'&&!$('#sheetDlg').hidden){$('#bsBody').innerHTML=html;return}
    bsOpen('qnav','Danh sách câu',html)},
  qgo:b=>{bsClose();const el=document.getElementById('q-'+b.dataset.id);if(!el)return;const bar=$('.tbar');const y=el.getBoundingClientRect().top+scrollY-(bar?bar.offsetHeight:0)-12;scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1200)},
  psgShow:b=>{const ex=exById(S.sv.eid)||exById(S.resEx)||S.edit;const p=(ex?.passages||[]).find(x=>x.id===b.dataset.p);if(!p)return;
    bsOpen('psg',String(p.title||'Bài đọc').replace(/[*_]/g,''),`<div class="psg-in">${paras(p.text)}</div>`)},
});
{const _render=render;render=function(){if(!$('#sheetDlg').hidden&&!(S.view==='student'&&S.sv.mode==='take'))bsClose();const r=_render();tbarH();const on=$('nav#tabs button.on');if(on&&innerWidth<=720){const n=on.parentNode;n.scrollTo({left:on.offsetLeft-(n.clientWidth-on.offsetWidth)/2})}return r}}
function tbarH(){const b=$('.tbar');document.documentElement.style.setProperty('--tbarh',(b?b.offsetHeight:0)+'px')}
addEventListener('resize',tbarH);
