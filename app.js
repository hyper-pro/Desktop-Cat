(() => {
  const animDefs = {
    idle:    { count: 7, label: "Idle & Blink",    desc: "Breathing, blinking & happy squint" },
    walk:    { count: 7, label: "Walk",            desc: "Smooth stroll & sit-down transition" },
    run:     { count: 7, label: "Run",             desc: "Fast gallop when chasing cursor" },
    sit:     { count: 6, label: "Sit & Look",      desc: "Curious head tilts & ear twitches" },
    sleep:   { count: 8, label: "Sleep",           desc: "Curled up on taskbar with Zzz" },
    jump:    { count: 5, label: "Jump",            desc: "Crouch, leap, mid-air & landing" },
    play:    { count: 7, label: "Play with Paws",  desc: "Batting & rolling with red yarn" },
    stretch: { count: 5, label: "Stretch",         desc: "Big back arch & shake-off" }
  };

  const sprites = {};
  const idleSeq = [0, 1, 2, 3, 4, 5, 0, 2, 1, 4, 5, 6, 5];

  // Preload all 52 sprite frames
  Object.keys(animDefs).forEach((name) => {
    sprites[name] = [];
    for (let i = 0; i < animDefs[name].count; i++) {
      const img = new Image();
      img.src = `assets/frames/${name}/${i}.png`;
      sprites[name].push(img);
    }
  });

  // Populate Animation Gallery (only if present on page)
  const gallery = document.getElementById("animGallery");
  if (gallery) {
    const galleryImgs = [];
    Object.keys(animDefs).forEach((name) => {
      const def = animDefs[name];
      const card = document.createElement("div");
      card.className = "anim-card";
      card.innerHTML = `
        <div class="anim-stage"><img src="assets/frames/${name}/0.png" alt="${def.label}" /></div>
        <h4>${def.label}</h4>
        <span>${def.desc} (${def.count} frames)</span>
      `;
      gallery.appendChild(card);
      galleryImgs.push({ name, img: card.querySelector("img"), idx: 0 });
    });

    setInterval(() => {
      galleryImgs.forEach((item) => {
        item.idx = (item.idx + 1) % animDefs[item.name].count;
        item.img.src = `assets/frames/${item.name}/${item.idx}.png`;
      });
    }, 190);
  }

  // Interactive Demo Canvas
  const canvas = document.getElementById("catCanvas");
  const desktop = document.getElementById("demoDesktop");
  const ctx = canvas.getContext("2d");
  const pill = document.getElementById("demoStatePill");

  const btnMouseTrack = document.getElementById("btnMouseTrack");
  const btnAutoMode = document.getElementById("btnAutoMode");
  const btnTreat = document.getElementById("btnTreat");
  const btnPlay = document.getElementById("btnPlay");
  const btnSleep = document.getElementById("btnSleep");
  const btnStretch = document.getElementById("btnStretch");
  const btnJump = document.getElementById("btnJump");
  const sizeBtns = document.querySelectorAll(".size-btn");

  function resizeCanvas() {
    canvas.width = desktop.clientWidth;
    canvas.height = desktop.clientHeight;
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  const taskbarH = 38;
  const cat = {
    x: 420,
    y: canvas.height - taskbarH,
    vx: 0,
    vy: 0,
    facing: 1,
    scale: 0.60,
    state: "idle",
    stateTimer: 0,
    stateDuration: 2,
    animTimer: 0,
    animFrame: 0,
    mouseTrack: true,
    autoMode: false,
    deepSleep: false,
    wantSleep: false,
    hasTarget: false,
    targetX: 0,
    targetY: 0,
    targetGroundY: canvas.height - taskbarH,
    jumpPrep: false,
    jumpPrepTimer: 0,
    treat: null,
    bubble: "",
    bubbleTimer: 0,
    reaction: "",
    reactionTimer: 0,
    dragging: false,
    dragMoved: false,
    dragStartX: 0,
    dragStartY: 0,
    catStartX: 0,
    catStartY: 0
  };

  let cursor = { x: 420, y: canvas.height - taskbarH - 40, inside: false };

  function floorY() {
    return canvas.height - taskbarH;
  }

  function enterState(st, dur) {
    cat.state = st;
    cat.stateTimer = 0;
    cat.stateDuration = dur;
    cat.animTimer = 0;
    cat.animFrame = 0;
    if (st !== "jump") cat.jumpPrep = false;
    if (["idle", "sit", "sleep", "stretch", "play", "walkStop"].includes(st)) {
      cat.vx = 0;
      cat.vy = 0;
    }
  }

  function showBubble(txt, dur = 1.8) {
    cat.bubble = txt;
    cat.bubbleTimer = dur;
  }

  function showReaction(sym) {
    cat.reaction = sym;
    cat.reactionTimer = 1.2;
  }

  function triggerJump(vx, vy, landY) {
    cat.state = "jump";
    cat.stateTimer = 0;
    cat.stateDuration = 3;
    cat.animTimer = 0;
    cat.animFrame = 0;
    cat.jumpPrep = true;
    cat.jumpPrepTimer = 0.08;
    cat.vx = vx;
    cat.vy = vy;
    if (Math.abs(vx) > 5) cat.facing = vx > 0 ? 1 : -1;
    cat.targetGroundY = landY;
  }

  function updateUI() {
    btnMouseTrack.classList.toggle("active", cat.mouseTrack);
    btnMouseTrack.textContent = cat.mouseTrack ? "🖱️ Mouse Track: ON" : "🖱️ Mouse Track: OFF";
    btnAutoMode.classList.toggle("active", cat.autoMode);
    if (cat.state === "sleep") pill.textContent = "Sleeping on Taskbar 💤";
    else if (cat.mouseTrack) pill.textContent = "Mouse Track: ON";
    else if (cat.autoMode) pill.textContent = "Auto Mode: Roaming";
    else pill.textContent = "Calm Mode";
  }

  function wakeUp() {
    cat.deepSleep = false;
    cat.wantSleep = false;
    showReaction("!");
    showBubble("Purr~", 1.5);
    enterState("stretch", 1.2);
    updateUI();
  }

  function pickAutoAction() {
    const r = Math.random();
    const fy = floorY();
    if (r < 0.35) {
      cat.targetX = 60 + Math.random() * (canvas.width - 120);
      cat.targetY = Math.random() < 0.5 ? fy : 95 + Math.random() * (fy - 115);
      cat.hasTarget = true;
      enterState("walk", 5);
    } else if (r < 0.55) {
      cat.targetX = 60 + Math.random() * (canvas.width - 120);
      cat.targetY = fy;
      cat.hasTarget = true;
      enterState("run", 3.5);
    } else if (r < 0.72) {
      const dir = Math.random() < 0.5 ? 1 : -1;
      triggerJump(dir * (110 + Math.random() * 100), -390, fy);
    } else if (r < 0.88) {
      enterState("play", 3.6);
    } else {
      enterState("stretch", 1.2);
    }
  }

  // Control buttons
  btnMouseTrack.addEventListener("click", () => {
    cat.mouseTrack = !cat.mouseTrack;
    if (cat.mouseTrack) {
      cat.autoMode = false;
      if (cat.state === "sleep" || cat.deepSleep) wakeUp();
    }
    updateUI();
  });

  btnAutoMode.addEventListener("click", () => {
    cat.autoMode = !cat.autoMode;
    if (cat.autoMode) {
      cat.mouseTrack = false;
      if (cat.state === "sleep" || cat.deepSleep) wakeUp();
      else pickAutoAction();
    }
    updateUI();
  });

  btnTreat.addEventListener("click", () => {
    cat.deepSleep = false;
    cat.wantSleep = false;
    const tx = Math.max(60, Math.min(canvas.width - 60, cat.x + cat.facing * 130));
    const ty = cat.y;
    cat.treat = { x: tx, y: ty };
    cat.targetX = tx;
    cat.targetY = ty;
    cat.hasTarget = true;
    enterState("run", 4);
    showBubble("Ooh, fish! 🐟", 1.6);
    updateUI();
  });

  btnPlay.addEventListener("click", () => {
    cat.deepSleep = false;
    cat.wantSleep = false;
    cat.mouseTrack = false;
    enterState("play", 4.2);
    updateUI();
  });

  btnSleep.addEventListener("click", () => {
    cat.mouseTrack = false;
    cat.autoMode = false;
    cat.deepSleep = true;
    cat.wantSleep = true;
    const fy = floorY();
    if (Math.abs(cat.y - fy) > 10) {
      triggerJump(0, -140, fy);
    } else {
      cat.targetX = Math.max(60, Math.min(canvas.width - 60, cat.x + (Math.random() * 120 - 60)));
      cat.targetY = fy;
      cat.hasTarget = true;
      enterState("walk", 3);
    }
    updateUI();
  });

  btnStretch.addEventListener("click", () => {
    cat.deepSleep = false;
    cat.wantSleep = false;
    enterState("stretch", 1.25);
    updateUI();
  });

  btnJump.addEventListener("click", () => {
    cat.deepSleep = false;
    cat.wantSleep = false;
    triggerJump(cat.facing * 130, -390, cat.y);
    updateUI();
  });

  sizeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      sizeBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      cat.scale = parseFloat(btn.dataset.scale);
    });
  });

  // Mouse events on canvas
  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  canvas.addEventListener("mousemove", (e) => {
    const p = getPos(e);
    cursor.x = p.x;
    cursor.y = p.y;
    cursor.inside = true;
    if (cat.dragging) {
      const dx = p.x - cat.dragStartX;
      const dy = p.y - cat.dragStartY;
      if (!cat.dragMoved && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
        cat.dragMoved = true;
        cat.deepSleep = false;
        cat.wantSleep = false;
        enterState("dragged", 60);
      }
      if (cat.dragMoved) {
        cat.x = cat.catStartX + dx;
        cat.y = cat.catStartY + dy;
        if (dx > 2) cat.facing = 1;
        else if (dx < -2) cat.facing = -1;
      }
    }
  });

  canvas.addEventListener("mouseleave", () => { cursor.inside = false; });

  canvas.addEventListener("mousedown", (e) => {
    const p = getPos(e);
    if (Math.abs(p.x - cat.x) < 55 && p.y > cat.y - 110 && p.y < cat.y + 15) {
      cat.dragging = true;
      cat.dragMoved = false;
      cat.dragStartX = p.x;
      cat.dragStartY = p.y;
      cat.catStartX = cat.x;
      cat.catStartY = cat.y;
    }
  });

  window.addEventListener("mouseup", () => {
    if (!cat.dragging) return;
    cat.dragging = false;
    if (cat.dragMoved) {
      cat.y = Math.min(floorY(), Math.max(65, cat.y));
      cat.x = Math.min(canvas.width - 40, Math.max(40, cat.x));
      enterState("idle", 1.5);
      showReaction("♥");
    } else {
      if (cat.state === "sleep" || cat.deepSleep) {
        wakeUp();
      } else {
        showReaction("♥");
        showBubble("Purr~ ♥", 1.4);
        enterState("idle", 1.8);
        cat.animFrame = 11;
      }
    }
    updateUI();
  });

  // Main 60 FPS loop
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function step(dt) {
    cat.stateTimer += dt;
    cat.animTimer += dt;
    if (cat.reactionTimer > 0) cat.reactionTimer -= dt;
    if (cat.bubbleTimer > 0) cat.bubbleTimer -= dt;

    if (cat.state === "dragged" || cat.state === "sleep") {
      updateAnim();
      return;
    }

    const fy = floorY();

    if (cat.mouseTrack && cursor.inside && !cat.wantSleep && !cat.treat && cat.state !== "jump") {
      const dx = cursor.x - cat.x;
      const dy = cursor.y - (cat.y - 20 * cat.scale);
      const dist = Math.hypot(dx, dy);
      if (dist > 45) {
        cat.facing = dx >= 0 ? 1 : -1;
        if (dy < -75 && Math.abs(dx) < 180) {
          triggerJump(Math.max(-220, Math.min(220, dx * 1.3)), -410, Math.max(85, Math.min(fy, cursor.y + 24)));
          updateAnim();
          return;
        }
        const speed = dist > 140 ? 225 : 110;
        const desired = dist > 140 ? "run" : "walk";
        if (cat.state !== desired) enterState(desired, 4);
        cat.x += cat.facing * speed * dt;
        cat.y += Math.max(-80, Math.min(80, dy * 1.3)) * dt;
        cat.x = Math.max(40, Math.min(canvas.width - 40, cat.x));
        cat.y = Math.max(70, Math.min(fy, cat.y));
        updateAnim();
        return;
      } else if (cat.state === "run" || cat.state === "walk") {
        enterState("sit", 2);
      }
    }

    if (cat.state === "idle" || cat.state === "sit" || cat.state === "play") {
      if (cat.stateTimer >= cat.stateDuration) {
        if (cat.autoMode) pickAutoAction();
        else enterState(Math.random() < 0.7 ? "idle" : "sit", 2.5);
      }
    } else if (cat.state === "walkStop") {
      if (cat.stateTimer >= cat.stateDuration) {
        if (cat.wantSleep) {
          cat.wantSleep = false;
          enterState("sleep", 99999);
          updateUI();
        } else if (cat.autoMode) {
          pickAutoAction();
        } else {
          enterState("idle", 2);
        }
      }
    } else if (cat.state === "stretch") {
      if (cat.stateTimer >= cat.stateDuration) {
        if (cat.autoMode) pickAutoAction();
        else enterState("idle", 2);
      }
    } else if (cat.state === "walk" || cat.state === "run") {
      const speed = cat.state === "run" ? 215 : 100;
      if (cat.hasTarget) {
        const dx = cat.targetX - cat.x;
        const dy = cat.targetY - cat.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 14) {
          cat.hasTarget = false;
          cat.x = cat.targetX;
          cat.y = cat.targetY;
          if (cat.treat) {
            cat.treat = null;
            showReaction("♥");
            showBubble("Yum! ♥", 1.6);
            enterState("idle", 2);
            cat.animFrame = 11;
          } else if (cat.state === "walk") {
            enterState("walkStop", 0.28);
          } else {
            enterState("idle", 1.8);
          }
        } else {
          cat.facing = dx >= 0 ? 1 : -1;
          cat.x += (dx / dist) * speed * dt;
          cat.y += (dy / dist) * speed * dt;
        }
      }
    } else if (cat.state === "jump") {
      if (cat.jumpPrep) {
        cat.jumpPrepTimer -= dt;
        if (cat.jumpPrepTimer <= 0) cat.jumpPrep = false;
      } else {
        cat.vy += 900 * dt;
        cat.x += cat.vx * dt;
        cat.y += cat.vy * dt;
        if (cat.x < 40) { cat.x = 40; cat.vx = Math.abs(cat.vx) * 0.5; cat.facing = 1; }
        if (cat.x > canvas.width - 40) { cat.x = canvas.width - 40; cat.vx = -Math.abs(cat.vx) * 0.5; cat.facing = -1; }
        if (cat.vy > 0 && cat.y >= cat.targetGroundY) {
          cat.y = cat.targetGroundY;
          cat.vx = 0; cat.vy = 0;
          if (cat.wantSleep) {
            cat.wantSleep = false;
            enterState("sleep", 99999);
            updateUI();
          } else {
            enterState("idle", 1.5);
          }
        }
      }
    }

    updateAnim();
  }

  function updateAnim() {
    if (cat.state === "jump") {
      if (cat.jumpPrep) cat.animFrame = 0;
      else if (cat.vy < -130) cat.animFrame = 1;
      else if (cat.vy < 130) cat.animFrame = 2;
      else if (cat.y < cat.targetGroundY - 22) cat.animFrame = 3;
      else cat.animFrame = 4;
      return;
    }
    const durs = { idle: 0.22, sit: 0.24, walk: 0.11, walkStop: 0.14, run: 0.08, sleep: 0.28, play: 0.15, stretch: 0.24, dragged: 0.15 };
    const dur = durs[cat.state] || 0.15;
    if (cat.animTimer >= dur) {
      cat.animTimer -= dur;
      cat.animFrame++;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw fish treat if active
    if (cat.treat) {
      ctx.font = "22px Segoe UI Emoji, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🐟", cat.treat.x, cat.treat.y - 4);
    }

    let key = cat.state;
    let idx = 0;
    if (cat.state === "idle") idx = idleSeq[cat.animFrame % idleSeq.length];
    else if (cat.state === "walk") idx = cat.animFrame % 5;
    else if (cat.state === "walkStop") { key = "walk"; idx = 5 + Math.min(1, cat.animFrame); }
    else if (cat.state === "dragged") { key = "jump"; idx = 2; }
    else if (cat.state === "jump" || cat.state === "stretch") idx = Math.min(animDefs[key].count - 1, cat.animFrame);
    else idx = cat.animFrame % animDefs[key].count;

    const img = sprites[key][idx];
    if (img && img.complete && img.naturalWidth > 0) {
      const w = img.naturalWidth * cat.scale;
      const h = img.naturalHeight * cat.scale;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(cat.x, cat.y);
      ctx.scale(cat.facing, 1);
      ctx.drawImage(img, -w / 2, -h, w, h);
      ctx.restore();

      // Speech bubble
      if (cat.bubbleTimer > 0 && cat.bubble) {
        ctx.save();
        ctx.font = "bold 12px Segoe UI, sans-serif";
        const tw = ctx.measureText(cat.bubble).width;
        const bw = tw + 16;
        const bh = 24;
        const bx = Math.max(8, Math.min(canvas.width - bw - 8, cat.x - bw / 2));
        const by = Math.max(8, cat.y - h - bh - 10);
        ctx.fillStyle = "rgba(255, 250, 240, 0.96)";
        ctx.strokeStyle = "#46372d";
        ctx.lineWidth = 1.5;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx, by, bw, bh);
        ctx.fillStyle = "#372823";
        ctx.textAlign = "center";
        ctx.fillText(cat.bubble, bx + bw / 2, by + 16);
        ctx.restore();
      }

      // Reaction symbol
      if (cat.reactionTimer > 0 && cat.reaction) {
        ctx.save();
        const floatY = (1.2 - cat.reactionTimer) * 24;
        ctx.globalAlpha = Math.min(1, cat.reactionTimer / 0.4);
        ctx.font = "bold 18px Segoe UI Symbol, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = cat.reaction === "♥" ? "#ff5a78" : "#ffd246";
        ctx.fillText(cat.reaction, cat.x, cat.y - h - 10 - floatY);
        ctx.restore();
      }
    }
  }

  updateUI();
  requestAnimationFrame(loop);

  // Mobile Phone Interactive Preview
  const pCanvas = document.getElementById("phoneCanvas");
  if (pCanvas) {
    const pCtx = pCanvas.getContext("2d");
    const pBtnClimb = document.getElementById("pBtnClimb");
    const pBtnRoam = document.getElementById("pBtnRoam");
    const pBtnSleep = document.getElementById("pBtnSleep");

    const pCat = {
      x: 24,
      y: 300,
      facing: 1,
      mode: "climb", // climb, roam, sleep
      climbSide: -1,
      climbDir: -1,
      animTimer: 0,
      animFrame: 0,
      tx: 130,
      ty: 420,
      reaction: "",
      reactionTimer: 0
    };

    function setPhoneMode(m) {
      pCat.mode = m;
      pBtnClimb.classList.toggle("active", m === "climb");
      pBtnRoam.classList.toggle("active", m === "roam");
      pBtnSleep.classList.toggle("active", m === "sleep");
      if (m === "climb") {
        pCat.climbSide = pCat.x < 130 ? -1 : 1;
        pCat.x = pCat.climbSide < 0 ? 22 : 238;
      } else if (m === "sleep") {
        pCat.x = 130;
        pCat.y = 432;
      } else {
        pCat.tx = 55 + Math.random() * 150;
        pCat.ty = 425;
      }
    }

    pBtnClimb.addEventListener("click", () => setPhoneMode("climb"));
    pBtnRoam.addEventListener("click", () => setPhoneMode("roam"));
    pBtnSleep.addEventListener("click", () => setPhoneMode("sleep"));

    pCanvas.addEventListener("click", () => {
      pCat.reaction = "♥";
      pCat.reactionTimer = 1.1;
      if (pCat.mode === "sleep") setPhoneMode("roam");
    });

    let pLast = performance.now();
    function pLoop(ts) {
      const dt = Math.min(0.05, (ts - pLast) / 1000);
      pLast = ts;
      pCat.animTimer += dt;
      if (pCat.reactionTimer > 0) pCat.reactionTimer -= dt;

      if (pCat.mode === "climb") {
        pCat.y += pCat.climbDir * 68 * dt;
        pCat.x = pCat.climbSide < 0 ? 22 : 238;
        pCat.facing = pCat.climbSide < 0 ? 1 : -1;
        if (pCat.y < 140) { pCat.y = 140; pCat.climbDir = 1; }
        if (pCat.y > 410) {
          pCat.y = 410;
          pCat.climbDir = -1;
          pCat.climbSide *= -1;
        }
        if (pCat.animTimer >= 0.09) { pCat.animTimer = 0; pCat.animFrame++; }
      } else if (pCat.mode === "roam") {
        const dx = pCat.tx - pCat.x;
        const dy = pCat.ty - pCat.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 10) {
          pCat.tx = 50 + Math.random() * 160;
          pCat.ty = Math.random() < 0.6 ? 430 : 220 + Math.random() * 180;
        } else {
          pCat.facing = dx >= 0 ? 1 : -1;
          pCat.x += (dx / dist) * 75 * dt;
          pCat.y += (dy / dist) * 75 * dt;
        }
        if (pCat.animTimer >= 0.11) { pCat.animTimer = 0; pCat.animFrame++; }
      } else {
        if (pCat.animTimer >= 0.28) { pCat.animTimer = 0; pCat.animFrame++; }
      }

      pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
      const key = pCat.mode === "climb" ? "run" : (pCat.mode === "sleep" ? "sleep" : "walk");
      const maxF = pCat.mode === "roam" ? 5 : animDefs[key].count;
      const img = sprites[key][pCat.animFrame % maxF];
      if (img && img.complete && img.naturalWidth > 0) {
        const sc = 0.55;
        const w = img.naturalWidth * sc;
        const h = img.naturalHeight * sc;
        pCtx.save();
        pCtx.imageSmoothingEnabled = false;
        pCtx.translate(pCat.x, pCat.y);
        if (pCat.mode === "climb") {
          pCtx.rotate(pCat.climbSide < 0 ? -Math.PI / 2 : Math.PI / 2);
        } else {
          pCtx.scale(pCat.facing, 1);
        }
        pCtx.drawImage(img, -w / 2, -h / 2, w, h);
        pCtx.restore();
      }

      if (pCat.reactionTimer > 0) {
        pCtx.save();
        pCtx.font = "bold 16px Segoe UI Symbol, sans-serif";
        pCtx.textAlign = "center";
        pCtx.fillStyle = "#ff5a78";
        pCtx.fillText(pCat.reaction, pCat.x, pCat.y - 34);
        pCtx.restore();
      }
      requestAnimationFrame(pLoop);
    }
    requestAnimationFrame(pLoop);
  }
})();
