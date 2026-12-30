// ── 增益道具、屬性變種魔物、轉生、無盡試煉塔 ──
const EL_ID={火:'fire',水:'water',風:'wind',地:'earth',聖:'holy',暗:'dark'};
const EL_CR={火:'火焰結晶',水:'水靈結晶',風:'疾風結晶',地:'大地結晶',聖:'聖光結晶',暗:'暗影結晶'};
// 屬性結晶（屬性變種魔物的掉落）與增益道具
for(const e of ELS){const id=EL_ID[e];
 ITEMS['cr_'+id]={n:EL_CR[e],t:'mat',price:e==='聖'||e==='暗'?160:120,w:1};
 ITEMS['rp_'+id]={n:`抗${e}藥水`,t:'buff',fx:{['res'+e]:.3},dur:1800,el:e,price:300,w:2,buy:e==='聖'||e==='暗'?1500:600}}
Object.assign(ITEMS,{
 sc_exp:{n:'經驗卷軸',t:'buff',fx:{exp:.3},dur:3600,price:1500,w:1},
 sc_drop:{n:'掉寶卷軸',t:'buff',fx:{drop:.3},dur:3600,price:1500,w:1},
 fd_meat:{n:'烤野豬肉',t:'buff',fx:{atkP:.05},dur:3600,grp:'food',price:150,buy:500,w:1},
 fd_soup:{n:'蘑菇湯',t:'buff',fx:{matkP:.05},dur:3600,grp:'food',price:150,buy:500,w:1},
 fd_stew:{n:'甲殼濃湯',t:'buff',fx:{hpP:.08,def:5},dur:3600,grp:'food',price:200,buy:700,w:1}});
for(const e of ELS){const id=EL_ID[e];RECIPES.push({id:'rp_'+id,m:{['cr_'+id]:2,berry:3},z:300})}
RECIPES.push({id:'sc_exp',m:{coin:1,moss:6,wing:4},z:2000},{id:'sc_drop',m:{coin:1,cap:8,fur:8},z:2000},
 {id:'fd_meat',m:{boarmeat:3,berry:4},z:200},{id:'fd_soup',m:{cap:8,berry:4},z:200},{id:'fd_stew',m:{shell:6,goo:6},z:300});
// 聖、暗附魔石改用屬性結晶，中期就做得出來
RECIPES.find(r=>r.id==='en_holy').m={cr_holy:5,coin:1};RECIPES.find(r=>r.id==='en_dark').m={cr_dark:5,coin:1};
for(const r of RECIPES)for(const k in r.m)CRAFT_MAT.add(k);
const BUFF_IDS=Object.keys(ITEMS).filter(k=>ITEMS[k].t==='buff');
const buffDesc=k=>{const I=ITEMS[k];return`${fxText(I.fx)}，維持 ${R(I.dur/60)} 分鐘${I.grp==='food'?'（料理同時只能吃一種）':''}${I.el?`。掛機時只在獵場有${I.el}屬性魔物時自動使用`:''}`};
// 使用增益道具
function useBuff(k,quiet){const I=ITEMS[k];if(!I||I.t!=='buff'||!has(k))return false;
 if(I.grp)for(const o in S.ibuf)if(ITEMS[o].grp===I.grp&&o!==k)delete S.ibuf[o];
 addItem(k,-1);led('use',k);S.ibuf[k]=(S.ibuf[k]>0?S.ibuf[k]:0)+I.dur;if(Q&&Q.bu)Q.bu[k]=(Q.bu[k]||0)+1;
 if(!quiet)log('use',`${S.name}用了${I.n}：${fxText(I.fx)}，維持 ${R(I.dur/60)} 分鐘（剩 ${S.inv[k]||0}）。`);return true}
// 掛機時自動使用（在行動方針可以個別關掉）
function autoBuffs(){if(MAPS[S.map].town)return;const mp=MAPS[S.map],els=new Set(mp.m.map(id=>MON[id].el));
 for(const k of BUFF_IDS){if(S.ibuf[k]>0||!has(k)||S.set.autoB[k]===false)continue;const I=ITEMS[k];
  if(I.el&&!els.has(I.el))continue;if(I.grp&&Object.keys(S.ibuf).some(o=>ITEMS[o].grp===I.grp))continue;useBuff(k)}}
