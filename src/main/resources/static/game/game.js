
const BOARD_SIZE = 10;

const shipDefinitions = [
    { id: "carrier", name: "Aircraft Carrier", size: 5 },
    { id: "battleship", name: "Battleship", size: 4 },
    { id: "cruiser", name: "Cruiser", size: 3 },
    { id: "submarine", name: "Submarine", size: 3 },
    { id: "destroyer", name: "Destroyer", size: 2 }
];

let board = [];
let ships = [];
let selectedShipId = "carrier";
let orientation = "horizontal";
let previewPosition = null;

const gameBoard = document.getElementById("gameBoard");
const shipList = document.getElementById("shipList");
const fleetCount = document.getElementById("fleetCount");
const progressFill = document.getElementById("progressFill");
const startBattleBtn = document.getElementById("startBattleBtn");
const startNote = document.getElementById("startNote");

const letters = "ABCDEFGHIJ";

// Create empty 10x10 board
function createEmptyBoard() {
    return Array.from(
        { length: BOARD_SIZE },
        () => Array(BOARD_SIZE).fill(null)
    );
}

// Initialize game
function initializeGame() {
    board = createEmptyBoard();

    ships = shipDefinitions.map(ship => ({
        ...ship,
        placed: false,
        cells: []
    }));

    selectedShipId = "carrier";
    orientation = "horizontal";
    previewPosition = null;

    updateOrientationButtons();
    renderCoordinates();
    renderShips();
    renderBoard();
    updateProgress();
}

// Coordinates
function renderCoordinates() {
    const xCoordinates = document.getElementById("xCoordinates");
    const yCoordinates = document.getElementById("yCoordinates");

    xCoordinates.innerHTML = "";
    yCoordinates.innerHTML = "";

    for (let i = 0; i < BOARD_SIZE; i++) {
        const x = document.createElement("span");
        x.textContent = letters[i];
        xCoordinates.appendChild(x);

        const y = document.createElement("span");
        y.textContent = i + 1;
        yCoordinates.appendChild(y);
    }
}

// Render ships
function renderShips() {
    shipList.innerHTML = "";

    ships.forEach(ship => {
        const item = document.createElement("div");

        item.className = "ship-item";

        if (ship.id === selectedShipId) {
            item.classList.add("selected");
        }

        if (ship.placed) {
            item.classList.add("placed");
        }

        item.innerHTML = `
            <div>
                <div class="ship-name">${ship.name}</div>
                <div class="ship-size">${ship.size} cells</div>
            </div>
            <div class="ship-status">
                ${ship.placed ? "DEPLOYED ✓" :
                    ship.id === selectedShipId ? "SELECTED" : "READY"}
            </div>
        `;

        item.addEventListener("click", () => {
            if (ship.placed) return;

            selectedShipId = ship.id;
            previewPosition = null;

            renderShips();
            renderBoard();
        });

        shipList.appendChild(item);
    });
}

// Render board
function renderBoard() {
    gameBoard.innerHTML = "";

    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            const cell = document.createElement("button");

            cell.type = "button";
            cell.className = "cell";
            cell.dataset.row = row;
            cell.dataset.col = col;

            cell.setAttribute(
                "aria-label",
                `Row ${row + 1}, Column ${letters[col]}`
            );

            if (board[row][col] !== null) {
                cell.classList.add("ship");
            }

            if (previewPosition) {
                const previewCells = getShipCells(
                    previewPosition.row,
                    previewPosition.col,
                    getSelectedShip(),
                    orientation
                );

                const isPreviewCell = previewCells.some(
                    position =>
                        position.row === row && position.col === col
                );

                if (isPreviewCell) {
                    const valid = canPlaceShip(
                        previewPosition.row,
                        previewPosition.col,
                        getSelectedShip(),
                        orientation
                    );

                    cell.classList.add(
                        valid ? "preview" : "invalid-preview"
                    );
                }
            }

            cell.addEventListener("mouseenter", () => {
                previewPosition = { row, col };
                renderBoard();
            });

            cell.addEventListener("click", () => {
                placeSelectedShip(row, col);
            });

            gameBoard.appendChild(cell);
        }
    }
}

function getSelectedShip() {
    return ships.find(ship => ship.id === selectedShipId);
}

// Calculate ship cells
function getShipCells(row, col, ship, direction) {
    if (!ship) return [];

    const cells = [];

    for (let i = 0; i < ship.size; i++) {
        cells.push({
            row: direction === "vertical" ? row + i : row,
            col: direction === "horizontal" ? col + i : col
        });
    }

    return cells;
}

