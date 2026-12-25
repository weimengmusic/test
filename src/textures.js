import * as THREE from 'three';

function makeFaceCanvas(isMeng) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Skin tone matching duo portrait
  ctx.fillStyle = isMeng ? '#f5c7ae' : '#efc0a5';
  ctx.fillRect(0, 0, 256, 256);

  // Soft cheek blush
  ctx.fillStyle = 'rgba(255, 133, 200, 0.22)';
  ctx.beginPath();
  ctx.ellipse(74, 152, 24, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(182, 152, 24, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyebrows (thick dark arches)
  ctx.strokeStyle = '#15121d';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(48, 102); ctx.quadraticCurveTo(78, 92, 104, 104);
  ctx.moveTo(152, 104); ctx.quadraticCurveTo(178, 92, 208, 102);
  ctx.stroke();

  // Eyes
  ctx.fillStyle = '#16131f';
  ctx.beginPath();
  ctx.ellipse(78, 126, 14, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(178, 126, 14, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(82, 123, 3.2, 0, Math.PI * 2);
  ctx.arc(182, 123, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Nose bridge
  ctx.strokeStyle = 'rgba(110, 68, 52, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 118); ctx.lineTo(124, 154); ctx.lineTo(135, 158);
  ctx.stroke();

  // Smile with teeth
  ctx.fillStyle = '#fff8f6';
  ctx.strokeStyle = '#5c332d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(96, 174, 64, 24, 10);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(92, 51, 45, 0.35)';
  ctx.lineWidth = 1.5;
  for (let x = 108; x <= 148; x += 8) {
    ctx.beginPath();
    ctx.moveTo(x, 175); ctx.lineTo(x, 197);
    ctx.stroke();
  }

  // Meng's clear-frame glasses
  if (isMeng) {
    ctx.strokeStyle = 'rgba(235, 248, 255, 0.92)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(42, 105, 74, 42, 10);
    ctx.roundRect(140, 105, 74, 42, 10);
    ctx.moveTo(116, 124); ctx.lineTo(140, 124);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDriverFaceTextures() {
  const loader = new THREE.TextureLoader();
  const weiTex = makeFaceCanvas(false);
  const mengTex = makeFaceCanvas(true);

  // Attempt to load attached portrait into a subtle badge texture if served over HTTP
  const portraitTex = loader.load('./assets/duo-portrait.png', undefined, undefined, () => {});
  portraitTex.colorSpace = THREE.SRGBColorSpace;

  return { weiTex, mengTex, portraitTex };
}
