// BEACON AT DAWN — every scene painted in code: layered gradients,
// silhouettes, lamplight and weather. No images, no fonts, no network.
"use strict";

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
function poly(c, pts) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
}
function vgrad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  for (const [o, col] of stops) g.addColorStop(o, col);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function glow(c, x, y, r, color, alpha) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
  c.save(); c.globalAlpha = alpha; c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
// Deterministic pseudo-random from a seed, so painted texture is stable.
function seeded(n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

function paintSky(c, t, dawn) {
  vgrad(c, 0, 0, 1280, 560, dawn
    ? [[0, "#274b6d"], [0.45, "#5d7f9e"], [0.75, "#e8a56b"], [1, "#f7c873"]]
    : [[0, "#0a1e33"], [0.5, "#14344e"], [0.82, "#2c5a72"], [1, "#c97e4e"]]);
  // stars fade as dawn comes
  c.save();
  for (let i = 0; i < 130; i++) {
    const x = seeded(i) * 1280, y = seeded(i + 500) * 300;
    c.globalAlpha = (dawn ? 0.25 : 0.85) * (0.35 + 0.65 * seeded(i + 900)) *
      (0.7 + 0.3 * Math.sin(t * 2 + i));
    c.fillStyle = "#eaf4ff"; c.fillRect(x, y, 2, 2);
  }
  c.restore();
  // moon with halo and craters
  glow(c, 392, 118, 150, "rgba(220,235,255,0.55)", 0.5);
  c.fillStyle = "#f2ecd8"; ell(c, 392, 118, 44, 44); c.fill();
  c.fillStyle = "rgba(190,185,160,0.55)";
  ell(c, 374, 101, 10, 8); c.fill(); ell(c, 410, 135, 13, 10); c.fill();
  ell(c, 398, 91, 6, 5); c.fill();
  // drifting storm clouds
  c.save(); c.fillStyle = dawn ? "rgba(90,110,135,0.42)" : "rgba(22,42,64,0.52)";
  for (let i = 0; i < 7; i++) {
    const cx = ((seeded(i + 40) * 1500 + t * (6 + i * 2)) % 1500) - 120;
    const cy = 30 + seeded(i + 80) * 110;
    ell(c, cx, cy, 150, 30); c.fill();
    ell(c, cx + 90, cy + 12, 110, 24); c.fill();
    ell(c, cx - 100, cy + 14, 95, 20); c.fill();
  }
  c.restore();
}

function paintSea(c, t, dawn, horizon) {
  vgrad(c, 0, horizon, 1280, 560 - horizon, dawn
    ? [[0, "#7d94a8"], [0.3, "#3d6a86"], [1, "#173d57"]]
    : [[0, "#2c5a72"], [0.35, "#173d57"], [1, "#0a2438"]]);
  // moon glitter path
  c.save();
  for (let i = 0; i < 90; i++) {
    const y = horizon + 8 + seeded(i + 200) * (540 - horizon);
    const spread = 30 + (y - horizon) * 0.55;
    const x = 392 + (seeded(i + 300) - 0.5) * spread * 2 +
      Math.sin(t * 2.4 + i * 1.7) * 8;
    c.globalAlpha = 0.16 + 0.3 * seeded(i + 400);
    c.fillStyle = dawn ? "#ffd9a0" : "#cfe6f5";
    c.fillRect(x, y, 14 + seeded(i) * 30, 2.5);
  }
  // wave crests
  c.strokeStyle = "rgba(210,235,245,0.35)"; c.lineWidth = 2;
  for (let r = 0; r < 6; r++) {
    c.beginPath();
    const y = horizon + 26 + r * 34;
    for (let x = 0; x <= 700; x += 24) {
      const yy = y + Math.sin(x * 0.03 + t * 2 + r * 2) * 4;
      if (x === 0) c.moveTo(x, yy); else c.lineTo(x, yy);
    }
    c.stroke();
  }
  c.restore();
  // reef rocks with foam
  c.fillStyle = "#12242f";
  poly(c, [[40, 400], [120, 352], [205, 392], [240, 425], [30, 430]]); c.fill();
  poly(c, [[300, 438], [370, 402], [445, 436], [460, 458], [290, 460]]); c.fill();
  c.strokeStyle = "rgba(240,250,255,0.75)"; c.lineWidth = 3;
  c.beginPath(); c.ellipse(140, 424, 118, 13, 0, 0.15, Math.PI - 0.4); c.stroke();
  c.beginPath(); c.ellipse(378, 454, 92, 11, 0, 0.2, Math.PI - 0.5); c.stroke();
}

function paintRain(c, t, amount) {
  c.save(); c.strokeStyle = "rgba(190,220,240,0.4)"; c.lineWidth = 1.6;
  c.beginPath();
  for (let i = 0; i < amount; i++) {
    const x = (seeded(i + 700) * 1400 + t * 260) % 1400 - 60;
    const y = (seeded(i + 800) * 620 + t * 620) % 620 - 30;
    c.moveTo(x, y); c.lineTo(x - 7, y + 22);
  }
  c.stroke(); c.restore();
}

function paintLighthouse(c, t, lit) {
  const x = 1148, w = 118;
  // tower with red bands, shaded side
  for (let i = 0; i < 6; i++) {
    const y = 150 + i * 66, taper = i * 2.2;
    c.fillStyle = i % 2 ? "#b8433a" : "#e8e0cc";
    poly(c, [[x + taper, y], [x + w - taper, y], [x + w - taper + 2, y + 66],
             [x + taper - 2, y + 66]]); c.fill();
    c.fillStyle = "rgba(10,20,35,0.28)";
    poly(c, [[x + w * 0.62, y], [x + w - taper, y], [x + w - taper + 2, y + 66],
             [x + w * 0.62, y + 66]]); c.fill();
  }
  // gallery + lamp housing
  c.fillStyle = "#22384a"; c.fillRect(x - 14, 128, w + 28, 14);
  for (let i = 0; i < 9; i++) c.fillRect(x - 10 + i * 16, 104, 4, 26);
  c.fillRect(x - 14, 100, w + 28, 6);
  const lampGrad = c.createRadialGradient(x + w / 2, 78, 4, x + w / 2, 78, 44);
  if (lit) { lampGrad.addColorStop(0, "#fff6cf"); lampGrad.addColorStop(1, "#f5a83c"); }
  else { lampGrad.addColorStop(0, "#5d7686"); lampGrad.addColorStop(1, "#22384a"); }
  c.fillStyle = lampGrad; c.fillRect(x + 14, 44, w - 28, 62);
  c.strokeStyle = "#16283a"; c.lineWidth = 5; c.strokeRect(x + 14, 44, w - 28, 62);
  c.beginPath(); c.moveTo(x + w / 2, 44); c.lineTo(x + w / 2, 106); c.stroke();
  poly(c, [[x + 2, 46], [x + w / 2, 6], [x + w - 2, 46]]); c.fillStyle = "#8c322c"; c.fill();
  if (lit) {
    glow(c, x + w / 2, 78, 190, "rgba(255,205,110,0.8)", 0.75);
    // sweeping beam toward the reef
    const sweep = Math.sin(t * 0.55) * 0.16;
    c.save(); c.globalAlpha = 0.34; c.fillStyle = "#ffe9ae";
    poly(c, [[x + w / 2, 78], [40, 250 + sweep * 500], [40, 430 + sweep * 500]]); c.fill();
    c.restore();
  }
  // door with lantern bracket
  c.fillStyle = "#3a2a1c"; rr(c, x + 34, 428, 52, 116, 22); c.fill();
  c.strokeStyle = "#c9a45c"; c.lineWidth = 3; rr(c, x + 34, 428, 52, 116, 22); c.stroke();
  c.fillStyle = "#e8c97a"; ell(c, x + 76, 492, 5, 5); c.fill();
  glow(c, x + 16, 420, 60, "rgba(255,190,100,0.75)", 0.65);
  c.fillStyle = "#ffd98c"; rr(c, x + 8, 408, 16, 24, 4); c.fill();
  c.strokeStyle = "#22384a"; c.lineWidth = 3; rr(c, x + 8, 408, 16, 24, 4); c.stroke();
}

function paintCottage(c, t) {
  const x = 812, y = 330;
  c.fillStyle = "#e3d3ae"; c.fillRect(x, y, 224, 212);
  c.fillStyle = "rgba(90,60,30,0.18)"; c.fillRect(x + 168, y, 56, 212);
  // stone courses
  c.strokeStyle = "rgba(120,95,60,0.35)"; c.lineWidth = 2;
  for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x, y + i * 36); c.lineTo(x + 224, y + i * 36); c.stroke(); }
  // roof + chimney smoke
  poly(c, [[x - 26, y + 6], [x + 112, y - 96], [x + 250, y + 6]]); c.fillStyle = "#5d3b2e"; c.fill();
  poly(c, [[x + 112, y - 96], [x + 250, y + 6], [x + 196, y + 6], [x + 112, y - 62]]);
  c.fillStyle = "rgba(0,0,0,0.22)"; c.fill();
  c.fillStyle = "#7a5a44"; c.fillRect(x + 168, y - 88, 34, 58);
  c.save();
  for (let i = 0; i < 6; i++) {
    const p = (t * 0.14 + i / 6) % 1;
    c.globalAlpha = 0.35 * (1 - p); c.fillStyle = "#cfdbe4";
    ell(c, x + 186 + p * 66, y - 96 - p * 74, 12 + p * 26, 9 + p * 17); c.fill();
  }
  c.restore();
  // warm windows with curtains and a cat silhouette
  for (const wx of [x + 26, x + 140]) {
    glow(c, wx + 30, y + 66, 76, "rgba(255,190,100,0.7)", 0.55);
    c.fillStyle = "#ffca7a"; rr(c, wx, y + 34, 60, 66, 6); c.fill();
    c.fillStyle = "#b8574a";
    poly(c, [[wx, y + 34], [wx + 20, y + 34], [wx + 8, y + 100], [wx, y + 100]]); c.fill();
    poly(c, [[wx + 60, y + 34], [wx + 40, y + 34], [wx + 52, y + 100], [wx + 60, y + 100]]); c.fill();
    c.strokeStyle = "#4a3421"; c.lineWidth = 5; rr(c, wx, y + 34, 60, 66, 6); c.stroke();
    c.beginPath(); c.moveTo(wx + 30, y + 34); c.lineTo(wx + 30, y + 100); c.stroke();
  }
  c.fillStyle = "#33241a";
  ell(c, x + 170, y + 92, 13, 9); c.fill(); ell(c, x + 182, y + 82, 8, 8); c.fill();
  poly(c, [[x + 176, y + 76], [x + 178, y + 66], [x + 183, y + 74]]); c.fill();
  poly(c, [[x + 184, y + 74], [x + 189, y + 66], [x + 190, y + 76]]); c.fill();
  // door, wreath, step
  c.fillStyle = "#2e5d5a"; rr(c, x + 88, y + 118, 54, 124, 8); c.fill();
  c.strokeStyle = "#c9a45c"; c.lineWidth = 3; rr(c, x + 88, y + 118, 54, 124, 8); c.stroke();
  c.strokeStyle = "#3f7a4a"; c.lineWidth = 7;
  c.beginPath(); c.arc(x + 115, y + 152, 15, 0, Math.PI * 2); c.stroke();
  c.fillStyle = "#d84f4f";
  for (let i = 0; i < 6; i++) { ell(c, x + 115 + Math.cos(i) * 15, y + 152 + Math.sin(i) * 15, 3.4, 3.4); c.fill(); }
  c.fillStyle = "#8a7a63"; c.fillRect(x + 78, y + 240, 74, 10);
}

