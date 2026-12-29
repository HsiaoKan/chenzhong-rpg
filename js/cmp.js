/* ---------- 裝備比較 ----------
 在行囊或倉庫點一件裝備，會蓋上一層比較畫面（#cmp，和視窗一樣大，不會推動後面的清單）：
 上面選要和誰比，中間左右對照和能力變化，下面換上、賣掉、存取。只負責顯示，不影響回城整理的規則。 */
let CMP=null;            // {k 物品鍵, src 'bag'|'stor', w 正在比的人, s 飾品格, i 在清單裡的位置, msg}
let cmpW='',cmpT=0;      // cmpW：玩家上次選的人；cmpT：最近一次換到別件的時間，避免連點誤賣下一件
const cmpBox=()=>CMP&&CMP.src==='stor'?S.stor:S.inv;
const cmpCh=id=>id&&mcById(id)||S;
const cmpList=()=>{const o=cmpBox();return Object.keys(o).filter(k=>IT(k).t==='eq'&&invPass(k)).sort((a,b)=>itCmp(a,b,CMP.src))};
const cmpSlots=k=>IT(k).slot==='acc'?['acc1','acc2']:[SLOT_OF[IT(k).slot]];
const cmpNo=(ch,k)=>{const it=IT(k);return it.cls&&it.cls!==ch.cls?'不能用':it.slot==='shield'&&two(ch.eq.rh)?'拿雙手武器':''};
function cmpTry(ch,k,s){const it=IT(k),eq={...ch.eq,[s]:k};if(it.slot==='weapon'&&it.hd===2)eq.lh=null;return{...ch,eq}}
const cmpG=(ch,k,s)=>(gearScore(cmpTry(ch,k,s))-gearScore(ch))*100;
const cmpBest=(ch,k)=>cmpSlots(k).map(s=>[s,cmpG(ch,k,s)]).sort((a,b)=>b[1]-a[1])[0];
const cmpPc=g=>Math.abs(g)<.05?'持平':`${g>0?'▲ +':'▼ −'}${Math.abs(g).toFixed(1)}%`,cmpC=g=>Math.abs(g)<.05?'':g>0?'up':'dn';
// 換一件來看：上次選的人不能穿時，先換成第一個能穿的人
function cmpSet(k,src){const ok=c=>!IT(k).cls||IT(k).cls===c.cls;let c=cmpCh(cmpW);if(!ok(c))c=[S,...S.mcs].find(ok)||c;
 CMP={k,src,w:c===S?'':c.id,s:'',i:0,msg:''};CMP.i=Math.max(0,cmpList().indexOf(k));invSel={k,src};if(src==='bag')delete S.newIt[k];cmpT=Date.now()}
function cmpClose(){const k=CMP&&CMP.k;CMP=null;cmpDraw();const e=k&&[...$('db').querySelectorAll('[data-a=isel]')].find(b=>b.dataset.k===k);if(e)e.focus({preventScroll:true})}
// 能力值：[名稱, 取值, 單位, 越低越好]
const CMP_ST=[['ATK',d=>d.atk],['MATK',d=>d.matk],['DEF',d=>d.def],['最大 HP',d=>d.maxhp],['最大 SP',d=>d.maxsp],['HIT',d=>d.hit],['FLEE',d=>d.flee],['攻速',d=>200-d.aspd*50],['爆擊率',d=>d.crit,'%'],['爆擊傷害',d=>d.critDmg*100,'%'],
 ['所有傷害',d=>d.dmgMul*100,'%'],['魔法傷害',d=>d.mMul*100,'%'],['詠唱時間',d=>d.castMul*100,'%',1],['受到傷害',d=>d.taken*100,'%',1],['格擋率',d=>d.block*100,'%'],['吸血',d=>d.life*100,'%'],['治療量',d=>100+d.healP*100,'%'],['HP 回復',d=>d.hpReg*100,'%'],['SP 回復',d=>d.spReg*100,'%'],
 ['對菁英傷害',d=>100+d.eliteDmg*100,'%'],['濺射傷害',d=>d.splash*100,'%'],['經驗',d=>100+d.exp*100,'%'],['掉寶率',d=>100+d.drop*100,'%'],['負重上限',d=>d.cap]];
