import assert from "node:assert/strict";
import test from "node:test";
import { BOSS_GUARD, DUNGEONS } from "../data.mjs?v=9";
import {
  createDungeonBattle, createInitialState, getBattleDefeatAdvice, getBossCue, hydrateState,
  resolveHeroTurn, resolveUnitTurn,
} from "../engine.mjs";

function bossBattle(classId, dungeonId, { active = "hero", enemy: changes, ...battleChanges } = {}) {
  const state = { ...createInitialState(classId), cleared: ["d1", "d2"] };
  const battle = createDungeonBattle(state, dungeonId);
  const definition = DUNGEONS.find((dungeon) => dungeon.id === dungeonId).waves[1][1];
  const enemy = {
    ...definition, uid: "boss", maxHp: definition.hp, intent: "attack", shield: 0, turnsTaken: 0, ...changes,
  };
  state.battle = {
    ...battle,
    waveIndex: 1,
    enemies: [enemy],
    actors: [
      { kind: "hero", uid: "hero", spd: 100, atb: 0 },
      { kind: "enemy", uid: "boss", spd: 100, atb: 0 },
    ],
    activeUid: active,
    ...battleChanges,
  };
  return state;
}

function withoutRandomness(run) {
  const random = Math.random;
  Math.random = () => 0.5;
  try { run(); } finally { Math.random = random; }
}

test("a boss telegraph gives the hero a turn even if the boss comes up again first", () => {
  withoutRandomness(() => {
    const state = bossBattle("mage", "d3", { active: "boss" });
    const preparing = resolveUnitTurn(state, state.battle).state;
    assert.equal(getBossCue(preparing.battle).mechanic.name, "Çan Dalgası");
    const waiting = { ...preparing.battle, activeUid: "boss" };
    const result = resolveUnitTurn(preparing, waiting);
    assert.equal(result.state.battle.heroHp, waiting.heroHp);
    assert.equal(result.state.battle.frontHp, waiting.frontHp);
    assert.equal(result.events.length, 0);
    assert.ok(getBossCue(result.state.battle));
  });
});

test("breaking the Golem's shell preserves the opening until the hero can strike", () => {
  withoutRandomness(() => {
    const state = bossBattle("knight", "d2", {
      heroActions: 2, rage: 70,
      enemy: { bossCharge: 1, shield: 100, intent: "preparing" },
    });
    const broken = resolveHeroTurn(state, state.battle, "k_bash", "boss").state;
    assert.equal(getBossCue(broken.battle), null);
    assert.equal(broken.battle.enemies[0].shield, 0);
    assert.equal(broken.battle.lastTactic.label, "Kabuk kırıldı");
    assert.ok(broken.battle.enemies[0].exposed);

    const bossTurn = { ...broken.battle, activeUid: "boss" };
    const opening = resolveUnitTurn(broken, bossTurn).state.battle;
    assert.ok(opening.enemies[0].exposed);
    assert.equal(getBossCue(opening), null);
    const before = { ...opening, activeUid: "hero" };
    const normal = { ...before, enemies: before.enemies.map((enemy) => ({ ...enemy, exposed: false })) };
    const stronger = resolveHeroTurn(broken, before, "k_slash", "boss");
    const standard = resolveHeroTurn(broken, normal, "k_slash", "boss");
    assert.ok(stronger.events.find((ev) => ev.type === "hit").amount > standard.events.find((ev) => ev.type === "hit").amount);
    assert.equal(stronger.state.battle.enemies[0].exposed, false);
  });
});

test("a finishing blow still reports the shell break", () => {
  withoutRandomness(() => {
    const state = bossBattle("mage", "d2", {
      heroActions: 2, rage: 70,
      enemy: { bossCharge: 1, shield: 30, hp: 20, intent: "preparing" },
    });
    const { battle } = resolveHeroTurn(state, state.battle, "m_lance", "boss").state;
    assert.equal(battle.status, "won");
    assert.equal(battle.lastTactic.label, "Kabuk kırıldı");
    assert.equal(battle.enemies[0].exposed, false);
  });
});

test("Savun protects hero and front line, and the knight counters once", () => {
  withoutRandomness(() => {
    const state = bossBattle("knight", "d3", { heroActions: 2, enemy: { bossCharge: 1, intent: "preparing" } });
    const guarding = resolveHeroTurn(state, state.battle, BOSS_GUARD.id).state;
    assert.equal(guarding.battle.rage, state.battle.rage + BOSS_GUARD.rageGain);
    assert.equal(resolveHeroTurn(guarding, { ...guarding.battle, activeUid: "hero" }, BOSS_GUARD.id), null);
    const guarded = resolveUnitTurn(guarding, { ...guarding.battle, activeUid: "boss" });
    const direct = resolveUnitTurn(state, { ...state.battle, activeUid: "boss" });
    assert.ok(guarded.state.battle.heroHp > direct.state.battle.heroHp);
    assert.ok(guarded.state.battle.frontHp > direct.state.battle.frontHp);
    assert.equal(guarded.events.filter((ev) => ev.type === "hit" && ev.source === "hero").length, 1);
    assert.equal(guarded.state.battle.bossGuardUid, null);
    assert.equal(guarded.state.battle.counterReady, false);
  });
});

test("Buz Mızrağı interrupts the Titan and slows its turn", () => {
  withoutRandomness(() => {
    const state = bossBattle("mage", "d3", { rage: 70, heroActions: 2, enemy: { bossCharge: 1, intent: "preparing" } });
    state.battle.actors.find((actor) => actor.uid === "boss").atb = 850;
    const result = resolveHeroTurn(state, state.battle, "m_lance", "boss");
    assert.equal(getBossCue(result.state.battle), null);
    assert.equal(result.state.battle.lastTactic.label, "Çan Dalgası kesildi");
    assert.ok(result.state.battle.enemies[0].exposed);
    assert.ok(result.state.battle.actors.find((actor) => actor.uid === "boss").atb < 850);
  });
});

test("Avcı Gözü opens an interrupt and Zırh Delici rewards an execution", () => {
  withoutRandomness(() => {
    const state = bossBattle("archer", "d3", {
      rage: 70, critBuffTurns: 1, heroActions: 2, enemy: { bossCharge: 1, intent: "preparing" },
    });
    const cut = resolveHeroTurn(state, state.battle, "a_snipe", "boss");
    assert.equal(cut.state.battle.lastTactic.label, "Çan Dalgası kesildi");
    const low = { ...state.battle, critBuffTurns: 0, enemies: [{ ...state.battle.enemies[0], hp: 30 }] };
    const finished = resolveHeroTurn(state, low, "a_snipe", "boss");
    assert.equal(finished.state.battle.status, "won");
    assert.equal(finished.state.battle.rage, 60);
  });
});

test("old saves gain boss patterns and defeat feedback uses the actual lethal attack", () => {
  withoutRandomness(() => {
    const state = bossBattle("mage", "d3", {
      active: "boss", heroActions: 2, heroHp: 40, frontHp: 30,
      enemy: { bossCharge: 1, intent: "heavy" },
    });
    delete state.battle.enemies[0].mechanic;
    const loaded = hydrateState(JSON.parse(JSON.stringify(state)));
    assert.equal(getBossCue(loaded.battle).enemy.intent, "preparing");
    const result = resolveUnitTurn(loaded, loaded.battle).state;
    assert.equal(result.battle.status, "lost");
    const advice = getBattleDefeatAdvice(loaded, result.battle);
    assert.match(advice.cause, /Çan Dalgası, 40 can/);
    assert.match(advice.front, /2\. dalgada/);
    assert.match(advice.tip, /Buz Mızrağı/);
  });
});
