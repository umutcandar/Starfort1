import * as PIXI from "./vendor/pixi.min.mjs";
import { gsap } from "./vendor/gsap.mjs";
import { getCutoutUrl, preloadHeroCutouts } from "./cutout.mjs";
import { createCityStage } from "./city-stage.mjs?v=9";
import { createBattleStage } from "./battle-stage.mjs";
import { skillIcon } from "./battle-icons.mjs";
import {
  ACADEMY_TECHS, ARENA_RIVALS, ASTRAL_POOL, BOSS_GUARD, BOSS_MASTERIES, BOSS_MECHANICS, BUILDINGS, CLASS_SETS, CLASS_SET_COST, DAILY_CHESTS, DAILY_MISSIONS, DUNGEONS, FARM_CROPS, FINAL_CAMPAIGN,
  LABYRINTH_FORGE_LEVEL, LABYRINTH_REWARDS,
  GEAR_SLOTS, GEMS, ITEMS, PETS, POTION_CRAFT_RECIPES, WEEKLY_CHESTS, ENHANCE_SUCCESS_RATES, ELEMENTS, ELEMENT_BONUS, QUESTS, RARITY_COLORS, BATTLE_PASS_TIERS, CHAT_NPC_LINES, CLASS_PROMOTIONS, CLASSES, COSTUMES, CRAFT_RECIPES, GUILD_SKILLS, GUILD_WARS, LOADOUT_SLOTS, LOGIN_REWARDS, MOUNT_TIERS, POTIONS, REFORGE_POOL, RUNES, SERVER_LEGENDS, SHOP_OFFERS, SYLPHS, TALENTS, SEASON_MISSIONS, SEASON_REWARD_MARKS, TITLES, TROOPS, UNLOCK_LEVELS, WING_TIERS, WORLD_MINES,
} from "./data.mjs?v=10";
import {
  BLITZ_DAILY_LIMIT, MAX_PRESTIGE_LEVEL, REPEAT_DUNGEON_REWARD_RATE, activateSylph, applyLoadout, blitzDungeon, buyOrEquipCostume, buyPotion, buyPremiumPass, buyShopOffer, canAfford,
  canInterruptBoss, canPromoteClass, castBattleRune, checkNewAchievements, claimBattlePassTier, claimDailyChest, claimLoginReward, claimQuest, claimSeasonMission, claimSeasonReward,
  collectProduction, craftClassSetWeapon, craftMythicItem, createArenaBattle, createDungeonBattle, createGuild, createGuildWarBattle,
  createInitialState, createLabyrinthBattle, createMineBattle, createSeasonBossBattle, createWorldBossBattle, donateGuild,
  autoBlitzDungeon, claimDailyMission, dungeonUnlocked, enhanceItem, ensureBattleActors, equipBestGear, equipItem, evolveTroopStar, getAvailableTalentPoints,
  getArenaBlockReason, getBattleDefeatAdvice, getBossCue, getBossMasteryProgress, getBuildingBlockReason, getBuildingCost, getClassRankName, getClassSetStatus, getDailyActivity, getDefenseTeamPower, getEnhanceCost, getEquippedRunes, getGemInfo,
  getGuildSkillCost, getHeroStats, getSeasonProgress, getSeasonStatus, getHeroTitle, getItemEffectiveStats, getItemPowerScore, getProduction, getSkillLevel, getSkillUpgradeCost,
  getTechCost, getTroopCapacity, getTroopStarCost, getDungeonEnemyKey, harvestAllCrops, hydrateState, isFeatureUnlocked, performPrestige, calculatePrestigeCurrency, getPrestigeBonus, getBestiaryStats,
  addFriend, claimMailReward, getSuggestedFriends, generateSystemMail, generateDailyMissions, removeFriend, sendMail, updateGuildBuff, lockItem, loadState, plantAllEmptyCrops, plantCrop, previewLoadout, previewTurnOrder, promoteClass, recruitTroop, reforgeItem,
  refreshCalendarProgress, resetDailyQuests, resetTalents, resolveExpeditionNode, resolveHeroTurn, resolveUnitTurn, rollAstral,
  salvageItem, salvageRarity, saveLoadout, saveState, setDefenseTeam, socketOrUpgradeGem, spendTalentPoint, spinWheel, startExpedition, switchTroop,
  toggleEquippedRune, toggleUnlockAll, unlockItem, unlockOrUpgradePet, unlockOrUpgradeRune, unlockOrUpgradeSylph, activatePet, craftPotion, claimWeeklyChest, getWeeklyActivity, recordWorldBossDamage, upgradeBuilding, upgradeGuildSkill,
  upgradeMount, upgradeSkill, upgradeTech, upgradeWings, useBattlePotion, xpForLevel,
  MAX_LABYRINTH_FLOOR, WHEEL_DAILY_LIMIT, WHEEL_SPIN_COST, claimArenaMilestoneRewards, craftLabyrinthGear,
  getArenaMilestoneRewards, getCampaignPreparation, getClaimableLoginDay, getEnhanceTransferCost, getLabyrinthEncounter,
  getRecoverableCampaignGear, getRemainingWheelSpins, isCampaignGearReward, recoverCampaignGear, transferEnhancement,
} from "./engine.mjs?v=10";
import { getMusicVolume, getSfxVolume, isMusicMuted, isMuted, playSfx, setMusicTheme, setMusicVolume, setSfxVolume, toggleMusic, toggleMute, unlockAudio } from "./audio.mjs";

const root = document.getElementById("game-root");
const sgPopLayer = document.getElementById("sg-pop-layer");
const toastLayer = document.getElementById("toast-layer");
const fmt = new Intl.NumberFormat("tr-TR");

preloadHeroCutouts(PIXI);

let state = loadState();
let activeModal = null;
let heroTab = "gear";
let campaignTab = "dungeon";
let questTab = "main";
let eventTab = "pass";
let selectedCropId = "gold_seed";
let selectedItemId = state.gear.equipped.weapon || state.gear.owned[0];
let selectedTargetUid = null;
let autoBattle = false;
let battleSpeed = 1;
let autoTimer = null;
let aiTurnTimer = null;
let qteState = null;
let battleBusy = false;
let battleActionToken = 0; // Savaştan çıkılınca / yeni savaş başlayınca bekleyen animasyonları geçersiz kılar
let creationClass = state.classId || "knight";
let creationName = state.heroName || getProfileName() || CLASSES[creationClass].defaultHeroName;
const ACH_SHOWN_KEY = "starfort-shown-achievements";
let shownAchievements = loadShownAchievements(); // Zaten pop-up gösterilen başarımları takip eder (kalıcı)
const achievementQueue = []; // Savaş sırasında kazanılan başarımlar savaş bitince gösterilir
const epicBannerQueue = []; // Sonuç kartı görünürken gelen epik banner'lar ertelenir
let lastRenderedModal = null;
let modalTriggerSelector = null;

let currentScreenMode = null; // "landing" | "login" | "creation" | "city" | "battle"
let battleHistory = []; // { turn, events, ts }
let compareItemId = null;
let autoTactic = "balanced"; // "aggressive" | "balanced" | "defensive"
let skipAnimation = false;
let cityStage = null;
let battleStage = null;
let battleStageKey = null;

let chatOpen = false;
let chatMessages = [
  { ch: "sys", sender: "SİSTEM", text: "Starfort'a hoş geldin! Yerel sohbeti oyun karakterleri canlandırır." },
  { ch: "world", sender: "KıyametLordu", text: "Yeni gelenler önce Vergi toplayıp Devrik Köprü'ye girsin, ilk eşya oradan düşüyor!" },
];

function pushChat(ch, sender, text) {
  chatMessages.push({ ch, sender, text });
  if (chatMessages.length > 30) chatMessages.shift();
}

function esc(str = "") {
  return String(str).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

function n(v) { return fmt.format(Math.round(v)); }

function loadShownAchievements() {
  try {
    const raw = localStorage.getItem(ACH_SHOWN_KEY);
    const ids = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(ids) ? ids : []);
  } catch { return new Set(); }
}

function markAchievementShown(id) {
  shownAchievements.add(id);
  try { localStorage.setItem(ACH_SHOWN_KEY, JSON.stringify([...shownAchievements])); } catch {}
}

// "Sv.2'e" gibi bozuk ekleri düzeltir: 2'ye, 3'e, 6'ya, 20'ye ...
const LEVEL_SUFFIX = { 1: "'e", 2: "'ye", 3: "'e", 4: "'e", 5: "'e", 6: "'ya", 7: "'ye", 8: "'e", 9: "'a", 10: "'a", 11: "'e", 12: "'ye", 13: "'e", 14: "'e", 15: "'e", 16: "'ya", 17: "'ye", 18: "'e", 19: "'a", 20: "'ye" };
function upgradeLabel(level) { return `Sv.${level}${LEVEL_SUFFIX[level] ?? "'e"} Yükselt`; }

// Modal açılırken tetikleyiciyi hatırla, kapanınca odağı geri ver
function focusSelectorFor(el) {
  if (!el || el === document.body || typeof CSS === "undefined" || !CSS.escape) return null;
  if (el.dataset?.modal) return `[data-modal="${CSS.escape(el.dataset.modal)}"]`;
  if (el.dataset?.subtab) return `[data-subtab="${CSS.escape(el.dataset.subtab)}"]`;
  if (el.dataset?.action) return `[data-action="${CSS.escape(el.dataset.action)}"]`;
  return null;
}

// Slider sürüklenirken yeniden render etmek odağı kaybettiği için sadece etiketi güncelle.
function updateVolumeLabel(kind, value) {
  const el = document.getElementById(kind === "sfx" ? "sfx-vol-label" : "music-vol-label");
  if (el) el.textContent = `${value}%`;
}

function heroImgHtml(classId, fallbackSrc, extraAttrs = "") {
  const custom = `./assets/hero-${classId}.jpg`;
  return `<img data-cutout-src="${custom}" src="${fallbackSrc}" ${extraAttrs}>`;
}

function hydrateCutoutImages(scope) {
  if (!scope) return;
  scope.querySelectorAll("img[data-cutout-src]").forEach((img) => {
    const src = img.dataset.cutoutSrc;
    if (!src || img.dataset.cutoutDone === src) return;
    img.dataset.cutoutDone = src;
    getCutoutUrl(src).then((url) => {
      if (img.isConnected && img.dataset.cutoutDone === src) {
        img.src = url;
      }
    }).catch(() => {});
  });
}

function modalBannerHtml(file, caption) {
  return `<div class="modal-art-banner"><img src="./assets/${file}" alt="" onerror="this.parentElement.remove()"><span>${caption}</span></div>`;
}

function activeCostumeFilter() {
  const cid = state.costumes?.active || "cos_default";
  return COSTUMES.find((x) => x.id === cid)?.filter || "none";
}

function petBonusHtml(p, lvl) {
  const mult = 1 + (lvl - 1) * 0.1;
  const parts = [];
  if (p.base.atkPct) parts.push(`⚔ +%${Math.round(p.base.atkPct * mult)} Saldırı`);
  if (p.base.hpPct) parts.push(`❤ +%${Math.round(p.base.hpPct * mult)} Can`);
  if (p.base.goldPct) parts.push(`🪙 +%${Math.round(p.base.goldPct * mult)} Altın`);
  if (p.base.crystalPct) parts.push(`💎 +%${Math.round(p.base.crystalPct * mult)} Kristal`);
  if (p.base.crit) parts.push(`🎯 +%${Math.round(p.base.crit * mult)} Kritik`);
  if (p.base.hpRegen) parts.push(`🩸 +%${Math.round(p.base.hpRegen * mult)} Tur Başına Can`);
  if (p.base.dodge) parts.push(`💨 +%${Math.round(p.base.dodge * mult)} Kaçınma`);
  if (p.base.dmgRed) parts.push(`🛡 %${Math.round(p.base.dmgRed * mult)} Hasar Azaltma`);
  if (p.base.bossDmg) parts.push(`👑 +%${Math.round(p.base.bossDmg * mult)} Boss Hasarı`);
  if (p.base.xpPct) parts.push(`⭐ +%${Math.round(p.base.xpPct * mult)} XP`);
  return parts.join(" · ");
}

// --- INTERACTIVE ONBOARDING ---
const ONBOARDING_STEPS = [
  {
    id: "collect",
    title: "İlk gelirini kazan",
    text: "Şehir üretimini (Vergi) topla — altın, daru ve kristal kazan.",
    hint: "Üretim kutusundaki 'Topla' butonuna veya kaynak binalarına bas.",
    action: "collect-tax", btn: "Vergi Topla →",
    check: (s) => (s.stats?.collected ?? 0) >= 1,
  },
  {
    id: "dungeon",
    title: "İlk zindanı kazan",
    text: "Devrik Köprü Geçidi’ni tamamla ve ilk ganimetini kazan.",
    hint: "Savaş menüsünden 'Tekli Zindanlar' → Devrik Köprü.",
    modal: "campaign", btn: "Savaşa Git →",
    check: (s) => (s.cleared ?? []).includes("d1"),
  },
  {
    id: "equip",
    title: "İlk ganimetini kuşan",
    text: "Bakır Kolye’yi kuşanarak savaş gücünü artır.",
    hint: "Kolyeyi zafer ekranından veya Çanta menüsünden kuşanabilirsin.",
    modal: "bag", btn: "Çantayı Aç →",
    check: (s) => Boolean(s.gear.equipped.necklace)
      || (s.cleared.includes("d1") && !s.gear.owned.includes("n_copper")),
  },
  {
    id: "enhance",
    title: "Silahını güçlendir",
    text: "Demirci'de silahını +1 güçlendir.",
    hint: "Demirci’de kuşandığın silahı seç ve Güçlendir’e bas.",
    modal: "forge", btn: "Demirci'ye Git →",
    check: (s) => s.tutorialWeaponEnhanced,
  },
  {
    id: "farm",
    title: "Çiftlikten hasat et",
    text: "Çiftlikte tohum ek ve hasat et.",
    hint: "Boş tarla → 'Tohum Ek', süre dolunca 'Tümünü Hasat Et'.",
    modal: "farm", btn: "Çiftliğe Git →",
    needsUnlock: "farm",
    check: (s) => (s.stats?.harvested ?? 0) >= 1,
  },
];

function activeOnboardingSteps(s) {
  return ONBOARDING_STEPS.filter((st) => !st.needsUnlock || isFeatureUnlocked(s, st.needsUnlock));
}

function getOnboardingProgress(s) {
  const steps = activeOnboardingSteps(s);
  const total = steps.length || 1;
  const done = steps.filter((st) => st.check(s)).length;
  return { done, total, pct: Math.round((done / total) * 100) };
}

function getOnboardingStep(s) {
  if (s.tutorialDone) return null;
  const steps = activeOnboardingSteps(s);
  const current = steps.find((st) => !st.check(s));
  if (!current) return null; // tüm adımlar bitti
  const { done, total } = getOnboardingProgress(s);
  // Numaralar tek hesaptan üretilir; ONBOARDING_STEPS içinde sabit "Adım X/Y" yok.
  return { ...current, step: done + 1, total, text: `Adım ${done + 1}/${total} · ${current.title} — ${current.text}` };
}

function renderOnboardingBanner(s) {
  if (s.tutorialDone) return "";
  const steps = activeOnboardingSteps(s);
  const { done, total, pct } = getOnboardingProgress(s);
  const current = steps.find((st) => !st.check(s));
  if (!current) {
    // Tüm adımlar tamamlandı → kısa kutlama + kapat
    return `<section class="onboarding-banner onboarding-done" aria-label="Rehber tamamlandı">
      <div class="onboarding-head"><strong>🎉 Tebrikler! Rehber tamamlandı</strong><button type="button" class="onboarding-skip" data-action="onboarding-skip" aria-label="Rehberi kapat">✕</button></div>
      <p>Tüm temel adımları bitirdin. Oyunu keşfetmeye devam et!</p>
    </section>`;
  }
  const stepNo = done + 1;
  return `<section class="onboarding-banner" aria-label="Rehber" role="status">
    <div class="onboarding-head">
      <strong>📋 Rehber · Adım ${stepNo}/${total}</strong>
      <button type="button" class="onboarding-skip" data-action="onboarding-skip" title="Rehberi kapat" aria-label="Rehberi kapat">✕ Kapat</button>
    </div>
    <div class="onboarding-progress" role="progressbar" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${total}"><i style="width:${pct}%"></i></div>
    <div class="onboarding-body">
      <div class="onboarding-text"><b>${esc(current.title)}</b><p>${esc(current.text)}</p><small>${esc(current.hint ?? "")}</small></div>
      <button type="button" class="btn btn-gold onboarding-cta" ${current.action ? `data-action="${current.action}"` : `data-modal="${current.modal}"`}>${esc(current.btn)}</button>
    </div>
  </section>`;
}

function spawnFlyingCoins() {
  const target = document.querySelector(".ref-resources");
  const tRect = target?.getBoundingClientRect();
  const tx = tRect ? tRect.left + tRect.width * 0.25 : window.innerWidth * 0.45;
  const ty = tRect ? tRect.top + 14 : 26;

  for (let i = 0; i < 9; i += 1) {
    const el = document.createElement("div");
    el.className = "fly-coin-gsap";
    el.innerHTML = '<i class="ref-flying-gold" aria-hidden="true"></i>';
    document.body.append(el);
    const sx = window.innerWidth * (0.14 + Math.random() * 0.14);
    const sy = window.innerHeight * (0.24 + Math.random() * 0.14);
    gsap.fromTo(
      el,
      { x: sx, y: sy, scale: 0.5, opacity: 0 },
      {
        x: tx + (Math.random() - 0.5) * 24,
        y: ty,
        scale: 1.05,
        opacity: 1,
        duration: 0.65,
        delay: i * 0.05,
        ease: "power2.inOut",
        onComplete: () => gsap.to(el, { opacity: 0, scale: 0.5, duration: 0.15, onComplete: () => el.remove() }),
      },
    );
  }
}

function enhClass(lvl) {
  if (lvl >= 20) return "enh-20";
  if (lvl >= 15) return "enh-15";
  if (lvl >= 10) return "enh-10";
  if (lvl >= 5) return "enh-5";
  return "";
}

function renderEpicBanner(title, subtitle = "", cls = "") {
  const el = document.createElement("div");
  el.className = `epic-banner ${cls}`;
  el.innerHTML = `<strong>${title}</strong>${subtitle ? `<small>${subtitle}</small>` : ""}`;
  document.body.append(el);
  gsap.fromTo(
    el,
    { opacity: 0, y: -18, scale: 0.85 },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.35,
      ease: "back.out(1.6)",
      onComplete: () => gsap.to(el, { opacity: 0, y: -16, duration: 0.35, delay: 1.25, onComplete: () => el.remove() }),
    },
  );
}

function resultOverlayVisible() {
  return Boolean(document.querySelector(".result-overlay")) || Boolean(state.battle && state.battle.status !== "active");
}

function showEpicBanner(title, subtitle = "", cls = "") {
  // Sonuç kartı açıkken banner merkezi kapatmasın: savaştan çıkılınca göster.
  if (resultOverlayVisible()) {
    epicBannerQueue.push({ title, subtitle, cls });
    return;
  }
  renderEpicBanner(title, subtitle, cls);
}

function flushDeferredFx() {
  // Keep the arena clear while a fight is running; the queue flushes once
  // the battle state is gone (after the result card is dismissed).
  if (state.battle || resultOverlayVisible()) return;
  while (epicBannerQueue.length) {
    const b = epicBannerQueue.shift();
    renderEpicBanner(b.title, b.subtitle, b.cls);
  }
  while (achievementQueue.length) {
    const ach = achievementQueue.shift();
    renderAchievementPopup(ach);
  }
}

function detectUpgrade(prev, next) {
  if ((next.level ?? 0) > (prev.level ?? 0)) return null; // level-up banner handles this
  const diff = (a, b, getName, detail) => {
    for (const k of Object.keys(b ?? {})) {
      if ((b[k] ?? 0) > (a?.[k] ?? 0)) return { label: `${getName(k)} Sv.${b[k]}`, detail };
    }
    return null;
  };
  return (
    diff(prev.buildings, next.buildings, (k) => BUILDINGS[k]?.name ?? k, "Bina Gelişimi") ||
    diff(prev.academy, next.academy, (k) => ACADEMY_TECHS[k]?.name ?? k, "Akademi Araştırması") ||
    diff(prev.skillLevels, next.skillLevels, (k) => k, "Beceri Gelişimi") ||
    diff(prev.talents, next.talents, (k) => TALENTS[k]?.name ?? k, "Yetenek Gelişimi") ||
    diff(prev.gear?.enhances, next.gear?.enhances, (k) => ITEMS[k]?.name ?? k, "Ekipman Güçlendirme") ||
    diff(prev.runes?.levels, next.runes?.levels, (k) => RUNES[k]?.name ?? k, "Rün Güçlendirme") ||
    diff(prev.sylphs?.levels, next.sylphs?.levels, (k) => SYLPHS[k]?.name ?? k, "Peri Gelişimi") ||
    diff(prev.pet?.levels, next.pet?.levels, (k) => PETS[k]?.name ?? k, "Evcil Hayvan Gelişimi") ||
    diff(prev.guild?.skills, next.guild?.skills, (k) => GUILD_SKILLS[k]?.name ?? k, "Lonca Becerisi") ||
    ((next.wingLevel ?? 0) > (prev.wingLevel ?? 0) ? { label: WING_TIERS[next.wingLevel]?.name ?? "Kanat", detail: "Kanat Evrimi" } : null) ||
    ((next.mountLevel ?? 0) > (prev.mountLevel ?? 0) ? { label: MOUNT_TIERS[next.mountLevel]?.name ?? "Binek", detail: "Binek Gelişimi" } : null) ||
    ((next.labyrinthFloor ?? 0) > (prev.labyrinthFloor ?? 0) ? { label: `Kat ${next.labyrinthFloor}`, detail: "Labirent İlerlemesi" } : null) ||
    ((next.promotionTier ?? 0) > (prev.promotionTier ?? 0) ? { label: getClassRankName(next), detail: "Sınıf Terfisi" } : null)
  );
}

function showUpgradeFx(label, detail) {
  const el = document.createElement("div");
  el.className = "upgrade-fx";
  el.innerHTML = `
    <div class="ufx-rays"></div>
    <div class="ufx-ring"></div>
    <div class="ufx-plaque">
      <span class="ufx-kicker">✦ GELİŞİM TAMAMLANDI ✦</span>
      <strong>${esc(label)}</strong>
      ${detail ? `<small>${esc(detail)}</small>` : ""}
    </div>
    ${Array.from({ length: 12 }, () => '<i class="ufx-spark"></i>').join("")}`;
  document.body.append(el);
  const rays = el.querySelector(".ufx-rays");
  const ring = el.querySelector(".ufx-ring");
  const plaque = el.querySelector(".ufx-plaque");
  const tl = gsap.timeline({ onComplete: () => el.remove() });
  tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.18 }, 0)
    .fromTo(rays, { scale: 0.25, opacity: 0, rotation: -50 }, { scale: 1, opacity: 0.9, rotation: 15, duration: 0.55, ease: "power2.out" }, 0)
    .to(rays, { rotation: 95, opacity: 0, duration: 1.05, ease: "power1.in" }, 0.5)
    .fromTo(ring, { scale: 0.4, opacity: 0.95 }, { scale: 1.65, opacity: 0, duration: 0.95, ease: "power2.out" }, 0.1)
    .fromTo(plaque, { scale: 0.55, y: 26, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.45, ease: "back.out(1.8)" }, 0.12)
    .to(plaque, { y: -18, opacity: 0, duration: 0.35, ease: "power1.in" }, 1.45)
    .to(el, { opacity: 0, duration: 0.2 }, 1.45);
  el.querySelectorAll(".ufx-spark").forEach((s) => {
    const a = Math.random() * Math.PI * 2;
    const d = 95 + Math.random() * 95;
    gsap.fromTo(s, { x: 0, y: 0, scale: 0.3, opacity: 1 }, {
      x: Math.cos(a) * d, y: Math.sin(a) * d, scale: 1.2, opacity: 0,
      duration: 0.9, delay: 0.18 + Math.random() * 0.2, ease: "power2.out",
    });
  });
}

function showConfirm(msg, onConfirm, onCancel) {
  const overlay = document.createElement("div");
  overlay.className = "modal-backdrop confirm-backdrop";
  overlay.innerHTML = `
    <div class="modal-window confirm-modal" style="max-width:420px">
      <header class="modal-header"><h2>⚠ Emin misin?</h2><button type="button" class="modal-close" data-action="confirm-cancel">✕</button></header>
      <div class="modal-body" style="text-align:center;color:var(--muted)">${esc(msg)}</div>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:16px">
        <button type="button" class="btn btn-sm" data-action="confirm-cancel">İptal</button>
        <button type="button" class="btn btn-crimson btn-sm" data-action="confirm-ok">Evet, Onayla</button>
      </div>
    </div>`;
  document.body.append(overlay);
  const cleanup = () => { overlay.remove(); };
  overlay.addEventListener("click", (e) => {
    const t = e.target.closest("[data-action]");
    if (!t) return;
    if (t.dataset.action === "confirm-ok") { cleanup(); if (onConfirm) onConfirm(); }
    else { cleanup(); if (onCancel) onCancel(); }
  });
}

function showToast(msg) {
  const el = document.createElement("div");
  el.className = "toast-msg";
  el.textContent = msg;
  toastLayer.append(el);
  gsap.fromTo(
    el,
    { opacity: 0, y: 12 },
    {
      opacity: 1,
      y: 0,
      duration: 0.22,
      onComplete: () => gsap.to(el, { opacity: 0, y: -8, duration: 0.25, delay: 2.1, onComplete: () => el.remove() }),
    },
  );
}

function showSgDelta(beforePower, afterPower) {
  const diff = afterPower - beforePower;
  if (!diff) return;
  const el = document.createElement("div");
  el.className = "sg-pop";
  el.classList.toggle("sg-loss", diff < 0);
  el.textContent = `⚔ Savaş Gücü ${diff > 0 ? "+" : ""}${n(diff)}`;
  sgPopLayer.append(el);
  gsap.fromTo(
    el,
    { opacity: 0, y: 16, scale: 0.78 },
    {
      opacity: 1,
      y: 0,
      scale: 1.05,
      duration: 0.28,
      ease: "back.out(1.6)",
      onComplete: () => gsap.to(el, { opacity: 0, y: -26, duration: 0.35, delay: 0.95, onComplete: () => el.remove() }),
    },
  );
}

function commit(nextState, { sfx = null, toast = null, skipRender = false } = {}) {
  const beforePower = getHeroStats(state).power;
  const beforeLvl = state.level;
  const hadBoss = Boolean(state.battle?.enemies?.some((e) => e.isBoss && e.hp > 0));
  const prevState = state;
  state = nextState;
  saveState(state);
  const afterPower = getHeroStats(state).power;
  if (sfx) playSfx(sfx);
  if (state.level > beforeLvl) {
    playSfx("levelUp");
    showEpicBanner(`⭐ SEVİYE ${state.level}!`, "+1 Yetenek Puanı Kazandın!", "levelup");
  }
  const bossNow = state.battle?.status === "active" && state.battle?.enemies?.find((e) => e.isBoss && e.hp > 0);
  if (bossNow && !hadBoss) {
    playSfx("bossHorn");
    if (bossNow.mechanic) toast = null;
    else showEpicBanner("⚠ BOSS KARŞILAŞMASI!", bossNow.name);
  }
  showSgDelta(beforePower, afterPower);
  const upgradeFx = detectUpgrade(prevState, state);
  if (upgradeFx) showUpgradeFx(upgradeFx.label, upgradeFx.detail);
  if (toast && !upgradeFx) showToast(toast);

  // Başarımları kontrol et (her başarı kalıcı olarak sadece bir kez gösterilir)
  const newAchievements = checkNewAchievements(prevState, state).filter((ach) => !shownAchievements.has(ach.id));
  for (const ach of newAchievements) {
    markAchievementShown(ach.id);
    showAchievementPopup(ach); // savaş aktifse kuyruğa alınır
  }

  if (!skipRender) render();
  flushDeferredFx();
}

function renderAchievementPopup(ach) {
  const el = document.createElement("div");
  el.className = "achievement-popup";
  el.setAttribute("role", "status");
  el.innerHTML = `
    <div class="ach-card">
      <div class="ach-icon">🏆</div>
      <div class="ach-title">YENİ BAŞARI!</div>
      <div class="ach-name">${esc(ach.title)}</div>
      <div class="ach-desc">${esc(ach.desc)}</div>
    </div>`;
  document.body.append(el);
  const dismiss = () => { gsap.killTweensOf(el); el.remove(); };
  gsap.fromTo(
    el,
    { opacity: 0, y: 30, scale: 0.8 },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.4,
      ease: "back.out(1.7)",
      onComplete: () => gsap.to(el, { opacity: 0, y: -30, duration: 0.4, delay: 2.5, onComplete: dismiss }),
    },
  );
}

function showAchievementPopup(ach) {
  // Savaş/sonuç ekranı açıkken merkezi popup sonucun üstünü kapatmasın.
  if (state.battle) achievementQueue.push(ach);
  else renderAchievementPopup(ach);
}

function costHtml(cost, checkState = null) {
  if (!cost) return "";
  const miss = (k, v) => (checkState && (checkState[k] ?? 0) < v ? " insufficient" : "");
  const parts = [];
  if (cost.gold) parts.push(`<span class="res-gold${miss("gold", cost.gold)}">🪙 ${n(cost.gold)}</span>`);
  if (cost.daru) parts.push(`<span class="res-daru${miss("daru", cost.daru)}">🟣 ${n(cost.daru)}</span>`);
  if (cost.crystal) parts.push(`<span class="res-crystal${miss("crystal", cost.crystal)}">💎 ${n(cost.crystal)}</span>`);
  if (cost.diamonds) parts.push(`<span class="res-diamond${miss("diamonds", cost.diamonds)}">💠 ${n(cost.diamonds)}</span>`);
  if (cost.labyrinthSeals) parts.push(`<span class="res-crystal${miss("labyrinthSeals", cost.labyrinthSeals)}">✦ ${n(cost.labyrinthSeals)} Mühür</span>`);
  if (cost.xp) parts.push(`<span style="color:#93c5fd">⭐ ${n(cost.xp)} XP</span>`);
  if (cost.hp_pot) parts.push(`<span style="color:#4ade80">🧪 ${cost.hp_pot} Can İksiri</span>`);
  if (cost.rage_pot) parts.push(`<span style="color:#fb923c">⚗ ${cost.rage_pot} Öfke İksiri</span>`);
  return `<div class="cost-row">${parts.join("")}</div>`;
}

function hasClaimableQuests() {
  const stats = getHeroStats(state);
  const qReady = QUESTS.some((q) => !state.claimedQuests.includes(q.id) && q.check(state, stats));
  const act = getDailyActivity(state);
  const cReady = DAILY_CHESTS.some((c) => !state.claimedChests.includes(c.id) && act >= c.need);
  return qReady || cReady;
}

function hasReadyFarm() {
  const now = Date.now();
  return state.farmPlots.some((p) => p && now >= p.readyAt);
}

function activeQuest() {
  const stats = getHeroStats(state);
  const pending = QUESTS.filter((q) => !state.claimedQuests.includes(q.id));
  // Ana görevler her zaman öncelikli; 2000 SG başarımı gibi anında tamamlanan
  // yan görevler ilk görevi gizlemesin.
  const main = pending.filter((q) => q.cat === "main");
  const mainReady = main.find((q) => q.check(state, stats));
  if (mainReady) return { ...mainReady, ready: true };
  if (main.length) return { ...main[0], ready: false };
  const claimable = pending.find((q) => q.check(state, stats));
  if (claimable) return { ...claimable, ready: true };
  return pending.length ? { ...pending[0], ready: false } : null;
}

