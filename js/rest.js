/* ---------- 坐下休息的動態 ----------
 1. 呼吸：坐姿圖的上半身緩緩起伏，腰以下（腿、石頭）不動；每個人的節奏錯開。直接用現有的坐姿圖，新造型和時裝不必另外畫。
 2. 營火：在野外坐下時，隊伍前方生一堆火（第一次坐下才載入圖檔）；城裡不出現。
 3. 回復感：每次自然回復（2 秒一次）飄出光點和實際回復的 HP／SP。
 只管畫面，不影響遊戲計算，也不需要伺服器。看不到畫面時不畫；省電模式減半；系統設定「減少動態效果」時維持靜止。
 獨立檔案：樣式和程式都在這裡。拿掉 index.html 裡載入這個檔的那一行就能關掉。 */
{const st=document.createElement('style');st.textContent=`
.rfire{position:absolute;bottom:-1px;width:180px;height:150px;margin-left:-90px;z-index:1;pointer-events:none;opacity:0;transition:opacity .6s;transform-origin:50% 100%}
.rfire.on{opacity:1}.scene.big .rfire{scale:var(--k,1)}
.rgn{position:absolute;left:50%;width:max-content;translate:-50% 0;z-index:8;pointer-events:none;text-align:center;font-size:calc(13px/var(--k,1));line-height:1.3;font-weight:600;text-shadow:0 1px 0 #000,0 0 3px #000;animation:rgnup 1.6s ease-out both}
.scene.big .rgn{font-size:calc(15px/var(--k,1))}
.rgn b{display:block;font-weight:600}.rgn .h{color:#a9f5bd}.rgn .s{color:#a8d8ff}
.rgn i{position:absolute;top:var(--y);left:var(--x);width:4px;height:4px;border-radius:50%;background:var(--c);box-shadow:0 0 5px 1px var(--c);opacity:0;animation:rgnd 1.4s ease-out var(--d) both}
@keyframes rgnup{0%{opacity:0;transform:translateY(8px)}20%,60%{opacity:.92}100%{opacity:0;transform:translateY(-14px)}}
@keyframes rgnd{0%{opacity:0;transform:none}30%{opacity:.9}100%{opacity:0;transform:translateY(-34px)}}
body.eco .rgn i{display:none}`;document.head.append(st);
const AMP=4.6,STEP=24,TAU=Math.PI*2;   // 起伏幅度（坐姿圖 330×440 的像素）、一次呼吸分幾階
const calm=()=>RMQ.matches,live=()=>!!(S&&A)&&seen('scene')&&heroSits();
const team=()=>[[S,$('hero')],...squad().map(c=>[c,cpEl(c.id)])].filter(x=>x[1]);
const down=c=>c===S?!!A.hd||S.hp<=0:!!c.dead;
/* 呼吸 */
const geo={};
const geoOf=(k)=>{if(geo[k])return geo[k];let top=60,chin=130,feet=414;
 if(k.includes('@')){const{L}=lookParse(k),f=L&&L.pose[1];if(f){const r=Math.abs(f[9]),y=f[18]?f[18][1]:0;top=(f[7]+y-r*1.5)/2;chin=(f[7]+y+r)/2;feet=(f[5]+y)/2}}
 return geo[k]={top,chin:Math.round(chin),hip:Math.round(chin+(feet-chin)*.36),feet}}
const breathe=(cv,ph)=>{const k=cv.dataset.k,o=POSE_C[k];if(!o||!o.c||cv._k!==k)return;
 const lv=Math.round((.5-.5*Math.cos(ph*TAU))*STEP);if(cv._br===lv)return;cv._br=lv;
 const g=geoOf(k),d=lv/STEP*AMP,W=cv.width,x=cv.getContext('2d'),n=g.hip-g.chin,sh=y=>{const t=(y-g.chin)/n;return d*(1-t*t*(3-2*t))};
 x.clearRect(0,0,W,g.hip);x.drawImage(o.c,0,0,W,g.chin-d,0,d,W,g.chin-d);
 x.clearRect(0,g.chin,W,n);
 for(let y=g.chin;y<g.hip;y+=6){const h=Math.min(6,g.hip-y),a=y-sh(y),b=y+h-sh(y+h);x.drawImage(o.c,0,a,W,b-a,0,y,W,h)}}
/* 營火 */
let fire=null,fx=null,sparks=[];
// 技能特效/營火循環.webp：4 欄 × 2 排共 8 格，每格 240×304，柴堆底部貼齊格子底；火光和火星由程式畫
const FW=240,FH=304,FN=8,FPS=8,FS=.27,fimg=new Image();   // FS：圖上 1 像素＝畫面幾像素
const drawFire=(t,dt)=>{const x=fx,n=(a,b)=>Math.sin(t*a+b),fl=1+.07*n(7.3,0)+.05*n(12.7,1.4);x.setTransform(2,0,0,2,0,0);x.clearRect(0,0,180,150);
 const cx=90,by=134;x.save();x.translate(cx,by);x.scale(1,.24);let g=x.createRadialGradient(0,0,4,0,0,86);g.addColorStop(0,`rgba(255,176,84,${(.55*fl).toFixed(3)})`);g.addColorStop(1,'rgba(255,140,60,0)');x.fillStyle=g;x.fillRect(-90,-90,180,180);x.restore();
 g=x.createRadialGradient(cx,by-30,4,cx,by-30,70);g.addColorStop(0,`rgba(255,170,80,${(.3*fl).toFixed(3)})`);g.addColorStop(1,'rgba(255,140,60,0)');x.fillStyle=g;x.fillRect(0,40,180,110);
 if(fimg.naturalWidth){const i=Math.floor(t*FPS)%FN;x.drawImage(fimg,i%4*FW,(i>>2)*FH,FW,FH,cx-FW*FS/2,by+11-FH*FS,FW*FS,FH*FS)}
 if(dt>0){if(sparks.length<7&&Math.random()<dt*3)sparks.push({x:cx+rnd(-7,7),y:by-30,v:rnd(16,30),p:rnd(0,6),t:0,l:rnd(1.2,2.4)});
  for(const s of sparks){s.t+=dt;s.y-=s.v*dt;s.x+=Math.sin(s.p+s.t*4)*9*dt}sparks=sparks.filter(s=>s.t<s.l)}
 for(const s of sparks){x.globalAlpha=1-s.t/s.l;x.fillStyle='#ffc466';x.beginPath();x.arc(s.x,s.y,1.3,0,7);x.fill()}x.globalAlpha=1}
const fireSync=(on)=>{if(!on){if(fire)fire.classList.remove('on');return}
 if(!fire){fire=document.createElement('canvas');fire.className='rfire';fire.width=360;fire.height=300;fire.setAttribute('aria-hidden','true');$('scene').append(fire);fx=fire.getContext('2d');fimg.onload=()=>drawFire(0,0);fimg.src='技能特效/營火循環.webp'}
 if(!fimg.naturalWidth)return;   // 圖載好才淡入
 fire.style.left=Math.min(scWid-34*figK,lastBase/100*scWid+72*figK).toFixed(0)+'px';fire.classList.add('on')}
/* 自己的低頻節拍：每秒 20 次（省電 10 次），沒坐下時只偶爾看一眼，讓手機休息 */
let last=0,offT=0;
const beat=()=>{let w=300;try{const on=live(),now=performance.now(),dt=Math.min(.2,(now-last)/1000);last=now;
 if(on){offT=0;fireSync(!inCity());w=calm()?300:eco()?100:50;
  if(!calm()){if(!inCity())drawFire(now/1000,dt);
   team().forEach(([c,e],i)=>{const cv=e.querySelector('canvas.pose.sit');if(cv)breathe(cv,down(c)?0:now/1000/(3.6+i*.23)+i*.37)})}}
 else if(fire&&(!S||!A||!heroSits())){fireSync(false);if(offT<.7){offT+=dt;w=100;if(!calm())drawFire(now/1000,dt)}}
 }catch(e){console.error(e)}setTimeout(beat,document.hidden?1000:w)}
beat();
/* 回復 */
// 手機畫面窄、隊友站得近：只有主角顯示數字，隊友只飄光點
const gain=(c,box,h,s)=>{const num=c===S||scWid>700;const cv=box.querySelector('canvas.pose.sit');if(!cv)return;const g=geoOf(cv.dataset.k),e=document.createElement('div'),old=box.querySelector('.rgn');if(old)old.remove();
 e.className='rgn';e.setAttribute('aria-hidden','true');e.style.bottom=((440-g.top)*92/PW-24).toFixed(0)+'px';
 e.innerHTML=(num&&h?`<b class="h">HP +${h.toLocaleString()}</b>`:'')+(num&&s?`<b class="s">SP +${s.toLocaleString()}</b>`:'')+(calm()?'':[0,1,2,3,4].map(i=>`<i style="--x:${R(rnd(0,96))}%;--y:${R(rnd(45,95))}px;--d:${(i*.1).toFixed(1)}s;--c:${h&&(!s||i%2)?'#a9f5bd':'#a8d8ff'}"></i>`).join(''));
 box.append(e);setTimeout(()=>e.remove(),1650)}
const regen0=regen;regen=function(dt){
 if(Q||!A||A.regT+dt<2||S.speed>5||!live())return regen0(dt);
 const L=team().filter(([c])=>!down(c)).map(([c,e])=>[c,e,c.hp,c.sp]);regen0(dt);
 for(const[c,e,h,s]of L){const a=R(c.hp-h),b=R(c.sp-s);if(a>0||b>0)gain(c,e,Math.max(0,a),Math.max(0,b))}}}