function cmpRows(a,b){const r1=v=>Math.round(v*10)/10,o=[],add=(n,x,y,u='',low)=>{x=r1(x||0);y=r1(y||0);const v=r1(y-x);if(v)o.push(`<tr><th scope="row">${n}</th><td>${x.toLocaleString()}${u}</td><td><b>${y.toLocaleString()}${u}</b></td><td class="${v>0!==!!low?'up':'dn'}">${v>0?'+':'−'}${Math.abs(v).toLocaleString()}</td></tr>`)};
 for(const[n,f,u,low]of CMP_ST)add(n,f(a),f(b),u,low);
 for(const[p,x,g]of[['vs_','vs',1],['ve_','ve',1],['rt_','rt',-1]])for(const k of new Set([...Object.keys(a[x]),...Object.keys(b[x])]))add(FXL[p+k]?FXL[p+k][0]:p+k,100+g*(a[x][k]||0)*100,100+g*(b[x][k]||0)*100,'%',g<0);
 for(const e of ELS)add(`${e}屬性抗性`,a.res[e]*100,b.res[e]*100,'%');
 if(a.el!==b.el)o.push(`<tr><th scope="row">攻擊屬性</th><td>${a.el}</td><td><b>${b.el}</b></td><td></td></tr>`);return o}
function cmpCard(t,k,own){if(!k)return`<div class="cmc"><small>${t}</small><div class="cmi"><span class="iti ph"></span><b>沒有裝備</b></div></div>`;
 const G=gi(k),si=SET_OF[bid(k)],q=qOf(k);
 return`<div class="cmc"><small>${t}${own?'・自備的':''}</small><div class="cmi">${itIcon(k,40)}<b>${nm(k)}</b></div><small><b style="color:${QC[q]}">${QN[q]}</b>・Lv ${IT(k).lv}${holes(k)?`・孔 ${G.cards.length}/${holes(k)}`:''}</small>
  <ul>${eqParts(k).slice(1).filter(x=>!/^(卡片 \d|需求 Lv|.+系專用$)/.test(x)).map(x=>`<li>${x}</li>`).join('')}${G.cards.map(c=>`<li>${ITEMS[c].n}：${fxText(CARD_FX[cardMon(c)])}</li>`).join('')}${si!=null?`<li>${SETS[si].n}套裝</li>`:''}</ul></div>`}
