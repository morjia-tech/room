/* 外の見た目と、家・橋・旅の扉の場所。座標は320×320の地図上。 */
window.MORJIA_FIELD={
  enabled:true,size:320,background:'assets/field-v1/map.png',speed:62,catWidth:30,
  spawn:[210,247],
  // 距離は地図上のピクセル数。家・旅の扉・橋の近くでは遭遇しません。
  encounters:{enabled:true,firstDistance:72,minDistance:150,maxDistance:220,safeRadius:30,
    player:{hp:24,damage:[5,8]},
    enemy:{name:'モルジアスライム',image:'assets/enemies/morjia-slime-blue-v1.png',hp:14,damage:[2,4]}},
  home:{rect:[189,186,245,226],door:[210,230],trigger:[205,227,215,232]},
  bridge:[108,78,137,87],
  portal:{center:[60,76],width:24,approach:[60,79],url:'https://morjia-tech.github.io/top/',
    transition:{effect:'wave',warp:1600,black:250},
    message:'たびの　とびらだ。\n\nこのさきは　じゅんびちゅう。'},
  // 森は見本と同じタイルのまとまり単位で通行を止める。
  forests:[
    [0,0,155,22],[198,0,243,22],[286,0,320,22],
    [27,22,133,45],[175,22,243,45],[308,22,320,67],
    [154,44,264,67],[198,66,286,90],[220,88,286,112],[242,110,286,134],
    [0,179,50,224],[27,224,91,247],
    [242,267,286,290],[198,289,264,312],[176,311,244,320]
  ],
  mountains:[[286,111],[320,111],[320,320],[243,320],[264,297],[286,274]]
};
