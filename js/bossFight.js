const BOSS_PHRASES = [
  'GA WEG',
  'STOP MET KLIKKEN',
  'HUISWERK!',
  'KOST STROOM',
  'MUISKNOP STUK',
  'IK LIEG NIET',
  'LAATSTE WAARSCHUWING',
  'GEEN GENADE',
  'HAHAHA!',
  'KAP ERMEE',
  'WAAROM KLIK JE',
  'NEE!',
];

const TAUNTS = [
  '* OMEGA KUBUS blokkeert de weg!',
  '* "Je dacht dat 20x klikken grappig was..."',
  '* "STOP MET ONTWIJKEN!"',
  '* De kubussen trillen van woede.',
  '* "DIT KOST MIJ STROOM!!"',
  '* Zijn schermen beginnen te glitchen...',
];

// Tiny Web Audio chiptune synth (zero external assets)
function createSfx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return { play() {}, close() {} };
  let ctx = null;

  function ensure() {
    if (!ctx) ctx = new Ctx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = 'square', vol = 0.08, slideTo = null, delay = 0) {
    try {
      const c = ensure();
      const t = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + dur);
    } catch {}
  }

  return {
    laugh() {
      [520, 420, 560, 440, 620, 380].forEach((f, i) => tone(f, 0.09, 'sawtooth', 0.07, f * 0.75, i * 0.09));
    },
    pew() {
      tone(660, 0.07, 'square', 0.04, 240);
    },
    warn() {
      tone(880, 0.08, 'square', 0.05);
    },
    laser() {
      tone(180, 0.28, 'sawtooth', 0.1, 60);
    },
    hurt() {
      tone(150, 0.18, 'sawtooth', 0.12, 55);
      tone(110, 0.18, 'square', 0.08, 45, 0.04);
    },
    slash() {
      tone(980, 0.12, 'sawtooth', 0.11, 140);
      tone(420, 0.16, 'square', 0.09, 90, 0.06);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'square', 0.08, null, i * 0.12));
    },
    close() {
      if (ctx) ctx.close().catch(() => {});
    },
  };
}

// Live Flowey-style TV Face CanvasTexture on central boss cube
function createBossFaceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;

  function draw(mood, t = 0) {
    // Static scanline CRT background
    ctx.fillStyle = mood === 'hurt' ? '#3a0a0a' : '#0b0f14';
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 0; y < 256; y += 8) {
      ctx.fillRect(0, y + ((t * 60) % 8), 256, 2);
    }

    // Outer TV bezel
    ctx.strokeStyle = mood === 'vulnerable' ? '#ffe066' : mood === 'hurt' ? '#ff4444' : '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 240);

    ctx.fillStyle = mood === 'hurt' ? '#ff6b6b' : mood === 'vulnerable' ? '#ffe066' : '#ffffff';

    if (mood === 'hurt') {
      // X X eyes + jagged scream mouth
      ctx.lineWidth = 12;
      ctx.strokeStyle = '#ff6b6b';
      [
        [56, 66, 98, 108],
        [98, 66, 56, 108],
        [158, 66, 200, 108],
        [200, 66, 158, 108],
      ].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });
      ctx.fillRect(68, 152, 120, 48);
      ctx.fillStyle = '#3a0a0a';
      ctx.fillRect(80, 164, 96, 24);
    } else if (mood === 'laugh' || mood === 'rage') {
      // Manic glowing eyes + huge jagged Flowey grin
      const j = Math.sin(t * 45) * 4;
      ctx.fillRect(54, 62 + j, 42, 42);
      ctx.fillRect(160, 62 - j, 42, 42);
      ctx.fillStyle = mood === 'rage' ? '#ff3b3b' : '#0b0f14';
      ctx.fillRect(68, 76 + j, 16, 16);
      ctx.fillRect(174, 76 - j, 16, 16);

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(42, 146);
      ctx.lineTo(214, 146);
      ctx.lineTo(192, 212);
      ctx.lineTo(64, 212);
      ctx.closePath();
      ctx.fill();

      // Teeth bars
      ctx.fillStyle = '#0b0f14';
      for (let x = 68; x <= 188; x += 24) {
        ctx.fillRect(x, 146, 6, 66);
      }
      ctx.fillRect(48, 178, 160, 6);
    } else {
      // Smug Flowey stare
      ctx.fillRect(60, 66, 32, 46);
      ctx.fillRect(164, 66, 32, 46);
      ctx.fillStyle = '#0b0f14';
      ctx.fillRect(72, 82, 12, 16);
      ctx.fillRect(176, 82, 12, 16);

      ctx.fillStyle = mood === 'vulnerable' ? '#ffe066' : '#ffffff';
      ctx.fillRect(66, 166, 124, 14);
      ctx.fillRect(54, 154, 14, 16);
      ctx.fillRect(188, 154, 14, 16);
    }

    tex.needsUpdate = true;
  }

  draw('smug', 0);
  return { tex, draw };
}

