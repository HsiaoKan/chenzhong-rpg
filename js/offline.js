/* ---------- 離線掛機收益引擎（方案 C：在線實測快照 ＋ 戰力比值縮放 ＋ 輕量 1D Fallback ＋ 事件驅動全功能結算） ----------
   設計目標：
   1. 未來轉網路版時零背景 Tick（Lazy Evaluation）、單人 24 小時結算命中快照 < 0.5ms、冷啟動 1D Fallback ~1–3ms。
   2. 支援確定性 Seeded PRNG（mulb），未來伺服器可綁定 (serverSecret + playerId + offlineStartTs) 防重登洗掉落。
   3. 1D Fallback 共用 core.js 的真實戰鬥公式（decide / calc / execAct / monAtk / autoPot / castBuffs），不寫兩套數值防漂移。
   4. 全功能無區隔：完整支援 11 種自訂巨集、自動換圖找王（bhOn）、自動成長、倉庫滿格策略（storFull）、轉生逐級積分與技能解鎖校準。 */

const OFF_SNAP_MAX=6,OFF_SNAP_TRUST=90,OFF_SNAP_WINDOW=600,OFF_SNAP_FLUSH=30;
const OFF_MAX_SEGS=24,OFF_RECAL_MIN_T=900,OFF_RECAL_PWR=.25,OFF_RECAL_LV=4,OFF_POOR_T=900,OFF_K_DPS=.5,OFF_K_EHP=.4,OFF_BOSS_K=350,OFF_BOSS_GO=40,OFF_KPS=[1100/3600,1500/3600,4000/3600];   // OFF_POOR_T：錢不夠買藥水時，每段最短算幾秒

// ── 1. 確定性 PRNG 與統計分布工具 ──
function offWithRng(seed,fn){
 if(seed==null)return fn();
 const orig=Math.random,rng=typeof seed==='function'?seed:mulb(seed>>>0);
 Math.random=rng;
 try{return fn()}finally{Math.random=orig}
}
function oPois(l){
 if(!(l>0))return 0;
 if(l<30){const e=Math.exp(-l);let k=0,p=1;do{k++;p*=Math.random()}while(p>e);return k-1}
 const u1=Math.max(1e-12,Math.random()),u2=Math.random();
 const g=Math.sqrt(-2*Math.log(u1))*Math.cos(2*Math.PI*u2);
 return Math.max(0,Math.round(l+Math.sqrt(l)*g));
}
function oBinom(n,p){
 n=F(n);if(n<=0||p<=0)return 0;if(p>=1)return n;
 if(n<=40){let c=0;for(let i=0;i<n;i++)if(Math.random()<p)c++;return c}
 const mu=n*p,sd=Math.sqrt(mu*(1-p));
 if(mu<15)return Math.min(n,oPois(mu));
 const u1=Math.max(1e-12,Math.random()),u2=Math.random();
 const g=Math.sqrt(-2*Math.log(u1))*Math.cos(2*Math.PI*u2);
 return clamp(Math.round(mu+sd*g),0,n);
}
function oMultinom(n,probs){
 const out=new Array(probs.length).fill(0);
 let rem=F(n),pRem=1;
 for(let i=0;i<probs.length-1&&rem>0;i++){
  const pi=probs[i];if(pi<=0)continue;
  const k=oBinom(rem,Math.min(1,pi/Math.max(1e-9,pRem)));
  out[i]=k;rem-=k;pRem-=pi;
 }
 if(rem>0)out[probs.length-1]=rem;
 return out;
}

// ── 2. 配置指紋（cfgHash）與地圖戰力指標（offPower） ──
function _skUnlockKey(ch){
 return Object.keys(ch.skills||{}).filter(k=>ch.skills[k]>0&&SK[k]&&skOK(SK[k],ch)).sort().join(',');
}
function offCfgHash(mapId,dry=false){
 const s=S.set,mp=MAPS[mapId],wl=(S.wl[mapId]||[]).slice().sort().join(',');
 const pri=mp?mp.m.filter(id=>s.pri[id]).sort().join(','):'';
 const skR=s.skMode==='list'?s.skR.filter(r=>r.on).map(r=>`${r.id}:${r.tk}:${r.sp}`).join(';'):'';
 const d0=der();
 const ptKey=S.pt?'pt:'+S.pt.id:allies().map(x=>{
  if(x===S)return`me:${S.cls}:${S.adv?S.route:''}:${_skUnlockKey(S)}:${d0.el}`;
  const dx=der(x),cs=x.set||{};
  return`${x.id}:${x.cls}:${x.adv?x.route:''}:${x.tg||'main'}:${_skUnlockKey(x)}:${dx.el}:${cs.skMode||'auto'}:${cs.skOnly?1:0}:${cs.hpPot||0}:${cs.spPot||0}:${cs.fleeHp||0}:${cs.fleeOne?1:0}:${cs.mom||''}${cs.skA?skSig(cs):''}`;
 }).join('|');
 const raw=[
  mapId,dry?1:0,S.reb||0,S.mcx||'even',formSync().join(','),
  s.skMode,s.skOnly?1:0,skR,s.tgt,s.tgtR||0,s.teleN||0,s.noElite?1:0,s.noVar?1:0,
  s.fleeHp||0,s.fleeOne?1:0,s.fleeBy,s.fleeT||0,s.hpPot,s.spPot,s.rest,s.restHp,s.restTo,s.restToS,
  s.mom||'',s.autoBuff?1:0,s.buffIn?1:0,wl,pri,ptKey
 ].join('#')+skSig(s);
 return hsh(raw).toString(36);
}
function offBossHash(mapId){
 const s=S.set,bb=s.bossB!=null&&s.bossB>=0&&S.builds[s.bossB]&&!buildBad(S.builds[s.bossB])?s.bossB:-1;
 return hsh(offCfgHash(mapId,false)+'|B:'+bb+'|'+S.blv).toString(36);
}
// 計算隊伍針對指定獵場的綜合戰力指標（含等級差 GAP_ATK / GAP_HIT、屬性剋制、SP 續航比）
function offPower(mapId){
 const mp=MAPS[mapId],ms=(mp&&mp.m||[]).filter(id=>!(S.wl[mapId]||[]).includes(id));
 const pool=ms.length?ms:(mp&&mp.m||[]);
 const mons=pool.map(id=>MON[id]).filter(Boolean);
 const avgLv=mons.length?mons.reduce((a,T)=>a+T.lv,0)/mons.length:S.blv;
 const team=allies(),n=team.length;
 let dps=0,ehp=0,wSum=0;
 for(let i=0;i<team.length;i++){
  const x=team[i],ch=chOf(x),d=der(ch),mg=ch.cls==='mg';
  const elAvg=mons.length?mons.reduce((a,T)=>{let e=elm(d.el,T.el);if(e>1&&d.elAdv)e*=1+d.elAdv;return a+e},0)/mons.length:1;
  const hit=mg?1:clamp(.85+(d.hit-(avgLv*1.3+5))*.01,.3,.98);
  const df=avgLv*(mg?.4:.6),cr=Math.min(100,d.crit)/100;
  const raw=(mg?d.matk*d.mMul*2.1:d.atk)*(60/(60+df))*d.dmgMul*d.hb*elAvg;
  const per=cr*raw*(d.critDmg+(mg?MCRIT:0))+(1-cr)*Math.max(raw*.15,raw-flatDef(avgLv,1));
  const spd=mg?1/(.4+.6*d.castMul):1/d.aspd;
  const vsAvg=mons.length?mons.reduce((a,T)=>a+(d.vs[T.sh]||0)+(d.ve[T.el]||0),0)/mons.length:0;
  const mDps=Math.max(1,per*spd*hit*(1+(d.falconP||0)*(d.falconM||0))*(1+vsAvg)*(1+(d.splash||0)*.35));
  dps+=mDps;
  // 有效坦度：顯式納入對該圖魔物的 GAP_ATK 與 GAP_HIT（解決轉生／越級衝等的等級差懸崖效應）
  const g=avgLv-(ch.blv||S.blv);
  const hitM=clamp(.8+(avgLv+mobAcc(avgLv)*HITK.v-d.flee)*.01+GAP_HIT(g)+(mft(mapId).hit||0),MOB_HITMIN,.97);
  const gapA=GAP_ATK(g)*(mft(mapId).atk||1);
  const resAvg=mons.length?mons.reduce((a,T)=>a+(T.el!=='無'?(d.res[T.el]||0):0),0)/mons.length:0;
  const mEhp=d.maxhp*(1+d.def/defK(avgLv))/Math.max(.2,d.taken)/Math.max(.15,hitM)/Math.max(.2,gapA)/Math.max(.25,1-resAvg)*(1+(d.block||0)*.55+(d.life||0)*1.5+(d.healP||0)*.35);
  const fw=FORM_W[clamp(formSlot(x),0,FORM_W.length-1)]||10;
  ehp+=mEhp*fw;wSum+=fw;
 }
 const dH=der(),atkSks=Object.keys(S.skills).filter(k=>S.skills[k]>0&&SK[k]&&isAtk(SK[k])&&skOK(SK[k],S));
 const avgSp=atkSks.length?atkSks.reduce((a,k)=>a+spCost(S,SK[k],S.skills[k]),0)/atkSks.length:10;
 if(supAura())dps*=1+SUPA.dmg;
 return{dps:Math.max(1,dps),ehp:Math.max(1,ehp/Math.max(1,wSum)),spRatio:dH.maxsp/Math.max(5,avgSp),blv:S.blv,n};
}

// ── 3. 在線實測快照（Online Telemetry Snapshot） ──
function snapReset(){if(A)A.snapAcc=null}
function _snapEnsure(){
 if(!S||!A||Q||A.tw||!S.running||inCity())return null;
 const mapId=S.map,h=offCfgHash(mapId,false);
 if(A.snapAcc&&(A.snapAcc.map!==mapId||A.snapAcc.hash!==h))snapFlush();
 if(!A.snapAcc){
  A.snapAcc={map:mapId,hash:h,t:0,ft:0,km:{},pu:{},dth:0,mcSh:{},mcN:0,
   st0:{d:S.st.dmg,p:S.st.pdmg,c:S.st.ct,w:_snapWhoCopy()}};
 }
 return A.snapAcc;
}
function _snapWhoCopy(){
 const out={};for(const id in S.st.who||{}){const w=S.st.who[id];out[id]={t:w.t,tk:w.tk,dn:w.dn,k:w.k,ht:w.ht,ms:w.ms,cr:w.cr}}
 return out;
}
function snapTick(dt,ph){
 if(over())return;   // 超重時的紀錄不能代表平常的速度
 const acc=_snapEnsure();if(!acc)return;
 acc.t+=dt;if(ph==='fight')acc.ft+=dt;
 if(acc.t>=OFF_SNAP_FLUSH)snapFlush();
}
function snapOnKill(m,be,je,es){
 if(over())return;
 const acc=_snapEnsure();if(!acc||!m||m.kind==='boss'||m.tw)return;
 const kk=m.id+'|'+(m.kind||'')+'|'+(m.var||'');
 acc.km[kk]=(acc.km[kk]||0)+1;
 if(!S.pt&&m.n>1&&es&&es.sh){
  acc.mcN++;acc.mcSh.me=(acc.mcSh.me||0)+es.sh('me');
  for(const c of S.party)if(m.who&&m.who.includes(c.id))acc.mcSh[c.id]=(acc.mcSh[c.id]||0)+es.sh(c.id);
 }
}
function snapOnPot(k,n=1){
 if(over())return;
 const acc=_snapEnsure();if(!acc)return;
 acc.pu[k]=(acc.pu[k]||0)+n;
}
function snapOnDeath(){
 if(over())return;
 const acc=_snapEnsure();if(!acc)return;
 acc.dth++;
}
function _saveSnap(mapId,entry){
 S.snap=S.snap||{};
 entry.u=Date.now();
 S.snap[mapId]=entry;
 const ks=Object.keys(S.snap);
 if(ks.length>OFF_SNAP_MAX){
  ks.sort((a,b)=>(S.snap[a].u||0)-(S.snap[b].u||0));
  for(let i=0;i<ks.length-OFF_SNAP_MAX;i++)delete S.snap[ks[i]];
 }
}
function snapFlush(){
 if(!S||!A||!A.snapAcc)return;
 const acc=A.snapAcc;A.snapAcc=null;
 if(acc.t<10||!MAPS[acc.map]||MAPS[acc.map].town)return;
 const curPwr=offPower(acc.map);
 const whoR={d:Math.max(0,S.st.dmg-acc.st0.d)/acc.t,p:Math.max(0,S.st.pdmg-acc.st0.p)/acc.t,c:Math.max(0,S.st.ct-acc.st0.c)/acc.t,w:{}};
 for(const id in S.st.who||{}){
  const w=S.st.who[id],b=acc.st0.w[id]||{t:0,tk:0,dn:0,k:0,ht:0,ms:0,cr:0};
  whoR.w[id]={t:Math.max(0,w.t-b.t)/acc.t,tk:Math.max(0,w.tk-b.tk)/acc.t,dn:Math.max(0,w.dn-b.dn)/acc.t,k:Math.max(0,w.k-b.k)/acc.t,ht:Math.max(0,w.ht-b.ht)/acc.t,ms:Math.max(0,w.ms-b.ms)/acc.t,cr:Math.max(0,w.cr-b.cr)/acc.t};
 }
 const kmR={};for(const k in acc.km)kmR[k]=acc.km[k]/acc.t;
 const puR={};for(const k in acc.pu)puR[k]=acc.pu[k]/acc.t;
 const mcSh={};if(acc.mcN>0)for(const id in acc.mcSh)mcSh[id]=acc.mcSh[id]/acc.mcN;
 const dthR=acc.dth/acc.t,ff=clamp(acc.ft/acc.t,.15,.95);
 S.snap=S.snap||{};
 const old=S.snap[acc.map];
 // 剛換過設定、這份紀錄還太短時，先留著上一份夠長的實測紀錄，離線結算用它換算
 const base=old&&old.src==='live'?(old.t>=OFF_SNAP_TRUST?{...old,base:undefined}:old.base):undefined,keepB=t=>t<OFF_SNAP_TRUST&&base?{base}:{};
 // 同配置指紋且來源為 live 時，用 EMA 滑動平均合併（有效視窗上限 600 秒）
 if(old&&old.hash===acc.hash&&old.src==='live'&&!old.dry){
  const wOld=Math.min(OFF_SNAP_WINDOW-acc.t,old.t),wNew=acc.t,tot=Math.max(1,wOld+wNew);
  const blend=(a,b)=>(a*wOld+b*wNew)/tot;
  const bMap=(m1,m2)=>{const o={},ks=new Set([...Object.keys(m1||{}),...Object.keys(m2||{})]);for(const k of ks)o[k]=blend(m1[k]||0,m2[k]||0);return o};
  const bWho={d:blend(old.who?.d||0,whoR.d),p:blend(old.who?.p||0,whoR.p),c:blend(old.who?.c||0,whoR.c),w:{}};
  const wks=new Set([...Object.keys(old.who?.w||{}),...Object.keys(whoR.w)]);
  for(const id of wks){const a=(old.who?.w||{})[id]||{},b=whoR.w[id]||{};bWho.w[id]={};for(const f of['t','tk','dn','k','ht','ms','cr'])bWho.w[id][f]=blend(a[f]||0,b[f]||0)}
  _saveSnap(acc.map,{
   hash:acc.hash,dry:false,src:'live',t:Math.min(OFF_SNAP_WINDOW,old.t+acc.t),
   blv:S.blv,reb:S.reb||0,pwr:curPwr,ff:blend(old.ff||.65,ff),
   km:bMap(old.km,kmR),pu:bMap(old.pu,puR),dth:blend(old.dth||0,dthR),
   mcSh:acc.mcN>0?bMap(old.mcSh,mcSh):(old.mcSh||{}),who:bWho,...keepB(old.t+acc.t)
  });
 }else{
  _saveSnap(acc.map,{
   hash:acc.hash,dry:false,src:'live',t:acc.t,
   blv:S.blv,reb:S.reb||0,pwr:curPwr,ff,km:kmR,pu:puR,dth:dthR,mcSh,who:whoR,...keepB(acc.t)
  });
 }
}

