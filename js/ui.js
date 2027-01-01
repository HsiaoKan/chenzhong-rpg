/* ---------- 面板 ---------- */
const PN={char:'角色',skill:'角色',party:'角色',inv:'行囊',stor:'行囊',tidy:'整理行囊',team:'全隊換裝',smith:'鍛造坊',shop:'市集',map:'獵場',lookup:'掉落查詢',set:'行動方針',help:'冒險指南',codex:'獵場',sys:'系統設定',status:'隊伍狀態總覽'};
let mapTop='hunt',lkQ='',lkCat='all',lkReg='',lkSrc='',lkCls='',lkSlot='',lkLv='',lkSel='',lkSetSel=0;
let DROP_IDX=null,SET_META=null;
function setMeta(){
 if(SET_META)return SET_META;
 return SET_META=SETS.map((s,i)=>{
  const mid=Object.keys(MAPS).find(m=>MAPS[m].boss===s.boss)||'';
  const lvs=s.items.map(k=>ITEMS[k]?.lv||1);
  return{i,s,boss:MON[s.boss]||null,map:mid,rg:mid?regOf(mid):'',minLv:Math.min(...lvs),maxLv:Math.max(...lvs)};
 });
}
function dropIndex(){
 if(DROP_IDX)return DROP_IDX;
 const m={};const add=(k,row)=>{if(!ITEMS[k])return;(m[k]||(m[k]=[])).push(row)};
 for(const mid in MAPS){
  const mp=MAPS[mid];if(mp.town)continue;const rg=regOf(mid);
  for(const id of mp.m){const T=MON[id];if(!T)continue;for(const[k,r,q]of T.d)add(k,{map:mid,rg,mon:id,boss:false,rate:r,qty:q||0,lv:T.lv,el:T.el})}
  if(mp.boss&&MON[mp.boss]){const T=MON[mp.boss];for(const[k,r,q]of T.d)add(k,{map:mid,rg,mon:mp.boss,boss:true,rate:r,qty:q||0,lv:T.lv,el:T.el})}
 }
 for(const k in m)m[k].sort((a,b)=>(b.rate||1)-(a.rate||1)||a.lv-b.lv);
 return DROP_IDX=m;
}
function dropListItems(){
 const idx=dropIndex(),q=lkQ.trim().toLowerCase();
 return Object.keys(ITEMS).filter(k=>{
  const it=ITEMS[k];if(!it||!it.n)return false;
  if(q){const hay=(it.n+(it.uniq?' 特有秘寶 首領秘寶':'')+(it.rare?' 首領稀有材料 王印':'')+(it.fx?' '+fxText(it.fx):'')).toLowerCase();if(!hay.includes(q))return false}
  if(lkCat==='mat'&&it.t!=='mat')return false;
  if(lkCat==='eq'&&it.t!=='eq')return false;
  if(lkCat==='card'&&it.t!=='card')return false;
  if(lkCat==='other'&&!/use|buff|ref|craft/.test(it.t))return false;
  if(lkCat==='eq'&&!eqMatchFilter(it,lkCls,lkSlot,lkLv))return false;
  const rows=idx[k]||[];
  if(lkReg&&!rows.some(r=>r.rg===lkReg))return false;
  if(lkSrc==='drop'&&!rows.length)return false;
  if(lkSrc==='boss'&&!rows.some(r=>r.boss))return false;
  if(lkSrc==='uniq'&&!it.uniq&&!it.rare)return false;
  if(lkSrc==='craft'&&!rcpsOf(k).length&&!it.buy)return false;
  return rows.length>0||!!it.buy||rcpsOf(k).length>0||it.t==='mat'||it.t==='craft'||it.t==='ref';
 }).sort((a,b)=>{
  const ia=ITEMS[a],ib=ITEMS[b],oa=DROP_ORD[ia.t]??9,ob=DROP_ORD[ib.t]??9;
  if(lkSrc==='uniq'&&(!!ib.uniq!==!!ia.uniq))return(ib.uniq?1:0)-(ia.uniq?1:0);
  if(oa!==ob)return oa-ob;
  return (ia.lv||0)-(ib.lv||0)||(ia.price||0)-(ib.price||0)||ia.n.localeCompare(ib.n,'zh-Hant');
 });
}
function dropDetailHTML(k,inPop){
 k=bid(k);const it=ITEMS[k];if(!it)return'<p class="sub">找不到這項物品的資料。</p>';
 const idx=dropIndex(),rows=(idx[k]||[]).filter(r=>!lkReg||inPop||r.rg===lkReg);
 const bN=mapDropCount(k,S.inv),sN=mapDropCount(k,S.stor),rcps=rcpsOf(k);
 const shops=it.buy?Object.values(REGIONS).filter(r=>supSold(k,r.city)).map(r=>MAPS[r.city].n):[];
 const elCry=/^cr_(fire|water|wind|earth|holy|dark)$/.exec(k);
 const elName=elCry?{fire:'火',water:'水',wind:'風',earth:'地',holy:'聖',dark:'暗'}[elCry[1]]:'';
 const tag=it.uniq?' <span class="pill gd">✦ 首領特有秘寶</span>':it.rare?' <span class="pill bl">✦ 首領稀有材料</span>':'';
 let h=`<div class="mdrop-eh">${itIcon(k,40)}<div class="g"><b>${it.uniq?'✦ ':''}${it.n}</b>${tag} <small class="pill">行囊 ${bN}・倉庫 ${sN}</small><br><small class="sub">${mapDropInfo(k)}</small></div>${inPop?`<button type="button" class="btn sm" data-a="lkopen" data-k="${k}">在查詢開啟</button>`:''}</div>`;
 if(it.uniq&&it.fx)h+=`<div class="lkset-bar"><small><b>✦ 秘寶固有特效</b>：${fxText(it.fx)}（自動受保護，回城預設存倉，一鍵清理與分解不會誤刪）</small></div>`;
 if(it.t==='eq'&&SET_OF[k]!=null){const si=SET_OF[k],st=SETS[si];h+=`<div class="lkset-bar"><small>屬於 <b>${st.n}套裝</b>（${Object.keys(st.fx).map(n=>`${n} 件 ${fxText(st.fx[n])}`).join('；')}）</small><button type="button" class="btn sm" data-a="lksetgo" data-k="${si}">查看套裝</button></div>`}
 // 魔物與地圖掉落
 h+=`<h3 style="margin:4px 0 0">魔物掉落（${rows.length} 處）</h3>`;
 if(rows.length){
  h+=`<div>`+rows.map(r=>{
   const T=MON[r.mon],mp=MAPS[r.map],rt=r.qty?`必掉 ×${r.qty}`:`${(r.rate*100).toFixed(r.rate<.001?3:r.rate<.01?2:r.rate<.05?1:0)}%`;
   const lock=S.pt&&S.pt.map!==r.map,dg=r.boss?['','']:dspDrop(k,r.map);
   return`<div class="lksrc"><div class="mpic">${monPic(T,r.boss?'boss':'normal',42)}</div><div class="g"><b>${T.n}</b> <small style="display:inline">Lv ${T.lv}</small> ${elPill(T.el)}${r.boss?' <span class="pill gd">首領</span>':''}<small>${mp.n}（${mp.r}）・掉落率 <b>${rt}</b></small>${dg[1]?`<small class="sub">${dg[1]}</small>`:''}</div><div class="crow">${dg[0]}${B('lkgo','看獵場',`data-k="${r.map}"`,false,'btn sm')}${B('hunt','前往',`data-k="${r.map}"`,busy()||lock,'btn sm pri')}</div></div>`;
  }).join('')+`</div>`;
 }else{
  h+=`<p class="sub" style="margin:0">沒有一般魔物或首領直接掉落這項物品。</p>`;
 }
 // 特殊／其他取得途徑
 const ex=[];
 if(k==='stone')ex.push('所有獵場的<b>菁英怪</b>都有 30% 機率掉落，各獵場<b>首領</b>必掉；分解精工以上裝備也可取得。');
 if(elName)ex.push(`所有獵場出現的<b>${elName}屬性變種魔物</b>（約 45% 機率掉落）。`);
 if(k==='powder'||k==='hammer')ex.push('在<b>鍛造坊 → 製作與分解</b>分解多餘裝備可取得。');
 if(k==='lhammer')ex.push('試煉塔第 50 層起每 10 層首次通關、每次轉生可獲得，亦可在鍛造坊用材料或三區王印打造。');
 if(it.rare){const uses=RECIPES.filter(r=>r.m[k]);if(uses.length)ex.push(`可在鍛造坊「王印兌換」製作：${uses.map(r=>`${matLk(r.id)}${r.qty>1?` ×${r.qty}`:''}`).join('、')}。`)}
 if(shops.length)ex.push(`市集購買（${it.buy.toLocaleString()} 銀鐘幣）：${shops.join('、')}。`);
 for(const r of rcps)ex.push(`鍛造坊製作${r.tag?`（${r.tag}${r.qty>1?` ×${r.qty}`:''}）`:''}：${matTxt(r)}`);
 if((k==='stone'||elCry)&&dspOpen()&&S.mcs.length&&!S.pt){const m=dspPlan({[k]:own(k)+1});if(m)h+=`<div class="crow" style="margin:6px 0">${B('dspto',`派傭兵去${MAPS[m.id].n}採`,`data-k="${m.id}|${k}"`,false,'btn sm')}<small class="sub">各獵場都有，先選了等級最接近的；帶回打到的一半。</small></div>`}
 if(ex.length)h+=`<h3 style="margin:4px 0 0">其他取得途徑與用途</h3>`+ex.map(t=>`<p class="sub" style="margin:2px 0">• ${t}</p>`).join('');
 return h;
}
function dropListSets(){
 const idx=dropIndex(),q=lkQ.trim().toLowerCase();
 return setMeta().filter(m=>{
  const{s,boss,map,rg,minLv}=m,mp=map?MAPS[map]:null;
  if(q){
   const hay=[s.n,s.n+'套裝',boss?.n||'',mp?.n||'',...s.items.map(k=>ITEMS[k]?.n||''),...Object.values(s.fx).map(f=>fxText(f))].join(' ').toLowerCase();
   if(!hay.includes(q))return false;
  }
  if(lkReg&&rg!==lkReg&&!s.items.some(k=>(idx[k]||[]).some(r=>r.rg===lkReg)))return false;
  if(lkCls){
   const its=s.items.map(k=>ITEMS[k]).filter(Boolean);
   if(lkCls==='_'){if(its.filter(it=>!it.cls).length<2)return false}
   else if(lkCls.endsWith('!')){const c=lkCls.slice(0,-1);if(!its.some(it=>it.cls===c))return false}
   else if(its.filter(it=>!it.cls||it.cls===lkCls).length<2)return false;
  }
  if(lkSlot&&!s.items.some(k=>ITEMS[k]?.slot===lkSlot))return false;
  if(lkLv){
   if(lkLv==='fit'){if(minLv>S.blv)return false}
   else{const[lo,hi]=lkLv.split('-').map(Number);if(!s.items.some(k=>{const v=ITEMS[k]?.lv||1;return v>=lo&&(hi>=99||v<=hi)}))return false}
  }
  return true;
 }).sort((a,b)=>a.minLv-b.minLv||a.maxLv-b.maxLv||a.s.n.localeCompare(b.s.n,'zh-Hant'));
}
function setDetailHTML(idxN){
 const m=setMeta()[idxN];if(!m)return'<p class="sub">找不到這套裝備的資料。</p>';
 const{s,boss,map,minLv,maxLv}=m,mp=map?MAPS[map]:null,idx=dropIndex();
 const worn=setCount(S.eq)[idxN]||0,wornSet=new Set(Object.values(S.eq).filter(Boolean).map(bid));
 const ownCnt=s.items.filter(k=>wornSet.has(k)||mapDropCount(k,S.inv)+mapDropCount(k,S.stor)>0).length;
 const tiers=Object.keys(s.fx).sort((a,b)=>+a-+b),maxT=+tiers[tiers.length-1];
 const lock=mp&&S.pt&&S.pt.map!==map;
 let h=`<div class="mdrop-eh">${boss?`<div class="mpic">${monPic(boss,'boss',46)}</div>`:itIcon(s.items[0],42)}<div class="g"><b>${s.n}套裝</b> <small class="pill${worn>=maxT?' gd':worn>=2?' tl':''}">${worn>=maxT?'★ 滿套生效・':''}已穿 ${worn}/${maxT} 件・收集 ${ownCnt}/${s.items.length}</small><br><small class="sub">需求 Lv ${minLv}${maxLv>minLv?'–'+maxLv:''}${boss?`・代表首領：${boss.n}（Lv ${boss.lv}）`:''}${mp?`・${mp.n}（${mp.r}）`:''}</small></div>${mp?`<div class="crow">${B('lkgo','看獵場',`data-k="${map}"`,false,'btn sm')}${B('hunt','前往',`data-k="${map}"`,busy()||lock,'btn sm pri')}</div>`:''}</div>`;
 h+=`<h3 style="margin:4px 0 0">套裝效果</h3><p class="sub" style="margin:2px 0 4px">穿戴不同部件累積件數（同名飾品戴兩件只計 1 件），湊滿 ${maxT} 件觸發 <b>★ 滿套加成</b>。</p><div class="set-tiers">`+tiers.map(n=>{
  const on=worn>=+n,isFull=+n===maxT;
  return`<div class="set-tier${isFull?' full':''}${on?' on':''}"><b>${n} 件</b>${isFull?'<span class="pill gd">★ 滿套加成</span>':''}<span>${fxText(s.fx[n])}</span>${on?'<small class="pill tl">生效中</small>':''}</div>`;
 }).join('')+`</div>`;
 h+=`<h3 style="margin:4px 0 0">套裝部件與掉落來源（${s.items.length} 件）</h3><div>`+s.items.map(k=>{
  const it=ITEMS[k];if(!it)return'';
  const rows=idx[k]||[],bN=mapDropCount(k,S.inv),sN=mapDropCount(k,S.stor),onEq=wornSet.has(k);
  const hasMob=rows.some(r=>!r.boss),hasBoss=rows.some(r=>r.boss),hasCraft=!!rcpOf(k),hasShop=!!it.buy;
  const acqTag=hasBoss&&!hasMob&&!hasCraft&&!hasShop?'<span class="pill ag">王裝限定</span>':hasShop?'<span class="pill">市集可購</span>':hasMob||hasCraft?'<span class="pill tl">小怪／鍛造</span>':'';
  const srcParts=rows.slice(0,4).map(r=>{const T=MON[r.mon],rm=MAPS[r.map],rt=r.qty?`×${r.qty}`:`${(r.rate*100).toFixed(r.rate<.001?3:r.rate<.01?2:r.rate<.05?1:0)}%`;return`${T.n}${r.boss?'(首領)':''}・${rm.n} ${rt}`});
  if(rows.length>4)srcParts.push(`等 ${rows.length} 處`);
  if(hasCraft)srcParts.push('鍛造坊製作');
  if(hasShop)srcParts.push(`市集 ${it.buy.toLocaleString()} 幣`);
  const stTag=onEq?'<span class="pill tl">穿戴中</span>':bN+sN>0?`<span class="pill">持有 ${bN+sN}</span>`:'';
  return`<div class="lksrc">${itIcon(k,36)}<div class="g"><button type="button" class="matlk" data-drop="${k}"><b>${it.n}</b></button> <small style="display:inline">Lv ${it.lv}・${ESN[it.slot]}${it.cls?'・'+CLS[it.cls].n:'・通用'}</small> ${acqTag} ${stTag}<small>${eqDesc(k)}</small><small>來源：${srcParts.length?srcParts.join(' ／ '):'無直接掉落'}</small></div><button type="button" class="btn sm" data-drop="${k}">🔍 出處</button></div>`;
 }).join('')+`</div>`;
 return h;
}
function lookupSetsBodyHTML(){
 const list=dropListSets();
 if(!list.length)return'<p class="sub">找不到符合篩選條件的套裝，試著清空搜尋字詞或調整篩選。</p>';
 if(!list.some(m=>m.i===lkSetSel))lkSetSel=list[0].i;
 const wornMap=setCount(S.eq),wornSet=new Set(Object.values(S.eq).filter(Boolean).map(bid));
 const pick=`<div class="lkpick"><label class="sub" for="lkSel">快速選擇（共 ${list.length} 套）</label><select id="lkSel" data-a="lksetopt" aria-label="選擇要查詢的套裝">${list.map(m=>`<option value="${m.i}" ${m.i===lkSetSel?'selected':''}>${m.s.n}套裝（Lv ${m.minLv}${m.maxLv>m.minLv?'–'+m.maxLv:''}・${m.s.items.length} 件${m.map?'・'+MAPS[m.map].n:''}）</option>`).join('')}</select></div>`;
 const left=list.map(m=>{
  const w=wornMap[m.i]||0,ow=m.s.items.filter(k=>wornSet.has(k)||mapDropCount(k,S.inv)+mapDropCount(k,S.stor)>0).length;
  return`<button type="button" class="lkit" data-a="lksetsel" data-k="${m.i}" aria-pressed="${m.i===lkSetSel}">${itIcon(m.s.items[0],28)}<div class="g"><b>${m.s.n}套裝</b><small>Lv ${m.minLv}${m.maxLv>m.minLv?'–'+m.maxLv:''}・${m.s.items.length} 件${m.map?'・'+MAPS[m.map].n:''}${w?`・已穿 ${w}`:ow?`・持有 ${ow}/${m.s.items.length}`:''}</small></div></button>`;
 }).join('');
 return`${pick}<div class="lklay"><div class="lklist">${left}</div><div class="lkdet">${setDetailHTML(lkSetSel)}</div></div>`;
}
function lookupBodyHTML(){
 if(lkCat==='set')return lookupSetsBodyHTML();
 const list=dropListItems(),idx=dropIndex();
 if(!list.length)return'<p class="sub">找不到符合篩選條件的物品，試著清空搜尋字詞或切換分類。</p>';
 if(!list.includes(lkSel))lkSel=list[0];
 const pick=`<div class="lkpick"><label class="sub" for="lkSel">快速選擇（共 ${list.length} 項）</label><select id="lkSel" data-a="lkselopt" aria-label="選擇要查詢的物品">${list.map(k=>{const it=ITEMS[k],n=(idx[k]||[]).length;return`<option value="${k}" ${k===lkSel?'selected':''}>${it.uniq?'✦ ':''}${it.n}（${it.t==='eq'?`Lv ${it.lv}・${ESN[it.slot]}・`:''}${n} 處掉落）</option>`}).join('')}</select></div>`;
 const left=list.slice(0,180).map(k=>{
  const it=ITEMS[k],n=(idx[k]||[]).length,have=mapDropCount(k,S.inv)+mapDropCount(k,S.stor);
  const meta=it.t==='eq'?`Lv ${it.lv}・${ESN[it.slot]}${it.cls?'・'+CLS[it.cls].n:''}・`:'';
  return`<button type="button" class="lkit" data-a="lksel" data-k="${k}" aria-pressed="${k===lkSel}">${itIcon(k,28)}<div class="g"><b>${it.uniq?'✦ ':''}${it.n}</b><small>${meta}${n?`${n} 處掉落`:'非直接掉落'}${have?`・持有 ${have}`:''}</small></div></button>`;
 }).join('');
 return`${pick}<div class="lklay"><div class="lklist">${left}</div><div class="lkdet">${dropDetailHTML(lkSel,false)}</div></div>`;
}
function lookupHTML(){
 const cats=[['all','全部'],['mat','材料'],['eq','裝備'],['set','套裝'],['card','卡片'],['other','消耗與鍛造']];
 const isSet=lkCat==='set',showEqF=lkCat==='eq'||isSet;
 const clsOpts=[['','不限職業'],...Object.entries(CLS).map(([k,c])=>[k,`${c.n}能用`]),...Object.entries(CLS).map(([k,c])=>[k+'!',isSet?`含${c.n}專用`:`僅${c.n}專用`]),['_','各職業通用']];
 const eqBar=showEqF?`<div class="lkrow-eq">
   <label class="${lkCls?'on':''}"><small>職業</small><select id="lkCls" data-a="lkcls" aria-label="依職業篩選">${clsOpts.map(([k,t])=>`<option value="${k}" ${lkCls===k?'selected':''}>${t}</option>`).join('')}</select></label>
   <label class="${lkSlot?'on':''}"><small>${isSet?'含部位':'部位'}</small><select id="lkSlot" data-a="lkslot" aria-label="依部位篩選"><option value="">不限部位</option>${ESLOT.map(s=>`<option value="${s}" ${lkSlot===s?'selected':''}>${ESN[s]}</option>`).join('')}</select></label>
   <label class="${lkLv?'on':''}"><small>等級區間</small><select id="lkLv" data-a="lklv" aria-label="依等級區間篩選"><option value="">不限等級</option><option value="fit" ${lkLv==='fit'?'selected':''}>目前可穿（≤ Lv ${S.blv}）</option>${EQ_LV_B.map(([k,t])=>`<option value="${k}" ${lkLv===k?'selected':''}>${t}</option>`).join('')}</select></label>
   <button type="button" id="lkEqClr" class="btn sm" data-a="lkeqclr"${lkCls||lkSlot||lkLv?'':' hidden'}>清除篩選</button>
  </div>`:'';
 return`<div class="lkbar">
  <div class="lkrow1"><input type="search" id="lkQ" value="${esc(lkQ)}" placeholder="${isSet?'搜尋套裝名稱、首領、部件或效果（例：暮鐘、爆擊、掉寶）':'搜尋物品名稱或秘寶效果（例：秘寶、王印、掉寶、礦石）'}" aria-label="${isSet?'搜尋套裝':'搜尋物品名稱'}">
   <select id="lkReg" data-a="lkreg" aria-label="依地區篩選"><option value="">不限地區</option>${Object.values(REGIONS).map(r=>`<option value="${r.id}" ${lkReg===r.id?'selected':''}>${r.n}</option>`).join('')}</select>
   ${isSet?'':`<select id="lkSrc" data-a="lksrc" aria-label="依來源篩選">${[['','全部來源'],['uniq','特有秘寶／王印'],['drop','魔物掉落'],['boss','首領掉落'],['craft','製作／市集']].map(([k,t])=>`<option value="${k}" ${lkSrc===k?'selected':''}>${t}</option>`).join('')}</select>`}
  </div>
  <div class="ifl" style="margin:0">${cats.map(([k,t])=>`<button type="button" class="chip" data-a="lkcat" data-k="${k}" aria-pressed="${lkCat===k}">${t}</button>`).join('')}</div>
  ${eqBar}
 </div><div id="lkBody">${lookupBodyHTML()}</div>`;
}
function openDropPop(k){
 const id=bid(k);if(!ITEMS[id])return;
 $('dpt').textContent=`${ITEMS[id].n}・掉落出處`;
 $('dpb').innerHTML=dropDetailHTML(id,true);
 $('dropPop').hidden=false;$('dpx').focus();
}
function closeDropPop(){$('dropPop').hidden=true}
const invPick=new Set(),stPick=new Set();   // 多選：行囊裡勾的、倉庫裡勾的
let ibArm='';   // 批次賣出／分解要按兩次才執行
const pickClr=()=>{invPick.clear();stPick.clear();ibArm=''};
// 「全選」不會選到的：鎖定、裝備組、插了卡片、特有秘寶、傳說品質
const pickSafe=k=>{const it=IT(k);return!S.lock[k]&&!loIn(k)&&!it.uniq&&!(it.t==='eq'&&(gi(k).cards.length||qOf(k)>=4||refKeep(k)))};
// 指南最上面的「最近更新」：[標題, 說明, 按鈕文字, 按鈕屬性]。新的加在前面，舊的刪掉，維持十條以內
// 擴充倉庫：按兩次才付錢；做別的動作就取消
let storXArm=0;
const zenyT=z=>z>=1e8?`${z/1e8} 億`:`${(z/1e4).toLocaleString()} 萬`;
const storXBar=ok=>{const n=S.storX||0,z=STOR_X[n];return`<div class="row storx"><div class="g">${z?`<b>擴充倉庫 +${STOR_ADD} 格</b><br><small>${zenyT(z)}銀鐘幣${S.zeny<z?`（還差 ${Math.ceil((z-S.zeny)/1e4).toLocaleString()} 萬）`:''}・已擴充 ${n} / ${STOR_X.length} 次，最多 ${STOR_BASE+STOR_ADD*STOR_X.length} 格</small>`:`<small>倉庫已經擴充到上限 ${storCap()} 格。</small>`}</div>${z?B('storx',storXArm===z?`確定花 ${zenyT(z)}？`:'擴充','',!ok||S.zeny<z,storXArm===z?'btn hot':'btn'):''}</div>`};
const NEWS=[
 ['換上羊皮紙介面','視窗改成攤在橡木桌上的羊皮紙，導覽列換成皮革，提醒數字換成火漆印。夜間模式也改成燭光下的深色紙張。'],
 ['電腦上可以同時開好幾個視窗','開著角色時再按右側的查詢，兩個會並排出現，最多四個。拖標題可以移動，拖右下角可以改大小，位置會記住；開著視窗時，後面的遊戲畫面也照樣能操作。','',''],
 ['轉生可以換職業','轉生時可以從劍士、弓手、法師裡重新選，並直接選二轉職業。轉生加成、職業等級、天賦和傭兵都保留。','',''],
 ['派遣傭兵','主角 Lv 45 起，待命的傭兵可以自己去打過的獵場。經驗全歸他們，指定的材料直接進你的倉庫，其他賣掉後你拿 25% 傭金。鍛造坊缺材料時也能直接派人去採。','去派遣','data-a="dspopen"'],
 ['套裝目標','替主角和每位傭兵選想湊的套裝，可以混搭。自動裝備會優先穿上，套裝件不會被賣掉；也能按「推薦搭配」。','看裝備','data-a="sgopen"'],
 ['材料更有用了','裝備配方需要的材料變多；強化 +5 起，每次還要用該裝備的主材料。製作材料的自動保留量也跟著等級提高。','',''],
 ['跳到別頁可以按返回','從視窗裡的按鈕跳到另一頁時，左上角會出現「返回」。例如在技能點「什麼時候放」改完設定，按一下就回到剛才的技能和捲動位置。','看技能','data-p="skill"'],
 ['自訂規則和脫身改成一句話','「當……就……」和脫身設定跟技能設定用同樣的寫法：只列出有設的，直接在句子裡改數字。戰鬥技能特效的開關和濃度合成一列，選項不會再消失。','看規則','data-p="set" data-st="grow"'],
 ['技能設定重新整理過','每個技能直接寫這招做什麼、什麼時候放。改時機時只列出加了的條件，每條一句話；同一招可以設最多三種情況，任何一種到了都會放。也能把設定複製給同職業的隊友。','調整技能','data-p="set" data-st="combat"'],
 ['看得到技能為什麼沒放','行動方針的每個技能會即時顯示現在的狀況，例如 SP 不夠、冷卻中、坦克 HP 80%，要低於 50%。增益設了「自己的 HP 低於」，打一般怪時也會照條件施放。','看技能','data-p="set" data-st="combat"'],
 ['倉庫可以擴充了','在倉庫頁花銀鐘幣擴充，每次 +50 格，最多 600 格。轉生後也會保留。','看倉庫','data-p="stor"'],
 ['淬火石可以熔煉成霸主之心','鍛造坊的「製作與分解」可以用 300 顆淬火石和 50 萬銀鐘幣做一顆霸主之心，用在 +10 以上的強化；打首領取得仍然比較划算。','',''],
 ['升級節奏前快後慢','Lv 30 以前不變，之後升級需要的經驗慢慢增加，Lv 80 以後約是原本的 3.2 倍，職業經驗也一起調整。已經升上去的等級和累積的經驗都保留，只有進度條的百分比會變少。','看角色','data-p="char"']];
const newsHTML=()=>`<details class="hfold news" open><summary>最近更新<small>${NEWS.length} 項</small></summary><ul>${NEWS.map(([t,d,b,a])=>`<li><span><b>${t}</b>：${d}</span>${b?`<button type="button" class="btn sm" ${a}>${b}</button>`:''}</li>`).join('')}</ul></details>`;
// 按下「全選」後跳出的說明：選了什麼、哪些沒選到、為什麼。做任何其他動作就收起來
let allNote=null;
const ALL_WHY=[['lock','已鎖定'],['lo','裝備組正在用'],['uniq','首領特有秘寶'],['crd','插了卡片'],['leg','傳說品質'],['ref','強化過（+1 以上）'],['up','主角或傭兵穿了會更好的裝備']];
// 「全選」實際會選的：再扣掉隊伍裡有人穿了會更好的
const pickAll=k=>pickSafe(k)&&!upWho(k).length;
const allWhy=k=>{const it=IT(k),e=it.t==='eq';return S.lock[k]?'lock':loIn(k)?'lo':it.uniq?'uniq':e&&gi(k).cards.length?'crd':e&&qOf(k)>=4?'leg':e&&refKeep(k)?'ref':'up'};
function allNoteMk(src,L){const c={};for(const k of Object.keys(src==='stor'?S.stor:S.inv))if(invPass(k)&&!pickAll(k)){const w=allWhy(k);c[w]=(c[w]||0)+1}
 return{src,n:L.length,c,f:iflOn().length>0||invF!=='all'}}
function allNoteHTML(src){const N=allNote;if(!N||N.src!==src)return'';
 return`<div class="aln" role="status"><p><b>${N.n?`已選 ${N.n} 種`:'沒有可以全選的物品'}</b>${N.f?'（只限目前分類與篩選看得到的）':''}</p>
  <p>下面這幾種<b>不會</b>被全選，要處理請自己勾：</p><ul>${ALL_WHY.map(([w,t])=>{const off=w==='ref'&&!S.set.keepRef;return`<li class="${off?'dn':''}">${off?`${t}：你關閉了保留，<b>會被選到</b>`:t+(N.c[w]?`<b>（這次略過 ${N.c[w]} 種）</b>`:'')}</li>`}).join('')}</ul>
  <p class="sub">其餘都會選，包含材料、卡片和回復品。再按一次「全選」就取消。</p>
  <div class="crow"><button type="button" class="btn sm" data-p="set" data-tidy="1">強化保留設定</button>${B('ibnote','知道了','',false,'btn sm pri')}</div></div>`}
const THEME_KEY='cz_theme',RAIL_KEY='cz_rail';
function curTheme(){return document.documentElement.dataset.theme==='dark'?'dark':'light'}
function applyTheme(t){
 t=t==='dark'?'dark':'light';document.documentElement.dataset.theme=t;
 try{localStorage.setItem(THEME_KEY,t)}catch(e){}
 const dk=t==='dark';
 if($('mobThemeBtn'))$('mobThemeBtn').innerHTML=sIc(dk?'day':'night','mi');
 if($('railThemeIc'))$('railThemeIc').style.cssText=jPos(dk?22:21);
 if($('railThemeTx'))$('railThemeTx').textContent=dk?'淺色':'夜間';
 if($('railThemeBtn'))$('railThemeBtn').title=dk?'切換淺色晨霧模式':'切換深色夜鐘模式';
}
function applyRail(wide){
 document.body.classList.toggle('rail-wide',!!wide);
 try{localStorage.setItem(RAIL_KEY,wide?'1':'0')}catch(e){}
 const b=$('railTog');if(b){b.setAttribute('aria-expanded',String(!!wide));b.title=wide?'收合窄側欄':'展開寬側欄'}
}
function syncNavActive(){
 const mapP=P==='stor'?'stor':P==='skill'||P==='party'?'char':P==='codex'?'map':P;
 document.querySelectorAll('.rrail [data-p],.mobnav [data-p]').forEach(el=>el.classList.toggle('on',!!mapP&&el.dataset.p===mapP||WNB.some(w=>w.s.n.p===el.dataset.p)));
}
{let t='light',w=false;try{t=localStorage.getItem(THEME_KEY)||'light';w=localStorage.getItem(RAIL_KEY)==='1'}catch(e){}applyTheme(t);applyRail(w)}
const B=(a,label,extra='',dis=false,cls='btn sm')=>`<button class="${cls}" data-a="${a}" ${extra} ${dis?'disabled':''}>${label}</button>`;
// 紙娃娃裝備欄：立繪在中間，左邊頭／身／腿／鞋，右邊左手／右手／飾品
const fits=(it,s)=>s==='acc1'||s==='acc2'?it.slot==='acc':SLOT_OF[it.slot]===s;
function eqDiff(s,k){const eq={...S.eq};eq[s]=k;const it=k?IT(k):null;if(it&&it.slot==='weapon'&&it.hd===2)eq.lh=null;
 const a=der(),b=der({...S,eq}),f=[['ATK','atk'],['MATK','matk'],['DEF','def'],['FLEE','flee'],['HIT','hit'],['HP','maxhp'],['SP','maxsp'],['爆擊','crit']],o=[];
 for(const[n,x]of f){const v=Math.round((b[x]-a[x])*10)/10;if(v)o.push(`<span class="${v>0?'up':'dn'}">${n} ${v>0?'+':''}${v}</span>`)}
 return o.join('・')||'<span class="sub">數值不變</span>'}
// 自動裝備：結果寫在按鈕旁邊，位置固定不推動下面的內容
let eqMsg='';
const eqAutoHTML=()=>`<div class="eqau"><div class="crow">${B('eqauto','自動裝備','',false,'btn pri')}${B('smgo','強化・插卡・附魔・重鑄')}${hasMcs()?B('tmopen','全隊換裝'):''}</div><small aria-live="polite">${eqMsg||`自動裝備：從行囊${svcOK('stor')?'和倉庫':''}挑出最強的一整套，替${S.mc?esc(S.name):'自己'}換上${svcOK('stor')?'':'；在城裡按會連倉庫一起挑'}。鎖定的和裝備組裡的不會動。`}</small></div>`;
function eqAuto(){const st=svcOK('stor'),L=gearPool().filter(k=>st||has(k)),ch=wearBest(L,1e-4,st);
 if(!ch.length){eqMsg=`身上已經是最好的搭配了，沒有更換。${st?'':'（只看了行囊，回城按會連倉庫一起挑）'}`;return}
 const on=ch.filter(c=>c[1]);log(S.mc?'party':'sys',`${S.name}自動裝備：${ch.map(([s,k])=>`${SLOTN[s]} ${k?nm(k):S.mc?'改用自備的':'空出來'}`).join('、')}。`);
 eqMsg=`換了 ${ch.length} 個部位：${ch.map(([s,k])=>k?nm(k):`${SLOTN[s]}${S.mc?'改用自備的':'空出來'}`).join('、')}`}