function buffTick(dt){for(const k in S.ibuf){S.ibuf[k]-=dt;if(S.ibuf[k]<=0){delete S.ibuf[k];log('skill',`${ITEMS[k].n}的效果消散了。`)}}}
function ibufFx(b,e){for(const k in S.ibuf)if(S.ibuf[k]>0)effAdd(ITEMS[k].fx,b,e)}

// ── 屬性變種魔物：換了屬性、血更厚，經驗 1.5 倍，會掉屬性結晶 ──
const VAR_P=.08,VARN={火:'熾熱的',水:'冰冷的',風:'疾風的',地:'岩殼的',聖:'神聖的',暗:'墮落的'};
function rollVar(base){if(Math.random()>=VAR_P)return null;const r=Math.random(),pool=ELS.filter(e=>e!==base);
 const holy=pool.filter(e=>e==='聖'||e==='暗'),basic=pool.filter(e=>!holy.includes(e));return r<.8?pick(basic):pick(holy)}
const mEl=m=>m.var||MON[m.id].el;

// ── 轉生：Lv99 之後回到 Lv1，換取永久加成，最多 10 次。名冊上的傭兵一起轉生，次數和加成跟主角共用（S.reb） ──
// 轉生門檻固定在 REB_LV，不跟著等級上限（LV_CAP）提高，補充包開放更高等級後老玩家照樣能轉生
const REB_LV=99;
const REB_MAX=10,REB_EXP=.8,REB_ST=3,REB_HP=.05,REB_PTS=20;
const rebFx=()=>{const r=S.reb||0;if(!r)return null;const o={hpP:REB_HP*r,spP:REB_HP*r};for(const k of STATS)o[k]=REB_ST*r;return o};
const rebOK=()=>S.blv>=REB_LV&&S.adv&&(S.reb||0)<REB_MAX;
const rebBusy=()=>!!(A&&(A.tw||A.ph==='fight'||A.ph==='dead'||(A.ph==='travel'&&A.tp)))||!!S.bbk;
let rebArm=false;
// 等級需求超過 1 的裝備收進倉庫（倉庫滿了就放行囊並自動鎖定，避免回城整理誤賣／誤拆）
function rebGear(eq){for(const s in eq){const k=eq[s];if(!k||(IT(k).lv||1)<=1)continue;if(storUsed()<STOR_CAP||S.stor[k])S.stor[k]=(S.stor[k]||0)+1;else{addItem(k);S.lock[k]=1}eq[s]=null}}
function doRebirth(){if(!rebOK())return;
 if(A&&A.tw)towerEnd('轉生中斷挑戰');
 S.bbk=null;if(S.loadout)delete S.loadout['#bk'];S.curB=null;S.running=false;
 S.reb=(S.reb||0)+1;const c=CLS[S.cls];
 rebGear(S.eq);for(const m of S.mcs)mcRebirth(m);
 S.snap={};S.bossH={};if(typeof snapReset==='function')snapReset();
 S.eq.rh=S.eq.rh||c.w;if(S.cls==='sw'&&!S.eq.lh&&!two(S.eq.rh))S.eq.lh='sh1';S.eq.body=S.eq.body||'ar1';S.eq.legs=S.eq.legs||'lg1';S.eq.foot=S.eq.foot||'ft1';
 addItem('lhammer');S.blv=1;S.bexp=0;S.stats={...c.stats};S.pts=12+REB_PTS*S.reb;PEND={};S.hunt='meadow';if(S.pt)leaveParty();else syncParty();
 if(S.map!=='town')enterMap('town');A.ph='idle';A.mon=null;clearCasts();
 const d=der();S.hp=d.maxhp;S.sp=d.maxsp;
 for(const m of S.mcs){mcGrow(m);const e=der(m);m.hp=e.maxhp;m.sp=e.maxsp}
 log('sys',`✦ ${S.name}完成了第 ${S.reb} 次轉生！回到 Lv 1，全屬性 +${REB_ST*S.reb}、HP／SP +${R(REB_HP*S.reb*100)}%、經驗 ×${(1+REB_EXP*S.reb).toFixed(1)}，並多了 ${REB_PTS*S.reb} 點屬性點，還拿到一把傳說之錘。${S.mcs.length?`${S.mcs.map(m=>m.name).join('、')}也一起轉生，得到同樣的加成。`:''}原本的裝備收進倉庫了。`,1);
 notify('gain',`第 ${S.reb} 次轉生`,'回到 Lv 1，永久加成提高了','reb'+S.reb)}
