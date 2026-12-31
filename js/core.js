/* ---------- 計算 → 畫面 的唯一出口 ----------
   data、world、region、gear、craft、endgame、party、build、auto、core、state 負責計算；戰鬥過程不直接碰畫面，
   發生了什麼事就用 emit('事件',…) 說出來，由畫面端（view.js、ui.js）登記在 SHOW 裡的函式決定怎麼呈現。
   沒有畫面的環境（伺服器、測試）SHOW 是空的，emit 什麼都不做。離線推算（Q）時也不送，只有 refresh 例外。 */
const SHOW={};
function emit(k,...a){if(Q&&k!=='refresh')return;const f=SHOW[k];if(f)f(...a)}
/* ---------- 狀態 ---------- */
let S=null,A=null,Q=null,P=null,L=[],SL=[],filter='all',draft={name:'',cls:'sw',g:'f'},resetArm=false,impArm=false,hireSel={cls:'sw',route:'tank',g:'f'};
const newSt=()=>({time:0,kills:0,elite:0,boss:0,b:0,j:0,deaths:0,dmg:0,pdmg:0,ct:0,rares:[],who:{},combo:0});
// 技能使用統計：[施展次數, 造成傷害, 回復量]（只記主角）
// 每個人的戰鬥統計（S.st.who，鍵是 aid）：t 戰鬥秒數、tk 承受傷害、dn 倒下、k 最後一擊、ht／ms／cr 命中／落空／會心；sk 各來源 [次數, 傷害, 回復, 其中波及]
// 來源除了技能，還有 atk 普攻、splash 元素濺射、ctr 反擊、refl 反彈、life 吸血、guard 氣勢回復、pot 藥水
const newWho=()=>({t:0,tk:0,dn:0,k:0,ht:0,ms:0,cr:0,sk:{}});
const whoSt=x=>{const id=aid(x),W=S.st.who||(S.st.who={});return W[id]||(W[id]={n:x.name,c:x.cls,...newWho()})};
const skSt=(x,id,c=0,dm=0,hl=0,sp=0)=>{const k=whoSt(x).sk,e=k[id]||(k[id]=[0,0,0,0]);e[0]+=c;e[1]+=dm;e[2]+=hl;e[3]+=sp};
const jMax=(adv=S.adv,reb=S.reb||0)=>adv?70:50, jNext=(lv,adv=S.adv,reb=S.reb||0)=>{const t=adv?EXP_J2:EXP_J1;return t[clamp(lv,1,t.length)-1]};
const rName=(cls,route)=>CLS[cls].routes[route].n;
const cn=()=>S.adv?rName(S.cls,S.route):CLS[S.cls].n;
const skOK=(sk,ch)=>sk.c===ch.cls&&(!sk.adv||(ch.adv&&sk.r===ch.route));

// 隊伍
const aid=x=>x===S?'me':x.id;
const alive=x=>x===S?S.hp>0:!x.dead;
const allies=()=>[S,...squad()];
const living=()=>allies().filter(alive);
const byId=id=>id==='me'?S:S.party.find(c=>c.id===id);
const who=x=>x===S?'你':x.name;
const pre=x=>x===S?'':`［${x.name}］`;
// 訊息欄：手記式敘述，主詞一律用角色名字，技能用「」，數值放句尾
const nmOf=x=>x===S?S.name:x.name,ATKV={sw:'揮劍砍向',mg:'以法杖敲擊',ar:'一箭射向'};
const cat=x=>x===S?'battle':'party';
function rt(x){const k=aid(x);return A.rt[k]||(A.rt[k]={cast:null,act:0,cd:{},absorb:0})}
const CC={};
function autoStats(cls,route,blv,adv=S.adv){
 const b={...CLS[cls].stats};let pts=12+(adv?10:0);for(let l=2;l<=blv;l++)pts+=3+F(l/5);
 const pr=statPlan(cls,route,adv);let g=1;while(g){g=0;for(const k of pr){const c=sCost(b[k]);if(b[k]<99&&pts>=c){pts-=c;b[k]++;g=1}}}
 return b;
}
function compEq(cls,blv,route){const W={sw:route==='tank'?['sw1','sw2','swb','sw4','sw5','sw6']:['sw1','sw2','sw3','sw4','swg4','swg5'],mg:['st1','st2','st3','st4','st5','st6'],ar:['bw1','bw2','bw3','bw4','bw8','bw9']},rh=bestOf(W[cls],blv);
 return{rh,lh:cls==='sw'&&!two(rh)?bestOf(['sh1','sh2','sh3','sh4','sh5','sh6','sh8'],blv):null,head:bestOf(['hd1','hd2','hd3','hd6','hd8','hd9'],blv),body:bestOf(['ar1','ar2','ar3','ar6','ar7','ar8','ar10'],blv),legs:bestOf(['lg1','lg2','lg3','lg6','lg8','lg9'],blv),foot:bestOf(['ft1','ft2','ft3','ft6','ft7','ft9'],blv),acc1:null,acc2:null}}
function autoSkills(cls,route,adv=S.adv,jlv=S.jlv){
 const o={[CLS[cls].first]:1},ch={cls,adv,route,jlv,skills:o};
 let left=(adv?49:0)+Math.max(0,jlv-1);
 while(left>0){const k=skNextPick(ch,null);if(!k)break;o[k]=(o[k]||0)+1;left--}
 return o;
}
function compChar(c){
 const key=`${c.cls}|${c.route}|${c.lv}|${c.adv}`;let b=CC[c.id];
 if(!b||b.key!==key){const r=c.route||DEF_ROUTE[c.cls];b=CC[c.id]={key,stats:autoStats(c.cls,r,c.lv,c.adv),eq:npcGear(c.cls,r,c.lv),skills:autoSkills(c.cls,r,c.adv,memJlv(c.lv,c.adv))}}
 return{id:c.id,cls:c.cls,route:c.route,adv:c.adv,blv:c.lv,stats:b.stats,eq:b.eq,skills:b.skills,buffs:c.buffs,comp:1};
}
const chOf=x=>x===S?S:x.mc?x:compChar(x);

function effs(ch){
 const e={},add=o=>{for(const k in o)e[k]=(e[k]||0)+o[k]};
 if(TRAIT[ch.cls])add(TRAIT[ch.cls].e);if(ch.adv&&ch.route&&RTRAIT[ch.route])add(RTRAIT[ch.route].e);
 for(const id in ch.skills){const sk=SK[id];if(sk&&sk.pas&&skOK(sk,ch))add(sk.eff(ch.skills[id]))}
 for(const id in ch.buffs){const sk=SK[id];if(sk&&sk.eff)add(sk.eff(ch.skills[id]||1))}
 for(const id in S.pbuffs){const sk=SK[id];if(sk&&sk.eff)add(sk.eff(S.pbuffs[id].lv))}
 return e;
}
// 派系平衡（獨立乘區，不再與裝備 % 傷害相加稀釋）：組隊鐵三角為核心，輸出 100%：輔助 35–45%：坦克 30–40%。
// [Lv60 以前, Lv80 以後]，中間逐級過渡；只作用於二轉後的角色（含隊友）。
const RBAL={sw:{tank:[-.22,-.26],dps:[.52,.65],sup:[-.26,-.32]},mg:{tank:[-.35,-.4],dps:[.12,.1],sup:[-.36,-.42]},ar:{tank:[-.36,-.42],dps:[.42,.44],sup:[-.38,-.44]}};
// 二轉以前的職業平衡：拉近一轉 Lv1–44 劍／法／弓的練功速度
const EBAL={sw:.06,mg:.08,ar:.02},EBAL_C={mg:.45};
// 個別派系對首領的傷害倍率（取消狂刃懲罰，讓純輸出坐穩打王主力）
const RBOSS={};
const rbossOf=ch=>ch.adv&&RBOSS[ch.cls]&&RBOSS[ch.cls][ch.route]||1;
function rbalOf(ch){if(!ch.adv)return(ch.comp&&!ch.mc&&EBAL_C[ch.cls])||EBAL[ch.cls]||0;if(!ch.route)return 0;const t=RBAL[ch.cls]&&RBAL[ch.cls][ch.route];if(!t)return 0;const r=clamp(((ch.blv||ch.lv||1)-60)/20,0,1);return R((t[0]+(t[1]-t[0])*r)*100)/100}
// 職業平衡：打獵場魔物的微調倍率（一轉期微調收斂；二轉後以 RBAL 與技能特色自然分化）
const HB={
 sw:{base:[[8,1.02],[14,.98],[20,1.02],[28,1.08],[36,1.12],[44,1.1]],tank:[[50,1],[95,1]],dps:[[50,1],[95,1]],sup:[[50,1],[95,1]]},
 mg:{base:[[8,.95],[14,.98],[20,1],[28,1],[36,1.05],[44,1.05]],tank:[[50,1],[95,1]],dps:[[50,1],[95,1]],sup:[[50,1],[95,1]]},
 ar:{base:[[8,.95],[14,1],[20,1],[28,1.1],[36,1.05],[44,.98]],tank:[[50,1],[95,1]],dps:[[50,1],[95,1]],sup:[[50,1],[95,1]]}};
const hbOf=ch=>{const t=HB[ch.cls]&&HB[ch.cls][ch.adv&&ch.route||'base'];return t?R(lvT(t)(ch.blv||ch.lv||1)*100)/100:1};
// 卡片的條件型效果：vs_體型、ve_屬性、rt_體型 收成物件
const pfx=(e,p)=>{const o={};for(const k in e)if(k.startsWith(p))o[k.slice(p.length)]=e[k];return o};
// 攻速：和 RO 一樣，攻速 A 代表攻擊間隔 (200−A)/50 秒，上限 193（每秒約 7.1 下）
const ASPD_CAP=193,ASPD_MIN=(200-ASPD_CAP)/50,aspdN=i=>200-50*i,aspdT=i=>`${(Math.round(aspdN(i)*10)/10).toFixed(1)}（每秒 ${(1/i).toFixed(1)} 下）`;
// 魔物的固定減傷與動態防禦係數（防具與 DEF 在中後期持續有感）
const MCRIT=.4,POT_CD=5;
const defK=mlv=>40+mlv*2.2;
const FLAT_K=.03,flatDef=(lv,dm)=>lv*lv*FLAT_K*dm;
const _EQC=new Map(),_DERC=new Map();
function _eqFx(EQ,tk=''){
 const mR=tk?1+TAL.ref.v*talN('ref'):1,mC=tk?1+TAL.card.v*talN('card'):1,mS=tk?1+TAL.swift.v*talN('swift'):1;
 const ek=`${EQ.rh||''}|${EQ.lh||''}|${EQ.head||''}|${EQ.body||''}|${EQ.legs||''}|${EQ.foot||''}|${EQ.acc1||''}|${EQ.acc2||''}|${tk}`;
 let c=_EQC.get(ek);if(c)return c;
 const b={str:0,agi:0,vit:0,int:0,dex:0,luk:0},e={},rs={},cb={...b},ce={};let aw=0,mw=0,def=0,flee=0,w=0,wel=null;
 for(const s in EQ){const k=EQ[s];if(!k)continue;const it=IT(k),r=rE(rf(k))*mR,G=gi(k),ba=R((it.atk||0)*G.roll),bm=R((it.matk||0)*G.roll),bd=R((it.def||0)*G.roll);
  aw+=ba+(it.slot==='weapon'?R(ba*.08*r+2*r):0);mw+=bm+(bm?R(bm*.08*r+2*r):0);
  def+=bd+(bd?R(defR(it)*r):0);flee+=it.flee||0;w+=it.w;if(it.b)for(const x in it.b)b[x]+=it.b[x];if(it.fx)effAdd(it.fx,b,e);
  for(const[cd,v]of G.aff)effAdd(affFx(cd,v),b,e);for(const cd of G.cards)effAdd(CARD_FX[cardMon(cd)],cb,ce);
  const E=G.el||it.el;if(E){if(it.slot==='weapon')wel=E;else rs[E]=(rs[E]||0)+(RES_SLOT[it.slot]||0)}}
 if(mS>1)for(const x of['aspd','cast'])if(e[x]>0)e[x]*=mS;   // 迅捷只放大裝備本身和附魔的數值，不含卡片與套裝
 for(const x in cb)b[x]+=mC>1?R(cb[x]*mC):cb[x];for(const x in ce)e[x]=(e[x]||0)+(mC>1&&ce[x]>0?ce[x]*mC:ce[x]);
 setFx(EQ,b,e);c={ek,aw,mw,def,flee,w,wel,rs,b,e};
 if(_EQC.size>600)_EQC.clear();_EQC.set(ek,c);return c}
function derClearCache(){_DERC.clear()}
function der(ch=S){
 const c=CLS[ch.cls],lv=ch.blv,am=ch.adv?1.35:1,EQ=eqOf(ch),hasReb=!ch.comp||!!ch.mc,ef=_eqFx(EQ,hasReb?talKey():'');
 const isHero=!ch.comp&&!ch.mc;
 const cbx=ch.comp?null:codexFx(),twB=ch.comp?0:(S.tw&&S.tw.best)||0,reb=hasReb?(S.reb||0):0;
 const momT=(!ch.comp||ch.mc)&&S&&A&&ch.set?momTier(comboN()):0,momId=momT?momK(ch):'';
 const flS=typeof formThr==='function'?formThr(ch):1;
 const mcCap=isHero&&S&&S.party&&!S.pt&&!(A&&A.tw)?S.party.reduce((a,m)=>a+(m.mc?R(der(m).cap*.5):0),0):0;
 let bk='';for(const k in ch.buffs)if(ch.buffs[k]>0)bk+=k+(ch.skills[k]||1)+',';
 let pk='';for(const k in S.pbuffs)if(S.pbuffs[k]&&S.pbuffs[k].t>0)pk+=k+S.pbuffs[k].lv+',';
 let ik='';if(!ch.comp&&S.ibuf)for(const k in S.ibuf)if(S.ibuf[k]>0)ik+=k+',';
 let sk='';for(const k in ch.skills){const s=SK[k];if(s&&s.pas&&ch.skills[k]>0&&skOK(s,ch))sk+=k+ch.skills[k]+','}
 let ak='';if(ch.ail){if(ch.ail.brk)ak+='b';if(ch.ail.slow)ak+='s';if(ch.ail.weak)ak+='w'}
 const st=ch.stats,dk=`${ch.cls}|${lv}|${ch.adv?ch.route||1:0}|${ch.comp?ch.mc?2:1:0}|${st.str},${st.agi},${st.vit},${st.int},${st.dex},${st.luk}|${ef.ek}|${sk}|${bk}|${pk}|${ik}|${twB}|${reb}|${momT}:${momId}|${ak}|${flS}|${mcCap}`;
 const hit=_DERC.get(dk);if(hit&&hit.cbx===cbx)return hit.o;
 const b={str:st.str+ef.b.str,agi:st.agi+ef.b.agi,vit:st.vit+ef.b.vit,int:st.int+ef.b.int,dex:st.dex+ef.b.dex,luk:st.luk+ef.b.luk};
 const e={...ef.e},e0=effs(ch);for(const k in e0)e[k]=(e[k]||0)+e0[k];
 if(!ch.comp){effAdd(cbx,b,e);ibufFx(b,e);effAdd(towerFx(),b,e)}
 if(hasReb)effAdd(rebFx(),b,e);
 const cu=hasReb&&reb?ctrUp(ch):0;if(cu&&ch.route==='tank')e.taken=(e.taken||0)+cu;else if(cu&&ch.route==='sup')e.healP=(e.healP||0)+cu;
 const gr=growT(lv),g=k=>e[k]||0,route=ch.adv?c.routes[ch.route]:null,rs=ef.rs;
 let atk=(ch.cls==='ar'?b.dex*2+F(b.dex/10)**2+F(b.str/5)+lv*2:b.str*2+F(b.str/10)**2+F(b.dex/5)+(ch.cls==='sw'?lv*2:lv))*(1+GRW.stat*gr)+ef.aw*(1+GRW.weap*gr)+g('atkF');
 atk*=1+g('atkP');
 // 攻速遞減曲線：單靠等級與高敏捷約落在 157 以下，要靠攻速詞條、卡片、套裝與氣勢才能推上 193 上限
 const asp0=(.24+1.66/(1+b.agi*GRW.agi+b.dex*GRW.agi/4))*GRW.asp**g('aspd');
 // 減傷與屬性抗性遞減曲線：基本技能即可穩健扛怪，但要逼近 75% 上限需搭配守護詞條、抗性裝備、卡片與藥水
 const tk0=g('taken'),taken=tk0>=0?Math.max(.25,1/(1+tk0*1.15)):Math.min(1.6,1-tk0);
 const resOf=el=>{const v=(rs[el]||0)+g('res'+el)+g('resAll');return clamp(v/(1+v*.45),0,.75)};
 const cap0=600+b.str*25+lv*10;
 const o={b,maxhp:Math.max(40,F(((40+lv*c.hp*am+lv*lv*c.hp2*am)*(1+b.vit*.01)+b.vit*2)*Math.max(.5,1+g('hpP')))),
  maxsp:F((20+lv*c.sp*(ch.adv?1.3:1))*(1+b.int*.01)*(1+g('spP'))),
  atk:R(atk),matk:R(((b.int*2+F(b.int/9)**2*1.35+F(b.dex*.5+b.luk*.9)+lv)*(1+GRW.mstat*gr)+ef.mw*(1+GRW.mweap*gr))*(1+g('matkP'))),def:Math.max(0,ef.def+F(b.vit/2)+g('def')),flee:(b.agi+lv+ef.flee+g('flee'))*(ch.cls==='mg'&&!(ch.adv&&ch.route==='tank')?MGK.flee:1),steady:g('steady'),coat:g('coat'),hit:b.dex+lv+g('hit'),
  aspd:Math.max(ASPD_MIN,asp0),castMul:Math.max(0,GRW.castB+(1-GRW.castB)/(1+b.dex*GRW.dex)-g('cast')*GRW.cast),
  crit:Math.min(100,b.luk*.3+g('crit')),critDmg:1.4+b.luk*.005+g('critDmg')+Math.max(0,b.luk*.3+g('crit')-100)/100,dmgMul:Math.max(.2,(1+g('dmg'))*Math.max(.2,1+rbalOf(ch)))*(ch.comp?ch.mc?mcDmg(ch.blv):compDmg(ch.blv):1),rbal:rbalOf(ch),hb:ch.comp&&!ch.mc?1:hbOf(ch),rboss:rbossOf(ch),vs:pfx(e,'vs_'),ve:pfx(e,'ve_'),rt:pfx(e,'rt_'),mMul:1+g('mdmg'),taken,
  hpReg:1+g('regen'),spReg:1+g('spReg'),life:g('life'),reflect:g('reflect'),counter:g('counter'),healP:g('healP'),buffDur:1+g('buffDur'),falconP:g('falconP'),falconM:g('falconM'),falconH:g('falconH'),aoeRed:Math.min(.8,g('aoeRed')),elAdv:g('elAdv'),spCut:1-(1-clamp(g('spCut'),0,.5))*(route&&ch.route==='dps'&&ch.cls==='mg'?CTR.mg.sp:1),cover:clamp(g('cover'),0,.6),
  el:ef.wel||'無',res:{火:resOf('火'),水:resOf('水'),風:resOf('風'),地:resOf('地'),聖:resOf('聖'),暗:resOf('暗')},exp:g('exp'),drop:g('drop'),block:g('block'),rush:g('rush'),splash:g('splash'),kite:g('kite'),firstCrit:g('firstCrit'),eliteDmg:g('eliteDmg')+(route&&ch.route==='dps'&&ch.cls==='ar'?CTR.ar.elite+cu:0),ct:route&&ch.route==='dps'?ch.cls:'',cu,threat:(route?route.thr:(ch.cls==='sw'?1.5:1))*flS,cap:cap0+mcCap,cap0,mcCap,eqw:ef.w};
 if(!ch.comp||ch.mc)momFx(o,ch);
 if(ch.ail){if(ch.ail.brk)o.def=R(o.def*(1-AIL.brk.v));if(ch.ail.slow){o.aspd*=1+AIL.slow.v;o.castMul=o.castMul>0?o.castMul*(1+AIL.slow.v):AIL.slow.v*.4}if(ch.ail.weak)o.dmgMul*=1-AIL.weak.v}
 if(_DERC.size>256)_DERC.clear();_DERC.set(dk,{cbx,o});
 return o}

const wt=()=>{let w=der().eqw;for(const k in S.inv){const it=IT(k);if(it)w+=it.w*S.inv[k]}return w};
const has=k=>(S.inv[k]||0)>0;
// ── 這趟的明細帳：S.run.led[類別][物品或項目]=[數量,銀鐘幣] ──
// 類別：got 拿到、sell 賣出、buy 買進、use 用掉、stor 存倉、salv 分解、left 背不動、kill 打倒的魔物、inc 其他收入、fee 其他花費
// 裝備的詞條每件都不同，所以一律記基本物品代號；只有按過「出發冒險」才記
function led(c,k,n=1,z=0){const u=S.run;if(!u||!u.led||!(n>0||z))return;const L=u.led[c]||(u.led[c]={}),e=L[k]||(L[k]=[0,0]);e[0]+=n;e[1]+=z}
const pay=(why,z,n=1)=>{S.zeny-=z;if(z)led('fee',why,n,z)},earn=(why,z,n=1)=>{S.zeny+=z;if(z)led('inc',why,n,z)};
const sold=(k,n,z)=>{S.zeny+=z;led('sell',bid(k),n,z)},bought=(k,n,z)=>{S.zeny-=z;led('buy',bid(k),n,z)};
const addItem=(k,n=1)=>{S.inv[k]=(S.inv[k]||0)+n;if(S.inv[k]<=0)delete S.inv[k]};
const gain=(k,n=1)=>{addItem(k,n);led('got',bid(k),n)};   // 獎勵拿到的物品，順便記進明細
const isRare=(id,rate)=>rate<.01||ITEMS[id].t==='eq'||!!ITEMS[id].uniq||!!ITEMS[id].rare;

/* ---------- 訊息 ---------- */
const z=n=>String(n).padStart(2,'0');
const clock=()=>{const d=new Date();return z(d.getHours())+':'+z(d.getMinutes())+':'+z(d.getSeconds())};
const pc=(a,b)=>(a/b*100).toFixed(2);
// 重要事件的提示卡片：◆ 收穫、✦ 掉落、▲ 警告；同一件事 gap 毫秒內不重複（由畫面端判斷）
const notify=(kind,title,text,key,gap=20000,card='')=>emit('card',kind,title,text,key||title,gap,card);
// 連續普攻合併成一行：同一人對同一隻怪、1 秒內的普攻累加在同一則手記
function logHit(x,m,r,d){if(Q)return;const k=aid(x)+'|'+m.uid,nm=nmOf(x);let e=null;for(let i=L.length-1;i>=Math.max(0,L.length-5);i--)if(L[i].hk===k){e=L[i];break}
 if(!e||S.gt-e.hg>1){e=null}
 if(!e){log(cat(x),'');e=L[L.length-1];if(!e)return;Object.assign(e,{hk:k,hg:S.gt,hn:0,hd:0,hc:0,hm:0})}
 e.hn++;if(r.miss)e.hm++;else e.hd+=r.d;if(r.crit)e.hc++;
 const tg=[e.hc?`會心 ${e.hc}`:'',e.hm?`落空 ${e.hm}`:'',r.em>1?'屬性剋制':r.em<1?'屬性不利':''].filter(Boolean).join('・');
 e.x=`${nm}${{sw:'連斬',mg:'連打',ar:'連射'}[chOf(x).cls]||'連擊'}${mName(m)} ${e.hn} 下，−${e.hd}${tg?`（${tg}）`:''}`;e.k=e.hd>0?'hit':'';emit('logEdit',e)}
const FAST=.5;
// k='hit'：主角造成傷害的訊息，用深色；k='dt'：只有詳細模式才寫（趕路、菁英蓄力這類過程）
// 手記有兩份：L 是詳細模式的每一行；SL 是簡潔模式，只收打倒的魔物（一隻一筆）、警示、雜記和重要的事
let MUTE=false;
function log(c,x,r,k){if(Q||MUTE)return null;const e={t:clock(),c,x,r,k};L.push(e);if(L.length>1200)L.shift();emit('log',e);if(!(k&&k.includes('dt'))&&(r||c==='sys'||c==='warn'))slog(e);return e}
function slog(e){SL.push(e);if(SL.length>400)SL.shift();emit('slog',e)}
const hpsp=d=>`[HP ${R(S.hp/d.maxhp*100)}% / SP ${R(S.sp/d.maxsp*100)}%] `;
const dur=s=>{s=Math.max(0,F(s));return F(s/3600)+':'+z(F(s/60)%60)+':'+z(s%60)};

const monMaps=mid=>Object.keys(MAPS).filter(mp=>!MAPS[mp].town&&(MAPS[mp].m.includes(mid)||MAPS[mp].boss===mid));
// 二轉：等級和職業等級都到了就可以在「角色 → 轉職」直接選派系，不需要任何任務或材料
const advOK=()=>!S.adv&&S.blv>=ADV.blv&&S.jlv>=ADV.jlv;
function doAdvance(r){if(!advOK()||!ROLE[r])return;S.adv=true;S.route=r;if(S.cls==='mg'&&r==='sup'&&S.set)S.set.skOnly=false;SPEND={};S.jlv=1;S.jexp=0;S.pts+=10;delete S.advT;healParty();
 log('sys',`✦✦ 晨鐘為${S.name}而響——從今天起是${rName(S.cls,r)}（${ROLE[r].n}）了！`,1)}
