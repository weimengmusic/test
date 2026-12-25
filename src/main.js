import * as THREE from 'three';
import { Config, COCKPIT_CONFIG_V4 } from './config.js';
import { AudioStudio } from './audio.js';
import { TextureAtlas } from './textures.js';
import { animateDrivers, getCrewRadioLine } from './characters.js';
import { buildStarlightGT, TailBoostController } from './vehicle.js';
import { TelemetryLogV4 } from './telemetry-catalog.js';

const wrapEl = document.getElementById('game-wrap');
const canvas = document.getElementById('race-canvas');
const minimapCanvas = document.getElementById('minimap-box');
const mctx = minimapCanvas ? minimapCanvas.getContext('2d') : null;

const audio = new AudioStudio();
const telemetry = new TelemetryLogV4();
const tailBoost = new TailBoostController(COCKPIT_CONFIG_V4.tailBoost);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(Config.themes.pinkCyan.fog, 0.00155);

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.15, 1600);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.24;

scene.add(new THREE.Mesh(
  new THREE.SphereGeometry(940, 32, 24),
  new THREE.MeshBasicMaterial({ map: TextureAtlas.createSkyTexture(), side: THREE.BackSide, fog: false })
));

const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
envScene.add(new THREE.Mesh(
  new THREE.SphereGeometry(20, 20, 14),
  new THREE.MeshBasicMaterial({ map: TextureAtlas.createEnvTexture(), side: THREE.BackSide })
));
scene.environment = pmrem.fromScene(envScene, 0.035).texture;

scene.add(new THREE.HemisphereLight(0xffd6f2, 0x2c1d63, 1.0));
const sunLight = new THREE.DirectionalLight(0xfff2fa, 2.0);
sunLight.position.set(85, 130, 65);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
scene.add(sunLight);

const planets = [];
[
  { pos: [-190, 95, -340], r: 34, c: 0xff9ecd, ring: true },
  { pos: [340, 120, -290], r: 24, c: 0x9bf6ff, ring: false },
  { pos: [120, 82, 330], r: 28, c: 0xd8b4fe, ring: true }
].forEach((p) => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(
    new THREE.SphereGeometry(p.r, 20, 20),
    new THREE.MeshStandardMaterial({ color: p.c, roughness: 0.45, emissive: p.c, emissiveIntensity: 0.18 })
  ));
  if (p.ring) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(p.r * 1.65, p.r * 0.1, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0xe0f7ff, transparent: true, opacity: 0.72 })
    );
    ring.rotation.x = Math.PI * 0.38;
    g.add(ring);
  }
  g.position.set(...p.pos);
  scene.add(g);
  planets.push(g);
});

