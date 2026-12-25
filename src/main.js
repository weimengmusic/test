import { Config, SECTOR_TABLE } from './config.js';
import { AudioStudio } from './audio.js';
import { TextureAtlas } from './textures.js';
import { animateDrivers } from './characters.js';
import { buildStarlightGT } from './vehicle.js';

const viewportEl = document.getElementById('viewport');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(Config.themes.pinkCyan.fog, 0.00165);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.15, 1600);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.26;
viewportEl.appendChild(renderer.domElement);

scene.add(new THREE.Mesh(
  new THREE.SphereGeometry(940, 32, 24),
  new THREE.MeshBasicMaterial({ map: TextureAtlas.createSkyTexture(), side: THREE.BackSide, fog: false })
));

const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
envScene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 20, 14), new THREE.MeshBasicMaterial({ map: TextureAtlas.createEnvTexture(), side: THREE.BackSide })));
scene.environment = pmrem.fromScene(envScene, 0.035).texture;

scene.add(new THREE.HemisphereLight(0xffd6f2, 0x2c1d63, 0.96));
const sunLight = new THREE.DirectionalLight(0xfff2fa, 1.95);
sunLight.position.set(85, 130, 65);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 10; sunLight.shadow.camera.far = 360;
const sExt = 95;
sunLight.shadow.camera.left = -sExt; sunLight.shadow.camera.right = sExt;
sunLight.shadow.camera.top = sExt; sunLight.shadow.camera.bottom = -sExt;
sunLight.shadow.bias = -0.0004;
scene.add(sunLight); scene.add(sunLight.target);

const planets = [];
[
  { pos: [-190, 95, -340], r: 34, c: 0xff9ecd, ring: true },
  { pos: [340, 120, -290], r: 24, c: 0x9bf6ff, ring: false },
  { pos: [120, 82, 330], r: 28, c: 0xd8b4fe, ring: true }
].forEach(p => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(p.r, 24, 24), new THREE.MeshStandardMaterial({ color: p.c, roughness: 0.45, emissive: p.c, emissiveIntensity: 0.16 })));
  if (p.ring) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(p.r * 1.68, p.r * 0.11, 12, 48), new THREE.MeshBasicMaterial({ color: 0xe0f7ff, transparent: true, opacity: 0.74 }));
    ring.rotation.x = Math.PI * 0.38; g.add(ring);
  }
  g.position.set(...p.pos); scene.add(g); planets.push(g);
});

const starGeo = new THREE.BufferGeometry();
const starPos = new Float32Array(1200 * 3);
for (let i = 0; i < starPos.length; i += 3) {
  const r = 420 + Math.random() * 340, th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 0.48;
  starPos[i] = r * Math.sin(ph) * Math.cos(th);
  starPos[i + 1] = r * Math.cos(ph) + 16;
  starPos[i + 2] = r * Math.sin(ph) * Math.sin(th);
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff0fa, size: 2.8, transparent: true, opacity: 0.88 })));

const ground = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2200), new THREE.MeshStandardMaterial({ color: Config.palette.deepIndigo, roughness: 0.9 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.1; ground.receiveShadow = true; scene.add(ground);

const ctrlPts = [
  new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -155), new THREE.Vector3(82, 0, -242),
  new THREE.Vector3(205, 0, -220), new THREE.Vector3(252, 0, -110), new THREE.Vector3(172, 0, -34),
  new THREE.Vector3(242, 0, 82), new THREE.Vector3(168, 0, 192), new THREE.Vector3(46, 0, 180), new THREE.Vector3(-25, 0, 108)
];
const curve = new THREE.CatmullRomCurve3(ctrlPts, true, 'catmullrom', 0.45);
const trackSamples = curve.getSpacedPoints(Config.trackSamples);

const roadVerts = [], roadUvs = [], roadIdx = [];
const curbPinkMat = new THREE.MeshStandardMaterial({ color: 0xff85c8, emissive: 0xff4da6, emissiveIntensity: 0.16, roughness: 0.35 });
const curbCyanMat = new THREE.MeshStandardMaterial({ color: 0x9bf6ff, emissive: 0x4cc9f0, emissiveIntensity: 0.14, roughness: 0.35 });
const railMat = new THREE.MeshStandardMaterial({ color: 0x5c469c, metalness: 0.45, roughness: 0.35 });
const boostPads = [];

for (let i = 0; i <= Config.trackSamples; i++) {
  const a = trackSamples[i % Config.trackSamples], b = trackSamples[(i + 1) % Config.trackSamples];
  const tan = new THREE.Vector3().subVectors(b, a).normalize();
  const right = new THREE.Vector3(-tan.z, 0, tan.x);
  const l = a.clone().addScaledVector(right, -Config.trackWidth * 0.5);
  const r = a.clone().addScaledVector(right, Config.trackWidth * 0.5);
  roadVerts.push(l.x, 0.05, l.z, r.x, 0.05, r.z);
  roadUvs.push(0, i / Config.trackSamples, 1, i / Config.trackSamples);

  if (i < Config.trackSamples) {
    const base = i * 2;
    roadIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    const segLen = a.distanceTo(b), yaw = Math.atan2(tan.x, tan.z);
    const cMat = (i % 4 < 2) ? curbPinkMat : curbCyanMat;
    [-1, 1].forEach(side => {
      const cp = a.clone().lerp(b, 0.5).addScaledVector(right, side * (Config.trackWidth * 0.5 + 0.78));
      const curb = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.24, segLen + 0.12), cMat);
      curb.position.set(cp.x, 0.12, cp.z); curb.rotation.y = yaw; curb.receiveShadow = true; scene.add(curb);
      if (i % 3 === 0) {
        const bp = a.clone().lerp(b, 0.5).addScaledVector(right, side * (Config.trackWidth * 0.5 + 2.3));
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, segLen * 3.06), railMat);
        rail.position.set(bp.x, 0.48, bp.z); rail.rotation.y = yaw; scene.add(rail);
      }
    });
    if (i % 120 === 60) {
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 9.0), new THREE.MeshBasicMaterial({ color: 0x7afcff, transparent: true, opacity: 0.72, side: THREE.DoubleSide }));
      pad.rotation.x = -Math.PI / 2; pad.rotation.z = -yaw; pad.position.set(a.x, 0.08, a.z); scene.add(pad);
      boostPads.push(a.clone());
    }
    if (i % 24 === 0) {
      const side = (i / 24) % 2 === 0 ? -1 : 1;
      const tp = a.clone().addScaledVector(right, side * (Config.trackWidth * 0.5 + 6.2));
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.6, 8), new THREE.MeshStandardMaterial({ color: 0xfde2e4 })); trunk.position.y = 1.8;
      const cc = side === -1 ? 0xff9ecd : 0x9bf6ff;
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 1), new THREE.MeshStandardMaterial({ color: cc, emissive: cc, emissiveIntensity: 0.22, roughness: 0.35 })); crown.position.y = 4.6;
      tree.add(trunk, crown); tree.position.copy(tp); scene.add(tree);
    }
  }
}
const roadGeo = new THREE.BufferGeometry();
roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadVerts, 3));
roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
roadGeo.setIndex(roadIdx); roadGeo.computeVertexNormals();
const road = new THREE.Mesh(roadGeo, new THREE.MeshPhysicalMaterial({ map: TextureAtlas.createRoadTexture(), roughness: 0.45, metalness: 0.16, clearcoat: 0.25 }));
road.receiveShadow = true; scene.add(road);

