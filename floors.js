/* 承認済みGBA風カラー見本と、操作・当たり判定を分離したフロア定義。 */
(() => {
  const ROOM_HEIGHT=256;
  const item=(id,name,rect,approach,face=3,extra={})=>({id,key:id,name,rect,approach,face,...extra});
  const floors={
    1:{name:'リビング',width:320,height:ROOM_HEIGHT,spawn:[142,130],arrival:[266,98],stairTrigger:[286,62,314,82],objects:[
      item('bookshelf','ほんだな',[5,18,45,82],[22,92],3),
      item('bookshelf2','ほんだな',[45,18,85,82],[62,92],3),
      item('window','まど',[120,0,160,28],[174,34],3,{nonSolid:true}),
      item('window2','まど',[200,0,240,28],[218,34],3,{nonSolid:true}),
      item('window3','まど',[280,0,320,28],[266,34],3,{nonSolid:true}),
      item('tv1','テレビ',[112,47,164,84],[142,94]),
      item('stairsUp','2かいへの かいだん',[280,42,320,82],[298,84],3,{nonSolid:true,stairs:2}),
      item('trinket','テーブルの こもの',[153,188,171,202],[158,150],0,{nonSolid:true}),
      item('table','テーブル',[122,166,198,238],[214,250],0,{perch:{position:[186,214]}}),
      item('chair1','いす',[90,171,118,198],[74,202],2,{perch:{position:[102,184]}}),
      item('chair2','いす',[204,171,232,198],[250,202],1,{perch:{position:[220,184]}}),
      item('chair3','いす',[90,210,118,237],[74,242],2,{perch:{position:[102,223]}}),
      item('chair4','いす',[204,210,232,237],[250,242],1,{perch:{position:[220,223]}}),
      item('mat','いりぐちマット',[120,260,200,280],[158,254],0,{nonSolid:true}),
      item('door','でぐち',[146,276,186,280],[158,270],0,{nonSolid:true})
    ]},
    2:{name:'モルジアのへや',width:320,height:ROOM_HEIGHT,spawn:[86,166],arrival:[266,98],stairTrigger:[282,58,310,78],objects:[
      item('computer','パソコン',[18,27,49,62],[26,90],3,{action:'notes'}),
      item('desk','つくえ',[8,40,94,78],[74,90],3,{perch:{position:[74,55]}}),
      item('windowUp1','まど',[196,0,232,28],[214,34],3,{nonSolid:true}),
      item('windowUp2','まど',[272,0,308,28],[258,34],3,{nonSolid:true}),
      item('stairsDown','1かいへの かいだん',[272,40,312,80],[294,82],3,{nonSolid:true,stairs:1}),
      item('bed','ベッド',[0,212,40,284],[54,246],1),
      item('tv2','テレビ',[105,154,157,188],[130,140],0),
      item('controller','コントローラー',[139,201,150,217],[166,222],3,{nonSolid:true}),
      item('console','ゲームき',[114,192,150,217],[130,226],3,{action:'console'}),
      item('plant','かんようしょくぶつ',[232,216,274,280],[218,254],2)
    ]}
  };
  // 旧家具のY座標だけを換算し、部屋自体は全フロア同じ高さにする。
  const compactY=y=>y<=96?y:Math.max(96,y-32);
  for(const info of Object.values(floors)){
    for(const point of [info.spawn,info.arrival])point[1]=compactY(point[1]);
    for(const rect of [info.stairTrigger,...info.objects.map(object=>object.rect)]){rect[1]=compactY(rect[1]);rect[3]=compactY(rect[3]);}
    for(const object of info.objects){object.approach[1]=compactY(object.approach[1]);if(object.perch)object.perch.position[1]=compactY(object.perch.position[1]);}
  }
  // 出入口は、統一した部屋の下端に追従させる。
  const mat=floors[1].objects.find(object=>object.id==='mat'),door=floors[1].objects.find(object=>object.id==='door');
  mat.rect=[120,ROOM_HEIGHT-20,200,ROOM_HEIGHT];mat.approach=[158,ROOM_HEIGHT-26];
  door.rect=[146,ROOM_HEIGHT-4,186,ROOM_HEIGHT];door.approach=[158,ROOM_HEIGHT-10];
  floors[1].spawn=[178,110];
  // 家具の表示位置と、調べる・乗る位置を同じ移動量で揃える（現行の描画座標）。
  for(const floor of [1,2]){
    for(const object of floors[floor].objects){
      const [dx,dy]=window.MorjiaFurniture.interactionOffset(floor,object.id);if(!dx&&!dy)continue;
      object.rect=[object.rect[0]+dx,object.rect[1]+dy,object.rect[2]+dx,object.rect[3]+dy];
      object.approach=[object.approach[0]+dx,object.approach[1]+dy];
      if(object.perch)object.perch.position=[object.perch.position[0]+dx,object.perch.position[1]+dy];
    }
  }
  // 新しい家具は現在の素材座標から登録し、旧座標の高さ換算を通さない。
  const newFurnitureNames={ps5:'PS5',ps5Controller:'PS5の コントローラー',mouse:'マウス'};
  for(const p of window.MorjiaFurniture.placements(2).filter(p=>Object.hasOwn(newFurnitureNames,p.object))){
    const object=item(p.object,newFurnitureNames[p.object],[p.x,p.y,p.x+p.width-1,p.y+p.height-1],[p.x+p.width/2,p.y+p.height+12],3);
    // 机の上のマウスは、下にある机より先にクリックを受け取る。
    if(p.object==='mouse')floors[2].objects.splice(floors[2].objects.findIndex(o=>o.id==='desk'),0,object);
    else floors[2].objects.push(object);
  }
  // A案の四角い上り・下りを壁際へ揃える。移動位置も表示から求める。
  for(const floor of [1,2]){
    const info=floors[floor],object=info.objects.find(object=>object.stairs),place=window.MorjiaFurniture.placements(floor).find(place=>place.object===object.id),cx=place.x+place.width/2;
    object.rect=[place.x,place.y,place.x+place.width-1,place.y+place.height-1];
    object.approach=[cx,place.y+place.height+8];object.face=3;
    info.stairTrigger=[cx-10,place.y+place.height-12,cx+10,place.y+place.height-2];
    info.arrival=[cx,place.y+place.height+31];
  }
  for(const p of window.MorjiaRoomNpcs.placements()){
    floors[p.floor].objects.push(item(p.object,'モルジア母猫',[p.x,p.y,p.x+p.width-1,p.y+p.height-1],[p.footX,p.footY+28],3,{npc:true,seat:p.seat}));
    if(p.seat)floors[p.floor].objects.find(o=>o.id===p.seat).occupiedBy=p.object;
  }
  const art={};let artReady=false,surface=null,loading=null;
  function drawSurface(ctx,floor){
    if(!surface)return;ctx.imageSmoothingEnabled=false;ctx.drawImage(surface,0,0);
    ctx.fillStyle='#3b251a';ctx.fillRect(0,floors[floor].height-2,320,2);
  }
  function loadArt(){
    if(loading)return loading;
    loading=Promise.all([window.MorjiaFurniture.load(),window.MorjiaRoomNpcs.load(),new Promise((resolve,reject)=>{
      const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('床と壁の背景を読み込めませんでした。'));image.src='assets/room-base-v2.png';
    })]).then(([, ,image])=>{
      if(image.naturalWidth!==320||image.naturalHeight!==ROOM_HEIGHT)throw Error('部屋の背景のピクセルサイズを確認してください。');
      surface=image;
      for(const floor of [1,2]){
        const canvas=document.createElement('canvas');canvas.width=320;canvas.height=floors[floor].height;
        const ctx=canvas.getContext('2d');drawSurface(ctx,floor);window.MorjiaFurniture.draw(ctx,floor);art[floor]=canvas;
      }
      artReady=true;
    });return loading;
  }
  function draw(ctx,floor,now=performance.now()){if(!artReady)return;ctx.imageSmoothingEnabled=false;ctx.drawImage(art[floor],0,0);window.MorjiaRoomAmbience?.draw(ctx,floor,now);window.MorjiaRoomNpcs.draw(ctx,floor,now);}
  window.MorjiaFloors={floors,draw,drawSurface,loadArt,get artReady(){return artReady;}};
})();
