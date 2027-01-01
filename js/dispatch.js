/* ---------- 派遣傭兵 ----------
 待命的傭兵組成一隊，自己去主角打過的獵場掛機。沒有另外跑一張地圖：用離線引擎的簡化模擬算出每秒擊殺，
 再依真實時間結算（畫面開著時每分鐘一次，離線回來時一次補算，最多 24 小時），以後接伺服器也不必背景計算。
 收穫：經驗全歸傭兵；清單上的材料直接進倉庫，補到目標量為止（目標量 0 代表無上限）；其餘由傭兵賣掉，扣掉藥水錢後主角拿 DSP_Z 當傭金。
 最多 DSP_SQ 隊，合計 DSP_MAX 人，各自有獵場和採集清單。
 S.dsps：每隊一筆 {map, ids, want:[[材料, 目標量]…], at 上次結算的時間, t0 出發時間, zf 不滿一枚的零頭, sum 累計} */
const DSP_LV=45,DSP_MAX=4,DSP_SQ=2,DSP_WANT=3,DSP_Z=.25,DSP_HALF=.5,DSP_CAP=99999,DSP_DEF=200,DSP_STEP=60;
const dspOpen=()=>S.blv>=DSP_LV||!!S.reb;
const dspN=n=>n===0||n==='0'?0:clamp(F(+n)||DSP_DEF,1,DSP_CAP),dspNT=n=>n?n.toLocaleString():'無上限',dspFull=(k,n)=>n>0&&own(k)>=n;
// 派遣帶回的材料：S.dmat[材料] 記還剩幾個。製作、強化時先用這些；賣出時先賣自己打的（原價），賣到派遣的才只拿 DSP_Z
const dmN=k=>Math.min((S.dmat&&S.dmat[k])||0,own(k));
const dmUse=(k,n)=>{if(!S.dmat||!S.dmat[k])return;const d=dmN(k)-n;if(d>0)S.dmat[k]=d;else delete S.dmat[k]};
// 賣 n 個值多少（要在扣掉數量之前算）；sellZ 會順便扣掉派遣的份
const dmSold=(k,n)=>Math.max(0,n-(own(k)-dmN(k))),matZ=(k,n)=>{const p=IT(k).price||0,d=dmN(k)?dmSold(k,n):0;return p*(n-d)+F(p*d*DSP_Z)};
const sellZ=(k,n)=>{const z=matZ(k,n);if(dmN(k))dmUse(k,dmSold(k,n));return z};
const dspAll=()=>S.dsps||[],dspOf=c=>dspAll().find(D=>D.ids.includes(c.id)),dspIn=c=>!!dspOf(c);
const dspMcs=()=>dspAll().flatMap(D=>D.ids).map(mcById).filter(Boolean);
const dspRare=k=>k==='coin'||k==='stone'||k.startsWith('cr_');
const dspMapOK=id=>!!MAPS[id]&&!MAPS[id].town&&!MAPS[id].tower&&!!(S.mst[id]&&S.mst[id].k>0);
const dspMaps=()=>Object.keys(MAPS).filter(dspMapOK).sort((a,b)=>mRange(a)[0]-mRange(b)[0]);
// 這張獵場可以指定的材料（一般魔物會掉的，加上菁英的淬火石、變種的屬性結晶）
const dspMats=id=>[...new Set(MAPS[id].m.flatMap(m=>MON[m].d.map(d=>d[0])).filter(k=>ITEMS[k]&&ITEMS[k].t==='mat'&&!ITEMS[k].rare)),'stone',...ELS.map(e=>'cr_'+EL_ID[e])];
const cleanWant=(id,w)=>{const M=dspMats(id),s=new Set();return(Array.isArray(w)?w:[]).filter(x=>Array.isArray(x)&&M.includes(x[0])&&!s.has(x[0])&&s.add(x[0])).slice(0,DSP_WANT).map(([k,n])=>[k,dspN(n)])};
function cleanDsp(){const L=Array.isArray(S.dsps)?S.dsps:S.dsp?[S.dsp]:[],now=Date.now(),used=new Set();delete S.dsp;S.dsps=[];
 for(const d of L.slice(0,DSP_SQ)){if(!d||!MAPS[d.map]||MAPS[d.map].town)continue;const ids=(Array.isArray(d.ids)?d.ids:[]).filter(i=>mcById(i)&&!used.has(i)).slice(0,DSP_MAX-used.size);if(!ids.length)continue;ids.forEach(i=>used.add(i));
  const s=d.sum||{};S.dsps.push({map:d.map,ids,want:cleanWant(d.map,d.want),at:Math.min(+d.at||now,now),t0:Math.min(+d.t0||now,now),zf:+d.zf||0,sum:{t:+s.t||0,z:+s.z||0,m:s.m&&typeof s.m==='object'?s.m:{}}})}}
