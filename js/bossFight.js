const BOSS_PHRASES = [
  'GA WEG',
  'STOP MET KLIKKEN',
  'HUISWERK!',
  'KOST STROOM',
  'MUISKNOP STUK',
  'IK LIEG NIET',
  'LAATSTE WAARSCHUWING',
  'GEEN GENADE',
  'STOP NOU',
  'KAP ERMEE',
  'WAAROM KLIK JE',
  'NEE!',
];

// 6 faces of the boss cube: [normalX, normalY, normalZ, rotX, rotY]
const FACET_DEFS = [
  { pos: [0, 0, 2.82], size: [4.2, 4.2, 0.28] },
  { pos: [0, 0, -2.82], size: [4.2, 4.2, 0.28] },
  { pos: [2.82, 0, 0], size: [0.28, 4.2, 4.2] },
  { pos: [-2.82, 0, 0], size: [0.28, 4.2, 4.2] },
  { pos: [0, 2.82, 0], size: [4.2, 0.28, 4.2] },
  { pos: [0, -2.82, 0], size: [4.2, 0.28, 4.2] },
];

export function createBossFight(scene, camera, sourceCubes, { arenaEl, hudEl, onWin, onLose }) {
  const MAX_BOSS_HP = 6;
  const MAX_PLAYER_HP = 3;

  let bossHp = MAX_BOSS_HP;
  let playerHp = MAX_PLAYER_HP;
  let activeFacetIdx = 0;
  let invulnTimer = 0;
  let fireCooldown = 1.1;
  let hitFlash = 0;
  let phase = 'fighting'; // 'fighting' | 'won' | 'lost'
  let endTimer = 0;
  let elapsed = 0;

  let pointerX = window.innerWidth / 2;
  let pointerY = window.innerHeight / 2;
  const pointerNdc = new THREE.Vector2(999, 999);
  const raycaster = new THREE.Raycaster();

  // Hide background cubes during bossfight
  sourceCubes.forEach((c) => {
    c.mesh.visible = false;
  });

  // --- 3D Boss Cube Group ---
  const bossGroup = new THREE.Group();
  bossGroup.scale.setScalar(0.01);
  scene.add(bossGroup);

  const coreGeom = new THREE.BoxGeometry(5.4, 5.4, 5.4);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xe6edf3,
    flatShading: true,
    roughness: 0.3,
    metalness: 0.1,
  });
  const coreMesh = new THREE.Mesh(coreGeom, coreMat);
  bossGroup.add(coreMesh);

  const inactiveColor = new THREE.Color(0x30363d);
  const glowColor = new THREE.Color(0x58a6ff);
  const glowEmissive = new THREE.Color(0x1f6feb);
  const hitColor = new THREE.Color(0xff7b72);
  const noEmissive = new THREE.Color(0x000000);

  const facetMeshes = [];
  const facetGeoms = [];
  const facetMats = [];

  FACET_DEFS.forEach((def, i) => {
    const geom = new THREE.BoxGeometry(...def.size);
    const mat = new THREE.MeshStandardMaterial({
      color: inactiveColor.clone(),
      emissive: noEmissive.clone(),
      flatShading: true,
      roughness: 0.2,
      metalness: 0.1,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(...def.pos);
    mesh.userData.facetIndex = i;
    bossGroup.add(mesh);
    facetGeoms.push(geom);
    facetMats.push(mat);
    facetMeshes.push(mesh);
  });

  function pickNextFacet() {
    let next = Math.floor(Math.random() * 6);
    if (next === activeFacetIdx) next = (next + 1) % 6;
    activeFacetIdx = next;
  }

  // --- Debris cubes for hit/death bursts ---
  const debris = [];
  const debrisGeom = new THREE.BoxGeometry(0.65, 0.65, 0.65);
  const debrisMat = new THREE.MeshStandardMaterial({
    color: 0x79c0ff,
    emissive: 0x1f6feb,
    flatShading: true,
    roughness: 0.25,
  });

  function spawnDebris(count, speedScale = 1) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(debrisGeom, debrisMat);
      m.position.copy(bossGroup.position);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const spd = (8 + Math.random() * 14) * speedScale;
      scene.add(m);
      debris.push({
        mesh: m,
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.sin(phi) * Math.sin(theta) * spd,
        vz: Math.cos(phi) * spd,
        life: 1.0,
      });
    }
  }

  // --- DOM Projectiles (NL-zinnen) ---
  const projectiles = [];
  const bossProjOrigin = new THREE.Vector3();

  function updateHud() {
    const hpPct = Math.max(0, (bossHp / MAX_BOSS_HP) * 100);
    const hearts = '♥'.repeat(Math.max(0, playerHp)) + '♡'.repeat(Math.max(0, MAX_PLAYER_HP - playerHp));
    hudEl.innerHTML = `
      <span>BAAS</span>
      <span class="boss-hp-track"><span class="boss-hp-fill" style="width:${hpPct}%"></span></span>
      <span class="boss-hearts">${hearts}</span>
    `;
  }
  updateHud();
  hudEl.classList.remove('hidden');
  arenaEl.classList.add('active');

  function triggerDamageFlash() {
    arenaEl.classList.remove('hit-flash');
    void arenaEl.offsetWidth;
    arenaEl.classList.add('hit-flash');
  }

  function fireProjectile() {
    bossProjOrigin.copy(bossGroup.position).project(camera);
    const startX = (bossProjOrigin.x * 0.5 + 0.5) * window.innerWidth;
    const startY = (-bossProjOrigin.y * 0.5 + 0.5) * window.innerHeight;

    const dx = pointerX - startX;
    const dy = pointerY - startY;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = 340 + (MAX_BOSS_HP - bossHp) * 55;

    const el = document.createElement('div');
    el.className = 'boss-proj';
    el.textContent = BOSS_PHRASES[Math.floor(Math.random() * BOSS_PHRASES.length)];
    el.style.transform = `translate3d(${startX}px, ${startY}px, 0) translate(-50%, -50%)`;
    arenaEl.appendChild(el);

    projectiles.push({
      el,
      x: startX,
      y: startY,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
    });
  }

  function clearProjectiles() {
    projectiles.forEach((p) => p.el.remove());
    projectiles.length = 0;
  }

  function onPointerMove(e) {
    pointerX = e.clientX;
    pointerY = e.clientY;
    pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }

  function onClick(e) {
    if (phase !== 'fighting') return;
    if (e.target.closest('button')) return;

    pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    const hits = raycaster.intersectObjects(facetMeshes, false);
    if (hits.length > 0 && hits[0].object.userData.facetIndex === activeFacetIdx) {
      bossHp--;
      hitFlash = 1.0;
      spawnDebris(14, 1);
      updateHud();

      if (bossHp <= 0) {
        phase = 'won';
        endTimer = 1.6;
        bossGroup.visible = false;
        clearProjectiles();
        spawnDebris(42, 1.5);
        hudEl.innerHTML = '<span>BAAS VERSLAGEN!</span>';
      } else {
        pickNextFacet();
      }
    }
  }

  window.addEventListener('mousemove', onPointerMove);
  window.addEventListener('click', onClick);

  const camTarget = new THREE.Vector3(0, 0, 22);

  return {
    update(dt) {
      elapsed += dt;
      invulnTimer = Math.max(0, invulnTimer - dt);
      hitFlash = Math.max(0, hitFlash - dt * 3.5);

      camera.position.lerp(camTarget, 1 - Math.exp(-5 * dt));
      camera.lookAt(0, 0, 0);

      // Update debris
      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i];
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.rotation.x += dt * 4;
        d.mesh.rotation.y += dt * 3;
        d.life -= dt * 1.1;
        d.mesh.scale.setScalar(Math.max(0.01, d.life));
        if (d.life <= 0) {
          scene.remove(d.mesh);
          debris.splice(i, 1);
        }
      }

      if (phase === 'won') {
        endTimer -= dt;
        if (endTimer <= 0) onWin();
        return;
      }
      if (phase !== 'fighting') return;

      // Boss entrance & movement
      const targetScale = 1 + hitFlash * 0.15;
      bossGroup.scale.setScalar(
        bossGroup.scale.x + (targetScale - bossGroup.scale.x) * (1 - Math.exp(-10 * dt))
      );

      const rage = 1 + (MAX_BOSS_HP - bossHp) * 0.22;
      bossGroup.position.x = Math.sin(elapsed * 0.9 * rage) * 4.5;
      bossGroup.position.y = Math.cos(elapsed * 1.25 * rage) * 2.4;
      bossGroup.rotation.x += dt * 0.75 * rage;
      bossGroup.rotation.y += dt * 1.05 * rage;

      // Pulse glowing facet + hover cursor feedback
      const pulse = 0.7 + 0.3 * Math.sin(elapsed * 8);
      facetMats.forEach((mat, i) => {
        if (i === activeFacetIdx) {
          mat.color.copy(glowColor).lerp(hitColor, hitFlash);
          mat.emissive.copy(glowEmissive).multiplyScalar(pulse + hitFlash);
        } else {
          mat.color.copy(inactiveColor).lerp(hitColor, hitFlash * 0.5);
          mat.emissive.copy(noEmissive);
        }
      });

      raycaster.setFromCamera(pointerNdc, camera);
      const hoverHits = raycaster.intersectObjects(facetMeshes, false);
      const hoveringGlow =
        hoverHits.length > 0 && hoverHits[0].object.userData.facetIndex === activeFacetIdx;
      document.body.style.cursor = hoveringGlow ? 'crosshair' : 'default';

      // Fire Dutch phrase projectiles toward cursor
      fireCooldown -= dt;
      if (fireCooldown <= 0) {
        fireProjectile();
        fireCooldown = Math.max(0.42, 0.95 - (MAX_BOSS_HP - bossHp) * 0.09);
      }

      // Move projectiles & check cursor collision
      const pad = 80;
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%)`;

        if (
          p.x < -pad ||
          p.x > window.innerWidth + pad ||
          p.y < -pad ||
          p.y > window.innerHeight + pad
        ) {
          p.el.remove();
          projectiles.splice(i, 1);
          continue;
        }

        if (invulnTimer <= 0) {
          const rect = p.el.getBoundingClientRect();
          if (
            pointerX >= rect.left - 4 &&
            pointerX <= rect.right + 4 &&
            pointerY >= rect.top - 4 &&
            pointerY <= rect.bottom + 4
          ) {
            p.el.remove();
            projectiles.splice(i, 1);
            playerHp--;
            invulnTimer = 0.75;
            triggerDamageFlash();
            updateHud();
            if (playerHp <= 0) {
              phase = 'lost';
              clearProjectiles();
              onLose();
              return;
            }
          }
        }
      }
    },

    dispose() {
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('click', onClick);
      clearProjectiles();
      debris.forEach((d) => scene.remove(d.mesh));
      debris.length = 0;
      scene.remove(bossGroup);
      coreGeom.dispose();
      coreMat.dispose();
      facetGeoms.forEach((g) => g.dispose());
      facetMats.forEach((m) => m.dispose());
      debrisGeom.dispose();
      debrisMat.dispose();
      hudEl.classList.add('hidden');
      arenaEl.classList.remove('active', 'hit-flash');
      document.body.style.cursor = 'default';
    },
  };
}
