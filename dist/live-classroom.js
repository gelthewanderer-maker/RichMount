const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time=value=>value?new Date(value).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:'Asia/Ulaanbaatar'}):'—';
const labels={working:'Working',paused:'Working · timer paused',viewing:'Viewing',finished:'Finished on device',away:'Away from Richmount',offline:'No recent connection',unknown:'No activity shared yet'};
const title=value=>value?value[0].toUpperCase()+value.slice(1):'';

// Reports only the activity inside Richmount, with no page contents, browsing
// history, clipboard, camera, microphone or screen capture.
export function createActivityReporter({storage,studentId,connected,request,context,visible=()=>true,now=Date.now}){
 let deviceId='',revision=0,busy=false;
 try{deviceId=storage?.getItem('richmount-live-session-v1')||crypto.randomUUID();storage?.setItem('richmount-live-session-v1',deviceId);revision=Number(storage?.getItem('richmount-live-revision-v1'))||0;}catch{deviceId=crypto.randomUUID();}
 return {async send({away=false,keepalive=false}={}){
  if(!studentId()||!connected()||busy&&!away)return false;
  revision=Math.max(now()*1000,revision+1);try{storage?.setItem('richmount-live-revision-v1',String(revision));}catch{}
  const packet={...context(),deviceId,revision,visible:!away&&visible()};busy=true;
  try{await request('/api/student/activity',{method:'POST',keepalive,body:JSON.stringify(packet)});return true;}catch{return false;}finally{busy=false;}
 }};
}

