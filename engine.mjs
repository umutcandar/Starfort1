import {
  ACADEMY_TECHS, ARENA_RIVALS, ASTRAL_POOL, BOSS_GUARD, BOSS_MASTERIES, BOSS_MECHANICS, BUILDINGS, CLASS_SETS, CLASS_SET_COST, CLASSES, DAILY_CHESTS, DAILY_MISSIONS, DUNGEONS, FARM_CROPS, GEAR_SLOTS,
  LABYRINTH_BOSSES, LABYRINTH_ENCOUNTERS, LABYRINTH_FORGE_LEVEL, LABYRINTH_REWARDS,
  GEMS, ITEMS, PETS, POTION_CRAFT_RECIPES, WEEKLY_CHESTS, ENHANCE_SUCCESS_RATES, ELEMENTS, ELEMENT_BONUS, QUESTS, RARITY_COLORS, BATTLE_PASS_TIERS, CLASS_PROMOTIONS, COSTUMES, CRAFT_RECIPES, GUILD_SKILLS, GUILD_WARS, LOADOUT_SLOTS, LOGIN_REWARDS, MOUNT_TIERS, POTIONS, REFORGE_POOL, RUNES, SEASONS, SEASON_BOSSES, SEASON_MISSIONS, SEASON_REWARD_MARKS, SHOP_OFFERS, SYLPHS, TALENTS, TITLES, TROOPS, UNLOCK_LEVELS, WHEEL_PRIZES, WING_TIERS, WORLD_MINES,
} from "./data.mjs?v=10";

export const SAVE_KEY = "starfort-v3";
export const LEGACY_SAVE_KEYS = ["efsane-kalesi-v3", "efsane-kalesi-v2", "efsane-kalesi-v1", "starfort-v2"];
const STORAGE_HOURS = 8;
export const BLITZ_DAILY_LIMIT = 5;
export const WHEEL_DAILY_LIMIT = 2;
export const WHEEL_SPIN_COST = { gold: 300 };
export const REPEAT_DUNGEON_REWARD_RATE = 0.65;
export const MAX_PRESTIGE_LEVEL = 20;
export const MAX_LABYRINTH_FLOOR = 1000;
const RESOURCE_CAP = 1_000_000_000;

// Tüm günlük/haftalık sıfırlamalar yerel takvim kullanır (UTC günü yanlış saatleri kaydırıyordu).
function localDateKey(time = Date.now()) {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function localWeekKey(time = Date.now()) {
  const d = new Date(time);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  d.setHours(0, 0, 0, 0);
  return localDateKey(d.getTime());
}

function finiteInt(value, min, max, fallback) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.floor(value)))
    : fallback;
}

function cleanIdList(value) {
  return Array.isArray(value) ? [...new Set(value.filter((x) => typeof x === "string"))] : [];
}

function asObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function clampValues(source, min, max) {
  const out = {};
  for (const [key, value] of Object.entries(asObject(source))) out[key] = finiteInt(value, min, max, min);
  return out;
}

function cleanTierList(value) {
  return Array.isArray(value)
    ? [...new Set(value.filter((n) => Number.isInteger(n) && BATTLE_PASS_TIERS.some((t) => t.tier === n)))]
    : [];
}

// Çiftlik seviyesi açık tarla sayısını belirler (Sv.1 → 2, Sv.9+ → 6).
export function getFarmPlotCount(farmLevel = 1) {
  return Math.min(6, 2 + Math.floor((Math.max(1, farmLevel) - 1) / 2));
}

function normalizeFarmPlots(plots, farmLevel) {
  const count = getFarmPlotCount(farmLevel);
  const arr = Array.isArray(plots) ? plots.map((p) => {
    if (!p || typeof p !== "object" || !FARM_CROPS[p.cropId]) return null;
    const readyAt = finiteInt(p.readyAt, 0, Date.now() + 86400000, 0);
    return readyAt > 0 ? { cropId: p.cropId, readyAt } : null;
  }) : [];
  while (arr.length > count && arr[arr.length - 1] === null) arr.pop();
  while (arr.length < count) arr.push(null);
  return arr;
}

export function createInitialState(classId = "knight", heroName = "") {
  const cls = CLASSES[classId] ?? CLASSES.knight;
  const now = Date.now();
  return {
    started: false,
    heroName: heroName.trim() || cls.defaultHeroName,
    classId: cls.id,
    level: 1,
    xp: 0,
    gold: 900,
    daru: 220,
    crystal: 180,
    diamonds: 80,
    buildings: { keep: 1, forge: 1, barracks: 1, academy: 1, treasury: 1, farm: 1 },
    production: { updatedAt: now, gold: 60, daru: 24, crystal: 18 },
    farmPlots: Array.from({ length: getFarmPlotCount(1) }, () => null), // { cropId, readyAt } — tarla sayısı çiftlik seviyesine bağlı
    activeTroop: "guard",
    troopCount: 2,
    troopStar: 1,
    academy: { might: 0, vitality: 0, armor: 0, precision: 0, economy: 0, fury: 0 },
    skillLevels: {}, // { skillId: level (1..10) }
    wingLevel: 0,
    mountLevel: 0,
    potions: { hp_pot: 3, rage_pot: 2 },
    guild: { name: "", level: 1, xp: 0, contrib: 0, skills: { g_atk: 0, g_hp: 0, g_def: 0, g_crit: 0 } },
    loginDaysClaimed: [],
    loginStreak: 0,
    lastLoginDate: null,
    runes: { owned: [], levels: {}, equipped: null },
    loadouts: {},
    bossMasteries: [],
    talents: { t_lifesteal: 0, t_block: 0, t_critdmg: 0, t_boss: 0, t_rage: 0, t_loot: 0 },
    promotionTier: 0,
    capturedMines: [],
    unlockAll: false,
    activeTitleId: null,
    weeklyActivity: 0,
    weeklyResetDate: localWeekKey(),
    claimedWeeklyChests: [],
    worldBossDamage: 0,
    bestiary: {}, // { enemyId: { kills: 0, discovered: false } }
    itemCollection: { w_iron: true, a_leather: true, h_scout: true },
    prestigeLevel: 0,
    prestigeCurrency: 0,
    prestigeTotalEarned: 0,
    prestigeProgressClaimed: 0,
    dailyMissions: { date: null, missions: [], claimed: [] },
    seasonProgress: null,
    friends: [], // [{ id, name, classId, level, power, lastSeen }]
    mail: [], // [{ id, from, subject, body, reward, read, date }]
    guildBuffs: { goldPct: 0, xpPct: 0, atkPct: 0 },
    defenseTeam: { troops: [], sylph: null, runes: [], power: 0 },
    pet: { owned: [], active: null, levels: {}, exp: {} },
    costumes: { owned: ["cos_default"], active: "cos_default" },
    guildWarsCleared: [],
    battlePass: { bp: 0, premium: false, claimedFree: [], claimedPrem: [] },
    tutorialDone: false, // onboarding rehberi tamamlandı / atlandı
    tutorialWeaponEnhanced: false,
    expedition: null, // { dungeonId, nodeIndex, nodes: [...], buffAtkPct: 0 }
    sylphs: { owned: [], active: null, levels: {} },
    astrals: { equipped: [] }, // array of astral ids (max 4)
    gear: {
      owned: ["w_iron", "a_leather", "h_scout"],
      equipped: { weapon: "w_iron", armor: "a_leather", helm: "h_scout", necklace: null, ring: null, charm: null },
      enhances: { w_iron: 0, a_leather: 0, h_scout: 0 },
      gems: {}, // { itemId: { id: "ruby", level: 1 } }
      reforges: {}, // { itemId: reforgeId }
      locks: {}, // { itemId: true } kilitli eşyalar eritilemez
    },
    cleared: [],
    labyrinthFloor: 1,
    labyrinthSeals: 0,
    arenaRank: 50,
    arenaDefeated: [], // ilk zafer ödülü rakip başına bir kez
    arenaRewardsClaimed: [],
    claimedQuests: [],
    claimedChests: [],
    dailyDate: localDateKey(),
    daily: { collected: 0, battles: 0, upgrades: 0, worldBoss: 0, blitz: 0, wheel: 0 },
    blitzXpDates: {}, // { dungeonId: "YYYY-MM-DD" } — XP yalnızca o günün ilk baskınında
    stats: { collected: 0, battlesWon: 0, harvested: 0, worldBossBest: 0 },
    battle: null,
  };
}

export function hydrateState(parsed) {
  // Bozuk / değiştirilmiş kayıtları reddet veya makul sınırlara çek (kayıt yükleme istismarı).
  if (!parsed || typeof parsed !== "object" || !Object.hasOwn(CLASSES, parsed.classId)
    || !parsed.buildings || typeof parsed.buildings !== "object"
    || !parsed.gear || typeof parsed.gear !== "object") return null;

  const heroName = typeof parsed.heroName === "string" ? parsed.heroName : "";
  const base = createInitialState(parsed.classId, heroName);
  const level = finiteInt(parsed.level, 1, 200, 1);
  const buildings = Object.fromEntries(Object.entries(base.buildings).map(([id, fallback]) => [
    id, finiteInt(parsed.buildings[id], 1, BUILDINGS[id].maxLevel, fallback),
  ]));
  const gearSrc = asObject(parsed.gear);
  const owned = Array.isArray(gearSrc.owned)
    ? [...new Set(cleanIdList(gearSrc.owned).filter((id) => Object.hasOwn(ITEMS, id)))]
    : base.gear.owned;
  const enhances = Object.fromEntries(owned.map((id) => [id, finiteInt(gearSrc.enhances?.[id], 0, 20, 0)]));
  const arenaDefeated = cleanIdList(parsed.arenaDefeated).filter((id) => ARENA_RIVALS.some((r) => r.id === id));
  const arenaRewardsClaimed = new Set([...arenaDefeated, ...cleanIdList(parsed.arenaRewardsClaimed)]);
  const labyrinthFloor = finiteInt(parsed.labyrinthFloor, 1, MAX_LABYRINTH_FLOOR + 1, 1);
  const equipped = {};
  for (const slot of Object.keys(GEAR_SLOTS)) {
    const id = (gearSrc.equipped ?? base.gear.equipped)[slot];
    equipped[slot] = id && owned.includes(id) && ITEMS[id]?.slot === slot ? id : null;
  }
  const now = Date.now();
  const prodSrc = asObject(parsed.production);
  const ownedRunes = knownRunes(parsed.runes?.owned);

  const loaded = {
    ...base,
    ...parsed,
    heroName: heroName.trim() || base.heroName,
    level,
    xp: finiteInt(parsed.xp, 0, Math.max(0, xpForLevel(level) - 1), 0),
    gold: finiteInt(parsed.gold, 0, RESOURCE_CAP, base.gold),
    daru: finiteInt(parsed.daru, 0, RESOURCE_CAP, base.daru),
    crystal: finiteInt(parsed.crystal, 0, RESOURCE_CAP, base.crystal),
    diamonds: finiteInt(parsed.diamonds, 0, RESOURCE_CAP, base.diamonds),
    buildings,
    academy: Object.fromEntries(Object.entries(base.academy).map(([id, fallback]) => [
      id, finiteInt(asObject(parsed.academy)[id], 0, ACADEMY_TECHS[id]?.maxLevel ?? 15, fallback),
    ])),
    daily: Object.fromEntries(Object.entries(base.daily).map(([id, fallback]) => [
      id, finiteInt(asObject(parsed.daily)[id], 0, { blitz: BLITZ_DAILY_LIMIT, wheel: WHEEL_DAILY_LIMIT }[id] ?? RESOURCE_CAP, fallback),
    ])),
    stats: Object.fromEntries(Object.entries(base.stats).map(([id, fallback]) => [
      id, finiteInt(asObject(parsed.stats)[id], 0, RESOURCE_CAP, fallback),
    ])),
    production: {
      updatedAt: finiteInt(prodSrc.updatedAt, 0, now, now),
      gold: finiteInt(prodSrc.gold, 0, RESOURCE_CAP, 0),
      daru: finiteInt(prodSrc.daru, 0, RESOURCE_CAP, 0),
      crystal: finiteInt(prodSrc.crystal, 0, RESOURCE_CAP, 0),
    },
    activeTroop: Object.hasOwn(TROOPS, parsed.activeTroop) && TROOPS[parsed.activeTroop].unlockBarracks <= buildings.barracks
      ? parsed.activeTroop : base.activeTroop,
    troopCount: finiteInt(parsed.troopCount, 0, getTroopCapacity({ buildings }), base.troopCount),
    troopStar: finiteInt(parsed.troopStar, 1, 5, 1),
    wingLevel: finiteInt(parsed.wingLevel, 0, WING_TIERS.length - 1, 0),
    mountLevel: finiteInt(parsed.mountLevel, 0, MOUNT_TIERS.length - 1, 0),
    promotionTier: finiteInt(parsed.promotionTier, 0, 2, 0),
    labyrinthFloor,
    labyrinthSeals: finiteInt(parsed.labyrinthSeals, 0, RESOURCE_CAP, (labyrinthFloor - 1) + 2 * Math.floor((labyrinthFloor - 1) / 5)),
    arenaRank: finiteInt(parsed.arenaRank, 1, 50, 50),
    prestigeLevel: finiteInt(parsed.prestigeLevel, 0, MAX_PRESTIGE_LEVEL, 0),
    prestigeCurrency: finiteInt(parsed.prestigeCurrency, 0, RESOURCE_CAP, 0),
    prestigeTotalEarned: finiteInt(parsed.prestigeTotalEarned, 0, RESOURCE_CAP, 0),
    prestigeProgressClaimed: finiteInt(parsed.prestigeProgressClaimed, 0, RESOURCE_CAP, 0),
    weeklyActivity: finiteInt(parsed.weeklyActivity, 0, 10000, 0),
    loginStreak: finiteInt(parsed.loginStreak, 0, 7, 0),
    worldBossDamage: finiteInt(parsed.worldBossDamage, 0, 1e10, 0),
    activeTitleId: TITLES.some((t) => t.id === parsed.activeTitleId) ? parsed.activeTitleId : null,
    unlockAll: parsed.unlockAll === true,
    cleared: cleanIdList(parsed.cleared).filter((id) => DUNGEONS.some((d) => d.id === id)),
    claimedQuests: cleanIdList(parsed.claimedQuests).filter((id) => QUESTS.some((q) => q.id === id)),
    claimedChests: cleanIdList(parsed.claimedChests).filter((id) => DAILY_CHESTS.some((c) => c.id === id)),
    claimedWeeklyChests: cleanIdList(parsed.claimedWeeklyChests).filter((id) => WEEKLY_CHESTS.some((c) => c.id === id)),
    arenaDefeated,
    arenaRewardsClaimed: ARENA_RIVALS.filter((r) => arenaRewardsClaimed.has(r.id)).map((r) => r.id),
    guildWarsCleared: cleanIdList(parsed.guildWarsCleared).filter((id) => GUILD_WARS.some((war) => war.id === id)),
    tutorialWeaponEnhanced: parsed.tutorialWeaponEnhanced === true
      || owned.some((id) => ITEMS[id].slot === "weapon" && enhances[id] > 0),
    capturedMines: cleanIdList(parsed.capturedMines).filter((id) => WORLD_MINES.some((m) => m.id === id)),
    loginDaysClaimed: (Array.isArray(parsed.loginDaysClaimed) ? parsed.loginDaysClaimed : [])
      .filter((d) => Number.isInteger(d) && d >= 1 && d <= 7).slice(0, 7),
    friends: Array.isArray(parsed.friends) ? parsed.friends.filter((f) => f && typeof f === "object") : [],
    mail: Array.isArray(parsed.mail) ? parsed.mail.filter((m) => m && typeof m === "object") : [],
    expedition: restoreExpedition(parsed.expedition),
    seasonProgress: normalizeSeasonProgress(parsed.seasonProgress),
    sylphs: { ...base.sylphs, ...asObject(parsed.sylphs), levels: clampValues(asObject(parsed.sylphs).levels, 1, 10) },
    astrals: {
      equipped: cleanIdList(asObject(parsed.astrals).equipped)
        .filter((id) => ASTRAL_POOL.some((a) => a.id === id)).slice(0, 4),
    },
    potions: { ...base.potions, ...clampValues(asObject(parsed.potions), 0, RESOURCE_CAP) },
    runes: {
      owned: ownedRunes,
      levels: clampValues(asObject(parsed.runes).levels, 1, 5),
      equipped: Array.isArray(parsed.runes?.equipped) ? ownedRunes.filter((id) => parsed.runes.equipped.includes(id)) : null,
    },
    loadouts: Object.fromEntries(Object.keys(LOADOUT_SLOTS).filter((id) => parsed.loadouts?.[id]?.gear)
      .map((id) => [id, restoreLoadout(parsed.loadouts[id], id)])),
    bossMasteries: cleanIdList(parsed.bossMasteries).filter((id) => Object.hasOwn(BOSS_MASTERIES, id)),
    talents: { ...base.talents, ...clampValues(asObject(parsed.talents), 0, 5) },
    skillLevels: clampValues(asObject(parsed.skillLevels), 1, 10),
    battlePass: {
      ...base.battlePass,
      ...asObject(parsed.battlePass),
      bp: finiteInt(asObject(parsed.battlePass).bp, 0, 1e7, 0),
      claimedFree: cleanTierList(asObject(parsed.battlePass).claimedFree),
      claimedPrem: cleanTierList(asObject(parsed.battlePass).claimedPrem),
    },
    costumes: {
      ...base.costumes,
      ...asObject(parsed.costumes),
      owned: [...new Set(["cos_default", ...cleanIdList(asObject(parsed.costumes).owned).filter((id) => COSTUMES.some((c) => c.id === id))])],
    },
    pet: {
      ...base.pet,
      ...asObject(parsed.pet),
      owned: cleanIdList(asObject(parsed.pet).owned).filter((id) => PETS[id]),
      active: PETS[parsed.pet?.active] ? parsed.pet.active : null,
      levels: clampValues(asObject(parsed.pet).levels, 1, 10),
      exp: clampValues(asObject(parsed.pet).exp, 0, RESOURCE_CAP),
    },
    guildBuffs: Object.fromEntries(Object.entries(base.guildBuffs).map(([id, fallback]) => [
      id, finiteInt(asObject(parsed.guildBuffs)[id], 0, 20, fallback),
    ])),
    bestiary: migrateBestiary(parsed.bestiary),
    itemCollection: {
      ...base.itemCollection,
      ...asObject(parsed.itemCollection),
      ...Object.fromEntries(owned.map((id) => [id, true])),
    },
    defenseTeam: {
      ...base.defenseTeam,
      ...asObject(parsed.defenseTeam),
      troops: cleanIdList(asObject(parsed.defenseTeam).troops).filter((id) => TROOPS[id]),
      runes: cleanIdList(asObject(parsed.defenseTeam).runes).filter((id) => RUNES[id] || ASTRAL_POOL.some((a) => a.id === id)),
    },
    dailyMissions: (Array.isArray(asObject(parsed.dailyMissions).missions)
      && asObject(parsed.dailyMissions).missions.every((m) => m && typeof m.type === "string" && Number.isFinite(m.target)))
      ? parsed.dailyMissions : base.dailyMissions,
    gear: {
      ...base.gear,
      ...gearSrc,
      owned,
      equipped,
      enhances,
      gems: Object.fromEntries(Object.entries(asObject(gearSrc.gems))
        .map(([id, g]) => [id, typeof g === "string" ? { id: g, level: 1 } : g])
        .filter(([id, g]) => owned.includes(id) && Object.hasOwn(GEMS, g?.id))
        .map(([id, g]) => [id, { id: g.id, level: finiteInt(g.level, 1, 5, 1) }])),
      reforges: Object.fromEntries(Object.entries(asObject(gearSrc.reforges))
        .filter(([id, rf]) => owned.includes(id) && REFORGE_POOL.some((r) => r.id === rf))),
      locks: Object.fromEntries(Object.entries(asObject(gearSrc.locks))
        .filter(([id, locked]) => owned.includes(id) && locked === true)),
    },
    guild: {
      ...base.guild,
      ...asObject(parsed.guild),
      level: finiteInt(asObject(parsed.guild).level, 1, 10, 1),
      xp: finiteInt(asObject(parsed.guild).xp, 0, RESOURCE_CAP, 0),
      contrib: finiteInt(asObject(parsed.guild).contrib, 0, RESOURCE_CAP, 0),
      skills: Object.fromEntries(Object.entries(base.guild.skills).map(([id, fallback]) => [
        id, finiteInt(asObject(parsed.guild).skills?.[id], 0, GUILD_SKILLS[id]?.maxLevel ?? 10, fallback),
      ])),
    },
    farmPlots: normalizeFarmPlots(parsed.farmPlots, buildings.farm),
    blitzXpDates: asObject(parsed.blitzXpDates),
    battle: parsed.battle && typeof parsed.battle === "object" && Array.isArray(parsed.battle.enemies) ? parsed.battle : null,
  };
  if (loaded.costumes.owned.length && !loaded.costumes.owned.includes(loaded.costumes.active)) {
    loaded.costumes.active = "cos_default";
  }
  if (loaded.battle) {
    const battle = loaded.battle;
    const wave = battle.mode === "dungeon" ? DUNGEONS.find((d) => d.id === battle.dungeonId)?.waves[battle.waveIndex] : null;
    const enemies = battle.enemies.map((enemy, index) => {
      const mechanic = wave?.find((definition) => definition.id === enemy.id)?.mechanic
        ?? (battle.mode === "season" && enemy.isBoss && Object.hasOwn(SEASON_BOSSES, battle.seasonBossId) ? battle.seasonBossId : undefined)
        ?? (battle.mode === "labyrinth" && enemy.isBoss ? LABYRINTH_BOSSES.find((boss) => boss.id === enemy.id)?.mechanic : undefined);
      const intent = mechanic ? (enemy.bossCharge != null ? "preparing" : "attack") : enemy.intent;
      const activeMove = mechanic && Object.hasOwn(BOSS_MECHANICS, enemy.activeMove) ? enemy.activeMove : null;
      return { ...enemy, mechanic, intent, activeMove, maxHp: enemy.maxHp ?? getBattleEnemyMaxHp(loaded, battle, index, enemy.hp) };
    });
    const masteryRun = battle.mode === "dungeon" && battle.masteryRun
      ? { responses: cleanIdList(battle.masteryRun.responses), potions: finiteInt(battle.masteryRun.potions, 0, RESOURCE_CAP, 0) }
      : null;
    loaded.battle = ensureBattleActors(loaded, { ...battle, enemies, masteryRun });
  }
  return generateSystemMail(refreshCalendarProgress(loaded, now));
}

