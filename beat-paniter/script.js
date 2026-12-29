const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const gameState = {
  width: 0,
  height: 0,
  lastTime: 0,
  isRunning: false,
};

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  gameState.width = width;
  gameState.height = height;
}

function update(deltaTime) {
  // Game logic updates will go here
  void deltaTime;
}

function render() {
  ctx.fillStyle = "#12121c";
  ctx.fillRect(0, 0, gameState.width, gameState.height);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 24px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    "Beat Painter — Canvas Initialized",
    gameState.width / 2,
    gameState.height / 2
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
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  gameState.isRunning = true;
  gameState.lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

initGame();
