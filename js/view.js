const pArrow=(p,Wd)=>p.x===0?'⇠':p.x===Wd.w-1?'⇢':p.y===0?'⇡':'⇣';
/* ---------- 畫面 ---------- */
// ── 動畫排程：全部動畫共用一個節拍，平常每秒 30 次、省電模式 15 次。
// 看不到的（捲到畫面外、手機上被視窗蓋住）和沒有東西在動的都不畫；全部都不用畫時只留低頻檢查，讓手機休息 ──
const VIS={scene:true,mapvp:true,harv:true,stWin:true},FR=[];
if(window.IntersectionObserver){const io=new IntersectionObserver(es=>{for(const e of es)VIS[e.target.id]=e.isIntersecting;frWake()});for(const k in VIS){const e=document.getElementById(k);if(e)io.observe(e)}}
const mapLiveOn=()=>typeof P!=='undefined'&&typeof mapTop!=='undefined'&&(P==='map'&&mapTop==='live'||WNB.some(w=>w.s&&w.s.n.p==='map'&&w.s.n.v.mapTop==='live'));
// 視窗寬度記下來，讀 innerWidth 會逼瀏覽器重新排版，被一大群魔物圍毆時會卡
let IW=innerWidth;addEventListener('resize',()=>{IW=innerWidth});
// 放大戰鬥畫面（S.ui.scBig）：畫面變寬變高，角色、魔物和特效照比例放大；其他欄位都排到下面
// 單欄排版或放大時，隊伍欄移到戰鬥畫面正下方；手機寬度或放大時用一人一列的精簡版
const SC1=matchMedia('(max-width:880px)');let bigNow=null,figK=1;
function scBig(){const b=!!(S&&S.ui&&S.ui.scBig),p=$('pwin'),sc=$('scene');bigNow=b;document.querySelector('main.grid').classList.toggle('big',b);sc.classList.toggle('big',b);p.classList.toggle('cpt',b||IW<=700);
 if(SC1.matches||b){if(sc.nextElementSibling!==p)sc.after(p)}else if(p.parentElement===sc.parentElement)$('harv').before(p);
 if(b)$('ptFootIn').after($('scCb'));else $('scMap').after($('scCb'));scLogDraw();   // 放大時連殺放到隊伍欄，右下角改放手記
 const z=$('scZ');z.setAttribute('aria-pressed',b);z.textContent=b?'⤡ 縮小':'⛶ 放大';z.title=b?'戰鬥畫面恢復原本大小':'放大戰鬥畫面，其他欄位排到下面';
 for(const v of PKV.values())v.el.remove();PKV.clear();bgDirty=true;if(S)render()}
addEventListener('resize',()=>scBig());
// 放大時，戰鬥畫面右下角疊上最近幾行簡潔手記（底色透明）；不管下面的手記是簡潔或詳細都一樣
let scLogT=0;
function scLogDraw(){clearTimeout(scLogT);scLogT=0;const e=$('scLog');if(!bigNow){e.textContent='';return}
 e.innerHTML=SL.slice(IW<=700?-4:-6).map(r=>r.m?`<div class="${r.m==='normal'?'':'sk'}">${esc(r.x)}<i>經驗 +${r.b.toLocaleString()}</i>${r.it.map(([t,n,big])=>`<${big?'b':'span'}>${esc(t)}${n>1?' ×'+n:''}</${big?'b':'span'}>`).join('')}</div>`
  :`<div class="${r.r?r.c==='warn'?'bad':r.c==='drop'?'loot':'sk':''}">${esc(r.x.replace(/^[✦✧⚠⚙]+\s*/,''))}</div>`).join('')}
const scLogAdd=()=>{if(bigNow&&!scLogT)scLogT=setTimeout(scLogDraw,120)};
const eco=()=>!!(S&&S.set&&S.set.eco),covered=()=>IW<=700&&!$('ov').hidden,seen=k=>k==='mapvp'?(mapLiveOn()&&!document.hidden):VIS[k]&&!document.hidden&&!covered();
let frT=null,frIdle=false,frLast=0;
function frame(fn,need){FR.push([fn,need])}
function frStep(t){let run=[];try{if(!document.hidden&&S&&A)run=FR.filter(f=>f[1]())}catch(e){console.error(e)}if(!run.length)return frArm(true);
 frLast=performance.now();try{for(const f of run)f[0](t)}finally{frArm(false)}}
function frArm(idle){frIdle=idle;
 if(idle){frT=setTimeout(()=>{frT=null;frPump()},100);return}
 if(eco()){frT=setTimeout(()=>{frT=null;frPump()},Math.max(0,66.7-4-(performance.now()-frLast)));return}
 frT=requestAnimationFrame(t=>{frT=null;frStep(t)})}
function frPump(){if(frT)return;frT=requestAnimationFrame(t=>{frT=null;frStep(t)})}
function frWake(){if(frT&&frIdle){clearTimeout(frT);frT=null;frArm(false)}}
function shade(h,f){const n=parseInt(h.slice(1),16);return'#'+[16,8,0].map(s=>z(Math.round(((n>>s)&255)*f).toString(16))).join('')}
function heroSVG(cls,adv,route){const c=CLS[cls],rr=adv&&route?c.routes[route]:null,coat=rr?rr.coat:c.coat;
 const gear=cls==='sw'?`<g transform="rotate(25 50 42)"><rect x="48" y="14" width="4" height="32" rx="1" fill="${rr?'#f4f1d8':'#d6dde3'}"/><rect x="43" y="44" width="14" height="4" rx="1" fill="${rr?'#d4a52a':'#8a6a2f'}"/><rect x="48" y="47" width="4" height="9" fill="#5a3b22"/></g>`
  :cls==='mg'?`<line x1="52" y1="20" x2="52" y2="76" stroke="#8a5a2b" stroke-width="3.5" stroke-linecap="round"/><circle cx="52" cy="17" r="5" fill="${rr?rr.cape:'#7fd3ff'}"/><circle cx="52" cy="17" r="8" fill="${rr?rr.cape:'#7fd3ff'}" opacity=".3"/>`
  :`<path d="M49 26 Q63 46 49 66" stroke="${rr?rr.cape:'#7a4a20'}" stroke-width="3.5" fill="none" stroke-linecap="round"/><line x1="49" y1="26" x2="49" y2="66" stroke="#eee" stroke-width="1"/><rect x="10" y="34" width="6" height="18" rx="2" fill="#7a4a20"/>`;
 const hat=cls==='mg'?`<path d="M17 21 L30 -2 Q33 -4 34 0 L47 21 Z" fill="${rr?shade(rr.coat,.6):'#4b2c7a'}"/><rect x="14" y="18" width="36" height="5" rx="2.5" fill="${rr?rr.cape:'#3a215f'}"/>`:'';
 const cape=rr?`<path d="M20 38 L11 72 Q32 77 53 72 L44 38Z" fill="${rr.cape}"/>`:'';
 const emb=rr&&route==='tank'?`<path d="M6 40 L16 36 L26 40 L24 56 L16 62 L8 56Z" fill="#cfd6dc" stroke="#6b7680"/>`:rr&&route==='sup'?`<path d="M30 46 h4 v4 h4 v4 h-4 v4 h-4 v-4 h-4 v-4 h4z" fill="#fff" opacity=".9"/>`:'';
 return`<svg viewBox="0 -4 64 86" width="70" height="92" aria-hidden="true"><ellipse cx="32" cy="79" rx="17" ry="3.5" fill="#0003"/>${cape}<rect x="24" y="60" width="7" height="17" rx="2" fill="#3b2f2a"/><rect x="34" y="60" width="7" height="17" rx="2" fill="#3b2f2a"/><path d="M19 39 Q32 32 45 39 L47 63 Q32 68 17 63 Z" fill="${coat}"/><rect x="18" y="53" width="28" height="4" fill="${rr?'#d4a52a':'#5a3b22'}"/><circle cx="32" cy="26" r="12.5" fill="#f3d2b3"/><path d="M19.5 25 Q21 12 32 12 Q44 12 45 25 Q39 18 32 19.5 Q25 18 19.5 25Z" fill="${c.hair}"/><circle cx="27.5" cy="28" r="1.8" fill="#222"/><circle cx="36.5" cy="28" r="1.8" fill="#222"/><path d="M29 33 Q32 35 35 33" stroke="#9a5a44" stroke-width="1.3" fill="none"/>${hat}${gear}${emb}</svg>`}
// 角色立繪：有圖檔的職業＋性別用「腳色姿勢」資料夾的圖，其餘沿用向量小人
const POSE={'sw|f':'劍士_女','sw|m':'劍士_男','mg|m':'法師_男','mg|f':'法師_女','ar|f':'弓手_女','ar|m':'弓手_男'};
// who：要照誰的髮型和頭盔畫；沒給就用預設造型
function heroPic(cls,g,adv,route,sit,who){const w=who||{cls,g,adv,route},k=POSE[cls+'|'+g]&&lookPn(w);
 return k?`<canvas class="pose${sit?' sit':''}" data-k="${k}_${sit?'坐姿':'站姿'}${lookKey(w)}" width="${PW}" height="${PH}" aria-hidden="true"></canvas>`:heroSVG(cls,adv,route)}
// 原圖只載入一次並縮成 PW×PH 快取，之後每個畫面都從快取複製，移動和重繪才不會卡
const PW=330,PH=440,POSE_C={};
// 需要在遊戲裡左右翻轉的立繪（原圖面向左邊時加進來，並把 POSE_M 的 cx 改成 PW-cx）。男法師已換成朝右的新圖，目前沒有
const POSE_FLIP=new Set([]),pFlip=k=>POSE_FLIP.has(k.replace(/_(站姿|坐姿)$/,''));
function poseSrc(k){let o=POSE_C[k];if(o)return o;o=POSE_C[k]={};if(k.includes('@')){lookPose(k,o,()=>document.querySelectorAll('canvas.pose').forEach(paintPose));return o}const im=new Image();
 im.onload=()=>{let c=im,w=im.naturalWidth,h=im.naturalHeight;while(w>PW*2){w=Math.round(w/2);h=Math.round(h/2);const t=document.createElement('canvas');t.width=w;t.height=h;const x=t.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,w,h);c=t}
  const f=document.createElement('canvas');f.width=PW;f.height=PH;const x=f.getContext('2d');x.imageSmoothingQuality='high';if(pFlip(k)){x.translate(PW,0);x.scale(-1,1)}x.drawImage(c,0,0,PW,PH);o.c=f;o.im=im;document.querySelectorAll('canvas.pose').forEach(paintPose)};
 im.src=`腳色姿勢/${k}.png`;return o}
function paintPose(cv){const o=poseSrc(cv.dataset.k);if(!o.c||cv._k===cv.dataset.k)return;cv._k=cv.dataset.k;const x=cv.getContext('2d');x.clearRect(0,0,cv.width,cv.height);x.imageSmoothingQuality='high';x.drawImage(cv.width>PW&&o.im&&!pFlip(cv.dataset.k)?o.im:o.c,0,0,cv.width,cv.height)}
// 顯示得比較大的立繪（裝備欄）用兩倍解析度，直接從原圖畫，手機上才清楚
const bigPic=h=>h.replace(`width="${PW}" height="${PH}"`,`width="${PW*2}" height="${PH*2}"`);
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1){if(n.matches('canvas.pose'))paintPose(n);else n.querySelectorAll('canvas.pose').forEach(paintPose)}}).observe(document.documentElement,{childList:true,subtree:true});
const RMQ=matchMedia('(prefers-reduced-motion: reduce)');
// ── 攻擊動作：腳色攻擊動作/<女|男><職業>.png 是一排橫向連續動作，載入時自動切成數格 ──
// 只在上方打怪欄播放。沒有對應圖檔的職業就維持原本的站姿。
// 誰出的手，傷害數字、扣血與倒下就等誰的動作揮到（箭／法術射到）那一刻才顯示。
// IMPS：依實際命中時刻排程的事件佇列（各招獨立計時，不互相提前沖掉）；PEN：魔物 uid → 畫面上還沒扣的傷害
let swAct=false,swDur0=.45,curImp=0,dyMon=null,dyT=0,lastBase=20;const PEN=new Map(),IMPS=[];
const animSpd=()=>clamp(1+((S&&S.speed||1)-1)*.25,1,2.2);
function impRun(now,uid){for(let i=0;i<IMPS.length;){const o=IMPS[i];if(uid!=null?o.uid===uid:now>=o.t){IMPS.splice(i,1);try{o.f()}catch(e){console.error(e)}}else i++}}
function impFlushAll(){const q=IMPS.splice(0);for(const o of q)try{o.f()}catch(e){console.error(e)}}
function later(f,uid){if(Q||!seen('scene')||S.speed>5||curImp<=performance.now())return f();IMPS.push({t:curImp,uid:uid??null,f});frWake()}
frame(now=>impRun(now),()=>IMPS.length>0);
const hpShow=m=>m.max?clamp((m.hp+(PEN.get(m.uid)||0))/m.max,0,1):1;
function hurtLater(m,v,f){if(!m)return f();PEN.set(m.uid,(PEN.get(m.uid)||0)+v);later(()=>{const r=(PEN.get(m.uid)||0)-v;if(r>0)PEN.set(m.uid,r);else PEN.delete(m.uid);if(shownMon&&shownMon.uid===m.uid)$('mhp').style.width=hpShow(shownMon)*100+'%';f()},m.uid)}
const vpop=(t,w,c)=>later(()=>pop(t,w,c),w==='mon'&&A&&A.mon?A.mon.uid:null);
// 出手後多久打到：飛行物對齊到達魔物那一刻、範圍技對齊爆發點、近身對齊揮擊頂點
const impT=(sid,cls,D)=>{const s=animSpd(),e=SKFX[sid];
 if(e?e.p:cls!=='sw')return D*.48+(e&&e.slow?.40:cls==='ar'?.24:.26)/s;
 if(e&&e.a)return D*.42+.16/s;
 return D*.48};
function swEnd(){if(!swAct)return;swAct=false;$('swing').hidden=true;$('heroSvg').style.visibility=''}
const ATK_C={},SWING_T=.45,SW_OY=160,swDur=()=>{const s=animSpd(),b=(layT(atkKey())||SWING_T)/s,a=A&&A.asp&&A.asp/s;return a&&a<b?Math.max(.14,a):Math.max(.16,b)};let swRaf=0;
function layFrames(im,L){const sx=im.naturalWidth/L.w,sy=im.naturalHeight/L.h;
 return L.f.map(f=>{const r=f.r;let x0=1e9,y0=1e9,x1=0,y1=0;for(let i=0;i<r.length;i+=4){x0=Math.min(x0,r[i]);y0=Math.min(y0,r[i+1]);x1=Math.max(x1,r[i]+r[i+2]);y1=Math.max(y1,r[i+1]+r[i+3])}
  const c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;const x=c.getContext('2d');x.beginPath();for(let i=0;i<r.length;i+=4)x.rect(r[i]-x0,r[i+1]-y0,r[i+2],r[i+3]);x.clip();
  x.drawImage(im,x0*sx,y0*sy,(x1-x0)*sx,(y1-y0)*sy,0,0,x1-x0,y1-y0);return{c,cx:f.cx-x0,feet:f.feet-y0,H:f.H||L.Href}})}
const atkKey=()=>lookNm(S)+lookKey(S);
function atkSrc(k){let o=ATK_C[k];if(o)return o;if(k.includes('@'))return lookAnim(k,'atk',ATK_C);o=ATK_C[k]={fr:null};const im=new Image(),L=ATK_LAY[k];o.Href=L&&L.Href;
 im.onload=()=>{try{o.fr=L?layFrames(im,L):cutSheet(im)}catch(e){o.fr=[]}};im.onerror=()=>{o.fr=[]};im.src=L&&L.src||`腳色攻擊動作/${k}.png`;return o}
// 走路動作：角色移動時取代站姿，依背景捲動的距離換格，腳步和地面對得上
const WALK_C={};let wkPh=0,wkOn=false;
function walkSrc(k){let o=WALK_C[k];if(o)return o;if(k.includes('@'))return lookAnim(k,'walk',WALK_C);o=WALK_C[k]={fr:null};const L=WALK_LAY[k];if(!L){o.fr=[];return o}o.Href=L.Href;
 const im=new Image();im.onload=()=>{try{o.fr=layFrames(im,L)}catch(e){o.fr=[]}};im.onerror=()=>{o.fr=[]};im.src=L.src;return o}
function heroFrame(f,ref){const pm=poseM(S),k=pm.H/(ref||f.H||1);
 const cv=$('swing'),x=cv.getContext('2d');x.clearRect(0,0,cv.width,cv.height);x.imageSmoothingQuality='high';
 x.drawImage(f.c,PW/2+pm.cx-f.cx*k,SW_OY+pm.feet-f.feet*k,f.c.width*k,f.c.height*k);cv.hidden=false;$('heroSvg').style.visibility='hidden'}
function walkTick(dt,v){if(swAct||!S)return;const o=walkSrc(atkKey()),on=v>8&&o.fr&&o.fr.length&&A.ph!=='dead';
 if(on){wkPh=(wkPh+v*dt/(o.st||48))%1;heroFrame(frAt(o,wkPh),o.Href);wkOn=true}
 else if(wkOn){wkOn=false;wkPh=0;$('swing').hidden=true;$('heroSvg').style.visibility=''}}
function cutSheet(im){
 const sc=Math.min(1,900/im.naturalHeight),w=Math.round(im.naturalWidth*sc),h=Math.round(im.naturalHeight*sc);
 const c=document.createElement('canvas');c.width=w;c.height=h;const cx=c.getContext('2d');cx.drawImage(im,0,0,w,h);
 const D=cx.getImageData(0,0,w,h).data,N=w*h,al=new Uint8Array(N);for(let i=0;i<N;i++)al[i]=D[i*4+3];
 // 1) 找出每格人物的身體（不透明像素最密集的直條）
 const col=new Int32Array(w);for(let y=0;y<h;y++)for(let i=0;i<w;i++)if(al[y*w+i]>40)col[i]++;
 let mx=0;for(const v of col)if(v>mx)mx=v;const thr=mx*.35,runs=[];
 for(let i=0;i<w;){if(col[i]>thr){const a=i;while(i<w&&col[i]>thr)i++;runs.push([a,i])}else i++}
 const mg=[];for(const q of runs){if(mg.length&&q[0]-mg[mg.length-1][1]<w*.03)mg[mg.length-1][1]=q[1];else mg.push(q)}
 const cores=mg.filter(q=>q[1]-q[0]>w*.02).map(q=>(q[0]+q[1])/2);if(!cores.length)return[];
 // 2) 相連的像素歸給同一格；劍光等把兩格連在一起的，就依左右距離分給最近的那格
 const own=new Int8Array(N).fill(-1),seen=new Uint8Array(N),stk=new Int32Array(N);
 for(let p=0;p<N;p++){if(al[p]<20||seen[p])continue;let sp=0,mnx=w,mxx=0;const mem=[];stk[sp++]=p;seen[p]=1;
  while(sp){const q=stk[--sp];mem.push(q);const qx=q%w,qy=(q-qx)/w;if(qx<mnx)mnx=qx;if(qx>mxx)mxx=qx;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=qx+dx,ny=qy+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const n=ny*w+nx;if(!seen[n]&&al[n]>=20){seen[n]=1;stk[sp++]=n}}}
  if(mem.length<30)continue;
  let cs=cores.map((v,i)=>i).filter(i=>cores[i]>=mnx&&cores[i]<=mxx);
  if(!cs.length){const m=(mnx+mxx)/2;let b=0;cores.forEach((v,i)=>{if(Math.abs(v-m)<Math.abs(cores[b]-m))b=i});cs=[b]}
  for(const q of mem){const qx=q%w;let b=cs[0];for(const i of cs)if(Math.abs(cores[i]-qx)<Math.abs(cores[b]-qx))b=i;own[q]=b}}
 // 3) 每格裁成獨立小圖，記下腳底、身體中線與身高（對齊站姿用）
 const band=Math.max(3,h*.012);
 return cores.map((cc,i)=>{let x0=w,y0=h,x1=-1,y1=-1,head=h;
  for(let p=0;p<N;p++)if(own[p]===i){const x=p%w,y=(p-x)/w;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(Math.abs(x-cc)<=band&&al[p]>40&&y<head)head=y}
  if(x1<0)return null;const fw=x1-x0+1,fh=y1-y0+1,f=document.createElement('canvas');f.width=fw;f.height=fh;
  const fx=f.getContext('2d'),o=fx.createImageData(fw,fh);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const p=y*w+x;if(own[p]!==i)continue;const j=((y-y0)*fw+(x-x0))*4;o.data[j]=D[p*4];o.data[j+1]=D[p*4+1];o.data[j+2]=D[p*4+2];o.data[j+3]=D[p*4+3]}
  fx.putImageData(o,0,0);return{c:f,cx:cc-x0,feet:y1-y0,H:y1-head}}).filter(Boolean)}
// 量站姿圖的腳底、中線、身高，讓攻擊動作和站姿一樣大、站在同一個位置
const poseM=c=>{const L=LOOKS[lookId(c)];if(L)return L.pm;const pk=POSE[c.cls+'|'+c.g],po=pk&&poseSrc(pk+'_站姿');return(po&&poseMeasure(po,pk))||{cx:PW/2,feet:PH*.97,H:PH*.9}};
function poseMeasure(o,k){const b=POSE_M[k];if(b)return{cx:b[0],feet:b[1],H:b[2]};if(o.m||!o.c)return o.m;try{const x=o.c.getContext('2d'),D=x.getImageData(0,0,PW,PH).data;let sw=0,sx=0,feet=0;
 for(let y=0;y<PH;y++)for(let i=0;i<PW;i++)if(D[(y*PW+i)*4+3]>40){sw++;sx+=i;if(y>feet)feet=y}
 const cx=sw?sx/sw:PW/2;let head=PH;for(let y=0;y<PH&&head===PH;y++)for(let i=Math.round(cx-PW*.02);i<=cx+PW*.02;i++)if(D[(y*PW+i)*4+3]>40){head=y;break}
 return o.m={cx,feet,H:feet-head}}catch(e){return null}}
function swingStart(sid){const D=swDur();if(Q||!S||!POSE[S.cls+'|'+S.g]||!seen('scene'))return D;const o=atkSrc(atkKey());if(!o.fr||!o.fr.length)return D;
 const now=performance.now();if(swAct&&A.sw&&now-A.sw<swDur0*550)return D;A.sw=now;swDur0=D;swAct=true;swRaf=1;frWake();return D}
