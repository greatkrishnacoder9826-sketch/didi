/**
 * Main Scene Orchestrator:
 * Curtain -> Screen 1 (Intro Greeting) -> Screens 2-6 (5 Photo Particle Morphs) -> Screen 7 (Finale Collage)
 */
(() => {
  const cfg = window.BIRTHDAY_CONFIG;

  const startCurtain = document.getElementById("start-curtain");
  const introScreen = document.getElementById("intro-screen");
  const introTitle = document.getElementById("intro-title");
  const introSubtitle = document.getElementById("intro-subtitle");
  const introPoem = document.getElementById("intro-poem");

  const photoStage = document.getElementById("photo-stage");
  const scenePill = document.getElementById("scene-pill");
  const photoFrame = document.getElementById("photo-frame");
  const stagePhoto = document.getElementById("stage-photo");
  const captionBox = document.getElementById("caption-box");
  const captionTitle = document.getElementById("caption-title");
  const captionText = document.getElementById("caption-text");

  const finaleScreen = document.getElementById("finale-screen");
  const finaleTitle = document.getElementById("finale-title");
  const collageGrid = document.getElementById("collage-grid");
  const finaleMessage = document.getElementById("finale-message");
  const finaleSign = document.getElementById("finale-sign");

  const controls = document.getElementById("controls");
  const muteBtn = document.getElementById("mute-btn");
  const muteIcon = document.getElementById("mute-icon");
  const prevBtn = document.getElementById("prev-btn");
  const pauseBtn = document.getElementById("pause-btn");
  const nextBtn = document.getElementById("next-btn");
  const replayBtn = document.getElementById("replay-btn");
  const progressDots = document.getElementById("progress-dots");

  // Total scenes: 0 = Intro, 1..5 = 5 Photos, 6 = Finale
  const TOTAL_SCENES = cfg.slides.length + 2;
  let currentScene = -1;
  let started = false;
  let paused = false;
  let sceneTimers = [];
  let loadedImages = [];

  // ----- Helpers -----
  function clearTimers() {
    sceneTimers.forEach((id) => clearTimeout(id));
    sceneTimers = [];
  }

  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    sceneTimers.push(id);
    return id;
  }

  function splitGraphemes(text) {
    if (typeof Intl !== "undefined" && Intl.Segmenter) {
      const seg = new Intl.Segmenter("hi", { granularity: "grapheme" });
      return Array.from(seg.segment(text), (s) => s.segment);
    }
    return Array.from(text);
  }

  function buildCharSpans(el, text) {
    el.innerHTML = "";
    el.classList.add("char-reveal");
    el.classList.remove("on");

    // Preserve words so text wraps cleanly on mobile without splitting mid-word
    const words = text.split(" ");
    let charIdx = 0;

    words.forEach((word, wIdx) => {
      const wordWrap = document.createElement("span");
      wordWrap.style.display = "inline-block";
      wordWrap.style.whiteSpace = "nowrap";
      wordWrap.style.opacity = "1";
      wordWrap.style.filter = "none";
      wordWrap.style.transform = "none";

      for (const ch of splitGraphemes(word)) {
        const s = document.createElement("span");
        s.textContent = ch;
        s.style.transitionDelay = `${charIdx * 42}ms`;
        wordWrap.appendChild(s);
        charIdx++;
      }

      el.appendChild(wordWrap);
      if (wIdx < words.length - 1) {
        el.appendChild(document.createTextNode(" "));
      }
    });
  }

  function preloadImages() {
    loadedImages = cfg.slides.map((slide) => {
      const img = new Image();
      img.src = slide.photo;
      return img;
    });
  }

  function computeTargetRect(img) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const aspect = (img && img.naturalWidth && img.naturalHeight)
      ? img.naturalWidth / img.naturalHeight
      : 0.78;

    const maxW = Math.min(vw * 0.84, 400);
    const maxH = Math.min(vh * 0.56, 480);

    let width = maxW;
    let height = width / aspect;

    if (height > maxH) {
      height = maxH;
      width = height * aspect;
    }

    const topReserve = Math.max(62, vh * 0.09);
    const bottomReserve = Math.max(145, vh * 0.22);
    const availableH = vh - topReserve - bottomReserve;
    const top = Math.max(topReserve, topReserve + (availableH - height) / 2);
    const left = (vw - width) / 2;

    return { left, top, width, height };
  }

  function applyPhotoRect(rect) {
    photoFrame.style.left = `${rect.left}px`;
    photoFrame.style.top = `${rect.top}px`;
    photoFrame.style.width = `${rect.width}px`;
    photoFrame.style.height = `${rect.height}px`;
  }

  function buildProgressDots() {
    progressDots.innerHTML = "";
    for (let i = 0; i < TOTAL_SCENES; i++) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "dot";
      dot.ariaLabel = `Go to screen ${i + 1}`;
      dot.addEventListener("click", () => goToScene(i));
      progressDots.appendChild(dot);
    }
  }

  function updateProgressDots(idx) {
    const dots = progressDots.querySelectorAll(".dot");
    dots.forEach((d, i) => d.classList.toggle("active", i === idx));
  }

  function buildCollage() {
    collageGrid.innerHTML = "";
    const tilts = [-6, 4, -3, 5, -5];
    cfg.slides.forEach((slide, idx) => {
      const card = document.createElement("div");
      card.className = "collage-card";
      card.style.setProperty("--tilt", `${tilts[idx % tilts.length]}deg`);
      card.title = `${slide.title} (Tap to replay)`;

      const img = document.createElement("img");
      img.src = slide.photo;
      img.alt = slide.title;

      card.appendChild(img);
      card.addEventListener("click", () => goToScene(idx + 1));
      collageGrid.appendChild(card);
    });
  }

  function hideAllScreens() {
    introScreen.classList.remove("active");
    photoStage.classList.remove("active");
    finaleScreen.classList.remove("active");

    photoFrame.classList.remove("show");
    scenePill.classList.remove("show");
    captionBox.classList.remove("show");
    introPoem.classList.remove("visible");

    collageGrid.querySelectorAll(".collage-card").forEach((c) => c.classList.remove("show"));
    window.ParticleEngine.clearAssembly();
  }

  // ----- Scene Runners -----
  function showIntro() {
    window.ParticleEngine.setTheme("stars", true);
    introScreen.classList.add("active");

    buildCharSpans(introTitle, cfg.introTitle);
    buildCharSpans(introSubtitle, cfg.introSubtitle);
    introPoem.textContent = cfg.introPoem;

    later(() => introTitle.classList.add("on"), 120);
    later(() => introSubtitle.classList.add("on"), 850);
    later(() => introPoem.classList.add("visible"), 1900);

    if (!paused) {
      later(() => goToScene(1), 6200);
    }
  }

  function showPhotoSlide(slideIdx) {
    const slide = cfg.slides[slideIdx];
    const img = loadedImages[slideIdx];

    photoStage.classList.add("active");
    scenePill.textContent = slide.badge;
    captionTitle.textContent = slide.title;
    captionText.textContent = slide.caption;
    stagePhoto.src = slide.photo;

    later(() => scenePill.classList.add("show"), 120);

    const launchAssembly = () => {
      const rect = computeTargetRect(img);
      applyPhotoRect(rect);

      window.ParticleEngine.startPhotoAssembly(img, rect, slide.effect, () => {
        // Particles have converged into Didi's photo! Hold briefly, then reveal crisp frame.
        later(() => {
          photoFrame.classList.add("show");
          captionBox.classList.add("show");
          window.ParticleEngine.fadeOutAssembly();
        }, 420);
      });
    };

    if (img.complete && img.naturalWidth > 0) {
      launchAssembly();
    } else {
      img.addEventListener("load", launchAssembly, { once: true });
      img.addEventListener("error", () => {
        // Even if image fails, show frame & caption cleanly
        applyPhotoRect(computeTargetRect(null));
        photoFrame.classList.add("show");
        captionBox.classList.add("show");
      }, { once: true });
    }

    if (!paused) {
      later(() => goToScene(currentScene + 1), slide.durationMs || 9500);
    }
  }

  function showFinale() {
    window.ParticleEngine.setTheme("hearts", true);
    finaleScreen.classList.add("active");

    buildCharSpans(finaleTitle, cfg.finaleTitle);
    finaleMessage.textContent = cfg.finaleMessage;
    finaleSign.textContent = cfg.finaleSign;

    later(() => finaleTitle.classList.add("on"), 150);

    const cards = collageGrid.querySelectorAll(".collage-card");
    cards.forEach((card, i) => {
      later(() => card.classList.add("show"), 600 + i * 220);
    });

    later(() => finaleMessage.classList.add("visible"), 1850);
  }

  function goToScene(idx) {
    const bounded = Math.max(0, Math.min(TOTAL_SCENES - 1, idx));
    clearTimers();
    hideAllScreens();

    currentScene = bounded;
    updateProgressDots(currentScene);

    if (currentScene === 0) {
      showIntro();
    } else if (currentScene <= cfg.slides.length) {
      showPhotoSlide(currentScene - 1);
    } else {
      showFinale();
    }
  }

  function startExperience() {
    if (started) return;
    started = true;

    startCurtain.classList.add("hide");
    controls.classList.add("show");
    window.BirthdayMusic.start(cfg.customAudio);

    later(() => goToScene(0), 450);
  }

  function togglePause() {
    paused = !paused;
    pauseBtn.textContent = paused ? "▶" : "❚❚";
    window.ParticleEngine.setPaused(paused);
    window.BirthdayMusic.setPaused(paused);

    if (!paused) {
      // Schedule auto-advance from current scene if not on Finale
      clearTimers();
      if (currentScene === 0) {
        later(() => goToScene(1), 4000);
      } else if (currentScene > 0 && currentScene <= cfg.slides.length) {
        later(() => goToScene(currentScene + 1), 4500);
      }
    } else {
      clearTimers();
    }
  }

  // ----- Event Listeners -----
  startCurtain.addEventListener("click", startExperience);
  startCurtain.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") startExperience();
  });

  muteBtn.addEventListener("click", () => {
    const isMuted = window.BirthdayMusic.toggleMute();
    muteIcon.textContent = isMuted ? "🔇" : "🔊";
  });

  prevBtn.addEventListener("click", () => {
    if (paused) togglePause();
    goToScene(currentScene - 1);
  });

  nextBtn.addEventListener("click", () => {
    if (paused) togglePause();
    goToScene(currentScene + 1);
  });

  pauseBtn.addEventListener("click", togglePause);

  replayBtn.addEventListener("click", () => {
    if (paused) togglePause();
    goToScene(0);
  });

  window.addEventListener("keydown", (e) => {
    if (!started) return;
    if (e.key === "ArrowRight") nextBtn.click();
    else if (e.key === "ArrowLeft") prevBtn.click();
    else if (e.key === " ") {
      e.preventDefault();
      togglePause();
    }
  });

  // Mobile swipe navigation
  let touchStartX = 0;
  window.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });

  window.addEventListener("touchend", (e) => {
    if (!started) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 55) {
      if (dx < 0 && currentScene < TOTAL_SCENES - 1) nextBtn.click();
      else if (dx > 0 && currentScene > 0) prevBtn.click();
    }
  }, { passive: true });

  window.addEventListener("resize", () => {
    if (currentScene > 0 && currentScene <= cfg.slides.length) {
      const img = loadedImages[currentScene - 1];
      applyPhotoRect(computeTargetRect(img));
    }
  });

  // Init
  preloadImages();
  buildProgressDots();
  buildCollage();
})();
