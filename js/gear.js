// ── 裝備品質與詞條、魔物卡片、首領套裝、魔物圖鑑 ──
// 物品鍵：基本代號[+強化][~品質數值:詞條.詞條][^屬性][@卡片,卡片]（品質 0 一般～4 傳說）
// 例：sw5+3~2104:A12.C3@c_mudcroc ＝ 沉鐘騎士劍 +3、精工、基礎數值 104%、ATK +12%、爆擊率 +3、插了泥沼鱷卡片
const STATS=['str','agi','vit','int','dex','luk'];
const QN=['一般','優良','精工','極品','傳說'],QC=['#706358','#4a7a4b','#3b6aa0','#8a3fa0','#b8691a'];
const QW={n:[.52,.3,.135,.044,.001],e:[.33,.36,.22,.085,.005],b:[.15,.35,.33,.15,.02]};   // 掉落品質機率：一般怪、菁英、首領（傳說：一般怪千分之一、菁英千分之五、首領百分之二）
const QR=[[100,100],[94,106],[98,108],[103,110],[108,115]];                       // 基礎數值浮動（%）
// 卡片孔：依裝備等級固定（不隨機、不受品質影響）；雙手武器比單手多 1 孔，補回沒有盾的那一孔
function slotsOf(it){if(!it||it.t!=='eq')return 0;const b=it.lv>=75?3:it.lv>=50?2:it.lv>=25?1:0;
 switch(it.slot){case'weapon':return[1,1,2,2][b]+(it.hd===2&&b>0?1:0);case'shield':case'armor':return b>=1?1:0;case'head':case'legs':return b>=2?1:0;case'acc':return b>=3?1:0}return 0}
// 詞條：k 效果、p 以百分比儲存、base 約 Lv50 的平均值、on 可出現的部位、pre 名稱前綴、w 出現權重
const AFF={
 A:{k:'atkP',p:1,base:5,on:['weapon'],pre:'鋒利的'},
 M:{k:'matkP',p:1,base:5,on:['weapon','shield'],pre:'秘法的'},
 G:{k:'critDmg',p:1,base:8,on:['weapon'],pre:'殘暴的'},
 C:{k:'crit',base:3,on:['weapon','acc'],pre:'致命的'},
 S:{k:'aspd',p:1,base:4,on:['weapon','legs','foot','acc'],pre:'迅捷的'},
 K:{k:'cast',p:1,base:5,on:['weapon','shield','head','acc'],pre:'詠唱的'},
 H:{k:'hit',base:6,on:['weapon','head','acc'],pre:'精準的'},
 D:{k:'def',base:5,on:['armor','head','legs','shield','foot'],pre:'堅固的'},
 P:{k:'hpP',p:1,base:5,on:['armor','head','legs','shield','acc','foot'],pre:'強韌的'},
 F:{k:'flee',base:5,on:['armor','head','legs','acc','foot'],pre:'輕盈的'},
 R:{k:'regen',p:1,base:15,on:['armor','head','acc','foot'],pre:'復甦的'},
 Q:{k:'spP',p:1,base:6,on:['armor','head','shield','acc'],pre:'睿智的'},
 T:{k:'taken',p:1,base:3,on:['armor','shield'],pre:'守護的',w:.6},
 X:{k:'exp',p:1,base:3,on:['head','acc'],pre:'博學的',w:.4},
 L:{k:'drop',p:1,base:4,on:['legs','acc'],pre:'幸運的',w:.6},
 s:{k:'str',base:3,on:['weapon','armor','head','legs','shield','acc','foot'],pre:'力量的'},
 a:{k:'agi',base:3,on:['weapon','armor','head','legs','shield','acc','foot'],pre:'敏捷的'},
 v:{k:'vit',base:3,on:['weapon','armor','head','legs','shield','acc','foot'],pre:'體力的'},
 i:{k:'int',base:3,on:['weapon','armor','head','legs','shield','acc','foot'],pre:'智慧的'},
 d:{k:'dex',base:3,on:['weapon','armor','head','legs','shield','acc','foot'],pre:'靈巧的'},
 l:{k:'luk',base:3,on:['weapon','armor','head','legs','shield','acc','foot'],pre:'幸運星的',w:.6}};
