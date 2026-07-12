//board
let board;
let boardWidth = 360;
let boardHeight = 640;
let context;

// ground settings
let groundHeight = 20;

//bird
let birdWidth = 34;
let birdHeight = 24;
let birdX = boardWidth / 8;
let birdY = boardHeight / 2;
let birdImg;

let bird = {
  x: birdX,
  y: birdY,
  width: birdWidth,
  height: birdHeight
};

//pipes
let pipeArray = [];
let pipeWidth = 64;
let pipeHeight = 512;
let pipeX = boardWidth;
let pipeY = 0;
let topPipeImg;
let bottomPipeImg;

// game physics
let velocityX = -2;     // pipe speed
let velocityY = 0;
let gravity = 0.22;     // gentle fall
let jumpStrength = -4.8; // soft flap

// ── Game state: "start" | "playing" | "over" ──
let gameState = "start";
let score = 0;
let pipeInterval = null;

// on-canvas button bounds for hit-testing
let actionBtnBounds = null;

// sound
let gameOverSound;

// ─────────────────────────────────────────────────────────────────────────────

window.onload = function () {
  board = document.getElementById("board");
  board.height = boardHeight;
  board.width = boardWidth;
  context = board.getContext("2d");

  // load images
  birdImg = new Image();
  birdImg.src = "./flappybird.png";
  topPipeImg = new Image();
  topPipeImg.src = "./toppipe.png";
  bottomPipeImg = new Image();
  bottomPipeImg.src = "./bottompipe.png";

  // load game-over sound
  gameOverSound = new Audio("./yapa yapa.mp3");
  gameOverSound.loop = false;

  // input listeners
  document.addEventListener("keydown", handleKey);
  board.addEventListener("click", handleClick);
  board.addEventListener("touchstart", handleTouch, { passive: false });

  requestAnimationFrame(update);
};

// ─── Input ───────────────────────────────────────────────────────────────────

function handleKey(e) {
  // Only Space triggers anything — no X, no ArrowUp, no Tab
  if (e.code !== "Space") return;
  e.preventDefault();
  handleAction();
}

function handleClick(e) {
  if (gameState === "start" || gameState === "over") {
    // For start/over screens, only accept clicks on the button area
    let rect = board.getBoundingClientRect();
    let scaleX = board.width / rect.width;
    let scaleY = board.height / rect.height;
    let cx = (e.clientX - rect.left) * scaleX;
    let cy = (e.clientY - rect.top) * scaleY;
    if (actionBtnBounds && pointInRect(cx, cy, actionBtnBounds)) {
      handleAction();
    }
  } else {
    // During play, any click = flap
    handleAction();
  }
}

function handleTouch(e) {
  e.preventDefault();
  if (gameState === "start" || gameState === "over") {
    // Any tap on start/over screen triggers the action
    handleAction();
  } else {
    // During play, any tap = flap
    handleAction();
  }
}

function handleAction() {
  if (gameState === "start") {
    startGame();
  } else if (gameState === "playing") {
    velocityY = jumpStrength;
  } else if (gameState === "over") {
    restartGame();
  }
}

function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

// ─── Start / Restart ─────────────────────────────────────────────────────────

function startGame() {
  gameState = "playing";
  velocityY = 0;   // bird hovers at start — no drop until first flap
  actionBtnBounds = null;
  if (pipeInterval) clearInterval(pipeInterval);
  pipeInterval = setInterval(placePipes, 1500);
}

function triggerGameOver() {
  gameState = "over";
  // play the sound
  gameOverSound.currentTime = 0;
  gameOverSound.play().catch(() => {}); // .catch silences autoplay policy errors
}

function restartGame() {
  // stop and reset the sound
  gameOverSound.pause();
  gameOverSound.currentTime = 0;

  bird.y = birdY;
  velocityY = 0;   // bird hovers at restart — no immediate drop
  pipeArray = [];
  score = 0;
  gameState = "playing";
  actionBtnBounds = null;
  if (pipeInterval) clearInterval(pipeInterval);
  pipeInterval = setInterval(placePipes, 1500);
}

// ─── Game loop ───────────────────────────────────────────────────────────────