function swingTick(){swRaf=0;const cv=$('swing'),ps=$('heroSvg'),o=ATK_C[atkKey()],e=(performance.now()-(A.sw||0))/1000;
 const stop=()=>{cv.hidden=true;ps.style.visibility='';swAct=false};
 if(!o||!o.fr||!o.fr.length||e>=swDur0||A.ph==='dead'||A.ph==='travel')return stop();
 const pm=poseM(S);
 const fr=o.fr,f=frAt(o,e/swDur0),hs=fr.map(q=>q.H).sort((a,b)=>a-b),k=pm.H/(o.Href||hs[0]||1);
 const x=cv.getContext('2d');x.clearRect(0,0,cv.width,cv.height);x.imageSmoothingQuality='high';
 x.drawImage(f.c,PW/2+pm.cx-f.cx*k,SW_OY+pm.feet-f.feet*k,f.c.width*k,f.c.height*k);
 cv.hidden=false;ps.style.visibility='hidden';swRaf=1}
frame(swingTick,()=>swRaf);
/* ---------- 同伴的動作 ----------
 和主角共用同一批攻擊、走路圖。只有換格時才重畫，畫布也比主角小，三個人一起動也不會太耗電。
 CPA：正在出手的同伴 id → {t 開始時間, D 動作長度}；沒在出手而隊伍在走時播走路 */
const CPA=new Map();let cwOn=false,cwPh=0;
const cpEl=id=>document.getElementById('cp-'+id),cpKey=c=>lookNm(c)+lookKey(c);
function compDraw(c,f,ref){const e=cpEl(c.id),cv=e&&e.querySelector('.cswing');if(!cv)return;if(cv._f===f&&!cv.hidden)return;cv._f=f;
 const pm=poseM(c),k=pm.H/(ref||f.H||1),q=cv.height/600,x=cv.getContext('2d');
 x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.setTransform(q,0,0,q,0,0);x.imageSmoothingQuality='high';
 x.drawImage(f.c,PW/2+pm.cx-f.cx*k,SW_OY+pm.feet-f.feet*k,f.c.width*k,f.c.height*k);cv.hidden=false;e.classList.add('mv')}
function compStop(id){const e=cpEl(id),cv=e&&e.querySelector('.cswing');if(cv){cv.hidden=true;e.classList.remove('mv')}}
// 出手：回傳這次動作的長度；上一次還沒播到五成半就不重來（攻速很快時才不會卡在第一格），命中排程仍各自獨立
function compSwing(c,asp){const s=animSpd(),b=(layT(cpKey(c))||SWING_T)/s,a=asp&&asp/s,D=a?a<b?Math.max(.14,a):Math.min(.7/s,Math.max(b,a*.55)):b,now=performance.now(),p=CPA.get(c.id);
 if(p&&now-p.t<p.D*550)return D;
 atkSrc(cpKey(c));CPA.set(c.id,{t:now,D});frWake();return D}
const compOf=id=>squad().find(c=>c.id===id&&!c.dead);
function compCast(id,sid,ts){if(!seen('scene'))return;const me=id==='me';skSay(id,sid);const c=!me&&compOf(id),D=c?compSwing(c):0;
 if(SK[sid]&&SK[sid].debuff&&SKFX[sid]&&c){fxSkill(sid,true,c,D,0);return}
 if(ULTS[sid]&&bigOn()){fxUlt(sid,.35/animSpd(),animSpd(),null,true);return}
 for(const t of ts)if(compOf(t)&&FX.length<20)fxAdd({k:BUFFX[sid]||'buff',type:'b',dur:.9/animSpd(),src:t})}
function compTick(){const now=performance.now(),off=A.ph==='dead'||A.ph==='travel';
 for(const[id,a]of[...CPA]){const c=compOf(id),e=(now-a.t)/1000,o=c&&ATK_C[cpKey(c)];
  if(!c||off||e>=a.D||o&&o.fr&&!o.fr.length){CPA.delete(id);compStop(id);continue}
  if(!o||!o.fr)continue;const fr=o.fr;compDraw(c,frAt(o,e/a.D),o.Href||(o.hm||(o.hm=Math.min(...fr.map(q=>q.H)))))}}
// 看不到戰鬥畫面、切圖或陣亡時一次結清排程
function hitSettle(){const now=performance.now();
 if(!seen('scene')||S.speed>5||A.ph==='dead'||A.ph==='travel'){
  swEnd();for(const id of[...CPA.keys()]){CPA.delete(id);compStop(id)}
  impFlushAll();PEN.clear();dyMon=null;
  if(A.ph==='dead'||A.ph==='travel'){FX.length=0}
  return}
 if(swAct&&now-A.sw>swDur0*1000+300)swEnd();
 for(const[id,a]of[...CPA])if(now-a.t>a.D*1000+300){CPA.delete(id);compStop(id)}
 if(IMPS.length)impRun(now);
 if(dyMon&&now-dyT>1800){const u=dyMon.uid;dyMon=null;impRun(Infinity,u);PEN.delete(u)}}
/* ---------- 隊伍欄裡的技能名稱與詠唱條 ----------
 吟唱中：名稱加進度；施放後停一下再淡出。普攻不顯示 */
const skBox=id=>document.getElementById('sk-'+id);
function skSay(id,sid){const e=SK[sid]&&!document.hidden&&!covered()&&S.speed<=5&&skBox(id);if(!e)return;e.innerHTML=skIcon(sid,20)+`<b>${SK[sid].n}</b>`;e._id='';e.classList.remove('on','go');void e.offsetWidth;e.classList.add('go');e._t=performance.now()}
function skCastDraw(id,c){const e=skBox(id);if(!e)return;if(c){const k=c.ac.id;if(e._id!==k||!e.classList.contains('on')){e._id=k;e.innerHTML=`${skIcon(k,20)}<b>${SK[k].n}</b><small></small>`;e.classList.remove('go');e.classList.add('on')}e.lastChild.textContent=Math.max(0,c.t).toFixed(1)+' 秒';e.style.setProperty('--p',R((1-c.t/c.tot)*100)+'%')}
 else if(e.classList.contains('on')||e._t&&performance.now()-e._t>1700){e.classList.remove('on','go');e._id='';e._t=0}}

frame(compTick,()=>CPA.size>0);
// 交戰中還沒輪到出手的同伴：原地起伏備戰，不要像定住一樣。魔物待機時本來就每格都在畫，這裡只是跟著移動一下位置
let cpRd=false;const cpFight=()=>S&&A&&(A.ph==='fight'||A.ph==='loot'||A.ph==='search')&&S.party.length>0&&!RMQ.matches&&seen('scene');
function compReady(now){const on=cpFight();squad().forEach((c,i)=>{const e=cpEl(c.id),q=e&&e.querySelector('.cpic');if(!q)return;const go=on&&!c.dead&&!e.classList.contains('mv'),w=go?.5-.5*Math.cos(now/1000*Math.PI*2/1.15+i*1.9):0;
 q.style.transform=go?`translate(${(w*1.6).toFixed(2)}px,${(-w*1.2).toFixed(2)}px) scale(${(1-.008*w).toFixed(4)},${(1+.022*w).toFixed(4)})`:''});cpRd=on}
frame(compReady,()=>cpRd||cpFight());
// 隊伍裡有人跑、有人還是走路時，各自維持自然的步速
const gaitK=c=>lookRun(c)===lookRun(S)?1:lookRun(c)?2.4:.45;
function compWalk(dt,v){const L=S?squad():[],on=v>8&&A.ph!=='dead'&&L.length>0;if(!on&&!cwOn)return;cwPh=on?cwPh+v*dt:0;
 L.forEach((c,i)=>{if(CPA.has(c.id))return;const o=on&&!c.dead&&walkSrc(cpKey(c));if(o&&o.fr&&o.fr.length)compDraw(c,frAt(o,(cwPh*gaitK(c)/(o.st||48)+(i+1)*.29)%1),o.Href);else compStop(c.id)});cwOn=on}
// ── 魔物圖：魔物圖/<名稱>.png（靜態）、魔物動作/<名稱>_待機.png、<名稱>_攻擊.png（各一排連續動作）──
// 直接開檔時瀏覽器不讓程式讀圖片像素，所以每張圖的切格範圍、地面線與身高事先算好放在這裡；沒有資料的魔物照舊用向量圖
// 一隻魔物可以有四組動作：idle 待機、atk 攻擊、hurt 受傷、die 倒下（MON_LAY 裡各一組切格資料；src 是圖檔，沒寫就照上面的檔名找）
// 缺哪一組，就用現有的圖加上程式算的姿勢代替；完全沒有圖檔的魔物用向量圖，同樣會呼吸、出手、受傷和倒下
const MIM={},MON_H=50,BOSS_H=76,MATK_T=.6,HURT_T=.34,MCW=400,MCH=300;
function monImg(n){let o=MIM[n];if(o)return o;o=MIM[n]={};const L=MON_LAY[n];if(!L)return o;
 const load=(key,paths,lay)=>{const im=new Image();let i=0;im.onload=()=>{o[key]=lay?{fr:monFrames(im,lay),L:lay}:{im,L:L.s}};im.onerror=()=>{if(++i<paths.length)im.src=paths[i]};im.src=paths[0]};
 if(L.s)load('s',[`魔物圖/${n}.png`]);const one=`魔物動作/${n}_動作.png`,ps=(l,w)=>l.src?[l.src]:l.one?[one]:[`魔物動作/${n}_${w}.png`,`魔物圖/${n}_${w}.png`];
 for(const[k,w]of[['idle','待機'],['atk','攻擊'],['hurt','受傷'],['die','倒下']])if(L[k])load(k,ps(L[k],w),L[k]);return o}
