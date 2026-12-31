/* ---------- 掛機引擎：技能規則、目標選擇、脫身、自動成長、自訂規則、設定檔 ----------
 設定全部存在 S.set（預設值在 AU_DEF，沒打開時戰鬥行為和原本完全一樣）。設定檔存在 S.prof，可以匯出成一段代碼分享。
 任何來源的設定（舊存檔、代碼）都要先經過 cleanSet()，只留下看得懂的欄位。 */
ITEMS.gust={n:'旅人聖牌',t:'use',buy:120,price:40,w:.5};
const AU_DEF={skOnly:false,supBack:true,supKeep:0,skMode:'auto',skR:[],buffIn:false,buffSp:0,tgt:'near',tgtR:0,pri:{},noElite:false,noVar:false,
 fleeHp:0,fleeOne:false,fleeBy:'gust',fleeT:0,teleN:0,wtPct:85,pickPct:88,ovAct:'skip',restTo:80,restToS:50,bossGap:4,bossWr:0,storFull:'salv',
 agStat:'off',agSt:[],agSkill:'off',agSk:[],agEquip:false,agRef:0,agKeep:50000,mac:[],
 bhOn:false,bhList:[],bhWait:'exp',bhExp:'fit',bhMat:''};
Object.assign(DEF_SET,AU_DEF);
const AU_MAX={fxD:2,potMax:999,hpPot:100,spPot:100,rest:100,restHp:100,deathStop:99,matCap:9999,buffSp:95,tgtR:60,fleeHp:90,fleeT:600,teleN:60,wtPct:90,pickPct:90,restTo:100,restToS:100,bossGap:20,bossWr:95,agRef:10,afN:4,afMin:100,agKeep:999999999,supKeep:999999999};
const TGT_N={near:['最近','走最少路，殺怪最穩定'],exp:['經驗高','優先打經驗值高的，順便考慮距離'],elite:['菁英優先','先找菁英怪、再找屬性變種，賺淬火石與結晶'],el:['剋屬性','優先打被你的武器屬性剋制的怪'],dense:['怪堆優先','往怪多的地方走，適合範圍技能'],easy:['好打的','優先打血少的，適合裝備還不夠時']};
// 技能規則的條件。tk 對象種類（n 一般、v 屬性變種、e 菁英、b 首領）、te 對象屬性、el 屬性剋制、st 狀態（要全部符合）
const SK_K={n:'一般怪',v:'屬性變種',e:'菁英怪',b:'首領'},SK_EL=['不限','有抗性時不用','只在剋制時用'];
const SK_ST={op:['剛開戰','還沒有人打到牠'],nd:['還沒被削弱','怪物身上沒有削弱效果'],dd:['已被削弱','怪物身上有削弱效果'],nr:['怪物貼身','怪物在 1 格內'],fr:['還沒貼身','怪物還在 2 格以外'],ch:['正在蓄力','菁英怪準備重擊'],rg:['首領狂怒','首領 HP 剩三成以下'],ag:['盯上隊友','怪物正在打別人'],so:['單獨冒險','沒有隊友'],gp:['有隊友','隊伍裡有其他人'],
 td:['有隊友倒下','指定的隊友裡有人倒下'],tu:['沒有隊友倒下','指定的隊友都還站著'],ta:['隊友有異常狀態','指定的隊友裡有人中毒、緩速、破甲、虛弱或詛咒'],sh:['隊友沒有護盾','指定的隊友裡有人身上沒有護盾']};
const SK_OPP={nd:'dd',dd:'nd',nr:'fr',fr:'nr',so:'gp',gp:'so',td:'tu',tu:'td'};
// 隊友狀態（隊友＝自己以外的人）：tw 看哪些隊友、tl HP 低於（至少 tn 人）、tg 全部的 HP 都高於、ts SP 低於，加上 st 裡的 TM_ST
const TM_W={any:'任一隊友',tank:'坦克',sup:'輔助',dps:'輸出',me:'主角'},TM_ST=['td','tu','ta','sh'];
const tmHas=r=>!!r&&(r.tl<100||r.tg>0||r.ts<100||r.st.some(k=>TM_ST.includes(k)));
const tmIs=(r,x,y)=>{if(y===x)return false;const w=r.tw==='me'&&x===S?'any':r.tw;if(w==='any')return true;if(w==='me')return y===S;const c=chOf(y);return(c.adv?c.route:c.cls==='sw'?'tank':'dps')===w};
function tmOK(r,x,c){const L=c.all.filter(y=>tmIs(r,x,y)),dn=downs().some(y=>tmIs(r,x,y));if(!L.length&&!dn)return false;
 if(r.tl<100&&L.filter(y=>c.hf(y)*100<=r.tl).length<r.tn||r.tg&&(dn||L.some(y=>c.hf(y)*100<r.tg))||r.ts<100&&!L.some(y=>c.sf(y)*100<=r.ts))return false;
 for(const k of r.st)if(k==='td'?!dn:k==='tu'?dn:k==='ta'?!L.some(y=>y.ail):k==='sh'?!L.some(y=>!rt(y).absorb):false)return false;
 return true}
// 設了「隊友 HP 低於」的治療，補指定隊友裡 HP 最低的那位
const tmLow=(r,x,c)=>{if(!r||r.tl>=100)return c.low();const L=c.all.filter(y=>tmIs(r,x,y));return L.length?L.reduce((a,y)=>c.hf(y)<c.hf(a)?y:a):c.low()};
// 離線快照用：調過的技能規則（沒調過就是空字串，舊的快照照樣能用）
const skSig=s=>{const o=[];for(const r of s.skMode==='list'?[...s.skR.filter(r=>r.on),...Object.values(s.skA)]:Object.values(s.skA))if(r.or)o.push(JSON.stringify(skSets(r)));else if(tmHas(r)||r.hp<100&&SK[r.id]&&(SK[r.id].buff||SK[r.id].pbuff))o.push((r.hp<100?'h'+r.hp:'')+r.id+r.tw+r.tl+','+r.tn+','+r.tg+','+r.ts+r.st.join(''));return o.length?'#'+o.join(';'):''};
const AU_MACN=12,AU_CON={lv:['角色等級到','級'],jlv:['職業等級到','級'],mapT:['在這張獵場待滿','分鐘'],zeny:['銀鐘幣達到',''],dead:['一小時內倒下','次'],exph:['每小時經驗低於','萬（待滿 10 分鐘後計算）'],pot:['HP 藥水剩下',' 瓶以下'],wt:['負重超過','%'],item:['物品達到','個'],inmap:['人在','']
 ,hour:['現實時間在','點之間']},AU_ACT={hunt:'換獵場',build:'換配點方案',prof:'換設定檔',town:'回城補給整理',stop:'停止掛機',note:'提醒我'};
const PROF_N=4;
const obj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{},arr=a=>Array.isArray(a)?a:[],nz=(v,a,b,d=0)=>{v=Math.round(+v);return Number.isFinite(v)?clamp(v,a,b):d};
const own1=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
const auMap=k=>own1(MAPS,k)&&!MAPS[k].town&&!MAPS[k].tower;
// sp 放完至少保留；hp/spl/thp 是「低於」、hpg/spg/thg 是「高於」（自己 HP、自己 SP、怪物 HP）；bf 自己有這個增益時；cb 連殺數
const cleanSk1=r=>{const tk=typeof r.tk==='string'?Object.keys(SK_K).filter(k=>r.tk.includes(k)).join(''):{normal:'nv',eb:'eb',boss:'b'}[r.tgt];
 return{id:r.id,on:r.on!==false,tk:tk||'nveb',te:typeof r.te==='string'?[...ELS,'無'].filter(e=>r.te.includes(e)).join(''):'',el:r.el===true?1:nz(r.el,0,2),st:arr(r.st).filter((k,i,a)=>own1(SK_ST,k)&&a.indexOf(k)===i),
  sp:nz(r.sp,0,95),spg:nz(r.spg,0,99),spl:nz(r.spl,1,100,100),hp:nz(r.hp,1,100,100),hpg:nz(r.hpg,0,99),thp:nz(r.thp,1,100,100),thg:nz(r.thg,0,99),near:nz(r.near,0,10),iv:nz(r.iv,0,600),max:nz(r.max,0,20),cb:nz(r.cb,0,999),bf:own1(SK,r.bf)&&(SK[r.bf].buff||SK[r.bf].pbuff)?r.bf:'',
  tw:own1(TM_W,r.tw)?r.tw:'any',tl:nz(r.tl,1,100,100),tn:nz(r.tn,1,5,1),tg:nz(r.tg,0,99),ts:nz(r.ts,1,100,100)}};
// or：另外幾種也要放的情況（最多 2 組）。每一組裡的條件要全部符合，任何一組符合就能放；沒有條件的那一組不算
const SK_OR=2,cleanSk=r=>{const q=cleanSk1(r),L=arr(r.or).slice(0,SK_OR).map(o=>cleanSk1({...obj(o),id:r.id}));if(L.length)q.or=L;return q};
const skEmpty=q=>q.tk==='nveb'&&!q.te&&!q.el&&!q.st.length&&!q.sp&&!q.spg&&q.spl===100&&q.hp===100&&!q.hpg&&q.thp===100&&!q.thg&&!q.near&&!q.iv&&!q.max&&!q.cb&&!q.bf&&q.tl===100&&!q.tg&&q.ts===100;
const skSets=r=>{if(!r.or)return[r];const L=[r,...r.or].filter(q=>!skEmpty(q));return L.length?L:[r]};
function cleanCon(c){c=obj(c);if(!own1(AU_CON,c.t))return null;const o={t:c.t,v:0};
 if(c.t==='inmap')o.v=auMap(c.v)?c.v:'meadow';
 else if(c.t==='hour'){o.v=nz(c.v,0,23);o.w=nz(c.w,0,24,8)}
 else{o.v=nz(c.v,0,c.t==='zeny'?1e12:c.t==='wt'?100:c.t==='lv'||c.t==='jlv'?999:1e7);if(c.t==='item')o.w=own1(ITEMS,c.w)?c.w:'stone'}
 return o}
function cleanMac(r){r=obj(r);const c=arr(r.c).slice(0,3).map(cleanCon).filter(Boolean),a=obj(r.a);if(!c.length||!own1(AU_ACT,a.t))return null;
 let v=null;if(a.t==='hunt')v=a.v==='fit'||a.v==='best'||auMap(a.v)?a.v:'fit';else if(a.t==='build')v=nz(a.v,0,BUILD_N-1);else if(a.t==='prof')v=nz(a.v,0,PROF_N-1);
 return{on:r.on!==false,c,a:{t:a.t,v},once:!!r.once}}
// ── 補給：每樣物品「少於 lo 就回城，補到 to」；lo=0 表示不為它回城，只在回城時順便補滿 ──
const SUP_CAP=999999,SUP_NEW={red:[5,20],orange:[3,15],elixir:[5,25],starhp:[5,25],blue:[3,10],mana2:[3,15],mana3:[3,15],gust:[2,5]},SUP_N=16;
const supOK=k=>own1(ITEMS,k)&&!!ITEMS[k].buy&&['use','buff'].includes(ITEMS[k].t),supU=k=>k==='gust'?'枚':ITEMS[k].grp==='food'?'份':'瓶';
// 會不會為了這條補給規則專程回城：總開關、這一項的勾選、以及有沒有開自動使用
const supGo=r=>S.set.supBack&&r.back&&supOn(r.k);
// 離線推算用：這樣物品有沒有機會補貨（專程回城，或整理行囊回城時順便補）
const supRestock=k=>{const r=S.set.sup.find(r=>r.k===k);return!!r&&supOn(k)&&(supGo(r)||S.set.autoSell&&S.set.tidy)};
// 主角或任何一位出戰的傭兵會用到，就算用得到
const supOn=k=>S.set.useIt[k]!==false||!S.mc&&mcActive().some(c=>c.set.useIt[k]!==false),supTo=k=>{const r=S.set.sup.find(r=>r.k===k);return r&&supOn(k)?r.to:0};
const supSold=(k,city)=>(!ITEMS[k].loc&&ITEMS[k].t!=='buff')||(REGIONS[regOf(city)]?.shop||[]).includes(k);
function cleanSup(o){
 // 舊版設定（補到幾瓶＋HP 藥水剩幾瓶時回城）換成新的格式
 let a=o.sup;if(!Array.isArray(a)){a=[['red',20],['orange',10],['blue',0],['gust',0]].map(([k,d])=>({k,lo:0,to:nz(o[k],0,SUP_CAP,d)})).filter(r=>r.to>0);
  const u=obj(o.useIt),h=o.potTown!==false&&a.find(r=>(r.k==='red'||r.k==='orange')&&u[r.k]!==false);if(h)h.lo=nz(o.potLow,0,SUP_CAP)+1}
 const seen={};return a.filter(r=>r&&supOK(r.k)&&!seen[r.k]&&(seen[r.k]=1)).slice(0,SUP_N).map(r=>{const to=nz(r.to,1,SUP_CAP,1),lo=nz(r.lo,0,to);
  // back：低於 lo 時要不要專程回城。舊設定用「少於 0」代表不回城，換成取消勾選，數量改填建議值
  return{k:r.k,back:typeof r.back==='boolean'?r.back&&lo>0:lo>0,lo:lo||Math.min(to,(SUP_NEW[r.k]||[1])[0]),to}})}
// 掛機時檢查：哪一樣少於設定的數量、買得到也買得起，就回城補貨（還有剩時 5 分鐘內不重複回城）
function supCheck(){const city=svcCity(),T=A.supT||(A.supT={});let mo=null;
 for(const r of S.set.sup){const n=S.inv[r.k]||0;if(n>=r.lo||!supGo(r)||!supSold(r.k,city)||(n&&S.gt-(T[r.k]??-999)<=300))continue;
  if(mo==null)mo=S.zeny+(S.set.autoSell&&S.set.tidy?sellable():0)-S.set.supKeep;
  const need=ITEMS[r.k].buy*Math.min(5,r.to-n);if(mo<need){
   if(S.set.supKeep&&mo+S.set.supKeep>=need&&S.gt-(A.supK??-9999)>1800){A.supK=S.gt;log('warn',`${ITEMS[r.k].n}${n?'快用完了':'用完了'}，但銀鐘幣已經到了要保留的 ${S.set.supKeep.toLocaleString()}，先不回城補貨。`,1)}continue}
  const I=ITEMS[r.k],u=supU(r.k);T[r.k]=S.gt;log('warn',`${I.n}${n?`剩 ${n} ${u}`:'用完了'}，回${MAPS[city].n}補到 ${r.to} ${u}。`,1);notify('warn',`${I.n}${n?'快用完了':'用完了'}`,`回城補到 ${r.to} ${u}`,'sup'+r.k);travel(city);return true}
 return false}
// 可以拿來買補給的錢：扣掉玩家設定要保留的銀鐘幣（自己在市集買東西不受限）
const supMoney=()=>Math.max(0,S.zeny-S.set.supKeep);
// 還買得下幾個：自己買最多到 100%；自動補貨先買到 90% 為止，免得一出門就超重（已經超重時才放寬到 100%，至少有藥水可喝）
const buyRoom=(w,full)=>{const c=der().cap,h=wt(),t=full||h>=c*OVW?c:c*OVW;return w?Math.max(0,F((t-h)/w+1e-9)):1e9};
// 補貨前先拿倉庫裡的補給品：有補給規則的拿到「補到」的數量；規則是存倉的，拿到「身上留」的數量
// 之前因為太多而存起來的藥水，身上喝到不夠時也拿回來，但最多拿到回城門檻的七成重，免得又太重
function supDraw(){const t=[],pt=[];for(const k of Object.keys(S.stor)){const I=IT(k);if(!I||I.t!=='use'&&I.t!=='buff')continue;if(I.t==='use'&&!supTo(k)&&supOn(k)&&potAuto(k)){pt.push(k);continue}
  const auto=I.t==='buff'?S.set.autoB[k]!==false:supOn(k),kp=ruleOf(k).r==='stor'&&auto?Math.max(irKeep(k),useKeepN(k)):0,n=Math.min(Math.max(supTo(k),kp)-(S.inv[k]||0),S.stor[k],buyRoom(I.w));
  if(n>0){const c=withdraw(k,n);if(c)t.push(`${I.n} ×${c}`)}}
 for(const k of pt){const I=IT(k),n=Math.min(potKeep(k)-(S.inv[k]||0),F((der().cap*S.set.wtPct/100*.7-wt())/(I.w||.1)));if(n>0){const c=withdraw(k,n);if(c)t.push(`${I.n} ×${c}`)}}
 if(t.length)log('sys',`從倉庫拿了補給：${t.join('、')}。`)}
