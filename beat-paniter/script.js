const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");
const restartBtn = document.getElementById("restartBtn");

// Logical scene dimensions (16:9 coordinate system)
const SCENE_WIDTH = 960;
const SCENE_HEIGHT = 540;
const ASPECT_RATIO = SCENE_WIDTH / SCENE_HEIGHT;

// Tile grid configuration
const GRID_CONFIG = {
  rows: 6,
  cols: 8,
  tileSize: 56,
  gap: 10,
  cornerRadius: 8,
};

const TILE_COLORS = [
  "#38bdf8", // sky blue
  "#a855f7", // violet
  "#ec4899", // pink
  "#f59e0b", // amber
  "#10b981", // emerald
  "#6366f1", // indigo
];

// Predefined ordered tile patterns
const PATTERNS = [
  {
    name: "Level 1: Training",
    bpm: 80,
    perfectWindow: 0.12,
    goodWindow: 0.25,
    timeLimit: null,
    maxMisses: 10,
    hint: "Training Mode (No Time Limit): Tap the glowing tile on the beat!",
    sequence: [
      { row: 2, col: 3, color: "#38bdf8" },
      { row: 2, col: 4, color: "#a855f7" },
      { row: 3, col: 4, color: "#ec4899" },
      { row: 3, col: 3, color: "#10b981" },
    ],
  },
  {
    name: "Level 2: Speed Matrix",
    bpm: 136,
    perfectWindow: 0.05,
    goodWindow: 0.1,
    timeLimit: 45,
    maxMisses: 5,
    hasBlockers: true,
    requireRhythm: true,
    hint: "Level 2 (136 BPM): Tight timing! Maintain rhythm or lose a step.",
    sequence: [
      { row: 0, col: 1, color: "#38bdf8" },
      { row: 1, col: 2, color: "#a855f7" },
      { row: 2, col: 1, color: "#ec4899" },
      { row: 3, col: 2, color: "#f59e0b" },
      { row: 4, col: 3, color: "#10b981" },
      { row: 4, col: 4, color: "#6366f1" },
      { row: 3, col: 5, color: "#f59e0b" },
      { row: 2, col: 6, color: "#ec4899" },
      { row: 1, col: 5, color: "#a855f7" },
      { row: 0, col: 6, color: "#38bdf8" },
      { row: 5, col: 0, color: "#10b981" },
      { row: 5, col: 7, color: "#ec4899" },
    ],
  },
  {
    name: "Diagonal Wave",
    bpm: 100,
    perfectWindow: 0.08,
    goodWindow: 0.16,
    timeLimit: 45,
    maxMisses: 5,
    hint: "Follow the numbered sequence in time with the beat!",
    sequence: [
      { row: 0, col: 0, color: "#38bdf8" },
      { row: 1, col: 1, color: "#a855f7" },
      { row: 2, col: 2, color: "#ec4899" },
      { row: 3, col: 3, color: "#f59e0b" },
      { row: 4, col: 4, color: "#10b981" },
      { row: 5, col: 5, color: "#6366f1" },
    ],
  },
  {
    name: "Crossbeat",
    bpm: 100,
    perfectWindow: 0.08,
    goodWindow: 0.16,
    hint: "Follow the numbered sequence in time with the beat!",
    sequence: [
      { row: 2, col: 3, color: "#ec4899" },
      { row: 2, col: 4, color: "#ec4899" },
      { row: 3, col: 3, color: "#38bdf8" },
      { row: 3, col: 4, color: "#38bdf8" },
      { row: 1, col: 3, color: "#a855f7" },
      { row: 4, col: 4, color: "#10b981" },
    ],
  },
];

// Rhythm configuration
const BPM = 100;
const BEAT_INTERVAL = 60 / BPM;
const PERFECT_WINDOW = 0.08; // +/- 80ms
const GOOD_WINDOW = 0.16; // +/- 160ms

let audioCtx = null;

const gameState = {
  sceneWidth: SCENE_WIDTH,
  sceneHeight: SCENE_HEIGHT,
  scale: 1,
  lastTime: 0,
  isRunning: false,
  isPaused: true,
  hasStarted: false,
  tiles: [],
  blockers: [],
  currentPatternIndex: 0,
  currentStepIndex: 0,
  patternComplete: false,
  gameOver: false,
  loseReason: "",
  levelMisses: 0,
  successCount: 0,
  missCount: 0,
  collisionCount: 0,
  lastCollisionTimer: 0,
  score: 0,
  combo: 0,
  elapsedTime: 0,
  gameStatus: "Playing",
  // Rhythm state
  beatTimer: 0,
  beatCount: 0,
  beatPulse: 0,
  feedbackText: "",
  feedbackColor: "#38bdf8",
  feedbackTimer: 0,
};

