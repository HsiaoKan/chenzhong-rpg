/* ---------- 地區：潮鐘海岸（Lv 40–80） ---------- */
// 由 world.js 的 addRegion() 登記：maps 的 link 是相連的地圖（第一個是往回走的方向），wx/wy 是世界地圖上的位置
// 等級段與屬性：40–55 海灘（水）、赤砂（火）、峽谷（水）／50–66 海崖（風）、火山（火）／58–80 沉船灣（暗）、遺跡（暗）、珊瑚洞窟（水）、燈塔聖堂（聖）
addRegion({
 id:'r2',n:'潮鐘海岸',lv:[40,80],city:'port',
 d:'港城潮鐘港一帶的海灘、赤砂丘陵、火山、海崖、沉船灣、珊瑚洞窟與古代遺跡。同一個等級段有好幾張屬性不同的獵場可以挑。',
 shop:['elixir','mana2','rp_fire','rp_water','rp_wind','rp_earth','fd_meat','fd_soup'],
 maps:{
  port:{n:'潮鐘港',r:'安全區',town:1,mk:'潮鐘市集',bld:{guild:'港務所',inn:'海鷗旅店'},deco:'sea',c:['#d6e4ea','#7f9eae'],m:[],link:['canyon','beach','cliffs','wreck'],wx:74,wy:38},
  beach:{n:'潮汐海灘',el:'水',r:'Lv 40–52',lo:40,ft:'elite',scene:'sea',c:['#e8e2c8','#5f9fb0'],m:['tidecrab','kelpie','sandflea','foamslime'],boss:'clawking',link:['port','dunes'],wx:64,wy:48},
  dunes:{n:'赤砂丘陵',el:'火',r:'Lv 42–55',lo:42,ft:'hazard',scene:'dune',c:['#ecc79a','#9a4a2a'],m:['sandlizard','dustdevil','cactus','scarab'],boss:'sandking',link:['beach','volcano'],wx:54,wy:40},
  canyon:{n:'霜牙峽谷',el:'水',r:'Lv 45–60',lo:45,ft:'swarm',c:['#ddeff7','#7ba6bd'],m:['snowwolf','icewisp','bear','wyvern'],boss:'wolfking',link:['ash','ruins','port'],wx:59,wy:20},
  cliffs:{n:'鳴風海崖',el:'風',r:'Lv 50–64',lo:50,ft:'swarm',scene:'storm',c:['#cfe0e6','#4b6f80'],m:['gull','cliffcrab','seawisp','harpy'],boss:'galeeagle',link:['port','lighthouse'],wx:72,wy:22},
  volcano:{n:'熔爐火山',el:'火',r:'Lv 52–66',lo:52,ft:'elite',scene:'ash',c:['#d9a088','#4a2420'],m:['magmablob','obsgolem','firesnake','forgeimp'],boss:'forgelord',xp:1.15,link:['dunes'],wx:56,wy:29},
  wreck:{n:'沉船灣',el:'暗',r:'Lv 58–72',lo:58,ft:'hazard',scene:'mast',c:['#b9c0c0','#2d3a40'],m:['drowned','shadeeel','wraith','barnacle'],boss:'ghostcap',link:['port','coral'],wx:82,wy:48},
  ruins:{n:'星墜遺跡',el:'暗',r:'Lv 60–80',lo:60,ft:'elite',c:['#3c3a5c','#1e1d33'],m:['guard','dustwisp','scorp','knight'],boss:'colossus',xp:1.12,link:['canyon','marsh'],wx:82,wy:13},
  coral:{n:'珊瑚洞窟',el:'水',r:'Lv 62–76',lo:62,ft:'swarm',scene:'sea',c:['#bfe3e8','#2f6f8a'],m:['coralfish','anemone','caveserp','coralgolem'],boss:'siren',link:['wreck'],wx:92,wy:38},
  lighthouse:{n:'燈塔聖堂',el:'聖',r:'Lv 68–80',lo:68,ft:'hazard',scene:'ruins',c:['#f0e6cc','#8a7440'],m:['lampwisp','lampmonk','holygull','dawnguard'],boss:'keeper',link:['cliffs','coral'],wx:86,wy:24}
 },
 items:{
  seapearl:{n:'海灘珍珠',t:'mat',price:470,w:1},elytra:{n:'聖甲蟲翅鞘',t:'mat',price:540,w:1},eelskin:{n:'暗影鰻皮',t:'mat',price:615,w:1},serpscale:{n:'海蛇鱗',t:'mat',price:500,w:1},wfeather:{n:'白羽',t:'mat',price:520,w:1},
  kelp:{n:'海藻',t:'mat',price:395,w:1},
  sand:{n:'赤砂',t:'mat',price:450,w:2},scale:{n:'沙蜥鱗',t:'mat',price:540,w:1},
  galeplume:{n:'鳴風羽',t:'mat',price:460,w:1},brine:{n:'海鹽結晶',t:'mat',price:420,w:2},
  ember:{n:'熔爐火晶',t:'mat',price:610,w:2},obsid:{n:'黑曜石',t:'mat',price:640,w:4},
  rotwood:{n:'朽船板',t:'mat',price:505,w:4},soulf:{n:'怨靈火',t:'mat',price:615,w:1},
  coral:{n:'紅珊瑚',t:'mat',price:460,w:2},nacre:{n:'珍珠母',t:'mat',price:500,w:1},
  lumen:{n:'燈芯晶',t:'mat',price:520,w:1},holyoil:{n:'聖油',t:'mat',price:540,w:2},
  seal_r2:{n:'海岸王印',t:'mat',rare:1,price:6000,w:1},
  // 潮鐘海岸首領特有秘寶（低機率掉落，具獨門特效）
  u_claw:{n:'霸鉗鐵壁戒',t:'eq',uniq:1,el:'水',slot:'acc',b:{vit:6},fx:{def:25,hpP:.1,reflect:.1},lv:48,price:32000,w:3},
  u_sand:{n:'赤砂毒刺戒',t:'eq',uniq:1,el:'火',slot:'acc',b:{str:5,dex:5,luk:4},fx:{crit:8,critDmg:.22,dmg:.06},lv:50,price:34000,w:2},
  u_wolf:{n:'霜狼狩魂靴',t:'eq',uniq:1,el:'水',slot:'foot',def:16,flee:10,fx:{critDmg:.22,aspd:.08,eliteDmg:.1},lv:55,price:38000,w:16},
  u_gale:{n:'颶風翔翼靴',t:'eq',uniq:1,el:'風',slot:'foot',def:14,flee:18,fx:{aspd:.12,flee:20,hit:15},lv:58,price:40000,w:12},
  u_forge:{n:'熔核秘火戒',t:'eq',uniq:1,el:'火',slot:'acc',b:{int:6,str:5},fx:{matkP:.14,atkP:.1,eliteDmg:.12,'res火':.15},lv:62,price:42000,w:3},
  u_ghost:{n:'幽靈黃金羅盤',t:'eq',uniq:1,el:'暗',slot:'acc',b:{luk:8,dex:5},fx:{drop:.18,exp:.12,crit:6},lv:66,price:45000,w:3},
  u_siren:{n:'海妖詠嘆冠',t:'eq',uniq:1,el:'水',slot:'head',def:22,b:{int:6,dex:4},fx:{cast:.16,spP:.15,healP:.2,spReg:.35},lv:70,price:48000,w:14},
  u_colos:{n:'墜星庇護核',t:'eq',uniq:1,el:'地',slot:'acc',b:{vit:6,str:4,int:4},fx:{taken:.1,aoeRed:.14,hpP:.12},lv:72,price:50000,w:4},
  u_keep:{n:'永明燈芯墜',t:'eq',uniq:1,el:'聖',slot:'acc',b:{int:6,vit:5},fx:{resAll:.12,healP:.16,dmg:.1,'res暗':.15},lv:74,price:52000,w:3},
  // 巨鉗蟹王套裝
  hd10:{n:'潮鉗盔',t:'eq',el:'水',slot:'head',def:15,b:{vit:2},lv:48,price:6500,w:25},
  sh9:{n:'蟹殼盾',t:'eq',el:'水',slot:'shield',cls:'sw',def:26,lv:50,price:8000,w:70},
  ar19:{n:'潮汐鱗甲',t:'eq',el:'水',slot:'armor',def:42,b:{vit:3},lv:50,price:7500,w:65},
  lg10:{n:'潮汐護腿',t:'eq',slot:'legs',def:19,b:{vit:2},lv:50,price:7000,w:30},
  ac17:{n:'珍珠項鍊',t:'eq',slot:'acc',b:{int:3,luk:3},lv:48,price:6500,w:2},
  // 赤砂蠍王套裝
  swg6:{n:'赤砂巨劍',t:'eq',el:'火',slot:'weapon',hd:2,cls:'sw',atk:150,lv:52,price:9000,w:110},
  bw10:{n:'沙暴長弓',t:'eq',el:'風',slot:'weapon',hd:2,cls:'ar',atk:145,lv:52,price:9000,w:60},
  hd21:{n:'赤砂頭巾',t:'eq',el:'火',slot:'head',def:16,flee:6,b:{dex:2},lv:52,price:7200,w:10},
  ar11:{n:'沙行者斗篷',t:'eq',slot:'armor',def:40,flee:18,lv:52,price:8500,w:30},
  ft10:{n:'沙行長靴',t:'eq',el:'火',slot:'foot',def:12,flee:6,b:{agi:2},lv:52,price:6800,w:12},
  ac18:{n:'蠍尾耳環',t:'eq',el:'火',slot:'acc',b:{str:3,dex:3},lv:52,price:7500,w:2},
  // 風翼海鷹套裝
  bw11:{n:'風翼長弓',t:'eq',el:'風',slot:'weapon',hd:2,cls:'ar',atk:180,lv:60,price:12500,w:60},
  wd5:{n:'風語魔杖',t:'eq',el:'風',slot:'weapon',hd:1,cls:'mg',atk:15,matk:152,lv:60,price:12000,w:25},
  hd22:{n:'風翼羽冠',t:'eq',el:'風',slot:'head',def:18,flee:8,b:{agi:3},lv:60,price:10000,w:12},
  ar20:{n:'鳴風披風',t:'eq',el:'風',slot:'armor',def:46,flee:16,b:{dex:2},lv:60,price:11500,w:26},
  lg11:{n:'風羽護腿',t:'eq',el:'風',slot:'legs',def:20,flee:10,lv:60,price:10000,w:20},
  ac19:{n:'鳴風耳墜',t:'eq',el:'風',slot:'acc',b:{agi:4,dex:3},lv:60,price:10000,w:2},
  // 熔爐惡魔套裝
  st7:{n:'熔核法杖',t:'eq',el:'火',slot:'weapon',hd:2,cls:'mg',atk:22,matk:225,lv:62,price:13000,w:55},
  bk5:{n:'炎紋魔典',t:'eq',el:'火',slot:'shield',cls:'mg',matk:48,def:14,b:{int:2,vit:2},lv:64,price:13000,w:20},
  hd11:{n:'熔爐頭盔',t:'eq',el:'火',slot:'head',def:19,lv:62,price:10500,w:35},
  ar12:{n:'黑曜鎧',t:'eq',slot:'armor',def:56,lv:64,price:12500,w:100},
  lg20:{n:'熔岩護腿',t:'eq',el:'火',slot:'legs',def:23,b:{vit:3},lv:62,price:11000,w:38},
  ac31:{n:'熔爐火戒',t:'eq',el:'火',slot:'acc',b:{str:4,int:4},lv:64,price:12000,w:2},
  // 幽靈船長套裝
  sw7:{n:'亡潮彎刀',t:'eq',el:'暗',slot:'weapon',hd:1,cls:'sw',atk:185,lv:68,price:15000,w:85},
  hd12:{n:'船長寬邊帽',t:'eq',slot:'head',def:18,b:{luk:3},lv:68,price:12000,w:15},
  ar13:{n:'亡潮大衣',t:'eq',el:'暗',slot:'armor',def:50,flee:14,lv:70,price:14000,w:40},
  ft11:{n:'船長長靴',t:'eq',el:'暗',slot:'foot',def:16,flee:8,b:{luk:3},lv:68,price:12500,w:18},
  ac20:{n:'怨靈羅盤',t:'eq',el:'暗',slot:'acc',b:{int:3,dex:4},lv:70,price:13000,w:3},
  // 珊瑚海妖套裝
  st8:{n:'珊瑚權杖',t:'eq',el:'水',slot:'weapon',hd:2,cls:'mg',atk:25,matk:265,lv:72,price:17000,w:50},
  sh10:{n:'珊瑚巨盾',t:'eq',el:'水',slot:'shield',cls:'sw',def:34,lv:74,price:16000,w:80},
  hd23:{n:'珊瑚冠飾',t:'eq',el:'水',slot:'head',def:21,b:{int:3,vit:2},lv:72,price:14000,w:15},
  ar21:{n:'海妖織袍',t:'eq',el:'水',slot:'armor',def:54,flee:12,b:{int:3},lv:74,price:15500,w:32},
  lg12:{n:'海妖鱗甲護腿',t:'eq',slot:'legs',def:25,lv:72,price:13000,w:40},
  ac21:{n:'珍珠母戒',t:'eq',slot:'acc',b:{vit:4,int:4},lv:72,price:14000,w:2},
  // 燈塔守護者套裝
  swg7:{n:'晨光巨劍',t:'eq',el:'聖',slot:'weapon',hd:2,cls:'sw',atk:230,lv:78,price:19000,w:120},
  bw12:{n:'晨光長弓',t:'eq',el:'聖',slot:'weapon',hd:2,cls:'ar',atk:228,lv:78,price:19000,w:65},
  hd13:{n:'燈塔聖冠',t:'eq',el:'聖',slot:'head',def:22,b:{int:3},lv:78,price:15000,w:25},
  ar22:{n:'晨光聖袍',t:'eq',el:'聖',slot:'armor',def:60,b:{vit:3,int:2},lv:78,price:17500,w:50},
  lg21:{n:'燈塔護腿',t:'eq',el:'聖',slot:'legs',def:27,b:{vit:2},lv:76,price:15000,w:35},
  ac22:{n:'燈芯護符',t:'eq',el:'聖',slot:'acc',b:{vit:4,luk:4},lv:76,price:15000,w:3}
 },
 sets:[
  {n:'潮鉗',boss:'clawking',items:['hd10','ar19','lg10','ac17','sh9'],fx:{2:{def:14,hpP:.08},3:{taken:.08,vit:5},4:{hpP:.12,taken:.08,reflect:.1,regen:.4,'res水':.25}}},
  {n:'赤砂',boss:'sandking',items:['hd21','ar11','ft10','ac18','swg6','bw10'],fx:{2:{crit:6,atkP:.08},3:{critDmg:.18,aspd:.06},4:{dmg:.2,eliteDmg:.18,life:.02,'res火':.25}}},
  {n:'風翼',boss:'galeeagle',items:['hd22','ar20','lg11','ac19','bw11','wd5'],fx:{2:{flee:14,aspd:.06},3:{crit:7,hit:15,cast:.08},4:{dmg:.18,aspd:.08,critDmg:.2,eliteDmg:.18,'res風':.25}}},
  {n:'熔爐',boss:'forgelord',items:['hd11','ar12','lg20','ac31','st7','bk5'],fx:{2:{atkP:.08,matkP:.08,'res火':.2},3:{hpP:.12,cast:.1,def:12},4:{matkP:.14,atkP:.1,dmg:.18,eliteDmg:.18,'res火':.1}}},
  {n:'亡潮',boss:'ghostcap',items:['hd12','ar13','ft11','ac20','sw7'],fx:{2:{critDmg:.15,crit:5},3:{drop:.12,exp:.1},4:{dmg:.2,eliteDmg:.18,life:.025,'res暗':.25}}},
  {n:'珊瑚',boss:'siren',items:['hd23','ar21','lg12','ac21','st8','sh10'],fx:{2:{spP:.12,hpP:.08,regen:.25},3:{healP:.16,matkP:.1,def:14},4:{healP:.2,cast:.14,spReg:.4,taken:.14,'res水':.25}}},
  {n:'晨光',boss:'keeper',items:['hd13','ar22','lg21','ac22','swg7','bw12'],fx:{2:{'res暗':.2,hpP:.1,def:14},3:{dmg:.1,taken:.07},4:{dmg:.14,eliteDmg:.22,taken:.08,resAll:.12}}}
 ],
 mons:{
  // 潮汐海灘
  tidecrab:{n:'潮汐蟹',lv:41,el:'水',sh:'crab',c:'#d9705a',d:[['seapearl',.45],['shell',.25],['sh9',.002],['hd10',.003]]},
  kelpie:{n:'海藻團',lv:43,el:'水',sh:'plant',c:'#4f8a6a',d:[['kelp',.5],['blue',.04],['lg10',.003]]},
  sandflea:{n:'沙灘跳蚤',lv:46,el:'地',sh:'bug',c:'#c9a66b',ag:1,d:[['kelp',.45],['shell',.2],['bw3',.002],['ar19',.003]]},
  foamslime:{n:'浪花泥',lv:49,el:'水',sh:'blob',c:'#bfe6f0',d:[['seapearl',.35],['goo',.2],['ac17',.003],['ac12',.002]]},
  clawking:{n:'巨鉗蟹王',lv:56,el:'水',sh:'crab',c:'#b8432f',boss:1,sk:'巨鉗粉碎',d:[['stone',1,4],['hd10',.4],['ar19',.38],['sh9',.34],['lg10',.4],['ac17',.38],['coin',.6],['seal_r2',.35],['u_claw',.015]]},
  // 赤砂丘陵
  sandlizard:{n:'赤砂蜥',lv:44,el:'火',sh:'beast',c:'#c8653a',ag:1,d:[['scale',.45],['sand',.2],['bw6',.002],['hd21',.003]]},
  dustdevil:{n:'沙塵旋風',lv:47,el:'風',sh:'ghost',c:'#d8c09a',d:[['sand',.5],['bw10',.002],['ft10',.003]]},
  cactus:{n:'沙棘怪',lv:50,el:'地',sh:'plant',c:'#6f9a4a',d:[['sand',.4],['berry',.1],['ar11',.002]]},
  scarab:{n:'火聖甲蟲',lv:53,el:'火',sh:'bug',c:'#d68a2e',ag:1,d:[['elytra',.35],['sand',.25],['ac18',.003],['swg6',.002]]},
  sandking:{n:'赤砂蠍王',lv:58,el:'火',sh:'bug',c:'#9a2f1e',boss:1,sk:'灼砂毒刺',d:[['stone',1,4],['swg6',.34],['bw10',.34],['hd21',.38],['ar11',.4],['ft10',.38],['ac18',.4],['coin',.6],['seal_r2',.35],['u_sand',.015]]},
  // 鳴風海崖
  gull:{n:'尖嘴海鷗',lv:51,el:'風',sh:'fly',c:'#eef2f2',ag:1,d:[['galeplume',.45],['brine',.15],['lg11',.003],['hd22',.003]]},
  cliffcrab:{n:'岩崖蟹',lv:55,el:'地',sh:'crab',c:'#8a7a6a',d:[['brine',.45],['shell',.2],['ac19',.003]]},
  seawisp:{n:'海風精',lv:59,el:'風',sh:'ghost',c:'#a8e0d8',d:[['galeplume',.4],['blue',.05],['wd5',.002]]},
  harpy:{n:'鳴風鳥妖',lv:62,el:'風',sh:'fly',c:'#5f8f86',ag:1,d:[['galeplume',.35],['brine',.2],['bw11',.002],['ar20',.003]]},
  galeeagle:{n:'風翼海鷹',lv:66,el:'風',sh:'fly',c:'#3e6a7a',boss:1,sk:'颶風俯衝',d:[['stone',1,4],['bw11',.34],['wd5',.34],['hd22',.38],['ar20',.38],['lg11',.4],['ac19',.4],['coin',.6],['seal_r2',.38],['u_gale',.015]]},
  // 熔爐火山
  magmablob:{n:'熔爐泥漿',lv:54,el:'火',sh:'blob',c:'#e0592a',d:[['ember',.45],['core',.15],['hd11',.003],['lg20',.003]]},
  obsgolem:{n:'黑曜石像',lv:58,el:'地',sh:'golem',c:'#3a3436',d:[['obsid',.45],['ore',.2],['ar12',.002]]},
  firesnake:{n:'火焰蛇',lv:62,el:'火',sh:'serpent',c:'#d8452c',ag:1,d:[['ember',.35],['obsid',.2],['st7',.002]]},
  forgeimp:{n:'熔爐小鬼',lv:65,el:'火',sh:'human',c:'#b8361f',ag:1,d:[['ember',.3],['coin',.01],['bk5',.002],['ac31',.003]]},
  forgelord:{n:'熔爐惡魔',lv:70,el:'火',sh:'human',c:'#7a1e12',boss:1,sk:'熔爐爆炎',d:[['stone',1,5],['st7',.34],['bk5',.34],['hd11',.38],['ar12',.38],['lg20',.38],['ac31',.38],['coin',.6],['seal_r2',.4],['u_forge',.015]]},
  // 沉船灣
  drowned:{n:'溺亡水手',lv:60,el:'暗',sh:'human',c:'#4a5a5e',ag:1,d:[['rotwood',.45],['coin',.013],['hd12',.003],['ft11',.003]]},
  shadeeel:{n:'暗影鰻',lv:63,el:'水',sh:'fish',c:'#2f3e4a',ag:1,d:[['eelskin',.3],['kelp',.3],['sw7',.002]]},
  wraith:{n:'船上怨靈',lv:67,el:'暗',sh:'ghost',c:'#8a96a8',d:[['soulf',.45],['ac20',.003]]},
  barnacle:{n:'藤壺巨怪',lv:70,el:'水',sh:'crab',c:'#7a7d6a',d:[['rotwood',.35],['shell',.2],['ar13',.002]]},
  ghostcap:{n:'幽靈船長',lv:76,el:'暗',sh:'human',c:'#2a2f3a',boss:1,sk:'亡潮砲擊',d:[['stone',1,5],['sw7',.34],['hd12',.38],['ar13',.38],['ft11',.38],['ac20',.38],['coin',.6],['seal_r2',.42],['u_ghost',.015]]},
  // 珊瑚洞窟
  coralfish:{n:'珊瑚魚群',lv:64,el:'水',sh:'fish',c:'#f08a6a',d:[['coral',.4],['nacre',.1],['ac21',.003],['hd23',.003]]},
  anemone:{n:'光棘海葵',lv:67,el:'聖',sh:'plant',c:'#f4c2d8',d:[['coral',.45],['orange',.05],['st8',.002],['ar21',.003]]},
  caveserp:{n:'洞窟海蛇',lv:71,el:'水',sh:'serpent',c:'#2f6f8a',ag:1,d:[['serpscale',.35],['coin',.011],['coral',.2],['lg12',.003]]},
  coralgolem:{n:'珊瑚巨像',lv:74,el:'水',sh:'golem',c:'#e07a6a',ag:1,d:[['coral',.35],['nacre',.25],['sh10',.002]]},
  siren:{n:'珊瑚海妖',lv:80,el:'水',sh:'serpent',c:'#1f5a7a',boss:1,sk:'海妖之歌',d:[['stone',1,5],['st8',.34],['sh10',.34],['hd23',.36],['ar21',.36],['lg12',.38],['ac21',.38],['coin',.6],['seal_r2',.42],['u_siren',.015]]},
  // 燈塔聖堂
  lampwisp:{n:'燈火精',lv:70,el:'聖',sh:'ghost',c:'#ffe08a',d:[['lumen',.45],['ac22',.003]]},
  lampmonk:{n:'守燈修士',lv:73,el:'聖',sh:'human',c:'#d8c08a',ag:1,d:[['holyoil',.4],['coin',.012],['lumen',.15],['hd13',.002],['lg21',.003]]},
  holygull:{n:'聖翼海鷗',lv:75,el:'聖',sh:'fly',c:'#fff6dc',ag:1,d:[['wfeather',.35],['galeplume',.2],['bw12',.002]]},
  dawnguard:{n:'晨光石衛',lv:78,el:'地',sh:'golem',c:'#c8b88a',d:[['holyoil',.35],['lumen',.25],['swg7',.002],['ar22',.003]]},
  keeper:{n:'燈塔守護者',lv:86,el:'聖',sh:'golem',c:'#e8d49a',boss:1,sk:'晨光審判',d:[['stone',1,6],['swg7',.32],['bw12',.32],['hd13',.36],['ar22',.35],['lg21',.35],['ac22',.36],['coin',.7],['seal_r2',.45],['u_keep',.015]]},
  // 霜牙峽谷
  snowwolf:{n:'雪原狼',lv:48,el:'水',sh:'beast',c:'#e1e9ef',ag:1,d:[['fang',.5],['fur',.3],['lg5',.004],['hd5',.004]]},
  icewisp:{n:'冰晶精',lv:52,el:'水',sh:'fly',c:'#9ed6ee',d:[['ice',.45],['st3',.0025],['ac12',.003]]},
  bear:{n:'霜鬃熊',lv:56,el:'水',sh:'beast',c:'#b7c4cd',ag:1,d:[['fang',.4],['coin',.01],['sh5',.003],['ft5',.003]]},
  wyvern:{n:'峽谷翼龍',lv:60,el:'風',sh:'fly',c:'#567d8e',ag:1,d:[['fang',.38],['bw3',.0025],['wd3',.0025]]},
  wolfking:{n:'霜牙狼王',lv:64,el:'水',sh:'beast',c:'#f4f8fb',boss:1,sk:'寒霜咆哮',d:[['stone',1,4],['ar6',.42],['coin',.6],['bk3',.32],['hd5',.38],['sh5',.32],['ft5',.38],['ac12',.36],['seal_r2',.38],['u_wolf',.015]]},
  // 星墜遺跡
  guard:{n:'遺跡守衛',lv:63,el:'地',sh:'golem',c:'#9b8f6a',d:[['shard',.5],['stone',.03],['hd6',.003],['sh6',.002]]},
  dustwisp:{n:'星屑精',lv:67,el:'聖',sh:'fly',c:'#ffb347',ag:1,d:[['dust',.5],['orange',.06],['ac13',.003],['ft6',.003]]},
  scorp:{n:'虛空蠍',lv:72,el:'暗',sh:'bug',c:'#5a4a7a',ag:1,d:[['shard',.3],['dust',.3],['ar7',.002],['lg6',.003]]},
  knight:{n:'墮星騎士',lv:77,el:'暗',sh:'golem',c:'#4a6fa5',ag:1,d:[['shard',.4],['coin',.013],['sw4',.002],['st4',.002],['bw4',.002],['swg3',.002],['bw7',.002]]},
  colossus:{n:'星骸巨像',lv:85,el:'地',sh:'golem',c:'#c9b48a',boss:1,sk:'墜星衝擊',d:[['stone',1,5],['ac8',.34],['ac13',.3],['sw4',.12],['st4',.12],['bw4',.12],['swg3',.12],['bw7',.12],['sh6',.25],['hd6',.3],['lg6',.3],['ft6',.3],['seal_r2',.45],['u_colos',.015]]}
 },
 theme:{
  port:{g:'#e5eaeb',tg:'#d9e1e3',ts:'#bfcbd0',wa:'#9db2bd',rd:'#d8d2c4'},
  beach:{seed:1101,g:'#eef0e6',tg:'#e4e7d8',ts:'#c9ccb4',wa:'#9fbfc9',mts:2,ms:[10,7],cf:.6,river:0,trib:2,lakes:4,rav:1,forests:3,fr:6,fp:.4,rocks:80,tall:30,names:['礁岩灣','貝殼岬'],lake:'潮汐池',forest:'椰影林'},
  dunes:{seed:1202,g:'#f1e3cf',tg:'#e9d7bf',ts:'#d1b996',wa:'#b9a58c',mts:6,ms:[14,8],cf:.62,river:0,trib:0,lakes:1,rav:4,forests:1,fr:5,fp:.25,rocks:150,tall:15,names:['赤砂嶺','風蝕岩','流沙丘'],lake:'綠洲',forest:'沙棘叢'},
  canyon:{seed:505,g:'#eef3f5',tg:'#e3eaee',ts:'#c4d1d8',wa:'#b2bfc6',mts:8,ms:[18,10],cf:.68,river:1,trib:0,lakes:1,rav:2,forests:4,fr:6,fp:.5,rocks:90,tall:25,names:['霜牙峰','冰壁','北峽谷','雪崖'],lake:'冰鏡湖',forest:'雪松林'},
  cliffs:{seed:1404,g:'#e8efe9',tg:'#dce6de',ts:'#bccbc0',wa:'#9fb7c4',mts:7,ms:[16,9],cf:.66,river:0,trib:2,lakes:2,rav:3,forests:2,fr:5,fp:.4,rocks:120,tall:40,names:['鳴風崖','海鷗岩','斷崖步道'],lake:'浪蝕池',forest:'風倒林'},
  volcano:{seed:1303,g:'#eadbd2',tg:'#dfcdc2',ts:'#c2a898',wa:'#b07a62',mts:9,ms:[15,10],cf:.7,river:1,trib:1,lakes:2,rav:5,forests:0,fr:0,fp:0,rocks:220,tall:10,names:['熔爐火口','黑曜坡','焦岩脊','噴氣谷'],lake:'熔岩湖',forest:''},
  wreck:{seed:1505,g:'#e2e3df',tg:'#d6d8d2',ts:'#b8bcb2',wa:'#8fa2a6',mts:2,ms:[10,7],cf:.58,river:1,trib:2,lakes:3,rav:2,forests:3,fr:6,fp:.45,rocks:90,tall:50,walls:30,names:['破船殘骸','鬼火岬'],lake:'沉船灣',forest:'枯桅林'},
  ruins:{seed:606,g:'#e3e1e9',tg:'#d9d6e2',ts:'#bdb8cb',wa:'#aab0bb',mts:3,ms:[12,8],cf:.6,river:0,trib:1,lakes:1,rav:4,forests:2,fr:6,fp:.4,rocks:140,tall:30,walls:45,names:['傾頹神殿','星落高台','斷柱區'],lake:'星泉',forest:'遺跡樹叢'},
  coral:{seed:1606,g:'#e6eef0',tg:'#d9e5e8',ts:'#b6cbd1',wa:'#7fb0c0',mts:8,ms:[14,9],cf:.66,river:0,trib:2,lakes:3,rav:3,forests:4,fr:6,fp:.5,rocks:100,tall:20,names:['珊瑚穹頂','發光礁','深潮洞'],lake:'潮水池',forest:'珊瑚叢'},
  lighthouse:{seed:1707,g:'#f0ece2',tg:'#e6e0d2',ts:'#cdc4ae',wa:'#a7b7c0',mts:3,ms:[12,8],cf:.6,river:0,trib:1,lakes:1,rav:2,forests:2,fr:6,fp:.4,rocks:110,tall:30,walls:50,names:['燈塔聖堂','晨光迴廊','守燈台'],lake:'聖泉',forest:'白松林'}
 }
});