function paintBoathouseOutside(c) {
  const x = 1032, y = 356;
  c.fillStyle = "#6d4a33"; c.fillRect(x, y, 122, 186);
  c.strokeStyle = "rgba(40,24,14,0.5)"; c.lineWidth = 2;
  for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x + i * 20, y); c.lineTo(x + i * 20, y + 186); c.stroke(); }
  poly(c, [[x - 14, y + 4], [x + 61, y - 58], [x + 136, y + 4]]); c.fillStyle = "#43301f"; c.fill();
  c.fillStyle = "#4a3421"; rr(c, x + 34, y + 62, 56, 124, 6); c.fill();
  c.strokeStyle = "#c9a45c"; c.lineWidth = 3; rr(c, x + 34, y + 62, 56, 124, 6); c.stroke();
  c.fillStyle = "#ffd98c"; ell(c, x + 62, y + 34, 15, 15); c.fill();
  c.strokeStyle = "#4a3421"; c.lineWidth = 4;
  c.beginPath(); c.arc(x + 62, y + 34, 15, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(x + 47, y + 34); c.lineTo(x + 77, y + 34); c.stroke();
  c.fillStyle = "#e8dcc0"; c.font = "bold 15px Georgia"; c.textAlign = "center";
  c.fillText("BOATHOUSE", x + 61, y + 54);
}

