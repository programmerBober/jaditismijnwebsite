const CHANGELOG_LINES = [
  { text: 'CHANGELOG // JADITISMIJNWEBSITE.NL', header: true },
  { text: '14-12  Titel Bossfight + LQ Rickroll' },
  { text: '14-12  3D Changelog Kubus-Muur' },
  { text: '14-12  Smooth CSS & Three.js Animaties' },
  { text: '09-12  Neon Racer 3D (3-Lap Circuit)' },
  { text: '08-12  Cube Arena 3D + Upgrade Menu' },
  { text: '07-12  Tetris 3D + 3D Block Score' },
  { text: '06-12  Hidden Play + Wall Flyer 3D' },
  { text: '01-12  3D Voxel Menu & Zwevende Kubussen' },
];

const COLS = 8;
const ROWS = 5;
const CUBE_W = 2.95;
const CUBE_H = 2.95;
const CUBE_D = 1.3;
const GAP = 0.14;

function buildChangelogTexture(renderer) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#161b22';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle grid lines matching cube seams
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 6;
  for (let c = 1; c < COLS; c++) {
    const x = (c / COLS) * canvas.width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    const y = (r / ROWS) * canvas.height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Outer accent border
  ctx.strokeStyle = '#58a6ff';
  ctx.lineWidth = 16;
  ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

  // Render crisp changelog lines
  let y = 152;
  CHANGELOG_LINES.forEach((item) => {
    if (item.header) {
      ctx.font = '800 76px "Consolas", "Courier New", monospace';
      ctx.fillStyle = '#79c0ff';
      ctx.fillText(item.text, 88, y);
      y += 42;
      ctx.fillStyle = 'rgba(121, 192, 255, 0.45)';
      ctx.fillRect(88, y, canvas.width - 176, 8);
      y += 108;
    } else {
      ctx.font = '700 62px "Consolas", "Courier New", monospace';
      const datePart = item.text.slice(0, 5);
      const descPart = item.text.slice(5);
      ctx.fillStyle = '#79c0ff';
      ctx.fillText(datePart, 88, y);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(descPart, 88 + ctx.measureText(datePart).width, y);
      y += 112;
    }
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  if (renderer) {
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  }
  texture.needsUpdate = true;
  return texture;
}

function createTiledCubeGeometry(col, row) {
  const geom = new THREE.BoxGeometry(CUBE_W, CUBE_H, CUBE_D);
  const uv = geom.attributes.uv;

  // BoxGeometry face 4 (+Z front) occupies vertex indices 16..19
  const u0 = col / COLS;
  const u1 = (col + 1) / COLS;
  const v1 = 1 - row / ROWS;
  const v0 = 1 - (row + 1) / ROWS;

  uv.setXY(16, u0, v1);
  uv.setXY(17, u1, v1);
  uv.setXY(18, u0, v0);
  uv.setXY(19, u1, v0);
  uv.needsUpdate = true;
  return geom;
}

export function createChangelogWall(scene, sourceCubes, renderer) {
  const wallGroup = new THREE.Group();
  wallGroup.visible = false;
  scene.add(wallGroup);

  const texture = buildChangelogTexture(renderer);
  const frontMat = new THREE.MeshBasicMaterial({ map: texture });
  const sideMat = new THREE.MeshStandardMaterial({
    color: 0xd0d7de,
    flatShading: true,
    roughness: 0.3,
    metalness: 0.05,
  });
  const materials = [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat];

  const stepX = CUBE_W + GAP;
  const stepY = CUBE_H + GAP;
  const offsetX = ((COLS - 1) * stepX) / 2;
  const offsetY = ((ROWS - 1) * stepY) / 2;

  const tiles = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const geom = createTiledCubeGeometry(c, r);
      const mesh = new THREE.Mesh(geom, materials);
      wallGroup.add(mesh);

      const targetPos = new THREE.Vector3(
        c * stepX - offsetX,
        (ROWS - 1 - r) * stepY - offsetY,
        0
      );

      tiles.push({
        mesh,
        startPos: new THREE.Vector3(),
        startRot: new THREE.Euler(),
        targetPos,
        stagger: ((r * COLS + c) / (ROWS * COLS)) * 0.28,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  let openProgress = 0;
  const OPEN_DURATION = 0.95;

  function easeOutQuint(t) {
    return 1 - Math.pow(1 - t, 5);
  }

  return {
    startOpen() {
      openProgress = 0;
      wallGroup.visible = true;
      sourceCubes.forEach((c) => {
        c.mesh.visible = false;
      });

      tiles.forEach((t, idx) => {
        const parent = sourceCubes[idx % sourceCubes.length];
        t.startPos.copy(parent.mesh.position);
        t.mesh.position.copy(t.startPos);
        t.startRot.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
        t.mesh.rotation.copy(t.startRot);
      });
    },

    hide() {
      wallGroup.visible = false;
    },

    update(dt, elapsedTime, pointerNdc) {
      if (openProgress < 1) {
        openProgress = Math.min(1, openProgress + dt / OPEN_DURATION);
        tiles.forEach((t) => {
          const localT = Math.max(0, Math.min(1, (openProgress - t.stagger) / (1 - t.stagger)));
          const eased = easeOutQuint(localT);
          t.mesh.position.lerpVectors(t.startPos, t.targetPos, eased);
          t.mesh.rotation.x = t.startRot.x * (1 - eased);
          t.mesh.rotation.y = t.startRot.y * (1 - eased);
          t.mesh.rotation.z = 0;
        });
        return;
      }

      // Subtle interactive wave/ripple across the cube wall near cursor
      const cursorWorldX = pointerNdc.x * (offsetX + 2);
      const cursorWorldY = pointerNdc.y * (offsetY + 2);
      const damp = 1 - Math.exp(-10 * dt);

      tiles.forEach((t) => {
        const dx = t.targetPos.x - cursorWorldX;
        const dy = t.targetPos.y - cursorWorldY;
        const dist = Math.hypot(dx, dy);
        const influence = Math.max(0, 1 - dist / 6.5);
        const targetZ = influence * 0.75 + Math.sin(elapsedTime * 1.8 + t.phase) * 0.08;
        const targetRotY = -dx * influence * 0.035;
        const targetRotX = dy * influence * 0.035;

        t.mesh.position.x = t.targetPos.x;
        t.mesh.position.y = t.targetPos.y;
        t.mesh.position.z += (targetZ - t.mesh.position.z) * damp;
        t.mesh.rotation.x += (targetRotX - t.mesh.rotation.x) * damp;
        t.mesh.rotation.y += (targetRotY - t.mesh.rotation.y) * damp;
      });
    },
  };
}
