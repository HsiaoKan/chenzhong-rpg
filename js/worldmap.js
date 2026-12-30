/* ---------- 世界地圖 ----------
 世界地圖/世界地圖.webp：手繪地圖，1937×610。地名、路線、圓點和「你在這裡」都由程式疊上去。
 WM_POS 是每個地點在圖上的位置（點），圓點畫在這裡，地名寫在圓點下面。
 之後補充包新增的地圖如果沒寫在這裡，會照 wx / wy 大略擺放；要擺準就在 WM_POS 補一行。 */
const WM_W=1937,WM_H=610,WM_IMG='世界地圖/世界地圖.webp';
const WM_POS={town:[160,352],meadow:[290,392],forest:[318,246],mine:[517,386],ash:[578,240],dewfield:[168,506],cellar:[150,168],windmill:[312,506],lakeside:[548,506],abbey:[372,132],
 port:[935,430],beach:[838,532],dunes:[745,398],canyon:[752,160],cliffs:[985,212],volcano:[800,296],wreck:[1042,548],ruins:[1146,130],coral:[1204,474],lighthouse:[1210,264],
 star:[1562,368],marsh:[1404,288],storm:[1506,180],dusk:[1716,112],starbloom:[1392,512],riftfire:[1786,376],crypt:[1722,226],crystal:[1580,534],frostpeak:[1786,512],nest:[1862,252],tower:[1356,88]};
const wmPos=id=>WM_POS[id]||(MAPS[id].wx!=null?[WM_W*MAPS[id].wx/146,WM_H*MAPS[id].wy/58]:null);
const wmIds=()=>Object.keys(MAPS).filter(wmPos),wmHere=()=>A.tw?'tower':S.map;
let WM=null;      // {id 選到的地點, big 放大, back 關閉後把焦點還給誰}
const wmEl=document.createElement('div');wmEl.className='ov';wmEl.id='wmv';wmEl.hidden=true;document.body.append(wmEl);
// 獵場面板裡的入口：把鏡頭放在現在的位置
function wmBanner(){const p=wmPos(wmHere())||[0,0];return`<button type="button" class="wmbn" data-wm="open" style="background-image:url('${WM_IMG}');background-position:${clamp((p[0]-230)/(WM_W-460)*100,0,100).toFixed(1)}% ${clamp((p[1]-70)/(WM_H-140)*100,0,100).toFixed(1)}%"><span><b>世界地圖</b><small>你在${MAPS[wmHere()].n}</small></span></button>`}
const wmLine=(a,b)=>{const[p,q]=[wmPos(a),wmPos(b)],dx=q[0]-p[0],dy=q[1]-p[1],k=.09;return`M${p[0]} ${p[1]}Q${((p[0]+q[0])/2-dy*k).toFixed(0)} ${((p[1]+q[1])/2+dx*k).toFixed(0)} ${q[0]} ${q[1]}`};
function wmWay(id){const h=wmHere();if(CITY(id)&&inCity())return null;return id!=='tower'&&h!=='tower'&&h!==id?route(h,id):null}
function wmMap(){const ids=wmIds(),seen=new Set(),way=wmWay(WM.id)||[],here=wmHere();let l='',w='';
 for(const a of ids)for(const b of linksOf(a)){const k=[a,b].sort().join();if(seen.has(k)||!wmPos(b))continue;seen.add(k);l+=wmLine(a,b)}
 for(let i=1;i<way.length;i++)w+=wmLine(way[i-1],way[i]);
 return`<svg viewBox="0 0 ${WM_W} ${WM_H}" aria-hidden="true"><path class="wl0" d="${l}"/><path class="wl1" d="${l}"/>${w?`<path class="wl2" d="${w}"/><path class="wl3" d="${w}"/>`:''}</svg>`
  +ids.map(id=>{const m=MAPS[id],[x,y]=wmPos(id),c=CITY(id),t=id==='tower',df=c||t?null:mDiff(id),r=df?mRange(id):0;
   return`<button type="button" class="wmp${c?' city':t?' twr':''}${id===WM.id?' on':''}${id===here?' here':''}${S.hunt===id?' hunt':''}" data-wm="sel" data-k="${id}" aria-pressed="${id===WM.id}" style="left:${(x/WM_W*100).toFixed(2)}%;top:${(y/WM_H*100).toFixed(2)}%${df?`;--e:${m.el?ELC[m.el]:'#8a857a'}`:''}" aria-label="${m.n}${df?`，Lv ${r.join('–')}，${df.n}`:c?'，城市':''}${id===here?'，你在這裡':''}"><i></i><span><b>${m.n}</b>${df?`<small class="${df.c}">Lv ${r.join('–')}</small>`:''}</span></button>`}).join('')}