// --- LANDING SCREEN ---
function renderLanding() {
  const hasSave = state.started;
  const profileName = getProfileName();
  return `
    <div class="creation-screen landing-screen">
      <div class="creation-card landing-card">
        <div class="creation-header landing-header">

          <h1 class="landing-title">STARFORT</h1>
          <p class="landing-tagline">Kale kur, ordu topla, zindanları fethet — dakikalar içinde efsane ol.</p>
          ${profileName ? `<div class="landing-profile">👋 Hoş geldin, <b>${esc(profileName)}</b></div>` : ""}
        </div>
        <div class="landing-actions">
          ${hasSave ? `<button type="button" class="btn btn-gold landing-btn" data-action="continue-game">▶ Devam Et</button>` : ""}
          <button type="button" class="btn btn-gold landing-btn" data-action="goto-creation">⚔ Hemen Oyna — Ücretsiz Başla</button>
          ${hasSave ? `<button type="button" class="btn btn-sm landing-btn-ghost" data-action="new-game">🆕 Yeni Oyun</button>` : ""}
        </div>
        <div class="landing-features">
          <span>⚔ 3 Sınıf</span>
          <span>🏰 Kale Kurma</span>
          <span>🐉 Boss'lar</span>
          <span>🛡 Lonca</span>
          <span>✨ Prestij</span>
        </div>
      </div>
    </div>`;
}

// --- LOGIN SCREEN ---
function renderLogin() {
  const profileName = getProfileName();
  return `
    <div class="creation-screen login-screen">
      <div class="creation-card login-card">
        <div class="creation-header">
          <div class="kicker">STARFORT</div>
          <h1>Giriş Yap</h1>
          <p>Oyuncu adını gir. Bu ad profilini kaydeder ve kahramanın için öneri olur.</p>
        </div>
        <form id="login-form" class="login-form">
          <input id="login-name-input" class="name-input" type="text" maxlength="18" value="${esc(profileName)}" placeholder="Oyuncu Adı" required>
          <button type="submit" class="btn btn-gold login-btn">⚔ Giriş Yap</button>
        </form>
        <button type="button" class="btn btn-sm landing-btn-ghost" data-action="goto-landing">← Geri</button>
      </div>
    </div>`;
}

function getProfileName() {
  try { return localStorage.getItem("starfort-profile") || ""; } catch { return ""; }
}
function setProfileName(name) {
  try { localStorage.setItem("starfort-profile", name); } catch {}
}

// --- CREATION SCREEN ---
function renderCreation() {
  return `
    <div class="creation-screen">
      <div class="creation-card">
        <div class="creation-header">

          <h1>STARFORT</h1>
          <p>Sınıfını seç, kahramanına ad ver ve şehirlerini efsaneye dönüştür.</p>
        </div>
        <div class="creation-intro">
          <p style="color:var(--muted);font-size:13px;margin-top:8px">Her sınıf farklı yetenekler ve oyun stili sunar. Kahraman adını 18 karakterden kısa olarak belirleyin.</p>
        </div>
        <div class="class-grid">
          ${Object.values(CLASSES).map((cls) => `
            <button type="button" class="class-option ${creationClass === cls.id ? "selected" : ""}" data-pick-class="${cls.id}">
              ${heroImgHtml(cls.id, cls.sprite, `alt="${cls.name}"`)}
              <h3>${cls.name}</h3>
              <div class="role">${cls.title}</div>
              <p>${cls.description}</p>
              <div class="class-mini-stats">
                <span>❤ ${cls.base.hp}</span>
                <span>⚔ ${cls.base.atk}</span>
                <span>🛡 ${cls.base.def}</span>
                <span>🎯 %${cls.base.crit}</span>
              </div>
            </button>
          `).join("")}
        </div>
        <div class="creation-footer">
          <input id="hero-name-input" class="name-input" type="text" maxlength="18" value="${esc(creationName)}" placeholder="Kahraman Adı">
          <button type="button" class="btn btn-gold" data-action="start-adventure">⚔ Maceraya Başla</button>
        </div>
      </div>
    </div>`;
}

// --- CITY HUD / PINS / MODAL RENDERERS ---
function renderCityPinsHtml() {
  const prod = getProduction(state);
  const readyFarm = hasReadyFarm();
  const canCollect = prod.gold >= 15 || prod.daru >= 5;

  return Object.values(BUILDINGS).map((b) => {
    const unlocked = isFeatureUnlocked(state, b.modalTab);
    const reqLvl = UNLOCK_LEVELS[b.modalTab] ?? 1;
    const lvl = state.buildings[b.id];
    const canUp = unlocked && !b.isPortal && !getBuildingBlockReason(state, b.id) && canAfford(state, getBuildingCost(state, b.id));
    const badge = !unlocked ? `🔒${reqLvl}`
      : b.id === "farm" && readyFarm ? "Hasat"
      : b.id === "treasury" && canCollect ? "Topla"
      : canUp ? "▲" : "";
    const nx = b.x / 100;
    const ny = b.y / 100;
    const nw = (b.w ?? 18) / 100;
    const nh = (b.h ?? 18) / 100;
    const pos = cityStage ? cityStage.projectNorm(nx, ny, nw, nh, b.id) : { x: b.x, y: b.y, w: b.w ?? 18, h: b.h ?? 18 };
    return `
      <button type="button"
        data-b="${b.id}"
        data-nx="${nx}"
        data-ny="${ny}"
        data-nw="${nw}"
        data-nh="${nh}"
        data-modal="${b.modalTab}"
        aria-label="${esc(b.name)}${lvl && unlocked ? ` · Seviye ${lvl}` : ""}"
        title="${b.name}${lvl && unlocked ? ` (Sv.${lvl})` : ""}"
        class="building-hotspot ${b.id === "gate" ? "portal" : ""} ${unlocked ? "" : "locked"}"
        style="left:${pos.x - pos.w / 2}%;top:${pos.y - pos.h / 2}%;width:${pos.w}%;height:${pos.h}%">
        <span class="bldg-label">
          <span class="bldg-icon" aria-hidden="true"></span>
          <span class="bldg-name">${b.name}</span>
          ${lvl && unlocked ? `<span class="bldg-lvl">Sv.${lvl}</span>` : ""}
          ${badge ? `<span class="bldg-badge ${!unlocked ? "lock-b" : badge === "▲" ? "up-b" : ""}">${badge}</span>` : ""}
        </span>
      </button>`;
  }).join("");
}

function projectCityPins(projectNorm) {
  const layer = document.getElementById("city-pins-layer");
  if (!layer) return;
  layer.querySelectorAll(".building-hotspot").forEach((el) => {
    const nx = Number(el.dataset.nx);
    const ny = Number(el.dataset.ny);
    const nw = Number(el.dataset.nw || 0.16);
    const nh = Number(el.dataset.nh || 0.18);
    const p = projectNorm(nx, ny, nw, nh, el.dataset.b);
    el.style.left = `${p.x - p.w / 2}%`;
    el.style.top = `${p.y - p.h / 2}%`;
    el.style.width = `${p.w}%`;
    el.style.height = `${p.h}%`;
  });
}

const cityResources = [
  { id: "gold", label: "Altın", modal: "city" },
  { id: "daru", label: "Daru", modal: "barracks" },
  { id: "crystal", label: "Kristal", modal: "academy" },
  { id: "diamonds", label: "Elmas", modal: "diamonds" },
];
const cityShortcuts = [
  ["events", "Etkinlikler"], ["city", "İnşa Sırası"], ["academy", "Araştırma"],
  ["barracks", "Eğitim"], ["guild", "Klan"],
];
const cityDock = [
  ["city", "Şehir", "V"], ["hero", "Kahraman", "C"], ["bag", "Çanta", "I"],
  ["campaign", "Savaş", "D"], ["quests", "Görevler", "Q"], ["guild", "Lonca", "L"], ["shop", "Pazar", "P"],
];

function productionAmounts(prod) {
  return cityResources.slice(0, 3).map(({id, label}) =>
    `<span title="${label}">${n(prod[id])}</span>`
  ).join("");
}

function renderCityHudHtml() {
  const stats = getHeroStats(state);
  const prod = getProduction(state);
  const quest = activeQuest();
  const readyQuests = hasClaimableQuests();
  const title = TITLES.find((t) => t.id === state.activeTitleId) ?? getHeroTitle(stats.power);
  const coach = getOnboardingStep(state);
  const hasMail = (state.mail ?? []).some((m) => !m.read && m.reward && !m.claimed);
  const daily = QUESTS.filter((q) => q.cat === "daily");
  const claimedDaily = daily.filter((q) => state.claimedQuests.includes(q.id)).length;
  const season = getSeasonStatus();
  return `
    ${renderOnboardingBanner(state)}
    <section class="ref-hero" aria-label="Kahraman">
      <button class="ref-portrait" data-modal="hero" aria-label="${esc(state.heroName)} · Kahraman">
        ${state.classId !== "knight" ? `<img src="./assets/hero-${state.classId}.jpg" alt="">` : ""}
      </button>
      <span class="ref-level" title="Seviye ${state.level} · XP ${n(state.xp)} / ${n(xpForLevel(state.level))}">${state.level}</span>
      <button class="ref-name" data-modal="rename" style="--name-size:${Math.min(23, Math.max(12, 139 / Math.max(1, state.heroName.length)))}px" title="Kahraman adını düzenle">${esc(state.heroName)}</button>
      <button class="ref-title" data-modal="titles">${esc(title.name)}</button>
      <button class="ref-power" data-modal="hero" aria-label="Savaş gücü ${n(stats.power)}">${n(stats.power)}</button>
      <button class="ref-rank" data-modal="rank" title="Arena sıralaması" aria-label="Arena sıralaması ${state.arenaRank}">#${state.arenaRank}</button>
    </section>
    <section class="ref-resources" aria-label="Kaynaklar">
      ${cityResources.map(({ id, label, modal }) => `<button class="ref-currency" data-modal="${modal}" title="${label}" aria-label="${label} ${n(state[id])}">${n(state[id])}</button>`).join("")}
      <button class="ref-currency ref-rate" data-modal="city" title="Dakikada üretilen altın">${n(prod.goldPerMin)}/dk</button>
    </section>
    <nav class="ref-tools" aria-label="Hızlı menü">
      <button data-modal="events" title="Etkinlikler" aria-label="Etkinlikler"></button>
      <button data-modal="quests" data-subtab="quest:daily" title="Günlük Görevler" aria-label="Günlük Görevler"></button>
      <button data-modal="social" title="Arkadaş ve Posta" aria-label="Arkadaş ve Posta">${hasMail ? '<i class="ref-alert"></i>' : ""}</button>
      <details class="city-more">
        <summary title="Bildirimler ve diğer menüler" aria-label="Bildirimler ve diğer menüler">${readyQuests ? '<i class="ref-alert"></i>' : ""}</summary>
        <div class="ref-menu">
          <button data-modal="rank">Yerel Sıralama</button>
          <button data-modal="titles">Unvan Koleksiyonu</button>
          <button data-modal="pet">Evcil Hayvanlar</button>
          <button data-modal="bestiary">Yaratık Defteri</button>
          <button data-action="toggle-chat">Yerel Sohbet</button>
          <button data-modal="events">Etkinlikler</button>
          <button data-modal="quests" data-subtab="quest:daily">Günlük Görevler</button>
          <button data-modal="settings">Ayarlar</button>
          ${coach ? `<button ${coach.action ? `data-action="${coach.action}"` : `data-modal="${coach.modal}"`} title="${esc(coach.text)}">${esc(coach.btn)}</button>` : ""}
        </div>
      </details>
      <button data-modal="settings" title="Ayarlar" aria-label="Ayarlar"></button>
      <button data-action="city-fullscreen" title="Tam ekranı değiştir" aria-label="Tam ekranı değiştir"></button>
    </nav>
    <section class="ref-production" aria-label="Şehir üretimi">
      <span class="ref-production-label">Şehir Üretimi (Birikim)</span>
      <strong id="live-prod-text">${productionAmounts(prod)}</strong>
      <button data-action="collect-tax" title="Biriken üretimi topla" aria-label="Biriken üretimi topla" ${prod.gold + prod.daru + prod.crystal ? "" : "disabled"}></button>
    </section>
    <nav class="ref-rail" aria-label="Şehir kısayolları">
      ${cityShortcuts.map(([modal,label]) => `<button data-modal="${modal}" title="${label}" aria-label="${label}"></button>`).join("")}
    </nav>
    <aside class="ref-chat ${chatOpen ? "expanded" : ""}">
      <button class="ref-chat-toggle" data-action="toggle-chat" aria-expanded="${chatOpen}">💬 Yerel Sohbet</button>
      ${chatOpen ? `<div class="chat-body" id="chat-body">
        ${chatMessages.slice(-8).map((m) => `<div class="chat-line ${m.ch === "sys" ? "sys" : ""}"><b>[${esc(m.sender)}]</b> ${esc(m.text)}</div>`).join("")}
      </div><form class="chat-form" id="chat-form"><input id="chat-input" maxlength="80" placeholder="Mesaj yaz..." aria-label="Sohbet mesajı"><button type="submit">Gönder</button></form>` : ""}
    </aside>
    <aside class="ref-quest" aria-label="Görev takibi">
      <button class="ref-quest-main" data-subtab="quest:main" data-modal="quests" aria-label="Aktif görevler"></button>
      <button class="ref-ach" data-subtab="quest:ach" data-modal="quests" aria-label="Başarımlar"></button>
      <div class="ref-objective"><h4>${esc(quest?.title ?? "Görevler tamamlandı")}</h4><p>${esc(quest?.desc ?? "")}</p></div>
      <div class="ref-progress" role="progressbar" aria-label="Görev ilerlemesi" aria-valuenow="${Number(quest?.ready ?? true)}" aria-valuemin="0" aria-valuemax="1">
        <i style="width:${quest && !quest.ready ? 0 : 100}%"></i>
      </div>
      <span class="ref-count">${quest && !quest.ready ? 0 : 1}/1</span>
      <div class="ref-rewards">${cityResources.filter(({id})=>quest?.reward[id]).map(({id,label})=>`<span title="${label}"><i class="coin-${id}"></i>${n(quest.reward[id])}</span>`).join("")}</div>
      ${quest?.ready ? `<button class="ref-go" data-action="claim-quest" data-id="${quest.id}">Ödülü Al</button>` : `<button class="ref-go" data-subtab="quest:${quest?.cat ?? "main"}" data-modal="quests">${quest ? "Göreve Git" : "Görevleri Aç"}</button>`}
      <button class="ref-daily" data-subtab="quest:daily" data-modal="quests">Günlük Görevler (${claimedDaily}/${daily.length})</button>
      <button class="ref-main" data-subtab="quest:main" data-modal="quests" aria-label="Ana Görevler"></button>
    </aside>
    <button class="ref-season" data-modal="events" data-event-season title="Sezon Etkinliği" aria-label="Sezon Etkinliği · ${esc(season.theme.name)}"><span>${season.active ? "Aktif Sezon" : "Yaklaşan Sezon"}</span><strong>${esc(season.theme.name)}</strong></button>
    <nav class="ref-dock" aria-label="Oyun Menüsü">
      ${cityDock.map(([modal,label,key],i) => `<button data-modal="${modal}" title="${label} [${key}]${isFeatureUnlocked(state,modal) ? "" : ` · Seviye ${UNLOCK_LEVELS[modal]}`}" aria-label="${label}" ${modal==="city" ? 'aria-current="page"' : ""} style="--index:${i}"><span>${label}</span>${modal === "quests" && readyQuests ? '<i class="ref-alert"></i>' : ""}</button>`).join("")}
    </nav>`;
}

// --- BAG / INVENTORY MODAL BODY ---
function renderBagModalBody() {
  const stats = getHeroStats(state);
  const owned = [...state.gear.owned].sort((a, b) => {
    const aEq = Object.values(state.gear.equipped).includes(a) ? 1 : 0;
    const bEq = Object.values(state.gear.equipped).includes(b) ? 1 : 0;
    if (aEq !== bEq) return bEq - aEq;
    return getItemPowerScore(state, b) - getItemPowerScore(state, a);
  });

  const canForge = isFeatureUnlocked(state, "forge");
  const recoverable = getRecoverableCampaignGear(state);
  return `
    <div class="bag-toolbar">
      <div class="bag-summary">
        <span class="sg-pill">⚔ SG ${n(stats.power)}</span>
        <span class="bag-meta">${owned.length} Ekipman · 🧪 ${state.potions.hp_pot ?? 0} Can İksiri · ⚗ ${state.potions.rage_pot ?? 0} Öfke İksiri</span>
      </div>
      <div class="bag-toolbar-actions">
        <button type="button" class="btn btn-gold btn-sm" data-action="equip-best">⚡ En İyileri Kuşan</button>
        <button type="button" class="btn btn-sm" data-action="open-loadouts">Dizilimler</button>
        <button type="button" class="btn btn-sm ${canForge ? "" : "locked"}" data-modal="forge">⚒ Demirci</button>
        <button type="button" class="btn btn-crimson btn-sm" data-action="salvage-common">♻ Sıradanları Erit</button>
        <button type="button" class="btn btn-crimson btn-sm" data-action="salvage-rare">♻ Nadirleri Erit</button>
      </div>
    </div>

    ${recoverable.length ? `
      <div class="card">
        <h3 class="card-title">Geri Alınabilir Sefer Ödülleri</h3>
        <div class="bag-item-actions">
          ${recoverable.map((dungeon) => `<button type="button" class="btn btn-sm btn-emerald" data-action="recover-campaign-gear" data-id="${dungeon.id}">${ITEMS[dungeon.rewards.gear].name} · Geri Al</button>`).join("")}
        </div>
      </div>` : ""}
    <div class="bag-section-title">Kuşanılan Yuvalar (6 Yuva)</div>
    <div class="gear-slot-grid">
      ${Object.values(GEAR_SLOTS).map((slot) => {
        const id = state.gear.equipped[slot.id];
        const item = id ? ITEMS[id] : null;
        const eff = id ? getItemEffectiveStats(state, id) : null;
        const col = item ? RARITY_COLORS[item.rarity].color : "var(--muted)";
        return `
          <button type="button" style="--slot-col:${col}" class="gear-slot ${eff ? enhClass(eff.enh) : ""}" ${id ? `data-action="open-forge-item" data-id="${id}"` : "disabled"}>
            ${item ? `<img src="${item.icon}" alt="">` : `<div style="width:40px;height:40px;display:flex;align-items:center;justify-content:center;font-size:20px;background:rgba(255,255,255,.04);border-radius:8px">${slot.icon}</div>`}
            <div>
              <small>${slot.name}</small>
              <strong style="color:${col}">${item ? `${item.name}${eff.enh ? ` +${eff.enh}` : ""}` : "Boş"}</strong>
              ${eff?.gemBonus ? `<small style="color:${eff.gemBonus.color}">◆ ${eff.gemBonus.name} Sv.${eff.gemBonus.level}</small>` : ""}
            </div>
          </button>`;
      }).join("")}
    </div>

    <div class="bag-section-title">İksirler & Sarf Malzemeleri</div>
    <div class="grid-2" style="margin-bottom:16px">
      ${Object.values(POTIONS).map((pot) => `
        <div class="card bag-pot-card">
          <div class="card-head">
            <span class="card-title">${pot.icon} ${pot.name}</span>
            <span class="pin-lvl">x${state.potions[pot.id] ?? 0}</span>
          </div>
          <p class="card-desc">${pot.desc}</p>
          <button type="button" class="btn btn-sm ${isFeatureUnlocked(state, "shop") ? "" : "locked"}" data-modal="shop">🛒 Pazar'dan Al</button>
        </div>
      `).join("")}
    </div>

    <div class="bag-section-title">Çanta Eşyaları (${owned.length})</div>
    <div class="bag-item-grid">
      ${owned.map((id) => {
        const item = ITEMS[id];
        if (!item) return "";
        const eff = getItemEffectiveStats(state, id);
        const slotId = item.slot;
        const equippedId = state.gear.equipped[slotId];
        const isEq = equippedId === id;
        const campaignReward = isCampaignGearReward(id);
        const delta = isEq ? 0 : getHeroStats(equipItem(state, id)).power - stats.power;
        const rCol = RARITY_COLORS[item.rarity].color;
        return `
          <div class="card bag-item-card ${isEq ? "is-equipped" : ""}" style="border-color:${isEq ? "rgba(59,130,246,.55)" : `${rCol}44`}">
            <div class="bag-item-head">
              <img class="bag-item-icon" src="${item.icon}" alt="">
              <div style="flex:1;min-width:0">
                <div class="card-title" style="color:${rCol};font-size:13px">${item.name}${eff.enh ? ` +${eff.enh}` : ""}</div>
                <small style="color:var(--muted)">${RARITY_COLORS[item.rarity].label} · ${GEAR_SLOTS[slotId].name}</small>
                ${Object.values(CLASS_SETS).some((set) => [set.weapon, set.rewardPiece].includes(id))
                  ? '<small class="gear-set-piece">Sınıf seti</small>' : ""}
                ${campaignReward ? '<small class="gear-set-piece">Sefer ödülü · Eritilemez</small>' : ""}
              </div>
              ${isEq
                ? `<span class="bag-badge eq">✓ Kuşanılı</span>`
                : delta > 0
                  ? `<span class="bag-badge up">▲ +${n(delta)} SG</span>`
                  : delta < 0
                    ? `<span class="bag-badge down">▼ ${n(delta)} SG</span>`
                    : `<span class="bag-badge same">Eşit</span>`}
            </div>
            <div class="bag-stats-line">
              ${eff.atk ? `<span>⚔ +${n(eff.atk)}</span>` : ""}
              ${eff.hp ? `<span>❤ +${n(eff.hp)}</span>` : ""}
              ${eff.def ? `<span>🛡 +${n(eff.def)}</span>` : ""}
              ${eff.crit ? `<span>🎯 +%${eff.crit}</span>` : ""}
              ${eff.gemBonus ? `<span style="color:${eff.gemBonus.color}">◆ Sv.${eff.gemBonus.level}</span>` : ""}
              ${eff.reforge ? `<span style="color:${RARITY_COLORS[eff.reforge.rarity].color}">✨ ${eff.reforge.label}</span>` : ""}
            </div>
            <div class="bag-item-actions">
              ${!isEq ? `<button type="button" class="btn btn-emerald btn-sm" data-action="equip-item" data-id="${id}">Kuşan</button>` : ""}
              <button type="button" class="btn btn-sm" data-action="open-forge-item" data-id="${id}">⚒ Demirci</button>
              ${!isEq && !campaignReward ? `<button type="button" class="btn btn-crimson btn-sm" data-action="salvage-item" data-id="${id}" ${(state.gear.locks ?? {})[id] ? "disabled" : ""}>♻ Erit</button>` : ""}
              <button type="button" class="btn btn-sm ${(state.gear.locks ?? {})[id] ? "btn-emerald" : ""}" data-action="${(state.gear.locks ?? {})[id] ? "unlock-item" : "lock-item"}" data-id="${id}" title="${(state.gear.locks ?? {})[id] ? "Kilidi Aç" : "Kitle"}">
                ${(state.gear.locks ?? {})[id] ? "🔓" : "🔒"}
              </button>
              <button type="button" class="btn btn-sm" data-action="compare-item" data-id="${id}" title="Karşılaştır">⚖</button>
            </div>
          </div>`;
      }).join("")}
    </div>`;
}

// --- HERO & FORGE MODAL BODY ---
function renderClassSetCard(isForge) {
  const set = getClassSetStatus(state);
  const hasWeapon = state.gear.owned.includes(set.weapon);
  const canCraft = state.cleared.includes("d4") && canAfford(state, CLASS_SET_COST);
  return `
    <section class="card build-set-card ${set.active ? "set-active" : ""}">
      <div class="card-head"><strong>${esc(set.name)}</strong><span>${set.equipped}/2 kuşanıldı</span></div>
      <p>${esc(set.desc)}</p>
      <ul>
        <li>${hasWeapon ? "✓" : "◇"} ${ITEMS[set.weapon].name} · Demirci sentezi</li>
        <li>${state.gear.owned.includes(set.rewardPiece) ? "✓" : "◇"} ${ITEMS[set.rewardPiece].name} · Keşifte Mühürlü Geçit finali</li>
      </ul>
      ${isForge && !hasWeapon ? `
        ${costHtml(CLASS_SET_COST, state)}
        <button type="button" class="btn btn-emerald btn-sm" data-action="craft-class-set" ${canCraft ? "" : "disabled"}>
          ${state.cleared.includes("d4") ? "Set Silahını Sentezle" : "Kızıl Hisar tamamlanınca açılır"}
        </button>` : ""}
    </section>`;
}

function renderLoadoutEditor() {
  return `
    <p class="card-desc">Eşyalarını, ön hat birliğini, perini ve savaş rünlerini kaydet. Savaş Alanları’ndan tek tuşla değiştir.</p>
    <div class="grid-3 loadout-grid">
      ${Object.entries(LOADOUT_SLOTS).map(([id, label]) => {
        const preview = previewLoadout(state, id);
        const saved = preview?.saved;
        const gear = saved ? Object.values(saved.gear).filter(Boolean).map((itemId) => ITEMS[itemId].name) : [];
        return `
          <section class="card loadout-card ${preview?.active ? "loadout-active" : ""}">
            <div class="card-head"><h3>${esc(saved?.name ?? label)}</h3>
              ${preview?.active ? "<small>✓ Kuşanılı</small>" : !saved ? "<small>Boş yuva</small>" : ""}</div>
            ${saved ? `
              <p>${esc(TROOPS[saved.troop].name)} · ${saved.sylph ? esc(SYLPHS[saved.sylph].name) : "Peri yok"}</p>
              <p>${saved.runes.length ? saved.runes.map((rid) => esc(RUNES[rid].name)).join(", ") : "Rün yok"}</p>
              <p>${gear.length ? gear.map(esc).join(", ") : "Eşya yok"}</p>
              <p><strong>⚔ ${n(getHeroStats(preview.state).power)} SG</strong></p>
              ${preview.missing.length ? `<p class="loadout-missing">Eksik · ${preview.missing.map(esc).join(", ")}</p>` : ""}
              <button type="button" class="btn btn-emerald btn-sm" data-action="loadout-apply" data-id="${id}" ${preview.active ? "disabled" : ""}>Dizilimi Kullan</button>` : ""}
            <form class="loadout-save-form" data-loadout-id="${id}">
              <label for="loadout-${id}">Dizilim adı</label>
              <input id="loadout-${id}" name="loadoutName" class="name-input" maxlength="22" value="${esc(saved?.name ?? label)}">
              <button type="submit" class="btn btn-sm">Mevcut Dizilimi Kaydet</button>
            </form>
          </section>`;
      }).join("")}
    </div>`;
}

function renderQuickLoadouts() {
  const slots = Object.keys(LOADOUT_SLOTS).map((id) => ({ id, preview: previewLoadout(state, id) })).filter(({ preview }) => preview);
  return slots.length ? `
    <div class="loadout-shortcuts" aria-label="Savaş dizilimleri">
      ${slots.map(({ id, preview }) => `<button type="button" class="btn btn-sm ${preview.active ? "btn-emerald" : ""}"
        data-action="loadout-apply" data-id="${id}" ${preview.active ? "disabled" : ""}>${preview.active ? "✓ " : ""}${esc(preview.saved.name)}${preview.missing.length ? ` · ${preview.missing.length} eksik` : ""}</button>`).join("")}
      <button type="button" class="btn btn-sm" data-action="open-loadouts">Düzenle</button>
    </div>` : "";
}

