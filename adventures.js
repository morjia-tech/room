'use strict';
(() => {
  const config=window.MORJIA_ADVENTURES,art=window.MorjiaAdventureArt;if(!config?.enabled||!art)return;
  const panel=document.createElement('dialog');panel.id='adventure-panel';panel.setAttribute('aria-labelledby','adventure-title');
  panel.innerHTML=`<header class="adventure-top"><div><small id="adventure-kicker">MORJIA COMPUTER</small><h2 id="adventure-title">ステージを えらぼう</h2></div><button id="adventure-return" type="button">へやにもどる</button></header><div class="adventure-body"><div class="adventure-viewport"><canvas id="adventure-canvas" width="384" height="288" tabindex="0" aria-label="ステージ選択"></canvas><div class="stage-hotspots" aria-label="ステージ一覧"></div><div class="adventure-fade"></div></div><div class="world-party" hidden><div><strong>モルジア</strong><p>HP 61 <small>MP 11</small></p></div><div><strong>マメ</strong><p>HP 31 <small>MP 7</small></p></div><div><strong>ピコ</strong><p>HP 35 <small>MP 11</small></p></div></div><div class="adventure-caption"><h3 id="adventure-selection"></h3><p id="adventure-description" aria-live="polite"></p></div><div class="adventure-actions"><button id="stage-back" hidden>ステージせんたく</button><div class="world-controls" hidden><div class="world-dpad" aria-label="移動"><button data-dir="up" aria-label="上へ移動">↑</button><button data-dir="left" aria-label="左へ移動">←</button><button data-dir="down" aria-label="下へ移動">↓</button><button data-dir="right" aria-label="右へ移動">→</button></div><button id="world-inspect">しらべる</button></div></div></div>`;
  document.body.append(panel);
  const $=s=>panel.querySelector(s),canvas=$('#adventure-canvas'),ctx=canvas.getContext('2d'),hotspots=$('.stage-hotspots'),veil=$('.adventure-fade');
  const showText=config.showText!==false;
  if(!showText){
    panel.classList.add('text-free');panel.removeAttribute('aria-labelledby');panel.setAttribute('aria-label','パソコンの選択画面');
    $('.adventure-top > div').hidden=true;$('.adventure-caption').hidden=true;
    $('#adventure-kicker').textContent='';$('#adventure-title').textContent='';
    $('#adventure-return').textContent='×';$('#adventure-return').setAttribute('aria-label','部屋にもどる');
    $('#stage-back').textContent='▦';$('#stage-back').setAttribute('aria-label','選択画面へもどる');
  }
  let bridge=null,mode='stages',selected=4,busy=false,epoch=0,last=0,previousOverflow='',journey=null;
  const held=new Set(),directions={up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]},keyDirection={ArrowUp:'up',ArrowLeft:'left',ArrowDown:'down',ArrowRight:'right',w:'up',a:'left',s:'down',d:'right'};
  function renderStageButtons(){hotspots.replaceChildren();config.stages.forEach((stage,i)=>{
    const button=document.createElement('button');button.className='stage-hotspot';button.type='button';button.dataset.stage=i;button.style.setProperty('--col',i%3);button.style.setProperty('--row',Math.floor(i/3));
    const position=['左上','上中央','右上','左中央','中央','右中央','左下','下中央','右下'][i];
    const label=stage.home?'部屋にもどる':stage.page==='console'?'ゲーム紹介を開く':stage.page==='notes'?'制作ノートを開く':stage.page==='bookshelf'?'本棚を開く':position+'の枠（準備中）';
    button.setAttribute('aria-label',showText?stage.name+' / '+stage.title:label);
    const span=document.createElement('span');span.textContent=showText?stage.title:'';button.append(span);hotspots.append(button);
    button.addEventListener('pointerenter',()=>{if(mode==='stages'&&!busy){select(i);button.focus({preventScroll:true});}});button.addEventListener('focus',()=>{if(mode==='stages')select(i);});
    button.addEventListener('click',()=>{if(!busy){select(i);activate();}});
  });}
  renderStageButtons();
  function caption(title,text){$('#adventure-selection').textContent=showText?title:'';$('#adventure-description').textContent=showText?text:'';}
  function select(i){selected=i;const stage=config.stages[i];caption(stage?.title||'',stage?.description||'');hotspots.querySelectorAll('button').forEach((b,n)=>{b.tabIndex=n===i?0:-1;b.setAttribute('aria-pressed',String(n===i));});}
  function focusSelection(){(hotspots.querySelector(`[data-stage="${selected}"]`)||canvas).focus({preventScroll:true});}
  function layout(next){
    mode=next;panel.dataset.mode=next==='world'?'world':'stages';canvas.width=384;canvas.height=next==='world'?304:288;ctx.imageSmoothingEnabled=false;
    hotspots.hidden=next!=='stages';$('.world-party').hidden=next!=='world';$('.world-controls').hidden=next!=='world';$('#stage-back').hidden=next!=='detail';
    if(showText){$('#adventure-kicker').textContent=next==='world'?'MORJIA LITTLE WORLD':'MORJIA COMPUTER';$('#adventure-title').textContent=next==='world'?(journey?.zone==='cave'?'こもれびの どうくつ':'こもれびの みずべ'):next==='detail'?config.stages[selected].title:'ステージを えらぼう';}
    $('.adventure-actions').hidden=next==='stages';
    canvas.setAttribute('aria-label',next==='world'?'猫となかまたちが歩く探索マップ。クリックか矢印キーで移動、Enterで調べます。':next==='detail'?config.stages[selected].title:config.stages.length?'9つの入口から選ぶステージ選択画面':'パソコンの選択画面。登録項目はありません。');
  }
  function fade(action){
    if(busy)return;busy=true;held.clear();veil.classList.add('on');const current=epoch;
    setTimeout(()=>{if(current!==epoch||!panel.open)return;action();veil.classList.remove('on');setTimeout(()=>{if(current===epoch)busy=false;},150);},150);
  }
  function close(){if(panel.open)panel.close();}
  panel.addEventListener('close',()=>{epoch++;busy=false;held.clear();veil.classList.remove('on');document.body.style.overflow=previousOverflow;bridge?.resume();});
  panel.addEventListener('cancel',event=>{event.preventDefault();if(mode==='detail')showStages();else close();});
  $('#adventure-return').addEventListener('click',close);$('#stage-back').addEventListener('click',showStages);
  function showStages(){fade(()=>{layout('stages');select(selected);focusSelection();});}
  function activate(){
    const stage=config.stages[selected];
    if(!stage)return;
    if(stage.home){fade(close);return;}
    if(stage.page){fade(()=>{close();bridge.openPage(stage.page);});return;}
    if(stage.world){if(config.worldEnabled!==false)fade(()=>startWorld());return;}
    fade(()=>{layout('detail');caption(stage.title,stage.description);canvas.focus({preventScroll:true});});
  }
  function open(which='stages'){
    if(which==='stages'&&window.MORJIA_RUNTIME?.features?.computerMenu===false)return false;
    if(!bridge||(which==='world'&&config.worldEnabled===false))return false;
    const opening=!panel.open;
    if(opening){previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';panel.showModal();epoch++;}
    held.clear();busy=false;veil.classList.remove('on');bridge.pause();
    if(which==='world')startWorld();else{layout('stages');select(selected);focusSelection();}
    if(opening)window.MorjiaScreenTransition?.reveal(panel,which==='stages'?'computer':null);
  }
  const COLS=24,ROWS=19,TILE=16;
  const point=(x,y)=>({x:x*TILE+8,y:y*TILE+13});
  const tileOf=p=>({x:Math.round((p.x-8)/TILE),y:Math.round((p.y-13)/TILE)});
  function makeZone(zone){
    const cave=zone==='cave',grid=Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>cave||x===0||y===0||x===23||y===18?'#':'g'));
    const fill=(x,y,w,h,value)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)grid[j][i]=value;};
    const objects=[],trees=[];
    if(cave){
      fill(4,3,16,13,'p');fill(6,8,3,5,'w');fill(16,6,3,4,'w');fill(10,4,1,2,'#');fill(18,12,1,3,'#');fill(11,15,3,2,'p');
      objects.push({id:'cave-exit',x:12,y:16,type:'exit',name:'そとへの でぐち',approach:[12,15],passable:true},{id:'cave-chest',x:12,y:5,type:'chest',name:'ほしの たからばこ',approach:[12,6]},{id:'crystal',x:17,y:12,type:'crystal',name:'ひかる いし',approach:[16,12]});
    }else{
      fill(7,3,14,1,'p');fill(7,3,1,14,'p');fill(20,3,1,14,'p');fill(7,16,14,1,'p');fill(3,17,5,1,'p');fill(7,16,1,2,'p');fill(3,16,1,2,'p');
      fill(9,6,10,8,'w');fill(11,8,4,3,'p');fill(12,3,1,6,'p');fill(12,6,1,2,'b');fill(12,11,1,3,'b');fill(12,14,1,3,'p');fill(12,2,1,1,'p');
      trees.push([2,4],[4,5],[2,8],[5,10],[3,12],[21,7],[21,10],[21,13],[17,4],[9,4],[16,16],[10,16],[22,16]);
      objects.push({id:'home',x:3,y:16,type:'home',name:'モルジアのへや',approach:[3,17],passable:true,rect:[30,194,68,64]},
        {id:'water-chest',x:12,y:9,type:'chest',name:'みずべの たからばこ',approach:[12,10]},
        {id:'cave',x:12,y:2,type:'cave',name:'こもれびの どうくつ',approach:[12,3],passable:true},
        {id:'sign',x:7,y:15,type:'sign',name:'みちしるべ',approach:[7,16]},
        {id:'keeper',x:20,y:4,type:'keeper',name:'もりの ばんにん',approach:[20,5]});
    }
    const blocked=new Set(objects.filter(o=>!o.passable).map(o=>o.y*COLS+o.x));
    if(!cave){for(let y=13;y<=15;y++)for(let x=2;x<=5;x++)blocked.add(y*COLS+x);for(const [x,y]of trees)blocked.add(y*COLS+x);}
    return {zone,cave,grid,objects,trees,blocked};
  }
  function walkable(x,y){return x>=0&&y>=0&&x<COLS&&y<ROWS&&!['#','w'].includes(journey.map.grid[y][x])&&!journey.map.blocked.has(y*COLS+x);}
  function routeTo(x,y){
    if(!walkable(x,y))return null;
    const start=tileOf(journey.route[0]||journey.player),source=start.y*COLS+start.x,end=y*COLS+x,queue=[source],previous=new Map([[source,null]]);
    for(let at=0;at<queue.length;at++){
      const current=queue[at];if(current===end){const route=[];for(let node=end;previous.get(node)!==null;node=previous.get(node))route.unshift(point(node%COLS,Math.floor(node/COLS)));return route;}
      const px=current%COLS,py=Math.floor(current/COLS);
      for(const [dx,dy]of Object.values(directions)){const nx=px+dx,ny=py+dy,next=ny*COLS+nx;if(walkable(nx,ny)&&!previous.has(next)){previous.set(next,current);queue.push(next);}}
    }return null;
  }
  function worldSay(value){caption(journey.zone==='cave'?'こもれびの どうくつ':'こもれびの みずべ',value);}
  function changeZone(zone,spawn){
    journey.zone=zone;journey.map=makeZone(zone);journey.player={...point(...spawn),direction:0,moving:false};journey.route=[];journey.pending=null;
    journey.trail=[point(...spawn),point(spawn[0]+1,spawn[1]),point(spawn[0]+2,spawn[1])];
    if(zone==='field'&&spawn[1]===3)journey.trail=[point(...spawn),point(12,4),point(12,5)];
    journey.friends=journey.trail.slice(1).map(p=>({...p}));layout('world');
  }
  function startWorld(){
    if(!journey){journey={opened:new Set(),route:[],pending:null,steps:0};changeZone('field',[4,17]);worldSay('そとの くうきは きもちいい。\nみずべの むこうに たからばこが みえる。');}
    else{layout('world');worldSay('たびの つづきを はじめよう。');}
    canvas.focus({preventScroll:true});
  }
  function investigate(object){
    held.clear();journey.pending=null;
    if(!object){worldSay('くさの かおりと、みずの おと。\nきになる ものを えらんでみよう。');return;}
    if(object.type==='home'){fade(close);return;}
    if(object.type==='cave'){fade(()=>{changeZone('cave',[12,15]);worldSay('すこし ひんやりした かぜ。\nおくのほうで なにかが ひかっている。');});return;}
    if(object.type==='exit'){fade(()=>{changeZone('field',[12,3]);worldSay('まぶしい ひかりの なかへ もどってきた。');});return;}
    if(object.type==='chest'){
      if(journey.opened.has(object.id)){worldSay('たからばこは からっぽだ。\nさっきの たからものは だいじに しまってある。');return;}
      journey.opened.add(object.id);worldSay(object.id==='water-chest'?'たからばこを あけた！\n「ひだまりの タネ」を みつけた。':'たからばこを あけた！\n「ほしの かけら」を みつけた。');return;
    }
    if(object.type==='sign')worldSay('きた：こもれびの どうくつ\nみずべの はしを わたると、ちいさな しま。');
    if(object.type==='keeper')worldSay('もりの ばんにん「いそがなくて いいよ。\nたからものは、のんびり さがすのが いちばん。」');
    if(object.type==='crystal')worldSay('いしの なかで、ちいさな ひかりが またたいた。\nマメと ピコも うれしそう。');
  }
  function nearby(){
    let nearest=null,best=27;
    for(const object of journey.map.objects){const p=point(...object.approach),d=Math.hypot(journey.player.x-p.x,journey.player.y-p.y);if(d<best){nearest=object;best=d;}}
    return nearest;
  }
  function go(x,y,object=null){
    if(busy)return;const anchor=journey.route[0],route=routeTo(x,y);
    if(!route){worldSay('そこへは いけないみたいだ。\nみちや はしを あるいてみよう。');return;}
    journey.route=anchor&&Math.hypot(anchor.x-journey.player.x,anchor.y-journey.player.y)>.1?[anchor,...route]:route;journey.pending=object;
    if(!journey.route.length&&object)investigate(object);
  }
  function manualStep(direction){
    journey.pending=null;journey.route=journey.route.slice(0,1);
    if(journey.route.length)return;
    const [dx,dy]=directions[direction],t=tileOf(journey.player);journey.player.direction=dx<0?1:dx>0?2:dy<0?3:0;
    if(walkable(t.x+dx,t.y+dy))journey.route=[point(t.x+dx,t.y+dy)];
  }
  canvas.addEventListener('pointerdown',event=>{
    if(mode!=='world'||busy||event.button>0)return;event.preventDefault();held.clear();canvas.focus({preventScroll:true});
    const b=canvas.getBoundingClientRect(),p={x:(event.clientX-b.left)/b.width*384,y:(event.clientY-b.top)/b.height*304};
    const object=journey.map.objects.find(o=>{const r=o.rect||[o.x*16,o.y*16-5,16,22];return p.x>=r[0]&&p.y>=r[1]&&p.x<=r[0]+r[2]&&p.y<=r[1]+r[3];});
    if(object)go(...object.approach,object);else go(Math.floor(p.x/16),Math.floor(p.y/16));
  });
  $('#world-inspect').addEventListener('click',()=>{if(mode==='world'&&!busy){journey.route=[];investigate(nearby());}});
  panel.querySelectorAll('[data-dir]').forEach(button=>{
    button.addEventListener('pointerdown',event=>{event.preventDefault();if(mode!=='world'||busy)return;button.setPointerCapture(event.pointerId);manualStep(button.dataset.dir);held.add(button.dataset.dir);});
    for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,()=>held.delete(button.dataset.dir));
  });
  window.addEventListener('blur',()=>held.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden)held.clear();});
  panel.addEventListener('keydown',event=>{
    if(busy){if(['Enter',' ','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(event.key))event.preventDefault();return;}
    const direction=keyDirection[event.key]||keyDirection[event.key.toLowerCase()];
    if(direction){event.preventDefault();event.stopPropagation();
      if(mode==='stages'){
        if(!config.stages.length)return;
        const [dx,dy]=directions[direction],x=(selected%3+dx+3)%3,y=(Math.floor(selected/3)+dy+3)%3;select(y*3+x);focusSelection();
      }else if(mode==='world'){if(!held.has(direction))manualStep(direction);held.add(direction);}return;
    }
    if((event.key==='Enter'||event.key===' ')&&!event.target.closest('#adventure-return,#stage-back')){
      event.preventDefault();event.stopPropagation();if(mode==='stages')activate();else if(mode==='world'){journey.route=[];investigate(nearby());}
    }
  });
  window.addEventListener('keyup',event=>{const direction=keyDirection[event.key]||keyDirection[event.key.toLowerCase()];if(direction)held.delete(direction);});
  function updateWorld(dt,time){
    const p=journey.player;
    if(held.size&&!journey.route.length){const [dx,dy]=directions[Array.from(held).at(-1)],t=tileOf(p);p.direction=dx<0?1:dx>0?2:dy<0?3:0;if(walkable(t.x+dx,t.y+dy))journey.route=[point(t.x+dx,t.y+dy)];}
    p.moving=journey.route.length>0;
    if(journey.route.length){
      const next=journey.route[0],dx=next.x-p.x,dy=next.y-p.y,d=Math.hypot(dx,dy),distance=dt*76;p.direction=Math.abs(dx)>Math.abs(dy)?dx<0?1:2:dy<0?3:0;
      if(d<=distance){Object.assign(p,next);journey.route.shift();journey.trail.unshift({...next});journey.trail.length=Math.min(journey.trail.length,8);journey.steps++;
        const t=tileOf(p),portal=journey.map.objects.find(o=>['cave','exit'].includes(o.type)&&o.x===t.x&&o.y===t.y);
        if(portal){journey.route=[];investigate(portal);return;}
        if(!journey.route.length&&journey.pending){const target=journey.pending;journey.pending=null;investigate(target);}
      }else{p.x+=dx/d*distance;p.y+=dy/d*distance;}
    }
    journey.friends.forEach((friend,i)=>{const target=journey.trail[i+1]||p,d=Math.hypot(target.x-friend.x,target.y-friend.y),speed=dt*80;if(d>0){friend.x+=(target.x-friend.x)*Math.min(1,speed/d);friend.y+=(target.y-friend.y)*Math.min(1,speed/d);}});
  }
  function renderWorld(time){
    const map=journey.map;
    for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
      const kind=map.grid[y][x];art.tile(ctx,kind,x,y,time,map.cave);
      if(kind==='w'){
        if(y>0&&!['w','#'].includes(map.grid[y-1][x])){art.rect(ctx,'#9bbd9a',x*16,y*16,16,2);art.rect(ctx,'#c6d6a3',x*16,y*16,16,1);}
        if(x>0&&!['w','#'].includes(map.grid[y][x-1]))art.rect(ctx,'#93b99a',x*16,y*16,2,16);
      }
    }
    const entities=[];
    if(!map.cave)entities.push({y:258,draw:()=>art.house(ctx)});
    for(const [x,y]of map.trees)entities.push({y:y*16+13,draw:()=>art.tree(ctx,x*16+8,y*16+13)});
    for(const object of map.objects){
      const p=point(object.x,object.y);
      entities.push({y:p.y,draw:()=>{
        if(object.type==='chest')art.chest(ctx,p.x,p.y,journey.opened.has(object.id));
        if(object.type==='sign')art.sign(ctx,p.x,p.y);
        if(object.type==='keeper')art.buddy(ctx,p.x,p.y,'leaf',time);
        if(object.type==='cave')art.caveMouth(ctx,p.x,p.y);
        if(object.type==='crystal'){art.rect(ctx,'#3a625a',p.x-7,p.y-1,15,3);art.rect(ctx,'#567e88',p.x-5,p.y-19,11,19);art.rect(ctx,'#b5d8ca',p.x-3,p.y-22,7,18);art.rect(ctx,'#edebc3',p.x-2,p.y-18,2,11);art.rect(ctx,'#72a5a5',p.x+3,p.y-16,2,15);}
        if(object.type==='exit')for(let i=0;i<3;i++)art.rect(ctx,'#e1d1a0',p.x-10+i*2,p.y-9+i*4,20-i*4,3);
      }});
    }
    journey.friends.forEach((friend,i)=>entities.push({y:friend.y,draw:()=>art.buddy(ctx,Math.round(friend.x),Math.round(friend.y),i?'wing':'leaf',journey.player.moving?time:0)}));
    const player=journey.player;entities.push({y:player.y,draw:()=>{art.rect(ctx,'#49634070',Math.round(player.x)-8,Math.round(player.y)-2,16,3);bridge.drawCat(ctx,Math.round(player.x),Math.round(player.y),player.direction,player.moving?Math.floor(time/135)%4:0,30);}});
    entities.sort((a,b)=>a.y-b.y).forEach(entity=>entity.draw());
    const target=journey.route.at(-1);if(target){ctx.strokeStyle='#f7e8a0';ctx.lineWidth=1;ctx.strokeRect(target.x-4,target.y-6,8,7);}
    art.rect(ctx,'#233c32d9',7,7,103,17);art.text(ctx,map.cave?'KOMOREBI CAVE':'KOMOREBI LAKE',13,19,'#eee6bf',8);art.rect(ctx,'#233c32d9',308,7,69,17);art.text(ctx,'たから '+journey.opened.size+'/2',315,19,'#eee6bf',8);
  }
  function tick(now){
    const dt=Math.min((now-last)/1000||0,.05);last=now;
    if(panel.open&&bridge){
      if(mode==='stages')art.stageSelect(ctx,config.stages,selected,now,bridge.drawCat,showText);
      else if(mode==='detail')art.stageDetail(ctx,config.stages[selected],now,bridge.drawCat,showText);
      else{if(!busy)updateWorld(dt,now);renderWorld(now);}
    }requestAnimationFrame(tick);
  }
  window.MorjiaAdventures={
    connect(value){bridge=value;renderStageButtons();const demo=new URLSearchParams(location.search).get('test');if(['stages','world'].includes(demo))setTimeout(()=>open(demo),60);},
    open,close,get active(){return panel.open;},
    get journey(){return journey?{zone:journey.zone,position:tileOf(journey.player),treasures:journey.opened.size,moving:journey.route.length>0}:null;},
    openFor(object){if(object.id==='computer'){return open('stages')!==false;}if(object.id==='door'&&config.worldEnabled!==false){open('world');return true;}return false;}
  };
  requestAnimationFrame(tick);
})();
