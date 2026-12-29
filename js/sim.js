// ── 數值模擬器：網址加上 ?sim 開啟（例如 index.html?sim）。不會讀寫你的存檔 ──
// 對每個職業、每個等級，在附近幾張獵場實際跑一段遊戲邏輯，量測每小時經驗，推算練到各等級要幾天（24 小時掛機）
window.__SIM=/[?&]sim\b/.test(location.search);
// 裝備情境：bare 裸裝（一般品質、沒有詞條與卡片）
//           mid  一般玩家（約掛機兩週：精工品質、+4、2 條詞條、飾品，武器與身體各插 1 張依地圖挑的一般魔物卡片）
//           late 後期（極品、+7、3 條詞條、飾品、所有卡片孔插滿依地圖挑的最佳卡片）
const SCN={bare:{q:0,roll:1,r:0,aff:0,cards:0,acc:0},mid:{q:2,roll:1.03,r:4,aff:2,cards:{weapon:1,armor:1},normal:1,acc:1},late:{q:3,roll:1.07,r:7,aff:3,cards:99,acc:1}};
// 依地圖的魔物組成替卡片打分數：玩家會挑對這張地圖有用的卡
function simCardScore(fx,cls,route,map){const ms=MAPS[map].m.map(id=>MON[id]),n=ms.length||1,fr=f=>ms.filter(f).length/n,mg=cls==='mg';let s=0;
 for(const k in fx){const v=fx[k];
  if(k.startsWith('vs_'))s+=v*fr(T=>T.sh===k.slice(3));else if(k.startsWith('ve_'))s+=v*fr(T=>T.el===k.slice(3));
  else if(k.startsWith('rt_'))s+=v*.4*fr(T=>T.sh===k.slice(3));else if(k.startsWith('res'))s+=v*.3*fr(T=>T.el===k.slice(3));
  else s+=v*({atkP:mg?.1:1,matkP:mg?1:.1,dmg:1,eliteDmg:.3,crit:mg?.002:.01,critDmg:mg?0:.3,aspd:mg?.3:.8,cast:mg?.8:0,hpP:.3,def:.003,exp:1.5,
   hit:.002,flee:.002,regen:.05,spP:.1,healP:route==='sup'?.3:.02,taken:.5,life:.3,reflect:.2,str:mg?0:.012,dex:mg?.004:.012,int:mg?.012:0,agi:.006,vit:.006,luk:.003}[k]||0)}
 return s}
function simGear(cls,route,L,map,scn){const sc=SCN[scn]||SCN.bare,eq=compEq(cls,L,route);
 if(sc.acc)[eq.acc1,eq.acc2]=bestAcc(L);
 if(!sc.q&&!sc.r)return eq;
 const cards=Object.keys(ITEMS).filter(k=>ITEMS[k].t==='card'&&!(sc.normal&&MON[ITEMS[k].mon].boss)).map(k=>({k,cs:ITEMS[k].cs,s:simCardScore(CARD_FX[ITEMS[k].mon],cls,route,map)}));
 for(const s in eq){const id=eq[s];if(!id)continue;const it=ITEMS[id],aff=prefAff(it,cls,sc.aff);
  const ho=holes(id),nc=Math.min(ho,typeof sc.cards==='object'?(sc.cards[it.slot]||0):sc.cards),pick=nc?cards.filter(c=>c.cs===it.slot).sort((a,b)=>b.s-a.s):[],cs=[];
  for(let i=0;i<nc&&pick.length;i++)cs.push(pick[0].k);
  eq[s]=buildKey({id,q:sc.q,roll:sc.roll,aff,el:null,cards:cs},sc.r)}
 return eq}
