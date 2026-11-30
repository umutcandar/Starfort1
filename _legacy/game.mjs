export const CLASSES = {
  knight: {
    name: "Kalkanlı",
    heroName: "Sarvenik",
    role: "Koru Muhafızı",
    description: "Çelik kalkanıyla ön hattı tutar. Bozucu Hamle, vurduğu düşmanın karşı darbesini zayıflatır.",
    maxHp: 128,
    attack: 19,
    skills: ["knightSmite", "knightSweep"],
  },
  mage: {
    name: "Kıvılcımcı",
    heroName: "Liyersa",
    role: "Fırtına Ustası",
    description: "Asasının ucunda yıldırım toplar. Fırtına Halkası tüm düşmanları vurup ağır saldırılarını zayıflatır.",
    maxHp: 103,
    attack: 21,
    skills: ["mageSpark", "mageNova"],
  },
  archer: {
    name: "Sapancı",
    heroName: "Nemikay",
    role: "Yamaç Nişancısı",
    description: "Sapanıyla sürüyü dağıtır. Keskin Bilye, canı azalan düşmana daha fazla hasar verir.",
    maxHp: 112,
    attack: 20,
    skills: ["archerPierce", "archerVolley"],
  },
};

const SKILL_DATA = {
  strike: {
    name: "Seri Vuruş", description: "Bir düşmana saldırır, 1 odak kazandırır.",
    icon: "╱", target: "enemy", cost: 0, cooldown: 0, multiplier: 1, focusGain: 1,
  },
  guard: {
    name: "Siper Al", description: "Bu tur alınan hasarı yarıya indirir, 2 odak kazandırır.",
    icon: "▰", target: "self", cost: 0, cooldown: 0, multiplier: 0, focusGain: 2,
  },
  knightSmite: {
    name: "Bozucu Hamle", description: "Bir düşmana kalkanıyla vurur. Hedef hayatta kalırsa bu tur %40 daha az hasar verir.",
    icon: "▸", target: "enemy", cost: 3, cooldown: 2, multiplier: 1.85,
  },
  knightSweep: {
    name: "Çelik Savuruş", description: "Kalkanının kenarını düşman hattı boyunca savurur.",
    icon: "⌒", target: "all", cost: 4, cooldown: 3, multiplier: 0.9,
  },
  mageSpark: {
    name: "Kıvılcım Mızrağı", description: "Asasından bir düşmana tek bir yıldırım indirir.",
    icon: "↯", target: "enemy", cost: 3, cooldown: 2, multiplier: 1.75,
  },
  mageNova: {
    name: "Fırtına Halkası", description: "Tüm düşmanları vurur ve bu tur ağır saldırılarının hasarını %30 azaltır.",
    icon: "◎", target: "all", cost: 4, cooldown: 3, multiplier: 1.22,
  },
  archerPierce: {
    name: "Keskin Bilye", description: "Bir düşmana taş atar. Hedefin canı %40 veya daha düşükse %25 ek hasar verir.",
    icon: "⦿", target: "enemy", cost: 2, cooldown: 2, multiplier: 1.58,
  },
  archerVolley: {
    name: "Bakır Yağmuru", description: "Bakır bilyelerini tüm düşmanlara saçar.",
    icon: "⋰", target: "all", cost: 3, cooldown: 3, multiplier: 0.95,
  },
};

export const SKILLS = Object.entries(SKILL_DATA).map(([id, skill]) => ({ id, ...skill }));

export const BUILDINGS = {
  keep: {
    name: "Oymalı Konak",
    description: "Can ve saldırı kazandırır, Yamaç Talimliği'nin yeni seviyelerini açar.",
    maxLevel: 5,
  },
  barracks: {
    name: "Yamaç Talimliği",
    description: "Ön hatta daha çok nöbetçi alır, nöbetçilerin canını ve saldırısını artırır.",
    maxLevel: 5,
    requiresKeep: true,
  },
  copperworks: {
    name: "Bakır Ocağı",
    description: "Zamanla bakır işler. Yükseltmek üretimi ve depoyu büyütür.",
    maxLevel: 5,
    requiresKeep: true,
  },
  reedbeds: {
    name: "Koru Keresteliği",
    description: "Zamanla kereste verir. Yükseltmek üretimi ve depoyu büyütür.",
    maxLevel: 5,
    requiresKeep: true,
  },
};

