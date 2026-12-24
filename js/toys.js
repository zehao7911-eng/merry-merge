import * as THREE from '../vendor/three.module.min.js';

export const TOY_TIERS = [
  { id: 0, key: 'bell',        name: 'Jingle Bell',   r: 0.34, color: '#f4c85b', quip: 'Dingle-jingle!' },
  { id: 1, key: 'gingerbread', name: 'Gingerbread',   r: 0.44, color: '#d88240', quip: 'Fresh from the oven!' },
  { id: 2, key: 'peppermint',  name: 'Peppermint',    r: 0.55, color: '#eb4454', quip: 'Minty fresh pop!' },
  { id: 3, key: 'gift',        name: 'Mystery Gift',  r: 0.67, color: '#299e68', quip: 'Peek-a-boo box!' },
  { id: 4, key: 'penguin',     name: 'Cozy Penguin',  r: 0.81, color: '#4c7fb8', quip: 'Squeak-honk!!' },
  { id: 5, key: 'snowman',     name: 'Jolly Snowman', r: 0.96, color: '#b8dcff', quip: 'Frosty chuckle!' },
  { id: 6, key: 'rudolph',     name: 'Rudolph',       r: 1.13, color: '#c46c3e', quip: 'Shiny ruby nose!' },
  { id: 7, key: 'santa',       name: 'SANTA KING',    r: 1.34, color: '#e62a3a', quip: 'HO HO HO!! JACKPOT!!' },
];

export const WILD_STAR_RADIUS = 0.42;

