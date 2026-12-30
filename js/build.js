/* ---------- 流派：屬性／技能重置、多套配點方案 ----------
 配點方案存在 S.builds（最多 BUILD_N 套）：屬性、技能、派系、自動施展設定；身上裝備另存在 S.loadout['#b0'] 等位置，沿用裝備組的保護（不會被自動賣掉）。
 S.set.bossB 指定「遇到首領時自動換成哪一套」，打完自動換回；S.bbk 是換之前的狀態。 */
const BUILD_N=3,ST_KEYS=['str','agi','vit','int','dex','luk'],BEQ=['rh','lh','head','body','legs','foot','acc1','acc2'];
const stSpent=st=>{const b=CLS[S.cls].stats;let c=0;for(const k of ST_KEYS)for(let i=b[k];i<st[k];i++)c+=sCost(i);return c};
const skSpent=sk=>{let c=0;for(const k in sk)c+=sk[k]||0;return c};
// 傭兵的屬性和技能各有一次免費重置（rf 記錄用過了沒），而且不必回城
const mcFree=k=>!!S.mc&&!(S.rf&&S.rf[k]),stFee=()=>S.blv<45||mcFree('st')?0:S.blv*S.blv*10,skFee=()=>S.blv<45||mcFree('sk')||!S.mc&&S.skF?0:S.blv*S.blv*5,rstOK=()=>!!S.mc||inCity();
const feeT=f=>f?f.toLocaleString()+' 銀鐘幣':'免費';
function dropBadBuffs(){for(const id in S.buffs)if(!S.skills[id])delete S.buffs[id]}
function clampHS(ph,ps){const d=der();S.hp=Math.max(1,Math.min(d.maxhp,ph==null?S.hp:d.maxhp*ph));S.sp=Math.min(d.maxsp,ps==null?S.sp:d.maxsp*ps)}
function resetStats(free){const f=free?0:stFee();if(!rstOK()||S.zeny<f)return false;if(S.mc&&S.blv>=45)S.rf={...S.rf,st:1};pay('重置屬性',f);S.pts+=stSpent(S.stats);S.stats={...CLS[S.cls].stats};PEND={};clampHS();log(S.mc?'party':'sys',`${S.mc?S.name+'的':''}屬性全部重置，退回了 ${S.pts} 點屬性點${f?`（花費 ${f.toLocaleString()} 銀鐘幣）`:''}。`,1);return true}
function resetSkills(free){const f=free?0:skFee(),first=CLS[S.cls].first;if(!rstOK()||S.zeny<f)return false;if(S.mc&&S.blv>=45)S.rf={...S.rf,sk:1};if(!S.mc)delete S.skF;pay('重置技能',f);S.skp+=skSpent(S.skills)-1;S.skills={[first]:1};SPEND={};dropBadBuffs();clampHS();log(S.mc?'party':'sys',`${S.mc?S.name+'的':''}技能全部重置，退回了 ${S.skp} 點技能點${f?`（花費 ${f.toLocaleString()} 銀鐘幣）`:''}。`,1);return true}
const snapB=()=>({stats:{...S.stats},skills:{...S.skills},route:S.route,adv:S.adv});
// 不能套用時回傳原因
function buildBad(b){if(!b)return'還沒儲存';if(!!b.adv!==!!S.adv)return'轉職前後的方案不能互換';if(stSpent(b.stats)>S.pts+stSpent(S.stats))return'屬性點不夠';if(skSpent(b.skills)>S.skp+skSpent(S.skills))return'技能點不夠';
 const simCh={cls:S.cls,adv:b.adv,route:b.route,jlv:S.jlv,skills:b.skills||{}};
 for(const id in b.skills||{}){const lv=b.skills[id];if(!lv)continue;const sk=SK[id];if(!sk||!skOK(sk,simCh))return'方案含已移除或不符派系的技能，請重新儲存或刪除';if(skLock(id,simCh,null))return'方案含未達前置或職業等級的技能，請重新儲存或刪除'}
 return''}
function setBuild(b){const d=der(),ph=S.hp/d.maxhp,ps=S.sp/d.maxsp;S.pts+=stSpent(S.stats)-stSpent(b.stats);S.skp+=skSpent(S.skills)-skSpent(b.skills);
 S.stats={...b.stats};S.skills={...b.skills};S.route=b.route;PEND={};SPEND={};dropBadBuffs();return[ph,ps]}
// 換上一組裝備；行囊裡沒有的部位維持原樣，回傳換了哪些部位
function wearSet(lo){const ch=[];for(const s of BEQ){const want=lo[s];if(want===undefined||S.eq[s]===want)continue;if(want&&(!(S.inv[want]>0)||!canEq(want)))continue;if(s==='lh'&&want&&two(S.eq.rh))continue;
  if(S.eq[s])addItem(S.eq[s]);if(want){addItem(want,-1);if(s==='rh'&&two(want)&&S.eq.lh){addItem(S.eq.lh);S.eq.lh=null}}S.eq[s]=want||null;ch.push(SLOTN[s])}return ch}
function saveBuild(i){S.builds[i]={...snapB(),n:(S.builds[i]&&S.builds[i].n)||`方案 ${i+1}`};S.loadout['#b'+i]={...S.eq};S.curB=i;log('sys',`目前的屬性、技能、派系和裝備存成了「${S.builds[i].n}」。`)}
function applyBuild(i,quiet){const b=S.builds[i],bad=buildBad(b);if(bad){if(!quiet)log('warn',`無法換成${b?`「${b.n}」`:'這個方案'}：${bad}。`);return false}
 const r=setBuild(b);const ch=wearSet(S.loadout['#b'+i]||{});clampHS(...r);S.curB=i;if(A)A.asp=0;if(!quiet)log('sys',`換成了「${b.n}」${ch.length?`，同時換上 ${ch.join('、')}`:''}。`,1);return true}
