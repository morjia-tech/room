/* 家具は独立した透過PNGだけを読み込む。背景画像からの切り出しは行わない。 */
(() => {
  const definitions=[
    {id:'bookshelf',name:'本棚',size:[40,63],places:[[1,'bookshelf',2,12],[1,'bookshelf2',42,12]]},
    {id:'laptop',name:'パソコン',size:[36,39],places:[[2,'computer',4,21]]},
    {id:'mouse',name:'マウス',size:[10,14],asset:'assets/mouse-v1/mouse.png',places:[[2,'mouse',44,46]]},
    {id:'desk',name:'机',size:[88,55],places:[[2,'desk',2,21]],surface:{rect:[4,20,84,40]},note:'空の机です。ノートパソコンは別の透過素材を重ねます。'},
    {id:'chair',name:'いす',size:[34,34],places:[[1,'chair1',88,137],[1,'chair2',202,137],[1,'chair3',88,176],[1,'chair4',202,176]],surface:{rect:[5,5,28,21]}},
    {id:'stairs',name:'上り階段',size:[42,38],sourceSize:[42,44],places:[[1,'stairsUp',280,36]]},
    {id:'stairs-down',name:'下り階段',size:[42,38],sourceSize:[42,44],places:[[2,'stairsDown',280,36]]},
    {id:'tv',name:'テレビ',size:[56,40],places:[[1,'tv1',133,64],[2,'tv2',103,121]]},
    {id:'ps5',name:'PS5',size:[22,36],asset:'assets/ps5-v2/console.png',places:[[2,'ps5',165,125]]},
    {id:'ps5-controller',name:'PS5のコントローラー',size:[28,18],asset:'assets/ps5-v1/controller.png',places:[[2,'ps5Controller',117,166]]},
    {id:'table',name:'テーブル',size:[79,75],places:[[1,'table',121,133]],surface:{rect:[4,4,74,60]},note:'何も載せていないテーブルです。カップは別の透過素材を重ねます。'},
    {id:'cup',name:'カップ',size:[23,21],places:[[1,'trinket',174,138]]},
    {id:'bed',name:'ベッド',size:[44,76],places:[[2,'bed',0,180]],surface:{rect:[4,18,35,65],pillow:[7,18,32,33]}},
    {id:'plant',name:'観葉植物',size:[48,72],places:[[2,'plant',230,182]]},
    {id:'game-console',name:'ゲーム機',size:[42,32],places:[[2,'console',65,164]]},
    {id:'window',name:'窓',size:[42,36],places:[[1,'window',119,0],[1,'window2',199,0],[1,'window3',277,0],[2,'windowUp1',193,0],[2,'windowUp2',269,0]]},
    {id:'entrance',name:'出入口・マット',size:[83,21],places:[[1,'mat',119,235]]}
  ];
  for(const definition of definitions)definition.asset||='assets/furniture-v2/'+definition.id+'.png';
  const sprites=new Map(),shadows=new Map(),tvDisplays=new Map();let laptopDisplay=null,prepared=false,loading=null;
  function load(){
    if(loading)return loading;
    loading=Promise.all(definitions.map(definition=>new Promise((resolve,reject)=>{
      const image=new Image();image.onload=()=>{
        const [w,h]=definition.size;
        const [sourceWidth,sourceHeight]=definition.sourceSize||definition.size;
        if(image.naturalWidth!==sourceWidth||image.naturalHeight!==sourceHeight){reject(Error('家具のピクセルサイズを確認してください：'+definition.name));return;}
        const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
        const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
        if(definition.sourceSize){
          // 採用済みの絵は保管したまま、縦の寸法だけを正方形へ収める。
          // 上下2ドットの透明余白を保ち、見える34×40を34×34へ等倍ドットで準備。
          c.drawImage(image,0,0,sourceWidth,2,0,0,w,2);
          c.drawImage(image,0,2,sourceWidth,sourceHeight-4,0,2,w,h-4);
          c.drawImage(image,0,sourceHeight-2,sourceWidth,2,0,h-2,w,2);
        }else c.drawImage(image,0,0);
        sprites.set(definition.id,canvas);shadows.set(definition.id,window.MorjiaFurnitureShadows.create(canvas,definition.id,definition.surface));resolve();
      };image.onerror=()=>reject(Error('家具を読み込めませんでした：'+definition.name));image.src=definition.asset;
    }))).then(()=>{for(const floor of [1,2])tvDisplays.set(floor,window.MorjiaTvScreens.compose(sprites.get('tv'),floor));laptopDisplay=window.MorjiaTvScreens.composeLaptop(sprites.get('laptop'));window.MorjiaRoomAmbience?.prepare({tv:sprites.get('tv'),window:sprites.get('window')});prepared=true;});return loading;
  }
  function placements(floor){return definitions.flatMap(definition=>definition.places.filter(place=>floor===undefined||place[0]===floor).map(([level,object,x,y])=>({kind:definition.id,floor:level,object,x,y,width:definition.size[0],height:definition.size[1]})));}
  function draw(context,floor,showShadows=true){
    if(!prepared)return;context.imageSmoothingEnabled=false;
    const layers={desk:-2,table:-2,laptop:2,cup:3,mouse:3};
    for(const place of placements(floor).sort((a,b)=>(layers[a.kind]||0)-(layers[b.kind]||0))){const shadow=showShadows&&shadows.get(place.kind);if(shadow)context.drawImage(shadow.canvas,place.x+shadow.x,place.y+shadow.y);context.drawImage(displaySprite(place.kind,floor),place.x,place.y);}
  }
  function displaySprite(id,floor){return id==='tv'?tvDisplays.get(floor):id==='laptop'?laptopDisplay:sprites.get(id);}
  const interactionOrigins={bookshelf:[1,5,19],bookshelf2:[1,45,19],computer:[2,16,25],desk:[2,8,25],trinket:[1,151,153],tv1:[1,110,46],console:[2,112,158],controller:[2,112,158]};
  function interactionOffset(floor,id){
    const origin=interactionOrigins[id];if(!origin||origin[0]!==floor)return [0,0];
    const place=placements(floor).find(place=>place.object===(id==='controller'?'console':id));return place?[place.x-origin[1],place.y-origin[2]]:[0,0];
  }
  window.MorjiaFurniture={definitions,load,draw,placements,interactionOffset,displaySprite,sprite(id){return sprites.get(id);},get ready(){return prepared;}};
})();
