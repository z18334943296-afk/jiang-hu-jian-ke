"use strict";
VERSION_LOG[0].items.push("九本剑法5层解锁被动二选一，仅主修生效；内门可花30贡献重修，每本每世一次。","四级门派职位、贡献商店、每章月俸与长老传功；两门剑法3层后，本层首次三金必破剑意。","第6章真传可参加三轮门派大比；叛门追杀与三章禁入、剑冢残图任务链、四项轮回继承及四派宗风。");
var SECT_RANKS=[{name:"外门",total:0,sword:0,intent:0,pay:5},{name:"内门",total:40,sword:8,intent:0,pay:10},{name:"真传",total:100,sword:12,intent:0,pay:20},{name:"长老",total:180,sword:16,intent:1,pay:40}];
var SECT_SHOP=[
 {id:"pill",name:"疗伤丹×1",rank:0,cost:15,pills:1}, {id:"silver",name:"银两+30",rank:0,cost:10,silver:30},{id:"prog",name:"修为+20",rank:0,cost:10,prog:20},
 {id:"page",name:"研读残页·修为+50",rank:1,cost:25,prog:50},{id:"level",name:"本门剑法+1层",rank:1,cost:40,level:1},{id:"body",name:"体魄丹·气血上限+3",rank:1,cost:40,maxHp:3,limit:2},
 {id:"dugu",name:"独孤九剑参修（华山、剑术20）",rank:2,cost:120,tech:"dugu"},{id:"greatpill",name:"镇派丹·气血上限+8",rank:2,cost:60,maxHp:8,limit:1},{id:"teach",name:"掌门亲传·本门剑法+1层",rank:2,cost:60,level:1,limit:1},
 {id:"weapon",name:"镇派宝剑·佩剑+1档",rank:3,cost:150,weapon:1,limit:1},{id:"power",name:"掌门传功·修为+100",rank:3,cost:80,prog:100,chapter:true,limit:1},{id:"pills",name:"门派秘药·疗伤丹×3",rank:3,cost:40,pills:3}
];
var SECT_CUSTOMS={huashan:"华山宗风：论剑胜场名声+50%；同门挑战不可撤退。",wudang:"武当宗风：成功格挡承伤再减5%；侠义低于-20时不能晋升或领传功。",emei:"峨眉宗风：成功结交朋友额外名声+2；侠义低于-20时不能晋升或领传功。",xuedao:"血刀宗风：劫镖赏银+30%；入派侠义-3，正派招揽关闭，正派奇遇权重减半。"};
EVENTS.push({id:"sect_challenge",title:"同门邀剑",banner:"duel",text:"同门抱拳邀你切磋。华山门规重剑不避战，其他门派可婉拒。",when:function(r){return !!r.sectId;},choices:[
 {label:"应战",hint:"点到为止，无银两、名声或贡献奖励；华山不可撤退",resolve:function(r){return {text:"同门请剑，以武会友。",combat:{kind:"disciple",tier:rk(r),stakes:"friendly",sameSectChallenge:true,intro:"同门切磋，点到为止。",winText:"同门收剑，拱手称谢。",winSilver:0,winFame:0}};}},
 {label:"婉拒",lock:function(r){return r.sectId==="huashan"?"华山宗风：不得拒战同门挑战":null;},resolve:function(){return {text:"你说明另有要事，同门抱拳相送。"};}}
]});
function nemesisName(r){var elder=sectName(r.formerSect)+"执法长老";return r.formerSect&&r.chapter-r.sectLeftChapter<2&&r.enemies[elder]!==undefined?elder:Object.keys(r.enemies)[0]||"仇家";}
function normalizeTeamMeta(m){m.keptTechs=Array.isArray(m.keptTechs)?m.keptTechs.filter(function(id){return TECHNIQUES.some(function(t){return t.id===id;});}):[];m.maxIntent=Math.max(0,Math.min(5,Number(m.maxIntent)||0));m.sectsJoined=Array.isArray(m.sectsJoined)?m.sectsJoined:[];return m;}
function normalizeTeamRun(r){
 if(!r)return r;
 r.sectRank=Math.max(0,Math.min(3,Math.floor(Number(r.sectRank)||0)));
 if(typeof r.sectContribTotal!=="number")r.sectContribTotal=Math.max(0,r.sectContrib||0);
 ["sectShopBought","techPassiveChoice","techRespecUsed"].forEach(function(k){if(!r[k]||typeof r[k]!=="object"||Array.isArray(r[k]))r[k]={};});
 Object.keys(r.techPassiveChoice).forEach(function(id){if(!TECHNIQUES.some(function(t){return t.id===id;}) || (r.techPassiveChoice[id]!==0&&r.techPassiveChoice[id]!==1))delete r.techPassiveChoice[id];});
 ["sectTourneyDone","sectTourneyChampion","tombMap"].forEach(function(k){r[k]=!!r[k];});
 if(typeof r.intentBreaks!=="number")r.intentBreaks=0;
 if(!r.intentBreakLayers||typeof r.intentBreakLayers!=="object")r.intentBreakLayers={};
 if(typeof r.sectLeftChapter!=="number")r.sectLeftChapter=-99;
 if(typeof r.sectTrainingChapter!=="number")r.sectTrainingChapter=-1;
 if(typeof r.sectSalaryChapter!=="number")r.sectSalaryChapter=-1;
 r.formerSect=r.formerSect||null;r.bloodSectJoined=!!r.bloodSectJoined||r.sectId==="xuedao";
 var stage=r.sectTourneyStage;
 if(!stage||!Number.isInteger(stage.round)||stage.round<0||stage.round>2||!Number.isFinite(stage.tier))r.sectTourneyStage=null;
 return r;
}
var baseNewRunV10=newRun;
newRun=function(name,origin,meta,talentId){normalizeTeamMeta(meta);var r=normalizeTeamRun(baseNewRunV10(name,origin,meta,talentId));var up=meta.upgrades||{};
 if(up.scrolls&&meta.keptTechs.indexOf("qingyuan")>=0)r.techLevels.qingyuan=1;
 if(up.scrolls>=2&&meta.keptTechs.indexOf("luoying")>=0)r.techLevels.luoying=1;
 r.fame+=(up.oldfriends||0)*20;r.intent=up.embers?1:0;return r;};
