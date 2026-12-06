/* 画面と窓の外だけを等倍で動かす。家具の原本・位置・当たり判定は共通のまま。 */
(() => {
  const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
  const tvFrames=[],windowFrames=[];
  const tvInterval=600,cloudInterval=1100,cloudPeriod=64;
  // 木枠とブラインドの間に見える空。木の画素は塗り替えない。
  const panes=[[6,8,1,3],[10,8,20,3],[33,8,1,3],
    [6,13,1,3],[10,13,20,3],[33,13,1,3],
    [6,18,1,3],[10,18,20,3],[33,18,1,3],
    [6,23,1,3],[10,23,20,3],[33,23,1,3],
    [6,28,1,2],[10,28,20,2],[33,28,1,2]];
  function canvas(width,height){const c=document.createElement('canvas');c.width=width;c.height=height;c.getContext('2d').imageSmoothingEnabled=false;return c;}
  function composeWindow(frame,phase){
    const result=canvas(frame.width,frame.height),ctx=result.getContext('2d');ctx.drawImage(frame,0,0);
    ctx.save();ctx.beginPath();for(const pane of panes)ctx.rect(...pane);ctx.clip();
    ctx.fillStyle='#46adfc';ctx.fillRect(0,0,frame.width,frame.height);
    ctx.fillStyle='#55b7fc';ctx.fillRect(0,8,frame.width,3);
    ctx.fillStyle='#64befb';ctx.fillRect(0,23,frame.width,7);
    // 64ドット周期の空を横へ流す。すべて整数座標、半透明のにじみなし。
    for(const [x,y,width]of [[1,16,12],[29,9,14],[48,24,10]])for(const wrap of [-cloudPeriod,0,cloudPeriod]){
      const left=x+phase+wrap;
      ctx.fillStyle='#daeaf0';ctx.fillRect(left,y+2,width,2);
      ctx.fillStyle='#fff5d8';ctx.fillRect(left,y+1,width,2);ctx.fillRect(left+2,y,width-4,2);
      ctx.fillStyle='#fff9e9';ctx.fillRect(left+4,y-1,Math.max(2,width-8),2);
    }
    ctx.restore();return result;
  }
  function prepare({tv,window:frame}){
    // 起動時だけ作り、描画中にCanvasや画像を増やさない。
    if(tvFrames.length)return;
    for(let phase=0;phase<88;phase++)tvFrames.push(window.MorjiaTvScreens.compose(tv,1,phase));
    for(let phase=0;phase<cloudPeriod;phase++)windowFrames.push(composeWindow(frame,phase));
  }
  function draw(ctx,floor,now=0){
    if(!tvFrames.length)return;
    const still=motionPreference.matches,time=still?0:Math.max(0,Number.isFinite(now)?now:0);
    ctx.save();ctx.imageSmoothingEnabled=false;
    for(const place of window.MorjiaFurniture.placements(floor)){
      if(place.kind==='tv'&&floor===1){
        const [x,y,w,h]=window.MorjiaTvScreens.rect;
        ctx.drawImage(tvFrames[Math.floor(time/tvInterval)%tvFrames.length],x,y,w,h,place.x+x,place.y+y,w,h);
      }
      else if(place.kind==='window'){
        const phase=still?0:(Math.floor(time/cloudInterval)+Math.floor(place.x/8))%cloudPeriod;
        ctx.save();ctx.beginPath();for(const [x,y,w,h]of panes)ctx.rect(place.x+x,place.y+y,w,h);ctx.clip();
        ctx.drawImage(windowFrames[phase],place.x,place.y);ctx.restore();
      }
    }
    ctx.restore();
  }
  window.MorjiaRoomAmbience={prepare,draw};
})();
