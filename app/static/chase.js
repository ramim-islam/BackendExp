// Saint Martin Escape 3D
// She found out. She has a very big knife. Run along Saint Martin's beach.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const CONFIG = {
  herFace: "/static/img/her.png",
  himFace: "/static/img/him.png",
};

// ---------------------------------------------------------------- constants
const SHORE = 12; // average shoreline x (sea is at +x)
const MIN_X = -14;
const MAX_X = 24;
const CHUNK = 40;
const PR = 0.42; // character radius
const BASE_SPEED = 8;
const SPRINT_SPEED = 11.5;
const BOOST_SPEED = 13.5;
const GRAVITY = 30;
const JUMP_V = 10.5;
const CATCH_DIST = 1.3;

const CHASE_LINES = [
  "EI! DARAO!! 🔪",
  "Kothay palaccho?! Where are you running?!",
  "Who were you smiling at?!",
  "You said 5 minutes! It's been 3 hours!",
  "Why is your phone on silent?!",
  "I just want to TALK!",
  "Saint Martin was MY idea!",
  "You drank MY daab!",
  "Come back here, jaan!",
  "Who is 'Bhabi 2' in your phone?!",
  "You forgot our anniversary AGAIN!",
  "I made biryani and you ate outside?!",
  "Stop running, it's making me angrier!",
  "You liked HER photo?!",
];
const ROSE_LINES = [
  "A rose…? Aww. …STILL ANGRY!",
  "Hmph. Cute. Keep running.",
  "Flowers won't save you!",
  "Okay this is sweet… BUT NO!",
];
const CAUGHT_LINES = [
  "Now explain who 'Bhabi 2' is in your contacts.",
  "Should have remembered the anniversary.",
  "The biryani was for YOU, and you ate fuchka outside.",
  "Next time, reply to her messages within 2 minutes.",
  "\"I was just looking at the sea\" is not an excuse.",
  "She says: you're carrying all the bags back to Teknaf.",
  "No more solo trips to the tea stall. Ever.",
];

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
const TAU = Math.PI * 2;
const dampAngle = (a, b, l, dt) => {
  const d = ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  return a + d * (1 - Math.exp(-l * dt));
};
const $ = (id) => document.getElementById(id);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const isTouch = "ontouchstart" in window || matchMedia("(pointer: coarse)").matches;

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isTouch ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
$("stage").appendChild(renderer.domElement);

const scene = new THREE.Scene();
const FOG = 0xcdeef7;
scene.fog = new THREE.Fog(FOG, 70, 210);
scene.background = skyTexture();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 500);
camera.position.set(0, 4, 10);
const camLook = V3(0, 1.4, 0);

scene.add(new THREE.HemisphereLight(0xe3f6ff, 0xe9cf9f, 1.1));
const sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 150 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const SUN_OFFSET = V3(-30, 45, -25);

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------------------------------------------------------------- textures
function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}
function canvasTex(c, repeat) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}
function skyTexture() {
  const [c, g] = canvas(2, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#2f8fe0");
  gr.addColorStop(0.42, "#86cdf2");
  gr.addColorStop(0.58, "#cdeef7");
  gr.addColorStop(1, "#cdeef7");
  g.fillStyle = gr;
  g.fillRect(0, 0, 2, 512);
  return canvasTex(c);
}
function sandCanvas() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#f1d9a8";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle =
      Math.random() < 0.5
        ? `rgba(180,140,90,${Math.random() * 0.22})`
        : `rgba(255,250,235,${Math.random() * 0.35})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 1.5, 1 + Math.random() * 1.5);
  }
  g.strokeStyle = "rgba(195,160,105,0.16)";
  g.lineWidth = 2;
  for (let y = 0; y < 256; y += 16) {
    g.beginPath();
    for (let x = 0; x <= 256; x += 8) {
      const yy = y + Math.sin((x / 256) * Math.PI * 4 + y) * 3;
      x ? g.lineTo(x, yy) : g.moveTo(x, yy);
    }
    g.stroke();
  }
  return c;
}
function radialTex(inner, outer) {
  const [c, g] = canvas(64, 64);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner);
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return canvasTex(c);
}
function emojiTex(ch, size = 128) {
  const [c, g] = canvas(size, size);
  g.font = `${size * 0.8}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(ch, size / 2, size / 2 + size * 0.05);
  return canvasTex(c);
}
function faceTexture(url, ring) {
  const [c, g] = canvas(256, 256);
  const tex = canvasTex(c);
  g.fillStyle = ring;
  g.beginPath();
  g.arc(128, 128, 126, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#c68b5e";
  g.beginPath();
  g.arc(128, 128, 114, 0, Math.PI * 2);
  g.fill();
  const img = new Image();
  img.onload = () => {
    g.save();
    g.beginPath();
    g.arc(128, 128, 114, 0, Math.PI * 2);
    g.clip();
    g.drawImage(img, 12, 12, 232, 232);
    g.restore();
    tex.needsUpdate = true;
  };
  img.src = url;
  return tex;
}
function stripeTex(c1, c2, n = 8) {
  const [c, g] = canvas(128, 4);
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? c2 : c1;
    g.fillRect((i * 128) / n, 0, 128 / n + 1, 4);
  }
  return canvasTex(c);
}
function checkTex(base, line) {
  const [c, g] = canvas(64, 64);
  g.fillStyle = base;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = line;
  for (let i = 0; i < 64; i += 16) {
    g.globalAlpha = 0.55;
    g.fillRect(i, 0, 6, 64);
    g.fillRect(0, i, 64, 6);
  }
  return canvasTex(c, [3, 2]);
}
function sareeTex() {
  const [c, g] = canvas(64, 128);
  g.fillStyle = "#c8102e";
  g.fillRect(0, 0, 64, 128);
  g.fillStyle = "rgba(255,210,80,0.5)";
  for (let y = 6; y < 100; y += 14) for (let x = (y / 14) % 2 ? 8 : 0; x < 64; x += 16) g.fillRect(x, y, 3, 3);
  g.fillStyle = "#e9b43a";
  g.fillRect(0, 106, 64, 22);
  g.fillStyle = "#8a0f22";
  g.fillRect(0, 112, 64, 3);
  g.fillRect(0, 120, 64, 3);
  return canvasTex(c, [3, 1]);
}
function signTex(lines, bg = "#7a4a26", fg = "#fff6dd") {
  const [c, g] = canvas(512, 192);
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 192);
  g.strokeStyle = "rgba(0,0,0,0.25)";
  g.lineWidth = 10;
  g.strokeRect(5, 5, 502, 182);
  g.fillStyle = fg;
  g.textAlign = "center";
  g.textBaseline = "middle";
  if (lines.length === 1) {
    g.font = "bold 72px Trebuchet MS, sans-serif";
    g.fillText(lines[0], 256, 100);
  } else {
    g.font = "bold 54px Trebuchet MS, sans-serif";
    g.fillText(lines[0], 256, 66);
    g.font = "bold 40px Trebuchet MS, sans-serif";
    g.fillText(lines[1], 256, 136);
  }
  return canvasTex(c);
}

// ---------------------------------------------------------------- materials
const matCache = new Map();
function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o }));
  return matCache.get(key);
}
function shadowAll(obj, cast = true, receive = false) {
  obj.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
  });
  return obj;
}

// ---------------------------------------------------------------- ground, sea, sky
const sandMap = canvasTex(sandCanvas(), [420 / 8, 560 / 8]);
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(420, 560),
  new THREE.MeshStandardMaterial({ map: sandMap, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.x = -40;
ground.receiveShadow = true;
scene.add(ground);

// wet sand band near the water, soft edge via alpha gradient
const wetAlpha = (() => {
  const [c, g] = canvas(64, 4);
  const gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, "#000");
  gr.addColorStop(0.6, "#fff");
  gr.addColorStop(1, "#fff");
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 4);
  return new THREE.CanvasTexture(c);
})();
const wetMap = canvasTex(sandCanvas(), [7 / 8, 560 / 8]);
const wetSand = new THREE.Mesh(
  new THREE.PlaneGeometry(7, 560),
  new THREE.MeshStandardMaterial({
    map: wetMap,
    color: 0xd9c7a4,
    roughness: 0.55,
    alphaMap: wetAlpha,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  })
);
wetSand.rotation.x = -Math.PI / 2;
wetSand.position.set(SHORE - 2.5, 0.01, 0);
wetSand.receiveShadow = true;
scene.add(wetSand);

