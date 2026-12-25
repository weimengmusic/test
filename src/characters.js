import { Config } from './config.js';

function attachInkOutline(mesh, scale = 1.04, color = Config.palette.inkOutline) {
  const outline = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }));
  outline.scale.multiplyScalar(scale);
  mesh.add(outline);
}

/**
 * 崴崴 (isMeng=false): 左側男生，俐落厚瀏海短髮、無眼鏡、米白/淺灰上衣、明亮笑容
 * 孟孟 (isMeng=true): 右側男生，齊瀏海短髮、透明細框眼鏡、粉嫩櫻花色上衣、溫柔笑容
 */
export function buildDriverRig(isMeng) {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: isMeng ? 0xf7d4be : 0xf0c2a2,
    roughness: 0.52
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x15121d,
    roughness: 0.58,
    metalness: 0.08
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: isMeng ? 0xf7c5cc : 0xebe8e4,
    roughness: 0.62
  });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.31, 0.48, 20), shirtMat);
  torso.position.y = 0.22;
  attachInkOutline(torso, 1.035);
  root.add(torso);

  // 情侶星河肩帶
  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(0.065, 0.46, 0.32),
    new THREE.MeshStandardMaterial({ color: isMeng ? 0xff85c8 : 0x9bf6ff, emissive: isMeng ? 0x44112c : 0x113344, emissiveIntensity: 0.4 })
  );
  belt.position.set(0, 0.23, 0);
  belt.rotation.z = isMeng ? -0.32 : 0.32;
  root.add(belt);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.27, 0.42, -0.02);
  const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.38, 12), skinMat);
  leftSleeve.position.y = -0.15;
  leftArm.add(leftSleeve);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.27, 0.42, -0.02);
  const rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.38, 12), skinMat);
  rightSleeve.position.y = -0.15;
  rightArm.add(rightSleeve);
  root.add(leftArm, rightArm);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.315, 32, 32), skinMat);
  cranium.scale.set(isMeng ? 0.97 : 1.02, 1.06, 1.03);
  attachInkOutline(cranium, 1.03);
  headGroup.add(cranium);

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.175, 0.24, 22), skinMat);
  jaw.position.set(0, -0.17, -0.02);
  jaw.scale.set(isMeng ? 0.95 : 1.04, 1, 0.92);
  headGroup.add(jaw);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.11, 12), skinMat);
  nose.position.set(0, -0.02, -0.318);
  nose.rotation.x = -Math.PI * 0.62;
  headGroup.add(nose);

  [-0.308, 0.308].forEach(x => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), skinMat);
    ear.position.set(x, -0.02, 0.02);
    headGroup.add(ear);
  });

  // 厚實短髮髮冠 + 齊瀏海
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.348, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.scale.set(1.05, 1.08, 1.08);
  hairCap.position.set(0, 0.06, 0.02);
  hairCap.rotation.x = -0.14;
  attachInkOutline(hairCap, 1.025);
  headGroup.add(hairCap);

  const bangs = new THREE.Mesh(
    new THREE.BoxGeometry(isMeng ? 0.56 : 0.59, isMeng ? 0.145 : 0.165, 0.13),
    hairMat
  );
  bangs.position.set(0, isMeng ? 0.115 : 0.105, -0.292);
  bangs.rotation.x = 0.2;
  headGroup.add(bangs);

  const browMat = new THREE.MeshStandardMaterial({ color: 0x15121d, roughness: 0.7 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xfffdf9, roughness: 0.3 });

  [-0.115, 0.115].forEach(x => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.125, isMeng ? 0.024 : 0.038, 0.042), browMat);
    brow.position.set(x, 0.085, -0.308);
    brow.rotation.z = x < 0 ? 0.07 : -0.07;
    headGroup.add(brow);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 14), browMat);
    eye.position.set(x, 0.006, -0.308);
    eye.scale.set(1.18, 0.85, 0.62);
    headGroup.add(eye);

    const blush = new THREE.Mesh(
      new THREE.CircleGeometry(0.05, 14),
      new THREE.MeshBasicMaterial({ color: 0xff8ab8, transparent: true, opacity: 0.42 })
    );
    blush.position.set(x * 1.25, -0.055, -0.295);
    blush.rotation.y = Math.PI;
    headGroup.add(blush);
  });

  // 微笑露齒表情
  const smile = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.034, 0.025), teethMat);
  smile.position.set(0, -0.118, -0.305);
  headGroup.add(smile);

  // 孟孟專屬：透明細框眼鏡
  if (isMeng) {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xeef9ff,
      transparent: true,
      opacity: 0.32,
      roughness: 0.08,
      metalness: 0.1,
      transmission: 0.4
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.25, metalness: 0.2 });
    [-0.115, 0.115].forEach(x => {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.095, 0.02), glassMat);
      lens.position.set(x, 0.012, -0.332);
      headGroup.add(lens);

      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.105, 0.025), frameMat);
      rim.position.set(x, 0.012, -0.332);
      const wire = new THREE.LineSegments(new THREE.EdgesGeometry(rim.geometry), new THREE.LineBasicMaterial({ color: 0xe2e8f0 }));
      wire.position.copy(rim.position);
      headGroup.add(wire);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.02), frameMat);
    bridge.position.set(0, 0.022, -0.332);
    headGroup.add(bridge);
  }

  root.add(headGroup);
  return { root, headGroup, leftArm, rightArm };
}

export function animateDrivers(drivers, mode, introElapsed, victoryElapsed, steerSmoothed, isBoosting) {
  drivers.forEach((d, idx) => {
    const phase = idx * 0.85;
    if (mode === 'intro') {
      const wave = Math.sin(introElapsed * 6.2 + phase);
      d.rightArm.rotation.x = -2.25 + wave * 0.42;
      d.rightArm.rotation.z = -0.32 + wave * 0.18;
      d.leftArm.rotation.x = -0.45 + Math.cos(introElapsed * 4 + phase) * 0.12;
      d.headGroup.rotation.y = Math.sin(introElapsed * 2.5 + phase) * 0.25;
      d.headGroup.rotation.z = Math.sin(introElapsed * 3.2 + phase) * 0.08;
    } else if (mode === 'victory') {
      const cheer = Math.sin(victoryElapsed * 8.5 + phase);
      d.leftArm.rotation.x = -2.75 + cheer * 0.35;
      d.rightArm.rotation.x = -2.75 - cheer * 0.35;
      d.leftArm.rotation.z = 0.42;
      d.rightArm.rotation.z = -0.42;
      d.headGroup.rotation.y = Math.sin(victoryElapsed * 4.2 + phase) * 0.35;
      d.root.position.y = 0.72 + Math.abs(cheer) * 0.14;
    } else {
      d.leftArm.rotation.x = -0.65 - steerSmoothed * 0.22;
      d.rightArm.rotation.x = -0.65 + steerSmoothed * 0.22;
      d.leftArm.rotation.z = 0;
      d.rightArm.rotation.z = 0;
      d.headGroup.rotation.y = -steerSmoothed * 0.28 + (isBoosting ? Math.sin(performance.now() * 0.025 + phase) * 0.06 : 0);
      d.headGroup.rotation.z = 0;
      d.root.position.y = 0.72;
    }
  });
}
