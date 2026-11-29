// game.js — the match loop: scenes, rounds, timer, hitstop and input wiring.
// Scenes: title -> fight -> (round banner) -> fight ... -> match end.
// URL hook for screenshots (still the game's own code rendering):
//   ?scene=title  the title screen
//   ?scene=fight  a mid-fight pose, one heavy punch landing with a spark
//   ?scene=ko     the KO moment: one fighter down, K.O. banner, winner standing

import { KeyboardInput } from './input.js';
import { Fighter, ARCHETYPES, FLOOR_Y } from './fighter.js';
import { resolveAttack, separateFighters, faceEachOther } from './combat.js';
import { Effects, SoundBank } from './effects.js';
import {
  CANVAS_W, CANVAS_H, drawStage, drawFighter, drawHUD, drawParticles,
  drawCenterBanner, drawTitle, drawWinner,
} from './render.js';

const ROUND_TIME = 60;
const ARENA_MIN_X = 60;
const ARENA_MAX_X = CANVAS_W - 60;
const ATTACKS = ['jab', 'heavy', 'kick', 'sweep'];
const HITSTOP = { jab: 4, heavy: 8, kick: 6, sweep: 7, jumpAtk: 7 };

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new KeyboardInput();
    this.effects = new Effects();
    this.sounds = new SoundBank();
    this.scene = 'title';
    this.p1 = new Fighter(ARCHETYPES.emberKnight, 440, 1);
    this.p2 = new Fighter(ARCHETYPES.stormRogue, 840, -1);
    this.roundNumber = 1;
    this.timeLeft = ROUND_TIME;
    this.frame = 0;
    this.hitstopFrames = 0;
    this.banner = null; // { text, sub, color, framesLeft }
    this.roundEndTimer = 0; // counts down after a KO / timeout before the next round
    this.roundWinner = null;
    this.poseFrozen = false; // screenshot poses do not advance

    canvas.addEventListener('mousedown', () => this.confirm());
    window.addEventListener('keydown', () => this.sounds.ensure());
    this.applySceneParam();
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  // ---- scene / round flow ----

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.roundNumber = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(440, 1);
    this.p2.reset(840, -1);
    this.timeLeft = ROUND_TIME;
    this.scene = 'fight';
    this.banner = { text: 'ROUND ' + this.roundNumber, sub: 'FIGHT!', color: '#ffd23f', framesLeft: 70 };
    this.roundEndTimer = 0;
    this.roundWinner = null;
    this.hitstopFrames = 0;
  }

  confirm() {
    this.sounds.ensure();
    if (this.scene === 'title') this.startMatch();
    else if (this.scene === 'matchEnd') this.startMatch();
  }

  endRound(winner) {
    this.roundWinner = winner;
    if (winner) winner.roundsWon++;
    this.roundEndTimer = 95;
  }

  advanceAfterRound() {
    if (this.roundWinner && this.roundWinner.roundsWon >= 2) {
      this.scene = 'matchEnd';
      this.banner = null;
      return;
    }
    this.roundNumber++;
    this.startRound();
  }

  // ---- per-frame update ----

  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(100, now - this.lastTime);
    this.lastTime = now;
    this.frame += dt / 16.667; // frames at 60fps
    while (this.frame >= 1) {
      this.frame -= 1;
      this.step();
    }
    this.render();
    this.input.endFrame();
    if (!window.__shotReady) window.__shotReady = true;
  }

  step() {
    if (this.input.confirmPressed) this.confirm();
    if (this.poseFrozen) return; // screenshot pose: render the frozen frame as-is
    if (this.scene === 'title' || this.scene === 'matchEnd') {
      this.effects.update();
      return;
    }
    if (this.banner && this.banner.framesLeft > 0) this.banner.framesLeft--;
    if (this.hitstopFrames > 0) {
      this.hitstopFrames--;
      this.effects.update();
      return;
    }

    // Round already decided: let the KO fall play out, then move on.
    if (this.roundEndTimer > 0) {
      this.roundEndTimer--;
      this.p1.update(0, false);
      this.p2.update(0, false);
      this.effects.update();
      if (this.roundEndTimer === 0) this.advanceAfterRound();
      return;
    }

    // Timer.
    this.timeLeft -= 1 / 60;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      const winner = this.p1.health === this.p2.health ? null
        : this.p1.health > this.p2.health ? this.p1 : this.p2;
      this.banner = { text: 'TIME UP', sub: winner ? winner.name + ' takes the round' : 'Dead even — round replayed', color: '#ffd23f', framesLeft: 95 };
      if (winner) this.sounds.ko();
      this.endRound(winner);
      return;
    }

    this.stepFighter(this.p1, 1);
    this.stepFighter(this.p2, 2);
    faceEachOther(this.p1, this.p2);
    this.p1.clampToArena(ARENA_MIN_X, ARENA_MAX_X);
    this.p2.clampToArena(ARENA_MIN_X, ARENA_MAX_X);
    separateFighters(this.p1, this.p2);

    // Resolve hits both ways; the attacker whose swing is active lands first.
    for (const [attacker, defender] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      const hit = resolveAttack(attacker, defender, (h, a, d) => this.onHit(h, a, d));
      if (hit) this.hitstopFrames = HITSTOP[hit.moveName] ?? 5;
    }
    this.input.tickBuffers();
    this.effects.update();
  }

  stepFighter(f, player) {
    const inp = this.input;
    const move = (inp.held(player, 'left') ? -1 : 0) + (inp.held(player, 'right') ? 1 : 0);
    const jump = inp.tapped(player, 'jump');
    if (jump && !f.airborne && !f.busy) this.sounds.jump();

    // Buffer attack taps so a press just before recovery ends still comes out.
    for (const a of ATTACKS) {
      if (inp.tapped(player, a)) inp.bufferAttack(player, a);
    }
    const buffered = f.busy || f.state === 'block' ? null : inp.takeBuffered(player);
    if (buffered) {
      if (f.startMove(buffered) && f.state !== 'attack') inp.bufferAttack(player, buffered);
    }

    // Blocking is held, not tapped.
    if (inp.held(player, 'block') && !f.busy && !f.airborne) f.startBlock();
    else if (!inp.held(player, 'block')) f.stopBlock();

    f.update(move, jump);
    if (f.state === 'walk' && f.walkCycle % 22 < 2) this.effects.dust(f.x, FLOOR_Y);
  }

  onHit(hit, attacker, defender) {
    this.effects.hitSpark(hit.x, hit.y, attacker.type.trim, hit.moveName === 'heavy' || hit.moveName === 'jumpAtk');
    this.effects.floater(hit.x, hit.y - 30, hit.blocked ? 'BLOCK ' + hit.damage : '-' + hit.damage, hit.blocked ? '#9fb4d8' : '#ffd23f');
    this.sounds.hit(hit.blocked);
    if (defender.health <= 0) {
      this.effects.koBurst(defender.x, defender.y - defender.height / 2);
      this.sounds.ko();
      this.banner = { text: 'K.O.!', sub: attacker.name + ' takes round ' + this.roundNumber, color: '#ff5a2f', framesLeft: 95 };
      this.hitstopFrames = 12;
      this.endRound(attacker);
    }
  }

  // ---- screenshot poses: deterministic, still rendered by the game itself ----

  applySceneParam() {
    const scene = new URLSearchParams(window.location.search).get('scene');
    if (!scene) return;
    if (scene === 'title') {
      this.scene = 'title';
      this.poseFrozen = true;
      return;
    }
    if (scene === 'fight') {
      this.startMatch();
      this.banner = null;
      // Kael's heavy punch connecting with Nyx, spark at the impact point.
      this.p1.x = 560; this.p2.x = 760;
      this.p1.facing = 1; this.p2.facing = -1;
      this.p1.startMove('heavy');
      this.p1.moveFrame = 11; // inside the active frames
      this.p2.state = 'hit';
      this.p2.stateFrames = 2;
      this.p2.flashFrames = 6;
      this.p2.health = 62;
      this.timeLeft = 47;
      this.effects.hitSpark(668, 470, '#ffb347', true);
      this.effects.floater(668, 420, '-11', '#ffd23f');
      this.poseFrozen = true;
      return;
    }
    if (scene === 'ko') {
      this.startMatch();
      this.banner = { text: 'K.O.!', sub: 'KAEL takes round 2', color: '#ff5a2f', framesLeft: 9999 };
      this.p1.x = 560; this.p2.x = 800;
      this.p1.facing = 1; this.p2.facing = -1;
      this.p1.roundsWon = 1;
      this.p2.health = 0;
      this.p2.state = 'ko';
      this.p2.y = FLOOR_Y;
      this.timeLeft = 23;
      this.roundNumber = 2;
      this.effects.koBurst(800, 540);
      this.poseFrozen = true;
    }
  }

  // ---- render ----

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.effects.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.effects.shake, (Math.random() - 0.5) * this.effects.shake);
    }
    const t = performance.now() / 16.667;
    if (this.scene === 'title') {
      drawTitle(ctx, t);
    } else {
      drawStage(ctx, t);
      drawFighter(ctx, this.p1);
      drawFighter(ctx, this.p2);
      drawParticles(ctx, this.effects);
      drawHUD(ctx, this.p1, this.p2, this.timeLeft, this.roundNumber);
      if (this.banner && this.banner.framesLeft > 0) {
        drawCenterBanner(ctx, this.banner.text, this.banner.sub, this.banner.color);
      }
      if (this.scene === 'matchEnd') {
        const winner = this.p1.roundsWon > this.p2.roundsWon ? this.p1 : this.p2;
        const loser = winner === this.p1 ? this.p2 : this.p1;
        drawWinner(ctx, winner, loser);
      }
    }
    ctx.restore();
  }
}

const canvas = document.getElementById('game');
// Debug handle for local play-testing (not used by the game itself).
window.__emberClash = new Game(canvas);
