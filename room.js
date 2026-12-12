'use strict';

(() => {
  const WIDTH=320, COLS=320;
  let floor=new URLSearchParams(location.search).get('floor')==='1'?1:2;
  let HEIGHT=window.MorjiaFloors.floors[floor].height;
  const canvas=document.querySelector('#room');
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  const screen=document.querySelector('#screen-wrap');
  const message=document.querySelector('#message');
  const dialogue=document.querySelector('#room-dialogue');
  const readingImage=document.querySelector('#reading-image'),readingChoices=document.querySelector('#reading-choices');
  const panel=document.querySelector('#panel');
  const panelContent=document.querySelector('#panel-content');
  const panelLabel=document.querySelector('#panel-label');
  const keys=new Set();
  const cats=new Image(), rearCats=new Image(), sleepingCat=new Image();
  const catArt={};
  const sprites=[];
  const idleMotions=window.MorjiaCatMotions?.createController();
  const sound=window.MorjiaRoomSound;
  const roomText=window.MorjiaRoomText;
  const entering=()=>sound?.awaitingChoice||window.MorjiaRoomEntry?.active||window.MorjiaField?.active;
  let readingPage=null,dialogueAfter=null;
  // 説明の会話は必要な物だけ。座る・乗る・寝る操作には会話を重ねない。
  const spokenFurniture=new Set(['tv1','tv2','ps5Controller','bookshelf','bookshelf2']);
  const player={x:170,y:126,direction:0,moving:false,step:0};
  let facingTrail=[],facingDistance=0;
  let path=[],pendingObject=null,target=null,hovered=null,nearby=null,lastTime=0,ready=false;
  let bedRest=null,perchRest=null,sleepFrame=null;
  const bedPillow={x:20,y:window.MorjiaFloors.floors[2].objects.find(object=>object.id==='bed').rect[1]+26};
  let transition=null,stairCooldown=0,doorCooldown=0;

  let objects=[],collision=null,collisionProfile=null;
  const collisionRooms=new Map();
  const inside=(x,y,r,padding=0)=>x>=r[0]-padding&&x<=r[2]+padding&&y>=r[1]-padding&&y<=r[3]+padding;
  const nodePoint=id=>({x:id%COLS,y:Math.floor(id/COLS)});
  function setFloor(value,arrival=false){
    sound?.rest();
    idleMotions?.reset();resetPathFacing();
    floor=value;const info=window.MorjiaFloors.floors[floor];HEIGHT=info.height;
    canvas.width=WIDTH;canvas.height=HEIGHT;ctx.imageSmoothingEnabled=false;screen.style.aspectRatio=WIDTH+'/'+HEIGHT;
    objects=info.objects.filter(object=>object.id!=='door'||window.MorjiaField?.enabled||window.MORJIA_ADVENTURES?.worldEnabled!==false).map(object=>({...object}));
    if(!collisionRooms.has(floor))collisionRooms.set(floor,window.MorjiaCollision.create({floor,width:WIDTH,height:HEIGHT,profile:collisionProfile}));
    collision=collisionRooms.get(floor);
    for(const object of objects){object.contacts=collision.contacts(object);object.surface=collision.surface(object);const contact=object.contacts[0];if(contact){object.approach=[contact.x,contact.y];object.face=contact.face;}}
    path=[];pendingObject=null;target=null;hovered=null;nearby=null;bedRest=null;perchRest=null;keys.clear();
    const spawn=arrival?info.arrival:info.spawn;Object.assign(player,{x:spawn[0],y:spawn[1],moving:false,step:0,direction:0});
    Object.assign(player,nodePoint(nearestNode(player)));
    closeDialogue();
    canvas.setAttribute('aria-label',floor+'階の'+info.name+'。床をクリックで移動、家具をクリックで調べます。');
    applyContent(false);
  }
  function useStairs(destination){
    if(transition||performance.now()<stairCooldown)return;
    closeDialogue();keys.clear();path=[];pendingObject=null;target=null;player.moving=false;
    transition={startedAt:performance.now(),destination,switched:false};
  }

  function nearestNode(point,maxDistance=Infinity){const p=collision.nearest(point,maxDistance);return p?p.y*COLS+p.x:-1;}
  function findPath(start,end){return start<0||end<0?null:collision.findPath(nodePoint(start),nodePoint(end));}

  function clearReading(){readingPage=null;readingChoices.replaceChildren();readingChoices.hidden=true;readingImage.hidden=true;readingImage.removeAttribute('src');}
  function closeDialogue(){dialogueAfter=null;roomText?.cancel();dialogue.hidden=true;clearReading();}
  function say(text,speaker=window.MorjiaContent.data.room.speaker,instant=false,after=null){clearReading();dialogueAfter=after;document.querySelector('.speaker').textContent=speaker;dialogue.hidden=!text;dialogue.querySelector('.dialogue-body').scrollTop=0;roomText.show(text,{speaker,instant,hasAction:!!after});}
  function advanceDialogue(){if(roomText.advance())return;const after=dialogueAfter;closeDialogue();if(after)after();else canvas.focus({preventScroll:true});}
  function openReading(page){
    const book=window.MorjiaContent.reading(page);if(!book)return;
    say(book.text,book.title,true);readingPage=page;dialogue.hidden=false;
    if(book.image){readingImage.src=book.image;readingImage.alt=book.title;readingImage.hidden=false;}
    const choices=[...(book.choices||[]),...(book.back?[{label:'もどる',page:book.back}]:[])];
    for(const choice of choices){const button=document.createElement('button');button.type='button';button.textContent=choice.label;button.addEventListener('click',()=>openReading(choice.page));readingChoices.append(button);}
    if(book.url){const link=document.createElement('a');link.href=book.url;link.textContent='くわしく見る';readingChoices.append(link);}
    readingChoices.hidden=!readingChoices.childElementCount;
    dialogue.querySelector('.dialogue-body').scrollTop=0;
  }
  document.querySelector('#close-message').addEventListener('click',()=>{closeDialogue();canvas.focus({preventScroll:true});});
  dialogue.addEventListener('click',event=>{if(event.target.closest('button,a')||window.getSelection()?.toString())return;if(!readingPage){event.preventDefault();advanceDialogue();}});
  function resetPathFacing(){facingTrail=[];facingDistance=0;}
  function facePathMovement(dx,dy){
    const length=Math.hypot(dx,dy);if(length<.0001)return;
    facingTrail.push({dx,dy,length});facingDistance+=length;
    // 1ドットの段差ごとではなく、直近6ドットの動きで向きを決める。
    while(facingDistance>6){
      const first=facingTrail[0],remove=Math.min(first.length,facingDistance-6),keep=1-remove/first.length;
      first.dx*=keep;first.dy*=keep;first.length-=remove;facingDistance-=remove;
      if(first.length<.0001)facingTrail.shift();
    }
    let x=0,y=0;for(const step of facingTrail){x+=step.dx;y+=step.dy;}
    if(Math.hypot(x,y)<.001)return;
    const horizontal=player.direction===1||player.direction===2;
    const keepHorizontal=horizontal?Math.abs(x)*1.25>=Math.abs(y):Math.abs(x)>Math.abs(y)*1.25;
    player.direction=keepHorizontal?(x<0?1:2):(y<0?3:0);
  }
  function followPath(position,route,distance){
    const start={x:position.x,y:position.y};
    while(distance>0&&route.length){
      const next=route[0],dx=next.x-position.x,dy=next.y-position.y,length=Math.hypot(dx,dy);
      if(length<.0001){route.shift();continue;}
      if(length<=distance){position.x=next.x;position.y=next.y;distance-=length;route.shift();}
      else{position.x+=dx/length*distance;position.y+=dy/length*distance;distance=0;}
    }
    facePathMovement(position.x-start.x,position.y-start.y);
    sound?.walk(Math.hypot(position.x-start.x,position.y-start.y),perchRest?.object.id==='bed'?'cloth':'wood');
  }
  function goTo(point,object=null){
    if(transition)return;
    closeDialogue();
    if(object?.occupiedBy)object=objects.find(o=>o.id===object.occupiedBy);
    idleMotions?.reset();
    if(bedRest){leaveBed(()=>goTo(point,object),point);return;}
    if(perchRest){leavePerch(()=>goTo(point,object),point);return;}
    let end,route;
    if(object){
      const candidates=[...(object.contacts||[{x:point.x,y:point.y,face:object.face}])].sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y)),faces=new Set(),options=candidates.filter(contact=>{if(faces.has(contact.face))return false;faces.add(contact.face);return true;});
      let best=Infinity,chosen=null;const start=nearestNode(player);
      // 各方向を最大1本ずつ比較し、見かけだけ近い遠回りを避ける。
      for(const contact of options){if(Math.hypot(contact.x-player.x,contact.y-player.y)>=best)continue;const candidateEnd=nearestNode(contact),candidateRoute=findPath(start,candidateEnd);if(!candidateRoute)continue;const length=candidateRoute.reduce((sum,p,i)=>i?sum+Math.hypot(p.x-candidateRoute[i-1].x,p.y-candidateRoute[i-1].y):sum,0);if(length<best){best=length;chosen={contact,end:candidateEnd,route:candidateRoute};}}
      if(!chosen)for(const contact of candidates){const candidateEnd=nearestNode(contact),candidateRoute=findPath(start,candidateEnd);if(candidateRoute){chosen={contact,end:candidateEnd,route:candidateRoute};break;}}
      if(chosen){({end,route}=chosen);object.approach=[chosen.contact.x,chosen.contact.y];object.face=chosen.contact.face;}
    }else{end=nearestNode(point,15);route=findPath(nearestNode(player),end);}
    if(!route)return;
    resetPathFacing();path=route;
    pendingObject=object;
    const p=nodePoint(end);
    target={x:p.x,y:p.y,object:!!object};
    canvas.focus({preventScroll:true});
  }

  function objectAt(point){
    // 入口がマットの下に隠れないよう、下中央だけ出口のクリックを優先する。
    const door=objects.find(object=>object.id==='door');
    if(door&&inside(point.x,point.y,[door.rect[0],door.rect[1]-12,door.rect[2],door.rect[3]]))return door;
    const npc=objects.find(object=>object.npc&&collision.hit(object,point.x,point.y));if(npc)return npc;
    const object=objects.find(object=>collision.hit(object,point.x,point.y));return object?.occupiedBy?objects.find(o=>o.id===object.occupiedBy):object||null;
  }
  function pointerPosition(event){const box=canvas.getBoundingClientRect();return{x:(event.clientX-box.left)/box.width*WIDTH,y:(event.clientY-box.top)/box.height*HEIGHT};}
  function touchObjectAt(point){
    const exact=objectAt(point);if(exact)return exact;
    const radius=Math.min(6,9*WIDTH/canvas.getBoundingClientRect().width);let best=radius*radius,match=null;
    for(const object of objects){
      if(!(object.surface||object.npc||object.stairs||object.action||spokenFurniture.has(object.id)||['bookshelf','bookshelf2','bed'].includes(object.id)))continue;
      const bounds=collision.geometry.get(object.id)?.bounds||object.rect;if(!inside(point.x,point.y,bounds,radius))continue;
      for(let y=Math.floor(point.y-radius);y<=Math.ceil(point.y+radius);y++)for(let x=Math.floor(point.x-radius);x<=Math.ceil(point.x+radius);x++){const d=(x-point.x)**2+(y-point.y)**2;if(d<=best&&collision.hit(object,x,y)){best=d;match=object;}}
    }
    return match?.occupiedBy?objects.find(object=>object.id===match.occupiedBy):match;
  }
  canvas.addEventListener('pointerdown',event=>{
    if(!ready||entering()||transition||panel.open||event.button>0)return;
    event.preventDefault();
    if(!dialogue.hidden&&!readingPage){advanceDialogue();return;}
    keys.clear();
    closeDialogue();
    const point=pointerPosition(event),object=event.pointerType==='touch'?touchObjectAt(point):objectAt(point);
    if(object?.surface?.isPillow(point)){
      if(bedRest)return;
      if(perchRest?.object.id===object.id)enterBed(object);
      else goTo({x:object.approach[0],y:object.approach[1]},object);
    }else if(object?.surface?.points.length){
      if(bedRest&&object.id==='bed')wakeOnBed(point);
      else if(perchRest?.object.id===object.id&&perchRest.phase!=='exit')moveOnSurface(point);
      else goTo({x:object.approach[0],y:object.approach[1]},{...object,rideTarget:point});
    }else if(perchRest?.phase==='perched'&&((perchRest.object.id==='desk'&&['computer','mouse'].includes(object?.id))||(perchRest.object.id==='table'&&object?.id==='trinket'))){
      perchRest.path=[];perchRest.target=null;inspect(object);
    }else if(object)goTo({x:object.approach[0],y:object.approach[1]},object);
    else goTo(point);
    canvas.focus({preventScroll:true});
  });
  canvas.addEventListener('pointermove',event=>{if(window.MorjiaField?.active)return;hovered=event.pointerType==='touch'?null:objectAt(pointerPosition(event));canvas.style.cursor=hovered?'pointer':'crosshair';});
  canvas.addEventListener('pointerleave',()=>{hovered=null;});
  canvas.addEventListener('contextmenu',event=>event.preventDefault());

  const arrowKeys={ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],s:[0,1],a:[-1,0],d:[1,0],w:[0,-1]};
  window.addEventListener('keydown',event=>{
    if(entering()||window.MorjiaAdventures?.active||panel.open||transition)return;
    if(event.key==='Escape'){closeDialogue();return;}
    if(event.target.closest('button,a,input,textarea,select'))return;
    if(arrowKeys[event.key]){
      closeDialogue();event.preventDefault();
      if(!keys.has(event.key)){resetPathFacing();path=[];pendingObject=null;target=null;}
      keys.add(event.key);
      if(bedRest?.phase==='sleep')wakeOnBed();
      if(perchRest){perchRest.path=[];perchRest.target=null;perchRest.queuedPoint=null;}
    }else if(event.key==='Enter'||event.key===' '){
      if(event.repeat)return;
      if(event.target===canvas||event.target===document.body){event.preventDefault();inspectNearby();}
    }
  });
  window.addEventListener('keyup',event=>keys.delete(event.key));
  window.addEventListener('blur',()=>keys.clear());
  document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();path=[];pendingObject=null;target=null;player.moving=false;}});

  function inspectNearby(){
    if(window.MorjiaAdventures?.active||panel.open||transition)return;
    if(!dialogue.hidden){advanceDialogue();return;}
    idleMotions?.reset();
    if(bedRest){if(bedRest.phase==='sleep')wakeOnBed();return;}
    if(perchRest){leavePerch();return;}
    if(nearby){path=[];pendingObject=null;target=null;player.moving=false;inspect(nearby);}
  }
  function perchPose(now){
    if(perchRest.phase==='perched')return {...perchRest.position,lift:0};
    const t=Math.min(1,Math.max(0,(now-perchRest.startedAt)/perchRest.duration)),ease=t*t*(3-2*t);
    return {x:perchRest.from.x+(perchRest.to.x-perchRest.from.x)*ease,y:perchRest.from.y+(perchRest.to.y-perchRest.from.y)*ease,lift:Math.sin(t*Math.PI)*12};
  }
  function enterPerch(object){
    if(Math.hypot(player.x-object.approach[0],player.y-object.approach[1])>4){goTo({x:object.approach[0],y:object.approach[1]},object);return;}
    const surface=object.surface,preferred=object.rideTarget||(object.perch?{x:object.perch.position[0],y:object.perch.position[1]}:bedPillow),to=surface?.nearest(preferred);
    if(!to)return;
    // 床の位置と家具の上の位置を分離し、天板の中で独立して移動する。
    keys.clear();path=[];pendingObject=null;target=null;player.moving=false;player.step=0;player.direction=0;
    perchRest={phase:'enter',object,surface,startedAt:performance.now(),duration:420,from:{x:player.x,y:player.y},to,position:{...to},path:[],target:null};
    closeDialogue();updateNearby();
  }
  function moveOnSurface(point){
    if(!perchRest||perchRest.phase==='exit')return;
    if(perchRest.phase==='enter'){perchRest.queuedPoint={...point};return;}
    const route=perchRest.surface.findPath(perchRest.position,point);
    if(!route?.length)return;
    resetPathFacing();perchRest.path=route;perchRest.target={...route.at(-1)};
    closeDialogue();
  }
  function groundLanding(object,pose,toward=null){
    const score=p=>Math.hypot(p.x-pose.x,p.y-pose.y)+(toward ? .35*Math.hypot(p.x-toward.x,p.y-toward.y) : 0);
    return [...object.contacts].sort((a,b)=>score(a)-score(b))[0]||collision.nearest(player);
  }
  function wakeOnBed(point=null){
    if(!bedRest||bedRest.phase!=='sleep')return;
    const object=bedRest.object,now=performance.now(),from=bedPose(now),to=object.surface.nearest(bedPillow);
    if(!to)return;
    bedRest=null;player.moving=false;player.step=0;player.direction=0;
    perchRest={phase:'enter',object,surface:object.surface,startedAt:now,duration:220,from:{x:from.x,y:from.y-from.lift},to,position:{...to},path:[],target:null,queuedPoint:point};
    closeDialogue();updateNearby();
  }
  function leavePerch(after=null,toward=null){
    if(!perchRest){if(after)after();return;}
    if(perchRest.phase==='exit'){if(after)perchRest.after=after;return;}
    const now=performance.now(),pose=perchPose(now),object=perchRest.object;
    const landing=groundLanding(object,pose,toward);Object.assign(player,{x:landing.x,y:landing.y,moving:false});keys.clear();
    perchRest={phase:'exit',object,surface:perchRest.surface,startedAt:now,duration:360,from:{x:pose.x,y:pose.y-pose.lift},to:{x:landing.x,y:landing.y},after};
    player.direction=0;player.step=0;closeDialogue();updateNearby();
  }
  function bedPose(now){
    if(bedRest.phase==='sleep')return {...bedPillow,lift:0};
    const t=Math.min(1,Math.max(0,(now-bedRest.startedAt)/bedRest.duration));
    const ease=t*t*(3-2*t);
    return {
      x:bedRest.from.x+(bedRest.to.x-bedRest.from.x)*ease,
      y:bedRest.from.y+(bedRest.to.y-bedRest.from.y)*ease,
      lift:Math.sin(t*Math.PI)*12
    };
  }
  function enterBed(object){
    if(perchRest&&perchRest.phase!=='perched')return;
    const onBed=perchRest?.object.id===object.id;
    if(!onBed&&Math.hypot(player.x-object.approach[0],player.y-object.approach[1])>4){
      goTo({x:object.approach[0],y:object.approach[1]},object);return;
    }
    const from=onBed?perchPose(performance.now()):player;perchRest=null;
    keys.clear();path=[];pendingObject=null;target=null;player.moving=false;player.step=0;
    bedRest={phase:'enter',object,startedAt:performance.now(),duration:onBed?260:460,from:{x:from.x,y:from.y},to:bedPillow};
    closeDialogue();
    updateNearby();
  }
  function leaveBed(after=null,toward=null){
    if(!bedRest){if(after)after();return;}
    if(bedRest.phase==='exit'){if(after)bedRest.after=after;return;}
    const now=performance.now(),pose=bedPose(now),object=bedRest.object,landing=groundLanding(object,pose,toward);
    Object.assign(player,{x:landing.x,y:landing.y,moving:false});keys.clear();
    bedRest={phase:'exit',object,startedAt:now,duration:400,from:{x:pose.x,y:pose.y-pose.lift},to:{x:landing.x,y:landing.y},after};
    player.direction=2;player.step=0;
    closeDialogue();
    updateNearby();
  }
  function inspect(object){
    idleMotions?.reset();
    player.direction=object.face;
    const features=window.MORJIA_RUNTIME?.features;
    if((object.id==='computer'&&features?.computerMenu===false)||(object.id==='console'&&features?.consoleMenu===false)){
      const opening=object.id==='computer'?(window.MorjiaContent.data.objects.computer.message||'モルジアは　パソコンの\nスイッチ　をいれた！'):'モルジアは　ゲームきの\nスイッチ　をいれた！';
      say(opening+'\n\n何もない…',object.name);canvas.focus({preventScroll:true});return;
    }
    if(object.npc){window.MorjiaRoomNpcs.face(object.id,[3,2,1,0][object.face]);say(window.MorjiaContent.data.objects[object.key].message,object.name);canvas.focus({preventScroll:true});return;}
    if(object.id==='door'&&window.MorjiaField?.open())return;
    if(object.id==='computer'){say(window.MorjiaContent.data.objects.computer.message,object.name,false,()=>window.MorjiaAdventures?.openFor(object));canvas.focus({preventScroll:true});return;}
    if(window.MorjiaAdventures?.openFor(object))return;
    if(object.stairs){useStairs(object.stairs);return;}
    if(object.perch||(object.rideTarget&&object.surface)){enterPerch(object);return;}
    if(object.action){openPanel(object.action);return;}
    switch(object.id){
      case'console':openPanel('console');break;
      case'bookshelf':openPanel('bookshelf');break;
      case'notebook':openPanel('notes');break;
      case'bed':enterBed(object);break;
      default:if(spokenFurniture.has(object.id))say(window.MorjiaContent.data.objects[object.key]?.message||'');break;
    }
  }

  let currentPage=null;
  function openPanel(page){
    if((page==='console'||page.startsWith('game:'))&&window.MORJIA_RUNTIME?.features?.consoleMenu===false)return;
    window.MorjiaConsoleMenu?.dispose();panel.classList.toggle('console-menu',page==='console');
    if(['bookshelf','notes'].includes(page)){if(panel.open)panel.close();currentPage=null;const key=page==='bookshelf'?'bookshelf':'bookshelf2';say(window.MorjiaContent.data.objects[key].message,window.MorjiaContent.data.objects[key].name);return;}
    if(page.startsWith('article:')||page.startsWith('note:')){if(panel.open)panel.close();currentPage=null;openReading(page);return;}
    if(page==='console'&&window.MorjiaConsoleMenu){
      closeDialogue();keys.clear();currentPage=page;
      const menu=window.MorjiaConsoleMenu.mount(panelContent,{openGame:id=>openPanel('game:'+id),close:closePanel});
      document.querySelector('#close-panel').textContent='×';
      const opening=!panel.open;if(opening)panel.showModal();panel.scrollTop=0;menu.focus();
      if(opening)window.MorjiaScreenTransition?.reveal(panel,'console');return;
    }
    document.querySelector('#close-panel').textContent='もどる ×';
    const html=window.MorjiaContent.render(page);if(!html)return;
    closeDialogue();keys.clear();currentPage=page;
    panelContent.innerHTML=html;
    panelLabel.textContent=page==='console'||page.startsWith('game:')?window.MorjiaContent.data.objects.console.name:window.MorjiaContent.data.objects.bookshelf.name;
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
  }
  function applyContent(initial=false){
    const content=window.MorjiaContent.data;
    document.title=content.room.title+' | MORJIA';
    document.querySelector('#room-title').textContent=content.room.title;
    document.querySelector('.speaker').textContent=content.room.speaker;
    for(const object of objects)object.name=content.objects[object.key]?.name||object.name;
    if(initial)closeDialogue();
    if(panel.open&&currentPage)openPanel(currentPage);
    resize();
  }
  window.addEventListener('morjia-content-change',()=>applyContent(true));
  function closePanel(){panel.close();keys.clear();canvas.focus({preventScroll:true});}
  document.querySelector('#close-panel').addEventListener('click',closePanel);
  panel.addEventListener('close',()=>{window.MorjiaConsoleMenu?.dispose();keys.clear();canvas.focus({preventScroll:true});});
  panel.addEventListener('click',event=>{
    const page=event.target.closest('[data-page]');if(page){openPanel(page.dataset.page);return;}
    if(event.target===panel){const r=panel.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closePanel();}
  });

  function updateNearby(){
    let best=31*31,match=null,contact=null;
    for(const object of objects){if(object.occupiedBy)continue;for(const candidate of object.contacts){const d=(player.x-candidate.x)**2+(player.y-candidate.y)**2;if(d<best||(match&&d===best&&object.npc&&candidate.face===player.direction)){match=object;contact=candidate;best=d;}}}
    nearby=match?{...match,approach:[contact.x,contact.y],face:contact.face}:null;

  }

  function update(delta,now){
    if(entering()){player.moving=false;keys.clear();return;}
    idleMotions?.update(now,!window.MorjiaAdventures?.active&&!panel.open&&!transition&&!bedRest&&!perchRest&&!path.length&&!keys.size&&!player.moving&&!document.hidden&&collision.canIdle(player.x,player.y),player.direction);
    if(window.MorjiaAdventures?.active){player.moving=false;return;}
    if(transition){
      const elapsed=now-transition.startedAt;
      if(elapsed>=180&&!transition.switched){transition.switched=true;setFloor(transition.destination,true);stairCooldown=now+700;}
      if(elapsed>=360)transition=null;
      return;
    }
    if(panel.open){player.moving=false;return;}
    if(perchRest){
      player.moving=false;
      if(perchRest.phase==='perched'){
        const direction=keys.size?arrowKeys[Array.from(keys).at(-1)]:null;
        if(direction){
          perchRest.path=[];perchRest.target=null;
          player.direction=direction[0]<0?1:direction[0]>0?2:direction[1]<0?3:0;
          const moved=perchRest.surface.move(perchRest.position,direction[0],direction[1],delta*48);
          sound?.walk(Math.hypot(moved.x-perchRest.position.x,moved.y-perchRest.position.y),perchRest.object.id==='bed'?'cloth':'wood');
          perchRest.position={x:moved.x,y:moved.y};player.moving=moved.moved;
        }else{
          player.moving=perchRest.path.length>0;
          followPath(perchRest.position,perchRest.path,delta*48);
          if(!perchRest.path.length&&player.moving){player.moving=false;perchRest.target=null;}
        }
      }else if(now-perchRest.startedAt>=perchRest.duration){
        if(perchRest.phase==='enter'){
          perchRest={...perchRest,phase:'perched',startedAt:now};
          if(perchRest.queuedPoint){const point=perchRest.queuedPoint;perchRest.queuedPoint=null;moveOnSurface(point);}
        }
        else{const after=perchRest.after;perchRest=null;if(after)after();}
      }
      player.step=player.moving?Math.floor(now/135)%4:0;
      updateNearby();return;
    }
    if(bedRest){
      player.moving=false;
      if(bedRest.phase!=='sleep'&&now-bedRest.startedAt>=bedRest.duration){
        if(bedRest.phase==='enter'){
          bedRest={...bedRest,phase:'sleep',startedAt:now};
          closeDialogue();
        }else{
          const after=bedRest.after;bedRest=null;
          if(after)after();
        }
      }
      updateNearby();return;
    }
    const direction=keys.size?arrowKeys[Array.from(keys).at(-1)]:null;
    if(direction){
      path=[];target=null;
      player.direction=direction[0]<0?1:direction[0]>0?2:direction[1]<0?3:0;
      const moved=collision.move(player,direction[0],direction[1],delta*62);
      sound?.walk(Math.hypot(moved.x-player.x,moved.y-player.y));
      player.x=moved.x;player.y=moved.y;player.moving=moved.moved;
    }else{
      player.moving=path.length>0;
      followPath(player,path,delta*62);
      if(!path.length&&player.moving){
        player.moving=false;target=null;
        if(pendingObject){const object=pendingObject;pendingObject=null;inspect(object);}
      }
    }
    player.step=player.moving?Math.floor(now/135)%4:0;
    if(now>=stairCooldown&&inside(player.x,player.y,window.MorjiaFloors.floors[floor].stairTrigger))useStairs(floor===1?2:1);
    if(floor===1&&(player.moving||direction?.[1]>0)&&player.direction===0&&now>=doorCooldown&&inside(player.x,player.y,[146,248,186,256]))window.MorjiaField?.open();
    updateNearby();
  }

  function draw(now){
    ctx.clearRect(0,0,WIDTH,HEIGHT);
    window.MorjiaFloors.draw(ctx,floor,now);
    // 家具の点線枠や移動先の四角い印は重ねない。選択・移動の処理は共通のまま。
    if(bedRest?.phase==='sleep'){
      const width=36,height=Math.round(width*sleepFrame.sh/sleepFrame.sw+Math.sin((now-bedRest.startedAt)/900)*.5);
      ctx.drawImage(catArt.sleep,sleepFrame.sx,sleepFrame.sy,sleepFrame.sw,sleepFrame.sh,bedPillow.x-width/2,bedPillow.y-height,width,height);
      ctx.fillStyle='#4b352b';ctx.font='bold 8px monospace';
      ctx.fillText('z Z',bedPillow.x+9,bedPillow.y-height-4-Math.floor(now/600)%3);
      return;
    }
    const frame=sprites[player.direction*4+player.step];
    const pose=bedRest?bedPose(now):perchRest?perchPose(now):{x:player.x,y:player.y,lift:0};
    const size=42;
    const dw=frame.drawWidth||size,dh=frame.drawHeight||size;
    const footX=Math.round(pose.x),footY=Math.round(pose.y-pose.lift);
    const x=Math.round(footX-dw/2+(frame.offsetX||0)),y=Math.round(footY-frame.foot/frame.sh*dh);
    if(!bedRest&&!perchRest)collision.shadow(ctx,footX,footY);
    else if(perchRest?.phase==='perched')perchRest.surface.shadow(ctx,footX,footY);
    const source=player.direction===3?catArt.rear:catArt.walk;
    if(!idleMotions?.draw(ctx,footX,footY,now))ctx.drawImage(source,frame.sx,frame.sy,frame.sw,frame.sh,x,y,dw,dh);
  }
  function tick(now){
    const delta=Math.min((now-lastTime)/1000,.05);lastTime=now;
    if(ready){
      if(window.MorjiaField?.active){window.MorjiaField.update(delta,now);window.MorjiaField.draw(ctx,now);}
      else{update(delta,now);if(!player.moving)sound?.rest();draw(now);if(transition){const t=(now-transition.startedAt)/180;ctx.fillStyle=`rgba(43,34,30,${Math.max(0,Math.min(1,t<=1?t:2-t))})`;ctx.fillRect(0,0,WIDTH,HEIGHT);}}
    }
    requestAnimationFrame(tick);
  }

  function load(image,url){return new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error(url));image.src=url;});}
  function prepareSprites(){
    const prepared=window.MorjiaCatSprites.prepare(cats,rearCats,sleepingCat);
    Object.assign(catArt,prepared.art);sprites.length=0;sprites.push(...prepared.frames);sleepFrame=prepared.sleepFrame;
    window.MorjiaCatMotions?.prepare(prepared);
    collisionProfile=window.MorjiaCollision.prepare(prepared,window.MorjiaCatMotions);
  }
  function resize(){
    const app=document.querySelector('.room-app');
    const viewport=window.visualViewport;
    const availableWidth=Math.max(1,Math.min(960,(viewport?.width??window.innerWidth)-24));
    const availableHeight=Math.max(1,(viewport?.height??window.innerHeight)-16);
    const displayRatio=window.MorjiaFieldBattle?.active?4/3:WIDTH/HEIGHT;
    app.style.setProperty('--room-width',Math.floor(availableWidth)+'px');
    // 操作ボタンと端末の安全領域を含めて、部屋全体を画面内に収める。
    for(let pass=0;pass<2;pass++){
      const overhead=app.getBoundingClientRect().height-screen.getBoundingClientRect().height;
      const width=Math.max(1,Math.floor(Math.min(availableWidth,(availableHeight-overhead)*displayRatio)));
      app.style.setProperty('--room-width',width+'px');
    }
  }
  window.addEventListener('resize',resize);
  window.visualViewport?.addEventListener('resize',resize);
  document.addEventListener('fullscreenchange',resize);
  document.querySelector('#fullscreen-button').addEventListener('click',async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else say('このブラウザーでは そのまま あそんでね。');}
    catch{say('このブラウザーでは そのまま あそんでね。');}
  });
  resize();
  Promise.all([load(cats,'assets/morjia-cat-walk.png'),load(rearCats,'assets/morjia-cat-rear-footless.png'),load(sleepingCat,'assets/morjia-cat-sleep.png'),window.MorjiaFloors.loadArt(),window.MorjiaContent.load()]).then(()=>{
    prepareSprites();setFloor(floor);applyContent(true);ready=true;document.querySelector('#loading').hidden=true;lastTime=performance.now();requestAnimationFrame(tick);
    document.dispatchEvent(new Event('morjia-room-ready'));
    const roomBridge={
      pause(){idleMotions?.reset();keys.clear();path=[];pendingObject=null;target=null;player.moving=false;},
      resume(){keys.clear();canvas.focus({preventScroll:true});},
      openPage:openPanel,
      drawCat(brush,x,y,direction=0,step=0,width=30){
        const frame=sprites[direction*4+step],scale=width/42,dw=(frame.drawWidth||42)*scale,dh=(frame.drawHeight||42)*scale;
        brush.imageSmoothingEnabled=false;brush.drawImage(direction===3?catArt.rear:catArt.walk,frame.sx,frame.sy,frame.sw,frame.sh,Math.round(x-dw/2+(frame.offsetX||0)*scale),Math.round(y-frame.foot/frame.sh*dh),Math.round(dw),Math.round(dh));
      }
    };
    window.MorjiaAdventures?.connect(roomBridge);
    window.MorjiaField?.connect({...roomBridge,canvas,say,closeDialogue,advanceDialogue,
      dialogueHidden:()=>dialogue.hidden,drawRoom:draw,
      setView(outside){
        closeDialogue();
        sound?.setScene(outside?'field':'room');
        if(outside){HEIGHT=window.MORJIA_FIELD.size;canvas.width=WIDTH;canvas.height=HEIGHT;ctx.imageSmoothingEnabled=false;screen.style.aspectRatio='1';canvas.setAttribute('aria-label','モルジアの家の外。草地をタップして移動。家で部屋に戻り、橋の先の青い渦を調べられます。');}
        else{setFloor(1);const point=collision.nearest({x:166,y:244});Object.assign(player,point,{direction:3,moving:false});doorCooldown=performance.now()+800;}
        screen.dataset.view=outside?'field':'room';canvas.focus({preventScroll:true});resize();
      }
    });
    if(window.parent!==window&&new URLSearchParams(location.search).get('draft')==='1')window.parent.postMessage({type:'morjia-preview-ready'},location.origin);
  }).catch(()=>{document.querySelector('#loading').textContent='へやを よみこめませんでした。 ページを よみなおしてね。';});
})();