// 武器落後提醒：手上的武器比角色低 WP_GAP 級以上時，列出現在就能用、分數最高的兩把，以及哪裡拿得到
const WP_GAP=15;let wpC={k:'',v:null};
function wpHint(){const cur=S.eq.rh,cl=cur?IT(cur).lv||1:1;if(S.blv-cl<WP_GAP)return null;
 const own2=o=>Object.keys(o).filter(k=>IT(k).slot==='weapon'&&IT(k).cls===S.cls).join(),ck=[S.mc?S.id:'me',S.cls,S.route,S.blv,cur,S.eq.lh,own2(S.inv),own2(S.stor)].join('|');if(wpC.k===ck)return wpC.v;
 const sc=k=>gearScore({...S,eq:{...S.eq,rh:k,lh:two(k)?null:S.eq.lh}}),b=sc(cur),L=[];
 for(const k in ITEMS){const I=ITEMS[k];if(I.slot!=='weapon'||I.cls!==S.cls||I.lv>S.blv||I.lv<=cl||I.uniq)continue;
  // 出處：等級打得過的獵場優先，一般魔物排在首領前面
  const src=(dropIndex()[k]||[]).filter(r=>!MAPS[r.map].tower&&r.lv<=S.blv+5).sort((x,y)=>x.boss-y.boss||y.rate-x.rate)[0]||null;
  if(!src&&!I.buy&&!rcpOf(k))continue;const v=sc(k);if(v>b+.005)L.push({k,v,src})}
 L.sort((x,y)=>y.v-x.v);wpC={k:ck,v:L.length?{cl,list:L.slice(0,2)}:null};return wpC.v}
function wpHintHTML(){const h=wpHint();if(!h)return'';
 const has2=(o,k)=>Object.keys(o).some(x=>bid(x)===k&&o[x]>0);
 return`<section class="wphint" aria-label="武器提醒"><h3>▲ 該換武器了</h3><p class="sub">${S.eq.rh?`手上的「${IT(S.eq.rh).n}」是 Lv ${h.cl} 的武器`:'右手還沒有武器'}，${esc(S.name)}已經 Lv ${S.blv}。現在可以用的好武器：</p>${h.list.map(({k,src})=>{const I=ITEMS[k],r=rcpOf(k),inB=has2(S.inv,k),inS=has2(S.stor,k);
  return`<div class="wpr"><div class="wph">${itIcon(k)}<div class="g">${matLk(k,`<b>${I.n}</b>`)} <small>Lv ${I.lv}・${I.atk?`ATK ${I.atk}`:`MATK ${I.matk}`}・${I.hd===2?'雙手':'單手'}</small></div></div>${inB?'<p class="sub"><b>行囊裡就有一把</b>，按上面的「自動裝備」就能比較並換上。</p>':inS?'<p class="sub"><b>倉庫裡有一把</b>，在城裡按上面的「自動裝備」就能比較並換上。</p>':''}
  ${src?`<p class="sub">掉落：${MAPS[src.map].n}的${src.boss?'首領':''}${MON[src.mon].n}（${src.rate>=.01?`${R(src.rate*100)}%`:`約 ${(R(1/src.rate/100)*100).toLocaleString()} 隻掉 1 把`}）</p>`:(dropIndex()[k]||[]).length?'<p class="sub">會掉這把武器的獵場等級還太高，點名稱可以看出處。</p>':''}${r?`<p class="sub">製作：${matTxt(r)}</p>`:''}${I.buy?`<p class="sub">市集：${I.buy.toLocaleString()} 銀鐘幣</p>`:''}
  <div class="crow">${src?B('hunt',`前往${MAPS[src.map].n}`,`data-k="${src.map}"`,busy()||S.map===src.map||!!(S.pt&&S.pt.map!==src.map),'btn sm'):''}${r?B('wpcraft','去鍛造坊製作',`data-k="${S.cls}" data-n="${!S.mc&&I.lv>=S.blv-15?1:0}"`,false,'btn sm pri'):''}</div></div>`}).join('')}</section>`}
// 裝備屬於哪一套：身上的列出每階效果，行囊裡的寫換上後有幾件
function setLine(k,s,full){const i=SET_OF[bid(k)];if(i==null)return full?'<small class="setl">不屬於任何套裝</small>':'';
 const st=SETS[i],eq={...S.eq,[s]:k};if(two(eq.rh)&&s==='rh')eq.lh=null;const n=setCount(eq)[i]||0,T=Object.keys(st.fx).map(Number).sort((a,b)=>a-b),mx=T[T.length-1];
 return`<small class="setl">◈ <b>${st.n}套裝</b>（${full?'身上':'換上後'} ${n}/${mx} 件）${full?T.map(t=>`<span class="${n>=t?'up':'sub'}">${n>=t?'✓':'・'} ${t} 件：${fxText(st.fx[t])}</span>`).join('')+B('lksetgo','查看整套',`data-k="${i}"`):''}</small>`}
function eqPanel(){const slot=s=>{const k=S.eq[s],held=s==='lh'&&two(S.eq.rh);
  return`<button class="sl${k?'':' empty'}" data-a="eqsel" data-k="${s}" aria-pressed="${eqSel===s}">${k?itIcon(k,34):held?itIcon(S.eq.rh,34):'<span class="iti ph"></span>'}<span class="slt"><small>${SLOTN[s]}</small><b>${k?nm(k):held?'雙手武器佔用':S.mc&&eqOf(S)[s]?`自備・${nm(eqOf(S)[s])}`:'空'}</b></span></button>`};
 let h=eqAutoHTML()+wpHintHTML()+`<div class="pd"><div class="col">${['head','body','legs','foot'].map(slot).join('')}</div><div class="fig">${bigPic(heroPic(S.cls,S.g,S.adv,S.route,false,S))}</div><div class="col">${['lh','rh','acc1','acc2'].map(slot).join('')}</div></div>`+setInfo()+goalHTML();
 const s=eqSel,cur=S.eq[s],held=s==='lh'&&two(S.eq.rh);
 h+=`<div class="row">${cur?itIcon(cur):''}<div class="g"><small>${SLOTN[s]}・目前</small><br><b>${cur?nm(cur):held?'（雙手武器佔用中）':S.mc&&eqOf(S)[s]?`自備的${nm(eqOf(S)[s])}`:'（空）'}</b>${cur?` <small>${eqDesc(cur)}</small>${setLine(cur,s,true)}`:''}</div>${cur?B('uneq','取下',`data-k="${s}"`):''}</div>`;
 const list=Object.keys(S.inv).filter(k=>{const it=IT(k);return it.t==='eq'&&fits(it,s)&&(!it.cls||it.cls===S.cls)}).sort((a,b)=>(S.blv<needLv(a))-(S.blv<needLv(b))||IT(b).lv-IT(a).lv);
 h+=list.map(k=>{const it=IT(k),lock=S.blv<needLv(k),blk=it.slot==='shield'&&two(S.eq.rh),n=s==='acc2'?2:s==='acc1'?1:0;
  return`<div class="cand"><div class="ci">${itIcon(k)}<div><b>${nm(k)}</b>${S.inv[k]>1?` ×${S.inv[k]}`:''}<br><small class="sub">${eqDesc(k)}</small>${setLine(k,s)}</div></div><div class="dl">${lock?`<span class="dn">需要 Lv ${needLv(k)}</span>`:blk?'<span class="dn">右手是雙手武器</span>':eqDiff(s,k)}</div>${B('equip','換上',`data-k="${k}"${n?` data-n="${n}"`:''}`,lock||blk)}</div>`}).join('')
  ||`<p class="sub">行囊裡沒有能放進「${SLOTN[s]}」的裝備。</p>`;
 return h}
function eqDesc(k){return eqParts(k).join('・')}
function eqParts(k){const it=IT(k),r=rE(rf(k)),G=gi(k),ba=R((it.atk||0)*G.roll),bm=R((it.matk||0)*G.roll),bd=R((it.def||0)*G.roll),p=[(it.uniq?'✦ 特有秘寶・':'')+(G.q?QN[G.q]+'・':'')+(it.slot==='weapon'?(it.hd===2?'雙手武器':'單手武器'):SLOTT[it.slot])];
 if(ba)p.push('ATK '+(ba+(it.slot==='weapon'&&r?R(ba*.08*r+2*r):0)));if(bm)p.push('MATK '+(bm+(r?R(bm*.08*r+2*r):0)));
 if(bd)p.push('DEF '+(bd+(r?R(defR(it)*r):0)));{const E=G.el||it.el;if(E)p.push(it.slot==='weapon'?`${E}屬性攻擊`:`${E}屬性抗性 +${R((RES_SLOT[it.slot]||0)*100)}%`)}if(it.fx)p.push(fxText(it.fx));for(const[c,v]of G.aff)p.push(fxText(affFx(c,v)));{const ho=slotsOf(it);if(ho)p.push(`卡片 ${G.cards.length}/${ho}`)}if(it.flee)p.push('FLEE +'+it.flee);if(it.b)for(const x in it.b)p.push(x.toUpperCase()+' +'+it.b[x]);
 p.push(`需求 Lv ${needLv(k)}`);if(it.cls)p.push(CLS[it.cls].n+'系專用');return p}
const goTown=()=>`<p class="sub">要在城市裡才能使用（每座城市都有）。開啟「負重太高時自動回城」或在「補給」勾選了快用完就回城時，角色會自己回城。</p>${B('town',`返回${MAPS[retCity()].n}`,'',busy(),'btn pri')}`;

/* ---------- 技能圖示 ---------- */
// 技能圖示/圖示集2.webp：一張放全部技能的圖示，每排 10 格，順序就是 SKI_ID。新技能還沒排進去時，會找「技能圖示/技能名稱.png」；都沒有就用向量圖示
const SKI_ID='bash might swm taunt quake flame charge iron shield oath fury blood blades rend banner command guard rally fire frost bolt focus medit heal1 echo meteor star reson blizz mshield gravity runes wall heal2 bless mass revive dbl eye arm farrow storm pierce weak instinct falcon shadow lure evade smoke song1 song3 song2 weakshot holyStrike bulwark vengeance judgment whirl bloodlust killer ragnarok spearFlag rallyAura tactics victory runeBlast manaWard frostPrison aegis arcBolt chainLight overload supernova holyLight sanctuary grace miracle shadowShot mirage nimble phantom multiShot headshot hawkeye tempest dissonance battleHymn encore finale intimidate holyBarrier devotion bladeDance bloodOath warCry ironOrder mcoat runeArmor gravityLock manaSiphon manaFlow holyWard penance shadowTrap shadowArmor decoyGuard windStep rapidFire serenade lullaby'.split(' '),SKI_R=Math.ceil(SKI_ID.length/10);
const GL={
 slash:'<path d="M17 4l3 3-10 10-3-3zM7 14l3 3M4 20l2.5-2.5"/><path d="M3 7l3 1M7 3l1 3M3 12l2-.5"/>',
 swordstar:'<path d="M14 7l3 3-8 8-3-3zM5 14l5 5M3 21l3-3"/><path d="M18 2l1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8-2.1-1.9 2.8-.3z" fill="currentColor" stroke="none"/>',
 swords2:'<path d="M4 4l11 11M20 4L9 15M14 17l3-3M10 17l-3-3M15.5 15.5l4.5 4.5M8.5 15.5L4 20"/>',
 upx2:'<path d="M6 12l6-6 6 6M6 19l6-6 6 6"/>',
 bang:'<path d="M12 2.5l2 3 3.5-1-1 3.5 3 2-3 2 1 3.5-3.5-1-2 3-2-3-3.5 1 1-3.5-3-2 3-2-1-3.5 3.5 1z"/><path d="M12 8.5v3.5M12 14.5v.3"/>',
 quake:'<path d="M2 18h20M12 18l-2-4 3-3-2-3 1-3M6 18l1.5-3M18 18l-1.5-3"/>',
 flame:'<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3.5 2.5 3.5C11.5 9 10 6 12 3z"/>',
 flamesword:'<path d="M15 9l3 3-7 7-3-3zM6 15l5 5M3 22l3-3"/><path d="M17 2c.5 2 3 3 3 5.5a3 3 0 0 1-6 0c0-1.5 1-2.5 1.5-3 0 1 .5 1.7 1.2 1.7C16.7 5 16 3.5 17 2z"/>',
 charge:'<path d="M3 12h11M10 7l5 5-5 5M17 6v12M20.5 8v8"/>',
 armor:'<path d="M8 4l4 2 4-2 4 4-3 2v10H7V10L4 8z"/><path d="M12 6v14"/>',
 shield:'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
 shieldstar:'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M12 8.2l1.1 2.3 2.4.2-1.8 1.6.6 2.4-2.3-1.3-2.3 1.3.6-2.4-1.8-1.6 2.4-.2z" fill="currentColor" stroke="none"/>',
 drop:'<path d="M12 3c3 5 6 8 6 12a6 6 0 0 1-12 0c0-4 3-7 6-12z"/><path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5"/>',
 claws:'<path d="M6 4c2 5 2 11 0 16M12 3c2 6 2 12 0 18M18 4c2 5 2 11 0 16"/>',
 rage:'<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3.5 2.5 3.5C11.5 9 10 6 12 3z"/><path d="M9.5 14l2 1.5M14.5 14l-2 1.5"/>',
 flag:'<path d="M6 21V3M6 4h12l-3 4 3 4H6"/>',
 crown:'<path d="M4 18L3 7l5 4 4-6 4 6 5-4-1 11z"/><path d="M4 21h16"/>',
 castle:'<path d="M4 21V9h3V6h2v3h2V6h2v3h2V6h2v3h3v12zM10 21v-5h4v5"/>',
 horn:'<path d="M3 10v4h4l7 5V5L7 10zM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11"/>',
 swirl:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".9" fill="currentColor"/>',
 moon:'<path d="M14 3a8 8 0 1 0 7 11 6.5 6.5 0 0 1-7-11z"/><path d="M17 4l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="currentColor" stroke="none"/>',
 cross:'<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>',
 shard:'<path d="M12 2l5 8-5 12-5-12z"/><path d="M7 10h10M12 2v20"/>',
 bolt:'<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>',
 meteor:'<circle cx="15" cy="9" r="4"/><path d="M3 21l8-8M3 15l6-6M9 21l6-6"/>',
 star:'<path d="M12 3l2.6 5.6 6.1.6-4.6 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6-4.6-4.1 6.1-.6z"/>',
 orbs:'<circle cx="12" cy="7" r="3"/><circle cx="6.5" cy="16" r="3"/><circle cx="17.5" cy="16" r="3"/><path d="M10 9.5l-2 4M14 9.5l2 4M9.5 16h5"/>',
 snow:'<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>',
 bubble:'<circle cx="12" cy="12" r="8.5"/><path d="M8 9.5a4.5 4.5 0 0 1 4-3"/>',
 gravity:'<circle cx="12" cy="12" r="8.5"/><path d="M12 6v9M8.5 11.5L12 15l3.5-3.5"/>',
 runes:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M10 8v8M10 8l4 4M10 12l4 4"/>',
 wall:'<path d="M3 6h18v13H3zM3 12.5h18M9 6v6.5M15 12.5V19"/>',
 heart:'<path d="M12 20C4 14 3 9 6 6c2-2 5-1 6 1 1-2 4-3 6-1 3 3 2 8-6 14z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
 crossring:'<circle cx="12" cy="12" r="9"/><path d="M10.5 7h3v3.5H17v3h-3.5V17h-3v-3.5H7v-3h3.5z"/>',
 revive:'<path d="M12 21V10M8 14l4-4 4 4"/><ellipse cx="12" cy="5" rx="4.5" ry="1.8"/>',
 arrow:'<path d="M4 20L19 5M13 5h6v6M4 20l1-4M4 20l4-1"/>',
 arrow2:'<path d="M3 15L13 5M9 5h4v4M9 21L19 11M15 11h4v4"/>',
 eye:'<path d="M2 12c4-7 16-7 20 0-4 7-16 7-20 0z"/><circle cx="12" cy="12" r="3"/>',
 bow:'<path d="M7 3c8 3 8 15 0 18M7 3v18M4 12h15M16 9l3 3-3 3"/>',
 rain:'<path d="M6 3v13M12 3v16M18 3v13M4 13l2 3 2-3M10 16l2 3 2-3M16 13l2 3 2-3"/>',
 pierce:'<path d="M2 22L21 3M15 3h6v6"/><path d="M5 9h5M14 19v-5M8 5h3"/>',
 target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5"/>',
 chev:'<path d="M4 6l6 6-6 6M12 6l6 6-6 6"/>',
 bird:'<path d="M2 8c5 0 8 2 10 6 2-4 5-6 10-6-3 3-6 6-10 11C8 14 5 11 2 8z"/>',
 ghost:'<circle cx="14" cy="7" r="3"/><path d="M9 21v-5a5 5 0 0 1 10 0v5"/><path d="M5 21v-5a5 5 0 0 1 3.5-4.8M8 4.5A3 3 0 0 0 8.8 10" stroke-dasharray="2 2"/>',
 lure:'<path d="M4 20L15 9M10.5 9H15v4.5"/><path d="M19.5 3v6.5M19.5 12.5v.3"/>',
 zigzag:'<path d="M3 18l6-6 4 4 7-9M15 7h5v5"/>',
 cloud:'<path d="M7 17a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 8a4.5 4.5 0 0 1 .5 9z"/><path d="M4 21h5M12 21h6"/>',
 windnote:'<path d="M13 17V3l6 3"/><circle cx="10" cy="17" r="3"/><path d="M2 8h6M3 12h5"/>',
 note:'<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
 wheat:'<path d="M12 22V6M12 9c-3 0-4-2-4-4 3 0 4 2 4 4zM12 9c3 0 4-2 4-4-3 0-4 2-4 4zM12 14c-3 0-4-2-4-4 3 0 4 2 4 4zM12 14c3 0 4-2 4-4-3 0-4 2-4 4zM12 19c-3 0-4-2-4-4 3 0 4 2 4 4zM12 19c3 0 4-2 4-4-3 0-4 2-4 4z"/>',
 arrowdown:'<path d="M3 15L14 4M9.5 4H14v4.5"/><path d="M15 15l3 3 3-3M18 10v8"/>'};
const SKG={bash:'slash',might:'upx2',swm:'swordstar',taunt:'bang',quake:'quake',flame:'flamesword',charge:'charge',iron:'armor',shield:'shield',oath:'shieldstar',
 fury:'rage',blood:'drop',blades:'swords2',rend:'claws',banner:'flag',command:'crown',guard:'castle',rally:'horn',
 fire:'flame',focus:'swirl',medit:'moon',heal1:'cross',frost:'shard',bolt:'bolt',meteor:'meteor',star:'star',reson:'orbs',blizz:'snow',
 mcoat:'bubble',mshield:'bubble',gravity:'gravity',runes:'runes',wall:'wall',heal2:'heart',bless:'sun',mass:'crossring',revive:'revive',
 dbl:'arrow2',echo:'windnote',eye:'eye',arm:'bow',farrow:'arrow',storm:'rain',pierce:'pierce',weak:'target',instinct:'chev',falcon:'bird',
 shadow:'ghost',lure:'lure',evade:'zigzag',smoke:'cloud',song1:'windnote',song3:'note',song2:'wheat',weakshot:'arrowdown',
 holyStrike:'shieldstar',bulwark:'castle',vengeance:'armor',judgment:'swordstar',whirl:'swords2',bloodlust:'drop',killer:'claws',ragnarok:'bang',spearFlag:'flag',rallyAura:'chev',tactics:'crown',victory:'horn',
 runeBlast:'runes',manaWard:'swirl',frostPrison:'snow',aegis:'bubble',arcBolt:'star',chainLight:'bolt',overload:'orbs',supernova:'meteor',holyLight:'sun',sanctuary:'crossring',grace:'heart',miracle:'revive',
 shadowShot:'arrowdown',mirage:'ghost',nimble:'zigzag',phantom:'arrow2',multiShot:'arrow2',headshot:'target',hawkeye:'eye',tempest:'rain',dissonance:'note',battleHymn:'windnote',encore:'note',finale:'wheat',
 intimidate:'bang',holyBarrier:'shield',devotion:'shieldstar',runeArmor:'armor',gravityLock:'gravity',manaSiphon:'swirl',shadowTrap:'lure',shadowArmor:'armor',decoyGuard:'cloud',
 bladeDance:'chev',bloodOath:'rage',windStep:'zigzag',rapidFire:'arrow2',manaFlow:'moon',warCry:'horn',ironOrder:'wall',holyWard:'bubble',penance:'sun',serenade:'windnote',lullaby:'note'};
const ELC={火:'#d4552b',水:'#2f78c4',風:'#24977a',地:'#9a6a35',聖:'#b8902a',暗:'#5a3d7a',無:'#667483'};
const skColor=sk=>sk.pas?'#4f5d6b':sk.pbuff?'#7b54c4':sk.buff?'#c08a1e':(sk.heal||sk.rev)?'#2a9d63':sk.tauntS?'#b8323a':sk.debuff?'#9a3b68':sk.esc?'#4a6f8a':ELC[sk.el]||ELC.無;
window.SKNOIMG=window.SKNOIMG||new Set();
function skIcon(id,sz=36){const sk=SK[id];if(!sk)return'';const at=SKI_ID.indexOf(id);
 return`<span class="ski" style="--c:${skColor(sk)};width:${sz}px;height:${sz}px" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${GL[SKG[id]]||GL.star}</svg>${at>=0?`<span class="skp" style="background:url('技能圖示/圖示集2.webp') ${(at%10/9*100).toFixed(3)}% ${(F(at/10)/(SKI_R-1)*100).toFixed(3)}%/1000% ${SKI_R*100}%"></span>`:''}</span>`}

/* ---------- 物品圖示 ---------- */
// 裝備依等級分稀有度色（灰→綠→藍→紫→橘），其他物品依材質上色；「物品圖示/物品名稱.png」存在時優先使用
const IG={
 heart:'<path d="M12 20C6 15.5 3.5 12.5 3.5 9A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 20.5 9c0 3.5-2.5 6.500-8.500 11z"/><path d="M12 7.200l-1.500 3 3 2-1.500 3"/>',
 potion:'<path d="M9 3h6M10 3v5L5.5 16a3.5 3.5 0 0 0 3 5h7a3.5 3.5 0 0 0 3-5L14 8V3"/><path d="M7.4 14h9.2l1.5 3a2 2 0 0 1-1.8 2.8H7.7A2 2 0 0 1 5.9 17z" fill="currentColor" stroke="none"/>',
 berry:'<circle cx="8" cy="15" r="3.5"/><circle cx="15.5" cy="15.5" r="3.5"/><circle cx="12" cy="9.5" r="3.5"/><path d="M12 6V3l3 1.5"/>',
 gem:'<path d="M6 4h12l3 5-9 12L3 9z"/><path d="M3 9h18M9 4l3 5 3-5M12 9v12"/>',
 cap:'<path d="M3 12a9 7 0 0 1 18 0z"/><path d="M9 12v5a3 3 0 0 0 6 0v-5"/><circle cx="8" cy="8.5" r="1" fill="currentColor"/><circle cx="14" cy="7" r="1" fill="currentColor"/>',
 fur:'<path d="M5 18c-1-5 2-11 7-12 0 2 1 3 3 3-1 2 2 3 4 3-2 3-1 5-3 6-3 2-8 2-11 0z"/><path d="M9 14c1-2 3-3 5-3"/>',
 goo:'<path d="M4 18c0-6 3-11 8-11s8 5 8 11c-2 0-2-2-4-2s-2 3-4 3-2-3-4-3-2 2-4 2z"/><circle cx="10" cy="12" r="1" fill="currentColor"/><circle cx="14" cy="12" r="1" fill="currentColor"/>',
 shell:'<path d="M12 4C6 4 3 9 3 14c3 3 6 4 9 4s6-1 9-4c0-5-3-10-9-10z"/><path d="M12 4v14M7 6l2 11.5M17 6l-2 11.5"/>',
 moss:'<path d="M3 19h18M5 19c0-4 2-6 4-6M9 19c0-5 2-8 4-8M13 19c0-4 2-6 4-6M17 19c0-3 1-5 3-5"/>',
 twig:'<path d="M4 20L18 6M10 14l-4-2M13 11l1-5M15.5 8.5l4 1"/><path d="M18 6c1-2 3-2 3-2s0 2-2 3"/>',
 wing:'<path d="M3 17c3-8 9-12 18-13-1 4-3 6-6 7 2 0 3 1 3 1-2 2-5 3-7 3l1 2c-3 1-6 1-9 0z"/>',
 ore:'<path d="M4 15l3-8 7-3 6 5-1 8-8 3z"/><path d="M8 10l3 1M13 13l2-3M10 16l2-1"/>',
 core:'<circle cx="12" cy="12" r="5.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2 2M16.7 16.7l2 2M5.3 18.7l2-2M16.7 7.3l2-2"/><path d="M10 10.5l2 2 2-1.5"/>',
 feather:'<path d="M20 4C11 4 6 10 5 20"/><path d="M20 4c0 8-5 13-13 13M9 15l4-1M11 11l5-1M14 8l4-1"/>',
 fang:'<path d="M7 3h10c0 7-2 14-5 18C9 17 7 10 7 3z"/><path d="M9 7h6"/>',
 crystal:'<path d="M12 2l5 8-5 12-5-12z"/><path d="M7 10h10M12 2v20"/>',
 dust:'<path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5z"/><path d="M18 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8zM5.5 15l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"/>',
 tablet:'<path d="M5 4h10l4 5-3 11H6l-2-7 3-2-3-3z"/><path d="M8 9h6M8 13h4"/>',
 coin:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="5"/><path d="M12 9.5v5"/>',
 sword:'<path d="M17 4l3 3-10 10-3-3zM6 13l5 5M4 20l3-3"/>',
 greatsword:'<path d="M20 2v4L9 17l-4-4L18 2z"/><path d="M4 12l8 8M2.5 21.5l4-4"/>',
 staff:'<path d="M5 21L15.5 8.5"/><circle cx="17.5" cy="6.5" r="3"/><path d="M13.5 3.5l-1-1M21.5 10.5l1 1"/>',
 wand:'<path d="M4 20l9.5-9.5"/><path d="M16 3l1 2.5 2.5 1-2.5 1L16 10l-1-2.5-2.5-1 2.5-1z"/>',
 bow:'<path d="M7 3c8 3 8 15 0 18M7 3v18M4 12h15M16 9l3 3-3 3"/>',
 shield:'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><circle cx="12" cy="11" r="2"/>',
 tome:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/><path d="M12 6.5l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" fill="currentColor" stroke="none"/>',
 helmet:'<path d="M4 15a8 8 0 0 1 16 0v3H4z"/><path d="M12 7v11M4 15h16"/>',
 cap2:'<path d="M4 16c0-6 3-10 8-10s8 4 8 10z"/><path d="M2 16h20"/>',
 wizhat:'<path d="M13 2L7 16h10z"/><path d="M3 17c4 2.5 14 2.5 18 0"/>',
 hood:'<path d="M4 14c0-6 4-10 8-10s8 4 8 10c-2-2-5-3-8-3s-6 1-8 3z"/><path d="M18 13l3 6"/>',
 circlet:'<path d="M3 15l3-6 3 4 3-7 3 7 3-4 3 6z"/><path d="M3 18h18"/>',
 cloth:'<path d="M8 3l-5 3 2 4 2-1v12h10V9l2 1 2-4-5-3c-1 2-2 3-4 3S9 5 8 3z"/>',
 armor:'<path d="M8 4l4 2 4-2 4 4-3 2v10H7V10L4 8z"/><path d="M12 6v14M7 14h10"/>',
 cloak:'<path d="M8 3h8l1 4 3 14H4L7 7z"/><path d="M8 3c0 3 2 4 4 4s4-1 4-4"/>',
 pants:'<path d="M6 3h12l1 18h-5l-2-11-2 11H5z"/><path d="M6 6.5h12"/>',
 ring:'<circle cx="12" cy="14.5" r="6"/><path d="M9 6l3-3 3 3-3 2.5z"/>',
 necklace:'<path d="M5 3c0 6 3 10 7 10s7-4 7-10"/><path d="M12 13l-2.5 3 2.5 4 2.5-4z"/>',
 earring:'<circle cx="12" cy="5.5" r="2.5"/><path d="M12 8v3"/><path d="M12 11l-3 4 3 5.5 3-5.5z"/>',
 boots:'<path d="M7 3h6v10l6 3v4H5V9z"/><path d="M5 17h14"/>',
 bracer:'<path d="M6 7h12v10H6z"/><path d="M6 12h12M9.5 7v10M14.5 7v10"/>',
 clover:'<circle cx="9" cy="9" r="3"/><circle cx="15" cy="9" r="3"/><circle cx="9" cy="15" r="3"/><circle cx="15" cy="15" r="3"/><path d="M13 13l5 8"/>',
 heartgem:'<path d="M12 20C4 14 3 9 6 6c2-2 5-1 6 1 1-2 4-3 6-1 3 3 2 8-6 14z"/><path d="M9 9.5l3 3 3-3"/>',
 amulet:'<path d="M8 3l4 5 4-5"/><circle cx="12" cy="14" r="6"/><circle cx="12" cy="14" r="2.5"/>',
 crown:'<path d="M4 18L3 7l5 4 4-6 4 6 5-4-1 11z"/><path d="M4 21h16"/>',
 pearl:'<circle cx="12" cy="12" r="6.5"/><path d="M8.5 11a3.5 3.5 0 0 1 3-2.5"/>',
 leaf:'<path d="M5 19C4 9 10 4 20 4c0 10-5 16-15 15z"/><path d="M5 19L15 9"/>',
 cheese:'<path d="M3 13L15 5a7 7 0 0 1 6 8v6H3z"/><path d="M3 13h18"/><circle cx="8" cy="16" r="1"/><circle cx="15" cy="16.5" r="1.3"/>',
 candle:'<path d="M9 11h6v10H9z"/><path d="M12 11V9M12 2.5c2 2.2 2.5 3.3 2.5 4.3a2.5 2.5 0 0 1-5 0c0-1 .5-2.1 2.5-4.3z"/><path d="M6 21h12"/>',
 wheat:'<path d="M12 22V6M12 9c-3 0-4-2-4-4 3 0 4 2 4 4zM12 9c3 0 4-2 4-4-3 0-4 2-4 4zM12 14c-3 0-4-2-4-4 3 0 4 2 4 4zM12 14c3 0 4-2 4-4-3 0-4 2-4 4z"/>',
 gear:'<circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.8"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M5.3 5.3l2.8 2.8M15.9 15.9l2.8 2.8M5.3 18.7l2.8-2.8M15.9 8.1l2.8-2.8"/>',
 reed:'<path d="M8 22V9M13 22V7M18 22v-9"/><path d="M8 3.5v5.5M13 2v5M18 8v5" stroke-width="4"/>',
 bark:'<path d="M6 3h11l1 18H5z"/><path d="M8 7h4M12 11h4M8 15h5"/>',
 incense:'<path d="M6 15h12l-2 6H8z"/><path d="M10 12c-2-2 2-3.5 0-6M14 12c-2-2.5 2-4.5 0-8"/>',
 bone:'<path d="M7.5 9.5a2.5 2.5 0 1 0-3 3 2.5 2.5 0 1 0 4 2.5l7-7a2.5 2.5 0 1 0 2.5-4 2.5 2.5 0 1 0-3-1z" transform="translate(1 3)"/>',
 kelp:'<path d="M7 22c-3-5 3-7 0-12-1-3 0-5 1-7M13 22c-3-4 3-7 0-11-1-3 1-5 1-7M18 22c-2-4 2-6 0-10"/>',
 scales:'<path d="M4 6a4 4 0 0 0 8 0 4 4 0 0 0 8 0M4 12a4 4 0 0 0 8 0 4 4 0 0 0 8 0M8 18a4 4 0 0 0 8 0M4 6h16"/>',
 coral:'<path d="M12 22v-9M12 13L6 8V3M12 15l6-5V4M6 8L3 6M18 10l3-2M12 13V5"/>',
 flask:'<path d="M9 3h6M10 3v4c-3 1-5 3.5-5 7a7 7 0 0 0 14 0c0-3.5-2-6-5-7V3"/><path d="M6 14h12"/>',
 petal:'<path d="M12 12c-4-3-4-7 0-9 4 2 4 6 0 9zM12 12c5-1 8 1 8 5-4 2-7 0-8-5zM12 12c-5-1-8 1-8 5 4 2 7 0 8-5z"/>',
 web:'<path d="M12 2v20M3 7l18 10M3 17L21 7"/><path d="M12 7l4.3 2.5v5L12 17l-4.3-2.5v-5z"/>',
 meat:'<path d="M14 4c4 0 7 3 6 7-1 5-6 7-10 6l-3 3-1.5-1.5L4 17l3-3C6 9 9 4 14 4z"/><circle cx="14.5" cy="9.5" r="2"/>',
 hide:'<path d="M6 3l3 2h6l3-2 2 4-2 3v5l2 4-3 2-3-2h-4l-3 2-3-2 2-4v-5L4 7z"/>',
 thinwing:'<path d="M12 21C5 18 2 10 4 4c6 1 9 7 8 17zM12 21c7-3 10-11 8-17-6 1-9 7-8 17z"/>',
 ember:'<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3.5 2.5 3.5C11.5 9 10 6 12 3z"/>'};
const IMAP={red:['potion','#d23c3c'],orange:['potion','#e08a1e'],elixir:['potion','#d94e6a'],starhp:['potion','#c89b2a'],blue:['potion','#2f6fd0'],mana2:['potion','#2b96c8'],mana3:['potion','#6e44c8'],berry:['berry','#b03a6a'],stone:['gem','#2c9db5'],
 cap:['cap','#c8643e'],fur:['fur','#9b8d76'],goo:['goo','#2fa38b'],shell:['shell','#7a6135'],moss:['moss','#4f8a3a'],twig:['twig','#8a6a35'],wing:['wing','#5d4f78'],
 ore:['ore','#8a5a3c'],core:['core','#e0582a'],ash:['feather','#5f5753'],fang:['fang','#6f8aa0'],ice:['crystal','#3a9fd0'],dust:['dust','#d9a12b'],shard:['tablet','#8c7f5a'],coin:['coin','#c49a22'],
 ac1:['clover'],ac2:['boots'],ac3:['earring'],ac4:['bracer'],ac5:['crown'],ac6:['heartgem'],ac7:['heartgem'],ac8:['crown'],ac9:['ring'],ac10:['amulet'],ac11:['earring'],ac12:['necklace'],ac13:['ring'],
 hd1:['cap2'],hd2:['cap2'],hd7:['wizhat'],hd3:['helmet'],hd4:['hood'],hd5:['circlet'],hd6:['helmet'],
 ar1:['cloth'],ar2:['armor'],ar3:['armor'],ar4:['cloak'],ar5:['armor'],ar6:['cloak'],ar7:['armor'],
 pearl:['gem','#7fb3c8'],bellr:['ore','#8a6f4a'],volt:['crystal','#d9c24a'],plume:['feather','#4a5f9a'],dusk:['dust','#7a4a6a'],bellc:['crystal','#c9b27a'],
 ac14:['earring'],cr_fire:['crystal','#d4552b'],cr_water:['crystal','#2f78c4'],cr_wind:['crystal','#24977a'],cr_earth:['crystal','#9a6a35'],cr_holy:['crystal','#b8902a'],cr_dark:['crystal','#5a3d7a'],rp_fire:['potion','#d4552b'],rp_water:['potion','#2f78c4'],rp_wind:['potion','#24977a'],rp_earth:['potion','#9a6a35'],rp_holy:['potion','#b8902a'],rp_dark:['potion','#5a3d7a'],sc_exp:['tablet','#a7760a'],sc_drop:['tablet','#3a9a5b'],fd_meat:['meat','#9a4a2a'],fd_soup:['berry','#8a6a3a'],fd_stew:['shell','#6a7a5a'],en_fire:['crystal','#d4552b'],en_water:['crystal','#2f78c4'],en_wind:['crystal','#24977a'],en_earth:['crystal','#9a6a35'],en_holy:['crystal','#b8902a'],en_dark:['crystal','#5a3d7a'],powder:['dust','#8a8f9a'],guard:['tablet','#3b6aa0'],lordheart:['heart','#ba5f4f'],hammer:['ore','#706358'],lhammer:['ore','#b8691a'],ac15:['heartgem'],ac16:['ring'],hd8:['helmet'],hd9:['circlet'],ar8:['armor'],ar9:['cloak'],ar10:['armor']};
