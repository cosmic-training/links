(() => {
  // Set current year in footer
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // Share / Copy URL button
  const copyBtn = document.getElementById("copyProfileBtn");
  const copyText = document.getElementById("copyBtnText");
  if (copyBtn && copyText) {
    copyBtn.addEventListener("click", async () => {
      const url = window.location.href;
      try {
        if (navigator.share && window.isSecureContext) {
          await navigator.share({
            title: "CosmicTraining — Cosmic Hub",
            url,
          });
          return;
        }
      } catch (err) {
        // If user cancelled native share dialog, stop gracefully
        if (err && err.name === "AbortError") return;
      }

      try {
        await navigator.clipboard.writeText(url);
        copyText.textContent = "Copied!";
      } catch {
        copyText.textContent = "Link Ready";
      }

      setTimeout(() => {
        copyText.textContent = "Share";
      }, 2000);
    });
  }

  // Interactive cursor spotlight on link cards
  const cards = document.querySelectorAll(".cosmic-card");
  cards.forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty("--spotlight-x", `${x}px`);
      card.style.setProperty("--spotlight-y", `${y}px`);
    });
  });

  // Cosmic Starfield & Shooting Stars Canvas
  const canvas = document.getElementById("starfield");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let stars = [];
  let shootingStars = [];

  let pointerX = 0;
  let pointerY = 0;
  let targetOffsetX = 0;
  let targetOffsetY = 0;

  const STAR_PALETTE = [
    "255, 255, 255",
    "224, 231, 255",
    "196, 181, 253",
    "165, 243, 252",
    "251, 207, 232",
  ];

  function createStars() {
    const count = Math.min(Math.floor((width * height) / 5500), 220);
    stars = Array.from({ length: count }, () => {
      const depth = Math.random() * 0.85 + 0.15;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: (Math.random() * 1.35 + 0.35) * depth,
        depth,
        color: STAR_PALETTE[Math.floor(Math.random() * STAR_PALETTE.length)],
        baseAlpha: Math.random() * 0.55 + 0.25,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        twinklePhase: Math.random() * Math.PI * 2,
      };
    });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    createStars();
  }

  function maybeSpawnShootingStar() {
    if (prefersReducedMotion) return;
    if (shootingStars.length < 2 && Math.random() < 0.007) {
      const startX = Math.random() * width * 0.85;
      const startY = Math.random() * height * 0.38;
      const angle = (Math.PI / 180) * (22 + Math.random() * 20);
      const speed = 9 + Math.random() * 6;
      shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 75 + Math.random() * 65,
        life: 1,
        decay: 0.016 + Math.random() * 0.01,
      });
    }
  }

  function drawFrame() {
    ctx.clearRect(0, 0, width, height);

    targetOffsetX += (pointerX - targetOffsetX) * 0.05;
    targetOffsetY += (pointerY - targetOffsetY) * 0.05;

    for (const star of stars) {
      if (!prefersReducedMotion) {
        star.twinklePhase += star.twinkleSpeed;
      }
      const twinkle = Math.sin(star.twinklePhase) * 0.22;
      const alpha = Math.max(0.08, Math.min(1, star.baseAlpha + twinkle));

      const drawX = (star.x + targetOffsetX * star.depth * 18 + width) % width;
      const drawY = (star.y + targetOffsetY * star.depth * 18 + height) % height;

      ctx.beginPath();
      ctx.arc(drawX, drawY, star.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${star.color}, ${alpha})`;
      ctx.fill();

      // Soft halo for brighter foreground stars
      if (star.radius > 1.15 && alpha > 0.65) {
        ctx.beginPath();
        ctx.arc(drawX, drawY, star.radius * 2.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${star.color}, ${alpha * 0.14})`;
        ctx.fill();
      }
    }

    maybeSpawnShootingStar();

    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const s = shootingStars[i];
      s.x += s.vx;
      s.y += s.vy;
      s.life -= s.decay;

      if (s.life <= 0 || s.x > width + 150 || s.y > height + 150) {
        shootingStars.splice(i, 1);
        continue;
      }

      const tailX = s.x - (s.vx / 12) * s.length;
      const tailY = s.y - (s.vy / 12) * s.length;

      const grad = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
      grad.addColorStop(0, `rgba(240, 249, 255, ${s.life})`);
      grad.addColorStop(0.4, `rgba(165, 243, 252, ${s.life * 0.45})`);
      grad.addColorStop(1, "rgba(167, 139, 250, 0)");

      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(tailX, tailY);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    if (!prefersReducedMotion) {
      requestAnimationFrame(drawFrame);
    }
  }

  window.addEventListener("resize", () => {
    resize();
    if (prefersReducedMotion) drawFrame();
  });

  window.addEventListener("pointermove", (e) => {
    if (prefersReducedMotion) return;
    pointerX = (e.clientX / Math.max(width, 1) - 0.5) * -1;
    pointerY = (e.clientY / Math.max(height, 1) - 0.5) * -1;
  });

  resize();
  drawFrame();
})();