const SEA_W = 160;
const SEA_L = 320;
const seaGeo = new THREE.PlaneGeometry(SEA_W, SEA_L, 80, 160);
seaGeo.rotateX(-Math.PI / 2);
const seaBase = seaGeo.attributes.position.array.slice();
{
  const n = seaGeo.attributes.position.count;
  const col = new Float32Array(n * 3);
  const shallow = new THREE.Color(0x63e2d2);
  const mid = new THREE.Color(0x1eaec8);
  const deep = new THREE.Color(0x0b5c99);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const t = (seaBase[i * 3] + SEA_W / 2) / SEA_W;
    if (t < 0.12) c.lerpColors(shallow, mid, t / 0.12);
    else c.lerpColors(mid, deep, Math.min(1, (t - 0.12) / 0.5));
    col.set([c.r, c.g, c.b], i * 3);
  }
  seaGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
}
const sea = new THREE.Mesh(
  seaGeo,
  new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.86, roughness: 0.12, metalness: 0.05 })
);
sea.receiveShadow = true;
scene.add(sea);

const foamTex = (() => {
  const [c, g] = canvas(64, 128);
  for (let i = 0; i < 260; i++) {
    const x = 64 - Math.pow(Math.random(), 1.8) * 64;
    g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.6})`;
    g.beginPath();
    g.arc(x, Math.random() * 128, 2 + Math.random() * 6, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 320 / 6);
  return t;
})();
const foam = new THREE.Mesh(
  new THREE.PlaneGeometry(3, 320),
  new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, depthWrite: false, opacity: 0.8 })
);
foam.rotation.x = -Math.PI / 2;
scene.add(foam);

const shoreX = (t) => SHORE + Math.sin(t * 0.6) * 1.1;

function updateSea(t, pz) {
  const sx = shoreX(t) + SEA_W / 2;
  const sz = Math.round(pz / 2) * 2 - 100;
  sea.position.set(sx, 0.06, sz);
  const p = seaGeo.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) {
    const lx = seaBase[i];
    const wx = lx + sx;
    const wz = seaBase[i + 2] + sz;
    const amp = Math.min(1, (lx + SEA_W / 2) / 14) * 0.32 + 0.02;
    p[i + 1] = amp * (1.1 + Math.sin(wx * 0.22 + t * 1.5) * 0.6 + Math.sin(wz * 0.16 - t * 1.1 + wx * 0.07) * 0.45);
  }
  seaGeo.attributes.position.needsUpdate = true;
  seaGeo.computeVertexNormals();

  const snap = Math.round(pz / 24) * 24;
  foam.position.set(shoreX(t) - 0.9, 0.09, snap - 100);
  foam.material.opacity = 0.6 + Math.sin(t * 1.2) * 0.25;
  foamTex.offset.y = t * 0.05;
  wetSand.position.z = snap - 100;
  ground.position.z = Math.round(pz / 8) * 8 - 100;
}

// sun disc + clouds (follow the camera, no fog)
const skyGroup = new THREE.Group();
scene.add(skyGroup);
{
  const sunSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: radialTex("rgba(255,255,235,1)", "rgba(255,240,200,0)"), fog: false, depthWrite: false })
  );
  sunSprite.scale.set(70, 70, 1);
  sunSprite.position.set(-120, 95, -300);
  skyGroup.add(sunSprite);
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdde9f2, emissiveIntensity: 0.5, fog: false, roughness: 1 });
  const puff = new THREE.SphereGeometry(1, 12, 8);
  for (let i = 0; i < 9; i++) {
    const cl = new THREE.Group();
    const n = 4 + ((Math.random() * 4) | 0);
    for (let j = 0; j < n; j++) {
      const m = new THREE.Mesh(puff, cloudMat);
      const s = rand(6, 11);
      m.scale.set(s, s * 0.6, s);
      m.position.set(j * 7 - n * 3.5 + rand(-2, 2), rand(-1, 2), rand(-3, 3));
      cl.add(m);
    }
    cl.position.set(rand(-220, 220), rand(55, 90), rand(-330, -230));
    cl.userData.drift = rand(0.5, 1.5);
    skyGroup.add(cl);
  }
}

// ---------------------------------------------------------------- props
const trunkMat = mat(0x8a6b47, { flatShading: true });
const frondMats = [mat(0x3f9a3a, { side: THREE.DoubleSide }), mat(0x2f7d33, { side: THREE.DoubleSide })];
const coconutMat = mat(0x6b4a26);
const frondGeo = (() => {
  const L = 3.4;
  const g = new THREE.PlaneGeometry(1, L, 2, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const t = (p.getY(i) + L / 2) / L;
    const w = Math.sin(Math.PI * (0.15 + t * 0.85)) * 0.9;
    p.setXYZ(i, x * w, t * L * 0.35 - t * t * L * 0.75 - Math.abs(x) * w * 0.3, t * L * 0.9);
  }
  g.computeVertexNormals();
  return g;
})();
const coconutGeo = new THREE.SphereGeometry(0.17, 10, 8);
function buildPalm(h, lean) {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    pts.push(V3(lean * t * t, h * t, 0));
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.2, 7), trunkMat));
  const top = V3(lean, h, 0);
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(frondGeo, frondMats[i % 2]);
    f.position.copy(top);
    f.rotation.set(rand(-0.3, 0.2), (i / 9) * Math.PI * 2 + rand(-0.2, 0.2), 0, "YXZ");
    g.add(f);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const c = new THREE.Mesh(coconutGeo, coconutMat);
    c.position.set(lean + Math.cos(a) * 0.22, h - 0.25, Math.sin(a) * 0.22);
    g.add(c);
  }
  return shadowAll(g);
}
const PALMS = [
  [6.5, 1.2],
  [7.5, 2.0],
  [5.5, 0.6],
  [8, 1.6],
].map(([h, l]) => buildPalm(h, l));

function rockGeo(seed) {
  const g = new THREE.DodecahedronGeometry(1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const f =
      1 +
      0.22 * Math.sin(x * 4.1 + seed) * Math.sin(y * 3.3 + seed * 2.1) * Math.sin(z * 3.7 + seed * 0.7) +
      0.1 * Math.sin(x * 9 + y * 7 + seed);
    p.setXYZ(i, x * f, y * f, z * f);
  }
  g.computeVertexNormals();
  return g;
}
const ROCK_GEOS = [1, 2, 3, 4].map(rockGeo);
const ROCK_MATS = [mat(0x8d8273, { flatShading: true }), mat(0x6f675c, { flatShading: true }), mat(0x9a8a70, { flatShading: true })];

function buildUmbrella(c1) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.5, 6), mat(0xf2f2f2));
  pole.position.y = 1.25;
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.6, 0.55, 16, 1, true),
    new THREE.MeshStandardMaterial({ map: stripeTex(c1, "#ffffff", 12), side: THREE.DoubleSide, roughness: 0.8 })
  );
  canopy.position.y = 2.5;
  g.add(pole, canopy);
  const chair = new THREE.Group();
  const frameM = mat(0xffffff);
  const clothM = mat(new THREE.Color(c1).getHex());
  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 1.4), clothM);
  bed.position.set(0, 0.34, 0.2);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.75), clothM);
  back.position.set(0, 0.6, -0.75);
  back.rotation.x = -0.8;
  chair.add(bed, back);
  for (const [x, z] of [
    [-0.3, 0.8],
    [0.3, 0.8],
    [-0.3, -0.5],
    [0.3, -0.5],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.05), frameM);
    leg.position.set(x, 0.16, z);
    chair.add(leg);
  }
  const towel = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.02, 1.1), mat(0xfff3c4));
  towel.position.set(0, 0.39, 0.25);
  chair.add(towel);
  chair.position.x = 1.0;
  chair.rotation.y = 0.15;
  g.add(chair);
  return shadowAll(g);
}
const UMBRELLAS = ["#e63950", "#2b7fff", "#ffb000", "#1fa37a"].map(buildUmbrella);

const castleMat = mat(0xd8b27a, { flatShading: true });
function buildCastle() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 1.3), castleMat);
  base.position.y = 0.175;
  g.add(base);
  const towerGeo = new THREE.CylinderGeometry(0.2, 0.24, 0.6, 8);
  const coneGeo = new THREE.ConeGeometry(0.24, 0.3, 8);
  for (const [x, z] of [
    [-0.5, -0.5],
    [0.5, -0.5],
    [-0.5, 0.5],
    [0.5, 0.5],
  ]) {
    const t = new THREE.Mesh(towerGeo, castleMat);
    t.position.set(x, 0.65, z);
    const c = new THREE.Mesh(coneGeo, castleMat);
    c.position.set(x, 1.1, z);
    g.add(t, c);
  }
  const keep = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.9, 10), castleMat);
  keep.position.y = 0.8;
  g.add(keep);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5), mat(0x5a3a1a));
  pole.position.y = 1.5;
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.17), mat(0x00804a, { side: THREE.DoubleSide }));
  flag.position.set(0.14, 1.66, 0);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), mat(0xe8112d, { side: THREE.DoubleSide }));
  dot.position.set(0.13, 1.66, 0.002);
  g.add(pole, flag, dot);
  return shadowAll(g);
}
const CASTLE = buildCastle();

function buildLog() {
  const g = new THREE.Group();
  const m = mat(0x9b8b74, { flatShading: true });
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 3.0, 8), m);
  log.rotation.z = Math.PI / 2;
  log.position.y = 0.24;
  const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.6, 6), m);
  stub.position.set(0.6, 0.5, 0.1);
  stub.rotation.z = -0.6;
  g.add(log, stub);
  return shadowAll(g);
}
const LOG = buildLog();

function buildCrab() {
  const g = new THREE.Group();
  const red = mat(0xd8382b);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), red);
  body.scale.set(1, 0.45, 0.75);
  body.position.y = 0.16;
  g.add(body);
  const eyeM = mat(0x111111);
  for (const s of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12), red);
    stalk.position.set(s * 0.08, 0.28, 0.12);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), eyeM);
    eye.position.set(s * 0.08, 0.35, 0.12);
    const claw = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), red);
    claw.scale.set(1, 0.7, 1.3);
    claw.position.set(s * 0.28, 0.17, 0.2);
    claw.name = "claw";
    g.add(stalk, eye, claw);
    for (let i = 0; i < 3; i++) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.26), red);
      leg.position.set(s * 0.27, 0.09, -0.1 + i * 0.1);
      leg.rotation.z = s * 1.0;
      g.add(leg);
    }
  }
  g.scale.setScalar(1.4);
  return shadowAll(g);
}
const CRAB = buildCrab();

function buildDaab() {
  const g = new THREE.Group();
  const nut = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), mat(0x5aa02c, { roughness: 0.6 }));
  nut.scale.set(1, 1.15, 1);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 14), mat(0xeef3c8));
  top.position.y = 0.36;
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 6), mat(0xff5fa2));
  straw.position.set(0.05, 0.55, 0);
  straw.rotation.z = -0.3;
  g.add(nut, top, straw);
  return shadowAll(g);
}
const DAAB = buildDaab();

function buildRose() {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.6, 6), mat(0x2f8a3a));
  stem.position.y = -0.3;
  g.add(stem);
  const petal = mat(0xe0102f, { roughness: 0.5 });
  const pg = new THREE.SphereGeometry(0.08, 10, 8);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(pg, petal);
    p.position.set(Math.cos(a) * 0.07, 0.02, Math.sin(a) * 0.07);
    g.add(p);
  }
  const c = new THREE.Mesh(pg, mat(0xb00020));
  c.position.y = 0.07;
  g.add(c);
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat(0x2f8a3a));
  leaf.scale.set(1.6, 0.3, 0.7);
  leaf.position.set(0.08, -0.3, 0);
  g.add(leaf);
  g.scale.setScalar(1.8);
  return shadowAll(g);
}
const ROSE = buildRose();

const glowRingGeo = new THREE.RingGeometry(0.45, 0.62, 28);
glowRingGeo.rotateX(-Math.PI / 2);
const glowRingMat = new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: 0.7, depthWrite: false });

function buildStarfish() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? 0.08 : 0.22;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, mat(0xff8a3d));
}
const STARFISH = buildStarfish();
const SHELL = (() => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffd9e0));
  m.scale.set(1, 0.6, 1.3);
  return m;
})();

function buildKeya() {
  const g = new THREE.Group();
  const m = mat(0x4b8a3a, { flatShading: true });
  const geo = new THREE.ConeGeometry(0.12, 2.2, 4);
  geo.translate(0, 1.1, 0);
  for (let i = 0; i < 14; i++) {
    const l = new THREE.Mesh(geo, m);
    l.rotation.set(rand(0.4, 1.1), (i / 14) * Math.PI * 2, 0, "YXZ");
    g.add(l);
  }
  return shadowAll(g);
}
const KEYA = buildKeya();

const signCache = new Map();
function buildHut(label) {
  const g = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 3), mat(0xc9a26b, { flatShading: true }));
  walls.position.y = 1.2;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.6, 4), mat(0x4f7fa6, { flatShading: true }));
  roof.position.y = 3.2;
  roof.rotation.y = Math.PI / 4;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.7, 1), mat(0x5a3a1a));
  door.position.set(2.01, 0.85, 0);
  if (!signCache.has(label)) signCache.set(label, signTex([label], "#1f5f8b"));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.95), new THREE.MeshStandardMaterial({ map: signCache.get(label) }));
  sign.position.set(2.05, 2.75, 0);
  sign.rotation.y = Math.PI / 2;
  g.add(walls, roof, door, sign);
  return shadowAll(g);
}
const HUT_LABELS = ["Daab 50tk", "Tea Stall", "Fish BBQ", "Coral Cottage", "Shutki Shop", "Sea View Hut"];

function buildBoat(color) {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-3, 1.0);
  s.lineTo(3.6, 1.5);
  s.lineTo(2.4, 0);
  s.lineTo(-2.4, 0);
  s.lineTo(-3, 1.0);
  const hg = new THREE.ExtrudeGeometry(s, { depth: 1.8, bevelEnabled: false });
  hg.translate(0, -0.4, -0.9);
  const hull = new THREE.Mesh(hg, mat(color, { flatShading: true }));
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.15, 1.86), mat(0xffffff));
  stripe.position.set(0.2, 0.75, 0);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.3), mat(0xf4f1e8));
  cabin.position.set(-1.6, 1.3, 0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.5), mat(0x6b4a26));
  mast.position.set(0.6, 2.4, 0);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), mat(0xffcc00, { side: THREE.DoubleSide }));
  flag.position.set(1.0, 3.9, 0);
  g.add(hull, stripe, cabin, mast, flag);
  return shadowAll(g);
}
const BOATS = [0x1f6fd1, 0xd13b2f, 0x1e9e5a, 0xf2a900].map(buildBoat);

function buildWelcomeSign() {
  const g = new THREE.Group();
  const postM = mat(0x5a3a1a);
  for (const x of [-1.6, 1.6]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3), postM);
    post.position.set(x, 1.5, 0);
    g.add(post);
  }
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(4, 1.5, 0.12),
    [postM, postM, postM, postM, new THREE.MeshStandardMaterial({ map: signTex(["Saint Martin's Island", "Narikel Jinjira 🌴🥥"]) }), postM]
  );
  board.position.y = 2.6;
  g.add(board);
  return shadowAll(g);
}

// ---------------------------------------------------------------- characters
function makePerson({ face, ring, female }) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const skinM = mat(0xc68b5e);
  const legGeo = new THREE.CapsuleGeometry(0.1, 0.72, 4, 8);
  legGeo.translate(0, -0.46, 0);
  const footGeo = new THREE.BoxGeometry(0.15, 0.07, 0.3);
  const sandalM = mat(female ? 0xd4a017 : 0x3b2a1a);
  const legs = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.13, 0.94, 0);
    pivot.add(new THREE.Mesh(legGeo, skinM));
    const foot = new THREE.Mesh(footGeo, sandalM);
    foot.position.set(0, -0.9, 0.06);
    pivot.add(foot);
    body.add(pivot);
    legs.push(pivot);
  }
  const top = female
    ? new THREE.MeshStandardMaterial({ map: sareeTex(), roughness: 0.7 })
    : mat(0x2e86de);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(female ? 0.22 : 0.25, 0.42, 4, 12), female ? mat(0xc8102e) : top);
  torso.position.y = 1.3;
  body.add(torso);
  if (female) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.52, 0.98, 20, 1, true), top);
    skirt.material.side = THREE.DoubleSide;
    skirt.position.y = 0.55;
    const pallu = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.52), mat(0xe9b43a));
    pallu.position.set(0, 1.32, 0.02);
    pallu.rotation.z = 0.7;
    pallu.scale.x = 0.5;
    body.add(skirt, pallu);
  } else {
    const lungi = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.34, 0.62, 16, 1, true),
      new THREE.MeshStandardMaterial({ map: checkTex("#1d3f8f", "#d9e4ff"), side: THREE.DoubleSide, roughness: 0.8 })
    );
    lungi.position.y = 0.78;
    body.add(lungi);
  }
  const armGeo = new THREE.CapsuleGeometry(0.075, 0.5, 4, 8);
  armGeo.translate(0, -0.33, 0);
  const sleeveGeo = new THREE.CylinderGeometry(0.1, 0.095, 0.22, 10);
  sleeveGeo.translate(0, -0.08, 0);
  const sleeveM = female ? mat(0xc8102e) : top;
  const arms = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.33, 1.56, 0);
    pivot.add(new THREE.Mesh(armGeo, skinM), new THREE.Mesh(sleeveGeo, sleeveM));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), skinM);
    hand.position.y = -0.66;
    pivot.add(hand);
    body.add(pivot);
    arms.push(pivot);
  }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.2), skinM);
  neck.position.y = 1.68;
  body.add(neck);

  // bobblehead photo face + invisible sphere so the head still casts a shadow
  const headMat = new THREE.SpriteMaterial({ map: faceTexture(face, ring) });
  const head = new THREE.Sprite(headMat);
  head.scale.set(0.9, 0.9, 1);
  head.position.y = 2.02;
  body.add(head);
  const shadowHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 12, 8),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  );
  shadowHead.position.y = 2.02;
  body.add(shadowHead);

  shadowAll(body);
  shadowHead.castShadow = true;
  scene.add(root);
  return { root, body, legL: legs[0], legR: legs[1], armL: arms[0], armR: arms[1], head, headMat };
}

function animatePerson(p, phase, k, airborne, dt) {
  const s = Math.sin(phase);
  const legA = airborne ? 0.6 : s * 0.95 * k;
  p.legL.rotation.x = damp(p.legL.rotation.x, legA, 20, dt);
  p.legR.rotation.x = damp(p.legR.rotation.x, airborne ? -0.4 : -legA, 20, dt);
  p.armL.rotation.x = damp(p.armL.rotation.x, airborne ? -2.2 : -s * 0.9 * k, 15, dt);
  p.armR.rotation.x = damp(p.armR.rotation.x, airborne ? -2.2 : s * 0.9 * k, 15, dt);
  p.armL.rotation.z = -0.12;
  p.armR.rotation.z = 0.12;
  p.body.position.y = Math.abs(Math.cos(phase)) * 0.09 * k;
  p.headMat.rotation = Math.sin(phase * 0.5) * 0.08 * k;
  p.head.position.y = 2.02 + Math.abs(Math.sin(phase)) * 0.05 * k;
}

const him = makePerson({ face: CONFIG.himFace, ring: "#3aa0ff", female: false });
const her = makePerson({ face: CONFIG.herFace, ring: "#ff4d6d", female: true });

// the VERY big knife
const knife = (() => {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.34, 0);
  s.lineTo(0.34, -1.0);
  s.quadraticCurveTo(0.3, -1.3, 0, -1.45);
  s.lineTo(0, 0);
  const bg = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 });
  bg.translate(-0.12, 0, -0.015);
  bg.rotateY(-Math.PI / 2);
  const blade = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: 0xeef3f8, metalness: 0.9, roughness: 0.15 }));
  blade.position.y = -0.26;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.4, 10), mat(0x4a2812));
  handle.position.y = 0.0;
  const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.38), mat(0x333333, { metalness: 0.8, roughness: 0.3 }));
  bolster.position.y = -0.22;
  g.add(handle, bolster, blade);
  g.position.y = -0.68;
  g.rotation.x = 0.35;
  return shadowAll(g);
})();
her.armR.add(knife);

const anger = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex("💢"), depthWrite: false }));
anger.scale.set(0.55, 0.55, 1);
anger.position.set(0.45, 2.6, 0);
her.body.add(anger);

const love = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex("😍"), depthWrite: false }));
love.scale.set(0.6, 0.6, 1);
love.position.set(0, 2.75, 0);
love.visible = false;
her.body.add(love);

// ---------------------------------------------------------------- particles
const puffTex = radialTex("rgba(255,255,255,1)", "rgba(255,255,255,0)");
const heartTex = emojiTex("💗", 64);
const particles = [];
for (let i = 0; i < 70; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false }));
  sp.visible = false;
  scene.add(sp);
  particles.push({ sp, life: 0, max: 1, vel: V3(0, 0, 0), grow: 1 });
}
function emit(x, y, z, { color = 0xf1d9a8, n = 4, spread = 1.2, up = 2, life = 0.6, size = 0.4, tex = puffTex } = {}) {
  for (let i = 0; i < n; i++) {
    const p = particles.find((q) => q.life <= 0);
    if (!p) return;
    p.sp.material.map = tex;
    p.sp.material.color.set(color);
    p.sp.position.set(x + rand(-0.2, 0.2), y, z + rand(-0.2, 0.2));
    p.vel.set(rand(-spread, spread), rand(up * 0.5, up), rand(-spread, spread));
    p.life = p.max = life * rand(0.7, 1.2);
    p.size = size;
    p.sp.visible = true;
  }
}
function updateParticles(dt) {
  for (const p of particles) {
    if (p.life <= 0) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.sp.visible = false;
      continue;
    }
    p.vel.y -= 5 * dt;
    p.sp.position.addScaledVector(p.vel, dt);
    const k = p.life / p.max;
    p.sp.material.opacity = k * 0.85;
    const s = p.size * (1.6 - k * 0.6);
    p.sp.scale.set(s, s, 1);
  }
}

// ---------------------------------------------------------------- audio
let AC = null;
let master = null;
let muted = localStorage.getItem("smEscapeMuted") === "1";
function audio() {
  if (!AC) {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(AC.destination);
    // ambient waves: looping filtered noise with slow swell
    const buf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = AC.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 520;
    const g = AC.createGain();
    g.gain.value = 0.06;
    const lfo = AC.createOscillator();
    lfo.frequency.value = 0.1;
    const lfoG = AC.createGain();
    lfoG.gain.value = 0.045;
    lfo.connect(lfoG).connect(g.gain);
    src.connect(lp).connect(g).connect(master);
    src.start();
    lfo.start();
  }
  if (AC.state === "suspended") AC.resume();
}
function tone(freq, dur, { type = "sine", vol = 0.15, slide = null, delay = 0 } = {}) {
  if (!AC) return;
  const t = AC.currentTime + delay;
  const o = AC.createOscillator();
  const g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}
const sfx = {
  jump: () => tone(320, 0.18, { type: "square", vol: 0.06, slide: 640 }),
  pickup: () => [660, 880, 1320].forEach((f, i) => tone(f, 0.14, { type: "triangle", vol: 0.1, delay: i * 0.06 })),
  bonk: () => tone(140, 0.25, { type: "sawtooth", vol: 0.12, slide: 60 }),
  splash: () => tone(900, 0.2, { type: "triangle", vol: 0.05, slide: 200 }),
  rose: () => [523, 659, 784].forEach((f, i) => tone(f, 0.25, { type: "sine", vol: 0.1, delay: i * 0.08 })),
  shout: () => tone(520, 0.35, { type: "sawtooth", vol: 0.05, slide: 300 }),
  beat: () => {
    tone(70, 0.12, { vol: 0.35, slide: 45 });
    tone(65, 0.12, { vol: 0.28, slide: 42, delay: 0.16 });
  },
  caught: () => {
    tone(880, 0.12, { type: "square", vol: 0.1 });
    tone(220, 0.8, { type: "sawtooth", vol: 0.12, slide: 55, delay: 0.1 });
  },
  count: (hi) => tone(hi ? 880 : 440, 0.2, { type: "square", vol: 0.07 }),
};
function setMuted(m) {
  muted = m;
  localStorage.setItem("smEscapeMuted", m ? "1" : "0");
  $("muteBtn").textContent = m ? "🔇" : "🔊";
  if (master) master.gain.value = m ? 0 : 0.8;
}
setMuted(muted);

// ---------------------------------------------------------------- world chunks
const chunks = new Map();

function spot(placed, r, xmin, xmax, zmin, zmax) {
  for (let t = 0; t < 24; t++) {
    const x = rand(xmin, xmax);
    const z = rand(zmin, zmax);
    if (placed.every((p) => Math.hypot(p.x - x, p.z - z) > p.r + r + 2.4)) {
      placed.push({ x, z, r });
      return { x, z };
    }
  }
  return null;
}

function genChunk(k) {
  const group = new THREE.Group();
  scene.add(group);
  const c = { group, colliders: [], pickups: [], anims: [] };
  const z0 = -k * CHUNK;
  const z1 = z0 - CHUNK;
  const add = (proto, x, z, rotY = 0, s = 1) => {
    const m = proto.clone();
    m.position.set(x, 0, z);
    m.rotation.y = rotY;
    m.scale.multiplyScalar(s);
    group.add(m);
    return m;
  };

  // ---- decor: palm grove, keya bushes, huts, dunes, boats
  for (let i = 0; i < 8; i++) add(pick(PALMS), rand(-50, -17), rand(z1, z0), rand(0, 6.3), rand(0.85, 1.25));
  for (let i = 0; i < 4; i++) add(KEYA, rand(-32, -15.5), rand(z1, z0), rand(0, 6.3), rand(0.7, 1.2));
  if (((k % 2) + 2) % 2 === 0) add(buildHut(pick(HUT_LABELS)), -25, rand(z1 + 5, z0 - 5));
  for (let i = 0; i < 2; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), mat(0xe9cf9c));
    d.scale.set(rand(10, 20), rand(2, 4), rand(10, 18));
    d.position.set(rand(-80, -55), 0, rand(z1, z0));
    group.add(d);
  }
  if (Math.random() < 0.65) {
    const b = add(pick(BOATS), rand(35, 95), rand(z1, z0), rand(-0.6, 0.6) + Math.PI / 2);
    const ph = rand(0, 6);
    c.anims.push((t) => {
      b.position.y = Math.sin(t * 1.2 + ph) * 0.2 - 0.1;
      b.rotation.z = Math.sin(t * 0.9 + ph) * 0.05;
    });
  }
  if (k === 0) add(buildWelcomeSign(), -16.5, -6, 0.5);
  for (let i = 0; i < 4; i++) {
    const m = add(Math.random() < 0.5 ? STARFISH : SHELL, rand(-14, 11), rand(z1, z0), rand(0, 6.3));
    m.position.y = 0.01;
  }

  if (k < 0) return c;

  // ---- play-field obstacles
  const placed = [];
  const zMax = k === 0 ? z0 - 24 : z0 - 2;
  const zMin = z1 + 2;
  const n = k === 0 ? 3 : Math.round(4 + Math.min(k, 14) * 0.55 + rand(0, 2));
  for (let i = 0; i < n; i++) {
    const r = Math.random();
    if (r < 0.28) {
      const s = rand(0.85, 1.2);
      const p = spot(placed, 0.5 * s, MIN_X + 1, SHORE - 1.5, zMin, zMax);
      if (!p) continue;
      add(pick(PALMS), p.x, p.z, rand(0, 6.3), s);
      c.colliders.push({ kind: "solid", x: p.x, z: p.z, r: 0.45 * s, what: "palm" });
    } else if (r < 0.46) {
      const s = rand(0.8, 1.3);
      const p = spot(placed, 1.15 * s, MIN_X + 1, SHORE + 6, zMin, zMax);
      if (!p) continue;
      const m = new THREE.Mesh(pick(ROCK_GEOS), pick(ROCK_MATS));
      m.scale.set(s * 1.3, s * 0.75, s * 1.1);
      m.rotation.y = rand(0, 6.3);
      m.position.set(p.x, s * 0.15, p.z);
      m.castShadow = m.receiveShadow = true;
      group.add(m);
      c.colliders.push({ kind: "solid", x: p.x, z: p.z, r: 1.15 * s, what: "rock" });
    } else if (r < 0.6) {
      const p = spot(placed, 1.3, MIN_X + 1, SHORE - 3, zMin, zMax);
      if (!p) continue;
      add(pick(UMBRELLAS), p.x, p.z);
      c.colliders.push({ kind: "solid", x: p.x + 0.5, z: p.z, r: 1.15, what: "umbrella" });
    } else if (r < 0.73) {
      const p = spot(placed, 0.9, MIN_X + 1, SHORE - 1, zMin, zMax);
      if (!p) continue;
      const m = add(CASTLE, p.x, p.z, rand(0, 6.3));
      c.colliders.push({ kind: "low", shape: "circle", x: p.x, z: p.z, r: 0.85, h: 1.0, mesh: m, what: "castle" });
    } else if (r < 0.85) {
      const p = spot(placed, 1.6, MIN_X + 2, SHORE - 2, zMin, zMax);
      if (!p) continue;
      add(LOG, p.x, p.z);
      c.colliders.push({ kind: "low", shape: "box", x: p.x, z: p.z, hw: 1.5, hd: 0.3, h: 0.55, what: "log" });
    } else {
      const range = rand(1.5, 3.5);
      const p = spot(placed, range + 0.5, MIN_X + 1 + range, SHORE - range, zMin, zMax);
      if (!p) continue;
      const m = add(CRAB, p.x, p.z);
      c.colliders.push({
        kind: "low", shape: "circle", x: p.x, z: p.z, r: 0.5, h: 0.55, mesh: m, what: "crab",
        crab: { baseX: p.x, range, speed: rand(1, 2.2), phase: rand(0, 6) },
      });
    }
  }

  // ---- pickups
  const addPickup = (type) => {
    const p = spot(placed, 0.6, MIN_X + 1, SHORE - 1, zMin, zMax);
    if (!p) return;
    const g = new THREE.Group();
    g.add((type === "daab" ? DAAB : ROSE).clone());
    const ring = new THREE.Mesh(glowRingGeo, glowRingMat);
    ring.position.y = -1.0;
    g.add(ring);
    g.position.set(p.x, 1.05, p.z);
    group.add(g);
    c.pickups.push({ type, x: p.x, z: p.z, mesh: g, taken: false });
  };
  if (Math.random() < 0.45 || k === 1) addPickup("daab");
  if (Math.random() < 0.55) addPickup("rose");
  if (Math.random() < 0.25) addPickup("rose");
  return c;
}

function clearChunks() {
  for (const c of chunks.values()) scene.remove(c.group);
  chunks.clear();
}
function updateChunks(pz) {
  const pk = Math.floor(-pz / CHUNK);
  for (let k = pk - 2; k <= pk + 4; k++) if (!chunks.has(k)) chunks.set(k, genChunk(k));
  for (const [k, c] of chunks)
    if (k < pk - 2 || k > pk + 5) {
      scene.remove(c.group);
      chunks.delete(k);
    }
}

// ---------------------------------------------------------------- game state
const P = {};
const W = {};
let dropped = [];
let state = "menu";
let countdown = 0;
let playTime = 0;
let caughtT = 0;
let worldT = 0;
let nextLine = 0;
let bubbleT = 0;
let beatT = 0;
let best = Number(localStorage.getItem("smEscapeBest") || 0);
let lastStep = { him: 0, her: 0 };

function resetActors() {
  Object.assign(P, {
    x: 0, z: 0, y: 0, vy: 0, vx: 0, speed: 0, stamina: 100, stumble: 0, boost: 0,
    roses: 1, phase: 0, grounded: true, bonkCd: 0, inWater: false, fall: 0, jumpBuf: 0, yaw: Math.PI,
  });
  Object.assign(W, { x: 1.5, z: 13, y: 0, vy: 0, phase: 0, stun: 0, yaw: Math.PI, grounded: true, speed: 0 });
  for (const r of dropped) scene.remove(r.mesh);
  dropped = [];
  him.body.rotation.x = 0;
}

function start() {
  audio();
  clearChunks();
  resetActors();
  updateChunks(0);
  state = "countdown";
  countdown = 3.2;
  playTime = 0;
  nextLine = 3;
  show("menu", false);
  show("over", false);
  show("paused", false);
  show("hud", true);
  show("touch", isTouch);
  say("EI! DARAO!! 🔪", 2.6);
  sfx.shout();
}

function gameOver() {
  state = "caught";
  caughtT = 0;
  sfx.caught();
  say(pick(["GOTCHA!", "FINALLY!", "Now we TALK."]), 3);
  const d = Math.floor(-P.z);
  if (d > best) {
    best = d;
    localStorage.setItem("smEscapeBest", String(best));
  }
  big("CAUGHT!");
  show("touch", false);
}

// ---------------------------------------------------------------- input
const keys = new Set();
let touchSteer = 0;
let touchSprint = false;
addEventListener("keydown", (e) => {
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  audio();
  if (e.code === "Space" || e.code === "Enter") {
    if (state === "menu" || state === "over") return start();
    P.jumpBuf = 0.15;
  }
  if (["KeyE", "KeyQ", "KeyF"].includes(e.code)) throwRose();
  if (e.code === "KeyP" || e.code === "Escape") togglePause();
  if (e.code === "KeyM") setMuted(!muted);
  if (e.code === "KeyR" && state === "over") start();
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => {
  keys.clear();
  if (state === "play") togglePause();
});
const has = (...codes) => codes.some((c) => keys.has(c));

let drag = null;
renderer.domElement.addEventListener("pointerdown", (e) => {
  audio();
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
});
addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 10) drag.moved = true;
  touchSteer = clamp(dx / 55, -1, 1);
});
const endDrag = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved && performance.now() - drag.t < 250 && state === "play") P.jumpBuf = 0.15;
  drag = null;
  touchSteer = 0;
};
addEventListener("pointerup", endDrag);
addEventListener("pointercancel", endDrag);

const holdBtn = (id, on, off) => {
  const b = $(id);
  b.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    audio();
    b.classList.add("on");
    on();
  });
  const up = () => {
    b.classList.remove("on");
    off && off();
  };
  b.addEventListener("pointerup", up);
  b.addEventListener("pointerleave", up);
  b.addEventListener("pointercancel", up);
};
holdBtn("tSprint", () => (touchSprint = true), () => (touchSprint = false));
holdBtn("tRose", throwRose);
holdBtn("tJump", () => (P.jumpBuf = 0.15));
$("startBtn").onclick = start;
$("againBtn").onclick = start;
$("resumeBtn").onclick = togglePause;
$("muteBtn").onclick = () => setMuted(!muted);

function togglePause() {
  if (state === "play") {
    state = "paused";
    show("paused", true);
  } else if (state === "paused") {
    state = "play";
    show("paused", false);
  }
}

function throwRose() {
  if (state !== "play" || P.roses <= 0) return;
  P.roses--;
  const m = ROSE.clone();
  m.rotation.z = Math.PI / 2;
  m.position.set(P.x, 0.15, P.z + 1.2);
  scene.add(m);
  dropped.push({ x: P.x, z: P.z + 1.2, mesh: m });
  sfx.rose();
  toast("🌹 Rose dropped!");
}

// ---------------------------------------------------------------- UI helpers
function show(id, on) {
  $(id).classList.toggle("hidden", !on);
}
let toastTimer = 0;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1100);
}
let bigTimer = 0;
function big(msg, ms = 900) {
  const b = $("big");
  b.textContent = msg;
  b.classList.remove("pop");
  void b.offsetWidth;
  b.classList.add("pop");
  clearTimeout(bigTimer);
  bigTimer = setTimeout(() => (b.textContent = ""), ms);
}
function say(text, dur = 2.5) {
  $("bubble").textContent = text;
  bubbleT = dur;
}

// ---------------------------------------------------------------- collisions
function forColliders(fn) {
  for (const c of chunks.values()) for (const o of c.colliders) fn(o);
}
function resolveSolids(a, onHit) {
  forColliders((o) => {
    if (o.kind !== "solid") return;
    const dz = a.z - o.z;
    if (Math.abs(dz) > 3) return;
    const dx = a.x - o.x;
    const min = o.r + PR;
    const d = Math.hypot(dx, dz);
    if (d >= min) return;
    const nx = d > 1e-4 ? dx / d : 1;
    const nz = d > 1e-4 ? dz / d : 0;
    a.x = o.x + nx * min;
    a.z = o.z + nz * min;
    onHit && onHit(o, nx, nz);
  });
}
function lowHit(a, o) {
  if (a.y >= o.h) return false;
  if (o.shape === "box") return Math.abs(a.x - o.x) < o.hw + PR && Math.abs(a.z - o.z) < o.hd + PR;
  return Math.hypot(a.x - o.x, a.z - o.z) < o.r + PR;
}

// ---------------------------------------------------------------- update: him
function updatePlayer(dt) {
  const steer = clamp((has("KeyD", "ArrowRight") ? 1 : 0) - (has("KeyA", "ArrowLeft") ? 1 : 0) + touchSteer, -1, 1);
  const wantSprint = has("ShiftLeft", "ShiftRight", "KeyW", "ArrowUp") || touchSprint;

  P.inWater = P.x > shoreX(worldT) + 0.3;
  let fwd = BASE_SPEED;
  const sprinting = wantSprint && P.stamina > 0 && P.stumble <= 0;
  if (sprinting) {
    fwd = SPRINT_SPEED;
    P.stamina = Math.max(0, P.stamina - 28 * dt);
  } else {
    P.stamina = Math.min(100, P.stamina + 14 * dt);
  }
  if (P.boost > 0) {
    fwd = Math.max(fwd, BOOST_SPEED);
    P.boost -= dt;
  }
  if (P.inWater) fwd *= 0.55;
  if (P.stumble > 0) {
    fwd *= 0.35;
    P.stumble -= dt;
  }
  P.speed = damp(P.speed, fwd, 4, dt);
  P.vx = damp(P.vx, steer * (P.inWater ? 6 : 9.5), 10, dt);
  P.x = clamp(P.x + P.vx * dt, MIN_X, MAX_X);
  P.z -= P.speed * dt;

  P.jumpBuf -= dt;
  if (P.jumpBuf > 0 && P.grounded) {
    P.vy = P.inWater ? JUMP_V * 0.75 : JUMP_V;
    P.grounded = false;
    P.jumpBuf = 0;
    sfx.jump();
  }
  P.vy -= GRAVITY * dt;
  P.y += P.vy * dt;
  if (P.y <= 0) {
    if (!P.grounded) emit(P.x, 0.1, P.z, { n: 6, color: P.inWater ? 0xffffff : 0xf1d9a8 });
    P.y = 0;
    P.vy = 0;
    P.grounded = true;
  }

  // obstacles
  P.bonkCd -= dt;
  resolveSolids(P, (o, nx, nz) => {
    P.vx += Math.sign(nx || 1) * 30 * dt; // slide around it
    if (nz > 0.6 && P.bonkCd <= 0) {
      P.bonkCd = 1;
      P.stumble = 0.55;
      P.speed *= 0.3;
      sfx.bonk();
      toast(o.what === "palm" ? "Ouch! Coconut tree!" : o.what === "rock" ? "Ouch! Coral rock!" : "Oof! Beach chair!");
    }
  });
  forColliders((o) => {
    if (o.kind !== "low" || o.hitP || Math.abs(P.z - o.z) > 3) return;
    if (!lowHit(P, o)) return;
    o.hitP = true;
    P.stumble = 0.8;
    P.fall = 0.8;
    sfx.bonk();
    if (o.what === "castle") {
      o.mesh.scale.y = 0.25;
      emit(o.x, 0.4, o.z, { n: 10, spread: 2.5 });
      toast("Smashed a kid's sandcastle! 😬");
    } else if (o.what === "crab") toast("AAAH! Crab pinch! 🦀");
    else toast("Tripped on driftwood!");
  });

  // pickups
  for (const c of chunks.values())
    for (const p of c.pickups) {
      if (p.taken || Math.abs(P.z - p.z) > 1.5 || Math.abs(P.x - p.x) > 1.5 || P.y > 2) continue;
      p.taken = true;
      p.mesh.visible = false;
      sfx.pickup();
      emit(p.x, 1, p.z, { n: 8, color: p.type === "daab" ? 0xc8ff8a : 0xff7a9a, spread: 1.5, up: 3 });
      if (p.type === "daab") {
        P.stamina = 100;
        P.boost = 3;
        toast("🥥 Daab power! Speed boost!");
      } else {
        P.roses++;
        toast("🌹 +1 Rose (press E to drop)");
      }
    }

  // splashes & footsteps
  if (P.inWater && P.grounded && Math.random() < dt * 12) {
    emit(P.x, 0.3, P.z, { color: 0xffffff, n: 2, up: 3 });
    if (Math.random() < 0.05) sfx.splash();
  }
  P.phase += dt * (P.speed * 1.35 + 1);
  const step = Math.floor(P.phase / Math.PI);
  if (step !== lastStep.him && P.grounded && !P.inWater) {
    lastStep.him = step;
    emit(P.x, 0.05, P.z + 0.2, { n: 1, size: 0.35, up: 1, spread: 0.6 });
  }

  // orientation + animation
  P.yaw = dampAngle(P.yaw, Math.PI - Math.atan2(P.vx, Math.max(0.1, P.speed)), 10, dt);
  him.root.position.set(P.x, P.y, P.z);
  him.root.rotation.y = P.yaw;
  P.fall = Math.max(0, P.fall - dt);
  him.body.rotation.x = Math.sin(Math.min(1, P.fall / 0.8) * Math.PI) * 0.5;
  animatePerson(him, P.phase, clamp(P.speed / 9, 0.3, 1.2), !P.grounded, dt);
}

// ---------------------------------------------------------------- update: her
const tmp = V3(0, 0, 0);
function updateWife(dt) {
  const rampSpeed = Math.min(7.2 + playTime * 0.045, 12.2);
  W.inWater = W.x > shoreX(worldT) + 0.3;

  // target: a rose lying ahead of her, otherwise him
  let target = P;
  let roseIdx = -1;
  let bestD = Infinity;
  dropped.forEach((r, i) => {
    if (r.z < W.z + 0.5) {
      const d = Math.hypot(r.x - W.x, r.z - W.z);
      if (d < bestD) {
        bestD = d;
        roseIdx = i;
      }
    }
  });
  if (roseIdx >= 0) target = dropped[roseIdx];

  tmp.set(target.x - W.x, 0, target.z - W.z);
  const dist = tmp.length();
  tmp.normalize();

  // steer around solid obstacles in front of her
  const dirX = tmp.x;
  const dirZ = tmp.z;
  let avX = 0;
  let avZ = 0;
  forColliders((o) => {
    if (o.kind !== "solid") return;
    const rx = o.x - W.x;
    const rz = o.z - W.z;
    const ahead = rx * dirX + rz * dirZ;
    if (ahead <= 0 || ahead > 6) return;
    const lat = rx * -dirZ + rz * dirX; // signed lateral offset
    const clear = o.r + PR + 0.8;
    if (Math.abs(lat) > clear) return;
    const push = (1 - ahead / 6) * 2.2 * (lat >= 0 ? -1 : 1);
    avX += -dirZ * push;
    avZ += dirX * push;
  });
  tmp.x += avX;
  tmp.z += avZ;
  tmp.normalize();

  let sp = rampSpeed;
  const gap = Math.hypot(P.x - W.x, P.z - W.z);
  if (gap > 30) sp += 3; // rage catch-up
  if (W.inWater) sp *= 0.6;
  if (W.stun > 0) {
    W.stun -= dt;
    sp = 0;
    if (Math.random() < dt * 6) emit(W.x, 2.4, W.z, { tex: heartTex, color: 0xffffff, n: 1, up: 1.5, spread: 0.5, life: 1, size: 0.5 });
  }
  W.speed = damp(W.speed, sp, 5, dt);
  W.x += tmp.x * W.speed * dt;
  W.z += tmp.z * W.speed * dt;
  W.x = clamp(W.x, MIN_X, MAX_X);
  resolveSolids(W);

  // hop over low stuff
  forColliders((o) => {
    if (o.kind !== "low" || !W.grounded) return;
    const rz = W.z - o.z;
    const near = o.shape === "box" ? Math.abs(W.x - o.x) < o.hw + 0.8 : Math.abs(W.x - o.x) < o.r + 0.8;
    if (near && rz > 0 && rz < 2.2) {
      W.vy = JUMP_V * 0.9;
      W.grounded = false;
    }
  });
  W.vy -= GRAVITY * dt;
  W.y += W.vy * dt;
  if (W.y <= 0) {
    W.y = 0;
    W.vy = 0;
    W.grounded = true;
  }

  // reached a rose
  if (roseIdx >= 0 && dist < 1.1) {
    scene.remove(dropped[roseIdx].mesh);
    dropped.splice(roseIdx, 1);
    W.stun = 2.3;
    say(pick(ROSE_LINES), 2.3);
  }
  // forget roses far behind her
  dropped = dropped.filter((r) => {
    if (r.z > W.z + 15) {
      scene.remove(r.mesh);
      return false;
    }
    return true;
  });

  W.phase += dt * (W.speed * 1.35 + 1);
  const step = Math.floor(W.phase / Math.PI);
  if (step !== lastStep.her && W.grounded && W.speed > 1) {
    lastStep.her = step;
    emit(W.x, 0.05, W.z + 0.2, { n: 1, size: 0.35, up: 1, spread: 0.6, color: W.inWater ? 0xffffff : 0xf1d9a8 });
  }
  if (W.speed > 0.5) W.yaw = dampAngle(W.yaw, Math.atan2(tmp.x, tmp.z), 8, dt);
  return gap;
}

function poseWife(dt, gap) {
  her.root.position.set(W.x, W.y, W.z);
  her.root.rotation.y = W.yaw;
  animatePerson(her, W.phase, clamp(W.speed / 9, 0.2, 1.2), !W.grounded, dt);
  // knife arm raised overhead, chopping faster when close
  const close = gap < 6 || state === "caught";
  const chop = close ? Math.sin(worldT * 14) * 0.7 : Math.sin(worldT * 5) * 0.35;
  her.armR.rotation.x = -2.6 + chop;
  her.armR.rotation.z = 0.25;
  const calm = W.stun > 0;
  anger.visible = !calm;
  love.visible = calm;
  const s = 0.5 + Math.abs(Math.sin(worldT * 6)) * 0.15;
  anger.scale.set(s, s, 1);
}

// ---------------------------------------------------------------- camera
const desired = V3(0, 0, 0);
const look = V3(0, 0, 0);
function updateCamera(dt, gap) {
  const lookBack = has("KeyC", "KeyS", "ArrowDown") && state === "play";
  if (state === "menu" || state === "countdown" || lookBack) {
    desired.set(P.x + 2.5, 3.0, P.z - 6.5);
    look.set((P.x + W.x) / 2, 1.4, (P.z + W.z) / 2 + 1);
  } else if (state === "caught" || state === "over") {
    desired.set(P.x + 5, 4.2, P.z - 3.5);
    look.set((P.x + W.x) / 2, 1.3, (P.z + W.z) / 2);
  } else {
    desired.set(P.x * 0.8, 5.2, P.z + 9.5);
    look.set(P.x * 0.9, 1.4, P.z - 8);
  }
  if (state === "menu") {
    const a = worldT * 0.15;
    desired.set(P.x + Math.sin(a) * 9, 3.2, P.z + 5 + Math.cos(a) * 9);
    look.set(P.x, 1.5, P.z + 5);
  }
  camera.position.x = damp(camera.position.x, desired.x, 4, dt);
  camera.position.y = damp(camera.position.y, desired.y, 4, dt);
  camera.position.z = damp(camera.position.z, desired.z, 4, dt);
  camLook.x = damp(camLook.x, look.x, 6, dt);
  camLook.y = damp(camLook.y, look.y, 6, dt);
  camLook.z = damp(camLook.z, look.z, 6, dt);
  camera.lookAt(camLook);
  if (state === "play" && gap < 5) {
    const k = (5 - gap) / 5;
    camera.position.x += rand(-1, 1) * 0.06 * k;
    camera.position.y += rand(-1, 1) * 0.06 * k;
  }
  skyGroup.position.set(camera.position.x, 0, camera.position.z);
  sun.position.copy(him.root.position).add(SUN_OFFSET);
  sun.target.position.copy(him.root.position);
}

// ---------------------------------------------------------------- HUD
const bubbleEl = $("bubble");
const projV = V3(0, 0, 0);
let hudCache = {};
function setText(id, v) {
  if (hudCache[id] !== v) {
    hudCache[id] = v;
    $(id).textContent = v;
  }
}
function updateHUD(gap) {
  setText("dist", String(Math.max(0, Math.floor(-P.z))));
  setText("best", String(best));
  setText("roses", String(P.roses));
  setText("gap", W.stun > 0 ? "😍 distracted!" : `${gap.toFixed(1)}m behind you`);
  const danger = clamp(1 - gap / 30, 0, 1);
  const fill = $("dangerFill");
  fill.style.width = `${danger * 100}%`;
  fill.style.background = danger > 0.75 ? "#ff3b30" : danger > 0.45 ? "#ff9500" : "#4cd964";
  $("stamFill").style.width = `${P.stamina}%`;

  if (bubbleT > 0 && state !== "menu") {
    projV.set(W.x, W.y + 2.9, W.z).project(camera);
    let sx = (projV.x * 0.5 + 0.5) * innerWidth;
    let sy = (-projV.y * 0.5 + 0.5) * innerHeight;
    if (projV.z > 1) sx = innerWidth - sx;
    if (projV.z > 1 || sy > innerHeight - 120) sy = innerHeight - 120;
    sx = clamp(sx, 140, innerWidth - 140);
    sy = clamp(sy, 140, innerHeight - 40);
    bubbleEl.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -100%)`;
    show("bubble", true);
  } else show("bubble", false);
}

