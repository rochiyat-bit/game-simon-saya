// Game State
const gameState = {
    sequence: [],
    playerSequence: [],
    level: 1,
    score: 0,
    isPlaying: false,
    isShowingSequence: false,
    maxLevel: 10,
    baseSpeed: 1000, // milliseconds
    speedDecrement: 50 // speed increase per level
};

// DOM Elements
const colorButtons = document.querySelectorAll('.color-btn');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');
const levelDisplay = document.getElementById('level');
const scoreDisplay = document.getElementById('score');
const highScoreDisplay = document.getElementById('highScore');
const messageDisplay = document.getElementById('message');

// Audio Context untuk sound effects
let audioContext;

// Initialize Audio Context
function initAudio() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
}

// Play sound menggunakan Web Audio API
function playSound(frequency, duration = 300) {
    initAudio();

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration / 1000);
}

// Play error sound
function playErrorSound() {
    initAudio();

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 100;
    oscillator.type = 'sawtooth';

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
}

// Play victory sound
function playVictorySound() {
    initAudio();

    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, index) => {
        setTimeout(() => {
            playSound(freq, 200);
        }, index * 150);
    });
}

// Load high score from localStorage
function loadHighScore() {
    const highScore = localStorage.getItem('simonSaysHighScore') || 0;
    highScoreDisplay.textContent = highScore;
    return parseInt(highScore);
}

// Save high score to localStorage
function saveHighScore(score) {
    const currentHighScore = loadHighScore();
    if (score > currentHighScore) {
        localStorage.setItem('simonSaysHighScore', score);
        highScoreDisplay.textContent = score;
        return true;
    }
    return false;
}

// Update display
function updateDisplay() {
    levelDisplay.textContent = gameState.level;
    scoreDisplay.textContent = gameState.score;
}

// Update message
function updateMessage(text, addPulse = false) {
    messageDisplay.textContent = text;
    messageDisplay.classList.toggle('pulse', addPulse);
}

// Light up a button
function lightUpButton(colorIndex, duration = 500) {
    return new Promise((resolve) => {
        const button = document.getElementById(`btn-${colorIndex}`);
        const frequency = parseFloat(button.dataset.sound);

        button.classList.add('active');
        playSound(frequency, duration);

        setTimeout(() => {
            button.classList.remove('active');
            resolve();
        }, duration);
    });
}

// Show the sequence
async function showSequence() {
    gameState.isShowingSequence = true;
    disableButtons();

    updateMessage('Perhatikan!', true);

    await new Promise(resolve => setTimeout(resolve, 500));

    const speed = Math.max(300, gameState.baseSpeed - (gameState.level - 1) * gameState.speedDecrement);

    for (let i = 0; i < gameState.sequence.length; i++) {
        await new Promise(resolve => setTimeout(resolve, 200));
        await lightUpButton(gameState.sequence[i], speed * 0.6);
    }

    gameState.isShowingSequence = false;
    enableButtons();
    updateMessage('Giliran Anda!');
}

// Add random color to sequence
function addToSequence() {
    const randomColor = Math.floor(Math.random() * 4);
    gameState.sequence.push(randomColor);
}

// Start new round
async function startNewRound() {
    gameState.playerSequence = [];
    addToSequence();
    updateDisplay();
    await showSequence();
}

// Check player input
function checkPlayerInput(colorIndex) {
    const currentStep = gameState.playerSequence.length - 1;

    if (gameState.playerSequence[currentStep] !== gameState.sequence[currentStep]) {
        // Wrong input
        gameOver();
        return;
    }

    // Correct input so far
    if (gameState.playerSequence.length === gameState.sequence.length) {
        // Completed this round
        gameState.score += gameState.level * 10;
        updateDisplay();

        if (gameState.level >= gameState.maxLevel) {
            // Won the game!
            winGame();
        } else {
            // Next level
            gameState.level++;
            updateMessage('Benar! 🎉');
            disableButtons();

            setTimeout(() => {
                startNewRound();
            }, 1500);
        }
    }
}

