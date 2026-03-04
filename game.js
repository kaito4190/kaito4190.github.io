// ================= GAME STATE =================
let deck = [];
let players = [];
let communityCards = [];
let pot = 0;
let currentPhase = 0; // 0: Pre-Flop, 1: Flop, 2: Turn, 3: River, 4: Showdown
let currentHighestBet = 0; 
let pendingBetAmount = 0; 

const SUITS = ['♠', '♥', '♦', '♣'];
const VALUES = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

// ================= DOM ELEMENTS =================
const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const startBtn = document.getElementById('startBtn');
const playersContainer = document.getElementById('playersContainer');
const communityContainer = document.getElementById('communityCards');
const potDisplay = document.getElementById('potDisplay');

// Controls
const chipRow = document.getElementById('chipRow');
const betSlider = document.getElementById('betSlider');
const checkBtn = document.getElementById('checkBtn');
const callBtn = document.getElementById('callBtn');
const raiseBtn = document.getElementById('raiseBtn');
const allInBtn = document.getElementById('allInBtn');
const foldBtn = document.getElementById('foldBtn');

// Winner Screen
const winnerScreen = document.getElementById('winnerScreen');
const winnerText = document.getElementById('winnerText');
const playerHandsSummary = document.getElementById('playerHandsSummary');
const nextHandBtn = document.getElementById('nextHandBtn');

// ================= INITIALIZATION =================
startBtn.addEventListener('click', startGame);

nextHandBtn.addEventListener('click', () => {
    winnerScreen.style.display = 'none';
    startNewHand();
});

function startGame() {
    startScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    
    players = [
        { id: 0, name: "You", chips: 1000, cards: [], isHuman: true, folded: false, roundBet: 0, position: 'bottom' },
        { id: 1, name: "NPC 1", chips: 1000, cards: [], isHuman: false, folded: false, roundBet: 0, position: 'left' },
        { id: 2, name: "NPC 2", chips: 1000, cards: [], isHuman: false, folded: false, roundBet: 0, position: 'top' },
        { id: 3, name: "NPC 3", chips: 1000, cards: [], isHuman: false, folded: false, roundBet: 0, position: 'right' }
    ];
    
    setupChips();
    startNewHand();
}

function startNewHand() {
    deck = [];
    for (let suit of SUITS) {
        for (let value of VALUES) {
            deck.push({ suit, value, isRed: suit === '♥' || suit === '♦' });
        }
    }
    
    // Shuffle
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    communityCards = [];
    pot = 0;
    currentPhase = 0;
    currentHighestBet = 0;
    pendingBetAmount = 0;
    
    players.forEach(p => {
        if(p.chips > 0) {
            p.cards = [deck.pop(), deck.pop()];
            p.folded = false;
            p.roundBet = 0;
            p.handName = "";
        } else {
            p.folded = true; // Player is out of money
        }
    });

    updateBettingUI();
    updateUI();
}

// ================= BETTING & CHIPS =================
function setupChips() {
    chipRow.innerHTML = '';
    const CHIP_VALUES = [1, 5, 10, 25, 50, 100];
    
    CHIP_VALUES.forEach(val => {
        const chip = document.createElement('div');
        chip.className = 'chip';
        chip.innerText = val;
        
        if(val === 1) { chip.style.background = '#eee'; chip.style.color = 'black'; }
        else if(val === 5) { chip.style.background = '#e61919'; }
        else if(val === 10) { chip.style.background = '#195ce6'; }
        else if(val === 25) { chip.style.background = '#19a33d'; }
        else if(val === 50) { chip.style.background = '#e68a19'; }
        else if(val === 100) { chip.style.background = '#1a1a1a'; }
        
        chip.addEventListener('click', () => {
            if (pendingBetAmount + val <= players[0].chips) {
                pendingBetAmount += val;
                updateBettingUI();
            }
        });
        chipRow.appendChild(chip);
    });
}

function updateBettingUI() {
    betSlider.max = players[0].chips;
    betSlider.value = pendingBetAmount;
    raiseBtn.innerText = pendingBetAmount > 0 ? `Raise ($${pendingBetAmount})` : `Raise`;
}

betSlider.addEventListener('input', (e) => {
    pendingBetAmount = parseInt(e.target.value);
    updateBettingUI();
});

