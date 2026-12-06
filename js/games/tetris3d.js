// Tetris 3D — Low-res PS1-style 3D cube Tetris with exploding line clears & game-over reform

export function createTetris3DGame() {
  const COLS = 10;
  const ROWS = 18;
  const CELL = 1.05;
  const OFFSET_X = -((COLS - 1) * CELL) / 2;
  const OFFSET_Y = -((ROWS - 1) * CELL) / 2;

  const SHAPES = [
    { color: 0x79c0ff, cells: [[0, 0], [1, 0], [2, 0], [3, 0]] }, // I
    { color: 0xffd33d, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] }, // O
    { color: 0xd2a8ff, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] }, // T
    { color: 0x7ee787, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] }, // S
    { color: 0xff7b72, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] }, // Z
    { color: 0x58a6ff, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] }, // J
    { color: 0xffa657, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] }, // L
  ];

  const DIGIT_FONT = {
    '0': ['111', '101', '101', '101', '111'],
    '1': ['010', '110', '010', '010', '111'],
    '2': ['111', '001', '111', '100', '111'],
    '3': ['111', '001', '111', '001', '111'],
    '4': ['101', '101', '111', '001', '001'],
    '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'],
    '7': ['111', '001', '001', '010', '010'],
    '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '111'],
    S: ['111', '100', '111', '001', '111'],
    C: ['111', '100', '100', '100', '111'],
    O: ['111', '101', '101', '101', '111'],
    R: ['110', '101', '110', '101', '101'],
    E: ['111', '100', '110', '100', '111'],
    L: ['100', '100', '100', '100', '111'],
    I: ['111', '010', '010', '010', '111'],
    N: ['101', '111', '111', '101', '101'],
  };

  const group = new THREE.Group();
  const scoreGroup = new THREE.Group();
  const linesGroup = new THREE.Group();
  const nextGroup = new THREE.Group();
  group.add(scoreGroup);
  group.add(linesGroup);
  group.add(nextGroup);
  const borderCubes = [];
  const labelCubes = [];
  const explodingBlocks = [];
  const board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  const activeMeshes = [];
  const nextMeshes = [];
  const nextStartPositions = [];
  const nextTargetPositions = [];
  const scoreCubes = [];
  const linesCubes = [];

  const cubeGeom = new THREE.BoxGeometry(0.95, 0.95, 0.95);
  const scoreCubeGeom = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  const labelCubeGeom = new THREE.BoxGeometry(0.22, 0.22, 0.22);
  const scoreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x1f6feb,
    emissiveIntensity: 0.25,
    flatShading: true,
    roughness: 0.25,
  });
  const borderMat = new THREE.MeshStandardMaterial({
    color: 0x30363d,
    flatShading: true,
    roughness: 0.5,
  });
  const shapeMats = SHAPES.map(
    (s) =>
      new THREE.MeshStandardMaterial({
        color: s.color,
        emissive: s.color,
        emissiveIntensity: 0.18,
        flatShading: true,
        roughness: 0.25,
      })
  );

  let cameraRef = null;
  let hudEl = null;
  let currentPiece = null;
  let dropTimer = 0;
  let dropInterval = 0.65;
  let score = 0;
  let lines = 0;
  let gameOver = false;
  let isReforming = false;
  let reformProgress = 0;
  const REFORM_DURATION = 0.6;

  function gridToWorld(gx, gy) {
    return new THREE.Vector3(OFFSET_X + gx * CELL, OFFSET_Y + gy * CELL, 0);
  }

  let visualX = 0;
  let visualY = 0;
  let nextType = Math.floor(Math.random() * SHAPES.length);
  let nextMorph = 1;
  let scoreMorph = 1;
  let linesMorph = 1;
  const NEXT_CENTER = new THREE.Vector3(8.5, 4.5, 0);

  function buildBlockLabel(word, startX, baseY) {
    const step = 0.36;
    const spacing = 1.42;

    for (let i = 0; i < word.length; i++) {
      const rows = DIGIT_FONT[word[i]];
      if (!rows) continue;
      const cx = startX + i * spacing;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (rows[r][c] !== '1') continue;
          const m = new THREE.Mesh(labelCubeGeom, scoreMat);
          m.position.set(cx + (c - 1) * step, baseY + (2 - r) * step, 0);
          group.add(m);
          labelCubes.push({ mesh: m, homePos: m.position.clone() });
        }
      }
    }
  }

  function renderBlockNumber(value, pool, targetGroup, baseY, animate = true) {
    const text = String(value);
    const step = 0.48;
    const digitSpacing = 1.85;
    const startX = -8.2 - (text.length - 1) * digitSpacing;

    const targets = [];
    for (let i = 0; i < text.length; i++) {
      const rows = DIGIT_FONT[text[i]];
      if (!rows) continue;
      const cx = startX + i * digitSpacing;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (rows[r][c] !== '1') continue;
          targets.push(new THREE.Vector3(cx + (c - 1) * step, baseY + (2 - r) * step, 0));
        }
      }
    }

    while (pool.length < targets.length) {
      const m = new THREE.Mesh(scoreCubeGeom, scoreMat);
      m.position.set(-8.2, baseY, 0);
      m.scale.setScalar(0.001);
      targetGroup.add(m);
      pool.push({
        mesh: m,
        startPos: m.position.clone(),
        targetPos: m.position.clone(),
        startScale: 0.001,
        targetScale: 0.001,
      });
    }

    for (let i = 0; i < pool.length; i++) {
      const sc = pool[i];
      sc.startPos.copy(sc.mesh.position);
      sc.startScale = sc.mesh.scale.x;
      if (i < targets.length) {
        sc.targetPos.copy(targets[i]);
        sc.targetScale = 1;
        if (!animate) {
          sc.mesh.position.copy(targets[i]);
          sc.mesh.scale.setScalar(1);
        }
      } else {
        sc.targetPos.set(-8.2, baseY, 0);
        sc.targetScale = 0.001;
        if (!animate) {
          sc.mesh.scale.setScalar(0.001);
        }
      }
    }
    return animate ? 0 : 1;
  }

  function updateHud() {
    scoreMorph = renderBlockNumber(score, scoreCubes, scoreGroup, 4.6, true);
    linesMorph = renderBlockNumber(lines, linesCubes, linesGroup, -1.6, true);
    if (!hudEl) return;
    if (gameOver) {
      hudEl.textContent = `GAME OVER  •  Space / Click to retry`;
    } else {
      hudEl.textContent = `TETRIS 3D  •  ←/→ Move  ↑ Rotate  Space Drop`;
    }
  }

  function buildBorder() {
    for (let r = -1; r <= ROWS; r++) {
      for (const c of [-1, COLS]) {
        if (r === ROWS) continue;
        const m = new THREE.Mesh(cubeGeom, borderMat);
        m.position.copy(gridToWorld(c, r));
        group.add(m);
        borderCubes.push({ mesh: m, homePos: m.position.clone() });
      }
    }
    for (let c = 0; c < COLS; c++) {
      const m = new THREE.Mesh(cubeGeom, borderMat);
      m.position.copy(gridToWorld(c, -1));
      group.add(m);
      borderCubes.push({ mesh: m, homePos: m.position.clone() });
    }
  }

  function collides(cells, gx, gy) {
    for (const [cx, cy] of cells) {
      const nx = gx + cx;
      const ny = gy + cy;
      if (nx < 0 || nx >= COLS || ny < 0) return true;
      if (ny < ROWS && board[ny][nx] !== null) return true;
    }
    return false;
  }

  function syncActivePiece(snap = false) {
    if (activeMeshes.length !== (currentPiece ? currentPiece.cells.length : 0)) {
      activeMeshes.forEach((m) => group.remove(m));
      activeMeshes.length = 0;
      if (!currentPiece) return;
      const mat = shapeMats[currentPiece.type];
      for (let i = 0; i < currentPiece.cells.length; i++) {
        const m = new THREE.Mesh(cubeGeom, mat);
        group.add(m);
        activeMeshes.push(m);
      }
    }
    if (!currentPiece) return;
    if (snap) {
      visualX = currentPiece.x;
      visualY = currentPiece.y;
    }
    for (let i = 0; i < currentPiece.cells.length; i++) {
      const [cx, cy] = currentPiece.cells[i];
      activeMeshes[i].position.copy(gridToWorld(visualX + cx, visualY + cy));
    }
  }

  function updateNextPreview(animateMorph = true) {
    const shape = SHAPES[nextType];
    const mat = shapeMats[nextType];
    const minX = Math.min(...shape.cells.map(([x]) => x));
    const maxX = Math.max(...shape.cells.map(([x]) => x));
    const minY = Math.min(...shape.cells.map(([, y]) => y));
    const maxY = Math.max(...shape.cells.map(([, y]) => y));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    if (nextMeshes.length === 0) {
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(cubeGeom, mat);
        m.scale.setScalar(0.85);
        nextGroup.add(m);
        nextMeshes.push(m);
        nextStartPositions.push(new THREE.Vector3());
        nextTargetPositions.push(new THREE.Vector3());
      }
    }

    for (let i = 0; i < 4; i++) {
      const m = nextMeshes[i];
      m.material = mat;
      const [gx, gy] = shape.cells[i];
      nextTargetPositions[i].set(
        NEXT_CENTER.x + (gx - cx) * CELL * 0.9,
        NEXT_CENTER.y + (gy - cy) * CELL * 0.9,
        0
      );
      if (animateMorph) {
        nextStartPositions[i].copy(m.position);
      } else {
        nextStartPositions[i].copy(nextTargetPositions[i]);
        m.position.copy(nextTargetPositions[i]);
      }
    }
    nextMorph = animateMorph ? 0 : 1;
  }

  function spawnPiece() {
    const type = nextType;
    nextType = Math.floor(Math.random() * SHAPES.length);
    updateNextPreview(true);

    const cells = SHAPES[type].cells.map(([x, y]) => [x, y]);
    const x = Math.floor(COLS / 2) - 2;
    const y = ROWS - 2;
    if (collides(cells, x, y)) {
      triggerGameOverExplosion();
      return;
    }
    currentPiece = { type, cells, x, y };
    syncActivePiece(true);
  }

  function rotateCells(cells) {
    const maxY = Math.max(...cells.map(([, y]) => y));
    return cells.map(([x, y]) => [maxY - y, x]);
  }

  function clearFullLines() {
    let cleared = 0;
    for (let r = 0; r < ROWS; r++) {
      if (board[r].every((cell) => cell !== null)) {
        cleared++;
        for (let c = 0; c < COLS; c++) {
          const mesh = board[r][c];
          explodingBlocks.push({
            mesh,
            isBorder: false,
            vx: (Math.random() - 0.5) * 18,
            vy: 6 + Math.random() * 10,
            vz: 4 + Math.random() * 14,
            rx: (Math.random() - 0.5) * 12,
            ry: (Math.random() - 0.5) * 12,
            rz: (Math.random() - 0.5) * 12,
            life: 1.2,
          });
        }
        // Shift rows above down
        for (let rr = r; rr < ROWS - 1; rr++) {
          board[rr] = board[rr + 1];
          for (let c = 0; c < COLS; c++) {
            if (board[rr][c]) {
              board[rr][c].position.copy(gridToWorld(c, rr));
            }
          }
        }
        board[ROWS - 1] = Array(COLS).fill(null);
        r--;
      }
    }
    if (cleared > 0) {
      lines += cleared;
      score += [0, 100, 300, 500, 800][cleared] || cleared * 200;
      dropInterval = Math.max(0.14, 0.65 - lines * 0.015);
      updateHud();
    }
  }

  function lockPiece() {
    if (!currentPiece) return;
    const mat = shapeMats[currentPiece.type];
    for (const [cx, cy] of currentPiece.cells) {
      const nx = currentPiece.x + cx;
      const ny = currentPiece.y + cy;
      if (ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS) {
        const m = new THREE.Mesh(cubeGeom, mat);
        m.position.copy(gridToWorld(nx, ny));
        group.add(m);
        board[ny][nx] = m;
      }
    }
    activeMeshes.forEach((m) => group.remove(m));
    activeMeshes.length = 0;
    currentPiece = null;
    clearFullLines();
    spawnPiece();
  }

  function triggerGameOverExplosion() {
    gameOver = true;
    currentPiece = null;
    activeMeshes.forEach((m) => group.remove(m));
    activeMeshes.length = 0;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const m = board[r][c];
        if (m) {
          board[r][c] = null;
          explodingBlocks.push({
            mesh: m,
            isBorder: false,
            vx: (Math.random() - 0.5) * 24,
            vy: 6 + Math.random() * 14,
            vz: (Math.random() - 0.3) * 20,
            rx: (Math.random() - 0.5) * 10,
            ry: (Math.random() - 0.5) * 10,
            rz: (Math.random() - 0.5) * 10,
            life: 99,
          });
        }
      }
    }

    for (const b of borderCubes) {
      explodingBlocks.push({
        mesh: b.mesh,
        isBorder: true,
        homePos: b.homePos,
        vx: (Math.random() - 0.5) * 22,
        vy: 4 + Math.random() * 12,
        vz: (Math.random() - 0.3) * 18,
        rx: (Math.random() - 0.5) * 10,
        ry: (Math.random() - 0.5) * 10,
        rz: (Math.random() - 0.5) * 10,
        life: 99,
      });
    }
    for (const m of nextMeshes) {
      explodingBlocks.push({
        mesh: m,
        isBorder: true,
        homePos: m.position.clone(),
        vx: (Math.random() - 0.5) * 20,
        vy: 5 + Math.random() * 12,
        vz: (Math.random() - 0.3) * 18,
        rx: (Math.random() - 0.5) * 10,
        ry: (Math.random() - 0.5) * 10,
        rz: (Math.random() - 0.5) * 10,
        life: 99,
      });
    }
    for (const lc of labelCubes) {
      explodingBlocks.push({
        mesh: lc.mesh,
        isBorder: true,
        homePos: lc.homePos,
        vx: (Math.random() - 0.5) * 20,
        vy: 5 + Math.random() * 12,
        vz: (Math.random() - 0.3) * 18,
        rx: (Math.random() - 0.5) * 10,
        ry: (Math.random() - 0.5) * 10,
        rz: (Math.random() - 0.5) * 10,
        life: 99,
      });
    }
    for (const sc of [...scoreCubes, ...linesCubes]) {
      if (sc.targetScale <= 0.01) continue;
      explodingBlocks.push({
        mesh: sc.mesh,
        isBorder: true,
        homePos: sc.targetPos.clone(),
        vx: (Math.random() - 0.5) * 20,
        vy: 5 + Math.random() * 12,
        vz: (Math.random() - 0.3) * 18,
        rx: (Math.random() - 0.5) * 10,
        ry: (Math.random() - 0.5) * 10,
        rz: (Math.random() - 0.5) * 10,
        life: 99,
      });
    }
    updateHud();
  }

  function startReform() {
    gameOver = false;
    isReforming = true;
    reformProgress = 0;
    score = 0;
    lines = 0;
    dropInterval = 0.65;

    for (const b of explodingBlocks) {
      b.startPos = b.mesh.position.clone();
      b.startRot = b.mesh.rotation.clone();
      if (!b.isBorder) {
        b.targetPos = new THREE.Vector3(0, -25, -10);
      } else {
        b.targetPos = b.homePos;
      }
    }
    updateHud();
  }

  function finishReform() {
    isReforming = false;
    for (const b of explodingBlocks) {
      if (!b.isBorder) group.remove(b.mesh);
      else {
        b.mesh.position.copy(b.homePos);
        b.mesh.rotation.set(0, 0, 0);
      }
    }
    explodingBlocks.length = 0;
    spawnPiece();
    updateHud();
  }

  function onKeyDown(e) {
    if (isReforming) return;
    if (gameOver) {
      if (e.code === 'Space' || e.code === 'Enter') startReform();
      return;
    }
    if (!currentPiece) return;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      if (!collides(currentPiece.cells, currentPiece.x - 1, currentPiece.y)) {
        currentPiece.x -= 1;
        syncActivePiece();
      }
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      if (!collides(currentPiece.cells, currentPiece.x + 1, currentPiece.y)) {
        currentPiece.x += 1;
        syncActivePiece();
      }
    } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      const rot = rotateCells(currentPiece.cells);
      if (!collides(rot, currentPiece.x, currentPiece.y)) {
        currentPiece.cells = rot;
        syncActivePiece();
      }
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      if (!collides(currentPiece.cells, currentPiece.x, currentPiece.y - 1)) {
        currentPiece.y -= 1;
        syncActivePiece();
      } else {
        lockPiece();
      }
    } else if (e.code === 'Space') {
      while (!collides(currentPiece.cells, currentPiece.x, currentPiece.y - 1)) {
        currentPiece.y -= 1;
        score += 2;
      }
      lockPiece();
      updateHud();
    }
  }

  function onPointerDown(e) {
    if (e.target.closest('button')) return;
    if (gameOver && !isReforming) startReform();
  }

  return {
    init(scene, camera, hud) {
      cameraRef = camera;
      hudEl = hud;
      scene.add(group);

      camera.fov = 60;
      camera.updateProjectionMatrix();
      camera.position.set(0, 0, 24);
      camera.lookAt(0, 0, 0);

      buildBorder();
      buildBlockLabel('SCORE', -13.4, 7.8);
      buildBlockLabel('LINES', -13.4, 1.4);
      updateNextPreview(false);
      spawnPiece();
      updateHud();

      window.addEventListener('keydown', onKeyDown);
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
        if (reformProgress >= 1) finishReform();
        return;
      }

      for (let i = explodingBlocks.length - 1; i >= 0; i--) {
        const b = explodingBlocks[i];
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;
        b.vy -= 22 * dt;
        b.mesh.rotation.x += b.rx * dt;
        b.mesh.rotation.y += b.ry * dt;
        b.mesh.rotation.z += b.rz * dt;
        b.life -= dt;
        if (b.life <= 0 && !b.isBorder) {
          group.remove(b.mesh);
          explodingBlocks.splice(i, 1);
        }
      }

      // Smoothly reform Next Block preview cubes & gently rotate them
      if (nextMeshes.length === 4 && !gameOver) {
        if (nextMorph < 1) {
          nextMorph = Math.min(1, nextMorph + dt * 4.5);
          const eased = 1 - Math.pow(1 - nextMorph, 3);
          for (let i = 0; i < 4; i++) {
            nextMeshes[i].position.lerpVectors(nextStartPositions[i], nextTargetPositions[i], eased);
          }
        }
        const tNow = performance.now() * 0.002;
        for (let i = 0; i < 4; i++) {
          nextMeshes[i].rotation.x = Math.sin(tNow + i * 0.4) * 0.14;
          nextMeshes[i].rotation.y = Math.cos(tNow + i * 0.4) * 0.14;
        }
      }

      // Snappy 3D Score & Lines cubes transform with smooth middle frames
      if (scoreMorph < 1 && !gameOver) {
        scoreMorph = Math.min(1, scoreMorph + dt * 14.0);
        const eased = 1 - Math.pow(1 - scoreMorph, 3);
        for (const sc of scoreCubes) {
          sc.mesh.position.lerpVectors(sc.startPos, sc.targetPos, eased);
          const s = sc.startScale + (sc.targetScale - sc.startScale) * eased;
          sc.mesh.scale.setScalar(s);
        }
      }
      if (linesMorph < 1 && !gameOver) {
        linesMorph = Math.min(1, linesMorph + dt * 14.0);
        const eased = 1 - Math.pow(1 - linesMorph, 3);
        for (const lc of linesCubes) {
          lc.mesh.position.lerpVectors(lc.startPos, lc.targetPos, eased);
          const s = lc.startScale + (lc.targetScale - lc.startScale) * eased;
          lc.mesh.scale.setScalar(s);
        }
      }

      if (gameOver || !currentPiece) return;

      dropTimer += dt;
      if (dropTimer >= dropInterval) {
        dropTimer = 0;
        if (!collides(currentPiece.cells, currentPiece.x, currentPiece.y - 1)) {
          currentPiece.y -= 1;
        } else {
          lockPiece();
          return;
        }
      }

      // Snappy grid movement with a quick smooth middle frame
      visualX += (currentPiece.x - visualX) * Math.min(1, dt * 42);
      visualY += (currentPiece.y - visualY) * Math.min(1, dt * 42);
      syncActivePiece(false);
    },

    dispose(scene) {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
      scene.remove(group);
      cubeGeom.dispose();
      scoreCubeGeom.dispose();
      labelCubeGeom.dispose();
      borderMat.dispose();
      scoreMat.dispose();
      shapeMats.forEach((m) => m.dispose());
    },
  };
}
