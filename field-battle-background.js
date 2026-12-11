/* 戦闘背景だけを描く。384×288の描画面に一度読み込み、拡大補間を切って使う。 */
(() => {
  if(!window.MORJIA_FIELD?.encounters?.enabled)return;
  const width=384,height=288,scene=document.createElement('canvas');scene.width=width;scene.height=height;
  const brush=scene.getContext('2d');brush.imageSmoothingEnabled=false;
  let ready=false,failed=false,current='',epoch=0;
  function configure(url){
    if(current===url)return;current=url;ready=false;failed=false;const token=++epoch,image=new Image();image.decoding='async';
    image.onload=()=>{if(token!==epoch)return;const scale=Math.max(width/image.width,height/image.height),w=width/scale,h=height/scale;brush.clearRect(0,0,width,height);brush.drawImage(image,(image.width-w)/2,(image.height-h)/2,w,h,0,0,width,height);ready=true;};
    image.onerror=()=>{if(token!==epoch)return;if(url!=='assets/backgrounds/mountain-meadow-v2-simple.png')configure('assets/backgrounds/mountain-meadow-v2-simple.png');else failed=true;};image.src=url;
  }
  configure('assets/backgrounds/mountain-meadow-v2-simple.png');
  window.MorjiaBattleBackground={configure,get ready(){return ready;},get failed(){return failed;},draw(context){if(!ready)return false;context.imageSmoothingEnabled=false;context.drawImage(scene,0,0);return true;}};
})();
