// combat.js — hit resolution: attack hitboxes vs body boxes, blocking,
// damage, knockback and the hitstop freeze that makes hits land.

export function boxesOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

// Try to land fighter `attacker`'s active hitbox on `defender`.
// Returns { damage, blocked, moveName } on a hit, or null.
// A move hits once per swing (moveHitDone), and only while its active frames run.
export function resolveAttack(attacker, defender, onHit) {
  const box = attacker.activeHitbox();
  if (!box || attacker.moveHitDone) return null;
  if (!boxesOverlap(box, defender.bodyBox())) return null;
  attacker.moveHitDone = true;
  const result = defender.takeHit(box.move, attacker.x);
  const hit = { damage: result.damage, blocked: result.blocked, moveName: box.name, x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
  if (onHit) onHit(hit, attacker, defender);
  return hit;
}

// Keep the fighters from walking through each other: push them apart.
export function separateFighters(a, b) {
  const overlap = (a.width + b.width) / 2 - Math.abs(a.x - b.x);
  if (overlap > 0 && a.y > 620 - 200 && b.y > 620 - 200) {
    const push = overlap / 2;
    if (a.x < b.x) { a.x -= push; b.x += push; } else { a.x += push; b.x -= push; }
  }
}

// Face each other when both are free — the classic fighting-game rule.
export function faceEachOther(a, b) {
  if (a.busy || b.busy) return;
  a.facing = a.x < b.x ? 1 : -1;
  b.facing = b.x < a.x ? 1 : -1;
}
