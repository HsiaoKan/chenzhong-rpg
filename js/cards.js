/* ---------- 魔物卡插圖 ----------
 魔物卡插圖/卡圖1～6.webp：每張放 4～5 座獵場，兩欄排列，一座獵場 1440×960（左邊首領 720×960，右邊 2×2 是四種一般魔物，各 360×480）。
 魔物卡插圖/縮圖.webp：135 張卡的小圖，15 欄 × 9 排，每格 120×160，順序就是 CARD_PK 的獵場順序（每座獵場先首領、再四種一般魔物）。
 補上新獵場的插圖時：重做那座獵場所在的卡圖和縮圖，再把獵場代號加進 CARD_ART；還沒有插圖的獵場會改放魔物立繪。 */
const CARD_PK=[['meadow','forest','mine','ash','dewfield'],
 ['cellar','windmill','lakeside','abbey'],
 ['beach','dunes','canyon','cliffs','volcano'],
 ['wreck','ruins','coral','lighthouse'],
 ['marsh','storm','dusk','starbloom','riftfire'],
 ['crypt','crystal','frostpeak','nest']];
const CARD_ART=new Set('meadow forest mine ash dewfield cellar windmill lakeside abbey beach dunes canyon cliffs volcano wreck ruins coral lighthouse marsh storm dusk starbloom riftfire crypt crystal frostpeak nest'.split(' '));
const CSC={weapon:'#8f4436',shield:'#566779',head:'#8a6420',armor:'#4a4b30',legs:'#735031',acc:'#6f4a78'};   // 六個部位的卡片顏色
const CARD_CELL=[[0,0,720,960],[720,0,360,480],[1080,0,360,480],[720,480,360,480],[1080,480,360,480]];
let CPOS=null;
function cardPos(id){if(!CPOS){CPOS={};let i=0;CARD_PK.forEach((ms,p)=>ms.forEach((m,j)=>{const M=MAPS[m];if(!M){i+=5;return}[M.boss,...M.m].forEach((x,n)=>{CPOS[x]={m,p,j,n,i:i++,h:Math.ceil(ms.length/2)*960}})}))}return CPOS[id]}
const cardSeen=id=>S&&S.cards&&S.cards[id]?'own':S&&S.codex&&S.codex[id]?'dim':'back';   // 拿到過、打過但還沒拿到、還沒遇過
// 只有圖的部分，填滿外框；big 用大圖，載入前先墊縮圖
function cardPic(id,big,box=40){const c=cardPos(id);
 if(!c||!CARD_ART.has(c.m))return`<span class="cpic no">${monPic(MON[id],MON[id].boss?'boss':'normal',box)}</span>`;
 const pc=v=>+(v*100).toFixed(4)+'%',tn=`url('魔物卡插圖/縮圖.webp') ${pc(c.i%15/14)} ${pc(F(c.i/15)/8)}/1500% 900%`;
 if(!big)return`<span class="cpic" style="background:${tn}"></span>`;
 const[x0,y0,w,h]=CARD_CELL[c.n],x=x0+c.j%2*1440,y=y0+F(c.j/2)*960;
 return`<span class="cpic" style="background:url('魔物卡插圖/卡圖${c.p+1}.webp') ${pc(x/(2880-w))} ${pc(y/(c.h-h))}/${pc(2880/w)} ${pc(c.h/h)},${tn}"></span>`}
const cardIcon=(id,sz)=>`<span class="iti crd" style="width:${sz}px;height:${sz}px" aria-hidden="true"><span class="cth" style="--c:${CSC[CARD_SLOT[id]]}">${cardPic(id,0,sz*.62)}</span></span>`;
// 可以點開大圖的小卡片
function cardBtn(id,w,st=cardSeen(id)){const n=MON[id].n;
 if(st==='back')return`<span class="cth back" style="width:${w}px" title="還沒遇過"><i>？</i></span>`;
 return`<button type="button" class="cth ${st}" data-card="${id}" style="--c:${CSC[CARD_SLOT[id]]};width:${w}px" aria-label="看${n}卡片的大圖${st==='dim'?'（還沒拿到）':''}">${cardPic(id,0,w*.8)}</button>`}
