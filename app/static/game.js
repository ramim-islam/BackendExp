// Catch My Heart: a two-player co-op game for a couple.
// Player 1 (her): A / D     Player 2 (him): ← / →
// Touch: drag on the screen; each finger grabs the nearest character.

const CONFIG = {
  herName: "Her",
  himName: "Him",
  lives: 5,
};

const W = 800;
const H = 600;
const GROUND = H - 50;
const HEAD_R = 34;
const PLAYER_Y = GROUND - 92; // head centre
const SPEED = 430;
const TOGETHER_DIST = 95;

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H) * 0.98;
  const dpr = window.devicePixelRatio || 1;
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
  canvas.width = Math.round(W * scale * dpr);
  canvas.height = Math.round(H * scale * dpr);
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
}
addEventListener("resize", resize);
resize();

function loadImage(src) {
  const img = new Image();
  img.src = src;
  return img;
}

const her = {
  name: CONFIG.herName,
  img: loadImage("/static/img/her.png"),
  x: W * 0.35,
  dir: 0,
  target: null,
  walk: 0,
  jacket: "#26222b",
  shirt: null,
  ring: "#ff7aa8",
};
const him = {
  name: CONFIG.himName,
  img: loadImage("/static/img/him.png"),
  x: W * 0.65,
  dir: 0,
  target: null,
  walk: 0,
  jacket: "#2b2530",
  shirt: "#a8435a",
  ring: "#7ac8ff",
};
const players = [her, him];

let state = "menu"; // menu | play | paused | over
let score = 0;
let lives = CONFIG.lives;
let best = Number(localStorage.getItem("catch-my-heart-best") || 0);
let items = [];
let particles = [];
let popups = [];
let spawnTimer = 0;
let elapsed = 0;
let shake = 0;

// ---------- sound ----------
let audio = null;
function beep(freq, dur = 0.12, type = "sine", vol = 0.15) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + dur);
  } catch (_) {
    /* audio unavailable */
  }
}
const sfx = {
  catch: () => beep(660 + Math.random() * 120, 0.1),
  gold: () => { beep(880, 0.1); setTimeout(() => beep(1320, 0.15), 80); },
  hurt: () => beep(140, 0.3, "sawtooth", 0.12),
  miss: () => beep(240, 0.15, "triangle", 0.1),
};

// ---------- input ----------
const keys = new Set();
addEventListener("keydown", (e) => {
  keys.add(e.key.toLowerCase());
  if (["arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) e.preventDefault();
  if (e.key === " " || e.key === "Enter") primaryAction();
  if (e.key.toLowerCase() === "p" || e.key === "Escape") togglePause();
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

function toGameX(clientX) {
  const rect = canvas.getBoundingClientRect();
  return ((clientX - rect.left) / rect.width) * W;
}

const touchOwner = new Map();
canvas.addEventListener("touchstart", (e) => {
  e.preventDefault();
  if (state !== "play") { primaryAction(); return; }
  for (const t of e.changedTouches) {
    const x = toGameX(t.clientX);
    const taken = new Set(touchOwner.values());
    const free = players.filter((p) => !taken.has(p));
    const pool = free.length ? free : players;
    const p = pool.reduce((a, b) => (Math.abs(a.x - x) < Math.abs(b.x - x) ? a : b));
    touchOwner.set(t.identifier, p);
    p.target = x;
  }
}, { passive: false });
canvas.addEventListener("touchmove", (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    const p = touchOwner.get(t.identifier);
    if (p) p.target = toGameX(t.clientX);
  }
}, { passive: false });
function endTouch(e) {
  for (const t of e.changedTouches) {
    const p = touchOwner.get(t.identifier);
    if (p) p.target = null;
    touchOwner.delete(t.identifier);
  }
}
canvas.addEventListener("touchend", endTouch);
canvas.addEventListener("touchcancel", endTouch);
canvas.addEventListener("mousedown", () => { if (state !== "play") primaryAction(); });

function primaryAction() {
  if (state === "menu" || state === "over") startGame();
  else if (state === "paused") state = "play";
}
function togglePause() {
  if (state === "play") state = "paused";
  else if (state === "paused") state = "play";
}

// ---------- game logic ----------
function startGame() {
  score = 0;
  lives = CONFIG.lives;
  items = [];
  particles = [];
  popups = [];
  spawnTimer = 0.6;
  elapsed = 0;
  her.x = W * 0.35;
  him.x = W * 0.65;
  state = "play";
  beep(520, 0.1); setTimeout(() => beep(780, 0.15), 100);
}

function level() {
  return 1 + Math.floor(score / 25);
}

function together() {
  return Math.abs(her.x - him.x) < TOGETHER_DIST;
}

function spawnItem() {
  const lv = level();
  const r = Math.random();
  const cloudChance = Math.min(0.12 + lv * 0.03, 0.35);
  let type = "heart";
  if (r < 0.06) type = "gold";
  else if (r < 0.06 + cloudChance) type = "cloud";
  items.push({
    type,
    x: 30 + Math.random() * (W - 60),
    y: -30,
    vy: 120 + lv * 18 + Math.random() * 60,
    sway: Math.random() * Math.PI * 2,
    r: type === "cloud" ? 26 : type === "gold" ? 20 : 16,
  });
}

function burst(x, y, color, n = 12) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 60 + Math.random() * 180;
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: 0.8, color });
  }
}

