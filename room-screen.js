/* 家具の実際の表示位置から、機器のメニューを広げる。 */
(() => {
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),running=new WeakMap(),active=new Set();
  function sourceRect(objectId){
    const room=document.querySelector('#room'),place=window.MorjiaFurniture?.placements().find(place=>place.object===objectId);
    if(!room||!place)return null;
    const bounds=room.getBoundingClientRect(),sx=bounds.width/room.width,sy=bounds.height/room.height;
    return {x:bounds.left+(place.x+place.width/2)*sx,y:bounds.top+(place.y+place.height/2)*sy,width:place.width*sx,height:place.height*sy};
  }
  function reveal(panel,objectId){
    running.get(panel)?.();
    if(!panel.open||motion.matches)return;
    const bounds=panel.getBoundingClientRect(),source=sourceRect(objectId);
    panel.style.setProperty('--screen-from-x',(source?source.x-bounds.left-bounds.width/2:0)+'px');
    panel.style.setProperty('--screen-from-y',(source?source.y-bounds.top-bounds.height/2:0)+'px');
    panel.style.setProperty('--screen-from-scale',source?Math.min(1,source.width/bounds.width,source.height/bounds.height):.92);
    let timer;
    function finish(){
      clearTimeout(timer);panel.classList.remove('screen-opening');
      for(const name of ['--screen-from-x','--screen-from-y','--screen-from-scale'])panel.style.removeProperty(name);
      panel.removeEventListener('animationend',ended);panel.removeEventListener('close',closed);
      panel.removeEventListener('click',guard,true);panel.removeEventListener('keydown',guard,true);
      window.removeEventListener('resize',finish);
      running.delete(panel);active.delete(finish);
    }
    function ended(event){if(event.target===panel&&event.animationName==='morjia-screen-open')finish();}
    function closed(){if(!panel.open)finish();}
    function guard(event){
      // 演出中の連打でゲームまで開かないようにする。閉じる操作はすぐ受け付ける。
      if(event.target.closest?.('#close-panel,#adventure-return'))return;
      if(event.type==='click'||['Enter',' ','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(event.key)){
        event.preventDefault();event.stopImmediatePropagation();
      }
    }
    running.set(panel,finish);active.add(finish);panel.classList.add('screen-opening');
    panel.addEventListener('animationend',ended);panel.addEventListener('close',closed);
    panel.addEventListener('click',guard,true);panel.addEventListener('keydown',guard,true);
    window.addEventListener('resize',finish);
    timer=setTimeout(finish,650);
  }
  motion.addEventListener?.('change',()=>{if(motion.matches)for(const finish of [...active])finish();});
  window.MorjiaScreenTransition={reveal};
})();
