const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const startScreen = document.getElementById("start-screen");
const startBtn = document.getElementById("start-btn");
const gameOverScreen = document.getElementById("gameover-screen");
const restartBtn = document.getElementById("restart-btn");
const winScreen = document.getElementById("win-screen");
const nextLevelBtn = document.getElementById("next-level-btn");
const pauseScreen = document.getElementById("pause-screen");
const resumeBtn = document.getElementById("resume-btn");
const pauseRestartBtn = document.getElementById("pause-restart-btn");
const victoryScreen = document.getElementById("victory-screen");
const victoryScoreEl = document.getElementById("victory-score");
const victoryReplayBtn = document.getElementById("victory-replay-btn");
const finalScoreEl = document.getElementById("final-score");

const gameState = {
  started: false,
  paused: false,
  gameOver: false,
  levelComplete: false,
  level: 1,
  levelName: "LEVEL 1 – TRAINING",
  lives: 3,
  score: 0,
  timeLeft: null,
  distance: 0,
  scrollOffset: 0,
  time: 0,
  smokeParticles: [],
  checkpoints: [
    { x: 360, reached: false },
    { x: 640, reached: false },
  ],
};

const finishGate = {
  x: 880,
  y: 330,
  width: 48,
  height: 190,
};

const keys = {};

let floorConveyors = [];
let industrialPresses = [];
let roboticArms = [];
let movingBlockers = [];

function loadLevel(levelNum) {
  gameState.level = levelNum;
  if (levelNum === 1) {
    gameState.levelName = "LEVEL 1 – TRAINING";
    floorConveyors = [
      { x: 220, y: 342, width: 210, height: 42, speed: 2.2 },
      { x: 560, y: 448, width: 240, height: 42, speed: -2.0 },
    ];
    industrialPresses = [
      { x: 380, width: 64, phase: 0, speed: 0.045, y: 240, hitFloorY: 365 },
      { x: 690, width: 64, phase: Math.PI, speed: 0.055, y: 240, hitFloorY: 420 },
    ];
    roboticArms = [
      { baseX: 290, baseY: 312, len1: 58, len2: 48, phase: 0, speed: 0.032, clawX: 0, clawY: 0 },
      { baseX: 545, baseY: 536, len1: 62, len2: 50, phase: 2.1, speed: 0.042, clawX: 0, clawY: 0, inverted: true },
      { baseX: 830, baseY: 312, len1: 56, len2: 46, phase: 4.2, speed: 0.038, clawX: 0, clawY: 0 },
    ];
    movingBlockers = [];
  } else {
    gameState.levelName = "LEVEL 2 – FACTORY RUSH";
    floorConveyors = [
      { x: 190, y: 340, width: 190, height: 40, speed: 3.4 },
      { x: 430, y: 452, width: 200, height: 40, speed: -3.2 },
      { x: 660, y: 360, width: 170, height: 40, speed: 3.0 },
    ];
    industrialPresses = [
      { x: 300, width: 62, phase: 0, speed: 0.068, y: 240, hitFloorY: 365 },
      { x: 520, width: 62, phase: 2.1, speed: 0.074, y: 240, hitFloorY: 425 },
      { x: 740, width: 62, phase: 4.2, speed: 0.072, y: 240, hitFloorY: 380 },
    ];
    roboticArms = [
      { baseX: 245, baseY: 312, len1: 60, len2: 50, phase: 0, speed: 0.052, clawX: 0, clawY: 0 },
      { baseX: 440, baseY: 536, len1: 64, len2: 52, phase: 1.5, speed: 0.058, clawX: 0, clawY: 0, inverted: true },
      { baseX: 640, baseY: 312, len1: 60, len2: 50, phase: 3.1, speed: 0.055, clawX: 0, clawY: 0 },
      { baseX: 815, baseY: 536, len1: 62, len2: 48, phase: 4.7, speed: 0.06, clawX: 0, clawY: 0, inverted: true },
    ];
    movingBlockers = [
      { x: 395, y: 350, width: 34, height: 46, minY: 336, maxY: 470, vy: 2.4 },
      { x: 615, y: 460, width: 34, height: 46, minY: 336, maxY: 470, vy: -2.8 },
    ];
  }
}

loadLevel(1);

const player = {
  x: 140,
  y: 410,
  width: 92,
  height: 44,
  vx: 0,
  vy: 0,
  accel: 0.85,
  maxSpeed: 6.5,
  friction: 0.84,
  wheelAngle: 0,
  tilt: 0,
  hitFlash: 0,
};

