import * as THREE from 'three';
import { createDriverFaceTextures } from './textures.js';

let cachedFaces = null;
function getFaces() {
  if (!cachedFaces) cachedFaces = createDriverFaceTextures();
  return cachedFaces;
}

export function buildDriverRig(isMeng = false) {
  const root = new THREE.Group();
  const faces = getFaces();

  // Shirt tones matching the duo photo: Wei (light tee + pink trim), Meng (soft blush/pink tee)
  const shirtColor = isMeng ? 0xf5c2c7 : 0xf4f1f6;
  const skinMat = new THREE.MeshStandardMaterial({
    color: isMeng ? 0xf5c7ae : 0xefc0a5,
    roughness: 0.62,
    metalness: 0.04
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x15121d,
    roughness: 0.45,
    metalness: 0.12
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: shirtColor,
    roughness: 0.72
  });

  // Torso / shoulders
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.2, 6, 12), shirtMat);
  torso.position.y = 0.22;
  torso.castShadow = true;
  root.add(torso);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.1, 10), skinMat);
  neck.position.y = 0.39;
  root.add(neck);

  // Head group (facing -Z forward)
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.55;
  root.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 20, 18), skinMat);
  head.scale.set(0.96, 1.06, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  // Carved face plane with procedural portrait features
  const faceMat = new THREE.MeshBasicMaterial({
    map: isMeng ? faces.mengTex : faces.weiTex,
    transparent: true
  });
  const facePlate = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), faceMat);
  facePlate.position.set(0, 0.0, -0.156);
  facePlate.rotation.y = Math.PI;
  headGroup.add(facePlate);

  // Bowl-cut hair cap + bangs
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.178, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.set(0, 0.03, 0.01);
  hairCap.rotation.x = -0.16;
  headGroup.add(hairCap);

  const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.075, 0.12), hairMat);
  bangs.position.set(0, 0.095, -0.13);
  bangs.rotation.x = 0.22;
  headGroup.add(bangs);

  // Ears
  [-0.16, 0.16].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skinMat);
    ear.position.set(ex, -0.01, 0);
    headGroup.add(ear);
  });

  // Meng's 3D glasses frame
  if (isMeng) {
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xeaf6ff,
      transparent: true,
      opacity: 0.78,
      roughness: 0.12
    });
    [-0.062, 0.062].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.058, 0.02), frameMat);
      rim.position.set(gx, 0.02, -0.168);
      headGroup.add(rim);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.018, 0.02), frameMat);
    bridge.position.set(0, 0.022, -0.168);
    headGroup.add(bridge);
  }

  return { root, head: headGroup };
}

export function animateDrivers(drivers, steer, speed, time, driftSlip = 0) {
  drivers.forEach((d, idx) => {
    const dir = idx === 0 ? -1 : 1;
    d.head.rotation.y = -steer * 0.34 - driftSlip * 0.25 + Math.sin(time * 5.2 + idx) * 0.04;
    d.head.rotation.z = -driftSlip * 0.16 + dir * 0.04;
    d.head.position.y = 0.55 + Math.sin(time * 13 * Math.max(0.35, speed) + dir) * 0.02;
  });
}

export function getCrewRadioLine(phase, sectorId, pos, isDrifting = false) {
  if (phase === 'IGNITE') return 'WEI & MENG: 雙出尾焰點火！往前衝！';
  if (phase === 'SURGE') return 'SURGE MAX: 增壓全開，抓緊 APEX！';
  if (phase === 'TAIL_EXIT') return 'POP & BANG: 甩尾出彎回火放砲！';
  if (isDrifting) return `${sectorId} 側滑甩尾蓄能中，準備彈射！`;
  if (pos === 1) return `${sectorId} 領跑中，保持往前衝刺節奏`;
  return `${sectorId} 追擊中，甩尾蓄力準備超車`;
}
