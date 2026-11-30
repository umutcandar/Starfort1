export const CLASSES = {
  knight: {
    id: "knight",
    name: "Şövalye",
    title: "Demir Kalkan Muhafızı",
    defaultHeroName: "Alparslan",
    portrait: "./assets/kalkanli.webp",
    sprite: "./assets/sprite-kalkanli.webp",
    accent: "#f59e0b",
    element: "fire",
    description: "Kalkanıyla ağır darbeleri karşılar, ardından karşı saldırıya geçer. Yüksek canıyla ön cephede dayanır.",
    base: { hp: 540, atk: 70, def: 40, crit: 12, spd: 100 },
    growth: { hp: 65, atk: 10, def: 6 },
    skills: [
      {
        id: "k_slash", name: "Kılıç Darbesi", hotkey: "1", icon: "⚔",
        cost: 0, rageGain: 24, cooldown: 0, target: "enemy", mult: 1.0, perLvl: 0.08, qte: false, vfx: "slash", sfx: "slash",
        desc: "Temel yakın dövüş darbesi. +24 Öfke kazandırır.",
      },
      {
        id: "k_bash", name: "Yargı Darbesi", hotkey: "2", icon: "🛡",
        cost: 30, rageGain: 0, cooldown: 2, target: "enemy", mult: 1.75, perLvl: 0.14, qte: true, vfx: "slash", sfx: "slash",
        effect: "weaken", shieldBreaker: true,
        desc: "Tek hedefe ağır kalkan darbesi. Hedefin sonraki saldırısını %35 zayıflatır ve Bazalt Kabuk’a ek hasar verir.",
      },
      {
        id: "k_whirl", name: "Kasırga Kılıcı", hotkey: "3", icon: "🌀",
        cost: 45, rageGain: 0, cooldown: 3, target: "all", mult: 1.28, perLvl: 0.11, qte: true, vfx: "aoe_fire", sfx: "slash",
        effect: "burn",
        desc: "Tüm düşman hattını biçen alevli kasırga. 2 tur Yanık hasarı bırakır.",
      },
      {
        id: "k_aegis", name: "Kutsal Zırh", hotkey: "4", icon: "✨",
        cost: 35, rageGain: 0, cooldown: 3, target: "self", mult: 0.18, perLvl: 0.025, qte: false, vfx: "shield", sfx: "heal",
        effect: "shield_heal",
        desc: "2 hamle hasarı %45 azaltır, can yeniler ve ilk ağır darbeye karşılık verir.",
      },
      {
        id: "k_ulti", name: "Delphic Yıkım", hotkey: "5", icon: "🔥",
        cost: 100, rageGain: 0, cooldown: 4, target: "all", mult: 2.45, perLvl: 0.2, qte: true, vfx: "ulti_fire", sfx: "ulti",
        isUlti: true,
        desc: "UYANIŞ: Gökten düşen antik kılıçlarla tüm düşmanlara yıkıcı hasar verir.",
      },
    ],
  },
  mage: {
    id: "mage",
    name: "Büyücü",
    title: "Fırtına ve Kadim Ateş Ustası",
    defaultHeroName: "Liyersa",
    portrait: "./assets/akimci.webp",
    sprite: "./assets/sprite-akimci.webp",
    accent: "#38bdf8",
    element: "ice",
    description: "Buz Mızrağı ile düşmanın sırasını geciktirir. Alan büyüleriyle saldırır, kahramanı ve ön hattı iyileştirir.",
    base: { hp: 445, atk: 84, def: 28, crit: 16, spd: 108 },
    growth: { hp: 50, atk: 13, def: 4 },
    skills: [
      {
        id: "m_bolt", name: "Yıldırım Oku", hotkey: "1", icon: "⚡",
        cost: 0, rageGain: 25, cooldown: 0, target: "enemy", mult: 1.0, perLvl: 0.08, qte: false, vfx: "lightning", sfx: "magic",
        desc: "Hızlı yıldırım büyüsü. +25 Öfke kazandırır.",
      },
      {
        id: "m_lance", name: "Buz Mızrağı", hotkey: "2", icon: "❄",
        cost: 30, rageGain: 0, cooldown: 2, target: "enemy", mult: 1.9, perLvl: 0.15, qte: true, vfx: "lightning", sfx: "magic",
        effect: "chill", shieldBreaker: true,
        desc: "Tek hedefi donduran keskin buz mızrağı. Hasarını %35 azaltır, sırasını geciktirir ve Çan Titanı’nın hazırlığını keser.",
      },
      {
        id: "m_storm", name: "Fırtına Halkası", hotkey: "3", icon: "🌩",
        cost: 45, rageGain: 0, cooldown: 3, target: "all", mult: 1.42, perLvl: 0.12, qte: true, vfx: "aoe_lightning", sfx: "magic",
        desc: "Tüm düşmanların üzerine zincirleme yıldırım indirir.",
      },
      {
        id: "m_heal", name: "Işık Yenilemesi", hotkey: "4", icon: "💚",
        cost: 35, rageGain: 0, cooldown: 3, target: "self", mult: 0.28, perLvl: 0.03, qte: false, vfx: "heal", sfx: "heal",
        effect: "big_heal",
        desc: "Kahramanı ve ön hat birliğini yüksek oranda iyileştirir.",
      },
      {
        id: "m_ulti", name: "Gök Gürültüsü Kıyameti", hotkey: "5", icon: "☄",
        cost: 100, rageGain: 0, cooldown: 4, target: "all", mult: 2.6, perLvl: 0.22, qte: true, vfx: "ulti_lightning", sfx: "ulti",
        isUlti: true,
        desc: "UYANIŞ: Kadim fırtına çağırarak tüm düşmanlara devasa büyü hasarı indirir.",
      },
    ],
  },
  archer: {
    id: "archer",
    name: "Okçu",
    title: "Gölge Nişancısı",
    defaultHeroName: "Nemikay",
    portrait: "./assets/sapanci.webp",
    sprite: "./assets/sprite-sapanci.webp",
    accent: "#34d399",
    element: "wind",
    description: "Kritik vuruşlarla hedefi zayıflatır. Düşük canlı düşmanı Zırh Delici ile bitirerek yeniden Öfke kazanır.",
    base: { hp: 480, atk: 78, def: 32, crit: 24, spd: 122 },
    growth: { hp: 56, atk: 12, def: 5 },
    skills: [
      {
        id: "a_shot", name: "Hızlı Atış", hotkey: "1", icon: "🏹",
        cost: 0, rageGain: 26, cooldown: 0, target: "enemy", mult: 1.0, perLvl: 0.08, qte: false, vfx: "arrow", sfx: "arrow",
        desc: "Keskin nişancı atışı. +26 Öfke kazandırır.",
      },
      {
        id: "a_snipe", name: "Zırh Delici", hotkey: "2", icon: "🎯",
        cost: 28, rageGain: 0, cooldown: 2, target: "enemy", mult: 1.82, perLvl: 0.15, qte: true, vfx: "arrow", sfx: "arrow",
        effect: "execute", shieldBreaker: true,
        desc: "Canı %45 veya altındaki hedefe %35 ek hasar verir. Bu hedefi bitirirsen +18 Öfke kazanırsın.",
      },
      {
        id: "a_rain", name: "Ok Yağmuru", hotkey: "3", icon: "🌧",
        cost: 42, rageGain: 0, cooldown: 3, target: "all", mult: 1.35, perLvl: 0.11, qte: true, vfx: "aoe_arrow", sfx: "arrow",
        effect: "poison",
        desc: "Tüm düşmanlara zehirli ok yağmuru yağdırır ve 2 tur Zehir bırakır.",
      },
      {
        id: "a_focus", name: "Avcı Gözü", hotkey: "4", icon: "👁",
        cost: 30, rageGain: 0, cooldown: 3, target: "self", mult: 0.4, perLvl: 0.03, qte: false, vfx: "shield", sfx: "heal",
        effect: "crit_buff",
        desc: "2 hamle +%40 kritik ve +20 Öfke verir. Ardından Zırh Delici, Çan Titanı’nın hazırlığını kesebilir.",
      },
      {
        id: "a_ulti", name: "Yıldız Düşüşü", hotkey: "5", icon: "🌠",
        cost: 100, rageGain: 0, cooldown: 4, target: "all", mult: 2.52, perLvl: 0.21, qte: true, vfx: "ulti_arrow", sfx: "ulti",
        isUlti: true,
        desc: "UYANIŞ: Gökten inen enerji oklarıyla tüm rakipleri delip geçer.",
      },
    ],
  },
};

