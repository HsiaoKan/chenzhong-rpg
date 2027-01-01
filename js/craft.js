// ── 製作、附魔、重鑄、升品質、強化保護：讓材料有用途 ──
// 物品鍵的組成見 gear.js：基本代號[+強化][~品質數值:詞條][^屬性][@卡片]
Object.assign(ITEMS,{
 en_fire:{n:'火之附魔石',t:'craft',en:'火',price:500,w:1},
 en_water:{n:'水之附魔石',t:'craft',en:'水',price:500,w:1},
 en_wind:{n:'風之附魔石',t:'craft',en:'風',price:500,w:1},
 en_earth:{n:'地之附魔石',t:'craft',en:'地',price:500,w:1},
 en_holy:{n:'聖之附魔石',t:'craft',en:'聖',price:1200,w:1},
 en_dark:{n:'暗之附魔石',t:'craft',en:'暗',price:1200,w:1},
 powder:{n:'重鑄粉',t:'craft',price:150,w:.1},
 guard:{n:'守護卷軸',t:'craft',price:1200,w:1},
 hammer:{n:'精工之錘',t:'craft',price:2500,w:2},lhammer:{n:'傳說之錘',t:'craft',price:30000,w:2},
 lordheart:{n:'霸主之心',t:'craft',price:3000,w:.5},
 u_triad:{n:'三域王冠徽章',t:'eq',uniq:1,slot:'acc',b:{str:6,agi:6,vit:6,int:6,dex:6,luk:6},fx:{dmg:.12,eliteDmg:.12,resAll:.08,drop:.1,exp:.1},lv:60,price:150000,w:3}});
const CRAFT_D={lordheart:'首領的心臟，還帶著餘溫。武器和防具 +10 以後的強化要用，等級越高的首領越常留下（Lv 70 以上必掉）；也可以在鍛造坊用大量淬火石熔煉',powder:'在鍛造坊重新洗出裝備的隨機詞條（品質不變，可以鎖定想留的詞條）；分解裝備就能取得',guard:'強化失敗時自動消耗一張，強化等級不會下降',hammer:'在鍛造坊把裝備的品質提升一階（一般→優良→精工→極品）',lhammer:'在鍛造坊把極品裝備升為傳說（成功率 30%）。試煉塔第 50 層起每 10 層首次通過，以及每次轉生時取得，也可以在這裡用大量材料或三區王印打造'};
// 道具配方：材料 m、銀鐘幣 z（rk 為選填配方鍵，支援同一物品有多套配方；qty 為單次產量；tag 為王印兌換標籤）
const RECIPES=[
 {id:'en_fire',m:{core:15,ash:15},z:2000},{id:'en_water',m:{goo:50,fang:15},z:2000},{id:'en_wind',m:{wing:40,twig:20},z:2000},{id:'en_earth',m:{ore:40,shell:30},z:2000},
 {id:'en_holy',m:{dust:6,coin:2},z:5000},{id:'en_dark',m:{shard:6,coin:2},z:5000},
 {id:'powder',m:{cap:8,fur:8,moss:4},z:300},{id:'guard',m:{twig:20,moss:20,coin:2},z:3000},{id:'hammer',m:{ore:10,core:3,coin:2},z:5000},
 {id:'lhammer',m:{coin:40,stone:100,cr_holy:20,cr_dark:20},z:10000000},
 {id:'lordheart',m:{stone:300},z:500000,by:[1,10,50]},
 {rk:'seal_guard',id:'guard',tag:'王印兌換',m:{seal_r1:3},z:2000},
 {rk:'seal_powder',id:'powder',qty:10,tag:'王印兌換',m:{seal_r1:2},z:1000},
 {rk:'seal_exp',id:'sc_exp',tag:'王印兌換',m:{seal_r1:2,seal_r2:1},z:3000},
 {rk:'seal_drop',id:'sc_drop',tag:'王印兌換',m:{seal_r1:2,seal_r2:1},z:3000},
 {rk:'seal_hammer',id:'hammer',tag:'王印兌換',m:{seal_r2:3},z:5000},
 {rk:'seal_lhammer',id:'lhammer',tag:'三區王印',m:{seal_r1:10,seal_r2:10,seal_r3:10,lordheart:5},z:500000},
 {rk:'u_triad',id:'u_triad',eq:1,tag:'三區秘寶',m:{seal_r1:15,seal_r2:15,seal_r3:15,lordheart:10},z:300000}];
