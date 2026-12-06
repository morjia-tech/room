/* 試作の入口。名前・説明・行き先はここにまとめます。 */
window.MORJIA_ADVENTURES={
  enabled:true,
  showText:false,
  worldEnabled:false,
  stages:[
    {id:'games',name:'GAME LAB',title:'ゲームけんきゅうじょ',kind:'empty',color:'#69d7ff',page:'console',description:'つくったゲームと、つくっているゲーム。\nあたらしい あそびを さがしにいこう。'},
    {id:'art',name:'ART GARDEN',title:'いろの アトリエ',kind:'empty',color:'#9ae473',description:'えのぐと スケッチが ねむるばしょ。\nきょうは どんな いろにしよう。'},
    {id:'sound',name:'SOUND BASE',title:'おとの ひみつきち',kind:'empty',color:'#ffb476',description:'ちいさな おとが あつまるばしょ。\nまだ だれも しらない メロディ。'},
    {id:'tools',name:'TOOL WORKS',title:'どうぐの こうじょう',kind:'empty',color:'#d9b2ff',description:'ひらめきを かたちにする どうぐたち。\nこうじょうは いま ひとやすみ。'},
    {id:'room',name:'MORJIA',title:'モルジアのへや',kind:'cat',color:'#fff0b8',home:true,description:'いつもの へやへ もどろう。\nつづきは のんびり かんがえよう。'},
    {id:'notes',name:'NOTE ARCHIVE',title:'せいさくノート',kind:'empty',color:'#82e3df',page:'notes',description:'おもいついたこと、ためしてみたこと。\nつくりかけの アイデアを のぞいてみよう。'},
    {id:'books',name:'BOOK LIBRARY',title:'モルジアの ほんだな',kind:'empty',color:'#f5d479',page:'bookshelf',description:'おしらせや、モルジアのこと。\nきになる ほんを ひらいてみよう。'},
    {id:'world',name:'LITTLE WORLD',title:'ちいさな たびのとびら',kind:'empty',color:'#95c4ff',world:true,description:'へやの そとには なにがある？\nなかまたちと ちいさな たびへ。'},
    {id:'moon',name:'MOON ROOM',title:'つきの まちあいしつ',kind:'empty',color:'#c5a9f4',description:'よるだけ ひかる しずかなばしょ。\nあたらしい せかいを ゆめにみる。'}
  ]
};
