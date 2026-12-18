
const SIZE = 10;

const API_URL = "/api/turn";
const HISTORY_API_URL = "/api/history";

const SHIPS = [
    { name: "Aircraft Carrier", size: 5 },
    { name: "Battleship", size: 4 },
    { name: "Cruiser", size: 3 },
    { name: "Submarine", size: 3 },
    { name: "Destroyer", size: 2 }
];

let playerBoard = [];
let enemyBoard = [];

let playerShots = [];
let enemyShots = [];

let playerHits = 0;
let playerMisses = 0;
let enemyHits = 0;
let enemyMisses = 0;

let playerTurn = false;
let gameOver = false;
let backendReady = false;
let turnRequestInProgress = false;

let roundSnapshots = [];
let computerTargets = [];

let enemySunkShips = new Set();
let playerSunkShips = new Set();

let lastSunkMessage = "";
let lastImpact = null;
let lastSunkShip = null;

let audioContext = null;
let masterGain = null;
let soundEnabled = false;
let musicNodes = [];

// =====================================
// SOUND SYSTEM
// =====================================

function setupSoundControl() {
    const battleStatus = document.querySelector(".battle-status");

    if (!battleStatus || document.getElementById("soundToggle")) return;

    const soundButton = document.createElement("button");

    soundButton.id = "soundToggle";
    soundButton.type = "button";
    soundButton.className = "sound-control";
    soundButton.textContent = "🔇 SOUND OFF";
    soundButton.setAttribute("aria-pressed", "false");
    soundButton.addEventListener("click", toggleSound);

    battleStatus.appendChild(soundButton);
}

function initializeAudio() {
    if (audioContext) return true;

    try {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return false;

        audioContext = new AudioContextClass();

        masterGain = audioContext.createGain();
        masterGain.gain.value = 0.65;
        masterGain.connect(audioContext.destination);

        return true;
    } catch (error) {
        console.error("Audio initialization failed:", error);
        return false;
    }
}

async function toggleSound() {
    const button = document.getElementById("soundToggle");

    if (!soundEnabled) {
        if (!initializeAudio()) {
            alert("Your browser does not support audio.");
            return;
        }

        try {
            await audioContext.resume();

            soundEnabled = true;
            button.textContent = "🔊 SOUND ON";
            button.setAttribute("aria-pressed", "true");

            startBackgroundMusic();
            playSound("launch");
        } catch (error) {
            console.error("Audio could not start:", error);
        }
    } else {
        soundEnabled = false;
        button.textContent = "🔇 SOUND OFF";
        button.setAttribute("aria-pressed", "false");

        stopBackgroundMusic();
    }
}

function playTone(
    frequency,
    endFrequency,
    duration,
    type = "sine",
    volume = 0.2,
    delay = 0
) {
    if (!soundEnabled || !initializeAudio()) return;

    const startTime = audioContext.currentTime + delay;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;

    oscillator.frequency.setValueAtTime(
        Math.max(1, frequency),
        startTime
    );

    oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(1, endFrequency),
        startTime + duration
    );

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        startTime + duration
    );

    oscillator.connect(gain);
    gain.connect(masterGain);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.03);
}

function playNoise(duration, volume, cutoff = 1000) {
    if (!soundEnabled || !initializeAudio()) return;

    const sampleRate = audioContext.sampleRate;

    const buffer = audioContext.createBuffer(
        1,
        Math.floor(sampleRate * duration),
        sampleRate
    );

    const data = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();

    source.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.value = cutoff;

    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + duration
    );

    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    source.start();
}