const starGeo = new THREE.BufferGeometry();
const starPos = new Float32Array(900 * 3);
for (let i = 0; i < starPos.length; i += 3) {
  const r = 420 + Math.random() * 340;
  const th = Math.random() * Math.PI * 2;
  const ph = Math.random() * Math.PI * 0.48;
  starPos[i] = r * Math.sin(ph) * Math.cos(th);
  starPos[i + 1] = r * Math.cos(ph) + 16;
  starPos[i + 2] = r * Math.sin(ph) * Math.sin(th);
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff0fa, size: 2.8, transparent: true, opacity: 0.88 })));

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(2200, 2200),
  new THREE.MeshStandardMaterial({ color: Config.palette.deepIndigo, roughness: 0.92 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.15;
ground.receiveShadow = true;
scene.add(ground);

const ctrlPts = [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 0, -155),
  new THREE.Vector3(82, 0, -242),
  new THREE.Vector3(205, 0, -220),
  new THREE.Vector3(252, 0, -110),
  new THREE.Vector3(172, 0, -34),
  new THREE.Vector3(242, 0, 82),
  new THREE.Vector3(168, 0, 192),
  new THREE.Vector3(46, 0, 180),
  new THREE.Vector3(-25, 0, 108)
];
const curve = new THREE.CatmullRomCurve3(ctrlPts, true, 'catmullrom', 0.45);
const trackSamples = curve.getSpacedPoints(Config.trackSamples);

const roadVerts = [];
const roadUvs = [];
const roadIdx = [];
const curbPinkMat = new THREE.MeshStandardMaterial({ color: 0xff85c8, emissive: 0xff4da6, emissiveIntensity: 0.16, roughness: 0.35 });
const curbCyanMat = new THREE.MeshStandardMaterial({ color: 0x9bf6ff, emissive: 0x4cc9f0, emissiveIntensity: 0.14, roughness: 0.35 });
const railMat = new THREE.MeshStandardMaterial({ color: 0x5c469c, metalness: 0.45, roughness: 0.35 });
const boostPads = [];

for (let i = 0; i <= Config.trackSamples; i++) {
  const a = trackSamples[i % Config.trackSamples];
  const b = trackSamples[(i + 1) % Config.trackSamples];
  const tan = new THREE.Vector3().subVectors(b, a).normalize();
  const right = new THREE.Vector3(-tan.z, 0, tan.x);
  const l = a.clone().addScaledVector(right, -Config.trackWidth * 0.5);
  const r = a.clone().addScaledVector(right, Config.trackWidth * 0.5);
  roadVerts.push(l.x, 0.05, l.z, r.x, 0.05, r.z);
  roadUvs.push(0, i / Config.trackSamples, 1, i / Config.trackSamples);

  if (i < Config.trackSamples) {
    const base = i * 2;
    roadIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    const segLen = a.distanceTo(b);
    const yaw = Math.atan2(tan.x, tan.z);
    const cMat = (i % 4 < 2) ? curbPinkMat : curbCyanMat;
    [-1, 1].forEach((side) => {
      const cp = a.clone().lerp(b, 0.5).addScaledVector(right, side * (Config.trackWidth * 0.5 + 0.78));
      const curb = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.24, segLen + 0.12), cMat);
      curb.position.set(cp.x, 0.12, cp.z);
      curb.rotation.y = yaw;
      scene.add(curb);
      if (i % 4 === 0) {
        const bp = a.clone().lerp(b, 0.5).addScaledVector(right, side * (Config.trackWidth * 0.5 + 2.2));
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, segLen * 4.05), railMat);
        rail.position.set(bp.x, 0.48, bp.z);
        rail.rotation.y = yaw;
        scene.add(rail);
      }
    });
    if (i % 155 === 75) {
      const pad = new THREE.Mesh(
        new THREE.PlaneGeometry(6.2, 10.0),
        new THREE.MeshBasicMaterial({ color: 0x7afcff, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.rotation.z = -yaw;
      pad.position.set(a.x, 0.09, a.z);
      scene.add(pad);
      boostPads.push(a.clone());
    }
    if (i % 26 === 0) {
      const side = (i / 26) % 2 === 0 ? -1 : 1;
      const tp = a.clone().addScaledVector(right, side * (Config.trackWidth * 0.5 + 6.5));
      const pylon = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.4, 4.2, 8), new THREE.MeshStandardMaterial({ color: 0xfde2e4 }));
      post.position.y = 2.1;
      const cc = side === -1 ? 0xff9ecd : 0x9bf6ff;
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.75, 1),
        new THREE.MeshStandardMaterial({ color: cc, emissive: cc, emissiveIntensity: 0.35, roughness: 0.3 })
      );
      orb.position.y = 5.2;
      pylon.add(post, orb);
      pylon.position.set(tp.x, 0, tp.z);
      scene.add(pylon);
    }
  }
}

const roadGeo = new THREE.BufferGeometry();
roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadVerts, 3));
roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
roadGeo.setIndex(roadIdx);
roadGeo.computeVertexNormals();
const road = new THREE.Mesh(
  roadGeo,
  new THREE.MeshPhysicalMaterial({ map: TextureAtlas.createRoadTexture(), roughness: 0.42, metalness: 0.18, clearcoat: 0.25 })
);
road.receiveShadow = true;
scene.add(road);

