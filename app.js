'use strict';
const $=id=>document.getElementById(id);
const {subjects:subjects,chapters:chapters,questions:questions}=JSON.parse($('bank').textContent);
const ids=questions.map(q=>q.id), Q=Object.fromEntries(questions.map(q=>[q.id,q]));
const keys=Object.keys(chapters), subjectsKeys=Object.keys(subjects), bank={};
for(const k of keys)bank[k]=ids.filter(id=>Q[id].k===k);
const h=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const letter=i=>'ABCDE'[i], pct=(n,d)=>d?Math.round(100*n/d):0;
const has=(obj,k)=>Object.prototype.hasOwnProperty.call(obj,k);
const known=id=>typeof id==='string'&&has(Q,id);
const day=ms=>{const d=new Date(ms);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const today=()=>day(Date.now());
const dateText=m=>new Date(m).toLocaleDateString('zh-CN',{month:'short',day:'numeric'});
const label=k=>chapters[k].join(' ');
const type=q=>q.tf?'判断题':q.a.length>1?'多选题':'单选题';
const allPoints=new Set(questions.map(q=>q.p)).size;
const shuffle=a=>{const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const noteKey='yi-xiao-ti.course.3',legacyKeys=['yi-xiao-ti.course.2','yi-xiao-ti.course.1'];
const prefDefaults={dark:false,goal:20,font:0};
function blank(){return {version:3,pref:{...prefDefaults},history:[],fav:{},notes:{},rounds:{},active:keys[0]}}
function round(list,title='',order='order'){
 return {base:[...list],list:order==='shuffle'?shuffle(list):[...list],title,order,at:0,results:{},drafts:{}}
}
function migrateLegacy(o){
 if(!o||![1,2].includes(o.version)||!o.pref||!Array.isArray(o.history)||!o.fav||!o.notes||!o.rounds)throw Error('无效旧存档');
 const u=blank(),validMs=t=>Number.isSafeInteger(t)&&t>0&&t<1e14;
 const choices=(id,a)=>known(id)&&typeof a==='string'&&/^[A-E]{1,5}$/.test(a)&&a===[...new Set(a)].sort().join('')&&[...a].every(c=>c.charCodeAt(0)-65<Q[id].o.length)&&(Q[id].a.length>1||a.length===1);
 u.pref={goal:Number.isInteger(o.pref.goal)&&o.pref.goal>=1&&o.pref.goal<=500?o.pref.goal:20,dark:!!o.pref.dark,font:[0,1,2].includes(o.pref.font)?o.pref.font:0};
 u.history=o.history.filter(row=>Array.isArray(row)&&choices(row[0],row[1])&&validMs(row[2])).map(row=>row.slice(0,3));
 for(const [id,t] of Object.entries(o.fav||{}))if(known(id)&&validMs(t))u.fav[id]=t;
 for(const [id,n] of Object.entries(o.notes||{}))if(known(id)&&typeof n==='string'&&n.length<=3000)u.notes[id]=n;
 for(const [k,r] of Object.entries(o.rounds||{})){
  if(!r||!Array.isArray(r.list)||!['order','shuffle'].includes(r.order))continue;
  let base,list;
  const retained=[...new Set(r.list.filter(known))];
  if(keys.includes(k)){
   base=bank[k].slice();
   const previous=retained.filter(id=>Q[id].k===k);
   list=r.order==='order'?base.slice():[...previous,...shuffle(base.filter(id=>!previous.includes(id)))];
  }else if(['mix','review'].includes(k)){
   list=retained;
   base=[...new Set([...(Array.isArray(r.base)?r.base:[]).filter(id=>list.includes(id)),...list])];
  }
  if(!list?.length||!base?.length)continue;
  const rr=round(base,typeof r.title==='string'?r.title.slice(0,100):'');
  rr.order=r.order;rr.list=list;
  for(const tag of ['results','drafts'])for(const [id,a] of Object.entries(r[tag]||{}))if(list.includes(id)&&choices(id,a))rr[tag][id]=a;
  const previousId=r.list[r.at];
  rr.at=list.includes(previousId)?list.indexOf(previousId):Math.max(0,list.findIndex(id=>!rr.results[id]));
  u.rounds[k]=rr
 }
 u.active=keys.includes(o.active)||['mix','review'].includes(o.active)&&has(u.rounds,o.active)?o.active:keys[0];
 return u
}
function validateState(o){
 if([1,2].includes(o?.version))o=migrateLegacy(o);
 if(!o||o.version!==3||!o.pref||!Array.isArray(o.history)||!o.fav||!o.notes||!o.rounds)throw Error('无效备份');
 const u=blank(),validMs=t=>Number.isSafeInteger(t)&&t>0&&t<1e14;
 const choices=(id,a)=>known(id)&&typeof a==='string'&&/^[A-E]{1,5}$/.test(a)&&a===[...new Set(a)].sort().join('')&&[...a].every(c=>c.charCodeAt(0)-65<Q[id].o.length)&&(Q[id].a.length>1||a.length===1);
 if(!Number.isInteger(o.pref.goal)||o.pref.goal<1||o.pref.goal>500) throw Error();
 u.pref={goal:o.pref.goal,dark:!!o.pref.dark,font:[0,1,2].includes(o.pref.font)?o.pref.font:0};
 for(const row of o.history){
  if(!Array.isArray(row)||!choices(row[0],row[1])||!validMs(row[2]))throw Error();
  u.history.push(row.slice(0,3))
 }
 for(const [id,t] of Object.entries(o.fav)) {if(!known(id)||!validMs(t))throw Error();u.fav[id]=t}
 for(const [id,n] of Object.entries(o.notes)) {if(!known(id)||typeof n!=='string'||n.length>3000)throw Error();u.notes[id]=n}
 for(const [k,r] of Object.entries(o.rounds)){
  if(![...keys,'mix','review'].includes(k)||!Array.isArray(r.list)||!r.list.length||!r.list.every(known)||typeof r.title!=='string'||r.title.length>100||!['order','shuffle'].includes(r.order))throw Error();
  const set=new Set(r.list);
  if(set.size!==r.list.length||!Array.isArray(r.base)||r.base.length!==set.size||new Set(r.base).size!==set.size||!r.base.every(id=>set.has(id))||keys.includes(k)&&r.base.some(id=>Q[id].k!==k))throw Error();
  if(!Number.isInteger(r.at)||r.at<0||r.at>=r.list.length)throw Error();
  const rr=round(r.base,r.title);
  rr.list=r.list;rr.at=r.at;rr.order=r.order;
  // Keep the current question when a new release adds questions to a chapter.
  // Custom papers and review lists intentionally retain their original scope.
  if(keys.includes(k)&&r.base.join()!==bank[k].join()){
   rr.base=bank[k].slice();
   rr.list=r.order==='order'?rr.base.slice():[...r.list,...shuffle(rr.base.filter(id=>!set.has(id)))];
   rr.at=rr.list.indexOf(r.list[r.at])
  }
  for(const tag of ['results','drafts'])for(const [id,a] of Object.entries(r[tag])){
   if(!set.has(id)||!choices(id,a))throw Error();rr[tag][id]=a
  }
  u.rounds[k]=rr
 }
 if(!(keys.includes(o.active)||['mix','review'].includes(o.active)&&has(u.rounds,o.active)))throw Error();
 if(typeof o.epoch==='string'&&o.epoch.length<=80)u.epoch=o.epoch;
 u.active=o.active;
 return u
}
let db=blank(),saveProblem=false,protectedLoad=false,lastRaw=null,rescueRaw=null,noteOrigin='';
try{
 for(const key of [noteKey,...legacyKeys]){
  const raw=localStorage.getItem(key);
  if(raw===null)continue;
  rescueRaw=raw;
  db=validateState(JSON.parse(raw));
  lastRaw=key===noteKey?raw:JSON.stringify(db);
  if(key!==noteKey)localStorage.setItem(noteKey,lastRaw);
  rescueRaw=null;
  break
 }
}
catch{saveProblem=true;protectedLoad=true}
let page='practice',focusMode=false,study=false,toastTimer=0,modal='',dialog=$('dialog'),sview='',viewSub='',lookup='',pending=null,compose=null,prevFocus=null;
let progress={},daily={},latestDay=today(),listFilter='',listText='',listOrder='time',listTab='',lastBackup=null;
const indexByText=Object.fromEntries(questions.map(q=>[q.id,[q.id,q.t,q.p,subjects[q.k[0]],label(q.k),...(q.k[0]==='T'?['毛泽东思想和中国特色社会主义理论体系概论']:[]),...q.o,q.source,q.quote].join(' ').toLowerCase().replace(/\s/g,'')]));
function rebuild(){
 progress={};daily={};latestDay=today();
 for(const [id,a,t] of db.history){
  const v=progress[id]??={count:0,right:0,wrong:0};
  const ok=a===Q[id].a;
  v.count++;v.ok=ok;v.last=t;v.ans=a;v.right+=Number(ok);v.wrong+=Number(!ok);
  const dd=daily[day(t)]??={count:0,right:0};dd.count++;dd.right+=Number(ok)
 }
}
function current(){
 if(!db.rounds[db.active])db.rounds[db.active]=round(bank[db.active]);
 return db.rounds[db.active]
}
const activeId=()=>current().list[current().at];
const correctN=r=>Object.keys(r.results).filter(id=>Q[id].a===r.results[id]).length;
const answered=r=>Object.keys(r.results).length;
const wrong=id=>progress[id]?.ok===false;
const practiced=id=>!!progress[id];
// Each tab remembers the last state it observed. Apply only local edits to
// the latest saved state, inside one origin-wide lock when available.
const cloneState=o=>JSON.parse(JSON.stringify(o));
let baseState=cloneState(db),dirty=false,scheduled=null,replaceAll=false;
const freshRounds=new Set();
const stamp=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
function patchMap(out,base,local){
 for(const id of new Set([...Object.keys(base),...Object.keys(local)])){
  if(base[id]===local[id])continue;
  if(has(local,id))out[id]=local[id];else delete out[id]
 }
}
function mergeState(remote){
 const b=baseState;
 for(const part of ['notes','fav','pref'])patchMap(remote[part],b[part],db[part]);
 // History is append-only between explicit resets or imports.
 remote.history.push(...db.history.slice(b.history.length));
 remote.history.sort((a,b)=>a[2]-b[2]);
 for(const [k,r] of Object.entries(db.rounds)){
  const prev=b.rounds[k],other=remote.rounds[k];
  if(!other||freshRounds.has(k)){remote.rounds[k]=cloneState(r);continue}
  if(!keys.includes(k)&&r.base.join()!==other.base.join())continue;
  const oldId=other.list[other.at];
  if(prev && (prev.order!==r.order||prev.list.join()!==r.list.join())){
   other.order=r.order;other.list=r.list.slice()
  }
  const id=k===db.active||prev?.at!==r.at?r.list[r.at]:oldId;
  other.at=Math.max(0,other.list.indexOf(id));
  for(const tag of ['drafts','results'])patchMap(other[tag],prev?.[tag]||{},r[tag]);
  for(const id of Object.keys(other.results))delete other.drafts[id]
 }
 remote.active=db.active;
 return remote
}
function protect(raw){
 protectedLoad=true;rescueRaw=raw;saveProblem=true;render()
}
function adopt(remote,raw,reset){
 const active=db.active,roundHere=db.rounds[active];
 if(!reset&&roundHere){
  const target=remote.rounds[active];
  if(!target&&keys.includes(active))remote.rounds[active]=roundHere;
  if(remote.rounds[active]){
   remote.active=active;
   const pos=remote.rounds[active].list.indexOf(roundHere.list[roundHere.at]);
   if(pos>=0)remote.rounds[active].at=pos
  }
 }
 db=remote;lastRaw=raw;baseState=cloneState(db);protectedLoad=saveProblem=dirty=replaceAll=false;
 freshRounds.clear();rescueRaw=null;
 if(reset){study=false;page='practice';closePop()}
 rebuild();render()
}
function reconcile(write){
 const raw=localStorage.getItem(noteKey);
 if(!write&&raw===lastRaw&&!protectedLoad)return;
 let next=db,changed=raw!==lastRaw||protectedLoad,conflict=null;
 if(changed&&!replaceAll){
  let remote;
  try{remote=raw===null?blank():validateState(JSON.parse(raw))}
  catch{protect(raw);return}
  const reset=raw===null||remote.epoch!==baseState.epoch;
  if(reset||!write){
   adopt(remote,raw,reset);
   toast(reset?'另一窗口已清空或恢复学习记录':'另一窗口的进度已更新');return
  }
  // The note may have changed after the editor closed but before the lock.
  for(const id of new Set([...Object.keys(baseState.notes),...Object.keys(db.notes)])){
   const before=baseState.notes[id],ours=db.notes[id],theirs=remote.notes[id];
   if(ours!==before&&theirs!==before&&ours!==theirs){
    conflict={id,text:ours||''};
    if(theirs===undefined)delete db.notes[id];else db.notes[id]=theirs;
    break
   }
  }
  next=mergeState(remote)
 }
 if(!write)return;
 const value=JSON.stringify(next);
 localStorage.setItem(noteKey,value);
 if(changed){
  adopt(next,value,false);
  if(conflict){
   note(conflict.id);$('noteText').value=conflict.text;
   dialog.querySelector('.muted').textContent='另一窗口也修改了这条笔记。已保存的内容为「'+(noteOrigin||'空')+'」。请合并后保存，或取消以保留另一窗口的版本。'
  }
 }
 else{
  lastRaw=value;baseState=JSON.parse(value);dirty=replaceAll=saveProblem=false;
  freshRounds.clear();document.body.classList.remove('unsaved')
 }
}
function failedSave(){saveProblem=true;document.body.classList.add('unsaved')}
function flushSave(){
 if(!dirty||protectedLoad)return;
 try{reconcile(true)}catch{failedSave()}
}
function save(replace=false){
 if(protectedLoad&&!replace){failedSave();return}
 if(replace){
  protectedLoad=false;rescueRaw=null;db.epoch=stamp();replaceAll=true;freshRounds.clear()
 }
 dirty=true;
 if(!navigator.locks){flushSave();return}
 if(!scheduled)scheduled=navigator.locks.request(noteKey,flushSave).catch(failedSave).finally(()=>{scheduled=null});
 return scheduled
}
function checkOtherTab(){
 if(dirty&&!protectedLoad)return;
 try{reconcile(false)}catch{failedSave()}
}
window.addEventListener('pagehide',flushSave);
window.addEventListener('pageshow',e=>{if(e.persisted)checkOtherTab()});
function toast(msg){
 const n=$('notice');n.textContent=msg;n.classList.add('visible');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove('visible'),2400)
}
function theme(){
 document.documentElement.dataset.theme=db.pref.dark?'dark':'light';
 document.documentElement.style.setProperty('--zoom',String(1+.12*db.pref.font));
 document.querySelector('meta[name=theme-color]').content=db.pref.dark?'#111827':'#f4f7fc';
 document.body.classList.toggle('focused',focusMode&&page==='practice');
 document.body.classList.toggle('unsaved',saveProblem)
}
function btn(action,text,icon='',cls='',value='',attr=''){
 return `<button type="button" class="${cls}" data-act="${action}" data-v="${h(value)}" ${attr}>${icon?ic(icon):''}${text}</button>`
}
function tool(action,icon,title,value='',cls=''){
 return btn(action,'',icon,'icon-btn '+cls,value,`title="${h(title)}" aria-label="${h(title)}"`)
}
function progressBar(n,d){return `<div class="bar"><i style="width:${Math.min(100,d?100*n/d:0)}%"></i></div>`}
const navLabels={practice:'刷题练习',wrong:'错题本',star:'我的收藏',stats:'学习统计'};
function nav(mobile=false){
 return Object.entries(navLabels).map(([k,t])=>btn('page',`<span>${mobile?['刷题','错题','收藏','统计'][Object.keys(navLabels).indexOf(k)]:t}</span>`,k,page===k?'active':'',k,page===k?'aria-current="page"':'')).join('')
}
function header(){
 $('head').innerHTML=`<div class="wrap head-inner"><button class="brand" data-act="page" data-v="practice">${art('logo')}医小题</button>
 <nav aria-label="主导航">${nav()}</nav><div class="head-actions">
 ${btn('search','<span>搜题</span><kbd>Ctrl K</kbd>','search','search-btn','','aria-label="搜索题目或考点"')}
 <span class="sep"></span>${tool('theme',db.pref.dark?'sun':'moon',db.pref.dark?'浅色模式':'深色模式')}${tool('settings','settings','学习设置')}</div></div>
 <div class="save-warning">${protectedLoad?(rescueRaw===null?'无法访问本地存储，请检查浏览器权限。':'存档读取失败，已停止自动保存。请在学习设置中导出原始存档。'):'无法自动保存，请在学习设置中导出进度备份。'}</div>`;
 $('bottom').innerHTML=nav(true)
}
function goalBox(){
 const n=daily[today()]?.count||0,g=db.pref.goal;
 return `<section class="goal ${n>=g?'reached':''}"><div class="goal-info ${String(n).length+String(g).length>=6?'large-goal':''}">
 <button data-act="goal" aria-label="调整今日目标">${n>=g?'今日达标':'今日目标'}${ic(n>=g?'ok':'pen',15)}</button>
 <div class="goal-count"><strong>${n}</strong><span>/</span> ${g} 题</div>${progressBar(n,g)}</div>${art('reader')}</section>`
}
const modeText={order:'顺序练习',shuffle:'随机练习',eye:'背题模式'};
function toolbar(){
 const r=current(),key=Q[activeId()].k,md=study?'eye':r.order;
 return `<div class="toolbar">
 <div class="crumb"><button class="subject" data-act="scope" title="切换科目和章节"><span class="symbol">${ic('book',21)}</span><b>${h(r.title||subjects[key[0]])}</b>${ic('down',16)}</button>
 <span class="slash">/</span><button class="chapter" data-act="scope" title="切换章节"><span>${h((r.title?subjects[key[0]]+' · ':'')+label(key))}</span>${ic('down',16)}</button></div>
 <div class="utilities">${btn('points','考点清单','layers','outline points-btn')}
 ${btn('mode',`<span>${modeText[md]}</span>${ic('down',15)}`,md,'outline mode-btn','','aria-label="练习模式" title="顺序、随机、背题或自选组卷"')}
 ${btn('focus',`<span>${focusMode?'退出专注':'专注模式'}</span>`,focusMode?'shrink':'focus','outline focus-btn','','aria-label="'+(focusMode?'退出专注':'专注模式')+'"')}
 </div></div>`
}
function answerMap(){
 const r=current(),n=answered(r),right=correctN(r);
 return `<section class="card sheet">
 <div class="between"><h3>${ic('grid',18)}答题卡</h3><span class="muted small">已答 <b>${n}</b> / ${r.list.length}</span></div>
 <div class="legend"><span><i class="dot green"></i>正确 ${right}</span><span><i class="dot red"></i>错误 ${n-right}</span><span><i class="dot"></i>未答 ${r.list.length-n}</span></div>
 <div class="map" role="group" aria-label="题号">${r.list.map((id,i)=>{
  const a=r.results[id],st=!a?'':a===Q[id].a?'good':'bad';
  return btn('jump',String(i+1),'','num '+st+(i===r.at?' now':'')+(db.fav[id]?' flagged':''),i,`aria-label="第 ${i+1} 题，${!a?'未答':st==='good'?'正确':'错误'}" ${i===r.at?'aria-current="step"':''}`)
 }).join('')}</div>
 ${btn('summary',n===r.list.length?'查看练习报告':'结束练习',n===r.list.length?'stats':'flag','finish wide')}</section>`
}
function solution(q,a){
 const match=a===q.a;
 return `<section class="solution ${study?'read':match?'yes':'no'}" id="feedback" aria-live="polite">
 <div class="verdict">${ic(study?'book':match?'ok':'warn',20)}<strong>${study?'参考答案':match?'回答正确':'回答错误'}</strong>
 ${!study?`<span>你的答案 <b>${a}</b></span>`:''}<span>${study?'':'正确答案 '}<b class="answer-key">${q.a}</b></span>
 </div>
 <div class="answer-text" aria-label="正确选项内容">${[...q.a].map(c=>`<div><b>${c}</b>${h(q.o[c.charCodeAt(0)-65])}</div>`).join('')}</div>
 <div class="why"><div class="explain-title">${ic('bulb',19)}答案解析</div>
 <p>${h(q.e)}</p><div class="sources"><button data-act="point" data-v="${h(q.p)}" title="查看同考点题目">${ic('layers',14)}${h(q.p)}</button><span>${h(q.r?q.r+' · ':'')}题号 ${h(q.id)}</span></div></div>
 ${q.quote?`<div class="source-text"><strong>对应资料原文</strong><blockquote>${h(q.quote).replaceAll('V̇A / Q̇','V̇<sub>A</sub> / Q̇')}</blockquote><small>${h(q.source)}</small></div>`:''} </section>`
}
function questionCard(){
 const r=current(),id=activeId(),q=Q[id],a=r.results[id],multi=q.a.length>1;
 const locked=study||!!a,chosen=study?'':a||r.drafts[id]||'',manual=!locked,last=r.at===r.list.length-1;
 const star=!!db.fav[id];
 const controls=`<div class="qcontrols">
 ${btn('note',`<span>${db.notes[id]?'已记笔记':'笔记'}</span>`,'note','text-btn '+(db.notes[id]?'has-note':''),id,'aria-label="笔记" title="笔记 (N)"')}
 <span class="sep"></span><button class="text-btn ${star?'starred':''}" data-act="star" data-v="${id}" title="收藏 (F)" aria-pressed="${star}" aria-label="${star?'取消收藏':'收藏'}">${ic('star',19,star)}<span>${star?'已收藏':'收藏'}</span></button>
 </div>`;
 const options=q.o.map((t,i)=>{
  const l=letter(i),is=chosen.includes(l),ok=q.a.includes(l),cl=locked?(ok?'good':is?'bad':''):is?'selected':'';
  return `<button class="option ${cl}" data-act="pick" data-v="${l}" aria-pressed="${is}" ${locked?'disabled':''}>
  <span class="letter">${l}</span><span>${h(t)}</span>${multi&&locked&&!study&&ok&&!is?'<span class="missed">漏选</span>':cl==='selected'?'<span class="selection-dot" aria-hidden="true"></span>':cl?ic(cl==='bad'?'close':'check',20):''}</button>`
 }).join('');
 const complete=answered(r)===r.list.length;
 const forward=!last?'下一题':study?'回到首题':complete?'查看报告':'检查未答';
 return `<section class="card quiz">
 <div class="between qtop"><div class="qmeta">
 <span class="type ${multi?'multi':''}">${type(q)}</span>${q.c?'<span class="type combo">综合</span>':''}
 <button class="counter" data-act="map" aria-label="打开答题卡"><strong>${r.at+1}</strong><span>/</span>${r.list.length}${ic('grid',15)}</button>
 </div>${controls}</div>
 <p class="swipe-tip">左滑下一题 · 右滑上一题</p>
 <h1 class="stem">${h(q.t)}</h1>
 <div class="options" role="group" aria-label="${type(q)}选项">${options}</div>
 ${locked?solution(q,a):''}
 ${db.notes[id]?`<button class="my-note" data-act="note" data-v="${id}"><strong>${ic('note',16)}我的笔记</strong><span>${h(db.notes[id])}</span></button>`:''}
 <div class="qfoot ${manual?'awaiting':''}">
 ${btn('prev','上一题','back','outline previous','',r.at===0?'disabled':'')}
 ${manual?btn('next',last?'检查':'跳过','','skip'):''}
 ${manual?btn('submit','提交答案','','primary forward','','aria-keyshortcuts="Space" title="提交答案（空格键）"'+(!chosen?' disabled':'')):btn('next',forward+ic(last&&complete&&!study?'stats':'next',18),'','primary forward')}
 </div></section>
 <div class="keyline">${ic('keyboard',17)}<span><kbd>A</kbd> – <kbd>${letter(q.o.length-1)}</kbd> 选择</span><span><kbd>空格</kbd> 提交</span><span><kbd>←</kbd> <kbd>→</kbd> 切题</span><span><kbd>F</kbd> 收藏</span></div>`
}
function practice(){
 return `${toolbar()}<div class="layout"><div class="left">${questionCard()}</div><aside>${goalBox()}${answerMap()}</aside></div>`
}

function libIds(){
 let arr=ids.filter(id=>listTab==='notes'?db.notes[id]:page==='wrong'?wrong(id):db.fav[id]);
 if(listFilter)arr=arr.filter(id=>id[0]===listFilter);
 if(listText)arr=matches(listText,arr);
 const stamp=id=>listTab==='notes'?progress[id]?.last||0:page==='wrong'?progress[id].last:db.fav[id];
 return arr.sort((a,b)=>(listOrder==='often'?(progress[b]?.wrong||0)-(progress[a]?.wrong||0):0)||stamp(b)-stamp(a))
}
function matches(txt,pool=ids){
 const key=txt.trim().toUpperCase();
 if(known(key))return pool.includes(key)?[key]:[];
 const ts=txt.toLowerCase().trim().split(/\s+/).filter(Boolean);
 return pool.filter(id=>ts.every(t=>indexByText[id].includes(t)||db.notes[id]?.toLowerCase().includes(t)))
}
function listCard(id,full=false){
 const q=Q[id],pr=progress[id],note=listTab==='notes'&&full;
 return `<article class="item ${full?'card':''}"><button class="preview" data-act="${full?'reviewOne':'openQ'}" data-v="${id}">
 <div class="item-meta"><b>${type(q)}</b><span>${h(subjects[id[0]])} · ${h(chapters[q.k][1])}</span></div>
 <div class="preview-text">${h(q.t)}</div>${note?`<small>${h(db.notes[id])}</small>`:''}
 <div class="item-info"><span>${h(q.p)}</span>${pr?`<span>${dateText(pr.last)} · ${pr.ok?'已答对':('答错 '+pr.wrong+' 次')}</span>`:'<span>未练习</span>'}</div>
 </button>${full?(note?tool('note','note','编辑笔记',id):page==='star'?tool('star','star','取消收藏',id,'starred'):tool('reviewOne','next','重练这道题',id)):ic('right',17)}</article>`
}
function empty(t,sub=''){
 return `<div class="empty">${art('reader')}<h3>${t}</h3><p>${sub}</p>${btn('page','去刷题'+ic('next'),'','primary','practice')}</div>`
}
function subjectButtons(value,action){
 return [''].concat(subjectsKeys).map(k=>btn(action,subjects[k]||'全部科目','',k===value?'sel':'',k)).join('')
}
function library(){
 const tt=page==='wrong'?'错题本':listTab==='notes'?'我的笔记':'我的收藏';
 const info=page==='wrong'?'只收录最近一次答错的题，重新答对后自动移出。':listTab==='notes'?'在答题页点击笔记，记录容易混淆的地方。':'点击题目旁的星标，就能在这里集中复习。';
 return `<div class="subpage library"><div class="between page-heading"><div><h1>${tt}</h1><p>${info}</p></div><div id="libStart"></div></div>
 <div class="filters"><div class="segments">${page==='star'?btn('libTab','收藏','star',listTab!=='notes'?'sel':'','fav')+btn('libTab','笔记','note',listTab==='notes'?'sel':'','notes'):btn('sort','最近答错','history',listOrder==='time'?'sel':'','time')+btn('sort','错误次数','chart',listOrder==='often'?'sel':'','often')}</div>
 <label class="find tiny">${ic('search')}<input id="libInput" type="search" value="${h(listText)}" placeholder="搜索题目、考点或笔记"></label></div>
 <div class="pills">${subjectButtons(listFilter,'libFilter')}</div>
 <div id="libRows"></div></div>`
}
let libCount=32,searchCount=35;
function fillLib(){
 const list=libIds();
 $('libStart').innerHTML=btn('reviewList',`${page==='wrong'?'重练错题':'开始练习'} · ${list.length} 题`,'practice','primary','',list.length?'':'disabled');
 $('libRows').innerHTML=list.length?`<div class="libgrid">${list.slice(0,libCount).map(id=>listCard(id,true)).join('')}</div>${list.length>libCount?btn('moreLib','加载更多','down','outline more-items'):''}`:`<div class="card">${empty(listText||listFilter?'没有符合条件的题目':page==='wrong'?'暂时没有错题':listTab==='notes'?'还没有笔记':'还没有收藏',listText||listFilter?'试试其他科目或关键词。':'')}</div>`
}
function stats(){
 const practicedIds=Object.keys(progress),total=db.history.length,nRight=Object.values(daily).reduce((s,d)=>s+d.right,0);
 const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const v=daily[day(d)];
 return {label:i===6?'今天':(d.getMonth()+1)+'/'+d.getDate(),n:v?.count||0,ok:v?.right||0}});
 const max=Math.max(...days.map(x=>x.n),1),errors=ids.filter(wrong),weak={};
 for(const id of errors)weak[Q[id].p]=(weak[Q[id].p]||0)+progress[id].wrong;
 const weakList=Object.entries(weak).sort((a,b)=>b[1]-a[1]).slice(0,6);
 return `<div class="subpage statistics"><div class="between page-heading"><div><h1>学习统计</h1><p>${subjectsKeys.length} 门科目 · ${keys.length} 个章节与专题 · ${allPoints} 个考点 · ${ids.length} 道精选题</p></div>
 ${btn('compose','自选组卷','layers','primary')}</div>
 <div class="nums">${[['累计练习',total,'题次','practice'],['答题正确率',total?pct(nRight,total)+'%':'—','','target'],['已练题目',practicedIds.length,' / '+ids.length,'book'],['练习天数',Object.keys(daily).length,'天','calendar']].map(([name,n,u,i])=>`<div class="card"><h4>${ic(i)}${name}</h4><b>${n}</b> <small>${u}</small></div>`).join('')}</div>
 <div class="statgrid"><section class="card stat-block"><div class="between"><h3>近 7 天练习量</h3><div class="legend"><span><i class="dot blue"></i>答对</span><span><i class="dot red"></i>答错</span></div></div>
 <div class="chart">${days.map(({label,n,ok})=>`<div class="col" title="${label}　答对 ${ok}，答错 ${n-ok}"><div><b>${n}</b><i style="height:${n?Math.max(n/max*100,2):1}%;background:${n?'var(--red)':'var(--line)'}"><em style="height:${n?100*ok/n:0}%"></em></i></div><span>${label}</span></div>`).join('')}</div></section>
 <section class="card stat-block"><div class="between"><h3>待巩固考点</h3>${btn('page','错题本'+ic('right',15),'','link','wrong')}</div>
 ${weakList.length?weakList.map(([t,n])=>btn('weak',`<span>${h(t)}</span><small>错 ${n} 次</small>${ic('right',16)}`,'','stat-row',t)).join(''):'<div class="stat-empty">'+art('reader')+'<span>暂无需要重练的考点</span></div>'}</section>
 <section class="card stat-block subjects"><div class="between"><h3>科目进度</h3><small>按已练的不重复题目统计</small></div>
 ${subjectsKeys.map(s=>{const list=ids.filter(id=>id[0]===s),n=list.filter(practiced).length;return `<button class="sub-progress" data-act="scope" data-v="${s}"><span>${subjects[s]}</span>${progressBar(n,list.length)}<span>${n} / ${list.length}</span><b>${pct(n,list.length)}%</b>${ic('right',17)}</button>`}).join('')}</section>
 </div><p class="explain-count">同一道题重练会计入练习次数和正确率。仅查看答案不计入统计。</p></div>`
}
function render(top=false){
 if(latestDay!==today())rebuild();
 theme();header();
 $('app').className='wrap '+page;
 $('app').innerHTML=page==='practice'?practice():page==='stats'?stats():library();
 if(['star','wrong'].includes(page))fillLib();
 document.title=navLabels[page]+' · 医小题';
 if(top)window.scrollTo(0,0);
 const now=document.querySelector('aside .num.now');
 if(now)now.parentElement.scrollTop=Math.max(0,now.offsetTop-now.parentElement.clientHeight/2+16)
}
function pop(name,title,body,cls='',footer='',preserve=false){
 const last=preserve?dialog.querySelector('.dialog-body')?.scrollTop:0;
 modal=name;
 if(!dialog.open)prevFocus=document.activeElement;
 dialog.className=cls;
 dialog.innerHTML=`<div class="dialog-head between"><h2 id="dialog-title">${title}</h2>${tool('close','close','关闭')}</div><div class="dialog-body">${body}</div>${footer?'<div class="dialog-foot">'+footer+'</div>':''}`;
 if(!dialog.open)dialog.showModal();
 document.body.classList.add('open');
 dialog.querySelector('.dialog-body').scrollTop=last||0
}
function closePop(){
 if(dialog.open)dialog.close();modal='';pending=null;document.body.classList.remove('open');
 if(prevFocus?.isConnected)prevFocus.focus({preventScroll:true});prevFocus=null
}
function confirmPop(title,message,ok,action,danger=false){
 pending=action;
 pop('confirm',title,`<p class="confirm-copy">${h(message)}</p>`,'narrow',btn('close','取消','','outline')+btn('confirm',ok,'',danger?'danger':'primary'))
}
function scope(subject){
 sview=subject||activeId()[0];
 pop('scope','选择科目与章节'+btn('points','考点清单','layers','link head-point'),`<div class="scope-pages">
 <div class="scope-sub" role="group" aria-label="${subjectsKeys.length} 门科目">${subjectsKeys.map(x=>btn('scopeTab',`${subjects[x]}<small>${ids.filter(id=>id[0]===x).length} 题</small>`,'','',x)).join('')}</div>
 <div class="scope-ch" id="chapterList"></div></div>`,'wide-dialog scope-dialog',
 `<div class="mix-links">${['mix','review'].filter(k=>db.rounds[k]).map(k=>btn('resume','继续'+(k==='mix'?'组卷':'重练'),'history','link',k)).join('')}</div>${btn('compose','自选组卷','layers','primary')}`);
 scopeList()
}
function scopeList(){
 dialog.querySelector('.head-point').dataset.v=(sview===activeId()[0]?Q[activeId()].k:keys.find(k=>k[0]===sview));
 dialog.querySelectorAll('[data-act=scopeTab]').forEach(b=>{
  const selected=b.dataset.v===sview;
  b.classList.toggle('sel',selected);
  b.setAttribute('aria-pressed',String(selected))
 });
 $('chapterList').innerHTML=`<div class="between chapter-desc"><b>${subjects[sview]}</b><span>已练 / 总题数</span></div>${sview==='D'?'<p class="hint">依 19 份讲义匹配，未核实为第五版。</p>':''}
 ${keys.filter(k=>k[0]===sview).map(k=>{
  const n=bank[k].filter(practiced).length;
  return btn('chapter',`<span class="chapter-n">${h(chapters[k][0])}</span><span class="chapter-name">${h(chapters[k][1])}</span><small>${n} / ${bank[k].length}</small>${ic(k===db.active?'ok':'right',16)}`,'','ch-row '+(k===db.active?'selected':''),k)
 }).join('')}`;
 $('chapterList').scrollTop=0;
 const now=$('chapterList').querySelector('.selected');
 if(now&&now.offsetTop+now.offsetHeight>$('chapterList').clientHeight)$('chapterList').scrollTop=now.offsetTop-65
}
function modes(){
 const md=study?'eye':current().order;
 pop('mode','练习模式',`<div class="mode-list">${Object.keys(modeText).map((k,i)=>btn('modePick',`<div><b>${modeText[k]}</b><small>${['按照原顺序作答，保留本轮记录','打乱题目顺序，保留已答题目','直接看答案与解析，不计入成绩'][i]}</small></div>${md===k?ic('ok'):''}`,k,k===md?'sel':'',k)).join('')}</div>
 <div class="plain-list">${btn('points','考点清单'+ic('right',16),'layers')+btn('compose','自选组卷'+ic('right',16),'filter')+btn('resetRound','重新练习本轮'+ic('right',16),'redo')}</div>`,'narrow')
}
function search(txt='',point=false){
 lookup=txt;searchCount=35;
 pop('search',point?'同考点练习':'搜索题目',`<label class="find">${ic('search',21)}<input type="search" id="findInput" maxlength="120" value="${h(txt)}" placeholder="搜索题号、题干、考点或原文" autocomplete="off"></label><div id="searchResults"></div>`,'search-dialog');
 dialog.dataset.point=point?'yes':'no';fillSearch();if(!point)$('findInput').focus()
}
const searchPool=()=>dialog.dataset.point==='yes'?ids.filter(id=>Q[id].p===lookup):matches(lookup);
function fillSearch(){
 const list=searchPool();
 $('searchResults').innerHTML=!lookup.trim()?`<p class="hint">试试这些考点</p><div class="pills">${['细胞水肿','休克','糖酵解','病毒传播','肝硬化','阿托品','血栓','心力衰竭'].map(t=>btn('suggest',t,'','',t)).join('')}</div>`:
 `<div class="between search-count"><small>找到 ${list.length} 题</small>${list.length?btn('practiceSearch','练习这些题'+ic('next',16),'','link'):''}</div>
 ${list.slice(0,searchCount).map(id=>listCard(id)).join('')||'<p class="hint">没有匹配的题目，试试更短的关键词。</p>'}
 ${list.length>searchCount?btn('moreSearch','加载更多','down','outline more-items'):''}`
}