function supBuy(){supDraw();for(const r of S.set.sup){if(!supOn(r.k)||!supSold(r.k,S.map))continue;const I=ITEMS[r.k],want=Math.min(r.to-(S.inv[r.k]||0),F(supMoney()/I.buy)),can=Math.min(want,buyRoom(I.w));if(can<want)log('warn',`行囊快滿了，${I.n}少補了 ${want-can} 個。`);
 if(can>0){bought(r.k,can,can*I.buy);addItem(r.k,can);log('sys',`補了 ${I.n} ×${can}，花掉 ${(can*I.buy).toLocaleString()} 銀鐘幣。`)}}}
function cleanSet(o){o=obj(o);const s={};
 for(const k in DEF_SET){const d=DEF_SET[k],v=o[k];if(typeof d==='boolean')s[k]=typeof v==='boolean'?v:d;else if(typeof d==='number')s[k]=v==null?d:nz(v,0,AU_MAX[k]??999,d)}
 s.hpOrd=own1(HP_ORD,o.hpOrd)?o.hpOrd:DEF_SET.hpOrd;s.skMode=o.skMode==='list'?'list':'auto';s.tgt=own1(TGT_N,o.tgt)?o.tgt:'near';s.fleeBy=['town','echo','card'].includes(o.fleeBy)?o.fleeBy:'gust';s.storFull=['salv','sell','skip','stop'].includes(o.storFull)?o.storFull:'salv';
 for(const k of['agStat','agSkill'])s[k]=['off','route','list'].includes(o[k])?o[k]:'off';
 if(o.restToS==null&&o.restTo!=null)s.restToS=Math.max(s.restTo,Math.min(100,s.restHp+5));   // 0.99.8 以前 HP、SP 共用一個門檻：舊存檔與舊代碼維持原本的行為
 s.wtPct=Math.max(50,s.wtPct);s.pickPct=Math.max(50,s.pickPct);s.ovAct=['skip','stop','take'].includes(o.ovAct)?o.ovAct:'skip';s.afN=Math.max(1,s.afN);s.afW=[...new Set(arr(o.afW).filter(c=>own1(AFF,c)))];
 s.rules={};const or=obj(o.rules),isQ=k=>/^q\d$/.test(k);for(const k in DEF_RULES)s.rules[k]=k==='card'?or.card==='stor'?'stor':'keep':isQ(k)&&or[k]==='auto'||own1(RULE_N,or[k])&&(k.startsWith('eq')||isQ(k)||k==='af'||or[k]!=='salv')?or[k]:DEF_RULES[k];
 // 舊存檔沒有品質規則：照原本的「精工以上一律保留」「極品一律存倉」換成同樣的效果
 if(!('q2'in or)&&(o.afOn===true||o.keepQ===false))Object.assign(s.rules,o.afOn===true?{q2:'auto',q3:o.afTop===false?'auto':'stor',q4:'stor'}:{q2:'auto',q3:'auto',q4:'auto'});
 s.useIt={};s.autoB={};for(const k in obj(o.useIt))if(own1(ITEMS,k))s.useIt[k]=!!o.useIt[k];for(const k in obj(o.autoB))if(own1(ITEMS,k))s.autoB[k]=!!o.autoB[k];
 s.sup=cleanSup(o);
 s.pri={};for(const k in obj(o.pri))if(own1(MON,k)&&o.pri[k])s.pri[k]=1;
 const seen={};s.skR=arr(o.skR).filter(r=>r&&own1(SK,r.id)&&!SK[r.id].pas&&!SK[r.id].esc&&!seen[r.id]&&(seen[r.id]=1)).slice(0,30).map(cleanSk);
 // skA：「智慧判斷」時每個技能的條件，以及增益與脫身技能的條件；_on 是舊版技能欄的自動施展開關
 s.skA={};for(const id in obj(o.skA))if(own1(SK,id)&&!SK[id].pas)s.skA[id]=cleanSk({...obj(o.skA[id]),id});
 for(const id in obj(o._on))if(o._on[id]===false&&own1(SK,id)&&!SK[id].pas&&!s.skA[id])s.skA[id]=cleanSk({id,on:false});
 s.mom=own1(MOM,o.mom)?o.mom:'';
 s.agSt=arr(o.agSt).filter(g=>g&&own1(STN,g.k)).slice(0,12).map(g=>({k:g.k,v:nz(g.v,1,99,1)}));
 s.agSk=arr(o.agSk).filter(g=>g&&own1(SK,g.id)).slice(0,24).map(g=>({id:g.id,v:nz(g.v,1,10,1)}));
 s.mac=arr(o.mac).map(cleanMac).filter(Boolean).slice(0,AU_MACN);
 s.bhOn=!!o.bhOn;
 s.bhList=[...new Set(arr(o.bhList).filter(k=>auMap(k)&&MAPS[k].boss&&MON[MAPS[k].boss]))].slice(0,30);
 s.bhWait=['stay','exp','mat'].includes(o.bhWait)?o.bhWait:'exp';
 s.bhExp=o.bhExp==='fit'||o.bhExp==='best'||auMap(o.bhExp)?o.bhExp:'fit';
 s.bhMat=auMap(o.bhMat)?o.bhMat:'';
 if(Number.isInteger(o.bossB)&&o.bossB>=-1&&o.bossB<BUILD_N)s.bossB=o.bossB;
 return s}

// ── 技能規則：依玩家排的順序，條件都符合就用；都不符合就普通攻擊 ──
const auList=x=>{const s=setOf(x);return!!s&&s.skMode==='list'};
const skCastable=sk=>!sk.pas&&!sk.buff&&!sk.pbuff&&!sk.esc;
function auUsed(x,id,m){id=aid(x)+id;(A.skT||(A.skT={}))[id]=S.gt;if(m){const n=m.skN||(m.skN={});n[id]=(n[id]||0)+1}}
// 指定了對象種類、屬性或隊友狀態的規則（增益技能用來判斷要不要等遇到怪物才放）
const skLim=r=>!!r&&(r.tk!=='nveb'||!!r.te||tmHas(r));
// 增益在戰鬥中也要判斷的規則：上面那些，加上「自己 HP 低於」
const skIn=r=>skLim(r)||!!r&&r.hp<100,skInA=r=>!!r&&skSets(r).some(skIn);
function skCtx(x,D,m){const all=living(),mx=y=>D?D.get(aid(y)).maxhp:der(chOf(y)).maxhp,hf=y=>y.hp/mx(y),sf=y=>y.sp/Math.max(1,D?D.get(aid(y)).maxsp:der(chOf(y)).maxsp);let nr=-1,lo=null;
 return{all,hf,sf,low:()=>lo||(lo=all.reduce((a,y)=>hf(y)<hf(a)?y:a,all[0])),near:()=>nr<0?(nr=m?A.mons.filter(e=>e!==m&&!e.dead&&e.kind!=='boss'&&inAoe(e,m)).length:0):nr}}
const skKind=m=>m.kind==='boss'?'b':m.kind==='elite'?'e':m.var?'v':'n';
// 這條規則的條件是不是都符合。m 可以是空的（戰鬥外補增益時），這時和怪物有關的條件不檢查
const ruleOK=(r,sk,lv,x,d,m,c)=>r.or?skSets(r).some(q=>skOne(q,sk,lv,x,d,m,c)):skOne(r,sk,lv,x,d,m,c);
const skHit=(r,sk,lv,x,d,m,c)=>skSets(r).find(q=>skOne(q,sk,lv,x,d,m,c));   // 現在符合的是哪一組
function skOne(r,sk,lv,x,d,m,c){
 const sp=x.sp/d.maxsp*100;if(sp<r.spg||r.spl<100&&sp>r.spl||r.sp&&(x.sp-spCost(x,sk,lv))/d.maxsp*100<r.sp)return false;
 if(r.hp<100||r.hpg){const h=c.hf(sk.heal?c.low():x)*100;if(r.hp<100&&h>r.hp||h<r.hpg)return false}
 if(r.cb&&comboN()<r.cb)return false;if(r.bf&&!x.buffs[r.bf]&&!S.pbuffs[r.bf])return false;
 if(r.iv&&A.skT&&S.gt-(A.skT[aid(x)+r.id]??-1e9)<r.iv)return false;
 for(const k of r.st)if(k==='so'?allies().length>1:k==='gp'?allies().length<2:false)return false;
 if(tmHas(r)&&!tmOK(r,x,c))return false;
 if(!m)return true;
 if(!r.tk.includes(skKind(m)))return false;const el=mEl(m);if(r.te&&!r.te.includes(el))return false;
 if(r.el&&isAtk(sk)){const e=elm(skEl(sk,d),el);if(r.el===1?e<1:e<=1)return false}
 if(m.max&&(r.thp<100||r.thg)){const h=m.hp/m.max*100;if(r.thp<100&&h>r.thp||h<r.thg)return false}
 if(r.max&&m.skN&&(m.skN[aid(x)+r.id]||0)>=r.max)return false;
 for(const k of r.st){const deb=mHasDeb(m);if(k==='op'?m.opened:k==='nd'?deb:k==='dd'?!deb:k==='nr'?m.dist>1:k==='fr'?m.dist<=1:k==='ch'?!(m.chg>0):k==='rg'?!m.rage:k==='ag'?target(m)===x:false)return false}
 return!(r.near&&c.near()<r.near)}
// ── 只用技能攻擊（不普攻）：現在放不出來時，看看是不是等一下就能放（SP 不夠、冷卻中、間隔還沒到） ──
// 學會了、有開啟的攻擊技能；清單模式只看清單裡的
function skAtkRules(x=S){const s=setOf(x),L=s.skMode==='list'?s.skR.filter(r=>r.on):Object.keys(x.skills).map(id=>s.skA[id]||cleanSk({id})).filter(r=>r.on);
 return L.filter(r=>SK[r.id]&&isAtk(SK[r.id])&&x.skills[r.id]>0&&skOK(SK[r.id],x))}
// 最便宜的攻擊技能要多少 SP（找怪前先確認放得出一次）；沒開這個設定時是 0
function skNeed(d,x=S){const s=setOf(x);if(!s||!s.skOnly)return 0;const c=skAtkRules(x).map(r=>spCost(x,SK[r.id],x.skills[r.id])).filter(v=>v<=d.maxsp);return c.length?Math.min(...c):0}
// 有值得等的技能就原地等（回傳等待時要站的距離）；沒有任何技能能對這隻怪用時回傳 0，改用普攻以免卡住
function skWait(x,d,m,D){if(!setOf(x).skOnly)return 0;const c=skCtx(x,D,m),ch=chOf(x),pureSup=ch.adv&&ch.route==='sup';let g=0;
 for(const r of skAtkRules(x)){const sk=SK[r.id],lv=x.skills[r.id],cost=spCost(x,sk,lv);if(cost>d.maxsp)continue;
  if(pureSup&&x.sp-cost<d.maxsp*.45)continue;
  if(skSets(r).some(q=>skOne({...q,sp:0,spg:0,spl:100,iv:0},sk,lv,x,d,m,c)))g=Math.max(g,sk.range)}
 return g}
// SP 連最便宜的攻擊技能都放不出來時，改用普攻避免在場上發呆
const atkOr=(x,ch,d,m,D)=>{const w=!over()&&setOf(x)&&!(x.sp<skNeed(d,x))?skWait(x,d,m,D):0;return w?{type:'wait',range:w}:{type:'atk',range:CLS[ch.cls].range}};
function decideList(x,ch,d,m,D){
 const c=skCtx(x,D,m),all=c.all,hf=c.hf,low=c.low();
 for(const r of setOf(x).skR){if(!r.on)continue;const sk=SK[r.id];if(!skCastable(sk))continue;const lv=usable(x,ch,r.id);if(!lv||!ruleOK(r,sk,lv,x,d,m,c))continue;
  if(sk.rev){if(squad().some(c=>c.dead))return{type:'revive',id:r.id,range:99};continue}
  if(sk.heal){if(hf(low)>=1&&!(sk.revAll&&squad().some(c=>c.dead)))continue;return{type:'heal',id:r.id,range:99,tgt:tmLow(skHit(r,sk,lv,x,d,m,c),x,c)}}
  if(sk.tauntS){if(all.length>1&&m.angry&&target(m)!==x)return{type:'taunt',id:r.id,range:sk.range};continue}
  if(sk.debuff)return{type:'debuff',id:r.id,range:sk.range||9};
  return{type:'skill',id:r.id,range:sk.range}}
 return atkOr(x,ch,d,m,D)}
// 依目前學會的技能產生一份合理的起始清單
function auSkGen(){const ids=Object.keys(S.skills).filter(id=>SK[id]&&S.skills[id]>0&&skOK(SK[id],S)&&skCastable(SK[id])),d=der(),out=[],pw=id=>{const sk=SK[id];return skMul(sk,S.skills[id])*(sk.magic?d.matk:d.atk)/Math.max(.5,skCast(sk,S.skills[id],d)+.5)};
 for(const id of ids)if(SK[id].rev)out.push({id});
 for(const id of ids)if(SK[id].heal)out.push({id,hp:SK[id].cd?45:60});
 for(const id of ids)if(SK[id].tauntS||SK[id].debuff)out.push({id,st:SK[id].deb&&!SK[id].tauntD?['nd']:[]});
 const atk=ids.filter(id=>isAtk(SK[id])).sort((a,b)=>pw(b)-pw(a));
 for(const id of atk)if(SK[id].cd)out.push({id,tk:'eb'});
 for(const id of atk)if(!SK[id].cd&&SK[id].deb)out.push({id,sp:20,tk:'eb',st:['nd']});
 for(const id of atk)if(!SK[id].cd&&SK[id].aoe)out.push({id,sp:20,near:2});
 for(const id of atk)if(!SK[id].cd)if(!out.some(r=>r.id===id))out.push({id,sp:30,el:1});
 // 智慧判斷裡調過條件的技能，把條件一起帶過來
 return out.map(o=>cleanSk(S.set.skA[o.id]||o))}

// ── 目標選擇 ──
function auTarget(){const s=S.set,L=A.mons.filter(eligible);if(!L.length)return undefined;
 const dst=e=>cheb(e.x,e.y,S.px,S.py);
 if(s.teleN&&S.inv.gust>0&&S.gt-(A.gsT??-99)>=3&&L.every(e=>dst(e)>s.teleN))useGust('附近沒有獵物');
 const hasPri=L.some(e=>s.pri[e.id]);if(s.tgt==='near'&&!hasPri&&!s.tgtR)return undefined;
 let C=s.tgtR?L.filter(e=>dst(e)<=s.tgtR):L;if(!C.length)return undefined;
 const d=der();let best=null,bv=0;
 for(const e of C){const T=MON[e.id];let w=1;
  if(s.tgt==='exp')w=mEXP(T.lv)*lvMul(T.lv)*(e.kind==='elite'?2:e.var?1.2:1);
  else if(s.tgt==='elite')w=e.kind==='elite'?8:e.kind==='boss'?8:e.var?4:1;
  else if(s.tgt==='el')w=elm(d.el,mEl(e))**3;
  else if(s.tgt==='dense')w=1+A.mons.filter(o=>o!==e&&!o.dead&&o.kind!=='boss'&&cheb(o.x,o.y,e.x,e.y)<=2).length;
  else if(s.tgt==='easy')w=1/(mHP(T.lv)*(e.kind==='elite'?3:e.var?1.3:1));
  if(e.kind==='boss')w*=2;if(s.pri[e.id])w*=6;
  const v=w/(dst(e)+4);if(v>bv){bv=v;best=e}}
 return best||undefined}
// 旅人聖牌：safe 是脫身用，會避開主動怪；否則隨機。把整隊吹到同一張地圖的隨機位置
function warpTeam(safe,kind){let p=pick(A.W.spots);
 if(safe){let bv=-1;for(let i=0;i<24;i++){const q=pick(A.W.spots);let v=12;for(const e of A.mons)if(!e.dead&&e.kind!=='boss'&&MON[e.id].ag)v=Math.min(v,cheb(e.x,e.y,q[0],q[1]));if(v>bv){bv=v;p=q}}}
 S.px=p[0];S.py=p[1];A.trail=[];A.chase=null;A.walk=[];A.walkPortal=null;mcRegroup();emit('warp',kind||'gust')}
function useGust(why,safe){if(!(S.inv.gust>0)||!A.W||inCity()||A.tw)return false;addItem('gust',-1);led('use','gust');if(Q&&Q.pu)Q.pu.gust=(Q.pu.gust||0)+1;else if(typeof snapOnPot==='function')snapOnPot('gust',1);A.gsT=S.gt;
 warpTeam(safe);log('use',`${why?why+'，':''}${S.name}舉起旅人聖牌，聖牌化成光點，一陣風把隊伍帶到了別處（剩 ${S.inv.gust||0}）。`);return true}