// Player + Ghost + 3 AI Rivals
const playerCar = buildStarlightGT(Config.themes.pinkCyan.primary, Config.themes.pinkCyan.accent, true, false);
scene.add(playerCar.root);

const ghostCar = buildStarlightGT(0x9bf6ff, 0xff85c8, false, true);
scene.add(ghostCar.root);

const rivals = [
  { name: 'AI-1', t: 0.025, lane: -4.2, speed: 0.96, car: buildStarlightGT(0x7afcff, 0xffffff, false, false) },
  { name: 'AI-2', t: 0.045, lane: 4.5, speed: 0.92, car: buildStarlightGT(0xd8b4fe, 0xff85c8, false, false) },
  { name: 'AI-3', t: 0.065, lane: -1.2, speed: 0.88, car: buildStarlightGT(0xffd166, 0x9bf6ff, false, false) }
];
rivals.forEach((r) => scene.add(r.car.root));

// Game state
const input = { left: false, right: false, gas: false, brake: false, boost: false };
let themeKey = 'pinkCyan';
let camIdx = 0;
let ecoMode = false;
let state = 'MENU'; // MENU | COUNTDOWN | RACING | FINISHED
let countdownTimer = 0;
let lastCountdownNum = '';
let trackT = 0;
let lateral = 0;
let speed = 0;
let steerAngle = 0;
let yawLag = 0;
let boostCharge = 70;
let score = 0;
let lap = 1;
let lapStartTime = 0;
let raceElapsed = 0;
let bestLap = null;
let calloutTimer = 0;
let lastBoostKeyDown = false;
let simTime = 0;

function sampleTrackAt(t) {
  const wrapped = ((t % 1) + 1) % 1;
  const pt = curve.getPointAt(wrapped);
  const tan = curve.getTangentAt(wrapped).normalize();
  const right = new THREE.Vector3(-tan.z, 0, tan.x);
  return { pt, tan, right, yaw: Math.atan2(tan.x, tan.z) };
}

function showCallout(text) {
  const el = document.getElementById('callout');
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  calloutTimer = 1.15;
}

function resetRace(goCountdown = false) {
  trackT = 0;
  lateral = 0;
  speed = 0;
  steerAngle = 0;
  yawLag = 0;
  boostCharge = 70;
  score = 0;
  lap = 1;
  raceElapsed = 0;
  lapStartTime = 0;
  tailBoost.timer = 0;
  tailBoost.phase = 'IDLE';
  rivals[0].t = 0.02;
  rivals[1].t = 0.04;
  rivals[2].t = 0.06;
  document.getElementById('finish-overlay')?.classList.add('hidden');
  if (goCountdown) {
    state = 'COUNTDOWN';
    countdownTimer = 2.1;
    lastCountdownNum = '';
    audio.ensure();
  } else {
    state = 'MENU';
  }
}

function cycleCam() {
  camIdx = (camIdx + 1) % COCKPIT_CONFIG_V4.cameraModes.length;
  const mode = COCKPIT_CONFIG_V4.cameraModes[camIdx];
  camera.fov = mode.fov;
  camera.updateProjectionMatrix();
  const btn = document.getElementById('btn-cam');
  if (btn) btn.textContent = mode.label;
}

function cycleTheme() {
  themeKey = themeKey === 'pinkCyan' ? 'auroraMint' : 'pinkCyan';
  const th = Config.themes[themeKey];
  scene.fog.color.setHex(th.fog);
  playerCar.paintMat.color.setHex(th.primary);
  playerCar.accentMat.color.setHex(th.accent);
  curbPinkMat.color.setHex(th.curbA);
  curbCyanMat.color.setHex(th.curbB);
  const btn = document.getElementById('btn-theme');
  if (btn) btn.textContent = th.label;
}

