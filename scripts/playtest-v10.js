async (page) => {
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.reload();
  await page.evaluate(()=>{
    window.__realNeedle=makeNeedle;
    makeNeedle=function(){return{stop(){},start(fn){window.__needleFrame=fn;}};};
    rng=()=>.1;
  });
  const results=[];
  const entries=await page.evaluate(()=>TECHNIQUES.flatMap(t=>t.passives.map((p,i)=>({tech:t.id,choice:i,name:p.name}))));
  for(const entry of entries){
    await page.evaluate(({tech,choice})=>{
      stopAnims();S.meta=defaultMeta();S.run=newRun('实战验剑','village',S.meta,'');
      Object.assign(S.run,{sword:10,maxHp:200,hp:70});S.run.techLevels[tech]=5;S.run.equippedTech=tech;S.run.techPassiveChoice[tech]=choice;
      S.passivePicking=null;S.passivePrompted=true;
      S.combat={source:'event',spec:{stakes:'friendly',intro:'实机被动验证',kind:'disciple',winText:'试剑毕',winSilver:0,winFame:0},enemy:{name:'验剑弟子',hp:tech==='qingyuan'&&choice===1?1:9999,atk:10,guardMax:9999,style:'平',speed:1000}};S.screen='combat';render();
    },entry);
    const kind=entry.tech==='basic'&&entry.choice===0?'miss':entry.tech==='emei'&&entry.choice===1||entry.tech==='luoying'?'hit':'crit';
    await page.evaluate(kind=>{
      const z=document.getElementById('cb-zone2'),l=parseFloat(z.style.left),w=parseFloat(z.style.width);
      __needleFrame(kind==='miss'?0:kind==='hit'?l+w+1:l+w/2,0);
      document.getElementById('cb-main').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
    },kind);
    await page.waitForTimeout(600);
    if(entry.tech==='taiji'){
      await page.evaluate(()=>{const z=document.getElementById('cb-zone1');__needleFrame(parseFloat(z.style.left)+parseFloat(z.style.width)/2,0);document.getElementById('cb-main').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));});
      await page.waitForTimeout(600);
    }
    if(entry.tech==='qingyuan'&&entry.choice===1){
      await page.waitForTimeout(850);
    }
    const state=await page.evaluate(()=>({text:document.getElementById('cb-msg')?.innerText||S.run.log.join('\n'),hp:S.run.hp,errors:document.body.innerText.includes('NaN')}));
    const triggered=state.text.includes(entry.name)||entry.tech==='taiji'&&entry.choice===0&&state.text.includes('反手一剑');
    results.push({...entry,triggered,text:state.text.slice(-260),nan:state.errors});
    if(!triggered)throw new Error('未观察到被动：'+entry.name+' '+state.text);
    await page.screenshot({path:'C:/Users/z1833/Documents/ChatGPT/AI游戏/jiang-hu-jian-ke/.test-artifacts/passive-'+entry.tech+'-'+entry.choice+'.png',fullPage:true});
  }
  await page.evaluate(()=>{makeNeedle=__realNeedle;rng=Math.random;stopAnims();S.meta=defaultMeta();S.run=newRun('门派验收','village',S.meta,'');Object.assign(S.run,{sectId:'huashan',sectRank:0,sectContrib:1000,sectContribTotal:200,sword:20,intent:1});S.screen='main';S.panel='sect';S.passivePicking=null;render();});
  for(let i=0;i<3;i++)await page.locator('#sect-promote').click();
  await page.locator('[data-sect-buy="body"]').click();await page.locator('[data-sect-buy="body"]').click();
  const limit=await page.locator('[data-sect-buy="body"]').isDisabled();
  await page.locator('[data-sect-buy="dugu"]').click();
  await page.locator('#sect-free').click();
  const training=await page.locator('#sect-free').isDisabled();
  const sizes=[];
  for(const [width,height] of [[390,844],[768,1024],[1440,900]]){
    await page.setViewportSize({width,height});
    sizes.push(await page.evaluate(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,rank:S.run.sectRank,dugu:S.run.techLevels.dugu,text:document.body.innerText.includes('NaN')})));
    await page.screenshot({path:'C:/Users/z1833/Documents/ChatGPT/AI游戏/jiang-hu-jian-ke/.test-artifacts/sect-'+width+'.png',fullPage:true});
  }
  return{results,errors,limit,training,sizes};
}
