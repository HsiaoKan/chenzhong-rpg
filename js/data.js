// 多視窗時（windows.js）同一個 id 可能出現在好幾個視窗，優先找作用中的（WNA）
let WNA=null,WNB=[];
const $=i=>{const e=document.getElementById(i);return e&&WNB.length&&!WNA.el.contains(e)&&WNB.some(w=>w.el.contains(e))&&WNA.el.querySelector('#'+i)||e};
const F=Math.floor,R=Math.round,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pick=a=>a[F(Math.random()*a.length)];
const KEY='chenzhong-idle-v1';

/* ---------- 職業、派系 ---------- */
const ROLE={tank:{n:'坦克',p:'ag',tip:'適合帶傭兵同行：替隊伍扛傷害。單人打怪慢，升級會比輸出派系慢很多。'},dps:{n:'輸出',p:'gd',tip:'單人練功最快；挑戰強敵時，搭配坦克和輔助傭兵更穩。'},sup:{n:'輔助',p:'tl',tip:'適合帶傭兵同行：強化、治療整隊。單人打怪慢，升級會比輸出派系慢很多。'}};
const CLS={
 sw:{n:'劍士',hp:14,hp2:.08,sp:3.5,range:1,first:'bash',w:'sw1',wp:'sw',coat:'#2f6fb0',hair:'#4a2f1c',d:'近戰，血厚耐打，扛得住主動怪。',stats:{str:5,agi:3,vit:5,int:1,dex:3,luk:1},
  routes:{tank:{n:'守誓騎士',coat:'#1f4a85',cape:'#c9a227',thr:8,d:'物理鐵壁與重盾格擋，獨門「聖殿援護」代全隊吸收高比例傷害並用威壓群體拉仇，自身輸出較低。二轉職業 Lv 35 解鎖「聖殿援護」。'},
   dps:{n:'狂刃戰士',coat:'#7a1f1f',cape:'#2b2b2b',thr:1,d:'純單體極致瞬傷與多段狂斬近戰，多重自身增益強化攻速、迴避與爆發，暗屬性血祭吸取生命。二轉職業 Lv 35 解鎖「處刑斬」。'},
   sup:{n:'戰旗統帥',coat:'#2f5d3a',cape:'#e0b84a',thr:.9,d:'前中排攻防戰旗輔助，大幅強化全隊雙攻、防禦、攻速與迴避，以戰吼群體破防並用比例群補穩住血線，無二轉攻擊技。二轉職業 Lv 35 解鎖「凱歌」。'}}},
 mg:{n:'法師',hp:7,hp2:.035,sp:5,range:1,first:'fire',w:'st1',wp:'st',coat:'#6e44a8',hair:'#b8562f',d:'遠距離詠唱屬性魔法，打得痛但很脆。',stats:{str:1,agi:2,vit:3,int:7,dex:4,luk:1},
  routes:{tank:{n:'符文守護者',coat:'#22415e',cape:'#9ad1ff',thr:8,d:'魔力護盾與全職業最高屬性抗性，獨門「絕對庇護」提供全隊魔盾與高額反傷，以重力枷鎖群體牽制敵人，自身輸出較低。二轉職業 Lv 35 解鎖「絕對庇護」。'},
   dps:{n:'星咒術士',coat:'#3b2470',cape:'#5fc4ee',thr:1,d:'專精火、水、風、聖、暗五屬性多段範圍魔法的毀滅法師，搭配魔泉湧流續戰，清場極強但極度脆弱。二轉職業 Lv 35 解鎖「星蝕崩落」。'},
   sup:{n:'聖詠祭司',coat:'#e9e4d4',cape:'#d4a52a',thr:.8,d:'純粹的生命線與守護者：最強單體／群體治療、復活、全隊魔盾、全抗減傷與降敵攻擊，無二轉攻擊技。二轉職業 Lv 35 解鎖「晨鐘奇蹟」。'}}},
 ar:{n:'弓手',hp:10,hp2:.05,sp:3.5,range:9,first:'dbl',w:'bw1',wp:'bw',coat:'#3d8a4c',hair:'#2b2b2b',d:'遠距離物理攻擊，攻速快，靠靈巧成長。',stats:{str:2,agi:4,vit:3,int:1,dex:7,luk:1},
  routes:{tank:{n:'迅影遊俠',coat:'#3a3a5a',cape:'#8fd0ff',thr:8,d:'極致閃避與閃避反擊，獨門「影縛陷阱＋煙幕」致盲群怪讓全隊更易閃避，並擁有最高首領大招減傷，自身輸出較低。二轉職業 Lv 35 解鎖「替身掩護」。'},
   dps:{n:'風行獵手',coat:'#23593a',cape:'#d9b45a',thr:1,d:'單體極速普攻與多段獵鷹追擊流派，多重自身增益強化攻速與迴避，搭配散射與多段暴風箭雨清群但身板脆弱。二轉職業 Lv 35 解鎖「暴風箭雨」。'},
   sup:{n:'吟遊詩人',coat:'#7a3f8a',cape:'#f2c14e',thr:.8,d:'節奏與弱化大師：全隊攻速詠唱、最強回血回魔、獨家豐收之歌與全場強力易傷破防，無直接補血與二轉攻擊技。二轉職業 Lv 35 解鎖「終曲・晨鐘」。'}}}
};
const BASE_ST={sw:['str','str','vit','dex','agi'],mg:['int','int','dex','vit'],ar:['dex','dex','agi','luk']};
const ROUTE_ST={sw:{tank:['vit','vit','vit','int','dex'],dps:['str','str','agi','dex','luk'],sup:['vit','vit','int','int','agi']},
 mg:{tank:['vit','int','vit','int','dex'],dps:['int','int','dex','int','dex','vit'],sup:['int','vit','int','dex','vit']},
 ar:{tank:['agi','agi','vit','agi','vit','int'],dps:['dex','dex','agi','agi','luk'],sup:['vit','int','vit','agi','int']}};
const statPlan=(cls,route,adv)=>adv&&ROUTE_ST[cls]?.[route]?ROUTE_ST[cls][route]:BASE_ST[cls]||ROUTE_ST[cls][DEF_ROUTE[cls]];
// 依派系自動配技能的階段優先清單：先快速打通前置解鎖第 2/3 層，再依序衝滿核心招牌與終極技，最後只補有用的一轉輔助/被動
const BASE_SK={
 sw:[['might',5],['swm',5],['bash',5],['flame',10],['might',10],['swm',10],['quake',10],['taunt',5],['bash',10],['taunt',10]],
 mg:[['medit',5],['focus',5],['fire',3],['mcoat',5],['bolt',10],['medit',10],['focus',10],['fire',10],['frost',10],['heal1',5],['echo',5],['mcoat',10],['heal1',10],['echo',10]],
 ar:[['eye',5],['arm',5],['dbl',5],['storm',10],['eye',10],['arm',10],['dbl',10],['farrow',10]]};
const ROUTE_SK={
 sw:{
  tank:[['might',10],['swm',10],['bash',5],['taunt',10],['shield',3],['bulwark',5],['oath',5],['holyStrike',3],['intimidate',5],['iron',4],['holyBarrier',5],['vengeance',5],['devotion',10],['shield',10],['bulwark',10],['intimidate',10],['iron',10],['oath',10],['holyBarrier',10],['vengeance',10],['holyStrike',10]],
  dps:[['might',10],['swm',10],['bash',5],['flame',10],['fury',5],['bladeDance',5],['bloodOath',5],['blades',5],['blood',5],['bloodlust',5],['rend',5],['killer',5],['ragnarok',10],['blades',10],['fury',10],['bladeDance',10],['bloodOath',10],['bloodlust',10],['killer',10],['rend',10],['blood',10]],
  sup:[['might',10],['swm',10],['taunt',10],['bash',3],['quake',3],['banner',3],['guard',5],['rallyAura',5],['warCry',5],['rally',5],['ironOrder',5],['command',4],['tactics',5],['victory',10],['banner',10],['guard',10],['rallyAura',10],['ironOrder',10],['warCry',10],['rally',10],['command',10],['tactics',10]]},
 mg:{
  tank:[['medit',10],['focus',10],['mcoat',5],['echo',6],['frost',8],['mshield',3],['runeArmor',5],['wall',5],['frostPrison',3],['gravityLock',5],['runes',4],['manaSiphon',5],['manaWard',5],['aegis',10],['mshield',10],['runeArmor',10],['gravityLock',10],['runes',10],['wall',10],['manaSiphon',10],['manaWard',10],['frostPrison',10]],
  dps:[['medit',8],['focus',8],['mcoat',10],['fire',7],['frost',6],['bolt',6],['reson',4],['arcBolt',5],['overload',5],['meteor',3],['blizz',5],['chainLight',5],['star',4],['manaFlow',5],['supernova',10],['reson',10],['overload',10],['manaFlow',10],['star',10],['meteor',10],['chainLight',10],['blizz',10],['arcBolt',10],['medit',10],['focus',10]],
  sup:[['medit',10],['focus',10],['mcoat',5],['heal1',10],['echo',5],['heal2',5],['mass',5],['revive',5],['bless',4],['holyWard',5],['sanctuary',5],['grace',4],['penance',5],['miracle',10],['heal2',10],['mass',10],['holyWard',10],['sanctuary',10],['grace',10],['penance',10],['bless',10],['revive',10]]},
 ar:{
  tank:[['eye',10],['arm',10],['dbl',10],['farrow',5],['shadow',3],['mirage',5],['smoke',5],['shadowShot',3],['shadowTrap',5],['evade',4],['shadowArmor',5],['nimble',5],['decoyGuard',10],['shadow',10],['evade',10],['mirage',10],['shadowTrap',10],['smoke',10],['shadowArmor',10],['nimble',10],['shadowShot',10]],
  dps:[['eye',10],['arm',10],['dbl',10],['storm',5],['instinct',3],['falcon',5],['weak',4],['multiShot',5],['windStep',4],['rapidFire',5],['headshot',5],['hawkeye',5],['tempest',10],['falcon',10],['instinct',10],['windStep',10],['rapidFire',10],['weak',10],['hawkeye',10],['multiShot',10],['headshot',10]],
  sup:[['eye',10],['arm',10],['dbl',10],['storm',5],['song1',4],['song3',4],['encore',3],['song2',5],['battleHymn',5],['serenade',5],['dissonance',5],['lullaby',5],['finale',10],['song1',10],['song3',10],['song2',10],['dissonance',10],['battleHymn',10],['serenade',10],['lullaby',10],['encore',10]]}};
const DEF_ROUTE={sw:'tank',mg:'dps',ar:'dps'};
// 職業特性（天生就有）與派系特性（二轉後才有）：讓每個組合玩起來不一樣
const TRAIT={sw:{n:'鋼鐵之軀',d:'近戰傷害 +15%、受到傷害 -5%、HP 回復 +50%、造成傷害的 5% 轉為 HP、追擊速度 +50%（近身突進）；左手拿盾時有 25% 機率格擋，格擋的那一下傷害 -75%（首領大招減半）。',e:{dmg:.15,taken:.05,regen:.5,block:.25,rush:.34,life:.05}},
 mg:{n:'元素親和',d:'屬性剋制時傷害額外 +18%、SP 回復 +30%、詠唱時間 -5%；單體魔法不再外溢，讓多屬性範圍魔法更具價值。',e:{elAdv:.18,spReg:.3,cast:.05}},
 ar:{n:'游擊步法',d:'怪物貼身時，每 2.5 秒自動後撤 2 格拉開距離繼續射（站 1 號位時不後撤以免把怪帶進後排）；對每隻魔物的第一擊必定會心。',e:{kite:2.5,firstCrit:1}}};
// 輔助派系在場時的全隊加成（多名不疊加，打首領時不計）：dmg 傷害、sp SP 回復；MC_RT 傭兵在一般戰鬥倒下後幾秒歸隊
const SUPA={dmg:0.12,sp:0.25},MC_RT=45;
const RTRAIT={tank:{n:'守護者',d:'HP 上限 +25%、DEF +15、受到傷害 -14%、全屬性抗性 +10%、HP 回復 +50%；仇恨倍率高、擅長扛線，但自身輸出較低。',e:{hpP:.25,def:15,taken:.14,resAll:.1,regen:.5}},
 dps:{n:'殲滅者',d:'傷害 +20%、爆擊率 +5%、攻擊速度 +5%、SP 回復 +30%、對菁英與首領傷害 +25%；但 HP 上限 -15%、受到傷害 +10%，需要前排掩護。',e:{dmg:.2,crit:5,aspd:.05,eliteDmg:.25,spReg:.3,hpP:-.15,taken:-.1}},
 sup:{n:'守望者',d:'治療量 +30%、增益持續時間 +30%、HP 與 SP 回復 +50%、DEF +10、受到傷害 -8%；在場時全隊傷害 +'+Math.round(SUPA.dmg*100)+'%、SP 回復 +'+Math.round(SUPA.sp*100)+'%（多名輔助不疊加，打首領時不計）；專注團隊增益與續戰，自身輸出較低。',e:{healP:.3,buffDur:.3,spReg:.5,regen:.5,def:10,taken:.08}}};
// 職業特色：三個輸出派系各有擅長的場面（數值都在這裡調）
// 都只算一般與菁英魔物，首領另計（ar.boss 是對首領的傷害倍率）
// sw：身旁每多一隻魔物的傷害加成、最多算幾隻；mg：範圍魔法波及 0／1／2／3 隻以上時的威力、elite 是對菁英的威力、sp 是 SP 消耗倍率；ar：elite 對菁英與首領的額外傷害、aoe 是波及傷害倍率
const CTR={sw:{per:0.1,max:5},mg:{n:[0.6, 0.65, 0.75, 0.88],sp:0.75,elite:0.8},ar:{elite:0.3,boss:1.7,aoe:0.75}};
const CTRAIT={sw:{n:'越戰越狂',d:`身旁每多一隻魔物，傷害 +${R(CTR.sw.per*100)}%，最多 +${R(CTR.sw.per*CTR.sw.max*100)}%。打首領時不計。適合群聚獵場和被包圍的時候。`},
 mg:{n:'星辰共鳴',d:`技能的 SP 消耗 -${R((1-CTR.mg.sp)*100)}%。有同伴掩護時專注清怪堆：單體技能（或只打到一隻的範圍技）威力 ${R(CTR.mg.n[0]*100)}%，波及 1／2／3 隻以上時 ${CTR.mg.n.slice(1).map(v=>R(v*100)).join('／')}%，對菁英再 -${R((1-CTR.mg.elite)*100)}%。獨自冒險和打首領時威力不變。`},
 ar:{n:'獵王之眼',d:`對菁英與首領傷害再 +${R(CTR.ar.elite*100)}%，打首領時總傷害另外再 +${R((CTR.ar.boss-1)*100)}%；範圍技的波及傷害 -${R((1-CTR.ar.aoe)*100)}%。適合專打菁英和首領。`}};