function initAudio() {
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function playBeatSound(isAccent) {
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = isAccent ? "triangle" : "sine";
  osc.frequency.setValueAtTime(isAccent ? 660 : 440, now);
  osc.frequency.exponentialRampToValueAtTime(isAccent ? 220 : 180, now + 0.08);

  gain.gain.setValueAtTime(isAccent ? 0.22 : 0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + 0.1);
}

function playPaintSound(success) {
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(success ? 880 : 220, now);
  osc.frequency.exponentialRampToValueAtTime(success ? 1174 : 160, now + 0.12);

  gain.gain.setValueAtTime(success ? 0.18 : 0.1, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + 0.14);
}

function playBackgroundBass(beatIndex) {
  if (!audioCtx) return;

  const bassNotes = [110, 110, 130.81, 146.83]; // A2, A2, C3, D3
  const freq = bassNotes[beatIndex % bassNotes.length];
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + 0.24);
}

function playCompletionSound(isWin) {
  if (!audioCtx) return;

  const notes = isWin ? [523.25, 659.25, 783.99, 1046.5] : [330, 261.63, 196];
  const now = audioCtx.currentTime;

  notes.forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const start = now + idx * 0.09;

    osc.type = isWin ? "sine" : "sawtooth";
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.14, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(start);
    osc.stop(start + 0.2);
  });
}

function configureCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const maxWidth = window.innerWidth * 0.94;
  const maxHeight = window.innerHeight * 0.9;

  let displayWidth = maxWidth;
  let displayHeight = displayWidth / ASPECT_RATIO;

  if (displayHeight > maxHeight) {
    displayHeight = maxHeight;
    displayWidth = displayHeight * ASPECT_RATIO;
  }

  canvas.style.width = `${Math.floor(displayWidth)}px`;
  canvas.style.height = `${Math.floor(displayHeight)}px`;
  canvas.width = Math.floor(displayWidth * dpr);
  canvas.height = Math.floor(displayHeight * dpr);

  const scaleX = canvas.width / SCENE_WIDTH;
  const scaleY = canvas.height / SCENE_HEIGHT;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

  gameState.scale = displayWidth / SCENE_WIDTH;
}

function loadPattern(patternIndex) {
  const { rows, cols, tileSize, gap } = GRID_CONFIG;
  const totalWidth = cols * tileSize + (cols - 1) * gap;
  const totalHeight = rows * tileSize + (rows - 1) * gap;
  const startX = (SCENE_WIDTH - totalWidth) / 2;
  const startY = (SCENE_HEIGHT - totalHeight) / 2 + 20;

  const pattern = PATTERNS[patternIndex % PATTERNS.length];
  const tiles = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = startX + col * (tileSize + gap);
      const y = startY + row * (tileSize + gap);

      const stepIndex = pattern.sequence.findIndex(
        (step) => step.row === row && step.col === col
      );
      const targetColor =
        stepIndex !== -1 ? pattern.sequence[stepIndex].color : null;

      tiles.push({
        row,
        col,
        x,
        y,
        size: tileSize,
        targetColor,
        orderNumber: stepIndex !== -1 ? stepIndex + 1 : null,
        currentColor: null,
        matched: false,
      });
    }
  }

  gameState.tiles = tiles;
  gameState.currentStepIndex = 0;
  gameState.patternComplete = false;
  gameState.gameOver = false;
  gameState.loseReason = "";
  gameState.levelMisses = 0;
  gameState.elapsedTime = 0;
  gameState.gameStatus = "Playing";

  if (pattern.hasBlockers) {
    gameState.blockers = [
      { row: 1, col: 0, dir: 1, speed: 2.2 },
      { row: 3, col: 7, dir: -1, speed: 2.6 },
    ];
  } else {
    gameState.blockers = [];
  }
}

function getGridOrigin() {
  const { tileSize, gap, rows, cols } = GRID_CONFIG;
  const totalWidth = cols * tileSize + (cols - 1) * gap;
  const totalHeight = rows * tileSize + (rows - 1) * gap;
  return {
    startX: (SCENE_WIDTH - totalWidth) / 2,
    startY: (SCENE_HEIGHT - totalHeight) / 2 + 20,
  };
}