const affOK=(c,it)=>{const a=AFF[c];if(!a.on.includes(it.slot))return false;
 if(c==='A'||c==='G')return it.cls!=='mg';if(it.cls&&({sw:'i',ar:'i',mg:'sa'}[it.cls]||'').includes(c))return false;if(c==='M')return it.cls==='mg';if(c==='K')return it.slot!=='weapon'&&it.slot!=='shield'||it.cls==='mg';return true};
// 效果顯示：[名稱, 數值倍率, 正負號]
const FXL={atkP:['ATK',100],matkP:['MATK',100],critDmg:['爆擊傷害',100],crit:['爆擊率',1,'+','%'],aspd:['攻擊間隔',100,'−'],cast:['詠唱時間',100,'−'],hit:['HIT',1],def:['DEF',1],
 hpP:['HP',100],spP:['SP',100],flee:['FLEE',1],regen:['HP 回復',100],spReg:['SP 回復',100],taken:['受到傷害',100,'−'],aoeRed:['首領大招減傷',100],exp:['經驗值',100],drop:['掉寶率',100],dmg:['造成傷害',100],reflect:['反彈傷害',100],
 healP:['治療量',100],resAll:['全屬性抗性',100],
 res火:['火屬性抗性',100], res水:['水屬性抗性',100], res風:['風屬性抗性',100], res地:['地屬性抗性',100], res聖:['聖屬性抗性',100], res暗:['暗屬性抗性',100],
 str:['STR',1],agi:['AGI',1],vit:['VIT',1],int:['INT',1],dex:['DEX',1],luk:['LUK',1]};
const PCTK=new Set(['healP','resAll','res火','res水','res風','res地','res聖','res暗','atkP','matkP','critDmg','aspd','cast','hpP','spP','regen','spReg','taken','aoeRed','exp','drop','dmg','reflect']);
function fxText(o,sep='、'){return Object.keys(o).filter(k=>o[k]&&FXL[k]).map(k=>{const[n,m,sg,u]=FXL[k],v=Math.round(o[k]*m*10)/10;return`${n} ${sg||'+'}${v}${u||(PCTK.has(k)?'%':'')}`}).join(sep)}
function effAdd(o,b,e,mul=1){if(!o)return;for(const k in o){if(STATS.includes(k))b[k]+=o[k]*mul;else e[k]=(e[k]||0)+o[k]*mul}}
// 詞條的上限值（掉落與重鑄時落在上限的 60～100%）
const affMax=(c,it)=>Math.max(1,R(AFF[c].base*(.5+it.lv/50)));
const affFx=(c,v)=>({[AFF[c].k]:AFF[c].p?v/100:v});

// 解析物品鍵（有快取）
const GI=new Map();
function gi(k){k=String(k);let o=GI.get(k);if(o)return o;
 const m=/~(\d)(\d{3})(?::([^@^]*))?/.exec(k),c=/@(.*)$/.exec(k);
 o={id:bid(k),el:(/\^(.)/.exec(k)||[])[1]||null,q:m?+m[1]:0,roll:m?+m[2]/100:1,aff:m&&m[3]?m[3].split('.').filter(Boolean).map(x=>[x[0],+x.slice(1)]).filter(x=>AFF[x[0]]):[],cards:c?c[1].split(',').filter(x=>ITEMS[x]):[]};
 if(GI.size>4000)GI.clear();GI.set(k,o);return o}
const qOf=k=>gi(k).q,holes=k=>slotsOf(IT(k)),qTag=k=>{const q=IT(k).t==='eq'?qOf(k):0;return q?`【${QN[q]}】`:''};
// 掉落時決定品質、數值與詞條
function rollEq(id,src){const it=ITEMS[id];if(!it||it.t!=='eq')return id;
 const w=QW[src]||QW.n;let x=Math.random(),q=0;while(q<4&&x>w[q]){x-=w[q];q++}
 if(!q)return id;
 const[lo,hi]=QR[q],ro=lo+F(Math.random()*(hi-lo+1));
 const pool=Object.keys(AFF).filter(c=>affOK(c,it)),aff=[];
 for(let i=0;i<q&&pool.length;i++){const tot=pool.reduce((s,c)=>s+(AFF[c].w||1),0);let r=Math.random()*tot,j=0;for(;j<pool.length-1;j++){r-=AFF[pool[j]].w||1;if(r<=0)break}
  const c=pool.splice(j,1)[0],v=Math.max(1,R(AFF[c].base*(.5+it.lv/50)*(.6+.4*Math.random())));aff.push(c+v)}
 // 沒有天生屬性的裝備，有三成機率帶一種屬性（四元素各約 21%，聖、暗各 7.5%）
 let el='';if(!it.el&&Math.random()<.3){const r=Math.random();el='^'+(r<.85?['火','水','風','地'][F(r/.2125)]:r<.925?'聖':'暗')}
 return id+'~'+q+String(ro).padStart(3,'0')+(aff.length?':'+aff.join('.'):'')+el}