const traitTxt=(cls,route)=>`<b>${TRAIT[cls].n}</b>：${TRAIT[cls].d}`+(route?`<br><b>${RTRAIT[route].n}</b>（${ROLE[route].n}派系）：${RTRAIT[route].d}`:'')+(route==='dps'?`<br><b>${CTRAIT[cls].n}</b>（${rName(cls,route)}）：${CTRAIT[cls].d}`:'');
// 技能欄位：pas 被動、buff 自身增益、pbuff 隊伍增益、heal 治療、rev 復活、tauntS 挑釁、debuff 純減益/牽制（無傷害）、esc 脫身，其餘為攻擊
// pre 前置技能（需全達標）、preAny 任一前置達標即可、job 終極技二轉職業 Lv 需求（其餘皆免職業等級限制）
// absorb 自身護盾（matk 比例）、absorbHp 自身護盾（maxhp 比例）、pabsorb 全隊護盾（matk 比例）、pabsorbHp 全隊護盾（maxhp 比例）、cleanse 清除全隊異常
const SK={
 // ── 一轉基礎技能 ──
 bash:{c:'sw',n:'重擊',el:'無',m:[1.3,.15],sp:[5,1],cast:[0,0],range:1,hits:1},
 might:{c:'sw',n:'鬥志',buff:1,sp:[18,1],dur:[60,6],eff:lv=>({atkP:.1+.03*lv}),desc:lv=>`ATK +${10+3*lv}%`},
 swm:{c:'sw',n:'劍術精通',pas:1,eff:lv=>({atkF:4*lv,hit:lv}),desc:lv=>`ATK +${4*lv}、HIT +${lv}`},
 taunt:{c:'sw',n:'挑釁',tauntS:1,sp:[8,1],cd:10,range:9,dur:[5,.5],pre:{might:2}},
 quake:{c:'sw',n:'震地斬',el:'地',m:[1.6,.2],sp:[9,1],cast:[.3,0],range:2,hits:1,aoe:lv=>.25+.025*lv,pre:{bash:3}},
 flame:{c:'sw',n:'烈焰劍',el:'火',m:[1.9,.24],sp:[13,1.2],cast:[.5,0],range:1,hits:lv=>1+F(lv/2),pre:{bash:5}},

 fire:{c:'mg',n:'火球術',el:'火',m:[1.25,.2],sp:[7,1],cast:[.9,.06],range:6,hits:lv=>1+F(lv/2),magic:1},
 frost:{c:'mg',n:'冰槍術',el:'水',m:[1.45,.22],sp:[9,1],cast:[1.1,.06],range:6,hits:lv=>1+Math.ceil(lv/2),magic:1},
 medit:{c:'mg',n:'冥想',pas:1,eff:lv=>({spP:.03*lv,spReg:.1*lv}),desc:lv=>`SP 上限 +${3*lv}%、SP 回復 +${10*lv}%`},
 focus:{c:'mg',n:'法力專注',buff:1,sp:[22,1],dur:[60,6],pre:{medit:2},eff:lv=>({cast:.06+.01*lv,matkP:.05+.01*lv}),desc:lv=>`詠唱時間 -${6+lv}%、MATK +${5+lv}%`},
 mcoat:{c:'mg',n:'法力護體',buff:1,sp:[20,2],dur:[90,9],pre:{medit:3},eff:lv=>({coat:.1+.025*lv}),desc:lv=>`受到的攻擊有 ${R(100+25*lv)/10}% 改由 SP 承受（每擋下最大 HP 的 1%，消耗最大 SP 的 ${MGK.coatSp}%）；全場大招擋不了，SP 剩 10% 以下時失效`},
 bolt:{c:'mg',n:'落雷術',el:'風',m:[1.85,.28],sp:[14,1.3],cast:[1.5,.08],range:6,hits:lv=>lv,magic:1,preAny:[['fire',3],['frost',3]]},
 heal1:{c:'mg',n:'初級治癒',heal:[.8,.12],sp:[10,1.5],cast:[1,0],pre:{medit:3}},
 echo:{c:'mg',n:'餘音',esc:1,sp:[20,0],cast:[0,0],cd:30,pre:{focus:3},back:lv=>.05+.02*lv},

 dbl:{c:'ar',n:'雙重射擊',el:'無',m:[1.4,.18],sp:[5,1],cast:[0,0],range:9,hits:lv=>2+F(lv/3)},
 eye:{c:'ar',n:'鷹眼',buff:1,sp:[18,1],dur:[60,6],eff:lv=>({dmg:.05+.02*lv,crit:lv}),desc:lv=>`傷害 +${5+2*lv}%、爆擊率 +${lv}%`},
 arm:{c:'ar',n:'射術精通',pas:1,eff:lv=>({atkF:3*lv,crit:lv/2}),desc:lv=>`ATK +${3*lv}、爆擊率 +${lv/2}%`},
 farrow:{c:'ar',n:'火焰箭',el:'火',m:[1.65,.22],sp:[9,1],cast:[.35,0],range:9,hits:1,pre:{dbl:3}},
 storm:{c:'ar',n:'疾風箭雨',el:'風',m:[1.9,.25],sp:[14,1.2],cast:[.8,0],range:9,hits:lv=>2+F(lv/2),aoe:lv=>.25+.025*lv,pre:{dbl:5}},

 // ── 二轉坦克（各 9 招：僅留 1 招低倍率招牌功能技＋防禦/護盾＋群體牽制＋各自獨門保隊機制）──
 // 1. 守誓騎士（物理鐵壁＋獨家聖殿援護代隊友吸傷）
 iron:{c:'sw',adv:1,r:'tank',n:'鋼鐵意志',pas:1,pre:{swm:10},eff:lv=>({hpP:.05*lv,def:3*lv,spReg:.05*lv}),desc:lv=>`HP 上限 +${5*lv}%、DEF +${3*lv}、SP 回復 +${5*lv}%`},
 shield:{c:'sw',adv:1,r:'tank',n:'聖盾',buff:1,absorbHp:lv=>.15+.02*lv,sp:[18,1],cd:12,dur:[60,6],pre:{might:10},eff:lv=>({taken:.08+.012*lv}),desc:lv=>`受到傷害 -${R((8+1.2*lv)*10)/10}%，並展開可吸收 ${15+2*lv}% 最大 HP 的自身護盾`},
 holyStrike:{c:'sw',adv:1,r:'tank',n:'聖光盾擊',el:'聖',m:[1.2,.12],sp:[10,1],cast:[0,0],range:1,hits:lv=>lv>=6?2:1,pre:{taunt:10,bash:5},thr:4,deb:lv=>({slow:.35+.03*lv}),dDur:5},
 bulwark:{c:'sw',adv:1,r:'tank',n:'不動壁壘',buff:1,sp:[22,1.5],dur:[60,6],pre:{shield:3},eff:lv=>({taken:.05+.008*lv,regen:.2+.05*lv,def:10+3.5*lv}),desc:lv=>`DEF +${R(10+3.5*lv)}、受到傷害 -${R((5+.8*lv)*10)/10}%、HP 回復 +${20+5*lv}%`},
 oath:{c:'sw',adv:1,r:'tank',n:'守護誓言',pbuff:1,sp:[22,1.2],dur:[60,6],pre:{shield:3},eff:lv=>({taken:.04+.01*lv,def:6+1.8*lv}),desc:lv=>`受到傷害 -${4+lv}%、DEF +${R((6+1.8*lv)*10)/10}`},
 intimidate:{c:'sw',adv:1,r:'tank',n:'威壓戰吼',debuff:1,aoeDeb:1,sp:[16,1.2],cd:10,cast:[0,0],range:9,pre:{holyStrike:3},thr:140,tauntD:lv=>5+.3*lv,deb:lv=>({atk:.1+.015*lv}),dDur:8},
 holyBarrier:{c:'sw',adv:1,r:'tank',n:'光耀壁障',buff:1,sp:[22,1.5],dur:[60,6],pre:{iron:4},eff:lv=>({resAll:.05+.012*lv,aoeRed:.1+.02*lv}),desc:lv=>`全屬性抗性 +${R((5+1.2*lv)*10)/10}%、首領大招與蓄力減傷 +${10+2*lv}%`},
 vengeance:{c:'sw',adv:1,r:'tank',n:'復仇之誓',pas:1,pre:{iron:4},eff:lv=>({reflect:.025*lv,block:.015*lv,resAll:.01*lv,spReg:.05*lv}),desc:lv=>`反彈受到傷害的 ${R(2.5*lv*10)/10}%、舉盾格擋機率 +${R(1.5*lv*10)/10}%、全屬性抗性 +${lv}%、SP 回復 +${5*lv}%`},
 devotion:{c:'sw',adv:1,r:'tank',n:'聖殿援護',buff:1,sp:[35,2],dur:[45,4.5],job:35,pre:{bulwark:5,oath:5},eff:lv=>({cover:.25+.02*lv,taken:.05+.006*lv}),desc:lv=>`代隊友吸收 ${25+2*lv}% 承受傷害（以自身防抗結算）、自身減傷 +${R((5+.6*lv)*10)/10}%`},

 // 2. 符文守護者（高抗魔盾＋獨家全隊魔盾與高額反傷）
 mshield:{c:'mg',adv:1,r:'tank',n:'魔力護盾',buff:1,absorb:lv=>2+.32*lv,sp:[22,1.5],cd:12,dur:[60,6],pre:{medit:10,focus:10},eff:()=>({}),desc:lv=>`產生可吸收 ${200+32*lv}% MATK 傷害的護盾（破盾且冷卻結束後會自動重補）`},
 runes:{c:'mg',adv:1,r:'tank',n:'符文反射',pas:1,pre:{echo:6},eff:lv=>({reflect:.035*lv,hpP:.06*lv,resAll:.01*lv}),desc:lv=>`反彈受到傷害的 ${R(3.5*lv*10)/10}%、HP +${6*lv}%、全屬性抗性 +${lv}%`},
 frostPrison:{c:'mg',adv:1,r:'tank',n:'冰封牢籠',el:'水',m:[1.2,.12],sp:[16,1.2],cast:[.7,0],range:6,hits:lv=>1+F(lv/3),magic:1,pre:{frost:8},thr:4,deb:lv=>({slow:.4+.03*lv}),dDur:6},
 runeArmor:{c:'mg',adv:1,r:'tank',n:'符文鎧甲',buff:1,sp:[22,1.5],dur:[60,6],pre:{mshield:3},eff:lv=>({def:14+4*lv,resAll:.04+.01*lv,taken:.04+.008*lv}),desc:lv=>`DEF +${14+4*lv}、全屬性抗性 +${4+lv}%、受到傷害 -${R((4+.8*lv)*10)/10}%`},
 wall:{c:'mg',adv:1,r:'tank',n:'護佑：鐵壁',pbuff:1,sp:[24,1.5],dur:[60,6],pre:{mshield:3},eff:lv=>({taken:.04+.01*lv,resAll:.03+.006*lv}),desc:lv=>`受到傷害 -${4+lv}%、全屬性抗性 +${R((3+.6*lv)*10)/10}%`},
 gravityLock:{c:'mg',adv:1,r:'tank',n:'重力枷鎖',debuff:1,aoeDeb:1,sp:[20,1.5],cd:10,cast:[.5,0],range:6,pre:{frostPrison:3},thr:140,tauntD:lv=>5+.3*lv,deb:lv=>({slow:.2+.025*lv,atk:.1+.015*lv}),dDur:8},
 manaSiphon:{c:'mg',adv:1,r:'tank',n:'秘法吸納',buff:1,sp:[22,1.5],dur:[60,6],pre:{runes:4},eff:lv=>({spReg:.25+.05*lv,reflect:.05+.015*lv}),desc:lv=>`SP 回復 +${25+5*lv}%、反彈傷害 +${R((5+1.5*lv)*10)/10}%`},
 manaWard:{c:'mg',adv:1,r:'tank',n:'法力循環',pas:1,pre:{runes:4},eff:lv=>({spReg:.08*lv,spP:.04*lv,def:2.5*lv}),desc:lv=>`SP 回復 +${8*lv}%、SP 上限 +${4*lv}%、DEF +${R(2.5*lv)}`},
 aegis:{c:'mg',adv:1,r:'tank',n:'絕對庇護',pbuff:1,pabsorb:lv=>.6+.1*lv,sp:[45,2],cd:28,dur:[35,3.5],job:35,pre:{runeArmor:5,wall:5},eff:lv=>({taken:.05+.008*lv,reflect:.08+.018*lv,resAll:.008*lv}),desc:lv=>`全隊獲得 ${60+10*lv}% MATK 魔力護盾、減傷 ${R((5+.8*lv)*10)/10}%、反彈傷害 +${R((8+1.8*lv)*10)/10}%、全抗 +${R(.8*lv*10)/10}%`},

 // 3. 迅影遊俠（極致閃避反擊＋獨家致盲煙幕與最高大招減傷）
 shadow:{c:'ar',adv:1,r:'tank',n:'殘影',buff:1,absorbHp:lv=>.1+.015*lv,sp:[18,1.5],cd:12,dur:[60,6],pre:{eye:10},eff:lv=>({flee:15+5*lv,hpP:.02*lv}),desc:lv=>`FLEE +${15+5*lv}、HP +${2*lv}%，並展開 ${R((10+1.5*lv)*10)/10}% 最大 HP 的幻影護盾`},
 evade:{c:'ar',adv:1,r:'tank',n:'閃避精通',pas:1,pre:{arm:10},eff:lv=>({flee:4*lv,counter:.035*lv,aoeRed:.03*lv}),desc:lv=>`FLEE +${4*lv}、閃避時 ${R(3.5*lv*10)/10}% 機率反擊、首領大招與蓄力減傷 ${3*lv}%`},
 shadowShot:{c:'ar',adv:1,r:'tank',n:'釘影箭',el:'暗',m:[1.1,.11],sp:[12,1],cast:[.2,0],range:9,hits:lv=>2+F(lv/2),pre:{dbl:10},thr:4,deb:lv=>({slow:.3+.03*lv}),dDur:6},
 mirage:{c:'ar',adv:1,r:'tank',n:'幻影步',buff:1,sp:[22,1.5],dur:[60,6],pre:{shadow:3},eff:lv=>({flee:12+4*lv,counter:.03+.006*lv,taken:.05+.01*lv}),desc:lv=>`FLEE +${12+4*lv}、閃避反擊 +${R((3+.6*lv)*10)/10}%、受到傷害 -${5+lv}%`},
 smoke:{c:'ar',adv:1,r:'tank',n:'煙幕',pbuff:1,sp:[24,1.5],dur:[60,6],pre:{shadow:3},eff:lv=>({flee:8+2.5*lv,taken:.04+.012*lv}),desc:lv=>`FLEE +${R(8+2.5*lv)}、受到傷害 -${R((4+1.2*lv)*10)/10}%`},
 shadowTrap:{c:'ar',adv:1,r:'tank',n:'影縛陷阱',debuff:1,aoeDeb:1,sp:[16,1.2],cd:10,cast:[0,0],range:9,pre:{shadowShot:3,farrow:5},thr:140,tauntD:lv=>5+.3*lv,deb:lv=>({blind:.12+.018*lv,slow:.2+.02*lv}),dDur:8},
 shadowArmor:{c:'ar',adv:1,r:'tank',n:'影甲護身',buff:1,sp:[22,1.5],dur:[60,6],pre:{evade:4},eff:lv=>({def:10+3*lv,resAll:.06+.018*lv,aoeRed:.05+.012*lv}),desc:lv=>`DEF +${10+3*lv}、全屬性抗性 +${R((6+1.8*lv)*10)/10}%、首領大招減傷 +${R((5+1.2*lv)*10)/10}%`},
 nimble:{c:'ar',adv:1,r:'tank',n:'疾影步伐',pas:1,pre:{evade:4},eff:lv=>({flee:3*lv,aspd:.01*lv,hpP:.03*lv,resAll:.01*lv}),desc:lv=>`FLEE +${3*lv}、攻擊間隔 -${lv}%、HP +${3*lv}%、全屬性抗性 +${lv}%`},
 decoyGuard:{c:'ar',adv:1,r:'tank',n:'替身掩護',pbuff:1,sp:[36,2],dur:[40,4],job:35,pre:{mirage:5,smoke:5},eff:lv=>({flee:12+3*lv,aoeRed:.12+.02*lv,taken:.06+.01*lv}),desc:lv=>`全隊 FLEE +${12+3*lv}、首領大招與蓄力減傷 ${12+2*lv}%、受到傷害 -${6+lv}%`},

 // ── 二轉輸出（各 9 招：強化自身增益＋取消單體外溢＋等級成長多段狂跳）──
 // 1. 狂刃戰士（純單體極致瞬傷＋多段狂斬，0 範圍技）
 fury:{c:'sw',adv:1,r:'dps',n:'血之狂怒',buff:1,sp:[24,1.8],dur:[60,6],pre:{might:10},eff:lv=>({atkP:.12+.035*lv,aspd:.04+.008*lv,taken:-.15}),desc:lv=>`ATK +${R((12+3.5*lv)*10)/10}%、攻擊間隔 -${R((4+.8*lv)*10)/10}%，但受到傷害 +15%`},
 blood:{c:'sw',adv:1,r:'dps',n:'嗜血',pas:1,pre:{swm:10},eff:lv=>({life:.005*lv,crit:lv*.8}),desc:lv=>`造成傷害的 ${R(lv*5)/10}% 轉為 HP、爆擊率 +${R(lv*8)/10}%`},
 blades:{c:'sw',adv:1,r:'dps',n:'千刃斬',el:'無',m:[3.4,.44],sp:[22,2],cast:[.35,0],range:1,hits:lv=>2+lv,pre:{flame:10}},
 bladeDance:{c:'sw',adv:1,r:'dps',n:'刃舞步法',buff:1,sp:[22,1.5],dur:[60,6],pre:{fury:3},eff:lv=>({flee:12+2*lv,aspd:.05+.009*lv,crit:3+lv}),desc:lv=>`FLEE +${12+2*lv}、攻擊間隔 -${R((5+.9*lv)*10)/10}%、爆擊率 +${3+lv}%`},
 rend:{c:'sw',adv:1,r:'dps',n:'破甲斬',el:'風',m:[2.8,.34],sp:[16,1.5],cast:[.3,0],range:1,hits:lv=>1+F(lv/3),pre:{blades:3},deb:lv=>({def:.2+.03*lv}),dDur:8},
 bloodlust:{c:'sw',adv:1,r:'dps',n:'血祭',el:'暗',m:[3.3,.4],sp:[22,2],cast:[.3,0],range:1,hits:1,pre:{blood:4},drain:lv=>.04+.006*lv},
 bloodOath:{c:'sw',adv:1,r:'dps',n:'殺意凝聚',buff:1,sp:[26,1.8],dur:[60,6],pre:{fury:5},eff:lv=>({dmg:.08+.018*lv,critDmg:.1+.025*lv}),desc:lv=>`傷害 +${R((8+1.8*lv)*10)/10}%、爆擊傷害 +${R((10+2.5*lv)*10)/10}%`},
 killer:{c:'sw',adv:1,r:'dps',n:'斬殺本能',pas:1,pre:{blood:5},eff:lv=>({critDmg:.045*lv,crit:lv*.8,eliteDmg:.025*lv}),desc:lv=>`爆擊傷害 +${R(4.5*lv*10)/10}%、爆擊率 +${R(lv*8)/10}%、對菁英與首領傷害 +${R(2.5*lv*10)/10}%`},
 ragnarok:{c:'sw',adv:1,r:'dps',n:'處刑斬',el:'無',m:[7.5,.95],sp:[48,3],cast:[.4,0],range:1,hits:1,cd:16,exec:2,job:35,pre:{blades:5,bloodlust:5}},

 // 2. 風行獵手（單體高攻速＋多段獵鷹＋2 招明確範圍箭雨）
 instinct:{c:'ar',adv:1,r:'dps',n:'狩獵本能',buff:1,sp:[24,1.8],dur:[60,6],pre:{eye:10},eff:lv=>({aspd:.06+.01*lv,dmg:.04+.01*lv}),desc:lv=>`攻擊間隔 -${6+lv}%、傷害 +${4+lv}%`},
 weak:{c:'ar',adv:1,r:'dps',n:'弱點洞悉',pas:1,pre:{arm:10},eff:lv=>({crit:1.5*lv,critDmg:.04*lv}),desc:lv=>`爆擊率 +${R(1.5*lv*10)/10}%、爆擊傷害 +${4*lv}%`},
 windStep:{c:'ar',adv:1,r:'dps',n:'疾風姿態',buff:1,sp:[22,1.5],dur:[60,6],pre:{dbl:10},eff:lv=>({atkP:.08+.02*lv,flee:10+2.5*lv,hit:5+2*lv}),desc:lv=>`ATK +${8+2*lv}%、FLEE +${R(10+2.5*lv)}、HIT +${5+2*lv}`},
 falcon:{c:'ar',adv:1,r:'dps',n:'獵鷹突擊',pas:1,pre:{instinct:3},eff:lv=>({falconP:.1+.025*lv,falconM:1.6+.2*lv,falconH:2+F(lv/2)}),desc:lv=>`普通攻擊時有 ${R((10+2.5*lv)*10)/10}% 機率喚出獵鷹追擊（${2+F(lv/2)} 段），造成 ${160+20*lv}% ATK 傷害（可會心）`},
 multiShot:{c:'ar',adv:1,r:'dps',n:'散射',el:'無',m:[2.3,.27],sp:[18,1.5],cast:[.2,0],range:9,hits:lv=>2+F(lv/2),aoe:lv=>.45+.03*lv,pre:{weak:3,storm:5}},
 headshot:{c:'ar',adv:1,r:'dps',n:'爆頭射擊',el:'無',m:[3.5,.4],sp:[24,2],cast:[.3,0],range:9,hits:1,cd:8,exec:1.8,pre:{weak:4}},
 rapidFire:{c:'ar',adv:1,r:'dps',n:'極速連矢',buff:1,sp:[26,1.8],dur:[60,6],pre:{windStep:4},eff:lv=>({dmg:.08+.016*lv,aspd:.02+.004*lv,spReg:.15+.03*lv}),desc:lv=>`傷害 +${R((8+1.6*lv)*10)/10}%、攻擊間隔 -${R((2+.4*lv)*10)/10}%、SP 回復 +${15+3*lv}%`},
 hawkeye:{c:'ar',adv:1,r:'dps',n:'鷹之心',pas:1,pre:{falcon:4},eff:lv=>({hit:3*lv,critDmg:.045*lv,eliteDmg:.025*lv,aspd:.004*lv}),desc:lv=>`HIT +${3*lv}、爆擊傷害 +${R(4.5*lv*10)/10}%、對菁英與首領傷害 +${R(2.5*lv*10)/10}%、攻擊間隔 -${R(.4*lv*10)/10}%`},
 tempest:{c:'ar',adv:1,r:'dps',n:'暴風箭雨',el:'風',m:[5.5,.7],sp:[50,3],cast:[.4,0],range:9,hits:lv=>3+lv,cd:18,aoe:()=>.6,job:35,pre:{multiShot:5,falcon:5}},

 // 3. 星咒術士（火／水／風／聖／暗五屬多段範圍＋魔傷與 SP 續戰增益）
 star:{c:'mg',adv:1,r:'dps',n:'星辰知識',pas:1,pre:{medit:8,focus:8},eff:lv=>({matkP:.035*lv}),desc:lv=>`MATK +${R(3.5*lv*10)/10}%`},
 meteor:{c:'mg',adv:1,r:'dps',n:'隕星術',el:'火',m:[2.7,.35],sp:[24,2],cast:[1.8,.08],range:5,hits:lv=>2+F(lv/2),magic:1,aoe:lv=>.5+.03*lv,pre:{fire:7}},
 reson:{c:'mg',adv:1,r:'dps',n:'元素共鳴',buff:1,sp:[30,2],dur:[60,6],pre:{focus:8},eff:lv=>({mdmg:.1+.025*lv,spReg:.2+.05*lv}),desc:lv=>`魔法傷害 +${R((10+2.5*lv)*10)/10}%、SP 回復 +${20+5*lv}%`},
 blizz:{c:'mg',adv:1,r:'dps',n:'霜華風暴',el:'水',m:[2.5,.32],sp:[24,2],cast:[1.6,.08],range:5,hits:lv=>lv,magic:1,aoe:lv=>.45+.03*lv,pre:{meteor:3,frost:6},deb:lv=>({slow:.15+.015*lv}),dDur:5},
 chainLight:{c:'mg',adv:1,r:'dps',n:'連鎖閃電',el:'風',m:[2.5,.32],sp:[25,2],cast:[1.2,.05],range:5,hits:lv=>2+F(lv*.8),magic:1,aoe:lv=>.5+.03*lv,pre:{meteor:3,bolt:6}},
 arcBolt:{c:'mg',adv:1,r:'dps',n:'星輝射線',el:'聖',m:[2.4,.3],sp:[22,1.8],cast:[1.1,.04],range:5,hits:lv=>2+F(lv/2),magic:1,aoe:lv=>.45+.03*lv,pre:{reson:3}},
 overload:{c:'mg',adv:1,r:'dps',n:'魔力超載',buff:1,sp:[34,2],dur:[60,6],pre:{reson:4},eff:lv=>({matkP:.12+.024*lv,cast:.04+.006*lv}),desc:lv=>`MATK +${R((12+2.4*lv)*10)/10}%、詠唱時間 -${R((4+.6*lv)*10)/10}%`},
 manaFlow:{c:'mg',adv:1,r:'dps',n:'魔泉湧流',buff:1,sp:[28,1.5],dur:[60,6],pre:{star:4},eff:lv=>({spReg:.3+.06*lv,spCut:.05+.015*lv,crit:3+.9*lv}),desc:lv=>`SP 回復 +${30+6*lv}%、技能 SP 消耗 -${R((5+1.5*lv)*10)/10}%、爆擊率 +${R((3+.9*lv)*10)/10}%`},
 supernova:{c:'mg',adv:1,r:'dps',n:'星蝕崩落',el:'暗',m:[6.5,.8],sp:[65,4],cast:[2.4,.08],range:5,hits:lv=>4+lv,cd:22,magic:1,aoe:()=>.75,job:35,pre:{arcBolt:5,overload:5}},

 // ── 二轉輔助（各 9 招，0 攻擊技：三派系互不重疊）──
 // 1. 戰旗統帥（前中排攻防戰旗＋物理護盾＋群體破防＋比例群補）
 banner:{c:'sw',adv:1,r:'sup',n:'戰旗：鋒銳',pbuff:1,sp:[22,1.5],dur:[60,6],pre:{might:10},eff:lv=>({atkP:.07+.02*lv,matkP:.07+.02*lv}),desc:lv=>`ATK、MATK +${7+2*lv}%`},
 guard:{c:'sw',adv:1,r:'sup',n:'戰旗：堅守',pbuff:1,sp:[22,1.5],dur:[60,6],pre:{taunt:10},eff:lv=>({def:10+3.5*lv,regen:.15+.04*lv}),desc:lv=>`DEF +${R(10+3.5*lv)}、HP 回復 +${15+4*lv}%`},
 command:{c:'sw',adv:1,r:'sup',n:'指揮精通',pas:1,pre:{swm:10},eff:lv=>({buffDur:.05*lv,atkF:2*lv,hpP:.03*lv,def:1.5*lv}),desc:lv=>`增益持續時間 +${5*lv}%、ATK +${2*lv}、HP +${3*lv}%、DEF +${R(1.5*lv)}`},
 rallyAura:{c:'sw',adv:1,r:'sup',n:'戰旗：疾行',pbuff:1,sp:[24,1.5],dur:[60,6],pre:{banner:3},eff:lv=>({aspd:.05+.012*lv,flee:5+1.5*lv}),desc:lv=>`攻擊間隔 -${R((5+1.2*lv)*10)/10}%、FLEE +${R(5+1.5*lv)}`},
 warCry:{c:'sw',adv:1,r:'sup',n:'戰吼：破陣',debuff:1,aoeDeb:1,sp:[18,1.2],cd:10,cast:[0,0],range:9,pre:{banner:3,quake:3},deb:lv=>({def:.14+.022*lv,taken:.08+.015*lv}),dDur:9},
 rally:{c:'sw',adv:1,r:'sup',n:'激勵吶喊',heal:[.12,.025],ratio:1,all:1,sp:[28,2],cd:18,cast:[0,0],pre:{guard:3}},
 ironOrder:{c:'sw',adv:1,r:'sup',n:'鐵壁號令',pbuff:1,pabsorbHp:lv=>.08+.012*lv,sp:[28,1.5],cd:20,dur:[45,4.5],pre:{guard:5},eff:lv=>({taken:.04+.008*lv}),desc:lv=>`全隊獲得 ${R((8+1.2*lv)*10)/10}% 最大 HP 護盾、受到傷害 -${R((4+.8*lv)*10)/10}%`},
 tactics:{c:'sw',adv:1,r:'sup',n:'戰術指揮',pas:1,pre:{command:4},eff:lv=>({spReg:.06*lv,hpP:.025*lv,def:2*lv,exp:.005*lv}),desc:lv=>`SP 回復 +${6*lv}%、HP +${R(2.5*lv*10)/10}%、DEF +${2*lv}、經驗值 +${R(.5*lv*10)/10}%`},
 victory:{c:'sw',adv:1,r:'sup',n:'凱歌',heal:[.28,.032],ratio:1,all:1,cleanse:1,sp:[45,2.5],cd:26,cast:[0,0],job:35,pre:{rally:5,warCry:5}},

 // 2. 聖詠祭司（純保人生命線：最強治療＋復活＋淨化＋全隊魔盾＋全抗減傷＋降敵攻擊；不給團隊增傷）
 heal2:{c:'mg',adv:1,r:'sup',n:'治癒術',heal:[2.4,.38],sp:[15,1.5],cast:[.75,0],pre:{heal1:10}},
 bless:{c:'mg',adv:1,r:'sup',n:'聖光加護',pbuff:1,sp:[24,1.5],dur:[60,6],pre:{focus:10},eff:lv=>({def:8+3*lv,resAll:.02+.01*lv,hit:2*lv}),desc:lv=>`DEF +${8+3*lv}、全屬性抗性 +${2+lv}%、HIT +${2*lv}`},
 grace:{c:'mg',adv:1,r:'sup',n:'神恩',pas:1,pre:{medit:10,echo:5},eff:lv=>({healP:.05*lv,spP:.035*lv,spReg:.06*lv}),desc:lv=>`治療量 +${5*lv}%、SP 上限 +${R(3.5*lv*10)/10}%、SP 回復 +${6*lv}%`},
 mass:{c:'mg',adv:1,r:'sup',n:'群體治癒',heal:[1.7,.26],all:1,sp:[28,2.2],cast:[1.6,0],pre:{heal2:4}},
 revive:{c:'mg',adv:1,r:'sup',n:'復活術',rev:lv=>.4+.05*lv,sp:[38,0],cast:[2,0],cd:15,pre:{heal2:5}},
 sanctuary:{c:'mg',adv:1,r:'sup',n:'聖域',pbuff:1,sp:[28,1.5],dur:[60,6],pre:{bless:3},eff:lv=>({regen:.25+.05*lv,taken:.05+.01*lv,resAll:.01*lv}),desc:lv=>`HP 回復 +${25+5*lv}%、受到傷害 -${5+lv}%、全屬性抗性 +${lv}%`},
 holyWard:{c:'mg',adv:1,r:'sup',n:'聖光壁壘',pbuff:1,pabsorb:lv=>.45+.08*lv,sp:[32,1.8],cd:24,dur:[45,4.5],pre:{bless:4},eff:lv=>({aoeRed:.05+.012*lv}),desc:lv=>`全隊獲得 ${45+8*lv}% MATK 護盾、首領大招與蓄力減傷 +${R((5+1.2*lv)*10)/10}%`},
 penance:{c:'mg',adv:1,r:'sup',n:'懺悔烙印',debuff:1,aoeDeb:1,sp:[18,1.2],cd:10,cast:[.5,0],range:6,pre:{grace:4},deb:lv=>({atk:.12+.018*lv}),dDur:10},
 miracle:{c:'mg',adv:1,r:'sup',n:'晨鐘奇蹟',heal:[.42,.048],ratio:1,all:1,revAll:1,cleanse:1,sp:[70,3.5],cd:34,cast:[1.3,0],job:35,pre:{mass:5,revive:5}},

 // 3. 吟遊詩人（節奏攻速＋最強回魔回血＋獨家豐收＋最強全場易傷破防；0 補血 0 護盾）
 song1:{c:'ar',adv:1,r:'sup',n:'疾風之歌',pbuff:1,sp:[22,1.5],dur:[60,6],pre:{eye:10},eff:lv=>({aspd:.06+.014*lv,cast:.06+.014*lv}),desc:lv=>`攻擊間隔與詠唱時間 -${R((6+1.4*lv)*10)/10}%`},
 song3:{c:'ar',adv:1,r:'sup',n:'安魂曲',pbuff:1,sp:[22,1.5],dur:[60,6],pre:{dbl:10},eff:lv=>({regen:.25+.05*lv,spReg:.25+.05*lv}),desc:lv=>`HP／SP 回復 +${25+5*lv}%`},
 encore:{c:'ar',adv:1,r:'sup',n:'安可',pas:1,pre:{arm:10},eff:lv=>({buffDur:.05*lv,spReg:.06*lv,hpP:.025*lv}),desc:lv=>`增益持續時間 +${5*lv}%、SP 回復 +${6*lv}%、HP +${R(2.5*lv*10)/10}%`},
 song2:{c:'ar',adv:1,r:'sup',n:'豐收之歌',pbuff:1,sp:[26,1.5],dur:[60,6],pre:{encore:3},eff:lv=>({exp:.05+.01*lv,drop:.06+.012*lv}),desc:lv=>`經驗值 +${5+lv}%、掉寶率 +${R((6+1.2*lv)*10)/10}%`},
 battleHymn:{c:'ar',adv:1,r:'sup',n:'戰歌',pbuff:1,sp:[24,1.5],dur:[60,6],pre:{song1:3},eff:lv=>({atkP:.05+.012*lv,matkP:.05+.012*lv,crit:lv*.8}),desc:lv=>`ATK、MATK +${R((5+1.2*lv)*10)/10}%、爆擊率 +${R(lv*8)/10}%`},
 serenade:{c:'ar',adv:1,r:'sup',n:'微風小夜曲',pbuff:1,sp:[24,1.5],dur:[60,6],pre:{song3:3},eff:lv=>({flee:8+2*lv,taken:.04+.008*lv}),desc:lv=>`FLEE +${8+2*lv}、受到傷害 -${R((4+.8*lv)*10)/10}%`},
 dissonance:{c:'ar',adv:1,r:'sup',n:'不協和音',debuff:1,aoeDeb:1,sp:[16,1.2],cd:9,cast:[.3,0],range:9,pre:{song1:4,storm:5},deb:lv=>({def:.15+.02*lv,slow:.12+.018*lv}),dDur:9},
 lullaby:{c:'ar',adv:1,r:'sup',n:'迷霧詠嘆',debuff:1,aoeDeb:1,sp:[16,1.2],cd:10,cast:[.3,0],range:9,pre:{song3:4},deb:lv=>({atk:.1+.015*lv,blind:.1+.015*lv}),dDur:10},
 finale:{c:'ar',adv:1,r:'sup',n:'終曲・晨鐘',debuff:1,aoeDeb:1,sp:[40,2],cd:20,cast:[.6,0],range:9,job:35,pre:{dissonance:5,battleHymn:5},deb:lv=>({taken:.22+.022*lv,def:.2}),dDur:12}
};
const ADV={blv:45,jlv:40};   // 二轉條件
const NAMES=['艾琳','巴克','希拉','托爾','米亞','凱恩','露娜','葛雷','諾娃','雷歐','薇拉','索恩','琥珀','杰德','芙蘿'];
const NAMES_M=['巴克','托爾','凱恩','葛雷','雷歐','索恩','杰德'],NAMES_F=NAMES.filter(n=>!NAMES_M.includes(n)),SEX={m:'男',f:'女'};
const hireCost=()=>1000+S.blv*150;   // 舊版傭兵的退款金額（只給很舊的存檔用）
/* ---------- 組隊（仿 RO 的隊伍招募） ----------
   資料結構預留給之後的伺服器：伺服器會回傳每張獵場的隊伍列表，申請送給隊長同意。
   目前是單機版，列表由遊戲產生，隊長的回覆也是模擬的；入隊後隊員會實際參戰（見 party.js）。
   隊伍：{id,name,leader,map,lv:[min,max],exp:'even'|'each',max,need,members:[{name,cls,g,lv,adv,route}]} */