// 個別指定存倉／賣出時的「身上留幾個」
// 「全部存入」每種要存幾個：材料扣掉指定要留的；補給品（回復品與增益道具）留下身上要用的
const depQ=(k,t)=>{const I=IT(k),u=I.t==='use'||I.t==='buff';if(t==='use'?!u:I.t!==t)return 0;return Math.max(0,S.inv[k]-(t==='mat'?irKeep(k):u?Math.max(supTo(k),irKeep(k),S.set.useKeep):0))};
const keepBox=(k,g='')=>{const r=S.irule[k];return r==='stor'||r==='sell'?`<label class="mkeep">身上留 <input class="num" type="number" inputmode="numeric" id="mk-${g}-${esc(k)}" data-a="ikeep" data-k="${k}" min="0" max="9999" value="${irKeep(k)}"> 個，其餘${r==='stor'?'存倉':'賣出'}</label>`:''};
// 地區材料的圖示
Object.assign(IMAP,{dewdrop:['goo','#4a9ac0'],lilyp:['leaf','#4f8a4a'],moldch:['cheese','#b0902f'],wax:['candle','#c09a4a'],grain:['wheat','#b8902a'],millgear:['gear','#7a6135'],reed:['reed','#6f8a45'],birch:['bark','#8c7f6a'],incense:['incense','#9a6a8a'],relic:['bone','#a08a55'],seapearl:['pearl','#6f9db0'],kelp:['kelp','#3f7a55'],sand:['dust','#c0703a'],scale:['scales','#b06a35'],galeplume:['feather','#24977a'],brine:['crystal','#7a9ab0'],ember:['ember','#d4552b'],obsid:['ore','#3f3a4a'],rotwood:['bark','#6a5038'],soulf:['ember','#5a6fa8'],coral:['coral','#c8504a'],nacre:['shell','#9a86a8'],lumen:['crystal','#d0a02f'],holyoil:['flask','#b8902a'],bloomp:['petal','#b06aa0'],nectar:['flask','#c08a2e'],riftem:['ember','#a8402a'],brimst:['ore','#b0a030'],tombbone:['bone','#7f7768'],gravesoil:['dust','#5f5040'],crystl:['gem','#5a7ab8'],geode:['core','#7a5a9a'],frostc:['crystal','#5fa8c8'],snowfur:['fur','#7f95a5'],phfeath:['feather','#c8502a'],cinder:['ember','#c0651a'],thinwing:['thinwing','#6a9a9a'],silk:['web','#7f8790'],bfeather:['feather','#3a3a42'],boarmeat:['meat','#a8503a'],silverscale:['scales','#6f8aa0'],stonechip:['ore','#7f7f7a'],elytra:['shell','#b0502a'],eelskin:['hide','#4a4a68'],serpscale:['scales','#2f8a8a'],wfeather:['feather','#a09a80'],houndfang:['fang','#6a5a55'],crochide:['hide','#5f7a40'],mothdust:['dust','#8a7a9a'],gust:['amulet','#b8902a'],seal_r1:['coin','#c88a2e'],seal_r2:['coin','#2f78c4'],seal_r3:['coin','#8a46b8'],u_triad:['crown','#b8691a']});
const RAR=lv=>lv>=85?['#7a3f8a','神話']:lv>=65?['#ba5f4f','傳說']:lv>=50?['#9a794f','史詩']:lv>=30?['#8a5f3b','稀有']:lv>=15?['#4a4b30','精良']:['#706358','普通'];
function itGlyph(it,id){const m=IMAP[id];if(m)return m[0];if(it.t==='card')return'tablet';
 if(it.slot==='weapon')return it.cls==='sw'?(it.hd===2?'greatsword':'sword'):it.cls==='mg'?(it.hd===2?'staff':'wand'):'bow';
 if(it.slot==='shield')return it.cls==='mg'?'tome':'shield';return it.slot==='legs'?'pants':it.slot==='foot'?'boots':it.slot==='head'?'helmet':it.slot==='armor'?'armor':'ring'}
window.ITNOIMG=window.ITNOIMG||new Set();
function itIcon(k,sz=36){const id=bid(k),it=ITEMS[id];if(!it)return'';if(it.t==='card')return cardIcon(it.mon,sz);const m=IMAP[id],q=it.t==='eq'?qOf(k):-1,c=q>=0?QC[q]:(m&&m[1])||'#6b7a88',r=rf(k);   // 裝備的外框、底色都跟著品質；優良以上外框加粗
 return`<span class="iti${q>0?' q'+q:''}"${q>0?` title="${QN[q]}"`:''} style="--c:${c};width:${sz}px;height:${sz}px" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${IG[itGlyph(it,id)]}</svg>${ITNOIMG.has(it.n)?'':`<img src="物品圖示/${imgFile(it.n)}.webp" alt="" data-n="${it.n}" onerror="ITNOIMG.add(this.dataset.n);this.remove()">`}${r?`<em>+${r}</em>`:''}${it.t==='eq'&&elOf(k)?`<i class="ed" style="background:${ELC[elOf(k)]}">${elOf(k)}</i>`:''}${it.t==='eq'&&gi(k).cards.length?`<i class="cd">${gi(k).cards.length}</i>`:''}</span>`}
const typePill=sk=>sk.esc?'<span class="pill tl">脫身</span>':sk.pas?'<span class="pill tl">被動</span>':sk.pbuff?'<span class="pill bl">隊伍增益</span>':sk.buff?'<span class="pill bl">增益</span>':(sk.heal||sk.rev)?'<span class="pill tl">治療</span>':sk.tauntS?'<span class="pill ag">挑釁</span>':sk.debuff?'<span class="pill ag">減益／牽制</span>':`<span class="pill">${sk.el}・${sk.magic?'魔法':'物理'}</span>`;
// 攻擊技能與群體減益的範圍標籤
const areaPill=sk=>isAtk(sk)?`<span class="pill ${sk.aoe?'gd':''}">${sk.aoe?'範圍':'單體'}</span>`:sk.debuff&&sk.aoeDeb?'<span class="pill gd">群體</span>':'';
const areaTxt=(sk,lv)=>sk.aoe?`範圍傷害：目標周圍 2 格的其他怪物受到 ${R(sk.aoe(lv)*100)}% 傷害`:'單體傷害';
const debTxt=(b,dur)=>`${dur} 秒內 `+[b.def?`怪物防禦 -${R(b.def*100)}%`:'',b.slow?`怪物攻速 -${R(b.slow*100)}%`:'',b.taken?`怪物承受傷害 +${R(b.taken*100)}%`:'',b.atk?`怪物攻擊力 -${R(b.atk*100)}%`:'',b.blind?`怪物命中 -${R(b.blind*100)}%`:''].filter(Boolean).join('、');
function skInfo(sk,lv){
 if(sk.pas)return sk.desc(lv);
 if(sk.buff||sk.pbuff)return`${sk.pbuff?'全隊：':''}${sk.desc(lv)}・${bDur(sk,lv)} 秒・SP ${skSP(sk,lv)}${sk.cd?`・冷卻 ${sk.cd} 秒`:''}`;
 const tail=`・SP ${skSP(sk,lv)}${castOf(sk,lv)?`・詠唱 ${castOf(sk,lv).toFixed(1)} 秒`:''}${sk.cd?`・冷卻 ${sk.cd} 秒`:''}`;
 if(sk.heal)return(sk.ratio?`立即回復全隊 ${R((sk.heal[0]+sk.heal[1]*lv)*100)}% HP${sk.revAll?'，並讓倒下的隊友全部復活':''}${sk.cleanse?'，同時淨化異常狀態':''}`:`${sk.all?'全隊':'HP 最低的隊友'}回復 ${R((sk.heal[0]+sk.heal[1]*lv)*100)}% MATK 的 HP`)+tail;
 if(sk.rev)return`復活倒下的隊友，回復 ${R(sk.rev(lv)*100)}% HP`+tail;
 if(sk.esc)return`遇到危險時把隊伍帶到同一張獵場的別處，現身後全隊回復 ${R(sk.back(lv)*100)}% HP。主角和出戰的傭兵都能施放`+tail;
 if(sk.tauntS)return`強迫怪物攻擊自己 ${(sk.dur[0]+sk.dur[1]*lv).toFixed(1)} 秒（組隊時坦克自動使用）`+tail;
 if(sk.debuff){const p=[sk.aoeDeb?'目標與圍攻群怪':'單體目標'];if(sk.tauntD)p.push(`強制挑釁 ${sk.tauntD(lv).toFixed(1)} 秒並大幅提升仇恨`);if(sk.deb)p.push(debTxt(sk.deb(lv),sk.dDur));return p.join('・')+tail}
 const ex=[];if(sk.thr)ex.push(`仇恨 ×${sk.thr}`);if(sk.tauntD)ex.push(`附帶挑釁 ${sk.tauntD(lv).toFixed(1)} 秒`);
 if(sk.exec)ex.push(`目標 HP 低於 30% 時傷害 ×${sk.exec}`);if(sk.drain)ex.push(`造成傷害的 ${R(sk.drain(lv)*100)}% 轉為 HP`);
 if(sk.deb)ex.push(debTxt(sk.deb(lv),sk.dDur));
 return`傷害 ${R(skMul(sk,lv)*100)}%${hitsOf(sk,lv)>1?`（${hitsOf(sk,lv)} 段）`:''}・${areaTxt(sk,lv)}・射程 ${sk.range}`+tail+(ex.length?'・'+ex.join('・'):'');
}
function routeCard(cls,route,on,btn,g=S.g){const r=CLS[cls].routes[route];
 return`<div class="rc${on?' on':''}"><div class="rcfig">${bigPic(heroPic(cls,g,true,route,false))}</div><h4>${r.n}${rolePill(route)}</h4><small class="sub">${r.d}</small><small class="rtr">派系特性「${RTRAIT[route].n}」：${RTRAIT[route].d}</small><small class="rtr"><b>${ROLE[route].tip}</b></small><ul>${Object.keys(SK).filter(k=>SK[k].c===cls&&SK[k].r===route).map(k=>`<li>${SK[k].n}・${typePill(SK[k]).replace(/<[^>]+>/g,'')}${isAtk(SK[k])?SK[k].aoe?'・範圍':'・單體':''}</li>`).join('')}</ul>${btn||''}</div>`}
// 轉職：等級到了直接選派系
function advHTML(){const ok=advOK(),li=(t,now,need)=>`<li class="${now>=need?'done':'now'}">${now>=need?'✔ ':''}${t} ${need}（目前 ${now}）</li>`;
 return`<h3>轉職：${CLS[S.cls].n} → 二轉派系</h3><p class="sub">等級到了就能直接轉職，不需要任務或材料。從坦克、輸出、輔助三條派系選一條，之後也可以付費更換。</p><ol class="steps">${li('Lv',S.blv,ADV.blv)}${li('職業 Lv',S.jlv,ADV.jlv)}</ol>
 <p class="sub">轉職後職業等級從 1 重新開始（上限 70），HP／SP 成長提高，並獲得 10 點屬性點。${ok?'<b>條件都達到了，選一條派系吧。</b>':''}</p>
 <div class="routes">${Object.keys(ROLE).map(r=>routeCard(S.cls,r,false,B('advance',`轉職為${rName(S.cls,r)}`,`data-k="${r}"`,!ok,'btn hot'))).join('')}</div>`}
// 尋找隊伍（申請加入別人的隊伍）先收起來，等接上伺服器、有真人玩家時再打開
const ONLINE=false;
// 屬性分配與能力值（主角和傭兵共用）
function statHTML(){let h='';const d=der();
  const pc=pendCost(),pl=S.pts-pc,hp=hasPend(),cur=Object.fromEntries(Object.keys(STN).map(k=>[k,pv(k)])),dn=hp?der({...S,stats:cur}):d;
  const rec=new Set(statPlan(S.cls,S.route,S.adv)),tagN=S.adv?'派系建議':'職業建議';
  h+=rebHTML()+`<div class="trt">${traitTxt(S.cls,S.adv?S.route:null)}${S.adv?'':`<br><small class="sub">二轉後還會多一個派系特性。</small>`}</div>`;
  h+=`<p class="sub">屬性越高，加一點要花的點數越多（上限 99）。按住「＋」可以連續加點，按「確定」才會生效。</p><div class="stw"><div>`;
  for(const k in STN){const bon=d.b[k]-S.stats[k],v=pv(k),pn=PEND[k]||0;
   h+=`<div class="sc" data-cd="${k}"><div class="snm"><b>${STN[k]}</b>${rec.has(k)?`<span class="rtag">${tagN}</span>`:''}<small>${STD[k]}</small><div class="ef">每點：${perPoint(k,cur)}</div></div>
    <div class="ctl">${B('statDec','−',`data-k="${k}" aria-label="${STN[k]} 退回 1 點"`,!pn,'btn sm sb')}<div class="sv"><b>${v}</b><small class="pend${pn?'':' vh'}">+${pn}</small>${bon?`<small class="eqb">加成 +${bon}</small>`:''}</div>${B('stat','＋',`data-k="${k}" data-n="1" data-hold="1" aria-label="${STN[k]} 加 1 點"`,pl<sCost(v)||v>=99,'btn sm sb')}<small class="cost">需 ${sCost(v)}</small></div></div>`}
  const rows=[['ATK',d=>d.atk],['MATK',d=>d.matk],['DEF',d=>d.def],['HIT',d=>d.hit],['FLEE',d=>d.flee],['攻速',d=>aspdT(d.aspd)],['詠唱倍率',d=>d.castMul<=0?'0%（無詠唱）':R(d.castMul*100)+'%'],['爆擊率',d=>d.crit.toFixed(1)+'%'],['爆擊傷害',d=>R(d.critDmg*100)+'%'],['受到傷害',d=>R(d.taken*100)+'%'],['平衡調整',d=>[d.rbal?(d.rbal>0?'造成傷害 +':'造成傷害 ')+R(d.rbal*100)+'%':'',d.hb!==1?`獵場魔物 ×${d.hb}`:'',d.rboss!==1?`首領 ×${d.rboss}`:''].filter(Boolean).join('、')||'無'],['攻擊屬性',d=>d.el],['屬性抗性',d=>ELS.filter(e=>d.res[e]).map(e=>`${e} ${R(d.res[e]*100)}%`).join('、')||'無'],['隊伍站位',()=>allies().length>1?`第 ${formSlot(S)+1} 號位`:'單獨冒險'],['仇恨倍率',d=>d.threat.toFixed(1)],['HP 上限',d=>d.maxhp],['SP 上限',d=>d.maxsp],['負重上限',d=>d.mcCap?`${d.cap}（含傭兵 +${d.mcCap}）`:d.cap]];
  h+=`</div><div class="pvw"><div class="pvh">能力值${hp?' <span class="pend">預覽</span>':''}</div>${rows.map(([a,f])=>{const o=f(d),n=f(dn);return`<div><span>${a}</span><b>${o}${o!==n?` <span class="pend">→ ${n}</span>`:''}</b></div>`}).join('')}</div></div>`;
  h+=`<div class="stbar"><span>剩餘 <b>${pl}</b> 點${hp?`・暫配 <b class="pend">${pc}</b> 點`:''}</span><span style="flex:1"></span>${B('statAuto',S.adv?'依派系自動配':'依職業自動配','',pl<2,'btn')}${B('statUndo','還原','',!hp,'btn')}${B('statOK','確定',hp?`aria-label="確定分配 ${pc} 點屬性點"`:'',!hp,'btn pri')}</div>`;
  return h}
/* ---------- 行囊與倉庫的篩選 ----------
 每一類有自己的下拉選單：[代號, 名稱, 選項 [[值, 文字]…], 物品的值（可以是陣列，代表同時符合好幾個）或判斷函式]。
 選過的條件換分頁、換類別都會留著；重新整理網頁才清掉 */
const IFV={},ELX=['無',...ELS];
const eqCan=(ch,k)=>{const it=IT(k);return(!it.cls||it.cls===ch.cls)&&ch.blv>=needLv(k)};
// 詞條選單：依效果名稱排（同一件最多 4 條，所以可以選兩條，兩條都有才算符合）
const affNm=c=>{const x=FXL[AFF[c].k];return x[0]+(AFF[c].p&&/^(ATK|MATK|HP|SP)$/.test(x[0])?' %':'')};
const affOpt=()=>[['want','行動方針想要的詞條'],['none','沒有詞條'],...Object.keys(AFF).map(c=>[c,affNm(c)])],affVal=k=>{const a=gi(k).aff.map(x=>x[0]);return a.length?[...new Set(a),...(afHit(k)?['want']:[])]:['none']};
// 套裝選單：任一套裝、和身上同一套，再來是每一套
const setOpt=()=>[['any','任何套裝'],['worn','和身上同套'],['no','不屬於套裝'],...SETS.map((s,i)=>[String(i),s.n+'套裝'])];
const setVal=k=>{const i=SET_OF[bid(k)];return i==null?['no']:['any',String(i),...(setCount(S.eq)[i]?['worn']:[])]};
// 每個條件：[代號, 名稱, 選項, 取值, 只列出現在有的選項]
// 過時的裝備，同一次畫面只算一次
let oldC=null;const oldSet=()=>oldC||(oldC=new Set(storOld()));
const IFL={
 eq:[['cls','職業',()=>[...Object.entries(CLS).map(([k,c])=>[k,`${c.n}能用`]),['_','各職業通用']],k=>IT(k).cls?[IT(k).cls]:['_',...Object.keys(CLS)]],
  ['slot','部位',()=>ESLOT.map(s=>[s,ESN[s]]),k=>[IT(k).slot]],
  ['q','品質',()=>QN.map((n,i)=>[String(i),n]).reverse(),k=>[String(qOf(k))]],
  ['el','屬性',()=>ELX.map(e=>[e,e==='無'?'沒有屬性':e+'屬性']),k=>[elOf(k)||'無']],
  ['aff','詞條',affOpt,affVal,1],['aff2','再加一條詞條',affOpt,affVal,1],['set','套裝',setOpt,setVal,1],
  ['st','狀態',()=>[['any','隊伍裡有人穿了會更好'],['up','能穿且比身上好'],['can','現在就能穿'],['old','過時（隊伍用不到）'],...(S.mcs.length?[['mc','傭兵用得上']]:[]),['ref','強化過'],['hole','有空的卡片孔'],['crd','插了卡片'],['lock','已鎖定']],
   (k,v)=>v==='any'?upWho(k).length>0:v==='up'?canEq(k)&&eqGain(k)>0:v==='can'?canEq(k):v==='old'?oldSet().has(k):v==='mc'?S.mcs.some(c=>eqCan(c,k)&&eqGainOf(c,k)>.5):v==='ref'?rf(k)>0:v==='hole'?holes(k)>gi(k).cards.length:v==='crd'?gi(k).cards.length>0:!!S.lock[k]]],
 card:[['slot','部位',()=>CSLOT.map(s=>[s,CSN[s]]),k=>[IT(k).cs]],
  ['reg','地區',()=>Object.values(REGIONS).map(r=>[r.id,r.n]),k=>[cardReg(k)]],
  ['src','來源',()=>[['n','一般魔物'],['b','首領']],k=>[MON[IT(k).mon].boss?'b':'n']],
  ['fx','加成',()=>Object.keys(FXL).map(x=>[x,FXL[x][0]]),k=>Object.keys(CARD_FX[IT(k).mon]).filter(x=>FXL[x]),1]],
 use:[['kind','種類',()=>[['use','回復品'],['buff','增益道具'],['craft','強化與鍛造']],k=>[IT(k).t==='ref'?'craft':IT(k).t]]],
 mat:[['reg','掉落地區',()=>[...Object.values(REGIONS).map(r=>[r.id,r.n]),['_','不限獵場']],k=>{const a=matGrp().at[k]||[];return a.length?[...new Set(a.map(regOf))]:['_']}],
  ['use','用途',()=>[['craft','能拿來製作'],['sell','製作用不到']],k=>[CRAFT_MAT.has(k)?'craft':'sell']]]};
const iflOn=()=>(IFL[invF]||[]).filter(f=>IFV[invF+'.'+f[0]]);
// skip：算某個選單各選項有幾種時，先不看它自己的條件
const iflPass=(k,skip)=>(IFL[invF]||[]).every(f=>{const v=f[0]!==skip&&IFV[invF+'.'+f[0]];if(!v)return true;const r=f[3](k,v);return Array.isArray(r)?r.includes(v):!!r});
// 篩選預設收起來，讓物品一打開就看得到；套用中的條件列成標籤，點一下就取消
let ifOpen=false;
const iflTag=f=>{const v=IFV[invF+'.'+f[0]],o=f[2]().find(x=>x[0]===v);return`<button type="button" class="chip iftag" data-a="ifdel" data-k="${f[0]}" aria-label="取消條件：${f[1]} ${o?o[1]:v}">${o?o[1]:v} <span aria-hidden="true">×</span></button>`};
function iflHTML(ks){const L=IFL[invF];if(!L)return'';
 const mine=ks.filter(k=>invCat(IT(k).t)===invF),on=iflOn(),n=on.length?mine.filter(k=>iflPass(k)).length:mine.length;
 return`${ifOpen?`<div class="ifs">${L.map(([id,t,opt,val,has])=>{const cur=IFV[invF+'.'+id]||'',c={};if(val.length<2)for(const k of mine)if(iflPass(k,id))for(const v of val(k))c[v]=(c[v]||0)+1;
  return`<label class="${cur?'on':''}"><small>${t}</small><select data-if="${id}" aria-label="依${t}篩選"><option value="">不限</option>${opt().filter(([v])=>!has||c[v]||cur===v).map(([v,x])=>`<option value="${v}" ${cur===v?'selected':''}>${x}${val.length<2&&cur!==v?`（${c[v]||0}）`:''}</option>`).join('')}</select></label>`}).join('')}</div>`:''}
  ${on.length?`<div class="ifn"><span>符合 <b>${n}</b> / ${mine.length} 種</span>${on.map(iflTag).join('')}${on.length>1?B('ifclr','全部清除'):''}</div>`:''}`}
// 視窗上方的分頁列：[代號, 文字, 右邊的小數字]
const ctabs=(a,cur,L)=>`<div class="ctabs" role="tablist">${L.map(([k,n,c])=>`<button class="chip" role="tab" data-a="${a}" data-k="${k}" aria-pressed="${cur===k}" aria-selected="${cur===k}">${n}${c?` <b class="cnt">${c}</b>`:''}</button>`).join('')}</div>`;
const genderRow=()=>{const og=S.g==='m'?'f':'m';return`<div class="row"><div class="g"><b>性別</b> <small>${SEX[S.g]}性・只影響角色圖像</small></div>${B('gender',`改為${SEX[og]}性`,`data-k="${og}"`)}</div>`};
function refineHTML(ok){let h='';
  h+=`<p class="sub">每次強化消耗淬火石和 銀鐘幣。+4 以內一定成功；+5 起有機率失敗，失敗會讓強化等級 -1（裝備不會消失）。武器和魔導書每級 ATK／MATK +8% 再 +2；身體防具每級 DEF +2，頭部、腿部、鞋子和盾牌每級 DEF +1；飾品不能強化。最高 +${REF_MAX}：<b>+10 以後</b>每次要用首領掉的<b>霸主之心</b>，但每級的能力成長是前面的 1.5 倍。</p><p>淬火石：<b>${own('stone').toLocaleString()}</b>　霸主之心：<b>${own('lordheart').toLocaleString()}</b>　銀鐘幣：<b>${S.zeny.toLocaleString()}</b></p>`;
  for(const s of['head','body','legs','foot','lh','rh']){const k=S.eq[s];if(s==='lh'&&two(S.eq.rh))continue;if(!k){h+=`<div class="row"><div class="g"><small>${SLOTN[s]}</small><br>${S.mc&&eqOf(S)[s]?`自備的${nm(eqOf(S)[s])}（不能強化）`:'（沒有裝備）'}</div></div>`;continue}
   const r=rf(k);if(r>=REF_MAX){h+=`<div class="row">${itIcon(k)}<div class="g"><small>${SLOTN[s]}</small><br><b>${nm(k)}</b> <span class="pill gd">已達 +${REF_MAX}</span><br><small>${eqDesc(k)}</small></div></div>`;continue}
   const rate=REF_RATE[r],st=refStone(r),hc=refCore(r),fee=refFee(IT(k).lv||1,r);
   h+=`<div class="row">${itIcon(k)}<div class="g"><small>${SLOTN[s]}</small><br><b>${nm(k)}</b> → <b>${nm(setRf(k,r+1))}</b><br><small>目前：${eqDesc(k)}<br>強化後：${eqDesc(setRf(k,r+1))}</small><br><small>成功率 ${R(rate*100)}%</small> <span class="rate"><i style="width:${rate*100}%"></i></span><br><small>花費：淬火石 ×${st}、${hc?`<span class="${own('lordheart')<hc?'warnt':''}">霸主之心 ×${hc}</span>、`:''}${fee.toLocaleString()} 銀鐘幣</small></div>${B('refine','強化',`data-k="${s}"`,!ok||own('stone')<st||own('lordheart')<hc||S.zeny<fee,'btn hot')}</div>`}
  return h}
// 一眼看懂的詞條：名稱＋數值，百分比是這條數值占上限的多少；★ 是行動方針想要的
const affChips=k=>{const L=afList(),it=IT(k);return gi(k).aff.map(([c,v])=>{const p=Math.min(100,R(v/affMax(c,it)*100)),w=L.includes(c);return`<span class="afc${w?' w':''}${p>=90?' hi':''}">${w?'★':''}${fxText(affFx(c,v))}<small>${p}%</small></span>`}).join('')};
// 一件裝備的重點：部位、等級、主要數值、屬性、套裝、卡片孔
function eqSum(k){const it=IT(k),ho=holes(k),si=SET_OF[bid(k)],q=qOf(k),el=elOf(k),b=eqParts(k).filter(x=>/^(ATK|MATK|DEF) \d/.test(x)).slice(0,2).join(' ');
 return[`<b style="color:${QC[q]}">${QN[q]}</b>`,it.slot==='weapon'?`${it.hd===2?'雙手':'單手'}武器`:SLOTT[it.slot],`Lv ${it.lv}`,b,el?el+'屬性':'',si!=null?`${SETS[si].n}套裝${setCount(S.eq)[si]?`（身上 ${setCount(S.eq)[si]} 件）`:''}`:'',ho?`孔 ${gi(k).cards.length}/${ho}`:''].filter(Boolean).join('・')}
// 和主角身上比：能穿就給百分比，不能穿說明原因
const upTag=k=>{const w=upWho(k).find(x=>x[0]!==S);return w?`<span class="up upm">給${esc(w[0].name)} ${cmpPc(w[1])}</span>`:''};
function eqVs(k){return eqVs0(k)+(S.mcs.length?upTag(k):'')}
function eqVs0(k){const it=IT(k);if(it.cls&&it.cls!==S.cls)return`<span class="sub">${CLS[it.cls].n}用</span>`;const no=cmpNo(S,k),g=no?null:gainV(k)+(S.blv<needLv(k)?1e3:0);
 return g==null?'<span class="sub">雙手武器中</span>':`<span class="${cmpC(g)}">${cmpPc(g)}</span>${S.blv<needLv(k)?`<small class="sub">Lv ${needLv(k)} 才能穿</small>`:''}`}
// 整理預覽：TD 是玩家在預覽裡改過的處理方式
let TD={};
const lsOn=()=>S.set.invList&&(invF==='eq'||invF==='card');
// 卡片的加成、部位、地區、圖鑑狀態
const cardFxChips=k=>{const f=CARD_FX[IT(k).mon];return Object.keys(f).map(x=>fxText({[x]:f[x]})).filter(Boolean).map(t=>`<span class="afc">${t}</span>`).join('')};
const cardSum=k=>{const it=IT(k);return[`${CSN[it.cs]}卡片`,MON[it.mon].boss?'首領':'',REGIONS[cardReg(k)]?.n||'',S.cards&&S.cards[it.mon]?'圖鑑已收錄':'圖鑑還沒收錄'].filter(Boolean).join('・')};
function invRow(k,n,src){const pk=(src==='bag'?invPick:stPick).has(k),card=IT(k).t==='card',on=invSel&&invSel.k===k&&invSel.src===src;
 return`<div class="tdr ivr${pk?' picked':''}"><button type="button" class="ick" role="checkbox" aria-checked="${pk}" aria-label="勾選${nm(k)}" data-a="ipick" data-k="${k}" data-m="${src}"><i></i></button><button type="button" class="ivb${on?' on':''}" data-a="isel" data-k="${k}" data-m="${src}" aria-pressed="${!!on}">${itIcon(k,40)}<span class="g"><span class="tdn"><b>${S.lock[k]?`<i class="lk">${LOCKI}</i>`:''}${nm(k)}${n>1?` ×${n}`:''}</b>${src==='bag'&&S.newIt[k]?'<i class="nwt">新</i>':''}${card?'':`<span class="tdv">${eqVs(k)}</span>`}</span><small class="sub">${card?cardSum(k):eqSum(k)}</small><span class="afr">${card?cardFxChips(k):affChips(k)}</span></span></button></div>`}
const tdPlan=()=>{const P0=bagPlan(),has=new Set(P0.map(q=>q.k)),out=P0.map(q=>TD[q.k]?{...q,r:TD[q.k],pot:q.pot&&TD[q.k]===q.r}:q);for(const k in TD)if(!has.has(k)&&S.inv[k]&&!S.lock[k])out.push({k,r:TD[k],n:S.inv[k]});return out};
const tdRows=eq=>tdPlan().filter(q=>(IT(q.k).t==='eq')===eq);
const TD_O={sell:0,salv:1,stor:2,keep:3};
function tidyHTML(){if(!inCity())return svcGate('shop');const pl=tdPlan(),sum=r=>pl.filter(q=>q.r===r).reduce((a,q)=>a+q.n,0),z=pl.reduce((a,q)=>a+(q.r==='sell'?matZ(q.k,q.n):0),0),base={};for(const q of bagPlan())base[q.k]=q.r;
 if(!pl.length)return`<p class="sub">依目前的規則，行囊裡沒有要賣出、分解或存倉的東西。</p><div class="crow"><button type="button" class="btn" data-p="inv">打開行囊</button></div>`;
 const seg=(q,o)=>`<span class="seg tds" role="group" aria-label="${nm(q.k)}怎麼處理">${o.map(x=>`<button type="button" data-a="tdset" data-k="${q.k}" data-m="${x}" aria-pressed="${q.r===x}" class="${x}">${RULE_N[x]}</button>`).join('')}</span>`;
 const E=tdRows(true).sort((a,b)=>TD_O[base[a.k]||'keep']-TD_O[base[b.k]||'keep']||qOf(b.k)-qOf(a.k)||IT(b.k).lv-IT(a.k).lv),O=tdRows(false).sort((a,b)=>TD_O[base[a.k]||'keep']-TD_O[base[b.k]||'keep']||itSort(a.k,b.k));
 const all=(id,o)=>`<div class="mbulk"><span>全部改成</span><span class="seg tds">${o.map(x=>`<button type="button" data-a="tdall" data-k="${id}" data-m="${x}" class="${x}" aria-pressed="false">${RULE_N[x]}</button>`).join('')}</span></div>`;
 const upN=E.filter(q=>(q.r==='sell'||q.r==='salv')&&canEq(q.k)&&eqGain(q.k)>.05).length;
 const er=q=>{const o=['sell',...(canSalv(q.k)?['salv']:[]),'stor','keep'];return`<div class="tdr ${q.r}">${itIcon(q.k,38)}<div class="g"><div class="tdn"><b>${nm(q.k)}</b>${q.n>1?` ×${q.n}`:''}<span class="tdv">${eqVs(q.k)}</span></div><small class="sub">${eqSum(q.k)}</small><div class="afr">${affChips(q.k)}</div><div class="tdb">${seg(q,o)}<small class="sub">${TD[q.k]&&TD[q.k]!==base[q.k]?'你改的':q.up===2?'比身上好，先存倉':ruleOf(q.k).why}</small></div></div></div>`};
 const or=q=>`<div class="tdr sm ${q.r}">${itIcon(q.k,28)}<div class="g"><b>${nm(q.k)}</b> ×${q.n}<br><small class="sub">${q.r==='sell'?`賣得 ${matZ(q.k,q.n).toLocaleString()}`:ruleOf(q.k).why}</small></div>${seg(q,['sell','stor','keep'])}</div>`;
 return`<p class="sub">這是依「回城整理規則」排好的處理方式，還沒執行。想改哪一件，直接點那一件的按鈕。${upN?`<b class="warnt">要賣出或分解的裡面，有 ${upN} 件比身上好（▲）。</b>`:''}</p>
  ${E.length?`<h3>裝備 ${E.length} 種</h3>${all('eq',['sell','salv','stor','keep'])}${E.map(er).join('')}`:''}
  ${O.length?`<details class="tdo" ${dk('td_o')}><summary><b>材料與其他 ${O.length} 種</b><small>賣 ${O.filter(q=>q.r==='sell').length} 種・存 ${O.filter(q=>q.r==='stor').length} 種</small></summary>${all('ot',['sell','stor','keep'])}${O.map(or).join('')}</details>`:''}
  <div class="ibatch"><span>賣 <b>${sum('sell')}</b> 件（+${z.toLocaleString()}）・分解 <b>${sum('salv')}</b>・存倉 <b>${sum('stor')}</b>${sum('keep')?`・保留 <b>${sum('keep')}</b>`:''}</span><div class="crow">${B('tdre','還原','',!Object.keys(TD).length)}<button type="button" class="btn sm" data-p="set">改規則</button>${B('tdgo','確定整理','',!pl.some(q=>q.r!=='keep'),'btn pri')}</div></div>`}
