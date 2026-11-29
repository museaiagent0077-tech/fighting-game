// effects.js — hit sparks, dust, KO bursts and floating damage numbers.
// All drawn with plain canvas shapes; no image or sound files needed.

// A short WebAudio blip synth for hits, blocks and KOs — generated at run
// time, so the game loads nothing over the network.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  blip(freq, duration, type, gain) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.5), t + duration);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + duration);
  }

  hit(blocked) { this.blip(blocked ? 320 : 180, blocked ? 0.06 : 0.12, blocked ? 'square' : 'sawtooth', 0.12); }
  ko() { this.blip(90, 0.5, 'sawtooth', 0.2); this.blip(55, 0.7, 'triangle', 0.2); }
  jump() { this.blip(420, 0.08, 'sine', 0.06); }
}

export class Particle {
  constructor(x, y, vx, vy, life, size, color) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.life = life; this.maxLife = life; this.size = size; this.color = color;
  }
  update() {
    this.x += this.vx; this.y += this.vy; this.vy += 0.25; this.vx *= 0.96; this.life--;
  }
  get alive() { return this.life > 0; }
}

export class Effects {
  constructor() {
    this.particles = [];
    this.floaters = []; // floating damage numbers: {x, y, text, life, color}
    this.shake = 0; // screen shake frames remaining
  }

  hitSpark(x, y, color, big) {
    const n = big ? 16 : 9;
    for (let i = 0; i < n; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * (big ? 7 : 4);
      this.particles.push(new Particle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 1, 14 + Math.random() * 10, 2 + Math.random() * 3, i % 3 === 0 ? '#ffffff' : color));
    }
    if (big) this.shake = 6;
  }

  koBurst(x, y) {
    for (let i = 0; i < 42; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 9;
      const colors = ['#ffd23f', '#ff7b2f', '#ffffff', '#e8542f'];
      this.particles.push(new Particle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 2, 24 + Math.random() * 18, 3 + Math.random() * 4, colors[i % colors.length]));
    }
    this.shake = 14;
  }

  dust(x, y) {
    this.particles.push(new Particle(x, y, (Math.random() - 0.5) * 2, -0.5 - Math.random(), 12, 3, '#8a7f9e'));
  }

  floater(x, y, text, color) {
    this.floaters.push({ x, y, text, life: 34, color });
  }

  update() {
    for (const p of this.particles) p.update();
    this.particles = this.particles.filter((p) => p.alive);
    for (const f of this.floaters) { f.y -= 1.2; f.life--; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    if (this.shake > 0) this.shake--;
  }
}