UPGRADES.push({id:"scrolls",name:"前世残卷",desc:"需前世习得：1级带青元，2级再带落英（均1层）",costs:[100,220]},{id:"oldfriends",name:"故人旧识",desc:"新一世开局名声+20/40",costs:[60,140]},{id:"rerolls",name:"天命重掷",desc:"开局天赋换批次数增加到3/4",costs:[50,120]},{id:"embers",name:"剑意余烬",desc:"开局剑意1层；2级三金随机突破概率75%（开局仍1层）",costs:[150,300]});
function sectCanJoin(r,id){return SECTS.some(function(s){return s.id===id;}) && !r.sectId && (r.chapter||0)>=(typeof r.sectLeftChapter==="number"?r.sectLeftChapter:-99)+3 && (id==="xuedao"?r.karma<=-10:!r.bloodSectJoined&&r.karma>-20);}
function sectVirtueOk(r){return r.sectId!=="wudang"&&r.sectId!=="emei" || r.karma>=-20;}
function sectPromotionReason(r){if(!r||!r.sectId||r.sectRank>=3)return "无需晋升";if(!sectVirtueOk(r))return "侠义低于-20，暂停晋升";var n=SECT_RANKS[r.sectRank+1];return r.sectContribTotal<n.total?"累计贡献不足":r.sword<n.sword?"剑术不足":r.intent<n.intent?"剑意不足":"";}
function promoteSect(){var r=S.run;if(!r||!r.sectId||r.sectRank>=3||!sectVirtueOk(r))return false;var n=SECT_RANKS[r.sectRank+1];if(r.sectContribTotal<n.total||r.sword<n.sword||r.intent<n.intent)return false;r.sectRank++;save();render();return true;}
function addSectContrib(r,n){r.sectContrib=Math.max(0,(r.sectContrib||0)+n);if(n>0)r.sectContribTotal=(r.sectContribTotal||0)+n;}
function sectTeachCost(r,lvl){return (r.sectRank>=2?10:r.sectRank>=1?15:20)*lvl;}
function sectMainTech(r){return TECHNIQUES.find(function(t){return t.sectId===r.sectId&&t.tier===2;});}
function shopKey(r,item){return item.id+(item.chapter?":"+r.chapter:"");}
function sectShopReason(r,item){
 if(!r||!r.sectId)return "尚未入派";if(r.sectRank<item.rank)return "需"+SECT_RANKS[item.rank].name;
 if(item.limit&&(r.sectShopBought[shopKey(r,item)]||0)>=item.limit)return "已达限购";
 if(r.sectContrib<item.cost)return "贡献不足";
 if(item.tech&&(r.sectId!=="huashan"||r.sword<20||r.techLevels.dugu))return "需华山、剑术20、未习得独孤";
 if(item.level){var t=sectMainTech(r);if(!t||!r.techLevels[t.id]||r.techLevels[t.id]>=5)return "需本门剑法未圆满且已习得";}
 if(item.weapon&&r.weaponIdx>=WEAPONS.length-1)return "佩剑已满档";
 if(item.pills&&r.pills+item.pills>9)return "疗伤丹上限9";return "";
}
function sectPurchase(id){var r=S.run,item=SECT_SHOP.find(function(i){return i.id===id;});if(!item||sectShopReason(r,item))return false;var before=snapshotRun(r);r.sectContrib-=item.cost;r.sectShopBought[shopKey(r,item)]=(r.sectShopBought[shopKey(r,item)]||0)+1;
 if(item.pills)r.pills+=item.pills;if(item.silver)r.silver+=item.silver;if(item.prog)gainSwordProg(r,item.prog,[]);if(item.maxHp){r.maxHp+=item.maxHp;r.hp+=item.maxHp;}if(item.weapon)r.weaponIdx++;
 if(item.tech)r.techLevels[item.tech]=1;
 if(item.level){var t=sectMainTech(r);r.techLevels[t.id]++;if(r.techLevels[t.id]===5)S.passivePicking=t.id;}
 S.sectFeedback=diffChips(before,snapshotRun(r)).join(" · ");save();render();return true;}
