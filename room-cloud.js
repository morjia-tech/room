/* 公開した内容だけを取得。書き込み・管理者セッションは扱いません。 */
(() => {
  'use strict';
  const cfg={url:'https://urfpvbuechlobeuxyicb.supabase.co',publishableKey:'sb_publishable_G3hsJn7cnh-MbqrR6V09qA_uxe-aaHS'};
  const schema=window.MorjiaManagerSchema,preview=new URLSearchParams(location.search).get('manager-preview')==='1'&&parent!==window;
  async function load(){
    if(preview)return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{removeEventListener('message',receive);reject(Error('Preview unavailable'));},10000);
      function receive(event){if(event.source!==parent||event.origin!==location.origin||event.data?.type!=='morjia-manager-content'||event.data.target!=='room')return;try{schema.validate('room',event.data.content);clearTimeout(timer);removeEventListener('message',receive);resolve(event.data.content);}catch{}}
      addEventListener('message',receive);parent.postMessage({type:'morjia-manager-ready',target:'room'},location.origin);
    });
    const response=await fetch(cfg.url+'/rest/v1/morjia_room_content?id=eq.main&select=content,revision',{headers:{apikey:cfg.publishableKey},cache:'no-store',signal:AbortSignal.timeout(3500)});
    if(!response.ok)throw Error('Cloud unavailable');const rows=await response.json();if(!rows[0]?.content)throw Error('Cloud not configured');schema.validate('room',rows[0].content);return rows[0].content;
  }
  function apply(value){
    const s=schema.room(value).settings,f=window.MORJIA_FIELD,b=s.battle;
    if(f){Object.assign(f.encounters,{enabled:b.enabled,firstDistance:b.firstDistance,minDistance:b.minDistance,maxDistance:b.maxDistance});Object.assign(f.encounters.player,{hp:b.playerHp,damage:[b.playerDamageMin,b.playerDamageMax]});Object.assign(f.encounters.enemy,{name:b.enemyName,hp:b.enemyHp,damage:[b.enemyDamageMin,b.enemyDamageMax],image:b.enemyImage});f.portal.url=s.portal.url;}
    if(window.MORJIA_ADVENTURES)window.MORJIA_ADVENTURES.stages=structuredClone(s.computer.stages);
    window.MorjiaFieldBattle?.configure(b.enemyImage);window.MorjiaBattleBackground?.configure(b.background);window.MorjiaRoomSound?.configure(s.sound);
  }
  window.MorjiaRoomCloud={load,apply,preview};
})();