export const BUILDINGS = {
  keep: {
    id: "keep", name: "Belediye Binası", icon: "🏰", maxLevel: 15, x: 44.10885, y: 19.02232, w: 12.55981, h: 18.06589,
    baseCost: { gold: 350, crystal: 40 },
    desc: "Şehrin kalbi. Diğer binaların maksimum seviyesini belirler ve her seviyede Kahraman Can + Saldırı verir.",
    modalTab: "city",
  },
  forge: {
    id: "forge", name: "Demirci", icon: "⚒", maxLevel: 15, requiresKeep: true, x: 66.95574, y: 27.78959, w: 9.44976, h: 13.28374,
    baseCost: { gold: 300, crystal: 50 },
    desc: "Ekipmanları +20'ye kadar güçlendir, Taş (Gem) yükselt ve Efsanevi eşyalar sentezle.",
    modalTab: "forge",
  },
  barracks: {
    id: "barracks", name: "Kışla", icon: "🛡", maxLevel: 15, requiresKeep: true, x: 75.00000, y: 42.61424, w: 10.46651, h: 14.13390,
    baseCost: { gold: 280, daru: 60 },
    desc: "4 farklı asker sınıfını eğit, birlik kapasitesini artır ve askerlerini yıldız yükseltmeyle evrimleştir.",
    modalTab: "barracks",
  },
  academy: {
    id: "academy", name: "Akademi", icon: "📜", maxLevel: 15, requiresKeep: true, x: 42.19498, y: 43.62380, w: 7.71531, h: 18.06589,
    baseCost: { gold: 320, crystal: 70 },
    desc: "Kristal ile kalıcı savaş teknolojileri araştır ve başlangıç Öfkesini artır.",
    modalTab: "academy",
  },
  treasury: {
    id: "treasury", name: "Hazine & Maden", icon: "💰", maxLevel: 15, requiresKeep: true, x: 24.64115, y: 36.55685, w: 11.00478, h: 15.09033,
    baseCost: { gold: 240, crystal: 30 },
    desc: "Zamanla otomatik Altın, Daru ve Kristal üretir. Seviye arttıkça vergi geliri katlanır.",
    modalTab: "city",
  },
  farm: {
    id: "farm", name: "Çiftlik", icon: "🌾", maxLevel: 10, requiresKeep: true, x: 32.80502, y: 62.43358, w: 11.24402, h: 11.47715,
    baseCost: { gold: 260, daru: 40 },
    desc: "Tarlalara Altın, Daru, Kristal ve XP tohumları ek; olgunlaşınca hasat et!",
    modalTab: "farm",
  },
  shop: {
    id: "shop", name: "Pazar", icon: "🏪", maxLevel: 1, x: 67.52392, y: 62.38045, w: 9.56938, h: 11.15834,
    desc: "Nadir, Destansı ve Efsanevi ekipmanlar, Taşlar ve geliştirme malzemeleri satın al.",
    modalTab: "shop",
    isPortal: true,
  },
  gate: {
    id: "gate", name: "Savaş Kapısı", icon: "⚔", maxLevel: 1, x: 52.63158, y: 77.47078, w: 7.47608, h: 10.09564,
    desc: "Tekli Zindanlar, Yeraltı Labirenti, Dünya Boss'u ve Kişisel Arena!",
    modalTab: "campaign",
    isPortal: true,
  },
};

export const FARM_CROPS = {
  // Verimler hazine üretimiyle aynı mertebede; çiftlik aktif bir takviye, ana kaynak değil.
  gold_seed: { id: "gold_seed", name: "Altın Başağı", icon: "🌾", growSec: 30, cost: { gold: 25 }, yield: { gold: 35 }, desc: "30 sn'de 35 Altın verir." },
  daru_seed: { id: "daru_seed", name: "Daru Fidanı", icon: "🪻", growSec: 35, cost: { gold: 45 }, yield: { daru: 10 }, desc: "35 sn'de 10 Daru verir." },
  crystal_seed: { id: "crystal_seed", name: "Kristal Çiçeği", icon: "💠", growSec: 35, cost: { gold: 55 }, yield: { crystal: 7 }, desc: "35 sn'de 7 Kristal verir." },
  xp_seed: { id: "xp_seed", name: "Bilgelik Meyvesi", icon: "🍎", growSec: 40, cost: { gold: 65 }, yield: { xp: 20 }, desc: "40 sn'de 20 Kahraman XP verir." },
};

export const TROOPS = {
  guard: {
    id: "guard", name: "Kalkanlı Muhafız", role: "Ön Hat Tank", unlockBarracks: 1,
    sprite: "./assets/sprite-guard.webp", portrait: "./assets/guard.webp",
    hp: 95, atk: 15, def: 14, spd: 86, cost: { gold: 90, daru: 25 },
    element: "water",
    passive: "Gelen hasarın %18'ini bloklar ve %15 diken hasarı yansıtır.",
  },
  knight: {
    id: "knight", name: "Mızraklı Şövalye", role: "Ön Hat Savaşçı", unlockBarracks: 2,
    sprite: "./assets/sprite-kalkanli.webp", portrait: "./assets/kalkanli.webp",
    hp: 120, atk: 26, def: 11, spd: 104, cost: { gold: 150, daru: 45 },
    element: "fire",
    passive: "Canı %50'nin üstündeki düşmanlara +%35 mızrak hücumu hasarı verir.",
  },
  priest: {
    id: "priest", name: "Koru Rahibi", role: "Destek / Şifacı", unlockBarracks: 3,
    sprite: "./assets/sprite-akimci.webp", portrait: "./assets/akimci.webp",
    hp: 90, atk: 18, def: 9, spd: 95, cost: { gold: 200, daru: 65 },
    element: "light",
    passive: "Her tur kahramanın canını %7 yeniler ve 1 zehir/yanık etkisini temizler.",
  },
  ranger: {
    id: "ranger", name: "Gölge Okçusu", role: "Yüksek Kritik", unlockBarracks: 4,
    sprite: "./assets/sprite-sapanci.webp", portrait: "./assets/sapanci.webp",
    hp: 100, atk: 36, def: 9, spd: 116, cost: { gold: 260, daru: 90 },
    element: "dark",
    passive: "%32 kritik şansı ile hedef zırhının %40'ını deler.",
  },
};

export const ACADEMY_TECHS = {
  might: { id: "might", name: "Kılıç Ustalığı", icon: "⚔", maxLevel: 15, stat: "atk", perLevel: 14, baseCrystal: 55, desc: "Kahraman Saldırısını kalıcı olarak artırır." },
  vitality: { id: "vitality", name: "Yaşam Pınarı", icon: "❤", maxLevel: 15, stat: "hp", perLevel: 85, baseCrystal: 50, desc: "Kahraman Maksimum Canını kalıcı olarak artırır." },
  armor: { id: "armor", name: "Çelik İrade", icon: "🛡", maxLevel: 15, stat: "def", perLevel: 9, baseCrystal: 45, desc: "Kahraman Savunmasını kalıcı olarak artırır." },
  precision: { id: "precision", name: "Ölümcül Odak", icon: "🎯", maxLevel: 12, stat: "crit", perLevel: 2, baseCrystal: 65, desc: "Kritik Vuruş Şansını kalıcı olarak artırır." },
  economy: { id: "economy", name: "Altın Simyası", icon: "💰", maxLevel: 12, stat: "goldPct", perLevel: 12, baseCrystal: 40, desc: "Şehir vergisi ve savaş altın kazancını artırır." },
  fury: { id: "fury", name: "Öfke Akışı", icon: "🔥", maxLevel: 10, stat: "startRage", perLevel: 5, baseCrystal: 70, desc: "Savaşa daha yüksek başlangıç Öfkesi ile girmeni sağlar." },
};

export const WING_TIERS = [
  { level: 0, name: "Kanat Yok", icon: "—", atk: 0, hp: 0, def: 0, crit: 0, cost: { crystal: 150, diamonds: 40 } },
  { level: 1, name: "Gölge Tüyü Kanat", icon: "🪽", atk: 24, hp: 160, def: 12, crit: 3, cost: { crystal: 320, diamonds: 80 } },
  { level: 2, name: "Altın Şafak Kanadı", icon: "✨", atk: 55, hp: 360, def: 25, crit: 6, cost: { crystal: 600, diamonds: 140 } },
  { level: 3, name: "Anka Alevi Kanadı", icon: "🔥", atk: 105, hp: 680, def: 44, crit: 10, cost: { crystal: 1100, diamonds: 240 } },
  { level: 4, name: "Astral Fırtına Kanadı", icon: "⚡", atk: 175, hp: 1150, def: 70, crit: 14, cost: { crystal: 1900, diamonds: 400 } },
  { level: 5, name: "İlahi Ejderha Kanadı", icon: "👑", atk: 280, hp: 1850, def: 110, crit: 20, cost: null },
];

export const SYLPHS = {
  iris: {
    id: "iris", name: "İris — Işık Perisi", icon: "🌟", color: "#fde047",
    unlockCost: { gold: 600, crystal: 140 },
    base: { atk: 20, hp: 140, def: 10 },
    combatDesc: "Her 2 turda kahramanı Maks. Canın %10'u kadar iyileştirir.",
    combatType: "heal",
  },
  apollo: {
    id: "apollo", name: "Apollon — Ateş Perisi", icon: "🔥", color: "#fb923c",
    unlockCost: { gold: 1200, crystal: 280, diamonds: 50 },
    base: { atk: 44, hp: 200, def: 14 },
    combatDesc: "Her 2 turda tüm düşmanlara yakıcı güneş alevi vurur.",
    combatType: "aoe",
  },
  gaia: {
    id: "gaia", name: "Gaia — Doğa Perisi", icon: "🌿", color: "#4ade80",
    unlockCost: { gold: 1800, crystal: 420, diamonds: 90 },
    base: { atk: 34, hp: 360, def: 32 },
    combatDesc: "Her 2 turda hem ön hattı iyileştirir hem +15 Öfke verir.",
    combatType: "rage_heal",
  },
  hades: {
    id: "hades", name: "Hades — Gölge Perisi", icon: "💀", color: "#c084fc",
    unlockCost: { gold: 3200, crystal: 750, diamonds: 180 },
    base: { atk: 82, hp: 440, def: 28 },
    combatDesc: "Her 2 turda en güçlü düşmana yıkıcı gölge yıldızı indirir.",
    combatType: "nuke",
  },
};

export const ASTRAL_POOL = [
  { id: "ast_white", name: "Soluk Yıldız", rarity: "common", stat: "atk", value: 12, label: "+12 Saldırı" },
  { id: "ast_vital", name: "Ay Işığı", rarity: "common", stat: "hp", value: 95, label: "+95 Can" },
  { id: "ast_iron", name: "Kaya Burcu", rarity: "rare", stat: "def", value: 22, label: "+22 Savunma" },
  { id: "ast_fury", name: "Kızıl Mars", rarity: "rare", stat: "atk", value: 30, label: "+30 Saldırı" },
  { id: "ast_crit", name: "Kartal Gözü", rarity: "epic", stat: "crit", value: 7, label: "+%7 Kritik" },
  { id: "ast_titan", name: "Titan Kalbi", rarity: "epic", stat: "hp", value: 340, label: "+340 Can" },
  { id: "ast_god_atk", name: "Kıyamet Güneşi", rarity: "legendary", stat: "atk", value: 78, label: "+78 Saldırı" },
  { id: "ast_god_crit", name: "Kader Yıldızı", rarity: "legendary", stat: "crit", value: 13, label: "+%13 Kritik" },
];