// ── 4. 輕量 1D 無地圖模擬器（Fallback 引擎：不生成 120×80 地圖、不跑 BFS、共用真實戰鬥規則） ──
const _W1D_CACHE={};
function _world1D(mapId){
 if(_W1D_CACHE[mapId])return _W1D_CACHE[mapId];
 const w=48,h=1,T=new Uint8Array(w),R_=new Uint8Array(w).fill(1);
 const spots=[];for(let x=0;x<w;x++)spots.push([x,0]);
 return _W1D_CACHE[mapId]={id:mapId,w,h,T,R:R_,spots,areas:[],portals:[],camp:[0,0],lair:null,th:THEME[mapId]||{}};
}
function _cloneStateFor1D(mapId,dry){
 const party=(S.party||[]).map(c=>c.mc?{
  ...c,stats:{...c.stats},skills:{...c.skills},eq:{...c.eq},buffs:{},ail:null,dead:false,rt:0
 }:{...c,buffs:{},ail:null,dead:false,rt:0});
 const inv={...S.inv};
 if(dry){
  for(const k in inv)if(ITEMS[k]&&ITEMS[k].buy&&supRestock(k))delete inv[k];
 }else{
  const city=svcCity();
  for(const r of S.set.sup)if(supOn(r.k)&&supSold(r.k,city)&&supRestock(r.k))inv[r.k]=Math.max(inv[r.k]||0,r.to);
 }
 const simS={
  ...S,stats:{...S.stats},skills:{...S.skills},eq:{...S.eq},inv,
  stor:{...S.stor},codex:{...S.codex},cards:{...S.cards},newIt:{},lock:{...S.lock},
  set:{...S.set,agStat:'off',agSkill:'off',agEquip:false,agRef:0},
  buffs:{},pbuffs:{},ibuf:{...S.ibuf},ail:null,bexp:0,jexp:0,
  party,mcs:party.filter(c=>c.mc),bbk:null,
  st:newSt(),run:null,mst:{},bossT:{},bossH:{},
  map:mapId,hunt:mapId,px:0,py:0,running:true,sitIdle:false,
  zeny:dry?0:Math.max(S.zeny,1e9)
 };
 const simA={
  ph:'idle',t:0,regT:0,potCD:0,mon:null,mv:0,loot:[],lastMon:null,
  rt:{},thr:{},trail:[],walk:[],mons:[],npcs:[],pk:[],W:_world1D(mapId),
  runD:0,dT:[],cbN:0,cbT:-99,ctb:{}
 };
 return{simS,simA};
}
function _sim1DPickMob(mapId){
 const mp=MAPS[mapId],s=S.set,wl=S.wl[mapId]||[];
 const cand=mp.m.filter(id=>!wl.includes(id));
 const list=cand.length?cand:mp.m;
 if(!list.length)return null;
 const d=der();
 const ws=list.map(id=>{
  const T=MON[id];let w=1;
  if(s.tgt==='exp')w=Math.max(.2,mEXP(T.lv)*lvMul(T.lv));
  else if(s.tgt==='el')w=elm(d.el,T.el)**3;
  else if(s.tgt==='easy')w=1/Math.max(1,mHP(T.lv));
  if(s.pri[id])w*=4;
  return Math.max(.05,w);
 });
 let r=Math.random()*ws.reduce((a,b)=>a+b,0);
 for(let i=0;i<list.length;i++){r-=ws[i];if(r<=0)return list[i]}
 return list[list.length-1];
}
function _sim1DNewMob(id,x,allowElite){
 const T=MON[id],e={uid:++UID,id,x,y:0,hx:x,hy:0,kind:'normal',dead:false,rt:0};
 if(allowElite&&!S.set.noElite&&Math.random()<eliteP()){e.kind='elite';e.affix=pick(Object.keys(AFX))}
 e.var=S.set.noVar?null:rollVar(T.el);
 return e;
}
function _sim1DTickTimers(dt){
 S.gt+=dt;
 for(const x of allies()){
  const r=A.rt[aid(x)];let shExp=false;
  for(const k in x.buffs){x.buffs[k]-=dt;if(x.buffs[k]<=0){if(skHasSh(SK[k]))shExp=true;delete x.buffs[k]}}
  if(shExp&&r&&r.absorb>0&&!hasShBuff(x)){r.absorb=0;r.shId=null}
  if(r)for(const k in r.cd)r.cd[k]=Math.max(0,r.cd[k]-dt);
  if(x!==S&&x.dead){x.rt-=dt;if(x.rt<=0){x.dead=false;x.rt=0;const d=der(chOf(x));x.hp=d.maxhp*.5;x.sp=d.maxsp*.5}}
 }
 {let pShExp=false;for(const k in S.pbuffs){S.pbuffs[k].t-=dt;if(S.pbuffs[k].t<=0){if(skHasSh(SK[k]))pShExp=true;delete S.pbuffs[k]}}
  if(pShExp)for(const x of allies()){const r=A.rt[aid(x)];if(r&&r.absorb>0&&!hasShBuff(x)){r.absorb=0;r.shId=null}}}
 ailTick(dt);
}
// 解析跳過休息時間（0 迴圈）
function _sim1DRestTime(){
 const tGoal=restTo(S.set),tSp=restToS(S.set);let needT=0;
 const hasHealer=living().some(x=>{const ch=chOf(x);return(ch.skills.heal1||ch.skills.heal2||ch.skills.mass||ch.skills.rally)>0});
 for(const x of living()){
  const d=der(chOf(x));
  const hpRate=(1+d.maxhp*.015+d.b.vit*.2)/3*d.hpReg*(hasHealer?2.2:1); // 坐下每 2 秒 ×2 = 每秒 ×1
  const spRate=(1+d.maxsp*.03+d.b.int*.2+(chOf(x).cls==='mg'?d.b.dex*.12+d.b.luk*.22:0))/3*d.spReg;
  const hpGap=Math.max(0,d.maxhp*tGoal-x.hp);
  const spGap=restSP(x)?Math.max(0,Math.max(d.maxsp*tSp,skNeed(d,x))-x.sp):0;
  needT=Math.max(needT,hpGap/Math.max(.5,hpRate),spGap/Math.max(.5,spRate));
 }
 return clamp(needT,2,45);
}
// 1D 戰鬥迴圈（共用 decide / begin / execAct / monAtk / autoPot / castBuffs，步長 0.5s＋單步 der 快取，完全免 BFS）
function _sim1DFight(m,maxSec,dry){
 const s=S.set;
 let ft=0,fled=false,fleeToTown=false,dead=false;
 const dt=.5,_dMap=new Map(),prevPh=A.ph;
 const D={get:k=>{let v=_dMap.get(k);if(!v){const y=byId(k);v=der(chOf(y));_dMap.set(k,v)}return v}};
 A.ph='fight';
 try{
 while(ft<maxSec&&m.hp>0&&(S.hp>0||A.hd)){
  _dMap.clear();
  S.gt+=dt;ft+=dt;S.st.ct+=dt;
  for(const x of living())whoSt(x).t+=dt;
  regen(dt);
  for(const x of allies()){
   const r=A.rt[aid(x)];let shExp=false;
   for(const k in x.buffs){x.buffs[k]-=dt;if(x.buffs[k]<=0){if(skHasSh(SK[k]))shExp=true;delete x.buffs[k]}}
   if(shExp&&r&&r.absorb>0&&!hasShBuff(x)){r.absorb=0;r.shId=null}
   if(r)for(const k in r.cd)r.cd[k]-=dt;
   if(x!==S&&x.dead&&m.kind!=='boss'){x.rt-=dt;if(x.rt<=0){x.dead=false;x.rt=0;const d=D.get(x.id),rx=rt(x);rx.at=null;x.hp=d.maxhp*.5;x.sp=d.maxsp*.5}}
  }
  {let pShExp=false;for(const k in S.pbuffs){S.pbuffs[k].t-=dt;if(S.pbuffs[k].t<=0){if(skHasSh(SK[k]))pShExp=true;delete S.pbuffs[k]}}
   if(pShExp)for(const x of allies()){const r=A.rt[aid(x)];if(r&&r.absorb>0&&!hasShBuff(x)){r.absorb=0;r.shId=null}}}
  ailTick(dt);
  m.dist=Math.abs(m.x-S.px);m.los=true;
  if(!dry){
   autoPot(D.get('me')||der());
   for(const c of S.party)if(c.mc&&!c.dead)autoPot(D.get(c.id),c);
  }
  A.bfT=(A.bfT||0)+dt;
  if(A.bfT>=1.5){A.bfT=0;const w=living().filter(x=>{const sx=setOf(x),ch=chOf(x);return sx&&(sx.buffIn||sx.autoBuff&&(m.kind==='boss'||Object.keys(ch.skills).some(id=>ch.skills[id]>0&&skHasSh(SK[id])&&(SK[id].pbuff?living().some(y=>!rt(y).absorb):!rt(x).absorb))||Object.keys(sx.skA).some(id=>(SK[id].buff||SK[id].pbuff)&&skInA(sx.skA[id]))))});if(w.length)castBuffs(w,m)}
  // 1D 脫身判斷（沿用 lethalNext 與設定門檻）
  if(s.fleeHp||s.fleeOne||s.fleeT||squad().some(c=>c.mc&&!c.dead&&(c.set.fleeHp||c.set.fleeOne))){
   const dMe=D.get('me')||der();
   let trig=false,slow=false;
   for(const c of squad()){if(!c.mc||c.dead||(!c.set.fleeHp&&!c.set.fleeOne))continue;const e=D.get(c.id);if((c.set.fleeHp&&c.hp/e.maxhp*100<c.set.fleeHp)||(c.set.fleeOne&&fleeOneOK(m)&&lethalNext(dt,m,e,c))){trig=true;break}}
   if(!trig){
    const lo=s.fleeHp&&S.hp/dMe.maxhp*100<s.fleeHp,one=!lo&&s.fleeOne&&fleeOneOK(m)&&lethalNext(dt,m,dMe);
    slow=!lo&&!one&&s.fleeT&&m.kind!=='boss'&&ft>s.fleeT;
    if(lo||one)trig=true;
   }
   if(trig||slow){
    fled=true;
    if(trig){
     const f=s.fleeBy;
     if(f==='town'||!(f!=='card'&&useEcho()||f!=='echo'&&!dry&&useGust('',true)))fleeToTown=true;
    }
    break;
   }
  }
  if(m.taunt){m.taunt.t-=dt;if(m.taunt.t<=0)m.taunt=null}
  mTickDeb(m,dt);
  let want=false;
  for(const x of living()){
   const ch=chOf(x),d=D.get(aid(x)),r=rt(x);
   let bud=dt,gd=0;
   while(bud>1e-6&&m.hp>0&&gd++<40){
    const t=mcTarget(x,m);
    if(r.cast){const u=Math.min(bud,r.cast.t);r.cast.t-=u;bud-=u;if(r.cast.t<=1e-6){const ac=r.cast.ac;r.cast=null;execAct(x,ch,d,ac,t,D);r.act=Math.max(.6,d.aspd*.6)}}
    else if(r.act>1e-6){const u=Math.min(bud,r.act);r.act-=u;bud-=u}
    else{
     const od=t.dist;if(x.mc){const p=mcAt(x);t.dist=Math.abs(p[0]-t.x);t.los=true}
     const ac=decide(x,ch,d,t,D),far=ac.range<99&&ac.range<t.dist;t.dist=od;
     if(far){
      if(!x.mc){want=true;break}
      const u=Math.min(bud,MC_STEP-(r.mvA||0));r.mvA=(r.mvA||0)+u;bud-=u;
      if(r.mvA>=MC_STEP-1e-9){r.mvA=0;const p=mcAt(x);const nx=p[0]<t.x?p[0]+1:p[0]-1;r.at=[nx,0]}
      continue;
     }
     begin(x,ch,d,ac,t,D);
    }
    if(t!==m&&t.hp<=0&&!t.dead){_sim1DKillSub(t);rt(x).side=null}
   }
   if(m.hp<=0)break;
  }
  if(m.hp>0&&want&&S.hp>0){
   A.mv+=dt;const stp=.3*(1-(D.get('me').rush||0));
   while(A.mv>=stp&&m.dist>1){A.mv-=stp;m.x=Math.max(1,m.x-1);m.dist=Math.abs(m.x-S.px)}
  }else A.mv=0;
  // 1D 風箏後撤（kite）
  if(m.hp>0){for(const x of living()){const dx=D.get(aid(x)),r=rt(x);if(!dx||!dx.kite)continue;if(living().length>1&&formSlot(x)===0)continue;const p=mcAt(x),ds=Math.abs(p[0]-m.x);if(ds<=1){r.kT=(r.kT??dx.kite)-dt;if(r.kT<=0){r.kT=dx.kite;if(x===S){m.x=Math.min(12,m.x+2);m.dist=m.x}else r.at=[Math.max(0,p[0]-2),0]}}else r.kT=Math.min(r.kT??dx.kite,1)}}
  // 主目標怪物行動
  const tg=target(m),tp=mcAt(tg),nr=()=>Math.abs(m.x-tp[0])<=1;
  if(m.hp>0&&m.angry){
   if(!nr()){if(!m.chg)m.mAcc+=dt;while(m.mAcc>=m.spd&&!nr()){m.mAcc-=m.spd;m.x+=tp[0]<m.x?-1:1;m.dist=Math.abs(m.x-S.px)}}
   else if(!m.chg){
    const sw=mDeb(m,'slow'),sl=(sw?1-(m.kind==='boss'?Math.min(.35,sw*.5):sw):1)*(m.bbuf&&m.bbuf.aspd?1+m.bbuf.aspd:1);
    m.atkT-=dt*sl;if(m.atkT<=0){m.atkT=Math.max(.05,m.atkT+m.aspd);monAtk(m,target(m))}
    if(m.kind==='boss'){const bm=bossMech(m.id);m.skT-=dt;if(m.skT<=0){m.skT=m.rage&&bm&&bm.skR?bm.skR:BOSS.sk;m.atkT+=1.4;bossReact(m);bossCastSk(m,null,m.hp<m.max*RO.ph2&&(m.altN=!m.altN)?bossAlt(m.id):null)}
     if(m.rage){m.rT=(m.rT??BOSS.crush)-dt;if(m.rT<=0){m.rT=BOSS.crush;m.atkT+=1.1;bossReact(m);const t2=target(m);if(t2&&alive(t2))monAtk(m,t2,'crush')}}}
    if(m.kind==='elite'){m.cT-=dt*sl;if(m.cT<=0){m.chg=CHG_WIND;const t2=target(m),dT=t2&&alive(t2)?D.get(aid(t2)):null;if(dT&&dT.kite){if(t2===S){m.x=Math.min(12,m.x+2);m.dist=m.x}else rt(t2).at=[Math.max(0,mcAt(t2)[0]-2),0];rt(t2).kT=dT.kite}}}
   }
  }
  if(m.hp>0&&m.chg){m.chg-=dt;if(m.chg<=0){m.chg=0;m.cT=rnd(8,11);const t2=target(m),p=mcAt(t2);if(Math.abs(m.x-p[0])<=1&&t2&&alive(t2))monAtk(m,t2,'charge')}}
  // 1D 群怪行動
  if(S.hp>0&&A.pk&&A.pk.length&&m.kind!=='boss'){
   for(const e of A.pk){
    if(e.dead||e.hp<=0||e===m)continue;
    if(e.iniT>0)e.iniT-=dt;if(e.taunt){e.taunt.t-=dt;if(e.taunt.t<=0)e.taunt=null}
    mTickDeb(e,dt);const etg=target(e),ep=mcAt(etg);
    if(Math.abs(e.x-ep[0])>1){e.mAcc+=dt;while(e.mAcc>=e.spd&&Math.abs(e.x-ep[0])>1){e.mAcc-=e.spd;e.x+=ep[0]<e.x?-1:1}}
    else{const sl=1-mDeb(e,'slow');e.atkT-=dt*sl;if(e.atkT<=0){e.atkT=Math.max(.05,e.atkT+e.aspd);monAtk(e,etg)}}
    if(e.hp<=0&&!e.dead)_sim1DKillSub(e);
    if(S.hp<=0)break;
   }
   A.pk=A.pk.filter(e=>!e.dead&&e.hp>0);
  }
  // 首領特殊機制（狂暴／護盾／再生）
  if(m.kind==='boss'&&m.hp>0){
   if(m.bbuf){m.bbuf.t-=dt;if(m.bbuf.t<=0)m.bbuf=null}
   m.ft=(m.ft||0)+dt;
   const bm=bossMech(m.id),lim=bossEnrageAt(m.id),stp=bm?bm.step:30;
   const lv=m.ft>=lim?F((m.ft-lim)/stp)+1:0;
   if(lv>(m.fl||0)){m.fl=lv;m.atkM*=bm?bm.atkX:1.3;m.aoeM=(m.aoeM||1)*(bm?bm.aoeX:1)}
   if(bm&&bm.shHp){
    if(m.bsh>0){m.bshT-=dt;if(m.bshT<=0){m.bsh=0;m.bshT=0;for(const y of living()){if(m.hp<=0)break;monAtk(m,y,'burst')}}}
    else{m.bshCd=(m.bshCd??bm.shCd)-dt;if(m.bshCd<=0){m.bshCd=bm.shCd;m.bsh=R(m.max*bm.shHp);m.bshT=bm.shDur}}
   }
   if(m.rage&&bm&&bm.regIv){m.regT=(m.regT||0)+dt;if(m.regT>=bm.regIv){m.regT-=bm.regIv;const rec=Math.min(m.max-m.hp,R(m.max*bm.regHp));if(rec>0)m.hp+=rec}}
   if(!m.rage&&m.hp<m.max*.3){m.rage=true;m.atkM*=BOSS.rage;m.aspd*=.8;m.rT=4;m.regT=0}
  }
  if(S.hp<=0&&!A.hd&&m.kind==='boss'&&living().length)heroFall(m);
  if(S.hp<=0&&!(A.hd&&living().length)){dead=true;break}
  if(m.hp<=0){_sim1DKillSub(m);break}
 }
 }finally{A.ph=prevPh}
 return{ft,fled,fleeToTown,dead,killed:m.hp<=0&&!dead};
}
function _sim1DKillSub(e){
 if(e.dead)return;
 e.dead=true;
 const kk=e.id+'|'+(e.kind||'')+'|'+(e.var||'');
 if(Q){
  Q.k++;Q.km[kk]=(Q.km[kk]||0)+1;
  if(!S.pt&&e.n>1){const es=expShare(e);Q._mcN=(Q._mcN||0)+1;Q._mcSh=Q._mcSh||{};Q._mcSh.me=(Q._mcSh.me||0)+es.sh('me');for(const c of S.party)if(e.who&&e.who.includes(c.id))Q._mcSh[c.id]=(Q._mcSh[c.id]||0)+es.sh(c.id)}
 }
 combo(1);
}
// 執行一次輕量 1D 無地圖模擬，回傳純 RateProfile 快照（絕不改動真實 S / A）
function sim1D(mapId,dry=false){
 const origS=S,origA=A,origQ=Q;
 const hash=offCfgHash(mapId,dry),pwr=offPower(mapId),blv0=S.blv,reb0=S.reb||0;
 const mp=MAPS[mapId];
 if(!mp||mp.town||!mp.m.length)return null;
 const{simS,simA}=_cloneStateFor1D(mapId,dry);
 S=simS;A=simA;Q={k:0,e:0,bs:0,b:0,j:0,km:{},pu:{},it:{},bu:{},dth:0,cd:0,_mcSh:{},_mcN:0};
 derClearCache();
 try{
  healParty();
  const s=S.set,wl=S.wl[mapId]||[];
  const eligRatio=Math.max(.15,mp.m.filter(id=>!wl.includes(id)).length/Math.max(1,mp.m.length));
  const densMul=mft(mapId).dens||1;
  const estMobs=Math.max(4,Math.round(5200/MON_DENS*densMul*eligRatio));
  const baseDist=clamp(Math.sqrt(5200/estMobs)*.62*(s.tgt==='elite'?1.35:s.tgt==='dense'?1.15:1),2.5,14);
  const agFrac=mp.m.filter(id=>MON[id]&&MON[id].ag).length/Math.max(1,mp.m.length);
  const openRng=s.skOnly?Math.max(CLS[S.cls].range,...skAtkRules(S).map(r=>SK[r.id].range||1)):CLS[S.cls].range;
  let totT=0,fightT=0,dth=0,sinceTown=0;
  const maxKills=24,minT=45,maxT=120;
  for(let iter=0;iter<120&&(totT<maxT)&&!(Q.k>=maxKills&&totT>=minT)&&dth<4;iter++){
   if(totT>=40&&Q.k===0&&dth===0)break;
   // 檢查是否需要回城補給（估算每 18 隻或藥水偏低時回城一次）
   const needTown=!dry&&s.autoSell&&s.tidy&&(sinceTown>=18||(s.supBack&&s.sup.some(r=>supGo(r)&&(S.inv[r.k]||0)<r.lo)));
   if(needTown){
    sinceTown=0;const tt=4.5;totT+=tt;_sim1DTickTimers(tt);
    const city=svcCity();for(const r of s.sup)if(supOn(r.k)&&supSold(r.k,city)&&supRestock(r.k))S.inv[r.k]=Math.max(S.inv[r.k]||0,r.to);
    healParty();
   }
   // 檢查是否需要坐下休息
   const needRest=living().some(x=>{const dx=der(chOf(x));return(restSP(x)&&x.sp/dx.maxsp*100<s.rest)||x.hp/dx.maxhp*100<s.restHp||(restSP(x)&&x.sp<skNeed(dx,x))});
   if(needRest){
    const rtSec=_sim1DRestTime();totT+=rtSec;_sim1DTickTimers(rtSec);
    const tGoal=restTo(s),tSp=restToS(s);
    for(const x of living()){const dx=der(chOf(x));x.hp=Math.max(x.hp,dx.maxhp*tGoal);x.sp=Math.max(x.sp,dx.maxsp*tSp)}
   }
   // 找下一隻怪：估算走動距離與時間
   let d0=baseDist*(.7+.6*Math.random());
   if(s.teleN>0&&d0>s.teleN&&!dry&&(S.inv.gust||0)>0){S.inv.gust--;Q.pu.gust=(Q.pu.gust||0)+1;d0=2.5+Math.random()*2}
   const walkD=Math.max(0,d0-openRng),walkT=walkD*.3*(1-(der().rush||0))+.22;
   totT+=walkT;_sim1DTickTimers(walkT);
   const mid=_sim1DPickMob(mapId);if(!mid)break;
   const startX=clamp(Math.round(Math.min(d0,openRng)),1,10);
   const m=_sim1DNewMob(mid,startX,true);
   // 依地圖密集度、主動怪比例與找怪模式生成周圍魔物；只有主動怪會直接圍攻，非主動怪要被範圍技波及或打到才會加入
   const pkCap=pkMax(),pkProb=clamp((densMul>1?.48:.22)+agFrac*.25+(s.tgt==='dense'?.25:0),0,.85);
   const extraN=pkCap>0&&Math.random()<pkProb?1+F(Math.random()*Math.min(pkCap,densMul>1?3:2)):0;
   const near=[],pack=[];
   for(let j=0;j<extraN;j++){
    const pid=_sim1DPickMob(mapId)||mid,pe=_sim1DNewMob(pid,startX+(j%2),false);
    near.push(pe);
    if(MON[pid]&&MON[pid].ag){
     prepMon(pe);Object.assign(pe,{angry:true,splashed:true,mAcc:0,atkT:rnd(.2,1),taunt:null,chg:0,cT:9,ini:softTarget(pe),iniT:4});
     pack.push(pe);
    }
   }
   A.mons=[m,...near];A.pk=[...pack];A.mon=m;A.thr={};A.mv=0;A.bfT=9;
   for(const c of squad()){const r=rt(c);r.at=null;r.side=null;r.mvA=0}
   if(s.autoBuff)castBuffs(living().filter(x=>(setOf(x)||s).autoBuff));
   Object.assign(m,{ft:0,fl:0,aoeM:1,bbuf:null,mAcc:0,atkT:MOB_HIT,skT:8,rT:BOSS.crush,regT:0,bsh:0,bshT:0,bshCd:16,taunt:null,debs:{},angry:true,chg:0,cT:m.kind==='elite'?rnd(...RO.chg):0,rage:false,splashed:false,opened:false,skN:null,dist:startX,los:true});
   prepMon(m);clearCasts(true);
   // 戰鬥迴圈（若還有剩餘群怪接著打完）
   const res=_sim1DFight(m,90,dry);
   totT+=res.ft;fightT+=res.ft;
   if(res.dead){
    dth++;A.pk=[];A.mons=[];
    const deadT=s.autoReturn?20:60;totT+=deadT;_sim1DTickTimers(deadT);healParty();
    if(!s.autoReturn)break;
   }else if(res.fled){
    A.pk=[];A.mons=[];
    const fT=res.fleeToTown?(FLEE_REST+4):_sim1DRestTime();
    totT+=fT;_sim1DTickTimers(fT);
    if(res.fleeToTown)healParty();
    else{const tG=restTo(s),tSp=restToS(s);for(const x of living()){const dx=der(chOf(x));x.hp=Math.max(x.hp,dx.maxhp*tG);x.sp=Math.max(x.sp,dx.maxsp*tSp)}}
   }else{
    sinceTown++;
    // 清理圍上來的剩餘群怪
    let pkGuard=0;
    while(A.pk.length&&S.hp>0&&pkGuard++<6){
     const nx=A.pk.shift();if(nx.dead||nx.hp<=0)continue;
     A.mon=nx;A.thr={};nx.dist=Math.abs(nx.x-S.px);nx.los=true;
     const r2=_sim1DFight(nx,60,dry);totT+=r2.ft;fightT+=r2.ft;
     if(r2.dead){dth++;A.pk=[];const deadT=s.autoReturn?20:60;totT+=deadT;_sim1DTickTimers(deadT);healParty();break}
     if(r2.fled){A.pk=[];const fT=r2.fleeToTown?(FLEE_REST+4):_sim1DRestTime();totT+=fT;_sim1DTickTimers(fT);if(r2.fleeToTown)healParty();break}
     sinceTown++;
    }
    totT+=.2; // 撿取停頓
   }
  }
  const T_=Math.max(1,totT);
  const kmById={};for(const k in Q.km){const id=k.split('|')[0];kmById[id]=(kmById[id]||0)+Q.km[k]/T_}
  const pE=s.noElite?0:Math.min(.45,eliteP()*(s.tgt==='elite'?2.2:1)),pV=s.noVar?0:VAR_P;
  const kmR={};
  for(const id in kmById){
   const r=kmById[id],T=MON[id];if(!T)continue;
   const pool=ELS.filter(e=>e!==T.el),holy=pool.filter(e=>e==='聖'||e==='暗'),basic=pool.filter(e=>!holy.includes(e));
   const vE=pV>0?[[basic,.8],[holy,.2]].flatMap(([a,w])=>a.map(e=>[e,w/a.length])):null;
   const add=(k,v)=>{if(v>0)kmR[k]=(kmR[k]||0)+v};
   for(const[kind,kp]of[['normal',1-pE],['elite',pE]]){
    if(kp<=0)continue;
    add(`${id}|${kind}|`,r*kp*(1-pV));
    if(vE)for(const[el,ep]of vE)add(`${id}|${kind}|${el}`,r*kp*pV*ep);
   }
  }
  const puR={};for(const k in Q.pu)puR[k]=Q.pu[k]/T_;
  const mcSh={};if(Q._mcN>0)for(const id in Q._mcSh)mcSh[id]=Q._mcSh[id]/Q._mcN;
  const whoR={d:S.st.dmg/T_,p:S.st.pdmg/T_,c:S.st.ct/T_,w:{}};
  for(const id in S.st.who){const w=S.st.who[id];whoR.w[id]={t:w.t/T_,tk:w.tk/T_,dn:w.dn/T_,k:w.k/T_,ht:w.ht/T_,ms:w.ms/T_,cr:w.cr/T_}}
  return{hash,dry,src:'sim1d',t:T_,blv:blv0,reb:reb0,pwr,ff:clamp(fightT/T_,.15,.95),km:kmR,pu:puR,dth:dth/T_,mcSh,who:whoR};
 }finally{
  S=origS;A=origA;Q=origQ;derClearCache();
 }
}