export function loadState() {
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    // Eski kayıt anahtarlarından otomatik taşı (save migration)
    if (!raw) {
      for (const legacyKey of LEGACY_SAVE_KEYS) {
        const legacyRaw = localStorage.getItem(legacyKey);
        if (legacyRaw) {
          raw = legacyRaw;
          try {
            localStorage.setItem(SAVE_KEY, legacyRaw);
            localStorage.removeItem(legacyKey);
          } catch {}
          break;
        }
      }
    }
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    return hydrateState(parsed) ?? createInitialState();
  } catch {}
  return createInitialState();
}

export function saveState(state) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
}

export function xpForLevel(level) {
  return Math.round(120 * Math.pow(1.3, level - 1));
}

export function getSkillLevel(state, skillId) {
  return state.skillLevels?.[skillId] ?? 1;
}

export function getSkillUpgradeCost(state, skillId) {
  const lvl = getSkillLevel(state, skillId);
  if (lvl >= 10) return null;
  return { gold: Math.round(160 * Math.pow(1.45, lvl - 1)), crystal: Math.round(35 * Math.pow(1.4, lvl - 1)) };
}

export function getGemInfo(state, itemId) {
  const raw = state.gear.gems?.[itemId];
  if (!raw) return null;
  if (typeof raw === "string") return { id: raw, level: 1 };
  return raw;
}

export function getItemEffectiveStats(state, itemId) {
  const item = ITEMS[itemId];
  if (!item) return { atk: 0, hp: 0, def: 0, crit: 0, lifesteal: 0, enh: 0, gemBonus: null, reforge: null };
  const forgeLvl = (state.buildings?.forge ?? 1) - 1;
  const enh = state.gear?.enhances?.[itemId] ?? 0;
  const enhMult = 1 + enh * (0.14 + forgeLvl * 0.012);
  let atk = Math.round((item.atk ?? 0) * enhMult);
  let hp = Math.round((item.hp ?? 0) * enhMult);
  let def = Math.round((item.def ?? 0) * enhMult);
  let crit = item.crit ?? 0;
  let lifesteal = 0;
  let critDmg = 0;
  let blockChance = 0;

  const gInfo = getGemInfo(state, itemId);
  let gemBonus = null;
  if (gInfo && GEMS[gInfo.id]) {
    const gem = GEMS[gInfo.id];
    const val = Math.round(gem.baseVal * (1 + (gInfo.level - 1) * 0.55));
    gemBonus = { ...gem, level: gInfo.level, val };
    if (gem.stat === "atk") atk += val;
    if (gem.stat === "hp") hp += val;
    if (gem.stat === "def") def += val;
    if (gem.stat === "crit") crit += val;
  }

  const rfId = state.gear?.reforges?.[itemId];
  let reforge = null;
  if (rfId) {
    const rf = REFORGE_POOL.find((x) => x.id === rfId);
    if (rf) {
      reforge = rf;
      if (rf.stat === "atk") atk += rf.value;
      if (rf.stat === "hp") hp += rf.value;
      if (rf.stat === "def") def += rf.value;
      if (rf.stat === "crit") crit += rf.value;
      if (rf.stat === "lifesteal") lifesteal += rf.value;
      if (rf.stat === "critdmg") critDmg += rf.value;
      if (rf.stat === "blockchance") blockChance += rf.value;
      if (rf.stat === "atkpct") atk = Math.round(atk * (1 + rf.value / 100));
    }
  }
  return { atk, hp, def, crit, lifesteal, critDmg, blockChance, enh, gemBonus, reforge };
}

export function getItemPowerScore(state, itemId) {
  const s = getItemEffectiveStats(state, itemId);
  const promoMult = 1 + (state.promotionTier ?? 0) * 0.16;
  return Math.round((s.atk * promoMult) * 7.5 + (s.hp * promoMult) * 0.85 + (s.def * promoMult) * 5.2 + s.crit * 14 + s.lifesteal * 18);
}

export function getClassSetStatus(state) {
  const set = CLASS_SETS[state.classId];
  const equipped = [set.weapon, set.rewardPiece].filter((id) => state.gear.equipped[ITEMS[id].slot] === id).length;
  return { ...set, equipped, active: equipped === 2 };
}

export function getSetBonuses(state) {
  let epicOrBetter = 0;
  let legendOrBetter = 0;
  let mythicCount = 0;
  for (const id of Object.values(state.gear.equipped)) {
    if (!id || !ITEMS[id]) continue;
    const r = ITEMS[id].rarity;
    if (r === "epic" || r === "legendary" || r === "mythic") epicOrBetter += 1;
    if (r === "legendary" || r === "mythic") legendOrBetter += 1;
    if (r === "mythic") mythicCount += 1;
  }
  const bonuses = [];
  let atk = 0, hp = 0, crit = 0;
  if (epicOrBetter >= 2) { atk += 35; hp += 220; bonuses.push("2+ Destansı Set: +35 Saldırı, +220 Can"); }
  if (epicOrBetter >= 4) { atk += 65; hp += 450; crit += 6; bonuses.push("4+ Destansı Set: +65 Saldırı, +450 Can, +%6 Kritik"); }
  if (legendOrBetter >= 2) { atk += 110; hp += 650; crit += 8; bonuses.push("2+ Efsanevi Set: +110 Saldırı, +650 Can, +%8 Kritik"); }
  if (mythicCount >= 2) { atk += 220; hp += 1200; crit += 12; bonuses.push("2+ Mitik Set: +220 Saldırı, +1200 Can, +%12 Kritik"); }
  return { atk, hp, crit, bonuses };
}

function getActivePetBonuses(state) {
  const id = state.pet?.active;
  const pet = PETS[id];
  if (!pet || !state.pet.owned.includes(id)) return {};
  const scale = 1 + ((state.pet.levels?.[id] ?? 1) - 1) * 0.1;
  return Object.fromEntries(Object.entries(pet.base).map(([name, value]) => [name, value * scale]));
}

export function getHeroStats(state) {
  const cls = CLASSES[state.classId];
  const lvl = state.level - 1;
  const keepLvl = (state.buildings.keep ?? 1) - 1;
  const forgeLvl = (state.buildings.forge ?? 1) - 1;

  let hp = cls.base.hp + lvl * cls.growth.hp + keepLvl * 60;
  let atk = cls.base.atk + lvl * cls.growth.atk + keepLvl * 9;
  let def = cls.base.def + lvl * cls.growth.def + keepLvl * 5;
  let crit = cls.base.crit;
  let lifesteal = (state.talents?.t_lifesteal ?? 0) * TALENTS.t_lifesteal.perLevel;
  let blockChance = (state.talents?.t_block ?? 0) * TALENTS.t_block.perLevel;
  let critDmgPct = 170 + (state.talents?.t_critdmg ?? 0) * TALENTS.t_critdmg.perLevel;
  let bossDmgPct = (state.talents?.t_boss ?? 0) * TALENTS.t_boss.perLevel;
  let bonusRageGain = (state.talents?.t_rage ?? 0) * TALENTS.t_rage.perLevel;
  let lootBonusPct = (state.talents?.t_loot ?? 0) * TALENTS.t_loot.perLevel;
  const petBonus = getActivePetBonuses(state);
  const crystalPct = petBonus.crystalPct ?? 0;
  const prestigeBonus = getPrestigeBonus(state);
  const guildBuffs = state.guildBuffs ?? { goldPct: 0, xpPct: 0, atkPct: 0 };
  let goldBonusPct = 0;

  // Academy
  atk += (state.academy.might ?? 0) * ACADEMY_TECHS.might.perLevel;
  hp += (state.academy.vitality ?? 0) * ACADEMY_TECHS.vitality.perLevel;
  def += (state.academy.armor ?? 0) * ACADEMY_TECHS.armor.perLevel;
  crit += (state.academy.precision ?? 0) * ACADEMY_TECHS.precision.perLevel;
  const startRage = 35 + (state.academy.fury ?? 0) * ACADEMY_TECHS.fury.perLevel;

  // Wings
  const wing = WING_TIERS[state.wingLevel ?? 0] ?? WING_TIERS[0];
  atk += wing.atk; hp += wing.hp; def += wing.def; crit += wing.crit;

  // Mount
  const mount = MOUNT_TIERS[state.mountLevel ?? 0] ?? MOUNT_TIERS[0];
  atk += mount.atk; hp += mount.hp; def += mount.def; crit += mount.crit;

  // Costume Collection Bonus (every owned costume grants stats!)
  for (const cid of (state.costumes?.owned ?? [])) {
    const cos = COSTUMES.find((x) => x.id === cid);
    if (cos) { atk += cos.atk; hp += cos.hp; crit += cos.crit; }
  }

  // Guild Skills
  const gsk = state.guild?.skills ?? {};
  atk += (gsk.g_atk ?? 0) * GUILD_SKILLS.g_atk.perLevel;
  hp += (gsk.g_hp ?? 0) * GUILD_SKILLS.g_hp.perLevel;
  def += (gsk.g_def ?? 0) * GUILD_SKILLS.g_def.perLevel;
  crit += (gsk.g_crit ?? 0) * GUILD_SKILLS.g_crit.perLevel;

  // Active Sylph
  const sylphId = state.sylphs?.active;
  if (sylphId && SYLPHS[sylphId]) {
    const slvl = state.sylphs.levels?.[sylphId] ?? 1;
    const s = SYLPHS[sylphId].base;
    atk += Math.round(s.atk * (1 + (slvl - 1) * 0.25));
    hp += Math.round(s.hp * (1 + (slvl - 1) * 0.25));
    def += Math.round(s.def * (1 + (slvl - 1) * 0.25));
  }

  atk = Math.round(atk * (1 + (petBonus.atkPct ?? 0) / 100));
  hp = Math.round(hp * (1 + (petBonus.hpPct ?? 0) / 100));
  goldBonusPct += petBonus.goldPct ?? 0;
  crit += petBonus.crit ?? 0;
  bossDmgPct += petBonus.bossDmg ?? 0;

  // Astrals
  for (const aid of (state.astrals?.equipped ?? [])) {
    const a = ASTRAL_POOL.find((x) => x.id === aid);
    if (!a) continue;
    if (a.stat === "atk") atk += a.value;
    if (a.stat === "hp") hp += a.value;
    if (a.stat === "def") def += a.value;
    if (a.stat === "crit") crit += a.value;
  }

  // Gear + Enhance + Gems + Reforge
  for (const itemId of Object.values(state.gear.equipped)) {
    if (!itemId || !ITEMS[itemId]) continue;
    const gs = getItemEffectiveStats(state, itemId);
    atk += gs.atk;
    hp += gs.hp;
    def += gs.def;
    crit += gs.crit;
    lifesteal += gs.lifesteal;
    critDmgPct += gs.critDmg;
    blockChance += gs.blockChance;
  }

  // Set bonuses
  const setB = getSetBonuses(state);
  const classSet = getClassSetStatus(state);
  atk += setB.atk; hp += setB.hp; crit += setB.crit;

  // Troops + Star Evolution
  const troop = TROOPS[state.activeTroop] ?? TROOPS.guard;
  const barracksLvl = (state.buildings.barracks ?? 1) - 1;
  const starMult = 1 + ((state.troopStar ?? 1) - 1) * 0.28;
  const troopHpEach = Math.round(troop.hp * (1 + barracksLvl * 0.16) * starMult);
  const troopAtkEach = Math.round(troop.atk * (1 + barracksLvl * 0.16) * starMult);
  const frontHp = state.troopCount * troopHpEach;
  const frontAtk = state.troopCount * troopAtkEach;

  const promoMult = 1 + (state.promotionTier ?? 0) * 0.16;
  atk = Math.round(atk * promoMult);
  hp = Math.round(hp * promoMult);
  def = Math.round(def * promoMult);

  // Prestige & Guild buff bonuses
  atk = Math.round(atk * (1 + prestigeBonus.atkPct / 100) * (1 + (guildBuffs.atkPct ?? 0) / 100));
  hp = Math.round(hp * (1 + prestigeBonus.hpPct / 100));
  crit = Math.min(92, crit + prestigeBonus.critPct);

  const spd = (cls.base.spd ?? 100) + Math.floor(lvl / 2) + (state.wingLevel ?? 0) * 2 + (state.mountLevel ?? 0) * 3;
  goldBonusPct += (state.academy.economy ?? 0) * ACADEMY_TECHS.economy.perLevel + lootBonusPct + prestigeBonus.goldPct + (guildBuffs.goldPct ?? 0);
  const basePower = Math.round(atk * 7.5 + hp * 0.85 + def * 5.2 + crit * 14 + frontHp * 0.55 + frontAtk * 5.5);
  const titleBonus = getHeroTitle(basePower);
  atk += titleBonus.atk ?? 0;
  hp += titleBonus.hp ?? 0;
  const power = Math.round(atk * 7.5 + hp * 0.85 + def * 5.2 + crit * 14 + frontHp * 0.55 + frontAtk * 5.5);

  return { hp, atk, def, spd, crit: Math.min(92, crit), lifesteal, blockChance, petBonus, critDmgPct, bossDmgPct, bonusRageGain, lootBonusPct, crystalPct, classSet: classSet.active ? classSet : null, startRage: Math.min(100, startRage), frontHp, frontAtk, troopHpEach, troopAtkEach, goldBonusPct, power, setBonuses: setB.bonuses };
}

export function getProduction(state, now = Date.now()) {
  const treasury = state.buildings.treasury ?? 1;
  const keep = state.buildings.keep ?? 1;
  const goldBonus = 1 + ((state.academy.economy ?? 0) * ACADEMY_TECHS.economy.perLevel) / 100;
  const goldPerMin = Math.round((16 + (treasury - 1) * 10 + (keep - 1) * 5) * goldBonus);
  const daruPerMin = 6 + (treasury - 1) * 4;
  let crystalPerMin = 5 + (treasury - 1) * 3;
  let mineGold = 0, mineDaru = 0, mineCrystal = 0;
  for (const mid of (state.capturedMines ?? [])) {
    const m = WORLD_MINES.find((x) => x.id === mid);
    if (!m) continue;
    if (m.res === "gold") mineGold += m.perMin;
    if (m.res === "daru") mineDaru += m.perMin;
    if (m.res === "crystal") mineCrystal += m.perMin;
  }
  const totalGoldMin = goldPerMin + mineGold;
  const totalDaruMin = daruPerMin + mineDaru;
  crystalPerMin += mineCrystal;

  const elapsedMin = Math.max(0, (now - (state.production.updatedAt ?? now)) / 60000);
  const gold = Math.min(totalGoldMin * 60 * STORAGE_HOURS, Math.floor((state.production.gold ?? 0) + elapsedMin * totalGoldMin));
  const daru = Math.min(totalDaruMin * 60 * STORAGE_HOURS, Math.floor((state.production.daru ?? 0) + elapsedMin * totalDaruMin));
  const crystal = Math.min(crystalPerMin * 60 * STORAGE_HOURS, Math.floor((state.production.crystal ?? 0) + elapsedMin * crystalPerMin));

  return { gold, daru, crystal, goldPerMin: totalGoldMin, daruPerMin: totalDaruMin, crystalPerMin };
}

export function getBuildingCost(state, id) {
  const b = BUILDINGS[id];
  if (!b || b.isPortal) return null;
  const lvl = state.buildings[id] ?? 1;
  if (lvl >= b.maxLevel) return null;
  const scale = Math.pow(1.44, lvl - 1);
  const cost = {};
  for (const [res, amt] of Object.entries(b.baseCost)) cost[res] = Math.round(amt * scale);
  return cost;
}

export function getBuildingBlockReason(state, id) {
  const b = BUILDINGS[id];
  if (!b || b.isPortal) return "";
  const lvl = state.buildings[id] ?? 1;
  if (lvl >= b.maxLevel) return "Maksimum seviye";
  if (b.requiresKeep && lvl >= (state.buildings.keep ?? 1)) return `Belediye Binası Sv.${lvl + 1} gerekli`;
  return "";
}

export function getTroopCapacity(state) {
  return 2 + (state.buildings.barracks ?? 1) * 2;
}

export function getTroopStarCost(state) {
  const star = state.troopStar ?? 1;
  if (star >= 5) return null;
  return { gold: 450 * star, daru: 180 * star };
}

export function getDefenseTeamPower(state) {
  const dt = state.defenseTeam ?? { troops: [], sylph: null, runes: [] };
  let atk = 0, hp = 0, def = 0, crit = 0;
  const stats = getHeroStats(state);
  // Kahraman temel statlarından %60'sı defense ekibine katkı olarak sayılır
  atk += Math.round(stats.atk * 0.6);
  hp += Math.round(stats.hp * 0.6);
  def += Math.round(stats.def * 0.6);
  crit += Math.round(stats.crit * 0.6);
  // Troop'lar
  for (const tid of (dt.troops ?? [])) {
    const t = TROOPS[tid];
    if (t && state.buildings.barracks >= t.unlockBarracks) { atk += t.atk * 2; hp += t.hp * 2; def += t.def * 2; }
  }
  // Sylph
  if (SYLPHS[dt.sylph] && state.sylphs.owned.includes(dt.sylph)) {
    const s = SYLPHS[dt.sylph];
    const lvl = (state.sylphs?.levels ?? {})[dt.sylph] ?? 1;
    atk += Math.round(s.base.atk * lvl * 1.5);
    hp += Math.round(s.base.hp * lvl * 1.5);
    def += Math.round(s.base.def * lvl * 1.5);
  }
  // Runes
  for (const rid of new Set(dt.runes ?? [])) {
    const bonus = RUNES[rid]?.defense;
    const r = bonus && state.runes.owned.includes(rid)
      ? { stat: bonus.stat, value: bonus.perLevel * (state.runes.levels[rid] ?? 1) }
      : ASTRAL_POOL.find((astral) => astral.id === rid);
    if (r) {
      if (r.stat === "atk") atk += r.value;
      if (r.stat === "hp") hp += r.value;
      if (r.stat === "def") def += r.value;
      if (r.stat === "crit") crit += r.value;
    }
  }
  const power = Math.round(atk * 7.5 + hp * 0.85 + def * 5.2 + crit * 14);
  return { atk, hp, def, crit, power };
}

export function setDefenseTeam(state, { troops, sylph, runes }) {
  const res = getDefenseTeamPower({ ...state, defenseTeam: { troops, sylph, runes } });
  return {
    ...state,
    defenseTeam: { troops: troops ?? [], sylph: sylph ?? null, runes: runes ?? [], power: res.power },
  };
}

export function getEnhanceCost(state, itemId) {
  return getEnhanceLevelCost(itemId, state.gear.enhances[itemId] ?? 0);
}

function getEnhanceLevelCost(itemId, lvl) {
  if (lvl >= 20) return null;
  const item = ITEMS[itemId];
  const mult = RARITY_COLORS[item?.rarity ?? "common"].mult;
  return { gold: Math.round((105 + lvl * 80) * mult), crystal: Math.round((20 + lvl * 17) * mult) };
}

export function getEnhanceTransferCost(state, fromId, toId) {
  if (!state.gear.owned.includes(fromId) || !state.gear.owned.includes(toId)
    || ITEMS[fromId]?.slot !== ITEMS[toId]?.slot || fromId === toId
    || (state.gear.enhances[toId] ?? 0) > 0) return null;
  const level = state.gear.enhances[fromId] ?? 0;
  if (!level) return null;
  const cost = { gold: 100, crystal: 0 };
  for (let i = 0; i < level; i++) {
    const from = getEnhanceLevelCost(fromId, i);
    const to = getEnhanceLevelCost(toId, i);
    cost.gold += Math.max(0, to.gold - from.gold);
    cost.crystal += Math.max(0, to.crystal - from.crystal);
  }
  return cost;
}

