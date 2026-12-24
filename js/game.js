import * as THREE from '../vendor/three.module.min.js';
import { createMerryTextures } from './textures.js';
import { MerryAudio } from './audio.js';
import { MerryPostFX } from './postfx.js';
import { SnowglobeWorld, HALF_W } from './snowglobe.js';
import { TOY_TIERS } from './toys.js';

const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth <= 520;
const MAX_DPR = IS_MOBILE ? 1.35 : 1.75;
const RUN_DURATION = 60;

// DOM Refs
const stageEl = document.getElementById('portrait-stage');
const canvas = document.getElementById('game-canvas');
const fxCanvas = document.getElementById('fx-canvas');
const fxCtx = fxCanvas.getContext('2d');

const nextPill = document.getElementById('next-pill');
const nextDot = document.getElementById('next-dot');
const nextName = document.getElementById('next-name');
const hudShelf = document.getElementById('hud-shelf');
const hudFever = document.getElementById('hud-fever');
const hudTimer = document.getElementById('hud-timer');
const timerVal = document.getElementById('timer-val');
const timerBar = document.getElementById('timer-bar');
const btnSound = document.getElementById('btn-sound');
const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');

const bannerLayer = document.getElementById('banner-layer');
const dropHint = document.getElementById('drop-hint');
const btnShake = document.getElementById('btn-shake');
const shakeFill = document.getElementById('shake-fill');
const shakeLabel = document.getElementById('shake-label');

const revealPanel = document.getElementById('reveal-panel');
const revealKicker = document.getElementById('reveal-kicker');
const revealHeadline = document.getElementById('reveal-headline');
const revealBadge = document.getElementById('reveal-badge');
const revealQuip = document.getElementById('reveal-quip');
const statToys = document.getElementById('stat-toys');
const statChain = document.getElementById('stat-chain');
const statTop = document.getElementById('stat-top');
const btnReplay = document.getElementById('btn-replay');

// ---- THREE.JS RENDERER & COZY PARLOR SCENE ----
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !IS_MOBILE,
  powerPreference: 'high-performance',
  alpha: false,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#1b1115');
scene.fog = new THREE.FogExp2('#1b1115', 0.022);

const camera = new THREE.PerspectiveCamera(52, 9 / 16, 0.2, 60);
camera.position.set(0, 3.15, 15.2);
camera.lookAt(0, 2.75, 0);

const textures = createMerryTextures(renderer);
scene.environment = textures.envMap;

const audio = new MerryAudio();

// ---- 2D PROJECTED MERGE CALLOUTS & SHOCKWAVE RINGS ----
const popups = [];
const rings = [];
const projVec = new THREE.Vector3();

function project3D(x, y, z = 0.2) {
  projVec.set(x, y, z).project(camera);
  return {
    x: (projVec.x * 0.5 + 0.5) * stageW,
    y: (-projVec.y * 0.5 + 0.5) * stageH,
  };
}

function spawnPopup(worldX, worldY, text, color = '#ffe896', big = false, worldZ = 0.4) {
  const pt = project3D(worldX, worldY, worldZ);
  rings.push({ x: pt.x, y: pt.y, r: big ? 14 : 8, maxR: big ? 84 : 46, life: 1, color });
  if (!text) return;

  const padX = Math.min(108, stageW * 0.29);
  const px = Math.max(padX, Math.min(stageW - padX, pt.x));
  let py = Math.max(96, Math.min(stageH - 110, pt.y - 12));
  for (const prev of popups) {
    if (Math.abs(prev.y - py) < 24 && Math.abs(prev.x - px) < 120) {
      py = Math.max(88, py - 26);
    }
  }
  if (popups.length >= 4) popups.shift();
  popups.push({ x: px, y: py, text, color, life: 1, big });
}

function showBanner(text, isSanta = false) {
  bannerLayer.innerHTML = '';
  const el = document.createElement('div');
  el.className = isSanta ? 'milestone-banner santa' : 'milestone-banner';
  el.textContent = text;
  bannerLayer.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.remove(); }, 1900);
}