function wmInfo(){const id=WM.id,m=MAPS[id],c=CITY(id),t=id==='tower',here=wmHere()===id,way=wmWay(id);let tag='',d='',act='';
 if(t){tag='<span class="pill">個人挑戰</span>';d=`一層一隻守衛，越往上越強。最高紀錄第 ${S.tw.best||0} 層，下次從第 ${twStart()} 層開始。${A.tw||inCity()?'':'要先回到城市才能挑戰。'}`;act=A.tw?'':B('x','挑戰','data-wm="act" data-k="tower"',!inCity()||busy(),'btn pri')}
 else if(c){tag='<span class="pill">城市</span>';d=`${REGIONS[m.reg].n}的主城，有市集、鍛造坊和倉庫。`;act=B('x',here?'你在這裡':inCity()?'傳送':'前往','data-wm="act" data-k="city"',here||busy()||!!A.tw,'btn pri')}
 else{const df=mDiff(id),ft=FT[m.ft],lock=S.pt&&S.pt.map!==id;tag=`<span class="pill">Lv ${mRange(id).join('–')}</span><span class="pill ${df.c}">${df.n}</span>${mRec(id)?`<span class="pill tl">推薦${CLS[S.cls].n}</span>`:''}${ft?`<span class="pill">${ft.n}</span>`:''}`;
  d=`<span class="wmm">${[...m.m,m.boss].map(x=>`<span title="${MON[x].n}">${monPic(MON[x],MON[x].boss?'boss':'normal',38)}</span>`).join('')}</span>`;
  act=B('x','怎麼打','data-wm="tune"',false,'btn')+B('x',here&&S.hunt===id?'你在這裡':S.running?'前往':'只前往','data-wm="act" data-k="hunt"',here&&S.hunt===id||busy()||lock||!!A.tw,S.running?'btn pri':'btn')+(S.running?'':B('x',here?'開始冒險':'出發並開始冒險','data-wm="act" data-k="huntrun"',busy()||lock||!!A.tw,'btn pri'))}
 return`<span class="wmth" style="background-image:url('戰鬥背景/${encodeURIComponent(m.n)}.webp')"></span><div class="wmt"><div class="wmn"><b>${m.n}</b>${tag}</div><div class="wmd">${d}</div>${way?`<small>從${MAPS[way[0]].n}出發：${way.length>5?`經過 ${way.length-2} 張地圖，先到${MAPS[way[1]].n}`:way.slice(1).map(x=>MAPS[x].n).join(' → ')}</small>`:here?'<small>◆ 你在這裡</small>':c&&inCity()?'<small>城市之間可以直接傳送</small>':''}</div><div class="wma">${act}</div>`}
// 放大時地圖高度填滿畫面，左右拖動；全圖時寬度填滿
function wmSize(){const s=wmEl.querySelector('.wms');if(!s)return;const i=s.firstElementChild,w=s.clientWidth,h=s.clientHeight,fit=Math.min(w,h*WM_W/WM_H),big=Math.max(fit*1.25,Math.min(h*WM_W/WM_H,1937),w<760?1300:0);
 const z=WM.big?big:fit;i.style.width=z+'px';i.classList.toggle('mini',z<880)}
