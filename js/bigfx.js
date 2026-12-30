/* ---------- 大型戰鬥演出 ----------
 範圍技能（每隻被波及的怪都有反應）、大絕、瞬移、首領大招、連段傷害數字。
 只管畫面，不影響戰鬥計算；離線與模擬時不會執行。沿用「技能特效」的圖，其餘用程式畫。
 省電模式只留命中特效；3 倍速以上不播大絕暗場；關閉特效或系統設定「減少動態效果」時全部不播。 */
const bigOn=()=>fxOn()&&!eco()&&S.speed<=3;
// 不用圖的部分：z 小於 0 的先畫，墊在其他特效下面
const bigGlow=(x,cx,cy,r,col,a)=>{const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'#fffbe8');g.addColorStop(.25,col);g.addColorStop(1,'transparent');x.globalAlpha=a;x.fillStyle=g;x.fillRect(cx-r,cy-r,r*2,r*2)};
const BIGP={
 // 整片閃光
blaze(x,o,p,P,t){const c=t||{x:P.W/2,y:P.H*.6},r=P.W*.75,g=x.createRadialGradient(c.x,c.y,0,c.x,c.y,r);g.addColorStop(0,'#fffef4');g.addColorStop(.35,o.col);g.addColorStop(1,'transparent');x.globalAlpha=(o.a||.8)*(1-p)*(1-p);x.fillStyle=g;x.fillRect(0,0,P.W,P.H)},
 // 貼著地面往外擴的衝擊波，帶一圈飛散的碎屑
 shock(x,o,p,P,t){const e=1-(1-p)*(1-p),r=P.H*(o.r||.9)*(.12+.88*e),k=.24;x.lineCap='round';
  for(const[m,w,c,a]of[[1,.07,o.col,.9],[.8,.03,'#fff6d8',.75]]){x.globalAlpha=(1-p)*a;x.strokeStyle=c;x.lineWidth=Math.max(1,P.H*w*(1-p));x.beginPath();x.ellipse(t.x,t.feet,r*m,r*m*k,0,0,7);x.stroke()}
  x.fillStyle=o.col;for(let i=0;i<12;i++){const s=(i*37%11)/11,an=i/12*6.283+s,d=r*(.55+.5*s),up=Math.sin(Math.min(1,p*1.25)*Math.PI)*P.H*(.08+.2*s),z=(1-p)*P.H*(.012+.014*s);x.globalAlpha=(1-p)*.9;x.fillRect(t.x+Math.cos(an)*d-z,t.feet+Math.sin(an)*d*k-up-z,z*2,z*2)}},
 // 爆心的光暈
 glow(x,o,p,P,t){x.globalCompositeOperation='lighter';bigGlow(x,t.x,t.y,P.H*(o.r||.6)*(.5+.5*p),o.col,(1-p)*(o.a||.8))},
 // 橫越半個畫面的斬痕
 cut(x,o,p,P,t){const L=P.H*1.15,q=Math.min(1,p*2.6),f=p<.38?1:1-(p-.38)/.62;x.save();x.translate(t.x,t.y);x.rotate(o.rot);x.globalCompositeOperation='lighter';
  for(const[w,c,a]of[[.16,o.col,.55],[.05,'#fff',.95]]){x.globalAlpha=f*a;x.fillStyle=c;const h=P.H*w*(.35+.65*f);x.beginPath();x.moveTo(-L,0);x.quadraticCurveTo(-L+L*q,-h,-L+2*L*q,0);x.quadraticCurveTo(-L+L*q,h,-L,0);x.fill()}x.restore()},
 // 瞬移光柱：out 由下往上收成一線，in 由天而降再散開
 column(x,o,p,P,t){const w0=P.H*.24*(o.k2||1),q=o.out?1-p:Math.min(1,p*3.5),f=o.out?Math.min(1,p*4):p<.3?1:1-(p-.3)/.7,w=Math.max(1.5,w0*(o.out?q:.35+.65*q*f)),y0=o.out?-4:P.H*(q-1),h=(t.feet||P.H)-y0+4;
  x.globalCompositeOperation='lighter';const g=x.createLinearGradient(t.x-w,0,t.x+w,0);g.addColorStop(0,'transparent');g.addColorStop(.3,o.col);g.addColorStop(.5,'#fffdf0');g.addColorStop(.7,o.col);g.addColorStop(1,'transparent');
  x.globalAlpha=f*(o.a||.95);x.fillStyle=g;x.fillRect(t.x-w,y0,w*2,h);
  x.fillStyle='#fffbe0';for(let i=0;i<16;i++){const s=(i*29%17)/17,u=o.out?(p*1.3+s)%1:1-(p*1.1+s)%1,z=P.H*(.008+.012*s);x.globalAlpha=f*Math.sin(u*Math.PI);x.beginPath();x.arc(t.x+Math.sin(i*2.4+p*7)*w0*(.5+.7*s),(t.feet||P.H)-u*P.H*.8,z,0,7);x.fill()}},
 // 腳下的光環（瞬移、鐘聲）：n 圈依序往外擴
 halo(x,o,p,P,t){const n=o.n||3;x.lineWidth=Math.max(1.5,P.H*.018);x.strokeStyle=o.col;for(let i=0;i<n;i++){const q=clamp(p*(1+n*.22)-i*.22,0,1);if(!q||q>=1)continue;const r=P.H*(o.r||.55)*q;x.globalAlpha=(1-q)*.95;x.beginPath();x.ellipse(t.x,t.feet,r,r*(o.flat||.26),0,0,7);x.stroke()}}};