function playSound(type) {
    if (!soundEnabled) return;

    switch (type) {
        case "launch":
            playTone(520, 90, 0.25, "sawtooth", 0.16);
            break;

        case "hit":
            playNoise(0.35, 0.45, 1000);
            playTone(110, 45, 0.35, "triangle", 0.3);
            break;

        case "miss":
            playNoise(0.3, 0.13, 700);
            playTone(650, 300, 0.35, "sine", 0.16);
            break;

        case "sink":
            playNoise(0.6, 0.3, 600);
            playTone(240, 45, 0.9, "sawtooth", 0.25);
            playTone(190, 65, 0.7, "triangle", 0.18, 0.3);
            break;

        case "victory":
            playTone(523, 523, 0.2, "sine", 0.22);
            playTone(659, 659, 0.2, "sine", 0.22, 0.2);
            playTone(784, 784, 0.25, "sine", 0.25, 0.4);
            playTone(1046, 1046, 0.55, "sine", 0.28, 0.65);
            break;

        case "defeat":
            playTone(400, 300, 0.35, "triangle", 0.25);
            playTone(300, 180, 0.4, "triangle", 0.23, 0.35);
            playTone(180, 65, 0.8, "sawtooth", 0.2, 0.75);
            break;
    }
}

function startBackgroundMusic() {
    if (!soundEnabled || !initializeAudio()) return;
    if (musicNodes.length > 0) return;

    [55, 82.41, 110].forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        gain.gain.value = index === 0 ? 0.025 : 0.012;

        oscillator.connect(gain);
        gain.connect(masterGain);

        oscillator.start();
        musicNodes.push(oscillator);
    });
}

function stopBackgroundMusic() {
    musicNodes.forEach(oscillator => {
        try {
            oscillator.stop();
        } catch (error) {
            // Already stopped.
        }
    });

    musicNodes = [];
}

// =====================================
// DIRECT ANIMATION SYSTEM
// =====================================

function triggerImpact(isEnemy, row, col, type) {
    const impact = {
        board: isEnemy ? "enemy" : "player",
        row,
        col,
        type
    };

    lastImpact = impact;

    setTimeout(() => {
        if (lastImpact === impact) {
            lastImpact = null;
            renderBoards();
        }
    }, 1200);
}

function animateHit(cell) {
    if (!cell.animate) return;

    cell.animate([
        {
            transform: "scale(1)",
            backgroundColor: "#ff3b3b",
            boxShadow: "0 0 0 rgba(255,60,60,0)",
            filter: "brightness(1)"
        },
        {
            transform: "scale(1.35)",
            backgroundColor: "#ffffff",
            boxShadow: "0 0 25px 10px rgba(255,70,40,0.95)",
            filter: "brightness(2)"
        },
        {
            transform: "scale(0.85)",
            backgroundColor: "#ff4b36",
            boxShadow: "0 0 16px 5px rgba(255,70,40,0.7)",
            filter: "brightness(1.5)"
        },
        {
            transform: "scale(1)",
            boxShadow: "0 0 0 rgba(255,60,60,0)",
            filter: "brightness(1)"
        }
    ], {
        duration: 850,
        easing: "ease-out"
    });
}

function animateMiss(cell) {
    if (!cell.animate) return;

    cell.animate([
        {
            transform: "scale(1)",
            boxShadow: "0 0 0 0 rgba(50,190,255,0.8)"
        },
        {
            transform: "scale(1.12)",
            boxShadow: "0 0 0 9px rgba(50,190,255,0.5)"
        },
        {
            transform: "scale(1.05)",
            boxShadow: "0 0 0 17px rgba(50,190,255,0.2)"
        },
        {
            transform: "scale(1)",
            boxShadow: "0 0 0 22px rgba(50,190,255,0)"
        }
    ], {
        duration: 950,
        easing: "ease-out"
    });
}

function animateSunkShip(cell) {
    if (!cell.animate) return;

    cell.animate([
        {
            transform: "scale(1)",
            opacity: 1,
            filter: "brightness(1)"
        },
        {
            transform: "scale(1.18)",
            opacity: 0.8,
            filter: "brightness(2)"
        },
        {
            transform: "scale(0.75)",
            opacity: 0.55,
            filter: "brightness(0.7)"
        },
        {
            transform: "scale(1)",
            opacity: 1,
            filter: "brightness(1)"
        }
    ], {
        duration: 1100,
        easing: "ease-in-out"
    });
}

// =====================================
// BACKEND QUEUE API
// =====================================