// 向量圖魔物：把 SVG 轉成圖片，和有圖檔的魔物走同一套動作
const MSV={};
function monVec(id,kind){const key=id+'|'+kind;let o=MSV[key];if(o)return o;o=MSV[key]={ok:false,im:new Image()};o.im.onload=()=>o.ok=true;
 o.im.src='data:image/svg+xml,'+encodeURIComponent(monSVG(MON[id],kind).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="320" height="380" '));return o}
function monFrames(im,L){const sx=im.naturalWidth/L.w,sy=im.naturalHeight/L.h;
 return L.f.map(f=>{const r=f.r;let x0=1e9,y0=1e9,x1=0,y1=0;for(let i=0;i<r.length;i+=4){x0=Math.min(x0,r[i]);y0=Math.min(y0,r[i+1]);x1=Math.max(x1,r[i]+r[i+2]);y1=Math.max(y1,r[i+1]+r[i+3])}
  const c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;const x=c.getContext('2d');if(r.length>4){x.beginPath();for(let i=0;i<r.length;i+=4)x.rect(r[i]-x0,r[i+1]-y0,r[i+2],r[i+3]);x.clip()}
  x.drawImage(im,x0*sx,y0*sy,(x1-x0)*sx,(y1-y0)*sy,0,0,x1-x0,y1-y0);return{c,x0,y0,cx:f.cx}})}
// 取一格圖：{c 圖, w,h 畫出來的大小, ax,ay 腳底中心在圖上的位置, real 是不是這個動作專用的圖}；st 動作、p 進度 0–1
function monCel(vm,st,p,t){const T=MON[vm.id],L0=MON_LAY[T.n],boss=vm.kind==='boss';
 if(!L0){const v=monVec(vm.id,st==='die'&&vm.kind==='elite'?'normal':vm.kind);if(!v.ok)return null;const w=boss?162:115;return{c:v.im,w,h:w*76/64,ax:w/2,ay:w*74/64,real:false}}
 const o=monImg(T.n),th=(boss?BOSS_H:MON_H)*2*(1+T.lv*.004)*(L0.z||1);
 const from=(sh,i,real)=>{const L=sh.L,b=sh===o.idle||!o.idle?sh:o.idle,k=th/Math.sqrt(b.L.f[0].H*b.fr[0].c.width)*(L.k||1),f=sh.fr[i];return{c:f.c,w:f.c.width*k,h:f.c.height*k,ax:(f.cx-f.x0)*k,ay:(L.g-f.y0)*k,real}};
 const at=(sh,q)=>Math.max(0,Math.min(sh.fr.length-1,Math.floor(q*sh.fr.length)));
 if(st==='die'&&o.die)return from(o.die,at(o.die,p),true);
 if((st==='hurt'||st==='die')&&o.hurt)return from(o.hurt,at(o.hurt,st==='die'?.99:p),st==='hurt');
 if(st==='chg'&&o.atk)return from(o.atk,Math.min(o.atk.L.wind??1,o.atk.fr.length-1),true);
 if(st==='atk'&&o.atk)return from(o.atk,at(o.atk,p),true);
 if(o.idle){const s=o.idle.L.seq||o.idle.fr.map((_,i)=>i),frz=st==='hurt'||st==='die';return from(o.idle,frz?0:s[Math.floor(t*(o.idle.L.fps||7))%s.length],st==='idle')}
 if(o.s){const S0=o.s.L,k=th/Math.sqrt(S0.H*(S0.W||S0.H)),w=(S0.ow||o.s.im.naturalWidth)*k,h=(S0.oh||o.s.im.naturalHeight)*k;return{c:o.s.im,w,h,ax:S0.cx*k,ay:S0.g*k,real:false}}
 return null}
// 各體型待機時的姿勢（沒有待機圖時用）：dx,dy 位移、r 旋轉（正值往右後仰）、sx,sy 縮放、kx 傾斜
const PO=()=>({dx:0,dy:0,r:0,sx:1,sy:1,kx:0});
function poseIdle(sh,t,boss){const o=PO(),w=(s,ph=0)=>Math.sin((t+ph)*Math.PI*2/s),b=boss?1.35:1;
 switch(sh){
 case'blob':{const q=w(1.1*b);o.sy=1+.07*q;o.sx=1-.05*q;break}
 case'mush':{const q=Math.max(0,w(1.2*b));o.dy=-9*q;o.sy=1+.06*w(1.2*b);o.sx=1-.04*w(1.2*b);break}
 case'plant':o.kx=.09*w(2.6*b);o.sy=1+.02*w(1.3);break;
 case'serpent':o.kx=.07*w(2*b);o.dx=3*w(2*b,.3);break;
 case'fish':o.r=.07*w(1.1*b);o.kx=.05*w(.8);break;
 case'fly':o.sy=1+.05*w(.5*b);o.r=.04*w(1.6);break;
 case'ghost':o.kx=.06*w(2.4*b);o.sy=1+.03*w(1.8);break;
 case'bug':case'crab':o.dx=2.2*w(.7*b);o.sy=1+.025*w(.35*b);break;
 case'golem':o.sy=1+.018*w(2.8*b);o.r=.018*w(3.6*b);break;
 default:o.sy=1+.035*w(1.5*b);o.sx=1-.018*w(1.5*b);o.r=.015*w(3)}
 return o}
// 出手（沒有攻擊圖時用）：先往後縮，再往左撲出去
const ez=(a,b,p)=>{p=clamp((p-a)/(b-a),0,1);return p*p*(3-2*p)};
function poseAtk(sh,p){const o=PO(),wd=ez(0,.34,p)-ez(.34,.52,p),hit=ez(.34,.52,p)-ez(.62,1,p);
 o.dx=12*wd-44*hit;
 switch(sh){
 case'blob':case'mush':o.dy=-46*Math.sin(Math.PI*clamp((p-.3)/.3,0,1));o.sy=1-.22*wd+.1*hit;o.sx=1+.16*wd;break;
 case'golem':case'human':o.r=.2*wd-.26*hit;o.sy=1+.05*wd-.05*hit;break;
 case'fly':case'ghost':case'fish':o.dy=-16*wd+18*hit;o.r=.16*wd-.3*hit;break;
 case'plant':case'serpent':o.kx=.22*wd-.42*hit;o.dx=6*wd-22*hit;o.sx=1+.12*hit;break;
 default:o.r=.1*wd-.14*hit;o.dy=-10*Math.sin(Math.PI*clamp((p-.3)/.35,0,1));o.sy=1-.1*wd}
 return o}
// 受傷：往後頓一下、身體後仰，沒有受傷圖時幅度大一點；a 是強度
function poseHurt(p,a,real){const o=PO(),k=Math.sin(Math.PI*Math.min(1,p*1.15))*(1-p*.35)*a,s=real?.55:1;
 o.dx=20*k+Math.sin(p*34)*3.5*(1-p)*a;o.r=.13*k*s;o.sy=1-.08*k*s;o.sx=1+.05*k*s;return o}
const poseMul=(o,q)=>({dx:o.dx+q.dx,dy:o.dy+q.dy,r:o.r+q.r,sx:o.sx*q.sx,sy:o.sy*q.sy,kx:o.kx+q.kx});
// 以腳底為支點畫一格；fl 閃白、rd 泛紅、al 透明度
function monDraw(x,f,gx,gy,o,fl=0,rd=0,al=1){x.save();x.translate(gx+o.dx,gy+o.dy);x.rotate(o.r);x.transform(1,0,-o.kx,1,0,0);x.scale(o.sx,o.sy);x.globalAlpha=al;x.drawImage(f.c,-f.ax,-f.ay,f.w,f.h);x.restore();
 const tint=(c,a)=>{if(a<=.01)return;x.save();x.globalCompositeOperation='source-atop';x.globalAlpha=Math.min(1,a);x.fillStyle=c;x.fillRect(0,0,MCW,MCH);x.restore()};tint('#ba3a28',rd);tint('#fffaf0',fl)}
// gnd：圖上已經畫了水面或地面的浮空魔物，不再往上浮
const monHov=T=>HOVER.has(T.sh)&&!(MON_LAY[T.n]||{}).gnd;
const monGy=(T,t,on=1)=>MCH-6-(monHov(T)?20+6*Math.sin(t*Math.PI*2/1.6)*on:0);
const monStill=()=>RMQ.matches||(S&&S.speed>5);
// 出手、受傷、閃避的起點；數字在揮劍動作播完才跳出來，受傷動作跟著數字一起播
function monAnimStart(m){if(Q||!m||m!==A.mon)return;A.mAtk={uid:m.uid,t:performance.now()}}
function monHurt(crit){const m=shownMon;if(!m||Q||monStill())return;const now=performance.now(),q=A.mHurt,again=q&&q.uid===m.uid&&now-q.t<450;A.mHurt={uid:m.uid,t:now,a:(crit?1.35:1)*(again?.55:1)*(m.kind==='boss'?.6:1),c:crit}}
function monDodge(){const m=shownMon;if(!m||Q||monStill())return;A.mDg={uid:m.uid,t:performance.now()}}
function monTick(now){const dt=Math.min(.1,(now-(monTick.l||now))/1000);monTick.l=now;corpseTick(now,dt);
 const cv=document.querySelector('#monSvg canvas.mimg');if(!cv||!shownMon||!A)return;
 const el=q=>q&&q.uid===shownMon.uid?(now-q.t)/1000:-1;monPaint(cv.getContext('2d'),shownMon,now/1000,el(A.mAtk),el(A.mHurt),A.mHurt,el(A.mDg))}
// 畫一格魔物：ma 出手、hu 受傷、dg 閃避各經過幾秒（負的表示沒有），H 受傷的強度與是否會心
function monPaint(x,vm,t,ma,hu,H,dg){const T=MON[vm.id],still=monStill();
 x.clearRect(0,0,MCW,MCH);x.imageSmoothingQuality='high';
 const isA=ma>=0&&ma<MATK_T,isH=hu>=0&&hu<HURT_T,st=vm.chg>0||vm.bChg?'chg':isA?'atk':isH?'hurt':'idle';
 const f=monCel(vm,st,isA?ma/MATK_T:isH?hu/HURT_T:0,t);if(!f)return;
 let o=PO();if(!still){
  if(st==='chg'){o.dx=(vm.bChg?9:6)+Math.sin(t*46)*(vm.bChg?2.6:1.8);if(!f.real){o.sy=.9;o.sx=1.06}}
  else if(st==='atk'){if(f.real)o.dx=-Math.sin(Math.PI*ma/MATK_T)*20;else o=poseAtk(T.sh,ma/MATK_T)}
  else if(!f.real)o=poseIdle(T.sh,t,vm.kind==='boss');
  if(isH){const h=poseHurt(hu/HURT_T,H.a,f.real&&st==='hurt');if(st==='hurt')o=poseMul(o,h);else o.dx+=h.dx*.3}
  if(dg>=0&&dg<.32){const s=Math.sin(Math.PI*dg/.32);o.dx+=26*s;o.dy-=12*s;o.r+=.1*s}}
 const hp=hu/HURT_T,fl=isH?Math.max(0,1-hp*2.6)*(H.c?.8:.55)*Math.min(1,H.a+.2):0,rd=(isH?Math.max(0,1-hp)*.22:0)+(st==='chg'?.18+.12*Math.sin(t*16):vm.rage?.1+.06*Math.sin(t*6):0);
 monDraw(x,f,MCW/2,monGy(T,t),o,fl,rd)}
// ── 倒下：打倒的魔物換成獨立的一層播放，角色可以直接去找下一隻 ──
// 有倒下圖就播圖；沒有就依體型：軟泥癱平、石像崩碎、飛行與魚類翻身墜地、幽靈飄散、植物與菇類枯萎、蟲蟹翻肚、野獸與蛇趴倒、人形倒地。首領會先掙扎一下
const CORPSE=[],DIE_T=.95,DIE_B=1.9;
function monDie(m){if(Q||!m)return;A.gone=m;const mo=$('mon');if(shownMon!==m||mo.hidden)return;
 mo.hidden=true;shownMon=null;if(seen('scene')&&S.speed<=5){frWake();corpseAdd(m,mo)}
 if(A.mon&&A.mon!==m)syncMon(lastBase)}
// from：倒下前那一格畫面的元素，位置和大小照它；圍上來的魔物用半解析度
function corpseAdd(m,from,small){const el=document.createElement('div'),T=MON[m.id];el.className='mon corpse'+(m.kind!=='normal'?' '+m.kind:'');el.style.left=from.style.left;el.style.transform=from.style.transform;if(small)el.style.bottom=from.style.bottom;el.setAttribute('aria-hidden','true');el.innerHTML=`<canvas class="mimg" width="${small?MCW/2:MCW}" height="${small?MCH/2:MCH}"></canvas>`;$('scene').insertBefore(el,small?$('pkL'):$('mon'));if(small)el.firstChild.getContext('2d').scale(.5,.5);
 while(CORPSE.length>4)CORPSE.shift().el.remove();
 const sd=[];for(let i=0;i<20;i++)sd.push([Math.random(),Math.random(),Math.random()]);
 CORPSE.push({el,x:el.firstChild.getContext('2d'),vm:{id:m.id,kind:m.kind},T,sd,off:0,t:0,D:(m.kind==='boss'?DIE_B:DIE_T)/Math.min(S.speed||1,3)})}
function corpseTick(now,dt){for(let i=CORPSE.length-1;i>=0;i--){const c=CORPSE[i];c.t+=dt;c.off+=bgV*dt;const p=c.t/c.D;if(p>=1||!S){c.el.remove();CORPSE.splice(i,1);continue}
  c.el.style.translate=`${-c.off.toFixed(1)}px 0`;const x=c.x;x.clearRect(0,0,MCW,MCH);x.imageSmoothingQuality='high';corpseDraw(x,c,p,now/1000)}}
function corpseDraw(x,c,p,t){const T=c.T,sh=T.sh,boss=c.vm.kind==='boss',pre=boss?.36:.08;
 let q=clamp((p-pre)/(1-pre),0,1);const f=monCel(c.vm,p<pre?'hurt':'die',q/.6,t);if(!f)return;const gx=MCW/2,g0=MCH-6,hov=monHov(T)?20:0;
 if(RMQ.matches){monDraw(x,f,gx,g0-hov,PO(),0,0,1-p);return}
 // 掙扎：抖動加閃白
 if(p<pre){const s=p/pre,o=PO();o.dx=Math.sin(p*c.D*70)*(boss?5:3);o.r=boss?.05*Math.sin(p*c.D*22):.05;monDraw(x,f,gx,g0-hov,o,boss?.35*Math.abs(Math.sin(s*Math.PI*3)):.6*(1-s),.2);return}
 const o=PO(),al=1-ez(.68,1,q),fall=ez(0,.45,q),rd=.18*(1-q);
 if(f.real){monDraw(x,f,gx,g0-hov*(1-fall),o,0,rd,al)}
 else switch(sh){
 case'blob':o.sy=1-.84*ez(0,.5,q)+.06*Math.sin(q*18)*(1-q);o.sx=1+.55*ez(0,.5,q);monDraw(x,f,gx,g0,o,0,rd,al);break;
 case'golem':{const nx=4,ny=5,w=f.w/nx,h=f.h/ny,iw=(f.c.naturalWidth||f.c.width)/nx,ih=(f.c.naturalHeight||f.c.height)/ny;x.globalAlpha=al;
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const s=c.sd[j*nx+i],d=clamp((q-.16*(ny-1-j)/ny-.06*s[0])/.5,0,1),X0=gx-f.ax+(i+.5)*w,Y0=g0-f.ay+(j+.5)*h,Y1=g0-h*.32-s[2]*5,up=-18*Math.sin(Math.PI*Math.min(1,d*1.6))*s[1];
    x.save();x.translate(X0+(i-1.5)*16*d+(s[0]-.5)*24*d,Y0+(Math.max(Y1,Y0)-Y0)*d*d+up*(d<.62?1:0));x.rotate((s[1]-.5)*2.4*d);x.scale(1-.12*d,1-.12*d);x.drawImage(f.c,i*iw,j*ih,iw,ih,-w/2,-h/2,w+.6,h+.6);x.restore()}
   x.globalAlpha=1;break}
 case'ghost':o.dy=-70*q;o.sx=1-.35*q;o.sy=1+.25*q;o.kx=.25*Math.sin(q*9)*q;monDraw(x,f,gx,g0-hov,o,.45*q,0,1-ez(.15,.95,q));break;
 case'plant':case'mush':o.kx=-.55*ez(0,.6,q);o.sy=1-.66*ez(.08,.65,q);o.sx=1-.12*q;monDraw(x,f,gx,g0,o,0,.1,al);break;
 case'bug':case'crab':case'fly':case'fish':{// 往後翻一圈，落地時肚子朝上；飛行類同時從半空掉下來
   const h=Math.sin(Math.PI*Math.min(1,q/.42)),mid=f.ay-f.h*.42,wob=q>.42?.14*Math.sin((q-.42)*30)*(1-q)*(1-q):0,up=(g0-hov)-mid-(hov?12:34)*h,dn=g0-f.h*(MON_LAY[T.n]?.4:.24),cy=up+(dn-up)*ez(.12,.42,q);
   x.save();x.translate(gx+12*fall,cy);x.rotate(Math.PI*ez(0,.42,q)+wob);x.globalAlpha=al;x.drawImage(f.c,-f.ax,-(f.ay-mid),f.w,f.h);x.restore();break}
 case'beast':case'serpent':{// 往後一彈，四肢一軟趴倒在地（地面線以下不畫）
   const hop=Math.sin(Math.PI*Math.min(1,q/.3)),sink=ez(.26,.46,q),bn=q>.46&&q<.64?Math.sin((q-.46)/.18*Math.PI)*4:0;
   o.dx=20*ez(0,.3,q);o.dy=-16*hop+f.h*.3*sink-bn;o.r=.16*hop+.07*sink;o.sy=1-.1*sink;o.sx=1+.05*sink;
   x.save();x.beginPath();x.rect(0,0,MCW,g0+2);x.clip();monDraw(x,f,gx,g0,o,0,rd,al);x.restore();break}
 default:{const bn=q>.45&&q<.62?Math.sin((q-.45)/.17*Math.PI)*5:0;o.r=1.45*fall*fall;o.dx=14*fall;o.dy=-Math.min(f.w-f.ax,f.h*.36)*.85*fall*fall-bn;monDraw(x,f,gx,g0,o,0,rd,al)}}
 // 落地揚塵與消散的光點
 if(!HOVER.has(sh)||sh!=='ghost'){const d=clamp((q-.36)/.4,0,1);if(d>0&&d<1){x.fillStyle='#8d7c66';for(let i=0;i<7;i++){const s=c.sd[i];x.globalAlpha=.32*(1-d);x.beginPath();x.ellipse(gx+(i-3)*17*(.6+d)+s[0]*8,g0-3-d*10*s[1],(7+9*s[2])*(.6+d),(4+4*s[2])*(.6+d),0,0,7);x.fill()}}}
 const e=clamp((q-(sh==='ghost'?.1:.55))/(sh==='ghost'?.9:.45),0,1);if(e>0){x.fillStyle=T.c;for(let i=0;i<(boss?20:11);i++){const s=c.sd[i],v=clamp(e*1.5-s[0]*.5,0,1);if(v<=0||v>=1)continue;x.globalAlpha=.75*Math.sin(Math.PI*v);x.beginPath();x.arc(gx+(s[1]-.5)*f.w*.95+Math.sin(v*5+i)*5,g0-8-(sh==='ghost'?50:0)-v*(50+40*s[2]),2.2+2.6*s[2],0,7);x.fill()}}
 x.globalAlpha=1}
frame(monTick,()=>CORPSE.length||shownMon&&seen('scene'));
/* ---------- 同場的其他魔物 ----------
 圍上來的（A.pk），加上目標旁邊會被波及的，一起畫在目標後方，遠近依實際距離。
 畫布是正面那隻的一半大，每次只重畫其中一半，手機才不會太吃力 */
// 圍攻的魔物平常用一半解析度畫，放大時用全解析度才不會糊
const pkR=()=>bigNow?1:.5;
const PKV=new Map(),PK_LANE=[[17,.86,5],[31,.76,-5],[9,.93,10],[25,.81,-10]];let pkN=0;
function pkList(){if(!A||pkOff()||!S||A.ph==='dead'||A.ph==='travel'||A.ph==='rest'||A.ph==='idle')return[];const an=A.mon||(A.ph==='loot'||A.ph==='search'?A.lastMon:null),pk=(A.pk||[]).filter(e=>!e.dead&&e!==A.mon),mx=innerWidth<=700?3:4;
 if(pk.length<mx&&an&&!pkBoss()&&(A.mon?A.mon.dist<=10:true))for(const e of A.mons)if(e!==an&&e!==A.mon&&!e.dead&&e.kind!=='boss'&&!pk.includes(e)&&cheb(e.x,e.y,an.x,an.y)<=2&&eligible(e)){pk.push(e);if(pk.length>=mx)break}
 return pk.slice(0,mx)}
// 造型往左伸出多少（像素）：走路和攻擊裡最寬的那一格
function lookReach(c){const L=c&&LOOKS[lookId(c)];if(!L)return 39;if(L.lx)return L.lx;let m=0;for(const[k,H]of L.run?[['atk',L.Ha]]:[['walk',L.Hw],['atk',L.Ha]])for(const f of L[k])m=Math.max(m,f[4]*L.pm.H/H-L.pm.cx+PW/2);return L.lx=m*92/PW+3}
// 放大時魔物跟著往右讓（figOff：佔畫面寬度的百分比）
let figOff=0;
const monLeft=(base,dist)=>base+13+figOff+Math.min(dist||1,9)/9*Math.max(4,(miniSc&&S.ui.mini?72:84)-base-13-figOff);
// 10 格以外的魔物畫在遠方：越遠越小、越靠近地平線、顏色越淡，走近時逐格放大到原本的大小（9 格以內射得到，照原本的樣子）
// t：0 近處～1 最遠；k 大小、up 往上移的像素（場景高度的比例）、x 往畫面中間收的百分比、a 清晰度
const farOf=dist=>{const t=clamp((dist-9)/9,0,1);return{t,k:1-.62*t**.75,up:Math.round(($('scene').clientHeight||200)*.2*t**.7),x:9*t,a:1-.4*t}};
function pkRender(base){const now=performance.now(),want=seen('scene')&&S.speed<=5?pkList():[],on=new Set();
 for(const e of want){on.add(e.uid);let v=PKV.get(e.uid);if(!v){const used=new Set([...PKV.values()].map(q=>q.lane)),lane=[0,1,2,3].find(i=>!used.has(i));if(lane===undefined)continue;
   const el=document.createElement('div'),L=PK_LANE[lane];el.className='mon pk'+(e.kind!=='normal'?' '+e.kind:'');el.setAttribute('aria-hidden','true');el.style.bottom=20+L[0]*figK+'px';el.style.zIndex=String(40-L[0]);el.style.transform=`translateX(-50%) scale(${L[1]})`;
   el.innerHTML=`<div class="mhp"><i></i></div><canvas class="mimg" width="${MCW*pkR()}" height="${MCH*pkR()}"></canvas>`;$('pkL').append(el);v={e,el,lane,x:el.lastChild.getContext('2d'),bar:el.firstChild,a:-1e9,h:-1e9,H:{a:.8}};v.x.scale(pkR(),pkR());PKV.set(e.uid,v);frWake()}
  v.e=e;v.last=now;v.el.classList.remove('out');v.el.classList.toggle('foe',!!(A.pk&&A.pk.includes(e)));
  const d=cheb(e.x,e.y,S.px,S.py),fa=farOf(d),l=(clamp(monLeft(base,Math.max(d,1.6))+PK_LANE[v.lane][2],base+9,innerWidth<=700?86:92)-fa.x).toFixed(1)+'%';if(v.el.style.left!==l)v.el.style.left=l;
  if(v.fd!==d||v.fk!==figK){v.fd=d;v.fk=figK;v.el.style.transform=`translate(-50%,${-(fa.up/figK).toFixed(1)}px) scale(${(PK_LANE[v.lane][1]*fa.k).toFixed(3)})`;v.el.lastChild.style.opacity=fa.a;v.el.style.zIndex=String(40-PK_LANE[v.lane][0]-R(fa.t*20))}
  {const f=hpShow(e);v.bar.style.visibility=f<1?'':'hidden';v.bar.firstChild.style.width=f*100+'%'}}
 for(const[id,v]of PKV){if(on.has(id)||v.hold)continue;if(v.e===A.mon||v.e.dead||now-v.last>900){v.el.remove();PKV.delete(id)}else if(now-v.last>350)v.el.classList.add('out')}}
function pkTick(now){pkN++;let i=0;for(const v of PKV.values()){if(i++%2!==pkN%2)continue;monPaint(v.x,v.e,now/1000+v.lane*.37,(now-v.a)/1000,(now-v.h)/1000,v.H,-1)}}
frame(pkTick,()=>PKV.size>0&&seen('scene'));
// 波及或打到旁邊的魔物：數字和扣血等出手的人揮到才顯示
function pkHit(e,dmg){if(S.speed>5)return;bigSplash(e);const v0=PKV.get(e.uid);if(v0)v0.hold=(v0.hold||0)+1;hurtLater(e,dmg,()=>{if(v0)v0.hold--;if(e===shownMon)return pop(dmg,'mon','ally');const v=PKV.get(e.uid);if(!v)return;v.h=performance.now();v.bar.style.visibility='';v.bar.firstChild.style.width=hpShow(e)*100+'%';if(popMerge('p'+e.uid,dmg))return;
  popPut(dmg.toLocaleString(),'pk','ally sp',popX(v.el.style.left,rnd(-14,14)),(66-PK_LANE[v.lane][0]*1.3)*figK+rnd(-5,5),'p'+e.uid,dmg)})}
function pkDie(e){const v=PKV.get(e.uid);if(!v)return;v.hold=(v.hold||0)+1;later(()=>{v.hold--;if(PKV.get(e.uid)!==v)return;PKV.delete(e.uid);if(seen('scene')&&S.speed<=5){corpseAdd({id:e.id,kind:v.el.classList.contains('elite')?'elite':'normal'},v.el,true);frWake()}v.el.remove()},e.uid)}
/* ---------- 戰鬥背景捲動 ----------
 有「戰鬥背景/<地圖名>.webp」就用那張圖（須左右無縫，高 304 點）；沒有就用程式畫的水彩背景，左右鏡像接成無縫。
 角色移動時背景往左捲，停下（戰鬥、休息）就停。 */
const BGNO=new Set();let bgAsp=8,bgOff=0,bgV=0,bgLast=0,bgId='',bgDirty=true;addEventListener('resize',()=>{bgDirty=true});
function bgSvgTile(id){const a=sceneArt(id),inner=a.slice(a.indexOf('>')+1,a.lastIndexOf('</svg>'));
 const t=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1600" height="200" viewBox="0 0 1600 200"><svg id="t" width="800" height="200" viewBox="14 0 772 200" preserveAspectRatio="none">${inner}</svg><use href="#t" xlink:href="#t" transform="translate(1600 0) scale(-1 1)"/></svg>`;
 return'data:image/svg+xml,'+encodeURIComponent(t)}
function bgSet(id){bgId=id;bgDirty=true;const el=$('scBg');el.innerHTML='<div class="scstrip" id="scStrip"></div>';const st=$('scStrip'),n=MAPS[id].n;
 const svg=()=>{if(bgId!==id)return;bgAsp=8;st.style.backgroundImage=`url("${bgSvgTile(id)}")`;st.classList.remove('img')};
 if(BGNO.has(n))return svg();svg();
 const im=new Image();im.onload=()=>{if(bgId!==id||!im.naturalHeight)return;bgAsp=im.naturalWidth/im.naturalHeight;st.style.backgroundImage=`url("${im.src}")`;st.classList.add('img');bgDirty=true};
 im.onerror=()=>BGNO.add(n);im.src=`戰鬥背景/${encodeURIComponent(n)}.webp`}
// 盯上遠處的目標、還沒人出手時，腳步不停：遊戲裡每走一格之間、打完接下一隻之間都有零點幾秒的空檔，照實畫會走走停停像在發呆
let fgId=0,fgT=0;const bgGap=now=>{const m=A.mon;if(!m||A.ph!=='fight'||m.dist<=(S.cls==='sw'?1:8)||swAct||CPA.size||living().some(x=>rt(x).cast))return false;if(fgId!==m.uid){fgId=m.uid;fgT=now}return now-(A.mvT||0)<1000||m.dist>=(S.cls==='sw'?2:10)&&now-fgT<900};
const bgMove=()=>{const now=performance.now();return A.ph!=='dead'&&(A.mvT&&now-A.mvT<450||bgGap(now))};
function bgTick(now){const dt=Math.min(.1,(now-(bgLast||now))/1000);bgLast=now;
 const st=$('scStrip');if(!st)return;bgDirty=false;
 const moving=bgMove();
 const sp=Math.min(S.speed||1,3),tgt=moving?lookRun(S)?150*(.5+.5*sp):60*sp:0;   // 會跑步的造型背景捲快一點，只影響畫面
 bgV+=(tgt-bgV)*Math.min(1,dt*6);if(bgV<.5&&!moving)bgV=0;
 const sc=$('scene'),H=sc.clientHeight,W=sc.clientWidth,tw=Math.max(1,H*bgAsp);
 bgOff=(bgOff+bgV*dt)%tw;const w=Math.ceil(W+tw)+'px';if(st.style.width!==w)st.style.width=w;
 st.style.transform=`translate3d(${-bgOff.toFixed(1)}px,0,0)`;$('hero').classList.toggle('walking',bgV>8);walkTick(dt,bgV);compWalk(dt,bgV)}
frame(bgTick,()=>seen('scene')&&(bgDirty||bgV>0||wkOn||cwOn||bgMove()));
/* ---------- 技能特效 ----------
 技能特效/特效表01～06.png、07～20.webp：每張 4 排 × 6 格，每排是一個特效（第三個數字是 12 的接續下一排，共 12 格）。
 01～09 是舊版，只剩 08 的星石墜落（首領大招）還在用；大招01～09.webp 見 bigfx.js 的 ULTS。
 飛行物從角色手上飛到魔物身上；命中特效在魔物身上爆開；範圍特效落在魔物腳下；輔助特效出現在角色身上。 */
const FXS={slash:[10,0],bash:[10,1],flame:[10,2],blades:[10,3],holycut:[11,0],rend:[11,1],bloodcut:[11,2],quake:[11,3],
 arrow:[12,0],farrow:[12,1],shadow:[12,2],snipe:[12,3],mbolt:[13,0],fireball:[13,1],ice:[13,2],star:[13,3],hit:[14,0],boom:[14,1],shatter:[14,2],shpin:[14,3],
 bolt:[15,0],chain:[15,1],rain:[15,2,12],icecage:[16,0],gravity:[16,1],trap:[16,2],penance:[16,3],falcon:[17,0],sound:[17,1],roar:[17,2],smoke:[17,3],
 buff:[18,0],shield:[18,1],rage:[18,2],song:[18,3],note:[18,3],heal:[19,0],revive:[19,1],sanct:[19,2],bell:[19,3],
 meteor:[20,0,12],blizz:[20,2,12],starfall:[8,2]};
// 個別特效的大小（佔戰鬥畫面高度）和對準點（格子裡的比例），沒寫的照種類的預設
// gy：圖裡「落點」（地面光圈中心）的高度比例，對準魔物腳底；沒寫的用 .82
const FXO={bash:{gy:.8},boom:{gy:.8,sz:.74},quake:{gy:.76},bolt:{gy:.84},penance:{gy:.77},blizz:{gy:.78},starfall:{gy:.87},holycut:{dy:.04},rend:{sz:.7},bloodcut:{sz:.72},blades:{sz:.78},chain:{sz:.95},
 arrow:{sz:.34,ax:.93},farrow:{sz:.4,ax:.93},shadow:{sz:.42,ax:.93},snipe:{sz:.5,ax:.93},ice:{sz:.46,ax:.9},star:{sz:.5,ax:.84},mbolt:{sz:.4,ax:.78},fireball:{sz:.52,ax:.78},sound:{sz:.5,ax:.86},bell:{sz:.9,ay:.95}};
// 技能 → 特效：p 飛行物、i 命中、a 範圍、n 連發次數
const SKFX={bash:{i:'bash'},blades:{i:'blades'},rend:{i:'rend'},flame:{i:'flame'},quake:{a:'quake'},
 fire:{p:'fireball',i:'boom'},frost:{p:'ice',i:'shatter'},bolt:{a:'bolt'},meteor:{a:'meteor'},blizz:{a:'blizz'},
 dbl:{p:'arrow',i:'hit',n:2},farrow:{p:'farrow',i:'boom'},storm:{a:'rain'},falcon:{p:'falcon',i:'hit',slow:1},
 holyStrike:{i:'holycut'},bloodlust:{i:'bloodcut'},ragnarok:{i:'bloodcut',n:2},
 frostPrison:{a:'icecage'},arcBolt:{p:'star',i:'hit',n:3},chainLight:{i:'chain'},supernova:{a:'starfall'},
 shadowShot:{p:'shadow',i:'shpin'},multiShot:{p:'arrow',i:'hit',n:3},headshot:{p:'snipe',i:'hit'},tempest:{a:'rain'},dissonance:{p:'sound',i:'smoke'},finale:{p:'sound',i:'smoke',b:'bell'},
 gravityLock:{a:'gravity'},penance:{a:'penance'},shadowTrap:{a:'trap'},lullaby:{p:'sound',i:'smoke'}};   // b：同時出現在施放者身上
const BUFFX={shield:'shield',oath:'shield',mshield:'shield',wall:'shield',fury:'rage',taunt:'roar',song1:'song',song2:'song',song3:'song',smoke:'smoke',
 heal1:'heal',heal2:'heal',mass:'heal',revive:'revive',rally:'heal',bulwark:'shield',aegis:'shield',overload:'rage',rallyAura:'buff',battleHymn:'song',bless:'sanct',sanctuary:'sanct',mirage:'smoke',victory:'heal',miracle:'revive',bell:'bell',echo:'bell',
 mcoat:'shield',intimidate:'roar',holyBarrier:'shield',devotion:'shield',runeArmor:'shield',gravityLock:'gravity',manaSiphon:'buff',shadowTrap:'trap',shadowArmor:'shield',decoyGuard:'smoke',
 bladeDance:'rage',bloodOath:'rage',windStep:'buff',rapidFire:'rage',manaFlow:'buff',warCry:'roar',ironOrder:'shield',holyWard:'shield',penance:'penance',serenade:'song',lullaby:'smoke',dissonance:'sound',finale:'bell'};
const FXI={},FX=[];
function fxImg(n){let o=FXI[n];if(o)return o;o=FXI[n]={im:new Image(),ok:false};o.im.onload=()=>o.ok=true;o.im.src=typeof n==='string'?`技能特效/大招0${n[1]}.webp`:`技能特效/特效表${String(n).padStart(2,'0')}.webp`;return o}
function fxPreload(){if(!S||S.set&&S.set.fx===false)return;const ks=new Set(['slash','hit','arrow','mbolt']);
 for(const x of[S,...squad()]){const ch=chOf(x);for(const id in ch.skills)if(ch.skills[id]>0){const e=SKFX[id];if(e){if(e.p)ks.add(e.p);if(e.i)ks.add(e.i);if(e.i2)ks.add(e.i2);if(e.a)ks.add(e.a);if(e.b)ks.add(e.b)}if(BUFFX[id])ks.add(BUFFX[id]);if(ULTS[id])fxImg('u'+ULTS[id][0]);if(id==='echo')ks.add('bell')}}
 for(const k of ks)if(FXS[k])fxImg(FXS[k][0])}
const fxOn=()=>S&&S.set&&S.set.fx!==false&&seen('scene')&&!RMQ.matches;
// 角色與魔物在畫面上的位置（相對於戰鬥畫面）
function fxPos(){const sc=$('scene').getBoundingClientRect(),h=$('heroSvg').getBoundingClientRect(),mn=$('mon'),ms=$('monSvg').getBoundingClientRect();
 const hero={x:h.left-sc.left+h.width*.5,y:h.top-sc.top+h.height*.5,feet:h.bottom-sc.top,hand:{x:h.left-sc.left+h.width*.72,y:h.top-sc.top+h.height*.42}};
 const mon=!mn.hidden&&ms.width?{x:ms.left-sc.left+ms.width*.5,y:ms.top-sc.top+ms.height*.6,feet:ms.bottom-sc.top}:null;return{hero,mon,W:sc.width,H:sc.height}}
function monFallback(m,W,H){if(!m||!W||!H)return null;const fa=farOf(m.dist||1),l=monLeft(lastBase,m.dist||1)-fa.x,feet=H-20-fa.up,h=88*fa.k*figK;return{x:W*l/100,y:feet-h*.45,feet}}
const pkPos=id=>{const v=PKV.get(id);if(!v)return null;const r=v.el.lastChild.getBoundingClientRect(),s=$('scene').getBoundingClientRect();return{x:r.left-s.left+r.width*.5,y:r.top-s.top+r.height*.66,feet:r.bottom-s.top}};
function fxAdd(o){if(!fxOn())return;if(FX.length>60)FX.shift();o.t0=performance.now()+(o.delay||0)*1000;FX.push(o);if(o.k&&FXS[o.k])fxImg(FXS[o.k][0]);frWake()}
// 角色出手：依技能放特效（預先記住目標位置與 uid，魔物被擊殺後爆炸與連擊仍會完整播完，也不會跳到下一隻怪身上）
function fxSkill(sid,hit,c,D,tg){if(!fxOn()||c&&FX.length>(fxDen()?18:8))return;
 // 大招有自己的大圖：傷害型由 bigUlt 播，削弱型（終曲・晨鐘）在這裡播
 if(ULTS[sid]&&bigOn()){if(SK[sid].debuff)fxUlt(sid,(D||swDur())*.48,animSpd(),fxPos().mon||monFallback(A.mon,fxPos().W,fxPos().H),!!c);return}
 const P=fxPos(),uid=tg||(A.mon&&A.mon.uid)||0,last=tg?pkPos(tg):(P.mon||monFallback(A.mon,P.W,P.H));
 if(!last)return;
 const s=animSpd(),sw=D||swDur(),cls=c?c.cls:S.cls,src=c?c.id:null;
 let e=SKFX[sid];if(sid==='atk'||!e)e=cls==='sw'?{i:'slash'}:cls==='ar'?{p:'arrow',i:'hit'}:{p:'mbolt',i:'hit'};
 const w=c||S;if(w.cls==='ar'&&w.adv&&w.route==='sup'&&w.g==='m'){if(e.p)e={...e,p:'note'};else if(e.a==='rain')e={p:'note',i:'boom',n:3,pre:1,b:e.b}}   // 男吟遊詩人用魯特琴攻擊：飛出去的是音符
 const n=e.n||1,sc=c?[.65,.75,1][fxDen()]:[.8,1,1][fxDen()],fa=c?[.4,.55,1][fxDen()]:1;if(e.b)fxAdd({k:e.b,type:'b',dur:1/s,src});   // 同伴的特效小一點、前面的光淡一點
 for(let j=0;j<n;j++){const lag=j*.10/s;
  if(e.p){const fl=(e.slow?.40:cls==='ar'?.24:.26)/s,rel=Math.max(0,sw*.48-(e.pre?fl:0))+lag;
   fxAdd({k:e.p,type:'p',delay:rel,dur:fl,src,tg,uid,last,sc:c?Math.max(.8,sc):1});
   if(hit&&e.i)fxAdd({k:e.i,type:'i',delay:Math.max(0,rel+fl-.06/s),dur:.46/s,tg,uid,last,sc,fa})}
  else if(e.a){const L12=FXS[e.a][2];fxAdd({k:e.a,type:'a',delay:Math.max(0,sw*.42+lag-(L12?.34/s:0)),dur:(L12?1.15:.72)/s,tg,uid,last,sc,fa})}
  else if(hit&&e.i){fxAdd({k:e.i,type:'i',delay:Math.max(0,sw*.44+lag-.08/s),dur:.48/s,tg,uid,last,sc,fa});if(e.i2)fxAdd({k:e.i2,type:'i',delay:sw*.49+lag,dur:.42/s,tg,uid,last,sc,fa})}}}
function fxBuff(id){if(id==='echo'||!fxOn())return;if(ULTS[id]&&bigOn()){fxUlt(id,.35/animSpd(),animSpd(),null,false);return}const s=animSpd(),k=BUFFX[id]||'buff';fxAdd({k,type:'b',dur:(k==='shield'?.8:.9)/s});if(id==='shadow'||id==='echo'){const h=$('hero');h.classList.remove('ghost');void h.offsetWidth;h.classList.add('ghost');setTimeout(()=>h.classList.remove('ghost'),1200)}}
// 音符：三個金色音符順著五線譜的波浪飛向魔物（直接畫，不用圖）
function fxNote(x,p,a,b,h){const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,s=h*.085,at=q=>{const w=Math.sin(q*8)*s*.55;return[a.x+dx*q+nx*w,a.y+dy*q+ny*w]};
 x.save();x.lineCap='round';x.lineJoin='round';const q0=Math.max(0,p-.45);
 for(const k of[-.9,-.3,.3,.9]){x.beginPath();for(let i=0;i<=16;i++){const[u,v]=at(q0+(p-q0)*i/16);x.lineTo(u+nx*k*s,v+ny*k*s)}x.strokeStyle='rgba(214,140,30,.55)';x.lineWidth=Math.max(1,s*.09);x.stroke()}
 for(let j=0;j<3;j++){const q=p-j*.17;if(q<0)continue;const[u,v]=at(q),z=s*(1-j*.14);x.globalAlpha=Math.min(1,q*8+.3);
  for(const ol of[1,0]){x.strokeStyle=x.fillStyle=ol?'#5a2a12':'#ffb52e';const g=ol?z*.16:0;x.beginPath();x.ellipse(u,v+z*.55,z*.42+g,z*.3+g,-.4,0,7);x.fill();
   x.lineWidth=z*.16+g*2;x.beginPath();x.moveTo(u+z*.36,v+z*.45);x.lineTo(u+z*.36,v-z*.85);if(j%2)x.stroke();else{x.quadraticCurveTo(u+z*.45,v-z*.45,u+z*.85,v-z*.2);x.stroke()}}}
 x.restore()}
const FX_ELC={火:'#ff6b3d',水:'#4cc3ff',風:'#5ce0b8',地:'#e0a855',聖:'#ffe680',暗:'#c47dff',無:'#ff5a45'};
function fxProc(x,o,p,P,of){
 const col=o.col||'#ff5a45',sH=P.H,sW=P.W;
 x.save();
 if(o.type==='ring'){
  const src=o.from==='mon'?(P.mon||o.last||{x:sW*.72,y:sH*.62}):of(o.src);
  if(src){const r=14+p*sW*.68;x.globalAlpha=(1-p)*.85;x.strokeStyle=col;x.lineWidth=Math.max(2,(1-p)*10);x.beginPath();x.arc(src.x,src.y,r,0,Math.PI*2);x.stroke();
   x.globalAlpha=(1-p)*.45;x.strokeStyle='#fff4d2';x.lineWidth=Math.max(1,(1-p)*4);x.beginPath();x.arc(src.x,src.y,r*.86,0,Math.PI*2);x.stroke()}
 }else if(o.type==='wave'){
  const sx=(P.mon||o.last||{x:sW*.76}).x,tx=sx*(1-p)-20;
  const g=x.createLinearGradient(tx+60,0,tx-30,0);g.addColorStop(0,'transparent');g.addColorStop(.55,col);g.addColorStop(.8,'#fff5d6');g.addColorStop(1,'transparent');
  x.globalAlpha=(1-p*.75)*.78;x.fillStyle=g;x.fillRect(tx-30,0,90,sH);
 }else if(o.type==='beam'){
  const a=P.mon||o.last||{x:sW*.74,y:sH*.55},b=of(o.tgt);
  if(a&&b){x.globalAlpha=(1-p)*.92;x.lineCap='round';x.strokeStyle=col;x.lineWidth=Math.max(2,(1-p)*14);x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke();
   x.strokeStyle='#fff8dc';x.lineWidth=Math.max(1,(1-p)*5);x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke();
   x.fillStyle=col;x.beginPath();x.arc(b.x,b.y,8+p*26,0,Math.PI*2);x.globalAlpha=(1-p)*.5;x.fill()}
 }else if(o.type==='gather'){
  const a=P.mon||o.last;
  if(a){x.strokeStyle=col;for(let k=0;k<8;k++){const an=k*Math.PI/4+p*1.8,r0=(1-p)*72+12,r1=r0+18;x.globalAlpha=Math.sin(p*Math.PI)*.85;x.lineWidth=2.4;x.beginPath();x.moveTo(a.x+Math.cos(an)*r1,a.y+Math.sin(an)*r1);x.lineTo(a.x+Math.cos(an)*r0,a.y+Math.sin(an)*r0);x.stroke()}
   x.globalAlpha=Math.sin(p*Math.PI)*.55;x.strokeStyle='#ffe28a';x.lineWidth=2;x.beginPath();x.arc(a.x,a.y,(1-p)*48+10,0,Math.PI*2);x.stroke()}
 }else if(o.type==='shatter'){
  const a=P.mon||o.last;
  if(a){for(let k=0;k<14;k++){const an=k*Math.PI*2/14+(k%2?.15:0),d=10+p*(54+(k%3)*24),px=a.x+Math.cos(an)*d,py=a.y+Math.sin(an)*d+p*p*16,sz=(1-p)*(5+(k%3)*2);
   x.globalAlpha=(1-p)*.95;x.fillStyle=k%2?'#8cf0ff':'#ffe78a';x.save();x.translate(px,py);x.rotate(an+p*5);x.fillRect(-sz,-sz*.5,sz*2,sz);x.restore()}}
 }
 x.restore();
}
// 特效濃度：0 簡潔、1 標準、2 華麗
const fxDen=()=>S&&S.set&&S.set.fxD!=null?S.set.fxD:1;
// 前層（蓋在角色和魔物上）的亮度：平常只留一點光，打中的瞬間亮約 0.1 秒就退掉。飛行物、瞬移光柱和蓄力提示整個畫在前層
const FXF_LO=[.1,.26,.5],FXF_HI=[.32,.6,.95],FXF_PROC=new Set(['column','halo','beam','gather','shatter']);
function fxFront(o,t){const d=fxDen();if(o.type==='p')return 1;if(o.type==='b')return[.2,.36,.6][d];
 const L12=o.k&&FXS[o.k]&&FXS[o.k][2],th=o.type==='u'?o.pre:o.dur*(L12?.48:.3),q=t-th,lit=q<-.05?0:q<0?1+q/.05:Math.max(0,1-Math.max(0,q-.06)/.14),lo=FXF_LO[d]*Math.min(1,(o.dur-t)/(o.dur*.35));
 return(lo+(FXF_HI[d]*(o.type==='u'?.75:1)-FXF_LO[d])*lit)*(o.fa||1)}
function fxTick(now){const cv=$('fxL'),cb=$('fxB');if(!cv||!cb)return;
 if(!FX.length){if(cv._dirty){for(const c of[cv,cb])c.getContext('2d').clearRect(0,0,c.width,c.height);cv._dirty=0}return}
 const P=fxPos(),of=id=>{if(!id||id==='hero'||id==='me')return P.hero;const m=P.c||(P.c={});if(m[id])return m[id];const e=cpEl(id),h=e&&e.querySelector('.cpic');if(!h)return P.hero;const r=h.getBoundingClientRect(),s=$('scene').getBoundingClientRect();return m[id]={x:r.left-s.left+r.width*.5,y:r.top-s.top+r.height*.5,feet:r.bottom-s.top,hand:{x:r.left-s.left+r.width*.72,y:r.top-s.top+r.height*.42}}},dp0=devicePixelRatio||1;
 if(FX.some(o=>o.z))FX.sort((a,b)=>(b.z||0)-(a.z||0));   // 從後面開始畫：z 越小越早畫，墊在下面
 for(let i=FX.length-1;i>=0;i--){const o=FX[i];const now0=o.tg?pkPos(o.tg):(!o.uid||shownMon&&shownMon.uid===o.uid?P.mon:null);if(now0)o.last=now0;if((now-o.t0)/1000>o.dur)FX.splice(i,1)}
 // 特效圖一格約 256 點，後層用 1.25 倍、前層用 1.5 倍解析度就夠清楚，手機比較省力
 for(const c of[cb,cv]){const k=Math.min(c===cv?1.5:1.25,dp0),W=Math.round(P.W*k),H=Math.round(P.H*k);if(c.width!==W||c.height!==H){c.width=W;c.height=H}const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);x.setTransform(k,0,0,k,0,0);fxDraw(x,P,of,now,c===cv)}
 cv._dirty=1}