// ── 效率：把整隊當成一支獨立的隊伍跑簡化模擬。等級、屬性、技能、裝備、行動方針都沒變時沿用，不重算；亂數種子固定，數字的差別才是真的差別 ──
const DSP_P=new Map();
const dspSig=(ids,map)=>JSON.stringify([map,S.reb||0,S.tal||0,S.set.sup,ids.map(mcById).map(c=>[c.id,c.cls,c.adv?c.route:'',c.blv,c.jlv,c.stats,c.skills,eqOf(c),c.set])]);
function dspProf(ids,map){const cs=ids.map(mcById).filter(Boolean);if(!cs.length||!MAPS[map])return null;
 const lv=cs.reduce((a,c)=>a+c.blv,0)/cs.length,sig=dspSig(ids,map),o=DSP_P.get(sig);if(o)return o;
 const S0=S,A0=A,Q0=Q,L=[...cs].sort((a,b)=>formRank(a)-formRank(b)||b.blv-a.blv),cp=c=>({...c,stats:{...c.stats},skills:{...c.skills},eq:{...c.eq},buffs:{},ail:null,dead:false,rt:0}),c=cp(L[0]),S1={...S0};
 for(const k of MC_KEYS)if(k in c)S1[k]=c[k];else delete S1[k];
 S1.id='me';S1.party=L.slice(1).map(cp);S1.mcs=S1.party;S1.form=['me',...S1.party.map(x=>x.id)];S1.dsps=[];S1.pt=null;S1.bbk=null;S1.snap={};S1.wl={};S1.ibuf={};S1.pbuffs={};S1.map=S1.hunt=map;S1.lv=S1.blv;
 S1.set={...c.set,sup:S0.set.sup.map(r=>({...r})),tidy:true,autoSell:true,autoReturn:true,noElite:false,noVar:false,pri:{},tgt:'near'};
 let r=null,dm=1,sg=0;S=S1;Q=null;derClearCache();const m0=MUTE;MUTE=true;
 try{for(const x of[S,...S.party]){const d=der(x);x.hp=d.maxhp;x.sp=d.maxsp}
  r=offWithRng(hsh(map+'#'+ids.join()),()=>_sim1DAvg(map,false));const d=der();dm=(1+d.b.luk*.005)*(1+d.drop);sg=S.adv?2:(mft(map).dens||1)>1?1:0}
 finally{S=S0;A=A0;Q=Q0;MUTE=m0;derClearCache()}
 if(!r)return null;const tot=Object.values(r.km).reduce((a,b)=>a+b,0),kc=tot>OFF_KPS[sg]?OFF_KPS[sg]/tot:1,km={},pu={};for(const k in r.km)km[k]=r.km[k]*kc;for(const k in r.pu)pu[k]=r.pu[k]*kc;
 const p={lv,km,pu,dth:r.dth*kc,dm,ld:L[0].blv};if(DSP_P.size>60)DSP_P.clear();DSP_P.set(sig,p);return p}
