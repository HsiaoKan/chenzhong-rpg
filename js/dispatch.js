/* ---------- 派遣傭兵 ----------
 待命的傭兵組成一隊，自己去主角打過的獵場掛機。沒有另外跑一張地圖：用離線引擎的簡化模擬算出每秒擊殺，
 再依真實時間結算（畫面開著時每分鐘一次，離線回來時一次補算，最多 24 小時），以後接伺服器也不必背景計算。
 收穫：經驗全歸傭兵；清單上的材料直接進倉庫，補到目標量為止；其餘由傭兵賣掉，扣掉藥水錢後主角拿 DSP_Z 當傭金。
 S.dsp：{map, ids, want:[[材料, 目標量]…], at 上次結算的時間, t0 出發時間, zf 不滿一枚的零頭, sum 累計} */
const DSP_LV=45,DSP_MAX=4,DSP_WANT=3,DSP_Z=.25,DSP_HALF=.5,DSP_CAP=1000,DSP_DEF=200,DSP_STEP=60;
const dspOpen=()=>S.blv>=DSP_LV||!!S.reb;
const dspIn=c=>!!(S.dsp&&S.dsp.ids.includes(c.id));
const dspMcs=()=>S.dsp?S.dsp.ids.map(mcById).filter(Boolean):[];
const dspRare=k=>k==='coin'||k==='stone'||k.startsWith('cr_');
const dspMapOK=id=>!!MAPS[id]&&!MAPS[id].town&&!MAPS[id].tower&&!!(S.mst[id]&&S.mst[id].k>0);
const dspMaps=()=>Object.keys(MAPS).filter(dspMapOK).sort((a,b)=>mRange(a)[0]-mRange(b)[0]);
// 這張獵場可以指定的材料（一般魔物會掉的，加上菁英的淬火石、變種的屬性結晶）
const dspMats=id=>[...new Set(MAPS[id].m.flatMap(m=>MON[m].d.map(d=>d[0])).filter(k=>ITEMS[k]&&ITEMS[k].t==='mat'&&!ITEMS[k].rare)),'stone',...ELS.map(e=>'cr_'+EL_ID[e])];
const cleanWant=(id,w)=>{const M=dspMats(id),s=new Set();return(Array.isArray(w)?w:[]).filter(x=>Array.isArray(x)&&M.includes(x[0])&&!s.has(x[0])&&s.add(x[0])).slice(0,DSP_WANT).map(([k,n])=>[k,clamp(F(+n)||DSP_DEF,1,DSP_CAP)])};
function cleanDsp(){const d=S.dsp;if(!d)return;const ids=(Array.isArray(d.ids)?d.ids:[]).filter(i=>mcById(i)).slice(0,DSP_MAX);
 if(!ids.length||!MAPS[d.map]||MAPS[d.map].town){S.dsp=null;return}
 const now=Date.now(),s=d.sum||{};S.dsp={map:d.map,ids,want:cleanWant(d.map,d.want),at:Math.min(+d.at||now,now),t0:Math.min(+d.t0||now,now),zf:+d.zf||0,sum:{t:+s.t||0,z:+s.z||0,m:s.m&&typeof s.m==='object'?s.m:{}}}}
