/* ---------- 腳底影子 ----------
 主角、傭兵、魔物、城鎮 NPC 腳下的柔和影子，讓人看得出踩在地面上。只管畫面，不影響遊戲計算。
 獨立檔案：樣式和程式都在這裡，不改其他檔案。拿掉 index.html 裡載入這個檔的那一行就能關掉。
 影子用 ::after（主角低血量的紅圈用的是 ::before）；魔物的影子寬度照圖上的身體寬度，浮空的魔物小一點、淡一點。 */
{const st=document.createElement('style');st.textContent=`
:is(.scene .hero,.scene .comp,.scene .mon,.scene .npc)::after{content:"";position:absolute;z-index:-1;left:50%;bottom:var(--sb,-3px);width:var(--sw,80px);height:calc(var(--sw,80px)*.2);translate:-50% 0;border-radius:50%;pointer-events:none;opacity:var(--so,1);
 background:radial-gradient(closest-side,rgba(24,16,10,.68),rgba(24,16,10,.46) 48%,transparent)}
.scene .npc::after{--sw:98%;height:auto;aspect-ratio:5;--sb:-4px}
:is(.hero,.comp).warp::after{animation:shwarp var(--wd,1s) ease-in-out both}
@keyframes shwarp{0%,100%{opacity:1}34%,60%{opacity:0}}
@media(prefers-reduced-motion:reduce){:is(.hero,.comp).warp::after{animation:none}}`;
document.head.append(st);
// 畫布在畫面上的寬度是 257px，對應 MCW；同一隻只算一次
const K=257/MCW,seenId=new WeakMap();
const fit=(el,vm)=>{const T=MON[vm.id],key=vm.id+vm.kind;if(seenId.get(el)===key)return;
 const f=monCel(vm,'idle',0,0);if(!f)return;if(MON_LAY[T.n])seenId.set(el,key);   // 圖還沒載好就先不記，載好再算
 const hov=monHov(T),w=clamp(f.w*K*(hov?.55:.86),40,175);el.style.setProperty('--sw',w.toFixed(0)+'px');el.style.setProperty('--sb',(4-w*.1).toFixed(1)+'px');el.style.setProperty('--so',hov?.55:1)};
const paint0=monPaint,corpse0=corpseDraw;
monPaint=function(x,vm,...a){const el=x.canvas.closest('.mon');if(el)fit(el,vm);return paint0(x,vm,...a)};
// 倒下時影子跟著身體一起淡掉
corpseDraw=function(x,c,p,t){fit(c.el,c.vm);c.el.style.setProperty('--so',(clamp((1-p)/.4,0,1)*(monHov(c.T)?.7:1)).toFixed(2));return corpse0(x,c,p,t)}}