// 法師技能「餘音」：效果和旅人聖牌相同，不花聖牌，但有冷卻，現身後全隊回復一些 HP。主角和出戰的傭兵都能放，誰放得出來就誰放
const echoBy=()=>living().find(x=>(x===S||x.mc)&&chOf(x).cls==='mg'&&usable(x,chOf(x),'echo'));
function useEcho(){if(!A.W||inCity()||A.tw)return false;const x=echoBy();if(!x)return false;const sk=SK.echo,ch=chOf(x),lv=ch.skills.echo;x.sp-=spCost(x,sk,lv);rt(x).cd.echo=sk.cd;skSt(x,'echo',1);
 warpTeam(true,'echo');for(const y of living()){const mx=der(chOf(y)).maxhp,v=Math.max(0,Math.min(mx-y.hp,R(mx*sk.back(lv))));y.hp+=v;if(v)skSt(x,'echo',0,0,v)}
 if(x===S)emit('buff','echo');else emit('cast',aid(x),'echo',[aid(x)]);
 log(x===S?'skill':'party',`一聲鐘響，${x.name}${living().length>1?'帶著全隊':''}化進「${sk.n}」的迴盪裡，在遠處重新現身，${living().length>1?'每人 ':''}HP 回復 ${R(sk.back(lv)*100)}%。`);return true}
// 估算這隻怪下一擊最多會打掉多少 HP（算法同 monAtk），快要出手、而且撐不住時回傳 true。滿血也會被一擊打倒的怪不算，逃了也沒用
function lethalNext(dt,m,d,x=S){const at=mcAt(x);if(x.hp>=d.maxhp*.9||!m.angry||(x===S?m.dist:cheb(at[0],at[1],m.x,m.y))>1)return false;const T=MON[m.id],w=Math.max(.35,dt*1.2),boss=m.kind==='boss',aoe=boss&&!m.chg&&m.skT<=w,crush=boss&&m.rage&&!m.chg&&(m.rT??99)<=w;
 if(m.chg>0?m.chg>w:!aoe&&!crush&&m.atkT>w)return false;if(!aoe&&target(m)!==x)return false;
 const tkEff=boss&&T.lv>=45?Math.max(.42,d.taken):d.taken,bAtkM=m.bbuf&&m.bbuf.atk?1+m.bbuf.atk:1;
 let v=mATK(T.lv)*m.atkM*bAtkM*(m.chg>0?CHG_MUL:crush?BOSS.crushM:1)*GAP_ATK((m.eL||T.lv)-(chOf(x).blv||S.blv))*(mft().atk||1)*(boss&&!m.tw?(1+BOSS.vr)*bossSoft(m,chOf(x)):1.15)*(1-d.def/(d.def+defK(m.eL||T.lv)))*tkEff;
 if(boss)v=aoe?d.maxhp*(m.rage?BOSS.aoeR:BOSS.aoe)*(m.aoeM||1)*1.1:v*BOSS.split**((m.n||1)-1);if((aoe||m.chg>0)&&d.aoeRed)v*=1-d.aoeRed;if(m.chg>0)v=Math.min(v,d.maxhp*.5);
 const el=mEl(m);if(el!=='無')v*=1-(d.res[el]||0)*(aoe?.55:1);if(d.rt[T.sh])v*=1-Math.min(.6,d.rt[T.sh]);
 return x.hp+(rt(x).absorb||0)<=v}
// 放棄目前的對手（首領算一場敗績），一段時間內不再找牠
function leaveMon(m){if(m.kind==='boss'){bossRec(0);if(Q)Q.bf=(Q.bf||0)+1;if(A){(A.bhSkip||(A.bhSkip={}))[S.map]=S.gt+600}if(!m.tw&&m.hx!=null){m.x=m.hx;m.y=m.hy}}m.angry=false;m.ign=S.gt+(m.kind==='boss'?600:60);m.taunt=null;m.chg=0;A.fU=0;A.mon=null;mcRegroup();clearCasts()}
// 回城脫身要在城裡休養一下，避免靠來回城市硬打高等獵場
const FLEE_REST=25;
// 脫身：HP 太低或打太久就不打了
// 「下一擊撐不住就脫身」是為了避免倒下扣經驗；打首領時還有同伴站著，倒下不算輸，所以不必逃
const fleeOneOK=m=>m.kind!=='boss'||m.tw||living().length<2;
function auFlee(dt,m,d,D){const s=S.set;if(!S.running||A.tw||S.hp<=0||m.tw)return false;
 // 傭兵也能各自設定：他撐不住時全隊一起脫身，用的方法照主角的
 for(const c of squad()){if(!c.mc||c.dead||!c.set.fleeHp&&!c.set.fleeOne)continue;const e=D?D.get(c.id):der(c),lo=c.set.fleeHp&&c.hp/e.maxhp*100<c.set.fleeHp;if(!lo&&!(c.set.fleeOne&&fleeOneOK(m)&&lethalNext(dt,m,e,c)))continue;
  log('warn',lo?`${c.name}的 HP 只剩 ${R(c.hp/e.maxhp*100)}%，全隊先脫身，放過${mName(m)}。`:`${mName(m)}的下一擊${c.name}恐怕撐不住，全隊搶先脫身。`);return fleeGo(m,d)}
 if(!s.fleeHp&&!s.fleeT&&!s.fleeOne)return false;
 if(A.fU!==m.uid){A.fU=m.uid;A.fT=0}A.fT+=dt;
 const low=s.fleeHp&&S.hp/d.maxhp*100<s.fleeHp,one=!low&&s.fleeOne&&fleeOneOK(m)&&lethalNext(dt,m,d),slow=s.fleeT&&m.kind!=='boss'&&A.fT>s.fleeT;if(!low&&!one&&!slow)return false;
 log('warn',low?`HP 只剩 ${R(S.hp/d.maxhp*100)}%，${S.name}決定先脫身，放過${mName(m)}。`:one?`${mName(m)}的下一擊恐怕撐不住，${S.name}搶先脫身。`:`和${mName(m)}耗了 ${s.fleeT} 秒還分不出勝負，改找別的獵物。`);
 if(low||one)return fleeGo(m,d);leaveMon(m);enterSearch();return true}
function fleeGo(m,d){leaveMon(m);pkClear('隊伍先脫身了');const f=S.set.fleeBy;if(f==='town'||!(f!=='card'&&useEcho()||f!=='echo'&&useGust('',true))){travel(svcCity());A.fleeW=FLEE_REST}else{A.ph='rest';A.aT=0}return true}

// ── 自動成長 ──
// 視窗正在幫傭兵暫配點數時，主角的自動成長不能把暫配清掉
function auGrow(){if(!pendId)return auGrow0();const p=PEND,k=SPEND;PEND={};SPEND={};auGrow0();PEND=p;SPEND=k}
function auGrow0(){const s=S.set,who=S.mc?S.name+'':'',lc=S.mc?'party':'sys';if(S.bbk)return;
 if(s.agStat!=='off'&&S.pts>0&&!(P==='char'&&hasPend())){const add={};PEND={};const inc=k=>{const c=sCost(S.stats[k]);if(S.stats[k]>=99||S.pts<c)return false;S.pts-=c;S.stats[k]++;add[k]=(add[k]||0)+1;return true};
  if(s.agStat==='list'){for(const g of s.agSt){while(S.stats[g.k]<g.v&&inc(g.k));if(S.stats[g.k]<g.v)break}}
  else{const pr=statPlan(S.cls,S.route,S.adv);let g=1;while(g){g=0;for(const k of pr)if(inc(k))g=1}}
  const t=Object.entries(add).map(([k,n])=>`${STN[k].split(' ')[1]} +${n}`);if(t.length)log(lc,`${who}自動配點：${t.join('、')}。`)}
 if(s.agSkill!=='off'&&S.skp>0){SPEND={};const t={};const up=id=>{S.skills[id]=(S.skills[id]||0)+1;S.skp--;t[id]=S.skills[id]};
  if(s.agSkill==='list'){for(const g of s.agSk){if(!SK[g.id]||skLock(g.id)!==''||SK[g.id].c!==S.cls)continue;while(S.skp>0&&(S.skills[g.id]||0)<g.v)up(g.id)}}
  else{while(S.skp>0){const b=skNextPick(S,null);if(!b)break;up(b)}}
  const k=Object.keys(t);if(k.length)log(lc,`${who}自動學習：${k.map(id=>`「${SK[id].n}」Lv ${t[id]}`).join('、')}。`)}}
// st：回城時連倉庫一起看。倉庫裡要有單獨換上就會變強的，才整批拿出來挑最好的一套（判斷有快取，沒有新裝備時幾乎不用算）
const storUp=()=>{const b=upBox(S),L=Object.keys(S.stor).filter(k=>IT(k).t==='eq'&&canEq(k)&&!noTouch(k));return L.some(k=>upG(S,b,k)>.5)?L:[]};
function auEquip(L,st){if(!S.set.agEquip||S.bbk||(A&&A.ph==='fight'))return;const x=st===true?storUp():[],ch=wearBest([...new Set([...(L||Object.keys(S.inv)).filter(k=>!S.lock[k]),...x])],.005,st===2||x.length>0).filter(c=>c[1]);
 if(ch.length)log(S.mc?'party':'sys',`${S.name}自動換上了${ch.map(c=>nm(c[1])).join('、')}。`)}
function doRefine(k){const key=S.eq[k];if(!key)return false;const r=rf(key);if(r>=REF_MAX)return false;
 const st=refStone(r),hc=refCore(r),fee=refFee(IT(key).lv||1,r),rn=refMatN(r),rm=rn?refMat(key):'';if(own('stone')<st||own('lordheart')<hc||S.zeny<fee||rn&&own(rm)<rn)return false;
 takeMat('stone',st);if(rn)takeMat(rm,rn);if(hc)takeMat('lordheart',hc);pay('強化裝備',fee);
 if(Math.random()<REF_RATE[r]){S.eq[k]=setRf(key,r+1);log('sys',`✦ 鐵錘落下，火花四濺——${whoT()}${nm(S.eq[k])}強化成功！`,1)}
 else if(r>0&&(smGuard??S.set.useGuard)&&own('guard')){takeMat('guard',1);log('warn',`強化失敗了，但守護卷軸化成光護住了${whoT()}${IT(key).n}，強化等級沒有下降。`)}
 else{const nr=Math.max(0,r-1);S.eq[k]=setRf(key,nr);log('warn',`鍛造師搖了搖頭……${whoT()}${IT(key).n}跌回 +${nr}。`)}
 return true}
function auRefine(){const t=S.set.agRef;if(!t||S.bbk)return;let n=0;const z=S.zeny;
 for(let g=0;g<60;g++){let b=null,bv=t;for(const s of['rh','body','head','legs','lh','foot']){const k=S.eq[s];if(!k||(s==='lh'&&two(S.eq.rh)))continue;const r=rf(k);if(r<bv&&S.zeny-refFee(IT(k).lv||1,r)>=S.set.agKeep&&!(refMatN(r)&&own(refMat(k))<refMatN(r))){bv=r;b=s}}
  if(!b)break;const o=S.eq[b];if(!doRefine(b))break;rekeyLo(o,S.eq[b]);n++}
 if(n)log(S.mc?'party':'sys',`${S.mc?S.name+'的裝備':''}自動強化 ${n} 次，花費 ${(z-S.zeny).toLocaleString()} 銀鐘幣。`)}
function auTown(){auEquip(null,true);mcEquip(null,true);goalWear();auRefine();smGuard=!!S.set.useGuard;try{for(const c of mcActive())if(c.set.agRef)asMerc(c,auRefine)}finally{smGuard=null}}

// ── 自訂規則：找下一隻怪之前檢查（每 5 秒一次），由上往下第一條成立的執行 ──
const nowH=()=>new Date(Date.now()-(A.offL||0)*1000).getHours();
function macS(){const m=S.macS||(S.macS={});if(m.map!==S.hunt){m.map=S.hunt;m.t=S.gt;m.b=S.st.b}return m}
const potN=()=>POT_HP().filter(k=>canPot(k)).reduce((a,k)=>a+S.inv[k],0);
function conOK(c){const m=macS(),t=S.gt-m.t;switch(c.t){
 case'lv':return S.blv>=c.v;case'jlv':return S.jlv>=c.v;case'mapT':return t>=c.v*60;case'zeny':return S.zeny>=c.v;
 case'dead':return(A.dT||[]).filter(x=>S.gt-x<3600&&x>=m.t).length>=Math.max(1,c.v);
 case'exph':return t>=600&&(S.st.b-m.b)/t*3600<c.v*1e4;case'pot':return potN()<=c.v;case'wt':return wt()/der().cap*100>=c.v;
 case'item':return own(c.w)>=Math.max(1,c.v);case'inmap':return S.hunt===c.v;
 case'hour':{const h=nowH();return c.v===c.w?true:c.v<c.w?h>=c.v&&h<c.w:h>=c.v||h<c.w}}return false}
function auPickMap(v){const ms=Object.keys(MAPS).filter(auMap);
 if(v==='best'){let b=null,bv=0;for(const k of ms){const m=S.mst[k];if(m&&m.t>=600&&m.b/m.t>bv){bv=m.b/m.t;b=k}}return b}
 if(v==='fit'){const f=ms.filter(k=>mRange(k)[0]<=S.blv).map(k=>[k,Math.abs((mRange(k)[0]+mRange(k)[1])/2-S.blv)]).sort((a,b)=>a[1]-b[1]);return f.length?f[0][0]:null}
 return ms.includes(v)?v:null}
// ── 自動換圖找王：依清單順序討伐已重生的首領，全部冷卻中則去設定的練功或打材料地圖 ──
const bhMaps=()=>Object.keys(MAPS).filter(k=>auMap(k)&&MAPS[k].boss&&MON[MAPS[k].boss]).sort((a,b)=>MON[MAPS[a].boss].lv-MON[MAPS[b].boss].lv||MAPS[a].n.localeCompare(MAPS[b].n,'zh-Hant'));
function bhWaitLeft(mid){const t=Math.max((S.bossT[mid]||0),(A&&A.bhSkip&&A.bhSkip[mid])||0)-S.gt;return t>0?t:0}
function bhReady(mid){
 const mp=MAPS[mid];if(!mp||!mp.boss||!MON[mp.boss])return false;
 if(bhWaitLeft(mid)>0)return false;
 if(A&&S.map===mid){const b=A.mons.find(e=>e.kind==='boss'&&!e.dead);if(b&&(b.ign||0)>S.gt)return false}
 return true;
}
function bhNextBoss(){
 const L=S.set.bhList;if(!L||!L.length)return null;
 const cur=L.indexOf(S.map),n=L.length;
 if(cur>=0&&bhReady(L[cur]))return L[cur];
 for(let i=1;i<=n;i++){const id=L[(Math.max(cur,-1)+i)%n];if(bhReady(id))return id}
 return null;
}
function bhFallback(){
 const s=S.set;
 if(s.bhWait==='exp')return auPickMap(s.bhExp)||auPickMap('fit');
 if(s.bhWait==='mat')return auMap(s.bhMat)?s.bhMat:null;
 return null;
}
function bhNextWait(){
 const L=S.set.bhList||[];if(!L.length)return 0;
 let mn=Infinity;for(const k of L){const w=bhWaitLeft(k);if(w>0&&w<mn)mn=w}
 return Number.isFinite(mn)?mn:0;
}
function auBossPick(){
 const s=S.set;if(!S.running||A.tw||S.pt||!s.bhOn||!s.bhList.length)return false;
 const nb=bhNextBoss();
 if(nb){if(S.hunt!==nb){S.hunt=nb;log('sys',`👑 自動找王：前往${MAPS[nb].n}討伐【首領】${MON[MAPS[nb].boss].n}。`,1)}return true}
 const fb=bhFallback();
 if(fb&&S.hunt!==fb){S.hunt=fb;const w=bhNextWait();log('sys',`👑 自動找王：目標首領皆尚未重生${w?`（最快約 ${dur(w)} 後）`:''}，先前往${MAPS[fb].n}${s.bhWait==='mat'?'打材料':'練功'}。`,1);return true}
 return false;
}
function auBossHunt(){
 const s=S.set;if(!S.running||A.tw||S.pt||!s.bhOn||!s.bhList.length)return false;
 if((A.pk||[]).some(pkHurt))return false;
 const nb=bhNextBoss();
 if(nb){
  if(S.map===nb){S.hunt=nb;checkBoss(true);return false}
  S.hunt=nb;log('sys',`👑 自動找王：前往${MAPS[nb].n}討伐【首領】${MON[MAPS[nb].boss].n}。`,1);
  travel(nb);return true;
 }
 const fb=bhFallback();
 if(fb&&S.map!==fb){
  S.hunt=fb;const w=bhNextWait();
  log('sys',`👑 自動找王：目標首領皆尚未重生${w?`（最快約 ${dur(w)} 後）`:''}，先前往${MAPS[fb].n}${s.bhWait==='mat'?'打材料':'練功'}。`,1);
  travel(fb);return true;
 }
 return false;
}
// 回傳 true 代表已經改變行程，呼叫的地方不用再找怪
function auRun(){if(!S.running||A.tw||S.gt-(A.auG??-99)<5)return false;A.auG=S.gt;const m=macS();
 for(let i=0;i<S.set.mac.length;i++){const r=S.set.mac[i];if(!r.on||!r.c.every(conOK))continue;const a=r.a;let done='';
  if(a.t==='hunt'){const k=auPickMap(a.v);if(!k||k===S.hunt)continue;if(S.pt&&S.pt.map!==k)continue;if(S.gt-m.t<300&&!r.c.some(c=>c.t==='dead'))continue;done=`換到${MAPS[k].n}`}
  else if(a.t==='build'){if(S.curB===a.v||S.bbk||buildBad(S.builds[a.v]))continue;done=`換成「${S.builds[a.v].n}」`}
  else if(a.t==='prof'){if(S.curP===a.v||!(S.prof||[])[a.v])continue;done=`套用設定檔「${S.prof[a.v].n}」`}
  else if(a.t==='town'){if(S.gt-(r._t??-1e9)<600)continue;done='回城'}
  else if(a.t==='note'){if(S.gt-(r._t??-1e9)<1800)continue;done='提醒'}
  else done='停止掛機';
  const tx=`規則 ${i+1}：${r.c.map(conTxt).join('，而且')} → ${done}`;log('sys',`⚙ ${tx}`,1);(S.macL||(S.macL=[])).unshift([Date.now()-(A.offL||0)*1000,tx]);S.macL.length=Math.min(S.macL.length,10);if(Q)(Q.au||(Q.au=[])).push(tx);
  Object.defineProperty(r,'_t',{value:S.gt,writable:true,configurable:true,enumerable:false});if(r.once)r.on=false;
  if(a.t==='hunt'){S.hunt=auPickMap(a.v);A.runD=0;A.dT=[];macS();travel(S.hunt);return true}
  if(a.t==='build')applyBuild(a.v,true);
  else if(a.t==='prof')applyProf(a.v,true);
  else if(a.t==='town'){travel(svcCity());return true}
  else if(a.t==='note')notify('gain','自訂規則提醒',r.c.map(conTxt).join('、'),'mac'+i);
  else{notify('warn','自訂規則停止掛機',r.c.map(conTxt).join('、'),'mac'+i);stopRun('依自訂規則停止掛機。');return true}
  return false}
 return false}
