const poster = document.getElementById('poker-film');
const screen = document.getElementById('poker-screen');

if (poster && typeof screen?.showModal === 'function') {
  const player = screen.querySelector('video');
  const error = screen.querySelector('[role=status]');
  const tracks = [['zh-CN', '简体中文'], ['en', 'English']];
  const art = poster.querySelector('img');
  poster.setAttribute('aria-haspopup', 'dialog');
  poster.setAttribute('aria-controls', screen.id);

  function stop() {
    player.pause();
    player.removeAttribute('src');
    player.removeAttribute('poster');
    player.replaceChildren();
    player.load();
    error.hidden = true;
  }

  function play() {
    const language = document.documentElement.lang.startsWith('en') ? 'en' : 'zh-CN';
    for (const [code, label] of tracks) {
      const track = document.createElement('track');
      track.kind = 'subtitles';
      track.srclang = code;
      track.label = label;
      track.src = new URL(code + '.vtt', poster.href);
      track.default = code === language;
      player.append(track);
      track.track.mode = track.default ? 'showing' : 'disabled';
    }
    player.poster = art.src;
    player.src = poster.href;
    // Stay inside the initiating click so iOS can start playback with sound.
    player.play().catch(() => {
      // A browser can require another tap. Native controls remain available.
      if (screen.open && player.error) error.hidden = false;
    });
  }

  poster.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || screen.open) return;
    screen.showModal();
    event.preventDefault();
    play();
  });
  player.addEventListener('error', () => {
    if (screen.open && player.hasAttribute('src')) error.hidden = false;
  });
  screen.addEventListener('click', event => {
    if (event.target !== screen) return;
    const box = screen.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) screen.close();
  });
  screen.addEventListener('close', () => {
    if (screen.open) return;
    stop();
    poster.focus({preventScroll: true});
  });
  window.addEventListener('pagehide', () => {
    if (screen.open) {
      player.pause();
      screen.close();
    }
  });
}
