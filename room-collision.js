/* 家具と猫の不透明なピクセルから、1ドット単位の移動可能範囲を作る。 */
(() => {
  const ALPHA=160,DIRS=[[0,1],[-1,0],[1,0],[0,-1]],SIZE=80,FX=40,FY=70;
  function maskFromBits(bits,width,height,ox=0,oy=0){
    const rows=[],points=[];let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(let y=0;y<height;y++){
      let start=-1;
      for(let x=0;x<=width;x++){
        const solid=x<width&&bits[y*width+x];
        if(solid){if(start<0)start=x;points.push([x-ox,y-oy]);left=Math.min(left,x-ox);right=Math.max(right,x-ox);top=Math.min(top,y-oy);bottom=Math.max(bottom,y-oy);}
        if(!solid&&start>=0){rows.push([y-oy,start-ox,x-1-ox]);start=-1;}
      }
    }
    return {rows,points,bounds:[left,top,right,bottom]};
  }
  function prepare(prepared,motions){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=SIZE;
    const c=canvas.getContext('2d',{willReadFrequently:true}),body=new Uint8Array(SIZE*SIZE),idle=new Uint8Array(SIZE*SIZE);c.imageSmoothingEnabled=false;
    function collect(target){const d=c.getImageData(0,0,SIZE,SIZE).data;for(let i=0;i<target.length;i++)if(d[i*4+3]>ALPHA)target[i]=1;}
    for(let direction=0;direction<4;direction++)for(let step=0;step<4;step++){
      const f=prepared.frames[direction*4+step],dw=f.drawWidth||42,dh=f.drawHeight||42;
      c.clearRect(0,0,SIZE,SIZE);c.drawImage(direction===3?prepared.art.rear:prepared.art.walk,f.sx,f.sy,f.sw,f.sh,Math.round(FX-dw/2+(f.offsetX||0)),Math.round(FY-f.foot/f.sh*dh),dw,dh);collect(body);
    }
    idle.set(body);
    if(motions?.ready)for(let direction=0;direction<4;direction++)for(const kind of motions.kinds)for(let step=0;step<=16;step++){
      c.clearRect(0,0,SIZE,SIZE);motions.renderAt(c,FX,FY,direction,kind.id,step/16);collect(idle);
    }
    return {body:maskFromBits(body,SIZE,SIZE,FX,FY),idle:maskFromBits(idle,SIZE,SIZE,FX,FY)};
  }
  function blockedGrid(rows,mask,width,height){
    const stride=width+1,difference=new Int32Array(stride*height),blocked=new Uint8Array(width*height);
    for(const [y,left,right]of rows)for(const [dy,x0,x1]of mask.rows){
      const py=y-dy;if(py<0||py>=height)continue;
      const from=Math.max(0,left-x1),to=Math.min(width-1,right-x0);if(from>to)continue;
      difference[py*stride+from]++;difference[py*stride+to+1]--;
    }
    for(let y=0;y<height;y++){let n=0;for(let x=0;x<width;x++){n+=difference[y*stride+x];blocked[y*width+x]=n>0?1:0;}}
    return blocked;
  }
  // 直線が通る全ての1ドット区画を確認する。斜めの角もすり抜けない。
  function clearLine(from,to,stand){
    let x=Math.round(from.x),y=Math.round(from.y);const endX=Math.round(to.x),endY=Math.round(to.y),dx=to.x-from.x,dy=to.y-from.y,sx=Math.sign(dx),sy=Math.sign(dy);
    if(!stand(x,y)||!stand(endX,endY))return false;
    const stepX=dx?1/Math.abs(dx):Infinity,stepY=dy?1/Math.abs(dy):Infinity;
    let nextX=dx?(x+sx*.5-from.x)/dx:Infinity,nextY=dy?(y+sy*.5-from.y)/dy:Infinity;
    while(x!==endX||y!==endY){
      if(nextX<nextY-1e-10){x+=sx;nextX+=stepX;}
      else if(nextY<nextX-1e-10){y+=sy;nextY+=stepY;}
      else{if(!stand(x+sx,y)||!stand(x,y+sy))return false;x+=sx;y+=sy;nextX+=stepX;nextY+=stepY;}
      if(!stand(x,y))return false;
    }
    return true;
  }
  function smoothPath(path,stand){
    if(path.length<3)return path;
    const result=[path[0]];let from=0;
    while(from<path.length-1){let to=path.length-1;while(to>from+1&&!clearLine(path[from],path[to],stand))to--;result.push(path[to]);from=to;}
    return result;
  }
  function moveWithin(point,dx,dy,distance,stand){
    let x=point.x,y=point.y,moved=false;
    while(distance>0){const step=Math.min(1,distance),nx=x+dx*step,ny=y+dy*step;if(!stand(nx,ny))break;x=nx;y=ny;distance-=step;moved=true;}
    // 接触するたびに整数座標へ戻すと、高リフレッシュレート時に往復してしまう。
    return {x,y,moved};
  }
  class Heap{
    constructor(){this.items=[];}
    before(a,b){return a.f<b.f||(a.f===b.f&&a.g>b.g);}
    push(item){const a=this.items;let i=a.length;a.push(item);while(i){const p=(i-1)>>1;if(!this.before(item,a[p]))break;a[i]=a[p];i=p;}a[i]=item;}
    pop(){const a=this.items,first=a[0],last=a.pop();if(a.length){let i=0;while(true){let child=i*2+1;if(child>=a.length)break;if(child+1<a.length&&this.before(a[child+1],a[child]))child++;if(!this.before(a[child],last))break;a[i]=a[child];i=child;}a[i]=last;}return first;}
  }
  function create({floor,width,height,profile}){
    const occupied=new Uint8Array(width*height),geometry=new Map(),targetCache=new Map(),contactCache=new Map(),surfaceCache=new Map();
    const floorKinds=new Set(['entrance','stairs','stairs-down','window']),parents={computer:'desk',mouse:'desk',trinket:'table',controller:'console'};
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(x<2||x>=width-2||y<40||y>=height-2)occupied[y*width+x]=1;
    for(const place of [...window.MorjiaFurniture.placements(floor),...window.MorjiaRoomNpcs.placements(floor)]){
      const sprite=place.npc?window.MorjiaRoomNpcs.collisionSprite(place.object):window.MorjiaFurniture.sprite(place.kind),data=sprite.getContext('2d').getImageData(0,0,sprite.width,sprite.height).data,bits=new Uint8Array(sprite.width*sprite.height);
      for(let i=0;i<bits.length;i++)if(data[i*4+3]>ALPHA)bits[i]=1;
      const local=maskFromBits(bits,sprite.width,sprite.height),rows=local.rows.map(([y,x0,x1])=>[y+place.y,x0+place.x,x1+place.x]),bounds=local.bounds.map((v,i)=>v+(i%2?place.y:place.x));
      geometry.set(place.object,{...place,bits,rows,bounds});
      if(!floorKinds.has(place.kind))for(const [y,x0,x1]of rows)if(y>=0&&y<height)occupied.fill(1,y*width+Math.max(0,x0),y*width+Math.min(width,x1+1));
    }
    const solid=maskFromBits(occupied,width,height).rows,blocked=blockedGrid(solid,profile.body,width,height),idleBlocked=blockedGrid(solid,profile.idle,width,height);
    function within(x,y,mask){const b=mask.bounds;return x+b[0]>=0&&x+b[2]<width&&y+b[1]>=0&&y+b[3]<height;}
    function canStand(x,y){x=Math.round(x);y=Math.round(y);return x>=0&&y>=0&&x<width&&y<height&&within(x,y,profile.body)&&!blocked[y*width+x];}
    function canIdle(x,y){x=Math.round(x);y=Math.round(y);return x>=0&&y>=0&&x<width&&y<height&&within(x,y,profile.idle)&&!idleBlocked[y*width+x];}
    function nearest(point,maxDistance=Infinity){
      const cx=Math.max(0,Math.min(width-1,Math.round(point.x))),cy=Math.max(0,Math.min(height-1,Math.round(point.y)));
      if(canStand(cx,cy))return {x:cx,y:cy};let best=null,distance=maxDistance*maxDistance;
      const limit=Math.min(Math.max(width,height),Math.ceil(maxDistance));
      function check(x,y){if(!canStand(x,y))return;const d=(x-point.x)**2+(y-point.y)**2;if(d<=distance){best={x,y};distance=d;}}
      for(let r=1;r<=limit;r++){
        for(let x=cx-r;x<=cx+r;x++){check(x,cy-r);check(x,cy+r);}
        for(let y=cy-r+1;y<cy+r;y++){check(cx-r,y);check(cx+r,y);}
        if(best&&r>=Math.sqrt(distance))break;
      }
      return best;
    }
    function findPath(start,end){
      if(!start||!end||!canStand(start.x,start.y)||!canStand(end.x,end.y))return null;
      const first=Math.round(start.y)*width+Math.round(start.x),last=Math.round(end.y)*width+Math.round(end.x),count=width*height;
      const costs=new Float32Array(count).fill(Infinity),previous=new Int32Array(count).fill(-1),heap=new Heap();
      const heuristic=id=>Math.abs(id%width-end.x)+Math.abs(Math.floor(id/width)-end.y);
      costs[first]=0;heap.push({id:first,g:0,f:heuristic(first)});
      while(heap.items.length){
        const current=heap.pop();if(current.g!==costs[current.id])continue;
        if(current.id===last){const path=[];for(let id=last;id!==-1;id=previous[id])path.push({x:id%width,y:Math.floor(id/width)});return smoothPath(path.reverse(),canStand);}
        const x=current.id%width,y=Math.floor(current.id/width);
        for(const [dx,dy]of DIRS){const nx=x+dx,ny=y+dy;if(!canStand(nx,ny))continue;const next=ny*width+nx,g=current.g+1;if(g>=costs[next])continue;costs[next]=g;previous[next]=current.id;heap.push({id:next,g,f:g+heuristic(next)});}
      }
      return null;
    }
    function contacts(object){
      if(contactCache.has(object.id))return contactCache.get(object.id);
      let target=geometry.get(parents[object.id]||object.id);const anchor={x:object.approach[0],y:object.approach[1]};
      if(object.npc&&object.seat){const chair=geometry.get(object.seat);if(chair)target={...target,object:object.id+'@'+object.seat,rows:[...target.rows,...chair.rows],bounds:target.bounds.map((v,i)=>i<2?Math.min(v,chair.bounds[i]):Math.max(v,chair.bounds[i]))};}
      if(!target||(object.nonSolid&&object.id!=='trinket'&&object.id!=='controller')){
        const point=nearest(anchor),result=point?[{...point,face:object.face}]:[];contactCache.set(object.id,result);return result;
      }
      const b=target.bounds,dx=(anchor.x-(b[0]+b[2])/2)/Math.max(1,(b[2]-b[0])/2),dy=(anchor.y-(b[1]+b[3])/2)/Math.max(1,(b[3]-b[1])/2);
      const preferred=Math.abs(dx)>Math.abs(dy)?(dx<0?2:1):(dy<0?0:3),order=[preferred,...[0,1,2,3].filter(f=>f!==preferred)];
      let targetBlocked=targetCache.get(target.object);if(!targetBlocked){targetBlocked=blockedGrid(target.rows,profile.body,width,height);targetCache.set(target.object,targetBlocked);}
      const mask=profile.body.bounds,left=Math.max(0,b[0]-mask[2]-1),right=Math.min(width-1,b[2]-mask[0]+1),top=Math.max(0,b[1]-mask[3]-1),bottom=Math.min(height-1,b[3]-mask[1]+1),candidates=[];
      for(let rank=0;rank<order.length;rank++){
        const face=order[rank],[vx,vy]=DIRS[face];
        for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
          if(!canStand(x,y))continue;const nx=x+vx,ny=y+vy;
          if(nx>=0&&ny>=0&&nx<width&&ny<height&&targetBlocked[ny*width+nx])candidates.push({x,y,face,cost:(x-anchor.x)**2+(y-anchor.y)**2+rank*10000});
        }
      }
      let usable=candidates;
      if(object.npc){
        // ひげの角へ斜めに寄らず、相手の正面・横・後ろから自然に話しかける。
        const cx=target.footX,cy=target.footY;
        const aligned=candidates.filter(c=>c.face===0?c.y<cy&&Math.abs(c.x-cx)<=8:c.face===3?c.y>cy&&Math.abs(c.x-cx)<=8:c.face===1?c.x>cx&&Math.abs(c.y-cy)<=6:c.x<cx&&Math.abs(c.y-cy)<=6);
        if(aligned.length)usable=aligned;
      }
      // 机の右側でもパソコンが選ばれる、といった親子家具の操作の混同を避ける。
      if(parents[object.id]){
        const child=geometry.get(object.id)?.bounds||object.rect,centreY=(profile.body.bounds[1]+profile.body.bounds[3])/2;
        const local=candidates.filter(c=>c.face===preferred&&(preferred===0||preferred===3?c.x>=child[0]-2&&c.x<=child[2]+2:c.y+centreY>=child[1]-2&&c.y+centreY<=child[3]+2));
        if(local.length)usable=local;
      }
      usable.sort((a,b)=>a.cost-b.cost);const fallback=nearest(anchor),result=usable.length?usable:fallback?[{...fallback,face:object.face}]:[];contactCache.set(object.id,result);return result;
    }
    function hit(object,x,y){
      if(object.npc)return window.MorjiaRoomNpcs.hit(object.id,x,y);
      const target=geometry.get(object.id)||geometry.get(parents[object.id]);if(!target)return x>=object.rect[0]&&x<=object.rect[2]&&y>=object.rect[1]&&y<=object.rect[3];
      if(object.id==='controller'&&(x<object.rect[0]||x>object.rect[2]||y<object.rect[1]||y>object.rect[3]))return false;
      const px=Math.floor(x)-target.x,py=Math.floor(y)-target.y;return px>=0&&py>=0&&px<target.width&&py<target.height&&!!target.bits[py*target.width+px];
    }
    function move(point,dx,dy,distance){
      return moveWithin(point,dx,dy,distance,canStand);
    }
    function shadow(ctx,x,y){
      const left=Math.round(x-11),top=Math.round(y-3);ctx.fillStyle='rgba(70,43,30,.18)';
      for(let py=top;py<top+4;py++){let start=-1;for(let px=left;px<=left+22;px++){const free=px<left+22&&px>=0&&py>=0&&px<width&&py<height&&!occupied[py*width+px];if(free&&start<0)start=px;if(!free&&start>=0){ctx.fillRect(start,py,px-start,1);start=-1;}}}
    }
    function surface(object){
      if(surfaceCache.has(object.id))return surfaceCache.get(object.id);
      if(object.occupiedBy){surfaceCache.set(object.id,null);return null;}
      const support=geometry.get(object.id),definition=support&&window.MorjiaFurniture.definitions.find(d=>d.id===support.kind),spec=definition?.surface;
      if(!spec){surfaceCache.set(object.id,null);return null;}
      const rect=spec.rect.map((v,i)=>v+(i%2?support.y:support.x)),obstacles=new Uint8Array(width*height);
      // 家具の上では、自分自身と背後の壁紙を除外。別の家具・小物・画面端は避ける。
      for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(x<2||x>=width-2||y<2||y>=height-2)obstacles[y*width+x]=1;
      for(const other of geometry.values())if(other.object!==object.id&&!['stairs','stairs-down','entrance'].includes(other.kind))for(const [y,x0,x1]of other.rows)if(y>=0&&y<height)obstacles.fill(1,y*width+Math.max(0,x0),y*width+Math.min(width,x1+1));
      const blocked=blockedGrid(maskFromBits(obstacles,width,height).rows,profile.body,width,height),valid=new Uint8Array(width*height),points=[];
      function supported(x,y){
        for(const [dx,dy]of [[-8,-3],[8,-3],[-8,-1],[8,-1],[0,-1]]){const px=x+dx,py=y+dy;if(px<rect[0]||px>rect[2]||py<rect[1]||py>rect[3])return false;const sx=px-support.x,sy=py-support.y;if(!support.bits[sy*support.width+sx])return false;}
        return true;
      }
      for(let y=Math.max(0,rect[1]);y<=Math.min(height-1,rect[3]+1);y++)for(let x=Math.max(0,rect[0]);x<=Math.min(width-1,rect[2]);x++)if(supported(x,y)&&within(x,y,profile.body)&&!blocked[y*width+x]){valid[y*width+x]=1;points.push({x,y});}
      function stand(x,y){x=Math.round(x);y=Math.round(y);return x>=0&&y>=0&&x<width&&y<height&&!!valid[y*width+x];}
      function closest(point){let nearest=null,best=Infinity;for(const p of points){const d=(p.x-point.x)**2+(p.y-point.y)**2;if(d<best){best=d;nearest=p;}}return nearest?{...nearest}:null;}
      function route(from,to){
        const start=closest(from),end=closest(to);if(!start||!end)return null;
        const first=start.y*width+start.x,last=end.y*width+end.x,previous=new Int32Array(width*height).fill(-2),queue=new Int32Array(width*height);let read=0,write=1,best=first,distance=(start.x-to.x)**2+(start.y-to.y)**2;
        previous[first]=-1;queue[0]=first;
        while(read<write){const id=queue[read++],x=id%width,y=Math.floor(id/width),d=(x-to.x)**2+(y-to.y)**2;if(d<distance){best=id;distance=d;}if(id===last){best=last;break;}
          for(const [dx,dy]of DIRS){const nx=x+dx,ny=y+dy,next=ny*width+nx;if(nx>=0&&ny>=0&&nx<width&&ny<height&&valid[next]&&previous[next]===-2){previous[next]=id;queue[write++]=next;}}
        }
        const path=[];for(let id=best;id!==-1;id=previous[id])path.push({x:id%width,y:Math.floor(id/width)});return smoothPath(path.reverse(),stand);
      }
      function step(point,dx,dy,distance){return moveWithin(point,dx,dy,distance,stand);}
      function surfaceShadow(ctx,x,y){ctx.fillStyle='rgba(70,43,30,.18)';for(let py=Math.round(y-3);py<Math.round(y-3)+4;py++)for(let px=Math.round(x-11);px<Math.round(x-11)+22;px++)if(px>=rect[0]&&px<=rect[2]&&py>=rect[1]&&py<=rect[3]&&!obstacles[py*width+px])ctx.fillRect(px,py,1,1);}
      function isPillow(point){if(!spec.pillow)return false;const r=spec.pillow;return point.x>=support.x+r[0]&&point.x<=support.x+r[2]&&point.y>=support.y+r[1]&&point.y<=support.y+r[3];}
      const result={rect,points,obstacles,canStand:stand,nearest:closest,findPath:route,move:step,shadow:surfaceShadow,isPillow};surfaceCache.set(object.id,result);return result;
    }
    return {width,height,profile,occupied,canStand,canIdle,nearest,findPath,contacts,hit,move,shadow,geometry,surface};
  }
  window.MorjiaCollision={prepare,create};
})();