// 裝備配方：一般魔物會掉的裝備，都能用掉落牠的魔物材料加上同獵場的材料做出來（品質比照菁英掉落）
const EQ_RECIPES=[];
// 主、副材料的數量依裝備等級放大（古代硬幣本來就少，不放大）
const EQ_MUL=lv=>lv<=20?2:lv<45?4:lv<70?8:12;
{const seen=new Set();for(const mid in MAPS){const mp=MAPS[mid];if(mp.town)continue;
 const mats=[...new Set(mp.m.flatMap(id=>MON[id].d.filter(d=>ITEMS[d[0]]&&ITEMS[d[0]].t==='mat'&&d[0]!=='coin').map(d=>d[0])))];
 for(const id of mp.m)for(const[it]of MON[id].d){const I=ITEMS[it];if(!I||I.t!=='eq'||seen.has(it))continue;seen.add(it);
  const own=MON[id].d.find(d=>ITEMS[d[0]].t==='mat'&&d[0]!=='coin'),main=own?own[0]:mats[0],sec=mats.find(x=>x!==main)||main,m={};
  const x=EQ_MUL(I.lv);m[main]=(4+F(I.lv/6))*x;m[sec]=(m[sec]||0)+(2+F(I.lv/12))*x;if(I.lv>=40)m.coin=1+F((I.lv-40)/20);
  EQ_RECIPES.push({id:it,eq:1,m,z:Math.max(100,R(I.price*.6/100)*100),map:mid,main,sec})}}
 // 沒有配方用得到的材料：同一張獵場的配方，隔一個把副材料換成它
 const used=new Set([...RECIPES,...EQ_RECIPES].flatMap(r=>Object.keys(r.m)));
 for(const mid in MAPS){if(MAPS[mid].town)continue;const L=EQ_RECIPES.filter(r=>r.map===mid&&r.sec!==r.main);
  const un=[...new Set(MAPS[mid].m.flatMap(id=>MON[id].d.map(d=>d[0])))].filter(k=>ITEMS[k]&&ITEMS[k].t==='mat'&&!ITEMS[k].rare&&!used.has(k));
  un.forEach((k,j)=>L.forEach((r,i)=>{if(i%(un.length+1)!==j)return;const n=r.m[r.sec];delete r.m[r.sec];r.m[k]=n;r.sec=k}))}}
// 強化 +5 起每次多收的材料：該裝備配方的主材料；沒有配方的，用掉落它的獵場（首領看巢穴），再不然用等級最近的獵場
const refMatN=r=>r<4?0:r<7?20:r<10?50:100;
let REF_MAT=null;
function refMat(k){const id=bid(k);if(!REF_MAT){REF_MAT={};for(const r of EQ_RECIPES)REF_MAT[r.id]=r.main}
 if(REF_MAT[id])return REF_MAT[id];const lv=ITEMS[id].lv||1,ms=Object.keys(MAPS).filter(m=>!MAPS[m].town&&!MAPS[m].tower),mats=m=>MAPS[m].m.flatMap(x=>MON[x].d.map(d=>d[0])).filter(x=>CRAFT_MAT.has(x)&&x!=='coin'&&ITEMS[x].t==='mat');
 const at=ms.filter(m=>mats(m).length),mid=at.find(m=>MAPS[m].boss&&MON[MAPS[m].boss].d.some(d=>d[0]===id))||at.reduce((a,b)=>{const d=m=>{const[lo,hi]=mRange(m);return Math.abs((lo+hi)/2-lv)};return d(b)<d(a)?b:a});
 return REF_MAT[id]=mats(mid)[0]}
const HAMMER=[1,2,4],UPQ_RATE=[1,.8,.5,.3];   // 極品升傳說改用傳說之錘 1 把（成功率 30%）
const rcpOf=k=>RECIPES.find(r=>(r.rk||r.id)===k)||RECIPES.find(r=>r.id===k)||EQ_RECIPES.find(r=>r.id===k);
const rcpsOf=k=>[...RECIPES.filter(r=>r.id===k),...EQ_RECIPES.filter(r=>r.id===k)];
const CRAFT_MAT=new Set([...RECIPES,...EQ_RECIPES].flatMap(r=>Object.keys(r.m)));
const own=k=>(S.inv[k]||0)+(S.stor[k]||0);
function takeMat(k,n){dmUse(k,n);const a=Math.min(n,S.inv[k]||0);if(a)addItem(k,-a);n-=a;if(n>0){S.stor[k]-=n;if(S.stor[k]<=0)delete S.stor[k]}}
const canCraft=(r,n=1)=>S.zeny>=r.z*n&&Object.entries(r.m).every(([k,v])=>own(k)>=v*n);
// 依解析結果重組物品鍵
function buildKey(g,r){const q=g.q;return g.id+(r?'+'+r:'')+(q?'~'+q+String(R(g.roll*100)).padStart(3,'0')+(g.aff.length?':'+g.aff.map(([c,v])=>c+v).join('.'):''):'')+(g.el?'^'+g.el:'')+(g.cards.length?'@'+g.cards.join(','):'')}
function pickAffs(it,n,except=[]){const pool=Object.keys(AFF).filter(c=>affOK(c,it)&&!except.includes(c)),out=[];
 for(let i=0;i<n&&pool.length;i++){const tot=pool.reduce((s,c)=>s+(AFF[c].w||1),0);let r=Math.random()*tot,j=0;for(;j<pool.length-1;j++){r-=AFF[pool[j]].w||1;if(r<=0)break}
  const c=pool.splice(j,1)[0];out.push([c,Math.max(1,R(AFF[c].base*(.5+it.lv/50)*(.6+.4*Math.random())))])}return out}