export const GEAR_SLOTS = {
  weapon: { id: "weapon", name: "Silah", icon: "⚔" },
  armor: { id: "armor", name: "Zırh", icon: "🛡" },
  helm: { id: "helm", name: "Miğfer", icon: "🪖" },
  necklace: { id: "necklace", name: "Kolye", icon: "📿" },
  ring: { id: "ring", name: "Yüzük", icon: "💍" },
  charm: { id: "charm", name: "Tılsım", icon: "🔮" },
};

export const RARITY_COLORS = {
  common: { label: "Sıradan", color: "#9ca3af", mult: 1 },
  rare: { label: "Nadir", color: "#38bdf8", mult: 1.35 },
  epic: { label: "Destansı", color: "#c084fc", mult: 1.75 },
  legendary: { label: "Efsanevi", color: "#f59e0b", mult: 2.35 },
  mythic: { label: "Mitik", color: "#f43f5e", mult: 3.1 },
};

export const ITEMS = {
  // Starter / Common
  w_iron: { id: "w_iron", name: "Demir Kılıç", slot: "weapon", rarity: "common", icon: "./assets/item-embercharm.webp", atk: 18, hp: 20, def: 2 },
  a_leather: { id: "a_leather", name: "Nöbetçi Zırhı", slot: "armor", rarity: "common", icon: "./assets/item-rootvest.webp", atk: 4, hp: 75, def: 12 },
  h_scout: { id: "h_scout", name: "Demir Miğfer", slot: "helm", rarity: "common", icon: "./assets/item-bridgehelm.webp", atk: 6, hp: 50, def: 9 },

  // Rare Set
  w_steel: { id: "w_steel", name: "Gümüş Şafak Kılıcı", slot: "weapon", rarity: "rare", icon: "./assets/item-steelbadge.webp", atk: 34, hp: 40, def: 4, crit: 2 },
  a_guard: { id: "a_guard", name: "Çelik Muhafız Zırhı", slot: "armor", rarity: "rare", icon: "./assets/item-watchseal.webp", atk: 8, hp: 135, def: 20 },
  h_crest: { id: "h_crest", name: "Tüylü Şövalye Miğferi", slot: "helm", rarity: "rare", icon: "./assets/item-bridgehelm.webp", atk: 12, hp: 95, def: 15, crit: 2 },
  n_copper: { id: "n_copper", name: "Bakır Kolye", slot: "necklace", rarity: "rare", icon: "./assets/item-amberpendant.webp", atk: 18, hp: 75, def: 7, crit: 3 },
  r_ember: { id: "r_ember", name: "Kor Yüzüğü", slot: "ring", rarity: "rare", icon: "./assets/item-bellring.webp", atk: 26, hp: 55, def: 5, crit: 4 },
  c_star: { id: "c_star", name: "Yıldız Mührü", slot: "charm", rarity: "rare", icon: "./assets/item-starmark.webp", atk: 20, hp: 90, def: 10, crit: 3 },

  // Epic Set (Destansı Set)
  w_runic: { id: "w_runic", name: "Rünlü Gazap Kılıcı", slot: "weapon", rarity: "epic", icon: "./assets/item-embercharm.webp", atk: 56, hp: 75, def: 8, crit: 5 },
  a_titan: { id: "a_titan", name: "Koru Titan Zırhı", slot: "armor", rarity: "epic", icon: "./assets/item-trailboots.webp", atk: 16, hp: 225, def: 32 },
  h_abyss: { id: "h_abyss", name: "Hiçlik Tacı", slot: "helm", rarity: "epic", icon: "./assets/item-steelbadge.webp", atk: 24, hp: 170, def: 24, crit: 4 },
  n_storm: { id: "n_storm", name: "Fırtına Kolyesi", slot: "necklace", rarity: "epic", icon: "./assets/item-amberpendant.webp", atk: 34, hp: 145, def: 14, crit: 5 },
  r_blood: { id: "r_blood", name: "Kızıl Yemin Yüzüğü", slot: "ring", rarity: "epic", icon: "./assets/item-rivets.webp", atk: 44, hp: 110, def: 10, crit: 7 },
  c_eclipse: { id: "c_eclipse", name: "Tutulma Tılsımı", slot: "charm", rarity: "epic", icon: "./assets/item-echocharm.webp", atk: 38, hp: 155, def: 16, crit: 6 },
  h_deepwatch: { id: "h_deepwatch", name: "Derin Nöbet Miğferi", slot: "helm", rarity: "epic", icon: "./assets/item-bridgehelm.webp", atk: 21, hp: 255, def: 39, crit: 3 },
  r_deepflame: { id: "r_deepflame", name: "Köz Damarı Yüzüğü", slot: "ring", rarity: "epic", icon: "./assets/item-bellring.webp", atk: 58, hp: 105, def: 8, crit: 10 },
  n_labward: { id: "n_labward", name: "Labirent Yıldızı", slot: "necklace", rarity: "legendary", icon: "./assets/item-amberpendant.webp", atk: 55, hp: 240, def: 29, crit: 8 },

  w_vanguard: { id: "w_vanguard", name: "Öncü Kılıcı", slot: "weapon", rarity: "epic", icon: "./assets/item-embercharm.webp", atk: 64, hp: 80, def: 10, crit: 4 },
  a_vanguard: { id: "a_vanguard", name: "Öncü Zırhı", slot: "armor", rarity: "rare", icon: "./assets/item-watchseal.webp", atk: 10, hp: 190, def: 28, crit: 1 },
  w_conduit: { id: "w_conduit", name: "Rezonans Asası", slot: "weapon", rarity: "epic", icon: "./assets/item-starmark.webp", atk: 64, hp: 80, def: 8, crit: 6 },
  n_conduit: { id: "n_conduit", name: "Rezonans Kolyesi", slot: "necklace", rarity: "rare", icon: "./assets/item-amberpendant.webp", atk: 28, hp: 115, def: 11, crit: 4 },
  w_hunter: { id: "w_hunter", name: "İz Sürücü Yayı", slot: "weapon", rarity: "epic", icon: "./assets/item-rivets.webp", atk: 62, hp: 72, def: 8, crit: 7 },
  r_hunter: { id: "r_hunter", name: "İz Sürücü Yüzüğü", slot: "ring", rarity: "rare", icon: "./assets/item-bellring.webp", atk: 36, hp: 84, def: 7, crit: 6 },

  // Legendary Set (Efsanevi Set)
  w_legend: { id: "w_legend", name: "Efsanevi Güneş Kıran", slot: "weapon", rarity: "legendary", icon: "./assets/item-embercharm.webp", atk: 105, hp: 150, def: 16, crit: 10 },
  a_legend: { id: "a_legend", name: "Ejderha Pulu Zırh", slot: "armor", rarity: "legendary", icon: "./assets/item-watchseal.webp", atk: 32, hp: 410, def: 56, crit: 4 },
  h_legend: { id: "h_legend", name: "Hükümdar Miğferi", slot: "helm", rarity: "legendary", icon: "./assets/item-bridgehelm.webp", atk: 44, hp: 300, def: 42, crit: 6 },
  n_legend: { id: "n_legend", name: "Göklerin Kolyesi", slot: "necklace", rarity: "legendary", icon: "./assets/item-amberpendant.webp", atk: 62, hp: 250, def: 24, crit: 8 },
  r_legend: { id: "r_legend", name: "Ölümsüzlük Yüzüğü", slot: "ring", rarity: "legendary", icon: "./assets/item-bellring.webp", atk: 76, hp: 200, def: 18, crit: 11 },
  c_dragon: { id: "c_dragon", name: "Kadim Ejderha Kalbi", slot: "charm", rarity: "legendary", icon: "./assets/item-starmark.webp", atk: 68, hp: 310, def: 28, crit: 10 },

  // Mythic Craftable Set (Demirci Sentezi)
  w_mythic: { id: "w_mythic", name: "Kıyamet Alevi Kılıcı", slot: "weapon", rarity: "mythic", icon: "./assets/item-embercharm.webp", atk: 185, hp: 280, def: 28, crit: 15 },
  a_mythic: { id: "a_mythic", name: "Ölümsüz Titan Zırhı", slot: "armor", rarity: "mythic", icon: "./assets/item-watchseal.webp", atk: 58, hp: 720, def: 96, crit: 7 },
  c_mythic: { id: "c_mythic", name: "Göklerin Kalbi Tılsımı", slot: "charm", rarity: "mythic", icon: "./assets/item-echocharm.webp", atk: 120, hp: 540, def: 48, crit: 16 },
};

export const CLASS_SETS = {
  knight: { name: "Öncü Seti", weapon: "w_vanguard", rewardPiece: "a_vanguard", counterMultiplier: 1.35, desc: "Kalkan Karşılığı %35 daha sert vurur." },
  mage: { name: "Rezonans Seti", weapon: "w_conduit", rewardPiece: "n_conduit", interruptRage: 18, desc: "Buz Mızrağı bir boss hazırlığını kestiğinde 18 Öfke geri kazanırsın." },
  archer: { name: "İz Sürücü Seti", weapon: "w_hunter", rewardPiece: "r_hunter", executeRage: 12, desc: "Zırh Delici ile yaptığın infaz toplam 30 Öfke kazandırır." },
};

export const CLASS_SET_COST = { gold: 1750, crystal: 380 };

export const LABYRINTH_FORGE_LEVEL = 3;
export const LABYRINTH_REWARDS = { h_deepwatch: 7, r_deepflame: 9, n_labward: 12 };

