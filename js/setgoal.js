/* ---------- 套裝目標 ----------
 每個人（主角與各傭兵）最多指定 SG_MAX 套，各要幾件，可以混搭；存在 S.goal／傭兵的 goal：[[首領代號, 件數]…]。
 自動裝備、自動換裝、全隊換裝都走 gearBestG，這裡只替「湊到有效果的目標套裝」加一大筆分數，所以會優先穿上；湊不到最低件數時不會硬穿。
 目標需要、手上又還沒有的件，整理行囊時一律先存進倉庫。 */
const SG_MAX=3,SG_W=3,SG_I={};SETS.forEach((s,i)=>SG_I[s.boss]=i);
const cleanGoal=g=>{const out=[],seen={};for(const e of Array.isArray(g)?g:[]){if(!Array.isArray(e))continue;const i=SG_I[e[0]];if(i==null||seen[i])continue;seen[i]=1;const T=sgT(i);out.push([e[0],T.includes(+e[1])?+e[1]:T[T.length-1]])}return out.slice(0,SG_MAX)};
const sgT=i=>Object.keys(SETS[i].fx).map(Number).sort((a,b)=>a-b);
const sgThr=(i,n)=>sgT(i).filter(t=>n>=t).pop()||0;
const sgOf=ch=>Array.isArray(ch.goal)?ch.goal.filter(g=>SG_I[g[0]]!=null):[];
const sgClsOK=(ch,k)=>{const c=IT(k).cls;return!c||c===ch.cls};
// 這身裝備符合目標的分數：只算湊到有效果的件數
function goalV(ch,eq){const G=sgOf(ch);if(!G.length)return 0;const c=setCount(eq);let v=0;for(const[b,n]of G){const i=SG_I[b];v+=sgThr(i,Math.min(c[i]||0,n))}return v*SG_W}
const goalIn=(ch,k)=>{const i=SET_OF[bid(k)];return i!=null&&sgOf(ch).some(g=>SG_I[g[0]]===i)&&sgClsOK(ch,k)};
const sgOwners=k=>IT(k).t==='eq'&&SET_OF[bid(k)]!=null?[S,...(S.mcs||[])].filter((c,i)=>!(i&&c.id===S.id)&&goalIn(c,k)):[];
// 同一種裝備比好壞：品質、強化、基礎數值、詞條
const sgQ=k=>{const g=gi(k);return g.q*1000+rf(k)*300+g.roll*100+g.aff.length*10+g.cards.length};
// 這件要不要替套裝目標留著：同款裡最好的那幾件（幾個人要就留幾件）
function goalHold(k){const o=sgOwners(k);if(!o.length)return false;const b=bid(k),q=sgQ(k);let n=0;
 for(const c of o)for(const s in c.eq)if(c.eq[s]&&bid(c.eq[s])===b&&sgQ(c.eq[s])>=q){n++;break}
 for(const box of[S.inv,S.stor])for(const x in box)if(x!==k&&bid(x)===b&&sgQ(x)>q)n+=box[x];
 return n<o.length}
// 整理行囊用：從要處理的清單裡，挑出要留給套裝目標的（回傳 Map：項目 → 留幾件）
function goalKeep(cd){const m=new Map(),by={};for(const q of cd)if(sgOwners(q.k).length)(by[bid(q.k)]=by[bid(q.k)]||[]).push(q);
 for(const b in by){const o=sgOwners(b),L=[];for(const c of o)for(const s in c.eq)if(c.eq[s]&&bid(c.eq[s])===b){L.push([sgQ(c.eq[s]),null,1]);break}
  for(const x in S.stor)if(bid(x)===b)L.push([sgQ(x),null,S.stor[x]]);for(const q of by[b])L.push([sgQ(q.k),q,q.n]);
  L.sort((x,y)=>y[0]-x[0]||(x[1]?1:0)-(y[1]?1:0));let r=o.length;for(const[,q,n]of L){if(r<=0)break;const t=Math.min(r,n);r-=t;if(q)m.set(q,t)}}
 return m}
