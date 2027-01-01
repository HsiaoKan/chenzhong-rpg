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
 fd_meat:{n:'烤野豬肉',t:'buff',fx:{atkP:.12},dur:3600,grp:'food',price:150,buy:500,w:1},
 fd_soup:{n:'蘑菇湯',t:'buff',fx:{matkP:.12},dur:3600,grp:'food',price:150,buy:500,w:1},
 fd_stew:{n:'甲殼濃湯',t:'buff',fx:{hpP:.15,def:10},dur:3600,grp:'food',price:200,buy:700,w:1}});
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
const rebFx=()=>{const r=S.reb||0;if(!r)return null;const o={hpP:REB_HP*r,spP:REB_HP*r};for(const k of STATS)o[k]=REB_ST*r;const a=talN('tough'),b=talN('loot');if(a)o.aoeRed=TAL.tough.v*a;if(b)o.drop=TAL.loot.v*b;return o};
// 轉生天賦：每次轉生選一個，同一種最多 TAL_MAX 次，主角和傭兵共用（S.tal）。數值都在這裡調
const TAL_MAX=4,TAL_FEE=50000;
const TAL={ref:{n:'匠心',v:.05,d:'裝備強化的效果'},card:{n:'卡魂',v:.05,d:'插卡的效果'},swift:{n:'迅捷',v:.05,d:'裝備和附魔的攻速、詠唱效果'},tough:{n:'堅韌',v:.04,d:'首領大招與蓄力減傷'},loot:{n:'尋寶',v:.04,d:'掉寶率'}};
const talN=k=>clamp(F((S.tal&&S.tal[k])||0),0,TAL_MAX),talUsed=()=>Object.keys(TAL).reduce((a,k)=>a+talN(k),0),talLeft=()=>Math.max(0,(S.reb||0)-talUsed());
const talKey=()=>S.reb?Object.keys(TAL).map(talN).join(''):'';
let talArm=false;
const talClr=()=>{upC.clear();gnC.clear();talArm=false};
function talAdd(k){if(!TAL[k]||talLeft()<1||talN(k)>=TAL_MAX)return;S.tal={...S.tal,[k]:talN(k)+1};talClr();log('sys',`✦ 選擇了轉生天賦「${TAL[k].n}」（第 ${talN(k)} 階）。`,1)}
const talFee=()=>TAL_FEE*talUsed();
function talReset(){const f=talFee();if(!f||!inCity()||S.zeny<f)return;pay('重選轉生天賦',f);S.tal={};talClr();log('sys',`轉生天賦已重置，花費 ${f.toLocaleString()} 銀鐘幣，可以重新選擇。`,1)}
// 職業特色強化：第 1、3、5、10 次轉生各升一階，二轉後生效
const CTR_AT=[1,3,5,10],ctrTier=()=>CTR_AT.filter(v=>(S.reb||0)>=v).length;
const CTR_UP={sw:{v:.01,t:v=>`每多一隻魔物的傷害再 +${v}%（最多再 +${v*CTR.sw.max}%）`},ar:{v:.04,t:v=>`對菁英與首領傷害再 +${v}%`},mg:{v:.04,t:v=>`範圍魔法波及三隻以上時威力再 +${v}%`},tank:{v:.02,t:v=>`受到傷害再 -${v}%`},sup:{v:.05,t:v=>`治療量再 +${v}%`}};
const ctrUp=ch=>{const u=ch.adv&&CTR_UP[ch.route==='dps'?ch.cls:ch.route];return u?R(u.v*ctrTier()*100)/100:0};
// 裝備等級需求：每次轉生降 REB_LVD 級
const REB_LVD=2,needLv=k=>Math.max(1,(IT(k).lv||1)-REB_LVD*(S.reb||0));
const rebOK=()=>S.blv>=REB_LV&&S.adv&&(S.reb||0)<REB_MAX;
const rebBusy=()=>!!(A&&(A.tw||A.ph==='fight'||A.ph==='dead'||(A.ph==='travel'&&A.tp)))||!!S.bbk;
let rebArm=false;
// 等級需求超過 1 的裝備收進倉庫（倉庫滿了就放行囊並自動鎖定，避免回城整理誤賣／誤拆）
function rebGear(eq){for(const s in eq){const k=eq[s];if(!k||needLv(k)<=1)continue;if(storUsed()<storCap()||S.stor[k])S.stor[k]=(S.stor[k]||0)+1;else{addItem(k);S.lock[k]=1}eq[s]=null}}
// ── 轉生時換職業：RC 是還沒確定的選擇。舊職業的配點方案和技能設定收在 S.clsB[職業]，方案的裝備改記在 S.loadout['#職業+編號']，一樣受保護，換回來時再還原 ──
let RC=null;
const RC_SET=['skMode','skOnly','autoBuff','buffIn','buffSp','skR','skA','bossB'],rcOK=()=>!!RC&&!!CLS[RC.c]&&(RC.c===S.cls||!!ROLE[RC.r]);
function rebStash(k){if(storUsed()<storCap()||S.stor[k])S.stor[k]=(S.stor[k]||0)+1;else{addItem(k);S.lock[k]=1}}
function clsSwap(cls,route){const old=S.cls;if(!CLS[cls]||!ROLE[route]||cls===old)return;const B=S.clsB=S.clsB||{},o={b:S.builds,s:{}};
 for(const k of RC_SET)o.s[k]=S.set[k];B[old]=JSON.parse(JSON.stringify(o));
 for(let i=0;i<BUILD_N;i++)if(S.loadout['#b'+i]){S.loadout['#'+old+i]=S.loadout['#b'+i];delete S.loadout['#b'+i]}
 S.skp+=skSpent(S.skills)-1;S.cls=cls;S.route=route;S.skills={[CLS[cls].first]:1};S.buffs={};S.pbuffs={};S.freeRespec=false;delete S.skF;SPEND={};
 for(const s in S.eq){const k=S.eq[s];if(k&&IT(k).cls&&IT(k).cls!==cls){rebStash(k);S.eq[s]=null}}
 const n=B[cls],d=newSet(cls),q=n?n.s:d,t={...S.set};delete B[cls];for(const k of RC_SET)if(k in q)t[k]=q[k];else delete t[k];
 if(!n&&cls==='mg'&&route==='sup')t.skOnly=false;S.set=cleanSet(t);S.curP=null;S.builds=n?n.b:[null,null,null];
 for(let i=0;i<BUILD_N;i++)if(S.loadout['#'+cls+i]){S.loadout['#b'+i]=S.loadout['#'+cls+i];delete S.loadout['#'+cls+i]}}
