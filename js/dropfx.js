/* ---------- 掉寶演出 ----------
 第一次拿到的卡、首領卡、秘寶、傳說裝備掉落時，在戰鬥畫面上降下光柱，亮出大圖。
 不擋操作、不暫停戰鬥；面板開著或切到別的分頁時先排隊，回來再播。S.set.dropFx 可以關掉。 */
const DFX={card:['新卡片','#d9a520'],boss:['首領卡片','#e0862a'],uniq:['特有秘寶','#d6572a'],leg:['傳說裝備','#d07a1e']};
let dfQ=[],dfx=null;
const dfPre=()=>{sfImg('掉寶1');sfImg('掉寶2')};setTimeout(()=>{if(S&&S.set.dropFx)dfPre()},9000);
// 這件掉落要不要演出：回傳種類，或空字串
const dropKind=(k,nw)=>{const I=IT(k);return I.t==='card'?MON[I.mon].boss?'boss':nw?'card':'':I.uniq?'uniq':I.t==='eq'&&qOf(k)===4?'leg':''};
function dropShow(o){if(dfQ.length>=6)dfQ.shift();dfQ.push(o);dropNext()}
const dfReady=()=>!dfx&&dfQ.length&&S&&!document.hidden&&($('ov').hidden||winOK())&&seen('scene');
function dropNext(){if(!dfReady())return;const o=dfQ.shift(),[tag,col]=DFX[o.kind],I=IT(o.k),card=I.t==='card',calm=RMQ.matches,sc=$('scene'),el=document.createElement('div');
 el.className='dfx '+o.kind;el.style.setProperty('--c',o.kind==='leg'?QC[4]:col);el.setAttribute('role','status');
 el.innerHTML=`<canvas aria-hidden="true"></canvas><div class="dfi${card?' cd':''}">${card?`<div class="dfc" style="--c:${CSC[I.cs]}">${cardPic(I.mon,1,90)}</div>`:itIcon(o.k,72)}</div><div class="dft"><small>${o.nw?'第一次收錄':tag}</small><b>${nm(o.k)}</b><span>${card?fxText(CARD_FX[I.mon]):I.uniq&&I.fx?fxText(I.fx):gi(o.k).aff.map(([c,v])=>fxText(affFx(c,v))).join('、')}</span></div>`;
 sc.appendChild(el);const cv=el.querySelector('canvas'),W=el.clientWidth,H=el.clientHeight,dp=Math.min(2,devicePixelRatio||1),g=cv.getContext('2d');cv.width=W*dp;cv.height=H*dp;g.scale(dp,dp);
 const C=getComputedStyle(el).getPropertyValue('--c').trim(),cx=W*(W>560?.36:.27),cy=H*.52,ps=[],t0=performance.now(),me=dfx={el};let lt=t0,boom=false;el.style.setProperty('--x',cx+'px');
 const end=()=>{if(dfx!==me)return;dfx=null;el.classList.add('out');setTimeout(()=>{el.remove();dropNext()},300)};el.addEventListener('click',e=>{e.stopPropagation();end()});
 const LEN=calm?2600:3800,art=sfImg('掉寶1').ok&&sfImg('掉寶2').ok,D1=Math.max(H*1.12,300),D2=card?265:235,DR={card:0,boss:1,uniq:2,leg:3}[o.kind];
 const frame=now=>{if(dfx!==me)return;const t=(now-t0)/1000,dt=Math.min(.05,(now-lt)/1000);lt=now;g.clearRect(0,0,W,H);
  if(!calm&&art){   // 光柱降下、爆開（12 格）→ 專屬裝飾 → 待機光環循環 → 收尾
   const TL=LEN/1000,b=t/.075;if(b<12)sfDraw(g,'掉寶1',0,b,cx,cy,D1,C);
   if(t>.5&&!boom){boom=true;el.classList.add('on')}
   if(t>.55){const e=TL-t;if(e<.45)sfDraw(g,'掉寶1',3,(1-e/.45)*6,cx,cy,D2*1.25,C,.8);else sfDraw(g,'掉寶1',2,(t-.55)/.13%6,cx,cy,D2*1.25,C,Math.min(.8,(t-.55)*2))}
   const d=(t-.6)/.11;if(d>=0){const f=d<4?d:t>TL-.5?4+(t-TL+.5)*4:3+.0;sfDraw(g,'掉寶2',DR,Math.min(5,f),cx,cy,D2)}}
  else if(!calm){const a=t<.45?t/.45:Math.max(.35,1-(t-.45)*.35),w=(t<.45?6+50*(t/.45)**2:56)*(H/210),G=g.createLinearGradient(cx-w,0,cx+w,0);G.addColorStop(0,C+'00');G.addColorStop(.35,C);G.addColorStop(.5,'#fff4cf');G.addColorStop(.65,C);G.addColorStop(1,C+'00');g.globalAlpha=a*.75;g.fillStyle=G;g.fillRect(cx-w,0,w*2,H*Math.min(1,t/.3));
   const R1=g.createRadialGradient(cx,cy,0,cx,cy,H*.62);R1.addColorStop(0,'#fff0c0');R1.addColorStop(.3,C);R1.addColorStop(1,C+'00');g.globalAlpha=t<.45?0:Math.max(.25,.9-(t-.45)*.8);g.fillStyle=R1;g.fillRect(0,0,W,H);
   if(t>.45){g.save();g.translate(cx,cy);g.rotate(t*.35);g.globalAlpha=Math.max(.12,.4-(t-.45)*.12);g.fillStyle='#ffe9a8';for(let i=0;i<10;i++){g.rotate(Math.PI/5);g.beginPath();g.moveTo(0,0);g.lineTo(H*.75,-H*.035);g.lineTo(H*.75,H*.035);g.fill()}g.restore();
    const u=t-.45;if(u<.7){g.globalAlpha=1-u/.7;g.strokeStyle='#fff0c0';g.lineWidth=3;g.beginPath();g.arc(cx,cy,20+u*H*1.1,0,7);g.stroke()}}
   if(t>.45&&!boom){boom=true;el.classList.add('on');for(let i=0;i<60;i++){const q=Math.random()*6.28,v=60+Math.random()*190;ps.push({x:cx,y:cy,vx:Math.cos(q)*v,vy:Math.sin(q)*v-50,l:1,s:1.5+Math.random()*2.6,c:Math.random()<.5?'#ffe9a8':C})}}
   if(t>.45&&t<3&&Math.random()<.35)ps.push({x:cx+(Math.random()-.5)*90,y:H*.9,vx:0,vy:-40-Math.random()*50,l:1,s:1.5+Math.random()*1.6,c:'#ffe9a8'});
   for(let i=ps.length;i--;){const q=ps[i];q.l-=dt*.7;if(q.l<=0){ps.splice(i,1);continue}q.vx*=.985;q.vy+=70*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;g.globalAlpha=q.l;g.fillStyle=q.c;g.beginPath();g.arc(q.x,q.y,q.s*q.l,0,7);g.fill()}g.globalAlpha=1}
  else el.classList.add('on');
  if(now-t0>LEN)end();else requestAnimationFrame(frame)};requestAnimationFrame(frame)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)dropNext()});