export const LABYRINTH_ENCOUNTERS = [
  {
    name: "Pusu Geçidi", tip: "Akıncı çabuk oynar. Önce onu hedef al.",
    enemies: [
      { id: "lab_guard", name: "Derinlik Bekçisi", sprite: "./assets/sprite-guard.webp", hp: 250, atk: 40, def: 12, spd: 88, heavyEvery: 3 },
      { id: "lab_raider", name: "Gölge Akıncısı", sprite: "./assets/sprite-smuggler.webp", hp: 205, atk: 52, def: 8, spd: 132, heavyEvery: 3 },
    ],
  },
  {
    name: "Kalkan Hattı", tip: "Kalkanlılardan biri kalkanını yeniler. Tek hedefe odaklan.",
    enemies: [
      { id: "lab_shield", name: "Taş Kabuklu", sprite: "./assets/sprite-shellbeast.webp", hp: 305, atk: 41, def: 19, spd: 88, heavyEvery: 2, shieldPct: 20, bossTrait: "shield" },
      { id: "lab_spear", name: "Zırhlı Mızrakçı", sprite: "./assets/sprite-guard.webp", hp: 225, atk: 48, def: 14, spd: 104, heavyEvery: 3, shieldPct: 12 },
    ],
  },
  {
    name: "Zehir Kuyusu", tip: "Sürüngenlerin ağır saldırıları zehirler. Şifacı birlik durumu temizleyebilir.",
    enemies: [
      { id: "lab_viper", name: "Kuyu Sürüngeni", sprite: "./assets/sprite-reedcreature.webp", hp: 195, atk: 45, def: 7, spd: 116, heavyEvery: 2, bossTrait: "poison" },
      { id: "lab_spore", name: "Spor Avcısı", sprite: "./assets/sprite-kalkanli.webp", hp: 265, atk: 47, def: 12, spd: 102, heavyEvery: 2, bossTrait: "poison" },
    ],
  },
  {
    name: "Köz Ocağı", tip: "Üç düşman birlikte gelir. Alan becerisi için Öfke biriktir.",
    enemies: [
      { id: "lab_cinder", name: "Köz Ateşçisi", sprite: "./assets/sprite-sapanci.webp", hp: 182, atk: 42, def: 7, spd: 108, heavyEvery: 3, bossTrait: "burn" },
      { id: "lab_runner", name: "Köz Koşucusu", sprite: "./assets/sprite-akimci.webp", hp: 175, atk: 38, def: 6, spd: 123, heavyEvery: 3 },
      { id: "lab_bulwark", name: "Ocak Muhafızı", sprite: "./assets/sprite-crab.webp", hp: 210, atk: 44, def: 12, spd: 87, heavyEvery: 3 },
    ],
  },
];

export const LABYRINTH_BOSSES = [
  { id: "lab_basalt", name: "Taş Yeminli", sprite: "./assets/sprite-shellbeast.webp", mechanic: "basalt" },
  { id: "lab_ember", name: "Köz Hükümdarı", sprite: "./assets/sprite-clayshell.webp", mechanic: "ember" },
  { id: "lab_eclipse", name: "Mühür Muhafızı", sprite: "./assets/sprite-shellbeast.webp", mechanic: "eclipse" },
  { id: "lab_bell", name: "Kör Çancı", sprite: "./assets/sprite-clayshell.webp", mechanic: "bell" },
];

export const SHOP_OFFERS = [
  { id: "sh_w_steel", itemId: "w_steel", cost: { gold: 650 } },
  { id: "sh_a_guard", itemId: "a_guard", cost: { gold: 700 } },
  { id: "sh_h_crest", itemId: "h_crest", cost: { gold: 650 } },
  { id: "sh_c_star", itemId: "c_star", cost: { gold: 800 } },
  { id: "sh_h_abyss", itemId: "h_abyss", cost: { gold: 1800, crystal: 320 } },
  { id: "sh_n_storm", itemId: "n_storm", cost: { gold: 2000, crystal: 360 } },
  { id: "sh_r_blood", itemId: "r_blood", cost: { gold: 2200, diamonds: 80 } },
  { id: "sh_a_legend", itemId: "a_legend", cost: { crystal: 950, diamonds: 240 } },
  { id: "sh_h_legend", itemId: "h_legend", cost: { crystal: 850, diamonds: 210 } },
  { id: "sh_n_legend", itemId: "n_legend", cost: { crystal: 900, diamonds: 220 } },
  { id: "sh_r_legend", itemId: "r_legend", cost: { crystal: 1000, diamonds: 260 } },
];

export const GEMS = {
  ruby: { id: "ruby", name: "Yakut Taşı", color: "#ef4444", stat: "atk", baseVal: 18, baseCost: 150, label: "Saldırı" },
  sapphire: { id: "sapphire", name: "Safir Taşı", color: "#3b82f6", stat: "hp", baseVal: 120, baseCost: 150, label: "Can" },
  emerald: { id: "emerald", name: "Zümrüt Taşı", color: "#10b981", stat: "crit", baseVal: 4, baseCost: 180, label: "Kritik %" },
  topaz: { id: "topaz", name: "Topaz Taşı", color: "#f59e0b", stat: "def", baseVal: 14, baseCost: 150, label: "Savunma" },
};

export const BOSS_MECHANICS = {
  basalt: {
    name: "Bazalt Hücumu",
    icon: "🛡",
    preview: "Golem taş kabuğa kapanır. Kabuğu kırınca hücum durur ve bir saldırılık açık yakalarsın.",
    hint: "Kabuğu kırmak için ikinci becerini kullan. Kıramıyorsan Savun.",
    shieldPct: 0.28, power: 2.4, target: "front",
  },
  bell: {
    name: "Çan Dalgası",
    icon: "🔔", power: 2.65, target: "party", interruptible: true,
    preview: "Titan çanı kaldırdığında hem kahramana hem ön hatta saldırır. Hazırlığı kesebilir ya da Savun ile hasarı azaltabilirsin.",
    hint: "Bu dalga kahramanı ve birliği vurur. Savun ikisini de korur.",
    classHints: {
      knight: "Kutsal Zırh veya Savun ile dalgayı karşıla ve karşı saldırı yap.",
      mage: "Titan’ı Buz Mızrağı ile hedefle. Çan Dalgası kesilir.",
      archer: "Canı %45 veya altındayken ya da Avcı Gözü etkinken Zırh Delici dalgayı keser. Savun da hasarı azaltır.",
    },
  },
  ember: {
    name: "Kor Yağmuru", icon: "🔥", power: 1.85, target: "party", burn: true,
    preview: "Kızıl Lord iki hattı birden vurur ve kahramanı yakar. Savun hem darbeyi azaltır hem yanığı engeller.",
    hint: "Savun ile darbeyi azalt ve yanığı engelle.",
  },
  eclipse: {
    name: "Tutulma Mührü", icon: "🌘", power: 2.45, target: "hero", sealPct: 0.12,
    preview: "Hükümdar doğrudan kahramanı hedefler. Hazırlık boyunca yeterli hasar verip mührü parçala.",
    hint: "Güçlü bir vuruşla mührü parçala veya Savun ile kendini koru.",
  },
  throne: {
    name: "Tahtın Hükmü", icon: "👑", power: 2.2, target: "party", interruptible: true,
    preview: "Göklerin Titanı yarı cana kadar Kor Yağmuru hazırlar. Son evrede iki hattı vuran Tahtın Hükmü başlar.",
    hint: "Özel darbe iki hattı vurur. Hazırlığı kes veya Savun.",
  },
};

export const BOSS_GUARD = {
  id: "boss_guard", name: "Savun", hotkey: "6", cost: 0, rageGain: 18,
  cooldown: 0, target: "self", effect: "boss_guard", sfx: "block",
};

