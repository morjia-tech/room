/* 旅の扉専用。景色をゆらす → 黒 → ロゴ → 同じロゴを月夜の入口へ引き継ぐ。 */
(() => {
  'use strict';
  const config=window.MORJIA_FIELD?.portal?.transition||{};
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const durations=()=>motion.matches?{warp:120,black:80,logo:500,tail:80}:{warp:1600,black:250,logo:1450,tail:200,...config};
  const clamp=value=>Math.max(0,Math.min(1,value));
  const smooth=value=>{const t=clamp(value);return t*t*(3-2*t);};
  const layer=document.createElement('div');layer.id='portal-transition';layer.hidden=true;
  layer.setAttribute('role','status');layer.setAttribute('aria-label','MORJIAへ移動しています');
  const logo=document.createElement('canvas');logo.className='portal-arrival-logo';logo.setAttribute('aria-hidden','true');
  const fallback=document.createElement('span');fallback.className='portal-logo-fallback';fallback.textContent='MORJIA';fallback.hidden=true;
  layer.append(logo,fallback);document.body.append(layer);
  const logoBrush=logo.getContext('2d');
  const logoImage=new Image();let logoReady=false,logoSnapshot='';
  logoImage.onload=()=>{
    // バナー画像はそのまま保管し、中央の猫とロゴだけを画面上で表示する。
    const left=Math.round(logoImage.width*.38),width=Math.round(logoImage.width*.23);
    logo.width=588;logo.height=510;
    logoBrush.drawImage(logoImage,left,0,width,logoImage.height,0,0,logo.width,logo.height);
    const pixels=logoBrush.getImageData(0,0,logo.width,logo.height),p=pixels.data;
    for(let i=0;i<p.length;i+=4){
      const ink=clamp((170-(p[i]*.2126+p[i+1]*.7152+p[i+2]*.0722))/90);
      p[i+3]*=ink;p[i]=244;p[i+1]=234;p[i+2]=212;
    }
    logoBrush.putImageData(pixels,0,0);logoSnapshot=logo.toDataURL('image/png');logoReady=true;
  };
  logoImage.onerror=()=>{logoReady=false;};
  logoImage.src=config.logoImage||'assets/portal/morjia-logo-source.png';
  let renderer=null,phase='idle',timing=null,kind='swirl';
  function start(canvas,point,options={}){
    timing=durations();kind=options.kind||config.effect||'swirl';
    renderer=window.MorjiaPortalWarp.create(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height),point);
    (options.container||document.body).append(layer);layer.classList.toggle('is-contained',!!options.container);
    layer.hidden=false;layer.style.backgroundColor='rgba(0,0,0,0)';logo.style.opacity='0';fallback.style.opacity='0';phase='warp';
  }
  function cancel(){
    layer.hidden=true;layer.style.backgroundColor='rgba(0,0,0,0)';logo.style.opacity='0';fallback.style.opacity='0';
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
    const sinceLogo=elapsed-t.warp-t.black;
    let opacity=0,scale=1;
    if(sinceLogo>=0){
      phase=sinceLogo<t.logo?'logo':'depart';const enter=clamp(sinceLogo/180);
      opacity=smooth(sinceLogo/(motion.matches?80:100));
      if(!motion.matches){const u=enter-1;scale=.55+.45*(1+3.2*u*u*u+2.2*u*u);}
    }
    logo.hidden=!logoReady;fallback.hidden=logoReady;
    const mark=logoReady?logo:fallback;mark.style.opacity=String(opacity);mark.style.transform=`scale(${scale})`;
  }
  function rememberArrival(href){
    if(!logoReady||motion.matches)return false;
    try{
      const destination=new URL(href,location.href);if(destination.origin!==location.origin)return false;
      const rect=logo.getBoundingClientRect();if(!rect.width||!rect.height)return false;
      sessionStorage.setItem('morjia.portal-arrival.v1',JSON.stringify({version:1,time:Date.now(),destination:destination.origin+destination.pathname,logo:logoSnapshot,
        rect:{left:rect.left,top:rect.top,width:rect.width,height:rect.height},viewport:{width:innerWidth,height:innerHeight}}));return true;
    }catch{return false;}
  }
  window.MorjiaPortalTransition={start,cancel,draw,rememberArrival,get duration(){const t=timing||durations();return t.warp+t.black+t.logo+t.tail;},get phase(){return phase;}};
})();
