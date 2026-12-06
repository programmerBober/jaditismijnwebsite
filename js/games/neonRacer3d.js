// Neon Racer 3D — True 3D High-FOV Undulating & Curving Neon Highway (Constant 3D Block Flow)

export function createNeonRacer3DGame() {
  const TRACK_HALF_W = 8.6;
  const LANE_STEP = 3.2;
  const LANES = [-2, -1, 0, 1, 2]; // relative lane offsets
  const BASE_FOV = 114;
  const MAX_FOV = 136;
  const BASE_SPEED = 66;
  const MAX_SPEED = 152;
  const REFORM_DURATION = 0.65;
  const SEG_COUNT = 26;
  const SEG_LEN = 7.5;

  const group = new THREE.Group();
  const roadSegments = [];
  const railBlocks = [];
  const neonArches = [];
  const cityTowers = [];
  const speedStreaks = [];
  const exhaustCubes = [];
  const obstacles = [];
  const boostPads = [];
  const ramps = [];
  const speedRings = [];
  const explodingBlocks = [];
  const hudCubes = [];
  const keys = new Set();

  let cameraRef = null;
  let hudEl = null;
  let racerGroup = null;
  let thrusterLeft = null;
  let thrusterRight = null;

  let distance = 0; // total forward world-Z traveled
  let playerLaneX = 0; // lateral offset relative to track center
  let targetLaneX = 0;
  let playerY = 0.7; // height relative to track surface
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
  let spawnTimer = 0.45;
  let exhaustTimer = 0;
  let gameOver = false;
  let isReforming = false;
  let reformProgress = 0;

  // --- Shared Geometries (Pure 3D Blocks + Play-wedge nose) ---
  const noseGeom = new THREE.ConeGeometry(0.95, 2.4, 3);
  noseGeom.rotateX(-Math.PI / 2);
  const blockUnitGeom = new THREE.BoxGeometry(1, 1, 1);
  const deckGeom = new THREE.BoxGeometry(TRACK_HALF_W * 2, 0.55, SEG_LEN + 0.3);
  const laneDashGeom = new THREE.BoxGeometry(0.18, 0.08, 3.8);
  const railGeom = new THREE.BoxGeometry(0.65, 0.95, SEG_LEN * 0.88);
  const archPillarGeom = new THREE.BoxGeometry(0.95, 11.5, 0.95);
  const archTopGeom = new THREE.BoxGeometry(TRACK_HALF_W * 2 + 2.4, 0.95, 0.95);
  const towerGeom = new THREE.BoxGeometry(3.2, 1, 3.2);
  const streakGeom = new THREE.BoxGeometry(0.14, 0.14, 5.5);
  const exhaustGeom = new THREE.BoxGeometry(0.28, 0.28, 0.55);
  const lowBarrierGeom = new THREE.BoxGeometry(2.7, 1.35, 1.6);
  const tallBarrierGeom = new THREE.BoxGeometry(2.7, 3.3, 1.6);
  const padGeom = new THREE.BoxGeometry(2.5, 0.18, 4.4);
  const rampGeom = new THREE.BoxGeometry(2.7, 0.8, 4.8);
  const ringBarGeom = new THREE.BoxGeometry(1, 1, 0.55);
  const hudCubeGeom = new THREE.BoxGeometry(0.38, 0.38, 0.72);

  // --- Neon Materials ---
  const racerMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.95,
    flatShading: true,
    roughness: 0.2,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.85,
    flatShading: true,
  });
  const thrusterMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xec4899,
    emissiveIntensity: 1.2,
    flatShading: true,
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
    emissiveIntensity: 0.8,
    flatShading: true,
  });
  const railCyanMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.95,
    flatShading: true,
  });
  const railMagentaMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    emissive: 0xdb2777,
    emissiveIntensity: 0.95,
    flatShading: true,
  });
  const archMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 0.85,
    flatShading: true,
  });
  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    emissive: 0x3730a3,
    emissiveIntensity: 0.55,
    flatShading: true,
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
  });
  const tallBarrierMat = new THREE.MeshStandardMaterial({
    color: 0xf0abfc,
    emissive: 0xc026d3,
    emissiveIntensity: 0.95,
    flatShading: true,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xbef264,
    emissive: 0x84cc16,
    emissiveIntensity: 1.15,
    flatShading: true,
  });
  const rampMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xeab308,
    emissiveIntensity: 1.0,
    flatShading: true,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.2,
    flatShading: true,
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

  // --- Continuous 3D Track Curve & Elevation Functions ---
  // Returns the 3D center offset relative to the player's current track frame at z=0
  function rawTrackX(s) {
    return Math.sin(s * 0.011) * 14 + Math.cos(s * 0.0055) * 9;
  }
  function rawTrackY(s) {
    return Math.sin(s * 0.016) * 4.2 + Math.cos(s * 0.009) * 2.4;
  }

  function trackOffsetAtZ(z) {
    const sHere = distance;
    const sThere = distance - z;
    const dx = rawTrackX(sThere) - rawTrackX(sHere);
    const dy = rawTrackY(sThere) - rawTrackY(sHere);

    // Slope & curvature for realistic 3D pitch & banking
    const ds = 2.0;
    const slopeY = (rawTrackY(sThere + ds) - rawTrackY(sThere - ds)) / (2 * ds);
    const slopeX = (rawTrackX(sThere + ds) - rawTrackX(sThere - ds)) / (2 * ds);
    return {
      x: dx,
      y: dy,
      pitch: Math.atan(slopeY),
      yaw: -Math.atan(slopeX),
      bank: Math.max(-0.28, Math.min(0.28, -slopeX * 0.65)),
    };
  }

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
    const tAhead = trackOffsetAtZ(-36);

    addVoxelString('SCORE', tAhead.x - 16.5, tAhead.y + 14.5, -36, 0.5, hudScoreMat, 0.18);
    addVoxelString(scoreStr, tAhead.x - 15.6, tAhead.y + 11.3, -35.5, 0.56, hudScoreMat, 0.18);

    addVoxelString('SPD', tAhead.x + 7.2, tAhead.y + 14.5, -36, 0.5, hudSpeedMat, -0.18);
    addVoxelString(spdStr, tAhead.x + 6.8, tAhead.y + 11.3, -35.5, 0.56, hudSpeedMat, -0.18);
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
    nose.scale.set(1.05, 0.46, 1.2);
    nose.position.set(0, 0.04, -0.28);
    racerGroup.add(nose);

    const cockpit = new THREE.Mesh(blockUnitGeom, canopyMat);
    cockpit.scale.set(0.55, 0.36, 0.75);
    cockpit.position.set(0, 0.25, 0.2);
    racerGroup.add(cockpit);

    const chassis = new THREE.Mesh(blockUnitGeom, racerMat);
    chassis.scale.set(1.25, 0.42, 1.35);
    chassis.position.set(0, -0.04, 0.55);
    racerGroup.add(chassis);

    const wingL = new THREE.Mesh(blockUnitGeom, railCyanMat);
    wingL.scale.set(1.05, 0.14, 0.9);
    wingL.position.set(-1.05, -0.08, 0.5);
    wingL.rotation.z = -0.15;
    racerGroup.add(wingL);

    const wingR = new THREE.Mesh(blockUnitGeom, railCyanMat);
    wingR.scale.set(1.05, 0.14, 0.9);
    wingR.position.set(1.05, -0.08, 0.5);
    wingR.rotation.z = 0.15;
    racerGroup.add(wingR);

    thrusterLeft = new THREE.Mesh(blockUnitGeom, thrusterMat);
    thrusterLeft.scale.set(0.32, 0.28, 0.6);
    thrusterLeft.position.set(-0.42, -0.02, 1.35);
    racerGroup.add(thrusterLeft);

    thrusterRight = new THREE.Mesh(blockUnitGeom, thrusterMat);
    thrusterRight.scale.set(0.32, 0.28, 0.6);
    thrusterRight.position.set(0.42, -0.02, 1.35);
    racerGroup.add(thrusterRight);

    group.add(racerGroup);
  }

  function buildTrackScenery() {
    for (let i = 0; i < SEG_COUNT; i++) {
      const z = 12 - i * SEG_LEN;
      const seg = new THREE.Group();
      const deck = new THREE.Mesh(deckGeom, deckMat);
      deck.position.set(0, -0.28, 0);
      seg.add(deck);

      for (const lx of [-4.8, -1.6, 1.6, 4.8]) {
        const dash = new THREE.Mesh(laneDashGeom, laneDashMat);
        dash.position.set(lx, 0.04, 0);
        seg.add(dash);
      }

      seg.position.z = z;
      group.add(seg);
      roadSegments.push(seg);

      // Matching neon rails
      const mat = i % 2 === 0 ? railCyanMat : railMagentaMat;
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(railGeom, mat);
        group.add(rail);
        railBlocks.push({ mesh: rail, side, z });
      }

      // Full 3D overhead neon arch every 4 segments
      if (i % 4 === 0) {
        const arch = new THREE.Group();
        const pL = new THREE.Mesh(archPillarGeom, archMat);
        pL.position.set(-TRACK_HALF_W - 0.8, 5.5, 0);
        arch.add(pL);
        const pR = new THREE.Mesh(archPillarGeom, archMat);
        pR.position.set(TRACK_HALF_W + 0.8, 5.5, 0);
        arch.add(pR);
        const top = new THREE.Mesh(archTopGeom, railCyanMat);
        top.position.set(0, 11.2, 0);
        arch.add(top);
        arch.position.z = z;
        group.add(arch);
        neonArches.push(arch);
      }
    }

    // 3D Skyline City Towers flanking the highway at varying heights
    for (let i = 0; i < 20; i++) {
      const z = 8 - i * 10;
      for (const side of [-1, 1]) {
        const h = 14 + Math.random() * 28;
        const tower = new THREE.Mesh(towerGeom, towerMat);
        tower.scale.y = h;
        const distOut = TRACK_HALF_W + 8 + Math.random() * 14;
        tower.position.set(side * distOut, h * 0.35 - 6, z);
        group.add(tower);
        cityTowers.push({ mesh: tower, side, distOut, baseH: h });
      }
    }

    // High-speed 3D voxel streaks
    for (let i = 0; i < 32; i++) {
      const s = new THREE.Mesh(streakGeom, streakMat);
      s.position.set((Math.random() - 0.5) * 32, 1.0 + Math.random() * 13, -Math.random() * 160);
      group.add(s);
      speedStreaks.push(s);
    }
  }

  function updateSceneryTransforms() {
    for (const seg of roadSegments) {
      const t = trackOffsetAtZ(seg.position.z);
      seg.position.x = t.x;
      seg.position.y = t.y;
      seg.rotation.set(t.pitch, t.yaw, t.bank);
    }
    for (const rb of railBlocks) {
      const t = trackOffsetAtZ(rb.z);
      rb.mesh.position.set(t.x + rb.side * (TRACK_HALF_W + 0.45), t.y + 0.45, rb.z);
      rb.mesh.rotation.set(t.pitch, t.yaw, t.bank);
    }
    for (const arch of neonArches) {
      const t = trackOffsetAtZ(arch.position.z);
      arch.position.x = t.x;
      arch.position.y = t.y;
      arch.rotation.set(t.pitch, t.yaw, t.bank);
    }
    for (const tw of cityTowers) {
      const t = trackOffsetAtZ(tw.mesh.position.z);
      tw.mesh.position.x = t.x + tw.side * tw.distOut;
      tw.mesh.position.y = t.y + tw.baseH * 0.3 - 8;
    }
  }

  function spawnWave(zPos = -165) {
    const shuffled = [...LANES].sort(() => Math.random() - 0.5);
    const numBlocks = score > 250 ? (Math.random() < 0.5 ? 3 : 2) : Math.random() < 0.55 ? 2 : 1;
    const blocked = new Set(shuffled.slice(0, numBlocks));

    for (const lane of blocked) {
      const isLow = Math.random() < 0.45;
      const mesh = new THREE.Mesh(
        isLow ? lowBarrierGeom : tallBarrierGeom,
        isLow ? lowBarrierMat : tallBarrierMat
      );
      group.add(mesh);
      obstacles.push({
        mesh,
        laneX: lane * LANE_STEP,
        z: zPos,
        isLow,
        height: isLow ? 1.35 : 3.3,
        passed: false,
      });
    }

    const openLanes = LANES.filter((l) => !blocked.has(l));
    if (openLanes.length > 0 && Math.random() < 0.72) {
      const pick = openLanes[Math.floor(Math.random() * openLanes.length)];
      if (Math.random() < 0.55) {
        const pad = new THREE.Mesh(padGeom, padMat);
        group.add(pad);
        boostPads.push({ mesh: pad, laneX: pick * LANE_STEP, z: zPos - 4, hit: false });
      } else {
        const ramp = new THREE.Mesh(rampGeom, rampMat);
        group.add(ramp);
        ramps.push({ mesh: ramp, laneX: pick * LANE_STEP, z: zPos - 5, hit: false });

        // Floating 3D Speed Ring positioned in the air after the jump ramp!
        const ring = new THREE.Group();
        const topB = new THREE.Mesh(ringBarGeom, ringMat);
        topB.scale.set(3.4, 0.35, 1);
        topB.position.y = 1.6;
        ring.add(topB);
        const botB = new THREE.Mesh(ringBarGeom, ringMat);
        botB.scale.set(3.4, 0.35, 1);
        botB.position.y = -1.6;
        ring.add(botB);
        const leftB = new THREE.Mesh(ringBarGeom, ringMat);
        leftB.scale.set(0.35, 3.4, 1);
        leftB.position.x = -1.6;
        ring.add(leftB);
        const rightB = new THREE.Mesh(ringBarGeom, ringMat);
        rightB.scale.set(0.35, 3.4, 1);
        rightB.position.x = 1.6;
        ring.add(rightB);

        group.add(ring);
        speedRings.push({ mesh: ring, laneX: pick * LANE_STEP, z: zPos - 18, yOffset: 4.5, hit: false });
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
    for (const sr of speedRings) group.remove(sr.mesh);
    speedRings.length = 0;
    for (const ex of exhaustCubes) group.remove(ex.mesh);
    exhaustCubes.length = 0;
    for (const b of explodingBlocks) {
      if (b.ephemeral) group.remove(b.mesh);
    }
    explodingBlocks.length = 0;
  }

  function triggerExplosion() {
    explodingBlocks.length = 0;

    const pushBurst = (mesh, ephemeral, homePos = null, homeRot = null) => {
      const dx = mesh.position.x - playerLaneX + (Math.random() - 0.5) * 4;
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
    for (const sr of speedRings) pushBurst(sr.mesh, true);
    for (const rb of railBlocks) pushBurst(rb.mesh, false, rb.mesh.position.clone(), rb.mesh.rotation.clone());
    for (const arch of neonArches) pushBurst(arch, false, arch.position.clone(), arch.rotation.clone());
    for (const h of hudCubes) pushBurst(h.mesh, false, h.homePos.clone(), h.homeRot.clone());
  }

  function startReform() {
    if (isReforming) return;
    isReforming = true;
    reformProgress = 0;
    for (const b of explodingBlocks) {
      b.startPos = b.mesh.position.clone();
      b.startRot = b.mesh.rotation.clone();
      b.targetPos = b.ephemeral ? new THREE.Vector3(b.startPos.x * 0.2, -3, -150) : b.homePos.clone();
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

  function resetRun() {
    clearDynamicEntities();

    for (let i = 0; i < SEG_COUNT; i++) {
      const z = 12 - i * SEG_LEN;
      roadSegments[i].position.z = z;
      railBlocks[i * 2].z = z;
      railBlocks[i * 2 + 1].z = z;
    }
    let aIdx = 0;
    for (let i = 0; i < SEG_COUNT; i += 4) {
      if (neonArches[aIdx]) neonArches[aIdx++].position.z = 12 - i * SEG_LEN;
    }

    distance = 0;
    playerLaneX = 0;
    targetLaneX = 0;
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
    exhaustTimer = 0;
    gameOver = false;

    updateSceneryTransforms();
    spawnWave(-140);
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
    playerVy = 18.0;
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
    targetLaneX = Math.max(-TRACK_HALF_W + 1.1, Math.min(TRACK_HALF_W - 1.1, nx * TRACK_HALF_W));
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
      if (keys.has('KeyA') || keys.has('ArrowLeft')) targetLaneX -= steerSpeed * dt;
      if (keys.has('KeyD') || keys.has('ArrowRight')) targetLaneX += steerSpeed * dt;
      targetLaneX = Math.max(-TRACK_HALF_W + 1.1, Math.min(TRACK_HALF_W - 1.1, targetLaneX));

      const prevX = playerLaneX;
      playerLaneX += (targetLaneX - playerLaneX) * Math.min(1, dt * 15);
      const vx = (playerLaneX - prevX) / Math.max(dt, 0.001);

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

      // --- Turbo & Speed ---
      const wantsTurbo =
        keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyW') || keys.has('ArrowUp');
      if (wantsTurbo && turboEnergy > 2) {
        isTurbo = true;
        turboEnergy = Math.max(0, turboEnergy - 30 * dt);
      } else {
        isTurbo = false;
        turboEnergy = Math.min(100, turboEnergy + 15 * dt);
      }
      if (overdriveTimer > 0) overdriveTimer = Math.max(0, overdriveTimer - dt);

      const baseTarget = Math.min(112, BASE_SPEED + score * 0.032);
      const targetSpeed = Math.min(
        MAX_SPEED,
        baseTarget * (overdriveTimer > 0 ? 1.38 : isTurbo ? 1.24 : 1.0)
      );
      speed += (targetSpeed - speed) * Math.min(1, dt * 5.5);
      distance += speed * dt;

      // --- Racer 3D Orientation along Track Curve & Slope ---
      const t0 = trackOffsetAtZ(0);
      const tAhead = trackOffsetAtZ(-36);
      const targetRoll = Math.max(-0.58, Math.min(0.58, -vx * 0.024 + t0.bank));
      const targetPitch = (onGround ? t0.pitch : Math.max(-0.35, Math.min(0.45, playerVy * 0.024)));
      shipRoll += (targetRoll - shipRoll) * Math.min(1, dt * 12);
      shipPitch += (targetPitch - shipPitch) * Math.min(1, dt * 12);

      racerGroup.position.set(playerLaneX, playerY, 0);
      racerGroup.rotation.set(shipPitch, t0.yaw, shipRoll);

      const flameScale = overdriveTimer > 0 ? 2.2 : isTurbo ? 1.7 : 1.0;
      thrusterLeft.scale.z = 0.6 * flameScale + Math.sin(performance.now() * 0.04) * 0.14;
      thrusterRight.scale.z = 0.6 * flameScale + Math.cos(performance.now() * 0.04) * 0.14;

      // 3D Exhaust cube trail
      exhaustTimer -= dt;
      if (exhaustTimer <= 0) {
        exhaustTimer = 0.035;
        const ex = new THREE.Mesh(exhaustGeom, overdriveTimer > 0 ? padMat : thrusterMat);
        ex.position.set(playerLaneX + (Math.random() - 0.5) * 0.6, playerY - 0.05, 1.5);
        group.add(ex);
        exhaustCubes.push({ mesh: ex, life: 0.28 });
      }
      for (let i = exhaustCubes.length - 1; i >= 0; i--) {
        const ex = exhaustCubes[i];
        ex.life -= dt;
        ex.mesh.position.z += speed * 0.65 * dt;
        ex.mesh.scale.multiplyScalar(0.92);
        if (ex.life <= 0) {
          group.remove(ex.mesh);
          exhaustCubes.splice(i, 1);
        }
      }

      // --- Dynamic Hyper-FOV 3D Chase Camera ---
      const targetFov = Math.min(
        MAX_FOV,
        BASE_FOV + ((speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)) * (MAX_FOV - BASE_FOV)
      );
      if (Math.abs(cameraRef.fov - targetFov) > 0.05) {
        cameraRef.fov += (targetFov - cameraRef.fov) * Math.min(1, dt * 6.5);
        cameraRef.updateProjectionMatrix();
      }
      cameraRef.position.set(playerLaneX * 0.74, playerY * 0.68 + 2.6, 5.4);
      cameraRef.lookAt(
        tAhead.x * 0.55 + playerLaneX * 0.72,
        tAhead.y * 0.65 + playerY * 0.4 + 0.8,
        -36
      );
      cameraRef.rotation.z += shipRoll * 0.34;

      // --- Scroll 3D Track, Rails, Arches, Towers & Streaks ---
      const totalLoop = SEG_COUNT * SEG_LEN;
      for (let i = 0; i < SEG_COUNT; i++) {
        roadSegments[i].position.z += speed * dt;
        if (roadSegments[i].position.z > 16) roadSegments[i].position.z -= totalLoop;
        railBlocks[i * 2].z = roadSegments[i].position.z;
        railBlocks[i * 2 + 1].z = roadSegments[i].position.z;
      }
      for (const arch of neonArches) {
        arch.position.z += speed * dt;
        if (arch.position.z > 16) arch.position.z -= totalLoop;
      }
      for (const tw of cityTowers) {
        tw.mesh.position.z += speed * dt;
        if (tw.mesh.position.z > 18) tw.mesh.position.z -= 200;
      }
      for (const s of speedStreaks) {
        s.position.z += speed * 1.85 * dt;
        if (s.position.z > 10) {
          s.position.z -= 165;
          const tS = trackOffsetAtZ(s.position.z);
          s.position.x = tS.x + (Math.random() - 0.5) * 30;
          s.position.y = tS.y + 1.0 + Math.random() * 13;
        }
      }
      updateSceneryTransforms();

      // --- Distance & Sky HUD ---
      distScore += speed * dt * 0.35;
      if (distScore >= 1) {
        const whole = Math.floor(distScore);
        distScore -= whole;
        score += whole;
      }

      // --- Spawn & Advance Waves ---
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnWave(-165);
        spawnTimer = Math.max(0.32, 0.72 - (speed - BASE_SPEED) * 0.0045);
      }

      // Boost Pads
      for (let i = boostPads.length - 1; i >= 0; i--) {
        const p = boostPads[i];
        p.z += speed * dt;
        const t = trackOffsetAtZ(p.z);
        p.mesh.position.set(t.x + p.laneX, t.y + 0.1, p.z);
        p.mesh.rotation.set(t.pitch, t.yaw, t.bank);

        if (!p.hit && Math.abs(p.z) < 2.6 && Math.abs(playerLaneX - p.laneX) < 1.8 && playerY < 1.6) {
          p.hit = true;
          overdriveTimer = 2.1;
          turboEnergy = Math.min(100, turboEnergy + 35);
          score += 30;
        }
        if (p.z > 14) {
          group.remove(p.mesh);
          boostPads.splice(i, 1);
        }
      }

      // Jump Ramps
      for (let i = ramps.length - 1; i >= 0; i--) {
        const r = ramps[i];
        r.z += speed * dt;
        const t = trackOffsetAtZ(r.z);
        r.mesh.position.set(t.x + r.laneX, t.y + 0.36, r.z);
        r.mesh.rotation.set(t.pitch + 0.24, t.yaw, t.bank);

        if (!r.hit && Math.abs(r.z) < 2.8 && Math.abs(playerLaneX - r.laneX) < 1.85 && playerY < 1.8) {
          r.hit = true;
          onGround = false;
          playerVy = 23.0;
          score += 20;
        }
        if (r.z > 14) {
          group.remove(r.mesh);
          ramps.splice(i, 1);
        }
      }

      // 3D Speed Rings
      for (let i = speedRings.length - 1; i >= 0; i--) {
        const sr = speedRings[i];
        sr.z += speed * dt;
        const t = trackOffsetAtZ(sr.z);
        sr.mesh.position.set(t.x + sr.laneX, t.y + sr.yOffset, sr.z);
        sr.mesh.rotation.set(t.pitch, t.yaw, sr.mesh.rotation.z + dt * 2.5);

        if (
          !sr.hit &&
          Math.abs(sr.z) < 2.4 &&
          Math.abs(playerLaneX - sr.laneX) < 2.2 &&
          Math.abs(playerY - sr.yOffset) < 2.4
        ) {
          sr.hit = true;
          overdriveTimer = 2.6;
          turboEnergy = 100;
          score += 50;
        }
        if (sr.z > 14) {
          group.remove(sr.mesh);
          speedRings.splice(i, 1);
        }
      }

      // Obstacles + Near-Miss + Collision
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.z += speed * dt;
        const t = trackOffsetAtZ(o.z);
        o.mesh.position.set(t.x + o.laneX, t.y + (o.isLow ? 0.68 : 1.65), o.z);
        o.mesh.rotation.set(t.pitch, t.yaw, t.bank);

        if (!o.passed && o.z >= -1.1 && o.z <= 1.2) {
          const dx = Math.abs(playerLaneX - o.laneX);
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
          }
        } else if (!o.passed && o.z > 1.3) {
          o.passed = true;
          score += 10;
        }

        if (o.z > 14) {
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
      archPillarGeom.dispose();
      archTopGeom.dispose();
      towerGeom.dispose();
      streakGeom.dispose();
      exhaustGeom.dispose();
      lowBarrierGeom.dispose();
      tallBarrierGeom.dispose();
      padGeom.dispose();
      rampGeom.dispose();
      ringBarGeom.dispose();
      hudCubeGeom.dispose();

      racerMat.dispose();
      canopyMat.dispose();
      thrusterMat.dispose();
      deckMat.dispose();
      laneDashMat.dispose();
      railCyanMat.dispose();
      railMagentaMat.dispose();
      archMat.dispose();
      towerMat.dispose();
      streakMat.dispose();
      lowBarrierMat.dispose();
      tallBarrierMat.dispose();
      padMat.dispose();
      rampMat.dispose();
      ringMat.dispose();
      hudScoreMat.dispose();
      hudSpeedMat.dispose();
    },
  };
}