export function transferEnhancement(state, fromId, toId) {
  const cost = getEnhanceTransferCost(state, fromId, toId);
  if (state.battle || !canAfford(state, cost)) return null;
  const next = pay(state, cost);
  next.gear = { ...state.gear, enhances: {
    ...state.gear.enhances, [fromId]: 0, [toId]: state.gear.enhances[fromId],
  } };
  if (ITEMS[toId].slot === "weapon") next.tutorialWeaponEnhanced = true;
  return next;
}

export function getTechCost(state, techId) {
  const tech = ACADEMY_TECHS[techId];
  const lvl = state.academy[techId] ?? 0;
  if (lvl >= tech.maxLevel) return null;
  return { crystal: Math.round(tech.baseCrystal * Math.pow(1.38, lvl)), gold: Math.round(120 * Math.pow(1.32, lvl)) };
}

export function canAfford(state, cost) {
  if (!cost) return false;
  return Object.entries(cost).every(([k, v]) => (state[k] ?? 0) >= v);
}

function pay(state, cost) {
  const next = { ...state };
  for (const [k, v] of Object.entries(cost)) next[k] = Math.max(0, (next[k] ?? 0) - v);
  return next;
}

function bumpWeekly(state, amount = 1) {
  const current = withWeekReset(state);
  return { ...current, weeklyActivity: (current.weeklyActivity ?? 0) + amount };
}

function bumpDaily(state, key, amount = 1) {
  const bpGain = key === "battles" ? 35 : key === "worldBoss" ? 45 : 15;
  const next = bumpWeekly({
    ...state,
    daily: { ...state.daily, [key]: (state.daily[key] ?? 0) + amount },
    battlePass: { ...(state.battlePass ?? { bp: 0, premium: false, claimedFree: [], claimedPrem: [] }), bp: (state.battlePass?.bp ?? 0) + bpGain },
  }, bpGain);
  return key === "upgrades" ? recordSeasonProgress(updateDailyMissionProgress(next, "upgrade", amount), "upgrade", amount) : next;
}

function withCrystalBonus(amount, pct = 0) {
  return Math.max(0, Math.round((amount ?? 0) * (1 + (pct ?? 0) / 100)));
}

export function grantXp(state, xpAmount, { combat = false, now = Date.now() } = {}) {
  if (!xpAmount || xpAmount <= 0) return { state, leveledUp: false, xpGained: 0 };
  const combatBonus = combat ? (state.talents?.t_loot ?? 0) * TALENTS.t_loot.perLevel + (getSeasonBonus(now).xpPct ?? 0) : 0;
  const bonusPct = getPrestigeBonus(state).xpPct + (state.guildBuffs?.xpPct ?? 0) + (getActivePetBonuses(state).xpPct ?? 0) + combatBonus;
  let level = state.level;
  const xpGained = Math.round(xpAmount * (1 + bonusPct / 100));
  let xp = state.xp + xpGained;
  let leveledUp = false;
  while (xp >= xpForLevel(level)) {
    xp -= xpForLevel(level);
    level += 1;
    leveledUp = true;
  }
  return { state: { ...state, level, xp }, leveledUp, xpGained };
}

// --- CITY, HERO, FARM, SHOP, FORGE ACTIONS ---

export function collectProduction(state, now = Date.now()) {
  const prod = getProduction(state, now);
  if (prod.gold + prod.daru + prod.crystal <= 0) return { state, gained: null };
  let next = {
    ...state,
    gold: state.gold + prod.gold,
    daru: state.daru + prod.daru,
    crystal: state.crystal + prod.crystal,
    production: { updatedAt: now, gold: 0, daru: 0, crystal: 0 },
    stats: { ...state.stats, collected: (state.stats.collected ?? 0) + 1 },
  };
  next = updateDailyMissionProgress(bumpDaily(next, "collected"), "gold", prod.gold);
  return { state: next, gained: prod };
}

export function upgradeBuilding(state, id, now = Date.now()) {
  const cost = getBuildingCost(state, id);
  if (!cost || getBuildingBlockReason(state, id) || !canAfford(state, cost)) return null;
  let next = pay(state, cost);
  if (id === "treasury" || id === "keep") {
    const prod = getProduction(state, now);
    next.production = { updatedAt: now, gold: prod.gold, daru: prod.daru, crystal: prod.crystal };
  }
  const newLvl = (state.buildings[id] ?? 1) + 1;
  next.buildings = { ...state.buildings, [id]: newLvl };
  if (id === "farm") next.farmPlots = normalizeFarmPlots(next.farmPlots, newLvl);
  return bumpDaily(next, "upgrades");
}

export function plantCrop(state, plotIdx, cropId, now = Date.now()) {
  const crop = FARM_CROPS[cropId];
  const plotLimit = Math.min(getFarmPlotCount(state.buildings?.farm ?? 1), state.farmPlots?.length ?? 0);
  if (!crop || !Number.isInteger(plotIdx) || plotIdx < 0 || plotIdx >= plotLimit
    || state.farmPlots[plotIdx] || !canAfford(state, crop.cost)) return null;
  const farmLvl = state.buildings.farm ?? 1;
  const speedMult = Math.max(0.55, 1 - (farmLvl - 1) * 0.04);
  const next = pay(state, crop.cost);
  const plots = [...state.farmPlots];
  plots[plotIdx] = { cropId, readyAt: now + Math.round(crop.growSec * 1000 * speedMult) };
  next.farmPlots = plots;
  return next;
}

export function plantAllEmptyCrops(state, cropId, now = Date.now()) {
  const crop = FARM_CROPS[cropId];
  if (!crop) return null;
  let next = state;
  let count = 0;
  const plotLimit = Math.min(getFarmPlotCount(next.buildings?.farm ?? 1), next.farmPlots?.length ?? 0);
  for (let i = 0; i < plotLimit; i += 1) {
    if (!next.farmPlots[i] && canAfford(next, crop.cost)) {
      const planted = plantCrop(next, i, cropId, now);
      if (planted) { next = planted; count += 1; }
    }
  }
  return count > 0 ? { state: next, count } : null;
}

export function harvestAllCrops(state, now = Date.now()) {
  const farmBonus = 1 + ((state.buildings.farm ?? 1) - 1) * 0.08;
  let gold = 0, daru = 0, crystal = 0, xp = 0, count = 0;
  const plots = state.farmPlots.map((p) => {
    if (!p || now < p.readyAt) return p;
    const crop = FARM_CROPS[p.cropId];
    if (crop) {
      gold += Math.round((crop.yield.gold ?? 0) * farmBonus);
      daru += Math.round((crop.yield.daru ?? 0) * farmBonus);
      crystal += Math.round((crop.yield.crystal ?? 0) * farmBonus);
      xp += Math.round((crop.yield.xp ?? 0) * farmBonus);
      count += 1;
    }
    return null;
  });
  if (count === 0) return null;
  crystal = withCrystalBonus(crystal, getHeroStats(state).crystalPct);
  let next = {
    ...state,
    gold: state.gold + gold,
    daru: state.daru + daru,
    crystal: state.crystal + crystal,
    farmPlots: plots,
    stats: { ...state.stats, harvested: (state.stats.harvested ?? 0) + count },
  };
  next = updateDailyMissionProgress(next, "gold", gold);
  const { state: withXp, xpGained } = grantXp(next, xp);
  return { state: withXp, summary: { gold, daru, crystal, xp: xpGained, count } };
}

export function upgradeSkill(state, skillId) {
  const cost = getSkillUpgradeCost(state, skillId);
  if (!cost || !canAfford(state, cost)) return null;
  const next = pay(state, cost);
  next.skillLevels = { ...(state.skillLevels ?? {}), [skillId]: getSkillLevel(state, skillId) + 1 };
  return bumpDaily(next, "upgrades");
}

export function upgradeWings(state) {
  const cur = WING_TIERS[state.wingLevel ?? 0];
  if (!cur?.cost || !canAfford(state, cur.cost)) return null;
  const next = pay(state, cur.cost);
  next.wingLevel = (state.wingLevel ?? 0) + 1;
  return bumpDaily(next, "upgrades");
}

export function unlockOrUpgradeSylph(state, sylphId) {
  const s = SYLPHS[sylphId];
  if (!s) return null;
  const owned = state.sylphs?.owned ?? [];
  if (!owned.includes(sylphId)) {
    if (!canAfford(state, s.unlockCost)) return null;
    const next = pay(state, s.unlockCost);
    next.sylphs = {
      owned: [...owned, sylphId],
      active: state.sylphs.active || sylphId,
      levels: { ...(state.sylphs.levels ?? {}), [sylphId]: 1 },
    };
    return bumpDaily(next, "upgrades");
  }
  const lvl = state.sylphs.levels?.[sylphId] ?? 1;
  if (lvl >= 10) return null;
  const cost = { gold: 320 * lvl, crystal: 95 * lvl };
  if (!canAfford(state, cost)) return null;
  const next = pay(state, cost);
  next.sylphs = { ...state.sylphs, levels: { ...state.sylphs.levels, [sylphId]: lvl + 1 } };
  return bumpDaily(next, "upgrades");
}

export function activateSylph(state, sylphId) {
  if (state.battle || (sylphId !== null && !state.sylphs?.owned?.includes(sylphId))) return null;
  return { ...state, sylphs: { ...state.sylphs, active: sylphId } };
}

export function unlockOrUpgradePet(state, petId) {
  const p = PETS[petId];
  if (!p) return null;
  const owned = state.pet?.owned ?? [];
  if (!owned.includes(petId)) {
    if (!canAfford(state, p.unlockCost)) return null;
    const next = pay(state, p.unlockCost);
    next.pet = {
      owned: [...owned, petId],
      active: state.pet.active || petId,
      levels: { ...(state.pet.levels ?? {}), [petId]: 1 },
      exp: { ...(state.pet.exp ?? {}), [petId]: 0 },
    };
    return bumpDaily(next, "upgrades");
  }
  const lvl = state.pet.levels?.[petId] ?? 1;
  if (lvl >= p.maxLevel) return null;
  const cost = { gold: Math.round(300 * lvl), crystal: Math.round(80 * lvl) };
  if (!canAfford(state, cost)) return null;
  const next = pay(state, cost);
  next.pet = { ...state.pet, levels: { ...state.pet.levels, [petId]: lvl + 1 } };
  return bumpDaily(next, "upgrades");
}

export function activatePet(state, petId) {
  if (!state.pet?.owned?.includes(petId)) return null;
  return { ...state, pet: { ...state.pet, active: petId } };
}

export function rollAstral(state) {
  const cost = { gold: 220 };
  if (!canAfford(state, cost)) return null;
  const roll = Math.random();
  let pool;
  if (roll > 0.9) pool = ASTRAL_POOL.filter((a) => a.rarity === "legendary");
  else if (roll > 0.7) pool = ASTRAL_POOL.filter((a) => a.rarity === "epic");
  else if (roll > 0.38) pool = ASTRAL_POOL.filter((a) => a.rarity === "rare");
  else pool = ASTRAL_POOL.filter((a) => a.rarity === "common");
  const picked = pool[Math.floor(Math.random() * pool.length)];
  if (!picked) return null;

  const eq = [...(state.astrals?.equipped ?? [])];
  const order = { common: 1, rare: 2, epic: 3, legendary: 4 };
  if (eq.length >= 4) {
    // Yalnızca en zayıf yuvalandırılmış yıldızdan daha iyi bir rarity gelirse değiştir.
    let worstIdx = 0;
    for (let i = 1; i < eq.length; i += 1) {
      const a = ASTRAL_POOL.find((x) => x.id === eq[i]);
      const w = ASTRAL_POOL.find((x) => x.id === eq[worstIdx]);
      if ((order[a?.rarity] ?? 0) < (order[w?.rarity] ?? 0)) worstIdx = i;
    }
    const worst = ASTRAL_POOL.find((x) => x.id === eq[worstIdx]);
    if ((order[picked.rarity] ?? 0) <= (order[worst?.rarity] ?? 0)) return null; // ücret alınmadan reddet
    eq[worstIdx] = picked.id;
  } else {
    eq.push(picked.id);
  }
  const next = pay(state, cost);
  next.astrals = { equipped: eq };
  return { state: bumpDaily(next, "upgrades"), picked };
}

export function recruitTroop(state) {
  const troop = TROOPS[state.activeTroop];
  if (!troop || state.troopCount >= getTroopCapacity(state) || !canAfford(state, troop.cost)) return null;
  const next = pay(state, troop.cost);
  next.troopCount = state.troopCount + 1;
  return bumpDaily(next, "upgrades");
}

export function evolveTroopStar(state) {
  const cost = getTroopStarCost(state);
  if (!cost || !canAfford(state, cost)) return null;
  const next = pay(state, cost);
  next.troopStar = (state.troopStar ?? 1) + 1;
  return bumpDaily(next, "upgrades");
}

export function switchTroop(state, troopId) {
  const troop = TROOPS[troopId];
  if (!troop || (state.buildings.barracks ?? 1) < troop.unlockBarracks) return null;
  return { ...state, activeTroop: troopId };
}

export function upgradeTech(state, techId) {
  const cost = getTechCost(state, techId);
  if (!cost || !canAfford(state, cost)) return null;
  const next = pay(state, cost);
  next.academy = { ...state.academy, [techId]: (state.academy[techId] ?? 0) + 1 };
  return bumpDaily(next, "upgrades");
}

export function equipItem(state, itemId) {
  const item = ITEMS[itemId];
  if (!item || !state.gear.owned.includes(itemId)) return null;
  return { ...state, gear: { ...state.gear, equipped: { ...state.gear.equipped, [item.slot]: itemId } } };
}

function knownRunes(ids) {
  return cleanIdList(ids).filter((id) => Object.hasOwn(RUNES, id));
}

export function getEquippedRunes(state) {
  const owned = state.runes?.owned ?? [];
  const equipped = state.runes?.equipped;
  return Array.isArray(equipped) ? owned.filter((id) => equipped.includes(id)) : owned;
}

export function toggleEquippedRune(state, id) {
  if (state.battle || !state.runes?.owned.includes(id)) return null;
  const equipped = getEquippedRunes(state);
  const next = equipped.includes(id) ? equipped.filter((rune) => rune !== id) : [...equipped, id];
  return { ...state, runes: { ...state.runes, equipped: next } };
}

function restoreLoadout(saved, id) {
  const gear = Object.fromEntries(Object.keys(GEAR_SLOTS).map((slot) => {
    const itemId = saved.gear?.[slot];
    return [slot, ITEMS[itemId]?.slot === slot ? itemId : null];
  }));
  const name = typeof saved.name === "string" ? saved.name.trim().slice(0, 22) : "";
  return {
    name: name || LOADOUT_SLOTS[id], gear,
    troop: Object.hasOwn(TROOPS, saved.troop) ? saved.troop : "guard",
    sylph: Object.hasOwn(SYLPHS, saved.sylph) ? saved.sylph : null,
    runes: knownRunes(saved.runes),
  };
}

export function saveLoadout(state, id, name) {
  if (state.battle || !Object.hasOwn(LOADOUT_SLOTS, id)) return null;
  const saved = restoreLoadout({
    name, gear: state.gear.equipped, troop: state.activeTroop,
    sylph: state.sylphs?.active, runes: getEquippedRunes(state),
  }, id);
  return { ...state, loadouts: { ...(state.loadouts ?? {}), [id]: saved } };
}

export function previewLoadout(state, id) {
  const saved = state.loadouts?.[id];
  if (!saved || !Object.hasOwn(LOADOUT_SLOTS, id)) return null;
  const missing = [];
  const equipped = Object.fromEntries(Object.keys(GEAR_SLOTS).map((slot) => {
    const itemId = saved.gear[slot];
    if (!itemId || state.gear.owned.includes(itemId)) return [slot, itemId];
    missing.push(ITEMS[itemId].name);
    return [slot, state.gear.equipped[slot]];
  }));
  let troop = saved.troop;
  if ((state.buildings.barracks ?? 1) < TROOPS[troop].unlockBarracks) {
    missing.push(TROOPS[troop].name);
    troop = state.activeTroop;
  }
  let sylph = saved.sylph;
  if (sylph && !state.sylphs.owned.includes(sylph)) {
    missing.push(SYLPHS[sylph].name);
    sylph = state.sylphs.active;
  }
  const owned = state.runes?.owned ?? [];
  const equippedRunes = saved.runes.filter((rune) => {
    if (owned.includes(rune)) return true;
    missing.push(RUNES[rune].name);
    return false;
  });
  const currentRunes = getEquippedRunes(state);
  const active = !missing.length && troop === state.activeTroop && sylph === state.sylphs.active
    && Object.keys(GEAR_SLOTS).every((slot) => equipped[slot] === state.gear.equipped[slot])
    && equippedRunes.length === currentRunes.length && equippedRunes.every((rune) => currentRunes.includes(rune));
  return {
    saved, missing, active,
    state: {
      ...state, gear: { ...state.gear, equipped }, activeTroop: troop,
      sylphs: { ...state.sylphs, active: sylph }, runes: { ...state.runes, equipped: equippedRunes },
    },
  };
}

export function applyLoadout(state, id) {
  return state.battle ? null : previewLoadout(state, id);
}

export function equipBestGear(state) {
  const current = state.gear.equipped;
  const slots = Object.keys(GEAR_SLOTS);
  const candidates = slots.map((slot) => [
    current[slot] ?? null,
    ...state.gear.owned.filter((id) => ITEMS[id]?.slot === slot && id !== current[slot]),
  ]);
  const equipped = { ...current };
  const trial = { ...state, gear: { ...state.gear, equipped } };
  let best = current;
  let bestPower = getHeroStats(state).power;
  let changedCount = 0;
  function findBest(index, changes) {
    if (index === slots.length) {
      const power = getHeroStats(trial).power;
      if (power > bestPower || (power === bestPower && changes < changedCount)) {
        best = { ...equipped };
        bestPower = power;
        changedCount = changes;
      }
      return;
    }
    const slot = slots[index];
    for (const id of candidates[index]) {
      equipped[slot] = id;
      findBest(index + 1, changes + Number(id !== (current[slot] ?? null)));
    }
  }
  findBest(0, 0);
  if (!changedCount) return { state, changedCount: 0 };
  return { state: { ...state, gear: { ...state.gear, equipped: best } }, changedCount };
}

export function enhanceItem(state, itemId) {
  if (!state.gear.owned.includes(itemId)) return null;
  const cost = getEnhanceCost(state, itemId);
  if (!cost || !canAfford(state, cost)) return null;
  const currentLvl = state.gear.enhances[itemId] ?? 0;
  const nextLvl = currentLvl + 1;
  const rate = ENHANCE_SUCCESS_RATES[String(nextLvl)] ?? 100;
  const success = Math.random() * 100 < rate;
  const next = pay(state, cost);
  if (success) {
    next.gear = { ...state.gear, enhances: { ...state.gear.enhances, [itemId]: nextLvl } };
    if (ITEMS[itemId].slot === "weapon") next.tutorialWeaponEnhanced = true;
    return { state: bumpDaily(next, "upgrades"), success: true, newLvl: nextLvl, itemId };
  }
  // Fail: no level gain, cost is consumed — başarısızlık günlük "yükseltme" sayılmaz.
  return { state: next, success: false, newLvl: currentLvl, itemId };
}

export function socketOrUpgradeGem(state, itemId, gemId) {
  const gem = GEMS[gemId];
  if (!gem || !state.gear.owned.includes(itemId)) return null;
  const cur = getGemInfo(state, itemId);
  const nextLvl = cur && cur.id === gemId ? cur.level + 1 : 1;
  if (nextLvl > 5) return null;
  const cost = { crystal: Math.round(gem.baseCost * Math.pow(1.55, nextLvl - 1)) };
  if (!canAfford(state, cost)) return null;
  const next = pay(state, cost);
  next.gear = { ...state.gear, gems: { ...(state.gear.gems ?? {}), [itemId]: { id: gemId, level: nextLvl } } };
  return bumpDaily(next, "upgrades");
}

export function salvageItem(state, itemId) {
  if (!state.gear.owned.includes(itemId) || isCampaignGearReward(itemId)) return null;
  if (Object.values(state.gear.equipped).includes(itemId)) return null;
  if ((state.gear.locks ?? {})[itemId]) return null;
  const item = ITEMS[itemId];
  const crystalGain = Math.round(65 * RARITY_COLORS[item.rarity].mult);
  return {
    state: {
      ...state,
      crystal: state.crystal + crystalGain,
      gear: {
        ...state.gear,
        owned: state.gear.owned.filter((x) => x !== itemId),
        enhances: withoutItem(state.gear.enhances, itemId),
        gems: withoutItem(state.gear.gems, itemId),
        reforges: withoutItem(state.gear.reforges, itemId),
      },
    },
    crystalGain,
  };
}

export function isCampaignGearReward(itemId) {
  return Boolean(itemId) && DUNGEONS.some((dungeon) => dungeon.rewards.gear === itemId);
}

export function getRecoverableCampaignGear(state) {
  return DUNGEONS.filter((dungeon) => state.cleared.includes(dungeon.id)
    && dungeon.rewards.gear && !state.gear.owned.includes(dungeon.rewards.gear));
}

