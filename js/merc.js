/* ---------- 傭兵：花錢雇用、自己培養的隊員 ----------
 S.mcs 是傭兵名冊；S.party 是目前出戰的人（由 syncParty 從名冊挑出來）。
 傭兵物件的欄位和主角 S 同名（blv、stats、skills、eq、set…），所以能直接當成戰鬥角色計算；
 需要用到主角專用的函式或介面時，用 asMerc(c, f) 暫時把 S 換成「傭兵的角色資料＋共用的行囊、銀鐘幣、地圖」。 */
const MC_MAX=8,MC_SLOT=[10,25,45,60],MC_GAP=20,MC_TG={main:'和主角打同一隻',side:'先清旁邊的怪'};
// 隊伍陣型（1～5 號位，由前至後）：不附帶額外攻防數值，純粹透過仇恨梯度、軟保護接敵權重與交戰距離分工
const FORM_THR=[2.2,1.4,.85,.55,.35],FORM_W=[50,23,13,8,6];
const formRank=x=>{const r=x.adv?x.route:x.cls==='sw'?'tank':x.cls==='mg'?'sup':'dps';if(r==='tank')return 0;if(x.cls==='sw')return 1;return r==='dps'?2:3};
function formSync(){if(!S)return[];const act=['me',...squad().map(c=>c.id)],set=new Set(act);
 let f=Array.isArray(S.form)?S.form.filter((id,i,a)=>set.has(id)&&a.indexOf(id)===i):[];
 const miss=act.filter(id=>!f.includes(id));
 for(const id of miss){const x=byId(id),rk=x?formRank(x):2;let at=f.length;for(let i=0;i<f.length;i++){const y=byId(f[i]);if(y&&formRank(y)>rk){at=i;break}}f.splice(at,0,id)}
 return S.form=f}
