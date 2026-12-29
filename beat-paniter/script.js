const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Logical scene dimensions (16:9 coordinate system)
const SCENE_WIDTH = 960;
const SCENE_HEIGHT = 540;
const ASPECT_RATIO = SCENE_WIDTH / SCENE_HEIGHT;

const gameState = {
  sceneWidth: SCENE_WIDTH,
  sceneHeight: SCENE_HEIGHT,
  scale: 1,
  lastTime: 0,
  isRunning: false,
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

  // Center coordinate axes
  ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
  ctx.beginPath();
  ctx.moveTo(SCENE_WIDTH / 2, 0);
  ctx.lineTo(SCENE_WIDTH / 2, SCENE_HEIGHT);
  ctx.moveTo(0, SCENE_HEIGHT / 2);
  ctx.lineTo(SCENE_WIDTH, SCENE_HEIGHT / 2);
  ctx.stroke();
}

function update(deltaTime) {
  // Game logic updates will go here
  void deltaTime;
}

function render() {
  drawBackgroundGrid();

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 24px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `Beat Painter — Scene (${SCENE_WIDTH} × ${SCENE_HEIGHT})`,
    SCENE_WIDTH / 2,
    SCENE_HEIGHT / 2
  );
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
  window.addEventListener("resize", () => {
    configureCanvas();
    render();
  });

  gameState.isRunning = true;
  gameState.lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

initGame();