// 回城時每樣物品的去向：完全照設定，不判斷好壞；鎖定的和裝備組裡的不動；單一物品或同款裝備可以另外指定
// 新手期（Lv 20 以前）錢還不夠買藥水時，製作材料先賣掉換錢，存到 NEW_Z 之後才開始保留
// 製作與強化用得到的材料，倉庫每種先留多少：等級越高留越多；身上的錢不到周轉金（matCash）時只留 50 個，先賣掉換錢買藥水
const matKeepMx=()=>S.blv>=70?1000:S.blv>=45?500:S.blv>=20?200:50,matCash=()=>S.blv*S.blv*100,matKeep=()=>S.zeny<matCash()?50:matKeepMx();
const NEW_LV=20,NEW_Z=5000,craftKeep=()=>S.set.keepCraft&&!(S.blv<NEW_LV&&S.zeny<NEW_Z);
function ruleOf(k){const it=IT(k);if(!it)return{r:'keep',why:''};const o=S.irule[k];if(o&&o!=='auto'&&(o!=='salv'||canSalv(k)))return{r:o,why:'個別指定'};
 if(it.t==='card')return{r:S.set.rules.card,why:'卡片'};
 if(it.t==='eq'&&loIn(k))return{r:'keep',why:loName(loIn(k))};
 if(it.t==='mat'){if(it.rare)return{r:'stor',why:'首領稀有材料'};if(craftKeep()&&S.set.rules.mat==='sell'&&CRAFT_MAT.has(bid(k)))return{r:'stor',why:'製作會用到',cap:bid(k)==='coin'?300:matKeep()};return{r:S.set.rules.mat,why:'材料'}}
 if(it.t==='ref')return{r:S.set.rules.ref,why:'強化材料'};
 if(it.t==='use'||it.t==='buff')return{r:S.set.rules[it.t],why:it.t==='use'?potAuto(k)?`回復品，每種最多帶 ${potKeep(k)} 個`:'回復品':'增益道具'};
 if(it.t==='craft'&&!it.en&&bid(k)!=='guard')return{r:'stor',why:'鍛造材料'};
 if(it.t==='eq'){const cd=gi(k).cards.length;
  // 強化過的一律保留：比身上差的放倉庫，不佔負重（kr：倉庫滿了就留在行囊，絕不賣掉或分解）
  if(rf(k)&&S.set.keepRef)return upAny(k)?{r:'keep',why:cd?'插了卡片':'強化過的裝備'}:{r:'stor',why:'強化過的舊裝備',kr:1};if(cd)return{r:'keep',why:'插了卡片'};
  const bo=S.irule[bid(k)];if(bo&&bo!=='auto'&&(bo!=='salv'||canSalv(k)))return{r:bo,why:'同款裝備指定'};
  if(it.uniq)return{r:'stor',why:'首領特有秘寶'};
  // 先看品質（優良以上各自設定），設成 auto 的再看詞條或等級
  const q=qOf(k),qr=S.set.rules['q'+q];if(qr&&qr!=='auto')return{r:qr,why:`${QN[q]}品質`};
  if(q>=2&&S.set.afOn)return afRule(k);const i=rarIdx(it.lv);return{r:S.set.rules['eq'+i],why:`等級規則：${EQ_LV[i]}`}}
 return{r:'keep',why:''}}
// 詞條篩選：精工以上、品質設成「看詞條」的裝備，依部位專用職業和想要的詞條決定去留
const AF_REC={sw:['A','G','C','S','P','s'],mg:['M','K','i','C','P','Q'],ar:['A','G','C','S','d','P']};
const afList=()=>S.set.afW.length?S.set.afW:AF_REC[S.cls];
const afHit=k=>{const L=afList(),it=IT(k);return gi(k).aff.filter(([c,v])=>L.includes(c)&&v/affMax(c,it)*100>=S.set.afMin).length};
function afRule(k){const q=qOf(k),it=IT(k),no=why=>({r:S.set.rules.af,why});
 if(S.set.afOwn&&it.cls&&it.cls!==S.cls)return no('其他職業的裝備');
 const n=afHit(k);return n>=Math.min(S.set.afN,q)?{r:'stor',why:`有 ${n} 條想要的詞條`}:no(n?`想要的詞條只有 ${n} 條`:'沒有想要的詞條')}
// 個別指定「存倉／賣出」的物品，可以設定身上固定留幾個
// ── 比身上好的先存倉（S.set.upKeep）──
// 規則要賣出或分解的裝備，如果比主角或名冊上的傭兵身上的好，改成存進倉庫。
// 每個人每個部位只留最好的兩件（連倉庫裡已經有的一起排），掛機再久也不會塞爆倉庫；個別指定過的照指定。
const UP_N=2,UP_AHEAD=5;   // UP_AHEAD：再升幾級就能穿的也算，和現在能穿的分開排
const upC=new Map(),upOwners=()=>[S,...(S.mcs||[])],upMin=c=>c===S&&!S.set.agEquip?.05:.5;   // 有自動換裝的人差不到 0.5% 不會換，就不算
function upBox(c){const id=c===S&&!S.mc?'':c.id,sg=EQS.map(s=>c.eq[s]).join()+'|'+c.blv+c.cls+c.route+c.adv+c.skp+'|'+Object.values(c.stats).join()+JSON.stringify(c.goal||0);let b=upC.get(id);
 if(!b||b.sg!==sg||b.m.size>3000)upC.set(id,b={sg,sc:gearScore(c)+goalV(c,c.eq),m:new Map()});return b}
function upG(c,b,k){let g=b.m.get(k);if(g!=null)return g;const it=IT(k);g=-9;
 if((!it.cls||it.cls===c.cls)&&!(it.slot==='shield'&&two(c.eq.rh)))for(const s of it.slot==='acc'?['acc1','acc2']:[SLOT_OF[it.slot]]){const eq={...c.eq,[s]:k};if(it.slot==='weapon'&&it.hd===2)eq.lh=null;g=Math.max(g,(gearScore({...c,eq})+goalV(c,eq)-b.sc)*100)}
 b.m.set(k,g);return g}
// 現在就能穿、而且比身上好的人：[[人, 好多少]…]，好最多的排前面
const upWho=k=>IT(k).t!=='eq'?[]:upOwners().filter(c=>c.blv>=needLv(k)).map(c=>[c,upG(c,upBox(c),k)]).filter(([c,g])=>g>upMin(c)).sort((a,b)=>b[1]-a[1]);
// 有沒有人穿了會更好（含再升幾級就能穿的）
const upAny=k=>upOwners().some(c=>c.blv+UP_AHEAD>=needLv(k)&&upG(c,upBox(c),k)>upMin(c));
const upList=()=>[...new Set([...Object.keys(S.inv),...Object.keys(S.stor)])].filter(k=>IT(k).t==='eq'&&upWho(k).length);
function upPlan(out){const cd=out.filter(q=>q.eq);if(!cd.length)return out;
 const inP=new Set(out.map(q=>q.k)),old={},keep=goalKeep(cd);if(!S.set.upKeep&&!keep.size)return out;
 for(const[box,bag]of[[S.stor,0],[S.inv,1]])for(const k in box){const it=IT(k);if(it.t==='eq'&&!(bag&&inP.has(k)))(old[it.slot]=old[it.slot]||[]).push([k,box[k]])}
 if(S.set.upKeep)for(const c of upOwners()){const b=upBox(c),gr={},mn=upMin(c);
  for(const q of cd){const it=IT(q.k),nl=needLv(q.k);if(nl>c.blv+UP_AHEAD)continue;const g=upG(c,b,q.k);if(g>mn){const a=it.slot+(nl>c.blv?'+':'');(gr[a]=gr[a]||[]).push([g,q,q.n])}}
  for(const a in gr){const ah=a.endsWith('+'),L=gr[a];
   for(const[k,n]of old[ah?a.slice(0,-1):a]||[]){const lv=needLv(k);if(lv<=c.blv+UP_AHEAD&&lv>c.blv===ah)L.push([upG(c,b,k),null,n])}
   L.sort((x,y)=>y[0]-x[0]||(x[1]?1:0)-(y[1]?1:0));let r=UP_N;
   for(const[,q,n]of L){if(r<=0)break;const t=Math.min(r,n);r-=t;if(q)keep.set(q,Math.max(keep.get(q)||0,t))}}}
 if(!keep.size)return out;const o2=[];
 for(const q of out){const t=keep.get(q);if(!t)o2.push(q);else if(q.r==='stor')o2.push({...q,up:1});else{o2.push({...q,r:'stor',n:t,up:2});if(q.n>t)o2.push({...q,n:q.n-t})}}
 return o2}
// 單一物品現在的處理方式，含「比身上好的先存倉」
const ruleNow=k=>{const ru=ruleOf(k);if(IT(k).t!=='eq'||!S.inv[k]||S.lock[k]||ru.r!=='sell'&&ru.r!=='salv')return ru;return bagPlan().some(q=>q.k===k&&q.up===2)?{r:'stor',why:goalHold(k)?'套裝目標':'比身上好，先存倉'}:ru};
const irKeep=k=>/^(stor|sell)$/.test(S.irule[k]||'')?+S.ikeep[k]||0:0;
// 補給品依規則存倉或賣出時，每種身上要留幾個；個別指定的改用它自己的「身上留」
const useKeepN=k=>{const t=IT(k).t,o=S.irule[k];return(t==='use'||t==='buff')&&(!o||o==='auto')&&S.set.rules[t]!=='keep'?S.set.useKeep:0};
// 回復品的規則是「保留」時，每種最多帶 potMax 個（0 = 不限；補給設定要補更多的以補給為準），多的回城存倉，倉庫沒空格就賣掉。
// 負重超過回城門檻時，不在補貨清單上的只留 POT_LOW 個，先把空間讓出來。個別指定和鎖定的不受影響
const POT_LOW=10,potAuto=k=>{const o=S.irule[k];return S.set.potMax>0&&IT(k).t==='use'&&S.set.rules.use==='keep'&&(!o||o==='auto')};
const potKeep=(k,hv)=>Math.max(hv?Math.min(S.set.potMax,POT_LOW):S.set.potMax,supTo(k));
function bagPlan(){const out=[],cap=+S.set.matCap||0;let hv=null,sl=0;for(const k in S.inv){const n=S.inv[k];if(!n||S.lock[k])continue;
  if(potAuto(k)){if(n<=POT_LOW&&n<=S.set.potMax)continue;if(hv==null)hv=wt()>=der().cap*S.set.wtPct/100;const c=n-potKeep(k,hv);if(c<=0)continue;
   if(S.stor[k]||storUsed()+sl<storCap()){if(!S.stor[k])sl++;out.push({k,r:'stor',n:c,pot:1})}else if(IT(k).price>0)out.push({k,r:'sell',n:c,pot:1});continue}
  const ru=ruleOf(k),r=ru.r,c=Math.max(0,n-Math.max(supTo(k),irKeep(k),useKeepN(k)));if(r==='keep'||c<=0)continue;const cp=S.irule[k]==='stor'?0:ru.cap||cap;
  // 材料存倉上限（只管「依規則」的；個別指定存倉的全部存）：倉庫裡已經有這麼多就不再存，多的賣掉
  if(r==='stor'&&cp&&IT(k).t==='mat'&&!IT(k).rare){const room=Math.max(0,cp-(S.stor[k]||0)),d=Math.min(c,room);if(d)out.push({k,r:'stor',n:d});if(c-d)out.push({k,r:'sell',n:c-d,cap:1})}
  else out.push({k,r,n:c,kr:ru.kr,eq:IT(k).t==='eq'&&!ru.kr&&!/指定$/.test(ru.why)})}return upPlan(out)}
// 每種材料出在哪張獵場（看怪物與首領的掉落）
let MAT_SRC=null;function matSrc(){if(MAT_SRC)return MAT_SRC;MAT_SRC={};for(const id in MAPS){const mp=MAPS[id];if(mp.town)continue;for(const mid of [...mp.m,mp.boss].filter(Boolean))for(const [k] of MON[mid].d)if(ITEMS[k]&&ITEMS[k].t==='mat'&&!MAT_SRC[k])MAT_SRC[k]=id}return MAT_SRC}
// 逐項設定用的分類：每張獵場會掉的材料；五張以上獵場都會掉的歸到「常見材料」，沒有固定獵場的（屬性結晶）歸到「其他」
let MAT_GRP=null;function matGrp(){if(MAT_GRP)return MAT_GRP;const at={},g={};
 for(const id in MAPS){const mp=MAPS[id];if(mp.town||mp.tower)continue;for(const mid of[...mp.m,mp.boss].filter(Boolean))for(const[k]of MON[mid].d)if(ITEMS[k]&&ITEMS[k].t==='mat'){const a=at[k]=at[k]||[];if(!a.includes(id))a.push(id)}}
 const put=(id,k)=>(g[id]=g[id]||[]).push(k);
 for(const k in ITEMS)if(ITEMS[k].t==='mat'&&!ITEMS[k].rare){const a=at[k];if(!a)put('_other',k);else if(a.length>=5)put('_common',k);else a.forEach(id=>put(id,k))}
 for(const id in g)g[id].sort((a,b)=>ITEMS[a].price-ITEMS[b].price);return MAT_GRP={at,g}}
let matOpen=false,matV=null;
const sellable=()=>bagPlan().reduce((z,q)=>z+(q.r==='sell'?(IT(q.k).price||0)*q.n:0),0);
// 倉庫滿格時的最高階保護清單：卡片、特有秘寶、傳說品質裝備、首領稀有材料（溢倉時絕不誤賣／誤拆）
const isStorProtected=k=>{const it=IT(k);if(!it)return false;return it.t==='card'||!!it.uniq||!!it.rare||(it.t==='eq'&&qOf(k)>=4)};
const canClearPlanItem=q=>q.pot?true:q.kr||q.up===2?!!S.stor[q.k]||storUsed()<storCap():q.r==='sell'||q.r==='salv'||(q.r==='stor'&&(!!S.stor[q.k]||storUsed()<storCap()||((S.set.storFull==='salv'||S.set.storFull==='sell')&&!isStorProtected(q.k))));
// 回城整理能清出多少重量；不到負重上限的 3% 就算「清不掉」，不為了幾件小東西一直來回跑
const CLR_MIN=.03,clrW=pl=>pl.reduce((a,q)=>a+(canClearPlanItem(q)?(IT(q.k).w||0)*q.n:0),0);
const ovStuck=pl=>!(S.set.autoSell&&S.set.tidy&&clrW(pl||bagPlan())>=der().cap*CLR_MIN);
// 倉庫裡過時的裝備：隊伍裡沒人穿了會更好，也不是以後等級到了才能穿的。最舊的排前面
// 鎖定、裝備組、插卡、強化過、秘寶、傳說，以及個別指定「存倉」的都不算
const storOld=()=>Object.keys(S.stor).filter(k=>{const it=IT(k);return it.t==='eq'&&!it.uniq&&!noTouch(k)&&qOf(k)<4&&!rf(k)&&!gi(k).cards.length&&S.irule[k]!=='stor'&&S.irule[bid(k)]!=='stor'&&!goalHold(k)&&!upAny(k)&&!upOwners().some(c=>(!it.cls||it.cls===c.cls)&&needLv(k)>c.blv+UP_AHEAD)}).sort((a,b)=>IT(a).lv-IT(b).lv||qOf(a)-qOf(b)||affQ(a)-affQ(b));
// 自動清理：倉庫超過九成時，從最舊的開始分解，清到八成
const ST_HI=.9,ST_LO=.8;
function storTrim(){if(!S.set.storCl||storUsed()<=storCap()*ST_HI)return;const L=storOld().slice(0,Math.ceil(storUsed()-storCap()*ST_LO));if(!L.length)return;
 const o=salvage(L.map(k=>[k,S.stor[k]]),S.stor);if(Q)Q.trim=(Q.trim||0)+o.n;log('sys',`倉庫快滿了，分解了 ${o.n} 件過時的裝備，得到 ${gotTxt(o.got)}。`)}
function tidyBag(plan){if(!plan)storTrim();let sn=0,sz=0,dn=0,full=0,ovf=0,upn=0,storStop=false;const pl=plan||bagPlan(),svL=pl.filter(q=>q.r==='salv').map(q=>[q.k,q.n]),ovSalv=[],sf=S.set.storFull||'salv';
 for(const q of pl){if(q.r==='sell'){const z=(IT(q.k).price||0)*q.n;sn+=q.n;sz+=z;sold(q.k,q.n,z);addItem(q.k,-q.n)}
  else if(q.r==='stor'){const d=deposit(q.k,q.n,true);dn+=d;if(d)led('stor',bid(q.k),d);if(q.up===2)upn+=q.n;
   const rem=q.n-d;if(rem>0){
    if(q.kr||q.up===2||q.up&&sf!=='stop')full++;   // 倉庫滿了：比身上好的留在行囊，不賣也不拆
    else if(q.pot&&IT(q.k).price>0){const z=IT(q.k).price*rem;sn+=rem;sz+=z;sold(q.k,rem,z);addItem(q.k,-rem)}   // 多的藥水：倉庫滿了就賣，不會因此停止掛機
    else if(sf==='stop'){storStop=true;full++}
    else if((sf==='salv'||sf==='sell')&&!isStorProtected(q.k)){
     if(sf==='salv'&&canSalv(q.k)){ovSalv.push([q.k,rem]);ovf+=rem}
     else if((IT(q.k).price||0)>0){const z=(IT(q.k).price||0)*rem;sn+=rem;sz+=z;ovf+=rem;sold(q.k,rem,z);addItem(q.k,-rem)}
     else full++}
    else full++}}}
 const sv=salvage([...svL,...ovSalv]);
 if(ovf&&Q)Q.ovf=(Q.ovf||0)+ovf;
 if(sn||dn)log('sys',`整理行囊：${sn?`賣出 ${sn} 件，進帳 ${sz.toLocaleString()} 銀鐘幣`:''}${sn&&dn?'；':''}${dn?`存入倉庫 ${dn} 件（${storUsed()} / ${storCap()} 格）`:''}。`);
 if(upn){log('sys',`有 ${upn} 件比身上好的裝備沒有照規則處理掉，先替你留著。`);if(!plan){S.upN=(S.upN||0)+upn;notify('loot',`留下 ${upn} 件比身上好的裝備`,'點這裡查看、換上','up',60000)}}
 if(sv.n)log('sys',`分解了 ${sv.n} 件裝備，得到 ${gotTxt(sv.got)}，已存進倉庫。`);
 if(ovf)log('warn',`倉庫已滿（${storCap()} 格），${ovf} 件溢倉物品依設定改為${sf==='salv'?'分解／賣出':'賣出'}。`);
 if(full)log('warn',`倉庫放滿了，有 ${full} 種物品沒存進去，先留在行囊裡。`);
 if(storStop&&S.running){if(Q)Q.storHalt=true;stopRun(`倉庫已滿（${storCap()} 格），依行動方針停止掛機。`);notify('warn','倉庫已滿',`倉庫已達 ${storCap()} 格，依行動方針停止掛機`,'storfull')}
 return sn+dn+sv.n}



