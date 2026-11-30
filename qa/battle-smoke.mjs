import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const url=process.env.STARFORT_URL || "http://127.0.0.1:4173/";
await fs.mkdir("qa-output",{recursive:true});
const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const reports=[];
try {
 for(const config of [
   {name:"desktop-knight",width:1366,height:768,cls:"knight"},
   {name:"mobile-mage",width:844,height:390,cls:"mage"},
   {name:"mobile-archer",width:844,height:390,cls:"archer"},
   {name:"no-webgl",width:1024,height:576,cls:"knight",fallback:true},
 ]){
   const page=await browser.newPage({viewport:{width:config.width,height:config.height}});
   const errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   if(config.fallback) await page.addInitScript(()=>{
     const original=HTMLCanvasElement.prototype.getContext;
     HTMLCanvasElement.prototype.getContext=function(type,...args){
       return /^webgl/i.test(type)?null:original.call(this,type,...args);
     };
   });
   try {
     await page.goto(url);
     await page.evaluate(async cls=>{
       const e=await import("./engine.mjs?v=10");
       const state={...e.createInitialState(cls,"STARFORT QA"),started:true,level:10,cleared:["d1"],unlockAll:true};
       const battle=e.createDungeonBattle(state,"d2");
       if(!battle) throw Error("QA battle setup failed");
       state.battle={...battle,activeUid:"hero",rage:100};
       e.saveState(state);
     },config.cls);
     await page.reload();
     await page.locator("#battle-unit-hud-layer [data-uid=hero]").waitFor({state:"visible",timeout:30000});
     const hero=page.locator("#battle-unit-hud-layer [data-uid=hero]");
     const box=await hero.boundingBox();
     assert.ok(box && box.x>=0 && box.y>=0 && box.y+box.height<=config.height+1,"hero HUD fits viewport");
     assert.equal(await page.locator("#battle-ui-layer .skill-btn").count(),5);
     assert.equal(await page.locator("#battle-ui-layer .skill-btn svg").count(),5);
     if(config.fallback) await page.locator(".battle-fallback-fighter img").first().waitFor({state:"visible"});
     else await page.locator(".pixi-stage-canvas").waitFor({state:"visible"});
     await page.waitForTimeout(900);
     await page.screenshot({path:"qa-output/"+config.name+"-before.png"});
     const skill=page.locator("#battle-ui-layer .skill-btn").first();
     await skill.click({timeout:15000});
     await page.waitForTimeout(1800);
     await page.screenshot({path:"qa-output/"+config.name+"-after.png"});
     assert.deepEqual(errors,[]);
     reports.push({scenario:config.name,passed:true});
   } catch(e) {
     reports.push({scenario:config.name,passed:false,error:String(e),pageErrors:errors});
     await page.screenshot({path:"qa-output/"+config.name+"-failure.png"}).catch(()=>{});
   } finally {await page.close();}
 }
} finally {
 await browser.close();
 await fs.writeFile("qa-output/report.json",JSON.stringify(reports,null,2));
 console.log(JSON.stringify(reports,null,2));
}
assert.ok(reports.every(r=>r.passed),"One or more browser scenarios failed");