const addCard=(k,c)=>String(k)+(/@/.test(k)?','+c:'@'+c);

// ── 魔物卡片：每隻魔物一張，分六個部位（只能插進同部位的裝備），效果依卡片的部位與種類決定 ──
// 一般卡片：條件型（對某體型、對某屬性、受到某體型傷害）與基本數值輪流分配，效果只隨魔物等級小幅成長，低等卡也一直有用
// 首領卡片：更強的名卡；同一張獵場的 4 張一般卡片分在 4 個不同部位，插 2 張、3 張有「卡片組合」效果
const CSLOT=['weapon','armor','shield','head','legs','acc'],CSN={weapon:'武器',armor:'身體',shield:'盾／法典',head:'頭部',legs:'腿部',acc:'飾品'};
// 裝備的部位分類：比卡片多一個「鞋子」（鞋子沒有卡片孔，所以沒有鞋子卡片）
const ESLOT=['weapon','shield','head','armor','legs','foot','acc'],ESN={...CSN,foot:'鞋子'};
const SHN={beast:'獸類',blob:'軟泥',bug:'蟲類',fly:'飛行',golem:'石像',mush:'菇類',crab:'蟹類',fish:'魚類',serpent:'蛇類',plant:'植物',ghost:'幽靈',human:'人形'},SHAPES=Object.keys(SHN);
const SH_ST={beast:'str',blob:'vit',bug:'agi',fly:'agi',golem:'vit',mush:'luk',crab:'vit',fish:'dex',serpent:'dex',plant:'int',ghost:'int',human:'str'};
for(const sh of SHAPES){FXL['vs_'+sh]=[`對${SHN[sh]}傷害`,100];FXL['rt_'+sh]=[`受到${SHN[sh]}傷害`,100,'−'];PCTK.add('vs_'+sh);PCTK.add('rt_'+sh)}
for(const el of ELS){FXL['ve_'+el]=[`對${el}屬性魔物傷害`,100];PCTK.add('ve_'+el)}
FXL.eliteDmg=['對菁英與首領傷害',100];PCTK.add('eliteDmg');FXL.life=['傷害轉為 HP',100];PCTK.add('life');
const CARD_FX={},CARD_SLOT={},CARD_RATE=.0001,CARD_RATE_B=.005,MAP_CARDS={};
{const cnt={},ctr={race:0,el:0},v=x=>R(x*1000)/1000,n=x=>Math.max(1,R(x));let mi=0,bi=0;
 const normal=(T,slot,k)=>{const t=1+T.lv/150,c=.15+T.lv/1000,st=SH_ST[T.sh]||'str',o={};
  switch(slot){
  case'weapon':if(k===0)o['vs_'+SHAPES[ctr.race++%SHAPES.length]]=v(c);else if(k===1)o['ve_'+ELS[ctr.el++%ELS.length]]=v(c);else{o.atkP=v(.03*t);o.matkP=v(.03*t);o.aspd=v(.03*t);o.cast=v(.03*t);o.crit=n(1.5*t)}break;
  case'armor':if(k===0){const e=T.el&&T.el!=='無'?T.el:ELS[ctr.el++%ELS.length];o['res'+e]=v(.15);o.hpP=v(.02*t)}else if(k===1){o.hpP=v(.05*t);o.def=n(2*t)}else{o.regen=v(.15*t);o.vit=n(2*t)}break;
  case'shield':if(k===0)o['rt_'+T.sh]=v(c);else if(k===1){o['res'+ELS[ctr.el++%ELS.length]]=v(.15);o.def=n(2*t)}else{o.def=n(3*t);o.hpP=v(.03*t)}break;
  case'head':if(k===0){o.hit=n(4*t);o.crit=n(1.5*t)}else if(k===1){o.int=n(2*t);o.dex=n(1*t);o.cast=v(.03*t)}else o.exp=v(.02+T.lv/5000);break;
  case'legs':if(k===0){o.flee=n(5*t);o.agi=n(1*t)}else if(k===1)o.aspd=v(.03*t);else o.drop=v(.03*t);break;
  case'acc':if(k===0){o[st]=n(2*t);o.luk=(o.luk||0)+n(1*t);o.aspd=v(.025*t)}else if(k===1){o.spP=v(.04*t);o.healP=v(.04*t);o.cast=v(.025*t)}else{o.crit=n(2*t);o.critDmg=v(.05*t)}break}
  return o};
 const boss=(T,slot,k)=>{const t=1+T.lv/150,o={};
  switch(slot){
  case'weapon':if(SH_ST[T.sh]==='agi'){o.aspd=v(.05*t);o.atkP=v(.05*t);o.life=v(.01*t)}else if(k%2){o.dmg=v(.04*t);o.eliteDmg=v(.08*t)}else{o.atkP=v(.05*t);o.matkP=v(.05*t);o.life=v(.01*t)}break;
  case'armor':if(k%2){o.hpP=v(.08*t);o.taken=v(.03*t)}else{o.hpP=v(.05*t);o.reflect=v(.04*t);o.regen=v(.2*t)}break;
  case'shield':if(k%2){o.taken=v(.04*t);o.def=n(4*t)}else{for(const e of ELS)o['res'+e]=v(.04*t)}break;
  case'head':if(k%2){o.exp=v(.03*t);o.int=n(2*t);o.dex=n(2*t);o.cast=v(.05*t)}else{o.crit=n(3*t);o.hit=n(6*t)}break;
  case'legs':if(k%2){o.aspd=v(.05*t);o.flee=n(6*t)}else{o.drop=v(.05*t);o.agi=n(3*t)}break;
  case'acc':if(k%2){for(const s of STATS)o[s]=n(1.5*t)}else{o.critDmg=v(.1*t);o.crit=n(2*t)}break}
  return o};
 const put=(id,slot,o)=>{const T=MON[id];CARD_FX[id]=o;CARD_SLOT[id]=slot;ITEMS['c_'+id]={n:T.n+'卡片',t:'card',mon:id,cs:slot,price:T.lv*40,w:1};
  T.d.push(['c_'+id,T.boss?CARD_RATE_B:CARD_RATE]);
  // 裝備掉率：24 小時掛機下一般魔物 ×0.45；首領一般套裝 ×0.6；首領特有秘寶（uniq）維持設定機率（1.2%–1.8%）
  for(const d of T.d)if(ITEMS[d[0]]&&ITEMS[d[0]].t==='eq'&&!ITEMS[d[0]].uniq)d[1]=R(d[1]*(T.boss?.6:.45)*1e5)/1e5};
 const HEART=lv=>lv<40?.3:lv<70?.6:1;   // 首領掉霸主之心的機率（+10 以上強化用）
 for(const id in MON)if(MON[id].boss)MON[id].d.push(['lordheart',HEART(MON[id].lv)]);
 const done=new Set();
 for(const mid in MAPS){const mp=MAPS[mid];if(mp.town)continue;MAP_CARDS[mid]=[];
  mp.m.forEach((id,j)=>{if(done.has(id))return;done.add(id);const slot=CSLOT[(mi*4+j)%6];cnt[slot]=(cnt[slot]||0)+1;put(id,slot,normal(MON[id],slot,cnt[slot]%3));MAP_CARDS[mid].push('c_'+id)});
  if(mp.boss&&!done.has(mp.boss)){done.add(mp.boss);const slot=CSLOT[bi%6];put(mp.boss,slot,boss(MON[mp.boss],slot,F(bi/6)+bi));bi++}
  mi++}
 // 沒有出現在任何獵場的魔物（以後的活動怪等）也給一張卡
 for(const id in MON)if(!done.has(id)){const slot=CSLOT[hsh(id)%6];put(id,slot,MON[id].boss?boss(MON[id],slot,1):normal(MON[id],slot,hsh(id)%3))}}