// 每秒期望值：各材料幾個、其他東西值多少錢、藥水花多少、每位傭兵多少經驗
function dspRate(ids,map){const p=dspProf(ids,map);if(!p)return null;const cs=ids.map(mcById).filter(Boolean),N=cs.length,m={};let z=0,b={},kps=0;const f=mft(map),mxp=MAPS[map].xp||1,rebM=1+REB_EXP*(S.reb||0),ds=cs.map(c=>der(c).exp||0);cs.forEach(c=>b[c.id]=0);
 for(const key in p.km){const[id,kind,vr]=key.split('|'),T=MON[id],r=p.km[key];if(!T||kind==='boss')continue;kps+=r;const kg=KG(T.lv)*mcRw(T.lv,N),em=(kind==='elite'?eliteD(T.lv):1)*kg,luk=p.dm*(f.drop||1)*GAP_DROP(T.lv-p.ld);
  for(const[it,rate,qty]of T.d){const I=ITEMS[it];if(!I||I.t==='card'||I.rare||I.uniq)continue;const n=r*rate*luk*em*(qty||1);if(I.t==='mat')m[it]=(m[it]||0)+n;else z+=n*(I.price||0)}
  if(kind==='elite')m.stone=(m.stone||0)+r*.15*em;if(vr&&EL_ID[vr])m['cr_'+EL_ID[vr]]=(m['cr_'+EL_ID[vr]]||0)+r*.45*em;
  const x=(kind==='elite'?eliteX(T.lv):1)*(vr?1.5:1)*kg*(f.exp||1)*mxp*rebM;cs.forEach((c,i)=>b[c.id]+=r*mEXP(T.lv)*lvMul(T.lv,c.blv)*x*(1+ds[i]))}
 let pc=0;for(const k in p.pu)pc+=p.pu[k]*(ITEMS[k].buy||0);
 return{m,z,pc,b,kps,dth:p.dth}}
// 照採集清單算接下來一小時：帶回哪些材料、剩下賣掉的傭金
function dspNext(r,want){const m={};let v=r.z*3600;for(const k in r.m){const n=r.m[k]*3600,w=want.find(x=>x[0]===k),tk=w?Math.min(w[1]?Math.max(0,w[1]-own(k)):Infinity,dspRare(k)?n*DSP_HALF:n):0;if(tk>=.05)m[k]=tk;v+=(n-tk)*(ITEMS[k].price||0)}return{m,z:Math.max(0,v-r.pc*3600)*DSP_Z}}
// ── 結算到 now；回傳這次的收穫 ──
// 各隊分別結算；回傳每隊的收穫，都沒有就是 null
function dspSettle(now=Date.now()){if(!S||S.pt)return null;const L=[...dspAll()].map(D=>dspSet1(D,now)).filter(Boolean);return L.length?L:null}
function dspSet1(D,now){let sec=(now-D.at)/1000;if(!(sec>=1)){if(sec<0)D.at=now;return null}
 sec=Math.min(sec,OFF_MAX);D.at=now;const cs=D.ids.map(mcById).filter(Boolean);if(!cs.length){S.dsps=dspAll().filter(x=>x!==D);return null}
 const o={map:D.map,t:sec,z:0,m:{},lv:cs.map(c=>[c.id,c.blv]),b:0,full:0,dth:0};
 for(let rem=sec;rem>.5;){const dt=Math.min(rem,3600);rem-=dt;const r=dspRate(D.ids,D.map);if(!r)break;let val=r.z*dt;o.dth+=r.dth*dt;
  for(const k in r.m){const got=oPois(r.m[k]*dt);if(!got)continue;let tk=0;const w=D.want.find(x=>x[0]===k);
   if(w){tk=Math.min(w[1]?Math.max(0,w[1]-own(k)):Infinity,dspRare(k)?oBinom(got,DSP_HALF):got);if(tk&&!S.stor[k]&&storUsed()>=storCap()){tk=0;o.full=1}
    if(tk){(S.dmat=S.dmat||{})[k]=dmN(k)+tk;S.stor[k]=(S.stor[k]||0)+tk;led('got',k,tk);o.m[k]=(o.m[k]||0)+tk;D.sum.m[k]=(D.sum.m[k]||0)+tk}}
   val+=(got-tk)*(ITEMS[k].price||0)}
  const z=Math.max(0,val-r.pc*dt)*DSP_Z+D.zf,zi=F(z);D.zf=z-zi;if(zi){earn('派遣傭金',zi);o.z+=zi;D.sum.z+=zi}
  for(const c of cs){const b=R(r.b[c.id]*dt);if(b>0){o.b+=b;mcGain(c,b,R(b*.65),false)}}}
 D.sum.t+=sec;D.full=o.full;return o}
