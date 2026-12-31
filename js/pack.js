/* ---------- 群怪 ----------
 A.pk：除了正在對付的 A.mon 以外，已經纏上隊伍的魔物。會自己走過來、自己出手，打倒目標後接著對付牠們。
 誰會加入：被波及或被打到還沒倒的、附近的主動魔物（含前來助陣或被打鬥驚動的主動魔物）；非主動魔物在未受到攻擊或波及前不會主動出手。
 單隻的攻擊比正面那隻輕（單人 PK_ATK、帶傭兵 PK_ATKM）；首領戰只有牠召來的手下，試煉塔不會有。 */
const PK_ATK=.35,PK_ATKM=.5,PK_NEAR=7,PK_AG=.4,PK_HELP=.5,PK_HR=7,PK_AOE=5,MC_STEP=.18,MC_LEASH=14;
// 圍攻數量不設上限：看到隊伍的主動怪都會衝過來，拉太多就會爆走
const pkMax=()=>999;
// 這麼多隻同時圍攻就算爆走
const PK_RIOT=8,RIOT=[PK_RIOT,20,40,80];
// 圍攻的變化寫進冒險手記：爆走每衝過一階寫一次（一分鐘內同一階不重複）、平息時寫最多幾隻；一般包圍最多一分鐘寫一次
function pkLog(n){const r=A.rio||(A.rio={k:0,mx:0,s:0,t:-1e9,rt:-1e9,lk:0}),k=RIOT.filter(v=>n>=v).length;
 if(k>r.k){r.k=k;if(k>r.lk||S.gt-r.rt>60){r.rt=S.gt;r.lk=k;log('warn',`魔物爆走！${n} 隻魔物同時圍攻！`,1)}}
 if(r.k){r.mx=Math.max(r.mx,n);if(n<5){if(S.hp>0)log('sys',`魔物爆走平息了，最多同時被 ${r.mx} 隻圍攻。`);r.k=r.mx=0}}
 else if(n>=2){if(!r.s&&S.gt-r.t>60){r.t=S.gt;log('warn',`陷入包圍：另有 ${n} 隻魔物圍攻。`)}r.s=1}
 else r.s=0}
// 新手地圖的魔物比較少互相幫忙，爆走的機率低一點
const helpK0=lvT([[15,.35],[40,1]]),helpK=e=>helpK0(MON[e.id].lv);
// 範圍傷害波及得到：目標 2 格內；已經圍上來的擠在一起，放寬到 PK_AOE 格
const inAoe=(e,m)=>{const v=cheb(e.x,e.y,m.x,m.y);return v<=2||v<=PK_AOE&&!!A.pk&&A.pk.includes(e)};
// 首領戰只會有牠召來的手下
const pkOff=()=>!!A.tw,pkBoss=()=>!!(A.mon&&A.mon.kind==='boss');
// 召喚手下：在主人身邊現身，直接加入圍攻；主人是首領時，主人倒下手下就散去
function slaveCall(m,n,ids){let k=0;for(let i=0;i<n;i++){const L=[];for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)if((dx||dy)&&walkable(A.W,m.x+dx,m.y+dy))L.push([m.x+dx,m.y+dy]);if(!L.length)break;const p=pick(L),e={uid:++UID,id:pick(ids),x:p[0],y:p[1],hx:p[0],hy:p[1],kind:'normal',var:null,dead:false,rt:0,slave:m.uid};A.mons.push(e);if(pkJoin(e))k++;else A.mons=A.mons.filter(q=>q!==e)}return k}
// 受了傷的會追得更遠（PK_CHASE 格），沒受傷的離開 12 格就算了
const PK_CHASE=24,pkHurt=e=>!e.dead&&e.hp>0&&e.hp<e.max;
const pkLive=()=>{const P=A.pk||[];if(!P.length)return A.pk=P;const M=P.length>6?new Set(A.mons):null;return A.pk=P.filter(e=>{if(e.dead||e===A.mon||!(M?M.has(e):A.mons.includes(e)))return false;const ok=eligible(e)&&cheb(e.x,e.y,S.px,S.py)<=(pkHurt(e)?PK_CHASE:12);if(!ok)pkGone(e,'離隊伍太遠，跟丟了');return ok})};
// 附近受了傷的都會追上來，不會自己走開（名額滿了就等有空位再補上）
function pkWound(){if(pkOff()||pkBoss())return;for(const e of A.mons)if(pkHurt(e)&&e!==A.mon&&!A.pk.includes(e)&&cheb(e.x,e.y,S.px,S.py)<=12){if(A.pk.length>=pkMax())return;pkJoin(e)}}
// 還有魔物圍著就不能坐下休息，先打完
function pkBusy(){pkLive();pkWound();return A.pk.length}
// 受了傷卻沒倒下就離開的，手記寫一行；不寫的話看起來像被打死了卻沒有經驗
const pkGone=(e,why)=>{if(!Q&&pkHurt(e))log('battle',`${mName(e)}還沒倒下，${why}，沒有經驗。`)};
function pkClear(why){if(A.rio)A.rio.k=A.rio.mx=A.rio.s=0;if(why)for(const e of A.pk||[])if(e!==A.mon)pkGone(e,why);A.pk=[];A.tire=false}
function pkJoin(e,why){if(pkOff()||pkBoss()&&!e.slave||e===A.mon||e.dead||!(e.hp===undefined||e.hp>0)||e.kind==='boss'||!eligible(e))return false;const L=A.pk||(A.pk=[]);if(L.includes(e)||L.length>=pkMax())return false;
 if(!e.splashed){prepMon(e);e.splashed=true}
 const rear=MON[e.id].lv>=45&&living().length>1?living().filter(y=>formSlot(y)>0):[],sly=rear.length>0&&Math.random()<MPR.sly,ini=sly?pick(rear):softTarget(e),back=living().length>1&&formSlot(ini)>0;
 Object.assign(e,{angry:true,mAcc:0,atkT:back?rnd(.85,1.2):rnd(.2,1),taunt:null,chg:0,cT:9,ini,iniT:sly?MPR.slyT:4,ambush:back});A.pk.push(e);
 if(why)log('battle',`${mName(e)}${why}${back?`（${sly?'繞過前排，緊盯':'盯上'}後排 ${nmOf(ini)}！）`:''}`);
 if(back)emit('packWarn',{m:e,tgtId:aid(ini),tgtName:nmOf(ini)});
 return true}
