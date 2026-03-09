let startClickSound,
  preloaderSound,
  scrollSound1,
  scrollSound2,
  scrollSound3,
  backgroundMusic;
let isBackgroundPlaying = true;
let currentSection = 1;
let isScrolling = false;
let isInitialScrollLocked = true;

const SCROLL_LOCK_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
  "Spacebar"
]);

function preventScrollWhenLocked(event) {
  if (!isInitialScrollLocked) return;
  event.preventDefault();
}

function preventKeyScrollWhenLocked(event) {
  if (!isInitialScrollLocked) return;
  if (!SCROLL_LOCK_KEYS.has(event.key)) return;
  event.preventDefault();
}

function setupInitialScrollLock() {
  document.body.classList.add("loading-active");
  window.scrollTo(0, 0);

  window.addEventListener("wheel", preventScrollWhenLocked, {
    passive: false
  });
  window.addEventListener("touchmove", preventScrollWhenLocked, {
    passive: false
  });
  window.addEventListener("keydown", preventKeyScrollWhenLocked, {
    passive: false
  });
}

function releaseInitialScrollLock() {
  isInitialScrollLocked = false;
  window.removeEventListener("wheel", preventScrollWhenLocked);
  window.removeEventListener("touchmove", preventScrollWhenLocked);
  window.removeEventListener("keydown", preventKeyScrollWhenLocked);
}

const GRADUAL_BLUR_DEFAULTS = {
  position: "bottom",
  strength: 2,
  height: "6rem",
  width: "100%",
  divCount: 5,
  exponential: false,
  zIndex: 1000,
  animated: false,
  duration: "0.3s",
  easing: "ease-out",
  opacity: 1,
  curve: "linear",
  responsive: false,
  target: "parent",
  className: ""
};

const GRADUAL_BLUR_PRESETS = {
  top: { position: "top", height: "6rem" },
  bottom: { position: "bottom", height: "6rem" },
  subtle: { height: "4rem", strength: 1, opacity: 0.8, divCount: 3 },
  intense: { height: "10rem", strength: 4, divCount: 8, exponential: true },
  smooth: { height: "8rem", curve: "bezier", divCount: 10 },
  sharp: { height: "5rem", curve: "linear", divCount: 4 },
  footer: { position: "bottom", height: "8rem", curve: "ease-out" },
  "page-footer": {
    position: "bottom",
    height: "10rem",
    target: "page",
    strength: 3
  }
};

const GRADUAL_BLUR_CURVES = {
  linear: (p) => p,
  bezier: (p) => p * p * (3 - 2 * p),
  "ease-in": (p) => p * p,
  "ease-out": (p) => 1 - Math.pow(1 - p, 2),
  "ease-in-out": (p) =>
    p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
};

function mergeConfigs(...configs) {
  return configs.reduce((acc, config) => ({ ...acc, ...(config || {}) }), {});
}

function getGradientDirection(position) {
  const directions = {
    top: "to top",
    bottom: "to bottom",
    left: "to left",
    right: "to right"
  };
  return directions[position] || "to bottom";
}

function debounce(fn, wait) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

function getResponsiveValue(config, key) {
  if (!config.responsive) return config[key];

  const width = window.innerWidth;
  const cap = key.charAt(0).toUpperCase() + key.slice(1);
  if (width <= 480 && config[`mobile${cap}`]) return config[`mobile${cap}`];
  if (width <= 768 && config[`tablet${cap}`]) return config[`tablet${cap}`];
  if (config[`desktop${cap}`]) return config[`desktop${cap}`];

  return config[key];
}

