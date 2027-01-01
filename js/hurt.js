/* ---------- 受擊與倒地 ----------
 被重擊、詠唱被打斷、倒下時播放動作圖；一般小傷害照舊只閃一下，免得被群怪圍攻時一直抽動。
 只管畫面，不影響攻擊速度和遊戲計算。造型在 LOOKS 有 hurt 圖才會播，其餘照舊。
 獨立檔案：拿掉 index.html 裡載入這個檔的那一行就能關掉。
 每段：[第幾格, 播到第幾秒]；hurt 的順序是 0 輕受擊、1 重受擊、2 跪倒、3 倒地 */
{const st=document.createElement('style');st.textContent='#hero.down{opacity:1!important}.scene .comp.down{opacity:1!important}';document.head.append(st);
const SEQ={brk:[[0,.3]],heavy:[[1,.2],[0,.36]],fall:[[1,.22],[2,.62],[3,1e9]]},HU=new Map();
const who=id=>id==='hero'||id==='me'?'me':id,chr=id=>id==='me'?S:squad().find(c=>c.id===id),box=id=>id==='me'?$('hero'):cpEl(id);
const can=id=>{const c=S&&chr(id);return!!c&&!!(LOOKS[lookId(c)]||{}).hurt};
const key=c=>lookNm(c)+lookKey(c),src=k=>HURT_C[k]||lookAnim(k,'hurt',HURT_C);
const isDown=id=>id==='me'?A.ph==='dead'||!!A.hd:!!chr(id).dead;
const quiet=()=>Q||S.speed>5||!seen('scene');
const hit=(id,k)=>{id=who(id);if(!S||!A||quiet()||!can(id))return;const p=HU.get(id);if(p&&(p.k==='fall'||k==='brk'&&p.k==='heavy'))return;HU.set(id,{k,t:performance.now()});frWake()};
const fx0=allyHitFx;allyHitFx=function(o){fx0(o);if(o.dead)hit(o.who,'fall');else if(o.heavy&&o.dmg>0)hit(o.who,'heavy')};
const pop0=pop;pop=function(txt,id,...a){if(txt==='詠唱中斷')hit(id,'brk');return pop0(txt,id,...a)};
const clear=id=>{HU.delete(id);const e=box(id);if(e)e.classList.remove('down');
 if(id==='me'){if(!swAct&&!wkOn){$('swing').hidden=true;$('heroSvg').style.visibility=''}}else if(!CPA.has(id)&&!cwOn)compStop(id);else{const v=e&&e.querySelector('.cswing');if(v)v._f=null}};
const ids=()=>S&&A?['me',...squad().map(c=>c.id)]:[];
function tick(now){for(const id of[...HU.keys()])if(!can(id)||!box(id))HU.delete(id);
 for(const id of ids()){if(!can(id))continue;const dn=isDown(id)&&!(bgV>8);let h=HU.get(id);
  if(dn&&(!h||h.k!=='fall')){h={k:'fall',t:now-1e3};HU.set(id,h)}   // 讀檔進來時已經倒下：直接躺著
  if(!h)continue;const e=(now-h.t)/1000,q=SEQ[h.k],i=q.find(z=>e<z[1]);
  if(!i||h.k==='fall'&&!dn&&e>.1){clear(id);continue}
  const c=chr(id),o=src(key(c)),f=o.fr&&o.fr[RMQ.matches&&h.k==='fall'?3:i[0]];if(!f)continue;
  box(id).classList.toggle('down',h.k==='fall');if(id==='me')heroFrame(f,o.Href);else{const v=box(id).querySelector('.cswing');if(v&&v.hidden)v._f=null;compDraw(c,f,o.Href)}}}
frame(tick,()=>S&&A&&seen('scene')&&(HU.size>0||ids().some(id=>can(id)&&isDown(id))));
// 進戰鬥前先把圖備好，第一次挨打才來得及播
let pre='';frame(()=>{pre=ids().map(id=>key(chr(id))).join();for(const id of ids())if(can(id))src(key(chr(id)))},()=>S&&A&&seen('scene')&&A.ph==='fight'&&pre!==ids().map(id=>key(chr(id))).join())}
