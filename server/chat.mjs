// One serialized queue per learner on the classroom web service.
export function createChat({store,fail,clock,liveOverview}){
 const threads=new Map(),queues=new Map();
 const read=async key=>JSON.parse((await store('settings:get',{key})).setting?.value||'null');
 const save=(key,v)=>store('settings:set',{key,value:JSON.stringify(v)});
 async function run(id,role,action,body){
  const key='chat:'+id;
  let state=threads.get(id);
  if(!state){
   const head=await read(key)||{n:0,t:[0,0],s:[0,0]};
   state={head,messages:null};threads.set(id,state);
  }
  let {head}=state;
  if(action==='summary')return {id,last:head.n,seen:head.t[1],incoming:head.studentLast||0};
  const slot=n=>key+':'+(n%21);
  if(!state.messages){
   const messages=[];
   for(let n=Math.max(1,head.n-19);n<=head.n;n+=5){
    messages.push(...await Promise.all(Array.from({length:Math.min(5,head.n-n+1)},(_,i)=>read(slot(n+i)))));
   }
   state.messages=messages.filter(Boolean);
  }
  if(action==='send'){
   const n=head.n+1,m={n,role,text:body.text,at:clock(),announcement:!!body.ids};
   await save(slot(n),m);
   head={...head,n,...(role==='s'?{studentLast:n}:{})};
   await save(key,head);state.messages=[...state.messages.slice(-19),m];state.head=head;
  }
  if(action==='ack'){
   const n=body.n;
   if(!Number.isSafeInteger(n)||n<1||n>head.n)fail(400,'Invalid receipt.');
   const [d,s]=head[role],next=[Math.max(d,n),body.seen===true?Math.max(s,n):s];
   if(next[0]!==d||next[1]!==s){head={...head,[role]:next};await save(key,head);state.head=head;}
  }
  return {id,messages:state.messages,mine:head[role],other:head[role==='t'?'s':'t']};
 }
 function queue(id,...args){
  const job=(queues.get(id)||Promise.resolve()).then(()=>run(id,...args));
  const done=job.catch(()=>{}).finally(()=>{if(queues.get(id)===done)queues.delete(id);});
  queues.set(id,done);return job;
 }
 return async (studentId,body)=>{
  if(!body||!['sync','send','ack'].includes(body.action))fail(400,'Invalid chat request.');
  const {action}=body;
  if(action==='send'){
   const value=typeof body.text==='string'?body.text.trim():'';
   if(!value||value.length>300||JSON.stringify(value).length>800)fail(400,'Enter a message up to 300 characters.');
   body.text=value;
  }
  if(studentId){
   if(body.ids||body.id)fail(403,'Private replies only.');
   return queue(studentId,'s',action,body);
  }
  const students=liveOverview((await store('live:roster')).rows,clock());
  if(body.ids){
   if(action!=='send'||!Array.isArray(body.ids)||!body.ids.length)fail(400,'Select active students.');
   const ids=[...new Set(body.ids)];
   if(ids.some(id=>!students.some(s=>s.id===id&&s.connected&&s.status!=='away')))fail(409,'Active students changed. Refresh the roster and try again.');
   const results=await Promise.allSettled(ids.map(id=>queue(id,'t',action,body)));
   return {failed:ids.filter((_,i)=>results[i].status==='rejected')};
  }
  if(!students.some(s=>s.id===body.id))fail(404,'Select a student.');
  const thread=await queue(body.id,'t',action,body);
  if(action==='sync')thread.unread=(await Promise.all(students.map(s=>queue(s.id,'t','summary')))).filter(s=>s.incoming>s.seen).map(s=>s.id);
  return thread;
 };
}
