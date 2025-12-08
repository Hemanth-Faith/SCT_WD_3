// Game State
let gameState = {
    board: ['', '', '', '', '', '', '', '', ''],
    currentPlayer: 'X',
    isGameActive: true,
    gameMode: 'pvp', // 'pvp' or 'pvc'
    scores: {
        X: 0,
        O: 0,
        draw: 0
    }
};

// Track consecutive wins (streaks) for players
gameState.streaks = { X: 0, O: 0 };

// Winning combinations
const winningConditions = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
];

// DOM Elements
const cells = document.querySelectorAll('.cell');
const turnDisplay = document.getElementById('turnDisplay');
const resetBtn = document.getElementById('resetBtn');
const resetScoreBtn = document.getElementById('resetScoreBtn');
const pvpBtn = document.getElementById('pvpBtn');
const pvcBtn = document.getElementById('pvcBtn');
const winnerModal = document.getElementById('winnerModal');
const winnerText = document.getElementById('winnerText');
const playAgainBtn = document.getElementById('playAgainBtn');
const scoreXDisplay = document.getElementById('scoreX');
const scoreODisplay = document.getElementById('scoreO');
const scoreDrawDisplay = document.getElementById('scoreDraw');
const hintBtn = document.getElementById('hintBtn');
const rulesBtn = document.getElementById('rulesBtn');
const rulesModal = document.getElementById('rulesModal');
const closeRulesBtn = document.getElementById('closeRulesBtn');
const darkModeBtn = document.getElementById('darkModeBtn');

// Initialize game
function init() {
    cells.forEach(cell => {
        cell.addEventListener('click', handleCellClick);
    });
    
    resetBtn.addEventListener('click', resetGame);
    resetScoreBtn.addEventListener('click', resetScore);
    pvpBtn.addEventListener('click', () => setGameMode('pvp'));
    pvcBtn.addEventListener('click', () => setGameMode('pvc'));
    if (hintBtn) hintBtn.addEventListener('click', handleHintClick);
    if (rulesBtn) rulesBtn.addEventListener('click', () => rulesModal.classList.add('show'));
    if (closeRulesBtn) closeRulesBtn.addEventListener('click', () => rulesModal.classList.remove('show'));
    if (darkModeBtn) darkModeBtn.addEventListener('click', toggleDarkMode);
    playAgainBtn.addEventListener('click', () => {
        winnerModal.classList.remove('show');
        resetGame();
    });
    
    // Apply saved theme on page load
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-mode');
        if (darkModeBtn) darkModeBtn.textContent = '☀️';
    }

    updateDisplay();
    // Ensure commentary/streak UI reflects current state on load
    updateStreakUI();
}

// Toggle dark mode
function toggleDarkMode() {
    const body = document.body;
    body.classList.toggle('dark-mode');

    if (body.classList.contains('dark-mode')) {
        localStorage.setItem('theme', 'dark');
        if (darkModeBtn) darkModeBtn.textContent = '☀️';
    } else {
        localStorage.setItem('theme', 'light');
        if (darkModeBtn) darkModeBtn.textContent = '🌙';
    }
}

// Handle hint button click
function handleHintClick() {
    giveHint();
}

// Provide a suggested move for the current player and visually highlight it briefly
function giveHint() {
    if (!gameState.isGameActive) return;

    // If player vs computer and it's the computer's turn, don't provide a hint
    if (gameState.gameMode === 'pvc' && gameState.currentPlayer === 'O') {
        return;
    }

    // Clear any previous hint highlights
    cells.forEach(c => c.classList.remove('hint'));

    const player = gameState.currentPlayer;
    const opponent = player === 'X' ? 'O' : 'X';

    // 1) Try winning move for the player
    let move = findBestMove(player);

    // 2) If none, try block opponent's winning move
    if (move === -1) {
        move = findBestMove(opponent);
    }

    // 3) Take center
    if (move === -1 && gameState.board[4] === '') {
        move = 4;
    }

    // 4) Take a corner
    if (move === -1) {
        const corners = [0, 2, 6, 8];
        const availableCorners = corners.filter(i => gameState.board[i] === '');
        if (availableCorners.length > 0) {
            move = availableCorners[Math.floor(Math.random() * availableCorners.length)];
        }
    }

    // 5) Take any available cell
    if (move === -1) {
        const available = gameState.board
            .map((v, idx) => v === '' ? idx : null)
            .filter(i => i !== null);
        if (available.length > 0) {
            move = available[Math.floor(Math.random() * available.length)];
        }
    }

    // If we have a valid move, visually highlight it briefly
    if (typeof move === 'number' && move >= 0 && gameState.board[move] === '') {
        const target = cells[move];
        if (!target) return;

        // briefly disable the hint button to prevent spam
        if (hintBtn) hintBtn.disabled = true;

        target.classList.add('hint');
        // Remove hint after animation duration and re-enable button
        setTimeout(() => {
            target.classList.remove('hint');
            if (hintBtn) hintBtn.disabled = false;
        }, 2200);
    }
}