export const GEAR_SLOTS = {
  tool: "Silah",
  helm: "Miğfer",
  chest: "Zırh",
  boots: "Çizme",
  neck: "Kolye",
  ring: "Yüzük",
  charm: "Tılsım",
  ward: "Koruyucu",
};

export const GEAR = {
  watchseal: {
    name: "Dokuma Bileklik", description: "Bakıryaka nöbetçilerinin ilk vardiyalarında taktığı yün bileklik.",
    slot: "ward", attack: 4, hp: 6,
  },
  embercharm: {
    name: "Köprü Kancası", description: "Devrik Köprü'nün yük makarasından kalma dövme demir kanca.",
    slot: "tool", attack: 4, hp: 4,
  },
  steelbadge: {
    name: "Oymalı Mandal", description: "Koru meşesinden oyulmuş ve pirinçle kaplanmış toka.",
    slot: "ward", attack: 8, hp: 12,
  },
  starmark: {
    name: "Çan Anahtarı", description: "Çan Oyuğu'ndaki eski nöbet odasının ağır demir anahtarı.",
    slot: "tool", attack: 9, hp: 11,
  },
  bridgehelm: {
    name: "Köprücü Miğferi", description: "Köprü nöbetçisinin alnını ve ensesini örten dövme demir miğfer.",
    slot: "helm", attack: 1, hp: 7,
  },
  trailboots: {
    name: "Demir Burunlu Çizme", description: "Taş yollarda yürümek için çivili tabanla güçlendirilmiş deri çizme.",
    slot: "boots", attack: 1, hp: 4,
  },
  rootvest: {
    name: "Koru Zırhı", description: "Meşe dallarıyla bezeli, deri astara perçinlenmiş demir plakalar.",
    slot: "chest", attack: 0, hp: 11,
  },
  amberpendant: {
    name: "Kehribar Kolye", description: "Koru Vadisi'nde bulunan kehribar, ince bir bakır zincire geçirilmiş.",
    slot: "neck", attack: 2, hp: 4,
  },
  bellring: {
    name: "Çan Mührü", description: "Eski nöbetçilerin mühür olarak taşıdığı, çan kabartmalı gümüş yüzük.",
    slot: "ring", attack: 2, hp: 2,
  },
  echocharm: {
    name: "Yankı Tılsımı", description: "Koyu mavi taşın içinden nöbet çanının uğultusu duyulur.",
    slot: "charm", attack: 3, hp: 3,
  },
};

export const MISSIONS = [
  {
    id: "ashwood",
    name: "Devrik Köprü",
    description: "Bakıryaka'ya çıkan kervan yolu kesildi. Nöbetçilerinle köprüyü tutanları dağıt ve yolu aç.",
    region: "Bakıryaka",
    recommendedLevel: 1,
    enemies: [
      { id: "wolf", name: "Köprü Pençesi", maxHp: 57, attack: 11, heavyEvery: 3, heavyShift: 0 },
      { id: "raider", name: "Geçit Yağmacısı", maxHp: 73, attack: 13, heavyEvery: 3, heavyShift: 1 },
    ],
    rewards: { gold: 180, wood: 90, xp: 105, rivets: 2, gear: "embercharm" },
    repeatGear: ["bridgehelm", "trailboots"],
  },
  {
    id: "mistpass",
    name: "Kök Tüneli",
    description: "Kereste arabaları, yaşlı ağaçların açtığı tünelde mahsur kaldı. Geçidi güvene al ve arabaları geri getir.",
    region: "Koru Vadisi",
    recommendedLevel: 2,
    enemies: [
      { id: "sentry", name: "Kök Maskeli Gözcü", maxHp: 88, attack: 16, heavyEvery: 3, heavyShift: 0 },
      { id: "golem", name: "Bazalt Kütlesi", maxHp: 121, attack: 21, heavyEvery: 3, heavyShift: 1 },
    ],
    rewards: { gold: 270, wood: 140, xp: 150, rivets: 3, gear: "steelbadge" },
    repeatGear: ["rootvest", "amberpendant"],
  },
  {
    id: "starwell",
    name: "Çan Oyuğu",
    description: "Dağın içindeki nöbet çanı sustu. Oyuğa in, bekçileri alt et ve kayıp çanı kente geri getir.",
    region: "Çan Sırtı",
    recommendedLevel: 3,
    enemies: [
      { id: "wraith", name: "Diken Sürüngeni", maxHp: 93, attack: 17, heavyEvery: 3, heavyShift: 0 },
      { id: "guardian", name: "Çan Nöbetçisi", maxHp: 137, attack: 22, heavyEvery: 3, heavyShift: 1 },
      { id: "warden", name: "Oyuğun Bekçisi", maxHp: 164, attack: 26, heavyEvery: 2, heavyShift: 0 },
    ],
    rewards: { gold: 420, wood: 220, xp: 220, rivets: 4, gear: "starmark" },
    repeatGear: ["bellring", "echocharm"],
  },
];

