// Neon Racer 3D — Closed-Loop 3D Neon Circuit, 3 Laps, 5 AI Rival Bots & High-FOV Speed (Constant 3D Block Flow)

export function createNeonRacer3DGame() {
  const TRACK_HALF_W = 9.2;
  const TOTAL_LAPS = 3;
  const BOT_COUNT = 5;
  const SEG_COUNT = 200;
  const BASE_FOV = 112;
  const MAX_FOV = 136;
  const REFORM_DURATION = 0.65;

  const group = new THREE.Group();
  const trackSamples = [];
  const staticTrackBlocks = []; // { mesh, homePos, homeRot }
  const boostPads = [];
  const ramps = [];
  const trackHazards = [];
  const bots = [];
  const exhaustCubes = [];
  const speedStreaks = [];
  const hudCubes = [];
  const explodingBlocks = [];
  const keys = new Set();

  let cameraRef = null;
  let hudEl = null;
  let racerGroup = null;
  let thrusterLeft = null;
  let thrusterRight = null;
  let skyHudGroup = null;

  // Player race state along closed spline u in [0, 1)
  let playerU = 0;
  let playerLap = 1;
  let playerProgress = 0; // lap + u
  let playerLaneX = 0;
  let targetLaneX = 0;
  let playerY = 0.7; // height above track surface
  let playerVy = 0;
  let onGround = true;
  let speed = 62;
  let turboEnergy = 100;
  let overdriveTimer = 0;
  let isTurbo = false;
  let shipRoll = 0;
  let raceTime = 0;
  let exhaustTimer = 0;
  let placement = 1;

  let finished = false;
  let gameOver = false;
  let isReforming = false;
  let reformProgress = 0;

  // --- Shared Geometries ---
  const noseGeom = new THREE.ConeGeometry(0.95, 2.4, 3);
  noseGeom.rotateX(-Math.PI / 2);
  const blockUnitGeom = new THREE.BoxGeometry(1, 1, 1);
  const deckGeom = new THREE.BoxGeometry(TRACK_HALF_W * 2, 0.55, 1);
  const laneDashGeom = new THREE.BoxGeometry(0.18, 0.08, 0.55);
  const railGeom = new THREE.BoxGeometry(0.65, 0.95, 0.88);
  const archPillarGeom = new THREE.BoxGeometry(0.95, 11.5, 0.95);
  const archTopGeom = new THREE.BoxGeometry(TRACK_HALF_W * 2 + 2.4, 0.95, 0.95);
  const towerGeom = new THREE.BoxGeometry(5.5, 1, 5.5);
  const streakGeom = new THREE.BoxGeometry(0.14, 0.14, 5.5);
  const exhaustGeom = new THREE.BoxGeometry(0.28, 0.28, 0.55);
  const padGeom = new THREE.BoxGeometry(2.8, 0.18, 5.2);
  const rampGeom = new THREE.BoxGeometry(3.0, 0.85, 5.4);
  const hazardGeom = new THREE.BoxGeometry(2.4, 2.2, 1.8);
  const hudCubeGeom = new THREE.BoxGeometry(0.32, 0.32, 0.55);

  // --- Materials ---
  const racerMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.95,
    flatShading: true,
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
  const botColors = [0xf43f5e, 0xf59e0b, 0xa855f7, 0x10b981, 0x3b82f6];
  const botMats = botColors.map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: c,
        emissiveIntensity: 0.95,
        flatShading: true,
      })
  );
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
  const finishMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 1.15,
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
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xfda4af,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.95,
    flatShading: true,
  });
  const hudCyanMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.9,
    flatShading: true,
  });
  const hudPinkMat = new THREE.MeshStandardMaterial({
    color: 0xfce7f3,
    emissive: 0xec4899,
    emissiveIntensity: 0.9,
    flatShading: true,
  });

  // --- Closed-Loop 3D Circuit Spline ---
  const circuitCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 6, -150),
      new THREE.Vector3(75, 18, -280),
      new THREE.Vector3(210, 12, -260),
      new THREE.Vector3(270, -4, -120),
      new THREE.Vector3(195, 14, 20),
      new THREE.Vector3(240, 24, 150),
      new THREE.Vector3(130, 8, 250),
      new THREE.Vector3(-40, -6, 210),
      new THREE.Vector3(-120, 10, 95),
      new THREE.Vector3(-35, 2, 70),
    ],
    true,
    'catmullrom',
    0.5
  );
  const TRACK_LENGTH = circuitCurve.getLength();

  function sampleTrackAt(u) {
    const wrapped = ((u % 1) + 1) % 1;
    const pos = circuitCurve.getPointAt(wrapped);
    const tangent = circuitCurve.getTangentAt(wrapped).normalize();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(tangent, worldUp).normalize();
    const up = new THREE.Vector3().crossVectors(right, tangent).normalize();

    // Compute curvature for banking!
    const tNext = circuitCurve.getTangentAt((wrapped + 0.01) % 1).normalize();
    const turn = right.dot(tNext);
    const bankAngle = Math.max(-0.38, Math.min(0.38, -turn * 4.5));
    const bankQuat = new THREE.Quaternion().setFromAxisAngle(tangent, bankAngle);
    right.applyQuaternion(bankQuat);
    up.applyQuaternion(bankQuat);

    const basis = new THREE.Matrix4().makeBasis(right, up, tangent.clone().negate());
    const quat = new THREE.Quaternion().setFromRotationMatrix(basis);

    return { pos, tangent, right, up, quat, bankAngle };
  }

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
    P: ['111', '101', '111', '100', '100'],
    O: ['111', '101', '101', '101', '111'],
    S: ['111', '100', '111', '001', '111'],
    L: ['100', '100', '100', '100', '111'],
    A: ['010', '101', '111', '101', '101'],
    D: ['110', '101', '101', '101', '110'],
  };

  function clearHudCubes() {
    for (const c of hudCubes) skyHudGroup.remove(c.mesh);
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
          skyHudGroup.add(mesh);
          hudCubes.push({ mesh });
        }
      }
      cursorX += step * 4.1;
    }
  }

  let lastHudKey = '';
  function rebuildSkyHud(force = false) {
    const kmh = Math.round(speed * 3.6);
    const key = `${placement}-${playerLap}-${Math.floor(kmh / 10)}`;
    if (!force && key === lastHudKey) return;
    lastHudKey = key;

    clearHudCubes();
    addVoxelString(`POS ${placement}`, -12.5, 9.2, -28, 0.44, hudCyanMat);
    addVoxelString(`LAP ${Math.min(TOTAL_LAPS, playerLap)}`, -2.0, 9.2, -28, 0.44, hudPinkMat);
    addVoxelString(`SPD ${String(kmh).padStart(3, '0')}`, 6.5, 9.2, -28, 0.44, hudCyanMat);
  }

  function updateHud() {
    if (!hudEl) return;
    const kmh = Math.round(speed * 3.6);
    if (gameOver) {
      hudEl.textContent = `CRASHED! — Pos: ${placement}/${BOT_COUNT + 1} • Lap ${playerLap}/${TOTAL_LAPS} • Space / Click to reform`;
    } else if (finished) {
      const suffix = placement === 1 ? '1st' : placement === 2 ? '2nd' : placement === 3 ? '3rd' : `${placement}th`;
      hudEl.textContent = `FINISHED ${suffix} PLACE! • Time: ${raceTime.toFixed(1)}s • Space / Click to race again!`;
    } else {
      const turboPct = Math.round(turboEnergy);
      const boostTag = overdriveTimer > 0 ? 'OVERDRIVE!' : isTurbo ? 'TURBO!' : `Turbo ${turboPct}%`;
      hudEl.textContent = `NEON RACER 3D • Pos: ${placement}/${BOT_COUNT + 1} • Lap ${playerLap}/${TOTAL_LAPS} • ${kmh} km/h • ${boostTag} • A/D/Mouse + Space Jump + Shift Turbo`;
    }
  }

  function buildRacerMesh(mainMat) {
    const craft = new THREE.Group();

    const nose = new THREE.Mesh(noseGeom, mainMat);
    nose.scale.set(1.05, 0.46, 1.2);
    nose.position.set(0, 0.04, -0.28);
    craft.add(nose);

    const cockpit = new THREE.Mesh(blockUnitGeom, canopyMat);
    cockpit.scale.set(0.55, 0.36, 0.75);
    cockpit.position.set(0, 0.25, 0.2);
    craft.add(cockpit);

    const chassis = new THREE.Mesh(blockUnitGeom, mainMat);
    chassis.scale.set(1.25, 0.42, 1.35);
    chassis.position.set(0, -0.04, 0.55);
    craft.add(chassis);

    const wingL = new THREE.Mesh(blockUnitGeom, railCyanMat);
    wingL.scale.set(1.05, 0.14, 0.9);
    wingL.position.set(-1.05, -0.08, 0.5);
    wingL.rotation.z = -0.15;
    craft.add(wingL);

    const wingR = new THREE.Mesh(blockUnitGeom, railCyanMat);
    wingR.scale.set(1.05, 0.14, 0.9);
    wingR.position.set(1.05, -0.08, 0.5);
    wingR.rotation.z = 0.15;
    craft.add(wingR);

    const tL = new THREE.Mesh(blockUnitGeom, thrusterMat);
    tL.scale.set(0.32, 0.28, 0.6);
    tL.position.set(-0.42, -0.02, 1.35);
    craft.add(tL);

    const tR = new THREE.Mesh(blockUnitGeom, thrusterMat);
    tR.scale.set(0.32, 0.28, 0.6);
    tR.position.set(0.42, -0.02, 1.35);
    craft.add(tR);

    return { craft, tL, tR };
  }

  function buildCircuit() {
    const segLen = (TRACK_LENGTH / SEG_COUNT) * 1.08;

    for (let i = 0; i < SEG_COUNT; i++) {
      const u = i / SEG_COUNT;
      const t = sampleTrackAt(u);
      trackSamples.push(t);

      // Road deck + lane dashes
      const deck = new THREE.Mesh(deckGeom, deckMat);
      deck.position.copy(t.pos).addScaledVector(t.up, -0.28);
      deck.quaternion.copy(t.quat);
      deck.scale.z = segLen;
      group.add(deck);
      staticTrackBlocks.push({ mesh: deck, homePos: deck.position.clone(), homeRot: deck.rotation.clone() });

      if (i % 2 === 0) {
        for (const lx of [-4.6, 0, 4.6]) {
          const dash = new THREE.Mesh(laneDashGeom, laneDashMat);
          dash.position.copy(t.pos).addScaledVector(t.right, lx).addScaledVector(t.up, 0.04);
          dash.quaternion.copy(t.quat);
          dash.scale.z = segLen;
          group.add(dash);
          staticTrackBlocks.push({ mesh: dash, homePos: dash.position.clone(), homeRot: dash.rotation.clone() });
        }
      }

      // Alternating cyan/magenta neon rails
      const rMat = i % 2 === 0 ? railCyanMat : railMagentaMat;
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(railGeom, rMat);
        rail.position.copy(t.pos).addScaledVector(t.right, side * (TRACK_HALF_W + 0.45)).addScaledVector(t.up, 0.45);
        rail.quaternion.copy(t.quat);
        rail.scale.z = segLen;
        group.add(rail);
        staticTrackBlocks.push({ mesh: rail, homePos: rail.position.clone(), homeRot: rail.rotation.clone() });
      }

      // Start/Finish Arch at i === 0, plus Neon Arches every 16 segments
      if (i === 0 || i % 16 === 0) {
        const isStart = i === 0;
        const pMat = isStart ? finishMat : archMat;
        const pL = new THREE.Mesh(archPillarGeom, pMat);
        pL.position.copy(t.pos).addScaledVector(t.right, -TRACK_HALF_W - 0.8).addScaledVector(t.up, 5.5);
        pL.quaternion.copy(t.quat);
        group.add(pL);
        staticTrackBlocks.push({ mesh: pL, homePos: pL.position.clone(), homeRot: pL.rotation.clone() });

        const pR = new THREE.Mesh(archPillarGeom, pMat);
        pR.position.copy(t.pos).addScaledVector(t.right, TRACK_HALF_W + 0.8).addScaledVector(t.up, 5.5);
        pR.quaternion.copy(t.quat);
        group.add(pR);
        staticTrackBlocks.push({ mesh: pR, homePos: pR.position.clone(), homeRot: pR.rotation.clone() });

        const top = new THREE.Mesh(archTopGeom, isStart ? finishMat : railCyanMat);
        top.position.copy(t.pos).addScaledVector(t.up, 11.2);
        top.quaternion.copy(t.quat);
        group.add(top);
        staticTrackBlocks.push({ mesh: top, homePos: top.position.clone(), homeRot: top.rotation.clone() });
      }

      // Boost Pads & Jump Ramps & Track Hazards placed strategically around the circuit!
      if (i > 6 && i % 18 === 6) {
        const laneX = ((i % 3) - 1) * 4.2;
        const pad = new THREE.Mesh(padGeom, padMat);
        pad.position.copy(t.pos).addScaledVector(t.right, laneX).addScaledVector(t.up, 0.12);
        pad.quaternion.copy(t.quat);
        group.add(pad);
        boostPads.push({ u, laneX });
      } else if (i > 12 && i % 29 === 0) {
        const laneX = i % 2 === 0 ? -3.6 : 3.6;
        const ramp = new THREE.Mesh(rampGeom, rampMat);
        ramp.position.copy(t.pos).addScaledVector(t.right, laneX).addScaledVector(t.up, 0.42);
        ramp.quaternion.copy(t.quat);
        ramp.rotateX(0.24);
        group.add(ramp);
        ramps.push({ u, laneX });
      } else if (i > 14 && i % 23 === 0) {
        const laneX = ((i % 3) - 1) * 4.5;
        const haz = new THREE.Mesh(hazardGeom, hazardMat);
        haz.position.copy(t.pos).addScaledVector(t.right, laneX).addScaledVector(t.up, 1.1);
        haz.quaternion.copy(t.quat);
        group.add(haz);
        trackHazards.push({ mesh: haz, u, laneX, homePos: haz.position.clone(), homeRot: haz.rotation.clone() });
      }
    }

    // Surrounding 3D Cyber-City Skyline Towers
    for (let i = 0; i < 42; i++) {
      const ang = (i / 42) * Math.PI * 2;
      const rad = 110 + (i % 4) * 55;
      const h = 30 + (i % 5) * 22;
      const tw = new THREE.Mesh(towerGeom, towerMat);
      tw.scale.y = h;
      tw.position.set(Math.cos(ang) * rad + 70, h * 0.3 - 28, Math.sin(ang) * rad);
      group.add(tw);
    }

    // Speed-streak needles attached near the camera space later
    for (let i = 0; i < 24; i++) {
      const s = new THREE.Mesh(streakGeom, streakMat);
      s.position.set((Math.random() - 0.5) * 24, 1 + Math.random() * 9, -Math.random() * 80);
      group.add(s);
      speedStreaks.push(s);
    }
  }

  function spawnBots() {
    for (let i = 0; i < BOT_COUNT; i++) {
      const { craft } = buildRacerMesh(botMats[i % botMats.length]);
      group.add(craft);
      bots.push({
        mesh: craft,
        u: 0.012 + i * 0.008,
        lap: 1,
        progress: 1 + 0.012 + i * 0.008,
        laneX: ((i % 3) - 1) * 4.0,
        targetLaneX: ((i % 3) - 1) * 4.0,
        baseSpeed: 64 + i * 3.4,
        speed: 64 + i * 3.4,
        laneTimer: 1.0 + Math.random() * 2.0,
        boostTimer: 0,
      });
    }
  }

  function uDist(a, b) {
    let d = Math.abs(a - b);
    if (d > 0.5) d = 1 - d;
    return d;
  }

  function triggerExplosion() {
    explodingBlocks.length = 0;
    const pushBurst = (mesh, homePos, homeRot) => {
      const dx = (Math.random() - 0.5) * 14;
      const dy = 4 + Math.random() * 14;
      const dz = (Math.random() - 0.5) * 14;
      explodingBlocks.push({
        mesh,
        homePos: homePos.clone(),
        homeRot: homeRot.clone(),
        vx: dx * 2,
        vy: dy * 2,
        vz: dz * 2,
        rx: (Math.random() - 0.5) * 9,
        ry: (Math.random() - 0.5) * 9,
        rz: (Math.random() - 0.5) * 9,
      });
    };
    for (const s of staticTrackBlocks) {
      if (s.mesh.position.distanceTo(racerGroup.position) < 95) {
        pushBurst(s.mesh, s.homePos, s.homeRot);
      }
    }
    for (const h of trackHazards) pushBurst(h.mesh, h.homePos, h.homeRot);
  }

  function startReform() {
    if (isReforming) return;
    isReforming = true;
    reformProgress = 0;
    for (const b of explodingBlocks) {
      b.startPos = b.mesh.position.clone();
      b.startRot = b.mesh.rotation.clone();
    }
  }

  function finishReform() {
    isReforming = false;
    for (const b of explodingBlocks) {
      b.mesh.position.copy(b.homePos);
      b.mesh.rotation.copy(b.homeRot);
    }
    explodingBlocks.length = 0;
    resetRun();
  }

  function resetRun() {
    for (const ex of exhaustCubes) group.remove(ex.mesh);
    exhaustCubes.length = 0;
    for (const b of explodingBlocks) {
      b.mesh.position.copy(b.homePos);
      b.mesh.rotation.copy(b.homeRot);
    }
    explodingBlocks.length = 0;

    playerU = 0;
    playerLap = 1;
    playerProgress = 1;
    playerLaneX = 0;
    targetLaneX = 0;
    playerY = 0.7;
    playerVy = 0;
    onGround = true;
    speed = 62;
    turboEnergy = 100;
    overdriveTimer = 0;
    isTurbo = false;
    shipRoll = 0;
    raceTime = 0;
    exhaustTimer = 0;
    placement = BOT_COUNT + 1;
    finished = false;
    gameOver = false;

    bots.forEach((b, i) => {
      b.u = 0.012 + i * 0.008;
      b.lap = 1;
      b.progress = 1 + b.u;
      b.laneX = ((i % 3) - 1) * 4.0;
      b.targetLaneX = b.laneX;
      b.speed = b.baseSpeed;
      b.boostTimer = 0;
    });

    const t0 = sampleTrackAt(0);
    racerGroup.position.copy(t0.pos).addScaledVector(t0.up, 0.7);
    racerGroup.quaternion.copy(t0.quat);

    if (cameraRef) {
      cameraRef.fov = BASE_FOV;
      cameraRef.updateProjectionMatrix();
    }
    rebuildSkyHud(true);
    updateHud();
  }

  function triggerJump() {
    if (gameOver || finished || isReforming || !onGround) return;
    onGround = false;
    playerVy = 18.5;
  }

  function onKeyDown(e) {
    keys.add(e.code);
    if ((gameOver || finished) && (e.code === 'Space' || e.code === 'Enter')) {
      if (gameOver) startReform();
      else resetRun();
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
    if (gameOver || finished || isReforming) return;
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
    if (finished) {
      resetRun();
      return;
    }
    triggerJump();
  }

  return {
    init(scene, camera, hud) {
      cameraRef = camera;
      hudEl = hud;
      scene.add(group);

      skyHudGroup = new THREE.Group();
      group.add(skyHudGroup);

      buildCircuit();
      const built = buildRacerMesh(racerMat);
      racerGroup = built.craft;
      thrusterLeft = built.tL;
      thrusterRight = built.tR;
      group.add(racerGroup);

      spawnBots();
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
          b.mesh.position.lerpVectors(b.startPos, b.homePos, eased);
          b.mesh.rotation.set(
            b.startRot.x * (1 - eased) + b.homeRot.x * eased,
            b.startRot.y * (1 - eased) + b.homeRot.y * eased,
            b.startRot.z * (1 - eased) + b.homeRot.z * eased
          );
        }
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
        return;
      }

      if (!finished) raceTime += dt;

      // --- Steering & Throttle ---
      const steerSpeed = 24;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) targetLaneX -= steerSpeed * dt;
      if (keys.has('KeyD') || keys.has('ArrowRight')) targetLaneX += steerSpeed * dt;
      targetLaneX = Math.max(-TRACK_HALF_W + 1.0, Math.min(TRACK_HALF_W - 1.0, targetLaneX));

      const prevX = playerLaneX;
      playerLaneX += (targetLaneX - playerLaneX) * Math.min(1, dt * 14);
      const vx = (playerLaneX - prevX) / Math.max(dt, 0.001);

      const wantsAccel = keys.has('KeyW') || keys.has('ArrowUp');
      const wantsBrake = keys.has('KeyS') || keys.has('ArrowDown');
      const wantsTurbo = keys.has('ShiftLeft') || keys.has('ShiftRight');

      if (wantsTurbo && turboEnergy > 2 && !finished) {
        isTurbo = true;
        turboEnergy = Math.max(0, turboEnergy - 28 * dt);
      } else {
        isTurbo = false;
        turboEnergy = Math.min(100, turboEnergy + 14 * dt);
      }
      if (overdriveTimer > 0) overdriveTimer = Math.max(0, overdriveTimer - dt);

      const baseTarget = finished ? 45 : wantsBrake ? 38 : wantsAccel ? 88 : 76;
      const targetSpeed = baseTarget * (overdriveTimer > 0 ? 1.36 : isTurbo ? 1.24 : 1.0);
      speed += (targetSpeed - speed) * Math.min(1, dt * 4.5);

      // Advance along closed circuit
      const prevU = playerU;
      playerU = (playerU + (speed * dt) / TRACK_LENGTH) % 1;
      if (playerU < prevU) {
        if (!finished) {
          if (playerLap >= TOTAL_LAPS) {
            finished = true;
          } else {
            playerLap += 1;
          }
        }
      }
      playerProgress = playerLap + playerU;

      // Jump & Gravity
      if (!onGround) {
        playerVy -= 44 * dt;
        playerY += playerVy * dt;
        if (playerY <= 0.7) {
          playerY = 0.7;
          playerVy = 0;
          onGround = true;
        }
      }

      // Boost Pads, Ramps & Hazards around the circuit
      if (!finished) {
        for (const p of boostPads) {
          if (uDist(playerU, p.u) < 0.0055 && Math.abs(playerLaneX - p.laneX) < 1.9 && playerY < 1.6) {
            overdriveTimer = 1.9;
            turboEnergy = Math.min(100, turboEnergy + 35);
          }
        }
        for (const r of ramps) {
          if (uDist(playerU, r.u) < 0.0055 && Math.abs(playerLaneX - r.laneX) < 2.0 && onGround) {
            onGround = false;
            playerVy = 22.0;
          }
        }
        for (const h of trackHazards) {
          if (uDist(playerU, h.u) < 0.0032 && Math.abs(playerLaneX - h.laneX) < 1.75 && playerY < 2.2) {
            gameOver = true;
            triggerExplosion();
            updateHud();
            return;
          }
        }
      }

      // --- Update 5 AI Rival Bots ---
      let aheadCount = 0;
      for (const b of bots) {
        b.laneTimer -= dt;
        if (b.laneTimer <= 0) {
          b.laneTimer = 1.2 + Math.random() * 2.2;
          b.targetLaneX = (Math.random() - 0.5) * (TRACK_HALF_W * 1.4);
        }
        b.laneX += (b.targetLaneX - b.laneX) * Math.min(1, dt * 4);

        for (const p of boostPads) {
          if (uDist(b.u, p.u) < 0.005 && Math.abs(b.laneX - p.laneX) < 2.0) b.boostTimer = 1.4;
        }
        if (b.boostTimer > 0) b.boostTimer -= dt;

        // Subtle rubber-banding so packs stay exciting
        const gap = playerProgress - b.progress;
        const rubber = Math.max(-8, Math.min(14, gap * 95));
        const bTarget = (b.baseSpeed + rubber) * (b.boostTimer > 0 ? 1.22 : 1.0);
        b.speed += (bTarget - b.speed) * Math.min(1, dt * 3.5);

        const prevBu = b.u;
        b.u = (b.u + (b.speed * dt) / TRACK_LENGTH) % 1;
        if (b.u < prevBu) b.lap += 1;
        b.progress = b.lap + b.u;

        if (!finished && b.progress > playerProgress) aheadCount += 1;

        const bt = sampleTrackAt(b.u);
        b.mesh.position.copy(bt.pos).addScaledVector(bt.right, b.laneX).addScaledVector(bt.up, 0.7);
        b.mesh.quaternion.copy(bt.quat);
      }
      if (!finished) placement = aheadCount + 1;

      // --- Position Player Craft & 3D Chase Camera along Spline ---
      const pt = sampleTrackAt(playerU);
      const targetRoll = Math.max(-0.55, Math.min(0.55, -vx * 0.022));
      shipRoll += (targetRoll - shipRoll) * Math.min(1, dt * 12);

      racerGroup.position.copy(pt.pos).addScaledVector(pt.right, playerLaneX).addScaledVector(pt.up, playerY);
      racerGroup.quaternion.copy(pt.quat);
      racerGroup.rotateZ(shipRoll);

      const flameScale = overdriveTimer > 0 ? 2.2 : isTurbo ? 1.7 : 1.0;
      thrusterLeft.scale.z = 0.6 * flameScale + Math.sin(performance.now() * 0.04) * 0.14;
      thrusterRight.scale.z = 0.6 * flameScale + Math.cos(performance.now() * 0.04) * 0.14;

      // 3D Exhaust cube trail
      exhaustTimer -= dt;
      if (exhaustTimer <= 0) {
        exhaustTimer = 0.04;
        const ex = new THREE.Mesh(exhaustGeom, overdriveTimer > 0 ? padMat : thrusterMat);
        ex.position.copy(racerGroup.position).addScaledVector(pt.tangent, -1.6);
        ex.quaternion.copy(pt.quat);
        group.add(ex);
        exhaustCubes.push({ mesh: ex, life: 0.25 });
      }
      for (let i = exhaustCubes.length - 1; i >= 0; i--) {
        const ex = exhaustCubes[i];
        ex.life -= dt;
        ex.mesh.scale.multiplyScalar(0.9);
        if (ex.life <= 0) {
          group.remove(ex.mesh);
          exhaustCubes.splice(i, 1);
        }
      }

      // Dynamic Hyper-FOV Chase Camera
      const targetFov = Math.min(MAX_FOV, BASE_FOV + Math.max(0, (speed - 62) * 0.45));
      if (Math.abs(cameraRef.fov - targetFov) > 0.05) {
        cameraRef.fov += (targetFov - cameraRef.fov) * Math.min(1, dt * 6);
        cameraRef.updateProjectionMatrix();
      }
      const camPos = pt.pos
        .clone()
        .addScaledVector(pt.right, playerLaneX * 0.72)
        .addScaledVector(pt.up, playerY * 0.65 + 2.7)
        .addScaledVector(pt.tangent, -5.6);
      const aheadPt = sampleTrackAt(playerU + 0.025);
      const lookPos = aheadPt.pos
        .clone()
        .addScaledVector(aheadPt.right, playerLaneX * 0.45)
        .addScaledVector(aheadPt.up, 1.4);

      cameraRef.position.copy(camPos);
      cameraRef.up.copy(pt.up);
      cameraRef.lookAt(lookPos);

      // Anchor Sky HUD & Speed Streaks smoothly in front of the racer
      const hudPt = sampleTrackAt(playerU + 0.015);
      skyHudGroup.position.copy(hudPt.pos);
      skyHudGroup.quaternion.copy(hudPt.quat);

      for (const s of speedStreaks) {
        s.position.copy(racerGroup.position)
          .addScaledVector(pt.right, (Math.random() - 0.5) * 26)
          .addScaledVector(pt.up, 1 + Math.random() * 10)
          .addScaledVector(pt.tangent, 12 + Math.random() * 45);
        s.quaternion.copy(pt.quat);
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
        cameraRef.up.set(0, 1, 0);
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
      padGeom.dispose();
      rampGeom.dispose();
      hazardGeom.dispose();
      hudCubeGeom.dispose();

      racerMat.dispose();
      canopyMat.dispose();
      thrusterMat.dispose();
      botMats.forEach((m) => m.dispose());
      deckMat.dispose();
      laneDashMat.dispose();
      railCyanMat.dispose();
      railMagentaMat.dispose();
      archMat.dispose();
      finishMat.dispose();
      towerMat.dispose();
      streakMat.dispose();
      padMat.dispose();
      rampMat.dispose();
      hazardMat.dispose();
      hudCyanMat.dispose();
      hudPinkMat.dispose();
    },
  };
}