function renderHeroModalBody(isForge = false) {
  const cls = CLASSES[state.classId];
  const stats = getHeroStats(state);
  const tab = isForge ? "gear" : heroTab;
  const forgeLvl = (state.buildings.forge ?? 1) - 1;

  const tabsHtml = isForge ? "" : `
    <div class="sub-tabs">
      <button type="button" class="sub-tab ${tab === "gear" ? "active" : ""}" data-subtab="hero:gear">⚔ Ekipman</button>
      <button type="button" class="sub-tab ${tab === "loadouts" ? "active" : ""}" data-subtab="hero:loadouts">Dizilimler</button>
      <button type="button" class="sub-tab ${tab === "skills" ? "active" : ""}" data-subtab="hero:skills">🔥 Beceriler</button>
      <button type="button" class="sub-tab ${tab === "wings" ? "active" : ""}" data-subtab="hero:wings">🪽 Kanatlar</button>
      <button type="button" class="sub-tab ${tab === "costume" ? "active" : ""}" data-subtab="hero:costume">👗 Kostüm</button>
      <button type="button" class="sub-tab ${tab === "mount" ? "active" : ""}" data-subtab="hero:mount">🐎 Binekler</button>
      <button type="button" class="sub-tab ${tab === "sylph" ? "active" : ""}" data-subtab="hero:sylph">🌟 Peri (Sylph)</button>
      <button type="button" class="sub-tab ${tab === "astral" ? "active" : ""}" data-subtab="hero:astral">✨ Yıldız Falı</button>
      <button type="button" class="sub-tab ${tab === "runes" ? "active" : ""}" data-subtab="hero:runes">🔮 Rünler</button>
      <button type="button" class="sub-tab ${tab === "talents" ? "active" : ""}" data-subtab="hero:talents">🌟 Yetenek & Terfi (${getAvailableTalentPoints(state)})</button>
    </div>`;

  if (tab === "skills") {
    return `${tabsHtml}
      <p style="color:var(--muted);margin-bottom:12px">Sınıf becerilerini Sv.10'a kadar yükselt. Her seviye hasar, iyileştirme ve etki gücünü kalıcı olarak artırır.</p>
      <div class="grid-2">
        ${cls.skills.map((sk) => {
          const lvl = getSkillLevel(state, sk.id);
          const cost = getSkillUpgradeCost(state, sk.id);
          const eff = Math.round((sk.mult + (lvl - 1) * (sk.perLvl ?? 0.08)) * 100);
          return `
            <div class="card">
              <div class="card-head">
                <span class="card-title">${sk.icon} ${sk.name}</span>
                <span class="pin-lvl">Sv.${lvl} / 10</span>
              </div>
              <p class="card-desc">${sk.desc}</p>
              <div style="font-size:12px;color:#fde68a;font-weight:700">Mevcut Güç Çarpanı: %${eff} ${sk.cost ? `· 🔥${sk.cost} Öfke` : `· +${sk.rageGain} Öfke`}</div>
              ${cost ? costHtml(cost, state) : `<div style="color:#4ade80;font-weight:700">MAKSİMUM</div>`}
              <button type="button" class="btn btn-sm ${canAfford(state, cost) ? "btn-gold" : ""}" data-action="upgrade-skill" data-id="${sk.id}" ${!cost || !canAfford(state, cost) ? "disabled" : ""}>
                ${cost ? upgradeLabel(lvl + 1) : "Tamamlandı"}
              </button>
            </div>`;
        }).join("")}
      </div>`;
  }

  if (tab === "costume") {
    const owned = state.costumes?.owned ?? ["cos_default"];
    const active = state.costumes?.active || "cos_default";
    return `${tabsHtml}
      <p style="color:var(--muted);margin-bottom:12px">Açtığın <b>tüm kostümlerin</b> özellikleri üst üste eklenir (Moda Koleksiyonu) ve seçtiğin kostüm kahramanının savaş görünümünü değiştirir!</p>
      <div class="grid-2">
        ${COSTUMES.map((c) => {
          const isOwned = owned.includes(c.id);
          const isAct = active === c.id;
          return `
            <div class="card" style="border-color:${isAct ? "var(--gold-bright)" : ""}">
              <div class="card-head">
                <span class="card-title">👗 ${c.name}</span>
                <span class="pin-lvl">${isAct ? "✓ Giyili" : isOwned ? "Açık" : "Kilitli"}</span>
              </div>
              <div style="display:flex;gap:12px;align-items:center">
                ${heroImgHtml(cls.id, cls.sprite, `style="width:68px;height:68px;object-fit:contain;filter:${c.filter}" alt=""`)}
                <div class="card-desc">
                  <div>${c.desc}</div>
                  <div style="color:#fde68a;margin-top:4px;font-weight:700">⚔+${c.atk} · ❤+${c.hp} · 🎯+%${c.crit}</div>
                </div>
              </div>
              ${!isOwned && c.cost ? costHtml(c.cost, state) : ""}
              <button type="button" class="btn btn-sm ${isAct ? "btn-emerald" : isOwned ? "" : "btn-gold"}" data-action="costume-act" data-id="${c.id}" ${isAct || (!isOwned && !canAfford(state, c.cost)) ? "disabled" : ""}>
                ${isAct ? "✓ Aktif Görünüm" : isOwned ? "Kostümü Giy" : "Aç & Giy"}
              </button>
            </div>`;
        }).join("")}
      </div>`;
  }

  if (tab === "wings") {
    const cur = WING_TIERS[state.wingLevel ?? 0];
    const next = WING_TIERS[(state.wingLevel ?? 0) + 1];
    return `${tabsHtml}
      <div class="mode-hero-card" style="margin-bottom:14px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:700">MEVCUT KANAT AŞAMASI (Sv.${cur.level}/5)</div>
          <h3 style="font-family:var(--font-display);font-size:24px;color:var(--gold-bright);margin:4px 0">${cur.icon} ${cur.name}</h3>
          <div class="cost-row" style="color:#e2e8f0;margin-top:6px">
            <span>⚔ +${cur.atk} Saldırı</span><span>❤ +${cur.hp} Can</span><span>🛡 +${cur.def} Savunma</span><span>🎯 +%${cur.crit} Kritik</span>
          </div>
        </div>
        <div>
          ${next ? `
            <div style="margin-bottom:8px;text-align:right"><small style="color:var(--muted)">Sonraki: ${next.icon} ${next.name}</small>${costHtml(cur.cost, state)}</div>
            <button type="button" class="btn btn-gold" data-action="upgrade-wings" ${!canAfford(state, cur.cost) ? "disabled" : ""}>🪽 Kanat Evrimleştir</button>
          ` : `<div style="color:#fde047;font-weight:800;font-size:16px">👑 MAKSİMUM KANAT</div>`}
        </div>
      </div>
      <div class="grid-3">
        ${WING_TIERS.slice(1).map((w) => `
          <div class="card" style="border-color:${(state.wingLevel ?? 0) >= w.level ? "var(--gold-bright)" : ""};opacity:${(state.wingLevel ?? 0) >= w.level ? 1 : 0.6}">
            <div class="card-title">${w.icon} ${w.name}</div>
            <div style="font-size:12px;color:var(--muted)">⚔ +${w.atk} · ❤ +${w.hp} · 🛡 +${w.def} · 🎯 +%${w.crit}</div>
          </div>
        `).join("")}
      </div>`;
  }

  if (tab === "mount") {
    const cur = MOUNT_TIERS[state.mountLevel ?? 0];
    const next = MOUNT_TIERS[(state.mountLevel ?? 0) + 1];
    return `${tabsHtml}
      <div class="mode-hero-card" style="margin-bottom:14px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:700">MEVCUT BİNEK AŞAMASI (Sv.${cur.level}/6)</div>
          <h3 style="font-family:var(--font-display);font-size:24px;color:var(--gold-bright);margin:4px 0">${cur.icon} ${cur.name}</h3>
          <div class="cost-row" style="color:#e2e8f0;margin-top:6px">
            <span>⚔ +${cur.atk} Saldırı</span><span>❤ +${cur.hp} Can</span><span>🛡 +${cur.def} Savunma</span><span>🎯 +%${cur.crit} Kritik</span>
          </div>
        </div>
        <div>
          ${next ? `
            <div style="margin-bottom:8px;text-align:right"><small style="color:var(--muted)">Sonraki: ${next.icon} ${next.name}</small>${costHtml(cur.cost, state)}</div>
            <button type="button" class="btn btn-gold" data-action="upgrade-mount" ${!canAfford(state, cur.cost) ? "disabled" : ""}>🐎 Bineği Evrimleştir</button>
          ` : `<div style="color:#fde047;font-weight:800;font-size:16px">🐉 MAKSİMUM BİNEK</div>`}
        </div>
      </div>
      <div class="grid-3">
        ${MOUNT_TIERS.slice(1).map((m) => `
          <div class="card" style="border-color:${(state.mountLevel ?? 0) >= m.level ? "var(--gold-bright)" : ""};opacity:${(state.mountLevel ?? 0) >= m.level ? 1 : 0.6}">
            <div class="card-title">${m.icon} ${m.name}</div>
            <div style="font-size:12px;color:var(--muted)">⚔ +${m.atk} · ❤ +${m.hp} · 🛡 +${m.def} · 🎯 +%${m.crit}</div>
          </div>
        `).join("")}
      </div>`;
  }

  if (tab === "loadouts") return tabsHtml + renderLoadoutEditor();
  if (tab === "sylph") {
    return `${tabsHtml}
      <p style="color:var(--muted);margin-bottom:12px">Aktif Perin hem sana kalıcı özellik kazandırır hem de savaşta her 2 turda bir otomatik özel yetenek kullanır!</p>
      <div class="grid-2">
        ${Object.values(SYLPHS).map((s) => {
          const owned = state.sylphs?.owned?.includes(s.id);
          const active = state.sylphs?.active === s.id;
          const lvl = state.sylphs?.levels?.[s.id] ?? 1;
          const upCost = owned ? (lvl < 10 ? { gold: 320 * lvl, crystal: 95 * lvl } : null) : s.unlockCost;
          return `
            <div class="card" style="border-color:${active ? s.color : ""}">
              <div class="card-head">
                <span class="card-title" style="color:${s.color}">${s.icon} ${s.name}</span>
                <span class="pin-lvl">${owned ? `Sv.${lvl}/10` : "Kilitli"}</span>
              </div>
              <p class="card-desc">${s.combatDesc}</p>
              <div style="font-size:12px;color:#e2e8f0">⚔ +${Math.round(s.base.atk * (1 + (lvl - 1) * 0.25))} · ❤ +${Math.round(s.base.hp * (1 + (lvl - 1) * 0.25))} · 🛡 +${Math.round(s.base.def * (1 + (lvl - 1) * 0.25))}</div>
              ${upCost ? costHtml(upCost, state) : `<div style="color:#4ade80;font-weight:700">MAKSİMUM</div>`}
              <div style="display:flex;gap:8px">
                <button type="button" class="btn btn-sm ${canAfford(state, upCost) ? "btn-gold" : ""}" data-action="sylph-upgrade" data-id="${s.id}" ${!upCost || !canAfford(state, upCost) ? "disabled" : ""}>
                  ${owned ? "Yükselt" : "Uyandır"}
                </button>
                ${owned ? `<button type="button" class="btn btn-sm ${active ? "btn-emerald" : ""}" data-action="sylph-activate" data-id="${active ? "none" : s.id}">${active ? "Periyi Dinlendir" : "Savaşa Al"}</button>` : ""}
              </div>
            </div>`;
        }).join("")}
      </div>`;
  }

  if (tab === "talents") {
    const pts = getAvailableTalentPoints(state);
    const rankName = getClassRankName(state);
    const promo = canPromoteClass(state);
    const nextRank = CLASS_PROMOTIONS[state.classId]?.[(state.promotionTier ?? 0) + 1];
    return `${tabsHtml}
      <div class="mode-hero-card" style="margin-bottom:14px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">SINIF TERFİSİ (KADEME ${state.promotionTier ?? 0}/2)</div>
          <h3 style="font-family:var(--font-display);font-size:22px;color:var(--gold-bright)">⚜ ${rankName}</h3>
          <p style="color:var(--muted);font-size:12px">Her sınıf terfisi tüm Saldırı, Can ve Savunma değerlerini kalıcı olarak +%16 çarpar!</p>
        </div>
        <div style="text-align:right">
          ${nextRank ? `
            <div style="font-size:12px;color:#fde68a;margin-bottom:6px">Sonraki: <b>${nextRank}</b></div>
            ${promo.cost ? costHtml(promo.cost, state) : ""}
            <button type="button" class="btn btn-gold btn-sm" style="margin-top:6px" data-action="promote-class" ${!promo.ok ? "disabled" : ""}>
              ${promo.ok ? "⚜ Terfi Et" : promo.reason}
            </button>
          ` : `<div style="color:#4ade80;font-weight:800">👑 MAKSİMUM TERFİ</div>`}
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
        <strong style="color:var(--gold-bright)">🌟 Kalan Yetenek Puanı: ${pts} (Her seviyede +1 Puan)</strong>
        <div style="display:flex;align-items:center;gap:8px">${costHtml({ gold: 300 }, state)}
          <button type="button" class="btn btn-sm ${canAfford(state, { gold: 300 }) ? "" : "locked"}" data-action="reset-talents" ${!canAfford(state, { gold: 300 }) ? "disabled" : ""}>↺ Sıfırla</button>
        </div>
      </div>
      <div class="grid-2">
        ${Object.values(TALENTS).map((t) => {
          const cur = state.talents?.[t.id] ?? 0;
          return `
            <div class="card">
              <div class="card-head">
                <span class="card-title">${t.icon} ${t.name}</span>
                <span class="pin-lvl">${cur} / ${t.maxLevel}</span>
              </div>
              <p class="card-desc">${t.desc} (${t.label} / seviye)</p>
              <button type="button" class="btn btn-sm ${pts > 0 && cur < t.maxLevel ? "btn-gold" : ""}" data-action="spend-talent" data-id="${t.id}" ${pts <= 0 || cur >= t.maxLevel ? "disabled" : ""}>
                ${cur >= t.maxLevel ? "MAKSİMUM" : "+1 Puan Ver"}
              </button>
            </div>`;
        }).join("")}
      </div>`;
  }

  if (tab === "runes") {
    const equippedRunes = getEquippedRunes(state);
    return `${tabsHtml}
      <p class="card-desc">Seçtiğin rünler savaşta <b>tur harcamadan</b> kullanılabilir ve dizilimle kaydedilir.</p>
      <div class="grid-2">
        ${Object.values(RUNES).map((r) => {
          const owned = (state.runes?.owned ?? []).includes(r.id);
          const lvl = state.runes?.levels?.[r.id] ?? 1;
          const cost = owned ? (lvl < 5 ? { gold: 450 * lvl, crystal: 130 * lvl } : null) : r.unlockCost;
          return `
            <div class="card" style="border-color:${owned ? r.color : ""}">
              <div class="card-head">
                <span class="card-title" style="color:${r.color}">${r.icon} ${esc(r.name)}</span>
                <span class="pin-lvl">${owned ? `Sv.${lvl}/5` : "Kilitli"}</span>
              </div>
              <p class="card-desc">${r.desc} (Bekleme: ${r.cooldown} tur)</p>
              ${cost ? costHtml(cost, state) : `<div style="color:#4ade80;font-weight:700">MAKSİMUM</div>`}
              <button type="button" class="btn btn-sm ${canAfford(state, cost) ? "btn-gold" : ""}" data-action="rune-upgrade" data-id="${r.id}" ${!cost || !canAfford(state, cost) ? "disabled" : ""}>
                ${owned ? "Rünü Yükselt" : "Rünü Aç"}
              </button>
              ${owned ? `<button type="button" class="btn btn-sm ${equippedRunes.includes(r.id) ? "btn-emerald" : ""}"
                data-action="rune-equip-toggle" data-id="${r.id}" aria-pressed="${equippedRunes.includes(r.id)}">${equippedRunes.includes(r.id) ? "✓ Savaşta Aktif" : "Savaşa Al"}</button>` : ""}
            </div>`;
        }).join("")}
      </div>`;
  }

  if (tab === "astral") {
    const eq = state.astrals?.equipped ?? [];
    return `${tabsHtml}
      <div class="mode-hero-card" style="margin-bottom:14px">
        <div>
          <h3 style="font-family:var(--font-display);color:var(--gold-bright)">✨ Yıldız Falı (Astral Çekilişi)</h3>
          <p style="color:var(--muted);font-size:12.5px">Altın harcayarak gökyüzünden nadir, destansı veya efsanevi Astral Yıldızlar yakala (en fazla 4 yuva, daha iyisi otomatik yerleşir).</p>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">${costHtml({ gold: 220 }, state)}
          <button type="button" class="btn btn-gold ${canAfford(state, { gold: 220 }) ? "" : "locked"}" data-action="roll-astral" ${!canAfford(state, { gold: 220 }) ? "disabled" : ""}>✨ Fal Çek</button>
        </div>
      </div>
      <div class="astral-grid">
        ${[0, 1, 2, 3].map((idx) => {
          const aid = eq[idx];
          const a = aid ? ASTRAL_POOL.find((x) => x.id === aid) : null;
          const col = a ? RARITY_COLORS[a.rarity].color : "var(--muted)";
          return `
            <div class="astral-orb" style="border-color:${a ? col : ""}">
              <div style="font-size:28px;margin-bottom:6px">${a ? "✦" : "○"}</div>
              <div style="font-weight:800;color:${col}">${a ? a.name : "Boş Yuva"}</div>
              <div style="font-size:12px;color:#cbd5e1;margin-top:3px">${a ? a.label : "Fal çek"}</div>
            </div>`;
        }).join("")}
      </div>`;
  }

  if (!state.gear.owned.includes(selectedItemId)) selectedItemId = state.gear.owned[0];
  const sel = ITEMS[selectedItemId];
  const selEnh = state.gear.enhances[selectedItemId] ?? 0;
  const selEnhMult = 1 + selEnh * (0.14 + forgeLvl * 0.012);
  const selGem = getGemInfo(state, selectedItemId);
  const selRf = state.gear.reforges?.[selectedItemId] ? REFORGE_POOL.find((x) => x.id === state.gear.reforges[selectedItemId]) : null;
  const enhCost = getEnhanceCost(state, selectedItemId);
  const isEquipped = Object.values(state.gear.equipped).includes(selectedItemId);
  const transfers = isForge && sel ? state.gear.owned.map((id) => ({
    id, cost: getEnhanceTransferCost(state, id, sel.id),
  })).filter(({ cost }) => cost) : [];

  return `${tabsHtml}
    ${stats.setBonuses.length ? `<div class="set-bonus-strip">${stats.setBonuses.map((b) => `<span class="set-chip">✨ ${b}</span>`).join("")}</div>` : ""}
    ${renderClassSetCard(isForge)}
    ${isForge && state.labyrinthFloor > 1 ? `
      <div class="card labyrinth-forge">
        <div class="card-head"><h3 class="card-title">Labirent Ekipmanı</h3><strong>✦ ${n(state.labyrinthSeals)} Mühür</strong></div>
        ${state.buildings.forge < LABYRINTH_FORGE_LEVEL ? `
          <p class="card-desc">Üretim için seviye ${LABYRINTH_FORGE_LEVEL} Demirci gerekli.</p>
          <div><button type="button" class="btn btn-sm" data-modal="city">Şehir Binaları</button></div>` : ""}
        <div class="grid-3">
          ${Object.entries(LABYRINTH_REWARDS).map(([id, seals]) => {
            const item = ITEMS[id];
            const owned = state.gear.owned.includes(id);
            const cost = { labyrinthSeals: seals };
            const ready = state.buildings.forge >= LABYRINTH_FORGE_LEVEL && !owned && canAfford(state, cost);
            return `<div class="card">
              <h4 class="card-title">${item.name}</h4>
              <p class="card-desc">⚔ +${item.atk} · ❤ +${item.hp} · 🛡 +${item.def} · 🎯 +%${item.crit}</p>
              ${costHtml(cost, state)}
              <button type="button" class="btn btn-sm ${ready ? "btn-gold" : ""}" data-action="craft-labyrinth-gear" data-id="${id}" ${ready ? "" : "disabled"}>
                ${owned ? "Çantanda Var" : "Üret"}
              </button>
            </div>`;
          }).join("")}
        </div>
      </div>` : ""}
    <div class="hero-modal-layout">
      <div class="hero-showcase">
        ${heroImgHtml(cls.id, cls.sprite, `style="filter:${activeCostumeFilter()}" alt="${esc(state.heroName)}"`)}
        <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin-top:6px">${esc(state.heroName)}</h3>
        <div style="font-size:12px;color:var(--muted)">${getClassRankName(state)} · Sv.${state.level}</div>
        <div class="sg-pill" style="margin:8px auto">⚔ SG ${n(stats.power)}</div>
        <div class="stat-grid">
          <div class="stat-box"><small>Saldırı</small><strong>⚔ ${n(stats.atk)}</strong></div>
          <div class="stat-box"><small>Maks. Can</small><strong>❤ ${n(stats.hp)}</strong></div>
          <div class="stat-box"><small>Savunma</small><strong>🛡 ${n(stats.def)}</strong></div>
          <div class="stat-box"><small>Kritik Şans</small><strong>🎯 %${stats.crit} (x${(stats.critDmgPct / 100).toFixed(2)})</strong></div>
          <div class="stat-box"><small>Can Çalma</small><strong>🩸 %${stats.lifesteal}</strong></div>
          <div class="stat-box"><small>Blok Şansı</small><strong>🛡 %${stats.blockChance}</strong></div>
        </div>
      </div>

      <div>
        <h4 style="color:var(--gold);margin-bottom:8px;font-size:12px;text-transform:uppercase;letter-spacing:.1em">Kuşanılan Yuvalar (6 Yuva)</h4>
        <div class="gear-slot-grid">
          ${Object.values(GEAR_SLOTS).map((slot) => {
            const id = state.gear.equipped[slot.id];
            const item = id ? ITEMS[id] : null;
            const enh = id ? (state.gear.enhances[id] ?? 0) : 0;
            const col = item ? RARITY_COLORS[item.rarity].color : "var(--muted)";
            return `
              <button type="button" style="--slot-col:${col}" class="gear-slot ${enhClass(enh)} ${id && id === selectedItemId ? "selected" : ""}" ${id ? `data-action="select-item" data-id="${id}"` : "disabled"}>
                ${item ? `<img src="${item.icon}" alt="">` : `<div style="width:40px;height:40px;display:flex;align-items:center;justify-content:center;font-size:20px;background:rgba(255,255,255,.04);border-radius:8px">${slot.icon}</div>`}
                <div>
                  <small>${slot.name}</small>
                  <strong style="color:${col}">${item ? `${item.name}${enh ? ` +${enh}` : ""}` : "Boş"}</strong>
                </div>
              </button>`;
          }).join("")}
        </div>

        <h4 style="color:var(--gold);margin-bottom:8px;font-size:12px;text-transform:uppercase;letter-spacing:.1em">Çanta (${state.gear.owned.length} Eşya)</h4>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px">
          ${state.gear.owned.map((id) => {
            const item = ITEMS[id];
            const enh = state.gear.enhances[id] ?? 0;
            const eq = Object.values(state.gear.equipped).includes(id);
            const col = RARITY_COLORS[item.rarity].color;
            return `
              <button type="button" class="btn btn-sm" style="border-color:${id === selectedItemId ? "#ffd97d" : col};background:${id === selectedItemId ? "rgba(230,184,92,.18)" : ""}" data-action="select-item" data-id="${id}">
                <span style="color:${col}">${item.name}${enh ? ` +${enh}` : ""}</span>${eq ? " ✓" : ""}
              </button>`;
          }).join("")}
        </div>

        ${sel ? `
          <div class="card">
            <div class="card-head">
              <span class="card-title" style="color:${RARITY_COLORS[sel.rarity].color}">${sel.name} ${selEnh ? `+${selEnh}` : ""}</span>
              <span style="font-size:12px;color:${RARITY_COLORS[sel.rarity].color}">${RARITY_COLORS[sel.rarity].label} · ${GEAR_SLOTS[sel.slot].name}</span>
            </div>
            <div class="cost-row" style="color:#e2e8f0">
              ${sel.atk ? `<span>⚔ +${Math.round(sel.atk * selEnhMult)} Saldırı</span>` : ""}
              ${sel.hp ? `<span>❤ +${Math.round(sel.hp * selEnhMult)} Can</span>` : ""}
              ${sel.def ? `<span>🛡 +${Math.round(sel.def * selEnhMult)} Savunma</span>` : ""}
              ${sel.crit ? `<span>🎯 +%${sel.crit} Kritik</span>` : ""}
              ${selGem ? `<span style="color:${GEMS[selGem.id].color}">◆ ${GEMS[selGem.id].name} Sv.${selGem.level} (+${Math.round(GEMS[selGem.id].baseVal * (1 + (selGem.level - 1) * 0.55))} ${GEMS[selGem.id].label})</span>` : ""}
              ${selRf ? `<span style="color:${RARITY_COLORS[selRf.rarity].color}">✨ Efsun: ${selRf.label}</span>` : ""}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:6px">
              ${!isEquipped ? `<button type="button" class="btn btn-emerald btn-sm" data-action="equip-item" data-id="${sel.id}">Kuşan</button>` : ""}
              <button type="button" class="btn btn-gold btn-sm" data-action="enhance-item" data-id="${sel.id}" ${!enhCost || !canAfford(state, enhCost) ? "disabled" : ""}>
                ⚒ +${selEnh + 1} Güçlendir
              </button>
              <button type="button" class="btn btn-sm ${canAfford(state, { gold: 250, crystal: 40 }) ? "" : "locked"}" data-action="reforge-item" data-id="${sel.id}" ${!canAfford(state, { gold: 250, crystal: 40 }) ? "disabled" : ""}>
                ✨ Efsunla
              </button>
              ${!isEquipped && !isCampaignGearReward(sel.id) ? `<button type="button" class="btn btn-crimson btn-sm" data-action="salvage-item" data-id="${sel.id}" ${state.gear.locks?.[sel.id] ? "disabled" : ""}>♻ Erit (+Kristal)</button>` : ""}
              ${enhCost ? costHtml(enhCost, state) : `<span style="color:#4ade80;font-weight:700">MAKS +20</span>`}
            </div>
            <div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.08)">
              <small style="color:var(--muted)">Taş Soketle / Yükselt (Sv.1 → Sv.5):</small>
              <div class="gem-bar">
                ${Object.values(GEMS).map((g) => {
                  const same = selGem?.id === g.id;
                  const nextLvl = same ? selGem.level + 1 : 1;
                  const gCost = nextLvl <= 5 ? Math.round(g.baseCost * Math.pow(1.55, nextLvl - 1)) : null;
                  return `
                    <button type="button" class="gem-chip" style="color:${g.color};border-color:${same ? g.color : ""}" data-action="socket-gem" data-id="${sel.id}" data-gem="${g.id}" ${!gCost || !canAfford(state, { crystal: gCost }) ? "disabled" : ""}>
                      ◆ ${esc(g.name)} ${gCost ? `Sv.${nextLvl} · 💎${gCost}` : "MAKS"}
                    </button>`;
                }).join("")}
              </div>
            </div>
            ${transfers.length ? `
              <div class="gear-transfer">
                <strong>Güçlendirme Aktar</strong>
                <p class="card-desc">Seçili eşyayı güçlendirmek için aynı yuvadaki bir eşyanın seviyelerini taşı.</p>
                ${transfers.map(({ id, cost }) => `<div class="gear-transfer-row">
                  <span>${ITEMS[id].name} +${state.gear.enhances[id]}</span>
                  ${costHtml(cost, state)}
                  <button type="button" class="btn btn-sm" data-action="transfer-enhancement" data-id="${id}" ${canAfford(state, cost) ? "" : "disabled"}>Aktar</button>
                </div>`).join("")}
              </div>` : ""}
          </div>
        ` : ""}
        ${isForge ? `
          <div style="margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,.1)">
            <h4 style="color:#f43f5e;margin-bottom:10px;font-size:12.5px;text-transform:uppercase;letter-spacing:.1em">🔥 Mitik Ekipman Sentezi (Endgame)</h4>
            <div class="grid-3">
              ${CRAFT_RECIPES.map((rec) => {
                const it = ITEMS[rec.itemId];
                const owned = state.gear.owned.includes(rec.itemId);
                return `
                  <div class="card" style="border-color:#f43f5e">
                    <div class="card-title" style="color:#f43f5e;font-size:13.5px">${it.name}</div>
                    <div style="font-size:11.5px;color:#cbd5e1">⚔+${it.atk} ❤+${it.hp} 🛡+${it.def} 🎯+%${it.crit}</div>
                    ${costHtml(rec.cost, state)}
                    <button type="button" class="btn btn-sm ${!owned && canAfford(state, rec.cost) ? "btn-crimson" : ""}" data-action="craft-mythic" data-id="${rec.id}" ${owned || !canAfford(state, rec.cost) ? "disabled" : ""}>
                      ${owned ? "✓ Sentezlendi" : "🔥 Sentezle"}
                    </button>
                  </div>`;
              }).join("")}
            </div>
          </div>
        ` : ""}
      </div>
    </div>`;
}

// --- MODALS ROUTER ---
function renderBossMasteries() {
  const earned = state.bossMasteries ?? [];
  return `
    <div class="card-head mastery-heading"><h3>Boss Ustalığı</h3><strong>${earned.length}/${Object.keys(BOSS_MASTERIES).length}</strong></div>
    <p class="card-desc">Görevin şartını aynı savaşta karşıla ve kazan. Ödül ilk başarında verilir.</p>
    <div class="grid-2">
      ${Object.entries(BOSS_MASTERIES).map(([id, challenge]) => {
        const dungeon = DUNGEONS.find((entry) => entry.id === id);
        const unlocked = dungeonUnlocked(state, id);
        const done = earned.includes(id);
        return `
          <section class="card mastery-card ${done ? "mastery-earned" : ""}">
            <div class="card-head"><h4>${esc(challenge.name)}</h4>${done ? "<small>✓ Tamamlandı</small>" : ""}</div>
            <p>${esc(dungeon.name)}</p><p>${esc(challenge.desc)}</p>
            ${costHtml(challenge.reward)}
            <button type="button" class="btn btn-sm ${unlocked && !done ? "btn-gold" : ""}" data-action="start-dungeon" data-id="${id}" ${unlocked ? "" : "disabled"}>
              ${done && unlocked ? "Tekrar Savaş" : unlocked ? "Meydan Oku" : "Zindan Kilitli"}
            </button>
          </section>`;
      }).join("")}
    </div>`;
}

function renderFinalCampaign() {
  const next = FINAL_CAMPAIGN.find((chapter) => !state.cleared.includes(chapter.dungeonId));
  return `
    <section class="final-campaign">
      <div class="card-head">
        <div><h3>Kadim Taht Harekâtı</h3><p>${next ? "Kızıl Hisar’dan Kadim Taht’a giden yolu aç." : "Kadim Taht fethedildi."}</p></div>
        <span class="sg-pill">${FINAL_CAMPAIGN.filter((c) => state.cleared.includes(c.dungeonId)).length}/3</span>
      </div>
      <ol class="campaign-chapters">
        ${FINAL_CAMPAIGN.map((chapter) => {
          const done = state.cleared.includes(chapter.dungeonId);
          return `<li><strong>${done ? "✓ " : ""}${esc(chapter.title)}</strong><p>${esc(chapter.brief)}</p>
            ${chapter === next ? `<button type="button" class="btn btn-gold btn-sm" data-action="start-dungeon" data-id="${chapter.dungeonId}">Harekâta Gir</button>` : ""}
          </li>`;
        }).join("")}
      </ol>
    </section>`;
}

const seasonDateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "UTC" });

function renderSeasonEvent() {
  const now = Date.now();
  const season = getSeasonStatus(now);
  const date = (value) => seasonDateFormat.format(new Date(value));
  if (!season.active) return `
    <section class="mode-hero-card season-event">
      <div><h3>${esc(season.theme.name)}</h3><p>${date(season.start)} tarihinde açılıyor.</p>
      <p>Her hafta yeni bir boss, görevler ve kostüm ödülü var.</p></div>
    </section>`;
  const progress = getSeasonProgress(state, now);
  const bonus = season.theme.bonus;
  const costume = COSTUMES.find((entry) => entry.id === season.theme.reward.costumeId);
  const bonusText = bonus.goldPct ? `+%${bonus.goldPct} Altın` : `+%${bonus.crystalPct} Kristal`;
  const bossWon = progress.counts.boss > 0;
  return `
    <section class="mode-hero-card season-event">
      <div><h3>${esc(season.theme.name)}</h3>
      <p>${date(season.start)} – ${date(season.end)} · Savaş ödülleri ${bonusText}, +%${bonus.xpPct} XP</p>
      <p><strong>${n(progress.marks)}/${SEASON_REWARD_MARKS} Mühür</strong> · ${esc(costume.name)} ve ${n(season.theme.reward.diamonds)} Elmas</p></div>
      <button type="button" class="btn btn-gold btn-sm" data-action="claim-season-reward"
        ${progress.rewardClaimed || progress.marks < SEASON_REWARD_MARKS ? "disabled" : ""}>${progress.rewardClaimed ? "✓ Ödül Alındı" : "Sezon Ödülünü Al"}</button>
    </section>
    <section class="mode-hero-card season-challenge">
      <div><h3>${esc(season.boss.name)}</h3><p>Haftalık boss · ${BOSS_MECHANICS[season.bossId].name}</p>
      <p>${BOSS_MECHANICS[season.bossId].hint}</p></div>
      <button type="button" class="btn btn-crimson btn-sm" data-action="start-season-boss" ${bossWon || state.level < 5 ? "disabled" : ""}>
        ${bossWon ? "✓ Bu Hafta Yenildi" : state.level < 5 ? "Seviye 5 Gerekli" : "Meydan Oku"}</button>
    </section>
    <h4 class="bag-section-title">Haftalık Sezon Görevleri</h4>
    <div class="grid-3">
      ${SEASON_MISSIONS.map((mission) => {
        const count = progress.counts[mission.id];
        const claimed = progress.claimed.includes(mission.id);
        return `
          <section class="card season-mission">
            <h4>${mission.name}</h4>
            <p>${mission.desc} · ${count}/${mission.goal}</p>
            <p>+${mission.marks} Mühür</p>
            ${costHtml(mission.reward)}
            <button type="button" class="btn btn-sm" data-action="claim-season-mission" data-id="${mission.id}" ${claimed || count < mission.goal ? "disabled" : ""}>
              ${claimed ? "✓ Alındı" : "Ödülü Al"}</button>
          </section>`;
      }).join("")}
    </div>`;
}