export const DUNGEONS = [
  {
    id: "d1", name: "Devrik Köprü Geçidi", region: "Koru Sınırı", recPower: 2300,
    banner: "./assets/sluice.webp", arenaBg: "./assets/spillway.webp", arenaTint: "rgba(16, 26, 38, 0.24)",
    waves: [
      [
        { id: "e1", name: "Kaya Yengeci", sprite: "./assets/sprite-crab.webp", hp: 190, atk: 34, def: 6, spd: 82, heavyEvery: 3, element: "water" },
        { id: "e2", name: "Geçit Haydutu", sprite: "./assets/sprite-smuggler.webp", hp: 220, atk: 42, def: 8, spd: 112, heavyEvery: 3, element: "wind" },
      ],
      [
        { id: "e3", name: "Köprü Kaçakçısı", sprite: "./assets/sprite-smuggler.webp", hp: 250, atk: 46, def: 9, spd: 110, heavyEvery: 3, element: "dark" },
        { id: "b1", name: "BOSS: Demir Pençe", sprite: "./assets/sprite-shellbeast.webp", hp: 410, atk: 58, def: 12, spd: 96, heavyEvery: 2, isBoss: true, bossTrait: "aoe", element: "fire" },
      ],
    ],
    rewards: { gold: 460, daru: 125, crystal: 110, xp: 155, gear: "n_copper" },
  },
  {
    id: "d2", name: "Kök Tüneli Harabeleri", region: "Karanlık Koru", recPower: 2800,
    banner: "./assets/willow.webp", arenaBg: "./assets/spillway.webp", arenaTint: "rgba(12, 34, 28, 0.34)",
    waves: [
      [
        { id: "e1", name: "Sazlık İblisi", sprite: "./assets/sprite-reedcreature.webp", hp: 310, atk: 54, def: 12, spd: 118, heavyEvery: 3, bossTrait: "poison", element: "wind" },
        { id: "e2", name: "Zırhlı Gözcü", sprite: "./assets/sprite-guard.webp", hp: 360, atk: 58, def: 16, spd: 92, heavyEvery: 3, element: "water" },
      ],
      [
        { id: "e3", name: "Kök Sürüngeni", sprite: "./assets/sprite-reedcreature.webp", hp: 340, atk: 60, def: 14, spd: 120, heavyEvery: 3, bossTrait: "poison", element: "ice" },
        { id: "b2", name: "BOSS: Bazalt Golem", sprite: "./assets/sprite-shellbeast.webp", hp: 780, atk: 84, def: 20, spd: 98, heavyEvery: 2, isBoss: true, mechanic: "basalt", element: "water" },
      ],
    ],
    rewards: { gold: 740, daru: 195, crystal: 170, xp: 260, gear: "r_ember" },
  },
  {
    id: "d3", name: "Çan Oyuğu Tapınağı", region: "Mor Kristal Sırtı", recPower: 3600,
    banner: "./assets/floodgate.webp", arenaBg: "./assets/bld-academy.jpg", arenaTint: "rgba(38, 16, 56, 0.34)",
    waves: [
      [
        { id: "e1", name: "Tapınak Muhafızı", sprite: "./assets/sprite-guard.webp", hp: 460, atk: 76, def: 20, spd: 98, heavyEvery: 3 },
        { id: "e2", name: "Kristal Haydut", sprite: "./assets/sprite-smuggler.webp", hp: 420, atk: 84, def: 16, spd: 124, heavyEvery: 3 },
      ],
      [
        { id: "e4", name: "Çan Bekçisi", sprite: "./assets/sprite-guard.webp", hp: 520, atk: 88, def: 22, spd: 104, heavyEvery: 3 },
        { id: "b3", name: "BOSS: Kadim Çan Titanı", sprite: "./assets/sprite-clayshell.webp", hp: 1240, atk: 120, def: 28, spd: 106, heavyEvery: 2, isBoss: true, mechanic: "bell", element: "ice" },
      ],
    ],
    rewards: { gold: 1150, daru: 300, crystal: 265, xp: 410, gear: "w_runic" },
  },
  {
    id: "d4", name: "Kızıl Hisar Zindanı", region: "Kül Vadisi", recPower: 4800,
    banner: "./assets/sluice.webp", arenaBg: "./assets/bld-forge.jpg", arenaTint: "rgba(58, 16, 16, 0.36)",
    waves: [
      [
        { id: "e1", name: "Hisar Şövalyesi", sprite: "./assets/sprite-guard.webp", hp: 680, atk: 106, def: 28, spd: 106, heavyEvery: 3 },
        { id: "e2", name: "Kül Yaratığı", sprite: "./assets/sprite-reedcreature.webp", hp: 640, atk: 118, def: 22, spd: 128, heavyEvery: 3, bossTrait: "burn" },
      ],
      [
        { id: "e3", name: "Zırhlı Dev", sprite: "./assets/sprite-shellbeast.webp", hp: 780, atk: 118, def: 32, spd: 98, heavyEvery: 3, bossTrait: "shield" },
        { id: "b4", name: "BOSS: Kızıl Lord", sprite: "./assets/sprite-clayshell.webp", hp: 1460, atk: 142, def: 36, spd: 114, heavyEvery: 2, isBoss: true, mechanic: "ember", element: "fire" },
      ],
    ],
    rewards: { gold: 1750, daru: 450, crystal: 390, xp: 600, gear: "a_titan" },
  },
  {
    id: "d5", name: "Tutulma Kulesi", region: "Gökyüzü Sınırı", recPower: 5900,
    banner: "./assets/floodgate.webp", arenaBg: "./assets/bld-keep.jpg", arenaTint: "rgba(18, 12, 52, 0.42)",
    waves: [
      [
        { id: "e1", name: "Gölge Muhafızı", sprite: "./assets/sprite-guard.webp", hp: 920, atk: 138, def: 36, spd: 112, heavyEvery: 3 },
        { id: "e2", name: "Hiçlik Canavarı", sprite: "./assets/sprite-shellbeast.webp", hp: 1020, atk: 146, def: 40, spd: 105, heavyEvery: 3, bossTrait: "shield" },
      ],
      [
        { id: "e3", name: "Ruh Avcısı", sprite: "./assets/sprite-reedcreature.webp", hp: 980, atk: 156, def: 34, spd: 134, heavyEvery: 2, bossTrait: "poison" },
        { id: "b5", name: "BOSS: Tutulma Hükümdarı", sprite: "./assets/sprite-clayshell.webp", hp: 2150, atk: 185, def: 44, spd: 120, heavyEvery: 2, isBoss: true, mechanic: "eclipse", element: "dark" },
      ],
    ],
    rewards: { gold: 2650, daru: 680, crystal: 580, xp: 920, gear: "c_eclipse" },
  },
  {
    id: "d6", name: "Kadim Ejderha Tahtı", region: "Efsane Diyarı", recPower: 7500,
    banner: "./assets/willow.webp", arenaBg: "./assets/arena-boss.jpg", arenaTint: "rgba(48, 24, 8, 0.34)",
    waves: [
      [
        { id: "e1", name: "Taht Muhafızı", sprite: "./assets/sprite-guard.webp", hp: 1320, atk: 175, def: 48, spd: 118, heavyEvery: 3, bossTrait: "shield" },
        { id: "e2", name: "Efsanevi Golem", sprite: "./assets/sprite-shellbeast.webp", hp: 1450, atk: 182, def: 52, spd: 104, heavyEvery: 3 },
      ],
      [
        { id: "e3", name: "Kadim Nöbetçi", sprite: "./assets/sprite-clayshell.webp", hp: 1500, atk: 192, def: 50, spd: 122, heavyEvery: 3, bossTrait: "burn" },
        { id: "b6", name: "BOSS: Göklerin Titanı", sprite: "./assets/sprite-clayshell.webp", hp: 3200, atk: 235, def: 58, spd: 128, heavyEvery: 2, isBoss: true, mechanic: "throne", element: "light" },
      ],
    ],
    rewards: { gold: 4500, daru: 1100, crystal: 960, xp: 1480, gear: "w_legend" },
  },
];

export const FINAL_CAMPAIGN = [
  { dungeonId: "d4", questId: "m11", title: "Hisarın Korları", brief: "Kızıl Lord’un ateş hattını yararak Tutulma Kulesi’ne giden yolu aç.", reward: { gold: 1300, crystal: 300 } },
  { dungeonId: "d5", questId: "m12", title: "Tutulmayı Dağıt", brief: "Hükümdarın mührünü parçala ve Kadim Ejderha Tahtı’na geç.", reward: { gold: 1700, crystal: 420 } },
  { dungeonId: "d6", questId: "m13", title: "Tahtın Son Hükmü", brief: "Göklerin Titanı’nı devirecek son saldırıyı yönet.", reward: { gold: 3000, crystal: 600, diamonds: 160 } },
];

export const LOADOUT_SLOTS = { boss: "Boss", arena: "Arena", expedition: "Keşif" };

export const BOSS_MASTERIES = {
  d2: { name: "Kabuk Kıran", desc: "Bazalt Kabuk’u kır ve Golem’i yen.", responses: [["stop:basalt"]], reward: { crystal: 120, diamonds: 25 } },
  d3: { name: "Çanı Susturan", desc: "Çan Dalgası’nı kes veya Savun ile karşıla, ardından Titan’ı yen.", responses: [["stop:bell", "guard:bell"]], reward: { crystal: 160, diamonds: 35 } },
  d4: { name: "Korlara Direnen", desc: "Can ya da Öfke İksiri kullanmadan Kızıl Lord’u yen.", noPotions: true, reward: { crystal: 200, diamonds: 45 } },
  d5: { name: "Mühür Yaran", desc: "Tutulma Mührü’nü hasarla parçala ve Hükümdar’ı yen.", responses: [["stop:eclipse"]], reward: { crystal: 280, diamonds: 60 } },
  d6: { name: "Taht Ustası", desc: "Kor Yağmuru’nu Savun ile karşıla. Tahtın Hükmü’nü kes ya da Savun ile karşıla ve Titan’ı yen.", responses: [["guard:ember"], ["stop:throne", "guard:throne"]], reward: { crystal: 440, diamonds: 100 } },
};

export const ARENA_RIVALS = [
  { id: "r1", rank: 40, name: "DemirBora", classId: "knight", power: 1150, hp: 580, atk: 74, def: 28, reward: { gold: 320, diamonds: 25, daru: 90 } },
  { id: "r2", rank: 25, name: "AyIşığı", classId: "mage", power: 1750, hp: 740, atk: 98, def: 32, reward: { gold: 480, diamonds: 35, daru: 140 } },
  { id: "r3", rank: 15, name: "GölgeOk", classId: "archer", power: 2550, hp: 960, atk: 126, def: 38, reward: { gold: 720, diamonds: 50, daru: 210 } },
  { id: "r4", rank: 8, name: "KızılŞövalye", classId: "knight", power: 3700, hp: 1380, atk: 154, def: 50, reward: { gold: 1080, diamonds: 75, daru: 320 } },
  { id: "r5", rank: 3, name: "FırtınaLordu", classId: "mage", power: 5200, hp: 1780, atk: 196, def: 56, reward: { gold: 1650, diamonds: 110, daru: 480 } },
  { id: "r6", rank: 1, name: "EFSANE HÜKÜMDAR", classId: "knight", power: 7400, hp: 2650, atk: 245, def: 72, reward: { gold: 2800, diamonds: 200, daru: 800, gear: "c_dragon" } },
];