// ================= ACTION BUTTONS =================
checkBtn.addEventListener('click', () => {
    if (players[0].roundBet === currentHighestBet) processBotsAndAdvance();
    else alert(`You must call the bet of $${currentHighestBet}`);
});

callBtn.addEventListener('click', () => {
    let callAmount = currentHighestBet - players[0].roundBet;
    if (players[0].chips >= callAmount) {
        players[0].chips -= callAmount;
        pot += callAmount;
        players[0].roundBet += callAmount;
        processBotsAndAdvance();
    } else {
        alert("Not enough chips! You must go All-In.");
    }
});

raiseBtn.addEventListener('click', () => {
    let newTotalBet = players[0].roundBet + pendingBetAmount;
    if (pendingBetAmount === 0) return alert("Select chips to raise!");
    
    if (newTotalBet > currentHighestBet) {
        players[0].chips -= pendingBetAmount;
        pot += pendingBetAmount;
        players[0].roundBet = newTotalBet;
        currentHighestBet = newTotalBet;
        pendingBetAmount = 0;
        updateBettingUI();
        processBotsAndAdvance();
    } else {
        alert(`Raise must be higher than $${currentHighestBet}`);
    }
});

allInBtn.addEventListener('click', () => {
    let amt = players[0].chips;
    if(amt > 0) {
        players[0].chips -= amt;
        pot += amt;
        players[0].roundBet += amt;
        if (players[0].roundBet > currentHighestBet) currentHighestBet = players[0].roundBet;
        pendingBetAmount = 0;
        updateBettingUI();
        processBotsAndAdvance();
    }
});

foldBtn.addEventListener('click', () => {
    players[0].folded = true;
    processBotsAndAdvance();
});

function processBotsAndAdvance() {
    for (let i = 1; i < players.length; i++) {
        let bot = players[i];
        if (!bot.folded) {
            let callAmount = currentHighestBet - bot.roundBet;
            if (bot.chips >= callAmount) {
                bot.chips -= callAmount;
                pot += callAmount;
                bot.roundBet += callAmount;
            } else {
                pot += bot.chips;
                bot.roundBet += bot.chips;
                bot.chips = 0;
            }
        }
    }
    advancePhase();
}

// ================= GAME PHASES & EVALUATION =================
function advancePhase() {
    currentHighestBet = 0;
    players.forEach(p => p.roundBet = 0);
    currentPhase++;
    
    if (currentPhase === 1) communityCards.push(deck.pop(), deck.pop(), deck.pop());
    else if (currentPhase === 2) communityCards.push(deck.pop());
    else if (currentPhase === 3) communityCards.push(deck.pop());
    else if (currentPhase === 4) return evaluateShowdown();

    updateUI();
}

function calculateHandScore(holeCards, community) {
    const VALUE_MAP = {'2':2, '3':3, '4':4, '5':5, '6':6, '7':7, '8':8, '9':9, '10':10, 'J':11, 'Q':12, 'K':13, 'A':14};
    let cards = [...holeCards, ...community];
    if(cards.length === 0) return {rank: 0, score: 0};

    let nums = cards.map(c => VALUE_MAP[c.value]).sort((a, b) => b - a);
    let vCounts = {}, sCounts = {};
    cards.forEach(c => {
        let v = VALUE_MAP[c.value];
        vCounts[v] = (vCounts[v] || 0) + 1;
        sCounts[c.suit] = (sCounts[c.suit] || 0) + 1;
    });

    let isFlush = Object.values(sCounts).some(c => c >= 5);
    let uniqueNums = [...new Set(nums)];
    let isStraight = false;
    for (let i = 0; i <= uniqueNums.length - 5; i++) {
        if (uniqueNums[i] - uniqueNums[i+4] === 4) { isStraight = true; break; }
    }
    if (!isStraight && uniqueNums.includes(14) && uniqueNums.includes(5) && uniqueNums.includes(4) && uniqueNums.includes(3) && uniqueNums.includes(2)) isStraight = true;

    let counts = Object.values(vCounts).sort((a,b) => b-a);
    let rank = 0; 
    
    if (isStraight && isFlush) rank = 8;
    else if (counts[0] === 4) rank = 7; 
    else if (counts[0] === 3 && counts[1] >= 2) rank = 6; 
    else if (isFlush) rank = 5; 
    else if (isStraight) rank = 4; 
    else if (counts[0] === 3) rank = 3; 
    else if (counts[0] === 2 && counts[1] === 2) rank = 2; 
    else if (counts[0] === 2) rank = 1; 

    let mainValue = parseInt(Object.keys(vCounts).reduce((a, b) => vCounts[a] > vCounts[b] ? a : b));
    let score = (rank * 100000) + (mainValue * 1000) + nums[0];
    
    return { rank, score };
}