// ---- GAME STATE (Instant Open-and-Play!) ----
const state = {
  phase: 'playing', // 'playing' | 'reveal'
  hasStarted: false, // Countdown starts on first drop!
  timeLeft: RUN_DURATION,
  goldFlash: 0,
  frostFlash: 0,
  camKick: 0,
  revealAngle: 0,
};

const world = new SnowglobeWorld(scene, textures, {
  onDrop(tier) {
    audio.playDrop(tier < 0 ? 0 : tier);
  },
  onBounce(speed, tier) {
    audio.playToyBounce(speed, tier < 0 ? 0 : tier);
  },
  onQueueUpdate(curTier) {
    if (curTier === -1) {
      showBanner('★ MAGIC STAR! DROP TO EVOLVE ANY TOY! ★');
    }
    updateHud();
  },
  onMerge(info) {
    const tDef = TOY_TIERS[info.tier];
    audio.playMerge(info.tier, info.combo, info.isNew);
    if (info.isWild) audio.playWildStarFuse();

    state.goldFlash = info.santaBorn ? 1.0 : (info.combo >= 2 || info.isNew ? 0.65 : 0.30);
    state.camKick = info.santaBorn ? 0.35 : (info.combo >= 2 ? 0.16 : 0.07);

    const tag = info.santaBorn
      ? '★ SANTA KING!! ★'
      : info.combo >= 2
        ? `${info.combo}x ${tDef.name.toUpperCase()}!`
        : info.isWild
          ? `★ ${tDef.name.toUpperCase()}! ★`
          : `${tDef.name}!`;
    spawnPopup(info.x, info.y + 0.35, tag, info.santaBorn ? '#fff29c' : tDef.color, info.tier >= 5 || info.combo >= 2);

    if (info.santaBorn) {
      showBanner('★ HO HO HO! SANTA KING BORN! ★', true);
    } else if (info.feverTriggered) {
      audio.playFeverStart();
      showBanner('✨ CHRISTMAS FEVER! FAST DROPS & 2x SHAKE! ✨', true);
    } else if (info.isNew) {
      showBanner(`★ NEW SHELF TOY: ${tDef.name.toUpperCase()}! ★`);
    } else if (info.combo >= 3) {
      showBanner(`★ ${info.combo}x MEGA CHAIN! WILD STAR NEXT! ★`);
    }
    updateHud();
  },
  onShake() {
    audio.playShakeGlobe();
    state.frostFlash = 0.92;
    state.camKick = 0.22;
    showBanner('❄️ SNOWGLOBE BLIZZARD SHAKE!! ❄️');
    updateHud();
  },
  onSantaVictoryReady() {
    finishRun('santa');
  },
  onOverflow() {
    finishRun('overflow');
  },
});

// Declare adaptiveReduced BEFORE handleResize()!
let adaptiveReduced = false;
let postFX = null;
let stageW = 390;
let stageH = 844;
let baseCamZ = 15.2;

