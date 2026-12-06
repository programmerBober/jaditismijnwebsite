// Wall Flyer 3D — Third-person high-FOV fast-paced tunnel flyer (Play button = ship!)

export function createWallFlyerGame() {
  const GRID = 5;
  const CELL = 3.6;
  const HALF_SPAN = ((GRID - 1) * CELL) / 2; // 7.2
  const WALL_DEPTH = 2.2;
  const BASE_FOV = 112;
  const MAX_FOV = 126;

  const group = new THREE.Group();
  const walls = [];
  const tunnelMarkers = [];
  const explodingBlocks = [];
  const keys = new Set();

  let cameraRef = null;
  let hudEl = null;
  let shipMesh = null;

  let playerX = 0;
  let playerY = 0;
  let targetX = 0;
  let targetY = 0;
  let shipRoll = 0;
  let shipPitch = 0;

  let speed = 48;
  let spawnTimer = 0;
  let score = 0;
  let gameOver = false;
  let isReforming = false;
  let reformProgress = 0;
  const REFORM_DURATION = 0.65;

  const shipGeom = new THREE.ConeGeometry(1.15, 2.4, 3);
  shipGeom.rotateX(-Math.PI / 2);
  const wallCubeGeom = new THREE.BoxGeometry(3.35, 3.35, WALL_DEPTH);
  const markerGeom = new THREE.BoxGeometry(0.45, 0.45, 3.6);

  const shipMat = new THREE.MeshStandardMaterial({
    color: 0xa5d6ff,
    emissive: 0x388bfd,
    emissiveIntensity: 0.95,
    flatShading: true,
    roughness: 0.2,
    metalness: 0.1,
  });

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    flatShading: true,
    roughness: 0.25,
    metalness: 0.05,
  });

  const markerMat = new THREE.MeshStandardMaterial({
    color: 0x58a6ff,
    emissive: 0x1f6feb,
    emissiveIntensity: 0.5,
    flatShading: true,
    roughness: 0.4,
  });

  function updateHud() {
    if (!hudEl) return;
    if (gameOver) {
      hudEl.textContent = `CRASHED! — Score: ${score}  •  Press Space / Click to retry`;
    } else {
      hudEl.textContent = `WALL FLYER 3D  •  Score: ${score}  •  WASD / Arrows / Mouse`;
    }
  }

  function spawnWall(zPos = -140, fixedOpenX = null, fixedOpenY = null) {
    const wallGroup = new THREE.Group();
    let openW = 2;
    let openH = 2;
    if (fixedOpenX === null && score >= 8 && Math.random() < 0.45) {
      if (Math.random() < 0.5) {
        openW = 2;
        openH = 1;
      } else {
        openW = 1;
        openH = 2;
      }
    }

    const openX =
      fixedOpenX !== null ? fixedOpenX : Math.floor(Math.random() * (GRID - openW + 1));
    const openY =
      fixedOpenY !== null ? fixedOpenY : Math.floor(Math.random() * (GRID - openH + 1));

    for (let gx = 0; gx < GRID; gx++) {
      for (let gy = 0; gy < GRID; gy++) {
        const inOpenX = gx >= openX && gx < openX + openW;
        const inOpenY = gy >= openY && gy < openY + openH;
        if (inOpenX && inOpenY) continue;

        const cube = new THREE.Mesh(wallCubeGeom, wallMat);
        cube.position.set(gx * CELL - HALF_SPAN, gy * CELL - HALF_SPAN, 0);
        wallGroup.add(cube);
      }
    }

    wallGroup.position.z = zPos;
    group.add(wallGroup);

    const minX = openX * CELL - HALF_SPAN - CELL * 0.42;
    const maxX = (openX + openW - 1) * CELL - HALF_SPAN + CELL * 0.42;
    const minY = openY * CELL - HALF_SPAN - CELL * 0.42;
    const maxY = (openY + openH - 1) * CELL - HALF_SPAN + CELL * 0.42;

    walls.push({
      group: wallGroup,
      minX,
      maxX,
      minY,
      maxY,
      passed: false,
    });
  }

  function triggerExplosion() {
    explodingBlocks.length = 0;

    // Explode every cube in all active walls
    const worldPos = new THREE.Vector3();
    for (const w of walls) {
      while (w.group.children.length > 0) {
        const cube = w.group.children[0];
        cube.getWorldPosition(worldPos);
        w.group.remove(cube);
        cube.position.copy(worldPos);
        group.add(cube);

        const dirX = cube.position.x - playerX + (Math.random() - 0.5) * 3;
        const dirY = cube.position.y - playerY + (Math.random() - 0.5) * 3;
        const dirZ = (Math.random() - 0.35) * 28;
        const burst = 14 + Math.random() * 26;
        const len = Math.hypot(dirX, dirY) || 1;

        explodingBlocks.push({
          mesh: cube,
          isMarker: false,
          vx: (dirX / len) * burst,
          vy: (dirY / len) * burst + 6,
          vz: dirZ,
          rx: (Math.random() - 0.5) * 10,
          ry: (Math.random() - 0.5) * 10,
          rz: (Math.random() - 0.5) * 10,
        });
      }
      group.remove(w.group);
    }
    walls.length = 0;

    // Explode tunnel corner markers too
    for (const m of tunnelMarkers) {
      const burst = 12 + Math.random() * 20;
      const angle = Math.atan2(m.position.y, m.position.x) + (Math.random() - 0.5) * 0.6;
      explodingBlocks.push({
        mesh: m,
        isMarker: true,
        vx: Math.cos(angle) * burst,
        vy: Math.sin(angle) * burst + 4,
        vz: (Math.random() - 0.5) * 24,
        rx: (Math.random() - 0.5) * 10,
        ry: (Math.random() - 0.5) * 10,
        rz: (Math.random() - 0.5) * 10,
      });
    }
  }

  function startReform() {
    if (explodingBlocks.length === 0) {
      resetRun();
      return;
    }

    gameOver = false;
    isReforming = true;
    reformProgress = 0;
    score = 0;
    speed = 48;
    playerX = 0;
    playerY = 0;
    targetX = 0;
    targetY = 0;
    shipRoll = 0;
    shipPitch = 0;

    // Target positions for reforming: first 5x5 wall at z = -110 + tunnel markers
    const wallTargets = [];
    for (let gx = 0; gx < GRID; gx++) {
      for (let gy = 0; gy < GRID; gy++) {
        if (gx >= 1 && gx <= 2 && gy >= 1 && gy <= 2) continue;
        wallTargets.push(new THREE.Vector3(gx * CELL - HALF_SPAN, gy * CELL - HALF_SPAN, -110));
      }
    }

    const cornerDist = HALF_SPAN + 2.4;
    const markerTargets = [];
    for (let z = 6; z >= -138; z -= 12) {
      for (const cx of [-cornerDist, cornerDist]) {
        for (const cy of [-cornerDist, cornerDist]) {
          markerTargets.push(new THREE.Vector3(cx, cy, z));
        }
      }
    }

    let wallIdx = 0;
    let markerIdx = 0;
    for (const b of explodingBlocks) {
      b.startPos = b.mesh.position.clone();
      b.startRot = b.mesh.rotation.clone();
      if (b.isMarker) {
        b.targetPos = markerTargets[markerIdx % markerTargets.length];
        markerIdx++;
      } else {
        b.targetPos = wallTargets[wallIdx % wallTargets.length];
        wallIdx++;
      }
    }
    updateHud();
  }

  function finishReform() {
    isReforming = false;
    for (const b of explodingBlocks) {
      if (!b.isMarker) group.remove(b.mesh);
    }
    explodingBlocks.length = 0;
    spawnTimer = 0.85;
    spawnWall(-110, 1, 1);
  }

  function resetRun() {
    walls.forEach((w) => group.remove(w.group));
    walls.length = 0;
    explodingBlocks.forEach((b) => {
      if (!b.isMarker) group.remove(b.mesh);
    });
    explodingBlocks.length = 0;

    // Restore tunnel markers to their corner grid positions
    const cornerDist = HALF_SPAN + 2.4;
    let mIdx = 0;
    for (let z = 6; z >= -138; z -= 12) {
      for (const cx of [-cornerDist, cornerDist]) {
        for (const cy of [-cornerDist, cornerDist]) {
          const m = tunnelMarkers[mIdx++];
          if (m) {
            m.position.set(cx, cy, z);
            m.rotation.set(0, 0, 0);
          }
        }
      }
    }

    playerX = 0;
    playerY = 0;
    targetX = 0;
    targetY = 0;
    shipRoll = 0;
    shipPitch = 0;
    speed = 48;
    spawnTimer = 0.85;
    score = 0;
    gameOver = false;

    // Seed the exact first 5x5 wall at z = -110 that the menu blocks reshaped into
    spawnWall(-110, 1, 1);

    if (shipMesh) {
      shipMesh.position.set(0, 0, 0);
      shipMesh.scale.set(1.25, 0.55, 1.0);
      shipMesh.rotation.set(0, 0, 0);
    }

    if (cameraRef) {
      cameraRef.fov = BASE_FOV;
      cameraRef.updateProjectionMatrix();
      cameraRef.position.set(0, 1.6, 5.0);
      cameraRef.lookAt(0, 0, -30);
    }
    updateHud();
  }

  function onKeyDown(e) {
    keys.add(e.code);
    if (gameOver && (e.code === 'Space' || e.code === 'Enter')) {
      startReform();
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onPointerMove(e) {
    if (gameOver || isReforming || keys.size > 0) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = -(e.clientY / window.innerHeight) * 2 + 1;
    targetX = Math.max(-HALF_SPAN, Math.min(HALF_SPAN, nx * (HALF_SPAN + 0.5)));
    targetY = Math.max(-HALF_SPAN, Math.min(HALF_SPAN, ny * (HALF_SPAN + 0.5)));
  }

  function onPointerDown(e) {
    if (e.target.closest('button')) return;
    if (gameOver) {
      startReform();
    }
  }

  return {
    init(scene, camera, hud) {
      cameraRef = camera;
      hudEl = hud;
      scene.add(group);

      // The Play button is now your third-person 3D ship!
      shipMesh = new THREE.Mesh(shipGeom, shipMat);
      group.add(shipMesh);

      // Tunnel corner guide markers for high-FOV speed sensation
      const cornerDist = HALF_SPAN + 2.4;
      for (let z = 6; z >= -138; z -= 12) {
        for (const cx of [-cornerDist, cornerDist]) {
          for (const cy of [-cornerDist, cornerDist]) {
            const m = new THREE.Mesh(markerGeom, markerMat);
            m.position.set(cx, cy, z);
            group.add(m);
            tunnelMarkers.push(m);
          }
        }
      }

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
            b.startRot.x * (1 - eased),
            b.startRot.y * (1 - eased),
            b.startRot.z * (1 - eased)
          );
        }

        shipMesh.position.lerp(new THREE.Vector3(0, 0, 0), Math.min(1, dt * 10));
        shipMesh.rotation.set(
          shipMesh.rotation.x * (1 - eased),
          0,
          shipMesh.rotation.z * (1 - eased)
        );
        cameraRef.position.lerp(new THREE.Vector3(0, 1.6, 5.0), Math.min(1, dt * 8));
        cameraRef.lookAt(0, 0, -30);
        cameraRef.fov += (BASE_FOV - cameraRef.fov) * Math.min(1, dt * 8);
        cameraRef.updateProjectionMatrix();

        if (reformProgress >= 1) {
          finishReform();
        }
        return;
      }

      if (gameOver) {
        shipMesh.rotation.x += dt * 6;
        shipMesh.rotation.z += dt * 8;
        for (const b of explodingBlocks) {
          b.mesh.position.x += b.vx * dt;
          b.mesh.position.y += b.vy * dt;
          b.mesh.position.z += b.vz * dt;
          b.vy -= 18 * dt;
          b.mesh.rotation.x += b.rx * dt;
          b.mesh.rotation.y += b.ry * dt;
          b.mesh.rotation.z += b.rz * dt;
        }
        return;
      }

      // Snappy keyboard steering
      const steerSpeed = 24;
      let moveX = 0;
      let moveY = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) moveX -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) moveX += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) moveY += 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) moveY -= 1;

      if (moveX !== 0 || moveY !== 0) {
        targetX = Math.max(-HALF_SPAN, Math.min(HALF_SPAN, targetX + moveX * steerSpeed * dt));
        targetY = Math.max(-HALF_SPAN, Math.min(HALF_SPAN, targetY + moveY * steerSpeed * dt));
      }

      const prevX = playerX;
      const prevY = playerY;
      playerX += (targetX - playerX) * Math.min(1, dt * 16);
      playerY += (targetY - playerY) * Math.min(1, dt * 16);

      const vx = (playerX - prevX) / Math.max(dt, 0.001);
      const vy = (playerY - prevY) / Math.max(dt, 0.001);
      const targetRoll = Math.max(-0.65, Math.min(0.65, -vx * 0.032));
      const targetPitch = Math.max(-0.35, Math.min(0.35, vy * 0.02));
      shipRoll += (targetRoll - shipRoll) * Math.min(1, dt * 12);
      shipPitch += (targetPitch - shipPitch) * Math.min(1, dt * 12);

      // Update Play-button ship transform
      shipMesh.position.set(playerX, playerY, 0);
      shipMesh.rotation.set(shipPitch, 0, shipRoll);

      // Dynamic high-FOV scaling with speed
      const targetFov = Math.min(MAX_FOV, BASE_FOV + (speed - 48) * 0.3);
      if (Math.abs(cameraRef.fov - targetFov) > 0.05) {
        cameraRef.fov += (targetFov - cameraRef.fov) * Math.min(1, dt * 6);
        cameraRef.updateProjectionMatrix();
      }

      // Third-person chase camera trailing behind the Play-button ship
      cameraRef.position.set(playerX * 0.7, playerY * 0.7 + 1.6, 5.0);
      cameraRef.lookAt(playerX * 0.85, playerY * 0.85, -30);
      cameraRef.rotation.z += shipRoll * 0.25;

      // Stream tunnel corner markers
      for (const m of tunnelMarkers) {
        m.position.z += speed * dt;
        if (m.position.z > 10) {
          m.position.z -= 144;
        }
      }

      // Spawn & advance cube walls
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnWall();
        spawnTimer = Math.max(0.42, 1.05 - (speed - 48) * 0.013);
      }

      for (let i = walls.length - 1; i >= 0; i--) {
        const w = walls[i];
        w.group.position.z += speed * dt;

        if (!w.passed && w.group.position.z >= -WALL_DEPTH * 0.5) {
          const insideOpening =
            playerX >= w.minX &&
            playerX <= w.maxX &&
            playerY >= w.minY &&
            playerY <= w.maxY;

          if (insideOpening) {
            w.passed = true;
            score += 1;
            speed = Math.min(92, speed + 1.5);
            updateHud();
          } else {
            gameOver = true;
            triggerExplosion();
            updateHud();
            break;
          }
        }

        if (w.group.position.z > 12) {
          group.remove(w.group);
          walls.splice(i, 1);
        }
      }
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
      shipGeom.dispose();
      wallCubeGeom.dispose();
      markerGeom.dispose();
      shipMat.dispose();
      wallMat.dispose();
      markerMat.dispose();
    },
  };
}