function paintDockProps(c, t, s) {
  // dock planks with wet sheen
  vgrad(c, 0, 500, 1280, 60, [[0, "#5d4630"], [1, "#33261a"]]);
  c.strokeStyle = "rgba(20,12,6,0.55)"; c.lineWidth = 2;
  for (let x = 0; x < 1280; x += 64) { c.beginPath(); c.moveTo(x, 500); c.lineTo(x - 18, 560); c.stroke(); }
  c.beginPath(); c.moveTo(0, 500); c.lineTo(1280, 500); c.stroke();
  c.save(); c.globalAlpha = 0.2; c.fillStyle = "#bcd8ea";
  ell(c, 560, 540, 130, 10); c.fill(); ell(c, 930, 548, 160, 9); c.fill(); c.restore();
  // mooring posts + rope
  for (const px of [120, 430, 760]) {
    c.fillStyle = "#3d2c1e"; c.fillRect(px, 478, 16, 62);
    c.fillStyle = "#57402a"; ell(c, px + 8, 478, 10, 6); c.fill();
  }
  c.strokeStyle = "#c9b489"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(128, 492); c.quadraticCurveTo(280, 522, 438, 492); c.stroke();
  // rowboat Gull, bobbing
  const bob = Math.sin(t * 1.6) * 5, tilt = Math.sin(t * 1.6 + 1) * 0.03;
  c.save(); c.translate(215, 464 + bob); c.rotate(tilt);
  poly(c, [[-150, -34], [150, -34], [112, 26], [-104, 26]]);
  c.fillStyle = "#8c4a3a"; c.fill();
  poly(c, [[-150, -34], [150, -34], [140, -14], [-138, -14]]);
  c.fillStyle = "#e8e0cc"; c.fill();
  c.fillStyle = "#6d3a2e"; c.fillRect(-104, 8, 216, 7);
  c.fillStyle = "#c9a45c"; c.fillRect(-70, -30, 140, 10);
  c.strokeStyle = "#7a5a34"; c.lineWidth = 7;
  c.beginPath(); c.moveTo(30, -28); c.lineTo(120, 16); c.stroke();
  c.fillStyle = "#fff3d6"; c.font = "bold 19px Georgia"; c.textAlign = "center";
  c.fillText("GULL", 0, 4);
  c.restore();
  // supply crate, lid ajar once opened
  const cx = 478, cy = 420;
  c.fillStyle = "#8a6844"; c.fillRect(cx, cy, 118, 88);
  c.strokeStyle = "#5d422a"; c.lineWidth = 4; c.strokeRect(cx, cy, 118, 88);
  c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 118, cy + 88);
  c.moveTo(cx + 118, cy); c.lineTo(cx, cy + 88); c.stroke();
  c.fillStyle = "#e8dcc0"; c.font = "bold 14px Georgia"; c.textAlign = "center";
  c.fillText("GULLROCK", cx + 59, cy + 40); c.fillText("SUPPLIES", cx + 59, cy + 59);
  if (s.flags.crateOpen) {
    c.save(); c.translate(cx + 4, cy); c.rotate(-0.85);
    c.fillStyle = "#a07a4e"; c.fillRect(0, -14, 118, 16); c.restore();
    c.fillStyle = "#e6cf8f"; ell(c, cx + 59, cy + 4, 52, 12); c.fill();
  } else {
    c.fillStyle = "#a07a4e"; c.fillRect(cx - 4, cy - 14, 126, 16);
  }
  // keeper's bench with the oil can (until taken) and a mug
  const bx = 648, by = 462;
  c.fillStyle = "#4a5d4a"; c.fillRect(bx, by, 164, 14);
  c.fillRect(bx, by - 44, 164, 11); c.fillRect(bx, by - 24, 164, 9);
  c.fillStyle = "#33402f"; c.fillRect(bx + 12, by + 14, 12, 38); c.fillRect(bx + 140, by + 14, 12, 38);
  if (!s.flags.gotCan) drawItemIcon(c, "can", bx + 46, by - 24, 52);
  c.fillStyle = "#d84f4f"; rr(c, bx + 116, by - 22, 24, 22, 4); c.fill();
  c.strokeStyle = "#d84f4f"; c.lineWidth = 4;
  c.beginPath(); c.arc(bx + 144, by - 11, 8, -1.2, 1.2); c.stroke();
  // string lights from cottage to boathouse
  c.strokeStyle = "rgba(20,16,10,0.8)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(824, 300); c.quadraticCurveTo(940, 352, 1046, 306); c.stroke();
  for (let i = 0; i <= 10; i++) {
    const p = i / 10;
    const x = (1 - p) * (1 - p) * 824 + 2 * (1 - p) * p * 940 + p * p * 1046;
    const y = (1 - p) * (1 - p) * 300 + 2 * (1 - p) * p * 352 + p * p * 306;
    glow(c, x, y + 8, 26, "rgba(255,200,110,0.8)", 0.6);
    c.fillStyle = ["#ffd98c", "#ff9d7a", "#a8e0c8"][i % 3];
    ell(c, x, y + 8, 5, 7); c.fill();
  }
  // distant mail ship, closer once the beacon burns
  const shipX = s.flags.lit ? 150 : 86, shipY = 318;
  c.save(); c.translate(shipX, shipY + Math.sin(t * 1.2) * 3);
  poly(c, [[-58, 0], [62, 0], [44, 20], [-40, 20]]); c.fillStyle = "#16283a"; c.fill();
  c.fillStyle = "#22384a"; c.fillRect(-34, -22, 52, 22); c.fillRect(24, -34, 12, 34);
  c.fillStyle = "#ffd98c";
  for (let i = 0; i < 6; i++) { ell(c, -42 + i * 17, 9, 3.2, 3.2); c.fill(); }
  for (let i = 0; i < 4; i++) c.fillRect(-28 + i * 13, -16, 7, 7);
  glow(c, 30, -40, 30, "rgba(255,220,150,0.8)", 0.7);
  c.fillStyle = "#ffe9ae"; ell(c, 30, -40, 4, 4); c.fill();
  c.restore();
}

function paintDockScene(c, t, s) {
  paintSky(c, t, s.flags.lit);
  paintSea(c, t, s.flags.lit, 322);
  // rocky shore under the buildings
  poly(c, [[600, 560], [660, 470], [820, 440], [1280, 440], [1280, 560]]);
  c.fillStyle = "#24363f"; c.fill();
  poly(c, [[660, 470], [820, 440], [1280, 440], [1280, 486], [760, 500]]);
  c.fillStyle = "#31474f"; c.fill();
  paintCottage(c, t);
  paintBoathouseOutside(c);
  paintLighthouse(c, t, s.flags.lit);
  paintDockProps(c, t, s);
  if (!s.flags.lit) paintRain(c, t, 70);
}