function handleResize() {
  const rect = stageEl.getBoundingClientRect();
  stageW = Math.max(240, Math.round(rect.width));
  stageH = Math.max(320, Math.round(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, adaptiveReduced ? 1.1 : MAX_DPR);

  renderer.setPixelRatio(dpr);
  renderer.setSize(stageW, stageH, false);

  fxCanvas.width = Math.round(stageW * dpr);
  fxCanvas.height = Math.round(stageH * dpr);
  fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const aspect = stageW / stageH;
  camera.aspect = aspect;
  camera.fov = 52;
  // Guarantee generous Snowglobe + Fireplace side framing on BOTH 390x844 and 360x640!
  const halfFovRad = THREE.MathUtils.degToRad(camera.fov * 0.5);
  const tanHalf = Math.tan(halfFovRad);
  const needForWidth = 3.48 / (tanHalf * aspect);
  const needForHeight = 6.95 / tanHalf;
  baseCamZ = Math.max(13.6, needForWidth, needForHeight);
  camera.position.set(0, 3.05, baseCamZ);
  camera.lookAt(0, 2.75, 0);
  camera.updateProjectionMatrix();

  const rtW = Math.max(2, Math.floor(stageW * dpr));
  const rtH = Math.max(2, Math.floor(stageH * dpr));
  if (!postFX) {
    postFX = new MerryPostFX(renderer, rtW, rtH);
  } else {
    postFX.resize(rtW, rtH);
  }
}

handleResize();
window.addEventListener('resize', handleResize);

function updateHud() {
  // Next toy indicator (or Wild Star!)
  if (world.nextTier === -1) {
    nextPill.classList.add('wild');
    nextDot.style.background = '#ffe878';
    nextName.textContent = '★ WILD STAR!';
  } else {
    nextPill.classList.remove('wild');
    const nt = TOY_TIERS[world.nextTier];
    nextDot.style.background = nt.color;
    nextName.textContent = nt.name;
  }

  hudShelf.textContent = `🎁 ${world.discovered.size}/${TOY_TIERS.length} SHELF TOYS`;

  const inFever = world.feverTimer > 0 && state.phase === 'playing';
  hudFever.classList.toggle('hidden', !inFever);
  if (inFever) hudFever.textContent = `✨ FEVER ${Math.ceil(world.feverTimer)}s`;
  stageEl.classList.toggle('fever-on', inFever);

  const secs = Math.max(0, Math.ceil(state.timeLeft));
  timerVal.textContent = `${secs}s`;
  timerBar.style.width = `${Math.max(0, Math.min(100, (state.timeLeft / RUN_DURATION) * 100))}%`;
  hudTimer.classList.toggle('urgent', secs <= 10 && state.phase === 'playing' && state.hasStarted);

  // Shake snowglobe button state
  const pct = Math.round(world.shakeCharge);
  const ready = world.canShake();
  shakeFill.style.width = `${world.santaSynthesized ? 100 : pct}%`;
  btnShake.disabled = !ready;
  btnShake.classList.toggle('ready', ready || world.santaSynthesized);
  shakeLabel.textContent = world.santaSynthesized
    ? '★ SANTA KING CELEBRATION! ★'
    : (ready ? 'SHAKE SNOWGLOBE!!' : `SHAKE GLOBE (${pct}%)`);
}

function beginActiveRun() {
  audio.ensureContext();
  audio.startMusicBox();
  if (!state.hasStarted) {
    state.hasStarted = true;
    dropHint.classList.add('faded');
  }
}

function resetGame() {
  audio.ensureContext();
  state.phase = 'playing';
  state.hasStarted = false;
  state.timeLeft = RUN_DURATION;
  state.goldFlash = 0;
  state.frostFlash = 0;
  state.camKick = 0;
  state.revealAngle = 0;

  popups.length = 0;
  rings.length = 0;
  bannerLayer.innerHTML = '';
  world.resetRun();

  camera.position.set(0, 3.05, baseCamZ);
  camera.lookAt(0, 2.75, 0);

  document.body.classList.remove('state-reveal');
  document.body.classList.add('state-playing');
  revealPanel.classList.add('hidden');
  dropHint.classList.remove('hidden', 'faded');
  updateHud();
}

function finishRun(reason = 'time') {
  if (state.phase === 'reveal') return;
  state.phase = 'reveal';

  document.body.classList.remove('state-playing');
  document.body.classList.add('state-reveal');
  dropHint.classList.add('hidden');
  revealPanel.classList.remove('hidden');

  const topId = world.getHighestTierDiscovered();
  const topDef = TOY_TIERS[topId];
  const wonSanta = reason === 'santa' || world.santaSynthesized;

  let badge = 'COZY';
  let headline = 'FESTIVE SNOWGLOBE!';
  let quip = 'Your fireplace shelf is filling up with collectible Christmas toys!';
  if (wonSanta) {
    badge = 'KING';
    headline = 'SANTA KING BORN!';
    quip = 'CHRISTMAS MIRACLE! You synthesized the legendary Santa King inside the Snowglobe!!';
  } else if (topId >= 6) {
    badge = 'EPIC';
    headline = 'RUDOLPH REIGN!';
    quip = 'Rudolph’s glowing ruby nose lit up the whole parlor — one step from Santa King!';
  } else if (topId >= 5) {
    badge = 'JOLLY';
    headline = 'SNOWMAN PARADE!';
    quip = 'Use SHAKE SNOWGLOBE & Magic Stars to spark crazy chains toward Rudolph & Santa!';
  } else if (reason === 'overflow') {
    badge = 'FULL';
    headline = 'GLOBE OVERFLOWED!';
    quip = 'Your toys stacked to the fairy-light rim! Use SHAKE SNOWGLOBE to clear space!';
  }

  audio.playFinish(wonSanta);
  revealKicker.textContent = wonSanta ? 'ULTIMATE CHRISTMAS JACKPOT' : (reason === 'overflow' ? 'SNOWGLOBE PACKED TO THE BRIM' : 'CHRISTMAS EVE COLLECTION');
  revealHeadline.textContent = headline;
  revealBadge.textContent = badge;
  revealQuip.textContent = quip;

  statToys.textContent = `${world.discovered.size}/${TOY_TIERS.length}`;
  statChain.textContent = `${world.bestCombo}x`;
  statTop.textContent = wonSanta ? 'SANTA ★' : topDef.name;
  state.revealAngle = 0;
}

// ---- LASER-ACCURATE 1:1 POINTER SLIDE & RELEASE AIMING + INTERACTIVE SHELF TAP ----
let dragging = false;
let activePointerId = null;
const raycaster = new THREE.Raycaster();
const shelfPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.04);
const shelfHit = new THREE.Vector3();
const pointerNdc = new THREE.Vector2();