const FOCUS_MAX = 6;
const GEAR_MAX_LEVEL = 5;
const MINUTE_MS = 60_000;
const STORAGE_MINUTES = 8 * 60;
const BUILDING_COSTS = {
  keep: { gold: 145, wood: 95 },
  barracks: { gold: 110, wood: 70 },
  copperworks: { gold: 130, wood: 100 },
  reedbeds: { gold: 95, wood: 90 },
};
const PREPARATION_ACTIONS = new Set([
  "UPGRADE_BUILDING", "COLLECT_PRODUCTION", "TRAIN_TROOP", "EQUIP_GEAR", "UPGRADE_GEAR",
]);

export function initialState(now = Date.now()) {
  return {
    level: 1,
    xp: 0,
    gold: 420,
    wood: 260,
    rivets: 3,
    classId: "knight",
    classLocked: false,
    buildings: { keep: 1, barracks: 1, copperworks: 1, reedbeds: 1 },
    production: { collectedAt: now, gold: 12, wood: 9 },
    troops: 2,
    cleared: [],
    gear: { equipped: equippedSlots("watchseal"), owned: ["watchseal"], upgrades: { watchseal: 0 } },
    battle: null,
    notice: "",
  };
}

export function xpToNext(level) {
  return 100 + (level - 1) * 45;
}

function buildingLevel(state, buildingId) {
  return state.buildings[buildingId] ?? 1;
}

export function buildingCost(state, buildingId) {
  if (!Object.hasOwn(BUILDINGS, buildingId)) return null;
  const level = buildingLevel(state, buildingId);
  if (level >= BUILDINGS[buildingId].maxLevel) return null;
  const { gold, wood } = BUILDING_COSTS[buildingId];
  return { gold: gold * level, wood: wood * level };
}

export function buildingRequirement(state, buildingId) {
  const building = BUILDINGS[buildingId];
  const level = buildingLevel(state, buildingId);
  if (building?.requiresKeep && level >= state.buildings.keep && level < building.maxLevel) {
    return `Oymalı Konak'ı ${level + 1}. seviyeye yükselt.`;
  }
  return "";
}

function productionBalance(state, now = Date.now()) {
  const timestamp = Number.isFinite(now) ? Math.round(now) : Date.now();
  const stored = state.production ?? { collectedAt: timestamp, gold: 0, wood: 0 };
  const collectedAt = Math.max(stored.collectedAt, timestamp);
  const elapsed = collectedAt - stored.collectedAt;
  const goldPerMinute = 4 + (buildingLevel(state, "copperworks") - 1) * 3;
  const woodPerMinute = 3 + (buildingLevel(state, "reedbeds") - 1) * 2;
  const capacityGold = goldPerMinute * STORAGE_MINUTES;
  const capacityWood = woodPerMinute * STORAGE_MINUTES;
  const goldUnits = Math.min(capacityGold * MINUTE_MS, Math.round(stored.gold * MINUTE_MS) + elapsed * goldPerMinute);
  const woodUnits = Math.min(capacityWood * MINUTE_MS, Math.round(stored.wood * MINUTE_MS) + elapsed * woodPerMinute);
  return { collectedAt, goldUnits, woodUnits, goldPerMinute, woodPerMinute, capacityGold, capacityWood };
}

