/* 閲覧者のセーブや管理データに触れない、外フィールド専用の戦闘。 */
(() => {
  const settings=window.MORJIA_FIELD?.encounters;if(!settings?.enabled)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),wrap=document.querySelector('#screen-wrap');
  const panel=document.createElement('section');panel.id='field-battle';panel.hidden=true;panel.tabIndex=-1;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','モルジアスライムとの戦闘');
  panel.innerHTML='<div class="battle-scene"><canvas width="320" height="176" aria-hidden="true"></canvas><p class="battle-enemy-name"></p></div><div class="battle-player battle-frame"><img src="assets/morjia-face.png" alt=""><div class="battle-player-copy"><div class="battle-player-line"><strong>モルジア</strong><small>HP <span class="battle-hp"></span></small></div><div class="battle-hp-track" role="meter" aria-label="モルジアのHP" aria-valuemin="0"><span></span></div></div></div><button type="button" class="battle-message battle-frame" aria-label="戦闘のメッセージを進める"><span aria-hidden="true"></span><i aria-hidden="true" hidden>▼</i></button><div class="battle-commands" role="group" aria-label="戦闘コマンド"><button type="button" data-command="fight">たたかう</button><button type="button" data-command="run">にげる</button></div><p class="visually-hidden battle-announcement" aria-live="polite" aria-atomic="true"></p>';
  wrap.append(panel);
  const $=selector=>panel.querySelector(selector),canvas=$('canvas'),ctx=canvas.getContext('2d'),messageButton=$('.battle-message'),messageText=$('.battle-message span'),nextMark=$('.battle-message i'),announcement=$('.battle-announcement'),fight=$('[data-command="fight"]'),run=$('[data-command="run"]');
  let bridge=null,sprite=null,loaded=false,failed=false,active=false,phase='idle',epoch=0,typing=null,actionTimer=null,fullText='',letters=[],typed=0,next=null,hit=null,frame=0,outcome=null;
  let hp=settings.player.hp,enemyHp=settings.enemy.hp;
  const random=([min,max])=>min+Math.floor(Math.random()*(max-min+1));
  const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
  function controls(enabled){fight.disabled=run.disabled=!enabled;}
  function stopTyping(){clearInterval(typing);typing=null;}
  function finishText(){stopTyping();typed=letters.length;messageText.textContent=fullText;nextMark.hidden=!next;announcement.textContent=fullText;}
  function say(text,after=null){
    stopTyping();fullText=text;letters=Array.from(text);typed=0;next=after;nextMark.hidden=true;messageText.textContent='';announcement.textContent='';
    if(motion.matches){finishText();return;}
    const token=epoch;messageText.textContent=letters[typed++]||'';
    typing=setInterval(()=>{if(token!==epoch||!active){stopTyping();return;}messageText.textContent+=letters[typed++]||'';if(typed>=letters.length)finishText();},32);
  }
  function advance(){if(!active)return;if(typing){finishText();return;}if(next){const action=next;next=null;nextMark.hidden=true;action();}}
  function updateHp(){
    $('.battle-hp').textContent=hp+' / '+settings.player.hp;const meter=$('.battle-hp-track');meter.setAttribute('aria-valuenow',hp);meter.setAttribute('aria-valuemax',settings.player.hp);meter.querySelector('span').style.width=hp/settings.player.hp*100+'%';
  }
  function later(action){const token=epoch;clearTimeout(actionTimer);actionTimer=setTimeout(()=>{actionTimer=null;if(active&&token===epoch)action();},motion.matches?0:210);}
  function commands(){phase='command';controls(true);say('どうする？');fight.focus({preventScroll:true});}
  function finish(result){
    if(!active)return;epoch++;stopTyping();clearTimeout(actionTimer);actionTimer=null;cancelAnimationFrame(frame);active=false;phase='idle';outcome=result;panel.hidden=true;controls(false);bridge?.finish(result);
  }
  function victory(){phase='victory';hit=null;controls(false);say('モルジアスライムを\nたおした！',()=>finish('won'));messageButton.focus({preventScroll:true});}
  function enemyTurn(){
    phase='enemy-attack';controls(false);hit={target:'player',start:performance.now()};
    later(()=>{const damage=random(settings.enemy.damage);hp=Math.max(0,hp-damage);updateHp();say('スライムの　こうげき！\n'+damage+'の　ダメージ！',()=>{if(hp){commands();return;}phase='rest';say('モルジアは\nひとやすみした。',()=>finish('rested'));});messageButton.focus({preventScroll:true});});
  }
  function attack(){
    if(!active||phase!=='command')return;phase='player-attack';controls(false);stopTyping();next=null;nextMark.hidden=true;messageText.textContent='モルジアの　こうげき！';hit={target:'enemy',start:performance.now()};
    later(()=>{const damage=random(settings.player.damage);enemyHp=Math.max(0,enemyHp-damage);say('モルジアの　こうげき！\n'+damage+'の　ダメージ！',()=>enemyHp?enemyTurn():victory());messageButton.focus({preventScroll:true});});
  }
  function escape(){
    if(!active||!['command','intro'].includes(phase))return;phase='escape';controls(false);hit=null;say('モルジアは\nにげだした！',()=>finish('escaped'));messageButton.focus({preventScroll:true});
  }
  function draw(now){
    if(!active)return;ctx.imageSmoothingEnabled=false;
    rect('#bce3e5',0,0,320,176);rect('#cde9e4',0,41,320,26);rect('#e0edcf',0,67,320,20);
    for(let i=0;i<16;i++){const x=i*23-13,h=12+(i*7%4)*4;rect('#75966d',x,86-h,28,h+8);rect('#8fad77',x+4,88-h,20,h-2);rect('#acc48b',x+8,88-h,12,4);}
    rect('#94b47a',0,92,320,84);rect('#a6c286',0,99,320,77);rect('#b6ce91',0,124,320,52);
    for(let i=0;i<31;i++){const x=(i*47+9)%320,y=105+(i*17)%67;rect(i%3?'#90af74':'#c5d99c',x,y,3,1);rect('#9fbc80',x+2,y-2,1,2);}
    rect('#98b67a',105,151,110,6);rect('#9ebc80',114,157,92,2);
    const age=hit?now-hit.start:999,enemyHit=hit?.target==='enemy'&&age<220,offset=motion.matches?0:Math.round(Math.sin(now/430)),width=104,height=Math.round(width*sprite.height/sprite.width),shake=enemyHit&&!motion.matches?Math.round(Math.sin(age*.08)*3):0;
    if(phase!=='victory'){ctx.drawImage(sprite,160-width/2+shake,151-height-offset,width,height+offset);}
    if(hit?.target==='player'&&age<220){rect('#fff2cb',2,102,2,43);rect('#fff2cb',316,102,2,43);}
    frame=requestAnimationFrame(draw);
  }
  const image=new Image();image.onload=()=>{
    const source=document.createElement('canvas');source.width=image.width;source.height=image.height;const c=source.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);const pixels=c.getImageData(0,0,image.width,image.height).data;let x0=image.width,y0=image.height,x1=-1,y1=-1;
    for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++)if(pixels[(y*image.width+x)*4+3]>100){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
    if(x1<x0){failed=true;return;}sprite=document.createElement('canvas');sprite.width=64;sprite.height=Math.round(64*(y1-y0+1)/(x1-x0+1));const b=sprite.getContext('2d');b.imageSmoothingEnabled=false;b.drawImage(image,x0,y0,x1-x0+1,y1-y0+1,0,0,sprite.width,sprite.height);loaded=true;
  };image.onerror=()=>{failed=true;};image.src=settings.enemy.image;
  fight.addEventListener('click',attack);run.addEventListener('click',escape);messageButton.addEventListener('click',advance);$('.battle-scene').addEventListener('click',advance);
  window.addEventListener('keydown',event=>{
    if(!active)return;const key=event.key;if(!['Tab','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' ','Escape','w','a','s','d','W','A','S','D'].includes(key))return;
    event.preventDefault();event.stopImmediatePropagation();if(event.repeat)return;
    if(key==='Tab'){const buttons=[messageButton,...(phase==='command'?[fight,run]:[])],i=buttons.indexOf(document.activeElement);buttons[(i+(event.shiftKey?-1:1)+buttons.length)%buttons.length].focus({preventScroll:true});return;}
    if(key==='Escape'){if(phase==='command')escape();else advance();return;}
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','a','d','A','D','w','s','W','S'].includes(key)){if(phase==='command')(document.activeElement===fight?run:fight).focus({preventScroll:true});return;}
    if(typing){finishText();return;}if(phase==='command'){if(document.activeElement===run)escape();else attack();}else advance();
  },true);
  window.MorjiaFieldBattle={connect(value){bridge=value;},start(){
    if(!bridge||active||!loaded)return false;epoch++;active=true;phase='command';outcome=null;hit=null;hp=settings.player.hp;enemyHp=settings.enemy.hp;panel.hidden=false;$('.battle-enemy-name').textContent=settings.enemy.name;updateHp();controls(true);say('あおい　モルジアスライムが\nあらわれた！');fight.focus({preventScroll:true});draw(performance.now());return true;
  },get active(){return active;},get ready(){return loaded;},get failed(){return failed;},get state(){return {active,phase,hp,maxHp:settings.player.hp,enemyHp,enemyMaxHp:settings.enemy.hp,typing:!!typing,outcome};}};
})();