function cmpHTML(){const{k,src}=CMP,it=IT(k),n=cmpBox()[k],L=cmpList(),at=L.indexOf(k),c=cmpCh(CMP.w),lk=!!S.lock[k],town=inCity(),bag=src==='bag',zy=it.price||0;if(at>=0)CMP.i=at;
 const who=(x,id)=>{const no=cmpNo(x,k),g=no?0:CMP.w===id&&cmpSlots(k).includes(CMP.s)?cmpG(x,k,CMP.s):cmpBest(x,k)[1];return`<button type="button" class="chip" data-a="cmW" data-k="${id}" aria-pressed="${CMP.w===id}"><span>${esc(x.name)}</span><small class="${no?'':cmpC(g)}">${no||cmpPc(g)}</small></button>`};
 const no=cmpNo(c,k),low=c.blv<it.lv,sl=cmpSlots(k),s=sl.includes(CMP.s)?CMP.s:no?sl[0]:cmpBest(c,k)[0],worn=eqOf(c)[s],own=!!worn&&!c.eq[s],nmC=esc(c.name);
 let mid='';
 if(it.cls&&it.cls!==c.cls)mid=`<p class="dn">${CLS[it.cls].n}系專用，${nmC}不能用。</p>`;
 else if(no)mid=`<p class="dn">${nmC}右手拿著雙手武器，要先換成單手武器才能拿盾。</p>`;
 else{const t=cmpTry(c,k,s),rows=cmpRows(der(c),der(t)),st=setCount(eqOf(t)),si=SET_OF[bid(k)];
  mid=`${low?`<p class="dn">要 Lv ${it.lv} 才能穿，${nmC}現在 Lv ${c.blv}。</p>`:''}
   ${it.slot==='weapon'&&it.hd===2&&eqOf(c).lh?`<p class="dn">這是雙手武器，換上時左手的${nm(eqOf(c).lh)}會收起來。</p>`:''}
   ${rows.length?`<table class="cmt"><thead><tr><th scope="col">能力</th><th scope="col">現在</th><th scope="col">換上後</th><th scope="col">差多少</th></tr></thead><tbody>${rows.join('')}</tbody></table>`:'<p class="sub">能力值沒有變化。</p>'}
   ${si!=null?`<p class="sub">${SETS[si].n}套裝，換上後共 ${st[si]||0} 件：${Object.keys(SETS[si].fx).map(x=>`${x} 件 ${fxText(SETS[si].fx[x])}`).join('；')}</p>`:''}<p class="sub">名字下面的百分比是綜合評分：輸出、耐打、回復、經驗和掉寶加權算在一起，只供參考。</p>`}
 const shop=near('shop'),stor=near('stor'),smith=near('smith'),wear=!no&&!low&&(bag||stor),ru=ruleOf(k),cur=S.irule[k]||'auto';
 const nearHint=bag?(!shop&&!stor&&!smith?'（賣出、存倉、分解需先走到對應 NPC 旁）':''):(stor?(shop?'取出、賣出都在這裡直接做':'取出、裝備都在這裡直接做（賣出需走到市集老闆旁）'):'要走到倉庫管理員旁邊才能取出或裝備');
 return`<div class="cmh"><button class="btn sm" data-a="cmGo" data-n="-1" ${at<=0?'disabled':''} aria-label="上一件">‹</button><span>${bag?'行囊':'倉庫'} ${at+1} / ${L.length}</span><button class="btn sm" data-a="cmGo" data-n="1" ${at<0||at>=L.length-1?'disabled':''} aria-label="下一件">›</button><button class="btn" data-a="cmX" id="cmx">返回列表</button></div>
  <div class="cmw" role="group" aria-label="選擇要比較的角色">${who(S,'')}${S.mcs.map(m=>who(m,m.id)).join('')}</div>
  <div class="cmb">${sl.length>1?`<div class="cms"><span class="seg" role="group" aria-label="要換哪一格飾品">${sl.map(x=>`<button type="button" class="keep" data-a="cmS" data-k="${x}" aria-pressed="${s===x}">換掉${SLOTN[x]}</button>`).join('')}</span></div>`:''}
   <div class="cmp2">${cmpCard(`${nmC}・${SLOTN[s]}`,worn,own)}${cmpCard(`這一件${n>1?`（有 ${n} 件）`:''}${lk?'・已鎖定':''}`,k)}</div>${mid}</div>
  <div class="cmf">${bag?`<div class="irl"><small>回城時</small>${lk?'<small>已鎖定，一律保留</small>':`<span class="seg" role="group" aria-label="回城時怎麼處理">${['auto','keep','sell','stor','salv'].map(o=>`<button type="button" data-a="irule" data-k="${k}" data-m="${o}" aria-pressed="${cur===o}" class="${o}">${o==='auto'?'依規則':RULE_N[o]}</button>`).join('')}</span>`}</div>`:''}
   <p class="cmm" aria-live="polite">${CMP.msg||(town?bag?`回城整理時會：${lk?'保留':RULE_N[ru.r]}${lk?'':`（${ru.why}）`}${nearHint}`:nearHint:bag?`現在不在城裡。${S.set.tidy?'先在上面選好，回城時就會照做':'回城自動整理目前是關的'}`:'要在城裡才能取出或賣掉')}</p>
   <div class="cma">${B('cmEq',`給${nmC}換上`,'',!wear,'btn sm pri')}${B('cmSell',`賣 1 件<small>${zy.toLocaleString()}</small>`,'data-n="1"',!shop||lk)}${bag?B('cmDep',n>1?`全部存倉 ×${n}`:'存入倉庫','',!stor):B('cmWd',n>1?'取出 1 件':'取出','data-n="1"',!stor)}
    ${B('ilock',lk?'解除鎖定':'鎖定',`data-k="${k}"`)}${B('cmSell',`全部賣掉${n>1?` ×${n}`:''}`,'data-n="99999"',!shop||lk||n<2)}${bag?B('cmSalv',n>1?`全部分解 ×${n}`:'分解','',!smith||lk||!canSalv(k)):B('cmWd','全部取出','data-n="99999"',!stor||n<2)}</div></div>`}