function rebPick(){const c=RC.c,ch=c!==S.cls;
 return`<h4 class="rcq">這次要用什麼職業？</h4><div class="crow">${Object.keys(CLS).map(k=>`<button type="button" class="chip" data-a="rebCls" data-k="${k}" aria-pressed="${k===c}">${CLS[k].n}${k===S.cls?'（維持）':''}</button>`).join('')}</div>`
 +(ch?`<p class="sub">特性「${TRAIT[c].n}」：${TRAIT[c].d.replace(/。$/,'')}。職業等級保留；技能點全部退還重配；不能穿的裝備收進倉庫，並送一把${CLS[c].n}的基本武器。${CLS[S.cls].n}的配點方案會留著，下次換回來還能用。</p><h4 class="rcq">選一個二轉職業</h4><div class="routes">${Object.keys(ROLE).map(r=>routeCard(c,r,RC.r===r,B('rebRt',RC.r===r?'✓ 已選擇':'選這個',`data-k="${r}" aria-pressed="${RC.r===r}"`,false,RC.r===r?'btn pri':'btn'))).join('')}</div>`
 :`<p class="sub">維持${CLS[c].n}・${cn()}，技能照舊。</p>`)}
function doRebirth(cls,route){if(!rebOK())return;const old=cn();
 if(A&&A.tw)towerEnd('轉生中斷挑戰');
 dspStop('主角轉生');S.bbk=null;if(S.loadout)delete S.loadout['#bk'];S.curB=null;S.running=false;
 S.reb=(S.reb||0)+1;rebGear(S.eq);const sw=!!cls&&cls!==S.cls&&!!ROLE[route];if(sw)clsSwap(cls,route);const c=CLS[S.cls];
 for(const m of S.mcs)mcRebirth(m);
 S.snap={};S.bossH={};if(typeof snapReset==='function')snapReset();
 S.eq.rh=S.eq.rh||c.w;if(S.cls==='sw'&&!S.eq.lh&&!two(S.eq.rh))S.eq.lh='sh1';S.eq.body=S.eq.body||'ar1';S.eq.legs=S.eq.legs||'lg1';S.eq.foot=S.eq.foot||'ft1';
 addItem('lhammer');S.blv=1;S.bexp=0;S.stats={...c.stats};S.pts=12+REB_PTS*S.reb;PEND={};S.hunt='meadow';if(S.pt)leaveParty();else syncParty();
 if(S.map!=='town')enterMap('town');A.ph='idle';A.mon=null;clearCasts();
 const d=der();S.hp=d.maxhp;S.sp=d.maxsp;
 for(const m of S.mcs){mcGrow(m);const e=der(m);m.hp=e.maxhp;m.sp=e.maxsp}
 log('sys',`✦ ${S.name}完成了第 ${S.reb} 次轉生！回到 Lv 1，全屬性 +${REB_ST*S.reb}、HP／SP +${R(REB_HP*S.reb*100)}%、經驗 ×${(1+REB_EXP*S.reb).toFixed(1)}，並多了 ${REB_PTS*S.reb} 點屬性點，還拿到一把傳說之錘，也可以選一個轉生天賦（在「角色 → 屬性」）。${S.mcs.length?`${S.mcs.map(m=>m.name).join('、')}也一起轉生，得到同樣的加成。`:''}原本的裝備收進倉庫了。`,1);
 if(sw){log('sys',`${S.name}從${old}轉為${cn()}，退回了 ${S.skp} 點技能點，可以重新學技能。`,1);auGrow0()}
 talClr();notify('gain',`第 ${S.reb} 次轉生`,'永久加成提高了，可以到「角色」選一個天賦','reb'+S.reb)}