async function callTurnAPI(endpoint) {
    const response = await fetch(`${API_URL}/${endpoint}`, {
        method: "POST"
    });

    if (!response.ok) {
        throw new Error("Turn API request failed.");
    }

    return (await response.text()).trim();
}

// =====================================
// BACKEND STACK API
// =====================================

async function callHistoryAPI(endpoint, method = "POST", move = null) {
    let url = `${HISTORY_API_URL}/${endpoint}`;

    if (move !== null) {
        url += `?move=${encodeURIComponent(move)}`;
    }

    const response = await fetch(url, { method });

    if (!response.ok) {
        throw new Error("Move history API request failed.");
    }

    return (await response.text()).trim();
}

async function loadMoveHistory() {
    const historyList = document.getElementById("historyList");
    const historyCount = document.getElementById("historyCount");

    if (!historyList || !historyCount) return;

    try {
        const response = await fetch(`${HISTORY_API_URL}/all`);

        if (!response.ok) {
            throw new Error("Could not load move history.");
        }

        const moves = await response.json();

        historyList.replaceChildren();
        historyCount.textContent = `${moves.length} MOVES`;

        if (moves.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 4;
            cell.className = "empty-history";
            cell.textContent = "No moves recorded yet.";

            row.appendChild(cell);
            historyList.appendChild(row);
            return;
        }

        moves.forEach((move, index) => {
            const row = document.createElement("tr");

            const parts = String(move).match(
                /^(PLAYER|COMPUTER) Attack ([A-J]\d+) - (HIT|MISS)$/
            );

            const values = parts
                ? [index + 1, parts[1], parts[2], parts[3]]
                : [index + 1, "UNKNOWN", String(move), "-"];

            values.forEach((value, cellIndex) => {
                const cell = document.createElement("td");
                cell.textContent = value;

                if (cellIndex === 3 && parts) {
                    cell.classList.add(
                        parts[3] === "HIT"
                            ? "history-hit"
                            : "history-miss"
                    );
                }

                row.appendChild(cell);
            });

            historyList.appendChild(row);
        });
    } catch (error) {
        console.error("History loading error:", error);
    }
}

async function saveMoveToHistory(actor, row, col, hit) {
    const column = String.fromCharCode(65 + col);
    const result = hit ? "HIT" : "MISS";
    const move = `${actor} Attack ${column}${row + 1} - ${result}`;

    try {
        await callHistoryAPI("add", "POST", move);
        await loadMoveHistory();
        return true;
    } catch (error) {
        console.error("Could not save move history:", error);
        return false;
    }
}

// =====================================
// BOARD AND SHIP MANAGEMENT
// =====================================

function createBoard() {
    return Array.from(
        { length: SIZE },
        () => Array(SIZE).fill(null)
    );
}

function canPlaceShip(board, row, col, size, direction) {
    for (let i = 0; i < size; i++) {
        const r = direction === "vertical" ? row + i : row;
        const c = direction === "horizontal" ? col + i : col;

        if (r >= SIZE || c >= SIZE || board[r][c] !== null) {
            return false;
        }
    }

    return true;
}

function placeShipsRandomly(board) {
    SHIPS.forEach(ship => {
        let placed = false;
        let attempts = 0;

        while (!placed && attempts < 1000) {
            attempts++;

            const row = Math.floor(Math.random() * SIZE);
            const col = Math.floor(Math.random() * SIZE);

            const direction = Math.random() < 0.5
                ? "vertical"
                : "horizontal";

            if (!canPlaceShip(board, row, col, ship.size, direction)) {
                continue;
            }

            for (let i = 0; i < ship.size; i++) {
                const r = direction === "vertical" ? row + i : row;
                const c = direction === "horizontal" ? col + i : col;

                board[r][c] = ship.name;
            }

            placed = true;
        }

        if (!placed) {
            throw new Error("Unable to place ships.");
        }
    });
}