// Validate placement
function canPlaceShip(row, col, ship, direction) {
    if (!ship || ship.placed) return false;

    const cells = getShipCells(row, col, ship, direction);

    for (const position of cells) {
        if (
            position.row < 0 ||
            position.row >= BOARD_SIZE ||
            position.col < 0 ||
            position.col >= BOARD_SIZE
        ) {
            return false;
        }

        if (board[position.row][position.col] !== null) {
            return false;
        }
    }

    return true;
}

// Place selected ship
function placeSelectedShip(row, col) {
    const ship = getSelectedShip();

    if (!ship) return;

    if (!canPlaceShip(row, col, ship, orientation)) {
        startNote.textContent =
            "Invalid position! Choose another location.";
        return;
    }

    const cells = getShipCells(row, col, ship, orientation);

    cells.forEach(position => {
        board[position.row][position.col] = ship.id;
    });

    ship.cells = cells;
    ship.placed = true;

    previewPosition = null;

    const nextShip = ships.find(item => !item.placed);
    selectedShipId = nextShip ? nextShip.id : null;

    renderShips();
    renderBoard();
    updateProgress();
}

// Update progress
function updateProgress() {
    const placedShips = ships.filter(ship => ship.placed).length;
    const percentage = (placedShips / ships.length) * 100;

    fleetCount.textContent = `${placedShips} / ${ships.length}`;
    progressFill.style.width = `${percentage}%`;

    const allPlaced = placedShips === ships.length;

    startBattleBtn.disabled = !allPlaced;

    startNote.textContent = allPlaced
        ? "Fleet deployed successfully. Ready for battle!"
        : `Deploy ${ships.length - placedShips} more ship(s) to unlock battle mode.`;
}

// Orientation buttons
function updateOrientationButtons() {
    document.getElementById("horizontalBtn")
        .classList.toggle("active", orientation === "horizontal");

    document.getElementById("verticalBtn")
        .classList.toggle("active", orientation === "vertical");
}

document.getElementById("horizontalBtn").addEventListener("click", () => {
    orientation = "horizontal";
    previewPosition = null;

    updateOrientationButtons();
    renderBoard();
});

document.getElementById("verticalBtn").addEventListener("click", () => {
    orientation = "vertical";
    previewPosition = null;

    updateOrientationButtons();
    renderBoard();
});

// Random placement
function randomPlacement() {
    board = createEmptyBoard();

    ships.forEach(ship => {
        ship.placed = false;
        ship.cells = [];
    });

    const shuffledShips = [...ships].sort(
        (a, b) => b.size - a.size
    );

    for (const ship of shuffledShips) {
        let placed = false;
        let attempts = 0;

        while (!placed && attempts < 1000) {
            attempts++;

            const row = Math.floor(Math.random() * BOARD_SIZE);
            const col = Math.floor(Math.random() * BOARD_SIZE);

            const direction = Math.random() < 0.5
                ? "horizontal"
                : "vertical";

            if (canPlaceShip(row, col, ship, direction)) {
                const cells = getShipCells(
                    row,
                    col,
                    ship,
                    direction
                );

                cells.forEach(position => {
                    board[position.row][position.col] = ship.id;
                });

                ship.cells = cells;
                ship.placed = true;
                placed = true;
            }
        }

        if (!placed) {
            initializeGame();
            startNote.textContent =
                "Random placement failed. Please try again.";
            return;
        }
    }

    selectedShipId = null;
    previewPosition = null;

    renderShips();
    renderBoard();
    updateProgress();
}

document.getElementById("randomBtn").addEventListener(
    "click",
    randomPlacement
);

// Reset board
document.getElementById("resetBtn").addEventListener(
    "click",
    initializeGame
);

// Save fleet and start battle
startBattleBtn.addEventListener("click", () => {

    if (!ships.every(ship => ship.placed)) {
        startNote.textContent = "Please deploy all five ships first.";
        return;
    }

    // Convert ship IDs into names for battle.js
    const battleBoard = board.map(row =>
        row.map(cellId => {
            const ship = ships.find(item => item.id === cellId);
            return ship ? ship.name : null;
        })
    );

    const fleetData = {
        boardSize: BOARD_SIZE,
        board: battleBoard,

        ships: ships.map(ship => ({
            name: ship.name,
            size: ship.size,
            cells: ship.cells
        }))
    };

    // Save fleet for battle screen
    sessionStorage.setItem(
        "battleshipFleet",
        JSON.stringify(fleetData)
    );

    // Open battle screen
    window.location.href = "battle.html";
});

// Start application
initializeGame();