// ── 效率：把整隊當成一支獨立的隊伍跑簡化模擬。等級變化不大時沿用，不重算 ──
const DSP_P=new Map();
const dspSig=(ids,map)=>map+'#'+(S.reb||0)+'#'+ids.map(mcById).map(c=>[c.id,c.cls,c.adv?c.route:'',Object.values(eqOf(c)).map(k=>k||'').join(),Object.keys(c.skills).filter(k=>c.skills[k]>0).length,c.set.skMode,c.set.skOnly?1:0].join(':')).join('|');
function dspProf(ids,map){const cs=ids.map(mcById).filter(Boolean);if(!cs.length||!MAPS[map])return null;
 const lv=cs.reduce((a,c)=>a+c.blv,0)/cs.length,pt=cs.reduce((a,c)=>a+Object.values(c.stats).reduce((x,y)=>x+y,0),0),sig=dspSig(ids,map),o=DSP_P.get(sig);if(o&&Math.abs(o.lv-lv)<3&&Math.abs(o.pt-pt)<20*cs.length)return o;
 const S0=S,A0=A,Q0=Q,L=[...cs].sort((a,b)=>formRank(a)-formRank(b)||b.blv-a.blv),cp=c=>({...c,stats:{...c.stats},skills:{...c.skills},eq:{...c.eq},buffs:{},ail:null,dead:false,rt:0}),c=cp(L[0]),S1={...S0};
 for(const k of MC_KEYS)if(k in c)S1[k]=c[k];else delete S1[k];
 S1.id='me';S1.party=L.slice(1).map(cp);S1.mcs=S1.party;S1.form=['me',...S1.party.map(x=>x.id)];S1.dsp=null;S1.pt=null;S1.bbk=null;S1.snap={};S1.wl={};S1.ibuf={};S1.pbuffs={};S1.map=S1.hunt=map;S1.lv=S1.blv;
 S1.set={...c.set,sup:S0.set.sup.map(r=>({...r})),tidy:true,autoSell:true,autoReturn:true,noElite:false,noVar:false,pri:{},tgt:'near'};
 let r=null,dm=1,sg=0;S=S1;Q=null;derClearCache();const m0=MUTE;MUTE=true;
 try{for(const x of[S,...S.party]){const d=der(x);x.hp=d.maxhp;x.sp=d.maxsp}
  r=offWithRng(hsh(sig),()=>_sim1DAvg(map,false));const d=der();dm=(1+d.b.luk*.005)*(1+d.drop);sg=S.adv?2:(mft(map).dens||1)>1?1:0}
 finally{S=S0;A=A0;Q=Q0;MUTE=m0;derClearCache()}
 if(!r)return null;const tot=Object.values(r.km).reduce((a,b)=>a+b,0),kc=tot>OFF_KPS[sg]?OFF_KPS[sg]/tot:1,km={},pu={};for(const k in r.km)km[k]=r.km[k]*kc;for(const k in r.pu)pu[k]=r.pu[k]*kc;
 const p={lv,pt,km,pu,dth:r.dth*kc,dm,ld:L[0].blv};if(DSP_P.size>60)DSP_P.clear();DSP_P.set(sig,p);return p}
// 每秒期望值：各材料幾個、其他東西值多少錢、藥水花多少、每位傭兵多少經驗
function dspRate(ids,map){const p=dspProf(ids,map);if(!p)return null;const cs=ids.map(mcById).filter(Boolean),N=cs.length,m={};let z=0,b={},kps=0;const f=mft(map),mxp=MAPS[map].xp||1,rebM=1+REB_EXP*(S.reb||0),ds=cs.map(c=>der(c).exp||0);cs.forEach(c=>b[c.id]=0);
 for(const key in p.km){const[id,kind,vr]=key.split('|'),T=MON[id],r=p.km[key];if(!T||kind==='boss')continue;kps+=r;const kg=KG(T.lv)*mcRw(T.lv,N),em=(kind==='elite'?eliteD(T.lv):1)*kg,luk=p.dm*(f.drop||1)*GAP_DROP(T.lv-p.ld);
  for(const[it,rate,qty]of T.d){const I=ITEMS[it];if(!I||I.t==='card'||I.rare||I.uniq)continue;const n=r*rate*luk*em*(qty||1);if(I.t==='mat')m[it]=(m[it]||0)+n;else z+=n*(I.price||0)}
  if(kind==='elite')m.stone=(m.stone||0)+r*.15*em;if(vr&&EL_ID[vr])m['cr_'+EL_ID[vr]]=(m['cr_'+EL_ID[vr]]||0)+r*.45*em;
  const x=(kind==='elite'?eliteX(T.lv):1)*(vr?1.5:1)*kg*(f.exp||1)*mxp*rebM;cs.forEach((c,i)=>b[c.id]+=r*mEXP(T.lv)*lvMul(T.lv,c.blv)*x*(1+ds[i]))}
 let pc=0;for(const k in p.pu)pc+=p.pu[k]*(ITEMS[k].buy||0);
 return{m,z,pc,b,kps,dth:p.dth}}