function popup(x, y, text, color) {
  popups.push({ x, y, text, color, life: 1 });
}

function loseLife(x, y) {
  lives -= 1;
  shake = 0.3;
  if (lives <= 0) {
    state = "over";
    if (score > best) {
      best = score;
      localStorage.setItem("catch-my-heart-best", String(best));
    }
  }
}

function updatePlayer(p, left, right, dt) {
  let dir = 0;
  if (keys.has(left)) dir -= 1;
  if (keys.has(right)) dir += 1;
  if (dir === 0 && p.target !== null) {
    const d = p.target - p.x;
    if (Math.abs(d) > 4) dir = Math.sign(d) * Math.min(1, Math.abs(d) / 40);
  }
  p.dir = dir;
  p.x = Math.max(HEAD_R + 6, Math.min(W - HEAD_R - 6, p.x + dir * SPEED * dt));
  p.walk += Math.abs(dir) * dt * 14;
}

function catches(p, it) {
  const dx = it.x - p.x;
  const dy = it.y - (PLAYER_Y + 20);
  return Math.abs(dx) < HEAD_R + it.r * 0.7 && Math.abs(dy) < 60 + it.r * 0.5;
}

function update(dt) {
  elapsed += dt;
  updatePlayer(her, "a", "d", dt);
  updatePlayer(him, "arrowleft", "arrowright", dt);

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnItem();
    spawnTimer = Math.max(0.35, 1.1 - level() * 0.07) * (0.7 + Math.random() * 0.6);
  }

  const bonus = together() ? 2 : 1;
  for (const it of items) {
    it.y += it.vy * dt;
    it.sway += dt * 2;
    it.x += Math.sin(it.sway) * 20 * dt;

    const catcher = players.find((p) => catches(p, it));
    if (catcher) {
      it.dead = true;
      if (it.type === "cloud") {
        sfx.hurt();
        burst(it.x, it.y, "#8a93a6", 16);
        popup(it.x, it.y, "Ouch!", "#cfd6e6");
        loseLife();
      } else {
        const pts = (it.type === "gold" ? 5 : 1) * bonus;
        score += pts;
        it.type === "gold" ? sfx.gold() : sfx.catch();
        burst(it.x, it.y, it.type === "gold" ? "#ffd34d" : "#ff4f81");
        popup(it.x, it.y - 20, `+${pts}`, it.type === "gold" ? "#ffd34d" : "#ffffff");
      }
    } else if (it.y > GROUND + 10) {
      it.dead = true;
      if (it.type !== "cloud") {
        sfx.miss();
        burst(it.x, GROUND, "#7a3346", 8);
        popup(it.x, GROUND - 20, "Missed!", "#ffb3c6");
        loseLife();
      }
    }
  }
  items = items.filter((i) => !i.dead);
}

function updateEffects(dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 400 * dt;
    p.life -= dt;
  }
  particles = particles.filter((p) => p.life > 0);
  for (const p of popups) {
    p.y -= 50 * dt;
    p.life -= dt;
  }
  popups = popups.filter((p) => p.life > 0);
  shake = Math.max(0, shake - dt);
}

