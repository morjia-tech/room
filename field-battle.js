/* 採用した横長の戦闘UI。終了後はフィールドの表示と操作へ戻す。 */
(() => {
  const settings=window.MORJIA_FIELD?.encounters;if(!settings?.enabled)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),wrap=document.querySelector('#screen-wrap');
  const panel=document.createElement('section');panel.id='field-battle';panel.hidden=true;panel.tabIndex=-1;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','モルジアスライムとの戦闘');
  panel.innerHTML='<div class="battle-scene"><canvas width="384" height="288" aria-hidden="true"></canvas><p class="battle-enemy-name"></p></div><div class="battle-player battle-frame"><div class="battle-player-copy"><div class="battle-player-line"><strong>モルジア</strong><small>HP <span class="battle-hp"></span></small></div></div></div><button type="button" class="battle-message battle-frame" aria-label="戦闘のメッセージを進める"><span aria-hidden="true"></span><i aria-hidden="true" hidden>▼</i></button><div class="battle-commands battle-frame" role="group" aria-label="戦闘コマンド"><button type="button" data-command="fight">たたかう</button><button type="button" data-command="run">にげる</button></div><p class="visually-hidden battle-announcement" aria-live="polite" aria-atomic="true"></p>';
  wrap.append(panel);
  const $=selector=>panel.querySelector(selector),canvas=$('canvas'),ctx=canvas.getContext('2d'),messageButton=$('.battle-message'),messageText=$('.battle-message span'),nextMark=$('.battle-message i'),announcement=$('.battle-announcement'),fight=$('[data-command="fight"]'),run=$('[data-command="run"]');
  let bridge=null,sprite=null,loaded=false,failed=false,active=false,phase='idle',epoch=0,typing=null,actionTimer=null,fullText='',letters=[],typed=0,next=null,hit=null,frame=0,outcome=null;
  let hp=settings.player.hp,enemyHp=settings.enemy.hp,previousAspect='';
  const prepared=()=>loaded&&window.MorjiaBattleBackground?.ready;
  const updateFont=()=>panel.style.setProperty('--battle-font',Math.max(14,Math.min(24,Math.round(wrap.clientWidth/32/2)*2))+'px');
  new ResizeObserver(updateFont).observe(wrap);updateFont();
  const random=([min,max])=>min+Math.floor(Math.random()*(max-min+1));
  const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
  function controls(enabled){fight.disabled=run.disabled=!enabled;panel.dataset.phase=enabled?"command":"message";}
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
    $('.battle-hp').textContent=hp;
  }
  function later(action){const token=epoch;clearTimeout(actionTimer);actionTimer=setTimeout(()=>{actionTimer=null;if(active&&token===epoch)action();},motion.matches?0:210);}
  function commands(){phase='command';controls(true);stopTyping();next=null;announcement.textContent='コマンドを選んでください。';fight.focus({preventScroll:true});}
  function finish(result){
    if(!active)return;epoch++;stopTyping();clearTimeout(actionTimer);actionTimer=null;cancelAnimationFrame(frame);active=false;phase='idle';outcome=result;panel.hidden=true;controls(false);wrap.style.aspectRatio=previousAspect;window.MorjiaRoomSound?.setScene(window.MorjiaField?.state.view==='field'?'field':'room');window.dispatchEvent(new Event('resize'));bridge?.finish(result);
  }
  function victory(){phase='victory';hit=null;controls(false);say(settings.enemy.name+'を\nたおした！',()=>finish('won'));messageButton.focus({preventScroll:true});}
  function enemyTurn(){
    phase='enemy-attack';controls(false);hit={target:'player',start:performance.now()};
    later(()=>{const damage=random(settings.enemy.damage);hp=Math.max(0,hp-damage);updateHp();say(settings.enemy.name+'の　こうげき！\n'+damage+'の　ダメージ！',()=>{if(hp){commands();return;}phase='rest';say('モルジアは\nひとやすみした。',()=>finish('rested'));});messageButton.focus({preventScroll:true});});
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
    window.MorjiaBattleBackground.draw(ctx);
    ctx.save();ctx.globalAlpha=.26;rect('#344c2f',150,173,84,3);rect('#344c2f',144,174,96,3);ctx.restore();
    const age=hit?now-hit.start:999,enemyHit=hit?.target==='enemy'&&age<220,offset=motion.matches?0:Math.round(Math.sin(now/430)),width=96,height=Math.round(width*sprite.height/sprite.width),shake=enemyHit&&!motion.matches?Math.round(Math.sin(age*.08)*3):0;
    if(phase!=='victory')ctx.drawImage(sprite,192-width/2+shake,174-height-offset,width,height+offset);
    if(hit?.target==='player'&&age<220){rect('#fff2cb',2,109,2,43);rect('#fff2cb',380,109,2,43);}
    frame=requestAnimationFrame(draw);
  }
  let imageEpoch=0,currentImage='';
  function configure(url){
    if(currentImage===url)return;currentImage=url;loaded=false;failed=false;const token=++imageEpoch,image=new Image();
    if(new URL(url,document.baseURI).origin!==location.origin)image.crossOrigin='anonymous';
    const fallback=()=>{if(token!==imageEpoch)return;if(url!=='assets/enemies/morjia-slime-blue-v1.png')configure('assets/enemies/morjia-slime-blue-v1.png');else failed=true;};
    image.onload=()=>{if(token!==imageEpoch)return;try{
      const source=document.createElement('canvas');source.width=image.width;source.height=image.height;const c=source.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);const pixels=c.getImageData(0,0,image.width,image.height).data;let x0=image.width,y0=image.height,x1=-1,y1=-1;
      for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++)if(pixels[(y*image.width+x)*4+3]>100){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
      if(x1<x0){fallback();return;}sprite=document.createElement('canvas');sprite.width=64;sprite.height=Math.round(64*(y1-y0+1)/(x1-x0+1));const b=sprite.getContext('2d');b.imageSmoothingEnabled=false;b.drawImage(image,x0,y0,x1-x0+1,y1-y0+1,0,0,sprite.width,sprite.height);loaded=true;
    }catch{fallback();}};image.onerror=fallback;image.src=url;
  }
  configure(settings.enemy.image);
  fight.addEventListener('click',attack);run.addEventListener('click',escape);for(const button of [fight,run])button.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'&&active&&phase==='command')button.focus({preventScroll:true});});messageButton.addEventListener('click',advance);$('.battle-scene').addEventListener('click',advance);
  window.addEventListener('keydown',event=>{
    if(!active)return;const key=event.key;if(!['Tab','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' ','Escape','w','a','s','d','W','A','S','D'].includes(key))return;
    event.preventDefault();event.stopImmediatePropagation();if(event.repeat)return;
    if(key==='Tab'){const buttons=phase==='command'?[fight,run]:[messageButton],i=buttons.indexOf(document.activeElement);buttons[(i+(event.shiftKey?-1:1)+buttons.length)%buttons.length].focus({preventScroll:true});return;}
    if(key==='Escape'){if(phase==='command')escape();else advance();return;}
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','a','d','A','D','w','s','W','S'].includes(key)){if(phase==='command')(document.activeElement===fight?run:fight).focus({preventScroll:true});return;}
    if(typing){finishText();return;}if(phase==='command'){if(document.activeElement===run)escape();else attack();}else advance();
  },true);
  window.MorjiaFieldBattle={configure,connect(value){bridge=value;},start(){
    if(!bridge||active||!prepared())return false;epoch++;active=true;window.MorjiaRoomSound?.setScene('battle');previousAspect=wrap.style.aspectRatio;wrap.style.aspectRatio='4 / 3';window.dispatchEvent(new Event('resize'));updateFont();phase='command';outcome=null;hit=null;hp=settings.player.hp;enemyHp=settings.enemy.hp;panel.hidden=false;$('.battle-enemy-name').textContent=settings.enemy.name;updateHp();controls(true);stopTyping();next=null;announcement.textContent=settings.enemy.name+'が　あらわれた！';fight.focus({preventScroll:true});draw(performance.now());return true;
  },get active(){return active;},get ready(){return !!prepared();},get failed(){return failed||!!window.MorjiaBattleBackground?.failed;},get state(){return {active,phase,hp,maxHp:settings.player.hp,enemyHp,enemyMaxHp:settings.enemy.hp,typing:!!typing,outcome};}};
})();