// 模擬用的隊伍：pt 是 '職業-派系' 的清單，例如 ['sw-tank','mg-sup']
function simParty(pt,L,map,exp){if(!pt||!pt.length)return;S.pt={id:'sim'+(++UID),name:'模擬隊',leader:'甲',map,lv:[1,99],exp:exp||'even',max:6,need:[],lv0:L,members:pt.map((p,i)=>{const[c,r]=p.split('-');return{name:'甲乙丙丁戊'[i],cls:c,g:'f',lv:L,adv:L>=45,route:L>=45?r:null}})};syncParty()}
function simOne(cls,route,L,sec,map,scn,pt,exp){
 newChar('模擬',cls,'f');
 S.blv=L;S.adv=!!route&&L>=45;S.route=S.adv?route:null;if(cls==='mg'&&S.route==='sup'&&S.set)S.set.skOnly=false;S.jlv=S.adv?Math.min(70,Math.max(1,Math.round((L-45)*1.3))):Math.min(50,L);
 const r0=S.route||DEF_ROUTE[cls];
 S.stats=autoStats(cls,r0,L);S.pts=0;S.eq=simGear(cls,r0,L,map,scn);S.skills=autoSkills(cls,r0);S.skp=0;
 S.inv={};S.zeny=1e9;S.hunt=map;S.map='town';S.set.tidy=true;
 simParty(pt,L,map,exp);
 const m0=MUTE;MUTE=true;
 try{boot(false);startRun();
  const g={b:S.st.b,k:S.st.kills,d:S.st.deaths};let left=sec;
  while(left>0){const d=Math.min(60,left);simulate(d);left-=d;if(S.blv!==L){S.blv=L;S.bexp=0}if(S.jlv>jMax())S.jlv=jMax()}
  const h=sec/3600;return{cls,route:S.route,scn:scn||'bare',L,map,expH:(S.st.b-g.b)/h,killsH:(S.st.kills-g.k)/h,deathsH:(S.st.deaths-g.d)/h}}
 finally{MUTE=m0}
}
// 首領戰：直接在巢穴開打一場，回傳勝負與秒數。藥水固定帶紅 20、橙 20、藍 10
function simBoss(cls,route,L,scn,map,pt){
 const B=MAPS[map].boss;simOne(cls,route,L,0,map,scn,pt);S.set.bossParty=false;S.set.fightBoss=true;S.set.deathStop=0;S.set.sup=S.set.sup.map(r=>({...r,back:false}));S.set.autoSell=false;
 enterMap(map);A.tp=false;A.mons=A.mons.filter(e=>e.kind==='boss');let e=A.mons[0];if(!e){S.bossT={};checkBoss(true);e=A.mons.find(m=>m.kind==='boss')}
 A.mons=[e];const n=DIR8.map(d=>[e.x+d[0],e.y+d[1]]).find(p=>walkable(A.W,p[0],p[1]));if(n){S.px=n[0];S.py=n[1]}
 S.inv={red:20,orange:20,blue:10};S.running=true;healParty();for(let i=0;i<3;i++){checks();healParty()}
 A.ph='idle';engage(e,true);const w0=S.st.boss,d0=S.st.deaths;let t=0,cd=0;while(t<1800&&A.ph==='fight'&&A.mon===e){step(.25);t+=.25}
 return{cls,route:S.route,scn:scn||'bare',L,map,win:S.st.boss>w0?1:0,lose:S.st.deaths>d0?1:0,t,left:Math.max(0,e.hp/e.max),pt:pt||[]}}