// Handle cell click
function handleCellClick(event) {
    const cell = event.target;
    const cellIndex = parseInt(cell.getAttribute('data-index'));
    
    // Check if cell is already taken or game is not active
    if (gameState.board[cellIndex] !== '' || !gameState.isGameActive) {
        return;
    }
    
    // Make move
    makeMove(cellIndex, gameState.currentPlayer);
    
    // Check for win or draw
    if (checkWinner()) {
        return;
    }
    
    if (checkDraw()) {
        return;
    }
    
    // Switch player
    switchPlayer();
    
    // Computer's turn in PvC mode
    if (gameState.gameMode === 'pvc' && gameState.currentPlayer === 'O' && gameState.isGameActive) {
        setTimeout(computerMove, 500);
    }
}

// Make a move
function makeMove(index, player) {
    gameState.board[index] = player;
    const cell = cells[index];
    cell.textContent = player;
    cell.classList.add('taken', player.toLowerCase());
}

// Switch player
function switchPlayer() {
    gameState.currentPlayer = gameState.currentPlayer === 'X' ? 'O' : 'X';
    updateDisplay();
}

// Pure check for a winning condition on a given board
// Returns an object { winner: 'X'|'O', combination: [a,b,c] } or null if no winner
function checkWin(board) {
    for (let i = 0; i < winningConditions.length; i++) {
        const [a, b, c] = winningConditions[i];
        if (board[a] && board[a] === board[b] && board[b] === board[c]) {
            return { winner: board[a], combination: [a, b, c] };
        }
    }
    return null;
}

// Adapter that uses the game state and performs UI updates
function checkWinner() {
    const result = checkWin(gameState.board);
    if (result) {
        gameState.isGameActive = false;
        highlightWinningCells(result.combination);
        announceWinner(result.winner);
        updateScore(result.winner);
        return true;
    }

    return false;
}

// Check for draw
function checkDraw() {
    if (!gameState.board.includes('')) {
        gameState.isGameActive = false;
        announceDraw();
        updateScore('draw');
        return true;
    }
    return false;
}

// Highlight winning cells
function highlightWinningCells(combination) {
    combination.forEach(index => {
        cells[index].classList.add('winner');
    });
}

// Announce winner
function announceWinner(player) {
    const playerName = gameState.gameMode === 'pvc' && player === 'O' ? 'Computer' : `Player ${player}`;
    winnerText.textContent = `🎉 ${playerName} Wins! 🎉`;
    setTimeout(() => {
        winnerModal.classList.add('show');
    }, 500);
}

// Announce draw
function announceDraw() {
    winnerText.textContent = "It's a Draw! 🤝";
    setTimeout(() => {
        winnerModal.classList.add('show');
    }, 500);
}

// Update score
function updateScore(winner) {
    if (winner === 'draw') {
        // Update draws and reset streaks (draw breaks consecutive wins)
        gameState.scores.draw++;
        scoreDrawDisplay.textContent = gameState.scores.draw;
        gameState.streaks.X = 0;
        gameState.streaks.O = 0;
    } else {
        // Normal win: update score and streaks
        gameState.scores[winner]++;
        if (winner === 'X') {
            scoreXDisplay.textContent = gameState.scores.X;
        } else {
            scoreODisplay.textContent = gameState.scores.O;
        }

        // Increment winner's streak and reset opponent's streak
        gameState.streaks[winner]++;
        const other = winner === 'X' ? 'O' : 'X';
        gameState.streaks[other] = 0;
    }

    // Reflect streak UI changes
    updateStreakUI();
}

function updateStreakUI() {
    const xBox = document.getElementById('scoreXBox');
    const oBox = document.getElementById('scoreOBox');
    const commentaryEl = document.getElementById('commentary');

    if (xBox) {
        if (gameState.streaks.X >= 3) {
            xBox.classList.add('hot-streak');
        } else {
            xBox.classList.remove('hot-streak');
        }
    }

    if (oBox) {
        if (gameState.streaks.O >= 3) {
            oBox.classList.add('hot-streak');
        } else {
            oBox.classList.remove('hot-streak');
        }
    }

    // Update commentary below the scoreboard
    if (commentaryEl) {
        // clear variant classes
        commentaryEl.classList.remove('dominant', 'hot', 'momentum');

        const sx = gameState.streaks.X || 0;
        const so = gameState.streaks.O || 0;

        // helper to build player label (account for computer)
        const playerLabel = (p) => {
            if (gameState.gameMode === 'pvc' && p === 'O') return 'Computer';
            return `Player ${p}`;
        };

        let message = 'Good luck — may the best player win!';
        let variant = '';

        if (sx === 0 && so === 0) {
            // default message (no streaks)
            message = 'Good luck — may the best player win!';
        } else if (sx > so) {
            if (sx > 5) {
                message = `${playerLabel('X')} is dominating the game!`;
                variant = 'dominant';
            } else if (sx >= 4) {
                message = `${playerLabel('X')} is on a hot streak!`;
                variant = 'hot';
            } else {
                message = `${playerLabel('X')} is gaining momentum.`;
                variant = 'momentum';
            }
        } else if (so > sx) {
            if (so > 5) {
                message = `${playerLabel('O')} is dominating the game!`;
                variant = 'dominant';
            } else if (so >= 4) {
                message = `${playerLabel('O')} is on a hot streak!`;
                variant = 'hot';
            } else {
                message = `${playerLabel('O')} is gaining momentum.`;
                variant = 'momentum';
            }
        } else {
            // equal non-zero streaks
            message = 'Both players are trading wins — stay focused!';
            variant = '';
        }

        commentaryEl.textContent = message;
        if (variant) commentaryEl.classList.add(variant);
    }
}

