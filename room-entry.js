/* 音の確認 → タイトル → 本物の部屋・フィールド。プレビューは入口を省略する。 */
(() => {
  'use strict';
  const screen=document.querySelector('#screen-wrap'),room=document.querySelector('#room'),title=document.querySelector('#room-title-screen'),canvas=document.querySelector('#room-title-canvas'),start=document.querySelector('#room-title-start'),announcement=document.querySelector('#room-title-announcement');
  const c=canvas.getContext('2d'),art=document.createElement('canvas');art.width=320;art.height=256;const brush=art.getContext('2d');
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),preview=parent!==window&&new URLSearchParams(location.search).get('draft')==='1';
  let phase=preview?'complete':'consent',ready=false,fontsReady=!document.fonts,prepared=false,frame=0,last=0,time=0,visibleAt=null,coverTimer=0,holdTimer=0,fadeTimer=0,holdReady=false,lastLoading='',keyboardFocus=true;
  const titleText=()=>String(window.MorjiaContent?.data.room.title||'モルジアのへや');
  const canShow=()=>ready&&fontsReady&&window.MorjiaCatMotions?.ready;
  function timers(){clearTimeout(coverTimer);clearTimeout(holdTimer);clearTimeout(fadeTimer);}
  function stopPainting(){cancelAnimationFrame(frame);frame=0;}
  function setPhase(value){phase=value;screen.dataset.entry=value;title.dataset.phase=value;}
  function focusTitle(){if(phase!=='title'||!canShow())return false;start.classList.toggle('is-keyboard-focus',keyboardFocus);start.focus({preventScroll:true});return true;}
  function finish(){
    timers();stopPainting();setPhase('complete');title.hidden=true;title.setAttribute('aria-hidden','true');room.removeAttribute('inert');
    screen.classList.remove('room-enter-waiting','room-enter-fading');
    if(!preview){announcement.textContent='ゲームを始めました。';room.focus({preventScroll:true});}
  }
  function reveal(){
    if(phase!=='waiting'||!holdReady||!ready||window.MorjiaField?.initializing)return;
    if(motion.matches){finish();return;}
    setPhase('fading');screen.classList.remove('room-enter-waiting');screen.classList.add('room-enter-fading');fadeTimer=setTimeout(finish,900);
  }
  function rect(color,x,y,w,h){brush.fillStyle=color;brush.fillRect(x,y,w,h);}
  function text(value,size,y,color,shadow=false){
    brush.font=size+'px "MORJIA Futogo",monospace';brush.textAlign='center';brush.fillStyle=color;
    if(shadow){brush.fillStyle='#654c2f';brush.fillText(value,162,y+2);brush.fillStyle=color;}brush.fillText(value,160,y);
  }
  function paint(now){
    rect('#151313',0,0,320,256);brush.imageSmoothingEnabled=false;
    if(!canShow()){
      const status=document.querySelector('#loading')?.textContent.trim()||'…',lines=[];let line='';brush.font='12px "MORJIA Futogo",monospace';
      for(const letter of status){if(brush.measureText(line+letter).width>260){lines.push(line);line='';}line+=letter;}if(line)lines.push(line);
      lines.forEach((value,index)=>text(value,12,126+(index-(lines.length-1)/2)*20,'#ffe9bd'));
      if(lastLoading!==status){announcement.textContent=status;lastLoading=status;}
    }else{
      if(!prepared){prepared=true;visibleAt=now;start.disabled=false;document.querySelector('#room-title-heading').textContent=titleText();announcement.textContent='タイトル画面です。画面のどこでも押して始められます。';focusTitle();}
      for(const [i,[x,y]]of [[59,51],[265,67],[47,164],[261,189]].entries()){brush.globalAlpha=.13+(motion.matches?0:Math.sin(time/2200+i)**2*.07);rect('#efcca4',x,y,1,1);}brush.globalAlpha=1;
      text('MORJIA',10,35,'#bca68b');let size=24;const name=titleText().replace(/\s+/g,' ');brush.font=size+'px "MORJIA Futogo",monospace';while(size>12&&brush.measureText(name).width>270){size--;brush.font=size+'px "MORJIA Futogo",monospace';}
      text(name,size,87,'#ffe9bd',true);
      window.MorjiaCatMotions.renderAt(brush,160,179,0,motion.matches?null:'tail',motion.matches?0:time%2600/2600,2);
      brush.globalAlpha=motion.matches?1:.55+Math.sin(time/900)**2*.45;text('はじめる',16,216,'#ffe9bd');brush.globalAlpha=1;
    }
    const width=screen.getBoundingClientRect().width,scale=Math.min(.92,Math.max(.75,.75+(500-width)/900))*Math.min(1,760/Math.max(1,width));
    const w=Math.round(320*scale),h=Math.round(256*scale);c.imageSmoothingEnabled=false;c.fillStyle='#151313';c.fillRect(0,0,320,256);c.drawImage(art,Math.round((320-w)/2),Math.round((256-h)/2),w,h);
    if(prepared&&!motion.matches){const alpha=1-Math.min(1,(now-visibleAt)/600);if(alpha>0){c.fillStyle=`rgba(21,19,19,${alpha})`;c.fillRect(0,0,320,256);}}
  }
  function tick(now){
    frame=0;if(phase!=='title'||document.hidden)return;time+=Math.min(80,Math.max(0,now-last));last=now;paint(now);frame=requestAnimationFrame(tick);
  }
  function restartPainting(){stopPainting();last=performance.now();if(phase==='title'&&!document.hidden)frame=requestAnimationFrame(tick);}
  function showTitle(){
    if(preview)return;if(phase!=='consent')return;setPhase('title');title.hidden=false;title.removeAttribute('aria-hidden');start.hidden=false;start.disabled=!canShow();restartPainting();focusTitle();
  }
  function startGame(){
    if(phase!=='title'||!canShow())return;stopPainting();start.disabled=true;start.hidden=true;screen.classList.add('room-enter-waiting');
    if(motion.matches){title.hidden=true;setPhase('waiting');holdReady=true;reveal();return;}
    setPhase('covering');title.classList.add('is-leaving');coverTimer=setTimeout(()=>{title.hidden=true;title.setAttribute('aria-hidden','true');setPhase('waiting');holdTimer=setTimeout(()=>{holdReady=true;reveal();},150);},360);
  }
  if(preview){title.hidden=true;title.setAttribute('aria-hidden','true');}else{room.setAttribute('inert','');screen.classList.add('room-enter-waiting');}
  if(window.MorjiaField?.initializing)screen.classList.add('room-enter-waiting');
  document.addEventListener('morjia-enter',showTitle);
  document.addEventListener('morjia-room-ready',()=>{ready=true;if(preview){if(!window.MorjiaField?.initializing)finish();}else if(phase==='title')restartPainting();else reveal();});
  document.addEventListener('morjia-initial-scene-ready',()=>{if(preview)finish();else reveal();});
  screen.addEventListener('animationend',event=>{if(phase==='fading'&&event.animationName==='morjia-room-entry'&&event.target===screen)finish();});
  start.addEventListener('click',startGame);document.addEventListener('visibilitychange',restartPainting);
  document.addEventListener('pointerdown',()=>{keyboardFocus=false;start.classList.remove('is-keyboard-focus');},{capture:true,passive:true});
  document.addEventListener('keydown',event=>{if(['Tab','Enter',' '].includes(event.key)){keyboardFocus=true;start.classList.add('is-keyboard-focus');}},true);
  motion.addEventListener('change',()=>{if(motion.matches&&['covering','waiting','fading'].includes(phase)){timers();title.hidden=true;setPhase('waiting');holdReady=true;reveal();}else restartPainting();});
  if(document.fonts)document.fonts.load('24px "MORJIA Futogo"').catch(()=>{}).finally(()=>{fontsReady=true;if(phase==='title')restartPainting();});
  window.MorjiaRoomEntry={focusTitle,get active(){return !preview&&phase!=='complete';},get phase(){return phase;}};
})();