const gclone=k=>{const g=gi(k);return{...g,aff:g.aff.map(a=>[...a]),cards:[...g.cards]}};
// ── 鍛造坊也能換成傭兵（WHO，見 mercui.js）：下面的動作和畫面包在 asMerc 裡，材料與銀鐘幣仍是主角的 ──
// smGuard：要不要用守護卷軸照主角的設定（傭兵身分下讀不到）
let smGuard=null;
const SM_WEAR=new Set(['refine','card','enchant','reforge']);
const inSm=f=>{const c=whoC();return c?asMerc(c,f):f()};
const whoT=()=>S.mc?`${S.name}的`:'';
// 傭兵身上沒有玩家給的裝備時的說明；自備的裝備不能鍛造
const smBare=()=>{const c=whoC();return c&&!Object.values(c.eq).some(Boolean)?`<p class="sub">${esc(c.name)}現在穿的都是自備的裝備，不能鍛造。先從行囊給他裝備。</p>${B('mcgear','去給他裝備',`data-k="${c.id}"`,false,'btn pri')}`:c?`<p class="sub">只列出你給${esc(c.name)}的裝備；材料、卡片和銀鐘幣從你這裡扣。</p>`:''};
// 強化保護、附魔、重鑄、升品質的實際動作（由 act 呼叫）
function doCraft(k,n){const r=rcpOf(k);if(!r||!svcOK('smith'))return;n=Math.max(1,Math.min(n||1,r.eq?1:99));if(!canCraft(r,n))return;
 pay('製作物品',r.z*n,n);for(const m in r.m)takeMat(m,r.m[m]*n);
 if(r.eq){const key=rollEq(r.id,'e');addItem(key);S.newIt[key]=1;smFxMake(k,key,1);log('sys',`✦ 鍛造師敲敲打打，做出了${qTag(key)}${nm(key)}！`,1)}
 else{const q=n*(r.qty||1);addItem(r.id,q);smFxMake(k,r.id,q);log('sys',`做出了 ${ITEMS[r.id].n} ×${q}。`)}}
function doEnchant(slot,st){const k=S.eq[slot],I=ITEMS[st];if(!k||!I||!I.en||!(own(st)>0)||!svcOK('smith'))return;const fee=(IT(k).lv||1)*100;if(S.zeny<fee)return;
 const g=gclone(k);g.el=I.en;pay('附魔',fee);takeMat(st,1);S.eq[slot]=buildKey(g,rf(k));log('sys',`✦ 附魔石化成一道光沒入${whoT()}${IT(k).n}，它現在帶有${I.en}屬性了。`,1)}
// 重鑄時鎖定的詞條：每鎖一條，重鑄粉加倍、手續費多一份；至少要留一條沒鎖
const RFL={};
const rfLocks=slot=>{const k=S.eq[slot],g=k?gi(k):null;return g?(RFL[WHO+slot]||[]).filter(c=>g.aff.some(a=>a[0]===c)).slice(0,Math.max(0,g.q-1)):[]};
const rfCost=(g,lv,n)=>({need:g.q*2**n,fee:rfgFee(lv)*(1+n)});
function rfToggle(slot,c){const a=rfLocks(slot),g=S.eq[slot]?gi(S.eq[slot]):null;if(!g)return;const i=a.indexOf(c);if(i>=0)a.splice(i,1);else if(a.length<g.q-1&&g.aff.some(x=>x[0]===c))a.push(c);RFL[WHO+slot]=a}
// ── 分解裝備：換成重鑄粉、淬火石與精工之錘；插了卡片的不能分解 ──
const SALV=[{powder:1},{powder:2},{powder:5,stone:1},{powder:12,stone:2},{powder:30,stone:4,hammer:2}],SALV_H=.3;   // 極品另有三成機率拿到一把精工之錘
// 強化過的退回一半淬火石：照「一路都成功」要用的顆數算，失敗多花的、霸主之心和銀鐘幣不退
const salvRef=k=>{let n=0;for(let r=rf(k);r-->0;)n+=refStone(r);return F(n/2)};
const canSalv=k=>IT(k).t==='eq'&&!gi(k).cards.length;
const salvTxt=(q,x)=>Object.entries({...SALV[q],...(x&&salvRef(x)?{stone:(SALV[q].stone||0)+salvRef(x)}:{})}).map(([k,n])=>`${ITEMS[k].n} ×${n}`).join('、')+(q===3?`、${R(SALV_H*100)}% 機率精工之錘 ×1`:'');
function salvGain(k,n){const q=qOf(k),o={};for(const m in SALV[q])o[m]=SALV[q][m]*n;const b=salvRef(k)*n;if(b)o.stone=(o.stone||0)+b;if(q===3)for(let i=0;i<n;i++)if(Math.random()<SALV_H)o.hammer=(o.hammer||0)+1;return o}
// 分解一批 [[物品鍵, 數量]…]，產物直接存進倉庫（放不下就進行囊）
function salvage(list,box=S.inv){const got={};let n=0;for(const[k,c0]of list){const c=Math.min(c0,box[k]||0);if(c<=0||!canSalv(k))continue;if(box===S.inv)addItem(k,-c);else if((box[k]-=c)<=0)delete box[k];led('salv',bid(k),c);n+=c;const o=salvGain(k,c);for(const m in o)got[m]=(got[m]||0)+o[m]}
 for(const m in got){if(S.stor[m]||storUsed()<storCap())S.stor[m]=(S.stor[m]||0)+got[m];else addItem(m,got[m])}
 if(n&&Q){Q.sv=(Q.sv||0)+n;const g=Q.svG||(Q.svG={});for(const m in got)g[m]=(g[m]||0)+got[m]}
 return{n,got}}
