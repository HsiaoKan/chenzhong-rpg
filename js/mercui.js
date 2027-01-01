/* ---------- 傭兵的介面 ----------
 傭兵選單只管名冊、雇用和經驗分配；單一傭兵的屬性、裝備、技能、行動方針和主角共用同一個選單，
 最上面的 whoBar 切換看誰，外面包 asMerc 換成傭兵的資料。 */
let mcH={cls:'sw',g:'f',route:'tank',lv:0,name:'',au:true};
// 預設名字：隨機挑一個沒用過的；au 表示玩家還沒自己取名，換性別時跟著換
const mcPick=()=>{const L=mcNames(mcH.g).filter(n=>n!==mcH.name);mcH.name=L.length?L[F(Math.random()*L.length)]:'傭兵';mcH.au=true};
const mcDefNm=()=>{if(!mcH.name||mcH.au&&!mcNames(mcH.g).includes(mcH.name))mcPick()};
// 雇用表單打字時：名字只記下來；等級只更新費用和派系那兩塊，輸入框不重畫
function mhIn(t,live){if(t.dataset.mh==='name'){const v=t.value.trim().slice(0,8);mcH.name=v;if(v)mcH.au=false;else if(!live)mcPick();return}
 const v=F(+t.value);if(live&&!(v>=1))return;const lv=clamp(v||1,1,S.blv);if(lv===mcH.lv)return;mcH.lv=lv;$('mhRt').innerHTML=mhRtHTML(lv);$('mhFee').innerHTML=mhFeeHTML(lv)}
const setWho=id=>{WHO=id==='_merc'?'_merc':id&&mcById(id)?id:'';pendFor(WHO&&WHO!=='_merc'?WHO:null);eqMsg=''};
function whoBar(p){if(p!=='char'&&!S.mcs.length)return'';if(WHO!=='_merc')whoC();const n=x=>x?`<b class="cnt">${x}</b>`:'';
 const todo=c=>c?p==='skill'?mcSkp(c):p==='char'?mcAdvOK(c)?'!':(mcPts(c)+mcSkp(c)):0:p==='skill'?S.skp:p==='char'?advOK()?'!':(S.pts+S.skp):0;
 const one=(c,id,t,sub)=>`<button type="button" class="chip" data-a="who" data-k="${id}" aria-pressed="${WHO===id}">${t} <small>${sub}</small>${n(todo(c))}</button>`;
 const mercBtn=p==='char'&&!ONLINE?`<button type="button" class="chip" data-a="who" data-k="_merc" aria-pressed="${WHO==='_merc'}">傭兵名冊 <small>${S.mcs.length}/${MC_MAX}</small>${S.mcs.some(mcTodo)?n('!'):''}</button>`:'';
 return`<div class="whob" role="group" aria-label="選擇主角或傭兵">${one(null,'',esc(S.name),'主角')}${S.mcs.map(c=>one(c,c.id,esc(c.name),`${CLS[c.cls].n}${S.party.includes(c)?'':dspIn(c)?'・派':'・待'}`)).join('')}${mercBtn}</div>`}
// 畫面上正在看某位傭兵時，讀寫都換成他的資料
const inMc=f=>{const c=mcView();return c?asMerc(c,f):f()};
// 這些按鈕在傭兵畫面裡按下時，作用在傭兵身上
const MC_ACT=new Set(['stat','statOK','statUndo','statDec','statAuto','au','rstArm','rstNo','rstGo','eqsel','skinc','skdec','skUndo','skAuto','skOK','sktab','equip','eqauto','uneq','advance','respec','gender','hair','helm','useit','hpord']);
// 暫配的點數屬於誰：換人看時清掉，避免把主角的暫配加到傭兵身上
const pendFor=id=>{if(pendId!==id){PEND={};SPEND={};rstArm='';auSel=null;pendId=id}};
const mseg=(a,cur,opts,k)=>`<span class="seg wrapt" role="group">${opts.map(([v,t])=>`<button type="button" class="keep" data-a="${a}"${k?` data-k="${k}"`:''} data-m="${v}" aria-pressed="${cur===v}">${t}</button>`).join('')}</span>`;
function mcPanel(){const n=S.mcs.length,tabs=[['mine',`我的傭兵 <small>${n} / ${MC_MAX}</small>`],['dsp',`派遣${dspAll().length?` <small>${dspAll().length} 隊</small>`:''}`],['hire','雇用']],T=mcList;
 return`<div class="ctabs" role="tablist">${tabs.map(([k,t])=>`<button class="chip" role="tab" data-a="mctab" data-m="${k}" aria-pressed="${T===k}" aria-selected="${T===k}">${t}</button>`).join('')}</div>`+(T==='hire'?mcHireHTML():T==='dsp'?dspHTML():mcMine())}
