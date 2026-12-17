(() => {
  "use strict";

  const isShortsPage = () => location.pathname.startsWith("/shorts/");

  let activeVideo = null;
  let lastSrc = "";
  let rafId = 0;
  let nearEnd = false;
  let stopped = false;
  let stoppedSrc = "";
  let lastTime = 0;
  let lastUserAction = 0;

  function isVisible(video) {
    const r = video.getBoundingClientRect();
    return (
      r.width > 50 &&
      r.height > 50 &&
      r.bottom > 0 &&
      r.right > 0 &&
      r.top < innerHeight &&
      r.left < innerWidth
    );
  }

  // Auf einer Shorts-Seite gibt es oft mehrere <video>-Elemente. Das erste im
  // DOM ist häufig der versteckte normale Player. Deshalb gezielt den
  // sichtbaren Shorts-Player suchen.
  function findActiveVideo() {
    if (!isShortsPage()) return null;

    const shortVideo = document.querySelector("#shorts-player video");
    if (shortVideo && isVisible(shortVideo)) return shortVideo;

    let best = null;
    let bestScore = -1;
    for (const video of document.querySelectorAll("video")) {
      if (!isVisible(video)) continue;
      const r = video.getBoundingClientRect();
      const w = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
      const h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      if (w <= 0 || h <= 0) continue;
      // Sichtbare Fläche, laufende Videos deutlich bevorzugen.
      const score = w * h + (video.paused ? 0 : 1e9);
      if (score > bestScore) {
        bestScore = score;
        best = video;
      }
    }
    return best;
  }

  function resetForSource(video) {
    nearEnd = false;
    stopped = false;
    stoppedSrc = "";
    lastTime = video.currentTime || 0;
  }

  function ensureTick() {
    if (
      !rafId &&
      isShortsPage() &&
      activeVideo &&
      !activeVideo.paused &&
      !activeVideo.ended
    ) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function stopAtEnd(video) {
    nearEnd = false;
    stopped = true;
    stoppedSrc = video.currentSrc;
    try {
      video.pause();
    } catch (_) {}
    try {
      video.loop = false;
    } catch (_) {}
  }

  // Falls YouTube den nativen Loop doch noch aktiviert, bevor das Video das
  // Ende erreicht, bleibt das Video nach dem Sprung an den Anfang stehen.
  // Das Zurückspringen ans Ende erfolgt leicht verzögert, damit der
  // YouTube-Player das nicht als Fortsetzen interpretiert.
  function handleWrap(video) {
    stopAtEnd(video);
    const src = stoppedSrc;
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;

    setTimeout(() => {
      if (
        stopped &&
        activeVideo === video &&
        video.currentSrc === src &&
        video.paused
      ) {
        try {
          video.currentTime = Math.max(0, duration - 0.02);
        } catch (_) {}
      }
    }, 300);
  }

  function tick() {
    rafId = 0;
    const video = activeVideo;
    if (!isShortsPage() || !video || video.paused || video.ended) return;

    const duration = video.duration;
    const time = video.currentTime;

    if (Number.isFinite(duration) && duration > 0) {
      // Bei höherer Wiedergabegeschwindigkeit etwas früher beginnen.
      const margin = Math.max(0.3, (video.playbackRate || 1) * 0.2);

      if (time >= duration - margin) {
        // YouTube setzt `loop` selbst immer wieder auf true. Im letzten
        // Abschnitt jeden Frame deaktivieren, damit das Video das echte
        // Ende erreicht und das "ended"-Event auslöst.
        nearEnd = true;
        if (video.loop || video.hasAttribute("loop")) {
          video.loop = false;
        }
      } else if (nearEnd && lastTime > 1 && time < 1) {
        handleWrap(video);
        return;
      }

      lastTime = time;
    }

    rafId = requestAnimationFrame(tick);
  }

  function scan() {
    if (!isShortsPage()) {
      activeVideo = null;
      lastSrc = "";
      nearEnd = false;
      stopped = false;
      stoppedSrc = "";
      return;
    }

    const video = findActiveVideo();
    if (!video) {
      activeVideo = null;
      return;
    }

    if (video !== activeVideo) {
      activeVideo = video;
      lastSrc = video.currentSrc;
      resetForSource(video);
    } else if (video.currentSrc !== lastSrc) {
      // YouTube verwendet dasselbe <video>-Element für den nächsten Short.
      lastSrc = video.currentSrc;
      resetForSource(video);
    }

    if (!video.paused) ensureTick();
  }

  // Nutzeraktionen merken, damit ein manuelles erneutes Abspielen erlaubt
  // bleibt, ein automatischer Replay-Versuch von YouTube aber blockiert wird.
  document.addEventListener(
    "pointerdown",
    () => {
      lastUserAction = Date.now();
    },
    true
  );
  document.addEventListener(
    "keydown",
    () => {
      lastUserAction = Date.now();
    },
    true
  );

  document.addEventListener(
    "play",
    (event) => {
      const video = event.target;
      if (!video || video.tagName !== "VIDEO" || !isShortsPage()) return;

      if (video !== activeVideo) scan();
      if (video !== activeVideo) return;

      if (stopped && video.currentSrc === stoppedSrc && video.currentTime < 1) {
        const userInitiated = Date.now() - lastUserAction < 1500;
        if (!userInitiated) {
          // Automatischen Neustart desselben Shorts unterbinden.
          try {
            video.pause();
          } catch (_) {}
          return;
        }
        stopped = false;
      }

      nearEnd = false;
      ensureTick();
    },
    true
  );

  document.addEventListener(
    "playing",
    (event) => {
      if (event.target === activeVideo) ensureTick();
    },
    true
  );

  document.addEventListener(
    "ended",
    (event) => {
      const video = event.target;
      if (!isShortsPage() || video !== activeVideo) return;
      stopAtEnd(video);
    },
    true
  );

  ["loadstart", "emptied"].forEach((type) => {
    document.addEventListener(
      type,
      (event) => {
        if (event.target === activeVideo) resetForSource(event.target);
      },
      true
    );
  });

  // Shorts sind eine Single-Page-App: URL und Video können ohne Neuladen
  // wechseln, und dasselbe Video-Element wird für weitere Shorts verwendet.
  window.addEventListener("yt-navigate-finish", scan);
  window.addEventListener("popstate", scan);
  window.addEventListener("pageshow", scan);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) scan();
  });
  setInterval(scan, 500);
  scan();
})();