// ── 全隊換裝：主角先挑，再輪到出戰的傭兵、待命的傭兵；前一個人換下來的，後面的人也能用。先列出來，確認才換 ──
let TM={off:new Set(),no:new Set()},tmC={k:'',v:null};
const hasMcs=()=>S.mc||S.mcs&&S.mcs.length>0;
const tmOwners=()=>{const a=mcActive();return[S,...a,...S.mcs.filter(c=>!a.includes(c))]};
// 一次算一個人：all=true 全部算完；false 只算下一個人，畫面先顯示算好的，不會整個卡住
let tmT=0;const TM_MS=40;const tmDone=()=>!!(tmC.v&&tmC.i>=tmC.ow.length);
function tmPlan(all=true){const ow=tmOwners(),L=gearPool(),ck=[ow.map(c=>[c.id,c.blv,c.route,c.skp,Object.values(c.stats),EQS.map(s=>c.eq[s])].join()).join('|'),L.map(k=>k+ownN(k)).join(),[...TM.off].join(),[...TM.no].join(),JSON.stringify(ow.map(c=>c.goal||0))].join('#');
 if(tmC.k!==ck){const P={};for(const k of L)P[k]=ownN(k);tmC={k:ck,v:[],i:0,ow,P,from:{}}}
 const{P,v:out,from}=tmC;
 while(tmC.i<ow.length){if(!all&&!tmC.go)break;const c=ow[tmC.i],id=c.id||'me';if(TM.off.has(id)){tmC.i++;out.push({c,id,off:1,ch:[],up:0});continue}
  if(!tmC.g)tmC.g=gearBestG(Object.keys(P).filter(k=>P[k]>0&&!TM.no.has(id+'|'+k)),k=>P[k]);
  const t0=performance.now(),f=()=>{let r;do r=tmC.g.next();while(!r.done&&(all||performance.now()-t0<TM_MS));return r},rr=c===S?f():asMerc(c,f);
  if(!rr.done)break;tmC.g=null;tmC.i++;tmC.go=0;const b=rr.value,n={...b.eq},o=c.eq;
  if(b.up<(c===S?5e-4:.005)){out.push({c,id,ch:[],up:0});continue}
  if(n.acc1!==o.acc1&&n.acc2!==o.acc2&&(n.acc1===o.acc2||n.acc2===o.acc1))[n.acc1,n.acc2]=[n.acc2,n.acc1];
  const ch=[];for(const s of EQS)if(o[s]!==n[s]){if(n[s]){P[n[s]]--;const w=(from[n[s]]||[]);ch.push({s,o:o[s],n:n[s],src:S.inv[n[s]]>0?'行囊':S.stor[n[s]]>0?'倉庫':w[0]?w[0]+'換下來的':'行囊'})}else ch.push({s,o:o[s],n:null})}
  for(const s of EQS)if(o[s]&&o[s]!==n[s]&&!noTouch(o[s])){P[o[s]]=(P[o[s]]||0)+1;(from[o[s]]=from[o[s]]||[]).push(c.name)}
  out.push({c,id,ch,up:b.pw*100,eq:n})}
 return out}
function tmGo(){const pl=tmPlan(),off=[];let n=0,p=0;
 for(const x of pl){if(!x.ch.length)continue;const f=()=>{for(const q of x.ch){if(q.o)off.push(q.o)}wearHold(x.eq)};x.c===S?f():asMerc(x.c,f);n+=x.ch.length;p++;
  log(x.c===S?'sys':'party',`${x.c.name}換裝：${x.ch.map(q=>`${SLOTN[q.s]} ${q.n?nm(q.n):q.o&&x.c!==S?'改用自備的':'空出來'}`).join('、')}（${x.up<0?'以套裝目標為主':`強 ${x.up.toFixed(1)}%`}）。`)}
 offBag(off);TM={off:new Set(),no:new Set()};return[p,n]}
// 全隊換裝時先不收進倉庫，等所有人都換完再看行囊重不重
function wearHold(eq){const c=OFF_HOLD;OFF_HOLD=true;try{return wearPlan(eq,true)}finally{OFF_HOLD=c}}
const tmWait=()=>{clearTimeout(tmT);tmT=setTimeout(()=>{if(P!=='team'||!S)return;if(tmDone()){paint('refresh');return}const i=tmC.i;tmC.go=1;tmPlan(false);if(tmC.i!==i)paint('refresh');else tmWait()},16);return'<section class="tmw"><p class="sub">還有人正在挑選…</p></section>'};
function teamHTML(){if(!svcOK('stor'))return svcGate('stor');const pl=tmPlan(false),dn=tmDone(),n=pl.reduce((a,x)=>a+x.ch.length,0);
 const one=x=>{const c=x.c;return`<section class="tmw${x.off?' off':''}"><div class="tmh"><button type="button" class="tmc" role="checkbox" aria-checked="${!x.off}" data-a="tmwho" data-k="${x.id}"><i aria-hidden="true">${x.off?'':'✓'}</i><b>${esc(c.name)}</b></button><small class="sub">Lv ${c.blv}・${c.adv&&c.route?rName(c.cls,c.route):CLS[c.cls].n}${c!==S&&!mcActive().includes(c)?'・待命中':''}</small><span class="tdv">${x.off?'<span class="sub">不換</span>':x.ch.length?x.up<0?'<span class="up">◈ 湊套裝</span>':`<span class="up">▲ +${x.up.toFixed(1)}%</span>`:'<span class="sub">已經最好</span>'}</span></div>
  ${x.ch.map(q=>`<div class="tdr">${q.n?itIcon(q.n,38):'<span class="iti ph"></span>'}<div class="g"><div class="tdn"><b>${q.n?nm(q.n):c===S?'空出來':'改用自備的'}</b><span class="tdv"><small>${SLOTN[q.s]}${q.n?'・'+q.src:''}</small></span></div>${q.n?`<small class="sub">${eqSum(q.n)}</small><div class="afr">${affChips(q.n)}</div>`:''}<div class="tdb"><small class="sub">換下：${q.o?nm(q.o):c===S?'原本沒有':'自備的'}</small>${q.n?`<button type="button" class="btn sm" data-a="tmno" data-k="${x.id}|${q.n}">不換這件</button>`:''}</div></div></div>`).join('')}</section>`};
 return`<p class="sub">從行囊和倉庫替每個人挑最強的一套，主角先挑，再輪到傭兵。還沒執行；鎖定的和裝備組裡的不會動，換下來的放回行囊（太重時改放倉庫）。</p>${pl.map(one).join('')}${dn?'':tmWait()}
  <div class="ibatch"><span aria-live="polite">${dn?n?`共換 <b>${n}</b> 個部位`:'大家身上都已經是最好的了':`正在挑選…（${pl.length} / ${tmC.ow.length}）`}</span><div class="crow">${B('tmre','還原','',!TM.off.size&&!TM.no.size)}${B('tmgo','確定換上','',!n||!dn,'btn pri')}</div></div>`}
// 倉庫頁：清理過時裝備（按兩次才執行）
let oldOp=false;
function oldBar(){const L=[...oldSet()];if(!L.length)return'';const n=L.reduce((a,k)=>a+S.stor[k],0),z=L.reduce((a,k)=>a+IT(k).price*S.stor[k],0),sg=oldSig(L),b=(k,t,ok)=>B('oldgo',cleanArm===k+sg?`確定${t} ${n} 件${k==='sell'?`（${z.toLocaleString()}）`:''}？`:`${t}這些`,`data-k="${k}"`,!ok,cleanArm===k+sg?'btn sm hot':'btn sm');
 if(!oldOp)return`<div class="oldl"><span>過時裝備 <b>${n}</b> 件</span>${B('oldop','處理')}</div>`;
 return`<div class="offup rech"><span>倉庫裡有 <b>${n}</b> 件過時裝備，隊伍裡沒人穿了會更好。<small class="sub">鎖定、裝備組、插卡、強化過、秘寶和傳說不算在內。</small></span><span class="crow">${B('oldsee','看清單')}${b('salv','分解',svcOK('smith'))}${b('sell','賣掉',svcOK('shop'))}${B('oldop','收起')}</span></div>`}