function simBoot(){
 save=()=>{};timer=1;for(const k in SHOW)delete SHOW[k];$('create').hidden=true;
 const LV=[1,5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,98];
 $('dt').textContent='數值模擬器';P='sim';$('ov').hidden=false;$('dx').hidden=true;
 $('db').innerHTML=`<p class="sub">每個職業在每個等級，挑附近的獵場各跑一段，取不太會倒下（每小時 2 次以內）的最佳獵場，推算 24 小時掛機練到各等級要幾天。預設三職皆以輸出派系（狂刃戰士／星咒術士／風行獵手）比較，也可切換為坦克或輔助派系。這裡不會動到你的存檔。</p>
 <div class="row2" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">二轉派系 <select id="sroute"><option value="dps" selected>輸出派系</option><option value="tank">坦克派系</option><option value="sup">輔助派系</option></select> 裝備 <select id="sscn"><option value="bare">裸裝</option><option value="mid" selected>一般玩家（Lv45 起）</option><option value="late">後期（Lv45 起）</option></select> 每段模擬 <select id="smin"><option value="300">5 分鐘</option><option value="600" selected>10 分鐘</option><option value="1800">30 分鐘</option></select>
 ${Object.keys(CLS).map(c=>`<label class="ck"><input type="checkbox" class="scls" value="${c}" checked> ${CLS[c].n}</label>`).join('')}<button class="btn sm pri" id="sgo">開始模擬</button><span id="sst" class="sub"></span></div><div id="sout"></div>`;
 $('sgo').onclick=()=>{const rt=$('sroute').value,sec=+$('smin').value,scn=$('sscn').value,cs=[...document.querySelectorAll('.scls:checked')].map(x=>x.value);if(!cs.length){$('sst').textContent='請至少勾選一個職業';return}const jobs=[];
  for(const c of cs)for(const L of LV)for(const id in MAPS){if(MAPS[id].town)continue;const[lo,hi]=mRange(id);if(lo>L+3||hi<L-8)continue;jobs.push([c,L,id])}
  const res=[];let i=0;$('sgo').disabled=true;
  const next=()=>{if(i>=jobs.length){$('sgo').disabled=false;$('sst').textContent='完成';draw(res,cs,rt);return}
   const[c,L,id]=jobs[i++];$('sst').textContent=`${i} / ${jobs.length}：${CLS[c].n}（${rName(c,rt)}）Lv${L} ${MAPS[id].n}`;res.push(simOne(c,rt,L,sec,id,L>=45?scn:'bare'));setTimeout(next,0)};
  next()};
 function draw(res,cs,rt){const best={};for(const r of res){const k=r.cls+'|'+r.L,ok=r.deathsH<=2,o=best[k];if(!o||(ok&&(!o.ok||r.expH>o.r.expH))||(!o.ok&&!ok&&r.deathsH<o.r.deathsH))best[k]={ok,r}}
  const days={};let h='<table style="width:100%;font-size:13px;border-collapse:collapse"><tr><th align="left">Lv</th>'+cs.map(c=>`<th align="left">${CLS[c].n}（${rName(c,rt)}）：獵場・經驗／時・每級時數・累計天數</th>`).join('')+'</tr>';
  for(const c of cs){let cum=0;days[c]={};const pts=LV.map(L=>[L,Math.log(Math.max(1,best[c+'|'+L]?.r.expH||1))]);
   for(let L=1;L<LV_CAP;L++){let a=pts[0],b=pts[pts.length-1];for(let j=0;j<pts.length-1;j++)if(L>=pts[j][0]&&L<=pts[j+1][0]){a=pts[j];b=pts[j+1];break}
    const t=b[0]===a[0]?0:(L-a[0])/(b[0]-a[0]),r=Math.exp(a[1]+(b[1]-a[1])*t);days[c][L]=cum/24;cum+=bNext(L)/r}days[c][LV_CAP]=cum/24}
  for(const L of LV){h+=`<tr style="border-top:1px solid var(--line)"><td>${L}</td>`+cs.map(c=>{const o=best[c+'|'+L];if(!o)return'<td>—</td>';const r=o.r;
   return`<td>${MAPS[r.map].n}${o.ok?'':'（常倒下）'}・${R(r.expH).toLocaleString()}・${(bNext(L)/Math.max(1,r.expH)).toFixed(1)} 小時・第 ${days[c][L].toFixed(1)} 天</td>`}).join('')+'</tr>'}
  h+='</table><h3>預估天數（24 小時掛機）</h3>'+cs.map(c=>`<p>${CLS[c].n}（${rName(c,rt)}）：Lv45 第 ${days[c][45].toFixed(1)} 天、Lv80 第 ${days[c][80].toFixed(1)} 天、Lv${LV_CAP} 第 ${days[c][LV_CAP].toFixed(1)} 天</p>`).join('');
  $('sout').innerHTML=h}
}