export function productionYield(state, now) {
  const { goldUnits, woodUnits, goldPerMinute, woodPerMinute, capacityGold, capacityWood } = productionBalance(state, now);
  return {
    gold: Math.floor(goldUnits / MINUTE_MS),
    wood: Math.floor(woodUnits / MINUTE_MS),
    goldPerMinute,
    woodPerMinute,
    capacityGold,
    capacityWood,
  };
}

export function troopCapacity(state) {
  return 2 + state.buildings.barracks;
}

export function trainCost(state) {
  return { gold: 45 + state.troops * 7, wood: 18 + state.troops * 3 };
}

function equippedSlots(equipped) {
  const assigned = typeof equipped === "string" ? { [GEAR[equipped]?.slot]: equipped } : equipped ?? {};
  return Object.fromEntries(Object.keys(GEAR_SLOTS).map((slot) => {
    const item = assigned[slot];
    return [slot, GEAR[item]?.slot === slot ? item : null];
  }));
}

export function equippedGear(state) {
  return equippedSlots(state.gear.equipped);
}

function defaultGearId(state) {
  const equipped = equippedGear(state);
  return equipped.tool ?? equipped.ward ?? Object.values(equipped).find(Boolean);
}

export function gearUpgradeCost(state, gearId = defaultGearId(state)) {
  if (!Object.hasOwn(GEAR, gearId) || !state.gear.owned.includes(gearId)) return null;
  const level = state.gear.upgrades[gearId] ?? 0;
  if (level >= GEAR_MAX_LEVEL) return null;
  return { gold: 75 + level * 35, rivets: 1 };
}

export function gearBonuses(state, gearId) {
  const gear = GEAR[gearId];
  const level = state.gear.upgrades[gearId] ?? 0;
  return { attack: gear.attack + level * 3, hp: gear.hp + level * 5 };
}

export function missionUnlocked(state, missionId) {
  const index = MISSIONS.findIndex((mission) => mission.id === missionId);
  return index === 0 || (index > 0 && state.cleared.includes(MISSIONS[index - 1].id));
}

export function missionGearReward(state, mission) {
  const rewards = state.cleared.includes(mission.id) ? mission.repeatGear : [mission.rewards.gear];
  return rewards.find((gearId) => !state.gear.owned.includes(gearId)) ?? null;
}

export function heroSkills(state) {
  const chosenClass = CLASSES[state.classId];
  return ["strike", ...chosenClass.skills, "guard"].map((id) => ({ id, ...SKILL_DATA[id] }));
}

export function heroStats(state) {
  const chosenClass = CLASSES[state.classId];
  const gainedLevels = state.level - 1;
  const gainedKeepLevels = state.buildings.keep - 1;
  let attack = chosenClass.attack + gainedLevels * 4 + gainedKeepLevels * 3;
  let maxHp = chosenClass.maxHp + gainedLevels * 14 + gainedKeepLevels * 8;
  for (const gearId of Object.values(equippedGear(state))) {
    if (!gearId) continue;
    const item = gearBonuses(state, gearId);
    attack += item.attack;
    maxHp += item.hp;
  }
  const troopHp = 29 + state.buildings.barracks * 5;
  const troopAttack = 4 + state.buildings.barracks;
  return {
    attack,
    maxHp,
    troopHp,
    troopAttack,
    frontMaxHp: state.troops * troopHp,
    frontAttack: state.troops * troopAttack,
    focusMax: FOCUS_MAX,
    power: attack * 10 + maxHp + state.troops * (troopHp + troopAttack * 10),
  };
}

export function canAfford(state, cost) {
  return Boolean(cost && Object.entries(cost).every(([resource, amount]) => (state[resource] ?? 0) >= amount));
}

function notice(state, message) {
  return { ...state, notice: message };
}

