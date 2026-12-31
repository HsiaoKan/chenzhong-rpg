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
 if(!sk.aoe||!fxDen())return;
 bigP('glow',{z:-1,col,at:{...last},delay:wait,dur:.34/s,r:c?.55:.8});bigP('shock',{z:-1,col,at:{...last},delay:wait,dur:.55/s,r:c?.7:1.05});
 if(!c)bigShake('s',wait*1000,1500)}
// 旁邊被波及的魔物：標準和簡潔只閃一下同屬性的小型命中光，華麗才各放一份完整特效
const SPK={火:'boom',水:'shatter',暗:'shpin'};
function bigSplash(e){const a=aoeNow,d=fxDen();if(!a||performance.now()-a.t>30||!fxOn()||!PKV.has(e.uid)||a.n>=(d?4:2))return;
 const w=SKFX[a.sid]||{},i=++a.n,full=d===2,A=full&&w.a,k=full?w.a||w.i2||w.i||'hit':SPK[(SK[a.sid]||{}).el]||'hit';
 fxAdd({k,type:A?'a':'i',delay:Math.max(0,a.wait-(A?(FXS[k][2]?.5:.16)/a.s:0))+i*.07/a.s,dur:(A?FXS[k][2]?1.1:.6:.4)/a.s,tg:e.uid,uid:e.uid,last:pkPos(e.uid),sc:full?w.a?.72:.8:d?.5:.38,fa:full?1:.6})}

// ── 大招：一招一張 技能特效/大招0N.webp，11～12 格寬圖。第 7 格是最大的一格，對準打中的那一刻 ──
// ULTS：技能 → [圖號,[[x,y,寬,高,地面到上緣],…]]（切圖時量好的）
const ULTS={ragnarok:[1,[[159,0,194,245,240],[534,0,470,245,240],[1036,0,486,245,240],[14,245,485,260,256],[522,245,490,260,256],[1032,245,493,260,256],[10,505,750,266,254],[776,505,750,266,254],[11,771,369,253,233],[396,771,363,253,233],[776,771,362,253,233],[1168,771,341,253,233]]],supernova:[2,[[112,0,301,251,247],[575,0,369,251,247],[1039,0,486,251,247],[15,251,484,250,246],[521,251,497,250,246],[1033,251,493,250,246],[10,501,754,265,254],[776,501,750,265,254],[10,766,371,258,239],[394,766,369,258,239],[778,766,359,258,239],[1160,766,350,258,239]]],tempest:[3,[[53,0,398,255,238],[559,0,422,255,238],[1033,0,488,255,238],[14,255,479,248,237],[521,255,494,248,237],[1033,255,496,248,237],[8,503,752,272,258],[776,503,753,272,258],[8,775,369,249,226],[392,775,368,249,226],[776,775,368,249,226],[1160,775,362,249,226]]],finale:[4,[[38,0,440,249,239],[537,0,450,249,239],[1049,0,467,249,239],[17,249,491,252,243],[523,249,492,252,243],[1032,249,494,252,243],[11,501,754,258,253],[779,501,749,258,253],[12,759,496,265,244],[524,759,486,265,244],[1040,759,478,265,244]]],victory:[5,[[58,0,397,245,237],[530,0,479,245,237],[1035,0,489,245,237],[12,245,486,256,244],[522,245,489,256,244],[1032,245,496,256,244],[7,501,764,262,250],[783,501,745,262,250],[10,763,491,261,235],[524,763,485,261,235],[1036,763,483,261,235]]],miracle:[6,[[118,0,285,251,243],[533,0,468,251,243],[1037,0,483,251,243],[12,251,487,250,241],[520,251,493,250,241],[1030,251,494,250,241],[14,501,750,258,253],[779,501,746,258,253],[13,759,487,265,242],[526,759,483,265,242],[1043,759,467,265,242]]],devotion:[7,[[132,0,258,249,237],[542,0,454,249,237],[1034,0,490,249,237],[13,249,489,252,238],[524,249,489,252,238],[1034,249,490,252,238],[12,501,746,264,251],[779,501,745,264,251],[12,765,362,259,233],[395,765,362,259,233],[779,765,362,259,233],[1163,765,360,259,233]]],aegis:[8,[[98,0,303,246,243],[557,0,426,246,243],[1040,0,483,246,243],[15,246,487,246,246],[523,246,489,246,246],[1031,246,497,246,246],[5,492,752,271,263],[772,492,755,271,263],[5,763,376,261,238],[391,763,370,261,238],[777,763,364,261,238],[1162,763,357,261,238]]],decoyGuard:[9,[[92,0,339,253,243],[531,0,478,253,243],[1045,0,474,253,243],[7,253,480,242,237],[521,253,491,242,237],[1034,253,494,242,237],[8,495,751,268,257],[777,495,751,268,257],[8,763,366,261,235],[393,763,366,261,235],[777,763,366,261,235],[1162,763,366,261,235]]]};
const ULT_COL={ragnarok:'#ff5a45',supernova:'#b58cff',tempest:'#5ce0b8',finale:'#ffc65a',victory:'#ffd873',miracle:'#ffeec2',devotion:'#ffe08a',aegis:'#7fb8ff',decoyGuard:'#a876e0'};
// wait：幾秒後打中；last：魔物的位置，沒有就是套在隊伍身上；sub：同伴放的，小一點、不壓暗
function fxUlt(id,wait,s,last,sub){const P=fxPos(),W=P.W,H=P.H,foe=!!last,big=S.speed<=2&&!sub,col=ULT_COL[id];
 if(FX.some(o=>o.type==='u'&&o.id===id))return;   // 同一招還在播就不重疊
 const pre=Math.max(.32/s,Math.min(wait,.62/s)),delay=Math.max(0,wait-pre),hit=delay+pre;let x;
 if(foe)x=last.x*.75+W*.125;
 else{const xs=['hero',...squad().filter(c=>!c.dead).map(c=>c.id)].map(k=>{const e=k==='hero'?$('heroSvg'):cpEl(k)&&cpEl(k).querySelector('.cpic');if(!e)return P.hero.x;const r=e.getBoundingClientRect();return r.left-$('scene').getBoundingClientRect().left+r.width/2});x=(Math.min(...xs)+Math.max(...xs))/2*.8+W*.1}
 if(big)bigDim(delay,(pre+.75/s),id==='ragnarok');
 fxAdd({type:'u',id,delay,pre,dur:pre+.95/s,x,feet:(foe?last.feet:P.hero.feet)+H*.045,sc:(sub?.78:1)*[.85,1,1][fxDen()],fa:sub?.6:1});fxImg('u'+ULTS[id][0]);
 bigP('shock',{z:-1,col,at:{x,feet:foe?last.feet:P.hero.feet,y:H*.6},delay:hit,dur:.7/s,r:sub?1.1:1.9});
 if(foe&&!sub){bigP('blaze',{at:{...last},delay:hit,dur:.32/s,col,a:.32});bigShake('m',delay*1000+pre*600);bigShake('l',hit*1000)}else if(!sub)bigShake('s',hit*1000)}