const gotTxt=g=>Object.entries(g).map(([k,n])=>`${ITEMS[k].n} ×${n.toLocaleString()}`).join('、');
// 分解分頁列出的裝備：比身上差或用不到、沒鎖定、沒插卡、沒放進裝備組
const salvList=()=>salvList0().filter(k=>!mcUse(k)&&!goalHold(k));
const salvList0=()=>Object.keys(S.inv).filter(k=>canSalv(k)&&!IT(k).uniq&&!S.lock[k]&&!loIn(k)&&eqGain(k)<=0);
function salvHTML(ok){const l=salvList().sort((a,b)=>qOf(a)-qOf(b)||IT(b).lv-IT(a).lv),lo=l.filter(k=>qOf(k)<=1&&!refKeep(k));
 let h=`<p class="sub">把用不到的裝備拆成材料。這裡只列出比身上差、或其他職業才能用的裝備；鎖定的、插了卡片的、裝備組裡的不會出現。想讓角色回城時自動分解，到「行動方針」的「整理」設定。</p>
  <p class="sub">${QN.map((q,i)=>`<b style="color:${QC[i]}">${q}</b>：${salvTxt(i)}`).join('<br>')}</p>
  <p>${['powder','stone','hammer'].map(k=>`${ITEMS[k].n} <b>${own(k).toLocaleString()}</b>`).join('　')}</p>`;
 h+=`<div class="crow">${B('salvall',`全部分解：一般與優良（${lo.reduce((a,k)=>a+S.inv[k],0)} 件）`,'',!ok||!lo.length,'btn sm pri')}</div>`;
 for(const k of l)h+=`<div class="row">${itIcon(k)}<div class="g"><b>${qTag(k)}${nm(k)}</b>${S.inv[k]>1?` ×${S.inv[k]}`:''}<br><small>${eqDesc(k)}</small></div>${B('salv','分解',`data-k="${k}"`,!ok)}</div>`;
 return h+(l.length?'':'<p class="sub">行囊裡沒有可以分解的裝備。</p>')}
function doReforge(slot){const k=S.eq[slot];if(!k||!svcOK('smith'))return;const g=gclone(k);if(!g.q)return;const lk=rfLocks(slot),{need,fee}=rfCost(g,IT(k).lv||1,lk.length);if(own('powder')<need||S.zeny<fee)return;
 takeMat('powder',need);pay('重鑄詞條',fee);{const nw=pickAffs(IT(k),g.q-lk.length,lk),old=g.aff;g.aff=old.map(a=>lk.includes(a[0])?a:nw.shift()).filter(Boolean).concat(nw)}S.eq[slot]=buildKey(g,rf(k));log('sys',`重鑄完成：${whoT()}${nm(S.eq[slot])}的詞條變成了「${g.aff.map(([c,v])=>fxText(affFx(c,v))).join('、')}」。`,1)}
const upqNeed=q=>q>=3?['lhammer',1]:['hammer',HAMMER[q]];
function doUpQ(slot){const k=S.eq[slot];if(!k||!svcOK('smith'))return;const g=gclone(k);if(g.q>=4)return;const[hm,need]=upqNeed(g.q),fee=upqFee(IT(k).lv||1,g.q);if(own(hm)<need||S.zeny<fee)return;
 takeMat(hm,need);pay('提升品質',fee);
 if(Math.random()>UPQ_RATE[g.q]){log('warn',`鍛造師搖搖頭：這次沒能提升${whoT()}${IT(k).n}的品質，${ITEMS[hm].n}碎掉了。`);return}
 g.q++;const[lo,hi]=QR[g.q];g.roll=Math.max(g.roll,(lo+F(Math.random()*(hi-lo+1)))/100);g.aff=g.aff.concat(pickAffs(IT(k),1,g.aff.map(a=>a[0])));
 S.eq[slot]=buildKey(g,rf(k));log('sys',`✦ 品質提升！${whoT()}${nm(S.eq[slot])}成為${QN[g.q]}品質，多了一條詞條。`,1)}

/* ---------- 鍛造坊的分頁（精簡為 2 大模式：單裝工坊 / 製作與分解） ---------- */
let smTab='gear',smOp='refine',smSlot='rh',smCraftSub='salv',smCraftOnly=false,smCraftKind='all',smEqCls='',smEqSlot='',smEqLv='';
const salvQ=new Set([0,1]);
// 「強化過的一律保留」開著時，批次操作都跳過強化過的裝備；單件分解不受影響
const refKeep=k=>S.set.keepRef&&rf(k)>0;
const salvPick=()=>salvList().filter(k=>salvQ.has(qOf(k))&&!refKeep(k));
// 一鍵分解要按兩次：記下第一次按時的清單，中間內容變了（例如又撿到裝備）就要重新確認
let salvArm='';const salvSig=l=>l.map(k=>k+'×'+S.inv[k]).sort().join('|');
const SM_TABS=[['gear','裝備鍛造'],['craft','製作與分解']];
const SM_SLOTS=['rh','lh','head','body','legs','foot','acc1','acc2'];
const EQ_LV_B=[['1-20','Lv 1–20'],['21-40','Lv 21–40'],['41-60','Lv 41–60'],['61-80','Lv 61–80'],['81-99','Lv 81–99']];
function eqMatchFilter(it,cls,slot,lv){
 if(!it||it.t!=='eq')return false;
 if(cls){
  if(cls==='_'){if(it.cls)return false}
  else if(cls.endsWith('!')){if(it.cls!==cls.slice(0,-1))return false}
  else if(it.cls&&it.cls!==cls)return false;
 }
 if(slot&&it.slot!==slot)return false;
 if(lv){
  const v=it.lv||1;
  if(lv==='fit'){if(v>S.blv)return false}
  else if(lv==='near'){if(v>S.blv+10||v<Math.max(1,S.blv-15))return false}
  else{const[lo,hi]=lv.split('-').map(Number);if(v<lo||(hi<99&&v>hi))return false}
 }
 return true;
}
const matLk=(k,label)=>`<button type="button" class="matlk" data-drop="${k}" title="點擊查看「${ITEMS[k]?ITEMS[k].n:label}」掉落與取得來源">${label||ITEMS[k].n}</button>`;
const matTxt=r=>Object.entries(r.m).map(([k,v])=>`<span class="${own(k)>=v?'':'warnt'}">${matLk(k)} ${own(k)}/${v}</span>`).join('、')+`・${r.z.toLocaleString()} 銀鐘幣`;
const rcpNeed=r=>canCraft({...r,z:0})?'':dspBtn(r.m);
function smithTabs(){sfPre();return`<div class="ctabs wrapt" role="tablist">${SM_TABS.map(([k,t])=>`<button type="button" class="chip" aria-pressed="${smTab===k}" data-a="stab" data-k="${k}">${t}</button>`).join('')}</div>`}

