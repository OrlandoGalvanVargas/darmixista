import * as THREE from 'three';
import { gsap } from 'gsap';
import { createPlayer } from './player';
import { v } from './v';
import { createTasks } from './tasks';

type Rect = [number, number, number, number];
type Page = 'home' | 'tasks' | 'about' | 'stack' | 'music';
type Slot = { map: { value: THREE.Texture }; mix: { value: number }; gain: { value: number }; page: Page | null };

const BUTTON: Record<string, Rect> = {
  es: [0.5855, 0.6979, 0.8199, 0.8073],
  'es-m': [0.4797, 0.7109, 0.7453, 0.8307],
  en: [0.5699, 0.6979, 0.8355, 0.8073],
  'en-m': [0.4562, 0.7109, 0.7688, 0.8307],
};

const TAB_TOP = 662 / 768;
const TAB_BOTTOM = 738 / 768;
const TAB_PAGES: Page[] = ['home', 'tasks', 'about', 'stack', 'music'];

export interface AboutOptions {
  base: string;
  lang: 'es' | 'en';
  large: boolean;
  maxAniso: number;
  cv: string;
  tabs: string[];
  warm: (t: THREE.Texture) => void;
}

export function createAbout(o: AboutOptions) {
  const key = `${o.lang}${o.large ? '-m' : ''}`;
  const rect = BUTTON[key];
  const blank = new THREE.DataTexture(new Uint8Array([22, 40, 58, 255]), 1, 1);
  blank.colorSpace = THREE.SRGBColorSpace;
  blank.needsUpdate = true;
  const slots: [Slot, Slot] = [
    { map: { value: blank }, mix: { value: 0 }, gain: { value: 1 }, page: null },
    { map: { value: blank }, mix: { value: 0 }, gain: { value: 1 }, page: null },
  ];
  const [A, B] = slots;

  let player: ReturnType<typeof createPlayer> | null = null;
  let tasks: ReturnType<typeof createTasks> | null = null;
  const getPlayer = () => (player ??= createPlayer({ base: o.base, lang: o.lang, large: o.large, maxAniso: o.maxAniso, tabs: o.tabs }));
  const getTasks = () => (tasks ??= createTasks({ lang: o.lang, large: o.large, maxAniso: o.maxAniso, tabs: o.tabs, active: 1 }));

  const images = new Map<string, { tex: THREE.Texture | null; wait: Promise<void> }>();
  const image = (file: string) => {
    let e = images.get(file);
    if (e) return e;
    const entry: { tex: THREE.Texture | null; wait: Promise<void> } = { tex: null, wait: Promise.resolve() };
    entry.wait = new Promise<void>((res) => {
      new THREE.TextureLoader().load(
        v(`${o.base}${file}`),
        (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.flipY = false;
          t.anisotropy = o.maxAniso;
          t.generateMipmaps = true;
          t.minFilter = THREE.LinearMipmapLinearFilter;
          o.warm(t);
          entry.tex = t;
          res();
        },
        undefined,
        () => res(),
      );
    });
    images.set(file, entry);
    return entry;
  };
  const aboutImg = () => image(`about-${key}.webp`);
  const stackImg = () => image(`stack-${key}.webp`);

  const warmed = new Set<THREE.Texture>();
  const warmOnce = (t: THREE.Texture) => {
    if (warmed.has(t)) return;
    warmed.add(t);
    o.warm(t);
  };

  const source = (p: Page): Promise<{ tex: THREE.Texture; gain: number } | null> => {
    if (p === 'about') {
      const i = aboutImg();
      return i.wait.then(() => (i.tex ? { tex: i.tex, gain: 1 / 0.95 } : null));
    }
    if (p === 'stack') {
      const i = stackImg();
      return i.wait.then(() => (i.tex ? { tex: i.tex, gain: 1 } : null));
    }
    if (p === 'music') {
      const pl = getPlayer();
      pl.preload();
      warmOnce(pl.texture);
      return Promise.resolve({ tex: pl.texture, gain: 1 });
    }
    if (p === 'tasks') {
      const t = getTasks();
      t.refresh();
      warmOnce(t.texture);
      return Promise.resolve({ tex: t.texture, gain: 1 });
    }
    return Promise.resolve(null);
  };

  const patch = (m: THREE.MeshBasicMaterial) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.abMap = A.map;
      s.uniforms.abMix = A.mix;
      s.uniforms.abGain = A.gain;
      s.uniforms.plMap = B.map;
      s.uniforms.plMix = B.mix;
      s.uniforms.plGain = B.gain;
      s.fragmentShader = s.fragmentShader
        .replace(
          'void main() {',
          'uniform sampler2D abMap;\nuniform float abMix;\nuniform float abGain;\nuniform sampler2D plMap;\nuniform float plMix;\nuniform float plGain;\nvoid main() {',
        )
        .replace(
          '#include <map_fragment>',
          `#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D(map, vMapUv);
  if (abMix > 0.0005) sampledDiffuseColor = mix(sampledDiffuseColor, texture2D(abMap, vMapUv) * abGain, abMix);
  if (plMix > 0.0005) sampledDiffuseColor = mix(sampledDiffuseColor, texture2D(plMap, vMapUv) * plGain, plMix);
  diffuseColor *= sampledDiffuseColor;
#endif`,
        );
    };
  };

  let active = false;
  let page: Page = 'about';
  let busyUntil = 0;
  let token = 0;

  const fade = (u: { value: number }, to: number, dur: number) => {
    gsap.killTweensOf(u);
    busyUntil = Math.max(busyUntil, performance.now() + dur * 1000 + 80);
    gsap.to(u, { value: to, duration: dur, ease: 'power2.inOut' });
  };

  const set = (u: { value: number }, to: number) => {
    gsap.killTweensOf(u);
    u.value = to;
  };

  const place = (s: Slot, p: Page, tex: THREE.Texture, gain: number) => {
    s.map.value = tex;
    s.gain.value = gain;
    s.page = p;
  };

  const show = (to: Page, dur: number) => {
    const prev = page;
    page = to;
    if (prev === 'tasks' && to !== 'tasks') tasks?.leave();
    const id = ++token;
    if (to === 'home') {
      if (B.mix.value > 0.001) {
        set(A.mix, 0);
        fade(B.mix, 0, dur);
      } else fade(A.mix, 0, dur);
      return;
    }
    busyUntil = Math.max(busyUntil, performance.now() + 400);
    void source(to).then((src) => {
      if (id !== token || !active) return;
      if (!src) {
        busyUntil = 0;
        return;
      }
      if (B.mix.value > 0.001) {
        place(A, to, src.tex, src.gain);
        set(A.mix, 1);
        fade(B.mix, 0, dur);
      } else {
        place(B, to, src.tex, src.gain);
        set(B.mix, 0);
        if (A.mix.value <= 0.001) {
          place(A, to, src.tex, src.gain);
          set(A.mix, 0);
          fade(A.mix, 1, dur);
          return;
        }
        fade(B.mix, 1, dur);
      }
    });
  };

  let prefetch = 0;
  const enter = () => {
    active = true;
    show('about', 0.7);
    window.clearTimeout(prefetch);
    prefetch = window.setTimeout(() => {
      if (active) void stackImg().wait;
    }, 1600);
  };

  const leave = () => {
    if (!active) return;
    active = false;
    if (page === 'tasks') tasks?.leave();
    ++token;
    busyUntil = 0;
    if (B.mix.value > 0.001) {
      set(A.mix, 0);
      fade(B.mix, 0, 0.5);
    } else if (A.mix.value > 0.001) fade(A.mix, 0, 0.5);
    page = 'about';
  };

  const settled = () => active && performance.now() >= busyUntil;
  const visible = (p: Page) => (A.page === p && A.mix.value > 0.001) || (B.page === p && B.mix.value > 0.001);
  const onTop = () => (B.mix.value >= 0.999 ? B.page : A.mix.value >= 0.999 ? A.page : null);

  const tabAt = (u: number, v: number): Page | null => {
    if (v < TAB_TOP || v > TAB_BOTTOM) return null;
    const x = u * 1280;
    if (x < 24 || x > 1256) return null;
    const p = TAB_PAGES[Math.min(4, Math.floor((x - 24) / 246.4))];
    return p !== page ? p : null;
  };

  const ready = () => (page === 'home' ? A.mix.value <= 0.001 && B.mix.value <= 0.001 : onTop() === page);

  const inButton = (u: number, v: number) => page === 'about' && u >= rect[0] && u <= rect[2] && v >= rect[1] && v <= rect[3];

  const click = (u: number, v: number) => {
    if (page === 'tasks' && tasks && active && ready()) {
      const t = tabAt(u, v);
      if (!t && tasks.click(u, v)) return true;
    }
    if (!settled() || !ready()) return false;
    const t = tabAt(u, v);
    if (t) {
      show(t, 0.7);
      return true;
    }
    if (inButton(u, v)) {
      window.open(o.cv, '_blank', 'noopener');
      return true;
    }
    if (page === 'music' && player) return player.click(u, v);
    return false;
  };

  const hover = (u: number, v: number) => {
    if (!settled() || !ready()) return false;
    if (tabAt(u, v) || inButton(u, v)) return true;
    if (page === 'music' && player) return player.hover(u, v);
    if (page === 'tasks' && tasks) return tasks.hover(u, v);
    return false;
  };

  return {
    patch,
    enter,
    leave,
    preload: () => {
      void aboutImg().wait;
    },
    update: () => {
      const fading = performance.now() < busyUntil;
      let drew = false;
      if (player && player.update(visible('music') || (active && page === 'music'))) drew = true;
      if (tasks && tasks.update(visible('tasks') || (active && page === 'tasks'))) drew = true;
      return fading || drew;
    },
    shown: () => A.mix.value >= 0.999 || B.mix.value >= 0.999,
    click,
    hover,
  };
}
