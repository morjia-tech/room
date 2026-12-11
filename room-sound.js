/* 足音と、部屋・フィールド・戦闘のBGM。音を許可するまでは音声を取得しない。 */
(() => {
  'use strict';
  const key='morjia-room-sound-v1',volume=.65,musicMix=.7,button=document.querySelector('#sound-toggle');
  const tracks={room:'assets/audio/picopico-disco-8bit.mp3',field:'assets/audio/asayake-8bit.mp3',battle:'assets/audio/witch-level-up-8bit.mp3'};
  let musicVolume=.22,footstepVolume=1.25,scene=window.MorjiaField?.initializing?'field':'room';
  const Audio=window.AudioContext||window.webkitAudioContext,prompt=document.querySelector('#sound-prompt');
  const preview=parent!==window&&new URLSearchParams(location.search).get('draft')==='1';
  let awaitingChoice=!!prompt&&!preview,enabled=true,context=null,master=null,noise=null,distance=0,step=0,lastFoot=-Infinity;
  let current=null,musicEpoch=0,loadingUrl='',musicError=false;
  const cache=new Map(),positions=new Map(),sources=new Set(),cacheBudget=64*1024*1024;
  try{enabled=localStorage.getItem(key)!=='off';}catch{}
  if(preview){prompt?.remove();enabled=false;}
  const selected=()=>tracks[scene];
  function updateButton(){
    if(!button)return;const on=enabled&&!awaitingChoice&&!!Audio;
    button.disabled=!Audio||awaitingChoice;button.setAttribute('aria-pressed',String(on));
    button.setAttribute('aria-label',Audio?(on?'音をオフにする（BGM・足音）':'音をオンにする（BGM・足音）'):'このブラウザでは音を使えません');
    button.title=musicError?'BGMを読み込めませんでした。音をオンにし直すと再試行します。':button.getAttribute('aria-label');
    button.dataset.sound=on?'on':'off';button.dataset.audioState=awaitingChoice?'waiting':enabled?(context?.state||'waiting'):'off';button.dataset.musicScene=scene;
    button.dataset.bgm=awaitingChoice?'waiting':!enabled?'off':musicError?'error':document.hidden?'paused':current?'playing':loadingUrl?'loading':'waiting';
  }
  function updateGain(){if(master&&context)master.gain.setTargetAtTime(enabled&&!document.hidden?volume:0,context.currentTime,.012);}
  function trimCache(){
    let size=[...cache.values()].reduce((n,entry)=>n+(entry.buffer?.length||0)*(entry.buffer?.numberOfChannels||0)*4,0);
    for(const [url,entry] of [...cache].sort((a,b)=>a[1].used-b[1].used)){
      if(size<=cacheBudget)break;if(url===selected()||url===current?.url||!entry.buffer)continue;
      size-=entry.buffer.length*entry.buffer.numberOfChannels*4;entry.buffer=null;
    }
  }
  function entryFor(url){if(!cache.has(url))cache.set(url,{bytes:null,bytesLoading:null,decoding:null,buffer:null,used:0});return cache.get(url);}
  async function bytesFor(url){
    const entry=entryFor(url);if(entry.bytes)return entry.bytes;
    if(!entry.bytesLoading)entry.bytesLoading=fetch(new URL(url,document.baseURI),{signal:AbortSignal.timeout(60000)}).then(r=>{if(!r.ok)throw Error('BGM unavailable');return r.arrayBuffer();}).then(bytes=>{entry.bytes=bytes;return bytes;}).finally(()=>{entry.bytesLoading=null;});
    return entry.bytesLoading;
  }
  async function bufferFor(url){
    const entry=entryFor(url);entry.used=performance.now();if(entry.buffer)return entry.buffer;
    if(!entry.decoding)entry.decoding=bytesFor(url).then(bytes=>context.decodeAudioData(bytes.slice(0))).then(buffer=>{entry.buffer=buffer;return buffer;}).finally(()=>{entry.decoding=null;trimCache();});
    return entry.decoding;
  }
  function stopMusic(fade=.12){
    if(!current)return;const playing=current;current=null;
    if(context&&playing.buffer.duration)positions.set(playing.url,(playing.offset+Math.max(0,context.currentTime-playing.startedAt))%playing.buffer.duration);
    const now=context?.currentTime||0;playing.gain.gain.cancelScheduledValues(now);playing.gain.gain.setValueAtTime(playing.gain.gain.value,now);playing.gain.gain.linearRampToValueAtTime(0,now+fade);
    try{playing.source.stop(now+fade+.01);}catch{}updateButton();
  }
  async function startMusic(){
    if(awaitingChoice||!enabled||document.hidden||!context||context.state!=='running'||!/^https?:$/.test(location.protocol))return;
    const url=selected(),token=musicEpoch;if(current?.url===url)return;
    loadingUrl=url;updateButton();
    try{
      const buffer=await bufferFor(url);
      if(token!==musicEpoch||url!==selected()||!enabled||document.hidden||context.state!=='running'||current?.url===url)return;
      stopMusic();const source=context.createBufferSource(),gain=context.createGain(),offset=(positions.get(url)||0)%buffer.duration;
      source.buffer=buffer;source.loop=true;gain.gain.value=0;gain.gain.linearRampToValueAtTime(musicVolume*musicMix,context.currentTime+.12);source.connect(gain);gain.connect(master);
      const playing={source,gain,buffer,url,offset,startedAt:context.currentTime};current=playing;sources.add(playing);source.start(0,offset);
      source.onended=()=>{source.disconnect();gain.disconnect();sources.delete(playing);if(current===playing)current=null;trimCache();updateButton();};
      musicError=false;trimCache();
      // 次の場面のMP3だけを先読み。大きなPCMは必要になるまで展開しない。
      if(enabled&&!document.hidden)for(const file of new Set(Object.values(tracks)))if(file!==url)void bytesFor(file).catch(()=>{});
    }catch{if(token===musicEpoch&&enabled)musicError=true;}
    finally{if(token===musicEpoch){loadingUrl='';updateButton();}}
  }
  async function unlock(){
    if(awaitingChoice||!enabled||!Audio)return false;
    try{
      if(!context||context.state==='closed'){
        stopMusic(0);for(const playing of sources){try{playing.source.disconnect();playing.gain.disconnect();}catch{}}sources.clear();
        context=new Audio();context.addEventListener('statechange',updateButton);master=context.createGain();master.gain.value=volume;master.connect(context.destination);
        noise=context.createBuffer(1,Math.ceil(context.sampleRate*.045),context.sampleRate);const samples=noise.getChannelData(0);let seed=8121;for(let i=0;i<samples.length;i++){seed=(seed*1664525+1013904223)>>>0;samples[i]=(seed/4294967296*2-1)*Math.exp(-i/samples.length*6);}
      }
      if(context.state!=='running')await context.resume();updateGain();updateButton();if(context.state==='running')void startMusic();return context.state==='running';
    }catch{updateButton();return false;}
  }
  function setScene(value){
    if(!Object.hasOwn(tracks,value)||scene===value)return;scene=value;musicEpoch++;loadingUrl='';musicError=false;stopMusic();
    if(value==='battle')positions.set(tracks.battle,0);updateButton();if(context)void startMusic();
  }
  function tone(type,from,to,start,duration,level){
    const osc=context.createOscillator(),gain=context.createGain();osc.type=type;osc.frequency.setValueAtTime(from,start);osc.frequency.exponentialRampToValueAtTime(to,start+duration);
    gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(level,start+.004);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);gain.gain.setValueAtTime(0,start+duration+.004);
    osc.connect(gain);gain.connect(master);osc.start(start);osc.stop(start+duration+.008);osc.onended=()=>{osc.disconnect();gain.disconnect();};
  }
  function grain(start,level){const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();source.buffer=noise;filter.type='lowpass';filter.frequency.value=1400;gain.gain.value=level;source.connect(filter);filter.connect(gain);gain.connect(master);source.start(start);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};}
  function footstep(start){step++;tone('sine',step%2?330:300,155,start,.065,.24*footstepVolume);grain(start,.11*footstepVolume);}
  function play(kind,material='wood'){
    if(kind!=='step'||awaitingChoice||!enabled||document.hidden||!context||context.state!=='running')return false;
    const now=context.currentTime;if(material==='cloth'||now-lastFoot<.16)return false;lastFoot=now;footstep(now+.006);return true;
  }
  function walk(amount,material='wood'){
    if(!enabled||!context||context.state!=='running'||material==='cloth'){distance=0;return;}
    if(!Number.isFinite(amount)||amount<=0||amount>24)return;distance+=amount;if(distance>=16){distance%=16;play('step',material);}
  }
  function rest(){distance=0;}
  function setEnabled(value){
    if(awaitingChoice)return;enabled=!!value;rest();musicEpoch++;loadingUrl='';musicError=false;if(!enabled)stopMusic(.04);
    try{localStorage.setItem(key,enabled?'on':'off');}catch{}updateButton();updateGain();if(enabled)void unlock();
  }
  function enterWithSound(value){
    if(!awaitingChoice)return;awaitingChoice=false;document.dispatchEvent(new Event('morjia-enter'));if(prompt.open)prompt.close();setEnabled(value);if(!window.MorjiaRoomEntry?.focusTitle?.())document.querySelector('#room')?.focus({preventScroll:true});
  }
  if(awaitingChoice){
    const yes=prompt.querySelector('#sound-start-on');yes.disabled=!Audio;yes.addEventListener('click',()=>enterWithSound(true));prompt.querySelector('#sound-start-off').addEventListener('click',()=>enterWithSound(false));
    prompt.addEventListener('cancel',event=>{event.preventDefault();enterWithSound(false);});prompt.addEventListener('close',()=>{if(awaitingChoice)enterWithSound(false);});prompt.showModal();
  }
  button?.addEventListener('click',()=>setEnabled(!enabled));
  const fromControl=event=>event.target instanceof Element&&event.target.closest('#sound-toggle');
  document.addEventListener('pointerdown',event=>{if(!fromControl(event))void unlock();},{capture:true,passive:true});
  document.addEventListener('keydown',event=>{if(!event.repeat&&!fromControl(event)&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','Enter',' '].includes(event.key))void unlock();},true);
  document.addEventListener('visibilitychange',()=>{rest();musicEpoch++;loadingUrl='';if(document.hidden)stopMusic(.04);updateGain();updateButton();if(!document.hidden&&enabled&&context)void unlock();});
  function configure(settings){
    musicVolume=settings.musicVolume??musicVolume;footstepVolume=settings.footstepVolume??footstepVolume;
    const old=selected();for(const [name,key] of [['room','roomMusicFile'],['field','fieldMusicFile'],['battle','battleMusicFile']])if(settings[key])tracks[name]=settings[key];
    if(!settings.roomMusicFile&&settings.musicFile&&settings.musicFile!=='assets/audio/8bit-game-menu.mp3')tracks.room=settings.musicFile;
    if(old!==selected()){musicEpoch++;loadingUrl='';musicError=false;stopMusic();if(context)void startMusic();}
    else if(current)current.gain.gain.setTargetAtTime(musicVolume*musicMix,context.currentTime,.02);updateButton();
  }
  updateButton();window.MorjiaRoomSound={configure,setScene,unlock,play,walk,rest,setEnabled,
    get enabled(){return enabled&&!awaitingChoice&&!!Audio;},get awaitingChoice(){return awaitingChoice;},
    get state(){return {scene,url:selected(),playingUrl:current?.url||'',playing:!!current,status:button?.dataset.bgm,loopingSources:sources.size};}};
})();