function getPlayerFleet() {
    try {
        const saved = sessionStorage.getItem("battleshipFleet");

        if (!saved) return null;

        const data = JSON.parse(saved);

        if (
            !Array.isArray(data.board) ||
            data.board.length !== SIZE ||
            data.board.some(row =>
                !Array.isArray(row) || row.length !== SIZE
            ) ||
            !Array.isArray(data.ships) ||
            data.ships.length !== SHIPS.length
        ) {
            return null;
        }

        const shipNames = new Set(SHIPS.map(ship => ship.name));

        const validShips = data.ships.every(ship =>
            shipNames.has(ship.name) &&
            Array.isArray(ship.cells) &&
            ship.cells.length === ship.size
        );

        if (!validShips) return null;

        const fleetBoard = data.board.map(row =>
            row.map(cell => shipNames.has(cell) ? cell : null)
        );

        const occupied = fleetBoard.flat().filter(Boolean).length;

        if (occupied !== 17) return null;

        return fleetBoard;
    } catch (error) {
        return null;
    }
}

// =====================================
// ROUND SNAPSHOTS / UNDO
// =====================================

function createRoundSnapshot() {
    return {
        playerShots: playerShots.map(shot => ({ ...shot })),
        enemyShots: enemyShots.map(shot => ({ ...shot })),

        playerHits,
        playerMisses,
        enemyHits,
        enemyMisses,

        gameMessage: document.getElementById("gameMessage").textContent,
        lastSunkMessage,

        computerTargets: computerTargets.map(target => ({ ...target })),

        enemySunkShips: [...enemySunkShips],
        playerSunkShips: [...playerSunkShips],

        moves: 0
    };
}

function updateUndoButton() {
    const undoButton = document.getElementById("undoBtn");
    if (!undoButton) return;

    undoButton.disabled = !(
        backendReady &&
        !turnRequestInProgress &&
        roundSnapshots.length > 0 &&
        (playerTurn || gameOver)
    );
}

// =====================================
// INITIALIZE GAME
// =====================================

async function initializeGame() {
    backendReady = false;
    playerTurn = false;
    gameOver = false;
    turnRequestInProgress = true;

    roundSnapshots = [];
    computerTargets = [];

    enemySunkShips = new Set();
    playerSunkShips = new Set();

    lastSunkMessage = "";
    lastImpact = null;
    lastSunkShip = null;

    playerBoard = getPlayerFleet();

    if (!playerBoard) {
        playerBoard = createBoard();
        placeShipsRandomly(playerBoard);

        document.getElementById("gameMessage").textContent =
            "Demo fleet loaded. Preparing battle...";
    } else {
        document.getElementById("gameMessage").textContent =
            "Your deployed fleet is ready. Preparing battle...";
    }

    enemyBoard = createBoard();
    placeShipsRandomly(enemyBoard);

    playerShots = [];
    enemyShots = [];

    playerHits = 0;
    playerMisses = 0;
    enemyHits = 0;
    enemyMisses = 0;

    document.getElementById("resultOverlay").classList.add("hidden");

    const resultBox = document.querySelector(".result-box");

    if (resultBox) {
        resultBox.classList.remove(
            "victory-animation",
            "defeat-animation"
        );
    }

    renderBoards();
    updateStats();
    updateTurn();
    updateUndoButton();

    try {
        const currentTurn = await callTurnAPI("reset");

        if (currentTurn !== "PLAYER") {
            throw new Error("Backend did not reset to PLAYER.");
        }

        await callHistoryAPI("clear");
        await loadMoveHistory();

        backendReady = true;
        playerTurn = true;
        turnRequestInProgress = false;

        document.getElementById("gameMessage").textContent =
            "Fleet ready! Select an enemy cell to attack.";

        updateTurn();
        renderBoards();
        updateUndoButton();
    } catch (error) {
        console.error(error);
        handleBackendError();
    }
}

function handleBackendError() {
    backendReady = false;
    playerTurn = false;
    turnRequestInProgress = false;

    document.getElementById("gameMessage").textContent =
        "Backend connection lost! Please restart the game.";

    updateTurn();
    renderBoards();
    updateUndoButton();
}

// =====================================
// RENDER BOARDS
// =====================================

