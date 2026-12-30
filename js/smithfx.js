/* ---------- 鍛造特效 ----------
 強化、附魔、插卡、重鑄、升品按下去之後，在視窗上蓋一層短動畫，再顯示結果。
 結果在動畫開始前就已經算好、存好了；這裡只負責演出，點畫面任何地方可以跳過。
 S.set.smFx：2 完整、1 精簡（只有結果）、0 關閉。自動強化不會播放。 */
const SMFX_N={refine:'強化',enchant:'附魔',card:'插卡',reforge:'重鑄',upq:'升品',craft:'製作',salv:'分解'};
// 鍛造特效/鍛造1～4.webp、掉寶1～2.webp：每張 4 排 × 6 格，中央留空給裝備。白色的排會染成屬性或品質的顏色。圖還沒載好時用程式畫的版本
const SFI={};function sfImg(n){let o=SFI[n];if(!o){o=SFI[n]={im:new Image(),ok:false};o.im.onload=()=>o.ok=true;o.im.src=`鍛造特效/${n}.webp`}return o}
const sfPre=()=>{if(S&&S.set.smFx)for(const n of['鍛造1','鍛造2','鍛造3','鍛造4','鐵鎚'])sfImg(n)};
let sfOff=null;
// row 排、f 第幾格（超過 6 接下一排）；col 有給就染色，再疊一層淡淡的原色讓中心保持發亮
function sfDraw(g,n,row,f,cx,cy,D,col,al=1){const I=sfImg(n);if(!I.ok||f<0||al<=0)return false;f=F(f);const sx=f%6*256,sy=(row+F(f/6))*256;if(sy>=1024)return true;
 if(!col){g.globalAlpha=al;g.drawImage(I.im,sx,sy,256,256,cx-D/2,cy-D/2,D,D);g.globalAlpha=1;return true}
 if(!sfOff){sfOff=document.createElement('canvas');sfOff.width=sfOff.height=256}const o=sfOff.getContext('2d');o.globalCompositeOperation='source-over';o.clearRect(0,0,256,256);o.drawImage(I.im,sx,sy,256,256,0,0,256,256);o.globalCompositeOperation='source-atop';o.fillStyle=col;o.fillRect(0,0,256,256);
 g.save();g.globalAlpha=al;g.drawImage(sfOff,cx-D/2,cy-D/2,D,D);g.globalCompositeOperation='lighter';g.globalAlpha=al*.55;g.drawImage(I.im,sx,sy,256,256,cx-D/2,cy-D/2,D,D);g.restore();return true}
// 製作與分解：不是針對身上的裝備，直接播
function smFxMake(rk,k,n){if(S.set.smFx&&P==='smith')setTimeout(()=>smFxPlay({a:'craft',slot:rk,k0:k,k1:k,ok:true,col:'#e08a2e',t:'製作完成',d:`${qTag(k)}${nm(k)}${n>1?` ×${n}`:''}`}))}
function smFxSalv(k,o){const m=Object.keys(o.got)[0];if(S.set.smFx&&P==='smith')setTimeout(()=>smFxPlay({a:'salv',slot:'',k0:k,k1:m||k,ok:true,col:'#d9c08a',t:`分解 ${o.n} 件`,d:`得到 ${gotTxt(o.got)}`}))}
let sfx=null;
const sfxCalm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
// 動作前記下原本的樣子；eq 是正在處理的人身上的裝備
function smFxPre(a,slot,eq){return SMFX_N[a]&&S.set.smFx&&eq&&eq[slot]?{a,slot,k0:eq[slot],z:S.zeny,g:own('guard')}:null}
function smFxPost(p,eq,arg){if(!p||S.zeny===p.z)return;const k=eq[p.slot];if(!k)return;const q0=qOf(p.k0),q1=qOf(k),r0=rf(p.k0),r1=rf(k);
 const main=x=>eqParts(x).find(t=>/^(ATK|MATK|DEF) \d/.test(t))||'',o={a:p.a,slot:p.slot,k0:p.k0,k1:k,ok:true,col:'#d9a520',t:'',d:''};
 if(p.a==='refine'){o.ok=r1>r0;o.col=r1>=10?'#b0569c':r1>=7?'#3f7fbf':'#d9a520';const saved=!o.ok&&own('guard')<p.g;o.safe=saved;
  o.t=o.ok?`強化成功 +${r1}`:saved?'守護卷軸擋下了':'強化失敗';o.d=o.ok?`${main(p.k0)} → <b>${main(k)}</b>`:saved?`強化等級維持 +${r1}`:r1<r0?`+${r0} 跌回 +${r1}`:`維持 +${r1}`}
 else if(p.a==='enchant'){const e=elOf(k);o.col=ELC[e]||o.col;o.t=`附上${e}屬性`;o.d=p.slot==='rh'?`攻擊變成${e}屬性`:`${e}屬性抗性 +${R((RES_SLOT[IT(k).slot]||0)*100)}%`}
 else if(p.a==='card'){const T=ITEMS[arg];o.card=T.mon;o.col=CSC[T.cs]||o.col;o.t=`嵌入${T.n}`;o.d=fxText(CARD_FX[T.mon])}
 else if(p.a==='reforge'){o.col=QC[q1];o.t='重鑄完成';o.d=`<span class="afr">${affChips(k)}</span>`}
 else{o.ok=q1>q0;o.col=o.ok?QC[q1]:'#8a8f94';o.t=o.ok?`升為${QN[q1]}品質`:'升品失敗';o.d=o.ok?`<span class="afr">${affChips(k)}</span>`:`材料用掉了，品質維持${QN[q0]}`}
 smFxPlay(o)}
