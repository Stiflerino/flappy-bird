const game = document.getElementById('game');
const birdEl = document.getElementById('bird');
const scoreEl = document.getElementById('score');
const bestScoreEl = document.getElementById('bestScore');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOver');
const restartBtn = document.getElementById('restartBtn');
const STORAGE_KEY = 'flappy-best-score';

let gameWidth = 420;
let gameHeight = 640;
const BIRD_SIZE = 36;
const GRAVITY = 1500;
const JUMP_VELOCITY = -520;
const PIPE_WIDTH = 56;
const PIPE_GAP = 160;
const PIPE_SPEED = 180;

let birdY = 250;
let birdVelocity = 0;
let pipes = [];
let score = 0;
let bestScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
let isRunning = false;
let isGameOver = false;
let lastTime = 0;
let spawnTimer = 0;

function syncGameSize() {
  const rect = game.getBoundingClientRect();
  gameWidth = rect.width;
  gameHeight = rect.height;
}

function resetGame() {
  birdY = 250;
  birdVelocity = 0;
  pipes = [];
  score = 0;
  isRunning = false;
  isGameOver = false;
  lastTime = 0;
  spawnTimer = 0;
  scoreEl.textContent = '0';
  bestScoreEl.textContent = `Best: ${bestScore}`;
  gameOverScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
  birdEl.style.top = `${birdY}px`;
  birdEl.style.transform = 'rotate(0deg)';
  birdEl.classList.remove('jump');
  document.querySelectorAll('.pipe-group').forEach((pipeGroup) => pipeGroup.remove());
}

function startGame() {
  resetGame();
  isRunning = true;
  startScreen.classList.add('hidden');
  isGameOver = false;
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function jumpBird() {
  if (isGameOver) {
    startGame();
    return;
  }

  if (!isRunning) {
    startGame();
    return;
  }

  birdVelocity = JUMP_VELOCITY;
  birdEl.classList.remove('jump');
  void birdEl.offsetWidth;
  birdEl.classList.add('jump');
  window.setTimeout(() => birdEl.classList.remove('jump'), 140);
}

function createPipe() {
  syncGameSize();
  const pipeTopHeight = 70 + Math.random() * 180;
  const pipeBottomHeight = gameHeight - pipeTopHeight - PIPE_GAP - 120;

  const pipeGroup = document.createElement('div');
  pipeGroup.className = 'pipe-group';
  pipeGroup.style.left = `${gameWidth}px`;
  pipeGroup.dataset.passed = 'false';

  const topPipe = document.createElement('div');
  topPipe.className = 'pipe';
  topPipe.style.height = `${pipeTopHeight}px`;
  topPipe.style.top = '0px';
  topPipe.style.left = '0px';

  const bottomPipe = document.createElement('div');
  bottomPipe.className = 'pipe';
  bottomPipe.style.height = `${pipeBottomHeight}px`;
  bottomPipe.style.bottom = '0px';
  bottomPipe.style.left = '0px';

  pipeGroup.appendChild(topPipe);
  pipeGroup.appendChild(bottomPipe);
  game.appendChild(pipeGroup);

  pipes.push({ element: pipeGroup, top: topPipe, bottom: bottomPipe });
}

function checkCollision() {
  const birdRect = birdEl.getBoundingClientRect();
  const gameRect = game.getBoundingClientRect();
  const birdLeft = birdRect.left - gameRect.left;
  const birdRight = birdRect.right - gameRect.left;
  const birdTop = birdRect.top - gameRect.top;
  const birdBottom = birdRect.bottom - gameRect.top;

  if (birdTop <= 0 || birdBottom >= gameHeight - 10) {
    return true;
  }

  return pipes.some((pipe) => {
    const topPipeRect = pipe.top.getBoundingClientRect();
    const bottomPipeRect = pipe.bottom.getBoundingClientRect();

    const topPipeLeft = topPipeRect.left - gameRect.left;
    const topPipeRight = topPipeRect.right - gameRect.left;
    const bottomPipeLeft = bottomPipeRect.left - gameRect.left;
    const bottomPipeRight = bottomPipeRect.right - gameRect.left;

    const topCollision = birdRight > topPipeLeft && birdLeft < topPipeRight && birdTop < topPipeRect.bottom - gameRect.top;
    const bottomCollision = birdRight > bottomPipeLeft && birdLeft < bottomPipeRight && birdBottom > bottomPipeRect.top - gameRect.top;

    return topCollision || bottomCollision;
  });
}

function updateScore() {
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(STORAGE_KEY, String(bestScore));
    bestScoreEl.textContent = `Best: ${bestScore}`;
  }
}

function updatePipes(dt) {
  spawnTimer += dt;
  if (spawnTimer > 1.35) {
    createPipe();
    spawnTimer = 0;
  }

  pipes.forEach((pipe) => {
    const pipePosition = parseFloat(pipe.element.style.left || `${GAME_WIDTH}px`);
    const newPosition = pipePosition - PIPE_SPEED * dt;
    pipe.element.style.left = `${newPosition}px`;

    if (newPosition + PIPE_WIDTH < 90 && pipe.element.dataset.passed === 'false') {
      pipe.element.dataset.passed = 'true';
      score += 1;
      scoreEl.textContent = `${score}`;
      updateScore();
    }
  });

  pipes = pipes.filter((pipe) => {
    const pipePosition = parseFloat(pipe.element.style.left || `${GAME_WIDTH}px`);
    return pipePosition + PIPE_WIDTH > -10;
  });
}

function loop(timestamp) {
  if (!isRunning) {
    return;
  }

  const dt = Math.min(0.03, (timestamp - lastTime) / 1000);
  lastTime = timestamp;

  birdVelocity += GRAVITY * dt;
  birdY += birdVelocity * dt;
  birdEl.style.top = `${birdY}px`;
  birdEl.style.transform = `rotate(${Math.max(-30, Math.min(25, birdVelocity / 18))}deg)`;

  updatePipes(dt);

  if (checkCollision()) {
    isRunning = false;
    isGameOver = true;
    gameOverScreen.classList.remove('hidden');
    return;
  }

  requestAnimationFrame(loop);
}

function handlePointerDown() {
  jumpBird();
}

game.addEventListener('pointerdown', handlePointerDown);
document.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    jumpBird();
  }
});

restartBtn.addEventListener('click', () => {
  startGame();
});

resetGame();