// ── 結算到 now；回傳這次的收穫 ──
function dspSettle(now=Date.now()){const D=S.dsp;if(!D||S.pt)return null;let sec=(now-D.at)/1000;if(!(sec>=1)){if(sec<0)D.at=now;return null}
 sec=Math.min(sec,OFF_MAX);D.at=now;const cs=dspMcs();if(!cs.length){S.dsp=null;return null}
 const o={map:D.map,t:sec,z:0,m:{},lv:cs.map(c=>[c.id,c.blv]),b:0,full:0,dth:0};
 for(let rem=sec;rem>.5;){const dt=Math.min(rem,3600);rem-=dt;const r=dspRate(D.ids,D.map);if(!r)break;let val=r.z*dt;o.dth+=r.dth*dt;
  for(const k in r.m){const got=oPois(r.m[k]*dt);if(!got)continue;let tk=0;const w=D.want.find(x=>x[0]===k);
   if(w){tk=Math.min(Math.max(0,w[1]-own(k)),dspRare(k)?oBinom(got,DSP_HALF):got);if(tk&&!S.stor[k]&&storUsed()>=storCap()){tk=0;o.full=1}
    if(tk){S.stor[k]=(S.stor[k]||0)+tk;led('got',k,tk);o.m[k]=(o.m[k]||0)+tk;D.sum.m[k]=(D.sum.m[k]||0)+tk}}
   val+=(got-tk)*(ITEMS[k].price||0)}
  const z=Math.max(0,val-r.pc*dt)*DSP_Z+D.zf,zi=F(z);D.zf=z-zi;if(zi){earn('派遣傭金',zi);o.z+=zi;D.sum.z+=zi}
  for(const c of cs){const b=R(r.b[c.id]*dt);if(b>0){o.b+=b;mcGain(c,b,R(b*.65),false)}}}
 D.sum.t+=sec;D.full=o.full;return o}
function dspTick(now=Date.now()){if(!S||!S.dsp||window.__SIM||window.__CHECK)return;if(now-S.dsp.at>=DSP_STEP*1000||now<S.dsp.at)dspSettle(now)}
const dspGot=m=>Object.entries(m).map(([k,n])=>`${ITEMS[k].n} ×${n.toLocaleString()}`).join('、');
const dspSumTxt=o=>`傭金 +${o.z.toLocaleString()} 銀鐘幣${Object.keys(o.m).length?`，帶回 ${dspGot(o.m)}`:''}`;
// 離線收穫畫面的一段
function dspOffHTML(o){if(!o)return'';const lv=o.lv.map(([id,l])=>[mcById(id),l]).filter(x=>x[0]).map(([c,l])=>`${esc(c.name)} Lv ${l}${c.blv>l?` → <b>${c.blv}</b>`:''}`).join('、');
 return`<section class="scard"><h3><span aria-hidden="true">⚑</span>派遣隊・${MAPS[o.map].n}</h3><p>傭金 <b>+${o.z.toLocaleString()}</b> 銀鐘幣</p>${Object.keys(o.m).length?`<div class="offi">${Object.entries(o.m).map(([k,n])=>`<span class="dch">${itIcon(k,22)}<span>${ITEMS[k].n}</span><small>×${n.toLocaleString()}</small></span>`).join('')}</div>`:''}<p class="sub">${lv}</p>${o.full?'<p class="warnt">▲ 倉庫沒有空格，有材料放不進去，改成賣掉了。</p>':''}</section>`}