function update() {
  requestAnimationFrame(update);
  context.clearRect(0, 0, board.width, board.height);

  if (gameState === "start") {
    // Draw background + idle bird + start card
    context.drawImage(birdImg, bird.x, bird.y, bird.width, bird.height);
    drawGround();
    drawStartScreen();
    return;
  }

  if (gameState === "over") {
    drawGround();
    context.drawImage(birdImg, bird.x, bird.y, bird.width, bird.height);
    drawGameOver();
    return;
  }

  // ── Playing ──

  // gravity only applies after first flap (velocityY starts at 0)
  velocityY += gravity;
  bird.y += velocityY;

  // Ceiling clamp
  if (bird.y < 0) {
    bird.y = 0;
    velocityY = 0;
  }

  // Ground clamp → game over
  let groundY = board.height - groundHeight - bird.height;
  if (bird.y >= groundY) {
    bird.y = groundY;
    triggerGameOver();
  }

  context.drawImage(birdImg, bird.x, bird.y, bird.width, bird.height);

  // Pipes
  for (let i = 0; i < pipeArray.length; i++) {
    let pipe = pipeArray[i];
    pipe.x += velocityX;
    context.drawImage(pipe.img, pipe.x, pipe.y, pipe.width, pipe.height);

    if (!pipe.passed && bird.x > pipe.x + pipe.width) {
      score += 0.5;
      pipe.passed = true;
    }

    if (detectCollision(bird, pipe)) {
      triggerGameOver();
    }
  }

  // Remove off-screen pipes
  while (pipeArray.length > 0 && pipeArray[0].x < -pipeWidth) {
    pipeArray.shift();
  }

  drawGround();
  drawScore();
}

// ─── Draw: Start Screen ───────────────────────────────────────────────────────

function drawStartScreen() {
  // Dark overlay
  context.fillStyle = "rgba(0, 0, 0, 0.52)";
  context.fillRect(0, 0, board.width, board.height);

  let cx = board.width / 2;
  let cy = board.height / 2;

  // Card
  let cardW = 290, cardH = 220;
  let cardX = cx - cardW / 2;
  let cardY = cy - cardH / 2 - 10;

  // Card shadow + fill
  context.shadowColor = "rgba(0,0,0,0.7)";
  context.shadowBlur = 30;
  roundRect(context, cardX, cardY, cardW, cardH, 22);
  context.fillStyle = "rgba(15, 15, 35, 0.95)";
  context.fill();
  context.shadowBlur = 0;

  // Green border for start (different from gold game-over)
  context.strokeStyle = "#00E676";
  context.lineWidth = 2.5;
  roundRect(context, cardX, cardY, cardW, cardH, 22);
  context.stroke();

  // Title
  context.textAlign = "center";
  context.font = "bold 36px 'Courier New', monospace";
  context.fillStyle = "#00E676";
  context.shadowColor = "#00BFA5";
  context.shadowBlur = 20;
  context.fillText("FLAPPY BIRD", cx, cardY + 58);
  context.shadowBlur = 0;

  // Subtitle
  context.font = "15px 'Courier New', monospace";
  context.fillStyle = "rgba(255,255,255,0.65)";
  context.fillText("Tap or press Space to flap", cx, cardY + 88);

  // ── Start button ──
  let btnW = 190, btnH = 50;
  let btnX = cx - btnW / 2;
  let btnY = cardY + cardH - 78;

  actionBtnBounds = { x: btnX, y: btnY, w: btnW, h: btnH };

  context.shadowColor = "rgba(0, 230, 118, 0.5)";
  context.shadowBlur = 18;

  let grad = context.createLinearGradient(btnX, btnY, btnX + btnW, btnY + btnH);
  grad.addColorStop(0, "#00E676");
  grad.addColorStop(1, "#00897B");
  roundRect(context, btnX, btnY, btnW, btnH, 25);
  context.fillStyle = grad;
  context.fill();
  context.shadowBlur = 0;

  context.font = "bold 19px 'Courier New', monospace";
  context.fillStyle = "#0a1a12";
  context.fillText("▶  Start Game", cx, btnY + 33);

  // Hint
  context.font = "13px 'Courier New', monospace";
  context.fillStyle = "rgba(255,255,255,0.45)";
  context.fillText("Tap to start", cx, cardY + cardH - 10);

  context.textAlign = "left";
}