function spend(state, cost) {
  const balances = Object.fromEntries(Object.entries(cost).map(([resource, amount]) => [resource, state[resource] - amount]));
  return { ...state, ...balances };
}

function selectClass(state, classId) {
  if (!Object.hasOwn(CLASSES, classId)) return state;
  if (state.classLocked) return notice(state, "İlk seferden sonra kahraman sınıfı değiştirilemez.");
  return { ...state, classId, notice: `${CLASSES[classId].name} sınıfı seçildi.` };
}

function upgradeBuilding(state, buildingId, now) {
  if (!Object.hasOwn(BUILDINGS, buildingId)) return state;
  const cost = buildingCost(state, buildingId);
  if (!cost) return notice(state, "Bina en yüksek seviyede.");
  const requirement = buildingRequirement(state, buildingId);
  if (requirement) return notice(state, requirement);
  if (!canAfford(state, cost)) return notice(state, "Yükseltme için yeterli bakır veya kereste yok.");
  const level = buildingLevel(state, buildingId) + 1;
  const next = spend(state, cost);
  if (buildingId === "copperworks" || buildingId === "reedbeds") {
    const { collectedAt, goldUnits, woodUnits } = productionBalance(state, now);
    next.production = { collectedAt, gold: goldUnits / MINUTE_MS, wood: woodUnits / MINUTE_MS };
  }
  return {
    ...next,
    buildings: { ...state.buildings, [buildingId]: level },
    notice: `${BUILDINGS[buildingId].name} seviye ${level} oldu.`,
  };
}

function collectProduction(state, now) {
  const { collectedAt, goldUnits, woodUnits } = productionBalance(state, now);
  const gold = Math.floor(goldUnits / MINUTE_MS);
  const wood = Math.floor(woodUnits / MINUTE_MS);
  if (gold === 0 && wood === 0) return notice(state, "Toplanacak bakır veya kereste henüz birikmedi.");
  const collected = [];
  if (gold > 0) collected.push(`${gold} bakır`);
  if (wood > 0) collected.push(`${wood} kereste`);
  return {
    ...state,
    gold: state.gold + gold,
    wood: state.wood + wood,
    production: { collectedAt, gold: (goldUnits % MINUTE_MS) / MINUTE_MS, wood: (woodUnits % MINUTE_MS) / MINUTE_MS },
    notice: `${collected.join(" ve ")} toplandı.`,
  };
}

function trainTroop(state) {
  if (state.troops >= troopCapacity(state)) return notice(state, "Talimlik dolu. Daha fazla nöbetçi için Yamaç Talimliği'ni yükselt.");
  const cost = trainCost(state);
  if (!canAfford(state, cost)) return notice(state, "Eğitim için yeterli bakır veya kereste yok.");
  return { ...spend(state, cost), troops: state.troops + 1, notice: "Bir nöbetçi ön hatta katıldı." };
}

function equipGear(state, gearId) {
  if (!Object.hasOwn(GEAR, gearId) || !state.gear.owned.includes(gearId)) return state;
  const gear = GEAR[gearId];
  return {
    ...state,
    gear: { ...state.gear, equipped: { ...equippedGear(state), [gear.slot]: gearId } },
    notice: `${gear.name} kuşanıldı.`,
  };
}

function upgradeGear(state, gearId = defaultGearId(state)) {
  if (!state.gear.owned.includes(gearId)) return state;
  const cost = gearUpgradeCost(state, gearId);
  if (!cost) return notice(state, "Ekipman en yüksek seviyede.");
  if (!canAfford(state, cost)) return notice(state, "Ekipmanı güçlendirmek için yeterli bakır veya perçin yok.");
  const level = (state.gear.upgrades[gearId] ?? 0) + 1;
  return {
    ...spend(state, cost),
    gear: { ...state.gear, upgrades: { ...state.gear.upgrades, [gearId]: level } },
    notice: `${GEAR[gearId].name} +${level} oldu.`,
  };
}

function enemyIntent(enemy, turn) {
  const heavy = (turn + enemy.heavyShift) % enemy.heavyEvery === 0;
  return {
    ...enemy,
    intent: heavy ? "heavy" : "strike",
    intentDamage: heavy ? Math.round(enemy.attack * 1.65) : enemy.attack,
  };
}

