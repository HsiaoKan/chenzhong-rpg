/* ---------- 角色狀態：建立角色、存檔版本轉換、開始一局、穿裝備（只有計算，不碰畫面） ---------- */
const canEq=k=>{const it=IT(k);return(!it.cls||it.cls===S.cls)&&S.blv>=needLv(k)};
function wearOne(k,n){const it=IT(k);if(!canEq(k)||!has(k))return;
  const s=it.slot==='acc'?(n==2?'acc2':n==1?'acc1':!S.eq.acc1?'acc1':!S.eq.acc2?'acc2':'acc1'):SLOT_OF[it.slot];if(!s)return;
  if(it.slot==='shield'&&two(S.eq.rh)){log('warn',`${IT(S.eq.rh).n}要用雙手握，騰不出手拿${it.n}。`);return}
  addItem(k,-1);const off=[S.eq[s]];if(it.slot==='weapon'&&it.hd===2&&S.eq.lh){off.push(S.eq.lh);S.eq.lh=null}
  for(const o of off)if(o)addItem(o);S.eq[s]=k;log('sys',`${S.name}換上了${nm(k)}${off[1]?`，${nm(off[1])}收回行囊`:''}。`);}
function refundRoute(){for(const id in S.skills){const sk=SK[id];if(!sk||(sk.adv&&sk.r!==S.route)){S.skp+=S.skills[id];delete S.skills[id];delete S.buffs[id]}}}
// 新角色的行動方針；「全部恢復成預設值」也用同一份
const newSet=cls=>({rules:{card:'stor'},skOnly:cls==='mg',afOn:true,fleeHp:30,fleeOne:true,sup:[{k:'red',lo:1,to:20},{k:'orange',lo:0,to:10},{k:'gust',lo:0,to:5}]});
function newChar(name,cls,g){
 PEND={};SPEND={};skTab='base';
 const c=CLS[cls];
 S={v:SAVE_V,name,g:SEX[g]?g:'f',cls,adv:false,route:null,blv:1,bexp:0,jlv:1,jexp:0,hp:1,sp:1,stats:{...c.stats},pts:12,skp:0,skills:{[c.first]:1},inv:{red:15,gust:5},stor:{},lock:{},newIt:{},eq:{rh:c.w,lh:cls==='sw'?'sh1':null,head:null,body:'ar1',legs:'lg1',foot:'ft1',acc1:null,acc2:null},zeny:300,map:'town',hunt:'meadow',buffs:{},form:['me'],running:false,wl:{},set:cleanSet(newSet(cls)),st:newSt(),speed:1,lastSave:Date.now()};
 migrate();const d=der();S.hp=d.maxhp;S.sp=d.maxsp;
}
// 存檔版本轉換：每次存檔格式改變就升 SAVE_V，並在這裡加一段「舊版 → 新版」的轉換。
// 讀到舊存檔時會先備份原檔，再依序執行每一段，最後標成最新版本。
const MIGR={
 2:s=>{if(s.blv>=LV_CAP)s.bexp=Math.min(s.bexp||0,bNext(s.blv))}, // v2：滿級後經驗不再無限累積
 3:s=>{s.home=s.home||'town'},                                         // v3：多地區與多城市（最後待過的城市）
 4:s=>{                                                               // v4：卡片分部位、孔數依裝備等級固定；放不下的卡片退回行囊
  const back={},ren={},fix=k=>{const it=IT(k);if(!it||it.t!=='eq')return[k,[]];const g=gi(k);if(!g.cards.length)return[k,[]];
   const keep=[],out=[],ho=slotsOf(it);for(const c of g.cards)(ITEMS[c].cs===it.slot&&keep.length<ho?keep:out).push(c);
   return out.length?[buildKey({...g,cards:keep},rf(k)),out]:[k,[]]};
  for(const sl in s.eq||{}){const k=s.eq[sl];if(!k)continue;const[n,o]=fix(k);if(n!==k){ren[k]=n;s.eq[sl]=n;o.forEach(c=>back[c]=(back[c]||0)+1)}}
  for(const box of[s.inv,s.stor])for(const k of Object.keys(box||{})){const[n,o]=fix(k);if(n===k)continue;const q=box[k];delete box[k];box[n]=(box[n]||0)+q;ren[k]=n;o.forEach(c=>back[c]=(back[c]||0)+q)}
  for(const id in s.loadout||{}){const lo=s.loadout[id];for(const sl in lo)if(ren[lo[sl]])lo[sl]=ren[lo[sl]]}
  for(const o of[s.lock,s.newIt])for(const k in o||{})if(ren[k]){o[ren[k]]=o[k];delete o[k]}
  s.inv=s.inv||{};let n=0;for(const c in back){s.inv[c]=(s.inv[c]||0)+back[c];n+=back[c]}if(n)s._cardBack=n},
 5:s=>{if(s.pt&&s.pt.lv0==null)s.pt.lv0=s.blv},                      // v5：隊伍成員實際參戰
 6:s=>{const r=s.set&&s.set.rules;if(r&&r.ref==='keep')r.ref='stor';s._v17=1},   // v6：節奏改版；淬火石變多，預設改存倉庫（鍛造坊會直接從倉庫扣）
 7:s=>{if(s.set)s.set._on=s.skillOn||{};delete s.skillOn;for(const p of s.prof||[])if(p&&p.set){p.set._on=p.on||{};delete p.on}for(const b of s.builds||[])if(b)delete b.on;s._v19=1},   // v7：技能欄的自動施展併入技能規則
 8:s=>{if(s.cls!=='mg')return;for(const o of[s,...(s.prof||[])])if(o&&o.set)o.set.skOnly=true;s._v24=1},   // v8：法師預設只用技能，傷害補強跟著調降
 9:s=>{                                                               // v9：委託與轉職試煉取消；進行中的委託照完成發報酬，交過的試煉材料退還
  const r={n:0,b:0,j:0,z:0,st:0,m:0};for(const q of(s.q&&s.q.active)||[]){const w=q&&q.rew;if(!w)continue;r.n++;for(const k of['b','j','z','st'])r[k]+=+w[k]||0}
  if(!s.adv&&s.jq&&s.jq.step===3){const it={sw:'ore',mg:'core',ar:'ash'}[s.cls];if(it){s.inv=s.inv||{};s.inv[it]=(s.inv[it]||0)+20;r.m=1}}
  for(const o of[s,...(s.prof||[])])if(o&&o.set){delete o.set.autoQ;delete o.set.autoClaim}
  delete s.q;delete s.jq;s._v29=r},
 10:s=>{s._v30=s.pt?String(s.pt.name||'隊伍'):1;s.pt=null;s.ptApp=null;s.party=[];s.mcs=[]},   // v10：改成自己雇用傭兵；電腦隊伍先收起來
 14:s=>{delete s.regs;if(s.reb)for(const c of s.mcs||[])c.pts=(c.pts||0)+REB_PTS*s.reb},   // v14：地區不再限等級；傭兵和主角共用轉生加成，補上轉生送的屬性點
 13:s=>{                                                              // v13：傭兵的行動方針和主角一樣完整；休息門檻和用哪些藥水，先照主角原本的
  for(const c of s.mcs||[])if(c.set&&s.set)mcCopySet(c.set,{...DEF_SET,...s.set})},
 12:s=>{                                                              // v12：鞋子獨立成一格；戴在飾品格的疾風靴移過去，第二雙退回行囊
  let n=0;const isF=k=>!!k&&!!IT(k)&&IT(k).slot==='foot',mv=(e,back)=>{if(!e)return;for(const sl of['acc1','acc2'])if(isF(e[sl])){const k=e[sl];if(back)e[sl]=null;else delete e[sl];if(!e.foot)e.foot=k;else if(back){back[k]=(back[k]||0)+1}n++}};
  s.inv=s.inv||{};mv(s.eq,s.inv);for(const c of s.mcs||[])mv(c.eq,s.inv);
  for(const m in s.loadout||{})mv(s.loadout[m]);if(s.bbk&&s.bbk.eq)mv(s.bbk.eq);s._v32=n||-1},
 11:s=>{let n=0;for(const c of s.mcs||[])if(c.set){for(const k of['agStat','agSkill'])if(c.set[k]==='route'){c.set[k]='off';n++}}if(n)s._v31=1},   // v11：傭兵的點數改由玩家分配；已經雇用的可以免費重置一次
 15:s=>{const ms=(s.mcs||[]).filter(c=>c.on);const rk=c=>c.pos==='front'?-1:c.pos==='back'?9:(c.adv?c.route==='tank'?0:c.cls==='sw'?1:c.route==='dps'?2:3:c.cls==='sw'?0:c.cls==='ar'?2:3);
  const all=[{id:'me',r:s.adv?s.route==='tank'?0:s.cls==='sw'?1:s.route==='dps'?2:3:s.cls==='sw'?0:s.cls==='ar'?2:3},...ms.map(c=>({id:c.id,r:rk(c)}))].sort((a,b)=>a.r-b.r);
  s.form=all.map(x=>x.id);for(const c of s.mcs||[])delete c.pos;s._v33=1}, // v15：1～4 號位隊伍陣型、鐵三角重塑、藥水冷卻與中高階藥水、傭兵分擔負重
 16:s=>{const rst=ch=>{if(!ch||!CLS[ch.cls])return;const f=CLS[ch.cls].first;let back=0;for(const id in ch.skills||{}){const v=ch.skills[id]||0;back+=id===f?Math.max(0,v-1):v}
   ch.skills={[f]:1};ch.skp=(ch.skp||0)+back;ch.buffs={};ch.freeRespec=true;if(ch.cls==='mg'&&ch.route==='sup'&&ch.set)ch.set.skOnly=false};
  rst(s);for(const c of s.mcs||[])rst(c);s.pbuffs={};s._v34=1}, // v16：全職業技能樹重製（9 招/派系＋前置樹）、多段傷害、5 人組隊、坐下恢復 1/3
};
function upgradeSave(s){const v0=s.v||1;if(v0>=SAVE_V)return s;
 emit('backup',v0,s);
 for(let v=v0+1;v<=SAVE_V;v++)if(MIGR[v])MIGR[v](s);s.v=SAVE_V;return s}