function talHTML(ro){const n=talLeft(),t=ctrTier(),nt=CTR_AT[t],u=S.adv&&CTR_UP[S.route==='dps'?S.cls:S.route],P100=v=>R(v*100);
 let h=`<div class="tal"><b>轉生天賦</b>${n&&!ro?` <span class="pill gd">可以選 ${n} 個</span>`:''}`;
 for(const k in TAL){const T=TAL[k],v=talN(k);if(ro&&!v)continue;h+=`<div class="talr"><div class="g"><b>${T.n}</b> <small style="display:inline">${v}／${TAL_MAX} 階</small><br><small>${T.d} +${P100(T.v*v)}%${!ro&&v<TAL_MAX?`（每階 +${P100(T.v)}%）`:''}</small></div>${ro?'':B('talAdd',v>=TAL_MAX?'已滿':'選這個',`data-k="${k}" aria-label="選擇天賦${T.n}"`,!n||v>=TAL_MAX,'btn sm')}</div>`}
 if(ro&&!talUsed())h+='<br><small>還沒有選天賦。</small>';
 if(!ro&&talUsed()){const f=talFee(),no=!inCity()?'回城才能重選':S.zeny<f?'銀鐘幣不夠':'';h+=`<div class="talb">${talArm&&!no?B('talRst',`確定重選（${f.toLocaleString()} 銀鐘幣）`,'',false,'btn sm hot')+B('talNo','再想想','',false,'btn sm'):B('talArm',`重選天賦（${f.toLocaleString()} 銀鐘幣）`,'',!!no,'btn sm')}${no?` <small style="display:inline">${no}</small>`:''}</div>`}
 h+=`<small>職業特色強化 ${t}／${CTR_AT.length} 階：${u?(t?u.t(P100(u.v*t)):'尚未強化'):'二轉後生效'}${nt?`；第 ${nt} 次轉生再升一階`:''}。<br>裝備等級需求 -${REB_LVD*(S.reb||0)} 級。</small>`;
 return h+'</div>'}
function rebHTML(){const r=S.reb||0;if(!r&&(S.mc||!rebOK()))return'';const nx=r+1,dis=rebBusy();
 let h=`<div class="trt"><b>轉生</b>${r?`（已轉生 ${r} 次：全屬性 +${REB_ST*r}、HP／SP +${R(REB_HP*r*100)}%、經驗 ×${(1+REB_EXP*r).toFixed(1)}）`:''}<br>`;
 if(S.mc)return h+`<small>轉生次數、加成和天賦跟主角共用；主角轉生時會一起回到 Lv 1。</small>${talHTML(1)}</div>`;
 if(r)h+=talHTML();
 if(r>=REB_MAX)return h+'已經轉生到上限 10 次。</div>';
 if(!rebOK())return h+`<small>Lv ${REB_LV} 並完成二轉後，可以再次轉生。</small></div>`;
 h+=`<small>回到 Lv 1、屬性重新分配（另外多 ${REB_PTS*nx} 點），也可以趁這時候換成別的職業；技能、職業等級、物品與圖鑑都保留；等級需求超過 1 的裝備會收進倉庫；每次轉生送一把傳說之錘，並可以選一個永久天賦，裝備等級需求也會再降 ${REB_LVD} 級。${S.mcs.length?`名冊上的傭兵（${S.mcs.map(m=>esc(m.name)).join('、')}）會一起轉生：同樣回到 Lv 1、屬性重新分配，加成和送的點數也一樣，借給他們的裝備收進倉庫。`:''}轉生後：全屬性 +${REB_ST*nx}、HP／SP +${R(REB_HP*nx*100)}%、經驗 ×${(1+REB_EXP*nx).toFixed(1)}。</small>${dis?'<p class="warnt">▲ 戰鬥中、試煉塔挑戰中或傳送中無法轉生，請先暫停冒險或結束挑戰。</p>':''}<div class="crow">`;
 h+=rebArm&&!dis&&RC?`</div>${rebPick()}<div class="crow">${B('rebGo',RC.c===S.cls?'確定轉生（無法復原）':RC.r?`確定轉生為${rName(RC.c,RC.r)}（無法復原）`:'先選一個二轉職業','',!rcOK(),'btn hot')}${B('rebNo','再想想')}`:B('rebArm',`進行第 ${nx} 次轉生`,'',dis,'btn pri');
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
