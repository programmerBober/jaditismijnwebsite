import { GAME_SLOTS } from './gameRegistry.js';
import { createMenu3D } from './menu3d.js?v=5';
import { createChangelogWall } from './changelogWall.js?v=5';
import { createBossFight } from './bossFight.js?v=5';
import { createCubeDating, playDoorbellChime } from './cubeDating.js?v=9';

const STATE = {
  IDLE: 'IDLE',
  SPLITTING: 'SPLITTING',
  MENU: 'MENU',
  LAUNCHING: 'LAUNCHING',
  PLAYING: 'PLAYING',
  CHANGELOG: 'CHANGELOG',
  BOSS: 'BOSS',
  DATING: 'DATING',
};

let currentState = STATE.IDLE;
let activeGame = null;
let activeBoss = null;
let activeDating = null;
let isDoorZooming = false;
let pendingSlot = null;

// --- DOM Elements ---
const container = document.getElementById('canvas-container');
const uiLayer = document.getElementById('ui-layer');
const titleEl = document.getElementById('title');
const doorGroup = document.querySelector('.door-group');
const doorWipe = document.getElementById('door-wipe');
const datingOverlay = document.getElementById('dating-overlay');
const changelogBtn = document.getElementById('changelog-btn');
const changelogHud = document.getElementById('changelog-hud');
const changelogBackBtn = document.getElementById('changelog-back-btn');
const bossArena = document.getElementById('boss-arena');
const bossHud = document.getElementById('boss-hud');
const menuHud = document.getElementById('menu-hud');
const backToHomeBtn = document.getElementById('back-home-btn');
const gameHud = document.getElementById('game-hud');
const gameStatus = document.getElementById('game-status');
const backToMenuBtn = document.getElementById('back-menu-btn');

// --- Three.js Low-Res Low-Poly Scene ---
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0d1117, 0.025);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 34);
let cameraZImpulse = 0;

const CAM_MENU_POS = new THREE.Vector3(0, 0, 25);
const CAM_TETRIS_POS = new THREE.Vector3(0, 0, 24);
const CAM_TUNNEL_POS = new THREE.Vector3(0, 1.6, 5.0);
const PLAY_COLOR_IDLE = new THREE.Color(0xd0d7de);
const PLAY_COLOR_HOVER = new THREE.Color(0x79c0ff);
const PLAY_EMISSIVE_IDLE = new THREE.Color(0x000000);
const PLAY_EMISSIVE_HOVER = new THREE.Color(0x1f6feb);

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
let pixelScale = 0.32;

function updateRendererSize() {
  renderer.setSize(
    Math.floor(window.innerWidth * pixelScale),
    Math.floor(window.innerHeight * pixelScale),
    false
  );
}
function setPixelScale(scale) {
  if (pixelScale === scale) return;
  pixelScale = scale;
  updateRendererSize();
}
updateRendererSize();
renderer.setPixelRatio(1);
container.appendChild(renderer.domElement);

// Lighting
scene.add(new THREE.AmbientLight(0x2d333b, 1.4));

const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
keyLight.position.set(20, 25, 20);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x768390, 1.2);
fillLight.position.set(-20, -15, -10);
scene.add(fillLight);

// 38 Floating White Cubes
const baseWhiteMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  flatShading: true,
  roughness: 0.25,
  metalness: 0.05,
});

const PLAY_POS = new THREE.Vector3(10.5, -5.8, -1.5);
const cubes = [];
const cubeCount = 38;

for (let i = 0; i < cubeCount; i++) {
  const size = Math.random() * 2.2 + 0.8;
  const geometry = new THREE.BoxGeometry(size, size, size);
  const mesh = new THREE.Mesh(geometry, baseWhiteMaterial);

  let x, y, z;
  do {
    x = (Math.random() - 0.5) * 50;
    y = (Math.random() - 0.5) * 35;
    z = (Math.random() - 0.5) * 35;
  } while (
    Math.hypot(x - PLAY_POS.x, y - PLAY_POS.y) < size + 3.2 &&
    z > PLAY_POS.z - 4.0
  );
  mesh.position.set(x, y, z);
  mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);

  cubes.push({
    mesh,
    baseX: x,
    baseY: y,
    baseZ: z,
    rotSpeedX: (Math.random() - 0.5) * 0.015,
    rotSpeedY: (Math.random() - 0.5) * 0.015,
    rotSpeedZ: (Math.random() - 0.5) * 0.015,
    floatSpeed: Math.random() * 0.0015 + 0.001,
    floatOffset: Math.random() * Math.PI * 2,
    floatDist: Math.random() * 2 + 1,
  });

  scene.add(mesh);
}

