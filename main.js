// get id of elements
const canvas = document.getElementById("myCanvas");
const ctx = canvas.getContext("2d");
const canvas2 = document.getElementById("canvas2");
const ctx2 = canvas2.getContext("2d");

// audio and music
const audioElement = document.getElementById("bgm");
const btnBgm = document.getElementById("btn-bgm");
const barBgm = document.getElementById("bar-bgm");
const btnSfx = document.getElementById("btn-sfx");
const barSfx = document.getElementById("bar-sfx");

// level and buttons
const btnLvl1 = document.getElementById("btn-lvl1");
const btnLvl2 = document.getElementById("btn-lvl2");
const btnLvl3 = document.getElementById("btn-lvl3"); 
const btnRestart = document.getElementById("btn-restart"); // Restart button
const btnNewGame = document.getElementById("btn-new-game"); // New Game button

// score and highscore
const scoreVal = document.getElementById("score-val");
const highScoreVal = document.getElementById("high-score-val"); 
const btnNext = document.getElementById("btn-next");

// Api, level score and highScore
let currentLevel = parseInt(localStorage.getItem("game_current_level")) || 1;
let score = parseInt(localStorage.getItem("game_current_score")) || 0;
let highScore = parseInt(localStorage.getItem("game_high_score")) || 0;

// update up when user launch again
if (scoreVal) scoreVal.innerText = score;
if (highScoreVal) highScoreVal.innerText = highScore;

// grid and player position
const size = 50; 
let x = 0; 
let y = canvas.height - size; 

let playerColor = { r: 0, y: 0, b: 1 };
let currentOperator = null;

// Audio
let isMusicPlaying = false; 
let isAudioInitialized = false; 
let audioContext;
let bgmGainNode;
let isSfxEnabled = true; 

// Active entities on game board
let items = [];

// button hightlight
function updateLevelButtonStyles() {
    const defaultStyle = { backgroundColor: "", color: "", fontWeight: "normal" };
    if (btnLvl1) Object.assign(btnLvl1.style, defaultStyle);
    if (btnLvl2) Object.assign(btnLvl2.style, defaultStyle);
    if (btnLvl3) Object.assign(btnLvl3.style, defaultStyle);

    // Active state properties (#81d4fa Light Blue theme)
    const activeStyle = { backgroundColor: "#81d4fa", color: "#0d47a1", fontWeight: "bold" };
    if (currentLevel === 1 && btnLvl1) Object.assign(btnLvl1.style, activeStyle);
    if (currentLevel === 2 && btnLvl2) Object.assign(btnLvl2.style, activeStyle);
    if (currentLevel === 3 && btnLvl3) Object.assign(btnLvl3.style, activeStyle);
}

// player color
function getPlayerColorString() {
    const { r, y, b } = playerColor;

    if (r === 0 && y === 0 && b === 1) return "rgb(0, 0, 255)";     // Blue
    if (r === 1 && y === 0 && b === 0) return "rgb(255, 0, 0)";     // Red
    if (r === 0 && y === 1 && b === 0) return "rgb(255, 235, 59)";  // Yellow
    if (r === 1 && y === 0 && b === 1) return "rgb(156, 39, 176)";  // Purple Red + Blue)
    if (r === 0 && y === 1 && b === 1) return "rgb(74, 175, 80)";   // Green (Yellow + Blue
    if (r === 1 && y === 1 && b === 0) return "rgb(255, 152, 0)";   // Orange (Red + Yellow)
    if (r === 1 && y === 1 && b === 1) return "rgb(33, 33, 33)";     // Dark Slate Mix

    return "rgb(240, 240, 240)";                                    
}

function checkLevelComplete() {
    let isWin = false;

    // Stage victory state verification
    if (currentLevel === 1 && playerColor.r === 1 && playerColor.y === 0 && playerColor.b === 1) isWin = true;
    else if (currentLevel === 2 && playerColor.r === 0 && playerColor.y === 1 && playerColor.b === 1) isWin = true;
    else if (currentLevel === 3 && playerColor.r === 1 && playerColor.y === 0 && playerColor.b === 0) isWin = true;

    if (isWin) {
        console.log("Here, win");
        score += 1000;                 
        if (scoreVal) scoreVal.innerText = score;    

        // Persist session score state values
        localStorage.setItem("game_current_score", score);

        // Evaluate historical records
        if (score > highScore) {
            highScore = score;
            if (highScoreVal) highScoreVal.innerText = highScore;
            localStorage.setItem("game_high_score", highScore);
        }

        if (btnNext) btnNext.style.display = "block"; 
    }
}