// ── 出發、更新、召回 ──
function dspBad(ids,map){if(!dspOpen())return`主角到 Lv ${DSP_LV} 才能派遣傭兵`;if(S.pt)return'在別人的隊伍裡不能派遣';if(!ids.length)return'至少選一位傭兵';if(ids.length>DSP_MAX)return`一隊最多 ${DSP_MAX} 人`;if(!dspMapOK(map))return'只能去主角打過的獵場';if(ids.some(i=>{const c=mcById(i);return!c||c.blv>S.blv||S.party.includes(c)}))return'出戰中的傭兵要先改為待命';return''}
function dspGo(ids,map,want){if(dspBad(ids,map))return false;const now=Date.now(),D=S.dsp,same=D&&D.map===map;if(D)dspSettle(now);
 for(const i of ids)mcById(i).on=false;
 S.dsp={map,ids:[...ids],want:cleanWant(map,want),at:now,t0:same?D.t0:now,zf:D?D.zf:0,sum:same?D.sum:{t:0,z:0,m:{}}};syncParty();
 const n=ids.map(i=>mcById(i).name).join('、');log('party',`${n}${same?`照新的安排繼續待在${MAPS[map].n}`:`出發前往${MAPS[map].n}`}${S.dsp.want.length?`，負責採集${S.dsp.want.map(([k,v])=>`${ITEMS[k].n}（補到 ${v}）`).join('、')}`:''}。`,1);return true}
function dspStop(why){const D=S.dsp;if(!D)return;dspSettle();S.dsp=null;const s=D.sum;log('party',`派遣隊從${MAPS[D.map].n}回來了${why?`（${why}）`:''}：這一趟共 ${durTxt(s.t)}，${dspSumTxt(s)}。`,1)}
function dspLeave(id){const D=S.dsp;if(!D||!D.ids.includes(id))return;if(D.ids.length<2)dspStop();else{dspSettle();D.ids=D.ids.filter(i=>i!==id)}}
// ── 介面：傭兵名冊的「派遣」分頁。DD 是還沒送出的安排 ──
let DD=null;
const ddFree=c=>c.blv<=S.blv&&!S.party.includes(c);
function ddGet(){const D=S.dsp,ok=x=>x&&dspMapOK(x.map);if(DD&&ok(DD)){DD.ids=DD.ids.filter(i=>mcById(i)&&(ddFree(mcById(i))));return DD}
 if(D)return DD={map:D.map,ids:[...D.ids],want:D.want.map(x=>[...x])};const L=dspMaps();if(!L.length)return null;
 return DD={map:dspMapOK(S.hunt)?S.hunt:L[L.length-1],ids:S.mcs.filter(ddFree).slice(0,DSP_MAX).map(c=>c.id),want:[]}}