// ---------------------------------------------------------------- main loop
function tick(dt) {
  worldT += dt;
  let gap = Math.hypot(P.x - W.x, P.z - W.z);

  if (state === "countdown") {
    const before = Math.ceil(countdown);
    countdown -= dt;
    const after = Math.ceil(countdown);
    if (after !== before && after > 0) {
      big(String(after), 800);
      sfx.count(false);
    }
    if (countdown <= 0) {
      state = "play";
      big("RUN!", 900);
      sfx.count(true);
    }
    her.root.position.set(W.x, 0, W.z);
    her.root.rotation.y = W.yaw;
    W.phase += dt * 10;
    animatePerson(her, W.phase, 0.25, false, dt);
    animatePerson(him, 0, 0, false, dt);
    him.root.position.set(P.x, 0, P.z);
    him.root.rotation.y = P.yaw;
    poseWife(dt, gap);
  } else if (state === "play") {
    playTime += dt;
    updatePlayer(dt);
    gap = updateWife(dt);
    poseWife(dt, gap);
    if (gap < CATCH_DIST && Math.abs(P.y - W.y) < 1.3) gameOver();
    nextLine -= dt;
    if (nextLine <= 0) {
      say(pick(CHASE_LINES), 2.6);
      sfx.shout();
      nextLine = rand(4.5, 7.5);
    }
    if (gap < 9) {
      beatT -= dt;
      if (beatT <= 0) {
        sfx.beat();
        beatT = 0.35 + (gap / 9) * 0.6;
      }
    }
  } else if (state === "caught") {
    caughtT += dt;
    const k = Math.min(1, caughtT / 0.5);
    him.body.rotation.x = k * 1.35;
    animatePerson(him, P.phase, 0, false, dt);
    W.x = damp(W.x, P.x, 3, dt);
    W.z = damp(W.z, P.z + 1.0, 3, dt);
    W.phase += dt * 6;
    poseWife(dt, 0);
    if (caughtT > 2.2) {
      state = "over";
      setText("overDist", String(Math.floor(-P.z)));
      setText("overBest", String(best));
      $("overLine").textContent = pick(CAUGHT_LINES);
      show("over", true);
    }
  } else if (state === "menu") {
    W.phase += dt * 6;
    animatePerson(her, W.phase, 0.2, false, dt);
    animatePerson(him, 0, 0, false, dt);
    poseWife(dt, 10);
  }

  if (bubbleT > 0 && state !== "paused") bubbleT -= dt;

  if (state !== "paused") {
    updateChunks(P.z);
    updateSea(worldT, P.z);
    for (const c of chunks.values()) {
      for (const f of c.anims) f(worldT);
      for (const o of c.colliders) {
        if (!o.crab) continue;
        o.x = o.crab.baseX + Math.sin(worldT * o.crab.speed + o.crab.phase) * o.crab.range;
        o.mesh.position.x = o.x;
        o.mesh.rotation.z = Math.sin(worldT * 14) * 0.08;
      }
      for (const p of c.pickups) {
        if (p.taken) continue;
        p.mesh.rotation.y = worldT * 2;
        p.mesh.position.y = 1.05 + Math.sin(worldT * 3 + p.x) * 0.15;
      }
    }
    for (const cl of skyGroup.children) if (cl.userData.drift) cl.position.x += cl.userData.drift * dt;
    updateParticles(dt);
  }
  updateCamera(dt, gap);
  if (state !== "menu") updateHUD(gap);
}

resetActors();
updateChunks(0);
updateSea(0, 0);
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tick(dt);
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
$("loading").remove();