// 內容沒變就不重畫；重畫時中間的捲動位置和上面選人的位置都留著
let cmpH='',cmpK='';
function cmpDraw(){const b=$('cmp');if(!b)return;if(CMP&&P!=='inv'&&P!=='stor')CMP=null;
 if(CMP&&!cmpBox()[CMP.k]){const L=cmpList(),m=CMP.msg,i=CMP.i;if(!L.length)CMP=null;else{cmpSet(L[Math.min(i,L.length-1)],CMP.src);CMP.msg=m}}
 $('db').inert=!!CMP;if(!CMP){if(!b.hidden){b.hidden=true;b.textContent='';cmpH=cmpK=''}return}
 const h=cmpHTML();if(h===cmpH&&!b.hidden)return;const same=cmpK===CMP.k,m=b.querySelector('.cmb'),w=b.querySelector('.cmw'),y=same&&m?m.scrollTop:0,x=w?w.scrollLeft:0,ae=b.contains(document.activeElement)?document.activeElement:null,ak=ae&&ae.dataset.a?`[data-a="${ae.dataset.a}"]${ae.dataset.k&&same?`[data-k="${ae.dataset.k}"]`:''}${ae.dataset.m?`[data-m="${ae.dataset.m}"]`:''}${ae.dataset.n?`[data-n="${ae.dataset.n}"]`:''}`:'';
 const nw=b.hidden;b.innerHTML=h;b.hidden=false;cmpH=h;cmpK=CMP.k;b.querySelector('.cmb').scrollTop=y;b.querySelector('.cmw').scrollLeft=x;const e=nw?$('cmx'):ak&&b.querySelector(ak);if(e&&!e.disabled)e.focus({preventScroll:true});else if(nw||ae)$('cmx').focus({preventScroll:true})}
function cmpAct(a,k,n){if(!CMP)return false;const id=CMP.k,o=cmpBox(),it=IT(id),town=inCity(),lk=S.lock[id],soon=Date.now()-cmpT<450;
 switch(a){
 case'cmX':cmpClose();break;
 case'cmW':cmpW=CMP.w=k&&mcById(k)?k:'';CMP.s='';CMP.msg='';break;
 case'cmS':CMP.s=k;break;
 case'cmGo':{const L=cmpList(),i=L.indexOf(id)+n;if(L[i])cmpSet(L[i],CMP.src);cmpT=0;break}
 case'cmSell':{if(!near('shop')||lk||soon||!o[id])break;const c=Math.min(n||1,o[id]),z=(it.price||0)*c;o[id]-=c;if(o[id]<=0)delete o[id];sold(id,c,z);CMP.msg=`${nm(id)}${c>1?` ×${c}`:''}賣了 ${z.toLocaleString()} 銀鐘幣。`;log('sys',CMP.msg);break}
 case'cmDep':{if(!near('stor')||soon)break;const c=deposit(id,99999);CMP.msg=c?`把${nm(id)}${c>1?` ×${c}`:''}存進倉庫了。`:'倉庫滿了，存不進去。';if(c)log('sys',CMP.msg);break}
 case'cmWd':{if(!near('stor')||soon)break;const c=withdraw(id,n||1);CMP.msg=c?`把${nm(id)}${c>1?` ×${c}`:''}拿到行囊了。`:'負重不夠，拿不了。';if(c)log('sys',CMP.msg);break}
 case'cmSalv':{if(!near('smith')||lk||soon||!canSalv(id))break;const r=salvage([[id,S.inv[id]]]);if(r.n){CMP.msg=`分解了 ${r.n} 件，得到 ${gotTxt(r.got)}，已存進倉庫。`;log('sys',CMP.msg)}break}
 case'cmEq':{const c=cmpCh(CMP.w);if(soon||cmpNo(c,id)||c.blv<it.lv||CMP.src==='stor'&&!near('stor'))break;const sl=cmpSlots(id),s=sl.includes(CMP.s)?CMP.s:cmpBest(c,id)[0],old=c.eq[s];
  if(CMP.src==='stor'){o[id]--;if(o[id]<=0)delete o[id];addItem(id)}const go=()=>wearOne(id,s==='acc2'?2:1);if(c===S)go();else asMerc(c,go);delete S.newIt[id];CMP.s='';CMP.msg=`${esc(c.name)}換上了${nm(id)}${old?`，${nm(old)}放回行囊`:''}。`;break}
 default:return false}
 return true}
