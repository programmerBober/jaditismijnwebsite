// Cube Arena 3D — Fast First-Person Voxel Shooter (Constant 3D Block Flow)

export function createCubeArena3DGame() {
  const ARENA_HALF = 22;
  const EYE_HEIGHT = 2.0;
  const BASE_FOV = 96;
  const DASH_FOV = 116;
  const REFORM_DURATION = 0.65;

  const group = new THREE.Group();
  const staticBlocks = []; // { mesh, homePos, homeRot, minX, maxX, minZ, maxZ, topY }
  const jumpPads = [];
  const enemies = [];
  const playerBolts = [];
  const enemyBolts = [];
  const shards = [];
  const hudCubes = [];
  const explodingBlocks = [];
  const keys = new Set();

  let cameraRef = null;
  let hudEl = null;
  let blasterGroup = null;
  let crosshairGroup = null;

  // Player FPS state
  let px = 0;
  let py = EYE_HEIGHT;
  let pz = 12;
  let vy = 0;
  let onGround = true;
  let yaw = 0;
  let pitch = 0;
  let hp = 100;
  let dashCooldown = 0;
  let dashTimer = 0;
  let dashDirX = 0;
  let dashDirZ = 0;
  let fireCooldown = 0;
  let recoil = 0;
  let isFiring = false;
  let damageFlash = 0;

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
  const enemyBoltGeom = new THREE.BoxGeometry(0.36, 0.36, 0.36);
  const shardGeom = new THREE.BoxGeometry(0.38, 0.38, 0.38);
  const hudCubeGeom = new THREE.BoxGeometry(0.42, 0.42, 0.72);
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

  // --- 5x3 Voxel Font for 3D Sky HUD ---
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
  };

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
          const mesh = new THREE.Mesh(hudCubeGeom, mat);
          mesh.position.set(cursorX + c * step, startY + (4 - r) * step, startZ);
          group.add(mesh);
          hudCubes.push({
            mesh,
            homePos: mesh.position.clone(),
            homeRot: mesh.rotation.clone(),
          });
        }
      }
      cursorX += step * 4.1;
    }
  }

  let lastHudScore = -1;
  let lastHudWave = -1;

  function rebuildSkyHud(force = false) {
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

  function updateHud() {
    if (!hudEl) return;
    if (gameOver) {
      hudEl.textContent = `DESTROYED! — Score: ${score} • Wave ${wave} • Space / Click to reform`;
    } else {
      const lockHint = document.pointerLockElement ? 'Mouse Aim' : 'Click to Lock Aim';
      hudEl.textContent = `CUBE ARENA 3D • HP: ${Math.max(0, Math.round(hp))} • Wave: ${wave} • Score: ${score} • ${lockHint} • WASD + Space + Shift Dash`;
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
      homeRot: mesh.rotation.clone(),
      solid,
      minX: x - sx * 0.5,
      maxX: x + sx * 0.5,
      minZ: z - sz * 0.5,
      maxZ: z + sz * 0.5,
      topY: y + sy * 0.5,
    });
  }

  function buildArena() {
    // 4x4 tiled floor deck
    addStaticBlock(0, -0.5, 0, ARENA_HALF * 2 + 2, 1, ARENA_HALF * 2 + 2, floorMat, false);

    // Perimeter cube walls (segmented into glowing blocks for explosion!)
    const segStep = 7.5;
    for (let p = -ARENA_HALF + 3.5; p <= ARENA_HALF - 3.5; p += segStep) {
      addStaticBlock(p, 2.2, -ARENA_HALF, 6.8, 4.4, 1.4, wallMat, false);
      addStaticBlock(p, 2.2, ARENA_HALF, 6.8, 4.4, 1.4, wallMat, false);
      addStaticBlock(-ARENA_HALF, 2.2, p, 1.4, 4.4, 6.8, wallMat, false);
      addStaticBlock(ARENA_HALF, 2.2, p, 1.4, 4.4, 6.8, wallMat, false);
    }

    // Multi-level stepped 3D platforms + cover pillars
    addStaticBlock(0, 1.0, 0, 7.0, 2.0, 7.0, platformMat, true);
    addStaticBlock(-10, 0.8, -10, 5.5, 1.6, 5.5, platformMat, true);
    addStaticBlock(10, 0.8, -10, 5.5, 1.6, 5.5, platformMat, true);
    addStaticBlock(-10, 0.8, 10, 5.5, 1.6, 5.5, platformMat, true);
    addStaticBlock(10, 0.8, 10, 5.5, 1.6, 5.5, platformMat, true);

    // Tall corner cover pillars
    for (const cx of [-7.5, 7.5]) {
      for (const cz of [-7.5, 7.5]) {
        addStaticBlock(cx, 3.0, cz, 2.0, 6.0, 2.0, wallMat, true);
      }
    }

    // 4 glowing electric-lime Jump Pads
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

    // Tiny 3D voxel crosshair right in front of the camera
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
  }

  function spawnEnemy(typeOverride = null, posOverride = null) {
    let type = typeOverride;
    if (!type) {
      const r = Math.random();
      if (wave >= 3 && r < 0.22) type = 'splitter';
      else if (wave >= 2 && r < 0.55) type = 'shooter';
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
      y = type === 'shooter' ? 3.8 + Math.random() * 2.2 : type === 'splitter' ? 1.4 : 0.9;
    }

    const size = type === 'splitter' ? 2.4 : type === 'shooter' ? 1.5 : 1.3;
    const mat =
      type === 'splitter' ? splitterMat : type === 'shooter' ? shooterMat : swarmerMat;
    const mesh = new THREE.Mesh(unitBox, mat);
    mesh.scale.set(size, size, size);
    mesh.position.set(x, y, z);
    group.add(mesh);

    enemies.push({
      mesh,
      type,
      size,
      hp: type === 'splitter' ? 5 : type === 'shooter' ? 2 : 1,
      speed: type === 'swarmer' ? 7.5 + wave * 0.45 : type === 'shooter' ? 4.5 : 4.2,
      fireTimer: 1.0 + Math.random() * 1.4,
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
    if (!cameraRef || fireCooldown > 0) return;
    fireCooldown = 0.13;
    recoil = 0.08;

    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cameraRef.quaternion).normalize();
    const bolt = new THREE.Mesh(boltGeom, playerBoltMat);
    bolt.position.copy(cameraRef.position).addScaledVector(dir, 0.9);
    bolt.quaternion.copy(cameraRef.quaternion);
    group.add(bolt);

    playerBolts.push({
      mesh: bolt,
      vx: dir.x * 68,
      vy: dir.y * 68,
      vz: dir.z * 68,
      life: 1.3,
    });
  }

  function triggerGameOverExplosion() {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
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

  function clearDynamic() {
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
      s.mesh.rotation.copy(s.homeRot);
    }

    px = 0;
    py = EYE_HEIGHT;
    pz = 14;
    vy = 0;
    onGround = true;
    yaw = 0;
    pitch = 0;
    hp = 100;
    dashCooldown = 0;
    dashTimer = 0;
    fireCooldown = 0;
    recoil = 0;
    isFiring = false;
    damageFlash = 0;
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
    if (e.code === 'Space' && onGround && !gameOver && !isReforming) {
      e.preventDefault();
      onGround = false;
      vy = 14.5;
    }
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && dashCooldown <= 0 && !gameOver) {
      dashTimer = 0.16;
      dashCooldown = 0.85;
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
    if (gameOver || isReforming) return;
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
    if (!document.pointerLockElement && document.body.requestPointerLock) {
      document.body.requestPointerLock();
    }
    isFiring = true;
    firePlayerBolt();
  }

  function onPointerUp() {
    isFiring = false;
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
    },

    update(dt) {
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

      // --- Timers ---
      if (dashCooldown > 0) dashCooldown -= dt;
      if (fireCooldown > 0) fireCooldown -= dt;
      if (damageFlash > 0) damageFlash -= dt;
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

      if (dashTimer > 0) {
        dashTimer -= dt;
        px += dashDirX * 36 * dt;
        pz += dashDirZ * 36 * dt;
      } else {
        const len = Math.hypot(moveX, moveZ);
        if (len > 0.01) {
          px += (moveX / len) * 13.5 * dt;
          pz += (moveZ / len) * 13.5 * dt;
        }
      }

      // Clamp to perimeter walls
      const limit = ARENA_HALF - 1.3;
      px = Math.max(-limit, Math.min(limit, px));
      pz = Math.max(-limit, Math.min(limit, pz));

      // Ground & Platform height check
      let groundY = 0;
      for (const s of staticBlocks) {
        if (!s.solid) continue;
        if (px >= s.minX - 0.45 && px <= s.maxX + 0.45 && pz >= s.minZ - 0.45 && pz <= s.maxZ + 0.45) {
          if (py - EYE_HEIGHT >= s.topY - 0.75) {
            groundY = Math.max(groundY, s.topY);
          } else {
            // Simple horizontal push-out from solid pillars/platforms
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

      // Jump pads
      for (const pad of jumpPads) {
        if (Math.hypot(px - pad.x, pz - pad.z) < 1.8 && py <= EYE_HEIGHT + 0.6) {
          onGround = false;
          vy = 23.5;
        }
      }

      // Vertical physics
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

      // Camera & Blaster sync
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

      // --- Wave Spawning ---
      if (waveSpawnQueue > 0) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnEnemy();
          waveSpawnQueue -= 1;
          spawnTimer = Math.max(0.25, 0.85 - wave * 0.05);
        }
      } else if (enemies.length === 0) {
        wave += 1;
        hp = Math.min(100, hp + 20);
        waveSpawnQueue = 5 + wave * 2;
        spawnTimer = 0.6;
        rebuildSkyHud(true);
      }

      // --- Player Bolts ---
      for (let i = playerBolts.length - 1; i >= 0; i--) {
        const b = playerBolts[i];
        b.life -= dt;
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;

        let hit = false;
        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          const dist = b.mesh.position.distanceTo(e.mesh.position);
          if (dist < e.size * 0.85 + 0.35) {
            e.hp -= 1;
            hit = true;
            spawnShards(b.mesh.position.x, b.mesh.position.y, b.mesh.position.z, e.mesh.material, 4);
            if (e.hp <= 0) {
              const ex = e.mesh.position.x;
              const ey = e.mesh.position.y;
              const ez = e.mesh.position.z;
              spawnShards(ex, ey, ez, e.mesh.material, 10);
              group.remove(e.mesh);
              enemies.splice(j, 1);
              score += e.type === 'splitter' ? 50 : e.type === 'shooter' ? 30 : 15;
              if (e.type === 'splitter') {
                spawnEnemy('swarmer', { x: ex - 1.2, y: 0.9, z: ez });
                spawnEnemy('swarmer', { x: ex + 1.2, y: 0.9, z: ez });
              }
              rebuildSkyHud(false);
            }
            break;
          }
        }

        if (
          hit ||
          b.life <= 0 ||
          Math.abs(b.mesh.position.x) > ARENA_HALF ||
          Math.abs(b.mesh.position.z) > ARENA_HALF ||
          b.mesh.position.y < 0
        ) {
          group.remove(b.mesh);
          playerBolts.splice(i, 1);
        }
      }

      // --- Enemies ---
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        const dx = px - e.mesh.position.x;
        const dz = pz - e.mesh.position.z;
        const dist = Math.hypot(dx, dz) || 1;
        e.mesh.position.x += (dx / dist) * e.speed * dt;
        e.mesh.position.z += (dz / dist) * e.speed * dt;
        e.mesh.rotation.y += dt * 2.2;
        if (e.type === 'shooter') {
          e.mesh.position.y = 3.8 + Math.sin(performance.now() * 0.004 + e.bobOffset) * 0.8;
          e.fireTimer -= dt;
          if (e.fireTimer <= 0) {
            e.fireTimer = Math.max(1.0, 2.2 - wave * 0.1);
            const dir = new THREE.Vector3(
              px - e.mesh.position.x,
              py - 0.3 - e.mesh.position.y,
              pz - e.mesh.position.z
            ).normalize();
            const eb = new THREE.Mesh(enemyBoltGeom, enemyBoltMat);
            eb.position.copy(e.mesh.position);
            group.add(eb);
            enemyBolts.push({
              mesh: eb,
              vx: dir.x * 22,
              vy: dir.y * 22,
              vz: dir.z * 22,
              life: 2.5,
            });
          }
        }

        // Melee contact damage
        if (
          Math.hypot(px - e.mesh.position.x, py - 0.8 - e.mesh.position.y, pz - e.mesh.position.z) <
          e.size * 0.7 + 0.85
        ) {
          hp -= 35 * dt;
          damageFlash = 0.2;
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
          hp -= 16;
          damageFlash = 0.25;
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
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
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
      hudCubeGeom.dispose();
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
      splitterMat.dispose();
      hudScoreMat.dispose();
      hudWaveMat.dispose();
    },
  };
}
