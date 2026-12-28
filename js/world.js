/* ---------- 世界：地區、城市與地圖相連 ----------
 每個地區是一個獨立的資料檔（js/region1.js、region2.js…），用 addRegion() 把城市、地圖、魔物、物品和地圖外觀登記進來。
 補充包只要新增一個地區檔，並在 index.html 的地區檔後面多加一行 <script>，就會出現在遊戲裡。
 地區檔欄位：
   id / n / d        地區代號、名稱、說明
   lv:[lo,hi]        建議等級（只是建議，任何等級都能前往）
   city              地區主城的地圖代號
   shop:[...]        主城市集的特產（基本藥水與裝備每座城都有）
   maps / mons / items / theme   地圖、魔物、物品、地圖外觀
   sets:[...]        首領套裝（格式同 gear.js 的 SETS）
 地圖欄位 scene 指定城鎮卡片的遠景圖樣（meadow、forest、mine、ash、canyon、ruins、marsh、storm、dusk、sea、dune、mast）
 地圖欄位 xp 是經驗倍率（用模擬器校正同等級段的獵場時使用，沒寫就是 1）；link:[...] 是相連的地圖，第一個是往回走的方向；wx / wy 是世界地圖上的位置（寬 100、高 56）。 */
const REGIONS={},RTHEME={},REG_DUP=[],RSETS=[];
function addRegion(r){
 // 代號重複會蓋掉別的地區的資料，記下來讓 tools/validate.mjs 報錯
 for(const[k,o]of[['maps',MAPS],['mons',MON],['items',ITEMS]])for(const id in r[k]||{})if(o[id])REG_DUP.push(`${r.id}.${k}.${id}`);if(REGIONS[r.id])REG_DUP.push('region '+r.id);
 Object.assign(ITEMS,r.items||{});Object.assign(MON,r.mons||{});Object.assign(RTHEME,r.theme||{});
 for(const id in r.maps||{})MAPS[id]={...r.maps[id],reg:r.id};
 for(const s of r.sets||[])RSETS.push(s);
 REGIONS[r.id]={id:r.id,n:r.n,lv:r.lv||[1,99],city:r.city,d:r.d||'',shop:r.shop||[]};
}
const CITY=id=>!!(MAPS[id]&&MAPS[id].town&&!MAPS[id].tower);
const inCity=()=>CITY(S.map);
const regOf=id=>MAPS[id]&&MAPS[id].reg;
const cityOf=id=>{const r=REGIONS[regOf(id)];return r&&r.city||'town'};
const mkName=id=>(MAPS[id]&&MAPS[id].mk)||'市集';
// 相連關係是雙向的：A 的 link 有 B，B 就自動連到 A（排在 B 自己列的後面）
let LINKS=null;
function linksOf(id){
 if(!LINKS){LINKS={};const add=(a,b)=>{const l=LINKS[a]||(LINKS[a]=[]);if(!l.includes(b))l.push(b)};
  for(const a in MAPS)for(const b of MAPS[a].link||[])if(MAPS[b])add(a,b);
  for(const a in MAPS)for(const b of MAPS[a].link||[])if(MAPS[b])add(b,a)}
 return LINKS[id]||[]}
// 兩張地圖之間的最短路線（含起點與終點）
function route(a,b){if(a===b)return[a];const prev={[a]:a},q=[a];
 while(q.length){const x=q.shift();for(const y of linksOf(x)){if(y in prev)continue;prev[y]=x;if(y===b){const p=[b];let k=b;while(k!==a){k=prev[k];p.unshift(k)}return p}q.push(y)}}
 return null}
// 回城：回到目前所在地區的主城；從試煉塔出來時，回最後待過的城市
const retCity=()=>MAPS[S.map]&&MAPS[S.map].tower?CITY(S.home)?S.home:'town':cityOf(S.map);
// 補給：回到獵場所屬地區的主城（離獵場最近）
const svcCity=()=>cityOf(S.hunt||S.map);
const regMaps=rid=>Object.keys(MAPS).filter(id=>regOf(id)===rid&&!MAPS[id].town);