function smithGearHTML(ok){
 if(!S.eq[smSlot])smSlot=SM_SLOTS.find(s=>S.eq[s])||'rh';
 const res=`<div class="smres"><span>${matLk('stone')} <b>${own('stone').toLocaleString()}</b></span><span>${matLk('lordheart')} <b>${own('lordheart').toLocaleString()}</b></span><span>${matLk('powder')} <b>${own('powder').toLocaleString()}</b></span><span>${matLk('hammer')} <b>${own('hammer')}</b></span><span>${matLk('lhammer')} <b>${own('lhammer')}</b></span><span>銀鐘幣 <b>${S.zeny.toLocaleString()}</b></span></div>`;
 const list=SM_SLOTS.map(s=>{
  const k=S.eq[s],held=s==='lh'&&two(S.eq.rh),G=k?gi(k):null,ho=k?holes(k):0,E=k?elOf(k):'';
  const sub=k?[G.q?QN[G.q]:'一般',E?E+'屬':'',ho?`${G.cards.length}/${ho}孔`:''].filter(Boolean).join('・'):held?'雙手武器佔用':S.mc&&eqOf(S)[s]?'自備裝備（不可鍛造）':'未裝備';
  return`<button type="button" class="smsb${k?'':' emp'}" data-a="smslot" data-k="${s}" aria-pressed="${smSlot===s}">${k?itIcon(k,34):'<span class="iti ph"></span>'}<span class="smst"><b>${k?nm(k):SLOTN[s]}</b><small>${SLOTN[s]}・${sub}</small></span></button>`
 }).join('');
 const s=smSlot,k=S.eq[s];
 const ops=[['refine','強化'],['card','插卡'],['enchant','附魔'],['reforge','重鑄與升品']];
 let bench='';
 if(!k){
  bench=`<p class="sub">${s==='lh'&&two(S.eq.rh)?'右手拿著雙手武器，左手欄位無法鍛造。':'這個部位目前沒有可鍛造的裝備，請從左邊點選其他裝備。'}</p>`;
 }else{
  const opBar=`<div class="smops" role="tablist">${ops.map(([id,t])=>`<button type="button" class="chip" role="tab" data-a="smop" data-k="${id}" aria-pressed="${smOp===id}">${t}</button>`).join('')}</div>`;
  let body='';
  if(smOp==='refine')body=refineOneHTML(s,k,ok);
  else if(smOp==='card')body=cardOneHTML(s,k,ok);
  else if(smOp==='enchant')body=enchantOneHTML(s,k,ok);
  else body=reforgeOneHTML(s,k,ok);
  bench=`<div class="smhd">${itIcon(k,44)}<div><small class="sub">${SLOTN[s]}</small><br><b>${qTag(k)}${nm(k)}</b><br><small class="sub">${eqDesc(k)}</small></div></div>${opBar}${body}`;
 }
 return`${res}${smFxSeg()}<div class="smw"><div class="smsl" role="group" aria-label="選擇裝備">${list}</div><div class="smbench">${bench}</div></div>`;
}

// 一次強化到 +4：這幾級一定成功，直接把剩下幾次的費用加起來
const REF_SAFE=4,ref4Cost=k=>{let n=0,st=0,z=0;for(let r=rf(k);r<REF_SAFE;r++){n++;st+=refStone(r);z+=refFee(IT(k).lv||1,r)}return{n,st,z}};
function refineOneHTML(s,k,ok){
 if(s==='acc1'||s==='acc2')return'<p class="sub">飾品不能強化，可以切換到「插卡」「附魔」或「重鑄與升品」。</p>';
 const r=rf(k);
 if(r>=REF_MAX)return`<p><span class="pill gd">已達最高 +${REF_MAX}</span></p>`;
 const rate=REF_RATE[r],st=refStone(r),hc=refCore(r),fee=refFee(IT(k).lv||1,r),rn=refMatN(r),rm=rn?refMat(k):'';
 return`<div class="row" style="border:0;padding:4px 0"><div class="g"><b>${nm(k)}</b> → <b>${nm(setRf(k,r+1))}</b><br><small>強化後：${eqDesc(setRf(k,r+1))}</small><br><small>成功率 ${R(rate*100)}%</small> <span class="rate"><i style="width:${rate*100}%"></i></span><br><small>花費：${matLk('stone')} ×${st}、${hc?`<span class="${own('lordheart')<hc?'warnt':''}">${matLk('lordheart')} ×${hc}</span>、`:''}${rn?`<span class="${own(rm)<rn?'warnt':''}">${matLk(rm)} ×${rn}（有 ${own(rm).toLocaleString()}）</span>、`:''}${fee.toLocaleString()} 銀鐘幣</small></div><span class="crow">${rn&&own(rm)<rn?dspBtn({[rm]:Math.max(200,rn*4)}):''}${B('refine',`強化至 +${r+1}`,`data-k="${s}"`,!ok||own('stone')<st||own('lordheart')<hc||S.zeny<fee||rn&&own(rm)<rn,'btn pri')}</span></div>${(c=>c.n<2?'':`<div class="row ref4"><div class="g"><b>一次強化到 +${REF_SAFE}</b> <small>連續 ${c.n} 次，每次都一定成功</small><br><small>強化後：${eqDesc(setRf(k,REF_SAFE))}</small><br><small>共花費：<span class="${own('stone')<c.st?'warnt':''}">${matLk('stone')} ×${c.st}</span>、<span class="${S.zeny<c.z?'warnt':''}">${c.z.toLocaleString()} 銀鐘幣</span></small></div>${B('refine4',`一次到 +${REF_SAFE}`,`data-k="${s}"`,!ok||own('stone')<c.st||S.zeny<c.z,'btn pri')}</div>`)(ref4Cost(k))}
  <label class="ck"><input type="checkbox" data-s="useGuard" ${(smGuard??S.set.useGuard)?'checked':''}> 失敗時自動使用 ${matLk('guard')} 不降級（持有 ${own('guard')} 張）</label>${hc&&own('lordheart')<hc?`<p class="sub">${ITEMS.lordheart.n}不夠時，可以打首領取得，或到「製作與分解」用淬火石熔煉。</p>`:''}`;
}