const menu3d = createMenu3D(scene, cubes);
const changelogWall = createChangelogWall(scene, cubes, renderer);

// --- Hidden 3D Play Button tucked between the cubes ---
const playGeom = new THREE.CylinderGeometry(1.15, 1.15, 0.45, 3);
const playMat = new THREE.MeshStandardMaterial({
  color: 0xd0d7de,
  emissive: 0x000000,
  flatShading: true,
  roughness: 0.3,
  metalness: 0.1,
});
const playMesh = new THREE.Mesh(playGeom, playMat);
playMesh.position.set(10.5, -5.8, -1.5);
playMesh.rotation.set(Math.PI / 2, 0, -Math.PI / 2);
scene.add(playMesh);
let isPlayHovered = false;

// --- Pointer & Raycaster ---
let mouseX = 0;
let mouseY = 0;
let targetX = 0;
let targetY = 0;
const pointerNdc = new THREE.Vector2(999, 999);
const raycaster = new THREE.Raycaster();

window.addEventListener('mousemove', (e) => {
  mouseX = (e.clientX - window.innerWidth / 2) * 0.0015;
  mouseY = (e.clientY - window.innerHeight / 2) * 0.0015;
  pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  updateRendererSize();
});

// --- State Transitions ---
function enterSplitMenu() {
  if (currentState !== STATE.IDLE) return;
  currentState = STATE.SPLITTING;
  playMesh.visible = false;
  isPlayHovered = false;
  document.body.style.cursor = 'default';
  uiLayer.classList.add('fly-out');
  menu3d.startSplit();
}

function enterChangelog() {
  if (currentState !== STATE.IDLE) return;
  currentState = STATE.CHANGELOG;
  setPixelScale(Math.min(window.devicePixelRatio || 1, 1.5));
  playMesh.visible = false;
  isPlayHovered = false;
  document.body.style.cursor = 'default';
  uiLayer.classList.add('fly-out');
  changelogHud.classList.remove('hidden');
  changelogWall.startOpen();
}

function enterBossFight() {
  if (currentState !== STATE.IDLE) return;
  currentState = STATE.BOSS;
  playMesh.visible = false;
  isPlayHovered = false;
  uiLayer.classList.add('fly-out');
  activeBoss = createBossFight(scene, camera, cubes, {
    arenaEl: bossArena,
    hudEl: bossHud,
    onWin: () => enterIdle(),
    onLose: () => {
      enterIdle();
      playLowQualityRickroll();
    },
  });
}

function enterCubeDating() {
  if (currentState !== STATE.IDLE || isDoorZooming) return;
  isDoorZooming = true;
  playDoorbellChime();
  document.body.classList.add('door-zoom');

  setTimeout(() => {
    doorWipe.classList.add('active');
  }, 380);

  setTimeout(() => {
    currentState = STATE.DATING;
    setPixelScale(Math.min(window.devicePixelRatio || 1, 1.5));
    playMesh.visible = false;
    isPlayHovered = false;
    uiLayer.classList.add('fly-out');
    document.body.classList.remove('door-zoom');
    scene.fog.color.setHex(0x2b1224);

    activeDating = createCubeDating(scene, camera, cubes, {
      overlayEl: datingOverlay,
      onExit: () => enterIdle(),
    });

    requestAnimationFrame(() => {
      doorWipe.classList.remove('active');
      isDoorZooming = false;
    });
  }, 780);
}

