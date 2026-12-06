(() => {
  const motions=window.MorjiaCatMotions,grid=document.querySelector('#motion-grid'),descriptions={ears:'音がしたかな。片耳ずつ、ぴくっ。',tail:'のんびり、しっぽを ゆらゆら。',look:'左を見て、右を見て。なにかいる？',sniff:'気になるにおい。くん、くん。'};
  const cards=motions.kinds.map(kind=>{const card=document.createElement('section');card.className='motion-card';const title=document.createElement('h2');title.textContent=kind.name;const canvas=document.createElement('canvas');canvas.width=canvas.height=128;canvas.setAttribute('aria-label',kind.name+'のアニメーション');const p=document.createElement('p');p.textContent=descriptions[kind.id];card.append(title,canvas,p);grid.append(card);return {...kind,canvas,context:canvas.getContext('2d')};});
  let facing=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,time=0,last=0,ready=false;
  const pause=document.querySelector('#motion-pause');function pauseLabel(){pause.textContent=paused?'再生する':'一時停止';pause.setAttribute('aria-pressed',String(paused));}pauseLabel();pause.addEventListener('click',()=>{paused=!paused;pauseLabel();});
  document.querySelectorAll('[data-facing]').forEach(button=>button.addEventListener('click',()=>{facing=Number(button.dataset.facing);document.querySelectorAll('[data-facing]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));}));
  function draw(now){
    if(last&&!paused&&!document.hidden)time+=Math.min(now-last,70);last=now;
    if(ready)for(const card of cards){const c=card.context;c.clearRect(0,0,128,128);c.fillStyle='#10203b';c.fillRect(0,0,128,128);c.fillStyle='#263a4e';c.fillRect(12,110,104,1);c.fillStyle='#152d47';c.fillRect(12,111,104,8);c.fillStyle='#37434c';c.fillRect(44,105,40,3);const cycle=card.duration+1300,elapsed=time%cycle;motions.renderAt(c,64,108,facing,elapsed<card.duration?card.id:null,elapsed/card.duration,3);}
    requestAnimationFrame(draw);
  }
  window.MorjiaCatSprites.load().then(data=>{motions.prepare(data);ready=true;document.querySelector('#motion-loading').hidden=true;}).catch(()=>{document.querySelector('#motion-loading').textContent='ねこの素材を読み込めませんでした。ページを開き直してください。';});
  requestAnimationFrame(draw);
})();
