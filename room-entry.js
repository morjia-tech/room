/* 音の選択後、部屋の読み込みを待ってから短く明るくする。 */
(() => {
  const screen=document.querySelector('#screen-wrap'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  let ready=false,active=false,timer=0;
  function finish(){
    clearTimeout(timer);active=false;screen.classList.remove('room-enter-waiting','room-enter-fading');screen.dataset.entry='complete';
  }
  function reveal(){
    if(!ready||!active)return;
    if(motion.matches){finish();return;}
    screen.classList.remove('room-enter-waiting');screen.classList.add('room-enter-fading');screen.dataset.entry='fading';
    timer=setTimeout(finish,750);
  }
  document.addEventListener('morjia-enter',()=>{active=true;screen.dataset.entry='waiting';screen.classList.add('room-enter-waiting');reveal();});
  document.addEventListener('morjia-room-ready',()=>{ready=true;reveal();});
  screen.addEventListener('animationend',event=>{if(event.animationName==='morjia-room-entry'&&event.target===screen)finish();});
  motion.addEventListener?.('change',()=>{if(active&&ready&&motion.matches)finish();});
  window.MorjiaRoomEntry={get active(){return active;}};
})();