// 試播：拿一張首領卡當例子，不會真的給東西
function dropTry(){const b=Object.keys(CARD_FX).find(id=>MON[id].boss);closeP();dfQ=[];if(dfx){dfx.el.remove();dfx=null}dropShow({k:'c_'+b,kind:'boss',nw:true})}
// 離線報告最上面：值得看的寶物一張一張翻開
function offTreasure(q){const nc=new Set(q.nc||[]),L=Object.entries(q.it).map(([k,n])=>({k,n,nw:IT(k).t==='card'&&nc.has(IT(k).mon)})).map(o=>({...o,kind:dropKind(o.k,o.nw)})).filter(o=>o.kind),R_={leg:0,uniq:1,boss:2,card:3};if(!L.length)return'';
 L.sort((a,b)=>R_[a.kind]-R_[b.kind]);const M=L.slice(0,12),an=S.set.dropFx&&!RMQ.matches;
 return`<section class="oft${an?' an':''}"><h3>這段時間的寶物</h3><div class="oftl">${M.map((o,i)=>{const I=IT(o.k),card=I.t==='card';return`<div class="ofc ${o.kind}" style="--d:${(.25+i*.35).toFixed(2)}s"><div class="ofb"><span class="off1" aria-hidden="true"></span><span class="off2">${card?cardBtn(I.mon,64,'own'):itIcon(o.k,58)}</span></div><small>${o.nw?'第一次收錄':DFX[o.kind][0]}</small><b>${nm(o.k)}${o.n>1?` ×${o.n}`:''}</b></div>`}).join('')}</div>${L.length>12?`<p class="sub">還有 ${L.length-12} 種，在下面的稀有物清單。</p>`:''}</section>`}
