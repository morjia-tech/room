/* 本編と比較ページで共有するゆがみ。回転後も元画像の範囲内だけを使う。 */
(() => {
  'use strict';
  const kinds=['swirl','ripple','wave','suction','soft'];
  const angles=4096,sine=new Float32Array(angles),cosine=new Float32Array(angles),angleUnit=angles/(Math.PI*2);
  for(let i=0;i<angles;i++){sine[i]=Math.sin(i/angles*Math.PI*2);cosine[i]=Math.cos(i/angles*Math.PI*2);}
  function create(snapshot,point){
    const {width:w,height:h,data:source}=snapshot,midX=(w-1)/2,midY=(h-1)/2,unit=1/Math.hypot(w,h);
    const dxMap=new Float32Array(w*h),dyMap=new Float32Array(w*h),frame=new ImageData(w,h),dest=frame.data;
    function draw(brush,progress,kind='swirl'){
      if(!kinds.includes(kind))kind='swirl';
      const p=Math.max(0,Math.min(1,progress)),ease=p*p*(3-2*p),twist=Math.pow(p,1.45)*5.8;
      const focus=kind==='soft'?.25:kind==='ripple'?.55:kind==='wave'?.65:1;
      const focusX=midX+(point.x-midX)*ease*focus,focusY=midY+(point.y-midY)*ease*focus;
      let minX=0,maxX=0,minY=0,maxY=0,index=0;
      for(let y=0;y<h;y++){
        const py=y-midY,strip=Math.sin(y/18-p*8)*25*ease;
        for(let x=0;x<w;x++,index++){
          const px=x-midX;let dx=px,dy=py;
          if(kind==='swirl'){
            const bx=px+Math.sin(y/11+p*8)*p*5,r=Math.sqrt(bx*bx+py*py)*unit;
            const angle=Math.floor(twist*(1-Math.min(.95,r)*.75)*angleUnit)&(angles-1),s=sine[angle],c=cosine[angle];
            dx=bx*c-py*s;dy=bx*s+py*c;
          }else if(kind==='ripple'){
            const r=Math.sqrt(px*px+py*py),amount=Math.sin(r/11-p*12)*12*Math.sin(p*Math.PI/2),scale=1+amount/Math.max(r,12);
            dx=px*scale;dy=py*scale;
          }else if(kind==='wave'){
            dx=px+strip;dy=py+Math.sin(x/25+p*6)*8*ease;
          }else if(kind==='suction'){
            const r=Math.sqrt(px*px+py*py)*unit,lens=1-.3*ease*Math.exp(-r*5);
            dx=px*lens;dy=py*lens;
          }
          dxMap[index]=dx;dyMap[index]=dy;
          minX=Math.min(minX,dx);maxX=Math.max(maxX,dx);minY=Math.min(minY,dy);maxY=Math.max(maxY,dy);
        }
      }
      const zoom=kind==='soft'?1+.18*ease:kind==='ripple'?1+1.2*p*p:kind==='wave'?1+1.5*p*p:kind==='suction'?1+6*p*p*p:1+3.2*p*p;
      // 変形の外周に必要な拡大率を毎フレーム計算し、黒塗り・反射・端の引き伸ばしを避ける。
      const cover=Math.max(zoom,-minX/Math.max(.5,focusX),maxX/Math.max(.5,w-1-focusX),-minY/Math.max(.5,focusY),maxY/Math.max(.5,h-1-focusY))*1.00001;
      for(let i=0;i<dxMap.length;i++){
        const sx=Math.max(0,Math.min(w-1,Math.round(focusX+dxMap[i]/cover))),sy=Math.max(0,Math.min(h-1,Math.round(focusY+dyMap[i]/cover)));
        const from=(sy*w+sx)*4,to=i*4;
        dest[to]=source[from];dest[to+1]=source[from+1];dest[to+2]=source[from+2];dest[to+3]=255;
      }
      brush.putImageData(frame,0,0);
    }
    return {draw};
  }
  window.MorjiaPortalWarp={create,kinds:Object.freeze(kinds)};
})();
