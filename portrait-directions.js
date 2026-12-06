(() => {
  const portrait=window.MorjiaPortrait,art=window.MorjiaAdventureArt,grid=document.querySelector('#direction-grid'),frame=document.querySelector('#direction-frame').getContext('2d');
  let selected='front';
  function render(){
    art.rect(frame,'#1a4fbc',0,0,128,104);
    for(let y=8;y<104;y+=24){art.rect(frame,'#123985',0,y,128,10);art.rect(frame,'#75a8ed',0,y,128,2);}
    art.frame(frame,26,15,true);portrait.draw(frame,44,23,1,selected);art.text(frame,'MORJIA',64,92,'#fff1a6',10,'center');
  }
  function select(id){
    selected=id;const direction=portrait.directions.find(d=>d.id===id);
    document.querySelector('#direction-caption').textContent=direction.label;
    const file=id==='front'?'morjia-face.png':`morjia-face-${id}.png`,download=document.querySelector('#direction-download');download.href='assets/'+file;download.download=file;
    grid.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.direction===id)));render();
  }
  for(const direction of portrait.directions){
    const button=document.createElement('button');button.type='button';button.className='direction-button';button.dataset.direction=direction.id;button.setAttribute('aria-label',direction.label+'を見る顔');
    const canvas=document.createElement('canvas');canvas.width=40;canvas.height=40;canvas.setAttribute('aria-hidden','true');portrait.draw(canvas.getContext('2d'),0,0,1,direction.id);
    const label=document.createElement('span');label.textContent=direction.label;button.append(canvas,label);button.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')select(direction.id);});button.addEventListener('focus',()=>select(direction.id));button.addEventListener('click',()=>select(direction.id));grid.append(button);
  }
  grid.addEventListener('keydown',event=>{
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];if(!delta)return;event.preventDefault();
    const current=portrait.directions.find(d=>d.id===event.target.closest('button')?.dataset.direction)||portrait.directions.find(d=>d.id===selected),col=(current.col+delta[0]+3)%3,row=(current.row+delta[1]+3)%3;
    const next=portrait.directions.find(d=>d.col===col&&d.row===row);select(next.id);grid.querySelector(`[data-direction="${next.id}"]`).focus({preventScroll:true});
  });
  select('front');document.fonts.ready.then(render);
})();