function mcMine(){const sl=mcSlots(),act=mcActive(),nx=MC_SLOT.find(v=>S.blv<v&&!S.reb);
 if(!S.mcs.length)return`<p class="sub">還沒有傭兵。花銀鐘幣雇來的傭兵會跟著你一起戰鬥、一起升級，屬性、技能、裝備和打法都由你決定，掉落物全部歸你。</p>${S.blv<MC_SLOT[0]?`<p class="sub">主角到 Lv ${MC_SLOT[0]} 就能雇用第一位（現在 Lv ${S.blv}）。</p>`:`<div class="row">${B('mctab','去雇用','data-m="hire"',false,'btn pri')}</div>`}`;
 let h=`<p class="sub">出戰 <b>${act.length} / ${sl}</b>${nx?`・Lv ${nx} 再多一個名額`:''}${der().mcCap?`・出戰傭兵分擔負重 <b>+${der().mcCap.toLocaleString()}</b>`:''}。掉落物全部歸主角；喝的藥水從主角的行囊拿。主角轉生時，名冊上的傭兵會一起轉生。</p>`;
 if(act.length){const ord=formOrder(),slN=['1 號位（前鋒）','2 號位','3 號位','4 號位','5 號位（後排）'];
  h+=`<section class="scard wide"><h3><span aria-hidden="true">⚔</span>隊伍陣型（1～5 號位）</h3><p class="sub">由前至後排列，包含主角與出戰傭兵（Lv 60 起最多 5 人滿編）。越靠前越容易接敵與承擔仇恨，後排受軟保護（高壓群怪時仍有風險）；站位本身不附加額外攻防數值。</p>`
   +ord.map((x,i)=>{const id=aid(x),me=x===S,rl=x.adv?x.route:LOOT_ROLE[x.cls],th=der(chOf(x)).threat;
    return`<div class="row"><b class="aun">${i+1}</b>${clsBadge(x.cls,x)}<div class="g"><b>${esc(x.name)}</b>${me?' <span class="pill tl">主角</span>':''} ${rolePill(rl)}<br><small>${slN[i]||`第 ${i+1} 號位`}・Lv ${x.blv||x.lv} ${me?cn():mcCn(x)}・仇恨倍率 ×${th.toFixed(1)}</small></div><span class="crow">${B('formmv','↑',`data-k="${id}" data-m="-1" aria-label="往前移"`,i<1,'btn sm sb')}${B('formmv','↓',`data-k="${id}" data-m="1" aria-label="往後移"`,i>=ord.length-1,'btn sm sb')}</span></div>`}).join('')+'</section>'}
 h+=S.mcs.map(c=>{const on=act.includes(c),hi=c.blv>S.blv,d=on?der(c):null,pt=[mcPts(c)?`屬性 ${c.pts} 點`:'',mcSkp(c)?`技能 ${c.skp} 點`:''].filter(Boolean).join('、');
  return`<div class="mcc${on?'':' off'}"><div class="mct">${clsBadge(c.cls,c)}<div class="g"><input class="bnm" data-mcn="${c.id}" maxlength="8" value="${esc(c.name)}" aria-label="傭兵的名字，可以修改"> ${rolePill(c.adv?c.route:LOOT_ROLE[c.cls])}<br><small>Lv ${c.blv}・${mcCn(c)}・職業 Lv ${c.jlv}</small></div>
   <small class="sub">${on?c.dead?`<span class="warnt">倒地・${Math.ceil(c.rt)} 秒</span>`:`HP ${R(c.hp)} / ${d.maxhp}`:dspIn(c)?`派遣中・${MAPS[dspOf(c).map].n}`:hi?`等主角到 Lv ${c.blv}`:c.on?'名額已滿':'待命'}</small></div>
   ${mcAdvOK(c)?'<small class="warnt">✦ 可以轉職了</small>':pt?`<small class="warnt">還沒分配：${pt}</small>`:''}
   <div class="crow">${[['char','屬性・裝備'],['skill','技能'],['set','行動方針']].map(([p,t])=>B('mcopen',t,`data-k="${c.id}" data-m="${p}"`,false,'btn sm pri')).join('')}</div>
   <div class="crow">${dspIn(c)?B('mctab','看派遣','data-m="dsp"'):B('mcon',c.on?'改為待命':'改為出戰',`data-k="${c.id}"`)}${mcArm===c.id?B('mcfire','確定解雇',`data-k="${c.id}"`,false,'btn pri')+B('mcarm','取消')+'<small class="sub">借給他的裝備全部歸還，雇用費不退。</small>':B('mcarm','解雇',`data-k="${c.id}"`)}</div></div>`}).join('');
 if(n1(act)){const g=mcSpread(),ea=mcEach();h+=`<h3>經驗分配</h3><div class="srow"><span>${mseg('mcexp',S.mcx,[['even','均分'],['each','各自取得']])}</span></div>
  ${g>MC_GAP&&S.mcx!=='each'?`<p class="warnt">▲ 隊伍等級差了 ${g} 級，超過 ${MC_GAP} 級不能均分，現在照各自取得計算。</p>`:''}
  <p class="sub">${ea?'依貢獻分一份經驗：造成的傷害佔六成、承受的傷害兩成、治療兩成。':`每多一位隊員，總經驗 +100%，再由全隊平分，所以帶人不會少拿。等級差超過 ${MC_GAP} 級就不能均分。`}</p>`}
 h+=`<p class="sub">隊友越多，怪物血量越高：低等每人約 +10%，Lv 34 起約 +72% 以上，打倒後的經驗和掉落也會跟著變多；攻擊也會跟著人數變高；Lv 34 起還會多 25% 命中、出手快三成。傭兵的等級不會超過主角，倒下約 ${MC_RT} 秒後歸隊，不扣經驗。試煉塔是個人挑戰，傭兵不參加。</p>`;
 return h}
