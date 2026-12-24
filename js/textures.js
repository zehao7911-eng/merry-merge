import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createCozyParlorEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#201417');

  // Warm fireplace glow dome behind/below + crisp frosty twilight skylight above
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          vec3 top = vec3(0.24, 0.38, 0.62);
          vec3 mid = vec3(0.32, 0.18, 0.14);
          vec3 bot = vec3(0.14, 0.08, 0.06);
          float h = vDir.y * 0.5 + 0.5;
          vec3 col = mix(bot, mid, smoothstep(0.08, 0.48, h));
          col = mix(col, top, smoothstep(0.52, 0.94, h));
          // Warm hearth key light panel
          float hearth = pow(max(0.0, dot(vDir, normalize(vec3(0.55, 0.42, 0.72)))), 14.0);
          col += vec3(2.8, 2.0, 1.15) * hearth;
          // Crisp cool snow-window rim catchlight on top-left
          float rim = pow(max(0.0, dot(vDir, normalize(vec3(-0.72, 0.56, 0.40)))), 18.0);
          col += vec3(1.6, 2.2, 3.0) * rim;
          // Warm brass bounce from lower-right
          float warmFill = pow(max(0.0, dot(vDir, normalize(vec3(0.35, -0.35, 0.85)))), 10.0);
          col += vec3(1.3, 0.72, 0.28) * warmFill;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  envScene.add(dome);

  // Soft studio catchlight cards for Pop-Mart glossy vinyl specular highlights!
  const keyCard = new THREE.Mesh(
    new THREE.PlaneGeometry(6.5, 4.5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1d2').multiplyScalar(2.6), side: THREE.DoubleSide })
  );
  keyCard.position.set(6, 7.5, 8);
  keyCard.lookAt(0, 0, 0);
  envScene.add(keyCard);

  const rimCard = new THREE.Mesh(
    new THREE.PlaneGeometry(5.0, 7.0),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#b6e0ff').multiplyScalar(2.1), side: THREE.DoubleSide })
  );
  rimCard.position.set(-8, 5, 5);
  rimCard.lookAt(0, 0, 0);
  envScene.add(rimCard);

  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return rt.texture;
}

function createMahoganyTex() {
  const c = makeCanvas(512, 512);
  const g = c.getContext('2d');
  const b = makeCanvas(512, 512);
  const bg = b.getContext('2d');

  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#4c2214');
  grad.addColorStop(0.5, '#3b180e');
  grad.addColorStop(1, '#4a2013');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);

  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 180; i++) {
    const y = (i / 180) * 512;
    const amp = 2 + (i % 5) * 1.4;
    const freq = 0.012 + (i % 3) * 0.004;
    g.strokeStyle = i % 3 === 0 ? 'rgba(26, 9, 5, 0.34)' : 'rgba(116, 56, 30, 0.20)';
    g.lineWidth = 1.4 + (i % 4) * 0.6;
    g.beginPath();
    bg.strokeStyle = i % 2 === 0 ? 'rgba(105,105,105,0.4)' : 'rgba(155,155,155,0.4)';
    bg.lineWidth = 1.5;
    bg.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const py = y + Math.sin(x * freq + i) * amp;
      if (x === 0) { g.moveTo(x, py); bg.moveTo(x, py); }
      else { g.lineTo(x, py); bg.lineTo(x, py); }
    }
    g.stroke();
    bg.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function createBrushedBrassTex() {
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#f3d47c');
  grad.addColorStop(0.45, '#d6a442');
  grad.addColorStop(0.75, '#fbe49f');
  grad.addColorStop(1, '#b8832c');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    g.fillStyle = y % 4 === 0 ? 'rgba(255,248,216,0.14)' : 'rgba(92,58,14,0.12)';
    g.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createNameplateTex() {
  const c = makeCanvas(512, 128);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 512, 128);
  grad.addColorStop(0, '#f6d984');
  grad.addColorStop(0.5, '#d7a13b');
  grad.addColorStop(1, '#f4d47c');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 128);

  g.strokeStyle = '#5a350d';
  g.lineWidth = 8;
  g.strokeRect(10, 10, 492, 108);
  g.strokeStyle = 'rgba(255,248,220,0.65)';
  g.lineWidth = 2;
  g.strokeRect(18, 18, 476, 92);

  g.fillStyle = '#3c1e08';
  g.font = '900 42px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('★ MERRY MERGE ★', 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHearthBrickTex() {
  const c = makeCanvas(512, 512);
  const g = c.getContext('2d');
  const b = makeCanvas(512, 512);
  const bg = b.getContext('2d');

  // Mortar base
  g.fillStyle = '#32221c';
  g.fillRect(0, 0, 512, 512);
  bg.fillStyle = '#383838';
  bg.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const bh = 512 / rows;
  const bw = 512 / cols;
  const palette = ['#5c281c', '#6a2e20', '#512319', '#723424', '#4a1f17'];

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let k = -1; k <= cols; k++) {
      const x = k * bw + off + 4;
      const y = r * bh + 4;
      const w = bw - 8;
      const h = bh - 8;
      g.fillStyle = palette[(r * 5 + k + 10) % palette.length];
      g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(255, 182, 110, 0.08)';
      g.fillRect(x, y, w, 6);
      bg.fillStyle = '#cfcfcf';
      bg.fillRect(x, y, w, h);
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.2, 2.2);
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.2, 2.2);
  return { map, bumpMap };
}