const ddDirty=()=>!S.dsp||!DD||DD.map!==S.dsp.map||DD.ids.join()!==S.dsp.ids.join()||JSON.stringify(DD.want)!==JSON.stringify(S.dsp.want);
function dspHTML(){if(!dspOpen())return`<p class="sub">主角到 Lv ${DSP_LV}，就能把待命的傭兵組成一隊，派去打過的獵場採材料、練等級（現在 Lv ${S.blv}）。</p>`;
 const D=S.dsp,d=ddGet();let h='';
 if(D){const s=D.sum;h+=`<section class="scard dspn"><h3><span aria-hidden="true">⚑</span>派遣中・${MAPS[D.map].n}</h3><p>${dspMcs().map(c=>`${esc(c.name)} <small>Lv ${c.blv}</small>`).join('、')}</p>
  ${D.want.map(([k,n])=>`<div class="dspw">${itIcon(k,24)}<span class="g">${ITEMS[k].n}</span><b class="${own(k)>=n?'up':''}">${own(k).toLocaleString()} / ${n.toLocaleString()}</b><small>${own(k)>=n?'✓ 夠了，用掉會再補':'採集中'}</small></div>`).join('')||'<p class="sub">沒有指定材料，打到的全部賣掉換傭金。</p>'}
  <p class="sub">這一趟已經 ${durTxt(s.t)}：${dspSumTxt(s)}。收穫每分鐘直接入帳，關掉遊戲也會繼續，最多補算 24 小時。</p>${D.full?'<p class="warnt">▲ 倉庫沒有空格，有材料放不進去，先賣掉了。</p>':''}<div class="crow">${B('dspstop','召回派遣隊')}</div></section>`}
 if(!S.mcs.length)return h+'<p class="sub">還沒有傭兵，先到「雇用」找人。</p>';
 if(!d)return h+'<p class="sub">還沒有打過任何獵場。</p>';
 const bad=dspBad(d.ids,d.map),r=bad?null:dspRate(d.ids,d.map),M=dspMats(d.map),W=new Map(d.want),com=M.filter(k=>!dspRare(k)),rar=M.filter(dspRare);
 const chip=k=>`<button type="button" class="chip" data-a="dspm" data-k="${k}" aria-pressed="${W.has(k)}" ${!W.has(k)&&W.size>=DSP_WANT?'disabled':''}>${ITEMS[k].n}<small>${r&&r.m[k]?` 約 ${big(r.m[k]*3600*(dspRare(k)?DSP_HALF:1))}／時`:''}</small></button>`;
 h+=`<section class="scard"><h3><span aria-hidden="true">✎</span>${D?'調整派遣':'安排派遣'}</h3>
 <p class="sub">經驗全歸派遣的傭兵；指定的材料直接進你的倉庫，補到目標量為止；其他掉落由傭兵賣掉，扣掉藥水錢後你拿 ${DSP_Z*100}% 當傭金。不會帶回裝備、卡片和首領材料。</p>
 <h4>1. 派誰去 <small>${d.ids.length} / ${DSP_MAX}</small></h4><div class="crow">${S.mcs.map(c=>{const f=ddFree(c),on=d.ids.includes(c.id);return`<button type="button" class="chip" data-a="dspid" data-k="${c.id}" aria-pressed="${on}" ${!f||!on&&d.ids.length>=DSP_MAX?'disabled':''}>${esc(c.name)} <small>Lv ${c.blv} ${mcCn(c)}${S.party.includes(c)?'・出戰中':c.blv>S.blv?'・等級比主角高':''}</small></button>`}).join('')}</div>
 ${S.mcs.some(c=>!ddFree(c)&&S.party.includes(c))?'<p class="sub">出戰中的傭兵要先到「我的傭兵」改為待命。</p>':''}${d.ids.some(i=>mcTodo(mcById(i)))?'<p class="warnt">▲ 有人的屬性點或技能點還沒分配，先配好會打得更快。</p>':''}
 <h4>2. 去哪裡 <small>只列出主角打過的獵場</small></h4><select id="dspMap" data-dsp="map" aria-label="派遣的獵場">${dspMaps().map(id=>`<option value="${id}" ${id===d.map?'selected':''}>${MAPS[id].n}（Lv ${mRange(id).join('–')}）</option>`).join('')}</select>
 <h4>3. 採什麼 <small>${W.size} / ${DSP_WANT}</small></h4><div class="crow">${com.map(chip).join('')}</div><details class="hfold" ${dk('dsprare')}><summary>稀有材料<small>帶回打到的一半</small></summary><div class="crow">${rar.map(chip).join('')}</div></details>
 ${d.want.map(([k,n])=>`<div class="dspw">${itIcon(k,24)}<span class="g">${ITEMS[k].n}<small>・現有 ${own(k).toLocaleString()}</small></span><label>補到 <input class="num" type="number" inputmode="numeric" min="1" max="${DSP_CAP}" value="${n}" data-dsp="n" data-k="${k}" aria-label="${ITEMS[k].n}的目標量"> 個</label></div>`).join('')}
 ${r?`<div class="dspe"><b>預估每小時</b><p>打倒 ${R(r.kps*3600).toLocaleString()} 隻・每人經驗約 ${big(Math.max(...Object.values(r.b))*3600)}・沒指定材料時傭金約 ${big(Math.max(0,r.z+Object.entries(r.m).reduce((a,[k,n])=>a+n*(ITEMS[k].price||0),0)-r.pc)*3600*DSP_Z)}</p>${r.dth*3600>=2?`<p class="warnt">▲ 這裡對他們太危險，每小時約倒下 ${R(r.dth*3600)} 次，效率會很差。換一張等級低的獵場，或帶上坦克和輔助。</p>`:''}</div>`:''}
 ${bad?`<p class="warnt">▲ ${bad}。</p>`:''}<div class="crow">${B('dspgo',D?(d.map===D.map?'更新安排':'改去這裡'):'出發','',!!bad||!ddDirty(),'btn pri')}${D&&ddDirty()?B('dspundo','還原'):''}</div></section>`;
 return h}