export function createBossFight(scene, camera, sourceCubes, { arenaEl, hudEl, onWin, onLose }) {
  const MAX_BOSS_HP = 12;
  const MAX_PLAYER_HP = 20;
  const sfx = createSfx();

  let bossHp = MAX_BOSS_HP;
  let playerHp = MAX_PLAYER_HP;
  let invulnTimer = 0;
  let hitFlash = 0;
  let screenShake = 0;
  let elapsed = 0;

  // Phases: 'intro' -> 'dodge' -> 'strike' -> 'dodge' ... -> 'won' | 'lost'
  let phase = 'intro';
  let phaseTimer = 1.5;
  let attackPattern = 0;
  let attackTick = 0;
  let waveCount = 0;

  const pointerNdc = new THREE.Vector2(999, 999);
  const raycaster = new THREE.Raycaster();

  // Hide idle cubes as they assemble into Omega Kubus
  sourceCubes.forEach((c) => {
    c.mesh.visible = false;
  });

  // --- 3D Multi-Cube Boss Assembly (Omega Kubus) ---
  const bossRoot = new THREE.Group();
  bossRoot.position.set(0, 4.4, 0);
  bossRoot.scale.setScalar(0.01);
  scene.add(bossRoot);

  const disposableGeoms = [];
  const disposableMats = [];

  // 1. Central TV Head Cube
  const face = createBossFaceTexture();
  const headGeom = new THREE.BoxGeometry(5.2, 5.2, 5.2);
  const headSideMat = new THREE.MeshStandardMaterial({
    color: 0xd0d7de,
    flatShading: true,
    roughness: 0.3,
    metalness: 0.1,
  });
  const headFrontMat = new THREE.MeshBasicMaterial({ map: face.tex });
  disposableGeoms.push(headGeom);
  disposableMats.push(headSideMat, headFrontMat);

  const headMesh = new THREE.Mesh(headGeom, [
    headSideMat,
    headSideMat,
    headSideMat,
    headSideMat,
    headFrontMat,
    headSideMat,
  ]);
  bossRoot.add(headMesh);

  // 2. Two Multi-Cube Tentacle Arms (6 cubes per side)
  const armGeom = new THREE.BoxGeometry(1.55, 1.55, 1.55);
  const armMat = new THREE.MeshStandardMaterial({
    color: 0xe6edf3,
    flatShading: true,
    roughness: 0.3,
    metalness: 0.1,
  });
  disposableGeoms.push(armGeom);
  disposableMats.push(armMat);

  const arms = [];
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(armGeom, armMat);
      bossRoot.add(m);
      arms.push({ mesh: m, side, idx: i });
    }
  });

  // 3. Orbiting Guard Cubes (12 cubes swirling behind/around)
  const orbitGeom = new THREE.BoxGeometry(1.15, 1.15, 1.15);
  const orbitMat = new THREE.MeshStandardMaterial({
    color: 0x8b949e,
    flatShading: true,
    roughness: 0.35,
  });
  disposableGeoms.push(orbitGeom);
  disposableMats.push(orbitMat);

  const orbitCubes = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(orbitGeom, orbitMat);
    bossRoot.add(m);
    orbitCubes.push({
      mesh: m,
      angle: (i / 12) * Math.PI * 2,
      radius: 5.8 + (i % 2) * 1.4,
      yOff: (i % 3 - 1) * 1.6,
    });
  }

  // 4. Clickable Glowing Weak-Point Facet Cubes (6 cubes around boss!)
  const weakGeom = new THREE.BoxGeometry(1.85, 1.85, 1.85);
  disposableGeoms.push(weakGeom);

  const weakInactiveColor = new THREE.Color(0x30363d);
  const weakGlowColor = new THREE.Color(0xffe066);
  const weakEmissive = new THREE.Color(0xff922b);
  const weakCyanColor = new THREE.Color(0x58a6ff);
  const weakCyanEmissive = new THREE.Color(0x1f6feb);
  const noEmissive = new THREE.Color(0x000000);

  const weakCubes = [];
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: weakInactiveColor.clone(),
      emissive: noEmissive.clone(),
      flatShading: true,
      roughness: 0.2,
    });
    disposableMats.push(mat);
    const m = new THREE.Mesh(weakGeom, mat);
    m.userData.weakIndex = i;
    bossRoot.add(m);
    weakCubes.push({
      mesh: m,
      mat,
      angle: (i / 6) * Math.PI * 2,
      active: false,
      hitCooldown: 0,
    });
  }

  function activateWeakCubes(count) {
    weakCubes.forEach((w) => {
      w.active = false;
    });
    const indices = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
    for (let i = 0; i < count; i++) {
      weakCubes[indices[i]].active = true;
    }
  }

  // --- Debris Explosion System ---
  const debris = [];
  const debrisGeom = new THREE.BoxGeometry(0.75, 0.75, 0.75);
  const debrisMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    emissive: 0xff922b,
    flatShading: true,
  });
  disposableGeoms.push(debrisGeom);
  disposableMats.push(debrisMat);

  function spawnDebris(worldPos, count, speedScale = 1) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(debrisGeom, debrisMat);
      m.position.copy(worldPos);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const spd = (9 + Math.random() * 15) * speedScale;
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

  // --- Undertale Battle Box + Red Heart Soul DOM ---
  arenaEl.innerHTML = `
    <div id="ut-banner" class="ut-banner"></div>
    <div id="ut-box" class="ut-box">
      <div id="ut-soul" class="ut-soul">♥</div>
    </div>
    <div id="ut-status" class="ut-status"></div>
  `;
  arenaEl.classList.add('active');

  const bannerEl = arenaEl.querySelector('#ut-banner');
  const boxEl = arenaEl.querySelector('#ut-box');
  const soulEl = arenaEl.querySelector('#ut-soul');
  const statusEl = arenaEl.querySelector('#ut-status');

  // Soul position inside box (local coordinates)
  let soulX = 160;
  let soulY = 100;
  let targetSoulX = 160;
  let targetSoulY = 100;

  const bullets = [];
  const lasers = [];

  function setBanner(text, mode = '') {
    bannerEl.textContent = text;
    bannerEl.className = `ut-banner ${mode}`;
  }

  function updateHud() {
    const bossPct = Math.max(0, (bossHp / MAX_BOSS_HP) * 100);
    hudEl.innerHTML = `
      <span>OMEGA KUBUS</span>
      <span class="boss-hp-track"><span class="boss-hp-fill" style="width:${bossPct}%"></span></span>
      <span>${bossHp}/${MAX_BOSS_HP}</span>
    `;
    const hpPct = Math.max(0, (playerHp / MAX_PLAYER_HP) * 100);
    statusEl.innerHTML = `
      <span>BORIS</span>
      <span class="ut-lv">LV 1</span>
      <span class="ut-hp-label">HP</span>
      <span class="ut-hp-track"><span class="ut-hp-fill" style="width:${hpPct}%"></span></span>
      <span>${Math.max(0, playerHp)} / ${MAX_PLAYER_HP}</span>
    `;
  }
  updateHud();
  hudEl.classList.remove('hidden');

  function clearAttacks() {
    bullets.forEach((b) => b.el.remove());
    bullets.length = 0;
    lasers.forEach((l) => l.el.remove());
    lasers.length = 0;
  }

  function spawnBullet({ x, y, vx, vy, text = null, radius = 7, color = '#ffffff' }) {
    const el = document.createElement('div');
    if (text) {
      el.className = 'ut-word-bullet';
      el.textContent = text;
    } else {
      el.className = 'ut-pellet';
      el.style.width = `${radius * 2}px`;
      el.style.height = `${radius * 2}px`;
      el.style.background = color;
    }
    el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    boxEl.appendChild(el);
    bullets.push({ el, x, y, vx, vy, radius, isWord: Boolean(text) });
  }

  function spawnLaser(horizontal, pos) {
    const el = document.createElement('div');
    el.className = `ut-laser ${horizontal ? 'h' : 'v'} warn`;
    if (horizontal) {
      el.style.top = `${pos}px`;
    } else {
      el.style.left = `${pos}px`;
    }
    boxEl.appendChild(el);
    sfx.warn();
    lasers.push({ el, horizontal, pos, timer: 0.62, activeTime: 0.28, fired: false });
  }

  function damagePlayer(amount) {
    if (invulnTimer > 0 || phase === 'won' || phase === 'lost') return;
    playerHp = Math.max(0, playerHp - amount);
    invulnTimer = 0.7;
    screenShake = 0.6;
    sfx.hurt();
    arenaEl.classList.remove('hit-flash');
    void arenaEl.offsetWidth;
    arenaEl.classList.add('hit-flash');
    updateHud();

    if (playerHp <= 0) {
      phase = 'lost';
      phaseTimer = 1.1;
      clearAttacks();
      soulEl.textContent = '💔';
      setBanner('JE HEBT VERLOREN...', 'danger');
    }
  }

  function startDodgePhase() {
    phase = 'dodge';
    waveCount++;
    attackPattern = (waveCount - 1) % 4;
    attackTick = 0;
    phaseTimer = 5.6;
    boxEl.classList.remove('dimmed');
    // Keep 1 cyan weak-point clickable even during dodge for brave players
    activateWeakCubes(1);
    const taunt = TAUNTS[Math.min(TAUNTS.length - 1, Math.floor((MAX_BOSS_HP - bossHp) / 2))];
    setBanner(taunt);
  }

  function startStrikePhase() {
    phase = 'strike';
    phaseTimer = 3.4;
    clearAttacks();
    boxEl.classList.add('dimmed');
    activateWeakCubes(3);
    setBanner('[ KLIK DE GLOEIENDE KUBUSSEN! ]', 'strike');
  }

  // --- Input Listeners ---
  function onPointerMove(e) {
    pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;

    const rect = boxEl.getBoundingClientRect();
    if (rect.width > 0) {
      const pad = 12;
      targetSoulX = Math.max(pad, Math.min(rect.width - pad, e.clientX - rect.left));
      targetSoulY = Math.max(pad, Math.min(rect.height - pad, e.clientY - rect.top));
    }
  }

  function onClick(e) {
    if (phase !== 'dodge' && phase !== 'strike') return;
    if (e.target.closest('button')) return;

    pointerNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    const activeMeshes = weakCubes.filter((w) => w.active).map((w) => w.mesh);
    const hits = raycaster.intersectObjects(activeMeshes, false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.weakIndex;
      const w = weakCubes[idx];
      if (!w || !w.active) return;

      w.active = false;
      bossHp = Math.max(0, bossHp - 1);
      hitFlash = 1.0;
      screenShake = 0.85;
      sfx.slash();

      const worldPos = new THREE.Vector3();
      w.mesh.getWorldPosition(worldPos);
      spawnDebris(worldPos, 16, 1.1);
      updateHud();

      if (bossHp <= 0) {
        phase = 'won';
        phaseTimer = 2.0;
        clearAttacks();
        bossRoot.visible = false;
        boxEl.classList.add('dimmed');
        spawnDebris(bossRoot.position, 55, 1.7);
        sfx.win();
        setBanner('JE HEBT GEWONNEN!', 'strike');
        hudEl.innerHTML = '<span>OMEGA KUBUS VERSLAGEN!</span>';
      } else if (phase === 'strike' && weakCubes.every((c) => !c.active)) {
        // All 3 strike weak-points destroyed early -> straight into next angry wave!
        startDodgePhase();
      } else if (phase === 'dodge') {
        activateWeakCubes(1);
      }
    }
  }

  window.addEventListener('mousemove', onPointerMove);
  window.addEventListener('click', onClick);

  // Intro laugh!
  sfx.laugh();
  setBanner('* HAHAHAHA! JE DACHT DAT HET GRAPPIG WAS...', 'danger');

  const camBase = new THREE.Vector3(0, 0, 24);
  const weakMeshList = weakCubes.map((w) => w.mesh);

  return {
    update(dt) {
      elapsed += dt;
      invulnTimer = Math.max(0, invulnTimer - dt);
      hitFlash = Math.max(0, hitFlash - dt * 3.2);
      screenShake = Math.max(0, screenShake - dt * 2.8);

      // Camera with Undertale impact shake
      const shakeAmt = screenShake * 0.65;
      camera.position.lerp(camBase, 1 - Math.exp(-5 * dt));
      camera.position.x += (Math.random() - 0.5) * shakeAmt;
      camera.position.y += (Math.random() - 0.5) * shakeAmt;
      camera.lookAt(0, 1.5, 0);

      // Update debris
      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i];
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.rotation.x += dt * 5;
        d.mesh.rotation.y += dt * 4;
        d.life -= dt * 0.95;
        d.mesh.scale.setScalar(Math.max(0.01, d.life));
        if (d.life <= 0) {
          scene.remove(d.mesh);
          debris.splice(i, 1);
        }
      }

      if (phase === 'won') {
        phaseTimer -= dt;
        if (phaseTimer <= 0) onWin();
        return;
      }
      if (phase === 'lost') {
        phaseTimer -= dt;
        if (phaseTimer <= 0) onLose();
        return;
      }

      // --- Animate Multi-Cube Boss ---
      const rage = 1 + ((MAX_BOSS_HP - bossHp) / MAX_BOSS_HP) * 1.1;
      const targetScale = phase === 'intro' ? Math.min(1, elapsed / 1.1) : 1 + hitFlash * 0.14;
      bossRoot.scale.setScalar(
        bossRoot.scale.x + (targetScale - bossRoot.scale.x) * (1 - Math.exp(-10 * dt))
      );
      bossRoot.position.x = Math.sin(elapsed * 1.3 * rage) * 1.8;
      bossRoot.position.y = 4.5 + Math.cos(elapsed * 2.1 * rage) * 0.55;

      headMesh.rotation.y = Math.sin(elapsed * 1.1) * 0.28 + (Math.random() - 0.5) * hitFlash * 0.4;
      headMesh.rotation.x = Math.cos(elapsed * 0.9) * 0.14;

      // Update TV face expression
      const mood =
        hitFlash > 0.25
          ? 'hurt'
          : phase === 'intro'
            ? 'laugh'
            : phase === 'strike'
              ? 'vulnerable'
              : bossHp <= 4
                ? 'rage'
                : 'smug';
      face.draw(mood, elapsed);

      // Articulated multi-cube arms waving like Flowey's vines/arms
      arms.forEach((a) => {
        const wave = Math.sin(elapsed * 3.2 * rage - a.idx * 0.65) * 1.15;
        const x = a.side * (3.6 + a.idx * 1.45);
        const y = 0.8 - a.idx * 0.45 + wave;
        const z = Math.cos(elapsed * 2.4 + a.idx * 0.5) * 1.2;
        a.mesh.position.set(x, y, z);
        a.mesh.rotation.set(elapsed * 1.5 + a.idx, elapsed * 1.2 * a.side, 0);
        const s = 1 - a.idx * 0.08;
        a.mesh.scale.setScalar(s);
      });

      // Swirling guard cubes
      orbitCubes.forEach((o) => {
        o.angle += dt * (0.9 + rage * 0.45);
        o.mesh.position.set(
          Math.cos(o.angle) * o.radius,
          o.yOff + Math.sin(o.angle * 2) * 0.7,
          Math.sin(o.angle) * 2.5 - 2.2
        );
        o.mesh.rotation.x += dt * 1.8;
        o.mesh.rotation.y += dt * 1.4;
      });

      // Weak-point glowing cubes
      const pulse = 0.75 + 0.35 * Math.sin(elapsed * 12);
      const isStrike = phase === 'strike';
      weakCubes.forEach((w) => {
        w.angle += dt * (isStrike ? 0.55 : 1.1 * rage);
        const rad = isStrike ? 5.2 : 6.4;
        w.mesh.position.set(
          Math.cos(w.angle) * rad,
          Math.sin(w.angle) * 3.2,
          2.2 + Math.sin(w.angle * 2) * 0.8
        );
        w.mesh.rotation.x += dt * 2.4;
        w.mesh.rotation.y += dt * 2.0;

        const targetS = w.active ? (isStrike ? 1.28 : 1.05) : 0.62;
        w.mesh.scale.setScalar(w.mesh.scale.x + (targetS - w.mesh.scale.x) * (1 - Math.exp(-12 * dt)));

        if (w.active) {
          w.mat.color.copy(isStrike ? weakGlowColor : weakCyanColor);
          w.mat.emissive.copy(isStrike ? weakEmissive : weakCyanEmissive).multiplyScalar(pulse);
        } else {
          w.mat.color.copy(weakInactiveColor);
          w.mat.emissive.copy(noEmissive);
        }
      });

      // Crosshair when hovering an active weak-point cube
      raycaster.setFromCamera(pointerNdc, camera);
      const hoverHits = raycaster.intersectObjects(weakMeshList, false);
      const hoveringWeak =
        hoverHits.length > 0 && weakCubes[hoverHits[0].object.userData.weakIndex]?.active;
      document.body.style.cursor = hoveringWeak ? 'crosshair' : 'default';

      // Smoothly move Red Heart Soul inside Battle Box
      const soulDamp = 1 - Math.exp(-26 * dt);
      soulX += (targetSoulX - soulX) * soulDamp;
      soulY += (targetSoulY - soulY) * soulDamp;
      soulEl.style.transform = `translate3d(${soulX}px, ${soulY}px, 0) translate(-50%, -50%)`;
      soulEl.style.opacity = invulnTimer > 0 && Math.floor(elapsed * 20) % 2 === 0 ? '0.25' : '1';

      // --- Phase Timer & Attack Spawning ---
      phaseTimer -= dt;
      if (phase === 'intro') {
        if (phaseTimer <= 0) startDodgePhase();
        return;
      }
      if (phase === 'strike') {
        if (phaseTimer <= 0) startDodgePhase();
        return;
      }

      // DODGE PHASE: Run Undertale / Flowey bullet-hell patterns
      if (phaseTimer <= 0) {
        startStrikePhase();
        return;
      }

      const bw = boxEl.clientWidth || 320;
      const bh = boxEl.clientHeight || 200;
      attackTick -= dt;

      if (attackTick <= 0) {
        if (attackPattern === 0) {
          // Pattern 0: Classic Flowey "Friendliness Pellet" Closing Ring (with escape gap!)
          const count = 11;
          const gapIdx = Math.floor(Math.random() * count);
          const ringR = 125;
          const cx = Math.max(40, Math.min(bw - 40, soulX));
          const cy = Math.max(40, Math.min(bh - 40, soulY));
          for (let i = 0; i < count; i++) {
            if (i === gapIdx || i === (gapIdx + 1) % count) continue;
            const a = (i / count) * Math.PI * 2;
            const bx = cx + Math.cos(a) * ringR;
            const by = cy + Math.sin(a) * ringR;
            const spd = 95 + rage * 28;
            spawnBullet({ x: bx, y: by, vx: -Math.cos(a) * spd, vy: -Math.sin(a) * spd, radius: 6 });
          }
          sfx.pew();
          attackTick = Math.max(0.75, 1.25 - rage * 0.18);
        } else if (attackPattern === 1) {
          // Pattern 1: Telegraphed Undertale Lasers + aimed NL-phrase!
          const horiz = Math.random() < 0.55;
          const pos = horiz ? 26 + Math.random() * (bh - 52) : 26 + Math.random() * (bw - 52);
          spawnLaser(horiz, pos);
          // Also lob a Dutch phrase from top
          const phrase = BOSS_PHRASES[Math.floor(Math.random() * BOSS_PHRASES.length)];
          const sx = 40 + Math.random() * (bw - 80);
          const dx = soulX - sx;
          const dy = soulY - -12;
          const dist = Math.hypot(dx, dy) || 1;
          const spd = 155 + rage * 35;
          spawnBullet({ x: sx, y: -12, vx: (dx / dist) * spd, vy: (dy / dist) * spd, text: phrase });
          attackTick = Math.max(0.65, 1.05 - rage * 0.15);
        } else if (attackPattern === 2) {
          // Pattern 2: NL-Phrase Side Barrage + Falling Cubes
          const fromLeft = Math.random() < 0.5;
          const phrase = BOSS_PHRASES[Math.floor(Math.random() * BOSS_PHRASES.length)];
          const sy = 24 + Math.random() * (bh - 48);
          const spd = (175 + rage * 40) * (fromLeft ? 1 : -1);
          spawnBullet({ x: fromLeft ? -40 : bw + 40, y: sy, vx: spd, vy: 0, text: phrase });
          // Drop 2 pellets from top
          for (let k = 0; k < 2; k++) {
            spawnBullet({
              x: 20 + Math.random() * (bw - 40),
              y: -8,
              vx: (Math.random() - 0.5) * 40,
              vy: 135 + rage * 30,
              radius: 6,
              color: '#ff7b72',
            });
          }
          sfx.pew();
          attackTick = Math.max(0.45, 0.78 - rage * 0.12);
        } else {
          // Pattern 3: Spiral Chaos from center-top of battle box
          const originX = bw / 2;
          const originY = 18;
          const baseAngle = elapsed * 3.8;
          for (let k = 0; k < 3; k++) {
            const a = baseAngle + (k * Math.PI * 2) / 3;
            const spd = 135 + rage * 28;
            spawnBullet({
              x: originX,
              y: originY,
              vx: Math.cos(a) * spd,
              vy: Math.abs(Math.sin(a)) * spd + 55,
              radius: 6,
              color: k === 0 ? '#ffe066' : '#ffffff',
            });
          }
          sfx.pew();
          attackTick = Math.max(0.24, 0.42 - rage * 0.06);
        }
      }

      // --- Update Bullets & Soul Hitbox ---
      const soulRadius = 7;
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) translate(-50%, -50%)`;

        if (b.x < -140 || b.x > bw + 140 || b.y < -60 || b.y > bh + 60) {
          b.el.remove();
          bullets.splice(i, 1);
          continue;
        }

        if (invulnTimer <= 0) {
          if (b.isWord) {
            const halfW = (b.el.offsetWidth || 64) * 0.44;
            const halfH = (b.el.offsetHeight || 22) * 0.42;
            if (Math.abs(soulX - b.x) < halfW + soulRadius && Math.abs(soulY - b.y) < halfH + soulRadius) {
              b.el.remove();
              bullets.splice(i, 1);
              damagePlayer(4);
            }
          } else if (Math.hypot(soulX - b.x, soulY - b.y) < b.radius + soulRadius) {
            b.el.remove();
            bullets.splice(i, 1);
            damagePlayer(3);
          }
        }
      }

      // --- Update Lasers ---
      for (let i = lasers.length - 1; i >= 0; i--) {
        const l = lasers[i];
        if (!l.fired) {
          l.timer -= dt;
          if (l.timer <= 0) {
            l.fired = true;
            l.el.classList.remove('warn');
            l.el.classList.add('fire');
            screenShake = Math.max(screenShake, 0.35);
            sfx.laser();
          }
        } else {
          l.activeTime -= dt;
          const dist = l.horizontal ? Math.abs(soulY - l.pos) : Math.abs(soulX - l.pos);
          if (dist < 14) damagePlayer(5);
          if (l.activeTime <= 0) {
            l.el.remove();
            lasers.splice(i, 1);
          }
        }
      }
    },

    dispose() {
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('click', onClick);
      clearAttacks();
      debris.forEach((d) => scene.remove(d.mesh));
      debris.length = 0;
      scene.remove(bossRoot);
      face.tex.dispose();
      disposableGeoms.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      sfx.close();
      hudEl.classList.add('hidden');
      arenaEl.classList.remove('active', 'hit-flash');
      arenaEl.innerHTML = '';
      document.body.style.cursor = 'default';
    },
  };
}