function renderBoards() {
    renderBoard("playerBoard", playerBoard, false);
    renderBoard("enemyBoard", enemyBoard, true);
}

function renderBoard(elementId, board, isEnemy) {
    const element = document.getElementById(elementId);
    if (!element) return;

    element.innerHTML = "";
    element.classList.toggle("enemy-board", isEnemy);

    const sunkShips = isEnemy ? enemySunkShips : playerSunkShips;
    const shots = isEnemy ? playerShots : enemyShots;
    const impactBoard = isEnemy ? "enemy" : "player";

    for (let row = 0; row < SIZE; row++) {
        for (let col = 0; col < SIZE; col++) {
            const cell = document.createElement("div");
            cell.classList.add("cell");

            const ship = board[row][col];

            if (!isEnemy && ship !== null) {
                cell.classList.add("ship");
            }

            const isSunk = ship !== null && sunkShips.has(ship);

            if (isSunk) {
                cell.classList.add("sunk");
            }

            const shot = shots.find(
                item => item.row === row && item.col === col
            );

            if (shot) {
                if (shot.hit) {
                    cell.classList.add("hit");
                    cell.textContent = "✕";
                } else {
                    cell.classList.add("miss");
                    cell.textContent = "•";
                }
            }

            const isCurrentImpact =
                shot &&
                lastImpact &&
                lastImpact.board === impactBoard &&
                lastImpact.row === row &&
                lastImpact.col === col;

            if (isCurrentImpact) {
                if (shot.hit) {
                    cell.classList.add("impact-hit");
                } else {
                    cell.classList.add("impact-miss");
                }
            }

            if (
                isEnemy &&
                !shot &&
                playerTurn &&
                backendReady &&
                !gameOver
            ) {
                cell.classList.add("targetable");

                cell.addEventListener("click", () => {
                    playerAttack(row, col);
                });
            }

            element.appendChild(cell);

            // Direct browser animation: independent of CSS keyframes.
            if (isCurrentImpact) {
                if (shot.hit) {
                    animateHit(cell);
                } else {
                    animateMiss(cell);
                }
            }

            // Animate the newly sunk ship cells.
            if (isSunk && lastSunkShip === ship) {
                animateSunkShip(cell);
            }
        }
    }
}

// =====================================
// ATTACK CHECKS
// =====================================

function hasBeenShot(shots, row, col) {
    return shots.some(
        shot => shot.row === row && shot.col === col
    );
}

function isShipSunk(board, shots, shipName) {
    let shipCellFound = false;

    for (let row = 0; row < SIZE; row++) {
        for (let col = 0; col < SIZE; col++) {
            if (board[row][col] !== shipName) continue;

            shipCellFound = true;

            const cellWasHit = shots.some(
                shot =>
                    shot.row === row &&
                    shot.col === col &&
                    shot.hit
            );

            if (!cellWasHit) return false;
        }
    }

    return shipCellFound;
}

// =====================================
// PLAYER ATTACK
// =====================================