// 畫其中一層：front 前層（依 fxFront 的亮度），不然就是後層（主體，不透明）
function fxDraw(x,P,of,now,front){const sH=P.H;
 for(let i=FX.length-1;i>=0;i--){const o=FX[i],t=(now-o.t0)/1000;if(t<0)continue;
  const p=t/o.dur;
  if(o.proc){if(FXF_PROC.has(o.type)===front&&(!o.big||!bigDraw(x,o,p,P,o.last)))fxProc(x,o,p,P,of);continue}
  const A=front?fxFront(o,t):o.type==='p'?0:1;if(A<=.01)continue;
  if(o.type==='u'){ultDraw(x,o,t,P,A);continue}
  let [sn,row,N6]=FXS[o.k];N6=N6||6;const img=fxImg(sn);if(!img.ok&&o.k!=='note')continue;const cw=img.im.naturalWidth/6,ch=img.im.naturalHeight/4;
  const tgt=o.at||o.last;
  if(o.k==='note'){if(tgt)fxNote(x,p,of(o.src).hand,tgt,sH);continue}
  let fr,cx,cy,sz,ax=.5,ay=.5;
  if(o.type==='p'){if(!tgt)continue;const a=of(o.src).hand,b={x:tgt.x,y:tgt.y};fr=Math.floor(t/.06)%6;const isA=o.k==='arrow'||o.k==='farrow'||o.k==='warrow'||o.k==='parrow';sz=sH*(o.k==='falcon'?.5:isA?.26:.42);
   // 飛行物帶微加速手感；獵鷹略帶俯衝弧線
   const e=p<1?p*(.84+.16*p):1,arc=o.k==='falcon'?-Math.sin(Math.PI*e)*sH*.14:0;
   cx=a.x+(b.x-a.x)*e;cy=a.y+(b.y-a.y)*e+arc;ax=isA?.85:.62;
   o.ang=Math.atan2(b.y-a.y+(o.k==='falcon'?-Math.cos(Math.PI*e)*Math.PI*sH*.14:0),b.x-a.x)}
  else if(o.type==='i'){if(!tgt)continue;fr=Math.min(N6-1,Math.floor(p*N6));sz=sH*.62;cx=tgt.x;cy=tgt.y}
  else if(o.type==='a'){if(!tgt)continue;fr=Math.min(N6-1,Math.floor(p*N6));sz=sH*.98;cx=tgt.x;cy=tgt.feet-sH*.02;ay=.84}
  else{fr=Math.min(N6-1,Math.floor(p*N6));sz=sH*(o.k==='shield'?.7:.8);const h=of(o.src);if(o.src)sz*=.8;cx=h.x;cy=o.k==='shield'?h.y+sz*.08:h.feet+sz*.06;ay=o.k==='shield'?.55:.9}
  const O=FXO[o.k];if(O){const s0=sz;sz=O.sz?sH*O.sz*(o.type==='b'&&o.src?.8:1):sz;if(o.type==='b')cy+=(sz-s0)*.06;else if(O.gy&&o.type!=='p'){cy=tgt.feet-sH*.02;ay=O.gy}if(O.dy)cy+=sz*O.dy;ax=O.ax||ax;ay=O.ay||ay}
  if(o.sc)sz*=o.sc;if(fr>5){fr-=6;row++}
  x.globalAlpha=o.type==='p'?Math.min(1,p*6,(1-p)*8+.4):A;
  if(o.type==='p'&&o.ang){x.save();x.translate(cx,cy);x.rotate(o.ang);x.drawImage(img.im,fr*cw,row*ch,cw,ch,-sz*ax,-sz*ay,sz,sz);x.restore()}
  else x.drawImage(img.im,fr*cw,row*ch,cw,ch,cx-sz*ax,cy-sz*ay,sz,sz)}
 x.globalAlpha=1}
frame(fxTick,()=>FX.length||$('fxL')._dirty);
// ── 這趟收穫：從按下「出發冒險」起算 ──
function renderHarv(){const u=S.run;if($('resetHv'))$('resetHv').hidden=!u&&!(S.st&&S.st.time>0);if(!u){set('hvT','按「出發冒險」後開始統計');set('hvB','—');set('hvBh','');set('hvJ','—');set('hvJh','');set('hvZ','—');set('hvZh','');set('hvK','—');set('hvKe','');set('hvD','—');set('hvDx','');set('hvR','');$('hvD2').hidden=true;return}
 const h=Math.max(u.t,1)/3600,k=S.st.kills-u.k0,e=S.st.elite-u.e0,z=S.zeny-u.z0,up=S.blv-(u.l0||S.blv),ju=S.jlv-(u.jl0||S.jlv),ph=(v,x)=>u.t>=60?`${R(v/h).toLocaleString()} / 時${x}`:x.replace('・','');
 set('hvT',`${S.running?'冒險中':'已暫停'}・${dur(u.t)}`);
 set('hvB','+'+u.b.toLocaleString());set('hvBh',ph(u.b,up>0?`・升 ${up} 級`:''));
 set('hvJ','+'+u.j.toLocaleString());set('hvJh',ph(u.j,ju>0?`・升 ${ju} 級`:''));
 set('hvZ',(z>=0?'+':'')+z.toLocaleString());set('hvZh',ph(z,''));set('hvK',k.toLocaleString());set('hvKe',ph(k,e?`・菁英 ${e}`:''));set('hvD',String(S.st.deaths-u.d0));set('hvDx',u.lx?`經驗 −${u.lx.toLocaleString()}`:'');
 set('hvR',u.rares&&u.rares.length?'✦ 稀有掉落：'+u.rares.join('、'):'');
 // 明細：每秒更新一次；看不到這一欄時不更新
 const now=performance.now();if(!seen('harv')||renderHarv.u===u&&now-(renderHarv.t||0)<900)return;renderHarv.u=u;renderHarv.t=now;harvList(u,z)}
// 逐列更新：已經在畫面上的列只改數字，不重建圖示
function hvRows(el,list){const m=el._m||(el._m=new Map()),on=new Set();list.forEach(([k,head,q,v],i)=>{let e=m.get(k);if(!e){e=document.createElement('div');e.innerHTML=head+'<small></small>'+(v==null?'':'<b></b>');m.set(k,e)}
  on.add(k);const sm=e.querySelector(':scope>small'),bb=e.querySelector(':scope>b');if(sm.textContent!==q)sm.textContent=q;if(bb&&bb.textContent!==v)bb.textContent=v;if(el.children[i]!==e)el.insertBefore(e,el.children[i]||null)});
 for(const[k,e]of m)if(!on.has(k)){e.remove();m.delete(k)}}
const HV_MAX=12;
function harvList(u,z){const L=u.led;$('hvD2').hidden=!L;if(!L)return;
 const en=c=>Object.entries(L[c]||{}),sum=(c,i)=>en(c).reduce((a,[,v])=>a+v[i],0),N=n=>n.toLocaleString(),it=k=>`${itIcon(k,22)}${ITEMS[k]?`<button type="button" class="matlk" data-drop="${k}" title="查看「${ITEMS[k].n}」掉落魔物與地圖">${ITEMS[k].n}</button>`:`<span>${k}</span>`}`;
 const cut=(id,l)=>{const all=(S.ui.hvAll||{})[id],b=$(id+'M');b.hidden=l.length<=HV_MAX;if(!b.hidden)set(id+'M',all?'收起':`還有 ${l.length-HV_MAX} 種，全部顯示`);return all?l:l.slice(0,HV_MAX)};
 // 收支：賣了什麼、買了什麼，加總一定等於上面的淨額
 const mon=(a,b,sg)=>[...en(a).map(([k,v])=>['i'+k,it(k),'×'+N(v[0]),v[1]]),...en(b).map(([k,v])=>['t'+k,`<span>${k}</span>`,v[0]>1?`×${N(v[0])}`:'',v[1]])].filter(r=>r[3]).sort((x,y)=>y[3]-x[3]).map(r=>[r[0],r[1],r[2],sg+N(r[3])]);
 const inn=sum('sell',1)+sum('inc',1),out=sum('buy',1)+sum('fee',1),oth=z-(inn-out),I=mon('sell','inc','+'),O=mon('buy','fee','−');if(oth>0)I.push(['o','<span>其他</span>','','+'+N(oth)]);if(oth<0)O.push(['o','<span>其他</span>','','−'+N(-oth)]);
 set('hvMs',`收入 +${N(inn+Math.max(0,oth))}・支出 −${N(out+Math.max(0,-oth))}`);hvRows($('hvI'),cut('hvI',I));hvRows($('hvO'),cut('hvO',O));$('hvIe').hidden=I.length>0;$('hvOe').hidden=O.length>0;
 // 拿到的東西與去向
 const G=en('got').sort((a,b)=>(IT(b[0]).price||0)*b[1][0]-(IT(a[0]).price||0)*a[1][0]),to=[['賣出','sell'],['存進倉庫','stor'],['分解','salv'],['背不動留在原地','left']].map(([n,c])=>[n,sum(c,0)]).filter(x=>x[1]);
 set('hvGs',G.length?`${G.length} 種・${N(sum('got',0))} 件`:'還沒有');hvRows($('hvG'),cut('hvG',G.map(([k,v])=>[k,it(k),'×'+N(v[0])])));set('hvGt',to.length?'後來：'+to.map(([n,c])=>`${n} ${N(c)} 件`).join('、'):'');
 const U=en('use').sort((a,b)=>b[1][0]-a[1][0]);$('hvUw').hidden=!U.length;set('hvUs',`${N(sum('use',0))} 個`);hvRows($('hvU'),cut('hvU',U.map(([k,v])=>[k,it(k),'×'+N(v[0])])));
 const K=en('kill').filter(([k])=>MON[k]).sort((a,b)=>b[1][0]-a[1][0]);$('hvNw').hidden=!K.length;set('hvNs',`${K.length} 種・${N(sum('kill',0))} 隻`);hvRows($('hvN'),cut('hvN',K.map(([k,v])=>[k,`<span>${MON[k].n}</span><i>Lv ${MON[k].lv}</i>`,'×'+N(v[0])])));
 for(const d of $('hvD2').querySelectorAll('details')){const o=(S.ui.hv||{})[d.dataset.hv];if(o!=null&&d.open!==o)d.open=o}}
