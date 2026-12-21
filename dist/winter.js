/* Richmount seasonal artwork, rendered procedurally. No external libraries or requests,
   private data or hit targets. Motion pauses in background tabs. */
(()=>{
  'use strict';
  const canvas=document.getElementById('richmountWinter');
  const toggle=document.getElementById('winterToggle');
  const scene=document.getElementById('winterScene'), paradeCanvas=document.getElementById('winterParade');
  if(!canvas||!toggle||!scene||!paradeCanvas)return;
  const snowCtx=canvas.getContext('2d'),paradeCtx=paradeCanvas.getContext('2d');
  if(!snowCtx||!paradeCtx)return;
  let ctx=snowCtx;
  // This event contains only the names already authorized for this page.
  // Guests (including signed-out accounts) receive a generic greeting.
  let bannerNames=[], bannerEpoch=0;
  document.addEventListener('richmount-winter-names',event=>{
    const incoming=Array.isArray(event.detail)?event.detail:[];
    const names=[...new Set(incoming.filter(n=>typeof n==='string'&&!/raymund/i.test(n)).map(n=>n.trim().slice(0,80)).filter(Boolean))];
    if(names.join('\u0000')!==bannerNames.join('\u0000')){bannerNames=names;bannerEpoch=elapsed;}
  });
  // Same-origin original photographic cutout, used for both classroom roles.
  // Keep the procedural parade as an offline/loading fallback.
  const realisticParade=new Image();
  realisticParade.src='assets/winter-santa-real.png?v=20261221-snow3';
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const key='richmount-winter-effects-v1';
  function winterSeason(){
    try {const month=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Ulaanbaatar',month:'numeric'}).format(new Date()));return month>=11||month<=3;}
    catch {const month=new Date().getMonth();return month>=10||month<=2;}
  }
  let preference=null;
  try{preference=localStorage.getItem(key);}catch{}
  let enabled=preference==='on'||(preference!=='off'&&winterSeason());
  let width=0,height=0,paradeWidth=0,paradeHeight=0,dpr=1,flakes=[],raf=0,last=0,elapsed=1.8,printPause=false;
  const rand=(a,b)=>a+(b-a)*Math.random();
  const state=toggle.querySelector('.winter-state');
  function size(){
    width=Math.max(1,canvas.clientWidth||innerWidth);height=Math.max(1,canvas.clientHeight||innerHeight);
    dpr=Math.min(devicePixelRatio||1,1.6);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    snowCtx.setTransform(dpr,0,0,dpr,0,0);
    paradeWidth=Math.max(1,paradeCanvas.clientWidth);paradeHeight=Math.max(1,paradeCanvas.clientHeight);
    paradeCanvas.width=Math.round(paradeWidth*dpr);paradeCanvas.height=Math.round(paradeHeight*dpr);
    paradeCtx.setTransform(dpr,0,0,dpr,0,0);
    const amount=Math.min(150,Math.max(48,Math.round(width*height/9000)));
    flakes=Array.from({length:amount},()=>newFlake(true));
  }
  function newFlake(randomY=false){return {x:rand(0,width),y:randomY?rand(0,height):rand(-35,-5),r:rand(1.2,4.1),speed:rand(20,57),drift:rand(-18,18),phase:rand(0,Math.PI*2),alpha:rand(.54,.90)};}
  function circle(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();}
  function ellipse(x,y,rx,ry,color,rotate=0){ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotate,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
  function path(points,color,stroke=null,weight=1.3){
    ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(const [x,y] of points.slice(1))ctx.lineTo(x,y);ctx.closePath();ctx.fillStyle=color;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=weight;ctx.stroke();}
  }
  function line(points,color,weight=1.3){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(const [x,y] of points.slice(1))ctx.lineTo(x,y);ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();}
  // Six-arm crystalline flakes and softer powder dots. A subtle blue rim
  // keeps the white snow visible on Richmount's light lesson cards.
  function snow(f,dt,t){
    f.y+=f.speed*dt;f.x+=Math.sin(t*.75+f.phase)*dt*10+f.drift*dt;
    if(f.y>height+10)Object.assign(f,newFlake());
    if(f.x>width+8)f.x=-8;if(f.x<-8)f.x=width+8;
    ctx.save();ctx.globalAlpha=f.alpha;
    if(f.r>3.05){
      ctx.translate(f.x,f.y);ctx.rotate(f.phase+t*.16);ctx.strokeStyle='#9ec4d4';ctx.lineWidth=1.55;
      ctx.beginPath();for(let j=0;j<6;j++){const a=j*Math.PI/3;ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*f.r*1.65,Math.sin(a)*f.r*1.65);}ctx.stroke();
      ctx.strokeStyle='#fff';ctx.lineWidth=.9;ctx.stroke();
    }else{
      circle(f.x,f.y,f.r+.45,'#a3c4d1');circle(f.x,f.y,f.r,'#fff');
    }
    ctx.restore();
  }
  function leg(x,y,phase,far=false){
    const a=Math.sin(phase)*14,b=Math.sin(phase+1.35)*12;
    const kneeX=x+a*.56,kneeY=y+12+Math.sin(phase+.7)*3;
    const footX=kneeX+b,footY=y+24-Math.max(0,Math.cos(phase))*7;
    line([[x,y],[kneeX,kneeY],[footX,footY]],far?'#816044':'#80502d',far?3.1:4.2);
    line([[footX-1,footY],[footX+3.6,footY]],'#302a25',4);
  }
  // Rounded, original storybook characters: big eyes, tiny hooves,
  // soft fur details, rosy cheeks, and a bright red nose on the leader.
  function deer(x,y,phase,rudolph=false){
    ctx.save();ctx.translate(x,y+Math.sin(phase)*2.8);
    const fur='#ac7448',light='#dca870',dark='#714b36',cream='#f9dfb6';
    leg(-16,7,phase+Math.PI,true);leg(12,7,phase,true);
    ellipse(-29,-5,10,5,dark,-.55);ellipse(-33,-7,6,3,'#e5be88',-.55);
    ellipse(-6,-1,28,16,fur);ellipse(-7,-5,23,9,light);
    ellipse(14,3,11,13,cream);ellipse(22,-12,12,18,fur,.42);
    // Plush, oversized head and ears.
    ellipse(29,-28,20,17,fur,.10);
    ellipse(13,-38,11,6,dark,.55);ellipse(13,-38,7,3.5,'#edb8a0',.55);
    ellipse(41,-41,10,6,dark,-.55);ellipse(42,-41,6.3,3.3,'#edb8a0',-.55);
    line([[22,-42],[17,-51],[17,-57],[12,-63]],'#755944',3.0);
    line([[18,-53],[9,-54],[6,-59]],'#755944',2.4);
    line([[17,-57],[22,-63]],'#755944',2.1);
    line([[36,-42],[42,-51],[42,-58],[46,-64]],'#755944',3.0);
    line([[42,-52],[49,-54],[53,-59]],'#755944',2.4);
    line([[42,-58],[36,-63]],'#755944',2.1);
    // Rounded muzzle and cheek with a happy little smile.
    ellipse(43,-23,16,10,cream,.10);
    ellipse(35,-34,6.8,8.4,'#fffcf5',.12);ellipse(37,-34,3.8,5.4,'#302722',.12);
    circle(38,-36,1.7,'#fff');circle(36,-32,1,'#fff');
    ellipse(29,-24,4.8,3.1,'#e8a29a',.15);
    circle(57,-25,rudolph?6.0:4.2,rudolph?'#d93848':'#60402e');
    if(rudolph){circle(58.5,-26.8,2,'#ffafb0');}else circle(58,-26,1,'#c18a68');
    ctx.beginPath();ctx.moveTo(46,-18);ctx.quadraticCurveTo(50,-14,54,-19);ctx.strokeStyle='#986047';ctx.lineWidth=1.5;ctx.lineCap='round';ctx.stroke();
    // Festive red collar and bell.
    line([[12,-13],[27,-7]],'#b72c42',6.4);line([[12,-14],[27,-8]],'#ee6371',2);circle(26,-5,4.9,'#d59b2b');circle(25,-6,2.7,'#ffe3a0');line([[24,-2],[28,-2]],'#98662c',1.2);
    leg(-17,7,phase,false);leg(14,8,phase+Math.PI,false);
    ctx.restore();
  }

  function sleigh(x,y,phase){
    ctx.save();ctx.translate(x,y+Math.sin(phase*.65)*1.2);
    // Rounded polished gold runners.
    ctx.beginPath();ctx.moveTo(-56,23);ctx.quadraticCurveTo(-54,34,-40,34);ctx.lineTo(38,34);ctx.quadraticCurveTo(59,33,62,19);ctx.strokeStyle='#b27e36';ctx.lineWidth=5.6;ctx.lineCap='round';ctx.stroke();ctx.strokeStyle='#ffe394';ctx.lineWidth=2.4;ctx.stroke();
    line([[-33,20],[-33,32]],'#d6a34b',3.6);line([[27,20],[27,32]],'#d6a34b',3.6);
    // Soft gift sack and a small wrapped present behind Santa.
    ellipse(-32,-14,21,26,'#a97848',-.24);ellipse(-33,-25,16,14,'#bb905c',-.20);
    line([[-43,-30],[-27,-29]],'#edcc80',3.3);
    path([[-49,-14],[-35,-14],[-35,2],[-49,2]],'#64a9a5');line([[-42,-14],[-42,2]],'#f5d16e',3);line([[-49,-7],[-35,-7]],'#f5d16e',3);
    // Chibi Santa: cuddly round coat, big face, a fluffy beard, rosy cheeks.
    ellipse(4,-10,24,24,'#a7253b');ellipse(9,-11,21,23,'#db4050');
    ellipse(-2,-13,6,16,'#fff9f4',-.14);
    path([[-17,0],[24,0],[22,7],[-13,7]],'#3e3131');path([[5,-1],[14,-1],[14,8],[5,8]],'#eaba56');path([[8,1],[11,1],[11,5],[8,5]],'#3e3131');
    circle(7,-35,18,'#f7c8a6');circle(-10,-34,5,'#f7c8a6');
    // Fluffy beard, sideburn and moustache.
    circle(-5,-31,7,'#fffdfb');circle(2,-24,10,'#fffdfb');circle(11,-22,11,'#fffdfb');circle(18,-25,7,'#fffdfb');
    ellipse(9,-31,7,3.4,'#fffdfb',-.25);ellipse(20,-31,6,3.1,'#fffdfb',.2);
    circle(6,-39,2.5,'#352a29');circle(18,-39,2.5,'#352a29');
    circle(6.7,-39.7,.85,'#fff');circle(18.6,-39.8,.85,'#fff');ellipse(-1,-34,4.2,2.7,'#ef9da1');ellipse(21,-34,4,2.6,'#ef9da1');circle(14,-34,4,'#e9aa89');
    ctx.beginPath();ctx.arc(13,-27,4.2,.08,Math.PI-.08);ctx.strokeStyle='#ab645d';ctx.lineWidth=1.35;ctx.stroke();
    // Santa's floppy cap has extra round white trim and pom-pom.
    ctx.beginPath();ctx.moveTo(-9,-46);ctx.quadraticCurveTo(-5,-59,-18,-63);ctx.quadraticCurveTo(-12,-68,0,-61);ctx.quadraticCurveTo(20,-66,24,-45);ctx.closePath();ctx.fillStyle='#d9374c';ctx.fill();
    ellipse(7,-45,18,5.4,'#fffdf9',.04);circle(-20,-62,6.5,'#fffdfb');circle(-22,-63,2.7,'#eef7fa');
    const handY=-7+Math.sin(phase)*1.4;line([[16,-16],[29,-10],[39,handY]],'#d7374d',11);line([[31,-10],[35,-8]],'#fff9f4',8.5);circle(40,handY,5.4,'#514040');
    // Red sled with gold edging and playful dots, lowered side leaves the face visible.
    ctx.beginPath();ctx.moveTo(-56,-8);ctx.quadraticCurveTo(-49,15,-31,19);ctx.lineTo(31,19);ctx.quadraticCurveTo(49,15,55,-2);ctx.lineTo(57,-9);ctx.quadraticCurveTo(45,1,37,1);ctx.lineTo(-41,1);ctx.closePath();
    ctx.fillStyle='#bd2f46';ctx.fill();ctx.strokeStyle='#e3bb62';ctx.lineWidth=2.9;ctx.stroke();
    line([[-45,6],[-28,11],[23,11],[38,7]],'#ffe19a',2.2);
    for(const px of [-28,-14,0,14,28])circle(px,10,1.6,'#f9d883');
    ctx.restore();
  }
  // A velvet, gold-edged Christmas pennant trails the sleigh on two cords.
  // Keep it in the same clipped top strip as the reindeer.
  function bannerWidth(){return Math.min(255,Math.max(162,paradeWidth*.48));}
  function greeting(lap){return bannerNames.length?bannerNames[lap%bannerNames.length]:'Richmount';}
  function banner(anchorX,anchorY,t,w,label){
    const h=paradeHeight<100?49:58,gap=16,x=anchorX-gap-w;
    const y=Math.max(4,Math.min(paradeHeight-h-10,paradeHeight*.50-h*.5+Math.sin(t*3)*1.6));
    ctx.save();ctx.globalAlpha=1;
    // Gold ropes are tied to the back of the sleigh; the small forked tail
    // and subtle billow make the banner feel like fabric in the breeze.
    line([[anchorX,anchorY],[x+w,y+8]],'#9a773d',1.7);
    line([[anchorX,anchorY+5],[x+w,y+h-8]],'#c5a45e',1.7);
    ctx.shadowColor='#48322444';ctx.shadowBlur=3;ctx.shadowOffsetY=2;
    ctx.beginPath();ctx.moveTo(x+3,y+2);ctx.quadraticCurveTo(x+w*.53,y-3,x+w,y+2);
    ctx.lineTo(x+w,y+h-2);ctx.quadraticCurveTo(x+w*.53,y+h+3,x+3,y+h-2);
    ctx.lineTo(x+14,y+h*.5);ctx.closePath();
    const fabric=ctx.createLinearGradient?ctx.createLinearGradient(x,y,x,y+h):null;
    if(fabric?.addColorStop){fabric.addColorStop(0,'#b92f3f');fabric.addColorStop(.42,'#981c30');fabric.addColorStop(1,'#781426');}
    ctx.fillStyle=fabric||'#981c30';ctx.fill();ctx.strokeStyle='#d5ae5d';ctx.lineWidth=2.2;ctx.stroke();
    ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    line([[x+16,y+7],[x+w-6,y+7]],'#f1d79b',.85);
    line([[x+16,y+h-7],[x+w-6,y+h-7]],'#f1d79b',.85);
    const mid=x+w*.53;
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#ffe6a4';ctx.font='bold '+(h<55?10:12)+'px Georgia,serif';
    ctx.fillText('MERRY CHRISTMAS',mid,y+h*.29,w-36);
    ctx.fillStyle='#fffdf4';ctx.font='bold '+Math.min(h<55?18:22,Math.max(13,(w-36)/Math.max(1,label.length*.58)))+'px Georgia,serif';
    ctx.fillText(label,mid,y+h*.65,w-36);
    for(const starX of [x+22,x+w-15]){const starY=y+h*.53;line([[starX-3,starY],[starX+3,starY]],'#ffe3a0',1.2);line([[starX,starY-3],[starX,starY+3]],'#ffe3a0',1.2);}
    ctx.restore();
  }
  function parade(t){
    const clock=Math.max(0,t-bannerEpoch)+1.8,bw=bannerWidth(),gap=24;
    if(realisticParade.complete&&realisticParade.naturalWidth>0){
      const spriteH=Math.max(1,paradeHeight-16),spriteW=spriteH*realisticParade.naturalWidth/realisticParade.naturalHeight;
      const speed=paradeWidth<540?62:92,travel=(paradeWidth+spriteW+bw+gap+24)/speed,period=travel+2.2;
      const cycle=clock%period;if(cycle>travel)return;
      const x=-spriteW-12+cycle*speed,y=3+Math.sin(t*7.1)*1.7;
      banner(x+spriteW*.025,y+spriteH*.55,t,bw,greeting(Math.floor(clock/period)));
      ctx.save();ctx.translate(x+spriteW*.5,y+spriteH*.5);ctx.rotate(Math.sin(t*3.2)*.009);
      ctx.drawImage(realisticParade,-spriteW*.5,-spriteH*.5,spriteW,spriteH);
      ctx.restore();return;
    }
    const scale=paradeWidth<540?.56:paradeWidth<850?.65:.73;
    const span=355*scale,speed=paradeWidth<540?62:92;
    const travel=(paradeWidth+span+bw+gap+65)/speed,period=travel+2.2,cycle=clock%period;
    if(cycle>travel)return;
    const x=-span+55+cycle*speed;
    // The whole sleigh/antler silhouette stays inside the top strip.
    const y=paradeHeight*.60+Math.sin(t*.8)*1.6;
    banner(x-56*scale,y-7*scale,t,bw,greeting(Math.floor(clock/period)));
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.globalAlpha=.99;
    const step=t*8.2;
    line([[38,-8],[75,-4],[130,-3],[207,-3],[285,-3]],'#be9552',1.8);
    line([[38,-6],[72,4],[130,4],[207,4],[285,4]],'#d1aa67',1.1);
    deer(108,0,step+.65);deer(192,-2,step+1.65);deer(276,-4,step+2.8,true);
    sleigh(0,1,step);
    for(let i=0;i<7;i++){const p=(t*.9+i/7)%1;ctx.globalAlpha=(1-p)*.80;circle(-55-p*45,24+Math.sin(i*2+t*3)*5,1.5+p*.7,'#f0c568');}
    ctx.restore();
  }
  function paint(now){
    if(!enabled||motion.matches||document.hidden||printPause){raf=0;last=0;return;}
    const dt=last?Math.min(.05,(now-last)/1000):0;last=now;elapsed+=dt;
    ctx=snowCtx;ctx.clearRect(0,0,width,height);for(const f of flakes)snow(f,dt,elapsed);ctx=paradeCtx;ctx.clearRect(0,0,paradeWidth,paradeHeight);parade(elapsed);
    raf=requestAnimationFrame(paint);
  }
  function sync(){
    toggle.disabled=motion.matches;toggle.setAttribute('aria-pressed',String(enabled&&!motion.matches));state.textContent=enabled&&!motion.matches?'ON':'OFF';
    toggle.title=motion.matches?'Winter motion is disabled by your reduced-motion setting':enabled?'Pause snow and Santa':'Let it snow';
    const active=enabled&&!motion.matches&&!printPause;
    canvas.hidden=!active;scene.hidden=!active;document.body.classList.toggle('winter-decorations',active);
    if(active&&!document.hidden){if(!raf){size();last=0;raf=requestAnimationFrame(paint);}}
    else if(raf){cancelAnimationFrame(raf);raf=0;last=0;}
    if(!active){snowCtx.clearRect(0,0,width,height);paradeCtx.clearRect(0,0,paradeWidth,paradeHeight);}
  }
  toggle.hidden=false;
  toggle.addEventListener('click',()=>{if(motion.matches)return;enabled=!enabled;try{localStorage.setItem(key,enabled?'on':'off');}catch{}sync();});
  motion.addEventListener?.('change',sync);
  addEventListener('resize',()=>{if(!canvas.hidden)size();},{passive:true});
  document.addEventListener('visibilitychange',sync);
  addEventListener('beforeprint',()=>{printPause=true;sync();});
  addEventListener('afterprint',()=>{printPause=false;sync();});
  sync();
  document.dispatchEvent(new Event('richmount-winter-ready'));
})();


