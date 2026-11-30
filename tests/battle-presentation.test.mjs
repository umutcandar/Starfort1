import test from "node:test";
import assert from "node:assert/strict";
import { battleMetrics, fighterHeight } from "../battle-layout.mjs";
import { skillIcon } from "../battle-icons.mjs";
import { CLASSES } from "../data.mjs";

test("battle formation fits typical landscape and portrait viewports", () => {
  for (const [w,h] of [[1536,864],[1280,720],[844,390],[667,375],[390,844]]) {
    const m = battleMetrics(w,h);
    const height = fighterHeight(w,h,m.fieldH);
    assert.ok(m.groundY > m.backY);
    assert.ok(m.groundY + 10 < h - m.botSafe);
    assert.ok(m.backY-height >= m.topSafe-1);
    assert.ok(height <= 310);
  }
});
test("all 15 class skills have distinct non-emoji icons", () => {
  const icons = Object.values(CLASSES).flatMap(c=>c.skills.map(s=>skillIcon(s.id)));
  assert.equal(icons.length,15);
  assert.equal(new Set(icons).size,15);
  for (const icon of icons) assert.match(icon,/^<svg .*<\/svg>$/);
});