function enterIdle() {
  if (activeGame) {
    activeGame.dispose(scene);
    activeGame = null;
  }
  if (activeBoss) {
    activeBoss.dispose();
    activeBoss = null;
  }
  if (activeDating) {
    activeDating.dispose();
    activeDating = null;
  }
  scene.fog.color.setHex(0x0d1117);
  changelogWall.hide();
  setPixelScale(0.32);
  currentState = STATE.IDLE;
  playMesh.visible = true;
  menuHud.classList.add('hidden');
  gameHud.classList.add('hidden');
  changelogHud.classList.add('hidden');
  uiLayer.classList.remove('fly-out');
  camera.fov = 60;
  camera.updateProjectionMatrix();
  camera.position.set(targetX * 15, -targetY * 15, 31);
  camera.lookAt(0, 0, 0);
  cubes.forEach((c) => {
    c.mesh.position.set(c.baseX, c.baseY, c.baseZ);
    c.mesh.scale.setScalar(0.01);
  });
  menu3d.resetToIdle();
  document.body.style.cursor = 'default';
}

function startLaunchGame(slot) {
  if (!slot || !slot.unlocked || !slot.createGame) return;
  currentState = STATE.LAUNCHING;
  pendingSlot = slot;
  menuHud.classList.add('hidden');
  document.body.style.cursor = 'default';
  menu3d.startLaunchTransition(slot.id);
}

function enterGame(slot) {
  if (!slot || !slot.unlocked || !slot.createGame) return;
  currentState = STATE.PLAYING;
  menuHud.classList.add('hidden');
  gameHud.classList.remove('hidden');
  menu3d.hideCubes();
  document.body.style.cursor = 'default';

  activeGame = slot.createGame();
  activeGame.init(scene, camera, gameStatus);
}

function returnToMenuFromGame() {
  if (activeGame) {
    activeGame.dispose(scene);
    activeGame = null;
  }
  currentState = STATE.SPLITTING;
  gameHud.classList.add('hidden');
  camera.fov = 60;
  camera.updateProjectionMatrix();
  camera.position.set(0, 0, 29);
  camera.lookAt(0, 0, 0);
  menu3d.startSplit();
}

// --- UI Events ---
if (doorGroup) {
  doorGroup.addEventListener('click', (e) => {
    e.stopPropagation();
    enterCubeDating();
  });
}

changelogBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  enterChangelog();
});

changelogBackBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  enterIdle();
});

backToHomeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  enterIdle();
});

backToMenuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  returnToMenuFromGame();
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    if (currentState === STATE.PLAYING) {
      returnToMenuFromGame();
    } else if (
      currentState === STATE.MENU ||
      currentState === STATE.SPLITTING ||
      currentState === STATE.LAUNCHING ||
      currentState === STATE.CHANGELOG ||
      currentState === STATE.BOSS ||
      currentState === STATE.DATING
    ) {
      enterIdle();
    }
  }
});

window.addEventListener('click', (e) => {
  if (e.target.closest('button') || e.target.closest('a')) return;

  if (currentState === STATE.IDLE) {
    if (isPlayHovered) {
      enterSplitMenu();
      return;
    }
    cameraZImpulse = Math.min(cameraZImpulse + 1.0, 3.0);
    cubes.forEach((c) => {
      c.rotSpeedX += (Math.random() - 0.5) * 0.08;
      c.rotSpeedY += (Math.random() - 0.5) * 0.08;
    });
  } else if (currentState === STATE.MENU) {
    const slotIdx = menu3d.getHoveredSlot();
    if (slotIdx >= 0) {
      const slot = GAME_SLOTS[slotIdx];
      if (slot.unlocked) {
        startLaunchGame(slot);
      }
    }
  }
});

// --- Low-Quality GIF-style Rickroll Overlay ---
const rrOverlay = document.getElementById('rickroll-overlay');
const rrVideo = document.getElementById('rickroll-video');
const rrClose = document.getElementById('rickroll-close');
const rrCanvas = document.getElementById('rickroll-lq');
const rrCtx = rrCanvas.getContext('2d');
let rrTimer = null;