const conTxt=c=>c.t==='hour'?`現實時間 ${c.v}–${c.w} 點`:c.t==='inmap'?`人在${MAPS[c.v].n}`:c.t==='item'?`${ITEMS[c.w].n}達到 ${c.v.toLocaleString()} 個`:c.t==='exph'?`每小時經驗低於 ${c.v.toLocaleString()} 萬`:`${AU_CON[c.t][0]} ${c.v.toLocaleString()}${AU_CON[c.t][1].startsWith(' ')?AU_CON[c.t][1]:AU_CON[c.t][1]?' '+AU_CON[c.t][1]:''}`;
const actTxt=a=>a.t==='hunt'?`換到${a.v==='fit'?'等級最合適的獵場':a.v==='best'?'自己紀錄裡經驗最高的獵場':MAPS[a.v].n}`:a.t==='build'?`換成配點方案「${(S.builds[a.v]||{n:`方案 ${a.v+1}（空）`}).n}」`:a.t==='prof'?(S.prof||[])[a.v]?`套用設定檔「${S.prof[a.v].n}」`:`套用設定檔 ${a.v+1}（還是空的）`:AU_ACT[a.t];

// ── 設定檔 ──
const cleanWl=w=>{const o={};for(const k in obj(w))if(auMap(k))o[k]=arr(w[k]).filter(id=>own1(MON,id));return o},cleanOn=w=>{const o={};for(const k in obj(w))if(own1(SK,k))o[k]=!!w[k];return o};
const snapP=()=>{const s=cleanSet(S.set);delete s.bossB;delete s.fx;delete s.eco;return JSON.parse(JSON.stringify(S.mc?{set:s}:{set:s,wl:S.wl}))};
// 建議的整理規則：精工看詞條，極品以上存倉（只動原本設成「保留」的品質）
const recOld=()=>['q2','q3','q4'].some(q=>S.set.rules[q]==='keep');
function recSet(){const r=S.set.rules;S.set.afOn=true;if(r.q2==='keep')r.q2='auto';for(const q of['q3','q4'])if(r[q]==='keep')r[q]='stor';S.curP=null}
// 先試算：照建議規則，行囊裡的裝備會存倉、分解或賣掉幾件（不會真的改設定）
function recTry(){const s=S.set,c=S.curP,cnt=()=>{const o={stor:0,salv:0,sell:0};for(const q of bagPlan())if(IT(q.k).t==='eq')o[q.r]+=q.n;return o},a=cnt();S.set={...s,rules:{...s.rules}};try{recSet();const b=cnt();for(const k in b)b[k]=Math.max(0,b[k]-a[k]);return b}finally{S.set=s;S.curP=c}}
function putProf(p){const k={bossB:S.set.bossB,fx:S.set.fx,fxD:S.set.fxD,eco:S.set.eco,smFx:S.set.smFx,dropFx:S.set.dropFx,invList:S.set.invList};S.set=cleanSet({...JSON.parse(JSON.stringify(obj(p.set))),...k,_on:cleanOn(p.on)});if(!S.mc)S.wl=cleanWl(p.wl)}
function applyProf(i,quiet){const p=S.prof[i];if(!p)return;putProf(p);S.curP=i;if(!quiet)log(S.mc?'party':'sys',`${S.mc?S.name:''}套用了設定檔「${p.n}」。`,1)}
// 離線收益由 js/offline.js 接手（方案 C：實測快照＋戰力比值縮放＋輕量 1D Fallback＋事件驅動）
const auSeg=()=>S.running&&(S.set.mac.some(r=>r.on)||(S.set.bhOn&&S.set.bhList.length)||S.set.agStat!=='off'||S.set.agSkill!=='off'||S.set.agEquip||S.set.agRef>0);
function mergeQ(q,o){for(const k of['k','e','bs','b','j','dth','cd','lost','pot','est','dry','sv','ovf','trim'])q[k]=(q[k]||0)+(o[k]||0);for(const f of['it','bu','svG'])if(o[f]){q[f]=q[f]||{};for(const k in o[f])q[f][k]=(q[f][k]||0)+o[f][k]}if(o.au)(q.au||(q.au=[])).push(...o.au);q.halt=q.halt||o.halt;q.storHalt=q.storHalt||o.storHalt}

// ── 預設打法：一次換掉喝水、休息、脫身、找怪順序和連殺氣勢；技能規則、補貨、回城整理、自訂規則都不動 ──
// 一律全隊一起套用：s 每個人都套用；m 只寫在主角身上（休息門檻、找怪順序、避開菁英、脫身全隊共用主角的，尋寶氣勢傭兵不能用）。數值依實測選定
const PRE={
 eff:{n:'打怪效率',d:'先去怪多的地方，勤喝水、少休息。經驗和收入最多，但隊友比較常倒下。',s:{hpPot:50,spPot:50,hpOrd:'smart',mom:''},m:{rest:5,restHp:20,restTo:60,restToS:50,tgt:'dense',noElite:false,fleeHp:40,fleeOne:true}},
 safe:{n:'穩定安全',d:'避開菁英，提早補血和休息，氣勢換成「堅守」。最不容易倒下，經驗略少。',s:{hpPot:70,spPot:40,hpOrd:'strong',mom:'guard'},m:{rest:10,restHp:70,restTo:95,restToS:60,tgt:'near',noElite:true,fleeHp:40,fleeOne:true}},
 elite:{n:'專打菁英',d:'先找菁英，主角的氣勢換成「尋寶」。適合收集淬火石和結晶。',s:{hpPot:50,spPot:40,hpOrd:'smart',mom:''},m:{rest:5,restHp:40,restTo:80,restToS:50,tgt:'elite',noElite:false,fleeHp:40,fleeOne:true,mom:'loot'}},
 save:{n:'省藥水',d:'不喝 SP 藥水，HP 先用便宜的，SP 不夠就坐下休息。幾乎不花錢，但打怪慢一半，總收入反而略少；銀鐘幣不夠時再用。',s:{hpPot:50,spPot:0,hpOrd:'cheap',mom:''},m:{rest:5,restHp:40,restTo:80,restToS:50,tgt:'near',noElite:false,fleeHp:40,fleeOne:true}}};
const preOf=(k,x)=>x.mc?PRE[k].s:{...PRE[k].s,...PRE[k].m};
const preIs=x=>Object.keys(PRE).find(k=>{const o=preOf(k,x);return Object.keys(o).every(f=>x.set[f]===o[f])})||'';
// 主角目前符合哪一種預設；same：名冊上的傭兵也都一樣
const preNow=()=>{const k=preIs(S);return{k,same:S.mcs.every(c=>preIs(c)===k)}},preTeam=()=>[S,...S.mcs];
// 復原用的備份 S.preU[人]：設定還停在某個預設時，連續試別的預設不會蓋掉最初的備份
function preSet(k,L){if(!PRE[k])return;const U=S.preU||(S.preU={});
 for(const x of L){const id=aid(x),o=preOf(k,x);if(!U[id]||!preIs(x)){U[id]={};for(const f of new Set([...Object.keys(PRE.eff.s),...(x.mc?[]:Object.keys(PRE.eff.m))]))U[id][f]=x.set[f]}
  x.set=cleanSet({...x.set,...o});x.curP=null}
 log('sys',`${L.length>1?'全隊':S.name}套用了預設「${PRE[k].n}」。`,1)}
function preUndo(L){const U=S.preU||{},D=L.filter(x=>U[aid(x)]);for(const x of D){x.set=cleanSet({...x.set,...U[aid(x)]});x.curP=null;delete U[aid(x)]}
 if(D.length)log('sys',`${D.length>1?'全隊':D[0].name}換回了套用預設以前的設定。`,1)}
function preHTML(){const cur=preNow(),U=S.preU||{};
 return`<section class="scard wide"><h3><span aria-hidden="true">✦</span>預設打法</h3>
  <p class="sub">${S.mcs.length?'按下就全隊一起套用。':''}會改喝水、休息、脫身、找怪順序和連殺氣勢；技能規則、補貨清單、回城整理和自訂規則都不動。</p>
  <div class="preg">${Object.entries(PRE).map(([k,p])=>`<button type="button" class="prb" data-a="preset" data-k="${k}" aria-pressed="${cur.k===k}"><b>${p.n}<i>${cur.k!==k?'':cur.same?'◆ 使用中':'◆ 使用中・有隊友不同'}</i></b><small>${p.d}</small></button>`).join('')}</div>
  <div class="crow">${B('preundo','復原成原本的設定','',!preTeam().some(x=>U[aid(x)]),'btn sm')}</div></section>`}

/* ---------- 行動方針面板：分頁與編輯 ---------- */
// 這幾頁管的是整趟掛機，不分人：看傭兵時只顯示說明
const SET_ALL={mac:'換獵場、換設定檔、回城、停止掛機這些規則管的是整趟冒險，全隊共用，在主角的「自訂規則」設定。',
 tidy:'行囊和倉庫全隊共用。哪些賣掉、哪些存倉庫、多重才回城，在主角的「回城整理」設定；出戰的傭兵用得上的裝備不會被賣掉。',
 view:'省電模式、戰鬥特效和遊戲速度對整個遊戲生效，在主角的「畫面」設定。'};
let setTab='combat',auSel=null,auMsg='',auCode='',auRst=false,auProfOpen=false;
const SET_TABS=[['combat','戰鬥與技能'],['hunt','找怪與首領'],['supply','補給與整理'],['auto','自動養成與腳本']];
const setTabNorm=()=>{if(S.mc&&setTab==='hunt')return'combat';if(!SET_TABS.some(t=>t[0]===setTab))setTab={base:'combat',skill:'combat',sup:'supply',tidy:'supply',grow:'auto',mac:'auto'}[setTab]||'combat';return setTab};
const setTabs=()=>{const T=setTabNorm(),mn=!S.mc?S.set.mac.filter(r=>r.on).length:0,bn=!S.mc&&S.set.bhOn&&S.set.bhList.length;return`<div class="ctabs wrapt" role="tablist">${SET_TABS.filter(([k])=>!S.mc||k!=='hunt').map(([k,t])=>`<button type="button" class="chip" role="tab" aria-selected="${T===k}" aria-pressed="${T===k}" data-a="au" data-k="tab" data-m="${k}">${t}${k==='auto'&&mn?` <span class="cnt">${mn}</span>`:k==='hunt'&&bn?` <span class="cnt">${bn}</span>`:''}</button>`).join('')}</div>`};
function auProfBar(){const opts=S.prof.map((p,i)=>p?`<option value="${i}" ${S.curP===i?'selected':''}>${esc(p.n)}</option>`:'').filter(Boolean).join('');
 return`<div class="au-pbar"><span>設定檔</span>${opts?`<select data-a="pQuick" aria-label="快速套用設定檔"><option value="">${S.curP!=null&&S.prof[S.curP]?esc(S.prof[S.curP].n):'目前自訂'}</option>${opts}</select>`:'<small class="sub">尚未儲存</small>'}<span style="flex:1"></span>${auB('profTog','',auProfOpen?'收起設定檔管理':'管理設定檔・分享代碼',false,auProfOpen?'btn sm pri':'btn sm')}</div>${auProfOpen?`<div class="sgrid" style="margin-bottom:10px">${auProfHTML()}</div>`:''}`}
const auB=(k,m,t,dis,cls='btn sm',lab)=>`<button type="button" class="${cls}" data-a="au" data-k="${k}" data-m="${m}" ${dis?'disabled':''} ${lab?`aria-label="${lab}" title="${lab}"`:''}>${t}</button>`;
const auSelct=(p,v,opts,lab)=>`<select id="au-${p}" data-au="${p}" aria-label="${lab||''}">${opts.map(([k,t])=>`<option value="${k}" ${String(k)===String(v)?'selected':''}>${t}</option>`).join('')}</select>`;
const auNum=(p,v,max,unit,lab,min=0)=>`<span class="nwrap"><input class="num" type="number" inputmode="numeric" id="au-${p}" data-au="${p}" min="${min}" max="${max}" value="${v}" aria-label="${lab||''}">${unit?`<small>${unit}</small>`:''}</span>`;
const auSeg2=(p,v,opts)=>`<span class="seg wrapt" role="group">${opts.map(([k,t])=>`<button type="button" class="keep" data-a="au" data-k="set" data-m="${p}=${k}" aria-pressed="${v===k}">${t}</button>`).join('')}</span>`;
const auMove=(p,i,n)=>auB('up',p+'.'+i,'↑',i<1,'btn sm sb','往上移')+auB('dn',p+'.'+i,'↓',i>=n-1,'btn sm sb','往下移')+auB('del',p+'.'+i,'✕',false,'btn sm sb','刪除');
// ── 技能規則的介面 ──
const skBuff=sk=>!!(sk.buff||sk.pbuff);
// 某個技能目前用的規則：照順序模式的攻擊與治療看清單，其他看 skA；沒設定過就是預設值
function skRuleOf(id){return(S.set.skMode==='list'&&skCastable(SK[id])?S.set.skR.find(r=>r.id===id):S.set.skA[id])||cleanSk({id})}
const skUse=id=>S.set.skMode==='list'&&skCastable(SK[id])?S.set.skR.some(r=>r.id===id&&r.on):skRuleOf(id).on&&(!skBuff(SK[id])||S.set.autoBuff);
// 依路徑取出規則（skR.0 或 skA.技能代號），skA 沒有時先建立
function auRule(p){const[a,b,o,i]=p.split('.');let r=null;if(a==='skR')r=S.set.skR[+b];else if(a==='skA'&&own1(SK,b)&&!SK[b].pas)r=S.set.skA[b]||(S.set.skA[b]=cleanSk({id:b}));return r?o==='or'?r.or&&r.or[+i]||null:r:null}
// 常用條件：一鍵套用，之後還可以再改
const SK_PRE={big:['只打菁英與首領',{tk:'eb'}],aoe:['怪多才放',{near:2}],fin:['收尾',{thp:30,thg:0}],deb:['先上削弱',{st:['nd']}],rich:['SP 充足才放',{spg:50,spl:100}],
 tank:['坦克危急',{tw:'tank',tl:50,tn:1,tg:0}],many:['兩名隊友受傷',{tw:'any',tl:70,tn:2,tg:0}],safe:['隊友安全才放',{tw:'any',tg:50,tl:100}],shd:['隊友沒護盾就補',{tw:'any',st:['sh']}]};