function startBattle(state, missionId) {
  if (state.battle?.status === "active") return notice(state, "Önce açık savaşı tamamla ya da geri çekil.");
  if (!missionUnlocked(state, missionId)) return notice(state, "Bu sefer önceki bölge tamamlanınca açılır.");
  const mission = MISSIONS.find((candidate) => candidate.id === missionId);
  const hero = heroStats(state);
  return {
    ...state,
    classLocked: true,
    battle: {
      missionId,
      turn: 1,
      heroHp: hero.maxHp,
      heroMaxHp: hero.maxHp,
      frontHp: hero.frontMaxHp,
      frontMaxHp: hero.frontMaxHp,
      focus: 3,
      focusMax: hero.focusMax,
      cooldowns: {},
      enemies: mission.enemies.map((enemy) => enemyIntent({ ...enemy, hp: enemy.maxHp }, 1)),
      status: "active",
      rewards: null,
      log: [`${mission.name} seferi başladı.`],
    },
    notice: "",
  };
}

function winBattle(state, battle) {
  const mission = MISSIONS.find((candidate) => candidate.id === battle.missionId);
  const firstClear = !state.cleared.includes(mission.id);
  const gear = missionGearReward(state, mission);
  const rewards = firstClear
    ? { ...mission.rewards, gear, firstClear }
    : {
        gold: Math.floor(mission.rewards.gold * 0.6),
        wood: Math.floor(mission.rewards.wood * 0.6),
        xp: Math.floor(mission.rewards.xp * 0.6),
        rivets: 1,
        gear,
        firstClear,
      };
  const log = [...battle.log, `${mission.name} seferi kazanıldı.`];
  let level = state.level;
  let xp = state.xp + rewards.xp;
  while (xp >= xpToNext(level)) {
    xp -= xpToNext(level);
    level += 1;
  }
  if (level > state.level) log.push(`Kahramanın ${level}. seviyeye ulaştı.`);
  return {
    ...state,
    level,
    xp,
    gold: state.gold + rewards.gold,
    wood: state.wood + rewards.wood,
    rivets: (state.rivets ?? 0) + rewards.rivets,
    cleared: firstClear ? [...state.cleared, mission.id] : state.cleared,
    gear: rewards.gear
      ? {
          ...state.gear,
          owned: [...state.gear.owned, rewards.gear],
          upgrades: { ...state.gear.upgrades, [rewards.gear]: 0 },
        }
      : state.gear,
    battle: { ...battle, status: "won", rewards, log },
    notice: "",
  };
}

function combatTargets(enemies, skill, targetId) {
  const living = enemies.filter((enemy) => enemy.hp > 0);
  if (skill.target === "self") return [];
  if (skill.target === "all") return living;
  return [living.find((enemy) => enemy.id === targetId) ?? living[0]];
}

function enemyTurn(battle, skillId, targetId) {
  for (const enemy of battle.enemies) {
    if (enemy.hp <= 0) continue;
    let damage = enemy.intentDamage;
    if (skillId === "guard") damage = Math.ceil(damage / 2);
    if (skillId === "knightSmite" && enemy.id === targetId) {
      damage = Math.round(damage * 0.6);
      battle.log.push(`${SKILL_DATA.knightSmite.name}, ${enemy.name} hedefinin karşı saldırısını zayıflattı.`);
    }
    if (skillId === "mageNova" && enemy.intent === "heavy") {
      damage = Math.round(damage * 0.7);
      battle.log.push(`${SKILL_DATA.mageNova.name}, ${enemy.name} hedefinin ağır saldırısını zayıflattı.`);
    }
    const frontDamage = Math.min(damage, battle.frontHp);
    const heroDamage = Math.min(damage - frontDamage, battle.heroHp);
    const results = [];
    if (frontDamage > 0) results.push(`ön hatta ${frontDamage}`);
    if (heroDamage > 0) results.push(`kahramana ${heroDamage}`);
    battle.frontHp -= frontDamage;
    battle.heroHp -= heroDamage;
    battle.log.push(`${enemy.name} ${results.join(", ")} hasar verdi.`);
    if (battle.heroHp === 0) break;
  }
}

