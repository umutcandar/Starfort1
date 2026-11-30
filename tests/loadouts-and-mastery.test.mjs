import assert from "node:assert/strict";
import test from "node:test";
import { BOSS_GUARD, BOSS_MASTERIES, DUNGEONS } from "../data.mjs?v=9";
import {
  activateSylph, applyLoadout, blitzDungeon, castBattleRune, createDungeonBattle, createInitialState,
  equipItem, getBossMasteryProgress, getEquippedRunes, hydrateState, performPrestige, previewLoadout,
  resolveHeroTurn, resolveUnitTurn, salvageItem, saveLoadout, switchTroop, toggleEquippedRune,
  unlockOrUpgradeRune, useBattlePotion,
} from "../engine.mjs";

function profile() {
  const state = createInitialState("mage");
  state.level = 6;
  state.gold = 8000;
  state.crystal = 2000;
  state.gear.owned.push("w_steel", "r_ember");
  state.buildings.barracks = 3;
  state.sylphs = { owned: ["iris"], active: "iris", levels: { iris: 2 } };
  state.runes = { owned: ["r_heal", "r_rage"], levels: { r_heal: 2, r_rage: 1 } };
  return state;
}

function bossBattle(state, dungeonId, changes) {
  const dungeon = DUNGEONS.find((entry) => entry.id === dungeonId);
  const boss = dungeon.waves.at(-1).at(-1);
  const battle = createDungeonBattle(state, dungeonId);
  return {
    ...battle, waveIndex: battle.totalWaves - 1, activeUid: "hero", heroActions: 2, rage: 80,
    enemies: [{ ...boss, maxHp: boss.hp, uid: "boss", turnsTaken: 0, intent: "attack", ...changes }],
    actors: [
      { kind: "hero", uid: "hero", spd: 100, atb: 0 },
      { kind: "enemy", uid: "boss", spd: 100, atb: 0 },
    ],
  };
}

test("loadouts restore a named combination without altering resources or upgrades", () => {
  let state = equipItem(equipItem(profile(), "w_steel"), "r_ember");
  state = switchTroop(state, "priest");
  state = toggleEquippedRune(state, "r_rage");
  state.gear.enhances.w_steel = 4;
  state = saveLoadout(state, "boss", "  Ön Hat  ");
  assert.equal(state.loadouts.boss.name, "Ön Hat");
  assert.equal(previewLoadout(state, "boss").active, true);

  state = activateSylph(switchTroop(equipItem(state, "w_iron"), "guard"), null);
  state = toggleEquippedRune(state, "r_rage");
  state = saveLoadout(state, "arena", "Hızlı Düello");
  state = hydrateState(JSON.parse(JSON.stringify(state)));
  const result = applyLoadout(state, "boss");
  assert.equal(result.state.gear.equipped.weapon, "w_steel");
  assert.equal(result.state.gear.equipped.ring, "r_ember");
  assert.equal(result.state.gear.enhances.w_steel, 4);
  assert.equal(result.state.activeTroop, "priest");
  assert.equal(result.state.sylphs.active, "iris");
  assert.deepEqual(getEquippedRunes(result.state), ["r_heal"]);
  assert.equal(result.state.gold, state.gold);
  assert.equal(previewLoadout(result.state, "boss").active, true);
  assert.equal(applyLoadout({ ...state, battle: createDungeonBattle(state, "d1") }, "boss"), null);
});

test("a missing saved item keeps the currently equipped item and stays visible after reload", () => {
  let state = saveLoadout(equipItem(profile(), "w_steel"), "arena", "");
  state = equipItem(state, "w_iron");
  state = salvageItem(state, "w_steel").state;
  const result = applyLoadout(hydrateState(JSON.parse(JSON.stringify(state))), "arena");
  assert.deepEqual(result.missing, ["Gümüş Şafak Kılıcı"]);
  assert.equal(result.state.gear.equipped.weapon, "w_iron");
  assert.equal(result.state.loadouts.arena.gear.weapon, "w_steel");
  assert.equal(result.state.loadouts.arena.name, "Arena");
});