function getBlockerBounds(blocker) {
  const { tileSize, gap } = GRID_CONFIG;
  const { startX, startY } = getGridOrigin();
  return {
    x: startX + blocker.col * (tileSize + gap),
    y: startY + blocker.row * (tileSize + gap),
    width: tileSize,
    height: tileSize,
  };
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function isTileCollidingWithBlocker(tile) {
  const tileRect = {
    x: tile.x,
    y: tile.y,
    width: tile.size,
    height: tile.size,
  };
  return gameState.blockers.some((blocker) =>
    rectsOverlap(tileRect, getBlockerBounds(blocker))
  );
}

function getSceneCoordinates(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * SCENE_WIDTH,
    y: ((clientY - rect.top) / rect.height) * SCENE_HEIGHT,
  };
}

function getActivePattern() {
  return PATTERNS[gameState.currentPatternIndex % PATTERNS.length];
}

function getBeatInterval() {
  return 60 / getActivePattern().bpm;
}

function evaluateBeatTiming() {
  const pattern = getActivePattern();
  const beatInterval = getBeatInterval();
  const distanceToNext = beatInterval - gameState.beatTimer;
  const distanceToPrev = gameState.beatTimer;
  const minDistance = Math.min(distanceToNext, distanceToPrev);

  if (minDistance <= pattern.perfectWindow) {
    return { onBeat: true, accuracy: "PERFECT" };
  }
  if (minDistance <= pattern.goodWindow) {
    return { onBeat: true, accuracy: "GOOD" };
  }
  return { onBeat: false, accuracy: "MISS" };
}

function checkPatternCompletion() {
  const pattern = getActivePattern();
  return pattern.sequence.every((step) => {
    const tile = gameState.tiles.find(
      (t) => t.row === step.row && t.col === step.col
    );
    return tile && tile.matched && tile.currentColor === step.color;
  });
}

function handlePointerDown(event) {
  if (gameState.isPaused || !gameState.hasStarted) return;
  initAudio();

  if (gameState.gameOver) {
    loadPattern(gameState.currentPatternIndex);
    render();
    return;
  }

  if (gameState.patternComplete) {
    gameState.currentPatternIndex =
      (gameState.currentPatternIndex + 1) % PATTERNS.length;
    loadPattern(gameState.currentPatternIndex);
    render();
    return;
  }

  const { x, y } = getSceneCoordinates(event.clientX, event.clientY);
  const pattern = PATTERNS[gameState.currentPatternIndex % PATTERNS.length];
  const expectedStep = pattern.sequence[gameState.currentStepIndex];

  for (const tile of gameState.tiles) {
    const insideX = x >= tile.x && x <= tile.x + tile.size;
    const insideY = y >= tile.y && y <= tile.y + tile.size;

    if (insideX && insideY) {
      if (isTileCollidingWithBlocker(tile)) {
        gameState.collisionCount += 1;
        gameState.missCount += 1;
        gameState.levelMisses += 1;
        gameState.combo = 0;
        gameState.lastCollisionTimer = 0.25;
        playPaintSound(false);
        gameState.feedbackText = "COLLISION! Tile blocked";
        gameState.feedbackColor = "#ef4444";
        gameState.feedbackTimer = 0.75;
        if (pattern.maxMisses && gameState.levelMisses >= pattern.maxMisses) {
          gameState.gameOver = true;
          gameState.gameStatus = "Game Over";
          gameState.loseReason = "Too many misses!";
        }
        render();
        break;
      }

      const timing = evaluateBeatTiming();
      const isCorrectTile =
        expectedStep &&
        tile.row === expectedStep.row &&
        tile.col === expectedStep.col;

      if (timing.onBeat && isCorrectTile) {
        tile.currentColor = expectedStep.color;
        tile.matched = true;
        gameState.currentStepIndex += 1;
        gameState.successCount += 1;
        gameState.combo += 1;

        const basePoints = timing.accuracy === "PERFECT" ? 100 : 50;
        const comboBonus = (gameState.combo - 1) * (timing.accuracy === "PERFECT" ? 10 : 5);
        let earned = basePoints + comboBonus;

        playPaintSound(true);

        if (checkPatternCompletion()) {
          earned += 250;
          gameState.patternComplete = true;
          gameState.gameStatus = "Complete";
          gameState.feedbackText = `VICTORY! +${earned}`;
          playCompletionSound(true);
        } else {
          gameState.gameStatus = "Playing";
          gameState.feedbackText = `${timing.accuracy}! +${earned}`;
        }
        gameState.score += earned;
        gameState.feedbackColor =
          timing.accuracy === "PERFECT" ? "#10b981" : "#38bdf8";
      } else if (!timing.onBeat) {
        gameState.missCount += 1;
        gameState.levelMisses += 1;
        gameState.combo = 0;
        playPaintSound(false);

        if (pattern.requireRhythm && gameState.currentStepIndex > 0) {
          gameState.currentStepIndex -= 1;
          const prevStep = pattern.sequence[gameState.currentStepIndex];
          const prevTile = gameState.tiles.find(
            (t) => t.row === prevStep.row && t.col === prevStep.col
          );
          if (prevTile) {
            prevTile.matched = false;
            prevTile.currentColor = null;
          }
          gameState.feedbackText = "RHYTHM LOST! -1 Step";
        } else {
          gameState.feedbackText = "MISS — Off Beat";
        }
        gameState.feedbackColor = "#ef4444";
      } else {
        gameState.missCount += 1;
        gameState.levelMisses += 1;
        gameState.combo = 0;
        playPaintSound(false);
        gameState.feedbackText = `WRONG TILE — Tap #${gameState.currentStepIndex + 1}`;
        gameState.feedbackColor = "#ec4899";
      }

      if (
        !gameState.patternComplete &&
        pattern.maxMisses &&
        gameState.levelMisses >= pattern.maxMisses
      ) {
        gameState.gameOver = true;
        gameState.gameStatus = "Game Over";
        gameState.loseReason = "Too many misses!";
      }

      gameState.feedbackTimer = 0.75;
      render();
      break;
    }
  }
}