$('harv').addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.hv;if(k&&S)(S.ui.hv||(S.ui.hv={}))[k]=e.target.open},true);
$('harv').addEventListener('click',e=>{const b=e.target.closest('[data-hvm]');if(!b||!S)return;const a=S.ui.hvAll||(S.ui.hvAll={});a[b.dataset.hvm]=!a[b.dataset.hvm];renderHarv.t=0;renderHarv()});
// ── 戰績：每個腳色的傷害、治療與施放次數 ──
const ST_SRC={atk:['普','普通攻擊'],splash:['濺','元素濺射'],ctr:['反','反擊'],refl:['彈','反彈傷害'],life:['吸','吸血'],guard:['氣','氣勢「堅守」'],pot:['藥','喝藥水']},ST_SELF=new Set(['life','guard','pot']);
const stNum=v=>v>=1e8?(v/1e8).toFixed(2)+' 億':v>=1e5?(v/1e4).toLocaleString(undefined,{minimumFractionDigits:v>=1e7?0:1,maximumFractionDigits:v>=1e7?0:1})+' 萬':R(v).toLocaleString();
const stHead=id=>ST_SRC[id]?`${JIC[id]!=null?jIc(id):`<span class="bfm">${ST_SRC[id][0]}</span>`}<span>${ST_SRC[id][1]}</span>`:`${skIcon(id,22)}<span>${SK[id].n}</span>`;
function renderStat(){const now=performance.now();if(!seen('stWin')||renderStat.s===S.st&&now-(renderStat.t||0)<900)return;renderStat.s=S.st;renderStat.t=now;
 const W=S.st.who||{},box=$('stC'),M=box._m||(box._m=new Map()),ids=[...new Set(['me',...S.mcs.filter(c=>W[c.id]||S.party.includes(c)).map(c=>c.id),...Object.keys(W)])];
 if(!box.firstChild)box.innerHTML='<p class="sub">每個角色的表現，點名字看明細。傷害只算實際打掉的血量，超出的不算。</p>';
 const own=id=>Object.entries((W[id]||{sk:{}}).sk).filter(([k])=>ST_SRC[k]||SK[k]),sum=(L,i)=>L.reduce((a,[,v])=>a+v[i],0),all=ids.reduce((a,id)=>a+sum(own(id),1),0);
 ids.forEach((id,i)=>{const x=id==='me'?S:mcById(id)||S.party.find(c=>c.id===id),w=W[id]||newWho(),L=own(id),dm=sum(L,1);let e=M.get(id);
  if(!e){e=document.createElement('details');e.className='hvs wide stp';e.dataset.st=id;e.open=!!(S.ui.st||{})[id];
   e.innerHTML=`<summary>${clsBadge((x||w).cls||w.c,x)}<span data-q="n"></span><small data-q="s"></small><span class="stb"><i></i></span></summary><div class="hvg">${[['d','傷害'],['dps','每秒傷害'],['h','技能補血'],['tk','承受傷害'],['k','最後一擊'],['hit','命中率'],['cr','會心率'],['dn','倒下']].map(([k,n])=>`<div><small>${n}</small><b data-q="${k}"></b></div>`).join('')}</div>
    ${[['D','傷害來源'],['H','回復 HP'],['B','增益與輔助']].map(([k,n])=>`<section data-q="${k}w"><h4>${n}<small data-q="${k}t"></small></h4><div class="hvl" data-q="${k}"></div></section>`).join('')}`;
   e._q={};e.querySelectorAll('[data-q]').forEach(n=>e._q[n.dataset.q]=n);e._b=e.querySelector('.stb i');M.set(id,e)}
  const q=e._q,put=(k,t)=>{if(q[k].textContent!==t)q[k].textContent=t},pct=(a,b)=>b?Math.round(a/b*100)+'%':'—';
  if(box.children[i+1]!==e)box.insertBefore(e,box.children[i+1]||null);
  put('n',x?x.name:w.n+'（已離隊）');put('s',`傷害佔 ${pct(dm,all)}・每秒 ${stNum(w.t?dm/w.t:0)}`);e._b.style.width=(all?dm/all*100:0)+'%';if(!e.open)return;
  const heal=L.filter(([k,v])=>v[2]>0||SK[k]&&SK[k].heal),sk=heal.filter(([k])=>!ST_SELF.has(k));
  put('d',stNum(dm));put('dps',stNum(w.t?dm/w.t:0));put('h',stNum(sum(sk,2)));put('tk',stNum(w.tk));put('k',w.k.toLocaleString());put('hit',pct(w.ht,w.ht+w.ms));put('cr',pct(w.cr,w.ht));put('dn',w.dn.toLocaleString());
  const D=L.filter(([k,v])=>v[1]>0||k==='atk'||SK[k]&&isAtk(SK[k])).sort((a,b)=>b[1][1]-a[1][1]),B=L.filter(([k])=>SK[k]&&(SK[k].buff||SK[k].pbuff||SK[k].tauntS||SK[k].debuff||SK[k].rev||SK[k].esc)).sort((a,b)=>!!SK[b[0]].pbuff-!!SK[a[0]].pbuff||b[1][0]-a[1][0]);
  const n=v=>v[0]?v[0].toLocaleString()+' 次':'';
  q.Dw.hidden=!D.length;q.Hw.hidden=!heal.length;q.Bw.hidden=!B.length;
  hvRows(q.D,D.map(([k,v])=>[k,stHead(k),[n(v),k!=='splash'&&v[3]?`其中波及 ${pct(v[3],v[1])}`:''].filter(Boolean).join('・'),`${stNum(v[1])}（${pct(v[1],dm)}）`]));
  put('Ht',stNum(sum(heal,2)));hvRows(q.H,heal.sort((a,b)=>b[1][2]-a[1][2]).map(([k,v])=>[k,stHead(k),k!=='pot'&&!(SK[k]&&(SK[k].heal||SK[k].esc))?'':n(v),stNum(v[2])]));
  hvRows(q.B,B.map(([k,v])=>[k,stHead(k),SK[k].pbuff?'全隊增益':SK[k].buff?'自己的增益':SK[k].tauntS?'挑釁':SK[k].debuff?'減益／牽制':SK[k].rev?'復活隊友':'脫身',v[0].toLocaleString()+' 次']))});
 for(const[id,e]of M)if(!ids.includes(id)){e.remove();M.delete(id)}}
$('stC').addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.st;if(!k||!S)return;(S.ui.st||(S.ui.st={}))[k]=e.target.open;if(e.target.open){renderStat.t=0;renderStat()}},true);
// ── 小地圖的位置：電腦上固定在戰鬥畫面右上角；窄畫面展開地圖時才放進地圖裡 ──
let dockState=null,miniSc=true;
function mapDock(){const open=mapLiveOn(),sc=!open,k=open+'|'+sc;if(dockState===k)return;dockState=k;miniSc=sc;
 const w=$('mapWin')||document.querySelector('.mapwin'),mini=$('mini'),pill=$('miniOpen');if(!w||!mini)return;
 w.classList.toggle('col',!open);
 if(pill&&$('mapvp'))$('mapvp').append(pill);
 $(sc?'scene':'mapvp').append(mini);mini.classList.toggle('insc',sc);
 try{if(A&&A.W)drawMini()}catch(e){}}
// ── 戰鬥畫面背景：依獵場用水彩風畫出遠景、中景與地面 ──
const SC_INK='#2f2419';
function mixC(a,b,t){const p=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),A_=p(a),B_=p(b);return'#'+A_.map((v,i)=>Math.round(v+(B_[i]-v)*t).toString(16).padStart(2,'0')).join('')}
function sceneArt(id){const mp=MAPS[id],c0=mp.c[0],c1=mp.c[1],P='#f4efe4';let sd=0;for(const ch of id)sd=(sd*31+ch.charCodeAt(0))%9973;const rr=()=>(sd=(sd*9301+49297)%233280)/233280;
 const sky1=mixC(c0,P,.45),sky2=mixC(c0,P,.12),far=mixC(mixC(c0,c1,.35),P,.25),mid=mixC(c1,c0,.25),gnd=c1,gnd2=mixC(c1,SC_INK,.18);
 const hill=(y,a,f,col,op)=>{let d=`M0 200 L0 ${y}`;for(let x=0;x<=800;x+=40)d+=` L${x} ${(y+Math.sin(x*f+rr()*2)*a+rr()*a*.6).toFixed(1)}`;return`<path d="${d} L800 200Z" fill="${col}" opacity="${op}" filter="url(#scw)"/>`};
 let motif='';const ink=`stroke="${SC_INK}" stroke-opacity=".35" stroke-width="1.2"`;
 const kind=mp.town?'town':(mp.scene||id);
 for(let i=0;i<14;i++){const x=rr()*800,y=118+rr()*14,s=.7+rr()*.7;
  if(kind==='meadow'){motif+=`<ellipse cx="${x}" cy="${y+8}" rx="${18*s}" ry="${10*s}" fill="${mid}" opacity=".55" ${ink}/>`;if(i%2)motif+=`<circle cx="${x+6}" cy="${y+4}" r="2.2" fill="${mixC('#ba5f4f',P,.3)}" opacity=".8"/>`}
  else if(kind==='forest'){const h=50*s+20;motif+=`<path d="M${x} ${y+10} L${x-14*s} ${y+10} L${x} ${y-h} L${x+14*s} ${y+10}Z" fill="${mixC(c1,c0,.15)}" opacity=".7" ${ink}/><rect x="${x-2}" y="${y+6}" width="4" height="8" fill="${gnd2}" opacity=".7"/>`}
  else if(kind==='mine'){motif+=i%3?`<path d="M${x-20*s} ${y+12} Q${x} ${y-24*s} ${x+22*s} ${y+12}Z" fill="${mid}" opacity=".6" ${ink}/>`:`<path d="M${x} ${y+12} V${y-40} M${x-16} ${y-40} H${x+40} M${x+36} ${y+12} V${y-40}" stroke="${mixC('#8a5f3b',P,.1)}" stroke-width="5" opacity=".6" fill="none"/>`}
  else if(kind==='ash'){motif+=i%4?`<ellipse cx="${x}" cy="${y+12}" rx="${40*s}" ry="${9*s}" fill="${mid}" opacity=".45"/>`:`<path d="M${x} ${y+10} V${y-30} M${x} ${y-14} L${x-10} ${y-26} M${x} ${y-20} L${x+9} ${y-32}" stroke="${gnd2}" stroke-width="2.5" opacity=".7" fill="none"/>`;motif+=`<circle cx="${rr()*800}" cy="${20+rr()*90}" r="1.6" fill="#bd9562" opacity=".7"/>`}
  else if(kind==='canyon'){const h=40*s+30;motif+=`<path d="M${x-26*s} ${y+12} L${x} ${y-h} L${x+24*s} ${y+12}Z" fill="${mixC(c0,'#ffffff',.3)}" opacity=".75" ${ink}/><path d="M${x-8*s} ${y-h*.55} L${x} ${y-h} L${x+7*s} ${y-h*.6}" fill="#ffffff" opacity=".8"/>`}
  else if(kind==='ruins'){if(i%2){const h=30+rr()*40;motif+=`<rect x="${x}" y="${y+12-h}" width="${12*s}" height="${h}" fill="${mixC(c0,'#b7aea5',.45)}" opacity=".75" ${ink}/><rect x="${x-3}" y="${y+12-h}" width="${12*s+6}" height="4" fill="${mixC(c0,'#b7aea5',.55)}" opacity=".8"/>`}motif+=`<circle cx="${rr()*800}" cy="${8+rr()*70}" r="${.8+rr()*1.4}" fill="#f4efe4" opacity="${.4+rr()*.5}"/>`}
  else if(kind==='marsh'){motif+=`<ellipse cx="${x}" cy="${y+12}" rx="${34*s}" ry="${6*s}" fill="${mixC(c0,'#ffffff',.35)}" opacity=".55"/>`;for(let r=0;r<3;r++)motif+=`<path d="M${x+r*5-5} ${y+12} Q${x+r*5-3} ${y-12*s} ${x+r*5-8} ${y-26*s}" stroke="${mixC(c1,SC_INK,.15)}" stroke-width="1.6" fill="none" opacity=".7"/>`;if(i%5===0)motif+=`<path d="M${x-9} ${y+10} Q${x} ${y-12} ${x+9} ${y+10}Z" fill="${mixC('#8a5f3b',P,.3)}" opacity=".55" ${ink}/>`}
  else if(kind==='storm'){const h=36*s+18;motif+=`<path d="M${x-24*s} ${y+12} L${x-6*s} ${y-h} L${x+20*s} ${y+12}Z" fill="${mid}" opacity=".7" ${ink}/>`;if(i%4===0)motif+=`<path d="M${x+30} ${10+rr()*20} l-10 26 h9 l-12 28" stroke="#f2d36b" stroke-width="2.2" fill="none" opacity=".85"/>`}
  else if(kind==='dusk'){if(i%3===0){const h=50+rr()*36;motif+=`<rect x="${x}" y="${y+12-h}" width="${16*s}" height="${h}" fill="${mixC(c1,c0,.35)}" opacity=".75" ${ink}/><path d="M${x-4} ${y+12-h} L${x+8*s} ${y-h-4} L${x+16*s+4} ${y+12-h}Z" fill="${mixC(c1,SC_INK,.2)}" opacity=".8"/><circle cx="${x+8*s}" cy="${y+22-h}" r="${3.5*s}" fill="#bd9562" opacity=".85"/>`}else motif+=`<ellipse cx="${x}" cy="${y+12}" rx="${30*s}" ry="${7*s}" fill="${mid}" opacity=".45"/>`}
  else if(kind==='sea'){motif+=i%3?`<path d="M${x-30*s} ${y+10} q${7*s} -7 ${14*s} 0 t${14*s} 0 t${14*s} 0 t${14*s} 0" stroke="#ffffff" stroke-width="2" fill="none" opacity=".7"/>`:`<ellipse cx="${x}" cy="${y+10}" rx="${16*s}" ry="${9*s}" fill="${mid}" opacity=".6" ${ink}/>`}
  else if(kind==='dune'){motif+=`<path d="M${x-50*s} ${y+12} Q${x} ${y-22*s} ${x+50*s} ${y+12}Z" fill="${mixC(mid,P,.15)}" opacity=".55" ${ink}/>`}
  else if(kind==='mast'){if(i%3===0){const h=50+rr()*30;motif+=`<path d="M${x} ${y+12} V${y+12-h} M${x-14} ${y+20-h} H${x+16} M${x-10} ${y+34-h} H${x+12}" stroke="${gnd2}" stroke-width="2.5" opacity=".75"/><path d="M${x+2} ${y+21-h} L${x+14} ${y+30-h} L${x+3} ${y+33-h}Z" fill="${mixC(c0,P,.3)}" opacity=".7"/>`}else motif+=`<path d="M${x-26*s} ${y+11} q${7*s} -6 ${13*s} 0 t${13*s} 0 t${13*s} 0" stroke="#ffffff" stroke-width="1.8" fill="none" opacity=".55"/>`}
  else if(kind==='town'&&i<9){const w=40+rr()*40,h=30+rr()*30,xx=i*92+rr()*20;motif+=`<rect x="${xx}" y="${130-h}" width="${w}" height="${h}" fill="${mixC('#dfdacf',c1,.25)}" opacity=".8" ${ink}/><path d="M${xx-4} ${130-h} L${xx+w/2} ${130-h-18} L${xx+w+4} ${130-h}Z" fill="${mixC('#8a5f3b',P,.25)}" opacity=".75" ${ink}/>`;if(i===4)motif+=`<rect x="${xx+w/2-8}" y="${130-h-60}" width="16" height="44" fill="${mixC('#dfdacf',c1,.35)}" ${ink}/><path d="M${xx+w/2-11} ${130-h-60} L${xx+w/2} ${130-h-76} L${xx+w/2+11} ${130-h-60}Z" fill="#9a794f" ${ink}/>`}}
 return`<svg viewBox="0 0 800 200" preserveAspectRatio="xMidYMax slice" width="100%" height="100%">
  <defs><linearGradient id="scs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky1}"/><stop offset="1" stop-color="${sky2}"/></linearGradient>
   <filter id="scw"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="3" seed="${sd%50}"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter>
   <filter id="scg"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .18  0 0 0 0 .14  0 0 0 0 .1  0 0 0 .09 0"/></filter></defs>
  <rect width="800" height="200" fill="url(#scs)"/>
  ${hill(95,10,.012,far,.55)}${hill(112,8,.02,mixC(far,c1,.3),.55)}
  <g filter="url(#scw)">${motif}</g>
  ${hill(140,4,.03,gnd,1)}${hill(158,3,.05,gnd2,.35)}
  <ellipse cx="400" cy="196" rx="420" ry="10" fill="#ae9c8c" opacity=".2"/>
  <rect width="800" height="200" filter="url(#scg)"/></svg>`}
function monSVG(T,kind){const c=T.c,k=shade(c,.68),e='#1b1b1b';
 const ey=(x,y)=>`<circle cx="${x}" cy="${y}" r="3.4" fill="#fff"/><circle cx="${x-.6}" cy="${y}" r="2" fill="${kind==='boss'?'#b0170b':e}"/>`;let g='';
 switch(T.sh){
 case'blob':g=`<ellipse cx="32" cy="46" rx="25" ry="17" fill="${c}"/><ellipse cx="22" cy="37" rx="6" ry="3.5" fill="#fff" opacity=".45"/>${ey(25,46)}${ey(37,46)}<path d="M28 53 Q31 56 34 53" stroke="${e}" stroke-width="1.6" fill="none"/>`;break;
 case'mush':g=`<rect x="22" y="34" width="20" height="26" rx="8" fill="#f1e5cc"/><path d="M6 40 Q32 2 58 40 Z" fill="${c}"/><circle cx="22" cy="27" r="4" fill="#fff" opacity=".85"/><circle cx="38" cy="20" r="3" fill="#fff" opacity=".85"/><circle cx="46" cy="32" r="3.5" fill="#fff" opacity=".85"/>${ey(28,47)}${ey(37,47)}`;break;
 case'beast':g=`<path d="M52 40 Q63 30 60 21" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="37" cy="42" rx="20" ry="12" fill="${c}"/><rect x="22" y="48" width="5" height="12" rx="2" fill="${k}"/><rect x="30" y="50" width="5" height="10" rx="2" fill="${k}"/><rect x="42" y="50" width="5" height="10" rx="2" fill="${k}"/><rect x="49" y="48" width="5" height="12" rx="2" fill="${k}"/><circle cx="18" cy="34" r="11" fill="${c}"/><path d="M10 27 L12 13 L19 24Z M19 24 L24 12 L27 26Z" fill="${k}"/><ellipse cx="8.5" cy="37" rx="4" ry="3" fill="${k}"/>${ey(16,32)}`;break;
 case'bug':g=`<g stroke="${k}" stroke-width="2.5"><line x1="24" y1="52" x2="18" y2="61"/><line x1="34" y1="54" x2="32" y2="62"/><line x1="44" y1="53" x2="49" y2="61"/></g><ellipse cx="37" cy="44" rx="21" ry="13" fill="${c}"/><line x1="37" y1="31" x2="37" y2="57" stroke="${k}" stroke-width="1.5"/><circle cx="16" cy="46" r="8" fill="${k}"/><path d="M11 41 L3 27 L15 37Z" fill="${k}"/>${ey(14,45)}`;break;
 case'golem':g=`<rect x="9" y="30" width="9" height="21" rx="3" fill="${k}"/><rect x="46" y="30" width="9" height="21" rx="3" fill="${k}"/><rect x="18" y="20" width="28" height="35" rx="5" fill="${c}"/><rect x="21" y="55" width="9" height="8" fill="${k}"/><rect x="34" y="55" width="9" height="8" fill="${k}"/><rect x="22" y="30" width="7" height="4" fill="#ffcf5a"/><rect x="35" y="30" width="7" height="4" fill="#ffcf5a"/><path d="M24 44 L40 44" stroke="${k}" stroke-width="2"/>`;break;
 case'fly':g=`<path d="M26 38 Q6 14 4 42 Q14 36 26 44Z" fill="${k}"/><path d="M38 38 Q58 14 60 42 Q50 36 38 44Z" fill="${k}"/><circle cx="32" cy="40" r="12" fill="${c}"/>${ey(28,39)}${ey(36,39)}<path d="M29 46 L32 49 L35 46" stroke="${e}" stroke-width="1.5" fill="none"/>`;break;
 case'crab':g=`<g stroke="${k}" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="50" x2="10" y2="60"/><line x1="24" y1="54" x2="20" y2="62"/><line x1="46" y1="50" x2="54" y2="60"/><line x1="40" y1="54" x2="44" y2="62"/><line x1="16" y1="42" x2="10" y2="34"/><line x1="48" y1="42" x2="54" y2="34"/><line x1="27" y1="36" x2="26" y2="28"/><line x1="37" y1="36" x2="38" y2="28"/></g><path d="M3 30 Q8 20 15 28 L10 31 Q14 36 8 38 Q2 36 3 30Z" fill="${c}"/><path d="M61 30 Q56 20 49 28 L54 31 Q50 36 56 38 Q62 36 61 30Z" fill="${c}"/><ellipse cx="32" cy="45" rx="19" ry="11" fill="${c}"/><path d="M18 45 Q32 52 46 45" stroke="${k}" stroke-width="1.5" fill="none"/>${ey(26,27)}${ey(38,27)}`;break;
 case'fish':g=`<path d="M48 40 L62 28 L60 40 L62 52Z" fill="${k}"/><path d="M24 30 Q32 18 40 30Z" fill="${k}"/><ellipse cx="30" cy="40" rx="21" ry="13" fill="${c}"/><path d="M28 48 Q32 56 37 49" fill="${k}"/><path d="M36 30 Q40 40 36 50" stroke="${k}" stroke-width="1.5" fill="none" opacity=".6"/>${ey(18,37)}<path d="M9 43 L13 42" stroke="${e}" stroke-width="1.5"/>`;break;
 case'serpent':g=`<path d="M58 56 Q46 64 36 56 Q26 48 36 40 Q46 32 34 24" stroke="${c}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M58 56 Q46 64 36 56 Q26 48 36 40 Q46 32 34 24" stroke="${k}" stroke-width="2" fill="none" stroke-dasharray="2 5" opacity=".7"/><ellipse cx="26" cy="20" rx="11" ry="8" fill="${c}"/><path d="M15 22 L6 24 M6 24 L3 21 M6 24 L3 27" stroke="#c0392b" stroke-width="1.5" fill="none"/>${ey(24,17)}`;break;
 case'plant':g=`<path d="M32 62 L32 40" stroke="${k}" stroke-width="5"/><path d="M32 54 Q16 52 12 40 Q26 42 32 50Z M32 50 Q48 48 52 36 Q38 38 32 46Z" fill="${k}"/><g fill="${c}">${[0,60,120,180,240,300].map(a=>{const x=(32+12*Math.cos(a*Math.PI/180)).toFixed(1),y=(26+12*Math.sin(a*Math.PI/180)).toFixed(1);return`<ellipse cx="${x}" cy="${y}" rx="7" ry="5" transform="rotate(${a} ${x} ${y})"/>`}).join('')}</g><circle cx="32" cy="26" r="10" fill="#f3e4a8"/>${ey(28,25)}${ey(36,25)}`;break;
 case'ghost':g=`<path d="M12 58 L12 30 Q12 8 32 8 Q52 8 52 30 L52 58 L46 52 L40 58 L34 52 L28 58 L22 52 L16 58Z" fill="${c}" opacity=".88"/><ellipse cx="26" cy="20" rx="6" ry="3" fill="#fff" opacity=".35"/>${ey(25,30)}${ey(39,30)}<ellipse cx="32" cy="42" rx="4" ry="5" fill="${e}" opacity=".7"/>`;break;
 case'human':g=`<path d="M48 18 L56 60" stroke="#8a8f96" stroke-width="3" stroke-linecap="round"/><path d="M20 62 L24 34 Q32 28 40 34 L44 62Z" fill="${c}"/><rect x="14" y="34" width="8" height="16" rx="3" fill="${k}" transform="rotate(12 18 42)"/><rect x="42" y="32" width="8" height="16" rx="3" fill="${k}" transform="rotate(-20 46 40)"/><circle cx="32" cy="22" r="10" fill="#e8cfae"/><path d="M21 20 Q32 4 43 20 Q32 14 21 20Z" fill="${k}"/>${ey(28,23)}${ey(36,23)}<path d="M20 62 L44 62" stroke="${k}" stroke-width="3"/>`;break}
 const crown=kind==='boss'?`<path d="M19 6 L24 -6 L29 3 L32 -9 L35 3 L40 -6 L45 6Z" fill="#ffcf3a" stroke="#8a6a10" stroke-width="1"/><circle cx="32" cy="-1" r="1.8" fill="#d6332a"/>`:'';
 const aura=kind==='elite'?`<ellipse cx="32" cy="42" rx="30" ry="24" fill="none" stroke="#ffd84a" stroke-width="2" stroke-dasharray="4 4" opacity=".85"/>`:'';
 return`<svg viewBox="0 -12 64 76" aria-hidden="true">${aura}${g}${crown}</svg>`}