const skPreOK=(k,sk)=>{const t=['tank','many','safe','shd'].includes(k);if(k==='shd')return!!(sk.pabsorb||sk.pabsorbHp);if(isAtk(sk))return k==='safe'||!t&&(k==='aoe'?sk.aoe:k==='deb'?sk.deb:true);return(k==='tank'||k==='many')&&!sk.rev};
const rgTxt=(n,g,l)=>g&&l<100?`${n} ${g}～${l}%`:g?`${n} 高於 ${g}%`:l<100?`${n} 低於 ${l}%`:'';
const tmTxt=r=>{if(!tmHas(r))return'';const n=r.tw==='any'?'隊友':TM_W[r.tw],t=[r.tl<100?`${r.tn>1?`${r.tn} 名`:''}${n} HP 低於 ${r.tl}%`:'',r.tg?`${n} HP 都高於 ${r.tg}%`:'',r.ts<100?`${n} SP 低於 ${r.ts}%`:'',...r.st.filter(k=>TM_ST.includes(k)).map(k=>SK_ST[k][0].replace('隊友',n))];return t.filter(Boolean).join('・')};
const skTxt=r=>SK[r.id].esc?'脫身時優先使用':skSets(r).map(skTxt1).join('，或是 ');
function skTxt1(r){const sk=SK[r.id],t=[];
 if(r.tk!=='nveb')t.push('對'+[...r.tk].map(k=>SK_K[k]).join('、'));if(r.te)t.push(`${[...r.te].join('、')}屬性`);if(r.el&&isAtk(sk))t.push(SK_EL[r.el]);
 t.push(...r.st.filter(k=>!TM_ST.includes(k)).map(k=>SK_ST[k][0]),rgTxt(sk.heal?'有人 HP':'自己 HP',r.hpg,r.hp),rgTxt('SP',r.spg,r.spl),r.sp?`放完留 SP ${r.sp}%`:'',rgTxt('怪物 HP',r.thg,r.thp),r.near?`周圍 ${r.near} 隻以上`:'',r.bf?`有「${SK[r.bf].n}」時`:'',r.cb?`連殺 ${r.cb} 以上`:'',r.iv?`每 ${r.iv} 秒一次`:'',r.max?`每隻最多 ${r.max} 次`:'',tmTxt(r));
 const o=t.filter(Boolean);return o.length?o.join('，而且'):sk.rev?'有隊友倒下時':sk.tauntS?'怪物盯上隊友時':sk.debuff?(sk.tauntD?'群體挑釁或補減益時':'怪物尚未有此減益時'):sk.heal?(S.set.skMode==='list'?'有人受傷時':'HP 低時自動判斷'):skBuff(sk)?'效果結束就補':'隨時都能放'}
// ── 技能現在為什麼沒放（只在行動方針開著時每 0.4 秒算一次，和戰鬥共用同一套判斷） ──
const SKW={};let skWT=0;
// 把規則拆成一條一條，各自用 ruleOK 檢查，回傳第一條不符合的說明
function ruleWhy(r,sk,lv,x,d,m,c){
 const b=cleanSk({id:r.id}),P100=v=>R(v*100)+'%',tms=c.all.filter(y=>tmIs(r,x,y)),n=r.tw==='any'?'隊友':TM_W[r.tw],lo=f=>Math.min(...tms.map(f)),
 T=[[['spg','spl'],()=>`SP ${P100(x.sp/d.maxsp)}，要${rgTxt('',r.spg,r.spl).trim()}`],[['sp'],()=>`放完會少於保留的 SP ${r.sp}%`],
  [['hp','hpg'],()=>`${sk.heal?'隊伍最低 HP':'自己 HP'} ${P100(c.hf(sk.heal?c.low():x))}，要${rgTxt('',r.hpg,r.hp).trim()}`],[['cb'],()=>`連殺 ${comboN()}，要 ${r.cb} 以上`],[['iv'],()=>`間隔還沒到（每 ${r.iv} 秒一次）`],
  [['tw','tl','tn'],()=>tms.length?`${n} HP ${P100(lo(c.hf))}，要${r.tn>1?` ${r.tn} 人`:''}低於 ${r.tl}%`:`隊伍裡沒有${n}`],[['tw','tg'],()=>tms.length?`${n} HP 最低 ${P100(lo(c.hf))}，要全都高於 ${r.tg}%`:`隊伍裡沒有${n}`],[['tw','ts'],()=>tms.length?`${n} SP ${P100(lo(c.sf))}，要低於 ${r.ts}%`:`隊伍裡沒有${n}`],
  [['thp','thg'],()=>`怪物 HP ${P100(m.hp/m.max)}，要${rgTxt('',r.thg,r.thp).trim()}`],[['near'],()=>`目標周圍有 ${c.near()} 隻，要 ${r.near} 隻以上`],[['tk']],[['te']],[['el']],[['bf']],[['max'],()=>`這隻怪已經用滿 ${r.max} 次`]];
 for(const k of r.st){const o={...b,tw:r.tw,st:[k]};if(!ruleOK(o,sk,lv,x,d,m,c))return'條件沒符合：'+skTxt(o)}
 for(const[fs,f]of T){const o={...b};for(const k of fs)o[k]=r[k];if(!ruleOK(o,sk,lv,x,d,m,c))return f?f():'條件沒符合：'+skTxt(o)}
 return''}
// 回傳 [狀態, 說明]：ok 正在生效或馬上會放、w 還在等
function skWhy(x,id){const sk=SK[id],ch=chOf(x),lv=ch.skills[id],s=setOf(x);if(!sk||!lv||!s)return['',''];
 const list=s.skMode==='list'&&skCastable(sk),r=(list?s.skR.find(q=>q.id===id):s.skA[id])||cleanSk({id}),buf=skBuff(sk);if(!r.on||buf&&!s.autoBuff)return['',''];
 if(x!==S&&!squad().includes(x))return['w','沒有出戰'];if(!alive(x))return['w','倒下了，等復活或歸隊'];
 const d=der(ch),rx=rt(x);
 if(buf){const t=sk.pbuff?S.pbuffs[id]&&S.pbuffs[id].t:x.buffs[id];if(t>0)return['ok',`生效中，還有 ${Math.ceil(t)} 秒`]}
 if(inCity())return['w','在城裡不施放'];if(over())return['w',`負重超過 ${R(OVW*100)}%，放不出技能`];
 if(rx.cast&&rx.cast.ac.id===id)return['ok','正在詠唱'];
 const cost=spCost(x,sk,lv);if(rx.cd[id]>0)return['w',`冷卻中，還有 ${Math.ceil(rx.cd[id])} 秒`];if(x.sp<cost)return['w',`SP 不夠：要 ${cost}，現在 ${R(x.sp)}`];
 if(sk.magic&&sk.aoe&&(rx.brkT||0)>S.gt)return['w','剛被打斷，暫時放不出範圍魔法'];
 if(buf&&s.buffSp&&(x.sp-cost)/d.maxsp*100<s.buffSp)return['w',`要保留 SP ${s.buffSp}%`];
 const D=new Map(allies().map(y=>[aid(y),der(chOf(y))])),m=A.ph==='fight'&&A.mon&&A.mon.hp>0?A.mon:null,c=skCtx(x,D,m),sets=skSets(r),no=sets.map(q=>ruleWhy(q,sk,lv,x,d,m,c)),yes=sets.filter((q,i)=>!no[i]),q0=yes[0];
 if(!q0)return['w',no[0]+(no.length>1?`（另外 ${no.length-1} 種情況也還沒）`:'')];
 if(buf)return m?s.buffIn||m.kind==='boss'||yes.some(skIn)||skHasSh(sk)?['ok','馬上施放']:['w','打完這場就補']:yes.every(skLim)?['w','等遇到魔物再判斷']:['ok','準備施放'];
 if(sk.rev&&!downs().length)return['w','沒有隊友倒下'];
 if(sk.heal&&!(sk.revAll&&downs().length)&&c.hf(c.low())>=1)return['w','沒有人受傷'];
 if(!m)return['w','等遇到魔物'];
 const ac=decide(x,ch,d,m,D);if(ac.id===id)return['ok','下一個就放'];
 if(sk.heal)return['w',`最低 HP ${R(c.hf(c.low())*100)}%，還不用治療`];
 if(sk.tauntS)return['w',living().length<2?'沒有隊友，不需要挑釁':'魔物已經盯著自己'];
 if(sk.debuff)return['w',ac.id&&SK[ac.id]?`先放「${SK[ac.id].n}」`:'減益還在，或不需要牽制'];
 if(!list&&!s.skOnly&&m.kind==='normal'&&!q0.sp&&!q0.spg&&x.sp-cost<d.maxsp*SP_KEEP)return['w',`打一般怪時保留 SP ${R(SP_KEEP*100)}%`];
 return['w',ac.id&&SK[ac.id]?`${list?'排在前面的':'比較適合放'}「${SK[ac.id].n}」${list?'先放':''}`:ac.type==='wait'?'等技能可以放':'普攻比較划算']}
const skWTxt=(x,id)=>{const[k,t]=skWhy(x,id),l=A.skT&&A.skT[aid(x)+id];return[k,t&&`${t}${k!=='ok'&&l!=null?`（上次 ${durTxt(Math.max(0,S.gt-l))}前）`:''}`]};
function skWTick(){const n=performance.now();if(P!=='set'||!S||!A||S.mc||n-skWT<400)return;const L=document.querySelectorAll('#db .skw');if(!L.length)return;skWT=n;const x=mcView()||S;
 for(const e of L){const id=e.dataset.sk,[k,t]=skWTxt(x,id);SKW[aid(x)+id]=[k,t];if(e.textContent!==t)e.textContent=t;e.className='skw '+k}}
// ── 施放時機的編輯：只列出加了的條件，每一條是一句話；沒加的收在「＋ 加條件」裡 ──
// g 分類、n 選單上的名字、on 有沒有設、set 加入時的預設值、clr 拿掉、row 這一條的句子、for 哪些技能能用（a 攻擊、b 增益、o 其他）
let auAddP='';
const CD_G={self:'自己',team:'隊友',mon:'怪物',pace:'節奏'};
const cdNum=(f,mx,u,mn=1)=>(r,p,lab)=>auNum(p+'.'+f,r[f],mx,u,lab,mn);
const cdTw=(r,p)=>auSelct(p+'.tw',!S.mc&&r.tw==='me'?'any':r.tw,Object.entries(TM_W).filter(([k])=>k!=='me'||S.mc),'看哪些隊友');
const cdChip=(p,f,k,t,on)=>`<button type="button" class="chip" data-a="au" data-k="chip" data-m="${p}.${f}.${k}" aria-pressed="${!!on}">${t}</button>`;
const cdSt=(k,g,n,t,f)=>({g,n,for:f,on:r=>r.st.includes(k),st:k,row:t});
const CD={
 hp:{g:'self',n:'HP 低於',heal:'有人 HP 低於',for:'abo',on:r=>r.hp<100,set:{hp:50,hpg:0},clr:{hp:100},row:(r,p,sk)=>`${sk.heal?'隊伍中有人的':'自己的'} HP 低於 ${cdNum('hp',99,'%')(r,p,'HP 低於')}`},
 hpg:{g:'self',n:'HP 高於',for:'abo',no:sk=>sk.heal,on:r=>r.hpg>0,set:{hpg:50,hp:100},clr:{hpg:0},row:(r,p)=>`自己的 HP 高於 ${cdNum('hpg',99,'%')(r,p,'HP 高於')}`},
 spg:{g:'self',n:'SP 高於',for:'abo',on:r=>r.spg>0,set:{spg:50,spl:100},clr:{spg:0},row:(r,p)=>`自己的 SP 高於 ${cdNum('spg',99,'%')(r,p,'SP 高於')}`},
 spl:{g:'self',n:'SP 低於',for:'abo',on:r=>r.spl<100,set:{spl:50,spg:0},clr:{spl:100},row:(r,p)=>`自己的 SP 低於 ${cdNum('spl',99,'%')(r,p,'SP 低於')}`},
 sp:{g:'self',n:'放完要留 SP',for:'abo',on:r=>r.sp>0,set:{sp:20},clr:{sp:0},row:(r,p)=>`放完至少還有 SP ${cdNum('sp',95,'%')(r,p,'放完保留 SP')}`},
 bf:{g:'self',n:'有某個增益',for:'ao',no:()=>!cdBf().length,on:r=>!!r.bf,set:()=>({bf:cdBf()[0]}),clr:{bf:''},row:(r,p)=>`自己身上有 ${auSelct(p+'.bf',r.bf,[...new Set([r.bf,...cdBf()])].map(id=>[id,SK[id].n]),'自己的增益')}`},
 so:cdSt('so','self','單獨冒險','單獨冒險，沒有隊友','abo'),gp:cdSt('gp','self','有隊友','隊伍裡有其他人','abo'),
 tl:{g:'team',n:'HP 低於',for:'abo',on:r=>r.tl<100,set:{tl:50,tn:1,tg:0},clr:{tl:100,tn:1},row:(r,p,sk)=>`${cdTw(r,p)} 的 HP 低於 ${cdNum('tl',99,'%')(r,p,'隊友 HP 低於')}，至少 ${cdNum('tn',5,'人')(r,p,'至少幾個人')}${sk.heal&&!sk.all?'<small class="sub">會補這位隊友，自己受傷時不算</small>':''}`},
 tg:{g:'team',n:'HP 全都高於',for:'abo',on:r=>r.tg>0,set:{tg:60,tl:100},clr:{tg:0},row:(r,p)=>`${cdTw(r,p)} 的 HP 全都高於 ${cdNum('tg',99,'%')(r,p,'隊友 HP 高於')}`},
 ts:{g:'team',n:'SP 低於',for:'abo',on:r=>r.ts<100,set:{ts:40},clr:{ts:100},row:(r,p)=>`${cdTw(r,p)} 的 SP 低於 ${cdNum('ts',99,'%')(r,p,'隊友 SP 低於')}`},
 td:cdSt('td','team','有人倒下',(r,p)=>`${cdTw(r,p)} 有人倒下`,'abo'),tu:cdSt('tu','team','沒有人倒下',(r,p)=>`${cdTw(r,p)} 都還站著`,'abo'),
 ta:cdSt('ta','team','有異常狀態',(r,p)=>`${cdTw(r,p)} 有人中毒、緩速、破甲、虛弱或詛咒`,'abo'),sh:cdSt('sh','team','沒有護盾',(r,p)=>`${cdTw(r,p)} 有人身上沒有護盾`,'abo'),
 tk:{g:'mon',n:'怪物種類',for:'abo',on:r=>r.tk!=='nveb',set:{tk:'eb'},clr:{tk:'nveb'},row:(r,p)=>`對象是 <span class="skch">${Object.entries(SK_K).map(([k,t])=>cdChip(p,'tk',k,t,r.tk.includes(k))).join('')}</span>`},
 te:{g:'mon',n:'怪物屬性',for:'a',on:r=>!!r.te,set:{te:'火'},clr:{te:''},row:(r,p)=>`怪物屬性是 <span class="skch">${[...ELS,'無'].map(e=>cdChip(p,'te',e,e,r.te.includes(e))).join('')}</span>`},
 el:{g:'mon',n:'屬性剋制',for:'a',on:r=>r.el>0,set:{el:1},clr:{el:0},row:(r,p)=>`<span class="skch">${cdChip(p,'el',1,'怪物不抗這個屬性',r.el===1)}${cdChip(p,'el',2,'剛好剋制怪物',r.el===2)}</span>`},
 thp:{g:'mon',n:'HP 低於',for:'ao',on:r=>r.thp<100,set:{thp:30,thg:0},clr:{thp:100},row:(r,p)=>`怪物的 HP 低於 ${cdNum('thp',99,'%')(r,p,'怪物 HP 低於')}`},
 thg:{g:'mon',n:'HP 高於',for:'ao',on:r=>r.thg>0,set:{thg:50,thp:100},clr:{thg:0},row:(r,p)=>`怪物的 HP 高於 ${cdNum('thg',99,'%')(r,p,'怪物 HP 高於')}`},
 near:{g:'mon',n:'周圍怪物數量',for:'ao',on:r=>r.near>0,set:{near:2},clr:{near:0},row:(r,p)=>`目標身邊至少還有 ${cdNum('near',10,'隻')(r,p,'周圍幾隻')}`},
 op:cdSt('op','mon','剛開戰','剛開戰，還沒有人打到牠','a'),nd:cdSt('nd','mon','還沒被削弱','怪物身上沒有削弱效果','a'),dd:cdSt('dd','mon','已被削弱','怪物身上有削弱效果','a'),
 nr:cdSt('nr','mon','貼身','怪物就在身邊（1 格內）','ao'),fr:cdSt('fr','mon','還沒貼身','怪物還在 2 格以外','a'),
 ch:cdSt('ch','mon','正在蓄力','菁英怪正準備重擊','ao'),rg:cdSt('rg','mon','首領狂怒','首領 HP 剩三成以下','ao'),ag:cdSt('ag','mon','盯上隊友','怪物正在打別人','a'),
 iv:{g:'pace',n:'每隔幾秒',for:'abo',on:r=>r.iv>0,set:{iv:10},clr:{iv:0},row:(r,p)=>`距離上次施放超過 ${cdNum('iv',600,'秒')(r,p,'間隔秒數')}`},
 max:{g:'pace',n:'每隻怪幾次',for:'ao',on:r=>r.max>0,set:{max:1},clr:{max:0},row:(r,p)=>`同一隻怪最多放 ${cdNum('max',20,'次')(r,p,'最多幾次')}`},
 cb:{g:'pace',n:'連殺數',for:'abo',on:r=>r.cb>0,set:{cb:20},clr:{cb:0},row:(r,p)=>`連殺達到 ${cdNum('cb',999,'')(r,p,'連殺數')}`}};
