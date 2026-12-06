import { GAME_SLOTS } from './gameRegistry.js';

// 5x3 pixel-block font (each string is 5 rows of 3 chars)
const PIXEL_FONT = {
  M: ['101', '111', '101', '101', '101'],
  E: ['111', '100', '110', '100', '111'],
  N: ['101', '111', '111', '101', '101'],
  U: ['101', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '001', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
};

const GRID_SPACING_X = 6.2;
const GRID_SPACING_Y = 4.4;

export function getSlotCenter(slotIndex) {
  const col = slotIndex % 3;
  const row = Math.floor(slotIndex / 3);
  return new THREE.Vector3(
    (col - 1) * GRID_SPACING_X,
    (1 - row) * GRID_SPACING_Y - 1.2,
    0
  );
}

export function createMenu3D(scene, sourceCubes) {
  const menuGroup = new THREE.Group();
  menuGroup.visible = false;
  scene.add(menuGroup);

  const voxelGeom = new THREE.BoxGeometry(0.68, 0.68, 0.68);
  const titleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    flatShading: true,
    roughness: 0.25,
    metalness: 0.05,
  });

  const slotMaterials = GAME_SLOTS.map(
    () =>
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x000000,
        flatShading: true,
        roughness: 0.25,
        metalness: 0.05,
      })
  );

  const voxelCubes = [];

  function addVoxelGlyph(char, centerX, centerY, step, mat, slotIndex) {
    const rows = PIXEL_FONT[char];
    if (!rows) return;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        if (rows[r][c] !== '1') continue;
        const mesh = new THREE.Mesh(voxelGeom, mat);
        mesh.userData.slotIndex = slotIndex;
        menuGroup.add(mesh);

        const targetPos = new THREE.Vector3(
          centerX + (c - 1) * step,
          centerY + (2 - r) * step,
          0
        );
        voxelCubes.push({
          mesh,
          slotIndex,
          startPos: new THREE.Vector3(),
          targetPos,
          launchStartPos: new THREE.Vector3(),
          launchTargetPos: new THREE.Vector3(),
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  // Top 3D block text: "MENU"
  const titleWord = 'MENU';
  const titleStep = 0.72;
  const letterSpacing = 3.0;
  const startTitleX = -((titleWord.length - 1) * letterSpacing) / 2;
  for (let i = 0; i < titleWord.length; i++) {
    addVoxelGlyph(titleWord[i], startTitleX + i * letterSpacing, 8.6, titleStep, titleMat, -1);
  }

  // 9 Menu Slots (digits 1..9 formed out of 3D blocks in a 3x3 grid)
  for (let s = 0; s < 9; s++) {
    const center = getSlotCenter(s);
    addVoxelGlyph(String(s + 1), center.x, center.y, 0.74, slotMaterials[s], s);
  }

  let splitProgress = 0;
  let launchProgress = 0;
  let hoveredSlot = -1;
  const SPLIT_DURATION = 0.85;
  const LAUNCH_DURATION = 0.65;

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  return {
    startSplit() {
      splitProgress = 0;
      hoveredSlot = -1;
      menuGroup.visible = true;

      // Hide original 38 floating cubes as they split into the voxel menu cubes
      sourceCubes.forEach((c) => {
        c.mesh.visible = false;
      });

      // Each voxel cube spawns from one of the 38 existing cubes' positions
      voxelCubes.forEach((v, idx) => {
        const parent = sourceCubes[idx % sourceCubes.length];
        v.startPos.copy(parent.mesh.position);
        v.mesh.position.copy(v.startPos);
        v.mesh.scale.setScalar(1);
        v.mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      });
    },

    resetToIdle() {
      hoveredSlot = -1;
      menuGroup.visible = false;
      sourceCubes.forEach((c) => {
        c.mesh.visible = true;
        c.mesh.scale.setScalar(1);
      });
    },

    hideCubes() {
      menuGroup.visible = false;
      sourceCubes.forEach((c) => {
        c.mesh.visible = false;
      });
    },

    startLaunchTransition(gameId = 'wall-flyer') {
      launchProgress = 0;
      hoveredSlot = -1;
      menuGroup.visible = true;

      const wallTargets = [];

      if (gameId === 'tetris-3d') {
        // Reshape menu blocks into the 10x18 Tetris 3D border frame
        const COLS = 10;
        const ROWS = 18;
        const CELL = 1.05;
        const OX = -((COLS - 1) * CELL) / 2;
        const OY = -((ROWS - 1) * CELL) / 2;
        const scale = new THREE.Vector3(0.95 / 0.68, 0.95 / 0.68, 0.95 / 0.68);

        for (let r = -1; r < ROWS; r++) {
          for (const c of [-1, COLS]) {
            wallTargets.push({ pos: new THREE.Vector3(OX + c * CELL, OY + r * CELL, 0), scale });
          }
        }
        for (let c = 0; c < COLS; c++) {
          wallTargets.push({ pos: new THREE.Vector3(OX + c * CELL, OY - CELL, 0), scale });
        }

        voxelCubes.forEach((v, idx) => {
          v.launchStartPos.copy(v.mesh.position);
          v.launchStartScale = v.mesh.scale.clone();
          const t = wallTargets[idx % wallTargets.length];
          v.launchTargetPos.copy(t.pos);
          v.launchTargetScale = t.scale;
        });
        return;
      }

      if (gameId === 'cube-arena') {
        // Reshape menu blocks directly into Cube Arena's perimeter walls + corner cover pillars
        const ARENA_HALF = 22;
        const wallHScale = new THREE.Vector3(6.8 / 0.68, 4.4 / 0.68, 1.4 / 0.68);
        const wallVScale = new THREE.Vector3(1.4 / 0.68, 4.4 / 0.68, 6.8 / 0.68);
        const pillarScale = new THREE.Vector3(2.0 / 0.68, 6.0 / 0.68, 2.0 / 0.68);
        for (let p = -ARENA_HALF + 3.5; p <= ARENA_HALF - 3.5; p += 7.5) {
          wallTargets.push({ pos: new THREE.Vector3(p, 2.2, -ARENA_HALF), scale: wallHScale });
          wallTargets.push({ pos: new THREE.Vector3(p, 2.2, ARENA_HALF), scale: wallHScale });
          wallTargets.push({ pos: new THREE.Vector3(-ARENA_HALF, 2.2, p), scale: wallVScale });
          wallTargets.push({ pos: new THREE.Vector3(ARENA_HALF, 2.2, p), scale: wallVScale });
        }
        for (const cx of [-7.5, 7.5]) {
          for (const cz of [-7.5, 7.5]) {
            wallTargets.push({ pos: new THREE.Vector3(cx, 3.0, cz), scale: pillarScale });
          }
        }

        voxelCubes.forEach((v, idx) => {
          v.launchStartPos.copy(v.mesh.position);
          v.launchStartScale = v.mesh.scale.clone();
          const t = wallTargets[idx % wallTargets.length];
          v.launchTargetPos.copy(t.pos);
          v.launchTargetScale = t.scale;
        });
        return;
      }

      if (gameId === 'neon-racer-3d') {
        // Reshape menu blocks directly into Neon Racer 3D's highway rails + skyline pillars
        const railScale = new THREE.Vector3(0.65 / 0.68, 0.85 / 0.68, 6.5 / 0.68);
        const pillarScale = new THREE.Vector3(1.1 / 0.68, 16 / 0.68, 1.1 / 0.68);
        for (let i = 0; i < 24; i++) {
          const z = 8 - i * 7.5;
          for (const side of [-1, 1]) {
            wallTargets.push({ pos: new THREE.Vector3(side * 8.85, 0.42, z), scale: railScale });
          }
        }
        for (let i = 0; i < 12; i++) {
          const z = -i * 15;
          for (const side of [-1, 1]) {
            wallTargets.push({ pos: new THREE.Vector3(side * 14.9, 6.5, z), scale: pillarScale });
          }
        }

        voxelCubes.forEach((v, idx) => {
          v.launchStartPos.copy(v.mesh.position);
          v.launchStartScale = v.mesh.scale.clone();
          const t = wallTargets[idx % wallTargets.length];
          v.launchTargetPos.copy(t.pos);
          v.launchTargetScale = t.scale;
        });
        return;
      }

      // Build exact target transforms matching Wall Flyer 3D's first 5x5 wall + tunnel markers
      const CELL = 3.6;
      const HALF_SPAN = 7.2;
      for (let gx = 0; gx < 5; gx++) {
        for (let gy = 0; gy < 5; gy++) {
          if (gx >= 1 && gx <= 2 && gy >= 1 && gy <= 2) continue;
          wallTargets.push({
            pos: new THREE.Vector3(gx * CELL - HALF_SPAN, gy * CELL - HALF_SPAN, -110),
            scale: new THREE.Vector3(3.35 / 0.68, 3.35 / 0.68, 2.2 / 0.68),
          });
        }
      }

      const cornerDist = HALF_SPAN + 2.4;
      const markerTargets = [];
      for (let z = 6; z >= -138; z -= 12) {
        for (const cx of [-cornerDist, cornerDist]) {
          for (const cy of [-cornerDist, cornerDist]) {
            markerTargets.push({
              pos: new THREE.Vector3(cx, cy, z),
              scale: new THREE.Vector3(0.45 / 0.68, 0.45 / 0.68, 3.6 / 0.68),
            });
          }
        }
      }

      voxelCubes.forEach((v, idx) => {
        v.launchStartPos.copy(v.mesh.position);
        v.launchStartScale = v.mesh.scale.clone();
        if (idx < wallTargets.length) {
          v.launchTargetPos.copy(wallTargets[idx].pos);
          v.launchTargetScale = wallTargets[idx].scale;
        } else {
          const m = markerTargets[(idx - wallTargets.length) % markerTargets.length];
          v.launchTargetPos.copy(m.pos);
          v.launchTargetScale = m.scale;
        }
      });
    },

    updateLaunch(dt) {
      launchProgress = Math.min(1, launchProgress + dt / LAUNCH_DURATION);
      const eased = easeOutCubic(launchProgress);

      voxelCubes.forEach((v) => {
        v.mesh.position.lerpVectors(v.launchStartPos, v.launchTargetPos, eased);
        v.mesh.scale.lerpVectors(v.launchStartScale, v.launchTargetScale, eased);
        v.mesh.rotation.x *= 1 - eased * 0.35;
        v.mesh.rotation.y *= 1 - eased * 0.35;
        if (launchProgress >= 1) {
          v.mesh.rotation.set(0, 0, 0);
        }
      });

      return launchProgress >= 1;
    },

    updateSplit(dt) {
      splitProgress = Math.min(1, splitProgress + dt / SPLIT_DURATION);
      const eased = easeOutCubic(splitProgress);

      voxelCubes.forEach((v) => {
        v.mesh.position.lerpVectors(v.startPos, v.targetPos, eased);
        v.mesh.rotation.x *= 1 - eased * 0.25;
        v.mesh.rotation.y *= 1 - eased * 0.25;
        if (splitProgress >= 1) {
          v.mesh.rotation.set(0, 0, 0);
        }
      });

      return splitProgress >= 1;
    },

    updateMenu(dt, elapsedTime, pointerNdc, raycaster, camera) {
      raycaster.setFromCamera(pointerNdc, camera);
      const interactiveMeshes = voxelCubes
        .filter((v) => v.slotIndex >= 0)
        .map((v) => v.mesh);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      hoveredSlot = hits.length > 0 ? hits[0].object.userData.slotIndex : -1;

      voxelCubes.forEach((v) => {
        const isTitle = v.slotIndex < 0;
        const isHovered = !isTitle && v.slotIndex === hoveredSlot;
        const targetScale = isHovered ? 1.24 : 1.0;
        const nextScale = v.mesh.scale.x + (targetScale - v.mesh.scale.x) * Math.min(1, dt * 12);
        v.mesh.scale.setScalar(nextScale);

        const bob = Math.sin(elapsedTime * 2.4 + v.phase) * 0.08;
        v.mesh.position.set(
          v.targetPos.x,
          v.targetPos.y + bob,
          v.targetPos.z + (isHovered ? 1.4 : 0)
        );
        v.mesh.rotation.x = Math.sin(elapsedTime * 1.5 + v.phase) * 0.08;
        v.mesh.rotation.y = Math.cos(elapsedTime * 1.5 + v.phase) * 0.08;
      });

      slotMaterials.forEach((mat, idx) => {
        const slot = GAME_SLOTS[idx];
        if (idx === hoveredSlot) {
          mat.color.setHex(slot.unlocked ? 0x79c0ff : 0x8b949e);
          mat.emissive.setHex(slot.unlocked ? 0x1f6feb : 0x21262d);
        } else {
          mat.color.setHex(slot.unlocked ? 0xffffff : 0x8b949e);
          mat.emissive.setHex(0x000000);
        }
      });

      return hoveredSlot;
    },

    getHoveredSlot() {
      return hoveredSlot;
    },
  };
}
