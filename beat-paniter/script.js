const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const gameStage = document.getElementById("gameStage");
const startOverlay = document.getElementById("startOverlay");
const startBtn = document.getElementById("startBtn");

const gameState = {
  width: 0,
  height: 0,
  lastTime: 0,
  isRunning: false,
};

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const rect = gameStage.getBoundingClientRect();
  const width = rect.width;
  const height = rect.height;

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

  if (gameState.isRunning) {
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 22px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "Beat Painter — Game Running",
      gameState.width / 2,
      gameState.height / 2
    );
  }
}

function gameLoop(timestamp) {
  if (!gameState.isRunning) return;

  const deltaTime = (timestamp - gameState.lastTime) / 1000;
  gameState.lastTime = timestamp;

  update(deltaTime);
  render();

  requestAnimationFrame(gameLoop);
}

function startGame() {
  if (gameState.isRunning) return;
  startOverlay.classList.add("hidden");
  gameState.isRunning = true;
  gameState.lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function initGame() {
  resizeCanvas();
  render();
  window.addEventListener("resize", () => {
    resizeCanvas();
    render();
  });
  startBtn.addEventListener("click", startGame);
}

initGame();