export function recoverCampaignGear(state, dungeonId) {
  const dungeon = getRecoverableCampaignGear(state).find((entry) => entry.id === dungeonId);
  if (state.battle || !dungeon) return null;
  return addGearToInventory(state, dungeon.rewards.gear);
}

export function lockItem(state, itemId) {
  if (!state.gear.owned.includes(itemId)) return null;
  return {
    ...state,
    gear: {
      ...state.gear,
      locks: { ...(state.gear.locks ?? {}), [itemId]: true },
    },
  };
}

export function unlockItem(state, itemId) {
  const { [itemId]: _, ...rest } = state.gear.locks ?? {};
  return {
    ...state,
    gear: { ...state.gear, locks: Object.keys(rest).length ? rest : {} },
  };
}

function withoutItem(values, itemId) {
  const { [itemId]: removed, ...rest } = values ?? {};
  return rest;
}

export function salvageRarity(state, rarity) {
  let next = state;
  let crystalGain = 0;
  let count = 0;
  for (const id of state.gear.owned) {
    if (ITEMS[id]?.rarity !== rarity) continue;
    const result = salvageItem(next, id);
    if (!result) continue;
    next = result.state;
    crystalGain += result.crystalGain;
    count += 1;
  }
  return count ? { state: next, crystalGain, count } : null;
}

export function checkNewAchievements(prevState, nextState) {
  const nextStats = getHeroStats(nextState);
  const newlyUnlocked = [];
  for (const q of QUESTS) {
    if (q.cat !== "ach") continue;
    if (prevState.claimedQuests.includes(q.id)) continue;
    if (q.check(nextState, nextStats)) {
      newlyUnlocked.push(q);
    }
  }
  return newlyUnlocked;
}

export function buyShopOffer(state, offerId) {
  const offer = SHOP_OFFERS.find((x) => x.id === offerId);
  if (!offer || state.gear.owned.includes(offer.itemId) || !canAfford(state, offer.cost)) return null;
  return addGearToInventory(pay(state, offer.cost), offer.itemId);
}

export function getDailyActivity(state) {
  return QUESTS
    .filter((q) => q.cat === "daily" && state.claimedQuests.includes(q.id))
    .reduce((sum, q) => sum + (q.activity ?? 0), 0);
}

export function recordEnemyKill(state, enemyId, enemyName, element, isBoss) {
  const bestiary = { ...(state.bestiary ?? {}) };
  bestiary[enemyId] = {
    kills: (bestiary[enemyId]?.kills ?? 0) + 1,
    discovered: true, name: enemyName, element, isBoss: !!isBoss,
  };
  return { ...state, bestiary };
}

export function discoverItem(state, itemId) {
  const itemCollection = { ...(state.itemCollection ?? {}) };
  itemCollection[itemId] = true;
  return { ...state, itemCollection };
}

function addGearToInventory(state, itemId) {
  return discoverItem({
    ...state,
    gear: {
      ...state.gear,
      owned: [...state.gear.owned, itemId],
      enhances: { ...state.gear.enhances, [itemId]: 0 },
    },
  }, itemId);
}

export function getDungeonEnemyKey(dungeonId, enemyId) {
  return `dungeon:${dungeonId}:${enemyId}`;
}

function migrateBestiary(saved) {
  const dungeonKeys = new Map(DUNGEONS.flatMap((d) => d.waves.flat().map((e) => [
    e.name, getDungeonEnemyKey(d.id, e.id),
  ])));
  const bestiary = {};
  for (const [key, entry] of Object.entries(asObject(saved))) {
    if (!entry?.discovered) continue;
    const id = dungeonKeys.get(entry.name) ?? key;
    const kills = finiteInt(entry.kills, 0, RESOURCE_CAP, 0);
    bestiary[id] = { ...entry, kills: (bestiary[id]?.kills ?? 0) + kills };
  }
  return bestiary;
}

export function getBestiaryStats(state) {
  const bestiary = state.bestiary ?? {};
  const totalKills = Object.values(bestiary).reduce((s, e) => s + (e.kills ?? 0), 0);
  const discoveredCount = Object.values(bestiary).filter((e) => e.discovered).length;
  const bossKills = Object.values(bestiary).filter((e) => e.isBoss).reduce((s, e) => s + (e.kills ?? 0), 0);
  return { totalKills, discoveredCount, bossKills, totalEntries: Object.keys(bestiary).length };
}

function getPrestigeProgress(state) {
  const stats = getHeroStats(state);
  const battlesWon = state.stats?.battlesWon ?? 0;
  const labyrinthFloor = state.labyrinthFloor ?? 1;
  const power = stats.power;
  return Math.floor(power / 1000) + Math.floor(battlesWon / 10) + Math.floor(labyrinthFloor / 5) * 50;
}

export function calculatePrestigeCurrency(state) {
  return Math.max(0, getPrestigeProgress(state) - (state.prestigeProgressClaimed ?? 0));
}

export function performPrestige(state) {
  if (state.battle?.status === "active" || state.prestigeLevel >= MAX_PRESTIGE_LEVEL) return null;
  const earned = calculatePrestigeCurrency(state);
  const bank = (state.prestigeCurrency ?? 0) + earned;
  if (bank < 100) return null; // Prestij başına 100 para harcanır

  const newLevel = (state.prestigeLevel ?? 0) + 1;
  const newTotalEarned = (state.prestigeTotalEarned ?? 0) + earned;

  return {
    ...state,
    prestigeLevel: newLevel,
    prestigeCurrency: bank - 100,
    prestigeTotalEarned: newTotalEarned,
    prestigeProgressClaimed: (state.prestigeProgressClaimed ?? 0) + earned,
  };
}

export function getPrestigeBonus(state) {
  const level = state.prestigeLevel ?? 0;
  return {
    goldPct: level * 10,      // %10 gold per prestige
    xpPct: level * 5,         // %5 xp per prestige
    atkPct: level * 3,        // %3 attack per prestige
    hpPct: level * 3,         // %3 hp per prestige
    critPct: level * 1,       // %1 crit per prestige
  };
}

// --- SOCIAL SYSTEM ---
const NPC_FRIENDS = [
  { id: "f1", name: "KıyametLordu", classId: "knight", level: 24, power: 13500 },
  { id: "f2", name: "AstralKraliçe", classId: "mage", level: 21, power: 10200 },
  { id: "f3", name: "GölgeAvcısı", classId: "archer", level: 18, power: 7800 },
  { id: "f4", name: "DemirYumruk", classId: "knight", level: 15, power: 5400 },
  { id: "f5", name: "FırtınaBüyücü", classId: "mage", level: 12, power: 3800 },
];

export function getSuggestedFriends(state) {
  const friendIds = new Set((state.friends ?? []).map((f) => f.id));
  return NPC_FRIENDS.filter((f) => !friendIds.has(f.id));
}

export function addFriend(state, friendId) {
  const npc = NPC_FRIENDS.find((f) => f.id === friendId);
  if (!npc || (state.friends ?? []).some((f) => f.id === friendId)) return null;
  return { ...state, friends: [...(state.friends ?? []), { ...npc, lastSeen: Date.now() }] };
}

export function removeFriend(state, friendId) {
  return { ...state, friends: (state.friends ?? []).filter((f) => f.id !== friendId) };
}

export function sendMail(state, toFriendId, subject, body) {
  // Local mail system — sends a message to our own inbox (NPC simulation)
  const friend = (state.friends ?? []).find((f) => f.id === toFriendId);
  if (!friend) return null;
  const mail = {
    id: `mail_${Date.now()}`,
    from: state.heroName,
    to: friend.name,
    subject: subject || "Selam",
    body: body || "",
    reward: null,
    read: true,
    date: Date.now(),
    type: "sent",
  };
  return { ...state, mail: [mail, ...(state.mail ?? [])] };
}

export function claimMailReward(state, mailId) {
  const mail = (state.mail ?? []).find((m) => m.id === mailId);
  if (!mail || mail.claimed || !mail.reward) return null;
  const next = applyRewardBundle(state, mail.reward);
  next.mail = next.mail.map((m) => m.id === mailId ? { ...m, claimed: true } : m);
  return next;
}

export function updateGuildBuff(state, buffId) {
  const cost = { gold: 5000, diamonds: 50 };
  if (!canAfford(state, cost)) return null;
  const next = pay(state, cost);
  const current = state.guildBuffs ?? { goldPct: 0, xpPct: 0, atkPct: 0 };
  if (current[buffId] >= 20) return null; // Max level 20
  next.guildBuffs = { ...current, [buffId]: current[buffId] + 5 };
  return next;
}

export function generateSystemMail(state) {
  // Called on login — generate welcome reward mail if none exists
  if ((state.mail ?? []).some((m) => m.type === "system")) return state;
  const mail = {
    id: `sys_${Date.now()}`,
    from: "SİSTEM",
    subject: "Hoş Geldin Ödülü!",
    body: "Starfort'ne hoş geldin! İlk maceran için sana biraz kaynak gönderdik.",
    reward: { gold: 500, crystal: 100, diamonds: 30, hp_pot: 2 },
    read: false,
    claimed: false,
    date: Date.now(),
    type: "system",
  };
  return { ...state, mail: [mail, ...(state.mail ?? [])] };
}

export function generateDailyMissions(state, now = Date.now()) {
  const today = localDateKey(now);
  const dm = state.dailyMissions;
  if (dm.date === today && dm.missions && dm.missions.length > 0) return state;

  const shuffled = [...DAILY_MISSIONS].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, 3);

  return {
    ...state,
    dailyMissions: {
      date: today,
      missions: selected.map((m) => ({ ...m, progress: 0 })),
      claimed: [],
    },
  };
}

export function claimDailyMission(state, missionId) {
  const dm = state.dailyMissions;
  if (!dm || !dm.missions) return null;
  const mission = dm.missions.find((m) => m.id === missionId);
  if (!mission || mission.progress < mission.target || dm.claimed.includes(missionId)) return null;

  const reward = mission.reward;
  const next = applyRewardBundle(state, reward);
  next.dailyMissions = {
    ...dm,
    claimed: [...dm.claimed, missionId],
  };
  return bumpWeekly(next, 20);
}

export function updateDailyMissionProgress(state, type, amount = 1) {
  const dm = state.dailyMissions;
  if (!dm || !dm.missions || !Array.isArray(dm.missions)) return state;
  const step = Math.max(0, Number(amount) || 0);
  if (!step) return state;

  const missions = dm.missions.map((m) => {
    if (m.type === type && m.progress < m.target) {
      return { ...m, progress: Math.min(m.target, (m.progress ?? 0) + step) };
    }
    return m;
  });

  return { ...state, dailyMissions: { ...dm, missions } };
}

export function claimQuest(state, questId) {
  const q = QUESTS.find((x) => x.id === questId);
  const stats = getHeroStats(state);
  if (!q || state.claimedQuests.includes(questId) || !q.check(state, stats)) return null;
  const withCrystal = withCrystalBonus(q.reward.crystal ?? 0, stats.crystalPct);
  const next = {
    ...state,
    gold: state.gold + (q.reward.gold ?? 0),
    daru: state.daru + (q.reward.daru ?? 0),
    crystal: state.crystal + withCrystal,
    diamonds: state.diamonds + (q.reward.diamonds ?? 0),
    claimedQuests: [...state.claimedQuests, questId],
  };
  return q.cat === "daily" ? bumpWeekly(next, 20) : next;
}

export function claimDailyChest(state, chestId) {
  const c = DAILY_CHESTS.find((x) => x.id === chestId);
  if (!c || state.claimedChests.includes(chestId) || getDailyActivity(state) < c.need) return null;
  const stats = getHeroStats(state);
  const next = {
    ...state,
    gold: state.gold + (c.reward.gold ?? 0),
    daru: state.daru + (c.reward.daru ?? 0),
    crystal: state.crystal + withCrystalBonus(c.reward.crystal ?? 0, stats.crystalPct),
    diamonds: state.diamonds + (c.reward.diamonds ?? 0),
    claimedChests: [...state.claimedChests, chestId],
  };
  return bumpWeekly(next, 15);
}

export function craftPotion(state, recipeId) {
  const recipe = POTION_CRAFT_RECIPES.find((x) => x.id === recipeId);
  if (!recipe || !canAfford(state, recipe.cost)) return null;
  const next = pay(state, recipe.cost);
  next.potions = {
    ...next.potions,
    [recipe.itemId]: (next.potions?.[recipe.itemId] ?? 0) + recipe.count,
  };
  return bumpDaily(next, "upgrades");
}

export function getWeeklyActivity(state, now = Date.now()) {
  const weekKey = localWeekKey(now);
  if (state.weeklyResetDate !== weekKey) return { activity: 0, reset: true, weekKey };
  return { activity: state.weeklyActivity ?? 0, reset: false, weekKey };
}

// Kayıt yüklenirken/hafta değiştiğinde gerçek sıfırlama (hydrate'ta da yapılır).
function withWeekReset(state, now = Date.now()) {
  const weekly = getWeeklyActivity(state, now);
  if (!weekly.reset) return state;
  return { ...state, weeklyActivity: 0, weeklyResetDate: weekly.weekKey, claimedWeeklyChests: [] };
}

export function claimWeeklyChest(state, chestId) {
  const c = WEEKLY_CHESTS.find((x) => x.id === chestId);
  if (!c) return null;
  const base = withWeekReset(state);
  const claimed = base.claimedWeeklyChests ?? [];
  if (claimed.includes(chestId)) return null;
  if ((base.weeklyActivity ?? 0) < c.need) return null;
  const next = applyRewardBundle(base, c.reward);
  next.claimedWeeklyChests = [...claimed, chestId];
  return next;
}

export function recordWorldBossDamage(state, damage) {
  const cur = state.worldBossDamage ?? 0;
  const next = { ...state, worldBossDamage: cur + damage };
  return next;
}

export function resetDailyQuests(state, now = Date.now()) {
  const dailyIds = new Set(QUESTS.filter((q) => q.cat === "daily").map((q) => q.id));
  return {
    ...state,
    claimedQuests: state.claimedQuests.filter((id) => !dailyIds.has(id)),
    claimedChests: [],
    daily: { collected: 0, battles: 0, upgrades: 0, worldBoss: 0, blitz: 0, wheel: 0 },
    blitzXpDates: {},
    dailyDate: localDateKey(now),
  };
}

export function refreshCalendarProgress(state, now = Date.now()) {
  const next = state.dailyDate === localDateKey(now) ? state : resetDailyQuests(state, now);
  const daily = generateDailyMissions(withWeekReset(next, now), now);
  const seasonProgress = getSeasonProgress(daily, now);
  return seasonProgress === daily.seasonProgress ? daily : { ...daily, seasonProgress };
}

export function dungeonUnlocked(state, dungeonId) {
  const idx = DUNGEONS.findIndex((d) => d.id === dungeonId);
  return idx === 0 || (idx > 0 && state.cleared.includes(DUNGEONS[idx - 1].id));
}

export function blitzDungeon(state, dungeonId, now = Date.now()) {
  if (!(state.cleared ?? []).includes(dungeonId)) return null;
  const d = DUNGEONS.find((x) => x.id === dungeonId);
  if (!d) return null;
  // Günlük kota: hem tekli hem otomatik baskın aynı hakkı tüketir.
  const runs = state.daily?.blitz ?? 0;
  if (runs >= BLITZ_DAILY_LIMIT) return null;
  const stats = getHeroStats(state);
  const bonus = getSeasonBonus(now);
  const today = localDateKey(now);
  const firstXpToday = (state.blitzXpDates?.[dungeonId] ?? null) !== today;
  const reward = {
    gold: Math.round(d.rewards.gold * REPEAT_DUNGEON_REWARD_RATE * (1 + (stats.goldBonusPct + (bonus.goldPct ?? 0)) / 100)),
    daru: Math.round(d.rewards.daru * REPEAT_DUNGEON_REWARD_RATE),
    crystal: withCrystalBonus(Math.round(d.rewards.crystal * REPEAT_DUNGEON_REWARD_RATE), stats.crystalPct + (bonus.crystalPct ?? 0)),
    xp: firstXpToday ? Math.round(d.rewards.xp * REPEAT_DUNGEON_REWARD_RATE) : 0, // XP günde bir kez
  };
  const { state: withXp, leveledUp, xpGained } = grantXp({
    ...state,
    gold: state.gold + reward.gold,
    daru: state.daru + reward.daru,
    crystal: state.crystal + reward.crystal,
    blitzXpDates: firstXpToday ? { ...(state.blitzXpDates ?? {}), [dungeonId]: today } : state.blitzXpDates,
  }, reward.xp, { combat: true, now });
  let next = bumpDaily(withXp, "battles");
  next = updateDailyMissionProgress(next, "dungeon");
  next = updateDailyMissionProgress(next, "battle");
  next = updateDailyMissionProgress(next, "gold", reward.gold);
  next.daily = { ...next.daily, blitz: runs + 1 };
  return { state: next, reward: { ...reward, xp: xpGained }, leveledUp };
}

export function autoBlitzDungeon(state, dungeonId, count = 5) {
  if (!state.cleared.includes(dungeonId)) return null;
  const d = DUNGEONS.find((x) => x.id === dungeonId);
  if (!d) return null;
  let current = state;
  let totalReward = { gold: 0, daru: 0, crystal: 0, xp: 0 };
  let totalBattles = 0;
  let leveledUp = false;
  const limit = Math.min(count, BLITZ_DAILY_LIMIT - (state.daily?.blitz ?? 0));
  for (let i = 0; i < limit; i++) {
    const res = blitzDungeon(current, dungeonId);
    if (!res) break;
    current = res.state;
    totalReward.gold += res.reward.gold;
    totalReward.daru += res.reward.daru;
    totalReward.crystal += res.reward.crystal;
    totalReward.xp += res.reward.xp;
    totalBattles += 1;
    if (res.leveledUp) leveledUp = true;
  }
  if (totalBattles === 0) return null;
  return {
    state: current,
    reward: totalReward,
    battles: totalBattles,
    leveledUp,
  };
}

// --- BATTLE CREATION (Dungeon, Arena, Labyrinth, World Boss) ---

function prepareWaveEnemies(waveDef, turn = 1) {
  return waveDef.map((e, idx) => ({
    ...e,
    uid: `${e.id}_${idx}`,
    hp: e.hp,
    maxHp: e.hp,
    spd: e.spd ?? (e.isBoss ? 105 : 92 + (idx % 2) * 16),
    shield: 0,
    burnTurns: 0,
    poisonTurns: 0,
    chillTurns: 0,
    turnsTaken: 0,
    weakened: false,
    intent: turn % e.heavyEvery === 0 ? "heavy" : "attack",
  }));
}

function buildActors(state, battle) {
  const stats = getHeroStats(state);
  const troop = TROOPS[state.activeTroop] ?? TROOPS.guard;
  const actors = [{ uid: "hero", kind: "hero", spd: stats.spd, atb: 0 }];
  if ((battle.frontHp ?? 0) > 0) {
    actors.push({ uid: "front", kind: "front", spd: troop.spd ?? 90, atb: 0 });
  }
  const sylphId = state.sylphs?.active;
  if (sylphId && SYLPHS[sylphId]) {
    actors.push({ uid: "sylph", kind: "sylph", spd: Math.round(stats.spd * 0.68), atb: 0 });
  }
  (battle.enemies || []).forEach((e, idx) => {
    if (e.hp > 0) {
      actors.push({ uid: e.uid, kind: "enemy", spd: e.spd ?? (e.isBoss ? 105 : 92 + (idx % 2) * 16), atb: 0 });
    }
  });
  return actors;
}

function isActorAlive(actor, battle) {
  if (actor.kind === "hero") return battle.heroHp > 0;
  if (actor.kind === "front") return battle.frontHp > 0;
  if (actor.kind === "sylph") return battle.heroHp > 0;
  return battle.enemies.some((e) => e.uid === actor.uid && e.hp > 0);
}

const KIND_PRIORITY = { hero: 4, front: 3, enemy: 2, sylph: 1 };

function stepNextActor(actors, battle) {
  const list = (actors || []).filter((a) => isActorAlive(a, battle)).map((a) => ({ ...a }));
  if (!list.length) return { nextActors: [], activeUid: null };

  const ticks = Math.max(0, Math.min(...list.map((a) => Math.ceil(Math.max(0, 1000 - a.atb) / Math.max(1, a.spd)))));
  for (const a of list) a.atb += a.spd * ticks;

  list.sort((a, b) => {
    if (b.atb !== a.atb) return b.atb - a.atb;
    if (b.spd !== a.spd) return b.spd - a.spd;
    return (KIND_PRIORITY[b.kind] ?? 0) - (KIND_PRIORITY[a.kind] ?? 0);
  });
  const picked = list[0];
  picked.atb -= 1000;
  return { nextActors: list, activeUid: picked.uid };
}

export function ensureBattleActors(state, battle) {
  if (!battle || battle.status !== "active") return battle;
  let actors = Array.isArray(battle.actors) && battle.actors.length > 0 ? battle.actors.map((a) => ({ ...a })) : buildActors(state, battle);
  let activeUid = battle.activeUid;
  const activeValid = activeUid && actors.some((a) => a.uid === activeUid && isActorAlive(a, battle));
  if (!activeValid) {
    const stepped = stepNextActor(actors, battle);
    actors = stepped.nextActors;
    activeUid = stepped.activeUid;
  }
  return { ...battle, actors, activeUid, heroActions: battle.heroActions ?? 0 };
}

