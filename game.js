let scene, camera, renderer, player;
let gameRunning = false;

let baseSpeed = 0.15;
let speedMultiplier = 1;

let score = 0;
let coins = 0;

let obstacles = [];
let coinsList = [];
let roadLines = [];

let jumpVelocity = 0;
let isJumping = false;
let isSliding = false;

let playerLane = 0;
const lanePositions = [-2, 0, 2];

const scoreEl = document.getElementById("score");
const coinsEl = document.getElementById("coins");
const playBtn = document.getElementById("play-btn");
const startScreen = document.getElementById("start-screen");
const gameUI = document.getElementById("game-ui");
const mobileControls = document.getElementById("mobile-controls");

const jumpBtn = document.getElementById("jump-btn");
const slideBtn = document.getElementById("slide-btn");
const leftBtn = document.getElementById("left-btn");
const rightBtn = document.getElementById("right-btn");

function init() {
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x020617, 20, 200);
  scene.background = new THREE.Color(0x020617);

  camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 5, 12);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  document.getElementById("game-container").appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.5));

  const light = new THREE.DirectionalLight(0xffffff, 1);
  light.position.set(10, 20, 10);
  light.castShadow = true;
  scene.add(light);

  createTrack();
  createPlayer();

  playBtn.onclick = startGame;
  jumpBtn.onclick = jump;
  slideBtn.onclick = slide;
  leftBtn.onclick = () => gameRunning && playerLane > -1 && playerLane--;
  rightBtn.onclick = () => gameRunning && playerLane < 1 && playerLane++;

  document.addEventListener("keydown", e => {
    if (!gameRunning) return;
    if (e.code === "Space") jump();
    if (e.code === "KeyS") slide();
    if (e.code === "ArrowLeft" && playerLane > -1) playerLane--;
    if (e.code === "ArrowRight" && playerLane < 1) playerLane++;
  });

  window.addEventListener("resize", onResize);
  animate();
}

function createTrack() {
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 2000),
    new THREE.MeshLambertMaterial({ color: 0x1e1b4b })
  );
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  scene.add(road);

  for (let i = 0; i < 200; i++) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.1, 1),
      new THREE.MeshBasicMaterial({ color: 0xffff00 })
    );
    line.position.set(0, 0.05, -i * 5);
    scene.add(line);
    roadLines.push(line);
  }
}

function createPlayer() {
  player = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 1.2, 0.6),
    new THREE.MeshPhongMaterial({ color: 0x38bdf8 })
  );
  body.position.y = 0.6;
  body.castShadow = true;
  player.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 16),
    new THREE.MeshPhongMaterial({ color: 0xffffff })
  );
  head.position.y = 1.7;
  player.add(head);

  scene.add(player);
}

function startGame() {
  gameRunning = true;
  score = 0;
  coins = 0;
  speedMultiplier = 1;

  obstacles.forEach(o => scene.remove(o));
  coinsList.forEach(c => scene.remove(c));
  obstacles = [];
  coinsList = [];

  player.position.set(0, 0, 0);
  playerLane = 0;

  startScreen.style.display = "none";
  gameUI.style.display = "block";
  mobileControls.style.display = "flex";
}

function jump() {
  if (!isJumping) {
    isJumping = true;
    jumpVelocity = 0.3;
  }
}

function slide() {
  if (isJumping || isSliding) return;
  isSliding = true;
  player.scale.y = 0.5;
  setTimeout(() => {
    player.scale.y = 1;
    isSliding = false;
  }, 350);
}

function spawnEnemy() {
  const enemy = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1.5, 1),
    new THREE.MeshPhongMaterial({ color: 0xef4444 })
  );
  enemy.position.set(lanePositions[Math.floor(Math.random() * 3)], 0.75, -60);
  scene.add(enemy);
  obstacles.push(enemy);
}

function spawnCoin() {
  const coin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 0.1, 12),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  coin.rotation.x = Math.PI / 2;
  coin.position.set(lanePositions[Math.floor(Math.random() * 3)], 1, -70);
  scene.add(coin);
  coinsList.push(coin);
}

function updateGame() {
  if (!gameRunning) return;

  speedMultiplier += 0.0003;
  const speed = baseSpeed * speedMultiplier;

  score += 0.1 * speedMultiplier;
  scoreEl.textContent = Math.floor(score);

  player.position.x = THREE.MathUtils.lerp(
    player.position.x,
    lanePositions[playerLane],
    0.25
  );

  if (isJumping) {
    player.position.y += jumpVelocity;
    jumpVelocity -= 0.02;
    if (player.position.y <= 0) {
      player.position.y = 0;
      isJumping = false;
    }
  }

  roadLines.forEach(line => {
    line.position.z += speed;
    if (line.position.z > 5) line.position.z = -1000;
  });

  if (Math.random() < 0.015) spawnEnemy();
  if (Math.random() < 0.02) spawnCoin();

  obstacles.forEach((e, i) => {
    e.position.z += speed;
    if (e.position.z > 10) {
      scene.remove(e);
      obstacles.splice(i, 1);
    }
    if (Math.abs(e.position.x - player.position.x) < 0.8 &&
        Math.abs(e.position.z) < 1) gameOver();
  });

  coinsList.forEach((c, i) => {
    c.position.z += speed;
    c.rotation.z += 0.15;
    if (c.position.z > 10) {
      scene.remove(c);
      coinsList.splice(i, 1);
    }
    if (Math.abs(c.position.x - player.position.x) < 1 &&
        Math.abs(c.position.z) < 1.5) {
      coins++;
      coinsEl.textContent = coins;
      scene.remove(c);
      coinsList.splice(i, 1);
    }
  });
}

function gameOver() {
  gameRunning = false;
  startScreen.style.display = "flex";
  gameUI.style.display = "none";
  mobileControls.style.display = "none";
  playBtn.textContent = `PLAY AGAIN (Score ${Math.floor(score)})`;
}

function animate() {
  requestAnimationFrame(animate);
  updateGame();

  camera.position.x += (player.position.x * 0.3 - camera.position.x) * 0.1;
  camera.position.y += (player.position.y + 4 - camera.position.y) * 0.1;
  camera.lookAt(player.position.x, player.position.y + 1, 0);

  renderer.render(scene, camera);
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

init();