// 從手上的裝備裡，排出最符合目標的一組（每個目標湊到指定件數為止，件數一樣時挑比較好的）。sc(k) 是單件的好壞
function goalFit(ch,ks,sc){const G=sgOf(ch).map(g=>[SG_I[g[0]],g[1]]);if(!G.length)return null;const by={};
 for(const k of ks){const j=G.findIndex(g=>g[0]===SET_OF[bid(k)]);if(j<0||!sgClsOK(ch,k))continue;const sl=IT(k).slot;const L=by[sl]||(by[sl]=[]),x=L.find(e=>bid(e.k)===bid(k)),e={k,j,q:sc(k)};if(!x)L.push(e);else if(e.q>x.q)Object.assign(x,e)}
 let st=new Map([['',{c:G.map(()=>0),q:0,eq:{}}]]);
 for(const s of['rh','lh','head','body','legs','foot','acc1','acc2']){const sl=s==='rh'?'weapon':s==='lh'?'shield':s==='body'?'armor':s.startsWith('acc')?'acc':s,nx=new Map();
  for(const a of st.values())for(const e of[null,...(by[sl]||[])]){
   if(e){if(s==='lh'&&a.eq.rh&&two(a.eq.rh))continue;if(s==='acc2'&&a.eq.acc1&&bid(a.eq.acc1)===bid(e.k))continue;if(a.c[e.j]>=G[e.j][1])continue}
   const c=[...a.c];if(e)c[e.j]++;const n={c,q:a.q+(e?e.q:0),eq:e?{...a.eq,[s]:e.k}:a.eq},id=c.join()+'|'+(n.eq.rh&&two(n.eq.rh)?1:0)+'|'+(s==='acc1'&&e?bid(e.k):''),o=nx.get(id);
   if(!o||n.q>o.q)nx.set(id,n)}
  st=nx}
 let b=null;for(const a of st.values()){a.v=a.c.reduce((z,n,j)=>z+sgThr(G[j][0],n),0);a.n=a.c.reduce((x,y)=>x+y,0);if(!b||a.v>b.v||a.v===b.v&&(a.n<b.n||a.n===b.n&&a.q>b.q))b=a}
 return b}
// 倉庫和行囊裡已經湊得到更完整的目標時，直接換上（回城整理與離線結算用）
function goalWear(){if(!S||S.pt||S.bbk||A&&A.ph==='fight')return;
 const L=()=>gearPool().filter(k=>goalIn(S,k)&&canEq(k));
 const one=()=>{if(!S.set.agEquip||!sgOf(S).length)return;const l=L();if(!l.length)return;const f=goalFit(S,[...l,...Object.values(S.eq).filter(Boolean)],sgQ);if(f&&f.v*SG_W>goalV(S,S.eq))auEquip(l,2)};
 OFF_CAP=der().cap;one();for(const c of S.mcs||[])if((c.set||{}).agEquip&&sgOf(c).length)asMerc(c,one)}
// ── 推薦搭配：等級差不多的套裝，單套與兩套混搭都試，照這個人的配點算分數 ──
let sgTip={};
function goalTips(){const ch=S,near=SETS.map((s,i)=>i).filter(i=>{const n=SETS[i].items.filter(k=>ITEMS[k]&&sgClsOK(ch,k)&&needLv(k)<=ch.blv+5);return n.length>=2&&Math.max(...n.map(needLv))>=ch.blv-30});
 const sc=k=>(IT(k).lv||1),val=goal=>{const c={...ch,goal},ks=goal.flatMap(g=>SETS[SG_I[g[0]]].items).filter(k=>ITEMS[k]&&needLv(k)<=ch.blv+5),f=goalFit(c,ks,sc);if(!f)return null;
  if(f.c.some((n,j)=>n<goal[j][1]))return null;const eq={...ch.eq,...f.eq};if(eq.rh&&two(eq.rh))eq.lh=null;return{goal,v:gearScore({...ch,eq}),eq:f.eq}};
 const opt=near.flatMap(i=>sgT(i).map(n=>[SETS[i].boss,n])),one=opt.map(g=>val([g])).filter(Boolean).sort((a,b)=>b.v-a.v),top=one.slice(0,22).map(x=>x.goal[0]),all=[...one];
 for(let i=0;i<top.length;i++)for(let j=i+1;j<top.length;j++)if(top[i][0]!==top[j][0]){const r=val([top[i],top[j]]);if(r)all.push(r)}
 all.sort((a,b)=>b.v-a.v);const out=[],seen=new Set();for(const r of all){const id=r.goal.map(g=>g[0]).sort().join();if(seen.has(id))continue;seen.add(id);out.push(r);if(out.length>=3)break}return out}