function bigDraw(x,o,p,P,t){const f=BIGP[o.type];if(!f)return false;const T=o.at||t;if(!T&&o.type!=='blaze')return true;x.save();f(x,o,p,P,T);x.restore();return true}
// 暗場：只壓暗背景，角色、魔物和特效維持原本亮度
let dimT=0,dimE=0;
function bigDim(delay,dur,red){clearTimeout(dimT);dimT=setTimeout(()=>{const b=$('scBg');if(!b)return;b.classList.remove('dimd','dimr');void b.offsetWidth;b.style.setProperty('--dd',dur+'s');b.classList.add(red?'dimr':'dimd');clearTimeout(dimE);dimE=setTimeout(()=>b.classList.remove('dimd','dimr'),dur*1000)},delay*1000)}
const bigP=(type,o)=>fxAdd({proc:1,big:1,type,...o});
// 震動有間隔，常放的範圍技能不會讓畫面一直晃
let bigShkT=0;const bigShake=(lv,ms,gap=0)=>{const now=performance.now();if(now+ms-bigShkT<gap)return;bigShkT=now+ms;setTimeout(()=>scShake(lv),ms)};

// ── 範圍技能 ──
// strike 先發生，緊接著同一瞬間送出每隻被波及的 splash：記住這一招，好讓旁邊的怪也播
let aoeNow=null;
const isUlt=id=>!!(SK[id]&&SK[id].job&&SKFX[id]);
function bigStrike(sid,ok,c,last,imp){aoeNow=null;const sk=SK[sid];if(!ok||!sk||!last||!fxOn())return;
 const wait=Math.max(0,(imp-performance.now())/1000),s=animSpd(),col=FX_ELC[sk.el]||'#ffd98a';
 if(sk.aoe||sk.aoeDeb)aoeNow={sid,t:performance.now(),wait,s,n:0,col,sub:!!c};
 if(!bigOn())return;
 if(isUlt(sid))return bigUlt(sid,wait,s,col,last,!!c);
 if(!sk.aoe)return;
 bigP('glow',{z:-1,col,at:{...last},delay:wait,dur:.34/s,r:c?.55:.8});bigP('shock',{z:-1,col,at:{...last},delay:wait,dur:.55/s,r:c?.7:1.05});
 if(!c)bigShake('s',wait*1000,1500)}
function bigSplash(e){const a=aoeNow;if(!a||performance.now()-a.t>30||!fxOn()||!PKV.has(e.uid)||a.n>=4)return;
 const w=SKFX[a.sid]||{},k=w.a||w.i2||w.i||'hit',i=++a.n;
 fxAdd({k,type:w.a?'a':'i',delay:Math.max(0,a.wait-(w.a?.16/a.s:0))+i*.07/a.s,dur:(w.a?.6:.4)/a.s,tg:e.uid,uid:e.uid,last:pkPos(e.uid),sc:w.a?.72:.8})}

