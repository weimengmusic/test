import * as THREE from 'three';

export function buildDriverRig(isMeng = false) {
  const root = new THREE.Group();
  const suitColor = isMeng ? 0x9bf6ff : 0xff85c8;
  const helmetColor = isMeng ? 0x72efdd : 0xff5ca8;

  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.14, 0.22, 4, 8),
    new THREE.MeshStandardMaterial({ color: suitColor, roughness: 0.4 })
  );
  torso.position.y = 0.22;
  root.add(torso);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 14, 12),
    new THREE.MeshStandardMaterial({ color: helmetColor, metalness: 0.35, roughness: 0.25 })
  );
  head.position.y = 0.52;
  root.add(head);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.09, 0.12),
    new THREE.MeshBasicMaterial({ color: 0x1b1038 })
  );
  visor.position.set(0, 0.52, -0.12);
  root.add(visor);

  return { root, head };
}

export function animateDrivers(drivers, steer, speed, time) {
  drivers.forEach((d, idx) => {
    const dir = idx === 0 ? -1 : 1;
    d.head.rotation.y = -steer * 0.32 + Math.sin(time * 5 + idx) * 0.04;
    d.head.position.y = 0.52 + Math.sin(time * 12 * Math.max(0.2, speed) + dir) * 0.018;
  });
}

export function getCrewRadioLine(phase, sectorId, pos) {
  if (phase === 'IGNITE') return 'TAIL IGNITE! 雙出尾焰點火中';
  if (phase === 'SURGE') return 'SURGE! 增壓全開，抓緊 APEX';
  if (phase === 'TAIL_EXIT') return 'POP & BANG! 回火放砲出彎';
  if (pos === 1) return `${sectorId} 領跑中，保持節奏`;
  return `${sectorId} 追擊中，準備伺機超車`;
}
