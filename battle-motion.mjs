// Pure combat presentation math, independent of RPG balance and rendering libraries.
export function approachPoint(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  const reach = Math.max(22, ((from.height || 100) + (to.height || 100)) * .19);
  if (distance <= reach) return { x: from.x, y: from.y };
  const t = (distance - reach) / distance;
  return { x: from.x + dx * t, y: from.y + dy * t };
}
export function attackKind(key, hit, classId, troopId) {
  if (key === "dot") return "dot";
  if (!hit) return "support";
  if (key === "counter") return "melee";
  if (key === "sylph" || hit.bossMove) return "magic";
  if (key === "front") return troopId === "ranger" ? "arrow" : troopId === "priest" ? "magic" : "melee";
  if (key.startsWith("enemy:")) return "melee";
  if (hit.vfx?.includes("arrow")) return "arrow";
  if (hit.vfx?.includes("lightning") || hit.vfx?.includes("aoe") || hit.isUlti) return "magic";
  return classId === "knight" && hit.vfx === "slash" ? "melee" : "magic";
}
export function combatTiming(kind, reduced = false) {
  if (reduced) return { approach: 0, release: .02, flight: .05, impact: .07, recover: 0, total: .37 };
  if (kind === "melee") return { approach: .28, release: 0, flight: 0, impact: .43, recover: .28, total: .86 };
  if (kind === "arrow") return { approach: 0, release: .18, flight: .22, impact: .40, recover: 0, total: .73 };
  if (kind === "dot") return { approach: 0, release: 0, flight: 0, impact: .08, recover: 0, total: .38 };
  return { approach: 0, release: 0, flight: 0, impact: .25, recover: 0, total: .59 };
}
export function newlyDefeated(before, after, uid) {
  if (!before || !after) return false;
  if (uid === "hero") return before.heroHp > 0 && after.heroHp <= 0;
  if (uid === "front") return before.frontHp > 0 && after.frontHp <= 0;
  const old = before.enemies?.find(e => e.uid === uid);
  if (!old || old.hp <= 0) return false;
  if (before.waveIndex !== after.waveIndex) return true;
  const next = after.enemies?.find(e => e.uid === uid);
  return Boolean(next && next.hp <= 0);
}
