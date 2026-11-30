import test from "node:test";
import assert from "node:assert/strict";
import {arenaProfile,enemyArt,mixTint,HERO_ASSETS} from "../battle-art.mjs";
import {DUNGEONS} from "../data.mjs";
test("six campaign regions have separate visual profiles",()=>{
 const profiles=DUNGEONS.map(d=>arenaProfile({dungeonId:d.id}));
 assert.equal(new Set(profiles).size,6);
 assert.ok(profiles.every(p=>p.density>0 && p.density<=1));
});
test("boss palettes differ and hostile guards are not default white",()=>{
 const bosses=["basalt","bell","ember","eclipse","throne"].map(mechanic=>enemyArt({isBoss:true,mechanic,sprite:"./assets/sprite-clayshell.webp"},{}));
 assert.equal(new Set(bosses.map(b=>b.tint)).size,5);
 assert.notEqual(enemyArt({sprite:"./assets/sprite-guard.webp"},{dungeonId:"d2"}).tint,0xffffff);
});
test("status blends retain base colors; only shipped model is enabled",()=>{
 assert.equal(mixTint(0x000000,0xffffff,0),0);
 assert.equal(mixTint(0x000000,0xffffff,1),0xffffff);
 assert.equal(mixTint(0x000000,0xffffff,.5),0x808080);
 assert.deepEqual(Object.keys(HERO_ASSETS).filter(k=>HERO_ASSETS[k].ready),["knight"]);
});