// Build 10 shift light bars
const shiftLightsEl = document.getElementById('shift-lights');
const shiftBars = [];
if (shiftLightsEl) {
  for (let i = 0; i < 10; i++) {
    const b = document.createElement('i');
    shiftLightsEl.appendChild(b);
    shiftBars.push(b);
  }
}

// Input listeners
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'w' || k === 'arrowup') input.gas = true;
  if (k === 's' || k === 'arrowdown') input.brake = true;
  if (k === 'a' || k === 'arrowleft') input.left = true;
  if (k === 'd' || k === 'arrowright') input.right = true;
  if (k === 'shift' || k === ' ') input.boost = true;
  if (k === 'c') cycleCam();
  if (k === 't') cycleTheme();
  if (k === 'r') resetRace(state === 'RACING');
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'w' || k === 'arrowup') input.gas = false;
  if (k === 's' || k === 'arrowdown') input.brake = false;
  if (k === 'a' || k === 'arrowleft') input.left = false;
  if (k === 'd' || k === 'arrowright') input.right = false;
  if (k === 'shift' || k === ' ') input.boost = false;
});

document.querySelectorAll('.t-btn').forEach((btn) => {
  const key = btn.dataset.key;
  const down = (ev) => {
    ev.preventDefault();
    input[key] = true;
    btn.classList.add('active');
  };
  const up = () => {
    input[key] = false;
    btn.classList.remove('active');
  };
  btn.addEventListener('pointerdown', down);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => btn.addEventListener(ev, up));
});