// ─── Draw: Game Over Screen ───────────────────────────────────────────────────

function drawGameOver() {
  // Dark overlay
  context.fillStyle = "rgba(0, 0, 0, 0.58)";
  context.fillRect(0, 0, board.width, board.height);

  let cx = board.width / 2;
  let cy = board.height / 2;

  // Card
  let cardW = 290, cardH = 220;
  let cardX = cx - cardW / 2;
  let cardY = cy - cardH / 2 - 10;

  context.shadowColor = "rgba(0,0,0,0.7)";
  context.shadowBlur = 30;
  roundRect(context, cardX, cardY, cardW, cardH, 22);
  context.fillStyle = "rgba(15, 15, 35, 0.95)";
  context.fill();
  context.shadowBlur = 0;

  // Gold border
  context.strokeStyle = "#FFD700";
  context.lineWidth = 2.5;
  roundRect(context, cardX, cardY, cardW, cardH, 22);
  context.stroke();

  // "GAME OVER"
  context.textAlign = "center";
  context.font = "bold 40px 'Courier New', monospace";
  context.fillStyle = "#FFD700";
  context.shadowColor = "#FF6B00";
  context.shadowBlur = 22;
  context.fillText("GAME OVER", cx, cardY + 62);
  context.shadowBlur = 0;

  // Score
  context.font = "bold 20px 'Courier New', monospace";
  context.fillStyle = "#ffffff";
  context.fillText("Score:  " + Math.floor(score), cx, cardY + 100);

  // ── Restart button ──
  let btnW = 190, btnH = 50;
  let btnX = cx - btnW / 2;
  let btnY = cardY + cardH - 78;

  actionBtnBounds = { x: btnX, y: btnY, w: btnW, h: btnH };

  context.shadowColor = "rgba(255, 165, 0, 0.55)";
  context.shadowBlur = 18;

  let grad = context.createLinearGradient(btnX, btnY, btnX + btnW, btnY + btnH);
  grad.addColorStop(0, "#FFD700");
  grad.addColorStop(1, "#FF8C00");
  roundRect(context, btnX, btnY, btnW, btnH, 25);
  context.fillStyle = grad;
  context.fill();
  context.shadowBlur = 0;

  context.font = "bold 19px 'Courier New', monospace";
  context.fillStyle = "#1a1a2e";
  context.fillText("↺  Restart", cx, btnY + 33);

  // Hint
  context.font = "13px 'Courier New', monospace";
  context.fillStyle = "rgba(255,255,255,0.45)";
  context.fillText("tap to restart", cx, cardY + cardH - 10);

  context.textAlign = "left";
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function drawGround() {
  context.fillStyle = "#8B5E3C";
  context.fillRect(0, board.height - groundHeight, board.width, groundHeight);
  context.fillStyle = "#5a8a3c";
  context.fillRect(0, board.height - groundHeight, board.width, 4);
}

function drawScore() {
  context.textAlign = "center";
  context.fillStyle = "white";
  context.strokeStyle = "rgba(0,0,0,0.6)";
  context.lineWidth = 4;
  context.font = "bold 38px 'Courier New', monospace";
  context.strokeText(Math.floor(score), board.width / 2, 55);
  context.fillText(Math.floor(score), board.width / 2, 55);
  context.textAlign = "left";
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function placePipes() {
  if (gameState !== "playing") return;

  let randomPipeY = pipeY - pipeHeight / 4 - Math.random() * (pipeHeight / 2);
  let openingSpace = board.height / 4;

  pipeArray.push({
    img: topPipeImg,
    x: pipeX,
    y: randomPipeY,
    width: pipeWidth,
    height: pipeHeight,
    passed: false
  });

  pipeArray.push({
    img: bottomPipeImg,
    x: pipeX,
    y: randomPipeY + pipeHeight + openingSpace,
    width: pipeWidth,
    height: pipeHeight,
    passed: false
  });
}

function detectCollision(a, b) {
  return a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y;
}