export function previewTurnOrder(state, battle, count = 7) {
  if (!battle || battle.status !== "active") return [];
  const ensured = ensureBattleActors(state, battle);
  const troop = TROOPS[state.activeTroop] ?? TROOPS.guard;
  const activeSylph = state.sylphs?.active ? SYLPHS[state.sylphs.active] : null;
  const cls = CLASSES[state.classId];

  const describe = (uid) => {
    if (uid === "hero") return { uid: "hero", kind: "hero", name: state.heroName, icon: cls.skills[0]?.icon || "⚔", avatar: `./assets/hero-${state.classId}.jpg`, isEnemy: false };
    if (uid === "front") return { uid: "front", kind: "front", name: troop.name, icon: "🛡", avatar: troop.portrait, isEnemy: false };
    if (uid === "sylph") return { uid: "sylph", kind: "sylph", name: activeSylph?.name || "Peri", icon: activeSylph?.icon || "🌟", avatar: null, isEnemy: false };
    const e = ensured.enemies.find((x) => x.uid === uid);
    return { uid, kind: "enemy", name: e?.name || "Düşman", icon: e?.isBoss ? "👑" : "💀", avatar: e?.sprite || null, isEnemy: true, isBoss: Boolean(e?.isBoss), intent: e?.intent || "attack" };
  };

  const out = [];
  if (ensured.activeUid) out.push(describe(ensured.activeUid));
  let simActors = ensured.actors.map((a) => ({ ...a }));
  while (out.length < count && simActors.length > 0) {
    const step = stepNextActor(simActors, ensured);
    if (!step.activeUid) break;
    simActors = step.nextActors;
    out.push(describe(step.activeUid));
  }
  return out;
}

function baseBattle(state, extra) {
  const stats = getHeroStats(state);
  const frontHp = Math.round(stats.frontHp * (1 + (extra.preparation?.frontHpPct ?? 0) / 100));
  const enemies = (extra.enemies || []).map((e, idx) => ({
    shield: 0,
    burnTurns: 0,
    poisonTurns: 0,
    chillTurns: 0,
    turnsTaken: 0,
    spd: e.spd ?? (e.isBoss ? 105 : 92 + (idx % 2) * 16),
    ...e,
    maxHp: e.maxHp ?? e.hp,
  }));
  const raw = {
    turn: 1,
    heroActions: 0,
    heroHp: stats.hp,
    heroMaxHp: stats.hp,
    frontHp,
    frontMaxHp: frontHp,
    rage: Math.min(100, stats.startRage + (extra.preparation?.rage ?? 0)),
    maxRage: 100,
    shieldTurns: 0,
    critBuffTurns: 0,
    heroBurnTurns: 0,
    heroPoisonTurns: 0,
    cooldowns: {},
    runeCooldowns: {},
    status: "active",
    rewards: null,
    totalDamageDealt: 0,
    ...extra,
    enemies,
  };
  return ensureBattleActors(state, raw);
}

export function getCampaignPreparation(state, dungeonId) {
  switch (dungeonId) {
    case "d2":
      return {
        active: (state.gear.enhances[state.gear.equipped.weapon] ?? 0) >= 1,
        modal: "forge", requirement: "Demircide kuşandığın silahı +1 yap.",
        effect: "Savaşa +8 Öfke ile başla.", rage: 8,
      };
    case "d4":
      return {
        active: state.buildings.barracks >= 2 && state.troopCount >= 5,
        modal: "barracks", requirement: "Kışlayı seviye 2 yapıp 5 asker topla.",
        effect: "Ön hattın savaşa %15 daha fazla canla girer.", frontHpPct: 15,
      };
    case "d6":
      return {
        active: state.buildings.academy >= 2 && state.academy.fury >= 1,
        modal: "academy", requirement: "Akademiyi seviye 2 yapıp Öfke Akışı araştır.",
        effect: "Savaşa +15 Öfke ile başla.", rage: 15,
      };
    default:
      return null;
  }
}

export function createDungeonBattle(state, dungeonId) {
  const d = DUNGEONS.find((x) => x.id === dungeonId);
  if (!d || !dungeonUnlocked(state, dungeonId)) return null;
  const preparation = getCampaignPreparation(state, dungeonId);
  return baseBattle(state, {
    mode: "dungeon",
    dungeonId: d.id,
    masteryRun: Object.hasOwn(BOSS_MASTERIES, d.id) ? { responses: [], potions: 0 } : null,
    title: d.name,
    region: d.region,
    arenaTint: d.arenaTint,
    arenaBg: d.arenaBg || "./assets/spillway.webp",
    waveIndex: 0,
    totalWaves: d.waves.length,
    enemies: prepareWaveEnemies(d.waves[0], 1),
    preparation: preparation?.active ? preparation : null,
    log: [`${d.name} — Dalga 1/${d.waves.length} başladı!`,
      ...(preparation?.active ? [`Sefer hazırlığı · ${preparation.effect}`] : [])],
  });
}

function getBattleEnemyMaxHp(state, battle, index, hp) {
  if (battle.mode === "labyrinth") {
    const floor = battle.floor ?? 1;
    const baseHp = floor % 5 === 0 ? [280, 580] : [240, 270];
    return Math.round(baseHp[index] * Math.pow(1.16, floor - 1)) || hp;
  }
  if (battle.mode === "expedition" && state.expedition) {
    const bossRoom = battle.expNodeIdx === 4;
    const baseHp = bossRoom ? [250, 520] : [210, 250];
    const scale = Math.pow(1.22, state.expedition.tier - 1) * (bossRoom ? 1.25 : 1);
    return Math.round(baseHp[index] * scale) || hp;
  }
  return hp;
}

export function getLabyrinthEncounter(floor) {
  const section = Math.floor((floor - 1) / 5);
  const position = (floor - 1) % 5;
  if (position !== 4) return LABYRINTH_ENCOUNTERS[(position + section) % LABYRINTH_ENCOUNTERS.length];
  const boss = LABYRINTH_BOSSES[section % LABYRINTH_BOSSES.length];
  return {
    name: boss.name,
    tip: BOSS_MECHANICS[boss.mechanic].preview,
    boss: true,
    enemies: [
      { id: "lab_sentinel", name: "Labirent Muhafızı", sprite: "./assets/sprite-guard.webp", hp: 270, atk: 46, def: 12, heavyEvery: 3 },
      { ...boss, name: `BOSS: ${boss.name}`, hp: 590, atk: 62, def: 18, spd: 105, heavyEvery: 2, isBoss: true },
    ],
  };
}

export function createLabyrinthBattle(state) {
  const floor = state.labyrinthFloor ?? 1;
  if (floor > MAX_LABYRINTH_FLOOR) return null;
  const encounter = getLabyrinthEncounter(floor);
  const scale = Math.pow(1.16, floor - 1);
  const enemies = encounter.enemies.map((enemy) => ({
    ...enemy,
    uid: enemy.id,
    hp: Math.round(enemy.hp * scale),
    atk: Math.round(enemy.atk * scale),
    def: Math.round(enemy.def * scale),
    shield: Math.round(enemy.hp * scale * (enemy.shieldPct ?? 0) / 100),
    intent: "attack",
  }));
  return baseBattle(state, {
    mode: "labyrinth",
    floor,
    title: `Kat ${floor} — ${encounter.name}`,
    region: encounter.boss ? "BOSS KATI" : "Yeraltı Labirenti",
    arenaTint: "rgba(28, 12, 48, 0.42)",
    arenaBg: encounter.boss ? "./assets/arena-boss.jpg" : "./assets/bld-academy.jpg",
    waveIndex: 0,
    totalWaves: 1,
    enemies,
    log: [`Kat ${floor} · ${encounter.name}`, encounter.tip],
  });
}

export function craftLabyrinthGear(state, itemId) {
  const seals = LABYRINTH_REWARDS[itemId];
  if (!Object.hasOwn(LABYRINTH_REWARDS, itemId) || state.battle
    || state.buildings.forge < LABYRINTH_FORGE_LEVEL || state.gear.owned.includes(itemId)
    || !canAfford(state, { labyrinthSeals: seals })) return null;
  return addGearToInventory(pay(state, { labyrinthSeals: seals }), itemId);
}

export function createWorldBossBattle(state) {
  if ((state.daily?.worldBoss ?? 0) >= 3) return null;
  return baseBattle(state, {
    mode: "worldboss",
    maxTurns: 5,
    title: "Dünya Boss'u: Kıyamet Titanı",
    region: "5 Tur Hasar Yarışı",
    arenaTint: "rgba(62, 14, 14, 0.42)",
    arenaBg: "./assets/arena-boss.jpg", arenaFallback: "./assets/spillway.webp",
    waveIndex: 0,
    totalWaves: 1,
    enemies: [
      {
        uid: "wb_titan", name: "DÜNYA BOSS: Kıyamet Titanı", sprite: "./assets/sprite-clayshell.webp",
        hp: 999999, maxHp: 999999, atk: 95 + state.level * 12, def: 28,
        heavyEvery: 2, isBoss: true, weakened: false, intent: "attack",
      },
    ],
    log: ["Dünya Boss'u savaşı! 5 tur boyunca verebildiğin en yüksek hasarı ver!"],
  });
}

export function createArenaBattle(state, rivalId) {
  const r = ARENA_RIVALS.find((x) => x.id === rivalId);
  if (!r || !isFeatureUnlocked(state, "arena") || getArenaBlockReason(state, r)) return null;
  const rivalCls = CLASSES[r.classId];
  return baseBattle(state, {
    mode: "arena",
    rivalId: r.id,
    title: `Arena Düellosu — Sıra #${r.rank}`,
    region: "Kişisel Arena",
    arenaTint: "rgba(44, 22, 12, 0.25)",
    arenaBg: "./assets/arena-boss.jpg", arenaFallback: "./assets/spillway.webp",
    waveIndex: 0,
    totalWaves: 1,
    enemies: [
      {
        uid: "rival_guard", name: `${r.name} Muhafızı`, sprite: "./assets/sprite-guard.webp",
        hp: Math.round(r.hp * 0.45), maxHp: Math.round(r.hp * 0.45), atk: Math.round(r.atk * 0.55), def: Math.round(r.def * 0.6),
        heavyEvery: 3, weakened: false, intent: "attack",
      },
      {
        uid: "rival_hero", name: `${r.name} (${rivalCls.name})`, sprite: rivalCls.sprite,
        hp: r.hp, maxHp: r.hp, atk: r.atk, def: r.def,
        heavyEvery: 2, isBoss: true, weakened: false, intent: "attack",
      },
    ],
    log: [`Arena'da ${r.name} ile karşılaştın!`],
  });
}

export function getArenaBlockReason(state, rival, power = getHeroStats(state).power) {
  if (state.arenaRank < rival.rank && !state.arenaDefeated.includes(rival.id)) return "Sıralaman daha yüksek";
  const requiredPower = Math.ceil(rival.power * 0.85);
  if (power < requiredPower) return `En az ${requiredPower.toLocaleString("tr-TR")} SG gerekli`;
  return "";
}

export function getArenaMilestoneRewards(state, rank = state.arenaRank) {
  const claimed = new Set([...(state.arenaRewardsClaimed ?? []), ...(state.arenaDefeated ?? [])]);
  const rivals = ARENA_RIVALS.filter((rival) => rival.rank >= rank && !claimed.has(rival.id));
  const reward = {};
  for (const rival of rivals) {
    for (const key of ["gold", "daru", "diamonds"]) reward[key] = (reward[key] ?? 0) + (rival.reward[key] ?? 0);
    if (rival.reward.gear && !state.gear.owned.includes(rival.reward.gear)) reward.gear = rival.reward.gear;
  }
  return { rivals, reward };
}

export function claimArenaMilestoneRewards(state) {
  if (state.battle || !isFeatureUnlocked(state, "arena")) return null;
  const { rivals, reward } = getArenaMilestoneRewards(state);
  if (!rivals.length) return null;
  const next = applyRewardBundle(state, reward);
  next.arenaRewardsClaimed = [...(state.arenaRewardsClaimed ?? []), ...rivals.map((rival) => rival.id)];
  return reward.gear ? addGearToInventory(next, reward.gear) : next;
}

function calcDamage(atk, def, mult, critChance, qteMult = 1, critDmgPct = 170, elementBonus = 1.0) {
  const variance = 0.93 + Math.random() * 0.14;
  const raw = Math.max(12, atk * mult - def * 0.55) * variance * qteMult * elementBonus;
  const isCrit = Math.random() * 100 < critChance;
  const amount = Math.max(8, Math.round(isCrit ? raw * (critDmgPct / 100) : raw));
  return { amount, isCrit, elementBonus };
}

function applyEnemyDamage(enemy, rawAmount, shieldMultiplier = 1) {
  let remaining = rawAmount;
  if ((enemy.shield ?? 0) > 0) {
    const absorbed = Math.min(enemy.shield, rawAmount * shieldMultiplier);
    enemy.shield -= absorbed;
    remaining -= Math.ceil(absorbed / shieldMultiplier);
  }
  enemy.hp = Math.max(0, enemy.hp - remaining);
}

function bossMove(enemy) {
  return enemy.activeMove ?? enemy.mechanic;
}

export function getBossCue(battle) {
  if (battle?.status !== "active") return null;
  const enemy = battle.enemies.find((e) => e.hp > 0 && e.bossCharge != null && BOSS_MECHANICS[bossMove(e)]);
  if (!enemy) return null;
  const move = bossMove(enemy);
  return { enemy, move, mechanic: BOSS_MECHANICS[move], guarded: battle.bossGuardUid === enemy.uid };
}

export function canInterruptBoss(battle, skill, enemy) {
  if (!enemy || enemy.bossCharge == null || !BOSS_MECHANICS[bossMove(enemy)]?.interruptible) return false;
  return skill.effect === "chill"
    || (skill.effect === "execute" && (battle.critBuffTurns > 0 || enemy.hp <= enemy.maxHp * 0.45));
}

function recordTactic(battle, events, target, label, detail) {
  battle.lastTactic = { label, detail };
  battle.log.push(`${label} · ${detail}`);
  events.push({ type: "buff", target, label });
}

function trackMasteryResponse(battle, response) {
  const run = battle.masteryRun;
  if (run && !run.responses.includes(response)) {
    battle.masteryRun = { ...run, responses: [...run.responses, response] };
  }
}

export function getBossMasteryProgress(state, battle) {
  const id = battle?.mode === "dungeon" ? battle.dungeonId : null;
  const challenge = BOSS_MASTERIES[id];
  if (!challenge) return null;
  const run = battle.masteryRun;
  const total = challenge.noPotions ? 1 : challenge.responses.length;
  const count = !run ? 0 : challenge.noPotions ? Number(run.potions === 0)
    : challenge.responses.filter((options) => options.some((response) => run.responses.includes(response))).length;
  const earned = (state.bossMasteries ?? []).includes(id);
  return { id, challenge, tracked: Boolean(run), done: count === total, count, total, earned };
}

function stopBossCharge(battle, enemy, events, label) {
  trackMasteryResponse(battle, `stop:${bossMove(enemy)}`);
  enemy.bossCharge = null;
  enemy.activeMove = null;
  enemy.sealHp = 0;
  enemy.intent = "attack";
  enemy.exposed = enemy.hp > 0;
  enemy.exposedAt = battle.heroActions;
  if (battle.bossGuardUid === enemy.uid) {
    battle.bossGuardUid = null;
    if (!battle.shieldTurns) battle.counterReady = false;
  }
  const detail = enemy.exposed ? "Boss’a sıradaki kahraman vuruşu %30 daha fazla hasar verir."
    : "Boss hazırlık sırasında devrildi.";
  recordTactic(battle, events, enemy.uid, label, detail);
}

function checkBrokenShell(battle, events) {
  const enemy = battle.enemies.find((e) => e.bossCharge != null && BOSS_MECHANICS[bossMove(e)]?.shieldPct && !e.shield);
  if (enemy) stopBossCharge(battle, enemy, events, "Kabuk kırıldı");
}

function startBossCharge(battle, enemy, events) {
  const move = enemy.mechanic === "throne" && enemy.hp > enemy.maxHp / 2 ? "ember" : enemy.mechanic;
  const mechanic = BOSS_MECHANICS[move];
  enemy.activeMove = move;
  enemy.bossCharge = battle.heroActions;
  enemy.exposed = false;
  enemy.intent = "preparing";
  if (mechanic.shieldPct) enemy.shield = Math.round(enemy.maxHp * mechanic.shieldPct);
  if (mechanic.sealPct) enemy.sealHp = Math.round(enemy.maxHp * mechanic.sealPct);
  battle.lastTactic = null;
  battle.log.push(`${enemy.name} ${mechanic.name} hazırlıyor!`);
  events.push({ type: "buff", target: enemy.uid, label: `${mechanic.icon} HAZIRLIK`, vfx: "shield" });
}

function damageHero(battle, incoming, source) {
  const amount = Math.min(battle.heroHp, incoming);
  battle.heroHp -= amount;
  if (amount > 0) battle.lastHeroDamage = { ...source, amount };
  return amount;
}

function damageFront(battle, incoming) {
  const amount = Math.min(battle.frontHp, incoming);
  battle.frontHp -= amount;
  if (amount > 0 && !battle.frontHp) battle.frontFellAt = battle.waveIndex + 1;
  return amount;
}

function knightCounter(battle, enemy, stats, events) {
  const damage = Math.round(stats.atk * 0.7 * (stats.classSet?.counterMultiplier ?? 1));
  applyEnemyDamage(enemy, damage);
  battle.totalDamageDealt += damage;
  battle.counterReady = false;
  events.push({ type: "hit", source: "hero", target: enemy.uid, amount: damage, vfx: "slash", counter: true });
  battle.log.push(`Kalkan Karşılığı → ${enemy.name}: ${damage}`);
}

function releaseBossCharge(battle, enemy, stats, events) {
  const move = bossMove(enemy);
  const mechanic = BOSS_MECHANICS[move];
  const guarded = battle.bossGuardUid === enemy.uid;
  const counter = guarded && battle.counterReady;
  const mitigation = guarded ? 0.30 : battle.shieldTurns > 0 ? 0.55 : 1;
  const weakened = enemy.weakened ? 0.65 : 1;
  const strike = Math.max(1, Math.round(calcDamage(enemy.atk, stats.def * 0.7, mechanic.power, 0).amount * mitigation * weakened));
  const frontHit = mechanic.target === "hero" ? 0 : damageFront(battle, mechanic.target === "party" ? Math.round(strike * 0.8) : strike);
  const heroHit = damageHero(battle, mechanic.target === "front" ? strike - frontHit : strike, {
    name: mechanic.name, kind: move, guarded,
  });
  if (mechanic.burn && !guarded && battle.heroHp > 0) {
    battle.heroBurnTurns = 2;
    battle.log.push("Kor Yağmuru kahramanı yaktı.");
  }

  if (frontHit) events.push({ type: "enemy_hit", attackerUid: enemy.uid, target: "front", amount: frontHit, isHeavy: true, bossMove: move });
  if (heroHit) events.push({ type: "enemy_hit", attackerUid: enemy.uid, target: "hero", amount: heroHit, isHeavy: true, bossMove: move });
  battle.log.push(`${mechanic.name}: ${heroHit} kahraman, ${frontHit} ön hat hasarı.`);
  const riposte = counter && battle.heroHp > 0;
  if (guarded) {
    trackMasteryResponse(battle, `guard:${move}`);
    const detail = riposte ? "Hasar %70 azaldı. Şövalye Kalkan Karşılığı ile vurdu."
      : mechanic.burn ? "Savunma hasarı %70 azalttı ve yanığı engelledi."
        : "Savunma, özel saldırının hasarını %70 azalttı.";
    recordTactic(battle, events, "hero", "Darbe karşılandı", detail);
  }
  if (riposte) knightCounter(battle, enemy, stats, events);

  battle.bossGuardUid = null;
  enemy.bossCharge = null;
  enemy.activeMove = null;
  enemy.shield = 0;
  enemy.sealHp = 0;
  enemy.weakened = false;
  enemy.intent = "attack";
  enemy.turnsTaken += 1;
}

export function getBattleDefeatAdvice(state, battle) {
  const hit = battle.lastHeroDamage;
  const cause = hit ? `Son darbe · ${hit.name}, ${hit.amount} can götürdü.` : "Kahramanın savaşta düştü.";
  const front = battle.frontFellAt
    ? `Ön hattın ${battle.totalWaves > 1 ? `${battle.frontFellAt}. dalgada` : "savaş sırasında"} düştü.` : "";
  const mechanic = BOSS_MECHANICS[hit?.kind];
  if (mechanic) {
    const tip = hit.guarded
      ? "Bu kez savunma yetmedi. Dalga gelmeden can iksirini kullan veya hazırlığı kes."
      : mechanic.classHints?.[state.classId] ?? mechanic.hint;
    return { cause, front, tip };
  }
  if (hit?.kind === "burn" || hit?.kind === "poison") {
    const tip = state.classId === "mage"
      ? "Işık Yenilemesi yanık ve zehri temizler. Canın azaldığında bu beceri için 35 Öfke ayır."
      : "Kahraman hamlesinden sonra yanık ve zehir işler. Canın düşükken hamleden önce iksir kullan.";
    return { cause, front, tip };
  }
  const tip = front
    ? state.troopCount < getTroopCapacity(state)
      ? "Kışla’dan bir asker daha almayı veya en hızlı düşmanı önce indirmeyi dene."
      : "En hızlı düşmanı önce indirerek ön hattının daha az darbe almasını sağla."
    : "Canın azaldığında sıran geçmeden iksir kullan. Düşman sırasını üstteki çizelgeden izle.";
  return { cause, front, tip };
}