function battleAction(state, skillId, targetId) {
  const battle = state.battle;
  if (!battle || battle.status !== "active") return state;
  const skill = heroSkills(state).find((candidate) => candidate.id === skillId);
  if (!skill) return state;
  if ((battle.cooldowns[skillId] ?? 0) > 0) return notice(state, "Yeteneğin bekleme süresi devam ediyor.");
  if (battle.focus < skill.cost) return notice(state, "Bu yetenek için yeterli odak yok.");

  const hero = heroStats(state);
  const next = {
    ...battle,
    focus: Math.min(battle.focusMax, battle.focus - skill.cost + (skill.focusGain ?? 0)),
    cooldowns: Object.fromEntries(
      Object.entries(battle.cooldowns)
        .filter(([, remaining]) => remaining > 1)
        .map(([id, remaining]) => [id, remaining - 1]),
    ),
    enemies: battle.enemies.map((enemy) => ({ ...enemy })),
    log: [...battle.log],
  };
  if (skill.cooldown > 0) next.cooldowns[skillId] = skill.cooldown;

  const targets = combatTargets(next.enemies, skill, targetId);
  if (skill.target === "self") next.log.push("Sipere geçtin. Bu tur alınan hasar yarıya indi.");
  for (const enemy of targets) {
    const finishingShot = skillId === "archerPierce" && enemy.hp <= enemy.maxHp * 0.4;
    const multiplier = finishingShot ? skill.multiplier * 1.25 : skill.multiplier;
    const damage = Math.min(enemy.hp, Math.round(hero.attack * multiplier));
    if (finishingShot) next.log.push(`Nemikay yıpranan hedefi yakaladı. ${skill.name} %25 güçlendi.`);
    enemy.hp -= damage;
    next.log.push(`${skill.name}, ${enemy.name} hedefine ${damage} hasar verdi.`);
  }

  const support = next.enemies.find((enemy) => enemy.hp > 0 && enemy.id === targets[0]?.id)
    ?? next.enemies.find((enemy) => enemy.hp > 0);
  if (support && next.frontHp > 0) {
    const fighters = Math.ceil(next.frontHp / hero.troopHp);
    const damage = Math.min(support.hp, fighters * hero.troopAttack);
    support.hp -= damage;
    next.log.push(`Nöbetçiler ${support.name} hedefine ${damage} hasar verdi.`);
  }

  if (next.enemies.every((enemy) => enemy.hp === 0)) return winBattle(state, next);
  enemyTurn(next, skillId, targets[0]?.id);
  if (next.heroHp === 0) {
    next.status = "lost";
    next.log.push("Bakıryaka'ya geri çekildin. Nöbetçiler bir sonraki sefere hazır.");
  } else {
    next.turn += 1;
    next.enemies = next.enemies.map((enemy) => enemyIntent(enemy, next.turn));
  }
  return { ...state, battle: next, notice: "" };
}

export function dispatch(state, action) {
  if (state.battle?.status === "active" && PREPARATION_ACTIONS.has(action.type)) {
    return notice(state, "Bu işlem için önce açık savaşı tamamla ya da geri çekil.");
  }
  switch (action.type) {
    case "START_BATTLE":
      return startBattle(state, action.missionId);
    case "BATTLE_ACTION":
      return battleAction(state, action.skillId, action.targetId);
    case "LEAVE_BATTLE":
      return { ...state, battle: null, notice: state.battle?.status === "active" ? "Seferden geri çekildin." : "" };
    case "SELECT_CLASS":
      return selectClass(state, action.classId);
    case "UPGRADE_BUILDING":
      return upgradeBuilding(state, action.buildingId, action.now);
    case "COLLECT_PRODUCTION":
      return collectProduction(state, action.now);
    case "TRAIN_TROOP":
      return trainTroop(state);
    case "EQUIP_GEAR":
      return equipGear(state, action.gearId);
    case "UPGRADE_GEAR":
      return upgradeGear(state, action.gearId);
    default:
      return state;
  }
}
