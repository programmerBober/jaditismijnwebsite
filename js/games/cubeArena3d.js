// Cube Arena 3D — Fast First-Person Voxel Shooter with 8 Random Upgrades & Morphing 3D Menu

export function createCubeArena3DGame() {
  const ARENA_HALF = 22;
  const EYE_HEIGHT = 2.0;
  const BASE_FOV = 96;
  const DASH_FOV = 116;
  const REFORM_DURATION = 0.65;
  const UPGRADE_MORPH_DURATION = 0.55;

  const group = new THREE.Group();
  const staticBlocks = [];
  const jumpPads = [];
  const enemies = [];
  const playerBolts = [];
  const enemyBolts = [];
  const shards = [];
  const hudCubes = [];
  const tempMenuCubes = [];
  const explodingBlocks = [];
  const keys = new Set();

  let cameraRef = null;
  let hudEl = null;
  let upgradeBarEl = null;
  let blasterGroup = null;
  let crosshairGroup = null;

  // Player FPS state
  let px = 0;
  let py = EYE_HEIGHT;
  let pz = 14;
  let vy = 0;
  let onGround = true;
  let yaw = 0;
  let pitch = 0;
  let maxHp = 100;
  let hp = 100;
  let dashCooldown = 0;
  let dashTimer = 0;
  let dashDirX = 0;
  let dashDirZ = 0;
  let fireCooldown = 0;
  let recoil = 0;
  let isFiring = false;

  // 8-Upgrade Pool State
  const stats = {
    rapid: 0,
    spread: 0,
    damage: 0,
    pierce: 0,
    vamp: 0,
    armor: 0,
    speed: 0,
    blast: 0,
  };

  const UPGRADE_POOL = [
    {
      id: 'rapid',
      name: 'RAPID FIRE',
      desc: '+25% fire rate & +15% bolt speed',
      color: '#22d3ee',
      matKey: 'cyan',
    },
    {
      id: 'spread',
      name: 'MULTISHOT',
      desc: '+2 extra bolts per shot',
      color: '#f472b6',
      matKey: 'pink',
    },
    {
      id: 'damage',
      name: 'HEAVY IMPACT',
      desc: '+1 damage per bolt hit',
      color: '#fb7185',
      matKey: 'red',
    },
    {
      id: 'pierce',
      name: 'PIERCING BOLTS',
      desc: 'Bolts pass through +1 extra enemy',
      color: '#facc15',
      matKey: 'yellow',
    },
    {
      id: 'vamp',
      name: 'VAMPIRISM',
      desc: 'Heal +6 HP on every enemy kill',
      color: '#c084fc',
      matKey: 'purple',
    },
    {
      id: 'armor',
      name: 'TITAN ARMOR',
      desc: '+35 Max HP & heal +60 HP now',
      color: '#a3e635',
      matKey: 'lime',
    },
    {
      id: 'speed',
      name: 'TURBO THRUST',
      desc: '+20% move speed & faster dash',
      color: '#38bdf8',
      matKey: 'cyan',
    },
    {
      id: 'blast',
      name: 'VOXEL BLAST',
      desc: 'Bolts explode in a 3D splash radius',
      color: '#fb923c',
      matKey: 'yellow',
    },
  ];

  let currentChoices = []; // 3 randomly drawn upgrades for this round
  let upgradePhase = 'none'; // 'none' | 'morphing_in' | 'choosing' | 'morphing_out'
  let upgradeProgress = 0;
  let hoveredUpgrade = -1;
  let savedPx = 0;
  let savedPy = EYE_HEIGHT;
  let savedPz = 14;
  let savedYaw = 0;
  let savedPitch = 0;
  let savedCamPos = new THREE.Vector3();
  const pointerNdc = new THREE.Vector2(999, 999);
  const raycaster = new THREE.Raycaster();
  const upgradeMenuTargets = [];

  // Wave & Score state
  let score = 0;
  let wave = 1;
  let waveSpawnQueue = 0;
  let spawnTimer = 0;
  let gameOver = false;
  let isReforming = false;
  let reformProgress = 0;

  // --- Geometries ---
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const boltGeom = new THREE.BoxGeometry(0.24, 0.24, 0.9);
  const enemyBoltGeom = new THREE.BoxGeometry(0.38, 0.38, 0.38);
  const shardGeom = new THREE.BoxGeometry(0.38, 0.38, 0.38);
  const padGeom = new THREE.BoxGeometry(2.6, 0.22, 2.6);

  // --- Materials ---
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x0b1120,
    emissiveIntensity: 0.4,
    flatShading: true,
    roughness: 0.7,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x1e293b,
    emissiveIntensity: 0.35,
    flatShading: true,
    roughness: 0.3,
  });
  const platformMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.55,
    flatShading: true,
    roughness: 0.25,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xbef264,
    emissive: 0x84cc16,
    emissiveIntensity: 1.1,
    flatShading: true,
  });
  const blasterMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.85,
    flatShading: true,
  });
  const blasterAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xec4899,
    emissiveIntensity: 1.0,
    flatShading: true,
  });
  const playerBoltMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.2,
    flatShading: true,
  });
  const enemyBoltMat = new THREE.MeshStandardMaterial({
    color: 0xfda4af,
    emissive: 0xf43f5e,
    emissiveIntensity: 1.2,
    flatShading: true,
  });
  const swarmerMat = new THREE.MeshStandardMaterial({
    color: 0xfca5a5,
    emissive: 0xef4444,
    emissiveIntensity: 0.9,
    flatShading: true,
  });
  const shooterMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    emissive: 0xdb2777,
    emissiveIntensity: 0.95,
    flatShading: true,
  });
  const sniperMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xeab308,
    emissiveIntensity: 0.95,
    flatShading: true,
  });
  const splitterMat = new THREE.MeshStandardMaterial({
    color: 0xd8b4fe,
    emissive: 0x9333ea,
    emissiveIntensity: 0.9,
    flatShading: true,
  });
  const hudScoreMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.9,
    flatShading: true,
  });
  const hudWaveMat = new THREE.MeshStandardMaterial({
    color: 0xfce7f3,
    emissive: 0xec4899,
    emissiveIntensity: 0.9,
    flatShading: true,
  });

  const upgradeMatMap = {
    cyan: playerBoltMat,
    pink: shooterMat,
    red: swarmerMat,
    yellow: sniperMat,
    purple: splitterMat,
    lime: padMat,
  };

  // --- 5x3 Voxel Font ---
  const FONT = {
    '0': ['111', '101', '101', '101', '111'],
    '1': ['010', '110', '010', '010', '111'],
    '2': ['111', '001', '111', '100', '111'],
    '3': ['111', '001', '111', '001', '111'],
    '4': ['101', '101', '111', '001', '001'],
    '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'],
    '7': ['111', '001', '001', '001', '001'],
    '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '111'],
    S: ['111', '100', '111', '001', '111'],
    C: ['111', '100', '100', '100', '111'],
    O: ['111', '101', '101', '101', '111'],
    R: ['111', '101', '110', '101', '101'],
    E: ['111', '100', '111', '100', '111'],
    W: ['101', '101', '111', '111', '101'],
    A: ['010', '101', '111', '101', '101'],
    V: ['101', '101', '101', '101', '010'],
    U: ['101', '101', '101', '101', '111'],
    P: ['111', '101', '111', '100', '100'],
    G: ['111', '100', '101', '101', '111'],
    D: ['110', '101', '101', '101', '110'],
    H: ['101', '101', '111', '101', '101'],
  };

  let visorHudGroup = null;
  const visorCubes = [];

  function clearVisorHud() {
    if (!visorHudGroup) return;
    for (const m of visorCubes) visorHudGroup.remove(m);
    visorCubes.length = 0;
  }

  function addVisorString(str, startX, startY, startZ, step, mat) {
    if (!visorHudGroup) return;
    let cursorX = startX;
    for (const ch of str) {
      const glyph = FONT[ch];
      if (!glyph) {
        cursorX += step * 2.5;
        continue;
      }
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (glyph[r][c] !== '1') continue;
          const mesh = new THREE.Mesh(unitBox, mat);
          mesh.scale.set(step * 0.72, step * 0.72, step * 0.9);
          mesh.position.set(cursorX + c * step, startY + (4 - r) * step, startZ);
          visorHudGroup.add(mesh);
          visorCubes.push(mesh);
        }
      }
      cursorX += step * 4.0;
    }
  }

  function clearHudCubes() {
    for (const c of hudCubes) group.remove(c.mesh);
    hudCubes.length = 0;
  }

  function addVoxelString(str, startX, startY, startZ, step, mat) {
    let cursorX = startX;
    for (const ch of str) {
      const glyph = FONT[ch];
      if (!glyph) {
        cursorX += step * 2.5;
        continue;
      }
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (glyph[r][c] !== '1') continue;
          const mesh = new THREE.Mesh(unitBox, mat);
          mesh.scale.set(0.42, 0.42, 0.72);
          mesh.position.set(cursorX + c * step, startY + (4 - r) * step, startZ);
          group.add(mesh);
          hudCubes.push({
            mesh,
            homePos: mesh.position.clone(),
            homeScale: mesh.scale.clone(),
            homeRot: mesh.rotation.clone(),
            homeMat: mat,
          });
        }
      }
      cursorX += step * 4.1;
    }
  }

  let lastHudScore = -1;
  let lastHudWave = -1;
  let lastVisorHp = -1;

  function rebuildVisorHud(force = false) {
    const roundedHp = Math.max(0, Math.round(hp));
    if (!force && score === lastHudScore && wave === lastHudWave && roundedHp === lastVisorHp) return;
    lastVisorHp = roundedHp;

    clearVisorHud();
    if (!visorHudGroup || !cameraRef) return;

    const visorZ = -2.2;
    const halfH = Math.abs(visorZ) * Math.tan(((BASE_FOV / 2) * Math.PI) / 180);
    const halfW = halfH * (cameraRef.aspect || 1.77);
    const step = 0.044;

    const hpPct = maxHp > 0 ? roundedHp / maxHp : 0;
    const hpMat = hpPct > 0.55 ? padMat : hpPct > 0.28 ? sniperMat : swarmerMat;

    // Bottom-Left 3D Visor: HP label + 10-segment 3D voxel bar
    const leftX = -halfW * 0.86;
    const botY = -halfH * 0.66;
    addVisorString(`HP ${roundedHp}`, leftX, botY, visorZ, step, hpMat);
    const filled = Math.ceil(hpPct * 10);
    for (let i = 0; i < 10; i++) {
      const seg = new THREE.Mesh(unitBox, i < filled ? hpMat : floorMat);
      seg.scale.set(0.11, 0.09, 0.06);
      seg.position.set(leftX + 0.06 + i * 0.145, botY - 0.16, visorZ);
      visorHudGroup.add(seg);
      visorCubes.push(seg);
    }

    // Top-Left 3D Visor: WAVE (safely below top pill bar)
    const topY = halfH * 0.64;
    addVisorString(`W${String(wave).padStart(2, '0')}`, leftX, topY, visorZ, step, hudWaveMat);

    // Top-Right 3D Visor: SCORE (right-aligned)
    const scoreText = `S${String(score).padStart(4, '0')}`;
    const scoreW = scoreText.length * 4.0 * step;
    addVisorString(scoreText, halfW * 0.86 - scoreW, topY, visorZ, step, hudScoreMat);
  }

  function rebuildSkyHud(force = false) {
    rebuildVisorHud(force);
    if (!force && score === lastHudScore && wave === lastHudWave) return;
    lastHudScore = score;
    lastHudWave = wave;

    clearHudCubes();
    const scoreStr = String(score).padStart(4, '0');
    const waveStr = String(wave).padStart(2, '0');

    addVoxelString('SCORE', -14.5, 13.5, -ARENA_HALF - 4, 0.56, hudScoreMat);
    addVoxelString(scoreStr, -13.2, 9.8, -ARENA_HALF - 4, 0.62, hudScoreMat);

    addVoxelString('WAVE', 4.5, 13.5, -ARENA_HALF - 4, 0.56, hudWaveMat);
    addVoxelString(waveStr, 6.2, 9.8, -ARENA_HALF - 4, 0.62, hudWaveMat);
  }

  function hideUpgradeBar() {
    if (upgradeBarEl) {
      upgradeBarEl.remove();
      upgradeBarEl = null;
    }
  }

  function showUpgradeBar() {
    hideUpgradeBar();
    upgradeBarEl = document.createElement('div');
    upgradeBarEl.style.cssText =
      'position:fixed;bottom:28px;left:50%;transform:translateX(-50%);display:flex;gap:14px;z-index:30;pointer-events:auto;font-family:inherit;';

    currentChoices.forEach((upg, idx) => {
      const btn = document.createElement('button');
      const nextLv = stats[upg.id] + 1;
      btn.style.cssText = `background:rgba(13,17,23,0.9);border:2px solid ${upg.color};border-radius:12px;padding:12px 16px;color:#f0f6fc;cursor:pointer;min-width:195px;text-align:left;box-shadow:0 8px 24px rgba(0,0,0,0.45);transition:transform 0.12s ease;`;
      btn.innerHTML = `<div style="font-size:11px;font-weight:700;color:${upg.color};letter-spacing:0.06em;">[${idx + 1}] LV.${nextLv}</div><div style="font-size:15px;font-weight:800;margin:3px 0;">${upg.name}</div><div style="font-size:12px;color:#9da7b3;">${upg.desc}</div>`;
      btn.onmouseenter = () => {
        hoveredUpgrade = idx;
        btn.style.transform = 'translateY(-4px)';
      };
      btn.onmouseleave = () => {
        btn.style.transform = 'none';
      };
      btn.onclick = () => selectUpgrade(idx);
      upgradeBarEl.appendChild(btn);
    });

    document.body.appendChild(upgradeBarEl);
  }

  function updateHud() {
    if (!hudEl) return;
    if (gameOver) {
      hudEl.textContent = `DESTROYED! — Score: ${score} • Wave ${wave} • Space / Click to reform`;
    } else if (upgradePhase !== 'none') {
      hudEl.textContent = `WAVE ${wave} CLEARED! — Choose 1 of 3 random upgrades (Click 3D block, card, or press 1 / 2 / 3)`;
    } else {
      hudEl.textContent = `CUBE ARENA 3D • WASD Move • Click Shoot • Space Jump • Shift Dash`;
    }
  }

  function addStaticBlock(x, y, z, sx, sy, sz, mat, solid = false) {
    const mesh = new THREE.Mesh(unitBox, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    group.add(mesh);
    staticBlocks.push({
      mesh,
      homePos: mesh.position.clone(),
      homeScale: mesh.scale.clone(),
      homeRot: mesh.rotation.clone(),
      homeMat: mat,
      solid,
      minX: x - sx * 0.5,
      maxX: x + sx * 0.5,
      minZ: z - sz * 0.5,
      maxZ: z + sz * 0.5,
      topY: y + sy * 0.5,
    });
  }

  function buildArena() {
    addStaticBlock(0, -0.5, 0, ARENA_HALF * 2 + 2, 1, ARENA_HALF * 2 + 2, floorMat, false);

    const segStep = 7.5;
    for (let p = -ARENA_HALF + 3.5; p <= ARENA_HALF - 3.5; p += segStep) {
      addStaticBlock(p, 2.2, -ARENA_HALF, 6.8, 4.4, 1.4, wallMat, false);
      addStaticBlock(p, 2.2, ARENA_HALF, 6.8, 4.4, 1.4, wallMat, false);
      addStaticBlock(-ARENA_HALF, 2.2, p, 1.4, 4.4, 6.8, wallMat, false);
      addStaticBlock(ARENA_HALF, 2.2, p, 1.4, 4.4, 6.8, wallMat, false);
    }

    addStaticBlock(0, 1.0, 0, 7.0, 2.0, 7.0, platformMat, true);
    addStaticBlock(-10, 0.8, -10, 5.5, 1.6, 5.5, platformMat, true);
    addStaticBlock(10, 0.8, -10, 5.5, 1.6, 5.5, platformMat, true);
    addStaticBlock(-10, 0.8, 10, 5.5, 1.6, 5.5, platformMat, true);
    addStaticBlock(10, 0.8, 10, 5.5, 1.6, 5.5, platformMat, true);

    for (const cx of [-7.5, 7.5]) {
      for (const cz of [-7.5, 7.5]) {
        addStaticBlock(cx, 3.0, cz, 2.0, 6.0, 2.0, wallMat, true);
      }
    }

    for (const [jx, jz] of [
      [-15.5, -15.5],
      [15.5, -15.5],
      [-15.5, 15.5],
      [15.5, 15.5],
    ]) {
      const pad = new THREE.Mesh(padGeom, padMat);
      pad.position.set(jx, 0.12, jz);
      group.add(pad);
      jumpPads.push({ mesh: pad, x: jx, z: jz });
    }
  }

  function buildFPSRig() {
    blasterGroup = new THREE.Group();

    const body = new THREE.Mesh(unitBox, blasterMat);
    body.scale.set(0.18, 0.18, 0.65);
    body.position.set(0.32, -0.26, -0.58);
    blasterGroup.add(body);

    const barrel = new THREE.Mesh(unitBox, blasterAccentMat);
    barrel.scale.set(0.1, 0.1, 0.35);
    barrel.position.set(0.32, -0.22, -0.95);
    blasterGroup.add(barrel);

    crosshairGroup = new THREE.Group();
    for (const [cx, cy] of [
      [0.018, 0],
      [-0.018, 0],
      [0, 0.018],
      [0, -0.018],
    ]) {
      const dot = new THREE.Mesh(unitBox, blasterMat);
      dot.scale.set(0.006, 0.006, 0.006);
      dot.position.set(cx, cy, -0.75);
      crosshairGroup.add(dot);
    }
    blasterGroup.add(crosshairGroup);
    group.add(blasterGroup);

    visorHudGroup = new THREE.Group();
    group.add(visorHudGroup);
  }

  // --- Morph ALL Arena + HUD blocks into a crisp, uniform 3D Upgrade Menu ---
  function startUpgradeMenuMorph() {
    if (document.pointerLockElement) document.exitPointerLock();
    isFiring = false;
    upgradePhase = 'morphing_in';
    upgradeProgress = 0;
    hoveredUpgrade = -1;

    // Draw 3 random distinct upgrades from the 8-upgrade pool!
    currentChoices = [...UPGRADE_POOL].sort(() => Math.random() - 0.5).slice(0, 3);

    savedPx = px;
    savedPy = py;
    savedPz = pz;
    savedYaw = yaw;
    savedPitch = pitch;
    savedCamPos.copy(cameraRef.position);

    if (blasterGroup) blasterGroup.visible = false;
    if (visorHudGroup) visorHudGroup.visible = false;
    for (const pad of jumpPads) pad.mesh.visible = false;

    const targets = [];
    const word = 'UPGRADE';
    const titleStep = 0.68;
    let cx = -((word.length * 4 - 1) * titleStep) / 2;
    for (const ch of word) {
      const glyph = FONT[ch];
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (glyph[r][c] === '1') {
            targets.push({
              pos: new THREE.Vector3(cx + c * titleStep, 8.0 + (4 - r) * titleStep, 0),
              scale: new THREE.Vector3(0.54, 0.54, 0.54),
              mat: wallMat,
              upgradeIndex: -1,
            });
          }
        }
      }
      cx += 4 * titleStep;
    }

    const xs = [-7.8, 0, 7.8];
    const digitStep = 0.96;
    currentChoices.forEach((upg, idx) => {
      const glyph = FONT[String(idx + 1)];
      const mat = upgradeMatMap[upg.matKey] || playerBoltMat;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (glyph[r][c] === '1') {
            targets.push({
              pos: new THREE.Vector3(xs[idx] + (c - 1) * digitStep, 2.8 + (4 - r) * digitStep, 0),
              scale: new THREE.Vector3(0.84, 0.84, 0.84),
              mat,
              upgradeIndex: idx,
            });
          }
        }
      }
    });

    upgradeMenuTargets.length = 0;
    const allBlocks = [...staticBlocks, ...hudCubes];

    // Ensure enough uniform unitBox cubes so every target gets exactly 1 crisp cube!
    while (allBlocks.length + tempMenuCubes.length < targets.length) {
      const m = new THREE.Mesh(unitBox, wallMat);
      m.position.set(0, 4, -5);
      m.scale.set(0.01, 0.01, 0.01);
      group.add(m);
      tempMenuCubes.push({
        mesh: m,
        homePos: m.position.clone(),
        homeScale: new THREE.Vector3(0.001, 0.001, 0.001),
        homeRot: m.rotation.clone(),
        homeMat: wallMat,
      });
    }

    const combined = [...allBlocks, ...tempMenuCubes];
    combined.forEach((b, idx) => {
      if (idx < targets.length) {
        const t = targets[idx];
        b.mesh.material = t.mat;
        upgradeMenuTargets.push({
          mesh: b.mesh,
          startPos: b.mesh.position.clone(),
          startScale: b.mesh.scale.clone(),
          startRot: b.mesh.rotation.clone(),
          homePos: b.homePos.clone(),
          homeScale: b.homeScale.clone(),
          homeRot: b.homeRot.clone(),
          homeMat: b.homeMat,
          menuPos: t.pos.clone(),
          menuScale: t.scale.clone(),
          upgradeIndex: t.upgradeIndex,
        });
      } else {
        upgradeMenuTargets.push({
          mesh: b.mesh,
          startPos: b.mesh.position.clone(),
          startScale: b.mesh.scale.clone(),
          startRot: b.mesh.rotation.clone(),
          homePos: b.homePos.clone(),
          homeScale: b.homeScale.clone(),
          homeRot: b.homeRot.clone(),
          homeMat: b.homeMat,
          menuPos: b.homePos.clone(),
          menuScale: new THREE.Vector3(0.001, 0.001, 0.001),
          upgradeIndex: -1,
        });
      }
    });

    updateHud();
  }

  function selectUpgrade(index) {
    if (upgradePhase !== 'choosing') return;
    const picked = currentChoices[index];
    if (!picked) return;

    stats[picked.id] += 1;
    if (picked.id === 'armor') {
      maxHp += 35;
      hp = Math.min(maxHp, hp + 60);
    }

    hideUpgradeBar();
    upgradePhase = 'morphing_out';
    upgradeProgress = 0;
    hoveredUpgrade = -1;
    document.body.style.cursor = 'default';

    for (const u of upgradeMenuTargets) {
      u.startPos.copy(u.mesh.position);
      u.startScale.copy(u.mesh.scale);
      u.startRot.copy(u.mesh.rotation);
      u.mesh.material = u.homeMat;
    }

    wave += 1;
    hp = Math.min(maxHp, hp + 15);
    waveSpawnQueue = 5 + wave * 3;
    spawnTimer = 0.55;
    updateHud();
  }

  function spawnEnemy(typeOverride = null, posOverride = null) {
    let type = typeOverride;
    if (!type) {
      const r = Math.random();
      if (wave >= 3 && r < 0.22) type = 'splitter';
      else if (wave >= 2 && r < 0.45) type = 'sniper';
      else if (r < 0.72 || wave >= 2) type = Math.random() < 0.55 ? 'shooter' : 'swarmer';
      else type = 'swarmer';
    }

    let x, y, z;
    if (posOverride) {
      ({ x, y, z } = posOverride);
    } else {
      const edge = Math.floor(Math.random() * 4);
      const offset = (Math.random() - 0.5) * (ARENA_HALF * 1.6);
      if (edge === 0) {
        x = offset;
        z = -ARENA_HALF + 2.5;
      } else if (edge === 1) {
        x = offset;
        z = ARENA_HALF - 2.5;
      } else if (edge === 2) {
        x = -ARENA_HALF + 2.5;
        z = offset;
      } else {
        x = ARENA_HALF - 2.5;
        z = offset;
      }
      y = type === 'shooter' || type === 'sniper' ? 3.8 + Math.random() * 2.4 : type === 'splitter' ? 1.45 : 0.95;
    }

    const size = type === 'splitter' ? 2.4 : type === 'sniper' ? 1.45 : type === 'shooter' ? 1.55 : 1.3;
    const mat =
      type === 'splitter'
        ? splitterMat
        : type === 'sniper'
        ? sniperMat
        : type === 'shooter'
        ? shooterMat
        : swarmerMat;
    const mesh = new THREE.Mesh(unitBox, mat);
    mesh.scale.set(size, size, size);
    mesh.position.set(x, y, z);
    group.add(mesh);

    const hpScale = 1 + Math.floor((wave - 1) / 2);
    enemies.push({
      mesh,
      type,
      size,
      hp: (type === 'splitter' ? 5 : type === 'sniper' ? 3 : type === 'shooter' ? 2 : 1) + (hpScale - 1),
      speed:
        (type === 'swarmer' ? 7.8 : type === 'sniper' ? 6.2 : 4.8) + Math.min(5.5, wave * 0.55),
      fireTimer: 0.7 + Math.random() * 1.2,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      strafeTimer: 1.0 + Math.random() * 1.0,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  function spawnShards(x, y, z, mat, count = 8) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(shardGeom, mat);
      m.position.set(x, y, z);
      group.add(m);
      shards.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 18,
        vy: 4 + Math.random() * 12,
        vz: (Math.random() - 0.5) * 18,
        life: 0.75,
      });
    }
  }

  function firePlayerBolt() {
    if (!cameraRef || fireCooldown > 0 || upgradePhase !== 'none') return;
    fireCooldown = Math.max(0.045, 0.14 * Math.pow(0.78, stats.rapid));
    recoil = 0.08;

    const boltSpeed = 68 + stats.rapid * 11;
    const count = 1 + stats.spread * 2;
    const stepAngle = 0.055;

    for (let i = 0; i < count; i++) {
      const offsetIdx = i - (count - 1) / 2;
      const spreadQuat = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        offsetIdx * stepAngle
      );
      const q = cameraRef.quaternion.clone().multiply(spreadQuat);
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(q).normalize();

      const bolt = new THREE.Mesh(boltGeom, playerBoltMat);
      bolt.position.copy(cameraRef.position).addScaledVector(dir, 0.9);
      bolt.quaternion.copy(q);
      group.add(bolt);

      playerBolts.push({
        mesh: bolt,
        vx: dir.x * boltSpeed,
        vy: dir.y * boltSpeed,
        vz: dir.z * boltSpeed,
        pierceLeft: stats.pierce,
        hitSet: new Set(),
        life: 1.35,
      });
    }
  }

  function fireEnemyBolt(fromPos, dirVec, speed, mat = enemyBoltMat) {
    const eb = new THREE.Mesh(enemyBoltGeom, mat);
    eb.position.copy(fromPos);
    group.add(eb);
    enemyBolts.push({
      mesh: eb,
      vx: dirVec.x * speed,
      vy: dirVec.y * speed,
      vz: dirVec.z * speed,
      life: 2.8,
    });
  }

  function triggerGameOverExplosion() {
    if (document.pointerLockElement) document.exitPointerLock();
    hideUpgradeBar();
    explodingBlocks.length = 0;

    const pushBurst = (mesh, ephemeral, homePos = null, homeRot = null) => {
      const dx = mesh.position.x - px + (Math.random() - 0.5) * 3;
      const dy = mesh.position.y - py + 3 + Math.random() * 4;
      const dz = mesh.position.z - pz + (Math.random() - 0.5) * 3;
      const burst = 12 + Math.random() * 24;
      const len = Math.hypot(dx, dy, dz) || 1;
      explodingBlocks.push({
        mesh,
        ephemeral,
        homePos: homePos || mesh.position.clone(),
        homeRot: homeRot || mesh.rotation.clone(),
        vx: (dx / len) * burst,
        vy: (dy / len) * burst + 6,
        vz: (dz / len) * burst,
        rx: (Math.random() - 0.5) * 9,
        ry: (Math.random() - 0.5) * 9,
        rz: (Math.random() - 0.5) * 9,
      });
    };

    for (const s of staticBlocks) pushBurst(s.mesh, false, s.homePos, s.homeRot);
    for (const h of hudCubes) pushBurst(h.mesh, false, h.homePos, h.homeRot);
    for (const e of enemies) pushBurst(e.mesh, true);
    for (const b of playerBolts) pushBurst(b.mesh, true);
    for (const b of enemyBolts) pushBurst(b.mesh, true);
  }

  function startReform() {
    if (isReforming) return;
    isReforming = true;
    reformProgress = 0;
    for (const b of explodingBlocks) {
      b.startPos = b.mesh.position.clone();
      b.startRot = b.mesh.rotation.clone();
      b.targetPos = b.ephemeral ? new THREE.Vector3(0, -10, 0) : b.homePos.clone();
    }
  }

  function finishReform() {
    isReforming = false;
    for (const b of explodingBlocks) {
      if (b.ephemeral) group.remove(b.mesh);
      else {
        b.mesh.position.copy(b.homePos);
        b.mesh.rotation.copy(b.homeRot);
      }
    }
    explodingBlocks.length = 0;
    resetRun();
  }

  function clearTempMenuCubes() {
    for (const t of tempMenuCubes) group.remove(t.mesh);
    tempMenuCubes.length = 0;
  }

  function clearDynamic() {
    hideUpgradeBar();
    clearTempMenuCubes();
    for (const e of enemies) group.remove(e.mesh);
    enemies.length = 0;
    for (const b of playerBolts) group.remove(b.mesh);
    playerBolts.length = 0;
    for (const b of enemyBolts) group.remove(b.mesh);
    enemyBolts.length = 0;
    for (const s of shards) group.remove(s.mesh);
    shards.length = 0;
  }

  function resetRun() {
    clearDynamic();
    for (const s of staticBlocks) {
      s.mesh.position.copy(s.homePos);
      s.mesh.scale.copy(s.homeScale);
      s.mesh.rotation.copy(s.homeRot);
      s.mesh.material = s.homeMat;
    }
    for (const pad of jumpPads) pad.mesh.visible = true;

    px = 0;
    py = EYE_HEIGHT;
    pz = 14;
    vy = 0;
    onGround = true;
    yaw = 0;
    pitch = 0;
    maxHp = 100;
    hp = 100;
    for (const k of Object.keys(stats)) stats[k] = 0;
    upgradePhase = 'none';
    hoveredUpgrade = -1;
    dashCooldown = 0;
    dashTimer = 0;
    fireCooldown = 0;
    recoil = 0;
    isFiring = false;
    score = 0;
    wave = 1;
    waveSpawnQueue = 6;
    spawnTimer = 0.4;
    gameOver = false;

    rebuildSkyHud(true);

    if (cameraRef) {
      cameraRef.rotation.order = 'YXZ';
      cameraRef.fov = BASE_FOV;
      cameraRef.updateProjectionMatrix();
      cameraRef.position.set(px, py, pz);
      cameraRef.rotation.set(pitch, yaw, 0);
    }
    if (blasterGroup) blasterGroup.visible = true;
    updateHud();
  }

  function onKeyDown(e) {
    keys.add(e.code);
    if (gameOver && (e.code === 'Space' || e.code === 'Enter')) {
      startReform();
      return;
    }
    if (upgradePhase === 'choosing') {
      if (e.code === 'Digit1') { selectUpgrade(0); return; }
      if (e.code === 'Digit2') { selectUpgrade(1); return; }
      if (e.code === 'Digit3') { selectUpgrade(2); return; }
    }
    if (upgradePhase !== 'none') return;

    if (e.code === 'Space' && onGround && !gameOver && !isReforming) {
      e.preventDefault();
      onGround = false;
      vy = 14.5;
    }
    const cdLimit = Math.max(0.32, 0.85 * Math.pow(0.82, stats.speed));
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && dashCooldown <= 0 && !gameOver) {
      dashTimer = 0.16;
      dashCooldown = cdLimit;
      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      let mx = 0;
      let mz = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) { mx += forwardX; mz += forwardZ; }
      if (keys.has('KeyS') || keys.has('ArrowDown')) { mx -= forwardX; mz -= forwardZ; }
      if (keys.has('KeyD') || keys.has('ArrowRight')) { mx += rightX; mz += rightZ; }
      if (keys.has('KeyA') || keys.has('ArrowLeft')) { mx -= rightX; mz -= rightZ; }
      const len = Math.hypot(mx, mz);
      if (len > 0.01) {
        dashDirX = mx / len;
        dashDirZ = mz / len;
      } else {
        dashDirX = forwardX;
        dashDirZ = forwardZ;
      }
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onPointerMove(e) {
    pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;

    if (gameOver || isReforming || upgradePhase !== 'none') return;
    if (document.pointerLockElement) {
      yaw -= e.movementX * 0.0024;
      pitch = Math.max(-1.35, Math.min(1.35, pitch - e.movementY * 0.0024));
    } else if (e.buttons === 1 || e.buttons === 2) {
      yaw -= e.movementX * 0.004;
      pitch = Math.max(-1.35, Math.min(1.35, pitch - e.movementY * 0.004));
    }
  }

  function onPointerDown(e) {
    if (e.target.closest('button')) return;
    if (gameOver) {
      startReform();
      return;
    }
    if (upgradePhase === 'choosing') {
      if (hoveredUpgrade >= 0) selectUpgrade(hoveredUpgrade);
      return;
    }
    if (upgradePhase !== 'none') return;

    if (!document.pointerLockElement && document.body.requestPointerLock) {
      document.body.requestPointerLock();
    }
    isFiring = true;
    firePlayerBolt();
  }

  function onPointerUp() {
    isFiring = false;
  }

  function onResize() {
    rebuildVisorHud(true);
  }

  return {
    init(scene, camera, hud) {
      cameraRef = camera;
      hudEl = hud;
      scene.add(group);
      buildArena();
      buildFPSRig();
      resetRun();

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('resize', onResize);
    },

    update(dt) {
      // --- Morphing Arena -> 3D Upgrade Menu ---
      if (upgradePhase === 'morphing_in') {
        upgradeProgress = Math.min(1, upgradeProgress + dt / UPGRADE_MORPH_DURATION);
        const eased = 1 - Math.pow(1 - upgradeProgress, 3);
        for (const u of upgradeMenuTargets) {
          u.mesh.position.lerpVectors(u.startPos, u.menuPos, eased);
          u.mesh.scale.lerpVectors(u.startScale, u.menuScale, eased);
          u.mesh.rotation.set(
            u.startRot.x * (1 - eased),
            u.startRot.y * (1 - eased),
            u.startRot.z * (1 - eased)
          );
        }
        cameraRef.position.lerpVectors(savedCamPos, new THREE.Vector3(0, 5.2, 21), eased);
        cameraRef.lookAt(0, 4.8, 0);
        cameraRef.fov += (65 - cameraRef.fov) * Math.min(1, dt * 8);
        cameraRef.updateProjectionMatrix();

        if (upgradeProgress >= 1) {
          upgradePhase = 'choosing';
          showUpgradeBar();
        }
        return;
      }

      // --- Choosing Upgrade on 3D Menu ---
      if (upgradePhase === 'choosing') {
        cameraRef.position.set(0, 5.2, 21);
        cameraRef.lookAt(0, 4.8, 0);

        raycaster.setFromCamera(pointerNdc, cameraRef);
        const interactive = upgradeMenuTargets.filter((u) => u.upgradeIndex >= 0).map((u) => u.mesh);
        const hits = raycaster.intersectObjects(interactive, false);
        let nextHover = -1;
        if (hits.length > 0) {
          const hitObj = upgradeMenuTargets.find((u) => u.mesh === hits[0].object);
          if (hitObj) nextHover = hitObj.upgradeIndex;
        }
        if (nextHover !== hoveredUpgrade) {
          hoveredUpgrade = nextHover;
          document.body.style.cursor = hoveredUpgrade >= 0 ? 'pointer' : 'default';
        }

        const now = performance.now() * 0.004;
        for (const u of upgradeMenuTargets) {
          if (u.upgradeIndex < 0) continue;
          const isHov = u.upgradeIndex === hoveredUpgrade;
          const s = isHov ? 1.18 : 1.0;
          u.mesh.scale.set(u.menuScale.x * s, u.menuScale.y * s, u.menuScale.z * s);
          u.mesh.position.z = isHov ? 1.2 + Math.sin(now) * 0.2 : 0;
        }
        return;
      }

      // --- Morphing 3D Upgrade Menu -> Exact Original Arena & Player Position ---
      if (upgradePhase === 'morphing_out') {
        upgradeProgress = Math.min(1, upgradeProgress + dt / UPGRADE_MORPH_DURATION);
        const eased = 1 - Math.pow(1 - upgradeProgress, 3);
        for (const u of upgradeMenuTargets) {
          u.mesh.position.lerpVectors(u.startPos, u.homePos, eased);
          u.mesh.scale.lerpVectors(u.startScale, u.homeScale, eased);
          u.mesh.rotation.set(
            u.startRot.x * (1 - eased) + u.homeRot.x * eased,
            u.startRot.y * (1 - eased) + u.homeRot.y * eased,
            u.startRot.z * (1 - eased) + u.homeRot.z * eased
          );
        }
        cameraRef.position.lerpVectors(new THREE.Vector3(0, 5.2, 21), savedCamPos, eased);
        cameraRef.fov += (BASE_FOV - cameraRef.fov) * Math.min(1, dt * 8);
        cameraRef.updateProjectionMatrix();

        if (upgradeProgress >= 1) {
          clearTempMenuCubes();
          upgradePhase = 'none';
          px = savedPx;
          py = savedPy;
          pz = savedPz;
          yaw = savedYaw;
          pitch = savedPitch;
          cameraRef.position.set(px, py, pz);
          cameraRef.rotation.set(pitch, yaw, 0);
          cameraRef.fov = BASE_FOV;
          cameraRef.updateProjectionMatrix();
          for (const pad of jumpPads) pad.mesh.visible = true;
          if (blasterGroup) blasterGroup.visible = true;
          if (visorHudGroup) visorHudGroup.visible = true;
          rebuildSkyHud(true);
          updateHud();
        }
        return;
      }

      if (isReforming) {
        reformProgress = Math.min(1, reformProgress + dt / REFORM_DURATION);
        const eased = 1 - Math.pow(1 - reformProgress, 3);
        for (const b of explodingBlocks) {
          b.mesh.position.lerpVectors(b.startPos, b.targetPos, eased);
          b.mesh.rotation.set(
            b.startRot.x * (1 - eased) + b.homeRot.x * eased,
            b.startRot.y * (1 - eased) + b.homeRot.y * eased,
            b.startRot.z * (1 - eased) + b.homeRot.z * eased
          );
        }
        cameraRef.position.lerp(new THREE.Vector3(0, EYE_HEIGHT, 14), Math.min(1, dt * 8));
        cameraRef.fov += (BASE_FOV - cameraRef.fov) * Math.min(1, dt * 8);
        cameraRef.updateProjectionMatrix();
        if (reformProgress >= 1) finishReform();
        return;
      }

      if (gameOver) {
        if (blasterGroup) blasterGroup.visible = false;
        if (visorHudGroup) visorHudGroup.visible = false;
        for (const b of explodingBlocks) {
          b.vy -= 24 * dt;
          b.mesh.position.x += b.vx * dt;
          b.mesh.position.y += b.vy * dt;
          b.mesh.position.z += b.vz * dt;
          b.mesh.rotation.x += b.rx * dt;
          b.mesh.rotation.y += b.ry * dt;
          b.mesh.rotation.z += b.rz * dt;
        }
        return;
      }

      if (dashCooldown > 0) dashCooldown -= dt;
      if (fireCooldown > 0) fireCooldown -= dt;
      if (isFiring) firePlayerBolt();

      // --- FPS Movement + Dash ---
      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      let moveX = 0;
      let moveZ = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) { moveX += forwardX; moveZ += forwardZ; }
      if (keys.has('KeyS') || keys.has('ArrowDown')) { moveX -= forwardX; moveZ -= forwardZ; }
      if (keys.has('KeyD') || keys.has('ArrowRight')) { moveX += rightX; moveZ += rightZ; }
      if (keys.has('KeyA') || keys.has('ArrowLeft')) { moveX -= rightX; moveZ -= rightZ; }

      const moveSpeed = 13.5 * (1 + stats.speed * 0.2);
      if (dashTimer > 0) {
        dashTimer -= dt;
        px += dashDirX * 36 * dt;
        pz += dashDirZ * 36 * dt;
      } else {
        const len = Math.hypot(moveX, moveZ);
        if (len > 0.01) {
          px += (moveX / len) * moveSpeed * dt;
          pz += (moveZ / len) * moveSpeed * dt;
        }
      }

      const limit = ARENA_HALF - 1.3;
      px = Math.max(-limit, Math.min(limit, px));
      pz = Math.max(-limit, Math.min(limit, pz));

      let groundY = 0;
      for (const s of staticBlocks) {
        if (!s.solid) continue;
        if (px >= s.minX - 0.45 && px <= s.maxX + 0.45 && pz >= s.minZ - 0.45 && pz <= s.maxZ + 0.45) {
          if (py - EYE_HEIGHT >= s.topY - 0.75) {
            groundY = Math.max(groundY, s.topY);
          } else {
            const dxLeft = Math.abs(px - (s.minX - 0.45));
            const dxRight = Math.abs(px - (s.maxX + 0.45));
            const dzTop = Math.abs(pz - (s.minZ - 0.45));
            const dzBot = Math.abs(pz - (s.maxZ + 0.45));
            const m = Math.min(dxLeft, dxRight, dzTop, dzBot);
            if (m === dxLeft) px = s.minX - 0.45;
            else if (m === dxRight) px = s.maxX + 0.45;
            else if (m === dzTop) pz = s.minZ - 0.45;
            else pz = s.maxZ + 0.45;
          }
        }
      }

      for (const pad of jumpPads) {
        if (Math.hypot(px - pad.x, pz - pad.z) < 1.8 && py <= EYE_HEIGHT + 0.6) {
          onGround = false;
          vy = 23.5;
        }
      }

      if (!onGround || py > groundY + EYE_HEIGHT) {
        vy -= 36 * dt;
        py += vy * dt;
        if (py <= groundY + EYE_HEIGHT) {
          py = groundY + EYE_HEIGHT;
          vy = 0;
          onGround = true;
        }
      } else {
        py = groundY + EYE_HEIGHT;
      }

      const targetFov = dashTimer > 0 ? DASH_FOV : BASE_FOV;
      if (Math.abs(cameraRef.fov - targetFov) > 0.1) {
        cameraRef.fov += (targetFov - cameraRef.fov) * Math.min(1, dt * 12);
        cameraRef.updateProjectionMatrix();
      }
      cameraRef.position.set(px, py, pz);
      cameraRef.rotation.set(pitch, yaw, 0);

      recoil = Math.max(0, recoil - dt * 0.45);
      if (blasterGroup) {
        blasterGroup.position.copy(cameraRef.position);
        blasterGroup.quaternion.copy(cameraRef.quaternion);
        blasterGroup.translateZ(recoil);
      }
      if (visorHudGroup) {
        visorHudGroup.visible = true;
        visorHudGroup.position.copy(cameraRef.position);
        visorHudGroup.quaternion.copy(cameraRef.quaternion);
      }
      rebuildVisorHud(false);

      // --- Wave Spawning ---
      if (waveSpawnQueue > 0) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnEnemy();
          waveSpawnQueue -= 1;
          spawnTimer = Math.max(0.22, 0.8 - wave * 0.05);
        }
      } else if (enemies.length === 0) {
        startUpgradeMenuMorph();
        return;
      }

      // --- Player Bolts ---
      const dmg = 1 + stats.damage;
      for (let i = playerBolts.length - 1; i >= 0; i--) {
        const b = playerBolts[i];
        b.life -= dt;
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;

        let removeBolt = false;
        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          if (b.hitSet.has(e)) continue;
          if (b.mesh.position.distanceTo(e.mesh.position) < e.size * 0.85 + 0.35) {
            b.hitSet.add(e);
            e.hp -= dmg;
            spawnShards(b.mesh.position.x, b.mesh.position.y, b.mesh.position.z, e.mesh.material, 4);

            // Voxel Blast splash damage!
            if (stats.blast > 0) {
              const blastRad = 3.5 + stats.blast * 1.5;
              spawnShards(b.mesh.position.x, b.mesh.position.y, b.mesh.position.z, sniperMat, 6);
              for (let k = enemies.length - 1; k >= 0; k--) {
                if (k !== j && enemies[k].mesh.position.distanceTo(b.mesh.position) <= blastRad) {
                  enemies[k].hp -= Math.max(1, Math.floor(dmg * 0.8));
                }
              }
            }

            if (b.pierceLeft > 0) {
              b.pierceLeft -= 1;
            } else {
              removeBolt = true;
              break;
            }
          }
        }

        // Clean up any enemies killed directly or via splash
        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          if (e.hp <= 0) {
            const ex = e.mesh.position.x;
            const ey = e.mesh.position.y;
            const ez = e.mesh.position.z;
            spawnShards(ex, ey, ez, e.mesh.material, 10);
            group.remove(e.mesh);
            enemies.splice(j, 1);
            score += e.type === 'splitter' ? 60 : e.type === 'sniper' ? 45 : e.type === 'shooter' ? 30 : 15;
            if (stats.vamp > 0) hp = Math.min(maxHp, hp + stats.vamp * 6);
            if (e.type === 'splitter') {
              spawnEnemy('swarmer', { x: ex - 1.2, y: 0.9, z: ez });
              spawnEnemy('swarmer', { x: ex + 1.2, y: 0.9, z: ez });
            }
            rebuildSkyHud(false);
          }
        }

        if (
          removeBolt ||
          b.life <= 0 ||
          Math.abs(b.mesh.position.x) > ARENA_HALF ||
          Math.abs(b.mesh.position.z) > ARENA_HALF ||
          b.mesh.position.y < 0
        ) {
          group.remove(b.mesh);
          playerBolts.splice(i, 1);
        }
      }

      // --- Escalating Enemies ---
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        const dx = px - e.mesh.position.x;
        const dz = pz - e.mesh.position.z;
        const dist = Math.hypot(dx, dz) || 1;
        const nx = dx / dist;
        const nz = dz / dist;

        e.strafeTimer -= dt;
        if (e.strafeTimer <= 0) {
          e.strafeDir *= -1;
          e.strafeTimer = 0.65 + Math.random() * 0.9;
        }
        const strafeWeight =
          e.type === 'sniper' ? 0.95 : e.type === 'shooter' ? 0.72 : Math.min(0.55, (wave - 1) * 0.12);
        const sx = -nz * e.strafeDir * strafeWeight;
        const sz = nx * e.strafeDir * strafeWeight;

        const approachWeight = e.type === 'sniper' && dist < 12 ? -0.3 : 1.0;
        e.mesh.position.x += (nx * approachWeight + sx) * e.speed * dt;
        e.mesh.position.z += (nz * approachWeight + sz) * e.speed * dt;
        e.mesh.position.x = Math.max(-limit, Math.min(limit, e.mesh.position.x));
        e.mesh.position.z = Math.max(-limit, Math.min(limit, e.mesh.position.z));
        e.mesh.rotation.y += dt * (2.2 + wave * 0.25);

        if (e.type === 'shooter' || e.type === 'sniper') {
          e.mesh.position.y = 3.8 + Math.sin(performance.now() * 0.004 + e.bobOffset) * 0.95;
          e.fireTimer -= dt;
          if (e.fireTimer <= 0) {
            e.fireTimer = Math.max(0.65, (e.type === 'sniper' ? 1.55 : 1.9) - wave * 0.12);
            const aimDir = new THREE.Vector3(
              px - e.mesh.position.x,
              py - 0.25 - e.mesh.position.y,
              pz - e.mesh.position.z
            ).normalize();
            const projSpeed = 23 + wave * 2.4;

            if (wave >= 3 && e.type === 'shooter') {
              for (const ang of [-0.12, 0, 0.12]) {
                const d = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
                fireEnemyBolt(e.mesh.position, d, projSpeed);
              }
            } else {
              fireEnemyBolt(e.mesh.position, aimDir, projSpeed + (e.type === 'sniper' ? 8 : 0));
            }
          }
        } else if (e.type === 'splitter' && wave >= 3) {
          e.fireTimer -= dt;
          if (e.fireTimer <= 0) {
            e.fireTimer = Math.max(1.2, 2.4 - wave * 0.1);
            for (const ang of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
              fireEnemyBolt(e.mesh.position, new THREE.Vector3(Math.cos(ang), 0.06, Math.sin(ang)), 18 + wave * 1.5);
            }
          }
        }

        if (
          Math.hypot(px - e.mesh.position.x, py - 0.8 - e.mesh.position.y, pz - e.mesh.position.z) <
          e.size * 0.7 + 0.85
        ) {
          hp -= 35 * dt;
          if (hp <= 0) {
            hp = 0;
            gameOver = true;
            triggerGameOverExplosion();
            updateHud();
            return;
          }
        }
      }

      // --- Enemy Bolts ---
      for (let i = enemyBolts.length - 1; i >= 0; i--) {
        const eb = enemyBolts[i];
        eb.life -= dt;
        eb.mesh.position.x += eb.vx * dt;
        eb.mesh.position.y += eb.vy * dt;
        eb.mesh.position.z += eb.vz * dt;
        eb.mesh.rotation.x += dt * 6;
        eb.mesh.rotation.y += dt * 6;

        if (Math.hypot(eb.mesh.position.x - px, eb.mesh.position.y - (py - 0.3), eb.mesh.position.z - pz) < 1.05) {
          hp -= 15 + Math.min(10, wave);
          group.remove(eb.mesh);
          enemyBolts.splice(i, 1);
          if (hp <= 0) {
            hp = 0;
            gameOver = true;
            triggerGameOverExplosion();
            updateHud();
            return;
          }
          continue;
        }

        if (eb.life <= 0 || eb.mesh.position.y < 0) {
          group.remove(eb.mesh);
          enemyBolts.splice(i, 1);
        }
      }

      // --- Voxel Shards ---
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.life -= dt;
        s.vy -= 24 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y = Math.max(0.2, s.mesh.position.y + s.vy * dt);
        s.mesh.position.z += s.vz * dt;
        s.mesh.rotation.x += dt * 8;
        s.mesh.rotation.y += dt * 8;
        if (s.life <= 0) {
          group.remove(s.mesh);
          shards.splice(i, 1);
        }
      }

      updateHud();
    },

    dispose(scene) {
      if (document.pointerLockElement) document.exitPointerLock();
      hideUpgradeBar();
      document.body.style.cursor = 'default';
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      keys.clear();

      if (cameraRef) {
        cameraRef.rotation.order = 'XYZ';
        cameraRef.fov = 60;
        cameraRef.rotation.set(0, 0, 0);
        cameraRef.updateProjectionMatrix();
      }

      scene.remove(group);
      unitBox.dispose();
      boltGeom.dispose();
      enemyBoltGeom.dispose();
      shardGeom.dispose();
      padGeom.dispose();

      floorMat.dispose();
      wallMat.dispose();
      platformMat.dispose();
      padMat.dispose();
      blasterMat.dispose();
      blasterAccentMat.dispose();
      playerBoltMat.dispose();
      enemyBoltMat.dispose();
      swarmerMat.dispose();
      shooterMat.dispose();
      sniperMat.dispose();
      splitterMat.dispose();
      hudScoreMat.dispose();
      hudWaveMat.dispose();
    },
  };
}