function wmTo(id,sm){const s=wmEl.querySelector('.wms'),i=s.firstElementChild,p=wmPos(id);s.scrollTo({left:i.offsetWidth*p[0]/WM_W-s.clientWidth/2,top:i.offsetHeight*p[1]/WM_H-s.clientHeight/2,behavior:sm&&!RMQ.matches?'smooth':'auto'})}
function wmDraw(){wmEl.querySelector('.wmi').innerHTML=wmMap();wmEl.querySelector('.wmf').innerHTML=wmInfo();const z=wmEl.querySelector('[data-wm=zoom]');z.textContent=WM.big?'看全圖':'放大'}
function wmOpen(id){if(!S)return;const h=wmHere();WM={id:id||(wmPos(h)?h:'town'),big:innerWidth<1000,back:document.activeElement,h};
 wmEl.innerHTML=`<div class="wmb" role="dialog" aria-modal="true" aria-label="世界地圖"><div class="wmh"><b>世界地圖</b><button type="button" class="btn sm" data-wm="here">我的位置</button><button type="button" class="btn sm" data-wm="zoom"></button><button type="button" class="btn" data-wm="x">關閉</button></div>
  <div class="wms"><div class="wmi" style="background-image:url('${WM_IMG}')"></div></div><div class="wmf"></div></div>`;
 wmEl.hidden=false;$('ov').inert=true;wmDraw();wmSize();wmTo(WM.id);wmEl.querySelector('[data-wm=x]').focus({preventScroll:true})}
function wmClose(){if(!WM)return;const b=WM.back;WM=null;wmEl.hidden=true;wmEl.textContent='';$('ov').inert=false;const e=b&&b.isConnected?b:document.querySelector('#db [data-wm=open]');if(e)e.focus({preventScroll:true})}
let wmDrag=null,wmMoved=false;
document.addEventListener('click',e=>{const b=e.target.closest('[data-wm]');if(!b){if(WM&&wmEl.contains(e.target))e.stopPropagation();return}e.stopPropagation();if(wmMoved){wmMoved=false;return}if(!S)return;const k=b.dataset.k,a=b.dataset.wm;
 if(a==='open')return wmOpen();if(!WM)return;
 if(a==='x')wmClose();
 else if(a==='sel'){WM.id=k;wmDraw();const n=wmEl.querySelector(`.wmp[data-k="${k}"]`);if(n)n.focus({preventScroll:true});wmTo(k,true)}
 else if(a==='here'){WM.id=wmHere();wmDraw();wmTo(WM.id,true)}
 else if(a==='zoom'){WM.big=!WM.big;wmSize();wmDraw();wmTo(WM.id)}
 else if(a==='tune'){const id=WM.id;wmClose();huntOpen('tune',id);mapReg=regOf(id)||mapReg;openP('map');$('db').scrollTop=0}
 else if(a==='act'){const id=WM.id;wmClose();act(k,k==='tower'?'':id);if(P)closeP()}},true);
document.addEventListener('keydown',e=>{if(!WM)return;if(e.key==='Escape'){e.stopImmediatePropagation();wmClose()}
 else if(e.key==='Tab'){const f=[...wmEl.querySelectorAll('button:not([disabled])')],i=f.indexOf(document.activeElement);if(i<0||(e.shiftKey?i===0:i===f.length-1)){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}}},true);
// 滑鼠按住拖動；手機用原生的滑動
wmEl.addEventListener('pointerdown',e=>{const s=e.target.closest('.wms');wmMoved=false;if(s&&e.pointerType==='mouse'&&e.button===0)wmDrag={s,x:e.clientX,y:e.clientY,l:s.scrollLeft,t:s.scrollTop}});
addEventListener('pointermove',e=>{const d=wmDrag;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)+Math.abs(dy)>6)wmMoved=true;if(wmMoved){d.s.scrollLeft=d.l-dx;d.s.scrollTop=d.t-dy}});
addEventListener('pointerup',()=>{wmDrag=null;if(wmMoved)setTimeout(()=>{wmMoved=false},0)});
addEventListener('resize',()=>{if(WM){wmSize();wmTo(WM.id)}});
setInterval(()=>{if(!WM||!S)return;const h=wmHere();if(h!==WM.h){const f=WM.id===WM.h;WM.h=h;if(f)WM.id=h;const a=document.activeElement,k=a&&a.closest&&a.closest('.wmp')?a.dataset.k:'';wmDraw();if(k){const n=wmEl.querySelector(`.wmp[data-k="${k}"]`);if(n)n.focus({preventScroll:true})}}},1000);