const playerCar = buildStarlightGT(Config.themes.pinkCyan.primary, Config.themes.pinkCyan.accent, true, false); scene.add(playerCar.root);
const ghostCar = buildStarlightGT(Config.palette.cyan, Config.palette.pink, false, true); ghostCar.root.visible = false; scene.add(ghostCar.root);

const celebGroup = new THREE.Group(), celebParticles = [];
const celebGeo = new THREE.OctahedronGeometry(0.38, 0);
for (let i = 0; i < 72; i++) {
  const m = new THREE.Mesh(celebGeo, new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xff9ecd : 0x9bf6ff }));
  m.visible = false; celebGroup.add(m);
  celebParticles.push({ mesh: m, angle: Math.random() * Math.PI * 2, radius: 3 + Math.random() * 11.5, speed: 0.02 + Math.random() * 0.032, yOff: Math.random() * 10 });
}
scene.add(celebGroup);

const skids = [], skidGeo = new THREE.PlaneGeometry(0.4, 1.05);
const skidMat = new THREE.MeshBasicMaterial({ color: 0x171030, transparent: true, opacity: 0.48, depthWrite: false });
function spawnSkid(p, rotY) {
  const m = new THREE.Mesh(skidGeo, skidMat.clone());
  m.rotation.x = -Math.PI / 2; m.rotation.z = rotY; m.position.set(p.x, 0.065, p.z);
  scene.add(m); skids.push({ mesh: m, life: 60 });
}

let gameMode = 'menu', cameraMode = 0, showGhost = true, ultraQuality = true, themeKey = 'pinkCyan';
const camLabels = ['CHASE', 'HOOD', 'COCKPIT'];
const pos = new THREE.Vector3(), prevPos = new THREE.Vector3(), vel = new THREE.Vector3();
let yaw = 0, prevYaw = 0, slipYaw = 0, prevSlipYaw = 0, steerSmoothed = 0;
let gear = 1, boostCharge = 35, boostTimer = 0, topKmh = 0, score = 0;
let lap = 1, lastU = 0, progress = 0, lapStartMs = 0, bestLapMs = null, raceStartMs = 0;
let introElapsed = 0, victoryElapsed = 0, countdownTimerId = null;
let currentLapFrames = [], bestGhostFrames = [];
const input = { up: false, down: false, left: false, right: false, hb: false, boost: false };