let refreshChat;
let options={},reporter=null,sessionKey='',generation=0,notifyTimer=null;
let roster=null,rosterError='',rosterBusy=false,selected='',preview=null,previewError='',previewBusy='',previewSequence=0;
let rosterReceived=0,openSections=new Set(),opened=false;
const teacherReady=()=>{const s=options.session?.();return !!s?.teacher&&s.connected&&!s.busy;};
const onLivePage=()=>teacherReady()&&location.hash==='#teacher/live'&&!document.hidden;
function currentStatus(student){const now=roster?.serverTime?Date.parse(roster.serverTime)+(Date.now()-rosterReceived):Date.now();return student.lastSeenAt&&now-Date.parse(student.lastSeenAt)>60000?'offline':student.status;}
function progress(activity){if(!activity)return '';if(activity.total)return activity.answered+' / '+activity.total+' answers entered';return ['writing','speaking'].includes(activity.section)?activity.words+' words entered':'';}
export function liveRosterHTML(students=[]){
 if(!students.length)return '<p class="small muted">No active students are on the roster yet.</p>';
 return students.map(student=>{const status=currentStatus(student),activity=student.activity;return `<button type="button" class="live-student ${selected===student.id?'live-selected':''}" data-live-student="${esc(student.id)}" aria-pressed="${selected===student.id}"><span class="live-student-heading"><strong>${esc(student.name)}</strong><span class="live-badge live-${esc(status)}">${esc(labels[status]||labels.unknown)}</span></span><span>${esc(activity?.title||'Waiting for a Richmount activity update')}</span>${activity?.section?`<span class="small">Section: ${esc(title(activity.section))}${progress(activity)?' · '+esc(progress(activity)):''}</span>`:''}<span class="small muted">Last activity update: ${esc(time(student.lastSeenAt))}</span><span class="live-preview-link">Preview saved answers →</span></button>`;}).join('');
}
export function livePreviewHTML(value){
 if(!value)return '<section class="card"><h3>Choose a student</h3><p>Select a student to preview their latest saved answers.</p></section>';
 const {student,preview:work}=value,activity=work.activity||student.activity;
 const current=student.activity?.section;
 if(!opened){for(const section of work.sections||[])if(section.id===current||current==='writing'&&['task1','task2'].includes(section.id)||work.sections.length===1)openSections.add(section.id);opened=true;}
 return `<section class="card live-preview-intro"><span class="eyebrow">STUDENT WORK PREVIEW</span><h2>${esc(student.name)}</h2><h3>${esc(activity?.title||'Latest saved work')}</h3><p class="small">Last reported activity: ${esc(student.activity?.title||'No activity shared yet')}${student.activity?.section?' · '+esc(title(student.activity.section)):''}</p><p class="small muted">Activity update: ${esc(time(student.lastSeenAt))} · Answers saved: ${esc(time(work.savedAt))}</p><p class="small">${esc(work.message)}</p>${activity?.activityId?`<a class="small" href="#teacher/course/${esc(activity.activityId)}">Open test materials →</a>`:''}</section>${(work.sections||[]).map(section=>`<details class="card live-answer-section" data-live-section="${esc(section.id)}" ${openSections.has(section.id)?'open':''}><summary>${esc(section.title)}${section.type==='text'?' · '+section.words+' words':''}</summary>${section.prompt?`<p class="small preserve-lines">${esc(section.prompt)}</p>`:''}${section.provisional?`<p class="small"><strong>Live provisional check: ${section.provisional.correct} correct · ${section.provisional.attempted-section.provisional.correct} incorrect · ${section.provisional.total-section.provisional.attempted} unanswered · ${section.provisional.attempted?Math.round(100*section.provisional.correct/section.provisional.attempted):0}% of attempted answers correct (${section.provisional.correct}/${section.provisional.total} marks so far).</strong> Answers may change before submission. Not a final grade.</p>`:''}${section.type==='text'?`<div class="live-response preserve-lines">${esc(section.text||'No response has been saved yet.')}</div>`:`<div class="live-answer-table"><table><thead><tr><th>Question</th><th>Student’s answer</th><th>Correct answer / result</th></tr></thead><tbody>${section.answers.map(answer=>`<tr><td><strong>${esc(answer.id)}.</strong> ${esc(answer.prompt)}</td><td class="preserve-lines">${esc(answer.response||'—')}</td><td>${answer.correct===true?'✓ Correct':answer.correct===false?`✗ Incorrect · <strong>${esc(answer.expected||'Check answer key')}</strong>`:'Not answered'}</td></tr>`).join('')}</tbody></table></div>`}</details>`).join('')}`;
}
export function liveTeacherHTML(){return `<section class="card live-classroom-intro"><div><span class="eyebrow">TEACHER VIEW</span><h2>Live classroom</h2><p>See what students are working on in Richmount and preview their latest saved answers. Updates about every 10 seconds while this tab is open.</p><p class="small muted">Offline changes appear after a successful account save. Live checks of answered Reading and Listening questions are provisional. The final marks are calculated after submission.</p></div><button type="button" class="button secondary" data-live-refresh>Refresh now</button></section><p class="small" role="status" data-live-status>${esc(rosterError||'Checking student activity…')}</p><div class="live-classroom-grid"><section class="card live-roster"><h3>Students</h3><div data-live-roster>${liveRosterHTML(roster?.students)}</div></section><div data-live-preview>${livePreviewHTML(preview)}</div></div>`;}
function paint(){
 refreshChat?.();
 if(!onLivePage())return;
 const status=document.querySelector('[data-live-status]');if(status)status.textContent=rosterError?'Activity could not refresh. Last received updates are shown. '+rosterError:roster?'Last refreshed '+time(roster.serverTime)+' · '+roster.students.filter(s=>['working','paused','viewing','finished'].includes(currentStatus(s))).length+' recently active.':'Checking student activity…';
 const list=document.querySelector('[data-live-roster]');if(list){const focus=document.activeElement?.dataset.liveStudent;list.innerHTML=liveRosterHTML(roster?.students);if(focus)[...list.querySelectorAll('[data-live-student]')].find(node=>node.dataset.liveStudent===focus)?.focus?.({preventScroll:true});}
 const pane=document.querySelector('[data-live-preview]');if(pane){const scroll=pane.scrollTop;pane.innerHTML=(previewError?`<p class="notice warm" role="alert">${esc(previewError)} The last received preview is kept below.</p>`:'')+(previewBusy&&!preview?'<section class="card" role="status">Opening the student’s saved answers…</section>':livePreviewHTML(preview));pane.scrollTop=scroll;}
}
async function loadPreview(){
 if(!onLivePage()||!selected||previewBusy===selected)return;
 const student=selected,version=generation,sequence=++previewSequence;previewBusy=student;
 try{const value=await options.teacherRequest('/api/teacher/live/'+encodeURIComponent(student));if(teacherReady()&&version===generation&&student===selected&&sequence===previewSequence){preview=value;previewError='';}}
 catch(error){if(version===generation&&student===selected&&sequence===previewSequence)previewError=error.message;}
 finally{if(version===generation&&sequence===previewSequence){previewBusy='';paint();}}
}
async function loadRoster(){
 if(!onLivePage()||rosterBusy)return;const version=generation;rosterBusy=true;
 try{const value=await options.teacherRequest('/api/teacher/live');if(!teacherReady()||version!==generation)return;roster=value;rosterReceived=Date.now();rosterError='';if(!value.students.some(s=>s.id===selected)){selected=(value.students.find(s=>['working','paused'].includes(s.status))||value.students[0])?.id||'';preview=null;openSections=new Set();opened=false;}void loadPreview();}
 catch(error){if(version===generation)rosterError=error.message;}
 finally{if(version===generation){rosterBusy=false;paint();}}
}
export function liveConnectionChanged(){
 const s=options.session?.(),next=s?.teacher?(teacherReady()?'teacher:in':'teacher:out'):'student:'+(options.studentId?.()||'');
 refreshChat?.();if(next===sessionKey)return;sessionKey=next;generation++;clearTimeout(notifyTimer);roster=null;rosterError='';rosterBusy=false;selected='';preview=null;previewError='';previewBusy='';previewSequence++;openSections=new Set();opened=false;
}
export function notifyLiveActivity(){if(!reporter||options.session?.().teacher)return;clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>void reporter.send(),300);}
export function endStudentLiveActivity(){return reporter?.send({away:true,keepalive:true});}
export function mountLiveTeacher(){liveConnectionChanged();if(onLivePage()&&!roster&&!rosterError)void loadRoster();}
export function initLiveClassroom(callbacks){
 options=callbacks;
 if(document.body?.attachShadow&& !refreshChat)refreshChat=startChat(chatContext);let storage;try{storage=window.sessionStorage;}catch{}
 reporter=createActivityReporter({storage,studentId:callbacks.studentId,connected:callbacks.studentConnected,request:callbacks.studentRequest,context:callbacks.context,visible:()=>!document.hidden});liveConnectionChanged();
 document.addEventListener('click',event=>{
  const student=event.target.closest('[data-live-student]');if(student&&teacherReady()){selected=student.dataset.liveStudent;preview=null;previewError='';openSections=new Set();opened=false;void loadPreview();paint();}
  if(event.target.closest('[data-live-refresh]')&&teacherReady()){void loadRoster();void loadPreview();}
 });
 document.addEventListener('toggle',event=>{const node=event.target;if(node.dataset?.liveSection&&node.isConnected){if(node.open)openSections.add(node.dataset.liveSection);else openSections.delete(node.dataset.liveSection);}},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)void endStudentLiveActivity();else{notifyLiveActivity();void loadRoster();}});
 window.addEventListener('pagehide',()=>void endStudentLiveActivity());window.addEventListener('online',notifyLiveActivity);
 setInterval(()=>{if(!document.hidden)void reporter.send();},15000);setInterval(()=>{if(onLivePage()){void loadRoster();void loadPreview();}},10000);
}