function renderModalHtml() {
  if (!activeModal) return "";
  let title = "";
  let body = "";

  if (activeModal === "rename") {
    title = "Kahraman Adı";
    body = `<form id="rename-form" class="name-row"><input class="name-input" name="heroName" maxlength="18" value="${esc(state.heroName)}" aria-label="Kahraman adı" required><button class="btn btn-gold" type="submit">Kaydet</button></form>`;
  } else if (activeModal === "city") {
    title = "🏰 Şehir Binaları & Vergi";
    const prod = getProduction(state);
    body = `${modalBannerHtml("bld-keep.jpg", "İmparatorluk Sarayı ve Şehir Yönetimi")}
      <div class="card" style="margin-bottom:14px;flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap">
        <div>
          <div class="card-title">💰 Şehir Hazinesi</div>
          <div class="card-desc">Biriken: 🪙 ${n(prod.gold)} Altın · 🟣 ${n(prod.daru)} Daru · 💎 ${n(prod.crystal)} Kristal (+${prod.goldPerMin} Altın/dk)</div>
        </div>
        <button type="button" class="btn btn-gold" data-action="collect-tax" ${prod.gold + prod.daru + prod.crystal <= 0 ? "disabled" : ""}>Vergiyi Topla</button>
      </div>
      <div class="grid-2">
        ${Object.values(BUILDINGS).filter((b) => !b.isPortal).map((b) => {
          const lvl = state.buildings[b.id];
          const cost = getBuildingCost(state, b.id);
          const block = getBuildingBlockReason(state, b.id);
          return `
            <div class="card">
              <div class="card-head">
                <span class="card-title">${b.icon} ${b.name}</span>
                <span class="pin-lvl">Sv.${lvl} / ${b.maxLevel}</span>
              </div>
              <p class="card-desc">${b.desc}</p>
              ${cost ? costHtml(cost, state) : `<div style="color:#4ade80;font-weight:700">Maksimum Seviye</div>`}
              <button type="button" class="btn ${!block && canAfford(state, cost) ? "btn-gold" : ""}" data-action="upgrade-building" data-id="${b.id}" ${!cost || block || !canAfford(state, cost) ? "disabled" : ""}>
                ${block ? block : cost ? upgradeLabel(lvl + 1) : "Tamamlandı"}
              </button>
            </div>`;
        }).join("")}
      </div>`;
  } else if (activeModal === "bag") {
    title = "🎒 Çanta & Envanter";
    body = renderBagModalBody();
  } else if (activeModal === "diamonds") {
    title = "💠 Elmas Kaynakları";
    body = `
      <p style="color:var(--muted);margin-bottom:12px">Elmas kazanabileceğin yerler. Günlük görevler, başarımlar, etkinlik çarkı ve savaş bileti en hızlı kaynaklar.</p>
      <div class="grid-2">
        <div class="card"><div class="card-title">☀ Günlük Görevler & Başarımlar</div><p class="card-desc">Günlük görevleri tamamla, başarım ödüllerini topla.</p><button type="button" class="btn btn-gold btn-sm" data-modal="quests" data-subtab="quest:daily">Görevlere Git →</button></div>
        <div class="card"><div class="card-title">🎡 Etkinlikler & Çark</div><p class="card-desc">Kader çarkında günde iki kez 60 Elmasa kadar ödül şansın var.</p><button type="button" class="btn btn-gold btn-sm" data-modal="events">Etkinliklere Git →</button></div>
        <div class="card"><div class="card-title">🎖 Savaş Bileti</div><p class="card-desc">Kademeleri geçtikçe ücretsiz ve altın bilet ödülleri.</p><button type="button" class="btn btn-gold btn-sm" data-modal="events" data-event-pass>Savaş Biletini Aç →</button></div>
        <div class="card"><div class="card-title">⚔ Arena & Labirent</div><p class="card-desc">Yeni Arena basamakları ve Labirent bossları ilk zaferde elmas kazandırır.</p><button type="button" class="btn btn-gold btn-sm" data-modal="campaign">Savaşa Git →</button></div>
      </div>`;
  } else if (activeModal === "hero" || activeModal === "forge") {
    title = activeModal === "forge" ? "⚒ Demirci — Güçlendirme, Taş & Eritme" : "🧙 Kahraman Gelişimi";
    body = (activeModal === "forge" ? modalBannerHtml("bld-forge.jpg", "Alevli Rün Dökümhanesi · +20 Güçlendirme, Efsun & Mitik Sentez") : "") + renderHeroModalBody(activeModal === "forge");
  } else if (activeModal === "barracks") {
    title = "🛡 Kışla — Birlik Eğitimi & Yıldız Evrimi";
    const cap = getTroopCapacity(state);
    const activeT = TROOPS[state.activeTroop];
    const starCost = getTroopStarCost(state);
    body = `
      <div class="grid-2" style="margin-bottom:14px">
        <div class="card">
          <div class="card-title">Aktif Birlik: ${activeT.name} (${state.troopCount} / ${cap})</div>
          <div class="card-desc">${activeT.passive} Kışla Sv.${state.buildings.barracks}</div>
          ${costHtml(activeT.cost, state)}
          <button type="button" class="btn btn-gold btn-sm" data-action="recruit-troop" ${state.troopCount >= cap || !canAfford(state, activeT.cost) ? "disabled" : ""}>
            ${state.troopCount >= cap ? "Kapasite Dolu" : "+1 Asker Eğit"}
          </button>
          <button type="button" class="btn btn-sm" data-modal="city">Kışlayı Yükselt</button>
        </div>
        <div class="card">
          <div class="card-title">⭐ Birlik Yıldızı: ${"★".repeat(state.troopStar ?? 1)} (${state.troopStar ?? 1}/5)</div>
          <div class="card-desc">Her yıldız tüm birliklerin Can ve Saldırısını kalıcı olarak +%28 artırır!</div>
          ${starCost ? costHtml(starCost, state) : `<div style="color:#4ade80;font-weight:700">MAKSİMUM YILDIZ</div>`}
          <button type="button" class="btn btn-emerald btn-sm" data-action="evolve-troop" ${!starCost || !canAfford(state, starCost) ? "disabled" : ""}>
            ${starCost ? "⭐ Yıldız Yükselt" : "Tamamlandı"}
          </button>
        </div>
      </div>
      <div class="grid-2">
        ${Object.values(TROOPS).map((t) => {
          const unlocked = state.buildings.barracks >= t.unlockBarracks;
          const isCur = state.activeTroop === t.id;
          return `
            <div class="card" style="border-color:${isCur ? "var(--gold-bright)" : ""}">
              <div class="card-head">
                <span class="card-title">${t.name}</span>
                <span style="font-size:11.5px;color:var(--gold)">${t.role}</span>
              </div>
              <div style="display:flex;gap:12px;align-items:center">
                <img src="${t.portrait}" alt="" style="width:54px;height:54px;border-radius:10px;object-fit:cover;border:1px solid var(--border)">
                <div class="card-desc">
                  <div>❤ ${t.hp} Can · ⚔ ${t.atk} Saldırı · 🛡 ${t.def} Savunma</div>
                  <div style="color:#fde68a;margin-top:3px">${t.passive}</div>
                </div>
              </div>
              <button type="button" class="btn btn-sm ${isCur ? "btn-emerald" : ""}" data-action="switch-troop" data-id="${t.id}" ${!unlocked || isCur ? "disabled" : ""}>
                ${!unlocked ? `Kışla Sv.${t.unlockBarracks} Gerekli` : isCur ? "✓ Aktif Birlik" : "Bu Birliği Kullan"}
              </button>
            </div>`;
        }).join("")}
      </div>`;
  } else if (activeModal === "academy") {
    title = "📜 Akademi — Kalıcı Teknolojiler";
    body = `${modalBannerHtml("bld-academy.jpg", "Kadim Büyü Akademisi · Kalıcı Güç Araştırmaları")}
      <div class="bag-item-actions" style="margin:12px 0"><button type="button" class="btn btn-sm" data-modal="city">Akademiyi Yükselt</button></div>
      <div class="grid-2">
        ${Object.values(ACADEMY_TECHS).map((t) => {
          const lvl = state.academy[t.id] ?? 0;
          const cost = getTechCost(state, t.id);
          return `
            <div class="card">
              <div class="card-head">
                <span class="card-title">${t.icon} ${t.name}</span>
                <span class="pin-lvl">Sv.${lvl} / ${t.maxLevel}</span>
              </div>
              <p class="card-desc">${t.desc} (Mevcut: +${lvl * t.perLevel}${t.stat.includes("Pct") || t.stat === "crit" ? "%" : ""})</p>
              ${cost ? costHtml(cost, state) : `<div style="color:#4ade80;font-weight:700">Maksimum</div>`}
              <button type="button" class="btn btn-sm ${canAfford(state, cost) ? "btn-gold" : ""}" data-action="upgrade-tech" data-id="${t.id}" ${!cost || !canAfford(state, cost) ? "disabled" : ""}>
                ${cost ? "Araştır" : "Tamamlandı"}
              </button>
            </div>`;
        }).join("")}
      </div>`;
  } else if (activeModal === "farm") {
    title = `🌾 Çiftlik (Sv.${state.buildings.farm ?? 1}) — Ekim & Hasat`;
    const now = Date.now();
    const readyCount = state.farmPlots.filter((p) => p && now >= p.readyAt).length;
    const emptyCount = state.farmPlots.filter((p) => !p).length;
    body = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:10px">
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          ${Object.values(FARM_CROPS).map((c) => `
            <button type="button" class="sub-tab ${selectedCropId === c.id ? "active" : ""}" data-action="pick-crop" data-id="${c.id}">
              ${c.icon} ${c.name} (🪙${c.cost.gold})
            </button>
          `).join("")}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-emerald btn-sm" data-action="plant-all" ${emptyCount === 0 || !canAfford(state, FARM_CROPS[selectedCropId].cost) ? "disabled" : ""}>🌱 Boşları Ek (${emptyCount})</button>
          <button type="button" class="btn btn-gold btn-sm" data-action="harvest-all" ${readyCount === 0 ? "disabled" : ""}>🌾 Tümünü Hasat Et (${readyCount})</button>
        </div>
      </div>
      <p style="color:var(--muted);font-size:12px">Seçili tohum: <b>${FARM_CROPS[selectedCropId].name}</b> — ${FARM_CROPS[selectedCropId].desc} Çiftlik seviyesi hasat verimini artırır ve büyüme süresini kısaltır.</p>
      <div class="farm-grid" id="farm-grid">
        ${state.farmPlots.map((p, idx) => {
          if (!p) {
            return `
              <div class="farm-plot">
                <div class="plot-ico">🟫</div>
                <strong>Boş Tarla #${idx + 1}</strong>
                <button type="button" class="btn btn-emerald btn-sm" data-action="plant-crop" data-id="${idx}" ${!canAfford(state, FARM_CROPS[selectedCropId].cost) ? "disabled" : ""}>Tohum Ek</button>
              </div>`;
          }
          const crop = FARM_CROPS[p.cropId];
          const rem = Math.max(0, Math.ceil((p.readyAt - now) / 1000));
          return `
            <div class="farm-plot ${rem === 0 ? "ready" : ""}">
              <div class="plot-ico">${crop.icon}</div>
              <strong>${crop.name}</strong>
              <span style="font-size:12px;color:${rem === 0 ? "#fde047" : "#93c5fd"}" data-plot-timer="${idx}">
                ${rem === 0 ? "✅ Hasada Hazır!" : `⏳ ${rem} sn kaldı`}
              </span>
            </div>`;
        }).join("")}
      </div>`;
  } else if (activeModal === "shop") {
    title = "🏪 Pazar — İksirler, Ekipman & Efsanevi Setler";
    body = `
      <div class="grid-2" style="margin-bottom:14px">
        ${Object.values(POTIONS).map((pot) => `
          <div class="card" style="border-color:var(--gold-dim)">
            <div class="card-head">
              <span class="card-title">${pot.icon} ${pot.name}</span>
              <span class="pin-lvl">Çantada: ${state.potions?.[pot.id] ?? 0}</span>
            </div>
            <p class="card-desc">${pot.desc}</p>
            <div style="display:flex;align-items:center;justify-content:space-between">
              ${costHtml(pot.cost, state)}
              <button type="button" class="btn btn-gold btn-sm" data-action="buy-potion" data-id="${pot.id}" ${!canAfford(state, pot.cost) ? "disabled" : ""}>Satın Al (+1)</button>
            </div>
          </div>
        `).join("")}
      </div>
      <div class="mode-hero-card" style="margin-bottom:14px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">İKSİR ÜRETME</div>
          <h3 style="font-family:var(--font-display);font-size:20px;color:var(--gold-bright)">🧪 Ajandı</h3>
        </div>
        <div class="grid-2">
          ${POTION_CRAFT_RECIPES.map((rec) => {
            const item = POTIONS[rec.itemId];
            const owned = (state.potions?.[rec.itemId] ?? 0) > 0;
            return `
              <div class="card" style="border-color:var(--gold-dim)">
                <div class="card-head">
                  <span class="card-title">${item.icon} ${item.name}</span>
                  <span class="pin-lvl">${rec.desc}</span>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;margin-top:8px">
                  ${costHtml(rec.cost, state)}
                  <button type="button" class="btn btn-emerald btn-sm" data-action="craft-potion" data-id="${rec.id}" ${!canAfford(state, rec.cost) ? "disabled" : ""}>Üret</button>
                </div>
              </div>`;
          }).join("")}
        </div>
      </div>
      <p style="color:var(--muted);margin-bottom:12px">Destansı ve Efsanevi set parçalarını toplayarak devasa Set Bonuslarını (2+ ve 4+ parça) aç!</p>
      <div class="grid-2">
        ${SHOP_OFFERS.map((offer) => {
          const item = ITEMS[offer.itemId];
          const owned = state.gear.owned.includes(offer.itemId);
          const col = RARITY_COLORS[item.rarity].color;
          return `
            <div class="card" style="border-color:${owned ? "rgba(74,222,128,.35)" : col}">
              <div class="card-head">
                <span class="card-title" style="color:${col}">${item.name}</span>
                <span style="font-size:11.5px;color:${col}">${RARITY_COLORS[item.rarity].label} · ${GEAR_SLOTS[item.slot].name}</span>
              </div>
              <div style="display:flex;gap:12px;align-items:center">
                <img src="${item.icon}" alt="" style="width:48px;height:48px;border-radius:8px;object-fit:cover">
                <div style="font-size:12px;color:#cbd5e1">
                  ${item.atk ? `⚔ +${item.atk} ` : ""}${item.hp ? `❤ +${item.hp} ` : ""}${item.def ? `🛡 +${item.def} ` : ""}${item.crit ? `🎯 +%${item.crit}` : ""}
                  <div style="margin-top:4px">${costHtml(offer.cost, state)}</div>
                </div>
              </div>
              <button type="button" class="btn btn-sm ${!owned && canAfford(state, offer.cost) ? "btn-gold" : ""}" data-action="buy-shop" data-id="${offer.id}" ${owned || !canAfford(state, offer.cost) ? "disabled" : ""}>
                ${owned ? "✓ Çantanda Var" : "Satın Al"}
              </button>
            </div>`;
        }).join("")}
      </div>`;
  } else if (activeModal === "campaign" || activeModal === "arena") {
    const arenaUnlocked = isFeatureUnlocked(state, "arena");
    const tab = activeModal === "arena" ? "arena" : campaignTab; // kilitliyken de Arena sekmesi/kartı görünür
    title = "⚔ Savaş Alanları";
    const myPower = getHeroStats(state).power;
    const subTabs = `
      <div class="sub-tabs">
        <button type="button" class="sub-tab ${tab === "dungeon" ? "active" : ""}" data-subtab="camp:dungeon">🗺 Tekli Zindanlar</button>
        <button type="button" class="sub-tab ${tab === "mastery" ? "active" : ""}" data-subtab="camp:mastery">🏅 Boss Ustalığı</button>
        <button type="button" class="sub-tab ${tab === "expedition" ? "active" : ""}" data-subtab="camp:expedition">🧭 5 Odalı Keşif</button>
        <button type="button" class="sub-tab ${tab === "labyrinth" ? "active" : ""}" data-subtab="camp:labyrinth">🗼 Yeraltı Labirenti (Kat ${state.labyrinthFloor ?? 1})</button>
        <button type="button" class="sub-tab ${tab === "worldboss" ? "active" : ""}" data-subtab="camp:worldboss">🐉 Dünya Boss'u</button>
        <button type="button" class="sub-tab ${tab === "mines" ? "active" : ""}" data-subtab="camp:mines">⛏ Dünya Madenleri (${(state.capturedMines ?? []).length}/4)</button>
        <button type="button" class="sub-tab ${tab === "arena" ? "active" : ""}" data-subtab="camp:arena">${arenaUnlocked ? `🏆 Arena (#${state.arenaRank})` : `🔒 Arena (Sv.${UNLOCK_LEVELS.arena})`}</button>
      </div>
      ${renderQuickLoadouts()}`;

    if (tab === "mastery") {
      body = subTabs + renderBossMasteries();
    } else if (tab === "expedition") {
      const exp = state.expedition;
      body = `${subTabs}
        ${!exp ? `
          <div class="mode-hero-card">
            <div>
              <div style="color:var(--gold);font-size:12px;font-weight:800">ODA ODA ZİNDAN KEŞFİ</div>
              <h3 style="font-family:var(--font-display);font-size:24px;color:#fff;margin:4px 0">🧭 5 Odalı Zindan Keşfi</h3>
              <p style="color:var(--muted);max-width:540px">Hazineyi bul ve yol ayrımında karar ver. Sunak saldırını artırır. Mühürlü Geçit daha zorlu bir final ve sınıf seti ganimeti sunar.</p>
            </div>
            <button type="button" class="btn btn-gold" data-action="start-expedition">🧭 Keşfi Başlat</button>
          </div>
        ` : `
          <div class="mode-hero-card" style="margin-bottom:12px">
            <div>
              <div style="color:var(--gold);font-size:12px;font-weight:800">AKTİF KEŞİF · KADEME ${exp.tier}${exp.buffPct ? ` · ✨ +%${exp.buffPct} Sunak Gücü` : ""}</div>
              <h3 style="font-family:var(--font-display);color:#fff">Oda ${Math.min(5, exp.current + 1)} / 5</h3>
              ${exp.route ? `<small>${exp.route === "risk" ? "Mühürlü Geçit" : "Sunak Yolu"}</small>` : ""}
            </div>
          </div>
          ${exp.nodes[exp.current]?.type === "fork" ? `
            <div class="grid-2 expedition-branches">
              <section class="card">
                <h4>✨ Sunak Yolu</h4><p>Bu keşifte +%25 saldırı kazan. Kalan iki odaya güçlenerek gir.</p>
                <button type="button" class="btn btn-emerald btn-sm" data-action="exp-branch" data-id="safe">Sunağa Git</button>
              </section>
              <section class="card">
                <h4>⚔ Mühürlü Geçit</h4><p>Bir ek savaş ve %12 daha güçlü rakipler. Finalde ${state.gear.owned.includes(CLASS_SETS[state.classId].rewardPiece) ? "150 ek Kristal" : ITEMS[CLASS_SETS[state.classId].rewardPiece].name} kazan.</p>
                <button type="button" class="btn btn-gold btn-sm" data-action="exp-branch" data-id="risk">Geçide Gir</button>
              </section>
            </div>` : ""}
          <div class="exp-path">
            ${exp.nodes.map((node, idx) => {
              const isCur = idx === exp.current && !node.cleared;
              return `
                <div class="exp-node ${node.cleared ? "cleared" : isCur ? "active" : ""}">
                  <div style="font-size:28px">${node.icon}</div>
                  <strong style="font-size:12px;color:${isCur ? "var(--gold-bright)" : "#fff"}">${node.name}</strong>
                  ${isCur && node.type === "fork" ? "<small>Yukarıdan rota seç</small>" : `
                    <button type="button" class="btn btn-sm ${isCur ? "btn-gold" : ""}" data-action="exp-step" data-id="${idx}" ${!isCur ? "disabled" : ""}>
                      ${node.cleared ? "✓ Geçildi" : isCur ? "İlerle" : "Kilitli"}
                    </button>`}
                </div>`;
            }).join("")}
          </div>
        `}`;
    } else if (tab === "labyrinth") {
      const fl = state.labyrinthFloor ?? 1;
      const encounter = fl <= MAX_LABYRINTH_FLOOR ? getLabyrinthEncounter(fl) : null;
      const isBoss = encounter?.boss;
      body = `${subTabs}
        <div class="mode-hero-card">
          <div>
            <div style="color:var(--gold);font-size:12px;font-weight:800">YERALTI LABİRENTİ ${isBoss ? "· BOSS KATI" : ""}</div>
            <h3 style="font-family:var(--font-display);font-size:26px;color:#fff;margin:4px 0">${encounter ? `Kat ${fl} · ${encounter.name}` : "Tüm katlar aşıldı"}</h3>
            ${encounter ? `<p class="card-desc">${encounter.tip}</p>
            <div class="cost-row" style="margin-top:10px">
              <span class="res-gold">🪙 ~${n(260 + fl * 125)}</span>
              <span class="res-daru">🟣 ~${n(70 + fl * 35)}</span>
              <span class="res-crystal">💎 ~${n(80 + fl * 42)}</span>
              ${isBoss ? `<span class="res-diamond">💠 +${40 + fl * 5} Elmas</span>` : ""}
              <span class="res-crystal">✦ +${isBoss ? 3 : 1} Mühür</span>
            </div>` : ""}
          </div>
          ${encounter ? `<button type="button" class="btn btn-crimson" data-action="start-labyrinth">⚔ Kat ${fl}'e Gir</button>` : ""}
        </div>
        <div class="card labyrinth-forge">
          <div class="card-head"><h4 class="card-title">✦ ${n(state.labyrinthSeals)} Labirent Mührü</h4></div>
          <p class="card-desc">Mühürlerle seviye ${LABYRINTH_FORGE_LEVEL} Demirci’de üç özel ekipmandan birini üret. Kat ilerlemenle kalıcı Prestij bonusları aç.</p>
          <div class="bag-item-actions">
            <button type="button" class="btn btn-sm" data-modal="forge">Demirci</button>
            <button type="button" class="btn btn-sm" data-modal="prestige">Prestij</button>
          </div>
        </div>`;
    } else if (tab === "worldboss") {
      body = `${subTabs}
        <div class="mode-hero-card boss">
          <div>
            <div style="color:#fca5a5;font-size:12px;font-weight:800">5 TUR HASAR YARIŞI</div>
            <h3 style="font-family:var(--font-display);font-size:26px;color:#fff;margin:4px 0">🐉 Dünya Boss'u: Kıyamet Titanı</h3>
            <p style="color:var(--muted);max-width:540px">Kıyamet Titanı'na 5 tur boyunca verebildiğin en yüksek hasarı ver! Verdiğin toplam hasara göre Altın, Kristal ve Elmas ödülü kazanırsın.</p>
            <div style="margin-top:10px;font-weight:800;color:#fde047">Rekor Hasarın: ⚔ ${n(state.stats.worldBossBest ?? 0)}</div>
          </div>
          <button type="button" class="btn btn-gold" data-action="start-worldboss" ${(state.daily?.worldBoss ?? 0) >= 3 ? "disabled" : ""}>🔥 Boss'a Saldır (${Math.max(0, 3 - (state.daily?.worldBoss ?? 0))}/3)</button>
        </div>
        <div style="margin-top:14px">
          <h4 style="color:var(--gold);font-size:12.5px;text-transform:uppercase;letter-spacing:.1em;margin-bottom:8px">🏆 Toplam Hasar Sıralaması</h4>
          <div style="font-size:12px;color:var(--muted)">Toplam vereceğin hasar: ⚔ ${n(state.worldBossDamage ?? 0)}</div>
        </div>`;
    } else if (tab === "mines") {
      body = `${subTabs}
        <p style="color:var(--muted);margin-bottom:12px">Dış Dünyadaki kaynak madenlerini ele geçirerek şehrindeki dakikalık Altın, Kristal ve Daru üretimini kalıcı olarak katla!</p>
        <div class="grid-2">
          ${WORLD_MINES.map((m) => {
            const cap = (state.capturedMines ?? []).includes(m.id);
            const resLabel = m.res === "gold" ? "🪙 Altın" : m.res === "crystal" ? "💎 Kristal" : "🟣 Daru";
            return `
              <div class="card" style="border-color:${cap ? "#4ade80" : "var(--gold-dim)"}">
                <div class="card-head">
                  <span class="card-title">${m.icon} ${m.name}</span>
                  <span style="font-size:12px;font-weight:700;color:${cap ? "#4ade80" : myPower >= m.recPower ? "#fde047" : "#f87171"}">${cap ? "✓ SENİN" : `SG ${n(m.recPower)}`}</span>
                </div>
                <p class="card-desc">Üretim Bonusu: <b>+${m.perMin} ${resLabel} / dk</b> · Muhafız: ${m.guardName}</p>
                <button type="button" class="btn btn-sm ${cap ? "btn-emerald" : "btn-crimson"}" data-action="start-mine" data-id="${m.id}" ${cap ? "disabled" : ""}>
                  ${cap ? "✓ Ele Geçirildi" : "⚔ Madeni Fethet"}
                </button>
              </div>`;
          }).join("")}
        </div>`;
    } else if (tab === "arena") {
      const pending = getArenaMilestoneRewards(state);
      body = `${subTabs}
        ${!arenaUnlocked ? `
          <div class="mode-hero-card" style="border-color:#f87171;margin-bottom:14px">
            <div>
              <div style="color:#fca5a5;font-size:12px;font-weight:800">🔒 KİLİTLİ İÇERİK</div>
              <h3 style="font-family:var(--font-display);font-size:22px;color:#fff;margin:4px 0">🏆 Arena — Seviye ${UNLOCK_LEVELS.arena}</h3>
              <p style="color:var(--muted);max-width:540px">Arena'da rakipleri yenerek sıralamada #1 Efsane Hükümdar olabilir ve Elmas kazanabilirsin. Seviye ${UNLOCK_LEVELS.arena} olana kadar bu sistem kilitli.</p>
            </div>

          </div>` : `
        <p class="card-desc">Oyun kontrollü rakipleri yenerek ilk sıraya tırman. Ulaştığın tüm basamakların ödülleri birer kez verilir.</p>
        ${pending.rivals.length ? `<div class="mode-hero-card arena-milestones">
          <div><h3>Alınmamış Basamak Ödülleri</h3>${costHtml(pending.reward)}</div>
          <button type="button" class="btn btn-gold btn-sm" data-action="claim-arena-milestones">Ödülleri Al</button>
        </div>` : ""}
        <div class="grid-2">
          ${ARENA_RIVALS.map((r) => {
            const cls = CLASSES[r.classId];
            const beaten = state.arenaDefeated.includes(r.id);
            const rewarded = state.arenaRewardsClaimed.includes(r.id) || beaten;
            const block = getArenaBlockReason(state, r, myPower);
            const reward = beaten ? { gold: Math.round(r.reward.gold * 0.4), daru: Math.round(r.reward.daru * 0.4), xp: 40 }
              : rewarded ? null : r.reward;
            return `
              <div class="card" style="border-color:${r.rank === 1 ? "var(--gold-bright)" : ""}">
                <div class="card-head">
                  <span class="card-title">#${r.rank} ${esc(r.name)}</span>
                  <span style="font-size:12px;font-weight:700;color:${myPower >= r.power ? "#4ade80" : "#f87171"}">SG ${n(r.power)}</span>
                </div>
                <div style="display:flex;align-items:center;gap:12px">
                  <img src="${cls.portrait}" alt="" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid var(--gold-dim)">
                  <div>
                    <div style="font-size:12px;color:var(--muted)">${cls.name} ${reward?.gear ? `· 🎁 ${ITEMS[reward.gear].name}` : ""}
                      ${rewarded ? " · Basamak ödülü alındı" : ""}</div>
                    ${costHtml(reward)}
                  </div>
                </div>
                <button type="button" class="btn btn-sm ${beaten ? "" : "btn-gold"}" data-action="start-arena" data-id="${r.id}" ${block ? "disabled" : ""}>
                  ${block || (beaten ? "⚔ Tekrar Düello" : "⚔ Meydan Oku")}
                </button>
              </div>`;
          }).join("")}
        </div>`}`;
    } else {
      const blitzLeft = Math.max(0, BLITZ_DAILY_LIMIT - (state.daily?.blitz ?? 0));
      const recoverable = new Set(getRecoverableCampaignGear(state).map((dungeon) => dungeon.id));
      body = `${subTabs}
        ${state.cleared.includes("d3") ? renderFinalCampaign() : ""}
        ${state.cleared.length ? `<p class="card-desc">Günlük hızlı baskın hakkı ${blitzLeft}/${BLITZ_DAILY_LIMIT} · Her zindan günün ilk hızlı baskınında XP verir.</p>` : ""}
        <div class="grid-2">
          ${DUNGEONS.map((d) => {
            const unlocked = dungeonUnlocked(state, d.id);
            const cleared = state.cleared.includes(d.id);
            const rate = cleared ? REPEAT_DUNGEON_REWARD_RATE : 1;
            const reward = Object.fromEntries(["gold", "daru", "crystal", "xp"].map((key) => [key, Math.round(d.rewards[key] * rate)]));
            const powerColor = myPower >= d.recPower ? "#4ade80" : "#f87171";
            const boss = d.waves.at(-1).find((enemy) => enemy.mechanic);
            const bossMechanic = BOSS_MECHANICS[boss?.mechanic];
            const prep = unlocked ? getCampaignPreparation(state, d.id) : null;
            return `
              <div class="dungeon-card" style="opacity:${unlocked ? 1 : 0.55}">
                <div class="dungeon-banner" style="background-image:url('${d.banner}')">
                  <div class="dungeon-banner-text">
                    <small>${d.region} · ${d.waves.length} Dalga</small>
                    <h3>${d.name} ${cleared ? "✅" : ""}</h3>
                  </div>
                </div>
                <div class="dungeon-body">
                  <div style="display:flex;justify-content:space-between;font-size:12px">
                    <span style="color:${powerColor};font-weight:700">Önerilen SG: ${n(d.recPower)}</span>
                    ${d.rewards.gear && !cleared && !state.gear.owned.includes(d.rewards.gear) ? `<span style="color:${RARITY_COLORS[ITEMS[d.rewards.gear].rarity].color};font-weight:700">🎁 ${ITEMS[d.rewards.gear].name}</span>` : ""}
                  </div>
                  ${bossMechanic ? `<p class="dungeon-boss-tip"><strong>${bossMechanic.icon} ${bossMechanic.name}</strong> ${bossMechanic.preview}</p>` : ""}
                  ${prep ? `<div class="campaign-preparation ${prep.active ? "ready" : ""}">
                    <p class="card-desc"><strong>${prep.active ? "✓ Sefer desteği" : "Sefer hazırlığı"}</strong> · ${prep.effect}
                      ${prep.active ? "" : `<br>${prep.requirement}`}</p>
                    ${prep.active ? "" : `<button type="button" class="btn btn-sm" data-modal="${prep.modal}">Hazırlan</button>`}
                  </div>` : ""}
                  ${recoverable.has(d.id) ? `<button type="button" class="btn btn-emerald btn-sm" data-action="recover-campaign-gear" data-id="${d.id}">${ITEMS[d.rewards.gear].name} · Geri Al</button>` : ""}
                  ${costHtml(reward)}
                  <div style="display:flex;gap:8px;margin-top:4px">
                    <button type="button" class="btn btn-crimson btn-sm" style="flex:1" data-action="start-dungeon" data-id="${d.id}" ${!unlocked ? "disabled" : ""}>
                      ${unlocked ? "⚔ Savaşa Gir" : "🔒 Kilitli"}
                    </button>
                    ${cleared ? `
                      <button type="button" class="btn btn-gold btn-sm" data-action="blitz-dungeon" data-id="${d.id}" ${blitzLeft ? "" : "disabled"}>⚡ Hızlı Baskın</button>
                      <button type="button" class="btn btn-crimson btn-sm" data-action="auto-blitz-dungeon" data-id="${d.id}" ${blitzLeft ? "" : "disabled"}>⚡ ${blitzLeft} Sefer</button>
                    ` : ""}
                  </div>
                </div>
              </div>`;
          }).join("")}
        </div>`;
    }
  } else if (activeModal === "guild") {
    const g = state.guild;
    title = g?.name ? `🚩 Lonca: ${esc(g.name)} (Sv.${g.level})` : "🚩 Lonca Kur";
    if (!g?.name) {
      body = `
        <div class="mode-hero-card">
          <div>
            <h3 style="font-family:var(--font-display);color:var(--gold-bright)">Kendi Loncanı Kur!</h3>
            <p style="color:var(--muted);margin-top:4px">Lonca kurarak Altın/Elmas bağışı yapabilir, Lonca Katkısı toplayıp 4 kalıcı Lonca Becerisi açabilirsin.</p>
          </div>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
            <input id="guild-name-input" class="name-input" type="text" maxlength="20" placeholder="Lonca Adı (örn: Altın Kurtlar)">
            ${costHtml({ gold: 400 }, state)}
            <button type="button" class="btn btn-gold ${canAfford(state, { gold: 400 }) ? "" : "locked"}" data-action="create-guild" ${!canAfford(state, { gold: 400 }) ? "disabled" : ""}>🚩 Lonca Kur</button>
          </div>
        </div>`;
    } else {
      body = `
        <div class="mode-hero-card" style="margin-bottom:14px">
          <div>
            <div style="font-size:12px;color:var(--gold);font-weight:700">LONCA SV.${g.level} · XP ${g.xp} / ${g.level * 150}</div>
            <h3 style="font-family:var(--font-display);font-size:24px;color:var(--gold-bright)">🚩 ${esc(g.name)}</h3>
            <div style="margin-top:6px;color:#fde68a;font-weight:800">Lonca Katkın: 🏅 ${n(g.contrib)}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <div>${costHtml({ gold: 300 }, state)}<button type="button" class="btn btn-gold btn-sm ${canAfford(state, { gold: 300 }) ? "" : "locked"}" data-action="donate-guild" data-id="gold" ${!canAfford(state, { gold: 300 }) ? "disabled" : ""}>Altın Bağışla (+65 Katkı)</button></div>
            <div>${costHtml({ diamonds: 30 }, state)}<button type="button" class="btn btn-crimson btn-sm ${canAfford(state, { diamonds: 30 }) ? "" : "locked"}" data-action="donate-guild" data-id="diamond" ${!canAfford(state, { diamonds: 30 }) ? "disabled" : ""}>Elmas Bağışla (+160 Katkı)</button></div>
          </div>
        </div>
        <div class="grid-2">
          ${Object.values(GUILD_SKILLS).map((sk) => {
            const lvl = g.skills?.[sk.id] ?? 0;
            const cost = getGuildSkillCost(state, sk.id);
            return `
              <div class="card">
                <div class="card-head">
                  <span class="card-title">${sk.icon} ${sk.name}</span>
                  <span class="pin-lvl">Sv.${lvl} / ${sk.maxLevel}</span>
                </div>
                <p class="card-desc">${sk.desc} (Mevcut: +${lvl * sk.perLevel}${sk.stat === "crit" ? "%" : ""})</p>
                <div style="font-size:12px;color:#fde68a;font-weight:700">${cost ? `Gerekli: 🏅 ${cost} Katkı` : "MAKSİMUM"}</div>
                <button type="button" class="btn btn-sm ${cost && g.contrib >= cost ? "btn-gold" : ""}" data-action="upgrade-guild-skill" data-id="${sk.id}" ${!cost || g.contrib < cost ? "disabled" : ""}>
                  ${cost ? "Beceriyi Geliştir" : "Tamamlandı"}
                </button>
              </div>`;
          }).join("")}
        </div>
        <h4 style="color:var(--gold);margin:16px 0 10px;font-size:12.5px;text-transform:uppercase;letter-spacing:.1em">🚩 Lonca Kale Buff'ları</h4>
        <div class="grid-3">
          ${[
            { id: "goldPct", name: "�️ Altın Buff", desc: "+%5 Altın kazanımı / seviye" },
            { id: "xpPct", name: "⭐ XP Buff", desc: "+%5 XP kazanımı / seviye" },
            { id: "atkPct", name: "⚔ Saldırı Buff", desc: "+%5 Saldırı / seviye" },
          ].map((b) => {
            const lvl = (state.guildBuffs ?? {})[b.id] ?? 0;
            return `
              <div class="card">
                <div class="card-head"><span class="card-title">${b.name}</span><span style="font-size:11px;color:#4ade80">Sv.${lvl}/20</span></div>
                <div style="font-size:11.5px;color:var(--muted)">${b.desc}</div>
                ${lvl < 20 ? costHtml({ gold: 5000, diamonds: 50 }, state) : ""}
                <button type="button" class="btn btn-gold btn-sm ${lvl >= 20 || !canAfford(state, { gold: 5000, diamonds: 50 }) ? "locked" : ""}" data-action="upgrade-guild-buff" data-id="${b.id}" ${lvl >= 20 || !canAfford(state, { gold: 5000, diamonds: 50 }) ? "disabled" : ""}>
                  ${lvl >= 20 ? "MAKSİMUM" : "Yükselt"}
                </button>
              </div>`;
          }).join("")}
        </div>
        <h4 style="color:var(--gold);margin:16px 0 10px;font-size:12.5px;text-transform:uppercase;letter-spacing:.1em">⚔ Lonca Kuşatmaları</h4>
        <p class="card-desc">Oyun kontrollü kalelerde ilk zafer ödül kazandırır. Sonraki kuşatmalar antrenmandır.</p>
        <div class="grid-2">
          ${GUILD_WARS.map((gw) => {
            const done = (state.guildWarsCleared ?? []).includes(gw.id);
            const myPower = getHeroStats(state).power;
            return `
              <div class="card" style="border-color:${done ? "#4ade80" : "#f87171"}">
                <div class="card-head">
                  <span class="card-title">🏰 ${gw.name}</span>
                  <span style="font-size:12px;font-weight:700;color:${myPower >= gw.power ? "#4ade80" : "#f87171"}">SG ${n(gw.power)}</span>
                </div>
                <div class="card-desc">${gw.bossName} · ${done ? "✓ İlk zafer ödülü alındı" : `🏅 ${gw.reward.contrib} Katkı · 🪙 ${gw.reward.gold} · 💠 ${gw.reward.diamonds}`}</div>
                <button type="button" class="btn btn-sm ${done ? "" : "btn-crimson"}" data-action="start-guildwar" data-id="${gw.id}">
                  ${done ? "⚔ Antrenman" : "⚔ Kaleye Saldır"}
                </button>
              </div>`;
          }).join("")}
        </div>`;
    }
  } else if (activeModal === "events") {
    title = "🎉 Etkinlik Merkezi";
    const claimed = state.loginDaysClaimed ?? [];
    const bp = state.battlePass ?? { bp: 0, premium: false, claimedFree: [], claimedPrem: [] };
    const evTabs = `
      <div class="sub-tabs">
        <button type="button" class="sub-tab ${eventTab === "season" ? "active" : ""}" data-subtab="ev:season">🗓 Sezon Etkinliği</button>
        <button type="button" class="sub-tab ${eventTab === "pass" ? "active" : ""}" data-subtab="ev:pass">🎖 Savaş Bileti (${bp.bp} BP)</button>
        <button type="button" class="sub-tab ${eventTab === "login" ? "active" : ""}" data-subtab="ev:login">🎁 7 Günlük Giriş & Çark</button>
        <button type="button" class="sub-tab ${eventTab === "missions" ? "active" : ""}" data-subtab="ev:missions">📋 Günlük Görevler</button>
      </div>`;
    if (eventTab === "season") {
      body = evTabs + renderSeasonEvent();
    } else if (eventTab === "pass") {
      body = `${evTabs}
        <div class="mode-hero-card" style="margin-bottom:14px">
          <div>
            <div style="font-size:12px;color:var(--gold);font-weight:800">SAVAŞ BİLETİ</div>
            <h3 style="font-family:var(--font-display);font-size:22px;color:var(--gold-bright)">🎖 ${bp.bp} Bilet Puanı</h3>
            <p style="color:var(--muted);font-size:12px">Savaş kazan (+35 BP), Dünya Boss'una gir (+45 BP) ve yükseltme yap (+15 BP)!</p>
          </div>
          ${bp.premium
            ? `<span class="sg-pill">👑 ALTIN BİLET AKTİF</span>`
            : `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">${costHtml({ diamonds: 250 }, state)}
                <button type="button" class="btn btn-gold btn-sm ${canAfford(state, { diamonds: 250 }) ? "" : "locked"}" data-action="buy-premium-pass" ${!canAfford(state, { diamonds: 250 }) ? "disabled" : ""}>👑 Altın Bilet Aç</button></div>`}
        </div>
        ${BATTLE_PASS_TIERS.map((t) => {
          const reached = bp.bp >= t.bp;
          const fDone = bp.claimedFree.includes(t.tier);
          const pDone = bp.claimedPrem.includes(t.tier);
          return `
            <div class="bp-row ${reached ? "reached" : ""}">
              <div style="text-align:center"><strong style="color:var(--gold-bright)">K.${t.tier}</strong><div style="font-size:10.5px;color:var(--muted)">${t.bp} BP</div></div>
              <div class="bp-cell">
                <div><small style="color:var(--muted);display:block;font-size:10px">ÜCRETSİZ</small>${costHtml(t.free)}</div>
                <button type="button" class="btn btn-sm ${reached && !fDone ? "btn-emerald" : ""}" data-action="claim-bp" data-id="${t.tier}:free" ${!reached || fDone ? "disabled" : ""}>${fDone ? "✓" : "Al"}</button>
              </div>
              <div class="bp-cell prem">
                <div><small style="color:var(--gold);display:block;font-size:10px">ALTIN BİLET</small>${costHtml(t.prem)}</div>
                <button type="button" class="btn btn-sm ${reached && bp.premium && !pDone ? "btn-gold" : ""}" data-action="claim-bp" data-id="${t.tier}:prem" ${!reached || !bp.premium || pDone ? "disabled" : ""}>${pDone ? "✓" : bp.premium ? "Al" : "🔒"}</button>
              </div>
            </div>`;
        }).join("")}`;
    } else if (eventTab === "missions") {
      const dm = state.dailyMissions ?? { missions: [], claimed: [] };
      body = `${evTabs}
        <p style="color:var(--muted);margin-bottom:12px">Her gün yenilenen görevleri tamamla, ödülleri topla!</p>
        <div class="grid-2">
          ${dm.missions.map((m) => {
            const claimed = (dm.claimed ?? []).includes(m.id);
            const done = m.progress >= m.target;
            const pct = Math.min(100, (m.progress / m.target) * 100);
            return `
              <div class="card">
                <div class="card-head">
                  <span class="card-title">📋 ${m.title}</span>
                  <span style="font-size:11px;color:${claimed ? "#4ade80" : done ? "#fde047" : "var(--muted)"}">${claimed ? "Alındı" : done ? "Hazır!" : "Devam"}</span>
                </div>
                <p class="card-desc">${m.desc}</p>
                <div class="activity-track" style="margin:6px 0"><i style="width:${pct}%"></i></div>
                <div style="font-size:11px;color:var(--muted)">${m.progress} / ${m.target}</div>
                ${costHtml(m.reward)}
                <button type="button" class="btn btn-sm ${done && !claimed ? "btn-gold" : claimed || !done ? "locked" : ""}" data-action="claim-daily-mission" data-id="${m.id}" ${claimed || !done ? "disabled" : ""}>
                  ${claimed ? "✓ Alındı" : done ? "Ödülü Al" : "Devam Et"}
                </button>
              </div>`;
          }).join("")}
        </div>`;
    } else {
      const spins = getRemainingWheelSpins(state);
      const canSpin = spins > 0 && canAfford(state, WHEEL_SPIN_COST);
      const loginDay = getClaimableLoginDay(state);
      const nextLoginDay = LOGIN_REWARDS.find((entry) => !claimed.includes(entry.day))?.day;
      body = `${evTabs}
      <div class="mode-hero-card" style="margin-bottom:16px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">ŞANS ÇARKI</div>
          <h3 style="font-family:var(--font-display);font-size:22px;color:var(--gold-bright)">🎡 Kader Çarkını Çevir</h3>
          <p class="card-desc">Bugünkü hak ${spins}/${WHEEL_DAILY_LIMIT} · Büyük ödül 60 Elmas ve 1.000 Altın.</p>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">${costHtml(WHEEL_SPIN_COST, state)}
          <button type="button" class="btn btn-gold ${canSpin ? "" : "locked"}" data-action="spin-wheel" ${canSpin ? "" : "disabled"}>${spins ? "🎡 Çevir" : "Bugünkü Hak Bitti"}</button>
        </div>
      </div>
      <div class="mode-hero-card" style="margin-bottom:14px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">ARDIŞIK GİRİŞ</div>
          <h3 style="font-family:var(--font-display);font-size:20px;color:var(--gold-bright)">🔥 ${state.loginStreak ?? 0} Gün Devam Ediyor</h3>
          <p style="color:var(--muted);font-size:12px">Her 5. günde ekstra elmas kazan!</p>
        </div>
      </div>
      <h4 style="color:var(--gold);font-size:12.5px;text-transform:uppercase;letter-spacing:.1em">🎁 7 Günlük Giriş Ödülleri (${claimed.length}/7)</h4>
      <div class="login-grid">
        ${LOGIN_REWARDS.map((entry) => {
          const isClaimed = claimed.includes(entry.day);
          const isNext = entry.day === loginDay;
          const opensTomorrow = loginDay === null && entry.day === nextLoginDay;
          return `
            <div class="login-day ${isClaimed ? "claimed" : isNext ? "available" : ""}">
              <strong style="color:var(--gold-bright)">${entry.label}</strong>
              ${costHtml(entry.reward)}
              <button type="button" class="btn btn-sm ${isNext ? "btn-gold" : ""}" data-action="claim-login" data-id="${entry.day}" ${!isNext ? "disabled" : ""}>
                ${isClaimed ? "✓ Alındı" : isNext ? "Ödülü Al" : opensTomorrow ? "Yarın Açılır" : "Kilitli"}
              </button>
            </div>`;
        }).join("")}
      </div>`;
    }
  } else if (activeModal === "rank") {
    title = "🏆 Yerel Sıralama & Unvanlar";
    const stats = getHeroStats(state);
    const myTitle = state.activeTitleId ? TITLES.find((t) => t.id === state.activeTitleId) ?? getHeroTitle(stats.power) : getHeroTitle(stats.power);
    const rows = [
      ...SERVER_LEGENDS.map((x) => ({ ...x, isMe: false })),
      { name: state.heroName, classId: state.classId, level: state.level, power: stats.power, lab: state.labyrinthFloor ?? 1, guild: state.guild?.name || "—", isMe: true },
    ].sort((a, b) => b.power - a.power);

    body = `
      <div class="mode-hero-card" style="margin-bottom:14px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">AKTİF UNVANIN</div>
          <h3 style="font-family:var(--font-display);font-size:22px;color:var(--gold-bright)">${myTitle.icon} ${myTitle.name}</h3>
          <div class="card-desc">Oyun karakterleri arasındaki sıran #${rows.findIndex((r) => r.isMe) + 1} / ${rows.length} · ⚔ ${n(stats.power)} SG</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-sm" data-action="export-save">💾 Kayıt Kopyala</button>
          <button type="button" class="btn btn-sm" data-action="import-save">📂 Kayıt Yükle</button>
          <button type="button" class="btn btn-sm" data-action="toggle-unlock-all">${state.unlockAll ? "🔒 Kademeli Mod" : "🔓 Tümünü Aç (Geliştirici)"}</button>
          <button type="button" class="btn btn-sm" data-modal="defense">🛡 Savunma Ekibi</button>
          <button type="button" class="btn btn-sm" data-modal="prestige">✦ Prestij ${state.prestigeLevel ?? 0}</button>
        </div>
      </div>
      <table class="rank-table">
        <thead><tr><th>Sıra</th><th>Kahraman</th><th>Sınıf</th><th>Sv.</th><th>Labirent</th><th>Lonca</th><th>Savaş Gücü</th></tr></thead>
        <tbody>
          ${rows.map((r, i) => `
            <tr class="${r.isMe ? "me" : ""}">
              <td>#${i + 1}</td>
              <td>${r.isMe ? "⭐ " : ""}${esc(r.name)}</td>
              <td>${CLASSES[r.classId].name}</td>
              <td>${r.level}</td>
              <td>Kat ${r.lab}</td>
              <td>${esc(r.guild)}</td>
              <td>⚔ ${n(r.power)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>`;
  } else if (activeModal === "quests") {
    title = "🎁 Görevler, Günlük Aktiflik & Başarımlar";
    const stats = getHeroStats(state);
    const act = getDailyActivity(state);
    const filtered = QUESTS.filter((q) => q.cat === questTab);
    body = `
      <div class="sub-tabs">
        <button type="button" class="sub-tab ${questTab === "main" ? "active" : ""}" data-subtab="quest:main">📜 Ana Görevler</button>
        <button type="button" class="sub-tab ${questTab === "daily" ? "active" : ""}" data-subtab="quest:daily">☀ Günlük Görevler (${act}/100)</button>
        <button type="button" class="sub-tab ${questTab === "ach" ? "active" : ""}" data-subtab="quest:ach">🏆 Başarımlar</button>
      </div>
      ${questTab === "daily" ? `
        <div class="activity-box">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="color:var(--gold-bright)">☀ Günlük Aktiflik: ${act} / 100</strong>
            <span style="font-size:11.5px;color:var(--muted)">Her gün otomatik yenilenir</span>
          </div>
          <div class="activity-track"><i style="width:${Math.min(100, act)}%"></i></div>
          <div class="chest-row">
            ${DAILY_CHESTS.map((c) => {
              const claimed = state.claimedChests.includes(c.id);
              const ready = act >= c.need && !claimed;
              return `
                <div class="card" style="padding:10px;border-color:${ready ? "var(--gold-bright)" : ""}">
                  <div style="font-weight:700;font-size:13px;color:var(--gold-bright)">🎁 ${c.label} (${c.need})</div>
                  ${costHtml(c.reward)}
                  <button type="button" class="btn btn-sm ${ready ? "btn-gold" : ""}" data-action="claim-chest" data-id="${c.id}" ${!ready ? "disabled" : ""}>
                    ${claimed ? "✓ Açıldı" : ready ? "Sandığı Aç" : `${c.need} Puan`}
                  </button>
                </div>`;
            }).join("")}
          </div>
        </div>
      ` : ""}
      ${questTab === "daily" ? `
      <div class="mode-hero-card" style="margin-top:14px;margin-bottom:14px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">HAFTALIK AKTİFLİK</div>
          <h3 style="font-family:var(--font-display);font-size:20px;color:var(--gold-bright)">📅 Haftalık Ödüller</h3>
        </div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:8px">
          ${(state.weeklyActivity ?? 0)} / 1000 Puan · Sıfırlanma: Pazartesi
        </div>
        <div class="grid-2">
          ${WEEKLY_CHESTS.map((c) => {
            const claimed = (state.claimedWeeklyChests ?? []).includes(c.id);
            const ready = (state.weeklyActivity ?? 0) >= c.need && !claimed;
            return `
              <div class="card" style="padding:10px;border-color:${ready ? "var(--gold-bright)" : ""}">
                <div style="font-weight:700;font-size:13px;color:var(--gold-bright)">🎁 ${c.label} (${c.need})</div>
                ${costHtml(c.reward)}
                <button type="button" class="btn btn-sm ${ready ? "btn-gold" : ""}" data-action="claim-weekly-chest" data-id="${c.id}" ${!ready ? "disabled" : ""}>
                  ${claimed ? "✓ Açıldı" : ready ? "Sandığı Aç" : `${c.need} Puan`}
                </button>
              </div>`;
          }).join("")}
        </div>
      </div>
      ` : ""}
      <div class="grid-2">
        ${filtered.map((q) => {
          const claimed = state.claimedQuests.includes(q.id);
          const done = q.check(state, stats);
          return `
            <div class="card">
              <div class="card-head">
                <span class="card-title">${q.title}</span>
                <span style="font-size:11.5px;color:${claimed ? "#4ade80" : done ? "#fde047" : "var(--muted)"}">${claimed ? "Alındı" : done ? "Hazır!" : "Devam"}</span>
              </div>
              <p class="card-desc">${q.desc} ${q.activity ? `(+${q.activity} Aktiflik)` : ""}</p>
              ${costHtml(q.reward)}
              <button type="button" class="btn btn-sm ${done && !claimed ? "btn-gold" : claimed || !done ? "locked" : ""}" data-action="claim-quest" data-id="${q.id}" ${claimed || !done ? "disabled" : ""}>
                ${claimed ? "✓ Alındı" : done ? "Ödülü Al" : "Devam Et"}
              </button>
            </div>`;
        }).join("")}
      </div>`;
  } else if (activeModal === "settings") {
    title = "⚙ Ayarlar";
    const sv = getSfxVolume();
    const mv = getMusicVolume();
    body = `
      <div class="mode-hero-card" style="margin-bottom:14px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">SES AYARLARI</div>
          <h3 style="font-family:var(--font-display);font-size:22px;color:var(--gold-bright)">🔊 Ses & Müzik</h3>
        </div>
        <div style="margin-top:12px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <span>EFEKT SESİ (SFX)</span>
            <span id="sfx-vol-label" style="font-variant-numeric:tabular-nums">${Math.round(sv * 100)}%</span>
          </div>
          <input type="range" min="0" max="100" value="${Math.round(sv * 100)}" class="volume-slider" data-action="set-sfx-vol">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;margin-bottom:8px">
            <span>MÜZİK (BGM)</span>
            <span id="music-vol-label" style="font-variant-numeric:tabular-nums">${Math.round(mv * 100)}%</span>
          </div>
          <input type="range" min="0" max="100" value="${Math.round(mv * 100)}" class="volume-slider" data-action="set-music-vol">
          <div style="display:flex;gap:10px;margin-top:10px">
            <button type="button" class="btn btn-sm ${isMuted() ? "btn-gold" : ""}" data-action="toggle-mute">${isMuted() ? "🔊 Efektleri Aç" : "🔇 Efektleri Kapat"}</button>
            <button type="button" class="btn btn-sm ${isMusicMuted() ? "btn-gold" : ""}" data-action="toggle-music">${isMusicMuted() ? "🎵 Müziği Aç" : "🎵̸ Müziği Kapat"}</button>
          </div>
        </div>
      </div>
      <div class="mode-hero-card" style="margin-bottom:14px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">OYUN AYARLARI</div>
          <h3 style="font-family:var(--font-display);font-size:22px;color:var(--gold-bright)">⚙ Genel</h3>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">
          <button type="button" class="btn btn-sm ${autoBattle ? "btn-gold" : ""}" data-action="toggle-auto">${autoBattle ? "⏹ Oto Savaş: KAPA" : "▶ Oto Savaş: AÇ"}</button>
          <button type="button" class="btn btn-sm" data-action="toggle-speed">⏩ Savaş Hızı: ${battleSpeed}x</button>
          <button type="button" class="btn btn-sm ${skipAnimation ? "btn-gold" : ""}" data-action="toggle-skip-anim">${skipAnimation ? "⏭ Animasyon Geç: AÇIK" : "⏭ Animasyon Geç: KAPALI"}</button>
          <button type="button" class="btn btn-sm" data-action="reset-game" style="color:#f87171">🔴 Oyunu Sıfırla</button>
        </div>
      </div>
      <div class="mode-hero-card">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">VERİ YÖNETİMİ</div>
          <h3 style="font-family:var(--font-display);font-size:22px;color:var(--gold-bright)">💾 Kayıt</h3>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
          <button type="button" class="btn btn-sm" data-action="export-save">📋 Kodu Kopyala</button>
          <button type="button" class="btn btn-sm" data-action="import-save">📥 Kodu Yükle</button>
        </div>
      </div>`;
  } else if (activeModal === "titles") {
    title = "🏆 Unvan Koleksiyonu";
    const stats = getHeroStats(state);
    const myTitle = TITLES.find((t) => t.id === state.activeTitleId) ?? getHeroTitle(stats.power);
    body = `
      <div class="mode-hero-card" style="margin-bottom:14px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">AKTİF UNVAN</div>
          <h3 style="font-family:var(--font-display);font-size:22px;color:var(--gold-bright)">${myTitle.icon} ${myTitle.name}</h3>
          <div style="font-size:12px;color:var(--muted)">Savaş Gücü: ⚔ ${n(stats.power)} · En yüksek unvan bonusu otomatik uygulanır.</div>
        </div>
      </div>
      <h4 style="color:var(--gold);font-size:12.5px;text-transform:uppercase;letter-spacing:.1em;margin:16px 0 10px">Tüm Unvanlar</h4>
      <div class="grid-2">
        ${TITLES.map((t) => {
          const unlocked = stats.power >= t.minPower;
          const active = myTitle.id === t.id;
          return `
            <div class="card title-card ${unlocked ? "unlocked" : "locked"} ${active ? "active" : ""}" style="border-color:${active ? "var(--gold-bright)" : unlocked ? "var(--gold-dim)" : "var(--border)"}">
              <div class="card-head">
                <span class="card-title">${t.icon} ${t.name}</span>
                <span style="font-size:11px;color:${active ? "var(--gold-bright)" : unlocked ? "#4ade80" : "var(--muted)"}">${active ? "✓ Aktif" : unlocked ? "Açık" : "Kilitli"}</span>
              </div>
              <div style="font-size:11.5px;color:var(--muted);margin-top:4px">Gereken SG: ⚔ ${n(t.minPower)}</div>
              ${t.atk || t.hp ? `<div style="font-size:11.5px;color:#fde68a;margin-top:4px">⚔+${t.atk} ❤+${t.hp}</div>` : ""}
              ${!unlocked ? `<button type="button" class="btn btn-sm" data-action="set-title" data-id="${t.id}" disabled>Kilitli</button>` : `<button type="button" class="btn btn-sm ${active ? "btn-emerald" : "btn-gold"}" data-action="set-title" data-id="${t.id}" ${active ? "disabled" : ""}>${active ? "✓ Aktif" : "Aktif Et"}</button>`}
            </div>`;
        }).join("")}
      </div>`;
  } else if (activeModal === "pet") {
    title = "🐾 Evcil Hayvanlar";
    const stats = getHeroStats(state);
    const petId = state.pet?.active;
    const activePet = petId && PETS[petId] ? PETS[petId] : null;
    const petLvl = activePet ? (state.pet?.levels ?? {})[petId] ?? 1 : 0;
    body = `
      <div class="mode-hero-card" style="margin-bottom:14px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">AKTİF EVCİL HAYVAN</div>
          ${activePet ? `
            <h3 style="font-family:var(--font-display);font-size:22px;color:var(--gold-bright)">${activePet.icon} ${activePet.name} (Sv.${petLvl})</h3>
            <div style="font-size:12px;color:var(--muted)">${activePet.desc}</div>
            <div style="margin-top:8px;font-size:11.5px;color:#fde68a;font-weight:700">${petBonusHtml(activePet, petLvl)}</div>
          ` : `<div style="color:var(--muted)">Aktif evcil hayvan yok.</div>`}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
          ${Object.values(PETS).map((p) => {
            const owned = (state.pet?.owned ?? []).includes(p.id);
            const active = petId === p.id;
            const lvl = (state.pet?.levels ?? {})[p.id] ?? 1;
            return `
              <div class="card pet-card ${owned ? "unlocked" : "locked"} ${active ? "active" : ""}" style="border-color:${active ? "var(--gold-bright)" : owned ? "var(--gold-dim)" : "var(--border)"}">
                <div class="card-head">
                  <span class="card-title" style="color:${p.color}">${p.icon} ${p.name}</span>
                  <span style="font-size:11px;color:${active ? "var(--gold-bright)" : owned ? "#4ade80" : "var(--muted)"}">${active ? "✓ Aktif" : owned ? `Sv.${lvl}` : "Kilitli"}</span>
                </div>
                <div style="font-size:11.5px;color:var(--muted);margin-top:4px">${p.desc}</div>
                ${!owned ? `<div style="font-size:11px;margin-top:4px">🪙 ${n(p.unlockCost.gold)} · 💎 ${n(p.unlockCost.crystal)}${p.unlockCost.diamonds ? ` · 💠 ${n(p.unlockCost.diamonds)}` : ""}</div>` : ""}
                <div style="display:flex;gap:6px;margin-top:8px">
                  ${!owned ? `<button type="button" class="btn btn-sm ${canAfford(state, p.unlockCost) ? "btn-gold" : ""}" data-action="unlock-or-upgrade-pet" data-id="${p.id}" ${!canAfford(state, p.unlockCost) ? "disabled" : ""}>Kilidi Aç</button>` : lvl >= p.maxLevel ? `<span style="font-size:11px;color:#4ade80;font-weight:700">MAKS</span>` : `<button type="button" class="btn btn-sm ${canAfford(state, { gold: Math.round(300 * lvl), crystal: Math.round(80 * lvl) }) ? "btn-emerald" : ""}" data-action="unlock-or-upgrade-pet" data-id="${p.id}" ${!canAfford(state, { gold: Math.round(300 * lvl), crystal: Math.round(80 * lvl) }) ? "disabled" : ""}>↑ Yükselt</button>`}
                  ${owned ? `<button type="button" class="btn btn-sm ${active ? "btn-emerald" : "btn-gold"}" data-action="activate-pet" data-id="${p.id}" ${active ? "disabled" : ""}>${active ? "✓ Aktif" : "Aktif Et"}</button>` : ""}
                </div>
              </div>`;
          }).join("")}
        </div>
      </div>`;
  } else if (activeModal === "bestiary") {
    title = "📖 Yaratık Defteri";
    const stats = getBestiaryStats(state);
    const enemies = DUNGEONS.flatMap((d) => d.waves.flat().map((enemy) => ({
      ...enemy, key: getDungeonEnemyKey(d.id, enemy.id),
    })));
    const discoveredCount = enemies.filter((enemy) => state.bestiary?.[enemy.key]?.discovered).length;
    body = `
      <div class="mode-hero-card" style="margin-bottom:14px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">ZİNDAN YARATIKLARI</div>
          <h3 style="font-family:var(--font-display);font-size:22px;color:var(--gold-bright)">📖 ${discoveredCount} / ${enemies.length} Düşman Keşfedildi</h3>
          <div style="font-size:12px;color:var(--muted);margin-top:4px">💀 Yenilen Düşman: ${stats.totalKills} · 👑 Yenilen Boss: ${stats.bossKills}</div>
        </div>
      </div>
      <h4 style="color:var(--gold);font-size:12.5px;text-transform:uppercase;letter-spacing:.1em;margin:16px 0 10px">Düşmanlar</h4>
      <div class="grid-2">
        ${enemies.map((e) => {
          const entry = state.bestiary?.[e.key];
          const discovered = !!entry;
          const kills = entry?.kills ?? 0;
          const el = ELEMENTS[e.element];
          return `
            <div class="card bestiary-card ${discovered ? "discovered" : "undiscovered"}" style="border-color:${discovered ? el?.color || "var(--gold-dim)" : "var(--border)"};opacity:${discovered ? 1 : 0.4}">
              <div class="card-head">
                <span class="card-title">${discovered ? el?.icon || "❓" : "❓"} ${discovered ? e.name : "Bilinmeyen Düşman"}</span>
                <span style="font-size:11px;color:${discovered ? el?.color || "#4ade80" : "var(--muted)"}">${discovered ? `${kills}× Yenildi` : "Bilinmiyor"}</span>
              </div>
              ${discovered ? `<div style="font-size:11.5px;color:var(--muted);margin-top:4px">${el?.name ?? "Nötr"} · ${e.isBoss ? "👑 Boss" : "Normal"} · ❤ ${e.hp} Can</div>` : `<div style="font-size:11.5px;color:var(--muted);margin-top:4px">? · ? · ❤ ? Can</div>`}
              <div style="font-size:11px;color:${discovered && kills >= 10 ? "#4ade80" : "var(--muted)"};margin-top:4px">${discovered && kills >= 10 ? "✅ Koleksiyon Tamamlandı" : discovered && kills >= 1 ? "" : "Keşfetmek için savaşta yen."}</div>
            </div>`;
        }).join("")}
      </div>`;
  } else if (activeModal === "prestige") {
    title = "✦ Prestij";
    const currency = (state.prestigeCurrency ?? 0) + calculatePrestigeCurrency(state);
    const currentLevel = state.prestigeLevel ?? 0;
    const bonus = getPrestigeBonus(state);
    const canPrestige = currency >= 100 && currentLevel < MAX_PRESTIGE_LEVEL;
    body = `
      <div class="mode-hero-card" style="margin-bottom:14px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">PRESTİJ DÜZEYİ</div>
          <h3 style="font-family:var(--font-display);font-size:22px;color:var(--gold-bright)">✦ ${currentLevel}</h3>
          <div style="font-size:12px;color:var(--muted)">Prestij puanı ${n(currency)} / 100</div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">
          <div style="flex:1;min-width:200px">
            <div style="font-size:11px;color:var(--muted);margin-bottom:4px">Toplam kazanılan puan ${n(state.prestigeTotalEarned ?? 0)}</div>
          </div>
        </div>
      </div>
      <h4 style="color:var(--gold);font-size:12.5px;text-transform:uppercase;letter-spacing:.1em;margin:16px 0 10px">Kalıcı Bonuslar</h4>
      <div class="grid-2">
        <div class="card">
          <div class="card-title">🪙 Altın Kazanımı</div>
          <div style="font-size:11.5px;color:#fde047;font-weight:700">+%${bonus.goldPct}</div>
        </div>
        <div class="card">
          <div class="card-title">⭐ XP Kazanımı</div>
          <div style="font-size:11.5px;color:#fde047;font-weight:700">+%${bonus.xpPct}</div>
        </div>
        <div class="card">
          <div class="card-title">⚔ Saldırı</div>
          <div style="font-size:11.5px;color:#fde047;font-weight:700">+%${bonus.atkPct}</div>
        </div>
        <div class="card">
          <div class="card-title">❤ Can</div>
          <div style="font-size:11.5px;color:#fde047;font-weight:700">+%${bonus.hpPct}</div>
        </div>
      </div>
      <div style="margin-top:14px;display:flex;gap:8px;justify-content:center">
        <button type="button" class="btn btn-crimson ${canPrestige ? "" : "disabled"}" data-action="perform-prestige" ${!canPrestige ? "disabled" : ""}>
          ${canPrestige ? "Prestiji Yükselt" : currentLevel >= MAX_PRESTIGE_LEVEL ? "Maksimum prestij" : "100 Puan Gerekli"}
        </button>
        <button type="button" class="btn btn-sm" data-action="close-modal">Kapat</button>
      </div>
      <p style="color:var(--muted);font-size:11px;margin-top:10px;text-align:center">
        Labirent, zafer ve savaş gücü ile puan kazanırsın. 100 puan harcayarak ilerlemeni korur ve kalıcı bonuslarını artırırsın.
      </p>`;
  } else if (activeModal === "social") {
    title = "👥 Yerel Arkadaşlar & Posta";
    const friends = state.friends ?? [];
    const mail = state.mail ?? [];
    const suggested = getSuggestedFriends(state);
    body = `
      <p class="card-desc">Arkadaşlar oyun karakteridir ve mesajlar bu kayıtta tutulur.</p>
      <div class="sub-tabs">
        <button type="button" class="sub-tab active">👥 Arkadaşlar (${friends.length})</button>
      </div>
      <h4 style="color:var(--gold);font-size:12.5px;text-transform:uppercase;letter-spacing:.1em;margin:8px 0 10px">Arkadaş Listesi</h4>
      <div class="grid-2">
        ${friends.length === 0 ? `<div style="color:var(--muted);grid-column:1/-1;text-align:center;padding:20px">Henüz arkadaşın yok. Aşağıdan önerilenleri ekle!</div>` : ""}
        ${friends.map((f) => {
          const cls = CLASSES[f.classId];
          return `
            <div class="card">
              <div class="card-head">
                <span class="card-title">${cls?.name || "?"} ${esc(f.name)}</span>
                <span style="font-size:11px;color:#4ade80">Sv.${f.level}</span>
              </div>
              <div style="font-size:11.5px;color:var(--muted)">⚔ SG ${n(f.power)}</div>
              <div style="display:flex;gap:6px;margin-top:8px">
                <button type="button" class="btn btn-sm" data-action="send-mail" data-id="${f.id}" title="Mesaj gönder">✉️ Mesaj</button>
                <button type="button" class="btn btn-sm btn-crimson" data-action="remove-friend" data-id="${f.id}">Kaldır</button>
              </div>
            </div>`;
        }).join("")}
      </div>
      <h4 style="color:var(--gold);font-size:12.5px;text-transform:uppercase;letter-spacing:.1em;margin:16px 0 10px">Önerilen Arkadaşlar</h4>
      <div class="grid-2">
        ${suggested.length === 0 ? `<div style="color:var(--muted);grid-column:1/-1;text-align:center">Tüm karakterler arkadaş listende.</div>` : ""}
        ${suggested.map((f) => `
          <div class="card">
            <div class="card-head">
              <span class="card-title">${CLASSES[f.classId]?.name || "?"} ${esc(f.name)}</span>
              <span style="font-size:11px;color:var(--muted)">Sv.${f.level} · SG ${n(f.power)}</span>
            </div>
            <button type="button" class="btn btn-emerald btn-sm" data-action="add-friend" data-id="${f.id}">+ Arkadaş Ekle</button>
          </div>`).join("")}
      </div>
      <h4 style="color:var(--gold);font-size:12.5px;text-transform:uppercase;letter-spacing:.1em;margin:16px 0 10px">📬 Posta Kutusu (${mail.filter((m) => !m.claimed && m.reward).length})</h4>
      <div style="max-height:300px;overflow-y:auto">
        ${mail.length === 0 ? `<div style="color:var(--muted);text-align:center;padding:20px">Posta kutun boş.</div>` : ""}
        ${mail.map((m) => `
          <div class="card" style="margin-bottom:8px;border-color:${m.claimed ? "var(--border)" : "var(--gold-dim)"}">
            <div class="card-head">
              <span class="card-title">${m.type === "system" ? "🤖" : "✉️"} ${esc(m.subject)}</span>
              <span style="font-size:11px;color:var(--muted)">${esc(m.from)} · ${new Date(m.date).toLocaleDateString("tr-TR")}</span>
            </div>
            <p class="card-desc">${esc(m.body)}</p>
            ${m.reward ? `${costHtml(m.reward)}<button type="button" class="btn btn-sm ${!m.claimed ? "btn-gold" : ""}" data-action="claim-mail-reward" data-id="${m.id}" ${m.claimed ? "disabled" : ""}>${m.claimed ? "✓ Alındı" : "Ödülü Al"}</button>` : ""}
          </div>`).join("")}
      </div>`;
  } else if (activeModal === "compare") {
    title = "⚖ Eşya Karşılaştırması";
    const cid = compareItemId; // karşılaştırılacak eşya
    const item = ITEMS[cid];
    if (!item) { body = "<div style='color:#f87171'>Eşya bulunamadı.</div>"; }
    else {
      const slot = item.slot;
      const equippedId = state.gear.equipped[slot];
      const equippedItem = equippedId ? ITEMS[equippedId] : null;
      const effNew = getItemEffectiveStats(state, cid);
      const effCur = equippedItem ? getItemEffectiveStats(state, equippedId) : null;
      const scoreCur = getHeroStats(state).power;
      const proposed = equipItem(state, cid);
      const scoreNew = proposed ? getHeroStats(proposed).power : scoreCur;
      const delta = scoreNew - scoreCur;
      const currentSet = getClassSetStatus(state);
      const comparedSet = proposed ? getClassSetStatus(proposed) : currentSet;
      body = `
        <div class="compare-grid">
          <div class="compare-col ${equippedItem ? "" : "empty"}">
            <div class="compare-header">${equippedItem ? "Kuşanılan" : "Boş Yuva"}</div>
            ${equippedItem ? `
              <img src="${equippedItem.icon}" alt="" style="width:48px;height:48px;margin:0 auto 8px;display:block">
              <div style="color:${RARITY_COLORS[equippedItem.rarity].color};font-weight:700">${equippedItem.name}${state.gear.enhances[equippedId] ? ` +${state.gear.enhances[equippedId]}` : ""}</div>
              <div style="font-size:11px;color:var(--muted)">${GEAR_SLOTS[slot].name}</div>
              <div style="margin-top:8px;font-weight:800;color:var(--gold-bright)">SG ${n(scoreCur)}</div>
              <div style="font-size:11.5px;margin-top:4px">
                ${effCur?.atk ? `<div>⚔ +${n(effCur.atk)}</div>` : ""}
                ${effCur?.hp ? `<div>❤ +${n(effCur.hp)}</div>` : ""}
                ${effCur?.def ? `<div>🛡 +${n(effCur.def)}</div>` : ""}
                ${effCur?.crit ? `<div>🎯 +%${effCur.crit}</div>` : ""}
              </div>
            ` : `<div style="color:var(--muted);font-size:11px">Bu yuva boş.</div>`}
          </div>
          <div class="compare-col new">
            <div class="compare-header">Yeni Eşya</div>
            <img src="${item.icon}" alt="" style="width:48px;height:48px;margin:0 auto 8px;display:block">
            <div style="color:${RARITY_COLORS[item.rarity].color};font-weight:700">${item.name}${effNew.enh ? ` +${effNew.enh}` : ""}</div>
            <div style="font-size:11px;color:var(--muted)">${GEAR_SLOTS[slot].name}</div>
            <div style="margin-top:8px;font-weight:800;color:var(--gold-bright)">SG ${n(scoreNew)}</div>
            <div style="font-size:11.5px;margin-top:4px">
              ${effNew?.atk ? `<div>⚔ +${n(effNew.atk)} ${effCur?.atk ? `( ${effNew.atk >= effCur.atk ? "+" : ""}${n(effNew.atk - (effCur?.atk ?? 0))} )` : ""}</div>` : ""}
              ${effNew?.hp ? `<div>❤ +${n(effNew.hp)} ${effCur?.hp ? `( ${effNew.hp >= effCur.hp ? "+" : ""}${n(effNew.hp - (effCur?.hp ?? 0))} )` : ""}</div>` : ""}
              ${effNew?.def ? `<div>🛡 +${n(effNew.def)} ${effCur?.def ? `( ${effNew.def >= effCur.def ? "+" : ""}${n(effNew.def - (effCur?.def ?? 0))} )` : ""}</div>` : ""}
              ${effNew?.crit ? `<div>🎯 +%${effNew.crit} ${effCur?.crit ? `( ${effNew.crit >= effCur.crit ? "+" : ""}${effNew.crit - (effCur?.crit ?? 0)}% )` : ""}</div>` : ""}
            </div>
            <div style="margin-top:10px;font-weight:800;color:${delta > 0 ? "#4ade80" : delta < 0 ? "#f87171" : "var(--muted)"}">${delta ? `${delta > 0 ? "+" : ""}${n(delta)} Toplam SG` : "Toplam SG aynı"}</div>
            ${currentSet.active !== comparedSet.active ? `<p class="gear-set-piece">${esc(currentSet.name)} ${comparedSet.active ? "etkinleşir" : "devre dışı kalır"}.</p>` : ""}
          </div>
        </div>
        <div style="margin-top:14px;display:flex;gap:8px;justify-content:center">
          ${proposed && equippedId !== cid ? `<button type="button" class="btn btn-emerald btn-sm" data-action="equip-item" data-id="${cid}">Kuşan</button>` : ""}
          <button type="button" class="btn btn-sm" data-action="close-modal">Kapat</button>
        </div>`;
    }
  } else if (activeModal === "defense") {
    title = "🛡 Yerel Savunma Dizilimi";
    const dt = state.defenseTeam ?? { troops: [], sylph: null, runes: [], power: 0 };
    const dp = getDefenseTeamPower(state);
    body = `
      <div class="mode-hero-card" style="margin-bottom:14px">
        <div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">SAVUNMA GÜCÜ</div>
          <h3 style="font-family:var(--font-display);font-size:22px;color:var(--gold-bright)">⚔ ${n(dp.power)} SG</h3>
          <div class="card-desc">Birlik, peri ve rün seçerek bu kayıt için savunma gücünü hesapla.</div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">
          <button type="button" class="btn btn-gold btn-sm" data-action="defense-autoset">⚡ Açılanları Ekle</button>
          <button type="button" class="btn btn-sm" data-action="defense-save">💾 Kaydet</button>
        </div>
      </div>
      <h4 style="color:var(--gold);font-size:12.5px;text-transform:uppercase;letter-spacing:.1em;margin:16px 0 10px">Askerler</h4>
      <div class="grid-2">
        ${Object.values(TROOPS).map((t) => {
          const selected = (dt.troops ?? []).includes(t.id);
          const unlocked = state.buildings.barracks >= t.unlockBarracks;
          return `
            <div class="card" style="border-color:${selected ? "var(--gold-bright)" : "var(--border)"}">
              <div class="card-head">
                <span class="card-title">${t.name}</span>
                <span style="font-size:11px;color:${selected ? "var(--gold-bright)" : "var(--muted)"}">${selected ? "✓ Seçili" : ""}</span>
              </div>
              <div style="font-size:11.5px;color:var(--muted)">❤ ${t.hp} ⚔ ${t.atk} 🛡 ${t.def}</div>
              <button type="button" class="btn btn-sm ${selected ? "btn-emerald" : "btn-gold"}" data-action="defense-toggle-troop" data-id="${t.id}" ${unlocked || selected ? "" : "disabled"}>
                ${selected ? "Çıkar" : unlocked ? "Ekle" : `Kışla Sv.${t.unlockBarracks}`}
              </button>
            </div>`;
        }).join("")}
      </div>
      <h4 style="color:var(--gold);font-size:12.5px;text-transform:uppercase;letter-spacing:.1em;margin:16px 0 10px">Peri (Sylph)</h4>
      <div class="grid-2">
        ${Object.values(SYLPHS).map((s) => {
          const selected = dt.sylph === s.id;
          return `
            <div class="card" style="border-color:${selected ? "var(--gold-bright)" : "var(--border)"}">
              <div class="card-head">
                <span class="card-title" style="color:${s.color}">${s.icon} ${s.name}</span>
                <span style="font-size:11px;color:${selected ? "var(--gold-bright)" : "var(--muted)"}">${selected ? "✓ Seçili" : ""}</span>
              </div>
              <div style="font-size:11.5px;color:var(--muted)">${s.combatDesc}</div>
              <button type="button" class="btn btn-sm ${selected ? "btn-emerald" : "btn-gold"}" data-action="defense-toggle-sylph" data-id="${s.id}" ${!(state.sylphs?.owned?.includes(s.id)) ? "disabled" : ""}>
                ${selected ? "Çıkar" : state.sylphs?.owned?.includes(s.id) ? "Ekle" : "Kilitli"}
              </button>
            </div>`;
        }).join("")}
      </div>
      <h4 style="color:var(--gold);font-size:12.5px;text-transform:uppercase;letter-spacing:.1em;margin:16px 0 10px">Rünler</h4>
      <div class="grid-2">
        ${Object.values(RUNES).map((r) => {
          const owned = (state.runes?.owned ?? []).includes(r.id);
          const selected = (dt.runes ?? []).includes(r.id);
          return `
            <div class="card" style="border-color:${selected ? "var(--gold-bright)" : "var(--border)"}">
              <div class="card-head">
                <span class="card-title" style="color:${r.color}">${r.icon} ${esc(r.name)}</span>
                <span style="font-size:11px;color:${selected ? "var(--gold-bright)" : "var(--muted)"}">${selected ? "✓ Seçili" : ""}</span>
              </div>
              <div style="font-size:11.5px;color:var(--muted)">${r.desc}</div>
              <button type="button" class="btn btn-sm ${selected ? "btn-emerald" : "btn-gold"}" data-action="defense-toggle-rune" data-id="${r.id}" ${!owned ? "disabled" : ""}>
                ${selected ? "Çıkar" : owned ? "Ekle" : "Kilitli"}
              </button>
            </div>`;
        }).join("")}
      </div>`;
  } else if (activeModal === "battlehistory") {
    title = "📜 Savaş Geçmişi";
    body = `
      <div style="max-height:520px;overflow-y:auto;padding-right:4px">
        ${battleHistory.slice().reverse().map((entry, idx) => {
          const hits = entry.events.filter((e) => e.type === "hit" || e.type === "troop_hit" || e.type === "sylph");
          const heals = entry.events.filter((e) => e.type === "heal");
          const totalDmg = hits.reduce((s, e) => s + (e.amount ?? 0), 0);
          const totalHeal = heals.reduce((s, e) => s + (e.amount ?? 0), 0);
          const crits = hits.filter((e) => e.isCrit).length;
          return `
            <div class="battle-history-entry">
              <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)">
                <span>Tur ${entry.turn}</span>
                <span>${new Date(entry.ts).toLocaleTimeString("tr-TR")}</span>
              </div>
              <div style="font-size:12.5px;margin-top:2px">⚔ Hasar: ${n(totalDmg)} · ❤ İyileştirme: ${n(totalHeal)} · 💥 Kritik: ${crits}</div>
              <div style="font-size:11px;color:var(--muted);margin-top:2px">${entry.events.map((e) => {
                if (e.type === "hit") return `${esc(e.target || "")}: ${e.amount}${e.isCrit ? " (K)" : ""}`;
                if (e.type === "heal") return `💚 ${e.amount}`;
                if (e.type === "troop_hit") return `🛡 ${e.amount}`;
                return "";
              }).join(" · ")}</div>
            </div>`;
        }).join("") || `<div style="color:var(--muted);text-align:center;padding:20px">Henüz savaş kaydı yok.</div>`}
      </div>
      <div style="margin-top:10px;display:flex;gap:8px;justify-content:center">
        <button type="button" class="btn btn-sm" data-action="battlehistory-clear">🗑 Geçmişi Temizle</button>
        <button type="button" class="btn btn-sm" data-action="close-modal">Kapat</button>
      </div>`;
  }

  return `
    <div class="modal-backdrop" data-action="close-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-window">
        <header class="modal-header">
          <h2 id="modal-title">${title}</h2>
          <button type="button" class="modal-close" data-action="close-modal">✕</button>
        </header>
        <div class="modal-body">${body}</div>
      </div>
    </div>`;
}

// --- BATTLE UI ---
function ensureValidTarget() {
  const b = state.battle;
  if (!b) return;
  const living = b.enemies.filter((e) => e.hp > 0);
  if (!living.some((e) => e.uid === selectedTargetUid)) selectedTargetUid = living[0]?.uid ?? null;
}

function renderUnitHuds(layouts) {
  const layer = document.getElementById("battle-unit-hud-layer");
  if (!layer) return;
  layer.innerHTML = layouts.map((u) => {
    const pct = Math.max(0, Math.min(100, (u.hp / Math.max(1, u.maxHp)) * 100));
    const badges = [];
    if (u.isEnemy && u.hp > 0) {
      const intent = u.intent === "preparing" ? "⚠ Hazırlanıyor" : u.intent === "heavy" ? "🔥 Ağır" : "🗡 Saldırı";
      badges.push(`<span class="intent-tag ${u.intent !== "attack" ? "heavy" : ""}">${intent}</span>`);
      if (u.exposed) badges.push('<span class="intent-tag exposed">⚡ Açık</span>');
      if (u.element) {
        const el = ELEMENTS[u.element];
        badges.push(`<span class="element-tag" style="color:${el?.color || "#fff"}">${el?.icon || "❓"} ${el?.name || u.element}</span>`);
      }
    }
    if ((u.shield ?? 0) > 0) badges.push(`<span class="intent-tag" style="background:rgba(250,204,21,.28);color:#fde047">🛡 ${n(u.shield)}</span>`);
    if (u.weakened) badges.push(`<span class="intent-tag" style="background:rgba(168,85,247,.32);color:#e9d5ff">💔 Zayıf</span>`);
    if ((u.burnTurns ?? 0) > 0) badges.push(`<span class="intent-tag" style="background:rgba(249,115,22,.32);color:#fed7aa">🔥 ${u.burnTurns}</span>`);
    if ((u.poisonTurns ?? 0) > 0) badges.push(`<span class="intent-tag" style="background:rgba(34,197,94,.28);color:#bbf7d0">☠ ${u.poisonTurns}</span>`);

    return `
      <div class="fighter-hud unit-floating-hud ${u.isEnemy ? "enemy" : ""} ${u.targeted ? "targeted" : ""} ${u.isActive ? "active-turn" : ""} ${u.hp <= 0 ? "defeated" : ""}" data-uid="${u.uid}" style="left:${u.x}px;top:${u.y}px" ${u.isEnemy ? `data-action="select-target" data-uid="${u.uid}"` : ""}>
        <div class="fighter-name">${esc(u.name)}</div>
        <div class="hp-bar"><i style="width:${pct}%"></i></div>
        <div class="hp-text">${n(u.hp)} / ${n(u.maxHp)}</div>
        ${badges.length ? `<div class="unit-badges">${badges.join("")}</div>` : ""}
      </div>`;
  }).join("");
}

function spawnBattleFloat(uid, x, y, text, clsName = "") {
  const host = document.getElementById("battle-float-layer");
  if (!host) return;
  const span = document.createElement("div");
  span.className = `float-num-abs ${clsName}`;
  span.style.left = `${x}px`;
  span.style.top = `${y}px`;
  span.textContent = text;
  host.append(span);
  const margin = Math.min(span.offsetWidth / 2 + 8, host.clientWidth / 2);
  span.style.left = `${Math.max(margin, Math.min(x, host.clientWidth - margin))}px`;
  gsap.fromTo(
    span,
    { opacity: 0, y: 8, scale: 0.7 },
    {
      opacity: 1,
      y: -18,
      scale: clsName === "crit" ? 1.18 : 1.04,
      duration: 0.18,
      ease: "back.out(1.6)",
      onComplete: () => gsap.to(span, { opacity: 0, y: -62, duration: 0.52, delay: 0.25, ease: "power1.in", onComplete: () => span.remove() }),
    },
  );
}

function renderBattleUiHtml() {
  const b = ensureBattleActors(state, state.battle);
  state.battle = b;
  const cls = CLASSES[state.classId];
  const activeSylph = state.sylphs?.active ? SYLPHS[state.sylphs.active] : null;
  ensureValidTarget();

  const isHeroTurn = b.status === "active" && b.activeUid === "hero";
  const queue = previewTurnOrder(state, b, 7);
  const bossCue = getBossCue(b);
  const runes = getEquippedRunes(state);
  const mastery = getBossMasteryProgress(state, b);
  const exposedBoss = b.enemies.find((e) => e.hp > 0 && e.exposed);
  const guardDisabled = !isHeroTurn || battleBusy || qteState || bossCue?.guarded;
  let bossHint = bossCue?.mechanic.classHints?.[state.classId] ?? bossCue?.mechanic.hint;
  if (bossCue?.guarded) {
    bossHint = "Savunma hazır. Özel darbenin hasarı %70 azalacak.";
  } else if (bossCue && isHeroTurn) {
    const response = cls.skills.find((skill) => bossCue.mechanic.shieldPct
      ? skill.shieldBreaker : canInterruptBoss(b, skill, bossCue.enemy));
    if (response) {
      const unavailable = b.cooldowns[response.id] > 0 ? `${response.name} beklemede.`
        : b.rage < response.cost ? `${response.name} için ${response.cost} Öfke gerekli.` : "";
      if (unavailable) bossHint = `${unavailable} Bu hamlede Savun’u kullanabilirsin.`;
    }
  }

  return `
    <header class="battle-topbar">
      <div class="battle-title-box">
        <h2>${b.title}</h2>
        <small>
          ${b.region} · ${b.mode === "worldboss" ? `Tur ${Math.min(b.maxTurns, (b.heroActions ?? 0) + (isHeroTurn ? 1 : 0))}/${b.maxTurns} · Toplam Hasar: ${n(b.totalDamageDealt)}` : `Dalga ${b.waveIndex + 1}/${b.totalWaves} · Hamle ${b.turn}`}
          ${activeSylph ? ` · ${activeSylph.icon} ${activeSylph.name}` : ""}
        </small>
        ${b.status === "active" && mastery?.tracked && !mastery.earned ? `<small class="battle-mastery" title="${esc(mastery.challenge.desc)}">🏅 ${esc(mastery.challenge.name)} · ${mastery.challenge.noPotions
          ? mastery.done ? "İksir kullanılmadı" : "İksir kullanıldı" : `${mastery.count}/${mastery.total} karşılık`}</small>` : ""}
      </div>
      <div class="battle-controls">
        <button type="button" class="btn btn-sm ${autoBattle ? "btn-gold" : ""}" data-action="toggle-auto">🤖 Oto: ${autoBattle ? "AÇIK" : "KAPALI"} [A]</button>
        <div class="tactic-chip-group" style="display:flex;gap:4px">
          <button type="button" class="btn btn-sm tactic-chip ${autoTactic === "aggressive" ? "btn-gold" : ""}" data-action="set-tactic-aggressive" title="Saldırgan · Boss’u hedefler ve Öfkeyi saldırıya ayırır">⚔</button>
          <button type="button" class="btn btn-sm tactic-chip ${autoTactic === "balanced" ? "btn-gold" : ""}" data-action="set-tactic-balanced" title="Dengeli · Tehlikeli boss hamlelerine karşılık verir">⚖</button>
          <button type="button" class="btn btn-sm tactic-chip ${autoTactic === "defensive" ? "btn-gold" : ""}" data-action="set-tactic-defensive" title="Savunmacı · Ön hattı, canı ve savunmayı önceler">🛡</button>
        </div>
        <button type="button" class="btn btn-sm" data-action="toggle-speed">⏩ ${battleSpeed}x</button>
        <button type="button" class="btn btn-sm" data-action="toggle-music" title="${isMusicMuted() ? "Müziği aç" : "Müziği kapat"}">${isMusicMuted() ? "🔕" : "🎵"}</button>
        <button type="button" class="btn btn-sm" data-action="toggle-mute">${isMuted() ? "🔇" : "🔊"}</button>
        <button type="button" class="btn btn-crimson btn-sm" data-action="leave-battle">Geri Çekil</button>
      </div>
    </header>

    ${b.status === "active" && queue.length ? `
      <div class="turn-order-bar" aria-label="Saldırı Sırası">
        <span class="turn-order-label">SALDIRI SIRASI</span>
        <div class="turn-order-list">
          ${queue.map((q, idx) => {
            const thumb = q.kind === "hero"
              ? heroImgHtml(state.classId, cls.portrait, `alt=""`)
              : q.avatar
                ? `<img src="${q.avatar}" alt="">`
                : `<span class="turn-chip-ico">${q.icon}</span>`;
            return `
              <button type="button" class="turn-chip ${idx === 0 ? "active" : ""} ${q.isEnemy ? "enemy" : "ally"} ${q.isBoss ? "boss" : ""} ${q.intent === "preparing" && queue.findIndex((entry) => entry.uid === q.uid) === idx ? "preparing" : ""}" ${q.isEnemy ? `data-action="select-target" data-uid="${q.uid}"` : ""} title="${esc(q.name)}">
                ${idx === 0 ? `<span class="turn-now">SIRA</span>` : ""}
                <span class="turn-chip-ava">${thumb}</span>
                <span class="turn-chip-name">${esc(q.name.replace(/^BOSS:\s*/, ""))}</span>
              </button>`;
          }).join("")}
        </div>
        <span class="turn-order-status ${isHeroTurn ? "hero" : "wait"}">
          ${isHeroTurn ? "SENİN SIRAN" : `🗡 ${esc(queue[0]?.name || "Rakip")}`}
        </span>
      </div>
    ` : ""}

    ${bossCue ? `
      <section class="boss-cue" aria-label="Boss hazırlığı">
        <div class="boss-cue-text" aria-live="polite">
          <strong>${bossCue.mechanic.icon} ${esc(bossCue.mechanic.name)} <span>hazırlanıyor</span></strong>
          <p>${esc(bossHint)}</p>
          ${bossCue.enemy.shield > 0 ? `<small>Taş kabuk · ${n(bossCue.enemy.shield)} Can</small>`
            : bossCue.enemy.sealHp > 0 ? `<small>Mührü kırmak için ${n(bossCue.enemy.sealHp)} hasar · Hedef kahraman</small>`
            : `<small>Hedef · ${bossCue.mechanic.target === "party" ? "Kahraman ve ön hat" : bossCue.mechanic.target === "hero" ? "Kahraman" : "Ön hat"}</small>`}
        </div>
        <div class="boss-cue-actions">
          <button type="button" class="btn btn-sm" data-action="select-target" data-uid="${bossCue.enemy.uid}">Boss’u Hedefle</button>
          <button type="button" class="btn btn-emerald btn-sm" data-action="boss-guard" title="Bir hamle harcar, +18 Öfke verir" ${guardDisabled ? "disabled" : ""}>🛡 Savun <kbd>6</kbd></button>
        </div>
      </section>`
    : b.status === "active" && (exposedBoss || b.lastTactic?.label === "Darbe karşılandı") ? `
      <section class="boss-cue resolved" aria-live="polite">
        <div class="boss-cue-text"><strong>⚡ ${esc(b.lastTactic?.label ?? "Boss savunmasız")}</strong>
        <p>${esc(b.lastTactic?.detail ?? "Sonraki kahraman saldırısı %30 daha fazla hasar verir.")}</p></div>
      </section>` : ""}

    ${runes.length > 0 && b.status === "active" ? `
      <div class="rune-bar" aria-label="Savaş Rünleri">
        ${runes.map((rid) => {
          const r = RUNES[rid];
          const cd = b.runeCooldowns?.[rid] ?? 0;
          return `
            <button type="button" class="rune-btn" style="border-color:${r.color}" data-action="cast-rune" data-id="${rid}" title="${esc(r.name)}: ${r.desc}" ${!isHeroTurn || cd > 0 || battleBusy || Boolean(qteState) ? "disabled" : ""}>
              <span>${r.icon}</span>
              ${cd > 0 ? `<span class="cd-mask">${cd}</span>` : ""}
            </button>`;
        }).join("")}
      </div>
    ` : ""}

    <footer class="battle-dock">
      <div class="rage-box">
        <div class="rage-head"><span>ÖFKE</span><span>${b.rage} / ${b.maxRage}</span></div>
        <div class="rage-track"><i style="width:${(b.rage / b.maxRage) * 100}%"></i></div>
        <div class="buff-chips">
          ${b.shieldTurns > 0 ? `<span class="buff-chip">🛡 Zırh (${b.shieldTurns}t)</span>` : ""}
          ${b.critBuffTurns > 0 ? `<span class="buff-chip">🎯 +%40 Kritik (${b.critBuffTurns}t)</span>` : ""}
          ${(b.heroBurnTurns ?? 0) > 0 ? `<span class="buff-chip" style="border-color:#f97316;color:#fed7aa">🔥 Yanık (${b.heroBurnTurns}t)</span>` : ""}
          ${(b.heroPoisonTurns ?? 0) > 0 ? `<span class="buff-chip" style="border-color:#22c55e;color:#bbf7d0">☠ Zehir (${b.heroPoisonTurns}t)</span>` : ""}
        </div>
        <div class="potion-row">
          <button type="button" class="pot-btn" data-action="use-potion" data-id="hp_pot" ${!isHeroTurn || battleBusy || qteState || (state.potions?.hp_pot ?? 0) <= 0 || b.heroHp >= b.heroMaxHp || b.status !== "active" ? "disabled" : ""}>🧪 Can (${state.potions?.hp_pot ?? 0}) [H]</button>
          <button type="button" class="pot-btn" data-action="use-potion" data-id="rage_pot" ${!isHeroTurn || battleBusy || qteState || (state.potions?.rage_pot ?? 0) <= 0 || b.rage >= b.maxRage || b.status !== "active" ? "disabled" : ""}>⚗ Öfke (${state.potions?.rage_pot ?? 0}) [R]</button>
        </div>
      </div>

      <div class="skill-bar">
        ${cls.skills.map((sk) => {
          const cd = b.cooldowns[sk.id] ?? 0;
          const disabled = !isHeroTurn || b.status !== "active" || battleBusy || cd > 0 || b.rage < sk.cost || Boolean(qteState);
          const prepared = bossCue && (canInterruptBoss(b, sk, bossCue.enemy)
            || (bossCue.mechanic.shieldPct && sk.shieldBreaker)
            || (sk.effect === "shield_heal" && !bossCue.guarded));
          const tip = prepared ? `Boss hazırlığına karşı etkili. ${sk.desc}` : sk.desc;
          return `
            <button type="button" class="skill-btn ${sk.isUlti ? "ulti" : ""} ${prepared ? "boss-response" : ""}" data-action="cast-skill" data-id="${sk.id}" title="${esc(tip)}" ${disabled ? "disabled" : ""}>
              <span class="sk-key">${sk.hotkey}</span>
              <span class="sk-ico">${skillIcon(sk.id)}</span>
              <span class="sk-name">${sk.name}</span>
              <span class="sk-meta">${sk.cost > 0 ? `${sk.cost} Öfke` : `+${sk.rageGain} Öfke`}</span>
              ${cd > 0 ? `<span class="cd-mask">${cd}</span>` : ""}
            </button>`;
        }).join("")}
      </div>

      <div class="battle-log-mini">
        ${b.log.slice(-4).reverse().map((line) => `<div>• ${esc(line)}</div>`).join("")}
      </div>
    </footer>

    ${b.status !== "active" ? renderBattleResult(b) : ""}`;
}

function renderBattleResult(b) {
  const won = b.status === "won";
  const r = b.rewards;
  const worldBoss = b.mode === "worldboss";
  const advice = won ? null : getBattleDefeatAdvice(state, b);
  const equipped = r?.gear && state.gear.equipped[ITEMS[r.gear].slot] === r.gear;
  const lootSetup = r?.gear && equipItem(state, r.gear);
  const lootDelta = lootSetup ? getHeroStats(lootSetup).power - getHeroStats(state).power : 0;
  const equippedSet = getClassSetStatus(state);
  const lootBreaksSet = lootSetup && equippedSet.active && !getClassSetStatus(lootSetup).active;
  const mastery = getBossMasteryProgress(state, b);
  const masteryWon = BOSS_MASTERIES[r?.mastery];
  const nextDungeon = won && b.mode === "dungeon" ? DUNGEONS[DUNGEONS.findIndex((d) => d.id === b.dungeonId) + 1] : null;
  return `
    <div class="result-overlay">
      <div class="result-card ${won ? "" : "lost"}">
        <h2>${r?.campaignCompleted ? "👑 HAREKÂT TAMAMLANDI" : worldBoss ? "🐉 SAVAŞ TAMAMLANDI" : won ? "⚔ ZAFER!" : "💀 YENİLGİ"}</h2>
        <p style="color:var(--muted)">${worldBoss
          ? `Toplam ${n(r?.bossDamage ?? 0)} hasar verdin.${won ? "" : " Yenilgi ödülü kazanıldı."}`
          : r?.campaignCompleted ? "Kızıl Hisar’dan Kadim Taht’a uzanan seferi tamamladın."
          : r?.seasonExpired ? "Takvim değişti. Yeni haftanın meydan okuması etkinlik ekranında."
          : r?.practice ? "Antrenmanı tamamladın. Bu kalenin ilk zafer ödülü daha önce alındı."
          : won ? "Düşman hatları yerle bir edildi!" : ""}</p>
        ${advice ? `<div class="defeat-recap">
          <strong>${esc(advice.cause)}</strong>
          ${advice.front ? `<p>${esc(advice.front)}</p>` : ""}
          <p class="defeat-tip">${esc(advice.tip)}</p>
        </div>` : ""}
        ${won && b.lastTactic ? `<p class="result-tactic">⚡ ${esc(b.lastTactic.label)}</p>` : ""}
        ${masteryWon ? `<div class="mastery-result"><strong>🏅 ${esc(masteryWon.name)} tamamlandı</strong>
          <p>Ödülü savaş ganimetine eklendi.</p></div>`
          : won && mastery?.tracked && !mastery.earned ? `<p class="mastery-missed">${esc(mastery.challenge.desc)}</p>` : ""}
        ${r?.leveledUp ? `<p>⭐ Seviye ${state.level} oldun!</p>` : ""}
        ${r && !r.practice ? `
          <div class="reward-pills">
            ${costHtml(r)}
            ${r.gear ? `<div style="width:100%;color:${RARITY_COLORS[ITEMS[r.gear].rarity].color};font-weight:800;margin-top:4px">🎁 Yeni ekipman: ${ITEMS[r.gear].name}${equipped ? " · ✓ Kuşanıldı" : ""}</div>` : ""}
            ${lootBreaksSet ? `<p class="gear-set-piece">${esc(equippedSet.name)} bu eşyayı kuşanırsan devre dışı kalır.</p>` : ""}
            ${r.newRank ? `<div style="width:100%;color:#fde047;font-weight:800">🏆 Yeni Arena Sırası: #${r.newRank}</div>` : ""}
            ${r.arenaMilestones > 1 ? `<p>${r.arenaMilestones} Arena basamağının ödülü alındı.</p>` : ""}
          </div>
        ` : `<div style="height:18px"></div>`}
        <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">
          <button type="button" class="btn btn-gold" data-action="leave-battle">Şehre Dön</button>
          ${lootSetup && !equipped ? `<button type="button" class="btn btn-emerald" data-action="equip-loot" data-id="${r.gear}">Kuşan (${lootDelta > 0 ? "+" : ""}${n(lootDelta)} SG)</button>` : ""}
          ${nextDungeon ? `<button type="button" class="btn btn-crimson" data-action="start-dungeon" data-id="${nextDungeon.id}">Sonraki Zindan</button>` : ""}
          ${b.mode === "dungeon" ? `<button type="button" class="btn btn-sm" data-action="start-dungeon" data-id="${b.dungeonId}">Tekrar Savaş</button>` : ""}
          ${masteryWon ? '<button type="button" class="btn btn-sm" data-action="open-mastery">Boss Ustalığı</button>' : ""}
          ${b.mode === "labyrinth" && won && state.labyrinthFloor <= MAX_LABYRINTH_FLOOR ? `<button type="button" class="btn btn-crimson" data-action="start-labyrinth">Sonraki Kat (${state.labyrinthFloor})</button>` : ""}
          ${b.mode === "expedition" && state.expedition ? `<button type="button" class="btn btn-emerald" data-action="continue-exp">${won ? "Keşfe Devam Et" : "Odaya Dön"}</button>` : ""}
          ${r?.campaignCompleted ? '<button type="button" class="btn btn-emerald" data-action="campaign-reward">Harekât Görevleri</button>' : ""}
          ${b.mode === "season" ? `<button type="button" class="btn btn-emerald" data-action="return-season">Sezon Etkinliğine Dön</button>` : ""}
        </div>
      </div>
    </div>`;
}

// --- QTE & COMBAT EXECUTION ---
function lockBattleActions() {
  for (const button of document.querySelectorAll(".skill-btn, .rune-btn, .pot-btn, [data-action=boss-guard]")) {
    button.disabled = true;
  }
}

function triggerQte(skill, targetUid) {
  const mount = document.getElementById("qte-mount");
  if (!mount) return executeSkill(skill, targetUid, "none");

  mount.innerHTML = `
    <div class="qte-overlay" id="qte-box">
      <div class="qte-title">⚡ QTE: ${skill.name} — Altın Alanda Bas!</div>
      <div class="qte-track" id="qte-track">
        <div class="qte-miss-zone"></div>
        <div class="qte-fair-zone"></div>
        <div class="qte-good-zone"></div>
        <div class="qte-great-zone"></div>
        <div class="qte-perfect-zone"></div>
        <div class="qte-cursor" id="qte-cursor"></div>
      </div>
      <div class="qte-hint">[BOŞLUK] tuşuna bas veya çubuğa tıkla — Mükemmel(%50) / Harika(%30) / İyi(%15) / Orta(%5) / Kaçırılmış(-5 Öfke)</div>
    </div>`;

  lockBattleActions();
  const cursor = document.getElementById("qte-cursor");
  const proxy = { pos: 0 };
  const tween = gsap.to(proxy, {
    pos: 100,
    // QTE süresi savaş hızından bağımsız: 2x'te de aynı tepki süresi.
    duration: 1.15,
    ease: "none",
    onUpdate: () => {
      if (cursor) cursor.style.left = `${proxy.pos}%`;
    },
    onComplete: () => finish("miss"),
  });

  function finish(grade) {
    if (!qteState) return;
    tween.kill();
    qteState = null;
    mount.innerHTML = "";
    const msgs = {
      perfect: "⚡ MÜKEMMEL QTE! +%50 Hasar & +15 Öfke",
      great: "🔥 HARİKA QTE! +%30 Hasar & +8 Öfke",
      good: "✨ İYİ QTE! +%15 Hasar & +5 Öfke",
      fair: "👍 ORTA QTE! +%5 Hasar",
      miss: "💨 QTE KAÇIRILDI! -5 Öfke",
      none: "",
    };
    if (msgs[grade]) {
      const sfx = grade === "perfect" ? "qtePerfect" : grade === "great" ? "qteGood" : grade === "good" ? "qteGood" : grade === "fair" ? "click" : "hit";
      playSfx(sfx);
      showToast(msgs[grade]);
    }
    executeSkill(skill, targetUid, grade);
  }

  qteState = {
    confirm() {
      // CSS bölgeleriyle birebir, bitsirmeyen aralıklar (perfect zone üstte).
      const x = proxy.pos;
      if (x >= 75 && x <= 85) finish("perfect");
      else if (x >= 60 && x < 75) finish("great");
      else if (x >= 45 && x < 60) finish("good");
      else if (x >= 25 && x < 45) finish("fair");
      else finish("miss");
    },
    cancel() {
      tween.kill();
      qteState = null;
      mount.innerHTML = "";
    },
  };

  document.getElementById("qte-track")?.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    qteState?.confirm();
  });
}