function recordBattleKills(state, previous, next) {
  for (const enemy of next.enemies) {
    if (enemy.hp > 0 || !previous.enemies.some((e) => e.uid === enemy.uid && e.hp > 0)) continue;
    const id = next.mode === "dungeon" ? getDungeonEnemyKey(next.dungeonId, enemy.id)
      : `${next.mode}:${next.rivalId ?? next.floor ?? next.mineId ?? next.gwId ?? ""}:${enemy.uid}`;
    state = recordEnemyKill(state, id, enemy.name, enemy.element, enemy.isBoss);
  }
  return state;
}

function handleWaveOrVictory(state, previous, next, events) {
  checkBrokenShell(next, events);
  state = recordBattleKills(state, previous, next);
  // Yenilgi, dalga/ Tur bitişinden önce değerlendirilir (dünya boss'u dahil).
  if (next.heroHp <= 0) {
    if (next.mode === "worldboss") {
      // Ölüm halinde tam ödül yok: yarı hasar ödülü + "lost" durumu.
      return { ...finalizeVictory(state, { ...next, status: "lost" }, true), events };
    }
    next.status = "lost";
    next.activeUid = null;
    next.log.push("Kahraman düştü.");
    return { state: { ...state, battle: next }, events };
  }

  if (next.enemies.every((e) => e.hp <= 0)) {
    if (next.mode === "dungeon" && next.waveIndex + 1 < next.totalWaves) {
      const d = DUNGEONS.find((x) => x.id === next.dungeonId);
      next.waveIndex += 1;
      next.turn = 1;
      next.enemies = prepareWaveEnemies(d.waves[next.waveIndex], 1);
      next.bossGuardUid = null;
      next.lastTactic = null;
      next.rage = Math.min(next.maxRage, next.rage + 15);
      next.actors = buildActors(state, next);
      const stepped = stepNextActor(next.actors, next);
      next.actors = stepped.nextActors;
      next.activeUid = stepped.activeUid;
      next.log.push(`Dalga temizlendi! Dalga ${next.waveIndex + 1}/${next.totalWaves} başlıyor!`);
      return { state: { ...state, battle: next }, events, waveTransition: true };
    }
    return { ...finalizeVictory(state, next), events };
  }

  if (next.mode === "worldboss" && (next.heroActions ?? 0) >= next.maxTurns) {
    return { ...finalizeVictory(state, next), events };
  }

  const stepped = stepNextActor(next.actors, next);
  next.actors = stepped.nextActors;
  next.activeUid = stepped.activeUid;
  next.turn += 1;
  return { state: { ...state, battle: next }, events };
}

export function resolveHeroTurn(state, battle, skillId, targetUid, qteGrade = "none") {
  const cur = ensureBattleActors(state, battle);
  const cls = CLASSES[state.classId];
  const skill = skillId === BOSS_GUARD.id ? BOSS_GUARD : cls.skills.find((s) => s.id === skillId);
  if (!skill || cur?.status !== "active" || cur.activeUid !== "hero") return null;
  const cue = getBossCue(cur);
  if (skill.effect === "boss_guard" && (!cue || cue.guarded)) return null;
  if (cur.rage < skill.cost || (cur.cooldowns[skill.id] ?? 0) > 0) return null;

  const baseStats = getHeroStats(state);
  const expMult = cur.expBuffPct ? 1 + cur.expBuffPct / 100 : 1;
  const stats = { ...baseStats, atk: Math.round(baseStats.atk * expMult) };
  const skLvl = getSkillLevel(state, skill.id);
  const effMult = skill.mult + (skLvl - 1) * (skill.perLvl ?? 0.08);
  const QTE_MULT = { perfect: 1.50, great: 1.30, good: 1.15, fair: 1.05, miss: 1.00, none: 1.00 };
  const QTE_RAGE = { perfect: 15, great: 8, good: 5, fair: 0, miss: -5, none: 0 };
  const qteMult = QTE_MULT[qteGrade] ?? 1.0;
  const qteRageBonus = QTE_RAGE[qteGrade] ?? 0;

  const next = {
    ...cur,
    heroActions: (cur.heroActions ?? 0) + 1,
    shieldTurns: Math.max(0, (cur.shieldTurns ?? 0) - 1),
    counterReady: Boolean(cur.counterReady && (cur.bossGuardUid || cur.shieldTurns > 1)),
    critBuffTurns: Math.max(0, (cur.critBuffTurns ?? 0) - 1),
    runeCooldowns: Object.fromEntries(
      Object.entries(cur.runeCooldowns ?? {}).filter(([, v]) => v > 1).map(([k, v]) => [k, v - 1]),
    ),
    cooldowns: Object.fromEntries(
      Object.entries(cur.cooldowns).filter(([, v]) => v > 1).map(([k, v]) => [k, v - 1]),
    ),
    actors: (cur.actors ?? []).map((a) => ({ ...a })),
    enemies: cur.enemies.map((e) => ({ ...e })),
    log: [...cur.log],
  };
  if (skill.cooldown > 0) next.cooldowns[skill.id] = skill.cooldown;
  const extraRage = skill.cost === 0 ? (stats.bonusRageGain ?? 0) : 0;
  next.rage = Math.max(0, Math.min(next.maxRage, next.rage - skill.cost + (skill.rageGain ?? 0) + extraRage + qteRageBonus));

  const events = [];
  const living = next.enemies.filter((e) => e.hp > 0);
  const critChance = stats.crit + (cur.critBuffTurns > 0 ? 40 : 0);

  if (skill.target === "self") {
    if (skill.effect === "boss_guard") {
      next.bossGuardUid = cue.enemy.uid;
      next.counterReady = state.classId === "knight";
      recordTactic(next, events, "hero", "Savunma hazır", `${cue.mechanic.name} hasarı %70 azalacak.`);
    } else if (skill.effect === "shield_heal") {
      next.shieldTurns = 2;
      next.counterReady = true;
      if (cue) next.bossGuardUid = cue.enemy.uid;
      const healAmt = Math.round(next.heroMaxHp * effMult);
      next.heroHp = Math.min(next.heroMaxHp, next.heroHp + healAmt);
      events.push({ type: "heal", target: "hero", amount: healAmt, vfx: "shield" });
      next.log.push(`${skill.name} Sv.${skLvl}: Zırh aktif ve +${healAmt} Can.`);
    } else if (skill.effect === "big_heal") {
      const hHeal = Math.round(next.heroMaxHp * effMult);
      const fHeal = next.frontHp > 0 ? Math.round(next.frontMaxHp * effMult) : 0;
      next.heroHp = Math.min(next.heroMaxHp, next.heroHp + hHeal);
      next.frontHp = Math.min(next.frontMaxHp, next.frontHp + fHeal);
      next.heroBurnTurns = 0;
      next.heroPoisonTurns = 0;
      events.push({ type: "heal", target: "hero", amount: hHeal, vfx: "heal" });
      if (fHeal > 0) events.push({ type: "heal", target: "front", amount: fHeal, vfx: "heal" });
      next.log.push(`${skill.name} Sv.${skLvl}: +${hHeal} Can yenilendi ve etkiler temizlendi.`);
    } else if (skill.effect === "crit_buff") {
      next.critBuffTurns = 2;
      next.rage = Math.min(next.maxRage, next.rage + 20);
      events.push({ type: "buff", target: "hero", label: "+%40 KRİTİK", vfx: "shield" });
      next.log.push(`${skill.name}: 2 tur +%40 Kritik ve +20 Öfke!`);
    }
  } else {
    const targets = skill.target === "all" ? living : [living.find((e) => e.uid === targetUid) ?? living[0]].filter(Boolean);
    for (const enemy of targets) {
      let mult = effMult;
      const executing = skill.effect === "execute" && enemy.hp <= enemy.maxHp * 0.45;
      const interrupts = canInterruptBoss(cur, skill, enemy);
      const move = bossMove(enemy);
      const exploitsOpening = enemy.exposed && !enemy.shield;
      if (executing) mult *= 1.35;
      if (exploitsOpening) {
        mult *= 1.30;
        enemy.exposed = false;
      }
      if (enemy.isBoss && stats.bossDmgPct > 0) mult *= (1 + stats.bossDmgPct / 100);
      // Element advantage calculation
      const heroElement = CLASSES[state.classId]?.element;
      const enemyElement = enemy.element;
      let elementBonus = ELEMENT_BONUS.neutral;
      if (heroElement && enemyElement) {
        const e = ELEMENTS[heroElement];
        if (e && e.strong === enemyElement) elementBonus = ELEMENT_BONUS.strong;
        else if (e && e.weak === enemyElement) elementBonus = ELEMENT_BONUS.weak;
      }
      const { amount, isCrit, elementBonus: elemBonus } = calcDamage(stats.atk, enemy.def, mult, critChance, qteMult, stats.critDmgPct, elementBonus);
      if (elemBonus > 1) next.log.push(`${skill.name} → ${enemy.name}: Element avantajı! (${elemBonus.toFixed(1)}x)`);
      else if (elemBonus < 1) next.log.push(`${skill.name} → ${enemy.name}: Element dezavantajı! (${elemBonus.toFixed(1)}x)`);
      const breaksShell = enemy.bossCharge != null && BOSS_MECHANICS[move]?.shieldPct && skill.shieldBreaker;
      applyEnemyDamage(enemy, amount, breaksShell ? 2 : 1);
      next.totalDamageDealt += amount;
      if (stats.lifesteal > 0 && next.heroHp > 0 && next.heroHp < next.heroMaxHp) {
        const lsHeal = Math.max(4, Math.round(amount * (stats.lifesteal / 100)));
        next.heroHp = Math.min(next.heroMaxHp, next.heroHp + lsHeal);
        events.push({ type: "heal", target: "hero", amount: lsHeal, vfx: "heal" });
      }
      if ((skill.effect === "weaken" || skill.effect === "chill") && enemy.hp > 0) {
        enemy.weakened = true;
        if (skill.effect === "chill") {
          if (!enemy.mechanic && enemy.intent === "heavy") enemy.intent = "attack";
          const act = next.actors.find((a) => a.uid === enemy.uid);
          if (act) act.atb = Math.max(0, act.atb - 340);
        }
      }
      if (skill.effect === "burn" && enemy.hp > 0) enemy.burnTurns = 2;
      if (skill.effect === "poison" && enemy.hp > 0) enemy.poisonTurns = 2;
      events.push({ type: "hit", source: "hero", target: enemy.uid, amount, isCrit, vfx: skill.vfx, isUlti: Boolean(skill.isUlti) });
      next.log.push(`${skill.name} → ${enemy.name}: ${amount}${isCrit ? " (KRİTİK!)" : ""}`);
      if (interrupts) {
        stopBossCharge(next, enemy, events, `${BOSS_MECHANICS[move].name} kesildi`);
        const rage = stats.classSet?.interruptRage ?? 0;
        if (rage) {
          next.rage = Math.min(next.maxRage, next.rage + rage);
          next.log.push(`${stats.classSet.name} · +${rage} Öfke.`);
        }
      }
      if (enemy.sealHp > 0) {
        enemy.sealHp = Math.max(0, enemy.sealHp - amount);
        if (!enemy.sealHp) stopBossCharge(next, enemy, events, "Tutulma Mührü kırıldı");
      }
      if (executing && enemy.hp === 0) {
        const rage = 18 + (stats.classSet?.executeRage ?? 0);
        next.rage = Math.min(next.maxRage, next.rage + rage);
        events.push({ type: "buff", target: "hero", label: `İNFAZ · +${rage} ÖFKE` });
        next.log.push(`İnfaz başarılı · +${rage} Öfke.`);
      }
    }
  }

  if (stats.petBonus.hpRegen && next.heroHp < next.heroMaxHp) {
    const amount = Math.min(next.heroMaxHp - next.heroHp, Math.round(next.heroMaxHp * stats.petBonus.hpRegen / 100));
    next.heroHp += amount;
    events.push({ type: "heal", target: "hero", amount, vfx: "heal" });
  }

  // Hero DoT ticks after hero's turn
  if (next.heroHp > 0 && (next.heroBurnTurns ?? 0) > 0) {
    const bDmg = Math.max(8, Math.round(next.heroMaxHp * 0.04));
    const amount = damageHero(next, bDmg, { name: "Yanık", kind: "burn" });
    next.heroBurnTurns -= 1;
    events.push({ type: "enemy_hit", source: "dot", target: "hero", amount, label: "🔥 YANIK", vfx: "burn" });
  }
  if (next.heroHp > 0 && (next.heroPoisonTurns ?? 0) > 0) {
    const pDmg = Math.max(8, Math.round(next.heroMaxHp * 0.035));
    const amount = damageHero(next, pDmg, { name: "Zehir", kind: "poison" });
    next.heroPoisonTurns -= 1;
    events.push({ type: "enemy_hit", source: "dot", target: "hero", amount, label: "☠ ZEHİR", vfx: "poison" });
  }

  return handleWaveOrVictory(state, cur, next, events);
}

export function resolveUnitTurn(state, battle, targetUid = null) {
  const cur = ensureBattleActors(state, battle);
  if (!cur || cur.status !== "active" || !cur.activeUid || cur.activeUid === "hero") return null;

  const baseStats = getHeroStats(state);
  const expMult = cur.expBuffPct ? 1 + cur.expBuffPct / 100 : 1;
  const stats = { ...baseStats, atk: Math.round(baseStats.atk * expMult) };
  const troop = TROOPS[state.activeTroop] ?? TROOPS.guard;

  const next = {
    ...cur,
    actors: (cur.actors ?? []).map((a) => ({ ...a })),
    enemies: cur.enemies.map((e) => ({ ...e })),
    log: [...cur.log],
  };
  const events = [];
  const actorUid = cur.activeUid;

  if (actorUid === "front") {
    if (next.frontHp > 0) {
      if (troop.id === "priest") {
        const healAmt = Math.round(next.heroMaxHp * 0.07);
        next.heroHp = Math.min(next.heroMaxHp, next.heroHp + healAmt);
        events.push({ type: "heal", source: "front", target: "hero", amount: healAmt, vfx: "heal" });
        next.log.push(`✨ ${troop.name}: +${healAmt} Can iyileştirdi!`);
        if ((next.heroBurnTurns ?? 0) > 0 || (next.heroPoisonTurns ?? 0) > 0) {
          next.heroBurnTurns = 0;
          next.heroPoisonTurns = 0;
          events.push({ type: "buff", source: "front", target: "hero", label: "✨ ARINDI!", vfx: "heal" });
        }
      }
      const stillLiving = next.enemies.filter((e) => e.hp > 0);
      if (stillLiving.length > 0) {
        const tTarget = stillLiving.find((e) => e.uid === targetUid) ?? stillLiving[0];
        const aliveRatio = Math.max(0.35, next.frontHp / Math.max(1, next.frontMaxHp));
        const knightBonus = troop.id === "knight" && tTarget.hp > tTarget.maxHp * 0.5 ? 1.35 : 1.0;
        const effDef = troop.id === "ranger" ? tTarget.def * 0.3 : tTarget.def * 0.5;
        const { amount, isCrit } = calcDamage(stats.frontAtk * aliveRatio, effDef, knightBonus, troop.id === "ranger" ? 32 : 8, 1);
        applyEnemyDamage(tTarget, amount);
        next.totalDamageDealt += amount;
        events.push({ type: "troop_hit", source: "front", target: tTarget.uid, amount, isCrit });
        next.log.push(`🛡 ${troop.name} → ${tTarget.name}: ${amount}${isCrit ? " (KRİTİK!)" : ""}`);
      }
    }
  } else if (actorUid === "sylph") {
    const activeSylphId = state.sylphs?.active;
    if (activeSylphId && SYLPHS[activeSylphId]) {
      const sylph = SYLPHS[activeSylphId];
      const slvl = state.sylphs.levels?.[activeSylphId] ?? 1;
      const stillAlive = next.enemies.filter((e) => e.hp > 0);
      if (sylph.combatType === "heal") {
        const h = Math.round(next.heroMaxHp * (0.1 + slvl * 0.015));
        next.heroHp = Math.min(next.heroMaxHp, next.heroHp + h);
        events.push({ type: "heal", source: "sylph", target: "hero", amount: h, vfx: "heal" });
        next.log.push(`${sylph.icon} ${sylph.name}: +${h} Can iyileştirdi!`);
      } else if (sylph.combatType === "rage_heal") {
        const h = Math.round(next.frontMaxHp * 0.14);
        if (next.frontHp > 0) next.frontHp = Math.min(next.frontMaxHp, next.frontHp + h);
        next.rage = Math.min(next.maxRage, next.rage + 15);
        events.push({ type: "buff", source: "sylph", target: "hero", label: "🌿 +15 ÖFKE", vfx: "heal" });
        next.log.push(`${sylph.icon} ${sylph.name}: +15 Öfke ve birlik desteği!`);
      } else if (sylph.combatType === "aoe" && stillAlive.length > 0) {
        for (const e of stillAlive) {
          const dmg = Math.round(stats.atk * (0.45 + slvl * 0.06));
          applyEnemyDamage(e, dmg);
          next.totalDamageDealt += dmg;
          events.push({ type: "hit", source: "sylph", target: e.uid, amount: dmg, isCrit: false, vfx: "aoe_fire" });
        }
        next.log.push(`${sylph.icon} ${sylph.name} tüm düşmanları yaktı!`);
      } else if (sylph.combatType === "nuke" && stillAlive.length > 0) {
        const bossTarget = stillAlive.reduce((a, b) => (b.hp > a.hp ? b : a));
        const dmg = Math.round(stats.atk * (0.85 + slvl * 0.1));
        applyEnemyDamage(bossTarget, dmg);
        next.totalDamageDealt += dmg;
        events.push({ type: "hit", source: "sylph", target: bossTarget.uid, amount: dmg, isCrit: true, vfx: "lightning" });
        next.log.push(`${sylph.icon} ${sylph.name} → ${bossTarget.name}: ${dmg} gölge hasarı!`);
      }
    }
  } else {
    const enemy = next.enemies.find((e) => e.uid === actorUid);
    if (enemy && enemy.hp > 0) {
      if ((enemy.burnTurns ?? 0) > 0) {
        const bDmg = Math.max(10, Math.round(stats.atk * 0.18));
        applyEnemyDamage(enemy, bDmg);
        next.totalDamageDealt += bDmg;
        enemy.burnTurns -= 1;
        events.push({ type: "hit", source: "dot", target: enemy.uid, amount: bDmg, label: "🔥 YANIK", vfx: "burn" });
      }
      if (enemy.hp > 0 && (enemy.poisonTurns ?? 0) > 0) {
        const pDmg = Math.max(10, Math.round(stats.atk * 0.16));
        applyEnemyDamage(enemy, pDmg);
        next.totalDamageDealt += pDmg;
        enemy.poisonTurns -= 1;
        events.push({ type: "hit", source: "dot", target: enemy.uid, amount: pDmg, label: "☠ ZEHİR", vfx: "poison" });
      }

      if (enemy.hp > 0 && enemy.bossCharge != null) {
        if (next.heroActions > enemy.bossCharge) releaseBossCharge(next, enemy, stats, events);
      } else if (enemy.hp > 0) {
        const isHeavy = !enemy.mechanic && enemy.intent === "heavy";
        if (isHeavy && enemy.bossTrait === "shield") {
          enemy.shield = Math.round(enemy.maxHp * 0.14);
          events.push({ type: "buff", target: enemy.uid, label: "🛡 KALKAN!", vfx: "shield" });
          next.log.push(`${enemy.name} taş kalkanı yükseltti!`);
        }

        let mult = isHeavy ? 1.55 : 1.0;
        if (enemy.weakened) { mult *= 0.65; enemy.weakened = false; }
        if (next.shieldTurns > 0) mult *= 0.55;
        if (next.frontHp > 0 && troop.id === "guard") mult *= 0.82;

        const dodged = !next.frontHp && stats.petBonus.dodge > 0 && Math.random() * 100 < stats.petBonus.dodge;
        if (dodged) {
          events.push({ type: "buff", target: "hero", label: "KAÇINDI" });
          next.log.push(`${state.heroName}, ${enemy.name} saldırısından kaçındı.`);
        }
        let { amount } = calcDamage(enemy.atk, stats.def * 0.7, mult, 8, 1);
        if (!next.frontHp && stats.petBonus.dmgRed) amount = Math.max(1, Math.round(amount * (1 - stats.petBonus.dmgRed / 100)));
        const blocked = !dodged && stats.blockChance > 0 && Math.random() * 100 < stats.blockChance;
        if (blocked) {
          amount = Math.max(4, Math.round(amount * 0.5));
          events.push({ type: "buff", target: "hero", label: "🛡 BLOK!", vfx: "shield" });
        }

        if (next.frontHp > 0) {
          const absorbed = damageFront(next, amount);
          const overflow = amount - absorbed;
          events.push({ type: "enemy_hit", attackerUid: enemy.uid, target: "front", amount: absorbed, isHeavy });
          next.log.push(`${enemy.name} → ${troop.name}: ${absorbed}${isHeavy ? " (AĞIR!)" : ""}`);
          if (overflow > 0) {
            const heroHit = damageHero(next, overflow, { name: enemy.name });
            events.push({ type: "enemy_hit", attackerUid: enemy.uid, target: "hero", amount: heroHit, isHeavy });
            next.log.push(`${enemy.name} → ${state.heroName}: ${heroHit}`);
          } else if (isHeavy && enemy.bossTrait === "aoe" && next.heroHp > 0) {
            const splash = damageHero(next, Math.max(6, Math.round(amount * 0.38)), { name: `${enemy.name} alan darbesi` });
            events.push({ type: "enemy_hit", attackerUid: enemy.uid, target: "hero", amount: splash, isHeavy });
            next.log.push(`${enemy.name} alan darbesi → ${state.heroName}: ${splash}`);
          }
          if (troop.id === "guard" && enemy.hp > 0) {
            const thorns = Math.max(4, Math.round(amount * 0.15));
            applyEnemyDamage(enemy, thorns);
            next.totalDamageDealt += thorns;
            events.push({ type: "troop_hit", source: "front", target: enemy.uid, amount: thorns, isCrit: false });
          }
        } else if (!dodged) {
          const heroHit = damageHero(next, amount, { name: enemy.name });
          next.rage = Math.min(next.maxRage, next.rage + 10);
          events.push({ type: "enemy_hit", attackerUid: enemy.uid, target: "hero", amount: heroHit, isHeavy });
          next.log.push(`${enemy.name} → ${state.heroName}: ${heroHit}${isHeavy ? " (AĞIR!)" : ""}`);
        }

        if (!dodged && isHeavy && enemy.bossTrait === "burn" && next.heroHp > 0) next.heroBurnTurns = 2;
        if (!dodged && isHeavy && enemy.bossTrait === "poison" && next.heroHp > 0) next.heroPoisonTurns = 2;

        if (isHeavy && !dodged && next.counterReady && next.heroHp > 0 && enemy.hp > 0) {
          knightCounter(next, enemy, stats, events);
        }
        enemy.turnsTaken = (enemy.turnsTaken ?? 0) + 1;
        if (enemy.mechanic) {
          if (enemy.hp > 0 && (!enemy.exposed || next.heroActions > enemy.exposedAt)) startBossCharge(next, enemy, events);
        } else if ((enemy.chillTurns ?? 0) > 0) {
          enemy.chillTurns -= 1;
          enemy.intent = "attack";
        } else {
          enemy.intent = (enemy.turnsTaken + 1) % enemy.heavyEvery === 0 ? "heavy" : "attack";
        }
      } else {
        next.log.push(`${enemy.name} yanık/zehir hasarıyla devrildi!`);
      }
    }
  }

  return handleWaveOrVictory(state, cur, next, events);
}