function hsh(s){let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h}
const cardMon=c=>ITEMS[c]&&ITEMS[c].mon;
// 卡片組合：同一張獵場的一般卡片，身上插 2 張與 3 張各有效果（4 張分在 4 個部位，其中可能有盾，所以門檻是 3 張，用雙手武器也拿得到）
const COMBO={2:{hpP:.03,spP:.03},3:{dmg:.05,drop:.05}};
function comboOf(eq){const have=new Set();for(const s in eq){const k=eq[s];if(k&&k.includes('@'))for(const c of gi(k).cards)have.add(c)}
 if(have.size<2)return[];
 const o=[];for(const mid in MAP_CARDS){const n=MAP_CARDS[mid].filter(c=>have.has(c)).length;if(n>=2)o.push([mid,n])}return o}
function comboFx(eq,b,e){for(const[mid,n]of comboOf(eq)){effAdd(COMBO[2],b,e);if(n>=3){effAdd(COMBO[3],b,e);const el=MAPS[mid].el;if(el)e['res'+el]=(e['res'+el]||0)+.1}}}
const comboTxt=mid=>`2 張：${fxText(COMBO[2])}；3 張以上：${fxText(COMBO[3])}${MAPS[mid].el?`、${MAPS[mid].el}屬性抗性 +10%`:''}`;

