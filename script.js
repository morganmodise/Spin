(() => {
  // === Slot Machine Code ===
  const canvas = document.getElementById('slotCanvas');
  const ctx = canvas.getContext('2d');

  const spinBtn = document.getElementById('spinBtn');
  const autoBtn = document.getElementById('autoBtn');
  const betInput = document.getElementById('betInput');
  const balanceEl = document.getElementById('balance');
  const winEl = document.getElementById('win');
  const lastWinEl = document.getElementById('lastWin');

  let balance = 1000;
  let totalWin = 0;
  let lastWin = 0;
  let isSpinning = false;
  let autoSpin = false;

  const reels = 4;
  const rows = 3;
  const symbols = [
    'lion', 'elephant', 'zebra', 'monkey', 'giraffe',
    'tiger', 'owl', 'E', 'K', 'S'
  ];
  const loadedImages = {};
  const reelPositions = Array(reels).fill(0).map(() => 0);
  const spinSpeeds = Array(reels).fill(0);
  const spinTimers = Array(reels).fill(0);

  function loadImages() {
    return Promise.all(symbols.map(name => {
      return new Promise(resolve => {
        const img = new Image();
        img.src = `slot_images/${name}.png`;
        img.onload = () => {
          loadedImages[name] = img;
          resolve();
        };
        img.onerror = () => {
          console.error(`Failed to load image: slot_images/${name}.png`);
          resolve();
        };
      });
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cellH = canvas.height / rows;
    const cellW = canvas.width / reels;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.font = "20px Arial";

    for (let col = 0; col < reels; col++) {
      for (let row = 0; row < rows; row++) {
        const idx = Math.floor((reelPositions[col] + row) % symbols.length);
        const sym = symbols[idx];
        if (loadedImages[sym]) {
          ctx.drawImage(loadedImages[sym], col * cellW, row * cellH, cellW, cellH);
        } else {
          ctx.fillStyle = "#fff";
          ctx.fillRect(col * cellW, row * cellH, cellW, cellH);
          ctx.fillStyle = "#000";
          ctx.fillText(sym, col * cellW + cellW / 2, row * cellH + cellH / 2);
        }
      }
    }
  }

  function startSpin() {
    if (isSpinning) return;
    const bet = parseInt(betInput.value);
    if (balance < bet) {
      alert("Not enough balance!");
      return;
    }

    balance -= bet;
    balanceEl.textContent = balance;
    lastWin = 0;
    lastWinEl.textContent = lastWin;

    isSpinning = true;
    spinBtn.disabled = true;

    spinTimers.forEach((_, i) => {
      spinTimers[i] = 30 + Math.floor(Math.random() * 30);
      spinSpeeds[i] = 0.5 + Math.random() * 2;
    });

    animate();
  }

  function animate() {
    if (!isSpinning) return;
    let stillSpinning = false;
    for (let i = 0; i < reels; i++) {
      if (spinTimers[i] > 0) {
        reelPositions[i] += spinSpeeds[i];
        spinTimers[i]--;
        stillSpinning = true;
      }
    }
    draw();

    if (stillSpinning) {
      requestAnimationFrame(animate);
    } else {
      isSpinning = false;
      spinBtn.disabled = false;
      checkWin();
      if (autoSpin) startSpin();
    }
  }

  function checkWin() {
    const bet = parseInt(betInput.value);
    const grid = [];

    for (let row = 0; row < rows; row++) {
      const gridRow = [];
      for (let col = 0; col < reels; col++) {
        const idx = Math.floor((reelPositions[col] + row) % symbols.length);
        gridRow.push(symbols[idx]);
      }
      grid.push(gridRow);
    }

    // console.log('Grid:', grid);

    let winAmount = 0;
    const eks = ['E', 'K', 'S'];

    // Jackpot: EKSE on any horizontal row
    for (const row of grid) {
      if (row.join('') === 'EKSE') {
        winAmount += bet * 100;
      }
    }

    // 4-match horizontal
    for (const row of grid) {
      if (row.every(sym => sym === row[0])) {
        winAmount += bet * 15;
      }
    }

    // 3 adjacent horizontal matches
    for (const row of grid) {
      for (let i = 0; i <= reels - 3; i++) {
        if (row[i] === row[i+1] && row[i] === row[i+2]) {
          winAmount += bet * 5;
          break;
        }
      }
    }

    // 3 vertical matches (all rows) on a column
    for (let col = 0; col < reels; col++) {
      if (grid[0][col] === grid[1][col] && grid[0][col] === grid[2][col]) {
        winAmount += bet * 10;
      }
    }

    // Scattered E, K, S anywhere
    const flatGrid = grid.flat();
    if (eks.every(letter => flatGrid.includes(letter))) {
      winAmount += bet * 25;
    }

    // All grid symbols are E, K, or S
    if (flatGrid.every(sym => eks.includes(sym))) {
      winAmount += bet * 50;
    }

    lastWin = winAmount;
    balance += lastWin;
    totalWin += lastWin;
    balanceEl.textContent = balance;
    winEl.textContent = totalWin;
    lastWinEl.textContent = lastWin;
  }

  autoBtn.addEventListener('click', () => {
    autoSpin = !autoSpin;
    autoBtn.style.background = autoSpin ? '#ffaa33' : 'var(--purple-main)';
    if (autoSpin && !isSpinning) startSpin();
  });

  spinBtn.addEventListener('click', startSpin);

  loadImages().then(() => {
    draw();
    spinBtn.disabled = false;
  });

  // === Music Player Code ===
  const nowPlayingEl = document.getElementById('nowPlaying');
  const waveEl = document.getElementById('wave');
  const playPauseBtn = document.getElementById('btnPlayPause');
  const nextBtn = document.getElementById('btnNext');
  const muteBtn = document.getElementById('btnMute');

  let audio = new Audio();
  let playlist = [
       "music/Monday/bawo.mp3",
    "music/Monday/betterdays.mp3",
    "music/Monday/ngakwenzani.mp3"
  ];

  function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }

  shuffle(playlist);
  let currentTrackIndex = 0;
  let muted = false;
  let firstPlay = true;

  function playCurrentTrack() {
    if (!playlist.length) return;
    audio.src = playlist[currentTrackIndex];
    audio.play().then(() => {
      const trackName = playlist[currentTrackIndex].split('/').pop();
      nowPlayingEl.textContent = trackName;
      playPauseBtn.textContent = "Pause";
      waveEl.classList.remove('paused');

      if (firstPlay) {
        announceDate();
        firstPlay = false;
      }
    }).catch(console.error);
  }

  function nextTrack() {
    currentTrackIndex = (currentTrackIndex + 1) % playlist.length;
    playCurrentTrack();
  }

  audio.addEventListener('ended', nextTrack);

  audio.addEventListener('pause', () => {
    waveEl.classList.add('paused');
  });
  audio.addEventListener('play', () => {
    waveEl.classList.remove('paused');
  });

  playPauseBtn.addEventListener('click', () => {
    if (audio.paused) {
      audio.play();
      playPauseBtn.textContent = "Pause";
    } else {
      audio.pause();
      playPauseBtn.textContent = "Play";
    }
  });

  nextBtn.addEventListener('click', nextTrack);

  muteBtn.addEventListener('click', () => {
    muted = !muted;
    audio.muted = muted;
    muteBtn.textContent = muted ? "Unmute" : "Mute";
  });

  function announceDate() {
    if ('speechSynthesis' in window) {
      const now = new Date();
      const month = now.toLocaleString('default', { month: 'long' });
      const day = now.getDate();
      const year = now.getFullYear();
      const text = `${month} ${day}, ${year}. Current Hot Tracks this month in Africa.`;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1;
      speechSynthesis.speak(utterance);
    }
  }

  // Start music automatically
  playCurrentTrack();

})();