document.getElementById('btn-cam')?.addEventListener('click', cycleCam);
document.getElementById('btn-theme')?.addEventListener('click', cycleTheme);
document.getElementById('btn-audio')?.addEventListener('click', (e) => {
  audio.ensure();
  audio.setMuted(!audio.muted);
  e.currentTarget.textContent = audio.muted ? '音效: 關' : '音效: 開';
});
document.getElementById('btn-eco')?.addEventListener('click', (e) => {
  ecoMode = !ecoMode;
  wrapEl.dataset.eco = String(ecoMode);
  renderer.setPixelRatio(ecoMode ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  e.currentTarget.textContent = ecoMode ? '省電: 開' : '省電: 關';
});
document.getElementById('btn-reset')?.addEventListener('click', () => resetRace(true));

document.getElementById('start-btn')?.addEventListener('click', () => {
  document.getElementById('start-overlay')?.classList.add('hidden');
  resetRace(true);
});
document.getElementById('retry-btn')?.addEventListener('click', () => {
  resetRace(true);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function updateHUD(kmh, gear, rpm, gLat, gLon, boostInfo, posRank, sectorId) {
  document.getElementById('hud-lap').textContent = `${Math.min(lap, Config.totalLaps)} / ${Config.totalLaps}`;
  document.getElementById('hud-pos').textContent = `P${posRank}/4`;
  document.getElementById('hud-time').textContent = raceElapsed.toFixed(2);
  document.getElementById('hud-best').textContent = bestLap == null ? '--.--' : bestLap.toFixed(2);
  document.getElementById('hud-sector').textContent = sectorId;
  document.getElementById('hud-score').textContent = String(Math.floor(score));

  document.getElementById('speed-num').textContent = String(Math.round(kmh));
  document.getElementById('gear-badge').textContent = String(gear);
  document.getElementById('rpm-text').textContent = `${Math.round(rpm)} RPM`;
  document.getElementById('brake-fill').style.width = `${input.brake ? 100 : 0}%`;

  const gMag = Math.hypot(gLat, gLon).toFixed(1);
  document.getElementById('g-readout').textContent = `${gMag} G`;
  const gDot = document.getElementById('g-dot');
  if (gDot) {
    const gx = Math.max(-18, Math.min(18, gLat * 14));
    const gy = Math.max(-18, Math.min(18, -gLon * 14));
    gDot.style.transform = `translate(calc(-50% + ${gx}px), calc(-50% + ${gy}px))`;
  }

  const lit = Math.round(((rpm - 1350) / (8400 - 1350)) * 10);
  shiftBars.forEach((bar, i) => {
    bar.className = '';
    if (i < lit) {
      if (i >= 8) bar.classList.add('on-red');
      else if (i >= 5) bar.classList.add('on-pink');
      else bar.classList.add('on-cyan');
    }
  });

  document.getElementById('boost-fill').style.width = `${Math.max(0, Math.min(100, boostCharge))}%`;
  document.getElementById('boost-state').textContent = boostInfo.phase === 'IDLE' ? 'READY' : boostInfo.phase;

  const speedLines = document.getElementById('speed-lines');
  if (speedLines) {
    const active = boostInfo.phase === 'SURGE' || boostInfo.phase === 'IGNITE' || kmh > 250;
    speedLines.style.opacity = active ? '0.85' : '0';
  }

  document.getElementById('crew-note').textContent = getCrewRadioLine(boostInfo.phase, sectorId, posRank);
  document.getElementById('sector-feed').textContent = `BOOST ${Math.round(boostCharge)}% · ${sectorId}`;
}

function drawMinimap(playerPt) {
  if (!mctx || !minimapCanvas) return;
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  mctx.clearRect(0, 0, w, h);
  mctx.strokeStyle = 'rgba(155, 246, 255, 0.55)';
  mctx.lineWidth = 3;
  mctx.beginPath();
  for (let i = 0; i < trackSamples.length; i += 6) {
    const p = trackSamples[i];
    const mx = w * 0.5 + (p.x / 310) * (w * 0.42);
    const my = h * 0.5 + (p.z / 310) * (h * 0.42);
    if (i === 0) mctx.moveTo(mx, my);
    else mctx.lineTo(mx, my);
  }
  mctx.closePath();
  mctx.stroke();

  rivals.forEach((r) => {
    const s = sampleTrackAt(r.t);
    const rx = w * 0.5 + (s.pt.x / 310) * (w * 0.42);
    const ry = h * 0.5 + (s.pt.z / 310) * (h * 0.42);
    mctx.fillStyle = '#ffd166';
    mctx.beginPath();
    mctx.arc(rx, ry, 3, 0, Math.PI * 2);
    mctx.fill();
  });

  const px = w * 0.5 + (playerPt.x / 310) * (w * 0.42);
  const py = h * 0.5 + (playerPt.z / 310) * (h * 0.42);
  mctx.fillStyle = '#ff85c8';
  mctx.beginPath();
  mctx.arc(px, py, 5, 0, Math.PI * 2);
  mctx.fill();
}

let prevNow = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - prevNow) / 1000);
  prevNow = now;
  simTime += dt;

  planets.forEach((p, idx) => {
    p.rotation.y += dt * (0.08 + idx * 0.03);
  });

  const cdEl = document.getElementById('countdown-banner');
  if (state === 'COUNTDOWN') {
    countdownTimer -= dt;
    const label = countdownTimer > 1.4 ? '3' : countdownTimer > 0.8 ? '2' : countdownTimer > 0.2 ? '1' : 'GO!';
    if (cdEl) {
      cdEl.textContent = label;
      cdEl.classList.add('show');
    }
    if (label !== lastCountdownNum) {
      lastCountdownNum = label;
      audio.playTone(label === 'GO!' ? 880 : 440, 0.14, 0.09);
    }
    if (countdownTimer <= -0.35) {
      state = 'RACING';
      if (cdEl) cdEl.classList.remove('show');
      showCallout('IGNITION! GO!');
    }
  }

  // Tail Boost trigger
  const wantBoost = input.boost && !lastBoostKeyDown;
  lastBoostKeyDown = input.boost;
  if (state === 'RACING' && wantBoost) {
    const res = tailBoost.tryIgnite(boostCharge);
    if (res.ignited) {
      boostCharge = Math.max(0, boostCharge - res.cost);
      audio.ensure();
      audio.playBoostIgnite();
      showCallout('TAIL BOOST IGNITE');
    }
  }
  const boostInfo = tailBoost.step(dt);
  if (boostInfo.popBang) {
    audio.playPopBang();
    score += 15;
  }

  // Vehicle physics
  const prevSpeed = speed;
  if (state === 'RACING') {
    const steerTarget = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    steerAngle += (steerTarget - steerAngle) * Math.min(1, dt * 11);
    yawLag += (steerAngle - yawLag) * Math.min(1, dt * 6.5);

    let accel = 0;
    if (input.gas || boostInfo.phase !== 'IDLE') accel += Config.baseAccel * boostInfo.mult;
    if (input.brake) accel += Config.brakeAccel;
    if (!input.gas && !input.brake && boostInfo.phase === 'IDLE') speed *= Math.pow(0.965, dt * 60);

    const maxSpd = boostInfo.phase !== 'IDLE' ? Config.maxBoostSpeed : Config.maxBaseSpeed;
    speed = Math.max(Config.maxReverseSpeed, Math.min(maxSpd, speed + accel * dt * 60));

    lateral -= steerAngle * speed * 0.42 * dt * 60;
    const maxLat = Config.trackWidth * 0.52;
    if (Math.abs(lateral) > maxLat) {
      lateral = Math.sign(lateral) * maxLat;
      speed *= 0.94;
    }

    const prevT = trackT;
    const dtTrack = (speed * 0.00195) * dt * 60;
    trackT += dtTrack;

    // Boost pads
    const sampleNow = sampleTrackAt(trackT);
    boostPads.forEach((bp) => {
      if (sampleNow.pt.distanceTo(bp) < 6.5) {
        boostCharge = Math.min(100, boostCharge + 35 * dt);
      }
    });

    boostCharge = Math.min(100, boostCharge + (Math.abs(steerAngle) > 0.35 ? 11 : 4.5) * dt);
    score += Math.max(0, speed) * dt * 18;
    raceElapsed += dt;

    if (Math.floor(trackT) > Math.floor(prevT)) {
      const lapTime = raceElapsed - lapStartTime;
      if (lap > 0 && (bestLap == null || lapTime < bestLap)) bestLap = lapTime;
      lapStartTime = raceElapsed;
      lap += 1;
      if (lap > Config.totalLaps) {
        state = 'FINISHED';
        const rank = 1 + rivals.filter((r) => r.t > trackT).length;
        document.getElementById('finish-pos').textContent = `P${rank} / 4`;
        document.getElementById('finish-summary').textContent =
          `總時間 ${raceElapsed.toFixed(2)}s · 最佳單圈 ${bestLap == null ? '--.--' : bestLap.toFixed(2)}s · 得分 ${Math.floor(score)}`;
        document.getElementById('finish-overlay')?.classList.remove('hidden');
      } else {
        showCallout(`LAP ${lap} / ${Config.totalLaps}`);
      }
    }
  } else {
    speed *= 0.94;
    if (state === 'MENU') trackT = (trackT + dt * 0.022) % 1;
  }

  // Update AI rivals
  rivals.forEach((r) => {
    if (state === 'RACING' || state === 'MENU') {
      r.t += r.speed * 0.00165 * dt * 60;
    }
    const rs = sampleTrackAt(r.t);
    const pos = rs.pt.clone().addScaledVector(rs.right, r.lane);
    r.car.root.position.copy(pos);
    r.car.root.rotation.y = rs.yaw;
    r.car.spinWheels.forEach((w) => { w.rotation.x -= dt * 14; });
  });

  // Update Player car transform
  const pSample = sampleTrackAt(trackT);
  const playerPos = pSample.pt.clone().addScaledVector(pSample.right, lateral);
  playerCar.root.position.copy(playerPos);
  playerCar.root.rotation.y = pSample.yaw + steerAngle * 0.24 - yawLag * 0.14;
  playerCar.body.rotation.z = steerAngle * 0.12;
  playerCar.wheelPivot.rotation.z = steerAngle * 0.65;
  playerCar.frontPivots.forEach((piv) => { piv.rotation.y = steerAngle * 0.42; });
  playerCar.spinWheels.forEach((w) => { w.rotation.x -= speed * dt * 22; });
  animateDrivers(playerCar.drivers, steerAngle, speed, simTime);

  const flameVisible = boostInfo.phase !== 'IDLE';
  const flameScale = boostInfo.phase === 'SURGE' ? 1.55 : boostInfo.phase === 'IGNITE' ? 1.15 : 0.72;
  playerCar.flames.forEach((f) => {
    f.visible = flameVisible;
    f.scale.set(1, flameScale, 1);
  });

  // Ghost car slightly ahead for pacing reference
  const gSample = sampleTrackAt(trackT + 0.03);
  ghostCar.root.position.copy(gSample.pt);
  ghostCar.root.rotation.y = gSample.yaw;

  // Camera modes
  const mode = COCKPIT_CONFIG_V4.cameraModes[camIdx];
  const fwd = new THREE.Vector3(-Math.sin(pSample.yaw), 0, -Math.cos(pSample.yaw));
  if (mode.id === 'chase') {
    const desired = playerPos.clone().addScaledVector(fwd, -10.2).add(new THREE.Vector3(0, 4.1, 0));
    camera.position.lerp(desired, 0.16);
    camera.lookAt(playerPos.clone().addScaledVector(fwd, 14).add(new THREE.Vector3(0, 1.3, 0)));
  } else if (mode.id === 'tail') {
    const desired = playerPos.clone().addScaledVector(fwd, -6.6).add(new THREE.Vector3(0, 2.25, 0));
    camera.position.lerp(desired, 0.22);
    camera.lookAt(playerPos.clone().addScaledVector(fwd, 16).add(new THREE.Vector3(0, 1.1, 0)));
  } else {
    const desired = playerPos.clone().addScaledVector(fwd, 0.15).add(new THREE.Vector3(-0.38, 1.48, 0));
    camera.position.copy(desired);
    camera.lookAt(playerPos.clone().addScaledVector(fwd, 24).add(new THREE.Vector3(-0.38, 1.2, 0)));
  }

  // Telemetry & HUD
  const kmh = Math.max(0, speed * Config.speedToKmhFactor);
  const gear = Math.min(6, Math.max(1, Math.floor(kmh / 56) + 1));
  const rpm = Math.min(8400, Math.max(1350, 1350 + ((kmh % 56) / 56) * 6500 + (boostInfo.phase !== 'IDLE' ? 600 : 0)));
  const gLat = steerAngle * (kmh / 260) * 1.4;
  const gLon = ((speed - prevSpeed) / Math.max(0.001, dt)) * 0.12;
  const rank = 1 + rivals.filter((r) => r.t > trackT).length;
  const ratio = ((trackT % 1) + 1) % 1;
  const sec = COCKPIT_CONFIG_V4.sectors.find((s) => ratio >= s.startRatio && ratio < s.endRatio) || COCKPIT_CONFIG_V4.sectors[0];

  if (calloutTimer > 0) {
    calloutTimer -= dt;
    if (calloutTimer <= 0) document.getElementById('callout')?.classList.remove('show');
  }

  audio.updateEngine(rpm, state === 'RACING');
  updateHUD(kmh, gear, rpm, gLat, gLon, boostInfo, rank, sec.id);
  drawMinimap(playerPos);

  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

telemetry.recordEvent?.('BOOT_OK', { version: COCKPIT_CONFIG_V4.version });
requestAnimationFrame(loop);
