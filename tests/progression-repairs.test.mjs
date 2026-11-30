import assert from "node:assert/strict";
import test from "node:test";
import {
  WHEEL_DAILY_LIMIT, calculatePrestigeCurrency, claimArenaMilestoneRewards, claimLoginReward,
  craftLabyrinthGear, createArenaBattle, createDungeonBattle, createGuild, createGuildWarBattle,
  createInitialState, createLabyrinthBattle, enhanceItem, equipItem, getArenaMilestoneRewards,
  getClaimableLoginDay, getHeroStats, getRemainingWheelSpins, getTroopCapacity, hydrateState, performPrestige,
  recoverCampaignGear, recruitTroop, resolveHeroTurn, salvageItem, salvageRarity, spinWheel, transferEnhancement,
} from "../engine.mjs";

function profile() {
  return { ...createInitialState("mage"), level: 20, started: true, gold: 100000, daru: 10000, crystal: 10000 };
}

function reload(state) {
  return hydrateState(JSON.parse(JSON.stringify(state)));
}

function win(state, battle) {
  assert.ok(battle);
  const finishingTurn = {
    ...battle,
    activeUid: "hero",
    rage: 100,
    enemies: battle.enemies.map((enemy) => ({ ...enemy, hp: 1, shield: 0 })),
  };
  const won = resolveHeroTurn(state, finishingTurn, "m_storm").state;
  assert.equal(won.battle.status, "won");
  return won;
}

test("paid recruits survive reload up to the actual barracks capacity", () => {
  const base = profile();
  const state = { ...base, troopCount: 20, buildings: { ...base.buildings, keep: 10, barracks: 10 } };
  const recruited = recruitTroop(recruitTroop(state));
  assert.equal(getTroopCapacity(recruited), 22);
  assert.equal(reload(recruited).troopCount, 22);
  assert.equal(reload(recruited).daru, state.daru - 50);
  assert.equal(recruitTroop(recruited), null);
});

test("a jump to first place pays every arena milestone once", () => {
  const state = { ...profile(), level: 40 };
  const winOne = win(state, createArenaBattle(state, "r6"));
  assert.equal(winOne.arenaRank, 1);
  assert.deepEqual(winOne.arenaDefeated, ["r6"]);
  assert.equal(winOne.arenaRewardsClaimed.length, 6);
  assert.equal(winOne.diamonds - state.diamonds, 495);
  assert.ok(winOne.gear.owned.includes("c_dragon"));
  const again = reload({ ...winOne, battle: null });
  assert.equal(claimArenaMilestoneRewards(again), null);
  assert.equal(win(again, createArenaBattle(again, "r6")).diamonds, again.diamonds);
});

test("old arena records can collect skipped milestones while keeping claimed rewards", () => {
  const old = { ...profile(), arenaRank: 1, arenaDefeated: ["r6"] };
  delete old.arenaRewardsClaimed;
  const state = reload(old);
  assert.equal(getArenaMilestoneRewards(state).rivals.length, 5);
  const claimed = claimArenaMilestoneRewards(state);
  assert.equal(claimed.diamonds - state.diamonds, 295);
  assert.equal(claimArenaMilestoneRewards(reload(claimed)), null);
});

test("a repeated guild win gives no reward, activity or character progress", () => {
  const state = createGuild(profile(), "Derin Nöbet");
  const first = win(state, createGuildWarBattle(state, "gw1"));
  assert.equal(first.diamonds - state.diamonds, 40);
  assert.equal(first.guild.contrib - state.guild.contrib, 140);
  const second = win(first, createGuildWarBattle(first, "gw1"));
  assert.deepEqual(second.battle.rewards, { practice: true });
  for (const key of ["gold", "diamonds", "xp", "guild", "daily", "battlePass", "stats"]) {
    assert.deepEqual(second[key], first[key], key);
  }
});

test("the wheel and login reward share consistent local calendar boundaries", () => {
  const today = new Date(2026, 11, 1, 23, 59);
  const tomorrow = new Date(2026, 11, 2, 0, 1);
  let state = profile();
  for (let i = 0; i < WHEEL_DAILY_LIMIT; i++) state = spinWheel(state, today).state;
  assert.equal(getRemainingWheelSpins(state, today), 0);
  assert.equal(spinWheel(state, today), null);
  assert.equal(getRemainingWheelSpins(state, tomorrow), WHEEL_DAILY_LIMIT);
  assert.equal(spinWheel(state, tomorrow).state.daily.wheel, 1);

  assert.equal(getClaimableLoginDay(state, today), 1);
  state = claimLoginReward(state, 1, today);
  assert.equal(getClaimableLoginDay(state, today), null);
  assert.equal(claimLoginReward(state, 2, today), null);
  assert.equal(getClaimableLoginDay(state, tomorrow), 2);
  assert.equal(claimLoginReward(state, 2, tomorrow).loginStreak, 2);
});

