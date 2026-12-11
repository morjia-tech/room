/* 草地をドット状の暗転で閉じ、戦闘画面へつなぐ。明るい点滅は使わない。 */
(() => {
  'use strict';
  const wrap=document.querySelector('#screen-wrap'),room=document.querySelector('#room'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const overlay=document.createElement('div');overlay.id='field-encounter';overlay.hidden=true;overlay.setAttribute('aria-hidden','true');const canvas=document.createElement('canvas');overlay.append(canvas);wrap.append(overlay);const ctx=canvas.getContext('2d');
  let active=false,committed=false,snapshot=null,frame=0,last=0,elapsed=0,commit=null,reduced=false;
  const length=()=>reduced?190:850,commitAt=()=>reduced?80:550;
  function clear(){cancelAnimationFrame(frame);active=false;overlay.hidden=true;snapshot=null;commit=null;ctx.clearRect(0,0,canvas.width,canvas.height);}
  function cancel(){if(!active)return;const hadBattle=committed;clear();if(!hadBattle)window.MorjiaRoomSound?.setScene('field');}
  function paint(){
    const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
    if(committed){ctx.fillStyle=`rgba(0,0,0,${Math.max(0,1-(elapsed-commitAt()-60)/(length()-commitAt()-60))})`;ctx.fillRect(0,0,w,h);return;}
    if(snapshot){const zoom=reduced?1:1+Math.min(1,elapsed/550)*.035;ctx.drawImage(snapshot,(w-w*zoom)/2,(h-h*zoom)/2,w*zoom,h*zoom);}
    if(reduced){ctx.fillStyle=`rgba(0,0,0,${Math.min(1,elapsed/80)})`;ctx.fillRect(0,0,w,h);return;}
    ctx.fillStyle=`rgba(0,0,0,${Math.min(.23,elapsed/650)})`;ctx.fillRect(0,0,w,h);const progress=Math.max(0,Math.min(1,(elapsed-110)/400)),tile=16;
    ctx.fillStyle='#000';for(let y=0;y<h;y+=tile)for(let x=0;x<w;x+=tile){const order=(x/w+y/h)/2,amount=Math.max(0,Math.min(1,(progress*1.35-order)*5));if(amount){const size=Math.ceil(tile*amount),dx=Math.floor((tile-size)/2);ctx.fillRect(x+dx,y+dx,size,size);}}
  }
  function tick(now){
    if(!active)return;const delta=document.hidden?0:Math.min(50,Math.max(0,now-last));last=now;elapsed+=delta;
    if(!committed&&elapsed>=commitAt()){
      try{if(commit?.()===false){cancel();return;}}catch{cancel();return;}committed=true;
      canvas.width=384;canvas.height=288;snapshot=null;
    }
    paint();if(elapsed>=length()){clear();return;}frame=requestAnimationFrame(tick);
  }
  function start(action){
    if(active)return false;active=true;committed=false;commit=action;elapsed=0;last=performance.now();reduced=motion.matches;
    canvas.width=room.width;canvas.height=room.height;snapshot=document.createElement('canvas');snapshot.width=room.width;snapshot.height=room.height;snapshot.getContext('2d').drawImage(room,0,0);overlay.hidden=false;
    window.MorjiaRoomSound?.rest();window.MorjiaRoomSound?.setScene('battle');paint();frame=requestAnimationFrame(tick);return true;
  }
  window.addEventListener('keydown',event=>{if(active&&!event.target.closest?.('#sound-toggle')){event.preventDefault();event.stopImmediatePropagation();}},true);
  window.addEventListener('pagehide',cancel);document.addEventListener('visibilitychange',()=>{last=performance.now();});
  window.MorjiaEncounterTransition={start,cancel,get active(){return active;},get state(){return {active,committed,elapsed,duration:length()};}};
})();