async function executeSkill(skill, targetUid, qteGrade) {
  if (battleBusy || !state.battle || state.battle.status !== "active") return;
  const token = ++battleActionToken;
  battleBusy = true;
  try {
    playSfx(skill.sfx || "slash");

    const res = resolveHeroTurn(state, state.battle, skill.id, targetUid, qteGrade);
    if (!res) {
      battleBusy = false;
      render();
      return;
    }
    lockBattleActions();

    const hasCrit = res.events.some((ev) => ev.type === "hit" && (ev.isCrit || ev.isUlti));
    if (hasCrit) playSfx("crit");
    if (res.events.some((ev) => ev.type === "heal")) playSfx("heal");
    if (res.events.some((ev) => ev.label === "🛡 BLOK!")) playSfx("block");
    if (res.events.some((ev) => ev.vfx === "burn")) playSfx("burn");
    if (res.events.some((ev) => ev.vfx === "poison")) playSfx("poison");
    if (res.events.some((ev) => ev.type === "enemy_hit")) setTimeout(() => playSfx("hit"), Math.round(280 / battleSpeed));

    if (battleStage) {
      try {
        await battleStage.playCombatEvents(res.events, res.state, battleSpeed, skipAnimation);
      } catch (err) {
        // Animasyon çökse bile tur ve kilit kaybolmasın.
        console.error("playCombatEvents failed:", err);
      }
    }

    // Geri çekilme / yeni savaş: eski state'i geri yazmayız.
    if (token !== battleActionToken || !state.battle) return;
    battleBusy = false; // render() öncesinde serbest bırak, aksi halde butonlar disabled kalır
    const status = res.state.battle?.status;
    if (res.events.length > 0) {
      battleHistory.push({ turn: state.battle?.turn ?? 0, events: res.events, ts: Date.now() });
      if (battleHistory.length > 200) battleHistory.shift();
    }
    commit(res.state, {
      sfx: status === "won" ? "victory" : status === "lost" ? "defeat" : null,
      toast: res.waveTransition ? `🌊 Dalga ${res.state.battle.waveIndex + 1} Başladı!` : null,
    });
  } finally {
    // commit/render patlarsa kilit yine de açılsın.
    if (token === battleActionToken) battleBusy = false;
  }
}