function yawToForward(a) { return new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)); }
function closestTrack(p) {
  let best = 0, minD = Infinity;
  for (let i = 0; i < trackSamples.length; i++) { const d = p.distanceToSquared(trackSamples[i]); if (d < minD) { minD = d; best = i; } }
  return { u: best / Config.trackSamples, pt: trackSamples[best], dist: Math.sqrt(minD) };
}
function resetGrid() {
  const p0 = trackSamples[0], p1 = trackSamples[1];
  const tan = new THREE.Vector3().subVectors(p1, p0).normalize();
  yaw = prevYaw = Math.atan2(-tan.x, -tan.z);
  pos.copy(p0); prevPos.copy(pos); vel.set(0, 0, 0);
  slipYaw = prevSlipYaw = 0; steerSmoothed = 0;
  gear = 1; boostCharge = 35; boostTimer = 0; topKmh = 0; score = 0;
  lap = 1; lastU = 0; progress = 0; currentLapFrames = [];
  celebParticles.forEach(p => (p.mesh.visible = false));
  playerCar.root.position.copy(pos); playerCar.root.rotation.y = yaw;
}
function fmtTime(ms) {
  const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), cs = Math.floor((ms % 1000) / 10);
  return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(cs).padStart(2,'0')}`;
}

function beginCountdown() {
  if (countdownTimerId) clearInterval(countdownTimerId);
  document.getElementById('entrance-banner').style.display = 'none';
  document.getElementById('emote-bubble').style.display = 'none';
  const cd = document.getElementById('countdown'); cd.style.display = 'block';
  gameMode = 'countdown'; let n = 3; cd.textContent = n;
  AudioStudio.setMood('race'); AudioStudio.playCountdownTick(false);
  countdownTimerId = setInterval(() => {
    n--;
    if (n > 0) { cd.textContent = n; AudioStudio.playCountdownTick(false); }
    else if (n === 0) {
      cd.textContent = 'GO'; gameMode = 'race';
      raceStartMs = lapStartMs = performance.now();
      vel.copy(yawToForward(yaw)).multiplyScalar(0.34);
      AudioStudio.playCountdownTick(true); AudioStudio.playBoostBurst();
    } else { cd.style.display = 'none'; clearInterval(countdownTimerId); countdownTimerId = null; }
  }, Config.countdownStepMs);
}

function startIntro() {
  AudioStudio.init(); AudioStudio.setMood('calm'); resetGrid();
  document.getElementById('overlay').style.display = 'none';
  document.getElementById('hud').classList.add('visible');
  document.getElementById('entrance-banner').style.display = 'block';
  const b = document.getElementById('emote-bubble'); b.textContent = '嗨！一起出發吧 ★'; b.style.display = 'block';
  introElapsed = 0; gameMode = 'intro'; AudioStudio.playGreetingChime();
}

function showVictory() {
  gameMode = 'victory'; victoryElapsed = 0;
  AudioStudio.updateEngine(0, false, false); AudioStudio.setMood('victory'); AudioStudio.playVictoryFanfare();
  const flash = document.getElementById('flash-overlay'); flash.classList.add('active'); setTimeout(() => flash.classList.remove('active'), 420);
  const b = document.getElementById('emote-bubble'); b.textContent = 'YA！星河完賽勝利 ★'; b.style.display = 'block';
  const totalMs = performance.now() - raceStartMs;
  celebParticles.forEach(p => (p.mesh.visible = true));
  document.getElementById('sum-total').textContent = fmtTime(totalMs);
  document.getElementById('sum-best').textContent = bestLapMs ? fmtTime(bestLapMs) : fmtTime(totalMs / Config.totalLaps);
  document.getElementById('sum-top').textContent = `${topKmh} KM/H`;
  document.getElementById('victory-stats').style.display = 'grid';
  document.getElementById('ctrl-grid').style.display = 'none';
  document.getElementById('replay-intro-btn').style.display = 'inline-block';
  document.getElementById('ov-title').textContent = '★ 星河完賽勝利 ★';
  document.getElementById('ov-desc').textContent = '崴崴與孟孟舉手歡呼慶祝，星光煙火已為你們點亮！';
  document.getElementById('start-btn').textContent = '再跑一局';
  document.getElementById('overlay').style.display = 'flex';
}

document.getElementById('start-btn').addEventListener('click', startIntro);
document.getElementById('replay-intro-btn').addEventListener('click', startIntro);
document.getElementById('skip-intro-btn').addEventListener('click', beginCountdown);
document.getElementById('mute-btn').addEventListener('click', () => {
  const m = AudioStudio.toggleMute();
  document.getElementById('mute-btn').textContent = m ? '♪ BGM OFF' : '♪ BGM ON';
});
document.getElementById('quality-btn').addEventListener('click', () => {
  ultraQuality = !ultraQuality;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, ultraQuality ? 2 : 1));
  renderer.shadowMap.enabled = ultraQuality;
  document.getElementById('quality-btn').textContent = ultraQuality ? '✦ ULTRA' : '✦ HIGH';
});
document.getElementById('theme-btn').addEventListener('click', () => {
  themeKey = themeKey === 'pinkCyan' ? 'auroraMint' : 'pinkCyan';
  const th = Config.themes[themeKey];
  playerCar.paintMat.color.setHex(th.primary);
  playerCar.accentMat.color.setHex(th.accent);
  scene.fog.color.setHex(th.fog);
  curbPinkMat.color.setHex(th.curbA); curbCyanMat.color.setHex(th.curbB);
  document.getElementById('theme-btn').textContent = th.label;
});

function syncHudFlags() { document.getElementById('cam-val').textContent = `${camLabels[cameraMode]} · ${showGhost ? 'ON' : 'OFF'}`; }
window.addEventListener('keydown', e => {
  if (e.code === 'KeyW' || e.code === 'ArrowUp') input.up = true;
  if (e.code === 'KeyS' || e.code === 'ArrowDown') input.down = true;
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = true;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = true;
  if (e.code === 'Space') { e.preventDefault(); input.hb = true; }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') input.boost = true;
  if (e.code === 'KeyV') { cameraMode = (cameraMode + 1) % camLabels.length; syncHudFlags(); }
  if (e.code === 'KeyG') { showGhost = !showGhost; syncHudFlags(); }
});
window.addEventListener('keyup', e => {
  if (e.code === 'KeyW' || e.code === 'ArrowUp') input.up = false;
  if (e.code === 'KeyS' || e.code === 'ArrowDown') input.down = false;
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = false;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = false;
  if (e.code === 'Space') input.hb = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') input.boost = false;
});
function bindHold(id, k) {
  const el = document.getElementById(id);
  const on = e => { e.preventDefault(); input[k] = true; el.classList.add('on'); };
  const off = () => { input[k] = false; el.classList.remove('on'); };
  el.addEventListener('pointerdown', on);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => el.addEventListener(ev, off));
}
bindHold('t-left', 'left'); bindHold('t-right', 'right'); bindHold('t-brake', 'down'); bindHold('t-hb', 'hb');
document.getElementById('t-boost').addEventListener('pointerdown', e => { e.preventDefault(); input.boost = true; });
window.addEventListener('pointerup', () => { input.boost = false; });

const mCanvas = document.getElementById('minimap'), mCtx = mCanvas.getContext('2d');
let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity;
trackSamples.forEach(p => { bx0 = Math.min(bx0, p.x); bx1 = Math.max(bx1, p.x); bz0 = Math.min(bz0, p.z); bz1 = Math.max(bz1, p.z); });
function drawMap() {
  mCtx.clearRect(0, 0, 116, 116);
  const sc = Math.min(94 / (bx1 - bx0), 94 / (bz1 - bz0));
  const ox = (116 - (bx1 - bx0) * sc) * 0.5, oz = (116 - (bz1 - bz0) * sc) * 0.5;
  mCtx.beginPath();
  trackSamples.forEach((p, i) => { const x = ox + (p.x - bx0) * sc, y = oz + (p.z - bz0) * sc; i ? mCtx.lineTo(x, y) : mCtx.moveTo(x, y); });
  mCtx.closePath(); mCtx.strokeStyle = 'rgba(255,215,245,0.48)'; mCtx.lineWidth = 3.5; mCtx.stroke();
  mCtx.fillStyle = '#ff85c8'; mCtx.beginPath(); mCtx.arc(ox + (pos.x - bx0) * sc, oz + (pos.z - bz0) * sc, 4.6, 0, Math.PI * 2); mCtx.fill();
}

function stepPhysics() {
  prevPos.copy(pos); prevYaw = yaw; prevSlipYaw = slipYaw;
  if (gameMode === 'intro') { introElapsed += Config.fixedDt; AudioStudio.updateEngine(0.22, true, false); if (introElapsed >= Config.introDuration) beginCountdown(); return; }
  if (gameMode === 'countdown') { AudioStudio.updateEngine(0.32, true, false); return; }
  if (gameMode === 'victory') {
    victoryElapsed += Config.fixedDt;
    celebParticles.forEach(p => { p.angle += p.speed; p.mesh.position.set(pos.x + Math.cos(p.angle) * p.radius, 1.6 + ((victoryElapsed * 2.6 + p.yOff) % 9.5), pos.z + Math.sin(p.angle) * p.radius); p.mesh.rotation.y += 0.06; });
    return;
  }

  const fwd = yawToForward(yaw), right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const targetSteer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  steerSmoothed += (targetSteer - steerSmoothed) * (targetSteer !== 0 ? 0.14 : 0.2);

  const spd = vel.length(), fwdSpd = vel.dot(fwd), latSpd = vel.dot(right);
  if (input.boost && boostCharge >= Config.boostTriggerThreshold && boostTimer <= 0) { boostTimer = Math.round(boostCharge * 1.2); boostCharge = 0; AudioStudio.playBoostBurst(); }
  if (boostTimer > 0) boostTimer--;

  let accel = Config.baseAccel;
  if (boostTimer > 0) accel = Config.boostAccel;
  else if (input.down) accel = fwdSpd > 0.1 ? Config.brakeAccel : Config.reverseAccel;

  const speedGain = Math.min(1, 0.45 + spd * 0.7) / (1 + spd * 0.14);
  const turnRate = input.hb ? 0.044 : 0.034;
  yaw += steerSmoothed * turnRate * speedGain * 1.35;

  const nextFwd = yawToForward(yaw), nextRight = new THREE.Vector3(-nextFwd.z, 0, nextFwd.x);
  const sliding = input.hb && Math.abs(steerSmoothed) > 0.16 && spd > 0.35;
  const latGrip = sliding ? 0.94 : 0.76, drag = sliding ? 0.988 : 0.992;

  let newFwdSpd = fwdSpd * drag + accel;
  const cap = boostTimer > 0 ? Config.maxBoostSpeed : Config.maxBaseSpeed;
  if (newFwdSpd > cap) newFwdSpd = cap;
  if (newFwdSpd < Config.maxReverseSpeed) newFwdSpd = Config.maxReverseSpeed;

  vel.copy(nextFwd).multiplyScalar(newFwdSpd).addScaledVector(nextRight, latSpd * latGrip);
  pos.add(vel);

  const info = closestTrack(pos), maxOff = Config.trackWidth * 0.5 - 1.35;
  if (info.dist > maxOff) {
    const n = new THREE.Vector3().subVectors(info.pt, pos).setY(0).normalize();
    pos.copy(info.pt).addScaledVector(n, -maxOff);
    const vn = vel.dot(n);
    if (vn < 0) { vel.addScaledVector(n, -vn * 1.15); vel.multiplyScalar(0.95); }
  }

  for (const pad of boostPads) {
    if (pos.distanceToSquared(pad) < 24 && boostTimer < 18) {
      boostTimer = 28; score += 250; AudioStudio.playBoostBurst();
    }
  }

  if (sliding) {
    boostCharge = Math.min(Config.maxBoostCharge, boostCharge + 1.0);
    score += 4;
    slipYaw += (steerSmoothed * 0.34 - slipYaw) * 0.13;
    if (Math.random() < 0.75) {
      spawnSkid(pos.clone().addScaledVector(nextFwd, -1.1).addScaledVector(nextRight, -1.08), yaw + slipYaw);
      spawnSkid(pos.clone().addScaledVector(nextFwd, -1.1).addScaledVector(nextRight, 1.08), yaw + slipYaw);
    }
  } else slipYaw += (0 - slipYaw) * 0.15;

  const elapsedLapMs = performance.now() - lapStartMs;
  currentLapFrames.push({ t: elapsedLapMs, x: pos.x, z: pos.z, yaw: yaw + slipYaw });
  if (bestGhostFrames.length > 0 && showGhost) {
    ghostCar.root.visible = true;
    let gf = bestGhostFrames[bestGhostFrames.length - 1];
    for (let i = 0; i < bestGhostFrames.length; i++) { if (bestGhostFrames[i].t >= elapsedLapMs) { gf = bestGhostFrames[i]; break; } }
    ghostCar.root.position.set(gf.x, 0, gf.z); ghostCar.root.rotation.y = gf.yaw;
  } else ghostCar.root.visible = false;

  const kmh = Math.max(0, Math.round(vel.length() * Config.speedToKmhFactor));
  if (kmh > topKmh) topKmh = kmh;
  gear = Math.min(6, Math.max(1, Math.floor(kmh / 46) + 1));
  const rpmNorm = Math.min(1, ((kmh % 46) / 46) * 0.72 + (boostTimer > 0 ? 0.28 : 0.2));
  AudioStudio.updateEngine(rpmNorm, gameMode === 'race', boostTimer > 0);

  let du = info.u - lastU; if (du < -0.5) du += 1; if (du > 0.5) du -= 1;
  progress += du; lastU = info.u;

  const sec = SECTOR_TABLE[Math.floor(info.u * SECTOR_TABLE.length) % SECTOR_TABLE.length];
  const newLap = Math.max(1, Math.min(Config.totalLaps, Math.floor(progress) + 1));
  if (newLap > lap && gameMode === 'race') {
    if (bestLapMs === null || elapsedLapMs < bestLapMs) { bestLapMs = elapsedLapMs; bestGhostFrames = currentLapFrames.slice(); }
    score += 1000; currentLapFrames = []; lapStartMs = performance.now();
  }
  lap = newLap;

  sunLight.target.position.copy(pos); sunLight.position.set(pos.x + 85, 130, pos.z + 65);
  document.getElementById('lap-val').textContent = `${lap}/${Config.totalLaps}`;
  document.getElementById('gear-val').textContent = gear;
  document.getElementById('spd-val').textContent = kmh;
  document.getElementById('score-val').textContent = score;
  document.getElementById('rpm-bar').style.width = `${rpmNorm * 100}%`;
  document.getElementById('boost-bar').style.width = `${boostCharge}%`;
  document.getElementById('boost-overlay').classList.toggle('active', boostTimer > 0);
  document.getElementById('telemetry-msg').textContent = boostTimer > 0 ? 'STARLIGHT BOOST ACTIVE' : (sliding ? 'SLIP · CHARGING' : `${sec.name} · ${sec.hint}`);

  if (gameMode === 'race') {
    document.getElementById('cur-time').textContent = fmtTime(elapsedLapMs);
    if (bestLapMs !== null) {
      document.getElementById('best-time').textContent = fmtTime(bestLapMs);
      const dSec = (elapsedLapMs - bestLapMs) / 1000;
      const dEl = document.getElementById('delta-val');
      dEl.textContent = `${dSec >= 0 ? '+' : ''}${dSec.toFixed(2)}s`;
      dEl.className = `val ${dSec >= 0 ? 'delta-pos' : 'delta-neg'}`;
    }
    if (progress >= Config.totalLaps) showVictory();
  }
}

let fpsCount = 0, fpsLast = performance.now();
function renderFrame(alpha) {
  planets.forEach((p, i) => { p.rotation.y += 0.0018 * (i % 2 === 0 ? 1 : -1); });
  const rPos = new THREE.Vector3().lerpVectors(prevPos, pos, alpha);
  const rYaw = prevYaw + (yaw - prevYaw) * alpha;
  const rSlip = prevSlipYaw + (slipYaw - prevSlipYaw) * alpha;

  playerCar.root.position.copy(rPos); playerCar.root.rotation.y = rYaw + rSlip;
  playerCar.body.rotation.z += (-steerSmoothed * 0.085 - playerCar.body.rotation.z) * 0.2;
  playerCar.wheelPivot.rotation.z = steerSmoothed * 0.85;
  playerCar.frontPivots.forEach(p => (p.rotation.y = steerSmoothed * 0.35));
  playerCar.spinWheels.forEach(w => (w.rotation.x -= vel.length() * 0.9));
  animateDrivers(playerCar.drivers, gameMode, introElapsed, victoryElapsed, steerSmoothed, boostTimer > 0);
  playerCar.flames.forEach(f => { f.visible = boostTimer > 0; f.scale.z = 0.72 + Math.random() * 0.72; });

  for (let i = skids.length - 1; i >= 0; i--) {
    skids[i].life--; skids[i].mesh.material.opacity = (skids[i].life / 60) * 0.48;
    if (skids[i].life <= 0) { scene.remove(skids[i].mesh); skids.splice(i, 1); }
  }

  const fwd = yawToForward(rYaw + rSlip * 0.35);
  if (gameMode === 'intro') {
    const t = Math.min(1, introElapsed / Config.introDuration);
    const angle = -2.55 + t * 2.55, dist = 10.6 - t * 3.0;
    camera.position.lerp(rPos.clone().add(new THREE.Vector3(Math.sin(angle) * dist, 3.3 - t * 0.2, Math.cos(angle) * dist)), 0.14);
    camera.lookAt(rPos.clone().add(new THREE.Vector3(0, 1.55, 0)));
  } else if (gameMode === 'victory') {
    const a = victoryElapsed * 0.65;
    camera.position.lerp(rPos.clone().add(new THREE.Vector3(Math.sin(a) * 10.2, 4.2, Math.cos(a) * 10.2)), 0.1);
    camera.lookAt(rPos.clone().add(new THREE.Vector3(0, 1.85, 0)));
  } else {
    const targetFov = (boostTimer > 0 ? 68 : 52) + vel.length() * 3.8;
    camera.fov += (targetFov - camera.fov) * 0.14; camera.updateProjectionMatrix();
    const shake = boostTimer > 0 ? (Math.random() - 0.5) * 0.055 : 0;
    if (cameraMode === 0) {
      camera.position.lerp(rPos.clone().addScaledVector(fwd, -7.6).add(new THREE.Vector3(shake, 3.15 + shake, shake)), 0.18);
      camera.lookAt(rPos.clone().addScaledVector(fwd, 13).add(new THREE.Vector3(0, 1.15, 0)));
    } else if (cameraMode === 1) {
      camera.position.copy(rPos).addScaledVector(fwd, 1.35).add(new THREE.Vector3(shake, 1.34 + shake, 0));
      camera.lookAt(rPos.clone().addScaledVector(fwd, 19).add(new THREE.Vector3(0, 1.0, 0)));
    } else {
      camera.position.copy(rPos).addScaledVector(fwd, -0.05).add(new THREE.Vector3(-0.38 + shake, 1.52 + shake, 0));
      camera.lookAt(rPos.clone().addScaledVector(fwd, 23).add(new THREE.Vector3(-0.38, 1.25, 0)));
    }
  }

  drawMap(); renderer.render(scene, camera);
  fpsCount++; const now = performance.now();
  if (now - fpsLast >= 500) { document.getElementById('fps-val').textContent = Math.round((fpsCount * 1000) / (now - fpsLast)); fpsCount = 0; fpsLast = now; }
}

let lastTs = performance.now(), acc = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - lastTs) / 1000); lastTs = now; acc += dt;
  while (acc >= Config.fixedDt) { if (gameMode !== 'menu') stepPhysics(); acc -= Config.fixedDt; }
  renderFrame(acc / Config.fixedDt);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

resetGrid(); requestAnimationFrame(loop);


// === WeiMeng v3 Interactive Layer ===
(function initStarlightV3Layer() {
  let combo = 1;
  let comboTimer = 0;
  const comboMax = 4.5;
  let cameraModeIdx = 0;
  const cameraModes = ['追尾星光', '全景巡航', '戲劇低角'];

  const comboHud = document.getElementById('combo-hud');
  const comboVal = document.getElementById('combo-value');
  const comboFill = document.getElementById('combo-meter-fill');

  function showToast(msg) {
    const old = document.querySelector('.toast-banner');
    if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'toast-banner';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1900);
  }

  function triggerPhotoCapture() {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;
    const flash = document.createElement('div');
    flash.className = 'photo-flash';
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 480);

    try {
      const link = document.createElement('a');
      link.download = `weimeng-starlight-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      showToast('📸 已儲存星光賽道紀念照！');
    } catch (_) {
      showToast('📸 拍照特效已觸發（請使用瀏覽器截圖儲存）');
    }
  }

  function bumpCombo() {
    combo = Math.min(12, combo + 1);
    comboTimer = comboMax;
    if (comboHud && comboVal) {
      comboHud.classList.remove('hidden');
      comboHud.classList.add('pulse');
      comboVal.textContent = `x${combo}`;
      setTimeout(() => comboHud.classList.remove('pulse'), 180);
    }
    import('./audio.js').then(m => m.playStarChime && m.playStarChime(combo)).catch(() => {});
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'p' || e.key === 'P') triggerPhotoCapture();
    if (e.key === 'c' || e.key === 'C') {
      cameraModeIdx = (cameraModeIdx + 1) % cameraModes.length;
      window.__wmCameraMode = cameraModeIdx;
      showToast(`🎥 視角切換：${cameraModes[cameraModeIdx]}`);
    }
    if (e.key === 'b' || e.key === 'B' || e.key === 'Shift') {
      bumpCombo();
    }
  });

  document.getElementById('btn-photo')?.addEventListener('click', triggerPhotoCapture);
  document.getElementById('btn-camera-mode')?.addEventListener('click', () => {
    cameraModeIdx = (cameraModeIdx + 1) % cameraModes.length;
    window.__wmCameraMode = cameraModeIdx;
    showToast(`🎥 視角切換：${cameraModes[cameraModeIdx]}`);
  });

  let lastT = performance.now();
  function tick(now) {
    const dt = Math.min(0.1, (now - lastT) / 1000);
    lastT = now;
    if (combo > 1) {
      comboTimer -= dt;
      if (comboFill) comboFill.style.width = `${Math.max(0, (comboTimer / comboMax) * 100)}%`;
      if (comboTimer <= 0) {
        combo = 1;
        if (comboHud) comboHud.classList.add('hidden');
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();


import { COCKPIT_CONFIG_V4 } from './config.js';
import { CockpitAudioEngineV4 } from './audio.js';
import { getCrewRadioLine } from './characters.js';
import { TailBoostController } from './vehicle.js';
import { TelemetryLogV4 } from './telemetry-catalog.js';

(() => {
  const canvas = document.getElementById('race-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const mini = document.getElementById('minimap-box');
  const mctx = mini ? mini.getContext('2d') : null;
  const wrap = document.getElementById('game-wrap');
  const speedLines = document.getElementById('speed-lines');
  const vignette = document.getElementById('vignette-fx');
  const callout = document.getElementById('callout');
  const crewNote = document.getElementById('crew-note');
  const sectorFeed = document.getElementById('sector-feed');

  const shiftLights = document.getElementById('shift-lights');
  const leds = [];
  if (shiftLights && shiftLights.children.length === 0) {
    for (let i = 0; i < 10; i++) {
      const el = document.createElement('div');
      el.className = 'shift-led';
      shiftLights.appendChild(el);
      leds.push(el);
    }
  }

  const audio = new CockpitAudioEngineV4();
  const boostCtrl = new TailBoostController(COCKPIT_CONFIG_V4.tailBoost);
  const telemetryLog = new TelemetryLogV4(6);

  const STORAGE_KEY = 'weimeng_gt_v4_best_lap';
  let bestLap = Number(localStorage.getItem(STORAGE_KEY) || 0) || null;
  let eco = false;
  let camIdx = 0;
  let started = false;
  let calloutTimer = null;

  const SEG_COUNT = 320;
  const SEG_LEN = 200;
  const track = Array.from({ length: SEG_COUNT }, (_, i) => {
    let curve = 0;
    if (i > 24 && i < 74) curve = Math.sin(((i - 24) / 50) * Math.PI) * 2.5;
    else if (i > 106 && i < 158) curve = -Math.sin(((i - 106) / 50) * Math.PI) * 3.2;
    else if (i > 184 && i < 248) curve = Math.sin(((i - 184) / 64) * Math.PI * 2) * 2.3;
    else if (i > 268 && i < 308) curve = Math.sin(((i - 268) / 40) * Math.PI) * 2.9;
    return { index: i, curve };
  });

  const car = {
    z: 0, x: 0, speed: 0, maxSpeed: 14200,
    steer: 0, yawLag: 0, driftCharge: 55,
    gLat: 0, gLon: 0, lap: 1, lapTime: 0, score: 0,
    nearMissCd: 0, particles: []
  };

  const rivals = [
    { offset: -0.45, z: 18000, speed: 9900, color: '#ff8fb8' },
    { offset: 0.48,  z: 33000, speed: 10700, color: '#78d6ff' },
    { offset: -0.14, z: 50000, speed: 11400, color: '#ffd447' }
  ];

  const input = { left: false, right: false, gas: false, brake: false, boost: false };

  function showCallout(text, color = '#78d6ff') {
    if (!callout) return;
    callout.textContent = text;
    callout.style.color = color;
    callout.style.borderColor = color;
    callout.classList.add('show');
    clearTimeout(calloutTimer);
    calloutTimer = setTimeout(() => callout.classList.remove('show'), 950);
    telemetryLog.push('EVT', text);
  }

  function resetRace() {
    car.z = 0; car.x = 0; car.speed = 0; car.steer = 0; car.yawLag = 0;
    car.driftCharge = 55; car.lap = 1; car.lapTime = 0; car.score = 0;
    car.particles.length = 0;
    boostCtrl.timer = 0; boostCtrl.phase = 'IDLE';
    showCallout('GRID RESET // 重新起跑', '#3dff9a');
  }

  function cycleCam() {
    camIdx = (camIdx + 1) % COCKPIT_CONFIG_V4.cameraModes.length;
    const btn = document.getElementById('btn-cam');
    if (btn) btn.textContent = COCKPIT_CONFIG_V4.cameraModes[camIdx].label;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'KeyA'].includes(e.code)) input.left = true;
    if (['ArrowRight', 'KeyD'].includes(e.code)) input.right = true;
    if (['ArrowUp', 'KeyW'].includes(e.code)) input.gas = true;
    if (['ArrowDown', 'KeyS'].includes(e.code)) input.brake = true;
    if (['ShiftLeft', 'ShiftRight', 'Space'].includes(e.code)) { e.preventDefault(); input.boost = true; }
    if (e.code === 'KeyC') cycleCam();
    if (e.code === 'KeyR') resetRace();
  });
  window.addEventListener('keyup', (e) => {
    if (['ArrowLeft', 'KeyA'].includes(e.code)) input.left = false;
    if (['ArrowRight', 'KeyD'].includes(e.code)) input.right = false;
    if (['ArrowUp', 'KeyW'].includes(e.code)) input.gas = false;
    if (['ArrowDown', 'KeyS'].includes(e.code)) input.brake = false;
    if (['ShiftLeft', 'ShiftRight', 'Space'].includes(e.code)) input.boost = false;
  });

  document.querySelectorAll('.t-btn').forEach((btn) => {
    const k = btn.dataset.key;
    const down = (ev) => { ev.preventDefault(); input[k] = true; btn.classList.add('pressed'); };
    const up = (ev) => { ev.preventDefault(); input[k] = false; btn.classList.remove('pressed'); };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
  });

  document.getElementById('btn-cam')?.addEventListener('click', cycleCam);
  document.getElementById('btn-audio')?.addEventListener('click', (e) => {
    audio.setEnabled(!audio.enabled);
    e.target.textContent = `音效: ${audio.enabled ? '開' : '關'}`;
  });
  document.getElementById('btn-eco')?.addEventListener('click', (e) => {
    eco = !eco;
    if (wrap) wrap.dataset.eco = String(eco);
    e.target.textContent = `省電: ${eco ? '開' : '關'}`;
    e.target.classList.toggle('active', eco);
    resize();
  });
  document.getElementById('btn-reset')?.addEventListener('click', resetRace);
  document.getElementById('start-btn')?.addEventListener('click', () => {
    audio.unlock();
    started = true;
    const overlay = document.getElementById('start-overlay');
    if (overlay) overlay.style.display = 'none';
    audio.playPopBang(1.25);
    showCallout('ENGINE ON // 帥尾待命', '#ff8fb8');
  });

  function resize() {
    const dpr = eco ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function spawnParticles(n, color, spread = 1) {
    if (eco) return;
    for (let i = 0; i < n; i++) {
      car.particles.push({
        x: window.innerWidth * 0.5 + (Math.random() - 0.5) * 120 * spread,
        y: window.innerHeight * 0.74 + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 260 * spread,
        vy: -50 - Math.random() * 140,
        life: 0.25 + Math.random() * 0.3,
        maxLife: 0.55,
        size: 3 + Math.random() * 5,
        color
      });
    }
  }

  function update(dt) {
    if (!started) return;
    const prevSpeed = car.speed;
    const trackLen = SEG_COUNT * SEG_LEN;
    const seg = track[Math.floor(car.z / SEG_LEN) % SEG_COUNT];

    const steerTarget = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    car.steer += (steerTarget - car.steer) * Math.min(1, dt * 11.5);

    if (input.boost) {
      const ig = boostCtrl.tryIgnite(car.driftCharge);
      if (ig.ignited) {
        car.driftCharge = Math.max(0, car.driftCharge - ig.cost);
        audio.playPopBang(1.45);
        if (navigator.vibrate) navigator.vibrate([25, 18, 42]);
        showCallout('TAIL IGNITE // 帥尾點火', '#ff8fb8');
      }
    }

    const b = boostCtrl.step(dt);
    if (b.phase === 'SURGE') spawnParticles(2, '#78d6ff', 1.25);
    if (b.phase === 'TAIL_EXIT') {
      spawnParticles(2, '#ff3b5c', 0.95);
      if (b.popBang) audio.playPopBang(0.85);
    }
    if (b.justFinished) showCallout('POP & BANG // 帥尾收官', '#ffd447');

    const onKerbs = Math.abs(car.x) > 0.92 && Math.abs(car.x) <= 1.16;
    const offRoad = Math.abs(car.x) > 1.16;
    const accel = input.gas ? 7200 : (input.brake ? -11800 : -2150);
    const maxEff = car.maxSpeed * b.mult * (offRoad ? 0.66 : 1);
    car.speed = Math.max(0, Math.min(maxEff, car.speed + accel * dt));

    const speedRatio = Math.min(1, car.speed / 4600);
    car.x += car.steer * dt * 1.48 * speedRatio;
    car.x -= seg.curve * dt * 0.36 * speedRatio;
    car.x = Math.max(-1.45, Math.min(1.45, car.x));

    const isDrifting = Math.abs(car.steer) > 0.42 && car.speed > 4300;
    const exitWiggle = b.phase === 'TAIL_EXIT' ? Math.sin(boostCtrl.exitElapsed * 20) * 0.09 : 0;
    const targetYaw = car.steer * (isDrifting ? 0.35 : 0.14) + exitWiggle;
    car.yawLag += (targetYaw - car.yawLag) * Math.min(1, dt * 8.8);

    if (isDrifting) {
      car.driftCharge = Math.min(100, car.driftCharge + dt * 25);
      car.score += Math.floor(dt * 150);
      spawnParticles(1, '#f3f6ff', 0.7);
    } else {
      car.driftCharge = Math.min(100, car.driftCharge + dt * 4.8);
    }

    car.gLat += (car.steer * speedRatio * (isDrifting ? 1.9 : 1.05) - car.gLat) * Math.min(1, dt * 10);
    car.gLon += (((car.speed - prevSpeed) / (dt * 6400)) - car.gLon) * Math.min(1, dt * 10);

    car.z += car.speed * dt;
    car.lapTime += dt;
    if (car.z >= trackLen) {
      car.z -= trackLen;
      if (bestLap === null || car.lapTime < bestLap) {
        bestLap = car.lapTime;
        localStorage.setItem(STORAGE_KEY, bestLap.toFixed(2));
      }
      car.lapTime = 0;
      car.lap = Math.min(COCKPIT_CONFIG_V4.totalLaps, car.lap + 1);
      showCallout(`LAP ${car.lap} // CLEAN EXIT`, '#3dff9a');
    }

    car.nearMissCd = Math.max(0, car.nearMissCd - dt);
    let ahead = 0;
    rivals.forEach((r) => {
      r.z = (r.z + r.speed * dt) % trackLen;
      if (r.z > car.z) ahead += 1;
      const dz = Math.abs(r.z - car.z);
      const dx = Math.abs(r.offset - car.x);
      if (dz < 360 && dx < 0.25) {
        car.speed *= 0.72;
        car.driftCharge = Math.max(0, car.driftCharge - 14);
        showCallout('BUMP // 碰撞減速', '#ff3b5c');
      } else if (dz < 560 && dx < 0.58 && car.nearMissCd <= 0 && car.speed > 5200) {
        car.nearMissCd = 1.35;
        car.driftCharge = Math.min(100, car.driftCharge + 15);
        car.score += 350;
        showCallout('NEAR MISS +350', '#3dff9a');
      }
    });

    for (let i = car.particles.length - 1; i >= 0; i--) {
      const p = car.particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) car.particles.splice(i, 1);
    }

    const kmh = (car.speed / car.maxSpeed) * 320;
    const gear = Math.min(6, Math.max(1, Math.floor(kmh / 53) + 1));
    const rpmRatio = Math.min(1, Math.max(0.15, (kmh - (gear - 1) * 53) / 57));
    const rpm = Math.floor(COCKPIT_CONFIG_V4.idleRpm + rpmRatio * (COCKPIT_CONFIG_V4.redlineRpm - COCKPIT_CONFIG_V4.idleRpm));

    audio.updateTelemetry({ speedKmh: kmh, rpmRatio, isBoosting: b.phase !== 'IDLE', isDrifting, onKerbs });

    if (speedLines) {
      const sl = b.phase === 'SURGE' ? 0.94 : (b.phase !== 'IDLE' ? 0.58 : Math.max(0, (kmh - 220) / 130) * 0.42);
      speedLines.style.opacity = (eco ? sl * 0.4 : sl).toFixed(2);
    }
    if (vignette) {
      vignette.style.opacity = (offRoad ? 0.7 : (b.phase === 'TAIL_EXIT' ? 0.45 : 0)).toFixed(2);
    }

    const ratio = car.z / trackLen;
    const sec = COCKPIT_CONFIG_V4.sectors.find((s) => ratio >= s.startRatio && ratio < s.endRatio) || COCKPIT_CONFIG_V4.sectors[0];

    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('hud-lap', `${car.lap} / ${COCKPIT_CONFIG_V4.totalLaps}`);
    setTxt('hud-pos', `P${ahead + 1}/${rivals.length + 1}`);
    setTxt('hud-time', car.lapTime.toFixed(2));
    setTxt('hud-best', bestLap ? bestLap.toFixed(2) : '--.--');
    setTxt('hud-sector', sec.id);
    setTxt('hud-score', car.score.toLocaleString());
    setTxt('speed-num', String(Math.round(kmh)));
    setTxt('gear-badge', String(gear));
    setTxt('rpm-text', `${rpm} RPM`);
    setTxt('boost-state', b.phase === 'IDLE' ? (car.driftCharge >= 18 ? 'READY' : 'CHARGE') : b.phase);
    setTxt('g-readout', `${Math.hypot(car.gLat, car.gLon).toFixed(1)} G`);

    const boostFill = document.getElementById('boost-fill');
    if (boostFill) boostFill.style.width = `${car.driftCharge}%`;
    const brakeFill = document.getElementById('brake-fill');
    if (brakeFill) brakeFill.style.width = `${input.brake ? 100 : 0}%`;

    const gDot = document.getElementById('g-dot');
    if (gDot) {
      gDot.style.transform = `translate(calc(-50% + ${Math.max(-14, Math.min(14, car.gLat * 10))}px), calc(-50% + ${Math.max(-14, Math.min(14, -car.gLon * 12))}px))`;
    }

    const lit = Math.round(rpmRatio * 10);
    leds.forEach((led, idx) => {
      led.className = 'shift-led';
      if (idx < lit) led.classList.add(idx < 4 ? 'on-g' : (idx < 7 ? 'on-y' : 'on-r'));
    });

    if (crewNote) crewNote.textContent = getCrewRadioLine({ boostPhase: b.phase, isDrifting, speedKmh: kmh });
    if (sectorFeed) {
      sectorFeed.innerHTML = telemetryLog.entries.slice(0, 3).map((e) => `<div>${e.stamp} ${e.detail}</div>`).join('');
    }
  }

  function render() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cam = COCKPIT_CONFIG_V4.cameraModes[camIdx];
    ctx.clearRect(0, 0, w, h);

    const horizonY = h * cam.horizonRatio + (boostCtrl.phase !== 'IDLE' ? 9 : 0);
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, '#090e1c');
    sky.addColorStop(1, '#203052');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizonY);
    ctx.fillStyle = '#0c1019';
    ctx.fillRect(0, horizonY, w, h - horizonY);

    const base = Math.floor(car.z / SEG_LEN);
    const depthCount = eco ? 52 : 92;
    let xAcc = 0, dxAcc = 0;
    const pts = [];
    for (let n = 0; n < depthCount; n++) {
      const seg = track[(base + n) % SEG_COUNT];
      const depth = (n + 1) * 0.045;
      const scale = 1 / (depth + 0.14);
      dxAcc += seg.curve * 0.42;
      xAcc += dxAcc * 0.04;
      pts.push({
        x: w * 0.5 + (xAcc - car.x * 16) * scale * 2.2,
        y: horizonY + (h - horizonY) * (1 - 1 / (1 + depth * 2.8)),
        w: w * 0.86 * scale * 0.22,
        idx: seg.index
      });
    }

    for (let i = pts.length - 1; i > 0; i--) {
      const p1 = pts[i], p0 = pts[i - 1];
      const alt = Math.floor(p0.idx / 2) % 2 === 0;
      ctx.fillStyle = alt ? '#14232c' : '#101b22';
      ctx.fillRect(0, p1.y, w, p0.y - p1.y + 1);

      ctx.fillStyle = alt ? '#ff3b5c' : '#f3f6ff';
      ctx.beginPath();
      ctx.moveTo(p1.x - p1.w * 1.12, p1.y); ctx.lineTo(p1.x + p1.w * 1.12, p1.y);
      ctx.lineTo(p0.x + p0.w * 1.12, p0.y); ctx.lineTo(p0.x - p0.w * 1.12, p0.y);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = alt ? '#232938' : '#202634';
      ctx.beginPath();
      ctx.moveTo(p1.x - p1.w, p1.y); ctx.lineTo(p1.x + p1.w, p1.y);
      ctx.lineTo(p0.x + p0.w, p0.y); ctx.lineTo(p0.x - p0.w, p0.y);
      ctx.closePath(); ctx.fill();
    }

    const carW = 134 * cam.carScale;
    const carH = 54 * cam.carScale;
    ctx.save();
    ctx.translate(w * 0.5 + car.yawLag * 95, h * cam.carYRatio);
    ctx.rotate(car.yawLag * 0.35);
    ctx.shadowColor = '#ff3b5c';
    ctx.shadowBlur = boostCtrl.phase !== 'IDLE' ? 28 : (input.brake ? 22 : 10);
    ctx.fillStyle = '#182235';
    ctx.beginPath();
    ctx.roundRect(-carW * 0.5, -carH * 0.5, carW, carH, 14);
    ctx.fill();
    ctx.fillStyle = '#ff8fb8';
    ctx.fillRect(-carW * 0.54, -carH * 0.65, carW * 1.08, 10);

    if (boostCtrl.phase !== 'IDLE') {
      const len = boostCtrl.phase === 'SURGE' ? 48 : 30;
      ctx.fillStyle = boostCtrl.phase === 'TAIL_EXIT' ? '#ff3b5c' : '#78d6ff';
      [-carW * 0.24, carW * 0.24].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex - 8, carH * 0.45);
        ctx.lineTo(ex + 8, carH * 0.45);
        ctx.lineTo(ex + (Math.random() - 0.5) * 10, carH * 0.45 + len);
        ctx.closePath(); ctx.fill();
      });
    }
    ctx.fillStyle = input.brake || boostCtrl.phase !== 'IDLE' ? '#ff3b5c' : '#a81c36';
    ctx.fillRect(-carW * 0.42, carH * 0.12, carW * 0.84, 9);
    ctx.restore();

    car.particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    if (mctx) {
      mctx.clearRect(0, 0, 124, 124);
      mctx.strokeStyle = 'rgba(255,255,255,0.28)';
      mctx.lineWidth = 3;
      mctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const ang = (i / 60) * Math.PI * 2;
        const mx = 62 + Math.cos(ang) * 40;
        const my = 62 + Math.sin(ang) * 40;
        if (i === 0) mctx.moveTo(mx, my); else mctx.lineTo(mx, my);
      }
      mctx.stroke();
      const trackLen = SEG_COUNT * SEG_LEN;
      rivals.forEach((r) => {
        const ra = (r.z / trackLen) * Math.PI * 2;
        mctx.fillStyle = r.color;
        mctx.beginPath(); mctx.arc(62 + Math.cos(ra) * 40, 62 + Math.sin(ra) * 40, 3, 0, Math.PI * 2); mctx.fill();
      });
      const pa = (car.z / trackLen) * Math.PI * 2;
      mctx.fillStyle = '#ffffff';
      mctx.beginPath(); mctx.arc(62 + Math.cos(pa) * 40, 62 + Math.sin(pa) * 40, 4.5, 0, Math.PI * 2); mctx.fill();
    }
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
