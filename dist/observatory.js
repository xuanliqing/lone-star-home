'use strict';
// Window dust in daylight, stars and short-lived trails under the open dome.
// The stars use the same centre-crop as the two backgrounds.
(() => {
 const canvas=document.getElementById('sky'), ctx=canvas.getContext('2d');
 if(!ctx)return;
 const body=document.body,reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let w,h,frame=0,then=null,t=0,night=Number(body.dataset.background==='night'),shiftTimer;
 let seed=2391;
 function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
 const points=Array.from({length:176},()=>({
  x:random(),y:random(),phase:random()*Math.PI*2,speed:.27+random()*.9,size:.38+random()**3*1.52
 }));
 const flare=document.createElement('canvas');
 flare.width=flare.height=48;
 const lamp=flare.getContext('2d'),light=lamp.createRadialGradient(24,24,0,24,24,24);
 for(const [at,color] of [[0,'#fff'],[.12,'#fff8e8'],[.23,'#ffeccc9f'],[.5,'#fff1ca33'],[1,'#ffe5bc00']])light.addColorStop(at,color);
 lamp.fillStyle=light;lamp.fillRect(0,0,48,48);
 function spark(x,y,size,alpha){
  const d=size*5;
  ctx.globalAlpha=alpha;
  ctx.drawImage(flare,x-d,y-d,d*2,d*2);
 }
 function paint(){
  ctx.clearRect(0,0,w,h);
  const width=Math.max(w,h*2.216),height=width/2.216;
  const left=(w-width)/2,top=(h-height)/2;
  for(const p of points){
   const twinkle=.5+.5*Math.sin(t*p.speed*2+p.phase);
   const dx=Math.sin(t*p.speed*.38+p.phase)*19;
   const dy=Math.sin(t*p.speed*.7+p.phase)*6;
   const x=w*p.x+dx*(1-night),y=h*p.y*.93+dy+(1-night)*20*Math.cos(.28*t+p.phase);
   const brightness=.1+twinkle**3*(.65+night*.21);
   spark(x,y,p.size,brightness);
   if(p.size>1.55&&brightness>.57){
    ctx.globalAlpha=(brightness-.57)*1.5;
    ctx.fillStyle='#fff9eb';
    ctx.fillRect(x-.5,y-6,1,12);ctx.fillRect(x-4,y-.5,8,1);
   }
  }
  if(night>.002){
   for(const [x,y,r,period,offset] of [[.15,.06,.54,8,2],[.53,.04,1,6.7,0],[.75,.01,2.42,10.5,5],[.33,.1,1.26,9.4,4]]){
    const u=((t+offset)%period)/2.2;
    if(u>1)continue;
    const glow=Math.sin(Math.PI*u)**2*night;
    ctx.save();ctx.translate(left+x*width,top+y*height);ctx.rotate(r);
    ctx.translate(width*.18*u,0);
    const trail=ctx.createLinearGradient(-width*.107,0,0,0);
    trail.addColorStop(0,'#f6deff00');trail.addColorStop(.8,'#dddfff83');trail.addColorStop(1,'#fffce9');
    ctx.globalAlpha=glow;ctx.fillStyle=trail;ctx.fillRect(-width*.107,-.64,width*.107,1.28);
    spark(0,0,3.1,glow);ctx.restore();
   }
   // Track three eccentric rings about the observatory's pivot.
   const phase=t*.32;
   for(let i=0;i<3;i++){
    const theta=phase*(i===1?-1:1)+i*2;
    ctx.save();ctx.translate(left+width*.44,top+height*.31);ctx.rotate(i*1.11-.14);
    ctx.beginPath();ctx.ellipse(0,0,width*.084,width*.018,0,theta-.84,theta);
    ctx.strokeStyle='#f6db93';ctx.lineWidth=1;ctx.globalAlpha=.32*night;ctx.stroke();
    spark(Math.cos(theta)*width*.084,Math.sin(theta)*width*.018,2.9,night*.88);
    ctx.restore();
   }
  }
  ctx.globalAlpha=1;
 }
 function resize(){
  w=innerWidth;h=innerHeight;
  const ratio=Math.min(devicePixelRatio,1.5,1920/w);
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  paint();
 }
 function tick(now){
  const delta=then===null?0:now-then;
  if(then===null||delta>=31){
   const dt=Math.min(delta,120)*.001;
   t+=dt;then=now;
   const direction=body.dataset.background==='night'?1:-1;
   night=Math.max(0,Math.min(1,night+direction*dt*.5));
   paint();
  }
  frame=requestAnimationFrame(tick);
 }
 function sync(){
  const still=reduce.matches||body.classList.contains('reduce-motion');
  if(still){night=Number(body.dataset.background==='night');paint()}
  if(still||document.hidden||document.querySelector('dialog[open]')){
   cancelAnimationFrame(frame);frame=0;then=null;
  }else if(!frame)frame=requestAnimationFrame(tick);
 }
 body.addEventListener('scenechange',()=>{
  clearTimeout(shiftTimer);
  body.classList.add('scene-shifting');
  shiftTimer=setTimeout(()=>body.classList.remove('scene-shifting'),1300);
  sync();
 });
 const observer=new MutationObserver(sync);
 observer.observe(body,{attributes:true,attributeFilter:['class']});
 document.querySelectorAll('dialog').forEach(el=>observer.observe(el,{attributes:true,attributeFilter:['open']}));
 addEventListener('resize',resize);
 document.addEventListener('visibilitychange',sync);
 reduce.addEventListener('change',sync);
 resize();sync();
})();