function chatContext(){
 if(options.session?.().busy)return null;
 if(options.session?.().teacher){
  if(!teacherReady()||location.hash!=='#teacher/live'||!selected)return null;
  const students=(roster?.students||[]).map(s=>({...s,active:s.connected&&!['away','offline'].includes(currentStatus(s))}));
  const person=students.find(s=>s.id===selected);if(!person)return null;
  return {key:'teacher:'+selected,teacher:true,id:selected,name:person.name,status:person.active?'Online':currentStatus(person)==='away'?'Away':'Offline',students,request:options.teacherRequest,
   select:id=>{const button=[...document.querySelectorAll('[data-live-student]')].find(el=>el.dataset.liveStudent===id);button?.click();}};
 }
 const id=options.studentId?.();
 return id&&options.studentConnected?.()?{key:'student:'+id,id,request:options.studentRequest}:null;
}
const library={
 "Time management": [
  "You have 30 minutes remaining.",
  "You have 15 minutes remaining.",
  "You have 10 minutes remaining.",
  "You have 5 minutes remaining.",
  "Please manage your time wisely.",
  "Move on to the next question.",
  "Don't spend too much time on one question.",
  "Please finalize your answers."
 ],
 "Reading": [
  "Read the instructions carefully.",
  "Look for keywords in the passage.",
  "Pay attention to paraphrased information.",
  "Check the word limit.",
  "Review your TRUE, FALSE and NOT GIVEN answers.",
  "Look for evidence in the passage.",
  "Please review your unanswered questions."
 ],
 "Listening": [
  "Stay focused on the recording.",
  "Pay attention to spelling.",
  "Check singular and plural forms.",
  "Watch out for distractors.",
  "Read the next questions in advance.",
  "Check your numbers and dates.",
  "Are you able to hear the recording clearly?"
 ],
 "Writing": [
  "Please include a clear overview for Task 1.",
  "Check your paragraph structure.",
  "Develop your supporting ideas.",
  "Provide relevant examples.",
  "Check your grammar and punctuation.",
  "Avoid repeating the same vocabulary.",
  "Check your word count.",
  "Remember your Task 2 conclusion.",
  "Proofread before submitting."
 ],
 "Speaking": [
  "Please speak more clearly.",
  "Extend your answers.",
  "Give reasons and examples.",
  "Speak naturally and confidently.",
  "Avoid long pauses.",
  "Try to use a wider range of vocabulary.",
  "Please check your microphone."
 ],
 "Monitoring": [
  "Are you still there?",
  "Please confirm that you are online.",
  "Is everything working properly?",
  "Are you experiencing any difficulties?",
  "I noticed that your answers haven't updated.",
  "Please check your internet connection.",
  "Please focus on your current activity.",
  "Kindly respond to my message.",
  "Let me know when you're finished."
 ],
 "Encouragement": [
  "Excellent work! Keep it up!",
  "You're doing great!",
  "I can see your improvement.",
  "Take a deep breath and continue.",
  "Trust yourself.",
  "Don't be afraid to make mistakes.",
  "You're almost there!",
  "I'm proud of your progress.",
  "Stay focused. You've got this!"
 ]
};
export function startChat(context){
 let key='',dispose=()=>{};
 function update(){
  const c=context();
  if(key!==c?.key){
   dispose();key=c?.key;dispose=c?mount(c,context):()=>{};
  }
 }
 update();setInterval(update,1000);window.addEventListener('hashchange',update);
 return update;
}
function mount(c,context){
 const {teacher,request,key,id}=c,role=teacher?'t':'s';
 const host=document.createElement('div'),root=host.attachShadow({mode:'open'});
 document.body.append(host);
 root.innerHTML=`<style>
 :host{position:fixed;right:14px;bottom:calc(80px + env(safe-area-inset-bottom));z-index:9999;font:14px/1.4 system-ui;color:#143933;text-align:left}
 *{box-sizing:border-box}[hidden]{display:none!important}
 button,textarea,select,input{font:inherit;color:inherit;border:1px solid #cadbd6;background:white;padding:8px;border-radius:10px;min-width:0}
 button{cursor:pointer;font-weight:600}button:hover{background:#e2f2ed}button:disabled{opacity:.5}
 #launch,#send,header{background:#10584b;color:white}#launch{padding:12px 17px;border-radius:28px;box-shadow:0 3px 14px #1234}
 #launch.new{background:#9d400b}
 section{width:min(372px,94vw);max-height:calc(100dvh - 100px);overflow:auto;background:white;border:1px solid #cadbd6;border-radius:18px;box-shadow:0 8px 35px #142e3540}
 header,footer,.row{display:flex;align-items:center;gap:6px}header,footer{padding:10px}header{position:sticky;top:0;z-index:1}header button{color:#164338}
 strong,input,textarea,.phrase{flex:1}textarea{width:100%;resize:vertical}
 #log{height:clamp(110px,26dvh,280px);background:#f1f6f4;overflow:auto;padding:10px}
 article{border-radius:12px;background:white;width:fit-content;max-width:90%;margin-bottom:8px;padding:8px 11px;white-space:pre-wrap;overflow-wrap:anywhere}
 article.own{margin-left:auto;background:#d3efe5}
 small{display:block;color:#46665f;font-size:11px;margin-top:4px}
 summary{cursor:pointer;font-weight:bold}details,#tools,#status{padding:6px 10px}
 #choices{max-height:145px;overflow:auto}.row{margin:4px 0}.phrase{text-align:left;font-weight:400}
 #status{color:#914013;font-size:13px}#status:empty{display:none}select{max-width:50%}#pending{width:100%;background:#fff1cb}
 </style>
 <button id="launch" aria-live="polite">Chat</button>
 <section hidden aria-label="Live chat">
 <header><strong></strong><button id="close" aria-label="Minimize chat">−</button></header>
 <button hidden id="pending"></button><div id="log" role="log"></div>
 ${teacher?`<div id="tools"><label><input type="checkbox" id="all"> <span></span></label></div>
 <details><summary>Quick messages · 56</summary><div class="row"><input type="search" placeholder="Search messages" aria-label="Search messages"><select aria-label="Category"></select></div>
 <div id="choices"></div><button id="save">+ Save draft as custom</button></details>`:''}
 <footer><textarea maxlength="300" rows="2" placeholder="Private message" aria-label="Message"></textarea><button id="send">Send</button></footer>
 <div id="status" role="status"></div></section>`;
 const $=q=>root.querySelector(q),launch=$('#launch'),panel=$('section'),draft=$('textarea'),log=$('#log'),status=$('#status'),send=$('#send'),all=$('#all');
 let alive=true,busy=false,thread,unread=[],active=[],last='',sending=false;
 const valid=()=>alive&&context()?.key===key;
 const api=data=>request('/api/'+(teacher?'teacher':'student')+'/chat',{method:'POST',body:JSON.stringify({...data,...(teacher&&!data.ids?{id}:{})})});
 const btn=(label,fn,title)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;b.title=title||label;return b;};
 if(teacher){
  let favorites=[],custom=[];
  try{({favorites,custom}=JSON.parse(localStorage.getItem('richmount.teacher.quick.v1'))||{favorites,custom});}catch{}
  const select=$('select'),search=$('input[type=search]'),choices=$('#choices');
  for(const name of ['All','Favorites','Custom',...Object.keys(library)])select.add(new Option(name,name));
  function persist(){
   try{localStorage.setItem('richmount.teacher.quick.v1',JSON.stringify({favorites,custom}));}catch{status.textContent='Changes are available for this session only.';}
   show();
  }
  function show(){
   const items={All:[...custom,...Object.values(library).flat()],Favorites:favorites,Custom:custom,...library}[select.value];
   choices.replaceChildren();
   for(const msg of items.filter(m=>m.toLowerCase().includes(search.value.trim().toLowerCase()))){
    const row=document.createElement('div'),fav=favorites.includes(msg);
    row.className='row';
    const phrase=btn(msg,()=>{draft.value=msg;$('details').open=false;draft.focus();});
    phrase.className='phrase';
    row.append(btn(fav?'★':'☆',()=>{favorites=fav?favorites.filter(m=>m!==msg):[msg,...favorites];persist();},fav?'Unpin':'Pin'),phrase);
    if(custom.includes(msg))row.append(btn('×',()=>{custom=custom.filter(m=>m!==msg);favorites=favorites.filter(m=>m!==msg);persist();},'Remove custom message'));
    choices.append(row);
   }
   if(!choices.children.length)choices.textContent='No matches. Pin a message with ☆ or save a draft.';
  }
  search.oninput=select.onchange=show;show();
  $('#save').onclick=()=>{
   const msg=draft.value.trim();if(!msg){status.textContent='Type a message first.';return;}
   if(!custom.includes(msg)&&!Object.values(library).flat().includes(msg))custom.unshift(msg);
   select.value=custom.includes(msg)?'Custom':'All';search.value='';persist();
  };
  all.onchange=()=>{draft.placeholder=all.checked?'Class announcement':'Private message';send.textContent=all.checked?'Review':'Send';};
 }
 function paint(){
  if(!valid())return;
  const ctx=context();
  if(teacher){
   active=ctx.students.filter(s=>s.active);
   $('#tools span').textContent='Send to all active ('+active.length+')';
   $('strong').textContent=ctx.name+' · '+ctx.status;
   const next=ctx.students.find(s=>s.id!==id&&unread.includes(s.id));
   $('#pending').hidden=!next;
   if(next){$('#pending').textContent='Unread reply · '+next.name+' →';$('#pending').onclick=()=>ctx.select(next.id);}
  }else $('strong').textContent='Teacher Angelo · Private chat';
  const msgs=thread?.messages||[],incoming=msgs.filter(m=>m.role!==role&&m.n>thread.mine[1]);
  const count=incoming.length+unread.filter(i=>i!==id).length;
  launch.className=count?'new':'';
  launch.textContent=(count?'● New · ':'')+(teacher?'Chat · '+ctx.name:'Teacher chat');
  const stamp=JSON.stringify([msgs,thread?.other]);
  if(last===stamp)return;
  const bottom=log.scrollHeight-log.clientHeight-log.scrollTop<20||!last;
  last=stamp;log.replaceChildren();
  if(!msgs.length)log.textContent=thread?'No messages yet.':'Connecting…';
  for(const m of msgs){
   const a=document.createElement('article'),meta=document.createElement('small'),own=m.role===role;
   if(own)a.className='own';
   a.textContent=m.text;
   meta.textContent=(m.announcement?'Announcement · ':'')+new Date(m.at).toLocaleString([],{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})+(own?' · '+(thread.other[1]>=m.n?'Seen':thread.other[0]>=m.n?'Delivered':'Sent'):'');
   a.append(meta);log.append(a);
  }
  if(bottom)log.scrollTop=log.scrollHeight;
 }
 async function sync(){
  if(busy||!valid()||document.hidden)return;
  busy=true;
  try{
   const t=await api({action:'sync'});if(!valid()||t.id!==id)return;
   thread=t;unread=t.unread||[];paint();
   if(status.textContent.startsWith('Reconnecting'))status.textContent='';
   const n=t.messages.filter(m=>m.role!==role).at(-1)?.n;
   const seen=!panel.hidden&&document.hasFocus()&&!document.hidden&&log.scrollHeight-log.scrollTop-log.clientHeight<20;
   if(n&&n>t.mine[seen?1:0]){
    const ack=await api({action:'ack',n,seen});if(valid()&&thread===t){thread=ack;paint();}
   }
  }catch{if(valid())status.textContent='Reconnecting… Check your connection.';}
  finally{busy=false;}
 }
 launch.onclick=()=>{launch.hidden=true;panel.hidden=false;log.scrollTop=log.scrollHeight;void sync();};
 $('#close').onclick=()=>{launch.hidden=false;panel.hidden=true;};
 send.onclick=async()=>{
  const text=draft.value.trim();if(!text||sending||!valid())return;
  const ids=all?.checked?active.map(s=>s.id):null;
  if(ids&&!ids.length){status.textContent='No active students.';return;}
  if(ids&&!confirm('Send to '+ids.length+' active students?\n'+active.map(s=>s.name).join(', ')+'\n\n'+text))return;
  sending=true;send.disabled=true;status.textContent='Sending…';
  try{
   const result=await api({action:'send',text,ids});
   if(!valid())return;
   if(result.failed?.length){status.textContent='Could not send to '+context().students.filter(s=>result.failed.includes(s.id)).map(s=>s.name).join(', ')+'. Retry privately.';}
   else{status.textContent=ids?'Announcement sent to '+ids.length+'.':'';if(draft.value.trim()===text)draft.value='';}
   if(ids){all.checked=false;all.onchange();}else if(result.id===id){thread=result;paint();log.scrollTop=log.scrollHeight;}
   void sync();
  }catch(e){status.textContent=e.message||'Check chat before retrying.';}
  finally{sending=false;send.disabled=false;}
 };
 root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&e.target===draft&&!e.shiftKey&&!e.isComposing){e.preventDefault();send.click();}});
 paint();void sync();const timer=setInterval(sync,3500);
 return ()=>{alive=false;clearInterval(timer);host.remove();};
}