const oldSig=l=>'|old|'+l.map(k=>k+'×'+S.stor[k]).sort().join('|');
const PANELS={
 team(){return teamHTML()},
 tidy(){gnC.clear();return tidyHTML()},
 char(){if(WHO==='_merc'&&!ONLINE)return whoBar('char')+mcPanel();const c=whoC();return whoBar('char')+(c?mcChar(c):PANELS.charMe())},
 charMe(){if(charTab==='adv'&&S.adv)charTab='stat';
  const h=ctabs('ctab',charTab,[['stat','屬性',S.pts],['eq','裝備',wpHint()?'!':0],['skill','技能',S.skp],['build','配點方案'],['look','外觀'],...(S.adv?[]:[['adv','轉職',advOK()?'!':0]])]);
  return h+(charTab==='skill'?PANELS.skillOf():charTab==='adv'?advHTML():charTab==='build'?buildHTML():charTab==='look'?lookHTML():charTab==='eq'?'<p class="sub">點一個欄位，下方會列出能換上的裝備和數值差異。</p>'+eqPanel():statHTML()+mcRst())},
 skill(){return PANELS.char()},
 skillOf(){const tabs=S.adv?[['base',CLS[S.cls].n+'技能'],['route',cn()+'技能'],['respec','更換派系'],['mom','連殺氣勢']]:[['base',CLS[S.cls].n+'技能'],['route','二轉職業'],['mom','連殺氣勢']];
  if(!tabs.some(t=>t[0]===skTab))skTab='base';
  let h=`<div class="ctabs" role="tablist">${tabs.map(([k,n])=>`<button class="chip" role="tab" data-a="sktab" data-k="${k}" aria-pressed="${skTab===k}" aria-selected="${skTab===k}">${n}</button>`).join('')}</div>`;
  if(skTab==='mom')return h+`<div class="sgrid">${momHTML()}</div>`;
  if(skTab==='route'&&!S.adv)return h+`<p class="sub">Lv ${ADV.blv}、職業 Lv ${ADV.jlv} 後，可以到「角色 → 轉職」從下面三條派系選一條（之後可付費更換）：</p><div class="routes">${Object.keys(ROLE).map(r=>routeCard(S.cls,r,false)).join('')}</div>`;
  if(skTab==='respec'){const fee=S.freeRespec?0:20000;return h+`<p class="sub">${S.freeRespec?'這次可以<b>免費</b>更換一次。':`更換派系要 ${fee.toLocaleString()} 銀鐘幣，`}目前派系技能的點數會全部退還。</p><div class="routes">${Object.keys(ROLE).filter(r=>r!==S.route).map(r=>routeCard(S.cls,r,false,B('respec',`改走${rName(S.cls,r)}`,`data-k="${r}"`,S.zeny<fee,'btn pri'))).join('')}</div>`}
  const st=((S.st.who||{}).me||{}).sk||{},tot=Object.values(st).reduce((a,v)=>a+v[1],0),pct=v=>tot?` (${R(v/tot*100)}%)`:'',sl=spLeft();
  h+=`<p class="sub">什麼時候施放，按技能上的「什麼時候放」設定。被動技能學了就生效。用「＋」暫配技能點，按「確定」才會學會。</p>`;
  if(skTab==='base'&&st.atk)h+=`<p class="sub">普通攻擊：本次 ${st.atk[0].toLocaleString()} 次・傷害 ${st.atk[1].toLocaleString()}${pct(st.atk[1])}</p>`;
  const card=id=>{const sk=SK[id],lv=S.skills[id]||0,p=SPEND[id]||0,lk=skLock(id),tg=lv+p,pre=skPreTxt(sk);
   const nxOf=q=>{const g=lv+q;if(!g)return`學會後：${skInfo(sk,1)}`;if(!lv)return`學會後（Lv ${q}）：<b class="up">${skInfo(sk,q)}</b>`;const t=q?g:lv+1;return`<span class="klv2">Lv ${lv} → ${t}</span>${diffInfo(skInfo(sk,lv),skInfo(sk,t))}`};
   let nx,rs='';if(lk)nx=`<span class="dn">${typeof lk==='number'?`二轉職業 Lv ${lk} 解鎖（還差 ${lk-S.jlv} 級）`:lk}</span><br><small>學會後：${skInfo(sk,1)}</small>`;
   else if(lv>=10)nx=`已滿級：${skInfo(sk,10)}`;
   else{nx=nxOf(p);let m=0;for(let q=0;lv+q<=10;q++){const x=nxOf(q),w=x.replace(/<[^>]*>/g,'').length;if(w>m){m=w;rs=x}}}   // rs：加點過程中最長的說明，看不見但先佔好位置，加點時卡片高度不變
   const u=st[id],use=u&&(u[0]||u[1]||u[2])?`<div class="ku">本次：${u[0].toLocaleString()} 次${u[1]?`・傷害 ${u[1].toLocaleString()}${pct(u[1])}`:''}${u[2]?`・回復 ${u[2].toLocaleString()}`:''}</div>`:'';
   return`<div class="kc${lk?' lk':''}" data-cd="${id}"><div class="kh">${skIcon(id,34)}<b>${sk.n}</b>${typePill(sk)}${areaPill(sk)}<span style="flex:1"></span><span class="klv">${lk||lv>=10?'':`<span class="pend${p?'':' vh'}">+${p}</span> `}Lv ${lv}<small> / 10</small></span></div>
    <div class="pips">${Array.from({length:10},(_,i)=>`<i class="${i<lv?'f':i<tg?'p':''}"></i>`).join('')}</div>${pre&&!lk?`<div class="kh2">前置：${pre}</div>`:''}
    <div class="nx">${rs?`<div>${nx}</div><div class="vh" aria-hidden="true">${rs}</div>`:nx}</div>${lk?'':elHint(sk)}${use}
    <div class="kf">${lv&&!sk.pas?`<button type="button" class="krl${skUse(id)?'':' off'}" data-p="set" data-rule="${id}"><b>什麼時候放</b><small>${skUse(id)?skTxt(skRuleOf(id)):'目前不使用'}</small></button>`:'<span style="flex:1"></span>'}${lk?'':B('skdec','−',`data-k="${id}" aria-label="${sk.n} 退回 1 點"`,!p,'btn sm sb')+B('skinc','＋',`data-k="${id}" aria-label="${sk.n} 加 1 點"`,sl<1||tg>=10,'btn sm sb')}</div></div>`};
  h+=`<div class="kgrid">${skList(skTab).map(card).join('')}</div>`;
  h+=`<div class="stbar"><span>剩餘技能點 <b>${sl}</b>${spSum()?`・暫配 <b class="pend">${spSum()}</b>`:''}</span><span style="flex:1"></span>${B('skAuto',S.adv?'依派系自動配':'平均分配','',sl<1,'btn')}${B('skUndo','還原','',!spSum(),'btn')}${B('skOK','確定','',!spSum(),'btn pri')}</div>`;
  return h},
 party(){if(!ONLINE)return mcPanel();const tabs=[['mine','我的隊伍'],['find','尋找隊伍']];if(!tabs.some(t=>t[0]===ptTab))ptTab='mine';
  let h=`<div class="ctabs" role="tablist">${tabs.map(([k,n])=>`<button class="chip" role="tab" data-a="pttab" data-k="${k}" aria-pressed="${ptTab===k}" aria-selected="${ptTab===k}">${n}</button>`).join('')}</div>`;
  const mrow=(m,me,ldr)=>`<div class="row">${clsBadge(m.cls,m)}<div class="g">${ldr?`<span class="ldr">${CROWN}</span> `:''}<b>${esc(m.name)}</b>${me?'（你）':''} <small>Lv ${m.lv}・${m.adv&&m.route?rName(m.cls,m.route):CLS[m.cls].n}</small> ${rolePill(ptRole(m))}</div><small class="sub">${me?MAPS[S.map].n:m.dead?'<span class="warnt">倒地</span>':`HP ${R(m.hp)} / ${der(compChar(m)).maxhp}`}</small></div>`;
  const meM={name:S.name,cls:S.cls,lv:S.blv,adv:S.adv,route:S.route};
  if(ptTab==='mine'){
   if(!S.pt){h+=`<p class="sub">你目前沒有隊伍。到「尋找隊伍」看看每張獵場有哪些隊伍在招人，申請後由隊長決定要不要讓你加入。</p>`;
    if(S.ptApp){const p=ptFind(S.ptApp.id)||S.ptApp.snap;h+=`<div class="svcg"><span class="svd"></span><div>已向「<b>${esc(p.name)}</b>」（${MAPS[p.map].n}）送出申請，等待隊長${esc(p.leader)}回覆……</div>${B('ptcancel','取消申請')}</div>`}
    else h+=`<div class="row">${B('pttab','尋找隊伍',`data-k="find"`,false,'btn pri')}</div>`;
    return h}
   const p=S.pt;
   h+=`<div class="pthd"><div><b>${esc(p.name)}</b><br><small class="sub">隊長 ${esc(p.leader)}・獵場 ${MAPS[p.map].n}（${MAPS[p.map].r}）・${p.members.length+1} / ${p.max} 人</small></div>${B('ptleave','退出隊伍','',false,'btn')}</div>`;
   h+=`<h3>隊伍設定</h3><div class="kvl"><div><span>經驗分配</span><b>${p.exp==='each'?'各自取得（依傷害比例）':'均分（含組隊加成）'}</b></div><div><span>掉落分配</span><b>一般怪輪流、首領各自判定</b></div><div><span>獵場</span><b>由隊長決定・${MAPS[p.map].n}</b></div><div><span>等級條件</span><b>Lv ${p.lv[0]}–${p.lv[1]}</b></div></div><p class="sub">只有隊長能改設定。要換獵場請先退出隊伍。</p>`;
   h+=`<h3>隊員</h3>`+S.party.map((m,i)=>mrow(m,0,i===0)).join('')+mrow(meM,1,0);
   h+=`<p class="sub">隊員會跟著你一起戰鬥：坦克吸引怪物、輔助治療與加增益、倒下的隊員約 ${MC_RT} 秒後歸隊。你升級時隊員也會跟著升級。試煉塔是個人挑戰，隊員不會參加。</p><p class="sub demo">目前是單機版，隊員是遊戲裡的冒險者；之後接上伺服器就會換成真人玩家。</p>`;
   return h}
  // 尋找隊伍
  const b=ptBoard(),ids=Object.keys(b);if(!ids.includes(ptMap))ptMap=S.hunt&&b[S.hunt]?S.hunt:ids[0];
  h+=`<p class="sub">每張獵場都有冒險者在招募隊員。申請後由隊長同意才會加入；加入後在隊長選的獵場一起狩獵。</p>`;
  h+=`<div class="ifl">${ids.map(k=>`<button class="chip" data-a="ptmap" data-k="${k}" aria-pressed="${ptMap===k}">${MAPS[k].n} ${b[k].length}</button>`).join('')}<span style="flex:1"></span>${B('ptrefresh','重新整理')}</div>`;
  h+=`<div class="ptlist">${b[ptMap].map(p=>{const why=ptCheck(p),pend=S.ptApp&&S.ptApp.id===p.id;
   return`<div class="ptc"><div class="pth"><b>${esc(p.name)}</b><small class="sub">隊長 ${esc(p.leader)}</small><span style="flex:1"></span><span class="pill">${p.members.length} / ${p.max} 人</span></div>
    <div class="ptm">${p.members.map(m=>`<span title="${esc(m.name)}・Lv ${m.lv}・${CLS[m.cls].n}">${clsBadge(m.cls,m)}<small>${esc(m.name)}<br>Lv ${m.lv}</small></span>`).join('')}${Array.from({length:Math.max(0,Math.min(3,p.max-p.members.length))},()=>'<span class="emp"><i></i><small>空位</small></span>').join('')}</div>
    <div class="ptf"><small class="sub">Lv ${p.lv[0]}–${p.lv[1]}・經驗${p.exp==='each'?'各自取得':'均分'}${p.need.length?`・徵${p.need.map(r=>ROLE[r].n).join('、')}`:''}</small><span style="flex:1"></span>${pend?'<small class="pend">申請中…</small>':B('ptapply','申請加入',`data-k="${p.id}"`,!!why||!!S.ptApp,'btn sm pri')}</div>
    ${why&&!S.pt?`<small class="dn">${why}</small>`:''}</div>`}).join('')}</div>`;
  h+=`<p class="sub demo">目前是單機版，列表上是遊戲裡的冒險者，約每 10 分鐘（遊戲時間）換一批；加入後隊員會實際參戰。之後接上伺服器就會換成真人玩家的隊伍。</p>`;
  return h},
 stor(){return PANELS.inv()},
 inv(){gnC.clear();oldC=null;const d=der(),inTown=inCity(),shopOK=svcOK('shop'),storOK=svcOK('stor'),smithOK=svcOK('smith'),w=wt(),pc=w/d.cap;
  if(invSel&&!((invSel.src==='stor'?S.stor:S.inv)[invSel.k]))invSel=null;
  for(const k of[...invPick])if(!S.inv[k])invPick.delete(k);for(const k of[...stPick])if(!S.stor[k])stPick.delete(k);
  let h=ctabs('invtab',invTab,[['bag',`行囊 ${R(pc*100)}%`],['stor',`倉庫 ${storUsed()}/${storCap()}`]]);
  h+=`<div class="wbar ${pc>=.9?'hi':pc>=.75?'mid':''}"><div class="wl"><span>負重 <b>${w}</b> / ${d.cap}${d.mcCap?`<span class="hidm">（含傭兵 +${d.mcCap}）</span>`:''}（${R(pc*100)}%）${pc>OVW?'・超重：移動變慢、不能放技能、不會自然回復':''}</span><span><img src="物品圖示/銀鐘幣.webp" alt="" width="20" height="20" style="vertical-align:-4px;margin-right:4px" onerror="this.remove()">銀鐘幣 <b>${S.zeny.toLocaleString()}</b></span></div><span class="wt"><i style="width:${Math.min(100,pc*100)}%"></i></span></div>`;
  if(pc>.7&&recOld()&&!S.recNo){const t=recTry(),L=[t.stor?`${t.stor} 件存倉`:'',t.salv?`${t.salv} 件分解`:'',t.sell?`${t.sell} 件賣掉`:''].filter(Boolean);h+=`<div class="offup rech"><span><b>▲ 精工以上的裝備設成「保留」，行囊快滿了。</b><br>建議改成：精工看詞條（詞條好的存倉，其他分解），極品以上存倉。${L.length?`套用後，下次回城會多處理：${L.join('、')}。鎖定的和裝備組裡的不會動。`:''}</span><span class="crow">${B('recgo','套用建議規則','',false,'btn sm pri')}${B('recno','不用，維持現在的')}</span></div>`}
  const cnt=o=>{const ks=Object.keys(o);return{all:ks.length,eq:ks.filter(k=>IT(k).t==='eq').length,use:ks.filter(k=>invCat(IT(k).t)==='use').length,mat:ks.filter(k=>IT(k).t==='mat').length,card:ks.filter(k=>IT(k).t==='card').length}};
  const c=cnt(invTab==='stor'?{...S.inv,...S.stor}:S.inv);
  h+=`<div class="ifl"><div class="ifc">${[['all','全部'],['eq','裝備'],['card','卡片'],['use','消耗品'],['mat','材料']].map(([k,n])=>`<button class="chip" data-a="ifilt" data-k="${k}" aria-pressed="${invF===k}">${n} ${c[k]}</button>`).join('')}</div>
   <div class="ift"><span class="itb">${IFL[invF]?`<button type="button" class="btn sm" data-a="ifopen" aria-expanded="${ifOpen}">${ifOpen?'▲ 收起':'▼ 篩選'}${iflOn().length?`（${iflOn().length}）`:''}</button>`:''}
   ${invF==='eq'||invF==='card'?`<button type="button" class="btn sm" data-a="ivview" aria-label="切換成${S.set.invList?'圖格':'清單'}檢視">${S.set.invList?'▦ 圖格':'☰ 清單'}</button>`:''}
   ${inTown&&invTab==='bag'?B('tidy','一鍵整理'):''}
   ${(()=>{if(invF==='eq'&&IFV['eq.st']==='any')return`<button type="button" class="btn sm pri" data-a="tmopen">${S.mcs.length?'全隊一鍵換裝':'一鍵換裝'}</button>`;const n=upList().length;return n?`<button type="button" class="btn sm upb" data-a="upgo">▲ 比身上好 ${n}</button>`:''})()}</span>
   <label class="isrt"><span>排序</span> <select data-a="isort" aria-label="排序">${Object.entries(ISORT).filter(([k])=>invF==='eq'||k!=='gain'&&k!=='aff').map(([k,n])=>`<option value="${k}" ${invSort===k?'selected':''}>${n}</option>`).join('')}</select></label></div></div>`+iflHTML([...new Set([...Object.keys(S.inv),...(invTab==='stor'?Object.keys(S.stor):[])])]);
  if(ifOpen&&invF==='eq')h+=`<p class="qlg">裝備外框：${QN.map((t,i)=>`<span><i style="--c:${QC[i]}"${i?' class="b"':''}></i>${t}</span>`).join('')}　<span><b style="color:var(--moss-deep)">▲</b> 比身上好</span></p>`;
  const fOn=iflOn().length>0,fBag=fOn?Object.keys(S.inv).filter(k=>invPass(k)):[],none=t=>fOn?t+'沒有符合篩選條件的物品。':t+'沒有這類物品。';
  const tile=(k,n,src)=>{const pk=(src==='bag'?invPick:stPick).has(k),on=invSel&&invSel.k===k&&invSel.src===src,up=IT(k).t==='eq'&&canEq(k)&&eqGain(k)>0,t=`${qTag(k)}${nm(k)} ×${n}`;
   return`<div class="itw${pk?' picked':''}"><button class="itl${on?' on':''}" data-a="isel" data-k="${k}" data-m="${src}" title="${t}" aria-label="${t}${up?'，比身上好':''}" aria-pressed="${!!on}"><span class="itp">${itIcon(k,42)}${n>1?`<b>${n>999?'999+':n}</b>`:''}${src==='bag'&&S.newIt[k]?'<i class="nw">新</i>':''}${S.lock[k]?`<i class="lk">${LOCKI}</i>`:''}</span><span class="itn">${up?'<i class="upn" title="比身上裝備更好">▲</i>':''}${nm(k)}</span></button><button type="button" class="ick" role="checkbox" aria-checked="${pk}" aria-label="勾選${nm(k)}" data-a="ipick" data-k="${k}" data-m="${src}"><i></i></button></div>`};
  const grid=(o,src,empty)=>{const ks=Object.keys(o).filter(k=>invPass(k)).sort((a,b)=>itCmp(a,b,src));return ks.length?lsOn()?`<div class="ivl">${ks.map(k=>invRow(k,o[k],src)).join('')}</div>`:`<div class="igrid">${ks.map(k=>tile(k,o[k],src)).join('')}</div>`:`<p class="sub">${empty}</p>`};
  let main='';
  if(invTab==='stor'){
   main+=svcGate('stor');const all=src=>B('iball','全選'+(fOn?'符合的':''),`data-k="${src}"`);
   main+=`<div class="ish"><b>倉庫 <small>${storUsed()} / ${storCap()} 格<span class="hidm">・各城共用、不佔負重</span></small></b><span>${all('stor')}</span>${allNoteHTML('stor')}</div>`+storXBar(storOK)+oldBar()+grid(S.stor,'stor',none('倉庫裡'));
   main+=`<div class="ish"><b>行囊</b><span>${all('bag')}${fOn?B('depFil',`存入符合的 ${fBag.length} 種`,'',!storOK||!fBag.length):[['mat','材料'],['eq','裝備'],['card','卡片'],['use','補給品']].map(([t,x])=>B('depAll',t==='use'?'多的補給品存入':`${x}全部存入`,`data-k="${t}"`,!storOK||!Object.keys(S.inv).some(k=>depQ(k,t)>0))).join('')}</span>${allNoteHTML('bag')}</div>`+grid(S.inv,'bag',none('行囊裡'));
  }else{
   const jk=junk(),jm=junk0().length-jk.length,arm=k=>cleanArm===k+junkSig(jk),jz=jk.reduce((a,k)=>a+IT(k).price*S.inv[k],0),jn=jk.reduce((a,k)=>a+S.inv[k],0);
   main+=`<div class="ish ishb"><small>勾選${lsOn()?'左邊':'左上角'}的方框，就能一次賣出、分解或存倉。</small><span>${B('iball','全選'+(fOn?'符合的':''),'data-k="bag"')}</span>${allNoteHTML('bag')}</div>`;
   main+=grid(S.inv,'bag',Object.keys(S.inv).length?none('行囊裡'):'行囊是空的。');
   main+=`<div class="ish"><span class="sub">${jk.length?`有 ${jn} 件裝備比身上的差或用不到（已鎖定、裝備組、插卡${S.set.keepRef?'與已強化':''}的不算）。`:'沒有比身上差的舊裝備。'}${jm?`替傭兵留下 ${jm} 種。`:''}</span><span class="crow">${shopOK?B('clean',arm('sell')?`確定賣出 ${jn} 件（${jz.toLocaleString()} 銀鐘幣）`:'賣掉這些','',!jk.length,arm('sell')?'btn sm hot':'btn sm'):''}${smithOK?B('clean',arm('salv')?`確定分解 ${jn} 件？`:'分解這些','data-k="salv"',!jk.length,arm('salv')?'btn sm hot':'btn sm'):''}</span></div>`}
  // 詳情
  let dt='<div class="idt idt0"><p class="sub">點一格物品查看詳情；點裝備可以和身上穿的比較，並直接賣掉或存取。</p></div>';
  if(invSel&&IT(invSel.k).t!=='eq'){const k=invSel.k,src=invSel.src,it=IT(k),n=(src==='stor'?S.stor:S.inv)[k],rr=it.t==='eq'?RAR(it.lv):null,lk=!!S.lock[k];
   let a='';
   if(src==='stor'){a+=B('wd','取出 1',`data-k="${k}" data-n="1"`,!storOK)+(n>1?B('wd','全部取出',`data-k="${k}" data-n="99999"`,!storOK):'')}
   else{
    if(it.t==='use')a+=B('use','使用',`data-k="${k}"`);if(it.t==='buff')a+=B('ubuf','使用',`data-k="${k}"`);
    if(it.t==='eq'){const ok=canEq(k),blk=it.slot==='shield'&&two(S.eq.rh);a+=it.slot==='acc'?B('equip','戴到飾品一',`data-k="${k}" data-n="1"`,!ok)+B('equip','戴到飾品二',`data-k="${k}" data-n="2"`,!ok):B('equip','換上',`data-k="${k}"`,!ok||blk)}
    a+=B('ilock',lk?'解除鎖定':'鎖定',`data-k="${k}"`);
    if(it.t==='eq'&&smithOK)a+=B('salv',`分解（${salvTxt(qOf(k),k)}）`,`data-k="${k}"`,lk||!canSalv(k));
    if(shopOK)a+=B('sell','賣 1',`data-k="${k}" data-n="1"`,lk)+(n>1?B('sell','全部賣出',`data-k="${k}" data-n="99999"`,lk):'');if(storOK){const kn=irKeep(k);if(kn&&n>kn)a+=B('dep',`存入 ${n-kn}（身上留 ${kn}）`,`data-k="${k}" data-n="${n-kn}"`);a+=B('dep',kn?'全部存入':'存入倉庫',`data-k="${k}" data-n="99999"`)}
    }
   let cmp='';if(it.t==='eq'&&src==='bag'){
    if(it.cls&&it.cls!==S.cls)cmp=`<p class="dn">${CLS[it.cls].n}系專用，你用不了</p>`;
    else if(S.blv<needLv(k))cmp=`<p class="dn">需要 Lv ${needLv(k)}（目前 ${S.blv}）</p>`;
    else if(it.slot==='acc')cmp=`<p>換掉飾品一：${eqDiff('acc1',k)}</p><p>換掉飾品二：${eqDiff('acc2',k)}</p>`;
    else if(it.slot==='shield'&&two(S.eq.rh))cmp='<p class="dn">右手拿著雙手武器，騰不出手</p>';
    else{const sl=SLOT_OF[it.slot];cmp=`<p>對比${S.eq[sl]?nm(S.eq[sl]):'空欄位'}：${eqDiff(sl,k)}</p>`}}
   dt=`<div class="idt"><div class="ih">${it.t==='card'?cardBtn(it.mon,84,'own'):itIcon(k,48)}<div><button type="button" class="matlk" data-drop="${bid(k)}" title="點擊查看掉落魔物與地圖"><b>${nm(k)}</b></button><br><small style="color:${rr?QC[qOf(k)]:'var(--mut)'}">${rr?QN[qOf(k)]+'・':''}${it.t==='eq'?(it.slot==='weapon'?(it.hd===2?'雙手武器':'單手武器'):SLOTT[it.slot]):it.t==='use'?'消耗品':it.t==='buff'?'增益道具':it.t==='craft'?'鍛造材料':it.t==='ref'?'強化材料':it.t==='card'?`${CSN[it.cs]}卡片・點圖看大圖`:'材料'}</small></div></div>
    <p>${itNote(k)}</p>${it.t==='eq'?eqExtra(k):''}${cmp}
    <p class="sub">數量 ${n}・${src==='stor'?'在倉庫裡':'在行囊裡'}・單價 ${(it.price||0).toLocaleString()} 銀鐘幣・重量 ${it.w}${lk?'・已鎖定（不會被賣掉）':''}</p>${dmN(k)?`<p class="sub">全部 ${own(k).toLocaleString()} 個裡，有 ${dmN(k).toLocaleString()} 個是派遣帶回的：賣掉只拿 ${DSP_Z*100}%，製作和強化會先用這些。賣出時先賣你自己打的。</p>`:''}
    ${src==='bag'?(()=>{const ru=ruleNow(k),cur=S.irule[k]||'auto';return`<div class="irl"><small>回城時${lk?'：已鎖定，一律保留':''}</small>${lk?'':`<span class="seg" role="group">${['auto','keep','sell','stor',...(it.t==='eq'?['salv']:[])].map(o=>`<button type="button" data-a="irule" data-k="${k}" data-m="${o}" aria-pressed="${cur===o}" class="${o}">${o==='auto'?'依規則':RULE_N[o]}</button>`).join('')}</span>${it.t==='eq'?'':keepBox(k,'bag')}<small>${cur==='auto'?`目前：${RULE_N[ru.r]}（${ru.why}）`:''}</small>`}</div>`})():''}
    <div class="ia">${a}<button type="button" class="btn sm" data-drop="${bid(k)}">🔍 掉落出處</button></div>${!inTown&&src==='bag'?'<p class="sub">賣出、分解和存倉要回城裡。</p>':''}</div>`}
  // 勾選後的動作列：行囊和倉庫勾的一起算，賣出和分解不必先取出來
  const L2=[...[...invPick].map(k=>[k,S.inv[k]]),...[...stPick].map(k=>[k,S.stor[k]])],bv=L2.filter(([k])=>!S.lock[k]),add=(L,f=()=>1)=>L.reduce((a,[k,n])=>a+n*f(k),0),bz=Object.entries(bv.reduce((o,[k,n])=>(o[k]=(o[k]||0)+n,o),{})).reduce((a,[k,n])=>a+matZ(k,n),0),bn=add(bv),vl=bv.filter(([k])=>canSalv(k)),sv=add(vl),pn=L2.length;
  // 按下第一次時才算：勾選的裡面有幾件是主角換上會變強的，寫在確認按鈕上
  const upN=ibArm?(ibArm==='sell'?bv:vl).filter(([k])=>IT(k).t==='eq'&&canEq(k)&&eqGain(k)>0).length:0,upT=upN?`（${upN} 件比身上好）`:'';
  const bBar=pn?`<div class="ibatch"><span>已勾選 <b>${pn}</b> 種${bz?`・可賣 <b>${bz.toLocaleString()}</b>`:''}${inTown?'':'・回城才能賣出、分解、存取'}</span><div class="crow">${B('ibsell',ibArm==='sell'?`確定賣出 ${bn} 件${upT}？`:`賣出 ${bn}`,'',!bn||!shopOK,ibArm==='sell'?'btn sm hot':'btn sm')}${B('ibsalv',ibArm==='salv'?`確定分解 ${sv} 件${upT}？`:`分解 ${sv}`,'',!sv||!smithOK,ibArm==='salv'?'btn sm hot':'btn sm')}${invPick.size?B('ibdep',`存倉 ${invPick.size} 種`,'',!storOK):''}${stPick.size?B('ibwd',`取出 ${stPick.size} 種`,'',!storOK):''}${B('iblock',L2.every(([k])=>S.lock[k])?'解除鎖定':'鎖定')}${B('ibclr','取消勾選')}</div></div>`:'';
  return h+`<div class="ilay"><div class="imain">${main}</div>${dt}</div>`+bBar},
 smith(){if(!inCity())return goTown();const ok=svcOK('smith');
  let h=svcGate('smith')+smithTabs();
  if(smTab==='craft')return h+smithCraftPanel(ok);
  h+=whoBar('smith');const bare=smBare(),c=whoC();if(c&&!Object.values(c.eq).some(Boolean))return h+bare;
  smGuard=!!S.set.useGuard;try{return h+bare+inSm(()=>smithGearHTML(ok))}finally{smGuard=null}},
 shop(){if(!inCity())return goTown();const ok=svcOK('shop'),spc=(REGIONS[regOf(S.map)]?.shop||[]).filter(k=>ITEMS[k]&&ITEMS[k].buy);
  const list=['red','orange','blue','gust','stone',...spc,CLS[S.cls].wp+'2',...(S.cls==='sw'?['sh2']:S.cls==='mg'?['wd1','bk1']:[]),'hd2','hd3','ar2','ar3','lg2','lg3','ft2','ft3'];
  let h=svcGate('shop')+`<p class="sub"><img src="物品圖示/銀鐘幣.webp" alt="" width="20" height="20" style="vertical-align:-4px;margin-right:4px" onerror="this.remove()">銀鐘幣：<b>${S.zeny.toLocaleString()}</b></p><h3>購買</h3>`;
  for(const k of list){const it=ITEMS[k];h+=`<div class="row">${itIcon(k)}<div class="g"><b>${it.n}</b> <small>${it.t==='eq'?eqDesc(k):it.t==='ref'?'裝備強化材料':it.t==='buff'?(spc.includes(k)&&Object.values(REGIONS).some(r=>!r.shop.includes(k))?'◆ 本地特產・':'')+itNote(k):k==='gust'?itNote(k):(it.loc?'◆ 進階藥水・':'')+(it.hp?'回復 HP '+it.hp:'回復 SP '+it.sp)}</small></div><small>${it.buy.toLocaleString()} 銀鐘幣</small>${B('buy','買 1',`data-k="${k}" data-n="1"`,!ok||S.zeny<it.buy)}${it.t!=='eq'?B('buy','買 10',`data-k="${k}" data-n="10"`,!ok||S.zeny<it.buy*10):''}</div>`}
  let mz=0;for(const k in S.inv)if(IT(k).t==='mat'&&!IT(k).rare&&!S.lock[k])mz+=matZ(k,Math.max(0,S.inv[k]-irKeep(k)));
  h+=`<h3>販賣</h3><div class="row"><div class="g">所有材料<small>（設定要留在身上的與首領稀有材料會保留）</small></div><small>${mz.toLocaleString()} 銀鐘幣</small>${B('sellmats','全數脫手','',!ok||!mz)}</div>`;
  for(const k in S.inv)if(IT(k).t==='eq')h+=`<div class="row">${itIcon(k)}<div class="g"><b>${nm(k)}</b> ×${S.inv[k]}</div><small>${IT(k).price.toLocaleString()} 銀鐘幣</small>${S.lock[k]?'<small>已鎖定</small>':B('sell','賣 1 個',`data-k="${k}"`,!ok)}</div>`;
  return h},
 map(){return ctabs('maptop',mapTop,[['hunt','獵場與試煉'],['live','目前地圖'],['drop','掉落查詢'],['codex','魔物圖鑑']])+(mapTop==='codex'?PANELS.codex():mapTop==='drop'?lookupHTML():mapTop==='live'?'<div id="mapHost"></div>':huntPanel())},
 lookup(){return lookupHTML()},
matList(){const{at,g}=matGrp(),all=Object.keys(ITEMS).filter(k=>ITEMS[k].t==='mat'),ovL=all.filter(k=>S.irule[k]),ov=ovL.length,bag=all.filter(k=>S.inv[k]);
  // 第一次打開：停在目前獵場所在的地區，並展開那張獵場
  if(!matV){matV=regOf(huntId())||'r1';openD.add('mt_'+huntId())}
  const row=(k,gid)=>{const it=ITEMS[k],cur=S.irule[k]||'auto',ru=ruleOf(k),also=gid[0]==='_'?[]:(at[k]||[]).filter(m=>m!==gid);
   return`<div class="mrow"><span class="mi">${itIcon(k,26)}</span><span class="mn"><button type="button" class="matlk" data-drop="${k}" title="點擊查看掉落魔物與地圖"><b>${it.n}</b></button><small>單價 ${it.price.toLocaleString()}・行囊 ${S.inv[k]||0}・倉庫 ${S.stor[k]||0}${cur==='auto'?`・目前${RULE_N[ru.r]}`:''}</small>${also.length?`<small>${also.map(m=>MAPS[m].n).join('、')}也會掉</small>`:''}</span><span class="seg" role="group" aria-label="${it.n}回城時">${['auto','keep','sell','stor'].map(o=>`<button type="button" data-a="irule" data-k="${k}" data-m="${o}" aria-pressed="${cur===o}" class="${o}">${o==='auto'?'依規則':RULE_N[o]}</button>`).join('')}</span>${keepBox(k,gid)}</div>`};
  const flat=(L,id,empty)=>L.length?`<div class="mg">${L.map(k=>row(k,id)).join('')}</div>`:`<p class="sub">${empty}</p>`;
  const grp=(id,t,sub)=>{const L=g[id];if(!L)return'';const o=L.filter(k=>S.irule[k]).length,b=L.filter(k=>S.inv[k]).length,same=['auto','keep','sell','stor'].find(r=>L.every(k=>(S.irule[k]||'auto')===r));
   return`<details class="mgd" ${dk('mt_'+id)}><summary><b>${t}</b>${id===huntId()?'<span class="pill tl">目前獵場</span>':''}<small>${[sub,`${L.length} 種`,b?`身上有 ${b} 種`:'',o?`已指定 ${o} 種`:''].filter(Boolean).join('・')}</small></summary>
    <div class="mbulk"><span>這 ${L.length} 種全部</span><span class="seg" role="group" aria-label="${t}全部材料">${['auto','keep','sell','stor'].map(r=>`<button type="button" data-a="irulegrp" data-k="${id}" data-m="${r}" aria-pressed="${same===r}" class="${r}">${r==='auto'?'依規則':RULE_N[r]}</button>`).join('')}</span></div>
    <div class="mg">${L.map(k=>row(k,id)).join('')}</div></details>`};
  const tabs=[...Object.values(REGIONS).filter(r=>regMaps(r.id).some(m=>g[m])).map(r=>[r.id,r.n]),['_c','常見與結晶'],['_bag',`身上有的 ${bag.length}`],['_ov',`已指定 ${ov}`]];
  if(!tabs.some(t=>t[0]===matV))matV=tabs[0][0];
  const body=matV==='_bag'?flat(bag,'_bag','行囊裡沒有材料。'):matV==='_ov'?flat(ovL,'_ov','還沒有個別指定的材料，全部依「材料」規則處理。')
   :matV==='_c'?grp('_common','常見材料','五張以上獵場都會掉')+grp('_other','屬性結晶與其他','不限獵場')
   :[...regMaps(matV)].sort((a,b)=>mRange(a)[0]-mRange(b)[0]).map(m=>grp(m,MAPS[m].n,MAPS[m].r)).join('');
  const cap=der().cap,kw=Object.keys(S.irule).reduce((a,k)=>a+irKeep(k)*(IT(k).w||0),0),kpc=R(kw/cap*100);
  return`<div class="rspan mlist"><details class="mtop" ${matOpen?'open':''}><summary>逐項設定材料<small>${ov?`已個別指定 ${ov} 種`:'全部依「材料」規則'}・依規則目前是「${RULE_N[S.set.rules.mat]}」</small></summary>
   <p class="sub">指定「存倉」或「賣出」後，可以再填身上要留幾個；其餘的回城時全部存入或賣掉。</p>
   <div class="mtabs" role="group" aria-label="材料分類">${tabs.map(([k,t])=>`<button type="button" class="chip" data-a="mattab" data-k="${k}" aria-pressed="${matV===k}">${t}</button>`).join('')}</div>
   ${body}
   ${kpc>=1?`<p class="${kpc>=50?'warnt':'sub'}">${kpc>=50?'▲ ':''}設定留在身上的數量全部放滿時，約佔負重 ${kpc}%${kpc>=50?'，會比較常因為太重而回城':''}。</p>`:''}
   <div class="srow"><label for="s-matCap">「依規則」存倉的材料，每種最多存幾個<small>存滿後多出來的賣掉；0 = 不限。個別指定「存倉」的不受這個上限影響</small></label><span class="nwrap"><input class="num" type="number" id="s-matCap" data-s="matCap" min="0" max="9999" value="${S.set.matCap}"><small>個</small></span></div>
   ${ov?B('iruleclr','全部改回依規則','',false,'btn sm'):''}</details></div>`},
 set(){const c=whoC();return whoBar('set')+(c?mcHead(c)+asMerc(c,()=>PANELS.setMe()):PANELS.setMe())+skCpHTML()},
 setMe(){const s=S.set,M=!!S.mc,T=setTabNorm();
  const
  rng=(k,label,max,unit='%')=>`<div class="srow"><label for="s-${k}">${label}</label><input class="rng" type="range" id="s-${k}" data-s="${k}" min="0" max="${max}" step="5" value="${s[k]}"><output for="s-${k}">${s[k]}${unit}</output></div>`,
  num=(k,label,max,unit)=>`<div class="srow"><label for="s-${k}">${label}</label><span class="nwrap"><input class="num" type="number" id="s-${k}" data-s="${k}" min="0" max="${max}" value="${s[k]}">${unit?`<small>${unit}</small>`:''}</span></div>`,
  ck=(k,label,sub)=>`<label class="sck"><input type="checkbox" id="s-${k}" data-s="${k}" ${s[k]?'checked':''}><span>${label}${sub?`<small>${sub}</small>`:''}</span></label>`,
  seg=(k,v,opts=['keep','sell','stor'])=>`<span class="seg" role="group">${opts.map(o=>`<button type="button" data-a="setrule" data-k="${k}" data-m="${o}" aria-pressed="${v===o}" class="${o}">${RULE_N[o]}</button>`).join('')}</span>`,
  card=(t,ic,body,w)=>`<section class="scard${w?' wide':''}"><h3><span aria-hidden="true">${ic}</span>${t}</h3>${body}</section>`;
  const pl=bagPlan(),sN=pl.filter(q=>q.r==='sell').reduce((a,q)=>a+q.n,0),sZ=sellable(),dN=pl.filter(q=>q.r==='stor').reduce((a,q)=>a+q.n,0),vN=pl.filter(q=>q.r==='salv').reduce((a,q)=>a+q.n,0),inTown=inCity();
  const ru=S.set.rules,rr=(k,label,sub,op)=>`<div class="srow rule"><span>${label}${sub?`<small>${sub}</small>`:''}</span>${seg(k,ru[k],op)}</div>`,EQR=['keep','sell','stor','salv'],
  qseg=i=>`<span class="seg qs" role="group" aria-label="${QN[i]}">${['auto',...EQR].map(o=>`<button type="button" data-a="setrule" data-k="q${i}" data-m="${o}" aria-pressed="${ru['q'+i]===o}" class="${o==='auto'?'keep':o}">${o==='auto'?i>1&&s.afOn?'看詞條':'看等級':RULE_N[o]}</button>`).join('')}</span>`;
  let body='';
  if(T==='combat'){
   body=(M?mcPlan(S):preHTML())
    +card(M?'喝藥水':'回復與休息','⚔',rng('hpPot','HP 低於這個比例時使用 HP 回復物品',100)+rng('spPot','SP 低於這個比例時使用 SP 回復物品',100)+(M?'':rng('restHp',`HP 低於這個比例時先休息再找怪<small>0 = 不因為 HP 休息${S.mcs.length?'；任何一位隊友低於這個比例，全隊就一起休息':''}</small>`,100)+rng('rest',`SP 低於這個比例時坐下休息<small>0 = 不因為 SP 休息${S.mcs.length?'；傭兵有開「只用技能攻擊」才看 SP':''}</small>`,100)+rng('restTo','HP 回到這個比例再出發<small>至少會比 HP 休息比例高 5%</small>',100)+rng('restToS','SP 回到這個比例再出發<small>設太高會坐很久；至少會比 SP 休息比例高 5%</small>',100)))
    +auFleeHTML(ck)
    +(M?card('預設打法與休息','≡','<p class="sub">預設打法和休息的時機全隊共用，在主角的「戰鬥與技能」設定。</p>'):card('倒下與停止','☾',ck('autoReturn','倒下後自動回到獵場')+num('deathStop','一小時內倒下幾次就停止掛機',99,'次（0 = 不停止）')))
    +auSkillHTML(ck)
    +`<section class="scard wide"><h3><span aria-hidden="true">≡</span>目前的打法摘要</h3><p class="sub">${M?auSumMc():auSum()}</p>${M?'':'<button type="button" class="btn sm" data-p="set" data-st="hunt">調整找怪方式與首領</button>'}</section>`;
  }else if(T==='hunt'){body=huntAllHTML()+auBossHTML(ck);
  }else if(T==='supply'){
   const supSum=M?'藥水由主角行囊共用；下方可調整這位傭兵會喝哪些藥水。'
    :`${s.autoSell?`負重 ≥ ${s.wtPct}% 自動回城`:'負重不會自動回城'}・${s.supBack&&s.sup.some(supGo)?'物資不足自動補貨':'不專程回城補貨'}・回城整理：${sN?`賣 ${sN} 件`:'不賣'}${dN?`、存 ${dN} 件`:''}${vN?`、拆 ${vN} 件`:''}。`;
   const potCard=card(M?'回復物品':'回復與增益物品','❦',(()=>{const row=k=>{const it=ITEMS[k],on=S.set.useIt[k]!==false;return`<label class="sck pot${on?'':' off'}"><input type="checkbox" data-a="useit" data-k="${k}" ${on?'checked':''}>${itIcon(k,30)}<span><b>${it.n}</b>${it.hp?` HP +${it.hp}`:''}${it.sp?` SP +${it.sp}`:''}<small>持有 ${S.inv[k]||0}${it.buy?`・市集 ${it.buy} 銀鐘幣`:'・只能打怪取得'}</small></span></label>`};
     const bRow=k=>{const on=S.set.autoB[k]!==false;return`<label class="sck pot${on?'':' off'}"><input type="checkbox" data-a="autoB" data-k="${k}" ${on?'checked':''}>${itIcon(k,30)}<span><b>${ITEMS[k].n}</b><small>${fxText(ITEMS[k].fx)}・持有 ${(S.inv[k]||0)} 個</small></span></label>`};
     return`<p class="sub">勾選的物品才會自動使用；取消勾選的會留在行囊裡，可以自己手動使用。</p><div class="rhd">HP 回復</div>${POT_HP().map(row).join('')}
      <div class="potord"><span>使用順序<small>${S.set.hpOrd==='smart'?'挑最接近缺少 HP 的那一種，不浪費':S.set.hpOrd==='cheap'?'先把便宜的用完，省錢':'先用回復量大的，危險時比較安全'}</small></span><span class="seg" role="group">${Object.entries(HP_ORD).map(([k,t])=>`<button type="button" class="keep" data-a="hpord" data-m="${k}" aria-pressed="${S.set.hpOrd===k}">${t}</button>`).join('')}</span></div>
      <div class="rhd">SP 回復</div>${POT_SP().map(row).join('')}${POT_HP().some(k=>canPot(k))?'':'<p class="warnt">▲ 目前沒有可以自動使用的 HP 回復物品。</p>'}
      ${M?'':`<div class="rhd">增益道具自動使用<small>掛機時效果結束就自動再用一個；抗性藥水只在獵場有該屬性魔物時才用</small></div>${BUFF_IDS.map(bRow).join('')}`}`})());
   const tidyBody=ck('tidy','回城時依下面的規則整理行囊','賣給市集、存進倉庫；鎖定的物品一律保留')+ck('autoSell','負重太高時自動回城整理')+num('wtPct','負重超過多少時回城<small>超過 90% 會移動變慢、不能放技能、不會自然回復，所以最高只能設 90%</small>',90,'%')
     +`<div class="potord"><span>回城也清不出空間時<small>規則都是「保留」、倉庫滿了，或沒開自動回城整理時</small></span>${auSeg2('ovAct',s.ovAct,[['skip','停止撿取，繼續打'],['stop','停止掛機'],['take','照撿，承受懲罰']])}</div>`+(s.ovAct==='take'?'':num('pickPct',s.ovAct==='stop'?'負重到多少就停止掛機':'負重到多少就不再撿<small>卡片、秘寶、首領稀有材料和傳說裝備照撿</small>',90,'%'))
     
     +`<div class="potord"><span>倉庫滿了（${storCap()} 格）時<small>倉庫裡已有同款（可堆疊）的材料與卡片仍會照常存入；卡片、特有秘寶、傳說裝備與首領稀有材料一律保護留存，不會被溢倉賣掉或分解</small></span>${auSeg2('storFull',s.storFull||'salv',[['salv','溢倉改分解'],['sell','溢倉改賣出'],['skip','不存倉繼續'],['stop','停止掛機']])}</div>`
     +ck('storCl','倉庫快滿時，自動分解過時的裝備',`超過 ${storCap()*ST_HI} 格時，從最舊的開始分解，清到 ${storCap()*ST_LO} 格；只動隊伍裡沒人用得到的，鎖定、裝備組、插卡、強化過、秘寶和傳說不會動`)
     +`<div class="rules${s.tidy?'':' off'}">`+rr('mat','材料','怪物掉落的素材（下方可逐項設定）')+rr('ref','淬火石','強化裝備用')+rr('use','回復品','藥水、野莓、旅人聖牌')+(ru.use==='keep'?num('potMax','回復品每種最多帶幾個<small>多的回城時存進倉庫，倉庫沒空格就賣掉；身上不夠時會再拿回來。負重超過回城門檻時，沒設補貨的先降到 '+POT_LOW+' 個。0 = 不限；鎖定、個別指定的不受影響</small>',999,'個'):'')+rr('buff','增益道具','料理、抗性藥水、增益卷軸')+((ru.use!=='keep'||ru.buff!=='keep')?num('useKeep','補給品每種身上留幾個<small>超過的才存倉或賣出；「補給」裡設定要補到更多的，以補給為準。存倉的回城時會先從倉庫拿回來補足</small>',999,'個'):'')+rr('card','卡片','存倉後，鍛造坊一樣可以直接拿來插入和兌換',['keep','stor'])+PANELS.matList()
     +`<div class="rhd rspan">裝備：依品質<small>${s.upKeep?'比身上好的先存倉，其他照這裡的設定':'完全照這裡的設定處理，比身上好的也一樣；想留的請鎖定，或開啟自動換裝'}。先看品質；選「${s.afOn?'看詞條':'看等級'}」就改用下面的規則</small></div>`
     +[1,2,3,4].map(i=>`<div class="srow rule"><span><i class="rdot" style="background:${QC[i]}"></i>${QN[i]}</span>${qseg(i)}</div>`).join('')
     +`<div class="rhd rspan">裝備：依等級<small>一般品質，以及上面選「看等級」的品質</small></div>`
     +[0,1,2,3,4].map(i=>rr('eq'+i,EQ_LV[i],'',EQR)).join('')
     +`<div class="rspan">${ck('upKeep','比身上好的裝備先存倉','規則要賣出或分解時，如果比主角或傭兵身上的好，就改存倉庫；每人每個部位留最好的兩件')}${ck('keepRef','強化過（+1 以上）的裝備一律保留','比身上差的改放倉庫，不佔負重；想留在行囊的請鎖定。插了卡片的裝備也一律保留')}
      <div class="rhd">詞條篩選<small>用詞條挑出值得留的精工以上裝備，其他自動分解成重鑄粉和淬火石</small></div>
      ${ck('afOn','依詞條篩選','只管品質選「看詞條」的精工、極品、傳說；符合的存進倉庫')}${s.afOn?`<div class="affw" role="group" aria-label="想要的詞條">${Object.keys(AFF).map(c=>`<button type="button" class="chip" data-a="afw" data-k="${c}" aria-pressed="${afList().includes(c)}">${(FXL[AFF[c].k]||[c])[0]}</button>`).join('')}</div>
      <div class="crow">${B('afrec',`改回${CLS[S.cls].n}推薦`,'',!s.afW.length,'btn sm')}</div>
      ${num('afN','至少要有幾條想要的詞條',4,'條')}${num('afMin','詞條數值至少要達到上限的',100,'%')}${ck('afOwn','其他職業專用的裝備視為不符合')}${rr('af','不符合的裝備','',EQR)}`:''}${ck('keepCraft','製作和強化用得到的材料存進倉庫（每種最多 ${matKeepMx()} 個，多的照樣賣掉）',`材料的整理規則是「賣掉」時才有作用。銀鐘幣少於 ${matCash().toLocaleString()} 時每種只留 50 個，先賣掉換錢補給`)}${ck('autoLoad','抵達獵場時自動換上該獵場的裝備組','裝備組在「獵場」裡設定；裝備組用到的裝備整理行囊時一律保留')}</div></div>`
     +`<div class="tidyp"><b>依目前規則，回城時會：</b>${sN?`賣出 ${sN} 件（約 ${sZ.toLocaleString()} 銀鐘幣）${pl.some(q=>q.cap)?'，含超過存倉上限的材料':''}`:'沒有要賣的'}・${dN?`存入倉庫 ${dN} 件`:'沒有要存的'}${vN?`・分解 ${vN} 件`:''}<small>在行囊裡點選物品，可以另外指定單一物品的去向。</small>${inTown?B('tidy','現在整理行囊','',!pl.length,'btn sm pri'):''}</div>`;
   body=`<div class="au-sum"><b>回城循環預覽：</b>${supSum}</div>`
    +potCard
    +(M?`<section class="scard"><h3><span aria-hidden="true">✚</span>補給與整理</h3><p class="sub">藥水補給與回城整理全隊共用，在主角的「補給與整理」設定。</p></section>`:auSupHTML(ck))
    +(M?'':`<details class="au-fold" id="auTidyFold" ${dk('au_tidy')}><summary>回城整理規則（裝備品質・詞條・材料）<small>${s.tidy?'已啟用':'已關閉'}</small></summary><div class="au-fold-b">${tidyBody}</div></details>`);
  }else{
   body=auGrowHTML(ck)+(M?`<section class="scard wide"><h3><span aria-hidden="true">⚙</span>自動找王與自訂規則</h3><p class="sub">${SET_ALL.mac}</p></section>`:auMacHTML());
  }
  return auProfBar()+setTabs()+`<div class="sgrid">${body}</div>`},
 status(){
  const mems=[{x:S,k:'',n:S.name,cls:S.cls,sub:`Lv ${S.blv}・${cn()}`,dead:S.hp<=0,d:der()},...S.party.map(m=>({x:m,k:m.id,n:m.name,cls:m.cls,sub:`Lv ${m.lv}・${m.adv&&m.route?rName(m.cls,m.route):CLS[m.cls].n}`,dead:m.dead,d:der(chOf(m))}))];
  if(S.party.length)formSort(mems,m=>m.x);
  const c=comboN(),ti=momTier(c),pbN=Object.keys(S.pbuffs||{}).length,ailN=mems.reduce((a,m)=>a+Object.keys(m.x.ail||{}).length,0);
  let h=`<div class="stov-sum"><span>隊伍人數 <b>${mems.length}</b></span><span>連殺 <b>${c}</b>${ti?`（氣勢 ${ti} 階）`:''}</span><span>全隊增益 <b>${pbN}</b></span><span>減益狀態 <b class="${ailN?'warnt':''}">${ailN}</b></span><span style="flex:1"></span><button type="button" class="btn sm" data-p="party">管理隊伍</button></div>`;
  h+=`<div class="stov-grid">`+mems.map(m=>{
   const L=bufsOf(m.x),r=A&&A.rt?rt(m.x):null,sh=r&&r.absorb?R(r.absorb):0;
   const hpP=clamp(m.x.hp/m.d.maxhp,0,1)*100,spP=clamp(m.x.sp/m.d.maxsp,0,1)*100;
   const rows=L.length?`<div class="pmbuf-l">${L.map(b=>`<div class="pmbuf-r${b.bad?' bad':''}${b.t>0&&b.t<=10?' low':''}">${b.i}<div class="bft"><b>${esc(b.n)}</b><small>${esc(b.d)}</small></div><span class="bfcd">${b.t>0?bufT(b.t,1):b.tag||''}</span></div>`).join('')}</div>`:'<p class="sub" style="margin:2px 0 0">目前沒有生效中的增益或減益。</p>';
   return`<section class="stov-c"><div class="stov-hd">${clsBadge(m.cls,m.x)}<div class="g"><button type="button" class="pmn" data-a="mcopen" data-k="${m.k}" data-m="char">${esc(m.n)}</button>${m.k?'':' <span class="pill tl">主角</span>'}${m.dead?' <span class="pill ag">倒地</span>':''}<br><small class="sub">${m.sub}${sh?`・護盾剩 ${sh.toLocaleString()}`:''}</small></div><span class="pill">${L.length} 項</span></div>
    <div class="stov-bars"><div class="bar hp" style="--c:var(--hp)"><i style="width:${hpP}%"></i><span>HP ${R(m.x.hp)}/${m.d.maxhp} (${R(hpP)}%)</span></div><div class="bar sp" style="--c:var(--sp)"><i style="width:${spP}%"></i><span>SP ${R(m.x.sp)}/${m.d.maxsp} (${R(spP)}%)</span></div></div>
    ${rows}</section>`}).join('')+`</div>`;
  return h},
 sys(){
  const dkNow=curTheme()==='dark',wideNow=document.body.classList.contains('rail-wide'),topNow=logTop();
  const ck=(k,label,sub)=>`<label class="sck"><input type="checkbox" id="s-${k}" data-s="${k}" ${S.set[k]?'checked':''}><span>${label}${sub?`<small>${sub}</small>`:''}</span></label>`;
  return`<div class="sgrid">
   <section class="scard"><h3><span aria-hidden="true">◐</span>外觀與版面</h3>
    <div class="srow"><span>色彩主題<small>淺色晨霧紙感 / 深色夜鐘護眼</small></span><span class="seg" role="group"><button type="button" class="keep" data-a="theme" data-m="light" aria-pressed="${!dkNow}">淺色晨霧</button><button type="button" class="keep" data-a="theme" data-m="dark" aria-pressed="${dkNow}">深色夜鐘</button></span></div>
    <div class="srow"><span>電腦版右側導覽列<small>收合為精簡窄欄，或展開顯示副標題</small></span><span class="seg" role="group"><button type="button" class="keep" data-a="rail" data-m="0" aria-pressed="${!wideNow}">窄欄</button><button type="button" class="keep" data-a="rail" data-m="1" aria-pressed="${wideNow}">寬欄</button></span></div>
    <div class="srow"><span>冒險手記新訊息順序<small>也可直接在冒險手記標題列切換</small></span><span class="seg" role="group"><button type="button" class="keep" data-ld="0" aria-pressed="${!topNow}">由下而上</button><button type="button" class="keep" data-ld="1" aria-pressed="${topNow}">由上而下</button></span></div>
   </section>
   <section class="scard"><h3><span aria-hidden="true">⚙</span>畫面與測試</h3>
    ${ck('eco','省電模式','畫面更新減半，手機比較不熱、也比較省電。掛機速度和收穫不變')}
    <div class="srow"><span>戰鬥技能特效<small>${S.set.fx===false?'不顯示箭、法術、命中和增益的光效':['角色和魔物最清楚，特效縮小、旁邊的魔物只閃小火花','特效主體在角色和魔物後面，打中的瞬間才亮到前面','每隻被波及的魔物都放完整特效，前面的光也最亮'][S.set.fxD]}</small></span><span class="seg" role="group" aria-label="戰鬥技能特效">${[[2,'華麗'],[1,'標準'],[0,'簡潔'],['off','關閉']].map(([v,t])=>`<button type="button" class="keep" data-a="fxd" data-k="${v}" aria-pressed="${S.set.fx===false?v==='off':S.set.fxD===v}">${t}</button>`).join('')}</span></div>
    ${smFxSeg()}
    ${ck('dropFx','掉寶演出','第一次拿到的卡、首領卡、秘寶和傳說裝備掉落時，戰鬥畫面會降下光柱亮出大圖；離線報告會逐張翻開')}
    ${B('dfxtry','試播一次')}
    <div class="srow"><span>遊戲速度（測試用）<small>正式遊玩建議 ×1</small></span><span class="seg" role="group" aria-label="遊戲速度">${[1,5,20].map(n=>`<button type="button" class="keep" data-v="${n}" aria-pressed="${S.speed===n}">×${n}</button>`).join('')}</span></div>
   </section>
   <section class="scard wide"><h3><span aria-hidden="true">⇄</span>存檔搬家與重設</h3>
    <p class="sub">進度存在瀏覽器裡。匯出後貼到另一台裝置即可無痛接續；匯入會覆蓋目前進度。</p>
    <div class="savebox"><div class="row2">${B('saveexp','匯出存檔')}${B('savecopy','複製')}</div>
    <textarea id="saveTx" rows="3" spellcheck="false" placeholder="匯出的存檔文字會出現在這裡；要匯入時，把存檔文字貼在這裡" aria-label="存檔文字"></textarea>
    <div class="row2">${B('saveimp',impArm?'再按一次確認覆蓋':'匯入存檔')}<span id="saveMsg" class="sub" role="status"></span></div></div>
    <div class="row" style="border-bottom:0;padding-bottom:0"><div class="g"><b>重新開始</b><br><small>刪除這個瀏覽器裡的角色與進度。</small></div>${B('wipe',resetArm?'再按一次就會刪除':'刪掉角色、從頭來過','',false,'btn')}</div>
   </section>
  </div>`},
 help(){return`<a class="btn pri" style="display:flex;align-items:center;justify-content:center;text-decoration:none;margin-bottom:10px" href="https://claude.ai/artifact/P6bonLoP7ze4c1bvt3vf87" target="_blank" rel="noopener">開啟晨鐘地誌，查魔物、掉落與裝備資料</a><p class="sub">單機原型（版本 ${GAME_VER}）：世界觀、怪物與數值皆為原創範例，進度只存在這個瀏覽器裡。</p>${newsHTML()}<h3>怎麼玩</h3><p>按「出發冒險」（或在「獵場」挑好地方後按「出發並開始冒險」）後，角色和隊友會自動找怪、施放技能、撿東西。你要做的是：分配屬性點、學技能、換裝備、強化、雇用傭兵、挑獵場。沒有每日任務，也沒有非做不可的事，想掛多久、掛在哪裡都由你決定。關掉網頁再回來，會依離開的時間補算最多 24 小時的離線收益，一進遊戲就會列出這段時間的稀有物、經驗值和銀鐘幣收入。</p>
  <h3>獵場與移動</h3><p class="sub">每張獵場都是你和隊友專屬的，不會有其他冒險者來搶怪；只有城市是大家共用的。怪物被打倒後約 8～14 秒會在遠一點的地方重生，新怪常生在別隻怪旁邊。角色在地圖上移動：冒險時自動走向最近的怪物（「獵場」裡設成不打的會略過），主動怪看到隊伍就會衝過來（新手地圖 5 格，Lv 40 起 9 格，中間有障礙就看不到）。暫停冒險時，左鍵點地圖或小地圖移動，點怪物上前攻擊，走到地圖邊緣的傳送點（綠色菱形）換地圖，方向鍵可以逐格移動。只要人在城裡，隨時都能使用市集、鍛造和倉庫，點地圖上的 NPC（金色圓點）也能打開。小地圖可以放大或收合。</p>
  <h3>成群的魔物</h3><p class="sub">被波及卻沒倒下的魔物、附近的主動魔物（包含被打鬥驚動的主動魔物），都會圍上來一起攻擊；非主動魔物若沒受到波及或攻擊不會主動出手。組隊在 Lv 45 以上的獵場時，圍上來的魔物偶爾會繞過前排緊盯後排，坦克挑釁可以馬上拉回來。圍攻的數量<b>沒有上限</b>，動靜越大引來越多，${PK_RIOT} 隻以上就是<b>魔物爆走</b>：畫面最多畫出 4 隻，實際數量看戰鬥畫面上的「另有幾隻圍攻」。圍上來的每一隻，攻擊只有正面那隻的 ${R(PK_ATK*100)}%（帶傭兵時 ${R(PK_ATKM*100)}%）。圍上來的擠在一起，比較容易被範圍技能波及；打倒眼前這隻後，會先對付牠們。受了傷的會一直追打，要全部打完隊伍才會坐下休息；首領戰只會有牠召來的手下，試煉塔不會有。後排被普通攻擊盯上時，站在 1 號位的劍士有機會搶上前擋下。隊伍陣型（1～5 號位）中前排與近戰會主動上前接敵，後排遠程則在進入射程後留在後方輸出。</p>
  <h3>減益</h3><p class="sub">Lv ${AIL_LV} 以上的一般魔物和菁英，打中時有 ${R(AIL_P*100)}%（菁英 ${R(AIL_PE*100)}%）的機率附帶減益：${Object.values(AIL).map(a=>`<b>${a.n}</b>（${a.d}，${a.t} 秒）`).join('、')}。蛇、菇、植物和有毒的蟲會讓人中毒；甲殼類、石像和甲蟲會破甲；其他水屬性魔物會緩速。首領的專屬招式也會施加各種減益與抽魔；試煉塔守衛不會放。重複中同一種只會延長時間；回城治療或輔助淨化後解除。身上有哪些增益和減益，看「隊伍」欄每個人的圖示，紅框的是減益。</p>
  <h3>範圍攻擊與連殺</h3><p class="sub">各職業都有各自的範圍技能（說明裡寫著「波及 2 格內其他怪物」），其中星咒術士專精五屬性範圍魔法（射程 5 格，單體魔法射程 6 格且不再外溢）。攻擊魔法在吟唱中被打到，有 ${R(MGK.brk*100)}% 機率<b>整招中斷</b>並損失一半 SP，接下來 ${MGK.wait} 秒不會再用範圍魔法；其餘情況會延後詠唱進度。護盾完全擋下時不受影響，達成無詠唱就不會被打斷，所以法師適合搭配前排、護盾，或施放<b>「法力護體」</b>用 SP 抵掉一部分傷害。周圍的怪物血量被打光就會<b>直接掃倒</b>，經驗、掉落和圖鑑都照算。${CB_GAP} 秒內接著打倒下一隻會累積<b>連殺</b>，數字顯示在戰鬥畫面右下角，最高紀錄在「戰績」。連殺還會累積<b>氣勢</b>：在「技能 → 連殺氣勢」從六種加成選一種（疾風、破陣、會心、詠嘆、堅守、尋寶），連殺到 ${MOM_T.join('、')} 各升一階，中斷就重新累積。連殺次數全隊一起算，每個人各選一種氣勢、只加在自己身上；傭兵沒有尋寶，因為掉落都算主角的。想多吃範圍傷害，可以到「獵場」把「先找哪一隻」改成「怪堆優先」。</p>
  <h3>獵場特色與等級差</h3><p class="sub">部分獵場有特色：<b>群聚</b>（怪多、血少，單隻經驗較低，適合範圍攻擊）、<b>菁英巢穴</b>（菁英多，適合單體爆發）、<b>險地</b>（怪物更兇，但經驗與掉寶更多，適合耐打的角色）。打比自己高級的怪，經驗最多 1.75 倍、掉寶最多 1.45 倍，但怪物命中更高、傷害最多 2.2 倍；打比自己低 6 級以上的怪，經驗會打折。</p>
  <h3>地區與城市</h3><p class="sub">世界分成好幾個地區，每個地區有一座主城：晨鐘平原的晨鐘城、潮鐘海岸的潮鐘港、星冠高地的星冠城。所有地區和獵場都沒有等級限制，一開始就能去；標示的等級只是建議，魔物比你高越多，打你越痛也越容易命中。每座城都有市集、鍛造坊和倉庫，倉庫各城共用；市集除了基本商品，還會賣當地特產。在「獵場」展開「世界地圖」可以看到各地區與地圖的相連關係，按下方城市卡片的「傳送」就能直接過去。返城、倒下或自動回城補給時，會回到所在地區的主城。</p>
  <h3>獵場與派系的平衡</h3><p class="sub">每張獵場的經驗都用數值模擬器量過，同一個等級段的獵場練功速度相近，差別在屬性、掉落和獵場特色；個別獵場在怪物說明會標出「地圖調整」倍率。職業與派系方面，二轉以前透過小幅係數拉近劍／法／弓的練功速度（法師建議開著「只用技能攻擊」）；二轉以後依坦克、輸出、輔助鐵三角定位自然分化，輸出主打單體或範圍傷害，坦克與輔助強化生存、援護與團隊支援。目前的調整值在「角色」能力值的「平衡調整」可以看到。</p>
  <h3>流派、攻速、無詠唱與防抗</h3><p class="sub">配點和裝備沒有固定答案，攻速流、爆擊流、無詠唱流、大砲魔攻流、閃避流或高抗坦都能練。<b>攻速</b>最高 ${ASPD_CAP}（每秒約 7.1 下），攻擊間隔＝（200 − 攻速）÷ 50 秒，單靠等級與敏捷最多約 158，要推上 193 需特別搭配攻速詞條、攻速卡片、套裝或疾風氣勢。<b>詠唱</b>採遞減設計，光靠靈巧最多只縮短兩成多，但配齊「詠唱的」詞條、減詠唱卡片與詠嘆氣勢／吟遊詩人即可達成真正的 <b>0% 無詠唱</b>（超出的詠嘆氣勢會轉成魔傷）。<b>減傷與屬性抗性</b>同樣採遞減公式（上限皆為 75%），需要靠守護詞條、對應屬性防具、抗性卡片與藥水才能逼近滿防／滿抗。魔物每一下都會<b>固定減傷</b>，等級越高減越多：攻速流單下傷害低，被減得多，所以攻擊力也要跟上。<b>會心</b>（爆擊）無視固定減傷，幸運同時提高爆擊率與爆擊傷害；爆擊率超過 100% 的部分轉成爆擊傷害。法師的攻擊魔法也會會心，而且額外 +${R(MCRIT*100)}% 傷害；法師的靈巧和幸運會少量提高魔法攻擊與 SP 回復。攻速很快時，手記和傷害數字會合併顯示。</p>
  <h3>打造自己的掛機方式</h3><p class="sub">「行動方針」裡可以把掛機調到很細，沒改過就照原本的方式打。<b>技能規則</b>：每個技能都能設定要不要用、對什麼目標（一般怪、變種、菁英、首領、各種屬性）、怪物狀態（還沒被削弱、貼身、蓄力、狂怒等）、自己與怪物的 HP／SP 高於或低於多少、周圍怪物數、連殺數、間隔與次數。「智慧判斷」會在符合條件的技能裡挑傷害最高的；「照我的順序」由你排先後。增益技能也能指定只在打菁英或首領時施放。<b>找怪</b>：在「獵場」裡設定，選好獵場後，每種魔物可以選「優先、打、不打」，再挑先找最近的、經驗高的、菁英、剋屬性、怪堆或好打的；首領、菁英和屬性變種也能分開決定打不打。<b>補給與脫身</b>：每樣物品可以各自勾選「快用完就回城補給」，並設定少於多少時回城、補到多少；最上面的總開關可以一次關掉所有補給回城。藥水、旅人聖牌、料理和抗性藥水都能加。HP 太低、或下一擊可能倒下時，用旅人聖牌換到同一張獵場的別處（隊伍裡有會「餘音」的法師時，可以優先用餘音，或只用餘音），或回城休養約 25 秒；戰鬥中也可以自己從行囊使用聖牌。新角色預設 HP 低於 30% 就脫身，並附 5 枚旅人聖牌。<b>自動成長</b>：自動配點、學技能、換裝備、強化。<b>自訂規則</b>：用「當……就……」換獵場、換配點方案、換設定檔、回城、停止或提醒，最多 ${AU_MACN} 條；離線時會依事件觸發點即時檢查並切換，結果會列在離線收穫裡。<b>設定檔</b>：存 4 套完整設定，也能產生代碼分享給朋友。</p>
  <h3>重置與配點方案</h3><p class="sub">在「角色」的「屬性」最下面可以重置屬性與技能（主角要在城市裡，Lv 45 以前免費，之後隨等級收費）；在「配點方案」可以存下 3 套配點、技能與裝備隨時切換，也可以指定其中一套專門打首領，打完自動換回來。</p>
  <h3>裝備品質與卡片孔</h3><p class="sub">裝備品質分一般、優良、精工、極品、傳說五級，品質越高基礎數值越高、隨機詞條越多（優良 1 條～傳說 4 條）。一般怪也有極低機率掉傳說（約千分之一），菁英約千分之五、首領約百分之二，也可以在鍛造坊用傳說之錘把極品升上去（成功率 30%）；傳說之錘來自試煉塔第 50 層起每 10 層的首次通過、每次轉生，或在鍛造坊用大量古代硬幣、淬火石、聖暗結晶和一千萬銀鐘幣打造。卡片孔數由裝備本身決定、不隨機、和品質無關：Lv 25 起武器、盾、身體有孔，Lv 50 起頭部與腿部也有，Lv 75 起飾品也有，鞋子沒有孔；單手武器最多 2 孔，雙手武器多 1 孔，補回沒有盾的那一孔。裝備名稱後面的 [數字] 就是孔數。</p>
  <h3>魔物卡片</h3><p class="sub">每隻魔物都有一張卡片（在行囊或魔物圖鑑點卡片可以看大圖），分武器、盾／法典、頭部、身體、腿部、飾品六個部位，只能插進同部位裝備的孔。一般卡片的效果有基本數值，也有「對某體型傷害」「對某屬性魔物傷害」「受到某體型傷害減少」這類條件型效果，低等魔物的卡片到後期一樣有用；首領卡片是更強的名卡。卡片和詞條的效果會直接相加。同一張獵場的 4 種一般卡片分在 4 個不同部位，同時插著 2 張、3 張有「卡片組合」效果。重複的卡片 3 張可以在鍛造坊換 1 張同地區的隨機卡片。魔物的體型寫在獵場的怪物資料裡。</p>
  <h3>轉生</h3><p class="sub">Lv ${REB_LV} 並完成二轉後可以轉生，最多 ${REB_MAX} 次。轉生時可以免費換成劍士、弓手或法師，並直接選二轉職業；職業等級、天賦、圖鑑和傭兵都保留，技能點全部退還，原本職業的配點方案會留到換回來時再用。傭兵不能換職業。每次回到 Lv 1，換取全屬性 +${REB_ST}、HP／SP +${R(REB_HP*100)}%、更多屬性點和經驗加成，還能：選一個永久天賦（${Object.values(TAL).map(t=>t.n).join('、')}，同一種最多 ${TAL_MAX} 階，回城可以花錢重選）、把裝備等級需求再降 ${REB_LVD} 級。第 ${CTR_AT.join('、')} 次轉生會強化職業特色。傭兵共用這些加成。</p>
  <h3>屬性</h3><p class="sub">屬性有火、水、風、地、聖、暗六種。四元素互相循環剋制：火剋地、地剋風、風剋水、水剋火，剋制時傷害 ×1.5，被剋或同屬性 ×0.5。聖、暗互相剋制（×1.5），同屬性 ×0.5，打四元素只有 ×0.9，是泛用但上限較低的屬性。武器的屬性決定普通攻擊和無屬性技能的屬性；防具的屬性給同屬性抗性（身體 20%、盾牌 15%、頭部與腿部各 10%、鞋子與飾品各 5%，同屬性最多 60%），能減少該屬性魔物的傷害。每張獵場有主要屬性，在「獵場」裡可以看到建議帶什麼屬性，並把身上的裝備存成這張獵場的裝備組，抵達時自動換上。</p><h3>鍛造坊：附魔、重鑄、升品、製作</h3><p class="sub">晨鐘城的鍛造坊除了強化與插卡，還能用材料做東西：<b>附魔石</b>改變裝備屬性；<b>重鑄粉</b>重洗隨機詞條，可以鎖定想留的詞條只洗其他的；<b>分解</b>把用不到的裝備拆成重鑄粉、淬火石和精工之錘；<b>精工之錘</b>把品質提升一階並多一條詞條；<b>守護卷軸</b>讓強化失敗時不降級；一般魔物掉的裝備也都能用材料直接製作。材料可以放在行囊或倉庫；行動方針裡預設把製作會用到的材料存進倉庫（每種最多 50 個，Lv 20、45、70 起提高到 200、500、1000 個；古代硬幣 300 個；錢不夠周轉時只留 50 個），多的才賣掉。強化 +5 起，每次還要用該裝備的主材料：+5～+7 各 ${refMatN(4)} 個、+8～+10 各 ${refMatN(7)} 個、+11 以後各 ${refMatN(10)} 個。強化最高 +${REF_MAX}：+5 以後的手續費每級約貴一倍；+10 以後每次還要用首領掉的霸主之心，但每級的能力成長是前面的 1.5 倍；失敗只會降一級，裝備不會消失。插卡與升傳說的手續費隨裝備等級提高。</p><h3>增益道具與屬性變種</h3><p class="sub">抗性藥水（屬性抗性 +30%）、經驗卷軸、掉寶卷軸（各 +30%）和料理（攻擊、魔攻或 HP）都能在鍛造坊製作，四元素抗性藥水在市集也買得到。掛機時效果一結束就會自動再用，可以在行動方針個別關掉。獵場裡約 8% 的魔物是<b>屬性變種</b>（名稱前有「熾熱的」「墮落的」等），屬性不同、血更厚、經驗 1.5 倍，會掉屬性結晶，可以做抗性藥水與聖、暗附魔石。</p><h3>轉生</h3><p class="sub">完成二轉並練到 Lv 99 後，可以在「角色」轉生：回到 Lv 1，保留技能、職業等級、物品與圖鑑，換取永久的全屬性、HP／SP 與經驗加成，最多 10 次。每次轉生後練回去會更快。</p><h3>無盡試煉塔</h3><p class="sub">在城裡時，從「獵場」的「其他去處」挑戰。每層一隻守衛，越往上越強，屬性每層輪替，每 10 層是首領。倒下不會扣經驗，會回到城裡安全待命。第一次通過某層會拿到獎勵，每 10 層最高紀錄給永久的傷害加成；下次從最近的整十層開始。離線時不會挑戰試煉塔。</p><h3>首領套裝、王印與特有秘寶</h3><p class="sub">各獵場的首領與魔物會掉同一套的裝備，穿戴不同部件累積件數（同名飾品戴兩個只計 1 件），湊齊最高件數時會觸發大幅度的 <b>★ 滿套加成</b>。低階套裝只需 3 件即可滿套（王裝最多只需 1 件），中階為 4 件，高階核心王套提供 4 件與 5 件終極加成。此外，三大地區共 27 隻首領都會穩定掉落該區的<b>王印</b>（平原王印／海岸王印／星冠王印，35%～50%），並各自有 1.2%～1.8% 機率掉落一件帶有固有百分比特效的<b>✦ 首領特有秘寶</b>（高等角色回頭刷低等首領沒有掉寶懲罰）。收集三區王印可在鍛造坊兌換守護卷軸、重鑄粉、經驗／掉寶卷軸、精工之錘、傳說之錘與終極秘寶「三域王冠徽章」。在「掉落查詢 → 來源：特有秘寶／王印」或「套裝」可查看完整清單。</p><h3>魔物圖鑑</h3><p class="sub">每種魔物的擊殺數達到門檻、拿到過牠的卡片，都會給永久加成，累積下來很可觀。到「圖鑑」查看進度。</p><h3>倒下的代價</h3><p class="sub">倒下會失去這一級所需經驗的 1%（不會降級），被送回晨鐘城時 HP 歸零。在「行動方針」可以設定一小時內倒下幾次就停止掛機（預設 3 次，0 代表不停止），離線時也照這個設定。</p>
  <h3>派系與傭兵</h3><p class="sub">到了 Lv ${ADV.blv}、職業 Lv ${ADV.jlv}，就可以在「角色 → 轉職」直接選擇派系，不需要任務或材料。每個職業都有<b>坦克</b>、<b>輸出</b>、<b>輔助</b>三條路線。Lv ${MC_SLOT[0]} 起可以到「傭兵」花銀鐘幣雇人，Lv ${MC_SLOT.slice(1).join('、Lv ')} 各再多一個出戰名額，最多同時帶 ${MC_SLOT.length} 名（5 人組隊）、名冊放 ${MC_MAX} 名。傭兵的屬性、技能、裝備和打法都由你決定，「行動方針」也和主角一樣有完整選單，可以個別設定；掉落物全部歸你。打開「角色」「技能」「行動方針」或「鍛造坊」，最上面可以切換成任何一位傭兵；你給他們穿的裝備不用脫下來就能強化、插卡、附魔、重鑄。怪物會攻擊仇恨最高的人：坦克的仇恨倍率高、會挑釁；輔助會治療、復活和加全隊增益；首領的大招會打到全隊。隊員倒下約 ${MC_RT} 秒後歸隊，你倒下時全隊一起回城。</p>
  <p class="sub"><b>派遣</b>：主角 Lv ${DSP_LV} 起，可以把待命的傭兵分成最多 ${DSP_SQ} 隊（合計 ${DSP_MAX} 名），各自派去你打過的獵場。點材料名稱看掉落出處時，也能直接按「派遣」。經驗全歸他們；指定的材料（最多 ${DSP_WANT} 種）直接進倉庫，補到你設的量就停，用掉會再補（也可以設成無上限），製作和強化會先用這些，拿去賣則只拿 ${DSP_Z*100}%；其他掉落由他們賣掉，扣掉藥水錢後你拿 ${DSP_Z*100}% 當傭金。古代硬幣、淬火石和屬性結晶只帶回打到的一半，裝備、卡片和首領材料不會帶回來。不用每天看顧，離線時也會繼續，最多補算 24 小時。</p>
  <p class="sub"><b>套裝目標</b>：在「角色 → 裝備」替主角和每位傭兵各選最多 ${SG_MAX} 套，可以混搭。自動裝備會優先湊齊，打到的套裝件會先存倉庫；不知道選什麼可以按「推薦搭配」。</p>
  <p class="sub">雇用費只付一次，等級越高越貴，大約是那個等級掛機一小時的收入；不能雇用比主角高等的人，傭兵升級也不會超過主角。隊伍每多一人，總經驗 +100% 再由全隊均分；也可以改成各自取得，依造成的傷害、承受的傷害和治療分配。等級差超過 ${MC_GAP} 級不能均分。怪物血量會跟著人數提高（低等每人約 +10%，Lv 34 起約 +72% 以上，打倒後的經驗和掉落也會跟著變多），攻擊也會跟著人數變高；Lv 34 起還會多 25% 命中、出手快三成。主角自己一擊就能清掉怪物時，把傭兵的「打哪一隻」改成先清旁邊的怪，效率比較好。</p>
  <h3>菁英怪與首領</h3><p class="sub">菁英怪有狂暴（攻擊高）、堅硬（血厚）、迅捷（攻速快）、首腦（帶 2～3 隻手下）四種詞綴，開打後很快就會蓄力，之後每隔 8～11 秒一次，蓄力 1.2 秒再打出 2.5 倍的重擊：劍士可以舉盾格擋，弓手會看穿蓄力往後跳開，緩速能打斷蓄力。首領非常強：血量是一般怪的數十倍、攻擊沉重且命中保底較高，每 6.5 秒對全隊施放物理衝擊與元素混合的全場大招（坦克援護無法同時替全隊擋下，需靠屬性抗性、護盾、大招減傷與補師群補應對），血量剩 75%、50%、25% 時會召來手下，半血後會交替使出第二種招式，剩三成時會進入狂怒（攻擊與大招提升，且每 9 秒對前排發動一次無法閃避的「狂怒破甲重擊」，附帶破甲狀態）。首領戰中開啟「自動施放增益」的隊員會自動補上到期 Buff。每隻首領還擁有三種輸出檢定類型之一（可在獵場查看）：<b>🔥 狂暴競速</b>（限時 110 秒後每 20 秒疊加久戰狂暴，普攻與大招同步暴漲）、<b>🛡 再生護盾</b>（週期展開限時 8% HP 結界，擊破令首領易傷 +25%，未破則引爆強化大招，狂怒後持續再生）、<b>⏳ 終焉壓迫</b>（120 秒久戰狂暴＋狂怒期大招加速與微幅再生），讓坦克、輔助與輸出缺一不可！</p>
  <h3>屬性相剋</h3><p class="sub">火剋地、地剋風、風剋水、水剋火：打剋制的屬性傷害 150%，打被剋或同屬性只有 50%。</p>
  <h3>存檔與重設</h3><p class="sub">匯出／匯入存檔、深淺色模式、省電模式與重新開始，都移到了「⚙ 系統設定」。</p><button type="button" class="btn sm pri" data-p="sys">前往系統設定</button>`}
};
function parkMap(){const mw=$('mapWin'),pl=$('mapPool');if(mw&&pl&&mw.parentElement!==pl&&!WNB.some(w=>w.el.contains(mw)))pl.append(mw)}
function syncMapHost(){
 const host=$('mapHost'),mw=$('mapWin');
 if(P==='map'&&mapTop==='live'&&host&&mw){if(!host.contains(mw))host.append(mw);dockState=null;mapDirty=true;mapDock();renderMap();frWake()}
 else{parkMap();dockState=null;mapDock()}
}
let openN=0;
// 返回上一頁：從視窗裡的按鈕跳到另一頁時，記下原本的頁面、分頁、對象和捲動位置；從導覽列打開的算重新開始
const NAVV={charTab:[()=>charTab,v=>charTab=v],skTab:[()=>skTab,v=>skTab=v],setTab:[()=>setTab,v=>setTab=v],auSel:[()=>auSel,v=>auSel=v],mapTop:[()=>mapTop,v=>mapTop=v],mapV:[()=>mapV,v=>mapV=v],mapSel:[()=>mapSel,v=>mapSel=v],mapReg:[()=>mapReg,v=>mapReg=v],mapDropSel:[()=>mapDropSel,v=>mapDropSel=v],
 invTab:[()=>invTab,v=>invTab=v],invF:[()=>invF,v=>invF=v],invSort:[()=>invSort,v=>invSort=v],invSel:[()=>invSel,v=>invSel=v],mcList:[()=>mcList,v=>mcList=v],
 smTab:[()=>smTab,v=>smTab=v],smOp:[()=>smOp,v=>smOp=v],smSlot:[()=>smSlot,v=>smSlot=v],smCraftSub:[()=>smCraftSub,v=>smCraftSub=v],smCraftKind:[()=>smCraftKind,v=>smCraftKind=v],smCraftOnly:[()=>smCraftOnly,v=>smCraftOnly=v],smEqCls:[()=>smEqCls,v=>smEqCls=v],smEqSlot:[()=>smEqSlot,v=>smEqSlot=v],smEqLv:[()=>smEqLv,v=>smEqLv=v],
 lk:[()=>[lkQ,lkCat,lkReg,lkSrc,lkCls,lkSlot,lkLv,lkSel,lkSetSel],v=>{[lkQ,lkCat,lkReg,lkSrc,lkCls,lkSlot,lkLv,lkSel,lkSetSel]=v}]};
