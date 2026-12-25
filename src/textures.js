import * as THREE from 'three';

export const TextureAtlas = (() => {
  function createSkyTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#120b34');
    grad.addColorStop(0.32, '#3a2278');
    grad.addColorStop(0.64, '#9b5de5');
    grad.addColorStop(0.86, '#ff85c0');
    grad.addColorStop(1.0, '#a6f0ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 512);
    return new THREE.CanvasTexture(canvas);
  }

  function createEnvTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0.0, '#9bf6ff');
    grad.addColorStop(0.5, '#ff9ecd');
    grad.addColorStop(1.0, '#221547');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 64);
    return new THREE.CanvasTexture(canvas);
  }

  function createRoadTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#241b4a';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,220,245,0.06)' : 'rgba(130,240,255,0.05)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    ctx.fillStyle = 'rgba(255, 133, 200, 0.92)';
    ctx.fillRect(10, 0, 12, 512);
    ctx.fillStyle = 'rgba(155, 246, 255, 0.92)';
    ctx.fillRect(490, 0, 12, 512);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.fillRect(252, 0, 8, 220);
    ctx.fillRect(252, 292, 8, 220);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 78);
    tex.anisotropy = 8;
    return tex;
  }

  return { createSkyTexture, createEnvTexture, createRoadTexture };
})();
