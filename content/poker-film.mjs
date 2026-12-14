import {text} from './work-directory.mjs';

// Keep this as a media link. The module enhances it to a dialog on supported browsers.
export function pokerFilm(archive) {
  const base = '/assets/poker-film';
  // A new render should bypass cached ranges while preserving direct, unversioned links.
  const cut = `${base}/hold-the-cards.mp4?v=ebcc07336793`;
  const still = `${base}/poster.webp?v=b1ef4cb44063`;
  return `<a id="poker-film" class="poker-film" href="${cut}">
    <img class="poker-film-art" src="${still}" loading="lazy" decoding="async" width="1920" height="1080" alt="">
    <span class="poker-film-copy">
      <span class="poker-film-title">${text('先别收牌','Leave the Cards')}</span>
      <span class="poker-film-hook">${text('弃牌前的半秒，我在想什么？','What goes through my mind in the half second before I fold?')}</span>
      <span class="poker-film-play"><span class="poker-film-disc" aria-hidden="true"><svg viewBox="0 0 20 20" width="18" height="18"><path d="M6 3.8v12.4L16.5 10Z" fill="currentColor"/></svg></span>${text('播放短片','Watch film')}<time datetime="PT1M24S">01:24</time></span>
    </span>
  </a>
  <dialog id="poker-screen" aria-labelledby="poker-screen-title">
    <div class="poker-screen-bar">
      <h3 id="poker-screen-title">${text('先别收牌','Leave the Cards')}<small>${text('张千羽','Andy Zhang')}</small></h3>
      <form method="dialog"><button autofocus type="submit">${text('关闭','Close')}<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="m3 3 12 12M3 15 15 3" stroke="currentColor" stroke-width="1.5"/></svg></button></form>
    </div>
    <video controls playsinline preload="none" width="1920" height="1080" aria-labelledby="poker-screen-title"></video>
    <div class="poker-screen-bar">
      <a href="${cut}" class="poker-screen-direct">${text('单独打开视频','Open video file')}</a>
      ${archive}
    </div>
    <p role="status" hidden>${text('加载失败。请检查网络，或单独打开视频。','Couldn’t load the film. Check your connection or open the video file.')}</p>
  </dialog>`;
}
