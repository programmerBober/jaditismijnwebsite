// Neon Racer 3D — High-FOV, ultra-fast 3D endless neon highway racer (Constant 3D Block Flow)

export function createNeonRacer3DGame() {
  const TRACK_HALF_W = 8.4;
  const LANE_STEP = 3.2;
  const LANES = [-2, -1, 0, 1, 2]; // x = -6.4, -3.2, 0, 3.2, 6.4
  const BASE_FOV = 114;
  const MAX_FOV = 135;
  const BASE_SPEED = 64;
  const MAX_SPEED = 148;
  const REFORM_DURATION = 0.65;

  const group = new THREE.Group();
  const roadSegments = [];
  const railBlocks = [];
  const archPillars = [];
  const speedStreaks = [];
  const obstacles = [];
  const boostPads = [];
  const ramps = [];
  const explodingBlocks = [];
  const hudCubes = [];
  const keys = new Set();

  let cameraRef = null;
  let hudEl = null;
  let racerGroup = null;
  let thrusterLeft = null;
  let thrusterRight = null;

  let playerX = 0;
  let targetX = 0;
  let playerY = 0.7;
  let playerVy = 0;
  let onGround = true;
  let shipRoll = 0;
  let shipPitch = 0;

  let speed = BASE_SPEED;
  let overdriveTimer = 0;
  let turboEnergy = 100;
  let isTurbo = false;
  let score = 0;
  let distScore = 0;
  let spawnTimer = 0.55;
  let gameOver = false;
  let isReforming = false;
  let reformProgress = 0;
  let nearMissFlash = 0;

  // --- Shared Geometries (Pure 3D Blocks + Play-wedge nose) ---
  const noseGeom = new THREE.ConeGeometry(0.95, 2.3, 3);
  noseGeom.rotateX(-Math.PI / 2);
  const blockUnitGeom = new THREE.BoxGeometry(1, 1, 1);
  const deckGeom = new THREE.BoxGeometry(TRACK_HALF_W * 2, 0.5, 9.6);
  const laneDashGeom = new THREE.BoxGeometry(0.18, 0.08, 4.2);
  const railGeom = new THREE.BoxGeometry(0.65, 0.85, 6.5);
  const pillarGeom = new THREE.BoxGeometry(1.1, 16, 1.1);
  const streakGeom = new THREE.BoxGeometry(0.14, 0.14, 5.2);
  const lowBarrierGeom = new THREE.BoxGeometry(2.7, 1.35, 1.6);
  const tallBarrierGeom = new THREE.BoxGeometry(2.7, 3.3, 1.6);
  const padGeom = new THREE.BoxGeometry(2.5, 0.16, 4.4);
  const rampGeom = new THREE.BoxGeometry(2.7, 0.75, 4.8);
  const hudCubeGeom = new THREE.BoxGeometry(0.36, 0.36, 0.65);

  // --- Neon Materials ---
  const racerMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.95,
    flatShading: true,
    roughness: 0.2,
  });
  const thrusterMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xec4899,
    emissiveIntensity: 1.15,
    flatShading: true,
    roughness: 0.2,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x091024,
    emissiveIntensity: 0.35,
    flatShading: true,
    roughness: 0.65,
  });
  const laneDashMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.75,
    flatShading: true,
    roughness: 0.3,
  });
  const railCyanMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.9,
    flatShading: true,
    roughness: 0.25,
  });
  const railMagentaMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    emissive: 0xdb2777,
    emissiveIntensity: 0.9,
    flatShading: true,
    roughness: 0.25,
  });
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    emissive: 0x4338ca,
    emissiveIntensity: 0.55,
    flatShading: true,
    roughness: 0.35,
  });
  const streakMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.0,
    flatShading: true,
  });
  const lowBarrierMat = new THREE.MeshStandardMaterial({
    color: 0xfda4af,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.95,
    flatShading: true,
    roughness: 0.25,
  });
  const tallBarrierMat = new THREE.MeshStandardMaterial({
    color: 0xf0abfc,
    emissive: 0xc026d3,
    emissiveIntensity: 0.95,
    flatShading: true,
    roughness: 0.25,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xbef264,
    emissive: 0x84cc16,
    emissiveIntensity: 1.1,
    flatShading: true,
    roughness: 0.2,
  });
  const rampMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xeab308,
    emissiveIntensity: 0.95,
    flatShading: true,
    roughness: 0.25,
  });
  const hudScoreMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.85,
    flatShading: true,
  });
  const hudSpeedMat = new THREE.MeshStandardMaterial({
    color: 0xfce7f3,
    emissive: 0xec4899,
    emissiveIntensity: 0.9,
    flatShading: true,
  });

  // --- 5x3 Voxel Font for 3D Extruded Sky HUD ---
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
    P: ['111', '101', '111', '100', '100'],
    D: ['110', '101', '101', '101', '110'],
  };

  function clearHudCubes() {
    for (const c of hudCubes) group.remove(c.mesh);
    hudCubes.length = 0;
  }

  function addVoxelString(str, startX, startY, startZ, step, mat, yaw = 0) {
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
          const lx = cursorX + c * step;
          const ly = startY + (4 - r) * step;
          // Slight 3D arc curvature around the highway
          const lz = startZ + Math.abs(lx) * 0.14;
          mesh.position.set(lx, ly, lz);
          mesh.rotation.y = yaw;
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
  let lastHudKmh = -1;

  function rebuildSkyHud(force = false) {
    const kmh = Math.round(speed * 3.4);
    if (!force && score === lastHudScore && Math.abs(kmh - lastHudKmh) < 4) return;
    lastHudScore = score;
    lastHudKmh = kmh;

    clearHudCubes();
    const scoreStr = String(score).padStart(4, '0');
    const spdStr = String(kmh).padStart(3, '0');

    // Left 3D sky cluster: SCORE + value
    addVoxelString('SCORE', -16.5, 13.8, -36, 0.5, hudScoreMat, 0.18);
    addVoxelString(scoreStr, -15.6, 10.6, -35.5, 0.56, hudScoreMat, 0.18);

    // Right 3D sky cluster: SPD + km/h value
    addVoxelString('SPD', 7.2, 13.8, -36, 0.5, hudSpeedMat, -0.18);
    addVoxelString(spdStr, 6.8, 10.6, -35.5, 0.56, hudSpeedMat, -0.18);
  }

  function updateHud() {
    if (!hudEl) return;
    const kmh = Math.round(speed * 3.4);
    if (gameOver) {
      hudEl.textContent = `WIPED OUT! — Score: ${score} • Top Speed: ${kmh} km/h • Space / Click to retry`;
    } else {
      const turboPct = Math.round(turboEnergy);
      const boostTag = overdriveTimer > 0 ? 'OVERDRIVE!' : isTurbo ? 'TURBO!' : `Turbo ${turboPct}%`;
      hudEl.textContent = `NEON RACER 3D • Score: ${score} • ${kmh} km/h • ${boostTag} • A/D/Mouse + Space Jump + Shift Turbo`;
    }
  }

  function buildRacer() {
    racerGroup = new THREE.Group();

    const nose = new THREE.Mesh(noseGeom, racerMat);
    nose.scale.set(1.05, 0.48, 1.15);
    nose.position.set(0, 0, -0.2);
    racerGroup.add(nose);

    const chassis = new THREE.Mesh(blockUnitGeom, racerMat);
    chassis.scale.set(1.2, 0.42, 1.3);
    chassis.position.set(0, -0.04, 0.55);
    racerGroup.add(chassis);

    const wingL = new THREE.Mesh(blockUnitGeom, railCyanMat);
    wingL.scale.set(0.9, 0.16, 0.85);
    wingL.position.set(-0.95, -0.08, 0.45);
    racerGroup.add(wingL);

    const wingR = new THREE.Mesh(blockUnitGeom, railCyanMat);
    wingR.scale.set(0.9, 0.16, 0.85);
    wingR.position.set(0.95, -0.08, 0.45);
    racerGroup.add(wingR);

    thrusterLeft = new THREE.Mesh(blockUnitGeom, thrusterMat);
    thrusterLeft.scale.set(0.32, 0.28, 0.55);
    thrusterLeft.position.set(-0.4, -0.02, 1.3);
    racerGroup.add(thrusterLeft);

    thrusterRight = new THREE.Mesh(blockUnitGeom, thrusterMat);
    thrusterRight.scale.set(0.32, 0.28, 0.55);
    thrusterRight.position.set(0.4, -0.02, 1.3);
    racerGroup.add(thrusterRight);

    group.add(racerGroup);
  }

  function buildTrackScenery() {
    // 18 continuous 3D road deck segments + lane dividers
    for (let i = 0; i < 18; i++) {
      const z = 10 - i * 10;
      const seg = new THREE.Group();
      const deck = new THREE.Mesh(deckGeom, deckMat);
      deck.position.set(0, -0.25, 0);
      seg.add(deck);

      for (const lx of [-4.8, -1.6, 1.6, 4.8]) {
        const dash = new THREE.Mesh(laneDashGeom, laneDashMat);
        dash.position.set(lx, 0.04, 0);
        seg.add(dash);
      }

      seg.position.z = z;
      group.add(seg);
      roadSegments.push(seg);
    }

    // Neon guard-rail blocks along both sides
    for (let i = 0; i < 24; i++) {
      const z = 8 - i * 7.5;
      const mat = i % 2 === 0 ? railCyanMat : railMagentaMat;
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(railGeom, mat);
        rail.position.set(side * (TRACK_HALF_W + 0.45), 0.42, z);
        group.add(rail);
        railBlocks.push({ mesh: rail, side, baseZ: z });
      }
    }

    // Tall 3D neon parallax skyline pillars
    for (let i = 0; i < 12; i++) {
      const z = 0 - i * 15;
      for (const side of [-1, 1]) {
        const pillar = new THREE.Mesh(pillarGeom, pillarMat);
        pillar.position.set(side * (TRACK_HALF_W + 6.5), 6.5, z);
        group.add(pillar);
        archPillars.push({ mesh: pillar, side, baseZ: z });
      }
    }

    // High-speed 3D voxel streaks
    for (let i = 0; i < 28; i++) {
      const s = new THREE.Mesh(streakGeom, streakMat);
      s.position.set(
        (Math.random() - 0.5) * 26,
        1.2 + Math.random() * 11,
        -Math.random() * 140
      );
      group.add(s);
      speedStreaks.push(s);
    }
  }

  function spawnWave(zPos = -145) {
    // Pick 1..3 obstacle lanes, leaving at least 2 open or jumpable
    const shuffled = [...LANES].sort(() => Math.random() - 0.5);
    const numBlocks = score > 250 ? (Math.random() < 0.5 ? 3 : 2) : Math.random() < 0.55 ? 2 : 1;
    const blocked = new Set(shuffled.slice(0, numBlocks));

    for (const lane of blocked) {
      const isLow = Math.random() < 0.45;
      const mesh = new THREE.Mesh(
        isLow ? lowBarrierGeom : tallBarrierGeom,
        isLow ? lowBarrierMat : tallBarrierMat
      );
      mesh.position.set(lane * LANE_STEP, isLow ? 0.68 : 1.65, zPos);
      group.add(mesh);
      obstacles.push({
        mesh,
        laneX: lane * LANE_STEP,
        isLow,
        height: isLow ? 1.35 : 3.3,
        passed: false,
      });
    }

    // Open lanes can spawn a boost pad or jump ramp!
    const openLanes = LANES.filter((l) => !blocked.has(l));
    if (openLanes.length > 0 && Math.random() < 0.65) {
      const pick = openLanes[Math.floor(Math.random() * openLanes.length)];
      if (Math.random() < 0.62) {
        const pad = new THREE.Mesh(padGeom, padMat);
        pad.position.set(pick * LANE_STEP, 0.09, zPos - 4);
        group.add(pad);
        boostPads.push({ mesh: pad, laneX: pick * LANE_STEP, hit: false });
      } else {
        const ramp = new THREE.Mesh(rampGeom, rampMat);
        ramp.position.set(pick * LANE_STEP, 0.35, zPos - 5);
        ramp.rotation.x = 0.24;
        group.add(ramp);
        ramps.push({ mesh: ramp, laneX: pick * LANE_STEP, hit: false });
      }
    }
  }

  function clearDynamicEntities() {
    for (const o of obstacles) group.remove(o.mesh);
    obstacles.length = 0;
    for (const p of boostPads) group.remove(p.mesh);
    boostPads.length = 0;
    for (const r of ramps) group.remove(r.mesh);
    ramps.length = 0;
    for (const b of explodingBlocks) {
      if (b.ephemeral) group.remove(b.mesh);
    }
    explodingBlocks.length = 0;
  }

  function triggerExplosion() {
    explodingBlocks.length = 0;

    const pushBurst = (mesh, ephemeral, homePos = null, homeRot = null) => {
      const dx = mesh.position.x - playerX + (Math.random() - 0.5) * 4;
      const dy = mesh.position.y - playerY + 2 + Math.random() * 4;
      const dz = (Math.random() - 0.4) * 32;
      const burst = 14 + Math.random() * 26;
      const len = Math.hypot(dx, dy) || 1;
      explodingBlocks.push({
        mesh,
        ephemeral,
        homePos: homePos || mesh.position.clone(),
        homeRot: homeRot || mesh.rotation.clone(),
        vx: (dx / len) * burst,
        vy: (dy / len) * burst + 6,
        vz: dz,
        rx: (Math.random() - 0.5) * 11,
        ry: (Math.random() - 0.5) * 11,
        rz: (Math.random() - 0.5) * 11,
      });
    };

    for (const o of obstacles) pushBurst(o.mesh, true);
    for (const p of boostPads) pushBurst(p.mesh, true);
    for (const r of ramps) pushBurst(r.mesh, true);
    for (const rb of railBlocks) pushBurst(rb.mesh, false, rb.mesh.position.clone(), rb.mesh.rotation.clone());
    for (const h of hudCubes) pushBurst(h.mesh, false, h.homePos.clone(), h.homeRot.clone());
  }

  function startReform() {
    if (isReforming) return;
    isReforming = true;
    reformProgress = 0;
    for (const b of explodingBlocks) {
      b.startPos = b.mesh.position.clone();
      b.startRot = b.mesh.rotation.clone();
      if (b.ephemeral) {
        b.targetPos = new THREE.Vector3(b.startPos.x * 0.2, -3, -150);
      } else {
        b.targetPos = b.homePos.clone();
      }
    }
  }

  function finishReform() {
    isReforming = false;
    for (const b of explodingBlocks) {
      if (b.ephemeral) {
        group.remove(b.mesh);
      } else {
        b.mesh.position.copy(b.homePos);
        b.mesh.rotation.copy(b.homeRot);
      }
    }
    explodingBlocks.length = 0;
    resetRun();
  }

  function resetRun() {
    clearDynamicEntities();

    for (let i = 0; i < roadSegments.length; i++) {
      roadSegments[i].position.z = 10 - i * 10;
    }
    for (const rb of railBlocks) {
      rb.mesh.position.set(rb.side * (TRACK_HALF_W + 0.45), 0.42, rb.baseZ);
      rb.mesh.rotation.set(0, 0, 0);
    }
    for (const ap of archPillars) {
      ap.mesh.position.set(ap.side * (TRACK_HALF_W + 6.5), 6.5, ap.baseZ);
      ap.mesh.rotation.set(0, 0, 0);
    }

    playerX = 0;
    targetX = 0;
    playerY = 0.7;
    playerVy = 0;
    onGround = true;
    shipRoll = 0;
    shipPitch = 0;
    speed = BASE_SPEED;
    overdriveTimer = 0;
    turboEnergy = 100;
    isTurbo = false;
    score = 0;
    distScore = 0;
    spawnTimer = 0.45;
    gameOver = false;
    nearMissFlash = 0;

    spawnWave(-125);
    rebuildSkyHud(true);

    if (racerGroup) {
      racerGroup.position.set(0, playerY, 0);
      racerGroup.rotation.set(0, 0, 0);
    }
    if (cameraRef) {
      cameraRef.fov = BASE_FOV;
      cameraRef.updateProjectionMatrix();
      cameraRef.position.set(0, 3.2, 5.4);
      cameraRef.lookAt(0, 1.1, -36);
    }
    updateHud();
  }

  function triggerJump() {
    if (gameOver || isReforming || !onGround) return;
    onGround = false;
    playerVy = 17.5;
  }

  function onKeyDown(e) {
    keys.add(e.code);
    if (gameOver && (e.code === 'Space' || e.code === 'Enter')) {
      startReform();
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      triggerJump();
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onPointerMove(e) {
    if (gameOver || isReforming) return;
    if (keys.has('KeyA') || keys.has('ArrowLeft') || keys.has('KeyD') || keys.has('ArrowRight')) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    targetX = Math.max(-TRACK_HALF_W + 1.1, Math.min(TRACK_HALF_W - 1.1, nx * TRACK_HALF_W));
  }

  function onPointerDown(e) {
    if (e.target.closest('button')) return;
    if (gameOver) {
      startReform();
      return;
    }
    triggerJump();
  }

  return {
    init(scene, camera, hud) {
      cameraRef = camera;
      hudEl = hud;
      scene.add(group);
      buildTrackScenery();
      buildRacer();
      resetRun();

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerdown', onPointerDown);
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
        racerGroup.position.lerp(new THREE.Vector3(0, 0.7, 0), Math.min(1, dt * 10));
        racerGroup.rotation.set(0, 0, 0);
        cameraRef.position.lerp(new THREE.Vector3(0, 3.2, 5.4), Math.min(1, dt * 8));
        cameraRef.lookAt(0, 1.1, -36);
        cameraRef.fov += (BASE_FOV - cameraRef.fov) * Math.min(1, dt * 8);
        cameraRef.updateProjectionMatrix();

        if (reformProgress >= 1) finishReform();
        return;
      }

      if (gameOver) {
        for (const b of explodingBlocks) {
          b.vy -= 26 * dt;
          b.mesh.position.x += b.vx * dt;
          b.mesh.position.y += b.vy * dt;
          b.mesh.position.z += b.vz * dt;
          b.mesh.rotation.x += b.rx * dt;
          b.mesh.rotation.y += b.ry * dt;
          b.mesh.rotation.z += b.rz * dt;
        }
        racerGroup.rotation.z += dt * 7;
        racerGroup.rotation.x += dt * 4;
        return;
      }

      // --- Steering ---
      const steerSpeed = 24;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) targetX -= steerSpeed * dt;
      if (keys.has('KeyD') || keys.has('ArrowRight')) targetX += steerSpeed * dt;
      targetX = Math.max(-TRACK_HALF_W + 1.1, Math.min(TRACK_HALF_W - 1.1, targetX));

      const prevX = playerX;
      playerX += (targetX - playerX) * Math.min(1, dt * 15);
      const vx = (playerX - prevX) / Math.max(dt, 0.001);

      // --- Jump & Gravity ---
      if (!onGround) {
        playerVy -= 44 * dt;
        playerY += playerVy * dt;
        if (playerY <= 0.7) {
          playerY = 0.7;
          playerVy = 0;
          onGround = true;
        }
      }

      // --- Turbo & Speed Curve ---
      const wantsTurbo =
        keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyW') || keys.has('ArrowUp');
      if (wantsTurbo && turboEnergy > 2) {
        isTurbo = true;
        turboEnergy = Math.max(0, turboEnergy - 32 * dt);
      } else {
        isTurbo = false;
        turboEnergy = Math.min(100, turboEnergy + 14 * dt);
      }

      if (overdriveTimer > 0) overdriveTimer = Math.max(0, overdriveTimer - dt);

      const baseTarget = Math.min(110, BASE_SPEED + score * 0.032);
      const targetSpeed = Math.min(
        MAX_SPEED,
        baseTarget * (overdriveTimer > 0 ? 1.38 : isTurbo ? 1.24 : 1.0)
      );
      speed += (targetSpeed - speed) * Math.min(1, dt * 5.5);

      // --- Racer Banking & Thrusters ---
      const targetRoll = Math.max(-0.55, Math.min(0.55, -vx * 0.025));
      const targetPitch = onGround ? 0 : Math.max(-0.35, Math.min(0.4, playerVy * 0.022));
      shipRoll += (targetRoll - shipRoll) * Math.min(1, dt * 12);
      shipPitch += (targetPitch - shipPitch) * Math.min(1, dt * 12);

      racerGroup.position.set(playerX, playerY, 0);
      racerGroup.rotation.set(shipPitch, 0, shipRoll);

      const flameScale = overdriveTimer > 0 ? 2.1 : isTurbo ? 1.65 : 1.0;
      thrusterLeft.scale.z = 0.55 * flameScale + Math.sin(performance.now() * 0.04) * 0.12;
      thrusterRight.scale.z = 0.55 * flameScale + Math.cos(performance.now() * 0.04) * 0.12;

      // --- Dynamic Hyper-FOV Chase Camera ---
      const targetFov = Math.min(
        MAX_FOV,
        BASE_FOV + ((speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)) * (MAX_FOV - BASE_FOV)
      );
      if (Math.abs(cameraRef.fov - targetFov) > 0.05) {
        cameraRef.fov += (targetFov - cameraRef.fov) * Math.min(1, dt * 6.5);
        cameraRef.updateProjectionMatrix();
      }
      cameraRef.position.set(playerX * 0.72, playerY * 0.65 + 2.55, 5.4);
      cameraRef.lookAt(playerX * 0.88, playerY * 0.45 + 0.6, -36);
      cameraRef.rotation.z += shipRoll * 0.32;

      // --- Scroll 3D Track, Rails, Pillars & Streaks ---
      for (const seg of roadSegments) {
        seg.position.z += speed * dt;
        if (seg.position.z > 15) seg.position.z -= 180;
      }
      for (const rb of railBlocks) {
        rb.mesh.position.z += speed * dt;
        if (rb.mesh.position.z > 12) rb.mesh.position.z -= 180;
      }
      for (const ap of archPillars) {
        ap.mesh.position.z += speed * dt;
        if (ap.mesh.position.z > 12) ap.mesh.position.z -= 180;
      }
      for (const s of speedStreaks) {
        s.position.z += speed * 1.85 * dt;
        if (s.position.z > 10) {
          s.position.z -= 155;
          s.position.x = (Math.random() - 0.5) * 26;
          s.position.y = 1.2 + Math.random() * 11;
        }
      }

      // --- Distance & Sky HUD ---
      distScore += speed * dt * 0.35;
      if (distScore >= 1) {
        const whole = Math.floor(distScore);
        distScore -= whole;
        score += whole;
      }
      if (nearMissFlash > 0) nearMissFlash -= dt;

      // --- Spawn & Advance Waves ---
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnWave(-145);
        spawnTimer = Math.max(0.32, 0.72 - (speed - BASE_SPEED) * 0.0045);
      }

      // Boost Pads
      for (let i = boostPads.length - 1; i >= 0; i--) {
        const p = boostPads[i];
        p.mesh.position.z += speed * dt;
        if (!p.hit && Math.abs(p.mesh.position.z) < 2.6 && Math.abs(playerX - p.laneX) < 1.75 && playerY < 1.6) {
          p.hit = true;
          overdriveTimer = 2.0;
          turboEnergy = Math.min(100, turboEnergy + 35);
          score += 30;
        }
        if (p.mesh.position.z > 12) {
          group.remove(p.mesh);
          boostPads.splice(i, 1);
        }
      }

      // Jump Ramps
      for (let i = ramps.length - 1; i >= 0; i--) {
        const r = ramps[i];
        r.mesh.position.z += speed * dt;
        if (!r.hit && Math.abs(r.mesh.position.z) < 2.8 && Math.abs(playerX - r.laneX) < 1.8 && playerY < 1.8) {
          r.hit = true;
          onGround = false;
          playerVy = 22.5;
          score += 20;
        }
        if (r.mesh.position.z > 12) {
          group.remove(r.mesh);
          ramps.splice(i, 1);
        }
      }

      // Obstacles + Near-Miss + Collision
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.mesh.position.z += speed * dt;

        if (!o.passed && o.mesh.position.z >= -1.1 && o.mesh.position.z <= 1.2) {
          const dx = Math.abs(playerX - o.laneX);
          const clearedVert = playerY - 0.35 > o.height;
          if (dx < 1.55 && !clearedVert) {
            gameOver = true;
            triggerExplosion();
            updateHud();
            return;
          }
          if (dx < 2.65 && !clearedVert) {
            o.passed = true;
            score += 25;
            turboEnergy = Math.min(100, turboEnergy + 18);
            nearMissFlash = 0.5;
          }
        } else if (!o.passed && o.mesh.position.z > 1.3) {
          o.passed = true;
          score += 10;
        }

        if (o.mesh.position.z > 12) {
          group.remove(o.mesh);
          obstacles.splice(i, 1);
        }
      }

      rebuildSkyHud(false);
      updateHud();
    },

    dispose(scene) {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      keys.clear();

      if (cameraRef) {
        cameraRef.fov = 60;
        cameraRef.rotation.set(0, 0, 0);
        cameraRef.updateProjectionMatrix();
      }

      scene.remove(group);
      noseGeom.dispose();
      blockUnitGeom.dispose();
      deckGeom.dispose();
      laneDashGeom.dispose();
      railGeom.dispose();
      pillarGeom.dispose();
      streakGeom.dispose();
      lowBarrierGeom.dispose();
      tallBarrierGeom.dispose();
      padGeom.dispose();
      rampGeom.dispose();
      hudCubeGeom.dispose();

      racerMat.dispose();
      thrusterMat.dispose();
      deckMat.dispose();
      laneDashMat.dispose();
      railCyanMat.dispose();
      railMagentaMat.dispose();
      pillarMat.dispose();
      streakMat.dispose();
      lowBarrierMat.dispose();
      tallBarrierMat.dispose();
      padMat.dispose();
      rampMat.dispose();
      hudScoreMat.dispose();
      hudSpeedMat.dispose();
    },
  };
}
