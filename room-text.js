/* セリフは一文ずつ、最大2行で文字送りする。空行でも区切りを指定できる。 */
(() => {
  const message=document.querySelector('#message'),announcement=document.querySelector('#message-announcement'),dialogue=document.querySelector('#room-dialogue'),nextMark=document.querySelector('#message-next'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ja',{granularity:'grapheme'}):null,speed=32,measure=document.createElement('canvas').getContext('2d');
  const split=value=>segmenter?Array.from(segmenter.segment(value),item=>item.segment):Array.from(value);
  let frame=0,source=[],full='',letters=[],shown=0,elapsed=0,last=0,typing=false,paged=false,instant=false,speaker='',offset=0,nextOffset=0,pageNumber=1,hasAction=false,resizeFrame=0;
  function indicator(){if(nextMark)nextMark.hidden=typing||!paged||!(nextOffset<source.length||hasAction);dialogue.dataset.hasNext=String(nextOffset<source.length);}
  function mark(value){typing=value;dialogue.dataset.typing=String(value);indicator();}
  function cancel(){cancelAnimationFrame(frame);frame=0;source=[];paged=false;hasAction=false;nextOffset=0;pageNumber=1;mark(false);dialogue.dataset.paged='false';announcement.textContent='';}
  function finish(){if(!typing)return false;cancelAnimationFrame(frame);frame=0;message.textContent=full;mark(false);return true;}
  function sentenceAt(start){
    let end=source.length,next=end;
    for(let i=start;i<source.length;i++){
      if(source[i]==='\n'&&source[i+1]==='\n'){end=i;next=i+2;break;}
      if(/[。！？!?]/.test(source[i])||(source[i]==='…'&&(source[i+1]==='\n'||i===source.length-1))){
        end=i+1;while(end<source.length&&/[。！？!?…」』）)]/.test(source[end]))end++;next=end;break;
      }
    }
    while(source[next]==='\n')next++;
    return {end,next};
  }
  function pageAt(start){
    const style=getComputedStyle(message);measure.font=style.font;
    const width=Math.max(24,Math.floor(message.getBoundingClientRect().width||document.querySelector('#screen-wrap').clientWidth-100)-2),spacing=parseFloat(style.letterSpacing)||0;
    const fits=value=>measure.measureText(value).width+Math.max(0,split(value).length-1)*spacing<=width;
    const sentence=sentenceAt(start),lines=[''];let i=start;
    while(i<sentence.end){
      const letter=source[i],line=lines.length-1;
      if(letter==='\n'){i++;if(lines.length===2)break;lines.push('');continue;}
      if(lines[line]&&!fits(lines[line]+letter)){
        const parts=split(lines[line]);let boundary=-1;for(let p=parts.length-1;p>0;p--)if(parts[p]===' '||parts[p]==='　'){boundary=p;break;}
        if(boundary>0){i-=parts.length-boundary-1;lines[line]=parts.slice(0,boundary+1).join('');}
        if(lines.length===2)break;lines.push('');continue;
      }
      lines[lines.length-1]+=letter;i++;
    }
    return {text:lines.join('\n').replace(/\n$/,''),next:i>=sentence.end?sentence.next:i};
  }
  function tick(now){
    elapsed+=Math.min(80,Math.max(0,now-last));last=now;const next=Math.min(letters.length,1+Math.floor(elapsed/speed));
    if(next!==shown){shown=next;message.textContent=letters.slice(0,shown).join('');}
    if(shown>=letters.length){frame=0;mark(false);}else frame=requestAnimationFrame(tick);
  }
  function renderPage(reveal=false){
    cancelAnimationFrame(frame);frame=0;
    const page=paged?pageAt(offset):{text:source.join(''),next:source.length};full=page.text;nextOffset=page.next;letters=split(full);shown=0;elapsed=0;last=performance.now();dialogue.dataset.page=String(pageNumber);
    // 読み上げには今のページを一度だけ渡し、毎文字の通知を避ける。
    announcement.textContent=full?(speaker?speaker+'：':'')+full:'';
    if(reveal||instant||motion.matches||letters.length<=1){message.textContent=full;mark(false);return;}
    shown=1;message.textContent=letters[0];mark(true);frame=requestAnimationFrame(tick);
  }
  function show(value,options={}){
    cancel();source=split(String(value??'').replace(/\r\n?/g,'\n'));speaker=options.speaker||'';instant=!!options.instant;paged=options.paginate!==false&&!instant;hasAction=!!options.hasAction;offset=0;pageNumber=1;
    while(source[offset]==='\n')offset++;
    dialogue.dataset.paged=String(paged);renderPage();
  }
  function advance(){
    if(finish())return true;
    if(paged&&nextOffset<source.length){offset=nextOffset;pageNumber++;renderPage();dialogue.querySelector('.dialogue-body').scrollTop=0;return true;}
    return false;
  }
  function reflow(){if(paged&&!dialogue.hidden)renderPage(true);}
  window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(reflow);});
  document.fonts?.ready.then(reflow);motion.addEventListener?.('change',()=>{if(motion.matches)finish();});
  window.MorjiaRoomText={show,finish,advance,cancel,get typing(){return typing;},get hasNext(){return paged&&nextOffset<source.length;}};
})();