function paintBoathouseScene(c, t, s) {
  vgrad(c, 0, 0, 1280, 560, [[0, "#3d2c1e"], [0.7, "#54402a"], [1, "#2e2115"]]);
  // plank walls
  c.strokeStyle = "rgba(24,15,8,0.55)"; c.lineWidth = 3;
  for (let x = 40; x < 1280; x += 72) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 500); c.stroke(); }
  c.fillStyle = "#2a1d12"; c.fillRect(0, 500, 1280, 60);
  c.strokeStyle = "rgba(0,0,0,0.5)";
  for (let x = 0; x < 1280; x += 90) { c.beginPath(); c.moveTo(x, 500); c.lineTo(x - 24, 560); c.stroke(); }
  // roof beams + hanging boat hull
  c.fillStyle = "#241708";
  poly(c, [[0, 0], [1280, 0], [1280, 44], [640, 96], [0, 44]]); c.fill();
  c.save(); c.translate(300, 128); c.rotate(0.04);
  poly(c, [[-190, 0], [190, 0], [140, 52], [-140, 52]]); c.fillStyle = "#7a4a3a"; c.fill();
  c.fillStyle = "#e8e0cc"; c.fillRect(-190, -8, 380, 12);
  c.restore();
  c.strokeStyle = "#c9b489"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(180, 40); c.lineTo(190, 122); c.moveTo(430, 40); c.lineTo(420, 122); c.stroke();
  // hanging lantern, warm heart of the room
  glow(c, 640, 190, 330, "rgba(255,190,100,0.75)", 0.62);
  c.strokeStyle = "#1c1208"; c.lineWidth = 4;
  c.beginPath(); c.moveTo(640, 70); c.lineTo(640, 148); c.stroke();
  c.fillStyle = "#ffd98c"; rr(c, 620, 150, 40, 54, 10); c.fill();
  c.strokeStyle = "#33241a"; c.lineWidth = 4; rr(c, 620, 150, 40, 54, 10); c.stroke();
  c.beginPath(); c.moveTo(640, 150); c.lineTo(640, 204); c.stroke();
  // storm window with sea and rain
  const wx = 836, wy = 116;
  vgrad(c, wx, wy, 228, 178, [[0, "#14344e"], [0.62, "#2c5a72"], [1, "#173d57"]]);
  c.fillStyle = "#f2ecd8"; ell(c, wx + 168, wy + 42, 24, 24); c.fill();
  c.strokeStyle = "rgba(220,240,250,0.7)"; c.lineWidth = 2.5;
  for (let r = 0; r < 4; r++) {
    c.beginPath();
    for (let x = 0; x <= 228; x += 16) {
      const yy = wy + 118 + r * 16 + Math.sin(x * 0.05 + t * 2.4 + r) * 3.5;
      if (x === 0) c.moveTo(wx + x, yy); else c.lineTo(wx + x, yy);
    }
    c.stroke();
  }
  c.save(); c.beginPath(); c.rect(wx, wy, 228, 178); c.clip(); paintRain(c, t, 46); c.restore();
  c.strokeStyle = "#241708"; c.lineWidth = 10; c.strokeRect(wx, wy, 228, 178);
  c.lineWidth = 6;
  c.beginPath(); c.moveTo(wx + 114, wy); c.lineTo(wx + 114, wy + 178);
  c.moveTo(wx, wy + 89); c.lineTo(wx + 228, wy + 89); c.stroke();
  // door to dock (left)
  c.fillStyle = "#4a3421"; rr(c, 44, 292, 84, 248, 8); c.fill();
  c.strokeStyle = "#c9a45c"; c.lineWidth = 3; rr(c, 44, 292, 84, 248, 8); c.stroke();
  c.fillStyle = "#e8c97a"; ell(c, 112, 420, 6, 6); c.fill();
  c.fillStyle = "#e8dcc0"; c.font = "bold 14px Georgia"; c.textAlign = "center";
  c.fillText("DOCK", 86, 322);
  // oil barrel with tap and drip
  const bx = 168, by = 344;
  c.fillStyle = "#5d6d7a"; rr(c, bx, by, 128, 192, 18); c.fill();
  c.fillStyle = "rgba(255,255,255,0.16)"; c.fillRect(bx + 16, by + 8, 22, 176);
  c.strokeStyle = "#33424e"; c.lineWidth = 6;
  for (const ry of [by + 42, by + 96, by + 150]) {
    c.beginPath(); c.moveTo(bx + 2, ry); c.lineTo(bx + 126, ry); c.stroke();
  }
  c.fillStyle = "#e8dcc0"; c.font = "bold 20px Georgia";
  c.fillText("LAMP OIL", bx + 64, by + 84);
  c.fillStyle = "#c9a45c"; c.fillRect(bx + 116, by + 128, 30, 12);
  c.fillRect(bx + 138, by + 128, 10, 24);
  const drip = (t * 0.7) % 1;
  c.fillStyle = "#e8b64c"; ell(c, bx + 143, by + 156 + drip * 44, 4, 6); c.fill();
  glow(c, bx + 64, by + 60, 90, "rgba(255,205,110,0.5)", 0.35);
  // supply shelf: jars, tins, rope, and the spare wick roll
  const sx = 396, sy = 238;
  for (const shelfY of [sy + 66, sy + 146]) {
    c.fillStyle = "#6d4a2e"; c.fillRect(sx, shelfY, 318, 14);
    c.fillStyle = "#4a3018"; c.fillRect(sx + 18, shelfY + 14, 12, 22);
    c.fillRect(sx + 288, shelfY + 14, 12, 22);
  }
  const jarCols = ["#7fb069", "#d84f4f", "#e8b64c", "#5d8aa8", "#b8578a"];
  for (let i = 0; i < 5; i++) {
    const jx = sx + 24 + i * 60;
    c.fillStyle = jarCols[i]; rr(c, jx, sy + 14, 40, 52, 8); c.fill();
    c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(jx + 7, sy + 20, 9, 38);
    c.fillStyle = "#33241a"; c.fillRect(jx + 4, sy + 6, 32, 10);
  }
  for (let i = 0; i < 3; i++) {
    const tx = sx + 24 + i * 62;
    c.fillStyle = ["#c96f4a", "#4a7a8c", "#8c6d3a"][i];
    rr(c, tx, sy + 98, 46, 48, 6); c.fill();
    c.fillStyle = "#f2e6c8"; c.fillRect(tx + 6, sy + 112, 34, 18);
  }
  if (!s.flags.gotWick) {
    glow(c, sx + 262, sy + 118, 58, "rgba(255,220,150,0.7)", 0.55);
    drawItemIcon(c, "wick", sx + 262, sy + 118, 76);
    c.fillStyle = "#f2e6c8"; c.font = "bold 13px Georgia";
    c.fillText("WICKS", sx + 262, sy + 168);
  }
  // fishing net over crates; crank glints beneath until taken
  const nx = 772, ny = 402;
  c.fillStyle = "#7a5a38"; c.fillRect(nx + 30, ny + 58, 190, 76);
  c.strokeStyle = "#543d24"; c.lineWidth = 4; c.strokeRect(nx + 30, ny + 58, 190, 76);
  c.fillStyle = "#8a6844"; c.fillRect(nx + 70, ny + 8, 130, 58);
  c.strokeRect(nx + 70, ny + 8, 130, 58);
  if (!s.flags.gotCrank) {
    const glint = 0.55 + 0.45 * Math.sin(t * 3.2);
    glow(c, nx + 196, ny + 96, 52, "rgba(255,225,150,0.85)", glint * 0.8);
    drawItemIcon(c, "crank", nx + 196, ny + 96, 58);
  }
  if (!s.flags.netMoved) {
    c.strokeStyle = "rgba(190,210,190,0.75)"; c.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      c.beginPath(); c.moveTo(nx + i * 30, ny - 6);
      c.quadraticCurveTo(nx + i * 30 + 16, ny + 70, nx + i * 30 - 6, ny + 140); c.stroke();
      c.beginPath(); c.moveTo(nx - 8, ny + i * 17);
      c.quadraticCurveTo(nx + 120, ny + i * 17 + 18, nx + 248, ny + i * 17 - 4); c.stroke();
    }
    c.fillStyle = "#d8cfb8";
    for (let i = 0; i < 6; i++) { ell(c, nx + 12 + i * 46, ny + 138, 7, 7); c.fill(); }
  }
  // Biscuit the cat on a rug, tail flicking
  const catX = 1128, catY = 478;
  c.fillStyle = "#7a3b4a"; ell(c, catX, catY + 26, 96, 20); c.fill();
  c.strokeStyle = "#c9a45c"; c.lineWidth = 3; ell(c, catX, catY + 26, 78, 14); c.stroke();
  c.fillStyle = "#e08a4c";
  ell(c, catX, catY, 52, 30); c.fill();
  ell(c, catX - 44, catY - 22, 25, 23); c.fill();
  poly(c, [[catX - 64, catY - 36], [catX - 60, catY - 58], [catX - 46, catY - 42]]); c.fill();
  poly(c, [[catX - 36, catY - 42], [catX - 28, catY - 60], [catX - 20, catY - 38]]); c.fill();
  c.strokeStyle = "#b85f2e"; c.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    c.beginPath(); c.moveTo(catX - 8 + i * 20, catY - 26);
    c.quadraticCurveTo(catX + i * 20, catY, catX - 8 + i * 20, catY + 24); c.stroke();
  }
  const flick = Math.sin(t * 2.2) * 14;
  c.strokeStyle = "#e08a4c"; c.lineWidth = 11; c.lineCap = "round";
  c.beginPath(); c.moveTo(catX + 48, catY + 8);
  c.quadraticCurveTo(catX + 92, catY - 6, catX + 88, catY - 40 + flick); c.stroke();
  c.lineCap = "butt";
  c.fillStyle = "#2e2115";
  ell(c, catX - 52, catY - 24, 3.4, 4.6); c.fill(); ell(c, catX - 36, catY - 24, 3.4, 4.6); c.fill();
  c.fillStyle = "#d86a7a"; poly(c, [[catX - 47, catY - 15], [catX - 41, catY - 15], [catX - 44, catY - 10]]); c.fill();
  c.fillStyle = "#f2e6c8"; c.font = "bold 13px Georgia";
  c.fillText("BISCUIT", catX, catY + 58);
}