test("rune selection preserves old defaults and controls actual casting", () => {
  let state = profile();
  assert.deepEqual(getEquippedRunes(state), ["r_heal", "r_rage"]);
  state = toggleEquippedRune(state, "r_heal");
  state = unlockOrUpgradeRune(state, "r_guard");
  assert.ok(state.runes.owned.includes("r_guard"));
  assert.deepEqual(getEquippedRunes(state), ["r_rage"]);
  const battle = { ...createDungeonBattle(state, "d1"), activeUid: "hero", rage: 25 };
  assert.equal(castBattleRune({ ...state, battle }, "r_heal"), null);
  assert.equal(castBattleRune({ ...state, battle }, "r_rage").state.battle.rage, 55);
});

test("a finishing shield break awards mastery once, and fast raids never grant it", () => {
  const state = { ...profile(), cleared: ["d1", "d2"] };
  const battle = bossBattle(state, "d2", { hp: 12, shield: 45, bossCharge: 1 });
  const result = resolveHeroTurn(state, battle, "m_lance", "boss").state;
  assert.equal(result.battle.rewards.mastery, "d2");
  assert.equal(result.diamonds - state.diamonds, BOSS_MASTERIES.d2.reward.diamonds);
  assert.deepEqual(result.bossMasteries, ["d2"]);

  const again = resolveHeroTurn(result, battle, "m_lance", "boss").state;
  assert.equal(again.battle.rewards.mastery, undefined);
  assert.equal(again.diamonds, result.diamonds);
  assert.deepEqual(blitzDungeon(state, "d2").state.bossMasteries, []);
});

test("potion mastery records both kinds, survives reload and ignores unavailable potions", () => {
  const state = { ...profile(), cleared: ["d1", "d2", "d3"] };
  const fixture = bossBattle(state, "d4", { hp: 10 });
  assert.equal(useBattlePotion({ ...state, battle: fixture }, "hp_pot"), null);
  const won = resolveHeroTurn(state, fixture, "m_bolt", "boss").state;
  assert.equal(won.battle.rewards.mastery, "d4");
  for (const id of ["hp_pot", "rage_pot"]) {
    const battle = { ...fixture, heroHp: fixture.heroHp - 100 };
    const used = useBattlePotion({ ...state, battle }, id).state;
    const loaded = hydrateState(JSON.parse(JSON.stringify(used)));
    assert.equal(getBossMasteryProgress(loaded, loaded.battle).done, false);
    const after = resolveHeroTurn(loaded, loaded.battle, "m_bolt", "boss").state;
    assert.equal(after.battle.rewards.mastery, undefined);
  }
  const oldBattle = { ...fixture, masteryRun: undefined };
  const old = hydrateState({ ...state, battle: oldBattle });
  assert.equal(resolveHeroTurn(old, old.battle, "m_bolt", "boss").state.battle.rewards.mastery, undefined);
});

test("the final mastery needs reactions to both phases in one battle and survives prestige", () => {
  const state = { ...profile(), cleared: ["d1", "d2", "d3", "d4", "d5"], labyrinthFloor: 10 };
  const begun = bossBattle(state, "d6", { bossCharge: 1, activeMove: "ember" });
  const guarding = resolveHeroTurn(state, begun, BOSS_GUARD.id).state;
  const after = resolveUnitTurn(guarding, { ...guarding.battle, activeUid: "boss" }).state.battle;
  assert.equal(getBossMasteryProgress(state, after).count, 1);

  const one = { ...after, activeUid: "hero", enemies: [{ ...after.enemies[0], hp: 1 }] };
  assert.equal(resolveHeroTurn(state, one, "m_bolt", "boss").state.battle.rewards.mastery, undefined);

  const final = { ...one, enemies: [{ ...one.enemies[0], activeMove: "throne", bossCharge: after.heroActions - 1 }] };
  const done = resolveHeroTurn(state, final, "m_lance", "boss").state;
  assert.equal(done.battle.rewards.mastery, "d6");
  assert.deepEqual(performPrestige(done).bossMasteries, ["d6"]);
});
