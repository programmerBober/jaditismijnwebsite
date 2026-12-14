// Cute Web Audio SFX (ding-dong + DDLC-style voice blips)
function createDatingSfx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return { dingDong() {}, blip() {}, heart() {}, close() {} };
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
      // Abrupt deep bass-boosted "PLUH" thud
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
    const alpha = Math.min(0.85, intensity * 0.28 * pulse);

    // Soft pink glow cheeks
    [118, 394].forEach((cx) => {
      const grad = ctx.createRadialGradient(cx, 305, 8, cx, 305, 68);
      grad.addColorStop(0, `rgba(255, 92, 168, ${alpha})`);
      grad.addColorStop(1, 'rgba(255, 92, 168, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, 305, 68, 0, Math.PI * 2);
      ctx.fill();
    });

    // Classic anime //// blush lines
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
      // Cute ^ ^ happy arc
      ctx.strokeStyle = '#2b1b2e';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy + 12, 34, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      return;
    }

    const r = mood === 'surprised' ? 46 : 42;
    // White sclera
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 0.9, r, 0, 0, Math.PI * 2);
    ctx.fill();

    // Big sparkly anime iris (pastel magenta-violet)
    const lookX = mood === 'blush' ? 10 : 0;
    const irisGrad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    irisGrad.addColorStop(0, '#59287a');
    irisGrad.addColorStop(0.55, '#c94b9b');
    irisGrad.addColorStop(1, '#ff99cc');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(cx + lookX, cy + 4, r * 0.68, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#23112b';
    ctx.beginPath();
    ctx.ellipse(cx + lookX, cy + 6, r * 0.32, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Anime sparkles
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + lookX - 13, cy - 12, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + lookX + 12, cy + 16, 6, 0, Math.PI * 2);
    ctx.fill();

    // Upper eyelash
    ctx.strokeStyle = '#2b1b2e';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy + 4, r * 0.92, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Eyebrows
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
    // Soft warm cream-white cube face
    ctx.fillStyle = mood === 'glitch' ? '#2b1026' : '#fff5fa';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle pastel frame
    ctx.strokeStyle = '#ffd1e8';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 494, 494);

    if (mood === 'glitch') {
      ctx.fillStyle = '#ff7eb9';
      ctx.font = '800 42px "Consolas", monospace';
      ctx.fillText('ALLEEN KUBUS-CHAN', 44, 268);
      tex.needsUpdate = true;
      return;
    }

    const blink = Math.sin(t * 1.7) > 0.97 && mood !== 'surprised';
    drawBlush(blushLevel, t);
    drawEye(156, 224, mood, blink);
    drawEye(356, 224, mood, blink);

    // Cute anime mouth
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
      // Wavy shy 'w' mouth
      ctx.moveTo(228, 342);
      ctx.quadraticCurveTo(242, 356, 256, 342);
      ctx.quadraticCurveTo(270, 356, 284, 342);
      ctx.stroke();
    } else {
      // Happy cute smile
      ctx.arc(256, 326, 26, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    // Surprise sweat drop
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

// Branching Meme-ified Doki Doki Story Script
const STORY = {
  start: {
    mood: 'surprised',
    blush: 2,
    hop: true,
    text: 'H-HÈ?! E-er staat ECHT iemand aan mijn deur?! *PLUH*',
    sfx: 'pluh',
    next: 'intro2',
  },
  intro2: {
    mood: 'blush',
    blush: 3,
    text: 'W-wacht even! Ik had lowkirkenuinely niemand verwacht... mijn 90-graden hoeken zitten nog helemaal door de war! ////',
    next: 'intro3',
  },
  intro3: {
    mood: 'blush',
    blush: 3,
    text: 'K-kom anders maar binnen... ik heb net een romantisch liedje opgezet. "i think oliver tree wrote that song like maybe we meet at a bar we drive a funky uhhhh..."',
    choices: [
      { label: 'On kirk I love you 😳', delta: 2, next: 'r1_kirk' },
      { label: 'Dat is Janet Jackson maar isg, je hoeken zijn scherp', delta: 1, next: 'r1_sharp' },
      { label: 'PLUH.', delta: -1, next: 'r1_pluh' },
    ],
  },
  r1_kirk: {
    mood: 'blush',
    blush: 5,
    hop: true,
    text: 'W-WAT?! ON KIRK?! *bloost zo hard dat haar vertices smelten* J-je kan dat toch niet zomaar bij de voordeur zeggen!! ////',
    next: 'r2_ask',
  },
  r1_sharp: {
    mood: 'happy',
    blush: 3,
    hop: true,
    text: 'N-nee hoor dat was 100% Oliver Tree!! ...m-maar dankjewel voor mijn hoeken, ik heb ze vanochtend gepoetst! ////',
    next: 'r2_ask',
  },
  r1_pluh: {
    mood: 'tsundere',
    blush: 2,
    sfx: 'pluh',
    text: 'BRO ZEG NIET ZOMAAR "PLUH" TEGEN MIJ!! Hmph... *kijkt stiekem toch weg met rode wangen* ...k-kom maar verder.',
    next: 'r2_ask',
  },
  r2_ask: {
    mood: 'blush',
    blush: 3,
    text: 'E-ehm... nu je hier toch bent... wil je mijn gedicht horen? Ik heb er lowkirkenuinely de hele nacht aan gezeten...',
    choices: [
      { label: 'Ja lees maar voor (ik luister fr fr) ♥', delta: 2, next: 'r2_poem' },
      { label: 'Samen in een funky uhhhh rijden op 60 FPS?', delta: 1, next: 'r2_funky' },
      { label: 'PLUH (skip dialoog)', delta: -1, next: 'r2_ddlc' },
    ],
  },
  r2_poem: {
    mood: 'happy',
    blush: 4,
    hop: true,
    text: '"Zes vlakken wit, maar mijn hart doet *PLUH*... elke keer als jouw cursor langs mijn deur zweeft." ...O-OKÉ STOP MET KIJKEN!! ////',
    sfx: 'pluh',
    next: 'r3_ask',
  },
  r2_funky: {
    mood: 'blush',
    blush: 4,
    hop: true,
    text: 'I-in een funky uhhhh?! M-maar dan raken onze kubus-zijkanten elkaar misschien per ongeluk aan...! *hartslag 240 BPM* ////',
    next: 'r3_ask',
  },
  r2_ddlc: {
    mood: 'glitch',
    blush: 1,
    sfx: 'pluh',
    text: 'A-alleen Kubus-chan. ...grapje!! Haha, je had je gezicht moeten zien! (maar lowkirkenuinely ga niet weg oké?)',
    next: 'r3_ask',
  },
  r3_ask: {
    mood: 'blush',
    blush: 4,
    text: 'E-ehm... voordat je weer teruggaat naar de andere kubussen... moet ik je iets vragen... *bloost maximaal* ////',
    choices: [
      { label: 'Lowkirkenuinely, on kirk I love you Kubus-chan ♥', delta: 2, next: 'end_check' },
      { label: 'We meet at a bar, we drive a funky uhhhh morgen?', delta: 1, next: 'end_check' },
      { label: 'PLUH (ik moet huiswerk maken)', delta: -2, next: 'end_check' },
    ],
  },
  end_love: {
    mood: 'happy',
    blush: 5,
    hop: true,
    text: 'ON KIRK IK HOU OOK VAN JOU!! ♥♥♥ Voor altijd 90 graden samen in een funky uhhhh!! [TRUE PLUH ENDING ♥]',
    end: true,
  },
  end_tsun: {
    mood: 'tsundere',
    blush: 4,
    hop: true,
    text: 'H-hmph! Het is lowkirkenuinely niet alsof ik ga wachten tot je weer aanbelt ofzo... m-maar bel volgende keer wel weer aan! //// [TSUNDERE ENDING]',
    end: true,
  },
  end_cold: {
    mood: 'tsundere',
    blush: 2,
    sfx: 'pluh',
    text: 'PLUH!! Ga je huiswerk maar maken dan, b-baka! *doet deur dicht maar kijkt nog door het kiertje* [PLUH HUISWERK ENDING]',
    end: true,
  },
};

export function createCubeDating(scene, camera, sourceCubes, { overlayEl, onExit }) {
  const sfx = createDatingSfx();
  let affection = 0;
  let currentNodeId = 'start';
  let fullText = '';
  let shownChars = 0;
  let typeTimer = 0;
  let elapsed = 0;
  let hopVel = 0;
  let hopY = 0;
  let mood = 'surprised';
  let blushLevel = 2;

  // Hide idle cubes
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

  // Cute pink 3D ribbon bow on top of Kubus-chan's head!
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

  // Floating 3D pink mini-cubes (blush hearts!)
  const heartGeom = new THREE.BoxGeometry(0.55, 0.55, 0.55);
  const heartMat = new THREE.MeshStandardMaterial({
    color: 0xff7eb9,
    emissive: 0x9e1b5c,
    flatShading: true,
  });
  const floaters = [];
  for (let i = 0; i < 14; i++) {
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
      <span class="ddlc-affection" id="ddlc-affection">♥ BLOOS: 2</span>
      <button type="button" class="ddlc-exit" id="ddlc-exit">← Deur uit</button>
    </div>
    <div class="ddlc-choices" id="ddlc-choices"></div>
    <div class="ddlc-dialog" id="ddlc-dialog">
      <div class="ddlc-name">Kubus-chan</div>
      <div class="ddlc-text" id="ddlc-text"></div>
      <div class="ddlc-hint" id="ddlc-hint">klik om door te gaan ▼</div>
    </div>
  `;
  overlayEl.classList.add('active');

  const affEl = overlayEl.querySelector('#ddlc-affection');
  const exitBtn = overlayEl.querySelector('#ddlc-exit');
  const choicesEl = overlayEl.querySelector('#ddlc-choices');
  const dialogEl = overlayEl.querySelector('#ddlc-dialog');
  const textEl = overlayEl.querySelector('#ddlc-text');
  const hintEl = overlayEl.querySelector('#ddlc-hint');

  function updateAffectionUi() {
    affEl.textContent = `${'♥'.repeat(Math.max(1, Math.min(5, blushLevel)))} BLOOS: ${blushLevel}`;
  }

  function showNode(id) {
    if (id === 'end_check') {
      id = affection >= 4 ? 'end_love' : affection >= 1 ? 'end_tsun' : 'end_cold';
    }
    currentNodeId = id;
    const node = STORY[id];
    mood = node.mood;
    blushLevel = node.blush;
    if (node.hop) hopVel = 6.5;
    if (node.sfx === 'pluh') sfx.pluh();
    fullText = node.text;
    shownChars = 0;
    typeTimer = 0;
    textEl.textContent = '';
    choicesEl.innerHTML = '';
    hintEl.style.visibility = 'hidden';
    updateAffectionUi();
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
        showNode(c.next);
      });
      choicesEl.appendChild(btn);
    });
  }

  function advanceDialog(e) {
    if (e) e.stopPropagation();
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
    if (node.end) {
      onExit();
      return;
    }
    if (node.next) showNode(node.next);
  }

  dialogEl.addEventListener('click', advanceDialog);
  exitBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onExit();
  });

  showNode('start');
  const camTarget = new THREE.Vector3(0, 0.8, 17.5);

  return {
    update(dt, pointerNdc) {
      elapsed += dt;

      // Smooth camera zoom-in on Kubus-chan
      camera.position.lerp(camTarget, 1 - Math.exp(-5 * dt));
      camera.lookAt(0, 1.2, 0);

      // Cute entrance + excited hop physics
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

      // Floating pastel pink cubes rising gently
      floaters.forEach((f) => {
        f.y += f.speed * dt;
        if (f.y > 9) f.y = -9;
        f.mesh.position.set(f.x + Math.sin(elapsed * 1.5 + f.phase) * 0.5, f.y, f.z);
        f.mesh.rotation.x += dt * 1.1;
        f.mesh.rotation.y += dt * 1.4;
      });

      // Typewriter dialogue
      const node = STORY[currentNodeId];
      if (node && shownChars < fullText.length) {
        typeTimer += dt;
        const speed = 0.024;
        while (typeTimer >= speed && shownChars < fullText.length) {
          typeTimer -= speed;
          shownChars++;
          textEl.textContent = fullText.slice(0, shownChars);
          if (shownChars % 3 === 0) sfx.blip();
        }
        if (shownChars >= fullText.length) {
          if (node.choices) renderChoices(node.choices);
          else {
            hintEl.textContent = node.end ? 'klik om terug te gaan ♥' : 'klik om door te gaan ▼';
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