const formOrder=()=>formSync().map(byId).filter(Boolean);
const formSlot=x=>{if(!S||allies().length<=1)return 0;const id=x&&(x.mc||x.comp)?x.id:'me';const f=Array.isArray(S.form)&&S.form.length===allies().length?S.form:formSync();const i=f.indexOf(id);return i>=0?i:0};
const formThr=ch=>!S||allies().length<=1?1:FORM_THR[clamp(formSlot(ch),0,FORM_THR.length-1)];
// 照站位排序：1 號位（最前面）在最上面
const formSort=(L,f)=>{const o=formOrder();return L.sort((a,b)=>o.indexOf(f(a))-o.indexOf(f(b)))};
function formMove(id,d){const f=formSync(),i=f.indexOf(id),j=i+d;if(i<0||j<0||j>=f.length)return false;[f[i],f[j]]=[f[j],f[i]];S.form=f;return true}
const MC_KEYS=['name','g','hair','helm','cls','adv','route','blv','bexp','jlv','jexp','hp','sp','stats','pts','skp','skills','eq','buffs','set','freeRespec','advT','comp','mc','tg','curP','rf','prof','ail','goal'],MC_SET=new Set(MC_KEYS);
// 帶傭兵時：每多一人，總經驗 +100%（所以均分時每個人都拿到和單人一樣多）；怪物每多一人多的血量（mcHp），低等 +10%，Lv 34 起約 +72%；Lv 40 以上人越多加得越重；傭兵造成的傷害倍率（Lv 50 起和一般隊員一樣是 85%）
const MC_EXP=1,mcHp=(lv,n)=>{const r=clamp((lv-40)/35,0,1);return MC_HPL(lv)*(1+.3*r*(n-2))};
const MC_HPL=lvT([[18,.1],[34,.72],[55,.78],[75,1.05],[95,1.35]]);
// 帶傭兵時，獵場的一般怪與菁英每多一人多的攻擊（首領與試煉塔不套用，仍是 PT_ATK）
const mcAtk=lvT([[14,.1],[26,.2],[39,.22],[50,.5],[65,.82],[80,1.18],[95,1.55]]);
// 同樣只在帶傭兵時：命中加多少、攻擊間隔乘多少。出手勤、打得中，但每一下不會太重，後排才不會突然倒下
const MCHK={v:.5},mcHit0=lvT([[18,0],[34,.25],[65,.36],[90,.5]]),mcHit=lv=>mcHit0(lv)*MCHK.v,mcAsp=lvT([[18,1],[34,.75],[65,.66],[90,.56]]);
const mcUp=m=>m.n>1&&!S.pt&&m.kind!=='boss'&&!m.tw;
// 血量變厚、打倒的隻數變少，每隻的經驗與掉落跟著補回來（n 是人數；MC_RWP 依實測調到練功速度和改之前差不多）
const MC_RWP=1.1,mcRw=(lv,n)=>{if(n<2)return 1;const r=clamp((lv-40)/35,0,1),o=(.1+.3*r)*(1+.3*r*(n-2));return((1+mcHp(lv,n)*(n-1))/(1+o*(n-1)))**MC_RWP};
const mcDmg=lv=>.7+.15*clamp((lv-20)/30,0,1);
// 同時能出戰幾名：依主角等級開放；轉生過就全部開放
const mcSlots=()=>{const l=S.reb?LV_CAP:S.blv;return MC_SLOT.filter(v=>l>=v).length};
// 雇用費：大約是該等級掛機一小時的收入
const mcCost=lv=>R((4000*lv+60*lv*lv)/1000)*1000;
let mcArm='',mcList='mine';   // 傭兵名冊的分頁與解雇確認
const mcById=id=>(S.mcs||[]).find(c=>c.id===id);
// ── 現在看的是誰：WHO 空字串是主角，其餘是傭兵 id。角色、技能、行動方針、鍛造坊共用，換選單時會記得 ──
let WHO='';
const whoC=()=>WHO&&WHO!=='_merc'?mcById(WHO)||(WHO='',null):null,WHO_P=new Set(['char','skill','set']);
const mcView=()=>WHO_P.has(P)?whoC():null;
let pendId=null;   // 畫面上暫配的點數屬於哪位傭兵；null 是主角
// 可以出戰的人：等級不能比主角高（主角轉生後，等級高的先待命），再依名冊順序取到名額滿為止
const mcActive=()=>(S.mcs||[]).filter(c=>c.on&&c.blv<=S.blv&&!dspIn(c)).slice(0,mcSlots());
const setOf=x=>x===S?S.set:x.mc?x.set:null;
const mcJMax=c=>c.adv?70:50,mcJNext=c=>{const t=c.adv?EXP_J2:EXP_J1;return t[clamp(c.jlv,1,t.length)-1]};
// ── 裝備：玩家給的裝備優先；沒給的部位，傭兵穿自己的基本裝備（隨等級換新，解雇時帶走） ──
const MC_BASE={};
function mcBase(cls,route,lv,oneHand){const key=`${cls}|${route}|${lv}|${oneHand?1:0}`;if(MC_BASE[key])return MC_BASE[key];const eq=compEq(cls,lv,route||DEF_ROUTE[cls]);
 if(oneHand&&two(eq.rh)){let b=null;for(const k in ITEMS){const it=ITEMS[k];if(it.t==='eq'&&it.slot==='weapon'&&it.cls===cls&&it.hd!==2&&it.lv<=lv&&!it.b&&(!b||it.lv>ITEMS[b].lv))b=k}if(b)eq.rh=b}
 if(Object.keys(MC_BASE).length>400)for(const k in MC_BASE)delete MC_BASE[k];return MC_BASE[key]=eq}
function mcEq(c){const g=c.eq,e={...mcBase(c.cls,c.route,c.blv,!!g.lh&&!g.rh)};for(const s in g)if(g[s])e[s]=g[s];if(two(e.rh))e.lh=null;return e}
const eqOf=ch=>ch.mc?mcEq(ch):ch.eq;
// ── 暫時以傭兵的身分執行 f ──
function asMerc(c,f){const S0=S,O={...S0};for(const k of MC_KEYS)if(k in c)O[k]=c[k];else delete O[k];O.id=c.id;O.bbk=null;O.st={who:{me:((S0.st||{}).who||{})[c.id]||newWho()},dmg:0};const g0=S0g;S0g=S0g||S0;S=O;
 try{return f()}finally{S=S0;S0g=g0;for(const k in O)if(MC_SET.has(k))c[k]=O[k];else if(k!=='bbk'&&k!=='st'&&k!=='id')S0[k]=O[k];for(const k of MC_KEYS)if(!(k in O))delete c[k];c.lv=c.blv}}
