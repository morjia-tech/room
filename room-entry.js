/* 音の選択後、最初に表示する部屋または外の準備を待って明るくする。 */
(() => {
  const screen=document.querySelector('#screen-wrap'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  let ready=false,active=false,timer=0;
  if(window.MorjiaField?.initializing)screen.classList.add('room-enter-waiting');
  function finish(){
    clearTimeout(timer);active=false;screen.classList.remove('room-enter-waiting','room-enter-fading');screen.dataset.entry='complete';
  }
  function reveal(){
    if(!ready||!active||window.MorjiaField?.initializing)return;
    if(motion.matches){finish();return;}
    screen.classList.remove('room-enter-waiting');screen.classList.add('room-enter-fading');screen.dataset.entry='fading';
    timer=setTimeout(finish,750);
  }
  document.addEventListener('morjia-enter',()=>{active=true;screen.dataset.entry='waiting';screen.classList.add('room-enter-waiting');reveal();});
  document.addEventListener('morjia-room-ready',()=>{ready=true;reveal();});
  document.addEventListener('morjia-initial-scene-ready',reveal);
  screen.addEventListener('animationend',event=>{if(event.animationName==='morjia-room-entry'&&event.target===screen)finish();});
  motion.addEventListener?.('change',()=>{if(active&&ready&&!window.MorjiaField?.initializing&&motion.matches)finish();});
  window.MorjiaRoomEntry={get active(){return active;}};
})();