function enchantOneHTML(s,k,ok){
 const st=Object.keys(ITEMS).filter(x=>ITEMS[x].en),E=elOf(k),fee=(IT(k).lv||1)*100;
 return`<p class="sub">目前：${E?(s==='rh'?`${E}屬性攻擊`:`${E}屬性抗性 +${R((RES_SLOT[IT(k).slot]||0)*100)}%`):'沒有屬性'}・手續費 ${fee.toLocaleString()} 銀鐘幣（附魔石在「製作與分解」做）</p>
  <p class="sub">${st.map(x=>`${matLk(x)} <b>${own(x)}</b>`).join('　')}</p>
  <div class="crow">${st.filter(x=>ITEMS[x].en!==E).map(x=>B('enchant',`改成${ITEMS[x].en}屬性（有 ${own(x)}）`,`data-k="${s}" data-m="${x}"`,!ok||!(own(x)>0)||S.zeny<fee,'btn sm')).join('')}</div>`;
}

function reforgeOneHTML(s,k,ok){
 const g=gi(k),lv=IT(k).lv||1,lk=rfLocks(s),c1=rfCost(g,lv,lk.length),f2=upqFee(lv,g.q);
 let h=`<p class="sub">點詞條可鎖定保留（每鎖 1 條重鑄粉加倍）。強化、屬性與卡片都會保留。</p>`;
 h+=g.aff.length?`<div class="crow">${g.aff.map(([c,v])=>{const on=lk.includes(c);return`<button type="button" class="chip afx" data-a="rflock" data-k="${s}" data-m="${c}" aria-pressed="${on}" ${!on&&lk.length>=g.q-1?'disabled':''}>${on?LOCKI+' ':''}${fxText(affFx(c,v))}<small>（最高 ${fxText(affFx(c,affMax(c,IT(k)))).replace(/^.*?([\d.]+%?)$/,'$1')}）</small></button>`}).join('')}</div>`:'<p class="sub">一般品質沒有隨機詞條，先升品就能獲得詞條。</p>';
 h+=`<div class="crow">${g.q?B('reforge',`重鑄${lk.length?`其餘 ${g.q-lk.length} 條`:'詞條'}（粉 ×${c1.need}、${c1.fee.toLocaleString()} 幣）`,`data-k="${s}"`,!ok||own('powder')<c1.need||S.zeny<c1.fee,'btn pri'):''}
  ${g.q<4?(()=>{const[hm,nd]=upqNeed(g.q);return B('upq',`升為${QN[g.q+1]}（${ITEMS[hm].n} ×${nd}、${f2.toLocaleString()} 幣、${R(UPQ_RATE[g.q]*100)}%）`,`data-k="${s}"`,!ok||own(hm)<nd||S.zeny<f2,'btn')})():'<span class="pill gd">已是傳說品質</span>'}</div>`;
 return h;
}

function cardOneHTML(s,k,ok){
 const cards=[...new Set([...Object.keys(S.inv),...Object.keys(S.stor)])].filter(c=>IT(c).t==='card'&&own(c)>0);
 const G=gi(k),ho=holes(k),fee=cardFee(IT(k).lv||1),sl=IT(k).slot,fit=cards.filter(c=>ITEMS[c].cs===sl);
 let h=`<p class="sub">卡片孔 <b>${G.cards.length} / ${ho}</b>${ho?`・鑲嵌手續費 ${fee.toLocaleString()} 銀鐘幣（插上後無法取下）`:'・這件裝備沒有卡片孔（Lv 25 起武器/盾/身有孔）'}</p>`;
 if(G.cards.length)h+=`<p class="sub">已鑲嵌：${G.cards.map(c=>`<b>${ITEMS[c].n}</b>（${fxText(CARD_FX[cardMon(c)])}）`).join('、')}</p>`;
 if(ho>G.cards.length){
  h+=fit.length?fit.map(c=>`<div class="tdr sm">${itIcon(c,36)}<div class="g"><b>${ITEMS[c].n}</b> ×${own(c)}<div class="afr">${cardFxChips(c)}</div></div>${B('card','插入',`data-k="${s}" data-m="${c}"`,!ok||S.zeny<fee)}</div>`).join(''):`<p class="sub">行囊和倉庫裡沒有可插進「${CSN[sl]}」的卡片。</p>`;
 }
 const cb=comboOf(S.eq),dup=cards.filter(c=>own(c)>=3&&!MON[ITEMS[c].mon].boss);
 h+=`<details class="au-fold" style="margin-top:6px" ${dk('cx')}><summary>卡片組合與 3 張兌換<small>${cb.length?`${cb.length} 組生效`:'無生效組合'}${dup.length?`・可兌換 ${dup.length} 種`:''}</small></summary><div class="au-fold-b">
  <p class="sub"><b>目前卡片組合：</b>${cb.length?cb.map(([mid,n])=>`${MAPS[mid].n}（${n} 張）：${comboTxt(mid)}`).join('；'):'尚無生效組合'}</p>
  <p class="sub"><b>重複卡 3 換 1</b>（手續費 ${CARDX_FEE.toLocaleString()} 銀鐘幣）：</p>
  ${cxHTML(ok)}
  ${dup.length?dup.map(c=>`<div class="row">${itIcon(c,40)}<div class="g"><b>${ITEMS[c].n}</b> ×${own(c)} <small>${CSN[ITEMS[c].cs]}・${REGIONS[cardReg(c)]?.n||''}</small></div>${B('cardx','3 張換 1 張',`data-k="${c}"`,!ok||S.zeny<CARDX_FEE)}</div>`).join(''):'<p class="sub">沒有 3 張以上的同種一般魔物卡片。</p>'}
 </div></details>`;
 return h;
}

