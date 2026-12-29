const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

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

// Rhythm configuration
const BPM = 100;
const BEAT_INTERVAL = 60 / BPM; // seconds per beat
const TIMING_WINDOW = 0.16; // +/- seconds around a beat considered "on beat"

let audioCtx = null;

const gameState = {
  sceneWidth: SCENE_WIDTH,
  sceneHeight: SCENE_HEIGHT,
  scale: 1,
  lastTime: 0,
  isRunning: false,
  tiles: [],
  matchedCount: 0,
  patternComplete: false,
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

function playPaintSound(onBeat) {
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(onBeat ? 880 : 240, now);
  osc.frequency.exponentialRampToValueAtTime(onBeat ? 1174 : 180, now + 0.12);

  gain.gain.setValueAtTime(onBeat ? 0.18 : 0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + 0.14);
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

  // Map logical scene coordinates (0..SCENE_WIDTH, 0..SCENE_HEIGHT) to physical pixels
  const scaleX = canvas.width / SCENE_WIDTH;
  const scaleY = canvas.height / SCENE_HEIGHT;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

  gameState.scale = displayWidth / SCENE_WIDTH;
}

function createTileGrid() {
  const { rows, cols, tileSize, gap } = GRID_CONFIG;
  const totalWidth = cols * tileSize + (cols - 1) * gap;
  const totalHeight = rows * tileSize + (rows - 1) * gap;
  const startX = (SCENE_WIDTH - totalWidth) / 2;
  const startY = (SCENE_HEIGHT - totalHeight) / 2 + 20;

  const tiles = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = startX + col * (tileSize + gap);
      const y = startY + row * (tileSize + gap);
      const targetColor = TILE_COLORS[(row + col) % TILE_COLORS.length];

      tiles.push({
        row,
        col,
        x,
        y,
        size: tileSize,
        targetColor,
        currentColor: null,
        matched: false,
      });
    }
  }

  gameState.tiles = tiles;
  gameState.matchedCount = 0;
  gameState.patternComplete = false;
}

function getSceneCoordinates(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * SCENE_WIDTH,
    y: ((clientY - rect.top) / rect.height) * SCENE_HEIGHT,
  };
}

function isNearBeat() {
  const distanceToNext = BEAT_INTERVAL - gameState.beatTimer;
  const distanceToPrev = gameState.beatTimer;
  return Math.min(distanceToNext, distanceToPrev) <= TIMING_WINDOW;
}

function handlePointerDown(event) {
  initAudio();

  if (gameState.patternComplete) {
    createTileGrid();
    render();
    return;
  }

  const { x, y } = getSceneCoordinates(event.clientX, event.clientY);

  for (const tile of gameState.tiles) {
    const insideX = x >= tile.x && x <= tile.x + tile.size;
    const insideY = y >= tile.y && y <= tile.y + tile.size;

    if (insideX && insideY) {
      const onBeat = isNearBeat();
      playPaintSound(onBeat);

      if (onBeat) {
        if (!tile.matched) {
          tile.currentColor = tile.targetColor;
          tile.matched = true;
          gameState.matchedCount += 1;
        }
        gameState.feedbackText =
          gameState.matchedCount === gameState.tiles.length
            ? "PATTERN COMPLETE!"
            : "ON BEAT!";
        gameState.feedbackColor = "#10b981";
        if (gameState.matchedCount === gameState.tiles.length) {
          gameState.patternComplete = true;
        }
      } else {
        gameState.feedbackText = "OFF BEAT — Wait for pulse";
        gameState.feedbackColor = "#f59e0b";
      }

      gameState.feedbackTimer = 0.65;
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

function drawBeatIndicator() {
  const centerX = SCENE_WIDTH / 2;
  const topY = 36;
  const currentBeatInBar = gameState.beatCount % 4;

  // Pattern progress counter
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 15px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(
    `Painted: ${gameState.matchedCount} / ${gameState.tiles.length}`,
    36,
    topY + 4
  );

  // 4-beat measure dots
  const dotSpacing = 28;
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
  const progress = gameState.beatTimer / BEAT_INTERVAL;

  ctx.fillStyle = "rgba(148, 163, 184, 0.2)";
  ctx.fillRect(centerX - barWidth / 2, topY + 18, barWidth, barHeight);

  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(centerX - barWidth / 2, topY + 18, barWidth * progress, barHeight);

  // Timing feedback label
  if (gameState.feedbackTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, gameState.feedbackTimer * 2);
    ctx.fillStyle = gameState.feedbackColor;
    ctx.font = "700 16px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(gameState.feedbackText, SCENE_WIDTH - 36, topY + 5);
    ctx.restore();
  }
}

function drawTileGrid() {
  const radius = GRID_CONFIG.cornerRadius;

  for (const tile of gameState.tiles) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(tile.x, tile.y, tile.size, tile.size, radius);

    if (tile.matched) {
      ctx.fillStyle = tile.currentColor;
      ctx.shadowColor = tile.currentColor;
      ctx.shadowBlur = 12 + gameState.beatPulse * 10;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(30, 41, 59, 0.85)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = tile.targetColor;
      ctx.stroke();

      // Target color guide dot in the center of unpainted tiles
      ctx.beginPath();
      ctx.arc(
        tile.x + tile.size / 2,
        tile.y + tile.size / 2,
        7,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = tile.targetColor;
      ctx.fill();
    }

    ctx.restore();
  }
}

function update(deltaTime) {
  gameState.beatTimer += deltaTime;

  if (gameState.beatTimer >= BEAT_INTERVAL) {
    gameState.beatTimer -= BEAT_INTERVAL;
    gameState.beatCount += 1;
    gameState.beatPulse = 1;

    const isAccent = gameState.beatCount % 4 === 0;
    playBeatSound(isAccent);
  }

  if (gameState.beatPulse > 0) {
    gameState.beatPulse = Math.max(0, gameState.beatPulse - deltaTime * 4);
  }

  if (gameState.feedbackTimer > 0) {
    gameState.feedbackTimer = Math.max(0, gameState.feedbackTimer - deltaTime);
  }
}

function render() {
  drawBackgroundGrid();
  drawBeatIndicator();
  drawTileGrid();
}

function gameLoop(timestamp) {
  if (!gameState.isRunning) return;

  const deltaTime = (timestamp - gameState.lastTime) / 1000;
  gameState.lastTime = timestamp;

  update(deltaTime);
  render();

  requestAnimationFrame(gameLoop);
}

function initGame() {
  configureCanvas();
  createTileGrid();

  canvas.addEventListener("pointerdown", handlePointerDown);
  window.addEventListener("resize", () => {
    configureCanvas();
    render();
  });

  gameState.isRunning = true;
  gameState.lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

initGame();