function dspTick(now=Date.now()){if(!S||!dspAll().length||window.__SIM||window.__CHECK)return;if(dspAll().some(D=>now-D.at>=DSP_STEP*1000||now<D.at))dspSettle(now)}
const dspGot=m=>Object.entries(m).map(([k,n])=>`${ITEMS[k].n} ×${n.toLocaleString()}`).join('、');
const dspSumTxt=o=>`傭金 +${o.z.toLocaleString()} 銀鐘幣${Object.keys(o.m).length?`，帶回 ${dspGot(o.m)}`:''}`;
// 離線收穫畫面的一段
const dspOffHTML=L=>(L||[]).map(dspOff1).join('');
function dspOff1(o){const lv=o.lv.map(([id,l])=>[mcById(id),l]).filter(x=>x[0]).map(([c,l])=>`${esc(c.name)} Lv ${l}${c.blv>l?` → <b>${c.blv}</b>`:''}`).join('、');
 return`<section class="scard"><h3><span aria-hidden="true">⚑</span>派遣・${MAPS[o.map].n}</h3><p>傭金 <b>+${o.z.toLocaleString()}</b> 銀鐘幣</p>${Object.keys(o.m).length?`<div class="offi">${Object.entries(o.m).map(([k,n])=>`<span class="dch">${itIcon(k,22)}<span>${ITEMS[k].n}</span><small>×${n.toLocaleString()}</small></span>`).join('')}</div>`:''}<p class="sub">${lv}</p>${o.full?'<p class="warnt">▲ 倉庫沒有空格，有材料放不進去，改成賣掉了。</p>':''}</section>`}
// ── 出發、更新、召回。d 是安排：{q 第幾隊（等於目前隊數就是新的一隊）, map, ids, want} ──
const dspRest=d=>dspAll().filter((D,i)=>i!==d.q).flatMap(D=>D.ids).filter(i=>!d.ids.includes(i)).length;   // 其他隊伍留下的人數
function dspBad(d){if(!dspOpen())return`主角到 Lv ${DSP_LV} 才能派遣傭兵`;if(S.pt)return'在別人的隊伍裡不能派遣';if(d.q>=DSP_SQ)return`最多 ${DSP_SQ} 隊`;if(!d.ids.length)return'至少選一位傭兵';if(d.ids.length+dspRest(d)>DSP_MAX)return`各隊合計最多 ${DSP_MAX} 人`;if(!dspMapOK(d.map))return'只能去主角打過的獵場';if(d.ids.some(i=>{const c=mcById(i);return!c||c.blv>S.blv||S.party.includes(c)}))return'出戰中的傭兵要先改為待命';return''}
function dspGo(d){if(dspBad(d))return false;const now=Date.now();dspSettle(now);const D=dspAll()[d.q],same=D&&D.map===d.map,nm=i=>mcById(i).name;
 for(const X of[...dspAll()])if(X!==D&&X.ids.some(i=>d.ids.includes(i))){const r=X.ids.filter(i=>!d.ids.includes(i));if(r.length)X.ids=r;else dspStop('改編到另一隊',X)}
 for(const i of d.ids)mcById(i).on=false;
 const N={map:d.map,ids:[...d.ids],want:cleanWant(d.map,d.want),at:now,t0:same?D.t0:now,zf:D?D.zf:0,sum:same?D.sum:{t:0,z:0,m:{}}};
 const at=D?dspAll().indexOf(D):-1;if(at>=0)S.dsps[at]=N;else S.dsps.push(N);syncParty();
 log('party',`${d.ids.map(nm).join('、')}${same?`照新的安排繼續待在${MAPS[d.map].n}`:`出發前往${MAPS[d.map].n}`}${N.want.length?`，負責採集${N.want.map(([k,v])=>`${ITEMS[k].n}（${v?`補到 ${v}`:'無上限'}）`).join('、')}`:''}。`,1);return true}