let NAV=[],navPre=null;
const navSnap=()=>{const o={p:P,who:WHO,y:$('db').scrollTop,v:{}};for(const k in NAVV)o.v[k]=NAVV[k][0]();return o};
const navKey=o=>JSON.stringify([o.p,o.who,o.v]);
const navName=o=>o.p==='char'?o.who==='_merc'?'傭兵':({stat:'屬性',skill:'技能',eq:'裝備',look:'外觀',build:'配點方案',adv:'轉職'})[o.v.charTab]||PN.char:o.p==='map'?({live:'地圖',drop:'掉落查詢',codex:'圖鑑'})[o.v.mapTop]||PN.map:PN[o.p]||'上一頁';
function navDraw(){const b=$('dbk'),o=NAV[NAV.length-1];b.hidden=!o;if(o){b.textContent='‹ 返回'+navName(o);b.setAttribute('aria-label','返回上一頁：'+navName(o))}}
function navBack(){const o=NAV.pop();if(!o)return closeP();const put=()=>{for(const k in NAVV)NAVV[k][1](o.v[k])};
 setWho(o.who&&o.who!=='_merc'&&!mcById(o.who)?'':o.who);put();openP(o.p,{nb:1,keepWho:1,mt:o.v.mapTop});put();parkMap();$('db').innerHTML=PANELS[P]();syncMapHost();$('db').scrollTop=o.y}
document.addEventListener('click',e=>{const on=P&&S&&!$('ov').hidden,rail=e.target.closest('.rrail,.mobnav');winRail=!!rail;winPre=on?winGrab():null;navPre=on&&!rail&&(!winOK()||e.target.closest('#ov,#dropPop'))?navSnap():null},true);
addEventListener('click',()=>{navPre=null;winPre=null;winRail=false});
function openP(p,opts){if(winOpen(p,opts))return;if(opts&&opts.nb){if(NAV.length&&NAV[NAV.length-1].p===p)NAV.pop()}else if(!navPre)NAV=[];const pre=opts&&opts.nb?null:navPre;navPre=null;allNote=null;cxRes=null;storXArm=0;cleanArm='';salvArm='';if(p==='inv'||p==='stor')S.upN=0;
 if(p==='skill'){if(WHO==='_merc')setWho('');charTab='skill';p='char'}
 else if(p==='party'&&!ONLINE){setWho('_merc');p='char'}
 else if(p==='codex'){mapTop='codex';p='map'}
 else if(p==='map'){mapTop=opts&&opts.mt?opts.mt:'hunt'}
 else if(p==='set'&&WHO==='_merc'){setWho('')}
 else if(p==='smith'){if(WHO==='_merc')setWho('');else if(!(opts&&opts.keepWho)){const c=whoC();if(c&&!Object.values(c.eq).some(Boolean))setWho('')}}
 if(WHO_P.has(p))pendFor(WHO&&WHO!=='_merc'?WHO:null);
 if(p==='inv'||p==='stor'){const t=p==='stor'?'stor':'bag';if(invTab!==t){invTab=t;invSel=null;pickClr()}}
 eqMsg='';P=p;CMP=null;cmpDraw();openN++;resetArm=false;impArm=false;
 parkMap();
 $('dt').textContent=p==='shop'&&inCity()?mkName(S.map):PN[p];
 $('db').innerHTML=PANELS[p]();$('ov').hidden=false;npcTalk(p);syncMapHost();syncNavActive();if(pre&&navKey(pre)!==navKey(navSnap())){NAV.push(pre);if(NAV.length>12)NAV.shift()}navDraw();winShown();$('dx').focus({preventScroll:true});
}
// 重畫視窗內容時，讓正在按的按鈕（或畫面上第一張卡片）停在原來的位置，不要滑動
const PT_BTN=new Set(['hair','skinc','skdec','stat','statDec']),PT_BAR=new Set(['skUndo','skAuto','skOK','statUndo','statAuto','statOK','refresh']);
function paint(a,k){const b=$('db');let q='',y=0;
 if(PT_BTN.has(a))q=`[data-a="${a}"][data-k="${k}"]`;
 else if(PT_BAR.has(a)){const t=b.getBoundingClientRect().top+60;for(const c of b.querySelectorAll('[data-cd]'))if(c.getBoundingClientRect().bottom>t){q=`[data-cd="${c.dataset.cd}"]`;break}}
 const e=q&&b.querySelector(q);if(e)y=e.getBoundingClientRect().top;const st=b.scrollTop;parkMap();b.innerHTML=PANELS[P]();syncMapHost();cmpDraw();if(!e)return;
 b.scrollTop=st;const n=b.querySelector(q);if(n){const d=n.getBoundingClientRect().top-y;if(Math.abs(d)>=1)b.scrollTop+=d}}
function refresh(){const ae=document.activeElement;if(ae&&(ae.className==='bnm'||ae.dataset.dsp||/^(map|party|inv|stor|tidy|team)$/.test(P)&&/number|range|select/.test(ae.type)))return;if(P==='lookup'||P==='map'&&(mapTop==='live'||mapTop==='drop'))return;if(PANELS[P]&&!Q&&P!=='set'&&P!=='sys')paint('refresh')}
function closeP(){NAV=[];navPre=null;navDraw();smFxEnd();setTimeout(dropNext,250);P=null;parkMap();if(!winClosed())$('ov').hidden=true;cmpDraw();syncMapHost();syncNavActive()}

// 鍛造會改變裝備代號：做完之後把裝備組、方案裡的同一件一起更新
const SMITH_ACT=new Set(['refine','refine4','ench','enchant','reforge','upq','card']);
// 在傭兵畫面裡：配點、技能、裝備、規則這些按鈕改成作用在傭兵身上，畫面等換回主角之後才重畫
let NODRAW=false;
function act(a,k,n,el){if(!S)return act0(a,k,n,el);if(a!=='iball')allNote=null;if(a!=='eqauto'&&a!=='eqsel')eqMsg='';const mc=mcView();
 if((P==='inv'||P==='stor')&&cmpAct(a,k,n)){paint(a,k);render();return}
 if(!ONLINE&&mcAct(a,k,n,el)){paint(a,k);render();return}
 if(a==='sgboss'||a==='sggo'){if(MAPS[k]&&MAPS[k].boss){if(a==='sggo')return act0('hunt',k,n,el);openD.add('goal');S.set.bhOn=true;if(!S.set.bhList.includes(k))S.set.bhList.push(k);log('sys',`把${MAPS[k].n}的首領加進自動找王清單。`)}paint(a,k);render();return}
 if(a.startsWith('sg')&&P==='char'){let ok;NODRAW=true;try{ok=mc?asMerc(mc,()=>goalAct(a,k,n)):goalAct(a,k,n)}finally{NODRAW=false}if(ok){paint(a,k);render();return}}
 if(mc&&MC_ACT.has(a)){NODRAW=true;try{asMerc(mc,()=>act0(a,k,n,el))}finally{NODRAW=false}if(a==='advance'&&mc.adv)syncParty();paint(a,k);render();return}
 if(P==='smith'&&(SMITH_ACT.has(a)||a==='rflock')&&whoC()){const c=whoC(),o={...c.eq};smGuard=!!S.set.useGuard;NODRAW=true;const fx=smFxPre(a==='refine4'?'refine':a,k,c.eq);try{asMerc(c,()=>act0(a,k,n,el))}finally{NODRAW=false;smGuard=null}
  for(const s in o)rekeyLo(o[s],c.eq[s]);paint(a,k);render();smFxPost(fx,c.eq,n);return}
 if(!SMITH_ACT.has(a))return act0(a,k,n,el);const o={...S.eq},fx=smFxPre(a==='refine4'?'refine':a,k,S.eq);const r=act0(a,k,n,el);for(const s in o)rekeyLo(o[s],S.eq[s]);smFxPost(fx,S.eq,n);return r}