function paintLampScene(c, t, s) {
  const dawn = s.flags.lit;
  vgrad(c, 0, 0, 1280, 560, [[0, "#2a3440"], [0.75, "#3d4652"], [1, "#232b34"]]);
  // riveted iron wall panels
  c.strokeStyle = "rgba(12,16,22,0.6)"; c.lineWidth = 3;
  for (let x = 0; x <= 1280; x += 160) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 505); c.stroke(); }
  c.fillStyle = "#171d24"; c.fillRect(0, 505, 1280, 55);
  c.fillStyle = "rgba(200,215,230,0.14)";
  for (let x = 24; x < 1280; x += 80) for (let y = 28; y < 500; y += 92) {
    ell(c, x, y, 3.4, 3.4); c.fill();
  }
  // gallery window: sea, reef, and the Aurora waiting
  const gx = 64, gy = 104, gw = 292, gh = 262;
  c.save(); rr(c, gx, gy, gw, gh, 26); c.clip();
  paintSky(c, t, dawn);
  paintSea(c, t, dawn, 300);
  c.restore();
  c.strokeStyle = "#10161e"; c.lineWidth = 12; rr(c, gx, gy, gw, gh, 26); c.stroke();
  c.lineWidth = 6;
  c.beginPath(); c.moveTo(gx + gw / 2, gy); c.lineTo(gx + gw / 2, gy + gh); c.stroke();
  if (dawn) glow(c, gx + gw / 2, gy + gh / 2, 240, "rgba(255,190,110,0.55)", 0.5);
  // the great lamp: fresnel rings around the flame
  const lx = 640, ly = 258;
  if (s.flags.lit) glow(c, lx, ly, 360, "rgba(255,205,110,0.85)", 0.8);
  else glow(c, lx, ly, 200, "rgba(160,190,215,0.4)", 0.4);
  // pedestal + reservoir
  c.fillStyle = "#3a4652"; poly(c, [[lx - 130, 505], [lx - 86, 408], [lx + 86, 408], [lx + 130, 505]]); c.fill();
  c.fillStyle = "#2a343f"; c.fillRect(lx - 150, 496, 300, 16);
  c.fillStyle = s.flags.oilIn ? "#e8b64c" : "#54626e";
  rr(c, lx - 92, 428, 184, 52, 12); c.fill();
  c.strokeStyle = "#c9a45c"; c.lineWidth = 4; rr(c, lx - 92, 428, 184, 52, 12); c.stroke();
  c.fillStyle = "#1c242e"; c.font = "bold 16px Georgia"; c.textAlign = "center";
  c.fillText(s.flags.oilIn ? "OIL ✓ FULL" : "OIL RESERVOIR", lx, 460);
  // glass chamber
  const glass = c.createRadialGradient(lx, ly, 20, lx, ly, 190);
  if (s.flags.lit) { glass.addColorStop(0, "#fff8dc"); glass.addColorStop(0.55, "#ffd98c"); glass.addColorStop(1, "#e08a3c"); }
  else { glass.addColorStop(0, "#f7e3b0"); glass.addColorStop(0.55, "#c9a86a"); glass.addColorStop(1, "#7a6238"); }
  c.fillStyle = glass; rr(c, lx - 158, ly - 168, 316, 322, 34); c.fill();
  // fresnel rings
  c.save(); rr(c, lx - 158, ly - 168, 316, 322, 34); c.clip();
  for (let i = 0; i < 9; i++) {
    const ry = ly - 150 + i * 38;
    c.fillStyle = i % 2 ? "rgba(255,255,255,0.13)" : "rgba(90,60,20,0.10)";
    c.fillRect(lx - 158, ry, 316, 19);
  }
  c.fillStyle = "rgba(255,255,255,0.28)"; c.fillRect(lx - 128, ly - 168, 34, 322);
  c.restore();
  c.strokeStyle = "#141c24"; c.lineWidth = 9; rr(c, lx - 158, ly - 168, 316, 322, 34); c.stroke();
  c.beginPath(); c.moveTo(lx, ly - 168); c.lineTo(lx, ly + 154); c.stroke();
  // burner + wick + flame
  c.fillStyle = "#8c6d3a"; poly(c, [[lx - 44, ly + 154], [lx - 26, ly + 84], [lx + 26, ly + 84], [lx + 44, ly + 154]]); c.fill();
  if (s.flags.wickIn) {
    c.fillStyle = "#f2e6c8"; rr(c, lx - 13, ly + 44, 26, 46, 8); c.fill();
    c.fillStyle = "#33241a"; c.fillRect(lx - 13, ly + 44, 26, 9);
  }
  if (s.flags.lit) {
    const fl = Math.sin(t * 11) * 6;
    const fg = c.createRadialGradient(lx, ly + 6, 4, lx, ly + 6, 78);
    fg.addColorStop(0, "#fffbe8"); fg.addColorStop(0.45, "#ffd98c"); fg.addColorStop(1, "rgba(240,130,40,0)");
    c.fillStyle = fg;
    poly(c, [[lx - 30, ly + 48], [lx + fl, ly - 74], [lx + 30, ly + 48]]); c.fill();
    ell(c, lx, ly + 12, 34, 46); c.fill();
    // beam through the gallery
    c.save(); c.globalAlpha = 0.30; c.fillStyle = "#ffe9ae";
    const sweep = Math.sin(t * 0.55) * 60;
    poly(c, [[lx - 120, ly], [gx + 10, gy + 60 + sweep], [gx + 10, gy + 210 + sweep]]); c.fill();
    c.restore();
  }
  // shutter slats, open or closed
  c.fillStyle = "#22303c";
  if (!s.flags.shutterOpen) {
    for (let i = 0; i < 7; i++) c.fillRect(lx - 158, ly - 168 + i * 47, 316, 30);
    c.fillStyle = "#e8dcc0"; c.font = "bold 17px Georgia";
    c.fillText("SHUTTERS CLOSED", lx, ly - 182);
  } else {
    c.fillRect(lx - 158, ly - 168, 316, 26); c.fillRect(lx - 158, ly + 128, 316, 26);
  }
  // cap + vent
  poly(c, [[lx - 178, ly - 172], [lx, ly - 246], [lx + 178, ly - 172]]);
  c.fillStyle = "#8c322c"; c.fill();
  c.fillStyle = "#5d211c"; c.fillRect(lx - 16, ly - 268, 32, 30);
  // shutter wheel + crank socket
  const wx = 982, wy = 398;
  c.strokeStyle = "#c9a45c"; c.lineWidth = 13;
  c.beginPath(); c.arc(wx, wy, 86, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 9;
  const rot = s.flags.shutterOpen ? 0.9 : 0.15;
  for (let i = 0; i < 4; i++) {
    const a = rot + i * Math.PI / 2;
    c.beginPath(); c.moveTo(wx, wy);
    c.lineTo(wx + Math.cos(a) * 86, wy + Math.sin(a) * 86); c.stroke();
    c.fillStyle = "#8c6d3a";
    ell(c, wx + Math.cos(a) * 86, wy + Math.sin(a) * 86, 13, 13); c.fill();
  }
  c.fillStyle = "#33424e"; ell(c, wx, wy, 26, 26); c.fill();
  c.strokeStyle = "#c9a45c"; c.lineWidth = 4; ell(c, wx, wy, 26, 26); c.stroke();
  if (s.flags.crankOn) drawItemIcon(c, "crank", wx + 44, wy + 30, 74);
  c.fillStyle = "#e8dcc0"; c.font = "bold 15px Georgia";
  c.fillText("SHUTTER WHEEL", wx, wy + 124);
  // logbook desk
  const dx = 196, dy = 452;
  c.fillStyle = "#4a3421"; c.fillRect(dx, dy, 196, 16);
  c.fillRect(dx + 14, dy + 16, 14, 44); c.fillRect(dx + 168, dy + 16, 14, 44);
  c.fillStyle = "#f2e6c8"; rr(c, dx + 34, dy - 34, 128, 36, 5); c.fill();
  c.strokeStyle = "#8c6d3a"; c.lineWidth = 3; rr(c, dx + 34, dy - 34, 128, 36, 5); c.stroke();
  c.beginPath(); c.moveTo(dx + 98, dy - 34); c.lineTo(dx + 98, dy + 2); c.stroke();
  c.strokeStyle = "rgba(70,50,30,0.65)"; c.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    c.beginPath(); c.moveTo(dx + 46, dy - 24 + i * 9); c.lineTo(dx + 90, dy - 24 + i * 9); c.stroke();
    c.beginPath(); c.moveTo(dx + 106, dy - 24 + i * 9); c.lineTo(dx + 150, dy - 24 + i * 9); c.stroke();
  }
  glow(c, dx + 176, dy - 30, 62, "rgba(255,200,110,0.75)", 0.6);
  c.fillStyle = "#ffd98c"; rr(c, dx + 166, dy - 48, 20, 34, 6); c.fill();
  c.strokeStyle = "#33241a"; c.lineWidth = 3; rr(c, dx + 166, dy - 48, 20, 34, 6); c.stroke();
  // stairs door
  c.fillStyle = "#2e3d49"; rr(c, 1136, 330, 104, 212, 10); c.fill();
  c.strokeStyle = "#c9a45c"; c.lineWidth = 3; rr(c, 1136, 330, 104, 212, 10); c.stroke();
  c.fillStyle = "#e8c97a"; ell(c, 1158, 442, 6, 6); c.fill();
  c.fillStyle = "#e8dcc0"; c.font = "bold 14px Georgia";
  c.fillText("STAIRS", 1188, 362);
  // readiness ticks over the lamp
  const checks = [
    ["WICK", s.flags.wickIn], ["OIL", s.flags.oilIn],
    ["SHUTTER", s.flags.shutterOpen], ["FLAME", s.flags.lit],
  ];
  checks.forEach(([label, ok], i) => {
    const cx = lx - 150 + i * 100, cy = 44;
    c.fillStyle = ok ? "#3f7a4a" : "rgba(20,28,36,0.85)";
    rr(c, cx - 44, cy - 17, 88, 34, 17); c.fill();
    c.strokeStyle = ok ? "#a8e0c8" : "#7fa3b8"; c.lineWidth = 2;
    rr(c, cx - 44, cy - 17, 88, 34, 17); c.stroke();
    c.fillStyle = "#f2f6f8"; c.font = "bold 14px Georgia";
    c.fillText((ok ? "✓ " : "· ") + label, cx, cy + 5);
  });
}