function createGradualBlur(container, options = {}) {
  if (!container) return;

  const presetConfig =
    options.preset && GRADUAL_BLUR_PRESETS[options.preset]
      ? GRADUAL_BLUR_PRESETS[options.preset]
      : {};

  const config = mergeConfigs(GRADUAL_BLUR_DEFAULTS, presetConfig, options);
  const curveFunc = GRADUAL_BLUR_CURVES[config.curve] || GRADUAL_BLUR_CURVES.linear;

  const render = () => {
    const responsiveHeight = getResponsiveValue(config, "height");
    const responsiveWidth = getResponsiveValue(config, "width");
    const isVertical = ["top", "bottom"].includes(config.position);

    container.className = `gradual-blur ${
      config.target === "page" ? "gradual-blur-page" : "gradual-blur-parent"
    } ${config.className || ""}`.trim();

    container.style.opacity = String(config.opacity);
    container.style.zIndex = String(config.zIndex);
    container.style.transition = config.animated
      ? `opacity ${config.duration} ${config.easing}`
      : "opacity 0.3s ease-out";

    if (isVertical) {
      container.style.height = responsiveHeight || config.height;
      container.style.width = responsiveWidth || "100%";
      container.style.left = "0";
      container.style.right = "0";
      container.style.top = "";
      container.style.bottom = "";
      container.style[config.position] = "0";
    }

    container.innerHTML = '<div class="gradual-blur-inner"></div>';
    const inner = container.querySelector(".gradual-blur-inner");
    if (!inner) return;

    const increment = 100 / config.divCount;

    for (let index = 1; index <= config.divCount; index++) {
      let progress = index / config.divCount;
      progress = curveFunc(progress);

      const blurValue = config.exponential
        ? Math.pow(2, progress * 4) * 0.0625 * config.strength
        : 0.0625 * (progress * config.divCount + 1) * config.strength;

      const p1 = Math.round((increment * index - increment) * 10) / 10;
      const p2 = Math.round(increment * index * 10) / 10;
      const p3 = Math.round((increment * index + increment) * 10) / 10;
      const p4 = Math.round((increment * index + increment * 2) * 10) / 10;

      let gradient = `transparent ${p1}%, black ${p2}%`;
      if (p3 <= 100) gradient += `, black ${p3}%`;
      if (p4 <= 100) gradient += `, transparent ${p4}%`;

      const layer = document.createElement("div");
      layer.className = "gradual-blur-layer";
      layer.style.maskImage = `linear-gradient(${getGradientDirection(
        config.position
      )}, ${gradient})`;
      layer.style.webkitMaskImage = `linear-gradient(${getGradientDirection(
        config.position
      )}, ${gradient})`;
      layer.style.backdropFilter = `blur(${blurValue.toFixed(3)}rem)`;
      layer.style.webkitBackdropFilter = `blur(${blurValue.toFixed(3)}rem)`;
      layer.style.opacity = String(config.opacity);

      if (config.animated && config.animated !== "scroll") {
        layer.style.transition = `backdrop-filter ${config.duration} ${config.easing}`;
      }

      inner.appendChild(layer);
    }
  };

  render();
  if (config.responsive) {
    window.addEventListener("resize", debounce(render, 100));
  }
}

function setupBottomGradualBlur() {
  const mount = document.getElementById("bottomGradualBlur");
  if (!mount) return;

  createGradualBlur(mount, {
    preset: "footer",
    target: "page",
    zIndex: 1600,
    strength: 2,
    divCount: 6,
    curve: "bezier",
    responsive: true,
    desktopHeight: "50px",
    tabletHeight: "35px",
    mobileHeight: "30px",
    opacity: 1,
    animated: false
  });
}