function drawBackgroundGrid() {
  const gridSize = 40;

  ctx.fillStyle = "#12121c";
  ctx.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);

  ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= SCENE_WIDTH; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, SCENE_HEIGHT);
    ctx.stroke();
  }

  for (let y = 0; y <= SCENE_HEIGHT; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(SCENE_WIDTH, y);
    ctx.stroke();
  }
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function drawBeatIndicator() {
  const centerX = SCENE_WIDTH / 2;
  const topY = 28;
  const currentBeatInBar = gameState.beatCount % 4;
  const pattern = getActivePattern();
  const levelNum = gameState.currentPatternIndex + 1;
  const correctCount = gameState.currentStepIndex;
  const remainingCount = Math.max(0, pattern.sequence.length - correctCount);

  // Left HUD: Level, Score, Timer
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 14px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(
    `Level: ${levelNum}  |  Score: ${gameState.score}  |  Time: ${formatTime(gameState.elapsedTime)}`,
    28,
    topY
  );

  // Right HUD: Correct, Remaining, Status
  ctx.textAlign = "right";
  ctx.fillText(
    `Correct: ${correctCount}  |  Remaining: ${remainingCount}  |  Status: ${gameState.gameStatus}`,
    SCENE_WIDTH - 28,
    topY
  );

  // Center HUD: 4-beat measure dots
  const dotSpacing = 26;
  const startDotX = centerX - (3 * dotSpacing) / 2;

  for (let i = 0; i < 4; i++) {
    const isActive = i === currentBeatInBar;
    const radius = isActive ? 7 + gameState.beatPulse * 4 : 5;

    ctx.beginPath();
    ctx.arc(startDotX + i * dotSpacing, topY, radius, 0, Math.PI * 2);
    ctx.fillStyle = isActive
      ? i === 0
        ? "#ec4899"
        : "#38bdf8"
      : "rgba(148, 163, 184, 0.3)";
    ctx.fill();
  }

  // Timing progress bar under the beat dots
  const barWidth = 160;
  const barHeight = 4;
  const progress = gameState.beatTimer / getBeatInterval();

  ctx.fillStyle = "rgba(148, 163, 184, 0.2)";
  ctx.fillRect(centerX - barWidth / 2, topY + 16, barWidth, barHeight);

  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(centerX - barWidth / 2, topY + 16, barWidth * progress, barHeight);

  // Training / level hint
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 13px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(pattern.hint, centerX, SCENE_HEIGHT - 18);

  // Timing feedback label
  if (gameState.feedbackTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, gameState.feedbackTimer * 2);
    ctx.fillStyle = gameState.feedbackColor;
    ctx.font = "700 15px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(gameState.feedbackText, SCENE_WIDTH - 28, topY + 24);
    ctx.restore();
  }
}