// 1D 首領單挑校準（無 2D 地圖，跑 2–3 場估算勝率、耗時與藥水消耗；前 2 場全勝或全敗提前結束）
function simBoss1D(mapId,trials=3){
 const mp=MAPS[mapId];if(!mp||!mp.boss||!MON[mp.boss])return{w:0,l:1,wr:0,avgT:180,pu:{}};
 const origS=S,origA=A,origQ=Q;
 const bhHash=offBossHash(mapId);
 let wins=0,losses=0,totT=0,ran=0,died=0;const puTot={};
 try{
  for(let i=0;i<trials;i++){
   ran++;
   const{simS,simA}=_cloneStateFor1D(mapId,false);
   S=simS;A=simA;Q={k:0,e:0,bs:0,b:0,j:0,km:{},pu:{},it:{},bu:{},dth:0,cd:0};
   derClearCache();
   if(S.set.bossB!=null&&S.set.bossB>=0)bossSwap();
   healParty();
   const b={uid:++UID,id:mp.boss,x:2,y:0,hx:2,hy:0,kind:'boss',dead:false,rt:0,
    ft:0,fl:0,aoeM:1,bbuf:null,mAcc:0,atkT:1,skT:BOSS.sk,rT:BOSS.crush,regT:0,bsh:0,bshT:0,bshCd:16,taunt:null,debs:{},angry:true,chg:0,cT:0,rage:false,splashed:false,opened:false,skN:null,dist:2,los:true};
   prepMon(b);A.mons=[b];A.pk=[];A.mon=b;A.thr={};A.mv=0;A.bfT=9;
   if(S.set.autoBuff)castBuffs(living().filter(x=>(setOf(x)||S.set).autoBuff),b);
   const res=_sim1DFight(b,300,false);
   totT+=res.ft+6;
   if(res.killed)wins++;else{losses++;if(res.dead)died++}
   for(const k in Q.pu)puTot[k]=(puTot[k]||0)+Q.pu[k];
   // 前 2 場若已 2-0 或 0-2 結果明確，不必再跑第 3 場
   if(ran>=2&&(wins===0||losses===0))break;
  }
 }finally{
  S=origS;A=origA;Q=origQ;derClearCache();
 }
 const puAvg={};for(const k in puTot)puAvg[k]=puTot[k]/ran;
 const rec={w:wins,l:losses,d:died,lv:S.blv,h:bhHash,avgT:totT/ran,pu:puAvg};
 S.bossH=S.bossH||{};S.bossH[mapId]=rec;
 return rec;
}

