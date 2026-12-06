'use strict';
(() => {
  function prepare(image,{size=64,frameCount=48,duration=4000}={}){
    const base=document.createElement('canvas');base.width=base.height=size;
    const context=base.getContext('2d');context.imageSmoothingEnabled=false;
    const scale=Math.min(size/image.width,size/image.height),w=Math.round(image.width*scale),h=Math.round(image.height*scale);
    context.drawImage(image,0,0,image.width,image.height,Math.floor((size-w)/2),Math.floor((size-h)/2),w,h);
    const source=context.getImageData(0,0,size,size),pixels=source.data;
    let left=size,right=-1,top=size,bottom=-1;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(pixels[(y*size+x)*4+3]>192){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
    if(right<left)throw Error('旅の扉の画像に渦が見つかりませんでした。');
    const cx=(left+right+1)/2,cy=(top+bottom+1)/2,rx=(right-left+1)/2,ry=(bottom-top+1)/2,frames=[base];
    // 床の楕円を正円に戻して色を回し、同じ楕円へ戻す。輪郭のアルファは全フレームで固定。
    for(let step=1;step<frameCount;step++){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
      const output=canvas.getContext('2d'),frame=output.createImageData(size,size),angle=step/frameCount*Math.PI*2,cos=Math.cos(angle),sin=Math.sin(angle);
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const i=(y*size+x)*4;if(!pixels[i+3])continue;
        const u=(x+.5-cx)/rx,v=(y+.5-cy)/ry,su=cos*u+sin*v,sv=-sin*u+cos*v;
        let sample=0;
        for(let attempt=0;attempt<12;attempt++){
          const inset=1-attempt*.04,sx=Math.max(0,Math.min(size-1,Math.floor(cx+su*rx*inset))),sy=Math.max(0,Math.min(size-1,Math.floor(cy+sv*ry*inset)));
          sample=(sy*size+sx)*4;if(pixels[sample+3]>192)break;
        }
        if(pixels[sample+3]<=192)sample=i;
        frame.data[i]=pixels[sample];frame.data[i+1]=pixels[sample+1];frame.data[i+2]=pixels[sample+2];frame.data[i+3]=pixels[i+3];
      }
      output.putImageData(frame,0,0);frames.push(canvas);
    }
    const index=time=>Math.floor(((time%duration+duration)%duration)/duration*frameCount)%frameCount;
    return {size,duration,frameCount,index,frame(time=0){return frames[index(time)];}};
  }
  window.MorjiaTravelPortal={prepare};
})();
