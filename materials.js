'use strict';
(() => {
  const items=window.MORJIA_MATERIALS,art=window.MorjiaAdventureArt,grid=document.querySelector('#material-grid'),status=document.querySelector('#material-status');
  const labels={all:'全部',furniture:'家具',characters:'ネコ・キャラ',rooms:'部屋',outside:'外の素材',portal:'旅の扉'};
  const modal=document.querySelector('#material-dialog'),cache=new Map(),floors={};
  let sprites=null,portalMotion=null,portalTime=0,animationRequest=0,lastTick=null,lastPortalFrame=-1;
  let group='all',selected=null,ready=false,showCat=true,returnFocus=null;
  const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
  let motionPaused=motionPreference.matches;
  function create(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').imageSmoothingEnabled=false;return c;}
  function cat(c,x,y,direction=0,size=42){
    const f=sprites.frames[direction*4],scale=size/42,dw=(f.drawWidth||42)*scale,dh=(f.drawHeight||42)*scale;
    c.imageSmoothingEnabled=false;c.drawImage(direction===3?sprites.art.rear:sprites.art.walk,f.sx,f.sy,f.sw,f.sh,Math.round(x-dw/2+(f.offsetX||0)*scale),Math.round(y-f.foot/f.sh*dh),dw,dh);
  }
  function portalSprite(){
    return portalMotion.frame(portalTime);
  }
  function floorView(number,withCat=showCat){
    const source=floors[number],c=create(source.width,source.height),b=c.getContext('2d');b.drawImage(source,0,0);
    if(withCat){const p=window.MorjiaFloors.floors[number].spawn;b.fillStyle='#462b1e2e';b.fillRect(p[0]-11,p[1]-3,22,4);cat(b,p[0],p[1]);}return c;
  }
  function render(item){
    if(item.type==='portal')return portalSprite();
    if(cache.has(item.id))return cache.get(item.id);let c;
    if(item.type==='furniture')c=window.MorjiaFurniture.sprite(item.asset);
    if(item.type==='room')c=floorView(item.floor);
    if(item.type==='surface'){const info=window.MorjiaFloors.floors[item.floor];c=create(info.width,info.height);window.MorjiaFloors.drawSurface(c.getContext('2d'),item.floor);}
    if(item.type==='cat'){c=create(48,48);cat(c.getContext('2d'),24,43,item.facing);}
    if(item.type==='npc')c=window.MorjiaRoomNpcs.sprite(item.npc,0);
    if(item.type==='sleep'){
      c=create(64,48);const f=sprites.sleepFrame,w=48,h=Math.round(w*f.sh/f.sw);c.getContext('2d').drawImage(sprites.art.sleep,f.sx,f.sy,f.sw,f.sh,8,44-h,w,h);
    }
    if(item.type==='faces'){
      c=create(136,136);for(const direction of window.MorjiaPortrait.directions)window.MorjiaPortrait.draw(c.getContext('2d'),4+direction.col*44,4+direction.row*44,1,direction.id);
    }
    if(item.type==='buddy'){c=create(40,40);art.buddy(c.getContext('2d'),20,32,item.buddy,0);}
    if(item.type==='prop'){
      const sizes={tree:[48,48],chest:[32,28],'chest-open':[32,28],house:[88,80],cave:[64,48],sign:[32,32]};c=create(...sizes[item.prop]);const b=c.getContext('2d');
      if(item.prop==='tree')art.tree(b,24,44);
      if(item.prop==='chest'||item.prop==='chest-open')art.chest(b,16,23,item.prop==='chest-open');
      if(item.prop==='house'){b.save();b.translate(-20,-186);art.house(b);b.restore();}
      if(item.prop==='cave')art.caveMouth(b,32,42);
      if(item.prop==='sign')art.sign(b,16,25);
    }
    if(!c)throw Error('素材の種類を確認してください。');cache.set(item.id,c);return c;
  }
  function subtitle(item){
    if(item.type==='furniture')return '共通パーツ・'+window.MorjiaFurniture.placements().filter(place=>place.kind===item.asset).length+'か所に配置';
    if(item.type==='room')return item.floor+'階・部屋全体';
    if(item.type==='surface')return '床と壁だけ・家具なし';
    if(item.type==='portal')return '動く見本・透過素材';
    return item.group==='characters'?'現行のキャラクター':'外のマップの素材';
  }
  function drawPortalScene(target){
    const scene=create(96,64),b=scene.getContext('2d');b.drawImage(floors[2],100,38,96,64,0,0,96,64);b.drawImage(render(items.find(i=>i.id==='travel-portal')),28,0);
    b.fillStyle='#462b1e2e';b.fillRect(9,54,18,3);cat(b,18,57);const c=target.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,target.width,target.height);c.drawImage(scene,0,0,target.width,target.height);
  }
  function refreshPortalViews(){
    drawPortalScene(document.querySelector('#portal-hero'));
    const thumbnail=grid.querySelector('[data-material="travel-portal"] canvas');
    if(thumbnail){const c=thumbnail.getContext('2d');c.clearRect(0,0,thumbnail.width,thumbnail.height);c.drawImage(portalSprite(),0,0);}
    if(modal.open&&selected?.type==='portal'){enlarged();drawPortalScene(document.querySelector('#material-context-canvas'));}
  }
  function updateMotion(){
    cancelAnimationFrame(animationRequest);animationRequest=0;lastTick=null;
    document.querySelectorAll('[data-portal-motion]').forEach(button=>{button.disabled=!ready;button.textContent=motionPaused?'動かす':'動きを止める';button.setAttribute('aria-pressed',String(!motionPaused));});
    if(!ready||motionPaused||document.hidden)return;
    function tick(now){
      if(lastTick!==null)portalTime+=Math.min(now-lastTick,250);lastTick=now;
      const frame=portalMotion.index(portalTime);
      if(frame!==lastPortalFrame){lastPortalFrame=frame;refreshPortalViews();}
      animationRequest=requestAnimationFrame(tick);
    }
    animationRequest=requestAnimationFrame(tick);
  }
  function renderGrid(){
    grid.replaceChildren();const visible=group==='all'?items:items.filter(item=>item.group===group);
    for(const item of visible){
      const button=document.createElement('button');button.type='button';button.className='material-card'+(['room','surface'].includes(item.type)?' is-room':'');button.dataset.material=item.id;
      const preview=document.createElement('div');preview.className='material-preview';const source=render(item),canvas=create(source.width,source.height);canvas.getContext('2d').drawImage(source,0,0);
      const scale=['room','surface','faces'].includes(item.type)?1:2;canvas.style.width=source.width*scale+'px';canvas.style.height=['room','surface'].includes(item.type)?'auto':source.height*scale+'px';canvas.setAttribute('aria-hidden','true');preview.append(canvas);
      const title=document.createElement('h2');title.textContent=item.title;const info=document.createElement('p');info.textContent=subtitle(item)+(['room','surface'].includes(item.type)?'':' / '+scale+'倍');
      button.append(preview,title,info);button.setAttribute('aria-label',item.title+'を大きく見る');button.addEventListener('click',()=>open(item.id));grid.append(button);
    }
    status.textContent=labels[group]+'：'+visible.length+'点';
    document.querySelectorAll('[data-material-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.materialFilter===group)));
  }
  function download(canvas,name){canvas.toBlob(blob=>{if(!blob)return;const link=document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);},'image/png');}
  function enlarged(){
    if(!selected)return;const source=render(selected),scale=Number(document.querySelector('#material-scale').value),canvas=document.querySelector('#material-enlarged');
    canvas.width=source.width*scale;canvas.height=source.height*scale;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(source,0,0,canvas.width,canvas.height);
  }
  function open(id){
    if(!ready)return;selected=items.find(item=>item.id===id);if(!selected)return;returnFocus=document.activeElement;
    document.querySelector('#material-title').textContent=selected.title;document.querySelector('#material-kind').textContent=subtitle(selected);
    document.querySelector('#material-scale').value=['room','surface'].includes(selected.type)?'1':selected.type==='faces'?'2':'4';enlarged();
    const context=document.querySelector('#material-context'),canvas=document.querySelector('#material-context-canvas');context.hidden=!['furniture','portal'].includes(selected.type);
    if(selected.type==='furniture'){
      const placements=window.MorjiaFurniture.placements().filter(place=>place.kind===selected.asset),floor=placements[0].floor,source=floorView(floor);
      canvas.width=source.width;canvas.height=source.height;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(source,0,0);c.strokeStyle='#fff1a6';c.lineWidth=1;
      for(const place of placements.filter(place=>place.floor===floor))c.strokeRect(place.x+.5,place.y+.5,place.width-1,place.height-1);
      document.querySelector('#material-context-label').textContent=floor+'階の配置（すべて同じ共通パーツ）';
    }
    if(selected.type==='portal'){canvas.width=288;canvas.height=192;drawPortalScene(canvas);document.querySelector('#material-context-label').textContent='床に置いた大きさの見本';}
    let note=selected.note||'';
    if(selected.type==='furniture')note+=(note?' ':'')+'家具だけの透過PNGです。床や壁はこの素材に含みません。同じ種類は1つのPNGを繰り返し置いています。';
    else if(selected.type==='portal')note+=' ゆっくり渦巻く、ゲーム内サイズの64×64見本です。PNG保存は現在の1コマ、元の透過PNGは静止画です。部屋への配置・移動先の接続は、これから決められます。';
    else if(!note)note=selected.type==='room'?'現在の部屋全体です。上のチェックで猫の表示を切り替えられます。':'現在サイトで使用している絵です。';
    document.querySelector('#material-detail-note').textContent=note;document.querySelector('#portal-source').hidden=selected.type!=='portal';
    document.querySelector('#material-portal-motion').hidden=selected.type!=='portal';
    document.querySelector('#material-enlarged').parentElement.classList.toggle('is-room',['room','surface'].includes(selected.type));
    document.querySelector('#material-download').textContent=selected.type==='furniture'?'家具だけを 透過PNGで保存':'この見本を PNGで保存';
    if(!modal.open)modal.showModal();modal.scrollTop=0;
  }
  function overview(){
    const ids=['bookshelf','laptop','desk','chair','cat-front','stairs','travel-portal','room-1','room-2'];const result=create(1152,1044),c=result.getContext('2d');c.imageSmoothingEnabled=false;
    c.fillStyle='#0c1830';c.fillRect(0,0,result.width,result.height);art.text(c,'MORJIA / 素材の見本帳',28,37,'#f0e1ad',23);art.text(c,'家具・ネコ・旅の扉は同じ倍率 ／ 部屋は全体を表示',28,64,'#9bb9df',14);
    ids.forEach((id,index)=>{const item=items.find(i=>i.id===id),source=render(item),x=index%3*384,y=84+Math.floor(index/3)*320;c.fillStyle='#10243e';c.fillRect(x+12,y+10,360,298);c.strokeStyle='#436385';c.lineWidth=1;c.strokeRect(x+12.5,y+10.5,359,297);art.text(c,item.title,x+29,y+37,id==='travel-portal'?'#7ddcf8':'#f3de9e',18);const scale=item.type==='room'?1:3;const w=source.width*scale,h=source.height*scale;c.drawImage(source,x+Math.floor((384-w)/2),y+53+Math.floor((248-h)/2),w,h);});
    return result;
  }
  for(const [id,label]of Object.entries(labels)){
    const button=document.createElement('button');button.type='button';button.dataset.materialFilter=id;button.textContent=label;button.setAttribute('aria-pressed',String(id==='all'));button.addEventListener('click',()=>{if(ready){group=id;renderGrid();}});document.querySelector('#material-filters').append(button);
  }
  document.querySelector('#material-close').addEventListener('click',()=>modal.close());modal.addEventListener('close',()=>returnFocus?.focus({preventScroll:true}));
  document.querySelector('#material-background').addEventListener('change',event=>{document.documentElement.dataset.materialBackground=event.target.value;});
  document.querySelector('#material-scale').addEventListener('change',enlarged);document.querySelector('#material-download').addEventListener('click',()=>{if(selected)download(render(selected),'morjia-'+selected.id+'.png');});
  document.querySelector('#show-room-cat').addEventListener('change',event=>{showCat=event.target.checked;for(const item of items.filter(i=>i.type==='room'))cache.delete(item.id);if(ready)renderGrid();});
  document.querySelector('#open-portal').addEventListener('click',()=>open('travel-portal'));document.querySelector('#save-overview').addEventListener('click',()=>download(overview(),'morjia-material-overview.png'));
  document.querySelectorAll('[data-portal-motion]').forEach(button=>button.addEventListener('click',()=>{motionPaused=!motionPaused;updateMotion();}));
  document.addEventListener('visibilitychange',updateMotion);
  motionPreference.addEventListener('change',event=>{motionPaused=event.matches;updateMotion();});
  Promise.all([window.MorjiaFloors.loadArt(),window.MorjiaCatSprites.load(),new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('旅の扉の画像を読み込めませんでした。'));image.src='assets/travel-portal-v2.png';})]).then(([,prepared,image])=>{
    sprites=prepared;portalMotion=window.MorjiaTravelPortal.prepare(image);for(const number of [1,2]){const info=window.MorjiaFloors.floors[number],c=create(info.width,info.height);window.MorjiaFloors.draw(c.getContext('2d'),number,0);floors[number]=c;}
    ready=true;renderGrid();drawPortalScene(document.querySelector('#portal-hero'));document.querySelector('#open-portal').disabled=false;document.querySelector('#save-overview').disabled=false;
    updateMotion();
  }).catch(error=>{status.textContent=error.message||'素材を読み込めませんでした。ページを開き直してください。';});
  window.MorjiaMaterials={get ready(){return ready;},items,open,overview,canvas(id){const item=items.find(i=>i.id===id);return item?render(item):null;}};
})();