function drawMira(c, x, y, scale, face, walkPhase, moving) {
  const h = 196 * scale;
  c.save(); c.translate(x, y); c.scale(face * scale, scale);
  // shadow
  c.fillStyle = "rgba(0,0,0,0.35)"; ell(c, 0, 4, 44, 10); c.fill();
  const swing = moving ? Math.sin(walkPhase) * 17 : 0;
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 5 : Math.sin(walkPhase * 0.4) * 1.6;
  c.translate(0, -bob);
  // legs + boots
  c.strokeStyle = "#2e4a5e"; c.lineWidth = 17; c.lineCap = "round";
  c.beginPath(); c.moveTo(-8, -72); c.lineTo(-10 + swing, -16); c.stroke();
  c.beginPath(); c.moveTo(10, -72); c.lineTo(12 - swing, -16); c.stroke();
  c.fillStyle = "#8c322c";
  rr(c, -24 + swing, -20, 32, 17, 6); c.fill();
  rr(c, -2 - swing, -20, 32, 17, 6); c.fill();
  // yellow raincoat, flared
  const coat = c.createLinearGradient(0, -168, 0, -58);
  coat.addColorStop(0, "#f7c948"); coat.addColorStop(1, "#e09a26");
  c.fillStyle = coat;
  poly(c, [[-30, -158], [30, -158], [46, -58], [-46, -58]]); c.fill();
  c.fillStyle = "rgba(120,70,10,0.35)";
  poly(c, [[16, -158], [30, -158], [46, -58], [24, -58]]); c.fill();
  c.strokeStyle = "#b87718"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, -156); c.lineTo(0, -60); c.stroke();
  c.fillStyle = "#7a4d10";
  for (let i = 0; i < 3; i++) { ell(c, 0, -138 + i * 26, 4, 4); c.fill(); }
  c.fillStyle = "#c9851e"; c.fillRect(-40, -92, 80, 9);
  // arms
  c.strokeStyle = "#eda92e"; c.lineWidth = 16;
  c.beginPath(); c.moveTo(-26, -146); c.lineTo(-42 - swing * 0.7, -88); c.stroke();
  c.beginPath(); c.moveTo(26, -146); c.lineTo(42 + swing * 0.7, -88); c.stroke();
  c.fillStyle = "#f2c49b";
  ell(c, -43 - swing * 0.7, -84, 9, 9); c.fill();
  ell(c, 43 + swing * 0.7, -84, 9, 9); c.fill();
  // red scarf streaming
  c.fillStyle = "#c93b3b";
  rr(c, -24, -166, 48, 17, 8); c.fill();
  poly(c, [[-20, -156], [-58, -138 + Math.sin(walkPhase * 1.3) * 6], [-16, -132]]); c.fill();
  // head, hair bun, face
  c.fillStyle = "#f2c49b"; ell(c, 2, -188, 27, 30); c.fill();
  c.fillStyle = "#3a2418";
  c.beginPath(); c.arc(0, -196, 28, Math.PI * 0.95, Math.PI * 2.05); c.fill();
  ell(c, -24, -214, 13, 13); c.fill();
  poly(c, [[-28, -196], [-30, -158], [-14, -162], [-14, -196]]); c.fill();
  c.fillStyle = "#2e2115";
  ell(c, 13, -188, 3.4, 4.6); c.fill(); ell(c, -6, -188, 3.4, 4.6); c.fill();
  c.strokeStyle = "#a85f3a"; c.lineWidth = 3;
  c.beginPath(); c.arc(4, -176, 9, 0.25, Math.PI - 0.7); c.stroke();
  c.fillStyle = "rgba(240,140,120,0.55)";
  ell(c, 20, -178, 7, 5); c.fill(); ell(c, -14, -178, 7, 5); c.fill();
  c.restore();
  return h;
}