function finalizeVictory(state, battle, defeated = false) {
  if (battle.mode === "guildwar" && (state.guildWarsCleared ?? []).includes(battle.gwId)) {
    battle.status = "won";
    battle.rewards = { practice: true };
    battle.log.push("Antrenman tamamlandı.");
    return { state: { ...state, battle } };
  }
  const now = Date.now();
  state = refreshCalendarProgress(state, now);
  const stats = getHeroStats(state);
  const season = getSeasonStatus(now);
  const goldMult = 1 + (stats.goldBonusPct + (season.active ? season.theme.bonus.goldPct ?? 0 : 0)) / 100;
  // World boss ölümde yenilgi sayılmaz; yalnızca azaltılmış hasar ödülü verilir.
  let next = {
    ...state,
    stats: { ...state.stats, battlesWon: (state.stats.battlesWon ?? 0) + (defeated ? 0 : 1) },
  };
  if (!defeated) next = bumpDaily(next, "battles");
  let rewards = {};

  if (battle.mode === "dungeon") {
    const d = DUNGEONS.find((x) => x.id === battle.dungeonId);
    const firstClear = !state.cleared.includes(d.id);
    const ratio = firstClear ? 1 : REPEAT_DUNGEON_REWARD_RATE;
    rewards = {
      gold: Math.round(d.rewards.gold * ratio * goldMult),
      daru: Math.round(d.rewards.daru * ratio),
      crystal: Math.round(d.rewards.crystal * ratio),
      xp: Math.round(d.rewards.xp * ratio),
      gear: firstClear && d.rewards.gear && !state.gear.owned.includes(d.rewards.gear) ? d.rewards.gear : null,
    };
    if (firstClear) {
      next.cleared = [...state.cleared, d.id];
      if (d.id === "d6") rewards.campaignCompleted = true;
    }
    next = recordSeasonProgress(next, "dungeon", 1, now);
  } else if (battle.mode === "labyrinth") {
    const f = battle.floor;
    const isBoss = f % 5 === 0;
    rewards = {
      gold: Math.round((260 + f * 125) * goldMult),
      daru: Math.round(70 + f * 35),
      crystal: Math.round(80 + f * 42),
      diamonds: isBoss ? 40 + f * 5 : 0,
      xp: Math.round(110 + f * 45),
      labyrinthSeals: f >= state.labyrinthFloor ? (isBoss ? 3 : 1) : 0,
    };
    next.labyrinthSeals = (state.labyrinthSeals ?? 0) + rewards.labyrinthSeals;
    next.labyrinthFloor = Math.max(next.labyrinthFloor ?? 1, f + 1);
  } else if (battle.mode === "worldboss") {
    const dmg = battle.totalDamageDealt;
    // Eşikler başlangıç SG'sine (~2300) göre: 5 turda ~5-15 bin hasar.
    const payout = defeated ? 0.5 : 1;
    rewards = {
      gold: Math.round((250 + dmg * 0.12) * payout * goldMult),
      crystal: Math.round((60 + dmg * 0.045) * payout),
      diamonds: Math.min(120, Math.max(defeated ? 5 : 15, Math.floor(dmg / 4000) * (defeated ? 3 : 8))),
      xp: Math.round((120 + dmg * 0.03) * payout),
      bossDamage: dmg,
      status: defeated ? "lost" : "won",
    };
    next = bumpDaily(next, "worldBoss");
    next.stats = { ...next.stats, worldBossBest: Math.max(next.stats.worldBossBest ?? 0, dmg) };
    next.worldBossDamage = (next.worldBossDamage ?? 0) + dmg;
  } else if (battle.mode === "expedition") {
    const exp = state.expedition;
    const isBoss = battle.expNodeIdx === 4;
    const tier = exp?.tier ?? 1;
    rewards = {
      gold: Math.round((240 + tier * 130) * (isBoss ? 1.8 : 1) * goldMult),
      daru: Math.round((75 + tier * 35) * (isBoss ? 1.6 : 1)),
      crystal: Math.round((70 + tier * 35) * (isBoss ? 1.6 : 1)),
      diamonds: isBoss ? 45 + tier * 10 : 0,
      xp: Math.round(120 + tier * 50),
    };
    if (isBoss && exp?.route === "risk") {
      const itemId = CLASS_SETS[state.classId].rewardPiece;
      if (state.gear.owned.includes(itemId)) rewards.crystal += 150;
      else rewards.gear = itemId;
    }
    if (exp) {
      const nodes = exp.nodes.map((x, i) => (i === battle.expNodeIdx ? { ...x, cleared: true } : x));
      next.expedition = isBoss ? null : { ...exp, current: battle.expNodeIdx + 1, nodes };
    }
  } else if (battle.mode === "season") {
    const progress = getSeasonProgress(next, now);
    if (progress && progress.id === battle.seasonId && progress.week === battle.seasonWeek && !progress.counts.boss) {
      rewards = { gold: Math.round(1100 * goldMult), crystal: 250, diamonds: 30, xp: 380 };
      next = recordSeasonProgress(next, "boss", 1, now);
    } else {
      rewards.seasonExpired = true;
    }
  } else if (battle.mode === "mine") {
    const m = WORLD_MINES.find((x) => x.id === battle.mineId);
    rewards = { gold: Math.round(350 * goldMult), crystal: 95, daru: 95, xp: 160 };
    if (m && !(state.capturedMines ?? []).includes(m.id)) {
      next.capturedMines = [...(state.capturedMines ?? []), m.id];
    }
  } else if (battle.mode === "guildwar") {
    const gw = GUILD_WARS.find((x) => x.id === battle.gwId);
    rewards = {
      gold: Math.round((gw?.reward.gold ?? 500) * goldMult),
      diamonds: gw?.reward.diamonds ?? 40,
      xp: 220,
      contrib: gw?.reward.contrib ?? 120,
    };
    if (next.guild?.name) {
      next.guild = { ...next.guild, contrib: (next.guild.contrib ?? 0) + rewards.contrib, xp: (next.guild.xp ?? 0) + 120 };
    }
    if (gw && !(state.guildWarsCleared ?? []).includes(gw.id)) {
      next.guildWarsCleared = [...(state.guildWarsCleared ?? []), gw.id];
    }
  } else if (battle.mode === "arena") {
    const r = ARENA_RIVALS.find((x) => x.id === battle.rivalId);
    const firstWin = !(state.arenaDefeated ?? []).includes(r.id);
    const newRank = Math.min(state.arenaRank, r.rank);
    const { rivals, reward } = getArenaMilestoneRewards(state, newRank);
    rewards = {
      ...reward,
      gold: Math.round((reward.gold ?? r.reward.gold * 0.4) * goldMult),
      daru: reward.daru ?? Math.round(r.reward.daru * 0.4),
      xp: (firstWin ? 140 : 40),
      newRank,
      arenaMilestones: rivals.length,
    };
    next.arenaRank = rewards.newRank;
    if (firstWin) next.arenaDefeated = [...(state.arenaDefeated ?? []), r.id];
    if (rivals.length) next.arenaRewardsClaimed = [...(state.arenaRewardsClaimed ?? []), ...rivals.map((rival) => rival.id)];
  }

  const mastery = getBossMasteryProgress(state, battle);
  if (!defeated && mastery?.done && !mastery.earned) {
    const { id, challenge } = mastery;
    next.bossMasteries = [...(state.bossMasteries ?? []), id];
    rewards.mastery = id;
    rewards.crystal = (rewards.crystal ?? 0) + challenge.reward.crystal;
    rewards.diamonds = (rewards.diamonds ?? 0) + challenge.reward.diamonds;
  }
  next.gold += rewards.gold ?? 0;
  next.daru += rewards.daru ?? 0;
  if (rewards.crystal) {
    rewards.crystal = withCrystalBonus(rewards.crystal, stats.crystalPct + (season.active ? season.theme.bonus.crystalPct ?? 0 : 0));
    next.crystal += rewards.crystal;
  }
  next.diamonds += rewards.diamonds ?? 0;
  if (rewards.gear) next = addGearToInventory(next, rewards.gear);
  const { state: withXp, leveledUp, xpGained } = grantXp(next, rewards.xp ?? 0, { combat: true, now });
  next = withXp;
  if (rewards.xp) rewards.xp = xpGained;
  rewards.leveledUp = leveledUp;

  // Daily mission progress tracking
  if (battle.mode === "dungeon") next = updateDailyMissionProgress(next, "dungeon", 1);
  if (!defeated) next = updateDailyMissionProgress(next, "battle", 1);
  next = updateDailyMissionProgress(next, "damage", battle.totalDamageDealt ?? 0);
  next = updateDailyMissionProgress(next, "gold", rewards.gold ?? 0);

  battle.status = defeated ? "lost" : "won";
  battle.rewards = rewards;
  battle.log.push(defeated ? "Yenildin! Hasar ödülünün yarısını aldın." : "ZAFER! Ganimetler kazanıldı.");
  next.battle = battle;
  return { state: next };
}


// --- MOUNT, GUILD, POTIONS, LOGIN & WHEEL ---

export function upgradeMount(state) {
  const cur = MOUNT_TIERS[state.mountLevel ?? 0];
  if (!cur?.cost || !canAfford(state, cur.cost)) return null;
  const next = pay(state, cur.cost);
  next.mountLevel = (state.mountLevel ?? 0) + 1;
  return bumpDaily(next, "upgrades");
}

export function createGuild(state, name) {
  const clean = (name || "").trim();
  if (!clean || !canAfford(state, { gold: 400 })) return null;
  const next = pay(state, { gold: 400 });
  next.guild = { name: clean, level: 1, xp: 0, contrib: 100, skills: { g_atk: 0, g_hp: 0, g_def: 0, g_crit: 0 } };
  return next;
}

export function donateGuild(state, mode = "gold") {
  if (!state.guild?.name) return null;
  const cost = mode === "diamond" ? { diamonds: 30 } : { gold: 300 };
  if (!canAfford(state, cost)) return null;
  const contribGain = mode === "diamond" ? 160 : 65;
  const xpGain = mode === "diamond" ? 120 : 45;
  const next = pay(state, cost);
  let level = next.guild.level;
  let xp = next.guild.xp + xpGain;
  const req = () => level * 150;
  while (level < 10 && xp >= req()) {
    xp -= req();
    level += 1;
  }
  next.guild = { ...next.guild, level, xp, contrib: next.guild.contrib + contribGain };
  return { state: bumpDaily(next, "upgrades"), contribGain };
}

export function getGuildSkillCost(state, skillId) {
  const sk = GUILD_SKILLS[skillId];
  const lvl = state.guild?.skills?.[skillId] ?? 0;
  if (!sk || lvl >= sk.maxLevel) return null;
  return Math.round(sk.baseContrib * Math.pow(1.38, lvl));
}

export function upgradeGuildSkill(state, skillId) {
  if (!state.guild?.name) return null;
  const cost = getGuildSkillCost(state, skillId);
  if (!cost || (state.guild.contrib ?? 0) < cost) return null;
  const next = {
    ...state,
    guild: {
      ...state.guild,
      contrib: state.guild.contrib - cost,
      skills: { ...state.guild.skills, [skillId]: (state.guild.skills[skillId] ?? 0) + 1 },
    },
  };
  return bumpDaily(next, "upgrades");
}

export function buyPotion(state, potionId) {
  const pot = POTIONS[potionId];
  if (!pot || !canAfford(state, pot.cost)) return null;
  const next = pay(state, pot.cost);
  next.potions = { ...next.potions, [potionId]: (next.potions[potionId] ?? 0) + 1 };
  return next;
}

export function useBattlePotion(state, potionId) {
  const b = state.battle;
  if (!b || b.status !== "active" || b.activeUid !== "hero" || !Object.hasOwn(POTIONS, potionId)) return null;
  const count = state.potions?.[potionId] ?? 0;
  if (count <= 0) return null;
  const nextBattle = { ...b, log: [...b.log] };
  let label = "";
  if (potionId === "hp_pot") {
    if (b.heroHp >= b.heroMaxHp) return null;
    const heal = Math.round(b.heroMaxHp * 0.35);
    nextBattle.heroHp = Math.min(b.heroMaxHp, b.heroHp + heal);
    nextBattle.log.push(`🧪 Can İksiri içildi: +${heal} Can!`);
    label = `+${heal} CAN`;
  } else if (potionId === "rage_pot") {
    if (b.rage >= b.maxRage) return null;
    nextBattle.rage = Math.min(b.maxRage, b.rage + 40);
    nextBattle.log.push("⚗ Öfke İksiri içildi: +40 Öfke!");
    label = "+40 ÖFKE";
  }
  if (b.masteryRun) nextBattle.masteryRun = { ...b.masteryRun, potions: b.masteryRun.potions + 1 };
  return {
    state: {
      ...state,
      potions: { ...state.potions, [potionId]: count - 1 },
      battle: nextBattle,
    },
    label,
  };
}

function applyRewardBundle(state, r) {
  r = r ?? {};
  // "crystals" yazım hatası olan ödülleri de kabul et (data.mjs dm4).
  const crystalGain = (r.crystal ?? 0) + (r.crystals ?? 0);
  const withXp = r.xp ? grantXp(state, r.xp).state : state;
  return {
    ...withXp,
    gold: withXp.gold + (r.gold ?? 0),
    daru: withXp.daru + (r.daru ?? 0),
    crystal: withXp.crystal + withCrystalBonus(crystalGain, getHeroStats(withXp).crystalPct),
    diamonds: withXp.diamonds + (r.diamonds ?? 0),
    potions: {
      hp_pot: (withXp.potions?.hp_pot ?? 0) + (r.hp_pot ?? 0),
      rage_pot: (withXp.potions?.rage_pot ?? 0) + (r.rage_pot ?? 0),
    },
  };
}

export function getClaimableLoginDay(state, now = Date.now()) {
  if (state.lastLoginDate === localDateKey(now)) return null;
  return LOGIN_REWARDS.find((entry) => !(state.loginDaysClaimed ?? []).includes(entry.day))?.day ?? null;
}

export function claimLoginReward(state, day, now = Date.now()) {
  if (day !== getClaimableLoginDay(state, now) || day === null) return null;
  const entry = LOGIN_REWARDS.find((x) => x.day === day);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const streak = state.lastLoginDate === localDateKey(yesterday) ? (state.loginStreak ?? 0) + 1 : 1;
  const next = applyRewardBundle(state, entry.reward);
  next.loginDaysClaimed = [...(state.loginDaysClaimed ?? []), day];
  next.lastLoginDate = localDateKey(now);
  next.loginStreak = streak;
  // Streak bonus: every 5th consecutive day gives extra diamonds
  if (streak % 5 === 0) {
    next.diamonds = (next.diamonds ?? 0) + streak * 10;
  }
  return next;
}

export function getRemainingWheelSpins(state, now = Date.now()) {
  const used = state.dailyDate === localDateKey(now) ? state.daily?.wheel ?? 0 : 0;
  return Math.max(0, WHEEL_DAILY_LIMIT - used);
}

export function spinWheel(state, now = Date.now()) {
  if (!getRemainingWheelSpins(state, now) || !canAfford(state, WHEEL_SPIN_COST)) return null;
  const current = refreshCalendarProgress(state, now);
  const total = WHEEL_PRIZES.reduce((s, p) => s + p.weight, 0);
  let r = Math.random() * total;
  let picked = WHEEL_PRIZES[0];
  for (const p of WHEEL_PRIZES) {
    r -= p.weight;
    if (r < 0) { picked = p; break; }
  }
  const next = applyRewardBundle(pay(current, WHEEL_SPIN_COST), picked.reward);
  next.daily = { ...current.daily, wheel: (current.daily.wheel ?? 0) + 1 };
  return { state: next, picked };
}


// --- RUNES, TITLES & 5-ROOM DUNGEON EXPEDITION ---

export function getHeroTitle(power) {
  let current = TITLES[0];
  for (const t of TITLES) {
    if (power >= t.minPower) current = t;
  }
  return current;
}

export function unlockOrUpgradeRune(state, runeId) {
  const r = RUNES[runeId];
  if (!r) return null;
  const owned = state.runes?.owned ?? [];
  if (!owned.includes(runeId)) {
    if (!canAfford(state, r.unlockCost)) return null;
    const next = pay(state, r.unlockCost);
    next.runes = {
      ...state.runes,
      owned: [...owned, runeId],
      levels: { ...(state.runes?.levels ?? {}), [runeId]: 1 },
    };
    return bumpDaily(next, "upgrades");
  }
  const lvl = state.runes.levels?.[runeId] ?? 1;
  if (lvl >= 5) return null;
  const cost = { gold: 450 * lvl, crystal: 130 * lvl };
  if (!canAfford(state, cost)) return null;
  const next = pay(state, cost);
  next.runes = { ...state.runes, levels: { ...state.runes.levels, [runeId]: lvl + 1 } };
  return bumpDaily(next, "upgrades");
}