function pool(){
 return ids.filter(id=>{
  const q=Q[id];
  return compose.ch.includes(q.k)&&({all:true,single:!q.tf&&q.a.length===1,multi:q.a.length>1,tf:!!q.tf,combo:q.c===1}[compose.type])&&({all:true,new:!practiced(id),wrong:wrong(id),fav:db.fav[id]}[compose.where])
 })
}
function composer(start=true){
 if(start)compose={ch:keys.slice(),type:'all',where:'all',num:'20',expanded:''};
 const p=pool(),howMany=Math.min(+compose.num||p.length,p.length);
 const list=(k,t,o)=>`<h4>${t}</h4><div class="pills">${Object.entries(o).map(([key,name])=>btn('choose',name,'',compose[k]===key?'sel':'',k+','+key)).join('')}</div>`;
 pop('compose','自选组卷',`<div class="between"><h4>练习范围 · ${compose.ch.length} 个章节</h4>${btn('allCh',compose.ch.length===keys.length?'清空':'全选','','link')}</div>
 <div class="choices">${subjectsKeys.map(x=>{
 const ks=keys.filter(k=>k[0]===x),n=ks.filter(k=>compose.ch.includes(k)).length;
 return `<div class="choose-line"><button data-act="chooseSub" data-v="${x}"><span class="tick ${n?'on':''}">${n?ic(n===ks.length?'check':'minus',14):''}</span>${subjects[x]}</button>${btn('expand',`${n} / ${ks.length} ${ic(compose.expanded===x?'down':'right',16)}`,'','expand',x)}</div>
 ${compose.expanded===x?'<div class="subchoices">'+ks.map(k=>btn('chooseCh',`<span class="tick ${compose.ch.includes(k)?'on':''}">${compose.ch.includes(k)?ic('check',14):''}</span>${h(label(k))}`,'','',k)).join('')+'</div>':''}`
 }).join('')}</div>
 ${list('type','题型',{all:'不限',single:'单选题',multi:'多选题',tf:'判断题',combo:'综合题'})}
 ${list('where','选题范围',{all:'全部题',new:'未做题',wrong:'错题',fav:'收藏'})}
 ${list('num','抽取题数',{10:'10',20:'20',30:'30',50:'50',all:'全部'})}`,'composer',
 `<span class="small muted">可选 ${p.length} 题</span>${btn('buildMix','随机练习 '+howMany+' 题','shuffle','primary','',p.length?'':'disabled')}`,!start)
}
function showMap(){
 pop('map','答题卡',answerMap(),'mobile-sheet');
 const num=dialog.querySelector('.num.now');
 if(num)num.parentElement.scrollTop=Math.max(0,num.offsetTop-num.parentElement.clientHeight/2+15)
}
function report(){
 const r=current(),n=answered(r),tot=r.list.length,correct=correctN(r),done=n===tot;
 const missed=n-correct;
 pop('report',done?'本轮练习报告':'本轮进度',`<div class="report-top"><div class="ring" style="--deg:${pct(correct,n)*3.6}deg"><div><b>${n?pct(correct,n)+'%':'—'}</b>正确率</div></div>
 <div><h3>${done?(correct===tot?'全部答对！':'完成本轮练习'):'已答 '+n+' / '+tot+' 题'}</h3><p>${done?'本轮练习已完成。':'可随时回来继续，未答题不计分。'}</p></div></div>
 <div class="totals"><span><b>${correct}</b>答对</span><span><b>${missed}</b>答错</span><span><b>${tot-n}</b>未答</span></div>
 ${missed?`<h4>错题回顾</h4><div class="report-wrongs">${r.list.map((id,i)=>r.results[id]&&r.results[id]!==Q[id].a?btn('jump',`<span>${i+1}. ${h(Q[id].p)}</span><small>${r.results[id]} → ${Q[id].a}</small>${ic('right',16)}`,'','stat-row',i):'').join('')}</div>`:''}
 <div class="report-actions">${missed?btn('redoWrong','重练本轮错题','redo','outline'):''}${btn('resetRound','重新开始','history','outline')}${btn('statsGo','学习统计','stats','outline')}</div>`,
 'report',btn('scope','切换章节','book','outline')+(done?(keys.includes(db.active)&&keys.indexOf(db.active)<keys.length-1?btn('chapter','下一章'+ic('next'),'','primary',keys[keys.indexOf(db.active)+1]):btn('compose','自选组卷','layers','primary')):btn('unanswered','继续未答'+ic('next'),'','primary')))
}
function note(id){
 noteOrigin=db.notes[id]||'';
 pop('note','我的笔记',`<div class="quote">${h(Q[id].t)}</div><textarea id="noteText" aria-label="笔记内容" rows="7" maxlength="3000" placeholder="记下解题方法、易错选项或记忆口诀…">${h(db.notes[id]||'')}</textarea><small class="muted">笔记保存在此浏览器，可在「我的收藏」中集中查看。</small>`,'',
 btn('close','取消','','outline')+btn('saveNote','保存笔记','check','primary',id));
 $('noteText').focus()
}
function settings(goal=false){
 pop('settings',goal?'今日目标':'学习设置',`<div class="setting-row"><div><b>每日练习目标</b><small>每提交一次答案计 1 题，最多设置 500 题</small></div><label><input aria-label="每日练习目标" type="number" id="targetCount" min="1" max="500" value="${db.pref.goal}" inputmode="numeric"> 题</label></div>
 <div class="pills goalPicks">${[10,20,30,50,100].map(n=>btn('setGoal',n+' 题','',n===db.pref.goal?'sel':'',n)).join('')}</div>
 ${goal?'':`<div class="setting-row"><b>题目字号</b><div class="segments" id="fontSize">${['标准','大','特大'].map((t,i)=>btn('font',t,'',i===db.pref.font?'sel':'',i)).join('')}</div></div>
 <div class="setting-row"><div><b>本地学习记录</b><small>换设备、移动网页或清理浏览器前请导出备份。</small></div></div>
 <div class="backup">${btn('export',protectedLoad?'导出原始存档':'导出进度','export','outline')+btn('import','导入备份','import','outline')}</div>
 <details><summary>关于题库与数据</summary><p>${subjectsKeys.length} 门课程共 ${ids.length} 题，覆盖 ${keys.length} 个章节与专题、${allPoints} 个考点。生化和病理生理学按第 10 版教材编排，其他医学科目按《知识点汇总》编排。毛概使用练习卷题目和独立撰写的解析。药理学讲义尚未核实为第五版。</p><p>选好后点「提交答案」再判题，多选题须全部选对。医学题解析下方附资料原文和出处。学习记录保存在当前浏览器。</p>${btn('clearAll','清空本地学习记录','','link red-text')}</details>`}`,goal?'narrow':'settings',btn('close','取消','','outline')+btn('saveSettings','保存设置','check','primary'));
 if(goal)$('targetCount').select()
}
function saveSettings(){
 const goal=Number($('targetCount').value);
 if(!Number.isInteger(goal)||goal<1||goal>500){$('targetCount').setCustomValidity('请输入 1 至 500 的整数');$('targetCount').reportValidity();return}
 db.pref.goal=goal;
 if($('fontSize'))db.pref.font=Number($('fontSize').querySelector('.sel').dataset.v)
 closePop();save();render();toast('学习设置已更新')
}
function exportState(){
 if(protectedLoad&&rescueRaw===null){toast('无法读取原始存档，请检查浏览器权限');return}
 const url=URL.createObjectURL(new Blob([protectedLoad?rescueRaw:JSON.stringify(db)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download=(protectedLoad?'医小题-原始存档-':'医小题-学习进度-')+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
$('upload').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
  if(file.size>12000000)throw Error();
  const imported=validateState(JSON.parse(await file.text()));
  confirmPop('恢复备份','备份含 '+imported.history.length+' 次答题、'+Object.keys(imported.fav).length+' 道收藏和 '+Object.keys(imported.notes).length+' 条笔记。恢复后会替换当前学习记录。','恢复备份',()=>{db=imported;protectedLoad=false;study=false;rebuild();save(true);goPage('practice');toast('已恢复学习记录')})
 }catch{closePop();toast('备份无法读取，请选择本网页导出的 JSON 文件')}
}
function goPage(name){
 closePop();page=name;focusMode=false;listText='';listFilter='';listOrder='time';listTab='fav';libCount=32;
 render(true)
}
function chooseRound(k,id){
 closePop();db.active=k;const r=current();if(id&&r.list.includes(id))r.at=r.list.indexOf(id);
 page='practice';study=false;save();render(true)
}
function startList(list,title,k='review',idx=0,order='order'){
 if(!list.length)return;
 const launch=()=>{
  freshRounds.add(k);db.rounds[k]=round(list,title,order);
  db.rounds[k].at=idx;
  chooseRound(k)
 };
 const prev=db.rounds[k];
 if(prev&&answered(prev)<prev.list.length&&(answered(prev)>0||Object.keys(prev.drafts).length)){
  confirmPop('开始新的练习？','将替换上次未完成的「'+prev.title+'」题单。各章节进度、历史成绩、错题、收藏和笔记都会保留。','开始练习',launch)
 }else launch()
}
function jump(to){
 const r=current();
 if(to<0||to>=r.list.length)return;
 r.at=to;closePop();save();render(true)
}
function move(step){
 const r=current();
 if(step===1&&r.at===r.list.length-1){if(study)jump(0);else report()}
 else jump(r.at+step)
}
function submit(){
 const r=current(),id=activeId(),a=r.drafts[id],q=Q[id];
 if(!a||r.results[id]||study)return;
 r.results[id]=a;delete r.drafts[id];
 db.history.push([id,a,Date.now()]);rebuild();save();render();
 const feedback=$('feedback');if(!feedback)return;
 const bounds=feedback.getBoundingClientRect();
 // Keep the explanation and its source above the navigation bar when they fit.
 // Long excerpts start at the verdict and stay scrollable in the page.
 const footer=document.querySelector('.qfoot').getBoundingClientRect();
 const visible=Math.min(innerHeight-$('bottom').offsetHeight,footer.top)-14;
 const raise=Math.min(bounds.top-18,bounds.bottom-visible);
 if(raise>2)window.scrollBy({top:raise,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 if(daily[today()].count===db.pref.goal)toast('今日目标达成，辛苦啦！')
}
function pick(l){
 const id=activeId(),q=Q[id],r=current();
 if(study||r.results[id]||!q.o[l.charCodeAt(0)-65])return;
 let a=r.drafts[id]||'';
 a=a.includes(l)?a.replace(l,''):q.a.length===1?l:[...a,l].sort().join('');
 if(a)r.drafts[id]=a;else delete r.drafts[id];
 save();render()
}
function toggleStar(id){
 if(db.fav[id])delete db.fav[id];else db.fav[id]=Date.now();
 save();render();toast(db.fav[id]?'已加入我的收藏':'已取消收藏')
}
function changeMode(k){
 closePop();
 const r=current(),id=activeId();
 if(k==='eye')study=true;
 else {
  study=false;
  if(r.order!==k){
   r.order=k;
   r.list=k==='order'?r.base.slice():shuffle(r.base);
   if(r.list.length>1&&k==='shuffle'&&r.list[0]===id)r.list.push(r.list.shift());
   const next=r.list.findIndex(s=>!r.results[s]);r.at=Math.max(0,next);
   save()
  }
 }
 render(true)
}


function action(a,v,b){
 const r=current();
 switch(a){
  case 'page':goPage(v);break;
  case 'pick':pick(v);break;
  case 'next':move(1);break;
  case 'prev':move(-1);break;
  case 'submit':submit();break;
  case 'theme':db.pref.dark=!db.pref.dark;save();render();break;
  case 'star':toggleStar(v);break;
  case 'settings':settings();break;
  case 'goal':settings(true);break;
  case 'focus':focusMode=!focusMode;render(true);break;
  case 'map':showMap();break;
  case 'jump':jump(+v);break;
  case 'mode':modes();break;
  case 'modePick':changeMode(v);break;
  case 'scope':scope(v);break;
  case 'points':points(v||Q[activeId()].k);break;
  case 'pointFilter':points($('pointChapter').value,v);break;
  case 'oneEach':startList(v.split(','),'考点练习','review',0,'shuffle');break;
  case 'scopeTab':sview=v;scopeList();break;
  case 'resume':case 'chapter':chooseRound(v);break;
  case 'search':search();break;
  case 'point':search(v,true);break;
  case 'suggest':$('findInput').value=lookup=v;fillSearch();$('findInput').focus();break;
  case 'openQ':chooseRound(Q[v].k,v);break;
  case 'practiceSearch':startList(searchPool(),'搜索练习');break;
  case 'moreSearch':searchCount+=35;fillSearch();break;
  case 'note':note(v);break;
  case 'saveNote':{
   const n=$('noteText').value.trim();
   if(!dirty)checkOtherTab();
   if(modal!=='note')break;
   if((db.notes[v]||'')!==noteOrigin&&n!==db.notes[v]){
    noteOrigin=db.notes[v]||'';
    dialog.querySelector('.muted').textContent='另一窗口修改了此笔记。当前已保存内容为「'+(noteOrigin||'空')+'」。请合并后再次保存，或取消以保留另一窗口的版本。';
    break
   }
   if(n)db.notes[v]=n;else delete db.notes[v];closePop();save();render();toast(n?'笔记已保存':'笔记已清空');break
  }
  case 'setGoal':
   $('targetCount').value=v;$('targetCount').setCustomValidity('');
   dialog.querySelectorAll('[data-act=setGoal]').forEach(el=>el.classList.toggle('sel',el===b));break;
  case 'font':$('fontSize').querySelectorAll('button').forEach(el=>el.classList.toggle('sel',el===b));break;
  case 'saveSettings':saveSettings();break;
  case 'export':exportState();break;
  case 'import':$('upload').click();break;
  case 'clearAll':confirmPop('清空所有学习记录？','将删除本机全部练习进度、答题统计、错题、收藏和笔记。此操作无法撤销，建议先导出备份。','确认清空',()=>{
    db=blank();protectedLoad=false;study=false;rebuild();save(true);goPage('practice');toast('已清空本地记录')
   },true);break;
  case 'summary':report();break;
  case 'unanswered':jump(r.list.findIndex(id=>!r.results[id]));break;
  case 'resetRound':confirmPop('重新练习本轮？','本轮将从第一题重新开始，历史答题统计、错题、收藏和笔记都会保留。','重新开始',()=>{
   freshRounds.add(db.active);db.rounds[db.active]=round(r.base,r.title,r.order);
   chooseRound(db.active)
  });break;
  case 'statsGo':goPage('stats');break;
  case 'redoWrong':startList(r.list.filter(id=>r.results[id]&&r.results[id]!==Q[id].a),'本轮错题');break;
  case 'weak':startList(ids.filter(id=>Q[id].p===v&&wrong(id)),'考点巩固');break;
  case 'reviewList':case 'reviewOne':{
   const list=libIds();
   startList(list,page==='wrong'?'错题重练':listTab==='notes'?'笔记练习':'收藏练习','review',v?Math.max(0,list.indexOf(v)):0);
   break
  }
  case 'libTab':listTab=v;listText='';listFilter='';libCount=32;render();break;
  case 'libFilter':listFilter=v;libCount=32;render();break;
  case 'sort':listOrder=v;libCount=32;render();break;
  case 'moreLib':libCount+=32;fillLib();break;
  case 'compose':composer();break;
  case 'choose':{const [k,val]=v.split(',');compose[k]=val;composer(false);break}
  case 'allCh':compose.ch=compose.ch.length===keys.length?[]:keys.slice();composer(false);break;
  case 'expand':compose.expanded=compose.expanded===v?'':v;composer(false);break;
  case 'chooseSub':case 'chooseCh':{
   const arr=a==='chooseSub'?keys.filter(k=>k[0]===v):[v];
   compose.ch=arr.every(k=>compose.ch.includes(k))?compose.ch.filter(x=>!arr.includes(x)):[...new Set([...compose.ch,...arr])];composer(false);break
  }
  case 'buildMix':{
   const list=pool(),want=+compose.num||list.length,choose=new Set(shuffle(list).slice(0,want));
   startList(list.filter(id=>choose.has(id)),'自选组卷','mix',0,'shuffle');break
  }
  case 'confirm':{const fn=pending;closePop();if(fn)fn();break}
  case 'close':closePop();break
 }
}
let swipeClickUntil=0;
document.addEventListener('click',e=>{
 if(e.detail>0&&(!e.pointerType||e.pointerType==='touch')&&performance.now()<swipeClickUntil){
  e.preventDefault();
  return
 }
 const b=e.target.closest('[data-act]');
 if(b&&!b.disabled){action(b.dataset.act,b.dataset.v||'',b);return}
 if(e.target===dialog){
  const rect=dialog.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)closePop()
 }
});
// Horizontal swipes start in the question card. Leave edge swipes to the browser.
let questionSwipe=null;
document.addEventListener('touchstart',e=>{
 questionSwipe=null;
 swipeClickUntil=0;
 if(e.touches.length!==1||page!=='practice'||modal||dialog.open)return;
 const card=e.target.closest('.quiz');
 if(!card||e.target.isContentEditable||e.target.closest('input,textarea,select'))return;
 const {identifier,clientX,clientY}=e.touches[0];
 const edge=24;
 if(clientX<edge||clientX>innerWidth-edge)return;
 questionSwipe={identifier,x:clientX,y:clientY,scrollY:window.scrollY,card}
},{passive:true});
document.addEventListener('touchmove',e=>{
 if(!questionSwipe)return;
 const {identifier,x,y}=questionSwipe;
 const touch=e.touches[0];
 if(e.touches.length!==1||touch.identifier!==identifier||
    (Math.abs(touch.clientY-y)>20&&Math.abs(touch.clientY-y)>=Math.abs(touch.clientX-x)))questionSwipe=null
},{passive:true});
document.addEventListener('touchcancel',()=>{questionSwipe=null},{passive:true});
document.addEventListener('touchend',e=>{
 const swipe=questionSwipe;
 questionSwipe=null;
 if(!swipe||!swipe.card.isConnected||e.touches.length||
    page!=='practice'||modal||dialog.open||Math.abs(window.scrollY-swipe.scrollY)>8||
    window.getSelection()?.isCollapsed===false)return;
 const touch=Array.from(e.changedTouches).find(t=>t.identifier===swipe.identifier);
 if(!touch)return;
 const dx=touch.clientX-swipe.x,dy=touch.clientY-swipe.y;
 if(Math.abs(dx)<52||Math.abs(dx)<1.6*Math.abs(dy))return;
 // Suppress any compatibility click from this gesture, including at the chapter boundaries.
 swipeClickUntil=performance.now()+450;
 if(e.cancelable)e.preventDefault();
 jump(current().at+(dx<0?1:-1))
},{passive:false});
dialog.addEventListener('cancel',e=>{e.preventDefault();closePop()});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='targetCount'){
  el.setCustomValidity('');dialog.querySelectorAll('[data-act=setGoal]').forEach(b=>b.classList.toggle('sel',el.value===b.dataset.v))
 }
 if(el.id==='findInput'){dialog.dataset.point='no';lookup=el.value;searchCount=35;fillSearch()}
 if(el.id==='libInput'){listText=el.value;libCount=32;fillLib()}
});
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.repeat)return;
 const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
 if(mod&&k==='k'&&!modal){e.preventDefault();search();return}
 if(mod&&k==='enter'&&modal==='note'){e.preventDefault();dialog.querySelector('[data-act=saveNote]').click();return}
 if(k==='enter'&&e.target.id==='targetCount'){e.preventDefault();saveSettings();return}
 if(mod||e.altKey||modal||page!=='practice'||e.target.closest('textarea,input,select'))return;
 if(k==='escape'&&focusMode){focusMode=false;render();return}
 if(k==='enter'&&e.target.closest('button'))return;
 if(k===' '){
  if(e.defaultPrevented||e.shiftKey||e.target.isContentEditable||
     e.target.closest('button:not([data-act="submit"]),a[href],summary,[role="button"]'))return;
  const submitButton=document.querySelector('button[data-act="submit"]:enabled');
  if(!submitButton)return;
  e.preventDefault();
  submitButton.click();
  return
 }
 if(['arrowleft','arrowright','f','n'].includes(k)||/^[a-e1-5]$/.test(k)){
  e.preventDefault();
  if(k==='arrowleft')move(-1);
  else if(k==='arrowright')move(1);
  else if(k==='f')toggleStar(activeId());
  else if(k==='n')note(activeId());
  else pick(isNaN(+k)?k.toUpperCase():letter(Number(k)-1))
 }
});
window.addEventListener('storage',e=>{
 if(e.storageArea===localStorage&&(e.key===noteKey||e.key===null))checkOtherTab()
});
function midnight(){if(today()!==latestDay){rebuild();if(!modal)render()}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)midnight()});
setInterval(midnight,45000);
rebuild();render();