// ── 跳出來的數字：先找空位再放，不互相疊住；同時最多電腦 8 個、手機 5 個 ──
// 重要度 3：主角打的、爆擊、合計、重擊、倒下（一定顯示）；2：主角受傷、復活等；1：連段的每一段、隊友受傷、補血、閃避；0：隊友打的
// 位置和字寬都用算的，不去量畫面，數字再多也不會拖慢
let popN=0,POPS=[],scWid=800;
const popPr=(txt,who,c)=>/\bsp\b|\bally\b/.test(c)&&!/crit/.test(c)?0:/heavy|crit|tot/.test(c)&&!/part/.test(c)?3:/復活|warn/.test(txt+c)?2:/part|miss|heal|ally-hurt/.test(c)?1:who==='mon'?3:2;
const popFs=c=>{const b=!!bigNow;return/\bsp\b/.test(c)?12:/tot/.test(c)?(b?31:/ally/.test(c)?19:/crit/.test(c)?28:24):/part/.test(c)?(b?21:15):/crit|heavy/.test(c)?(b?27:22):/ally/.test(c)?(b?17:14):b?21:17};
const popW=(t,fs)=>{let w=0;for(const ch of String(t))w+=/[,.]/.test(ch)?.3:ch.charCodeAt(0)>255?1:.6;return w*fs+6};
const popX=(left,ox)=>{const v=parseFloat(left)||0;return(/px/.test(left)?v:v/100*scWid)+ox};
// 隊友打同一隻：0.5 秒內加在同一個數字上
function popMerge(key,v){const t=performance.now();for(const r of POPS)if(r.key===key&&t-r.t0<500&&r.el.isConnected){r.v+=v;r.el.textContent=r.v.toLocaleString();r.w=popW(r.el.textContent,r.fs);return r.el}return null}
function popPut(txt,who,cls,x,y,key,v){
 const t=performance.now(),pr=popPr(txt,who,cls),fs=popFs(cls),w=popW(txt,fs),h=fs*1.15;
 POPS=POPS.filter(r=>t<r.end&&r.el.isConnected);
 if(POPS.length>=(IW<=700?5:8)){   // 滿了：先拿掉比較不重要的；都一樣重要時，只有主角的數字還會放
  let k=-1;POPS.forEach((r,i)=>{if(r.pr<pr&&(k<0||r.pr<POPS[k].pr))k=i});
  if(k>=0){POPS[k].el.remove();POPS.splice(k,1)}else if(pr<3)return}
 const half=w/2+4,fx=v=>Math.max(half,Math.min(scWid-half,v)),fy=v=>Math.max(IW<=700?46:30,v);
 let best=null;
 for(const[i,j]of[[0,0],[0,-1],[-1,0],[1,0],[0,1],[-1,-1],[1,-1],[0,-2],[-1,1],[1,1],[-2,0],[2,0]]){
  const X=fx(x+i*(w*.75+16)),Y=fy(y+j*(h+1));let o=0;
  for(const r of POPS){const ry=r.y-40*Math.min(1,(t-r.t0)/900),a=Math.min(X+w/2,r.x+r.w/2)-Math.max(X-w/2,r.x-r.w/2),b=Math.min(Y+h,ry+r.h)-Math.max(Y,ry);if(a>0&&b>0)o+=a*b}
  if(!best||o<best.o)best={o,X,Y};if(!o)break}
 if(pr<2&&best.o>w*h*.2)return;   // 沒有空位：不重要的就不放了
 const el=document.createElement('span');el.className='pop '+cls;el.textContent=txt;el.style.left=best.X.toFixed(1)+'px';el.style.top=best.Y.toFixed(1)+'px';
 POPS.push({el,x:best.X,y:best.Y,w,h,fs,pr,key,v,t0:t,end:t+(/part/.test(cls)?420:/tot/.test(cls)?1000:820)});
 $('scene').append(el);el.addEventListener('animationend',()=>el.remove());return el}
function pop(txt,who,cls,ox=0,oy=0){
 if(Q||S.speed>5||!seen('scene'))return;
 if(who==='mon'){if(typeof txt==='number')monHurt(/crit/.test(cls||''));else if(txt==='Miss')monDodge()}
 if(/ally/.test(cls||'')&&who==='mon'&&!ox){const n=popN++%6;ox=[-46,40,-18,58,-62,18][n];oy-=[0,14,26][n%3]}   // 同伴打的小數字輪流放在兩側不同高度，讓主角的傷害留在中間
 const mk=who==='mon'&&typeof txt==='number'&&/ally/.test(cls||'')?'m'+(shownMon?shownMon.uid:''):null;
 if(mk){const m=popMerge(mk,txt);if(m)return m}
 const num=typeof txt==='number'?txt:0;if(num)txt=num.toLocaleString();
 const tgt=who==='mon'?$('mon'):who==='hero'||who==='me'?$('hero'):cpEl(who)||$('hero');
 // 同一個人身上的「閃避」「護盾」這類字，0.7 秒內只跳一次
 if(/miss/.test(cls||'')){const L=tgt._lb||(tgt._lb={}),t=performance.now();if(t-(L[txt]||0)<700||t-(L.$||0)<260)return;L[txt]=L.$=t;if(who!=='mon')oy-=10}
 else if(who!=='mon'&&/hurt|heavy/.test(cls||''))oy+=12;
 const isHeroSide=who!=='mon',isComp=isHeroSide&&who!=='hero'&&who!=='me';
 return popPut(txt,who,(cls||'')+(isComp&&cls==='hurt'?' ally-hurt':''),popX(tgt.style.left||'11%',ox),(isHeroSide?42:54)*figK+rnd(-8,8)+oy,mk,num);
}
// ── 高張力演出：鏡頭震動、閃光、全隊受擊震退；文字訊息一律寫在冒險手記 ──
let shkT=0,flT=0;
function scShake(lvl='m'){
 if(Q||S.speed>5||eco()||RMQ.matches||!seen('scene'))return;
 const sc=$('scene');if(!sc)return;
 sc.classList.remove('shk-s','shk-m','shk-l');void sc.offsetWidth;
 sc.classList.add('shk-'+lvl);clearTimeout(shkT);shkT=setTimeout(()=>sc.classList.remove('shk-s','shk-m','shk-l'),500);
}
function scFlash(cls='fl-hit'){
 if(Q||S.speed>5||eco()||RMQ.matches||!seen('scene'))return;
 const v=$('scVig');if(!v)return;
 v.classList.remove('fl-hit','fl-rage','fl-brk','fl-riot');void v.offsetWidth;
 v.classList.add(cls);clearTimeout(flT);flT=setTimeout(()=>v.classList.remove('fl-hit','fl-rage','fl-brk','fl-riot'),cls==='fl-riot'?1300:480);
}
function allyHitFx(o){
 if(Q||S.speed>5||!seen('scene'))return;
 const isMe=o.who==='hero'||o.who==='me',el=isMe?$('hero'):cpEl(o.who);
 // 0.4 秒內連續挨打：加總在同一個數字上，不另外跳新的
 const t=performance.now(),big=o.dead||o.heavy,side=isMe?'hurt':'ally-hurt';
 if(o.dead)pop('倒下！',o.who,'heavy',0,-6);
 else if(o.dmg>0){const p=el&&el._pp;if(p&&t-p.t<400&&p.n.isConnected){p.v+=o.dmg;p.n.textContent='-'+p.v.toLocaleString();if(o.heavy)p.n.classList.add('heavy')}
  else{const n=pop('-'+o.dmg.toLocaleString(),o.who,o.heavy?'heavy':side,0,o.heavy?-6:0);if(el&&n)el._pp={v:o.dmg,t,n}}}
 if(!o.dead&&(o.blk||o.dmg===0))pop(o.blk?'格擋':o.ab>0?'護盾吸收':'擋下',o.who,'miss');
 // 重擊、大招、倒下：整身染紅；一般攻擊只輕輕閃白，同一個人 0.8 秒最多一次，也不會蓋掉染紅
 if(el&&!RMQ.matches){const hv=o.dead||o.heavy&&o.dmg>0;if(hv||t>(el._hs||0)){const c=hv?'hit-h':'hit',ms=hv?360:180;el._hs=t+800;el.classList.remove('hit','hit-h');void el.offsetWidth;el.classList.add(c);
  clearTimeout(el._ht);el._ht=setTimeout(()=>el.classList.remove('hit','hit-h'),ms)}}
 if(o.dead){scShake('m');scFlash('fl-hit')}
 else if(o.heavy&&o.dmg>0){if(isMe||o.hpPct<.35)scFlash('fl-hit');if(o.spT==='crush'||o.spT==='charge')scShake('m')}
}
function bossWarnFx(o){
 if(Q||S.speed>5||!seen('scene'))return;
 if(fxOn()&&o.kind!=='elite'){fxImg(FXS[bossK(o)][0]);fxImg(4)}   // 蓄力時先載好等一下要用的圖
 const col=FX_ELC[o.el]||'#ff5a45',P=fxPos(),last=P.mon||monFallback(A&&A.mon,P.W,P.H);
 if(fxOn()&&last){
  fxAdd({proc:1,type:'gather',col,dur:Math.min(1.4,(o.dur||1.2)/animSpd()),last});
  if(o.tgtId&&(o.kind==='snipe'||o.kind==='crush'||o.kind==='smash'))fxAdd({proc:1,type:'beam',col,tgt:o.tgtId,dur:Math.min(.9,(o.dur||1.1)/animSpd()),last});
 }
 scShake('s');
}
function bossReleaseFx(o){
 if(Q||S.speed>5||!seen('scene'))return;
 const col=FX_ELC[o.el]||'#ff5a45',P=fxPos(),last=P.mon||monFallback(o.m||A&&A.mon,P.W,P.H),s=animSpd();
 if(o.kind==='wake'){scShake('m');if(fxOn()&&last)fxAdd({proc:1,type:'ring',from:'mon',col,dur:.65/s,last});return}
 if(o.kind==='summon'){scShake('s');if(fxOn()&&last)fxAdd({proc:1,type:'ring',from:'mon',col,dur:.6/s,last});return}
 if(o.kind==='phase'){scShake('m');if(fxOn()&&last){fxAdd({proc:1,type:'ring',from:'mon',col,dur:.6/s,last});fxAdd({proc:1,type:'ring',from:'mon',col:'#fff2c8',delay:.12/s,dur:.65/s,last})}return}
 if(o.kind==='rage'){scShake('l');scFlash('fl-rage');if(fxOn()&&last){fxAdd({proc:1,type:'ring',from:'mon',col:'#ff3b2f',dur:.7/s,last});fxAdd({proc:1,type:'ring',from:'mon',col:'#ffd46a',delay:.12/s,dur:.7/s,last})}return}
 if(o.kind==='frenzy'){scShake('m');scFlash('fl-rage');return}
 if(o.kind==='shieldOn'){scShake('s');if(fxOn()&&last)fxAdd({proc:1,type:'ring',from:'mon',col:'#4fd1ff',dur:.6/s,last});return}
 if(o.kind==='shieldBreak'){scShake('m');scFlash('fl-brk');if(fxOn()&&last)fxAdd({proc:1,type:'shatter',col:'#8cf0ff',dur:.72/s,last});return}
 if(o.kind==='eliteSurge'){scShake('s');if(fxOn()&&last)fxAdd({proc:1,type:'ring',from:'mon',col:'#ff9a3c',dur:.55/s,last});return}
 if(o.kind==='burst'){scShake('l');scFlash('fl-rage');if(fxOn()&&last){fxAdd({proc:1,type:'wave',col:'#ff472b',dur:.55/s,last});fxAdd({proc:1,type:'ring',from:'mon',col:'#ffd46a',dur:.65/s,last})}return}
 if(o.kind==='elite'){scShake('m');scFlash('fl-hit');if(fxOn()&&last){fxAdd({proc:1,type:'wave',col:'#ff9a3c',dur:.48/s,last});fxAdd({proc:1,type:'ring',from:'mon',col:'#ffd46a',dur:.52/s,last})}return}
 
 scShake(o.rage||o.kind==='crush'?'l':'m');scFlash(o.rage?'fl-rage':'fl-hit');
 if(bigBoss(o,col,s)){if(o.tgt&&last)fxAdd({proc:1,type:'beam',col,tgt:o.tgt,dur:.36/s,last})}
 else if(fxOn()&&last){
  if(o.kind==='crush'||o.kind==='smash'||o.kind==='snipe'){
   if(o.tgt)fxAdd({proc:1,type:'beam',col,tgt:o.tgt,dur:.42/s,last});
   if(o.kind!=='crush')fxAdd({proc:1,type:'wave',col,delay:.08/s,dur:.5/s,last});
  }else{
   const hn=Math.min(3,o.hits||1);
   for(let j=0;j<hn;j++){fxAdd({proc:1,type:'wave',col,delay:j*.12/s,dur:.48/s,last});fxAdd({proc:1,type:'ring',from:'mon',col,delay:j*.12/s,dur:.58/s,last})}
  }
 }
}
// 魔物爆走：圍攻數量每衝過一階（8、20、40、80 隻）閃一次，降到 5 隻以下重新計算；文字由 pkLog 寫進手記
let riotN=0;
function riotFx(pn){if(pn<5){riotN=0;return}const k=RIOT.filter(v=>pn>=v).length;if(k<=riotN)return;riotN=k;if(Q||S.speed>5||!seen('scene'))return;scShake('s');scFlash('fl-riot')}
// 多段連擊瀑布演出：總傷害依段數自然拆分並快速連跳（每段間隔 45–85ms）
function popMulti(v,cls,h){
 if(h<=1||/ally/.test(cls||'')||Q||S.speed>5||!seen('scene'))return pop(v,'mon',cls);
 return popSpray(v,cls,h);
}
const bar=(id,f,t)=>{$(id).style.width=clamp(f,0,1)*100+'%';$(id+'t').textContent=t};
const set=(id,t)=>{const e=$(id);if(e&&e.textContent!==t)e.textContent=t};
const setH0=(id,h)=>{const e=$(id);if(e._h!==h){e._h=h;e.innerHTML=h}};   // 之後還會在裡面改數值的，拿上次寫入的內容比
const setH=(id,h)=>{const e=$(id);if(e.innerHTML!==h)e.innerHTML=h};
const bossSt=mp=>{const M=MAPS[mp];if(!M.boss)return'—';const t=(S.bossT[mp]||0)-S.gt;return`${MON[M.boss].n}・${t>0?dur(t)+' 後重生':'可能出現'}`};
const roleOf=(cls,route,adv)=>adv?route:'pre';
const rolePill=(route,pre)=>`<span class="pill ${ROLE[route].p}">${ROLE[route].n}${pre?'（二轉後）':''}</span>`;
// ── 每個人身上的增益：自己的、全隊的、道具的（只對主角有效）、連殺氣勢。i 圖示、n 名稱、d 效果、t 剩餘秒數、tag 沒有時間時顯示的字 ──
const bufT=(t,long)=>t>=100?`${Math.ceil(t/60)}${long?' 分鐘':'分'}`:`${Math.ceil(t)}${long?' 秒':''}`;
function bufsOf(x){const o=[];if(x.dead||x.hp<=0)return o;
 for(const k in x.ail||{})o.push({id:'!'+k,bad:1,i:sIc(k),n:AIL[k].n,d:AIL[k].d,t:x.ail[k].t});
 const r=A&&A.rt?rt(x):null;
 if(r&&r.potHK&&(r.potH||0)>S.gt&&ITEMS[r.potHK])o.push({id:'@h'+r.potHK,pot:1,i:itIcon(r.potHK,22),n:ITEMS[r.potHK].n+'（冷卻中）',d:'HP 藥水冷卻中',t:r.potH-S.gt});
 if(r&&r.potSK&&(r.potS||0)>S.gt&&ITEMS[r.potSK])o.push({id:'@s'+r.potSK,pot:1,i:itIcon(r.potSK,22),n:ITEMS[r.potSK].n+'（冷卻中）',d:'SP 藥水冷卻中',t:r.potS-S.gt});
 const ch=chOf(x),k=momK(ch),f=momF(k,ch);
 if(f)o.push({id:'~'+k,i:jIc(k),n:`氣勢「${MOM[k].n}」`,d:MOM[k].t(f),t:0,tag:momTier(comboN())+'階'});
 for(const id in x.buffs){const sk=SK[id];if(sk&&x.buffs[id]>0)o.push({id,i:skIcon(id,22),n:sk.n,d:sk.desc(ch.skills[id]||1)+((sk.absorb||sk.absorbHp)&&r&&r.absorb?`・護盾剩 ${R(r.absorb)}`:''),t:x.buffs[id]})}
 for(const id in S.pbuffs){const sk=SK[id];if(sk)o.push({id,i:skIcon(id,22),n:sk.n+'（全隊）',d:sk.desc(S.pbuffs[id].lv)+((sk.pabsorb||sk.pabsorbHp)&&r&&r.absorb?`・護盾剩 ${R(r.absorb)}`:''),t:S.pbuffs[id].t})}
 if(x===S)for(const id in S.ibuf)if(S.ibuf[id]>0)o.push({id,i:itIcon(id,22),n:ITEMS[id].n,d:fxText(ITEMS[id].fx),t:S.ibuf[id]});
 return o}