const cdBf=()=>Object.keys(S.skills).filter(id=>SK[id]&&S.skills[id]>0&&skBuff(SK[id])&&skOK(SK[id],S));
const cdOK=(k,sk)=>CD[k].for.includes(isAtk(sk)?'a':skBuff(sk)?'b':'o')&&!(CD[k].no&&CD[k].no(sk));
function cdAdd(q,k){const c=CD[k];if(!c)return;if(c.st)q.st=[...q.st.filter(x=>x!==c.st&&x!==SK_OPP[c.st]),c.st];else Object.assign(q,typeof c.set==='function'?c.set():c.set)}
function cdDel(q,k){const c=CD[k];if(!c)return;if(c.st)q.st=q.st.filter(x=>x!==c.st);else Object.assign(q,c.clr)}
function skEd(p,r){const sk=SK[r.id],L=[r,...(r.or||[])],many=L.length>1,PR=Object.entries(SK_PRE).filter(([k])=>skPreOK(k,sk));
 const pres=pp=>PR.length?`<div class="skq"><small>常用</small>${PR.map(([k,[t]])=>`<button type="button" class="chip pre" data-a="au" data-k="skP" data-m="${pp}.${k}">${t}</button>`).join('')}</div>`:'';
 const menu=(pp,q)=>`<div class="skm">${Object.entries(CD_G).map(([g,t])=>{const ks=Object.keys(CD).filter(k=>CD[k].g===g&&cdOK(k,sk)&&!CD[k].on(q));return ks.length?`<div class="skq"><small>${t}</small>${ks.map(k=>`<button type="button" class="chip" data-a="au" data-k="cAdd" data-m="${pp}.${k}">${sk.heal&&CD[k].heal||CD[k].n}</button>`).join('')}</div>`:''}).join('')}</div>`;
 const box=(q,i)=>{const pp=i?`${p}.or.${i-1}`:p,on=Object.keys(CD).filter(k=>CD[k].on(q)),op=auAddP===pp;
  return`${i?'<div class="skor"><span>或是</span></div>':''}<div class="skx">${many?`<div class="skxh"><b>情況 ${i+1}</b>${auB('orDel',`${p}.${i}`,'刪除',false,'btn sm',`刪除情況 ${i+1}`)}</div>`:''}
   ${on.length?on.map((k,j)=>`<div class="skc">${auB('cDel',pp+'.'+k,'✕',false,'btn sm sb','拿掉這個條件')}<i>${j?'而且':'當'}</i><span>${typeof CD[k].row==='function'?CD[k].row(q,pp,sk):CD[k].row}</span></div>`).join(''):`<p class="sub">${many&&L.some(o=>!skEmpty(o))?'還沒加條件，這種情況先不算。':`還沒加條件，現在是：${skTxt1(cleanSk1({id:r.id}))}。`}</p>${pres(pp)}`}
   <div class="crow">${auB('cMenu',pp,op?'收起':'＋ 加條件',false,op?'btn sm':'btn sm pri')}</div>${op?(on.length?pres(pp):'')+menu(pp,q):''}</div>`};
 return`<div class="ske">${L.map(box).join('')}<div class="crow">${L.length<=SK_OR&&!L.some(skEmpty)?auB('orAdd',p,'＋ 另一種情況也要放'):''}${many||!skEmpty(r)?auB('skC',p,'全部清除'):''}</div>${skBuff(sk)?'<p class="sub">看隊友、怪物種類或自己的 HP 低於多少時，會在戰鬥中判斷；其他的在找怪時就先補好。</p>':''}</div>`}
// 技能說明拆成「做什麼」和 SP、詠唱這些數字
function skPart(sk,lv){const t=[`SP ${skSP(sk,lv)}`],c=castOf(sk,lv),b=skBuff(sk);if(b)t.push(`維持 ${bDur(sk,lv)} 秒`);if(!b&&c)t.push(`詠唱 ${c.toFixed(1)} 秒`);if(sk.cd)t.push(`冷卻 ${sk.cd} 秒`);if(isAtk(sk))t.push(`射程 ${sk.range} 格`);
 let w=skInfo(sk,lv);for(const x of[b?`・${bDur(sk,lv)} 秒・SP ${skSP(sk,lv)}`:`・SP ${skSP(sk,lv)}`,c&&!b?`・詠唱 ${c.toFixed(1)} 秒`:'',sk.cd?`・冷卻 ${sk.cd} 秒`:'',isAtk(sk)?`・射程 ${sk.range}`:'','・單體傷害'])if(x)w=w.replace(x,'');
 if(b&&!sk.pbuff)w='自己：'+w;return[w.replace(/・/g,'；').replace(/^；/,''),t]}
const skDesc=(sk,lv)=>{const[w,t]=skPart(sk,lv);return`<small class="skd">${w}</small><small class="sktg">${t.map(x=>`<i>${x}</i>`).join('')}</small>`};
function skCard(id,p,r,i,n){const sk=SK[id],lv=S.skills[id]||0,op=auSel==='sk:'+id,list=i!=null,off=!r.on||!lv;
 return`<div class="aur${off?' off':''}" id="rule-${id}"><div class="auh">${list?`<b class="aun">${i+1}</b>`:''}${skIcon(id,34)}<div class="g"><b>${sk.n}</b> ${typePill(sk)}${areaPill(sk)} <small class="skl">Lv ${lv}</small>${skDesc(sk,lv||1)}<small class="aut"><b>什麼時候放</b>${lv?(r.on?skTxt(r):'不使用'):'還沒學會'}</small>${lv&&r.on&&!sk.esc?(w=>`<small class="skw ${w[0]}" data-sk="${id}">${w[1]}</small>`)(SKW[(S.mc?S.id:'me')+id]||['','']):''}</div>
  <label class="sw"><input type="checkbox" id="au-${p}.on" data-au="${p}.on" ${r.on?'checked':''} aria-label="使用${sk.n}"><span></span></label></div>
  ${sk.esc?'':`<div class="crow">${auB('sel','sk:'+id,op?'收起':'改施放時機')}${list?auMove('skR',i,n):''}</div>`}${op&&!sk.esc?skEd(p,r):''}</div>`}
// ── 把技能設定複製給同職業的隊友（只複製對方也學會的技能） ──
let skCpArm='';
const skCpTo=x=>[S,...S.mcs].filter(y=>y!==x&&y.cls===x.cls),skCpN=(a,b)=>Object.keys(a.skills).filter(id=>SK[id]&&!SK[id].pas&&a.skills[id]>0&&b.skills[id]>0);
function skCopy(a,b){const ids=skCpN(a,b),s=a.set,t={...b.set,skA:{...b.set.skA}},cl=o=>JSON.parse(JSON.stringify(o));if(a.cls!==b.cls||!ids.length)return 0;
 for(const k of['skMode','skOnly','autoBuff','buffIn','buffSp'])t[k]=s[k];for(const id of ids)if(s.skA[id])t.skA[id]=cl(s.skA[id]);else delete t.skA[id];
 t.skR=cl(s.skR.filter(r=>ids.includes(r.id)));b.set=cleanSet(t);b.curP=null;log('sys',`把${a.name}的技能設定複製給了${b.name}（${ids.length} 個技能）。`);return ids.length}
function skCpHTML(){const x=whoC()||S,L=skCpTo(x);if(setTab!=='combat'||!S.mcs.length)return'';
 return`<section class="scard wide"><h3><span aria-hidden="true">⇉</span>把${esc(x.name)}的技能設定複製給別人</h3>${L.length?`<p class="sub">施放時機、順序和增益的設定都會複製，會蓋掉對方原本的；對方沒學會的技能會跳過。</p><div class="crow">${L.map(y=>{const id=aid(y),n=skCpN(x,y).length,ar=skCpArm===aid(x)+'>'+id;return B('skcp',ar?`確定蓋掉${esc(y.name)}的設定？`:`${esc(y.name)}（${n} 個技能）`,`data-k="${id}"`,!n,ar?'btn hot':'btn sm')}).join('')}</div>`:`<p class="sub">只能複製給同職業的人，隊伍裡沒有其他${CLS[x.cls].n}。</p>`}</section>`}
function auSkillHTML(ck){const s=S.set,on=s.skMode==='list',my=Object.keys(SK).filter(id=>S.skills[id]>0&&!SK[id].pas&&skOK(SK[id],S)),cs=my.filter(id=>skCastable(SK[id])),bs=my.filter(id=>skBuff(SK[id])),es=my.filter(id=>SK[id].esc),miss=cs.filter(id=>!s.skR.some(r=>r.id===id));
 const A_=id=>skCard(id,'skA.'+id,s.skA[id]||cleanSk({id}));
 let h=`<section class="scard wide"><h3><span aria-hidden="true">✦</span>攻擊與治療</h3>${auSeg2('skMode',s.skMode,[['auto','智慧判斷'],['list','照我的順序']])}
  <p class="sub">${on?'從第 1 招往下看，輪到第一個「時機到了」的技能就放；都還沒到就'+(s.skOnly?'等':'普通攻擊')+'。治療、復活、挑釁記得排在前面。':'不用排順序：時機到了的技能裡，自動挑傷害最高的放，有人 HP 低時先治療。不想用的技能把開關關掉。'}</p>`;
 h+=ck('skOnly','只用技能攻擊，不普通攻擊','SP 不夠或技能冷卻中就等，不會補普攻；SP 不夠放一次技能時會先坐下休息再找怪。沒有任何技能能對這隻怪使用，或 SP 用完卻還被魔物圍著時，才會普攻，避免卡住')+(s.skOnly&&!skAtkRules().length?'<p class="warnt">▲ 現在沒有開啟中的攻擊技能，所以還是會普攻。</p>':'');
 if(on)h+=s.skR.map((r,i)=>skCard(r.id,'skR.'+i,r,i,s.skR.length)).join('')
   +(s.skR.length?'':'<p class="sub">清單是空的，現在只會普通攻擊。</p>')
   +(miss.length?`<div class="rhd">還沒排進清單的技能<small>不加進來就不會施放</small></div>${miss.map(id=>`<div class="aur"><div class="auh">${skIcon(id,34)}<div class="g"><b>${SK[id].n}</b> ${typePill(SK[id])}${areaPill(SK[id])}${skDesc(SK[id],S.skills[id])}</div>${auB('skAdd',id,'＋ 加入',false,'btn sm',`把${SK[id].n}加入清單`)}</div></div>`).join('')}`:'')
   +`<div class="crow">${auB('skGen','','依目前學會的技能重新產生')}</div>`;
 else h+=cs.map(A_).join('')||'<p class="sub">還沒有學會攻擊或治療技能。</p>';
 h+=`</section><section class="scard wide"><h3><span aria-hidden="true">◈</span>增益技能</h3>${ck('autoBuff','自動施放增益技能','總開關；關掉後下面的增益都不會施放')}${ck('buffIn','戰鬥中也補自己的增益','打首領或久戰時效果不會斷')}<div class="srow"><label for="au-buffSp">放完增益至少保留 SP<small>所有增益共用；SP 不夠時先不補</small></label>${auNum('buffSp',s.buffSp,95,'%','保留 SP')}</div>${bs.length?bs.map(A_).join(''):'<p class="sub">還沒有學會增益技能。</p>'}</section>`;
 if(es.length)h+=`<section class="scard wide"><h3><span aria-hidden="true">➤</span>脫身技能</h3>${es.map(A_).join('')}<p class="sub">${S.mc?'全隊脫身時會由他施放，不只救自己。用不用餘音，看主角「補給與脫身」的脫身方式。':'什麼時候脫身，在「補給與脫身」設定。'}</p></section>`;
 return h}
// 連殺氣勢的選擇卡
function momHTML(){const k=momK();return`<section class="scard wide momc"><h3><span aria-hidden="true">✦</span>連殺氣勢</h3><p class="sub">${CB_GAP} 秒內接著打倒下一隻就會累積連殺。連殺到 ${MOM_T.join('、')} 各升一階，每階給四分之一的效果；坐下休息或回城太久會中斷。隨時可以換。${S.mc?'連殺次數全隊一起算，這裡選的氣勢只加在他自己身上。':S.mcs.length?'連殺次數全隊一起算，氣勢只加在自己身上；傭兵的氣勢在上面切換成他之後選。':''}</p>
  <div class="htgt" role="group" aria-label="連殺氣勢">${Object.entries(MOM).filter(([id])=>momOK(S,id)).map(([id,m])=>`<button type="button" data-a="au" data-k="set" data-m="mom=${id}" aria-pressed="${k===id}">${jIc(id,'mic2')}<b>${m.n}<i>${m.who}</i></b><small>滿階：${m.t(1)}</small></button>`).join('')}</div></section>`}
function auSupHTML(ck){const s=S.set,L=s.sup,city=svcCity(),add=Object.keys(ITEMS).filter(k=>supOK(k)&&!L.some(r=>r.k===k)),w=R(L.reduce((a,r)=>a+(supOn(r.k)?r.to*ITEMS[r.k].w:0),0)/der().cap*100);
 const note=k=>!supOn(k)?'▲ 上面取消了自動使用，所以不會補':!supSold(k,city)?`▲ ${MAPS[city].n}沒有賣，只有${Object.values(REGIONS).filter(r=>r.shop.includes(k)).map(r=>MAPS[r.city].n).join('、')}買得到`:'';
 return`<section class="scard"><h3><span aria-hidden="true">✚</span>補給</h3>${ck('supBack','物品不夠時自動回城補給','關掉後不會為了補給專程回城；因為其他原因回到城裡時，還是會順便補貨')}
  <div class="srow"><label for="au-supKeep">銀鐘幣剩多少就停止買補給<small>0 = 不保留，花光為止。離線時也適用；停買後沒有藥水，比較容易倒下。自己在市集買東西不受限</small></label>${auNum('supKeep',s.supKeep,999999999,'','保留銀鐘幣')}</div>
  ${s.supKeep&&S.zeny<=s.supKeep?`<p class="warnt">▲ 現在有 ${S.zeny.toLocaleString()} 銀鐘幣，已經到了保留金額，不會自動買補給。</p>`:''}
  <p class="sub">錢不夠時由上往下買。</p>
  ${L.map((r,i)=>{const I=ITEMS[r.k],u=supU(r.k),p='sup.'+i,t=note(r.k);return`<div class="supr${s.supBack?'':' nob'}"><div class="suph">${itIcon(r.k,30)}<div class="g"><b>${I.n}</b><small>持有 ${S.inv[r.k]||0}・單價 ${I.buy.toLocaleString()}</small></div><span class="crow">${auMove('sup',i,L.length)}</span></div>
   <div class="supf"><label class="supc"><input type="checkbox" id="au-${p}.back" data-au="${p}.back" ${r.back?'checked':''} ${s.supBack?'':'disabled'}><span>快用完就回城補給</span></label>${r.back&&s.supBack?`<span class="supn"><span>少於</span>${auNum(p+'.lo',r.lo,SUP_CAP,u,`${I.n}少於多少就回城`,1)}</span>`:''}<span class="supn"><span>${r.back&&s.supBack?'補到':'回城時順便補到'}</span>${auNum(p+'.to',r.to,SUP_CAP,u,`${I.n}補到多少`,1)}</span></div>${t?`<small class="warnt">${t}</small>`:''}</div>`}).join('')||'<p class="sub">還沒有要補的物品，藥水用完也不會自動回城。</p>'}
  ${L.length?`<p class="${w>=S.set.wtPct?'warnt':'sub'}">${w>=S.set.wtPct?'▲ ':''}全部補滿約佔負重的 ${w}%${w>=S.set.wtPct?'，太重了，撿不了多少東西':''}。</p>`:''}
  ${add.length&&L.length<SUP_N?`<div class="supa"><select id="supSel" aria-label="要加入補給的物品">${add.map(k=>`<option value="${k}">${ITEMS[k].n}（${ITEMS[k].buy.toLocaleString()}）</option>`).join('')}</select>${auB('supAdd','','＋ 加入補給')}</div>`:''}</section>`}