// ── 5. 快照選擇與戰力比值縮放 ──
// 這張獵場可用的線上實測紀錄：設定、等級或裝備後來變了也照用，再依戰力換算（不必重跑模擬，伺服器成本接近零）
function _liveSnap(mapId){const v=(S.snap||{})[mapId];if(!v||v.src!=='live')return null;const o=v.t>=OFF_SNAP_TRUST?v:v.base;return o&&Object.keys(o.km||{}).length?o:null}
// 紀錄裡的擊殺換成現在的設定：不打的魔物拿掉，次數分給其他魔物；避開菁英／變種時改算一般魔物。沒有剩下可打的就回傳 null
function _fitKm(km,mapId){const mp=MAPS[mapId],wl=S.wl[mapId]||[],out={};let all=0,left=0;
 for(const k in km){const[id,kind,vr]=k.split('|');all+=km[k];if(!mp.m.includes(id)||wl.includes(id))continue;left+=km[k];
  const nk=`${id}|${S.set.noElite&&kind==='elite'?'normal':kind}|${S.set.noVar?'':vr}`;out[nk]=(out[nk]||0)+km[k]}
 if(!(left>0))return null;for(const k in out)out[k]*=all/left;return out}
// 完全沒有實測紀錄的獵場：跑 3 次簡化模擬取平均，壓低單次的運氣成分；結果會記下來，之後不再重跑
function _sim1DAvg(mapId,dry){const a=[];for(let i=0;i<3;i++){const r=sim1D(mapId,dry);if(r)a.push(r)}if(!a.length)return null;
 const n=a.length,avg=ms=>{const o={};for(const m of ms)for(const k in m||{})o[k]=(o[k]||0)+m[k]/n;return o},b=a.reduce((x,y)=>Object.keys(y.km).length>Object.keys(x.km).length?y:x);
 return{...b,km:avg(a.map(r=>r.km)),pu:avg(a.map(r=>r.pu)),dth:a.reduce((z,r)=>z+r.dth/n,0),ff:a.reduce((z,r)=>z+r.ff/n,0)}}
function _getRateProfile(mapId,dry,localCache){
 const hash=offCfgHash(mapId,dry),curPwr=offPower(mapId),ck=mapId+'|'+hash;
 let needSim=false,noPot=false,snap=null,km0=null;
 // 1. 線上實測紀錄（沒有藥水時擊殺速度差不多，只是不再用藥水、比較容易倒下）
 const live=_liveSnap(mapId);if(live&&(km0=_fitKm(live.km,mapId))){snap=live;noPot=dry}
 // 2. 之前跑過的簡化模擬
 if(!snap){snap=localCache[ck];if(!snap&&!dry){const v=(S.snap||{})[mapId];if(v&&v.src==='sim1d'&&v.hash===hash)snap=v}}
 // 3. 都沒有才跑模擬
 if(!snap){needSim=true;snap=_sim1DAvg(mapId,dry);if(snap){localCache[ck]=snap;if(!dry&&!((S.snap||{})[mapId]||{}).km)_saveSnap(mapId,snap);else if(!dry&&S.snap[mapId].src==='sim1d')_saveSnap(mapId,snap)}}
 if(!snap)return{km:{},pu:{},dth:0,mcSh:{},who:{d:0,p:0,c:0,w:{}},ff:.5,src:'empty',recal:false};
 km0=km0||snap.km;
 // 戰力換算：攻擊與坦度一起看（越強休息越少）。次方是用 120 組「職業 × 獵場 × 等級」的線上實測校正出來的
 const rDps=clamp(curPwr.dps/Math.max(1e-6,snap.pwr?.dps||curPwr.dps),.35,4.0);
 const rEhp=clamp(curPwr.ehp/Math.max(1e-6,snap.pwr?.ehp||curPwr.ehp),.35,2.0);
 const ff=clamp(snap.ff||.65,.15,.95),tot0=Object.values(km0).reduce((a,b)=>a+b,0);
 // 紀錄裡只倒下過一次，可能只是剛好：把時間拉長來算，免得被當成常倒下而提早停手
 const dthT=snap.src==='live'?snap.t:snap.t*3,dth0=(snap.dth||0)*dthT<1.5?(snap.dth||0)*dthT/(dthT+900):snap.dth;
 let kScale=clamp(rDps**OFF_K_DPS*rEhp**OFF_K_EHP,.2,5);
 if(tot0>0)kScale=Math.min(kScale,Math.max(1,OFF_KPS[S.adv?2:(mft(mapId).dens||1)>1?1:0]/tot0));   // 走路與撿東西也要時間，擊殺速度有上限：一轉前（一般獵場、群聚獵場）、二轉後，依實測
 const potScale=clamp(kScale/Math.sqrt(rEhp),.2,2.5);
 const dthScale=clamp(1/(rEhp*Math.sqrt(rDps)),.05,4.0);
 const km={};for(const k in km0)km[k]=km0[k]*kScale;
 const pu={};for(const k in snap.pu)if(!noPot||!(ITEMS[k]&&ITEMS[k].buy))pu[k]=snap.pu[k]*potScale;
 return{km,pu,dth:dth0*dthScale*(noPot?1.3:1),mcSh:snap.mcSh||{},who:snap.who||{d:0,p:0,c:0,w:{}},ff,src:snap.src,recal:needSim};
}