const n1=a=>a.length>0;
const mhRtHTML=lv=>{const H=mcH,qs=[...new Set([S.blv,S.blv-5,S.blv-10,S.blv-20].filter(v=>v>=1))];
 return`${qs.length>1?`<div class="crow">${qs.map(v=>`<button type="button" class="chip" data-a="mchire" data-k="lv" data-m="${v}" aria-pressed="${lv===v}">Lv ${v}</button>`).join('')}</div>`:''}
 ${lv>=ADV.blv?`<div class="potord"><span>派系<small>Lv ${ADV.blv} 以上已經二轉</small></span>${mseg('mchire',H.route,Object.keys(ROLE).map(r=>[r,`${ROLE[r].n}・${rName(H.cls,r)}`]),'route')}</div>`:`<p class="sub">Lv ${ADV.blv}、職業 Lv ${ADV.jlv} 時可以替他選坦克、輸出或輔助派系。</p>`}`};
const mhFeeHTML=lv=>{const bad=mcHireBad(lv);return`<div class="mcp"><span>雇用費 <b>${mcCost(lv).toLocaleString()}</b> 銀鐘幣<small>現有 ${S.zeny.toLocaleString()}</small></span>${B('mcgo','簽約雇用','',!!bad,'btn pri')}</div>${bad?`<p class="warnt">▲ ${bad}。</p>`:''}`};
function mcHireHTML(){const H=mcH,lv=clamp(H.lv||S.blv,1,S.blv);mcDefNm();
 return`<p class="sub">等級越高越貴，只收一次費用，之後不用付薪水。${S.reb?`主角轉生過 ${S.reb} 次，新傭兵也有同樣的加成。`:''}簽約後會直接打開「角色」裡他的屬性，屬性點和技能點都由你自己分配。</p>
 <div class="srow"><label for="mhNm">名字<small>之後也能改</small></label><span class="mhn"><input class="bnm" id="mhNm" data-mh="name" maxlength="8" autocomplete="off" value="${esc(H.name)}">${B('mcname','換一個')}</span></div>
 <div class="srow"><span>職業</span>${mseg('mchire',H.cls,Object.entries(CLS).map(([k,c])=>[k,c.n]),'cls')}</div>
 <div class="srow"><span>性別</span>${mseg('mchire',H.g,Object.entries(SEX).map(([k,t])=>[k,t+'性']),'g')}</div>
 <div class="srow"><label for="mhLv">等級<small>1 到 ${S.blv}，不能比主角高</small></label><input class="num" type="number" inputmode="numeric" id="mhLv" data-mh="lv" min="1" max="${S.blv}" value="${lv}"></div>
 <div id="mhRt">${mhRtHTML(lv)}</div><div id="mhFee">${mhFeeHTML(lv)}</div>`}
// 「角色」選單換成傭兵時的內容；技能與行動方針直接用各自的選單
const mcHead=c=>`<p class="sub mch">${S.reb?`轉生 ${S.reb}・`:''}Lv ${c.blv}・${mcCn(c)}・職業 Lv ${c.jlv}　${S.blv<=c.blv?'等級已經追上主角':`經驗 ${pc(c.bexp,bNext(c.blv))}%`}　${S.party.includes(c)?'出戰中':dspIn(c)?'派遣中':'待命'}</p>`;
function mcChar(c){const ok=mcAdvOK(c),tabs=[['stat','屬性'],['eq','裝備'],['skill','技能'],['look','外觀'],...(c.adv?[]:[['adv','轉職']])],T=tabs.some(t=>t[0]===charTab)?charTab:'stat';
 const h=ctabs('ctab',T,tabs.map(([k,n])=>[k,n,k==='stat'?mcPts(c):k==='skill'?mcSkp(c):k==='adv'&&ok?'!':0]))+mcHead(c);
 return h+asMerc(c,()=>T==='skill'?PANELS.skillOf():T==='look'?lookHTML():T==='eq'?'<p class="sub">給他的裝備從你的行囊拿，取下或解雇時會還給你。沒給的部位，他會穿自己的基本裝備，跟著等級換新。</p>'+eqPanel():T==='adv'?advHTML():statHTML()+mcRst())}