function points(chapter=Q[activeId()].k,filter='all'){
 const pageIds=bank[chapter];
 const groups=new Map();
 for(const id of pageIds){
  if(!groups.has(Q[id].p))groups.set(Q[id].p,[]);
  groups.get(Q[id].p).push(id)
 }
 const rows=[...groups].filter(([,list])=>filter==='all'||list.some(id=>filter==='wrong'?wrong(id):!practiced(id)));
 const opts=subjectsKeys.map(s=>`<optgroup label="${h(subjects[s])}">${keys.filter(k=>k[0]===s).map(k=>`<option value="${k}" ${chapter===k?'selected':''}>${h(subjects[s]+' · '+label(k))}</option>`).join('')}</optgroup>`).join('');
 const picks=rows.map(([,list])=>(filter!=='new'&&list.find(wrong))||list.find(id=>!practiced(id))||[...list].sort((a,b)=>(progress[a]?.last||0)-(progress[b]?.last||0))[0]);
 pop('points','考点清单',`<select id="pointChapter" aria-label="选择考点章节">${opts}</select>
 <div class="between point-filter"><div class="segments">${[['all','全部'],['new','有未做'],['wrong','有错题']].map(([k,t])=>btn('pointFilter',t,'',k===filter?'sel':'',k)).join('')}</div><small>${rows.length} 个考点</small></div>
 <p class="point-note">点击题号直达原题。${filter==='all'?'每点一题会优先选错题，再选未做题。':filter==='new'?'每个考点抽一道未做题。':'每个考点抽一道错题。'}</p>
 <div class="point-list">${rows.map(([name,list])=>`<div class="point-row"><button data-act="point" data-v="${h(name)}">${h(name)}${Q[list[0]].c?'<small>综合</small>':''}</button>
 <div>${list.map(id=>btn('openQ',String(pageIds.indexOf(id)+1),'','num '+(!practiced(id)?'':wrong(id)?'bad':'good'),id,`aria-label="第 ${pageIds.indexOf(id)+1} 题，${!practiced(id)?'未做':wrong(id)?'答错':'答对'}"`)).join('')}</div></div>`).join('')||'<p class="hint">这个章节没有符合条件的考点。</p>'}</div>`,
 'point-modal',btn('chapter','练整章','book','outline',chapter)+btn('oneEach','每点一题 · '+picks.length,'shuffle','primary',picks.join(','),picks.length?'':'disabled'))
}
dialog.addEventListener('change',e=>{if(e.target.id==='pointChapter')points(e.target.value)});