// 清理要按兩次：第一次記下清單，中間內容變了就要重新確認
const junkSig=l=>l.map(k=>k+'×'+S.inv[k]).sort().join('|');
function act0(a,k,n,el){if(a!=='clean'&&a!=='oldgo'&&a!=='cxall')cleanArm='';if(a!=='salvqgo')salvArm='';if(a!=='storx')storXArm=0;if(a!=='skcp')skCpArm='';

 const d=der();
 switch(a){
 case'stat':if(!STN[k])break;for(let i=0;i<n&&pv(k)<99&&pLeft()>=sCost(pv(k));i++)PEND[k]=(PEND[k]||0)+1;break;
 case'statOK':{const pc=pendCost();if(!hasPend()||pc>S.pts){PEND={};break}const t=[];for(const k in PEND){for(let i=0;i<PEND[k];i++){S.pts-=sCost(S.stats[k]);S.stats[k]++}t.push(`${STN[k].split(' ')[1]} +${PEND[k]}`)}PEND={};log('sys',`分配屬性點：${t.join('、')}（共 ${pc} 點）。`);break}
 case'statUndo':PEND={};break;
 case'statDec':if(PEND[k]){PEND[k]--;if(!PEND[k])delete PEND[k]}break;
 case'statAuto':autoAlloc();break;
 case'au':auAct(k,n);if(k==='cExp')return;break;
 case'ctab':if(k==='stat'||k==='eq'||k==='skill'||k==='look'||k==='build'||k==='adv')charTab=k;rstArm='';break;
 case'maptop':if(k==='hunt'||k==='live'||k==='drop'||k==='codex')mapTop=k;break;
 case'lkcat':lkCat=k;break;
 case'lkeqclr':lkCls='';lkSlot='';lkLv='';break;
 case'lksel':if(ITEMS[k])lkSel=k;break;
 case'lksetsel':if(SETS[+k])lkSetSel=+k;break;
 case'lksetgo':if(SETS[+k]){closeDropPop();lkQ='';lkReg='';lkCls='';lkSlot='';lkLv='';lkCat='set';lkSetSel=+k;if(P==='map'&&mapTop==='drop'){$('db').innerHTML=PANELS.map()}else{openP('lookup')}$('db').scrollTop=0;return}break;
 case'lkgo':if(MAPS[k]){closeDropPop();huntOpen('tune',k);openP('map',{mt:'hunt'});$('db').scrollTop=0;return}break;
 case'lkopen':if(ITEMS[k]){closeDropPop();lkQ='';lkCat='all';lkReg='';lkSrc='';lkCls='';lkSlot='';lkLv='';lkSel=k;openP('lookup');$('db').scrollTop=0;return}break;
 case'theme':applyTheme(n);break;
 case'rail':applyRail(n==='1');break;
 case'invtab':if(k==='bag'||k==='stor'){invTab=k;invSel=null;pickClr()}break;
 case'ipick':{const P2=n==='stor'?stPick:invPick,o=n==='stor'?S.stor:S.inv;ibArm='';if(o[k]){if(P2.has(k))P2.delete(k);else P2.add(k);if(n!=='stor')delete S.newIt[k]}break}
 case'ibclr':pickClr();break;
 case'iball':{const st=k==='stor',P2=st?stPick:invPick,L=Object.keys(st?S.stor:S.inv).filter(x=>invPass(x)&&pickAll(x));ibArm='';if(L.length&&L.every(x=>P2.has(x))){for(const x of L)P2.delete(x);allNote=null}else{for(const x of L)P2.add(x);allNote=allNoteMk(k,L)}break}
 case'ibnote':break;
 case'iblock':{const all=[...invPick,...stPick];if(!all.length)break;const allLk=all.every(x=>!!S.lock[x]);for(const x of all){if(allLk)delete S.lock[x];else S.lock[x]=1}pickClr();break}
 case'ibwd':{if(!svcOK('stor')||!stPick.size)break;let c=0,t=0;for(const x of[...stPick]){const q=S.stor[x]?withdraw(x,S.stor[x]):0;if(q){c+=q;t++}else if(S.stor[x])break}pickClr();if(c)log('sys',`批次取出 ${t} 種物品（共 ${c} 件）。`);break}
 case'ibdep':{if(!svcOK('stor')||!invPick.size)break;let c=0,t=0;for(const x of[...invPick]){if(!S.inv[x])continue;if(!S.stor[x]&&storUsed()>=storCap()){log('warn',`倉庫已經放滿 ${storCap()} 格了。`);break}const d0=deposit(x,S.inv[x]);if(d0){c+=d0;t++}}pickClr();if(c)log('sys',`批次存入 ${t} 種物品（共 ${c} 件）。`);break}
 case'ibsell':{if(!svcOK('shop')||!(invPick.size+stPick.size))break;if(ibArm!=='sell'){ibArm='sell';break}let c=0,zz=0;for(const x of[...invPick]){if(!S.inv[x]||S.lock[x])continue;const q=S.inv[x],z=sellZ(x,q);c+=q;zz+=z;sold(x,q,z);addItem(x,-q);delete S.newIt[x]}for(const x of stPick){const q=S.stor[x];if(!q||S.lock[x])continue;const z=sellZ(x,q);c+=q;zz+=z;sold(x,q,z);delete S.stor[x]}pickClr();if(c)log('sys',`批次賣出 ${c} 件物品，進帳 ${zz.toLocaleString()} 銀鐘幣。`);break}
 case'ibsalv':{if(!svcOK('smith')||!(invPick.size+stPick.size))break;if(ibArm!=='salv'){ibArm='salv';break}const l=[...invPick].filter(x=>S.inv[x]&&!S.lock[x]&&canSalv(x)).map(x=>[x,S.inv[x]]),o=salvage(l),l2=[...stPick].filter(x=>S.stor[x]&&!S.lock[x]&&canSalv(x)).map(x=>[x,S.stor[x]]),o2=salvage(l2,S.stor);o.n+=o2.n;for(const x in o2.got)o.got[x]=(o.got[x]||0)+o2.got[x];pickClr();if(o.n)log('sys',`批次分解 ${o.n} 件裝備，得到 ${gotTxt(o.got)}，已存進倉庫。`);else toast('勾選的物品裡沒有可分解的未鎖定裝備');break}
 case'rstArm':rstArm=k;break;case'rstNo':rstArm='';break;
 case'rstGo':if(rstArm!==k)break;rstArm='';if(k==='st')resetStats();else resetSkills();break;
 case'bSave':if(!S.bbk&&+k<BUILD_N)saveBuild(+k);break;
 case'bUse':if(A.ph!=='fight'&&!S.bbk)applyBuild(+k);break;
 case'bDel':delBuild(+k);break;
 case'bBoss':S.set.bossB=+k;break;
 case'bfi':{const id=k||'',x=id?mcById(id):S,L=x?bufsOf(x):[],b=L.find(q=>q.id===n);
  if(n==='+'){if(bfOpen.has(id)){bfOpen.delete(id);if(bfFocus.startsWith(id+'|'))bfFocus=''}else{bfOpen.add(id);bfFocus=''}}
  else{const fk=id+'|'+n;if(bfOpen.has(id)&&bfFocus===fk){bfOpen.delete(id);bfFocus=''}else{bfOpen.add(id);bfFocus=fk}if(b)toast(`${x.name}・${b.n}：${b.d}${b.t>0?`・還有 ${bufT(b.t,1)}`:''}`)}
  render();return}
 case'bfx':{const id=k||'';bfOpen.delete(id);if(bfFocus.startsWith(id+'|'))bfFocus='';render();return}
 case'eqsel':if(EQS.includes(k))eqSel=k;break;
 case'learn':{const sk=SK[k];
  if(sk&&S.skp>0&&!skLock(k,S,null)&&(S.skills[k]||0)<10){S.skills[k]=(S.skills[k]||0)+1;S.skp--;log('sys',`「${sk.n}」練到了 Lv ${S.skills[k]}。`)}break}
 case'bNm':{const b=S.builds[+k];if(b)b.n=(el.value.trim()||`方案 ${+k+1}`).slice(0,10);return}
 case'sktab':skTab=k;break;
 case'pttab':ptTab=k;break;
 case'ptmap':if(MAPS[k])ptMap=k;break;
 case'ptrefresh':S.ptSeed=(S.ptSeed||0)+1;BOARD=null;break;
 case'ptapply':{const pt=ptFind(k);if(!pt||S.ptApp||ptCheck(pt))break;S.ptApp={id:k,at:S.gt+3+Math.random()*4,snap:pt};log('party',`向「${pt.name}」（${MAPS[pt.map].n}）送出入隊申請，等待隊長${pt.leader}回覆。`);break}
 case'ptcancel':if(S.ptApp){log('party','取消了入隊申請。');S.ptApp=null}break;
 case'ptleave':if(S.pt){log('party',`離開了「${S.pt.name}」。`);leaveParty();BOARD=null}break;
 case'svcgo':if(SVC[k])walkToSvc(k,false);break;
 case'ifilt':invF=k;if(invSel&&!invPass(invSel.k))invSel=null;break;
 case'ivview':S.set.invList=!S.set.invList;break;
 case'fxd':S.set.fx=k!=='off';if(S.set.fx){S.set.fxD=clamp(+k||0,0,2);fxPreload()}break;
 case'smfx':S.set.smFx=clamp(+k||0,0,2);if(!S.set.smFx)smFxEnd();break;
 case'tmopen':TM={off:new Set(),no:new Set()};openP('team');break;
 case'tmwho':TM.off.has(k)?TM.off.delete(k):TM.off.add(k);break;
 case'tmno':TM.no.add(k);break;
 case'tmre':TM={off:new Set(),no:new Set()};break;
 case'tmgo':{if(!svcOK('stor'))break;const[p,c]=tmGo();toast(c?`${p} 個人換了 ${c} 個部位`:'沒有需要換的');break}
 case'upgo':{for(const f of IFL.eq)delete IFV['eq.'+f[0]];IFV['eq.st']='any';invF='eq';invSort='gain';invSel=null;S.set.invList=true;const go=Object.keys(S.stor).some(x=>IT(x).t==='eq'&&upWho(x).length);if(P==='inv'||P==='stor')invTab=go?'stor':'bag';else openP(go?'stor':'inv');break}
 case'oldop':oldOp=!oldOp;break;
 case'oldsee':oldOp=false;for(const f of IFL.eq)delete IFV['eq.'+f[0]];IFV['eq.st']='old';invF='eq';invSel=null;S.set.invList=true;break;
 case'oldgo':{const sv=k==='salv',L=storOld(),sg=(sv?'salv':'sell')+oldSig(L);if(!L.length||!svcOK(sv?'smith':'shop'))break;if(cleanArm!==sg){cleanArm=sg;break}cleanArm='';if(IFV['eq.st']==='old')delete IFV['eq.st'];
  if(sv){const o=salvage(L.map(x=>[x,S.stor[x]]),S.stor);log('sys',`分解了倉庫裡 ${o.n} 件過時的裝備，得到 ${gotTxt(o.got)}。`);break}
  let c=0,zz=0;for(const x of L){const q=S.stor[x];c+=q;zz+=IT(x).price*q;sold(x,q,IT(x).price*q);delete S.stor[x]}log('sys',`賣掉倉庫裡 ${c} 件過時的裝備，進帳 ${zz.toLocaleString()} 銀鐘幣。`);break}
case'npc':npcOpen(k);return;
 case'dfxtry':dropTry();break;
 case'recgo':recSet();log('sys','整理規則改成：精工看詞條，極品以上存倉。',1);toast('已套用建議規則，下次回城生效');break;
 case'recno':S.recNo=1;break;
 case'restgo':S.set.rest=5;S.set.restToS=50;S.restAsk=0;S.curP=null;log('sys','休息設定改成：SP 低於 5% 才坐，回到 50% 就出發。',1);toast('已套用新的休息建議');break;
 case'restno':S.restAsk=0;break;
 case'ptsno':S.ptsNo=S.blv+5;break;
 case'ptsauto':{const[a,b]=ptsLeft();PEND={};SPEND={};if(a)S.set.agStat='route';if(b)S.set.agSkill='route';auGrow0();toast('已照職業建議配好，之後升級也會自動配（行動方針 → 自動成長可以關）');break}
 case'ifopen':ifOpen=!ifOpen;break;
 case'ifdel':delete IFV[invF+'.'+k];if(invSel&&!invPass(invSel.k))invSel=null;break;
 case'ifclr':for(const f of IFL[invF]||[])delete IFV[invF+'.'+f[0]];break;
 case'closeoff':closeP();break;
 case'hv':case'bossm':case'avo':huntAct(a,k,n);if(a==='hv'){$('db').innerHTML=PANELS.map();$('db').scrollTop=0;return}break;
 case'msel':if(MAPS[k]){if(mapSel!==k)mapDropSel=null;const top=mapV!=='tune'&&innerWidth<=760;huntOpen('tune',k);if(mapReg!=='fit'||!fitMaps().includes(k))mapReg=regOf(k)||mapReg;if(top){$('db').innerHTML=PANELS.map();$('db').scrollTop=0;render();return}}break;
 case'mdsel':mapDropSel=mapDropSel===k?null:k;break;
 case'mdmat':{if(!MAPS[k])break;const dr=mapDropIds(k),mats=[...new Set([...dr.norm,...dr.boss])].filter(x=>ITEMS[x].t==='mat'&&!ITEMS[x].rare);
  for(const x of mats){if(n==='auto'){delete S.irule[x];delete S.ikeep[x]}else if(RULE_N[n]&&n!=='salv')S.irule[x]=n}break}
 case'mdclr':{if(!MAPS[k])break;const dr=mapDropIds(k);for(const x of[...dr.norm,...dr.boss]){delete S.irule[x];delete S.ikeep[x]}break}
 case'preset':case'preundo':if(a==='preset')preSet(k,preTeam());else preUndo(preTeam());break;
 case'wlq':{const M=MAPS[k];if(!M)break;let off=[];if(n==='ag')off=M.m.filter(m=>!MON[m].ag);else if(n==='best'){const v=M.m.map(m=>[m,mEXP(MON[m].lv)*lvMul(MON[m].lv)]).sort((a,b)=>b[1]-a[1]);off=v.slice(2).map(x=>x[0])}S.wl[k]=off;for(const m of off)delete S.set.pri[m];S.curP=null;break}
 case'useit':S.set.useIt[k]=el.checked;if(P==='set'&&!NODRAW)$('db').innerHTML=PANELS.set();return;
 case'hpord':if(HP_ORD[n])S.set.hpOrd=n;break;
 case'setrule':if(DEF_RULES[k]&&(k!=='card'||n==='keep'||n==='stor')&&(RULE_N[n]&&(n!=='salv'||/^(eq|q\d|af)/.test(k))||n==='auto'&&/^q\d$/.test(k)))S.set.rules[k]=n;break;
 case'irule':if(n==='auto')delete S.irule[k];else if(RULE_N[n])S.irule[k]=n;break;
 case'iruleclr':for(const k in S.irule)if(IT(k).t==='mat'){delete S.irule[k];delete S.ikeep[k]}break;
 case'irulegrp':for(const id of matGrp().g[k]||[])if(n==='auto')delete S.irule[id];else if(RULE_N[n]&&n!=='salv')S.irule[id]=n;break;
 case'mattab':matV=k;break;
 case'ikeep':{const v=clamp(F(+el.value||0),0,9999);if(v)S.ikeep[k]=v;else delete S.ikeep[k];break}
 case'tidy':if(inCity()){TD={};openP('tidy')}break;
 case'tdset':TD[k]=n;break;
 case'tdall':for(const q of tdRows(k==='eq'))TD[q.k]=n;break;
 case'tdre':TD={};break;
 case'tdgo':{if(!inCity())break;const n=tidyBag(tdPlan().filter(q=>q.r!=='keep'));TD={};toast(n?`整理好了 ${n} 件物品`:'沒有需要整理的物品');openP('inv',{nb:1});break}
 case'isel':invSel={k,src:n==='stor'?'stor':'bag'};if(invSel.src==='bag')delete S.newIt[k];if(IT(k).t==='eq')cmpSet(k,invSel.src);break;
 case'ilock':if(S.lock[k])delete S.lock[k];else S.lock[k]=1;break;
 case'clean':{const sv=k==='salv',L=junk(),sg=(sv?'salv':'sell')+junkSig(L);if(!L.length||!svcOK(sv?'smith':'shop'))break;if(cleanArm!==sg){cleanArm=sg;break}cleanArm='';
  if(sv){const o=salvage(L.map(x=>[x,S.inv[x]]));if(o.n)log('sys',`分解了 ${o.n} 件用不到的舊裝備，得到 ${gotTxt(o.got)}，已存進倉庫。`);break}
  let c=0,zz=0;for(const k of L){const q=S.inv[k];c+=q;zz+=IT(k).price*q;sold(k,q,IT(k).price*q);addItem(k,-q);delete S.newIt[k]}
  if(c)log('sys',`清掉 ${c} 件用不到的舊裝備，進帳 ${zz.toLocaleString()} 銀鐘幣。`);break}
 case'dep':if(!svcOK('stor'))break;{const c=deposit(k,n||1);if(c)log('sys',`把${nm(k)} ×${c} 寄放進倉庫。`)}break;
 case'wd':if(!svcOK('stor'))break;{const c=withdraw(k,n||1);if(c)log('sys',`從倉庫取出${nm(k)} ×${c}。`)}break;
 case'depFil':{if(!svcOK('stor')||!iflOn().length)break;let c=0,t=0;for(const id of Object.keys(S.inv).filter(k=>invPass(k))){if(!S.stor[id]&&storUsed()>=storCap()){log('warn',`倉庫已經放滿 ${storCap()} 格了。`);break}const q=Math.max(0,S.inv[id]-(IT(id).t==='mat'?irKeep(id):0));if(q){const d0=deposit(id,q);if(d0){c+=d0;t++}}}
  if(c)log('sys',`把符合篩選的 ${t} 種物品（共 ${c} 件）寄放進倉庫。`);break}
 case'depAll':{if(!svcOK('stor'))break;let c=0,t=0;for(const id of Object.keys(S.inv)){if(!depQ(id,k))continue;if(!S.stor[id]&&storUsed()>=storCap()){log('warn',`倉庫已經放滿 ${storCap()} 格了。`);break}const q=depQ(id,k);if(q){const d0=deposit(id,q);if(d0){c+=d0;t++}}}
  if(c)log('sys',`把 ${t} 種${{mat:'材料',eq:'裝備',card:'卡片',use:'補給品'}[k]}（共 ${c} 件）寄放進倉庫${k==='mat'&&Object.keys(S.inv).some(i=>IT(i).t==='mat'&&irKeep(i))?'，設定要留的先留在身上':''}。`);break}
 case'skinc':{const sk=SK[k];if(!sk||skLock(k)||spLeft()<1||(S.skills[k]||0)+(SPEND[k]||0)>=10)break;SPEND[k]=(SPEND[k]||0)+1;break}
 case'skdec':if(SPEND[k]){SPEND[k]--;if(!SPEND[k])delete SPEND[k];let ch=1;while(ch){ch=0;for(const id of Object.keys(SPEND))if(skLock(id)){delete SPEND[id];ch=1}}}break;
 case'skUndo':SPEND={};break;
 case'skAuto':skAutoAlloc();break;
 case'skOK':{const t=[];let ch=1;while(ch){ch=0;for(const id of Object.keys(SPEND)){const sk=SK[id],add=Math.min(SPEND[id],10-(S.skills[id]||0),S.skp);if(!sk||skLock(id,S,null)||add<1)continue;S.skills[id]=(S.skills[id]||0)+add;S.skp-=add;delete SPEND[id];t.push(`「${sk.n}」Lv ${S.skills[id]}`);ch=1}}
  SPEND={};if(t.length)log('sys',`技能精進：${t.join('、')}。`);break}
 case'use':if(has(k)){const it=ITEMS[k],r=A&&A.rt?rt(S):null;if(A&&A.ph==='fight'&&r&&it&&it.t==='use'){if(it.hp&&S.gt<(r.potH||0)){toast(`HP 藥水冷卻中（還有 ${Math.ceil(r.potH-S.gt)} 秒）`);break}if(it.sp&&S.gt<(r.potS||0)){toast(`SP 藥水冷卻中（還有 ${Math.ceil(r.potS-S.gt)} 秒）`);break}}usePot(k,d)}break;
 case'equip':wearOne(k,n);break;
 case'eqauto':eqAuto();break;
 case'dspopen':mcList='dsp';DD=null;setWho('_merc');openP('char');return;
 case'sgopen':setWho('');charTab='eq';openD.add('goal');openP('char');return;
 case'uneq':if(S.eq[k]){addItem(S.eq[k]);log('sys',`${S.name}卸下了${nm(S.eq[k])}。`);S.eq[k]=null}break;
 case'buy':{if(!svcOK('shop'))break;const it=ITEMS[k];{const rm=buyRoom(it.w,1);if(rm<n){n=rm;toast(rm?`背不動那麼多，只買了 ${rm} 個`:'背不動了，先整理行囊再買')}}n=Math.min(n,F(S.zeny/it.buy));if(n>0){bought(k,n,n*it.buy);addItem(k,n);log('sys',`買進 ${it.n} ×${n}，付了 ${(n*it.buy).toLocaleString()} 銀鐘幣。`)}break}
 case'sellmats':{if(!svcOK('shop'))break;let c=0,zz=0;for(const i in S.inv)if(IT(i).t==='mat'&&!IT(i).rare&&!S.lock[i]){const q=Math.max(0,S.inv[i]-irKeep(i));if(q){const z=sellZ(i,q);c+=q;zz+=z;sold(i,q,z);addItem(i,-q)}}if(c)log('sys',`把 ${c} 件材料賣給商人，進帳 ${zz.toLocaleString()} 銀鐘幣。`);break}
 case'sell':if(has(k)&&!S.lock[k]&&svcOK('shop')){const c=Math.min(n||1,S.inv[k]),z=sellZ(k,c);addItem(k,-c);sold(k,c,z);log('sys',`${nm(k)}${c>1?` ×${c}`:''}賣了 ${z.toLocaleString()} 銀鐘幣。`)}break;
 case'bigsc':S.ui.scBig=!S.ui.scBig;scBig();break;
 case'sit':if(S.running||A.ph!=='idle')break;S.sitIdle=!S.sitIdle;if(S.sitIdle){A.walk=[];A.walkPortal=null;A.mvG=null}log('sys',S.sitIdle?`${S.name}席地而坐，慢慢恢復體力。`:`${S.name}站了起來。`);break;
 case'town':if(!inCity()&&!busy()){if(S.running)stopRun('收手不打了，準備回城。');travel(retCity())}break;
 case'city':if(!CITY(k)||busy()||S.map===k)break;if(S.running)stopRun(`前往${MAPS[k].n}。`);travel(k);break;
 case'rsel':if(REGIONS[k]||k==='fit')mapReg=k;break;
 case'mel':mapEl=mapEl===k?'':(k||'');break;
 case'huntrun':if(busy()||S.running||!MAPS[k])break;if(S.pt&&k!==S.pt.map){log('warn',`獵場由隊長${S.pt.leader}決定（${MAPS[S.pt.map].n}）；要換地方請先退出隊伍。`);break}
  // 在城裡：先照規則補給整理再出發；在野外：直接傳送過去
  S.hunt=k;if(!inCity()&&S.map!==k&&A.ph!=='travel')travel(k);else if(A.ph==='travel'){A.to=k;if(S.map!==k){A.walk=[];A.walkPortal=null;travel(k)}}
  startRun();render();closeP();toast(`出發！目的地：${MAPS[k].n}`);return;
 case'hunt':if(busy())break;if(S.pt&&k!==S.pt.map){log('warn',`獵場由隊長${S.pt.leader}決定（${MAPS[S.pt.map].n}）；要換地方請先退出隊伍。`);break}S.hunt=k;if(S.map!==k)travel(k);else if(A.ph==='travel'){A.to=k;A.walk=[];A.walkPortal=null;arrive(true)}log('sys',`下一站：在${MAPS[k].n}冒險。`);if($('dropPop')&&!$('dropPop').hidden){closeDropPop();toast(`已設定前往${MAPS[k].n}`)}break;
 case'wl':{const arr=S.wl[n]||(S.wl[n]=[]);const i=arr.indexOf(k);if(el.checked&&i>=0)arr.splice(i,1);if(!el.checked&&i<0)arr.push(k);const c=el.closest('.mmon');if(c){c.classList.toggle('off',!el.checked);const t=el.parentNode.lastChild;if(t&&t.nodeType===3)t.textContent=el.checked?'要打':'略過'}return}
 case'ubuf':useBuff(k);break;
 case'tower':towerGo();break;
 case'twQuit':if(A.tw)towerEnd('主動離開');break;
 case'rebArm':if(!rebBusy()){rebArm=true;RC={c:S.cls,r:null}}break;
 case'rebCls':if(CLS[k]&&(!RC||RC.c!==k))RC={c:k,r:null};break;
 case'rebRt':if(RC&&ROLE[k])RC.r=k;break;
 case'talAdd':talAdd(k);break;
 case'talArm':talArm=true;break;
 case'talNo':talArm=false;break;
 case'talRst':if(talArm)talReset();break;
 case'rebNo':rebArm=false;break;
 case'rebGo':if(rebArm&&!rebBusy()&&rcOK()){const q=RC;rebArm=false;RC=null;doRebirth(q.c,q.r)}break;
 case'wpcraft':smTab='craft';smCraftSub='craft';smCraftKind='eq';smCraftOnly=false;smEqCls=CLS[k]?k:'';smEqSlot='weapon';smEqLv=+n?'near':'';openP('smith',{keepWho:1});break;
 case'smgo':smTab='gear';openP('smith',{keepWho:1});break;
 case'mcgear':if(mcById(k)){setWho(k);charTab='eq';openP('char')}break;
 case'stab':if(SM_TABS.some(t=>t[0]===k))smTab=k;break;
 case'smslot':if(SM_SLOTS.includes(k))smSlot=k;break;
 case'smop':if(['refine','card','enchant','reforge'].includes(k))smOp=k;break;
 case'smcsub':if(k==='salv'||k==='craft')smCraftSub=k;break;
 case'smckind':if(['all','item','eq'].includes(k))smCraftKind=k;break;
 case'smeqclr':smEqCls='';smEqSlot='';smEqLv='';break;
 case'salvqgo':{if(!svcOK('smith'))break;const pk=salvPick(),sg=salvSig(pk);if(!pk.length)break;if(salvArm!==sg){salvArm=sg;break}salvArm='';const l=pk.map(x=>[x,S.inv[x]]),o=salvage(l);if(o.n){smFxSalv(l[0][0],o);log('sys',`批次分解了 ${o.n} 件裝備，得到 ${gotTxt(o.got)}，已存進倉庫。`);if(invSel&&!S.inv[invSel.k])invSel=null}break}
 case'craft':doCraft(k,n);break;
 case'skcp':{const a=whoC()||S,b=k==='me'?S:mcById(k),ar=aid(a)+'>'+k;if(!b||a===b)break;if(skCpArm!==ar){skCpArm=ar;break}skCpArm='';const n=skCopy(a,b);if(n)toast(`已複製 ${n} 個技能的設定給${b.name}`);break}
 case'storx':{const z=STOR_X[S.storX||0];if(!z||!svcOK('stor')||S.zeny<z)break;if(storXArm!==z){storXArm=z;break}storXArm=0;pay('擴充倉庫',z);S.storX=(S.storX||0)+1;log('sys',`倉庫擴充到 ${storCap()} 格，花費 ${z.toLocaleString()} 銀鐘幣。`,1);break}
 case'enchant':doEnchant(k,n);break;
 case'reforge':doReforge(k);break;
 case'rflock':rfToggle(k,n);break;
 case'salv':case'salvall':{if(!svcOK('smith'))break;const l=a==='salv'?(S.inv[k]&&!S.lock[k]?[[k,S.inv[k]]]:[]):salvList().filter(x=>qOf(x)<=1&&!refKeep(x)).map(x=>[x,S.inv[x]]),o=salvage(l);if(o.n){smFxSalv(l[0][0],o);log('sys',`分解了 ${o.n} 件裝備，得到 ${gotTxt(o.got)}，已存進倉庫。`);if(invSel&&!S.inv[invSel.k])invSel=null}break}
 case'afw':{const L=[...afList()],i=L.indexOf(k);if(i>=0){if(L.length>1)L.splice(i,1)}else if(AFF[k])L.push(k);S.set.afW=L;S.curP=null;break}
 case'afrec':S.set.afW=[];S.curP=null;break;
 case'upq':doUpQ(k);break;
 case'loSave':{if(!MAPS[k]||MAPS[k].town)break;S.loadout[k]={...S.eq};log('sys',`把身上的裝備存成${MAPS[k].n}的裝備組，下次抵達時會自動換上。`);break}
 case'loDel':if(S.loadout[k]){delete S.loadout[k];log('sys',`清除了${MAPS[k].n}的裝備組。`)}break;
 case'loNow':if(S.loadout[k]){const a=S.set.autoLoad;S.set.autoLoad=true;applyLoadout(k);S.set.autoLoad=a}break;
 case'cxkeep':S.set.cxKeep=clamp(+k||0,0,99);break;
 case'cxall':{if(!svcOK('smith'))break;const p=cxPlan(),sg=cxSig(p);if(!p.length)break;if(cleanArm!==sg){cleanArm=sg;break}cleanArm='';cxAll(p);break}
 case'cardx':cardX(k);break;
 case'card':{if(!svcOK('smith'))break;const key=S.eq[k];if(!key||!n||!(own(n)>0)||ITEMS[n]?.t!=='card'||ITEMS[n].cs!==IT(key).slot)break;if(gi(key).cards.length>=holes(key))break;const fee=cardFee(IT(key).lv||1);if(S.zeny<fee)break;
  pay('鑲嵌卡片',fee);takeMat(n,1);S.eq[k]=addCard(key,n);log('sys',`✦ 鍛造師把${ITEMS[n].n}嵌進了${whoT()}${nm(key)}：${fxText(CARD_FX[ITEMS[n].mon])}。`,1);break}
 case'refine':if(svcOK('smith'))doRefine(k);break;
 case'refine4':{if(!svcOK('smith')||!S.eq[k])break;const c=ref4Cost(S.eq[k]);if(!c.n||own('stone')<c.st||S.zeny<c.z)break;while(rf(S.eq[k])<REF_SAFE&&doRefine(k));break}
 case'advance':if(advOK()&&ROLE[k]){doAdvance(k);skTab='route'}break;
 case'respec':{const fee=S.freeRespec?0:20000;if(!S.adv||!ROLE[k]||k===S.route||S.zeny<fee)break;pay('更換派系',fee);const old=S.route;S.route=k;if(S.cls==='mg'&&k==='sup'&&S.set)S.set.skOnly=false;refundRoute();S.freeRespec=false;SPEND={};
  log('sys',`${S.name}改投${rName(S.cls,k)}一脈（原為${rName(S.cls,old)}），派系技能點全數退回。`,1);break}
 case'hair':if(lookHas(S)&&+k>=0&&+k<LOOK_HAIR[S.g].length)S.hair=+k;break;
 case'helm':S.helm=!lookOf(S).hm;break;
 case'gender':if(SEX[k]){S.g=k;log('sys',`${S.name}換了個模樣（${SEX[k]}性）。`)}break;
 case'saveexp':save();saveCode(S).then(t=>{const ta=$('saveTx');if(ta){ta.value=t;ta.select()}set('saveMsg',`已產生存檔（${t.length.toLocaleString()} 字），請整段複製`)});return;
 case'savecopy':{const ta=$('saveTx');if(!ta||!ta.value){set('saveMsg','先按「匯出存檔」');return}ta.select();const ok=()=>set('saveMsg','已複製到剪貼簿');
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(ta.value).then(ok,()=>{try{document.execCommand('copy');ok()}catch(e){set('saveMsg','無法自動複製，請長按文字框全選後複製')}});else{try{document.execCommand('copy');ok()}catch(e){set('saveMsg','無法自動複製，請手動複製')}}return}
 case'saveimp':{const ta=$('saveTx'),t=ta?ta.value.trim():'';if(!t){set('saveMsg','請先把存檔文字貼進框裡');return}
  if(!impArm){impArm=true;el.textContent='再按一次確認覆蓋';set('saveMsg','匯入會覆蓋目前的角色與進度');return}
  impArm=false;readCode(t).then(d=>{if(!d||!d.v||!d.name||!d.cls)throw 0;if(d.v>SAVE_V)throw'new';d=upgradeSave(d);try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}
   clearInterval(timer);timer=null;winCloseAll();S=d;closeP();L=[];SL=[];$('log').textContent='';init(false);log('sys',`已匯入存檔：${S.name}（Lv ${S.blv}）。`);toast('存檔匯入完成')}).catch(e=>{set('saveMsg',e==='new'?'這份存檔來自較新版本的遊戲，請先把遊戲更新到最新版再匯入':'這段文字不是有效的存檔，請確認有完整複製');const b=document.querySelector('[data-a="saveimp"]');if(b)b.textContent='匯入存檔'});return}
 case'wipe':if(!resetArm){resetArm=true;break}resetArm=false;try{localStorage.removeItem(KEY)}catch(e){}winCloseAll();S=null;closeP();clearInterval(timer);timer=null;L=[];SL=[];$('log').textContent='';resetUIState();showCreate();return;
 }
 if(NODRAW)return;if(PANELS[P])paint(a,k);render();
}

/* ---------- 獵場裝備組 ---------- */
function elAdvice(mp){const c={};for(const id of mp.m){const e=MON[id].el;if(e!=='無')c[e]=(c[e]||0)+1}
 const atk=ELS.map(a=>[a,mp.m.reduce((s,id)=>s+elm(a,MON[id].el),0)/mp.m.length]).sort((x,y)=>y[1]-x[1])[0];
 const res=Object.keys(c).sort((a,b)=>c[b]-c[a]);return{atk:atk[1]>1.01?atk[0]:null,res}}
function loadoutHTML(id,mp){const lo=S.loadout[id],ad=elAdvice(mp),d=der();
 let h=`<div class="mq"><b>屬性與裝備組</b><small>這裡的魔物：${mp.m.map(m=>`${MON[m].n}（${MON[m].el}）`).join('、')}</small>
  <small>建議武器屬性：${ad.atk?`<b>${ad.atk}</b>（平均傷害 ×${(mp.m.reduce((s,m)=>s+elm(ad.atk,MON[m].el),0)/mp.m.length).toFixed(2)}）`:'無屬性即可'}・建議防具屬性：${ad.res.length?ad.res.map(e=>`<b>${e}</b>`).join('、'):'不需要'}</small>
  <small>你目前：武器 ${d.el} 屬性・抗性 ${ELS.filter(e=>d.res[e]).map(e=>`${e} ${R(d.res[e]*100)}%`).join('、')||'無'}</small>`;
 if(lo){h+=`<div class="offi">${['rh','lh','head','body','legs','foot','acc1','acc2'].filter(s=>lo[s]).map(s=>`<span class="dch">${itIcon(lo[s],22)}<span>${nm(lo[s])}</span></span>`).join('')}</div>
  <div class="crow">${B('loNow','現在換上',`data-k="${id}"`)}${B('loSave','用身上的裝備覆蓋',`data-k="${id}"`)}${B('loDel','清除裝備組',`data-k="${id}"`)}</div>`}
 else h+=`<small>還沒有設定裝備組。把要在這裡用的裝備穿上，再按下面的按鈕存起來；之後${S.set.autoLoad?'抵達時會自動換上':'可以在這裡一鍵換上（自動換裝在行動方針關掉了）'}。</small><div class="crow">${B('loSave','把身上的裝備存成這裡的裝備組',`data-k="${id}"`)}</div>`;
 return h+'</div>'}
/* ---------- 品質、卡片、套裝、圖鑑的介面 ---------- */
function eqExtra(k){const G=gi(k),it=IT(k),si=SET_OF[bid(k)];let h='';
 if(it.uniq)h+=`<p><span class="pill gd">✦ 首領特有秘寶</span> <small>${fxText(it.fx)}</small></p>`;
 if(G.q)h+=`<p><span class="pill" style="background:${QC[G.q]};color:#fff">${QN[G.q]}</span> <small>基礎數值 ${R(G.roll*100)}%</small></p>`;
 if(G.aff.length)h+=`<ul class="afl">${G.aff.map(([c,v])=>`<li>${fxText(affFx(c,v))}</li>`).join('')}</ul>`;
 const ho=holes(k);if(ho)h+=`<p class="sub">卡片孔 ${G.cards.length}/${ho}${G.cards.length?'：'+G.cards.map(c=>`${ITEMS[c].n}（${fxText(CARD_FX[cardMon(c)])}）`).join('、'):''}</p>`;
 else h+='<p class="sub">這件裝備沒有卡片孔（孔數依裝備等級固定，Lv 25 起才有）。</p>';
 if(si!=null){const st=SETS[si],have=setCount(S.eq)[si]||0,maxN=Math.max(...Object.keys(st.fx).map(Number));h+=`<p class="sub"><b>${st.n}套裝</b>（身上 ${have}/${maxN} 件${have>=maxN?'・★滿套':''}）：${Object.keys(st.fx).sort((a,b)=>+a-+b).map(n=>`${+n===maxN?`<b>${n} 件★滿套</b>`:`${n} 件`} ${fxText(st.fx[n])}`).join('；')}</p>`}
 return h}
function setInfo(){const c=setCount(S.eq),on=Object.keys(c).filter(i=>c[i]>=2);if(!on.length)return'';
 return`<div class="setb">${on.map(i=>{const st=SETS[i],maxN=Math.max(...Object.keys(st.fx).map(Number));return`<p><b>${st.n}套裝 ${c[i]}/${maxN} 件</b>${c[i]>=maxN?' <span class="pill gd">★ 滿套加成</span>':''}：${Object.keys(st.fx).filter(n=>c[i]>=+n).map(n=>fxText(st.fx[n])).join('、')}</p>`}).join('')}</div>`}
// 卡片行囊和倉庫都算，先用行囊裡的
function cardSmith(ok){const cards=[...new Set([...Object.keys(S.inv),...Object.keys(S.stor)])].filter(k=>IT(k).t==='card'&&own(k)>0);
 let h=`<p class="sub">卡片分六個部位（武器、盾／法典、頭部、身體、腿部、飾品），只能插進同部位裝備的卡片孔。孔數依裝備等級固定：Lv 25 起武器、盾、身體有孔，Lv 50 起頭部與腿部也有，Lv 75 起飾品也有；雙手武器比單手多 1 孔。卡片插上去就拿不下來，強化不會影響卡片。手續費依裝備等級。</p>`;
 for(const s of['rh','lh','head','body','legs','acc1','acc2']){const k=S.eq[s];if(!k)continue;const G=gi(k),ho=holes(k),fee=cardFee(IT(k).lv||1),sl=IT(k).slot,fit=cards.filter(c=>ITEMS[c].cs===sl);
  h+=`<div class="row">${itIcon(k)}<div class="g"><small>${SLOTN[s]}</small><br><b>${qTag(k)}${nm(k)}</b><br><small>卡片孔 ${G.cards.length}/${ho}${ho?`・手續費 ${fee.toLocaleString()} 銀鐘幣`:'・這件裝備沒有卡片孔'}</small>
   ${G.cards.length?`<br><small>${G.cards.map(c=>`${ITEMS[c].n}（${fxText(CARD_FX[cardMon(c)])}）`).join('、')}</small>`:''}
   ${ho>G.cards.length?(fit.length?`<div class="crow">${fit.map(c=>B('card',`${itIcon(c,34)}插入${ITEMS[c].n}`,`data-k="${s}" data-m="${c}" title="${fxText(CARD_FX[ITEMS[c].mon])}"`,!ok||S.zeny<fee)).join('')}</div>`:`<br><small class="sub">行囊和倉庫裡都沒有${CSN[sl]}卡片。</small>`):''}</div></div>`}
 const cb=comboOf(S.eq);
 h+=`<h3>卡片組合</h3><p class="sub">同一張獵場的 4 種一般魔物卡片分在 4 個不同部位；身上插著其中 2 張、3 張時各有額外效果。</p>`+(cb.length?cb.map(([mid,n])=>`<p class="sub"><b>${MAPS[mid].n}</b>（${n} 張）：${comboTxt(mid)}</p>`).join(''):'<p class="sub">目前沒有生效的卡片組合。</p>');
 const dup=cards.filter(c=>own(c)>=3&&!MON[ITEMS[c].mon].boss);
 h+=`<h3>卡片兌換</h3><p class="sub">同一種一般魔物卡片 3 張，可以換 1 張同地區其他一般魔物的隨機卡片，手續費 ${CARDX_FEE.toLocaleString()} 銀鐘幣。</p>`;
 h+=dup.length?dup.map(c=>`<div class="row">${itIcon(c,48)}<div class="g"><b>${ITEMS[c].n}</b> ×${own(c)} <small>${CSN[ITEMS[c].cs]}・${REGIONS[cardReg(c)]?.n||''}</small></div>${B('cardx','3 張換 1 張',`data-k="${c}"`,!ok||S.zeny<CARDX_FEE)}</div>`).join(''):'<p class="sub">行囊和倉庫裡都沒有 3 張以上的同種一般卡片。</p>';
 if(!cards.length)h+='<p class="sub">行囊和倉庫裡都沒有卡片。卡片是每隻魔物的稀有掉落（一般魔物約 0.015%，首領 0.5%），在魔物圖鑑可以看到每張卡片的部位與效果。</p>';
 return h}