function smFxEnd(){if(!sfx)return;cancelAnimationFrame(sfx.raf);clearTimeout(sfx.to);sfx.el.remove();sfx=null}
const SFX_HAMMER='<svg class="sfh" viewBox="0 0 64 64" aria-hidden="true"><rect x="29" y="22" width="7" height="38" rx="3" fill="#8a5a33" stroke="#4d2f18" stroke-width="2"/><rect x="12" y="6" width="40" height="20" rx="4" fill="#8d979f" stroke="#3e474e" stroke-width="2.4"/><path d="M16 11h32" stroke="#cfd6da" stroke-width="3" stroke-linecap="round"/></svg>';
function smFxPlay(o){smFxEnd();const box=document.querySelector('#ov .dlg');if(!box||P!=='smith')return;
 const full=S.set.smFx===2&&!sfxCalm(),lead=full?{refine:980,enchant:900,card:820,reforge:950,upq:1050,craft:620,salv:520}[o.a]:0,hold=full?1700:900;
 const el=document.createElement('div');el.className='sfx '+o.a;el.style.setProperty('--c',o.col);
 el.innerHTML=`<div class="sfs"><canvas aria-hidden="true"></canvas><div class="sfi">${itIcon(lead?o.k0:o.k1,84)}</div>${o.a==='refine'&&lead?sfImg('鐵鎚').ok?'<img class="sfh im" src="鍛造特效/鐵鎚.webp" alt="">':SFX_HAMMER:''}${o.card&&lead?`<div class="sfc" style="--c:${o.col}">${cardPic(o.card,0,60)}</div>`:''}</div>
  <div class="sfr" role="status"></div><small class="sfk">點一下跳過</small>`;
 box.appendChild(el);const cv=el.querySelector('canvas'),st=el.querySelector('.sfs'),W=st.clientWidth,H=st.clientHeight,dp=Math.min(2,devicePixelRatio||1);cv.width=W*dp;cv.height=H*dp;const g=cv.getContext('2d');g.scale(dp,dp);
 const me=sfx={el,raf:0,to:0,o},cx=W/2,cy=H/2,ps=[],ic=el.querySelector('.sfi'),hm=el.querySelector('.sfh'),cd=el.querySelector('.sfc');const D=Math.min(290,W),art=sfImg('鍛造1').ok&&sfImg('鍛造2').ok&&sfImg('鍛造3').ok&&sfImg('鍛造4').ok,dr=(n,row,f,col,al)=>sfDraw(g,n,row,f,cx,cy,D,col,al);let shown=false,t0=performance.now(),lt=t0,hit=0,hT=0;
 const burst=(n,col,sp,gr=0,y=cy)=>{for(let i=0;i<n;i++){const a=Math.random()*6.283,v=sp*(.35+Math.random()*.65);ps.push({x:cx,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(gr?sp*.3:0),l:1,d:1.1+Math.random()*1.2,s:1.5+Math.random()*3,c:Array.isArray(col)?col[F(Math.random()*col.length)]:col,g:gr})}};
 const ring=(r,a,w,c)=>{if(a<=0)return;g.globalAlpha=Math.min(1,a);g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(cx,cy,Math.max(0,r),0,6.283);g.stroke();g.globalAlpha=1};
 const glow=(r,a,c)=>{const G=g.createRadialGradient(cx,cy,0,cx,cy,r);G.addColorStop(0,c);G.addColorStop(1,c+'00');g.globalAlpha=Math.max(0,Math.min(1,a));g.fillStyle=G;g.fillRect(cx-r,cy-r,r*2,r*2);g.globalAlpha=1};
 const reveal=()=>{shown=true;if(hm)hm.remove();if(cd)cd.remove();ic.innerHTML=itIcon(o.k1,84);ic.style.transform='';const again=o.a==='card'||o.a==='enchant'?null:$('db').querySelector(`button[data-a="${o.a}"][data-k="${o.slot}"]:not(:disabled)`);
  el.classList.add('done',o.ok?'ok':o.safe?'safe':'ng');el.querySelector('.sfr').innerHTML=`<b>${o.t}</b><div>${o.d}</div>${again?`<button type="button" class="btn sm" data-sfx="again">再${SMFX_N[o.a]}一次</button>`:''}`;el.querySelector('.sfk').textContent='點一下關閉';
  if(!sfxCalm()&&!art)o.ok?burst(full?70:28,[o.col,'#ffe9a8','#fff'],full?210:140,60):burst(full?26:12,o.safe?['#7fb4e6','#dcefff']:['#6d6a66','#9a948c'],110,240);
  me.to=setTimeout(()=>{if(sfx===me)smFxEnd()},hold+(again?700:0))};
 el.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('[data-sfx=again]')){const b=$('db').querySelector(`button[data-a="${o.a}"][data-k="${o.slot}"]:not(:disabled)`);smFxEnd();if(b)b.click();return}if(!shown&&lead){t0=performance.now()-lead;return}smFxEnd()});
 const frame=now=>{if(sfx!==me)return;const dt=Math.min(.05,(now-lt)/1000),t=now-t0,p=lead?Math.min(1,t/lead):1;lt=now;g.clearRect(0,0,W,H);
  if(!shown&&lead&&art){
   if(o.a==='refine'){const ph=p*3,i=Math.min(2,F(ph)),q=ph-i,ang=q<.62?14-96*Math.pow(q/.62,2.4):-82+96*((q-.62)/.38);if(hm)hm.style.transform=`rotate(${ang}deg)`;
    if(q>=.62&&hit===i){hit++;hT=now;ic.style.transform=`translateY(${3+i}px) scale(1.04,.94)`;setTimeout(()=>{if(sfx===me&&!shown)ic.style.transform=''},80)}
    if(hT){const f=1+(now-hT)/42;if(f<6)dr('鍛造1',0,f)}}
   else if(o.a==='enchant')dr('鍛造2',0,p*9,o.col);
   else if(o.a==='card'){dr('鍛造3',0,p*6);const e=p*p*(3-2*p);if(cd){cd.style.transform=`translate(-50%,-50%) translateY(${-118*(1-e)}px) rotateY(${e*540}deg) scale(${1.15-.85*e})`;cd.style.opacity=p>.93?String((1-p)/.07):'1'}}
   else if(o.a==='reforge'){dr('鍛造3',2,p*8);ic.style.transform=`rotate(${Math.sin(t/38)*3*p}deg)`}
   else if(o.a==='craft'){ic.style.opacity=p<.55?'0':String((p-.55)/.45);dr('鍛造4',3,p*3)}
   else if(o.a==='salv'){dr('鍛造4',2,p*3);ic.style.transform=`rotate(${Math.sin(t/26)*4*p}deg)`;ic.style.opacity=String(1-Math.max(0,p-.6)*2)}
   else{dr('鍛造4',0,p*7,QC[Math.min(4,qOf(o.k0)+1)]);ic.style.transform=`translateY(${-10*p}px) scale(${1+.08*p})`}
   if(p>=1){ic.style.opacity='';reveal()}}
  else if(shown&&lead&&art){const u=(now-t0-lead)/75,f0={enchant:9,card:6,reforge:8,upq:7,craft:3,salv:3}[o.a];
   if(o.a==='refine')o.ok?dr('鍛造1',1,4+u*.9<12?4+u*.9:99):o.safe?u<6*1.6&&dr('鍛造2',2,u/1.6):u<6*1.3&&dr('鍛造1',3,u/1.3);
   else if(o.a==='upq'&&!o.ok)u<6*1.4&&dr('鍛造2',3,u/1.4);
   else{const f=f0+u*.8,mx=o.a==='craft'||o.a==='salv'?6:12;if(f<mx)dr(...{enchant:['鍛造2',0,f,o.col],card:['鍛造3',0,f],reforge:['鍛造3',2,f],upq:['鍛造4',0,f,o.col],craft:['鍛造4',3,f],salv:['鍛造4',2,f]}[o.a])}
   if(o.ok)glow(110,.45-u*.02,o.col)}
  else if(!shown&&lead){
   if(o.a==='refine'){const n=3,ph=p*n,i=Math.min(n-1,F(ph)),q=ph-i,ang=q<.62?-62*(1-Math.pow(q/.62,3)):-62*((q-.62)/.38);if(hm)hm.style.transform=`rotate(${ang}deg)`;if(q>=.62&&hit===i){hit++;burst(16+i*8,['#ffd76a','#ff9d3a','#fff3c4'],150+i*50,380,cy-14);ic.style.transform=`translateY(${3+i}px) scale(${1.04},.95)`;setTimeout(()=>{if(sfx===me&&!shown)ic.style.transform=''},80)}glow(70,.25+.35*p,'#ff9d3a')}
   else if(o.a==='enchant'){glow(60+40*p,.25+.6*p,o.col);for(let i=0;i<10;i++){const a=i/10*6.283+p*p*11,r=(1-p*p)*104+8;g.fillStyle=o.col;g.globalAlpha=.9;g.beginPath();g.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r*.72,3+2.5*p,0,6.283);g.fill();g.globalAlpha=.3;g.beginPath();g.arc(cx+Math.cos(a-.22)*(r+5),cy+Math.sin(a-.22)*(r+5)*.72,3,0,6.283);g.fill();g.globalAlpha=1}ring(112*(1-p*p),.7,2,o.col)}
   else if(o.a==='card'){const e=p*p*(3-2*p);if(cd){cd.style.transform=`translate(-50%,-50%) translateY(${-118*(1-e)}px) rotateY(${e*540}deg) scale(${1.15-.85*e})`;cd.style.opacity=p>.93?String((1-p)/.07):'1'}glow(50+50*e,.15+.6*e,o.col);ring(18+60*(1-e),.25+.6*e,2,'#ffe9a8')}
   else if(o.a==='reforge'){glow(90,.2+.45*p,o.col);g.save();g.translate(cx,cy);for(const[rr,dir,n]of[[66,1,8],[92,-1,12]]){g.save();g.rotate(dir*p*p*7);g.strokeStyle=o.col;g.globalAlpha=.35+.5*p;g.lineWidth=1.6;g.beginPath();g.arc(0,0,rr*(1-.18*p),0,6.283);g.stroke();for(let i=0;i<n;i++){const a=i/n*6.283,r2=rr*(1-.18*p);g.save();g.translate(Math.cos(a)*r2,Math.sin(a)*r2);g.rotate(a+.785);g.strokeRect(-4,-4,8,8);g.restore()}g.restore()}g.restore();g.globalAlpha=1;ic.style.transform=`rotate(${Math.sin(t/38)*3*p}deg)`}
   else{const w=16+46*p,G=g.createLinearGradient(cx-w,0,cx+w,0),c=QC[Math.min(4,qOf(o.k0)+1)];G.addColorStop(0,c+'00');G.addColorStop(.5,c);G.addColorStop(1,c+'00');g.globalAlpha=.25+.6*p;g.fillStyle=G;g.fillRect(cx-w,0,w*2,H);g.globalAlpha=1;if(Math.random()<.7)ps.push({x:cx+(Math.random()-.5)*w*1.5,y:H,vx:0,vy:-130-Math.random()*140,l:1,d:.9,s:2+Math.random()*2,c:'#fff3c4',g:0});ic.style.transform=`translateY(${-10*p}px) scale(${1+.08*p})`}
   if(p>=1)reveal()}
  else if(shown||!lead){if(!shown)reveal();const u=(now-t0-lead)/1000;if(o.ok&&!sfxCalm()){glow(110,.75-u*.45,o.col);ring(30+u*230,.9-u*1.6,4,o.col);ring(16+u*160,.7-u*1.4,2,'#ffe9a8')}else if(o.safe&&!sfxCalm()){glow(84,.6-u*.35,'#7fb4e6');ring(58,1.1-u*.7,4,'#7fb4e6')}}
  for(let i=ps.length;i--;){const q=ps[i];q.l-=dt*q.d;if(q.l<=0){ps.splice(i,1);continue}q.vy+=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;g.globalAlpha=q.l;g.fillStyle=q.c;g.beginPath();g.arc(q.x,q.y,q.s*q.l,0,6.283);g.fill()}g.globalAlpha=1;
  me.raf=requestAnimationFrame(frame)};
 me.raf=requestAnimationFrame(frame)}
const smFxSeg=()=>`<div class="srow smfxs"><span>鍛造特效<small>強化、附魔、插卡、重鑄、升品、製作與分解時播放</small></span><span class="seg" role="group" aria-label="鍛造特效">${[[2,'完整'],[1,'精簡'],[0,'關閉']].map(([v,t])=>`<button type="button" class="keep" data-a="smfx" data-n="${v}" data-k="${v}" aria-pressed="${S.set.smFx===v}">${t}</button>`).join('')}</span></div>`;
