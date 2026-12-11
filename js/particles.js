/**
 * Canvas Engine:
 * - bgCanvas: Starfield, shooting stars, themed floating mood particles, and finale fireworks.
 * - fxCanvas: Pixel-sampled photo-assembly engine with 5 distinct shapes & choreographies
 *   (diamonds, hearts, stars, petals, butterflies).
 */
window.ParticleEngine = (() => {
  const bgCanvas = document.getElementById("bg-canvas");
  const fxCanvas = document.getElementById("fx-canvas");
  const bgCtx = bgCanvas.getContext("2d");
  const fxCtx = fxCanvas.getContext("2d");

  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);

  let bgStars = [];
  let shootingStars = [];
  let ambientItems = [];
  let fireworks = [];
  let fireworksEnabled = false;
  let currentTheme = "intro";

  // Photo assembly state
  let photoParticles = [];
  let assemblyState = "idle"; // 'idle' | 'assembling' | 'holding' | 'fading'
  let assemblyEffect = "diamonds";
  let assemblyElapsed = 0;
  let assemblyDuration = 3200;
  let fxAlpha = 1;
  let onAssembledCb = null;
  let isPaused = false;
  let lastTs = performance.now();

  const THEME_PALETTES = {
    diamonds: ["#b9ecff", "#ffffff", "#ffe6a7", "#7bdff2", "#ffd6e0"],
    hearts: ["#ff5c8a", "#ff8fab", "#ffb3c6", "#ffd166", "#ffe5ec"],
    stars: ["#ffd37a", "#fff3b0", "#ffffff", "#a9def9", "#fbc3bc"],
    petals: ["#ff758f", "#ff8fa3", "#ffb3c1", "#ffd6e0", "#ffe5b4"],
    butterflies: ["#ffd166", "#ff9ebb", "#a0e7e5", "#fbc4ab", "#fff1c1"]
  };

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);

    [bgCanvas, fxCanvas].forEach((c) => {
      c.width = Math.floor(W * DPR);
      c.height = Math.floor(H * DPR);
      c.style.width = `${W}px`;
      c.style.height = `${H}px`;
    });

    bgCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    fxCtx.setTransform(DPR, 0, 0, DPR, 0, 0);

    initBgStars();
    initAmbient(currentTheme);
  }

  function initBgStars() {
    const count = Math.min(170, Math.floor((W * H) / 7500));
    bgStars = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 0.6 + Math.random() * 1.7,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.03,
      hue: Math.random() > 0.75 ? "255, 220, 155" : "225, 235, 255"
    }));
  }

  function initAmbient(theme) {
    currentTheme = theme;
    const count = Math.min(34, Math.max(18, Math.floor(W / 32)));
    const pal = THEME_PALETTES[theme] || THEME_PALETTES.stars;

    ambientItems = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.55,
      vy: theme === "hearts" ? -(0.35 + Math.random() * 0.65) : 0.25 + Math.random() * 0.55,
      size: 4 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.03,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.22 + Math.random() * 0.45,
      color: pal[Math.floor(Math.random() * pal.length)]
    }));
  }

  function spawnShootingStar() {
    if (shootingStars.length > 2) return;
    shootingStars.push({
      x: Math.random() * W * 0.8,
      y: Math.random() * H * 0.35,
      vx: 7 + Math.random() * 5,
      vy: 3 + Math.random() * 3,
      len: 75 + Math.random() * 65,
      life: 1
    });
  }

  function spawnFirework() {
    const cx = W * (0.15 + Math.random() * 0.7);
    const cy = H * (0.14 + Math.random() * 0.38);
    const colors = ["#ffd37a", "#ff8fab", "#9bf6ff", "#caffbf", "#ffd6a5", "#ffffff"];
    const baseColor = colors[Math.floor(Math.random() * colors.length)];
    const count = 36 + Math.floor(Math.random() * 20);
    const sparks = [];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.12;
      const spd = 1.4 + Math.random() * 3.4;
      sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        alpha: 1,
        decay: 0.012 + Math.random() * 0.012,
        color: Math.random() > 0.25 ? baseColor : "#ffffff",
        size: 1.5 + Math.random() * 2
      });
    }
    fireworks.push(sparks);
  }

  // ----- Shape Renderers -----
  function drawDiamond(ctx, x, y, size, rot, color, alpha, highlight) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;

    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.78, 0);
    ctx.lineTo(0, size);
    ctx.lineTo(-size * 0.78, 0);
    ctx.closePath();
    ctx.fill();

    if (highlight) {
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 0.7;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-size * 0.35, -size * 0.2);
      ctx.lineTo(size * 0.2, -size * 0.45);
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHeart(ctx, x, y, size, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot * 0.35);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;

    const s = size * 0.65;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.8);
    ctx.bezierCurveTo(-s * 1.4, -s * 0.1, -s * 0.85, -s * 1.35, 0, -s * 0.45);
    ctx.bezierCurveTo(s * 0.85, -s * 1.35, s * 1.4, -s * 0.1, 0, s * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawStar(ctx, x, y, size, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;

    // 4-point glowing starlight
    ctx.beginPath();
    const outer = size * 1.15;
    const inner = size * 0.32;
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPetal(ctx, x, y, size, rot, color, alpha, flutter) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(1, 0.55 + 0.45 * Math.cos(flutter));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;

    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size * 0.9, -size * 0.4, size * 0.8, size * 0.7, 0, size * 0.95);
    ctx.bezierCurveTo(-size * 0.8, size * 0.7, -size * 0.9, -size * 0.4, 0, -size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawButterfly(ctx, x, y, size, rot, color, alpha, wingPhase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot * 0.5);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;

    const flap = 0.28 + 0.72 * Math.abs(Math.sin(wingPhase));
    const w = size * 1.05 * flap;
    const h = size * 0.95;

    // Left wing
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-w * 1.2, -h * 1.1, -w * 1.4, h * 0.2, 0, h * 0.35);
    ctx.bezierCurveTo(-w * 0.9, h * 0.95, -w * 0.2, h * 1.05, 0, h * 0.4);
    ctx.fill();

    // Right wing
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(w * 1.2, -h * 1.1, w * 1.4, h * 0.2, 0, h * 0.35);
    ctx.bezierCurveTo(w * 0.9, h * 0.95, w * 0.2, h * 1.05, 0, h * 0.4);
    ctx.fill();

    ctx.restore();
  }

  function drawShape(ctx, shape, x, y, size, rot, color, alpha, extra, crisp) {
    switch (shape) {
      case "diamonds":
        drawDiamond(ctx, x, y, size, rot, color, alpha, crisp);
        break;
      case "hearts":
        drawHeart(ctx, x, y, size, rot, color, alpha);
        break;
      case "stars":
        drawStar(ctx, x, y, size, rot, color, alpha);
        break;
      case "petals":
        drawPetal(ctx, x, y, size, rot, color, alpha, extra);
        break;
      case "butterflies":
        drawButterfly(ctx, x, y, size, rot, color, alpha, extra);
        break;
      default:
        drawStar(ctx, x, y, size, rot, color, alpha);
    }
  }

  // ----- Photo Pixel Sampling & Assembly -----
  function samplePhotoPixels(img, rect, effect) {
    const rw = Math.max(120, Math.round(rect.width));
    const rh = Math.max(120, Math.round(rect.height));

    const off = document.createElement("canvas");
    off.width = rw;
    off.height = rh;
    const octx = off.getContext("2d");

    // Draw cover-fitted image inside target box
    const iw = img.naturalWidth || rw;
    const ih = img.naturalHeight || rh;
    const scale = Math.max(rw / iw, rh / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (rw - dw) / 2;
    const dy = (rh - dh) / 2;

    // Clip to rounded rectangle matching #photo-frame
    const radius = 18;
    octx.beginPath();
    octx.moveTo(radius, 0);
    octx.lineTo(rw - radius, 0);
    octx.quadraticCurveTo(rw, 0, rw, radius);
    octx.lineTo(rw, rh - radius);
    octx.quadraticCurveTo(rw, rh, rw - radius, rh);
    octx.lineTo(radius, rh);
    octx.quadraticCurveTo(0, rh, 0, rh - radius);
    octx.lineTo(0, radius);
    octx.quadraticCurveTo(0, 0, radius, 0);
    octx.closePath();
    octx.clip();
    octx.drawImage(img, dx, dy, dw, dh);

    // Choose sampling step so total particles stay silky-smooth (~1800 to ~3000)
    const targetCount = W < 520 ? 1850 : 2850;
    const step = Math.max(4, Math.round(Math.sqrt((rw * rh) / targetCount)));
    const pal = THEME_PALETTES[effect] || THEME_PALETTES.diamonds;

    let imgData = null;
    try {
      imgData = octx.getImageData(0, 0, rw, rh).data;
    } catch (_) {
      // Fallback if opened over file:// where browser blocks getImageData
      imgData = null;
    }

    const particles = [];
    const cx = rect.left + rw / 2;
    const cy = rect.top + rh / 2;

    for (let y = Math.floor(step / 2); y < rh; y += step) {
      for (let x = Math.floor(step / 2); x < rw; x += step) {
        let r, g, b, a = 255;
        if (imgData) {
          const idx = (y * rw + x) * 4;
          r = imgData[idx];
          g = imgData[idx + 1];
          b = imgData[idx + 2];
          a = imgData[idx + 3];
          if (a < 40) continue;
        }

        const tx = rect.left + x;
        const ty = rect.top + y;
        const color = imgData
          ? `rgb(${r},${g},${b})`
          : pal[(x + y) % pal.length];

        const angle = Math.atan2(ty - cy, tx - cx);
        const dist = Math.hypot(tx - cx, ty - cy);

        // Distinct starting coordinates & curve behavior per effect
        let sx, sy, ctrlX, ctrlY, delay;
        if (effect === "diamonds") {
          // Explode out from center & spiral back cleanly into crystal facets
          const ringAngle = angle + (Math.random() - 0.5) * 1.4;
          const ringR = Math.max(W, H) * (0.45 + Math.random() * 0.35);
          sx = cx + Math.cos(ringAngle) * ringR;
          sy = cy + Math.sin(ringAngle) * ringR;
          ctrlX = cx + Math.cos(angle + 1.2) * dist * 1.6;
          ctrlY = cy + Math.sin(angle + 1.2) * dist * 1.6;
          delay = (dist / Math.max(rw, rh)) * 0.35 + Math.random() * 0.1;
        } else if (effect === "hearts") {
          // Rise from bottom corners in romantic double-helix streams
          const side = x < rw / 2 ? -1 : 1;
          sx = cx + side * W * (0.15 + Math.random() * 0.38);
          sy = H + 40 + Math.random() * 140;
          ctrlX = cx - side * W * 0.28 + (Math.random() - 0.5) * 90;
          ctrlY = cy - rh * 0.25;
          delay = ((rh - y) / rh) * 0.35 + Math.random() * 0.1;
        } else if (effect === "stars") {
          // Meteor shower from top sky swirling into constellation
          sx = Math.random() * W * 1.15 - W * 0.08;
          sy = -40 - Math.random() * H * 0.35;
          ctrlX = tx + (Math.random() - 0.5) * 260;
          ctrlY = cy + (Math.random() - 0.5) * 180;
          delay = (y / rh) * 0.32 + Math.random() * 0.12;
        } else if (effect === "petals") {
          // Gentle breeze sweeping from top-left across the frame
          sx = -60 - Math.random() * W * 0.35;
          sy = Math.random() * H * 0.9;
          ctrlX = cx + (Math.random() - 0.5) * 220;
          ctrlY = ty - 90 - Math.random() * 110;
          delay = (x / rw) * 0.36 + Math.random() * 0.1;
        } else {
          // Butterflies fluttering in from all edges
          const edge = Math.floor(Math.random() * 4);
          if (edge === 0) { sx = -40; sy = Math.random() * H; }
          else if (edge === 1) { sx = W + 40; sy = Math.random() * H; }
          else if (edge === 2) { sx = Math.random() * W; sy = -40; }
          else { sx = Math.random() * W; sy = H + 40; }
          ctrlX = cx + (Math.random() - 0.5) * W * 0.55;
          ctrlY = cy + (Math.random() - 0.5) * H * 0.55;
          delay = Math.random() * 0.38;
        }

        particles.push({
          sx, sy,
          ctrlX, ctrlY,
          tx, ty,
          color,
          accent: pal[Math.floor(Math.random() * pal.length)],
          size: step * (effect === "butterflies" ? 0.72 : 0.68),
          rot: (Math.random() - 0.5) * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 4.5,
          phase: Math.random() * Math.PI * 2,
          delay
        });
      }
    }

    return particles;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function startPhotoAssembly(img, rect, effect, onComplete) {
    assemblyEffect = effect;
    initAmbient(effect);
    photoParticles = samplePhotoPixels(img, rect, effect);
    assemblyElapsed = 0;
    assemblyDuration = 3200;
    fxAlpha = 1;
    assemblyState = "assembling";
    onAssembledCb = onComplete || null;
  }

  function fadeOutAssembly() {
    if (assemblyState === "assembling" || assemblyState === "holding") {
      assemblyState = "fading";
    }
  }

  function clearAssembly() {
    photoParticles = [];
    assemblyState = "idle";
    fxCtx.clearRect(0, 0, W, H);
  }

  function setTheme(theme, enableFireworks = false) {
    fireworksEnabled = enableFireworks;
    initAmbient(theme);
  }

  function setPaused(paused) {
    isPaused = paused;
  }

  // ----- Main Render Loop -----
  function tick(now) {
    const dt = Math.min(50, now - lastTs);
    lastTs = now;

    if (!isPaused) {
      updateAndDrawBg(dt, now);
      updateAndDrawFx(dt, now);
    }

    requestAnimationFrame(tick);
  }

  function updateAndDrawBg(dt, now) {
    bgCtx.clearRect(0, 0, W, H);

    // 1. Twinkling stars
    for (let i = 0; i < bgStars.length; i++) {
      const s = bgStars[i];
      s.phase += s.speed;
      const a = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase));
      bgCtx.fillStyle = `rgba(${s.hue}, ${a})`;
      bgCtx.beginPath();
      bgCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      bgCtx.fill();
    }

    // 2. Occasional shooting star
    if (Math.random() < 0.008) spawnShootingStar();
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const st = shootingStars[i];
      st.x += st.vx;
      st.y += st.vy;
      st.life -= 0.02;

      const grad = bgCtx.createLinearGradient(st.x, st.y, st.x - st.vx * 8, st.y - st.vy * 8);
      grad.addColorStop(0, `rgba(255, 240, 200, ${st.life})`);
      grad.addColorStop(1, "rgba(255, 240, 200, 0)");
      bgCtx.strokeStyle = grad;
      bgCtx.lineWidth = 1.6;
      bgCtx.beginPath();
      bgCtx.moveTo(st.x, st.y);
      bgCtx.lineTo(st.x - st.vx * 8, st.y - st.vy * 8);
      bgCtx.stroke();

      if (st.life <= 0 || st.x > W + 100 || st.y > H + 100) {
        shootingStars.splice(i, 1);
      }
    }

    // 3. Ambient floating themed particles (diamonds / hearts / stars / petals / butterflies)
    const shape = THEME_PALETTES[currentTheme] ? currentTheme : "stars";
    for (let i = 0; i < ambientItems.length; i++) {
      const p = ambientItems[i];
      p.phase += 0.04;
      p.x += p.vx + Math.sin(p.phase) * 0.28;
      p.y += p.vy;
      p.rot += p.rotSpeed;

      if (p.y < -30) { p.y = H + 25; p.x = Math.random() * W; }
      if (p.y > H + 30) { p.y = -25; p.x = Math.random() * W; }
      if (p.x < -30) p.x = W + 25;
      if (p.x > W + 30) p.x = -25;

      drawShape(bgCtx, shape, p.x, p.y, p.size, p.rot, p.color, p.alpha, p.phase * 2, false);
    }

    // 4. Fireworks on Intro / Finale
    if (fireworksEnabled && Math.random() < 0.032) {
      spawnFirework();
    }
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const burst = fireworks[i];
      for (let j = burst.length - 1; j >= 0; j--) {
        const sp = burst[j];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.025; // gravity
        sp.vx *= 0.985;
        sp.alpha -= sp.decay;

        if (sp.alpha <= 0) {
          burst.splice(j, 1);
          continue;
        }
        bgCtx.globalAlpha = sp.alpha;
        bgCtx.fillStyle = sp.color;
        bgCtx.beginPath();
        bgCtx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        bgCtx.fill();
      }
      bgCtx.globalAlpha = 1;
      if (burst.length === 0) fireworks.splice(i, 1);
    }
  }

  function updateAndDrawFx(dt, now) {
    if (assemblyState === "idle") return;

    fxCtx.clearRect(0, 0, W, H);

    if (assemblyState === "assembling") {
      assemblyElapsed += dt;
      if (assemblyElapsed >= assemblyDuration) {
        assemblyElapsed = assemblyDuration;
        assemblyState = "holding";
        if (onAssembledCb) {
          const cb = onAssembledCb;
          onAssembledCb = null;
          cb();
        }
      }
    } else if (assemblyState === "fading") {
      fxAlpha = Math.max(0, fxAlpha - dt / 1100);
      if (fxAlpha <= 0) {
        clearAssembly();
        return;
      }
    }

    const globalProgress = assemblyElapsed / assemblyDuration;
    const tSec = now * 0.001;

    for (let i = 0; i < photoParticles.length; i++) {
      const p = photoParticles[i];
      const localRaw = (globalProgress - p.delay) / (1 - p.delay);
      const localT = Math.max(0, Math.min(1, localRaw));
      const e = easeInOutCubic(localT);

      // Quadratic bezier interpolation: S -> Ctrl -> Target
      const inv = 1 - e;
      const x = inv * inv * p.sx + 2 * inv * e * p.ctrlX + e * e * p.tx;
      const y = inv * inv * p.sy + 2 * inv * e * p.ctrlY + e * e * p.ty;

      // Blend from themed accent color into real photo pixel color as particles arrive
      const useRealColor = e > 0.55;
      const col = useRealColor ? p.color : p.accent;
      const rot = p.rot * (1 - e);
      const size = p.size * (1.45 - 0.45 * e);
      const alpha = (0.3 + 0.7 * Math.min(1, localT * 1.8)) * fxAlpha;

      drawShape(
        fxCtx,
        assemblyEffect,
        x,
        y,
        size,
        rot,
        col,
        alpha,
        tSec * 9 + p.phase,
        e > 0.9
      );
    }
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(tick);

  return {
    startPhotoAssembly,
    fadeOutAssembly,
    clearAssembly,
    setTheme,
    setPaused
  };
})();