const CARDX_FEE=1000,cardReg=c=>regOf(monMaps(ITEMS[c].mon)[0]);
// 批次兌換：每種先留 cxKeep 張，其餘 3 張換 1 張，只換一輪（次數和手續費事先算得出來）；鎖定的和首領卡不換
const cardPool={};const cardPoolOf=rg=>cardPool[rg]||(cardPool[rg]=[...new Set(Object.values(MAP_CARDS).flat())].filter(x=>cardReg(x)===rg));
const cxPlan=()=>{let m=F(S.zeny/CARDX_FEE);return[...new Set([...Object.keys(S.inv),...Object.keys(S.stor)])].filter(c=>IT(c).t==='card'&&!S.lock[c]&&!MON[ITEMS[c].mon].boss&&cardPoolOf(cardReg(c)).length>1).sort((a,b)=>own(b)-own(a)).map(c=>{const n=Math.min(m,F(Math.max(0,own(c)-S.set.cxKeep)/3));m-=n;return[c,n]}).filter(x=>x[1]>0)};
let cxRes=null;const cxSig=p=>'|cx|'+S.set.cxKeep+p.map(x=>x.join('×')).join('|');
function cxAll(p){const got={},nw=new Set();let n=0;for(const[c,k]of p){const pool=cardPoolOf(cardReg(c)).filter(x=>x!==c);takeMat(c,k*3);n+=k;for(let i=0;i<k;i++){const g=pick(pool);got[g]=(got[g]||0)+1;if(!(S.cards||{})[ITEMS[g].mon])nw.add(g);gotCard(g)}}
 for(const g in got){if(S.stor[g]||storUsed()<storCap())S.stor[g]=(S.stor[g]||0)+got[g];else addItem(g,got[g])}
 pay('兌換卡片',CARDX_FEE*n,n);cxRes={n,L:Object.entries(got).map(([g,k])=>[g,k,nw.has(g)]).sort((a,b)=>b[2]-a[2]||b[1]-a[1])};log('sys',`批次兌換了 ${n} 次卡片，得到 ${n} 張${nw.size?`，其中 ${nw.size} 種是第一次拿到`:''}，已存進倉庫。`,1)}
function cxHTML(ok){const p=cxPlan(),n=p.reduce((a,x)=>a+x[1],0),arm=n&&cleanArm===cxSig(p);
 return`<div class="cxb"><div class="srow" style="flex-wrap:wrap"><span style="flex:1 1 220px">每種卡片先留<small>插卡、湊卡片組合用；鎖定的和首領卡不會換</small></span><span class="seg" role="group">${[0,1,3,5,10].map(v=>`<button type="button" class="keep" data-a="cxkeep" data-k="${v}" aria-pressed="${S.set.cxKeep===v}">${v} 張</button>`).join('')}</span></div>
  ${B('cxall',arm?`確定兌換 ${n} 次，花 ${(n*CARDX_FEE).toLocaleString()} 銀鐘幣？`:n?`全部兌換（用 ${(n*3).toLocaleString()} 張換 ${n.toLocaleString()} 張）`:'沒有多到可以兌換的卡片','',!ok||!n,arm?'btn hot':'btn pri')}
  ${cxRes?`<div class="cxr"><b>剛才換到 ${cxRes.n} 張${cxRes.L.some(x=>x[2])?`，新收錄 ${cxRes.L.filter(x=>x[2]).length} 種`:''}：</b>${cxRes.L.map(([g,k,w])=>`<div class="tdr sm">${cardBtn(ITEMS[g].mon,34,'own')}<div class="g"><b>${ITEMS[g].n}</b>${k>1?` ×${k}`:''}${w?' <span class="pill gd">新收錄</span>':''}<div class="afr">${cardFxChips(g)}</div></div></div>`).join('')}</div>`:''}</div>`}
function cardX(c){if(!svcOK('smith')||own(c)<3||S.zeny<CARDX_FEE||MON[ITEMS[c].mon].boss)return;const rg=cardReg(c);
 const pool=[...new Set(Object.values(MAP_CARDS).flat())].filter(x=>x!==c&&cardReg(x)===rg);if(!pool.length)return;
 takeMat(c,3);pay('兌換卡片',CARDX_FEE);const got=pick(pool);addItem(got);gotCard(got);log('sys',`✦ 用 3 張${ITEMS[c].n}換到了${ITEMS[got].n}（${CSN[ITEMS[got].cs]}卡片：${fxText(CARD_FX[ITEMS[got].mon])}）。`,1);openCard(ITEMS[got].mon)}
// 圖鑑的永久加成：分組條列，一行一項
const CX_G=[['能力值',k=>STATS.includes(k)],['攻擊',k=>/^(atkP|matkP|crit|critDmg|aspd|cast|hit|dmg)$/.test(k)],['生存',k=>/^(hpP|spP|def|flee|regen|taken|reflect|healP)$/.test(k)],['收穫',k=>k==='exp'||k==='drop'],['對魔物傷害',k=>/^v[se]_/.test(k)],['減傷與抗性',k=>/^(rt_|res)/.test(k)]];
function cxList(tot){const ks=Object.keys(tot).filter(k=>tot[k]&&fxText({[k]:tot[k]})),row=k=>{const t=fxText({[k]:tot[k]}),i=t.lastIndexOf(' ');return`<li><span>${t.slice(0,i)}</span><b>${t.slice(i+1)}</b></li>`};
 const g=CX_G.map(([n,f])=>[n,ks.filter(f)]).filter(a=>a[1].length);
 return`<section class="cxl"><h3>目前的永久加成${ks.length?` <small class="sub">共 ${ks.length} 項</small>`:''}</h3>${g.length?`<div class="cxls">${g.map(([n,a])=>`<div><h4>${n}</h4><ul>${a.map(row).join('')}</ul></div>`).join('')}</div>`:'<p class="sub">還沒有。</p>'}</section>`}
PANELS.codex=function(){const cx=S.codex||{},cd=S.cards||{},tot=codexFx();let tiers=0,max=0,seen=0;
 for(const id in MON){tiers+=cxTier(id);max+=3;if(cd[id])seen++}
 let h=`<p class="sub">每種魔物的擊殺數達到門檻（一般魔物 ${CX_T.map(v=>v.toLocaleString()).join('／')} 隻，首領 1／10／50 次）就升一階，每階給該魔物卡片效果的 ${CX_PER*100}% 當永久加成；拿到過牠的卡片再加 ${CX_CARD*100}%。其中攻速、詠唱、減傷與抗性類永久加成會折算為 35% 並設上限（單屬性抗性最高 +12%，其餘最高 +8%），避免不配裝即封頂。</p>
 <div class="offg"><div><small>圖鑑階數</small><b>${tiers} / ${max}</b></div><div><small>收集到的卡片</small><b>${seen} / ${Object.keys(MON).length}</b></div></div>${cxList(tot)}`;
 for(const mid in MAPS){const mp=MAPS[mid];if(mp.town)continue;h+=`<h3>${mp.n} <small class="sub">${mp.r}</small></h3><p class="sub">卡片組合（同時插著這張獵場的一般魔物卡片）：${comboTxt(mid)}</p><div class="cxg">`;
  for(const id of[...mp.m,mp.boss]){const T=MON[id],n=cx[id]||0,t=cxTier(id),th=T.boss?CX_TB:CX_T,nx=th[t];
   const m=t*CX_PER+(cd[id]?CX_CARD:0),now={};for(const k in CARD_FX[id])now[k]=CARD_FX[id][k]*m*(CX_FUN.has(k)?.35:1);
   h+=`<div class="cxc${n?'':' off'}"><div class="mpic">${n?monPic(T,T.boss?'boss':'normal',56):'<span class="sub">？</span>'}</div><div><b>${n?T.n:'？？？'}</b>${T.boss?' <span class="pill ag">首領</span>':''}<br>
    <small>${n&&ailOf(id)?`會${AIL[ailOf(id)].n}・`:''}擊殺 ${n.toLocaleString()}${nx?` / ${nx.toLocaleString()}`:'・已滿階'}</small><span class="cxt">${[0,1,2].map(i=>`<i class="${i<t?'f':''}"></i>`).join('')}</span>
    <small>${CSN[CARD_SLOT[id]]}卡片：${cd[id]?'✓ 拿到過':'還沒拿到'}・${fxText(CARD_FX[id])}</small>${m?`<small class="up">加成：${fxText(now)}</small>`:''}</div>${cardBtn(id,54)}</div>`}
  h+='</div>'}
 return h};

/* ---------- 角色切換／重置時清空畫面快取 ---------- */
function resetUIState(){
 resetArm=false;impArm=false;WHO='';pendId=null;PEND={};SPEND={};CMP=null;invSel=null;pickClr();mapSel=null;mapDropSel=null;
 const st=$('stC');if(st){st.textContent='';if(st._m)st._m.clear()}
 renderStat.s=null;renderStat.t=0;renderHarv.t=0;
}

/* ---------- 存檔與主迴圈 ---------- */
// 存檔文字：gzip 壓縮後轉 base64（瀏覽器不支援壓縮時就只轉 base64），開頭標記版本
const b64e=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)},b64d=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function saveCode(o){const u=new TextEncoder().encode(JSON.stringify(o));
 if(window.CompressionStream){try{const z=new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());return'CZ1:'+b64e(z)}catch(e){}}return'CZ0:'+b64e(u)}
async function readCode(t){t=t.replace(/\s+/g,'');const m=/^CZ([01]):(.+)$/.exec(t);if(!m)throw 0;let u=b64d(m[2]);
 if(m[1]==='1'){if(!window.DecompressionStream)throw 0;u=new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
 return JSON.parse(new TextDecoder().decode(u))}
// 同一份存檔只讓一個分頁遊玩：最後開啟的分頁接手，其他分頁停下來，也不再寫入存檔
const TAB_KEY=KEY+'-tab',TAB_ID=Date.now().toString(36)+Math.random().toString(36).slice(2,8);
let tabOff=false;
function tabClaim(){try{localStorage.setItem(TAB_KEY,TAB_ID)}catch(e){}}
function tabMine(){let t=null;try{t=localStorage.getItem(TAB_KEY)}catch(e){}return!t||t===TAB_ID}
function tabStop(){if(tabOff)return;tabOff=true;clearInterval(timer);timer=null;
 const o=document.createElement('div');o.className='ov';o.id='tabOff';o.style.zIndex='9999';
 o.innerHTML='<div class="dlg" role="alertdialog" aria-modal="true" aria-labelledby="tabT" style="max-width:420px"><div class="dh"><h2 id="tabT">遊戲已在另一個分頁開啟</h2></div><div class="db"><p>為了避免兩邊的進度互相蓋掉，這個分頁先停下來了。進度由另一個分頁繼續。</p><button class="btn pri" id="tabBack" style="width:100%">改在這個分頁繼續</button></div></div>';
 document.body.appendChild(o);$('tabBack').onclick=()=>location.reload();$('tabBack').focus()}
addEventListener('storage',e=>{if(e.key===TAB_KEY&&S&&!window.__SIM&&!window.__CHECK&&!tabMine())tabStop()});
function save(){if(!S||window.__SIM||window.__CHECK||tabOff)return;if(!tabMine()){tabStop();return}if(typeof snapFlush==='function'&&A&&A.snapAcc&&A.snapAcc.t>=15)snapFlush();S.lastSave=Date.now()-bgT*1000;try{localStorage.setItem(KEY,JSON.stringify(S.pt?S:{...S,party:[]}));set('saveSt','已存檔 '+clock())}catch(e){set('saveSt','這個瀏覽器無法存檔')}}
// 分頁在背景時瀏覽器約每分鐘才讓遊戲動一次：先把時間累積起來（bgT 秒），回到畫面時一次結算；放太久就每 BG_MAX 結算一次
let bgT=0;const BG_MAX=6*3600;
let last=performance.now(),timer=null,saveT=0;
function bgFlush(){const t=bgT;bgT=0;if(!S||t<=0)return;if(!S.running||t<=8){simulate(Math.min(t,8)*S.speed);return}const r=quiet(t*S.speed);log('sys',`視窗在背景的 ${durTxt(r.q.sec)}裡：${r.text}`,1);save()}
function tick(){
 const now=performance.now(),el=(now-last)/1000;last=now;if(!S)return;
 if(!document.hidden)dspTick();
 if(document.hidden&&(el>8||bgT)){bgT+=el;if(bgT>=BG_MAX)bgFlush();return}
 if(bgT||el>8){bgT+=el;bgFlush()}
 else simulate(el*S.speed);
 document.body.classList.toggle('eco',eco());if(!eco()||(tick.n=(tick.n||0)+1)%2){render();skWTick()} // 省電模式：數值和血條每秒更新 5 次
 saveT+=el;if(saveT>10){saveT=0;save()}
}
function init(fresh){
 bgT=0;tabClaim();resetUIState();shownHero=null;shownComps=null;filter=S.ui&&S.ui.logMy?'my':'all';$('logc').hidden=true;drawChips();redrawLog();const r=boot(fresh),dq=window.__SIM||window.__CHECK?null:dspSettle();drawChips();if(r)r.q.dsp=dq;
 for(const o of dq||[])if(o.t>120)log('party',`離開的 ${durTxt(o.t)}裡，派遣隊在${MAPS[o.map].n}：${dspSumTxt(o)}。`,1);
 if(!r&&dq&&dq.some(o=>o.t>600)){$('dt').textContent='離線期間的收穫';$('db').innerHTML=dspOffHTML(dq)+`<div class="offa">${B('closeoff','繼續冒險','',false,'btn pri')}</div>`;P='offline';$('ov').hidden=false}
 if(r){$('dt').textContent='離線期間的收穫';$('db').innerHTML=offlineHTML(r.off,r.q);P='offline';$('ov').hidden=false}
 if(P==='offline')winShown();
 last=performance.now();if(!timer)timer=setInterval(tick,100);render();save();
}
function drawChips(){
 const fu=logFull(),tp=logTop(),my=filter==='my',op=fu&&my&&!$('logc').hidden;if(!fu||!my)$('logc').hidden=true;
 $('lgm').innerHTML=[[0,'簡潔'],[1,'詳細']].map(([v,t])=>`<button type="button" class="keep" data-lm="${v}" aria-pressed="${!!v===fu}">${t}</button>`).join('');$('filters').hidden=!fu;
 if($('lgd'))$('lgd').innerHTML=[[0,'舊→新'],[1,'新→舊']].map(([v,t])=>`<button type="button" class="keep" data-ld="${v}" aria-pressed="${!!v===tp}" title="${v?'新訊息在最上面（由上而下）':'新訊息在最下面（由下而上）'}">${t}</button>`).join('');
 $('filters').innerHTML=[['all','全部'],...LOG_C].map(([k,n])=>`<button class="chip" data-f="${k}" aria-pressed="${filter===k}">${n}</button>`).join('')+`<button class="chip" data-f="my" aria-pressed="${my}" aria-expanded="${op}" aria-controls="logc">自訂 ${op?'▴':'▾'}</button>`;
 if(!fu)$('log').dataset.e='打倒魔物後，會在這裡一隻寫一筆。';else{ const all=filter==='all'||my&&!LOG_CM.some(([k])=>logOff()[k]);$('log').dataset.e=my&&LOG_CM.every(([k])=>logOff()[k])?'沒有勾選任何類別。按「自訂」勾選想看的訊息。':all?'':'這幾類目前還沒有新訊息。';}
 if($('spd'))$('spd').innerHTML=[1,5,20].map(n=>`<button class="chip" data-v="${n}" aria-pressed="${S.speed===n}">×${n}</button>`).join(' ');
}
function showCreate(){
 $('cgen').innerHTML=Object.keys(SEX).map(g=>`<label class="cc"><input type="radio" name="gen" value="${g}" ${draft.g===g?'checked':''}>${SEX[g]}性</label>`).join('');drawCls();
 $('cname').value=draft.name;$('create').hidden=false;$('who').textContent='建立角色後開始冒險';
}
function drawCls(){
 $('ccls').innerHTML=Object.entries(CLS).map(([k,c])=>`<label class="cc"><input type="radio" name="cls" value="${k}" ${draft.cls===k?'checked':''}><span>${heroPic(k,draft.g,false,null,false)}</span><span><b>${c.n}</b><small>${c.d}<br>特性「${TRAIT[k].n}」：${TRAIT[k].d}<br>二轉派系：${Object.values(c.routes).map(r=>r.n).join('／')}。</small></span></label>`).join('');
}

/* ---------- 事件 ---------- */
$('cf').addEventListener('submit',e=>{e.preventDefault();const name=$('cname').value.trim().slice(0,12);if(!name)return;
 const cls=($('cf').querySelector('input[name=cls]:checked')||{}).value||'sw',g=($('cf').querySelector('input[name=gen]:checked')||{}).value||'f';newChar(name,cls,g);draft={name:'',cls:'sw',g:'f'};$('create').hidden=true;init(true)});
$('cf').addEventListener('input',()=>{draft.name=$('cname').value;const r=$('cf').querySelector('input[name=cls]:checked');if(r)draft.cls=r.value;
 const gr=$('cf').querySelector('input[name=gen]:checked');if(gr&&gr.value!==draft.g){draft.g=gr.value;drawCls()}});
let holdT=null;const holdStop=()=>{clearTimeout(holdT);clearInterval(holdT);holdT=null};
document.addEventListener('pointerdown',e=>{const b=e.target.closest('button[data-hold]');if(!b||!S||b.disabled)return;const a=b.dataset.a,k=b.dataset.k;
 holdStop();holdT=setTimeout(()=>{holdT=setInterval(()=>{if(inMc(()=>pLeft()<sCost(pv(k))||pv(k)>=99)){holdStop();return}act(a,k,1)},90)},380)});
['pointerup','pointercancel','blur'].forEach(t=>window.addEventListener(t,holdStop));
document.addEventListener('contextmenu',e=>{if(e.target.closest('button[data-hold]'))e.preventDefault()});
document.addEventListener('change',e=>{const t=e.target;if(t.matches&&t.matches('select[data-a="isort"]')&&S){invSort=t.value;if(PANELS[P])$('db').innerHTML=PANELS[P]()}
 else if(t.matches&&t.matches('select[data-if]')&&S&&(P==='inv'||P==='stor')){const k=invF+'.'+t.dataset.if;if(t.value)IFV[k]=t.value;else delete IFV[k];if(invSel&&!invPass(invSel.k))invSel=null;paint('ifilt')}});
document.addEventListener('click',e=>{
 const th=e.target.closest('[data-theme-tog]');if(th){applyTheme(curTheme()==='dark'?'light':'dark');if(P==='sys')$('db').innerHTML=PANELS.sys();return}
 if(e.target.closest('#railTog')){applyRail(!document.body.classList.contains('rail-wide'));if(P==='sys')$('db').innerHTML=PANELS.sys();return}
 const dp=e.target.closest('[data-drop]');if(dp&&S){openDropPop(dp.dataset.drop);return}
 const hvTab=e.target.closest('[data-hvtab]');if(hvTab){const k=hvTab.dataset.hvtab;document.querySelectorAll('[data-hvtab]').forEach(b=>{const on=b.dataset.hvtab===k;b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-selected',String(on))});$('hvPaneLoot').hidden=k!=='loot';$('stWin').hidden=k!=='stat';if(k==='stat'&&S){VIS.stWin=true;renderStat.t=0;renderStat()}return}
 const p=e.target.closest('[data-p]');if(p&&S){if(p.dataset.p==='map')huntOpen(p.dataset.mv||'pick');const ru=p.dataset.rule,td=p.dataset.tidy;if(ru){setTab='combat';auSel='sk:'+ru}if(p.dataset.st)setTab=p.dataset.st;if(td){setTab='supply';openD.add('au_tidy')}openP(p.dataset.p,{mt:p.dataset.mt});$('db').scrollTop=0;if(ru&&$('rule-'+ru)){const e=$('rule-'+ru),b=$('db');b.scrollTop+=e.getBoundingClientRect().top-b.getBoundingClientRect().top-64}else if(td&&$('auTidyFold')){const e=$('auTidyFold'),b=$('db');b.scrollTop+=e.getBoundingClientRect().top-b.getBoundingClientRect().top-24}return}
 const lm=e.target.closest('[data-lm]');if(lm){if(!S)return;S.ui.logFull=lm.dataset.lm==='1';drawChips();redrawLog();$('lgm').querySelector('[aria-pressed=true]').focus({preventScroll:true});return}
 const ld=e.target.closest('[data-ld]');if(ld){if(!S)return;S.ui.logTop=ld.dataset.ld==='1';drawChips();redrawLog();if(P==='sys')$('db').innerHTML=PANELS.sys();save();return}
 const f=e.target.closest('[data-f]');if(f){const k=f.dataset.f,c=$('logc');
  // 「自訂」：還沒勾過時按下就打開勾選欄，勾過之後先切過來，再按一次才打開或收起；勾選欄借用手記自己的高度，下面的東西不會被推動
  if(k==='my'){c.hidden=filter==='my'?!c.hidden:!!(S&&S.ui.logOff);if(!c.hidden)c.innerHTML=LOG_CM.map(([k,n])=>`<label><input type="checkbox" data-lc="${k}" ${logOff()[k]?'':'checked'}>${n}</label>`).join('')}
  if(k!==filter){filter=k;if(S)S.ui.logMy=k==='my';drawChips();redrawLog()}else{drawChips();if($('auto').checked)$('log').scrollTop=logTop()?0:$('log').scrollHeight}
  $('filters').querySelector(`[data-f="${k}"]`).focus({preventScroll:true});return}
 const v=e.target.closest('[data-v]');if(v&&S){S.speed=+v.dataset.v;drawChips();if(P==='set'||P==='sys')$('db').innerHTML=PANELS[P]();return}
 const wg=e.target.closest('g[data-a]');if(wg&&S){act(wg.dataset.a,wg.dataset.k);return}
 const b=e.target.closest('button[data-a]');if(b&&S)act(b.dataset.a,b.dataset.k,+b.dataset.n||b.dataset.m,b);
});
$('ov').addEventListener('change',e=>{const t=e.target;if(!S)return;
 if(t.dataset.a==='lkreg'){lkReg=t.value;if($('lkBody'))$('lkBody').innerHTML=lookupBodyHTML();return}
 if(t.dataset.a==='lksrc'){lkSrc=t.value;if($('lkBody'))$('lkBody').innerHTML=lookupBodyHTML();return}
 if(t.dataset.a==='lkcls'||t.dataset.a==='lkslot'||t.dataset.a==='lklv'){
  if(t.dataset.a==='lkcls')lkCls=t.value;else if(t.dataset.a==='lkslot')lkSlot=t.value;else lkLv=t.value;
  const lb=t.closest('label');if(lb)lb.classList.toggle('on',!!t.value);
  if($('lkEqClr'))$('lkEqClr').hidden=!(lkCls||lkSlot||lkLv);
  if($('lkBody'))$('lkBody').innerHTML=lookupBodyHTML();return}
 if(t.dataset.a==='lkselopt'){if(ITEMS[t.value])lkSel=t.value;if($('lkBody'))$('lkBody').innerHTML=lookupBodyHTML();return}
 if(t.dataset.a==='lksetopt'){if(SETS[+t.value])lkSetSel=+t.value;if($('lkBody'))$('lkBody').innerHTML=lookupBodyHTML();return}
 if(t.dataset.a==='smeqcls'||t.dataset.a==='smeqslot'||t.dataset.a==='smeqlv'){
  if(t.dataset.a==='smeqcls')smEqCls=t.value;else if(t.dataset.a==='smeqslot')smEqSlot=t.value;else smEqLv=t.value;
  if(P==='smith')$('db').innerHTML=PANELS.smith();return}
 if(t.dataset.a==='pQuick'){if(t.value!==''){inMc(()=>auAct('pUse',t.value));$('db').innerHTML=PANELS.set();render()}return}
 if(t.dataset.a==='salvq'){salvArm='';const q=+t.dataset.k;if(t.checked)salvQ.add(q);else salvQ.delete(q);$('db').innerHTML=PANELS.smith();return}
 if(t.dataset.a==='smconly'){smCraftOnly=t.checked;$('db').innerHTML=PANELS.smith();return}
 if(t.dataset.a==='ptname'){S.ptName=t.value.trim().slice(0,16)||`${S.name}的隊伍`;t.value=S.ptName;render();return}
 if(t.dataset.a==='ptexp'){S.ptset.exp=t.value==='each'?'each':'even';log('party',`經驗分配改為「${S.ptset.exp==='each'?'各自取得':'均分'}」。`);$('db').innerHTML=PANELS[P]();render();return}
 if(t.dataset.mh){mhIn(t);t.value=t.dataset.mh==='lv'?mcH.lv:mcH.name;return}   // 這裡不重畫：否則打完字直接按「簽約雇用」會按空
 if(t.dataset.mcn){const c=mcById(t.dataset.mcn);if(c){c.name=t.value.trim().slice(0,8)||c.name;t.value=c.name;render()}return}
 if(t.dataset.au){const id=t.id;inMc(()=>auSet(t.dataset.au,t.type==='checkbox'?t.checked:t.value));if(P==='set'||P==='map'||P==='party'){$('db').innerHTML=PANELS[P]();const e=id&&$(id);if(e)e.focus({preventScroll:true})}}
 else if(t.dataset.a==='bNm')act('bNm',t.dataset.k,0,t);
 else if(t.dataset.a==='wl')act('wl',t.dataset.k,t.dataset.m,t);
 else if(t.dataset.a==='ikeep'){const id=t.id;act('ikeep',t.dataset.k,0,t);const e=$(id);if(e)e.focus({preventScroll:true})}
 else if(t.dataset.a==='useit')act('useit',t.dataset.k,0,t);
 else if(t.dataset.a==='autoB'){S.set.autoB[t.dataset.k]=t.checked;const lb=t.closest('label');if(lb)lb.classList.toggle('off',!t.checked)}
 else if(t.dataset.s&&mcView()){const k=t.dataset.s;inMc(()=>{S.set[k]=t.type==='checkbox'?t.checked:clamp(+t.value||0,0,+t.max);S.set=cleanSet(S.set)});if(k==='agEquip')mcEquip();if(t.type==='checkbox'){const id=t.id;$('db').innerHTML=PANELS[P]();const e=$(id);if(e)e.focus({preventScroll:true})}}
 else if(t.dataset.s){const k=t.dataset.s;S.set[k]=t.type==='checkbox'?t.checked:clamp(+t.value||0,0,+t.max);S.set=cleanSet(S.set);S.curP=null;
  // 打開詞條篩選時，原本「一律保留」的品質改成交給篩選；關掉時精工以上改回保留，免得被等級規則賣掉
  if(k==='afOn'){const u=S.set.rules;if(t.checked){if(u.q2==='keep')u.q2='auto';for(const q of['q3','q4'])if(u[q]==='keep')u[q]='stor'}else for(const q of['q2','q3','q4'])if(u[q]==='auto')u[q]='keep'}
  if(t.type!=='checkbox')t.value=S.set[k];auGrow();if(P==='set'){const id=t.id;$('db').innerHTML=PANELS.set();const e=$(id);if(e)e.focus({preventScroll:true})}}});
$('ov').addEventListener('toggle',e=>{if(e.target.matches&&e.target.matches('.mtop'))matOpen=e.target.open;const k=e.target.dataset&&e.target.dataset.dk;if(k&&e.target.isConnected)e.target.open?openD.add(k):openD.delete(k)},true);
$('ov').addEventListener('input',e=>{const t=e.target;if(S&&t.id==='lkQ'){lkQ=t.value;if($('lkBody'))$('lkBody').innerHTML=lookupBodyHTML();return}if(S&&t.dataset.mh){mhIn(t,true);return}if(S&&t.type==='range'&&t.dataset.s){inMc(()=>{S.set[t.dataset.s]=+t.value});const o=t.nextElementSibling;if(o)o.textContent=t.value+'%'}});
$('ov').addEventListener('click',e=>{if(e.target.closest('#dx'))closeP();else if(e.target.closest('#dbk'))navBack()});
if($('dpx'))$('dpx').addEventListener('click',closeDropPop);
if($('dropPop')){let dpDn=false;$('dropPop').addEventListener('pointerdown',e=>{dpDn=e.target.id==='dropPop'&&e.pointerType==='mouse'});$('dropPop').addEventListener('click',e=>{if(e.target.id==='dropPop'&&dpDn)closeDropPop();dpDn=false})}
$('mapbtn').addEventListener('click',e=>{if(!S||!A.W)return;const r=e.currentTarget.getBoundingClientRect();if(!e.clientX&&!e.clientY)return;onMapClick(F((e.clientX-r.left+camX)/CP),F((e.clientY-r.top+camY)/CP));render()});
$('mapbtn').addEventListener('keydown',e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d||!S)return;e.preventDefault();onMapClick(S.px+d[0],S.py+d[1]);render()});
$('minibtn').addEventListener('click',e=>{if(!S||!A.W)return;const r=e.currentTarget.getBoundingClientRect();onMapClick(F((e.clientX-r.left)/r.width*A.W.w),F((e.clientY-r.top)/r.height*A.W.h));render()});
if($('mapTog'))$('mapTog').addEventListener('click',()=>{if(S){S.ui.mapOpen=!S.ui.mapOpen;render()}});
$('miniBig').addEventListener('click',()=>{if(S){S.ui.big=!S.ui.big;render()}});
$('miniClose').addEventListener('click',()=>{if(S){S.ui.mini=false;render();$('miniOpen').focus()}});
$('miniOpen').addEventListener('click',()=>{if(S){S.ui.mini=true;render()}});
$('ptl').addEventListener('click',e=>{const b=e.target.closest('[data-portal]');if(!b||!S)return;const p=A.W.portals[+b.dataset.portal];if(p){onMapClick(p.x,p.y);render()}});
// 點視窗外面關閉：只限滑鼠，而且要在外面按下、在外面放開；觸控很容易誤觸，只能按「關閉」
let ovDn=false;$('ov').addEventListener('pointerdown',e=>{ovDn=e.target.id==='ov'&&e.pointerType==='mouse'});
$('ov').addEventListener('click',e=>{if(e.target.id==='ov'&&ovDn)closeP();ovDn=false});
// 視窗內容重畫時，左右滑動的分頁列與世界地圖留在原位；換了分頁而且被切到邊緣時才移動到看得見
let dbInit;{let on=0;const HX={},HP={},SEL='.whob,.ctabs,.wmap';dbInit=db=>{const each=f=>{const n={};db.querySelectorAll(SEL).forEach(t=>{const c=t.classList[0],k=P+'|'+c+'|'+(n[c]=(n[c]||0)+1);f(t,k)})};
 db.addEventListener('scroll',e=>{const s=e.target;if(s!==db&&s.matches&&s.matches(SEL))each((t,k)=>{if(t===s)HX[k]=t.scrollLeft})},true);
 new MutationObserver(()=>{if(!P||!WNA||!WNA.el.contains(db))return;const fresh=on!==openN;on=openN;each((t,k)=>{if(t.scrollWidth<=t.clientWidth)return;if(HX[k])t.scrollLeft=HX[k];
  const a=t.querySelector('[aria-pressed=true]'),id=a?(a.dataset.m||a.dataset.k):'';if(!a||!fresh&&HP[k]===id)return;HP[k]=id;
  const b=t.getBoundingClientRect(),r=a.getBoundingClientRect(),gap=36;if(r.left<b.left)t.scrollLeft-=b.left-r.left+gap;else if(r.right>b.right)t.scrollLeft+=r.right-b.right+gap;HX[k]=t.scrollLeft})}).observe(db,{childList:true})};dbInit($('db'))}
// 視窗開著時，手指滑在不能捲動的地方（標題、空白處、底部選單、提示卡片），不要讓背後的主畫面跟著捲
{let tx=0,ty=0;const canPan=(t,h)=>{for(let e=t;e&&e.nodeType===1&&e!==document.body;e=e.parentElement){const c=getComputedStyle(e);if(h?e.scrollWidth>e.clientWidth&&/auto|scroll/.test(c.overflowX):e.scrollHeight>e.clientHeight&&/auto|scroll/.test(c.overflowY))return true}return false};
 for(const el of[$('ov'),$('create'),$('toasts'),document.querySelector('nav.menu')]){if(!el)continue;
  el.addEventListener('touchstart',e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
  el.addEventListener('touchmove',e=>{if($('ov').hidden&&$('create').hidden||e.touches.length>1||!e.cancelable||e.target.type==='range')return;
   const dx=Math.abs(e.touches[0].clientX-tx),dy=Math.abs(e.touches[0].clientY-ty);if(!canPan(e.target,dx>dy))e.preventDefault()},{passive:false})}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('dropPop')&&!$('dropPop').hidden)closeDropPop();else if(!$('ov').hidden)CMP?cmpClose():closeP()}});
$('run').addEventListener('click',()=>{if(!S)return;S.running?stopRun():startRun();render()});
$('logc').addEventListener('change',e=>{const k=e.target.dataset.lc;if(!k||!S)return;S.ui.logOff={...logOff(),[k]:!e.target.checked};drawChips();redrawLog()});
$('resetHv').addEventListener('click',()=>{if(!S)return;S.run=newRun();S.st=newSt();renderHarv.t=0;renderStat.t=0;render()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();else if(timer&&!tabOff)tick()});
addEventListener('pagehide',()=>save());

const hot=window.claude?.hot;
hot?.snapshot(()=>({S,draft}));
function start(data){
 if(window.__SIM)return simBoot();
 if(window.__CHECK)return checkBoot();
 let s=data&&data.S;if(data&&data.draft)draft=data.draft;
 if(!s){try{s=JSON.parse(localStorage.getItem(KEY))}catch(e){s=null}}
 if(s&&s.v>SAVE_V){try{localStorage.setItem(KEY+'-bak-newer',JSON.stringify(s))}catch(e){}showCreate();$('who').textContent='這份存檔來自較新版本的遊戲（已另外備份），請更新遊戲後再開'}
 else if(s&&s.v>=1&&s.name&&s.cls){S=upgradeSave(s);init(false)}else showCreate();
}
hot?.ready?hot.ready(start):start(hot?.data??{});