// 引擎替傭兵自動配點、學技能：不動到玩家正在畫面上暫配的點數
function mcGrow(c){if(mcView()===c&&(hasPend()||spSum()))return;const p=PEND,s=SPEND,P0=P;P=null;PEND={};SPEND={};try{asMerc(c,auGrow0)}finally{PEND=p;SPEND=s;P=P0}}
// 新傭兵：屬性點和技能點都留著給玩家自己分配。auto=true 時直接照派系配好（只有測試用）
function mcNew(cls,g,route,lv,name,auto){const adv=lv>=ADV.blv,jlv=adv?Math.max(1,memJlv(lv,true)):Math.min(50,lv);let pts=12+(adv?10:0);for(let l=2;l<=lv;l++)pts+=3+F(l/5);pts+=REB_PTS*(S.reb||0);   // 主角轉生過幾次，新傭兵就有幾次的加成
 const c={id:'c'+Date.now().toString(36)+F(Math.random()*1e4),mc:1,comp:1,on:true,name,g,hair:F(Math.random()*16),helm:false,cls,adv,route:adv?route:null,blv:lv,lv,bexp:0,jlv,jexp:0,hp:1,sp:1,stats:{...CLS[cls].stats},pts,skp:(adv?49:0)+jlv-1,skills:{[CLS[cls].first]:1},
  eq:{rh:null,lh:null,head:null,body:null,legs:null,foot:null,acc1:null,acc2:null},buffs:{},dead:false,rt:0,tg:'main',prof:Array(PROF_N).fill(null),set:cleanSet({skOnly:cls==='mg'&&route!=='sup',agStat:auto?'route':'off',agSkill:auto?'route':'off',agEquip:true,hpPot:30,spPot:0})};
 if(auto){MUTE=true;try{mcGrow(c)}finally{MUTE=false}}const d=der(c);c.hp=d.maxhp;c.sp=d.maxsp;return c}
const mcNames=g=>{const L=g==='m'?[...NAMES_M,'艾德','羅文','奧托','馬丁','盧卡','西恩','布倫','哈肯']:[...NAMES_F,'瑪雅','艾達','凡妮','莉茲','羅珊','黛西','伊芙'],u=new Set([S.name,...S.mcs.map(c=>c.name)]);return L.filter(n=>!u.has(n))};
function mcHireBad(lv){if(S.blv<MC_SLOT[0])return`主角到 Lv ${MC_SLOT[0]} 才能雇用傭兵`;if(S.mcs.length>=MC_MAX)return`名冊最多 ${MC_MAX} 人，先解雇一位再來`;if(lv>S.blv)return'不能雇用比主角高等的傭兵';if(S.zeny<mcCost(lv))return'銀鐘幣不夠';return''}
// 休息門檻和用哪些藥水：新傭兵先照主角的，之後各自調整
function mcCopySet(t,s=S.set){t.hpOrd=s.hpOrd;t.useIt={...s.useIt}}
function mcHire(cls,g,route,lv,name){lv=clamp(F(+lv)||1,1,LV_CAP);if(!CLS[cls]||!SEX[g]||!ROLE[route]||mcHireBad(lv))return null;const z=mcCost(lv);pay('雇用傭兵',z);
 const c=mcNew(cls,g,route,lv,(name||'').trim().slice(0,8)||mcNames(g)[0]||'傭兵');c.on=mcActive().length<mcSlots();mcCopySet(c.set);S.mcs.push(c);syncParty();
 log('party',`${c.name}（Lv ${c.blv} ${mcCn(c)}）簽下契約，${c.on?'成了隊伍的一員':'先在城裡待命'}。雇用費 ${z.toLocaleString()} 銀鐘幣。`,1);return c}
