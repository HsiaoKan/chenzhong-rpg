/* ---------- 獵場面板：選獵場、要打哪些魔物、找怪方式都在這裡 ---------- */
// mapV：手機上目前看的是哪一頁（pick 選獵場、tune 這張獵場怎麼打）；電腦上兩邊並排。openD：展開中的摺疊區塊
let mapV='pick',mapDropSel=null;
const openD=new Set();
const dk=k=>`data-dk="${k}"${openD.has(k)?' open':''}`;
const huntId=()=>MAPS[S.hunt]&&!MAPS[S.hunt].town?S.hunt:regMaps('r1')[0];
// 適合我：打得過的獵場照練功效率排（推薦給職業的加一成，效率不到最好的四成就不列）；等級到了但還打不過的放最後面
function fitMaps(){const a=[],late=[];
 for(const id in MAPS){if(MAPS[id].town)continue;const n=mDiff(id).n;if(n==='還太早')late.push([id,mapRisk(id).r]);else if(n!=='危險')a.push([id,mEff(id)*(mRec(id)?1.1:1)])}
 a.sort((x,y)=>y[1]-x[1]);late.sort((x,y)=>x[1]-y[1]);const top=a.length?a[0][1]:0;
 return[...a.filter(x=>x[1]>=top*.4).slice(0,8),...late].map(x=>x[0])}
