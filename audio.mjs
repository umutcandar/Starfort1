// Web Audio API Lookahead Fantasy BGM Sequencer + Master Compressor + Procedural SFX

let ctx = null;
let masterBus = null;
let delayBus = null;
let sfxMuted = false;
let musicMuted = false;
let sfxVolume = 1;
let musicVolume = 1;
let currentTheme = "none";
let schedulerTimer = null;
let nextNoteTime = 0;
let bgmStep = 0;
let audioUnlocked = false;

// Kullanıcı ses ayarları — eski "efsane-*" anahtarlarından "starfort-*" adına taşı
function readPref(newKey, legacyKey, fallback) {
  try {
    let v = localStorage.getItem(newKey);
    if (v === null) {
      const legacy = localStorage.getItem(legacyKey);
      if (legacy !== null) { localStorage.setItem(newKey, legacy); localStorage.removeItem(legacyKey); v = legacy; }
    }
    return v ?? fallback;
  } catch { return fallback; }
}

try {
  sfxMuted = readPref("starfort-muted", "efsane-muted", "0") === "1";
  musicMuted = readPref("starfort-bgm-muted", "efsane-bgm-muted", "0") === "1";
  sfxVolume = parseFloat(readPref("starfort-sfx-vol", "efsane-sfx-vol", "1")) || 1;
  musicVolume = parseFloat(readPref("starfort-music-vol", "efsane-music-vol", "1")) || 1;
} catch {}

// Only create the AudioContext inside a user gesture. Callers that run before
// the first tap/keypress get `null` and stay silent instead of tripping the
// browser autoplay warning.
function ensureCtx(allowCreate = false) {
  if (!ctx && !allowCreate) return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    audioUnlocked = true;

    // Master dynamics compressor prevents clipping during Ulti / multi-hit bursts
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 6;
    comp.attack.value = 0.004;
    comp.release.value = 0.16;

    const gain = ctx.createGain();
    gain.gain.value = 0.85;
    comp.connect(gain);
    gain.connect(ctx.destination);
    masterBus = comp;

    // Gentle cathedral stereo/mono feedback delay for harp & magic tails
    const delay = ctx.createDelay(0.5);
    delay.delayTime.value = 0.24;
    const fb = ctx.createGain();
    fb.gain.value = 0.22;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2100;
    delay.connect(lp);
    lp.connect(fb);
    fb.connect(delay);
    lp.connect(wet);
    wet.connect(masterBus);
    delayBus = delay;
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

export function isMuted() { return sfxMuted; }
export function isMusicMuted() { return musicMuted; }

export function toggleMute() {
  sfxMuted = !sfxMuted;
  try { localStorage.setItem("starfort-muted", sfxMuted ? "1" : "0"); } catch {}
  if (!sfxMuted) playSfx("click");
  return sfxMuted;
}

export function toggleMusic() {
  musicMuted = !musicMuted;
  try { localStorage.setItem("starfort-bgm-muted", musicMuted ? "1" : "0"); } catch {}
  if (musicMuted) stopBgmLoop();
  else if (currentTheme !== "none") startBgmLoop();
  return musicMuted;
}

export function getSfxVolume() { return sfxVolume; }
export function getMusicVolume() { return musicVolume; }

export function setSfxVolume(v) {
  sfxVolume = Math.max(0, Math.min(1, v));
  try { localStorage.setItem("starfort-sfx-vol", String(sfxVolume)); } catch {}
  applyVolumes();
  return sfxVolume;
}

export function setMusicVolume(v) {
  musicVolume = Math.max(0, Math.min(1, v));
  try { localStorage.setItem("starfort-music-vol", String(musicVolume)); } catch {}
  applyVolumes();
  return musicVolume;
}

function applyVolumes() {
  if (masterBus && masterBus.context) {
    // masterBus is a DynamicsCompressor, its gain is not directly settable.
    // We apply volume via a gain node if available, else via sfx/music gain multipliers.
  }
}

// SFX and music gain multipliers are applied per-call in playSfx and scheduleStep.

function toneAt(c, time, { type = "sine", freq = 440, endFreq = null, dur = 0.12, gain = 0.14, wet = false, filterFreq = null, vol = 1 } = {}) {
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, time);
  if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), time + dur);
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(gain * vol, time + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  if (filterFreq) {
    const flt = c.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(filterFreq, time);
    osc.connect(flt);
    flt.connect(g);
  } else {
    osc.connect(g);
  }

  const dest = masterBus || c.destination;
  g.connect(dest);
  if (wet && delayBus) g.connect(delayBus);
  osc.start(time);
  osc.stop(time + dur + 0.04);
}

