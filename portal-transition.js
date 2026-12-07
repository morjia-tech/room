/* ゲーム側は景色をゆらして暗転まで。ロゴの登場は移動先サイトで行う。 */
(() => {
  'use strict';
  const config=window.MORJIA_FIELD?.portal?.transition||{};
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const durations=()=>motion.matches?{warp:120,black:80}:{warp:config.warp??1600,black:config.black??250};
  const clamp=value=>Math.max(0,Math.min(1,value));
  const smooth=value=>{const t=clamp(value);return t*t*(3-2*t);};
  const layer=document.createElement('div');layer.id='portal-transition';layer.hidden=true;
  layer.setAttribute('role','status');layer.setAttribute('aria-label','MORJIAへ移動しています');document.body.append(layer);
  let renderer=null,phase='idle',timing=null,kind='swirl';
  function start(canvas,point,options={}){
    timing=durations();kind=options.kind||config.effect||'swirl';
    renderer=window.MorjiaPortalWarp.create(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height),point);
    (options.container||document.body).append(layer);layer.classList.toggle('is-contained',!!options.container);
    layer.hidden=false;layer.style.backgroundColor='rgba(0,0,0,0)';phase='warp';
  }
  function cancel(){
    layer.hidden=true;layer.style.backgroundColor='rgba(0,0,0,0)';
    renderer=timing=null;phase='idle';
  }
  function draw(brush,elapsed){
    if(!renderer)return;
    const t=timing,p=clamp(elapsed/t.warp);
    if(elapsed<t.warp){
      phase='warp';if(!motion.matches)renderer.draw(brush,p,kind);
    }else{brush.fillStyle='#000';brush.fillRect(0,0,brush.canvas.width,brush.canvas.height);phase='black';}
    const black=motion.matches?smooth(p):smooth((p-.4)/.6);
    layer.style.backgroundColor=`rgba(0,0,0,${black})`;
  }
  window.MorjiaPortalTransition={start,cancel,draw,get duration(){const t=timing||durations();return t.warp+t.black;},get phase(){return phase;}};
})();