async function setupFooterSvgDrawEffect() {
  const host = document.getElementById("footerSvgHost");
  if (!host) return;

  const source = host.getAttribute("data-src");
  if (!source) return;

  try {
    const response = await fetch(source);
    if (!response.ok) return;

    const markup = await response.text();
    host.innerHTML = markup;

    const svg = host.querySelector("svg");
    if (!svg) return;

    svg.setAttribute("class", "footer-draw-svg");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

    const paths = Array.from(svg.querySelectorAll("path"));
    if (!paths.length) return;

    paths.forEach((pathElement) => {
      pathElement.style.fill = "transparent";
      pathElement.style.stroke = "rgba(182, 231, 255, 0.92)";
      pathElement.style.strokeWidth = "1.2";
      pathElement.style.filter = "drop-shadow(0 0 5px rgba(86,206,255,0.42))";
    });

    const hasDrawPlugin = typeof DrawSVGPlugin !== "undefined";
    if (hasDrawPlugin) {
      gsap.registerPlugin(DrawSVGPlugin);
    } else {
      paths.forEach((pathElement) => {
        const length = pathElement.getTotalLength();
        pathElement.style.strokeDasharray = `${length}`;
        pathElement.style.strokeDashoffset = `${length}`;
      });
    }

    const drawTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: ".site-footer",
        start: "top 82%",
        end: "top 45%",
        toggleActions: "play none none reverse"
      }
    });

    if (hasDrawPlugin) {
      drawTimeline.fromTo(
        paths,
        { drawSVG: "0% 0%", opacity: 0.8 },
        {
          drawSVG: "0% 100%",
          opacity: 1,
          duration: 1.9,
          stagger: 0.07,
          ease: "power2.out"
        }
      );
    } else {
      drawTimeline.to(paths, {
        strokeDashoffset: 0,
        opacity: 1,
        duration: 1.9,
        stagger: 0.07,
        ease: "power2.out"
      });
    }

    drawTimeline
      .to(
        paths,
        {
          stroke: "rgba(146, 230, 255, 1)",
          filter:
            "drop-shadow(0 0 9px rgba(86,206,255,0.8)) drop-shadow(0 0 16px rgba(161,96,255,0.35))",
          duration: 0.7,
          stagger: 0.04,
          ease: "power2.out"
        },
        "-=0.55"
      )
      .to(
        paths,
        {
          fill: "rgba(176, 224, 255, 0.13)",
          duration: 0.65,
          stagger: 0.03,
          ease: "power1.out"
        },
        "-=0.4"
      );
  } catch (error) {
    console.warn("Footer SVG draw effect initialization failed", error);
  }
}

function setupGeometricBackground() {
  const gridLinesGroup = document.getElementById("grid-lines");
  if (!gridLinesGroup) return;

  gridLinesGroup.innerHTML = "";

  const gridSpacing = 48;
  for (let i = 0; i <= 40; i++) {
    const vLine = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "line"
    );
    vLine.setAttribute("class", "grid-line");
    vLine.setAttribute("x1", i * gridSpacing);
    vLine.setAttribute("y1", 0);
    vLine.setAttribute("x2", i * gridSpacing);
    vLine.setAttribute("y2", 1080);
    gridLinesGroup.appendChild(vLine);
    if (i <= 22) {
      const hLine = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "line"
      );
      hLine.setAttribute("class", "grid-line");
      hLine.setAttribute("x1", 0);
      hLine.setAttribute("y1", i * gridSpacing);
      hLine.setAttribute("x2", 1920);
      hLine.setAttribute("y2", i * gridSpacing);
      gridLinesGroup.appendChild(hLine);
    }
  }
}

document.getElementById("enableBtn").onclick = function () {
  releaseInitialScrollLock();
  document.body.classList.add("loading-active");
  startClickSound = document.getElementById("startClickSound");
  preloaderSound = document.getElementById("preloaderSound");
  scrollSound1 = document.getElementById("scrollSound1");
  scrollSound2 = document.getElementById("scrollSound2");
  scrollSound3 = document.getElementById("scrollSound3");
  backgroundMusic = document.getElementById("backgroundMusic");

  if (startClickSound) startClickSound.play().catch((e) => {});
  document.querySelector(".audio-enable").style.display = "none";
  document.getElementById("preloader").style.display = "flex";
  if (preloaderSound) preloaderSound.play().catch((e) => {});

  setTimeout(() => {
    if (backgroundMusic) {
      backgroundMusic.volume = 0.5;
      backgroundMusic.play().catch((e) => {});
    }
  }, 500);

  let count = 0;
  const preloaderBar = document.getElementById("preloaderBar");
  const timer = setInterval(() => {
    count++;
    document.getElementById(
      "counter"
    ).textContent = `[${count.toString().padStart(3, "0")}]`;
    if (preloaderBar) {
      preloaderBar.style.width = `${count}%`;
    }
    if (count >= 100) {
      clearInterval(timer);
      setTimeout(() => {
        if (preloaderSound) {
          preloaderSound.pause();
          preloaderSound.currentTime = 0;
        }
        document.body.classList.remove("loading-active");
        setupGeometricBackground();
        startAnimations();
        setupSectionScrollSounds();
      }, 500);
    }
  }, 50);
};