function checkCollision() {
    for (let i = 0; i < items.length; i++) {
        let item = items[i];

        if (x === item.x && y === item.y) {
            // Operator block intersection
            if (item.type === "+" || item.type === "-") {
                currentOperator = item.type;
                console.log(`Operator item picked up: ${currentOperator}`);
                items.splice(i, 1);
                break;
            }
            
            // Pigment block intersection
            if (item.type === "color") {
                if (currentOperator === null) {
                    console.log("No operator active. Pigment absorption failed.");
                    return; 
                }
                
                const isRed = item.colorName === "red";
                const isYellow = item.colorName === "yellow";
                const isBlue = item.colorName === "blue";
                const bitValue = currentOperator === "+" ? 1 : 0;

                // Mutate color profiles based on operator bit injection
                if (isRed) playerColor.r = bitValue;
                if (isYellow) playerColor.y = bitValue;
                if (isBlue) playerColor.b = bitValue;

                console.log(`Current channels - R:${playerColor.r}, Y:${playerColor.y}, B:${playerColor.b}`);

                currentOperator = null; 
                items.splice(i, 1);     
                checkLevelComplete();
                break;
            }
        }
    }
}


function getRandomGridPosition() {
    const maxCols = 16, maxRows = 10; 
    let randomX, randomY, isOverlap;

    do {
        isOverlap = false;
        randomX = Math.floor(Math.random() * maxCols) * size;
        randomY = Math.floor(Math.random() * maxRows) * size;

        if (randomX === 0 && randomY === 450) isOverlap = true; // Safeguard player spawn point

        for (let item of items) {
            if (item.x === randomX && item.y === randomY) isOverlap = true;
        }
    } while (isOverlap);

    return { x: randomX, y: randomY };
}


function initLevelItems() {
    items = []; 
    x = 0;
    y = canvas.height - size;
    currentOperator = null;
    if (btnNext) btnNext.style.display = "none"; 

    // Synchronize latest active level to browser memory
    localStorage.setItem("game_current_level", currentLevel);
    updateLevelButtonStyles();

    if (currentLevel === 1) {
        playerColor = { r: 0, y: 0, b: 1 }; // Blue
        let posColor = getRandomGridPosition();
        items.push({ x: posColor.x, y: posColor.y, type: "color", colorName: "red", color: "rgb(255, 0, 0)" });
        let posPlus = getRandomGridPosition();
        items.push({ x: posPlus.x, y: posPlus.y, type: "+" });
    } 
    else if (currentLevel === 2) {
        playerColor = { r: 0, y: 1, b: 0 }; // Yellow
        let posColor = getRandomGridPosition();
        items.push({ x: posColor.x, y: posColor.y, type: "color", colorName: "blue", color: "rgb(0, 0, 255)" });
        let posColor2 = getRandomGridPosition();
        items.push({ x: posColor2.x, y: posColor2.y, type: "color", colorName: "black", color: "rgb(0, 0, 0)" });
        let posPlus = getRandomGridPosition();
        items.push({ x: posPlus.x, y: posPlus.y, type: "+" });
    }
    else if (currentLevel === 3) {
        playerColor = { r: 1, y: 1, b: 0 }; // Orange Mix
        let posColor1 = getRandomGridPosition();
        items.push({ x: posColor1.x, y: posColor1.y, type: "color", colorName: "yellow", color: "rgb(255, 235, 59)" });
        let posColor2 = getRandomGridPosition();
        items.push({ x: posColor2.x, y: posColor2.y, type: "color", colorName: "blue", color: "rgb(0, 0, 255)" });
        let posColor3 = getRandomGridPosition();
        items.push({ x: posColor3.x, y: posColor3.y, type: "color", colorName: "red", color: "rgb(255, 0, 0)" });
        let posMinus = getRandomGridPosition();
        items.push({ x: posMinus.x, y: posMinus.y, type: "-" });
    }
}

// Initial engine environment trigger
initLevelItems();