function togglePause() {
  if (!gameState.started || gameState.gameOver || gameState.levelComplete) return;
  gameState.paused = !gameState.paused;
  pauseScreen.classList.toggle("hidden", !gameState.paused);
}

window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
    e.preventDefault();
  }
  if ((e.code === "Escape" || e.code === "KeyP") && !e.repeat) {
    togglePause();
  }
  keys[e.code] = true;
});

window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

function createSmokeParticle(x, y) {
  return {
    x,
    y,
    radius: 5 + Math.random() * 8,
    speedY: 0.35 + Math.random() * 0.45,
    speedX: 0.15 + Math.random() * 0.25,
    alpha: 0.35 + Math.random() * 0.2,
  };
}

function initSmoke() {
  const vents = [170, 520, 820];
  vents.forEach((vx) => {
    for (let i = 0; i < 4; i++) {
      gameState.smokeParticles.push(
        createSmokeParticle(vx + (Math.random() - 0.5) * 10, 120 - i * 20)
      );
    }
  });
}

function updateSmoke() {
  const vents = [170, 520, 820];
  for (let i = gameState.smokeParticles.length - 1; i >= 0; i--) {
    const p = gameState.smokeParticles[i];
    p.y -= p.speedY;
    p.x += p.speedX;
    p.radius += 0.07;
    p.alpha -= 0.0022;

    if (p.alpha <= 0) {
      const vx = vents[Math.floor(Math.random() * vents.length)];
      gameState.smokeParticles[i] = createSmokeParticle(vx, 125);
    }
  }
}

