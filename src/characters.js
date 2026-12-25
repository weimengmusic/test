import { Config } from './config.js';

function attachInkOutline(mesh, scale = 1.045, color = Config.palette.inkOutline) {
  const outline = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }));
  outline.scale.multiplyScalar(scale);
  mesh.add(outline);
}

export function buildDriverRig(isMeng) {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: Config.palette.skin, roughness: 0.54 });
  const hairMat = new THREE.MeshStandardMaterial({ color: Config.palette.hair, roughness: 0.64 });

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.30, 0.48, 18),
    new THREE.MeshStandardMaterial({ color: isMeng ? 0xa6d8ff : 0x3b66c4, roughness: 0.6 })
  );
  torso.position.y = 0.22;
  attachInkOutline(torso, 1.04);
  root.add(torso);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.46, 0.32), new THREE.MeshStandardMaterial({ color: 0xff85c8 }));
  belt.position.set(0, 0.23, 0);
  belt.rotation.z = isMeng ? -0.35 : 0.35;
  root.add(belt);

  const leftArm = new THREE.Group(); leftArm.position.set(-0.27, 0.42, -0.02);
  const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.38, 10), skinMat);
  leftSleeve.position.y = -0.15; leftArm.add(leftSleeve);

  const rightArm = new THREE.Group(); rightArm.position.set(0.27, 0.42, -0.02);
  const rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.38, 10), skinMat);
  rightSleeve.position.y = -0.15; rightArm.add(rightSleeve);
  root.add(leftArm, rightArm);

  const headGroup = new THREE.Group(); headGroup.position.set(0, 0.72, 0);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.31, 28, 28), skinMat);
  cranium.scale.set(0.98, 1.06, 1.03); attachInkOutline(cranium, 1.035); headGroup.add(cranium);

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.165, 0.25, 20), skinMat);
  jaw.position.set(0, -0.17, -0.02); jaw.scale.set(1, 1, 0.92); headGroup.add(jaw);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.11, 10), skinMat);
  nose.position.set(0, -0.02, -0.315); nose.rotation.x = -Math.PI * 0.62; headGroup.add(nose);

  [-0.305, 0.305].forEach(x => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), skinMat);
    ear.position.set(x, -0.02, 0.02); headGroup.add(ear);
  });

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.338, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hairCap.scale.set(1.03, 1.06, 1.07); hairCap.position.set(0, 0.055, 0.02); hairCap.rotation.x = -0.16;
  attachInkOutline(hairCap, 1.03); headGroup.add(hairCap);

  const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.12), hairMat);
  bangs.position.set(0, 0.11, -0.285); bangs.rotation.x = 0.22; headGroup.add(bangs);

  const browMat = new THREE.MeshStandardMaterial({ color: Config.palette.hair, roughness: 0.7 });
  [-0.115, 0.115].forEach(x => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.12, isMeng ? 0.024 : 0.036, 0.04), browMat);
    brow.position.set(x, 0.085, -0.305); brow.rotation.z = x < 0 ? 0.06 : -0.06; headGroup.add(brow);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 12), browMat);
    eye.position.set(x, 0.005, -0.305); eye.scale.set(1.15, 0.85, 0.6); headGroup.add(eye);
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.048, 12), new THREE.MeshBasicMaterial({ color: 0xff8ab8, transparent: true, opacity: 0.38 }));
    blush.position.set(x * 1.25, -0.075, -0.288); blush.rotation.y = Math.PI; headGroup.add(blush);
  });

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.015, 8, 16, Math.PI * 0.85), new THREE.MeshStandardMaterial({ color: 0xb85a72 }));
  smile.position.set(0, -0.135, -0.278); smile.rotation.x = Math.PI * 1.08; smile.rotation.z = Math.PI * 0.075; headGroup.add(smile);

  if (isMeng) {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.38, roughness: 0.14 });
    const lensMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, roughness: 0.04 });
    [-0.118, 0.118].forEach(gx => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 10, 24), frameMat); rim.position.set(gx, 0.01, -0.325);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.084, 20), lensMat); lens.position.set(gx, 0.01, -0.325); lens.rotation.y = Math.PI;
      headGroup.add(rim, lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.012, 0.012), frameMat); bridge.position.set(0, 0.02, -0.325); headGroup.add(bridge);
  }
  root.add(headGroup);
  return { root, headGroup, leftArm, rightArm };
}

export function animateDrivers(drivers, mode, introElapsed, victoryElapsed, steerSmoothed, isBoosting) {
  drivers.forEach((driver, idx) => {
    if (mode === 'intro') {
      driver.headGroup.rotation.y = Math.sin(introElapsed * 2.5 + idx) * 0.24;
      driver.headGroup.rotation.x = Math.sin(introElapsed * 4.2) * 0.09 - 0.05;
      const wave = Math.sin(introElapsed * 9.5 + idx * 1.4) * 0.42;
      driver.rightArm.rotation.x = -2.25 + wave; driver.rightArm.rotation.z = -0.35;
      driver.leftArm.rotation.x = -0.45; driver.leftArm.rotation.z = 0;
    } else if (mode === 'victory') {
      const bounce = Math.sin(victoryElapsed * 6.5 + idx * 1.2);
      driver.root.position.y = 0.72 + Math.abs(bounce) * 0.09;
      driver.headGroup.rotation.y = Math.sin(victoryElapsed * 3.2 + idx * 0.9) * 0.3;
      driver.headGroup.rotation.x = -0.12;
      driver.rightArm.rotation.x = -2.65 + bounce * 0.35; driver.rightArm.rotation.z = -0.45;
      driver.leftArm.rotation.x = -2.65 - bounce * 0.35; driver.leftArm.rotation.z = 0.45;
    } else {
      driver.root.position.y = 0.72;
      driver.headGroup.rotation.y = steerSmoothed * 0.28;
      driver.headGroup.rotation.x = (isBoosting ? -0.06 : 0) + (idx === 1 ? 0.03 : 0);
      driver.rightArm.rotation.x = -0.55; driver.rightArm.rotation.z = 0;
      driver.leftArm.rotation.x = -0.55; driver.leftArm.rotation.z = 0;
    }
  });
}


export function getCrewRadioLine(state) {
  if (state.boostPhase === 'IGNITE') return 'WEI & MENG: 帥尾點火！抓緊方向盤！';
  if (state.boostPhase === 'SURGE') return 'TELEMETRY: 增壓滿載，出彎線漂亮！';
  if (state.boostPhase === 'TAIL_EXIT') return 'PITWALL: 回火放砲收官，準備進下一彎！';
  if (state.isDrifting) return 'MENG: 側滑集氣中，保持角度！';
  if (state.speedKmh > 260) return 'WEI: 高速巡航，注意煞車點！';
  return 'CREW: 系統正常，隨時可啟動帥尾衝刺。';
}