export function castBattleRune(state, runeId) {
  const b = state.battle;
  const r = RUNES[runeId];
  if (!b || b.status !== "active" || b.activeUid !== "hero" || !r) return null;
  if (!getEquippedRunes(state).includes(runeId)) return null;
  if ((b.runeCooldowns?.[runeId] ?? 0) > 0) return null;

  const lvl = state.runes.levels?.[runeId] ?? 1;
  const stats = getHeroStats(state);
  const nextB = {
    ...b,
    enemies: b.enemies.map((e) => ({ ...e })),
    runeCooldowns: { ...(b.runeCooldowns ?? {}), [runeId]: r.cooldown },
    log: [...b.log],
  };
  const events = [];

  if (runeId === "r_rage") {
    const gain = 30 + (lvl - 1) * 5;
    nextB.rage = Math.min(nextB.maxRage, nextB.rage + gain);
    events.push({ type: "buff", target: "hero", label: `🔥 +${gain} ÖFKE`, vfx: "shield" });
    nextB.log.push(`🔥 Öfke Rünü Sv.${lvl}: +${gain} Öfke!`);
  } else if (runeId === "r_heal") {
    const pct = 0.2 + (lvl - 1) * 0.03;
    const h = Math.round(nextB.heroMaxHp * pct);
    const f = nextB.frontHp > 0 ? Math.round(nextB.frontMaxHp * pct) : 0;
    nextB.heroHp = Math.min(nextB.heroMaxHp, nextB.heroHp + h);
    nextB.frontHp = Math.min(nextB.frontMaxHp, nextB.frontHp + f);
    nextB.heroBurnTurns = 0;
    nextB.heroPoisonTurns = 0;
    events.push({ type: "heal", target: "hero", amount: h, vfx: "heal" });
    if (f > 0) events.push({ type: "heal", target: "front", amount: f, vfx: "heal" });
    nextB.log.push(`💚 Şifa Rünü Sv.${lvl}: +${h} Can yenilendi!`);
  } else if (runeId === "r_guard") {
    nextB.shieldTurns = Math.max(nextB.shieldTurns, 2);
    events.push({ type: "buff", target: "hero", label: "🛡 RÜN KALKANI", vfx: "shield" });
    nextB.log.push(`🛡 Koruma Rünü Sv.${lvl}: 2 tur %45 hasar azaltma!`);
  } else if (runeId === "r_smite") {
    const dmg = Math.round(stats.atk * (0.75 + (lvl - 1) * 0.14));
    for (const e of nextB.enemies) {
      if (e.hp <= 0) continue;
      applyEnemyDamage(e, dmg);
      nextB.totalDamageDealt += dmg;
      events.push({ type: "hit", target: e.uid, amount: dmg, isCrit: false, vfx: "aoe_lightning" });
    }
    nextB.log.push(`⚡ Yıldırım Rünü Sv.${lvl}: Tüm düşmanlara ${dmg} hasar!`);
  }

  let nextState = bumpWeekly({ ...state, battle: nextB }, 5);
  if (nextB.enemies.every((e) => e.hp <= 0)) {
    return handleWaveOrVictory(nextState, b, nextB, events);
  }
  checkBrokenShell(nextB, events);
  return { state: recordBattleKills(nextState, b, nextB), events };
}

function restoreExpedition(expedition) {
  if (!Array.isArray(expedition?.nodes)) return null;
  const shrine = expedition.nodes[2];
  if (shrine?.type !== "shrine" || shrine.cleared || expedition.current > 2 || expedition.route) return expedition;
  return {
    ...expedition,
    nodes: expedition.nodes.map((node, index) => index === 2
      ? { ...node, type: "fork", name: "Yol Ayrımı", icon: "↔" } : node),
  };
}

export function startExpedition(state) {
  if (state.expedition) return state;
  const floorTier = Math.max(1, state.cleared.length + 1);
  const nodes = [
    { id: 0, type: "battle", name: "Giriş Nöbetçileri", icon: "⚔", cleared: false },
    { id: 1, type: "chest", name: "Kayıp Hazine Sandığı", icon: "🎁", cleared: false },
    { id: 2, type: "fork", name: "Yol Ayrımı", icon: "↔", cleared: false },
    { id: 3, type: "battle", name: "Elit Muhafız Odası", icon: "🛡", cleared: false },
    { id: 4, type: "boss", name: "Zindan Lordu Odası", icon: "👑", cleared: false },
  ];
  return { ...state, expedition: { tier: floorTier, current: 0, buffPct: 0, nodes } };
}

export function resolveExpeditionNode(state, nodeIdx, route = "safe") {
  if (state.battle?.status === "active") return null;
  let exp = state.expedition;
  if (!exp || nodeIdx !== exp.current) return null;
  let node = exp.nodes[nodeIdx];
  if (!node || node.cleared) return null;

  if (node.type === "fork") {
    if (route !== "safe" && route !== "risk") return null;
    node = route === "safe" ? { ...node, type: "shrine", name: "Kadim Güç Sunağı", icon: "✨" }
      : { ...node, type: "battle", name: "Mühürlü Geçit", icon: "⚔" };
    exp = { ...exp, route, nodes: exp.nodes.map((room, index) => index === nodeIdx ? node : room) };
  }

  if (node.type === "chest") {
    const gold = 280 + exp.tier * 140;
    const crystal = 75 + exp.tier * 35;
    const nodes = exp.nodes.map((x, i) => (i === nodeIdx ? { ...x, cleared: true } : x));
    return {
      kind: "reward",
      toast: `🎁 Hazine Sandığı açıldı: +${gold} Altın, +${crystal} Kristal, +1 Can İksiri!`,
      state: {
        ...state,
        gold: state.gold + gold,
        crystal: state.crystal + crystal,
        potions: { ...state.potions, hp_pot: (state.potions?.hp_pot ?? 0) + 1 },
        expedition: { ...exp, current: nodeIdx + 1, nodes },
      },
    };
  }

  if (node.type === "shrine") {
    const nodes = exp.nodes.map((x, i) => (i === nodeIdx ? { ...x, cleared: true } : x));
    return {
      kind: "reward",
      toast: "✨ Kadim Sunak kutsadı: Bu keşifte +%25 Saldırı Gücü kazandın!",
      state: {
        ...state,
        expedition: { ...exp, current: nodeIdx + 1, buffPct: exp.buffPct + 25, nodes },
      },
    };
  }

  const risk = exp.route === "risk";
  const scale = Math.pow(1.22, exp.tier - 1) * (node.type === "boss" ? 1.25 : 1) * (risk ? 1.12 : 1);
  const opponents = nodeIdx === 2 && risk
    ? [{ uid: "exp_seal", name: "Mühür Bekçisi", sprite: "./assets/sprite-guard.webp", hp: 305, atk: 56, def: 15, heavyEvery: 2, bossTrait: "shield" },
      { uid: "exp_viper", name: "Kül Sürüngeni", sprite: "./assets/sprite-reedcreature.webp", hp: 248, atk: 48, def: 12, heavyEvery: 2, bossTrait: "poison" }]
        .map((enemy) => ({ ...enemy, hp: Math.round(enemy.hp * scale), atk: Math.round(enemy.atk * scale), def: Math.round(enemy.def * scale), intent: "attack" }))
    : null;
  const enemies = opponents ?? (node.type === "boss"
    ? [
        { uid: "exp_g", name: "Oda Muhafızı", sprite: "./assets/sprite-guard.webp", hp: Math.round(250 * scale), atk: Math.round(44 * scale), def: Math.round(11 * scale), heavyEvery: 3, weakened: false, intent: "attack" },
        { uid: "exp_b", name: "BOSS: Zindan Lordu", sprite: "./assets/sprite-clayshell.webp", hp: Math.round(520 * scale), atk: Math.round(64 * scale), def: Math.round(17 * scale), heavyEvery: 2, isBoss: true, weakened: false, intent: "attack" },
      ]
    : [
        { uid: "exp_1", name: "Zindan Gözcüsü", sprite: "./assets/sprite-smuggler.webp", hp: Math.round(210 * scale), atk: Math.round(38 * scale), def: Math.round(9 * scale), heavyEvery: 3, weakened: false, intent: "attack" },
        { uid: "exp_2", name: "Kaya Yaratığı", sprite: "./assets/sprite-shellbeast.webp", hp: Math.round(250 * scale), atk: Math.round(42 * scale), def: Math.round(12 * scale), heavyEvery: 3, weakened: false, intent: "attack" },
      ]);

  const battle = baseBattle(state, {
    mode: "expedition",
    expNodeIdx: nodeIdx,
    expBuffPct: exp.buffPct,
    title: `Zindan Keşfi — ${node.name}`,
    region: `Oda ${nodeIdx + 1}/5${exp.buffPct ? ` · +%${exp.buffPct} Sunak Gücü` : risk ? " · Mühürlü Geçit" : ""}`,
    arenaTint: node.type === "boss" ? "rgba(56, 14, 34, 0.4)" : "rgba(18, 28, 44, 0.34)",
    arenaBg: node.type === "boss" ? "./assets/arena-boss.jpg" : "./assets/spillway.webp",
    waveIndex: 0,
    totalWaves: 1,
    enemies,
    log: [`${node.name} savaşı başladı!`],
  });
  return { kind: "battle", state: { ...state, expedition: exp, battle } };
}


// --- TALENTS, CLASS PROMOTION, REFORGE, MYTHIC CRAFTING & WORLD MINES ---

export function getAvailableTalentPoints(state) {
  const spent = Object.values(state.talents ?? {}).reduce((a, b) => a + b, 0);
  return Math.max(0, state.level - spent);
}

export function spendTalentPoint(state, talentId) {
  const t = TALENTS[talentId];
  const cur = state.talents?.[talentId] ?? 0;
  if (!t || cur >= t.maxLevel || getAvailableTalentPoints(state) <= 0) return null;
  return {
    ...state,
    talents: { ...state.talents, [talentId]: cur + 1 },
  };
}

export function resetTalents(state) {
  const spent = Object.values(state.talents ?? {}).reduce((a, b) => a + b, 0);
  if (spent <= 0) return null; // Harcanan puan yoksa ücret alınmaz
  if (!canAfford(state, { gold: 300 })) return null;
  const next = pay(state, { gold: 300 });
  next.talents = { t_lifesteal: 0, t_block: 0, t_critdmg: 0, t_boss: 0, t_rage: 0, t_loot: 0 };
  return next;
}

export function getClassRankName(state) {
  const list = CLASS_PROMOTIONS[state.classId] ?? ["Kahraman"];
  return list[Math.min(list.length - 1, state.promotionTier ?? 0)];
}

export function canPromoteClass(state) {
  const tier = state.promotionTier ?? 0;
  if (tier >= 2) return { ok: false, reason: "Maksimum Terfi" };
  const needLvl = tier === 0 ? 5 : 10;
  const cost = tier === 0 ? { gold: 1500, crystal: 350 } : { gold: 4000, crystal: 900, diamonds: 120 };
  if (state.level < needLvl) return { ok: false, reason: `Sv.${needLvl} gerekli`, cost };
  if (!canAfford(state, cost)) return { ok: false, reason: "Yetersiz kaynak", cost };
  return { ok: true, cost };
}

export function promoteClass(state) {
  const check = canPromoteClass(state);
  if (!check.ok) return null;
  const next = pay(state, check.cost);
  next.promotionTier = (state.promotionTier ?? 0) + 1;
  return bumpDaily(next, "upgrades");
}

function reforgeScore(rf) {
  if (!rf) return 0;
  const scale = { common: 1, rare: 1.35, epic: 1.75, legendary: 2.35 };
  const rarityMult = scale[rf.rarity] ?? 1;
  const baseValue = rf.stat === "atkpct" || rf.stat === "critdmg" || rf.stat === "lifesteal" || rf.stat === "blockchance" ? rf.value * 5 : rf.value;
  return baseValue * rarityMult;
}

export function reforgeItem(state, itemId) {
  const cost = { gold: 250, crystal: 40 };
  if (!ITEMS[itemId] || !state.gear?.owned?.includes(itemId) || !canAfford(state, cost)) return null;
  const currentId = state.gear.reforges?.[itemId];
  const current = REFORGE_POOL.find((x) => x.id === currentId) ?? null;
  const picked = REFORGE_POOL[Math.floor(Math.random() * REFORGE_POOL.length)];
  if (!picked) return null;
  // Daha kötü sonuç sessizce atanmasın: mevcut efsunu koru ve ücret alma.
  if (current && reforgeScore(picked) < reforgeScore(current)) {
    return { state, picked: current, kept: true };
  }
  const next = pay(state, cost);
  next.gear = { ...state.gear, reforges: { ...(state.gear.reforges ?? {}), [itemId]: picked.id } };
  return { state: bumpDaily(next, "upgrades"), picked, kept: false };
}

export function craftClassSetWeapon(state) {
  const { weapon } = CLASS_SETS[state.classId];
  if (!state.cleared.includes("d4") || state.gear.owned.includes(weapon) || !canAfford(state, CLASS_SET_COST)) return null;
  return bumpDaily(addGearToInventory(pay(state, CLASS_SET_COST), weapon), "upgrades");
}

export function craftMythicItem(state, recipeId) {
  const rec = CRAFT_RECIPES.find((x) => x.id === recipeId);
  if (!rec || state.gear.owned.includes(rec.itemId) || !canAfford(state, rec.cost)) return null;
  const next = addGearToInventory(pay(state, rec.cost), rec.itemId);
  return bumpDaily(next, "upgrades");
}

export function createMineBattle(state, mineId) {
  const m = WORLD_MINES.find((x) => x.id === mineId);
  if (!m) return null;
  return baseBattle(state, {
    mode: "mine",
    mineId: m.id,
    title: `Maden Fethi: ${m.name}`,
    region: "Dış Dünya (Vahşi Doğa)",
    arenaTint: "rgba(22, 34, 24, 0.34)",
    arenaBg: "./assets/delta.webp",
    waveIndex: 0,
    totalWaves: 1,
    enemies: [
      { uid: "m_guard", name: m.guardName, sprite: m.sprite, hp: m.hp, maxHp: m.hp, atk: m.atk, def: m.def, heavyEvery: 2, isBoss: true, weakened: false, intent: "attack" },
    ],
    log: [`${m.name} madenini ele geçirmek için savaşa girdin!`],
  });
}


// --- PROGRESSIVE UNLOCKS & BATTLE PASS ---

export function isFeatureUnlocked(state, featureId) {
  if (state.unlockAll) return true;
  const req = UNLOCK_LEVELS[featureId] ?? 1;
  return state.level >= req;
}

export function toggleUnlockAll(state) {
  return { ...state, unlockAll: !state.unlockAll };
}

export function getSeasonStatus(now = Date.now()) {
  const today = localDateKey(now);
  const first = SEASONS[0];
  if (today < first.start) return { active: false, theme: first, start: first.start };
  const date = new Date(now);
  const [firstYear, firstMonth] = first.start.split("-").map(Number);
  const month = (date.getFullYear() - firstYear) * 12 + date.getMonth() + 1 - firstMonth;
  const theme = SEASONS[month % SEASONS.length];
  const startDate = new Date(date.getFullYear(), date.getMonth(), 1);
  const start = localDateKey(startDate);
  const end = localDateKey(new Date(date.getFullYear(), date.getMonth() + 1, 0));
  const week = localWeekKey(now);
  const weekIndex = Math.round((Date.parse(week) - Date.parse(localWeekKey(startDate))) / 604800000);
  const bossId = theme.bossOrder[weekIndex % theme.bossOrder.length];
  return { active: true, theme, id: start.slice(0, 7), start, end, week, bossId, boss: SEASON_BOSSES[bossId] };
}

function getSeasonBonus(now) {
  const season = getSeasonStatus(now);
  return season.active ? season.theme.bonus : {};
}

function normalizeSeasonProgress(value) {
  if (!value || typeof value.id !== "string" || typeof value.week !== "string") return null;
  return {
    id: value.id,
    week: value.week,
    marks: finiteInt(value.marks, 0, 28, 0),
    rewardClaimed: value.rewardClaimed === true,
    counts: Object.fromEntries(SEASON_MISSIONS.map((mission) => [
      mission.id, finiteInt(value.counts?.[mission.id], 0, mission.goal, 0),
    ])),
    claimed: cleanIdList(value.claimed).filter((id) => SEASON_MISSIONS.some((mission) => mission.id === id)),
  };
}

export function getSeasonProgress(state, now = Date.now()) {
  const season = getSeasonStatus(now);
  if (!season.active) return null;
  const previous = state.seasonProgress;
  if (previous?.id === season.id && previous.week === season.week) return previous;
  const sameMonth = previous?.id === season.id;
  return {
    id: season.id,
    week: season.week,
    marks: sameMonth ? previous.marks : 0,
    rewardClaimed: sameMonth ? previous.rewardClaimed : false,
    counts: { dungeon: 0, upgrade: 0, boss: 0 },
    claimed: [],
  };
}

function recordSeasonProgress(state, type, amount = 1, now = Date.now()) {
  const progress = getSeasonProgress(state, now);
  const mission = SEASON_MISSIONS.find((entry) => entry.id === type);
  if (!progress || !mission || progress.counts[type] >= mission.goal) return state;
  const value = Math.min(mission.goal, progress.counts[type] + amount);
  return { ...state, seasonProgress: { ...progress, counts: { ...progress.counts, [type]: value } } };
}

export function claimSeasonMission(state, id, now = Date.now()) {
  const progress = getSeasonProgress(state, now);
  const mission = SEASON_MISSIONS.find((entry) => entry.id === id);
  if (!progress || !mission || progress.claimed.includes(id) || progress.counts[id] < mission.goal) return null;
  const next = applyRewardBundle(state, mission.reward);
  return { ...next, seasonProgress: { ...progress, marks: progress.marks + mission.marks, claimed: [...progress.claimed, id] } };
}

export function claimSeasonReward(state, now = Date.now()) {
  const season = getSeasonStatus(now);
  const progress = getSeasonProgress(state, now);
  if (!progress || progress.rewardClaimed || progress.marks < SEASON_REWARD_MARKS) return null;
  const { costumeId, diamonds } = season.theme.reward;
  return {
    ...state, diamonds: state.diamonds + diamonds,
    costumes: { ...state.costumes, owned: [...new Set([...state.costumes.owned, costumeId])] },
    seasonProgress: { ...progress, rewardClaimed: true },
  };
}

export function createSeasonBossBattle(state, now = Date.now()) {
  const season = getSeasonStatus(now);
  const progress = getSeasonProgress(state, now);
  if (!season.active || state.level < 5 || progress.counts.boss || state.battle?.status === "active") return null;
  const boss = season.boss;
  return baseBattle(state, {
    mode: "season",
    seasonId: season.id,
    seasonWeek: season.week,
    seasonBossId: season.bossId,
    title: boss.name,
    region: season.theme.name,
    arenaBg: season.bossId === "ember" ? "./assets/bld-forge.jpg" : "./assets/bld-academy.jpg",
    arenaTint: season.bossId === "ember" ? "rgba(73, 19, 13, .38)" : "rgba(20, 23, 56, .38)",
    waveIndex: 0,
    totalWaves: 1,
    enemies: [{
      ...boss, id: season.bossId, uid: `season_${season.bossId}`, mechanic: season.bossId, turnsTaken: 0,
      sprite: "./assets/sprite-clayshell.webp", isBoss: true, intent: "attack", heavyEvery: 2,
    }],
    log: [`Haftanın meydan okuması · ${boss.name}`],
  });
}

export function buyPremiumPass(state) {
  if (state.battlePass?.premium || !canAfford(state, { diamonds: 250 })) return null;
  const next = pay(state, { diamonds: 250 });
  next.battlePass = { ...next.battlePass, premium: true };
  return next;
}

export function claimBattlePassTier(state, tierNum, track = "free") {
  const t = BATTLE_PASS_TIERS.find((x) => x.tier === tierNum);
  const bp = state.battlePass;
  if (!t || !bp || bp.bp < t.bp) return null;
  if (track === "prem") {
    if (!bp.premium || bp.claimedPrem.includes(tierNum)) return null;
    const next = applyRewardBundle(state, t.prem);
    next.battlePass = { ...bp, claimedPrem: [...bp.claimedPrem, tierNum] };
    return next;
  }
  if (bp.claimedFree.includes(tierNum)) return null;
  const next = applyRewardBundle(state, t.free);
  next.battlePass = { ...bp, claimedFree: [...bp.claimedFree, tierNum] };
  return next;
}


// --- GUILD WAR (GvG) & COSTUMES (MODA) ---

export function buyOrEquipCostume(state, cosId) {
  const cos = COSTUMES.find((x) => x.id === cosId);
  if (!cos) return null;
  const owned = state.costumes?.owned ?? ["cos_default"];
  if (owned.includes(cosId)) {
    return { ...state, costumes: { ...state.costumes, active: cosId } };
  }
  if (!canAfford(state, cos.cost)) return null;
  const next = pay(state, cos.cost);
  next.costumes = { owned: [...owned, cosId], active: cosId };
  return bumpDaily(next, "upgrades");
}

export function createGuildWarBattle(state, gwId) {
  const gw = GUILD_WARS.find((x) => x.id === gwId);
  if (!gw || !state.guild?.name) return null;
  return baseBattle(state, {
    mode: "guildwar",
    gwId: gw.id,
    title: `Lonca Savaşı: ${gw.name}`,
    region: `🚩 ${state.guild.name} Kuşatması`,
    arenaTint: "rgba(52, 16, 24, 0.36)",
    arenaBg: "./assets/bld-keep.jpg",
    waveIndex: 0,
    totalWaves: 1,
    enemies: [
      { uid: "gw_g", name: "Kale Muhafızı", sprite: "./assets/sprite-guard.webp", hp: Math.round(gw.hp * 0.45), maxHp: Math.round(gw.hp * 0.45), atk: Math.round(gw.atk * 0.65), def: Math.round(gw.def * 0.7), heavyEvery: 3, weakened: false, intent: "attack" },
      { uid: "gw_b", name: `BOSS: ${gw.bossName}`, sprite: gw.sprite, hp: gw.hp, maxHp: gw.hp, atk: gw.atk, def: gw.def, heavyEvery: 2, isBoss: true, weakened: false, intent: "attack" },
    ],
    log: [`${gw.name} kuşatması başladı!`],
  });
}