function delBuild(i){if(!S.builds[i])return;log('sys',`刪除了「${S.builds[i].n}」。`);S.builds[i]=null;delete S.loadout['#b'+i];if(S.curB===i)S.curB=null;if(S.set.bossB===i)S.set.bossB=-1}
// 遇到首領自動換方案、打完換回
function bossSwap(){const i=S.set.bossB;if(S.bbk||i==null||i<0||!S.builds[i]||buildBad(S.builds[i]))return;const bk={...snapB(),eq:{...S.eq},cur:S.curB};if(!applyBuild(i,true))return;S.bbk=bk;S.loadout['#bk']=bk.eq;log('sys',`迎戰首領，換成「${S.builds[i].n}」。`)}
function bossUnswap(){const b=S.bbk;if(!b)return;S.bbk=null;const r=setBuild(b);wearSet(b.eq);clampHS(...r);S.curB=b.cur;delete S.loadout['#bk'];if(A)A.asp=0;log('sys','首領戰結束，換回原本的配點和裝備。')}
// 強化、附魔、重鑄、插卡會改變裝備的代號；鎖定、個別規則、裝備組和方案裡的同一件跟著改
function rekeyLo(o,n){if(o===n||!o||!n||bid(o)!==bid(n))return;
 const keepOld=(S.inv[o]>0)||Object.values(S.eq).includes(o)||!!(S.stor&&S.stor[o])||(S.mcs||[]).some(c=>Object.values(c.eq||{}).includes(o));
 if(S.lock&&S.lock[o]){S.lock[n]=1;if(!keepOld)delete S.lock[o]}
 if(S.irule&&S.irule[o]&&!S.irule[n]){S.irule[n]=S.irule[o];if(!keepOld)delete S.irule[o]}
 if(S.ikeep&&S.ikeep[o]&&!S.ikeep[n]){S.ikeep[n]=S.ikeep[o];if(!keepOld)delete S.ikeep[o]}
 if(keepOld)return;
 for(const m in S.loadout)for(const s in S.loadout[m])if(S.loadout[m][s]===o)S.loadout[m][s]=n}
const loName=k=>k[0]==='#'?(k==='#bk'?'換方案前的裝備':(S.builds[+k.slice(2)]||{n:'配點方案'}).n):MAPS[k].n+'的裝備組';
let rstArm='';
function buildHTML(){const city=inCity(),fs=stFee(),fk=skFee(),arm=k=>rstArm===k;
 let h=`<p class="sub">想試別的流派不用重練：在城市裡可以重置屬性和技能，也可以把配點、派系和身上裝備一起存成方案，隨時切換。Lv 45 以前重置免費。</p>
  <div class="row"><div class="g"><b>重置屬性</b><br><small>退回全部屬性點（目前已用 ${stSpent(S.stats)} 點）・${feeT(fs)}</small></div>${arm('st')?B('rstGo','確定重置','data-k="st"',!city||S.zeny<fs,'btn pri')+B('rstNo','取消'):B('rstArm','重置屬性','data-k="st"',!city||S.zeny<fs)}</div>
  <div class="row"><div class="g"><b>重置技能</b><br><small>退回全部技能點（目前已用 ${skSpent(S.skills)-1} 點）・${feeT(fk)}</small></div>${arm('sk')?B('rstGo','確定重置','data-k="sk"',!city||S.zeny<fk,'btn pri')+B('rstNo','取消'):B('rstArm','重置技能','data-k="sk"',!city||S.zeny<fk)}</div>${city?'':'<p class="sub">要在城市裡才能重置。</p>'}<h3>配點方案</h3>`;
 for(let i=0;i<BUILD_N;i++){const b=S.builds[i],bad=b&&buildBad(b),fight=A&&A.ph==='fight';
  h+=`<div class="row"><div class="g">${b?`<input class="bnm" data-a="bNm" data-k="${i}" maxlength="10" value="${esc(b.n)}" aria-label="方案名稱">`:`<b>方案 ${i+1}</b>`}${b&&S.curB===i?' <span class="pill tl">使用中</span>':''}<br><small>${b?`${b.adv?rName(S.cls,b.route)+'・':''}${ST_KEYS.map(k=>`${STN[k].split(' ')[1]} ${b.stats[k]}`).join('、')}${bad?`<br><span class="warnt">${bad}</span>`:''}`:'空的'}</small></div>
   <div class="crow">${b?B('bUse','換成這套',`data-k="${i}"`,!!bad||fight,'btn pri'):''}${B('bSave',b?'用目前的覆蓋':'存入目前的配點',`data-k="${i}"`,!!S.bbk)}${b?B('bDel','刪除',`data-k="${i}"`):''}</div></div>`}
 const bo=S.builds.map((b,i)=>b?[i,b.n]:null).filter(Boolean);
 h+=`<h3>首領戰自動換方案</h3><p class="sub">掛機時遇到首領，自動換成指定的方案和裝備，打完再換回來。</p><div class="crow">${[[-1,'不換'],...bo].map(([i,n])=>`<button type="button" class="chip" data-a="bBoss" data-k="${i}" aria-pressed="${(S.set.bossB??-1)===i}">${esc(n)}</button>`).join('')}</div>`;
 return h}
