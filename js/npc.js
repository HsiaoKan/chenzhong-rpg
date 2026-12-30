/* ---------- 城鎮 NPC ----------
 在城裡時站在戰鬥畫面右側，點一下打開對應的功能，面板上方會出現半身像和一句話。只管畫面，不影響遊戲計算。
 城鎮NPC/NPC.webp：4 欄 × 2 排，上排站姿、下排打招呼；頭像.webp：4 欄。三座城共用同一組人。 */
const TNPC={stor:{i:0,n:'倉庫管理員',t:'倉庫',p:'stor',s:()=>[`帳上記著 ${Object.keys(S.stor).length} 種東西，一件都沒少。`,'東西放我這兒，三座城都領得到。','鑰匙我隨身帶著，您儘管放心。','慢慢挑，帳我來記。']},
 shop:{i:1,n:'市集老闆',t:'市集',p:'shop',s:()=>['來來來，今天的藥水剛到貨！','出門前先補個貨，總比在野外後悔好。','用不到的特產都拿來，我照價收！',...(wt()>der().cap*.7?['看你背得這麼重，賣一點給我吧？']:[])]},
 smith:{i:2,n:'鍛造師',t:'鍛造坊',p:'smith',s:()=>['要敲哪一件？拿來我看看。','+4 以內包在我身上，再上去就看運氣了。','好鐵不怕火，好劍不怕敲。',...(own('stone')>0?[`你身上有 ${own('stone')} 顆淬火石，要不要動手？`]:[])]},
 merc:{i:3,n:'傭兵招募官',t:'傭兵會館',p:'party',s:()=>[S.party.length?`你的隊伍現在有 ${S.party.length+1} 個人，還要再添人手嗎？`:'一個人闖太危險了，找個伴吧。','契約寫得很清楚：戰利品全歸你。','我這裡只介紹信得過的人。']}};
let npcIn=null,npcHi={},npcT=0;
const npcSay=k=>{const N=TNPC[k],L=N.s();let j=F(Math.random()*L.length);if(L[j]===N.l)j=(j+1)%L.length;return N.l=L[j]};
// 每次重畫畫面時呼叫：進出城才增減，平常只換姿勢
function npcSync(){const sc=$('scene'),box=$('npcs'),on=inCity()&&A.ph!=='travel';
 if(npcIn!==on){npcIn=on;sc.classList.toggle('city',on);box.hidden=!on;if(on&&!box.firstChild)box.innerHTML=Object.entries(TNPC).map(([k,N])=>`<button type="button" class="npc" data-a="npc" data-k="${k}" aria-label="${N.n}：打開${N.t}" style="--i:${N.i}"><b>${N.t}</b><i aria-hidden="true"></i></button>`).join('')}
 if(!on)return;const now=performance.now(),sup=S.running&&A.ph==='town'&&!A.fromDead;   // 掛機回城補給時，市集和倉庫的人會招呼
 for(const e of box.children){const k=e.dataset.k;e.classList.toggle('hi',(npcHi[k]||0)>now||sup&&(k==='shop'||k==='stor'))}}
function npcOpen(k){const N=TNPC[k];if(!N||!inCity())return;npcHi[k]=performance.now()+1600;npcSync();clearTimeout(npcT);npcT=setTimeout(()=>{if(!S||!inCity())return;if(k==='merc'&&!S.mcs.length)mcList='hire';openP(N.p);npcTalk(k)},170)}
// 面板上方的半身像與台詞：在城裡打開倉庫、市集、鍛造坊時也會出現
function npcTalk(k){const e=$('npcSay');const N=TNPC[k];if(!N||!inCity()){e.hidden=true;return}
 e.innerHTML=`<i style="--i:${N.i}" aria-hidden="true"></i><p><b>${N.n}</b>${esc(npcSay(k))}</p>`;e.hidden=false}