// 軟保護初始目標：群怪與主動怪進場時依 1～4 號位權重與距離加權鎖定，前排吸收多數火力但高壓時後排仍有風險
function softTarget(e){const lv=living();if(lv.length<=1)return lv[0]||S;
 const ws=lv.map(y=>{const p=mcAt(y),w=FORM_W[clamp(formSlot(y),0,FORM_W.length-1)]||7;return w/(1+cheb(p[0],p[1],e.x,e.y)*.08)});
 let r=Math.random()*ws.reduce((a,b)=>a+b,0);for(let i=0;i<lv.length;i++){r-=ws[i];if(r<=0)return lv[i]}return lv[0]}
// 目標的位置：主角在 S.px,S.py；有獨立交戰位置的傭兵用 rt(x).at
const mcAt=x=>x!==S&&rt(x).at||[S.px,S.py];
function pkStep(dt,D){if(pkOff()){if(A.pk&&A.pk.length)pkClear();return}
 pkLog((A.pk||[]).length);
 const m=A.mon;A.pkT=(A.pkT||0)+dt;if(A.pkT>=.5){A.pkT=0;
  pkLive();pkWound();
  // 想休息時不再引來新的，打完眼前的就坐下；密集型獵場更容易觸發群怪圍攻
  const dn=mft().dens?1.45:1.15;
  if(!A.tire&&!pkBoss()&&A.pk.length<pkMax()){const In=new Set(A.pk);for(const e of A.mons){if(e===m||In.has(e)||e.dead||e.kind==='boss'||!MON[e.id].ag||(e.ign||0)>S.gt)continue;
   if(cheb(e.x,e.y,S.px,S.py)<=sightOf(e)&&(cheb(e.x,e.y,S.px,S.py)<=1||los(A.W,S.px,S.py,e.x,e.y)))pkJoin(e,'發現了隊伍，衝了過來。');
   else if(m&&m.angry&&cheb(e.x,e.y,m.x,m.y)<=PK_HR&&Math.random()<PK_HELP*helpK(e)*dn*(e.id===m.id?1:.45))pkJoin(e,e.id===m.id?'見同伴遭到攻擊，衝過來助陣。':'被打鬥聲引了過來。')}}}
 for(const e of pkLive()){if(e.iniT>0)e.iniT-=dt;if(e.taunt){e.taunt.t-=dt;if(e.taunt.t<=0)e.taunt=null}mTickDeb(e,dt);const tg=target(e),p=mcAt(tg);
  if(cheb(e.x,e.y,p[0],p[1])>1){e.mAcc+=dt;while(e.mAcc>=e.spd&&cheb(e.x,e.y,p[0],p[1])>1){e.mAcc-=e.spd;monStep(e,p[0],p[1])}}
  else{const sl=1-mDeb(e,'slow');e.atkT-=dt*sl;if(e.atkT<=0){e.atkT=Math.max(.05,e.atkT+e.aspd);monAtk(e,tg)}}
  if(e.hp<=0&&!e.dead)sweep([e]);if(S.hp<=0&&!A.hd||!living().length)return}}