export const QUESTS = [
  // Main Story
  { id: "m1", cat: "main", title: "İlk Vergini Topla", desc: "Hazine binasından şehir üretimini topla.", check: (s) => s.stats.collected >= 1, reward: { gold: 320, crystal: 70 } },
  { id: "m2", cat: "main", title: "Devrik Köprü'yü Temizle", desc: "İlk zindan seferini başarıyla tamamla.", check: (s) => s.cleared.includes("d1"), reward: { gold: 450, daru: 120, diamonds: 35 } },
  { id: "m3", cat: "main", title: "Demirci Ustası", desc: "Herhangi bir ekipmanı +2 seviyesine yükselt.", check: (s) => Object.values(s.gear.enhances).some((v) => v >= 2), reward: { gold: 420, crystal: 120 } },
  { id: "m4", cat: "main", title: "Çiftlik Hasadı", desc: "Çiftlikte tohum ekip en az 1 kez hasat et.", check: (s) => (s.stats.harvested ?? 0) >= 1, reward: { gold: 450, daru: 100, crystal: 90 } },
  { id: "m5", cat: "main", title: "Beceri Gelişimi", desc: "Kahraman becerilerinden birini Sv.2 yap.", check: (s) => Object.values(s.skillLevels ?? {}).some((v) => v >= 2), reward: { gold: 500, crystal: 130 } },
  { id: "m6", cat: "main", title: "Akademi Bilgeliği", desc: "Akademi'de toplam 3 teknoloji seviyesi araştır.", check: (s) => Object.values(s.academy).reduce((a, b) => a + b, 0) >= 3, reward: { gold: 550, crystal: 150, diamonds: 40 } },
  { id: "m7", cat: "main", title: "İlk Kanatlarını Aç", desc: "Kahraman panelinden Gölge Tüyü Kanadını aç.", check: (s) => (s.wingLevel ?? 0) >= 1, reward: { gold: 700, crystal: 200, diamonds: 50 } },
  { id: "m8", cat: "main", title: "Peri Yoldaşlığı", desc: "En az bir Peri (Sylph) uyandır.", check: (s) => (s.sylphs?.owned?.length ?? 0) >= 1, reward: { gold: 800, daru: 220, diamonds: 60 } },
  { id: "m9", cat: "main", title: "Çan Oyuğu Fatihi", desc: "Çan Oyuğu Tapınağı zindanını tamamla.", check: (s) => s.cleared.includes("d3"), reward: { gold: 1300, daru: 350, diamonds: 100 } },
  ...FINAL_CAMPAIGN.map((chapter) => ({
    id: chapter.questId, cat: "main", title: chapter.title, desc: chapter.brief, reward: chapter.reward,
    check: (state) => state.cleared.includes(chapter.dungeonId),
  })),
  { id: "m10", cat: "main", title: "Efsane Hükümdar", desc: "Kişisel Arena'da #1 sıraya yüksel.", check: (s) => s.arenaRank <= 1, reward: { gold: 3000, crystal: 800, diamonds: 250 } },

  // Daily Quests (Grant activity points!)
  { id: "day1", cat: "daily", activity: 25, title: "Günlük Vergi", desc: "Şehir üretimini en az 1 kez topla.", check: (s) => (s.daily.collected ?? 0) >= 1, reward: { gold: 250, crystal: 50 } },
  { id: "day2", cat: "daily", activity: 25, title: "Günlük Savaş", desc: "2 savaş kazan (Zindan, Labirent veya Arena).", check: (s) => (s.daily.battles ?? 0) >= 2, reward: { gold: 380, daru: 110, diamonds: 25 } },
  { id: "day3", cat: "daily", activity: 25, title: "Günlük Geliştirme", desc: "Bina, ekipman, beceri veya akademi yükselt.", check: (s) => (s.daily.upgrades ?? 0) >= 2, reward: { gold: 320, crystal: 95 } },
  { id: "day4", cat: "daily", activity: 25, title: "Dünya Boss'una Meydan Oku", desc: "Dünya Boss'una en az 1 kez saldır.", check: (s) => (s.daily.worldBoss ?? 0) >= 1, reward: { gold: 500, diamonds: 40 } },

  // Achievements
  { id: "ach1", cat: "ach", title: "Yükselen Güç (3.000 SG)", desc: "3.000 Savaş Gücüne ulaş.", check: (s, stats) => stats.power >= 3000, reward: { diamonds: 60, crystal: 180 } },
  { id: "ach2", cat: "ach", title: "Savaş Lordu (5.000 SG)", desc: "5.000 Savaş Gücüne ulaş.", check: (s, stats) => stats.power >= 5000, reward: { diamonds: 140, crystal: 420 } },
  { id: "ach3", cat: "ach", title: "Labirent Kâşifi", desc: "Yeraltı Labirenti’nin 5. katını tamamla.", check: (s) => (s.labyrinthFloor ?? 1) >= 6, reward: { gold: 1200, diamonds: 90 } },
  { id: "ach4", cat: "ach", title: "Yıldız Falcısı", desc: "En az 3 Astral Yıldız kuşan.", check: (s) => (s.astrals?.equipped?.length ?? 0) >= 3, reward: { gold: 900, crystal: 240 } },
  { id: "ach5", cat: "ach", title: "Efsane Güç (10.000 SG)", desc: "10.000 Savaş Gücüne ulaş.", check: (s, stats) => stats.power >= 10000, reward: { diamonds: 300, crystal: 900 } },
  { id: "ach6", cat: "ach", title: "Zindan Fatihi (50 Zafer)", desc: "Toplam 50 savaş kazan.", check: (s) => (s.stats.battlesWon ?? 0) >= 50, reward: { gold: 3000, diamonds: 180 } },
  { id: "ach7", cat: "ach", title: "Savaş Kahramanı (100 Zafer)", desc: "Toplam 100 savaş kazan.", check: (s) => (s.stats.battlesWon ?? 0) >= 100, reward: { gold: 6000, diamonds: 400, crystal: 1200 } },
];

export const DAILY_CHESTS = [
  { id: "c25", need: 25, label: "Bronz Sandık", reward: { gold: 400, crystal: 80 } },
  { id: "c50", need: 50, label: "Gümüş Sandık", reward: { gold: 700, daru: 180, diamonds: 35 } },
  { id: "c100", need: 100, label: "Altın Sandık", reward: { gold: 1400, crystal: 320, diamonds: 90 } },
];


export const MOUNT_TIERS = [
  { level: 0, name: "Binek Yok", icon: "—", atk: 0, hp: 0, def: 0, crit: 0, cost: { gold: 450, daru: 120 } },
  { level: 1, name: "Savaş Atı", icon: "🐎", atk: 22, hp: 180, def: 14, crit: 2, cost: { gold: 900, daru: 240 } },
  { level: 2, name: "Zırhlı Gölge Atı", icon: "🐴", atk: 48, hp: 380, def: 28, crit: 4, cost: { gold: 1650, daru: 440, diamonds: 50 } },
  { level: 3, name: "Kuzey Buz Kurdu", icon: "🐺", atk: 88, hp: 660, def: 46, crit: 7, cost: { gold: 2800, daru: 750, diamonds: 100 } },
  { level: 4, name: "Alev Aslanı", icon: "🦁", atk: 145, hp: 1080, def: 72, crit: 11, cost: { gold: 4500, daru: 1200, diamonds: 180 } },
  { level: 5, name: "Kadim Griffin", icon: "🦅", atk: 225, hp: 1650, def: 105, crit: 15, cost: { gold: 7000, daru: 1850, diamonds: 300 } },
  { level: 6, name: "Kıyamet Ejderhası", icon: "🐉", atk: 340, hp: 2500, def: 150, crit: 22, cost: null },
];

export const GUILD_SKILLS = {
  g_atk: { id: "g_atk", name: "Lonca Gücü", icon: "⚔", stat: "atk", perLevel: 16, maxLevel: 10, baseContrib: 80, desc: "Kahraman Saldırısını kalıcı olarak artırır." },
  g_hp: { id: "g_hp", name: "Lonca Canlılığı", icon: "❤", stat: "hp", perLevel: 110, maxLevel: 10, baseContrib: 80, desc: "Kahraman Maksimum Canını kalıcı olarak artırır." },
  g_def: { id: "g_def", name: "Lonca Kalkanı", icon: "🛡", stat: "def", perLevel: 12, maxLevel: 10, baseContrib: 75, desc: "Kahraman Savunmasını kalıcı olarak artırır." },
  g_crit: { id: "g_crit", name: "Lonca Keskinliği", icon: "🎯", stat: "crit", perLevel: 2, maxLevel: 10, baseContrib: 100, desc: "Kritik Vuruş Şansını kalıcı olarak artırır." },
};

export const POTIONS = {
  hp_pot: { id: "hp_pot", name: "Can İksiri", icon: "🧪", cost: { gold: 180 }, desc: "Savaşta tur harcamadan Maks. Canın %35 kadarını yeniler." },
  rage_pot: { id: "rage_pot", name: "Öfke İksiri", icon: "⚗", cost: { gold: 220 }, desc: "Savaşta tur harcamadan anında +40 Öfke kazandırır." },
};

export const LOGIN_REWARDS = [
  { day: 1, label: "1. Gün", reward: { gold: 500, hp_pot: 2, rage_pot: 1 } },
  { day: 2, label: "2. Gün", reward: { crystal: 180, daru: 180 } },
  { day: 3, label: "3. Gün", reward: { diamonds: 60, hp_pot: 3 } },
  { day: 4, label: "4. Gün", reward: { gold: 1200, crystal: 260 } },
  { day: 5, label: "5. Gün", reward: { diamonds: 100, rage_pot: 3 } },
  { day: 6, label: "6. Gün", reward: { gold: 2000, daru: 450, crystal: 400 } },
  { day: 7, label: "7. Gün", reward: { diamonds: 220, gold: 3000, hp_pot: 4, rage_pot: 4 } },
];

export const WHEEL_PRIZES = [
  { id: "wp1", label: "🪙 450 Altın", reward: { gold: 450 }, weight: 30 },
  { id: "wp2", label: "💎 160 Kristal", reward: { crystal: 160 }, weight: 25 },
  { id: "wp3", label: "🟣 180 Daru", reward: { daru: 180 }, weight: 20 },
  { id: "wp4", label: "🧪 2 Can + 1 Öfke İksiri", reward: { hp_pot: 2, rage_pot: 1 }, weight: 15 },
  { id: "wp5", label: "💠 25 Elmas", reward: { diamonds: 25 }, weight: 7 },
  { id: "wp6", label: "👑 60 Elmas ve 1.000 Altın", reward: { diamonds: 60, gold: 1000 }, weight: 3 },
];