/* ---------- 世界地圖（地形、實體、移動） ---------- */
const CP=16,GR=0,CL=1,WA=2,RV=3,TR=4,RD=5,BR=6,RK=7,TG=8,TN=9,WALK=[1,0,0,0,0,1,1,0,1,0];
const THEME={
 town:{g:'#e8e4da',tg:'#ddd8cc',ts:'#c9c2b2',wa:'#a9b1b5',rd:'#d9cfba'},
 tower:{seed:1717,g:'#e8e3da',tg:'#ddd6cb',ts:'#c4bba9',wa:'#aaa196',mts:1,ms:[8,6],cf:.5,river:0,trib:0,lakes:0,rav:1,forests:0,fr:4,fp:.2,rocks:40,tall:10,walls:30,names:['試煉之間'],lake:'',forest:''},
};
Object.assign(THEME,RTHEME);
const NPCN=['風之旅人','阿德里安','瑪蒂達','海蒂','鍛造師學徒','克努特','布蘭卡','老獵人','貝兒塔','阿德海','娜塔莉','流浪詩人','銀狐洛根','羅莎琳','提奧','海倫娜'];
function mulb(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const GEN={};
const world=id=>GEN[id]||(GEN[id]=CITY(id)?genTown(id):genField(id));
const cheb=(ax,ay,bx,by)=>Math.max(Math.abs(ax-bx),Math.abs(ay-by));
const DIR8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const walkable=(Wd,x,y)=>x>=0&&y>=0&&x<Wd.w&&y<Wd.h&&WALK[Wd.T[y*Wd.w+x]]===1;
function lineCells(a,b,f){let[x0,y0]=a;const[x1,y1]=b,dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;for(;;){f(x0,y0);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}
// 視線：岩壁、建築、樹木、岩石、山會擋住遠程攻擊；水面和河流不擋（可以隔水射擊）
const SHOT_BLOCK=new Set([CL,TR,RK,TN]);
function los(Wd,x0,y0,x1,y1){let ok=true,px=x0,py=y0;lineCells([x0,y0],[x1,y1],(x,y)=>{if(!ok)return;const bl=(X,Y)=>SHOT_BLOCK.has(Wd.T[Y*Wd.w+X]);
 if(x!==px&&y!==py&&bl(x,py)&&bl(px,y))ok=false;else if(!(x===x1&&y===y1)&&!(x===x0&&y===y0)&&bl(x,y))ok=false;px=x;py=y});return ok}
function carve(Wd,pts){const{w,h,T}=Wd;for(let i=0;i<pts.length-1;i++)lineCells(pts[i],pts[i+1],(x,y)=>{for(const[dx,dy]of[[0,0],[1,0],[0,1],[1,1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const j=Y*w+X,t=T[j];if(t===TN)continue;T[j]=(t===WA||t===RV||t===BR)?BR:RD}})}
function finish(Wd,start,far){const{w,h,T}=Wd,R=new Uint8Array(w*h),q=[start[1]*w+start[0]];R[q[0]]=1;
 while(q.length){const i=q.pop(),x=i%w,y=(i-x)/w;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const j=Y*w+X;if(!R[j]&&WALK[T[j]]){R[j]=1;q.push(j)}}}
 Wd.R=R;Wd.spots=[];for(let i=0;i<w*h;i++){const x=i%w,y=(i-x)/w;if(R[i]&&(T[i]===GR||T[i]===TG)&&far(x,y))Wd.spots.push([x,y])}
 if(!Wd.spots.length)for(let i=0;i<w*h;i++)if(R[i])Wd.spots.push([i%w,F(i/w)]);return Wd}
function genField(id){
 const th=THEME[id],w=120,h=80,rnd=mulb(th.seed),T=new Uint8Array(w*h),I=(x,y)=>y*w+x,inb=(x,y)=>x>=0&&y>=0&&x<w&&y<h,set=(x,y,v)=>{if(inb(x,y))T[I(x,y)]=v},areas=[],cy=40;
 for(let k=0;k<th.mts;k++){const rx=Math.round(th.ms[0]*(.7+rnd()*.6)),ry=Math.round(th.ms[1]*(.7+rnd()*.6)),cx=Math.round(24+rnd()*(w-30)),cyy=Math.round(4+rnd()*(h-8));
  for(let y=cyy-ry;y<=cyy+ry;y++)for(let x=cx-rx;x<=cx+rx;x++)if(inb(x,y)){const d=((x-cx)/rx)**2+((y-cyy)/ry)**2;if(d<1&&rnd()<th.cf-d*.25)T[I(x,y)]=CL}
  for(let it=0;it<4;it++){const ch=[];for(let y=cyy-ry-1;y<=cyy+ry+1;y++)for(let x=cx-rx-1;x<=cx+rx+1;x++){if(!inb(x,y))continue;let c=0;for(const[dx,dy]of DIR8)if(inb(x+dx,y+dy)&&T[I(x+dx,y+dy)]===CL)c++;ch.push([I(x,y),c>=5||(c>=4&&T[I(x,y)]===CL)])}for(const[i,v]of ch)T[i]=v?CL:(T[i]===CL?GR:T[i])}
  if(th.names[k])areas.push([th.names[k],cx,Math.max(2,cyy-ry-1)])}
 for(let k=0;k<(th.walls||0);k++){const x0=F(20+rnd()*(w-32)),y0=F(3+rnd()*(h-12)),ww=4+F(rnd()*8),hh=3+F(rnd()*6);
  for(let x=x0;x<=x0+ww;x++){if(rnd()>.2)set(x,y0,CL);if(rnd()>.2)set(x,y0+hh,CL)}for(let y=y0;y<=y0+hh;y++){if(rnd()>.25)set(x0,y,CL);if(rnd()>.25)set(x0+ww,y,CL)}}
 let rvx=null;
 if(th.river){const bx=Math.round(w*(.42+rnd()*.16)),a1=6+rnd()*6,a2=2+rnd()*3,p1=8+rnd()*5,p2=3+rnd()*2;rvx=y=>Math.round(bx+a1*Math.sin(y/p1)+a2*Math.sin(y/p2));
  for(let y=0;y<h;y++){const a=rvx(y),b=rvx(y+1),ww=3+(Math.sin(y/6)>.5?1:0);for(let x=Math.min(a,b);x<=Math.max(a,b)+ww-1;x++)set(x,y,WA)}}
 for(let k=0;k<th.trib;k++){const y0=Math.round(10+rnd()*(h-20)),fromW=rnd()<.5,end=rvx?rvx(y0):Math.round(w*.5),x0=fromW?20:w-1,x1=fromW?end:end+3,ph=rnd()*6;
  for(let x=Math.min(x0,x1);x<=Math.max(x0,x1);x++){const a=Math.round(y0+4*Math.sin(x/7+ph)),b=Math.round(y0+4*Math.sin((x+1)/7+ph));for(let y=Math.min(a,b);y<=Math.max(a,b)+1;y++)set(x,y,WA)}}
 for(let k=0;k<th.lakes;k++){const lx=Math.round(30+rnd()*(w-45)),ly=Math.round(12+rnd()*(h-24)),rx=6+rnd()*5,ry=4+rnd()*3,ph=rnd()*6;
  for(let y=ly-ry-3;y<=ly+ry+3;y++)for(let x=lx-rx-3;x<=lx+rx+3;x++){const an=Math.atan2(y-ly,x-lx),r=1+.18*Math.sin(an*4+ph)+.08*Math.sin(an*9);if(((x-lx)/rx)**2+((y-ly)/ry)**2<r*r)set(x,y,WA)}
  if(k===0&&th.lake)areas.push([th.lake,lx,ly])}
 for(let k=0;k<th.rav;k++){let x=Math.round(22+rnd()*(w-44)),y=Math.round(5+rnd()*(h-10));const len=18+rnd()*28,hor=rnd()<.6;
  for(let i=0;i<len;i++){set(x,y,RV);hor?set(x,y+1,RV):set(x+1,y,RV);if(hor){x++;if(rnd()<.5)y+=rnd()<.5?1:-1}else{y++;if(rnd()<.5)x+=rnd()<.5?1:-1}}}
 for(let k=0;k<th.forests;k++){const cx=Math.round(18+rnd()*(w-22)),cy2=Math.round(4+rnd()*(h-8)),r=th.fr*(.6+rnd()*.6);
  for(let y=Math.floor(cy2-r);y<=cy2+r;y++)for(let x=Math.floor(cx-r);x<=cx+r;x++){if(!inb(x,y)||T[I(x,y)]!==GR)continue;const d=Math.hypot(x-cx,y-cy2)/r;if(d<1&&rnd()<th.fp*(1-d*.65))T[I(x,y)]=TR}
  if(k===0&&th.forest)areas.push([th.forest,cx,cy2])}
 for(let i=0;i<th.rocks;i++){const x=F(rnd()*w),y=F(rnd()*h);if(T[I(x,y)]===GR)T[I(x,y)]=RK}
 for(let k=0;k<th.tall;k++){const cx=F(rnd()*w),cy2=F(rnd()*h);for(let y=cy2-3;y<=cy2+3;y++)for(let x=cx-4;x<=cx+4;x++)if(inb(x,y)&&T[I(x,y)]===GR&&rnd()<.45)T[I(x,y)]=TG}
 for(let y=cy-8;y<=cy+8;y++)for(let x=0;x<=17;x++)set(x,y,GR);
 for(const[x,y]of[[4,cy-6],[10,cy-6],[4,cy+4],[12,cy+5]])for(const[dx,dy]of[[0,0],[1,0],[0,1],[1,1]])set(x+dx,y+dy,TN);
 areas.push(['營地',9,cy-8]);
 const lair=[Math.round(w*.74+rnd()*w*.14),Math.round(12+rnd()*(h-24))];
 for(let y=lair[1]-8;y<=lair[1]+8;y++)for(let x=lair[0]-8;x<=lair[0]+8;x++){if(!inb(x,y))continue;const d=Math.hypot(x-lair[0],y-lair[1]);if(d<5.5)set(x,y,GR);else if(d<6.6&&!(x<lair[0]&&Math.abs(y-lair[1])<2))set(x,y,RK)}
 if(MAPS[id].boss)areas.push([MON[MAPS[id].boss].n+'巢穴',lair[0],lair[1]-8]);
 // 出口：第 1 個相連地圖在左邊、第 2 個在右邊、第 3 個在上方、第 4 個在下方
 const LK=linksOf(id),portals=[];if(LK[0])portals.push({x:0,y:cy,to:LK[0]});
 const ey=Math.round(14+rnd()*(h-28));if(LK[1])portals.push({x:w-1,y:ey,to:LK[1]});
 const m1=[Math.round(w*.35),Math.round(14+rnd()*(h-28))],m2=[Math.round(w*.62),Math.round(14+rnd()*(h-28))];
 const Wd={id,w,h,T,areas,portals,camp:[9,cy],lair,th};
 carve(Wd,[[0,cy],[9,cy],m1,m2,LK[1]?[w-1,ey]:[w-12,ey]]);carve(Wd,[m2,[lair[0]-9,lair[1]],lair]);carve(Wd,[[9,cy],[Math.round(w*.3),cy<h/2?h-6:6],m1]);
 if(LK[2]){const x=Math.round(w*.45);portals.push({x,y:0,to:LK[2]});carve(Wd,[m1,[x,0]])}
 if(LK[3]){const x=Math.round(w*.55);portals.push({x,y:h-1,to:LK[3]});carve(Wd,[m2,[x,h-1]])}
 for(let y=lair[1]-5;y<=lair[1]+5;y++)for(let x=lair[0]-5;x<=lair[0]+5;x++)if(inb(x,y)&&Math.hypot(x-lair[0],y-lair[1])<5.5&&T[I(x,y)]===RD)T[I(x,y)]=GR;
 return finish(Wd,[9,cy],(x,y)=>Math.hypot(x-9,y-cy)>11&&Math.hypot(x-lair[0],y-lair[1])>7);
}
// 城鎮服務 NPC
const SVC={shop:{b:'市集',n:'市集老闆',p:'shop'},smith:{b:'鍛造坊',n:'鍛造師',p:'smith'},stor:{b:'倉庫',n:'倉庫管理員',p:'stor'}};
const svcPos=k=>inCity()&&A.W&&A.W.svc?A.W.svc[k]:null;
const near=k=>{const q=svcPos(k);return!!q&&cheb(S.px,S.py,q[0],q[1])<=2};
// 功能只要人在城裡就能用；走到 NPC 旁邊只是動畫
const svcOK=k=>!!svcPos(k);
function walkToSvc(k,open){const q=svcPos(k);if(!q||busy()||A.ph==='travel')return;
 if(open){emit('svc',k,true);open=false}
 if(near(k)||S.running)return;
 const path=bfs(A.W,S.px,S.py,(x,y)=>cheb(x,y,q[0],q[1])<=1);if(!path){emit('toast',`走不到${SVC[k].n}那裡`);return}
 A.mon=null;clearCasts();A.ph='idle';A.walk=path;A.wk=0;A.walkPortal=null;A.svcGo=k;A.svcOpen=open?k:null;log('sys',`${S.name}朝${SVC[k].b}的${SVC[k].n}走去。`)}
function svcArrive(){const k=A.svcGo;if(!k||A.walk.length)return;A.svcGo=null;if(!near(k))return;log('sys',`來到${SVC[k].n}面前。`);
 const o=A.svcOpen===k;if(o)A.svcOpen=null;emit('svc',k,o)}
function svcGate(k){return inCity()?'':`<p class="sub">回到任何一座城市就能使用${SVC[k].b}。</p>${B('town',`返回${MAPS[retCity()].n}`,'',busy(),'btn pri')}`}
function genTown(id){
 const M=MAPS[id],nm={shop:M.mk||'市集',smith:'鍛造坊',guild:'冒險者公會',board:'公告欄',inn:'旅店',stor:'倉庫',house:'民宅',...(M.bld||{})};
 const w=64,h=44,T=new Uint8Array(w*h),I=(x,y)=>y*w+x,set=(x,y,v)=>{if(x>=0&&y>=0&&x<w&&y<h)T[I(x,y)]=v},areas=[];
 for(let x=0;x<w;x++)for(const y of[20,21,22])set(x,y,RD);for(let y=0;y<h;y++)for(const x of[30,31,32])set(x,y,RD);
 const B=[['shop',6,5,11,7],['smith',20,5,8,7],['guild',37,4,14,8],['board',6,29,10,7],['inn',19,30,9,8],['stor',37,30,10,7],['house',54,6,6,5],['house',54,31,6,5]];
 const svc={};for(const[k,x0,y0,ww,hh]of B){for(let y=y0;y<y0+hh;y++)for(let x=x0;x<x0+ww;x++)set(x,y,CL);areas.push([nm[k],x0+ww/2,y0-1]);
  if(SVC[k])svc[k]=[x0+F(ww/2),y0<20?y0+hh:y0-1]}
 for(let y=15;y<=27;y++)for(let x=25;x<=37;x++){const d=Math.hypot(x-31,y-21);if(d<6&&T[I(x,y)]!==CL)set(x,y,RD);if(d<2.6)set(x,y,WA)}
 for(let x=1;x<w-1;x+=3){if(T[I(x,1)]===GR)set(x,1,TR);if(T[I(x,h-2)]===GR)set(x,h-2,TR)}
 for(let y=4;y<h-3;y+=3){if(T[I(1,y)]===GR)set(1,y,TR)}
 for(const[x,y]of[[24,14],[38,14],[24,28],[38,28]])set(x,y,RK);
 if(M.deco==='sea'){for(let y=h-5;y<h;y++)for(let x=0;x<w;x++)set(x,y,x>=30&&x<=32?BR:WA);areas.push(['碼頭',31,h-6])}
 if(M.deco==='pillar'){for(let a=0;a<12;a++){const x=Math.round(31+9*Math.cos(a*Math.PI/6)),y=Math.round(21+7*Math.sin(a*Math.PI/6));if(T[I(x,y)]===GR)set(x,y,RK)}}
 areas.push(['中央廣場',31,13]);
 // 出口：第 1 個相連地圖在右邊、第 2 個在左邊、第 3 個在上方、第 4 個在下方
 const slot=[[w-1,21],[0,21],[31,0],[31,h-1]],portals=linksOf(id).slice(0,4).map((to,i)=>({x:slot[i][0],y:slot[i][1],to}));
 const Wd={id,w,h,T,areas,svc,portals,camp:[28,23],lair:null,th:THEME[id]||THEME.town};
 return finish(Wd,[28,23],()=>true);
}
// 找路的暫存區重複使用（BG 是這一次的編號），一大群魔物同時找路時才不會卡
let BP=new Int32Array(0),BQ=BP,BM=BP,BG=0;
function bfs(Wd,sx,sy,goal,max){const{w,h}=Wd,N=w*h;if(BP.length<N){BP=new Int32Array(N);BQ=new Int32Array(N);BM=new Int32Array(N);BG=0}const prev=BP,q=BQ,mk=BM,g=++BG;let hd=0,tl=0;const s=sy*w+sx;prev[s]=s;mk[s]=g;q[tl++]=s;
 while(hd<tl){const i=q[hd++],x=i%w,y=(i-x)/w;if(i!==s&&goal(x,y)){const p=[];let k=i;while(k!==s){p.push([k%w,F(k/w)]);k=prev[k]}return p.reverse()}
  if(max&&hd>max)return null;
  for(const[dx,dy]of DIR8){const X=x+dx,Y=y+dy;if(!walkable(Wd,X,Y))continue;if(dx&&dy&&(!walkable(Wd,x+dx,y)||!walkable(Wd,x,y+dy)))continue;const j=Y*w+X;if(mk[j]===g)continue;mk[j]=g;prev[j]=i;q[tl++]=j}}
 return null}
let UID=0;
// 新怪常生在別隻怪旁邊（群聚獵場更明顯），讓範圍攻擊打得到一群
function spawnSpot(Wd,far){let s=pick(Wd.spots);
 if(A.mons&&Math.random()<(mft().dens?.8:.6)){const al=A.mons.filter(e=>!e.dead&&e.kind!=='boss'&&(!far||cheb(e.x,e.y,S.px,S.py)>=6));if(al.length){const c=pick(al),nr=Wd.spots.filter(p=>cheb(p[0],p[1],c.x,c.y)<=2&&!(p[0]===c.x&&p[1]===c.y));if(nr.length)return pick(nr)}}
 for(let t=0;far&&t<6&&cheb(s[0],s[1],S.px,S.py)<7;t++)s=pick(Wd.spots);return s}
const eliteP=()=>mft().elite||ELITE;
function newMon(Wd,tid){const s=spawnSpot(Wd),e={uid:++UID,id:tid,x:s[0],y:s[1],hx:s[0],hy:s[1],kind:'normal',dead:false,rt:0};if(Math.random()<eliteP()){e.kind='elite';e.affix=pick(Object.keys(AFX))}e.var=rollVar(MON[tid].el);return e}
function enterMap(id,from){
 if(!Q&&typeof snapFlush==='function')snapFlush();
 S.map=id;const Wd=A.W=world(id);A.mapVer=(A.mapVer||0)+1;
 // 每張獵場都是個人（含隊友）專屬的副本：怪物只屬於這支隊伍，不會被別人搶；只有城市是大家共用的
 A.mons=[];const M=MAPS[id];if(M.m.length){const n=Math.round(Wd.spots.length/MON_DENS*(mft(id).dens||1));for(let i=0;i<n;i++)A.mons.push(newMon(Wd,pick(M.m)))}
 A.npcs=[];const nn=CITY(id)?14:0;for(let i=0;i<nn;i++){const s=pick(Wd.spots);A.npcs.push({n:NPCN[(i*3+id.length)%NPCN.length],x:s[0],y:s[1],path:[],wait:F(Math.random()*30)})}
 let pos=Wd.camp;if(from){const p=Wd.portals.find(q=>q.to===from);if(p){const c=[p.x===0?2:p.x===Wd.w-1?Wd.w-3:p.x,p.y===0?2:p.y===Wd.h-1?Wd.h-3:p.y];if(walkable(Wd,c[0],c[1]))pos=c}}
 S.px=pos[0];S.py=pos[1];A.trail=[];A.walk=[];A.walkPortal=null;A.mon=null;A.chase=null;A.lastMon=null;pkClear();mcRegroup();checkBoss(true);
 if(CITY(id))S.home=id;
 if(!M.town)applyLoadout(id);
 emit('refresh');
}
function checkBoss(silent){const M=MAPS[S.map],Wd=A.W;if(!M.boss||!Wd.lair)return;if(A.mons.some(e=>e.kind==='boss'))return;if((S.bossT[S.map]||0)>S.gt)return;
 const B=MON[M.boss],e={uid:++UID,id:M.boss,x:Wd.lair[0],y:Wd.lair[1],hx:Wd.lair[0],hy:Wd.lair[1],kind:'boss',dead:false,rt:0};A.mons.push(e);
 if(!silent)log('warn',`⚠ 巢穴深處傳來低吼——${B.n}現身了。${bossOK(B.lv)?'':!S.set.fightBoss?'（目前設定為不打首領）':S.blv<B.lv-S.set.bossGap?`（Lv ${B.lv-S.set.bossGap} 以下先避開，不會主動迎戰）`:!bossWrOK()?'（最近勝率太低，先避開）':'（隊伍不滿 3 人，先避開；可以在「獵場」改成一律迎戰）'}`,1)}
const bhForced=()=>!!(S&&S.set&&S.set.bhOn&&S.set.bhList&&S.set.bhList.includes(S.map));
const bossOK=lv=>bhForced()||(S.set.fightBoss&&S.blv>=lv-S.set.bossGap&&(!S.set.bossParty||living().length>=3)&&bossWrOK());
// 勝率門檻：最近至少打過 3 場、勝率不到門檻就先不打；升兩級以上會再試試看
const bossWrOK=()=>{const w=S.set.bossWr,r=S.bossH&&S.bossH[S.map];return!w||!r||r.w+r.l<3||S.blv>=(r.lv||0)+2||r.w/(r.w+r.l)*100>=w};
// 首領在場而且符合迎戰條件：打完手上的怪就主動過去。最近輸多贏少時不主動去（順路遇到才打），升兩級以上再試
const bossGo=id=>{const r=S.bossH&&S.bossH[id];return!r||r.w+r.l<2||r.w>=r.l||S.blv>=(r.lv||0)+2};
function eligible(e){if(e.dead||(e.ign||0)>S.gt)return false;if(e.slave)return true;if(e.kind==='boss')return bossOK(MON[e.id].lv);if(S.set.noElite&&e.kind==='elite'||S.set.noVar&&e.var)return false;return!(S.wl[S.map]||[]).includes(e.id)}
function findTarget(){if(bhForced()||bossGo(S.map)){const b=A.mons.find(e=>e.kind==='boss'&&eligible(e));if(b)return b}const au=auTarget();if(au)return au;const Wd=A.W,occ=new Int32Array(Wd.w*Wd.h).fill(-1);let any=false;
 A.mons.forEach((e,i)=>{if(!eligible(e))return;any=true;for(const[dx,dy]of[[0,0],...DIR8]){const x=e.x+dx,y=e.y+dy;if(x>=0&&y>=0&&x<Wd.w&&y<Wd.h)occ[y*Wd.w+x]=i}});
 if(!any)return null;const here=occ[S.py*Wd.w+S.px];if(here>=0)return A.mons[here];
 const p=bfs(Wd,S.px,S.py,(x,y)=>occ[y*Wd.w+x]>=0);if(!p)return null;const L=p[p.length-1];return A.mons[occ[L[1]*Wd.w+L[0]]]}
// 視野內最近的主動怪會先衝過來
function aggroCheck(){let best=null;for(const e of A.mons){if(e.dead||e.kind==='boss'||!MON[e.id].ag||(e.ign||0)>S.gt)continue;
 const d=cheb(e.x,e.y,S.px,S.py);if(d<=(A.ph==='rest'?Math.min(AGG.rest,sightOf(e)):sightOf(e))&&(d<=1||los(A.W,S.px,S.py,e.x,e.y))&&(!best||d<best[0]))best=[d,e]}
 if(best){const e=best[1];{log('warn',`${mName(e)}發現了隊伍，衝了過來！`,0,'dt');engage(e,true);return true}}return false}
function movePlayer(x,y){S.px=x;S.py=y;A.mvG=S.gt;emit('move');S.sitIdle=false;A.trail.unshift([x,y]);if(A.trail.length>10)A.trail.length=10}
function stepToward(m){let p=A.chase;
 if(!p||!p.length||A.chaseFor!==m.uid||cheb(p[p.length-1][0],p[p.length-1][1],m.x,m.y)>1){p=bfs(A.W,S.px,S.py,(x,y)=>cheb(x,y,m.x,m.y)<=1&&!(x===m.x&&y===m.y));A.chase=p;A.chaseFor=m.uid}
 if(!p||!p.length)return false;mcPinBack(m);const n=p.shift();movePlayer(n[0],n[1]);return true}
// 走一步：斜走時兩側都要能走，和找路的規則一樣；不然會鑽進出不來的角落
const canGo=(W,x,y,dx,dy)=>walkable(W,x+dx,y+dy)&&(!dx||!dy||walkable(W,x+dx,y)&&walkable(W,x,y+dy));
// 被障礙擋住時找一次路，記下來照著走，目標移動超過 2 格才重找
function monStep(m,tx=S.px,ty=S.py){const Wd=A.W;
 if(m.pth){const n=m.pth[0];if(n&&cheb(m.ptX,m.ptY,tx,ty)<=2&&cheb(n[0],n[1],m.x,m.y)===1&&!(n[0]===S.px&&n[1]===S.py)&&canGo(Wd,m.x,m.y,n[0]-m.x,n[1]-m.y)){m.pth.shift();m.x=n[0];m.y=n[1];return}m.pth=null}
 let best=null,bd=cheb(m.x,m.y,tx,ty);
 for(const[dx,dy]of DIR8){const x=m.x+dx,y=m.y+dy;if(!canGo(Wd,m.x,m.y,dx,dy)||(x===S.px&&y===S.py))continue;const d=cheb(x,y,tx,ty);if(d<bd){bd=d;best=[x,y]}}
 if(!best&&!(m.ptN>S.gt)){const p=bfs(Wd,m.x,m.y,(x,y)=>cheb(x,y,tx,ty)<=1&&!(x===S.px&&y===S.py),800);if(p&&p.length){best=p.shift();m.pth=p;m.ptX=tx;m.ptY=ty}else m.ptN=S.gt+1.5}
 if(best){m.x=best[0];m.y=best[1]}}
function giveUp(m){m.ign=S.gt+60;log('sys',`找不到通往${mName(m)}的路，改找別的獵物。`);A.mon=null;clearCasts();if(S.running)enterSearch();else A.ph='idle'}
function worldStep(dt){if(!A.W)return;A.wT=(A.wT||0)+dt;A.nT=(A.nT||0)+dt;A.bT=(A.bT||0)+dt;
 for(const e of A.mons)if(e.dead){e.rt-=dt;if(e.rt<=0){const s=spawnSpot(A.W,true);Object.assign(e,{dead:false,x:s[0],y:s[1],hx:s[0],hy:s[1],kind:Math.random()<eliteP()?'elite':'normal',var:rollVar(MON[e.id].el),ign:0,splashed:false,hp:undefined,max:undefined});e.affix=e.kind==='elite'?pick(Object.keys(AFX)):null}}
 if(A.wT>=2.5){A.wT=0;if(A.mons.some(e=>e.slave))A.mons=A.mons.filter(e=>!e.slave||!e.dead&&(e===A.mon||A.pk&&A.pk.includes(e)));for(const e of A.mons){if(e.dead||e===A.mon||e.kind==='boss'||Math.random()>.25||A.pk&&A.pk.includes(e))continue;const[dx,dy]=DIR8[F(Math.random()*4)],x=e.x+dx,y=e.y+dy;
  if(walkable(A.W,x,y)&&A.W.R[y*A.W.w+x]&&Math.abs(x-e.hx)<=3&&Math.abs(y-e.hy)<=3&&!(x===S.px&&y===S.py)){e.x=x;e.y=y}}}
 if(A.bT>=5){A.bT=0;checkBoss(false)}
 if(Q||A.nT<.26)return;A.nT=0;
 for(const o of A.npcs){if(o.wait>0){o.wait--;continue}if(o.path.length){const n=o.path.shift();o.x=n[0];o.y=n[1];if(!o.path.length)o.wait=15+F(Math.random()*50);continue}
  const d=pick(A.W.spots);if(cheb(d[0],d[1],o.x,o.y)>22){o.wait=2;continue}const p=bfs(A.W,o.x,o.y,(x,y)=>x===d[0]&&y===d[1],2500);if(p&&p.length<=45)o.path=p;else o.wait=4}}
function walkStep(dt){if(!A.walk||!A.walk.length)return;A.wk=(A.wk||0)+dt;const wsp=.2*mvK();while(A.wk>=wsp&&A.walk.length){A.wk-=wsp;const n=A.walk.shift();movePlayer(n[0],n[1])}
 if(!A.walk.length){A.wk=0;const p=A.walkPortal;if(p&&S.px===p.x&&S.py===p.y){A.walkPortal=null;const from=S.map;log('sys',`踏進傳送點的光芒……`);enterMap(p.to,from);log('sys',`眼前換成了${MAPS[S.map].n}的景色。`)}}}
function areaName(){const Wd=A.W;if(!Wd)return'';let best=null,bd=inCity()?14:20;for(const[n,x,y]of Wd.areas){const d=Math.hypot(x-S.px,y-S.py);if(d<bd){bd=d;best=n}}return best||(inCity()?'城內':'荒野')}
// 算出這隻魔物的血量與倍率（菁英、變種、獵場特色、隊伍人數）；被波及和正面開打都用同一套。先前被波及過的保留剩餘血量比例
function prepMon(e){const T=MON[e.id],n=living().length;
 Object.assign(e,{n,who:living().map(aid),dmgBy:e.splashed&&e.dmgBy||{},hpM:1,atkM:1,defM:1,aspd:1.8,spd:SPD[T.sh]*(e.kind==='boss'||e.tw?1:MOB_SPD(T.lv)),expM:1});
 if(e.kind==='elite'){const a=AFX[e.affix];e.hpM=a.hp*(e.tw?1:ELITE_HP(T.lv));e.atkM=a.atk||1.2;e.defM=a.def||1;e.aspd*=a.aspd||1;e.spd*=a.spd||1;e.expM=e.tw?3:eliteX(T.lv)}
 if(e.slave){e.hpM*=RO.sv.hp;e.expM*=RO.sv.exp}
 if(e.kind!=='boss'&&!e.tw)e.atkM*=MOB_ATK(T.lv);if(e.kind==='boss'&&!e.tw)e.var=null;if(e.var&&!e.tw){e.hpM*=1.3;e.expM*=1.5}
 if(e.kind==='boss'){const bf=BOSS_F[e.id]||[1,1];e.hpM=BOSS.hp*bf[0]*(e.tw?1:bossHpF(T.lv)*RO.hpK(T.lv));e.atkM=BOSS.atk*bf[1]*(e.tw?1:bossAtkF(T.lv)*RO.atkK);e.defM=BOSS.def;e.aspd=BOSS.aspd;e.expM=10;e.eL=T.lv;
  if(!e.tw){if(n<2)e.hpM*=BOSS.soloHp;const v=e.eL=bossSyn(T.lv);if(v>T.lv){e.hpM*=mHP0(v)*bossHpF(v)/(mHP0(T.lv)*bossHpF(T.lv));e.atkM*=mATK(v)*bossAtkF(v)/(mATK(T.lv)*bossAtkF(T.lv))}}}
 e.hpM*=(e.kind==='boss'?1:(mft().hp||1))*(1+(e.kind==='boss'?BOSS.pt:S.pt?PT_HP:mcHp(T.lv,n))*(n-1));e.atkM*=1+(S.pt||e.kind==='boss'||e.tw?PT_ATK:mcAtk(T.lv))*(n-1);if(mcUp(e))e.aspd*=mcAsp(T.lv);
 const mx=R((e.kind==='boss'||e.tw?mHP0:mHP)(T.lv)*e.hpM),keep=e.splashed&&e.hp>0&&e.hp<e.max?e.hp/e.max:1;e.max=mx;e.hp=Math.max(1,R(mx*keep))}
// 怪物多減益共存：破防(def)、易傷(taken)、弱攻(atk)、緩速(slow)、致盲(blind) 各自獨立倒數不互蓋
const DEB_N={def:'破防',taken:'易傷',atk:'弱攻',slow:'緩速',blind:'致盲'};
const mDeb=(m,k)=>m&&m.debs&&m.debs[k]&&m.debs[k].t>0?m.debs[k].v:0;
const mHasDeb=m=>!!(m&&m.debs&&Object.values(m.debs).some(o=>o.t>0));
function mAddDeb(m,deb,dur){if(!m||!deb)return;const L=m.debs||(m.debs={});for(const k in deb){const v=deb[k];if(!(v>0))continue;const o=L[k];L[k]={v:o&&o.t>0?Math.max(o.v,v):v,t:dur}}}
function mTickDeb(m,dt){if(!m||!m.debs)return;for(const k in m.debs){m.debs[k].t-=dt;if(m.debs[k].t<=0)delete m.debs[k]}}
const BOSS_AGGRO=6;
function bossWake(m){if(!m||m.kind!=='boss'||m.angry)return;m.angry=true;const T=MON[m.id];log('warn',`⚠ ${S.name}一行人與首領${T.n}（Lv.${T.lv}）正面交鋒！`,1);emit('bossFx',{kind:'wake',m,name:`${T.n} 怒吼迎戰！`,el:mEl(m)})}
function engage(e,forced){if(e.kind==='boss'&&!e.tw)bossSwap();const T=MON[e.id],dist=cheb(e.x,e.y,S.px,S.py);
 const bossNear=e.kind!=='boss'||!!forced||!!e.tw||(dist<=BOSS_AGGRO&&(dist<=1||los(A.W,S.px,S.py,e.x,e.y)));
 Object.assign(e,{ft:0,fl:0,aoeM:1,bbuf:null,mAcc:0,atkT:e.kind==='boss'||e.tw?1:MOB_HIT,skT:e.kind==='boss'?BOSS.sk:8,rT:BOSS.crush,regT:0,bsh:0,bshMax:0,bshT:0,bshTot:0,bshCd:16,bChg:null,eBurst:false,taunt:null,debs:{},angry:e.kind==='boss'?bossNear:!!T.ag||!!forced||e.kind!=='normal'});prepMon(e);A.bfT=9;
 e.chg=0;e.cT=e.kind==='elite'?e.tw?rnd(4,7):rnd(...RO.chg)+(mft().elite?1.4:0):0;e.led=0;e.sm=0;e.ph2=false;e.rage=false;e.splashed=false;e.opened=false;e.skN=null;A.fU=0;e.dist=dist;
 A.mon=e;A.ph='fight';A.mv=.3;A.thr={};mcRegroup(e);mcPinBack(e);A.chase=null;A.walk=[];A.walkPortal=null;clearCasts(true);
 if(e.kind==='boss'){log('warn',e.angry?`⚠ ${S.name}一行人與首領${T.n}（Lv.${T.lv}）正面交鋒！`:`⚠ ${S.name}鎖定了 ${dist} 步外巢穴中的首領${T.n}（Lv.${T.lv}），朝巢穴前進。`,e.angry?1:0,e.angry?'':'dt');if(e.angry)emit('bossFx',{kind:'wake',m:e,name:`${T.n} 怒吼迎戰！`,el:mEl(e)})}
 else if(e.kind==='elite')log('warn',`✦ ${e.dist} 步外，菁英 ${mName(e)}（Lv.${T.lv}）擋住了去路。`,0,'dt');
 else if(!forced)log('battle',`${e.dist} 步外有隻${T.n}（Lv.${T.lv}），${S.name}朝牠走去。`);
}
function onMapClick(x,y){
 if(!S||!A.W)return;if(S.running){emit('toast','冒險中無法手動移動，先按「暫停冒險」');return}
 if(A.ph==='travel'||A.ph==='dead')return;const Wd=A.W;if(x<0||y<0||x>=Wd.w||y>=Wd.h)return;
 if(Wd.svc){const k=Object.keys(Wd.svc).find(k=>cheb(Wd.svc[k][0],Wd.svc[k][1],x,y)<=1);if(k){walkToSvc(k,true);return}}
 let e=A.mons.find(m=>!m.dead&&m.x===x&&m.y===y);if(!e){let bd=2;for(const m of A.mons){if(m.dead)continue;const d=cheb(m.x,m.y,x,y);if(d<bd){bd=d;e=m}}if(e&&walkable(Wd,x,y)&&cheb(e.x,e.y,x,y)>0&&!A.mons.some(m=>!m.dead&&m.x===x&&m.y===y))e=Math.hypot(e.x-x,e.y-y)<1.1?e:null}
 if(e){engage(e,false);log('sys',`${S.name}朝${mName(e)}衝了過去。`);return}
 if(!walkable(Wd,x,y)){emit('toast','那裡是障礙物，過不去');return}
 const p=bfs(Wd,S.px,S.py,(a,b)=>a===x&&b===y);if(!p){emit('toast',x===S.px&&y===S.py?'已經在這裡了':'走不到那裡');return}
 A.mon=null;clearCasts();A.ph='idle';A.walk=p;A.wk=0;A.walkPortal=Wd.portals.find(q=>q.x===x&&q.y===y)||null;
}

/* ---------- 冒險流程 ---------- */
const isSupCast=c=>!!c&&(c.ac.type==='heal'||c.ac.type==='revive');
function clearCasts(keepSup){for(const k in A.rt){const r=A.rt[k];if(keepSup&&isSupCast(r.cast))continue;if(r.cast&&isSupCast(r.cast)){const id=r.cast.ac.id;if(r.cd[id]>0)r.cd[id]=0}r.cast=null;r.act=keepSup?Math.min(r.act||0,.05):0}}
// 「這趟收穫」的起點：出發時和按「重新計算」時都從這裡重新算起
const newRun=()=>({t:0,b:0,j:0,k0:S.st.kills,e0:S.st.elite,d0:S.st.deaths,z0:S.zeny,rares:[],l0:S.blv,jl0:S.jlv,lx:0,led:{}});
function startRun(){
 if(S.running)return;S.running=true;A.runD=0;S.run=newRun();log('sys',`${S.name}整裝出發，出發冒險。`);if(A.ph!=='travel'){A.walk=[];A.walkPortal=null}
 if(A.ph==='travel'||A.ph==='dead'||A.ph==='fight'||A.ph==='loot')return;
 if(inCity()){A.ph='town';A.t=.6}else if(S.pt&&S.map!==S.pt.map){S.hunt=S.pt.map;travel(S.pt.map)}else{if(S.hunt!==S.map){S.hunt=S.map;log('sys',`就在${MAPS[S.map].n}冒險吧。`)}enterSearch()}
}
function stopRun(msg){if(!Q&&typeof snapFlush==='function')snapFlush();S.running=false;if(A.ph!=='travel')A.walk=[];if(A.ph!=='travel'&&A.ph!=='dead'){A.ph='idle';A.mon=null;clearCasts()}log('sys',msg||'冒險暫停，原地待命。')}
const busy=()=>A.ph==='dead'||S.hp<=0||(A.ph==='travel'&&A.tp);
function travel(to){pkClear('隊伍離開了');A.ph='travel';A.to=to;A.mon=null;A.chase=null;A.walk=[];A.walkPortal=null;clearCasts();
 // 回城與前往獵場一律直接傳送（1.5 秒），不用走路；手動走到地圖邊緣的傳送點仍可一張一張走
 A.tp=true;A.t=1.5;log('sys',CITY(to)?`握緊歸城聖牌，身影化成光點飛回${MAPS[to].n}……`:`踏上傳送陣，光芒一閃，前往${MAPS[to].n}……`,0,'dt')}
function planLeg(){const rt=route(S.map,A.to),hop=rt&&rt[1],p=!hop?null:A.W.portals.find(q=>q.to===hop);
 const path=!p?null:S.px===p.x&&S.py===p.y?[]:bfs(A.W,S.px,S.py,(x,y)=>x===p.x&&y===p.y);
 if(!path){A.tp=true;A.t=2;return}A.walk=path;A.wk=0;A.walkPortal=p}
function travelStep(dt){A.wk=(A.wk||0)+dt;const wsp=.2*mvK();while(A.wk>=wsp&&A.walk.length){A.wk-=wsp;const n=A.walk.shift();movePlayer(n[0],n[1])}
 if(A.walk.length)return;A.wk=0;const p=A.walkPortal,from=S.map;A.walkPortal=null;enterMap(p.to,from);
 if(S.map===A.to)arrive(true);else{log('sys',`途經${MAPS[S.map].n}，繼續朝${MAPS[A.to].n}前進。`);planLeg()}}
function arrive(walked){if(!walked)enterMap(A.to);log('sys',`來到了${MAPS[S.map].n}。`,0,'dt');if(!S.running){A.ph='idle';return}if(inCity()){A.ph='town';A.t=A.fleeW||1;A.fleeW=0}else enterSearch()}
function enterSearch(fast){if(checks()||auBossHunt()||auRun())return;A.ph='search';A.t=pkBusy()?0:fast?.04:rnd(.08,.16)}
// ── 超重：負重超過 OVW 時，全隊移動變慢、放不出技能、HP 和 SP 不會自然回復；藥水照常可用，在城裡不受影響 ──
// 每 0.5 秒（遊戲時間）算一次負重，其他地方只看旗標；離線的簡化模擬不帶這個旗標，另外用 OVW_K 換算
const OVW=.9,OVW_SLOW=2,over=()=>!!(A&&A.ovw),mvK=()=>over()?OVW_SLOW:1;
function ovCheck(){if(A.ovT!=null&&S.gt>=A.ovT&&S.gt-A.ovT<.5)return;A.ovT=S.gt;const v=!inCity()&&wt()>der().cap*OVW;if(v===!!A.ovw)return;A.ovw=v;
 if(v){if(!Q){snapFlush();log('warn',`行囊超過 ${OVW*100}%，全隊被壓得喘不過氣：移動變慢、放不出技能、HP 和 SP 不會自然回復。`,1);notify('warn','超重了','移動變慢、不能放技能、不會自然回復','ovw',60000)}}
 else if(!Q&&!inCity())log('sys','行囊輕了，大家的腳步恢復正常。')}
function usable0(x,ch,id){return usable(x,ch,id)}
function usable(x,ch,id){if(over())return 0;const sk=SK[id],lv=ch.skills[id];if(!sk||!lv||!skOK(sk,ch))return 0;{const s=setOf(x),r=s&&s.skA[id];if(r&&!r.on&&!(auList(x)&&skCastable(sk)))return 0}if(x.sp<spCost(x,sk,lv))return 0;if((rt(x).cd[id]||0)>0)return 0;if(sk.magic&&sk.aoe&&(rt(x).brkT||0)>S.gt)return 0;return lv}
const skHasSh=sk=>!!(sk&&(sk.absorb||sk.absorbHp||sk.pabsorb||sk.pabsorbHp));
const skPureSh=sk=>!!(sk&&(sk.absorb||sk.absorbHp)&&(!sk.eff||!Object.keys(sk.eff(1)).length));
const hasShBuff=x=>{for(const k in x.buffs)if(x.buffs[k]>0&&skHasSh(SK[k]))return true;for(const k in S.pbuffs)if(S.pbuffs[k]&&S.pbuffs[k].t>0&&skHasSh(SK[k]))return true;return false};
function castBuffs(who,m){
 for(const x of who){const ch=chOf(x),dx=der(ch),set=setOf(x),rx=rt(x);
  if(rx.shId&&x.buffs[rx.shId]&&skPureSh(SK[rx.shId])&&!rx.absorb){delete x.buffs[rx.shId];rx.shId=null}
  for(const id in ch.skills){const sk=SK[id];if(!sk||!(sk.buff||sk.pbuff))continue;const lv=usable(x,ch,id);if(!lv)continue;
   const psh=!!(sk.pabsorb||sk.pabsorbHp),ssh=!!(sk.absorb||sk.absorbHp),bossF=!!(m&&m.kind==='boss');
   if(sk.buff&&x.buffs[id]>(bossF?3:0)&&!(ssh&&!rx.absorb))continue;
   if(sk.pbuff&&S.pbuffs[id]&&S.pbuffs[id].t>(bossF?3:0)&&!(psh&&living().some(y=>!rt(y).absorb)))continue;
   if(set){const c=spCost(x,sk,lv),r=set.skA[id];if(set.buffSp&&(x.sp-c)/dx.maxsp*100<set.buffSp)continue;
    // 指定了對象的增益只在遇到那種怪物時施放；首領戰中會自動維持增益不斷檔；一般戰沒開「也補增益」時只在破盾重補
    const fr=set.buffIn||bossF||skHasSh(sk),cx=r&&skCtx(x,null,m);if(r?!skSets(r).some(q=>(m?fr||skIn(q):!skLim(q))&&skOne(q,sk,lv,x,dx,m,cx)):m&&!fr)continue}
   x.sp-=spCost(x,sk,lv);if(sk.cd)rx.cd[id]=sk.cd;skSt(x,id,1);const du=R(bDur(sk,lv)*dx.buffDur);
   if(sk.pbuff)S.pbuffs[id]={t:du,lv};else x.buffs[id]=du;
   if(sk.absorb){rx.absorb=Math.max(rx.absorb||0,R(dx.matk*sk.absorb(lv)));if(skPureSh(sk))rx.shId=id}
   if(sk.absorbHp){rx.absorb=Math.max(rx.absorb||0,R(dx.maxhp*sk.absorbHp(lv)));if(skPureSh(sk))rx.shId=id}
   if(sk.pabsorb){const v=R(dx.matk*sk.pabsorb(lv));for(const y of living()){const ry=rt(y);ry.absorb=Math.max(ry.absorb||0,v)}}
   if(sk.pabsorbHp){const v=R(dx.maxhp*sk.pabsorbHp(lv));for(const y of living()){const ry=rt(y);ry.absorb=Math.max(ry.absorb||0,v)}}
   log(x===S?'skill':'party',`${nmOf(x)}${sk.pbuff?'為全隊':''}展開「${sk.n}」：${sk.desc(lv)}，維持 ${du} 秒。`);if(x===S||sk.pbuff)emit('buff',id);emit('cast',aid(x),id,sk.pbuff?squad().filter(c=>!c.dead).map(aid):[aid(x)])}}
}
// 戰術反制：首領開始大招／破甲重擊蓄力預警時，隊內坦克與輔助若護盾或減傷技能就緒，立即搶先開盾迎擊
const BOSS_REACT_SK=new Set(['aegis','holyWard','ironOrder','devotion','shield','mshield','decoyGuard','holyBarrier','wall','sanctuary']);
function bossReact(m){
 if(!m||m.kind!=='boss')return;
 for(const x of living()){
  const ch=chOf(x),set=setOf(x),rx=rt(x);
  if(rx.cast||set&&!set.autoBuff)continue;
  const dx=der(ch);
  for(const id of BOSS_REACT_SK){
   const sk=SK[id];if(!sk||!ch.skills[id])continue;const lv=usable(x,ch,id);if(!lv)continue;
   const psh=!!(sk.pabsorb||sk.pabsorbHp),ssh=!!(sk.absorb||sk.absorbHp);
   const needSh=psh?living().some(y=>!rt(y).absorb):ssh?!rx.absorb:false;
   const needBuf=sk.pbuff?!(S.pbuffs[id]&&S.pbuffs[id].t>5):!(x.buffs[id]&&x.buffs[id]>5);
   if(!needSh&&!needBuf)continue;
   if(set){const c=spCost(x,sk,lv),r=set.skA[id];if(set.buffSp&&(x.sp-c)/dx.maxsp*100<set.buffSp)continue;if(r&&!ruleOK(r,sk,lv,x,dx,m,skCtx(x,null,m)))continue}
   x.sp-=spCost(x,sk,lv);if(sk.cd)rx.cd[id]=sk.cd;skSt(x,id,1);const du=R(bDur(sk,lv)*dx.buffDur);
   if(sk.pbuff)S.pbuffs[id]={t:du,lv};else x.buffs[id]=du;
   if(sk.absorb){rx.absorb=Math.max(rx.absorb||0,R(dx.matk*sk.absorb(lv)));if(skPureSh(sk))rx.shId=id}
   if(sk.absorbHp){rx.absorb=Math.max(rx.absorb||0,R(dx.maxhp*sk.absorbHp(lv)));if(skPureSh(sk))rx.shId=id}
   if(sk.pabsorb){const v=R(dx.matk*sk.pabsorb(lv));for(const y of living()){const ry=rt(y);ry.absorb=Math.max(ry.absorb||0,v)}}
   if(sk.pabsorbHp){const v=R(dx.maxhp*sk.pabsorbHp(lv));for(const y of living()){const ry=rt(y);ry.absorb=Math.max(ry.absorb||0,v)}}
   log(x===S?'skill':'party',`✦ ${nmOf(x)}看穿首領蓄力，搶先${sk.pbuff?'為全隊':''}展開「${sk.n}」迎擊！`,1);
   if(x===S||sk.pbuff)emit('buff',id);emit('cast',aid(x),id,sk.pbuff?squad().filter(c=>!c.dead).map(aid):[aid(x)]);
   emit('pop','搶盾迎擊',x===S?'hero':aid(x),'heal');
   break;
  }
 }
}
// 誰的 SP 太低時全隊要停下來休息：主角一定算；傭兵只有「只用技能」的才算，其他人沒 SP 就先普攻
const restSP=x=>x===S||!x.mc||x.set.skOnly;
function checks(){
 autoBuffs();const d=der(),bz=pkBusy();let tire=false;
 const wl9=d.cap*S.set.wtPct/100;
 const plNow=S.set.tidy?bagPlan():[],canClr=clrW(plNow)>=d.cap*CLR_MIN;
 if(S.set.ovAct==='stop'&&wt()>=d.cap*S.set.pickPct/100&&ovStuck(plNow)){A.ovStop=1;log('warn',`負重到了 ${S.set.pickPct}%，回城也清不出空間，依行動方針回${MAPS[svcCity()].n}停止掛機。`,1);travel(svcCity());return true}
 if(wt()>=wl9&&!(S.set.autoSell&&S.set.tidy&&canClr))notify('warn','行囊快滿了',storUsed()>=storCap()?'倉庫已滿，沒有可以再清掉的物品；超過 90% 會有懲罰，請整理行囊或倉庫':'沒有可以賣或存的物品；超過 90% 會有懲罰，請到行囊整理','bag',300000);
 if(S.set.autoSell&&wt()>=(bz?Math.max(wl9,d.cap*OVW):wl9)&&S.set.tidy&&canClr){log('warn',`行囊快塞不下了（超過 ${S.set.wtPct}%），先回${MAPS[svcCity()].n}整理行囊。`);notify('warn','行囊快滿了',`負重超過 ${S.set.wtPct}%，先回城整理`,'bag');travel(svcCity());return true}
 if(S.set.tidy&&S.set.storFull==='stop'&&storUsed()>=storCap()&&plNow.some(q=>q.r==='stor'&&!q.kr&&!q.pot&&q.up!==2&&!S.stor[q.k])){log('warn',`倉庫已滿（${storCap()} 格），回${MAPS[svcCity()].n}停止掛機。`);travel(svcCity());return true}
 if(supCheck())return true;
 if(!over())for(const x of living()){const dx=x===S?d:der(chOf(x));
  if(restSP(x)&&x.sp/dx.maxsp*100<S.set.rest||x.hp/dx.maxhp*100<S.set.restHp||restSP(x)&&x.sp<skNeed(dx,x)){
   if(bz){tire=true;if(!A.tire)log('sys',`${x===S?S.name:x.name}想歇口氣，但還有 ${bz} 隻魔物圍著，先把牠們打完。`);break}
   A.ph='rest';A.tire=false;log('sys',x===S?`${S.name}席地而坐，喘口氣。`:`${x.name}有點撐不住，全隊停下來歇腳。`);mcRegroup();return true}}
 A.tire=tire;
 castBuffs(living().filter(x=>(setOf(x)||S.set).autoBuff));
 return false;
}
const mName=m=>{const n=(m.var?VARN[m.var]:'')+MON[m.id].n;return m.kind==='boss'?`【首領】${n}`:m.kind==='elite'?`【${m.affix}】${n}`:n};
function thr(x,v){const k=aid(x);A.thr[k]=(A.thr[k]||0)+v}
function target(m){
 if(m.taunt&&m.taunt.t>0){const t=byId(m.taunt.who);if(t&&alive(t))return t}
 if(m.iniT>0&&m.ini&&alive(m.ini))return m.ini;
 let best=null,bv=0;for(const y of living()){const v=A.thr[aid(y)]||0;if(v>bv){bv=v;best=y}}
 if(best)return best;
 if(m.ini&&alive(m.ini))return m.ini;
 return formOrder().find(alive)||living()[0]||S;
}
// 無屬性的技能改用武器的屬性
const skEl=(sk,d)=>sk.el==='無'?(d.el||'無'):sk.el;
function decide(x,ch,d,m,D){
 if(auList(x))return decideList(x,ch,d,m,D);
 const all=living(),n=all.length,hf=y=>y.hp/D.get(aid(y)).maxhp;
 const low=all.reduce((a,y)=>hf(y)<hf(a)?y:a,all[0]),lf=hf(low);
 // 自己的技能要另外符合「技能規則」的條件；補血技能有設定 HP 條件時，用玩家設的門檻
 const set=setOf(x),me=!!set,A_=me?set.skA:{},cx=me?skCtx(x,D,m):null,usable=(x,ch,id)=>{const lv=usable0(x,ch,id),r=A_[id];return lv&&r&&!ruleOK(r,SK[id],lv,x,d,m,cx)?0:lv},hit=id=>{const r=A_[id];return r&&(r.or?skHit(r,SK[id],ch.skills[id],x,d,m,cx):r)},hAt=(id,v)=>{const r=hit(id);return!r?v:r.hp<100?r.hp/100:r.tl<100?Math.max(v,r.tl/100+.001):v};
 const healer=x===S||(ch.adv&&ch.route==='sup'),hth=healer?.78:.35;
 if(downs().length>0&&usable(x,ch,'revive'))return{type:'revive',id:'revive',range:99};
 if(lf<hAt('rally',.68)&&usable(x,ch,'rally'))return{type:'heal',id:'rally',range:99};
 if((lf<hAt('miracle',.55)||downs().length>0||(lf<.82&&all.filter(y=>y.ail).length>=2))&&usable(x,ch,'miracle'))return{type:'heal',id:'miracle',range:99};
 if((lf<hAt('victory',.62)||all.filter(y=>y.ail).length>=2)&&usable(x,ch,'victory'))return{type:'heal',id:'victory',range:99};
 if(healer&&((q=>q&&(q.hp<100||q.tl<100))(hit('mass'))?lf<hAt('mass',0):all.filter(y=>hf(y)<.85).length>=2)&&usable(x,ch,'mass'))return{type:'heal',id:'mass',range:99};
 {const h=['heal2','heal1'].find(i=>lf<hAt(i,hth)&&usable(x,ch,i));if(h)return{type:'heal',id:h,range:99,tgt:me?tmLow(hit(h),x,cx):low}}
 // 純減益與群體牽制技能（坦克優先群挑牽制，輔助優先補尚未生效的減益）
 const tankRole=ch.adv?ch.route==='tank':ch.cls==='sw';
 for(const id in ch.skills){const sk=SK[id];if(!sk||!sk.debuff)continue;const lv=usable(x,ch,id);if(!lv)continue;
  const needTaunt=sk.tauntD&&n>1&&m.angry&&(target(m)!==x||(A.pk||[]).some(e=>!e.dead&&target(e)!==x));
  const needDeb=sk.deb&&Object.keys(sk.deb(lv)).some(k=>!(m.debs&&m.debs[k]&&m.debs[k].t>1.5));
  if(needTaunt||needDeb)return{type:'debuff',id,range:sk.range||9}}
 if(n>1&&m.angry&&tankRole&&target(m)!==x&&usable(x,ch,'taunt'))return{type:'taunt',id:'taunt',range:SK.taunt.range};
 const el=mEl(m);const fl=flatDef(MON[m.id].lv,m.defM)*(1-d.crit/100),net=v=>Math.max(v*.15,v*d.dmgMul*.6-fl);const only=me&&set.skOnly,pureSup=ch.adv&&ch.route==='sup';let best=null,bv=only?-1:(net(d.atk*elm(d.el,el))+(d.falconP?d.falconP*net(d.atk*d.falconM*elm(d.el,el)):0))/d.aspd; // 比較每秒傷害：普攻看攻速（含獵鷹追擊期望），技能看詠唱加施放間隔
 for(const id in ch.skills){const sk=SK[id];if(!sk||!isAtk(sk))continue;const lv=usable(x,ch,id);if(!lv)continue;
  if(pureSup&&x.sp-spCost(x,sk,lv)<d.maxsp*.45)continue; // 二轉純輔助保留 SP 給治療、護盾與減益
  if(!only&&m.kind==='normal'&&!(q=>q&&(q.sp||q.spg))(hit(id))&&x.sp-spCost(x,sk,lv)<d.maxsp*SP_KEEP)continue; // 打一般怪時保留 SP，避免一直坐下休息
  let v=net(skMul(sk,lv)*(d.ct==='mg'?ctMul(d,m,sk):1)*elm(skEl(sk,d),el)*(sk.magic?d.matk*d.mMul:d.atk));{const ct=skCast(sk,lv,d);v/=ct>.05?ct+Math.max(.6,d.aspd*.6):Math.max(.5,d.aspd*.6)}
  if(sk.deb&&Object.keys(sk.deb(lv)).some(k=>!mDeb(m,k)))v*=1.6;
  if(sk.aoe){const c=A.mons.filter(e=>e!==m&&!e.dead&&e.kind!=='boss'&&inAoe(e,m)).length;v*=1+sk.aoe(lv)*Math.min(c,4)}
  if(sk.exec&&m.max&&m.hp/m.max<.3)v*=sk.exec;
  if(sk.tauntD&&n>1&&target(m)!==x)v*=3;
  if(sk.thr&&tankRole&&n>1&&target(m)!==x)v*=2.5;
  if(v>bv){bv=v;best=id}}
 return best?{type:'skill',id:best,range:SK[best].range}:atkOr(x,ch,d,m,D);
}
// 詠唱感應：附近的主動魔物察覺到有人在詠唱就衝過去；離前排近的還是可能被前排拉住
function castSense(x,m,sk){if(!MGK.sense||m.kind==='boss')return;const p=mcAt(x);for(const e of [m,...A.mons]){if(e.dead||e.kind==='boss'||!MON[e.id].ag||cheb(e.x,e.y,p[0],p[1])>MGK.sense)continue;
 if(e===m)m.angry=true;else if(sk.aoe&&!A.pk.includes(e)&&!A.tire)pkJoin(e,'感應到詠唱，衝了過來。')}}
function begin(x,ch,d,ac,m,D){
 const r=rt(x);
 if(ac.type==='wait'){r.act=.25;return}   // 只用技能：等 SP 或冷卻
 if(ac.type==='atk'){skSt(x,'atk',1);const hr=calc(d,false,1,d.el,m);hitMon(x,d,hr,m,'',1,'atk');
  if(!hr.miss&&m.hp>0&&d.falconP&&Math.random()<d.falconP){const fr=calc(d,false,d.falconM,d.el,m);fr.h=d.falconH||3;skSt(x,'falcon',1);hitMon(x,d,fr,m,'獵鷹突擊',1,'falcon')}
  r.act=d.aspd;return}
 const sk=SK[ac.id],lv=ch.skills[ac.id];x.sp-=spCost(x,sk,lv);if(sk.cd)r.cd[ac.id]=sk.cd;
 const ct=skCast(sk,lv,d);
 if(ct>.05){r.cast={ac,t:ct,tot:ct};if(sk.magic&&m&&isAtk(sk)&&!A.tw)castSense(x,m,sk);
  if(ac.type==='revive')log('skill',`✦ ${nmOf(x)}開始施展「${sk.n}」……（${ct.toFixed(1)} 秒）`,1);
  else if(x===S)log('skill',ac.type==='heal'||!m?`${S.name}吟唱「${sk.n}」……（${ct.toFixed(1)} 秒）`:`${S.name}對準${mName(m)}吟唱「${sk.n}」……（${ct.toFixed(1)} 秒）`)}
 else{execAct(x,ch,d,ac,m,D);r.act=Math.max(.5,d.aspd*.6)}
}
function execAct(x,ch,d,ac,m,D){
 const sk=SK[ac.id],lv=ch.skills[ac.id];skSt(x,ac.id,1);if(setOf(x))auUsed(x,ac.id,m);
 switch(ac.type){
 case'skill':{let mul=skMul(sk,lv);const ex=sk.exec&&m.max&&m.hp/m.max<.3;if(ex)mul*=sk.exec;const res=calc(d,sk.magic,mul,skEl(sk,d),m,sk);res.h=hitsOf(sk,lv);hitMon(x,d,res,m,sk.n,sk.thr||1,ac.id);
  if(!res.miss){if(ex)log(cat(x),`${mName(m)}已經搖搖欲墜，「${sk.n}」的威力大增！`,0,'hit');
   if(sk.drain){const v=Math.min(d.maxhp-x.hp,R(res.d*sk.drain(lv)));if(v>0){x.hp+=v;skSt(x,ac.id,0,0,v);emit('pop','+'+v,x===S?'hero':aid(x),'heal')}}
   if(sk.aoe)aoeHit(x,m,R(res.d*sk.aoe(lv)*(d.ct==='ar'?CTR.ar.aoe:1)),sk.n,ac.id)}
  if(!res.miss){if(sk.deb){mAddDeb(m,sk.deb(lv),sk.dDur);log(cat(x),`${mName(m)}被「${sk.n}」削弱了。`,0,'hit')}
   if(sk.tauntD&&living().length>1)m.taunt={who:aid(x),t:sk.tauntD(lv)}}
  break}
 case'debuff':{const ts=[m];if(sk.aoeDeb)for(const e of A.pk||[])if(e!==m&&!e.dead)ts.push(e);
  const db=sk.deb?sk.deb(lv):null,mxT=Math.max(0,...Object.values(A.thr||{})),curT=(A.thr||{})[aid(x)]||0;
  const thv=sk.thr?Math.max((d.maxhp*.25+50)*d.threat*(1+lv*.08),sk.tauntD?Math.max(0,mxT*1.15-curT)+(d.maxhp*.15)*d.threat:0):0;
  for(const e of ts){if(db)mAddDeb(e,db,sk.dDur);if(e.kind==='boss'&&!e.angry)bossWake(e);if(sk.tauntD&&living().length>1){e.taunt={who:aid(x),t:sk.tauntD(lv)};e.angry=true}}
  if(thv)thr(x,thv);
  const tags=[];if(sk.tauntD&&living().length>1)tags.push('群體挑釁');if(db)for(const k in db)if(DEB_N[k])tags.push(DEB_N[k]);
  log(cat(x),`${nmOf(x)}施放「${sk.n}」${ts.length>1?`震懾了 ${ts.length} 隻魔物`:`壓制了${mName(m)}`}${tags.length?`（${tags.join('・')}）`:''}。`);
  if(x===S)emit('buff',ac.id);else emit('cast',aid(x),ac.id,[aid(x)]);break}
 case'heal':{const ts=sk.all?living():[ac.tgt&&alive(ac.tgt)?ac.tgt:living().reduce((a,y)=>y.hp/D.get(aid(y)).maxhp<a.hp/D.get(aid(a)).maxhp?y:a)];let tot=0;
  for(const y of ts){const mx=D.get(aid(y)).maxhp,cMul=y.ail&&y.ail.curse?1-AIL.curse.v:1,amt=R((sk.ratio?mx*(sk.heal[0]+sk.heal[1]*lv):d.matk*(sk.heal[0]+sk.heal[1]*lv)*(1+d.healP))*cMul),v=Math.max(0,Math.min(amt,mx-y.hp));y.hp+=v;tot+=v;if(sk.cleanse)y.ail=null;if(v>0)emit('pop','+'+R(v),y===S?'hero':aid(y),'heal')}
  if(sk.revAll)for(const c of downs()){standUp(c,.4,.3);log('skill',`✦ ${nmOf(x)}施展「${sk.n}」復活了${c.name}（回復 40% HP）！`,1)}
  if(m)thr(x,tot*.3);ctb(x,2,tot);skSt(x,ac.id,0,0,tot);log(cat(x),`${nmOf(x)}的「${sk.n}」讓${ts.length>1?'全隊':nmOf(ts[0])}回復了 ${R(tot)} HP${sk.cleanse?'並淨化異常':''}。`,!m?1:0);
  emit('cast',aid(x),ac.id,ts.map(aid));
  if(x===S||ts.includes(S))emit('buff',ac.id);break}
 case'revive':{const c=downs()[0];if(c){standUp(c,sk.rev(lv),.3);emit('cast',aid(x),ac.id,[aid(c)]);log('skill',`✦ ${nmOf(x)}施展「${sk.n}」復活了${c.name}（回復 ${R(sk.rev(lv)*100)}% HP）！`,1)}else if(rt(x).cd[ac.id]>0){rt(x).cd[ac.id]=0}break}
 case'taunt':{m.taunt={who:aid(x),t:sk.dur[0]+sk.dur[1]*lv};if(m.kind==='boss'&&!m.angry)bossWake(m);else m.angry=true;const mxT=Math.max(0,...Object.values(A.thr||{})),curT=(A.thr||{})[aid(x)]||0;thr(x,Math.max((d.maxhp*.2+40)*d.threat,Math.max(0,mxT*1.12-curT)+(d.maxhp*.1)*d.threat));if(x===S)emit('buff','taunt');else emit('cast',aid(x),'taunt',[aid(x)]);log(cat(x),`${nmOf(x)}朝${mName(m)}大聲叫陣，把牠的注意力引了過來。`);break}
 }
}
// 輔助派系的隊伍加成：有輔助站著、而且不是在打首領
const supAura=()=>living().length>1&&living().some(x=>{const c=chOf(x);return c.adv&&c.route==='sup'});
// 職業特色的傷害倍率：狂刃戰士看身旁有幾隻，星咒術士的範圍魔法看能波及幾隻
function ctMul(d,m,sk){
 if(m.kind==='boss')return d.ct==='ar'?CTR.ar.boss:1;
 if(d.ct==='sw'){let n=m===A.mon?0:1;for(const e of A.pk||[])if(e!==m&&!e.dead&&e.hp>0)n++;return 1+(CTR.sw.per+d.cu)*Math.min(CTR.sw.max,n)}
 if(d.ct==='mg'&&sk&&allies().length>1){let n=0;if(sk.aoe)for(const e of A.mons)if(e!==m&&!e.dead&&e.kind!=='boss'&&inAoe(e,m)&&++n>=3)break;return(CTR.mg.n[n]+(n>2?d.cu:0))*(m.kind!=='normal'?CTR.mg.elite:1)}
 return 1}
function calc(d,magic,mult,el,m,sk){
 if(d.ct)mult*=ctMul(d,m,sk);if(m.kind!=='boss'&&!m.tw&&supAura())mult*=1+SUPA.dmg;
 const T=MON[m.id],dDef=mDeb(m,'def'),dTk=mDeb(m,'taken');
 if(!magic&&Math.random()>clamp(.85+(d.hit-(T.lv*1.3+5))*.01,.3,.98))return{miss:1};
 let em=elm(el,mEl(m));if(em>1&&d.elAdv)em*=1+d.elAdv;
 const df=T.lv*(magic?.4:.6)*m.defM*(m.bbuf&&m.bbuf.def?1+m.bbuf.def:1)*(1-dDef);
 let v=(magic?d.matk*d.mMul:d.atk)*mult*rnd(.9,1.1)*em*(1-df/(df+60))*d.dmgMul*(1+dTk)*(m.kind!=='normal'?1+(d.eliteDmg||0):1)*(m.kind==='boss'?d.rboss:m.tw?1:d.hb)*(1+(d.vs[T.sh]||0))*(1+(d.ve[mEl(m)]||0)),crit=false;
 if(Math.random()*100<d.crit){crit=true;v*=d.critDmg+(magic?MCRIT:0)}else v=Math.max(v*.15,v-flatDef(T.lv,m.defM*(m.bbuf&&m.bbuf.def?1+m.bbuf.def:1)*(1-dDef)));
 return{d:Math.max(1,R(v)),em,crit};
}
// 範圍傷害：波及目標 2 格內的其他怪物，打得倒就直接掃倒（首領不受影響）
// 剛剛命中的那一行 [誰, 手記]：範圍技的波及接在同一行後面，不另外一隻寫一行
let hitRow=null;
function aoeHit(x,m,dmg,label,sid){const dead=[];let n=0;
 for(const e of A.mons){if(e===m||e.dead||e.kind==='boss'||!inAoe(e,m))continue;
  if(!e.splashed){prepMon(e);e.splashed=true}
  const v=Math.min(dmg,e.hp);e.hp-=dmg;e.kb=x;e.dmgBy[aid(x)]=(e.dmgBy[aid(x)]||0)+v;ctb(x,0,v);skSt(x,sid,0,v,0,v);if(x===S)S.st.dmg+=v;else S.st.pdmg+=v;
  n++;emit('splash',e,dmg);if(e.hp<=0)dead.push(e);else pkJoin(e)}
 if(n&&!Q){const t=`${n} 隻共 −${(dmg*n).toLocaleString()}`,h=hitRow;if(h&&h[0]===x&&h[1]){h[1].x+=`，${sid==='splash'?label:'波及'} ${t}`;emit('logEdit',h[1])}else log(cat(x),`${nmOf(x)}的「${label}」波及 ${t}`,0,'hit')}
 if(dead.length)sweep(dead)}
// 一次掃倒多隻：獎勵和單獨打倒一樣，手記也一隻一隻分開寫
function sweep(dead){const dP=der(),loot=[];let b=0,j=0;
 for(const e of dead){logDown(e);emit('pkDie',e);const o=spoils(e,dP);b+=o.be;j+=o.je;loot.push(...o.drops);logExp(o,e)}
 emit('num',`掃倒 ${dead.length}`,'mon','crit');combo(dead.length);gainExp(b,j);if(pickUp(loot))A.nq=1}
// 連殺：8 秒內接著打倒下一隻就會累積
const CB_GAP=8,CB_MS=[200,300,500,1000];
const comboN=()=>S.gt-(A.cbT??-99)<=CB_GAP?A.cbN||0:0;
// 連殺氣勢：目前是第幾階（0～4）、選了哪一種、套用到能力值
const momTier=n=>MOM_T.filter(t=>n>=t).length,momOK=(ch,k)=>!!MOM[k]&&!(ch.mc&&k==='loot'),momK=(ch=S)=>ch.set&&momOK(ch,ch.set.mom)?ch.set.mom:MOM_DEF[ch.cls];   // 連殺次數全隊共用，氣勢各選各的、只加在自己身上；掉落都算主角的，所以傭兵沒有「尋寶」
const momF=(k,ch=S)=>S&&A&&ch.set&&momK(ch)===k?momTier(comboN())/MOM_T.length:0;
function momFx(o,ch=S){if(!S||!A||!ch.set)return;const f=momTier(comboN())/MOM_T.length;if(!f)return;const k=momK(ch),v=MOM[k].v*f;
 if(k==='gale'){const a=o.aspd,w=a*(1-v);o.aspd=Math.max(ASPD_MIN,w);o.dmgMul*=o.aspd/w}
 else if(k==='break')o.dmgMul*=1+v;else if(k==='crit')o.critDmg+=v;else if(k==='chant'){const w=o.castMul-v;if(w<0){o.castMul=0;o.mMul*=1-w}else o.castMul=w}else if(k==='guard')o.taken=Math.max(.25,o.taken*(1-v));else if(k==='loot')o.drop+=v}
const spCost=(x,sk,lv)=>{const c=skSP(sk,lv),f=x===S||x.mc?momF('chant',x):0,cut=der(chOf(x)).spCut||0;return Math.max(1,R(c*(1-MOM.chant.sp*f)*(1-cut)))};
function combo(n){const o=comboN(),v=o+n;A.cbN=v;A.cbT=S.gt;for(const x of[S,...S.party]){if(x!==S&&(!x.mc||x.dead))continue;const f=momF('guard',x);if(f&&x.hp>0){const mx=der(x).maxhp,v=Math.min(mx-x.hp,mx*MOM.guard.hp*f*n);if(v>0){x.hp+=v;skSt(x,'guard',0,0,v)}}}
 if(Q)return;{const t=momTier(v);if(t>momTier(o))log('battle',`✦ 連殺 ${v}！氣勢「${MOM[momK()].n}」升到第 ${t} 階：${MOM[momK()].t(t/MOM_T.length)}。${S.party.some(c=>c.mc)?'傭兵各自的氣勢也一起升階。':''}`,1,'hit dt')}
 if(v>(S.st.combo||0))S.st.combo=v;const t=CB_MS.find(t=>o<t&&v>=t);if(t)log('battle',`✦ 連殺 ${t}！${S.name}越戰越勇。`,1,'hit')}
function hitMon(x,d,r,m,label,tm=1,sid){
 if(m.kind==='boss'&&!m.angry)bossWake(m);else m.angry=true;hitRow=null;
 const fast=!label&&d.aspd<FAST,ws=whoSt(x);
 if(r.miss){ws.ms++;if(fast)logHit(x,m,r,d);else log(cat(x),label==='反擊'?`${nmOf(x)}的反擊揮空了。`:label?`${nmOf(x)}的「${label}」落空了。`:`${mName(m)}躲開了${nmOf(x)}的攻擊。`);emit('strike',{who:x===S?null:aid(x),asp:d.aspd,sid:sid||'atk',ok:false,fast,tg:m.uid,main:m===A.mon&&label!=='反擊'});return}
 emit('strike',{who:x===S?null:aid(x),asp:d.aspd,sid:sid||'atk',ok:true,fast,tg:m.uid,main:m===A.mon&&label!=='反擊'});
 if(d.firstCrit&&!(m.fCrit&&m.fCrit[aid(x)])&&!r.crit&&label!=='反擊'){r.d=R(r.d*d.critDmg);r.crit=true}if(d.firstCrit)(m.fCrit||(m.fCrit={}))[aid(x)]=1;m.opened=true;ws.ht++;if(r.crit)ws.cr++;
 const real=Math.min(r.d,Math.max(0,m.hp+(m.bsh||0)));   // 戰績只算實際打掉的血量與首領護盾，超出的不算
 if(m.bsh>0){const sAbs=Math.min(m.bsh,r.d);m.bsh-=sAbs;m.hp-=Math.max(0,r.d-sAbs);
  if(m.bsh<=0){m.bsh=0;m.bshMax=0;m.bshT=0;m.bshTot=0;mAddDeb(m,{taken:.25},6);emit('bossFx',{kind:'shieldBreak',m,name:m.kind==='boss'?'結界擊破！易傷 +25%':'石甲擊破！易傷 +25%'});log('skill',`✦ ${nmOf(x)}擊碎了${MON[m.id].n}的${m.kind==='boss'?'能量結界':'防護石甲'}！${MON[m.id].n}露出破綻（承受傷害 +25%，維持 6 秒）！`,1)}}
 else m.hp-=r.d;
 m.kb=x;if(m.dmgBy)m.dmgBy[aid(x)]=(m.dmgBy[aid(x)]||0)+r.d;ctb(x,0,r.d);skSt(x,sid||'ctr',sid?0:1,real);if(x===S)S.st.dmg+=real;else S.st.pdmg+=real;if(m!==A.mon){emit('splash',m,r.d);if(m.hp>0)pkJoin(m)}
 thr(x,r.d*d.threat*tm);
 if(d.life){const v=Math.min(d.maxhp-x.hp,r.d*d.life);if(v>0){x.hp+=v;skSt(x,'life',0,0,v)}}
 if(m.bbuf&&m.bbuf.refl&&m.hp>0&&x.hp>1&&r.d>0){const rx=rt(x);if(S.gt-(rx.bRefT??-9)>=1){rx.bRefT=S.gt;const rv=Math.min(R(r.d*m.bbuf.refl),R(d.maxhp*.05),Math.max(0,R(x.hp-1)));if(rv>0){x.hp-=rv;whoSt(x).tk+=rv;ctb(x,1,rv)}}}
 {const tg=[r.h>1?r.h+' 連擊':'',r.crit?'會心':'',r.em>1?'屬性剋制':r.em<1?'屬性不利':''].filter(Boolean).join('・'),nm=nmOf(x);
  if(fast)logHit(x,m,r,d);else hitRow=[x,log(cat(x),`${label==='反擊'?`${nm}趁隙反擊${mName(m)}`:label?`${nm}的「${label}」命中${mName(m)}`:`${nm}${ATKV[chOf(x).cls]||'攻向'}${mName(m)}`}，−${r.d}${tg?`（${tg}）`:''}`,0,'hit')]}
 if(m===A.mon)emit('damage',r.d,r.crit?'crit':x===S?'':'ally',fast&&x===S,r.h||1);
 if(d.splash&&sid&&SK[sid]&&SK[sid].magic&&!SK[sid].aoe)aoeHit(x,m,R(r.d*d.splash),'元素濺射','splash');
}
function bossCastSk(m,lockedTg,alt){
 const T=MON[m.id],S_=alt||bossSk(m.id),all=living();if(!all.length||m.hp<=0)return;
 if(S_.buf){const b=S_.buf;m.bbuf={...b,t:b.dur};
  let ex='';if(b.vamp&&m.hp>0){const rec=Math.min(m.max-m.hp,R(m.max*b.vamp));if(rec>0){m.hp+=rec;ex=`並吸取了 ${rec.toLocaleString()} HP`}}
  log('warn',`✦ ${T.n}發動「${b.n}」（維持 ${b.dur} 秒）${ex}！`,1)}
 if(S_.kind==='smash'){
  const tg=lockedTg&&alive(lockedTg)?lockedTg:target(m);if(tg&&alive(tg))monAtk(m,tg,{type:'smash',mul:S_.st||1.4,sk:S_});
  for(const y of living()){if(m.hp<=0)return;monAtk(m,y,{type:'aoe',m:S_.m||.65,hits:1,sk:S_,sub:1})}
 }else if(S_.kind==='snipe'){
  const tg0=target(m),pool=all.filter(y=>y!==tg0),tg=lockedTg&&alive(lockedTg)?lockedTg:(pool.length?pick(pool):tg0);
  if(tg&&alive(tg))monAtk(m,tg,{type:'snipe',mul:S_.st||.58,sk:S_});
  for(const y of living()){if(m.hp<=0)return;if(y!==tg)monAtk(m,y,{type:'aoe',m:S_.m||.58,hits:1,sk:S_,sub:1})}
 }else{
  for(const y of living()){if(m.hp<=0)return;monAtk(m,y,{type:'aoe',m:S_.m||1,hits:S_.hits||1,sk:S_})}
 }
}
// 前排攔截：1 號位的前排就在怪物身邊時，有機率替後排接下普通攻擊
function frontGuard(m,x){if(!MGK.guard||m.kind==='boss'||m.tw||living().length<2||formSlot(x)<=0)return x;const f=formOrder().find(y=>alive(y)&&formSlot(y)===0);if(!f||f===x||chOf(f).cls!=='sw')return x;const p=mcAt(f);return cheb(p[0],p[1],m.x,m.y)<=3&&Math.random()<MGK.guard*(chOf(f).route==='tank'?1:.6)?f:x}
function monAtk(m,x,special){
 if(x===S&&A.hd)return;
 if(x!==S&&x.dead)return;if(!special||special==='charge'){const y=frontGuard(m,x);if(y!==x){log('battle',`${nmOf(y)}搶上一步，替${nmOf(x)}擋下了${mName(m)}。`,0,'dt');x=y}}
 emit('monAtk',m);
 const T=MON[m.id],d=der(chOf(x)),eL=m.eL||T.lv,g=eL-(chOf(x).blv||S.blv),ft=mft(),bl=mDeb(m,'blind');
 const spO=special&&typeof special==='object'?special:null,spT=spO?spO.type:special,whoId=x===S?'hero':aid(x);
 if(!special&&Math.random()>clamp(.8+(eL+(m.kind==='boss'||m.tw?0:mobAcc(T.lv)*HITK.v)-d.flee)*.01+GAP_HIT(g)+(ft.hit||0)+(mcUp(m)?mcHit(T.lv):0)-bl,m.kind==='boss'||m.tw?.24:Math.max(.16,MOB_HITMIN-bl*.35),.97)){
  log(cat(x),`${nmOf(x)}側身閃開了${mName(m)}的攻擊。`);emit('pop','閃避',whoId,'miss');
  if(d.counter&&Math.random()<d.counter)hitMon(x,d,calc(d,false,1.5,d.el,m),m,'反擊');
  return}
 const aRed=mDeb(m,'atk'),aMul=1-(m.kind==='boss'?Math.min(.25,aRed*.5):aRed),tkEff=m.kind==='boss'&&T.lv>=45?Math.max(.42,d.taken):d.taken,bAtkM=m.bbuf&&m.bbuf.atk?1+m.bbuf.atk:1;
 const stMul=spT==='charge'?CHG_MUL:spT==='crush'?BOSS.crushM:spT==='smash'||spT==='snipe'?(spO.mul||1.4):special?2:m!==A.mon?(m.n>1&&!S.pt?PK_ATKM:PK_ATK):1;
 let dmg=Math.max(1,R(mATK(T.lv)*m.atkM*bAtkM*aMul*stMul*GAP_ATK(g)*(ft.atk||1)*(m.kind==='boss'&&!m.tw?rnd(1-BOSS.vr,1+BOSS.vr)*bossSoft(m,chOf(x)):rnd(.85,1.15))*(1-d.def/(d.def+defK(eL)))*tkEff)),ab=0,blk=false,cov=0,covN='';
 if(m.kind!=='boss'&&!m.tw&&!spT&&(m.n||1)>1){const c=chOf(x);if(c.adv&&c.route==='tank')dmg=R(dmg*MPR.tk(T.lv))}
 const isAoe=spT===true||spT==='burst'||spT==='aoe'||spT==='eWave',hits=spO&&spO.hits>1?spO.hits:1;
 if(spT==='eWave'){dmg=Math.max(1,R(d.maxhp*.19*rnd(.9,1.1)))}
 else if(m.kind==='boss'){if(isAoe){const aMulA=1-Math.min(.15,aRed*.3),sm=spO&&spO.m?spO.m:1;dmg=Math.max(1,R(d.maxhp*(m.rage?BOSS.aoeR:BOSS.aoe)*(m.tw?1:RO.aoeK(T.lv))*sm*(spT==='burst'?1.35:1)*(m.aoeM||1)*aMulA*rnd(.9,1.1)))}else dmg=Math.max(1,R(dmg*BOSS.split**((m.n||1)-1)))}
 if(special&&spT!=='crush'&&spT!=='smash'&&spT!=='snipe'&&d.aoeRed)dmg=Math.max(1,R(dmg*(1-d.aoeRed)));
 // 蓄力重擊很痛，但滿血時不會被一下打倒（最多扣最大 HP 的一半）
 if(spT==='charge')dmg=Math.min(dmg,R(d.maxhp*(m.tw?.5:RO.cap)));
 {const ch=chOf(x),lh=eqOf(ch).lh;if(d.block&&lh&&IT(lh).slot==='shield'&&IT(lh).cls==='sw'){
  if(hits>1){let tot=0;for(let hi=0;hi<hits;hi++){const part=dmg/hits;if(Math.random()<d.block){blk=true;tot+=part*.6}else tot+=part}dmg=Math.max(1,R(tot))}
  else if(Math.random()<d.block){blk=true;dmg=Math.max(1,R(dmg*(isAoe?.6:spT==='crush'||spT==='smash'||spT==='snipe'?.5:.25)))}}}
 // 首領全場大招／菁英震波為物理衝擊與元素混合：屬性抗性自然抵禦 55% 權重，且無法被坦克援護同時替全隊擋下
 const me=mEl(m),rsv0=me!=='無'?(d.res[me]||0):0,rsv=(m.kind==='boss'||spT==='eWave')&&isAoe?rsv0*(m.tw?.55:RO.resA):rsv0;if(rsv)dmg=Math.max(1,R(dmg*(1-rsv)));
 // 法力護體：施放期間用 SP 抵掉一部分傷害；全場大招擋不了，SP 太低就失效
 let coat=0;if(d.coat>0&&!isAoe){const cut=R(dmg*Math.min(.6,d.coat)),c=Math.max(1,R(cut/d.maxhp*d.maxsp*MGK.coatSp));if(cut>0&&x.sp>=c+d.maxsp*.1){coat=cut;dmg=Math.max(1,dmg-cut);x.sp-=c}}
 if(d.rt[T.sh])dmg=Math.max(1,R(dmg*(1-Math.min(.6,d.rt[T.sh]))));
 // 群怪偷襲後排的驚險保底：初次突襲不直接滿血一巴掌秒殺，留 15% 殘血製造搶救窗口
 if(m!==A.mon&&m.ambush&&living().length>1&&formSlot(x)>0){m.ambush=false;if(x.hp>d.maxhp*.25)dmg=Math.min(dmg,Math.max(1,R(x.hp-d.maxhp*.15)))}
 // 菁英震波不對健康後排一擊必殺
 if(spT==='eWave'&&x.hp>d.maxhp*.3)dmg=Math.min(dmg,Math.max(1,R(x.hp-d.maxhp*.12)));
 // 守誓騎士「聖殿援護」：活著且血量 >25% 的援護坦克代隊友吸收單體傷害（全場範圍大招無法同時替全隊格擋）
 if(dmg>1&&!isAoe&&living().length>1){let bestTk=null,bestC=0,bestD=null;
  for(const y of living()){if(y===x)continue;const dy=der(chOf(y));if(dy.cover>bestC&&y.hp>dy.maxhp*.25){bestC=dy.cover;bestTk=y;bestD=dy}}
  if(bestTk){cov=Math.min(dmg-1,R(dmg*bestC));dmg-=cov;covN=nmOf(bestTk);
   const tRes=me!=='無'?(bestD.res[me]||0):0;let td=Math.max(1,R(cov*bestD.taken*(1-tRes)));
   const rtk=rt(bestTk);let tab=0;if(rtk.absorb>0){tab=Math.min(rtk.absorb,td);rtk.absorb-=tab;td-=tab;if(rtk.absorb<=0){if(rtk.shId&&skPureSh(SK[rtk.shId]))delete bestTk.buffs[rtk.shId];rtk.shId=null}}
   const realT=Math.min(td,Math.max(0,bestTk.hp-1));bestTk.hp-=realT;whoSt(bestTk).tk+=realT+tab;ctb(bestTk,1,realT+tab)}}
 const hp0=Math.max(0,R(x.hp));
 const r=rt(x);if(r.absorb>0){ab=Math.min(r.absorb,dmg);r.absorb-=ab;dmg-=ab;if(r.absorb<=0){if(r.shId&&skPureSh(SK[r.shId]))delete x.buffs[r.shId];r.shId=null;log(cat(x),`${nmOf(x)}身上的護盾碎裂了。`)}}
 // 攻擊魔法吟唱中受到實際傷害（未被護盾完全吸收）時，詠唱進度被擊退延後（單次吟唱最多 3 次，治療與復活不受影響）
 if(dmg>0&&x.hp-dmg>0&&r.cast&&SK[r.cast.ac.id]?.magic&&isAtk(SK[r.cast.ac.id])&&!m.tw&&Math.random()<MGK.brk*(1-Math.min(1,d.steady||0))){const q=SK[r.cast.ac.id];x.sp=Math.min(d.maxsp,x.sp+R(spCost(x,q,chOf(x).skills[r.cast.ac.id]||1)*(1-MGK.sp)));r.cast=null;r.act=Math.max(r.act||0,.3);r.brkT=S.gt+MGK.wait;emit('pop','詠唱中斷',whoId,'miss');log(cat(x),`${nmOf(x)}被打斷，「${q.n}」沒能放出來。`,0,'dt')}
 else if(dmg>0&&x.hp-dmg>0&&r.cast&&SK[r.cast.ac.id]?.magic&&(r.cast.pb||0)<3){r.cast.pb=(r.cast.pb||0)+1;r.cast.t=Math.min(r.cast.tot,r.cast.t+.4);emit('pop','詠唱受擾',whoId,'miss');log(cat(x),`${nmOf(x)}受擊分心，「${SK[r.cast.ac.id].n}」的詠唱被延後了。`,0,'dt')}
 whoSt(x).tk+=dmg+ab;x.hp-=dmg;ctb(x,1,dmg+ab);if(d.reflect&&dmg>0){const v=R(dmg*d.reflect),real=Math.min(v,Math.max(0,m.hp+(m.bsh||0)));if(m.bsh>0){const sa=Math.min(m.bsh,v);m.bsh-=sa;m.hp-=Math.max(0,v-sa);if(m.bsh<=0){m.bsh=0;m.bshMax=0;m.bshT=0;m.bshTot=0;mAddDeb(m,{taken:.25},6);emit('bossFx',{kind:'shieldBreak',m,name:m.kind==='boss'?'結界擊破！易傷 +25%':'石甲擊破！易傷 +25%'});log('skill',`✦ ${nmOf(x)}的反彈擊碎了${MON[m.id].n}的${m.kind==='boss'?'能量結界':'防護石甲'}！${MON[m.id].n}露出破綻（承受傷害 +25%，維持 6 秒）！`,1)}}else m.hp-=v;m.kb=x;skSt(x,'refl',1,real);if(x===S)S.st.dmg+=real;else S.st.pdmg+=real}
 // 首領招式附帶抽魔與異常減益
 let spDr=0;if(x.hp>0&&isAoe&&spO&&spO.sk&&spO.sk.sp){spDr=Math.min(R(x.sp),R(d.maxsp*spO.sk.sp));if(spDr>0)x.sp-=spDr}
 {const tg=[hits>1?`${hits} 連擊`:'',rsv?`${me}屬性抗性 −${R(rsv*100)}%`:'',blk?'舉盾格擋':'',cov?`${covN}援護分傷 ${cov}`:'',ab?`護盾擋下 ${ab}`:'',coat?`法力護體抵掉 ${coat}`:'',spDr?`SP −${spDr}`:'',d.reflect&&dmg>0?`反彈 ${R(dmg*d.reflect)}`:''].filter(Boolean).join('・');
 if(spT==='charge')log('warn',`⚠ ${mName(m)}的蓄力重擊砸在${nmOf(x)}身上！−${dmg}${tg?`（${tg}）`:''}`,1);
 else if(spT==='eWave')log('warn',`⚠ ${mName(m)}的震地餘波掃過${nmOf(x)} −${dmg}${tg?`（${tg}）`:''}`,0,'dt');
 else if(spT==='crush')log('warn',`⚠ ${T.n}狂怒重砸${nmOf(x)}，護甲碎裂！−${dmg}${tg?`（${tg}）`:''}`,1);
 else if(spT==='burst')log('warn',`⚠ ${T.n}的結界引爆！${nmOf(x)} −${dmg}${tg?`（${tg}）`:''}`,1);
 else if(spT==='smash')log('warn',`⚠ ${T.n}以【${T.sk}】重擊${nmOf(x)}！−${dmg}${tg?`（${tg}）`:''}`,1);
 else if(spT==='snipe')log('warn',`⚠ ${T.n}以【${T.sk}】突襲後排${nmOf(x)}！−${dmg}${tg?`（${tg}）`:''}`,1);
 else if(spO&&spO.sub)log('warn',`⚠ 【${T.sk}】的餘波震傷${nmOf(x)} −${dmg}${tg?`（${tg}）`:''}`,0,'dt');
 else if(special)log('warn',`⚠ ${T.n}使出【${T.sk}】！${nmOf(x)} −${dmg}${tg?`（${tg}）`:''}`,x===S||!spO?1:0,'dt');
 else log(cat(x),`${mName(m)}撲向${nmOf(x)}，−${dmg}${tg?`（${tg}）`:''}`)}
 emit('allyHit',{who:whoId,dmg,ab,blk,cov,heavy:!!(spT==='charge'||spT==='crush'||spT==='burst'||spT==='smash'||spT==='snipe'||(isAoe&&spT!=='eWave')),spT,hpPct:Math.max(0,x.hp/d.maxhp),dead:x.hp<=0});
 if(x.hp>0&&dmg>0&&spT==='crush')ailAdd(x,'brk',m);
 else if(x.hp>0&&spO&&spO.sk&&spO.sk.ail){const sk=spO.sk,okT=sk.ailT==='st'?(spT==='smash'||spT==='snipe'):isAoe;
  if(okT&&Math.random()<(sk.ailP??1)){ailAdd(x,sk.ail,m);if(sk.ail2&&Math.random()<.6)ailAdd(x,sk.ail2,m)}}
 else if(x.hp>0&&dmg>0&&m.kind!=='boss'&&!m.tw){const k=ailOf(m.id);if(k&&Math.random()<(m.kind==='elite'?AIL_PE:AIL_P))ailAdd(x,k,m)}
 if(x.hp<=0){
  const atkSrc=spT==='charge'?`${mName(m)}的蓄力重擊`:spT==='eWave'?`${mName(m)}的震地餘波`:spT==='crush'?`${mName(m)}的狂怒破甲重擊`:spT==='burst'?`${mName(m)}的結界引爆`:spT==='snipe'?`${mName(m)}突襲【${T.sk}】`:special?`${mName(m)}的【${T.sk}】`:m!==A.mon?`圍攻的${mName(m)}`:mName(m);
  const ex=[ab?`護盾擋 ${ab.toLocaleString()}`:'',cov?`${covN}援護 ${cov.toLocaleString()}`:'',blk?'已格擋':''].filter(Boolean).join('・');
  if(x===S){A.killBy={src:atkSrc,dmg,hp0,maxhp:d.maxhp,ex}}
  else if(!x.dead){whoSt(x).dn++;x.hp=0;x.dead=true;x.rt=MC_RT;x.buffs={};x.ail=null;delete A.rt[x.id];if(Q)Q.cd++;
   log('warn',`${x.name}被${atkSrc}擊倒，受到 ${dmg.toLocaleString()} 傷害（倒下前 HP ${hp0.toLocaleString()}/${d.maxhp.toLocaleString()}，${R(hp0/d.maxhp*100)}%${ex?'・'+ex:''}）……${bossOn()?'首領戰結束後才會歸隊，或由補師復活':`約 ${MC_RT} 秒後歸隊`}。`,1);
   if(m.taunt&&m.taunt.who===x.id)m.taunt=null;delete A.thr[x.id]}
 }
}
// 減益：重複中同一種只會延長時間，不會疊加；歇腳和趕路時照樣會退
function ailAdd(x,k,m){const L=x.ail||(x.ail={}),o=L[k];if(o){o.t=AIL[k].t;return}L[k]=k==='poison'?{t:AIL[k].t,a:0,d:0}:{t:AIL[k].t};
 log(cat(x),`${mName(m)}讓${nmOf(x)}${AIL[k].n}了：${AIL[k].d}，維持 ${AIL[k].t} 秒。`);emit('pop',AIL[k].n,x===S?'hero':aid(x),'miss')}
function ailTick(dt){for(const x of allies()){const L=x.ail;if(!L)continue;if(x.hp<=0||x.dead){x.ail=null;continue}
  for(const k in L){const o=L[k];o.t-=dt;if(k==='poison'){o.a+=dt;while(o.a>=1-1e-9){o.a-=1;const v=Math.min(x.hp-1,R(der(chOf(x)).maxhp*AIL.poison.v));if(v>0){x.hp-=v;o.d+=v;whoSt(x).tk+=v}}}
   if(o.t<=1e-9){delete L[k];if(k==='poison'&&o.d)log(cat(x),`${nmOf(x)}身上的毒退了，共損失 HP ${o.d}。`)}}
  if(!Object.keys(L).length)x.ail=null}}
function autoPot(d,x=S){const s=setOf(x);if(!s||x.hp<=0)return;const r=rt(x);
 if(S.gt>=(r.potH||0)&&x.hp<d.maxhp*s.hpPot/100){const k=pickPot(POT_HP(),d.maxhp-x.hp,s.hpOrd,s);if(k)usePot(k,d,x)}
 if(S.gt>=(r.potS||0)&&x.sp<d.maxsp*s.spPot/100){const k=pickPot(POT_SP(),d.maxsp-x.sp,'smart',s);if(k)usePot(k,d,x)}
}
function usePot(k,d,x=S){if(k==='gust'){if(A.ph!=='fight'||!A.mon){useGust('');return}if(A.tw){log('warn','試煉塔裡沒辦法用旅人聖牌。');return}leaveMon(A.mon);useGust('',true);A.ph=S.running?'rest':'idle';A.aT=0;return}const it=ITEMS[k],r=A&&A.rt?rt(x):null;addItem(k,-1);led('use',k);if(Q&&Q.pu)Q.pu[k]=(Q.pu[k]||0)+1;else if(!Q&&typeof snapOnPot==='function')snapOnPot(k,1);const got=[];if(it.hp){const v=Math.min(it.hp,d.maxhp-x.hp);x.hp+=v;skSt(x,'pot',1,0,Math.max(0,v));got.push(`HP +${R(v)}`);if(r){r.potH=S.gt+POT_CD;r.potHK=k}}if(it.sp){const v=Math.min(it.sp,d.maxsp-x.sp);x.sp+=v;got.push(`SP +${R(v)}`);if(r){r.potS=S.gt+POT_CD;r.potSK=k}}
 log('use',`${x.name}${k==='berry'?'吃下':'喝下'}${it.n}，${got.join('、')}（剩 ${S.inv[k]||0}）。`)}
function lvMul(ml,lv=S.blv){const df=ml-lv;return df>=0?Math.min(1.75,1+df*.05):Math.max(.2,1+Math.min(0,df+5)*.07)}
// 經驗分配：均分＝總經驗含組隊加成後，由開打時在場的隊員平分；依貢獻＝看傷害、承受傷害與治療的比例拿，沒有組隊加成。sh(id) 是各人分到的比例
const ptExp=()=>S.pt?PT_EXP:MC_EXP;
function expShare(m){const n=m.n||1,pb=1+ptExp()*(n-1);if(n<=1)return{mul:1,txt:'',sh:()=>1};
 if(S.pt&&S.pt.exp==='each'){const by=m.dmgBy||{},tot=Object.values(by).reduce((a,b)=>a+b,0),me=by.me||0,sh=tot?me/tot:1/n;return{mul:sh,txt:`，依傷害分得 ${R(sh*100)}%`}}
 if(!S.pt&&mcEach()){const f=ctbShare(m.who||['me']),me=f('me');return{mul:me,sh:f,txt:`，依貢獻分得 ${R(me*100)}%`}}
 return{mul:pb/n,sh:()=>pb/n,txt:`，${n} 人均分（總經驗含組隊加成 ×${pb.toFixed(2)}）`}}
// 打倒一隻魔物的戰績、經驗與掉落（正面打倒和範圍掃倒共用）
// 有傭兵同行時，主角和傭兵各得多少分兩行寫；mx：[傭兵, 經驗, 經驗是不是已經滿了（追上主角的等級）]
const itTxt=m=>[...m].map(([t,[n]])=>t+(n>1?' ×'+n:'')).join('、');
// 經驗只寫主角分到的那一份；同時在簡潔模式寫一筆（一隻魔物一筆：名稱、經驗與佔比、掉落）
const expPct=(v,need)=>{if(!need)return'';const p=v/need*100;return p>=10?p.toFixed(1)+'%':p>=.01?p.toFixed(2)+'%':'<0.01%'};
const logExp=({be,je,its},m)=>{if(Q||MUTE)return;const n=mName(m),bp=S.blv>=LV_CAP?'MAX':expPct(be,bNext(S.blv)),jp=S.jlv>=jMax()?'MAX':expPct(je,jNext(S.jlv));
 log('exp',`${n}：經驗 +${be.toLocaleString()} (${bp})・職業經驗 +${je.toLocaleString()} (${jp})`);
 slog({t:clock(),m:m.kind,x:n,b:be,bp,it:[...its].map(([t,[c,big]])=>[t,c,big?1:0])})};
const logDown=m=>log('battle',m.kb&&S.party.length?`${nmOf(m.kb)}打倒了${mName(m)}。`:`${mName(m)}倒下了。`,0,'hit');
function spoils(m,dP){if(m.kb)whoSt(m.kb).k++;
 const T=MON[m.id],es=expShare(m),kg=mobK(m),be=Math.max(1,R(mEXP(T.lv)*kg*lvMul(T.lv)*m.expM*es.mul*(1+dP.exp)*(mft().exp||1)*(MAPS[S.map].xp||1)*(1+REB_EXP*(S.reb||0)))),je=Math.max(1,R(be*.65));
 if(!S.pt&&m.n>1){for(const c of S.party)if(m.who.includes(c.id)){const b=mcExp(c,T.lv,m.expM*kg,es.sh(c.id),der(c).exp);mcGain(c,b,Math.max(1,R(b*.65)),m.kind==='boss');}ctbFade()}
 S.st.kills++;led('kill',m.id);if(!m.tw)codexKill(m.id);if(Q){Q.k++;const kk=m.id+'|'+(m.kind||'')+'|'+(m.var||'');Q.km[kk]=(Q.km[kk]||0)+1}else if(!m.tw&&m.kind!=='boss'&&typeof snapOnKill==='function')snapOnKill(m,be,je,es);{const ms=mst();ms.k++;ms.b+=be}
 if(m.kind==='elite'){S.st.elite++;if(Q)Q.e++}
 const drops=[],its=new Map(),got=(t,n,big)=>{const q=its.get(t)||[0,big];q[0]+=n;its.set(t,q)},luk=(1+dP.b.luk*.005)*(1+dP.drop)*GAP_DROP(T.lv-S.blv)*(mft().drop||1),em=(m.kind==='elite'?m.tw?2:eliteD(T.lv):m.slave?RO.sv.drop:1)*(m.kind==='boss'?1:ptShare(m.n))*kg,times=p=>F(p)+(Math.random()<p%1?1:0);
 if(m.var&&!m.tw&&Math.random()<.45*em){const k='cr_'+EL_ID[m.var];drops.push(k);got(nm(k),1)}
 if(!m.tw)for(const[id,rate,qty]of T.d)for(let nd=m.kind==='boss'?+(Math.random()<rate*luk*em):times(rate*luk*em);nd>0;nd--){const key=qty?id:rollEq(id,m.kind==='boss'?'b':m.kind==='elite'?'e':'n'),t=ITEMS[id].t;for(let i=0;i<(qty||1);i++)drops.push(key);
  const nw=t==='card'&&!(S.cards&&S.cards[m.id]);if(t==='card')gotCard(id);
  const big=!qty&&(t==='card'||ITEMS[id].uniq||ITEMS[id].rare||(t==='eq'?qOf(key)>=2:rate<.01)),tx=(ITEMS[id].uniq?'✦ ':'')+qTag(key)+nm(key);got(tx,qty||1,big);
  if(big){log('drop',`✦ 好運降臨！${T.n}身上落下了${tx}！`,1);S.st.rares.unshift(`${tx}（${T.n}）`);const sk=!Q&&S.set.dropFx?dropKind(key,nw):'';if(sk)emit('treasure',{k:key,kind:sk,nw});else notify('loot',t==='card'?'拿到卡片':ITEMS[id].uniq?'特有秘寶':ITEMS[id].rare?'首領稀有材料':'稀有掉落',`${tx}（${T.n}）`,'r'+key+S.gt,20000,t==='card'?m.id:'');if(S.run)S.run.rares=[`${tx}（${T.n}）`,...(S.run.rares||[])].slice(0,5);S.st.rares=S.st.rares.slice(0,6)}}
 if(m.kind==='elite'&&Math.random()<.15*em){drops.push('stone');got(nm('stone'),1)}
 if(!Q&&its.size)log('drop',`${mName(m)}落下：${itTxt(its)}。`);
 if(m.kind==='boss'){A.mons=A.mons.filter(e=>e!==m&&!e.slave);A.pk=[]}else if(m.slave){m.dead=true;A.mons=A.mons.filter(e=>e!==m)}else{m.dead=true;m.rt=MON_RT[0]+Math.random()*MON_RT[1]}
 return{be,je,drops,es,its}}
function kill(){
 if(A.hd){standUp(S,.3,.2);log('sys',`同伴把${S.name}扶了起來。`,1)}
 const m=A.mon,T=MON[m.id];if(m.kind!=='boss')logDown(m);
 const o=spoils(m,der()),{be,je,drops}=o;
 if(m.kind==='boss'){S.st.boss++;if(Q){Q.bs++;Q.bb+=be;Q.bj+=je}if(!m.tw){bossRec(1);S.bossT[S.map]=S.gt+BOSS_CD;notify('loot','擊敗首領',T.n,'b'+S.gt);log('sys',`✦ 首領${T.n}轟然倒地！牠約 ${dur(BOSS_CD)} 後會再回到巢穴。`,1)}}
 logExp(o,m);
 combo(1);gainExp(be,je);if(m.tw)towerKill();
 pkAlarm(m);A.lastMon=m;A.mon=null;clearCasts(true);A.gone=null;emit('monDie',m);A.loot=drops;A.ph='loot';A.t=drops.length?.1:.04;
}
// 每張獵場最近的首領戰績（勝 w、敗 l；敗裡面真的倒下的 d，其餘是脫身），離線收益用來推算首領討伐
function bossRec(win,dead){const o=S.bossH||(S.bossH={}),r=o[S.map]||(o[S.map]={w:0,l:0});if(r.w+r.l>=10){r.w/=2;r.l/=2;if(r.d)r.d/=2}r[win?'w':'l']++;r.d=(r.d||0)+(dead?1:0);r.lv=S.blv}
function gainExp(b,j){
 S.bexp+=b;S.jexp+=j;S.st.b+=b;S.st.j+=j;if(S.run){S.run.b+=b;S.run.j+=j}if(Q){Q.b+=b;Q.j+=j}
 let up=false;
 while(S.blv<LV_CAP&&S.bexp>=bNext(S.blv)){S.bexp-=bNext(S.blv);S.blv++;const p=3+F(S.blv/5);S.pts+=p;up=true;log('exp',`✧ ${S.name}成長到 Lv ${S.blv}，屬性點 +${p}。`,1);notify('gain',`升到 Lv ${S.blv}`,`屬性點 +${p}，到「角色」分配`,'lv'+S.blv)}
 while(S.jlv<jMax()&&S.jexp>=jNext(S.jlv)){S.jexp-=jNext(S.jlv);S.jlv++;S.skp++;up=true;log('exp',`✧ 職業等級升到 Lv ${S.jlv}，技能點 +1。`,1);notify('gain',`職業等級升到 Lv ${S.jlv}`,'技能點 +1，到「技能」學習','jl'+S.jlv)}
 if(S.blv>=LV_CAP)S.bexp=Math.min(S.bexp,bNext(S.blv));
 if(S.jlv>=jMax())S.jexp=Math.min(S.jexp,jNext(S.jlv));
 if(up||S.skp>0&&S.set.agSkill!=='off')auGrow();
 if(up){syncParty();for(const x of living()){const d=der(chOf(x));x.hp=d.maxhp;x.sp=d.maxsp}if(advOK()&&!S.advT){S.advT=1;log('sys',`等級到了，可以轉職了！到「角色 → 轉職」選一條派系。`,1);notify('gain','可以轉職了','到「角色 → 轉職」選擇派系','adv')}emit('refresh')}
}
function die(){
 if(A.tw){A.killBy=null;towerEnd(`${S.name}在試煉塔倒下了`);return}
 A.hd=0;const m=A.mon,lose=Math.min(S.bexp,F(bNext(S.blv)*DEATH_EXP)),kb=A.killBy;A.killBy=null;
 const why=kb?`被${kb.src}擊倒，受到 ${kb.dmg.toLocaleString()} 傷害（倒下前 HP ${kb.hp0.toLocaleString()}/${kb.maxhp.toLocaleString()}，${R(kb.hp0/kb.maxhp*100)}%${kb.ex?'・'+kb.ex:''}）`:`被${mName(m)}擊倒`;
 S.hp=0;for(const y of allies())y.ail=null;S.bexp-=lose;if(S.run)S.run.lx=(S.run.lx||0)+lose;S.st.deaths++;whoSt(S).dn++;if(Q)Q.dth++;if(!MAPS[S.map].town){const ms=mst();ms.d++;if(m.kind!=='boss')mstDn(ms,0,1)}A.dT=(A.runD?A.dT||[]:[]).filter(t=>S.gt-t<3600);A.dT.push(S.gt);A.runD=A.dT.length;const lim=+S.set.deathStop||0;notify('warn','倒下了',`${kb?`被${kb.src}擊倒（−${kb.dmg.toLocaleString()}）`:`被${mName(m)}擊倒`}，經驗 −${lose.toLocaleString()}`,'die'+S.gt);
 log('warn',`${S.name}${why}……經驗 −${lose.toLocaleString()}（${DEATH_EXP*100}%）。最近一小時倒下 ${A.runD} 次${lim?`（設定 ${lim} 次停手）`:''}。${squad().length?'同伴們把人扛回了城裡。':''}`,1);
 if(lim&&A.runD>=lim)A.halt=true;
 if(m.kind==='boss'){bossRec(0,1);if(Q)Q.bd++;S.bossT[S.map]=S.gt+600;A.mons=A.mons.filter(e=>e!==m);log('warn',`${MON[m.id].n}退回了巢穴深處，約 10 分鐘後才會再露面。`)}else if(!Q&&typeof snapOnDeath==='function')snapOnDeath();
 A.lastMon=m;A.mon=null;pkClear();mcRegroup();clearCasts();A.ph='dead';A.t=5;A.fromDead=false;
}
function healParty(){for(const x of allies()){x.ail=null;if(x!==S){x.dead=false;x.rt=0}const d=der(chOf(x));x.hp=d.maxhp;x.sp=d.maxsp}}
function townService(){
 if(S.set.tidy){auEquip(null,true);mcEquip(null,true);goalWear();tidyBag()}   // 先換上再整理：有開自動換裝時，好裝備不會先被規則賣掉
 supBuy();
 auTown();healParty();A.fromDead=false;
}
// 打首領時主角倒下：只要還有同伴站著就繼續打，補師可以復活主角；全隊倒下才算輸。試煉塔照舊
const downs=()=>[...(A&&A.hd?[S]:[]),...squad().filter(c=>c.dead)];
const bossOn=()=>!!(A&&A.ph==='fight'&&A.mon&&A.mon.kind==='boss'&&!A.mon.tw);
function heroFall(m){A.hd=1;S.hp=0;S.ail=null;S.buffs={};delete A.thr.me;delete A.rt.me;if(m.taunt&&m.taunt.who==='me')m.taunt=null;whoSt(S).dn++;const kb=A.killBy;
 log('warn',`${S.name}倒下了${kb?`（被${kb.src}擊倒，受到 ${kb.dmg.toLocaleString()} 傷害）`:''}！同伴還在奮戰，可以等補師復活，或由同伴打完這一場。`,1);notify('warn','倒下了','同伴還在和首領戰鬥','hd'+S.gt)}
function standUp(c,hp,sp){if(c===S)A.hd=0;else{c.dead=false;c.rt=0}const d=der(chOf(c)),r=rt(c);r.at=null;r.path=null;r.side=null;c.hp=d.maxhp*hp;c.sp=c===S?Math.max(c.sp,d.maxsp*sp):d.maxsp*sp;emit('pop','復活！',c===S?'hero':c.id,'heal')}
// 坐姿：自動休息時坐下；待命時依玩家選擇（S.sitIdle），走路時一律站著。坐著回復較快（2 倍）
function heroSits(){if(!A)return false;if(A.ph==='rest')return true;if(A.ph!=='idle')return false;if((A.walk&&A.walk.length)||(A.mvG!=null&&S.gt-A.mvG<.45))return false;return!!S.sitIdle}
function regen(dt){
 A.regT+=dt;if(A.regT<2)return;A.regT-=2;if(over())return;
 const mul=A.ph==='rest'||(A.ph==='idle'&&heroSits())?2:A.ph==='fight'?.5:1,sA=!bossOn()&&supAura()?1+SUPA.sp:1;
 for(const x of S.hp<=0&&!A.hd&&A.ph!=='dead'&&!(A.ph==='town'&&A.fromDead)?[S,...living()]:living()){const d=der(chOf(x));
  x.hp=Math.min(d.maxhp,x.hp+(1+d.maxhp*.015+d.b.vit*.2)/3*mul*d.hpReg);
  x.sp=Math.min(d.maxsp,x.sp+sA*(1+d.maxsp*.03+d.b.int*.2+(chOf(x).cls==='mg'?d.b.dex*.12+d.b.luk*.22:0))/3*mul*d.spReg)}
}
// 戰鬥外支援：歇腳／坐下待命時可施放補血與復活術；打完怪時也能讓吟唱中的治療／復活順利放完
function pickSupport(x,ch,d,D,allowHeal){
 const all=living();if(!all.length)return null;
 const hf=y=>y.hp/D.get(aid(y)).maxhp,low=all.reduce((a,y)=>hf(y)<hf(a)?y:a,all[0]),lf=hf(low);
 const set=setOf(x),me=!!set,A_=me?set.skA:{},cx=me?skCtx(x,D,null):null;
 const rOf=id=>!me?null:auList(x)?set.skR.find(q=>q.id===id&&q.on):A_[id];
 const ok=(id,ignHp)=>{const lv=usable0(x,ch,id);if(!lv)return 0;if(auList(x)){const r=set.skR.find(q=>q.id===id&&q.on);return r&&skSets(r).some(q=>skOne(ignHp?{...q,hp:100,tl:100,tg:0}:q,SK[id],lv,x,d,null,cx))?lv:0}const r=A_[id];return r&&!skSets(r).some(q=>skOne(ignHp?{...q,hp:100,tl:100,tg:0}:q,SK[id],lv,x,d,null,cx))?0:lv};
 if(!inCity()&&downs().length>0){
  if(ok('revive',false))return{type:'revive',id:'revive',range:99};
  if(ok('miracle',true))return{type:'heal',id:'miracle',range:99};
 }
 if(!allowHeal)return null;
 const baseTgt=A.ph==='rest'?restTo(S.set):.95;
 const limOf=id=>{const r=rOf(id);return r?Math.max(baseTgt,...skSets(r).filter(q=>q.hp<100).map(q=>q.hp/100)):baseTgt};
 const hurt2=id=>all.filter(y=>hf(y)<limOf(id)).length>=2;
 for(const id of['mass','rally','victory','miracle'])if(hurt2(id)&&ok(id,true))return{type:'heal',id,range:99};
 for(const id of['heal2','heal1','mass','rally','victory','miracle'])if(lf<limOf(id)&&ok(id,true))return{type:'heal',id,range:99,tgt:low};
 return null;
}
function supportStep(dt){
 if(A.tw||A.ph==='fight'||A.ph==='dead'||A.ph==='travel'||A.ph==='town')return;
 const allowHeal=A.ph==='rest'||(A.ph==='idle'&&heroSits());
 const hasDead=!inCity()&&downs().length>0;
 const lvAll=living();
 const hasCast=lvAll.some(x=>isSupCast(rt(x).cast));
 if(!allowHeal&&!hasDead&&!hasCast)return;
 const D=new Map();D.get0=D.get;D.get=k=>{let v=D.get0(k);if(!v){const y=byId(k);v=der(chOf(y));D.set(k,v)}return v};
 for(const x of lvAll){
  const ch=chOf(x),d=D.get(aid(x)),r=rt(x);
  if(isSupCast(r.cast)){r.cast.t-=dt;if(r.cast.t<=1e-6){const ac=r.cast.ac;r.cast=null;execAct(x,ch,d,ac,null,D);r.act=Math.max(.6,d.aspd*.6)}}
  else if(r.act>1e-6){r.act=Math.max(0,r.act-dt)}
  else if(allowHeal||hasDead){const ac=pickSupport(x,ch,d,D,allowHeal);if(ac)begin(x,ch,d,ac,null,D)}
 }
}
function restDone(){if(over())return true;   // 超重時坐著也不會回復，不必等
 const t=restTo(S.set),ts=restToS(S.set);for(const x of living()){const d=der(chOf(x));if(x.hp<d.maxhp*t||restSP(x)&&(x.sp<d.maxsp*ts||x.sp<skNeed(d,x)))return false}return true}
// 休息的門檻：主角和傭兵各看各的設定
// 休息門檻全隊共用主角的設定：休息是整隊一起停下來
// HP 和 SP 分開：HP 沒回夠出門會危險，SP 只要夠放幾招就值得出發
const restTo=s=>Math.min(1,Math.max(s.restTo,s.restHp+5)/100),restToS=s=>Math.min(1,Math.max(s.restToS,s.rest+5)/100);

function step(dt){
 if(S.bbk&&A.ph!=='fight')bossUnswap();
 S.gt+=dt;ovCheck();regen(dt);A.potCD-=dt;
 for(const x of allies()){const r=A.rt[aid(x)];let shExp=false;
  for(const k in x.buffs){x.buffs[k]-=dt;if(x.buffs[k]<=0){if(skHasSh(SK[k]))shExp=true;delete x.buffs[k];if(x===S)log('skill',`「${SK[k].n}」的效果消散了。`)}}
  if(shExp&&r&&r.absorb>0&&!hasShBuff(x)){r.absorb=0;r.shId=null}
  if(r)for(const k in r.cd)r.cd[k]-=dt;
  if(x!==S&&x.dead&&!bossOn()){x.rt-=dt;if(x.rt<=0){x.dead=false;x.rt=0;const d=der(chOf(x)),rx=rt(x);rx.at=null;rx.path=null;rx.side=null;x.hp=d.maxhp*.5;x.sp=d.maxsp*.5;log('party',`${x.name}休整完畢，重新站起來回到隊伍裡。`,1)}}}
 {let pShExp=false;for(const k in S.pbuffs){S.pbuffs[k].t-=dt;if(S.pbuffs[k].t<=0){if(skHasSh(SK[k]))pShExp=true;delete S.pbuffs[k];log('skill',`全隊身上的「${SK[k].n}」消散了。`)}}
  if(pShExp)for(const x of allies()){const r=A.rt[aid(x)];if(r&&r.absorb>0&&!hasShBuff(x)){r.absorb=0;r.shId=null}}}
 ailTick(dt);worldStep(dt);if(S.ptApp)ptResolve();buffTick(dt);
 if(A.tw&&S.map==='tower'&&A.ph!=='travel'){towerStep(dt);return}
 if(A.ph==='travel'){if(A.tp){A.t-=dt;if(A.t<=0)arrive()}else travelStep(dt);return}
 if(A.ph==='dead'){A.t-=dt;if(A.t<=0){enterMap(retCity());S.hp=0;A.ph='idle';log('sys',`${S.name}被送回了${MAPS[S.map].n}。`,1);
   if(A.halt){A.halt=false;const n=A.runD;A.runD=0;stopRun(`一小時內倒下了 ${n} 次，依行動方針停止掛機。可以分配屬性點、補些藥水、雇幾名傭兵同行，或換一張低等級的地圖。`)}
   else if(!S.running)A.ph='idle';else if(S.set.autoReturn){A.ph='town';A.t=12;A.fromDead=true}else stopRun('倒下後就此停手（想自動回到獵場，可以在行動方針開啟）。')}return}
 supportStep(dt);
 if(!S.running){if(A.ph==='fight'){fightStep(dt);return}if(A.ph==='loot'){lootStep(dt);return}if(A.ph!=='idle'){A.ph='idle';A.mon=null;clearCasts(true)}walkStep(dt);return}
 S.st.time+=dt;if(S.run)S.run.t+=dt;if(!MAPS[S.map].town&&A.ph!=='travel'){{const ms=mst();ms.t+=dt;mstDn(ms,dt,0)}if(!Q&&typeof snapTick==='function')snapTick(dt,A.ph)}
 switch(A.ph){
 case'idle':if(inCity()){A.ph='town';A.t=.6}else enterSearch();break;
 case'town':A.t-=dt;if(A.t>0)break;townService();
  if(A.ovStop){A.ovStop=0;if(wt()>=der().cap*S.set.pickPct/100){stopRun(`負重超過 ${S.set.pickPct}%，整理後還是清不出空間，停止掛機。把「保留」改成賣出或存倉，或清出倉庫空位再出發。`);notify('warn','行囊滿了，停止掛機','整理後還是清不出空間','ovstop');break}}
  auBossPick();
  if(S.hunt&&MAPS[S.hunt]&&!MAPS[S.hunt].town)travel(S.hunt);else stopRun('還沒決定去哪裡冒險——到「獵場」選一個地點吧。');break;
 case'rest':A.aT=(A.aT||0)+dt;if(A.aT>=1){A.aT=0;if(aggroCheck())break}if(restDone()){log('sys','歇夠了，繼續上路。',0,'dt');enterSearch()}break;
 case'search':{A.t-=dt;if(A.t>0)break;if(pkNext()||aggroCheck())break;const e=findTarget();if(e)engage(e,false);else A.t=1.5;break}
 case'loot':lootStep(dt);break;
 case'fight':fightStep(dt);break;
 }
}
// 撿起掉落物（背不動的留在原地），回傳有沒有撿到裝備
function pickUp(ids){if(!ids.length)return false;const cap=der().cap;let w=wt(),eq=false,stk=null,sk=0;const lim=S.set.ovAct==='skip'?cap*S.set.pickPct/100:cap;
 for(const id of ids){const I=IT(id);
  // 快超重、回城也清不掉時不再撿一般掉落（重要的照撿）
  if(w+I.w>lim&&w+I.w<=cap&&!isStorProtected(id)&&(stk??=ovStuck())){sk++;led('left',bid(id));continue}
  if(w+I.w>cap){log('warn',`背不動了，只好把${nm(id)}留在原地。`);led('left',bid(id));continue}
  w+=I.w;addItem(id);led('got',bid(id));if(!Q)S.newIt[id]=1;if(Q)Q.it[id]=(Q.it[id]||0)+1;if(I.t==='eq')eq=true;}
 if(sk&&!Q&&!(S.gt-(A.skT??-9999)<600)){A.skT=S.gt;log('warn',`負重到了 ${S.set.pickPct}%，回城也清不出空間，先不撿一般掉落。`,1);notify('warn','先不撿東西了',`負重到了 ${S.set.pickPct}%，回城也清不掉；請調整整理規則或清出倉庫空位`,'skip',600000)}
 return eq}
function lootStep(dt){A.t-=dt;if(A.t>0)return;
 const nq=pickUp(A.loot)||A.nq;A.nq=0;A.loot=[];if(nq){const ph=A.ph;A.ph='idle';auEquip();mcEquip();A.ph=ph}
 if(!S.running){A.ph='idle';return}
 enterSearch(true);
 if(A.ph==='search'&&A.t<=0){if(pkNext()||aggroCheck())return;const e=findTarget();if(e)engage(e,false);else A.t=1.5}}
function kiteBack(m,x=S){const W=A.W,p=mcAt(x);let best=null,bv=1;
 for(const[dx,dy]of DIR8){const x1=p[0]+dx,y1=p[1]+dy,x2=p[0]+2*dx,y2=p[1]+2*dy;if(!canGo(W,p[0],p[1],dx,dy)||!canGo(W,x1,y1,dx,dy))continue;if(A.mons.some(e=>!e.dead&&((e.x===x1&&e.y===y1)||(e.x===x2&&e.y===y2))))continue;
  const v=cheb(x2,y2,m.x,m.y)+(los(W,x2,y2,m.x,m.y)?.5:0);if(v>bv){bv=v;best=[[x1,y1],[x2,y2]]}}
 if(!best)return false;
 if(x===S){for(const c of squad())if(c.mc&&!c.dead&&!rt(c).at)rt(c).at=[S.px,S.py];movePlayer(...best[0]);movePlayer(...best[1]);emit('pop','後撤','hero','miss')}
 else rt(x).at=best[1];
 return true}
function fightStep(dt){
 const m=A.mon;if(!m||m.dead){A.mon=null;clearCasts();if(S.running)enterSearch();else A.ph='idle';return}
 S.st.ct+=dt;for(const x of living())whoSt(x).t+=dt;m.dist=cheb(m.x,m.y,S.px,S.py);m.los=m.dist<=1||los(A.W,S.px,S.py,m.x,m.y);
 const D=new Map();D.get0=D.get;D.get=k=>{let v=D.get0(k);if(!v){const y=byId(k);v=der(chOf(y));D.set(k,v)}return v};
 autoPot(D.get('me')||der());
 for(const c of S.party)if(c.mc&&!c.dead&&!A.tw)autoPot(D.get(c.id),c);
 A.bfT=(A.bfT||0)+dt;if(A.bfT>=1.5){A.bfT=0;const w=living().filter(x=>{const s=setOf(x),ch=chOf(x);return s&&(s.buffIn||s.autoBuff&&(m.kind==='boss'||Object.keys(ch.skills).some(id=>ch.skills[id]>0&&skHasSh(SK[id])&&(SK[id].pbuff?living().some(y=>!rt(y).absorb):!rt(x).absorb))||Object.keys(s.skA).some(id=>(SK[id].buff||SK[id].pbuff)&&skInA(s.skA[id]))))});if(w.length)castBuffs(w,m)}
 if(auFlee(dt,m,D.get('me')||der(),D))return;
 if(m.taunt){m.taunt.t-=dt;if(m.taunt.t<=0)m.taunt=null}
 mTickDeb(m,dt);
 let want=false;
 for(const x of living()){const ch=chOf(x),d=D.get(aid(x)),r=rt(x);
  if(x===S)A.asp=d.aspd;
  // 這一步的時間 bud 依序花在詠唱、間隔與出手上，用不完就接著打下一下（攻速再快、步長再大都不會漏打）
  let bud=dt,gd=0;while(bud>1e-6&&m.hp>0&&gd++<40){const t=mcTarget(x,m);
   if(r.cast){const u=Math.min(bud,r.cast.t);r.cast.t-=u;bud-=u;if(r.cast.t<=1e-6){const ac=r.cast.ac;r.cast=null;execAct(x,ch,d,ac,t,D);r.act=Math.max(.6,d.aspd*.6)}}
   else if(r.act>1e-6){const u=Math.min(bud,r.act);r.act-=u;bud-=u}
   else{const od=t.dist,ol=t.los;if(x.mc){const p=mcAt(x);t.dist=cheb(p[0],p[1],t.x,t.y);t.los=t.dist<=1||los(A.W,p[0],p[1],t.x,t.y)}
    const ac=decide(x,ch,d,t,D),far=ac.range<99&&(ac.range<t.dist||!t.los);t.dist=od;t.los=ol;
    if(far){if(!mcGo(x,t)){want=true;break}const ms=MC_STEP*mvK(),u=Math.min(bud,Math.max(1e-6,ms-(r.mvA||0)));r.mvA=(r.mvA||0)+u;bud-=u;if(r.mvA>=ms-1e-9){r.mvA=0;mcWalk(x,t,ac.range)}continue}
    begin(x,ch,d,ac,t,D)}
   if(t!==m&&t.hp<=0&&!t.dead){sweep([t]);rt(x).side=null}}
  if(m.hp<=0)break}
 if(m.hp>0){if(want&&S.hp>0){A.mv+=dt;const stp=.3*(1-(D.get('me').rush||0))*mvK();while(A.mv>=stp&&m.dist>1){A.mv-=stp;if(!stepToward(m)){giveUp(m);return}m.dist=cheb(m.x,m.y,S.px,S.py);m.los=m.dist<=1||los(A.W,S.px,S.py,m.x,m.y);if(m.los&&m.dist>1)break}}else A.mv=0}
 if(m.hp>0){for(const x of living()){const dx=D.get(aid(x)),r=rt(x);if(!dx||!dx.kite)continue;
  // 站 1 號位時不主動往後跳（以免把怪帶進後排），其餘站位各自獨立後撤
  if(living().length>1&&formSlot(x)===0)continue;
  const p=mcAt(x),ds=cheb(p[0],p[1],m.x,m.y);
  if(ds<=1){r.kT=(r.kT??dx.kite)-dt;if(r.kT<=0){r.kT=dx.kite;if(kiteBack(m,x)&&x===S)m.dist=cheb(m.x,m.y,S.px,S.py)}}else r.kT=Math.min(r.kT??dx.kite,1)}}
 // 首領在巢穴裡等待，隊伍走近（進到視線內 BOSS_AGGRO 格）或先出手攻擊時才會正式開打
 if(m.kind==='boss'&&m.hp>0&&!m.angry&&living().some(x=>{const p=mcAt(x),d=cheb(m.x,m.y,p[0],p[1]);return d<=BOSS_AGGRO&&(d<=1||los(A.W,p[0],p[1],m.x,m.y))}))bossWake(m);
 // 魔物走向牠盯上的人；傭兵衝在前面時就在那裡打起來，不會追到主角身邊
 const tp=mcAt(target(m)),nr=()=>cheb(m.x,m.y,tp[0],tp[1])<=1;
 if(m.hp>0&&m.angry){if(!nr()){if(!m.chg&&!m.bChg)m.mAcc+=dt;while(m.mAcc>=m.spd&&!nr()){m.mAcc-=m.spd;monStep(m,tp[0],tp[1]);m.dist=cheb(m.x,m.y,S.px,S.py)}}
  else if(!m.chg&&!m.bChg){const sw=mDeb(m,'slow'),sl=(sw?1-(m.kind==='boss'?Math.min(.35,sw*.5):sw):1)*(m.bbuf&&m.bbuf.aspd?1+m.bbuf.aspd:1);m.atkT-=dt*sl;if(m.atkT<=0){m.atkT=Math.max(.05,m.atkT+m.aspd);monAtk(m,target(m))}
   if(m.kind==='boss'){const bm=m.tw?null:bossMech(m.id),T=MON[m.id];m.skT-=dt;
    if(m.skT<=0){const S_=m.ph2&&(m.altN=!m.altN)?bossAlt(m.id):bossSk(m.id),skn=S_.n?`${T.sk}・${S_.n}`:T.sk,dur=m.rage?1.15:1.4,all=living(),tg0=target(m),pool=all.filter(y=>y!==tg0);
     const preTg=S_.kind==='snipe'?(pool.length?pick(pool):tg0):S_.kind==='smash'?tg0:null;
     m.skT=Math.max(3.2,(m.rage&&bm&&bm.skR?bm.skR:BOSS.sk)-dur);
     m.bChg={kind:'sk',t:dur,tot:dur,name:skn,sk:S_,tg:preTg};
     const hint=S_.kind==='snipe'&&preTg?`鎖定後排「${nmOf(preTg)}」！`:S_.kind==='smash'&&preTg?`鎖定前排「${nmOf(preTg)}」！`:'全場衝擊來襲！';
     log('warn',`⚠ ${T.n}蓄勢施展【${skn}】——${hint}`,1);
     emit('bossWarn',{kind:S_.kind,name:skn,tgtName:preTg?nmOf(preTg):'',tgtId:preTg?aid(preTg):null,dur,rage:!!m.rage,el:mEl(m)});
     bossReact(m)}
    else if(m.rage){m.rT=(m.rT??BOSS.crush)-dt;if(m.rT<=0){const dur=1.1,preTg=target(m);m.rT=BOSS.crush-dur;
     m.bChg={kind:'crush',t:dur,tot:dur,name:'狂怒破甲重擊',tg:preTg};
     log('warn',`⚠ ${T.n}高舉武器蓄力【狂怒破甲重擊】——瞄準「${preTg?nmOf(preTg):''}」！`,1);
     emit('bossWarn',{kind:'crush',name:'狂怒破甲重擊',tgtName:preTg?nmOf(preTg):'',tgtId:preTg?aid(preTg):null,dur,rage:true,el:mEl(m)});
     bossReact(m)}}}
   if(m.kind==='elite'){m.cT-=dt*sl;if(m.cT<=0){m.chg=CHG_WIND;log('warn',`✦ ${mName(m)}壓低身子開始蓄力，周遭空氣震盪……`,1);
    emit('bossWarn',{kind:'elite',name:`【${m.affix}】蓄力重擊`,tgtName:nmOf(target(m)),tgtId:aid(target(m)),dur:CHG_WIND,rage:false,el:mEl(m)});
    const tg=target(m),dT=tg&&alive(tg)?D.get(aid(tg)):null;if(dT&&dT.kite&&kiteBack(m,tg)){if(tg===S)m.dist=cheb(m.x,m.y,S.px,S.py);rt(tg).kT=dT.kite;log(cat(tg),`${nmOf(tg)}看穿了蓄力，及時往後跳開。`)}}}}}
 // 首領大招／破甲重擊蓄力倒數與爆發
 if(m.hp>0&&m.bChg){m.bChg.t-=dt;if(m.bChg.t<=0){const chg=m.bChg;m.bChg=null;const T=MON[m.id];
  if(chg.kind==='crush'){const tg=chg.tg&&alive(chg.tg)?chg.tg:target(m);
   emit('bossFx',{kind:'crush',m,name:'狂怒破甲重擊',tgt:tg?aid(tg):null,el:mEl(m),rage:true});
   if(tg&&alive(tg))monAtk(m,tg,'crush')}
  else{const S_=chg.sk||bossSk(m.id);
   emit('bossFx',{kind:S_.kind,m,name:chg.name,tgt:chg.tg?aid(chg.tg):null,el:mEl(m),hits:S_.hits||1,rage:!!m.rage});
   bossCastSk(m,chg.tg,S_)}}}
 // 菁英怪蓄力重擊＋震地餘波
 if(m.hp>0&&m.chg&&!m.tw&&RO.ice&&mDeb(m,'slow')>0){m.chg=0;m.cT=rnd(8,11);log('skill',`✦ 寒氣纏身，${mName(m)}的蓄力被打斷了！`,0,'dt');emit('pop','蓄力中斷','mon','miss')}
 if(m.hp>0&&m.chg){m.chg-=dt;if(m.chg<=0){m.chg=0;m.cT=rnd(8,11);const tg=target(m),p=mcAt(tg);
   if(cheb(m.x,m.y,p[0],p[1])<=1&&tg&&alive(tg)){
    emit('bossFx',{kind:'elite',m,name:`【${m.affix}】重擊震波`,tgt:aid(tg),el:mEl(m)});
    monAtk(m,tg,'charge');
    if(m.hp>0&&living().length>1)for(const y of living())if(y!==tg&&alive(y)&&m.hp>0)monAtk(m,y,'eWave')}
   else{log('battle',`${mName(m)}的蓄力重擊砸了個空。`);emit('pop','落空','mon','miss')}}}
 // 菁英怪血量低於 40% 觸發一次詞綴爆發（狂暴增攻／迅捷加速／堅硬石甲）
 if(m.hp>0&&m.kind==='elite'&&!m.eBurst&&m.hp<m.max*.4){m.eBurst=true;
  if(m.affix==='狂暴'){m.atkM*=1.25;log('warn',`✦ ${mName(m)}陷入狂性爆發，攻擊力大幅飆升！`,1)}
  else if(m.affix==='迅捷'){m.aspd*=.8;log('warn',`✦ ${mName(m)}進入疾影加速，攻勢變得更加急促！`,1)}
  else{m.bsh=R(m.max*.14);m.bshMax=m.bsh;m.bshT=8;m.bshTot=8;log('warn',`✦ ${mName(m)}覆上防護石甲（吸收 ${m.bsh.toLocaleString()} 傷害）！`,1)}
  emit('bossFx',{kind:'eliteSurge',m,name:`【${m.affix}】菁英爆發！`,el:mEl(m)})}
 if(m.hp>0&&m.kind==='elite'&&m.bsh>0){m.bshT-=dt;if(m.bshT<=0){m.bsh=0;m.bshMax=0;m.bshT=0;m.bshTot=0}}
 // 首腦走近時帶出手下
 if(m.hp>0&&m.kind==='elite'&&m.affix==='首腦'&&RO.lead&&!m.led&&m.angry&&!m.tw&&m.dist<=6){m.led=1;const k=slaveCall(m,T0(m)<30||living().length<2?2:3,[m.id]);if(k)log('warn',`✦ ${mName(m)}一聲令下，${k} 隻手下圍了上來！`,1)}
 if(S.hp>0||A.hd)pkStep(dt,D);
 // 首領輸出檢定機制（A 狂暴競速／B 再生護盾／C 終焉壓迫；試煉塔單人首領維持 300s 基礎久戰）
 if(m.kind==='boss'&&m.hp>0&&m.angry){
  if(m.bbuf){m.bbuf.t-=dt;if(m.bbuf.t<=0)m.bbuf=null}
  if(!m.tw){const f=m.hp/m.max;
   while(m.sm<RO.call.length&&f<=RO.call[m.sm]){m.sm++;const k=slaveCall(m,RO.callN[T0(m)<45?0:1],MAPS[S.map].m);if(k){log('warn',`⚠ ${MON[m.id].n}發出號令，召來了 ${k} 隻手下！`,1);emit('bossFx',{kind:'summon',m,name:'召喚手下！',el:mEl(m)})}}
   if(!m.ph2&&f<=RO.ph2){m.ph2=true;log('warn',`⚠ ${MON[m.id].n}改變了攻擊方式，開始交替使出「${bossAlt(m.id).n}」！`,1);emit('bossFx',{kind:'phase',m,name:'改變戰法！',el:mEl(m)})}}
  m.ft=(m.ft||0)+dt;
  const bm=m.tw?null:bossMech(m.id),lim=m.tw?300:bossEnrageAt(m.id),stp=bm?bm.step:30;
  const lv=m.ft>=lim?F((m.ft-lim)/stp)+1:0;
  if(lv>(m.fl||0)){m.fl=lv;m.atkM*=bm?bm.atkX:1.3;m.aoeM=(m.aoeM||1)*(bm?bm.aoeX:1);
   emit('bossFx',{kind:'frenzy',m,name:`久戰狂暴 ×${lv} 層！`,el:mEl(m),rage:true});
   log('warn',lv===1?`⚠ 戰鬥超過 ${lim} 秒，${MON[m.id].n}進入久戰狂暴（第 1 層）！普攻與大招威力開始暴漲！`:`⚠ ${MON[m.id].n}的久戰狂暴疊到第 ${lv} 層！`,1)}
  // B 類首領：限時能量結界（未於時間內打破即引爆強化全場衝擊）
  if(bm&&bm.shHp){
   if(m.bsh>0){m.bshT-=dt;if(m.bshT<=0){m.bsh=0;m.bshMax=0;m.bshT=0;m.bshTot=0;emit('bossFx',{kind:'burst',m,name:'能量結界引爆！',el:mEl(m),rage:true});log('warn',`⚠ 未能及時打破${MON[m.id].n}的能量結界，結界劇烈引爆！`,1);for(const y of living()){if(m.hp<=0)break;monAtk(m,y,'burst')}}}
   else{m.bshCd=(m.bshCd??bm.shCd)-dt;if(m.bshCd<=0){m.bshCd=bm.shCd;m.bsh=R(m.max*bm.shHp);m.bshMax=m.bsh;m.bshT=bm.shDur;m.bshTot=bm.shDur;emit('bossFx',{kind:'shieldOn',m,name:'能量結界展開！',el:mEl(m)});log('warn',`⚠ ${MON[m.id].n}展開了吸收 ${m.bsh.toLocaleString()} 傷害的能量結界！${bm.shDur} 秒內打不破將會引爆！`,1)}}
  }
  // B／C 類首領：狂怒期自體再生（輸出不足就會被拖住）
  if(m.rage&&bm&&bm.regIv){m.regT=(m.regT||0)+dt;if(m.regT>=bm.regIv){m.regT-=bm.regIv;const rec=Math.min(m.max-m.hp,R(m.max*bm.regHp));if(rec>0){m.hp+=rec;log('warn',`⚠ ${MON[m.id].n}在狂怒中再生了 ${rec.toLocaleString()} HP！`,0,'dt')}}}
 }
 if(m.hp>0&&m.kind==='boss'&&!m.rage&&m.hp<m.max*.3){m.rage=true;m.atkM*=BOSS.rage;m.aspd*=.8;m.rT=4;m.regT=0;emit('bossFx',{kind:'rage',m,name:`${MON[m.id].n}陷入狂怒！`,el:mEl(m),rage:true});log('warn',`⚠ ${MON[m.id].n}陷入狂怒，攻擊變得更兇猛了！`,1)}
 if(S.hp<=0&&!A.hd&&m.kind==='boss'&&!m.tw&&living().length)heroFall(m);
 if(S.hp<=0&&!(A.hd&&living().length))die();else if(m.hp<=0)kill();
}
const T0=m=>MON[m.id].lv;
function simulate(sec){let g=sec;while(g>0){const d=Math.min(.25,g);step(d);g-=d}}
// ── 離線收益：最多計算 24 小時。先實際模擬一段（最多 5 分鐘），其餘時間依這段的擊殺與收益速率推算 ──
const OFF_MAX=24*3600,OFF_SAMPLE=300;
const durTxt=s=>{s=Math.max(0,F(s));const h=F(s/3600),m=F(s/60)%60;return h?`${h} 小時${m?` ${m} 分`:''}`:m?`${m} 分鐘`:`${s} 秒`};
let RARE_ID=null;
function rareItem(k){if(!RARE_ID){RARE_ID={};const mn={};for(const id in MON)for(const[it,r]of MON[id].d)mn[it]=Math.min(mn[it]??1,r);for(const it in ITEMS)if(ITEMS[it].t==='card'||ITEMS[it].rare||ITEMS[it].uniq||(ITEMS[it].t!=='eq'&&(mn[it]??1)<.01))RARE_ID[it]=1}const it=IT(k);return it.t==='eq'?!!it.uniq||qOf(k)>=2:!!RARE_ID[bid(k)]}
function pois(l){if(l<=0)return 0;if(l<30){const e=Math.exp(-l);let k=0,p=1;do{k++;p*=Math.random()}while(p>e);return k-1}
 const g=Math.sqrt(-2*Math.log(Math.random()||1e-9))*Math.cos(2*Math.PI*Math.random());return Math.max(0,Math.round(l+Math.sqrt(l)*g))}
// 離線推算用：依取樣的擊殺速率，估計每秒賣掉落物的收入
// 首領經驗的分配比例
const bShare=(id='me')=>{const n=allies().length;return n<2?1:S.pt||!mcEach()?(1+ptExp()*(n-1))/n:ctbShare(allies().map(aid))(id)};
function offIncome(q,smp){if(!S.set.tidy)return 0;const b=der(),base=(1+b.b.luk*.005)*(1+b.drop)*(mft().drop||1),sh=ptShare(allies().length);let z=0;
 for(const key in q.km){const[id,kind]=key.split('|'),T=MON[id];if(!T||kind==='boss')continue;const luk=base*GAP_DROP(T.lv-S.blv)*(kind==='elite'?eliteD(T.lv):1)*sh*KG(T.lv)*(S.pt?1:mcRw(T.lv,allies().length));
  for(const[it,rate,qty]of T.d)if(ruleOf(it).r==='sell')z+=q.km[key]*rate*luk*(qty||1)*(IT(it).price||0)}
 return z/smp}
// 離線推算：把取樣那段的傷害、治療、施放次數照時間比例加上去（主角倒下的次數另外算）
function stGrow(o,f){const st=S.st,g=(a,b)=>a+R((a-(b||0))*f);st.dmg=g(st.dmg,o.d);st.pdmg=g(st.pdmg,o.p);st.ct+=(st.ct-o.c)*f;
 for(const id in st.who){const w=st.who[id],b=o.w[id]||newWho();for(const k of['t','tk','dn','k','ht','ms','cr'])if(k!=='dn'||id!=='me')w[k]=g(w[k],b[k]);
  for(const s in w.sk)w.sk[s]=w.sk[s].map((v,i)=>g(v,(b.sk[s]||[])[i]))}}
// dry：補給的錢已經用完的那一段，不再重新估算
function awayOne(sec,smpMax=OFF_SAMPLE,more,dry){
 sec=Math.min(sec,OFF_MAX);if(A.tw)towerEnd('離線時不會挑戰試煉塔');
 Q={bu:{},k:0,e:0,bs:0,b:0,j:0,it:{},dth:0,cd:0,bl:S.blv,jl:S.jlv,km:{},bb:0,bj:0,bd:0,pu:{},z0:S.zeny,lost:0,pot:0,dry:0,drop:{},halt:false,est:0};
 let smp=Math.min(sec,smpMax);
 // 分段推算時，首領交給後面的勝率公式算，取樣時就不再打一次
 if(more&&MAPS[S.map].boss&&(S.bossH||{})[S.map]&&A.ph!=='fight'){S.bossT[S.map]=Math.max(S.bossT[S.map]||0,S.gt+smp+130);A.mons=A.mons.filter(e=>e.kind!=='boss')}
 const st0=JSON.parse(JSON.stringify({w:S.st.who||{},d:S.st.dmg,p:S.st.pdmg,c:S.st.ct}));   // 每個人的統計在取樣前的樣子，推算時照比例放大
 simulate(smp);const q=Q;
 // 取樣剛好停在城裡或路上時，多跑一下等回到獵場，免得整段時間都算不到收穫
 for(let i=0;i<120&&smp<sec&&S.running&&MAPS[S.map].town;i++){simulate(1);smp++}
 let rest=sec-smp,left=0;
 if(rest>1&&S.running&&q.k>0&&!MAPS[S.map].town){
  // 補給的錢（扣掉保留金額）撐不到最後：先算到錢用完為止，剩下的時間沒有藥水，另外取樣再算
  const rk=Object.keys(q.pu).filter(k=>supRestock(k)&&ITEMS[k].buy),bagV=()=>rk.reduce((a,k)=>a+(S.inv[k]||0)*ITEMS[k].buy,0);
  if(rk.length&&!dry){const c=rk.reduce((a,k)=>a+q.pu[k]*ITEMS[k].buy,0)/smp,net=c-offIncome(q,smp);if(net>0){const t=(supMoney()+bagV())/net;if(t<rest-60){left=rest-t;rest=t}}}
  q.est=rest;
  // 倒下太多次：依行動方針提早停手
  // 首領：依最近戰績的勝率與重生時間（勝 30 分鐘、敗 10 分鐘）推算，不用取樣那幾分鐘的次數去放大
  const mpO=MAPS[S.map],bh=(S.bossH||{})[S.map],bRun=mpO.boss&&bh&&bh.w+bh.l>0&&bossOK(MON[mpO.boss].lv),wr=bRun?bh.w/(bh.w+bh.l):0,bAtt=bRun?1/(wr*BOSS_CD+(1-wr)*600+180):0;
  const lim=+S.set.deathStop||0,dr=Math.max(0,q.dth-q.bd)/smp+bAtt*(1-wr);let nd=dr*rest;
  if(lim&&dr*3600>=lim){const left=Math.max(0,lim-(A.runD||0)),th=left/dr;if(th<rest){rest=th;nd=left;q.halt=true}}
  const f=rest/smp;
  const bossN=bRun?Math.min(pois(rest*bAtt*wr),Math.ceil(rest/BOSS_CD)):0,bossX=bossN?R(mEXP(MON[mpO.boss].lv)*lvMul(MON[mpO.boss].lv)*10*(1+der().exp)*(mft().exp||1)*(mpO.xp||1)*(1+REB_EXP*(S.reb||0))*bShare()):0,xb=Math.max(0,q.b-q.bb),xj=Math.max(0,q.j-q.bj);
  const mxs=Object.entries(q.mx||{}).map(([id,[b,j]])=>[mcById(id),b,j]).filter(x=>x[0]);
  gainExp(R(xb*f)+bossX*bossN,R(xj*f)+R(bossX*.65)*bossN);
  for(const[c,b,j]of mxs){const x=bossN?mcExp(c,MON[mpO.boss].lv,10,bShare(c.id),0):0;mcGain(c,R(b*f)+x*bossN,R(j*f)+R(x*.65)*bossN)}
  nd=Math.round(nd);for(let i=0;i<nd;i++){const lose=Math.min(S.bexp,F(bNext(S.blv)*DEATH_EXP));S.bexp-=lose;q.lost+=lose;if(S.run)S.run.lx=(S.run.lx||0)+lose}
  S.st.deaths+=nd;stGrow(st0,f);whoSt(S).dn+=nd;q.dth+=nd;A.runD=q.halt?lim:0;
  // 擊殺與掉落：依這段每種魔物的擊殺速率，用掉落率直接算
  const dP=der(),base=(1+dP.b.luk*.005)*(1+dP.drop)*(mft().drop||1),ms=mst();let kn=0;
  const kml=Object.keys(q.km).filter(k=>k.split('|')[1]!=='boss').map(k=>[k,q.km[k]*f]);if(bossN)kml.push([mpO.boss+'|boss|',bossN]);
  for(const[key,n]of kml){const[id,kind,vr]=key.split('|'),T=MON[id];if(!T)continue;const nk=kind==='boss'?n:pois(n);kn+=nk;if(nk){codexKill(id,nk);led('kill',id,nk)}
   if(kind==='elite'){S.st.elite+=nk;q.e+=nk}else if(kind==='boss'){S.st.boss+=nk;q.bs+=nk}
   const luk=base*GAP_DROP(T.lv-S.blv),em=(kind==='elite'?eliteD(T.lv):1)*(kind==='boss'?1:ptShare(allies().length)*KG(T.lv)*(S.pt?1:mcRw(T.lv,allies().length)));
   for(const[it,rate,qty]of T.d){const pr=kind==='boss'?Math.min(1,rate*luk*em):rate*luk*em;let got=0;if(kind==='boss'){for(let i=0;i<n;i++)if(Math.random()<pr)got+=qty||1}else got=pois(n*pr)*(qty||1);
    if(got&&ITEMS[it].t==='eq'){for(let i=0;i<got;i++){const kk=rollEq(it,kind==='boss'?'b':kind==='elite'?'e':'n');q.drop[kk]=(q.drop[kk]||0)+1}}else if(got)q.drop[it]=(q.drop[it]||0)+got}
   if(kind==='elite'){const g=pois(n*.3*em/2);if(g)q.drop.stone=(q.drop.stone||0)+g}
   if(vr&&EL_ID[vr]){const g=pois(n*.45*em);if(g)q.drop['cr_'+EL_ID[vr]]=(q.drop['cr_'+EL_ID[vr]]||0)+g}}
  S.st.kills+=kn;q.k+=kn;ms.k+=kn;ms.b+=R(xb*f)+bossX*bossN;ms.d+=nd;
  // 收進行囊：會自動整理就照規則賣掉或存倉；不整理的話背不動的就留在原地
  const cap=dP.cap,ids=Object.keys(q.drop).sort((a,b)=>(rareItem(b)-rareItem(a))||(IT(b).price||0)-(IT(a).price||0));
  for(const k of ids){let n=q.drop[k];if(!S.set.tidy){const room=F(Math.max(0,cap-wt())/Math.max(.1,IT(k).w));if(n>room){led('left',bid(k),n-room);n=room}}
   if(n<=0)continue;if(IT(k).t==='card')gotCard(k);
   addItem(k,n);led('got',bid(k),n);q.it[k]=(q.it[k]||0)+n}
  if(S.set.tidy)tidyBag();if(A.ph!=='fight')mcEquip();
  // 補給：用掉的藥水回城補齊
  let pc=0;const pl=[];for(const k in q.pu){const n=R(q.pu[k]*f);if(supRestock(k)){const z=n*(ITEMS[k].buy||0);pc+=z;if(n){led('use',k,n);pl.push([k,z])}}else{const h=Math.min(n,S.inv[k]||0);if(h){addItem(k,-h);led('use',k,h)}}}   // 不會補貨的物品只用掉身上的
  if(left){pc=Math.max(0,pc-bagV());for(const k of rk)if(S.inv[k])addItem(k,-S.inv[k])}
  pc=Math.min(pc,supMoney());q.pot+=pc;
  // 明細：把實際付的錢依各種藥水的比例分攤，加總一定等於 pc
  {const all=pl.reduce((a,p)=>a+p[1],0);let lf=pc;pl.forEach(([k,z],i)=>{const v=i===pl.length-1?lf:all?R(pc*z/all):0;lf-=v;if(v)bought(k,Math.max(1,R(v/ITEMS[k].buy)),v)})}
  // 增益道具：照目前的效果繼續用，用到沒有為止；有設定補給的會花錢補
  for(const k in S.ibuf){const I=ITEMS[k],need=Math.max(0,Math.ceil((rest-S.ibuf[k])/I.dur)),h=Math.min(need,S.inv[k]||0),r=supRestock(k),c=r&&supSold(k,svcCity())?Math.min(need-h,F(supMoney()/I.buy)):0,u=h+c;if(h)addItem(k,-h);if(c){bought(k,c,c*I.buy);q.pot+=c*I.buy}if(u)led('use',k,u);if(u)q.bu[k]=(q.bu[k]||0)+u;if(u<need)delete S.ibuf[k];else S.ibuf[k]+=u*I.dur-rest}
  S.gt+=rest;S.st.time+=rest;if(S.run)S.run.t+=rest;
  if(q.halt){A.halt=false;S.running=false;enterMap(retCity());A.ph='idle';A.mon=null;clearCasts()}
 }
 for(const k in q.pu)q.pot+=q.pu[k]*(ITEMS[k].buy||0);   // 取樣那段用掉的；推算那段實際付的錢上面已經加了
 Q=null;if(left&&S.running&&!q.halt){q.dry=left;mergeQ(q,awayOne(left,120,true,true))}
 q.sec=sec;q.zn=S.zeny-q.z0;
 return q;
}
function offText(q){const its=Object.entries(q.it).filter(([k])=>rareItem(k));
 return`打倒 ${q.k.toLocaleString()} 隻（菁英 ${q.e}、首領 ${q.bs}）、經驗 +${q.b.toLocaleString()}${S.blv>q.bl?`、升到 Lv ${S.blv}`:''}、職業經驗 +${q.j.toLocaleString()}${S.jlv>q.jl?`、職業 Lv 升到 ${S.jlv}`:''}、銀鐘幣 ${q.zn>=0?'+':''}${q.zn.toLocaleString()}、倒下 ${q.dth} 次。稀有物：${its.map(([k,n])=>`${qTag(k)}${nm(k)}×${n}`).join('、')||'無'}${q.dry?`。補給的錢用完了，約有 ${durTxt(q.dry)}沒有藥水可用`:''}${q.halt?'。倒下次數到了行動方針的上限，已經停手回城':''}${q.storHalt?'。倉庫已滿，已依行動方針停手回城':''}`}
function offlineHTML(off,q){
 const all=Object.entries(q.it).sort((a,b)=>(IT(b[0]).price||0)*b[1]-(IT(a[0]).price||0)*a[1]),rare=all.filter(([k])=>rareItem(k)),rest=all.filter(([k])=>!rareItem(k));
 const chip=([k,n])=>`<span class="dch">${itIcon(k,22)}<span>${qTag(k)}${nm(k)}</span><small>×${n.toLocaleString()}</small></span>`;
 const bl=S.blv-q.bl,jl=S.jlv-q.jl;
 return`<p class="sub">你離開了 ${durTxt(off)}${off>OFF_MAX?'，最多計算 24 小時':''}。這段時間${S.name}在${MAPS[S.hunt]?.n||'獵場'}掛機的收穫：</p>
 ${offTreasure(q)}
 <div class="offh">
  <div><small>經驗值</small><b>+${q.b.toLocaleString()}</b><small>${bl>0?`◆ 升了 ${bl} 級，現在 Lv ${S.blv}`:S.blv>=LV_CAP?`Lv ${S.blv}・已達上限`:`Lv ${S.blv}・${pc(S.bexp,bNext(S.blv))}%`}</small><small>職業經驗 +${q.j.toLocaleString()}${jl>0?`・職業 Lv ${S.jlv}`:''}</small>${q.lost?`<small>倒下扣掉 −${q.lost.toLocaleString()}</small>`:''}</div>
  <div><small>銀鐘幣（淨收入）</small><b>${q.zn>=0?'+':''}${q.zn.toLocaleString()}</b><small>現在共 ${S.zeny.toLocaleString()}</small>${q.pot?`<small>其中補給 −${q.pot.toLocaleString()}</small>`:''}${q.dry?`<small class="warnt">▲ ${S.set.supKeep?'到了保留金額':'錢花光了'}，約有 ${durTxt(q.dry)}沒有藥水</small>`:''}</div>
  <div class="offr"><small>稀有物${rare.length?`（${rare.length} 項）`:''}</small>${rare.length?`<div class="offi">${rare.map(chip).join('')}</div>`:'<p class="sub">這段時間沒有稀有掉落。</p>'}</div>
 </div>
 <div class="offg">${[['討伐',q.k.toLocaleString(),`菁英 ${q.e}・首領 ${q.bs}`],['倒下',q.dth+' 次',q.dth?'▲ 可以到行動方針調整停手次數':'']].map(([l,v,sm])=>`<div><small>${l}</small><b>${v}</b>${sm?`<small>${sm}</small>`:''}</div>`).join('')}</div>
 ${Object.keys(q.bu).length?`<p class="sub">用掉的增益道具：${Object.entries(q.bu).map(([k,n])=>`${ITEMS[k].n} ×${n}`).join('、')}</p>`:''}
 ${q.sv?`<p class="sub">依整理規則分解了 ${q.sv.toLocaleString()} 件裝備：${gotTxt(q.svG)}（已存進倉庫）</p>`:''}
 ${q.trim?`<p class="sub">倉庫快滿時，自動分解了 ${q.trim.toLocaleString()} 件過時的裝備。</p>`:''}
 ${q.ovf?`<p class="sub">倉庫已滿（${storCap()} 格），${q.ovf.toLocaleString()} 件溢倉裝備已依設定改為${S.set.storFull==='sell'?'賣出':'分解／賣出'}（卡片、秘寶與傳說裝已保護留存）。</p>`:''}
 ${q.au&&q.au.length?`<p class="sub">執行的自訂規則：<br>${q.au.slice(0,12).map(esc).join('<br>')}${q.au.length>12?`<br>……共 ${q.au.length} 次`:''}</p>`:''}
 ${(()=>{const L=Object.entries(q.mlv||{}).map(([id,l])=>[mcById(id),l]).filter(x=>x[0]);return L.length?`<p class="sub">傭兵：${L.map(([c,l])=>`${esc(c.name)} Lv ${l}${c.blv>l?` → <b>${c.blv}</b>`:''}`).join('、')}</p>`:''})()}
 ${typeof dspOffHTML==='function'?dspOffHTML(q.dsp):''}
 ${q.halt?'<p class="sub">▲ 倒下次數到了行動方針設定的上限，角色已經停手回到城裡。</p>':''}
 ${q.ovHalt?`<p class="sub">▲ 負重超過 ${S.set.pickPct}%，整理後還是清不出空間，角色已依行動方針停手回到城裡。</p>`:q.storHalt?`<p class="sub">▲ 倉庫已滿（${storCap()} 格），角色已依行動方針停手回到城裡。</p>`:''}
 ${rest.length?`<details class="offo"><summary>其他收穫（${rest.length} 種）</summary><div class="offi">${rest.map(chip).join('')}</div></details>`:''}
 ${q.left?`<div class="offup"><span>▲ 行囊滿了，有 <b>${q.left.toLocaleString()}</b> 件掉落沒撿（從賣價低的開始放棄）。把「保留」改成賣出或存倉就不會浪費。</span><button type="button" class="btn sm" data-p="set" data-tidy="1">改整理規則</button></div>`:''}
 ${q.ovw?'<p class="sub">▲ 這段時間行囊超過 90%，全隊放不出技能也不會自然回復，收穫比平常少。</p>':''}
 ${(()=>{const n=upList().length;return n?`<div class="offup"><span>▲ 行囊和倉庫裡有 <b>${n}</b> 種比身上好的裝備。</span>${B('upgo','去看看','',false,'btn sm')}</div>`:''})()}
 <div class="offa">${B('closeoff','繼續冒險','',false,'btn pri')}</div>`}
function quiet(sec){const q=away(sec);return{q,text:offText(q)}}