// 有魔物倒下時，附近的主動魔物會被驚動（同種的比較容易）
function pkAlarm(m){if(pkOff()||A.tire||m.kind==='boss')return;for(const e of A.mons)if(e!==m&&!e.dead&&e.kind!=='boss'&&MON[e.id].ag&&(e.ign||0)<=S.gt&&cheb(e.x,e.y,m.x,m.y)<=PK_HR&&Math.random()<PK_HELP*helpK(e)*(e.id===m.id?1:.5))pkJoin(e,'被同伴倒下的動靜驚動，衝了過來。')}
// 打倒目標後，先對付已經圍上來的（優先獵物排最前，再來是最近的）
function pkNext(){pkBusy();const L=A.pk;if(!L.length)return false;const v=e=>(S.set.pri[e.id]?-100:0)+cheb(e.x,e.y,S.px,S.py);const e=L.reduce((a,b)=>v(b)<v(a)?b:a);engage(e,true);log('battle',`${mName(e)}緊接著撲了上來。`);return true}
// ── 傭兵交戰走位：前鋒與近戰自己上前接敵；後排遠程跟隨到進入射程且有視線後留在後方輸出，不被近戰主角拖進怪堆 ──
const mcGo=(x,t)=>x.mc&&!A.tw&&(cheb(t.x,t.y,S.px,S.py)<=MC_LEASH||A.mon&&cheb(t.x,t.y,A.mon.x,A.mon.y)<=2&&cheb(A.mon.x,A.mon.y,S.px,S.py)<=MC_LEASH);
function mcWalk(x,t,rng){const r=rt(x),p=mcAt(x),W=A.W,rg=Math.max(1,rng||1);
 const ok=(a,b)=>{const d=cheb(a,b,t.x,t.y);return d<=rg&&(d<=1||los(W,a,b,t.x,t.y))};
 if(ok(p[0],p[1])){r.path=null;return}
 let q=r.path;
 if(!q||!q.length||r.pFor!==t.uid||!ok(q[q.length-1][0],q[q.length-1][1])||!canGo(W,p[0],p[1],q[0][0]-p[0],q[0][1]-p[1])){
  q=bfs(W,p[0],p[1],ok,1500)||bfs(W,p[0],p[1],(a,b)=>cheb(a,b,t.x,t.y)<=1,1500);r.path=q;r.pFor=t.uid}
 if(q&&q.length){r.at=q.shift();return}
 r.at=null;r.path=null}
// 主角往目標推進時：已經進入射程且有視線的後排遠程傭兵留在原地輸出；1 號位不固定在後方
function mcPinBack(e){if(!e||A.tw)return;const d=cheb(S.px,S.py,e.x,e.y);
 if(d>9||d>1&&!los(A.W,S.px,S.py,e.x,e.y))return;
 for(const c of squad()){if(!c.mc||c.dead||rt(c).at)continue;const sl=formSlot(c),rg=c.cls==='mg'?5:CLS[c.cls].range;if(sl>0&&rg>1&&d<=rg)rt(c).at=[S.px,S.py]}}
// 換目標時：離新目標比主角還近的前線留在前面，其餘回到隊伍基準點
function mcRegroup(e){for(const c of squad()){const r=rt(c);if(r.at&&(cheb(r.at[0],r.at[1],S.px,S.py)>MC_LEASH||!e||cheb(S.px,S.py,e.x,e.y)>MC_LEASH||cheb(r.at[0],r.at[1],e.x,e.y)>=cheb(S.px,S.py,e.x,e.y)))r.at=null;r.mvA=0;r.path=null}}