test("campaign rewards can be recovered once and cannot be recycled", () => {
  const state = { ...profile(), cleared: ["d1"] };
  const recovered = recoverCampaignGear(state, "d1");
  assert.ok(recovered.gear.owned.includes("n_copper"));
  assert.equal(salvageItem(recovered, "n_copper"), null);
  assert.equal(salvageRarity(recovered, "rare"), null);
  assert.equal(recoverCampaignGear(reload(recovered), "d1"), null);
  assert.equal(recoverCampaignGear(state, "d2"), null);
});

test("weapon tutorial progress remains complete after transfers and weapon changes", () => {
  const state = profile();
  state.gear.owned.push("w_steel");
  const enhanced = enhanceItem(state, "w_iron").state;
  const upgraded = equipItem(enhanced, "w_steel");
  assert.equal(upgraded.tutorialWeaponEnhanced, true);
  const legacy = { ...upgraded };
  delete legacy.tutorialWeaponEnhanced;
  assert.equal(reload(legacy).tutorialWeaponEnhanced, true);
  const transferred = transferEnhancement(upgraded, "w_iron", "w_steel");
  assert.equal(transferred.gear.enhances.w_iron, 0);
  assert.equal(transferred.gear.enhances.w_steel, 1);
  assert.equal(reload(transferred).tutorialWeaponEnhanced, true);
  assert.equal(transferEnhancement(transferred, "w_iron", "w_steel"), null);
  assert.equal(transferEnhancement(transferred, "w_steel", "h_scout"), null);
});

test("Labyrinth tactics, seal rewards, and forge requirements stay consistent after reload", () => {
  const state = { ...profile(), labyrinthFloor: 5, labyrinthSeals: 4 };
  assert.ok(createLabyrinthBattle({ ...state, labyrinthFloor: 2 }).enemies.every((enemy) => enemy.shield > 0));
  assert.equal(createLabyrinthBattle({ ...state, labyrinthFloor: 4 }).enemies.length, 3);
  const battle = createLabyrinthBattle(state);
  assert.equal(reload({ ...state, battle }).battle.enemies.find((enemy) => enemy.isBoss).mechanic, "basalt");
  assert.equal(createLabyrinthBattle({ ...state, labyrinthFloor: 10 }).enemies.find((enemy) => enemy.isBoss).mechanic, "ember");
  const won = win(state, battle);
  assert.equal(won.labyrinthSeals, 7);
  assert.equal(won.labyrinthFloor, 6);
  assert.equal(win(won, battle).labyrinthSeals, 7);
  const rested = { ...won, battle: null };
  assert.equal(craftLabyrinthGear(rested, "h_deepwatch"), null);
  rested.buildings = { ...rested.buildings, keep: 3, forge: 3 };
  const forged = reload(craftLabyrinthGear(rested, "h_deepwatch"));
  assert.equal(forged.labyrinthSeals, 0);
  assert.ok(forged.gear.owned.includes("h_deepwatch"));
  const legacy = { ...rested };
  delete legacy.labyrinthSeals;
  assert.equal(reload(legacy).labyrinthSeals, 7);
});

test("campaign preparation rewards city investment and prestige keeps existing progress", () => {
  const state = { ...profile(), labyrinthFloor: 11, labyrinthSeals: 14, cleared: ["d1", "d2", "d3", "d4", "d5"] };
  const setup = {
    ...state,
    buildings: { ...state.buildings, keep: 2, academy: 2, barracks: 2 },
    academy: { ...state.academy, fury: 1 },
    troopCount: 5,
  };
  assert.equal(createDungeonBattle(setup, "d6").rage - createDungeonBattle(state, "d6").rage, 20);
  assert.equal(createDungeonBattle(setup, "d4").frontMaxHp, Math.round(getHeroStats(setup).frontHp * 1.15));
  const progressed = performPrestige(setup);
  assert.equal(progressed.prestigeLevel, 1);
  for (const key of ["gear", "academy", "buildings", "level", "cleared", "labyrinthFloor", "labyrinthSeals"]) {
    assert.deepEqual(progressed[key], setup[key], key);
  }
  const loaded = reload(progressed);
  assert.ok(calculatePrestigeCurrency(loaded) < 5);
  assert.equal(performPrestige(loaded), null);
  assert.equal(performPrestige({ ...loaded, labyrinthFloor: 21 }).prestigeLevel, 2);
});
