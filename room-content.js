'use strict';
(() => {
  let content=structuredClone(window.MORJIA_DEFAULT_CONTENT);
  const complete=value=>({...value,objects:{...window.MORJIA_DEFAULT_CONTENT.objects,...value.objects}});
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function url(value,image=false){
    if(!value)return '';
    if(image&&/^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z0-9+/=\s]+$/.test(value))return value;
    if(image&&/^\/?(?:assets|media)\/[a-zA-Z0-9_./-]+$/.test(value)&&!value.includes('..'))return value;
    try{const parsed=new URL(value,document.baseURI);if(['https:','http:'].includes(parsed.protocol)&&!parsed.username&&!parsed.password)return parsed.href;}catch{}return '';
  }
  const paragraph=text=>`<p class="content-text">${escape(text)}</p>`;
  const image=item=>url(item.image,true)?`<img class="game-screenshot" src="${escape(url(item.image,true))}" alt="${escape(item.title)}" loading="lazy">`:'';
  const link=(href,label)=>url(href)?`<a class="room-link" href="${escape(url(href))}" target="_blank" rel="noopener noreferrer"><span>${escape(label)}</span><span>↗</span></a>`:'';
  const back=page=>`<button class="room-link" data-page="${page}"><span>もどる</span><span>◀</span></button>`;
  const article=(kicker,title,body)=>`<article class="panel-body"><p class="panel-kicker">${kicker}</p><h2 id="panel-title">${escape(title)}</h2>${body}</article>`;
  function render(page){
    if(page==='console'){
      const cards=content.games.filter(g=>g.visible).map(game=>`<button class="game-card" data-page="game:${escape(game.id)}">${url(game.image,true)?`<img src="${escape(url(game.image,true))}" alt="${escape(game.title)}" loading="lazy">`:''}<div class="game-card-copy"><strong>${escape(game.title)}　▶</strong>${paragraph(game.tagline)}</div></button>`).join('');
      return article('GAME SELECT',content.pages.console.title,paragraph(content.pages.console.body)+cards);
    }
    if(page==='bookshelf')return article('BOOKSHELF',content.pages.bookshelf.title,paragraph(content.pages.bookshelf.body)+`<div class="panel-links">${content.articles.filter(a=>a.visible).map(a=>`<button class="room-link" data-page="article:${escape(a.id)}"><span>${escape(a.title)}</span><span>▶</span></button>`).join('')}<button class="room-link" data-page="notes"><span>${escape(content.pages.notes.title)}</span><span>▶</span></button></div>`);
    if(page==='notes')return article('WORKROOM NOTES',content.pages.notes.title,paragraph(content.pages.notes.body)+content.notes.filter(n=>n.visible).map(n=>`<section class="note-entry"><h3>${escape(n.title)}</h3>${image(n)}${paragraph(n.body)}${link(n.url,'くわしく見る')}</section>`).join(''));
    if(page.startsWith('game:')){
      const game=content.games.find(g=>g.id===page.slice(5)&&g.visible);if(!game)return '';
      const launch=game.url||(game.id==='qbeam'?window.MORJIA_ROOM_LINKS?.qbeam:'');
      return article('GAME / '+escape(game.title),game.title,paragraph(game.tagline)+image(game)+paragraph(game.description)+`<div class="panel-links">${link(launch,'あそぶ / ゲームページへ')}${back('console')}</div>`);
    }
    if(page.startsWith('article:')){
      const entry=content.articles.find(a=>a.id===page.slice(8)&&a.visible);if(!entry)return '';
      return article('MORJIA BOOKS',entry.title,image(entry)+paragraph(entry.body)+`<div class="panel-links">${link(entry.url,'くわしく見る')}${back('bookshelf')}</div>`);
    }
    return '';
  }
  function reading(page){
    if(page==='bookshelf')return {title:content.pages.bookshelf.title,text:content.pages.bookshelf.body,choices:[...content.articles.filter(a=>a.visible).map(a=>({label:a.title,page:'article:'+a.id})),...(content.notes.some(n=>n.visible)?[{label:content.pages.notes.title,page:'notes'}]:[])]};
    if(page==='notes')return {title:content.pages.notes.title,text:content.pages.notes.body,choices:content.notes.filter(n=>n.visible).map(n=>({label:n.title,page:'note:'+n.id})),back:'bookshelf'};
    const articlePage=page.startsWith('article:'),notePage=page.startsWith('note:');
    if(!articlePage&&!notePage)return null;
    const entry=(articlePage?content.articles:content.notes).find(item=>item.id===page.slice(page.indexOf(':')+1)&&item.visible);
    if(!entry)return null;
    return {title:entry.title,text:entry.body,image:url(entry.image,true),url:url(entry.url),back:articlePage?'bookshelf':'notes'};
  }
  async function load(){
    const preview=new URLSearchParams(location.search).get('draft')==='1';
    if(window.MorjiaRoomCloud?.preview){content=complete(await window.MorjiaRoomCloud.load());window.MorjiaRoomCloud.apply(content);return content;}
    try{
      const response=await fetch(window.MORJIA_RUNTIME?.mode==='static'?'site-data.json':preview?'/api/admin/state':'/api/content',{cache:'no-store'});
      if(!response.ok)throw Error('Content unavailable');
      const result=await response.json();content=complete(preview&&window.MORJIA_RUNTIME?.mode!=='static'?result.draft:result.content);
    }catch(error){if(preview)throw error;}
    if(window.MORJIA_RUNTIME?.mode==='static'&&window.MorjiaRoomCloud){try{content=complete(await window.MorjiaRoomCloud.load());}catch{}if(content.settings)window.MorjiaRoomCloud.apply(content);}
    return content;
  }
  window.MorjiaContent={get data(){return content;},load,render,reading};
  if(new URLSearchParams(location.search).get('draft')==='1')window.addEventListener('message',event=>{
    if(window.parent===window||event.source!==window.parent||event.origin!==location.origin||event.data?.type!=='morjia-preview')return;
    if(event.data.content?.version!==1)return;
    content=complete(event.data.content);window.dispatchEvent(new Event('morjia-content-change'));
  });
})();
