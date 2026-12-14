import { POEM_WORDS, STORY } from './datingScript.js?v=8';

// Cute Web Audio SFX (ding-dong, DDLC blips, hearts, bass-boosted PLUH)
function createDatingSfx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return { dingDong() {}, blip() {}, heart() {}, pluh() {}, close() {} };
  let ctx = null;

  function ensure() {
    if (!ctx) ctx = new Ctx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function note(freq, dur, type = 'sine', vol = 0.08, delay = 0) {
    try {
      const c = ensure();
      const t = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(t);
      osc.stop(t + dur);
    } catch {}
  }

  return {
    dingDong() {
      note(659.25, 0.35, 'triangle', 0.12, 0);
      note(523.25, 0.55, 'triangle', 0.12, 0.22);
    },
    blip() {
      note(740 + Math.random() * 140, 0.035, 'triangle', 0.035);
    },
    heart() {
      note(587.33, 0.12, 'sine', 0.08, 0);
      note(880, 0.22, 'sine', 0.09, 0.09);
    },
    pluh() {
      try {
        const c = ensure();
        const t = c.currentTime;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(165, t);
        osc.frequency.exponentialRampToValueAtTime(52, t + 0.18);
        g.gain.setValueAtTime(0.24, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(t);
        osc.stop(t + 0.23);
      } catch {}
    },
    close() {
      if (ctx) ctx.close().catch(() => {});
    },
  };
}

// Expressive Anime Face CanvasTexture for Kubus-chan
function createAnimeCubeFace() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;

  function drawBlush(intensity, t) {
    if (intensity <= 0) return;
    const pulse = 0.85 + 0.15 * Math.sin(t * 6);
    const alpha = Math.min(0.88, intensity * 0.28 * pulse);

    [118, 394].forEach((cx) => {
      const grad = ctx.createRadialGradient(cx, 305, 8, cx, 305, 70);
      grad.addColorStop(0, `rgba(255, 92, 168, ${alpha})`);
      grad.addColorStop(1, 'rgba(255, 92, 168, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, 305, 70, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.strokeStyle = `rgba(255, 77, 148, ${Math.min(0.95, intensity * 0.32)})`;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    [84, 360].forEach((startX) => {
      for (let i = 0; i < 4; i++) {
        const x = startX + i * 20;
        ctx.beginPath();
        ctx.moveTo(x + 10, 286);
        ctx.lineTo(x - 6, 322);
        ctx.stroke();
      }
    });
  }

  function drawEye(cx, cy, mood, blink) {
    if (blink || mood === 'happy') {
      ctx.strokeStyle = '#2b1b2e';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy + 12, 34, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      return;
    }

    const r = mood === 'surprised' ? 46 : 42;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 0.9, r, 0, 0, Math.PI * 2);
    ctx.fill();

    const lookX = mood === 'blush' ? 10 : 0;
    const irisGrad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    irisGrad.addColorStop(0, '#59287a');
    irisGrad.addColorStop(0.55, '#c94b9b');
    irisGrad.addColorStop(1, '#ff99cc');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(cx + lookX, cy + 4, r * 0.68, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#23112b';
    ctx.beginPath();
    ctx.ellipse(cx + lookX, cy + 6, r * 0.32, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + lookX - 13, cy - 12, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + lookX + 12, cy + 16, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#2b1b2e';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy + 4, r * 0.92, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    ctx.lineWidth = 8;
    ctx.beginPath();
    if (mood === 'tsundere') {
      const dir = cx < 256 ? 1 : -1;
      ctx.moveTo(cx - 28 * dir, cy - 68);
      ctx.lineTo(cx + 26 * dir, cy - 48);
    } else if (mood === 'surprised') {
      ctx.arc(cx, cy - 52, 28, Math.PI * 1.15, Math.PI * 1.85);
    } else {
      ctx.arc(cx, cy - 42, 26, Math.PI * 1.2, Math.PI * 1.8);
    }
    ctx.stroke();
  }

  function draw(mood, blushLevel, t) {
    ctx.fillStyle = mood === 'glitch' ? '#2b1026' : '#fff5fa';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = mood === 'glitch' ? '#ff2a85' : '#ffd1e8';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 494, 494);

    if (mood === 'glitch') {
      ctx.fillStyle = '#ff7eb9';
      ctx.font = '800 40px "Consolas", monospace';
      const jx = (Math.random() - 0.5) * 10;
      const jy = (Math.random() - 0.5) * 10;
      ctx.fillText('ALLEEN KUBUS-CHAN', 48 + jx, 268 + jy);
      tex.needsUpdate = true;
      return;
    }

    const blink = Math.sin(t * 1.7) > 0.97 && mood !== 'surprised';
    drawBlush(blushLevel, t);
    drawEye(156, 224, mood, blink);
    drawEye(356, 224, mood, blink);

    ctx.strokeStyle = '#2b1b2e';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'surprised') {
      ctx.fillStyle = '#ff85b3';
      ctx.ellipse(256, 345, 18, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'tsundere') {
      ctx.moveTo(232, 348);
      ctx.quadraticCurveTo(256, 334, 280, 348);
      ctx.stroke();
    } else if (mood === 'blush') {
      ctx.moveTo(228, 342);
      ctx.quadraticCurveTo(242, 356, 256, 342);
      ctx.quadraticCurveTo(270, 356, 284, 342);
      ctx.stroke();
    } else {
      ctx.arc(256, 326, 26, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    if (mood === 'surprised' || blushLevel >= 3) {
      ctx.fillStyle = '#79c0ff';
      ctx.beginPath();
      ctx.moveTo(432, 118);
      ctx.quadraticCurveTo(454, 152, 432, 168);
      ctx.quadraticCurveTo(410, 152, 432, 118);
      ctx.fill();
    }

    tex.needsUpdate = true;
  }

  draw('surprised', 2, 0);
  return { tex, draw };
}

export function createCubeDating(scene, camera, sourceCubes, { overlayEl, onExit }) {
  const sfx = createDatingSfx();
  const startTime = performance.now();

  let affection = 0;
  let poemScore = 0;
  let heartsCaught = 0;
  let currentNodeId = 'act1_1';
  let currentAct = 'ACT 1 — DE VOORDEUR';
  let fullText = '';
  let shownChars = 0;
  let typeTimer = 0;
  let elapsed = 0;
  let hopVel = 0;
  let hopY = 0;
  let mood = 'surprised';
  let blushLevel = 2;
  let activeMinigame = null;

  sourceCubes.forEach((c) => {
    c.mesh.visible = false;
  });

  // --- 3D Kubus-chan Character ---
  const charGroup = new THREE.Group();
  charGroup.position.set(0, 2.2, 0);
  charGroup.scale.setScalar(0.01);
  scene.add(charGroup);

  const face = createAnimeCubeFace();
  const bodyGeom = new THREE.BoxGeometry(5.6, 5.6, 5.6);
  const sideMat = new THREE.MeshStandardMaterial({
    color: 0xffd6eb,
    flatShading: true,
    roughness: 0.35,
  });
  const frontMat = new THREE.MeshBasicMaterial({ map: face.tex });
  const bodyMesh = new THREE.Mesh(bodyGeom, [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat]);
  charGroup.add(bodyMesh);

  // Cute pink 3D ribbon bow on top
  const bowGeom = new THREE.BoxGeometry(1.5, 0.85, 0.55);
  const bowCenterGeom = new THREE.BoxGeometry(0.65, 0.65, 0.7);
  const bowMat = new THREE.MeshStandardMaterial({
    color: 0xff5ca8,
    emissive: 0x6b143e,
    flatShading: true,
    roughness: 0.25,
  });
  const bowLeft = new THREE.Mesh(bowGeom, bowMat);
  bowLeft.position.set(-1.1, 3.2, 0.8);
  bowLeft.rotation.z = 0.28;
  const bowRight = new THREE.Mesh(bowGeom, bowMat);
  bowRight.position.set(1.1, 3.2, 0.8);
  bowRight.rotation.z = -0.28;
  const bowMid = new THREE.Mesh(bowCenterGeom, bowMat);
  bowMid.position.set(0, 3.1, 0.85);
  charGroup.add(bowLeft, bowRight, bowMid);

  // Floating pastel pink mini-cubes
  const heartGeom = new THREE.BoxGeometry(0.55, 0.55, 0.55);
  const heartMat = new THREE.MeshStandardMaterial({
    color: 0xff7eb9,
    emissive: 0x9e1b5c,
    flatShading: true,
  });
  const floaters = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(heartGeom, heartMat);
    scene.add(m);
    floaters.push({
      mesh: m,
      x: (Math.random() - 0.5) * 20,
      y: (Math.random() - 0.5) * 14,
      z: -4 - Math.random() * 6,
      speed: 0.8 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // --- DDLC Visual Novel DOM ---
  overlayEl.innerHTML = `
    <div class="ddlc-top">
      <div class="ddlc-top-left">
        <span class="ddlc-affection" id="ddlc-affection">♥♥ BLOOS: 2</span>
        <span class="ddlc-act" id="ddlc-act">ACT 1 — DE VOORDEUR</span>
      </div>
      <button type="button" class="ddlc-exit" id="ddlc-exit">← Deur uit</button>
    </div>
    <div class="ddlc-stage" id="ddlc-stage"></div>
    <div class="ddlc-choices" id="ddlc-choices"></div>
    <div class="ddlc-dialog" id="ddlc-dialog">
      <div class="ddlc-name">Kubus-chan</div>
      <div class="ddlc-text" id="ddlc-text"></div>
      <div class="ddlc-hint" id="ddlc-hint">klik om door te gaan ▼</div>
    </div>
  `;
  overlayEl.classList.add('active');

  const affEl = overlayEl.querySelector('#ddlc-affection');
  const actEl = overlayEl.querySelector('#ddlc-act');
  const exitBtn = overlayEl.querySelector('#ddlc-exit');
  const stageEl = overlayEl.querySelector('#ddlc-stage');
  const choicesEl = overlayEl.querySelector('#ddlc-choices');
  const dialogEl = overlayEl.querySelector('#ddlc-dialog');
  const textEl = overlayEl.querySelector('#ddlc-text');
  const hintEl = overlayEl.querySelector('#ddlc-hint');

  function updateTopUi() {
    affEl.textContent = `${'♥'.repeat(Math.max(1, Math.min(5, blushLevel)))} BLOOS: ${blushLevel}`;
    actEl.textContent = currentAct;
  }

  // --- Minigame 1: Doki Doki Poem Writing ---
  function startPoemMinigame(totalWords, nextNodeId) {
    let picked = 0;
    let roundScore = 0;
    const chosenWords = [];
    dialogEl.style.display = 'none';
    choicesEl.innerHTML = '';

    function renderGrid() {
      const sample = [...POEM_WORDS].sort(() => Math.random() - 0.5).slice(0, 9);
      stageEl.innerHTML = `
        <div class="ddlc-poem-card">
          <div class="ddlc-poem-head">
            <span>SCHRIJF JE GEDICHT (${picked}/${totalWords})</span>
            <span>${chosenWords.slice(-3).join(' • ')}</span>
          </div>
          <div class="ddlc-poem-grid"></div>
        </div>
      `;
      const grid = stageEl.querySelector('.ddlc-poem-grid');
      sample.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ddlc-poem-word';
        btn.textContent = item.word;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          picked++;
          roundScore += item.pts;
          poemScore += item.pts;
          chosenWords.push(item.word);
          if (item.pts > 0) {
            affection += 1;
            blushLevel = Math.min(5, blushLevel + 1);
            mood = item.pts >= 2 ? 'happy' : 'blush';
            hopVel = 6.2;
            sfx.heart();
          } else {
            mood = 'tsundere';
            sfx.pluh();
          }
          updateTopUi();

          if (picked >= totalWords) {
            stageEl.innerHTML = '';
            dialogEl.style.display = '';
            activeMinigame = null;
            showNode(nextNodeId, { roundScore });
          } else {
            renderGrid();
          }
        });
        grid.appendChild(btn);
      });
    }

    activeMinigame = { type: 'poem' };
    renderGrid();
  }

  // --- Minigame 2: Bloos-Hartjes Vangen ---
  function startHeartsMinigame(duration, nextNodeId) {
    let timeLeft = duration;
    let spawnTimer = 0.25;
    let roundCaught = 0;
    const items = [];

    dialogEl.style.display = 'none';
    choicesEl.innerHTML = '';
    stageEl.innerHTML = `
      <div class="ddlc-hearts-arena" id="ddlc-hearts-arena">
        <div class="ddlc-hearts-hud" id="ddlc-hearts-hud">♥ GEVANGEN: 0 | TIJD: ${duration}s</div>
      </div>
    `;
    const arena = stageEl.querySelector('#ddlc-hearts-arena');
    const hud = stageEl.querySelector('#ddlc-hearts-hud');

    function spawnItem() {
      const isBomb = Math.random() < 0.28;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = isBomb ? 'ddlc-drop bomb' : 'ddlc-drop heart';
      el.textContent = isBomb ? (Math.random() < 0.5 ? 'PLUH' : 'HUISWERK') : '♥';
      const x = 10 + Math.random() * 80;
      const item = { el, x, y: -8, vy: 28 + Math.random() * 24, isBomb, dead: false };
      el.style.left = `${x}%`;
      el.style.top = `${item.y}%`;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (item.dead) return;
        item.dead = true;
        el.remove();
        if (isBomb) {
          roundCaught = Math.max(0, roundCaught - 2);
          mood = 'tsundere';
          sfx.pluh();
        } else {
          roundCaught++;
          heartsCaught++;
          affection += 0.5;
          blushLevel = Math.min(5, blushLevel + 1);
          mood = 'happy';
          hopVel = 5.5;
          sfx.heart();
        }
        updateTopUi();
      });

      arena.appendChild(el);
      items.push(item);
    }

    activeMinigame = {
      type: 'hearts',
      update(dt) {
        timeLeft -= dt;
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnItem();
          spawnTimer = 0.42;
        }
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          if (it.dead) {
            items.splice(i, 1);
            continue;
          }
          it.y += it.vy * dt;
          it.el.style.top = `${it.y}%`;
          if (it.y > 105) {
            it.el.remove();
            items.splice(i, 1);
          }
        }
        hud.textContent = `♥ GEVANGEN: ${roundCaught} | TIJD: ${Math.max(0, Math.ceil(timeLeft))}s`;
        if (timeLeft <= 0) {
          items.forEach((it) => it.el.remove());
          stageEl.innerHTML = '';
          dialogEl.style.display = '';
          activeMinigame = null;
          showNode(nextNodeId, { roundCaught });
        }
      },
    };
  }

  function showEndingSummary(title) {
    const mins = Math.floor((performance.now() - startTime) / 60000);
    const secs = Math.floor(((performance.now() - startTime) % 60000) / 1000);
    dialogEl.style.display = 'none';
    choicesEl.innerHTML = '';
    stageEl.innerHTML = `
      <div class="ddlc-end-card">
        <div class="ddlc-end-title">${title}</div>
        <div class="ddlc-end-stats">
          <div>♥ Affection: <b>${Math.round(affection)}</b></div>
          <div>📝 Gedicht-score: <b>${poemScore}</b></div>
          <div>💗 Hartjes gevangen: <b>${heartsCaught}</b></div>
          <div>⏱ Speeltijd: <b>${mins}m ${secs}s</b></div>
        </div>
        <div class="ddlc-end-actions">
          <button type="button" class="ddlc-choice-btn" id="ddlc-replay">Opnieuw spelen ♥</button>
          <button type="button" class="ddlc-choice-btn" id="ddlc-leave">← Terug naar website</button>
        </div>
      </div>
    `;
    stageEl.querySelector('#ddlc-replay').addEventListener('click', (e) => {
      e.stopPropagation();
      affection = 0;
      poemScore = 0;
      heartsCaught = 0;
      stageEl.innerHTML = '';
      dialogEl.style.display = '';
      scene.fog.color.setHex(0x2b1224);
      showNode('act1_1');
    });
    stageEl.querySelector('#ddlc-leave').addEventListener('click', (e) => {
      e.stopPropagation();
      onExit();
    });
  }

  function showNode(id, meta = {}) {
    if (id === 'end_check_love') {
      id = affection >= 6 ? 'end_love_1' : 'end_tsun';
    }
    currentNodeId = id;
    const node = STORY[id];
    if (!node) return;

    if (node.act) currentAct = node.act;
    if (node.fog) scene.fog.color.setHex(node.fog);
    mood = node.mood;
    blushLevel = node.blush;
    if (node.hop) hopVel = 6.5;
    if (node.sfx === 'pluh') sfx.pluh();

    if (node.dynamicPoemReaction) {
      const s = meta.roundScore ?? 0;
      fullText =
        s >= 8
          ? 'W-WACHT... DIT GEDICHT IS ZO LIEF!! *bloost op 1000% capaciteit* On kirk ik bewaar dit voor altijd in mijn RAM!! ////'
          : s >= 3
            ? 'Ooh!! Best een schattig gedicht eigenlijk! Mijn 90-graden hoeken worden er helemaal warm van... ////'
            : 'BRO... je koos letterlijk alleen maar "PLUH" en "huiswerk"?! ...oké ik moest een beetje lachen, b-baka.';
    } else if (node.dynamicHeartReaction) {
      const c = meta.roundCaught ?? 0;
      fullText =
        c >= 10
          ? `WOAH ${c} HARTJES GEVANGEN?! Jij bent echt snel met je muis... m-mijn kamer is gered! Dankjewel!! ♥♥♥`
          : `Je hebt ${c} hartjes gevangen! Gelukkig zijn mijn shaders niet ontploft... *bloost opgelucht* ////`;
    } else {
      fullText = node.text;
    }

    shownChars = 0;
    typeTimer = 0;
    textEl.textContent = '';
    choicesEl.innerHTML = '';
    hintEl.style.visibility = 'hidden';
    updateTopUi();
  }

  function renderChoices(choices) {
    choicesEl.innerHTML = '';
    choices.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ddlc-choice-btn';
      btn.textContent = c.label;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        affection += c.delta;
        if (c.delta > 0) sfx.heart();
        else if (c.delta < 0) sfx.pluh();
        showNode(c.next);
      });
      choicesEl.appendChild(btn);
    });
  }

  function advanceDialog(e) {
    if (e) e.stopPropagation();
    if (activeMinigame) return;
    const node = STORY[currentNodeId];
    if (!node) return;

    if (shownChars < fullText.length) {
      shownChars = fullText.length;
      textEl.textContent = fullText;
      if (node.choices) renderChoices(node.choices);
      else hintEl.style.visibility = 'visible';
      return;
    }

    if (node.choices) return;
    if (node.minigame) {
      if (node.minigame.type === 'poem') {
        startPoemMinigame(node.minigame.count, node.minigame.next);
      } else if (node.minigame.type === 'hearts') {
        startHeartsMinigame(node.minigame.duration, node.minigame.next);
      }
      return;
    }
    if (node.end) {
      showEndingSummary(node.endingTitle || 'ENDING BEHAALD ♥');
      return;
    }
    if (node.next) showNode(node.next);
  }

  dialogEl.addEventListener('click', advanceDialog);
  exitBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onExit();
  });

  showNode('act1_1');
  const camTarget = new THREE.Vector3(0, 0.8, 17.5);

  return {
    update(dt, pointerNdc) {
      elapsed += dt;

      camera.position.lerp(camTarget, 1 - Math.exp(-5 * dt));
      camera.lookAt(0, 1.2, 0);

      const s = charGroup.scale.x + (1 - charGroup.scale.x) * (1 - Math.exp(-8 * dt));
      charGroup.scale.setScalar(s);

      if (hopY > 0 || hopVel > 0) {
        hopY += hopVel * dt;
        hopVel -= 26 * dt;
        if (hopY < 0) {
          hopY = 0;
          hopVel = 0;
        }
      }

      const shyWiggle = blushLevel >= 3 ? Math.sin(elapsed * 14) * 0.05 : 0;
      charGroup.position.y = 2.0 + hopY + Math.sin(elapsed * 2.4) * 0.22;
      charGroup.rotation.y += ((pointerNdc.x * 0.35 + shyWiggle) - charGroup.rotation.y) * (1 - Math.exp(-8 * dt));
      charGroup.rotation.x += ((-pointerNdc.y * 0.2) - charGroup.rotation.x) * (1 - Math.exp(-8 * dt));
      charGroup.rotation.z = Math.sin(elapsed * 3.2) * (blushLevel >= 4 ? 0.08 : 0.03);

      face.draw(mood, blushLevel, elapsed);

      floaters.forEach((f) => {
        f.y += f.speed * dt;
        if (f.y > 9) f.y = -9;
        f.mesh.position.set(f.x + Math.sin(elapsed * 1.5 + f.phase) * 0.5, f.y, f.z);
        f.mesh.rotation.x += dt * 1.1;
        f.mesh.rotation.y += dt * 1.4;
      });

      if (activeMinigame && activeMinigame.update) {
        activeMinigame.update(dt);
        return;
      }

      const node = STORY[currentNodeId];
      if (node && shownChars < fullText.length) {
        typeTimer += dt;
        const speed = 0.025;
        while (typeTimer >= speed && shownChars < fullText.length) {
          typeTimer -= speed;
          shownChars++;
          textEl.textContent = fullText.slice(0, shownChars);
          if (shownChars % 3 === 0) sfx.blip();
        }
        if (shownChars >= fullText.length) {
          if (node.choices) renderChoices(node.choices);
          else {
            hintEl.textContent = node.minigame
              ? 'klik om minigame te starten ★'
              : node.end
                ? 'klik voor samenvatting ♥'
                : 'klik om door te gaan ▼';
            hintEl.style.visibility = 'visible';
          }
        }
      }
    },

    dispose() {
      dialogEl.removeEventListener('click', advanceDialog);
      scene.remove(charGroup);
      floaters.forEach((f) => scene.remove(f.mesh));
      face.tex.dispose();
      bodyGeom.dispose();
      sideMat.dispose();
      frontMat.dispose();
      bowGeom.dispose();
      bowCenterGeom.dispose();
      bowMat.dispose();
      heartGeom.dispose();
      heartMat.dispose();
      sfx.close();
      overlayEl.classList.remove('active');
      overlayEl.innerHTML = '';
    },
  };
}

export function playDoorbellChime() {
  const s = createDatingSfx();
  s.dingDong();
  setTimeout(() => s.close(), 1200);
}