export const RUNES = {
  r_rage: {
    id: "r_rage", name: "Öfke Rünü", icon: "🔥", color: "#f97316",
    unlockCost: { gold: 500, crystal: 120 }, cooldown: 4,
    defense: { stat: "crit", perLevel: 2 },
    desc: "Savaşta tur harcamadan anında +30 (+5/Sv) Öfke kazandırır.",
  },
  r_heal: {
    id: "r_heal", name: "Şifa Rünü", icon: "💚", color: "#22c55e",
    unlockCost: { gold: 550, crystal: 130 }, cooldown: 4,
    defense: { stat: "hp", perLevel: 45 },
    desc: "Savaşta tur harcamadan Kahramanı ve Ön Hattı %20 (+%3/Sv) iyileştirir.",
  },
  r_guard: {
    id: "r_guard", name: "Koruma Rünü", icon: "🛡", color: "#38bdf8",
    unlockCost: { gold: 650, crystal: 160 }, cooldown: 5,
    defense: { stat: "def", perLevel: 8 },
    desc: "Savaşta tur harcamadan 2 tur boyunca Zırh Kalkanı (+%45 hasar azaltma) açar.",
  },
  r_smite: {
    id: "r_smite", name: "Yıldırım Rünü", icon: "⚡", color: "#c084fc",
    unlockCost: { gold: 800, crystal: 200, diamonds: 40 }, cooldown: 4,
    defense: { stat: "atk", perLevel: 13 },
    desc: "Savaşta tur harcamadan tüm düşmanlara anında zırh delen yıldırım indirir.",
  },
};

export const TITLES = [
  { id: "t1", name: "Koru Çırağı", minPower: 0, atk: 0, hp: 0, icon: "🌱" },
  { id: "t2", name: "Kale Muhafızı", minPower: 1500, atk: 18, hp: 120, icon: "🛡" },
  { id: "t3", name: "Gümüş Şövalye", minPower: 3000, atk: 42, hp: 280, icon: "⚔" },
  { id: "t4", name: "Fırtına Lordu", minPower: 5500, atk: 85, hp: 560, icon: "⚡" },
  { id: "t5", name: "Kızıl İmparator", minPower: 9000, atk: 145, hp: 980, icon: "👑" },
  { id: "t6", name: "EFSANE HÜKÜMDAR", minPower: 14000, atk: 240, hp: 1650, icon: "🐉" },
];

export const SERVER_LEGENDS = [
  { name: "KıyametLordu", classId: "knight", level: 24, power: 13500, lab: 28, guild: "Kadim Alev" },
  { name: "AstralKraliçe", classId: "mage", level: 21, power: 10200, lab: 22, guild: "Yıldız Konseyi" },
  { name: "GölgeAvcısı", classId: "archer", level: 18, power: 7800, lab: 17, guild: "Gece Kurtları" },
  { name: "DemirYumruk", classId: "knight", level: 15, power: 5400, lab: 13, guild: "Kadim Alev" },
  { name: "FırtınaBüyücü", classId: "mage", level: 12, power: 3800, lab: 10, guild: "Yıldız Konseyi" },
  { name: "KuzeyOkçusu", classId: "archer", level: 9, power: 2400, lab: 7, guild: "Gece Kurtları" },
  { name: "BakırKalkan", classId: "knight", level: 6, power: 1550, lab: 4, guild: "Koru Muhafızları" },
  { name: "GençBüyücü", classId: "mage", level: 3, power: 980, lab: 2, guild: "Koru Muhafızları" },
];


export const TALENTS = {
  t_lifesteal: { id: "t_lifesteal", name: "Kan Susuzluğu", icon: "🩸", maxLevel: 5, perLevel: 3, label: "+%3 Can Çalma", desc: "Vurduğun her hasarın bir kısmını Can olarak geri kazanırsın." },
  t_block: { id: "t_block", name: "Demir Deri", icon: "🛡", maxLevel: 5, perLevel: 5, label: "+%5 Blok Şansı", desc: "Düşman saldırılarını bloklayarak hasarı yarıya indirme şansı." },
  t_critdmg: { id: "t_critdmg", name: "Ölümcül Darbe", icon: "💥", maxLevel: 5, perLevel: 12, label: "+%12 Kritik Hasar", desc: "Kritik vuruşlarının hasar çarpanını artırır." },
  t_boss: { id: "t_boss", name: "Boss Avcısı", icon: "👑", maxLevel: 5, perLevel: 8, label: "+%8 Boss Hasarı", desc: "Zindan, Labirent ve Dünya Boss'larına ekstra hasar verir." },
  t_rage: { id: "t_rage", name: "Savaş Çığlığı", icon: "🔥", maxLevel: 5, perLevel: 4, label: "+4 Öfke Kazanımı", desc: "Temel saldırıların her tur ekstra Öfke üretir." },
  t_loot: { id: "t_loot", name: "Hazine Avcısı", icon: "💰", maxLevel: 5, perLevel: 10, label: "+%10 Altın & XP", desc: "Savaşlardan ve madenlerden kazanılan Altın ve XP'yi artırır." },
};

export const CLASS_PROMOTIONS = {
  knight: ["Şövalye", "Tapınak Şövalyesi", "Kutsal Paladin"],
  mage: ["Büyücü", "Başbüyücü", "Fırtına Hükümdarı"],
  archer: ["Okçu", "Gölge Avcısı", "Efsanevi Nişancı"],
};

export const REFORGE_POOL = [
  { id: "rf_atk1", rarity: "common", stat: "atk", value: 18, label: "+18 Saldırı" },
  { id: "rf_hp1", rarity: "common", stat: "hp", value: 130, label: "+130 Can" },
  { id: "rf_def1", rarity: "rare", stat: "def", value: 26, label: "+26 Savunma" },
  { id: "rf_atk2", rarity: "rare", stat: "atk", value: 42, label: "+42 Saldırı" },
  { id: "rf_block", rarity: "rare", stat: "blockchance", value: 5, label: "+%5 Blok Şansı" },
  { id: "rf_crit", rarity: "epic", stat: "crit", value: 6, label: "+%6 Kritik" },
  { id: "rf_critdmg", rarity: "epic", stat: "critdmg", value: 12, label: "+%12 Kritik Hasar" },
  { id: "rf_hp2", rarity: "epic", stat: "hp", value: 380, label: "+380 Can" },
  { id: "rf_ls", rarity: "legendary", stat: "lifesteal", value: 6, label: "+%6 Can Çalma" },
  { id: "rf_atk3", rarity: "legendary", stat: "atkpct", value: 12, label: "+%12 Saldırı" },
  { id: "rf_god", rarity: "legendary", stat: "atk", value: 92, label: "+92 Saldırı" },
];

export const CRAFT_RECIPES = [
  { id: "cr_w_mythic", itemId: "w_mythic", cost: { gold: 4500, crystal: 1400, diamonds: 320 } },
  { id: "cr_a_mythic", itemId: "a_mythic", cost: { gold: 4500, crystal: 1400, diamonds: 320 } },
  { id: "cr_c_mythic", itemId: "c_mythic", cost: { gold: 5000, crystal: 1600, diamonds: 380 } },
];

export const WORLD_MINES = [
  { id: "wm1", name: "Kuzey Altın Damarı", icon: "⛏", res: "gold", perMin: 18, recPower: 1100, guardName: "Maden Haydutu", sprite: "./assets/sprite-smuggler.webp", hp: 460, atk: 62, def: 14 },
  { id: "wm2", name: "Mor Kristal Mağarası", icon: "💎", res: "crystal", perMin: 10, recPower: 1900, guardName: "Kristal Golem", sprite: "./assets/sprite-shellbeast.webp", hp: 780, atk: 92, def: 22 },
  { id: "wm3", name: "Kadim Daru Kuyusu", icon: "🟣", res: "daru", perMin: 12, recPower: 2900, guardName: "Kuyu Bekçisi", sprite: "./assets/sprite-guard.webp", hp: 1180, atk: 124, def: 30 },
  { id: "wm4", name: "İmparatorluk Hazinesi", icon: "👑", res: "gold", perMin: 42, recPower: 4600, guardName: "Hazine Titanı", sprite: "./assets/sprite-clayshell.webp", hp: 1950, atk: 172, def: 44 },
];


export const UNLOCK_LEVELS = {
  city: 1, campaign: 1, hero: 1, bag: 1, barracks: 1, quests: 1, rank: 1,
  forge: 2, farm: 2, events: 2,
  academy: 3, shop: 3, arena: 3,
  guild: 4,
};

export const BATTLE_PASS_TIERS = [
  { tier: 1, bp: 50, free: { gold: 400 }, prem: { diamonds: 40, hp_pot: 2 } },
  { tier: 2, bp: 120, free: { crystal: 120 }, prem: { gold: 900, crystal: 180 } },
  { tier: 3, bp: 200, free: { daru: 150 }, prem: { diamonds: 60, rage_pot: 2 } },
  { tier: 4, bp: 300, free: { gold: 800, hp_pot: 2 }, prem: { crystal: 320, daru: 280 } },
  { tier: 5, bp: 420, free: { diamonds: 50 }, prem: { gold: 1800, diamonds: 90 } },
  { tier: 6, bp: 560, free: { crystal: 260 }, prem: { daru: 450, hp_pot: 3, rage_pot: 3 } },
  { tier: 7, bp: 720, free: { gold: 1500, daru: 260 }, prem: { diamonds: 120, crystal: 480 } },
  { tier: 8, bp: 900, free: { diamonds: 80 }, prem: { gold: 3200, diamonds: 150 } },
  { tier: 9, bp: 1100, free: { crystal: 450, daru: 450 }, prem: { diamonds: 180, crystal: 700 } },
  { tier: 10, bp: 1350, free: { gold: 3500, diamonds: 140 }, prem: { diamonds: 320, gold: 5000, crystal: 900 } },
];

