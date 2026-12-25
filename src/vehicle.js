import * as THREE from 'three';
import { buildDriverRig } from './characters.js';

export function buildStarlightGT(primaryHex, accentHex, isPlayer, isGhost = false) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const paintMat = isGhost
    ? new THREE.MeshBasicMaterial({ color: 0x9bf6ff, transparent: true, opacity: 0.25 })
    : new THREE.MeshPhysicalMaterial({ color: primaryHex, metalness: 0.58, roughness: 0.18, clearcoat: 1.0 });
  const accentMat = isGhost
    ? new THREE.MeshBasicMaterial({ color: 0xffa8db, transparent: true, opacity: 0.22 })
    : new THREE.MeshPhysicalMaterial({ color: accentHex, metalness: 0.48, roughness: 0.24, clearcoat: 0.85 });
  const carbonMat = isGhost
    ? new THREE.MeshBasicMaterial({ color: 0x9bf6ff, transparent: true, opacity: 0.16 })
    : new THREE.MeshStandardMaterial({ color: 0x1c1833, metalness: 0.55, roughness: 0.45 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.34, 4.18), carbonMat);
  chassis.position.y = 0.34;
  if (!isGhost) chassis.castShadow = true;
  body.add(chassis);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.46, 3.70), paintMat);
  hull.position.set(0, 0.62, 0.08);
  if (!isGhost) hull.castShadow = true;
  body.add(hull);

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.34, 1.65),
    new THREE.MeshPhysicalMaterial({ color: 0x191238, roughness: 0.1, metalness: 0.2, transmission: 0.2, transparent: true, opacity: 0.86 })
  );
  canopy.position.set(0, 0.96, 0.05);
  body.add(canopy);

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.09, 0.68), carbonMat);
  splitter.position.set(0, 0.22, -1.96);
  body.add(splitter);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.49, 3.72), accentMat);
  stripe.position.set(0, 0.62, 0.08);
  body.add(stripe);

  [-0.78, 0.78].forEach((x) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.62, 0.36), carbonMat);
    strut.position.set(x, 1.04, 1.65);
    body.add(strut);
  });
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.12, 0.58), accentMat);
  wing.position.set(0, 1.36, 1.72);
  wing.rotation.x = 0.16;
  body.add(wing);

  const brakeMat = new THREE.MeshBasicMaterial({ color: isGhost ? 0x9bf6ff : 0xff4da6 });
  const brakeBar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 0.12), brakeMat);
  brakeBar.position.set(0, 0.74, 1.95);
  body.add(brakeBar);

  const flames = [];
  [-0.46, 0.46].forEach((x) => {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 2.1, 12),
      new THREE.MeshBasicMaterial({ color: 0x9bf6ff, transparent: true, opacity: 0.92 })
    );
    flame.rotation.x = Math.PI / 2;
    flame.position.set(x, 0.46, 2.65);
    flame.visible = false;
    body.add(flame);
    flames.push(flame);
  });

  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(-0.38, 0.96, -0.45);
  const steerRing = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.036, 10, 20), carbonMat);
  steerRing.rotation.x = -0.5;
  wheelPivot.add(steerRing);
  body.add(wheelPivot);

  const drivers = [];
  if (isPlayer && !isGhost) {
    const wei = buildDriverRig(false);
    wei.root.position.set(-0.38, 0.72, 0.22);
    const meng = buildDriverRig(true);
    meng.root.position.set(0.38, 0.72, 0.22);
    body.add(wei.root, meng.root);
    drivers.push(wei, meng);
  }

  const tireGeo = new THREE.CylinderGeometry(0.43, 0.43, 0.44, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = isGhost ? carbonMat : new THREE.MeshStandardMaterial({ color: 0x161229, roughness: 0.75 });
  const frontPivots = [];
  const spinWheels = [];
  [
    { pos: [-1.14, 0.43, -1.28], front: true },
    { pos: [1.14, 0.43, -1.28], front: true },
    { pos: [-1.18, 0.43, 1.28], front: false },
    { pos: [1.18, 0.43, 1.28], front: false }
  ].forEach((cfg) => {
    const pivot = new THREE.Group();
    pivot.position.set(...cfg.pos);
    const spinner = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    if (!isGhost) tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.46, 12).rotateZ(Math.PI / 2), accentMat);
    spinner.add(tire, rim);
    pivot.add(spinner);
    root.add(pivot);
    spinWheels.push(spinner);
    if (cfg.front) frontPivots.push(pivot);
  });

  return { root, body, paintMat, accentMat, brakeMat, flames, wheelPivot, frontPivots, spinWheels, drivers };
}

export class TailBoostController {
  constructor(cfg) {
    this.cfg = cfg;
    this.timer = 0;
    this.phase = 'IDLE';
    this.exitElapsed = 0;
  }

  tryIgnite(charge) {
    if (charge >= this.cfg.minChargeToIgnite && this.timer <= 0.15) {
      this.timer = this.cfg.totalDuration;
      this.phase = 'IGNITE';
      this.exitElapsed = 0;
      return { ignited: true, cost: Math.min(charge, this.cfg.igniteCost) };
    }
    return { ignited: false, cost: 0 };
  }

  step(dt) {
    if (this.timer <= 0) {
      this.phase = 'IDLE';
      this.exitElapsed = 0;
      return { mult: 1.0, phase: 'IDLE', justFinished: false, popBang: false };
    }
    this.timer -= dt;
    const cfg = this.cfg;
    let mult = 1.0;
    let popBang = false;
    if (this.timer > cfg.totalDuration - cfg.igniteWindow) {
      this.phase = 'IGNITE';
      mult = cfg.igniteMult;
    } else if (this.timer > cfg.totalDuration - cfg.igniteWindow - cfg.surgeWindow) {
      this.phase = 'SURGE';
      mult = cfg.surgeMult;
    } else {
      this.phase = 'TAIL_EXIT';
      mult = cfg.exitMult;
      this.exitElapsed += dt;
      if (Math.random() < cfg.popBangChance * dt * 10) popBang = true;
    }
    const justFinished = this.timer <= 0;
    if (justFinished) {
      this.phase = 'IDLE';
      this.exitElapsed = 0;
    }
    return { mult, phase: this.phase, justFinished, popBang };
  }
}
