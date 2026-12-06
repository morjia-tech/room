/* モルジアの顔の原稿。部屋の猫と同じクリーム・茶のパレットを使います。 */
(() => {
  const width=40,height=40;
  const palette={'.':[0,0,0,0],o:[71,48,39,255],s:[171,131,84,255],m:[215,184,132,255],c:[247,227,185,255],h:[255,241,208,255]};
  const blank=()=>Array.from({length:height},()=>Array(width).fill('.'));
  let target=blank();
  function fill(color,x,y,w,h){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>=0&&j>=0&&i<width&&j<height)target[j][i]=color;}
  function row(color,y,left,right){fill(color,left,y,right-left+1,1);}
  // 外周を黒い円で囲まず、クリーム色の面と下側の薄い影で輪郭を作ります。
  const silhouette=[[8,11,28],[9,9,30],[10,8,31],[11,7,32],[12,6,33],[13,5,34],[14,5,34],[15,4,35],[16,4,35]];
  // 部屋の猫のように、ほっぺを左右へふくらませ、上下は段々に丸める。
  for(let y=17;y<=25;y++)silhouette.push([y,3,36]);
  silhouette.push([26,4,35],[27,4,35],[28,4,35],[29,4,35],[30,4,35],[31,5,34],[32,6,33],[33,7,32],[34,8,31],[35,10,29],[36,13,26]);
  const ear=[['o',5,5,2,9],['o',6,3,3,2],['o',9,4,2,2],['o',11,5,2,2],['c',7,5,2,8],['c',9,6,3,7],['h',7,6,1,6]];
  function paintHead(dx,dy){
    for(const [y,left,right]of silhouette){const shift=y>=34?dx*(y-33):0;row('c',y,left+shift,right+shift);if(y>=30)row('m',y,left+shift,right+shift);if(y>=30&&y<=34)row('c',y,left+shift+2,right+shift-2);}
    if(dy>0)row('m',37,14+dx*3,25+dx*3);
    // 向いた側の奥の耳を少し狭める。正面は採用済みの形を維持。
    for(const side of [-1,1])for(const [color,x,y,w,h]of ear){
      const far=dx===side;
      for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
        const px=far?8+Math.round((i-5)*.75):i,py=j+(far?1:0);
        fill(color,side===-1?px:39-px-(color==='h'?1:0),py,1,1);
      }
    }
    fill('h',9,11,9,6);fill('h',8,16,5,7);fill('h',13,12,10,4);
  }
  function layer(paint){target=blank();paint();return target;}
  const crown=layer(()=>fill('o',19,0,2,5));
  const forehead=layer(()=>{fill('o',14,11,2,3);fill('o',15,14,2,2);fill('o',19,10,2,6);fill('o',24,11,2,3);fill('o',23,14,2,2);});
  const eyes=layer(()=>{fill('o',8,19,24,2);fill('o',13,21,4,3);fill('o',14,24,2,1);fill('o',23,21,4,3);fill('o',24,24,2,1);});
  const muzzle=layer(()=>{
    fill('o',18,26,4,2);fill('o',17,27,6,2);
    const outer=[[29,17,19],[30,15,19],[31,14,19],[32,13,18],[33,13,18],[34,14,17],[35,15,16]];
    const inner=[[30,17,18],[31,16,18],[32,15,17],[33,15,16],[34,15,16]];
    for(const [y,left,right]of outer){row('o',y,left,right);row('o',y,39-right,39-left);}
    for(const [y,left,right]of inner){row('h',y,left,right);row('h',y,39-right,39-left);}
    fill('o',19,28,2,4);
  });
  function overlay(source,map=(x,y)=>[x,y]){
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(source[y][x]!=='.'){const [a,b]=map(x,y);fill(source[y][x],a,b,1,1);}
  }
  function surfaceX(x,dx,amount){
    if(!dx)return x;
    const left=dx<0?x:39-x,relative=left-19.5;
    const projected=Math.round(19.5+relative*(relative<0?.74:1)-amount);
    return dx<0?projected:39-projected;
  }
  function makeLook(dx,dy){
    target=blank();paintHead(dx,dy);
    overlay(crown,(x,y)=>[x+dx*2,y]);
    overlay(forehead,(x,y)=>[surfaceX(x,dx,2),y+dy*2]);
    overlay(eyes,(x,y)=>[surfaceX(x,dx,3),y+(dy<0?-3:dy*2)]);
    const whiskerY=dy*2;
    if(!dx){fill('o',0,21+whiskerY,4,2);fill('o',1,26+whiskerY,4,2);fill('o',36,21+whiskerY,4,2);fill('o',35,26+whiskerY,4,2);}
    else{
      const strokes=[[3,21,3],[4,26,3],[35,21,5],[34,26,5]];
      for(const [x,y,w]of strokes)fill('o',dx<0?x:40-x-w,y+whiskerY,w,2);
    }
    overlay(muzzle,(x,y)=>[surfaceX(x,dx,5),y+(dy<0?-4:dy*2)]);
    return target;
  }
  const directions=[
    {id:'nw',label:'左上',dx:-1,dy:-1,col:0,row:0},{id:'n',label:'上',dx:0,dy:-1,col:1,row:0},{id:'ne',label:'右上',dx:1,dy:-1,col:2,row:0},
    {id:'w',label:'左',dx:-1,dy:0,col:0,row:1},{id:'front',label:'正面',dx:0,dy:0,col:1,row:1},{id:'e',label:'右',dx:1,dy:0,col:2,row:1},
    {id:'sw',label:'左下',dx:-1,dy:1,col:0,row:2},{id:'s',label:'下',dx:0,dy:1,col:1,row:2},{id:'se',label:'右下',dx:1,dy:1,col:2,row:2}
  ];
  const variants=Object.fromEntries(directions.map(({id,dx,dy})=>[id,makeLook(dx,dy)])),pixels=variants.front,cached=new Map();
  function canvas(direction='front'){
    if(!variants[direction])direction='front';if(cached.has(direction))return cached.get(direction);
    const result=document.createElement('canvas');result.width=width;result.height=height;const c=result.getContext('2d'),image=c.createImageData(width,height),source=variants[direction];
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)image.data.set(palette[source[y][x]],(y*width+x)*4);
    c.putImageData(image,0,0);cached.set(direction,result);return result;
  }
  function draw(context,x,y,scale=1,direction='front'){context.imageSmoothingEnabled=false;context.drawImage(canvas(direction),Math.round(x),Math.round(y),width*scale,height*scale);}
  window.MorjiaPortrait={width,height,palette,pixels,variants,directions,canvas,draw};
})();