async function executeUnitTurnStep() {
  if (battleBusy || !state.battle || state.battle.status !== "active") return;
  if ((state.battle.activeUid ?? "hero") === "hero") return;
  const token = ++battleActionToken;
  battleBusy = true;
  try {
    const res = resolveUnitTurn(state, state.battle, selectedTargetUid);
    if (!res) return;

    const hasEnemyHit = res.events.some((ev) => ev.type === "enemy_hit" && ev.source !== "dot");
    const hasHeavy = res.events.some((ev) => ev.isHeavy);
    if (hasEnemyHit) playSfx(hasHeavy ? "crit" : "hit");
    else if (res.events.some((ev) => ev.type === "troop_hit")) playSfx("slash");
    else if (res.events.some((ev) => ev.source === "sylph")) playSfx("magic");
    if (res.events.some((ev) => ev.type === "heal")) playSfx("heal");
    if (res.events.some((ev) => ev.label === "🛡 BLOK!")) playSfx("block");
    if (res.events.some((ev) => ev.vfx === "burn")) playSfx("burn");
    if (res.events.some((ev) => ev.vfx === "poison")) playSfx("poison");

    if (battleStage) {
      try {
        await battleStage.playCombatEvents(res.events, res.state, battleSpeed, skipAnimation);
      } catch (err) {
        console.error("playCombatEvents failed:", err);
      }
    }

    if (token !== battleActionToken || !state.battle) return;
    battleBusy = false; // render() öncesinde serbest bırak
    const status = res.state.battle?.status;
    if (res.events.length > 0) {
      battleHistory.push({ turn: state.battle?.turn ?? 0, events: res.events, ts: Date.now() });
      if (battleHistory.length > 200) battleHistory.shift();
    }
    commit(res.state, {
      sfx: status === "won" ? "victory" : status === "lost" ? "defeat" : null,
      toast: res.waveTransition ? `🌊 Dalga ${res.state.battle.waveIndex + 1} Başladı!` : null,
    });
  } finally {
    if (token === battleActionToken) battleBusy = false;
  }
}

