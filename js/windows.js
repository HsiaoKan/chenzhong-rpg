/* ---------- 多視窗（電腦） ----------
 螢幕夠寬又用滑鼠時，面板可以同時開好幾個、拖動和縮放；手機和小螢幕維持一次一個。
 程式裡的 P、WHO、各分頁的選擇都只有一份，所以一次只有一個「作用中」的視窗（WNA），其他的放在 WNB：
 切換時把目前的狀態收進 w.s，再把另一個視窗的放回來。每個視窗都有自己的 #db、#dt…，$() 會優先找作用中的那個。 */
const WIN_MAX=4,WIN_GAP=12,WIN_KEY='cz-win',WIN_MQ=matchMedia('(min-width:1000px) and (pointer:fine)');
const winOK=()=>WIN_MQ.matches;
const winType=p=>({skill:'char',party:'char',stor:'inv',codex:'map'})[p]||p;
let winPre=null,winRail=false,winZ=1,winDn=false,winPos={};
try{winPos=JSON.parse(localStorage.getItem(WIN_KEY))||{}}catch(e){}
const winSavePos=()=>{try{localStorage.setItem(WIN_KEY,JSON.stringify(winPos))}catch(e){}};
const winTpl=(()=>{const d=document.querySelector('#ov>.dlg');
 d.querySelector('.dh').insertAdjacentHTML('beforeend','<button type="button" class="btn sm wtile" title="把開著的視窗左右排好">並排</button>');d.querySelector('.dh').append($('dx'));
 d.insertAdjacentHTML('beforeend','<i class="wrz" title="拖曳調整大小" aria-hidden="true"></i>');
 const t=d.cloneNode(true);WNA={el:d,mv:false};return t})();
const winRO=new ResizeObserver(L=>{for(const e of L){const w=e.contentRect.width;e.target.classList.toggle('nw',winOK()&&w>0&&w<700)}});winRO.observe(WNA.el);
// ── 狀態的收與放 ──
const winGrab=()=>({n:navSnap(),nav:NAV,cmp:CMP,pend:PEND,sp:SPEND,pid:pendId,arm:rstArm,ch:cmpH,ck:cmpK});
function winPut(s){const o=s.n;P=o.p;WHO=o.who&&o.who!=='_merc'&&!mcById(o.who)?'':o.who;for(const k in NAVV)NAVV[k][1](o.v[k]);NAV=s.nav;CMP=s.cmp;PEND=s.pend;SPEND=s.sp;pendId=s.pid;rstArm=s.arm;cmpH=s.ch;cmpK=s.ck;if(S&&pendId&&!mcById(pendId)){PEND={};SPEND={};pendId=null}}
function winSwap(w,s){const o=WNA;o.s=s||winGrab();WNB=WNB.filter(x=>x!==w);WNB.push(o);WNA=w;winPut(w.s)}
// 切到某個視窗；s 是原本那個視窗要存下來的狀態（按鈕已經先改過分頁時，用按下之前的）
function winFocus(w,s){if(w===WNA||!WNB.includes(w))return;winSwap(w,s);winTop();syncNavActive()}
function winTop(){WNA.el.style.zIndex=++winZ;for(const w of[WNA,...WNB])w.el.classList.toggle('act',w===WNA);$('ov').classList.toggle('multi',WNB.length>0)}
// 背後的視窗暫時換上來做事，再換回去
function winWith(w,f){const a=WNA;winSwap(w);try{f()}finally{winSwap(a)}}
// ── 位置 ──
const winArea=()=>{const r=$('rrail'),x=r&&r.offsetWidth?r.getBoundingClientRect().left:innerWidth;return{w:x,h:innerHeight}};
function winBox(w,b){const A=winArea(),e=w.el.style;if(b.w)e.width=clamp(b.w,360,A.w-16)+'px';if(b.h){e.height=clamp(b.h,240,A.h-16)+'px';e.maxHeight='none'}
 const W=w.el.offsetWidth;e.left=clamp(b.x,Math.min(0,120-W),Math.max(0,A.w-120))+'px';e.top=clamp(b.y,0,Math.max(0,A.h-60))+'px'}