// ── 介面（裝備頁，主角和傭兵共用；S 是目前看的人） ──
const sgHas=(o,b)=>Object.keys(o).some(x=>bid(x)===b&&o[x]>0);
const sgWhere=b=>Object.values(S.eq).some(k=>k&&bid(k)===b)?['on','穿著']:sgHas(S.inv,b)?['bag','行囊']:sgHas(S.stor,b)?['bag','倉庫']:['no','缺'];
const sgTxt=g=>g.map(([b,n])=>`${SETS[SG_I[b]].n} ${n} 件`).join('＋');
function goalHTML(){const G=sgOf(S),id=S.mc?S.id:'me',c=setCount(S.eq),tip=sgTip[id];
 const fit=G.length?goalFit(S,G.flatMap(g=>SETS[SG_I[g[0]]].items).filter(k=>ITEMS[k]),k=>IT(k).lv||1):null;
 const bad=fit&&fit.c.some((n,j)=>n<G[j][1]);
 let h=`<details class="hfold sgl" ${dk('goal')}><summary>◈ 套裝目標<small>${G.length?G.map(([b,n])=>`${SETS[SG_I[b]].n} ${Math.min(n,c[SG_I[b]]||0)}/${n}`).join('・'):'還沒設定'}</small></summary>
 <p class="sub">最多選 ${SG_MAX} 套，可以混搭。「自動裝備」會優先湊齊這些套裝，其餘部位再挑最強的；打到的套裝件會先存倉庫，不會被賣掉或分解。湊不到最低件數時，先穿比較強的裝備。</p>`;
 G.forEach(([b,n],gi_)=>{const i=SG_I[b],st=SETS[i],mt=setMeta()[i],its=st.items.filter(k=>ITEMS[k]&&sgClsOK(S,k)),miss=its.filter(k=>sgWhere(k)[0]==='no'),cr=miss.filter(k=>rcpOf(k)),mp=mt.map;
  h+=`<section class="scard sgc"><div class="sgh"><b>${st.n}套裝</b><small>身上 ${c[i]||0} 件</small>${B('sgdel','移除',`data-k="${b}"`)}</div>
  <div class="crow">${sgT(i).map(t=>`<button type="button" class="chip" data-a="sgn" data-k="${b}" data-n="${t}" aria-pressed="${t===n}">${t} 件</button>`).join('')}</div>
  ${sgT(i).filter(t=>t<=n).map(t=>`<small class="${(c[i]||0)>=t?'up':'sub'}">${(c[i]||0)>=t?'✓':'・'} ${t} 件：${fxText(st.fx[t])}</small>`).join('')}
  <div class="sgp">${its.map(k=>{const[w,t]=sgWhere(k),lk=S.blv<needLv(k);return`<button type="button" class="sgi ${w}" data-drop="${k}" title="看${ITEMS[k].n}的出處">${itIcon(k,28)}<span><b>${ITEMS[k].n}</b><small>${ESN[ITEMS[k].slot]}・${t}${lk?`・Lv ${needLv(k)} 才能穿`:''}</small></span></button>`}).join('')}</div>
  ${miss.length&&its.length-miss.length<n?`<p class="sub">還缺 ${n-(its.length-miss.length)} 件：${mt.boss?`${MAPS[mp]?MAPS[mp].n+'的':''}首領${mt.boss.n}（Lv ${mt.boss.lv}）會掉`:''}${cr.length?`；${cr.map(k=>ITEMS[k].n).join('、')}也能在鍛造坊製作`:''}。</p>
  ${mp?`<div class="crow">${B('sgboss',S0goal().set.bhList.includes(mp)?'已在自動找王清單':'加入自動找王',`data-k="${mp}"`,S0goal().set.bhList.includes(mp)&&S0goal().set.bhOn)}${B('sggo',`前往${MAPS[mp].n}`,`data-k="${mp}"`,busy())}</div>`:''}`:(c[i]||0)>=n?'<p class="sub up">✓ 已經穿齊了。</p>':'<p class="sub up">✓ 件數已經夠了，在城裡按上面的「自動裝備」就會換上（等級不夠的要再等等）。</p>'}</section>`});
 if(bad)h+=`<p class="warnt">▲ 這幾套的部位重疊，最多只能同時穿 ${fit.c.map((n,j)=>`${SETS[SG_I[G[j][0]]].n} ${n} 件`).join('、')}。可以把其中一套的件數調低。</p>`;
 if(G.length&&!S.set.agEquip)h+=`<div class="offup"><span>「自動換裝」沒開，湊到新的套裝件時不會自己換上。</span>${B('sgauto','打開自動換裝')}</div>`;
 if(G.length<SG_MAX){const have=new Set(G.map(g=>g[0])),L=setMeta().filter(m=>!have.has(m.s.boss)&&m.s.items.filter(k=>ITEMS[k]&&sgClsOK(S,k)).length>=sgT(m.i)[0]).sort((a,b)=>a.minLv-b.minLv);
  h+=`<div class="crow sga"><label for="sgSel">加入一套</label><select id="sgSel" data-dsp="1">${L.map(m=>`<option value="${m.s.boss}" ${m.i===sgNear(L)?'selected':''}>${m.s.n}套裝（Lv ${m.minLv}–${m.maxLv}）</option>`).join('')}</select>${B('sgadd','加入','',!L.length,'btn sm pri')}</div>`}
 h+=`<div class="crow">${B('sgtip',tip?'重新推薦':'推薦搭配')}<small class="sub">照${S.mc?'他':'你'}現在的職業、派系和配點，試算等級差不多的套裝，包含兩套混搭。</small></div>`;
 if(tip)h+=tip.length?tip.map((r,j)=>`<div class="row"><div class="g"><b>${sgTxt(r.goal)}</b><br><small>${Object.values(r.eq).map(k=>ITEMS[k].n).join('、')}</small></div>${B('sguse','採用',`data-k="${j}"`,false,'btn sm pri')}</div>`).join(''):'<p class="sub">目前等級還沒有湊得起來的套裝。</p>';
 return h+'</details>'}
