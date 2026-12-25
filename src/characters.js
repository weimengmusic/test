import { Config } from './config.js';

function attachInkOutline(mesh, scale = 1.04, color = Config.palette.inkOutline) {
  const outline = new THREE.Mesh(
    mesh.geometry,
    new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })
  );
  outline.scale.multiplyScalar(scale);
  mesh.add(outline);
}

/**
 * 依據照片客製化打造：
 * - 崴崴 (isMeng = false, 左邊駕駛座)：圓潤厚齊劉海西瓜頭/蘑菇頭短黑髮、濃眉、溫暖笑容、白色休閒T恤（帶簡約線條圖案）。
 * - 孟孟 (isMeng = true, 右邊副駕座)：俐落層次短黑髮、透明框方圓眼鏡、清爽笑容、柔粉色休閒T恤。
 */
export function buildDriverRig(isMeng) {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: isMeng ? 0xf5cfb6 : 0xf0c5a8, roughness: 0.52 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x16141d, roughness: 0.58 });
  const shirtColor = isMeng ? 0xf2c2c6 : 0xf5f1ed; // 孟孟柔粉色 T 恤，崴崴暖白色 T 恤

  // 上半身 T 恤
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.29, 0.48, 20),
    new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.62 })
  );
  torso.position.y = 0.22;
  attachInkOutline(torso, 1.035);
  root.add(torso);

  // 領口圓領細節
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.024, 10, 20),
    new THREE.MeshStandardMaterial({ color: isMeng ? 0xe6aeb3 : 0xe2dcd5, roughness: 0.6 })
  );
  collar.position.set(0, 0.45, -0.02);
  collar.rotation.x = Math.PI * 0.5;
  root.add(collar);

  // 崴崴白T上的簡約線條插畫感胸前印花
  if (!isMeng) {
    const printMat = new THREE.MeshBasicMaterial({ color: 0x3b3545 });
    const printFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.015), printMat);
    printFrame.position.set(0, 0.24, -0.255);
    root.add(printFrame);
    const innerPrint = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.11, 0.018),
      new THREE.MeshBasicMaterial({ color: shirtColor })
    );
    innerPrint.position.set(0, 0.24, -0.257);
    root.add(innerPrint);
  }

  // 左右手臂與短袖
  const sleeveMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.62 });
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.27, 0.41, -0.02);
  const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.16, 12), sleeveMat);
  leftSleeve.position.y = -0.06;
  const leftForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.28, 12), skinMat);
  leftForearm.position.y = -0.22;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 12), skinMat);
  leftHand.position.y = -0.36;
  leftArm.add(leftSleeve, leftForearm, leftHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.27, 0.41, -0.02);
  const rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.16, 12), sleeveMat);
  rightSleeve.position.y = -0.06;
  const rightForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.28, 12), skinMat);
  rightForearm.position.y = -0.22;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 12), skinMat);
  rightHand.position.y = -0.36;
  rightArm.add(rightSleeve, rightForearm, rightHand);
  root.add(leftArm, rightArm);

  // 頭部群組
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.315, 32, 32), skinMat);
  cranium.scale.set(isMeng ? 0.96 : 1.01, 1.04, 1.02);
  attachInkOutline(cranium, 1.03);
  headGroup.add(cranium);

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.17, 0.24, 22), skinMat);
  jaw.position.set(0, -0.165, -0.02);
  jaw.scale.set(isMeng ? 0.95 : 1.04, 1, 0.92);
  headGroup.add(jaw);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 10), skinMat);
  nose.position.set(0, -0.025, -0.315);
  nose.rotation.x = -Math.PI * 0.62;
  headGroup.add(nose);

  [-0.305, 0.305].forEach(x => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 14), skinMat);
    ear.position.set(x, -0.02, 0.02);
    headGroup.add(ear);
  });

  // 髮型：崴崴為圓潤厚實齊劉海西瓜頭；孟孟為清爽層次短黑髮
  if (!isMeng) {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.348, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hairCap.scale.set(1.06, 1.05, 1.08);
    hairCap.position.set(0, 0.06, 0.015);
    hairCap.rotation.x = -0.14;
    attachInkOutline(hairCap, 1.025);
    headGroup.add(hairCap);

    // 厚齊微弧劉海
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.155, 0.15), hairMat);
    bangs.position.set(0, 0.125, -0.282);
    bangs.rotation.x = 0.24;
    headGroup.add(bangs);
  } else {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.338, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairMat
    );
    hairCap.scale.set(1.02, 1.04, 1.06);
    hairCap.position.set(0, 0.055, 0.02);
    hairCap.rotation.x = -0.17;
    attachInkOutline(hairCap, 1.025);
    headGroup.add(hairCap);

    // 俐落微層次碎劉海
    [-0.18, -0.06, 0.06, 0.18].forEach((bx, idx) => {
      const tuft = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.13 + (idx % 2) * 0.02, 0.11), hairMat);
      tuft.position.set(bx, 0.115, -0.285);
      tuft.rotation.x = 0.22;
      tuft.rotation.z = (idx - 1.5) * -0.06;
      headGroup.add(tuft);
    });
  }

  // 眉毛、眼睛、腮紅
  const browMat = new THREE.MeshStandardMaterial({ color: 0x16141d, roughness: 0.65 });
  [-0.115, 0.115].forEach(x => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.125, isMeng ? 0.022 : 0.038, 0.04), browMat);
    brow.position.set(x, 0.075, -0.305);
    brow.rotation.z = x < 0 ? 0.05 : -0.05;
    headGroup.add(brow);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), browMat);
    eye.position.set(x, -0.002, -0.306);
    eye.scale.set(1.22, 0.78, 0.55);
    headGroup.add(eye);

    const highlight = new THREE.Mesh(
      new THREE.CircleGeometry(0.011, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    highlight.position.set(x + 0.014, 0.008, -0.328);
    highlight.rotation.y = Math.PI;
    headGroup.add(highlight);

    const blush = new THREE.Mesh(
      new THREE.CircleGeometry(0.048, 12),
      new THREE.MeshBasicMaterial({ color: 0xff8ab8, transparent: true, opacity: 0.36 })
    );
    blush.position.set(x * 1.25, -0.078, -0.29);
    blush.rotation.y = Math.PI;
    headGroup.add(blush);
  });

  // 溫暖露齒笑容
  const smileBg = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.018, 8, 18, Math.PI * 0.9),
    new THREE.MeshStandardMaterial({ color: 0xc2657c, roughness: 0.45 })
  );
  smileBg.position.set(0, -0.128, -0.28);
  smileBg.rotation.x = Math.PI * 1.06;
  smileBg.rotation.z = Math.PI * 0.05;
  headGroup.add(smileBg);

  const teeth = new THREE.Mesh(
    new THREE.BoxGeometry(0.105, 0.026, 0.02),
    new THREE.MeshBasicMaterial({ color: 0xfffaf6 })
  );
  teeth.position.set(0, -0.145, -0.296);
  headGroup.add(teeth);

  // 孟孟專屬：透明框眼鏡
  if (isMeng) {
    const frameMat = new THREE.MeshPhysicalMaterial({
      color: 0xeaf0f6,
      transparent: true,
      opacity: 0.72,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 1.0
    });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.16,
      roughness: 0.04
    });
    [-0.118, 0.118].forEach(gx => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.014, 12, 24), frameMat);
      rim.position.set(gx, 0.005, -0.328);
      rim.scale.set(1.08, 0.94, 1);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.088, 22), lensMat);
      lens.position.set(gx, 0.005, -0.329);
      lens.rotation.y = Math.PI;
      lens.scale.set(1.08, 0.94, 1);
      headGroup.add(rim, lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.014, 0.014), frameMat);
    bridge.position.set(0, 0.015, -0.328);
    headGroup.add(bridge);
  }

  root.add(headGroup);
  return { root, headGroup, leftArm, rightArm };
}