// 脫身方式的說明：寫出現在誰會餘音、有幾枚聖牌
function fleeTxt(f){if(f==='town')return'回城休養約 25 秒再出發，不花錢但比較慢';
 const who=[S,...mcActive()].filter(c=>c.cls==='mg'&&c.skills.echo>0&&!(setOf(c).skA.echo&&!setOf(c).skA.echo.on)).map(c=>c.name),e=who.length?`${who.join('、')}的「餘音」（冷卻 ${SK.echo.cd} 秒）`:'「餘音」（▲ 現在沒有法師會用，要先學會並開啟）',g=`旅人聖牌（有 ${S.inv.gust||0} 枚）`;
 return`換到同一張獵場的別處。${f==='card'?`只用${g}，用完改成回城`:f==='echo'?`只用${e}，冷卻中或 SP 不夠就回城`:`先用${e}，放不出來才用${g}，都沒有就回城`}`}
// 脫身：和技能設定同一種寫法，只列出有設的情況，任何一種到了就脫身
const FL={
 hp:{n:'HP 低於多少',on:s=>s.fleeHp>0,set:{fleeHp:25},clr:{fleeHp:0},row:s=>`${S.mc?'他':'主角'}的 HP 低於 ${auNum('fleeHp',s.fleeHp,90,'%','HP 低於',1)}`},
 one:{n:'下一擊可能倒下',on:s=>s.fleeOne,set:{fleeOne:true},clr:{fleeOne:false},row:()=>`${S.mc?'他':'主角'}下一擊可能會倒下<small class="sub">只看正面那隻；滿血也會被一擊打倒的，這條幫不上忙</small>`},
 t:{n:'打太久',me:1,on:s=>s.fleeT>0,set:{fleeT:60},clr:{fleeT:0},row:s=>`同一隻怪打超過 ${auNum('fleeT',s.fleeT,600,'秒','秒數',1)}<small class="sub">這種情況會放棄這隻、換一隻打；首領不受影響</small>`}};
function auFleeHTML(ck){const s=S.set,K=Object.keys(FL).filter(k=>!S.mc||!FL[k].me),on=K.filter(k=>FL[k].on(s)),off=K.filter(k=>!FL[k].on(s));
 return`<section class="scard"><h3><span aria-hidden="true">➤</span>脫身</h3><p class="sub">${on.length?'遇到下面任何一種情況，全隊就放棄戰鬥。':S.mc?'現在不會因為他脫身。':'現在會打到底，不會脫身。'}</p>
  <div class="ske"><div class="skx">${on.map((k,i)=>`<div class="skc">${auB('flDel',k,'✕',false,'btn sm sb','拿掉這個情況')}<i>${i?'或是':'當'}</i><span>${FL[k].row(s)}</span></div>`).join('')}
   ${off.length?`<div class="skq"><small>＋ 加</small>${off.map(k=>`<button type="button" class="chip" data-a="au" data-k="flAdd" data-m="${k}">${FL[k].n}</button>`).join('')}</div>`:''}</div></div>
  ${S.mc?'<p class="sub">用什麼脫身，由主角的「補給與整理」決定。打首領時只要還有同伴站著就不逃。</p>':`<div class="potord"><span><b>就</b>這樣脫身<small>${fleeTxt(s.fleeBy)}</small></span>${auSeg2('fleeBy',s.fleeBy,[['gust','餘音優先'],['echo','只用餘音'],['card','只用聖牌'],['town','回城']])}</div><p class="sub">打首領時脫身會算一場敗績；因為「下一擊」脫身的，只要還有同伴站著就不逃。</p>`}</section>`}
function auGrowHTML(ck){const s=S.set,sks=[...skList('base'),...(S.adv?skList('route'):[])],seg=[['off','不自動'],['route','依派系建議'],['list','照我的目標']];
 return`<section class="scard"><h3><span aria-hidden="true">▲</span>自動配屬性點</h3>${auSeg2('agStat',s.agStat,seg)}
  ${s.agStat==='list'?`<p class="sub">由上往下，第一個還沒達到的目標先補滿，再補下一個。目標都達成後點數會留著。</p>${s.agSt.map((g,i)=>`<div class="aug"><b class="aun">${i+1}</b>${auSelct(`agSt.${i}.k`,g.k,ST_KEYS.map(k=>[k,`${STN[k].split(' ')[1]}（${STN[k].split(' ')[0]}）`]),'屬性')}${auNum(`agSt.${i}.v`,g.v,99,S.stats[g.k]>=g.v?'✓':`目前 ${S.stats[g.k]}`,'目標值',1)}<span class="crow">${auMove('agSt',i,s.agSt.length)}</span></div>`).join('')}<div class="crow">${auB('stAdd','','＋ 加一個目標',s.agSt.length>=12)}</div>`:s.agStat==='route'?'<p class="sub">升級時依職業與派系的建議順序平均分配。</p>':'<p class="sub">升級的點數留給你自己分配。</p>'}</section>
 <section class="scard"><h3><span aria-hidden="true">✎</span>自動學技能</h3>${auSeg2('agSkill',s.agSkill,seg)}
  ${s.agSkill==='list'?`<p class="sub">由上往下學，還沒解鎖的會先跳過。</p>${s.agSk.map((g,i)=>`<div class="aug"><b class="aun">${i+1}</b>${auSelct(`agSk.${i}.id`,g.id,(sks.includes(g.id)?sks:[g.id,...sks]).map(k=>[k,SK[k].n]),'技能')}${auNum(`agSk.${i}.v`,g.v,10,(S.skills[g.id]||0)>=g.v?'✓':`目前 Lv ${S.skills[g.id]||0}`,'目標等級',1)}<span class="crow">${auMove('agSk',i,s.agSk.length)}</span></div>`).join('')}<div class="crow">${auB('skgAdd','','＋ 加一個目標',s.agSk.length>=24)}</div>`:s.agSkill==='route'?'<p class="sub">把點數平均加到所有能學的技能，派系技能優先。</p>':'<p class="sub">技能點留給你自己分配。</p>'}</section>
 ${S.mc?`<section class="scard"><h3><span aria-hidden="true">⚒</span>裝備</h3>${ck('agEquip','自動換上主角用不到的好裝備','只拿主角穿了不會變強的，回城時連倉庫一起挑；鎖定的和裝備組裡的不會動。換下來的放回行囊，解雇時全部歸還')}
  <div class="srow"><label for="au-agRef">回城時自動強化到<small>0 = 不強化；只強化你給他的裝備，排在主角後面。+4 以內一定成功，再往上可能失敗降級</small></label>${auNum('agRef',s.agRef,10,'','強化等級')}</div>
  <div class="srow"><label for="au-agKeep">自動強化時至少留下多少銀鐘幣</label>${auNum('agKeep',s.agKeep,999999999,'','保留銀鐘幣')}</div></section>`:`<section class="scard"><h3><span aria-hidden="true">⚒</span>裝備</h3>${ck('agEquip','撿到更好的裝備自動換上','依攻擊、防禦、HP 等綜合評分，回城時連倉庫一起挑；鎖定的裝備不會動，換下來的依回城整理規則處理')}
  <div class="srow"><label for="au-agRef">回城時自動強化到<small>0 = 不強化；+4 以內一定成功，再往上可能失敗降級</small></label>${auNum('agRef',s.agRef,10,'','強化等級')}</div>
  <div class="srow"><label for="au-agKeep">自動強化時至少留下多少銀鐘幣</label>${auNum('agKeep',s.agKeep,999999999,'','保留銀鐘幣')}</div><p class="sub">淬火石會從行囊和倉庫扣，現在有 ${own('stone').toLocaleString()} 顆。</p></section>`}`}
function auBossHTML(ck){
 const s=S.set,allB=bhMaps(),L=s.bhList,addL=allB.filter(k=>!L.includes(k));
 const hs=Object.keys(MAPS).filter(auMap).sort((a,b)=>mRange(a)[0]-mRange(b)[0]);
 const mapO=hs.map(k=>[k,`${MAPS[k].n}（${MAPS[k].r}）`]);
 const matMapO=hs.map(k=>{const ms=[...new Set(MAPS[k].m.flatMap(id=>MON[id].d.filter(d=>ITEMS[d[0]]&&ITEMS[d[0]].t==='mat'&&d[0]!=='coin').map(d=>ITEMS[d[0]].n)))].slice(0,3);return[k,`${MAPS[k].n}（${MAPS[k].r}${ms.length?'・'+ms.join('、'):''}）`]});
 const nb=bhNextBoss(),fb=bhFallback(),w=bhNextWait();
 const stTxt=!s.bhOn?'尚未啟用；勾選上方開關後即會自動巡迴討伐清單內的首領。'
  :!L.length?'尚未加入任何首領，請從下方挑選要討伐的王。'
  :nb?`下一步：前往 <b>${MAPS[nb].n}</b> 討伐 <b>【首領】${MON[MAPS[nb].boss].n}</b>（Lv ${MON[MAPS[nb].boss].lv}）。`
  :`清單內首領皆尚未重生${w?`（最快約 ${dur(w)} 後）`:''}，空檔將${fb?`前往 <b>${MAPS[fb].n}</b> ${s.bhWait==='mat'?'打材料':'練功'}`:'留在目前獵場掛機'}。`;
 const rows=L.map((mid,i)=>{
  const mp=MAPS[mid],B_=MON[mp.boss],wl=bhWaitLeft(mid),rdy=bhReady(mid);
  const pill=rdy?'<span class="pill tl">可挑戰</span>':`<span class="pill">${dur(wl)} 後重生</span>`;
  return`<div class="aur"><div class="auh"><b class="aun">${i+1}</b><div class="g"><b>${B_.n}</b> <small style="display:inline">Lv ${B_.lv}</small> ${pill}<small class="aut">${mp.n}（${mp.r}・${REGIONS[regOf(mid)]?.n||''}）</small></div><span class="crow">${auMove('bhList',i,L.length)}</span></div></div>`;
 }).join('')||'<p class="sub">還沒有加入任何首領。從下方選擇要巡迴討伐的王。</p>';
 return`<section class="scard wide"><h3><span aria-hidden="true">👑</span>自動換圖找王</h3>
  ${ck('bhOn','啟用自動換圖找王','清單內的首領重生就會自動傳送討伐，打完接著換下一隻；清單內的首領會直接主動迎戰（不受上面的 3 人組隊／等級差限制）')}
  <div class="au-sum" style="margin:6px 0 8px"><b>巡迴狀態：</b>${stTxt}</div>
  <div class="rhd">要打的首領順序（已選 ${L.length} 隻）<small>依序討伐可挑戰的首領，打完就換下一隻</small></div>
  ${rows}
  <div class="supa" style="margin-top:6px">
   ${addL.length?`<select id="bhAddSel" aria-label="選擇要加入的首領">${addL.map(k=>{const B_=MON[MAPS[k].boss];return`<option value="${k}">Lv ${B_.lv} ${B_.n} — ${MAPS[k].n}（${REGIONS[regOf(k)]?.n||''}）</option>`}).join('')}</select>${auB('bhAdd','','＋ 加入首領',false,'btn sm pri')}`:'<small class="sub">所有首領都已加入清單。</small>'}
  </div>
  <div class="crow" style="margin-top:6px">${auB('bhFit','fit','加入適合等級首領',!addL.length)}${L.length?auB('bhClr','','清空清單'):''}</div>
  <div class="rhd" style="margin-top:10px">首領還沒重生時的去處<small>清單內所有王都在冷卻時，先去這裡掛機；任一首領重生就自動切回去打王</small></div>
  <div class="potord"><span>空檔模式</span>${auSeg2('bhWait',s.bhWait,[['exp','練功地圖'],['mat','打材料地圖'],['stay','留在原地']])}</div>
  ${s.bhWait==='exp'?`<div class="srow bhrow"><label for="au-bhExp">練功地圖<small>選「等級最合適」會自動依目前等級挑獵場</small></label>${auSelct('bhExp',s.bhExp,[['fit','等級最合適的獵場'],['best','自己紀錄裡經驗最高的'],...mapO],'練功地圖')}</div>`
   :s.bhWait==='mat'?`<div class="srow bhrow"><label for="au-bhMat">打材料地圖<small>括號內顯示該獵場主要掉落材料</small></label>${auSelct('bhMat',s.bhMat,[['','請選擇打材料地圖'],...matMapO],'打材料地圖')}</div>${!s.bhMat?'<p class="warnt">▲ 尚未選擇打材料地圖，空檔時會暫時留在原地。</p>':''}`
   :'<p class="sub">所有王都在冷卻時，會停留在目前所在的獵場繼續打一般怪，直到有首領重生。</p>'}
 </section>`;
}
const AU_TPL={lv:{n:'升級就換獵場',r:{c:[{t:'lv',v:0}],a:{t:'hunt',v:'fit'}}},dead:{n:'太危險就換地方',r:{c:[{t:'dead',v:2}],a:{t:'hunt',v:'fit'}}},turn:{n:'每 2 小時輪換',r:{c:[{t:'mapT',v:120}],a:{t:'hunt',v:'fit'}}},zeny:{n:'賺夠錢就停',r:{c:[{t:'zeny',v:1000000}],a:{t:'stop'},once:true}},night:{n:'半夜換省心的設定',r:{c:[{t:'hour',v:0,w:8}],a:{t:'prof',v:0}}},item:{n:'材料湊齊提醒我',r:{c:[{t:'item',w:'coin',v:40}],a:{t:'note'},once:true}}};
// 自訂規則的條件：選單上的名字和這一條的句子
const MC_C={lv:['角色等級',(c,p,n)=>`角色等級到 ${n('級')}`],jlv:['職業等級',(c,p,n)=>`職業等級到 ${n('級')}`],mapT:['待了多久',(c,p,n)=>`在這張獵場待滿 ${n('分鐘')}`],inmap:['人在哪裡',(c,p,n,o)=>`人在 ${auSelct(p+'.v',c.v,o.maps,'獵場')}`],
 dead:['倒下次數',(c,p,n)=>`一小時內倒下 ${n('次')}`],exph:['經驗太少',(c,p,n)=>`每小時經驗低於 ${n('萬')}<small class="sub">待滿 10 分鐘後開始計算</small>`],
 zeny:['銀鐘幣',(c,p,n)=>`銀鐘幣達到 ${n('')}`],item:['物品數量',(c,p,n,o)=>`${auSelct(p+'.w',c.w,o.its,'物品')} 達到 ${n('個')}`],pot:['藥水剩多少',(c,p,n)=>`HP 藥水剩下 ${n('瓶')} 以下`],wt:['負重',(c,p,n)=>`負重超過 ${n('%')}`],
 hour:['現實時間',(c,p)=>`現實時間在 ${auNum(p+'.v',c.v,23,'點到','開始')} ${auNum(p+'.w',c.w,24,'點','結束')} 之間`]};