// 還有屬性點或技能點沒用，又沒開自動配：提醒一聲，按一下就照職業配好
const ptsLeft=()=>[S.set.agStat==='off'&&Object.keys(STN).some(k=>S.stats[k]<99&&sCost(S.stats[k])<=S.pts)?S.pts:0,S.set.agSkill==='off'&&S.skp>0&&skNextPick(S,null)?S.skp:0];
function ptsBar(){const[a,b]=ptsLeft();if(!a&&!b)return'';return`<div class="offup ptsb"><span><b>▲ 還有 ${[a?`${a} 點屬性`:'',b?`${b} 點技能`:''].filter(Boolean).join('、')}沒分配</b><br><small>配完會變強很多。也可以一鍵照「${S.adv?rName(S.cls,S.route):CLS[S.cls].n}」的建議配，之後升級也會自動配。</small></span>${B('ptsauto','照職業自動配','',false,'btn sm pri')}</div>`}
const bossMode=()=>!S.set.fightBoss?'no':S.set.bossParty?'pt':'all';
const BOSS_M={all:'一律迎戰',pt:'3 人以上才打',no:'不打'};
const seg3=(a,k,v,opts)=>`<span class="seg h3" role="group">${opts.map(([m,t,c])=>`<button type="button" class="${c||'keep'}" data-a="${a}" data-k="${k}" data-m="${m}" aria-pressed="${v===m}">${t}</button>`).join('')}</span>`;
const TGT_IC={near:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>',exp:'<path d="M5 14l7-8 7 8M5 20l7-8 7 8"/>',elite:'<path d="M4 18h16M4 18L3 8l5 4 4-7 4 7 5-4-1 10"/>',el:'<path d="M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11z"/>',dense:'<circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><circle cx="12" cy="17" r="3"/>',easy:'<path d="M5 12.500l4.500 4.500L19 7"/>'};
const TGT_FT={swarm:'dense',elite:'elite'};   // 獵場特色適合的找怪方式
// 一句話說明目前在某張獵場會怎麼找怪
function huntSum(id){const s=S.set,M=MAPS[id],off=S.wl[id]||[],pri=M.m.filter(m=>s.pri[m]&&!off.includes(m)),skip=[...M.m.filter(m=>off.includes(m)).map(m=>MON[m].n),...(s.noElite?['菁英怪']:[]),...(s.noVar?['屬性變種']:[])];
 if(M.m.every(m=>off.includes(m)))return'這張獵場的魔物全部設成不打，角色只會還手';
 return[`先打<b>${{near:'最近的',exp:'經驗高的',elite:'菁英',el:'剋屬性的',dense:'怪堆',easy:'好打的'}[s.tgt]}</b>`,pri.length?`優先找<b>${pri.map(m=>MON[m].n).join('、')}</b>`:'',skip.length?`跳過<b>${skip.join('、')}</b>`:'',{all:'會打首領',pt:'隊伍 3 人以上才打首領',no:'不打首領'}[bossMode()]].filter(Boolean).join('・')}
const rateTxt=id=>{const ms=S.mst[id];return ms&&ms.t>=60?`經驗 ${big(ms.b/ms.t*3600)} / 時・討伐 ${R(ms.k/ms.t*3600).toLocaleString()} / 時`:''};
const big=n=>n>=1e8?(n/1e8).toFixed(1)+' 億':n>=1e4?(n/1e4).toFixed(n>=1e6?0:1)+' 萬':R(n).toLocaleString();

function huntPanel(){
 const cur=huntId();if(!MAPS[mapSel]||MAPS[mapSel].town)mapSel=cur;if(mapReg!=='fit'&&!REGIONS[mapReg])mapReg='fit';
 const tabs=`<div class="hvt" role="tablist">${[['pick','選獵場'],['tune',`${MAPS[mapSel].n}怎麼打`]].map(([k,t])=>`<button type="button" role="tab" data-a="hv" data-k="${k}" aria-selected="${mapV===k}">${t}</button>`).join('')}</div>`;
 return`${tabs}<div class="mlay h" data-view="${mapV}"><nav class="mlist2" aria-label="選獵場">${huntPick(cur)}</nav><div class="mdet">${huntTune(mapSel)}</div></div>`}

const DROP_ORD={eq:0,use:1,buff:1,ref:1,mat:2,card:3};
function mapDropIds(id){
 const mp=MAPS[id],norm=[],boss=[],sn=new Set(),sb=new Set();
 for(const mid of mp.m)for(const[k]of MON[mid].d)if(ITEMS[k]&&!sn.has(k)){sn.add(k);norm.push(k)}
 if(mp.boss&&MON[mp.boss])for(const[k]of MON[mp.boss].d)if(ITEMS[k]&&!sb.has(k)){sb.add(k);boss.push(k)}
 const srt=(a,b)=>((ITEMS[b].uniq?1:0)-(ITEMS[a].uniq?1:0))||((ITEMS[b].rare?1:0)-(ITEMS[a].rare?1:0))||(DROP_ORD[ITEMS[a].t]??9)-(DROP_ORD[ITEMS[b].t]??9)||(ITEMS[b].lv||0)-(ITEMS[a].lv||0)||(ITEMS[b].price||0)-(ITEMS[a].price||0);
 return{norm:norm.sort(srt),boss:boss.sort(srt)};
}
const mapDropChip=k=>{const it=ITEMS[k];if(!it)return'';const ru=ruleOf(k).r,ov=!!S.irule[k],sel=mapDropSel===k,cl=it.uniq?' uniq':it.rare?' rare':'';
 return`<button type="button" class="dch dch-b${cl}${ov?' dch-ov':''}${sel?' sel':''}" data-a="mdsel" data-k="${k}" aria-pressed="${sel}" title="${it.n}：${it.uniq?'首領特有秘寶・':it.rare?'首領稀有材料・':''}點此調整回城處理（目前${RULE_N[ru]}${ov?'・已個別指定':''}）">${itIcon(k,20)}<span>${it.uniq?'✦ ':''}${it.n}</span><i class="${ru}">${{keep:'留',sell:'賣',stor:'存',salv:'拆'}[ru]}</i></button>`};
function mapDropCount(k,src){if(ITEMS[k].t!=='eq')return src[k]||0;let n=0;for(const x in src)if(bid(x)===k)n+=src[x];return n}
function mapDropInfo(k){
 const it=ITEMS[k];if(!it)return'';
 if(it.t==='mat')return`${it.rare?'首領稀有材料（可在鍛造坊王印兌換與打造終極秘寶）':CRAFT_MAT.has(k)?'可用於鍛造製作':'一般素材（可賣銀鐘幣）'}・單價 ${(it.price||0).toLocaleString()} 銀鐘幣`;
 if(it.t==='card')return`${CSN[it.cs]}卡片・${S.cards&&S.cards[it.mon]?'✓ 圖鑑已收錄':'尚未收錄圖鑑'}・${fxText(CARD_FX[it.mon])}`;
 if(it.t==='eq'){const si=SET_OF[k];return`${it.uniq?'✦ 首領特有秘寶・':''}${it.slot==='weapon'?(it.hd===2?'雙手武器':'單手武器'):SLOTT[it.slot]}・需求 Lv ${it.lv}・${it.cls?CLS[it.cls].n+'專用':'各職業通用'}${it.fx?`・${fxText(it.fx)}`:''}${si!=null?`・${SETS[si].n}套裝`:''}`}
 return`${itNote(k)||'實用道具'}・單價 ${(it.price||0).toLocaleString()} 銀鐘幣`;
}
function mapDropEditor(id,dr){
 if(!mapDropSel||(!dr.norm.includes(mapDropSel)&&!dr.boss.includes(mapDropSel)))return'';
 const k=mapDropSel,it=ITEMS[k],ru=ruleOf(k),cur=S.irule[k]||'auto';
 const opts=it.t==='card'?['auto','keep','stor']:it.t==='eq'?['auto','keep','stor','sell','salv']:['auto','keep','stor','sell'];
 const bN=mapDropCount(k,S.inv),sN=mapDropCount(k,S.stor);
 return`<div class="mdrop-ed"><div class="mdrop-eh">${itIcon(k,34)}<div class="g"><button type="button" class="matlk" data-drop="${k}" title="查看所有掉落此物品的魔物與地圖"><b>${it.n}</b></button> <small class="pill">行囊 ${bN}・倉庫 ${sN}</small><br><small class="sub">${mapDropInfo(k)}</small></div><button type="button" class="btn sm" data-drop="${k}" title="查看所有掉落地圖與魔物">🔍 出處</button><button type="button" class="btn sm" data-a="mdsel" data-k="${k}" aria-label="關閉設定">✕</button></div>
  <div class="irl"><small>回城時</small><span class="seg" role="group">${opts.map(o=>`<button type="button" data-a="irule" data-k="${k}" data-m="${o}" aria-pressed="${cur===o}" class="${o}">${o==='auto'?'依規則':RULE_N[o]}</button>`).join('')}</span>${it.t!=='eq'&&it.t!=='card'?keepBox(k,'map'):''}</div>
  <small class="sub">${cur==='auto'?`目前走全域規則：<b>${RULE_N[ru.r]}</b>（${ru.why}）`:`已個別指定：回城一律<b>${RULE_N[cur]}</b>${it.t==='eq'?'（套用於之後同款裝備；已鎖定、插卡、強化或裝備組內仍受保護）':''}`}</small></div>`;
}

// ── 左：選獵場 ──
function huntPick(cur){
 let h=`<div class="hnow"><small>目前的獵場</small><b>${MAPS[cur].n}</b><small>${rateTxt(cur)||`Lv ${mRange(cur).join('–')}`}</small><p>${huntSum(cur)}</p></div>${ptsBar()}`;
 h+=`${wmBanner()}`;
 h+=`<div class="hreg" role="group" aria-label="地區">${[['fit','適合我'],...Object.values(REGIONS).map(r=>[r.id,r.n,`Lv ${r.lv[0]}–${r.lv[1]}`])].map(([k,t,s])=>`<button type="button" data-a="rsel" data-k="${k}" aria-pressed="${mapReg===k}"><b>${t}</b><small>${s||`Lv ${S.blv} 左右`}</small></button>`).join('')}</div>`;
 h+=`<div class="mfilt" role="group" aria-label="依魔物屬性篩選">${['',...ELS].map(e=>`<button type="button" class="chip${mapEl===e?' on':''}" data-a="mel" data-k="${e}" aria-pressed="${mapEl===e}"${e?` style="--ec:${ELC[e]}"`:''}>${e||'全部屬性'}</button>`).join('')}</div>`;
 const all=mapReg==='fit'?fitMaps():regMaps(mapReg),ids=all.filter(id=>!mapEl||mEls(id).includes(mapEl));
 if(!ids.length)h+=`<p class="sub">${mapEl?`這裡沒有${mapEl}屬性的魔物，換個屬性或地區看看。`:'目前沒有等級剛好的獵場，到各地區挑挑看。'}</p>`;
 for(const id of ids){const mp=MAPS[id],[lo,hi]=mRange(id),df=mDiff(id),ft=FT[mp.ft],rt=rateTxt(id),dr=mapDropIds(id);
  const preview=dr.norm.filter(k=>ITEMS[k].t!=='card').slice(0,6);
  h+=`<button type="button" class="mcard hc${id===mapSel?' on':''}" data-a="msel" data-k="${id}" aria-pressed="${id===mapSel}">
   <span class="mct"><b>${mp.n}</b><small>Lv ${lo}–${hi}</small></span>
   <span class="mtg"><span class="pill ${df.c}">${df.n}</span>${ft?`<span class="pill">${ft.n}</span>`:''}<span class="hel">${mEls(id).map(e=>`<i style="background:${ELC[e]}">${e}</i>`).join('')}</span></span>
   ${preview.length?`<span class="mdrop-mini"><span>掉落：${preview.map(k=>ITEMS[k].t==='eq'?`<b>${ITEMS[k].n}</b>`:ITEMS[k].n).join('、')}${dr.norm.filter(k=>ITEMS[k].t!=='card').length>preview.length?'…':''}</span></span>`:''}
   ${rt||S.hunt===id||S.pt&&S.pt.map===id?`<span class="mst">${S.hunt===id?`<small>◆ ${S.map===id?'正在這裡':'目前的獵場'}</small>`:''}${S.pt&&S.pt.map===id?'<small>隊伍在這裡</small>':''}${rt?`<small class="rt">${rt}</small>`:''}</span>`:''}</button>`}
 h+=`<div class="hsub">其他去處</div>${towerCard()}`;
 for(const r of Object.values(REGIONS)){const c=r.city;h+=`<div class="mcard town${S.map===c?' here':''}"><b>${MAPS[c].n}</b><small>${S.map===c?'◆ 你在這裡':'城市・市集、鍛造坊、倉庫'}</small>${B('city',S.map===c?'已在城裡':inCity()?'傳送':'前往',`data-k="${c}"`,S.map===c||busy(),'btn sm')}</div>`}
 return h}

// ── 右：這張獵場怎麼打 ──
const hHead=(n,t,sc)=>`<div class="hh"><h4>${t}</h4><span class="scope${sc?' all':''}">${sc?'所有獵場通用':'只影響這張獵場'}</span>${n||''}</div>`;
function huntTune(id){
 const s=S.set,mp=MAPS[id],[lo,hi]=mRange(id),df=mDiff(id),ft=FT[mp.ft],Bs=MON[mp.boss],off=S.wl[id]||[],wel=der().el,here=S.hunt===id,on=here&&S.map===id;
 let d=`<div class="mdh"><h3>${mp.n}</h3><span class="pill">Lv ${lo}–${hi}</span><span class="pill ${df.c}">${df.n}</span>${ft?`<span class="pill">${ft.n}</span>`:''}</div>${df.n==='適合'?'':`<p class="${df.c?'warnt':'sub'} hds">${df.c?'▲ ':''}${df.d}</p>`}`;
 const desc=`<details class="hfold hds" ${dk('desc')}><summary>獵場特色<small>${df.n}${ft?`・${ft.n}`:''}</small></summary><p class="sub">${df.d}${ft?ft.d:''}</p></details>`;
 const ms=S.mst[id];const st=!(ms&&ms.t>=60)?'':`<div class="mstat"><div><small>經驗 / 時</small><b>${big(ms.b/ms.t*3600)}</b></div><div><small>討伐 / 時</small><b>${R(ms.k/ms.t*3600).toLocaleString()}</b></div><div><small>倒下</small><b>${ms.d} 次</b></div><div><small>累計時間</small><b>${dur(ms.t)}</b></div></div>`;
 {let live='';if(on&&!A.tw){const L=A.mons.filter(e=>!e.dead&&e.kind!=='boss'),n=L.filter(eligible).length;live=n?`場上 ${L.length} 隻，會打其中 <b>${n}</b> 隻`:'場上沒有符合條件的魔物，角色會等待重生'}
  const none=mp.m.every(m=>off.includes(m));d+=`<div class="hsum${none?' bad':''}"><small>照目前的設定</small><p>${none?'▲ ':''}${huntSum(id)}。</p>${live?`<small>${live}</small>`:''}</div>`}
 d+=st;
 // 0. 此地圖掉落物品總覽（可原地調整回城規則 ＋ 本圖材料一鍵切換 ＋ 直達回城整理規則）
 {const dr=mapDropIds(id),all=[...new Set([...dr.norm,...dr.boss])],mats=all.filter(k=>ITEMS[k].t==='mat'&&!ITEMS[k].rare),ovN=all.filter(k=>S.irule[k]).length;
  const mSame=mats.length?['auto','keep','stor','sell'].find(r=>mats.every(k=>(S.irule[k]||'auto')===r)):null;
  d+=`<section class="scard"><div class="hh"><h4>此地圖會掉落的物品</h4><span style="flex:1"></span>${ovN?B('mdclr',`重設本圖指定 (${ovN})`,`data-k="${id}"`,false,'btn sm'):''}<button type="button" class="btn sm" data-p="set" data-tidy="1">⚙ 回城整理規則</button></div>
   <p class="sub" style="margin:0 0 6px">點選任一物品即可直接調整回城時保留、存倉或賣出；帶外框的是已個別指定的項目。</p>`
   +(mats.length?`<div class="mdrop-bar"><small>本圖材料（${mats.length} 種）全部：</small><span class="seg" role="group" aria-label="本圖材料批次設定">${['auto','keep','stor','sell'].map(r=>`<button type="button" data-a="mdmat" data-k="${id}" data-m="${r}" aria-pressed="${mSame===r}" class="${r}">${r==='auto'?'依規則':RULE_N[r]}</button>`).join('')}</span></div>`:'')
   +`<div class="mdrop-grp"><small>一般魔物掉落（裝備・材料・卡片）</small><div class="mdr">${dr.norm.map(mapDropChip).join('')}</div></div>`
   +(dr.boss.length?`<div class="mdrop-grp"><small>首領「${Bs.n}」掉落</small><div class="mdr">${dr.boss.map(mapDropChip).join('')}</div></div>`:'')
   +mapDropEditor(id,dr)
   +`</section>`}
 // 1. 要打哪些魔物
 const best=mp.m.map(m=>[m,mEXP(MON[m].lv)*lvMul(MON[m].lv)]).sort((a,b)=>b[1]-a[1]).slice(2).map(x=>x[0]),same=a=>a.length===off.filter(m=>mp.m.includes(m)).length&&a.every(m=>off.includes(m));
 const PR=[['all','全部打',[]],['ag','只打主動怪',mp.m.filter(m=>!MON[m].ag)],['best','只打經驗最高的 2 種',best]],pr=PR.find(p=>same(p[2]));
 d+=`<section class="scard">${hHead('','要打哪些魔物')}<div class="hpre"><small>快速設定</small>${PR.map(([k,t,o])=>`<button type="button" class="chip" data-a="wlq" data-k="${id}" data-m="${k}" aria-pressed="${!!pr&&pr[0]===k}" ${o.length>=mp.m.length?'disabled':''}>${t}</button>`).join('')}</div>`;
 for(const mid of mp.m){const T=MON[mid],v=off.includes(mid)?'off':s.pri[mid]?'pri':'on',x=elm(wel,T.el);
  d+=`<div class="hmon ${v}"><div class="mpic">${monPic(T,'normal',50)}</div><div class="hmb"><div class="mnm"><b>${T.n}</b><small>Lv ${T.lv}</small>${elPill(T.el)}${T.ag?'<span class="pill ag">主動</span>':''}${ailPill(mid)}</div>
   <small class="mex">${x>1?`<b class="up">你的武器剋牠 ×${x}</b>・`:x<1?`<b class="dn">你的武器打不太動 ×${x}</b>・`:''}經驗 ×${lvMul(T.lv).toFixed(2)}・${SHN[T.sh]}</small></div>
   ${seg3('au','mon',`${id}.${mid}.${v}`,[[`${id}.${mid}.pri`,'優先'],[`${id}.${mid}.on`,'打'],[`${id}.${mid}.off`,'不打','sell']])}
   <details class="hdrop" ${dk('d'+mid)}><summary>掉落物</summary><div class="mdr">${T.d.map(([k,r])=>dropChip(k,Math.min(1,r*KG(T.lv)*(S.pt?1:mcRw(T.lv,allies().length))))).join('')}</div></details></div>`}
 d+=`<p class="sub">「優先」會先找牠；「不打」不會主動去找牠，但牠自己衝過來、或被範圍技能掃到時還是會打。</p></section>`;
 // 2. 首領與特殊魔物
 const low=S.blv<Bs.lv-s.bossGap,bm=bossMode(),bM=bossMech(mp.boss);
 d+=`<section class="scard">${hHead('','這裡的首領')}
  <div class="hmon ${bm==='no'?'off':''}"><div class="mpic">${monPic(Bs,'boss',54)}</div><div class="hmb"><div class="mnm"><b>${Bs.n}</b><small>Lv ${Bs.lv}</small>${elPill(Bs.el)}<span class="pill gd">首領</span><span class="pill ${bM.p}">${bM.ic} ${bM.n}</span></div><small class="mex">${bossSt(id).split('・')[1]||''}・擊敗後 ${dur(BOSS_CD)} 重生・建議 3～5 人組隊</small></div>
   ${bossPrepHTML(mp.boss)}
   ${low&&bm!=='no'?`<p class="warnt">▲ 首領比你高 ${Bs.lv-S.blv} 級，超過設定的 ${s.bossGap} 級，角色會先避開。</p>`:''}
   <details class="hdrop" ${dk('boss')}><summary>招式與掉落物</summary><p class="sub"><b>招式【${Bs.sk}】</b>：每 ${BOSS.sk} 秒施展，${bossSkDesc(mp.boss)}；血量剩 75%、50%、25% 時各召來一批手下；半血後會交替使出「${bossAlt(mp.boss).n}」（${bossAlt(mp.boss).kind==='aoe'?'全場衝擊':'突襲後排'}，附帶「${AIL[bossAlt(mp.boss).ail].n}」）；30% 以下進入狂怒，每 ${BOSS.crush} 秒對前排發動破甲重擊。<br><b>${bM.ic} ${bM.n}機制</b>：${bM.d}</p><div class="mdr">${Bs.d.map(([k,r,q])=>dropChip(k,r,q)).join('')}</div></details></div>
</section>`;
 // 3. 所有獵場通用的設定集中在「行動方針 → 找怪與首領」，這裡只列摘要
 d+=`<section class="scard">${hHead('','找怪與首領',1)}<p class="sub">首領${BOSS_M[bm]}・菁英${s.noElite?'不打':'會打'}・屬性變種${s.noVar?'不打':'會打'}・先找「${TGT_N[s.tgt][0]}」${s.bhOn&&s.bhList.length?`・自動換圖找王 ${s.bhList.length} 隻`:''}</p><button type="button" class="btn sm" data-p="set" data-st="hunt">到行動方針調整</button></section>`;
 // 4. 裝備與規則
 d+=`<section class="scard">${desc}<details class="hfold" ${dk('gear')}><summary>裝備建議與裝備組<small>${S.loadout[id]?'已設定裝備組':'還沒設定裝備組'}</small></summary>${loadoutHTML(id,mp)}</details>
  <details class="hfold" ${dk('rule')}><summary>遇怪規則說明</summary><p class="sub">「主動」怪會自己找上門，設成不打也可能被迫迎戰。每次遇怪有 ${ELITE*100}% 機率是<b>菁英怪</b>（菁英巢穴 20%；血厚、經驗 ${eliteTx(eliteX)} 倍、掉寶率 ${eliteTx(eliteD)} 倍、可能掉淬火石），菁英一開打就會<b>蓄力重擊</b>（傷害 ${CHG_MUL} 倍，弓手能看穿並跳開，緩速能打斷），「首腦」還會帶 2～3 隻手下。怪物比你高 3 級以上時，命中與傷害都會變高，但經驗最多 1.75 倍、掉寶最多 1.45 倍；比你低 6 級以上，經驗會打折。掉落旁的「賣／存／留／拆」是依「行動方針 → 回城整理」的規則，回城時會怎麼處理這件物品。</p></details></section>`;
 const lock=S.pt&&S.pt.map!==id;
 const note=lock?`▲ 隊伍在${MAPS[S.pt.map].n}狩獵，要來這裡請先退出隊伍`:on?S.running?'◆ 正在這裡狩獵，設定改了馬上生效':'◆ 你在這裡，還沒開始冒險':here?'這裡是目前的獵場，冒險時會前往':'設定會先存著，到這裡狩獵時生效';
 d+=`<div class="mact"><small>${note}</small>${on&&A.ph!=='travel'?'':B('hunt',S.running?`前往${mp.n}`:'只前往',`data-k="${id}"`,busy()||lock,S.running?'btn pri':'btn')}${S.running?'':B('huntrun',on?'開始冒險':'出發並開始冒險',`data-k="${id}"`,busy()||lock,'btn pri')}</div>`;
 return d}
// 菁英倍率的範圍（隨魔物等級變高）
const eliteTx=f=>`${R(f(10))}～${R(f(LV_CAP))}`;
function bossPrepHTML(id){const P=bossPrep(id),k=P.filter(a=>a[1]).length,full=k===P.length;
 return`<details class="hdrop" ${dk('bprep')}><summary>準備程度 <b class="${full?'up':k<P.length/2?'dn':''}">${full?'準備充足':k<P.length/2?'準備不足':'還差一點'}（${k}／${P.length}）</b></summary><ul class="bprep">${P.map(([n,ok,t])=>`<li class="${ok?'up':'dn'}"><span aria-hidden="true">${ok?'✓':'✕'}</span><b>${n}</b><small>${t}</small></li>`).join('')}</ul></details>`}
// ── 行動方針的「找怪與首領」：所有獵場通用的設定 ──
function huntAllHTML(){const s=S.set,id=huntId(),mp=MAPS[id],[lo,hi]=mRange(id),bm=bossMode();
 const ck=(k,label,max,unit,sub)=>`<div class="srow"><label for="au-${k}">${label}${sub?`<small>${sub}</small>`:''}</label>${auNum(k,s[k],max,unit,label)}</div>`;
 const cur=`<section class="scard wide"><h3><span aria-hidden="true">◆</span>目前的獵場：${mp.n}</h3><p class="sub">Lv ${lo}–${hi}・${huntSum(id)}。</p><div class="crow"><button type="button" class="btn sm" data-p="map" data-mv="pick">換獵場</button><button type="button" class="btn sm" data-p="map" data-mv="tune">調整這張獵場要打的魔物</button></div></section>`;
 const boss=`<section class="scard"><h3><span aria-hidden="true">♛</span>首領與特殊魔物</h3>
  <div class="hopt" style="flex-wrap:wrap"><span style="flex:1 1 220px"><b>首領</b><small>加入下面「自動換圖找王」的首領一定會打</small></span>${seg3('bossm','',bm,Object.entries(BOSS_M).map(([k,t])=>[k,t,k==='no'?'sell':'keep']))}</div>
  <div class="hopt"><span><b>菁英怪</b><small>血厚、會蓄力重擊；經驗 ${eliteTx(eliteX)} 倍、掉寶 ${eliteTx(eliteD)} 倍</small></span>${seg3('avo','noElite',s.noElite?'1':'0',[['0','打'],['1','不打','sell']])}</div>
  <div class="hopt"><span><b>屬性變種</b><small>名稱前有「熾熱的」等字樣；經驗 1.5 倍，會掉屬性結晶</small></span>${seg3('avo','noVar',s.noVar?'1':'0',[['0','打'],['1','不打','sell']])}</div></section>`;
 return cur+boss+tgtHTML(s,mp,ck)}
function tgtHTML(s,mp,ck){
 return`<section class="scard">${hHead('','先找哪一隻',1)}<div class="htgt" role="group" aria-label="先找哪一隻">${Object.entries(TGT_N).map(([k,[n,t]])=>`<button type="button" data-a="au" data-k="set" data-m="tgt=${k}" aria-pressed="${s.tgt===k}"><svg viewBox="0 0 24 24" aria-hidden="true">${TGT_IC[k]}</svg><b>${n}${TGT_FT[mp.ft]===k?'<i>適合這裡</i>':''}</b><small>${t}</small></button>`).join('')}</div>
  <details class="hfold" ${dk('adv')}><summary>進階設定<small>找怪範圍、換位置、首領等級與勝率</small></summary>
   ${ck('tgtR','只在附近幾格內挑',60,'格','0 = 整張地圖；附近沒有時會改找最近的')}
   ${ck('teleN','附近幾格內沒有獵物就用旅人聖牌換位置',60,'格','0 = 不用；聖牌在市集買，也可以在「行動方針 → 補給與脫身」自動補貨')}
   ${ck('bossGap','最多挑戰比自己高幾級的首領',20,'級')}
   ${ck('bossWr','首領勝率低於這個就先不打',95,'%','最近打過 3 場才開始算，升 2 級後會再試；0 = 不限')}</details></section>`;}

// 面板上的操作：切換頁面、首領三段、避開菁英與變種
function huntAct(a,k,n){
 if(a==='hv'){mapV=k==='tune'?'tune':'pick';return}
 if(a==='bossm'&&BOSS_M[n]){S.set.fightBoss=n!=='no';if(n!=='no')S.set.bossParty=n==='pt'}
 if(a==='avo'&&(k==='noElite'||k==='noVar'))S.set[k]=String(n)==='1';
 S.curP=null}
function huntOpen(v,id){mapV=v;mapSel=id&&MAPS[id]&&!MAPS[id].town?id:huntId();if(!mapReg)mapReg='fit'}