export class ToyFactory {
  constructor(textures) {
    this.t = textures;
    this.mats = {
      brass: new THREE.MeshPhysicalMaterial({
        map: textures.brass,
        color: '#ffe08a',
        roughness: 0.18,
        metalness: 0.90,
        clearcoat: 0.5,
      }),
      crimsonVinyl: new THREE.MeshPhysicalMaterial({
        color: '#d41b2e',
        roughness: 0.24,
        metalness: 0.06,
        clearcoat: 0.72,
        clearcoatRoughness: 0.16,
      }),
      velvetRed: new THREE.MeshStandardMaterial({
        color: '#b81424',
        roughness: 0.74,
        metalness: 0.04,
      }),
      emeraldVinyl: new THREE.MeshPhysicalMaterial({
        color: '#177549',
        roughness: 0.26,
        clearcoat: 0.6,
      }),
      giftTartan: new THREE.MeshPhysicalMaterial({
        map: textures.giftTartan,
        roughness: 0.34,
        metalness: 0.10,
        clearcoat: 0.35,
      }),
      gingerbread: new THREE.MeshStandardMaterial({
        map: textures.gingerbread.map,
        bumpMap: textures.gingerbread.bumpMap,
        bumpScale: 0.025,
        roughness: 0.72,
      }),
      icing: new THREE.MeshPhysicalMaterial({
        color: '#fffaf0',
        roughness: 0.26,
        clearcoat: 0.55,
      }),
      peppermint: new THREE.MeshPhysicalMaterial({
        map: textures.peppermint,
        roughness: 0.12,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      }),
      wrapper: new THREE.MeshPhysicalMaterial({
        color: '#fff4f6',
        roughness: 0.14,
        transmission: 0.35,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
      }),
      penguinSlate: new THREE.MeshPhysicalMaterial({
        color: '#253958',
        roughness: 0.24,
        clearcoat: 0.75,
        clearcoatRoughness: 0.18,
      }),
      cream: new THREE.MeshPhysicalMaterial({
        color: '#fff7ea',
        roughness: 0.32,
        clearcoat: 0.45,
      }),
      beakOrange: new THREE.MeshPhysicalMaterial({
        color: '#ff8a1e',
        roughness: 0.22,
        clearcoat: 0.75,
      }),
      scarfKnit: new THREE.MeshStandardMaterial({
        map: textures.scarfKnit,
        roughness: 0.82,
      }),
      flockedSnow: new THREE.MeshStandardMaterial({
        map: textures.flockedSnow.map,
        bumpMap: textures.flockedSnow.bumpMap,
        bumpScale: 0.02,
        color: '#f4f8ff',
        roughness: 0.68,
      }),
      topHat: new THREE.MeshStandardMaterial({
        color: '#1b1c24',
        roughness: 0.76,
        metalness: 0.06,
      }),
      twig: new THREE.MeshStandardMaterial({
        color: '#4e2c18',
        roughness: 0.84,
      }),
      reindeerFur: new THREE.MeshStandardMaterial({
        color: '#9b5830',
        roughness: 0.68,
      }),
      reindeerMuzzle: new THREE.MeshStandardMaterial({
        color: '#e8c49e',
        roughness: 0.62,
      }),
      antler: new THREE.MeshStandardMaterial({
        color: '#63371e',
        roughness: 0.58,
      }),
      rubyGlow: new THREE.MeshStandardMaterial({
        color: '#ff2233',
        emissive: '#ff1828',
        emissiveIntensity: 1.65,
        roughness: 0.12,
      }),
      santaSkin: new THREE.MeshPhysicalMaterial({
        color: '#ffcca8',
        roughness: 0.36,
        clearcoat: 0.32,
      }),
      plushWhite: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.82,
      }),
      eyeBlack: new THREE.MeshPhysicalMaterial({
        color: '#121014',
        roughness: 0.06,
        clearcoat: 1.0,
      }),
      eyeGlint: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      blush: new THREE.MeshStandardMaterial({
        color: '#ff7d8a',
        roughness: 0.52,
        transparent: true,
        opacity: 0.82,
      }),
      fairyGold: new THREE.MeshBasicMaterial({
        color: new THREE.Color('#ffe078').multiplyScalar(1.9),
      }),
      slotDark: new THREE.MeshStandardMaterial({
        color: '#2b1806',
        roughness: 0.9,
      }),
      wildStar: new THREE.MeshPhysicalMaterial({
        color: '#ffe57e',
        emissive: '#ffae24',
        emissiveIntensity: 1.15,
        roughness: 0.14,
        metalness: 0.75,
        clearcoat: 1.0,
      }),
      wildShell: new THREE.MeshPhysicalMaterial({
        color: '#fff6d6',
        roughness: 0.08,
        transparent: true,
        opacity: 0.34,
        clearcoat: 1.0,
      }),
    };
  }

  _addKawaiiEyes(parent, radius, eyeY, eyeSpread, eyeZ, eyeScale = 1, addBlush = true) {
    const er = radius * 0.135 * eyeScale;
    const eyeGeo = new THREE.SphereGeometry(er, 14, 12);
    const glintGeo = new THREE.SphereGeometry(er * 0.36, 8, 8);
    const blushGeo = new THREE.SphereGeometry(er * 1.15, 12, 10);
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(0, eyeY, eyeZ);

    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(eyeGeo, this.mats.eyeBlack);
      eye.position.set(s * eyeSpread, 0, 0);
      eye.scale.set(1, 1.08, 0.72);
      eyeGroup.add(eye);

      const glint = new THREE.Mesh(glintGeo, this.mats.eyeGlint);
      glint.position.set(s * eyeSpread + er * 0.28, er * 0.32, er * 0.62);
      eyeGroup.add(glint);

      if (addBlush) {
        const bl = new THREE.Mesh(blushGeo, this.mats.blush);
        bl.position.set(s * (eyeSpread + er * 1.18), eyeY - er * 0.82, eyeZ - er * 0.32);
        bl.scale.set(1.15, 0.62, 0.42);
        parent.add(bl);
      }
    });
    parent.add(eyeGroup);
    parent.userData.eyeGroup = eyeGroup;
  }

  _createBow(mat, s = 1) {
    const g = new THREE.Group();
    const earGeo = new THREE.TorusGeometry(0.14 * s, 0.048 * s, 10, 20);
    [-1, 1].forEach((dir) => {
      const ear = new THREE.Mesh(earGeo, mat);
      ear.scale.set(1.25, 0.8, 0.56);
      ear.position.set(dir * 0.13 * s, 0.03 * s, 0);
      ear.rotation.z = dir * -0.22;
      g.add(ear);
    });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.068 * s, 10, 10), mat);
    g.add(knot);
    return g;
  }

  createToyMesh(tier) {
    const root = new THREE.Group();
    if (tier === -1) {
      return this._buildWildStar(root);
    }
    const r = TOY_TIERS[tier].r;
    switch (tier) {
      case 0: this._buildBell(root, r); break;
      case 1: this._buildGingerbread(root, r); break;
      case 2: this._buildPeppermint(root, r); break;
      case 3: this._buildGift(root, r); break;
      case 4: this._buildPenguin(root, r); break;
      case 5: this._buildSnowman(root, r); break;
      case 6: this._buildRudolph(root, r); break;
      case 7: this._buildSantaKing(root, r); break;
      default: this._buildBell(root, r); break;
    }
    root.traverse((o) => {
      if (o.isMesh && !o.userData.noShadow) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return root;
  }

  _buildWildStar(root) {
    const r = WILD_STAR_RADIUS;
    // Translucent crystal bubble shell
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 3), this.mats.wildShell);
    shell.userData.noShadow = true;
    root.add(shell);

    // Sculpted 3D Golden Star inside!
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const rad = i % 2 === 0 ? r * 0.72 : r * 0.34;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) starShape.moveTo(x, y); else starShape.lineTo(x, y);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: r * 0.24,
      bevelEnabled: true,
      bevelThickness: r * 0.08,
      bevelSize: r * 0.06,
      bevelSegments: 3,
    });
    starGeo.center();
    const starMesh = new THREE.Mesh(starGeo, this.mats.wildStar);
    root.add(starMesh);
    root.userData.spinPart = starMesh;
    return root;
  }

  // TIER 0: Golden Jingle Bell
  _buildBell(root, r) {
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(r * 0.94, 24, 18), this.mats.brass);
    root.add(sphere);

    // Classic equatorial brass seam ridge
    const ridge = new THREE.Mesh(new THREE.TorusGeometry(r * 0.95, r * 0.075, 10, 28), this.mats.brass);
    ridge.rotation.x = Math.PI / 2;
    root.add(ridge);

    // Iconic jingle bell cross-slot & acoustic holes on front face
    const slot = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.075, r * 0.62, 6, 10), this.mats.slotDark);
    slot.position.set(0, -r * 0.22, r * 0.82);
    slot.rotation.z = Math.PI / 2;
    root.add(slot);

    [-1, 1].forEach((s) => {
      const hole = new THREE.Mesh(new THREE.SphereGeometry(r * 0.145, 10, 10), this.mats.slotDark);
      hole.position.set(s * r * 0.34, -r * 0.22, r * 0.80);
      hole.scale.z = 0.5;
      root.add(hole);
    });

    // Cute kawaii eyes on upper golden dome so ALL 8 collectible figurines share adorable Pop-Mart charm!
    this._addKawaiiEyes(root, r, r * 0.28, r * 0.28, r * 0.78, 0.96, true);

    // Brass hanging ring & festive red bow crown
    const loop = new THREE.Mesh(new THREE.TorusGeometry(r * 0.22, r * 0.065, 8, 16), this.mats.brass);
    loop.position.y = r * 0.92;
    root.add(loop);

    const bow = this._createBow(this.mats.crimsonVinyl, r * 2.0);
    bow.position.set(0, r * 0.82, r * 0.18);
    root.add(bow);
  }

  // TIER 1: Iced Gingerbread Chibi
  _buildGingerbread(root, r) {
    const body = new THREE.Mesh(new THREE.SphereGeometry(r * 0.96, 24, 20), this.mats.gingerbread);
    body.scale.set(1.0, 0.98, 0.82);
    root.add(body);

    // Scalloped royal-icing rim dots framing the face!
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.11, 10, 8), this.mats.icing);
      dot.position.set(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.80, r * 0.32);
      root.add(dot);
    }

    // Glossy kawaii eyes & rosy cheeks
    this._addKawaiiEyes(root, r, r * 0.14, r * 0.28, r * 0.72, 1.05, true);

    // Piped white icing smile!
    const smile = new THREE.Mesh(new THREE.TorusGeometry(r * 0.20, r * 0.048, 8, 16, Math.PI), this.mats.icing);
    smile.rotation.z = Math.PI;
    smile.position.set(0, -r * 0.06, r * 0.75);
    root.add(smile);

    // Adorable emerald icing bowtie at chin
    const bow = this._createBow(this.mats.emeraldVinyl, r * 1.45);
    bow.position.set(0, -r * 0.56, r * 0.62);
    root.add(bow);
  }

  // TIER 2: Hand-Pulled Peppermint Candy Orb
  _buildPeppermint(root, r) {
    const candy = new THREE.Mesh(new THREE.SphereGeometry(r * 0.95, 28, 22), this.mats.peppermint);
    candy.rotation.z = 0.32;
    root.add(candy);

    // Translucent cellophane twisted wrapper flares on left & right!
    [-1, 1].forEach((s) => {
      const flare = new THREE.Mesh(new THREE.ConeGeometry(r * 0.42, r * 0.52, 8, 1, true), this.mats.wrapper);
      flare.position.set(s * r * 1.05, 0, 0);
      flare.rotation.z = s * Math.PI / 2;
      flare.userData.noShadow = true;
      root.add(flare);

      const tie = new THREE.Mesh(new THREE.TorusGeometry(r * 0.14, r * 0.04, 8, 14), this.mats.brass);
      tie.position.set(s * r * 0.90, 0, 0);
      tie.rotation.y = Math.PI / 2;
      root.add(tie);
    });

    // Cute sparkling vinyl eyes right on the front!
    this._addKawaiiEyes(root, r, r * 0.08, r * 0.26, r * 0.86, 0.92, true);
  }

  // TIER 3: Velvet Tartan Mystery Gift Box (Rounded Beveled Cushion + Peeking Eyes!)
  _buildGift(root, r) {
    // Plush rounded cushion-gift body (smooth extruded rounded-rect bevel instead of sharp 90° edges!)
    const s = r * 1.42;
    const hw = s * 0.48;
    const hh = s * 0.42;
    const rad = s * 0.12;
    const shape = new THREE.Shape();
    shape.moveTo(-hw + rad, -hh);
    shape.lineTo(hw - rad, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + rad);
    shape.lineTo(hw, hh - rad);
    shape.quadraticCurveTo(hw, hh, hw - rad, hh);
    shape.lineTo(-hw + rad, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - rad);
    shape.lineTo(-hw, -hh + rad);
    shape.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);

    const bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth: s * 0.72,
      bevelEnabled: true,
      bevelThickness: s * 0.08,
      bevelSize: s * 0.06,
      bevelSegments: 3,
    });
    bodyGeo.center();
    const base = new THREE.Mesh(bodyGeo, this.mats.giftTartan);
    base.position.y = -r * 0.08;
    root.add(base);

    // Beveled overhang lid slightly lifted so cute eyes peek out!
    const lid = new THREE.Mesh(new THREE.BoxGeometry(s * 1.08, s * 0.23, s * 0.94), this.mats.giftTartan);
    lid.position.set(0, r * 0.54, 0);
    lid.rotation.z = -0.06;
    root.add(lid);

    // Satin crimson cross-ribbons with subtle golden edge piping
    const ribV = new THREE.Mesh(new THREE.BoxGeometry(s * 0.22, s * 0.92, s * 0.94), this.mats.crimsonVinyl);
    ribV.position.y = -r * 0.08;
    root.add(ribV);

    const ribH = new THREE.Mesh(new THREE.BoxGeometry(s * 1.06, s * 0.20, s * 0.94), this.mats.crimsonVinyl);
    ribH.position.y = -r * 0.06;
    root.add(ribH);

    // Voluminous Champagne-Gold Satin Bow on top!
    const bow1 = this._createBow(this.mats.brass, r * 1.80);
    bow1.position.set(0, r * 0.78, 0);
    root.add(bow1);
    const bow2 = this._createBow(this.mats.brass, r * 1.38);
    bow2.position.set(0, r * 0.78, 0);
    bow2.rotation.y = Math.PI / 2;
    root.add(bow2);

    // Adorable peeking glossy eyes right below the lid!
    this._addKawaiiEyes(root, r, r * 0.25, r * 0.26, s * 0.48, 0.94, true);
  }

  // TIER 4: Chubby Cozy Scarf Penguin
  _buildPenguin(root, r) {
    // Plump glossy slate body orb
    const body = new THREE.Mesh(new THREE.SphereGeometry(r * 0.95, 28, 22), this.mats.penguinSlate);
    body.scale.set(0.98, 1.0, 0.92);
    root.add(body);

    // Sculpted creamy white penguin tummy + heart-shaped cheek mask
    const belly = new THREE.Mesh(new THREE.SphereGeometry(r * 0.78, 22, 18), this.mats.cream);
    belly.position.set(0, -r * 0.14, r * 0.26);
    belly.scale.set(0.92, 0.92, 0.72);
    root.add(belly);

    // Stubby cute flippers on left & right
    [-1, 1].forEach((s) => {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(r * 0.34, 14, 12), this.mats.penguinSlate);
      wing.scale.set(0.45, 1.15, 0.65);
      wing.position.set(s * r * 0.88, -r * 0.06, r * 0.08);
      wing.rotation.z = s * -0.42;
      root.add(wing);
    });

    // Chunky knit red-cream striped scarf wrapping around chin + fluttering tail!
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(r * 0.74, r * 0.16, 12, 28), this.mats.scarfKnit);
    scarf.rotation.x = Math.PI / 2 + 0.12;
    scarf.position.set(0, -r * 0.22, r * 0.06);
    root.add(scarf);

    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(r * 0.28, r * 0.52, r * 0.14), this.mats.scarfKnit);
    scarfTail.position.set(r * 0.44, -r * 0.48, r * 0.64);
    scarfTail.rotation.z = 0.28;
    root.add(scarfTail);

    // Bright orange sculpted beak + rosy cheeks + huge Pop-Mart eyes!
    const beak = new THREE.Mesh(new THREE.ConeGeometry(r * 0.17, r * 0.32, 12), this.mats.beakOrange);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, r * 0.10, r * 0.94);
    root.add(beak);

    this._addKawaiiEyes(root, r, r * 0.26, r * 0.32, r * 0.78, 1.05, true);

    // Cozy crimson knit Santa beanie with fuzzy white pom-pom!
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(r * 0.56, r * 0.13, 10, 22), this.mats.plushWhite);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, r * 0.74, 0);
    root.add(cuff);

    const hat = new THREE.Mesh(new THREE.ConeGeometry(r * 0.56, r * 0.72, 18), this.mats.velvetRed);
    hat.position.set(r * 0.08, r * 1.06, 0);
    hat.rotation.z = -0.24;
    root.add(hat);

    const pom = new THREE.Mesh(new THREE.SphereGeometry(r * 0.18, 12, 10), this.mats.plushWhite);
    pom.position.set(r * 0.28, r * 1.38, 0);
    root.add(pom);
  }

  // TIER 5: Dapper Top-Hat Jolly Snowman
  _buildSnowman(root, r) {
    // Flocked sparkling crystal snow orb
    const body = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.94, 4), this.mats.flockedSnow);
    root.add(body);

    // Cozy chunky knitted scarf hugging the lower face + fluttering side tail!
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(r * 0.87, r * 0.14, 12, 30), this.mats.scarfKnit);
    scarf.rotation.x = Math.PI / 2 + 0.10;
    scarf.position.set(0, -r * 0.34, r * 0.04);
    root.add(scarf);

    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(r * 0.28, r * 0.48, r * 0.14), this.mats.scarfKnit);
    scarfTail.position.set(-r * 0.56, -r * 0.56, r * 0.62);
    scarfTail.rotation.z = -0.26;
    root.add(scarfTail);

    // Protruding tapered 3D carrot nose!
    const carrot = new THREE.Mesh(new THREE.ConeGeometry(r * 0.13, r * 0.54, 14), this.mats.beakOrange);
    carrot.rotation.x = Math.PI / 2 + 0.08;
    carrot.position.set(0, r * 0.04, r * 1.02);
    root.add(carrot);

    // Glossy coal eyes & rosy blush + 5-dot coal smile!
    this._addKawaiiEyes(root, r, r * 0.26, r * 0.30, r * 0.80, 0.96, true);
    for (let i = -2; i <= 2; i++) {
      const coal = new THREE.Mesh(new THREE.SphereGeometry(r * 0.055, 8, 8), this.mats.eyeBlack);
      coal.position.set(i * r * 0.13, -r * 0.16 + Math.abs(i) * r * 0.035, r * 0.87 - Math.abs(i) * r * 0.04);
      root.add(coal);
    }

    // Cheeky twig arms sticking out sides!
    [-1, 1].forEach((s) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.035, r * 0.05, r * 0.52, 6), this.mats.twig);
      arm.position.set(s * r * 0.96, -r * 0.02, 0);
      arm.rotation.z = s * -1.05;
      root.add(arm);
    });

    // Jaunty tilted velvet Top Hat with crimson satin ribbon & holly berry!
    const hatGroup = new THREE.Group();
    hatGroup.position.set(-r * 0.10, r * 0.82, 0);
    hatGroup.rotation.z = 0.16;

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.64, r * 0.66, r * 0.10, 24), this.mats.topHat);
    hatGroup.add(brim);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.44, r * 0.40, r * 0.58, 22), this.mats.topHat);
    crown.position.y = r * 0.32;
    hatGroup.add(crown);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.42, r * 0.415, r * 0.14, 22), this.mats.crimsonVinyl);
    band.position.y = r * 0.14;
    hatGroup.add(band);

    const berry = new THREE.Mesh(new THREE.SphereGeometry(r * 0.085, 10, 8), this.mats.fairyGold);
    berry.position.set(r * 0.36, r * 0.18, r * 0.24);
    hatGroup.add(berry);

    root.add(hatGroup);
  }

  // TIER 6: Rudolph the Glowing Red-Nosed Reindeer!
  _buildRudolph(root, r) {
    // Plump warm chestnut reindeer vinyl head/orb
    const head = new THREE.Mesh(new THREE.SphereGeometry(r * 0.93, 28, 22), this.mats.reindeerFur);
    head.scale.set(1.0, 0.96, 0.94);
    root.add(head);

    // Cream snout muzzle patch
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(r * 0.46, 20, 16), this.mats.reindeerMuzzle);
    muzzle.position.set(0, -r * 0.12, r * 0.68);
    muzzle.scale.set(1.18, 0.82, 0.72);
    root.add(muzzle);

    // ICONIC PULSING LUMINOUS RUBY-RED NOSE!
    const nose = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 18, 14), this.mats.rubyGlow);
    nose.position.set(0, -r * 0.02, r * 1.02);
    root.add(nose);
    root.userData.glowNose = nose;

    // Expressive glossy eyes & rosy cheeks
    this._addKawaiiEyes(root, r, r * 0.26, r * 0.34, r * 0.76, 1.05, true);

    // Floppy velvet reindeer ears + sculptural branching 3D antlers with tiny glowing fairy lights!
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(r * 0.28, 12, 10), this.mats.reindeerFur);
      ear.scale.set(1.35, 0.62, 0.45);
      ear.position.set(s * r * 0.88, r * 0.34, -r * 0.04);
      ear.rotation.z = s * 0.28;
      root.add(ear);

      const antGroup = new THREE.Group();
      antGroup.position.set(s * r * 0.38, r * 0.82, 0);
      antGroup.rotation.z = s * -0.28;

      const mainStem = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.065, r * 0.56, 6, 10), this.mats.antler);
      mainStem.position.y = r * 0.28;
      antGroup.add(mainStem);

      const tine1 = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.05, r * 0.28, 6, 8), this.mats.antler);
      tine1.position.set(s * r * 0.16, r * 0.36, 0);
      tine1.rotation.z = s * -0.78;
      antGroup.add(tine1);

      const tine2 = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.048, r * 0.24, 6, 8), this.mats.antler);
      tine2.position.set(s * -r * 0.12, r * 0.48, 0);
      tine2.rotation.z = s * 0.65;
      antGroup.add(tine2);

      // Tiny glowing golden fairy light bulb hanging from antler!
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(r * 0.08, 10, 8), this.mats.fairyGold);
      bulb.position.set(s * r * 0.26, r * 0.44, r * 0.06);
      antGroup.add(bulb);

      root.add(antGroup);
    });

    // Festive emerald collar with brass jingle bell at bottom!
    const collar = new THREE.Mesh(new THREE.TorusGeometry(r * 0.68, r * 0.11, 10, 26), this.mats.emeraldVinyl);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -r * 0.58;
    root.add(collar);

    const bell = new THREE.Mesh(new THREE.SphereGeometry(r * 0.18, 12, 10), this.mats.brass);
    bell.position.set(0, -r * 0.68, r * 0.68);
    root.add(bell);
  }

  // TIER 7: GRAND SANTA KING (THE JACKPOT!!)
  _buildSantaKing(root, r) {
    // Plump rosy chibi Santa face/orb
    const head = new THREE.Mesh(new THREE.SphereGeometry(r * 0.92, 30, 24), this.mats.santaSkin);
    root.add(head);

    // Sculpted layered plush white beard (7 overlapping cloud puffs around lower half!)
    const beardCoords = [
      [0, -r * 0.54, r * 0.68, 0.38],
      [-r * 0.36, -r * 0.42, r * 0.62, 0.32],
      [r * 0.36, -r * 0.42, r * 0.62, 0.32],
      [-r * 0.64, -r * 0.18, r * 0.50, 0.28],
      [r * 0.64, -r * 0.18, r * 0.50, 0.28],
      [-r * 0.20, -r * 0.72, r * 0.52, 0.30],
      [r * 0.20, -r * 0.72, r * 0.52, 0.30],
    ];
    beardCoords.forEach(([x, y, z, rad]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r * rad, 14, 12), this.mats.plushWhite);
      puff.position.set(x, y, z);
      root.add(puff);
    });

    // Plush twirled handlebar mustache!
    [-1, 1].forEach((s) => {
      const stache = new THREE.Mesh(new THREE.SphereGeometry(r * 0.24, 14, 12), this.mats.plushWhite);
      stache.scale.set(1.42, 0.72, 0.72);
      stache.position.set(s * r * 0.26, -r * 0.14, r * 0.88);
      stache.rotation.z = s * -0.18;
      root.add(stache);
    });

    // Cute rosy berry nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(r * 0.15, 14, 12), this.mats.blush);
    nose.position.set(0, r * 0.02, r * 0.96);
    root.add(nose);

    // Glossy jolly eyes + golden half-moon spectacles + bushy white eyebrows!
    this._addKawaiiEyes(root, r, r * 0.20, r * 0.28, r * 0.80, 0.94, true);
    [-1, 1].forEach((s) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.16, r * 0.024, 8, 18), this.mats.brass);
      rim.position.set(s * r * 0.28, r * 0.20, r * 0.88);
      root.add(rim);

      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.055, r * 0.18, 6, 8), this.mats.plushWhite);
      brow.rotation.z = Math.PI / 2 + s * -0.15;
      brow.position.set(s * r * 0.28, r * 0.42, r * 0.82);
      root.add(brow);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(r * 0.22, r * 0.03, r * 0.03), this.mats.brass);
    bridge.position.set(0, r * 0.22, r * 0.90);
    root.add(bridge);

    // Lush Crimson Velvet Santa Hat + Thick Plush Trim + Dangling Pom-Pom!
    const trim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.74, r * 0.17, 12, 26), this.mats.plushWhite);
    trim.rotation.x = Math.PI / 2 - 0.12;
    trim.position.set(0, r * 0.64, 0.02);
    root.add(trim);

    const hatCone = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, r * 0.96, 22), this.mats.velvetRed);
    hatCone.position.set(r * 0.16, r * 1.06, -r * 0.04);
    hatCone.rotation.z = -0.34;
    root.add(hatCone);

    const pom = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 14, 12), this.mats.plushWhite);
    pom.position.set(r * 0.48, r * 1.44, -r * 0.02);
    root.add(pom);

    // Gleaming Royal Golden Star Crown right at the front of Santa's hat!
    const crownStar = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.18, 0), this.mats.wildStar);
    crownStar.position.set(0, r * 0.92, r * 0.62);
    root.add(crownStar);
    root.userData.crownStar = crownStar;
  }

  // Sculpted 3D Miniature Crimson-Gold Flying Sleigh for the Grand SANTA KING Victory Orbit!
  createMiniSleigh() {
    const g = new THREE.Group();
    // Curved crimson sleigh hull
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.36), this.mats.crimsonVinyl);
    hull.position.y = 0.16;
    g.add(hull);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.38), this.mats.crimsonVinyl);
    back.position.set(-0.28, 0.30, 0);
    back.rotation.z = 0.24;
    g.add(back);
    // Gleaming curved golden runners
    [-0.18, 0.18].forEach((rz) => {
      const runner = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.04), this.mats.brass);
      runner.position.set(0.04, 0.02, rz);
      g.add(runner);
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 12, Math.PI), this.mats.brass);
      curl.position.set(0.42, 0.10, rz);
      curl.rotation.z = -Math.PI / 2;
      g.add(curl);
    });
    // Tiny gift sack piled in sleigh
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), this.mats.emeraldVinyl);
    sack.position.set(-0.08, 0.34, 0);
    g.add(sack);
    const goldGift = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), this.mats.wildStar);
    goldGift.position.set(0.12, 0.32, 0.04);
    goldGift.rotation.y = 0.4;
    g.add(goldGift);
    return g;
  }
}