// ── 6. 裝備延遲抽詞條（Lazy Equipment Rolling）與理論上限自動換裝判斷 ──
const _MAX_EQ_CACHE=new Map();
function _maxEqPreview(baseId,q,cls){
 const ck=`${baseId}|${q}|${cls}`;
 if(_MAX_EQ_CACHE.has(ck))return _MAX_EQ_CACHE.get(ck);
 const it=ITEMS[baseId];if(!it||it.t!=='eq')return baseId;
 if(q<=0){_MAX_EQ_CACHE.set(ck,baseId);return baseId}
 const ro=QR[q][1];
 const pref=prefAff(it,cls,q).map(([c])=>c+affMax(c,it));
 const k=baseId+'~'+q+String(ro).padStart(3,'0')+(pref.length?':'+pref.join('.'):'');
 if(_MAX_EQ_CACHE.size>1000)_MAX_EQ_CACHE.clear();
 _MAX_EQ_CACHE.set(ck,k);return k;
}
function _fastEqGain(ch,k,baseSc){
 const it=IT(k);if(!it||it.t!=='eq')return 0;if(it.cls&&it.cls!==ch.cls)return-1;
 const g=s=>{const eq={...ch.eq};eq[s]=k;if(it.slot==='weapon'&&it.hd===2)eq.lh=null;if(it.slot==='shield'&&two(ch.eq.rh))return-1;
  return(gearScore({...ch,eq})-baseSc)*100};
 if(it.slot==='acc')return Math.max(ch.eq.acc1?g('acc1'):1,ch.eq.acc2?g('acc2'):1);
 return ch.eq[SLOT_OF[it.slot]]||ch.mc?g(SLOT_OF[it.slot]):1;
}
function _canQualUpgrade(baseId,q,buyers,upCache){
 const ck=baseId+'|'+q;
 if(upCache&&ck in upCache)return upCache[ck];
 const it=ITEMS[baseId];if(it&&it.t==='eq'&&sgOwners(baseId).length)return true;if(!it||it.t!=='eq'||!buyers.length)return false;
 let ok=false;
 for(const[ch,baseSc]of buyers){
  if(ch.blv+(S.set.upKeep?UP_AHEAD:0)<needLv(baseId)||(it.cls&&it.cls!==ch.cls))continue;
  const mxK=_maxEqPreview(baseId,q,ch.cls);
  if(_fastEqGain(ch,mxK,baseSc)>.5){ok=true;break}
 }
 if(upCache)upCache[ck]=ok;
 return ok;
}
function _eqQualityRule(baseId,q){
 const it=ITEMS[baseId];
 if(it.uniq)return'stor';
 const bo=S.irule[baseId];if(bo&&bo!=='auto'&&(bo!=='salv'||it.t==='eq'))return bo;
 const qr=q>=1?S.set.rules['q'+q]:null;
 if(qr&&qr!=='auto')return qr;
 if(q>=2&&S.set.afOn)return'af'; // 需要詞條篩選，必須實際 roll 詞條
 return S.set.rules['eq'+rarIdx(it.lv)]||'sell';
}
// 批次分解指定品質裝備（0 次 rollEq，完全數學無損）
function _batchSalvageQ(baseId,q,cnt,qOut){
 if(cnt<=0)return;
 led('salv',baseId,cnt);
 const got={};
 for(const m in SALV[q])got[m]=SALV[q][m]*cnt;
 if(q===3){const hm=oBinom(cnt,SALV_H);if(hm)got.hammer=(got.hammer||0)+hm}
 for(const m in got){
  if(S.stor[m]||storUsed()<storCap())S.stor[m]=(S.stor[m]||0)+got[m];
  else addItem(m,got[m]);
 }
 qOut.sv=(qOut.sv||0)+cnt;
 qOut.svG=qOut.svG||{};
 for(const m in got)qOut.svG[m]=(qOut.svG[m]||0)+got[m];
}
function _resolveDropsLazy(dropSpec,qOut){
 // dropSpec: { mats: {id: count}, eqs: [{id, src, n}] }
 const tidy=!!S.set.tidy,sf=S.set.storFull||'salv';
 const ova=S.set.ovAct,cap=der().cap*(ova==='take'?1:Math.min(OVW,S.set.pickPct/100)),wt0=wt(),lf0=qOut.left||0;   // 離線撿到設定的負重為止；選「照撿」才會撿到 100%，並從下一段起承受懲罰
 const toInv={}; // 需要實際進入行囊再整理／保留的物品
 // 1. 非裝備掉落（材料、卡片、淬火石、結晶、霸主之心等）
 for(const id in dropSpec.mats){
  const n=dropSpec.mats[id];if(n<=0)continue;
  toInv[id]=(toInv[id]||0)+n;
 }
 // 2. 裝備掉落：先依 (id, src) 合併總數，再用多項分布拆品質，能批次賣／拆的直接 O(1) 結算，不呼叫 rollEq()
 const buyers=[];
 const upK=!!S.set.upKeep;
 if(S.set.agEquip||upK)buyers.push([S,gearScore(S)]);
 for(const c of upK?S.mcs:S.party)if(c.mc&&(upK||c.set.agEquip))buyers.push([c,gearScore(c)]);
 const upCache={};
 const eqAgg={};
 for(const{id,src,n}of dropSpec.eqs){if(n>0){const ak=id+'|'+src;eqAgg[ak]=(eqAgg[ak]||0)+n}}
 for(const ak in eqAgg){
  const sep=ak.indexOf('|'),id=ak.slice(0,sep),src=ak.slice(sep+1),n=eqAgg[ak];
  const it=ITEMS[id];if(!it||it.t!=='eq')continue;
  const w=QW[src]||QW.n;
  const qCnts=it.uniq?[0,0,0,0,n]:oMultinom(n,w);
  for(let qi=0;qi<5;qi++){
   const cnt=qCnts[qi];if(cnt<=0)continue;
   const ru=_eqQualityRule(id,qi);
   const canUp=_canQualUpgrade(id,qi,buyers,upCache);
   const storFullNow=storUsed()>=storCap();
   // 情況 A：整理開啟、不可能觸發自動換裝、且該品質規則為固定賣出／分解 → 0 次 rollEq！
   if(tidy&&!canUp&&ru==='sell'){
    const z=(it.price||0)*cnt;
    led('got',id,cnt);sold(id,cnt,z);qOut.it[id]=(qOut.it[id]||0)+cnt;
    continue;
   }
   if(tidy&&!canUp&&ru==='salv'){
    led('got',id,cnt);_batchSalvageQ(id,qi,cnt,qOut);qOut.it[id]=(qOut.it[id]||0)+cnt;
    continue;
   }
   // 情況 B：規則是存倉但倉庫已滿（且非傳說/秘寶保護）→ 依 storFull 策略直接 O(1) 處理
   if(tidy&&!canUp&&ru==='stor'&&storFullNow&&qi<4&&!it.uniq){
    if(sf==='salv'){
     led('got',id,cnt);_batchSalvageQ(id,qi,cnt,qOut);qOut.ovf=(qOut.ovf||0)+cnt;qOut.it[id]=(qOut.it[id]||0)+cnt;
     continue;
    }
    if(sf==='sell'){
     const z=(it.price||0)*cnt;
     led('got',id,cnt);sold(id,cnt,z);qOut.ovf=(qOut.ovf||0)+cnt;qOut.it[id]=(qOut.it[id]||0)+cnt;
     continue;
    }
    if(sf==='stop'){qOut.storHalt=true}
   }
   // 情況 B2：詞條篩選（af）但設定「排除他職」且此裝非主角職業 → 必定不符合，直接批次走 rules.af（0 次 rollEq）
   if(tidy&&!canUp&&ru==='af'&&S.set.afOwn&&it.cls&&it.cls!==S.cls){
    const afR=S.set.rules.af||'salv';
    if(afR==='salv'){led('got',id,cnt);_batchSalvageQ(id,qi,cnt,qOut);qOut.it[id]=(qOut.it[id]||0)+cnt;continue}
    if(afR==='sell'){const z=(it.price||0)*cnt;led('got',id,cnt);sold(id,cnt,z);qOut.it[id]=(qOut.it[id]||0)+cnt;continue}
   }
   // 情況 C：必須逐件生成詞條（使用預快取詞條池 + 免字串正則快篩，大幅降載 CPU 與 GC）
   // 最佳化：q === 0（一般裝沒有詞條、每件完全相同），若是為了自動換裝只需留 1 件，其餘直接 O(1) 批次處理！
   const afFailRule=ru==='af'?(S.set.rules.af||'salv'):null;
   const onlyForUp=tidy&&canUp&&(ru==='sell'||ru==='salv'||(ru==='stor'&&storFullNow&&qi<4&&!it.uniq&&(sf==='salv'||sf==='sell')));
   if(onlyForUp&&qi===0&&cnt>1){
    const dropN=cnt-1;
    toInv[id]=(toInv[id]||0)+1;
    if(ru==='sell'||(ru==='stor'&&sf==='sell')){const z=(it.price||0)*dropN;led('got',id,dropN);sold(id,dropN,z);if(ru==='stor')qOut.ovf=(qOut.ovf||0)+dropN;qOut.it[id]=(qOut.it[id]||0)+dropN}
    else{led('got',id,dropN);_batchSalvageQ(id,0,dropN,qOut);if(ru==='stor')qOut.ovf=(qOut.ovf||0)+dropN;qOut.it[id]=(qOut.it[id]||0)+dropN}
    continue;
   }
   let afFailSalv=0,afFailSell=0,upDropSalv=0,upDropSell=0;
   if(onlyForUp&&cnt>2){
    const keepK=it.slot==='acc'?2:1;
    // 僅抽前 min(cnt, 20) 件做極值取樣（超過 20 件取前 20 件最佳已達 95%+ 分位），避免 24h 掉數百件白綠裝逐件 roll
    const simCnt=Math.min(cnt,20),skipN=cnt-simCnt;
    const top=[];
    for(let i=0;i<simCnt;i++){
     const rObj=_rollEqRaw(id,qi);
     if(top.length<keepK){top.push(rObj);top.sort((a,b)=>a.sc-b.sc)}
     else if(rObj.sc>top[0].sc){
      top[0]=rObj;top.sort((a,b)=>a.sc-b.sc);
      if(ru==='sell'||(ru==='stor'&&sf==='sell'))upDropSell++;else upDropSalv++;
     }else{
      if(ru==='sell'||(ru==='stor'&&sf==='sell'))upDropSell++;else upDropSalv++;
     }
    }
    if(skipN){if(ru==='sell'||(ru==='stor'&&sf==='sell'))upDropSell+=skipN;else upDropSalv+=skipN}
    for(const rObj of top){const key=_rawToKey(id,qi,rObj);toInv[key]=(toInv[key]||0)+1}
    if(upDropSalv){led('got',id,upDropSalv);_batchSalvageQ(id,qi,upDropSalv,qOut);if(ru==='stor')qOut.ovf=(qOut.ovf||0)+upDropSalv;qOut.it[id]=(qOut.it[id]||0)+upDropSalv}
    if(upDropSell){const z=(it.price||0)*upDropSell;led('got',id,upDropSell);sold(id,upDropSell,z);if(ru==='stor')qOut.ovf=(qOut.ovf||0)+upDropSell;qOut.it[id]=(qOut.it[id]||0)+upDropSell}
    continue;
   }
   const keepUpTop=tidy&&canUp&&ru==='af'&&(afFailRule==='salv'||afFailRule==='sell')?(it.slot==='acc'?2:1):0;
   const afTop=[];
   const afWant=tidy&&ru==='af'?new Set(afList()):null;
   const afNeed=tidy&&ru==='af'?Math.min(S.set.afN,qi):0;
   const afMinPct=S.set.afMin||0;
   const afWrongCls=tidy&&ru==='af'&&S.set.afOwn&&it.cls&&it.cls!==S.cls;
   for(let i=0;i<cnt;i++){
    const rObj=_rollEqRaw(id,qi);
    if(tidy&&ru==='af'){
     let pass=false;
     if(!afWrongCls){
      let hits=0;
      for(let j=0;j<rObj.aff.length;j++){
       const[c,v]=rObj.aff[j];
       if(afWant.has(c)&&(afMinPct<=0||v/affMax(c,it)*100>=afMinPct))hits++;
      }
      pass=hits>=afNeed;
     }
     if(!pass&&(afFailRule==='salv'||afFailRule==='sell')){
      if(keepUpTop){
       if(afTop.length<keepUpTop){afTop.push(rObj);afTop.sort((a,b)=>a.sc-b.sc);continue}
       if(rObj.sc>afTop[0].sc){afTop[0]=rObj;afTop.sort((a,b)=>a.sc-b.sc);if(afFailRule==='salv')afFailSalv++;else afFailSell++;continue}
      }
      if(afFailRule==='salv'){afFailSalv++;continue}
      if(afFailRule==='sell'){afFailSell++;continue}
     }
    }
    const key=_rawToKey(id,qi,rObj);
    toInv[key]=(toInv[key]||0)+1;
   }
   for(const rObj of afTop){const key=_rawToKey(id,qi,rObj);toInv[key]=(toInv[key]||0)+1}
   if(afFailSalv){led('got',id,afFailSalv);_batchSalvageQ(id,qi,afFailSalv,qOut);qOut.it[id]=(qOut.it[id]||0)+afFailSalv}
   if(afFailSell){const z=(it.price||0)*afFailSell;led('got',id,afFailSell);sold(id,afFailSell,z);qOut.it[id]=(qOut.it[id]||0)+afFailSell}
  }
 }
 // 3. 將需要進背包的物品依價值排序收進行囊（沒開整理時受負重限制）
 const ids=Object.keys(toInv).sort((a,b)=>(rareItem(b)-rareItem(a))||(IT(b).price||0)-(IT(a).price||0));
 const newEqs=[];
 for(const k of ids){
  let n=toInv[k];
  if(!tidy){
   const room=F(Math.max(0,cap-wt())/Math.max(.1,IT(k).w||.1));
   if(n>room){led('left',bid(k),n-room);qOut.left=(qOut.left||0)+n-room;n=room}
  }
  if(n<=0)continue;
  if(IT(k).t==='card')gotCard(k);
  addItem(k,n);led('got',bid(k),n);qOut.it[k]=(qOut.it[k]||0)+n;
  if(IT(k).t==='eq')newEqs.push(k);
 }
 // 預先按 (底材) 挑出最高品質／詞條前 1–2 件，再按部位剪枝送進 gearBest，大幅減少 gearScore 呼叫
 const _bestByBase=list=>{
  const byB={};
  for(const k of list){
   if(!(S.inv[k]>0)||S.lock[k]||loIn(k))continue;
   const b=bid(k),g0=gi(k),sc=g0.q*1000+g0.roll*100+g0.aff.reduce((a,[,v])=>a+v,0);
   const lim=IT(k).slot==='acc'?2:1,arr=byB[b]||(byB[b]=[]);
   if(arr.length<lim){arr.push([sc,k]);arr.sort((a,b)=>a[0]-b[0])}
   else if(sc>arr[0][0]){arr[0]=[sc,k];arr.sort((a,b)=>a[0]-b[0])}
  }
  const out=[];for(const b in byB)for(const[,k]of byB[b])out.push(k);
  return out;
 };
 const _pruneFor=(ch,baseSc,list)=>{
  const bySlot={};
  for(const k of list){
   if(!(S.inv[k]>0)||S.lock[k]||loIn(k))continue;
   const it=IT(k);if(!it||it.t!=='eq'||ch.blv<needLv(k)||(it.cls&&it.cls!==ch.cls))continue;
   const g=_fastEqGain(ch,k,baseSc);if(g<=.5)continue;
   const a=bySlot[it.slot]||(bySlot[it.slot]=[]);
   a.push([g,k]);
  }
  const out=[];
  for(const sl in bySlot){
   const a=bySlot[sl].sort((x,y)=>y[0]-x[0]);
   const lim=sl==='acc'?2:1;
   for(let i=0;i<Math.min(lim,a.length);i++)out.push(a[i][1]);
  }
  return out;
 };
 if(newEqs.length&&buyers.length){
  const shortEqs=_bestByBase(newEqs);
  const heroSc=buyers[0][0]===S?buyers[0][1]:gearScore(S);
  if(S.set.agEquip){const hl=_pruneFor(S,heroSc,shortEqs);if(hl.length)auEquip(hl)}
  const heroSc2=S.set.agEquip?gearScore(S):heroSc;
  for(const c of[...S.party,...dspMcs()]){if(!c.mc||!c.set.agEquip)continue;const cSc=gearScore(c),ml=_pruneFor(c,cSc,shortEqs).filter(k=>!(_fastEqGain(S,k,heroSc2)>(S.set.agEquip?.5:0)));if(ml.length)asMerc(c,()=>auEquip(ml))}
 }
 if(newEqs.some(k=>S.inv[k]>0&&sgOwners(k).length))goalWear();
 if(tidy)tidyBag();
 // 整理完還是太重（規則是保留、或倉庫滿了）：這次撿到的，從賣價低的開始留在原地；原本就在行囊的不動
 let ex=wt()-Math.max(cap,wt0);
 if(ex>1e-6){const L=Object.keys(toInv).filter(k=>S.inv[k]>0&&IT(k).w>0&&!isStorProtected(k)&&!S.lock[k]&&!loIn(k)).sort((a,b)=>(IT(a).price||0)-(IT(b).price||0)||IT(b).w-IT(a).w);
  for(const k of L){if(ex<=1e-6)break;const w=IT(k).w,n=Math.min(toInv[k],S.inv[k],Math.ceil(ex/w-1e-9));if(n<=0)continue;addItem(k,-n);ex-=n*w;led('left',bid(k),n);qOut.left=(qOut.left||0)+n;if((qOut.it[k]=(qOut.it[k]||0)-n)<=0)delete qOut.it[k]}}
 if(ova==='stop'&&(qOut.left||0)>lf0){qOut.storHalt=true;qOut.ovHalt=true}
}
// 預快取每件裝備的合法詞條池與權重，避免重複 filter / reduce 與正則解析
const _AFF_POOL=new Map();
function _affPoolOf(id){
 let p=_AFF_POOL.get(id);if(p)return p;
 const it=ITEMS[id],codes=Object.keys(AFF).filter(c=>affOK(c,it));
 const ws=codes.map(c=>AFF[c].w||1),tot=ws.reduce((a,b)=>a+b,0);
 const mx=codes.map(c=>AFF[c].base*(.5+it.lv/50));
 p={codes,ws,tot,mx};_AFF_POOL.set(id,p);return p;
}
function _rollEqRaw(id,q){
 const it=ITEMS[id];if(!it||it.t!=='eq'||q<=0)return{ro:100,aff:[],sc:100};
 const[lo,hi]=QR[q],ro=lo+F(Math.random()*(hi-lo+1));
 const P=_affPoolOf(id),n=P.codes.length,used=new Uint8Array(n),aff=[];
 let tot=P.tot,sc=ro;
 for(let i=0;i<q&&i<n;i++){
  let r=Math.random()*tot,j=0;
  for(;j<n;j++){if(used[j])continue;r-=P.ws[j];if(r<=0)break}
  if(j>=n){for(j=n-1;j>=0;j--)if(!used[j])break}
  used[j]=1;tot-=P.ws[j];
  const v=Math.max(1,R(P.mx[j]*(.6+.4*Math.random())));
  aff.push([P.codes[j],v]);sc+=v;
 }
 return{ro,aff,sc};
}
function _rawToKey(id,q,rObj){
 if(q<=0)return id;
 const it=ITEMS[id];
 let el='';
 if(!it.el&&Math.random()<.3){const r=Math.random();el='^'+(r<.85?['火','水','風','地'][F(r/.2125)]:r<.925?'聖':'暗')}
 return id+'~'+q+String(rObj.ro).padStart(3,'0')+(rObj.aff.length?':'+rObj.aff.map(([c,v])=>c+v).join('.'):'')+el;
}
function _rollEqAtQ(id,q){return _rawToKey(id,q,_rollEqRaw(id,q))}