function sectFreeTraining(){var r=S.run;if(!r||!r.sectId||r.sectRank<3||r.stamina<10||r.sectTrainingChapter===r.chapter||!sectVirtueOk(r))return false;r.sectTrainingChapter=r.chapter;var b=snapshotRun(r);r.stamina-=10;gainSwordProg(r,40,[]);S.sectFeedback=diffChips(b,snapshotRun(r)).join(" · ");save();render();return true;}
function respecTech(id){var r=S.run;if(!r||!r.sectId||r.sectRank<1||r.sectContrib<30||r.techRespecUsed[id]||!Object.prototype.hasOwnProperty.call(r.techPassiveChoice,id)||(r.techLevels[id]||0)<5)return false;r.sectContrib-=30;r.techRespecUsed[id]=true;delete r.techPassiveChoice[id];S.passivePicking=id;save();render();return true;}
function sectSalary(r){if(r.sectId&&r.sectSalaryChapter!==r.chapter){var pay=SECT_RANKS[r.sectRank].pay;r.silver+=pay;r.sectSalaryChapter=r.chapter;r.log.unshift("师门月俸 +"+pay+" 两（本章一次）。");}}
function qualifiedIntentBreak(r){return r.intent<5 && Object.keys(r.techLevels).filter(function(id){return r.techLevels[id]>=3;}).length>=2 && !r.intentBreakLayers[r.intent];}
function attemptIntentBreak(r,success,random){if(!success)return false;if(qualifiedIntentBreak(r)){r.intentBreakLayers[r.intent]=true;r.intentBreaks++;return true;}return random()<(S.meta.upgrades.embers>=2?0.75:0.5);}
function sectPanelHtml(r){if(!r.sectId)return legacySectPanelHtml(r);var n=SECT_RANKS[Math.min(3,r.sectRank+1)];return '<div class="card" style="margin-top:1rem">'+(SECT_BANNERS[r.sectId]?'<img src="'+SECT_BANNERS[r.sectId]+'" alt="'+sectName(r.sectId)+'" style="width:100%;height:5rem;object-fit:cover;border-radius:6px" />':'')+'<h3>'+sectName(r.sectId)+' · '+SECT_RANKS[r.sectRank].name+'</h3><p>'+SECT_CUSTOMS[r.sectId]+'</p><p>当前贡献 '+r.sectContrib+' · 累计贡献 '+r.sectContribTotal+'</p><p>'+esc(S.sectFeedback||"")+'</p>'+(r.sectRank<3?'<button id="sect-promote" class="btn-accent">晋升'+n.name+'（累计'+n.total+'，剑术'+n.sword+'，剑意'+n.intent+'）</button>':'<button id="sect-free" class="btn-accent"'+(r.stamina<10||r.sectTrainingChapter===r.chapter||!sectVirtueOk(r)?' disabled':'')+'>掌门传功（每章一次，体力10，修为40）</button>')+'<h3>藏经阁</h3>'+SECT_SHOP.filter(function(i){return i.id!=="dugu"||r.sectId==="huashan";}).map(function(i){var reason=sectShopReason(r,i);return '<button class="choice-btn" data-sect-buy="'+i.id+'"'+(reason?' disabled':'')+'>'+SECT_RANKS[i.rank].name+'层 · '+i.name+'（'+i.cost+'贡献）'+(i.limit?' · 限'+i.limit+(i.chapter?'/章':'/世'):'')+(reason?' · '+reason:'')+'</button>';}).join("")+'<h3>本门授艺</h3>'+TECHNIQUES.filter(function(t){return t.sectId===r.sectId&&t.id!=="dugu";}).map(function(t){var lvl=r.techLevels[t.id]||0,cost=lvl?sectTeachCost(r,lvl):30;return '<button class="choice-btn" data-sect-teach="'+t.id+'"'+(lvl>=5||r.sectContrib<cost?' disabled':'')+'>'+t.name+' · '+lvl+'层 · '+(lvl?'指点精进':'参修')+'（'+cost+'贡献）</button>';}).join("")+TECHNIQUES.filter(function(t){return (r.techLevels[t.id]||0)>=5;}).map(function(t){return '<button class="choice-btn" data-respec="'+t.id+'"'+(r.sectRank<1||r.sectContrib<30||r.techRespecUsed[t.id]||!Object.prototype.hasOwnProperty.call(r.techPassiveChoice,t.id)?' disabled':'')+'>重修被动·'+t.name+'（30贡献，每世一次）'+(r.techRespecUsed[t.id]?' · 已重修':'')+'</button>';}).join("")+(r.chapter===5?'<button id="sect-tourney" class="btn-accent"'+(r.sectRank<2||r.sectTourneyDone?' disabled':'')+'>参加门派大比（需真传，本世一次；每轮1日，不可撤退）</button>':'')+(r.sectTourneyStage?'<button id="sect-tourney-resume" class="btn-accent">继续门派大比·第'+(r.sectTourneyStage.round+1)+'轮（已结算奖励不会重复）</button>':'')+'</div>'+passiveChoicesHtml(r);}
function bindSectPanel(){if(S.panel!=="sect")return;var resume=document.getElementById('sect-tourney-resume');if(resume)resume.onclick=resumeSectTourney;var b=document.getElementById('sect-promote');if(b)b.onclick=promoteSect;b=document.getElementById('sect-free');if(b)b.onclick=sectFreeTraining;b=document.getElementById('sect-tourney');if(b)b.onclick=startSectTourney;
 var promote=document.getElementById('sect-promote');if(promote){promote.disabled=!!sectPromotionReason(S.run);promote.title=sectPromotionReason(S.run);}
 app.querySelectorAll('[data-sect-buy]').forEach(function(b){b.onclick=function(){sectPurchase(b.dataset.sectBuy);};});app.querySelectorAll('[data-respec]').forEach(function(b){b.onclick=function(){respecTech(b.dataset.respec);};});
 app.querySelectorAll('[data-sect-teach]').forEach(function(b){b.onclick=function(){var r=S.run,id=b.dataset.sectTeach,t=technique(id);if(!r||t.sectId!==r.sectId)return;var lvl=r.techLevels[id]||0,cost=lvl?sectTeachCost(r,lvl):30;if(lvl>=5||r.sectContrib<cost)return;var before=snapshotRun(r);r.sectContrib-=cost;r.techLevels[id]=lvl+1;if(!lvl)r.equippedTech=id;if(lvl+1===5)S.passivePicking=id;S.sectFeedback=diffChips(before,snapshotRun(r)).join(' · ');save();render();};});bindPassiveChoices();}