function scheduleBattleTurnFlow() {
  clearTimeout(autoTimer);
  clearTimeout(aiTurnTimer);
  if (!state.battle || state.battle.status !== "active" || qteState || battleBusy) return;

  const activeUid = state.battle.activeUid ?? "hero";
  if (activeUid !== "hero") {
    aiTurnTimer = setTimeout(() => {
      executeUnitTurnStep();
    }, Math.round(320 / battleSpeed));
    return;
  }

  if (!autoBattle) return;
  autoTimer = setTimeout(() => {
    if (!autoBattle || !state.battle || state.battle.status !== "active" || battleBusy || state.battle.activeUid !== "hero") return;
    const b = state.battle;
    const cls = CLASSES[state.classId];
    const living = b.enemies.filter((e) => e.hp > 0);
    if (!living.length) return;
    // Hedef seçimi — taktığa göre
    let target;
    if (autoTactic === "aggressive") {
      target = living.find((e) => e.isBoss) ?? living.reduce((a, c) => (c.hp < a.hp ? c : a));
    } else if (autoTactic === "defensive") {
      target = living.find((e) => e.weakened) ?? living.reduce((a, c) => (c.hp < a.hp ? c : a));
    } else {
      target = living.reduce((a, c) => (c.hp < a.hp ? c : a));
    }
    selectedTargetUid = target.uid;

    const usable = cls.skills.filter((sk) => b.rage >= sk.cost && !(b.cooldowns[sk.id] > 0));
    const heal = usable.find((skill) => skill.effect === "big_heal" || skill.effect === "shield_heal");
    let chosen;
    const cue = getBossCue(b);
    if (cue) {
      const interrupt = usable.find((skill) => canInterruptBoss(b, skill, cue.enemy));
      const breaker = cue.mechanic.shieldPct ? usable.find((skill) => skill.shieldBreaker) : null;
      const strike = cue.mechanic.sealPct && (usable.find((skill) => skill.isUlti)
        ?? usable.find((skill) => skill.cost && skill.target === "enemy"));
      const protect = autoTactic !== "aggressive" && !cue.guarded
        && (cue.mechanic.target !== "front" || autoTactic === "defensive");
      const aegis = protect && usable.find((skill) => skill.effect === "shield_heal");
      const response = interrupt || breaker || strike || aegis || (protect && BOSS_GUARD);
      if (response) {
        selectedTargetUid = cue.enemy.uid;
        executeSkill(response, cue.enemy.uid, "none");
        return;
      }
    }

    const focus = usable.find((skill) => skill.effect === "crit_buff");
    const shot = cls.skills.find((skill) => skill.effect === "execute");
    const titan = living.find((enemy) => enemy.mechanic === "bell");
    if (!cue && focus && shot && titan && !titan.exposed && !b.critBuffTurns && titan.hp > titan.maxHp * 0.45
      && b.rage - focus.cost + 20 >= shot.cost && (b.cooldowns[shot.id] ?? 0) <= 1) {
      executeSkill(focus, titan.uid, "none");
      return;
    }

    if (autoTactic === "aggressive") {
      chosen = usable.find((s) => s.isUlti);
      if (!chosen && b.heroHp < b.heroMaxHp * 0.30) chosen = heal;
      if (!chosen) chosen = usable.find((s) => s.cost && s.target === "enemy" && !s.isUlti) ?? usable.find((s) => s.target === "all") ?? usable[0];
    } else if (autoTactic === "defensive") {
      // Önce can %70'in altındaysa heal, sonra boss'a ulti (sadece tam öfke), sonra tek hedef (ulti hariç)
      if (b.heroHp < b.heroMaxHp * 0.70) chosen = heal;
      if (!chosen && living.find((e) => e.isBoss)) chosen = usable.find((s) => s.isUlti && b.rage >= 100);
      if (!chosen) chosen = usable.find((s) => s.cost && s.target === "enemy" && !s.isUlti) ?? usable.find((s) => s.target === "all") ?? usable[0];
    } else {
      // balanced: mevcut davranış
      chosen = usable.find((s) => s.isUlti);
      if (!chosen && b.heroHp < b.heroMaxHp * 0.55) chosen = heal;
      if (!chosen && living.length >= 2) chosen = usable.find((s) => s.target === "all");
      if (!chosen) chosen = usable.find((s) => s.cost > 0 && s.target === "enemy") ?? usable[0];
    }

    executeSkill(chosen, target.uid, "none");
  }, Math.round(460 / battleSpeed));
}

// --- NON-DESTRUCTIVE PERSISTENT SCREEN MANAGER ---
function destroyStages() {
  clearTimeout(autoTimer);
  clearTimeout(aiTurnTimer);
  battleActionToken += 1; // Ekran değişince bekleyen savaş animasyonları state'e yazmasın
  if (cityStage) { cityStage.destroy(); cityStage = null; }
  if (battleStage) { battleStage.destroy(); battleStage = null; battleStageKey = null; }
}

function ensureScreenMode(mode) {
  if (currentScreenMode === mode) return;
  currentScreenMode = mode;
  destroyStages();

  if (mode === "landing") {
    root.innerHTML = renderLanding();
    return;
  }

  if (mode === "login") {
    root.innerHTML = renderLogin();
    return;
  }

  if (mode === "creation") {
    root.innerHTML = renderCreation();
    hydrateCutoutImages(root);
    return;
  }

  if (mode === "city") {
    root.innerHTML = `
      <div class="city-stage">
        <div id="city-canvas-host" class="pixi-canvas-host"></div>
        <div class="city-vignette"></div>
        <div id="city-pins-layer"></div>
        <div id="city-hud-layer"></div>
        <div id="city-modal-layer"></div>
      </div>`;
    const host = document.getElementById("city-canvas-host");
    cityStage = createCityStage(host, { onProjectPins: projectCityPins });
    return;
  }

  if (mode === "battle") {
    root.innerHTML = `
      <div class="battle-stage" id="battle-stage">
        <div id="battle-canvas-host" class="pixi-canvas-host"></div>
        <div id="battle-unit-hud-layer"></div>
        <div id="battle-float-layer"></div>
        <div id="qte-mount"></div>
        <div id="battle-ui-layer"></div>
      </div>`;
    const host = document.getElementById("battle-canvas-host");
    battleStage = createBattleStage(host, {
      onSelectTarget: (uid) => {
        playSfx("click");
        selectedTargetUid = uid;
        battleStage?.syncState(state, selectedTargetUid);
      },
      onLayouts: renderUnitHuds,
      onFloat: spawnBattleFloat,
    });
  }
}

function render() {
  if (!state.started) {
    setMusicTheme("none");
    if (currentScreenMode === "creation") {
      root.innerHTML = renderCreation();
      hydrateCutoutImages(root);
    } else if (currentScreenMode === "login") {
      ensureScreenMode("login");
    } else if (currentScreenMode === "landing") {
      ensureScreenMode("landing");
    } else {
      ensureScreenMode("landing");
    }
    return;
  }

  if (state.battle) {
    setMusicTheme("battle");
    ensureScreenMode("battle");
    const newKey = `${state.battle.mode}:${state.battle.dungeonId || state.battle.floor || state.battle.rivalId || state.battle.gwId || state.battle.mineId || ""}:${state.battle.waveIndex}:${state.battle.turn}`;
    const fl = document.getElementById("battle-float-layer");
    if (fl && (
      (state.battle.turn === 1 && state.battle.waveIndex === 0 && battleStageKey !== newKey)
      || state.battle.status !== "active"
    )) {
      // Son vuruşun hasar sayısı sonuç kartının üstünde kalmasın.
      gsap.killTweensOf(fl.children);
      fl.innerHTML = "";
    }
    battleStageKey = newKey;
    const uiLayer = document.getElementById("battle-ui-layer");
    if (uiLayer) {
      uiLayer.innerHTML = renderBattleUiHtml();
      hydrateCutoutImages(uiLayer);
    }
    ensureValidTarget();
    battleStage?.syncState(state, selectedTargetUid);
    scheduleBattleTurnFlow();
    return;
  }

  setMusicTheme("city");
  ensureScreenMode("city");
  cityStage?.setModalOpen(Boolean(activeModal));
  if (activeModal) cityStage?.setHoveredBuilding(null);

  const prevModal = lastRenderedModal;
  if (!prevModal && activeModal) modalTriggerSelector = focusSelectorFor(document.activeElement);

  const pinsLayer = document.getElementById("city-pins-layer");
  if (pinsLayer) pinsLayer.innerHTML = renderCityPinsHtml();

  const hudLayer = document.getElementById("city-hud-layer");
  const prevChatInput = document.getElementById("chat-input")?.value ?? "";
  const chatFocused = document.activeElement?.id === "chat-input";
  if (hudLayer) {
    hudLayer.innerHTML = renderCityHudHtml();
    hydrateCutoutImages(hudLayer);
    if (chatOpen) {
      const newChatInput = document.getElementById("chat-input");
      if (newChatInput && prevChatInput) newChatInput.value = prevChatInput;
      if (chatFocused && newChatInput) newChatInput.focus();
      const cb = document.getElementById("chat-body");
      if (cb) cb.scrollTop = cb.scrollHeight;
    }
  }

  const modalLayer = document.getElementById("city-modal-layer");
  if (modalLayer) {
    const prevScroll = modalLayer.querySelector(".modal-body")?.scrollTop ?? 0;
    modalLayer.innerHTML = renderModalHtml();
    hydrateCutoutImages(modalLayer);
    const bodyEl = modalLayer.querySelector(".modal-body");
    if (bodyEl && prevScroll > 0) bodyEl.scrollTop = prevScroll;
    if (activeModal && !prevModal) {
      // Erişilebilirlik: açılışta ilk odaklanabilir öğeye odaklan.
      modalLayer.querySelector('input:not([disabled]), button:not([disabled]), [href], select, textarea, [tabindex]:not([tabindex="-1"])')?.focus();
    } else if (!activeModal && prevModal && modalTriggerSelector) {
      // Kapanışta odağı tetikleyiciye geri ver.
      document.querySelector(modalTriggerSelector)?.focus();
      modalTriggerSelector = null;
    }
    lastRenderedModal = activeModal;
  }
}

