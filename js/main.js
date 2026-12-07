import { GAME_SLOTS } from './gameRegistry.js';
import { createMenu3D } from './menu3d.js';

const STATE = {
  IDLE: 'IDLE',
  SPLITTING: 'SPLITTING',
  MENU: 'MENU',
  LAUNCHING: 'LAUNCHING',
  PLAYING: 'PLAYING',
};

let currentState = STATE.IDLE;
let activeGame = null;
let pendingSlot = null;

// --- DOM Elements ---
const container = document.getElementById('canvas-container');
const uiLayer = document.getElementById('ui-layer');
const titleEl = document.getElementById('title');
const menuHud = document.getElementById('menu-hud');
const backToHomeBtn = document.getElementById('back-home-btn');
const gameHud = document.getElementById('game-hud');
const gameStatus = document.getElementById('game-status');
const backToMenuBtn = document.getElementById('back-menu-btn');

// --- Three.js Low-Res Low-Poly Scene ---
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0d1117, 0.025);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 25);

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
const pixelScale = 0.32;

function updateRendererSize() {
  renderer.setSize(
    Math.floor(window.innerWidth * pixelScale),
    Math.floor(window.innerHeight * pixelScale),
    false
  );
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

function enterIdle() {
  if (activeGame) {
    activeGame.dispose(scene);
    activeGame = null;
  }
  currentState = STATE.IDLE;
  playMesh.visible = true;
  menuHud.classList.add('hidden');
  gameHud.classList.add('hidden');
  uiLayer.classList.remove('fly-out');
  camera.fov = 60;
  camera.updateProjectionMatrix();
  camera.position.set(0, 0, 25);
  camera.lookAt(0, 0, 0);
  cubes.forEach((c) => {
    c.mesh.position.set(c.baseX, c.baseY, c.baseZ);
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
  currentState = STATE.MENU;
  gameHud.classList.add('hidden');
  menuHud.classList.remove('hidden');
  camera.fov = 60;
  camera.updateProjectionMatrix();
  camera.position.set(0, 0, 25);
  camera.lookAt(0, 0, 0);
  menu3d.startSplit();
  // Snap immediately to 3x3 menu positions
  menu3d.updateSplit(10);
}

// --- UI Events ---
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
      currentState === STATE.LAUNCHING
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

// --- Title Clicker (21 Escalation Phrases + Rickroll) ---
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
  const rrOverlay = document.getElementById('rickroll-overlay');
  const rrVideo = document.getElementById('rickroll-video');
  const rrClose = document.getElementById('rickroll-close');

  function playRickroll() {
    rrOverlay.classList.add('active');
    rrVideo.currentTime = 0;
    rrVideo.muted = false;
    rrVideo.play().catch(() => {
      rrVideo.muted = true;
      rrVideo.play();
    });
  }

  function stopRickroll() {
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

  titleEl.addEventListener('click', (e) => {
    e.stopPropagation();
    clickCount++;

    if (clickCount < introPhrases.length) {
      titleEl.textContent = introPhrases[clickCount];
    } else {
      clickCount = 0;
      titleEl.textContent = introPhrases[0];
      playRickroll();
    }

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
  const elapsedTime = clock.elapsedTime;

  if (currentState === STATE.IDLE) {
    targetX += (mouseX - targetX) * 0.05;
    targetY += (mouseY - targetY) * 0.05;
    camera.position.x = targetX * 15;
    camera.position.y = -targetY * 15;
    camera.lookAt(0, 0, 0);

    cubes.forEach((c) => {
      c.mesh.rotation.x += c.rotSpeedX;
      c.mesh.rotation.y += c.rotSpeedY;
      c.mesh.rotation.z += c.rotSpeedZ;
      c.rotSpeedX *= 0.99;
      c.rotSpeedY *= 0.99;
      c.mesh.position.y =
        c.baseY + Math.sin(elapsedTime * c.floatSpeed * 1000 + c.floatOffset) * c.floatDist;
    });

    // Raycast hidden 3D Play button between the cubes
    raycaster.setFromCamera(pointerNdc, camera);
    const playHits = raycaster.intersectObject(playMesh, false);
    isPlayHovered = playHits.length > 0;
    const targetPlayScale = isPlayHovered ? 1.25 : 1.0;
    playMesh.scale.setScalar(
      playMesh.scale.x + (targetPlayScale - playMesh.scale.x) * Math.min(1, dt * 12)
    );
    playMat.color.setHex(isPlayHovered ? 0x79c0ff : 0xd0d7de);
    playMat.emissive.setHex(isPlayHovered ? 0x1f6feb : 0x000000);
    playMesh.position.y = -5.8 + Math.sin(elapsedTime * 1.4) * 0.45;
    document.body.style.cursor = isPlayHovered ? 'pointer' : 'default';
  } else if (currentState === STATE.SPLITTING) {
    camera.position.lerp(new THREE.Vector3(0, 0, 25), Math.min(1, dt * 6));
    camera.lookAt(0, 0, 0);
    const done = menu3d.updateSplit(dt);
    if (done) {
      currentState = STATE.MENU;
      menuHud.classList.remove('hidden');
    }
  } else if (currentState === STATE.MENU) {
    targetX += (mouseX - targetX) * 0.05;
    targetY += (mouseY - targetY) * 0.05;
    camera.position.x = targetX * 5;
    camera.position.y = -targetY * 5;
    camera.position.z = 25;
    camera.lookAt(0, 0, 0);

    const hoveredIdx = menu3d.updateMenu(dt, elapsedTime, pointerNdc, raycaster, camera);
    if (hoveredIdx >= 0) {
      const slot = GAME_SLOTS[hoveredIdx];
      document.body.style.cursor = slot.unlocked ? 'pointer' : 'not-allowed';
    } else {
      document.body.style.cursor = 'default';
    }
  } else if (currentState === STATE.LAUNCHING) {
    if (pendingSlot && pendingSlot.id === 'tetris-3d') {
      camera.position.lerp(new THREE.Vector3(0, 0, 24), Math.min(1, dt * 6));
      camera.lookAt(0, 0, 0);
      camera.fov += (60 - camera.fov) * Math.min(1, dt * 6);
    } else {
      // Smoothly zoom camera & ramp FOV to 112 while menu blocks transform into tunnel
      camera.position.lerp(new THREE.Vector3(0, 1.6, 5.0), Math.min(1, dt * 6));
      camera.lookAt(0, 0, -30);
      camera.fov += (112 - camera.fov) * Math.min(1, dt * 6);
    }
    camera.updateProjectionMatrix();

    const launched = menu3d.updateLaunch(dt);
    if (launched && pendingSlot) {
      const slot = pendingSlot;
      pendingSlot = null;
      enterGame(slot);
    }
  } else if (currentState === STATE.PLAYING && activeGame) {
    activeGame.update(dt);
  }

  renderer.render(scene, camera);
}

animate();