async function playerAttack(row, col) {
    if (
        !backendReady ||
        !playerTurn ||
        gameOver ||
        turnRequestInProgress ||
        hasBeenShot(playerShots, row, col)
    ) {
        return;
    }

    lastSunkMessage = "";
    lastSunkShip = null;

    const snapshot = createRoundSnapshot();
    roundSnapshots.push(snapshot);

    turnRequestInProgress = true;
    updateUndoButton();

    const shipName = enemyBoard[row][col];
    const hit = shipName !== null;

    playerShots.push({ row, col, hit });

    triggerImpact(true, row, col, hit ? "hit" : "miss");

    playSound("launch");

    setTimeout(() => {
        playSound(hit ? "hit" : "miss");
    }, 180);

    if (hit) {
        playerHits++;

        if (
            isShipSunk(enemyBoard, playerShots, shipName) &&
            !enemySunkShips.has(shipName)
        ) {
            enemySunkShips.add(shipName);
            lastSunkShip = shipName;

            lastSunkMessage =
                `YOU SUNK THE ${shipName.toUpperCase()}!`;

            document.getElementById("gameMessage").textContent =
                lastSunkMessage;

            playSound("sink");
        } else {
            document.getElementById("gameMessage").textContent =
                "DIRECT HIT! Enemy ship damaged.";
        }
    } else {
        playerMisses++;

        document.getElementById("gameMessage").textContent =
            "MISS! Your attack hit open water.";
    }

    updateStats();
    renderBoards();

    const playerSaved = await saveMoveToHistory(
        "PLAYER",
        row,
        col,
        hit
    );

    if (playerSaved) {
        snapshot.moves++;
    } else {
        handleBackendError();
        return;
    }

    if (checkWinner()) {
        turnRequestInProgress = false;
        updateUndoButton();
        return;
    }

    try {
        const nextTurn = await callTurnAPI("next");

        if (nextTurn !== "COMPUTER") {
            throw new Error("Queue did not switch to COMPUTER.");
        }

        playerTurn = false;
        turnRequestInProgress = false;

        updateTurn();
        renderBoards();
        updateUndoButton();

        setTimeout(computerAttack, 800);
    } catch (error) {
        handleBackendError();
    }
}

// =====================================
// COMPUTER AI
// =====================================

function addComputerTargets(row, col) {
    const directions = [
        { row: -1, col: 0 },
        { row: 1, col: 0 },
        { row: 0, col: -1 },
        { row: 0, col: 1 }
    ];

    directions.forEach(direction => {
        const targetRow = row + direction.row;
        const targetCol = col + direction.col;

        const insideBoard =
            targetRow >= 0 &&
            targetRow < SIZE &&
            targetCol >= 0 &&
            targetCol < SIZE;

        if (!insideBoard) return;

        const alreadyShot = enemyShots.some(
            shot => shot.row === targetRow && shot.col === targetCol
        );

        const alreadyQueued = computerTargets.some(
            target =>
                target.row === targetRow &&
                target.col === targetCol
        );

        if (!alreadyShot && !alreadyQueued) {
            computerTargets.push({
                row: targetRow,
                col: targetCol
            });
        }
    });
}

function chooseComputerTarget() {
    while (computerTargets.length > 0) {
        const target = computerTargets.shift();

        const alreadyShot = enemyShots.some(
            shot =>
                shot.row === target.row &&
                shot.col === target.col
        );

        if (!alreadyShot) return target;
    }

    const availableCells = [];

    for (let row = 0; row < SIZE; row++) {
        for (let col = 0; col < SIZE; col++) {
            if (!hasBeenShot(enemyShots, row, col)) {
                availableCells.push({ row, col });
            }
        }
    }

    if (availableCells.length === 0) return null;

    return availableCells[
        Math.floor(Math.random() * availableCells.length)
    ];
}

// =====================================
// COMPUTER ATTACK
// =====================================

async function computerAttack() {
    if (gameOver || !backendReady) return;

    turnRequestInProgress = true;
    updateUndoButton();

    const target = chooseComputerTarget();

    if (!target) {
        turnRequestInProgress = false;
        updateUndoButton();
        return;
    }

    const { row, col } = target;

    const shipName = playerBoard[row][col];
    const hit = shipName !== null;

    enemyShots.push({ row, col, hit });

    triggerImpact(false, row, col, hit ? "hit" : "miss");

    playSound("launch");

    setTimeout(() => {
        playSound(hit ? "hit" : "miss");
    }, 180);

    if (hit) addComputerTargets(row, col);

    if (hit) {
        enemyHits++;

        if (
            isShipSunk(playerBoard, enemyShots, shipName) &&
            !playerSunkShips.has(shipName)
        ) {
            playerSunkShips.add(shipName);
            lastSunkShip = shipName;

            lastSunkMessage =
                `YOUR ${shipName.toUpperCase()} HAS BEEN SUNK!`;

            playSound("sink");
        } else if (!lastSunkMessage) {
            document.getElementById("gameMessage").textContent =
                "ENEMY HIT! Your ship has been damaged.";
        }
    } else {
        enemyMisses++;

        if (!lastSunkMessage) {
            document.getElementById("gameMessage").textContent =
                "Enemy missed! Your fleet is safe.";
        }
    }

    if (lastSunkMessage) {
        document.getElementById("gameMessage").textContent =
            lastSunkMessage;
    }

    updateStats();
    renderBoards();

    const computerSaved = await saveMoveToHistory(
        "COMPUTER",
        row,
        col,
        hit
    );

    if (computerSaved && roundSnapshots.length > 0) {
        roundSnapshots[roundSnapshots.length - 1].moves++;
    } else {
        handleBackendError();
        return;
    }

    if (checkWinner()) {
        turnRequestInProgress = false;
        updateUndoButton();
        return;
    }

    try {
        const nextTurn = await callTurnAPI("next");

        if (nextTurn !== "PLAYER") {
            throw new Error("Queue did not switch to PLAYER.");
        }

        playerTurn = true;
        turnRequestInProgress = false;

        updateTurn();
        renderBoards();
        updateUndoButton();

        if (lastSunkMessage) {
            document.getElementById("gameMessage").textContent =
                lastSunkMessage;
        }
    } catch (error) {
        handleBackendError();
    }
}