const mcCn=c=>c.adv?rName(c.cls,c.route):CLS[c.cls].n;
function mcFire(id){const c=mcById(id);if(!c)return;dspLeave(id);{const w=(S.st.who||{})[id];if(w)w.n=c.name}const back=[];for(const s in c.eq)if(c.eq[s]){addItem(c.eq[s]);back.push(nm(c.eq[s]));c.eq[s]=null}
 S.mcs=S.mcs.filter(x=>x!==c);syncParty();log('party',`${c.name}揮手道別，契約到此為止。${back.length?`借給${c.name}的裝備都還回來了：${back.join('、')}。`:''}`,1)}
function mcToggle(id){const c=mcById(id);if(!c)return;if(dspIn(c)){emit('toast',`${c.name}正在派遣中，先召回派遣隊`);return}if(c.on)c.on=false;else{if(mcActive().length>=mcSlots()&&c.blv<=S.blv){emit('toast',`現在最多同時帶 ${mcSlots()} 名傭兵，先讓一位待命`);return}c.on=true}
 syncParty();log('party',c.on?`${c.name}${S.party.includes(c)?'加入了隊伍。':`等級比主角高，先待命，等主角到 Lv ${c.blv} 就會歸隊。`}`:`${c.name}留在城裡待命。`)}
// 跟著主角轉生：回到 Lv 1、屬性重配，技能、職業等級和設定都保留（S.reb 要先加好）
function mcRebirth(c){rebGear(c.eq);Object.assign(c,{blv:1,lv:1,bexp:0,stats:{...CLS[c.cls].stats},pts:12+REB_PTS*S.reb,buffs:{},ail:null,dead:false,rt:0})}
// ── 經驗 ──
// 隊伍裡等級最高和最低差超過 MC_GAP 級就不能均分
const mcSpread=()=>{const l=allies().map(x=>x===S?S.blv:x.blv||x.lv);return Math.max(...l)-Math.min(...l)};
const mcEach=()=>S.mcx==='each'||mcSpread()>MC_GAP;
// 貢獻：傷害六成、承受傷害兩成、治療兩成；最近的戰鬥佔比較重。沒有人治療（或挨打）時，那一份併回傷害
function ctb(x,i,v){if(!(v>0)||S.pt||!A)return;const o=A.ctb||(A.ctb={}),k=aid(x),e=o[k]||(o[k]=[0,0,0]);e[i]+=v}
function ctbShare(ids){const o=A.ctb||{},W=[.6,.2,.2],t=[0,0,0];for(const k of ids)for(let i=0;i<3;i++)t[i]+=(o[k]||[0,0,0])[i];const w=[...W];for(let i=1;i<3;i++)if(!t[i]){w[0]+=w[i];w[i]=0}
 if(!t[0]){if(!t[1]&&!t[2])return()=>1/ids.length;const u=(t[1]?W[1]:0)+(t[2]?W[2]:0);return k=>((t[1]?W[1]*(o[k]||[0,0,0])[1]/t[1]:0)+(t[2]?W[2]*(o[k]||[0,0,0])[2]/t[2]:0))/u}
 return k=>{const e=o[k]||[0,0,0];return w[0]*e[0]/t[0]+(w[1]?w[1]*e[1]/t[1]:0)+(w[2]?w[2]*e[2]/t[2]:0)}}