function smithCraftPanel(ok){
 const tabs=`<div class="crow" style="margin:6px 0 10px">${[['salv','品質批次分解'],['craft','製作道具與裝備']].map(([k,t])=>`<button type="button" class="chip" data-a="smcsub" data-k="${k}" aria-pressed="${smCraftSub===k}">${t}</button>`).join('')}</div>`;
 return tabs+(smCraftSub==='salv'?salvBatchHTML(ok):craftHTML(ok));
}

function salvBatchHTML(ok){
 const l=salvList().sort((a,b)=>qOf(a)-qOf(b)||IT(b).lv-IT(a).lv);
 const pickL=salvPick(),arm=pickL.length&&salvArm===salvSig(pickL),rk=l.filter(refKeep).length,pickN=pickL.reduce((a,k)=>a+S.inv[k],0);
 const est={};for(const k of pickL){const q=qOf(k),c=S.inv[k];for(const m in SALV[q])est[m]=(est[m]||0)+SALV[q][m]*c;const b=salvRef(k)*c;if(b)est.stone=(est.stone||0)+b}
 let h=`<p class="sub">只列出比身上差或他職的未鎖定裝備（已插卡、裝備組內的會自動保護）。產物直接存進倉庫。強化過的會多退一半的淬火石。</p>
  <div class="smres"><span>${matLk('powder')} <b>${own('powder').toLocaleString()}</b></span><span>${matLk('stone')} <b>${own('stone').toLocaleString()}</b></span><span>${matLk('hammer')} <b>${own('hammer')}</b></span></div>
  <div class="salv-q">${[0,1,2,3].map(q=>{const cnt=l.filter(k=>qOf(k)===q&&!refKeep(k)).reduce((a,k)=>a+S.inv[k],0);return`<label><input type="checkbox" data-a="salvq" data-k="${q}" ${salvQ.has(q)?'checked':''}><b style="color:${QC[q]}">${QN[q]}</b>（${cnt} 件）</label>`}).join('')}</div>
  <div class="crow">${B('salvqgo',arm?`確定分解 ${pickN} 件？`:`一鍵分解已勾選（${pickN} 件）`,'',!ok||!pickN,arm?'btn hot':'btn pri')}${pickN?`<small class="sub">預計獲得：${gotTxt(est)}${pickL.some(k=>qOf(k)===3)?'（極品另有 30% 機率得精工之錘）':''}</small>`:''}</div>${rk?`<p class="sub">有 ${rk} 種強化過的裝備不會一起分解，要拆請按那一件的「分解」。</p>`:''}${(n=>n?`<p class="sub">替傭兵留下 ${n} 種：他們穿了會更好，沒有列在這裡。</p>`:'')(salvList0().length-l.length)}`;
 for(const k of l)h+=`<div class="row">${itIcon(k)}<div class="g"><b>${qTag(k)}${nm(k)}</b>${S.inv[k]>1?` ×${S.inv[k]}`:''}<br><small>${eqDesc(k)}${salvRef(k)?`・分解退回淬火石 ×${salvRef(k)}`:''}</small></div>${B('salv','分解',`data-k="${k}"`,!ok)}</div>`;
 return h+(l.length?'':'<p class="sub">行囊裡沒有可以分解的裝備。</p>');
}