function tone(c, opts) {
  toneAt(c, c.currentTime + (opts.delay ?? 0), { ...opts, vol: opts.vol ?? sfxVolume });
}

function noiseAt(c, time, { dur = 0.12, gain = 0.12, filterFreq = 1200, filterType = "bandpass", vol = 1 } = {}) {
  const bufferSize = Math.max(1, Math.floor(c.sampleRate * dur));
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterFreq, time);
  const g = c.createGain();
  g.gain.setValueAtTime(gain * vol, time);
  g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(masterBus || c.destination);
  src.start(time);
  src.stop(time + dur + 0.02);
}

function noise(c, opts) {
  noiseAt(c, c.currentTime + (opts.delay ?? 0), { ...opts, vol: opts.vol ?? sfxVolume });
}

// D Dorian medieval harp (city) vs D minor epic war-ostinato (battle)
const CITY_NOTES = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 261.63, 329.63, 392.0, 440.0];
const CITY_BASS = [146.83, 146.83, 130.81, 130.81, 110.0, 110.0, 130.81, 146.83];

const BATTLE_LEAD = [293.66, 293.66, 349.23, 329.63, 293.66, 261.63, 293.66, 440.0, 392.0, 349.23, 329.63, 293.66, 261.63, 329.63, 349.23, 329.63];
const BATTLE_BASS = [146.83, 146.83, 116.54, 116.54, 130.81, 130.81, 110.0, 110.0];

function scheduleStep(c, time) {
  const mv = musicVolume;
  if (currentTheme === "city") {
    const note = CITY_NOTES[bgmStep % CITY_NOTES.length];
    toneAt(c, time, { type: "triangle", freq: note, dur: 0.62, gain: 0.032, wet: true, filterFreq: 2400, vol: mv });
    if (bgmStep % 2 === 0) {
      const bass = CITY_BASS[Math.floor(bgmStep / 2) % CITY_BASS.length];
      toneAt(c, time, { type: "sine", freq: bass, dur: 1.1, gain: 0.03, vol: mv });
    }
    if (bgmStep % 4 === 0) {
      toneAt(c, time, { type: "sine", freq: note * 1.5, dur: 0.85, gain: 0.012, wet: true, vol: mv });
    }
  } else if (currentTheme === "battle") {
    const lead = BATTLE_LEAD[bgmStep % BATTLE_LEAD.length];
    toneAt(c, time, { type: "sawtooth", freq: lead, dur: 0.21, gain: 0.024, filterFreq: 1850, wet: true, vol: mv });
    if (bgmStep % 2 === 0) {
      const bass = BATTLE_BASS[Math.floor(bgmStep / 2) % BATTLE_BASS.length];
      toneAt(c, time, { type: "triangle", freq: bass, dur: 0.36, gain: 0.044, vol: mv });
      toneAt(c, time, { type: "sine", freq: 118, endFreq: 40, dur: 0.15, gain: 0.06, vol: mv });
    } else if (bgmStep % 4 === 3) {
      noiseAt(c, time, { dur: 0.07, gain: 0.028, filterFreq: 1700, vol: mv });
    }
  }
  bgmStep += 1;
}

