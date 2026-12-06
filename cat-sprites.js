/* 部屋とモーション見本が共有する、元の猫のパレット・コマ位置。 */
'use strict';
(() => {
  function colorizeSprite(image){
    const result=document.createElement('canvas');result.width=image.width;result.height=image.height;
    const brush=result.getContext('2d');brush.drawImage(image,0,0);
    const data=brush.getImageData(0,0,result.width,result.height),pixels=data.data;
    const colors=[[71,48,39],[126,91,61],[171,131,84],[215,184,132],[247,227,185],[255,241,208]];
    // パレットのみ変更する。透過度・形・コマの位置は元画像をそのまま維持。
    for(let i=0;i<pixels.length;i+=4){if(!pixels[i+3])continue;const g=pixels[i+1],color=colors[g<75?0:g<110?1:g<155?2:g<190?3:g<216?4:5];pixels[i]=color[0];pixels[i+1]=color[1];pixels[i+2]=color[2];}
    brush.putImageData(data,0,0);return result;
  }
  function prepare(cats,rearCats,sleepingCat){
    const catArt={},sprites=[];let sleepFrame;
    catArt.walk=colorizeSprite(cats);catArt.rear=colorizeSprite(rearCats);catArt.sleep=colorizeSprite(sleepingCat);
    const sample=document.createElement('canvas');sample.width=cats.width;sample.height=cats.height;
    const sampleCtx=sample.getContext('2d',{willReadFrequently:true});sampleCtx.drawImage(cats,0,0);
    const pixels=sampleCtx.getImageData(0,0,cats.width,cats.height).data;
    for(let row=0;row<4;row++)for(let col=0;col<4;col++){
      if(row===3){
        const sx=Math.floor(col*rearCats.width/4),sw=Math.floor((col+1)*rearCats.width/4)-sx;
        sample.width=rearCats.width;sample.height=rearCats.height;sampleCtx.drawImage(rearCats,0,0);
        const rearPixels=sampleCtx.getImageData(sx,0,sw,rearCats.height).data;
        function bounds(bytes,width,height,offsetX=0,offsetY=0,stride=width){
          let left=width,top=height,right=0,bottom=0;
          for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(bytes[((offsetY+y)*stride+offsetX+x)*4+3]>160){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
          return {left,top,width:right-left+1,height:bottom-top+1};
        }
        const b=bounds(rearPixels,sw,rearCats.height),oldSize=Math.floor(cats.width/4);
        const old=bounds(pixels,oldSize,oldSize,Math.floor(col*cats.width/4),Math.floor(3*cats.height/4),cats.width);
        sprites.push({sx:sx+b.left,sy:b.top,sw:b.width,sh:b.height,foot:b.height,drawWidth:old.width/oldSize*42,drawHeight:old.height/oldSize*42,offsetX:(old.left+old.width/2)/oldSize*42-21});continue;
      }
      const sx=Math.floor(col*cats.width/4),sy=Math.floor(row*cats.height/4);
      const sw=Math.floor((col+1)*cats.width/4)-sx,sh=Math.floor((row+1)*cats.height/4)-sy;
      let foot=Math.round(sh*.86);
      outer:for(let y=sh-1;y>=0;y--)for(let x=0;x<sw;x++)if(pixels[((sy+y)*cats.width+sx+x)*4+3]>160){foot=y+1;break outer;}
      sprites.push({sx,sy,sw,sh,foot});
    }
    // Trim transparent padding when placing the sleeping pose on the mattress.
    sample.width=sleepingCat.width;sample.height=sleepingCat.height;
    sampleCtx.drawImage(sleepingCat,0,0);
    const sleepPixels=sampleCtx.getImageData(0,0,sample.width,sample.height).data;
    let left=sample.width,top=sample.height,right=-1,bottom=-1;
    for(let y=0;y<sample.height;y++)for(let x=0;x<sample.width;x++){
      if(sleepPixels[(y*sample.width+x)*4+3]>160){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
    }
    sleepFrame=right<left?{sx:0,sy:0,sw:sample.width,sh:sample.height}:{sx:left,sy:top,sw:right-left+1,sh:bottom-top+1};
    return {art:catArt,frames:sprites,sleepFrame};
  }

  async function load(){
    const images=await Promise.all(['morjia-cat-walk.png','morjia-cat-rear-footless.png','morjia-cat-sleep.png'].map(file=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('猫の素材を読み込めませんでした。'));image.src='assets/'+file;})));
    return prepare(...images);
  }
  window.MorjiaCatSprites={prepare,load};
})();
