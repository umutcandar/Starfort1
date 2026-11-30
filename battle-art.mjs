// STARFORT faction palettes and region-specific ambience. Existing art is reused;
// a palette is not a new model. Only the renderer consumes these profiles.
const REGIONS = {
  d1: { light: 0x7999b0, ambient: "mist", color: 0xb4c9d5, drift: .009, density: .30 },
  d2: { light: 0x72947b, ambient: "pollen", color: 0xc1cba0, drift: .018, density: .52 },
  d3: { light: 0x9386b7, ambient: "dust", color: 0xa9a0d5, drift: .008, density: .38 },
  d4: { light: 0xc08b67, ambient: "embers", color: 0xe6aa67, drift: .035, density: .72 },
  d5: { light: 0x777fac, ambient: "dust", color: 0xa8addb, drift: .012, density: .38 },
  d6: { light: 0xb9a17c, ambient: "embers", color: 0xe5c18e, drift: .023, density: .46 },
};
const MODES = {
  labyrinth: REGIONS.d3, expedition: REGIONS.d2, arena: REGIONS.d6,
  guildwar: REGIONS.d4, mine: REGIONS.d1, worldboss: REGIONS.d4, season: REGIONS.d5,
};
export function arenaProfile(b) {
  return REGIONS[b?.dungeonId] || MODES[b?.mode] || REGIONS.d1;
}
const ELEMENT = { water:0xa8bacd, wind:0xb9c4a0, ice:0xa5c9df, fire:0xd1a38a, dark:0xa69bb5, light:0xe1cba3 };
const BOSS = {
  basalt:{ tint:0x8f9ba4, width:1.10, height:1.10, stance:"heavy" },
  bell:{ tint:0xb3a8d2, width:1.0, height:1.08, stance:"heavy" },
  ember:{ tint:0xe3ac86, width:1.04, height:1.06, stance:"heavy" },
  eclipse:{ tint:0x9c9bc1, width:.94, height:1.10, stance:"heavy" },
  throne:{ tint:0xe3cca2, width:1.08, height:1.12, stance:"heavy" },
};
export function enemyArt(e,b) {
  const source=e.sprite;
  const region=arenaProfile(b);
  if (e.isBoss && BOSS[e.mechanic]) return {source,...BOSS[e.mechanic]};
  const guard=source?.endsWith("sprite-guard.webp");
  const creature=source?.endsWith("sprite-reedcreature.webp");
  // The friendly guard and hostile scout must not share the same palette.
  return {source, tint:ELEMENT[e.element] || (guard ? 0xb8a19a : creature ? 0xb8c9a4 : region.light),
    width:guard?1.05:1, height:creature?.89:1, stance:creature?"agile":guard?"guard":"normal"};
}
export function mixTint(a,b,amount=.45) {
  const channel=shift=>Math.round(((a>>shift)&255)*(1-amount)+((b>>shift)&255)*amount);
  return (channel(16)<<16)|(channel(8)<<8)|channel(0);
}
export const HERO_ASSETS = {
  knight: { model:"./assets/models/sarvenik.glb", ready:true, sprite:"./assets/hero-knight.jpg" },
  mage: { model:"./assets/models/liy ersa.glb".replace(" ",""), ready:false, sprite:"./assets/hero-mage.jpg" },
  archer: { model:"./assets/models/nemikay.glb", ready:false, sprite:"./assets/hero-archer.jpg" },
};
