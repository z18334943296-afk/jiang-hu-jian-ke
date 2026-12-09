"use strict";
/* v10.0：被动数值只在此表定义；实战和推演均使用下面的纯结算函数。 */
var TECH_PASSIVES = {
  basic: [{id:"shouzhuo",name:"守拙",desc:"偏出×0.6、架势4；普通格挡承伤15%",mods:{miss:0.6,missGuard:4,block:0.15}}, {id:"xueyong",name:"血勇",desc:"半血及以下出剑伤害+30%",mods:{lowHp:1.3}}],
  qingyuan: [{id:"qingguang",name:"青光",desc:"暴击削架势18；破防追击×2.4",mods:{critGuard:18,exposed:2.4}}, {id:"huichun",name:"回春",desc:"每胜一场恢复10气血",mods:{winHeal:10}}],
  kuangfeng: [{id:"lianji",name:"连击",desc:"暴击50%追加半伤一剑、削架势3",mods:{critExtraChance:0.5,extra:0.5,extraGuard:3}}, {id:"jifeng",name:"疾风",desc:"命中叠暴击半宽0.75，最多3层；偏出或格挡清零",mods:{streak:0.75,streakMax:3}}],
  taiji: [{id:"jieli",name:"借力",desc:"核心格挡反击系数0.80",mods:{counter:0.8}}, {id:"huajin",name:"化劲",desc:"成功格挡回血4；普通格挡承伤15%",mods:{blockHeal:4,block:0.15}}],
  emei: [{id:"fenghou",name:"封喉",desc:"暴击伤害×2.6",mods:{crit:2.6}}, {id:"qianjun",name:"千钧",desc:"普通命中伤害×1.25",mods:{hit:1.25}}],
  luoying: [{id:"binfen",name:"缤纷",desc:"命中及以上25%使敌方下次攻击减伤30%",mods:{weakenChance:0.25,weaken:0.7}}, {id:"feihua",name:"飞花",desc:"普通命中20%追加半伤一剑、削架势3",mods:{hitExtraChance:0.2,extra:0.5,extraGuard:3}}],
  xueying: [{id:"xueji",name:"血祭",desc:"暴击吸血15%，每剑最多8",mods:{leech:0.15,leechCap:8}}, {id:"xuenu",name:"血怒",desc:"半血及以下出剑+30%、暴击×2.5",mods:{lowHp:1.3,lowCrit:2.5}}],
  dugu: [{id:"pojin",name:"破尽",desc:"出剑架势伤害翻倍",mods:{guardMult:2}}, {id:"wuzhao",name:"无招",desc:"出剑基础伤害+15%",mods:{base:1.15}}],
  wanjian: [{id:"wanjian",name:"万剑",desc:"战斗伤害与暴击区按剑意+1层计算",mods:{intent:1}}, {id:"tianjian",name:"天剑",desc:"每场第一剑伤害×1.5（偏出也消耗）",mods:{first:1.5}}]
};
TECHNIQUES.forEach(function(t){ t.passives = TECH_PASSIVES[t.id]; });
function activePassive(run, techId) {
  if (!run) return null;
  var id = techId || run.equippedTech, choice = (run.techPassiveChoice || {})[id];
  if (id !== run.equippedTech || (run.techLevels[id] || 0) < 5 || (choice !== 0 && choice !== 1)) return null;
  return (TECH_PASSIVES[id] || [])[choice] || null;
}
function techPassiveMod(run, kind) {
  var p = activePassive(run);
  return p && Object.prototype.hasOwnProperty.call(p.mods,kind) ? p.mods[kind] : null;
}
function combatIntent(run) { return run.intent + (techPassiveMod(run,"intent") || 0); }
function combatCritHalf(run, st) {
  return (3.4 + technique(run.equippedTech).crit + combatIntent(run)*0.7)/2 +
    (st.windStreak || 0)*(techPassiveMod(run,"streak") || 0);
}
function passiveStrike(run, st, kind, exposed, base, random) {
  var mod=function(k,f){var v=techPassiveMod(run,k);return v===null?f:v;};
  var low=st.pHp <= run.maxHp/2;
  var critMult=low?mod("lowCrit",mod("crit",2.1)):mod("crit",2.1);
  var mult=exposed?mod("exposed",critMult):kind==="crit"?critMult:kind==="hit"?mod("hit",1):mod("miss",0.3);
  var first=!st.firstStrikeDone;
  var b=base*(low?mod("lowHp",1):1)*(first?mod("first",1):1);
  var dmg=Math.max(1,Math.round(b*mult*(0.9+random()*0.2)));
  var guard=(kind==="crit"?mod("critGuard",10):kind==="hit"?6:mod("missGuard",2))*mod("guardMult",1);
  var extra=0, chance=kind==="crit"?mod("critExtraChance",0):kind==="hit"?mod("hitExtraChance",0):0;
  if(chance && random()<chance){extra=Math.max(1,Math.round(b*mod("extra",0)));guard+=mod("extraGuard",0);}
  var heal=kind==="crit"?Math.min(run.maxHp-st.pHp,mod("leechCap",0),Math.round(dmg*mod("leech",0))):0;
  st.pHp=Math.min(run.maxHp,st.pHp+heal);
  st.windStreak=kind==="miss"?0:Math.min(mod("streakMax",0),(st.windStreak||0)+1);
  st.firstStrikeDone=true;
  var weakenedNow=kind!=="miss" && mod("weakenChance",0) && random()<mod("weakenChance",0);
  if(weakenedNow)st.weakened=true;
  var p=activePassive(run), notes=[];
  var triggered=p && (extra||heal||weakenedNow||(low&&mod("lowHp",1)>1)||
    p.id==="shouzhuo"&&kind==="miss"||p.id==="qingguang"&&kind==="crit"||
    p.id==="fenghou"&&kind==="crit"||p.id==="qianjun"&&kind==="hit"||
    p.id==="tianjian"&&first||p.id==="jifeng"||p.id==="wuzhao"||p.id==="pojin"||p.id==="wanjian");
  if(triggered)notes.push(p.name+(extra?"·追加伤害 "+extra:"")+(heal?"·回血 "+heal:"")+(weakenedNow?"·敌方下招减伤30%":"")+(p.id==="jifeng"?"·疾风 "+st.windStreak+"层":"")+(low&&mod("lowHp",1)>1?"·绝境一剑+30%":""));
  return {damage:dmg+extra,guard:guard,notes:notes};
}
function passiveDefend(run, st, enemy, core, blocked, rush, timeout, counterBad) {
  var mod=function(k,f){var v=techPassiveMod(run,k);return v===null?f:v;};
  var taken=Math.round(enemy.atk*(counterBad?1.15:1)*(rush?1.7:1));
  if(run.talentId==="tiebu")taken=Math.round(taken*0.85);
  if(st.weakened){taken=Math.round(taken*mod("weaken",1));st.weakened=false;}
  if(run.sectId==="wudang" && blocked)taken=Math.round(taken*0.95);
  var damage=core?Math.max(1,Math.round(taken*0.2)):blocked?Math.max(1,Math.round(taken*mod("block",0.25))):Math.round(taken*(timeout&&!st.shifted?1.15:1));
  var heal=blocked?mod("blockHeal",0):0;
  /* 先承伤，气血归零不靠格挡回血复活。 */
  st.pHp-=damage;heal=st.pHp>0?Math.min(run.maxHp-st.pHp,heal):0;st.pHp+=heal;
  if(blocked)st.windStreak=0;
  var counter=core?Math.max(1,Math.round((6+run.sword*0.9)*(WEAPONS[run.weaponIdx]||WEAPONS[0]).dmg*techDmgMult(run)*mod("counter",0.45)*(rush?1.6:1))):0;
  return {damage:damage,counter:counter,heal:heal};
}
function pendingPassive(run) {
  return TECHNIQUES.find(function(t){return (run.techLevels[t.id]||0)>=5 && !Object.prototype.hasOwnProperty.call(run.techPassiveChoice||{},t.id);});
}
function passiveCardHtml(run,tech){
  var lvl=run.techLevels[tech.id]||0,choice=(run.techPassiveChoice||{})[tech.id];
  return '<div style="margin-top:.5rem;font-size:13px;line-height:1.7">'+tech.passives.map(function(p,i){return '<p style="margin:.25rem 0;'+(choice===i?'color:var(--accent-ink);font-weight:600':'color:var(--dim)')+'">'+(choice===i?'已选 · ':'')+p.name+'：'+p.desc+(choice!==undefined&&choice!==i?'（'+(run.techRespecUsed[tech.id]?'已重修':'内门可重修：30贡献，每世一次')+'）':'')+'</p>';}).join('')+(lvl>=5&&choice===undefined?'<button class="btn-sub" data-pick-passive="'+tech.id+'">圆满·待选被动（未选无被动，选择后胜算会变化）</button>':lvl<5?'<p>5层解锁二选一，仅主修生效</p>':'')+'</div>';
}
function chooseTechPassive(id, choice) {
  var r=S.run;if(!r || (r.techLevels[id]||0)<5 || (choice!==0&&choice!==1) || !TECH_PASSIVES[id])return false;
  if(Object.prototype.hasOwnProperty.call(r.techPassiveChoice,id))return false;
  r.techPassiveChoice[id]=choice;S.passivePicking=null;save();render();return true;
}
function passiveChoicesHtml(run) {
  var id=S.passivePicking;if(!id)return "";
  return '<div class="notes-overlay"></div><aside class="card" role="dialog" aria-label="选择圆满被动" style="position:fixed;z-index:1001;left:5%;right:5%;top:15%;max-height:75dvh;overflow:auto"><h3>《'+esc(technique(id).name)+'》已至5层圆满，选一门被动</h3><p>仅主修生效。选定锁定；入派内门后可花30贡献重修，每本每世一次。</p>'+TECH_PASSIVES[id].map(function(p,i){return '<button class="choice-btn" data-passive="'+i+'"><b>'+p.name+'</b><br>'+p.desc+'</button>';}).join("")+'<button class="btn-plain" id="passive-later">稍后选择（未选无被动）</button></aside>';
}
function bindPassiveChoices(){app.querySelectorAll('[data-passive]').forEach(function(b){b.addEventListener('click',function(){chooseTechPassive(S.passivePicking,Number(b.dataset.passive));});});var b=document.getElementById('passive-later');if(b)b.onclick=function(){S.passivePicking=null;render();};}
