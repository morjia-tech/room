/* 母猫＝元のモルジア猫＋髪・エプロンの透過レイヤー。顔や体を別に描き直さない。 */
(() => {
  const directions=['front','left','right','rear'];
  const definitions=[{id:'mother',name:'おかあさん',floor:1,anchor:'chair2',offset:[17,19],direction:1,perched:true,size:[42,42],foot:[21,40],outfit:'assets/morjia-mother-wearables-v17.png'}];
  const art=new Map(),motionArt=new Map(),masks=new Map(),facing=new Map();let loading=null;
  const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
  const tailInterval=480,tailSequence=[2,2,2,2,3,4,3,2,1,0,1,2,2,2];
  // 元の42ドットの猫のしっぽ。向きごとに根元を固定して、先だけ最大2ドット揺らす。
  const tails=[{x:29,y:31,w:7,h:6,root:29},{x:28,y:29,w:6,h:8,root:28},
    {x:7,y:29,w:7,h:8,root:13},{x:29,y:30,w:7,h:7,root:29}];
  function canvas(){const c=document.createElement('canvas');c.width=c.height=42;c.getContext('2d',{willReadFrequently:true}).imageSmoothingEnabled=false;return c;}
  function tailFrames(body,outfit,direction){
    const r=tails[direction],pixels=body.getContext('2d').getImageData(0,0,42,42),tail=canvas(),rest=canvas();
    tail.getContext('2d').putImageData(pixels,0,0,r.x,r.y,r.w,r.h);
    const c=rest.getContext('2d');c.drawImage(body,0,0);c.clearRect(r.x,r.y,r.w,r.h);
    return [-2,-1,0,1,2].map(offset=>{
      const result=canvas(),ctx=result.getContext('2d');ctx.drawImage(rest,0,0);
      for(let x=r.x;x<r.x+r.w;x++){
        const distance=Math.abs(x-r.root)/Math.max(r.root-r.x,r.x+r.w-1-r.root),dy=Math.round(offset*distance);
        ctx.drawImage(tail,x,r.y,1,r.h,x,r.y+dy,1,r.h);
      }
      // 髪・エプロンを最後に重ねる。しっぽに引っ張らず、元の位置を保つ。
      ctx.drawImage(outfit,direction%2*42,Math.floor(direction/2)*42,42,42,0,0,42,42);return result;
    });
  }
  function load(){
    if(loading)return loading;
    loading=window.MorjiaCatSprites.load().then(base=>Promise.all(definitions.map(async npc=>{
      const outfit=await new Promise((resolve,reject)=>{
        const image=new Image();image.onload=()=>{if(image.naturalWidth!==84||image.naturalHeight!==84){reject(Error('母猫の重ね着素材の寸法を確認してください。'));return;}resolve(image);};image.onerror=()=>reject(Error('母猫の重ね着を読み込めませんでした。'));image.src=npc.outfit;
      });
      const motions=directions.map((direction,index)=>{
        const c=canvas(),ctx=c.getContext('2d');
        // 歩いている猫と同じ元画像・パレット・停止コマ・足元を使う。
        const frame=base.frames[index*4],dw=frame.drawWidth||42,dh=frame.drawHeight||42;
        ctx.drawImage(index===3?base.art.rear:base.art.walk,frame.sx,frame.sy,frame.sw,frame.sh,Math.round(npc.foot[0]-dw/2+(frame.offsetX||0)),Math.round(npc.foot[1]-frame.foot/frame.sh*dh),dw,dh);
        return tailFrames(c,outfit,index);
      });
      const frames=motions.map(variants=>variants[2]);motionArt.set(npc.id,motions);
      art.set(npc.id,frames);facing.set(npc.id,npc.direction);
      // 1素材ピクセル＝部屋の1ドット。母猫だけを端数倍率で拡大しない。
      const [width,height]=npc.size;
      const mask=document.createElement('canvas');mask.width=width;mask.height=height;const ctx=mask.getContext('2d'),pixels=ctx.createImageData(width,height);
      // 全方向・全しっぽコマを合わせた固定の輪郭。揺れても経路をぶらさない。
      for(const frame of motions.flat()){const d=frame.getContext('2d').getImageData(0,0,width,height).data;for(let i=3;i<d.length;i+=4)if(d[i]>160)pixels.data[i-3]=pixels.data[i-2]=pixels.data[i-1]=pixels.data[i]=255;}
      ctx.putImageData(pixels,0,0);masks.set(npc.id,mask);
    })));return loading;
  }
  function placements(floor){return definitions.filter(n=>floor===undefined||n.floor===floor).map(n=>{const anchor=window.MorjiaFurniture.placements(n.floor).find(p=>p.object===n.anchor),footX=anchor.x+n.offset[0],footY=anchor.y+n.offset[1];return{kind:n.id,object:n.id,npc:true,floor:n.floor,x:footX-n.foot[0],y:footY-n.foot[1],width:n.size[0],height:n.size[1],footX,footY,seat:n.perched?n.anchor:null};});}
  function sprite(id,direction=facing.get(id)||0,now=0){
    if(motionPreference.matches)return art.get(id)?.[direction];
    const time=Math.max(0,Number.isFinite(now)?now:0),phase=tailSequence[Math.floor(time/tailInterval)%tailSequence.length];
    return motionArt.get(id)?.[direction]?.[phase];
  }
  // 椅子より後に全身を描き、足を座面に置く。椅子の縁で足元を隠さない。
  function draw(ctx,floor,now=performance.now()){for(const p of placements(floor)){const image=sprite(p.object,undefined,now);if(!image)continue;ctx.imageSmoothingEnabled=false;ctx.fillStyle='rgba(70,43,30,.18)';if(p.seat)ctx.fillRect(p.footX-7,p.footY-4,14,2);else ctx.fillRect(p.footX-11,p.footY-3,22,4);ctx.drawImage(image,p.x,p.y);}}
  function face(id,direction){if(art.has(id)&&direction>=0&&direction<4)facing.set(id,direction);}
  function hit(id,x,y){const p=placements().find(p=>p.object===id),image=sprite(id,undefined,performance.now());if(!p||!image)return false;const px=Math.floor(x)-p.x,py=Math.floor(y)-p.y;return px>=0&&py>=0&&px<image.width&&py<image.height&&image.getContext('2d').getImageData(px,py,1,1).data[3]>160;}
  window.MorjiaRoomNpcs={definitions,load,placements,sprite,draw,face,hit,collisionSprite(id){return masks.get(id);}};
})();
