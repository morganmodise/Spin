(() => {
  const canvas = document.getElementById('slotCanvas');
  const ctx = canvas.getContext('2d');

  // UI
  const spinBtn = document.getElementById('spinBtn');
  const autoBtn = document.getElementById('autoBtn');
  const betInput = document.getElementById('betInput');
  const balanceEl = document.getElementById('balance');
  const winEl = document.getElementById('win');
  const lastWinEl = document.getElementById('lastWin');
  const houseProfitEl = document.getElementById('houseProfit');

  // Game State
  let balance = 1000;
  let totalWin = 0;
  let lastWin = 0;
  let houseProfit = 0;
  let isSpinning = false;
  let autoSpin = false;

  // Config
  const reels = 4;
  const rows = 3;
  const symbols = [
    'lion', 'elephant', 'zebra', 'monkey', 'giraffe',
    'tiger', 'owl', 'E', 'K', 'S'
  ];

  const loadedImages = {};
  const loadedFireImages = {};
  const reelPositions = Array(reels).fill(0).map(() => 0);
  const spinSpeeds = Array(reels).fill(0);
  const spinTimers = Array(reels).fill(0);

  // Load images
  function loadImages() {
    const promises = [];
    symbols.forEach(name => {
      promises.push(new Promise(res => {
        const img = new Image();
        img.src = `slot_images/${name}.png`;
        img.onload = () => {
          loadedImages[name] = img;
          res();
        };
        img.onerror = res;
      }));

      if (!['E','K','S'].includes(name)) {
        promises.push(new Promise(res => {
          const imgFire = new Image();
          imgFire.src = `slot_images/${name}_fire.png`;
          imgFire.onload = () => {
            loadedFireImages[name] = imgFire;
            res();
          };
          imgFire.onerror = res;
        }));
      }
    });
    return Promise.all(promises);
  }

  // Draw
  function draw(winMatrix) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cellH = canvas.height / rows;
    const cellW = canvas.width / reels;

    for (let r = 0; r < reels; r++) {
      for (let row = 0; row < rows; row++) {
        const idx = Math.floor((reelPositions[r] + row) % symbols.length);
        const sym = symbols[idx];

        let img = loadedImages[sym];
        if (winMatrix && winMatrix[row] && winMatrix[row][r]) {
          if (['E','K','S'].includes(sym)) {
            img = loadedImages[sym];
          } else {
            img = loadedFireImages[sym] || img;
          }
        }

        if (img) {
          ctx.drawImage(img, r * cellW, row * cellH, cellW, cellH);
        } else {
          ctx.fillStyle = "#fff";
          ctx.fillRect(r * cellW, row * cellH, cellW, cellH);
          ctx.fillStyle = "#000";
          ctx.fillText(sym, r * cellW + 10, row * cellH + 40);
        }
      }
    }
  }

  // Spin
  function startSpin() {
    if (isSpinning) return;

    const bet = parseInt(betInput.value);
    if (balance < bet) {
      alert("Not enough balance!");
      return;
    }

    const commission = Math.floor(bet * 0.06);
    houseProfit += commission;
    houseProfitEl.textContent = houseProfit;

    const netBet = bet - commission;
    balance -= bet;
    balanceEl.textContent = balance;
    lastWin = 0;
    lastWinEl.textContent = lastWin;

    isSpinning = true;
    spinBtn.disabled = true;

    spinTimers.forEach((_, i) => {
      spinTimers[i] = 60 + Math.floor(Math.random() * 30);
      spinSpeeds[i] = 2 + Math.random() * 2;
    });

    animateSpin(() => {
      checkWin(netBet);
      if (autoSpin) startSpin();
    });
  }

  // Animate
  function animateSpin(onStop) {
    let slowing = false;
    let slowdownCounter = 0;

    function frame() {
      let stillSpinning = false;
      for (let i = 0; i < reels; i++) {
        if (spinTimers[i] > 0) {
          reelPositions[i] += spinSpeeds[i];
          spinTimers[i]--;
          stillSpinning = true;
        } else if (!slowing) {
          spinSpeeds[i] *= 0.95;
          if (spinSpeeds[i] < 0.05) {
            spinSpeeds[i] = 0;
          } else {
            stillSpinning = true;
          }
        }
      }

      draw();
      if (stillSpinning) {
        requestAnimationFrame(frame);
      } else {
        slowing = true;
        slowdownCounter++;
        if (slowdownCounter < 30) {
          spinSpeeds.forEach((s, i) => {
            reelPositions[i] += s;
          });
          requestAnimationFrame(frame);
        } else {
          isSpinning = false;
          spinBtn.disabled = false;
          draw();
          onStop();
        }
      }
    }

    requestAnimationFrame(frame);
  }

  // Check Win
  function checkWin(netBet) {
    const grid = Array.from({ length: rows }, (_, row) =>
      reelPositions.map(pos => symbols[Math.floor((pos + row) % symbols.length)])
    );

    console.log("Grid:", grid);

    let winMatrix = grid.map(r => r.map(() => false));
    let winAmount = 0;

    // EKSE jackpot
    for (let row = 0; row < rows; row++) {
      if (grid[row].join('') === 'EKSE') {
        winAmount += netBet * 50;
        winMatrix[row] = [true, true, true, true];
      }
    }

    // Horizontal matches
    for (let row = 0; row < rows; row++) {
      if (new Set(grid[row]).size === 1 && !['E','K','S'].includes(grid[row][0])) {
        winAmount += netBet * 10;
        winMatrix[row] = [true, true, true, true];
      }
    }

    // Vertical matches
    for (let col = 0; col < reels; col++) {
      const colSymbols = grid.map(r => r[col]);
      if (new Set(colSymbols).size === 1 && !['E','K','S'].includes(colSymbols[0])) {
        for (let row = 0; row < rows; row++) {
          winMatrix[row][col] = true;
        }
        winAmount += netBet * 5;
      }
    }

    balance += winAmount;
    totalWin += winAmount;
    balanceEl.textContent = balance;
    winEl.textContent = totalWin;
    lastWin = winAmount;
    lastWinEl.textContent = lastWin;

    draw(winMatrix);
  }

  // Auto
  autoBtn.addEventListener('click', () => {
    autoSpin = !autoSpin;
    autoBtn.style.background = autoSpin ? '#ffaa33' : 'var(--purple-main)';
    if (autoSpin && !isSpinning) startSpin();
  });

  spinBtn.addEventListener('click', startSpin);

  // Initialize
  loadImages().then(() => {
    draw();
    spinBtn.disabled = false;
  });
})();