const MC_G={練功:['lv','jlv','mapT','inmap','dead','exph'],行囊:['zeny','item','pot','wt'],時間:['hour']},MC_D={lv:()=>S.blv+5,jlv:()=>S.jlv+5,mapT:()=>60,inmap:()=>auMap(S.hunt)?S.hunt:'meadow',dead:()=>3,exph:()=>50,zeny:()=>1e6,item:()=>10,pot:()=>5,wt:()=>80,hour:()=>0};
function auMacHTML(){const s=S.set,hs=Object.keys(MAPS).filter(auMap),its=Object.keys(ITEMS).filter(k=>['mat','ref','craft','use','buff'].includes(ITEMS[k].t));
 const mapO=hs.map(k=>[k,`${MAPS[k].n}（${MAPS[k].r}）`]),bO=S.builds.map((b,i)=>[i,b?b.n:`方案 ${i+1}（空）`]),pO=S.prof.map((b,i)=>[i,b?b.n:`設定檔 ${i+1}（空）`]);
 const opt={maps:mapO,its:its.map(k=>[k,ITEMS[k].n])},con=(c,p,j,n)=>`<div class="skc">${n>1?auB('conDel',p,'✕',false,'btn sm sb','拿掉這個條件'):''}<i>${j?'而且':'當'}</i><span>${MC_C[c.t][1](c,p,u=>auNum(p+'.v',c.v,1e12,u,MC_C[c.t][0]).replace('class="num"','class="num'+(['zeny','item'].includes(c.t)?' big':'')+'"'),opt)}</span></div>`;
 let h=`<section class="scard wide"><h3><span aria-hidden="true">⚙</span>當……就……</h3><p class="sub">從第 1 條往下看，第一條符合的就執行，離線時也會。換獵場後至少待 5 分鐘才會再換，因為倒下而換的不受限。</p>`;
 h+=s.mac.map((r,i)=>{const op=auSel==='mac'+i,p='mac.'+i,a=r.a;return`<div class="aur${r.on?'':' off'}"><div class="auh"><b class="aun">${i+1}</b><div class="g"><b>當${r.c.map(conTxt).join('，而且')}</b><small class="aut"><b>就</b>${actTxt(a)}${r.once?'（執行一次後關閉）':''}</small></div><label class="sw"><input type="checkbox" id="au-${p}.on" data-au="${p}.on" ${r.on?'checked':''} aria-label="啟用規則 ${i+1}"><span></span></label></div>
   <div class="crow">${auB('sel','mac'+i,op?'收起':'改規則')}${auMove('mac',i,s.mac.length)}</div>
   ${op?`<div class="ske"><div class="skx">${r.c.map((c,j)=>con(c,`${p}.c.${j}`,j,r.c.length)).join('')}
     ${r.c.length<3?`<div class="crow">${auB('cMenu',p,auAddP===p?'收起':'＋ 加條件',false,auAddP===p?'btn sm':'btn sm pri')}</div>${auAddP===p?`<div class="skm">${Object.entries(MC_G).map(([g,ks])=>`<div class="skq"><small>${g}</small>${ks.map(k=>`<button type="button" class="chip" data-a="au" data-k="conAdd" data-m="${i}.${k}">${MC_C[k][0]}</button>`).join('')}</div>`).join('')}</div>`:''}`:''}</div>
     <div class="skor"><span>就</span></div><div class="skx"><div class="skch">${Object.entries(AU_ACT).map(([k,t])=>`<button type="button" class="chip" data-a="au" data-k="macAct" data-m="${i}.${k}" aria-pressed="${a.t===k}">${t}</button>`).join('')}</div>${a.t==='hunt'?`<div class="skc"><i>換到</i><span>${auSelct(p+'.a.v',a.v,[['fit','等級最合適的獵場'],['best','自己紀錄裡經驗最高的'],...mapO],'獵場')}</span></div>`:a.t==='build'?`<div class="skc"><i>換成</i><span>${auSelct(p+'.a.v',a.v,bO,'配點方案')}</span></div>`:a.t==='prof'?`<div class="skc"><i>套用</i><span>${auSelct(p+'.a.v',a.v,pO,'設定檔')}</span></div>`:''}</div>
     <label class="sck" style="border:0"><input type="checkbox" id="au-${p}.once" data-au="${p}.once" ${r.once?'checked':''}><span>只執行一次，之後自動關閉</span></label></div>`:''}</div>`}).join('')||'<p class="sub">還沒有規則。從下面的範本開始，再改成你要的樣子。</p>';
 h+=`<div class="rhd">新增規則（${s.mac.length} / ${AU_MACN}）</div><div class="crow">${auB('macAdd','','＋ 空白規則',s.mac.length>=AU_MACN,'btn sm pri')}${Object.entries(AU_TPL).map(([k,t])=>auB('macAdd',k,t.n,s.mac.length>=AU_MACN)).join('')}</div></section>`;
 const L=S.macL||[];return h+`<section class="scard wide"><h3><span aria-hidden="true">≡</span>最近執行的規則</h3>${L.length?L.map(([t,x])=>{const d=new Date(t);return`<p class="sub">${d.getMonth()+1}/${d.getDate()} ${z(d.getHours())}:${z(d.getMinutes())}　${esc(x)}</p>`}).join(''):'<p class="sub">還沒有規則被觸發。</p>'}</section>`}
function auProfHTML(){return`<section class="scard wide"><h3><span aria-hidden="true">▣</span>設定檔</h3><p class="sub">${S.mc?`把${esc(S.name)}的行動方針（打法、技能規則、補給、自動成長）存起來，隨時切換。這裡存的只給他用。`:'把整套行動方針（含技能規則、要打的怪、自訂規則）存起來，隨時切換，也能在自訂規則裡自動切換。配點和裝備請用「角色」的配點方案。'}</p>
  ${S.prof.map((p,i)=>`<div class="row"><div class="g">${p?`<input class="bnm" data-au="prof.${i}.n" maxlength="12" value="${esc(p.n)}" aria-label="設定檔名稱">`:`<b>設定檔 ${i+1}</b>`}${p&&S.curP===i?' <span class="pill tl">上次套用</span>':''}<br><small>${p?`${p.set.skMode==='list'?`技能規則 ${p.set.skR.length} 條`:'技能智慧判斷'}${S.mc?'':`・找怪「${TGT_N[p.set.tgt][0]}」・自訂規則 ${p.set.mac.length} 條`}`:'空的'}</small></div><div class="crow">${p?auB('pUse',i,'套用',false,'btn sm pri'):''}${auB('pSave',i,p?'用目前的覆蓋':'存入目前的設定')}${p?auB('pDel',i,'刪除'):''}</div></div>`).join('')}</section>
 <section class="scard wide"><h3><span aria-hidden="true">⇄</span>分享代碼</h3><p class="sub">把目前的行動方針變成一段文字，貼給朋友或帶到另一個角色。匯入會蓋掉目前的設定，建議先存成設定檔。</p><textarea id="auCode" rows="3" spellcheck="false" placeholder="產生的代碼會出現在這裡；要匯入時把代碼貼在這裡" aria-label="分享代碼">${esc(auCode)}</textarea><div class="row2">${auB('cExp','','產生代碼')}${auB('cImp','','匯入代碼')}${auB('reset','',auRst?'再按一次確認恢復':'全部恢復預設')}</div><p class="sub" id="auMsg" role="status">${esc(auMsg)}</p></section>`}

function auSumMc(){const s=S.set,t=[`${MC_TG[S.tg]}・第 ${formSlot(S)+1} 號位`,`連殺氣勢「${MOM[momK()].n}」`,s.skMode==='list'?`技能照你的順序放（${s.skR.filter(r=>r.on).length} 條）`:'技能自動挑傷害最高的',...(s.skOnly?['只用技能、不普攻']:[]),`HP 低於 ${s.hpPot}%、SP 低於 ${s.spPot}% 時喝藥水`,...(s.fleeHp?[`HP 低於 ${s.fleeHp}% 時全隊脫身`]:[])],g=[s.agStat!=='off'?'配點':'',s.agSkill!=='off'?'學技能':'',s.agEquip?'換裝':'',s.agRef?`強化到 +${s.agRef}`:''].filter(Boolean);if(g.length)t.push('自動'+g.join('、'));return t.join('；')+'。'}
function auSum(){const s=S.set,t=[`連殺氣勢「${MOM[momK()].n}」`,s.skMode==='list'?`技能照你的順序放（${s.skR.filter(r=>r.on).length} 條）`:'技能自動挑傷害最高的',...(s.skOnly?['只用技能、不普攻']:[]),`先打${TGT_N[s.tgt][0]}的怪${Object.keys(s.pri).length?`，優先獵物 ${Object.keys(s.pri).length} 種`:''}`,s.fleeHp?`HP 低於 ${s.fleeHp}% 就脫身`:s.fleeOne?'下一擊會倒下時脫身':'打到倒下為止'];
 if(s.fightBoss)t.push(s.bossParty?'3 人以上才打首領':'單人也打首領');else t.push('不打首領');if(s.bhOn&&s.bhList.length)t.push(`自動換圖找王（${s.bhList.length} 隻首領，空檔${s.bhWait==='mat'?'打材料':s.bhWait==='exp'?'練功':'原地'}）`);if(!s.supBack||!s.sup.some(supGo))t.push('不專程回城補給');const g=[s.agStat!=='off'?'配點':'',s.agSkill!=='off'?'學技能':'',s.agEquip?'換裝':'',s.agRef?`強化到 +${s.agRef}`:''].filter(Boolean);if(g.length)t.push('自動'+g.join('、'));const n=s.mac.filter(r=>r.on).length;if(n)t.push(`自訂規則 ${n} 條`);return t.join('；')+'。'}

// 依「skR.0.sp」這種路徑寫入，寫完一律重新清理整份設定
function auSet(path,v){const ks=path.split('.');if(ks[0]==='prof'){const p=S.prof[+ks[1]];if(p&&ks[2]==='n')p.n=String(v).trim().slice(0,12)||`設定檔 ${+ks[1]+1}`;return}
 if(ks[0]==='skA')auRule(ks[0]+'.'+ks[1]);let o=S.set;for(let i=0;i<ks.length-1;i++){if(!own1(o,ks[i])||typeof o[ks[i]]!=='object')return;o=o[ks[i]]}const last=ks[ks.length-1];
 if(ks[0]==='skR'||ks[0]==='skA'){const L={hp:'hpg',spl:'spg',thp:'thg',tl:'tg'},G={hpg:'hp',spg:'spl',thg:'thp',tg:'tl'};if(L[last]&&+v<=o[L[last]])o[L[last]]=0;if(G[last]&&+v>=o[G[last]])o[G[last]]=100}   // 高於和低於互相矛盾時，放掉另一邊
 if(ks[0]==='mac'){if(last==='t'){if(ks[2]==='c'){const D={lv:S.blv+5,jlv:S.jlv+5,mapT:120,zeny:1000000,dead:2,exph:100,pot:5,wt:80,item:50,inmap:S.hunt,hour:0};o.v=D[v]??0;delete o.w}else o.v=null}
  else if(v!==''&&!isNaN(+v))v=+v}
 if(ks[0]==='sup'&&last==='lo'&&+v>o.to)o.to=v; // 回城門檻調得比補貨量高時，補貨量跟著調高
 o[last]=v;S.set=cleanSet(S.set);auAfter()}
function auAfter(){if(S.curP!=null)S.curP=null;auGrow()}
function auAct(k,m){m=m==null||Number.isNaN(m)?'':String(m);const s=S.set,at=()=>{const[p,i]=m.split('.');return['skR','mac','agSt','agSk','sup','bhList'].includes(p)?[s[p],+i]:[null,0]};auMsg='';if(k!=='reset')auRst=false;
 switch(k){
 case'tab':setTab=m;auSel=null;return;
 case'profTog':auProfOpen=!auProfOpen;return;
 case'sel':auSel=auSel===m?null:m;auAddP='';return;
 case'set':{const[p,v]=m.split('=');if(p==='skMode'&&v==='list'&&!s.skR.length)s.skR=auSkGen();if(p==='agStat'&&v==='list'&&!s.agSt.length)s.agSt=statPlan(S.cls,S.route,S.adv).filter((x,i,a)=>a.indexOf(x)===i).slice(0,3).map((k,i)=>({k,v:[80,60,40][i]}));if(p==='agSkill'&&v==='list'&&!s.agSk.length)s.agSk=[...(S.adv?skList('route'):[]),...skList('base')].slice(0,3).map(id=>({id,v:10}));auSet(p,v);return}
 case'up':case'dn':{const[a,i]=at(),j=k==='up'?i-1:i+1;if(a&&a[i]&&a[j]){[a[i],a[j]]=[a[j],a[i]];auSel=null}break}
 case'del':{const[a,i]=at();if(a){a.splice(i,1);auSel=null}break}
 case'chip':{const w=m.split('.'),c=w.pop(),f=w.pop(),q=auRule(w.join('.'));if(!q)return;if(f==='tk'){const v=q.tk.includes(c)?q.tk.replace(c,''):q.tk+c;if(v)q.tk=v}else if(f==='te')q.te=q.te.includes(c)?q.te.replace(c,''):q.te+c;else if(f==='el')q.el=+c;break}
 case'cMenu':auAddP=auAddP===m?'':m;return;
 case'cAdd':case'cDel':{const w=m.split('.'),c=w.pop(),q=auRule(w.join('.'));if(!q||!own1(CD,c))return;(k==='cAdd'?cdAdd:cdDel)(q,c);auAddP='';break}
 case'orAdd':{const q=auRule(m);if(!q||(q.or||[]).length>=SK_OR)return;(q.or=q.or||[]).push(cleanSk1({id:q.id}));auAddP=`${m}.or.${q.or.length-1}`;break}
 case'orDel':{const w=m.split('.'),i=+w.pop(),q=auRule(w.join('.'));if(!q||!q.or)return;const L=[q,...q.or].map(o=>({...o,or:undefined}));L.splice(i,1);Object.assign(q,cleanSk1({...L[0],id:q.id,on:q.on}),{or:L.slice(1)});auAddP='';break}
 case'skP':{const w=m.split('.'),f=w.pop(),q=auRule(w.join('.'));if(q&&own1(SK_PRE,f))Object.assign(q,JSON.parse(JSON.stringify(SK_PRE[f][1])));auAddP='';break}
 case'skC':{const q=auRule(m);if(q){delete q.or;Object.assign(q,cleanSk1({id:q.id,on:q.on}))}auAddP='';break}
 case'skAdd':if(own1(SK,m)&&!s.skR.some(r=>r.id===m))s.skR.push(cleanSk(s.skA[m]?{...s.skA[m],on:true}:{id:m,sp:30}));break;
 case'skGen':s.skR=auSkGen();auSel=null;break;
 case'supAdd':{const e=$('supSel'),id=e&&e.value;if(supOK(id)&&!s.sup.some(r=>r.k===id)){const[lo,to]=SUP_NEW[id]||[1,3];s.sup.push({k:id,back:true,lo,to})}break}
 case'bhAdd':{const e=$('bhAddSel'),id=e&&e.value;if(auMap(id)&&MAPS[id].boss&&!s.bhList.includes(id))s.bhList.push(id);break}
 case'bhFit':{for(const id of bhMaps()){const lv=MON[MAPS[id].boss].lv;if(lv<=S.blv+2&&lv>=Math.max(1,S.blv-15)&&!s.bhList.includes(id))s.bhList.push(id)}break}
 case'bhClr':s.bhList=[];break;
 case'stAdd':s.agSt.push({k:'vit',v:Math.min(99,S.stats.vit+10)});break;
 case'skgAdd':{const id=[...(S.adv?skList('route'):[]),...skList('base')].find(id=>!s.agSk.some(g=>g.id===id));if(id)s.agSk.push({id,v:10});break}
 case'mon':{const[id,mid,v]=m.split('.');if(!auMap(id)||!own1(MON,mid))return;const w=S.wl[id]=(S.wl[id]||[]).filter(x=>x!==mid);delete s.pri[mid];if(v==='off')w.push(mid);if(v==='pri')s.pri[mid]=1;break}
 case'macAdd':{if(s.mac.length>=AU_MACN)return;const t=own1(AU_TPL,m)?JSON.parse(JSON.stringify(AU_TPL[m].r)):{c:[{t:'lv',v:S.blv+5}],a:{t:'hunt',v:'fit'}};if(m==='lv')t.c[0].v=S.blv+1;s.mac.push(cleanMac(t));auSel='mac'+(s.mac.length-1);break}
 case'conAdd':{const[i,t]=m.split('.'),r=s.mac[+i];if(r&&r.c.length<3&&own1(MC_D,t))r.c.push(cleanCon({t,v:MC_D[t](),w:t==='item'?'stone':8}));auAddP='';break}
 case'macAct':{const[i,t]=m.split('.'),r=s.mac[+i];if(r&&own1(AU_ACT,t)&&r.a.t!==t)r.a={t,v:t==='hunt'?'fit':0};break}
 case'flAdd':case'flDel':if(own1(FL,m))Object.assign(s,FL[m][k==='flAdd'?'set':'clr']);break;
 case'conDel':{const q=m.split('.'),r=s.mac[+q[1]];if(r&&r.c.length>1)r.c.splice(+q[3],1);break}
 case'pSave':{const i=+m;if(i<0||i>=PROF_N)return;S.prof[i]={n:(S.prof[i]&&S.prof[i].n)||`設定檔 ${i+1}`,...snapP()};S.curP=i;log(S.mc?'party':'sys',`${S.mc?S.name:''}目前的行動方針存成了「${S.prof[i].n}」。`);return}
 case'pUse':applyProf(+m);return;
 case'pDel':if(S.prof[+m]){S.prof[+m]=null;if(S.curP===+m)S.curP=null}return;
 case'reset':if(!auRst){auRst=true;return}auRst=false;putProf({set:S.mc?{}:newSet(S.cls),wl:{}});S.curP=null;auSel=null;auMsg='全部恢復成預設值了。';return;
 case'cExp':saveCode({k:'plan',c:S.cls,...snapP()}).then(t=>{auCode='P'+t;const e=$('auCode');if(e){e.value=auCode;e.select()}const say=t=>{if($('auMsg'))set('auMsg',t)},ok=()=>say('代碼已複製到剪貼簿。');say('代碼產生好了，請整段複製。');if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(auCode).then(ok,()=>{})});return;
 case'cImp':{const e=$('auCode'),t=(e?e.value:'').replace(/\s+/g,'');if(!t){auMsg='請先把代碼貼進框裡。';return}auCode=t;if(t[0]!=='P'){auMsg='這不是行動方針的代碼。';return}
  const c=mcView();readCode(t.slice(1)).then(d=>{if(!d||d.k!=='plan')throw 0;const put=()=>{putProf(d);S.curP=null};c?asMerc(c,put):put();auSel=null;auCode='';auMsg=`匯入完成${own1(CLS,d.c)&&d.c!==(c||S).cls?`。這份代碼來自${CLS[d.c].n}，技能規則可能需要重新產生`:''}。`;log('sys','匯入了一份行動方針。',1);if(P==='set')$('db').innerHTML=PANELS.set()}).catch(()=>{if($('auMsg'))set('auMsg','這段代碼看不懂，請確認有完整複製。')});return}
 default:return}
 S.set=cleanSet(S.set);auAfter()}