function lookaheadTick() {
  if (musicMuted || currentTheme === "none" || document.hidden) return;
  const c = ensureCtx();
  if (!c || c.state !== "running") return;

  const stepSec = currentTheme === "battle" ? 0.255 : 0.51;
  if (nextNoteTime < c.currentTime) nextNoteTime = c.currentTime + 0.04;
  while (nextNoteTime < c.currentTime + 0.18) {
    scheduleStep(c, nextNoteTime);
    nextNoteTime += stepSec;
  }
}

function stopBgmLoop() {
  if (schedulerTimer) { clearInterval(schedulerTimer); schedulerTimer = null; }
}

function startBgmLoop() {
  stopBgmLoop();
  if (musicMuted || currentTheme === "none") return;
  const c = ensureCtx();
  if (!c) return; // theme is remembered; the loop starts once unlockAudio() runs
  nextNoteTime = c.currentTime + 0.05;
  schedulerTimer = setInterval(lookaheadTick, 80);
}

export function setMusicTheme(theme) {
  if (theme === currentTheme && schedulerTimer) return;
  currentTheme = theme;
  bgmStep = 0;
  if (theme === "none" || musicMuted) stopBgmLoop();
  else startBgmLoop();
}

export function unlockAudio() {
  const c = ensureCtx(true);
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  if (!musicMuted && currentTheme !== "none" && !schedulerTimer) startBgmLoop();
}

// Some entry points call setMusicTheme() on boot. Arm a one-shot gesture
// listener so the remembered theme still starts on the very first interaction.
if (typeof window !== "undefined") {
  const unlockEvents = ["pointerdown", "keydown", "touchstart"];
  const onFirstGesture = () => {
    unlockAudio();
    unlockEvents.forEach((ev) => window.removeEventListener(ev, onFirstGesture, true));
  };
  unlockEvents.forEach((ev) => window.addEventListener(ev, onFirstGesture, { once: true, passive: true, capture: true }));
}

export function isAudioUnlocked() { return audioUnlocked; }