function rebHTML(){const r=S.reb||0;if(!r&&(S.mc||!rebOK()))return'';const nx=r+1,dis=rebBusy();
 let h=`<div class="trt"><b>轉生</b>${r?`（已轉生 ${r} 次：全屬性 +${REB_ST*r}、HP／SP +${R(REB_HP*r*100)}%、經驗 ×${(1+REB_EXP*r).toFixed(1)}）`:''}<br>`;
 if(S.mc)return h+'<small>轉生次數和加成跟主角共用；主角轉生時會一起回到 Lv 1。</small></div>';
 if(r>=REB_MAX)return h+'已經轉生到上限 10 次。</div>';
 if(!rebOK())return h+`<small>Lv ${REB_LV} 並完成二轉後，可以再次轉生。</small></div>`;
 h+=`<small>回到 Lv 1、屬性重新分配（另外多 ${REB_PTS*nx} 點），技能、職業等級、物品與圖鑑都保留；等級需求超過 1 的裝備會收進倉庫；每次轉生送一把傳說之錘。${S.mcs.length?`名冊上的傭兵（${S.mcs.map(m=>esc(m.name)).join('、')}）會一起轉生：同樣回到 Lv 1、屬性重新分配，加成和送的點數也一樣，借給他們的裝備收進倉庫。`:''}轉生後：全屬性 +${REB_ST*nx}、HP／SP +${R(REB_HP*nx*100)}%、經驗 ×${(1+REB_EXP*nx).toFixed(1)}。</small>${dis?'<p class="warnt">▲ 戰鬥中、試煉塔挑戰中或傳送中無法轉生，請先暫停冒險或結束挑戰。</p>':''}<div class="crow">`;
 h+=rebArm&&!dis?`${B('rebGo','確定轉生（無法復原）','',dis,'btn hot')}${B('rebNo','再想想')}`:B('rebArm',`進行第 ${nx} 次轉生`,'',dis,'btn pri');
 return h+'</div></div>'}

// ── 無盡試煉塔：一層一隻守衛，越往上越強；屬性每層輪替，每 10 層是首領。倒下不扣經驗 ──
const TW_EL=['火','水','風','地','聖','暗'];
const twStart=()=>F((S.tw.best||0)/10)*10+1;
const towerFx=()=>{const n=F((S.tw.best||0)/10);return n?{dmg:.01*n,taken:.005*n}:null};
function towerGo(){if(!inCity()||busy()||A.tw)return;A.tw={floor:twStart()};S.running=true;enterMap('tower');log('sys',`✦ ${S.name}踏進無盡試煉塔，從第 ${A.tw.floor} 層開始挑戰。`,1);towerSpawn()}
function towerSpawn(){const f=A.tw.floor,lv=4+f,boss=f%10===0;
 const pool=Object.keys(MON).filter(id=>!!MON[id].boss===boss).sort((a,b)=>MON[a].lv-MON[b].lv);
 const tid=pool.filter(id=>MON[id].lv<=lv).pop()||pool[0],T=MON[tid];
 const e=newMon(A.W,tid);e.kind=boss?'boss':'normal';delete e.affix;e.tw=1;e.var=boss?null:TW_EL[(f-1)%6];if(e.var===T.el)e.var=null;
 A.mons=[e];engage(e,true);
 const k=mHP0(lv)/mHP0(T.lv);e.hpM*=k*(boss?1:2.2);e.atkM*=mATK(lv)/mATK(T.lv)*(boss?1:1.25);e.expM*=mEXP(lv)/mEXP(T.lv);e.max=R(mHP0(T.lv)*e.hpM);e.hp=e.max;
 log('warn',`試煉塔第 ${f} 層：${mName(e)}（相當於 Lv.${lv}${e.var?`・${e.var}屬性`:''}）擋在前方！`)}
