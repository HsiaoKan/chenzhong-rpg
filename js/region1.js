/* ---------- 地區：晨鐘平原（Lv 1–45） ---------- */
// 由 world.js 的 addRegion() 登記：maps 的 link 是相連的地圖（第一個是往回走的方向），wx/wy 是世界地圖上的位置（0–100、0–56）
addRegion({
 id:'r1',n:'晨鐘平原',lv:[1,45],city:'town',
 d:'晨鐘城周邊的草原、花田、地窖、森林、風車丘陵、礦坑、湖畔、修道院與荒原，新手冒險者的起點。',
 shop:['rp_fire','rp_water','rp_wind','rp_earth'],
 maps:{
  town:{n:'晨鐘城',r:'安全區',town:1,mk:'晨鐘市集',c:['#dfe3d6','#a7ae98'],m:[],link:['meadow','dewfield','cellar'],wx:8,wy:30},
  meadow:{n:'晨鐘草原',el:'地',r:'Lv 1–10',lo:1,c:['#c4e6ae','#6aa955'],m:['hopcap','fluff','sprout','hornbug'],boss:'capking',link:['town','forest'],wx:17,wy:36},
  forest:{n:'青苔森林',el:'風',r:'Lv 8–20',lo:8,ft:'swarm',c:['#8fb581','#2e5a37'],m:['mossfrog','greyfox','sapling','bat'],boss:'treeking',link:['meadow','mine'],wx:24,wy:24},
  mine:{n:'鏽岩礦坑',el:'地',r:'Lv 18–32',lo:18,ft:'elite',c:['#b9a690','#584536'],m:['minerat','rustcrab','golem','salam'],boss:'queen',link:['forest','ash'],wx:33,wy:34},
  ash:{n:'灰燼荒原',r:'Lv 30–45',lo:30,ft:'hazard',c:['#dfae93','#673629'],m:['ashcrow','lavaslime','skel','lizard'],boss:'ashboss',link:['mine','canyon'],wx:40,wy:24},
  dewfield:{n:'晨露花田',el:'水',r:'Lv 3–12',lo:3,ft:'swarm',scene:'meadow',c:['#cfe8d8','#4a8a7a'],m:['dewfrog','lilyplant','puddle','dragonfly'],boss:'frogking',link:['town','windmill'],wx:10,wy:44},
  cellar:{n:'古井地窖',el:'暗',r:'Lv 12–24',lo:12,ft:'elite',scene:'mine',c:['#c8beb0','#3e3430'],m:['cellarrat','candlewisp','webspider','wineslime'],boss:'ratking',link:['town','abbey'],wx:12,wy:15},
  windmill:{n:'風車丘陵',el:'風',r:'Lv 20–34',lo:20,ft:'hazard',scene:'meadow',c:['#ecdfae','#8a7a3a'],m:['scarecrow','crowflock','millsprite','boar'],boss:'millgolem',link:['dewfield','lakeside'],wx:22,wy:48},
  lakeside:{n:'白樺湖畔',el:'水',r:'Lv 24–38',lo:24,ft:'swarm',scene:'marsh',c:['#d8e8ec','#4a7a8a'],m:['lakefrog','birchent','lakefish','lakenymph'],boss:'lakelord',link:['windmill'],wx:34,wy:46},
  abbey:{n:'廢棄修道院',el:'聖',r:'Lv 34–46',lo:34,ft:'elite',scene:'ruins',c:['#e6dcc8','#6a5a48'],m:['abbeymonk','bellbat','gargoyle','choirghost'],boss:'abbot',xp:1.15,link:['cellar'],wx:26,wy:11}
 },
 items:{
  dewdrop:{n:'露珠',t:'mat',price:48,w:1},lilyp:{n:'睡蓮葉',t:'mat',price:65,w:1},
  moldch:{n:'發霉乳酪',t:'mat',price:135,w:1},wax:{n:'燭蠟',t:'mat',price:165,w:1},
  grain:{n:'麥穗',t:'mat',price:240,w:1},millgear:{n:'磨坊齒輪',t:'mat',price:360,w:4},
  thinwing:{n:'薄翅',t:'mat',price:230,w:1},silk:{n:'蛛絲',t:'mat',price:165,w:1},bfeather:{n:'黑羽',t:'mat',price:230,w:1},boarmeat:{n:'野豬肉',t:'mat',price:240,w:2},silverscale:{n:'銀魚鱗',t:'mat',price:300,w:1},stonechip:{n:'石像碎塊',t:'mat',price:500,w:2},
  reed:{n:'湖畔蘆葦',t:'mat',price:285,w:1},birch:{n:'白樺皮',t:'mat',price:330,w:2},
  incense:{n:'聖香',t:'mat',price:400,w:1},relic:{n:'聖徒遺骨',t:'mat',price:500,w:2},
  seal_r1:{n:'平原王印',t:'mat',rare:1,price:3000,w:1},
  // 晨鐘平原首領特有秘寶（低機率掉落，具獨門特效）
  u_cap:{n:'黃金菇王戒',t:'eq',uniq:1,slot:'acc',b:{luk:4},fx:{drop:.12,exp:.1},lv:10,price:12000,w:2},
  u_frog:{n:'晨露蛙神墜',t:'eq',uniq:1,el:'水',slot:'acc',b:{int:4},fx:{spP:.12,spReg:.45,cast:.08},lv:10,price:12000,w:2},
  u_tree:{n:'古樹再生核',t:'eq',uniq:1,el:'地',slot:'acc',b:{vit:4},fx:{regen:.65,hpP:.08,taken:.05},lv:18,price:15000,w:3},
  u_rat:{n:'鼠王疾牙墜',t:'eq',uniq:1,el:'暗',slot:'acc',b:{agi:4,luk:3},fx:{aspd:.08,crit:6,drop:.08},lv:20,price:16000,w:2},
  u_queen:{n:'蟲后棘甲靴',t:'eq',uniq:1,el:'地',slot:'foot',def:12,fx:{reflect:.15,aoeRed:.12,taken:.04},lv:28,price:20000,w:18},
  u_mill:{n:'疾風齒輪靴',t:'eq',uniq:1,el:'風',slot:'foot',def:10,flee:12,fx:{aspd:.1,flee:12,dmg:.06},lv:28,price:20000,w:14},
  u_lake:{n:'白樺聖露墜',t:'eq',uniq:1,el:'水',slot:'acc',b:{int:5,vit:3},fx:{healP:.22,cast:.12,spReg:.25},lv:32,price:22000,w:2},
  u_ash:{n:'龍蜥嗜血戒',t:'eq',uniq:1,el:'火',slot:'acc',b:{str:5,dex:4},fx:{life:.03,eliteDmg:.12,'res火':.15},lv:40,price:26000,w:3},
  u_abbot:{n:'聖殿寬恕念珠',t:'eq',uniq:1,el:'聖',slot:'acc',b:{vit:5,int:5},fx:{healP:.18,resAll:.08,taken:.06},lv:42,price:28000,w:2},
  // 露珠蛙王套裝
  hd17:{n:'露珠帽',t:'eq',el:'水',slot:'head',def:5,b:{int:1},lv:8,price:300,w:6},
  ac27:{n:'露水手環',t:'eq',slot:'acc',b:{int:2,dex:1},lv:8,price:400,w:1},
  lg16:{n:'蛙皮褲',t:'eq',el:'水',slot:'legs',def:6,lv:10,price:350,w:10},
  wd8:{n:'露滴短杖',t:'eq',el:'水',slot:'weapon',hd:1,cls:'mg',atk:5,matk:32,lv:12,price:600,w:20},
  // 地窖鼠王套裝
  sw9:{n:'鼠牙短劍',t:'eq',el:'暗',slot:'weapon',hd:1,cls:'sw',atk:55,lv:20,price:1400,w:50},
  bw15:{n:'地窖短弓',t:'eq',el:'暗',slot:'weapon',hd:2,cls:'ar',atk:58,lv:20,price:1400,w:40},
  hd18:{n:'鼠皮兜帽',t:'eq',slot:'head',def:8,flee:4,lv:20,price:1000,w:8},
  ac28:{n:'鼠王尾戒',t:'eq',el:'暗',slot:'acc',b:{agi:2,luk:2},lv:20,price:1200,w:1},
  // 風車魔像套裝
  swg10:{n:'風車大劍',t:'eq',el:'風',slot:'weapon',hd:2,cls:'sw',atk:92,lv:30,price:3200,w:95},
  ar17:{n:'磨坊主外衣',t:'eq',el:'風',slot:'armor',def:24,flee:8,lv:30,price:2800,w:35},
  lg17:{n:'粉塵護腿',t:'eq',slot:'legs',def:13,lv:30,price:2400,w:30},
  ac29:{n:'風車齒輪',t:'eq',el:'風',slot:'acc',b:{str:2,agi:2},lv:30,price:2600,w:3},
  // 白樺湖之主套裝
  st11:{n:'白樺法杖',t:'eq',el:'水',slot:'weapon',hd:2,cls:'mg',atk:16,matk:122,lv:32,price:3600,w:40},
  bk7:{n:'湖畔詩集',t:'eq',el:'水',slot:'shield',cls:'mg',matk:26,def:8,b:{int:1,vit:2},lv:34,price:3800,w:15},
  hd19:{n:'白樺花冠',t:'eq',slot:'head',def:9,b:{int:2},lv:32,price:2600,w:5},
  ar18:{n:'湖光長袍',t:'eq',el:'水',slot:'armor',def:22,flee:8,lv:34,price:3200,w:25},
  lg19:{n:'白樺布褲',t:'eq',el:'水',slot:'legs',def:14,b:{int:2,vit:1},lv:32,price:2500,w:15},
  // 墮落修道院長套裝
  sh12:{n:'修道院大盾',t:'eq',el:'聖',slot:'shield',cls:'sw',def:18,b:{vit:2},lv:40,price:4800,w:65},
  hd20:{n:'修士兜帽',t:'eq',el:'聖',slot:'head',def:12,b:{vit:1,int:1},lv:40,price:4200,w:10},
  lg18:{n:'聖歌護腿',t:'eq',slot:'legs',def:16,lv:40,price:4000,w:35},
  ac30:{n:'玫瑰念珠',t:'eq',el:'聖',slot:'acc',b:{vit:2,int:2},lv:40,price:4500,w:2}
 },
 sets:[
  {n:'露珠',boss:'frogking',items:['hd17','ac27','lg16','wd8'],fx:{2:{spP:.12,int:3,regen:.2},3:{matkP:.14,healP:.2,spReg:.35,cast:.1}}},
  {n:'鼠王',boss:'ratking',items:['hd18','ac28','ft2','sw9','bw15'],fx:{2:{flee:10,crit:5,agi:3},3:{atkP:.12,critDmg:.2,aspd:.08,drop:.12}}},
  {n:'風車',boss:'millgolem',items:['ar17','lg17','ac29','swg10'],fx:{2:{aspd:.06,flee:10,agi:4},3:{dmg:.14,aspd:.06,eliteDmg:.12,'res風':.2}}},
  {n:'白樺',boss:'lakelord',items:['hd19','ar18','lg19','st11','bk7'],fx:{2:{spP:.1,matkP:.08,healP:.12},3:{matkP:.1,healP:.16,cast:.12,regen:.3,spReg:.35,'res水':.2}}},
  {n:'修道院',boss:'abbot',items:['hd20','lg18','ac30','ft4','sh12'],fx:{2:{def:12,'res暗':.15,vit:4},3:{hpP:.12,healP:.15},4:{taken:.14,resAll:.12,regen:.4,healP:.15}}}
 ],
 mons:{
  // 晨露花田
  dewfrog:{n:'露珠蛙',lv:3,el:'水',sh:'blob',c:'#7ac8a0',d:[['dewdrop',.55],['berry',.08],['hd17',.012]]},
  lilyplant:{n:'睡蓮花',lv:5,el:'水',sh:'plant',c:'#f0b8c8',d:[['lilyp',.5],['red',.04],['lg16',.01]]},
  puddle:{n:'水窪泥',lv:8,el:'水',sh:'blob',c:'#9ac0d8',d:[['dewdrop',.4],['goo',.2],['ac27',.008]]},
  dragonfly:{n:'晨露蜻蜓',lv:10,el:'風',sh:'fly',c:'#6ac0c8',d:[['lilyp',.4],['thinwing',.1],['wd8',.006]]},
  frogking:{n:'露珠蛙王',lv:14,el:'水',sh:'blob',c:'#3a9a70',boss:1,sk:'大跳水',d:[['stone',1,2],['hd17',.65],['ac27',.6],['lg16',.65],['wd8',.5],['coin',.3],['seal_r1',.35],['u_frog',.018]]},
  // 古井地窖
  cellarrat:{n:'地窖老鼠',lv:13,el:'暗',sh:'beast',c:'#7a6a60',ag:1,d:[['moldch',.5],['fur',.2],['hd18',.008],['sw9',.005],['ft2',.006]]},
  candlewisp:{n:'燭火鬼',lv:16,el:'火',sh:'ghost',c:'#f8d890',d:[['wax',.5],['ac28',.006]]},
  webspider:{n:'蛛網蜘蛛',lv:19,el:'地',sh:'bug',c:'#4a4040',ag:1,d:[['silk',.4],['shell',.2],['bw15',.005]]},
  wineslime:{n:'酒桶泥怪',lv:22,el:'水',sh:'blob',c:'#9a3a5a',d:[['moldch',.35],['goo',.2],['bw15',.005]]},
  ratking:{n:'地窖鼠王',lv:26,el:'暗',sh:'beast',c:'#4a3a38',boss:1,sk:'鼠群湧出',d:[['stone',1,3],['sw9',.5],['bw15',.5],['hd18',.65],['ac28',.6],['ft2',.5],['coin',.4],['seal_r1',.38],['u_rat',.018]]},
  // 風車丘陵
  scarecrow:{n:'稻草人',lv:21,el:'地',sh:'human',c:'#c8a860',d:[['grain',.5],['ac29',.006]]},
  crowflock:{n:'黑羽烏鴉',lv:24,el:'風',sh:'fly',c:'#2a2a30',ag:1,d:[['grain',.35],['bfeather',.2],['lg17',.005]]},
  millsprite:{n:'風車精',lv:28,el:'風',sh:'ghost',c:'#d8ecf0',d:[['millgear',.45],['blue',.03],['ar17',.004]]},
  boar:{n:'麥田野豬',lv:31,el:'地',sh:'beast',c:'#7a5a3a',ag:1,d:[['boarmeat',.35],['fur',.3],['swg10',.004]]},
  millgolem:{n:'風車魔像',lv:36,el:'風',sh:'golem',c:'#b8a070',boss:1,sk:'狂風迴轉',d:[['stone',1,3],['swg10',.5],['ar17',.6],['lg17',.65],['ac29',.6],['coin',.5],['seal_r1',.4],['u_mill',.018]]},
  // 白樺湖畔
  lakefrog:{n:'湖蛙',lv:25,el:'水',sh:'blob',c:'#5a9a6a',d:[['reed',.5],['goo',.2],['hd19',.005],['lg19',.005]]},
  birchent:{n:'白樺樹精',lv:28,el:'地',sh:'plant',c:'#e8e4d8',d:[['birch',.5],['twig',.2],['ar18',.004]]},
  lakefish:{n:'銀鱗魚',lv:32,el:'水',sh:'fish',c:'#b8c8d8',ag:1,d:[['silverscale',.55],['st11',.004]]},
  lakenymph:{n:'湖畔水精',lv:35,el:'水',sh:'ghost',c:'#9ad8e8',d:[['reed',.4],['blue',.04],['bk7',.004]]},
  lakelord:{n:'白樺湖之主',lv:40,el:'水',sh:'serpent',c:'#3a6a8a',boss:1,sk:'湖水漩渦',d:[['stone',1,3],['st11',.5],['bk7',.5],['hd19',.6],['ar18',.6],['lg19',.6],['coin',.5],['seal_r1',.42],['u_lake',.018]]},
  // 廢棄修道院
  abbeymonk:{n:'迷途修士',lv:35,el:'聖',sh:'human',c:'#8a7a60',ag:1,d:[['incense',.45],['hd20',.005]]},
  bellbat:{n:'鐘樓蝙蝠',lv:38,el:'暗',sh:'fly',c:'#4a3a4a',ag:1,d:[['wing',.35],['relic',.15],['ac30',.005],['ft4',.004]]},
  gargoyle:{n:'石像鬼',lv:41,el:'地',sh:'golem',c:'#8a8a8a',d:[['stonechip',.4],['ore',.2],['sh12',.004]]},
  choirghost:{n:'聖歌幽靈',lv:44,el:'聖',sh:'ghost',c:'#f0ead0',d:[['incense',.35],['relic',.25],['lg18',.004]]},
  abbot:{n:'墮落修道院長',lv:50,el:'聖',sh:'human',c:'#5a4a3a',boss:1,sk:'墮落聖歌',d:[['stone',1,4],['sh12',.36],['hd20',.42],['lg18',.4],['ac30',.4],['ft4',.38],['coin',.6],['seal_r1',.45],['u_abbot',.018]]},
  hopcap:{n:'跳跳菇',lv:2,el:'地',sh:'mush',c:'#d9734e',d:[['cap',.55],['berry',.08],['hd1',.012]]},
  fluff:{n:'毛球兔',lv:4,el:'無',sh:'beast',c:'#efe9dc',d:[['fur',.5],['berry',.1],['lg1',.012]]},
  sprout:{n:'嫩芽泥怪',lv:6,el:'水',sh:'blob',c:'#62c2a8',d:[['goo',.55],['red',.04],['ac9',.005],['ft1',.012]]},
  hornbug:{n:'角甲蟲',lv:9,el:'地',sh:'bug',c:'#6e5a36',d:[['shell',.45],['ac1',.005],['sh1',.01],['hd2',.004]]},
  capking:{n:'菇菇大王',lv:13,el:'地',sh:'mush',c:'#b8432a',boss:1,sk:'孢子爆發',d:[['stone',1,2],['ac5',.75],['berry',1,5],['swg1',.5],['sh2',.45],['seal_r1',.35],['u_cap',.018]]},
  mossfrog:{n:'苔背蛙',lv:11,el:'水',sh:'blob',c:'#5b8c45',d:[['goo',.4],['moss',.45],['lg2',.006]]},
  greyfox:{n:'灰狐',lv:14,el:'風',sh:'beast',c:'#a29f95',ag:1,d:[['fur',.5],['ac2',.004],['hd2',.006]]},
  sapling:{n:'樹精幼苗',lv:17,el:'地',sh:'golem',c:'#7b6a3a',d:[['twig',.5],['moss',.3],['ac3',.004],['wd1',.004],['hd7',.003]]},
  bat:{n:'林間蝠',lv:19,el:'風',sh:'fly',c:'#4b405e',ag:1,d:[['wing',.5],['ac4',.004],['lg7',.004]]},
  treeking:{n:'古苔樹王',lv:24,el:'地',sh:'golem',c:'#556b2f',boss:1,sk:'纏根重擊',d:[['stone',1,3],['ac6',.7],['coin',.3],['hd7',.55],['lg7',.55],['seal_r1',.38],['u_tree',.018]]},
  minerat:{n:'礦坑鼠',lv:21,el:'地',sh:'beast',c:'#8b7b69',d:[['fur',.3],['ore',.35],['hd3',.004],['ac10',.003]]},
  rustcrab:{n:'鏽甲蟹',lv:25,el:'水',sh:'bug',c:'#b6643c',d:[['shell',.5],['ore',.3],['sh3',.004],['bw5',.003]]},
  golem:{n:'石偶',lv:29,el:'地',sh:'golem',c:'#8e908a',d:[['ore',.55],['ar3',.005],['lg3',.005],['ft3',.005]]},
  salam:{n:'火蜥蜴',lv:32,el:'火',sh:'beast',c:'#e1532d',ag:1,d:[['core',.3],['orange',.05],['swb',.003]]},
  queen:{n:'鐵顎蟲后',lv:36,el:'水',sh:'bug',c:'#8b3a2a',boss:1,sk:'酸液噴吐',d:[['stone',1,3],['ar5',.7],['coin',.4],['lg4',.6],['bk2',.4],['seal_r1',.4],['u_queen',.018]]},
  ashcrow:{n:'灰燼鴉',lv:34,el:'火',sh:'fly',c:'#3d3836',ag:1,d:[['ash',.5],['orange',.04],['hd4',.004]]},
  lavaslime:{n:'熔岩泥怪',lv:38,el:'火',sh:'blob',c:'#e9763b',d:[['core',.45],['goo',.3],['wd2',.003]]},
  skel:{n:'骸骨斥候',lv:42,el:'暗',sh:'golem',c:'#dad3c2',ag:1,d:[['coin',.03],['ar4',.004],['bk2',.003]]},
  lizard:{n:'焦岩巨蜥',lv:45,el:'火',sh:'beast',c:'#7c2f1f',d:[['core',.5],['sw3',.0025],['sh4',.003],['swg2',.002]]},
  ashboss:{n:'灰燼龍蜥',lv:49,el:'火',sh:'beast',c:'#4a1c12',boss:1,sk:'熔岩吐息',d:[['stone',1,4],['ac7',.42],['coin',.5],['ac11',.42],['bw6',.32],['swg2',.32],['seal_r1',.45],['u_ash',.018]]}
 },
 theme:{
  meadow:{seed:101,g:'#e7efe0',tg:'#dbe6d0',ts:'#bccdb0',wa:'#a9b1b5',mts:3,ms:[14,9],cf:.62,river:1,trib:1,lakes:1,rav:2,forests:6,fr:9,fp:.6,rocks:110,tall:45,names:['北嶺岩山','西南峭壁','東崖'],lake:'銀鏡湖',forest:'低語林'},
  forest:{seed:202,g:'#dde9d8',tg:'#d0e0c9',ts:'#adc4a3',wa:'#a7b2b3',mts:2,ms:[10,7],cf:.6,river:1,trib:2,lakes:1,rav:1,forests:16,fr:10,fp:.78,rocks:70,tall:60,names:['苔石丘','老樹崖'],lake:'靜苔潭',forest:'深苔林'},
  mine:{seed:303,g:'#e9e1d5',tg:'#dfd5c6',ts:'#c7baa6',wa:'#a6adb0',mts:9,ms:[15,10],cf:.7,river:0,trib:1,lakes:1,rav:4,forests:0,fr:0,fp:0,rocks:240,tall:15,names:['鏽岩坑道','崩落區','礦脈岩壁','深坑'],lake:'地下水池',forest:''},
  ash:{seed:404,g:'#ece1d9',tg:'#e2d4ca',ts:'#c9b5a8',wa:'#b8a59b',mts:5,ms:[13,9],cf:.64,river:1,trib:0,lakes:2,rav:6,forests:3,fr:6,fp:.35,rocks:190,tall:20,names:['焦岩丘','灰燼峰','熔岩斷壁'],lake:'熔岩池',forest:'枯木林'},
  dewfield:{seed:3101,g:'#e9f2ea',tg:'#ddeadf',ts:'#bcd2c0',wa:'#a2bfc4',mts:1,ms:[9,6],cf:.55,river:1,trib:3,lakes:3,rav:1,forests:4,fr:7,fp:.5,rocks:50,tall:80,names:['晨露坡'],lake:'睡蓮池',forest:'蘆花叢'},
  cellar:{seed:3202,g:'#e4e0da',tg:'#d9d4cc',ts:'#bcb4a8',wa:'#a2a4a6',mts:4,ms:[12,8],cf:.66,river:0,trib:1,lakes:1,rav:2,forests:0,fr:0,fp:0,rocks:120,tall:10,walls:90,names:['酒窖','儲糧室','舊井道'],lake:'地下水窪',forest:''},
  windmill:{seed:3303,g:'#f0ecd8',tg:'#e8e2c8',ts:'#cfc7a4',wa:'#a8b6b4',mts:2,ms:[12,7],cf:.58,river:1,trib:1,lakes:1,rav:1,forests:3,fr:6,fp:.45,rocks:60,tall:120,names:['風車丘','穀倉坡'],lake:'灌溉池',forest:'防風林'},
  lakeside:{seed:3404,g:'#e6eef0',tg:'#dae5e8',ts:'#bbcdd2',wa:'#98b8c4',mts:2,ms:[10,7],cf:.58,river:1,trib:2,lakes:5,rav:1,forests:8,fr:8,fp:.6,rocks:60,tall:50,names:['白樺岬','湖心島'],lake:'白樺湖',forest:'白樺林'},
  abbey:{seed:3505,g:'#ece8e0',tg:'#e2ddd2',ts:'#c8c0ae',wa:'#a8aeb4',mts:3,ms:[12,8],cf:.6,river:0,trib:1,lakes:1,rav:2,forests:3,fr:6,fp:.45,rocks:100,tall:30,walls:60,names:['修道院主殿','鐘樓','迴廊庭院'],lake:'聖水池',forest:'墓園松林'}
 }
});
