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

// game physics — reduced for less sensitivity
let velocityX = -2;    // pipe speed
let velocityY = 0;
let gravity = 0.25;    // smoother fall
let jumpStrength = -5; // softer jump

let gameOver = false;
let score = 0;

// on-canvas restart button bounds (set during drawGameOver)
let restartBtnBounds = null;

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

  // --- Keyboard ---
  document.addEventListener("keydown", handleKey);

  // --- Mouse click on canvas ---
  board.addEventListener("click", handleClick);

  // --- Touch (mobile) ---
  board.addEventListener("touchstart", handleTouch, { passive: false });

  requestAnimationFrame(update);
  setInterval(placePipes, 1500);
};

// ─── Input handlers ────────────────────────────────────────────────────────────

function handleKey(e) {
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyX") {
    e.preventDefault(); // stop page scroll on Space
    if (gameOver) {
      restartGame();
    } else {
      velocityY = jumpStrength;
    }
  }
}

function handleClick(e) {
  if (gameOver) {
    // check if tap/click was inside the restart button
    let rect = board.getBoundingClientRect();
    let scaleX = board.width / rect.width;
    let scaleY = board.height / rect.height;
    let cx = (e.clientX - rect.left) * scaleX;
    let cy = (e.clientY - rect.top) * scaleY;
    if (restartBtnBounds && pointInRect(cx, cy, restartBtnBounds)) {
      restartGame();
    }
  } else {
    velocityY = jumpStrength;
  }
}

function handleTouch(e) {
  e.preventDefault(); // stop page scroll / zoom
  if (gameOver) {
    let touch = e.changedTouches[0];
    let rect = board.getBoundingClientRect();
    let scaleX = board.width / rect.width;
    let scaleY = board.height / rect.height;
    let cx = (touch.clientX - rect.left) * scaleX;
    let cy = (touch.clientY - rect.top) * scaleY;
    if (restartBtnBounds && pointInRect(cx, cy, restartBtnBounds)) {
      restartGame();
    }
    // tap anywhere also restarts (convenience)
    restartGame();
  } else {
    velocityY = jumpStrength;
  }
}

function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

// ─── Game loop ─────────────────────────────────────────────────────────────────

function update() {
  requestAnimationFrame(update);
  context.clearRect(0, 0, board.width, board.height);

  if (gameOver) {
    drawGameOver();
    return;
  }

  // --- Bird physics ---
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
    gameOver = true;
  }

  context.drawImage(birdImg, bird.x, bird.y, bird.width, bird.height);

  // --- Pipes ---
  for (let i = 0; i < pipeArray.length; i++) {
    let pipe = pipeArray[i];
    pipe.x += velocityX;
    context.drawImage(pipe.img, pipe.x, pipe.y, pipe.width, pipe.height);

    if (!pipe.passed && bird.x > pipe.x + pipe.width) {
      score += 0.5;
      pipe.passed = true;
    }

    if (detectCollision(bird, pipe)) {
      gameOver = true;
    }
  }

  // clear off-screen pipes
  while (pipeArray.length > 0 && pipeArray[0].x < -pipeWidth) {
    pipeArray.shift();
  }

  // --- Ground bar ---
  drawGround();

  // --- Score ---
  context.textAlign = "center";
  context.fillStyle = "white";
  context.strokeStyle = "rgba(0,0,0,0.6)";
  context.lineWidth = 4;
  context.font = "bold 38px 'Courier New', monospace";
  context.strokeText(Math.floor(score), board.width / 2, 55);
  context.fillText(Math.floor(score), board.width / 2, 55);
  context.textAlign = "left";
}

// ─── Game Over screen (drawn on canvas) ────────────────────────────────────────

function drawGameOver() {
  drawGround();
  context.drawImage(birdImg, bird.x, bird.y, bird.width, bird.height);

  // Dark overlay
  context.fillStyle = "rgba(0, 0, 0, 0.58)";
  context.fillRect(0, 0, board.width, board.height);

  let cx = board.width / 2;
  let cy = board.height / 2;

  // ── Card ──
  let cardW = 290, cardH = 210;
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

  // ── "GAME OVER" ──
  context.textAlign = "center";
  context.font = "bold 40px 'Courier New', monospace";
  context.fillStyle = "#FFD700";
  context.shadowColor = "#FF6B00";
  context.shadowBlur = 22;
  context.fillText("GAME OVER", cx, cardY + 62);
  context.shadowBlur = 0;

  // ── Score ──
  context.font = "bold 20px 'Courier New', monospace";
  context.fillStyle = "#ffffff";
  context.fillText("Score: " + Math.floor(score), cx, cardY + 98);

  // ── Restart button (drawn on canvas) ──
  let btnW = 180, btnH = 48;
  let btnX = cx - btnW / 2;
  let btnY = cardY + cardH - 70;

  // save bounds for hit-testing
  restartBtnBounds = { x: btnX, y: btnY, w: btnW, h: btnH };

  // button shadow
  context.shadowColor = "rgba(255, 165, 0, 0.55)";
  context.shadowBlur = 18;

  // gold gradient fill via linear gradient
  let grad = context.createLinearGradient(btnX, btnY, btnX + btnW, btnY + btnH);
  grad.addColorStop(0, "#FFD700");
  grad.addColorStop(1, "#FF8C00");
  roundRect(context, btnX, btnY, btnW, btnH, 24);
  context.fillStyle = grad;
  context.fill();
  context.shadowBlur = 0;

  // button text
  context.font = "bold 18px 'Courier New', monospace";
  context.fillStyle = "#1a1a2e";
  context.fillText("↺  Restart", cx, btnY + 31);

  // hint text below
  context.font = "13px 'Courier New', monospace";
  context.fillStyle = "rgba(255,255,255,0.5)";
  context.fillText("or press Space / tap screen", cx, cardY + cardH - 8);

  context.textAlign = "left";
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function drawGround() {
  context.fillStyle = "#8B5E3C";
  context.fillRect(0, board.height - groundHeight, board.width, groundHeight);
  context.fillStyle = "#5a8a3c";
  context.fillRect(0, board.height - groundHeight, board.width, 4);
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
  if (gameOver) return;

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

function restartGame() {
  bird.y = birdY;
  velocityY = 0;
  pipeArray = [];
  score = 0;
  gameOver = false;
  restartBtnBounds = null;
}

function detectCollision(a, b) {
  return a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y;
}