function clientXToWorldX(clientX) {
  const rect = stageEl.getBoundingClientRect();
  const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
  const halfFov = THREE.MathUtils.degToRad(camera.fov * 0.5);
  const worldHalfH = Math.tan(halfFov) * baseCamZ;
  const worldHalfW = worldHalfH * camera.aspect;
  return ndcX * worldHalfW;
}

canvas.addEventListener('pointerdown', (e) => {
  if (state.phase !== 'playing') return;
  audio.ensureContext();

  // Check if player tapped one of the collected 3D figurines on the Velvet Trophy Shelf!
  const rect = stageEl.getBoundingClientRect();
  pointerNdc.set(
    ((e.clientX - rect.left) / rect.width) * 2 - 1,
    -(((e.clientY - rect.top) / rect.height) * 2 - 1)
  );
  raycaster.setFromCamera(pointerNdc, camera);
  if (raycaster.ray.intersectPlane(shelfPlane, shelfHit)) {
    const tappedTier = world.tapShelfAt(shelfHit.x, shelfHit.y);
    if (tappedTier >= 0) {
      audio.startMusicBox();
      audio.playCharacterVoice(tappedTier);
      const tDef = TOY_TIERS[tappedTier];
      const pos = world.plinthPositions[tappedTier];
      spawnPopup(pos.x, pos.y + 0.45, tDef.quip, tDef.color, false, pos.z);
      return;
    }
  }

  dragging = true;
  activePointerId = e.pointerId;
  world.setAimX(clientXToWorldX(e.clientX));
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragging || e.pointerId !== activePointerId || state.phase !== 'playing') return;
  world.setAimX(clientXToWorldX(e.clientX));
});

function handlePointerDrop(e) {
  if (!dragging || (e && e.pointerId !== activePointerId)) return;
  dragging = false;
  activePointerId = null;
  if (state.phase !== 'playing') return;
  if (e) world.setAimX(clientXToWorldX(e.clientX));
  beginActiveRun();
  world.dropCurrentToy();
  updateHud();
}
canvas.addEventListener('pointerup', handlePointerDrop);
canvas.addEventListener('pointercancel', () => { dragging = false; activePointerId = null; });

btnShake.addEventListener('click', () => {
  if (state.phase !== 'playing') return;
  beginActiveRun();
  world.triggerShake();
});

btnReplay.addEventListener('click', resetGame);

btnSound.addEventListener('click', () => {
  audio.ensureContext();
  const muted = audio.toggleMute();
  iconSoundOn.classList.toggle('hidden', muted);
  iconSoundOff.classList.toggle('hidden', !muted);
});

