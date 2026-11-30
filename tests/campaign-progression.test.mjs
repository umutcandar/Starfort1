import assert from "node:assert/strict";
import test from "node:test";
import { BOSS_GUARD, CLASS_SETS, DUNGEONS, FINAL_CAMPAIGN } from "../data.mjs?v=9";
import {
  claimQuest, claimSeasonMission, claimSeasonReward, craftClassSetWeapon, createDungeonBattle,
  createInitialState, createSeasonBossBattle, getBossCue, getClassSetStatus, getHeroStats, getSeasonProgress,
  getSeasonStatus, grantXp, hydrateState, refreshCalendarProgress, resolveExpeditionNode, resolveHeroTurn,
  resolveUnitTurn, startExpedition, upgradeSkill,
} from "../engine.mjs";

const date = (month, day) => new Date(2026, month - 1, day, 12).getTime();

function at(time, work) {
  const original = Date.now;
  Date.now = () => time;
  try { return work(); } finally { Date.now = original; }
}

function lateHero(classId = "mage") {
  return { ...createInitialState(classId), level: 12, gold: 12000, crystal: 4000, cleared: ["d1", "d2", "d3", "d4", "d5"] };
}

function soloBoss(state, dungeonId, changes = {}) {
  const battle = createDungeonBattle(state, dungeonId);
  const dungeon = DUNGEONS.find((d) => d.id === dungeonId);
  const definition = dungeon.waves.at(-1).at(-1);
  const boss = { ...definition, uid: "boss", maxHp: definition.hp, intent: "attack", turnsTaken: 0, ...changes };
  return {
    ...battle, waveIndex: 1, heroActions: 2, activeUid: "boss", rage: 80,
    enemies: [boss], actors: [{ kind: "hero", uid: "hero", spd: 100, atb: 0 }, { kind: "enemy", uid: "boss", spd: 100, atb: 0 }],
  };
}

function finishBattle(state, skill = "m_bolt") {
  const b = state.battle;
  const battle = {
    ...b, activeUid: "hero", waveIndex: b.totalWaves - 1,
    enemies: b.enemies.map((enemy, i) => ({ ...enemy, hp: i ? 0 : 1 })),
  };
  const result = resolveHeroTurn(state, battle, skill, battle.enemies[0].uid);
  assert.equal(result.state.battle.status, "won");
  return result.state;
}

test("final chapters keep their rewards on old saves, and the throne completes the campaign once", () => {
  let state = lateHero();
  for (const chapter of FINAL_CAMPAIGN.slice(0, 2)) {
    assert.ok(claimQuest(state, chapter.questId));
  }
  assert.equal(claimQuest(state, "m13"), null);
  state = finishBattle({ ...state, battle: createDungeonBattle(state, "d6") });
  assert.equal(state.battle.rewards.campaignCompleted, true);
  state = claimQuest(state, "m13");
  assert.equal(claimQuest(state, "m13"), null);
  state = finishBattle({ ...state, battle: createDungeonBattle(state, "d6") });
  assert.equal(state.battle.rewards.campaignCompleted, undefined);
});

test("fire is blocked by guard, the eclipse seal breaks, and the throne alternates by health", () => {
  const state = lateHero();
  const fire = soloBoss(state, "d4", { bossCharge: 1 });
  const unguarded = resolveUnitTurn(state, fire).state.battle;
  assert.equal(unguarded.heroBurnTurns, 2);
  const guarding = resolveHeroTurn(state, { ...fire, activeUid: "hero" }, BOSS_GUARD.id).state;
  const guarded = resolveUnitTurn(guarding, { ...guarding.battle, activeUid: "boss" }).state.battle;
  assert.equal(guarded.heroBurnTurns, 0);
  assert.ok(guarded.heroHp > unguarded.heroHp);

  const moon = soloBoss(state, "d5", { bossCharge: 1, sealHp: 60 });
  const cut = resolveHeroTurn(state, { ...moon, activeUid: "hero" }, "m_lance", "boss").state.battle;
  assert.equal(cut.lastTactic.label, "Tutulma Mührü kırıldı");
  assert.ok(cut.enemies[0].exposed);

  const high = soloBoss(state, "d6");
  const low = soloBoss(state, "d6", { hp: 1000 });
  assert.equal(getBossCue(resolveUnitTurn(state, high).state.battle).move, "ember");
  assert.equal(getBossCue(resolveUnitTurn(state, low).state.battle).move, "throne");
});

test("expedition choices persist through reload and grant distinct rewards", () => {
  let state = startExpedition(lateHero());
  state = finishBattle(resolveExpeditionNode(state, 0).state);
  state = resolveExpeditionNode({ ...state, battle: null }, 1).state;
  const original = { ...state.expedition, nodes: state.expedition.nodes.map((node, i) => i === 2 ? { ...node, type: "shrine" } : node) };
  assert.equal(hydrateState({ ...state, expedition: original }).expedition.nodes[2].type, "fork");
  const safe = resolveExpeditionNode(state, 2, "safe").state;
  assert.equal(safe.expedition.buffPct, 25);
  assert.equal(safe.expedition.current, 3);

  let risk = resolveExpeditionNode(state, 2, "risk").state;
  assert.equal(risk.expedition.route, "risk");
  assert.ok(risk.battle.enemies.some((enemy) => enemy.name === "Mühür Bekçisi"));
  risk = hydrateState(JSON.parse(JSON.stringify(risk)));
  assert.equal(risk.expedition.route, "risk");
  assert.equal(resolveExpeditionNode(risk, 2, "safe"), null);
  risk = finishBattle(risk);
  for (const room of [3, 4]) risk = finishBattle(resolveExpeditionNode(risk, room).state);
  assert.equal(risk.expedition, null);
  assert.equal(risk.battle.rewards.gear, CLASS_SETS.mage.rewardPiece);
  assert.ok(risk.gear.owned.includes(CLASS_SETS.mage.rewardPiece));
});