const winRect=w=>({x:w.el.offsetLeft,y:w.el.offsetTop,w:w.el.offsetWidth,h:w.el.offsetHeight});
function winPlace(w){const A=winArea(),s=winPos[w.t];if(s){w.mv=true;winBox(w,s);return}
 const r=winRect(w),O=WNB.map(winRect),y0=Math.max(WIN_GAP,(A.h-r.h)/2);let b=null;
 if(O.length===1&&!WNB[0].mv){winTile();return}
 for(const x of[(A.w-r.w)/2,WIN_GAP,A.w-r.w-WIN_GAP]){const X=Math.max(WIN_GAP,x),ov=O.reduce((a,o)=>a+Math.max(0,Math.min(X+r.w,o.x+o.w)-Math.max(X,o.x)),0);if(!b||ov<b.ov-1)b={x:X,ov}}
 winBox(w,{x:Math.min(b.x+(b.ov?24*O.length:0),Math.max(WIN_GAP,A.w-r.w-WIN_GAP)),y:Math.min(y0+(b.ov?28*O.length:0),Math.max(WIN_GAP,A.h-r.h-WIN_GAP))})}
// 並排：照現在的左右順序平均分配寬度，超過三個就排成兩列
function winTile(){const A=winArea(),L=[WNA,...WNB].sort((a,b)=>a===WNA&&!a.pl?1:b===WNA&&!b.pl?-1:a.el.offsetLeft-b.el.offsetLeft),n=L.length,c=n>3?2:n,rows=Math.ceil(n/c),W=Math.min(820,(A.w-WIN_GAP*(c+1))/c),H=(A.h-WIN_GAP*(rows+1))/rows,x0=(A.w-W*c-WIN_GAP*(c-1))/2;
 L.forEach((w,i)=>{winBox(w,{x:x0+(i%c)*(W+WIN_GAP),y:WIN_GAP+F(i/c)*(H+WIN_GAP),w:W,h:H})})}
// ── 開與關 ──
function winNew(){const el=winTpl.cloneNode(true);$('ov').append(el);winRO.observe(el);const w={el,mv:false};dbInit(el.querySelector('#db'));return w}
// openP 一開始呼叫：決定用哪個視窗。回傳 true 代表已經處理完
function winOpen(p,opts){if(!winOK()||!P||opts&&opts.nb)return false;const t=winType(p),pre=winPre||winGrab(),now=winGrab(),rail=winRail;
 if(t===winType(pre.n.p))return false;
 const ex=WNB.find(w=>winType(w.s.n.p)===t);
 if(ex){const pr=navPre;winFocus(ex,pre);navPre=null;if(rail&&!(opts&&opts.mt)){refresh();return true}
  // 按鈕指定的分頁或對象帶過去，其他維持那個視窗原本的樣子
  for(const k in NAVV)if(JSON.stringify(now.n.v[k])!==JSON.stringify(pre.n.v[k]))NAVV[k][1](now.n.v[k]);if(now.n.who!==pre.n.who)setWho(now.n.who);return false}
 if(navPre)return false;   // 視窗裡的按鈕：在原視窗換頁，可以按返回
 if(WNB.length>=WIN_MAX-1)winDrop(WNB[0]);
 const o=WNA;o.s=pre;WNB.push(o);WNA=winNew();NAV=[];CMP=null;cmpH=cmpK='';return false}