function drawTargetColorLabel() {
    ctx2.clearRect(0, 0, canvas2.width, canvas2.height);

    if (currentLevel === 1) ctx2.fillStyle = "rgb(156, 39, 176)";      // Target: Purple
    else if (currentLevel === 2) ctx2.fillStyle = "rgb(74, 175, 80)";  // Target: Green
    else if (currentLevel === 3) ctx2.fillStyle = "rgb(255, 0, 0)";    // Target: Red

    ctx2.fillRect(0, 0, canvas2.width, canvas2.height);
    ctx2.strokeStyle = "#000000"; 
    ctx2.lineWidth = 2; 
    ctx2.strokeRect(0, 0, canvas2.width, canvas2.height);
}

// play background music
function playBackgroundMusic() {
    if (isMusicPlaying) return; 
    if (!isAudioInitialized) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        audioContext = new AudioContextClass();
        const track = audioContext.createMediaElementSource(audioElement);
        bgmGainNode = audioContext.createGain();
        track.connect(bgmGainNode);
        bgmGainNode.connect(audioContext.destination);
        isAudioInitialized = true; 
        
        audioElement.play(); 
    }
    
    barBgm.value = 20; 
    if (bgmGainNode) {
        bgmGainNode.gain.setValueAtTime(barBgm.value / 100, audioContext.currentTime); 
    }

    if (audioContext.state === 'suspended') {
        audioContext.resume()
    }
    isMusicPlaying = true;
}

btnBgm.addEventListener("click", function() { 
    if (btnBgm.classList.contains("off")) { 
        btnBgm.classList.remove("off"); 
        btnBgm.classList.add("on"); 
        playBackgroundMusic(); 
    } else { 
        btnBgm.classList.remove("on"); 
        btnBgm.classList.add("off"); 
        barBgm.value = 0; 
        
        if (audioContext && audioContext.state === 'running') {
            audioContext.suspend()
        }
        isMusicPlaying = false; 
    } 
});

barBgm.addEventListener("input", function() { 
    let volume = barBgm.value / 100; 
    
    if (barBgm.value == 0) {
        btnBgm.classList.remove("on"); 
        btnBgm.classList.add("off"); 
        
        if (audioContext && audioContext.state === 'running') {
            audioContext.suspend();
        }
        isMusicPlaying = false; 
    } else if (barBgm.value > 0 && !isMusicPlaying) { 
        btnBgm.classList.remove("off"); 
        btnBgm.classList.add("on"); 
        
        if (!isAudioInitialized) {
            playBackgroundMusic();
        } else {
            if (audioContext.state === 'suspended') {
                audioContext.resume();
            }
            isMusicPlaying = true; 
        }
    } 
    
    if (bgmGainNode) { 
        bgmGainNode.gain.setValueAtTime(volume, audioContext.currentTime); 
    } 
});



let sfxGainNode; 

function playSound() {
    if (!isSfxEnabled || barSfx.value == 0) return;
    
    if (!audioContext) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        audioContext = new AudioContextClass();
    }
    
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }

    if (!sfxGainNode) {
        sfxGainNode = audioContext.createGain();
        sfxGainNode.connect(audioContext.destination);
    }

    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    
    osc.type = "sine"; 
    osc.frequency.setValueAtTime(300, audioContext.currentTime); 
    
    let sfxVolume = barSfx.value / 100;
    gain.gain.setValueAtTime(sfxVolume, audioContext.currentTime); 
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.08);
    
    osc.connect(gain);
    gain.connect(sfxGainNode);
    
    osc.start();
    osc.stop(audioContext.currentTime + 0.08);
}

btnSfx.addEventListener("click", function() { 
    if (btnSfx.classList.contains("off")) { 
        btnSfx.classList.remove("off"); 
        btnSfx.classList.add("on"); 
        isSfxEnabled = true; 
        barSfx.value = 20; 
        
        if (sfxGainNode) {
            sfxGainNode.gain.setValueAtTime(1, audioContext.currentTime);
        }
        playSound(); 
    } else { 
        btnSfx.classList.remove("on"); 
        btnSfx.classList.add("off"); 
        isSfxEnabled = false; 
        barSfx.value = 0; 
        
        if (sfxGainNode) {
            sfxGainNode.gain.setValueAtTime(0, audioContext.currentTime);
        }
    } 
});

