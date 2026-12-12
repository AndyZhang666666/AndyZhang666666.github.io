import { useEffect, useRef, useState } from "react";
import {
  Sun,
  MoonStar,
  AudioLines,
  VolumeX,
  Play,
  X,
  Waves,
} from "lucide-react";

function read(name: string) {
  try {
    return localStorage.getItem("studio." + name);
  } catch {
    return null;
  }
}
function store(name: string, value: string) {
  try {
    localStorage.setItem("studio." + name, value);
  } catch {
    /* Private sessions work in memory. */
  }
}
const root = document.documentElement;
const movement = window.matchMedia("(prefers-reduced-motion: reduce)");
root.dataset.light = read("light") === "day" ? "day" : "night";
root.dataset.motion =
  movement.matches || read("motion") === "off" ? "off" : "on";
// Repeated keyboard commands should land directly on the result.
window.addEventListener(
  "keydown",
  (event) => {
    if (
      event.target instanceof Element &&
      event.target.closest(
        "input:not([type=range]), textarea, [contenteditable], video",
      )
    )
      return;
    if (
      [
        "Enter",
        " ",
        "Escape",
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Home",
        "End",
      ].includes(event.key)
    )
      requestAnimationFrame(() => {
        for (const animation of document.getAnimations())
          if (animation.effect?.getComputedTiming().endTime !== Infinity)
            animation.finish();
      });
  },
  true,
);

function foley(ctx: AudioContext, kind: "paper" | "tap" | "seal") {
  const length = kind === "paper" ? 0.255 : kind === "seal" ? 0.16 : 0.075;
  const t = ctx.currentTime;
  const filter = ctx.createBiquadFilter(),
    volume = ctx.createGain();
  const source = ctx.createBufferSource();
  const buf = ctx.createBuffer(
    1,
    Math.ceil(length * ctx.sampleRate),
    ctx.sampleRate,
  );
  const channel = buf.getChannelData(0);
  for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;
  source.buffer = buf;
  source.connect(filter).connect(volume).connect(ctx.destination);
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(
    kind === "paper" ? 960 : kind === "tap" ? 2000 : 400,
    t,
  );
  filter.frequency.exponentialRampToValueAtTime(
    kind === "paper" ? 3160 : 360,
    t + length,
  );
  volume.gain.setValueAtTime(0.00001, t);
  volume.gain.linearRampToValueAtTime(
    kind === "paper" ? 0.078 : 0.126,
    t + 0.007,
  );
  if (kind === "paper") {
    volume.gain.linearRampToValueAtTime(0.024, t + 0.068);
    volume.gain.linearRampToValueAtTime(0.059, t + 0.126);
  }
  volume.gain.exponentialRampToValueAtTime(0.00001, t + length);
  source.start(t);
  if (kind === "paper") return;
  const tone = ctx.createOscillator(),
    tap = ctx.createGain();
  tone.connect(tap).connect(ctx.destination);
  tone.frequency.setValueAtTime(kind === "seal" ? 192 : 790, t);
  tone.frequency.exponentialRampToValueAtTime(
    kind === "seal" ? 74 : 388,
    t + 0.065,
  );
  tap.gain.setValueAtTime(kind === "seal" ? 0.18 : 0.043, t);
  tap.gain.exponentialRampToValueAtTime(0.00001, t + length);
  tone.start(t);
  tone.stop(t + length);
}

