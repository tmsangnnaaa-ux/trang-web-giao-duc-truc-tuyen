/* ---------- progress & personalisation ---------- */
const LV=p=>p>=.8?['Vững','']:p>=.5?['Đang tiến bộ','']:['Cần ôn','r'];
const pk=(eid,qid)=>eid+'__'+qid;
function stats(doc){
  const ex=doc?.exams||{},tl=[],tags={},wrong=[];let done=0,sum=0;
  for(const [eid,sub] of Object.entries(ex)){
    const e=exById(eid);if(!sub||!e)continue;done++;
    const sc=score(e,sub);sum+=sc.ten;
    (sub.prev||[]).forEach(p=>tl.push({at:p.at,ten:p.ten,t:e.title,old:1}));
    tl.push({at:sub.at,ten:sc.ten,t:e.title});
    (e.qs||[]).forEach(q=>{const r=sc.per[q.id];if(r==null)return;const tg=String(q.tag||'').trim()||e.subject||'Chung',p=+q.points||1;
      const T=tags[tg]||(tags[tg]={got:0,max:0,n:0,bad:0});T.got+=r*p;T.max+=p;T.n++;
      if(r<1){T.bad++;wrong.push({eid,qid:q.id,tag:tg,show:e.showKey!==false,fixed:!!doc.practice?.[pk(eid,q.id)]?.ok})}});
  }
  tl.sort((a,b)=>a.at-b.at);
  const tagList=Object.entries(tags).map(([k,v])=>({k,...v,pct:v.max?v.got/v.max:0})).sort((a,b)=>a.pct-b.pct);
  return{tl,tagList,wrong,done,avg:done?sum/done:0,trend:tl.length>1?tl.at(-1).ten-tl.at(-2).ten:null,fixed:wrong.filter(w=>w.fixed).length};
}
const trendTxt=t=>t==null?'':t>0?`<span class="ok">↑ ${num(t)}</span>`:t<0?`<span class="no">↓ ${num(-t)}</span>`:'<span class="muted">→ giữ nguyên</span>';
function planHTML(p){
  if(!p)return '';
  return `<div class="ai" style="background:var(--bluesoft);border-color:var(--blue)">
    ${p.tong_quan?`<p style="margin:0 0 8px">${esc(p.tong_quan)}</p>`:''}
    ${(p.diem_manh||[]).length?`<div class="lbl">Điểm mạnh</div><ul>${p.diem_manh.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
    ${(p.can_cai_thien||[]).length?`<div class="lbl">Cần cải thiện</div><ul>${p.can_cai_thien.map(x=>`<li><b>${esc(x.chu_de)}</b>: ${esc(x.ly_do)}${x.hoat_dong?` — <i>${esc(x.hoat_dong)}</i>`:''}</li>`).join('')}</ul>`:''}
    ${(p.ke_hoach||[]).length?`<div class="lbl">Kế hoạch 7 ngày</div><div class="steps">${p.ke_hoach.map(x=>`<div class="step"><b>${esc(x.ngay)}</b><span>${esc(x.viec)}</span></div>`).join('')}</div>`:''}
    ${p.dong_vien?`<p class="pen" style="margin:10px 0 0">${esc(p.dong_vien)}</p>`:''}
    <div class="small muted" style="margin-top:6px">Lập lúc ${fmtT(p.at)} · gợi ý của AI, thầy cô có thể điều chỉnh.</div></div>`;
}
function vProgress(doc,uid,teacher){
  const st=stats(doc),open=S.exams.filter(e=>e.open&&!doc?.exams?.[e.id]);
  const head=teacher?`<div class="row" style="justify-content:space-between"><button class="btn ghost" data-act="stuBack">← Danh sách học sinh</button></div>`:'';
  if(!doc||!st.done){app.innerHTML=head+`<div class="sec"><h2>${teacher?esc(doc?.name||'Học sinh'):'Tiến bộ của em'}</h2></div><div class="empty">${teacher?'Học sinh này chưa có bài thi nào được chấm.':'Em chưa nộp bài nào. Hãy làm một đề ở thẻ <b>Làm bài</b> — kết quả, điểm mạnh, điểm yếu và lộ trình ôn tập của em sẽ hiện ở đây.'}</div>${vocabSec(doc,teacher)}`;return}
  const goal=+doc.goal||0,left=st.wrong.filter(w=>w.show&&!w.fixed);
  const tips=[];
  st.tagList.filter(t=>t.pct<.8).slice(0,3).forEach(t=>tips.push(`Ôn lại <b>${esc(t.k)}</b>: đạt ${Math.round(t.pct*100)}%, sai ${t.bad}/${t.n} câu. ${left.some(w=>w.tag===t.k)&&!teacher?`<button class="btn ghost sm" data-act="prac" data-tag="${esc(t.k)}">Luyện lại chủ đề này</button>`:''} ${thLink(t.k)}`));
  if(!teacher)vVisible().forEach(v=>{const c=countStates(v);if(c.due)tips.push(`Có <b>${c.due} từ</b> đến hạn ôn trong bộ “${esc(v.title)}”. <button class="btn ghost sm" data-act="vOpen" data-id="${esc(v.id)}" data-m="fc">Ôn ngay</button>`)});
  if(goal&&st.avg<goal)tips.push(`Còn cách mục tiêu <b>${num(goal)}</b> điểm khoảng <b>${num(Math.round((goal-st.avg)*10)/10)}</b> điểm — tập trung vào chủ đề yếu nhất trước.`);
  if(goal&&st.avg>=goal)tips.push(`Đã đạt mục tiêu ${num(goal)} điểm. ${teacher?'':'Em có thể nâng mục tiêu lên!'}`);
  open.slice(0,3).forEach(e=>tips.push(`Đề chưa làm: <b>${esc(e.title)}</b> ${teacher?'':`<button class="btn ghost sm" data-act="take" data-id="${esc(e.id)}">Làm ngay</button>`}`));
  if(!tips.length)tips.push('Mọi chủ đề đều đạt mức vững. Tiếp tục giữ phong độ!');
  const hist=st.tl.slice(-12);
  app.innerHTML=head+`
  <div class="sec"><h2>${teacher?esc(doc.name||'(không tên)')+(doc.cls?' · '+esc(doc.cls):''):'Tiến bộ của em'}</h2>${!teacher&&left.length?`<button class="btn red" data-act="prac">Luyện lại câu sai (${left.length})</button>`:''}</div>
  <div class="stats">
    <div class="stat"><b>${st.done}</b>đề đã làm</div>
    <div class="stat"><b>${num(Math.round(st.avg*10)/10)}</b>điểm trung bình</div>
    <div class="stat"><b>${num(st.tl.at(-1).ten)}</b>lần gần nhất ${trendTxt(st.trend)}</div>
    <div class="stat"><b>${st.fixed}/${st.wrong.length}</b>câu sai đã luyện lại đúng</div>
    <div class="stat r">${teacher?`<b>${goal?num(goal):'–'}</b>mục tiêu của em`:`<label><span class="lbl">Mục tiêu điểm</span><input id="goalIn" type="number" min="1" max="10" step="0.5" value="${goal||''}" placeholder="vd. 8"></label>`}</div>
  </div>
  <h3 style="margin:22px 0 4px">Điểm qua các lần làm bài</h3><p class="small muted" style="margin:0 0 6px">${hist.length} lần gần nhất${goal?' · vạch đỏ là mục tiêu':''}</p>
  <div class="cols">${goal?`<div class="goal" style="bottom:calc(${goal*10}% * .82 + 34px)"></div>`:''}${hist.map(h=>`<div class="col" title="${esc(h.t)}"><span class="v">${num(h.ten)}</span><i style="height:${Math.max(2,h.ten*10)*.82}%;${h.ten<5?'background:var(--red)':h.old?'opacity:.55':''}"></i><span class="d">${new Date(h.at).toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'})}</span></div>`).join('')}</div>
  <h3 style="margin:22px 0 4px">Mức thành thạo theo chủ đề</h3><p class="small muted" style="margin:0 0 8px">Tính trên lần làm gần nhất của mỗi đề. Dưới 50%: cần ôn · 50–79%: đang tiến bộ · từ 80%: vững.</p>
  ${st.tagList.map(t=>{const [l,c]=LV(t.pct);return `<div class="hbar mast ${c?'lo':''}"><span style="background:none">${esc(t.k)}</span><span><i style="width:${Math.round(t.pct*100)}%"></i></span><b>${Math.round(t.pct*100)}%</b><span class="tag ${c}">${l}</span></div>`}).join('')}
  <h3 style="margin:22px 0 8px">${teacher?'Gợi ý cho học sinh':'Gợi ý cho em'}</h3>
  <div class="card"><ul style="margin:0;padding-left:20px;display:grid;gap:8px">${tips.map(t=>`<li>${t}</li>`).join('')}</ul></div>
  ${doc.tnote&&!teacher?`<p class="pen" style="margin:16px 0 0">Lời dặn của thầy cô: ${esc(doc.tnote)}</p>`:''}
  ${teacher?`<label style="margin-top:16px"><div class="lbl">Lời dặn riêng cho học sinh (em sẽ thấy ở trang Tiến bộ)</div><textarea id="tnote" class="pen" rows="2">${esc(doc.tnote||'')}</textarea></label><div class="row end" style="margin-top:8px"><button class="btn sm" data-act="saveTnote" data-u="${esc(uid)}">Lưu lời dặn</button></div>`:''}
  <div class="sec"><h3>Lộ trình học cá nhân</h3>${sample?`<button class="btn ghost sm" data-act="plan" data-u="${esc(uid)}" id="planBtn">${doc.plan?'Cập nhật lộ trình':'AI lập lộ trình học'}</button>`:''}</div>
  <div id="planBox">${doc.plan?planHTML(doc.plan):`<p class="muted small">${sample?'Bấm nút để AI phân tích kết quả và lập kế hoạch ôn tập 7 ngày.':'Chưa có lộ trình.'}</p>`}</div>
  ${vocabSec(doc,teacher)}
  <h3 style="margin:22px 0 8px">Lịch sử làm bài</h3>
  <table class="t stack"><thead><tr><th>Đề</th><th>Ngày</th><th>Điểm</th><th>Ghi chú</th></tr></thead><tbody>${st.tl.slice().reverse().map(h=>`<tr><td>${esc(h.t)}</td><td>${fmtT(h.at)}</td><td><span class="pen">${num(h.ten)}</span></td><td class="small muted">${h.old?'lần làm trước':'lần mới nhất'}</td></tr>`).join('')}</tbody></table>`;
}
async function makePlan(uid){
  const doc=uid===S.uid&&!S.teacher?S.mine:(S.subs.find(s=>s.id===uid)||(uid===S.uid?S.mine:null));if(!doc||!sample)return;
  const st=stats(doc),btn=$('#planBtn'),box=$('#planBox');if(btn)btn.disabled=true;if(box)box.innerHTML='<div class="ai muted">AI đang phân tích kết quả học tập…</div>';
  const wrongTxt=st.wrong.slice(0,15).map(w=>{const e=exById(w.eid),q=e.qs.find(x=>x.id===w.qid);return `- [${w.tag}] ${q.text.slice(0,160)} | học sinh: ${ansText(q,doc.exams[w.eid].ans?.[w.qid]).slice(0,120)} | đáp án: ${keyText(q).slice(0,120)}`}).join('\n');
  const prompt=`Bạn là giáo viên chủ nhiệm giàu kinh nghiệm và chuyên gia giáo dục cá nhân hoá. Dựa trên dữ liệu học tập dưới đây, hãy lập lộ trình ôn tập cá nhân cho một học sinh phổ thông Việt Nam. Viết tiếng Việt, xưng "em", cụ thể, khả thi, khích lệ.
Số đề đã làm: ${st.done}. Điểm trung bình: ${num(st.avg)}/10. Mục tiêu: ${doc.goal?doc.goal+'/10':'chưa đặt'}.
Điểm theo thời gian: ${st.tl.map(h=>num(h.ten)).join(', ')}.
Mức thành thạo theo chủ đề: ${st.tagList.map(t=>`${t.k}: ${Math.round(t.pct*100)}% (sai ${t.bad}/${t.n})`).join('; ')}.
Một số câu làm sai:
${wrongTxt||'(không có)'}

Chỉ trả về JSON: {"tong_quan":"2-3 câu nhận định chung","diem_manh":["..."],"can_cai_thien":[{"chu_de":"...","ly_do":"lỗi điển hình em hay mắc","hoat_dong":"việc cụ thể nên làm"}],"ke_hoach":[{"ngay":"Ngày 1","viec":"việc cụ thể 20-30 phút"}] (đúng 7 ngày),"dong_vien":"một câu động viên ngắn"}`;
  try{
    const r=await sample.json(prompt,{modelTier:'default'});
    const plan={tong_quan:String(r?.tong_quan||''),diem_manh:(r?.diem_manh||[]).map(String),can_cai_thien:(r?.can_cai_thien||[]).map(x=>({chu_de:String(x?.chu_de||''),ly_do:String(x?.ly_do||''),hoat_dong:String(x?.hoat_dong||'')})),ke_hoach:(r?.ke_hoach||[]).map(x=>({ngay:String(x?.ngay||''),viec:String(x?.viec||'')})),dong_vien:String(r?.dong_vien||''),at:Date.now()};
    if(box)box.innerHTML=planHTML(plan);
    try{await db.doc('subs/'+uid).update({plan});toast('Đã lưu lộ trình học.')}catch(e){toast('Lộ trình chưa lưu được.')}
  }catch(e){if(box)box.innerHTML=`<div class="ai">${e?.code==='rate_limited'?'AI đang bận, thử lại sau ít phút.':'AI chưa lập được lộ trình, hãy thử lại.'}</div>`}
  if(btn)btn.disabled=false;
}
/* practice wrong answers */
function startPrac(tag){
  const st=stats(S.mine);let items=st.wrong.filter(w=>w.show&&!w.fixed&&(!tag||w.tag===tag));
  if(!items.length){toast('Không còn câu sai nào cần luyện.');return}
  items=items.sort(()=>Math.random()-.5).slice(0,20);
  S.prac={items,i:0,res:[],tag:tag||''};S.ans={};S.view='student';S.sv={mode:'practice',eid:items[0].eid};render();scrollTo(0,0);
}
function vPractice(){
  const P=S.prac;if(!P){S.sv={mode:'list'};return vList()}
  const it=P.items[P.i];
  if(!it){const ok=P.res.filter(r=>r===1).length;app.innerHTML=`<div class="sheet" style="text-align:center"><div class="big">${ok}/${P.items.length}</div><h2>Hoàn thành lượt luyện tập</h2><p class="muted">${ok===P.items.length?'Xuất sắc! Em đã sửa được tất cả các câu.':'Những câu còn sai sẽ xuất hiện ở lượt luyện sau.'}</p><div class="row" style="justify-content:center"><button class="btn" data-act="toProg">Xem tiến bộ của em</button><button class="btn ghost" data-act="prac">Luyện lượt mới</button></div></div>`;return}
  const ex=exById(it.eid),q=ex?.qs.find(x=>x.id===it.qid);if(!q){P.i++;return vPractice()}
  S.sv.eid=it.eid;const r=P.res[P.i],checked=P.res.length>P.i;
  app.innerHTML=`<div class="bar"><div><h3>Luyện lại câu sai${P.tag?' · '+esc(P.tag):''}</h3><div class="muted small">Câu ${P.i+1}/${P.items.length} · ${esc(it.tag)} · từ đề “${esc(ex.title)}”</div></div><button class="btn ghost" data-act="pracQuit">Dừng luyện</button></div>
  <div class="sheet">${(()=>{const ps=(ex.passages||[]).find(x=>x.id===q.pid);return ps?`<details class="psg" open><summary><b>Bài đọc</b>${ps.title?': '+inl(ps.title):''}</summary>${String(ps.text||'').split(/\n+/).map(x=>`<p>${rich(x)}</p>`).join('')}</details>`:''})()}${q.sec?`<div class="sech">${rich(q.sec)}</div>`:''}${qTake(q,P.i)}
  ${checked?`<div class="q">${r==null?'<span class="mark muted">?</span>':r>=1?'<span class="mark ok">✓</span>':'<span class="mark no">✗</span>'}
    <div class="pen" style="${r>=1?'color:var(--blue)':''}">${r==null?'Câu tự luận — so với đáp án mẫu hoặc nhờ AI chữa.':r>=1?'Chính xác! Em đã sửa được câu này.':'Chưa đúng, xem đáp án và giải thích nhé.'}</div>
    <div class="key"><div class="lbl">Đáp án</div>${esc(keyText(q))}</div>${q.exp?`<div class="exp"><b>Giải thích:</b> ${rich(q.exp)}</div>`:''}
    ${sample&&(r==null||r<1||q.type==='short')?`<button class="btn ghost sm" data-act="ai" data-ex="${esc(ex.id)}" data-q="${esc(q.id)}" data-who="prac">AI chữa bài cho em</button>`:''}<div id="ai-${esc(ex.id+':'+q.id+':prac')}"></div></div>`:''}
  </div>
  <div class="row end" style="margin-top:16px">${checked?`<button class="btn" data-act="pracNext">${P.i+1<P.items.length?'Câu tiếp theo →':'Xem kết quả'}</button>`:'<button class="btn red" data-act="pracCheck">Kiểm tra</button>'}</div>`;
  if(checked)app.querySelectorAll('.sheet input,.sheet textarea').forEach(x=>x.disabled=true);
}
async function pracCheck(){
  const P=S.prac,it=P.items[P.i],q=exById(it.eid)?.qs.find(x=>x.id===it.qid);if(!q)return;
  const r=auto(q,S.ans[q.id]);P.res[P.i]=r;vPractice();
  if(r==null||!db||!S.uid)return;
  const k=pk(it.eid,it.qid),old=S.mine?.practice?.[k];
  try{await db.doc('subs/'+S.uid).update({practice:{[k]:{ok:r>=1,n:(old?.n||0)+1,at:Date.now()}}})}catch(e){}
}
/* teacher: students */
function vStudents(){
  if(S.stu){const d=S.subs.find(s=>s.id===S.stu);return vProgress(d,S.stu,true)}
  const all=S.subs.map(s=>({id:s.id,doc:s,st:stats(s)})).filter(x=>x.st.done||x.doc.vsum);
  const classes=[...new Set(all.map(x=>x.doc.cls||''))].sort();
  const list=all.filter(x=>!S.cls||(x.doc.cls||'')===S.cls).sort((a,b)=>(a.doc.name||'').localeCompare(b.doc.name||'','vi'));
  const agg={};list.forEach(x=>x.st.tagList.forEach(t=>{const A=agg[t.k]||(agg[t.k]={got:0,max:0});A.got+=t.got;A.max+=t.max}));
  const aggL=Object.entries(agg).map(([k,v])=>({k,pct:v.max?v.got/v.max:0})).sort((a,b)=>a.pct-b.pct);
  const flag=x=>x.st.done&&(x.st.avg<5||(x.st.trend!=null&&x.st.trend<=-1.5));
  app.innerHTML=`<div class="sec"><h2>Hồ sơ học tập</h2>${classes.length>1?`<label style="width:min(100%,220px)"><span class="lbl">Lớp</span><select id="clsSel"><option value="">Tất cả các lớp</option>${classes.map(c=>`<option ${c===S.cls?'selected':''} value="${esc(c)}">${esc(c||'(không ghi lớp)')}</option>`).join('')}</select></label>`:''}</div>
  ${list.length?`<div class="stats"><div class="stat"><b>${list.length}</b>học sinh có bài</div><div class="stat"><b>${num(Math.round(list.reduce((s,x)=>s+x.st.avg,0)/list.length*10)/10)}</b>điểm trung bình lớp</div><div class="stat r"><b>${list.filter(flag).length}</b>em cần quan tâm</div></div>
  <h3 style="margin:18px 0 6px">Thành thạo theo chủ đề — cả lớp</h3>
  ${aggL.map(t=>{const [l,c]=LV(t.pct);return `<div class="hbar mast ${c?'lo':''}"><span style="background:none">${esc(t.k)}</span><span><i style="width:${Math.round(t.pct*100)}%"></i></span><b>${Math.round(t.pct*100)}%</b><span class="tag ${c}">${l}</span></div>`}).join('')}
  <div class="sec"><h3>Từng học sinh</h3><span class="small muted">“Cần quan tâm”: điểm TB dưới 5 hoặc vừa giảm từ 1,5 điểm</span></div>
  <table class="t stack"><thead><tr><th>Học sinh</th><th>Lớp</th><th>Số đề</th><th>Điểm TB</th><th>Xu hướng</th><th>Chủ đề yếu nhất</th><th>Từ vựng đã nhớ</th><th></th></tr></thead><tbody>
  ${list.map(x=>`<tr><td><b>${esc(x.doc.name||'(không tên)')}</b> ${flag(x)?'<span class="tag r">Cần quan tâm</span>':''}</td><td>${esc(x.doc.cls||'')}</td><td>${x.st.done}</td><td>${x.st.done?`<span class="pen">${num(Math.round(x.st.avg*10)/10)}</span>`:'–'}</td><td>${trendTxt(x.st.trend)||'–'}</td><td>${x.st.tagList[0]&&x.st.tagList[0].pct<.8?esc(x.st.tagList[0].k)+' ('+Math.round(x.st.tagList[0].pct*100)+'%)':'–'}</td><td>${(()=>{const v=Object.values(x.doc.vsum||{});return v.length?v.reduce((a,b)=>a+(b.m||0),0)+'/'+v.reduce((a,b)=>a+(b.t||0),0):'–'})()}</td><td><button class="btn sm" data-act="stu" data-u="${esc(x.id)}">Xem hồ sơ</button></td></tr>`).join('')}
  </tbody></table>`:'<div class="empty">Chưa có học sinh nào nộp bài.</div>'}`;
}

function vocabSec(doc,teacher){
  const sets=S.vocab.filter(v=>doc?.vsum?.[v.id]);if(!sets.length)return teacher?'':(vVisible().length?`<h3 style="margin:22px 0 8px">Từ vựng</h3><p class="muted">Em chưa học bộ từ nào. <button class="btn ghost sm" data-act="tab" data-v="vocab">Học từ vựng</button></p>`:'');
  return `<h3 style="margin:22px 0 8px">Từ vựng</h3>${sets.map(v=>{const x=doc.vsum[v.id],t=x.t||1;return `<div class="hbar mast"><span style="background:none">${esc(v.title)}</span><span><i style="width:${Math.round((x.m||0)/t*100)}%"></i></span><b>${x.m||0}/${x.t||0}</b><span class="tag">${x.last!=null?'test '+x.last+'%':'chưa test'}</span></div>`}).join('')}`;
}
ACT.tab=b=>{S.view=b.dataset.v;render();scrollTo(0,0)};