function drawFactoryWalls(width) {
  // Base steel wall
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 310);
  wallGrad.addColorStop(0, "#191d24");
  wallGrad.addColorStop(1, "#262c36");
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, width, 310);

  // Horizontal wall panels & seams
  ctx.strokeStyle = "#14181f";
  ctx.lineWidth = 2;
  for (let y = 55; y < 300; y += 55) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Vertical steel I-beam columns
  for (let x = 40; x < width; x += 220) {
    ctx.fillStyle = "#1d222b";
    ctx.fillRect(x, 0, 26, 310);
    ctx.fillStyle = "#313846";
    ctx.fillRect(x + 4, 0, 5, 310);
    ctx.fillStyle = "#12151b";
    ctx.fillRect(x + 22, 0, 4, 310);

    // Rivets on column
    ctx.fillStyle = "#4b5563";
    for (let ry = 20; ry < 295; ry += 36) {
      ctx.beginPath();
      ctx.arc(x + 13, ry, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Overhead ventilation duct
  ctx.fillStyle = "#20252f";
  ctx.fillRect(0, 14, width, 24);
  ctx.fillStyle = "#323947";
  ctx.fillRect(0, 14, width, 4);
}

function drawOverheadLights(width) {
  const lampPositions = [150, 370, 590, 810];
  lampPositions.forEach((lx, idx) => {
    const flicker = 0.92 + Math.sin(gameState.time * 0.08 + idx * 1.7) * 0.06;

    // Hanging cord
    ctx.strokeStyle = "#111318";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, 44);
    ctx.stroke();

    // Light cone
    const coneGrad = ctx.createRadialGradient(lx, 56, 8, lx, 180, 165);
    coneGrad.addColorStop(0, `rgba(253, 224, 71, ${0.26 * flicker})`);
    coneGrad.addColorStop(0.55, `rgba(251, 191, 36, ${0.09 * flicker})`);
    coneGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(lx - 18, 52);
    ctx.lineTo(lx + 18, 52);
    ctx.lineTo(lx + 125, 310);
    ctx.lineTo(lx - 125, 310);
    ctx.closePath();
    ctx.fill();

    // Lamp shade
    ctx.fillStyle = "#374151";
    ctx.beginPath();
    ctx.moveTo(lx - 22, 54);
    ctx.lineTo(lx + 22, 54);
    ctx.lineTo(lx + 12, 42);
    ctx.lineTo(lx - 12, 42);
    ctx.closePath();
    ctx.fill();

    // Glowing bulb
    ctx.fillStyle = `rgba(254, 240, 138, ${flicker})`;
    ctx.beginPath();
    ctx.arc(lx, 55, 6, 0, Math.PI);
    ctx.fill();
  });
}

function drawMachines() {
  // Machine 1: Heavy hydraulic press (left)
  ctx.fillStyle = "#2b323d";
  ctx.fillRect(105, 135, 110, 145);
  ctx.fillStyle = "#3b4454";
  ctx.fillRect(115, 145, 90, 26);

  // Animated piston
  const pistonOffset = Math.sin(gameState.time * 0.05) * 14;
  ctx.fillStyle = "#9ca3af";
  ctx.fillRect(150, 171, 20, 32 + pistonOffset);
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(132, 202 + pistonOffset, 56, 14);

  // Machine 2: Boiler & pipes with pressure gauge (center)
  ctx.fillStyle = "#272e38";
  ctx.fillRect(455, 125, 120, 155);
  ctx.fillStyle = "#4b5563";
  ctx.fillRect(445, 150, 15, 100);
  ctx.fillRect(575, 165, 18, 85);

  // Pressure gauge
  ctx.beginPath();
  ctx.arc(515, 170, 18, 0, Math.PI * 2);
  ctx.fillStyle = "#e5e7eb";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#1f2937";
  ctx.stroke();

  const needleAngle = -Math.PI * 0.7 + Math.sin(gameState.time * 0.07) * 0.5;
  ctx.beginPath();
  ctx.moveTo(515, 170);
  ctx.lineTo(515 + Math.cos(needleAngle) * 13, 170 + Math.sin(needleAngle) * 13);
  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Machine 3: Rotating gear assembly (right)
  const gearX = 785;
  const gearY = 185;
  ctx.fillStyle = "#252b34";
  ctx.fillRect(725, 130, 120, 150);

  ctx.save();
  ctx.translate(gearX, gearY);
  ctx.rotate(gameState.time * 0.025);
  ctx.fillStyle = "#6b7280";
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-5, -34, 10, 68);
  }
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fillStyle = "#4b5563";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fillStyle = "#1f242d";
  ctx.fill();
  ctx.restore();

  // Steam/smoke from vents
  gameState.smokeParticles.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(180, 190, 205, ${p.alpha})`;
    ctx.fill();
  });
}

function drawWarningSigns() {
  const signs = [
    { x: 295, y: 120, label: "CAUTION" },
    { x: 650, y: 115, label: "DANGER" },
  ];

  signs.forEach((s) => {
    // Sign plate
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(s.x, s.y, 68, 42);
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 2;
    ctx.strokeRect(s.x, s.y, 68, 42);

    // Warning triangle
    ctx.fillStyle = "#111827";
    ctx.beginPath();
    ctx.moveTo(s.x + 34, s.y + 6);
    ctx.lineTo(s.x + 46, s.y + 24);
    ctx.lineTo(s.x + 22, s.y + 24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#f59e0b";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", s.x + 34, s.y + 22);

    ctx.fillStyle = "#111827";
    ctx.font = "bold 9px sans-serif";
    ctx.fillText(s.label, s.x + 34, s.y + 36);
  });
}

function drawConveyorBelt(width) {
  const beltY = 266;
  const beltH = 22;

  // Support legs
  ctx.fillStyle = "#181c23";
  for (let lx = 60; lx < width; lx += 160) {
    ctx.fillRect(lx, beltY + beltH, 10, 24);
  }

  // Belt body
  ctx.fillStyle = "#14171d";
  ctx.fillRect(0, beltY, width, beltH);
  ctx.fillStyle = "#374151";
  ctx.fillRect(0, beltY, width, 4);
  ctx.fillRect(0, beltY + beltH - 4, width, 4);

  // Moving rollers
  const rollerStep = 36;
  const rollerOffset = (gameState.time * 1.5) % rollerStep;
  ctx.fillStyle = "#6b7280";
  for (let rx = -rollerStep + rollerOffset; rx < width + rollerStep; rx += rollerStep) {
    ctx.beginPath();
    ctx.arc(rx, beltY + beltH / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Moving crates on conveyor
  const crateStep = 210;
  const crateOffset = (gameState.time * 1.5) % crateStep;
  for (let cx = -crateStep + crateOffset; cx < width + crateStep; cx += crateStep) {
    ctx.fillStyle = "#b45309";
    ctx.fillRect(cx, beltY - 22, 30, 22);
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, beltY - 22, 30, 22);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(cx + 4, beltY - 17, 22, 4);
  }
}

function drawMetalFloor(width, height) {
  // Brushed metal floor
  const floorGrad = ctx.createLinearGradient(0, 310, 0, height);
  floorGrad.addColorStop(0, "#333944");
  floorGrad.addColorStop(1, "#22262e");
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 310, width, height - 310);

  // Metal floor plate seams
  ctx.strokeStyle = "rgba(17, 24, 39, 0.55)";
  ctx.lineWidth = 2;
  const plateStep = 120;
  const plateOffset = gameState.scrollOffset % plateStep;
  for (let x = -plateStep + plateOffset; x < width + plateStep; x += plateStep) {
    ctx.beginPath();
    ctx.moveTo(x, 322);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  // Hazard stripe curb along top of track
  const stripeWidth = 40;
  const offset = gameState.scrollOffset % (stripeWidth * 2);
  for (let x = -stripeWidth * 2 + offset; x < width + stripeWidth; x += stripeWidth * 2) {
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(x, 310, stripeWidth, 12);
    ctx.fillStyle = "#181b22";
    ctx.fillRect(x + stripeWidth, 310, stripeWidth, 12);
  }

  // Track lane dashes
  ctx.fillStyle = "rgba(226, 232, 240, 0.45)";
  const dashStep = 80;
  const dashOffset = gameState.scrollOffset % dashStep;
  for (let x = -dashStep + dashOffset; x < width + dashStep; x += dashStep) {
    ctx.fillRect(x, 425, 42, 6);
  }
}

function drawFactoryBackground() {
  const { width, height } = canvas;
  drawFactoryWalls(width);
  drawOverheadLights(width);
  drawMachines();
  drawWarningSigns();
  drawConveyorBelt(width);
  drawMetalFloor(width, height);
}

function drawFloorConveyors() {
  floorConveyors.forEach((belt) => {
    // Belt frame
    ctx.fillStyle = "#181c24";
    ctx.fillRect(belt.x - 4, belt.y - 4, belt.width + 8, belt.height + 8);

    // Belt surface
    ctx.fillStyle = "#262b35";
    ctx.fillRect(belt.x, belt.y, belt.width, belt.height);

    // Animated directional chevrons
    ctx.save();
    ctx.beginPath();
    ctx.rect(belt.x, belt.y, belt.width, belt.height);
    ctx.clip();

    const step = 28;
    const dir = belt.speed >= 0 ? 1 : -1;
    const offset = ((gameState.time * belt.speed * 1.4) % step + step) % step;

    ctx.strokeStyle = belt.speed >= 0 ? "#22c55e" : "#f59e0b";
    ctx.lineWidth = 3;
    for (let cx = belt.x - step + offset; cx < belt.x + belt.width + step; cx += step) {
      ctx.beginPath();
      ctx.moveTo(cx - 6 * dir, belt.y + 8);
      ctx.lineTo(cx + 6 * dir, belt.y + belt.height / 2);
      ctx.lineTo(cx - 6 * dir, belt.y + belt.height - 8);
      ctx.stroke();
    }
    ctx.restore();

    // Side rollers
    ctx.fillStyle = "#6b7280";
    ctx.fillRect(belt.x - 4, belt.y, 4, belt.height);
    ctx.fillRect(belt.x + belt.width, belt.y, 4, belt.height);
  });
}

const difficultyConfig = {
  1: { pressFrequency: 1.0, armFrequency: 1.0, conveyorMultiplier: 1.0 },
  2: { pressFrequency: 1.25, armFrequency: 1.25, conveyorMultiplier: 1.15 },
};

function getDifficulty() {
  return difficultyConfig[gameState.level] || difficultyConfig[1];
}

function updatePresses(dt = 1) {
  const { pressFrequency } = getDifficulty();
  industrialPresses.forEach((press) => {
    press.phase += press.speed * pressFrequency * dt;
    // Smooth cycle between raised (220) and lowered (press.hitFloorY)
    const cycle = (Math.sin(press.phase) + 1) / 2;
    const slam = Math.pow(cycle, 3);
    press.y = 220 + slam * (press.hitFloorY - 220);
    press.isWarning = cycle > 0.55 && cycle < 0.92;
    press.isActive = slam > 0.78;
  });
}

function drawPresses() {
  industrialPresses.forEach((press) => {
    const floorZoneY = press.hitFloorY + 18;

    // Floor warning indicator
    if (press.isWarning || press.isActive) {
      const pulse = 0.35 + Math.abs(Math.sin(gameState.time * 0.25)) * 0.45;
      ctx.fillStyle = press.isActive
        ? `rgba(239, 68, 68, ${pulse})`
        : `rgba(245, 158, 11, ${pulse})`;
      ctx.fillRect(press.x - 4, floorZoneY - 12, press.width + 8, 28);

      ctx.strokeStyle = press.isActive ? "#ef4444" : "#f59e0b";
      ctx.lineWidth = 2;
      ctx.strokeRect(press.x - 4, floorZoneY - 12, press.width + 8, 28);
    }

    // Overhead press housing
    ctx.fillStyle = "#1f242d";
    ctx.fillRect(press.x - 6, 195, press.width + 12, 30);

    // Warning beacon on housing
    ctx.beginPath();
    ctx.arc(press.x + press.width / 2, 192, 6, 0, Math.PI * 2);
    ctx.fillStyle = press.isActive
      ? "#ef4444"
      : press.isWarning
      ? "#fbbf24"
      : "#4b5563";
    ctx.fill();

    // Hydraulic shaft
    ctx.fillStyle = "#9ca3af";
    ctx.fillRect(press.x + press.width / 2 - 8, 225, 16, press.y - 225);

    // Heavy press head
    ctx.fillStyle = "#374151";
    ctx.fillRect(press.x, press.y, press.width, 28);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(press.x, press.y + 22, press.width, 6);
  });
}

function applyDamage(knockVx, knockVy) {
  player.hitFlash = 50;
  player.vx = knockVx;
  player.vy = knockVy;
  gameState.lives = Math.max(0, gameState.lives - 1);

  if (gameState.lives <= 0) {
    gameState.gameOver = true;
    finalScoreEl.textContent = `Score: ${Math.floor(gameState.score)} | Distance: ${Math.floor(gameState.distance)}m`;
    gameOverScreen.classList.remove("hidden");
  }
}

function checkPressCollisions() {
  if (player.hitFlash > 0) {
    player.hitFlash -= 1;
    return;
  }

  industrialPresses.forEach((press) => {
    if (!press.isActive) return;

    const pressBox = {
      x: press.x,
      y: press.y,
      w: press.width,
      h: 28,
    };

    const overlaps =
      player.x < pressBox.x + pressBox.w &&
      player.x + player.width > pressBox.x &&
      player.y < pressBox.y + pressBox.h &&
      player.y + player.height > pressBox.y;

    if (overlaps) {
      applyDamage(-6, player.y < press.hitFloorY ? -4 : 4);
    }
  });
}

function updateRoboticArms(dt = 1) {
  const { armFrequency } = getDifficulty();
  roboticArms.forEach((arm) => {
    arm.phase += arm.speed * armFrequency * dt;
    const baseAngle = arm.inverted
      ? -Math.PI / 2 + Math.sin(arm.phase) * 0.75
      : Math.PI / 2 + Math.sin(arm.phase) * 0.75;
    const elbowAngle = baseAngle + Math.cos(arm.phase * 1.4) * 0.65;

    arm.jointX = arm.baseX + Math.cos(baseAngle) * arm.len1;
    arm.jointY = arm.baseY + Math.sin(baseAngle) * arm.len1;
    arm.clawX = arm.jointX + Math.cos(elbowAngle) * arm.len2;
    arm.clawY = arm.jointY + Math.sin(elbowAngle) * arm.len2;
  });
}

function drawRoboticArms() {
  roboticArms.forEach((arm) => {
    // Base pedestal
    ctx.fillStyle = "#1f242d";
    ctx.beginPath();
    ctx.arc(arm.baseX, arm.baseY, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Upper arm segment
    ctx.strokeStyle = "#4b5563";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(arm.baseX, arm.baseY);
    ctx.lineTo(arm.jointX, arm.jointY);
    ctx.stroke();

    // Forearm segment
    ctx.strokeStyle = "#9ca3af";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(arm.jointX, arm.jointY);
    ctx.lineTo(arm.clawX, arm.clawY);
    ctx.stroke();

    // Elbow joint
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(arm.jointX, arm.jointY, 6, 0, Math.PI * 2);
    ctx.fill();

    // Hazard claw / gripper head
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(arm.clawX, arm.clawY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

function checkArmCollisions() {
  if (player.hitFlash > 0) return;

  const px = player.x + player.width / 2;
  const py = player.y + player.height / 2;

  roboticArms.forEach((arm) => {
    const dx = px - arm.clawX;
    const dy = py - arm.clawY;
    const dist = Math.hypot(dx, dy);

    if (dist < 34) {
      applyDamage(dx >= 0 ? 5.5 : -5.5, dy >= 0 ? 4.5 : -4.5);
    }
  });
}

function updateMovingBlockers(dt = 1) {
  movingBlockers.forEach((b) => {
    b.y += b.vy * dt;
    if (b.y <= b.minY) {
      b.y = b.minY;
      b.vy = Math.abs(b.vy);
    } else if (b.y >= b.maxY) {
      b.y = b.maxY;
      b.vy = -Math.abs(b.vy);
    }
  });
}

function drawMovingBlockers() {
  movingBlockers.forEach((b) => {
    ctx.fillStyle = "#334155";
    ctx.fillRect(b.x, b.y, b.width, b.height);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.width, b.height);

    // Hazard stripe on blocker
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(b.x + 4, b.y + b.height / 2 - 4, b.width - 8, 8);
  });
}

function checkBlockerCollisions() {
  if (player.hitFlash > 0) return;

  movingBlockers.forEach((b) => {
    const overlaps =
      player.x < b.x + b.width &&
      player.x + player.width > b.x &&
      player.y < b.y + b.height &&
      player.y + player.height > b.y;

    if (overlaps) {
      applyDamage(player.x < b.x ? -6 : 6, player.vy >= 0 ? -3 : 3);
    }
  });
}

function updatePlayer(dt = 1) {
  if (!gameState.started) {
    // Gentle idle hover/engine vibration on start screen
    player.wheelAngle += 0.08 * dt;
    return;
  }

  let inputX = 0;
  let inputY = 0;
  if (keys.ArrowUp || keys.KeyW) inputY -= 1;
  if (keys.ArrowDown || keys.KeyS) inputY += 1;
  if (keys.ArrowLeft || keys.KeyA) inputX -= 1;
  if (keys.ArrowRight || keys.KeyD) inputX += 1;

  // Normalize diagonal input for consistent speed
  if (inputX !== 0 && inputY !== 0) {
    const inv = 1 / Math.SQRT2;
    inputX *= inv;
    inputY *= inv;
  }

  player.vx += inputX * player.accel * dt;
  player.vy += inputY * player.accel * dt;

  const damping = Math.pow(player.friction, dt);
  player.vx *= damping;
  player.vy *= damping;

  // Clamp to maxSpeed
  const currentSpeed = Math.hypot(player.vx, player.vy);
  if (currentSpeed > player.maxSpeed) {
    const scale = player.maxSpeed / currentSpeed;
    player.vx *= scale;
    player.vy *= scale;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Apply conveyor belt push when player is on a floor belt
  const { conveyorMultiplier } = getDifficulty();
  const playerCenterX = player.x + player.width / 2;
  const playerBottomY = player.y + player.height;
  floorConveyors.forEach((belt) => {
    if (
      playerCenterX >= belt.x &&
      playerCenterX <= belt.x + belt.width &&
      playerBottomY >= belt.y &&
      playerBottomY <= belt.y + belt.height + 16
    ) {
      player.x += belt.speed * conveyorMultiplier * dt;
    }
  });

  // Clamp player within the metal floor racing track
  const minX = 40;
  const maxX = canvas.width - player.width - 30;
  const minY = 336;
  const maxY = canvas.height - player.height - 16;

  if (player.x < minX) {
    player.x = minX;
    player.vx = 0;
  } else if (player.x > maxX) {
    player.x = maxX;
    player.vx = 0;
  }

  if (player.y < minY) {
    player.y = minY;
    player.vy = 0;
  } else if (player.y > maxY) {
    player.y = maxY;
    player.vy = 0;
  }

  player.tilt = player.vy * 0.035;
  player.wheelAngle += 0.25 + player.vx * 0.03;
}

function drawWheel(wx, wy, radius) {
  ctx.save();
  ctx.translate(wx, wy);
  ctx.rotate(player.wheelAngle);

  // Tire
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#111827";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#4b5563";
  ctx.stroke();

  // Rim & spokes
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = "#9ca3af";
  ctx.fill();

  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(radius * 0.55, 0);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPlayer() {
  const bounce = Math.sin(gameState.time * 0.25) * 1.2;

  if (player.hitFlash > 0 && Math.floor(player.hitFlash / 4) % 2 === 0) {
    return;
  }

  ctx.save();
  ctx.translate(player.x + player.width / 2, player.y + player.height / 2 + bounce);
  ctx.rotate(player.tilt);

  // Ground shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 22 - bounce, 44, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Exhaust flame when active
  if (gameState.started) {
    const flameLen = 14 + Math.random() * 10 + Math.max(0, player.vx) * 2;
    const flameGrad = ctx.createLinearGradient(-46, 4, -46 - flameLen, 4);
    flameGrad.addColorStop(0, "#fef08a");
    flameGrad.addColorStop(0.5, "#f97316");
    flameGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.moveTo(-44, 0);
    ctx.lineTo(-44 - flameLen, 5);
    ctx.lineTo(-44, 10);
    ctx.closePath();
    ctx.fill();
  }

  // Rear spoiler
  ctx.fillStyle = "#1f2937";
  ctx.fillRect(-44, -18, 12, 6);
  ctx.fillRect(-38, -12, 5, 10);

  // Main racer chassis
  const bodyGrad = ctx.createLinearGradient(-42, -14, 46, 14);
  bodyGrad.addColorStop(0, "#ea580c");
  bodyGrad.addColorStop(0.6, "#f59e0b");
  bodyGrad.addColorStop(1, "#fbbf24");
  ctx.fillStyle = bodyGrad;

  ctx.beginPath();
  ctx.moveTo(-42, 10);
  ctx.lineTo(-42, -6);
  ctx.lineTo(-18, -14);
  ctx.lineTo(20, -14);
  ctx.lineTo(44, -2);
  ctx.lineTo(46, 10);
  ctx.closePath();
  ctx.fill();

  // Racing stripe
  ctx.fillStyle = "#181b22";
  ctx.fillRect(-32, -2, 68, 5);

  // Cockpit / windshield
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.moveTo(-10, -12);
  ctx.lineTo(14, -12);
  ctx.lineTo(22, -4);
  ctx.lineTo(-14, -4);
  ctx.closePath();
  ctx.fill();

  // Headlight glow
  ctx.fillStyle = "#fef08a";
  ctx.fillRect(42, -2, 5, 6);
  const beamGrad = ctx.createLinearGradient(47, 1, 130, 1);
  beamGrad.addColorStop(0, "rgba(254, 240, 138, 0.35)");
  beamGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(47, -2);
  ctx.lineTo(130, -16);
  ctx.lineTo(130, 18);
  ctx.lineTo(47, 4);
  ctx.closePath();
  ctx.fill();

  // Wheels
  drawWheel(-26, 12, 12);
  drawWheel(26, 12, 12);

  ctx.restore();
}

function drawFinishGate() {
  // Checkered finish line strip
  const sq = 16;
  for (let row = 0; row < finishGate.height / sq; row++) {
    for (let col = 0; col < 2; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? "#f8fafc" : "#111827";
      ctx.fillRect(
        finishGate.x + col * sq,
        finishGate.y + row * sq,
        sq,
        sq
      );
    }
  }

  // Finish banner
  ctx.fillStyle = "#22c55e";
  ctx.fillRect(finishGate.x - 10, finishGate.y - 26, 52, 20);
  ctx.fillStyle = "#111827";
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FINISH", finishGate.x + 16, finishGate.y - 12);
}

function drawCheckpoints() {
  gameState.checkpoints.forEach((cp) => {
    ctx.save();
    ctx.strokeStyle = cp.reached ? "rgba(34, 197, 94, 0.55)" : "rgba(56, 189, 248, 0.55)";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(cp.x, 322);
    ctx.lineTo(cp.x, 530);
    ctx.stroke();
    ctx.restore();
  });
}

function checkCheckpoints() {
  gameState.checkpoints.forEach((cp) => {
    if (!cp.reached && player.x + player.width / 2 >= cp.x) {
      cp.reached = true;
      gameState.score += 100;
    }
  });
}

function checkFinishGate() {
  if (player.x + player.width >= finishGate.x + 12) {
    gameState.score += 500 + gameState.lives * 100;
    gameState.levelComplete = true;
    if (gameState.level === 1) {
      winScreen.classList.remove("hidden");
    } else {
      victoryScoreEl.textContent = `Final Score: ${Math.floor(gameState.score)}`;
      victoryScreen.classList.remove("hidden");
    }
  }
}

function drawHUD() {
  if (!gameState.started) return;

  ctx.save();
  // Top HUD bar
  ctx.fillStyle = "rgba(15, 18, 23, 0.8)";
  ctx.fillRect(16, 12, canvas.width - 32, 42);
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 12, canvas.width - 32, 42);

  ctx.font = "bold 14px sans-serif";
  ctx.textAlign = "left";

  // Player status & lives
  const statusText = player.hitFlash > 0 ? "HIT!" : "READY";
  ctx.fillStyle = player.hitFlash > 0 ? "#ef4444" : "#22c55e";
  ctx.fillText(`STATUS: ${statusText}`, 28, 38);

  ctx.fillStyle = "#f4f4f6";
  ctx.fillText(`LIVES: ${"♥ ".repeat(gameState.lives).trim()}`, 155, 38);

  // Score
  ctx.fillStyle = "#38bdf8";
  ctx.fillText(`SCORE: ${Math.floor(gameState.score)}`, 290, 38);

  // Timer
  if (gameState.timeLeft === null) {
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("TIME: NO LIMIT", 435, 38);
  } else {
    ctx.fillStyle = gameState.timeLeft <= 5 ? "#ef4444" : "#fbbf24";
    ctx.fillText(`TIME: ${Math.max(0, gameState.timeLeft).toFixed(1)}s`, 435, 38);
  }

  // Level
  ctx.fillStyle = "#fbbf24";
  ctx.textAlign = "right";
  ctx.fillText(gameState.levelName, canvas.width - 28, 38);
  ctx.restore();
}

function resetGame(levelNum = gameState.level) {
  loadLevel(levelNum);
  gameState.lives = 3;
  gameState.timeLeft = levelNum === 2 ? 25 : null;
  gameState.score = 0;
  gameState.distance = 0;
  gameState.gameOver = false;
  gameState.levelComplete = false;
  gameState.paused = false;
  gameState.started = true;
  gameState.checkpoints.forEach((cp) => {
    cp.reached = false;
  });
  player.x = 140;
  player.y = 410;
  player.vx = 0;
  player.vy = 0;
  player.hitFlash = 0;
  gameOverScreen.classList.add("hidden");
  winScreen.classList.add("hidden");
  pauseScreen.classList.add("hidden");
  victoryScreen.classList.add("hidden");
}

let lastTimestamp = 0;

function renderLoop(timestamp = 0) {
  const rawDt = lastTimestamp ? (timestamp - lastTimestamp) / 16.6667 : 1;
  const dt = Math.min(rawDt, 2.5);
  lastTimestamp = timestamp;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!gameState.paused && !gameState.gameOver && !gameState.levelComplete) {
    gameState.time += dt;
    updateSmoke();
    updatePresses(dt);
    updateRoboticArms(dt);
    updateMovingBlockers(dt);
    updatePlayer(dt);
    if (gameState.started) {
      checkPressCollisions();
      checkArmCollisions();
      checkBlockerCollisions();
      checkCheckpoints();
      checkFinishGate();
      gameState.scrollOffset -= 4 * dt;
      gameState.distance += 0.15 * dt;
      if (player.hitFlash === 0) {
        gameState.score += 0.25 * dt;
      }
      if (gameState.timeLeft !== null) {
        gameState.timeLeft -= dt / 60;
        if (gameState.timeLeft <= 0) {
          gameState.timeLeft = 0;
          gameState.gameOver = true;
          finalScoreEl.textContent = `Time's Up! Score: ${Math.floor(gameState.score)}`;
          gameOverScreen.classList.remove("hidden");
        }
      }
    }
  }

  drawFactoryBackground();
  drawFloorConveyors();
  drawCheckpoints();
  drawFinishGate();
  drawMovingBlockers();
  drawPlayer();
  drawPresses();
  drawRoboticArms();
  drawHUD();
  requestAnimationFrame(renderLoop);
}

startBtn.addEventListener("click", () => {
  gameState.started = true;
  startScreen.classList.add("hidden");
});

restartBtn.addEventListener("click", () => resetGame(gameState.level));
pauseRestartBtn.addEventListener("click", () => resetGame(gameState.level));
resumeBtn.addEventListener("click", togglePause);
nextLevelBtn.addEventListener("click", () => resetGame(2));
victoryReplayBtn.addEventListener("click", () => resetGame(1));

initSmoke();
requestAnimationFrame(renderLoop);