test("class sets require two equipped pieces and change combat outputs", () => {
  for (const [classId, skillId] of [["knight", BOSS_GUARD.id], ["mage", "m_lance"], ["archer", "a_snipe"]]) {
    const base = lateHero(classId);
    const set = CLASS_SETS[classId];
    assert.equal(craftClassSetWeapon({ ...base, cleared: ["d1"] }), null);
    let state = craftClassSetWeapon(base);
    assert.ok(state.gear.owned.includes(set.weapon));
    assert.equal(craftClassSetWeapon(state), null);
    assert.equal(getClassSetStatus(state).active, false);
    const slot = { knight: "armor", mage: "necklace", archer: "ring" }[classId];
    state = { ...state, gear: {
      ...state.gear, owned: [...state.gear.owned, set.rewardPiece],
      equipped: { ...state.gear.equipped, weapon: set.weapon, [slot]: set.rewardPiece },
    } };
    assert.ok(getHeroStats(state).classSet);
    const battle = soloBoss(state, "d3", { bossCharge: 1, ...(classId === "archer" ? { hp: 30 } : {}) });
    const used = resolveHeroTurn(state, { ...battle, activeUid: "hero" }, skillId, "boss");
    if (classId === "knight") {
      const result = resolveUnitTurn(state, { ...used.state.battle, activeUid: "boss" });
      assert.equal(result.events.find((event) => event.counter).amount, Math.round(getHeroStats(state).atk * 0.7 * 1.35));
    } else if (classId === "mage") {
      assert.equal(used.state.battle.rage, 68);
    } else {
      assert.equal(used.state.battle.rage, 82);
    }
  }
});

test("season opens on schedule, rotates weekly, pays once, and resets monthly without resetting the pass", () => {
  assert.equal(getSeasonStatus(date(11, 30)).active, false);
  const opening = date(12, 1);
  const monday = date(12, 7);
  assert.equal(getSeasonStatus(opening).bossId, "ember");
  assert.equal(getSeasonStatus(monday).bossId, "eclipse");

  let state = { ...lateHero(), battlePass: { bp: 1350, premium: true, claimedFree: [1], claimedPrem: [1] } };
  state = at(opening, () => {
    let next = refreshCalendarProgress(state);
    for (const skill of ["m_bolt", "m_lance", "m_storm"]) next = upgradeSkill(next, skill);
    assert.equal(getSeasonProgress(next).counts.upgrade, 3);
    next = claimSeasonMission(next, "upgrade");
    assert.equal(claimSeasonMission(next, "upgrade"), null);
    const defeated = finishBattle({ ...next, battle: createSeasonBossBattle(next) });
    assert.equal(defeated.battle.rewards.xp, 418);
    assert.equal(createSeasonBossBattle(defeated), null);
    return claimSeasonMission(defeated, "boss");
  });
  assert.equal(state.seasonProgress.marks, 3);

  state = at(monday, () => {
    let next = refreshCalendarProgress(state);
    assert.equal(next.seasonProgress.marks, 3);
    assert.equal(next.seasonProgress.counts.boss, 0);
    for (let i = 0; i < 3; i++) next = finishBattle({ ...next, battle: createDungeonBattle(next, "d1") });
    next = claimSeasonMission(next, "dungeon");
    next = finishBattle({ ...next, battle: createSeasonBossBattle(next) });
    next = claimSeasonMission(next, "boss");
    assert.equal(next.seasonProgress.marks, 6);
    const redeemed = claimSeasonReward(next);
    assert.ok(redeemed.costumes.owned.includes("cos_crimson"));
    assert.equal(claimSeasonReward(redeemed), null);
    return redeemed;
  });
  const newMonth = refreshCalendarProgress(state, new Date(2027, 0, 1, 12).getTime());
  assert.equal(newMonth.seasonProgress.marks, 0);
  assert.equal(newMonth.seasonProgress.rewardClaimed, false);
  assert.ok(newMonth.costumes.owned.includes("cos_crimson"));
  assert.equal(newMonth.battlePass.premium, true);
  assert.deepEqual(newMonth.battlePass.claimedFree, [1]);
});

test("Hazine Avcısı increases combat XP exactly once", () => {
  const state = createInitialState();
  state.talents.t_loot = 1;
  assert.equal(grantXp(state, 100, { combat: true, now: date(11, 30) }).xpGained, 110);
  assert.equal(grantXp(state, 100, { combat: true, now: date(12, 1) }).xpGained, 120);
  assert.equal(grantXp(state, 100, { now: date(12, 1) }).xpGained, 100);
});
