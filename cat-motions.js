/* 元の猫の同じコマから、小さなしぐさを描きます。移動座標は変更しません。 */
(() => {
  const SIZE=64,FOOT_X=32,FOOT_Y=58;
  const kinds=[{id:'ears',name:'耳ぴく',duration:1300},{id:'tail',name:'しっぽふり',duration:2600},{id:'look',name:'きょろきょろ',duration:3300},{id:'sniff',name:'くんくん',duration:2500}];
  const templates=[],scratch=document.createElement('canvas');scratch.width=scratch.height=SIZE;
  const brush=scratch.getContext('2d');brush.imageSmoothingEnabled=false;
  const makeCanvas=()=>{const c=document.createElement('canvas');c.width=c.height=SIZE;return c;};
  function prepare({art,frames}){
    templates.length=0;
    for(let direction=0;direction<4;direction++){
      const frame=frames[direction*4],canvas=makeCanvas(),c=canvas.getContext('2d'),dw=frame.drawWidth||42,dh=frame.drawHeight||42;
      c.imageSmoothingEnabled=false;c.drawImage(direction===3?art.rear:art.walk,frame.sx,frame.sy,frame.sw,frame.sh,Math.round(FOOT_X-dw/2+(frame.offsetX||0)),Math.round(FOOT_Y-frame.foot/frame.sh*dh),dw,dh);
      const pixels=c.getImageData(0,0,SIZE,SIZE).data;let left=SIZE,top=SIZE,right=0,bottom=0;
      for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(pixels[(y*SIZE+x)*4+3]>160){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
      const columns=[];for(let x=left;x<=right;x++){let found=false;for(let y=top;y<=top+1;y++)if(pixels[(y*SIZE+x)*4+3]>160)found=true;if(found)columns.push(x);}
      const groups=[];for(const x of columns){const last=groups.at(-1);if(last&&x===last.at(-1)+1)last.push(x);else groups.push([x]);}
      const earGroups=groups.length>1?[groups[0],groups.at(-1)]:groups;
      const ears=earGroups.map(group=>({x:Math.max(0,group[0]-1),y:top,w:Math.min(6,group.length+2),h:3}));
      const tailTop=bottom-(direction===3?11:8);
      const tail=direction===2?{x:left,y:tailTop,w:Math.max(1,24-left),h:bottom-tailTop+1}:{x:41,y:tailTop,w:Math.max(1,right-40),h:bottom-tailTop+1};
      const head={x:left,y:top,w:right-left+1,h:Math.round((bottom-top+1)*.73)};
      const tailPixels=new Uint8ClampedArray(pixels.length),tailBodyPixels=new Uint8ClampedArray(pixels),headPixels=new Uint8ClampedArray(pixels.length),headBodyPixels=new Uint8ClampedArray(pixels);
      for(let y=tail.y;y<tail.y+tail.h;y++)for(let x=tail.x;x<tail.x+tail.w;x++){const i=(y*SIZE+x)*4;if(pixels[i+3]&&pixels[i+1]<200){tailPixels.set(pixels.slice(i,i+4),i);tailBodyPixels.fill(0,i,i+4);}}
      for(let y=head.y;y<head.y+head.h;y++)for(let x=head.x;x<head.x+head.w;x++){const i=(y*SIZE+x)*4;if(pixels[i+3]&&!tailPixels[i+3]){headPixels.set(pixels.slice(i,i+4),i);headBodyPixels.fill(0,i,i+4);}}
      const layer=values=>{const result=makeCanvas(),c=result.getContext('2d'),data=c.createImageData(SIZE,SIZE);data.data.set(values);c.putImageData(data,0,0);return result;};
      templates.push({canvas,bounds:{left,top,right,bottom},ears,tail,head,headLayer:layer(headPixels),headBody:layer(headBodyPixels),tailLayer:layer(tailPixels),tailBody:layer(tailBodyPixels),image:direction===3?art.rear:art.walk,frame,dw,dh});
    }
  }
  const clamp=value=>Math.max(0,Math.min(1,value));
  function lookDirection(original,t){
    const order=[0,1,3,2],index=order.indexOf(original);
    return t<.18||t>=.84?original:t<.43?order[(index+1)%4]:t<.56?original:order[(index+3)%4];
  }
  function renderAt(context,x,y,direction,kind,t,scale=1){
    if(!templates.length)return false;t=clamp(t);
    const sourceDirection=kind==='look'?lookDirection(direction,t):direction,source=templates[sourceDirection];
    if(scale===1&&(!kind||kind==='look')){
      const f=source.frame;context.imageSmoothingEnabled=false;context.drawImage(source.image,f.sx,f.sy,f.sw,f.sh,Math.round(x-source.dw/2+(f.offsetX||0)),Math.round(y-f.foot/f.sh*source.dh),source.dw,source.dh);return true;
    }
    brush.clearRect(0,0,SIZE,SIZE);brush.drawImage(source.canvas,0,0);
    if(kind==='ears'){
      source.ears.forEach((ear,index)=>{
        const local=index===0?(t-.12)/.25:(t-.56)/.25;
        if(local>0&&local<1){const inward=ear.x<32?1:-1,shift=Math.sin(local*Math.PI)>.38?1:0;
          brush.clearRect(ear.x,ear.y,ear.w,ear.h);
          for(let row=0;row<ear.h;row++){const bend=row<2?shift:0;brush.drawImage(source.canvas,ear.x,ear.y+row,ear.w,1,ear.x+inward*bend,ear.y+row+(row===0?bend:0),ear.w,1);}
        }
      });
    }
    if(kind==='tail'){
      const r=source.tail,envelope=Math.sin(t*Math.PI),wave=Math.sin(t*Math.PI*5)*2*envelope;
      brush.clearRect(0,0,SIZE,SIZE);brush.drawImage(source.tailBody,0,0);
      for(let col=0;col<r.w;col++){const distance=direction===2?1-col/Math.max(1,r.w-1):col/Math.max(1,r.w-1),shift=Math.round(wave*distance);brush.drawImage(source.tailLayer,r.x+col,r.y,1,r.h,r.x+col,r.y+shift,1,r.h);}
    }
    if(kind==='sniff'){
      const envelope=Math.sin(t*Math.PI),pulse=Math.round(envelope*(1+Math.sin(t*Math.PI*8)*.6));
      const dx=direction===1?-pulse:direction===2?pulse:0,dy=direction===3?-pulse:direction===0?pulse:Math.round(pulse/2);
      // 顔は一枚のまま動かし、重なるしっぽは元の位置に残します。
      brush.clearRect(0,0,SIZE,SIZE);brush.drawImage(source.headBody,0,0);brush.drawImage(source.headLayer,dx,dy);
    }
    context.imageSmoothingEnabled=false;context.drawImage(scratch,Math.round(x-FOOT_X*scale),Math.round(y-FOOT_Y*scale),SIZE*scale,SIZE*scale);return true;
  }
  function createController({random=Math.random,reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches}={}){
    let active=null,nextAt=null,lastEligible=false,lastKind=-1;
    function reset(){active=null;nextAt=null;lastEligible=false;}
    return {
      reset,get active(){return active?.id||null;},
      start(id,now,direction){const kind=kinds.find(k=>k.id===id);if(!kind||!templates.length)return false;active={...kind,startedAt:now,direction};nextAt=null;lastEligible=true;return true;},
      update(now,eligible,direction){
        if(!eligible||reducedMotion){reset();return;}
        if(!lastEligible){nextAt=now+4500+random()*4000;lastEligible=true;}
        if(active){if(now-active.startedAt>=active.duration){active=null;nextAt=now+4000+random()*5000;}return;}
        if(nextAt!==null&&now>=nextAt){let index=Math.floor(random()*kinds.length);if(index===lastKind)index=(index+1)%kinds.length;lastKind=index;this.start(kinds[index].id,now,direction);}
      },
      draw(context,x,y,now){return active?renderAt(context,x,y,active.direction,active.id,(now-active.startedAt)/active.duration):false;}
    };
  }
  window.MorjiaCatMotions={kinds,prepare,createController,renderAt,get ready(){return templates.length===4;},get geometry(){return templates.map(({bounds,ears,tail,head})=>({bounds,ears,tail,head}));}};
})();