function migrate(){
 if(S.eq&&('weapon' in S.eq||'armor' in S.eq)){const o=S.eq;S.eq={rh:o.weapon||null,lh:null,head:null,body:o.armor||null,legs:null,foot:null,acc1:o.acc||null,acc2:null}}
 for(const s of EQS)if(!(s in S.eq))S.eq[s]=null;
 if(S.party&&S.party.length&&!S.party[0].pt&&!S.party[0].mc){const back=S.party.length*hireCost();S.zeny+=back;S._mercRefund=[S.party.length,back];S.party=[]}
 // 0.99：超過 90% 開始有負重懲罰，原本設在 90% 以上才回城的改成 85%
 if(!S.ovM){S.ovM=1;const f=t=>{if(t&&(t.wtPct==null||t.wtPct>=90))t.wtPct=85};f(S.set);for(const p of S.prof||[])f(p&&p.set)}
 // 0.99.8：HP、SP 的休息門檻分開。舊存檔照舊，SP 坐得比建議久的問一次要不要改
 if(!S.rsM){S.rsM=1;if(S.set&&(S.blv>1||S.st&&S.st.kills>0)){if(S.set.restTo==null)S.set.restTo=80;if(S.set.restToS==null)S.set.restToS=Math.max(S.set.restTo,Math.min(100,(S.set.restHp??40)+5));if(S.cls!=='mg'&&(S.set.rest>5||S.set.restToS>60))S.restAsk=1}}
 // 1.0：法師多了「法力護體」，老存檔的法師（含傭兵）可以再免費重置一次技能
 if(!S.v1M){S.v1M=1;if(S.blv>1||S.st&&S.st.kills>0){S._v100=1;if(S.cls==='mg'&&S.blv>=45)S.skF=1;for(const c of S.mcs||[])if(c.cls==='mg')c.rf={...c.rf,sk:0}}}
 S.home=CITY(S.home)?S.home:'town';
 S.mcs=S.mcs||[];S.mcx=S.mcx==='each'?'each':'even';for(const c of S.mcs){if(c.hair==null){let h=0;for(const x of String(c.id))h=(h*31+x.charCodeAt(0))%9973;c.hair=h%16;c.helm=false}c.set=cleanSet({...DEF_SET,...c.set});c.lv=c.blv;c.buffs=c.buffs||{};c.on=!!c.on;if(c.dead&&!(c.rt>0))c.rt=MC_RT;c.prof=Array.from({length:PROF_N},(_,i)=>{const p=c.prof&&c.prof[i];return p&&p.set?{n:String(p.n||`設定檔 ${i+1}`).slice(0,12),set:cleanSet(p.set)}:null});delete c.pos;if(!MC_TG[c.tg])c.tg='main';}
 S.goal=cleanGoal(S.goal);for(const c of S.mcs)c.goal=cleanGoal(c.goal);cleanDsp();
 if(!S.pt)S.party=mcActive();
 S.form=Array.isArray(S.form)?S.form:['me'];
 S.pt=S.pt||null;S.ibuf=S.ibuf||{};S.reb=S.reb||0;S.tal=S.tal||{};S.tw=S.tw||{best:0};S.loadout=S.loadout||{};S.builds=S.builds||[null,null,null];S.dmat=S.dmat&&typeof S.dmat==='object'?S.dmat:{};S.clsB=S.clsB&&typeof S.clsB==='object'?S.clsB:{};S.bbk=S.bbk||null;S.codex=S.codex||{};S.cards=S.cards||{};CBX=null;S.ptApp=S.ptApp||null;S.stor=S.stor||{};S.storX=clamp(Math.floor(+S.storX||0),0,STOR_X.length);delete S.lvw;S.lock=S.lock||{};S.newIt=S.newIt||{};S.set=cleanSet({...DEF_SET,...S.set});S.prof=S.prof||[];for(let i=0;i<PROF_N;i++){const p=S.prof[i];S.prof[i]=p&&p.set?{...p,n:String(p.n||`設定檔 ${i+1}`).slice(0,12),set:cleanSet(p.set)}:null}S.mst=S.mst||{};S.snap=S.snap&&typeof S.snap==='object'&&!Array.isArray(S.snap)?S.snap:{};S.irule=S.irule||{};S.ikeep=S.ikeep||{};S.st={...newSt(),...S.st};delete S.st.sk;S.buffs=S.buffs||{};S.adv=!!S.adv;S.gt=S.gt||0;S.bossT=S.bossT||{};
 S.party=S.party||[];S.pbuffs=S.pbuffs||{};S.ui={mini:true,big:false,scBig:true,names:true,mapOpen:false,...S.ui};for(const c of S.party){c.buffs=c.buffs||{};if(!SEX[c.g])c.g=NAMES_M.includes(c.name)?'m':'f'}
 if(!SEX[S.g])S.g='f';syncParty();formSync();
 if(S.adv&&!S.route){S.route=DEF_ROUTE[S.cls];S.freeRespec=true}
 for(const k in S.buffs)if(!SK[k])delete S.buffs[k];
 for(const k in S.pbuffs)if(!SK[k])delete S.pbuffs[k];
 for(const c of S.mcs||[]){for(const k in c.buffs)if(!SK[k])delete c.buffs[k];for(const id in c.skills||{})if(!SK[id]){c.skp=(c.skp||0)+c.skills[id];delete c.skills[id]}}
 for(const o of[S.inv,S.stor,S.lock,S.newIt,S.irule,S.ikeep])for(const k in o||{})if(!IT(k))delete o[k];
 for(const k in S.ibuf||{})if(!ITEMS[k]||ITEMS[k].t!=='buff')delete S.ibuf[k];
 for(const s of EQS)if(S.eq[s]&&!IT(S.eq[s]))S.eq[s]=null;
 for(const c of S.mcs||[])for(const s of EQS)if(c.eq&&c.eq[s]&&!IT(c.eq[s]))c.eq[s]=null;
 for(const m in S.loadout||{})for(const s in S.loadout[m])if(S.loadout[m][s]&&!IT(S.loadout[m][s]))S.loadout[m][s]=null;
 refundRoute();
 
}
// 開始一局：整理存檔、進入地圖、寫開場手記；離開期間有收穫時回傳 {off,q}，由畫面端決定怎麼顯示
function boot(fresh){
 A={ph:'idle',t:0,regT:0,potCD:0,mon:null,mv:0,loot:[],lastMon:null,rt:{},thr:{},trail:[],walk:[],mons:[],npcs:[]};
 const hadRoute=S.route,wasAdv=!!S.adv;
 migrate();
 {const sp=[S.px,S.py];enterMap(S.map);if(sp[0]!=null&&walkable(A.W,sp[0],sp[1])&&A.W.R[sp[1]*A.W.w+sp[0]]){S.px=sp[0];S.py=sp[1]}}
 if(fresh)log('sys',`晨鐘響了三聲，${S.name}的冒險手記從這一頁開始。先到「角色」分配屬性點，再按「出發冒險」，角色就會自己找怪、撿東西、回城補給。Lv 5 左右可以換到晨露花田，Lv 8 左右可以試試青苔森林，在「獵場」看得到哪裡適合你。Lv ${MC_SLOT[0]} 起可以到「傭兵」雇人一起冒險。`);
 else{if(S._mercRefund){log('party',`傭兵制度廢止了：${S._mercRefund[0]} 名傭兵解約離開，退還雇用費 ${S._mercRefund[1].toLocaleString()} 銀鐘幣。`,1);delete S._mercRefund}
  if(S._cardBack){log('sys',`卡片系統改版：卡片改成分部位、孔數改成依裝備等級固定。有 ${S._cardBack} 張插不下或部位不符的卡片退回了行囊，可以到鍛造坊重新插。`,1);delete S._cardBack}
  log('sys',`${S.name}的手記又翻開了新的一頁（版本 ${GAME_VER}）。地圖上現在看得到角色走動找怪；暫停冒險時，點地圖就能自己走過去，右上角還有小地圖。`);
  if(S._v17){delete S._v17;log('sys','遊戲節奏改版：範圍技能可以一次掃倒整群怪物、升級變快、好裝備掉得更多，強化最高到 +15。詳細說明在「指南」；掉落的裝備可以到「行動方針 → 整理」設定依詞條篩選、自動分解。',1)}
  if(S._v19){delete S._v19;log('sys',`技能的「自動施展」移到「行動方針 → 技能規則」了，原本關掉的技能一樣不會施放。另外連殺現在有加成，目前的氣勢是「${MOM[momK()].n}」，可以在「技能 → 連殺氣勢」換成別種。`,1)}
  if(S._v24){delete S._v24;log('sys',`法師改成預設「只用技能攻擊，不普通攻擊」，已經幫你打開。${S.adv?'':'練功會變快，所以二轉以前的傷害補強從 +65% 調成 −10%。'}可以在「行動方針 → 技能規則」關掉。`,1)}
  if(S._v29){const r=S._v29;delete S._v29;log('sys',`委託和轉職試煉都取消了，專心冒險就好；等級到了可以直接在「角色 → 轉職」選派系。${r.n?`進行中的 ${r.n} 件委託照完成發給報酬：經驗 ${r.b.toLocaleString()}、職業經驗 ${r.j.toLocaleString()}、${r.z.toLocaleString()} 銀鐘幣${r.st?`、淬火石 ×${r.st}`:''}。`:''}${r.m?'之前交出的試煉材料也退還了。':''}`,1);if(r.z)earn('委託結清',r.z);if(r.st)gain('stone',r.st);if(r.b||r.j)gainExp(r.b,r.j)}
  if(S._v31){delete S._v31;log('party','傭兵的素質和技能改成由你自己分配，之後升級的點數不會再自動用掉。已經雇用的傭兵，屬性和技能都可以各免費重置一次：到「角色」，上面切換成他，屬性頁最下面的「重置」。',1)}
  if(S._v32){const n=S._v32;delete S._v32;log('sys',`裝備多了「鞋子」這一格${n>0?'，原本戴在飾品格的疾風靴已經移過去，空出來的飾品格可以再戴一件':''}。市集買得到皮靴和鐵靴，其他鞋子從各地魔物身上掉落，也能在鍛造坊製作。`,1)}
  if(S._v30){const n=S._v30;delete S._v30;log('party',`組隊改成雇用傭兵了：到「傭兵」花銀鐘幣雇人，可以自己配點、選技能、給裝備、設定打法，同時最多帶 3 名。${n===1?'':`原本加入的「${n}」已經解散。`}`,1)}
  if(S._v33){delete S._v33;log('sys','平衡與陣型改版：職業分化為明確的鐵三角（坦高血防抗、輸出高傷脆皮、輔重團隊增益），星咒術士五屬性範圍、風行獵手普攻觸發獵鷹、狂刃戰士單體高瞬傷；「傭兵」新增隊伍陣型排列並由出戰傭兵分擔 50% 負重；藥水冷卻調整為 5 秒，潮鐘港與星冠城新增中高階藥水。',1)}
  if(S._v34){delete S._v34;log('sys','全職業技能樹重製（版本 0.89.0）：9 大派系全面重塑為各 9 招與前置技能樹（僅終極技需二轉職業 Lv 35），輔助專注隊伍增益／護盾／純減益、坦克保留 1 招功能技並強化群體牽制與援護、輸出取消單體外溢並加入隨技能等級成長的多段連擊演出；Lv 60 起開放第 4 名傭兵（5 人組隊、名冊擴至 8 人）；坐下恢復速度調降為 1/3 並改為每 2 秒平滑跳動。主角與傭兵已投入的技能點已全數退還，請到「技能」重新配點！',1)}
  if(S._v100){delete S._v100;log('sys',`戰鬥大改版（版本 1.0.0）：主動魔物看到隊伍就會衝過來，圍攻數量不再有上限，小心魔物爆走；菁英多了會帶手下的「首腦」，首領會召喚手下、半血後改變戰法；法師詠唱範圍魔法時被打到可能會中斷，記得帶前排，或學新技能「法力護體」。${S.skF||S.mcs.some(c=>c.cls==='mg')?'法師可以免費重置一次技能。':''}詳細說明在「指南」。`,1)}
  if(advOK()&&!S.advT){S.advT=1;log('sys','等級到了，可以轉職了！到「角色 → 轉職」選一條派系。',1)}
  if(wasAdv&&!hadRoute)log('sys',`你目前是${cn()}（${ROLE[S.route].n}）。可以到「技能」免費更換一次派系。`,1)}
 if(S.running){S.running=false;const off=(Date.now()-(S.lastSave||Date.now()))/1000,u=S.run;startRun();if(u&&u.led)S.run=u;   // 重新整理頁面不算新的一趟，明細接著記

  if(off>20){const r=quiet(off);log('sys',`離開的 ${durTxt(r.q.sec)}裡：${r.text}`,1);return{off,q:r.q}}}
 return null;
}