// 沒指定哪一隊就全部召回
function dspStop(why,D){if(!D){for(const X of[...dspAll()])dspStop(why,X);return}if(!dspAll().includes(D))return;dspSet1(D,Date.now());S.dsps=S.dsps.filter(x=>x!==D);const s=D.sum;log('party',`去${MAPS[D.map].n}的派遣隊回來了${why?`（${why}）`:''}：這一趟共 ${durTxt(s.t)}，${dspSumTxt(s)}。`,1)}
function dspLeave(id){const D=dspAll().find(x=>x.ids.includes(id));if(!D)return;if(D.ids.length<2)dspStop('',D);else{dspSet1(D,Date.now());D.ids=D.ids.filter(i=>i!==id)}}
// ── 介面：傭兵名冊的「派遣」分頁。DD 是還沒送出的安排 ──
let DD=null;
const ddFree=c=>c.blv<=S.blv&&!S.party.includes(c);
const ddFrom=q=>{const D=dspAll()[q];return{q,map:D.map,ids:[...D.ids],want:D.want.map(x=>[...x])}};
// 新的一隊：先排進還沒派出去的待命傭兵
function ddNew(map){const L=dspMaps();if(!L.length)return null;const n=DSP_MAX-dspMcs().length;return{q:dspAll().length,map:map||(dspMapOK(S.hunt)?S.hunt:L[L.length-1]),ids:S.mcs.filter(c=>ddFree(c)&&!dspIn(c)).slice(0,n).map(c=>c.id),want:[]}}
// 要去某張獵場：已經有隊伍在那裡就調整那一隊，還能開新隊就開，滿了改最後一隊
function ddFor(map){const L=dspAll(),q=L.findIndex(D=>D.map===map);if(q>=0)return ddFrom(q);if(L.length<DSP_SQ)return ddNew(map);const d=ddFrom(L.length-1);d.map=map;d.want=[];return d}
function ddGet(){if(DD&&dspMapOK(DD.map)&&DD.q<=dspAll().length&&DD.q<DSP_SQ){DD.ids=DD.ids.filter(i=>mcById(i)&&ddFree(mcById(i)));return DD}return DD=dspAll().length?ddFrom(0):ddNew()}
const ddDirty=()=>{const D=DD&&dspAll()[DD.q];return!D||DD.map!==D.map||DD.ids.join()!==D.ids.join()||JSON.stringify(DD.want)!==JSON.stringify(D.want)};
function dspHTML(){if(!dspOpen())return`<p class="sub">主角到 Lv ${DSP_LV}，就能把待命的傭兵分成最多兩隊，派去打過的獵場採材料、練等級（現在 Lv ${S.blv}）。</p>`;
 const d=ddGet(),A_=dspAll(),D=d&&A_[d.q],No=q=>`第 ${q+1} 隊`;let h='';
 A_.forEach((D,q)=>{const s=D.sum;h+=`<section class="scard dspn"><h3><span aria-hidden="true">⚑</span>${No(q)}・${MAPS[D.map].n}</h3><p>${D.ids.map(mcById).filter(Boolean).map(c=>`${esc(c.name)} <small>Lv ${c.blv}</small>`).join('、')}</p>
  ${D.want.map(([k,n])=>`<div class="dspw">${itIcon(k,24)}<span class="g">${ITEMS[k].n}</span><b class="${dspFull(k,n)?'up':''}">${own(k).toLocaleString()} / ${dspNT(n)}</b><small>${dspFull(k,n)?'✓ 夠了，用掉會再補':'採集中'}</small></div>`).join('')||'<p class="sub">沒有指定材料，打到的全部賣掉換傭金。</p>'}
  <p class="sub">這一趟已經 ${durTxt(s.t)}：${dspSumTxt(s)}。</p>${D.full?'<p class="warnt">▲ 倉庫沒有空格，有材料放不進去，先賣掉了。</p>':''}<div class="crow">${B('dspedit',d&&d.q===q?'調整中（在下面）':'調整這隊',`data-k="${q}"`,!!(d&&d.q===q))}${B('dspstop','召回',`data-k="${q}"`)}</div></section>`});
 if(A_.length)h+=`<p class="sub">收穫每分鐘直接入帳，關掉遊戲也會繼續，最多補算 24 小時。</p>${A_.length<DSP_SQ?`<div class="crow">${B('dspnew',d&&d.q===A_.length?'正在安排第 2 隊（在下面）':'再派一隊','',!!(d&&d.q===A_.length),'btn pri')}<small class="sub">各隊合計最多 ${DSP_MAX} 人，可以去不同的獵場。</small></div>`:''}`;
 if(!S.mcs.length)return h+'<p class="sub">還沒有傭兵，先到「雇用」找人。</p>';
 if(!d)return h+'<p class="sub">還沒有打過任何獵場。</p>';
 const tot=d.ids.length+dspRest(d),bad=dspBad(d),r=bad?null:dspRate(d.ids,d.map),nx=r&&dspNext(r,d.want),M=dspMats(d.map),W=new Map(d.want),com=M.filter(k=>!dspRare(k)),rar=M.filter(dspRare);
 const chip=k=>`<button type="button" class="chip" data-a="dspm" data-k="${k}" aria-pressed="${W.has(k)}" ${!W.has(k)&&W.size>=DSP_WANT?'disabled':''}>${ITEMS[k].n}<small>${r&&r.m[k]?` 約 ${big(r.m[k]*3600*(dspRare(k)?DSP_HALF:1))}／時`:''}</small></button>`;
 h+=`<section class="scard" id="dspEd" style="scroll-margin-top:110px"><h3><span aria-hidden="true">✎</span>${D?`調整${No(d.q)}`:A_.length?`安排${No(d.q)}`:'安排派遣'}</h3>
 <p class="sub">經驗全歸派遣的傭兵；指定的材料直接進你的倉庫，補到目標量為止，選「無上限」就一直收，製作和強化可以全數使用，拿去賣則和傭金一樣只拿 ${DSP_Z*100}%；其他掉落由傭兵賣掉，扣掉藥水錢後你拿 ${DSP_Z*100}%。不會帶回裝備、卡片和首領材料。</p>
 <h4>1. 派誰去 <small>${d.ids.length} 人・各隊合計 ${tot} / ${DSP_MAX}</small></h4><div class="crow">${S.mcs.map(c=>{const f=ddFree(c),on=d.ids.includes(c.id),X=dspOf(c),xq=X?A_.indexOf(X):-1,ot=X&&xq!==d.q;return`<button type="button" class="chip" data-a="dspid" data-k="${c.id}" aria-pressed="${on}" ${!f||!on&&!ot&&tot>=DSP_MAX?'disabled':''}>${esc(c.name)} <small>Lv ${c.blv} ${mcCn(c)}${S.party.includes(c)?'・出戰中':c.blv>S.blv?'・等級比主角高':ot?`・${on?'從':''}${No(xq)}${on?'調來':''}`:''}</small></button>`}).join('')}</div>
 ${!D&&A_.length&&!d.ids.length?'<p class="sub">點選其他隊伍的傭兵，可以把他調過來。</p>':''} ${S.mcs.some(c=>!ddFree(c)&&S.party.includes(c))?'<p class="sub">出戰中的傭兵要先到「我的傭兵」改為待命。</p>':''}${d.ids.some(i=>mcTodo(mcById(i)))?'<p class="warnt">▲ 有人的屬性點或技能點還沒分配，先配好會打得更快。</p>':''}
 <h4>2. 去哪裡 <small>只列出主角打過的獵場</small></h4><select id="dspMap" data-dsp="map" aria-label="派遣的獵場">${dspMaps().map(id=>`<option value="${id}" ${id===d.map?'selected':''}>${MAPS[id].n}（Lv ${mRange(id).join('–')}）</option>`).join('')}</select>
 <h4>3. 採什麼 <small>${W.size} / ${DSP_WANT}</small></h4><div class="crow">${com.map(chip).join('')}</div><details class="hfold" ${dk('dsprare')}><summary>稀有材料<small>帶回打到的一半</small></summary><div class="crow">${rar.map(chip).join('')}</div></details>
 ${d.want.map(([k,n])=>`<div class="dspw">${itIcon(k,24)}<span class="g">${ITEMS[k].n}<small>・現有 ${own(k).toLocaleString()}</small></span>${n?`<label>補到 <input class="num" type="number" inputmode="numeric" min="1" max="${DSP_CAP}" value="${n}" data-dsp="n" data-k="${k}" aria-label="${ITEMS[k].n}的目標量"> 個</label>`:''}<button type="button" class="chip" data-a="dspinf" data-k="${k}" aria-pressed="${!n}" aria-label="${ITEMS[k].n}無上限">無上限</button></div>`).join('')}
 ${r?`<div class="dspe"><b>預估接下來一小時</b><p>打倒 ${R(r.kps*3600).toLocaleString()} 隻・每人經驗約 ${big(Math.max(...Object.values(r.b))*3600)}</p><p>傭金約 <b>${big(nx.z)}</b>${Object.keys(nx.m).length?`，另帶回 ${Object.entries(nx.m).map(([k,n])=>`${ITEMS[k].n}約 ${n>=10?R(n).toLocaleString():n.toFixed(1)} 個`).join('、')}`:d.want.length?'；指定的材料都夠了，打到的全部賣掉':''}</p>${r.dth*3600>=2?`<p class="warnt">▲ 這裡對他們太危險，每小時約倒下 ${R(r.dth*3600)} 次，效率會很差。換一張等級低的獵場，或帶上坦克和輔助。</p>`:''}</div>`:''}
 ${bad?`<p class="warnt">▲ ${bad}。</p>`:''}<div class="crow">${B('dspgo',D?(d.map===D.map?'更新安排':'改去這裡'):'出發','',!!bad||!ddDirty(),'btn pri')}${D&&ddDirty()?B('dspundo','還原'):''}</div></section>`;
 return h}