// Keyboard support (Left/Right/A/D aim, Down/Enter drop, Space shake!)
const keys = { left: false, right: false };
window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
  else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'Enter') {
    if (state.phase === 'playing') {
      e.preventDefault();
      beginActiveRun();
      world.dropCurrentToy();
      updateHud();
    } else if (state.phase === 'reveal' && e.code === 'Enter') {
      e.preventDefault();
      resetGame();
    }
  } else if (e.code === 'Space') {
    if (state.phase === 'playing' && world.canShake()) {
      e.preventDefault();
      beginActiveRun();
      world.triggerShake();
    } else if (state.phase === 'playing') {
      e.preventDefault();
      beginActiveRun();
      world.dropCurrentToy();
      updateHud();
    } else if (state.phase === 'reveal') {
      e.preventDefault();
      resetGame();
    }
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
});

function renderFxCanvas(dt) {
  fxCtx.clearRect(0, 0, stageW, stageH);

  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.life -= dt * 2.8;
    if (r.life <= 0) { rings.splice(i, 1); continue; }
    const rad = r.r + (1 - r.life) * r.maxR;
    fxCtx.save();
    fxCtx.globalAlpha = r.life * 0.84;
    fxCtx.strokeStyle = r.color;
    fxCtx.lineWidth = 1.8 + r.life * 3.2;
    fxCtx.beginPath();
    fxCtx.arc(r.x, r.y, rad, 0, Math.PI * 2);
    fxCtx.stroke();
    fxCtx.restore();
  }

  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.life -= dt * 1.18;
    p.y -= dt * 36;
    if (p.life <= 0) { popups.splice(i, 1); continue; }
    fxCtx.save();
    fxCtx.globalAlpha = Math.min(1, p.life * 1.8);
    fxCtx.font = p.big ? '900 16px Georgia, serif' : '900 13px -apple-system, sans-serif';
    fxCtx.textAlign = 'center';
    fxCtx.lineWidth = 3.6;
    fxCtx.strokeStyle = 'rgba(20, 8, 8, 0.94)';
    fxCtx.strokeText(p.text, p.x, p.y);
    fxCtx.fillStyle = p.color;
    fxCtx.fillText(p.text, p.x, p.y);
    fxCtx.restore();
  }
}

// ---- MAIN LOOP ----
let lastTs = performance.now();
let frameCount = 0;
let slowFrames = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
  lastTs = now;
  frameCount++;

  if (dt > 0.036) {
    slowFrames++;
    if (slowFrames > 45 && !adaptiveReduced) {
      adaptiveReduced = true;
      handleResize();
    }
  } else {
    slowFrames = Math.max(0, slowFrames - 1);
  }

  if (state.phase === 'playing') {
    if (keys.left) world.setAimX(world.aimX - dt * 4.4);
    if (keys.right) world.setAimX(world.aimX + dt * 4.4);

    if (state.hasStarted && !world.santaSynthesized) {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        updateHud();
        finishRun('time');
      } else {
        updateHud();
      }
    }
  }

  state.goldFlash = Math.max(0, state.goldFlash - dt * 2.1);
  state.frostFlash = Math.max(0, state.frostFlash - dt * 1.7);
  state.camKick = Math.max(0, state.camKick - dt * 2.4);

  world.update(dt, state.phase === 'playing');
  renderFxCanvas(dt);

  // Camera Choreography: gentle cozy fireplace sway during play, proud portrait orbit on Reveal!
  if (state.phase === 'reveal') {
    state.revealAngle += dt * 0.42;
    const camX = Math.sin(state.revealAngle) * 3.1;
    const camZ = baseCamZ - 1.4 + Math.cos(state.revealAngle) * 0.6;
    camera.position.lerp(new THREE.Vector3(camX, 3.25, camZ), Math.min(1, dt * 3.0));
    camera.lookAt(0, 2.35, 0);
  } else {
    const shakeX = (Math.random() - 0.5) * state.camKick * 0.35;
    const shakeY = (Math.random() - 0.5) * state.camKick * 0.25;
    camera.position.lerp(new THREE.Vector3(shakeX, 3.05 + shakeY, baseCamZ), Math.min(1, dt * 7.5));
    camera.lookAt(0, 2.75, 0);
  }

  if (frameCount % 2 === 0) {
    renderer.shadowMap.needsUpdate = true;
  }

  postFX.render(scene, camera, state.goldFlash, state.frostFlash, adaptiveReduced);
}

updateHud();
requestAnimationFrame(animate);