// 重置屬性與技能：主角和傭兵共用（傭兵隨時可以，主角要在城市裡）
function mcRst(){const city=!!S.mc||inCity(),fs=stFee(),fk=skFee(),one=(k,t,sub,f)=>`<div class="row"><div class="g"><b>${t}</b><br><small>${f?`${sub}・${feeT(f)}`:/免費/.test(sub)?sub:sub+'・免費'}</small></div>${rstArm===k?B('rstGo','確定重置',`data-k="${k}"`,!city||S.zeny<f,'btn pri')+B('rstNo','取消'):B('rstArm',t,`data-k="${k}"`,!city||S.zeny<f)}</div>`;
 const au=[S.set.agStat!=='off'?'屬性':'',S.set.agSkill!=='off'?'技能':''].filter(Boolean).join('和');
 return`<h3>重置</h3>${city?'':'<p class="sub">主角要在城市裡才能重置。</p>'}${au?`<p class="sub">現在會自動分配${au}點；想自己配，先到「行動方針」的自動成長改成「不自動」。</p>`:''}`+one('st','重置屬性',S.blv>=45&&!fs?'退回全部屬性點・這次免費':'退回全部屬性點',fs)+one('sk','重置技能',S.blv>=45&&!fk?'退回全部技能點・這次免費':'退回全部技能點',fk)}
// 行動方針裡只有傭兵才有的一塊：打哪一隻（站位統一在「傭兵 → 隊伍陣型」排列）
const mcPlan=c=>`<section class="scard"><h3><span aria-hidden="true">⚔</span>打法</h3>
  <div class="potord"><span>打哪一隻<small>${c.tg==='side'?'主角目標旁邊 2 格內還有怪時，先打旁邊的。主角自己就能一擊清掉時選這個，比較不會搶到同一隻':'集中火力，適合打血多的怪、菁英和首領'}</small></span>${mseg('mcset',c.tg,Object.entries(MC_TG),'tg')}</div>
  <p class="sub">隊伍的 1～5 號位站位順序（含主角），請在「傭兵」頁面的「隊伍陣型」統一調整。</p></section>`;
// 傭兵名冊的按鈕
function mcAct(a,k,m,el){if(a.startsWith('dsp')&&dspAct(a,k))return true;switch(a){
 case'who':setWho(k);break;
 case'mctab':mcList=m==='hire'||m==='dsp'?m:'mine';if(m==='dsp')DD=null;break;
 case'mcopen':{const c=k?mcById(k):null;if(k&&!c)break;setWho(k);mcArm='';if(m==='set'){openP('set');$('db').scrollTop=0;break}
  const hasAdv=c?mcAdvOK(c):advOK(),hasPts=c?mcPts(c):S.pts,hasSkp=c?mcSkp(c):S.skp;
  charTab=m==='skill'?'skill':m==='eq'?'eq':hasAdv?'adv':!hasPts&&hasSkp?'skill':'stat';skTab='base';openP('char');$('db').scrollTop=0;break}
 case'mcon':mcToggle(k);break;
 case'mcexp':S.mcx=m==='each'?'each':'even';break;
 case'mcarm':mcArm=k||'';break;
 case'mcfire':if(mcArm===k){if(WHO===k)setWho('');mcArm='';mcFire(k)}break;
 case'mcset':{const c=mcView();if(c&&k==='tg'&&MC_TG[m])c.tg=m;break}
 case'formmv':formMove(k,+m);break;
 case'mchire':if(k==='lv')mcH.lv=clamp(+m||1,1,S.blv);else if(k==='cls'&&CLS[m]||k==='g'&&SEX[m]||k==='route'&&ROLE[m])mcH[k]=m;break;
 case'mcgo':{const c=mcHire(mcH.cls,mcH.g,mcH.route,mcH.lv||S.blv,mcH.name);if(c){mcH.name='';mcH.au=true;mcList='mine';mcArm='';setWho(c.id);charTab='stat';skTab='base';openP('char');$('db').scrollTop=0}break}
 case'mcname':mcPick();break;
 default:return false}
 return true}
