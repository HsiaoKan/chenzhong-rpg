/* ---------- 資料檢查：打開 index.html?check 會列出地區、地圖、魔物與物品資料的錯誤 ----------
 新增地區檔或補充包之後先跑一次，「錯誤」要全部修掉；「提醒」是可能不小心的設定，確認沒問題就可以留著。 */
if(/[?&]check\b/.test(location.search))window.__CHECK=1;
const MON_SH=['beast','blob','bug','fly','golem','mush','crab','fish','serpent','plant','ghost','human'];   // 魔物體型模板（view.js 的 drawMon 能畫的種類）
function validateData(){
 const err=[],warn=[],E=m=>err.push(m),W=m=>warn.push(m),has=k=>!!ITEMS[bid(k)];
 for(const d of REG_DUP)E(`代號重複（後登記的會蓋掉先登記的）：${d}`);
 // 地區
 for(const r of Object.values(REGIONS)){const c=MAPS[r.city];
  if(!c)E(`地區 ${r.id}：主城 ${r.city} 不存在`);else if(!CITY(r.city))E(`地區 ${r.id}：主城 ${r.city} 沒有標成城市（town:1）`);else if(c.reg!==r.id)E(`地區 ${r.id}：主城 ${r.city} 登記在別的地區（${c.reg}）`);
  for(const k of r.shop){if(!ITEMS[k])E(`地區 ${r.id}：市集特產 ${k} 不存在`);else if(!ITEMS[k].buy)E(`地區 ${r.id}：市集特產 ${k} 沒有售價 buy`)}
  if(!regMaps(r.id).length)W(`地區 ${r.id}（${r.n}）還沒有獵場`)}
 // 地圖
 const mapNames={},used=new Set();
 for(const id in MAPS){const m=MAPS[id];if(m.tower)continue;const tag=`地圖 ${id}（${m.n}）`;
  if(mapNames[m.n])E(`${tag}：名稱和 ${mapNames[m.n]} 重複`);mapNames[m.n]=id;
  if(!m.reg||!REGIONS[m.reg])E(`${tag}：沒有登記在任何地區`);
  if(m.wx==null||m.wy==null)E(`${tag}：缺少世界地圖位置 wx / wy`);else if(m.wx<2||m.wy<4||m.wy>50)W(`${tag}：世界地圖位置 (${m.wx}, ${m.wy}) 太靠邊，可能被切掉`);
  for(const l of m.link||[])if(!MAPS[l])E(`${tag}：相連的地圖 ${l} 不存在`);
  if(linksOf(id).length>4)E(`${tag}：相連的地圖超過 4 張（每張地圖最多 4 個出口）`);
  if(m.el&&!ELS.includes(m.el))E(`${tag}：主要屬性 ${m.el} 不在 ${ELS.join('')} 裡`);
  if(m.town){if(m.m.length)E(`${tag}：城市不應該有魔物`);continue}
  if(!THEME[id]||THEME[id].seed==null)E(`${tag}：缺少地圖外觀 theme（要有 seed）`);
  if(m.xp!=null&&!(m.xp>=.5&&m.xp<=2))E(`${tag}：經驗倍率 xp ${m.xp} 超出 0.5–2`);
  if(m.ft&&!FT[m.ft])E(`${tag}：獵場特色 ${m.ft} 不存在`);
  const[lo,hi]=mRange(id);if(!(lo>=1&&hi>=lo))E(`${tag}：等級範圍 r「${m.r}」看不懂`);if(m.lo!==lo)W(`${tag}：lo（${m.lo}）和等級範圍 r 的下限（${lo}）不一致`);
  if(!m.m.length)E(`${tag}：沒有魔物`);
  for(const mid of m.m){used.add(mid);const T=MON[mid];if(!T){E(`${tag}：魔物 ${mid} 不存在`);continue}
   if(T.boss)E(`${tag}：首領 ${mid} 不能放在一般魔物清單`);if(T.lv<lo-6||T.lv>hi+6)W(`${tag}：${T.n} Lv ${T.lv} 和地圖等級 ${lo}–${hi} 差太多`)}
  if(m.boss){used.add(m.boss);const B=MON[m.boss];if(!B)E(`${tag}：首領 ${m.boss} 不存在`);else if(!B.boss)E(`${tag}：首領 ${m.boss} 沒有 boss:1`);else if(!B.sk)W(`${tag}：首領 ${B.n} 沒有招式名稱 sk`)}
  else W(`${tag}：沒有首領`)}
 // 連通：所有地圖都要能從晨鐘城走到
 {const seen=new Set(['town']),q=['town'];while(q.length){const x=q.shift();for(const y of linksOf(x))if(!seen.has(y)){seen.add(y);q.push(y)}}
  for(const id in MAPS)if(!MAPS[id].tower&&!seen.has(id))E(`地圖 ${id}（${MAPS[id].n}）：從晨鐘城走不到（檢查 link）`)}
 // 魔物
 const monNames={};
 for(const id in MON){const T=MON[id],tag=`魔物 ${id}（${T.n}）`;
  if(monNames[T.n])E(`${tag}：名稱和 ${monNames[T.n]} 重複`);monNames[T.n]=id;
  if(!(T.lv>=1))E(`${tag}：等級 lv 不正確`);
  if(T.el&&T.el!=='無'&&!ELS.includes(T.el))E(`${tag}：屬性 ${T.el} 不正確`);
  if(!MON_SH.includes(T.sh))E(`${tag}：體型 sh「${T.sh}」沒有對應的模板（${MON_SH.join('、')}）`);
  for(const[k,r]of T.d||[]){if(!has(k))E(`${tag}：掉落物 ${k} 不存在`);else if(!(r>0&&r<=1))E(`${tag}：掉落物 ${k} 的機率 ${r} 不正確`)}
  if(!used.has(id))W(`${tag}：沒有出現在任何地圖`)}
 // 首領套裝
 for(const st of SETS){for(const k of st.items)if(!ITEMS[k])E(`套裝「${st.n}」：物品 ${k} 不存在`);else if(ITEMS[k].t!=='eq')E(`套裝「${st.n}」：${k} 不是裝備`);if(st.boss&&!MON[st.boss])E(`套裝「${st.n}」：首領 ${st.boss} 不存在`)}
 for(const id in MAPS){const m=MAPS[id];if(m.scene&&!['meadow','forest','mine','ash','canyon','ruins','marsh','storm','dusk','sea','dune','mast'].includes(m.scene))W(`地圖 ${id}：遠景 scene「${m.scene}」沒有對應的圖樣`)}
 // 卡片
 {const per={};for(const id in MON){const c=ITEMS['c_'+id];if(!c){E(`魔物 ${id}：沒有卡片`);continue}if(!CSLOT.includes(c.cs))E(`卡片 c_${id}：部位 ${c.cs} 不正確`);per[c.cs]=(per[c.cs]||0)+1;
  for(const k in CARD_FX[id])if(!FXL[k])E(`卡片 c_${id}：效果 ${k} 沒有顯示名稱`);if(!Object.keys(CARD_FX[id]).length)E(`卡片 c_${id}：沒有效果`)}
  for(const s of CSLOT)if(!per[s])W(`沒有任何${CSN[s]}卡片`)}
 // 技能前置樹檢查
 for(const id in SK){const sk=SK[id];if(!SKG[id])W(`技能 ${id}（${sk.n}）：缺少向量圖示 SKG`);
  for(const k in sk.pre||{}){if(!SK[k])E(`技能 ${id}（${sk.n}）：前置技能 ${k} 不存在`);else if(SK[k].c!==sk.c||(sk.adv&&SK[k].adv&&SK[k].r!==sk.r))E(`技能 ${id}（${sk.n}）：前置 ${k} 不屬同職業/派系`)}
  for(const[k]of sk.preAny||[])if(!SK[k])E(`技能 ${id}（${sk.n}）：前置技能 ${k} 不存在`);
  const seen=new Set([id]),stk=[...Object.keys(sk.pre||{}),...(sk.preAny||[]).map(x=>x[0])];
  while(stk.length){const q=stk.pop();if(q===id){E(`技能 ${id}（${sk.n}）：前置循環`);break}if(!seen.has(q)&&SK[q]){seen.add(q);stk.push(...Object.keys(SK[q].pre||{}),...(SK[q].preAny||[]).map(x=>x[0]))}}}
 for(const c in BASE_SK)for(const[k]of BASE_SK[c])if(!SK[k]||SK[k].c!==c||SK[k].adv)E(`BASE_SK.${c}：技能 ${k} 不正確`);
 for(const c in ROUTE_SK)for(const r in ROUTE_SK[c])for(const[k]of ROUTE_SK[c][r])if(!SK[k]||SK[k].c!==c||(SK[k].adv&&SK[k].r!==r))E(`ROUTE_SK.${c}.${r}：技能 ${k} 不正確`);
 // 物品
 for(const k in ITEMS){const it=ITEMS[k];if(!it.n)E(`物品 ${k}：沒有名稱`);if(it.price==null)W(`物品 ${k}（${it.n}）：沒有賣價 price`);
  if(it.t==='eq'&&!it.slot)E(`物品 ${k}（${it.n}）：裝備沒有部位 slot`)}
 return{err,warn,n:{reg:Object.keys(REGIONS).length,map:Object.keys(MAPS).filter(i=>!MAPS[i].town).length,city:Object.keys(MAPS).filter(CITY).length,mon:Object.keys(MON).length,item:Object.keys(ITEMS).length}}}
function checkBoot(){const r=validateData(),li=a=>a.map(x=>`<li>${esc(x)}</li>`).join('');
 document.body.innerHTML=`<main style="max-width:860px;margin:24px auto;padding:0 16px;font-family:inherit;line-height:1.7">
  <h1>晨鐘掛機錄・資料檢查</h1><p>版本 ${GAME_VER}・存檔第 ${SAVE_V} 版・等級上限 ${LV_CAP}<br>地區 ${r.n.reg}・城市 ${r.n.city}・獵場 ${r.n.map}・魔物 ${r.n.mon}・物品 ${r.n.item}</p>
  <h2 style="color:${r.err.length?'#b3412e':'#3d6b3a'}">錯誤 ${r.err.length} 項</h2>${r.err.length?`<ul>${li(r.err)}</ul>`:'<p>沒有錯誤。</p>'}
  <h2>提醒 ${r.warn.length} 項</h2>${r.warn.length?`<ul>${li(r.warn)}</ul>`:'<p>沒有提醒。</p>'}</main>`}