const sgNear=L=>L.reduce((a,m)=>Math.abs(m.minLv-S.blv)<Math.abs(SETS_LV(a)-S.blv)?m.i:a,L[0]?L[0].i:-1),SETS_LV=i=>i<0?0:setMeta()[i].minLv;
// 看傭兵時，自動找王和獵場仍是主角的設定（asMerc 之外的 S）
let S0g=null;const S0goal=()=>S0g||S;
// 會改到「目前看的人」的按鈕；由 act 在 asMerc 裡呼叫
function goalAct(a,k,n){const G=sgOf(S),id=S.mc?S.id:'me';openD.add('goal');switch(a){
 case'sgadd':{const e=$('sgSel'),b=e&&e.value,i=SG_I[b];if(i==null||G.length>=SG_MAX||G.some(g=>g[0]===b))break;const T=sgT(i);S.goal=[...G,[b,T[T.length-1]]];break}
 case'sgdel':S.goal=G.filter(g=>g[0]!==k);break;
 case'sgn':S.goal=cleanGoal(G.map(g=>g[0]===k?[k,+n]:g));break;
 case'sgauto':S.set.agEquip=true;auEquip(null,svcOK('stor'));break;
 case'sgtip':sgTip[id]=goalTips();break;
 case'sguse':{const r=(sgTip[id]||[])[+k];if(r){S.goal=cleanGoal(r.goal);delete sgTip[id]}break}
 default:return false}
 upC.clear();return true}
