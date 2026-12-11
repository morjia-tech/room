/* 足音とループBGM。操作前は音声の読み込みもAudioContextの作成もしない。 */
(() => {
  const key='morjia-room-sound-v1',volume=.65,button=document.querySelector('#sound-toggle');
  let musicFile='assets/audio/8bit-game-menu.mp3',musicVolume=.22,footstepVolume=1.25;
  const Audio=window.AudioContext||window.webkitAudioContext;
  const prompt=document.querySelector('#sound-prompt'),preview=window.parent!==window&&new URLSearchParams(location.search).get('draft')==='1';
  let awaitingChoice=!!prompt&&!preview;
  let enabled=true,context=null,master=null,noise=null,distance=0,step=0,lastFoot=-Infinity;
  let musicBuffer=null,musicLoading=null,musicSource=null,musicGain=null,musicOffset=0,musicStartedAt=0,musicError=false,musicEpoch=0;
  try{enabled=localStorage.getItem(key)!=='off';}catch{}
  if(preview){prompt?.remove();enabled=false;}
  function updateButton(){if(!button)return;const on=enabled&&!awaitingChoice&&!!Audio;button.disabled=!Audio||awaitingChoice;button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',Audio?(on?'音をオフにする（BGM・足音）':'音をオンにする（BGM・足音）'):'このブラウザでは音を使えません');button.title=musicError?'BGMを読み込めませんでした。ページを再読み込みしてください。':button.getAttribute('aria-label');button.dataset.sound=on?'on':'off';button.dataset.audioState=awaitingChoice?'waiting':enabled?(context?.state||'waiting'):'off';button.dataset.bgm=awaitingChoice?'waiting':!enabled?'off':musicError?'error':document.hidden?'paused':musicSource?'playing':musicLoading&&!musicBuffer?'loading':'waiting';}
  function updateGain(){if(!master||!context)return;const now=context.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(enabled&&!document.hidden ? volume : 0,now,.012);}
  function pauseMusic(){
    if(!musicSource)return;
    if(musicBuffer&&context)musicOffset=(musicOffset+Math.max(0,context.currentTime-musicStartedAt))%musicBuffer.duration;
    const source=musicSource;musicSource=null;source.onended=null;try{source.stop();}catch{}source.disconnect();
  }
  async function startMusic(){
    if(awaitingChoice||!enabled||document.hidden||!context||context.state!=='running'||musicSource||musicError||!/^https?:$/.test(location.protocol))return;
    try{
      // 操作が重なっても同じ読込を共有し、再生するループは常に1つにする。
      const token=musicEpoch;
      if(!musicLoading){musicLoading=fetch(new URL(musicFile,document.baseURI)).then(response=>{if(!response.ok)throw Error('BGM unavailable');return response.arrayBuffer();}).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>{if(token===musicEpoch)musicBuffer=buffer;return buffer;});updateButton();}
      const buffer=musicBuffer||await musicLoading;
      if(token!==musicEpoch||!enabled||document.hidden||context.state!=='running'||musicSource)return;
      const source=context.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(musicGain);source.start(0,musicOffset%buffer.duration);musicSource=source;musicStartedAt=context.currentTime;
      source.onended=()=>{source.disconnect();if(musicSource===source){musicSource=null;updateButton();}};updateButton();
    }catch{musicError=true;updateButton();}
  }
  async function unlock(){
    if(awaitingChoice||!enabled||!Audio)return false;
    try{
      if(!context||context.state==='closed'){pauseMusic();context=new Audio();context.addEventListener('statechange',updateButton);master=context.createGain();master.gain.value=volume;master.connect(context.destination);musicGain=context.createGain();musicGain.gain.value=musicVolume;musicGain.connect(master);noise=context.createBuffer(1,Math.ceil(context.sampleRate*.045),context.sampleRate);const samples=noise.getChannelData(0);let seed=8121;for(let i=0;i<samples.length;i++){seed=(seed*1664525+1013904223)>>>0;samples[i]=(seed/4294967296*2-1)*Math.exp(-i/samples.length*6);}}
      if(context.state!=='running')await context.resume();updateGain();updateButton();if(context.state==='running')void startMusic();return context.state==='running';
    }catch{updateButton();return false;}
  }
  function tone(type,from,to,start,duration,level){
    const osc=context.createOscillator(),gain=context.createGain();osc.type=type;osc.frequency.setValueAtTime(from,start);osc.frequency.exponentialRampToValueAtTime(to,start+duration);
    gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(level,start+.004);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);gain.gain.setValueAtTime(0,start+duration+.004);
    osc.connect(gain);gain.connect(master);osc.start(start);osc.stop(start+duration+.008);osc.onended=()=>{osc.disconnect();gain.disconnect();};
  }
  function grain(start,level){const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();source.buffer=noise;filter.type='lowpass';filter.frequency.value=1400;gain.gain.value=level;source.connect(filter);filter.connect(gain);gain.connect(master);source.start(start);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};}
  function footstep(start){step++;tone('sine',step%2?330:300,155,start,.065,.24*footstepVolume);grain(start,.11*footstepVolume);}
  function play(kind,material='wood'){
    if(kind!=='step')return false;
    if(awaitingChoice||!enabled||document.hidden||!context||context.state!=='running')return false;
    const now=context.currentTime,start=now+.006;
    if(material==='cloth'||now-lastFoot<.16)return false;lastFoot=now;
    footstep(start);
    return true;
  }
  function walk(amount,material='wood'){
    if(!enabled||!context||context.state!=='running'||material==='cloth'){distance=0;return;}
    if(!Number.isFinite(amount)||amount<=0||amount>24)return;
    distance+=amount;if(distance>=16){distance%=16;play('step',material);}
  }
  function rest(){distance=0;}
  function setEnabled(value){if(awaitingChoice)return;enabled=!!value;rest();if(!enabled)pauseMusic();try{localStorage.setItem(key,enabled?'on':'off');}catch{}updateButton();updateGain();if(enabled)void unlock();}
  function enterWithSound(value){
    if(!awaitingChoice)return;awaitingChoice=false;
    document.dispatchEvent(new Event('morjia-enter'));
    if(prompt.open)prompt.close();setEnabled(value);document.querySelector('#room')?.focus({preventScroll:true});
  }
  if(awaitingChoice){
    const yes=prompt.querySelector('#sound-start-on');yes.disabled=!Audio;
    yes.addEventListener('click',()=>enterWithSound(true));prompt.querySelector('#sound-start-off').addEventListener('click',()=>enterWithSound(false));
    prompt.addEventListener('cancel',event=>{event.preventDefault();enterWithSound(false);});
    prompt.addEventListener('close',()=>{if(awaitingChoice)enterWithSound(false);});prompt.showModal();
  }
  button?.addEventListener('click',()=>setEnabled(!enabled));
  const fromControl=event=>event.target instanceof Element&&event.target.closest('#sound-toggle');
  document.addEventListener('pointerdown',event=>{if(!fromControl(event))void unlock();},{capture:true,passive:true});
  document.addEventListener('keydown',event=>{if(!event.repeat&&!fromControl(event)&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','Enter',' '].includes(event.key))void unlock();},true);
  document.addEventListener('visibilitychange',()=>{rest();if(document.hidden)pauseMusic();updateGain();updateButton();if(!document.hidden&&enabled&&context)void unlock();});
  function configure(settings){
    musicVolume=settings.musicVolume;footstepVolume=settings.footstepVolume;if(musicGain)musicGain.gain.value=musicVolume;
    if(settings.musicFile!==musicFile){pauseMusic();musicEpoch++;musicFile=settings.musicFile;musicBuffer=null;musicLoading=null;musicOffset=0;musicError=false;if(context)void startMusic();}updateButton();
  }
  updateButton();window.MorjiaRoomSound={configure,unlock,play,walk,rest,setEnabled,get enabled(){return enabled&&!awaitingChoice&&!!Audio;},get awaitingChoice(){return awaitingChoice;}};
})();
