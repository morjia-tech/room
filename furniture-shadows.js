/* 元PNGを変えず、家具の下に単色のドットの影を置く。 */
(() => {
  const padding=2,ink=[70,43,30],opacity=48;
  const flat=new Set(['laptop','mouse','cup','game-console','ps5-controller']);
  const structural=new Set(['window','stairs','stairs-down','entrance']);
  function create(sprite,kind,surface){
    if(structural.has(kind)||flat.has(kind))return null;
    const width=sprite.width,height=sprite.height,result=document.createElement('canvas');result.width=width+padding*2;result.height=height+padding*2;
    const ctx=result.getContext('2d');ctx.imageSmoothingEnabled=false;
    {
      const source=sprite.getContext('2d').getImageData(0,0,width,height).data,bottoms=new Int16Array(width).fill(-1);let bottom=-1;
      for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(source[(y*width+x)*4+3]>160){bottoms[x]=y;bottom=Math.max(bottom,y);}
      if(bottom<0)return null;
      const contacts=[];for(let x=0;x<width;x++)if(bottoms[x]>=bottom-3)contacts.push(x);
      const left=contacts[0],right=contacts.at(-1),span=right-left+1;
      const inset=Math.min(2,Math.floor((span-1)/4));
      // ぼかし・濃淡・斜めの投影は使わない。
      ctx.fillStyle=`rgba(${ink.join(',')},${opacity/255})`;
      if((kind==='desk'||kind==='table')&&surface){
        // 天板の手前から接地位置まで、脚の間も含めて一枚の影にする。
        const rect=surface.rect,x=Math.max(0,rect[0]-2),right=Math.min(width-1,rect[2]+2),top=rect[3]+1;
        ctx.fillRect(x+padding,top+padding,right-x+1,bottom-top+1);
        ctx.fillRect(x+padding+1,bottom+padding+1,right-x-1,1);
      }else{
        ctx.fillRect(left+padding,bottom+padding,span,1);
        ctx.fillRect(left+padding+inset,bottom+padding+1,span-inset*2,1);
      }
    }
    return {canvas:result,x:-padding,y:-padding};
  }
  window.MorjiaFurnitureShadows={create};
})();
