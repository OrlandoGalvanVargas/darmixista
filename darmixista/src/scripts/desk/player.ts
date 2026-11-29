import * as THREE from 'three';
import { canvas, drawTabs, SANS, texture } from './screens';
import { v } from './v';
import { PLAYLIST } from './music';

type Rect = [number, number, number, number];
type Key = 'prev' | 'play' | 'next' | 'restart' | 'mute' | 'down' | 'up';

const W = 1280;
const H = 768;
const S = 1.5;

const ICON: Record<string, [string, boolean][]> = {
  restart: [
    ['M6 12a6 6 0 1 0 1.8-4.3', true],
    ['M6.5 3.5v4.5H11', true],
  ],
  prev: [
    ['M18 5.5v13L8.5 12z', false],
    ['M5.5 6.5a1 1 0 0 1 1-1h.6a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-.6a1 1 0 0 1-1-1z', false],
  ],
  next: [
    ['M6 5.5v13L15.5 12z', false],
    ['M15.9 6.5a1 1 0 0 1 1-1h.6a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-.6a1 1 0 0 1-1-1z', false],
  ],
  pause: [
    ['M6.5 6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1z', false],
    ['M13.5 6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1z', false],
  ],
  play: [['M8 5v14l11-7z', false]],
  vol: [
    ['M4 9.5h3.5L12 5.5v13l-4.5-4H4z', false],
    ['M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11', true],
  ],
  muted: [
    ['M4 9.5h3.5L12 5.5v13l-4.5-4H4z', false],
    ['M16 9l5 6M21 9l-5 6', true],
  ],
  down: [['M6 12h12', true]],
  up: [['M6 12h12M12 6v12', true]],
  arrow: [['M7 4.5v15L19.5 12z', false]],
};

interface Layout {
  head: number;
  headFont: number;
  countFont: number;
  ins: Rect;
  insFont: number;
  insIcon: number;
  cover: Rect;
  x0: number;
  genreY: number;
  genreFont: number;
  titleY: number;
  titleFont: number;
  bar: Rect;
  timeY: number;
  timeFont: number;
  buttons: Record<Key, Rect>;
  icon: number;
  iconSmall: number;
  vbar: Rect | null;
  sep: number | null;
}

const DESK: Layout = {
  head: 58,
  headFont: 27,
  countFont: 23,
  ins: [47, 97, 1186, 52],
  insFont: 25,
  insIcon: 20,
  cover: [47, 169, 462, 462],
  x0: 555,
  genreY: 220.5,
  genreFont: 27,
  titleY: 273,
  titleFont: 54,
  bar: [555, 346, 666, 10],
  timeY: 379.5,
  timeFont: 21,
  buttons: {
    prev: [637, 427, 100, 82],
    play: [763, 427, 124, 82],
    next: [913, 427, 100, 82],
    restart: [1039, 427, 100, 82],
    mute: [555, 537, 66, 58],
    down: [635, 537, 66, 58],
    up: [1155, 537, 66, 58],
  },
  icon: 40,
  iconSmall: 32,
  vbar: [715, 560, 426, 12],
  sep: null,
};

const LARGE: Layout = {
  head: 72,
  headFont: 34,
  countFont: 30,
  ins: [47, 109, 1186, 66],
  insFont: 32,
  insIcon: 26,
  cover: [47, 195, 300, 300],
  x0: 393,
  genreY: 265.5,
  genreFont: 36,
  titleY: 328.5,
  titleFont: 62,
  bar: [393, 398, 828, 14],
  timeY: 440,
  timeFont: 28,
  buttons: {
    prev: [47, 531, 112, 100],
    play: [213, 531, 132, 100],
    next: [400, 531, 112, 100],
    restart: [566, 531, 112, 100],
    mute: [788, 531, 112, 100],
    down: [955, 531, 112, 100],
    up: [1121, 531, 112, 100],
  },
  icon: 56,
  iconSmall: 56,
  vbar: null,
  sep: 733,
};

const TEXT = {
  es: { head: 'Música', of: 'de', ins: 'Lo que me inspira' },
  en: { head: 'Music', of: 'of', ins: 'What inspires me' },
};