const PT_MAX=6,PT_NAMES=['晨光小隊','銀鐘冒險團','苔原獵人','鏽岩挖礦團','灰燼遠征隊','霜牙討伐隊','星墜探索隊','夜鶯之翼','麥穗互助會','曙光騎士團','風笛旅團','白鷺同行會','琥珀獵團','雪松巡守隊','微光結社'];
const ptPeople=()=>[...NAMES,...NPCN.filter(n=>!/學徒|旅人|詩人/.test(n))];
let BOARD=null,boardKey='';
function ptBoard(){const key=(S.ptSeed||0)+'|'+F(S.gt/600);if(BOARD&&boardKey===key)return BOARD;boardKey=key;BOARD={};
 const rnd=mulb(((S.ptSeed||0)+1)*7919+F(S.gt/600)*104729),pk=a=>a[F(rnd()*a.length)],used=new Set(),PP=ptPeople();
 for(const id in MAPS){const M=MAPS[id];if(M.town)continue;const lo=M.lo,hi=+(M.r.match(/(\d+)\D*$/)||[0,lo+10])[1],np=2+F(rnd()*2);BOARD[id]=[];
  for(let i=0;i<np;i++){let nm=pk(PT_NAMES);while(used.has(nm)&&used.size<PT_NAMES.length)nm=pk(PT_NAMES);used.add(nm);
   const base=lo+F(rnd()*Math.max(1,hi-lo)),mn=Math.max(1,base-5-F(rnd()*6)),mx=base+5+F(rnd()*8),cnt=1+F(rnd()*4),mem=[];
   for(let j=0;j<cnt;j++){const cls=pk(['sw','mg','ar']),lv=clamp(base+F(rnd()*9)-4,1,LV_CAP),adv=lv>=50||(lv>=45&&rnd()<.7);
    mem.push({name:pk(PP),cls,g:rnd()<.5?'m':'f',lv,adv,route:adv?pk(['tank','dps','sup']):null})}
   const roles=new Set(mem.map(m=>m.adv?m.route:m.cls==='sw'?'tank':m.cls==='mg'?'sup':'dps')),need=['tank','sup','dps'].filter(r=>!roles.has(r));
   BOARD[id].push({id:`p${id}${i}_${key}`,name:nm,leader:mem[0].name,map:id,lv:[mn,mx],exp:rnd()<.75?'even':'each',max:PT_MAX,need:need.slice(0,2),members:mem,demo:1})}}
 return BOARD}
const ptFind=id=>{const b=ptBoard();for(const k in b){const p=b[k].find(p=>p.id===id);if(p)return p}return null};
function ptCheck(p){if(S.pt)return'你已經在隊伍裡了';if(p.members.length>=p.max)return'隊伍已滿';if(S.blv<p.lv[0]||S.blv>p.lv[1])return`等級要在 Lv ${p.lv[0]}–${p.lv[1]}`;return''}
function ptResolve(){const a=S.ptApp;if(!a||S.gt<a.at)return;S.ptApp=null;const p=ptFind(a.id)||a.snap;if(!p)return;
 const why=ptCheck(p),ok=!why&&Math.random()<.8;
 if(!ok){log('party',`「${p.name}」的隊長${p.leader}婉拒了你的申請${why?`（${why}）`:'（隊伍想找別的職業）'}。`);return}
 S.pt={...p,members:[...p.members],lv0:S.blv};S.bossH={};syncParty();BOARD=null;log('party',`✦ 「${p.name}」的隊長${p.leader}同意了你的申請，你加入了隊伍！獵場：${MAPS[p.map].n}。`,1);
 S.hunt=p.map;if(S.map!==p.map&&!busy()&&A.ph!=='fight'){travel(p.map)}}
const ptRole=m=>m.adv?m.route:m.cls==='sw'?'tank':m.cls==='mg'?'sup':'dps';