function createPeppermintSwirlTex() {
  const c = makeCanvas(512, 512);
  const g = c.getContext('2d');
  g.fillStyle = '#fff9f2';
  g.fillRect(0, 0, 512, 512);

  // Diagonal pinwheel candy stripes that wrap seamlessly around a sphere!
  const stripes = 12;
  const step = 512 / stripes;
  for (let i = -stripes; i < stripes * 2; i++) {
    g.fillStyle = i % 2 === 0 ? '#d81b2e' : '#fffaf2';
    g.beginPath();
    g.moveTo(i * step, 0);
    g.lineTo(i * step + step * 0.52, 0);
    g.lineTo(i * step + step * 0.52 + 256, 512);
    g.lineTo(i * step + 256, 512);
    g.closePath();
    g.fill();

    // Thin mint-pink accent pinstripe for hand-pulled candy realism!
    if (i % 2 === 0) {
      g.fillStyle = '#ff98a4';
      g.beginPath();
      g.moveTo(i * step + step * 0.62, 0);
      g.lineTo(i * step + step * 0.72, 0);
      g.lineTo(i * step + step * 0.72 + 256, 512);
      g.lineTo(i * step + step * 0.62 + 256, 512);
      g.closePath();
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createGingerbreadTex() {
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  const b = makeCanvas(256, 256);
  const bg = b.getContext('2d');

  g.fillStyle = '#be7032';
  g.fillRect(0, 0, 256, 256);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, 256, 256);

  // Baked biscuit crumb freckles & warm browned texture
  for (let i = 0; i < 1400; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 256;
    const py = Math.abs(y) * 256;
    const r = 1 + (i % 3);
    g.fillStyle = i % 3 === 0 ? 'rgba(136, 68, 22, 0.34)' : 'rgba(224, 152, 84, 0.25)';
    g.beginPath();
    g.arc(px, py, r, 0, Math.PI * 2);
    g.fill();

    bg.fillStyle = i % 2 === 0 ? 'rgba(60,60,60,0.35)' : 'rgba(195,195,195,0.35)';
    bg.beginPath();
    bg.arc(px, py, r, 0, Math.PI * 2);
    bg.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function createGiftTartanTex() {
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  g.fillStyle = '#146240';
  g.fillRect(0, 0, 256, 256);

  // Classic royal emerald + navy + shimmering gold plaid
  g.fillStyle = 'rgba(10, 42, 34, 0.55)';
  for (let i = 0; i < 256; i += 64) {
    g.fillRect(i, 0, 26, 256);
    g.fillRect(0, i, 256, 26);
  }
  g.fillStyle = 'rgba(202, 26, 44, 0.50)';
  for (let i = 34; i < 256; i += 64) {
    g.fillRect(i, 0, 10, 256);
    g.fillRect(0, i, 256, 10);
  }
  g.fillStyle = 'rgba(248, 212, 114, 0.78)';
  for (let i = 38; i < 256; i += 64) {
    g.fillRect(i, 0, 2.5, 256);
    g.fillRect(0, i, 256, 2.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createScarfKnitTex() {
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  for (let y = 0; y < 256; y += 32) {
    g.fillStyle = (y / 32) % 2 === 0 ? '#cc1f30' : '#fcf4e4';
    g.fillRect(0, y, 256, 32);
    // Subtle gold accent stripe
    if ((y / 32) % 2 === 1) {
      g.fillStyle = '#e5b84b';
      g.fillRect(0, y + 13, 256, 6);
    }
  }
  // Knit stitch V-pattern overlay
  g.strokeStyle = 'rgba(40, 12, 12, 0.16)';
  g.lineWidth = 2;
  for (let y = 0; y < 256; y += 12) {
    for (let x = 0; x < 256; x += 14) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 7, y + 8);
      g.lineTo(x + 14, y);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function createFlockedSnowTex() {
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  const b = makeCanvas(256, 256);
  const bg = b.getContext('2d');

  g.fillStyle = '#f2f7ff';
  g.fillRect(0, 0, 256, 256);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1600; i++) {
    const px = Math.abs((Math.sin(i * 45.21) * 9999) % 1) * 256;
    const py = Math.abs((Math.sin(i * 91.73) * 9999) % 1) * 256;
    const r = 1 + (i % 3);
    g.fillStyle = i % 4 === 0 ? 'rgba(182, 214, 248, 0.28)' : 'rgba(255, 255, 255, 0.72)';
    g.beginPath();
    g.arc(px, py, r, 0, Math.PI * 2);
    g.fill();

    bg.fillStyle = i % 2 === 0 ? 'rgba(210,210,210,0.45)' : 'rgba(80,80,80,0.35)';
    bg.beginPath();
    bg.arc(px, py, r, 0, Math.PI * 2);
    bg.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function createStarSparkTex() {
  const c = makeCanvas(128, 128);
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(64, 64, 2, 64, 64, 60);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.28, 'rgba(255,238,170,0.85)');
  rad.addColorStop(0.65, 'rgba(255,200,90,0.20)');
  rad.addColorStop(1, 'rgba(255,200,90,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, 128, 128);

  // Crisp 4-point star flare
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? 54 : 11;
    const px = 64 + Math.cos(a) * r;
    const py = 64 + Math.sin(a) * r;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftCircleTex() {
  const c = makeCanvas(128, 128);
  const g = c.getContext('2d');
  const rad = g.createRadialGradient(64, 64, 4, 64, 64, 60);
  rad.addColorStop(0, 'rgba(255,255,255,1)');
  rad.addColorStop(0.45, 'rgba(255,250,235,0.62)');
  rad.addColorStop(1, 'rgba(255,250,235,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMerryTextures(renderer) {
  return {
    envMap: createCozyParlorEnvMap(renderer),
    mahogany: createMahoganyTex(),
    brass: createBrushedBrassTex(),
    nameplate: createNameplateTex(),
    hearthBrick: createHearthBrickTex(),
    peppermint: createPeppermintSwirlTex(),
    gingerbread: createGingerbreadTex(),
    giftTartan: createGiftTartanTex(),
    scarfKnit: createScarfKnitTex(),
    flockedSnow: createFlockedSnowTex(),
    starSpark: createStarSparkTex(),
    softCircle: createSoftCircleTex(),
  };
}