function craftHTML(ok){
 const loN=Math.max(1,S.blv-15),hiN=S.blv+10;
 const eqPool=smCraftKind==='eq'?[...RECIPES.filter(r=>r.eq),...EQ_RECIPES]:EQ_RECIPES;
 const eqBase=smCraftKind==='eq'
  ?eqPool.filter(r=>eqMatchFilter(ITEMS[r.id],smEqCls,smEqSlot,smEqLv)).sort((a,b)=>(ITEMS[a.id].lv||0)-(ITEMS[b.id].lv||0)||ITEMS[a.id].n.localeCompare(ITEMS[b.id].n,'zh-Hant'))
  :EQ_RECIPES.filter(r=>{const I=ITEMS[r.id];return I.lv<=hiN&&I.lv>=loN&&(!I.cls||I.cls===S.cls)});
 const items=RECIPES.filter(r=>!smCraftOnly||canCraft(r)),eqShow=eqBase.filter(r=>!smCraftOnly||canCraft(r));
 const sealItems=items.filter(r=>r.tag),normItems=items.filter(r=>!r.tag);
 const rcpRow=r=>{const I=ITEMS[r.id],rk=r.rk||r.id,q=r.qty>1?` ×${r.qty}`:'',desc=r.eq?eqDesc(r.id):(I.en?`替裝備附上${I.en}屬性`:CRAFT_D[r.id]||itNote(r.id));
  const btns=r.eq?B('craft','製作',`data-k="${rk}" data-n="1"`,!ok||!canCraft(r),'btn sm pri'):`<span class="mkb">${(r.by||[1,5]).map(n=>B('craft',`做 ${n}`,`data-k="${rk}" data-n="${n}"`,!ok||!canCraft(r,n))).join('')}</span>`;
  return`<div class="row">${itIcon(r.id)}<div class="g">${matLk(r.id,`<b>${I.uniq?'✦ ':''}${I.n}${q}</b>`)}${r.tag?` <span class="pill gd">${r.tag}</span>`:''} <small>（有 ${r.eq?mapDropCount(r.id,S.inv)+mapDropCount(r.id,S.stor):own(r.id)}）${desc}</small><br><small>${matTxt(r)}</small></div><span class="crow">${rcpNeed(r)}${btns}</span></div>`};
 let h=`<div class="ifl">${[['all','全部'],['item','道具與王印'],['eq','裝備']].map(([k,t])=>`<button type="button" class="chip" data-a="smckind" data-k="${k}" aria-pressed="${smCraftKind===k}">${t}</button>`).join('')}<label class="ck" style="margin-left:auto"><input type="checkbox" data-a="smconly" ${smCraftOnly?'checked':''}> 只顯示材料足夠</label></div>`;
 if(smCraftKind==='eq'){
  const clsOpts=[['','不限職業'],...Object.entries(CLS).map(([k,c])=>[k,`${c.n}能用`]),...Object.entries(CLS).map(([k,c])=>[k+'!',`僅${c.n}專用`]),['_','各職業通用']];
  h+=`<div class="lkrow-eq" style="margin:6px 0 8px">
   <label class="${smEqCls?'on':''}"><small>職業</small><select id="smEqCls" data-a="smeqcls" aria-label="依職業篩選裝備配方">${clsOpts.map(([k,t])=>`<option value="${k}" ${smEqCls===k?'selected':''}>${t}</option>`).join('')}</select></label>
   <label class="${smEqSlot?'on':''}"><small>部位</small><select id="smEqSlot" data-a="smeqslot" aria-label="依部位篩選裝備配方"><option value="">不限部位</option>${ESLOT.map(s=>`<option value="${s}" ${smEqSlot===s?'selected':''}>${ESN[s]}</option>`).join('')}</select></label>
   <label class="${smEqLv?'on':''}"><small>等級</small><select id="smEqLv" data-a="smeqlv" aria-label="依等級篩選裝備配方"><option value="">不限等級</option><option value="near" ${smEqLv==='near'?'selected':''}>適合目前等級（Lv ${loN}–${hiN}）</option><option value="fit" ${smEqLv==='fit'?'selected':''}>目前可穿（≤ Lv ${S.blv}）</option>${EQ_LV_B.map(([k,t])=>`<option value="${k}" ${smEqLv===k?'selected':''}>${t}</option>`).join('')}</select></label>
   <button type="button" id="smEqClr" class="btn sm" data-a="smeqclr"${smEqCls||smEqSlot||smEqLv?'':' hidden'}>清除篩選</button>
  </div>`;
 }
 if(smCraftKind!=='eq'){
  h+=`<h3>王印兌換與終極秘寶 <small class="sub">擊敗各區首領取得王印（${matLk('seal_r1')} ${own('seal_r1')}・${matLk('seal_r2')} ${own('seal_r2')}・${matLk('seal_r3')} ${own('seal_r3')}）</small></h3>`+(sealItems.length?sealItems.map(rcpRow).join(''):'<p class="sub">目前沒有材料足夠的王印兌換配方。</p>');
  h+=`<h3>道具</h3>`+(normItems.length?normItems.map(rcpRow).join(''):'<p class="sub">目前沒有材料足夠的道具配方。</p>');
 }
 if(smCraftKind!=='item'){
  const eqSub=smCraftKind==='eq'?`共 ${eqShow.length} 件`:`Lv ${loN}～${hiN}・<button type="button" class="matlk" data-a="smckind" data-k="eq">查看全部裝備與篩選</button>`;
  h+=`<h3>裝備 <small class="sub">${eqSub}</small></h3>`+(eqShow.length?eqShow.map(r=>{const I=ITEMS[r.id],rk=r.rk||r.id;return`<div class="row">${itIcon(r.id)}<div class="g">${matLk(r.id,`<b>${I.uniq?'✦ ':''}${I.n}</b>`)}${r.tag?` <span class="pill gd">${r.tag}</span>`:''} <small>${eqDesc(r.id)}${r.map?'・'+MAPS[r.map].n:''}</small><br><small>${matTxt(r)}</small></div><span class="crow">${rcpNeed(r)}${B('craft','製作',`data-k="${rk}" data-n="1"`,!ok||!canCraft(r))}</span></div>`}).join(''):`<p class="sub">${smCraftOnly?'目前沒有材料足夠且符合條件的裝備配方。':'沒有符合篩選條件的裝備配方。'}</p>`);
 }
 return h;
}