function playLowQualityRickroll() {
  rrOverlay.classList.add('active');
  rrVideo.currentTime = 0;
  rrVideo.muted = false;
  rrVideo.play().catch(() => {
    rrVideo.muted = true;
    rrVideo.play();
  });
  if (rrTimer) clearInterval(rrTimer);
  // 10fps chunky 120x90 draw = authentic low-quality GIF feel
  rrTimer = setInterval(() => {
    if (rrVideo.readyState >= 2) {
      rrCtx.drawImage(rrVideo, 0, 0, rrCanvas.width, rrCanvas.height);
    }
  }, 100);
}

function stopRickroll() {
  if (rrTimer) {
    clearInterval(rrTimer);
    rrTimer = null;
  }
  rrVideo.pause();
  rrOverlay.classList.remove('active');
}

rrClose.addEventListener('click', (e) => {
  e.stopPropagation();
  stopRickroll();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && rrOverlay.classList.contains('active')) {
    stopRickroll();
  }
});

// --- Title Clicker (21 Escalation Phrases -> Bossfight) ---
(function initClicker() {
  const introPhrases = [
    'ja echt mijn website',
    'waarom geloof je me niet',
    'stop met klikken',
    'ik lieg niet',
    'oké misschien een beetje',
    'waarom ben je nog steeds hier',
    'ga je huiswerk maken',
    'serieus ga weg',
    'dit kost mij stroom',
    'er komt echt niks meer',
    'kap nou maar',
    'je muisknop gaat stuk',
    'waarom luister je niet',
    'laatste waarschuwing',
    'ik meen het',
    'nou goed dan...',
    'je wilde dit zelf',
    'bereid je voor',
    '3...',
    '2...',
    '1...',
  ];

  let clickCount = 0;

  titleEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (currentState !== STATE.IDLE) return;
    clickCount++;

    if (clickCount < introPhrases.length) {
      titleEl.textContent = introPhrases[clickCount];
    } else {
      clickCount = 0;
      titleEl.textContent = introPhrases[0];
      enterBossFight();
      return;
    }

    titleEl.animate(
      [
        { transform: 'scale(0.95) translateY(3px)', opacity: 0.7 },
        { transform: 'scale(1.02) translateY(-1px)', opacity: 1, offset: 0.6 },
        { transform: 'scale(1) translateY(0)', opacity: 1 },
      ],
      { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );

    cameraZImpulse = Math.min(cameraZImpulse + 1.1, 3.2);
    cubes.forEach((c) => {
      c.rotSpeedX += (Math.random() - 0.5) * 0.1;
      c.rotSpeedY += (Math.random() - 0.5) * 0.1;
    });
  });
})();