function drawTileGrid() {
  const radius = GRID_CONFIG.cornerRadius;
  const pattern = PATTERNS[gameState.currentPatternIndex % PATTERNS.length];
  const nextStep = pattern.sequence[gameState.currentStepIndex];

  for (const tile of gameState.tiles) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(tile.x, tile.y, tile.size, tile.size, radius);

    const isNextTarget =
      !gameState.patternComplete &&
      nextStep &&
      tile.row === nextStep.row &&
      tile.col === nextStep.col;

    if (tile.matched) {
      ctx.fillStyle = tile.currentColor;
      ctx.shadowColor = tile.currentColor;
      ctx.shadowBlur = 12 + gameState.beatPulse * 10;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
    } else if (tile.targetColor) {
      ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
      ctx.fill();
      ctx.lineWidth = isNextTarget ? 3 : 2;
      ctx.strokeStyle = isNextTarget ? "#ffffff" : tile.targetColor;
      if (isNextTarget) {
        ctx.shadowColor = tile.targetColor;
        ctx.shadowBlur = 10 + gameState.beatPulse * 10;
      }
      ctx.stroke();

      // Order number inside target tiles
      ctx.fillStyle = tile.targetColor;
      ctx.font = "700 16px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        String(tile.orderNumber),
        tile.x + tile.size / 2,
        tile.y + tile.size / 2
      );
    } else {
      ctx.fillStyle = "rgba(20, 26, 40, 0.65)";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawBlockers() {
  if (gameState.blockers.length === 0) return;

  const { tileSize, gap, cornerRadius } = GRID_CONFIG;
  const totalWidth = GRID_CONFIG.cols * tileSize + (GRID_CONFIG.cols - 1) * gap;
  const totalHeight = GRID_CONFIG.rows * tileSize + (GRID_CONFIG.rows - 1) * gap;
  const startX = (SCENE_WIDTH - totalWidth) / 2;
  const startY = (SCENE_HEIGHT - totalHeight) / 2 + 20;

  for (const blocker of gameState.blockers) {
    const x = startX + blocker.col * (tileSize + gap);
    const y = startY + blocker.row * (tileSize + gap);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, tileSize, tileSize, cornerRadius);
    ctx.fillStyle = "rgba(239, 68, 68, 0.88)";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#fca5a5";
    ctx.stroke();

    // Hazard X mark
    const pad = 14;
    ctx.beginPath();
    ctx.moveTo(x + pad, y + pad);
    ctx.lineTo(x + tileSize - pad, y + tileSize - pad);
    ctx.moveTo(x + tileSize - pad, y + pad);
    ctx.lineTo(x + pad, y + tileSize - pad);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.restore();
  }
}

function update(deltaTime) {
  if (gameState.isPaused || !gameState.hasStarted) return;

  if (!gameState.patternComplete && !gameState.gameOver) {
    gameState.elapsedTime += deltaTime;
    const pattern = getActivePattern();
    if (pattern.timeLimit && gameState.elapsedTime >= pattern.timeLimit) {
      gameState.gameOver = true;
      gameState.gameStatus = "Game Over";
      gameState.loseReason = "Time's up!";
      playCompletionSound(false);
    }
  }

  for (const blocker of gameState.blockers) {
    blocker.col += blocker.dir * blocker.speed * deltaTime;
    if (blocker.col >= GRID_CONFIG.cols - 1) {
      blocker.col = GRID_CONFIG.cols - 1;
      blocker.dir = -1;
    } else if (blocker.col <= 0) {
      blocker.col = 0;
      blocker.dir = 1;
    }
  }
  const beatInterval = getBeatInterval();
  gameState.beatTimer += deltaTime;

  if (gameState.beatTimer >= beatInterval) {
    gameState.beatTimer -= beatInterval;
    gameState.beatCount += 1;
    gameState.beatPulse = 1;

    const isAccent = gameState.beatCount % 4 === 0;
    playBeatSound(isAccent);
    playBackgroundBass(gameState.beatCount);
  }

  if (gameState.beatPulse > 0) {
    gameState.beatPulse = Math.max(0, gameState.beatPulse - deltaTime * 4);
  }

  if (gameState.feedbackTimer > 0) {
    gameState.feedbackTimer = Math.max(0, gameState.feedbackTimer - deltaTime);
  }

  if (gameState.lastCollisionTimer > 0) {
    gameState.lastCollisionTimer = Math.max(
      0,
      gameState.lastCollisionTimer - deltaTime
    );
  }
}

