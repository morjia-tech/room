/* 採用した地図に、既存の猫・青い渦・家との往復を重ねる。保存データは変更しない。 */
(() => {
  const config=window.MORJIA_FIELD;if(!config?.enabled)return;
  const size=config.size,step=2,cols=size/step,motion=matchMedia('(prefers-reduced-motion: reduce)');
  const returnOnStart=returnFlag(),startOutside=new URLSearchParams(location.search).get('field')==='1'||returnOnStart;
  const entering=()=>window.MorjiaRoomSound?.awaitingChoice||window.MorjiaRoomEntry?.active;
  const directions={ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],s:[0,1],a:[-1,0],d:[1,0],w:[0,-1]};
  const held=new Set(),background=document.createElement('canvas');background.width=background.height=size;
  const brush=background.getContext('2d',{willReadFrequently:true});brush.imageSmoothingEnabled=false;
  let bridge=null,loading=null,prepared=false,failed=false,requesting=false,active=false,view='room',fade=null,travel=null,initialPending=startOutside;
  let blocked=null,valid=null,portalArt=null,portalBounds=null,waterFrames=[],route=[],pending=null,portalLatch=false;
  const player={x:config.spawn[0],y:config.spawn[1],direction:0,moving:false};
  let trail=[],trailLength=0;
  let encounterDistance=0,nextEncounter=config.encounters?.firstDistance||72;
  const battle=window.MorjiaFieldBattle;
  const inside=(x,y,r)=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3];
  function loadImage(url){return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error(url));image.src=url;});}
  function inPolygon(x,y,points){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
  function prepareWater(pixels,blue){
    // 元の波模様だけを1〜2ドットずつ動かす。岸・橋の縁は元画像のまま。
    const water=new Uint8Array(size*size),interior=[];
    const bridgeEdge=[config.bridge[0]-3,config.bridge[1]-16,config.bridge[2]+3,config.bridge[3]+3];
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      if(inside(x,y,bridgeEdge))continue;
      const i=y*size+x,p=i*4,r=pixels[p],g=pixels[p+1],b=pixels[p+2];
      if(blue[i]){water[i]=1;continue;}
      if(r<155||g<175||b<195||b<r-6||b<g-6)continue;
      let nearby=0;
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
        const px=x+dx,py=y+dy;if(px>=0&&py>=0&&px<size&&py<size)nearby+=blue[py*size+px];
      }
      if(nearby>=5)water[i]=1;
    }
    for(let y=2;y<size-2;y++)for(let x=2;x<size-2;x++){
      let safe=true;
      for(let dy=-2;dy<=2&&safe;dy++)for(let dx=-2;dx<=2;dx++)if(!water[(y+dy)*size+x+dx]){safe=false;break;}
      if(safe)interior.push(y*size+x);
    }
    waterFrames=[background];
    for(let frame=1;frame<8;frame++){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
      const context=canvas.getContext('2d'),image=context.createImageData(size,size);image.data.set(pixels);
      const phase=Math.sin(frame*Math.PI/4);
      for(const i of interior){
        const y=Math.floor(i/size),shift=Math.round(phase*(1.3+.6*Math.sin(y*.16))),from=(i+shift)*4,to=i*4;
        image.data[to]=pixels[from];image.data[to+1]=pixels[from+1];image.data[to+2]=pixels[from+2];
      }
      context.putImageData(image,0,0);waterFrames.push(canvas);
    }
  }
  function prepareNavigation(){
    const pixels=brush.getImageData(0,0,size,size).data,blue=new Uint8Array(size*size);blocked=new Uint8Array(size*size);
    for(let i=0;i<blue.length;i++){const r=pixels[i*4],g=pixels[i*4+1],b=pixels[i*4+2];blue[i]=b>150&&b>r+45&&b>g+35?1:0;}
    prepareWater(pixels,blue);
    // 白い波のすき間も水面として扱う。橋の床だけは後で明示的に開ける。
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      let water=0,count=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const px=x+dx,py=y+dy;if(px>=0&&py>=0&&px<size&&py<size){water+=blue[py*size+px];count++;}}
      if(water/count>.3||config.forests.some(r=>inside(x,y,r))||inPolygon(x,y,config.mountains)||inside(x,y,config.home.rect))blocked[y*size+x]=1;
      if(inside(x,y,config.bridge))blocked[y*size+x]=0;
    }
    valid=new Uint8Array(cols*cols);
    for(let y=0;y<cols;y++)for(let x=0;x<cols;x++)valid[y*cols+x]=canStand(x*step+1,y*step+1)?1:0;
  }
  function canStand(x,y){
    x=Math.round(x);y=Math.round(y);if(!blocked||x<4||y<5||x>=size-4||y>=size-3)return false;
    for(const [dx,dy]of [[-3,-1],[3,-1],[-3,1],[3,1],[0,0]])if(blocked[(y+dy)*size+x+dx])return false;
    return true;
  }
  function nearest(point,limit=12){
    const cx=Math.round((point.x-1)/step),cy=Math.round((point.y-1)/step);let found=null,best=limit*limit;
    for(let y=Math.max(0,cy-6);y<=Math.min(cols-1,cy+6);y++)for(let x=Math.max(0,cx-6);x<=Math.min(cols-1,cx+6);x++)if(valid[y*cols+x]){const px=x*step+1,py=y*step+1,d=(px-point.x)**2+(py-point.y)**2;if(d<=best){best=d;found={x:px,y:py,id:y*cols+x};}}
    return found;
  }
  function lineClear(a,b){const distance=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(distance/.7));for(let i=0;i<=n;i++)if(!canStand(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;return true;}
  function findPath(from,to){
    const start=nearest(from),end=nearest(to);if(!start||!end)return null;
    const previous=new Int32Array(cols*cols).fill(-2),queue=new Int32Array(cols*cols);let read=0,write=1;queue[0]=start.id;previous[start.id]=-1;
    while(read<write){const id=queue[read++];if(id===end.id)break;const x=id%cols,y=Math.floor(id/cols);for(const [dx,dy]of [[0,-1],[-1,0],[1,0],[0,1]]){const nx=x+dx,ny=y+dy,next=ny*cols+nx;if(nx>=0&&ny>=0&&nx<cols&&ny<cols&&valid[next]&&previous[next]===-2){previous[next]=id;queue[write++]=next;}}}
    if(previous[end.id]===-2)return null;
    const points=[];for(let id=end.id;id!==-1;id=previous[id])points.push({x:(id%cols)*step+1,y:Math.floor(id/cols)*step+1});points.reverse();
    const smooth=[];let at=0;while(at<points.length-1){let next=points.length-1;while(next>at+1&&!lineClear(points[at],points[next]))next--;smooth.push(points[next]);at=next;}
    if(!smooth.length&&Math.hypot(from.x-end.x,from.y-end.y)>.5)smooth.push({x:end.x,y:end.y});return smooth;
  }
  function load(){
    if(loading)return loading;
    loading=Promise.all([loadImage(config.background),loadImage('assets/travel-portal-v2.png')]).then(([map,portal])=>{
      brush.drawImage(map,0,0,size,size);prepareNavigation();
      portalArt=window.MorjiaTravelPortal.prepare(portal);const frame=portalArt.frame(0),p=frame.getContext('2d').getImageData(0,0,frame.width,frame.height).data;
      let left=frame.width,top=frame.height,right=-1,bottom=-1;for(let y=0;y<frame.height;y++)for(let x=0;x<frame.width;x++)if(p[(y*frame.width+x)*4+3]>160){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
      portalBounds=[left,top,right-left+1,bottom-top+1];prepared=true;failed=false;
    }).catch(error=>{failed=true;loading=null;throw error;});return loading;
  }
  function stop(){held.clear();route=[];pending=null;player.moving=false;trail=[];trailLength=0;window.MorjiaRoomSound?.rest();}
  function returnFlag(value){
    const state=history.state&&typeof history.state==='object'?{...history.state}:{};
    if(value===undefined)return state.morjiaFieldReturn===true;
    if(value)state.morjiaFieldReturn=true;else delete state.morjiaFieldReturn;
    history.replaceState(state,'');
  }
  function placeBelowPortal(){
    const p=nearest({x:config.portal.approach[0],y:config.portal.approach[1]+12})||{x:config.spawn[0],y:config.spawn[1]};
    Object.assign(player,{x:p.x,y:p.y,direction:0,moving:false});portalLatch=true;
  }
  function begin(outward,returning=false){
    stop();bridge.closeDialogue();bridge.pause();active=true;fade={outward,started:performance.now(),switched:false};
    encounterDistance=0;nextEncounter=config.encounters?.firstDistance||72;
    if(outward){Object.assign(player,{x:config.spawn[0],y:config.spawn[1],direction:0,moving:false});portalLatch=false;}
    if(outward&&returning)placeBelowPortal();
  }
  function open(returning=false){
    if(!bridge||active||requesting)return false;
    if(prepared){begin(true,returning);return true;}
    requesting=true;load().then(()=>{requesting=false;begin(true,returning);}).catch(()=>{requesting=false;bridge.say('そとを　よみこめなかった。\nもういちど　ためしてね。');});return true;
  }
  function close(){if(active&&view==='field'&&!fade&&!travel&&!battle?.active&&!window.MorjiaEncounterTransition?.active)begin(false);}
  function goTo(point,object=null){
    if(!active||view!=='field'||fade||travel||battle?.active||window.MorjiaEncounterTransition?.active||entering())return false;
    const found=findPath(player,point);if(!found)return false;
    held.clear();bridge.closeDialogue();trail=[];trailLength=0;route=found;pending=object;
    if(!route.length&&object)interact(object);return true;
  }
  function interact(object){
    stop();if(object==='home'){close();return;}
    if(object==='portal'){
      portalLatch=true;
      if(!config.portal.url){bridge.say(config.portal.message);return;}
      let destination;
      try{destination=new URL(config.portal.url,location.href);if(!['https:','http:'].includes(destination.protocol)||destination.href===location.href)throw Error('Invalid destination');}
      catch{bridge.say('いきさきを　ひらけなかった。');return;}
      bridge.closeDialogue();window.MorjiaPortalTransition.start(bridge.canvas,{x:config.portal.center[0],y:config.portal.center[1]});
      travel={started:performance.now(),url:destination.href,committed:false};
    }
  }
  function face(dx,dy){
    const length=Math.hypot(dx,dy);if(!length)return;trail.push({dx,dy,length});trailLength+=length;
    while(trailLength>6){const first=trail[0],take=Math.min(first.length,trailLength-6),keep=1-take/first.length;first.dx*=keep;first.dy*=keep;first.length-=take;trailLength-=take;if(first.length<.0001)trail.shift();}
    let x=0,y=0;for(const d of trail){x+=d.dx;y+=d.dy;}const horizontal=[1,2].includes(player.direction),useX=horizontal?Math.abs(x)*1.25>=Math.abs(y):Math.abs(x)>Math.abs(y)*1.25;player.direction=useX?(x<0?1:2):(y<0?3:0);
  }
  function update(delta,now){
    if(battle?.active||window.MorjiaEncounterTransition?.active){player.moving=false;window.MorjiaRoomSound?.rest();return;}
    if(travel){
      if(!travel.committed&&now-travel.started>=window.MorjiaPortalTransition.duration){
        travel.committed=true;
        try{returnFlag(true);location.assign(travel.url);}
        catch{travel=null;window.MorjiaPortalTransition.cancel();returnFlag(false);bridge.say('いきさきを　ひらけなかった。');}
      }return;
    }
    if(fade){const elapsed=now-fade.started,duration=motion.matches?1:360;
      if(elapsed>=duration/2&&!fade.switched){fade.switched=true;view=fade.outward?'field':'room';bridge.setView(view==='field');}
      if(elapsed>=duration){if(!fade.outward)active=false;fade=null;}return;
    }
    if(view!=='field'||document.hidden)return;
    if(entering()){player.moving=false;window.MorjiaRoomSound?.rest();return;}
    if(!bridge.dialogueHidden()){player.moving=false;window.MorjiaRoomSound?.rest();return;}
    const before={x:player.x,y:player.y},direction=held.size?directions[[...held].at(-1)]:null;
    if(direction){route=[];pending=null;const [dx,dy]=direction;player.direction=dx<0?1:dx>0?2:dy<0?3:0;
      let distance=delta*config.speed;while(distance>0){const n=Math.min(.5,distance),x=player.x+dx*n,y=player.y+dy*n;if(!canStand(x,y))break;player.x=x;player.y=y;distance-=n;}
    }else{let distance=delta*config.speed;while(distance>0&&route.length){const to=route[0],dx=to.x-player.x,dy=to.y-player.y,d=Math.hypot(dx,dy);if(d<.001){route.shift();continue;}const n=Math.min(distance,d);player.x+=dx/d*n;player.y+=dy/d*n;distance-=n;if(n===d)route.shift();}face(player.x-before.x,player.y-before.y);}
    const moved=Math.hypot(player.x-before.x,player.y-before.y);player.moving=moved>.001;
    if(player.moving)window.MorjiaRoomSound?.walk(moved);else window.MorjiaRoomSound?.rest();
    if(!route.length&&pending){const object=pending;pending=null;interact(object);return;}
    if(inside(player.x,player.y,config.home.trigger)){close();return;}
    const inPortal=Math.hypot(player.x-config.portal.approach[0],player.y-config.portal.approach[1])<6;
    if(inPortal&&!portalLatch)interact('portal');if(!inPortal)portalLatch=false;
    const encounters=config.encounters;
    if(!moved||!encounters?.enabled||!battle?.ready||pending||fade||travel)return;
    const radius=encounters.safeRadius,nearHome=Math.hypot(player.x-config.home.door[0],player.y-config.home.door[1])<radius,nearPortal=Math.hypot(player.x-config.portal.approach[0],player.y-config.portal.approach[1])<radius;
    if(nearHome||nearPortal||inside(player.x,player.y,[config.bridge[0]-8,config.bridge[1]-8,config.bridge[2]+8,config.bridge[3]+8]))return;
    encounterDistance+=moved;
    if(encounterDistance>=nextEncounter){stop();bridge.closeDialogue();const launch=()=>{if(battle.start()){encounterDistance=0;return true;}return false;};if(window.MorjiaEncounterTransition)window.MorjiaEncounterTransition.start(launch);else launch();}
  }
  function draw(context,now){
    if(view==='room')bridge.drawRoom(now);
    else{
      const waterFrame=motion.matches?0:Math.floor(now/200)%waterFrames.length;
      context.imageSmoothingEnabled=false;context.drawImage(waterFrames[waterFrame]||background,0,0);const b=portalBounds,w=config.portal.width,h=Math.round(w*b[3]/b[2]),[x,y]=config.portal.center;
      context.drawImage(portalArt.frame(motion.matches?0:now),...b,Math.round(x-w/2),Math.round(y-h/2),w,h);
      context.fillStyle='rgba(49,82,23,.25)';context.fillRect(Math.round(player.x)-7,Math.round(player.y)-2,14,2);
      bridge.drawCat(context,Math.round(player.x),Math.round(player.y),player.direction,player.moving?Math.floor(now/135)%4:0,config.catWidth);
    }
    if(fade&&!motion.matches){const t=Math.min(1,(now-fade.started)/360),opacity=t<.5?t*2:(1-t)*2;context.fillStyle=`rgba(33,28,31,${opacity})`;context.fillRect(0,0,context.canvas.width,context.canvas.height);}
    if(travel)window.MorjiaPortalTransition.draw(context,now-travel.started);
  }
  function connect(value){
    bridge=value;const canvas=value.canvas;
    battle?.connect({finish(){stop();encounterDistance=0;const settings=config.encounters;nextEncounter=settings.minDistance+Math.random()*(settings.maxDistance-settings.minDistance);canvas.focus({preventScroll:true});}});
    canvas.addEventListener('pointerdown',event=>{
      if(!active)return;event.stopImmediatePropagation();event.preventDefault();if(fade||travel||battle?.active||window.MorjiaEncounterTransition?.active||entering()||event.button>0)return;
      if(!bridge.dialogueHidden()){bridge.advanceDialogue();return;}
      const b=canvas.getBoundingClientRect(),point={x:(event.clientX-b.left)/b.width*size,y:(event.clientY-b.top)/b.height*size};canvas.focus({preventScroll:true});
      if(inside(point.x,point.y,config.home.rect))goTo({x:config.home.door[0],y:config.home.door[1]},'home');
      else if(Math.hypot(point.x-config.portal.center[0],(point.y-config.portal.center[1])*1.5)<config.portal.width/2+4)goTo({x:config.portal.approach[0],y:config.portal.approach[1]},'portal');
      else goTo(point);
    },true);
    canvas.addEventListener('pointermove',()=>{if(active)canvas.style.cursor='pointer';});
    window.addEventListener('keydown',event=>{
      if(!active||battle?.active||window.MorjiaEncounterTransition?.active||entering())return;if(event.target.closest('button,a,input,textarea,select'))return;
      const key=event.key.length===1?event.key.toLowerCase():event.key;
      if(!directions[key]&&!['Enter',' ','Escape'].includes(key))return;
      event.preventDefault();event.stopImmediatePropagation();if(fade)return;
      if(travel){if(key==='Escape'&&!travel.committed){travel=null;window.MorjiaPortalTransition.cancel();}return;}
      if(key==='Escape'){if(!bridge.dialogueHidden())bridge.closeDialogue();else close();return;}
      if(directions[key]){bridge.closeDialogue();if(!held.has(key)){route=[];pending=null;trail=[];trailLength=0;}held.add(key);}
      else if(!event.repeat){if(!bridge.dialogueHidden())bridge.advanceDialogue();else if(Math.hypot(player.x-config.portal.approach[0],player.y-config.portal.approach[1])<20)interact('portal');else if(Math.hypot(player.x-config.home.door[0],player.y-config.home.door[1])<18)interact('home');}
    },true);
    window.addEventListener('keyup',event=>held.delete(event.key.length===1?event.key.toLowerCase():event.key));
    window.addEventListener('blur',()=>{if(active)stop();});document.addEventListener('visibilitychange',()=>{if(active&&document.hidden)stop();});
    if(returnOnStart)returnFlag(false);
    if(startOutside){
      // 最初から外を指定している場合は、入室の暗幕の下で目的地を準備する。
      load().then(()=>{
        begin(true,returnOnStart);fade=null;view='field';bridge.setView(true);
        draw(canvas.getContext('2d'),performance.now());
      }).catch(()=>{bridge.say('そとを　よみこめなかった。\nもういちど　ためしてね。');}).finally(()=>{
        initialPending=false;document.dispatchEvent(new Event('morjia-initial-scene-ready'));
      });
    }else load().catch(()=>{});
  }
  // 通常サイトから「戻る」で復元されたとき、黒い画面や即再転送を残さない。
  window.addEventListener('pageshow',()=>{
    if(!bridge||(!travel&&!returnFlag()))return;
    returnFlag(false);travel=null;window.MorjiaPortalTransition.cancel();fade=null;stop();active=true;view='field';placeBelowPortal();bridge.setView(true);draw(bridge.canvas.getContext('2d'),performance.now());
  });
  window.MorjiaField={enabled:true,connect,load,open,close,update,draw,goTo,
    get active(){return active;},get ready(){return prepared;},get failed(){return failed;},get initializing(){return initialPending;},
    get state(){return {active,view,position:{x:player.x,y:player.y},moving:player.moving,transitioning:!!fade||!!travel,travelling:!!travel,travelPhase:window.MorjiaPortalTransition.phase,route:route.map(p=>({...p})),battle:!!battle?.active,encounterTransition:!!window.MorjiaEncounterTransition?.active,encounterDistance,nextEncounter};},
    get navigation(){return {canStand,findPath,background};}
  };
})();
