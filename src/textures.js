export const TextureAtlas = (() => {
  function createSkyTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.00, '#120b34');
    grad.addColorStop(0.32, '#3a2278');
    grad.addColorStop(0.64, '#9b5de5');
    grad.addColorStop(0.86, '#ff85c0');
    grad.addColorStop(1.00, '#a6f0ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 512);
    return new THREE.CanvasTexture(canvas);
  }
  function createEnvTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 64;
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
    canvas.width = 512; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#292052';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9500; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,220,245,0.065)' : 'rgba(130,240,255,0.045)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    ctx.fillStyle = 'rgba(255, 148, 210, 0.92)'; ctx.fillRect(10, 0, 10, 512);
    ctx.fillStyle = 'rgba(155, 246, 255, 0.92)'; ctx.fillRect(492, 0, 10, 512);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)'; ctx.fillRect(252, 0, 8, 512);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 78);
    tex.anisotropy = 8;
    return tex;
  }
  return { createSkyTexture, createEnvTexture, createRoadTexture };
})();


export function buildAsphaltPattern(ctx, eco = false) {
  const c = document.createElement('canvas');
  c.width = eco ? 32 : 64;
  c.height = eco ? 32 : 64;
  const g = c.getContext('2d');
  g.fillStyle = '#202634';
  g.fillRect(0, 0, c.width, c.height);
  const dots = eco ? 40 : 160;
  for (let i = 0; i < dots; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.14)';
    g.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 2);
  }
  return ctx.createPattern(c, 'repeat');
}