// 圖示有增減才重畫，平常只改秒數；位置固定留好，出現或消失都不會推動版面；減益永遠排在最前面
const BFN=5,bfOpen=new Set();
let bfFocus='';
function bufDraw(e,x,id,dr){
 const L=bufsOf(x),op=bfOpen.has(id),v=L.length>BFN?L.slice(0,BFN-1):L,key=v.map(b=>b.id).join()+'+'+(L.length-v.length)+'#'+(op?1:0);
 if(e._k!==key){e._k=key;
  e.innerHTML=v.map(b=>`<button type="button" class="bf${b.bad?' bad':''}${b.pot?' pot':''}" data-a="bfi" data-k="${id}" data-m="${b.id}" title="${esc(b.n)}：${esc(b.d)}" aria-label="${esc(b.n)}">${b.i}<small></small></button>`).join('')
   +(L.length>v.length?`<button type="button" class="bf bfx${op?' on':''}" data-a="bfi" data-k="${id}" data-m="+" aria-expanded="${op}" aria-label="${op?'收起狀態明細':'展開全部狀態'}">${op?'▴':'+'+(L.length-v.length)}</button>`:'')}
 v.forEach((b,i)=>{const s=e.children[i].lastChild,t=b.t>0?bufT(b.t):b.tag;if(s._t!==t){s._t=t;s.textContent=t;e.children[i].classList.toggle('low',b.t>0&&b.t<=10)}});
 if(!dr)return;
 dr.hidden=!op;if(!op)return;
 const dkey=L.map(b=>b.id).join('|')+'@'+bfFocus;
 if(dr._k!==dkey){dr._k=dkey;
  dr.innerHTML=`<div class="pmbuf-h"><span><b>全部狀態</b>（${L.length}）</span><button type="button" class="pmbuf-x" data-a="bfx" data-k="${id}">收起</button></div>`
   +(L.length?`<div class="pmbuf-l">${L.map(b=>`<div class="pmbuf-r${b.bad?' bad':''}${bfFocus===id+'|'+b.id?' hi':''}">${b.i}<div class="bft"><b>${esc(b.n)}</b><small>${esc(b.d)}</small></div><span class="bfcd"></span></div>`).join('')}</div>`:'<p class="sub" style="margin:0">目前沒有生效中的增益或減益。</p>')}
 if(L.length){const rows=dr.querySelectorAll('.pmbuf-r');L.forEach((b,i)=>{const r=rows[i];if(!r)return;const c=r.querySelector('.bfcd'),t=b.t>0?bufT(b.t,1):b.tag||'';if(c._t!==t){c._t=t;c.textContent=t}r.classList.toggle('low',b.t>0&&b.t<=10)})}
}
let shownMon=null,shownMap=null,shownHero=null,shownComps=null;
function render(){
 const d=der();S.hp=Math.min(S.hp,d.maxhp);S.sp=Math.min(S.sp,d.maxsp);
 const sit=heroSits()&&!swAct&&!dyMon,hk=`${S.cls}|${S.g}|${S.adv}|${S.route}|${sit}${lookKey(S)}`;if(shownHero!==hk){shownHero=hk;if(POSE[S.cls+'|'+S.g])atkSrc(atkKey());fxPreload();$('heroSvg').innerHTML=heroPic(S.cls,S.g,S.adv,S.route,sit,S)}
 const whoTxt=`${S.name}・${cn()}${S.reb?`・轉生 ${S.reb}`:''}・Lv.${S.blv} / 職業 Lv.${S.jlv}`;
 set('who',whoTxt);set('whoDesk',whoTxt);
 const mp0=MAPS[S.map];
 const cityNow=inCity();npcSync();
 if($('railField'))$('railField').hidden=cityNow;
 if($('railTown'))$('railTown').hidden=!cityNow;
 if($('railReturn'))$('railReturn').disabled=busy();
 if($('mobTownGo')){$('mobTownGo').hidden=cityNow;$('mobTownGo').disabled=busy()}
 if($('mobTownBar'))$('mobTownBar').hidden=!cityNow;
 if(cityNow){set('railCityNm',mp0.n);set('mobCityNm',mp0.n)}
 {const bm=S.blv>=LV_CAP;bar('bB',bm?1:S.bexp/bNext(S.blv),(IW<=700?`Lv ${S.blv}・`:'')+(bm?'經驗 MAX':'經驗 '+pc(S.bexp,bNext(S.blv))+'%'))}
 const jm=S.jlv>=jMax();bar('jB',jm?1:S.jexp/jNext(S.jlv),(IW<=700?`職業 Lv ${S.jlv}・`:'職業 ')+(jm?'MAX':pc(S.jexp,jNext(S.jlv))+'%'));
 const w=wt();set('wt',`${A&&A.ovw?'超重 ':'負重 '}${R(w/d.cap*100)}%`);$('wt').title=`負重 ${w} / ${d.cap}${A&&A.ovw?'・移動變慢、不能放技能、不會自然回復':''}`;$('wt').classList.toggle('hot',w>=d.cap*.9);set('zeny',`銀鐘幣 ${S.zeny.toLocaleString()}`);{const hs=$('hSit'),on=!S.running&&A.ph==='idle';hs.hidden=!on;if(on){const t=S.sitIdle?'起身':'坐下';if(hs.textContent!==t){hs.textContent=t;hs.title=S.sitIdle?'站起來':'坐下休息，HP／SP 回復加倍'}}}renderHarv();
 const av=advOK(),mcTot=S.mcs.reduce((a,c)=>a+mcPts(c)+mcSkp(c),0);
 const totPts=S.pts+S.skp+mcTot,mcNeed=S.mcs.some(mcTodo),charBdg=av||S.mcs.some(mcAdvOK)?'!':totPts?String(totPts):mcNeed?'!':'';
 const bagBdg=w>=d.cap*.9?'!':S.upN?'▲':'';
 set('bdgP',charBdg);set('bdgPm',charBdg);set('bdgI',bagBdg);set('bdgIm',bagBdg);
 // 主畫面的配點提醒：剩 6 點以上才出現，按 ✕ 就等再升 5 級
 {const e=$('ptsTip'),L=ptsLeft(),on=(L[0]>=6||L[1]>=3)&&S.blv>=(S.ptsNo||0);const r=$('restTip'),q=!S.restAsk||on;if(r.hidden!==q)r.hidden=q;if(e.hidden===on)e.hidden=!on;if(on)set('ptsTipT',`▲ ${[L[0]?`${L[0]} 點屬性`:'',L[1]?`${L[1]} 點技能`:''].filter(Boolean).join('、')}沒分配`)}
 const rb=$('run');set('run',S.running?'❚❚ 暫停冒險':'▶ 出發冒險');rb.classList.toggle('on',S.running);
 const m=A.mon,ph=A.ph,pc0=rt(S).cast;
 const act={idle:S.sitIdle?'坐下休息':'待命',search:'搜尋獵物',fight:'交戰中',loot:'拾取中',rest:'歇腳中',travel:`趕路中 → ${A.to?MAPS[A.to].n:''}`,dead:`倒地（${Math.ceil(A.t)} 秒後回城）`,town:A.fromDead?`城裡休養（${Math.ceil(A.t)} 秒）`:'城裡補給',twNext:A.tw?`前往第 ${A.tw.floor} 層`:'準備中'}[ph]||ph;
 // 名單結構沒變就只改血條和文字，不重建：否則戰鬥中一直重畫，名字會點不到
 {const L=[{x:S,k:'',n:S.name,cls:S.cls,sub:`Lv ${S.blv}・${cn()}`,dead:S.hp<=0,bdg:av?'!':(S.pts+S.skp)?String(S.pts+S.skp):'',st:A.ph==='dead'?`<span class="warnt">倒地・${Math.ceil(A.t)} 秒後回城</span>`:A.ph==='town'&&A.fromDead?`<span class="warnt">城裡休養・${Math.ceil(A.t)} 秒</span>`:A.hd?'<span class="warnt">倒地・等待復活</span>':S.hp<=0?'<span class="warnt">倒地</span>':act,hp:S.hp,sp:S.sp,d},...S.party.map(m=>({x:m,k:m.id,n:m.name,cls:m.cls,sub:`Lv ${m.lv}・${m.adv&&m.route?rName(m.cls,m.route):CLS[m.cls].n}`,dead:m.dead,bdg:mcAdvOK(m)?'!':(mcPts(m)+mcSkp(m))?String(mcPts(m)+mcSkp(m)):'',st:m.dead?`<span class="warnt">倒地・${bossOn()?'等待復活':Math.ceil(m.rt)+' 秒後歸隊'}</span>`:`<span class="onl"></span>同行中`,hp:m.hp,sp:m.sp,d:der(chOf(m))}))],p=S.party.length>0;if(p)formSort(L,x=>x.x);
  setH0('pmini',L.map(x=>`<li class="pm${x.k?'':' me'}">${clsBadge(x.cls,x.x)}<div class="pmb"><div class="pmt"><button type="button" class="pmn" data-a="mcopen" data-k="${x.k}" data-m="char">${esc(x.n)}</button><button type="button" class="pmbdg" data-a="mcopen" data-k="${x.k}" data-m="char" title="有未分配點數或可轉職，點擊前往"></button><small>${x.sub}</small></div><div class="pmr"><div class="pmc" id="sk-${x.k||'me'}"></div><div class="pml"></div><div class="pmf"></div></div><div class="tb"><span><i style="background:var(--hp)"></i><b></b></span><span><i style="background:var(--sp)"></i><b></b></span></div><div class="pmbuf" hidden></div></div></li>`).join(''));
  const lockId=m&&m.bChg&&m.bChg.tg?aid(m.bChg.tg):((A.pk||[]).find(e=>!e.dead&&e.ambush&&e.ini)?.ini?aid((A.pk||[]).find(e=>!e.dead&&e.ambush&&e.ini).ini):'');
  [...$('pmini').children].forEach((e,i)=>{const x=L[i],q=e.querySelector('.pml'),b=e.querySelectorAll('.tb i'),bt=e.querySelectorAll('.tb b'),bg=e.querySelector('.pmbdg');const hpP=clamp(x.hp/x.d.maxhp,0,1)*100,spP=clamp(x.sp/x.d.maxsp,0,1)*100;e.classList.toggle('dead',!!x.dead);e.classList.toggle('low',!x.dead&&hpP<30);e.classList.toggle('locked',!!lockId&&lockId===(x.k||'me'));if(bg&&bg.textContent!==x.bdg)bg.textContent=x.bdg;if(q._t!==x.st){q._t=x.st;q.innerHTML=x.st}bufDraw(e.querySelector('.pmf'),x.x,x.k,e.querySelector('.pmbuf'));b[0].style.width=hpP+'%';b[1].style.width=spP+'%';const hpT=`HP ${R(x.hp)}/${x.d.maxhp} (${R(hpP)}%)`,spT=`SP ${R(x.sp)}/${x.d.maxsp} (${R(spP)}%)`;if(bt[0]&&bt[0].textContent!==hpT)bt[0].textContent=hpT;if(bt[1]&&bt[1].textContent!==spT)bt[1].textContent=spT});
  set('ptNm',p?`${S.party.length} / ${mcSlots()}`:'');
  const pfTxt=p?`經驗：${mcEach()?'依貢獻各自取得':'均分'}・掉落全部歸${S.name}${A.tw?'・試煉塔為個人挑戰':''}`:S.blv<MC_SLOT[0]?`單人冒險・Lv ${MC_SLOT[0]} 起可雇用`:S.mcs.length?'單人冒險・傭兵在城裡待命':'單人冒險・尚未雇用傭兵';
  set('ptFoot',pfTxt);set('ptFootIn',p?'':pfTxt)}
 const p1=S.party.length>0;
 $('pwin').classList.toggle('empty',!p1);
 const st=S.st,h=st.time/3600||1e-9;
 set('sTime',dur(st.time));set('sKill',`${st.kills.toLocaleString()}（${st.elite}／${st.boss}）`);
 set('sDps',st.ct?R(st.dmg/st.ct).toLocaleString()+(st.pdmg?` (+${R(st.pdmg/st.ct).toLocaleString()})`:''):'0');set('sCombo',`最高 ${(st.combo||0).toLocaleString()} 連殺`);
 renderStat();set('sRare',st.rares.length?'累計稀有：'+st.rares.join('、'):'累計稀有：尚無');
 // 場景
 const mp=MAPS[S.map];if(shownMap!==S.map){shownMap=S.map;$('scene').style.background=mp.c[1];bgSet(S.map)}
 set('scMap',`${mp.n}　${mp.r}${FT[mp.ft]?'・'+FT[mp.ft].n:''}`);
 riotFx(m&&!pkOff()?(A.pk||[]).filter(e=>!e.dead&&e!==m).length:0);
 {const vig=$('scVig');if(vig){
  const inFight=ph==='fight'&&m&&!m.dead,bossOn=inFight&&m.kind==='boss'&&m.angry;
  const warnOn=inFight&&(!!m.bChg||(m.kind==='boss'&&m.bsh>0&&m.bshT<=3));
  const rageOn=bossOn&&(m.rage||m.fl>0);
  const lowCnt=allies().filter(x=>x.dead||x.hp<=0||x.hp/der(chOf(x)).maxhp<.3).length;
  const dangerOn=inFight&&(S.hp/d.maxhp<.3||lowCnt>=2||squad().some(c=>c.dead));
  vig.classList.toggle('boss',bossOn&&!rageOn&&!warnOn&&!dangerOn);
  vig.classList.toggle('rage',rageOn&&!warnOn);
  vig.classList.toggle('warn',warnOn);
  vig.classList.toggle('danger',dangerOn&&!warnOn&&!rageOn);
 }}
 {const c=comboN(),e=$('scCb'),t=momTier(c);e.hidden=c<2;if(c>=2)set('scCm',t?`${MOM[momK()].n} ${t} 階`:`再 ${MOM_T[0]-c} 連殺`);if(c>=2&&$('scCn').textContent!==String(c)){set('scCn',String(c));e.classList.toggle('hi',t>=4);e.classList.remove('hit');void e.offsetWidth;e.classList.add('hit')}}
 const n=1+squad().length,p5=n>=5,sc0=$('scene'),scW=scWid=sc0.clientWidth||800,ph7=IW<=700;if(bigNow!==!!S.ui.scBig)scBig();
 figK=bigNow?Math.max(1,(sc0.clientHeight||210)/(ph7?200:210)):1;const kx=!bigNow?1:ph7?1.2:Math.max(1,figK*860/scW),GAP=(p5?6.8:8.5)*kx;if(sc0._k!==figK){sc0._k=figK;sc0.style.setProperty('--k',figK.toFixed(3))}
 const order=formOrder(),
  base=lastBase=11+Math.max(0,lookReach(order[n-1])*figK/scW*100-11)+(n-1)*GAP,posX=x=>base-GAP*order.indexOf(x);   // 畫面窄時整隊往右讓，最後一位的披風、旗子才不會被切掉
 figOff=13*((bigNow&&ph7?(n<3?2:1.45):kx)-1);$('scene').classList.toggle('p5',p5);
 $('hero').style.left=posX(S)+'%';$('hero').classList.toggle('bk',p5&&order.indexOf(S)%2===1);
 const ck=squad().map(c=>c.id+c.g+c.route+c.adv+lookKey(c)).join()+sit;if(shownComps!==ck){shownComps=ck;for(const c of squad())if(POSE[c.cls+'|'+c.g])atkSrc(cpKey(c));$('comps').innerHTML=squad().map(c=>`<div class="comp" id="cp-${c.id}" style="left:${posX(c)}%"><div class="cpic">${heroPic(c.cls,c.g,c.adv,c.route,sit,c)}</div><canvas class="cswing" width="650" height="500" hidden aria-hidden="true"></canvas></div>`).join('');}
 const lockId2=m&&m.bChg&&m.bChg.tg?aid(m.bChg.tg):((A.pk||[]).find(e=>!e.dead&&e.ambush&&e.ini)?.ini?aid((A.pk||[]).find(e=>!e.dead&&e.ambush&&e.ini).ini):'');
 $('hero').classList.toggle('locked',lockId2==='me');$('hero').classList.toggle('lowhp',ph!=='dead'&&S.hp>0&&S.hp<d.maxhp*.3);
 squad().forEach(c=>{const e=$('cp-'+c.id);if(!e)return;const l=posX(c)+'%';if(e.style.left!==l)e.style.left=l;e.classList.toggle('bk',p5&&order.indexOf(c)%2===1);skCastDraw(c.id,!c.dead&&rt(c).cast);e.classList.toggle('dead',c.dead);e.classList.toggle('locked',lockId2===c.id);e.classList.toggle('lowhp',!c.dead&&c.hp<der(chOf(c)).maxhp*.3)});
 hitSettle();skCastDraw('me',pc0);
 syncMon(base);
 pkRender(base);
 $('hero').style.opacity=ph==='dead'||A.hd?.35:1;
 mapDock();
 svcArrive();renderMap();
 if(typeof P!=='undefined'&&P==='status'){const now=performance.now();if(now-(render._stT||0)>=500){render._stT=now;$('db').innerHTML=PANELS.status()}}
}
// 首領戰的倒數接在距離後面：狂怒、久戰狂暴、強化
function bossNote(m){if(m.kind!=='boss'||!m.angry)return'';const lim=m.tw?300:bossEnrageAt(m.id);
 return(m.rage?'・狂怒':'')+(m.fl>0?`・久戰狂暴 ×${m.fl}`:`・${Math.max(0,Math.ceil(lim-(m.ft||0)))} 秒後狂暴`)+(m.bbuf?`・${m.bbuf.n} ${Math.ceil(m.bbuf.t)} 秒`:'')}
function syncMon(base){
 const m=A&&A.mon,ph=A&&A.ph;
 if(m&&A.gone===m)A.gone=null;const mo=$('mon'),v0=dyMon||m||(ph==='loot'||ph==='dead'?A.lastMon:null),vm=v0&&v0===A.gone?null:v0;
 if(vm){mo.hidden=false;if(shownMon!==vm){shownMon=vm;const T=MON[vm.id];$('monSvg').innerHTML=`<canvas class="mimg" width="${MCW}" height="${MCH}" aria-hidden="true"></canvas>`;mo.className='mon'+(T.sh==='fly'?' fly':'')+(vm.kind!=='normal'?' '+vm.kind:'');}
  mo.classList.toggle('chg',!!vm.chg);
  mo.classList.toggle('bchg',!!vm.bChg);
  mo.classList.toggle('rage',!!(vm.rage||vm.fl>0));
  mo.classList.toggle('shielded',!!(vm.bsh>0));
  mo.classList.toggle('eburst',!!vm.eBurst);
  {const cw=$('mcbW'),cb=$('mcb'),ct=$('mcbT');
   if(cw){const on=!!(vm===m&&(vm.bChg||vm.chg>0));cw.hidden=!on;
    if(on){const pct=vm.bChg?clamp(1-vm.bChg.t/Math.max(.1,vm.bChg.tot),0,1)*100:clamp(1-vm.chg/CHG_WIND,0,1)*100;
     cb.style.width=pct.toFixed(1)+'%';ct.textContent=vm.bChg?`⚠ ${vm.bChg.name} ${vm.bChg.t.toFixed(1)}s`:`⚠ 蓄力 ${vm.chg.toFixed(1)}s`}}}
  {const sw=$('mshW'),sb=$('msh'),st=$('mshT');
   if(sw){const on=!!(vm===m&&vm.bsh>0);sw.hidden=!on;
    if(on){const mx=vm.bshMax||vm.bsh;sb.style.width=clamp(vm.bsh/Math.max(1,mx),0,1)*100+'%';
     sw.classList.toggle('urg',vm.bshT<=3);st.textContent=`🛡 ${R(vm.bsh).toLocaleString()} (${Math.ceil(vm.bshT)}s)`}}}
  mo.classList.toggle('dying',!m&&!dyMon);{const fa=farOf(vm.dist||1),fresh=mo._u!==vm.uid;if(fresh){mo._u=vm.uid;mo.style.transition='none'}   // 換了一隻：直接出現在牠的位置，不要從上一隻那裡滑過去
   mo.style.left=monLeft(base,vm.dist)-fa.x+'%';mo.style.transform=`translate(-50%,${-(fa.up/figK).toFixed(1)}px) scale(${fa.k.toFixed(3)})`;mo.style.setProperty('--tk',(1/fa.k).toFixed(3));$('monSvg').style.opacity=fa.a;mo.classList.toggle('far',fa.t>0);
   if(fresh){void mo.offsetWidth;mo.style.transition='';mo.animate&&mo.animate([{opacity:0},{opacity:1}],{duration:fa.t>0?280:140})}}{const f=hpShow(vm);$('mhp').style.width=f*100+'%';set('mName',`${mName(vm)} Lv.${MON[vm.id].lv}${f<1?`・${Math.ceil(f*100)}%`:''}`);
   const nb=$('mName'),bi=vm===m&&vm.bbuf?SIC[vm.bbuf.n]:null;if(nb._b!==bi){nb._b=bi;nb.classList.toggle('hasb',bi!=null);if(bi!=null)nb.style.setProperty('--bp',jPos(bi).slice(20))}}
  const pn=m&&!pkOff()?(A.pk||[]).filter(e=>!e.dead&&e!==m).length:0;set('scDs',m?`${m.kind==='boss'&&!m.angry?'前往首領巢穴・':''}距離 ${m.dist} 格${pn?`・另有 ${pn} 隻圍攻`:''}${bossNote(m)}`:'')}
 else{mo.hidden=true;shownMon=null;set('scDs','')}
}


/* ---------- 地圖畫面 ---------- */
let mapShown=-1,entEls=new Map(),pathKey='',miniBase=null,toastT=null,camX=0,camY=0;
function toast(t){const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{e.hidden=true},2400)}
function drawWorld(cv,Wd){const{w,h,T,th}=Wd,W=w*CP,H=h*CP;cv.width=W;cv.height=H;cv.style.width=W+'px';cv.style.height=H+'px';const c=cv.getContext&&cv.getContext('2d');if(!c)return;
 c.fillStyle=th.g;c.fillRect(0,0,W,H);const at=(x,y)=>x>=0&&y>=0&&x<w&&y<h?T[y*w+x]:CL,town=!!Wd.svc;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=T[y*w+x],X=x*CP,Y=y*CP,hs=(x*73856093^y*19349663)>>>0;
  if(t===TG){c.fillStyle=th.tg;c.fillRect(X,Y,CP,CP);c.strokeStyle=th.ts;c.beginPath();const o=hs%5;c.moveTo(X+3+o,Y+11);c.lineTo(X+5+o,Y+7);c.lineTo(X+7+o,Y+11);c.stroke()}
  else if(t===RD){c.fillStyle=th.rd||'#e3d9c4';c.fillRect(X,Y,CP,CP);if(hs%7===0){c.fillStyle='#0000000f';c.fillRect(X+5,Y+7,2,2)}}
  else if(t===BR){c.fillStyle='#d6c9ae';c.fillRect(X,Y,CP,CP);c.fillStyle='#b8aa8e';for(let k=0;k<CP;k+=5)c.fillRect(X+k,Y,1,CP)}
  else if(t===WA){c.fillStyle=th.wa;c.fillRect(X,Y,CP,CP);if(hs%3===0){c.strokeStyle='#ffffff40';c.beginPath();c.moveTo(X+2,Y+9);c.quadraticCurveTo(X+6,Y+5,X+10,Y+9);c.stroke()}
   c.fillStyle='#0000001f';const ok=t2=>t2===WA||t2===BR;if(!ok(at(x,y-1)))c.fillRect(X,Y,CP,2);if(!ok(at(x,y+1)))c.fillRect(X,Y+14,CP,2);if(!ok(at(x-1,y)))c.fillRect(X,Y,2,CP);if(!ok(at(x+1,y)))c.fillRect(X+14,Y,2,CP)}
  else if(t===RV){c.fillStyle='#4d524e';c.fillRect(X,Y,CP,CP);c.strokeStyle='#646965';c.beginPath();c.moveTo(X,Y+CP);c.lineTo(X+CP,Y);c.moveTo(X-8,Y+CP);c.lineTo(X+8,Y);c.stroke()}
  else if(t===CL){c.fillStyle=town?'#8d908b':'#7f8480';c.fillRect(X,Y,CP,CP);if(at(x,y-1)!==CL){c.fillStyle=town?'#a9aca7':'#9da29e';c.fillRect(X,Y,CP,3)}if(at(x,y+1)!==CL){c.fillStyle='#5e635f';c.fillRect(X,Y+10,CP,6)}if(!town&&hs%5===0){c.fillStyle='#6c716d';c.fillRect(X+4+hs%6,Y+4,3,2)}}
  else if(t===TR){c.fillStyle='#7d837e';c.beginPath();c.arc(X+9,Y+10,6.5,0,7);c.fill();c.fillStyle='#959b96';c.beginPath();c.arc(X+8,Y+8,6.5,0,7);c.fill()}
  else if(t===RK){c.fillStyle='#777c78';c.beginPath();c.arc(X+8.5,Y+9.5,4.8,0,7);c.fill();c.fillStyle='#8f9490';c.beginPath();c.arc(X+8,Y+8.5,4.3,0,7);c.fill()}
  else if(t===TN&&at(x-1,y)!==TN&&at(x,y-1)!==TN){c.fillStyle='#a8a194';c.beginPath();c.moveTo(X+2,Y+30);c.lineTo(X+16,Y+3);c.lineTo(X+30,Y+30);c.fill();c.fillStyle='#7f796d';c.beginPath();c.moveTo(X+13,Y+30);c.lineTo(X+16,Y+18);c.lineTo(X+19,Y+30);c.fill()}}
 c.font='700 14px "Noto Serif TC",serif';c.textAlign='center';c.lineJoin='round';
 for(const[n,x,y]of Wd.areas){c.lineWidth=4;c.strokeStyle='#ffffffd9';c.strokeText(n,x*CP,y*CP);c.fillStyle='#3d4a40';c.fillText(n,x*CP,y*CP)}}