// ---------- drawing ----------
function heartPath(x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 1.1, y - s * 0.4, x - s * 0.5, y - s * 1.1, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.5, y - s * 1.1, x + s * 1.1, y - s * 0.4, x, y + s * 0.35);
  ctx.closePath();
}

function drawHeart(x, y, s, color, glow) {
  ctx.save();
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 18; }
  heartPath(x, y + s * 0.3, s * 1.2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.beginPath();
  ctx.ellipse(x - s * 0.35, y - s * 0.25, s * 0.18, s * 0.1, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloud(x, y, r) {
  ctx.fillStyle = "#5d6475";
  for (const [dx, dy, rr] of [[-r * 0.6, 4, r * 0.6], [0, -4, r * 0.75], [r * 0.6, 4, r * 0.6]]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, rr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#ffd34d";
  ctx.beginPath();
  ctx.moveTo(x - 2, y + 8);
  ctx.lineTo(x - 10, y + 26);
  ctx.lineTo(x - 1, y + 24);
  ctx.lineTo(x - 6, y + 40);
  ctx.lineTo(x + 9, y + 18);
  ctx.lineTo(x + 1, y + 20);
  ctx.lineTo(x + 6, y + 8);
  ctx.closePath();
  ctx.fill();
}

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#ffb7a1");
  g.addColorStop(0.55, "#ffd9c2");
  g.addColorStop(1, "#ffe9d6");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // sun
  ctx.fillStyle = "rgba(255,255,240,0.8)";
  ctx.beginPath();
  ctx.arc(W * 0.18, 110, 60, 0, Math.PI * 2);
  ctx.fill();

  // park trees
  const t = elapsed;
  for (let i = 0; i < 7; i++) {
    const x = ((i * 137 + 40) % (W + 80)) - 40;
    const h = 120 + (i % 3) * 40;
    ctx.fillStyle = "#c98f86";
    ctx.fillRect(x - 5, GROUND - h, 10, h);
    ctx.fillStyle = i % 2 ? "rgba(140,170,120,0.75)" : "rgba(220,120,140,0.6)";
    ctx.beginPath();
    ctx.arc(x + Math.sin(t + i) * 2, GROUND - h, 48 + (i % 3) * 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // ground
  ctx.fillStyle = "#8fbf7a";
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = "#7aab66";
  ctx.fillRect(0, GROUND, W, 6);
}

function drawPlayer(p) {
  const x = p.x;
  const y = PLAYER_Y;
  const bob = Math.abs(Math.sin(p.walk)) * 4;
  const leg = Math.sin(p.walk) * 10 * Math.min(1, Math.abs(p.dir) + 0.0001);

  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.15)";
  ctx.beginPath();
  ctx.ellipse(x, GROUND + 4, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // legs
  ctx.strokeStyle = "#1c1a20";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 66 - bob);
  ctx.lineTo(x - 9 + leg, GROUND - 2);
  ctx.moveTo(x + 9, y + 66 - bob);
  ctx.lineTo(x + 9 - leg, GROUND - 2);
  ctx.stroke();

  // body (jacket)
  ctx.fillStyle = p.jacket;
  ctx.beginPath();
  ctx.moveTo(x - 20, y + 26 - bob);
  ctx.lineTo(x + 20, y + 26 - bob);
  ctx.lineTo(x + 26, y + 72 - bob);
  ctx.lineTo(x - 26, y + 72 - bob);
  ctx.closePath();
  ctx.fill();

  if (p.shirt) {
    // his maroon t-shirt under an open jacket
    ctx.fillStyle = p.shirt;
    ctx.beginPath();
    ctx.moveTo(x - 7, y + 28 - bob);
    ctx.lineTo(x + 7, y + 28 - bob);
    ctx.lineTo(x + 9, y + 72 - bob);
    ctx.lineTo(x - 9, y + 72 - bob);
    ctx.closePath();
    ctx.fill();
  } else {
    // her embroidered flowers
    for (const [fx, fy, c] of [[-10, 50, "#e88aa0"], [-2, 60, "#f0c070"], [-14, 63, "#5fb8a8"]]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x + fx, y + fy - bob, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // arms reach up a little while moving
  ctx.strokeStyle = p.jacket;
  ctx.lineWidth = 9;
  const arm = 6 + Math.abs(p.dir) * 8;
  ctx.beginPath();
  ctx.moveTo(x - 19, y + 32 - bob);
  ctx.lineTo(x - 30, y + 30 - arm - bob);
  ctx.moveTo(x + 19, y + 32 - bob);
  ctx.lineTo(x + 30, y + 30 - arm - bob);
  ctx.stroke();

  // head
  const hy = y - bob;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, hy, HEAD_R, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = "#e5c3a8";
  ctx.fill();
  ctx.clip();
  if (p.img.complete && p.img.naturalWidth) {
    ctx.drawImage(p.img, x - HEAD_R, hy - HEAD_R, HEAD_R * 2, HEAD_R * 2);
  }
  ctx.restore();
  ctx.strokeStyle = p.ring;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, hy, HEAD_R, 0, Math.PI * 2);
  ctx.stroke();

  // name tag
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText(p.name, x, GROUND + 26);
}

function drawTogether() {
  if (!together()) return;
  const x = (her.x + him.x) / 2;
  const pulse = 1 + Math.sin(elapsed * 8) * 0.12;
  drawHeart(x, PLAYER_Y - 58, 14 * pulse, "#ff4f81", "#ff4f81");
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#c2185b";
  ctx.fillText("Together ×2", x, PLAYER_Y - 80);
}

function drawItems() {
  for (const it of items) {
    if (it.type === "heart") drawHeart(it.x, it.y, it.r, "#ff4f81");
    else if (it.type === "gold") drawHeart(it.x, it.y, it.r, "#ffc93c", "#ffe08a");
    else drawCloud(it.x, it.y, it.r);
  }
}

function drawEffects() {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / 0.8);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center";
  ctx.font = "bold 20px system-ui, sans-serif";
  for (const p of popups) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 3;
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud() {
  ctx.textAlign = "left";
  ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillStyle = "#6b2140";
  ctx.fillText(`Score: ${score}`, 18, 36);
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText(`Best: ${best}   Level ${level()}`, 18, 58);
  for (let i = 0; i < CONFIG.lives; i++) {
    drawHeart(W - 28 - i * 32, 30, 11, i < lives ? "#ff4f81" : "rgba(107,33,64,0.25)");
  }
}

function panel(title, lines, sub) {
  ctx.fillStyle = "rgba(42,22,49,0.72)";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 52px system-ui, sans-serif";
  ctx.fillText(title, W / 2, 150);
  ctx.font = "18px system-ui, sans-serif";
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 395 + i * 28));
  if (sub) {
    ctx.font = "bold 22px system-ui, sans-serif";
    ctx.fillStyle = `rgba(255,214,228,${0.6 + Math.sin(elapsed * 4) * 0.4})`;
    ctx.fillText(sub, W / 2, 545);
  }
}

function drawFaces(y) {
  for (const [p, dx] of [[her, -60], [him, 60]]) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2 + dx, y, 56, 0, Math.PI * 2);
    ctx.clip();
    if (p.img.complete && p.img.naturalWidth) ctx.drawImage(p.img, W / 2 + dx - 56, y - 56, 112, 112);
    ctx.restore();
    ctx.strokeStyle = p.ring;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(W / 2 + dx, y, 56, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawHeart(W / 2, y + 52, 16 + Math.sin(elapsed * 5) * 2, "#ff4f81", "#ff4f81");
}

function draw() {
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * 12 * shake, (Math.random() - 0.5) * 12 * shake);
  drawBackground();
  drawItems();
  drawTogether();
  players.forEach(drawPlayer);
  drawEffects();
  ctx.restore();

  if (state !== "menu") drawHud();

  if (state === "menu") {
    panel("Catch My Heart", [
      `${her.name}: A / D        ${him.name}: ← / →`,
      "Catch the hearts, dodge the storm clouds.",
      "Stand close together to score double!",
    ], "Press Space or tap to start");
    drawFaces(260);
  } else if (state === "paused") {
    panel("Paused", ["Press P to keep playing"], "Space or tap to resume");
  } else if (state === "over") {
    const lines = [`You scored ${score} together.`];
    lines.push(score >= best && score > 0 ? "New best! 🎉" : `Best: ${best}`);
    panel("Game Over", lines, "Press Space or tap to play again");
    drawFaces(260);
  }
}

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state === "play") update(dt);
  else elapsed += dt;
  updateEffects(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