// =====================================
// UNDO LAST ROUND
// =====================================

async function undoLastRound() {
    if (
        !backendReady ||
        turnRequestInProgress ||
        roundSnapshots.length === 0 ||
        (!playerTurn && !gameOver)
    ) {
        return;
    }

    const snapshot = roundSnapshots[roundSnapshots.length - 1];

    if (snapshot.moves < 1) return;

    const undoButton = document.getElementById("undoBtn");

    turnRequestInProgress = true;
    playerTurn = false;
    undoButton.disabled = true;

    document.getElementById("gameMessage").textContent =
        "UNDOING LAST ROUND...";

    updateTurn();
    renderBoards();

    try {
        for (let i = 0; i < snapshot.moves; i++) {
            const result = await callHistoryAPI("undo");

            if (!result.startsWith("Undone move:")) {
                throw new Error("Stack could not undo the move.");
            }
        }

        const currentTurn = await callTurnAPI("reset");

        if (currentTurn !== "PLAYER") {
            throw new Error("Could not reset Queue to PLAYER.");
        }

        playerShots = snapshot.playerShots.map(shot => ({ ...shot }));
        enemyShots = snapshot.enemyShots.map(shot => ({ ...shot }));

        playerHits = snapshot.playerHits;
        playerMisses = snapshot.playerMisses;
        enemyHits = snapshot.enemyHits;
        enemyMisses = snapshot.enemyMisses;

        computerTargets = snapshot.computerTargets.map(
            target => ({ ...target })
        );

        enemySunkShips = new Set(snapshot.enemySunkShips);
        playerSunkShips = new Set(snapshot.playerSunkShips);

        lastSunkMessage = snapshot.lastSunkMessage;
        lastSunkShip = null;
        lastImpact = null;

        document.getElementById("gameMessage").textContent =
            snapshot.gameMessage;

        roundSnapshots.pop();

        gameOver = false;
        playerTurn = true;
        backendReady = true;
        turnRequestInProgress = false;

        document.getElementById("resultOverlay").classList.add("hidden");

        const resultBox = document.querySelector(".result-box");

        if (resultBox) {
            resultBox.classList.remove(
                "victory-animation",
                "defeat-animation"
            );
        }

        updateStats();
        updateTurn();
        renderBoards();

        await loadMoveHistory();
        updateUndoButton();
    } catch (error) {
        console.error("Undo error:", error);
        handleBackendError();

        document.getElementById("gameMessage").textContent =
            "Undo failed. Please restart the game to synchronize the game.";
    }
}

// =====================================
// STATISTICS
// =====================================

function countRemainingShips(board, shots) {
    const remaining = new Set();

    for (let row = 0; row < SIZE; row++) {
        for (let col = 0; col < SIZE; col++) {
            const shipName = board[row][col];

            if (shipName === null) continue;

            const wasHit = shots.some(
                shot =>
                    shot.row === row &&
                    shot.col === col &&
                    shot.hit
            );

            if (!wasHit) remaining.add(shipName);
        }
    }

    return remaining.size;
}