function setupSectionScrollSounds() {
  let scrollTimeout;

  function getCurrentSection() {
    const scrollY = window.scrollY;
    const sectionHeight = window.innerHeight * 2;
    if (scrollY < sectionHeight) return 1;
    else if (scrollY < sectionHeight * 2) return 2;
    else return 3;
  }

  function stopAllScrollSounds() {
    [scrollSound1, scrollSound2, scrollSound3].forEach((sound) => {
      if (sound && !sound.paused) {
        sound.pause();
        sound.currentTime = 0;
      }
    });
  }

  window.addEventListener("scroll", () => {
    const newSection = getCurrentSection();
    isScrolling = true;
    if (newSection !== currentSection) {
      stopAllScrollSounds();
      currentSection = newSection;
    }
    const currentScrollSound = eval(`scrollSound${currentSection}`);
    if (currentScrollSound && currentScrollSound.paused) {
      currentScrollSound.currentTime = 0;
      currentScrollSound.play().catch((e) => {});
    }
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      stopAllScrollSounds();
      isScrolling = false;
    }, 150);
  });
}

function setupCyberpunkHeaders() {
  const sectionConfigs = [
    {
      selector: ".section-1",
      titleFrom: { xPercent: -30, opacity: 0, skewX: 10 },
      accentFrom: { scaleX: 0, transformOrigin: "left center" },
      metaFrom: { y: 30, opacity: 0 },
      pulseShadow:
        "0 0 14px rgba(96,239,255,0.88), 0 0 30px rgba(84,134,255,0.8), 0 0 44px rgba(88,79,255,0.36)"
    },
    {
      selector: ".section-2",
      titleFrom: { yPercent: 115, opacity: 0, rotationX: -25 },
      accentFrom: { scaleX: 0, transformOrigin: "center center" },
      metaFrom: { x: -40, opacity: 0 },
      pulseShadow:
        "0 0 14px rgba(255,161,239,0.9), 0 0 30px rgba(208,102,255,0.82), 0 0 44px rgba(119,104,255,0.35)"
    },
    {
      selector: ".section-3",
      titleFrom: { xPercent: 28, opacity: 0, skewY: -6 },
      accentFrom: { scaleX: 0, transformOrigin: "right center" },
      metaFrom: { y: -24, opacity: 0 },
      pulseShadow:
        "0 0 14px rgba(255,211,122,0.9), 0 0 30px rgba(255,154,89,0.82), 0 0 44px rgba(255,98,146,0.35)"
    }
  ];

  sectionConfigs.forEach((config) => {
    const section = document.querySelector(config.selector);
    if (!section) return;

    const header = section.querySelector(".cyber-header");
    const kicker = section.querySelector(".cyber-kicker");
    const titleLines = section.querySelectorAll(".cyber-title-line");
    const meta = section.querySelector(".cyber-meta");
    const accent = section.querySelector(".cyber-accent");
    if (!header || !kicker || !titleLines.length || !meta || !accent) return;

    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: "top 72%",
        end: "top 38%",
        toggleActions: "play none none reverse"
      }
    });

    timeline
      .fromTo(
        header,
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }
      )
      .fromTo(
        kicker,
        { letterSpacing: "0.55em", opacity: 0 },
        { letterSpacing: "0.32em", opacity: 1, duration: 0.5, ease: "power2.out" },
        "<0.1"
      )
      .fromTo(
        titleLines,
        config.titleFrom,
        {
          xPercent: 0,
          yPercent: 0,
          skewX: 0,
          skewY: 0,
          rotationX: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.08,
          ease: "power3.out"
        },
        "<0.08"
      )
      .fromTo(
        meta,
        config.metaFrom,
        { x: 0, y: 0, opacity: 1, duration: 0.55, ease: "power2.out" },
        "<0.1"
      )
      .fromTo(
        accent,
        config.accentFrom,
        { scaleX: 1, duration: 0.65, ease: "power2.out" },
        "<0.05"
      );

    gsap.to(titleLines, {
      textShadow: config.pulseShadow,
      repeat: -1,
      yoyo: true,
      duration: 1.8,
      ease: "sine.inOut",
      stagger: 0.2
    });
  });
}