// Computer move (AI)
function computerMove() {
    if (!gameState.isGameActive) return;
    
    // Try to win
    let move = findBestMove('O');
    if (move !== -1) {
        makeMove(move, 'O');
        if (checkWinner() || checkDraw()) return;
        switchPlayer();
        return;
    }
    
    // Block player from winning
    move = findBestMove('X');
    if (move !== -1) {
        makeMove(move, 'O');
        if (checkWinner() || checkDraw()) return;
        switchPlayer();
        return;
    }
    
    // Take center if available
    if (gameState.board[4] === '') {
        makeMove(4, 'O');
        if (checkWinner() || checkDraw()) return;
        switchPlayer();
        return;
    }
    
    // Take a corner
    const corners = [0, 2, 6, 8];
    const availableCorners = corners.filter(index => gameState.board[index] === '');
    if (availableCorners.length > 0) {
        const randomCorner = availableCorners[Math.floor(Math.random() * availableCorners.length)];
        makeMove(randomCorner, 'O');
        if (checkWinner() || checkDraw()) return;
        switchPlayer();
        return;
    }
    
    // Take any available cell
    const availableCells = gameState.board
        .map((cell, index) => cell === '' ? index : null)
        .filter(index => index !== null);
    
    if (availableCells.length > 0) {
        const randomCell = availableCells[Math.floor(Math.random() * availableCells.length)];
        makeMove(randomCell, 'O');
        if (checkWinner() || checkDraw()) return;
        switchPlayer();
    }
}

// Find best move for AI
function findBestMove(player) {
    for (let i = 0; i < winningConditions.length; i++) {
        const [a, b, c] = winningConditions[i];
        const cells = [gameState.board[a], gameState.board[b], gameState.board[c]];
        
        // Count player's marks in this combination
        const playerCount = cells.filter(cell => cell === player).length;
        const emptyCount = cells.filter(cell => cell === '').length;
        
        // If player has 2 marks and one empty, return the empty position
        if (playerCount === 2 && emptyCount === 1) {
            if (gameState.board[a] === '') return a;
            if (gameState.board[b] === '') return b;
            if (gameState.board[c] === '') return c;
        }
    }
    return -1;
}

// Set game mode
function setGameMode(mode) {
    // Only perform actions if the mode actually changes
    if (gameState.gameMode === mode) return;

    gameState.gameMode = mode;

    if (mode === 'pvp') {
        pvpBtn.classList.add('active');
        pvcBtn.classList.remove('active');
    } else {
        pvcBtn.classList.add('active');
        pvpBtn.classList.remove('active');
    }

    resetScore();
    resetGame();
}

// Reset game
function resetGame() {
    gameState.board = ['', '', '', '', '', '', '', '', ''];
    gameState.currentPlayer = 'X';
    gameState.isGameActive = true;
    
    cells.forEach(cell => {
        cell.textContent = '';
        cell.classList.remove('taken', 'x', 'o', 'winner');
    });
    
    winnerModal.classList.remove('show');
    updateDisplay();
}

// Reset score
function resetScore() {
    gameState.scores = { X: 0, O: 0, draw: 0 };
    scoreXDisplay.textContent = '0';
    scoreODisplay.textContent = '0';
    scoreDrawDisplay.textContent = '0';
    // Reset streaks and UI highlights
    gameState.streaks = { X: 0, O: 0 };
    updateStreakUI();
}

// Update display
function updateDisplay() {
    if (gameState.isGameActive) {
        if (gameState.gameMode === 'pvc' && gameState.currentPlayer === 'O') {
            turnDisplay.textContent = "Computer's Turn";
        } else {
            turnDisplay.textContent = `Player ${gameState.currentPlayer}'s Turn`;
        }
    }
}

// Initialize the game when page loads
init();