function evaluateShowdown() {
    let activePlayers = players.filter(p => !p.folded);
    
    if (activePlayers.length === 1) {
        activePlayers[0].chips += pot;
        winnerText.innerText = `${activePlayers[0].name} wins $${pot} (Everyone else folded!)`;
        playerHandsSummary.innerHTML = "";
        winnerScreen.style.display = 'flex'; 
        return;
    }

    let bestScore = -1;
    let winners = [];
    const HAND_NAMES = ["High Card", "Pair", "Two Pair", "Three of a Kind", "Straight", "Flush", "Full House", "Four of a Kind", "Straight Flush"];
    let summaryHTML = "";

    activePlayers.forEach(player => {
        player.handInfo = calculateHandScore(player.cards, communityCards);
        player.handName = HAND_NAMES[player.handInfo.rank]; 
        summaryHTML += `<div>${player.name} had a <b style="color:gold;">${player.handName}</b></div>`;
        
        if (player.handInfo.score > bestScore) {
            bestScore = player.handInfo.score;
            winners = [player]; 
        } else if (player.handInfo.score === bestScore) {
            winners.push(player); 
        }
    });

    let splitPot = Math.floor(pot / winners.length);
    let winnerNames = winners.map(w => w.name).join(" & ");
    let winningHandName = HAND_NAMES[winners[0].handInfo.rank];

    winners.forEach(w => w.chips += splitPot);
    updateUI(); 
    
    setTimeout(() => {
        winnerText.innerText = `${winnerNames} wins $${pot} with a ${winningHandName}!`;
        playerHandsSummary.innerHTML = summaryHTML; 
        winnerScreen.style.display = 'flex'; 
    }, 1500); 
}

// ================= UI RENDERING =================
function updateUI() {
    potDisplay.innerText = `Pot: $${pot}`;
    
    // Community Cards
    communityContainer.innerHTML = '';
    communityCards.forEach(card => {
        const colorClass = card.isRed ? 'red' : '';
        communityContainer.innerHTML += `<div class="card ${colorClass}">${card.value}${card.suit}</div>`;
    });

    // Players
    playersContainer.innerHTML = ''; 
    players.forEach(player => {
        const pDiv = document.createElement('div');
        pDiv.className = `player`;
        
        if (player.position === 'bottom') { pDiv.style.bottom = '-10px'; pDiv.style.left = '50%'; pDiv.style.transform = 'translateX(-50%)'; } 
        else if (player.position === 'left') { pDiv.style.top = '50%'; pDiv.style.left = '-30px'; pDiv.classList.add('rotate-left'); } 
        else if (player.position === 'top') { pDiv.style.top = '-30px'; pDiv.style.left = '50%'; pDiv.style.transform = 'translateX(-50%)'; pDiv.classList.add('rotate-top'); } 
        else if (player.position === 'right') { pDiv.style.top = '50%'; pDiv.style.right = '-30px'; pDiv.classList.add('rotate-right'); }

        let html = `<div style="font-weight:bold;">${player.name} ($${player.chips})</div>`;
        if (player.folded) {
            html += `<div style="color:gray; margin-top:5px;">FOLDED</div>`;
        } else {
            html += `<div style="display:flex; justify-content:center; gap:5px; margin-top:5px;">`;
            player.cards.forEach(card => {
                if (!player.isHuman && currentPhase < 4) html += `<div class="card" style="background:#003366; color:transparent;">🂠</div>`;
                else html += `<div class="card ${card.isRed ? 'red' : ''}">${card.value}${card.suit}</div>`;
            });
            html += `</div>`;
            if (currentPhase === 4 && player.handName) html += `<div style="color: gold; font-size: 13px; margin-top: 5px;">${player.handName}</div>`;
        }
        pDiv.innerHTML = html;
        playersContainer.appendChild(pDiv);
    });
}