// --- EVENTS ---
document.addEventListener("click", (e) => {
  unlockAudio();
  const cityMore = document.querySelector(".city-more[open]");
  if (cityMore && !cityMore.contains(e.target)) cityMore.open = false;
  const pickCls = e.target.closest("[data-pick-class]");
  if (pickCls) {
    playSfx("click");
    const typedName = document.getElementById("hero-name-input")?.value ?? "";
    creationClass = pickCls.dataset.pickClass;
    // Kullanıcının yazdığı ismi koru, sadece boşsa sınıf varsayılanını ata.
    creationName = typedName.trim() ? typedName : CLASSES[creationClass].defaultHeroName;
    render();
    return;
  }

  const subtab = e.target.closest("[data-subtab]");
  if (subtab) {
    playSfx("click");
    const [group, val] = subtab.dataset.subtab.split(":");
    if (group === "hero") heroTab = val;
    if (group === "camp") {
      if (val === "arena" && !isFeatureUnlocked(state, "arena")) {
        // Sekmeyi değiştir: kullanıcı kilitli olduğunu bir kartla görsün.
        campaignTab = "arena";
        activeModal = "campaign";
        playSfx("click");
        showToast(`🔒 Arena Seviye ${UNLOCK_LEVELS.arena} olunca açılır!`);
        render();
        return;
      }
      campaignTab = val;
      activeModal = "campaign";
    }
    if (group === "quest") {
      questTab = val;
      if (subtab.dataset.modal === "quests") activeModal = "quests";
    }
    if (group === "ev") eventTab = val;
    render();
    return;
  }

  const modalTrigger = e.target.closest("[data-modal]");
  if (modalTrigger) {
    const targetMod = modalTrigger.dataset.modal;
    if (modalTrigger.hasAttribute("data-event-season")) eventTab = "season";
    if (!isFeatureUnlocked(state, targetMod)) {
      playSfx("click");
      showToast(`🔒 Bu sistem Seviye ${UNLOCK_LEVELS[targetMod]} olunca açılır!`);
      return;
    }
    playSfx("click");
    activeModal = targetMod;
    render();
    return;
  }

  const targetEl = e.target.closest("[data-action]");
  if (!targetEl || targetEl.disabled) return;
  const { action, id, uid, gem } = targetEl.dataset;

  switch (action) {
    case "goto-landing":
      playSfx("click"); currentScreenMode = null; render(); break;
    case "goto-login":
      playSfx("click"); currentScreenMode = null; ensureScreenMode("login"); break;
    case "goto-creation":
      playSfx("click"); currentScreenMode = "creation"; render(); break;
    case "continue-game":
      playSfx("click");
      currentScreenMode = null;
      if (state.started) ensureScreenMode("city");
      else ensureScreenMode("creation");
      break;
    case "new-game":
      showConfirm("Yeni oyun başlatmak mevcut ilerlemeni silecek. Emin misin?", () => {
        const fresh = generateSystemMail(generateDailyMissions(createInitialState(creationClass, getProfileName() || CLASSES[creationClass].defaultHeroName)));
        commit(fresh, { sfx: "click" });
        currentScreenMode = "creation"; render();
      });
      break;
    case "start-adventure": {
      const input = document.getElementById("hero-name-input");
      const name = input?.value?.trim() || CLASSES[creationClass].defaultHeroName;
      let fresh = createInitialState(creationClass, name);
      fresh.started = true;
      // İlk oturumda günlük görevler ve hoş geldin postası boş kalmasın.
      fresh = generateSystemMail(generateDailyMissions(fresh));
      commit(fresh, { sfx: "victory", toast: `Hoş geldin ${fresh.heroName}!` });
      break;
    }
    case "onboarding-skip":
      playSfx("click"); commit({ ...state, tutorialDone: true }, { skipRender: true }); render(); break;
    case "close-modal":
      playSfx("click"); activeModal = null; render(); break;
    case "close-backdrop":
      if (e.target === targetEl) { playSfx("click"); activeModal = null; render(); }
      break;
    case "city-fullscreen": {
      const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
      if (change) change.catch(() => showToast("Bu görünümde tam ekran kullanılamıyor."));
      else showToast("Bu görünümde tam ekran kullanılamıyor.");
      break;
    }
    case "toggle-mute": toggleMute(); render(); break;
    case "toggle-music": toggleMusic(); render(); break;
    case "set-sfx-vol": {
      setSfxVolume(Number(targetEl.value) / 100);
      updateVolumeLabel("sfx", targetEl.value); break;
    }
    case "set-music-vol": {
      setMusicVolume(Number(targetEl.value) / 100);
      updateVolumeLabel("music", targetEl.value); break;
    }
    case "set-title": {
      // TITLES activated via a stored activeTitleId in state
      const t = TITLES.find((x) => x.id === id);
      if (!t) break;
      const stats = getHeroStats(state);
      if (stats.power < t.minPower) { showToast("Henüz bu unvanı açamadın."); break; }
      state = { ...state, activeTitleId: t.id };
      saveState(state);
      playSfx("click");
      showToast(`🏆 UNVAN: ${t.name}`);
      activeModal = null;
      render();
      break;
    }
    case "reset-game":
      showConfirm("Mevcut tüm ilerlemen silinecek. Yeni kahraman oluşturmak istiyor musun?", () => {
        activeModal = null; autoBattle = false;
        const fresh = generateSystemMail(generateDailyMissions(createInitialState()));
        commit(fresh, { sfx: "click" });
      });
      break;
    case "collect-tax": {
      const { state: next, gained } = collectProduction(state);
      if (gained) { spawnFlyingCoins(); commit(next, { sfx: "coin", toast: `+${n(gained.gold)} Altın · +${n(gained.daru)} Daru · +${n(gained.crystal)} Kristal toplandı!` }); }
      break;
    }
    case "upgrade-building": {
      const next = upgradeBuilding(state, id);
      if (next) commit(next, { sfx: "upgrade", toast: `${BUILDINGS[id].name} Sv.${next.buildings[id]} oldu!` });
      break;
    }
    case "pick-crop":
      playSfx("click"); selectedCropId = id; render(); break;
    case "plant-crop": {
      const next = plantCrop(state, Number(id), selectedCropId);
      if (next) commit(next, { sfx: "click", toast: `${FARM_CROPS[selectedCropId].name} ekildi!` });
      break;
    }
    case "plant-all": {
      const res = plantAllEmptyCrops(state, selectedCropId);
      if (res) commit(res.state, { sfx: "click", toast: `${res.count} tarlaya ${FARM_CROPS[selectedCropId].name} ekildi!` });
      break;
    }
    case "harvest-all": {
      const res = harvestAllCrops(state);
      if (res) {
        const s = res.summary;
        const parts = [];
        if (s.gold) parts.push(`🪙+${n(s.gold)}`);
        if (s.daru) parts.push(`🟣+${n(s.daru)}`);
        if (s.crystal) parts.push(`💎+${n(s.crystal)}`);
        if (s.xp) parts.push(`⭐+${n(s.xp)} XP`);
        commit(res.state, { sfx: "coin", toast: `🌾 Hasat tamamlandı: ${parts.join(" ")}` });
      }
      break;
    }
    case "upgrade-skill": {
      const next = upgradeSkill(state, id);
      if (next) commit(next, { sfx: "upgrade", toast: `Beceri Sv.${getSkillLevel(next, id)} oldu!` });
      break;
    }
    case "costume-act": {
      const next = buyOrEquipCostume(state, id);
      if (next) {
        const c = COSTUMES.find((x) => x.id === id);
        commit(next, { sfx: "victory", toast: `👗 ${c.name} kuşanıldı!` });
      }
      break;
    }
    case "start-guildwar": {
      const battle = createGuildWarBattle(state, id);
      if (battle) { activeModal = null; autoBattle = false; selectedTargetUid = battle.enemies[0]?.uid ?? null; commit({ ...state, battle }, { sfx: "slash" }); }
      break;
    }
    case "toggle-chat":
      chatOpen = !chatOpen; render(); break;
    case "toggle-unlock-all":
      if (state.unlockAll) {
        showConfirm("Kademeli seviye kilidini tekrar açmak istiyor musun? Kilitli sistemler yeniden seviye şartına bağlanacak.", () => {
          commit(toggleUnlockAll(state), { sfx: "click", toast: "Kademeli seviye kilidi aktif." });
        });
      } else {
        showConfirm("GELİŞTİRİCİ MOD: Tüm sistemlerin seviye kilidini açacaksın. İlerleme düzenini bozabilir. Devam?", () => {
          commit(toggleUnlockAll(state), { sfx: "click", toast: "🔓 Geliştirici modu: tüm sistemlerin kilidi açıldı!" });
        });
      }
      break;
    case "buy-premium-pass": {
      const next = buyPremiumPass(state);
      if (next) {
        pushChat("sys", "SİSTEM", `${state.heroName} Altın Savaş Biletini açtı!`);
        commit(next, { sfx: "victory", toast: "👑 Altın Savaş Bileti açıldı!" });
      }
      break;
    }
    case "start-season-boss": {
      const battle = createSeasonBossBattle(state);
      if (battle) {
        activeModal = null;
        autoBattle = false;
        selectedTargetUid = battle.enemies[0].uid;
        commit({ ...state, battle }, { sfx: "slash" });
      }
      break;
    }
    case "return-season":
      eventTab = "season";
      activeModal = "events";
      commit(refreshCalendarProgress({ ...state, battle: null }), { sfx: "click" });
      break;
    case "claim-season-mission": {
      const next = claimSeasonMission(state, id);
      if (next) commit(next, { sfx: "coin", toast: "Haftalık sezon ödülü alındı." });
      break;
    }
    case "claim-season-reward": {
      const next = claimSeasonReward(state);
      if (next) commit(next, { sfx: "victory", toast: "Sezon ödülü alındı. Kostüm koleksiyonunu kontrol et." });
      break;
    }
    case "claim-bp": {
      const [tierStr, track] = id.split(":");
      const next = claimBattlePassTier(state, Number(tierStr), track);
      if (next) commit(next, { sfx: "coin", toast: `🎖 Savaş Bileti Kademe ${tierStr} ödülü alındı!` });
      break;
    }
    case "spend-talent": {
      const next = spendTalentPoint(state, id);
      if (next) commit(next, { sfx: "upgrade", toast: `${TALENTS[id].icon} ${TALENTS[id].name} yükseltildi!` });
      break;
    }
    case "reset-talents": {
      const next = resetTalents(state);
      if (next) commit(next, { sfx: "click", toast: "Yetenek puanları sıfırlandı!" });
      break;
    }
    case "promote-class": {
      const next = promoteClass(state);
      if (next) commit(next, { sfx: "victory", toast: `⚜ Tebrikler! Yeni sınıfın: ${getClassRankName(next)}!` });
      break;
    }
    case "reforge-item": {
      const res = reforgeItem(state, id);
      if (res) commit(res.state, { sfx: res.picked.rarity === "legendary" ? "victory" : "forge", toast: res.kept ? `🛡 Mevcut efsun korundu: ${res.picked.label}` : `✨ Yeni Efsun: ${res.picked.label}!` });
      break;
    }
    case "craft-class-set": {
      const next = craftClassSetWeapon(state);
      if (next) {
        selectedItemId = CLASS_SETS[state.classId].weapon;
        commit(next, { sfx: "forge", toast: "Sınıf seti silahı çantana eklendi." });
      }
      break;
    }
    case "craft-labyrinth-gear": {
      const next = craftLabyrinthGear(state, id);
      if (next) {
        selectedItemId = id;
        commit(next, { sfx: "forge", toast: `${ITEMS[id].name} çantana eklendi.` });
      }
      break;
    }
    case "craft-mythic": {
      const next = craftMythicItem(state, id);
      if (next) commit(next, { sfx: "victory", toast: "🔥 Mitik ekipman sentezlendi ve çantana eklendi!" });
      break;
    }
    case "start-mine": {
      const battle = createMineBattle(state, id);
      if (battle) { activeModal = null; autoBattle = false; selectedTargetUid = battle.enemies[0]?.uid ?? null; commit({ ...state, battle }, { sfx: "slash" }); }
      break;
    }
    case "import-save": {
      const code = prompt("Yedeklediğin kayıt kodunu yapıştır:");
      if (!code) break;
      try {
        const parsed = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
        const hydrated = hydrateState(parsed);
        if (hydrated) {
          activeModal = null;
          commit(hydrated, { sfx: "victory", toast: "📂 Kayıt başarıyla yüklendi!" });
        } else showToast("Geçersiz kayıt kodu.");
      } catch { showToast("Kayıt kodu okunamadı."); }
      break;
    }
    case "rune-equip-toggle": {
      const next = toggleEquippedRune(state, id);
      if (next) commit(next, { sfx: "click" });
      break;
    }
    case "rune-upgrade": {
      const next = unlockOrUpgradeRune(state, id);
      if (next) commit(next, { sfx: "forge", toast: `${RUNES[id].icon} ${RUNES[id].name} güçlendi!` });
      break;
    }
    case "cast-rune": {
      if (qteState || battleBusy || state.battle?.activeUid !== "hero") break;
      const res = castBattleRune(state, id);
      if (res) {
        const token = ++battleActionToken;
        battleBusy = true;
        lockBattleActions();
        playSfx("magic");
        Promise.resolve(battleStage?.playCombatEvents(res.events, res.state, battleSpeed, skipAnimation))
          .catch((err) => console.error("playCombatEvents failed:", err))
          .finally(() => {
            if (token !== battleActionToken || !state.battle) return;
            battleBusy = false;
            commit(res.state, {
              sfx: res.state.battle?.status === "won" ? "victory" : null,
              toast: res.waveTransition ? `🌊 Dalga ${res.state.battle.waveIndex + 1} Başladı!` : null,
            });
          });
      }
      break;
    }
    case "start-expedition": {
      commit(startExpedition(state), { sfx: "click", toast: "🧭 5 Odalı Zindan Keşfi başladı!" });
      break;
    }
    case "exp-branch":
    case "exp-step": {
      const res = action === "exp-branch" ? resolveExpeditionNode(state, state.expedition?.current, id)
        : resolveExpeditionNode(state, Number(id));
      if (!res) break;
      if (res.kind === "reward") {
        commit(res.state, { sfx: "coin", toast: res.toast });
      } else {
        activeModal = null; autoBattle = false;
        selectedTargetUid = res.state.battle.enemies[0]?.uid ?? null;
        commit(res.state, { sfx: "slash" });
      }
      break;
    }
    case "open-mastery":
      campaignTab = "mastery";
      activeModal = "campaign";
      commit({ ...state, battle: null }, { sfx: "click" });
      break;
    case "campaign-reward":
      questTab = "main";
      activeModal = "quests";
      commit({ ...state, battle: null }, { sfx: "click" });
      break;
    case "continue-exp": {
      campaignTab = "expedition";
      activeModal = "campaign";
      commit({ ...state, battle: null }, { sfx: "click" });
      break;
    }
    case "export-save": {
      const code = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
      navigator.clipboard?.writeText(code).then(() => showToast("💾 Kayıt kodu panoya kopyalandı!")).catch(() => showToast("Kayıt kodu oluşturuldu."));
      break;
    }
    case "upgrade-mount": {
      const next = upgradeMount(state);
      if (next) commit(next, { sfx: "victory", toast: `🐎 ${MOUNT_TIERS[next.mountLevel].name} açıldı!` });
      break;
    }
    case "create-guild": {
      const input = document.getElementById("guild-name-input");
      const next = createGuild(state, input?.value);
      if (next) commit(next, { sfx: "victory", toast: `🚩 ${next.guild.name} loncası kuruldu!` });
      else showToast("Lütfen geçerli bir lonca adı gir (400 Altın gerekli).");
      break;
    }
    case "donate-guild": {
      const res = donateGuild(state, id);
      if (res) commit(res.state, { sfx: "coin", toast: `🏅 +${res.contribGain} Lonca Katkısı kazanıldı!` });
      break;
    }
    case "upgrade-guild-skill": {
      const next = upgradeGuildSkill(state, id);
      if (next) commit(next, { sfx: "upgrade", toast: `${GUILD_SKILLS[id].name} yükseltildi!` });
      break;
    }
    case "buy-potion": {
      const next = buyPotion(state, id);
      if (next) commit(next, { sfx: "coin", toast: `${POTIONS[id].icon} ${POTIONS[id].name} satın alındı!` });
      break;
    }
    case "craft-potion": {
      const next = craftPotion(state, id);
      if (next) {
        const rec = POTION_CRAFT_RECIPES.find((x) => x.id === id);
        const item = POTIONS[rec.itemId];
        commit(next, { sfx: "forge", toast: `🧪 ${item.name} üretildi!` });
      }
      break;
    }
    case "use-potion": {
      if (qteState || battleBusy || state.battle?.activeUid !== "hero") break;
      const res = useBattlePotion(state, id);
      if (res) {
        playSfx("heal");
        const heroHud = document.querySelector('.fighter-hud[data-uid="hero"], .unit-floating-hud:not(.enemy)');
        if (heroHud) {
          const r = heroHud.getBoundingClientRect();
          spawnBattleFloat("hero", r.left + r.width * 0.5, r.top - 50, res.label, "heal");
        }
        commit(res.state);
      }
      break;
    }
    case "claim-login": {
      const next = claimLoginReward(state, Number(id));
      if (next) commit(next, { sfx: "victory", toast: `🎁 ${id}. Gün Giriş Ödülü alındı!` });
      break;
    }
    case "spin-wheel": {
      const res = spinWheel(state);
      if (res) commit(res.state, { sfx: res.picked.id === "wp6" ? "victory" : "coin", toast: `🎡 Çarktan çıktı: ${res.picked.label}!` });
      break;
    }
    case "upgrade-wings": {
      const next = upgradeWings(state);
      if (next) commit(next, { sfx: "victory", toast: `🪽 ${WING_TIERS[next.wingLevel].name} açıldı!` });
      break;
    }
    case "sylph-upgrade": {
      const next = unlockOrUpgradeSylph(state, id);
      if (next) commit(next, { sfx: "upgrade", toast: `${SYLPHS[id].icon} ${SYLPHS[id].name} güçlendi!` });
      break;
    }
    case "sylph-activate": {
      const next = activateSylph(state, id === "none" ? null : id);
      if (next) commit(next, { sfx: "click", toast: id === "none" ? "Peri dinleniyor." : `${SYLPHS[id].name} savaşa hazır!` });
      break;
    }
    case "unlock-or-upgrade-pet": {
      const next = unlockOrUpgradePet(state, id);
      if (next) commit(next, { sfx: "upgrade", toast: `${PETS[id].icon} ${PETS[id].name} güçlendi!` });
      break;
    }
    case "activate-pet": {
      const next = activatePet(state, id);
      if (next) commit(next, { sfx: "click", toast: `${PETS[id].name} aktif edildi!` });
      break;
    }
    case "roll-astral": {
      const res = rollAstral(state);
      if (res) commit(res.state, { sfx: res.picked.rarity === "legendary" ? "victory" : "forge", toast: `✨ ${res.picked.name} (${res.picked.label}) elde edildi!` });
      else showToast("✨ Daha iyi bir yıldız gerekli — altın harcanmadı.");
      break;
    }
    case "select-item":
      playSfx("click"); selectedItemId = id; render(); break;
    case "equip-loot":
    case "equip-item": {
      if (action === "equip-loot" && (state.battle?.status !== "won" || state.battle.rewards?.gear !== id)) break;
      const next = equipItem(state, id);
      if (next) commit(next, { sfx: "upgrade", toast: `${ITEMS[id].name} kuşanıldı!` });
      break;
    }
    case "open-loadouts":
      activeModal = "hero";
      heroTab = "loadouts";
      playSfx("click");
      render();
      break;
    case "loadout-apply": {
      const result = applyLoadout(state, id);
      if (result) {
        selectedItemId = result.state.gear.equipped.weapon || result.state.gear.owned[0];
        const feedback = result.missing.length ? ` · ${result.missing.length} parça eksik` : "";
        commit(result.state, { sfx: "click", toast: `${result.saved.name} dizilimi uygulandı${feedback}.` });
      }
      break;
    }
    case "equip-best": {
      const res = equipBestGear(state);
      if (res.changedCount > 0) commit(res.state, { sfx: "upgrade", toast: `⚡ ${res.changedCount} parça en iyi ekipman kuşanıldı!` });
      else showToast("Zaten en güçlü ekipmanlar kuşanılı!");
      break;
    }
    case "open-forge-item": {
      if (!isFeatureUnlocked(state, "forge")) {
        playSfx("click");
        showToast(`🔒 Demirci Seviye ${UNLOCK_LEVELS.forge} olunca açılır!`);
        break;
      }
      playSfx("click");
      if (id && state.gear.owned.includes(id)) selectedItemId = id;
      activeModal = "forge";
      render();
      break;
    }
    case "enhance-item": {
      const res = enhanceItem(state, id);
      if (res) {
        const item = ITEMS[id];
        if (res.success) {
          commit(res.state, { sfx: "upgrade", toast: `✅ ${item.name} +${res.newLvl} oldu!` });
        } else {
          commit(res.state, { sfx: "hit", toast: `❌ ${item.name} güçlendirme başarısız! Kaldı: +${res.newLvl}` });
        }
      }
      break;
    }
    case "socket-gem": {
      const next = socketOrUpgradeGem(state, id, gem);
      if (next) commit(next, { sfx: "forge", toast: `${GEMS[gem].name} işlendi!` });
      break;
    }
    case "compare-item": {
      compareItemId = id;
      activeModal = "compare";
      render();
      break;
    }
    case "salvage-item": {
      const item = ITEMS[id];
      if (isCampaignGearReward(id)) break;
      showConfirm(`${item ? item.name : id} adlı eşyayı eritmek istiyor musun? Bu işlem geri alınamaz.`, () => {
        const res = salvageItem(state, id);
        if (res) commit(res.state, { sfx: "coin", toast: `♻ Eşya eritildi: +${res.crystalGain} Kristal!` });
      });
      break;
    }
    case "recover-campaign-gear": {
      const next = recoverCampaignGear(state, id);
      if (next) commit(next, { sfx: "coin", toast: "Sefer ödülü çantana geri eklendi." });
      break;
    }
    case "transfer-enhancement": {
      const toId = selectedItemId;
      const cost = getEnhanceTransferCost(state, id, toId);
      if (!canAfford(state, cost)) break;
      showConfirm(`${ITEMS[id].name} üzerindeki +${state.gear.enhances[id]} güçlendirme ${ITEMS[toId].name} eşyasına aktarılacak. Devam edilsin mi?`, () => {
        const next = transferEnhancement(state, id, toId);
        if (next) commit(next, { sfx: "forge", toast: "Güçlendirme aktarıldı." });
      });
      break;
    }
    case "salvage-common": {
      showConfirm("Tüm eritilebilir Sıradan eşyaları eritmek istiyor musun?", () => {
        const res = salvageRarity(state, "common");
        if (res) commit(res.state, { sfx: "coin", toast: `♻ ${res.count} Sıradan eşya eritildi: +${res.crystalGain} Kristal!` });
        else showToast("Eritilebilir Sıradan eşya yok.");
      });
      break;
    }
    case "salvage-rare": {
      showConfirm("Tüm eritilebilir Nadir eşyaları eritmek istiyor musun?", () => {
        const res = salvageRarity(state, "rare");
        if (res) commit(res.state, { sfx: "coin", toast: `♻ ${res.count} Nadir eşya eritildi: +${res.crystalGain} Kristal!` });
        else showToast("Eritilebilir Nadir eşya yok.");
      });
      break;
    }
    case "lock-item": {
      const next = lockItem(state, id);
      if (next) commit(next, { sfx: "click", toast: "🔒 Eşya kilitlendi." });
      break;
    }
    case "unlock-item": {
      const next = unlockItem(state, id);
      if (next) commit(next, { sfx: "click", toast: "🔓 Eşyanın kilidi açıldı." });
      break;
    }
    case "buy-shop": {
      const next = buyShopOffer(state, id);
      if (next) commit(next, { sfx: "coin", toast: "Yeni ekipman çantana eklendi!" });
      break;
    }
    case "recruit-troop": {
      const next = recruitTroop(state);
      if (next) commit(next, { sfx: "upgrade", toast: `Yeni ${TROOPS[state.activeTroop].name} birliğe katıldı!` });
      break;
    }
    case "evolve-troop": {
      const next = evolveTroopStar(state);
      if (next) commit(next, { sfx: "victory", toast: `⭐ Birlikler ${next.troopStar} Yıldız oldu!` });
      break;
    }
    case "switch-troop": {
      const next = switchTroop(state, id);
      if (next) commit(next, { sfx: "click", toast: `Aktif birlik: ${TROOPS[id].name}` });
      break;
    }
    case "upgrade-tech": {
      const next = upgradeTech(state, id);
      if (next) commit(next, { sfx: "upgrade", toast: `${ACADEMY_TECHS[id].name} Sv.${next.academy[id]}!` });
      break;
    }
    case "claim-quest": {
      const next = claimQuest(state, id);
      if (next) commit(next, { sfx: "coin", toast: "Görev ödülü alındı!" });
      break;
    }
    case "claim-chest": {
      const next = claimDailyChest(state, id);
      if (next) commit(next, { sfx: "victory", toast: "🎁 Aktiflik Sandığı açıldı!" });
      break;
    }
    case "claim-daily-mission": {
      const next = claimDailyMission(state, id);
      if (next) commit(next, { sfx: "coin", toast: "📋 Günlük görev ödülü alındı!" });
      break;
    }
    case "add-friend": {
      const next = addFriend(state, id);
      if (next) commit(next, { sfx: "click", toast: "👥 Arkadaş eklendi!" });
      break;
    }
    case "remove-friend": {
      showConfirm("Bu arkadaşı listeden kaldırmak istiyor musun?", () => {
        commit(removeFriend(state, id), { sfx: "click", toast: "Arkadaş kaldırıldı." });
      });
      break;
    }
    case "send-mail": {
      const friend = (state.friends ?? []).find((f) => f.id === id);
      const msg = prompt(`${friend?.name || "Arkadaş"} adlı oyuncuya mesaj:`);
      if (msg && msg.trim()) {
        const next = sendMail(state, id, "Selam", msg.trim());
        if (next) commit(next, { sfx: "click", toast: "✉️ Mesaj bu kayda eklendi." });
      }
      break;
    }
    case "claim-mail-reward": {
      const next = claimMailReward(state, id);
      if (next) commit(next, { sfx: "coin", toast: "📬 Posta ödülü alındı!" });
      break;
    }
    case "upgrade-guild-buff": {
      const next = updateGuildBuff(state, id);
      if (next) commit(next, { sfx: "upgrade", toast: `🚩 Lonca buff'u yükseltildi!` });
      else showToast("Yetersiz kaynak veya maksimum seviye.");
      break;
    }
    case "claim-weekly-chest": {
      const weekly = getWeeklyActivity(state);
      if (weekly.reset) {
        showToast("Haftalık aktiflik sıfırlandı!");
        render();
        break;
      }
      const next = claimWeeklyChest(state, id);
      if (next) commit(next, { sfx: "victory", toast: "📅 Haftalık sandık açıldı!" });
      break;
    }
    case "reset-daily":
      commit(resetDailyQuests(state), { sfx: "click", toast: "Günlük görevler yenilendi!" });
      break;
    case "start-dungeon": {
      const battle = createDungeonBattle(state, id);
      if (battle) { activeModal = null; autoBattle = false; selectedTargetUid = battle.enemies[0]?.uid ?? null; commit({ ...state, battle }, { sfx: "slash" }); }
      break;
    }
    case "blitz-dungeon": {
      const res = blitzDungeon(state, id);
      if (res) commit(res.state, { sfx: "coin", toast: `⚡ Hızlı Baskın: +${n(res.reward.gold)} Altın · +${n(res.reward.daru)} Daru · +${n(res.reward.crystal)} Kristal${res.reward.xp ? ` · +${n(res.reward.xp)} XP` : ""}` });
      break;
    }
    case "auto-blitz-dungeon": {
      const res = autoBlitzDungeon(state, id);
      if (res) {
        commit(res.state, { sfx: "coin", toast: `⚡ ${res.battles} hızlı baskın: +${n(res.reward.gold)} Altın · +${n(res.reward.daru)} Daru · +${n(res.reward.crystal)} Kristal${res.reward.xp ? ` · +${n(res.reward.xp)} XP` : ""}` });
      }
      break;
    }
    case "start-labyrinth": {
      const battle = createLabyrinthBattle(state);
      if (battle) { activeModal = null; autoBattle = false; selectedTargetUid = battle.enemies[0]?.uid ?? null; commit({ ...state, battle }, { sfx: "slash" }); }
      break;
    }
    case "start-worldboss": {
      const battle = createWorldBossBattle(state);
      if (battle) { activeModal = null; autoBattle = false; selectedTargetUid = battle.enemies[0]?.uid ?? null; commit({ ...state, battle }, { sfx: "ulti" }); }
      break;
    }
    case "start-arena": {
      const battle = createArenaBattle(state, id);
      if (battle) { activeModal = null; autoBattle = false; selectedTargetUid = battle.enemies[0]?.uid ?? null; commit({ ...state, battle }, { sfx: "slash" }); }
      else showToast("🏆 Bu rakip için sıra veya güç şartı sağlanmadı. Önce daha zayıf bir rakip yen.");
      break;
    }
    case "claim-arena-milestones": {
      const next = claimArenaMilestoneRewards(state);
      if (next) commit(next, { sfx: "coin", toast: "Arena basamak ödüllerin alındı." });
      break;
    }
    case "select-target":
      playSfx("click");
      selectedTargetUid = uid;
      battleStage?.syncState(state, selectedTargetUid);
      break;
    case "boss-guard":
      if (!qteState && !battleBusy && state.battle?.activeUid === "hero") executeSkill(BOSS_GUARD, null, "none");
      break;
    case "cast-skill": {
      if (qteState || battleBusy || state.battle?.activeUid !== "hero") return;
      const skill = CLASSES[state.classId].skills.find((s) => s.id === id);
      if (!skill) return;
      if (skill.isUlti && !autoBattle) triggerQte(skill, selectedTargetUid);
      else executeSkill(skill, selectedTargetUid, "none");
      break;
    }
    case "toggle-auto": playSfx("click"); autoBattle = !autoBattle; render(); break;
    case "set-tactic-aggressive": playSfx("click"); autoTactic = "aggressive"; render(); break;
    case "set-tactic-balanced": playSfx("click"); autoTactic = "balanced"; render(); break;
    case "set-tactic-defensive": playSfx("click"); autoTactic = "defensive"; render(); break;
    case "toggle-speed": playSfx("click"); battleSpeed = battleSpeed === 1 ? 2 : 1; render(); break;
    case "toggle-skip-anim": playSfx("click"); skipAnimation = !skipAnimation; render(); break;
    case "perform-prestige":
      showConfirm("100 Prestij puanı harcayıp kalıcı bonuslarını yükseltmek ister misin?", () => {
        const next = performPrestige(state);
        if (next) commit(next, { sfx: "victory", toast: `✦ Prestij Seviyesi ${next.prestigeLevel}!` });
      });
      break;
    case "defense-toggle-troop": {
      const dt = { ...(state.defenseTeam ?? { troops: [], sylph: null, runes: [] }) };
      const idx = (dt.troops ?? []).indexOf(id);
      if (idx >= 0) dt.troops = dt.troops.filter((troop) => troop !== id);
      else if (TROOPS[id]?.unlockBarracks <= state.buildings.barracks) dt.troops = [...dt.troops, id];
      else break;
      commit(setDefenseTeam(state, dt), { sfx: "click", toast: "Savunma ekibi güncellendi." });
      break;
    }
    case "defense-toggle-sylph": {
      const dt = { ...(state.defenseTeam ?? { troops: [], sylph: null, runes: [] }) };
      dt.sylph = dt.sylph === id ? null : id;
      commit(setDefenseTeam(state, dt), { sfx: "click", toast: "Savunma ekibi güncellendi." });
      break;
    }
    case "defense-toggle-rune": {
      if (!state.runes.owned.includes(id)) break;
      const dt = { ...(state.defenseTeam ?? { troops: [], sylph: null, runes: [] }) };
      dt.runes = dt.runes.includes(id) ? dt.runes.filter((rune) => rune !== id) : [...dt.runes, id];
      commit(setDefenseTeam(state, dt), { sfx: "click", toast: "Savunma ekibi güncellendi." });
      break;
    }
    case "defense-autoset": {
      const troops = Object.values(TROOPS).filter((troop) => troop.unlockBarracks <= state.buildings.barracks).map((troop) => troop.id);
      const autoDt = { troops, sylph: state.sylphs.active, runes: state.runes.owned };
      commit(setDefenseTeam(state, autoDt), { sfx: "upgrade", toast: "Savunma ekibi otomatik ayarlandı!" });
      break;
    }
    case "defense-save": {
      const dt = state.defenseTeam ?? { troops: [], sylph: null, runes: [], power: 0 };
      commit(setDefenseTeam(state, dt), { sfx: "victory", toast: "💾 Savunma ekibi kaydedildi!" });
      activeModal = null;
      render();
      break;
    }
    case "battlehistory-clear": {
      battleHistory = [];
      showToast("📜 Savaş geçmişi temizlendi.");
      render();
      break;
    }
    case "leave-battle":
      clearTimeout(autoTimer);
      clearTimeout(aiTurnTimer);
      // Bekleyen animasyonların eski savaş state'ini geri yazmasını engelle.
      battleActionToken += 1;
      autoBattle = false;
      battleBusy = false;
      if (qteState) qteState.cancel();
      commit({ ...state, battle: null }, { sfx: "click" });
      break;
  }
});

// Subtle WebGL building aura when hovering directly over any building footprint
document.addEventListener("mouseover", (e) => {
  if (!cityStage || !state.started || state.battle || activeModal) return;
  const spot = e.target.closest(".building-hotspot");
  if (spot) {
    cityStage.setHoveredBuilding({
      nx: Number(spot.dataset.nx),
      ny: Number(spot.dataset.ny),
      nw: Number(spot.dataset.nw || 0.16),
      nh: Number(spot.dataset.nh || 0.18),
    });
  } else if (e.target.closest(".city-stage")) {
    cityStage.setHoveredBuilding(null);
  }
});

// Sync creation hero name input without overriding class pick defaults
document.addEventListener("input", (e) => {
  if (e.target.id === "hero-name-input") {
    creationName = e.target.value;
  }
  if (e.target.matches("[data-action='set-sfx-vol']")) {
    setSfxVolume(Number(e.target.value) / 100);
    updateVolumeLabel("sfx", e.target.value);
  }
  if (e.target.matches("[data-action='set-music-vol']")) {
    setMusicVolume(Number(e.target.value) / 100);
    updateVolumeLabel("music", e.target.value);
  }
});

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  // Modal focus trap: keep Tab inside the open dialog.
  if (activeModal && e.key === "Tab") {
    const layer = document.getElementById("city-modal-layer");
    const focusables = [...(layer?.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])') ?? [])];
    if (focusables.length) {
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || !layer.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    return;
  }
  if (e.target.tagName === "INPUT") return;
  if (qteState && e.code === "Space") { e.preventDefault(); qteState.confirm(); return; }
  if (state.battle && state.battle.status === "active") {
    if (["1", "2", "3", "4", "5"].includes(e.key)) {
      document.querySelectorAll(".skill-btn")[Number(e.key) - 1]?.click();
    } else if (e.key === BOSS_GUARD.hotkey) {
      document.querySelector("[data-action=boss-guard]")?.click();
    } else if (e.key.toLowerCase() === "a") {
      autoBattle = !autoBattle; render();
    } else if (e.key.toLowerCase() === "h") {
      document.querySelector('[data-action="use-potion"][data-id="hp_pot"]')?.click();
    } else if (e.key.toLowerCase() === "r") {
      document.querySelector('[data-action="use-potion"][data-id="rage_pot"]')?.click();
    }
    return;
  }
  if (!state.started) return;
  if (e.key === "Escape") {
    const cityMore = document.querySelector(".city-more[open]");
    if (cityMore) {
      cityMore.open = false;
      cityMore.querySelector("summary")?.focus();
      return;
    }
  }
  if (e.key === "Escape" && activeModal) { activeModal = null; render(); return; }
  const map = { c: "hero", i: "bag", f: "forge", b: "barracks", t: "academy", g: "farm", p: "shop", l: "guild", e: "events", k: "rank", v: "city", d: "campaign", a: "arena", q: "quests" };
  const targetModal = map[e.key.toLowerCase()];
  if (targetModal) {
    if (!isFeatureUnlocked(state, targetModal)) {
      playSfx("click");
      showToast(`🔒 Bu sistem Seviye ${UNLOCK_LEVELS[targetModal]} olunca açılır!`);
      return;
    }
    playSfx("click");
    activeModal = activeModal === targetModal ? null : targetModal;
    render();
  }
});

// Live ticker for city production & farm timers (non-destructive!)
setInterval(() => {
  if (!state.started || state.battle) return;
  const updated = refreshCalendarProgress(state);
  if (updated !== state) {
    state = updated;
    saveState(state);
    render();
  }
  const el = document.getElementById("live-prod-text");
  if (el) {
    const prod = getProduction(state);
    el.innerHTML = productionAmounts(prod);
    const collectButton = el.closest(".ref-production")?.querySelector('[data-action="collect-tax"]');
    if (collectButton) collectButton.disabled = prod.gold + prod.daru + prod.crystal <= 0;
  }
  if (activeModal === "farm") {
    const now = Date.now();
    let changedToReady = false;
    state.farmPlots.forEach((p, idx) => {
      if (!p) return;
      const timerEl = document.querySelector(`[data-plot-timer="${idx}"]`);
      if (!timerEl) return;
      const rem = Math.max(0, Math.ceil((p.readyAt - now) / 1000));
      if (rem === 0 && timerEl.textContent.includes("kaldı")) changedToReady = true;
      timerEl.textContent = rem === 0 ? "✅ Hasada Hazır!" : `⏳ ${rem} sn kaldı`;
    });
    if (changedToReady) render();
  }
}, 1000);

document.addEventListener("submit", (e) => {
  if (e.target.matches("form[data-loadout-id]")) {
    e.preventDefault();
    const id = e.target.dataset.loadoutId;
    const next = saveLoadout(state, id, e.target.elements.loadoutName.value);
    if (next) commit(next, { sfx: "click", toast: `${next.loadouts[id].name} dizilimi kaydedildi.` });
    return;
  }
  if (e.target.id === "rename-form") {
    e.preventDefault();
    const name = e.target.elements.heroName.value.trim();
    if (!name) return;
    activeModal = null;
    commit({ ...state, heroName: name }, { sfx: "click" });
    return;
  }
  if (e.target.id === "login-form") {
    e.preventDefault();
    const name = document.getElementById("login-name-input")?.value?.trim();
    if (!name) return;
    setProfileName(name);
    playSfx("click");
    creationName = name;
    if (state.started) { currentScreenMode = "city"; render(); }
    else { currentScreenMode = "creation"; render(); }
    return;
  }
  if (e.target.id !== "chat-form") return;
  e.preventDefault();
  const input = document.getElementById("chat-input");
  const msg = input?.value?.trim();
  if (!msg) return;
  pushChat("world", state.heroName, msg);
  playSfx("click");
  if (input) input.value = "";
  render();
  const body = document.getElementById("chat-body");
  if (body) body.scrollTop = body.scrollHeight;
});

setInterval(() => {
  if (!state.started || state.battle) return;
  const pick = CHAT_NPC_LINES[Math.floor(Math.random() * CHAT_NPC_LINES.length)];
  pushChat(pick.ch, pick.sender, pick.text);
  const body = document.getElementById("chat-body");
  if (body && chatOpen) {
    body.innerHTML = chatMessages.slice(-8).map((m) => `<div class="chat-line ${m.ch === "sys" ? "sys" : ""}"><b>[${esc(m.sender)}]</b> ${esc(m.text)}</div>`).join("");
    body.scrollTop = body.scrollHeight;
  }
}, 28000);

render();