const ULT_W=[1.5,1.4,1,1,1,1];   // 打中之後每格停留的比例：最大的兩格停久一點
function ultDraw(x,o,t,P,A){const [n,F0]=ULTS[o.id],I=fxImg('u'+n);if(!I.ok)return;let f,q;
 if(t<o.pre){const u=t/o.pre*6;f=Math.min(5,F(u));q=u-f}
 else{const L=F0.length-6,W=ULT_W.slice(0,L),sum=W.reduce((a,b)=>a+b,0);let u=(t-o.pre)/(o.dur-o.pre)*sum;f=0;while(f<L-1&&u>=W[f]){u-=W[f];f++}q=u/W[f];f+=6}
 const k=P.H*1.1/256*o.sc,put=(i,a)=>{const r=F0[i];if(!r||a<=0)return;x.globalAlpha=a*A;x.drawImage(I.im,r[0],r[1],r[2],r[3],o.x-r[2]*k/2,o.feet-r[4]*k,r[2]*k,r[3]*k)};
 const b=q>.55?(q-.55)/.45:0,last=f===F0.length-1;put(f,last?1-q:1-b*.55);if(b&&!last)put(f+1,b*.75);x.globalAlpha=1}
function bigUlt(sid,wait,s,col,last,sub){aoeNow=null;fxUlt(sid,wait,s,last,sub)}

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
const BOSS_BIG=[[/雷/,'bolt','#8fd8ff'],[/鐘|歌|號令/,'bell','#ffe08a'],[/星|稜晶/,'starfall','#ffd873'],[/霜|凍|冰/,'icecage','#9fe6ff'],[/風|颶/,'blizz','#a8f0dc'],[/砲/,'boom','#ff9a4a'],[/酸|孢子|毒/,'smoke','#b6e08a'],[/光|審判/,'penance','#fff0a0'],[/跳水|潮|漩渦|水/,'blizz','#6cc8ff'],[/熔|炎|焰|灼|吐息/,'meteor','#ff7a3d'],[/粉碎|重擊|震|根|巨鉗/,'quake','#e0a855']];
const BOSS_EL={火:'meteor',水:'icecage',風:'bolt',地:'quake',聖:'penance',暗:'gravity',無:'quake'};
const bossK=o=>{const h=BOSS_BIG.find(q=>q[0].test(o.name||''));return h?h[1]:BOSS_EL[o.el]||'quake'};
function bigBoss(o,col,s){if(!bigOn())return false;const P=fxPos(),H=P.H,hit=BOSS_BIG.find(q=>q[0].test(o.name||'')),k=hit?hit[1]:BOSS_EL[o.el]||'quake',c=hit?hit[2]:col,ground=H-14,one=o.kind==='smash'||o.kind==='snipe'||o.kind==='crush';
 const pos=id=>{const e=!id||id==='hero'||id==='me'?$('heroSvg'):cpEl(id)&&cpEl(id).querySelector('.cpic');if(!e)return null;const r=e.getBoundingClientRect(),q=$('scene').getBoundingClientRect();return{x:r.left-q.left+r.width/2,y:r.top-q.top+r.height/2,feet:r.bottom-q.top}};
 const put=(a,t,sc)=>fxAdd({k:o.kind==='crush'?'quake':k,type:'a',delay:t/s,dur:(FXS[o.kind==='crush'?'quake':k][2]?1.05:.6)/s,at:a,sc});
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
 if(!/ally/.test(cls||''))parts.forEach((p,i)=>setTimeout(()=>{if(ok())pop(p,'mon',(cls||'')+' part',(i%2?1:-1)*(20+(i>>1)*17),6-(i>>1)*9)},i*gap));
 setTimeout(()=>{if(ok())pop(v.toLocaleString(),'mon',(cls||'')+' tot',0,-12)},n*gap+40)}
