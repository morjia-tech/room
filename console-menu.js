/* 部屋のゲーム機用。共通のゲーム登録データから、ドット絵のホームメニューを描く。 */
(() => {
  const WIDTH=384,HEIGHT=166,SLOTS=4,TILE=86,LEFT=8,TOP=60,GAP=8;
  let disposeCurrent=()=>{},selectedId=null;
  function assetUrl(value){
    if(!value)return '';
    if(/^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z0-9+/=\s]+$/.test(value))return value;
    if(/^\/?(?:assets|media)\/[a-zA-Z0-9_./-]+$/.test(value)&&!value.includes('..'))return value;
    try{const url=new URL(value);if(['https:','http:'].includes(url.protocol)&&!url.username&&!url.password)return url.href;}catch{}
    return '';
  }
  function mount(host,{openGame,close}){
    disposeCurrent();let alive=true;
    const games=window.MorjiaContent.data.games.filter(game=>game.visible),images=new Map();
    let selected=Math.max(0,games.findIndex(game=>game.id===selectedId));
    host.innerHTML='<section class="console-home" aria-labelledby="panel-title"><h2 id="panel-title" class="console-sr">ゲームメニュー</h2><div class="console-screen"><canvas width="384" height="166" aria-hidden="true"></canvas><div class="console-tiles" role="group" aria-label="ゲームを選ぶ"></div></div><div class="console-pages" role="group" aria-label="ゲーム一覧のページ"></div><p class="console-sr console-status" aria-live="polite"></p></section>';
    const screen=host.querySelector('.console-screen'),canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d'),tiles=host.querySelector('.console-tiles'),pages=host.querySelector('.console-pages'),status=host.querySelector('.console-status');
    screen.tabIndex=-1;screen.style.outline='none';if(!games.length)status.textContent='登録されているゲームはありません。';
    ctx.imageSmoothingEnabled=false;
    const ink='#3b4142',paper='#f0f0e9',accent='#24adbb';
    const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
    function text(value,x,y,size=10,color=ink,align='left'){ctx.fillStyle=color;ctx.textAlign=align;ctx.font=size+'px "MORJIA Futogo",monospace';ctx.fillText(value,x,y);}
    function circle(color,x,y,r){for(let dy=-r;dy<=r;dy++){const w=Math.floor(Math.sqrt(r*r-dy*dy));rect(color,x-w,y+dy,w*2+1,1);}}
    function trim(value,width,size){ctx.font=size+'px "MORJIA Futogo",monospace';let result=String(value||'');if(ctx.measureText(result).width<=width)return result;while(result&&ctx.measureText(result+'…').width>width)result=result.slice(0,-1);return result+'…';}
    function pad(x,y,color){rect(color,x-7,y-4,14,8);rect(color,x-9,y-1,3,7);rect(color,x+6,y-1,3,7);rect(paper,x-5,y-1,5,1);rect(paper,x-3,y-3,1,5);rect(paper,x+3,y-2,2,2);rect(paper,x+5,y+1,2,2);}
    function draw(){
      if(!alive)return;ctx.imageSmoothingEnabled=false;rect(paper,0,0,WIDTH,HEIGHT);
      circle('#d5ded6',28,18,12);const portrait=window.MorjiaPortrait?.canvas('front');if(portrait)ctx.drawImage(portrait,18,8,20,20);
      text('MORJIA',48,22,9,'#687570');
      text(new Intl.DateTimeFormat('ja-JP',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Tokyo'}).format(new Date()),302,22,9,ink,'right');
      // 小さなドットの通信・電源モチーフ。
      rect(ink,315,12,11,2);rect(paper,317,14,7,2);rect(ink,318,16,5,2);rect(ink,320,20,1,1);
      rect(ink,340,13,18,9);rect(paper,342,15,14,5);rect(ink,359,16,2,3);rect('#6c8978',343,16,11,3);
      if(games.length)text(trim(games[selected].title,368,14),LEFT,49,14,accent);
      const first=Math.floor(selected/SLOTS)*SLOTS;
      for(let slot=0;slot<SLOTS;slot++){
        const game=games[first+slot],x=LEFT+slot*(TILE+GAP),y=TOP;
        if(game&&first+slot===selected){rect(accent,x-4,y-4,TILE+8,TILE+8);rect('#fffdf4',x-2,y-2,TILE+4,TILE+4);}
        rect('#bfc7c0',x,y,TILE,TILE);rect(game?'#e5dfc9':'#e5e8e1',x+1,y+1,TILE-2,TILE-2);
        const image=game&&images.get(game.id);
        if(image){const scale=Math.min((TILE-2)/image.width,(TILE-2)/image.height),w=Math.max(1,Math.round(image.width*scale)),h=Math.max(1,Math.round(image.height*scale));ctx.drawImage(image,x+Math.floor((TILE-w)/2),y+Math.floor((TILE-h)/2),w,h);}
        else if(game){rect('#7591a1',x+3,y+3,TILE-6,TILE-6);pad(x+TILE/2,y+TILE/2,'#ecedda');}
      }
    }
    function layout(){
      tiles.replaceChildren();pages.replaceChildren();const first=Math.floor(selected/SLOTS)*SLOTS;
      games.slice(first,first+SLOTS).forEach((game,slot)=>{
        const index=first+slot,button=document.createElement('button');button.type='button';button.className='console-game';button.dataset.gameId=game.id;button.setAttribute('aria-label',game.title||'ゲーム');button.setAttribute('aria-pressed',String(index===selected));button.tabIndex=index===selected?0:-1;
        Object.assign(button.style,{left:(LEFT+slot*(TILE+GAP))/WIDTH*100+'%',top:TOP/HEIGHT*100+'%',width:TILE/WIDTH*100+'%',height:TILE/HEIGHT*100+'%'});
        button.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')select(index);});button.addEventListener('focus',()=>select(index));button.addEventListener('click',()=>{selectedId=game.id;openGame(game.id);});tiles.append(button);
      });
      const count=Math.ceil(games.length/SLOTS);pages.hidden=count<=1;
      if(count>1)for(let page=0;page<count;page++){const button=document.createElement('button');button.type='button';button.textContent=String(page+1);button.setAttribute('aria-label',(page+1)+'ページ目');button.setAttribute('aria-current',page===Math.floor(selected/SLOTS)?'page':'false');button.addEventListener('click',()=>select(page*SLOTS,true));pages.append(button);}
    }
    function select(index,focus=false){
      if(!games.length)return;index=Math.max(0,Math.min(games.length-1,index));const changedPage=Math.floor(selected/SLOTS)!==Math.floor(index/SLOTS);selected=index;selectedId=games[index].id;
      if(changedPage)layout();else tiles.querySelectorAll('button').forEach((button,i)=>{const active=i===selected%SLOTS;button.tabIndex=active?0:-1;button.setAttribute('aria-pressed',String(active));});
      status.textContent=games[selected].title;draw();if(focus)tiles.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    }
    function activate(){if(games[selected]){selectedId=games[selected].id;openGame(games[selected].id);}}
    function keydown(event){
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' ','a','A','b','B'].includes(event.key)){event.preventDefault();event.stopPropagation();}
      if(event.key==='ArrowLeft'||event.key==='ArrowUp')select(selected-1,true);
      else if(event.key==='ArrowRight'||event.key==='ArrowDown')select(selected+1,true);
      else if(['Enter',' ','a','A'].includes(event.key))activate();
      else if(event.key==='b'||event.key==='B')close();
    }
    screen.addEventListener('keydown',keydown);layout();draw();if(games.length)select(selected);
    for(const game of games){const url=assetUrl(game.image);if(!url)continue;const image=new Image();image.onload=()=>{if(alive){images.set(game.id,image);draw();}};image.onerror=()=>{};image.src=url;}
    document.fonts?.ready.then(()=>draw());const clock=setInterval(draw,30000);
    disposeCurrent=()=>{alive=false;clearInterval(clock);screen.removeEventListener('keydown',keydown);};
    return {focus(){(tiles.querySelector('[aria-pressed="true"]')||screen).focus({preventScroll:true});}};
  }
  window.MorjiaConsoleMenu={mount,dispose(){disposeCurrent();disposeCurrent=()=>{};}};
})();