// ── 7. 逐級經驗積分器（精準處理 lvMul 變化與 RO 式轉生曲線） ──
function _heroExpPerSecAt(lv,mapId,km,expMul,mcSh){
 const mp=MAPS[mapId],rebM=1+REB_EXP*(S.reb||0),mxp=(mp&&mp.xp)||1,fExp=mft(mapId).exp||1;
 const n=allies().length,sh=n<2?1:S.pt||!mcEach()?(1+ptExp()*(n-1))/n:0;
 let bps=0;
 for(const key in km){
  const[id,kind,vr]=key.split('|'),T=MON[id];if(!T||kind==='boss')continue;
  const expM=(kind==='elite'?eliteX(T.lv):1)*(vr?1.5:1);
  const kg=KG(T.lv)*(S.pt?1:mcRw(T.lv,n));
  const es=sh||(mcSh&&mcSh.me)||bShare('me');
  const one=Math.max(1,R(mEXP(T.lv)*kg*lvMul(T.lv,lv)*expM*es*(1+expMul)*fExp*mxp*rebM));
  bps+=one*km[key];
 }
 return bps;
}
function _integrateExp(dt,mapId,km,mcSh,qOut){
 if(dt<=0)return{b:0,j:0,lvUps:0};
 const dP=der(),expMul=dP.exp||0;
 let rem=dt,totB=0,totJ=0,lvUps=0;
 // 最多逐級積分到 LV_CAP，每級只需 O(1) 運算
 for(let g=0;g<LV_CAP&&rem>1e-3;g++){
  const bps=_heroExpPerSecAt(S.blv,mapId,km,expMul,mcSh);
  if(bps<=0)break;
  const need=S.blv<LV_CAP?Math.max(1,bNext(S.blv,S.reb||0)-S.bexp):Infinity;
  const tUp=need/bps;
  if(tUp<rem&&S.blv<LV_CAP){
   const b=Math.ceil(need),j=R(b*.65);
   totB+=b;totJ+=j;rem-=tUp;lvUps++;
   gainExp(b,j);
  }else{
   const b=R(bps*rem),j=R(b*.65);
   totB+=b;totJ+=j;rem=0;
   gainExp(b,j);
  }
 }
 // 傭兵經驗在主角升級後結算，避免快速連升期被舊的 S.blv 截斷
 if(!S.pt&&S.party.length){
  const mp=MAPS[mapId],n=allies().length,fExp=mft(mapId).exp||1,mxp=(mp&&mp.xp)||1,rebM=1+REB_EXP*(S.reb||0);
  const evenSh=(1+ptExp()*(n-1))/n;
  for(const c of S.party){
   if(!c.mc)continue;
   const sh=mcEach()?(mcSh[c.id]||1/n):evenSh,cExp=der(c).exp||0;
   let cb=0;
   for(const key in km){
    const[id,kind,vr]=key.split('|'),T=MON[id];if(!T||kind==='boss')continue;
    const expM=(kind==='elite'?eliteX(T.lv):1)*(vr?1.5:1),kg=KG(T.lv)*mcRw(T.lv,n);
    const one=Math.max(1,R(mEXP(T.lv)*lvMul(T.lv,c.blv)*expM*kg*sh*(1+cExp)*fExp*mxp*rebM));
    cb+=one*km[key]*dt;
   }
   cb=R(cb);
   if(cb>0)mcGain(c,cb,R(cb*.65),false);
  }
 }
 return{b:totB,j:totJ,lvUps};
}

