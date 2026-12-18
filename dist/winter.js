/* Richmount seasonal artwork, rendered procedurally. No libraries, network requests,
   private data or hit targets. Motion pauses in background tabs. */
(()=>{
  'use strict';
  const canvas=document.getElementById('richmountWinter');
  const toggle=document.getElementById('winterToggle');
  if(!canvas||!toggle)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const key='richmount-winter-effects-v1';
  function winterSeason(){
    try {const month=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Ulaanbaatar',month:'numeric'}).format(new Date()));return month>=11||month<=3;}
    catch {const month=new Date().getMonth();return month>=10||month<=2;}
  }
  let preference=null;
  try{preference=localStorage.getItem(key);}catch{}
  let enabled=preference==='on'||(preference!=='off'&&winterSeason());
  let width=0,height=0,dpr=1,flakes=[],raf=0,last=0,elapsed=1.8,printPause=false;
  const rand=(a,b)=>a+(b-a)*Math.random();
  const state=toggle.querySelector('.winter-state');
  function size(){
    width=Math.max(1,canvas.clientWidth||innerWidth);height=Math.max(1,canvas.clientHeight||innerHeight);
    dpr=Math.min(devicePixelRatio||1,1.6);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const amount=Math.min(125,Math.max(36,Math.round(width*height/10500)));
    flakes=Array.from({length:amount},()=>newFlake(true));
  }
  function newFlake(randomY=false){return {x:rand(0,width),y:randomY?rand(0,height):rand(-35,-5),r:rand(1.1,3.9),speed:rand(23,64),drift:rand(-18,18),phase:rand(0,Math.PI*2),alpha:rand(.48,.83)};}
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
  function deer(x,y,phase,rudolph=false){
    ctx.save();ctx.translate(x,y+Math.sin(phase)*2.4);
    const fur='#9f633b',light='#ca9058',dark='#6b432f',cream='#f4d4aa';
    leg(-18,6,phase+Math.PI,true);leg(16,6,phase,true);
    // Tail, torso and chest.
    path([[-27,-3],[-39,-11],[-36,-1],[-27,3]],dark);ellipse(-4,0,30,14,fur);
    ellipse(-4,-4,23,7,light);ellipse(19,1,10,13,cream);
    path([[16,7],[15,-7],[21,-24],[31,-30],[39,-25],[27,-4],[26,11]],fur);
    ellipse(34,-25,13,9,fur,-.16);ellipse(44,-22,12,6,cream,.08);
    path([[30,-30],[20,-38],[21,-27],[28,-24]],fur);path([[32,-32],[42,-41],[40,-30]],dark);
    // Branched antlers in warm ivory with visible dark contour.
    line([[30,-31],[26,-41],[26,-50],[21,-57]],'#5c4936',2.3);
    line([[26,-42],[19,-47],[15,-46]],'#5c4936',1.8);
    line([[26,-49],[31,-55],[31,-60]],'#5c4936',1.8);
    line([[36,-33],[39,-43],[39,-51],[44,-58]],'#71563d',2.2);
    line([[39,-44],[47,-47],[50,-52]],'#71563d',1.8);
    line([[39,-51],[34,-57]],'#71563d',1.7);
    circle(37,-26,2.4,'#252422');circle(37.6,-26.6,.8,'#fff');
    circle(54,-23,rudolph?4.5:3.5,rudolph?'#d64046':'#382923');if(rudolph)circle(55,-24.2,1.3,'#ffb4ae');
    // Harness, gold bell, and articulated near-side legs.
    line([[17,-13],[26,0],[25,9]],'#b42c32',3.8);circle(25,2,3.5,'#e9b84e');
    leg(-18,6,phase,false);leg(17,6,phase+Math.PI,false);
    ctx.restore();
  }
  function sleigh(x,y,phase){
    ctx.save();ctx.translate(x,y+Math.sin(phase*.65)*1.2);
    // Curved gold runners, red sleigh with a hand-painted trim.
    ctx.beginPath();ctx.moveTo(-54,24);ctx.quadraticCurveTo(-53,32,-42,33);ctx.lineTo(39,33);ctx.quadraticCurveTo(58,32,61,20);ctx.strokeStyle='#9e672d';ctx.lineWidth=5;ctx.lineCap='round';ctx.stroke();ctx.strokeStyle='#efbc5c';ctx.lineWidth=2.3;ctx.stroke();
    line([[-33,20],[-33,31]],'#d6a34b',3);line([[27,20],[27,31]],'#d6a34b',3);
    // Gift sack behind Santa.
    ellipse(-31,-13,17,24,'#a47443',-.23);ellipse(-32,-28,11,8,'#b98d5a',-.12);
    line([[-41,-26],[-26,-29]],'#e9be74',3);
    // Santa in the seat: coat, belt, cheek, face, beard, traditional hat.
    ellipse(3,-11,22,24,'#ac2637');ellipse(7,-13,17,23,'#c83142');
    ellipse(-1,-21,8,13,'#e8ece6',-.15);
    path([[-15,0],[23,0],[21,8],[-11,8]],'#342c2a');path([[5,-1],[14,-1],[14,7],[5,7]],'#daaa4e');path([[8,1],[11,1],[11,5],[8,5]],'#342c2a');
    circle(9,-35,13,'#f5c6a0');ellipse(12,-29,13,9,'#f8faf7',.2);ellipse(11,-24,8,7,'#fff');
    circle(17,-37,1.9,'#292723');circle(21,-33,3.1,'#e59f83');
    // Hat leans backwards, trimmed in white.
    path([[-4,-42],[1,-54],[-11,-64],[-23,-58],[-10,-54],[12,-55],[18,-43]],'#c72f40');
    ellipse(7,-43,16,4.4,'#fff',.08);circle(-22,-58,5.1,'#fff');
    // Forward arm and gloved hand holding the reins; the bend changes each stride.
    const handY=-7+Math.sin(phase)*1.4;
    line([[16,-19],[27,-13],[39,handY]],'#ab2637',10);
    line([[31,-12],[35,-9]],'#fff',8);circle(40,handY,4.8,'#453832');
    // Sleigh side covers lower body; gold edge and curled front.
    ctx.beginPath();ctx.moveTo(-56,-9);ctx.quadraticCurveTo(-48,14,-32,18);ctx.lineTo(30,18);ctx.quadraticCurveTo(48,15,54,-1);ctx.lineTo(56,-8);ctx.quadraticCurveTo(45,1,37,1);ctx.lineTo(-41,1);ctx.closePath();
    ctx.fillStyle='#a52538';ctx.fill();ctx.strokeStyle='#d8a645';ctx.lineWidth=2.7;ctx.stroke();
    line([[-45,6],[-28,11],[23,11],[38,7]],'#edc56f',2.2);
    circle(-28,10,1.8,'#f3d170');circle(0,10,1.8,'#f3d170');circle(25,10,1.8,'#f3d170');
    ctx.restore();
  }
  function parade(t){
    // A short, quiet visit on a loop. Small on phones so it never hides the lesson.
    const scale=width<540?.62:width<850?.78:.96;
    const span=350*scale,speed=width<540?72:112;
    const travel=(width+span+60)/speed,period=travel+4.5,cycle=t%period;
    if(cycle>travel)return;
    const x=-span+55+cycle*speed;
    const y=Math.min(107,Math.max(74,height*.125))+Math.sin(t*.8)*5;
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.globalAlpha=.95;
    const step=t*8.7;
    // Golden connecting traces behind the animals, then staggers of gallop.
    line([[38,-8],[75,-4],[130,-3],[207,-3],[285,-3]],'#b78c46',1.65);
    line([[38,-6],[72,4],[130,4],[207,4],[285,4]],'#c9954d',1.02);
    deer(108,0,step+.65);deer(190,-2,step+1.65);deer(272,-4,step+2.8,true);
    sleigh(0,3,step);
    // Fine sparkling flecks behind the runner; entirely decorative.
    for(let i=0;i<7;i++){const p=(t*.9+i/7)%1;ctx.globalAlpha=(1-p)*.65;circle(-55-p*50,25+Math.sin(i*2+t*3)*6,1.3+p*.7,'#f0c568');}
    ctx.restore();
  }
  function paint(now){
    if(!enabled||motion.matches||document.hidden||printPause){raf=0;last=0;return;}
    const dt=last?Math.min(.05,(now-last)/1000):0;last=now;elapsed+=dt;
    ctx.clearRect(0,0,width,height);for(const f of flakes)snow(f,dt,elapsed);parade(elapsed);
    raf=requestAnimationFrame(paint);
  }
  function sync(){
    toggle.disabled=motion.matches;toggle.setAttribute('aria-pressed',String(enabled&&!motion.matches));state.textContent=enabled&&!motion.matches?'ON':'OFF';
    toggle.title=motion.matches?'Winter motion is disabled by your reduced-motion setting':enabled?'Pause snow and Santa':'Let it snow';
    const active=enabled&&!motion.matches&&!printPause;
    canvas.hidden=!active;
    if(active&&!document.hidden){if(!raf){size();last=0;raf=requestAnimationFrame(paint);}}
    else if(raf){cancelAnimationFrame(raf);raf=0;last=0;}
    if(!active)ctx.clearRect(0,0,width,height);
  }
  toggle.hidden=false;
  toggle.addEventListener('click',()=>{if(motion.matches)return;enabled=!enabled;try{localStorage.setItem(key,enabled?'on':'off');}catch{}sync();});
  motion.addEventListener?.('change',sync);
  addEventListener('resize',()=>{if(!canvas.hidden)size();},{passive:true});
  document.addEventListener('visibilitychange',sync);
  addEventListener('beforeprint',()=>{printPause=true;sync();});
  addEventListener('afterprint',()=>{printPause=false;sync();});
  sync();
})();
