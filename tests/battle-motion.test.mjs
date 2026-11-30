import test from "node:test";
import assert from "node:assert/strict";
import { approachPoint, attackKind, combatTiming, newlyDefeated } from "../battle-motion.mjs";
test("melee approaches both directions and stops at weapon distance", () => {
  for (const [a,b] of [[{x:100,y:200,height:200},{x:400,y:170,height:200}],[{x:400,y:170,height:200},{x:100,y:200,height:200}]]) {
    const p=approachPoint(a,b);
    assert.ok(Math.abs(Math.hypot(p.x-b.x,p.y-b.y)-76)<1e-7);
    assert.ok(Math.hypot(p.x-a.x,p.y-a.y)<Math.hypot(b.x-a.x,b.y-a.y));
  }
  assert.deepEqual(approachPoint({x:10,y:10},{x:10,y:10}),{x:10,y:10});
});
test("classify melee, ranged, area, DOT, counter and troop support",()=>{
  assert.equal(attackKind("hero",{vfx:"slash"},"knight"),"melee");
  assert.equal(attackKind("hero",{vfx:"aoe_fire"},"knight"),"magic");
  assert.equal(attackKind("hero",{vfx:"arrow"},"archer"),"arrow");
  assert.equal(attackKind("front",{},"knight","ranger"),"arrow");
  assert.equal(attackKind("front",{},"knight","priest"),"magic");
  assert.equal(attackKind("enemy:a",{bossMove:"bell"}),"magic");
  assert.equal(attackKind("counter",{}),"melee");
  assert.equal(attackKind("dot",{}),"dot");
  assert.equal(attackKind("hero",null),"support");
});
test("arrow arrival equals damage time and recovery ends before next action",()=>{
  for (const k of ["melee","arrow","dot","support","magic"]) for(const reduced of [true,false]){
    const t=combatTiming(k,reduced);
    assert.ok(t.impact>=t.approach);
    assert.ok(t.total>=t.impact+t.recover);
    if(k==="arrow") assert.ok(Math.abs(t.release+t.flight-t.impact)<1e-7);
  }
});
test("death uses authoritative battle state and detects wave replacement",()=>{
  const before={waveIndex:0,heroHp:10,frontHp:5,enemies:[{uid:"a",hp:8},{uid:"b",hp:0}]};
  const after={waveIndex:0,heroHp:0,frontHp:3,enemies:[{uid:"a",hp:0},{uid:"b",hp:0}]};
  assert.equal(newlyDefeated(before,after,"hero"),true);
  assert.equal(newlyDefeated(before,after,"front"),false);
  assert.equal(newlyDefeated(before,after,"a"),true);
  assert.equal(newlyDefeated(before,after,"b"),false);
  assert.equal(newlyDefeated(before,{...after,waveIndex:1,enemies:[{uid:"c",hp:30}]},"a"),true);
});