/* ---------- 物品 ---------- */
const ITEMS={
 red:{n:'草藥酊劑',t:'use',hp:50,buy:50,price:25,w:2},
 orange:{n:'修道院藥酒',t:'use',hp:160,buy:200,price:100,w:3},
 elixir:{n:'潮汐精釀',t:'use',hp:400,buy:1000,price:500,w:3,loc:1},
 starhp:{n:'星輝聖露',t:'use',hp:900,buy:3200,price:1600,w:4,loc:1},
 blue:{n:'薰衣草精露',t:'use',sp:60,buy:500,price:250,w:4},
 mana2:{n:'海藍魔泉',t:'use',sp:160,buy:1200,price:600,w:4,loc:1},
 mana3:{n:'星辰靈液',t:'use',sp:360,buy:2800,price:1400,w:4,loc:1},
 berry:{n:'野莓',t:'use',hp:25,price:10,w:1},
 stone:{n:'淬火石',t:'ref',buy:400,price:200,w:2},
 cap:{n:'菇傘碎片',t:'mat',price:36,w:1},fur:{n:'獸毛',t:'mat',price:55,w:1},goo:{n:'黏液',t:'mat',price:65,w:1},
 shell:{n:'甲殼',t:'mat',price:120,w:2},moss:{n:'苔蘚',t:'mat',price:145,w:1},twig:{n:'樹精枝',t:'mat',price:190,w:2},
 wing:{n:'蝙蝠翅',t:'mat',price:230,w:1},ore:{n:'鏽礦石',t:'mat',price:290,w:5},core:{n:'熔岩核',t:'mat',price:450,w:3},
 ash:{n:'灰燼羽',el:'火',t:'mat',price:530,w:1},fang:{n:'霜牙',t:'mat',price:460,w:2},ice:{n:'冰晶',t:'mat',price:580,w:2},
 dust:{n:'星屑',t:'mat',price:475,w:1},shard:{n:'遺跡碎片',t:'mat',price:560,w:3},
 coin:{n:'古代硬幣',t:'mat',price:1500,w:1},
 // 武器：hd 1＝單手、2＝雙手（雙手會佔住左手）
 sw1:{n:'木劍',t:'eq',slot:'weapon',hd:1,cls:'sw',atk:10,lv:1,price:20,w:40},
 sw2:{n:'鐵劍',t:'eq',slot:'weapon',hd:1,cls:'sw',atk:38,lv:12,buy:1800,price:450,w:60},
 swg1:{n:'雙手闊劍',t:'eq',slot:'weapon',hd:2,cls:'sw',atk:52,lv:15,price:900,w:90},
 swb:{n:'騎士長劍',t:'eq',slot:'weapon',hd:1,cls:'sw',atk:68,lv:28,price:2000,w:70},
 sw3:{n:'霜鐵大劍',t:'eq',slot:'weapon',hd:2,cls:'sw',atk:95,lv:40,price:6000,w:90},
 swg2:{n:'熔岩巨劍',t:'eq',el:'火',slot:'weapon',hd:2,cls:'sw',atk:128,lv:48,price:8000,w:110},
 sw4:{n:'星鋼劍',t:'eq',slot:'weapon',hd:1,cls:'sw',atk:150,lv:60,price:12000,w:95},
 swg3:{n:'隕鐵巨劍',t:'eq',el:'聖',slot:'weapon',hd:2,cls:'sw',atk:200,lv:72,price:16000,w:120},
 st1:{n:'樺木杖',t:'eq',slot:'weapon',hd:2,cls:'mg',atk:6,matk:18,lv:1,price:20,w:30},
 st2:{n:'星輝法杖',t:'eq',slot:'weapon',hd:2,cls:'mg',atk:12,matk:58,lv:12,buy:2200,price:550,w:40},
 st3:{n:'霜語法杖',t:'eq',el:'水',slot:'weapon',hd:2,cls:'mg',atk:20,matk:150,lv:40,price:6000,w:50},
 st4:{n:'天穹法杖',t:'eq',el:'聖',slot:'weapon',hd:2,cls:'mg',atk:25,matk:230,lv:60,price:12000,w:55},
 wd1:{n:'橡木短杖',t:'eq',slot:'weapon',hd:1,cls:'mg',atk:5,matk:30,lv:14,buy:1600,price:400,w:20},
 wd2:{n:'晶石魔杖',t:'eq',el:'地',slot:'weapon',hd:1,cls:'mg',atk:10,matk:85,lv:36,price:4500,w:25},
 wd3:{n:'星語魔杖',t:'eq',slot:'weapon',hd:1,cls:'mg',atk:15,matk:135,lv:58,price:10000,w:25},
 bw1:{n:'練習弓',t:'eq',slot:'weapon',hd:2,cls:'ar',atk:12,lv:1,price:20,w:35},
 bw2:{n:'獵人長弓',t:'eq',slot:'weapon',hd:2,cls:'ar',atk:42,lv:12,buy:2000,price:500,w:50},
 bw5:{n:'樺木反曲弓',t:'eq',slot:'weapon',hd:2,cls:'ar',atk:70,lv:26,price:2200,w:55},
 bw3:{n:'鷹羽弓',t:'eq',slot:'weapon',hd:2,cls:'ar',atk:100,lv:40,price:6000,w:60},
 bw6:{n:'熔岩長弓',t:'eq',el:'火',slot:'weapon',hd:2,cls:'ar',atk:130,lv:50,price:8000,w:60},
 bw4:{n:'流星弓',t:'eq',el:'火',slot:'weapon',hd:2,cls:'ar',atk:160,lv:60,price:12000,w:65},
 bw7:{n:'星痕弓',t:'eq',el:'聖',slot:'weapon',hd:2,cls:'ar',atk:205,lv:72,price:16000,w:65},
 // 左手：盾牌（劍士）、魔導書（法師）
 sh1:{n:'木盾',t:'eq',slot:'shield',cls:'sw',def:3,lv:1,price:15,w:30},
 sh2:{n:'鐵皮盾',t:'eq',slot:'shield',cls:'sw',def:7,lv:14,buy:1500,price:380,w:50},
 sh3:{n:'蟹殼圓盾',t:'eq',el:'水',slot:'shield',cls:'sw',def:12,lv:27,price:2400,w:55},
 sh4:{n:'龍鱗盾',t:'eq',el:'火',slot:'shield',cls:'sw',def:18,b:{vit:2},lv:45,price:6000,w:60},
 sh5:{n:'冰晶塔盾',t:'eq',el:'水',slot:'shield',cls:'sw',def:24,lv:57,price:9500,w:80},
 sh6:{n:'星紋聖盾',t:'eq',el:'聖',slot:'shield',cls:'sw',def:32,b:{vit:3},lv:72,price:15000,w:75},
 bk1:{n:'入門魔導書',t:'eq',slot:'shield',cls:'mg',matk:10,def:4,b:{int:1},lv:12,buy:1200,price:300,w:15},
 bk2:{n:'元素法典',t:'eq',slot:'shield',cls:'mg',matk:26,def:8,b:{vit:1},lv:35,price:4000,w:20},
 bk3:{n:'星象秘典',t:'eq',el:'水',slot:'shield',cls:'mg',matk:42,def:13,b:{int:2,vit:2},lv:60,price:11000,w:20},
 // 頭部、腿部
 hd1:{n:'布帽',t:'eq',slot:'head',def:2,lv:1,price:10,w:5},
 hd2:{n:'皮帽',t:'eq',slot:'head',def:5,lv:10,buy:500,price:120,w:10},
 hd7:{n:'尖頂法帽',t:'eq',slot:'head',def:3,b:{int:2},lv:18,price:900,w:5},
 hd3:{n:'鐵盔',t:'eq',slot:'head',def:10,lv:25,buy:2200,price:550,w:30},
 hd4:{n:'灰燼頭巾',t:'eq',el:'火',slot:'head',def:8,flee:5,lv:34,price:2800,w:8},
 hd5:{n:'霜狼頭冠',t:'eq',el:'水',slot:'head',def:14,b:{vit:2},lv:50,price:6500,w:20},
 hd6:{n:'星紋盔',t:'eq',slot:'head',def:20,lv:66,price:11000,w:30},
 lg1:{n:'布褲',t:'eq',slot:'legs',def:2,lv:1,price:10,w:8},
 lg2:{n:'皮褲',t:'eq',slot:'legs',def:5,lv:8,buy:450,price:110,w:15},
 lg7:{n:'遊俠緊身褲',t:'eq',slot:'legs',def:5,b:{agi:2},lv:18,price:900,w:10},
 lg3:{n:'鏈甲護腿',t:'eq',slot:'legs',def:11,lv:25,buy:2400,price:600,w:40},
 lg4:{n:'蟲殼腿甲',t:'eq',el:'地',slot:'legs',def:15,lv:36,price:3800,w:45},
 lg5:{n:'霜狼皮褲',t:'eq',el:'水',slot:'legs',def:18,flee:6,lv:52,price:7000,w:25},
 lg6:{n:'星紋腿甲',t:'eq',slot:'legs',def:24,lv:66,price:11000,w:45},
 // 鞋子：防禦比頭部、腿部低，偏閃避；沒有卡片孔
 ft1:{n:'布靴',t:'eq',slot:'foot',def:1,lv:1,price:10,w:4},
 ft2:{n:'皮靴',t:'eq',slot:'foot',def:3,lv:10,buy:480,price:115,w:10},
 ac2:{n:'疾風靴',t:'eq',slot:'foot',b:{agi:4},lv:10,price:1200,w:15},
 ft3:{n:'鐵靴',t:'eq',slot:'foot',def:7,lv:25,buy:2200,price:550,w:30},
 ft4:{n:'風羽輕靴',t:'eq',el:'風',slot:'foot',def:6,flee:6,lv:36,price:3600,w:8},
 ft5:{n:'霜狼靴',t:'eq',el:'水',slot:'foot',def:11,flee:4,lv:52,price:6500,w:18},
 ft6:{n:'星紋靴',t:'eq',slot:'foot',def:15,lv:66,price:10500,w:30},
 ft7:{n:'湖鱗長靴',t:'eq',el:'水',slot:'foot',def:19,lv:80,price:15500,w:28},
 ft8:{n:'雷羽靴',t:'eq',el:'風',slot:'foot',def:17,b:{agi:3},lv:86,price:19000,w:15},
 ft9:{n:'暮光靴',t:'eq',el:'暗',slot:'foot',def:23,b:{agi:2,vit:2},lv:94,price:23000,w:30},
 ar1:{n:'布衣',t:'eq',slot:'armor',def:3,lv:1,price:10,w:10},
 ar2:{n:'皮甲',t:'eq',slot:'armor',def:10,lv:8,buy:600,price:150,w:40},
 ar3:{n:'鏈甲',t:'eq',slot:'armor',def:24,lv:25,buy:2800,price:700,w:80},
 ar4:{n:'灰燼披風',t:'eq',el:'火',slot:'armor',def:18,flee:12,lv:30,price:3000,w:20},
 ar5:{n:'蟲后甲殼',t:'eq',el:'地',slot:'armor',def:32,lv:30,price:4000,w:70},
 ar6:{n:'狼王毛皮',t:'eq',el:'水',slot:'armor',def:42,flee:15,lv:55,price:8000,w:40},
 ar7:{n:'星紋鎧',t:'eq',slot:'armor',def:52,lv:65,price:12000,w:90},
 ac1:{n:'幸運草飾',t:'eq',slot:'acc',b:{luk:3},lv:1,price:800,w:5},
 ac3:{n:'智慧耳環',t:'eq',slot:'acc',b:{int:4},lv:10,price:1200,w:5},
 ac4:{n:'力量腕帶',t:'eq',slot:'acc',b:{str:4},lv:10,price:1200,w:10},
 ac5:{n:'菇王冠',t:'eq',slot:'acc',b:{vit:3,luk:3},lv:10,price:1500,w:10},
 ac6:{n:'古樹之心',t:'eq',slot:'acc',b:{int:5,dex:2},lv:20,price:2500,w:5},
 ac7:{n:'龍蜥之心',t:'eq',el:'火',slot:'acc',b:{str:5,agi:3},lv:40,price:5000,w:5},
 ac8:{n:'星辰之冠',t:'eq',slot:'acc',b:{str:3,agi:3,vit:3,int:3,dex:3,luk:3},lv:70,price:15000,w:10},
 ac9:{n:'銅指環',t:'eq',slot:'acc',b:{dex:2},lv:5,price:500,w:2},
 ac10:{n:'苔石護符',t:'eq',slot:'acc',b:{vit:3},lv:20,price:1600,w:5},
 ac11:{n:'熔岩耳飾',t:'eq',el:'火',slot:'acc',b:{str:3,int:3},lv:38,price:4500,w:3},
 ac12:{n:'霜晶項鍊',t:'eq',el:'水',slot:'acc',b:{int:4,dex:3},lv:52,price:7000,w:3},
 ac13:{n:'星屑戒指',t:'eq',slot:'acc',b:{agi:3,luk:4},lv:66,price:10000,w:2},
 // ── Lv80–99：沉鐘湖沼、雷鳴高原、暮鐘聖域 ──
 pearl:{n:'沉鐘珍珠',t:'mat',price:460,w:1},bellr:{n:'鏽鐘碎片',t:'mat',price:520,w:4},
 volt:{n:'雷晶',t:'mat',price:580,w:2},plume:{n:'雷羽',t:'mat',price:620,w:1},
 dusk:{n:'暮光塵',el:'暗',t:'mat',price:700,w:1},bellc:{n:'鐘魂結晶',t:'mat',price:800,w:2},
 sw5:{n:'沉鐘騎士劍',t:'eq',el:'水',slot:'weapon',hd:1,cls:'sw',atk:185,lv:80,price:18000,w:95},
 swg4:{n:'雷鳴巨劍',t:'eq',el:'風',slot:'weapon',hd:2,cls:'sw',atk:250,lv:86,price:22000,w:125},
 sw6:{n:'暮鐘聖劍',t:'eq',el:'聖',slot:'weapon',hd:1,cls:'sw',atk:228,lv:93,price:28000,w:95},
 swg5:{n:'黃昏處刑劍',t:'eq',el:'暗',slot:'weapon',hd:2,cls:'sw',atk:305,lv:96,price:32000,w:130},
 st5:{n:'湖霧法杖',t:'eq',el:'水',slot:'weapon',hd:2,cls:'mg',atk:30,matk:290,lv:80,price:18000,w:55},
 st6:{n:'暮鐘權杖',t:'eq',el:'聖',slot:'weapon',hd:2,cls:'mg',atk:35,matk:360,lv:93,price:28000,w:60},
 wd4:{n:'雷紋魔杖',t:'eq',el:'風',slot:'weapon',hd:1,cls:'mg',atk:18,matk:180,lv:86,price:20000,w:25},
 bw8:{n:'雷鳴長弓',t:'eq',el:'風',slot:'weapon',hd:2,cls:'ar',atk:250,lv:86,price:22000,w:65},
 bw9:{n:'暮光長弓',t:'eq',el:'暗',slot:'weapon',hd:2,cls:'ar',atk:302,lv:94,price:30000,w:65},
 sh7:{n:'巨龜甲盾',t:'eq',el:'水',slot:'shield',cls:'sw',def:40,b:{vit:4},lv:85,price:20000,w:85},
 sh8:{n:'暮鐘聖盾',t:'eq',el:'聖',slot:'shield',cls:'sw',def:48,b:{vit:3,str:2},lv:94,price:28000,w:80},
 bk4:{n:'雷鳴法典',t:'eq',el:'風',slot:'shield',cls:'mg',matk:60,def:18,b:{int:3,vit:3},lv:86,price:20000,w:20},
 hd8:{n:'雷羽頭盔',t:'eq',el:'風',slot:'head',def:26,lv:82,price:16000,w:28},
 hd9:{n:'暮光冠',t:'eq',el:'暗',slot:'head',def:32,b:{int:2,dex:2},lv:94,price:24000,w:15},
 ar8:{n:'沉鐘鎧',t:'eq',el:'水',slot:'armor',def:64,lv:80,price:18000,w:95},
 ar9:{n:'雷紋法袍',t:'eq',el:'風',slot:'armor',def:50,flee:18,lv:86,price:20000,w:30},
 ar10:{n:'暮鐘聖鎧',t:'eq',el:'聖',slot:'armor',def:78,lv:94,price:30000,w:95},
 lg8:{n:'湖鱗護腿',t:'eq',el:'水',slot:'legs',def:30,lv:80,price:16000,w:40},
 lg9:{n:'暮光腿甲',t:'eq',el:'暗',slot:'legs',def:37,lv:94,price:24000,w:45},
 ac14:{n:'雷鳴耳墜',t:'eq',el:'風',slot:'acc',b:{agi:5,dex:5},lv:85,price:18000,w:3},
 ac15:{n:'沉鐘之心',t:'eq',el:'水',slot:'acc',b:{vit:6,int:4},lv:88,price:22000,w:5},
 ac16:{n:'暮鐘之戒',t:'eq',slot:'acc',b:{str:5,agi:5,vit:5,int:5,dex:5,luk:5},lv:95,price:40000,w:2}
};
const bid=k=>String(k).split(/[+~@^]/)[0], rf=k=>{const m=/\+(\d+)/.exec(k);return m?+m[1]:0}, mk=(id,r)=>r?id+'+'+r:id;
// 改強化等級但保留品質、詞條與卡片
const setRf=(k,r)=>{const s=String(k),b=bid(s),rest=s.slice(b.length).replace(/^\+\d+/,'');return b+(r?'+'+r:'')+rest};
const IT=k=>ITEMS[bid(k)], nm=k=>{const g=IT(k).t==='eq'?gi(k):null,a=g&&g.aff[0];const h=g?holes(k):0;return(a?AFF[a[0]].pre:'')+IT(k).n+(g&&g.el?'・'+g.el:'')+(rf(k)?' +'+rf(k):'')+(h?` [${h}]`:'')};
// 裝備欄位：右手、左手、頭、身、腿、鞋子、兩個飾品
const EQS=['head','body','legs','foot','lh','rh','acc1','acc2'],SLOT_OF={weapon:'rh',shield:'lh',head:'head',armor:'body',legs:'legs',foot:'foot'};
const SLOTT={shield:'左手',head:'頭部',armor:'身體',legs:'腿部',foot:'鞋子',acc:'飾品'},two=k=>!!k&&IT(k).slot==='weapon'&&IT(k).hd===2;
const defR=it=>it.slot==='armor'?2:1,bestOf=(ids,lv)=>{let r=null;for(const k of ids)if(ITEMS[k].lv<=lv)r=k;return r};