// ── 首領套裝：同一套穿越多件不同部件，效果越多（最高階為大幅滿套加成；同名飾品不重複計算） ──
const SETS=[
 {n:'菇王',boss:'capking',items:['ac5','hd2','lg2','swg1','sh2'],fx:{2:{vit:4,luk:4,hpP:.06},3:{str:4,agi:4,int:4,dex:4,drop:.15,exp:.15}}},
 {n:'古苔',boss:'treeking',items:['ac6','hd7','lg7','wd1'],fx:{2:{spP:.1,regen:.25,vit:3},3:{atkP:.12,matkP:.12,dmg:.1,spReg:.25,'res地':.2}}},
 {n:'鐵顎蟲后',boss:'queen',items:['ar5','lg4','hd3','ac10','sh3','bk2'],fx:{2:{def:14,hpP:.08,vit:4},3:{hpP:.1,taken:.12,regen:.4,'res地':.2,'res水':.2}}},
 {n:'灰燼行者',boss:'ashboss',items:['hd4','ar4','ac11','ac7','bw6','swg2'],fx:{2:{flee:12,crit:5},3:{aspd:.07,atkP:.08,matkP:.08},4:{dmg:.18,eliteDmg:.16,critDmg:.2,'res火':.25}}},
 {n:'霜牙狼王',boss:'wolfking',items:['hd5','ar6','lg5','ft5','ac12','sh5','bk3'],fx:{2:{hpP:.08,flee:10},3:{atkP:.08,matkP:.08,crit:5},4:{dmg:.18,critDmg:.22,eliteDmg:.16,'res水':.25}}},
 {n:'星骸',boss:'colossus',items:['hd6','ar7','lg6','ft6','ac8','ac13','sh6'],fx:{2:{def:18,hpP:.08},3:{hpP:.1,taken:.07},4:{dmg:.12,taken:.07,resAll:.08},5:{dmg:.12,eliteDmg:.2,taken:.06,resAll:.08,aoeRed:.15}}},
 {n:'沉鐘巨龜',boss:'turtle',items:['hd25','ar8','lg8','ft7','ac15','sh7'],fx:{2:{def:24,regen:.3},3:{hpP:.12,'res水':.2},4:{taken:.1,reflect:.08,aoeRed:.1},5:{hpP:.14,taken:.12,reflect:.12,resAll:.16,aoeRed:.12,regen:.3}}},
 {n:'雷鳴巨鷹',boss:'roc',items:['hd8','ar9','lg23','ft8','ac14','swg4','bw8','wd4','bk4'],fx:{2:{aspd:.07,flee:15},3:{crit:8,hit:18},4:{dmg:.14,critDmg:.18,'res風':.2},5:{dmg:.14,eliteDmg:.24,aspd:.08,crit:6,critDmg:.15,'res風':.1}}},
 {n:'暮鐘',boss:'duskload',items:['hd9','ar10','lg9','ft9','ac16','sh8','sw6','swg5','st6','bw9'],fx:{2:{str:6,agi:6,vit:6,int:6,dex:6,luk:6},3:{dmg:.12,hpP:.12,spP:.12},4:{exp:.12,drop:.12,taken:.1,resAll:.1},5:{str:6,agi:6,vit:6,int:6,dex:6,luk:6,dmg:.18,eliteDmg:.28,taken:.1,resAll:.1,aoeRed:.18,exp:.12,drop:.12}}}];