// 缺的材料派人去採：挑能採到最多種的獵場，正在派遣的優先
function dspPlan(need){if(!dspOpen()||!S.mcs.length||S.pt)return null;const ks=Object.keys(need).filter(k=>own(k)<need[k]);if(!ks.length)return null;let b=null;
 for(const id of dspMaps()){const M=dspMats(id),L=ks.filter(k=>M.includes(k)),c=L.filter(k=>!dspRare(k));if(!c.length&&!L.length)continue;const v=c.length*100+L.length*10+(S.dsp&&S.dsp.map===id?5:0)-Math.abs(mRange(id)[1]-S.blv)/100;if(!b||v>b.v)b={v,id,L:[...c,...L.filter(dspRare)]}}return b}
const dspBtn=need=>{const p=dspPlan(need);return p?B('dspfrom','派傭兵去採',`data-k="${Object.entries(need).map(([k,n])=>k+':'+n).join()}" title="去${MAPS[p.id].n}採${p.L.map(k=>ITEMS[k].n).join('、')}"`):''};
function dspFrom(s){const need={};for(const e of String(s).split(',')){const[k,n]=e.split(':');if(ITEMS[k])need[k]=+n||1}const p=dspPlan(need);if(!p)return;DD=null;const d=ddGet();if(!d)return;
 if(d.map!==p.id){d.map=p.id;d.want=[]}const w=new Map(d.want);for(const k of p.L.slice().reverse()){const n=clamp(Math.max(need[k],w.get(k)||0),1,DSP_CAP);w.delete(k);d.want=[[k,n],...[...w]];w.clear();d.want.forEach(x=>w.set(...x))}
 d.want=d.want.slice(0,DSP_WANT);if(d.want.some(x=>dspRare(x[0])))openD.add('dsprare');mcList='dsp';setWho('_merc');openP('char');$('db').scrollTop=0}
function dspAct(a,k){switch(a){
 case'dspid':{const d=ddGet(),i=d.ids.indexOf(k);if(i>=0)d.ids.splice(i,1);else if(d.ids.length<DSP_MAX&&mcById(k)&&ddFree(mcById(k)))d.ids.push(k);break}
 case'dspm':{const d=ddGet(),i=d.want.findIndex(x=>x[0]===k);if(i>=0)d.want.splice(i,1);else if(d.want.length<DSP_WANT)d.want.push([k,DSP_DEF]);break}
 case'dspgo':{const d=ddGet();if(d&&dspGo(d.ids,d.map,d.want))DD=null;break}
 case'dspundo':DD=null;break;
 case'dspstop':dspStop();DD=null;break;
 case'dspfrom':dspFrom(k);break;
 default:return false}
 return true}
if(typeof document!=='undefined')document.addEventListener('change',e=>{const t=e.target,x=t&&t.dataset&&t.dataset.dsp;if(!S||!x||!DD)return;
 if(x==='map'&&dspMapOK(t.value)){DD.map=t.value;DD.want=cleanWant(DD.map,DD.want);t.blur()}else if(x==='n'){const w=DD.want.find(q=>q[0]===t.dataset.k);if(w)w[1]=clamp(F(+t.value)||DSP_DEF,1,DSP_CAP)}else return;
 setTimeout(()=>{if(P==='char')paint('refresh')},0)});