function cardFace(id,st=cardSeen(id)){const T=MON[id],sl=CARD_SLOT[id];
 if(st==='back')return`<div class="mcd back"><div class="mca"><i>？</i></div><div class="mcn"><b>？？？</b><small>還沒遇過</small></div><p>打倒過這種魔物，就看得到牠的卡片。</p></div>`;
 return`<div class="mcd ${st}${T.boss?' boss':''}" style="--c:${CSC[sl]}"><div class="mca">${cardPic(id,1,200)}</div><div class="mcn"><b>${T.n}</b><small>${T.boss?'首領・':''}${CSN[sl]}</small></div><p>${fxText(CARD_FX[id])}</p></div>`}
// 大圖視窗：左右可以翻同一座獵場的五張
let CDV=null,cdvF=null;
const cdvEl=document.createElement('div');cdvEl.className='ov';cdvEl.id='cdv';cdvEl.hidden=true;document.body.append(cdvEl);
const cardList=id=>{const c=cardPos(id);return c?[...MAPS[c.m].m,MAPS[c.m].boss]:[id]};
function drawCard(){const id=CDV,L=cardList(id),i=L.indexOf(id),c=cardPos(id),st=cardSeen(id),n=own('c_'+id),T=MON[id],md=(T.d||[]).find(x=>x[0]==='c_'+id);
 cdvEl.innerHTML=`<div class="cdb" role="dialog" aria-modal="true" aria-label="魔物卡片">${cardFace(id,st)}
  <div class="cdi"><span>${c?MAPS[c.m].n:''}　${i+1} / ${L.length}</span><span>${st==='own'?n?`持有 ${n.toLocaleString()} 張`:'拿到過':st==='dim'?'還沒拿到':''}${md&&st!=='back'?`・基本掉率 ${+(md[1]*100).toFixed(3)}%`:''}</span></div>
  <div class="cda"><button type="button" class="btn" data-cdv="-1" ${i<=0?'disabled':''} aria-label="上一張">‹</button><button type="button" class="btn pri" data-cdv="0">關閉</button><button type="button" class="btn" data-cdv="1" ${i>=L.length-1?'disabled':''} aria-label="下一張">›</button></div></div>`}
function openCard(id){if(!S||!MON[id])return;if(!CDV)cdvF=document.activeElement;CDV=id;drawCard();cdvEl.hidden=false;$('ov').inert=true;cdvEl.querySelector('[data-cdv="0"]').focus({preventScroll:true})}
function closeCard(){if(!CDV)return;const id=CDV;CDV=null;cdvEl.hidden=true;cdvEl.textContent='';$('ov').inert=false;
 const e=cdvF&&cdvF.isConnected?cdvF:$('db').querySelector(`[data-card="${id}"]`);cdvF=null;if(e)e.focus({preventScroll:true})}
function stepCard(d){const L=cardList(CDV),k=L[L.indexOf(CDV)+d];if(!k)return;CDV=k;drawCard();(cdvEl.querySelector(`[data-cdv="${d}"]:not([disabled])`)||cdvEl.querySelector('[data-cdv="0"]')).focus({preventScroll:true})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-card]');if(b){e.stopPropagation();openCard(b.dataset.card);return}
 if(!CDV||!cdvEl.contains(e.target))return;const v=e.target.closest('[data-cdv]');if(v){const d=+v.dataset.cdv;d?stepCard(d):closeCard()}else if(e.target===cdvEl)closeCard()},true);
document.addEventListener('keydown',e=>{if(!CDV)return;if(e.key==='Escape'){e.stopImmediatePropagation();closeCard()}else if(e.key==='ArrowLeft')stepCard(-1);else if(e.key==='ArrowRight')stepCard(1);
 else if(e.key==='Tab'){const f=[...cdvEl.querySelectorAll('button:not([disabled])')],i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()}},true);