// ── 大絕：暗場 → 多波落下 → 收尾爆發 ──
function bigUlt(sid,wait,s,col,last,sub){const P=fxPos(),H=P.H,W=P.W,feet=H-16,n0=Math.max(0,wait-.28/s),big=S.speed<=2&&!sub;
 if(big)bigDim(n0,1.55/s,sid==='ragnarok');
 const drop=(k,dx,t,sc,type='a')=>{const X=clamp(last.x+dx*H,H*.2,W-H*.2);fxAdd({k,type,delay:wait+t/s,dur:.62/s,at:{x:X,y:last.y,feet:last.feet+(Math.abs(dx)>.01?((dx*97|0)%3)*H*.02:0)},sc})};
 if(sid==='supernova'){const L=[[-.75,0,1],[.55,.07,1.05],[-.25,.15,1.15],[1.05,.2,.95],[.2,.28,1.2],[-1.05,.33,.9],[.8,.38,1.1]];for(const[a,b,c]of sub?L.slice(0,3):L)drop('starfall',a,b,c*(sub?.8:1));
  drop('meteor',0,.36,sub?1.1:1.75);bigP('blaze',{at:{...last},delay:wait+.52/s,dur:.4/s,col:'#c79bff',a:sub?.25:.6});for(const[t,c]of[[.52,'#b58cff'],[.62,'#ffe08a']])bigP('shock',{z:-1,col:c,at:{...last},delay:wait+t/s,dur:.75/s,r:sub?1.1:2.1})}
 else if(sid==='tempest'||sid==='finale'){const L=[-1.1,.7,-.5,1.25,.1,-.85,.45,1.0,-.2];(sub?L.slice(0,4):L).forEach((a,i)=>drop('rain',a,i*.055,(1.05+(i%3)*.13)*(sub?.8:1)));
  if(sid==='tempest')drop('blizz',0,.3,sub?1:1.45);bigP('blaze',{at:{...last},delay:wait+.45/s,dur:.36/s,col,a:sub?.2:.42});bigP('shock',{z:-1,col,at:{...last},delay:wait+.42/s,dur:.7/s,r:sub?1:1.9})}
 else{[[-.62,0],[.7,.1],[-.08,.22]].forEach(([r,t],i)=>{bigP('cut',{col:'#ff4a3a',rot:r,at:{...last},delay:wait+t/s,dur:.5/s});fxAdd({k:'bloodcut',type:'i',delay:wait+t/s,dur:.42/s,at:{...last},sc:sub?1.1:1.5+i*.25})});
  bigP('blaze',{at:{...last},delay:wait+.22/s,dur:.34/s,col:'#ff5a45',a:sub?.2:.5});bigP('shock',{z:-1,col:'#ff5a45',at:{...last},delay:wait+.24/s,dur:.6/s,r:1.4})}
 if(!sub){bigShake('m',wait*1000);bigShake('l',(wait+(sid==='ragnarok'?.22:.46)/s)*1000)}}

// ── 瞬移：旅人聖牌是金色的風，法師的餘音是紫色鐘波。先收成光柱消失、閃白換景，再從光柱裡現身 ──
let warpTm=0;
function warpFx(kind){if(Q||S.speed>5||!seen('scene')||RMQ.matches)return;const s=animSpd(),echo=kind==='echo',col=echo?'#b48cff':'#ffd873';
 const els=[$('hero'),...squad().filter(c=>!c.dead).map(c=>cpEl(c.id))].filter(Boolean),ids=['hero',...squad().filter(c=>!c.dead).map(c=>c.id)];
 const sc=$('scene').getBoundingClientRect(),at=el=>{const h=el.id==='hero'?$('heroSvg'):el.querySelector('.cpic');const r=(h||el).getBoundingClientRect();return{x:r.left-sc.left+r.width/2,y:r.top-sc.top+r.height/2,feet:r.bottom-sc.top-2}};
 for(const el of els){el.classList.remove('warp','ghost');void el.offsetWidth;el.style.setProperty('--wd',(1.05/s)+'s');el.classList.add('warp')}
 clearTimeout(warpTm);warpTm=setTimeout(()=>els.forEach(e=>e.classList.remove('warp')),1150/s);
 setTimeout(()=>{bgOff+=($('scene').clientWidth||400)*.8;bgDirty=true;frWake()},430/s);
 if(!fxOn())return;const lite=!bigOn();
 els.forEach((el,i)=>{const a=at(el),k2=i?.5:els.length>1?.8:1,al=i?.42:.9;   // 同伴的光柱細一點、淡一點，免得手機上疊成一片白
  bigP('column',{out:1,col,at:a,dur:.42/s,k2,a:al});if(!lite&&!i)bigP('halo',{z:-1,col,at:a,dur:.5/s,r:echo?.8:.5});
  bigP('column',{col,at:a,delay:.46/s,dur:.62/s,k2,a:al});bigP('halo',{z:-1,col,at:a,delay:.5/s,dur:.75/s,n:i?1:echo?4:3,r:i?.4:echo?1.3:.8});if(!lite&&!i)bigP('shock',{z:-1,col,at:a,delay:.5/s,dur:.5/s,r:.6*k2})});
 bigP('blaze',{at:at(els[0]),col:echo?'#e6d8ff':'#fff3cf',delay:.34/s,dur:.42/s,a:lite?.35:.85});
 if(echo){const a=at(els[0]);fxAdd({k:'bell',type:'a',delay:.42/s,dur:.8/s,at:a,sc:1.15})}}