export const CHAT_NPC_LINES = [
  { ch: "world", sender: "KıyametLordu", text: "Dünya Boss'u için tüm lonca hazır olsun, 2x hızda dalıyoruz!" },
  { ch: "world", sender: "AstralKraliçe", text: "Yıldız Falı'ndan az önce Kıyamet Güneşi düşürdüm sonunda!" },
  { ch: "world", sender: "DemirYumruk", text: "Labirent 15. kat Boss'unu geçmek için Şifa Rünü şart beyler." },
  { ch: "world", sender: "GölgeAvcısı", text: "Okçu + Kan Susuzluğu yeteneğiyle canım hiç inmiyor, tavsiye ederim." },
  { ch: "sys", sender: "SİSTEM", text: "İpucu: Savaşta QTE barında Altın Bölge'ye basarak +%35 Hasar ve +10 Öfke kazan!" },
  { ch: "sys", sender: "SİSTEM", text: "İpucu: Dış Dünya Madenlerini fethederek şehir üretimini kalıcı olarak katlayabilirsin." },
];


export const GUILD_WARS = [
  { id: "gw1", name: "Koru Muhafızları Kalesi", power: 1600, bossName: "Kale Komutanı", sprite: "./assets/sprite-guard.webp", hp: 720, atk: 88, def: 22, reward: { contrib: 140, gold: 650, diamonds: 40 } },
  { id: "gw2", name: "Gece Kurtları Kalesi", power: 3100, bossName: "Kurt Lordu", sprite: "./assets/sprite-shellbeast.webp", hp: 1350, atk: 132, def: 34, reward: { contrib: 260, gold: 1300, diamonds: 75 } },
  { id: "gw3", name: "Yıldız Konseyi Kulesi", power: 5000, bossName: "Astral Muhafız", sprite: "./assets/sprite-akimci.webp", hp: 2150, atk: 178, def: 46, reward: { contrib: 420, gold: 2400, diamonds: 120 } },
  { id: "gw4", name: "Kadim Alev İmparatorluğu", power: 7600, bossName: "Alev İmparatoru", sprite: "./assets/sprite-clayshell.webp", hp: 3400, atk: 240, def: 62, reward: { contrib: 680, gold: 4200, diamonds: 200 } },
];

export const COSTUMES = [
  { id: "cos_default", name: "Klasik Zırh", filter: "none", atk: 0, hp: 0, crit: 0, cost: null, desc: "Varsayılan kahraman görünümü." },
  { id: "cos_crimson", name: "Kızıl Alev Kostümü", filter: "sepia(0.35) saturate(1.7) hue-rotate(-25deg)", atk: 36, hp: 240, crit: 4, cost: { gold: 1400, diamonds: 90 }, desc: "Kahramanını ateş kırmızısı savaş zırhıyla kaplar." },
  { id: "cos_astral", name: "Astral Yıldız Kostümü", filter: "hue-rotate(175deg) saturate(1.55) brightness(1.08)", atk: 68, hp: 460, crit: 7, cost: { crystal: 550, diamonds: 160 }, desc: "Mavi-mor yıldız ışığı zırh görünümü kazandırır." },
  { id: "cos_gold", name: "İlahi Hükümdar Kostümü", filter: "sepia(0.6) saturate(2.1) brightness(1.12)", atk: 125, hp: 850, crit: 11, cost: { crystal: 950, diamonds: 280 }, desc: "Altın parıltılı imparatorluk görünümü ve yüksek SG!" },
];

export const WEEKLY_CHESTS = [
  { id: "wc1", need: 100, label: "Haftalık Bronz", reward: { gold: 1000, crystal: 200, diamonds: 50 } },
  { id: "wc2", need: 300, label: "Haftalık Gümüş", reward: { gold: 3000, daru: 500, crystal: 600, diamonds: 150 } },
  { id: "wc3", need: 600, label: "Haftalık Altın", reward: { gold: 7000, daru: 1200, crystal: 1400, diamonds: 400, hp_pot: 3, rage_pot: 2 } },
  { id: "wc4", need: 1000, label: "Haftalık Efsane", reward: { gold: 15000, daru: 2500, crystal: 3000, diamonds: 1000, hp_pot: 5, rage_pot: 4 } },
];

export const POTION_CRAFT_RECIPES = [
  { id: "pc_hp", itemId: "hp_pot", cost: { gold: 400, daru: 100, crystal: 50 }, count: 1, desc: "🪙400 🟣100 💎50 → 🧪 1 Can İksiri" },
  { id: "pc_rage", itemId: "rage_pot", cost: { gold: 500, daru: 150, crystal: 80 }, count: 1, desc: "🪙500 🟣150 💎80 → ⚗ 1 Öfke İksiri" },
];

export const ENHANCE_SUCCESS_RATES = {
  "1": 100, "2": 100, "3": 100, "4": 100, "5": 100,
  "6": 100, "7": 100, "8": 100, "9": 100, "10": 100,
  "11": 80, "12": 70, "13": 60, "14": 50, "15": 40,
  "16": 30, "17": 25, "18": 20, "19": 15, "20": 10,
};

export const ELEMENTS = {
  fire: { id: "fire", name: "Ateş", icon: "🔥", color: "#f97316", strong: "ice", weak: "water" },
  ice: { id: "ice", name: "Buz", icon: "❄", color: "#38bdf8", strong: "wind", weak: "fire" },
  wind: { id: "wind", name: "Rüzgar", icon: "🌪", color: "#a855f7", strong: "fire", weak: "ice" },
  water: { id: "water", name: "Su", icon: "💧", color: "#22c55e", strong: "fire", weak: "wind" },
  dark: { id: "dark", name: "Karanlık", icon: "🌑", color: "#4b5563", strong: "light", weak: "light" },
  light: { id: "light", name: "Işık", icon: "✨", color: "#fde047", strong: "dark", weak: "dark" },
};

export const ELEMENT_BONUS = {
  strong: 1.35,   // Element avantajı: %35 ekstra hasar
  weak: 0.65,     // Element dezavantajı: %35 az hasar
  neutral: 1.0,
};

export const DAILY_MISSIONS = [
  { id: "dm1", title: "Zindan Fatihi", desc: "2 zindan tamamla", type: "dungeon", target: 2, reward: { gold: 500, diamonds: 25 } },
  { id: "dm2", title: "Savaşçı", desc: "3 savaş kazan", type: "battle", target: 3, reward: { gold: 600, daru: 200 } },
  { id: "dm3", title: "Geliştirici", desc: "2 yükseltme yap", type: "upgrade", target: 2, reward: { crystal: 300, diamonds: 20 } },
  { id: "dm4", title: "Hasar Üretici", desc: "10.000 hasar ver", type: "damage", target: 10000, reward: { gold: 800, crystal: 150 } },
  { id: "dm5", title: "Altın Toplayıcı", desc: "1000 altın topla", type: "gold", target: 1000, reward: { daru: 150, diamonds: 25 } },
];

export const SEASONS = [
  { id: "s1", name: "Ateş Mevsimi", start: "2026-12-01", bonus: { goldPct: 15, xpPct: 10 }, reward: { costumeId: "cos_crimson", diamonds: 180 }, bossOrder: ["ember", "eclipse"] },
  { id: "s2", name: "Buz Mevsimi", start: "2027-01-01", bonus: { crystalPct: 15, xpPct: 10 }, reward: { costumeId: "cos_astral", diamonds: 180 }, bossOrder: ["eclipse", "bell"] },
];

export const SEASON_MISSIONS = [
  { id: "dungeon", name: "Sezon Seferleri", desc: "3 zindan savaşı kazan.", goal: 3, marks: 1, reward: { gold: 800 } },
  { id: "upgrade", name: "Hazırlık Tamam", desc: "3 geliştirme yap.", goal: 3, marks: 1, reward: { crystal: 240 } },
  { id: "boss", name: "Haftanın Meydan Okuması", desc: "Haftalık sezon boss’unu yen.", goal: 1, marks: 2, reward: { diamonds: 40 } },
];

export const SEASON_BOSSES = {
  ember: { name: "Kor Nöbetçisi", element: "fire", hp: 1540, atk: 142, def: 32, spd: 113 },
  eclipse: { name: "Ay Mührünün Muhafızı", element: "dark", hp: 1610, atk: 140, def: 32, spd: 114 },
  bell: { name: "Kırağı Çanı", element: "ice", hp: 1490, atk: 122, def: 33, spd: 109 },
};

export const SEASON_REWARD_MARKS = 6;

export const PETS = {
  pup: {
    id: "pup", name: "Altın Köpeği", icon: "🐕", color: "#d97706",
    unlockCost: { gold: 1000, crystal: 200 },
    base: { goldPct: 5, xpPct: 3, hpRegen: 1 },
    maxLevel: 10,
    desc: "Savaşlardan kazanılan Altın'ı +%5, XP'yi +%3 artırır. Her kahraman hamlesinde canını %1 yeniler.",
  },
  cat: {
    id: "cat", name: "Kristal Kedisi", icon: "🐱", color: "#38bdf8",
    unlockCost: { gold: 2500, crystal: 600, diamonds: 50 },
    base: { crystalPct: 8, crit: 2, dodge: 3 },
    maxLevel: 10,
    desc: "Kristal kazanımını +%8, Kritik Şansını +%2 ve Kaçınma Şansını +%3 artırır.",
  },
  wolf: {
    id: "wolf", name: "Gölge Kurtu", icon: "🐺", color: "#4b5563",
    unlockCost: { gold: 5000, crystal: 1200, diamonds: 120 },
    base: { atkPct: 8, hpPct: 6, dmgRed: 4 },
    maxLevel: 10,
    desc: "Kahraman Saldırısını +%8, Canını +%6 artırır ve alınan hasarı %4 azaltır.",
  },
  dragon: {
    id: "dragon", name: "Küçük Ejderha", icon: "🐉", color: "#f97316",
    unlockCost: { gold: 10000, crystal: 2500, diamonds: 300 },
    base: { atkPct: 15, hpPct: 12, bossDmg: 10 },
    maxLevel: 10,
    desc: "Saldırısını +%15, Canını +%12 artırır ve Boss'lara +%10 ekstra hasar verir.",
  },
};