var SECT_TOURNEY_FOES=["门派大比·同门好手","门派大比·内堂首席","门派大比·真传魁首"];
function startSectTourney(){var r=S.run;if(!r||!r.sectId||r.chapter!==5||r.sectRank<2||r.sectTourneyDone)return false;r.sectTourneyDone=true;sectTourneyRound(0,rankIdx(r.fame));return true;}
function resumeSectTourney(){var r=S.run,s=r&&r.sectTourneyStage;if(!s||r.chapter!==5||chapterDaysLeft(r)<=0)return false;sectTourneyRound(s.round,s.tier);return true;}
function sectTourneyRound(i,tier){S.sectTourney={round:i,tier:tier};S.run.sectTourneyStage={round:i,tier:tier};save();startCombat({kind:"disciple",tier:tier+i+1,stakes:"friendly",enemyName:SECT_TOURNEY_FOES[i],intro:"同门大比第"+(i+1)+"轮：点到为止，不可撤退。",winText:"你胜下这一轮。",winSilver:0,winFame:[5,10,20][i]},"sect_tourney",{winContrib:[10,20,40][i]});}
function sectTourneyEnd(res,c,nr){
 var stage=S.sectTourney||nr.sectTourneyStage,won=res.type==="win";if(!stage)return;
 var before=snapshotRun(S.run);nr.day++;
 if(won){addSectContrib(nr,c.winContrib||0);nr.fame+=c.spec.winFame;nr.duelsWon++;nr.hp=Math.min(nr.maxHp,nr.hp+(techPassiveMod(nr,"winHeal")||0));if(stage.round===2)nr.sectTourneyChampion=true;}else nr.hp=Math.max(1,nr.hp);
 nr.sectTourneyStage=won&&stage.round<2?{round:stage.round+1,tier:stage.tier}:null;
 nr.log=[SECT_TOURNEY_FOES[stage.round]+(won?"获胜，贡献 +"+c.winContrib+"，名声 +"+c.spec.winFame:"止步，保留此前奖励")].concat(nr.log).slice(0,40);
 S.run=nr;S.combat=null;save();
 showSummary({heading:won?"大比胜场":"大比止步",title:SECT_TOURNEY_FOES[stage.round],text:won?"本轮贡献 +"+c.winContrib+"，名声 +"+c.spec.winFame+"。阵间不自动回血（胜利被动仍生效），下一场出剑前可服丹。":"点到为止，保留已获奖励，本世大比结束。",deltas:diffChips(before,snapshotRun(nr))},function(){if(won&&nr.sectTourneyStage&&chapterDaysLeft(S.run)>0)resumeSectTourney();else{S.sectTourney=null;S.screen="main";render();}});
}
