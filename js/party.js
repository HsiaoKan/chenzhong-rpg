/* ---------- 隊伍成員：把 S.pt（隊伍資料）接成實際參戰的角色 S.party ----------
 目前是單機版，隊員是遊戲產生的冒險者；之後接上伺服器時，只要換掉 S.pt.members 的來源即可。
 S.pt.lv0 是玩家入隊時的等級：玩家升級時，隊員也跟著升一樣多。 */
const LOOT_ROLE={sw:'tank',mg:'sup',ar:'dps'};
const memLv=m=>clamp(m.lv+(S.blv-(S.pt&&S.pt.lv0||S.blv)),1,LV_CAP);
// Lv 50 起一定已經二轉；一路跟著玩家升上來的隊員，照職業預設派系轉職
const memAdv=(m,lv)=>!!m.adv||lv>=50;
const memRoute=(m,lv)=>memAdv(m,lv)?(m.route||LOOT_ROLE[m.cls]):null;
const memJlv=(lv,adv)=>adv?clamp(R((lv-45)*1.3),1,70):Math.min(50,lv);
const squad=()=>A&&A.tw?[]:S.party;      // 試煉塔是個人挑戰，隊員不參加
function syncParty(){
 if(!S.pt){const act=mcActive(),out=S.party.filter(c=>!act.includes(c));
  for(const c of out){if(A&&A.rt)for(const k in A.rt){const ca=A.rt[k].cast;if(ca&&ca.ac.tgt===c)ca.ac.tgt=null}delete CC[c.id];if(A&&A.rt)delete A.rt[c.id];if(A&&A.thr)delete A.thr[c.id];if(A&&A.ctb)delete A.ctb[c.id]}
  for(const c of act)if(!S.party.includes(c)){c.buffs=c.buffs||{};if(!c.dead||!(c.rt>0)||inCity()){c.dead=false;c.rt=0;const d=der(c);c.hp=d.maxhp;c.sp=d.maxsp}out.push(c)}
  if(out.length){S.bossH={}}S.party=act;if(typeof formSync==='function')formSync();return}
 if(S.pt.lv0==null)S.pt.lv0=S.blv;
 const old=S.party;
 S.party=S.pt.members.map((m,i)=>{const id=`${S.pt.id}_${i}`,lv=memLv(m),adv=memAdv(m,lv),o=old.find(c=>c.id===id),b=o||{id,pt:1,hp:1,sp:1,buffs:{},dead:false,rt:0,fresh:1};
  Object.assign(b,{name:m.name,cls:m.cls,g:SEX[m.g]?m.g:'f',lv,adv,route:memRoute(m,lv)});
  if(b.fresh){delete b.fresh;const d=der(compChar(b));b.hp=d.maxhp;b.sp=d.maxsp}return b});
}
function leaveParty(){if(!S.pt)return;S.pt=null;S.bossH={};syncParty();if(A)for(const k in A.rt||{}){const c=A.rt[k].cast;if(c&&c.ac.tgt&&c.ac.tgt.dead)c.ac.tgt=null}}
// 隊員的裝備：品質與強化隨等級提高，大約是同等級一般玩家的程度（沒有卡片）
const GEAR_PREF={weapon:{sw:['A','G','C','S'],mg:['M','K','i','C'],ar:['A','G','C','S']},armor:['P','D','#','T'],shield:['P','D','#','Q'],head:['H','P','#','K'],legs:['S','F','P','#'],foot:['P','F','#','D'],acc:['#','C','S','P']};
const GEAR_MAIN={sw:'s',mg:'i',ar:'d'};
const prefAff=(it,cls,n)=>(Array.isArray(GEAR_PREF[it.slot])?GEAR_PREF[it.slot]:GEAR_PREF[it.slot][cls]).map(c=>c==='#'?GEAR_MAIN[cls]:c).filter(c=>affOK(c,it)).slice(0,n).map(c=>[c,Math.max(1,R(AFF[c].base*(.5+it.lv/50)*.8))]);
const bestAcc=lv=>{const a=Object.keys(ITEMS).filter(k=>ITEMS[k].t==='eq'&&ITEMS[k].slot==='acc'&&!ITEMS[k].cls&&ITEMS[k].lv<=lv).sort((x,y)=>ITEMS[y].lv-ITEMS[x].lv);return[a[0]||null,a[1]||null]};
// 隊員造成的傷害倍率：二轉以前較低，避免靠隊友跳級太快；Lv 50 起固定
const compDmg=lv=>.45+.4*clamp((lv-38)/12,0,1);
function npcGear(cls,route,lv){const eq=compEq(cls,lv,route),q=lv>=50?2:lv>=45?1:0,r=lv>=70?4:lv>=50?3:lv>=45?2:0;if(lv>=45)[eq.acc1,eq.acc2]=bestAcc(lv);
 if(!q)return eq;for(const s in eq){const id=eq[s];if(id)eq[s]=buildKey({id,q,roll:q>1?1.03:1,aff:prefAff(ITEMS[id],cls,q),el:null,cards:[]},r)}return eq}
/* 掉落分配：帶傭兵時全部歸主角。只有在別人的隊伍裡（S.pt）才由全隊輪流分配；首領的掉落每個人各自判定 */
const ptShare=n=>S.pt&&n>1?(1+PT_EXP*(n-1))/n:1;
