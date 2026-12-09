async (page) => {
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.reload();
 await page.evaluate(()=>{window.__realNeedle=makeNeedle;makeNeedle=function(){return{pos:0,stop(){},reset(){this.pos=0;},start(fn){var n=this;window.__frame=function(p,dt){n.pos=p;fn(p,dt);};}};};rng=()=>.5;window.__fresh=function(){stopAnims();S.meta=defaultMeta();S.run=newRun('流程验收','village',S.meta,'');S.run.sword=200;S.run.hp=S.run.maxHp=999;S.screen='main';S.panel='sect';S.currentEvent=null;S.pickedChoice=null;S.passivePicking=null;S.summary=null;S.summaryNext=null;S.sectTourney=null;};});
 const out={};
 await page.evaluate(()=>{__fresh();Object.assign(S.run,{sectId:'huashan',sectRank:2,chapter:5,chapterDays:17,chapterDay0:S.run.day});render();});
 await page.locator('#sect-tourney').click();
 for(let i=0;i<3;i++){
   if(await page.locator('#cb-flee').count())throw new Error('大比允许撤退');
   await page.evaluate(()=>{const z=document.getElementById('cb-zone2');__frame(parseFloat(z.style.left)+parseFloat(z.style.width)/2,0);document.getElementById('cb-main').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));});
   await page.waitForTimeout(1450);
   await page.locator('#sum-continue').click();
 }
 out.tourneyWin=await page.evaluate(()=>({champion:S.run.sectTourneyChampion,contrib:S.run.sectContrib,fame:S.run.fame,day:S.run.day,alive:!!S.run}));
 await page.evaluate(()=>{__fresh();Object.assign(S.run,{sectId:'wudang',sectRank:2,chapter:5,chapterDays:17,hp:1,sword:1});startSectTourney();});
 await page.evaluate(()=>{__frame(0,0);document.getElementById('cb-main').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));});await page.waitForTimeout(600);
 await page.evaluate(()=>{__frame(0,0);document.getElementById('cb-main').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));});await page.waitForTimeout(1450);
 out.tourneyLose=await page.evaluate(()=>({alive:!!S.run,hp:S.run.hp,done:S.run.sectTourneyDone,contrib:S.run.sectContrib}));
 await page.evaluate(()=>{__fresh();S.currentEvent=EVENTS.find(e=>e.id==='jianzhong');S.screen='event';render();});
 await page.locator('[data-choice="0"]').click();out.tombFirst=await page.evaluate(()=>S.run.tombMap);await page.locator('#ev-continue').click();
 await page.evaluate(()=>{S.currentEvent=EVENTS.find(e=>e.id==='jianzhong');S.screen='event';render();});await page.locator('[data-choice="0"]').click();
 out.tombEnemy=await page.evaluate(()=>({name:S.combat.enemy.name,kind:S.combat.spec.kind,tier:S.combat.spec.tier,stakes:S.combat.spec.stakes}));
 await page.evaluate(()=>{const z=document.getElementById('cb-zone2');__frame(parseFloat(z.style.left)+parseFloat(z.style.width)/2,0);document.getElementById('cb-main').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));});await page.waitForTimeout(1450);
 out.dugu=await page.evaluate(()=>S.run.techLevels.dugu);
 await page.evaluate(()=>{__fresh();S.run.techLevels.basic=3;S.run.techLevels.qingyuan=3;S.screen='train';render();});
 for(let i=0;i<3;i++){await page.evaluate(()=>{const z=document.querySelector('#train-crit');__frame(parseFloat(z.style.left)+parseFloat(z.style.width)/2,0);document.querySelector('#train-tap').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));});await page.waitForTimeout(600);}
 await page.waitForTimeout(750);await page.locator('#train-done').click();out.intent=await page.evaluate(()=>({intent:S.run.intent,breaks:S.run.intentBreaks}));
 await page.evaluate(()=>{__fresh();S.run.techLevels.basic=5;S.screen='main';S.panel='sword';S.passivePrompted=false;render();});
 await page.locator('#passive-later').click();await page.locator('[data-pick-passive="basic"]').click();await page.locator('[data-passive="1"]').click();await page.reload();
 out.persistence=await page.evaluate(()=>({choice:S.run.techPassiveChoice.basic,rank:S.run.sectRank}));
 return{out,errors};
}
