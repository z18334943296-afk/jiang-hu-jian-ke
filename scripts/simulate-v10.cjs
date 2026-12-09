'use strict';
// 代理策略模拟：真实数据/奖励/结算；操作水平模型见报告，不能等同真人通关率。
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');let seed=20261209;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const node={addEventListener(){},querySelectorAll(){return[]},style:{},classList:{add(){},remove(){}}};
const g={console,Math,Date,Number,Object,Array,JSON,String,location:{search:''},document:{getElementById(){return node}},window:{scrollTo(){}},localStorage:{getItem:()=>null,setItem(){}},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},requestAnimationFrame:()=>0,cancelAnimationFrame(){},performance:{now:()=>0},SFX:new Proxy({},{get:()=>()=>{}})};
vm.createContext(g);for(const f of ['data','sect','passives','state','flow','render','practice','escort','combat','epilogue'])vm.runInContext(fs.readFileSync(path.join(root,'js',f+'.js'),'utf8'),g);
g.render=()=>{};g.saveSoon=()=>{};g.save=()=>true;g.rng=random;
g.showSummary=(s,next)=>{g.S.summaryNext=next;g.S.screen='summary';};
let current;
const originalEndRun=g.endRun;g.endRun=function(r,...args){if(current)current.last=JSON.parse(JSON.stringify(r));return originalEndRun(r,...args);};
function drain(){for(let i=0;i<10&&g.S.run&&g.S.summaryNext;i++){let f=g.S.summaryNext;g.S.summaryNext=null;f();}if(g.S.currentEvent?.id==='sect_invite'&&g.S.run){const c=g.S.currentEvent.choices[0];if(g.sectCanJoin(g.S.run,'huashan')){current.invite??=g.S.run.chapter+1;g.applyOutcome(c.resolve(g.S.run),false);}g.S.currentEvent=null;}}
function fight(spec,source,extra={}){
 if(!g.S.run)return;const r=g.S.run,e=g.makeEnemy(spec.kind,spec.tier,random,extra.tourneyIdx,spec.enemyName);if(spec.enemyStyle)e.style=spec.enemyStyle;e.atk=Math.round(e.atk*g.fate.enemyAtkMult*10)/10;
 const st={pHp:r.hp},base=g.playerBaseDmg(r,spec,e.style);let hp=e.hp,guard=e.guardMax,exposed=false,pills=r.pills,crits=0;
 for(let round=0;round<80&&st.pHp>0&&hp>0;round++){
  if(st.pHp<r.maxHp*.45&&pills){pills--;st.pHp=Math.min(r.maxHp,st.pHp+Math.round(r.maxHp*.35));}
  // 中等偏熟练：20%金、65%黄、15%偏出；格挡成功60%，其中44%核心。
  let quality=random(),kind=exposed||quality<.2?'crit':quality<.85?'hit':'miss';if(kind==='crit')crits++;
  let a=g.passiveStrike(r,st,kind,exposed,base,random);exposed=false;hp-=a.damage;guard-=a.guard;if(hp<=0)break;if(guard<=0){guard=e.guardMax;exposed=true;continue;}
  const rush=!!spec.bossRush&&random()<.35,blocked=random()<.6,core=blocked&&random()<.44;
  const d=g.passiveDefend(r,st,e,core,blocked,rush,false,g.counterInfo(g.technique(r.equippedTech).style,e.style).good===false);hp-=d.counter;if(core&&rush)guard=Math.max(0,guard-Math.round(e.guardMax*.2));
 }
 const won=hp<=0&&st.pHp>0;g.S.combat={spec,source,enemy:e,...extra};
 if(source==='sect_tourney'){current.tourneyFights++;if(won)current.tourneyWins++;}
 g.handleCombatEnd({type:won?'win':'lose',hp:Math.max(0,st.pHp),pills,crits});drain();
}
g.startCombat=fight;
function apply(o,day=true,stamina=0,source='event'){if(!g.S.run)return false;const c=o.combat;const oc={...o};delete oc.combat;const ok=g.applyOutcome(oc,c?false:day,stamina);if(ok&&c)fight(c,source);drain();return !!g.S.run;}
function supplies(){let r=g.S.run;if(!r)return;while(r.hp<r.maxHp*.65&&r.silver>=15){r.silver-=15;r.hp=Math.min(r.maxHp,r.hp+Math.round(r.maxHp*.35));}while(r.pills<3&&r.silver>=15){r.silver-=15;r.pills++;}if(r.weaponIdx<g.WEAPONS.length-1&&r.silver>=g.weaponCost()){r.silver-=g.weaponCost();r.weaponIdx++;}if(r.stamina<30&&g.chapterDaysLeft(r)>2)apply({text:'策略住店',silver:-12,stamina:65},true);}
function advance(){let r=g.S.run;if(!r)return;while(g.promoteSect()){}if(r.sectId&&!g.sectMainTech(r)?.id)return;const t=g.sectMainTech(r);if(t&&!r.techLevels[t.id]&&r.sectContrib>=30){r.sectContrib-=30;r.techLevels[t.id]=1;r.equippedTech=t.id;}const id=r.equippedTech;if(r.techLevels[id]>=5&&r.techPassiveChoice[id]===undefined)r.techPassiveChoice[id]=0;for(let i=1;i<=3;i++)if(r.sectRank>=i&&current.ranks[i]===undefined)current.ranks[i]=r.chapter+1;}
function train(){const r=g.S.run;if(!r)return;const total=random()<.4?90:62;apply({text:'策略验剑',swordProg:Math.round(total*g.fate.trainMult),stamina:-14,intentUp:g.attemptIntentBreak(r,total===90,random)},true);if(g.S.run)g.S.run.gateTrainDone=true;}
function escort(id){let r=g.S.run;if(!r)return;const tier=g.escortTierDef(id);r.stamina=Math.max(0,r.stamina-g.escortStaminaCost(r,tier));g.startJourney(tier);g.S.gateEscort=false;
 for(let i=0;i<35&&g.S.run&&g.S.escortJourney;i++){
  const j=g.S.escortJourney;
  if(j.phase==='travel')g.journeyTravelDone();else if(j.phase==='choice'){const choices=g.JOURNEY_CHOICES[j.choiceType].options;let c=j.choiceType==='fork'?1:choices.findIndex(c=>!c.lock||!c.lock(g.S.run));g.resolveJourneyChoice(c<0?0:c);}else if(j.phase==='ambush')g.resolveJourneyAmbush(0);drain();
 }
}
function event(ev){let r=g.S.run;if(!r||!ev)return;g.S.lastEventId=ev.id;let choices=ev.choices.filter(c=>(!c.when||c.when(r))&&(!c.lock||!c.lock(r)));let c=choices[0];if(ev.id==='sect_invite'){c=choices[0];current.invite??=r.chapter+1;}if(c)apply(c.resolve(r,g.luckBonus(),random),true,-10);}
function run(road,policy){
 current={invite:null,ranks:{},tourneyFights:0,tourneyWins:0,reached:0};g.S.meta=g.defaultMeta();g.S.run=g.newRun('模拟剑客','village',g.S.meta,'shenli');Object.assign(g.S,{screen:'main',summaryNext:null,currentEvent:null,routePending:null,escortJourney:null,sectTourney:null,gateEscort:false,lastEventId:''});
 let final;
 for(let ch=0;ch<8&&g.S.run;ch++){
  current.reached=ch+1;
  let r=g.S.run;r.road=road;r.route=g.genRoute(ch,!!r.sectId,road);const rt=r.route;
  for(let layer=1;layer<rt.layers.length&&g.S.run;layer++){
   supplies();advance();r=g.S.run;if(!r)break;
   let ids=rt.edges[rt.current]||[],options=rt.layers[layer].filter(n=>ids.includes(n.id));if(!options.length)throw new Error('路线无可达节点');
   const n=policy==='escort'?(options.find(n=>n.type==='sect')||options.find(n=>n.type==='train')||options[Math.floor(random()*options.length)]):options[Math.floor(random()*options.length)];rt.current=n.id;
   if(n.type==='event')event(g.drawEventFor(r,g.S.lastEventId));else{const choices=g.routeNodeChoices(n.type,r).filter(c=>!c.lock||!c.lock(r));if(choices[0])apply(choices[0].resolve(r,g.luckBonus(),random),true,-8,'route');}
   if(g.S.run&&g.chapterDaysLeft(g.S.run)<=0){g.S.run=null;break;}
  }
  if(!g.S.run)break;r=g.S.run;
  // 主动走 P0 指定来源，不把未触发当作已学；所有奖励仍走真实 resolve/结算。
  if(ch===1&&!r.techLevels.qingyuan){event(g.EVENTS.find(e=>e.id==='oldman'));if(g.S.run)event(g.EVENTS.find(e=>e.id==='local_tourney'));}
  if(ch===2&&g.S.run){const ev=g.EVENTS.find(e=>e.choices.some(c=>c.label.includes('落英')));if(ev){const c=ev.choices.find(c=>c.label.includes('落英'));if(!c.when||c.when(g.S.run))apply(c.resolve(g.S.run,g.luckBonus(),random),true,-10);}}
  supplies();advance();if(!g.S.run)break;
  if(ch===5&&g.S.run.sectRank>=2){current.tourneyEntered=true;g.startSectTourney();}
  if(!g.S.run)break;
  train();supplies();if(!g.S.run)break;
  escort(ch>=3?'risky':'safe');if(!g.S.run)break;
  r=g.S.run;if(ch>=3&&r.escortsDone<1){g.S.run=null;break;}if(g.chapterDaysLeft(r)<=0){g.S.run=null;break;}
  final=JSON.parse(JSON.stringify(r));g.clearChapter();advance();
 }
 const r=g.S.run||current.last||final;delete current.last;return{...current,complete:!!g.S.run?.roadDone,contrib:r?.sectContribTotal||0,techs:Object.keys(r?.techLevels||{}),champion:!!r?.sectTourneyChampion};
}
const N=2000,output={seed:20261209,N,model:'固定代理策略；三金40%，出剑金20%/黄65%/偏15%，格挡60%（核心占44%），不含真人操作差异；非实机通关率',scenarios:[]};
for(const [name,road,policy]of[['押镖型','guan','escort'],['官道随机','guan','random'],['山道随机','shan','random']]){
 const rows=[];for(let i=0;i<N;i++)rows.push(run(road,policy));const pct=n=>+(100*n/N).toFixed(2),invites={},ranks={};for(const r of rows){invites[r.invite??'未招揽']=(invites[r.invite??'未招揽']||0)+1;for(let k=1;k<=3;k++)if(r.ranks[k]){ranks[k]??={};ranks[k][r.ranks[k]]=(ranks[k][r.ranks[k]]||0)+1;}}
 const contrib=rows.map(r=>r.contrib).sort((a,b)=>a-b),entered=rows.filter(r=>r.tourneyEntered).length,champ=rows.filter(r=>r.champion).length;
 output.scenarios.push({name,completed:pct(rows.filter(r=>r.complete).length),inviteChapters:invites,ranks,learned:Object.fromEntries(g.TECHNIQUES.map(t=>[t.id,pct(rows.filter(r=>r.techs.includes(t.id)).length)])),contrib:{p25:contrib[499],median:contrib[999],p75:contrib[1499]},tourney:{entered,champions:champ,conditionalChampionPct:entered?+(100*champ/entered).toFixed(2):null}});
}
fs.mkdirSync(path.join(root,'.test-artifacts'),{recursive:true});fs.writeFileSync(path.join(root,'.test-artifacts/simulation.json'),JSON.stringify(output,null,2));console.log(JSON.stringify(output,null,2));
