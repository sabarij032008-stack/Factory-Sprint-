const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const startScreen = document.getElementById("start-screen");
const startBtn = document.getElementById("start-btn");

const gameState = {
  started: false,
  scrollOffset: 0,
  smokeParticles: [],
};

function createSmokeParticle(x, y) {
  return {
    x,
    y,
    radius: 6 + Math.random() * 10,
    speedY: 0.35 + Math.random() * 0.45,
    speedX: 0.2 + Math.random() * 0.3,
    alpha: 0.45 + Math.random() * 0.25,
  };
}

function initSmoke() {
  const stacks = [140, 420, 740];
  stacks.forEach((sx) => {
    for (let i = 0; i < 4; i++) {
      const p = createSmokeParticle(sx + (Math.random() - 0.5) * 10, 115 - i * 24);
      gameState.smokeParticles.push(p);
    }
  });
}

function updateSmoke() {
  const stacks = [140, 420, 740];
  for (let i = gameState.smokeParticles.length - 1; i >= 0; i--) {
    const p = gameState.smokeParticles[i];
    p.y -= p.speedY;
    p.x += p.speedX;
    p.radius += 0.08;
    p.alpha -= 0.0022;

    if (p.alpha <= 0) {
      const sx = stacks[Math.floor(Math.random() * stacks.length)];
      gameState.smokeParticles[i] = createSmokeParticle(sx, 115);
    }
  }
}

function drawFactoryBackground() {
  const { width, height } = canvas;

  // Industrial sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.65);
  skyGrad.addColorStop(0, "#181c24");
  skyGrad.addColorStop(1, "#2c3340");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Smokestacks
  const stacks = [
    { x: 125, w: 30, h: 170 },
    { x: 405, w: 34, h: 190 },
    { x: 725, w: 28, h: 160 },
  ];
  stacks.forEach((s) => {
    ctx.fillStyle = "#222630";
    ctx.fillRect(s.x, 290 - s.h, s.w, s.h);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(s.x - 2, 290 - s.h, s.w + 4, 8);
  });

  // Smoke particles
  gameState.smokeParticles.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(180, 190, 205, ${p.alpha})`;
    ctx.fill();
  });

  // Factory silhouette buildings
  const buildings = [
    { x: 0, w: 180, h: 140 },
    { x: 175, w: 140, h: 110 },
    { x: 310, w: 190, h: 165 },
    { x: 495, w: 160, h: 125 },
    { x: 650, w: 170, h: 150 },
    { x: 815, w: 150, h: 130 },
  ];
  buildings.forEach((b) => {
    const topY = 300 - b.h;
    ctx.fillStyle = "#1f242d";
    ctx.fillRect(b.x, topY, b.w, b.h);

    // Sawtooth roof accent
    ctx.fillStyle = "#2b313d";
    ctx.beginPath();
    ctx.moveTo(b.x, topY);
    ctx.lineTo(b.x + b.w * 0.5, topY - 18);
    ctx.lineTo(b.x + b.w, topY);
    ctx.closePath();
    ctx.fill();

    // Lit factory windows
    ctx.fillStyle = "rgba(251, 191, 36, 0.25)";
    for (let wx = b.x + 18; wx < b.x + b.w - 22; wx += 32) {
      for (let wy = topY + 20; wy < 280; wy += 30) {
        ctx.fillRect(wx, wy, 14, 16);
      }
    }
  });

  // Factory floor / racing track
  ctx.fillStyle = "#2d323b";
  ctx.fillRect(0, 300, width, height - 300);

  // Hazard stripe curb along top of track
  const stripeWidth = 40;
  const offset = gameState.scrollOffset % (stripeWidth * 2);
  for (let x = -stripeWidth * 2 + offset; x < width + stripeWidth; x += stripeWidth * 2) {
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(x, 300, stripeWidth, 12);
    ctx.fillStyle = "#181b22";
    ctx.fillRect(x + stripeWidth, 300, stripeWidth, 12);
  }

  // Track lane dashes
  ctx.fillStyle = "rgba(226, 232, 240, 0.45)";
  const dashStep = 80;
  const dashOffset = gameState.scrollOffset % dashStep;
  for (let x = -dashStep + dashOffset; x < width + dashStep; x += dashStep) {
    ctx.fillRect(x, 415, 42, 6);
  }
}

function renderLoop() {
  updateSmoke();
  if (gameState.started) {
    gameState.scrollOffset -= 4;
  }

  drawFactoryBackground();
  requestAnimationFrame(renderLoop);
}

startBtn.addEventListener("click", () => {
  gameState.started = true;
  startScreen.classList.add("hidden");
});

initSmoke();
renderLoop();