// ── 首領大招：依招式名稱與屬性選圖，打在隊伍身上 ──
const BOSS_BIG=[[/雷/,'bolt','#8fd8ff'],[/鐘|歌|號令/,'bell','#ffe08a'],[/星|稜晶/,'starfall','#ffd873'],[/霜|凍|冰/,'icecage','#9fe6ff'],[/風|颶/,'blizz','#a8f0dc'],[/砲/,'boom','#ff9a4a'],[/酸|孢子|毒/,'smoke','#b6e08a'],[/光|審判/,'holyray','#fff0a0'],[/跳水|潮|漩渦|水/,'blizz','#6cc8ff'],[/熔|炎|焰|灼|吐息/,'meteor','#ff7a3d'],[/粉碎|重擊|震|根|巨鉗/,'quake','#e0a855']];
const BOSS_EL={火:'meteor',水:'icecage',風:'bolt',地:'quake',聖:'holyray',暗:'gravity',無:'quake'};
const bossK=o=>{const h=BOSS_BIG.find(q=>q[0].test(o.name||''));return h?h[1]:BOSS_EL[o.el]||'quake'};
function bigBoss(o,col,s){if(!bigOn())return false;const P=fxPos(),H=P.H,hit=BOSS_BIG.find(q=>q[0].test(o.name||'')),k=hit?hit[1]:BOSS_EL[o.el]||'quake',c=hit?hit[2]:col,ground=H-14,one=o.kind==='smash'||o.kind==='snipe'||o.kind==='crush';
 const pos=id=>{const e=!id||id==='hero'||id==='me'?$('heroSvg'):cpEl(id)&&cpEl(id).querySelector('.cpic');if(!e)return null;const r=e.getBoundingClientRect(),q=$('scene').getBoundingClientRect();return{x:r.left-q.left+r.width/2,y:r.top-q.top+r.height/2,feet:r.bottom-q.top}};
 const put=(a,t,sc)=>fxAdd({k:o.kind==='crush'?'quake':k,type:'a',delay:t/s,dur:.6/s,at:a,sc});
 if(one){const a=pos(o.tgt)||P.hero;bigDim(0,.85/s,o.rage);put(a,.04,o.kind==='crush'?1.35:1.2);bigP('glow',{z:-1,col:c,at:a,delay:.12/s,dur:.4/s,r:.9});bigP('shock',{z:-1,col:c,at:a,delay:.14/s,dur:.6/s,r:1.3});return true}
 // 全場：先打中間，再往兩側散開；連打的招式多落一輪
 const team=['hero',...squad().filter(x=>!x.dead).map(x=>x.id)].map(pos).filter(Boolean),xs=team.map(a=>a.x),lo=Math.min(...xs)-H*.3,hi=Math.max(...xs)+H*.75,n=innerWidth<=700?4:6,rounds=Math.min(3,o.hits||1);
 bigDim(0,(1.05+.2*rounds)/s,o.rage);
 for(let r=0;r<rounds;r++)for(let i=0;i<n;i++){const u=(i*.618+r*.31)%1;put({x:clamp(lo+(hi-lo)*u,H*.15,P.W),y:H*.6,feet:ground-((i*7)%3)*H*.05},r*.2+i*.055,.95+((i*5)%4)*.14)}
 for(let r=0;r<rounds;r++){bigP('blaze',{at:{x:(lo+hi)/2,y:H*.6},col:c,delay:(.1+r*.2)/s,dur:.34/s,a:.4});bigP('shock',{z:-1,col:c,at:{x:(lo+hi)/2,y:H*.6,feet:ground},delay:(.14+r*.2)/s,dur:.7/s,r:1.8})}
 return true}

// ── 連段傷害：每一段往兩側散開、快速消失，最後跳出合計 ──
function popSpray(v,cls,h){const n=Math.min(h,8),parts=[];let rem=v;for(let i=0;i<n;i++){if(i===n-1){parts.push(Math.max(1,rem));break}const avg=rem/(n-i),p=Math.max(1,Math.min(rem-(n-1-i),R(avg*rnd(.92,1.08))));parts.push(p);rem-=p}
 const gap=Math.min(75,R(440/n)),ok=()=>!Q&&S.speed<=5&&seen('scene');
 parts.forEach((p,i)=>setTimeout(()=>{if(ok())pop(p,'mon',(cls||'')+' part',(i%2?1:-1)*(20+(i>>1)*17),6-(i>>1)*9)},i*gap));
 setTimeout(()=>{if(ok())pop(v.toLocaleString(),'mon',(cls||'')+' tot',0,-12)},n*gap+40)}
