(() => {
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
        announceDate(); firstPlay = false;
      }
    }).catch(console.error);
  }

  function nextTrack() {
    currentTrackIndex = (currentTrackIndex + 1) % playlist.length;
    playCurrentTrack();
  }

  audio.addEventListener('ended', nextTrack);
  audio.addEventListener('pause', () => waveEl.classList.add('paused'));
  audio.addEventListener('play', () => waveEl.classList.remove('paused'));

  playPauseBtn.addEventListener('click', () => {
    if (audio.paused) {
      audio.play(); playPauseBtn.textContent = "Pause";
    } else {
      audio.pause(); playPauseBtn.textContent = "Play";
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
      const text = `${now.toLocaleString('default', { month: 'long' })} ${now.getDate()}, ${now.getFullYear()}. Current Hot Tracks this month in Africa.`;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1;
      speechSynthesis.speak(utterance);
    }
  }

  playCurrentTrack();
})();