function drawBram(c, x, y, t) {
  c.save(); c.translate(x, y);
  c.fillStyle = "rgba(0,0,0,0.35)"; ell(c, 0, 4, 46, 10); c.fill();
  const sway = Math.sin(t * 0.9) * 2;
  c.translate(sway, 0);
  // boots + trousers
  c.strokeStyle = "#33424e"; c.lineWidth = 18; c.lineCap = "round";
  c.beginPath(); c.moveTo(-11, -76); c.lineTo(-13, -16); c.stroke();
  c.beginPath(); c.moveTo(13, -76); c.lineTo(15, -16); c.stroke();
  c.fillStyle = "#241708";
  rr(c, -28, -20, 34, 17, 6); c.fill(); rr(c, 2, -20, 34, 17, 6); c.fill();
  // long blue keeper coat
  const coat = c.createLinearGradient(0, -172, 0, -56);
  coat.addColorStop(0, "#2e5d7a"); coat.addColorStop(1, "#1d3d52");
  c.fillStyle = coat;
  poly(c, [[-34, -166], [34, -166], [48, -56], [-48, -56]]); c.fill();
  c.fillStyle = "#c9a45c"; c.fillRect(-42, -100, 84, 8);
  c.fillStyle = "#e8c97a";
  for (let i = 0; i < 3; i++) { ell(c, 0, -148 + i * 24, 4.4, 4.4); c.fill(); }
  // arm with lantern, arm on cane
  c.strokeStyle = "#2e5d7a"; c.lineWidth = 17;
  c.beginPath(); c.moveTo(30, -154); c.lineTo(58, -104); c.stroke();
  c.beginPath(); c.moveTo(-30, -154); c.lineTo(-52, -96); c.stroke();
  c.fillStyle = "#e8b58c"; ell(c, 59, -100, 9, 9); c.fill(); ell(c, -53, -92, 9, 9); c.fill();
  c.strokeStyle = "#7a5a34"; c.lineWidth = 7;
  c.beginPath(); c.moveTo(-53, -92); c.lineTo(-60, 0); c.stroke();
  glow(c, 66, -66, 96, "rgba(255,195,105,0.85)", 0.75);
  c.strokeStyle = "#33241a"; c.lineWidth = 4;
  c.beginPath(); c.moveTo(59, -98); c.lineTo(66, -88); c.stroke();
  c.fillStyle = "#ffd98c"; rr(c, 50, -88, 32, 44, 8); c.fill();
  c.strokeStyle = "#33241a"; rr(c, 50, -88, 32, 44, 8); c.stroke();
  c.beginPath(); c.moveTo(66, -88); c.lineTo(66, -44); c.stroke();
  // head, great grey beard, keeper cap
  c.fillStyle = "#e8b58c"; ell(c, 0, -192, 27, 29); c.fill();
  c.fillStyle = "#d8dde2";
  poly(c, [[-26, -188], [26, -188], [18, -128], [0, -112], [-18, -128]]); c.fill();
  c.fillStyle = "rgba(140,150,160,0.6)";
  poly(c, [[4, -188], [26, -188], [18, -128], [6, -116]]); c.fill();
  c.fillStyle = "#2e2115";
  ell(c, 11, -196, 3.4, 4.4); c.fill(); ell(c, -11, -196, 3.4, 4.4); c.fill();
  c.strokeStyle = "#d8dde2"; c.lineWidth = 6; c.lineCap = "round";
  c.beginPath(); c.moveTo(-18, -206); c.lineTo(-4, -208); c.stroke();
  c.beginPath(); c.moveTo(4, -208); c.lineTo(18, -206); c.stroke();
  c.fillStyle = "#1d3d52";
  c.beginPath(); c.arc(0, -208, 29, Math.PI, 0); c.fill();
  c.fillRect(-36, -212, 72, 9);
  c.fillStyle = "#c9a45c"; ell(c, 0, -224, 7, 7); c.fill();
  c.restore();
}

