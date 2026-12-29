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

const gameState = {
  sceneWidth: SCENE_WIDTH,
  sceneHeight: SCENE_HEIGHT,
  scale: 1,
  lastTime: 0,
  isRunning: false,
  tiles: [],
  selectedTile: null,
};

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
  const startY = (SCENE_HEIGHT - totalHeight) / 2;

  const tiles = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = startX + col * (tileSize + gap);
      const y = startY + row * (tileSize + gap);
      const color = TILE_COLORS[(row + col) % TILE_COLORS.length];

      tiles.push({
        row,
        col,
        x,
        y,
        size: tileSize,
        color,
        painted: false,
      });
    }
  }

  gameState.tiles = tiles;
}

function getSceneCoordinates(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * SCENE_WIDTH,
    y: ((clientY - rect.top) / rect.height) * SCENE_HEIGHT,
  };
}

function handlePointerDown(event) {
  const { x, y } = getSceneCoordinates(event.clientX, event.clientY);

  for (const tile of gameState.tiles) {
    const insideX = x >= tile.x && x <= tile.x + tile.size;
    const insideY = y >= tile.y && y <= tile.y + tile.size;

    if (insideX && insideY) {
      tile.painted = !tile.painted;
      gameState.selectedTile = tile;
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

function drawTileGrid() {
  const radius = GRID_CONFIG.cornerRadius;

  for (const tile of gameState.tiles) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(tile.x, tile.y, tile.size, tile.size, radius);

    if (tile.painted) {
      ctx.fillStyle = tile.color;
      ctx.shadowColor = tile.color;
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#ffffff";
    } else {
      ctx.fillStyle = "rgba(30, 41, 59, 0.85)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = tile.color;
    }

    ctx.stroke();
    ctx.restore();
  }
}

function update(deltaTime) {
  // Game logic updates will go here
  void deltaTime;
}

function render() {
  drawBackgroundGrid();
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