function towerKill(){const f=A.tw.floor,first=f>(S.tw.best||0);
 if(first){S.tw.best=f;const z=f*300;earn('試煉塔獎勵',z);const got=[`${z.toLocaleString()} 銀鐘幣`];
  if(f%5===0){gain('stone');got.push('淬火石')}if(f%10===0){gain('hammer');gain('coin',2);gain('lordheart',3);got.push('精工之錘','古代硬幣 ×2','霸主之心 ×3')}if(f>=50&&f%10===0){gain('lhammer');got.push('傳說之錘')}
  if(f%25===0){const ms=Object.keys(MON).filter(id=>!MON[id].boss&&MON[id].lv<=4+f),c='c_'+pick(ms);gain(c);gotCard(c);got.push(ITEMS[c].n)}
  log('sys',`✦ 首次通過試煉塔第 ${f} 層！獲得：${got.join('、')}。`,1);if(f%10===0)notify('gain','試煉塔紀錄',`通過第 ${f} 層`,'tw'+f)}
 else log('sys',`通過試煉塔第 ${f} 層。`);
 A.tw.floor++;{const d=der();S.hp=Math.min(d.maxhp,S.hp+d.maxhp*.3);S.sp=Math.min(d.maxsp,S.sp+d.maxsp*.3)}emit('refresh')}
function towerEnd(why){if(!A.tw)return;const f=A.tw.floor;S.tw.last=f;A.tw=null;S.running=false;A.mons=[];A.mon=null;clearCasts();
 log('sys',`${why}，在試煉塔第 ${f} 層結束挑戰（最高紀錄第 ${S.tw.best||0} 層）。`,1);
 const d=der();S.hp=d.maxhp;S.sp=d.maxsp;enterMap(CITY(S.home)?S.home:'town');A.ph='idle';emit('refresh')}
// 隔著障礙互相繞、誰也打不到誰時（20 秒內雙方都沒受傷），把守衛移到角色旁邊繼續打
const TW_STUCK=20;
function twUnstick(dt){const m=A.mon,w=A.tw;if(!m)return;const k=m.uid+'|'+R(S.st.dmg)+'|'+R(whoSt(S).tk);if(k!==w.sk){w.sk=k;w.st=0;return}
 w.st=(w.st||0)+dt;if(w.st<TW_STUCK)return;w.st=0;if(cheb(m.x,m.y,S.px,S.py)<=1)return;
 const d=DIR8.find(([dx,dy])=>canGo(A.W,S.px,S.py,dx,dy));if(!d)return;m.x=S.px+d[0];m.y=S.py+d[1];m.dist=1;m.los=true;m.angry=true;A.chase=null;A.mv=0;log('battle',`${mName(m)}繞過障礙，衝到了${S.name}面前。`)}
function towerStep(dt){if(!A.tw){enterMap(CITY(S.home)?S.home:'town');A.ph='idle';return}
 if(A.ph==='fight'){twUnstick(dt);fightStep(dt);return}
 if(A.ph==='loot'){A.loot=[];A.ph='twNext';A.t=1.5;return}
 if(A.ph==='twNext'){A.t-=dt;if(A.t<=0)towerSpawn();return}
 if(A.ph!=='dead')towerSpawn()}
function towerCard(){const b=S.tw.best||0,n=F(b/10);
 return`<div class="mcard town"><b>無盡試煉塔</b><small>${A.tw?`◆ 正在挑戰第 ${A.tw.floor} 層`:`最高第 ${b} 層・下次從第 ${twStart()} 層開始`}・每 10 層紀錄：傷害 +1%、受到傷害 −0.5%${n?`（目前 +${n}%）`:''}</small>${A.tw?B('twQuit','離開','','','btn sm'):B('tower','挑戰',inCity()?'':'title="要先回到城市"',!inCity()||busy(),'btn sm')}</div>`}

MAPS.tower={n:'無盡試煉塔',r:'挑戰',town:1,tower:1,lo:1,c:['#ddd5c8','#4f4560'],m:[]};
