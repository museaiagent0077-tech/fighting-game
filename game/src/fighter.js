// fighter.js — one fighter: body, state machine and the move list.
// Moves differ in reach, damage, startup and recovery, so the match-up is
// about reading distance: the knight out-ranges, the rogue out-speeds.

// Each move: damage, reach (px from the fighter's front), startup frames,
// active frames, recovery frames, knockback, and how high the hitbox sits.
export const MOVES = {
  jab:    { damage: 5,  reach: 62,  startup: 5,  active: 3,  recovery: 9,  knockback: 60,  height: 0.52, label: 'Jab' },
  heavy:  { damage: 11, reach: 78,  startup: 12, active: 4,  recovery: 18, knockback: 150, height: 0.52, label: 'Heavy' },
  kick:   { damage: 8,  reach: 108, startup: 9,  active: 4,  recovery: 14, knockback: 110, height: 0.45, label: 'Kick' },
  sweep:  { damage: 7,  reach: 96,  startup: 11, active: 4,  recovery: 20, knockback: 90,  height: 0.82, label: 'Sweep', low: true, knockdown: true },
  jumpAtk:{ damage: 9,  reach: 84,  startup: 4,  active: 6,  recovery: 10, knockback: 130, height: 0.55, label: 'Jump attack' },
};

export const GRAVITY = 0.9;
export const FLOOR_Y = 620; // ground line in canvas pixels

// Fighter archetypes: same engine, different silhouette, colour, speed and reach.
export const ARCHETYPES = {
  emberKnight: {
    name: 'KAEL',
    title: 'the Ember Knight',
    color: '#e8542f', trim: '#ffb347', dark: '#7a2410',
    height: 168, width: 54, walkSpeed: 3.4, jumpSpeed: 15.5,
    reachScale: 1.15, damageScale: 1.15, speedScale: 0.9,
    blurb: 'Slow, heavy, long reach. His greatsword-arm punishes whiffs.',
  },
  stormRogue: {
    name: 'NYX',
    title: 'the Storm Rogue',
    color: '#2fd6c8', trim: '#b06df0', dark: '#0d4a52',
    height: 142, width: 46, walkSpeed: 4.6, jumpSpeed: 17.5,
    reachScale: 0.9, damageScale: 0.9, speedScale: 1.15,
    blurb: 'Fast, nimble, short reach. She wins up close and never stands still.',
  },
};

export class Fighter {
  constructor(archetype, x, facing) {
    this.type = archetype;
    this.name = archetype.name;
    this.x = x;
    this.y = FLOOR_Y; // feet position
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.health = 100;
    this.state = 'idle'; // idle | walk | jump | attack | block | hit | down | ko
    this.stateFrames = 0;
    this.currentMove = null;
    this.moveFrame = 0;
    this.moveHitDone = false;
    this.blocking = false;
    this.roundsWon = 0;
    this.flashFrames = 0; // white flash right after being hit
    this.walkCycle = 0;
  }

  get width() { return this.type.width; }
  get height() { return this.type.height; }
  get airborne() { return this.y < FLOOR_Y; }
  get busy() { return this.state === 'attack' || this.state === 'hit' || this.state === 'down' || this.state === 'ko'; }

  frontX() { return this.x + this.facing * (this.width / 2); }

  // Body box used for hit tests: [left, top, right, bottom] in canvas space.
  bodyBox() {
    return {
      left: this.x - this.width / 2,
      right: this.x + this.width / 2,
      top: this.y - this.height,
      bottom: this.y,
    };
  }

  startMove(moveName) {
    const base = MOVES[moveName];
    if (!base || this.busy || this.state === 'block') return false;
    // A sweep only works on the ground; an air attack replaces the ground one.
    if (moveName === 'sweep' && this.airborne) return false;
    const name = this.airborne && moveName !== 'sweep' ? 'jumpAtk' : moveName;
    this.currentMove = MOVES[name];
    this.currentMoveName = name;
    this.moveFrame = 0;
    this.moveHitDone = false;
    this.state = 'attack';
    this.stateFrames = 0;
    return true;
  }

  startBlock() {
    if (this.busy || this.airborne) return;
    this.state = 'block';
    this.blocking = true;
    this.stateFrames = 0;
  }

  stopBlock() {
    if (this.state === 'block') { this.state = 'idle'; this.blocking = false; }
  }