/* ---------- 怪物與地圖 ---------- */
// 魔物與地圖由各地區檔（js/region*.js）透過 addRegion() 登記，這裡只放空的容器
const MON={};
const MAPS={};
// 獵場特色：讓不同職業各有拿手的地圖
const FT={swarm:{n:'群聚',c:'tl',d:'怪物成群出沒：數量 ×1.4、HP −25%、經驗 −30%。範圍攻擊可以一次掃倒好幾隻，最吃香。',dens:1.4,hp:.75,exp:.7},
 elite:{n:'菁英巢穴',c:'gd',d:'菁英怪出現率 20%（平常 6%），菁英掉寶率加倍。單體爆發與對菁英加成（弓手首擊、殲滅者）最吃香。',elite:.2},
 hazard:{n:'險地',c:'ag',d:'怪物攻擊 +35%、命中 +6%，但經驗 +30%、掉寶 +20%。耐打、會格擋的角色（劍士、守護者）最吃香。',atk:1.35,hit:.06,exp:1.3,drop:1.2}};
// ── 獵場介面輔助 ──
let mapSel=null,mapReg=null,mapEl='';
// 地圖裡出現的魔物屬性（含首領）
const mEls=id=>{const M=MAPS[id];return[...new Set([...M.m,M.boss].filter(Boolean).map(m=>MON[m].el).filter(e=>e&&e!=='無'))]};
const mRange=id=>{const m=(MAPS[id].r.match(/(\d+)\D+(\d+)/)||[]);return[+m[1]||MAPS[id].lo||1,+m[2]||(MAPS[id].lo||1)+10]};
// 這張獵場的魔物平均能拿到幾成經驗（等級差折扣後）
const mGain=id=>{const m=MAPS[id].m;return m.reduce((a,k)=>a+lvMul(MON[k].lv),0)/(m.length||1)};
// 打不打得過：照現在的裝備、點數和同行的隊友，估算在這張獵場打倒一隻平均要幾秒（t）、會掉自己幾成 HP（r，1 = 一整條血）
// 只看主角設定要打的魔物；增益、藥水、範圍技能都不算（法師後期靠技能倍率，另外加成），是用來比較地圖的粗估值
function mapRisk(id){const ft=mft(id),off=S.wl[id]||[],on=MAPS[id].m.filter(k=>!off.includes(k)),ms=on.length?on:MAPS[id].m;
 const mem=allies().map(x=>{const ch=x===S?{...S,buffs:{},ail:null,set:null}:chOf(x);return[ch,der(ch)]}),n=mem.length,pt=!!S.pt,up=n>1&&!pt,[tc,td]=mem.reduce((a,b)=>b[1].threat>a[1].threat?b:a),tl=tc.blv||S.blv,hit1=(c,d,lv)=>mATK(lv)*MOB_ATK(lv)*GAP_ATK(lv-(c.blv||S.blv))*(ft.atk||1)*(1-d.def/(d.def+defK(lv)))*d.taken/d.maxhp;const w1=[];let T=0,Rk=0,One=0;
 for(const k of ms){const M=MON[k],lv=M.lv,g=lv-tl;let dps=0;
  for(const[c,d]of mem){const mg=c.cls==='mg',hit=mg?1:clamp(.85+(d.hit-(lv*1.3+5))*.01,.3,.98),cr=Math.min(100,d.crit)/100,df=lv*(mg?.4:.6);
   const raw=(mg?d.matk*d.mMul*(1+.6*clamp((lv-30)/30,0,1)):d.atk)*(60/(60+df))*d.dmgMul*d.hb*elm(d.el,M.el)*(1+(d.vs[M.sh]||0))*(1+(d.ve[M.el]||0));
   dps+=(cr*raw*(d.critDmg+(mg?MCRIT:0))+(1-cr)*Math.max(raw*.15,raw-flatDef(lv,1)))*hit/(mg?Math.max(.6,d.aspd*.6)+d.castMul:d.aspd)}
  const t=mHP(lv)*(ft.hp||1)*(1+(pt?PT_HP:mcHp(lv,n))*(n-1))/Math.max(.01,dps),hc=clamp(.8+(lv+mobAcc(lv)*HITK.v-td.flee)*.01+GAP_HIT(g)+(ft.hit||0)+(up?mcHit(lv):0),MOB_HITMIN,.97);
  const a=mATK(lv)*MOB_ATK(lv)*(1+(pt?PT_ATK:mcAtk(lv))*(n-1))*GAP_ATK(g)*(ft.atk||1)*(1-td.def/(td.def+defK(lv)))*td.taken*(1-(td.res[M.el]||0))*(1-(td.block||0)*.6);
  mem.forEach(([c,d],i)=>{const h=hit1(c,d,lv);if(i)w1[i]=(w1[i]||0)+h;else One+=h});
  T+=t;Rk+=a*hc/(1.8*(up?mcAsp(lv):1))*t/td.maxhp}
 return{t:T/ms.length,r:Rk/ms.length,one:One/ms.length,mo:Math.max(0,...w1.slice(1))/ms.length}}   // one、mo：主角、最脆的傭兵平均挨一下會掉幾成 HP（組隊時魔物也會繞過坦克）
const RISK_NO=2,RISK_HARD=1;   // 每隻平均掉超過 2 條血的地圖會常倒下；超過 1 條血就要常常坐下休息
// 練功效率：每隻的經驗 ÷ 每隻花的時間（找怪、打倒、回血）。三個係數照實測擊殺數校正，Lv 30 以前怪少又沒有範圍技能，Lv 50 後慢慢變成看回血
const EFF_K={mg:[[1,.9,12],[2.5,.4,3]],x:[[1,.9,12],[3,.2,8]]};
// Lv 25 以前另外照實跑結果校正（三個職業、12 個等級、每張獵場都跑過）：回血的時間比打倒的時間重要；法師 Lv 16 前被打斷要停很久，Lv 20 後好很多。Lv 25～30 慢慢接回上面的係數
const effW=()=>{const L=S.blv,[a,b]=EFF_K[S.cls]||EFF_K.x,u=clamp((L-30)/20,0,1),w=a.map((v,i)=>v+(b[i]-v)*u),z=clamp((L-25)/5,0,1);if(z>=1)return[...w,.55];
 const q=clamp((L-16)/4,0,1),lo=S.cls==='mg'?[1,.1+.1*q,20-18*q]:[1,.1,12];return[...w.map((v,i)=>lo[i]+(v-lo[i])*z),1-.45*z]};
// 校正係數（Lv 28～97、單人與組隊，每個場景把前 11 張獵場都實跑過）：x 菁英經驗、h 菁英血量、c 主角挨一下超過幾成 HP 就開始扣、k 扣多重、t 打倒時間、r 回血；mgp 是組隊的法師。單人法師打菁英很吃力，所以菁英經驗不加分
const EFF_C={sw:{x:1,h:.5,c:.3,k:1,t:.5,r:1},ar:{x:1,h:0,c:1,k:1,t:.5,r:1},mg:{x:0,h:0,c:.7,k:2,t:.5,r:2},mgp:{x:1,h:0,c:.7,k:1,t:1,r:.5}};
// 實際倒下的次數：每張獵場記最近的時間 rt 和倒下 rd（不含首領），升 4 級、隊伍人數變了就重新算，滿 4 小時減半，只反映最近的狀況
function mstDn(m,dt,dn){const p=S.party.length;if(m.rl==null||Math.abs(S.blv-m.rl)>=4||m.rp!==p){m.rl=S.blv;m.rp=p;m.rt=0;m.rd=0}m.rt+=dt;m.rd+=dn;if(m.rt>14400){m.rt/=2;m.rd/=2}}
// 最近每小時倒下幾次；紀錄太舊，或還沒打滿 10 分鐘又沒倒過幾次就不算
const dnRate=id=>{const m=S.mst[id];return!m||m.rl==null||Math.abs(S.blv-m.rl)>=4||m.rp!==S.party.length||m.rt<600&&m.rd<3?0:m.rd/Math.max(m.rt,600)*3600},DN_OK=3,dnK=id=>1/(1+Math.max(0,dnRate(id)-DN_OK)*.08);
const mEff=id=>{const M=MAPS[id].m,f=mft(id),k=mapRisk(id),w=effW(),C=EFF_C[S.cls==='mg'&&S.party.length?'mgp':S.cls]||EFF_C.sw,z=clamp((S.blv-25)/5,0,1);
 let xp=0,xe=0,te=0;for(const m of M){const l=MON[m].lv,e=mEXP(l)*lvMul(l),ep=S.set.noElite?0:f.elite||ELITE;xp+=e;xe+=e*(1+C.x*ep*(eliteX(l)-1));te+=1+C.h*ep*(2.8*ELITE_HP(l)-1)}
 const n=M.length,fx=(f.exp||1)/n,hard=k.r>=RISK_HARD,o=xp*fx/(w[0]+w[1]*k.t+w[2]*k.r)*(hard?w[3]:1);   // 打起來吃力的再打折，免得經驗高就排第一
 if(!z)return o*dnK(id);
 const hz=f.elite||f.atk?1.6:1,one=k.one*hz,mo=k.mo*hz,v=xe*fx/(w[0]+C.t*w[1]*k.t*te/n+C.r*w[2]*k.r)*(hard?.55:1)*(one>C.c?Math.max(.15,1-(one-C.c)*C.k):1)*(mo>1?Math.max(.5,2-mo):1);   // 有傭兵挨一下就會倒的也扣
 return(z>=1?v:o**(1-z)*v**z)*dnK(id)};   // Lv 25 以前照原本的算法，Lv 25～30 慢慢換成新的
function mDiff(id){const o=mDiff0(id);if(o.n!=='適合'&&o.n!=='偏難')return o;const r=mapRisk(id).r;
 if(r>=RISK_NO)return{n:'還太早',c:'ag',d:`等級差不多到了，但以現在的裝備和點數還打不太過，很容易倒下。${S.pts>0&&S.set.agStat==='off'?`先把剩下的 ${S.pts} 點屬性配完，`:'先換好一點的裝備、多升幾級，'}或找隊友一起來。`};
 if(r>=RISK_HARD&&o.n==='適合')return{n:'偏難',c:'gd',d:'等級剛好，但以現在的裝備和點數打起來吃力，會常常要坐下休息，記得帶夠藥水。'};
 return o}
function mDiff0(id){const[lo,hi]=mRange(id),l=S.blv;
 if(l>hi+5)return{n:'太簡單',c:'',d:'這裡的怪物都比你低很多，經驗會打折，建議往更高等的地圖走。'};
 if(l>=lo&&mGain(id)<.55)return{n:'偏簡單',c:'',d:'這裡的怪物大多比你低不少，經驗會打折；想練等可以往更高等的獵場走。'};
 if(l>=lo)return{n:'適合',c:'tl',d:'等級剛好，打得動也有足夠的經驗。'};
 if(l>=lo-4)return{n:'偏難',c:'gd',d:'怪物稍微比你強，經驗較多但比較容易受傷，記得帶夠藥水。'};
 return{n:'危險',c:'ag',d:'怪物比你高出許多，命中和傷害都會大幅提高，很容易倒下。'}}
const mst=()=>S.mst[S.map]||(S.mst[S.map]={t:0,b:0,k:0,d:0});
const CLS_FT={sw:'hazard',mg:'swarm',ar:'elite'};
const mRec=id=>CLS_FT[S.cls]===MAPS[id].ft&&['適合','偏難'].includes(mDiff(id).n);
function monPic(T,k='normal',bx){const L=MON_LAY[T.n];if(L&&L.s)return`<img src="魔物圖/${T.n}.png" alt="" loading="lazy">`;
 // 只有兩排動作圖的魔物：用待機第一格當頭像
 if(L&&L.idle){const I=L.idle,r=I.f[0].r;let x0=1e9,y0=1e9,x1=0,y1=0;for(let i=0;i<r.length;i+=4){x0=Math.min(x0,r[i]);y0=Math.min(y0,r[i+1]);x1=Math.max(x1,r[i]+r[i+2]);y1=Math.max(y1,r[i+1]+r[i+3])}
  const box=bx||(k==='boss'?86:76),sc=Math.min(box/(x1-x0),box/(y1-y0)),src=I.src||(I.one?`魔物動作/${T.n}_動作.png`:`魔物動作/${T.n}_待機.png`);
  return`<span class="mcrop" style="width:${((x1-x0)*sc).toFixed(1)}px;height:${((y1-y0)*sc).toFixed(1)}px;background:url('${src}') ${(-x0*sc).toFixed(1)}px ${(-y0*sc).toFixed(1)}px/${(I.w*sc).toFixed(1)}px ${(I.h*sc).toFixed(1)}px no-repeat"></span>`}
 return monSVG(T,k)}
function dropChip(k,r,q){const it=ITEMS[k];if(!it)return'';const ru=ruleOf(k).r,rt=q?`×${q}`:`${(r*100).toFixed(r<.001?3:r<.01?2:r<.05?1:0)}%`,cl=it.uniq?' uniq':it.rare?' rare':'';
 return`<span class="dch${cl}" title="${it.n}：${it.uniq?'首領特有秘寶・':it.rare?'首領稀有材料・':''}回城時${RULE_N[ru]}">${itIcon(k,22)}<span>${it.uniq?'✦ ':''}${it.n}</span><small>${rt}</small><i class="${ru}">${{keep:'留',sell:'賣',stor:'存',salv:'拆'}[ru]}</i></span>`}
