const canvas = document.getElementById('tetris');
const context = canvas.getContext('2d');
const nextCanvas = document.getElementById('next');
const nextContext = nextCanvas.getContext('2d');
const holdCanvas = document.getElementById('hold');
const holdContext = holdCanvas.getContext('2d');
const scoreElement = document.getElementById('score');
const startButton = document.getElementById('start-button');
const pauseButton = document.getElementById('pause-button');

const COLS = 12;
const ROWS = 20;
const BLOCK_SIZE = 20;
const NEXT_BLOCK_SIZE = 20;

context.scale(BLOCK_SIZE, BLOCK_SIZE);
nextContext.scale(NEXT_BLOCK_SIZE, NEXT_BLOCK_SIZE);
holdContext.scale(NEXT_BLOCK_SIZE, NEXT_BLOCK_SIZE);

const COLORS = [
    null,
    '#FF0D72', // T
    '#0DC2FF', // O
    '#0DFF72', // L
    '#F538FF', // J
    '#FF8E0D', // I
    '#FFE138', // S
    '#3877FF', // Z
    '#8A2BE2', // P (BlueViolet)
    '#DE3163', // U (Cerise)
];

function shadeColor(color, percent) {
    let f=parseInt(color.slice(1),16),t=percent<0?0:255,p=percent<0?percent*-1:percent,R=f>>16,G=f>>8&0x00FF,B=f&0x0000FF;
    return "#"+(0x1000000+(Math.round((t-R)*p)+R)*0x10000+(Math.round((t-G)*p)+G)*0x100+(Math.round((t-B)*p)+B)).toString(16).slice(1);
}

let particles = [];
let quicksandModeActive = false;

function updateQuicksand() {
    if (!quicksandModeActive) {
        return;
    }

    // Go through the arena and randomly remove some blocks
    for (let y = arena.length - 1; y >= 0; y--) {
        for (let x = 0; x < arena[y].length; x++) {
            // Give a small chance for a block to disappear
            if (arena[y][x] !== 0 && Math.random() < 0.001) {
                arena[y][x] = 0;
            }
        }
    }
}

// --- Particle Effects Functions ---
function createParticle(x, y, color) {
    const size = Math.random() * 0.4 + 0.2; // Particle size in block units
    const speed = Math.random() * 2.5 + 1;
    const angle = Math.random() * Math.PI * 2;
    const life = Math.random() * 50 + 30; // Frames to live
    return {
        x: x + 0.5, // Start in the middle of the block
        y: y + 0.5,
        vx: Math.cos(angle) * speed / BLOCK_SIZE, // Velocity in block units per frame
        vy: Math.sin(angle) * speed / BLOCK_SIZE,
        size: size,
        color: color,
        life: life,
        initialLife: life,
    };
}

function explode(x, y, value) {
    const color = COLORS[value];
    const count = 12; // Number of particles per block
    for (let i = 0; i < count; i++) {
        particles.push(createParticle(x, y, color));
    }
}

function updateAndDrawParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.015; // Gravity
        p.life--;

        if (p.life <= 0) {
            particles.splice(i, 1);
        } else {
            context.globalAlpha = p.life / p.initialLife; // Fade out effect
            context.fillStyle = p.color;
            context.fillRect(p.x, p.y, p.size, p.size);
            context.globalAlpha = 1.0; // Reset alpha for other drawings
        }
    }
}
// --------------------------------

let arena = createMatrix(COLS, ROWS);
let nextArena = createMatrix(4, 4);

const player = {
    pos: {x: 0, y: 0},
    matrix: null,
    next: null,
    score: 0,
    hold: null,
    canHold: true,
};

function createMatrix(w, h) {
    const matrix = [];
    while (h--) {
        matrix.push(new Array(w).fill(0));
    }
    return matrix;
}

function createPiece(type) {
    if (type === 'T') {
        return [
            [0, 0, 0],
            [1, 1, 1],
            [0, 1, 0],
        ];
    } else if (type === 'O') {
        return [
            [2, 2],
            [2, 2],
        ];
    } else if (type === 'L') {
        return [
            [0, 3, 0],
            [0, 3, 0],
            [0, 3, 3],
        ];
    } else if (type === 'J') {
        return [
            [0, 4, 0],
            [0, 4, 0],
            [4, 4, 0],
        ];
    } else if (type === 'I') {
        return [
            [0, 5, 0, 0],
            [0, 5, 0, 0],
            [0, 5, 0, 0],
            [0, 5, 0, 0],
        ];
    } else if (type === 'S') {
        return [
            [0, 6, 6],
            [6, 6, 0],
            [0, 0, 0],
        ];
    } else if (type === 'Z') {
        return [
            [7, 7, 0],
            [0, 7, 7],
            [0, 0, 0],
        ];
    } else if (type === 'P') {
        return [
            [8, 8],
            [8, 8],
            [8, 0],
        ];
    } else if (type === 'U') {
        return [
            [9, 0, 9],
            [9, 9, 9],
            [0, 0, 0],
        ];
    }
}