export interface PlayerOptions {
  base: string;
  lang: 'es' | 'en';
  large: boolean;
  maxAniso: number;
  tabs: string[];
}

export function createPlayer(o: PlayerOptions) {
  const L = o.large ? LARGE : DESK;
  const T = TEXT[o.lang];
  const [c, ctx] = canvas(W * S, H * S);
  ctx.scale(S, S);
  const tex = texture(c, o.maxAniso);
  const covers = new Map<number, HTMLImageElement>();
  const paths = new Map<string, Path2D>();
  const fmt = (s: number) => {
    const t = Math.max(0, Math.floor(s));
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  };

  let index = 0;
  let playing = false;
  let muted = false;
  let volume = 0.7;
  let el: HTMLAudioElement | null = null;
  let gain: GainNode | null = null;
  let actx: AudioContext | null = null;
  let locked: boolean | null = null;
  let dirty = true;
  let drawn = 0;
  let flash: Key | null = null;
  let flashUntil = 0;
  let wantSeek = -1;
  let quietUntil = 0;
  let ticket = 0;

  const path = (d: string) => {
    let p = paths.get(d);
    if (!p) {
      p = new Path2D(d);
      paths.set(d, p);
    }
    return p;
  };

  const glyph = (name: string, cx: number, cy: number, size: number, color: string) => {
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [d, stroke] of ICON[name]) {
      if (stroke) ctx.stroke(path(d));
      else ctx.fill(path(d));
    }
    ctx.restore();
  };

  const round = (x: number, y: number, w: number, h: number, r: number) => {
    const q = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + q, y);
    ctx.arcTo(x + w, y, x + w, y + h, q);
    ctx.arcTo(x + w, y + h, x, y + h, q);
    ctx.arcTo(x, y + h, x, y, q);
    ctx.arcTo(x, y, x + w, y, q);
    ctx.closePath();
  };

  const cover = (file: number) => {
    let img = covers.get(file);
    if (!img) {
      img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (PLAYLIST[index].file === file) dirty = true;
      };
      img.src = v(`${o.base}music/cover-${file}.webp`);
      covers.set(file, img);
    }
    return img;
  };

  const time = () => (el && el.currentTime) || (wantSeek >= 0 ? wantSeek : 0);
  const total = () => (el && isFinite(el.duration) && el.duration > 0 ? el.duration : PLAYLIST[index].duration);

  const button = (k: Key, glyphName: string, small: boolean, amber = false) => {
    const [x, y, w, h] = L.buttons[k];
    const lit = flash === k && performance.now() < flashUntil;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.3)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, lit ? 'rgba(130,195,240,.62)' : 'rgba(95,165,215,.5)');
    g.addColorStop(1, lit ? 'rgba(70,135,190,.55)' : 'rgba(45,100,150,.42)');
    round(x, y, w, h, 7);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
    round(x + 0.75, y + 0.75, w - 1.5, h - 1.5, 6.5);
    ctx.strokeStyle = 'rgba(150,210,245,.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.2)';
    ctx.fillRect(x + 6, y + 1.5, w - 12, 1);
    glyph(glyphName, x + w / 2, y + h / 2, small ? L.iconSmall : L.icon, amber ? '#f2b94b' : '#e8f4fb');
  };

  const track = (r: Rect, f: number) => {
    const [x, y, w, h] = r;
    round(x, y, w, h, h / 2);
    ctx.fillStyle = 'rgba(10,25,40,.55)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,200,240,.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    const fw = Math.max(0, Math.min(1, f)) * w;
    if (fw < 1) return;
    ctx.save();
    round(x, y, w, h, h / 2);
    ctx.clip();
    const g = ctx.createLinearGradient(x, 0, x + fw, 0);
    g.addColorStop(0, '#7cc9f2');
    g.addColorStop(1, '#e8f6ff');
    ctx.shadowColor = 'rgba(124,201,242,.8)';
    ctx.shadowBlur = 10;
    round(x, y, fw, h, h / 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  };

  const draw = () => {
    const t = PLAYLIST[index];
    ctx.save();
    const bg = ctx.createRadialGradient(W / 2, H * 0.36, 30, W / 2, H * 0.42, W * 0.6);
    bg.addColorStop(0, '#2c4d67');
    bg.addColorStop(1, '#16283a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    round(24, 22, 1232, 630, 10);
    ctx.fillStyle = 'rgba(60,140,200,.12)';
    ctx.fill();
    ctx.save();
    ctx.clip();
    const hg = ctx.createLinearGradient(24, 0, 1256, 0);
    hg.addColorStop(0, 'rgba(60,140,200,.45)');
    hg.addColorStop(1, 'rgba(60,140,200,.14)');
    ctx.fillStyle = hg;
    ctx.fillRect(24, 22, 1232, L.head + 1);
    ctx.fillStyle = 'rgba(140,200,240,.45)';
    ctx.fillRect(24, 22 + L.head, 1232, 1.5);
    ctx.restore();
    round(24.75, 22.75, 1230.5, 628.5, 9.5);
    ctx.strokeStyle = 'rgba(140,200,240,.3)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const hy = 23 + L.head / 2;
    ctx.font = `600 ${L.headFont}px ${SANS}`;
    ctx.fillStyle = '#e8f4fb';
    ctx.fillText(T.head, 47, hy);
    const hw = ctx.measureText(T.head).width;
    ctx.font = `500 ${L.countFont}px ${SANS}`;
    ctx.fillStyle = '#9fc6de';
    ctx.fillText(`${index + 1} ${T.of} ${PLAYLIST.length}`, 47 + hw + 16, hy);

    const [ix, iy, iw, ih] = L.ins;
    const lit = flash === null && performance.now() < flashUntil;
    ctx.save();
    ctx.shadowColor = 'rgba(120,200,255,.18)';
    ctx.shadowBlur = 18;
    const ig = ctx.createLinearGradient(0, iy, 0, iy + ih);
    ig.addColorStop(0, lit ? 'rgba(125,190,240,.55)' : 'rgba(90,160,215,.42)');
    ig.addColorStop(1, lit ? 'rgba(80,140,195,.45)' : 'rgba(50,110,165,.32)');
    round(ix, iy, iw, ih, 8);
    ctx.fillStyle = ig;
    ctx.fill();
    ctx.restore();
    round(ix + 0.75, iy + 0.75, iw - 1.5, ih - 1.5, 7.5);
    ctx.strokeStyle = 'rgba(150,210,245,.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.fillRect(ix + 8, iy + 1.5, iw - 16, 1);
    ctx.font = `600 ${L.insFont}px ${SANS}`;
    const tw = ctx.measureText(T.ins).width;
    const gx = ix + iw / 2 - (tw + L.insIcon + 14) / 2;
    glyph('arrow', gx + L.insIcon / 2, iy + ih / 2, L.insIcon, '#e8f4fb');
    ctx.fillStyle = '#e8f4fb';
    ctx.fillText(T.ins, gx + L.insIcon + 14, iy + ih / 2 + 1);

    const [cx, cy, cw, ch] = L.cover;
    ctx.save();
    ctx.shadowColor = 'rgba(120,200,255,.28)';
    ctx.shadowBlur = 24;
    round(cx, cy, cw, ch, 8);
    ctx.fillStyle = '#1b3550';
    ctx.fill();
    ctx.restore();
    const img = cover(t.file);
    if (img.complete && img.naturalWidth) {
      ctx.save();
      round(cx, cy, cw, ch, 8);
      ctx.clip();
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, cx, cy, cw, ch);
      ctx.restore();
    }
    round(cx + 1, cy + 1, cw - 2, ch - 2, 7);
    ctx.strokeStyle = 'rgba(165,220,255,.65)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const right = 1233;
    const room = right - L.x0;
    ctx.font = `600 ${L.genreFont}px ${SANS}`;
    ctx.fillStyle = '#8fd2f5';
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${(L.genreFont * 0.06).toFixed(2)}px`;
    ctx.fillText(t.genre[o.lang].toLocaleUpperCase(o.lang), L.x0, L.genreY);
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
    let fs = L.titleFont;
    ctx.font = `650 ${fs}px ${SANS}`;
    while (ctx.measureText(t.title).width > room && fs > 30) {
      fs -= 2;
      ctx.font = `650 ${fs}px ${SANS}`;
    }
    ctx.fillStyle = '#f2f8fb';
    ctx.fillText(t.title, L.x0, L.titleY);

    const dur = total();
    const now = Math.min(time(), dur);
    track(L.bar, dur ? now / dur : 0);
    ctx.font = `${L.timeFont}px ${SANS}`;
    ctx.fillStyle = '#9fc6de';
    ctx.fillText(fmt(now), L.x0, L.timeY);
    ctx.textAlign = 'right';
    ctx.fillText(fmt(dur), right, L.timeY);
    ctx.textAlign = 'left';

    button('prev', 'prev', false);
    button('play', playing ? 'pause' : 'play', false);
    button('next', 'next', false);
    button('restart', 'restart', false);
    button('mute', muted ? 'muted' : 'vol', true, muted);
    button('down', 'down', true);
    button('up', 'up', true);
    if (L.vbar) track(L.vbar, muted ? 0 : volume);
    if (L.sep !== null) {
      ctx.fillStyle = 'rgba(140,200,240,.3)';
      const by = L.buttons.prev[1] + L.buttons.prev[3] / 2;
      ctx.fillRect(L.sep - 1, by - 40, 2, 80);
    }

    drawTabs(ctx, o.tabs, 4);
    ctx.restore();
    tex.needsUpdate = true;
    drawn = performance.now();
    dirty = false;
  };

  const level = () => (muted ? 0 : volume);

  const applyVolume = () => {
    if (!el) return;
    if (gain && actx) gain.gain.setTargetAtTime(level(), actx.currentTime, 0.02);
    else el.volume = level();
  };

  const meta = () => {
    const ms = navigator.mediaSession;
    if (!ms || typeof MediaMetadata === 'undefined') return;
    const t = PLAYLIST[index];
    try {
      ms.metadata = new MediaMetadata({
        title: t.title,
        artist: 'Darmixista',
        album: t.genre[o.lang],
        artwork: [{ src: new URL(v(`${o.base}music/cover-${t.file}.webp`), location.href).href, sizes: '704x704', type: 'image/webp' }],
      });
      ms.playbackState = playing ? 'playing' : 'paused';
    } catch {}
  };

  const ensure = () => {
    if (el) return el;
    const a = new Audio();
    a.preload = 'none';
    if (locked === null) {
      a.volume = 0.5;
      locked = Math.abs(a.volume - 0.5) > 0.01;
      a.volume = 1;
    }
    a.addEventListener('ended', () => {
      if (index < PLAYLIST.length - 1) load(index + 1, true);
      else {
        playing = false;
        load(0, false);
      }
    });
    a.addEventListener('pause', () => {
      if (playing && !a.ended && performance.now() > quietUntil) {
        playing = false;
        meta();
        dirty = true;
      }
    });
    a.addEventListener('playing', () => {
      if (!playing && !a.paused) {
        playing = true;
        meta();
        dirty = true;
      }
    });
    a.addEventListener('loadedmetadata', () => {
      if (wantSeek >= 0) {
        try {
          a.currentTime = wantSeek;
        } catch {}
        wantSeek = -1;
      }
      dirty = true;
    });
    a.addEventListener('error', () => {
      if (!a.getAttribute('src')) return;
      playing = false;
      dirty = true;
    });
    const ms = navigator.mediaSession;
    if (ms) {
      const on = (k: MediaSessionAction, f: () => void) => {
        try {
          ms.setActionHandler(k, f);
        } catch {}
      };
      on('play', () => toggle(true));
      on('pause', () => toggle(false));
      on('previoustrack', () => step(-1));
      on('nexttrack', () => step(1));
    }
    el = a;
    return a;
  };

  const route = () => {
    if (!locked || gain || !el) return;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      actx = new AC();
      const src = actx.createMediaElementSource(el);
      gain = actx.createGain();
      gain.gain.value = level();
      src.connect(gain).connect(actx.destination);
    } catch {
      gain = null;
    }
  };

  const src = (i: number) => v(`${o.base}music/track-${PLAYLIST[i].file}.m4a`);

  const load = (i: number, play: boolean) => {
    index = (i + PLAYLIST.length) % PLAYLIST.length;
    wantSeek = -1;
    cover(PLAYLIST[index].file);
    cover(PLAYLIST[(index + 1) % PLAYLIST.length].file);
    quietUntil = performance.now() + 600;
    if (el) {
      el.pause();
      el.removeAttribute('src');
      el.load();
    }
    playing = play;
    if (play) start();
    meta();
    dirty = true;
  };

  const start = () => {
    const a = ensure();
    if (!a.getAttribute('src')) a.src = src(index);
    route();
    applyVolume();
    if (actx && actx.state !== 'running') void actx.resume().catch(() => {});
    playing = true;
    const id = ++ticket;
    const p = a.play();
    if (p)
      p.catch(() => {
        if (id !== ticket || !a.paused) return;
        playing = false;
        meta();
        dirty = true;
      });
  };

  const toggle = (want = !playing) => {
    if (want) start();
    else {
      playing = false;
      ticket++;
      el?.pause();
    }
    meta();
    dirty = true;
  };

  const step = (d: number) => load(index + d, playing);

  const restart = () => {
    if (el && el.getAttribute('src')) {
      try {
        el.currentTime = 0;
      } catch {}
    }
    wantSeek = -1;
    dirty = true;
  };

  const seek = (f: number) => {
    const t = Math.max(0, Math.min(0.995, f)) * total();
    if (el && el.getAttribute('src') && el.readyState >= 1) {
      try {
        el.currentTime = t;
      } catch {}
    } else {
      wantSeek = t;
      if (playing) start();
    }
    dirty = true;
  };

  const setVolume = (v: number) => {
    volume = Math.round(Math.max(0, Math.min(1, v)) * 10) / 10;
    muted = volume === 0;
    applyVolume();
    dirty = true;
  };

  const inside = (r: Rect, u: number, v: number, pad = 6) => {
    const x = u * W;
    const y = v * H;
    return x >= r[0] - pad && x <= r[0] + r[2] + pad && y >= r[1] - pad && y <= r[1] + r[3] + pad;
  };

  const hit = (u: number, v: number): Key | 'ins' | 'bar' | 'vbar' | null => {
    for (const k of Object.keys(L.buttons) as Key[]) if (inside(L.buttons[k], u, v)) return k;
    if (inside(L.ins, u, v, 2)) return 'ins';
    const [bx, by, bw, bh] = L.bar;
    if (inside([bx, by - 12, bw, bh + 24], u, v, 4)) return 'bar';
    if (L.vbar) {
      const [vx, vy, vw, vh] = L.vbar;
      if (inside([vx, vy - 14, vw, vh + 28], u, v, 4)) return 'vbar';
    }
    return null;
  };

  const press = (k: Key | null) => {
    flash = k;
    flashUntil = performance.now() + 160;
  };

  const click = (u: number, v: number) => {
    const h = hit(u, v);
    if (!h) return false;
    if (h === 'ins') {
      press(null);
      window.open(PLAYLIST[index].link, '_blank', 'noopener');
    } else if (h === 'bar') seek((u * W - L.bar[0]) / L.bar[2]);
    else if (h === 'vbar') {
      if (L.vbar) setVolume((u * W - L.vbar[0]) / L.vbar[2]);
    }
    else {
      press(h);
      if (h === 'play') toggle();
      else if (h === 'prev') step(-1);
      else if (h === 'next') step(1);
      else if (h === 'restart') restart();
      else if (h === 'mute') {
        if (volume === 0) setVolume(0.5);
        else {
          muted = !muted;
          applyVolume();
        }
      } else if (h === 'down') setVolume((muted ? 0 : volume) - 0.1);
      else if (h === 'up') {
        if (muted) {
          muted = false;
          setVolume(Math.max(volume, 0.1));
        } else setVolume(volume + 0.1);
      }
    }
    dirty = true;
    return true;
  };

  const update = (visible: boolean) => {
    if (!visible) return false;
    const now = performance.now();
    if (flashUntil && now >= flashUntil) {
      flashUntil = 0;
      dirty = true;
    }
    if (!dirty && playing && now - drawn > 500) dirty = true;
    if (!dirty) return false;
    draw();
    return true;
  };

  return {
    texture: tex as THREE.Texture,
    update,
    click,
    hover: (u: number, v: number) => hit(u, v) !== null,
    preload: () => {
      cover(PLAYLIST[index].file);
      if (dirty) draw();
    },
  };
}