function drawVictoryOverlay() {
  if (!gameState.patternComplete && !gameState.gameOver) return;

  const isWin = gameState.patternComplete;
  const isLevel1 = gameState.currentPatternIndex === 0;
  const totalAttempts = gameState.successCount + gameState.missCount;
  const accuracy =
    totalAttempts > 0
      ? Math.round((gameState.successCount / totalAttempts) * 100)
      : 100;

  ctx.save();
  ctx.fillStyle = "rgba(13, 13, 20, 0.8)";
  ctx.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);

  const cardW = 460;
  const cardH = 210;
  const cardX = (SCENE_WIDTH - cardW) / 2;
  const cardY = (SCENE_HEIGHT - cardH) / 2;

  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 16);
  ctx.fillStyle = "#181828";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = isWin ? "#10b981" : "#ef4444";
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = isWin ? "#10b981" : "#ef4444";
  ctx.font = "800 28px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    isWin
      ? isLevel1
        ? "LEVEL 1 COMPLETE!"
        : "PATTERN COMPLETE!"
      : "GAME OVER",
    SCENE_WIDTH / 2,
    cardY + 56
  );

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "500 16px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    isWin ? "You recreated the target pattern!" : gameState.loseReason,
    SCENE_WIDTH / 2,
    cardY + 95
  );

  ctx.fillStyle = "#38bdf8";
  ctx.font = "600 16px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    `Score: ${gameState.score}   |   Accuracy: ${accuracy}%`,
    SCENE_WIDTH / 2,
    cardY + 132
  );

  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 14px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    isWin
      ? "Tap anywhere to continue to the next level"
      : "Tap anywhere to retry this level",
    SCENE_WIDTH / 2,
    cardY + 174
  );
  ctx.restore();
}

function render() {
  drawBackgroundGrid();
  drawBeatIndicator();
  drawTileGrid();
  drawBlockers();
  drawVictoryOverlay();
}

function gameLoop(timestamp) {
  if (!gameState.isRunning) return;

  const deltaTime = Math.min(0.1, (timestamp - gameState.lastTime) / 1000);
  gameState.lastTime = timestamp;

  update(deltaTime);
  render();

  requestAnimationFrame(gameLoop);
}

function syncControlButtons() {
  startBtn.disabled = gameState.hasStarted;
  pauseBtn.disabled = !gameState.hasStarted || gameState.isPaused;
  resumeBtn.disabled = !gameState.hasStarted || !gameState.isPaused;
}

function startGame() {
  initAudio();
  gameState.hasStarted = true;
  gameState.isPaused = false;
  gameState.gameStatus = "Playing";
  syncControlButtons();
}

function pauseGame() {
  if (!gameState.hasStarted || gameState.isPaused) return;
  gameState.isPaused = true;
  gameState.gameStatus = "Paused";
  if (audioCtx && audioCtx.state === "running") {
    audioCtx.suspend();
  }
  syncControlButtons();
  render();
}

function resumeGame() {
  if (!gameState.hasStarted || !gameState.isPaused) return;
  gameState.isPaused = false;
  gameState.gameStatus = gameState.patternComplete ? "Complete" : "Playing";
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  syncControlButtons();
}

function restartGame() {
  initAudio();
  gameState.score = 0;
  gameState.combo = 0;
  gameState.successCount = 0;
  gameState.missCount = 0;
  gameState.collisionCount = 0;
  gameState.currentPatternIndex = 0;
  gameState.hasStarted = true;
  gameState.isPaused = false;
  loadPattern(0);
  syncControlButtons();
  render();
}

function initGame() {
  configureCanvas();
  loadPattern(gameState.currentPatternIndex);
  gameState.gameStatus = "Ready";
  syncControlButtons();

  canvas.addEventListener("pointerdown", handlePointerDown);
  startBtn.addEventListener("click", startGame);
  pauseBtn.addEventListener("click", pauseGame);
  resumeBtn.addEventListener("click", resumeGame);
  restartBtn.addEventListener("click", restartGame);

  window.addEventListener("resize", () => {
    configureCanvas();
    render();
  });

  gameState.isRunning = true;
  gameState.lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

initGame();