function drawMatrix(matrix, offset, ctx = context) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                const blockX = x + offset.x;
                const blockY = y + offset.y;
                const color = COLORS[value];

                // Set up the glow effect
                ctx.shadowBlur = 10;
                ctx.shadowColor = color;

                // Create a gradient
                const gradient = ctx.createLinearGradient(blockX, blockY, blockX + 1, blockY + 1);
                gradient.addColorStop(0, shadeColor(color, 0.3));
                gradient.addColorStop(1, shadeColor(color, -0.3));

                ctx.fillStyle = gradient;
                ctx.fillRect(blockX, blockY, 1, 1);

                // Reset the shadow effect to avoid affecting other elements
                ctx.shadowBlur = 0;

                // Add a border
                ctx.strokeStyle = '#FFF';
                ctx.lineWidth = 0.05;
                ctx.strokeRect(blockX, blockY, 1, 1);
            }
        });
    });
}

function draw() {
    context.fillStyle = '#000';
    context.fillRect(0, 0, canvas.width, canvas.height);
    drawMatrix(arena, {x: 0, y: 0});
    drawMatrix(player.matrix, player.pos);

    if (isPaused) {
        const gradient = context.createLinearGradient(0, 0, 0, ROWS);
        gradient.addColorStop(0, 'rgba(27, 27, 50, 0.8)');
        gradient.addColorStop(1, 'rgba(23, 23, 41, 0.9)');
        context.fillStyle = gradient;
        context.fillRect(0, 0, COLS, ROWS);

        context.fillStyle = '#fff';
        context.shadowColor = '#0dc2ff';
        context.shadowBlur = 15;
        context.font = 'bold 3px sans-serif';
        context.textAlign = 'center';
        context.fillText('已暫停', COLS / 2, ROWS / 2 - 1);

        context.font = 'bold 4px sans-serif';
        context.fillText('||', COLS / 2, ROWS / 2 + 3);

        context.shadowBlur = 0;
    }
}

function drawNext() {
    nextContext.fillStyle = '#000';
    nextContext.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    drawMatrix(nextArena, {x:0, y:0}, nextContext);
    const centeredPos = {
        x: (nextArena[0].length - player.next[0].length) / 2,
        y: (nextArena.length - player.next.length) / 2,
    }
    drawMatrix(player.next, centeredPos, nextContext);
}

function drawHold() {
    holdContext.fillStyle = '#000';
    holdContext.fillRect(0, 0, holdCanvas.width, holdCanvas.height);
    if (player.hold) {
        const centeredPos = {
            x: (nextArena[0].length - player.hold[0].length) / 2,
            y: (nextArena.length - player.hold.length) / 2,
        }
        drawMatrix(player.hold, centeredPos, holdContext);
    }
}

function merge(arena, player) {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                arena[y + player.pos.y][x + player.pos.x] = value;
            }
        });
    });
}

function collide(arena, player) {
    const [m, o] = [player.matrix, player.pos];
    for (let y = 0; y < m.length; ++y) {
        for (let x = 0; x < m[y].length; ++x) {
            if (m[y][x] !== 0 &&
               (arena[y + o.y] &&
                arena[y + o.y][x + o.x]) !== 0) {
                return true;
            }
        }
    }
    return false;
}

function rotate(matrix, dir) {
    // Transpose the matrix
    const newMatrix = matrix[0].map((_, colIndex) => matrix.map(row => row[colIndex]));

    if (dir > 0) { // Clockwise: reverse each row
        newMatrix.forEach(row => row.reverse());
    } else { // Counter-clockwise: reverse the matrix of rows
        newMatrix.reverse();
    }
    return newMatrix;
}

async function playerDrop() {
    if (isPaused) {
        return;
    }
    player.pos.y++;
    if (collide(arena, player)) {
        player.pos.y--;
        merge(arena, player);
        player.canHold = true; // Allow holding again after a piece is placed
        await arenaSweep();
        playerReset();
        updateScore();
    }
    dropCounter = 0;
}

function playerMove(dir) {
    player.pos.x += dir;
    if (collide(arena, player)) {
        player.pos.x -= dir;
    }
}

function playerRotate(dir) {
    const pos = player.pos.x;
    let offset = 1;
    const originalMatrix = player.matrix;
    player.matrix = rotate(player.matrix, dir);

    while (collide(arena, player)) {
        player.pos.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > player.matrix[0].length) {
            player.matrix = originalMatrix;
            player.pos.x = pos;
            return;
        }
    }
}

