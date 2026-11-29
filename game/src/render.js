// render.js — draws everything: the night-market stage, the two vector fighters
// (posed from fighter.pose()), projectiles, particles, the HUD and all screens.

import { VIEW } from './config.js';
import { mulberry32 } from './random.js';

const STARS = (() => {
  const rng = mulberry32(777);
  return Array.from({ length: 70 }, () => ({
    x: rng() * VIEW.width, y: rng() * 190, r: 0.6 + rng() * 1.4, tw: rng() * 6.28,
  }));
})();

const BULBS = (() => {
  const rng = mulberry32(4242);
  const colors = ['#ffd166', '#ff7ab8', '#7dd3fc', '#34d399', '#f59e0b'];
  return Array.from({ length: 26 }, (_, i) => ({
    x: 30 + i * 36 + rng() * 8, y: 118 + Math.sin(i * 0.55) * 26, c: colors[i % colors.length], ph: rng() * 6.28,
  }));
})();

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.buttons = {}; // name -> rect, filled by the title screen each frame
  }

  // ---------- stage ----------
  drawStage(ctx, frame) {
    const W = VIEW.width, H = VIEW.height, gY = VIEW.groundY;
    // Night sky.
    const sky = ctx.createLinearGradient(0, 0, 0, gY);
    sky.addColorStop(0, '#12082b'); sky.addColorStop(0.55, '#2a1247'); sky.addColorStop(1, '#57204a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, gY + 2);
    // Stars.
    for (const s of STARS) {
      const a = 0.35 + 0.35 * Math.sin(frame * 0.03 + s.tw);
      ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
    }
    // Moon, tucked in the clear sky at the right, below the HUD.
    ctx.fillStyle = '#ffe9b8';
    ctx.beginPath(); ctx.arc(925, 130, 20, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#f5cf7d';
    ctx.beginPath(); ctx.arc(919, 125, 4, 0, 6.29); ctx.arc(931, 136, 3, 0, 6.29); ctx.fill();
    // Ferris wheel silhouette (left, far).
    ctx.save();
    ctx.strokeStyle = 'rgba(255,122,184,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(150, 210, 86, 0, 6.29); ctx.stroke();
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283 + frame * 0.0006;
      ctx.beginPath();
      ctx.moveTo(150, 210);
      ctx.lineTo(150 + Math.cos(a) * 86, 210 + Math.sin(a) * 86);
      ctx.stroke();
      ctx.fillStyle = i % 2 ? '#ff7ab8' : '#ffd166';
      ctx.beginPath(); ctx.arc(150 + Math.cos(a) * 86, 210 + Math.sin(a) * 86, 6, 0, 6.29); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(150, 296); ctx.lineTo(110, 380); ctx.moveTo(150, 296); ctx.lineTo(190, 380); ctx.stroke();
    ctx.restore();
    // Food stalls (right side + one left), warm lit awnings.
    this.drawStall(ctx, 640, 330, '#d6336c', '#ffd166', 'SATE');
    this.drawStall(ctx, 800, 345, '#0f766e', '#7dd3fc', 'ES TEH');
    this.drawStall(ctx, 300, 350, '#7c3aed', '#ff7ab8', 'KERAK');
    // String lights across the top.
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 96);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 96 + Math.sin(x * 0.012) * 26);
    ctx.stroke();
    for (const b of BULBS) {
      const glow = 0.65 + 0.35 * Math.sin(frame * 0.06 + b.ph);
      ctx.fillStyle = b.c;
      ctx.globalAlpha = glow;
      ctx.beginPath(); ctx.arc(b.x, b.y, 4.5, 0, 6.29); ctx.fill();
      ctx.globalAlpha = glow * 0.25;
      ctx.beginPath(); ctx.arc(b.x, b.y, 10, 0, 6.29); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Ground: wet asphalt with neon reflections.
    const gnd = ctx.createLinearGradient(0, gY, 0, H);
    gnd.addColorStop(0, '#3a2b4d'); gnd.addColorStop(0.25, '#241a33'); gnd.addColorStop(1, '#120a1e');
    ctx.fillStyle = gnd; ctx.fillRect(0, gY, W, H - gY);
    ctx.fillStyle = 'rgba(255,209,102,0.10)';
    ctx.fillRect(0, gY, W, 3);
    for (let i = 0; i < 5; i++) {
      const x = 120 + i * 180;
      ctx.fillStyle = `rgba(${i % 2 ? '255,122,184' : '125,211,252'},0.07)`;
      ctx.beginPath(); ctx.ellipse(x, gY + 26, 70, 7, 0, 0, 6.29); ctx.fill();
    }
    // Stage edge line.
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(60, gY, W - 120, 2);
  }

  drawStall(ctx, x, y, awn, light, label) {
    ctx.fillStyle = '#1b1030';
    ctx.fillRect(x, y, 120, 92);
    ctx.fillStyle = awn;
    ctx.beginPath();
    ctx.moveTo(x - 8, y); ctx.lineTo(x + 128, y); ctx.lineTo(x + 118, y + 22); ctx.lineTo(x + 2, y + 22); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 5; i++) ctx.fillRect(x + 4 + i * 24, y + 2, 10, 20);
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(x + 10, y + 34, 100, 40);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#241722';
    ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x + 60, y + 60);
    ctx.fillStyle = '#241722';
    ctx.fillRect(x + 6, y + 78, 108, 6);
  }

  // ---------- fighters ----------
  drawFighter(ctx, f, frame) {
    const def = f.def;
    const s = def.scale;
    const pose = f.pose();
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing * s, s);
    if (pose.down) {
      // Lying on the ground, face up.
      ctx.rotate(f.facing * 0.02);
      this.limb(ctx, -46, -14, 46, -10, def.pants, 13); // body along the ground
      ctx.fillStyle = def.cloth;
      rr(ctx, -44, -26, 62, 22, 9); ctx.fill();
      this.head(ctx, 30, -18, def, 0);
      this.limb(ctx, -30, -12, -52, -30, def.skin, 8);
      this.limb(ctx, -28, -10, -48, 4, def.skin, 8);
      ctx.restore();
      return;
    }
    const crouch = pose.crouch;
    const hipY = -72 + crouch * 34;
    const shoulderY = -118 + crouch * 30;
    const lean = pose.lean;
    ctx.rotate(lean * 0.4);
    // Back leg.
    const hipX = 0;
    const footBX = -14 + Math.sin(pose.legB) * 30;
    const footBY = -crouch * 20;
    this.limb(ctx, hipX, hipY, footBX, footBY, def.pants, 12);
    // Back arm.
    const shX = 4;
    const handBX = 16 + Math.sin(pose.armB) * 26;
    const handBY = shoulderY + 34 + Math.cos(pose.armB) * 12;
    this.limb(ctx, shX, shoulderY, handBX, handBY, def.clothDark, 10);
    this.limb(ctx, handBX, handBY, handBX + 10, handBY + 12, def.skin, 8);
    // Torso (kebaya / vest) with sash.
    ctx.fillStyle = def.cloth;
    ctx.beginPath();
    ctx.moveTo(-16, shoulderY + 4);
    ctx.quadraticCurveTo(20, shoulderY - 4, 16, hipY + 4);
    ctx.lineTo(-14, hipY + 8);
    ctx.closePath(); ctx.fill();
    // Gold sash, flowing behind.
    ctx.strokeStyle = def.sash; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, shoulderY + 16);
    ctx.quadraticCurveTo(-34, shoulderY + 26 + Math.sin(frame * 0.08) * 4, -44, shoulderY + 40 + Math.sin(frame * 0.11 + 1) * 5);
    ctx.stroke();
    ctx.fillStyle = def.sash;
    ctx.fillRect(-14, shoulderY + 14, 30, 6);
    // Front leg.
    const footFX = 16 + Math.sin(pose.legF) * 30 + pose.extendF * 34;
    const footFY = -crouch * 20 - (pose.extendF ? 6 : 0);
    this.limb(ctx, hipX, hipY, footFX, footFY, def.pants, 13);
    ctx.fillStyle = '#efe6d8';
    ctx.beginPath(); ctx.ellipse(footFX + 4, footFY + 2, 9, 4, 0, 0, 6.29); ctx.fill();
    // Front arm.
    const ext = pose.extendF * 36;
    const handFX = 18 + Math.sin(pose.armF) * 26 + ext;
    const handFY = shoulderY + 30 - pose.armUp * 46 + Math.cos(pose.armF) * 10;
    this.limb(ctx, shX, shoulderY, handFX, handFY, def.cloth, 11);
    ctx.fillStyle = def.skin;
    ctx.beginPath(); ctx.arc(handFX + (pose.extendF ? 8 : 2), handFY, 6.5, 0, 6.29); ctx.fill();
    // Head with hair bun / headband.
    this.head(ctx, 6, shoulderY - 14 + pose.yOff * 0.4, def, lean);
    // Dizzy stars.
    if (f.state === 'dizzy') {
      ctx.fillStyle = '#ffd166';
      for (let i = 0; i < 3; i++) {
        const a = frame * 0.12 + (i * 2.1);
        const sx = 6 + Math.cos(a) * 22, sy = shoulderY - 34 + Math.sin(a) * 7;
        ctx.beginPath(); ctx.arc(sx, sy, 3.5, 0, 6.29); ctx.fill();
      }
    }
    ctx.restore();
  }

  limb(ctx, x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  head(ctx, x, y, def, lean) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(lean * 0.5);
    ctx.fillStyle = def.skin;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, 6.29); ctx.fill();
    ctx.fillStyle = def.hair;
    ctx.beginPath(); ctx.arc(-2, -5, 12, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.beginPath(); ctx.arc(-8, -14, 5.5, 0, 6.29); ctx.fill(); // bun
    if (def.id === 'darma') {
      ctx.fillStyle = def.sash; // headband
      ctx.fillRect(-13, -8, 26, 4);
      ctx.fillStyle = def.hair;
      ctx.fillRect(-13, -13, 26, 5);
    } else {
      ctx.fillStyle = def.accent; // hair flower
      ctx.beginPath(); ctx.arc(9, -10, 4, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = '#1c1216';
    ctx.beginPath(); ctx.arc(6, -1, 1.8, 0, 6.29); ctx.fill(); // eye
    ctx.restore();
  }

  // ---------- HUD ----------
  drawHUD(ctx, world) {
    const f1 = world.p1, f2 = world.p2;
    const W = VIEW.width;
    // Health bars.
    this.healthBar(ctx, 24, 18, 380, 26, f1, false);
    this.healthBar(ctx, W - 24 - 380, 18, 380, 26, f2, true);
    // Names + round pips (below the meter bars, clear of them).
    ctx.textAlign = 'left'; ctx.font = 'bold 17px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('P1  SINTA', 26, 78);
    ctx.textAlign = 'right';
    ctx.fillText('DARMA  P2', W - 26, 78);
    this.pips(ctx, 26, 92, f1.roundWins);
    this.pips(ctx, W - 26, 92, f2.roundWins, true);
    // Timer.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#241722';
    rr(ctx, W / 2 - 34, 12, 68, 44, 8); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; rr(ctx, W / 2 - 34, 12, 68, 44, 8); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 28px sans-serif';
    ctx.fillText(String(Math.max(0, Math.ceil(world.timer))), W / 2, 44);
    // Meter bars.
    this.meterBar(ctx, 24, 50, 200, 8, f1, false);
    this.meterBar(ctx, W - 24 - 200, 50, 200, 8, f2, true);
    // Round label.
    ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`RONDE ${world.round}  •  BEST OF 3`, W / 2, 78);
  }

  healthBar(ctx, x, y, w, h, f, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x - 2, y - 2, w + 4, h + 4, 6); ctx.fill();
    // Chip-damage lag bar (white) drains after the red/green bar.
    const dw = (f.displayHp / f.maxHp) * w;
    const hw = (f.hp / f.maxHp) * w;
    ctx.fillStyle = '#f8fafc';
    if (flip) { ctx.fillRect(x + w - dw, y, dw, h); } else { ctx.fillRect(x, y, dw, h); }
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    if (f.def.id === 'sinta') { grad.addColorStop(0, '#ff5d8f'); grad.addColorStop(1, '#ff8fb8'); }
    else { grad.addColorStop(0, '#10b981'); grad.addColorStop(1, '#5eead4'); }
    ctx.fillStyle = grad;
    if (flip) { ctx.fillRect(x + w - hw, y, hw, h); } else { ctx.fillRect(x, y, hw, h); }
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.5;
    rr(ctx, x, y, w, h, 5); ctx.stroke();
  }

  meterBar(ctx, x, y, w, h, f, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x - 1, y - 1, w + 2, h + 2, 4); ctx.fill();
    const mw = (f.meter / 100) * w;
    ctx.fillStyle = f.meter >= 50 ? '#ffd166' : '#8b7fb8';
    if (flip) { ctx.fillRect(x + w - mw, y, mw, h); } else { ctx.fillRect(x, y, mw, h); }
  }

  pips(ctx, x, y, wins, right = false) {
    for (let i = 0; i < 2; i++) {
      const px = right ? x - i * 22 : x + i * 22;
      ctx.fillStyle = i < wins ? '#ffd166' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(px, y, 7, 0, 6.29); ctx.fill();
      if (i < wins) { ctx.strokeStyle = '#7a5b00'; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
  }

  // ---------- banners / text ----------
  banner(ctx, text, sub, color, scale = 1) {
    const W = VIEW.width;
    ctx.save();
    ctx.translate(W / 2, 210); ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.font = '900 64px sans-serif';
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(20,8,30,0.9)';
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = color; ctx.fillText(text, 0, 0);
    if (sub) {
      ctx.font = 'bold 22px sans-serif';
      ctx.lineWidth = 6; ctx.strokeText(sub, 0, 40);
      ctx.fillStyle = '#fff'; ctx.fillText(sub, 0, 40);
    }
    ctx.restore();
  }

  drawFloaters(ctx, combat) {
    ctx.textAlign = 'center';
    for (const fl of combat.floaters) {
      const a = Math.min(1, fl.life / 14);
      ctx.globalAlpha = a;
      ctx.font = '900 22px sans-serif';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,8,30,0.85)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color; ctx.fillText(fl.text, fl.x, fl.y);
      ctx.globalAlpha = 1;
    }
  }

  drawParticles(ctx, combat) {
    for (const pt of combat.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const p of combat.projectiles) {
      // Firework rocket: bright core + glow + fuse spark, big enough to read.
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = p.owner.def.id === 'sinta' ? '#ff7ab8' : '#34d399';
      ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, 6.29); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff7cc';
      ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, 6.29); ctx.fill();
      ctx.fillStyle = p.owner.def.id === 'sinta' ? '#ff7ab8' : '#34d399';
      ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 6.29); ctx.fill();
    }
  }

  // ---------- screens ----------
  drawTitle(ctx, world, frame) {
    const W = VIEW.width;
    ctx.fillStyle = 'rgba(10,5,20,0.45)'; ctx.fillRect(0, 0, W, VIEW.height);
    ctx.textAlign = 'center';
    ctx.font = '900 58px sans-serif';
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(20,8,30,0.95)';
    ctx.strokeText('PASAR MALAM', W / 2, 118);
    const g = ctx.createLinearGradient(0, 70, 0, 130);
    g.addColorStop(0, '#ffd166'); g.addColorStop(1, '#ff7ab8');
    ctx.fillStyle = g; ctx.fillText('PASAR MALAM', W / 2, 118);
    ctx.font = '900 44px sans-serif';
    ctx.strokeText('CLASH', W / 2, 168);
    ctx.fillStyle = '#7dd3fc'; ctx.fillText('CLASH', W / 2, 168);
    ctx.font = 'bold 19px sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText('SINTA vs DARMA  —  Duel Silat di Bawah Lampu Neon', W / 2, 200);
    ctx.font = '16px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('Best of 3  •  60 detik per ronde  •  Parry, guard-break, dan kembang api', W / 2, 226);

    // Buttons.
    this.buttons = {};
    const bw = 260, bh = 52;
    const startY = 268;
    this.button(ctx, 'start', W / 2 - bw / 2, startY, bw, bh, '▶  MULAI DUEL', '#d6336c', frame);
    this.button(ctx, 'cpu', W / 2 - bw / 2, startY + 64, bw, bh,
      `LAWAN CPU (P2): ${world.cpu ? 'NYALA' : 'MATI'}`, '#0f766e', frame);
    this.button(ctx, 'help', W / 2 - bw / 2, startY + 128, bw, bh, 'CARA MAIN', '#4c1d95', frame);

    ctx.font = '14px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('P1: A/D gerak · W lompat · S block/parry · F jab · G tendang · V sapu · H atas · J kembang api', W / 2, 492);
    ctx.fillText('P2: ←/→ gerak · ↑ lompat · ↓ block/parry · , jab · . tendang · / sapu · Shift atas · \' kembang api', W / 2, 514);
    if (world.showHelp) this.drawHelp(ctx);
  }

  button(ctx, name, x, y, w, h, label, color, frame) {
    const hover = this._hover && this._hover.x >= x && this._hover.x <= x + w && this._hover.y >= y && this._hover.y <= y + h;
    ctx.fillStyle = color;
    rr(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = hover ? '#fff' : 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    rr(ctx, x, y, w, h, 10); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 19px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + 33);
    this.buttons[name] = { x, y, w, h };
    if (hover && frame % 30 < 15) { /* subtle hover pulse handled by stroke */ }
  }

  drawHelp(ctx) {
    const W = VIEW.width;
    ctx.fillStyle = 'rgba(8,4,16,0.92)';
    rr(ctx, 130, 90, W - 260, 360, 14); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; rr(ctx, 130, 90, W - 260, 360, 14); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('CARA MAIN', W / 2, 128);
    ctx.fillStyle = '#fff'; ctx.font = '16px sans-serif'; ctx.textAlign = 'left';
    const lines = [
      '• Jab (F / ,) — cepat, jangkauan pendek, 5 dmg.',
      '• Tendangan (G / .) — jangkauan jauh, 8 dmg.',
      '• Sapuan (V / /) — rendah: tembus block berdiri, bikin jatuh.',
      '• Pukulan Atas (H / Shift) — lambat tapi GUARD BREAK: hancurkan block!',
      '• Tendangan Udara — serang sambil lompat, 10 dmg.',
      '• Kembang Api (J / \') — proyektil, butuh meter 50.',
      '• Block (S / ↓) — tahan serangan (chip 1). Tekan TEPAT sebelum kena = PARRY!',
      '• Dash — tekan 2x arah gerak. Pukulan berat beruntun bikin DIZZY.',
      '• Ronde 60 detik, best of 3. R = ulang, P = jeda, M = bisu, C = CPU.',
    ];
    lines.forEach((l, i) => ctx.fillText(l, 160, 162 + i * 28));
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166';
    ctx.fillText('Klik di mana saja / tekan H untuk menutup', W / 2, 428);
  }

  drawPause(ctx) {
    ctx.fillStyle = 'rgba(8,4,16,0.7)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    this.banner(ctx, 'JEDA', 'Tekan P untuk lanjut  •  R untuk ulang duel', '#7dd3fc');
  }

  drawMatchEnd(ctx, world) {
    const winner = world.matchWinner;
    ctx.fillStyle = 'rgba(10,5,20,0.5)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    this.banner(ctx, `${winner.def.name} MENANG!`, `${winner.def.title} — juara Pasar Malam`, '#ffd166');
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Tekan R atau klik untuk duel ulang', VIEW.width / 2, 300);
  }
}