// Handle button click/touch
function handleColorButton(colorIndex) {
    if (gameState.isShowingSequence || !gameState.isPlaying) {
        return;
    }

    gameState.playerSequence.push(colorIndex);
    lightUpButton(colorIndex, 300);
    checkPlayerInput(colorIndex);
}

// Disable buttons
function disableButtons() {
    colorButtons.forEach(btn => {
        btn.classList.add('disabled');
        btn.disabled = true;
    });
}

// Enable buttons
function enableButtons() {
    colorButtons.forEach(btn => {
        btn.classList.remove('disabled');
        btn.disabled = false;
    });
}

// Start game
function startGame() {
    initAudio();

    gameState.sequence = [];
    gameState.playerSequence = [];
    gameState.level = 1;
    gameState.score = 0;
    gameState.isPlaying = true;

    startBtn.disabled = true;
    startBtn.textContent = 'Bermain...';

    updateDisplay();
    updateMessage('Mulai!');

    setTimeout(() => {
        startNewRound();
    }, 1000);
}

// Game over
function gameOver() {
    gameState.isPlaying = false;

    playErrorSound();

    const gameBoard = document.querySelector('.game-board');
    gameBoard.classList.add('error');
    setTimeout(() => gameBoard.classList.remove('error'), 500);

    updateMessage('Game Over! 😢');
    disableButtons();

    startBtn.disabled = false;
    startBtn.textContent = 'Main Lagi';

    const isNewHighScore = saveHighScore(gameState.score);

    if (isNewHighScore) {
        setTimeout(() => {
            updateMessage('High Score Baru! 🏆');
        }, 1000);
    }
}

// Win game
function winGame() {
    gameState.isPlaying = false;

    playVictorySound();

    const gameBoard = document.querySelector('.game-board');
    gameBoard.classList.add('victory');
    setTimeout(() => gameBoard.classList.remove('victory'), 500);

    updateMessage('Menang! 🏆🎉');
    disableButtons();

    startBtn.disabled = false;
    startBtn.textContent = 'Main Lagi';

    saveHighScore(gameState.score);
}

// Reset game
function resetGame() {
    gameState.sequence = [];
    gameState.playerSequence = [];
    gameState.level = 1;
    gameState.score = 0;
    gameState.isPlaying = false;
    gameState.isShowingSequence = false;

    updateDisplay();
    updateMessage('Tekan Start');

    startBtn.disabled = false;
    startBtn.textContent = 'Start Game';

    disableButtons();
}

// Event Listeners untuk buttons
colorButtons.forEach((button) => {
    const colorIndex = parseInt(button.dataset.color);

    // Mouse click
    button.addEventListener('click', () => {
        handleColorButton(colorIndex);
    });

    // Touch events untuk mobile
    button.addEventListener('touchstart', (e) => {
        e.preventDefault(); // Prevent double firing with click
        handleColorButton(colorIndex);
    });

    // Keyboard support
    button.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleColorButton(colorIndex);
        }
    });
});

// Start button
startBtn.addEventListener('click', startGame);

// Reset button
resetBtn.addEventListener('click', resetGame);

// Keyboard controls
document.addEventListener('keydown', (e) => {
    if (!gameState.isPlaying || gameState.isShowingSequence) {
        return;
    }

    // 1, 2, 3, 4 keys untuk color buttons
    const keyMap = {
        '1': 0,
        '2': 1,
        '3': 2,
        '4': 3
    };

    if (keyMap.hasOwnProperty(e.key)) {
        handleColorButton(keyMap[e.key]);
    }
});

// Prevent zoom on double tap for mobile
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) {
        e.preventDefault();
    }
    lastTouchEnd = now;
}, false);

// Initialize
window.addEventListener('load', () => {
    loadHighScore();
    updateDisplay();
    updateMessage('Tekan Start');
    disableButtons();
});

// Prevent page scrolling on touch for game area
const gameBoard = document.querySelector('.game-board');
gameBoard.addEventListener('touchmove', (e) => {
    e.preventDefault();
}, { passive: false });