function updateStats() {
    document.getElementById("hitCount").textContent = playerHits;
    document.getElementById("missCount").textContent = playerMisses;
    document.getElementById("enemyHitCount").textContent = enemyHits;
    document.getElementById("enemyMissCount").textContent = enemyMisses;

    document.getElementById("playerShips").textContent =
        countRemainingShips(playerBoard, enemyShots);

    document.getElementById("enemyShips").textContent =
        countRemainingShips(enemyBoard, playerShots);
}

// =====================================
// TURN DISPLAY AND RADAR
// =====================================

function updateTurn() {
    const status = document.getElementById("turnStatus");

    const radar = document.querySelector(".battle-center");
    const statusDot = document.querySelector(".status-dot");

    const computerThinking =
        backendReady &&
        !playerTurn &&
        !gameOver;

    if (radar) {
        radar.classList.toggle("radar-active", computerThinking);
    }

    if (statusDot) {
        statusDot.classList.toggle("radar-pulse", computerThinking);
    }

    if (!backendReady) {
        status.textContent = "CONNECTING TO SERVER...";
        status.style.color = "#f4c46a";
    } else if (gameOver) {
        status.textContent = "BATTLE FINISHED";
        status.style.color = "#f4c46a";
    } else if (playerTurn) {
        status.textContent = "YOUR TURN";
        status.style.color = "#32d9b0";
    } else {
        status.textContent = "COMPUTER THINKING...";
        status.style.color = "#f4c46a";
    }

    updateUndoButton();
}

// =====================================
// WINNER CHECK
// =====================================

function checkWinner() {
    const enemyRemaining = countRemainingShips(enemyBoard, playerShots);
    const playerRemaining = countRemainingShips(playerBoard, enemyShots);

    if (enemyRemaining === 0) {
        finishGame(true);
        return true;
    }

    if (playerRemaining === 0) {
        finishGame(false);
        return true;
    }

    return false;
}

// =====================================
// FINISH GAME
// =====================================

function finishGame(playerWon) {
    gameOver = true;
    playerTurn = false;

    const overlay = document.getElementById("resultOverlay");
    const resultBox = document.querySelector(".result-box");

    document.getElementById("resultIcon").textContent =
        playerWon ? "🏆" : "💥";

    document.getElementById("resultTitle").textContent =
        playerWon ? "VICTORY!" : "DEFEAT!";

    document.getElementById("resultText").textContent =
        playerWon
            ? "Congratulations! You destroyed the enemy fleet."
            : "Your fleet has been destroyed. Better luck next time!";

    if (resultBox) {
        resultBox.classList.remove(
            "victory-animation",
            "defeat-animation"
        );

        void resultBox.offsetWidth;

        resultBox.classList.add(
            playerWon ? "victory-animation" : "defeat-animation"
        );
    }

    overlay.classList.remove("hidden");

    playSound(playerWon ? "victory" : "defeat");

    document.getElementById("turnStatus").textContent =
        "BATTLE FINISHED";

    renderBoards();
    updateTurn();
    updateUndoButton();

    if (lastSunkMessage) {
        document.getElementById("gameMessage").textContent =
            lastSunkMessage;
    }
}

// =====================================
// NAVIGATION AND BUTTONS
// =====================================

document.getElementById("restartBtn").addEventListener("click", () => {
    if (confirm("Start a new battle?")) {
        initializeGame();
    }
});

document.getElementById("playAgainBtn").addEventListener("click", () => {
    initializeGame();
});

document.getElementById("undoBtn").addEventListener(
    "click",
    undoLastRound
);

function goDashboard() {
    window.location.href = "../index.html";
}

document.getElementById("dashboardBtn").addEventListener(
    "click",
    goDashboard
);

document.getElementById("resultDashboardBtn").addEventListener(
    "click",
    goDashboard
);

// =====================================
// START GAME
// =====================================

setupSoundControl();
initializeGame();