function setupSmartSectionVideoPlayback() {
  const sectionVideos = Array.from(document.querySelectorAll(".section-video"));
  if (!sectionVideos.length) return;

  const video3 = document.getElementById("video3");
  const mobileVideoQuery = window.matchMedia("(max-width: 768px)");

  const syncVideo3MuteState = () => {
    if (!video3) return;
    video3.muted = mobileVideoQuery.matches;
  };

  syncVideo3MuteState();
  mobileVideoQuery.addEventListener("change", syncVideo3MuteState);

  const preloadDistance = Math.round(window.innerHeight * 1.6);
  const playDistance = Math.round(window.innerHeight * 0.8);

  const primeVideoSource = (video) => {
    if (video.dataset.prewarmed === "true") return;
    video.dataset.prewarmed = "true";
    if (video.preload === "none") {
      video.preload = "metadata";
      video.load();
    }
    if (video.dataset.shouldPlay !== "true") {
      video.playbackRate = 0.9;
    }
  };

  const attemptPlay = (video) => {
    if (document.visibilityState !== "visible") return;
    video.play().catch(() => {});
  };

  const preloaderObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          primeVideoSource(entry.target);
        }
      });
    },
    {
      root: null,
      threshold: 0,
      rootMargin: `${preloadDistance}px 0px ${preloadDistance}px 0px`
    }
  );

  const playbackObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const video = entry.target;
        if (entry.isIntersecting) {
          primeVideoSource(video);
          video.dataset.shouldPlay = "true";
          video.playbackRate = 1;
          attemptPlay(video);
        } else {
          video.dataset.shouldPlay = "false";
          video.playbackRate = 0.9;
          video.pause();
        }
      });
    },
    {
      root: null,
      threshold: 0,
      rootMargin: `${playDistance}px 0px ${playDistance}px 0px`
    }
  );

  sectionVideos.forEach((video, index) => {
    video.playsInline = true;
    video.setAttribute("playsinline", "");

    if (index > 0 && video.preload !== "none") {
      video.preload = "none";
    }

    video.playbackRate = 0.9;

    preloaderObserver.observe(video);
    playbackObserver.observe(video);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") {
      sectionVideos.forEach((video) => video.pause());
      return;
    }

    sectionVideos.forEach((video) => {
      if (video.dataset.shouldPlay === "true") {
        video.playbackRate = 1;
        attemptPlay(video);
      }
    });
  });
}

function startAnimations() {
  gsap.registerPlugin(ScrollTrigger);

  document.querySelectorAll(".main-nav li").forEach((navItem) => {
    const square = navItem.querySelector(".nav-hover-square");
    const hoverSound = document.getElementById("hoverSound");
    navItem.addEventListener("mouseenter", () => {
      gsap.to(square, { scaleX: 1, duration: 0.3, ease: "power2.out" });
      if (hoverSound) {
        hoverSound.currentTime = 0;
        hoverSound.volume = 0.3;
        hoverSound.play().catch((e) => {});
      }
    });
    navItem.addEventListener("mouseleave", () => {
      gsap.to(square, { scaleX: 0, duration: 0.2, ease: "power2.in" });
    });
  });

  const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    direction: "vertical",
    gestureDirection: "vertical",
    smooth: true,
    mouseMultiplier: 1,
    smoothTouch: false,
    touchMultiplier: 2,
    infinite: false
  });

  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  gsap.to(".gradient-reveal", {
    y: "-500vh",
    duration: 2,
    ease: "power2.inOut",
    delay: 0.25
  });
  gsap.to(".preloader", {
    y: -50,
    opacity: 0,
    duration: 0.8,
    ease: "power2.inOut",
    delay: 1.0,
    onComplete: () => {
      document.getElementById("preloader").style.display = "none";
    }
  });

  gsap.utils.toArray(".section").forEach((section) => {
    gsap.to(section, {
      backgroundPositionY: "50%",
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        scrub: 1
      }
    });
  });

  setupSmartSectionVideoPlayback();

  gsap.to(".geometric-text", {
    opacity: 0,
    ease: "none",
    scrollTrigger: {
      trigger: ".site-footer",
      start: "top bottom",
      end: "top 60%",
      scrub: 1
    }
  });

  setupCyberpunkHeaders();
  setupFooterSvgDrawEffect();
}

setupBottomGradualBlur();
setupInitialScrollLock();