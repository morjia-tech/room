/* Canvasの整数座標で描く、試作用の独自ピクセル素材。 */
(() => {
  const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
  const text=(c,value,x,y,color='#fff',size=10,align='left')=>{c.fillStyle=color;c.font=`${size}px "MORJIA Futogo", monospace`;c.textAlign=align;c.fillText(value,x,y);};
  let emptyPortrait=null;
  function portrait(stage,direction='front'){
    if(stage.kind==='cat')return window.MorjiaPortrait.canvas(direction);
    if(!emptyPortrait){emptyPortrait=document.createElement('canvas');emptyPortrait.width=40;emptyPortrait.height=40;}
    return emptyPortrait;
  }
  function frame(c,x,y,selected=false){
    rect(c,'#05152b',x-2,y-2,80,62);rect(c,selected?'#f7e49a':'#314365',x,y,76,58);
    rect(c,selected?'#fff9cb':'#d7e3e5',x+2,y+2,72,3);rect(c,'#a0b8ca',x+2,y+5,4,49);rect(c,'#243b58',x+70,y+5,4,49);rect(c,'#647c95',x+5,y+52,65,4);rect(c,'#0e2445',x+7,y+7,62,44);
    for(const [a,b]of [[0,0],[66,0],[0,48],[66,48]]){rect(c,'#0d1b30',x+a,y+b,10,10);rect(c,selected?'#ffffd6':'#eff5e9',x+a+1,y+b+1,8,3);rect(c,'#6e8c9b',x+a+1,y+b+4,8,4);rect(c,'#32475c',x+a+1,y+b+8,8,1);}
  }
  function stageSelect(c,stages,selected,time,cat,showText=true){
    c.clearRect(0,0,384,288);rect(c,'#1a4fbc',0,0,384,288);
    for(let y=20;y<288;y+=38){rect(c,'#123985',0,y,384,13);rect(c,'#75a8ed',0,y,384,2);rect(c,'#3a72d2',0,y+3,384,6);rect(c,'#0b285c',0,y+12,384,2);for(let x=8;x<384;x+=45){rect(c,'#aec9f4',x,y+4,2,2);rect(c,'#183d7c',x+1,y+5,2,2);}}
    if(showText){rect(c,'#0c2461',93,0,198,19);text(c,'MORJIA  STAGE SELECT',192,13,'#f4f9ff',11,'center');}
    // 画面の9枠は登録データと分離し、登録0件でも元の見た目を保つ。
    Array.from({length:9},(_,i)=>stages[i]||{kind:!stages.length&&i===4?'cat':'empty'}).forEach((stage,i)=>{
      const x=26+i%3*128,y=29+Math.floor(i/3)*83,chosen=i===selected;
      frame(c,x,y,chosen);rect(c,'#102450',x+10,y+9,56,40);
      if(stage.kind==='cat')c.drawImage(portrait(stage,window.MorjiaPortrait.directions[selected]?.id||'front'),x+18,y+8);
      if(chosen){rect(c,'#fff2a4',x+11,y+9,2,8);rect(c,'#fff2a4',x+61,y+35,2,8);if(Math.floor(time/420)%2===0){rect(c,'#fff9c3',x-5,y+24,3,10);rect(c,'#fff9c3',x+78,y+24,3,10);}}
      if(showText&&stage.name){text(c,stage.name,x+39,y+73,'#071c48',9,'center');text(c,stage.name,x+38,y+72,chosen?'#fff1a6':'#f7fbff',9,'center');}
    });
    if(showText)text(c,'SELECT YOUR NEXT IDEA',192,284,'#bed7ff',8,'center');
  }
  function stageDetail(c,stage,time,cat,showText=true){
    rect(c,'#101e45',0,0,384,288);
    for(let y=0;y<288;y+=16){rect(c,y%32?'#132956':'#183365',0,y,384,8);}
    for(let x=0;x<384;x+=32){rect(c,'#27416f',x,188,1,100);}
    for(let y=196;y<288;y+=16)rect(c,'#27416f',0,y,384,1);
    rect(c,'#06162f',36,27,312,37);rect(c,stage.color,36,27,312,2);if(showText)text(c,stage.name,192,52,stage.color,18,'center');
    const bob=Math.floor(Math.sin(time/520)*2);frame(c,154,82+bob,true);if(stage.kind==='cat')c.drawImage(portrait(stage),172,90+bob);
    if(showText)text(c,stage.title,192,173,'#eef8ff',12,'center');
    if(cat)cat(c,192,246,0,0,46);
    for(let i=0;i<8;i++){const x=45+i*42,y=224+Math.floor(Math.sin(time/700+i)*9);rect(c,i%2?stage.color:'#86aaf1',x,y,2,2);}
  }
  const terrainColors={grass:'#8eab67',path:'#e0d3a0',water:'#3c8fba',rock:'#6c7e68',cave:'#686b67'};
  function tile(c,kind,x,y,time,cave=false){
    const n=(x*13+y*7)%17,X=x*16,Y=y*16;
    if(kind==='#'){
      rect(c,cave?'#283e3a':'#3b5544',X,Y,16,16);rect(c,cave?'#6b7c6c':'#788d60',X,Y,16,4);rect(c,'#a4b383',X,Y,14,1);rect(c,'#a0af7b',X+2,Y+2,5,1);rect(c,'#506b4b',X+1,Y+5,3,7);rect(c,'#243f35',X+6,Y+6,2,9);rect(c,'#233c31',X+13,Y+5,2,11);rect(c,'#5e7551',X+9,Y+5,3,5);rect(c,'#96a477',X,Y+4,16,1);return;
    }
    if(kind==='w'){
      rect(c,'#3c90b9',X,Y,16,16);rect(c,'#52aac5',X,Y+((Math.floor(time/450)+y)%3)*4,16,2);rect(c,'#77c4ce',X+(n%4)*3,Y+4,4,1);rect(c,'#247fa8',X+2,Y+11,7,2);rect(c,'#64b5c8',X+10,Y+14,4,1);return;
    }
    if(cave){rect(c,'#8b9279',X,Y,16,16);rect(c,'#7b866f',X+n%9,Y+5,3,1);rect(c,'#a1a58d',X+6,Y+12,5,1);return;}
    if(kind==='p'||kind==='b'){
      rect(c,'#d9d09a',X,Y,16,16);rect(c,'#eee3b4',X,Y,16,1);rect(c,'#b2af7c',X+3+n%4,Y+9,2,1);rect(c,'#c4be87',X+10,Y+3,3,1);rect(c,'#ebe0ad',X+2,Y+13,6,1);
      if(kind==='b'){rect(c,'#94774e',X,Y,2,16);rect(c,'#94774e',X+14,Y,2,16);for(let a=1;a<16;a+=5){rect(c,'#ac9063',X+2,Y+a,12,2);rect(c,'#e3cf91',X+2,Y+a,12,1);}}return;
    }
    rect(c,'#8eab67',X,Y,16,16);rect(c,'#a1bb73',X+2,Y+3,5,1);rect(c,'#77985a',X+10,Y+10,3,1);
    if(n<8){rect(c,'#547f50',X+3+n%6,Y+8,1,3);rect(c,'#648b53',X+5+n%6,Y+7,1,3);rect(c,'#b3c981',X+3+n%6,Y+7,1,1);}
    if(n===13){rect(c,'#e9d8a0',X+10,Y+5,2,2);rect(c,'#e5b77f',X+9,Y+6,4,1);}
  }
  function tree(c,x,y){
    rect(c,'#6d7047',x-11,y-2,23,4);rect(c,'#384f3c',x-4,y-15,9,15);rect(c,'#88764d',x-2,y-14,5,13);rect(c,'#b7a273',x-2,y-13,1,11);
    rect(c,'#2f5640',x-12,y-27,25,15);rect(c,'#2f5640',x-8,y-35,17,27);rect(c,'#477a48',x-13,y-25,25,11);rect(c,'#477a48',x-8,y-33,17,21);rect(c,'#689650',x-9,y-29,17,14);rect(c,'#88af5e',x-6,y-31,11,8);
    for(const [a,b,w]of [[-8,-24,5],[1,-19,7],[-5,-13,5],[3,-29,4]]){rect(c,'#aac375',x+a,y+b,w,2);rect(c,'#527d45',x+a+1,y+b+3,w,2);}
    rect(c,'#244c3c',x-11,y-14,5,3);rect(c,'#244c3c',x+6,y-14,6,3);
  }
  function house(c){
    const x=32,y=197;rect(c,'#53613f',x-3,y+53,70,6);rect(c,'#5c6349',x,y+18,64,37);rect(c,'#e7d6a2',x+3,y+20,58,33);
    for(let a=22;a<52;a+=7)rect(c,'#c2b387',x+3,y+a,58,1);
    for(let row=0;row<5;row++){const left=x+8-row*3,top=y+row*4,width=48+row*6;rect(c,'#533e39',left,top,width,5);rect(c,row%2?'#ad6d55':'#c48360',left+2,top+1,width-4,3);for(let a=left+7;a<left+width-5;a+=12)rect(c,'#e8ae7c',a,top+1,5,1);}
    rect(c,'#4c493d',x+13,y+30,15,25);rect(c,'#304442',x+16,y+33,9,22);rect(c,'#b4d1ae',x+39,y+29,15,14);rect(c,'#4d6555',x+38,y+28,17,2);rect(c,'#557564',x+38,y+28,2,16);rect(c,'#f4e4b5',x+46,y+30,1,12);rect(c,'#f4e4b5',x+40,y+36,13,1);rect(c,'#b2996b',x+10,y+54,21,3);
  }
  function chest(c,x,y,opened=false){
    rect(c,'#687347',x-7,y-1,16,3);rect(c,'#483a33',x-8,y-12,16,13);rect(c,opened?'#9a7950':'#c98d51',x-7,y-11,14,10);rect(c,'#f0ce75',x-7,y-11,14,2);rect(c,'#795138',x-7,y-5,14,2);rect(c,'#f3d888',x-5,y-10,2,10);rect(c,'#f3d888',x+3,y-10,2,10);rect(c,'#ffe3a1',x-1,y-6,3,4);if(opened){rect(c,'#3a3930',x-5,y-7,10,5);rect(c,'#f8d97e',x-7,y-14,14,3);}
  }
  function buddy(c,x,y,kind,time=0){
    const b=Math.floor(Math.sin(time/230)*1),Y=y+b;
    rect(c,'#48634070',x-6,y-1,12,3);
    if(kind==='leaf'){rect(c,'#365b3c',x-6,Y-12,13,11);rect(c,'#9bcf7a',x-5,Y-11,11,8);rect(c,'#cae7a0',x-3,Y-10,6,2);rect(c,'#487a43',x-1,Y-18,3,7);rect(c,'#7dbb65',x+1,Y-18,5,3);rect(c,'#20483b',x-3,Y-7,2,2);rect(c,'#20483b',x+3,Y-7,2,2);rect(c,'#e7c48a',x,Y-3,2,1);}
    else{rect(c,'#405e8b',x-6,Y-12,13,11);rect(c,'#8cb9ce',x-5,Y-11,11,8);rect(c,'#d4e3db',x-3,Y-10,6,3);rect(c,'#496992',x-10,Y-10,4,5);rect(c,'#496992',x+7,Y-10,4,5);rect(c,'#263e54',x-3,Y-6,2,2);rect(c,'#263e54',x+3,Y-6,2,2);rect(c,'#d9b57b',x,Y-3,2,1);}
  }
  function sign(c,x,y){rect(c,'#786c45',x-1,y-4,3,7);rect(c,'#3f513b',x-8,y-15,17,12);rect(c,'#c5b779',x-7,y-14,15,9);rect(c,'#eee0a0',x-6,y-13,13,1);rect(c,'#736c46',x-4,y-10,8,1);rect(c,'#736c46',x-3,y-7,6,1);}
  function caveMouth(c,x,y){rect(c,'#40564a',x-17,y-24,35,25);rect(c,'#91a17a',x-15,y-23,31,6);rect(c,'#5f7861',x-18,y-17,7,18);rect(c,'#5f7861',x+12,y-17,7,18);rect(c,'#183531',x-11,y-16,23,17);rect(c,'#172d2c',x-8,y-20,17,5);rect(c,'#adbb8c',x-15,y-23,8,2);rect(c,'#aab382',x-18,y-17,5,3);rect(c,'#d9d09a',x-9,y-1,19,3);}
  window.MorjiaAdventureArt={rect,text,portrait,frame,stageSelect,stageDetail,tile,tree,house,chest,buddy,sign,caveMouth};
})();