function winShown(){if(!winOK()){return}const t=winType(P);if(WNA.t!==t||!WNA.pl){const sw=WNA.pl&&WNA.t;WNA.t=t;if(!sw)winPlace(WNA);WNA.pl=true}$('ov').classList.add('wm');winTop()}
function winDrop(w){WNB=WNB.filter(x=>x!==w);const mw=$('mapWin');if(mw&&w.el.contains(mw))$('mapPool').append(mw);w.el.remove()}
// closeP 收尾：還有別的視窗就切過去。回傳 true 代表不用把整層關掉
function winClosed(){if(!WNB.length){WNA.pl=false;WNA.mv=false;WNA.el.removeAttribute('style');$('ov').classList.remove('multi');return false}
 WNA.el.remove();const w=WNB.reduce((a,b)=>+b.el.style.zIndex>+a.el.style.zIndex?b:a);WNB=WNB.filter(x=>x!==w);WNA=w;winPut(w.s);if(!WNB.length&&!w.mv){w.el.removeAttribute('style');winPlace(w)}winTop();return true}
function winCloseAll(){while(WNB.length)winDrop(WNB[0]);if(P)closeP()}
// 視窗縮小或改用觸控：收回成一個
WIN_MQ.addEventListener('change',()=>{$('ov').classList.toggle('wm',winOK());if(!winOK()){while(WNB.length)winDrop(WNB[0]);WNA.el.removeAttribute('style');WNA.el.classList.remove('nw');WNA.pl=false;$('ov').classList.remove('multi')}else if(P)winShown()});
addEventListener('resize',()=>{if(winOK()&&P)for(const w of[WNA,...WNB])winBox(w,winRect(w))});
$('ov').classList.toggle('wm',winOK());
// ── 操作：按到哪個就換到哪個，拖標題移動，拖右下角縮放 ──
const winAt=t=>{const e=t&&t.closest&&t.closest('#ov>.dlg');return e&&[WNA,...WNB].find(w=>w.el===e)};
document.addEventListener('pointerdown',e=>{winDn=true;const w=winAt(e.target);if(w&&w!==WNA)winFocus(w)},true);
for(const t of['pointerup','pointercancel'])addEventListener(t,()=>{winDn=false},true);
document.addEventListener('focusin',e=>{const w=winAt(e.target);if(w&&w!==WNA&&!winDn)winFocus(w)},true);
$('ov').addEventListener('pointerdown',e=>{if(!winOK()||e.button)return;const rz=e.target.closest('.wrz'),dh=e.target.closest('.dh');if(!rz&&(!dh||e.target.closest('button,input,select,a')))return;
 const w=WNA,r=winRect(w),x0=e.clientX,y0=e.clientY;e.preventDefault();let mv=false;const go=q=>{const dx=q.clientX-x0,dy=q.clientY-y0;if(!mv&&Math.abs(dx)+Math.abs(dy)<4)return;mv=true;winBox(w,rz?{x:r.x,y:r.y,w:r.w+dx,h:r.h+dy}:{x:r.x+dx,y:r.y+dy})},
 end=()=>{removeEventListener('pointermove',go);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);document.body.classList.remove('wdrag');if(mv){w.mv=true;const b=winRect(w);if(!w.el.style.height)delete b.h;if(!w.el.style.width)delete b.w;winPos[w.t]=b;winSavePos()}};
 document.body.classList.add('wdrag');addEventListener('pointermove',go);addEventListener('pointerup',end);addEventListener('pointercancel',end)});
$('ov').addEventListener('click',e=>{if(e.target.closest('.wtile')){for(const w of[WNA,...WNB]){w.mv=false;delete winPos[w.t]}winSavePos();winTile()}});
// ── 背後的視窗也要跟著更新：內容有變時，每 1.5 秒最多重畫一次 ──
setInterval(()=>{if(!S||!WNB.length||winDn||document.hidden||Q)return;for(const w of[...WNB]){const p=w.s.n.p;if(!PANELS[p]||p==='lookup'||w.el.contains(document.activeElement)&&/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))continue;
 const b=w.el.querySelector('#db'),y=b.scrollTop;winWith(w,()=>{if(P==='status')b.innerHTML=PANELS.status();else refresh()});if(b.scrollTop!==y)b.scrollTop=y}},1500);
