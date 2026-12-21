/* ---------- AI checks the answer key of every exam in the bank ----------
   Runs by itself for the teacher on any exam that has not been checked yet (new imports, old exams),
   and on demand from "Soạn đề". Claude solves each question without seeing the stored key, then
   aiApply() (exams.js) fills missing keys, corrects wrong ones (old key kept, one click to restore)
   and writes an explanation for every question. */
async function aiCheckAll(force){
  if(!S.teacher||!sample||!db||aiCheckAll.on)return;
  const list=S.exams.filter(e=>(force||!e.aiChecked)&&(e.qs||[]).length&&!(S.edit&&S.edit.id===e.id));
  if(!list.length){if(force)toast('Không có đề nào cần kiểm tra.');return}
  aiCheckAll.on=true;S.aiRun={i:0,n:list.length,title:'',k:0,m:0};softRender();
  const tot={ex:0,fixed:0,filled:0,doubt:0,done:0,fixedIn:[]};
  try{
    for(const [i,e] of list.entries()){
      S.aiRun={i:i+1,n:list.length,title:e.title||'',k:0,m:(e.qs||[]).length};
      const E=JSON.parse(JSON.stringify(e));E.qs=(E.qs||[]).map(clean);E.passages=E.passages||[];
      const say=(k,n)=>{S.aiRun.k=k;S.aiRun.m=n;note(`AI đang giải & kiểm tra đáp án · đề ${i+1}/${list.length} “${String(e.title||'').slice(0,60)}” · ${k}/${n} câu…`);const p=$('#aiRunTxt');if(p)p.textContent=`Đề ${i+1}/${list.length}: ${e.title||''} · ${k}/${n} câu`};
      say(0,E.qs.length);
      const r=await aiSolveExam(E,say);
      await db.doc('exams/'+e.id).update({qs:E.qs.map(clean),aiChecked:Date.now()});
      tot.ex++;tot.fixed+=r.fixed;tot.filled+=r.filled;tot.doubt+=r.doubt;tot.done+=r.done;if(r.fixed||r.doubt)tot.fixedIn.push(`${e.title} (${r.fixed?r.fixed+' sửa':''}${r.fixed&&r.doubt?', ':''}${r.doubt?r.doubt+' nghi ngờ':''})`);
    }
    S.aiReport={at:Date.now(),...tot};ls.set('pt-aireport',S.aiReport);
    toast(`AI đã kiểm tra ${tot.ex} đề: sửa ${tot.fixed} đáp án, điền ${tot.filled}, ${tot.doubt} câu cần xem lại.`);
  }catch(err){toast(err?.code==='rate_limited'?'AI đang bận — sẽ thử lại sau.':err?.code==='not_granted'?'Chưa cho phép dùng AI trên trang này.':'AI chưa kiểm tra xong, bấm “AI kiểm tra lại tất cả đề” để làm tiếp.')}
  finally{aiCheckAll.on=false;S.aiRun=null;note('');softRender()}
}
// proactive: once per visit, as soon as the teacher's bank and AI are ready
setInterval(()=>{if(!aiCheckAll.auto&&S.teacher&&sample&&db&&S.loaded&&S.exams.some(e=>!e.aiChecked&&(e.qs||[]).length)){aiCheckAll.auto=true;aiCheckAll(false)}},4000);
S.aiReport=ls.get('pt-aireport',null);

function aiCard(){
  if(!S.teacher)return '';
  const flagged=S.exams.map(e=>({e,n:(e.qs||[]).filter(q=>q.aiFix||q.aiDoubt).length})).filter(x=>x.n);
  const unchecked=S.exams.filter(e=>!e.aiChecked&&(e.qs||[]).length).length,R=S.aiReport;
  return `<div class="card aicard"><div class="row" style="justify-content:space-between"><b>AI giải &amp; kiểm tra đáp án</b>${sample?`<button class="btn sm" data-act="aiCheckAll" ${S.aiRun?'disabled':''}>${S.aiRun?'AI đang kiểm tra…':'AI kiểm tra lại tất cả đề'}</button>`:''}</div>
  <p class="small muted" style="margin:6px 0 0">AI tự giải từng câu (không nhìn đáp án đang lưu), điền đáp án còn thiếu, sửa đáp án sai và ghi lời giải cho mọi câu. Đề mới nhập được kiểm tra tự động. Câu bị sửa có nhãn đỏ trong Soạn đề, bấm một lần để giữ lại đáp án cũ.</p>
  ${S.aiRun?`<p class="small" id="aiRunTxt" style="margin:8px 0 0;color:var(--blue)">Đề ${S.aiRun.i}/${S.aiRun.n}: ${esc(S.aiRun.title)} · ${S.aiRun.k}/${S.aiRun.m} câu</p>`:''}
  ${!sample?'<p class="small no" style="margin:8px 0 0">Cần đăng nhập Claude để dùng AI.</p>':''}
  ${unchecked&&!S.aiRun?`<p class="small" style="margin:8px 0 0">${unchecked} đề chưa được AI kiểm tra.</p>`:''}
  ${R?`<p class="small" style="margin:8px 0 0">Lần gần nhất (${fmtT(R.at)}): ${R.ex} đề · sửa ${R.fixed} đáp án · điền ${R.filled} · ${R.doubt} câu cần xem lại.</p>`:''}
  ${flagged.length?`<div class="small" style="margin-top:8px"><b>Đề có câu AI đã sửa / nghi ngờ:</b> ${flagged.map(x=>`<button class="linkbtn" data-act="edit" data-id="${esc(x.e.id)}">${esc(x.e.title||'Đề')}</button> <span class="tag r">${x.n}</span>`).join(' · ')}</div>`:''}
  </div>`;
}
{const _v=vExList;vExList=function(){_v();const d=app.querySelector('.cdest');if(d)d.insertAdjacentHTML('beforebegin',aiCard())}}
{const _b=bankCard;bankCard=function(e,p){const h=_b(e,p);if(!S.teacher)return h;const n=(e.qs||[]).filter(q=>q.aiFix||q.aiDoubt).length;
  const tag=n?`<span class="tag r">AI sửa / nghi ngờ ${n} câu</span>`:e.aiChecked?'<span class="tag">AI đã kiểm tra đáp án</span>':'';return tag?h.replace('<div class="row">','<div class="row">'+tag):h}}

Object.assign(ACT,{
  aiCheckAll:()=>aiCheckAll(true),
  aiRevert:b=>{const q=S.edit?.qs[+b.dataset.qi];if(!q)return;const o=String(q.aiOld||''),aiChoice=aiKeyStr(q);
    if(q.type==='mc'){const k=L.indexOf(o.charAt(0));if(k>=0)q.key=k}
    else if(q.type==='tf'){[...o].forEach((c,i)=>{if(q.items[i])q.items[i].a=c==='Đ'})}
    q.aiDoubt=aiChoice;q.aiFix=false;q.aiKey=false;q.aiOld='';
    toast('Đã giữ đáp án cũ. Nhớ kiểm tra lại lời giải của câu này.');rerenderQs()},
});