const ctbFade=()=>{const o=A.ctb;if(o)for(const k in o)for(let i=0;i<3;i++)o[k][i]*=.97};
// 某位傭兵打倒這種魔物、分到比例 sh 時的經驗
const mcExp=(c,mlv,expM,sh,dExp,mapId=S.map)=>Math.max(1,R(mEXP(mlv)*lvMul(mlv,c.blv)*expM*sh*(1+dExp)*(mft(mapId).exp||1)*(MAPS[mapId].xp||1)*(1+REB_EXP*(S.reb||0))));
function mcGain(c,b,j,boss){if(Q){const o=Q.mx||(Q.mx={}),e=o[c.id]||(o[c.id]=[0,0]);if(!boss){e[0]+=b;e[1]+=j}(Q.mlv||(Q.mlv={}))[c.id]??=c.blv}
 c.bexp+=b;c.jexp+=j;let up=false;const cap=Math.min(LV_CAP,S.blv);
 while(c.blv<cap&&c.bexp>=bNext(c.blv)){c.bexp-=bNext(c.blv);c.blv++;c.pts+=3+F(c.blv/5);up=true}
 if(up){c.lv=c.blv;log('exp',`✧ ${c.name}成長到 Lv ${c.blv}。`,1)}let ju=false;
 while(c.jlv<mcJMax(c)&&c.jexp>=mcJNext(c)){c.jexp-=mcJNext(c);c.jlv++;c.skp++;ju=true}
 if(ju)log('exp',`✧ ${c.name}的職業等級升到 Lv ${c.jlv}。`);
 c.bexp=Math.min(c.bexp,bNext(c.blv));if(c.jlv>=mcJMax(c))c.jexp=Math.min(c.jexp,mcJNext(c));
 if(!up&&!ju)return;mcGrow(c);if(!c.dead){const d=der(c);c.hp=d.maxhp;c.sp=d.maxsp}
 if(!c.adv&&c.blv>=ADV.blv&&c.jlv>=ADV.jlv&&!c.advT){c.advT=1;log('party',`${c.name}可以轉職了！到「角色 → 轉職」切換成他選派系。`,1);notify('gain',`${c.name}可以轉職了`,'到「角色 → 轉職」切換成他選派系','adv'+c.id)}
 emit('refresh')}
// 有沒有等玩家處理的事：可以轉職，或自動分配關著而且還有點數可用
const mcPts=c=>c.pts>0&&Object.keys(c.stats).some(k=>c.stats[k]<99&&sCost(c.stats[k])<=c.pts)?c.pts:0,mcSkp=c=>c.skp||0;
const mcTodo=c=>mcAdvOK(c)||mcPts(c)>0||mcSkp(c)>0;
const mcAdvOK=c=>!c.adv&&c.blv>=ADV.blv&&c.jlv>=ADV.jlv;
// ── 自動換裝：主角用不到、傭兵穿了會變強的裝備（可傳入新掉落候選清單 cand，避免重掃整個行囊） ──
function mcEquip(cand,st){if(!A||A.ph==='fight')return;const src=cand||Object.keys(S.inv);if(!src.length&&!st)return;if(st)OFF_CAP=der().cap;const hm=S.set.agEquip?.5:0,hb=st?upBox(S):null,sg=st?Object.keys(S.stor).filter(k=>IT(k).t==='eq'&&!noTouch(k)&&!(canEq(k)&&upG(S,hb,k)>hm)):[];for(const c of[...S.party,...dspMcs()]){if(!c.mc||!c.set.agEquip)continue;
  const L=src.filter(k=>S.inv[k]>0&&IT(k).t==='eq'&&!S.lock[k]&&!loIn(k)&&(!IT(k).cls||IT(k).cls===c.cls)&&c.blv>=needLv(k)&&!(eqGain(k)>(S.set.agEquip?.5:0))&&eqGainOf(c,k)>.5),cb=sg.length?upBox(c):null,x0=sg.filter(k=>S.stor[k]&&(!IT(k).cls||IT(k).cls===c.cls)&&c.blv>=needLv(k)),x=x0.some(k=>upG(c,cb,k)>.5)?x0:[];
  if(L.length||x.length)asMerc(c,()=>auEquip([...new Set([...L,...x])],x.length?2:0))}}
// ── 打誰：選「先清旁邊的怪」時，找主角目標 2 格內的另一隻 ──
function mcTarget(x,m){if(!x.mc||x.tg!=='side')return m;const r=rt(x);let e=r.side;if(!e||e.dead||e.hp<=0||e===m||!A.mons.includes(e)||cheb(e.x,e.y,m.x,m.y)>2&&!(A.pk||[]).includes(e)){if(r.cast)return m;e=null;let bd=9;
  for(const o of A.mons){if(o===m||o.dead||o.kind==='boss'||!eligible(o))continue;const v=cheb(o.x,o.y,m.x,m.y);if((v<=2||(A.pk||[]).includes(o))&&v<bd){bd=v;e=o}}r.side=e}
 if(!e)return m;if(!e.splashed){prepMon(e);e.splashed=true}e.dist=m.dist;e.los=m.los;return e}