barSfx.addEventListener("input", function() { 
    if (barSfx.value == 0) {
        btnSfx.classList.remove("on"); 
        btnSfx.classList.add("off"); 
        isSfxEnabled = false; 
        
        if (sfxGainNode) {
            sfxGainNode.gain.setValueAtTime(0, audioContext.currentTime);
        }
    } else if (barSfx.value > 0) { 
        if (!isSfxEnabled) {
            btnSfx.classList.remove("off"); 
            btnSfx.classList.add("on"); 
            isSfxEnabled = true; 
        }
        
        if (sfxGainNode) {
            sfxGainNode.gain.setValueAtTime(1, audioContext.currentTime);
        }
        playSound(); 
    } 
});

// listener of keys
window.addEventListener("keydown", function(event) {
    let moved = false;
    if (event.key === "ArrowLeft" && x > 0) { 
        x -= size; 
        moved = true; 
    }
    if (event.key === "ArrowRight" && x < canvas.width - size) {
         x += size; 
         moved = true; 
    }
    if (event.key === "ArrowUp" && y > 0) { 
        y -= size; 
        moved = true; 
    }
    if (event.key === "ArrowDown" && y < canvas.height - size) { 
        y += size; 
        moved = true; 
    }

    if (moved) {
        playSound();
        checkCollision();
    }
});

// Stage specific direct jump commands
btnLvl1.addEventListener("click", () => { 
    currentLevel = 1; 
    initLevelItems(); 
    drawTargetColorLabel(); 
});
btnLvl2.addEventListener("click", () => { 
    currentLevel = 2; 
    initLevelItems(); 
    drawTargetColorLabel(); 
});
if (btnLvl3) btnLvl3.addEventListener("click", () => { 
    currentLevel = 3; 
    initLevelItems(); 
    drawTargetColorLabel(); });

// restart button Listener
if (btnRestart) {
    btnRestart.addEventListener("click", function() {
        console.log(`🔄 Restarting current level: ${currentLevel}. Scores are preserved.`);
        initLevelItems();
        drawTargetColorLabel();
    });
}

// new game button Listener
if (btnNewGame) {
    btnNewGame.addEventListener("click", function() {
        console.log("🔄 Starting a completely new game. Resetting level to 1 and clearing score.");
        currentLevel = 1; 
        score = 0;        
        if (scoreVal) scoreVal.innerText = score;
        localStorage.setItem("game_current_level", currentLevel);
        localStorage.setItem("game_current_score", score);
        initLevelItems();
        drawTargetColorLabel();
    });
}

// Next level action trigger loop cycle
btnNext.addEventListener("click", function() {
    if (currentLevel === 1) currentLevel = 2;
    else if (currentLevel === 2) currentLevel = 3;
    else currentLevel = 1; 
    initLevelItems();        
    drawTargetColorLabel();  
});

// interface
function drawGrid() {
    // canva draw
    ctx.strokeStyle = "rgba(0, 0, 0, 0.1)";
    ctx.lineWidth = 1;                    
    ctx.setLineDash([5, 5]);               

    for (let i = 1; i < 16; i++) {
        ctx.beginPath(); ctx.moveTo(i * 50, 0); ctx.lineTo(i * 50, canvas.height); ctx.stroke();
    }
    for (let j = 1; j < 10; j++) {
        ctx.beginPath(); ctx.moveTo(0, j * 50); ctx.lineTo(canvas.width, j * 50); ctx.stroke();
    }
    ctx.setLineDash([]); 
}

// main function
function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGrid();

    // Loop-render active components
    for (let item of items) {
        if (item.type === "color") {
            ctx.fillStyle = item.color;
            ctx.fillRect(item.x, item.y, size, size);
        } 
        else if (item.type === "+" || item.type === "-") {
            ctx.fillStyle = "#d0d0d0";
            ctx.fillRect(item.x, item.y, size, size);
            ctx.fillStyle = "#000000";
            ctx.font = "bold 30px Arial";      
            ctx.textAlign = "center";          
            ctx.textBaseline = "middle";       
            ctx.fillText(item.type, item.x + size / 2, item.y + size / 2);
        }
    }
    
    // Draw character avatar element
    ctx.fillStyle = getPlayerColorString();
    ctx.fillRect(x, y, size, size);
    requestAnimationFrame(gameLoop);
}

// Initialize the game
drawTargetColorLabel();
gameLoop();