const gapPill=lv=>{const g=lv-S.blv;if(g>=5)return`<span class="pill ${g>=10?'ag':'gd'}" title="怪物傷害 ×${GAP_ATK(g).toFixed(2)}、命中 +${R(GAP_HIT(g)*100)}%">高 ${g} 級・經驗 ×${lvMul(lv).toFixed(2)}${g>=10?'・危險':''}</span>`;if(g<=-6)return`<span class="pill">低 ${-g} 級・經驗 ×${lvMul(lv).toFixed(2)}</span>`;return''};
const mft=id=>FT[MAPS[id||S.map]?.ft]||{};
// 等級差：怪物比你高越多，打你越痛、越容易命中，但經驗與掉寶也越多
const GAP_ATK=g=>g>2?Math.min(2.2,1+(g-2)*.06):Math.max(.6,1+Math.min(0,g)*.02), GAP_HIT=g=>g>2?(g-2)*.015:0, GAP_DROP=g=>g>0?Math.min(1.45,1+g*.03):1;
const DEATH_EXP=.01,CHG_WIND=1.2,CHG_MUL=2.5;
const SPD={blob:.7,mush:.7,beast:.45,bug:.65,golem:.8,fly:.4,crab:.6,fish:.5,serpent:.55,plant:.9,ghost:.5,human:.55};
const HOVER=new Set(['fly','ghost','fish']);   // 浮在半空中的體型
const lvT=T=>lv=>{if(lv<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(lv<=T[i][0]){const[a,x]=T[i-1],[b,y]=T[i];return x+(y-x)*(lv-a)/(b-a)}return T[T.length-1][1]};
// 首腦：帶著 2～3 隻同種手下的菁英
const AFX={狂暴:{hp:2.5,atk:1.6},堅硬:{hp:4,def:1.6},迅捷:{hp:2.5,aspd:.6,spd:.6},首腦:{hp:2.4,atk:1.2,lead:1}};
// RO 風格的威脅度：chg 菁英開打後多久第一次蓄力；sv 手下的血量、經驗、掉落倍率；首領血量剩 call 時召喚、剩 ph2 時換招；resA 屬性抗性對全場大招的效果
const lvR=(...a)=>v=>lvT(a)(v);
const RO={chg:[.8,1.4],sv:{hp:.5,exp:.55,drop:.5},call:[.75,.5,.25],callN:[2,3],ph2:.5,resA:.9,cap:.4,ice:1,lead:1,hpK:lvR([45,1],[49,.6],[58,.44],[64,.76],[70,.8],[78,.58],[86,.54],[94,.68],[105,.66]),aoeK:lvR([1,.85]),atkK:1};
// 法師的風險：cast 大範圍魔法的詠唱倍率；sense 主動怪會感應詠唱衝過來；brk 詠唱中被打到、整招中斷的機率；sp 中斷時損失的 SP 比例；flee 迴避倍率；wait 中斷後幾秒內改用短詠唱
const MGK={cast:1,sense:0,brk:.4,sp:.5,flee:1,wait:4,guard:1,coatSp:.5};
// 主動怪的視野：進到視野（sightOf）內、中間沒有障礙就立刻衝過來（rest：坐下休息時最多看這麼遠）
// 魔物的命中：一般裝備都會帶一些迴避，魔物的命中隨等級跟上，沒點敏捷的人大約閃兩成，迴避要靠敏捷
// 新手地圖的視野比較短：Lv 15 以下 5 格，Lv 40 起 9 格
const AGG={s:lvT([[15,5],[40,9]]),rest:7},sightOf=e=>AGG.s(MON[e.id].lv),mobAcc=lvT([[20,0],[48,8],[70,17],[85,36],[95,43],[110,52]]),HITK={v:.8};
const ALT_AIL={火:'poison',水:'slow',風:'weak',地:'brk',聖:'curse',暗:'curse',無:'brk'};
// 半血後交替使用的第二招：全場型改成突襲後排，單體型改成全場衝擊
const bossAlt=id=>{const k=bossSk(id).kind,a=ALT_AIL[MON[id].el]||'brk';return k==='aoe'||k==='multi'?{kind:'snipe',st:.62,m:.42,ail:a,ailP:.7,ailT:'st',n:'奇襲'}:{kind:'aoe',m:.72,ail:a,ailP:.5,ailT:'all',n:'怒濤'}};
// 首領：血量、攻擊、防禦倍率；aspd 攻擊間隔；sk 大招間隔；pt 每多一名隊員的血量加成；rage 狂怒後攻擊倍率；crush 狂怒後破甲重擊間隔與倍率
// 大招 aoe／aoeR：直接扣最大 HP 的比例（狂怒後用 aoeR）；split：隊伍人數越多，首領的一般攻擊略微分散（每多一人乘上這個倍率）
const BOSS_LONG=120;   // 預設久戰狂暴基準秒數（依各首領機制而異）
// sync 首領威壓：隊伍等級比首領高時，首領的血量、攻擊與命中也跟著提高（等級差的幾成），所以還是要靠裝備；soft 非坦克受到的單體傷害；solo 單人挑戰時再乘上這個、soloHp 單人挑戰時的首領血量；vr 單體傷害的浮動幅度
const BOSS={sync:0.5,soft:0.35,solo:0.15,soloHp:1.8,vr:0.25,hp:40,atk:4.4,def:1.8,aspd:1.2,sk:6.5,aoe:.76,aoeR:1.08,pt:0.5,rage:1.38,split:.94,crush:9,crushM:1.65};
// 三大首領輸出檢定機制（混用於 27 隻首領，增加打王變化）：
// A enrage 狂暴競速：限時後每 20 秒疊層，普攻與全場大招同步暴漲
// B regen  再生護盾：週期展開限時護盾（打破易傷 +25%，未破引爆 1.35× 大招），狂怒後每 8 秒自回 2% HP
// C hybrid 終焉壓迫：120 秒久戰狂暴 ＋ 狂怒後大招加速（5.2s）且每 10 秒自回 1.2% HP
const BOSS_MECH={
 enrage:{n:'狂暴競速',ic:'🔥',p:'ag',enrage:110,enrageLo:140,step:20,atkX:1.28,aoeX:1.2,d:'限時 110 秒（低階 140 秒），超時後每 20 秒疊加狂暴層數，普攻與全場大招威力持續暴漲。'},
 regen:{n:'再生護盾',ic:'🛡',p:'tl',enrage:165,enrageLo:190,step:25,atkX:1.22,aoeX:1.15,shCd:22,shHp:.08,shDur:10,regIv:8,regHp:.02,d:'每 22 秒展開 8% HP 限時結界（10 秒內擊破會令首領易傷 +25%；未破則引爆強化大招），狂怒後每 8 秒再生 2% HP。'},
 hybrid:{n:'終焉壓迫',ic:'⏳',p:'gd',enrage:120,enrageLo:150,step:20,atkX:1.25,aoeX:1.18,skR:5.2,regIv:10,regHp:.012,d:'限時 120 秒（低階 150 秒）久戰狂暴，且狂怒後全場大招間隔縮短為 5.2 秒並每 10 秒再生 1.2% HP。'}
};
const BOSS_TYPE={
 // A 狂暴競速（9 隻：掠食／狂戰進攻型）
 capking:'enrage',ratking:'enrage',millgolem:'enrage',ashboss:'enrage',sandking:'enrage',wolfking:'enrage',galeeagle:'enrage',riftdragon:'enrage',roc:'enrage',
 // B 再生護盾（9 隻：水生／植物／甲殼／晶岩護盾型）
 frogking:'regen',treeking:'regen',queen:'regen',lakelord:'regen',clawking:'regen',siren:'regen',bloomqueen:'regen',turtle:'regen',crystcolos:'regen',
 // C 終焉壓迫（9 隻：亡靈／惡魔／聖堂／終局古王與神獸型）
 abbot:'hybrid',forgelord:'hybrid',ghostcap:'hybrid',colossus:'hybrid',keeper:'hybrid',tombking:'hybrid',duskload:'hybrid',frostwolf:'hybrid',phoenix:'hybrid'
};
const bossMech=id=>BOSS_MECH[BOSS_TYPE[id]||'hybrid'];
const bossEnrageAt=id=>{const T=MON[id],M=bossMech(id);return T&&T.lv<45?M.enrageLo:M.enrage};
// 27 隻首領各自專屬的招式特徵（多段連擊／前排重擊＋餘波／異常減益／自身強化 Buff／突襲後排／抽魔／終局複合）
const BOSS_SK={
 // ── 晨鐘平原 ──
 capking:{kind:'aoe',m:.88,ail:'poison',ailP:.85,ailT:'all'},
 frogking:{kind:'aoe',m:.9,ail:'slow',ailP:.75,ailT:'all'},
 treeking:{kind:'smash',st:1.35,m:.62,ail:'slow',ailP:1,ailT:'st'},
 ratking:{kind:'multi',hits:3,m:.96,ail:'poison',ailP:.45,ailT:'all'},
 queen:{kind:'aoe',m:.86,ail:'brk',ailP:.8,ail2:'poison',ailT:'all'},
 millgolem:{kind:'multi',hits:3,m:1},
 lakelord:{kind:'aoe',m:.88,sp:.08,ail:'slow',ailP:.65,ailT:'all'},
 ashboss:{kind:'aoe',m:.86,buf:{n:'烈焰之軀',ic:'🔥',dur:6,atk:.22}},
 abbot:{kind:'aoe',m:.88,ail:'curse',ailP:.85,ailT:'all'},
 // ── 潮鐘海岸 ──
 clawking:{kind:'smash',st:1.45,m:.64,ail:'brk',ailP:1,ailT:'st'},
 sandking:{kind:'aoe',m:.88,ail:'poison',ailP:.9,ailT:'all'},
 wolfking:{kind:'aoe',m:.88,ail:'slow',ailP:.85,ailT:'all'},
 galeeagle:{kind:'snipe',st:.58,m:.58,ail:'slow',ailP:.6,ailT:'st'},
 forgelord:{kind:'aoe',m:.86,buf:{n:'熔核超載',ic:'🔥',dur:6,aspd:.25,refl:.05}},
 ghostcap:{kind:'multi',hits:3,m:.95,ail:'brk',ailP:.45,ailT:'all'},
 siren:{kind:'aoe',m:.86,ail:'weak',ailP:.85,ailT:'all'},
 colossus:{kind:'smash',st:1.45,m:.66,ail:'brk',ailP:1,ailT:'st'},
 keeper:{kind:'smash',st:1.4,m:.68,ail:'weak',ailP:.7,ailT:'all'},
 // ── 星冠高地 ──
 bloomqueen:{kind:'multi',hits:3,m:.95,ail:'weak',ailP:.5,ailT:'all'},
 turtle:{kind:'aoe',m:.88,sp:.1,ail:'slow',ailP:.65,ailT:'all'},
 riftdragon:{kind:'aoe',m:.86,ail:'poison',ailP:.6,ailT:'all',buf:{n:'烈焰之軀',ic:'🔥',dur:6,atk:.25}},
 roc:{kind:'multi',hits:3,m:1,ail:'slow',ailP:.5,ailT:'all'},
 tombking:{kind:'aoe',m:.86,ail:'curse',ailP:.6,ailT:'all',buf:{n:'死靈威壓',ic:'💀',dur:6,atk:.2,vamp:.02}},
 crystcolos:{kind:'aoe',m:.86,buf:{n:'晶岩硬化',ic:'💎',dur:6,def:.45,refl:.06}},
 duskload:{kind:'multi',hits:2,m:.92,sp:.08,ail:'weak',ailP:.75,ailT:'all'},
 frostwolf:{kind:'aoe',m:.88,ail:'slow',ailP:.9,ailT:'all'},
 phoenix:{kind:'multi',hits:2,m:.9,ail:'poison',ailP:.75,ailT:'all',buf:{n:'熾焰之翼',ic:'🔥',dur:5,aspd:.2}}
};
// 首領戰準備：回傳 [條目, 是否達成, 說明]，全部只看現在同行的隊伍
function bossPrep(id){const B=MON[id],L=allies().map(x=>{const c=chOf(x);return[x,c,der(c)]}),n=L.length,o=[],wk=ELS.filter(e=>elm(e,B.el)>1),lv=Math.min(...L.map(a=>a[1].blv||S.blv));
 if(wk.length){const k=L.filter(a=>elm(a[2].el,B.el)>1).length;o.push(['剋制武器',k>=Math.ceil(n/2),`${k}／${n} 人帶${wk.join('、')}屬性`])}
 if(B.el!=='無'){const r=L.reduce((a,b)=>a+(b[2].res[B.el]||0),0)/n;o.push([`${B.el}屬性抗性`,r>=.3,`全隊平均 ${R(r*100)}%，建議 30%`])}
 o.push(['隊伍人數',n>=3,`${n} 人，建議 3～5 人`]);
 if(B.lv>=45)o.push(['坦克與輔助',['tank','sup'].every(r=>L.some(a=>a[1].adv&&a[1].route===r)),'前排擋得住、後面有人補']);
 o.push(['等級',lv>=B.lv-2,lv>=B.lv-2?'全隊等級夠了':`最低的隊員 Lv ${lv}，首領 Lv ${B.lv}`]);return o}
const bossSk=id=>BOSS_SK[id]||{kind:'aoe',m:1};
function bossSkDesc(id){
 const s=bossSk(id),p=[];
 if(s.kind==='multi')p.push(`${s.hits} 段連續全場衝擊`);
 else if(s.kind==='smash')p.push('重擊前排主目標並震出全場餘波');
 else if(s.kind==='snipe')p.push('突襲後排／低血隊員並伴隨全場風壓');
 else p.push('全場物理與元素混合衝擊波');
 if(s.ail){const ns=[AIL[s.ail]?.n,s.ail2&&AIL[s.ail2]?.n].filter(Boolean).join('、');p.push(`${s.ailT==='st'?'對主目標':'對全隊'}施加「${ns}」`)}
 if(s.sp)p.push(`抽走全隊 ${R(s.sp*100)}% SP`);
 if(s.buf){const b=s.buf,fx=[];if(b.atk)fx.push(`攻擊 +${R(b.atk*100)}%`);if(b.def)fx.push(`防禦 +${R(b.def*100)}%`);if(b.aspd)fx.push(`攻速 +${R(b.aspd*100)}%`);if(b.refl)fx.push('反傷');if(b.vamp)fx.push(`吸取 ${R(b.vamp*100)}% HP`);p.push(`自身獲得「${b.n}」（${fx.join('・')}，${b.dur} 秒）`)}
 return p.join('，');
}
// 首領血量與攻擊的等級倍率（依多梯度配裝、滿套、附魔抗水與 +10/+12 傳說校正：中配開荒吃力，高配特化約 45–65s，+12 傳說約 35–45s 且狂怒有壓迫感）
const BOSS_LV=[[13,.45],[36,.52],[49,3.2],[56,4.1],[66,6.4],[76,9.2],[86,12.5],[95,16.5],[105,21.5]];
const bossHpF=lv=>{const T=BOSS_LV;if(lv<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(lv<=T[i][0]){const[a,x]=T[i-1],[b,y]=T[i];return x+(y-x)*(lv-a)/(b-a)}return T[T.length-1][1]};
const BOSS_ATK_LV=[[40,.72],[49,3.5],[64,5.6],[76,7.2],[90,8.8],[105,10.8]];
const bossAtkF=lv=>{const T=BOSS_ATK_LV;if(lv<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(lv<=T[i][0]){const[a,x]=T[i-1],[b,y]=T[i];return x+(y-x)*(lv-a)/(b-a)}return T[T.length-1][1]};
// 個別首領的微調 [血量, 攻擊]
// 首領實際用的等級：只看主角比首領高多少；比首領低時照原本的等級差計算
const bossSyn=lv=>lv+Math.max(0,S.blv-lv)*BOSS.sync;
const bossSoft=(m,ch)=>m.kind==='boss'&&!m.tw&&!(ch.adv?ch.route==='tank':ch.cls==='sw')?BOSS.soft*(m.n>1?1:BOSS.solo):1;
const BOSS_F={capking:[0.7,1.15],frogking:[0.64,1],treeking:[0.63,0.95],ratking:[0.6,0.9],millgolem:[0.5,0.8],queen:[0.7,0.85],lakelord:[0.53,0.9],ashboss:[0.61,0.9],abbot:[0.85,0.95],clawking:[0.68,0.9],sandking:[0.7,0.92],wolfking:[0.61,1.1],galeeagle:[0.67,1.05],forgelord:[0.58,0.97],ghostcap:[0.78,1],siren:[0.52,1],colossus:[1,1],keeper:[0.9,1],turtle:[1.12,0.92],bloomqueen:[0.95,1],roc:[1.53,1.15],riftdragon:[1.74,1],tombking:[0.8,0.96],duskload:[0.7,1.08],crystcolos:[0.84,0.93],phoenix:[1.05,1.1],frostwolf:[0.98,1.05]};
const SP_KEEP=.3,MON_ATK=1,MON_DENS=40,MON_RT=[8,6],BOSS_CD=1800, ELITE=.06, BOSS_P=.08, PT_HP=.4, PT_ATK=.1, PT_EXP=.85;
// 屬性相剋：四元素互相循環；聖、暗互相剋制，對四元素只有 0.9（泛用但上限較低）
const ELS=['火','水','風','地','聖','暗'];
const ELT={火:{地:1.5,水:.5,火:.5},水:{火:1.5,風:.5,水:.5},風:{水:1.5,地:.5,風:.5},地:{風:1.5,火:.5,地:.5},
 聖:{火:.9,水:.9,風:.9,地:.9,聖:.5,暗:1.5},暗:{火:.9,水:.9,風:.9,地:.9,暗:.5,聖:1.5}};
// 防具屬性給的抗性（同屬性的魔物攻擊傷害降低），每種屬性最多 60%
const RES_SLOT={armor:.2,shield:.15,head:.1,legs:.1,foot:.05,acc:.05},RES_CAP=.6;
const elm=(a,d)=>a==='無'?1:(ELT[a][d]??1);
const STN={str:'力量 STR',agi:'敏捷 AGI',vit:'體力 VIT',int:'智力 INT',dex:'靈巧 DEX',luk:'幸運 LUK'};
const STD={str:'劍士攻擊力、負重',agi:'攻擊速度、迴避',vit:'HP 上限與回復、防禦',int:'魔法攻擊、SP 上限與回復、治療量',dex:'命中、詠唱速度、弓手攻擊力',luk:'爆擊率、爆擊傷害、掉寶率'};
const SLOTN={rh:'右手',lh:'左手',head:'頭部',body:'身體',legs:'腿部',foot:'鞋子',acc1:'飾品一',acc2:'飾品二'};
// 連殺氣勢：玩家選一種，連殺到 MOM_T 的每一階各給滿階效果的 1/4、2/4、3/4、4/4。v 是滿階數值
const MOM_T=[10,30,60,100];
const MOM={gale:{n:'疾風',v:.15,who:'攻速流',t:f=>`攻擊間隔 −${pct1(.15*f)}%，超過攻速上限的部分轉成傷害`},
 break:{n:'破陣',v:.12,who:'力量流',t:f=>`造成傷害 +${pct1(.12*f)}%`},
 crit:{n:'會心',v:.3,who:'爆擊流',t:f=>`爆擊傷害 +${pct1(.3*f)}%`},
 chant:{n:'詠嘆',v:.1,sp:.15,who:'法師',t:f=>`詠唱倍率 −${pct1(.1*f)}%（超過無詠唱轉成魔傷）、SP 消耗 −${pct1(.15*f)}%`},
 guard:{n:'堅守',v:.12,hp:.01,who:'坦克',t:f=>`受到傷害 −${pct1(.12*f)}%，每擊倒一隻回復 ${pct1(.01*f)}% HP`},
 loot:{n:'尋寶',v:.12,who:'刷裝',t:f=>`掉寶率 +${pct1(.12*f)}%`}};
const pct1=v=>Math.round(v*1000)/10,MOM_DEF={sw:'break',mg:'chant',ar:'gale'};
const DEF_SET={hpPot:50,spPot:15,rest:5,restHp:40,autoBuff:true,autoSell:true,autoReturn:true,deathStop:3,fightBoss:true,bossParty:true,fx:true,fxD:1,smFx:2,dropFx:true,invList:true,eco:false,tidy:true,upKeep:true,storCl:false,cxKeep:3,keepRef:true,autoLoad:true,useGuard:true,afOn:false,afOwn:true,afN:2,afMin:0,keepCraft:true,matCap:0,useKeep:20,potMax:30,useIt:{},hpOrd:'smart'};
// 回復物品：useIt[物品代號]=false 代表不自動使用；hpOrd 決定 HP 物品的使用順序
const POT_HP=()=>Object.keys(ITEMS).filter(k=>ITEMS[k].t==='use'&&ITEMS[k].hp),POT_SP=()=>Object.keys(ITEMS).filter(k=>ITEMS[k].t==='use'&&ITEMS[k].sp);
const canPot=(k,s=S.set)=>has(k)&&s.useIt[k]!==false;
const HP_ORD={smart:'依缺少的 HP',cheap:'先用便宜的',strong:'先用效果強的'};
function pickPot(keys,miss,ord,s=S.set){const ks=keys.filter(k=>canPot(k,s));if(!ks.length)return null;const v=k=>ITEMS[k].hp||ITEMS[k].sp;
 if(ord==='cheap')return ks.sort((a,b)=>(ITEMS[a].price||0)-(ITEMS[b].price||0))[0];
 if(ord==='strong')return ks.sort((a,b)=>v(b)-v(a))[0];
 const ok=ks.filter(k=>v(k)<=miss*1.15).sort((a,b)=>v(b)-v(a));return ok[0]||ks.sort((a,b)=>v(a)-v(b))[0]}
// 回城整理規則：keep 保留、sell 賣出、stor 存倉；裝備只針對「用不到的」（比身上差或其他職業），依稀有度分開設定
// q1～q4：優良、精工、極品、傳說的去向，auto 是不看品質（看詞條或等級）；eq0～eq4：依裝備等級
const DEF_RULES={mat:'sell',card:'keep',q1:'auto',q2:'keep',q3:'keep',q4:'keep',eq0:'sell',eq1:'sell',eq2:'salv',eq3:'salv',eq4:'salv',af:'salv',ref:'stor',use:'keep',buff:'keep'};
const RULE_N={keep:'保留',sell:'賣出',stor:'存倉',salv:'分解'},EQ_LV=['Lv 1–14','Lv 15–29','Lv 30–49','Lv 50–64','Lv 65 以上'],rarIdx=lv=>lv>=65?4:lv>=50?3:lv>=30?2:lv>=15?1:0;
// 強化成功率（+0→+1 … +14→+15）。+10 以後每次還要用首領掉的霸主之心，能力的成長幅度是前面的 1.5 倍
const REF_RATE=[1,1,1,1,.85,.7,.55,.4,.3,.2,.2,.17,.14,.12,.1],REF_MAX=REF_RATE.length,REF_CORE=[3,5,8,12,20],REF_ST2=[20,30,40,60,80];
const refStone=r=>r>=10?REF_ST2[r-10]:r>=6?2:1,refCore=r=>r>=10?REF_CORE[r-10]:0,rE=r=>r<=10?r:10+(r-10)*1.5;
// 鍛造坊的手續費：+4 以前便宜，之後每級約貴一倍；插卡與升傳說依裝備等級的平方，讓後期的銀鐘幣有地方花
const refFee=(lv,r)=>Math.round(200*(r+1)*(1+Math.floor(lv/20))*(r<4?1:r<10?1.9**(r-3):1.9**6*1.35**(r-9))/100)*100;
const cardFee=lv=>500+lv*50+lv*lv*6,upqFee=(lv,q)=>q>=3?lv*lv*50:lv*200*(q+1),rfgFee=lv=>Math.max(lv*80,lv*lv*3);
// 角色成長：等級和素質是底子，攻速、詠唱、攻擊力主要靠裝備。Lv 10 以前不變，Lv 50 完全生效
// stat／weap：素質與武器給的攻擊力倍率（m 開頭是魔法）；agi、dex：每點素質對攻速、詠唱的效果；asp、cast：裝備詞條與卡片的效果
const GRW={stat:-.32,weap:.45,mstat:-.3,mweap:.5,agi:.011,asp:.13,castB:.55,dex:.011,cast:.85},growT=lv=>clamp((lv-10)/40,0,1);
const sCost=x=>2+F((x-1)/10);
// 屬性點先暫存在 PEND，按「確定」才真正寫入，按「還原」放棄
let ptTab='mine',ptMap=null,PEND={},eqSel='body',charTab='stat',SPEND={},skTab='base',invTab='bag',invF='all',invSort='rar',invSel=null,cleanArm='';
const ISORT={gain:'比身上好',aff:'詞條品質',rar:'稀有度',lv:'等級',cnt:'數量',price:'賣價'};
function itCmp(a,b,src){const A=IT(a),Bb=IT(b),o={eq:0,card:1,craft:2,buff:3,use:4,ref:5,mat:6},bag=src==='stor'?S.stor:S.inv;
 if((invSort==='gain'||invSort==='aff')&&A.t==='eq'&&Bb.t==='eq'){const f=invSort==='gain'?gainS:affQ,d=f(b)-f(a);if(Math.abs(d)>1e-9)return d}
 if(invSort==='lv')return(Bb.lv||0)-(A.lv||0)||itSort(a,b);
 if(invSort==='cnt')return bag[b]-bag[a]||itSort(a,b);
 if(invSort==='price')return(Bb.price||0)-(A.price||0)||itSort(a,b);
 return(o[A.t]-o[Bb.t])||((Bb.lv||0)-(A.lv||0))||((Bb.price||0)-(A.price||0))||rf(b)-rf(a)}
// 一次畫面裡同一件只算一次：和主角身上比的百分比（穿不了的排後面）、詞條品質總分（想要的詞條算 1.5 倍）
const gnC=new Map();
function gainV(k){let v=gnC.get(k);if(v==null){const it=IT(k);v=it.cls&&it.cls!==S.cls?-1e4:cmpNo(S,k)?-9e3:cmpBest(S,k)[1]-(S.blv<needLv(k)?1e3:0);gnC.set(k,v)}return v}
// 排序用：主角穿了更好的最前面，其次是傭兵穿了更好的
const gainS=k=>{const g=gainV(k);if(g>0)return 1e5+g;const w=S.mcs.length?upWho(k)[0]:null;return w?5e4+w[1]:g};
const affQ=k=>{const L=afList(),it=IT(k);return gi(k).aff.reduce((a,[c,v])=>a+Math.min(1,v/affMax(c,it))*(L.includes(c)?1.5:1),0)};
const invCat=t=>t==='eq'||t==='mat'||t==='card'?t:'use';
const invPass=k=>invF==='all'||invCat(IT(k).t)===invF&&iflPass(k);
// 裝備好壞：換上後主要能力值的總變化（≦0 視為比身上的差）；飾品要比兩格都差才算
// 一身裝備的分數：打同等級魔物的輸出、耐打程度、SP 與經驗掉落加成，取對數後加權相加，所以差 0.01 大約是強 1%。
// 換裝比較、整理行囊的「比身上好」、自動裝備都用這一套
function gearScore(ch){const d=der(ch),lv=ch.blv,mg=ch.cls==='mg',ln=v=>Math.log(Math.max(1e-6,v)),avg=(o,n)=>Object.values(o).reduce((a,b)=>a+b,0)/n;
 const hit=mg?1:clamp(.85+(d.hit-(lv*1.3+5))*.01,.3,.98),cr=Math.min(100,d.crit)/100,df=lv*(mg?.4:.6),raw=(mg?d.matk*d.mMul*2:d.atk)*(60/(60+df))*d.dmgMul;
 const per=cr*raw*(d.critDmg+(mg?MCRIT:0))+(1-cr)*Math.max(raw*.15,raw-flatDef(lv,1)),spd=mg?1/(.4+.6*d.castMul):1/d.aspd;
 const dps=per*spd*hit*(1+(d.falconP||0)*(d.falconM||0))*(1+avg(d.vs,12)+avg(d.ve,7)+(d.eliteDmg||0)*.1+(d.splash||0)*.35),dodge=clamp(.8+(lv-d.flee)*.01,.05,.97),rs=Object.values(d.res).reduce((a,b)=>a+b,0)/6;
 const ehp=d.maxhp*(1+d.def/(40+lv*2.2))/d.taken/dodge*(1+(d.block||0)*.6+(d.life||0)*1.5)/Math.max(.25,1-rs),tank=ch.adv&&ch.route==='tank',sup=ch.adv&&ch.route==='sup';
 return ln(dps)*(tank?.45:sup?.6:1)+ln(ehp)*(tank?.95:sup?.5:.22)+ln(d.maxsp)*.12+ln(d.spReg)*.08+ln(d.hpReg)*.04+ln(1+(d.healP||0))*(sup?.4:0)+ln(1+(d.exp||0))*.6+ln(1+(d.drop||0))*.4}
// 從 list（行囊裡的裝備）和身上的裝備裡，找出分數最高的一整套。雙手武器和「單手加左手」各試一次，逐個部位換到不能再好為止
// 先照「單獨換上變強多少」把每個部位篩到前幾名（套裝每個部位留最好的一件），再從好幾個起點往上找，取最好的；最後拿全部的裝備再確認一輪
const GB_TOP=5;
function* gearBestG(list,cnt=k=>S.inv[k]||0){const pool={},cur=S.eq,add=k=>{pool[k]=(pool[k]||0)+1};for(const s of EQS)if(cur[s])add(cur[s]);for(const k of list)if(IT(k).t==='eq'&&canEq(k))pool[k]=(pool[k]||0)+cnt(k);
 const ks=Object.keys(pool).filter(k=>pool[k]>0),memo=new Map(),sc=eq=>{const id=EQS.map(s=>eq[s]||'').join();let v=memo.get(id);if(v==null)memo.set(id,v=gearScore({...S,eq})+goalV(S,eq));return v};
 const base=sc(cur),SO={head:'head',body:'armor',legs:'legs',foot:'foot'},on=(eq,s,k)=>{const t={...eq,[s]:k};if(s==='rh'&&k&&two(k))t.lh=null;return t};
 const solo={},grp={};for(const k of ks){yield;const sl=IT(k).slot;solo[k]=sl==='acc'?Math.max(sc(on(cur,'acc1',k)),sc(on(cur,'acc2',k))):sl==='shield'?sc({...cur,lh:k,rh:two(cur.rh)?null:cur.rh}):sc(on(cur,SLOT_OF[sl],k));const g=sl==='weapon'?two(k)?'w2':'w1':sl;(grp[g]||(grp[g]=[])).push(k)}
 const keep=new Set(EQS.map(s=>cur[s]).filter(Boolean)),setK={};for(const g in grp){grp[g].sort((a,b)=>solo[b]-solo[a]);grp[g].slice(0,GB_TOP).forEach(k=>keep.add(k))}
 for(const k of ks){const n=SET_OF[bid(k)];if(n==null)continue;const o=setK[n]||(setK[n]={}),g=IT(k).slot;(o[g]||(o[g]=[])).push(k)}
 for(const n in setK)for(const g in setK[n])setK[n][g].sort((a,b)=>solo[b]-solo[a]).slice(0,g==='acc'?2:1).forEach(k=>keep.add(k));
 const by=(L)=>{const o={};for(const k of L)(o[IT(k).slot]||(o[IT(k).slot]=[])).push(k);return o},few=by(keep),all=by(ks);
 let best={...cur},bv=base;
 const climb=function*(eq,P_,ws=P_.weapon||[]){let v=sc(eq);for(let g=0;g<6;g++){let ch=false;
   for(const s of EQS){yield;const L=s==='rh'?ws:s==='lh'?(two(eq.rh)?[]:P_.shield||[]):s==='acc1'||s==='acc2'?P_.acc||[]:P_[SO[s]]||[];
    for(const k of S.mc?[null,...L]:L){if(k===eq[s])continue;if(k&&(s==='acc1'&&eq.acc2===k||s==='acc2'&&eq.acc1===k)&&pool[k]<2)continue;const t=on(eq,s,k),x=sc(t);if(x>v+1e-6){eq=t;v=x;ch=true}}}
   if(!ch)break}if(v>bv+1e-6){bv=v;best=eq}};
 const top=(g,i=0)=>(grp[g]||[])[i]||null,full=w=>{const t={...cur};for(const s in SO)if(top(SO[s]))t[s]=top(SO[s]);const a=grp.acc||[];if(a.length){t.acc1=a[0];t.acc2=pool[a[0]]>1?a[0]:a[1]||cur.acc2;if(t.acc1===t.acc2&&pool[t.acc1]<2)t.acc2=null}if(w)t.rh=w;t.lh=two(t.rh)?null:top('shield')||cur.lh;return t};
 // 第一輪：用全部的裝備找（目前這套、最好的雙手／單手武器、每種套裝），第二輪再從更多起點找，結果只會更好
 yield* climb({...cur},all);const W=all.weapon||[];
 for(const ws of[W.filter(k=>two(k)),W.filter(k=>!two(k))])if(ws.length){const k=ws.reduce((a,b)=>sc({...cur,rh:b,lh:two(b)?null:cur.lh})>sc({...cur,rh:a,lh:two(a)?null:cur.lh})?b:a);yield* climb({...cur,rh:k,lh:two(k)?null:cur.lh},all,ws)}
 {const st={};for(const k in pool){const i=SET_OF[bid(k)];if(i!=null)(st[i]||(st[i]=[])).push(k)}
  for(const i in st){if(st[i].length<2)continue;const t={...best};for(const k of st[i]){const it=IT(k);if(it.slot==='acc'){if(!t.acc1||SET_OF[bid(t.acc1)]!=i)t.acc1=k;else if(t.acc1!==k||pool[k]>1)t.acc2=k}else if(it.slot==='shield'&&two(t.rh))continue;else{t[SLOT_OF[it.slot]]=k;if(two(k))t.lh=null}}if(t.acc1&&t.acc1===t.acc2&&pool[t.acc1]<2)t.acc2=null;yield* climb(t,all)}}
 for(const g of['w2','w1']){const w=top(g);if(!w)continue;const ws=(few.weapon||[]).filter(k=>two(k)===(g==='w2'));yield* climb({...cur,rh:w,lh:two(w)?null:cur.lh},few,ws);yield* climb(full(w),few,ws)}
 if(!grp.w1&&!grp.w2)yield* climb(full(null),few);
 // 套裝要湊齊才有效果，一件一件換會漏掉：每種湊得到兩件以上的，從現在的裝備和目前最好的一套各試一次
 const wearS=(eq,n,arm)=>{const t={...eq},o=setK[n];for(const g in o){const L=o[g];if(arm&&(g==='acc'||g==='weapon'))continue;if(g==='acc'){t.acc1=L[0];if(L[1])t.acc2=L[1];else if(pool[L[0]]>1)t.acc2=L[0];else if(t.acc2===L[0])t.acc2=null}else if(g==='weapon'){t.rh=L[0];if(two(L[0]))t.lh=null}else if(g==='shield'){if(!two(t.rh))t.lh=L[0]}else t[SLOT_OF[g]]=L[0]}return t};
 for(const n in setK){let c=0;for(const g in setK[n])c+=setK[n][g].length;if(c<2)continue;yield* climb(wearS(best,n),few);yield* climb(wearS(cur,n),few);if(setK[n].acc||setK[n].weapon){yield* climb(wearS(best,n,1),few);yield* climb(wearS(cur,n,1),few)}}
 // 套裝目標：先排出件數最完整的一組，其餘部位再從這裡往上找
 {const f=goalFit(S,ks,k=>solo[k]);if(f&&f.v>0){const t={...best,...f.eq};if(two(t.rh)){if(f.eq.lh){const w=(grp.w1||[])[0];if(w)t.rh=w;else t.lh=null}else t.lh=null}if(t.acc1&&t.acc1===t.acc2&&pool[t.acc1]<2){if(f.eq.acc1)t.acc2=null;else t.acc1=null}yield* climb(t,all)}}
 // 只湊兩件就有效果的：同一套裝或同一獵場卡片的裝備，兩兩一起換上去看有沒有更好，有就從那裡再往上找
 const P2={};for(const n in setK)P2['s'+n]=Object.values(setK[n]).flat();
 for(const k of ks)for(const c of gi(k).cards){const m=monMaps(cardMon(c))[0];if(m)(P2['c'+m]||(P2['c'+m]=[])).push(k)}
 const slotsOfK=k=>IT(k).slot==='acc'?['acc1','acc2']:[SLOT_OF[IT(k).slot]];
 for(let r=0,go=true;r<4&&go;r++){go=false;yield* climb(best,all);for(const n in P2){const L=P2[n].slice(0,12);for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)for(const a of slotsOfK(L[i]))for(const b of slotsOfK(L[j])){if(a===b)continue;const t=on(on(best,a,L[i]),b,L[j]);
    if(two(t.rh)&&t.lh)continue;if(t.acc1&&t.acc1===t.acc2&&pool[t.acc1]<2)continue;if(t[a]!==L[i])continue;if(sc(t)>bv+1e-6){yield;go=true;yield* climb(t,all)}}}}
 return{eq:best,up:bv-base,pw:bv-goalV(S,best)-base+goalV(S,cur)}}
// 一次算完；畫面上要分段算時直接用 gearBestG
function gearBest(list,cnt){const g=gearBestG(list,cnt);let r;do r=g.next();while(!r.done);return r.value}
// 換上找到的那一套，回傳 [部位, 新裝備] 清單；min 是至少要強多少才換
// st：連倉庫裡的一起挑（在城裡才用）
function wearBest(list,min=1e-4,st=false){const b=gearBest(list,st?ownN:undefined);return b.up<min?[]:wearPlan(b.eq,st)}
const ownN=k=>(S.inv[k]||0)+(S.stor[k]||0),noTouch=k=>!!S.lock[k]||!!loIn(k);
// 可以拿來換的裝備：行囊加倉庫，鎖定的和裝備組裡的不動
const gearPool=()=>[...new Set([...Object.keys(S.inv),...Object.keys(S.stor)])].filter(k=>IT(k).t==='eq'&&!noTouch(k));
function wearPlan(nw,st){const o=S.eq,n={...nw},ch=[],off=[];
 // 同一對飾品只是左右對調的不算
 if(n.acc1!==o.acc1&&n.acc2!==o.acc2&&(n.acc1===o.acc2||n.acc2===o.acc1))[n.acc1,n.acc2]=[n.acc2,n.acc1];
 for(const s of EQS)if(o[s]!==n[s]&&o[s]){addItem(o[s]);off.push(o[s])}
 for(const s of EQS)if(o[s]!==n[s]){const k=n[s];if(k){if(S.inv[k]>0||!st)addItem(k,-1);else if((S.stor[k]-=1)<=0)delete S.stor[k];delete S.newIt[k]}ch.push([s,k||null])}
 S.eq={...o,...n};if(st)offBag(off);return ch}
// 換下來的放回行囊；行囊太重（超過六成）就改放倉庫，免得一換完就背不動
let OFF_HOLD=false;   // 全隊換裝時先不收，最後一起收
function offBag(off){if(OFF_HOLD)return;const cap=(S.mc?null:der().cap)||OFF_CAP;OFF_CAP=cap;for(const k of off)if(has(k)&&wt()>cap*.6)deposit(k,1,true)}
let OFF_CAP=9999;
function eqGain(k){return eqGainOf(S,k)}
function eqGainOf(ch,k){const it=IT(k);if(it.t!=='eq')return 0;if(it.cls&&it.cls!==ch.cls)return-1;
 const g=s=>{const eq={...ch.eq};eq[s]=k;if(it.slot==='weapon'&&it.hd===2)eq.lh=null;if(it.slot==='shield'&&two(ch.eq.rh))return-1;
  return(gearScore({...ch,eq})-gearScore(ch))*100};
 if(it.slot==='acc')return Math.max(ch.eq.acc1?g('acc1'):1,ch.eq.acc2?g('acc2'):1);return ch.eq[SLOT_OF[it.slot]]||ch.mc?g(SLOT_OF[it.slot]):1}
// 傭兵穿了會更好的（含再升幾級就能穿的）不算用不到；junk0、salvList0 是還沒扣掉這些的清單
const mcUse=k=>S.mcs.length>0&&upAny(k),junk=()=>junk0().filter(k=>!mcUse(k)&&!goalHold(k));
const junk0=()=>Object.keys(S.inv).filter(k=>IT(k).t==='eq'&&!IT(k).uniq&&!S.lock[k]&&!loIn(k)&&!gi(k).cards.length&&!(S.set.keepRef&&rf(k)>0)&&eqGain(k)<=0);
const CROWN='<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M3 18L2 7l5.5 4L12 4l4.5 7L22 7l-1 11z"/></svg>';
// 職業徽章與狀態圖示：技能圖示/職業狀態.webp，每排 6 格。0～2 一轉、3～11 二轉（坦克、輸出、輔助）、12 起是狀態與六種氣勢
const JIC={mom:12,life:13,splash:14,atk:15,ctr:16,refl:17,gale:18,break:19,crit:20,chant:21,guard:22,loot:23};
const jPos=i=>`background-position:${i%6*20}% ${F(i/6)/3*100}%`,jIc=(k,c='bfm')=>`<span class="${c} jic" style="${jPos(JIC[k])}" aria-hidden="true"></span>`;
// 狀態與介面小圖示：技能圖示/狀態介面.webp，每排 6 格。0～4 減益、5～7 首領機制、8～11 首領強化、12～17 先找哪一隻、18～23 選單按鈕
const SIC={poison:0,slow:1,brk:2,weak:3,curse:4,enrage:5,regen:6,hybrid:7,烈焰之軀:8,熔核超載:8,死靈威壓:9,晶岩硬化:10,熾焰之翼:11,near:12,exp:13,elite:14,el:15,dense:16,easy:17,find:18,town:19,tidy:20,night:21,day:22,sys:23};
const sIc=(k,c='bfm')=>`<span class="${c} sic" style="${jPos(SIC[k])}" aria-hidden="true"></span>`;
const clsBadge=(cls,x)=>{const c={sw:0,mg:1,ar:2}[cls],r=x&&x.adv?{tank:0,dps:1,sup:2}[x.route]:null;return`<span class="cbd jic" style="${jPos(r==null?c:3+c*3+r)}" title="${r==null?CLS[cls].n:rName(cls,x.route)}" aria-hidden="true"></span>`};
const LOCKI='<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
// 倉庫：每座城市都能存取（各城共用同一個倉庫）；不佔負重、不會被自動賣掉；每種物品占一格
// 倉庫格數：300 格起，花錢擴充，每次 STOR_ADD 格，價格照 STOR_X；S.storX 是已經擴充的次數
const STOR_BASE=300,STOR_ADD=50,STOR_X=[5e6,15e6,4e7,1e8,2e8,4e8],storCap=()=>STOR_BASE+STOR_ADD*(S.storX||0),storUsed=()=>Object.keys(S.stor).length;
const itSort=(a,b)=>{const A=IT(a),Bb=IT(b),o={eq:0,card:1,craft:2,buff:3,use:4,ref:5,mat:6};return((o[A.t]??9)-(o[Bb.t]??9))||((Bb.lv||0)-(A.lv||0))||A.n.localeCompare(Bb.n)};
const itNote=k=>{const it=IT(k);if(bid(k)==='gust')return'把隊伍帶到同一張獵場的別處，戰鬥中使用可以脫身；行動方針可以設定自動使用';if(it.t==='buff')return buffDesc(bid(k));if(it.t==='craft')return it.en?`在鍛造坊替裝備附上${it.en}屬性（取代原本的屬性）`:CRAFT_D[bid(k)];return it.t==='card'?`${CSN[it.cs]}卡片：${fxText(CARD_FX[it.mon])}。在鍛造坊插進${CSN[it.cs]}裝備的卡片孔`:it.t==='eq'?eqDesc(k):it.t==='use'?(it.hp?'回復 HP '+it.hp:'回復 SP '+it.sp):it.t==='ref'?'強化材料':it.rare?'首領稀有材料・可在鍛造坊王印兌換守護卷軸、強化錘、增益卷軸與終極秘寶':'材料・可以賣給市集，有些能用來製作裝備和道具'};
function deposit(k,n,quiet){if(!has(k))return 0;if(!S.stor[k]&&storUsed()>=storCap()){if(!quiet)log('warn',`倉庫已經放滿 ${storCap()} 格了。`);return 0}n=Math.min(n,S.inv[k]);addItem(k,-n);S.stor[k]=(S.stor[k]||0)+n;return n}
function withdraw(k,n){const c=S.stor[k]||0;if(!c)return 0;const w=IT(k).w||0,room=w?F((der().cap-wt())/w):n;n=Math.min(n,c,room);
 if(n<1){log('warn',`背不動了，${IT(k).n}先留在倉庫裡。`);return 0}S.stor[k]-=n;if(S.stor[k]<=0)delete S.stor[k];addItem(k,n);return n}
const spSum=()=>Object.values(SPEND).reduce((a,b)=>a+b,0),spLeft=()=>S.skp-spSum();
const skLvNow=(id,ch=S,sp=SPEND)=>(ch.skills[id]||0)+((sp&&sp[id])||0);
// 前置技能樹鎖定檢查：僅終極技保留二轉職業 Lv 門檻，其餘只看派系與前置技能（暫配點數即時納入判斷）
const preTag=(sk,k)=>sk.adv&&!SK[k].adv?'（一轉）':'';
function skLock(id,ch=S,sp=SPEND){const sk=SK[id];if(!sk)return'無效技能';
 if(sk.adv&&!skOK(sk,ch))return'未走這條派系';
 if(sk.job&&(sk.adv?ch.jlv<sk.job:!ch.adv&&ch.jlv<sk.job))return sk.job;
 if(sk.pre){const m=[];for(const k in sk.pre)if(skLvNow(k,ch,sp)<sk.pre[k])m.push(`${SK[k].n} Lv ${sk.pre[k]}${preTag(sk,k)}`);if(m.length)return`需前置：${m.join('＋')}`}
 if(sk.preAny&&!sk.preAny.some(([k,v])=>skLvNow(k,ch,sp)>=v))return`需前置：${sk.preAny.map(([k,v])=>`${SK[k].n} Lv ${v}${preTag(sk,k)}`).join(' 或 ')}`;
 return''}
const skPreTxt=sk=>{const p=[];if(sk.job)p.push(`二轉職業 Lv ${sk.job}`);if(sk.pre)for(const k in sk.pre)p.push(`${SK[k].n} Lv ${sk.pre[k]}${preTag(sk,k)}`);if(sk.preAny)p.push(sk.preAny.map(([k,v])=>`${SK[k].n} Lv ${v}${preTag(sk,k)}`).join(' 或 '));return p.join('・')};
const skList=t=>Object.keys(SK).filter(k=>SK[k].c===S.cls&&(t==='base'?!SK[k].adv:SK[k].adv&&SK[k].r===(S.route||DEF_ROUTE[S.cls])));
const skPlan=(ch=S)=>ch.adv&&ROUTE_SK[ch.cls]?.[ch.route]?ROUTE_SK[ch.cls][ch.route]:BASE_SK[ch.cls]||[];
function skNextPick(ch=S,sp=SPEND){
 for(const[k,t]of skPlan(ch))if(SK[k]&&!skLock(k,ch,sp)&&skLvNow(k,ch,sp)<t)return k;
 const ids=Object.keys(SK).filter(k=>SK[k].c===ch.cls&&(!SK[k].adv||(ch.adv&&SK[k].r===ch.route)));
 const ord=[...ids.filter(k=>SK[k].adv),...ids.filter(k=>!SK[k].adv)];
 let b=null,bv=10;for(const k of ord){if(skLock(k,ch,sp))continue;const v=skLvNow(k,ch,sp);if(v<bv){bv=v;b=k}}
 return b}
function skAutoAlloc(){while(spLeft()>0){const k=skNextPick(S,SPEND);if(!k)break;SPEND[k]=(SPEND[k]||0)+1}}
// 升級前後比較：把技能說明逐段對照，只標出有變的數字
function diffTok(a,b){if(a===b)return a;const N=/[\d.+\-−]/;let i=0;while(i<a.length&&a[i]===b[i])i++;while(i>0&&N.test(a[i-1]))i--;
 let j=0;while(j<a.length-i&&j<b.length-i&&a[a.length-1-j]===b[b.length-1-j])j++;while(j>0&&(N.test(a[a.length-j])||a[a.length-j]==='%'))j--;
 return`${a.slice(0,i)}${a.slice(i,a.length-j)} → <b class="up">${b.slice(i,b.length-j)}</b>${a.slice(a.length-j)}`}
function diffInfo(a,b){const A=a.split('・'),Bs=b.split('・');return A.length===Bs.length?A.map((t,i)=>diffTok(t,Bs[i])).join('・'):`<b class="up">${b}</b>`}
function elHint(sk){if(sk.pas||sk.buff||sk.pbuff||sk.heal||sk.rev||sk.tauntS||sk.debuff||sk.esc||sk.el==='無')return'';const area=!MAPS[S.map].town?S.map:S.hunt;if(!area||!MAPS[area]||!MAPS[area].m.length)return'';
 const ms=MAPS[area].m.map(m=>elm(sk.el,MON[m].el)),g=ms.filter(v=>v>1).length,b=ms.filter(v=>v<1).length;
 return g||b?`<div class="kh2">${MAPS[area].n}：${g?`<span class="up">剋 ${g} 種怪</span>`:''}${g&&b?'・':''}${b?`<span class="dn">${b} 種有抗性</span>`:''}</div>`:''}
// 每加一點屬性，能力值平均會變多少（取兩點的平均，避免進位造成忽有忽無）
function perPoint(k,cur){const a=der({...S,stats:cur}),b=der({...S,stats:{...cur,[k]:cur[k]+2}}),o=[],f=x=>Math.round(x*100)/100;
 for(const[n,x,u,m]of[['ATK','atk','',1],['MATK','matk','',1],['DEF','def','',1],['HIT','hit','',1],['FLEE','flee','',1],['HP','maxhp','',1],['SP','maxsp','',1],['攻速','aspd','',-50],['詠唱','castMul','%',100],['爆擊','crit','%',1],['爆擊傷害','critDmg','%',100],['負重','cap','',1]]){
  const v=f((b[x]-a[x])/2*m);if(v)o.push(`${n} ${v>0?'+':'−'}${Math.abs(v)}${u}`)}
 if(k==='luk')o.push('掉寶 +0.5%');
 return o.slice(0,4).join('、')||'—'}
function autoAlloc(){const pr=statPlan(S.cls,S.route,S.adv);let g=1;while(g){g=0;for(const k of pr)if(pv(k)<99&&pLeft()>=sCost(pv(k))){PEND[k]=(PEND[k]||0)+1;g=1}}}
const pv=k=>S.stats[k]+(PEND[k]||0),pendCost=()=>{let c=0;for(const k in PEND)for(let i=0;i<PEND[k];i++)c+=sCost(S.stats[k]+i);return c},pLeft=()=>S.pts-pendCost(),hasPend=()=>Object.keys(PEND).length>0;
// mHP0：首領與試煉塔用的原始血量；mHP：獵場的一般怪與菁英，同等級的一般怪大多要打兩三下
// KG：獵場魔物每隻的經驗與掉落倍率，補回血量變厚、打得比較少隻的部分；MOB_ATK：獵場魔物的攻擊（活得久，每下輕一點）；ELITE_HP：菁英血量
const HPF=lvT([[1,.6],[8,.9],[14,.64],[28,.7],[40,.9],[46,1.1],[54,1.7],[60,1.75],[72,1.6],[85,1.85]]),KG=lvT([[1,1.3],[8,1.5],[14,1.6],[28,1.65],[45,1.6],[60,1.55],[72,1.5],[85,1.45]]),MOB_ATK=lvT([[9,.75],[14,.65],[26,.72],[38,.85],[46,1.05],[60,1.42],[75,1.82],[95,2.55]]),ELITE_HP=lvT([[12,.78],[30,1.05],[45,1.2],[58,1.25],[72,1.6],[85,2.2]]);
// 菁英血變厚，經驗和掉落跟著加（比血量增加得少一點，因為同場還有手下可以拿）
const eliteR=lv=>ELITE_HP(lv)/.75,eliteX=lv=>3*eliteR(lv)**ERX.x,eliteD=lv=>2*eliteR(lv)**ERX.d,ERX={x:.65,d:.8};
const mobK=m=>m.kind==='boss'||m.tw?1:KG(MON[m.id].lv)*(S.pt?1:mcRw(MON[m.id].lv,m.n||1));
// 獵場的一般怪與菁英走路多快（花的時間倍率）：新手區照舊，Lv 22 起快約四成，Lv 60 起再提速。貼身後 MOB_HIT 秒就打第一下（首領與試煉塔照舊等 1 秒）
const MOB_SPD=lvT([[14,1],[22,.7],[60,.58],[90,.5]]),MOB_HIT=.2;
// ── 魔物施放的減益：t 持續秒數、c 圖示上的字、d 說明。首領、試煉塔和 AIL_LV 以下的魔物不會 ──
const AIL={poison:{n:'中毒',c:'毒',t:6,v:.012,d:'每秒損失 1.2% 最大 HP，不會因此倒下'},slow:{n:'緩速',c:'緩',t:6,v:.25,d:'攻擊間隔與詠唱時間 +25%'},brk:{n:'破甲',c:'破',t:10,v:.3,d:'DEF −30%'},weak:{n:'虛弱',c:'弱',t:6,v:.18,d:'造成傷害 −18%'},curse:{n:'詛咒',c:'咒',t:6,v:.25,d:'受到治療量 −25%'}};
const AIL_LV=15,AIL_P=.15,AIL_PE=.25;   // 每次打中時施放的機率：一般怪、菁英
const AIL_VENOM=new Set(['webspider','sandflea','scorp']);
// 哪種魔物會放哪一種：蛇、菇、植物和有毒的蟲放毒；甲殼類、石像和甲蟲破甲；其他水屬性的緩速
const ailOf=id=>{const T=MON[id];if(!T||T.boss||T.lv<AIL_LV)return'';if(['serpent','mush','plant'].includes(T.sh)||AIL_VENOM.has(id))return'poison';if(['crab','golem','bug'].includes(T.sh))return'brk';return T.el==='水'?'slow':''};
const ailPill=id=>{const k=ailOf(id);return k?`<span class="pill ail" title="${AIL[k].d}">${sIc(k,'pic')}會${AIL[k].n}</span>`:''};
// 獵場的一般怪與菁英再難閃，也至少有這個機率打中
const MOB_HITMIN=.24;
// 組隊時的壓力（單人和 低等獵場不變）：tk 坦克派系受到一般魔物傷害的倍率（依魔物等級，坦克中後期裝備好，不加的話每下只掉 2%）；
// sly 圍上來的魔物有幾成會繞去後排、slyT 盯著不放幾秒（挑釁可以馬上拉回來）
const MPR={tk:lvT([[54,1],[62,2.3],[80,2.2],[92,1]]),sly:.1,slyT:9};
const mHP0=lv=>R(20+lv**1.5*7),mHP=lv=>R(mHP0(lv)*HPF(lv)), mATK=lv=>R((4+lv*2.4+lv*lv*.025)*(1+1.5*clamp((lv-10)/50,0,1))*MON_ATK), EXP_F=lv=>1-.2*clamp((lv-40)/10,0,1), mEXP=lv=>R((5*lv**1.7+5)*EXP_F(lv));   // EXP_F：練功節奏校正（各等級需要的經驗見下方經驗表）
// 經驗表（Lv1→99，補充包提高上限時往後接）：2026-12 依模擬器（Lv45 以後用一般玩家裝備情境、各派系平均）訂出，2026-12-31 依走測改成前快後慢：Lv30 以前不變，Lv45 ×1.5、Lv60 ×2、Lv80 以後 ×3.2（職業經驗跟著調）。24 小時掛機實測約 1～3 天 Lv45、6～9 天 Lv80、16～34 天 Lv99；之後的重心是裝備、轉生與試煉塔
const EXP_B=[608, 952, 1520, 2470, 4100, 6910, 11800, 20300, 27600, 37500, 51000, 69100, 93500, 126000, 168000, 222000, 292000, 379000, 488000, 623000, 739000, 869000, 1020000, 1180000, 1370000, 1590000, 1830000, 2110000, 2420000, 2780000, 3300000, 3890000, 4590000, 5370000, 6260000, 7270000, 8390000, 9630000, 11000000, 12400000, 13900000, 15500000, 17200000, 18900000, 28400000, 30500000, 32700000, 35000000, 37600000, 40500000, 43500000, 46800000, 50500000, 54700000, 59200000, 64000000, 69400000, 75200000, 81400000, 88000000, 96200000, 105000000, 114000000, 124000000, 134000000, 145000000, 156000000, 167000000, 179000000, 192000000, 205000000, 219000000, 234000000, 250000000, 267000000, 285000000, 305000000, 323000000, 345000000, 368000000, 413000000, 464000000, 518000000, 582000000, 650000000, 730000000, 816000000, 912000000, 1020000000, 1140000000, 1270000000, 1420000000, 1590000000, 1770000000, 1980000000, 2210000000, 2480000000, 2770000000];
// 職業經驗表：一轉（1→50，約在 Lv44 達到職業 Lv40）、二轉（1→70，約在 Lv98 練滿）
const EXP_J1=[459, 756, 1280, 2200, 3870, 6920, 12400, 18400, 25700, 36200, 51500, 71900, 99500, 136000, 183000, 245000, 324000, 425000, 516000, 622000, 748000, 878000, 1030000, 1210000, 1420000, 1650000, 1910000, 2300000, 2750000, 3310000, 3930000, 4640000, 5450000, 6310000, 7310000, 8370000, 9510000, 10700000, 11900000, 9820000, 7610000, 6920000, 6980000, 7290000, 7290000, 7470000, 7610000, 7610000, 7920000];
const EXP_J2=[14100000, 14900000, 15800000, 16600000, 17500000, 18600000, 19500000, 20700000, 21800000, 23200000, 24400000, 26000000, 27300000, 29500000, 31400000, 33200000, 35000000, 37600000, 40000000, 42300000, 45100000, 48400000, 51900000, 55100000, 58800000, 62500000, 67000000, 70700000, 74400000, 78800000, 83800000, 88400000, 93300000, 97600000, 103000000, 108000000, 114000000, 119000000, 125000000, 133000000, 139000000, 146000000, 154000000, 161000000, 170000000, 178000000, 187000000, 206000000, 227000000, 247000000, 265000000, 291000000, 323000000, 349000000, 378000000, 406000000, 454000000, 496000000, 534000000, 576000000, 634000000, 694000000, 755000000, 813000000, 883000000, 979000000, 1060000000, 1150000000, 1240000000];
// 等級上限：補充包擴充時改 LV_CAP，並在 EXP_B 後面補上新等級的經驗值（還沒補的等級先用最後一級每級 ×1.06 暫代）
const LV_CAP=99;
// 版本：存檔格式改變時 SAVE_V +1，並在 ui.js 的 MIGR 加一段轉換；GAME_VER 只用來顯示
const GAME_VER='1.25.0',SAVE_V=16;
const bNext=(lv,reb)=>{const base=lv<=EXP_B.length?EXP_B[Math.max(1,lv)-1]:R(EXP_B[EXP_B.length-1]*1.06**(lv-EXP_B.length));return base};
const hitsOf=(sk,lv)=>typeof sk.hits==='function'?sk.hits(lv):(sk.hits||1);
const skMul=(sk,lv)=>sk.m[0]+sk.m[1]*lv, skSP=(sk,lv)=>R(sk.sp[0]+sk.sp[1]*lv);
const castOf=(sk,lv)=>sk.cast?sk.cast[0]+sk.cast[1]*lv:0;
const skCast=(sk,lv,d)=>castOf(sk,lv)*d.castMul*(sk.magic&&sk.aoe?MGK.cast:1), bDur=(sk,lv)=>sk.dur[0]+sk.dur[1]*lv;
// 改過名稱、但圖檔仍用舊檔名的物品與技能：新名稱 → 圖檔名稱（之後把圖檔改成新名稱，就把那一項刪掉）
const IMG_FILE={'草藥酊劑':'紅色藥水','修道院藥酒':'橙色藥水','薰衣草精露':'藍色藥水','淬火石':'精煉石','獸毛':'軟毛','霜鐵大劍':'寒鐵大劍','隕鐵巨劍':'墜星斬劍','雙重射擊':'二連矢','護佑：鐵壁':'結界：鐵壁','星輝射線':'星芒射線','星蝕崩落':'星辰崩落','聖光加護':'聖域祝福'};
const imgFile=n=>IMG_FILE[n]||n;
const isAtk=sk=>!(sk.esc||sk.pas||sk.buff||sk.pbuff||sk.heal||sk.rev||sk.tauntS||sk.debuff);