export function DeskControls() {
  const [night, change] = useState(root.dataset.light === "night"),
    [quiet, reduce] = useState(read("motion") === "off"),
    [system, sync] = useState(movement.matches),
    [sound, listen] = useState(false),
    [shown, show] = useState(false);
  const group = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    audio = useRef<AudioContext | null>(null);
  useEffect(() => {
    const check = () => sync(movement.matches);
    movement.addEventListener("change", check);
    return () => {
      movement.removeEventListener("change", check);
      void audio.current?.close();
    };
  }, []);
  useEffect(() => {
    root.dataset.motion = system || quiet ? "off" : "on";
  }, [system, quiet]);
  useEffect(() => {
    if (!shown) return;
    function close(event: Event) {
      if (!group.current?.contains(event.target as Node)) show(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        show(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
      document.removeEventListener("keydown", escape);
    };
  }, [shown]);
  useEffect(() => {
    if (!sound) return;
    const onAction = (e: MouseEvent) => {
      if (!audio.current || !(e.target instanceof Element)) return;
      const key = e.target.closest("button:not(:disabled), summary");
      if (!key || key.closest(".fx-panel")) return;
      const kind = key.matches(
        ".sheet,.case-nav button,.branch button,.bottom .primary,.side button,.library",
      )
        ? "paper"
        : key.matches('.levels button,.choices button,[data-foley="stamp"]') ||
            key.textContent?.includes("确认手记")
          ? "seal"
          : "tap";
      foley(audio.current, kind);
    };
    document.addEventListener("click", onAction, true);
    return () => document.removeEventListener("click", onAction, true);
  }, [sound]);
  const lamp = night ? "切换到日光" : "切换到夜灯";
  return (
    <div className="desk-controls" ref={group}>
      <button
        type="button"
        aria-label={lamp}
        title={lamp}
        className="lamp"
        onClick={() => {
          const value = night ? "day" : "night";
          change(!night);
          root.dataset.light = value;
          store("light", value);
        }}
      >
        {night ? <MoonStar key="moon" /> : <Sun key="sun" />}
      </button>
      <button
        ref={trigger}
        type="button"
        aria-expanded={shown}
        aria-controls={shown ? "desk-fx" : undefined}
        aria-label="动效与声音"
        title="动效与声音"
        className="fx-button"
        onClick={() => show(!shown)}
      >
        {sound ? <AudioLines /> : <VolumeX />}
      </button>
      {shown && (
        <div
          className="fx-panel"
          role="group"
          aria-label="演练效果"
          id="desk-fx"
        >
          <button
            role="switch"
            aria-checked={!quiet && !system}
            disabled={system}
            onClick={() => {
              reduce(!quiet);
              store("motion", quiet ? "on" : "off");
            }}
          >
            <Waves />
            纸张动效
            <i />
          </button>
          <button
            role="switch"
            aria-checked={sound}
            disabled={!window.AudioContext}
            onClick={() => {
              if (!sound) {
                const ctx = (audio.current ??= new AudioContext());
                void ctx.resume().then(() => foley(ctx, "paper"));
              }
              listen(!sound);
            }}
          >
            <AudioLines />
            翻页与落印声
            <i />
          </button>
          <small>
            {system ? "已跟随系统减少动态效果。" : "声音仅在本次打开时生效。"}
          </small>
        </div>
      )}
    </div>
  );
}

export function FilmButton() {
  return (
    <button
      className="watch"
      aria-haspopup="dialog"
      onClick={() => {
        const modal = document.querySelector<HTMLDialogElement>(".film");
        if (!modal) return;
        modal.showModal();
        void modal
          .querySelector("video")
          ?.play()
          .catch(() => {});
      }}
    >
      <Play />看 36 秒演示
    </button>
  );
}
export function StudioFilm() {
  const modal = useRef<HTMLDialogElement>(null),
    video = useRef<HTMLVideoElement>(null);
  return (
    <>
      <FilmButton />
      <dialog
        ref={modal}
        className="film"
        aria-label="虚构案例操作录屏"
        onClose={() => video.current?.pause()}
        onClick={(e) => {
          if (e.currentTarget === e.target) modal.current?.close();
        }}
      >
        <div>
          <div className="line">
            <strong>决策演练室　/　虚构案例实录</strong>
            <button
              aria-label="关闭短片"
              onClick={() => modal.current?.close()}
            >
              <X />
            </button>
          </div>
          <video
            ref={video}
            preload="none"
            playsInline
            controls
            muted
            disablePictureInPicture
            src="studio.mp4"
            aria-label="从比较两份录用通知到写下手记的无声演示"
          >
            <a href="studio.mp4">下载无声短片</a>
          </video>
        </div>
      </dialog>
    </>
  );
}

// Two unconnected routes leave a quiet clearing around the current question.
export function Stationery() {
  return (
    <div className="stationery" aria-hidden="true">
      <div className="nightfall" />
      <svg
        className="route"
        viewBox="0 0 1440 840"
        preserveAspectRatio="xMidYMin slice"
        fill="none"
      >
        <g stroke="currentColor" strokeWidth="1.2" strokeDasharray="5 6">
          <path d="M-8 361C73 357 142 264 81 248C34 236 21 315 148 230Q180 208 209 207" />
          <path d="M1199 232C1308 134 1372 210 1327 230C1282 250 1318 141 1452 134" />
        </g>
        <g
          transform="translate(202 196) rotate(-11)"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        >
          <path fill="var(--flight)" d="M0 7L54 0 21 34 17 16Z" />
          <path fill="var(--fold)" d="M17 16L54 0 24 21 21 34Z" />
          <path fill="var(--flight)" d="M24 21L54 0 40 34Z" />
        </g>
        <g className="route-star">
          <path
            fill="var(--fold)"
            d="M1193 213q0 16 14 16-14 0-14 16 0-16-14-16 14 0 14-16M1213 235q0 8 7 8-7 0-7 8 0-8-7-8 7 0 7-8"
          />
          <circle cx="1175" cy="211" r="2.6" fill="currentColor" />
        </g>
      </svg>
      <svg
        className="ridges"
        viewBox="0 0 1440 735"
        preserveAspectRatio="none"
        fill="none"
      >
        {Array.from({ length: 23 }, (_, i) => (
          <path
            key={i}
            stroke="currentColor"
            strokeWidth=".85"
            d={`M-15 ${200 + i * 16}C168 ${176 + i * 23} 60 ${437 + i * 6} 315 ${360 + i * 15}S535 ${830 + i * 6} 996 ${535 + i * 8}S1226 ${235 + i * 15} 1458 ${128 + i * 18}`}
          />
        ))}
      </svg>
    </div>
  );
}