// 缺的材料派人去採：挑能採到最多種的獵場，正在派遣的優先
function dspPlan(need){if(!dspOpen()||!S.mcs.length||S.pt)return null;const ks=Object.keys(need).filter(k=>own(k)<need[k]);if(!ks.length)return null;let b=null;
 for(const id of dspMaps()){const M=dspMats(id),L=ks.filter(k=>M.includes(k)),c=L.filter(k=>!dspRare(k));if(!c.length&&!L.length)continue;const v=c.length*100+L.length*10+(dspAll().some(D=>D.map===id)?5:0)-Math.abs(mRange(id)[1]-S.blv)/100;if(!b||v>b.v)b={v,id,L:[...c,...L.filter(dspRare)]}}return b}
// 掉落出處每一列的「派遣」：魔物在這張獵場會掉、主角也打過才能按；回傳 [按鈕, 補充說明]
function dspDrop(k,map){if(!dspOpen()||!S.mcs.length||S.pt||!dspMats(map).includes(k))return['',''];if(!dspMapOK(map))return[B('dspto','派遣','',true,'btn sm'),'主角打過這裡才能派遣'];
 const on=dspAll().some(D=>D.map===map&&D.want.some(x=>x[0]===k));return[B('dspto',on?'派遣中':'派遣',`data-k="${map}|${k}" title="派傭兵去${MAPS[map].n}採${ITEMS[k].n}"`,false,'btn sm'),'']}
