const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
let callbacks=new Map(),next=1,draws=0,paradeDraws=0,spriteDraws=0,spriteReady=false;const events={},docEvents={},toggleEvents={},motionEvents={},labels=[];
const ctx=new Proxy({}, {get:(_t,k)=>k==='clearRect'||k==='fill'||k==='stroke'?()=>{draws++}:()=>{},set:()=>true});
const canvas={hidden:true,clientWidth:1280,clientHeight:800,getContext:()=>ctx};
const state={textContent:''};
const toggle={hidden:true,querySelector:()=>state,setAttribute:(k,v)=>toggle[k]=v,addEventListener:(k,f)=>toggleEvents[k]=f};
const motion={matches:false,addEventListener:(k,f)=>motionEvents[k]=f};
const paradeCtx=new Proxy({}, {get:(_t,k)=>k==='fillText'?(text)=>labels.push(text):k==='drawImage'?(_image,x,y,w,h)=>{spriteDraws++;assert.ok(w>0&&h<=112);}:k==='fill'||k==='stroke'?()=>{paradeDraws++}:()=>{},set:()=>true});
const scene={hidden:true},paradeCanvas={clientWidth:1000,clientHeight:112,getContext:()=>paradeCtx};
const classes=new Set();let value;const mockDoc={hidden:false,body:{classList:{toggle:(k,v)=>v?classes.add(k):classes.delete(k)}},getElementById:id=>({richmountWinter:canvas,winterToggle:toggle,winterScene:scene,winterParade:paradeCanvas})[id],addEventListener:(k,f)=>docEvents[k]=f,dispatchEvent:e=>docEvents[e.type]?.(e)};
const context={Event:class{constructor(type){this.type=type}},Image:class{get complete(){return spriteReady}get naturalWidth(){return spriteReady?780:0}get naturalHeight(){return spriteReady?260:0}},document:mockDoc,innerWidth:1280,innerHeight:800,devicePixelRatio:2,matchMedia:()=>motion,localStorage:{getItem:()=>null,setItem:(_,v)=>value=v},Intl:{DateTimeFormat:()=>({format:()=> '12'})},Date,Math,addEventListener:(k,f)=>events[k]=f,requestAnimationFrame:f=>{const id=next++;callbacks.set(id,f);return id},cancelAnimationFrame:id=>callbacks.delete(id)};
vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/winter.js','utf8'),context);
assert.equal(canvas.hidden,false);assert.equal(scene.hidden,false);assert.ok(classes.has('winter-decorations'));assert.equal(toggle['aria-pressed'],'true');assert.equal(state.textContent,'ON');
function frame(t){const prev=[...callbacks];callbacks.clear();for(const [id,f] of prev)f(t);}
frame(0);frame(17);assert.ok(draws>100);assert.ok(paradeDraws>50);assert.equal(paradeCanvas.height,Math.round(112*1.6));assert.equal(callbacks.size,1);
spriteReady=true;frame(34);assert.ok(spriteDraws>0);assert.equal(callbacks.size,1);
assert.ok(labels.includes('Richmount'));assert.ok(labels.includes('MERRY CHRISTMAS'));
docEvents['richmount-winter-names']({detail:['Naran-Iveedui','Raymund','Erkhes','RAYMUND']});
labels.length=0;frame(51);assert.ok(labels.includes('Naran-Iveedui'));assert.ok(!labels.some(v=>/raymund/i.test(v)));
// Run through multiple parade cycles; all eligible names must appear.
for(let t=101;t<=28001;t+=50)frame(t);
assert.ok(labels.includes('Erkhes'));assert.ok(!labels.some(v=>/raymund/i.test(v)));
docEvents['richmount-winter-names']({detail:[]});labels.length=0;frame(28051);assert.ok(labels.includes('Richmount'));assert.ok(!labels.includes('Erkhes'));
toggleEvents.click();assert.equal(canvas.hidden,true);assert.equal(scene.hidden,true);assert.ok(!classes.has('winter-decorations'));assert.equal(callbacks.size,0);assert.equal(value,'off');
toggleEvents.click();assert.equal(canvas.hidden,false);assert.equal(value,'on');assert.equal(callbacks.size,1);
events.beforeprint();assert.equal(canvas.hidden,true);assert.equal(scene.hidden,true);events.afterprint();assert.equal(canvas.hidden,false);assert.equal(scene.hidden,false);
mockDoc.hidden=true;docEvents.visibilitychange();assert.equal(callbacks.size,0);mockDoc.hidden=false;docEvents.visibilitychange();assert.equal(callbacks.size,1);
motion.matches=true;motionEvents.change();assert.equal(canvas.hidden,true);assert.equal(callbacks.size,0);assert.equal(state.textContent,'OFF');
console.log('Passed: snow and sleigh drawing, toggle, no motion when hidden or printing, reduced-motion setting.');



// Exercise account/roster gating, without using a real student or teacher account.
const classroomContext={teacherPages:{},CLASSROOM_API:'https://teacher.test',location:{origin:'https://teacher.test'},Set};
vm.createContext(classroomContext);
const classroom=fs.readFileSync(__dirname+'/../dist/classroom.js','utf8').replace(/^import .*;\n/gm,'').replace(/^export /gm,'');
vm.runInContext(classroom+'\nglobalThis.testBanner={winterBannerNames,teacher,setClient:c=>client=c,setLoggingOut:v=>loggingOut=v};',classroomContext);
const fixture=classroomContext.testBanner;
const readNames=()=>Array.from(fixture.winterBannerNames());
fixture.teacher.students=[{name:'Ari Example',active:1},{name:'Raymund Example',active:1},{name:'Bataar Example',active:1},{name:'Archived Example',active:0}];
assert.deepEqual(readNames(),[]);
fixture.teacher.loggedIn=true;assert.deepEqual(readNames(),['Ari','Bataar']);
fixture.setLoggingOut(true);assert.deepEqual(readNames(),[]);fixture.setLoggingOut(false);
classroomContext.location.origin='https://student.test';
fixture.setClient({info:()=>({apiBase:'https://teacher.test',student:{name:'Ari Example',passwordChangeRequired:false}})});
assert.deepEqual(readNames(),['Ari']);
fixture.setClient({info:()=>({apiBase:'https://teacher.test',student:{name:'Raymund Example',passwordChangeRequired:false}})});
assert.deepEqual(readNames(),[]);
fixture.setClient({info:()=>({apiBase:'https://teacher.test',student:null})});
assert.deepEqual(readNames(),[]);
console.log('Passed: festive banners, teacher roster cycling, exclusion, guest and student privacy.');