export function playSfx(name) {
  if (sfxMuted) return;
  const c = ensureCtx();
  if (!c) return;
  switch (name) {
    case "click":
      tone(c, { type: "triangle", freq: 540, endFreq: 380, dur: 0.05, gain: 0.08 });
      break;
    case "coin":
      tone(c, { type: "sine", freq: 987, endFreq: 1318, dur: 0.1, gain: 0.11, wet: true });
      tone(c, { type: "sine", freq: 1318, endFreq: 1760, dur: 0.16, gain: 0.11, delay: 0.07, wet: true });
      break;
    case "upgrade":
      noise(c, { dur: 0.07, gain: 0.1, filterFreq: 2400 });
      tone(c, { type: "triangle", freq: 440, endFreq: 880, dur: 0.14, gain: 0.12, wet: true });
      tone(c, { type: "sine", freq: 659, endFreq: 1318, dur: 0.22, gain: 0.12, delay: 0.09, wet: true });
      break;
    case "forge":
      noise(c, { dur: 0.09, gain: 0.15, filterFreq: 3200, filterType: "highpass" });
      tone(c, { type: "square", freq: 620, endFreq: 220, dur: 0.12, gain: 0.09, filterFreq: 2200 });
      tone(c, { type: "sine", freq: 1046, endFreq: 1568, dur: 0.24, gain: 0.11, delay: 0.1, wet: true });
      break;
    case "bossHorn":
      tone(c, { type: "sawtooth", freq: 110, endFreq: 98, dur: 0.75, gain: 0.14, filterFreq: 800, wet: true });
      tone(c, { type: "triangle", freq: 164.8, endFreq: 146.8, dur: 0.75, gain: 0.12, delay: 0.05, wet: true });
      break;
    case "slash":
      noise(c, { dur: 0.13, gain: 0.17, filterFreq: 1800 });
      tone(c, { type: "sawtooth", freq: 340, endFreq: 95, dur: 0.14, gain: 0.11, filterFreq: 1900 });
      break;
    case "magic":
      tone(c, { type: "sine", freq: 520, endFreq: 1240, dur: 0.22, gain: 0.11, wet: true });
      tone(c, { type: "triangle", freq: 780, endFreq: 340, dur: 0.24, gain: 0.09, delay: 0.06, wet: true });
      noise(c, { dur: 0.18, gain: 0.08, filterFreq: 2800, delay: 0.05 });
      break;
    case "arrow":
      tone(c, { type: "triangle", freq: 760, endFreq: 240, dur: 0.11, gain: 0.11 });
      noise(c, { dur: 0.08, gain: 0.12, filterFreq: 3400, delay: 0.04 });
      break;
    case "hit":
      noise(c, { dur: 0.09, gain: 0.16, filterFreq: 550, filterType: "lowpass" });
      tone(c, { type: "square", freq: 150, endFreq: 55, dur: 0.11, gain: 0.12, filterFreq: 900 });
      break;
    case "crit":
      noise(c, { dur: 0.16, gain: 0.22, filterFreq: 1200 });
      tone(c, { type: "sawtooth", freq: 240, endFreq: 60, dur: 0.2, gain: 0.15, filterFreq: 1400 });
      tone(c, { type: "triangle", freq: 880, endFreq: 1320, dur: 0.18, gain: 0.12, delay: 0.04, wet: true });
      break;
    case "block":
      tone(c, { type: "square", freq: 310, endFreq: 190, dur: 0.14, gain: 0.1, filterFreq: 1400 });
      tone(c, { type: "triangle", freq: 720, endFreq: 620, dur: 0.18, gain: 0.08, wet: true });
      break;
    case "burn":
    case "poison":
      noise(c, { dur: 0.16, gain: 0.09, filterFreq: name === "burn" ? 900 : 2400 });
      tone(c, { type: "sine", freq: name === "burn" ? 180 : 420, endFreq: 110, dur: 0.18, gain: 0.07 });
      break;
    case "heal":
      tone(c, { type: "sine", freq: 523, endFreq: 659, dur: 0.16, gain: 0.1, wet: true });
      tone(c, { type: "sine", freq: 659, endFreq: 784, dur: 0.2, gain: 0.1, delay: 0.08, wet: true });
      tone(c, { type: "sine", freq: 784, endFreq: 1046, dur: 0.26, gain: 0.1, delay: 0.16, wet: true });
      break;
    case "qtePerfect":
      tone(c, { type: "sine", freq: 880, endFreq: 1320, dur: 0.1, gain: 0.14, wet: true });
      tone(c, { type: "sine", freq: 1320, endFreq: 1760, dur: 0.18, gain: 0.14, delay: 0.06, wet: true });
      break;
    case "qteGood":
      tone(c, { type: "triangle", freq: 660, endFreq: 880, dur: 0.12, gain: 0.11 });
      break;
    case "ulti":
      noise(c, { dur: 0.35, gain: 0.22, filterFreq: 900, filterType: "lowpass" });
      tone(c, { type: "sawtooth", freq: 140, endFreq: 420, dur: 0.25, gain: 0.14, filterFreq: 1600, wet: true });
      tone(c, { type: "sawtooth", freq: 420, endFreq: 75, dur: 0.35, gain: 0.16, delay: 0.2, filterFreq: 1200, wet: true });
      tone(c, { type: "triangle", freq: 880, endFreq: 1760, dur: 0.28, gain: 0.1, delay: 0.18, wet: true });
      break;
    case "levelUp":
      [440, 554.37, 659.25, 880].forEach((freq, i) => {
        tone(c, { type: "triangle", freq, dur: 0.26, gain: 0.12, delay: i * 0.08, wet: true });
      });
      break;
    case "victory":
      [523, 659, 784, 1046].forEach((freq, i) => {
        tone(c, { type: "triangle", freq, dur: 0.24, gain: 0.13, delay: i * 0.1, wet: true });
      });
      break;
    case "defeat":
      [392, 349, 311, 261].forEach((freq, i) => {
        tone(c, { type: "sawtooth", freq, dur: 0.26, gain: 0.09, delay: i * 0.13, filterFreq: 1200 });
      });
      break;
  }
}