SETS.push(...RSETS);   // 各地區檔登記的首領套裝
const SET_OF={};SETS.forEach((s,i)=>s.items.forEach(id=>SET_OF[id]=i));
function setCount(eq){const c={},seen=new Set();for(const s in eq){const k=eq[s];if(!k)continue;const b=bid(k);if(seen.has(b))continue;seen.add(b);const i=SET_OF[b];if(i!=null)c[i]=(c[i]||0)+1}return c}
function setFx(eq,b,e){const c=setCount(eq);for(const i in c)for(const n in SETS[i].fx)if(c[i]>=+n)effAdd(SETS[i].fx[n],b,e);comboFx(eq,b,e)}

// ── 魔物圖鑑：擊殺數達到門檻、拿到卡片，都會給永久加成（卡片效果的一部分） ──
const CX_T=[60,600,6000],CX_TB=[1,10,50],CX_PER=.15,CX_CARD=.1;
// 門檻型功能詞條（攻速、詠唱、減傷、抗性）在圖鑑中衰減並設上限，避免滿圖鑑不用配裝就封頂
const CX_FUN=new Set(['aspd','cast','taken','resAll','res火','res水','res風','res地','res聖','res暗']);
const CX_CAP=k=>k.startsWith('res')&&k!=='resAll'?.12:.08;
let CBX=null;
const cxTier=id=>{const n=(S.codex&&S.codex[id])||0,t=MON[id].boss?CX_TB:CX_T;return t.filter(x=>n>=x).length};
function codexFx(){if(CBX)return CBX;const o={};
 for(const id in MON){const m=cxTier(id)*CX_PER+(S.cards&&S.cards[id]?CX_CARD:0);if(!m)continue;for(const k in CARD_FX[id])o[k]=(o[k]||0)+CARD_FX[id][k]*m*(CX_FUN.has(k)?.35:1)}
 for(const k in o){if(CX_FUN.has(k))o[k]=Math.min(CX_CAP(k),o[k]);o[k]=STATS.includes(k)||k==='def'||k==='flee'||k==='hit'||k==='crit'?F(o[k]):R(o[k]*1000)/1000}
 return CBX=o}
function codexKill(id,n=1){if(!S.codex)S.codex={};const was=cxTier(id);S.codex[id]=(S.codex[id]||0)+n;const now=cxTier(id);
 if(now>was){CBX=null;const T=MON[id];log('sys',`✦ 魔物圖鑑：${T.n}達到第 ${now} 階（擊殺 ${S.codex[id].toLocaleString()}），永久加成提高了。`,1);notify('gain','魔物圖鑑',`${T.n}達到第 ${now} 階`,'cx'+id+now)}}
function gotCard(c){const id=cardMon(c);if(!id)return;if(!S.cards)S.cards={};if(!S.cards[id]){S.cards[id]=1;CBX=null;if(Q)(Q.nc||(Q.nc=[])).push(id)}}

// 裝備的屬性：天生（物品本身）或掉落時隨機帶的
const elOf=k=>k?(gi(k).el||IT(k).el||null):null;
const ELC2={火:'#d4552b',水:'#2f78c4',風:'#24977a',地:'#9a6a35',聖:'#b8902a',暗:'#5a3d7a',無:'#667483'};
const elPill=e=>e?`<span class="pill" style="background:${ELC2[e]};color:#fff">${e}</span>`:'';
// 獵場裝備組：抵達獵場時換上存好的裝備
function loIn(k){for(const m in S.loadout||{})for(const s in S.loadout[m])if(S.loadout[m][s]===k)return m;return null}
function applyLoadout(id){const lo=S.loadout&&S.loadout[id];if(!lo||!S.set.autoLoad)return;const ch=[];
 for(const s of['rh','lh','head','body','legs','foot','acc1','acc2']){const want=lo[s];if(want===undefined||S.eq[s]===want)continue;
  if(want&&(!(S.inv[want]>0)||!canEq(want)))continue;
  if(s==='lh'&&want&&two(S.eq.rh))continue;
  if(S.eq[s])addItem(S.eq[s]);if(want){addItem(want,-1);if(s==='rh'&&two(want)&&S.eq.lh){addItem(S.eq.lh);S.eq.lh=null}}
  S.eq[s]=want||null;ch.push(SLOTN[s])}
 if(ch.length)log('sys',`抵達${MAPS[id].n}，換上這張獵場的裝備組（${ch.join('、')}）。`)}