// --- Animation Loop ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const step = dt * 60;
  const elapsedTime = clock.elapsedTime;
  const camDamp = 1 - Math.exp(-3.5 * dt);

  if (currentState === STATE.IDLE) {
    targetX += (mouseX - targetX) * camDamp;
    targetY += (mouseY - targetY) * camDamp;
    cameraZImpulse *= Math.exp(-5 * dt);
    camera.position.x += (targetX * 15 - camera.position.x) * camDamp;
    camera.position.y += (-targetY * 15 - camera.position.y) * camDamp;
    camera.position.z += (25 - cameraZImpulse - camera.position.z) * (1 - Math.exp(-3.2 * dt));
    camera.lookAt(0, 0, 0);

    const rotDecay = Math.pow(0.99, step);
    const scaleDamp = 1 - Math.exp(-7 * dt);
    cubes.forEach((c) => {
      c.mesh.rotation.x += c.rotSpeedX * step;
      c.mesh.rotation.y += c.rotSpeedY * step;
      c.mesh.rotation.z += c.rotSpeedZ * step;
      c.rotSpeedX *= rotDecay;
      c.rotSpeedY *= rotDecay;
      c.mesh.position.y =
        c.baseY + Math.sin(elapsedTime * c.floatSpeed * 1000 + c.floatOffset) * c.floatDist;
      if (c.mesh.scale.x < 0.999) {
        c.mesh.scale.setScalar(c.mesh.scale.x + (1 - c.mesh.scale.x) * scaleDamp);
      }
    });

    // Raycast hidden 3D Play button between the cubes
    raycaster.setFromCamera(pointerNdc, camera);
    const playHits = raycaster.intersectObject(playMesh, false);
    isPlayHovered = playHits.length > 0;
    const hoverDamp = 1 - Math.exp(-12 * dt);
    const targetPlayScale = isPlayHovered ? 1.25 : 1.0;
    playMesh.scale.setScalar(playMesh.scale.x + (targetPlayScale - playMesh.scale.x) * hoverDamp);
    playMat.color.lerp(isPlayHovered ? PLAY_COLOR_HOVER : PLAY_COLOR_IDLE, hoverDamp);
    playMat.emissive.lerp(isPlayHovered ? PLAY_EMISSIVE_HOVER : PLAY_EMISSIVE_IDLE, hoverDamp);
    playMesh.position.y = -5.8 + Math.sin(elapsedTime * 1.4) * 0.45;
    document.body.style.cursor = isPlayHovered ? 'pointer' : 'default';
  } else if (currentState === STATE.SPLITTING) {
    camera.position.lerp(CAM_MENU_POS, 1 - Math.exp(-6 * dt));
    camera.lookAt(0, 0, 0);
    const done = menu3d.updateSplit(dt);
    if (done) {
      currentState = STATE.MENU;
      menuHud.classList.remove('hidden');
    }
  } else if (currentState === STATE.MENU) {
    targetX += (mouseX - targetX) * camDamp;
    targetY += (mouseY - targetY) * camDamp;
    camera.position.x += (targetX * 5 - camera.position.x) * camDamp;
    camera.position.y += (-targetY * 5 - camera.position.y) * camDamp;
    camera.position.z += (25 - camera.position.z) * camDamp;
    camera.lookAt(0, 0, 0);

    const hoveredIdx = menu3d.updateMenu(dt, elapsedTime, pointerNdc, raycaster, camera);
    if (hoveredIdx >= 0) {
      const slot = GAME_SLOTS[hoveredIdx];
      document.body.style.cursor = slot.unlocked ? 'pointer' : 'not-allowed';
    } else {
      document.body.style.cursor = 'default';
    }
  } else if (currentState === STATE.LAUNCHING) {
    const launchDamp = 1 - Math.exp(-6 * dt);
    if (pendingSlot && pendingSlot.id === 'tetris-3d') {
      camera.position.lerp(CAM_TETRIS_POS, launchDamp);
      camera.lookAt(0, 0, 0);
      camera.fov += (60 - camera.fov) * launchDamp;
    } else {
      // Smoothly zoom camera & ramp FOV to 112 while menu blocks transform into tunnel
      camera.position.lerp(CAM_TUNNEL_POS, launchDamp);
      camera.lookAt(0, 0, -30);
      camera.fov += (112 - camera.fov) * launchDamp;
    }
    camera.updateProjectionMatrix();

    const launched = menu3d.updateLaunch(dt);
    if (launched && pendingSlot) {
      const slot = pendingSlot;
      pendingSlot = null;
      enterGame(slot);
    }
  } else if (currentState === STATE.CHANGELOG) {
    targetX += (mouseX - targetX) * camDamp;
    targetY += (mouseY - targetY) * camDamp;
    camera.position.x += (targetX * 3.5 - camera.position.x) * camDamp;
    camera.position.y += (-targetY * 3.5 - camera.position.y) * camDamp;
    camera.position.z += (19.5 - camera.position.z) * (1 - Math.exp(-4.5 * dt));
    camera.lookAt(0, 0, 0);
    changelogWall.update(dt, elapsedTime, pointerNdc);
  } else if (currentState === STATE.BOSS && activeBoss) {
    activeBoss.update(dt);
  } else if (currentState === STATE.DATING && activeDating) {
    activeDating.update(dt, pointerNdc);
  } else if (currentState === STATE.PLAYING && activeGame) {
    activeGame.update(dt);
  }

  renderer.render(scene, camera);
}

animate();