function makeMiniBase(Wd){const cv=document.createElement('canvas');cv.width=Wd.w;cv.height=Wd.h;const c=cv.getContext&&cv.getContext('2d');if(!c)return cv;const img=c.createImageData(Wd.w,Wd.h),hx=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
 const P=[hx(Wd.th.g),[111,116,112],hx(Wd.th.wa),[63,68,64],[139,145,140],[217,207,184],[201,188,159],[154,159,155],hx(Wd.th.tg),[154,147,132]];
 for(let i=0;i<Wd.w*Wd.h;i++){const p=P[Wd.T[i]];img.data[i*4]=p[0];img.data[i*4+1]=p[1];img.data[i*4+2]=p[2];img.data[i*4+3]=255}c.putImageData(img,0,0);return cv}
function drawMini(){const Wd=A.W;if(!Wd||!S.ui.mini)return;const cv=$('mcv'),mw=miniSc?120:S.ui.big?360:240,k=mw/Wd.w,mh=Math.round(Wd.h*k);
 if(cv.width!==mw||cv.height!==mh){cv.width=mw;cv.height=mh;cv.style.width=mw+'px';cv.style.height=mh+'px'}
 const c=cv.getContext&&cv.getContext('2d');if(!c)return;c.imageSmoothingEnabled=false;c.drawImage(miniBase,0,0,mw,mh);
 const dot=(x,y,r,f)=>{c.fillStyle=f;c.fillRect((x+.5)*k-r,(y+.5)*k-r,r*2,r*2)};
 for(const o of A.npcs)dot(o.x,o.y,1.5,'#6f7571');
 for(const m of A.mons)if(!m.dead){if(miniSc){m.kind==='boss'?dot(m.x,m.y,3.5,'#7b2cbf'):m.kind==='elite'?dot(m.x,m.y,2.2,'#f08a00'):dot(m.x,m.y,1.3,'#e0352b');continue}
  // 展開地圖時依屬性上色；首領、菁英加外框
  const f=MEC[mEl(m)]||MEC['無'];if(m.kind==='boss'){dot(m.x,m.y,5,'#7b2cbf');dot(m.x,m.y,3.2,f)}else if(m.kind==='elite'){dot(m.x,m.y,3.2,'#f08a00');dot(m.x,m.y,1.9,f)}else dot(m.x,m.y,1.7,f)}
 for(const p of Wd.portals){const X=(p.x+.5)*k,Y=(p.y+.5)*k;c.fillStyle='#12a08f';c.beginPath();c.moveTo(X,Y-4);c.lineTo(X+4,Y);c.lineTo(X,Y+4);c.lineTo(X-4,Y);c.fill()}
 dot(S.px,S.py,4.4,'#8f004f');dot(S.px,S.py,3.6,'#fff');dot(S.px,S.py,2.8,'#ff1f8f');
 const vp=$('mapvp');c.strokeStyle='#fff';c.lineWidth=1.5;c.strokeRect(camX/CP*k+.5,camY/CP*k+.5,vp.clientWidth/CP*k,vp.clientHeight/CP*k)}
function ent(key,cls,x,y,tag){let e=entEls.get(key);
 if(!e){e=document.createElement('div');e.className='e';e.innerHTML='<span class="d"></span><span class="t"></span>';$('ents').append(e);entEls.set(key,e);e._x=-1}
 if(e._c!==cls){e._c=cls;e.firstChild.className='d '+cls;e.className='e e-'+cls.split(' ')[0]}
 if(e._t!==tag){e._t=tag;e.lastChild.textContent=tag||'';e.lastChild.hidden=!tag}
 const X=x*CP+8,Y=y*CP+8,now=performance.now()/1000;if(X!==e.lx||Y!==e.ly)frWake();
 if(e._x<0){mapDirty=true;Object.assign(e,{_x:X,_y:Y,lx:X,ly:Y,sx:X,sy:Y,q:[],pr:0,iv:.22,lp:now,ls:.7});e.style.transform=`translate3d(${X}px,${Y}px,0)`}
 else if(X!==e.lx||Y!==e.ly){const g=now-e.lp;
  if(Math.hypot(X-e.lx,Y-e.ly)>CP*4.5||e.q.length>5){e.q=[];e.sx=e._x=X;e.sy=e._y=Y;e.pr=0}
  else{if(g<.8)e.iv=Math.min(.6,Math.max(.05,e.iv*.7+g*.3));if(!e.q.length){e.sx=e._x;e.sy=e._y;e.pr=0;if(g>=.8)e.ls=.7}e.q.push([X,Y])}
  e.lx=X;e.ly=Y;e.lp=now}
 e._seen=1}
// 每個圓點把收到的格子排成路線，以「每格固定時間」等速走過去（時間取實際步伐間隔的平均）；
// 落後太多才用平滑過的落後量微調速度，所以不會一格快一格慢。鏡頭跟著畫面上的角色走
let animT=0,vpW=0,vpH=0,mapDirty=true;
function anim(ts){mapDirty=false;const dt=Math.min(.1,(ts-(animT||ts))/1000);animT=ts;if(!S||!A||!A.W)return;
 entEls.forEach(e=>{if(!e.q||!e.q.length)return;
  const lag=e.q.length-e.pr;e.ls+=(lag-e.ls)*Math.min(1,dt/.8);
  let adv=dt/e.iv*Math.min(3,Math.max(.85,1+.5*(e.ls-.7)));
  while(adv>0&&e.q.length){const need=1-e.pr;if(adv<need){e.pr+=adv;adv=0}else{adv-=need;const t=e.q.shift();e.sx=t[0];e.sy=t[1];e.pr=0}}
  if(e.q.length){const t=e.q[0];e._x=e.sx+(t[0]-e.sx)*e.pr;e._y=e.sy+(t[1]-e.sy)*e.pr}else{e._x=e.sx;e._y=e.sy}
 });
 const me=entEls.get('me'),Wd=A.W;if(!me||!vpW)return;
 camX=Math.max(0,Math.min(Wd.w*CP-vpW,me._x-vpW/2));camY=Math.max(0,Math.min(Wd.h*CP-vpH,me._y-vpH/2));
 $('world').style.transform=`translate3d(${-camX.toFixed(1)}px,${-camY.toFixed(1)}px,0)`;
 // 鏡頭外的圓點不顯示；位置有變才寫入
 entEls.forEach(e=>{const off=e._x<camX-90||e._x>camX+vpW+90||e._y<camY-30||e._y>camY+vpH+30;if(off!==e._off){e._off=off;e.style.display=off?'none':''}
  if(off)return;const t=`translate(${e._x.toFixed(1)}px,${e._y.toFixed(1)}px)`;if(t!==e._tf)e.style.transform=e._tf=t})}
frame(anim,()=>{if(!mapLiveOn()||!seen('mapvp'))return false;if(mapDirty)return true;for(const e of entEls.values())if(e.q&&e.q.length)return true;return false});
// 地圖圓點的屬性色：比介面用色拉開一點，地和聖才分得清楚（和 index.html 的 .el0～.el5 相同）
const MEC={火:'#d4552b',水:'#2f78c4',風:'#24977a',地:'#8a5a2b',聖:'#f0c230',暗:'#5a3d7a',無:'#8b9096'};
// 展開地圖下方的屬性圖例：只列這張地圖上現在有的屬性與數量
function mapLegend(){if(!mapLiveOn())return;const c={};let el=0,bo=0;for(const m of A.mons)if(!m.dead){const e=mEl(m)||'無';c[e]=(c[e]||0)+1;if(m.kind==='elite')el++;if(m.kind==='boss')bo++}
 const ks=[...ELS,'無'].filter(e=>c[e]);$('mleg').hidden=!ks.length;
 setH('mleg',ks.length?`<span class="sub">魔物屬性：</span>${ks.map(e=>`<span class="lgi"><i style="background:${MEC[e]}"></i>${e} ${c[e]}</span>`).join('')}${el?`<span class="lgi"><i class="lge"></i>菁英 ${el}</span>`:''}${bo?'<span class="lgi"><i class="lgb"></i>首領</span>':''}`:'')}
function renderMap(){const Wd=A.W;if(!Wd)return;const vp=$('mapvp'),wl=$('world');
 if(mapShown!==A.mapVer){mapShown=A.mapVer;drawWorld($('wcv'),Wd);miniBase=makeMiniBase(Wd);entEls.forEach(e=>e.remove());entEls.clear();pathKey='';$('pathd').textContent='';
  wl.style.width=Wd.w*CP+'px';wl.style.height=Wd.h*CP+'px';
  $('ptl').innerHTML=Wd.portals.map((p,i)=>`<button class="btn sm" data-portal="${i}">${pArrow(p,Wd)} ${MAPS[p.to].n}（${p.x}, ${p.y}）</button>`).join('')||'<span class="sub">這張地圖沒有其他出口。</span>';}
 {const w=vp.clientWidth,h=vp.clientHeight;if(w!==vpW||h!==vpH){vpW=w;vpH=h;mapDirty=true}}
 if(mapLiveOn()&&seen('mapvp'))drawEnts(Wd);
 if(seen(miniSc?'scene':'mapvp')&&$('mini').offsetWidth)drawMini();mapLegend();
 set('mTitle',MAPS[S.map].n);set('mRange',MAPS[S.map].town?MAPS[S.map].r:MAPS[S.map].r+'・專屬獵場');set('mPos',`${areaName()}・(${S.px}, ${S.py})`);
 const mm=$('mMode');set('mMode',S.running?'冒險中・自動找獵物':'暫停中・點地圖走動');mm.style.color=S.running?'var(--jx)':'var(--acc)';
 $('mapbtn').style.cursor=S.running?'not-allowed':'pointer';
 $('mini').hidden=!S.ui.mini;$('miniOpen').hidden=!!S.ui.mini;set('miniBig',S.ui.big?'－':'＋');$('miniBig').setAttribute('aria-label',S.ui.big?'縮小小地圖':'放大小地圖');
 const B=MAPS[S.map].boss?A.mons.find(e=>e.kind==='boss'):null;set('miniBoss',MAPS[S.map].boss?(B?'首領：在巢穴':'首領：重生中'):'');
}
// 地圖上的圓點：地圖收起或看不到時不更新
function drawEnts(Wd){
 const names=S.ui.names!==false;
 entEls.forEach(e=>{e._seen=0});
 Wd.portals.forEach((p,i)=>{const a=pArrow(p,Wd);ent('p'+i,'portal',p.x,p.y,a==='⇢'?MAPS[p.to].n+' ⇢':a+' '+MAPS[p.to].n)});
 A.npcs.forEach((o,i)=>ent('n'+i,'npc',o.x,o.y,names?o.n:''));
 if(Wd.svc)for(const k in Wd.svc)ent('v'+k,'svc',Wd.svc[k][0],Wd.svc[k][1],SVC[k].n);
 for(const m of A.mons)if(!m.dead)ent('m'+m.uid,(m.kind==='boss'?'boss':m.kind==='elite'?'elite':'mon')+' el'+ELS.indexOf(mEl(m))+(A.mon===m&&m.dist<=1?' hit':''),m.x,m.y,m.kind!=='normal'?mName(m):'');
 const tr=A.trail.length?A.trail:[[S.px,S.py]];squad().forEach((c,i)=>{const p=tr[Math.min(tr.length-1,2+i*2)]||[S.px,S.py];ent('c'+c.id,'comp'+(c.dead?' dead':''),p[0],p[1],'')});
 ent('me','me',S.px,S.py,S.name);
 entEls.forEach((e,k)=>{if(!e._seen){e.remove();entEls.delete(k)}});
 const pk=(A.walk||[]).length+':'+(A.walk&&A.walk.length?A.walk[A.walk.length-1].join():'');
 if(pk!==pathKey){pathKey=pk;$('pathd').innerHTML=(A.walk||[]).map(p=>`<i style="left:${p[0]*CP+8}px;top:${p[1]*CP+8}px"></i>`).join('')}
}
// ── 手記、提示卡片、傷害數字：計算端送來的事件在這裡變成畫面 ──
const LEL=new WeakMap();
// 手記的分類；「自訂」可以勾選要看哪幾類，沒勾的記在 S.ui.logOff（警示平常併在雜記裡，自訂時分開勾）
const LOG_C=[['battle','交戰'],['party','同伴'],['skill','技藝'],['exp','成長'],['drop','收穫'],['use','用品'],['sys','雜記']],LOG_CM=[...LOG_C,['warn','警示']];
const logOff=()=>S&&S.ui&&S.ui.logOff||{};
const show=e=>filter==='all'||(filter==='my'?!logOff()[e.c]:e.c===filter||(filter==='sys'&&e.c==='warn'));
// 手記的兩種寫法：簡潔（預設，一隻魔物一筆）和詳細（每一招都寫）；方向：由下而上（預設）或由上而下（最新在最上面）
const logFull=()=>!!(S&&S.ui&&S.ui.logFull);
const logTop=()=>!!(S&&S.ui&&S.ui.logTop);
// 手記先收進 lq，最多每 60 毫秒一次寫進畫面：一次寫多行、只捲動一次，不必每行都重新排版
let lq=[],lqT=0,lgMin='';
function logRow(e){const dv=document.createElement('div'),el=(c,t,p=dv)=>{const s=document.createElement(c==='kb'?'b':'span');if(c!=='kb')s.className=c;s.textContent=t;p.append(s);return s};
 if(logFull()){dv.className='c-'+e.c+(e.r?' rare':'')+(e.k?' '+e.k:'');dv.append(document.createTextNode(e.x));LEL.set(e,dv);return dv}
 if(e.m){dv.className='kr '+e.m;el('kn',e.x);el('kx','經驗 +'+e.b.toLocaleString()+(e.bp?` (${e.bp})`:''));if(e.it.length){const d=el('kd','');e.it.forEach(([t,n,big],i)=>{if(i)d.append('、');const x=t+(n>1?' ×'+n:'');if(big)el('kb',x,d);else d.append(x)})}return dv}
 dv.className='sr'+(e.r?e.c==='warn'?' im bad':e.c==='drop'?' im loot':e.c==='exp'?' im good':e.c==='skill'?' im sk':' im':'');dv.textContent=e.r?e.x.replace(/^[✦✧⚠⚙]+\s*/,''):e.x;return dv}
// 時間只在換分鐘時標一次
function logRows(q){const o=[];for(const e of q){const m=e.t.slice(0,5);if(m!==lgMin){lgMin=m;const t=document.createElement('time');t.textContent=m;o.push(t)}o.push(logRow(e))}return o}
function addLog(e){lq.push(e);if(!lqT)lqT=setTimeout(flushLog,60)}
function flushLog(){clearTimeout(lqT);lqT=0;if(!lq.length)return;const lg=$('log'),q=lq.slice(-800),fo=$('auto').checked,top=logTop();lq=[];
 if(top){
  const prevH=lg.scrollHeight;
  for(const e of q){const m=e.t.slice(0,5),dv=logRow(e),fc=lg.firstChild;
   if(fc&&fc.tagName==='TIME'&&fc.textContent===m)fc.after(dv);
   else{const t=document.createElement('time');t.textContent=m;lg.prepend(t,dv)}}
  let x=lg.childElementCount-800;
  while(x>0&&lg.lastChild){lg.lastChild.remove();x--}
  while(lg.lastChild&&lg.lastChild.tagName==='TIME')lg.lastChild.remove();
  if(fo)lg.scrollTop=0;else lg.scrollTop+=lg.scrollHeight-prevH;
 }else{
  lg.append(...logRows(q));const x=lg.childElementCount-800;
  if(x>0){const h=fo?0:lg.scrollHeight;for(let i=0;i<x;i++)lg.firstChild.remove();if(!fo)lg.scrollTop-=h-lg.scrollHeight}
  if(fo)lg.scrollTop=lg.scrollHeight;
 }}
function redrawLog(){scLogAdd();const lg=$('log'),fu=logFull();lg.textContent='';lgMin='';lg.classList.toggle('simp',!fu);lq=fu?L.filter(show).slice(-800):SL.slice();flushLog()}
const NT_K={};
function showCard(kind,title,text,k,gap,card){if(!S)return;const now=Date.now();if(NT_K[k]&&now-NT_K[k]<gap)return;NT_K[k]=now;
 const box=$('toasts');if(!box)return;const el=document.createElement('div');el.className='nt '+kind;el.setAttribute('role',kind==='warn'?'alert':'status');
 el.innerHTML=`${card?cardBtn(card,54,'own'):`<span class="ntm" aria-hidden="true">${kind==='warn'?'▲':kind==='loot'?'✦':'◆'}</span>`}<div><b>${esc(title)}</b>${text?`<small>${esc(text)}</small>`:''}</div><button type="button" class="ntx" aria-label="關閉提示">×</button>`;
 if(k==='up'){el.classList.add('go');el.onclick=e=>{if(e.target.closest('.ntx'))return;el.remove();act('upgo')}}
 el.querySelector('.ntx').onclick=()=>el.remove();box.prepend(el);while(box.children.length>4)box.lastChild.remove();setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),400)},card?12000:kind==='warn'?7000:5000)}
// 傷害數字：攻擊很快時約每 0.25 秒合併顯示一次
let hitAcc={v:0,c:false,t:0};
function popHit(v,crit){const p=hitAcc;p.v+=v;p.c=p.c||crit;const now=performance.now();if(now-p.t<250)return false;vpop(p.v,'mon',p.c?'crit':'');hitAcc={v:0,c:false,t:now};return true}
function openSvc(k){openP(SVC[k].p)}
// 這一下打在畫面上的哪裡
const bigAt=o=>{if(!fxOn())return null;if(!o.main)return pkPos(o.tg);const P=fxPos();return P.mon||monFallback(A.mon,P.W,P.H)};
Object.assign(SHOW,{
 warp:k=>warpFx(k),
 log:e=>{if(logFull()&&show(e))addLog(e)},slog:e=>{if(!logFull())addLog(e);scLogAdd()},
 logEdit:e=>{const el=LEL.get(e);if(el){el.lastChild.textContent=e.x;el.classList.toggle('hit',!!e.k)}},
 card:showCard,treasure:o=>dropShow(o),toast,pop,num:vpop,allyHit:allyHitFx,bossWarn:bossWarnFx,bossFx:bossReleaseFx,buff:id=>{const sk=SK[id];if(id==='taunt'||id==='echo'||(sk&&sk.debuff))skSay('me',id);if(sk&&sk.debuff){const D=swingStart(id);if(SKFX[id])fxSkill(id,true,null,D,0);else fxBuff(id)}else fxBuff(id)},monAtk:m=>{if(m===A.mon)return monAnimStart(m);const v=PKV.get(m.uid);if(v)v.a=performance.now()},splash:pkHit,pkDie,
 move:()=>{A.mvT=performance.now()},
 cast:compCast,   // 治療、增益、挑釁、復活：施放的同伴做動作，受到效果的同伴身上出現特效
 // 出手（who=同伴 id，主角是 null；ok=命中，fast=攻速很快，main=打的是正面這隻）
 strike:o=>{
  if(o.main&&dyMon&&A.mon&&dyMon!==A.mon){const u=dyMon.uid;dyMon=null;impRun(Infinity,u);syncMon(lastBase)}
  if(o.sid!=='atk')skSay(o.who||'me',o.sid);
  const now=performance.now();
  if(o.who){
   const c=compOf(o.who);
   if(!c||!seen('scene')||S.speed>5){curImp=0;return}
   const D=compSwing(c,o.asp);curImp=now+impT(o.sid,c.cls,D)*1000;
   if(o.main||PKV.has(o.tg))fxSkill(o.sid,o.ok,c,D,o.main?0:o.tg);bigStrike(o.sid,o.ok,c,bigAt(o),curImp);
   if(!o.ok&&!o.fast&&o.main)vpop('Miss','mon','miss');
   return}
  const D=swingStart(o.sid);
  curImp=seen('scene')&&S.speed<=5?now+impT(o.sid,S.cls,D)*1000:0;
  if((o.main||PKV.has(o.tg))&&(o.ok?!o.fast||now-hitAcc.t>=250:!o.fast))fxSkill(o.sid,o.ok,null,D,o.main?0:o.tg);
  bigStrike(o.sid,o.ok,null,bigAt(o),curImp);
  if(!o.ok&&!o.fast&&o.main)vpop('Miss','mon','miss')},
 damage:(v,c,fast,h)=>{hurtLater(A.mon,v,()=>{if(!fast)popMulti(v,c,h||1)});if(fast)popHit(v,c==='crit')},
 monDie:m=>{dyMon=m;dyT=performance.now();later(()=>{if(dyMon===m)dyMon=null;PEN.delete(m.uid);monDie(m)},m.uid)},
 svc:(k,open)=>{if(open)openSvc(k);else if(P===SVC[k].p||(P==='inv'||P==='stor')&&(k==='shop'||k==='stor')){$('db').innerHTML=PANELS[P]();cmpDraw()}},
 refresh:()=>refresh(),
 backup:(v,s)=>{try{localStorage.setItem(KEY+'-bak-v'+v,JSON.stringify(s))}catch(e){}}});
frArm(true); // 啟動動畫排程