export function animateDrivers(drivers, mode, introElapsed, victoryElapsed, steerSmoothed, isBoosting) {
  drivers.forEach((driver, idx) => {
    if (mode === 'intro') {
      // 進場甜蜜揮手與彼此靠近互動
      driver.headGroup.rotation.y = Math.sin(introElapsed * 2.4 + idx) * 0.22 + (idx === 0 ? -0.1 : 0.1);
      driver.headGroup.rotation.x = Math.sin(introElapsed * 4.0) * 0.08 - 0.06;
      const wave = Math.sin(introElapsed * 9.0 + idx * 1.4) * 0.44;
      driver.rightArm.rotation.x = -2.3 + wave;
      driver.rightArm.rotation.z = -0.35;
      driver.leftArm.rotation.x = -0.5;
      driver.leftArm.rotation.z = idx === 0 ? 0.15 : -0.15;
    } else if (mode === 'victory') {
      // 終點雙手高舉歡呼跳躍慶祝
      const bounce = Math.sin(victoryElapsed * 7.2 + idx * 1.1);
      driver.root.position.y = 0.72 + Math.abs(bounce) * 0.11;
      driver.headGroup.rotation.y = Math.sin(victoryElapsed * 3.5 + idx * 0.8) * 0.28;
      driver.headGroup.rotation.x = -0.14;
      driver.rightArm.rotation.x = -2.7 + bounce * 0.36;
      driver.rightArm.rotation.z = -0.42;
      driver.leftArm.rotation.x = -2.7 - bounce * 0.36;
      driver.leftArm.rotation.z = 0.42;
    } else {
      driver.root.position.y = 0.72;
      driver.headGroup.rotation.y = steerSmoothed * 0.28;
      driver.headGroup.rotation.x = (isBoosting ? -0.08 : 0) + (idx === 1 ? 0.02 : 0);
      driver.rightArm.rotation.x = -0.55;
      driver.rightArm.rotation.z = 0;
      driver.leftArm.rotation.x = -0.55;
      driver.leftArm.rotation.z = 0;
    }
  });
}
