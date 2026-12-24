import * as THREE from '../vendor/three.module.min.js';
import { ToyFactory, TOY_TIERS, WILD_STAR_RADIUS } from './toys.js';

export const HALF_W = 2.60;
export const DANGER_Y = 6.08;
export const DROP_Y = 6.82;

function createHearthFireMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.x += sin(uTime * 5.4 + p.y * 4.2) * 0.14 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
      }
      void main() {
        vec2 uv = vUv;
        float x = (uv.x - 0.5) * 2.0;
        float n = noise(vec2(uv.x * 4.5, uv.y * 5.0 - uTime * 3.8));
        float n2 = noise(vec2(uv.x * 9.0 + 1.7, uv.y * 8.0 - uTime * 6.2));
        float shape = 1.0 - abs(x) * mix(0.95, 2.35, pow(uv.y, 0.8));
        shape += (n * 0.45 + n2 * 0.25 - 0.30);
        float a = smoothstep(0.18, 0.72, shape) * smoothstep(1.0, 0.18, uv.y) * smoothstep(0.0, 0.12, uv.y);
        if (a < 0.03) discard;
        vec3 col = mix(vec3(0.95, 0.22, 0.04), vec3(1.55, 0.88, 0.26), smoothstep(0.25, 0.88, a));
        col += vec3(0.65, 0.55, 0.30) * smoothstep(0.75, 1.0, a) * (1.0 - uv.y);
        gl_FragColor = vec4(col, a * 0.88);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

function createCrystalGlassMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uFrostBoost: { value: 0 } },
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec2 vUv;
      uniform float uTime;
      uniform float uFrostBoost;
      void main() {
        float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
        float fresnel = pow(1.0 - ndv, 3.35);
        // Crisp museum crystal specular reflection arcs (zero cloudy edge haze!)
        float streak = exp(-pow((vUv.x - 0.17) * 22.0, 2.0)) * smoothstep(0.10, 0.88, vUv.y) * 0.42;
        float streak2 = exp(-pow((vUv.x - 0.85) * 26.0, 2.0)) * smoothstep(0.16, 0.88, vUv.y) * 0.24;
        float topGlint = smoothstep(0.86, 0.99, vUv.y) * 0.18;
        vec3 rimCol = mix(vec3(0.70, 0.90, 1.0), vec3(1.0, 0.90, 0.66), smoothstep(0.15, 0.90, vUv.x));
        vec3 col = rimCol * (fresnel * 0.92 + topGlint + uFrostBoost * 0.42) + vec3(1.0, 0.98, 0.95) * (streak + streak2);
        float alpha = clamp(fresnel * 0.28 + streak * 0.52 + streak2 * 0.36 + topGlint + uFrostBoost * 0.16, 0.0, 0.56);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

export class SnowglobeWorld {
  constructor(scene, textures, callbacks = {}) {
    this.scene = scene;
    this.textures = textures;
    this.cb = callbacks;
    this.factory = new ToyFactory(textures);

    this.time = 0;
    this.nextId = 1;

    // Physics & Gameplay State
    this.toys = []; // { id, tier, x, y, vx, vy, r, rotZ, angVel, squash, age, mesh, merging }
    this.particles = [];
    this.confetti3D = []; // Real tumbling 3D gold stars & crimson ribbon curls!
    this.magicArcs = []; // Golden celebration arcs flying from merged toys onto Trophy Shelf plinths!
    this.hearthEmbers = []; // Rising glowing fireplace embers behind the snowglobe!
    this.candleFlames = [];
    this.discovered = new Set();
    this.trophyMeshes = new Array(TOY_TIERS.length).fill(null);
    this.plinthRings = [];

    this.aimX = 0;
    this.currentTier = 1; // Starts with Gingerbread for instant Frame-1 triple chain merge!
    this.nextTier = 0;
    this.dropCount = 0;
    this.dropCooldown = 0;
    this.heldMesh = null;
    this.matchedTargetToy = null;

    this.mergeCount = 0;
    this.bestCombo = 1;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.feverTimer = 0;
    this.shakeCharge = 55;
    this.shakeAnim = 0;
    this.dangerTimer = 0;
    this.santaSynthesized = false;
    this.santaVictoryTriggered = false;
    this.santaCelebrateTime = 0;
    this.hitStopTimer = 0;
    this.spotlightTimer = 0;

    // Scene Groups
    this.parlorGroup = new THREE.Group();
    this.globeGroup = new THREE.Group();
    this.toysGroup = new THREE.Group();
    this.trophyGroup = new THREE.Group();
    this.clawGroup = new THREE.Group();

    this.scene.add(this.parlorGroup);
    this.scene.add(this.globeGroup);
    this.globeGroup.add(this.toysGroup);
    this.globeGroup.add(this.clawGroup);
    this.scene.add(this.trophyGroup);

    this.fireMats = [];
    this.bokehOrbs = [];
    this.collarBulbs = [];
    this.glassMat = null;
    this.snowMotes = null;
    this.santaOrbitGroup = null;

    this._buildLighting();
    this._buildCozyParlorBackdrop();
    this._buildCrystalSnowglobe();
    this._buildAimClawAndGuide();
    this._buildTrophyGalleryShelf();
    this._buildSwirlingSnowMotes();
    this.resetRun();
  }

  _buildLighting() {
    this.hemi = new THREE.HemisphereLight('#d6e8ff', '#422014', 0.92);
    this.scene.add(this.hemi);

    this.keyLight = new THREE.DirectionalLight('#fff0d4', 1.65);
    this.keyLight.position.set(5.5, 11.5, 9.5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 28;
    const d = 6.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d + 3;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#7ec2ff', 0.72);
    this.rimLight.position.set(-7.5, 7.0, 3.0);
    this.scene.add(this.rimLight);

    // Living warm flickering fireplace light behind/below the snowglobe!
    this.hearthLight = new THREE.PointLight('#ff9238', 3.4, 18, 1.5);
    this.hearthLight.position.set(0, 1.4, -2.5);
    this.scene.add(this.hearthLight);

    // Dynamic Rudolph Ruby Nose Light (lights nearby toys warm red whenever Rudolph is on board!)
    this.rudolphLight = new THREE.PointLight('#ff2638', 0, 4.2, 1.8);
    this.globeGroup.add(this.rudolphLight);
  }

  _buildCozyParlorBackdrop() {
    const t = this.textures;
    const brickMat = new THREE.MeshStandardMaterial({
      map: t.hearthBrick.map,
      bumpMap: t.hearthBrick.bumpMap,
      bumpScale: 0.06,
      roughness: 0.88,
    });
    const mahoganyMat = new THREE.MeshStandardMaterial({
      map: t.mahogany.map,
      bumpMap: t.mahogany.bumpMap,
      bumpScale: 0.03,
      roughness: 0.42,
      metalness: 0.06,
    });
    const parlorWallMat = new THREE.MeshStandardMaterial({ color: '#1b1115', roughness: 0.92 });
    const fireboxDark = new THREE.MeshBasicMaterial({ color: '#110604' });

    // Cozy deep espresso parlor back wall
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), parlorWallMat);
    wall.position.set(0, 3.5, -5.2);
    this.parlorGroup.add(wall);

    // Victorian Brick Fireplace Surround framing behind the snowglobe
    const chimneyBack = new THREE.Mesh(new THREE.BoxGeometry(8.8, 13.5, 1.2), brickMat);
    chimneyBack.position.set(0, 4.2, -4.4);
    this.parlorGroup.add(chimneyBack);

    // Warm ember-cast glowing firebox backdrop (replaces flat black void with cozy gradient glow!)
    const fireboxMat = new THREE.ShaderMaterial({
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          float g = smoothstep(0.95, 0.05, length((vUv - vec2(0.5, 0.22)) * vec2(1.25, 1.05)));
          vec3 col = mix(vec3(0.09, 0.035, 0.025), vec3(0.46, 0.14, 0.04), pow(g, 1.7));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const firebox = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.4), fireboxMat);
    firebox.position.set(0, 2.05, -3.75);
    this.parlorGroup.add(firebox);

    // Antique wrought-iron fireplace grate bars in front of logs
    const ironMat = new THREE.MeshStandardMaterial({ color: '#1d191a', roughness: 0.55, metalness: 0.78 });
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 6), ironMat);
      bar.position.set(i * 0.48, 0.45, -3.18);
      this.parlorGroup.add(bar);
    }
    const grateRail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.08), ironMat);
    grateRail.position.set(0, 0.72, -3.18);
    this.parlorGroup.add(grateRail);

    // Warm carved sandstone/mahogany hearth archway surround framing the firebox
    const archTrimMat = new THREE.MeshStandardMaterial({ color: '#583020', roughness: 0.58, metalness: 0.16 });
    const archLeft = new THREE.Mesh(new THREE.BoxGeometry(0.48, 5.6, 0.48), archTrimMat);
    archLeft.position.set(-2.76, 2.05, -3.62);
    this.parlorGroup.add(archLeft);
    const archRight = archLeft.clone();
    archRight.position.x = 2.76;
    this.parlorGroup.add(archRight);

    // Glowing charred fireplace logs
    const logMat = new THREE.MeshStandardMaterial({ color: '#24120c', roughness: 0.92 });
    const emberMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff6e1f').multiplyScalar(1.9) });
    [-0.85, 0, 0.85].forEach((lx, i) => {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 2.4, 10), logMat);
      log.position.set(lx, 0.25 + (i === 1 ? 0.16 : 0), -3.45);
      log.rotation.z = Math.PI / 2 + (i - 1) * 0.14;
      this.parlorGroup.add(log);
    });
    const emberBed = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.72), emberMat);
    emberBed.position.set(0, 0.12, -3.55);
    this.parlorGroup.add(emberBed);

    // 3 Layered Animated Volumetric Hearth Fire Sheets blazing warmly behind the glass!
    [-0.85, 0, 0.85].forEach((fx, i) => {
      const fm = createHearthFireMaterial();
      this.fireMats.push(fm);
      const flame = new THREE.Mesh(new THREE.PlaneGeometry(i === 1 ? 3.2 : 2.2, i === 1 ? 4.2 : 3.2, 6, 8), fm);
      flame.position.set(fx, 1.95, -3.32 + i * 0.04);
      this.parlorGroup.add(flame);
    });

    // Floating warm golden fire embers rising lazily inside the hearth!
    for (let i = 0; i < 18; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: t.softCircle,
          color: i % 2 === 0 ? '#ffcf66' : '#ff7b29',
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const ex = (Math.random() - 0.5) * 3.4;
      const ey = 0.6 + Math.random() * 4.0;
      sp.position.set(ex, ey, -3.15);
      sp.scale.setScalar(0.11 + Math.random() * 0.09);
      this.parlorGroup.add(sp);
      this.hearthEmbers.push({ sprite: sp, baseX: ex, y: ey, vy: 0.55 + Math.random() * 0.65, phase: Math.random() * 6.28 });
    }

    // Carved Mahogany Fireplace Mantel Shelf + Sculpted Lush Evergreen Garland, Satin Bows & Glowing Pillar Candles!
    const mantel = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.58, 1.8), mahoganyMat);
    mantel.position.set(0, 5.10, -3.55);
    this.parlorGroup.add(mantel);

    const garlandPineA = new THREE.MeshStandardMaterial({ color: '#114427', roughness: 0.78 });
    const garlandPineB = new THREE.MeshStandardMaterial({ color: '#1d6239', roughness: 0.74 });
    const garlandRedMat = new THREE.MeshPhysicalMaterial({ color: '#d41b2e', roughness: 0.22, clearcoat: 0.7 });
    const garlandGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe486').multiplyScalar(1.9) });
    for (let i = 0; i < 24; i++) {
      const u = i / 23;
      const gx = -3.9 + u * 7.8;
      const sag = Math.sin(u * Math.PI) * 0.42;
      const baseY = 5.36 - sag * 0.52;
      // Layered tapered evergreen needle frond cones (smooth lush wreath, zero low-poly rocks!)
      for (let f = -1; f <= 1; f += 2) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.54, 7), f === -1 ? garlandPineA : garlandPineB);
        frond.position.set(gx + f * 0.08, baseY + f * 0.06, -2.68);
        frond.rotation.z = f * 0.72 + (u - 0.5) * 0.35;
        frond.rotation.x = 0.25;
        this.parlorGroup.add(frond);
      }
      if (i % 3 === 1) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), i % 6 === 1 ? garlandGlowMat : garlandRedMat);
        bulb.position.set(gx, baseY - 0.14, -2.42);
        this.parlorGroup.add(bulb);
      }
    }
    // Satin Crimson Velvet Bows tucked onto left & right garland corners + Warm Ivory Beeswax Pillar Candles!
    const waxMat = new THREE.MeshStandardMaterial({ color: '#fff3dc', roughness: 0.46 });
    const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffda68').multiplyScalar(2.0) });
    [-3.15, 3.15].forEach((cx, side) => {
      const bow = this.factory._createBow(garlandRedMat, 1.35);
      bow.position.set(cx * 0.84, 5.26, -2.35);
      this.parlorGroup.add(bow);

      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.92, 16), waxMat);
      candle.position.set(cx, 5.84, -2.88);
      this.parlorGroup.add(candle);

      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), flameMat);
      fl.scale.set(0.68, 1.45, 0.68);
      fl.position.set(cx, 6.46, -2.88);
      this.parlorGroup.add(fl);
      this.candleFlames.push({ mesh: fl, phase: side * 2.1, baseY: 6.46 });
    });

    // Lush Frosted Christmas Tree Boughs & Warm Bokeh Lights framing the Left & Right Sides!
    const pineMat = new THREE.MeshStandardMaterial({ color: '#0f3822', roughness: 0.85 });
    const bokehColors = ['#ffe084', '#ff6454', '#7ce0ff', '#ffbe55'];
    [-4.35, 4.35].forEach((tx, sideIdx) => {
      for (let tier = 0; tier < 4; tier++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(2.0 - tier * 0.28, 2.4, 12), pineMat);
        cone.position.set(tx, 0.6 + tier * 1.65, -3.2);
        this.parlorGroup.add(cone);
      }
      // Soft glowing out-of-focus bokeh fairy orbs peeking from the side boughs!
      for (let i = 0; i < 8; i++) {
        const col = bokehColors[(i + sideIdx) % bokehColors.length];
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: t.softCircle,
            color: col,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        const bx = tx + (sideIdx === 0 ? 1 : -1) * (0.55 + (i % 3) * 0.34);
        const by = 0.2 + i * 0.92;
        sp.position.set(bx, by, -2.1);
        const s = 0.42 + (i % 3) * 0.16;
        sp.scale.set(s, s, 1);
        this.parlorGroup.add(sp);
        this.bokehOrbs.push({ sprite: sp, phase: i * 1.1 + sideIdx * 2.5, baseScale: s });
      }
    });

    // Polished Wooden Hearth Table Surface directly beneath the Snowglobe pedestal!
    const table = new THREE.Mesh(new THREE.BoxGeometry(14, 0.6, 6.4), mahoganyMat);
    table.position.set(0, -2.02, 0.2);
    table.receiveShadow = true;
    this.parlorGroup.add(table);
  }

  _buildCrystalSnowglobe() {
    const t = this.textures;
    const mahoganyMat = new THREE.MeshStandardMaterial({
      map: t.mahogany.map,
      bumpMap: t.mahogany.bumpMap,
      bumpScale: 0.03,
      roughness: 0.34,
      metalness: 0.08,
    });
    const brassMat = new THREE.MeshPhysicalMaterial({
      map: t.brass,
      color: '#f8d87e',
      roughness: 0.20,
      metalness: 0.90,
      clearcoat: 0.45,
    });
    const snowFloorMat = new THREE.MeshStandardMaterial({
      map: t.flockedSnow.map,
      bumpMap: t.flockedSnow.bumpMap,
      bumpScale: 0.035,
      color: '#eaf4ff',
      roughness: 0.72,
    });

    // 1. Sculpted Lathe-Turned Victorian Mahogany & Brass Pedestal Base!
    const pedPts = [
      new THREE.Vector2(3.15, -1.72),
      new THREE.Vector2(3.22, -1.42),
      new THREE.Vector2(2.85, -1.24),
      new THREE.Vector2(2.68, -0.58),
      new THREE.Vector2(2.82, -0.32),
      new THREE.Vector2(2.84, -0.06),
      new THREE.Vector2(2.58, 0.02),
    ];
    const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedPts, 44), mahoganyMat);
    pedestal.scale.set(1.0, 1.0, 0.56); // Sleek oval snowglobe depth so toys sit crisp & close to glass!
    pedestal.receiveShadow = true;
    pedestal.castShadow = true;
    this.globeGroup.add(pedestal);

    // Ornate Brushed-Brass Collar Ring hugging the base of the crystal glass!
    const baseRim = new THREE.Mesh(new THREE.TorusGeometry(2.80, 0.11, 14, 48), brassMat);
    baseRim.rotation.x = Math.PI / 2;
    baseRim.scale.set(1.0, 0.56, 1.0);
    baseRim.position.y = -0.04;
    this.globeGroup.add(baseRim);

    // Curved Engraved Golden Brass Nameplate ("★ MERRY MERGE ★") cleanly above the Trophy Shelf!
    const plateGeo = new THREE.CylinderGeometry(2.74, 2.74, 0.44, 24, 1, true, -0.48, 0.96);
    const plateMat = new THREE.MeshPhysicalMaterial({
      map: t.nameplate,
      roughness: 0.20,
      metalness: 0.82,
      clearcoat: 0.55,
    });
    const nameplate = new THREE.Mesh(plateGeo, plateMat);
    nameplate.scale.set(1.0, 1.0, 0.58);
    nameplate.position.set(0, -0.56, 0.05);
    this.globeGroup.add(nameplate);

    // 2. Sculpted Flocked Snow Bed inside the bottom of the Snowglobe (curved bowl!)
    const bedGeo = new THREE.CylinderGeometry(HALF_W + 0.05, HALF_W - 0.1, 0.36, 36);
    const snowBed = new THREE.Mesh(bedGeo, snowFloorMat);
    snowBed.scale.set(1.0, 1.0, 0.52);
    snowBed.position.y = -0.14;
    snowBed.receiveShadow = true;
    this.globeGroup.add(snowBed);

    // 3. Soft Dark-Frost Back Glass Plate + Miniature Inner Pine Silhouettes for Heirloom Depth!
    const backInnerMat = new THREE.MeshStandardMaterial({
      color: '#1b2c4a',
      roughness: 0.65,
      metalness: 0.12,
      transparent: true,
      opacity: 0.64,
    });
    const backCurve = new THREE.Mesh(
      new THREE.CylinderGeometry(HALF_W + 0.16, HALF_W + 0.16, DANGER_Y + 0.35, 36, 1, true, Math.PI * 0.54, Math.PI * 0.92),
      backInnerMat
    );
    backCurve.scale.set(1.0, 1.0, 0.52);
    backCurve.position.y = (DANGER_Y + 0.35) * 0.5 - 0.05;
    this.globeGroup.add(backCurve);

    // Tiny miniature frosted pine diorama silhouettes nestled inside back wall (Z = -1.12)!
    const miniPineMat = new THREE.MeshStandardMaterial({ color: '#1b4f3a', roughness: 0.85 });
    const miniSnowMat = new THREE.MeshStandardMaterial({ color: '#d8ecff', roughness: 0.8 });
    [
      [-1.75, 0.75, 0.42],
      [-0.95, 0.55, 0.32],
      [1.15, 0.62, 0.36],
      [1.82, 0.80, 0.44],
    ].forEach(([px, h, rad]) => {
      const p1 = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 8), miniPineMat);
      p1.position.set(px, h * 0.5, -1.08);
      this.globeGroup.add(p1);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.58, h * 0.42, 8), miniSnowMat);
      cap.position.set(px, h * 0.82, -1.08);
      this.globeGroup.add(cap);
    });

    // 4. Sculpted Gently Curved Luxury Crystal Snowglobe Vessel with Crystal-Clear Fresnel Glass!
    const glassPts = [
      new THREE.Vector2(HALF_W + 0.12, 0.0),
      new THREE.Vector2(HALF_W + 0.26, 1.6),
      new THREE.Vector2(HALF_W + 0.30, 3.2),
      new THREE.Vector2(HALF_W + 0.24, 4.9),
      new THREE.Vector2(HALF_W + 0.12, DANGER_Y + 0.12),
    ];
    this.glassMat = createCrystalGlassMaterial();
    const glassShell = new THREE.Mesh(new THREE.LatheGeometry(glassPts, 48), this.glassMat);
    glassShell.scale.set(1.0, 1.0, 0.56);
    glassShell.renderOrder = 14;
    this.globeGroup.add(glassShell);

    // 5. Glowing Brushed-Brass & Fairy-Light Overflow Rim Collar at DANGER_Y!
    const topCollar = new THREE.Mesh(new THREE.TorusGeometry(HALF_W + 0.14, 0.09, 12, 48), brassMat);
    topCollar.rotation.x = Math.PI / 2;
    topCollar.scale.set(1.0, 0.56, 1.0);
    topCollar.position.y = DANGER_Y + 0.12;
    this.globeGroup.add(topCollar);

    // 14 Tiny Glowing Fairy Light Bulbs around the rim (pulse red when danger!)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const bMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffdf78').multiplyScalar(1.7) });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), bMat);
      bulb.position.set(Math.cos(a) * (HALF_W + 0.14), DANGER_Y + 0.12, Math.sin(a) * (HALF_W + 0.14) * 0.56);
      this.globeGroup.add(bulb);
      this.collarBulbs.push({ mesh: bulb, mat: bMat, idx: i });
    }

    // 6. Ornate Brass Overhead Arch Rail carrying the Drop Claw + Victorian Golden Star Finial!
    const archGeo = new THREE.TorusGeometry(HALF_W + 0.18, 0.065, 10, 40, Math.PI);
    const arch = new THREE.Mesh(archGeo, brassMat);
    arch.position.set(0, DANGER_Y + 0.12, 0);
    arch.scale.set(1.0, 0.58, 1.0);
    this.globeGroup.add(arch);

    const finialBase = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), brassMat);
    finialBase.position.set(0, DANGER_Y + 0.12 + (HALF_W + 0.18) * 0.58, 0);
    this.globeGroup.add(finialBase);
    const finialStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), this.factory.mats.wildStar);
    finialStar.position.set(0, finialBase.position.y + 0.22, 0);
    this.globeGroup.add(finialStar);
    this.finialStar = finialStar;

    // 7. Magnetic Real-Time Target Match Halo Ring inside the snowglobe!
    this.matchRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#6effb8').multiplyScalar(1.7),
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.matchRingMesh = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.14, 36), this.matchRingMat);
    this.matchRingMesh.visible = false;
    this.matchRingMesh.renderOrder = 11;
    this.globeGroup.add(this.matchRingMesh);

    // 8. Grand Celebration Orbiting 3D Flying Santa Sleigh + Golden Spark Ring!
    this.santaOrbitGroup = new THREE.Group();
    this.santaOrbitGroup.position.set(0, 3.3, 0);
    this.santaOrbitGroup.visible = false;
    const miniSleigh = this.factory.createMiniSleigh();
    miniSleigh.position.set(3.25, 0.45, 0);
    miniSleigh.rotation.y = Math.PI / 2;
    this.santaOrbitGroup.add(miniSleigh);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const star = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: t.starSpark,
          color: i % 2 === 0 ? '#ffe87c' : '#ff98a4',
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      star.position.set(Math.cos(a) * 3.15, Math.sin(a * 2) * 0.85, Math.sin(a) * 1.95);
      star.scale.set(0.55, 0.55, 1);
      this.santaOrbitGroup.add(star);
    }
    this.globeGroup.add(this.santaOrbitGroup);
  }

  _buildAimClawAndGuide() {
    const brassMat = this.factory.mats.brass;
    const redMat = this.factory.mats.crimsonVinyl;

    // Ornate Brass Drop Hook housing
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.55, 10), brassMat);
    stem.position.y = 0.58;
    this.clawGroup.add(stem);

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), redMat);
    knob.position.y = 0.34;
    this.clawGroup.add(knob);

    // Twin curved golden clasp prongs
    [-1, 1].forEach((s) => {
      const prong = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.036, 8, 14, Math.PI * 0.65), brassMat);
      prong.position.set(s * 0.08, 0.16, 0);
      prong.rotation.z = s === 1 ? -0.45 : Math.PI + 0.45;
      this.clawGroup.add(prong);
    });

    // Delicate Vertical Pearl-Gold Dotted Drop Guide Laser (turns blazing gold for Magic Wild Star!)
    this.guideDots = [];
    this.guideDotMat = new THREE.MeshBasicMaterial({ color: '#ffeaa2', transparent: true, opacity: 0.72 });
    const dotGeo = new THREE.SphereGeometry(0.045, 8, 6);
    for (let i = 0; i < 16; i++) {
      const dot = new THREE.Mesh(dotGeo, this.guideDotMat);
      dot.position.set(0, -0.55 - i * 0.36, 0.15);
      this.clawGroup.add(dot);
      this.guideDots.push(dot);
    }
    this.clawGroup.position.set(0, DROP_Y, 0);
  }

  _buildTrophyGalleryShelf() {
    // Plush Royal-Crimson Velvet & Brushed-Brass Collectible Gallery Bar cleanly below the brass nameplate!
    const velvetMat = new THREE.MeshStandardMaterial({ color: '#4c0b18', roughness: 0.88, metalness: 0.04 });
    const brassMat = this.factory.mats.brass;

    const shelf = new THREE.Mesh(new THREE.BoxGeometry(5.88, 0.20, 0.96), velvetMat);
    shelf.position.set(0, -1.78, 2.02);
    shelf.receiveShadow = true;
    this.trophyGroup.add(shelf);

    const trimBot = new THREE.Mesh(new THREE.BoxGeometry(5.96, 0.06, 1.00), brassMat);
    trimBot.position.set(0, -1.88, 2.02);
    this.trophyGroup.add(trimBot);

    const trimFront = new THREE.Mesh(new THREE.BoxGeometry(5.96, 0.045, 0.05), brassMat);
    trimFront.position.set(0, -1.68, 2.50);
    this.trophyGroup.add(trimFront);

    // 8 Miniature Brass Coaster Plinths + Golden Evolution Chevrons (›) showing Left -> Right Santa progression!
    this.plinthPositions = [];
    for (let i = 0; i < TOY_TIERS.length; i++) {
      const u = i / (TOY_TIERS.length - 1);
      const px = -2.42 + u * 4.84;
      const py = -1.66;
      const pz = 2.04;
      this.plinthPositions.push(new THREE.Vector3(px, py, pz));

      const ringMat = new THREE.MeshStandardMaterial({
        color: '#6b5028',
        emissive: '#000000',
        roughness: 0.32,
        metalness: 0.88,
      });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.065, 20), ringMat);
      disc.position.set(px, py, pz);
      this.trophyGroup.add(disc);
      this.plinthRings.push({ mesh: disc, mat: ringMat });

      // Subtle brass evolution arrow marker between adjacent plinths!
      if (i < TOY_TIERS.length - 1) {
        const nextX = -2.42 + ((i + 1) / (TOY_TIERS.length - 1)) * 4.84;
        const chev = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 4), brassMat);
        chev.rotation.z = -Math.PI / 2;
        chev.position.set((px + nextX) * 0.5, py + 0.02, pz + 0.22);
        this.trophyGroup.add(chev);
      }
    }

    // 3D Golden Discovery Spotlight Beam shining down onto any newly unlocked Trophy Shelf plinth!
    this.spotlightMat = new THREE.MeshBasicMaterial({
      color: '#ffe684',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.shelfSpotlight = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.9, 18, 1, true), this.spotlightMat);
    this.shelfSpotlight.position.set(0, -0.78, 2.04);
    this.trophyGroup.add(this.shelfSpotlight);
  }

  _buildSwirlingSnowMotes() {
    const count = 110;
    const pos = new Float32Array(count * 3);
    this.moteData = [];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * (HALF_W - 0.15);
      const x = Math.cos(a) * r;
      const y = 0.2 + Math.random() * (DANGER_Y - 0.2);
      const z = Math.sin(a) * r * 0.45;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      this.moteData.push({ a, r, y, vy: 0.22 + Math.random() * 0.35, phase: Math.random() * 6.28 });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: this.textures.softCircle,
      color: '#ffffff',
      size: 0.14,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.snowMotes = new THREE.Points(geo, mat);
    this.snowMotes.renderOrder = 13;
    this.globeGroup.add(this.snowMotes);
  }

  floorYAt(x) {
    const nx = Math.max(-1, Math.min(1, x / HALF_W));
    return 0.24 * nx * nx;
  }

  _unlockDiscovery(tier, silent = false, sourcePos = null) {
    if (tier < 0 || tier >= TOY_TIERS.length) return false;
    if (this.discovered.has(tier)) return false;
    this.discovered.add(tier);

    // Light up the brass plinth & pop a living miniature 3D figurine trophy onto the gallery shelf!
    const plinth = this.plinthRings[tier];
    plinth.mat.color.set('#ffe288');
    plinth.mat.emissive.set('#c47d16');
    plinth.mat.emissiveIntensity = 0.72;

    const mini = this.factory.createToyMesh(tier);
    const targetScale = 0.23 / TOY_TIERS[tier].r;
    mini.scale.setScalar(silent ? targetScale : 0.01);
    const pos = this.plinthPositions[tier];
    mini.position.set(pos.x, pos.y + 0.23, pos.z);
    mini.userData.targetScale = targetScale;
    mini.userData.baseY = pos.y + 0.23;
    mini.userData.popT = silent ? 1 : 0;
    this.trophyGroup.add(mini);
    this.trophyMeshes[tier] = mini;

    if (!silent) {
      this._spawnStarBurst(new THREE.Vector3(pos.x, pos.y + 0.35, pos.z + 0.2), 18, '#ffe684');
      // Shine Golden 3D Spotlight Cone onto the newly unlocked Trophy Shelf figurine!
      this.shelfSpotlight.position.set(pos.x, pos.y + 0.92, pos.z);
      this.spotlightTimer = 2.0;
      // Launch a shimmering Golden Celebration Comet flying FROM the merged toy straight onto its Trophy Shelf plinth!
      if (sourcePos) {
        const comet = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.textures.starSpark,
            color: '#fff098',
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        comet.position.copy(sourcePos);
        comet.scale.set(0.68, 0.68, 1);
        this.scene.add(comet);
        this.magicArcs.push({
          sprite: comet,
          start: sourcePos.clone(),
          end: new THREE.Vector3(pos.x, pos.y + 0.32, pos.z + 0.15),
          t: 0,
        });
      }
    }
    return true;
  }

  _refreshHeldPreview() {
    if (this.heldMesh) {
      this.clawGroup.remove(this.heldMesh);
      this.heldMesh = null;
    }
    this.heldMesh = this.factory.createToyMesh(this.currentTier);
    const r = this.currentTier === -1 ? WILD_STAR_RADIUS : TOY_TIERS[this.currentTier].r;
    this.heldMesh.position.set(0, -r * 0.52, 0);
    this.clawGroup.add(this.heldMesh);
    if (this.guideDotMat) {
      this.guideDotMat.color.set(this.currentTier === -1 ? '#fff488' : '#ffeaa2');
      this.guideDotMat.opacity = this.currentTier === -1 ? 0.96 : 0.70;
    }
  }

  _pickNextRandomTier() {
    // Fast, generous early-game pool (Bell, Gingerbread, Peppermint, occasional Gift) -> rapid evolution!
    const r = Math.random();
    if (r < 0.28) return 0;
    if (r < 0.58) return 1;
    if (r < 0.84) return 2;
    return 3;
  }

  resetRun() {
    // Clear existing toys, particles, 3D confetti & magic celebration arcs
    this.toys.forEach((b) => this.toysGroup.remove(b.mesh));
    this.toys = [];
    this.particles.forEach((p) => this.globeGroup.remove(p.sprite));
    this.particles = [];
    this.confetti3D.forEach((c) => this.globeGroup.remove(c.mesh));
    this.confetti3D = [];
    this.magicArcs.forEach((a) => this.scene.remove(a.sprite));
    this.magicArcs = [];
    this.feverTimer = 0;
    this.spotlightTimer = 0;
    this.spotlightMat.opacity = 0;
    this.rudolphLight.intensity = 0;
    this.matchRingMesh.visible = false;

    // Clear trophy gallery shelf
    this.discovered.clear();
    this.trophyMeshes.forEach((m, i) => {
      if (m) this.trophyGroup.remove(m);
      this.trophyMeshes[i] = null;
      this.plinthRings[i].mat.color.set('#6b5028');
      this.plinthRings[i].mat.emissive.set('#000000');
      this.plinthRings[i].mat.emissiveIntensity = 0;
    });

    this.aimX = 0;
    this.dropCount = 0;
    this.dropCooldown = 0;
    this.mergeCount = 0;
    this.bestCombo = 1;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.shakeCharge = 55;
    this.shakeAnim = 0;
    this.dangerTimer = 0;
    this.santaSynthesized = false;
    this.santaVictoryTriggered = false;
    this.santaCelebrateTime = 0;
    this.hitStopTimer = 0;
    this.santaOrbitGroup.visible = false;
    this.globeGroup.position.set(0, 0, 0);
    this.globeGroup.rotation.set(0, 0, 0);

    // CURATED ZERO-AUTO-MERGE, INSTANT-DOPAMINE FRAME-1 CHAIN BOARD!
    // No adjacent toys share a tier on Frame 0 (zero accidental pre-merge!).
    // Dropping your held Gingerbread at center (x = 0) merges -> Peppermint -> chains right into adjacent Peppermint -> Mystery Gift -> rolls into left Mystery Gift -> COZY PENGUIN (5/8 + 100% SHAKE READY) on move 1!!
    const starters = [
      { tier: 0, x: -2.14, y: 0.54 },
      { tier: 3, x: -1.16, y: 0.74 },
      { tier: 1, x:  0.00, y: 0.45 },
      { tier: 2, x:  1.02, y: 0.60 },
      { tier: 0, x:  1.96, y: 0.52 },
    ];
    starters.forEach((s) => {
      this._spawnToyBody(s.tier, s.x, s.y, 0, 0, true);
      this._unlockDiscovery(s.tier, true);
    });

    // Load Gingerbread (1) first for guaranteed Frame-1 combo thrill!
    this.currentTier = 1;
    this.nextTier = 2;
    this._refreshHeldPreview();
    this.setAimX(0);
  }

  _spawnToyBody(tier, x, y, vx = 0, vy = 0, settled = false) {
    const r = tier === -1 ? WILD_STAR_RADIUS : TOY_TIERS[tier].r;
    const mesh = this.factory.createToyMesh(tier);
    mesh.position.set(x, y, 0);
    this.toysGroup.add(mesh);

    const body = {
      id: this.nextId++,
      tier,
      x,
      y,
      vx,
      vy,
      r,
      mass: r * r,
      rotZ: (Math.random() - 0.5) * 0.25,
      angVel: 0,
      squash: settled ? 1.0 : 1.32,
      age: settled ? 2.0 : 0,
      mesh,
      merging: false,
    };
    this.toys.push(body);
    return body;
  }

  setAimX(worldX) {
    const r = this.currentTier === -1 ? WILD_STAR_RADIUS : TOY_TIERS[this.currentTier].r;
    const limit = HALF_W - r - 0.08;
    this.aimX = Math.max(-limit, Math.min(limit, worldX));
    this.clawGroup.position.x = this.aimX;
  }

  dropCurrentToy() {
    if (this.dropCooldown > 0 || this.santaSynthesized) return false;
    const dropTier = this.currentTier;
    const r = dropTier === -1 ? WILD_STAR_RADIUS : TOY_TIERS[dropTier].r;
    this._spawnToyBody(dropTier, this.aimX, DROP_Y - r * 0.45, 0, -1.6, false);
    this.dropCount++;
    this.dropCooldown = this.feverTimer > 0 ? 0.18 : 0.32;
    this.comboCount = 0;
    this.comboTimer = 0;

    if (this.cb.onDrop) this.cb.onDrop(dropTier);

    // Load next toy! Every 6th drop delivers a MAGIC WILD STAR Upgrade Bauble!!
    this.currentTier = this.nextTier;
    if (this.dropCount % 6 === 5) {
      this.nextTier = -1; // Magic Wild Star coming up next!
    } else {
      this.nextTier = this._pickNextRandomTier();
    }
    this._refreshHeldPreview();
    this.setAimX(this.aimX);
    if (this.cb.onQueueUpdate) this.cb.onQueueUpdate(this.currentTier, this.nextTier);
    return true;
  }

  canShake() {
    return this.shakeCharge >= 100 && !this.santaSynthesized;
  }

  triggerShake() {
    if (!this.canShake()) return false;
    this.shakeCharge = 0;
    this.shakeAnim = 1.0;

    // Launch all toys into joyful swirling chaos biased gently toward matching pairs!
    for (const b of this.toys) {
      if (b.merging) continue;
      let biasX = (Math.random() - 0.5) * 4.2;
      // Nudge subtly toward nearest matching-tier toy for delicious SHAKE chain-merges!
      let bestDist = 99;
      for (const other of this.toys) {
        if (other !== b && !other.merging && other.tier === b.tier) {
          const d = Math.hypot(other.x - b.x, other.y - b.y);
          if (d < bestDist) {
            bestDist = d;
            biasX = Math.sign(other.x - b.x) * (1.8 + Math.random() * 1.6);
          }
        }
      }
      b.vx += biasX;
      b.vy = Math.max(b.vy, 4.6 + Math.random() * 3.8);
      b.angVel += (Math.random() - 0.5) * 8;
      b.squash = 1.24;
    }

    if (this.cb.onShake) this.cb.onShake();
    return true;
  }

  // Interactive Trophy Shelf Tap! Returns unlocked tier index (0..7) if user tapped a figurine, else -1!
  tapShelfAt(worldX, worldY) {
    if (worldY > -1.05) return -1;
    let bestTier = -1;
    let bestDist = 0.42;
    for (let i = 0; i < this.plinthPositions.length; i++) {
      if (!this.trophyMeshes[i]) continue;
      const d = Math.abs(worldX - this.plinthPositions[i].x);
      if (d < bestDist) {
        bestDist = d;
        bestTier = i;
      }
    }
    if (bestTier !== -1) {
      const m = this.trophyMeshes[bestTier];
      m.userData.flipT = 1.0; // Triggers hilarious 360° celebratory backflip!
      const pos = this.plinthPositions[bestTier];
      this._spawnStarBurst(new THREE.Vector3(pos.x, pos.y + 0.36, pos.z + 0.2), 14, TOY_TIERS[bestTier].color);
      this.shelfSpotlight.position.set(pos.x, pos.y + 0.92, pos.z);
      this.spotlightTimer = 1.1;
    }
    return bestTier;
  }

  _spawn3DConfetti(origin, count) {
    const mats = [this.factory.mats.wildStar, this.factory.mats.crimsonVinyl, this.factory.mats.emeraldVinyl, this.factory.mats.brass];
    const starGeo = new THREE.OctahedronGeometry(0.11, 0);
    const curlGeo = new THREE.BoxGeometry(0.16, 0.06, 0.03);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(i % 2 === 0 ? starGeo : curlGeo, mats[i % mats.length]);
      mesh.position.copy(origin);
      this.globeGroup.add(mesh);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 4.4;
      this.confetti3D.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(a) * spd, 2.8 + Math.random() * 4.2, (Math.random() - 0.5) * 2.2),
        spin: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
        t: 0,
        ttl: 0.85 + Math.random() * 0.45,
      });
    }
  }

  _spawnStarBurst(origin, count, colorHex) {
    for (let i = 0; i < count; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.textures.starSpark,
          color: colorHex,
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      sp.position.copy(origin);
      const s = 0.26 + Math.random() * 0.34;
      sp.scale.set(s, s, 1);
      this.globeGroup.add(sp);
      const a = Math.random() * Math.PI * 2;
      const spd = 1.8 + Math.random() * 4.5;
      this.particles.push({
        sprite: sp,
        vel: new THREE.Vector3(Math.cos(a) * spd, Math.sin(a) * spd + 1.8, (Math.random() - 0.5) * 1.6),
        t: 0,
        ttl: 0.45 + Math.random() * 0.32,
      });
    }
  }

  _executeMerge(a, b, isWild = false) {
    a.merging = true;
    b.merging = true;

    const targetTier = isWild
      ? Math.min(TOY_TIERS.length - 1, (a.tier === -1 ? b.tier : a.tier) + 1)
      : Math.min(TOY_TIERS.length - 1, a.tier + 1);

    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;
    const newR = TOY_TIERS[targetTier].r;
    const clampedX = Math.max(-HALF_W + newR + 0.04, Math.min(HALF_W - newR - 0.04, mx));
    const clampedY = Math.max(this.floorYAt(clampedX) + newR, my);

    this.toysGroup.remove(a.mesh);
    this.toysGroup.remove(b.mesh);

    const born = this._spawnToyBody(targetTier, clampedX, clampedY, (a.vx + b.vx) * 0.25, 2.35, false);
    born.squash = 1.44;
    born.age = 0.6;

    // Gentle radial shockwave nudges neighboring toys -> sparks satisfying chain reactions!
    for (const other of this.toys) {
      if (other.merging || other === born) continue;
      const dx = other.x - clampedX;
      const dy = other.y - clampedY;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < newR + other.r + 1.4) {
        const push = (1.35 * (1 - d / (newR + other.r + 1.4)));
        other.vx += (dx / d) * push;
        other.vy += Math.max(0.4, (dy / d) * push + 0.7);
      }
    }

    // Track chain combo, shake charge, and new species discovery!
    this.mergeCount++;
    this.comboCount++;
    this.comboTimer = 1.15;
    if (this.comboCount > this.bestCombo) this.bestCombo = this.comboCount;

    // Bonus: 3x+ chain triggers CHRISTMAS MAGIC FEVER (8s!) + loads a FREE Magic Wild Star!
    let feverTriggered = false;
    if (this.comboCount >= 3) {
      if (this.feverTimer <= 0.5) feverTriggered = true;
      this.feverTimer = 8.0;
      if (this.nextTier !== -1) {
        this.nextTier = -1;
        if (this.cb.onQueueUpdate) this.cb.onQueueUpdate(this.currentTier, this.nextTier);
      }
    }

    const chargeGain = this.feverTimer > 0 ? 50 : (isWild ? 24 : 34);
    this.shakeCharge = Math.min(100, this.shakeCharge + chargeGain);
    const isNew = this._unlockDiscovery(targetTier, false, new THREE.Vector3(clampedX, clampedY, 0.5));

    // Crisp hit-stop freeze for juicy new discoveries & big Santa / Rudolph merges!
    if (targetTier >= 5 || isNew) {
      this.hitStopTimer = targetTier === 7 ? 0.16 : 0.065;
    }

    const burstCol = targetTier === 7 ? '#ffec7c' : (isWild ? '#fff2a6' : TOY_TIERS[targetTier].color);
    this._spawnStarBurst(new THREE.Vector3(clampedX, clampedY, 0.35), targetTier >= 6 ? 34 : 18, burstCol);
    if (targetTier >= 2 || isWild) {
      this._spawn3DConfetti(new THREE.Vector3(clampedX, clampedY, 0.45), targetTier === 7 ? 28 : (targetTier >= 4 ? 14 : 8));
    }

    if (targetTier === 7 && !this.santaSynthesized) {
      this.santaSynthesized = true;
      this.santaCelebrateTime = 0;
      this.santaOrbitGroup.visible = true;
      this._spawnStarBurst(new THREE.Vector3(clampedX, clampedY + 0.4, 0.5), 42, '#ffe878');
    }

    if (this.cb.onMerge) {
      this.cb.onMerge({
        tier: targetTier,
        x: clampedX,
        y: clampedY,
        combo: this.comboCount,
        isNew,
        isWild,
        feverTriggered,
        shakeCharge: this.shakeCharge,
        santaBorn: targetTier === 7,
      });
    }
  }

  getHighestTierDiscovered() {
    let best = 0;
    for (const id of this.discovered) {
      if (id > best) best = id;
    }
    return best;
  }

  update(dt, playing = true) {
    this.time += dt;

    // 1. Animate warm fireplace flames, rising hearth embers, mantel candles, finial star & parlor bokeh!
    for (const fm of this.fireMats) fm.uniforms.uTime.value = this.time;
    this.hearthLight.intensity = 3.2 + Math.sin(this.time * 7.8) * 0.42 + Math.sin(this.time * 13.4) * 0.22;
    if (this.finialStar) this.finialStar.rotation.y += dt * 1.4;
    for (const em of this.hearthEmbers) {
      em.y += dt * em.vy;
      if (em.y > 4.65) em.y = 0.55;
      em.sprite.position.set(em.baseX + Math.sin(this.time * 2.2 + em.phase) * 0.26, em.y, -3.15);
      em.sprite.material.opacity = Math.sin(((em.y - 0.55) / 4.1) * Math.PI) * 0.82;
    }
    for (const cf of this.candleFlames) {
      const f = 0.92 + Math.sin(this.time * 11.5 + cf.phase) * 0.14;
      cf.mesh.scale.set(0.68 * f, 1.45 * f, 0.68 * f);
      cf.mesh.position.y = cf.baseY + (f - 1) * 0.08;
    }
    for (const bo of this.bokehOrbs) {
      const tw = 0.85 + Math.sin(this.time * 2.4 + bo.phase) * 0.22;
      bo.sprite.scale.set(bo.baseScale * tw, bo.baseScale * tw, 1);
    }

    if (this.feverTimer > 0) this.feverTimer = Math.max(0, this.feverTimer - dt);
    if (this.spotlightTimer > 0) {
      this.spotlightTimer = Math.max(0, this.spotlightTimer - dt);
      this.spotlightMat.opacity = Math.min(0.32, this.spotlightTimer * 0.24);
    } else {
      this.spotlightMat.opacity = 0;
    }

    // 2. Animate Snowglobe physical SHAKE oscillation & swirling snow motes!
    if (this.shakeAnim > 0) {
      this.shakeAnim = Math.max(0, this.shakeAnim - dt * 1.65);
      const amp = this.shakeAnim * this.shakeAnim;
      this.globeGroup.position.x = Math.sin(this.time * 42) * 0.28 * amp;
      this.globeGroup.position.y = Math.abs(Math.cos(this.time * 32)) * 0.16 * amp;
      this.globeGroup.rotation.z = Math.sin(this.time * 36) * 0.085 * amp;
    } else {
      this.globeGroup.position.set(0, 0, 0);
      this.globeGroup.rotation.z *= 0.85;
    }
    this.glassMat.uniforms.uTime.value = this.time;
    this.glassMat.uniforms.uFrostBoost.value = this.shakeAnim;

    // Swirling snow motes inside crystal dome
    const posArr = this.snowMotes.geometry.attributes.position.array;
    const swirlBoost = 1 + this.shakeAnim * 9.5;
    for (let i = 0; i < this.moteData.length; i++) {
      const m = this.moteData[i];
      m.a += dt * (0.28 * swirlBoost);
      m.y -= dt * (this.shakeAnim > 0.2 ? -1.8 : m.vy);
      if (m.y < 0.15) m.y = DANGER_Y - 0.1;
      if (m.y > DANGER_Y) m.y = 0.25;
      posArr[i * 3] = Math.cos(m.a) * m.r;
      posArr[i * 3 + 1] = m.y;
      posArr[i * 3 + 2] = Math.sin(m.a) * m.r * 0.45;
    }
    this.snowMotes.geometry.attributes.position.needsUpdate = true;

    // 3. Animate held preview toy, brass drop claw & Magnetic Real-Time Target Match Highlight!
    this.clawGroup.visible = playing && !this.santaSynthesized && this.dropCooldown <= 0.08;
    if (this.heldMesh) {
      this.heldMesh.rotation.y = Math.sin(this.time * 2.2) * 0.22;
      if (this.heldMesh.userData.spinPart) {
        this.heldMesh.userData.spinPart.rotation.y += dt * 3.4;
      }
    }

    // Ray-check straight down from aimX to find the exact first toy this drop will collide with!
    this.matchedTargetToy = null;
    if (this.clawGroup.visible) {
      const dropR = this.currentTier === -1 ? WILD_STAR_RADIUS : TOY_TIERS[this.currentTier].r;
      let highestHitY = -99;
      let hitToy = null;
      for (const b of this.toys) {
        if (b.merging) continue;
        const dx = Math.abs(this.aimX - b.x);
        const sumR = dropR + b.r;
        if (dx < sumR) {
          const hitY = b.y + Math.sqrt(sumR * sumR - dx * dx);
          if (hitY > highestHitY) {
            highestHitY = hitY;
            hitToy = b;
          }
        }
      }
      if (hitToy && ((this.currentTier === -1 && hitToy.tier < 7) || (hitToy.tier === this.currentTier && hitToy.tier < 7))) {
        this.matchedTargetToy = hitToy;
      }
    }
    if (this.matchedTargetToy) {
      const pulse = 1.04 + Math.sin(this.time * 12) * 0.08;
      this.matchRingMesh.visible = true;
      this.matchRingMesh.position.set(this.matchedTargetToy.x, this.matchedTargetToy.y, 0.32);
      this.matchRingMesh.scale.setScalar(this.matchedTargetToy.r * pulse);
      this.matchRingMat.color.set(this.currentTier === -1 ? '#fff078' : '#72ffc2');
      if (this.guideDotMat) {
        this.guideDotMat.color.set(this.currentTier === -1 ? '#fff482' : '#72ffc2');
        this.guideDotMat.opacity = 0.96;
      }
    } else {
      this.matchRingMesh.visible = false;
      if (this.guideDotMat) {
        this.guideDotMat.color.set(this.currentTier === -1 ? '#fff488' : '#ffeaa2');
        this.guideDotMat.opacity = this.currentTier === -1 ? 0.92 : 0.68;
      }
    }

    // 4. Animate Trophy Gallery Shelf figurines bouncing joyfully (+ Interactive 360° Tap Backflip!)
    for (let i = 0; i < this.trophyMeshes.length; i++) {
      const m = this.trophyMeshes[i];
      if (!m) continue;
      if (m.userData.popT < 1) {
        m.userData.popT = Math.min(1, m.userData.popT + dt * 4.5);
        const overshoot = 1 + Math.sin(m.userData.popT * Math.PI) * 0.42;
        m.scale.setScalar(m.userData.targetScale * m.userData.popT * overshoot);
      } else {
        m.scale.setScalar(m.userData.targetScale);
      }
      let extraY = 0;
      let flipRotX = 0;
      if (m.userData.flipT > 0) {
        m.userData.flipT = Math.max(0, m.userData.flipT - dt * 2.2);
        const u = 1 - m.userData.flipT;
        extraY = Math.sin(u * Math.PI) * 0.58;
        flipRotX = -u * Math.PI * 2;
      }
      const danceSpeed = this.santaSynthesized ? 8.5 : (this.feverTimer > 0 ? 5.6 : 2.6);
      const danceAmp = this.santaSynthesized ? 0.11 : (this.feverTimer > 0 ? 0.065 : 0.03);
      m.position.y = m.userData.baseY + Math.abs(Math.sin(this.time * danceSpeed + i * 0.9)) * danceAmp + extraY;
      m.rotation.x = flipRotX;
      m.rotation.y = Math.sin(this.time * 1.8 + i) * 0.35;
    }

    // 5. Santa King Celebration Orbit (3D Flying Sleigh + Spark Ring!)
    if (this.santaSynthesized) {
      this.santaCelebrateTime += dt;
      this.santaOrbitGroup.rotation.y += dt * 2.3;
      if (this.santaCelebrateTime > 2.35 && !this.santaVictoryTriggered) {
        this.santaVictoryTriggered = true;
        if (this.cb.onSantaVictoryReady) this.cb.onSantaVictoryReady();
      }
    }

    // 6. Sparkle Particles & Golden Trophy Shelf Celebration Arcs
    for (let i = this.magicArcs.length - 1; i >= 0; i--) {
      const a = this.magicArcs[i];
      a.t += dt * 1.9;
      if (a.t >= 1) {
        this.scene.remove(a.sprite);
        this.magicArcs.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - a.t, 2);
      a.sprite.position.lerpVectors(a.start, a.end, ease);
      a.sprite.position.y += Math.sin(a.t * Math.PI) * 1.15;
      a.sprite.position.z += Math.sin(a.t * Math.PI) * 1.10;
      const sc = 0.72 * (1 - a.t * 0.45);
      a.sprite.scale.set(sc, sc, 1);
      a.sprite.material.opacity = 1 - a.t * 0.35;
    }

    for (let i = this.confetti3D.length - 1; i >= 0; i--) {
      const c = this.confetti3D[i];
      c.t += dt;
      if (c.t >= c.ttl) {
        this.globeGroup.remove(c.mesh);
        this.confetti3D.splice(i, 1);
        continue;
      }
      c.vel.y -= 9.5 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.spin.x * dt;
      c.mesh.rotation.y += c.spin.y * dt;
      c.mesh.rotation.z += c.spin.z * dt;
      c.mesh.scale.setScalar(Math.max(0.01, 1 - c.t / c.ttl));
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.t += dt;
      if (p.t >= p.ttl) {
        this.globeGroup.remove(p.sprite);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 7.5 * dt;
      p.sprite.position.addScaledVector(p.vel, dt);
      p.sprite.material.opacity = 1 - p.t / p.ttl;
    }

    // Hit-stop freeze frame for visceral impact punch!
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    if (this.dropCooldown > 0) this.dropCooldown = Math.max(0, this.dropCooldown - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    // 7. Crisp 5-Substep 2.5D/3D Rigid-Sphere Physics + Merge Detection!
    const subSteps = 5;
    const subDt = dt / subSteps;
    const gravity = -19.5;

    for (let step = 0; step < subSteps; step++) {
      // Integrate velocities & boundary collisions
      for (const b of this.toys) {
        if (b.merging) continue;
        b.age += subDt;
        b.vy += gravity * subDt;
        b.vx *= Math.pow(0.86, subDt);
        b.vy *= Math.pow(0.95, subDt);

        b.x += b.vx * subDt;
        b.y += b.vy * subDt;
        b.rotZ += b.angVel * subDt;
        b.angVel *= Math.pow(0.25, subDt);

        // Side curved glass walls
        if (b.x - b.r < -HALF_W) {
          b.x = -HALF_W + b.r;
          b.vx = Math.abs(b.vx) * 0.24;
        } else if (b.x + b.r > HALF_W) {
          b.x = HALF_W - b.r;
          b.vx = -Math.abs(b.vx) * 0.24;
        }

        // Curved snowglobe floor contour!
        const fy = this.floorYAt(b.x);
        if (b.y - b.r < fy) {
          const impact = Math.abs(b.vy);
          b.y = fy + b.r;
          if (b.vy < 0) b.vy = -b.vy * 0.18;
          b.vx *= 0.94;
          b.angVel = -b.vx / Math.max(0.28, b.r);
          if (step === 0 && impact > 2.2 && this.cb.onBounce) {
            this.cb.onBounce(impact, b.tier);
          }
        }
      }

      // Pairwise Toy-Toy Collision & Merge Check!
      const mergesThisStep = [];
      for (let i = 0; i < this.toys.length; i++) {
        const a = this.toys[i];
        if (a.merging) continue;
        for (let j = i + 1; j < this.toys.length; j++) {
          const b = this.toys[j];
          if (b.merging) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minD = a.r + b.r;
          const distSq = dx * dx + dy * dy;

          if (distSq < minD * minD) {
            // Check Wild-Card Magic Star OR Same-Tier Merge!
            const isWildPair = (a.tier === -1 && b.tier >= 0 && b.tier < 7) || (b.tier === -1 && a.tier >= 0 && a.tier < 7);
            const isSameTier = a.tier >= 0 && a.tier === b.tier && a.tier < 7;
            if (isWildPair || isSameTier) {
              a.merging = true;
              b.merging = true;
              mergesThisStep.push({ a, b, isWild: isWildPair });
              continue;
            }

            const dist = Math.sqrt(distSq) || 0.0001;
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minD - dist;
            const totalMass = a.mass + b.mass;
            const wA = b.mass / totalMass;
            const wB = a.mass / totalMass;

            a.x -= nx * overlap * wA * 0.88;
            a.y -= ny * overlap * wA * 0.88;
            b.x += nx * overlap * wB * 0.88;
            b.y += ny * overlap * wB * 0.88;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongN = rvx * nx + rvy * ny;
            if (velAlongN < 0) {
              const e = 0.22;
              const jImp = -(1 + e) * velAlongN / (1 / a.mass + 1 / b.mass);
              a.vx -= (jImp / a.mass) * nx;
              a.vy -= (jImp / a.mass) * ny;
              b.vx += (jImp / b.mass) * nx;
              b.vy += (jImp / b.mass) * ny;

              // Tangential rolling torque!
              const tx = -ny;
              const ty = nx;
              const vt = rvx * tx + rvy * ty;
              a.angVel += (vt * 0.24) / Math.max(0.3, a.r);
              b.angVel -= (vt * 0.24) / Math.max(0.3, b.r);

              if (step === 0 && Math.abs(velAlongN) > 1.8 && this.cb.onBounce) {
                this.cb.onBounce(Math.abs(velAlongN), Math.max(a.tier, b.tier));
              }
            }
          }
        }
      }

      if (mergesThisStep.length > 0) {
        mergesThisStep.forEach((m) => this._executeMerge(m.a, m.b, m.isWild));
        this.toys = this.toys.filter((t) => !t.merging);
      }
    }

    // 8. Sync 3D Toy Meshes + Blinking Eyes + Excited Match Wiggle + Rudolph Real PointLight & Overflow Check!
    let highestSettledTop = 0;
    let foundRudolph = null;
    for (const b of this.toys) {
      b.squash = THREE.MathUtils.lerp(b.squash, 1.0, Math.min(1, dt * 11));
      const invSq = 1 / Math.sqrt(b.squash);
      const isMatched = b === this.matchedTargetToy;
      const matchPulse = isMatched ? (1 + Math.sin(this.time * 16) * 0.045) : 1;
      b.mesh.position.set(b.x, b.y, 0);
      b.mesh.scale.set(b.squash * matchPulse, invSq * matchPulse, b.squash * matchPulse);
      // Weeble-wobble weighted bottom so big hero characters (Snowman/Rudolph/SANTA KING) always right themselves proudly upright!
      if (b.tier === 7) {
        b.rotZ = THREE.MathUtils.lerp(b.rotZ, Math.sin(this.time * 3.2) * 0.08, Math.min(1, dt * 8.5));
        b.angVel *= 0.72;
      } else if (b.tier >= 5) {
        b.rotZ = THREE.MathUtils.clamp(b.rotZ, -0.62, 0.62);
        b.rotZ = THREE.MathUtils.lerp(b.rotZ, Math.sin(this.time * 2.2 + b.id) * 0.08, Math.min(1, dt * 3.8));
      } else if (Math.hypot(b.vx, b.vy) < 0.8 && b.tier >= 3) {
        b.rotZ = THREE.MathUtils.lerp(b.rotZ, Math.sin(this.time * 2.2 + b.id) * 0.08, Math.min(1, dt * 3.0));
      }
      b.mesh.rotation.z = b.rotZ + (isMatched ? Math.sin(this.time * 22) * 0.09 : 0);
      b.mesh.rotation.y = Math.sin(this.time * 1.9 + b.id) * 0.14;

      // Living cute blinking animation on Pop-Mart eyes!
      if (b.mesh.userData.eyeGroup) {
        const blinkCycle = (this.time + b.id * 1.37) % 4.2;
        const blinkY = blinkCycle > 4.06 ? 0.12 : 1.0;
        b.mesh.userData.eyeGroup.scale.y = blinkY;
      }

      if (b.mesh.userData.spinPart) b.mesh.userData.spinPart.rotation.y += dt * 4.2;
      if (b.mesh.userData.crownStar) b.mesh.userData.crownStar.rotation.y += dt * 2.8;
      if (b.mesh.userData.glowNose) {
        b.mesh.userData.glowNose.material.emissiveIntensity = 1.45 + Math.sin(this.time * 6.5) * 0.55;
        foundRudolph = b;
      }

      if (b.age > 1.15 && b.y + b.r > highestSettledTop) {
        highestSettledTop = b.y + b.r;
      }
    }
    if (foundRudolph) {
      this.rudolphLight.position.set(foundRudolph.x, foundRudolph.y, 1.35);
      this.rudolphLight.intensity = 1.85 + Math.sin(this.time * 6.5) * 0.55;
    } else {
      this.rudolphLight.intensity = 0;
    }

    // Rim warning bulbs glow crimson when high, or dazzling aurora rainbow during CHRISTMAS MAGIC FEVER!
    const inDanger = playing && !this.santaSynthesized && highestSettledTop > DANGER_Y;
    if (inDanger) {
      this.dangerTimer += dt;
      if (this.dangerTimer > 2.3 && this.cb.onOverflow) {
        this.cb.onOverflow();
      }
    } else {
      this.dangerTimer = Math.max(0, this.dangerTimer - dt * 1.8);
    }

    const pulseRed = inDanger && Math.sin(this.time * 16) > 0;
    for (const cb of this.collarBulbs) {
      if (pulseRed) {
        cb.mat.color.setRGB(2.2, 0.25, 0.22);
      } else if (this.feverTimer > 0 || this.santaSynthesized) {
        const hue = (this.time * 0.9 + cb.idx / 14) % 1;
        cb.mat.color.setHSL(hue, 0.92, 0.64).multiplyScalar(1.9);
      } else {
        const tw = 1.35 + Math.sin(this.time * 3.2 + cb.idx * 0.7) * 0.35;
        cb.mat.color.setRGB(1.0 * tw, 0.86 * tw, 0.45 * tw);
      }
    }
  }
}