function playerHold() {
    if (!player.canHold) {
        return;
    }
    player.canHold = false;

    if (player.hold === null) {
        player.hold = player.matrix;
        playerReset();
    } else {
        [player.matrix, player.hold] = [player.hold, player.matrix];
        player.pos.y = 0;
        player.pos.x = (arena[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);
        if (collide(arena, player)) {
            // If the swapped-in piece collides immediately, swap back to prevent unfair game over
            [player.matrix, player.hold] = [player.hold, player.matrix];
        }
    }
    drawHold();
}

function playerReset() {
    const pieces = 'TJLOSZIPU';
    if (player.next === null) {
        player.matrix = createPiece(pieces[pieces.length * Math.random() | 0]);
    } else {
        player.matrix = player.next;
    }
    player.next = createPiece(pieces[pieces.length * Math.random() | 0]);
    player.pos.y = 0;
    player.pos.x = (arena[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);
    
    if (collide(arena, player)) {
        arena.forEach(row => row.fill(0));
        const finalScore = player.score;
        player.score = 0;
        level = 0;
        dropInterval = 1000;
        player.hold = null;
        player.canHold = true;
        quicksandModeActive = false; // Reset quicksand mode
        isPaused = false;
        pauseButton.innerText = '暫停';
        gameRunning = false;
        alert('遊戲結束! 分數: ' + finalScore);
        return;
    }
    drawNext();
    drawHold();
}

async function arenaSweep() {
    const rowsToClear = [];

    outer: for (let y = arena.length - 1; y >= 0; --y) {
        for (let x = 0; x < arena[y].length; ++x) {
            if (arena[y][x] === 0) {
                continue outer;
            }
        }
        rowsToClear.push(y);
    }

    if (rowsToClear.length > 0) {
        // Particle Explosion Effect
        rowsToClear.forEach(y => {
            arena[y].forEach((value, x) => {
                if (value !== 0) {
                    explode(x, y, value);
                }
            });
        });

        await new Promise(res => setTimeout(res, 100)); // Pause for effect

        // Clear rows and update score
        let rowCount = 1;
        rowsToClear.forEach(y => {
            arena.splice(y, 1);
            arena.unshift(new Array(COLS).fill(0));
            player.score += rowCount * 10;
            rowCount *= 2;
        });

        // Check for level up
        const newLevel = Math.floor(player.score / 50);
        if (newLevel > level) {
            level = newLevel;
            // Decrease interval for faster drop, with a minimum speed
            dropInterval = Math.max(150, 1000 - level * 100);
        }

        // Check for quicksand mode
        if (player.score >= 200 && !quicksandModeActive) {
            quicksandModeActive = true;
            alert('流沙模式啟動！');
        }
    }
}

function updateScore() {
    scoreElement.innerText = player.score;
}

let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let gameRunning = false;
let level = 0;
let isPaused = false;

function togglePause() {
    if (!gameRunning) {
        return;
    }
    isPaused = !isPaused;
    if (isPaused) {
        pauseButton.innerText = '繼續';
        draw();
    } else {
        pauseButton.innerText = '暫停';
        update();
    }
}

function update(time = 0) {
    if (!gameRunning || isPaused) {
        return;
    }

    const deltaTime = time - lastTime;
    lastTime = time;

    dropCounter += deltaTime;
    if (dropCounter > dropInterval) {
        playerDrop();
    }

    updateQuicksand();
    draw();
    updateAndDrawParticles();
    requestAnimationFrame(update);
}

document.addEventListener('keydown', event => {
    if (!gameRunning || isPaused) {
        return;
    }

    if (event.key === 'ArrowLeft') {
        playerMove(-1);
    } else if (event.key === 'ArrowRight') {
        playerMove(1);
    } else if (event.key === 'ArrowDown') {
        playerDrop();
    } else if (event.key === 'q' || event.key === 'Q') {
        playerRotate(-1);
    } else if (event.key === 'w' || event.key === 'W') {
        playerRotate(1);
    } else if (event.key === 'c' || event.key === 'C') {
        playerHold();
    } else if (event.key === 'p' || event.key === 'P') {
        togglePause();
    }
});

startButton.addEventListener('click', () => {
    if (gameRunning) return;
    gameRunning = true;
    playerReset();
    updateScore();
    update();
});

pauseButton.addEventListener('click', togglePause);

// Initial setup
drawNext();
alert('歡迎來到俄羅斯方塊！\n點擊 "開始遊戲" 按鈕來開始。\n\n控制方式：\n- 左/右箭頭：移動方塊\n- 下箭頭：加速下降\n- Q/W：旋轉方塊\n- C：保留/交換方塊\n- P：暫停/繼續');