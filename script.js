const videoElement = document.getElementsByClassName('input_video')[0];
const canvasElement = document.getElementsByClassName('output_canvas')[0];
const canvasCtx = canvasElement.getContext('2d');
const p1ScoreEl = document.getElementById('p1-score');
const p2ScoreEl = document.getElementById('p2-score');
const statusMessage = document.getElementById('status-message');

// Shader
const bgShader = new BackgroundShader();

// Particles
const particles = [];
function createSparks(x, y, color) {
    for (let i = 0; i < GameConfig.particles.count; i++) {
        particles.push({
            x: x,
            y: y,
            dx: (Math.random() - 0.5) * 0.02,
            dy: (Math.random() - 0.5) * 0.02,
            life: 1.0,
            color: color
        });
    }
}

// Game State
const gameState = {
    p1Score: 0,
    p2Score: 0,
    ball: {
        x: 0.5,
        y: 0.5,
        dx: GameConfig.ball.speedX,
        dy: GameConfig.ball.speedY,
        radius: GameConfig.ball.radius
    },
    p1Paddle: {
        y: 0.5,
        height: GameConfig.paddle.height,
        width: GameConfig.paddle.width
    },
    p2Paddle: {
        y: 0.5,
        height: GameConfig.paddle.height,
        width: GameConfig.paddle.width
    },
    trail: [],
    isRunning: false
};

// Resize canvas
function resizeCanvas() {
    canvasElement.width = canvasElement.clientWidth;
    canvasElement.height = canvasElement.clientHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function onResults(results) {
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

    // Draw Game
    drawGame(results);

    // Update Shader
    bgShader.render(performance.now(), gameState);

    canvasCtx.restore();
}

function drawGame(results) {
    const width = canvasElement.width;
    const height = canvasElement.height;

    // Update Paddle Positions based on Hands
    if (results.multiHandLandmarks) {
        for (const landmarks of results.multiHandLandmarks) {
            const indexFinger = landmarks[8];
            if (indexFinger.x < 0.5) {
                gameState.p1Paddle.y = indexFinger.y;
            } else {
                gameState.p2Paddle.y = indexFinger.y;
            }
        }
    }

    // Update Ball
    updatePhysics();

    // Draw Particles (Overlay)
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.dx;
        p.y += p.dy;
        p.life -= GameConfig.particles.lifeDecay;

        if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
        }

        canvasCtx.fillStyle = p.color;
        canvasCtx.globalAlpha = p.life;
        canvasCtx.beginPath();
        canvasCtx.arc(p.x * width, p.y * height, GameConfig.particles.size * width, 0, 2 * Math.PI);
        canvasCtx.fill();
        canvasCtx.globalAlpha = 1.0;
    }
}

function updatePhysics() {
    if (!gameState.isRunning) return;

    // Update Trail
    gameState.trail.unshift({ x: gameState.ball.x, y: gameState.ball.y });
    if (gameState.trail.length > 20) {
        gameState.trail.pop();
    }

    // Move Ball
    gameState.ball.x += gameState.ball.dx;
    gameState.ball.y += gameState.ball.dy;

    // Wall Collisions (Top/Bottom)
    if (gameState.ball.y - gameState.ball.radius < 0 || gameState.ball.y + gameState.ball.radius > 1) {
        gameState.ball.dy *= -1;
    }

    // Paddle Collisions
    // P1
    if (gameState.ball.x - gameState.ball.radius < gameState.p1Paddle.width) {
        if (Math.abs(gameState.ball.y - gameState.p1Paddle.y) < gameState.p1Paddle.height / 2 + gameState.ball.radius) {
            gameState.ball.dx *= -1;
            gameState.ball.dx *= GameConfig.ball.speedMultiplier;
            createSparks(gameState.ball.x, gameState.ball.y, GameConfig.colors.p1);
        } else if (gameState.ball.x < 0) {
            // P2 Scored
            gameState.p2Score++;
            p2ScoreEl.innerText = gameState.p2Score;
            resetBall();
        }
    }

    // P2
    if (gameState.ball.x + gameState.ball.radius > 1 - gameState.p2Paddle.width) {
        if (Math.abs(gameState.ball.y - gameState.p2Paddle.y) < gameState.p2Paddle.height / 2 + gameState.ball.radius) {
            gameState.ball.dx *= -1;
            gameState.ball.dx *= GameConfig.ball.speedMultiplier;
            createSparks(gameState.ball.x, gameState.ball.y, GameConfig.colors.p2);
        } else if (gameState.ball.x > 1) {
            // P1 Scored
            gameState.p1Score++;
            p1ScoreEl.innerText = gameState.p1Score;
            resetBall();
        }
    }
}

function resetBall() {
    gameState.ball.x = 0.5;
    gameState.ball.y = 0.5;
    gameState.ball.dx = (Math.random() > 0.5 ? 1 : -1) * GameConfig.ball.speedX;
    gameState.ball.dy = (Math.random() * 2 - 1) * GameConfig.ball.speedY;
    gameState.trail = [];
}

// MediaPipe Setup
const hands = new Hands({
    locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
    }
});

hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
});

hands.onResults(onResults);

const camera = new Camera(videoElement, {
    onFrame: async () => {
        await hands.send({ image: videoElement });
    },
    width: 1280,
    height: 720
});

// Start
const startBtn = document.getElementById('start-btn');

startBtn.addEventListener('click', () => {
    startBtn.style.display = 'none';
    statusMessage.innerText = "Initializing Camera...";

    camera.start()
        .then(() => {
            statusMessage.innerText = "Game Started! Use hands to control paddles.";
            gameState.isRunning = true;
            // Hide status message after a few seconds
            setTimeout(() => {
                statusMessage.style.opacity = 0;
            }, 3000);
        })
        .catch(err => {
            console.error(err);
            statusMessage.innerText = "Camera Error: " + err.message;
            startBtn.style.display = 'block';
        });
});