// ── 8. 首領與自動找王（bhOn）週期解析排程 ──
function _resolveBosses(dt,curMap,qOut,dropSpec,puTot,mcSh,kps){
 const s=S.set;
 let bossMaps=[];
 if(s.bhOn&&s.bhList&&s.bhList.length&&!S.pt){
  bossMaps=s.bhList.filter(id=>MAPS[id]&&MAPS[id].boss&&MON[MAPS[id].boss]);
 }else{
  const mp=MAPS[curMap];
  if(mp&&mp.boss&&MON[mp.boss]&&bossOK(MON[mp.boss].lv))bossMaps=[curMap];
 }
 if(!bossMaps.length)return{bossTime:0,bossDeaths:0,bossExp:0};
 const dP=der(),baseDrop=(1+dP.b.luk*.005)*(1+dP.drop);
 let totBossT=0,totBossD=0,totBossExp=0;
 for(const mid of bossMaps){
  const mp=MAPS[mid],B=MON[mp.boss];if(!B)continue;
  let bh=(S.bossH||{})[mid];
  const wantH=offBossHash(mid);
  // 若無戰績或配置已大幅變化，執行一次極速 1D 首領測試（~0.5ms）
  if(!bh||bh.w+bh.l<=0||(bh.h&&bh.h!==wantH&&Math.abs(S.blv-(bh.lv||0))>=3)){
   bh=simBoss1D(mid,3);
  }
  const wr=bh.w+bh.l>0?bh.w/(bh.w+bh.l):0;
  // 若非自動找王清單強制挑戰，遵守 bossWr 勝率門檻
  if(!s.bhOn&&s.bossWr&&bh.w+bh.l>=3&&wr*100<s.bossWr&&S.blv<(bh.lv||0)+2)continue;
  const fightT=bh.avgT||90;
  // 照時間順序一場一場排：重生好就打，贏了等 BOSS_CD、輸了等 10 分鐘。短時間離線也打得到，冷卻也會準確留到下次（24 小時最多約 100 場，只是加減法）
  let at=Math.max(0,(S.bossT[mid]||0)-S.gt),wins=0,losses=0,rdy=0;
  // 和線上一樣：平常會主動走去巢穴；最近輸多贏少時順路遇到才打，平均再打 OFF_BOSS_K 隻怪會碰上
  const go=s.bhOn&&s.bhList.length||bossGo(mid),seek=()=>go?OFF_BOSS_GO:20-Math.log(1-Math.random())*clamp(OFF_BOSS_K/Math.max(.02,kps||0),60,7200);
  for(at+=seek();at+fightT<=dt;at+=seek()){at+=fightT;if(Math.random()<wr){wins++;at+=BOSS_CD}else{losses++;at+=600}rdy=at}
  const att=wins+losses;if(att<=0)continue;S.bossT[mid]=S.gt+rdy;
  const usedT=att*(fightT+12);
  totBossT+=usedT;
  // 沒打贏不一定是倒下：有開脫身的角色多半是逃走，只有真的倒下才扣經驗
  const dies=oBinom(losses,bh.l>0&&bh.d!=null?clamp(bh.d/bh.l,0,1):s.fleeHp||s.fleeOne?0:1);totBossD+=dies;
  // 記錄首領藥水消耗
  if(bh.pu)for(const k in bh.pu)puTot[k]=(puTot[k]||0)+bh.pu[k]*att;
  if(wins>0){
   S.st.boss+=wins;S.st.kills+=wins;qOut.bs+=wins;qOut.k+=wins;
   codexKill(mp.boss,wins);led('kill',mp.boss,wins);
   const ms=S.mst[mid]||(S.mst[mid]={t:0,b:0,k:0,d:0});ms.k+=wins;ms.d+=dies;
   const hSh=!S.pt&&allies().length>1&&mcEach()&&mcSh&&mcSh.me?mcSh.me:bShare();
   const oneX=R(mEXP(B.lv)*lvMul(B.lv)*10*(1+dP.exp)*(mft(mid).exp||1)*(mp.xp||1)*(1+REB_EXP*(S.reb||0))*hSh);
   const bx=oneX*wins,jx=R(oneX*.65)*wins;
   totBossExp+=bx;ms.b+=bx;
   gainExp(bx,jx);
   if(!S.pt&&S.party.length){
    for(const c of S.party){if(!c.mc)continue;const cSh=mcEach()&&mcSh&&mcSh[c.id]?mcSh[c.id]:bShare(c.id);const cx=mcExp(c,B.lv,10,cSh,der(c).exp||0,mid)*wins;if(cx>0)mcGain(c,cx,R(cx*.65),true)}
   }
   // 首領掉落（延遲抽詞條）
   const luk=baseDrop*(mft(mid).drop||1)*GAP_DROP(B.lv-S.blv);
   for(const[it,rate,qty]of B.d){
    const pr=Math.min(1,rate*luk),hits=oBinom(wins,pr),got=hits*(qty||1);
    if(got<=0)continue;
    if(ITEMS[it]&&ITEMS[it].t==='eq')dropSpec.eqs.push({id:it,src:'b',n:got});
    else dropSpec.mats[it]=(dropSpec.mats[it]||0)+got;
   }
  }else if(losses>0){
   const ms=S.mst[mid]||(S.mst[mid]={t:0,b:0,k:0,d:0});ms.d+=dies;
  }
 }
 return{bossTime:Math.min(dt*.85,totBossT),bossDeaths:totBossD,bossExp:totBossExp};
}

// ── 9. 自訂巨集（AU_CON 全部 11 種條件）觸發時間預測 ──
function _estItemRate(itemId,mapId,km){
 const dP=der(),base=(1+dP.b.luk*.005)*(1+dP.drop)*(mft(mapId).drop||1),n=allies().length;
 let rps=0;
 for(const key in km){
  const[id,kind,vr]=key.split('|'),T=MON[id];if(!T||kind==='boss')continue;
  const luk=base*GAP_DROP(T.lv-S.blv),em=(kind==='elite'?eliteD(T.lv):1)*ptShare(n)*KG(T.lv)*(S.pt?1:mcRw(T.lv,n));
  if(itemId==='stone'&&kind==='elite')rps+=km[key]*.3*em/2;
  if(vr&&EL_ID[vr]&&itemId==='cr_'+EL_ID[vr])rps+=km[key]*.45*em;
  for(const[it,rate,qty]of T.d)if(it===itemId)rps+=km[key]*rate*luk*em*(qty||1);
 }
 return rps;
}
function _predictNextEvent(rem,mapId,prof,dry,curWallMs){
 let best=rem;
 const cap=t=>{if(t>1&&t<best)best=t};
 const dP=der(),bps=_heroExpPerSecAt(S.blv,mapId,prof.km,dP.exp||0,prof.mcSh);
 // (1) 補給銀鐘幣見底時間（dry 轉換點）
 if(!dry){
  const rk=Object.keys(prof.pu).filter(k=>supRestock(k)&&ITEMS[k]&&ITEMS[k].buy);
  if(rk.length){
   const potCostS=rk.reduce((a,k)=>a+prof.pu[k]*ITEMS[k].buy,0);
   const incS=_estSellIncomePerSec(mapId,prof.km);
   const net=potCostS-incS;
   if(net>0){
    const bagV=rk.reduce((a,k)=>a+(S.inv[k]||0)*ITEMS[k].buy,0);
    const tDry=(supMoney()+bagV)/net;
    if(tDry<rem-30)cap(Math.max(10,tDry));
   }
   // 身上的錢加藥水撐不到一小時：先短短算一段，看實際有沒有賺到錢再決定
   if(supMoney()+rk.reduce((a,k)=>a+(S.inv[k]||0)*ITEMS[k].buy,0)<potCostS*3600)cap(OFF_POOR_T);
  }
 }else{
  // 沒有藥水的期間：估算多久能存到補貨的錢，到時候恢復買藥水
  const incD=_estSellIncomePerSec(mapId,prof.km);
  cap(clamp(incD>0?(_refillCost()-supMoney())/incD:0,OFF_POOR_T,3600));
 }
 // (2) 倒下停手上限（deathStop）
 const lim=+S.set.deathStop||0;
 if(lim>0&&prof.dth*3600>=lim){
  const leftD=Math.max(1,lim-(A.runD||0));
  cap(Math.max(10,leftD/Math.max(1e-6,prof.dth)));
 }
 // (3) 增益道具耗盡點（若會斷檔且不再補貨）
 for(const k in S.ibuf){
  const I=ITEMS[k];if(!I||!I.dur)continue;
  const h=S.inv[k]||0,r=supRestock(k)&&supSold(k,svcCity())&&!dry;
  if(!r){const tEnd=(S.ibuf[k]||0)+h*I.dur;if(tEnd>10&&tEnd<rem-30)cap(tEnd)}
 }
 // (4) 自訂規則 S.set.mac 全部 11 種條件預測
 const mS=macS(),mapElapsed=S.gt-mS.t;
 const netZenyS=_estSellIncomePerSec(mapId,prof.km)-Object.keys(prof.pu).filter(k=>supRestock(k)&&ITEMS[k]?.buy).reduce((a,k)=>a+prof.pu[k]*ITEMS[k].buy,0);
 for(const r of S.set.mac){
  if(!r.on)continue;
  // 若包含 inmap 且目前不在該圖，這條規則目前不可能在本圖觸發
  if(r.c.some(c=>c.t==='inmap'&&c.v!==S.hunt))continue;
  let ruleMin=0,possible=true;
  for(const c of r.c){
   if(conOK(c))continue;
   switch(c.t){
   case'lv':{
    if(bps<=0||c.v>LV_CAP){possible=false;break}
    let need=Math.max(0,bNext(S.blv,S.reb||0)-S.bexp);
    for(let l=S.blv+1;l<c.v;l++)need+=bNext(l,S.reb||0);
    ruleMin=Math.max(ruleMin,need/bps);break}
   case'jlv':{
    const jps=bps*.65;if(jps<=0||c.v>jMax()){possible=false;break}
    let need=Math.max(0,jNext(S.jlv)-S.jexp);
    for(let l=S.jlv+1;l<c.v;l++)need+=jNext(l);
    ruleMin=Math.max(ruleMin,need/jps);break}
   case'mapT':ruleMin=Math.max(ruleMin,Math.max(0,c.v*60-mapElapsed));break;
   case'zeny':if(netZenyS<=0){possible=false;break}ruleMin=Math.max(ruleMin,(c.v-S.zeny)/netZenyS);break;
   case'dead':if(prof.dth<=0){possible=false;break}ruleMin=Math.max(ruleMin,Math.max(1,c.v)/prof.dth);break;
   case'exph':if(mapElapsed<600)ruleMin=Math.max(ruleMin,600-mapElapsed);else if(bps*3600>=c.v*1e4)possible=false;break;
   case'pot':{
    const hpRate=POT_HP().filter(k=>canPot(k)).reduce((a,k)=>a+(prof.pu[k]||0),0);
    if(hpRate<=0||!dry){possible=false;break}
    ruleMin=Math.max(ruleMin,Math.max(0,potN()-c.v)/hpRate);break}
   case'wt':if(!S.set.tidy)ruleMin=Math.max(ruleMin,600);else possible=false;break;
   case'item':{
    const rps=_estItemRate(c.w,mapId,prof.km);
    if(rps<=0){possible=false;break}
    ruleMin=Math.max(ruleMin,Math.max(60,(c.v-own(c.w))/rps*.85));break}
   case'hour':{
    const dtNow=new Date(curWallMs),curH=dtNow.getHours();
    const diffH=(c.v-curH+24)%24;
    const secToNextHr=(diffH===0?24:diffH)*3600-dtNow.getMinutes()*60-dtNow.getSeconds();
    ruleMin=Math.max(ruleMin,secToNextHr);break}
   default:possible=false;
   }
   if(!possible)break;
  }
  if(possible&&ruleMin>1){
   // 換獵場規則有 5 分鐘冷卻（除了因 dead 換圖）
   if(r.a.t==='hunt'&&!r.c.some(c=>c.t==='dead')&&mapElapsed+ruleMin<300)ruleMin=300-mapElapsed;
   cap(Math.ceil(ruleMin)+1);
  }
 }
 // (5) 若開啟自動成長，依升級速度設合理的校準檢查點（至少間隔 15 分鐘，沒升級就不無謂切段）
 if(bps>0&&(S.set.agStat!=='off'||S.set.agSkill!=='off'||S.set.agEquip||S.set.agRef>0)){
  let need=Math.max(0,bNext(S.blv,S.reb||0)-S.bexp);
  for(let l=S.blv+1;l<Math.min(LV_CAP,S.blv+OFF_RECAL_LV);l++)need+=bNext(l,S.reb||0);
  const tLv=need/bps;
  if(tLv<rem-60)cap(Math.max(OFF_RECAL_MIN_T,tLv));
 }
 return Math.max(1,Math.min(rem,best));
}
// 把補貨清單補滿一次要花的錢：離線中沒錢買藥水時，存到這個數目就恢復買藥水
const _refillCost=()=>{const city=svcCity();let z=0;for(const r of S.set.sup)if(supOn(r.k)&&supSold(r.k,city)&&supRestock(r.k)&&ITEMS[r.k].buy)z+=Math.max(0,r.to-(S.inv[r.k]||0))*ITEMS[r.k].buy;return z};
function _estSellIncomePerSec(mapId,km){
 if(!S.set.tidy)return 0;
 const dP=der(),base=(1+dP.b.luk*.005)*(1+dP.drop)*(mft(mapId).drop||1),n=allies().length,sh=ptShare(n);
 let z=0;
 for(const key in km){
  const[id,kind]=key.split('|'),T=MON[id];if(!T||kind==='boss')continue;
  const luk=base*GAP_DROP(T.lv-S.blv)*(kind==='elite'?eliteD(T.lv):1)*sh*KG(T.lv)*(S.pt?1:mcRw(T.lv,n));
  for(const[it,rate,qty]of T.d){
   const item=ITEMS[it];if(!item||!(item.price>0))continue;
   if(item.t==='eq'){
    const w=QW[kind==='elite'?'e':'n'];
    let sellP=0;for(let qi=0;qi<5;qi++)if(_eqQualityRule(it,qi)==='sell')sellP+=w[qi];
    z+=km[key]*rate*luk*(qty||1)*item.price*sellP;
   }else{
    const ru=ruleOf(it),cp=S.irule[it]==='stor'?0:(ru.cap||+S.set.matCap||0);
    if(ru.r==='sell'||(ru.r==='stor'&&cp>0&&item.t==='mat'&&!item.rare)){
     z+=km[key]*rate*luk*(qty||1)*item.price;
    }
   }
  }
 }
 return z;
}