function drawItemIcon(c, id, x, y, size) {
  const u = size / 64;
  c.save(); c.translate(x, y); c.scale(u, u);
  if (id === "key") {
    c.strokeStyle = "#e8c97a"; c.lineWidth = 8; c.lineCap = "round";
    c.beginPath(); c.arc(-14, -12, 14, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(-4, -2); c.lineTo(24, 24); c.stroke();
    c.lineWidth = 7;
    c.beginPath(); c.moveTo(14, 14); c.lineTo(26, 6); c.stroke();
    c.beginPath(); c.moveTo(22, 22); c.lineTo(32, 13); c.stroke();
    c.strokeStyle = "rgba(255,255,255,0.6)"; c.lineWidth = 3;
    c.beginPath(); c.arc(-18, -17, 8, Math.PI * 0.8, Math.PI * 1.5); c.stroke();
  } else if (id === "can" || id === "fullcan") {
    c.fillStyle = id === "fullcan" ? "#b87718" : "#7a8a96";
    poly(c, [[-20, 26], [-14, -14], [10, -14], [22, 26]]); c.fill();
    c.strokeStyle = id === "fullcan" ? "#e8b64c" : "#aebec9"; c.lineWidth = 5;
    c.beginPath(); c.moveTo(8, -14); c.lineTo(28, -30); c.stroke();
    c.beginPath(); c.arc(-16, -2, 12, Math.PI * 0.5, Math.PI * 1.6); c.stroke();
    c.fillStyle = "#33424e"; c.fillRect(-12, -22, 18, 10);
    if (id === "fullcan") {
      c.fillStyle = "#ffd98c"; ell(c, 2, 6, 11, 13); c.fill();
      c.fillStyle = "#7a4d10"; c.font = "bold 13px Georgia"; c.textAlign = "center";
      c.fillText("OIL", 2, 11);
    }
  } else if (id === "matches") {
    c.fillStyle = "#b8433a"; rr(c, -28, -16, 56, 36, 5); c.fill();
    c.fillStyle = "#f2e6c8"; rr(c, -28, -16, 56, 15, 5); c.fill();
    c.fillStyle = "#7a2a24"; c.font = "bold 11px Georgia"; c.textAlign = "center";
    c.fillText("MATCHES", 0, 13);
    c.strokeStyle = "#e8cf9a"; c.lineWidth = 5; c.lineCap = "round";
    c.beginPath(); c.moveTo(8, -14); c.lineTo(24, -34); c.stroke();
    c.fillStyle = "#e08a3c"; ell(c, 26, -37, 7, 9); c.fill();
    c.fillStyle = "#ffe9ae"; ell(c, 26, -39, 3.6, 5); c.fill();
  } else if (id === "wick") {
    c.fillStyle = "#f2e6c8"; ell(c, 0, 2, 26, 24); c.fill();
    c.strokeStyle = "#c9b489"; c.lineWidth = 4;
    ell(c, 0, 2, 18, 16); c.stroke(); ell(c, 0, 2, 10, 9); c.stroke();
    c.strokeStyle = "#e8dcc0"; c.lineWidth = 9; c.lineCap = "round";
    c.beginPath(); c.moveTo(16, 16); c.quadraticCurveTo(34, 24, 30, 34); c.stroke();
    c.fillStyle = "#8c6d3a"; ell(c, 0, 2, 4.5, 4.5); c.fill();
  } else if (id === "crank") {
    c.strokeStyle = "#c9a45c"; c.lineWidth = 9; c.lineCap = "round";
    c.beginPath(); c.moveTo(-24, 22); c.lineTo(-2, 0); c.lineTo(20, 0); c.stroke();
    c.strokeStyle = "#8c6d3a"; c.lineWidth = 13;
    c.beginPath(); c.moveTo(20, 0); c.lineTo(20, -24); c.stroke();
    c.fillStyle = "#5d422a"; ell(c, -24, 22, 10, 10); c.fill();
    c.fillStyle = "#e8c97a"; ell(c, -24, 22, 4.5, 4.5); c.fill();
  } else if (id === "rag") {
    c.fillStyle = "#7a9a8c";
    poly(c, [[-26, -14], [8, -24], [28, -4], [16, 24], [-18, 20], [-30, 2]]); c.fill();
    c.strokeStyle = "rgba(40,70,60,0.6)"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-20, -8); c.quadraticCurveTo(0, 4, 20, -2); c.stroke();
    c.beginPath(); c.moveTo(-14, 12); c.quadraticCurveTo(4, 18, 16, 12); c.stroke();
    c.fillStyle = "rgba(232,182,76,0.75)"; ell(c, 6, 2, 9, 7); c.fill();
  }
  c.restore();
}
