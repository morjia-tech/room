/* テレビ・PCの画面内だけの小さなドット絵。本体と当たり判定は変えない。 */
(() => {
  const rect=[6,6,44,21],laptopRect=[5,5,26,14];
  function canvas(width,height){const c=document.createElement('canvas');c.width=width;c.height=height;c.getContext('2d').imageSmoothingEnabled=false;return c;}
  function railway(ctx,phase=0){
    const fill=(color,x,y,w=1,h=1)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
    const cloudOffset=Math.floor(phase/2)%44,step=phase%2;
    const cloud=(x,y,w)=>{for(const wrap of [-44,0,44])fill('#e9e7c9',x+cloudOffset+wrap,y,w);};
    fill('#b6d7d0',0,0,44,9);
    cloud(4,2,7);cloud(6,1,3);cloud(32,3,8);
    fill('#6e8459',0,6,44,6);
    for(const [x,y,w]of [[0,4,4],[5,5,5],[11,4,3],[17,5,3],[28,4,4],[34,5,4],[40,3,4]])fill('#536f50',x,y,w,5);
    fill('#b3aa68',0,11,44,10);
    for(let y=8;y<21;y++){
      const t=(y-8)/12,left=Math.round(20-15*t),right=Math.round(24+15*t);
      fill('#9a8a66',left-2,y,right-left+5);
      if([10,12,15,19].includes(y))fill('#66533c',left-3,y,right-left+7);
      fill('#dfd9b6',left,y,2);fill('#4f5043',left+2,y);
      fill('#dfd9b6',right,y,2);fill('#4f5043',right-1,y);
    }
    for(const [x,y]of [[1,13],[3,17],[41,12],[40,18],[0,20]]){fill('#7c8b53',x,y,2,2);fill('#d1bd77',x+1,y-1);}
    // 耳としっぽのある4匹。映画の画面を使わず、線路を歩く風景を描く。
    const cat=(x,y,rows)=>{for(let py=0;py<rows.length;py++)for(let px=0;px<rows[py].length;px++){const v=rows[py][px];if(v!=='.')fill(v==='#'?'#493e31':v==='o'?'#f3d59d':'#bb9760',x+px,y+py);}};
    cat(20,6,['#.#','###','#o#',step?'#..':'.#.']);
    cat(25,8,['#..#','####','#oo#','.##.',step?'#.#.':'.#.#']);
    cat(22,11,['.#.#.','.###.','#ooo#','.ooo#','.###.',step?'..#.#':'.#.#.']);
    cat(11,12,['.#...#.','.#####.','.#ooo#.','#ooooo#','.oooo##','.oooo#.','.#####.',step?'.#...#.':'..#.#..']);
  }
  // 44×21ドットの画面内に、PS5風の横並びメニューを映す。
  function gameMenu(ctx){
    const fill=(color,x,y,w=1,h=1)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
    fill('#14213b',0,0,44,21);
    fill('#bdcbdc',2,1,5);
    // 白枠の選択タイルと、その右に並ぶ小さなソフト画像。
    fill('#edf5ff',2,4,8,7);fill('#6494ba',3,5,6,5);fill('#304d70',3,8,6,2);fill('#e6cf95',6,6,2,2);
    fill('#806477',13,5,5,5);fill('#c7a393',14,6,2,2);
    fill('#467a83',21,5,5,5);fill('#9fbba6',22,7,3,2);
    fill('#9c704f',29,5,5,5);fill('#d7bc82',30,6,3,2);
    fill('#435e80',37,5,5,5);fill('#9baec9',38,6,2,2);
    // 下はタイトルを表す短い線だけにして、余白を残す。
    fill('#e3ebf5',2,14,12);fill('#8297b2',2,17,7);
  }
  function stageMenu(ctx){
    const fill=(color,x,y,w=1,h=1)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
    fill('#2453a0',0,0,26,14);
    // 選択枠は描かず、今の中央の顔だけを青い背景に残す。
    fill('#e8d39d',10,5,6,4);
    fill('#f7e3b9',11,6,4,2);
    fill('#765b42',12,7,2);
  }
  function composeScreen(frame,area,paint){
    const result=canvas(frame.width,frame.height),ctx=result.getContext('2d');ctx.drawImage(frame,0,0);
    const screen=canvas(area[2],area[3]);paint(screen.getContext('2d'));
    ctx.globalCompositeOperation='source-atop';ctx.drawImage(screen,area[0],area[1]);ctx.globalCompositeOperation='source-over';return result;
  }
  function compose(frame,floor,phase=0){return composeScreen(frame,rect,floor===1?ctx=>railway(ctx,phase):gameMenu);}
  function composeLaptop(frame){return composeScreen(frame,laptopRect,stageMenu);}
  window.MorjiaTvScreens={rect,laptopRect,compose,composeLaptop};
})();