// 超重時的擊殺比例，依職業（線上實測各數組平均：法師幾乎只能靠技能）；隊伍取平均。倒下次數差不多，不另外調整
const OVW_K={sw:.6,ar:.5,mg:.05},ovwK=()=>{const L=allies();return L.reduce((a,x)=>a+(OVW_K[chOf(x).cls]||.5),0)/L.length};
// ── 10. 主離線結算引擎（事件驅動、支援 Seed、純資料結算、伺服器可直接複用） ──
function runOfflineEngine(sec,opts={}){
 const seed=opts.seed;
 return offWithRng(seed,()=>_runOfflineCore(sec,opts));
}
function _runOfflineCore(sec,opts){
 const tStart=typeof performance!=='undefined'?performance.now():Date.now();
 sec=Math.min(Math.max(0,sec),OFF_MAX);
 if(A.tw)towerEnd('離線時不會挑戰試煉塔');
 // 先把進行中的在線採樣寫入快照（如果有）
 snapFlush();
 const q={
  bu:{},k:0,e:0,bs:0,b:0,j:0,it:{},dth:0,cd:0,bl:S.blv,jl:S.jlv,
  km:{},bb:0,bj:0,bd:0,pu:{},z0:S.zeny,lost:0,pot:0,dry:0,
  drop:{},halt:false,storHalt:false,ovf:0,sv:0,svG:{},est:0,
  au:[],mlv:{},sec,zn:0,_meta:{segs:0,sim1d:0,snapHits:0,ms:0}
 };
 for(const c of S.party)if(c.mc)q.mlv[c.id]=c.blv;
 if(!S.running||sec<1){q.zn=0;return q}
 const prevQ=Q;Q=q;
 const wallEnd=opts.nowMs||Date.now();
 let rem=sec,dry=false,elapsedMap=0;
 if(S.set.tidy&&S.set.autoSell&&!inCity()&&wt()>der().cap*OVW)tidyBag();
 const localCache={},visitMap={};
 // 若人原本在城裡，先切到目標獵場並做一次回城整理補貨
 if(inCity()){
  townService();auBossPick();
  if(S.hunt&&MAPS[S.hunt]&&!MAPS[S.hunt].town){S.map=S.hunt;applyLoadout(S.hunt)}
  else{Q=prevQ;return q}
 }
 // 若開了自動換圖找王，空檔獵場決定一般打怪地圖
 const pickFarmMap=()=>{
  if(S.set.bhOn&&S.set.bhList&&S.set.bhList.length&&!S.pt){
   const fb=bhFallback();if(fb&&MAPS[fb]&&!MAPS[fb].town)return fb;
  }
  return MAPS[S.hunt]&&!MAPS[S.hunt].town?S.hunt:MAPS[S.map]&&!MAPS[S.map].town?S.map:'meadow';
 };
 try{
  for(let seg=0;seg<OFF_MAX_SEGS&&rem>1&&S.running&&!q.halt&&!q.storHalt;seg++){
   q._meta.segs++;
   A.offL=rem;A.auG=-99;
   // 檢查自訂規則（切圖／換流派／換設定檔／停手）
   if(auRun()){
    if(!S.running)break;
    if(A.ph==='travel'&&A.to){
     if(CITY(A.to)){townService();A.ph='idle';if(S.hunt&&MAPS[S.hunt]&&!MAPS[S.hunt].town){S.map=S.hunt;applyLoadout(S.hunt)}}
     else if(MAPS[A.to]&&!MAPS[A.to].town){S.map=A.to;S.hunt=A.to;applyLoadout(A.to);A.ph='idle'}
     elapsedMap=0;
    }
   }
   const mapId=pickFarmMap();
   if(S.map!==mapId){S.map=mapId;applyLoadout(mapId);elapsedMap=0}
   if(!MAPS[mapId]||MAPS[mapId].town)break;
   autoBuffs();
   // 沒錢買藥水的期間，存夠補貨的錢就恢復買藥水
   if(dry&&supMoney()>=_refillCost())dry=false;
   // 檢查循環防呆（惡意互跳巨集 DoS 防護）
   const stateSig=`${mapId}|${offCfgHash(mapId,dry)}|${S.blv}|${S.jlv}|${dry?1:0}`;
   visitMap[stateSig]=(visitMap[stateSig]||0)+1;
   const fine=S.set.ovAct!=='skip',isLooping=!fine&&visitMap[stateSig]>3;   // 「停手」和「照撿」要一小時一小時算，才知道什麼時候滿
   // 取得速率快照（命中快取或 1D Fallback）
   let prof=_getRateProfile(mapId,dry,localCache);
   // 出門時就已經超重、整理也清不掉：放不出技能也不會回復，擊殺和倒下照實測比例換算
   if(wt()>der().cap*OVW){const km={},ok=ovwK();for(const k in prof.km)km[k]=prof.km[k]*ok;prof={...prof,km};q.ovw=1}
   if(prof.recal)q._meta.sim1d++;else q._meta.snapHits++;
   // 預測本段持續秒數（循環偵測或最後一段時直接吃完整段剩餘時間）
   const curWallMs=wallEnd-rem*1000;
   const dt=(isLooping||seg===OFF_MAX_SEGS-1)?rem:Math.min(fine?3600:Infinity,_predictNextEvent(rem,mapId,prof,dry,curWallMs));
   // 檢查本段倒下停手上限
   const lim=+S.set.deathStop||0;
   let segDt=dt,willHalt=false;
   if(lim>0&&prof.dth*3600>=lim){
    const leftD=Math.max(0,lim-(A.runD||0)),tHalt=leftD/Math.max(1e-6,prof.dth);
    if(tHalt<segDt){segDt=Math.max(1,tHalt);willHalt=true}
   }
   // 開始結算本段 [0, segDt]
   const dropSpec={mats:{},eqs:[]},puTot={};
   // 1. 首領／自動找王解析結算
   const bRes=_resolveBosses(segDt,mapId,q,dropSpec,puTot,prof.mcSh,Object.values(prof.km).reduce((a,b)=>a+b,0));
   const mobDt=Math.max(0,segDt-bRes.bossTime);
   // 2. 一般／菁英／變種擊殺與經驗（逐級積分）
   const expRes=_integrateExp(mobDt,mapId,prof.km,prof.mcSh,q);
   const ms=S.mst[mapId]||(S.mst[mapId]={t:0,b:0,k:0,d:0});
   ms.t+=mobDt;ms.b+=expRes.b;
   // 3. 一般魔物擊殺數與掉落統計
   const dP=der(),baseDrop=(1+dP.b.luk*.005)*(1+dP.drop)*(mft(mapId).drop||1),pN=allies().length;
   let kn=0;
   for(const key in prof.km){
    const[id,kind,vr]=key.split('|'),T=MON[id];if(!T||kind==='boss')continue;
    const nk=oPois(prof.km[key]*mobDt);if(nk<=0)continue;
    kn+=nk;codexKill(id,nk);led('kill',id,nk);
    if(kind==='elite'){S.st.elite+=nk;q.e+=nk}
    const luk=baseDrop*GAP_DROP(T.lv-S.blv),em=(kind==='elite'?eliteD(T.lv):1)*ptShare(pN)*KG(T.lv)*(S.pt?1:mcRw(T.lv,pN));
    for(const[it,rate,qty]of T.d){
     const got=oPois(nk*rate*luk*em)*(qty||1);if(got<=0)continue;
     if(ITEMS[it]&&ITEMS[it].t==='eq')dropSpec.eqs.push({id:it,src:kind==='elite'?'e':'n',n:got});
     else dropSpec.mats[it]=(dropSpec.mats[it]||0)+got;
    }
    if(kind==='elite'){const g=oPois(nk*.3*em/2);if(g)dropSpec.mats.stone=(dropSpec.mats.stone||0)+g}
    if(vr&&EL_ID[vr]){const g=oPois(nk*.45*em);if(g)dropSpec.mats['cr_'+EL_ID[vr]]=(dropSpec.mats['cr_'+EL_ID[vr]]||0)+g}
   }
   S.st.kills+=kn;q.k+=kn;ms.k+=kn;
   // 4. 死亡結算
   let nd=willHalt?Math.max(0,lim-(A.runD||0)):Math.round(prof.dth*mobDt)+bRes.bossDeaths;
   for(let i=0;i<nd;i++){
    const lose=Math.min(S.bexp,F(bNext(S.blv,S.reb||0)*DEATH_EXP));
    S.bexp-=lose;q.lost+=lose;if(S.run)S.run.lx=(S.run.lx||0)+lose;
   }
   S.st.deaths+=nd;whoSt(S).dn+=nd;q.dth+=nd;{const md=Math.max(0,nd-bRes.bossDeaths);ms.d+=md;mstDn(ms,mobDt,md)}
   if(nd>0){const endT=S.gt+segDt;A.dT=(A.dT||[]).filter(t=>endT-t<3600);const span=Math.min(segDt,3599),addN=Math.min(nd,99);for(let i=0;i<addN;i++)A.dT.push(endT-span*(addN-i)/(addN+1))}
   if(lim&&nd>0&&segDt<3600)A.runD=(A.runD||0)+nd;else A.runD=willHalt?lim:0;
   if(lim&&A.runD>=lim)willHalt=true;
   // 5. 傷害統計縮放
   if(prof.who){
    S.st.dmg+=R((prof.who.d||0)*mobDt);S.st.pdmg+=R((prof.who.p||0)*mobDt);S.st.ct+=(prof.who.c||0)*mobDt;
    for(const id in prof.who.w||{}){
     const w=S.st.who[id]||(S.st.who[id]={n:id==='me'?S.name:(mcById(id)?.name||id),c:id==='me'?S.cls:(mcById(id)?.cls||'sw'),...newWho()});
     const r=prof.who.w[id];
     for(const f of['t','tk','dn','k','ht','ms','cr'])if(f!=='dn'||id!=='me')w[f]+=R((r[f]||0)*mobDt);
    }
   }
   // 6. 掉落物結算（延遲抽詞條）＋ 自動換裝／強化／整理（_resolveDropsLazy 已執行候選換裝與整理，此處僅補跑自動強化）
   _resolveDropsLazy(dropSpec,q);
   if(S.running&&!q.storHalt&&S.set.tidy){
    auRefine();smGuard=!!S.set.useGuard;try{for(const c of mcActive())if(c.set.agRef)asMerc(c,auRefine)}finally{smGuard=null}
   }
   // 7. 藥水與補給結算
   for(const k in prof.pu)puTot[k]=(puTot[k]||0)+prof.pu[k]*mobDt;
   let pc=0,dryF=dry?1:0;const pl=[];
   for(const k in puTot){
    const n=R(puTot[k]);if(n<=0)continue;
    if(!dry&&supRestock(k)&&ITEMS[k]&&ITEMS[k].buy){
     const z=n*ITEMS[k].buy;pc+=z;led('use',k,n);pl.push([k,z]);
    }else{
     const h=Math.min(n,S.inv[k]||0);if(h){addItem(k,-h);led('use',k,h)}
    }
   }
   if(pc>0){
    const availM=supMoney();
    if(pc>availM){
     // 錢用完了：先吃掉身上庫存藥水，其餘付到保留金額，並進入 dry
     const rk=pl.map(p=>p[0]),bagV=rk.reduce((a,k)=>a+(S.inv[k]||0)*(ITEMS[k].buy||0),0);
     const paid=Math.min(availM,Math.max(0,pc-bagV));dryF=clamp(1-(availM+bagV)/pc,0,1);
     for(const k of rk)if(S.inv[k])addItem(k,-S.inv[k]);
     pc=paid;dry=true;
    }
    q.pot+=pc;
    const allZ=pl.reduce((a,p)=>a+p[1],0);let lf=pc;
    pl.forEach(([k,z],i)=>{const v=i===pl.length-1?lf:allZ?R(pc*z/allZ):0;lf-=v;if(v)bought(k,Math.max(1,R(v/(ITEMS[k].buy||1))),v)});
   }
   // 8. 增益道具消耗
   for(const k in S.ibuf){
    const I=ITEMS[k];if(!I||!I.dur)continue;
    const need=Math.max(0,Math.ceil((segDt-S.ibuf[k])/I.dur));
    const h=Math.min(need,S.inv[k]||0);
    const canBuy=!dry&&supRestock(k)&&supSold(k,svcCity())&&I.buy;
    const c=canBuy?Math.min(need-h,F(supMoney()/I.buy)):0;
    const u=h+c;
    if(h)addItem(k,-h);
    if(c){bought(k,c,c*I.buy);q.pot+=c*I.buy}
    if(u){led('use',k,u);q.bu[k]=(q.bu[k]||0)+u}
    if(u<need)delete S.ibuf[k];else S.ibuf[k]+=u*I.dur-segDt;
   }
   // 9. 時間推進
   q.dry+=segDt*dryF;
   S.gt+=segDt;S.st.time+=segDt;if(S.run)S.run.t+=segDt;
   rem-=segDt;elapsedMap+=segDt;q.est+=segDt;
   if(willHalt){
    q.halt=true;A.halt=false;S.running=false;
    enterMap(retCity());A.ph='idle';A.mon=null;clearCasts();break;
   }
   if(q.storHalt){
    S.running=false;enterMap(retCity());A.ph='idle';A.mon=null;clearCasts();break;
   }
   // 轉生或低等傭兵歸隊同步
   if(!S.pt)syncParty();
  }
  // 離線結束時：僅在「實際換了地圖且非無頭模式」才重建 2D 地圖實體，避免原地結算白跑 spawnSpot
  if(S.running&&!q.halt&&!q.storHalt&&MAPS[S.map]&&!MAPS[S.map].town){
   if(!opts.headless&&(!A.W||A.W.id!==S.map))enterMap(S.map);
   healParty();A.ph='search';A.t=.2;
  }
 }finally{
  A.offL=0;Q=prevQ;derClearCache();
 }
 q.zn=S.zeny-q.z0;
 q._meta.ms=Math.round(((typeof performance!=='undefined'?performance.now():Date.now())-tStart)*100)/100;
 return q;
}

// 取代原本 auto.js 的 away()，保留完全一致的對外呼叫介面
function away(sec,opts){return runOfflineEngine(sec,opts)}
