(() => {
  const carousel = document.getElementById("carousel");
  const viewport = document.querySelector(".viewport");
  const caption = document.getElementById("caption");
  const prev = document.getElementById("prev");
  const next = document.getElementById("next");
  const fullscreenBtn = document.getElementById("fullscreen");
  const dotsRoot = document.getElementById("dots");
  const status = document.getElementById("carousel-status");

  if (!carousel || !viewport || !caption || !prev || !next || !dotsRoot) return;

  /**
   * Each art file should contain a full <pre style="...">...</pre>.
   * Different pieces can use different pre styles (font-size, background, etc.).
   * The loader preserves those styles and only wraps them in a slide frame.
   */
  async function loadPieces() {
    const manifest = await fetch("art/pieces.json").then((response) => {
      if (!response.ok) throw new Error(`Failed to load art/pieces.json (${response.status})`);
      return response.json();
    });

    if (!Array.isArray(manifest) || manifest.length === 0) {
      throw new Error("art/pieces.json must be a non-empty array");
    }

    const frames = await Promise.all(
      manifest.map(async (piece, index) => {
        const src = piece.src.startsWith("art/") ? piece.src : `art/${piece.src}`;
        const html = await fetch(src).then((response) => {
          if (!response.ok) throw new Error(`Failed to load ${src} (${response.status})`);
          return response.text();
        });

        const art = extractPre(html);
        const frame = document.createElement("div");
        frame.className = "slide";
        frame.setAttribute("role", "group");
        frame.setAttribute("aria-roledescription", "slide");
        frame.dataset.caption = piece.caption || art.id || `Slide ${index + 1}`;
        if (index !== 0) frame.hidden = true;
        frame.appendChild(art);
        return frame;
      })
    );

    return frames;
  }

  function extractPre(html) {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const found = parsed.querySelector("pre");

    if (found) {
      // importNode keeps the piece's own attributes/styles intact
      return document.importNode(found, true);
    }

    // Fallback: file is inner markup only
    const pre = document.createElement("pre");
    pre.innerHTML = html;
    return pre;
  }

  function isFullscreen() {
    return Boolean(
      document.fullscreenElement === carousel ||
        document.webkitFullscreenElement === carousel
    );
  }

  async function toggleFullscreen() {
    try {
      if (isFullscreen()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        return;
      }

      if (carousel.requestFullscreen) await carousel.requestFullscreen();
      else if (carousel.webkitRequestFullscreen) carousel.webkitRequestFullscreen();
    } catch (error) {
      console.error(error);
    }
  }

  function syncFullscreenUi() {
    const active = isFullscreen();
    carousel.classList.toggle("is-fullscreen", active);
    if (!fullscreenBtn) return;
    fullscreenBtn.setAttribute("aria-pressed", active ? "true" : "false");
    fullscreenBtn.setAttribute(
      "aria-label",
      active ? "Exit fullscreen" : "Enter fullscreen"
    );
    fullscreenBtn.textContent = active ? "Exit" : "Fullscreen";
  }

  function initCarousel(slides) {
    let index = 0;

    const dots = slides.map((_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "dot";
      dot.setAttribute("role", "tab");
      dot.setAttribute("aria-label", `Show slide ${i + 1}`);
      dot.addEventListener("click", () => show(i));
      dotsRoot.appendChild(dot);
      return dot;
    });

    function show(nextIndex) {
      const total = slides.length;
      const target = ((nextIndex % total) + total) % total;

      slides[index].classList.remove("is-active");
      slides[index].hidden = true;
      dots[index].setAttribute("aria-selected", "false");

      index = target;

      slides[index].hidden = false;
      void slides[index].offsetWidth;
      slides[index].classList.add("is-active");
      dots[index].setAttribute("aria-selected", "true");

      caption.textContent = slides[index].dataset.caption || `Slide ${index + 1}`;
      slides[index].setAttribute("aria-label", `${index + 1} of ${total}`);
    }

    prev.addEventListener("click", () => show(index - 1));
    next.addEventListener("click", () => show(index + 1));
    fullscreenBtn?.addEventListener("click", () => {
      toggleFullscreen();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") show(index - 1);
      if (event.key === "ArrowRight") show(index + 1);
      if (event.key.toLowerCase() === "f" && !event.metaKey && !event.ctrlKey) {
        toggleFullscreen();
      }
    });

    document.addEventListener("fullscreenchange", () => {
      syncFullscreenUi();
      startAutoplay();
    });
    document.addEventListener("webkitfullscreenchange", () => {
      syncFullscreenUi();
      startAutoplay();
    });

    let timer = null;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function startAutoplay() {
      if (reduceMotion || slides.length < 2) return;
      stopAutoplay();
      timer = window.setInterval(() => show(index + 1), 10000);
    }

    function stopAutoplay() {
      if (timer != null) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    // Pause only when hovering in windowed mode; keep autoplay in fullscreen.
    carousel.addEventListener("pointerenter", () => {
      if (!isFullscreen()) stopAutoplay();
    });
    carousel.addEventListener("pointerleave", () => {
      if (!isFullscreen()) startAutoplay();
    });

    show(0);
    syncFullscreenUi();
    startAutoplay();
  }

  loadPieces()
    .then((slides) => {
      viewport.replaceChildren(...slides);
      if (status) status.remove();
      initCarousel(slides);
    })
    .catch((error) => {
      console.error(error);
      if (status) {
        status.textContent =
          "Could not load art. Serve this folder over HTTP (for example: npx serve .) and check art/pieces.json.";
      }
    });
})();