const dspBtn=need=>{const p=dspPlan(need);return p?B('dspfrom','派傭兵去採',`data-k="${Object.entries(need).map(([k,n])=>k+':'+n).join()}" title="去${MAPS[p.id].n}採${p.L.map(k=>ITEMS[k].n).join('、')}"`):''};
function dspFrom(s){const need={};for(const e of String(s).split(',')){const[k,n]=e.split(':');if(ITEMS[k])need[k]=+n||1}const p=dspPlan(need);if(!p)return;dspOpenAt(p.id,p.L,need)}
// 打開派遣分頁，帶入獵場和要採的材料
function dspOpenAt(map,L,need){const d=DD=ddFor(map);if(!d)return;const w=new Map(d.want);for(const k of L.slice().reverse()){const n=w.get(k)===0?0:clamp(Math.max(need[k],w.get(k)||0),1,DSP_CAP);w.delete(k);d.want=[[k,n],...[...w]];w.clear();d.want.forEach(x=>w.set(...x))}
 d.want=d.want.slice(0,DSP_WANT);if(d.want.some(x=>dspRare(x[0])))openD.add('dsprare');mcList='dsp';setWho('_merc');openP('char');$('db').scrollTop=0;dspSeek()}
// 已經有隊伍時，捲到下面的安排區
const dspSeek=()=>setTimeout(()=>{const e=$('dspEd');if(e&&dspAll().length)e.scrollIntoView({block:'start'})},0);
function dspAct(a,k){switch(a){
 case'dspid':{const d=ddGet(),i=d.ids.indexOf(k);if(i>=0)d.ids.splice(i,1);else if(mcById(k)&&ddFree(mcById(k))){d.ids.push(k);if(d.ids.length+dspRest(d)>DSP_MAX)d.ids.pop()}break}
 case'dspm':{const d=ddGet(),i=d.want.findIndex(x=>x[0]===k);if(i>=0)d.want.splice(i,1);else if(d.want.length<DSP_WANT)d.want.push([k,DSP_DEF]);break}
 case'dspinf':{const d=ddGet(),w=d.want.find(x=>x[0]===k);if(w)w[1]=w[1]?0:DSP_DEF;break}
 case'dspgo':{const d=ddGet();if(d&&dspGo(d))DD=null;break}
 case'dspundo':{const q=DD?DD.q:0;DD=dspAll()[q]?ddFrom(q):null;break}
 case'dspedit':if(dspAll()[+k]){DD=ddFrom(+k);dspSeek()}break;
 case'dspnew':if(dspAll().length<DSP_SQ){DD=ddNew();dspSeek()}break;
 case'dspstop':if(dspAll()[+k])dspStop('',dspAll()[+k]);DD=null;break;
 case'dspto':{const[m,i]=String(k).split('|');if(dspOpen()&&S.mcs.length&&dspMapOK(m)&&dspMats(m).includes(i)){if(typeof closeDropPop==='function')closeDropPop();dspOpenAt(m,[i],{[i]:DSP_DEF})}break}
 case'dspfrom':dspFrom(k);break;
 default:return false}
 return true}
if(typeof document!=='undefined')document.addEventListener('change',e=>{const t=e.target,x=t&&t.dataset&&t.dataset.dsp;if(!S||!x||!DD)return;
 if(x==='map'&&dspMapOK(t.value)){DD.map=t.value;DD.want=cleanWant(DD.map,DD.want);t.blur()}else if(x==='n'){const w=DD.want.find(q=>q[0]===t.dataset.k);if(w)w[1]=clamp(F(+t.value)||DSP_DEF,1,DSP_CAP)}else return;
 setTimeout(()=>{if(P==='char')paint('refresh')},0)});