  takeHit(move, fromX) {
    if (this.state === 'ko') return { damage: 0, blocked: false };
    // Blocking only works facing the attacker: attacker on the left means facing -1.
    const blocked = this.state === 'block' && this.facing === (fromX < this.x ? -1 : 1);
    const dmg = blocked ? Math.ceil(move.damage * 0.2) : move.damage;
    this.health = Math.max(0, this.health - dmg);
    this.flashFrames = blocked ? 3 : 6;
    if (this.health <= 0) {
      this.state = 'ko';
      this.stateFrames = 0;
      this.vy = -9;
      this.vx = (this.x < fromX ? -1 : 1) * 4;
    } else if (move.knockdown && !blocked) {
      this.state = 'down';
      this.stateFrames = 0;
      this.vx = (this.x < fromX ? -1 : 1) * 5;
    } else {
      this.state = 'hit';
      this.stateFrames = 0;
      this.vx = (this.x < fromX ? -1 : 1) * (move.knockback / 40);
    }
    return { damage: dmg, blocked };
  }

  // Advance one 60fps frame: movement, gravity, state timers, move phases.
  update(moveInput, jumpPressed) {
    this.stateFrames++;
    if (this.flashFrames > 0) this.flashFrames--;

    if (this.state === 'ko') {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= FLOOR_Y) { this.y = FLOOR_Y; this.vy = 0; }
      this.x += this.vx;
      this.vx *= 0.9;
      return;
    }
    if (this.state === 'down') {
      // Get up after the knockdown, briefly vulnerable.
      if (this.stateFrames > 34) { this.state = 'idle'; this.stateFrames = 0; }
      this.x += this.vx;
      this.vx *= 0.86;
      return;
    }
    if (this.state === 'hit') {
      this.x += this.vx;
      this.vx *= 0.8;
      if (this.stateFrames > 11) { this.state = 'idle'; this.stateFrames = 0; }
      return;
    }
    if (this.state === 'attack') {
      this.moveFrame++;
      const m = this.currentMove;
      const total = Math.round((m.startup + m.active + m.recovery) * this.type.speedScale);
      // Small forward drift on heavy attacks, none while airborne.
      if (!this.airborne && (this.currentMoveName === 'heavy' || this.currentMoveName === 'kick')) {
        this.x += this.facing * 0.8;
      }
      if (this.moveFrame >= total) {
        this.state = 'idle';
        this.stateFrames = 0;
        this.currentMove = null;
      }
      this.applyGravity();
      return;
    }

    // Free states: idle, walk, jump, block.
    if (this.state === 'block') {
      if (!this.blocking) { this.state = 'idle'; }
      this.applyGravity();
      return;
    }
    const speed = this.type.walkSpeed;
    if (moveInput !== 0) {
      this.x += moveInput * speed;
      this.state = this.airborne ? 'jump' : 'walk';
      this.walkCycle += Math.abs(moveInput);
    } else if (!this.airborne) {
      this.state = 'idle';
    }
    if (jumpPressed && !this.airborne) {
      this.vy = -this.type.jumpSpeed;
      this.state = 'jump';
    }
    this.applyGravity();
  }

  applyGravity() {
    this.vy += GRAVITY;
    this.y += this.vy;
    if (this.y >= FLOOR_Y) { this.y = FLOOR_Y; this.vy = 0; if (this.state === 'jump') this.state = 'idle'; }
  }

  clampToArena(minX, maxX) {
    this.x = Math.max(minX + this.width / 2, Math.min(maxX - this.width / 2, this.x));
  }

  // Current attack hitbox, or null when the move is not in its active frames.
  activeHitbox() {
    if (this.state !== 'attack' || !this.currentMove) return null;
    const m = this.currentMove;
    const scale = this.type.speedScale;
    const start = Math.round(m.startup * scale);
    const end = Math.round((m.startup + m.active) * scale);
    if (this.moveFrame < start || this.moveFrame >= end) return null;
    const reach = m.reach * this.type.reachScale;
    const front = this.frontX();
    const top = this.y - this.height * (1 - m.height + 0.28);
    return {
      left: this.facing === 1 ? front : front - reach,
      right: this.facing === 1 ? front + reach : front,
      top,
      bottom: top + 46,
      move: m,
      name: this.currentMoveName,
    };
  }

  reset(x, facing) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = 100;
    this.state = 'idle';
    this.stateFrames = 0;
    this.currentMove = null;
    this.blocking = false;
    this.flashFrames = 0;
  }
}
