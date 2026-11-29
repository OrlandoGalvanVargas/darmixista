import * as THREE from 'three';
import { gsap } from 'gsap';

type Rect = [number, number, number, number];

const BUTTON: Record<string, Rect> = {
  es: [0.5855, 0.6979, 0.8199, 0.8073],
  'es-m': [0.4797, 0.7109, 0.7453, 0.8307],
  en: [0.5699, 0.6979, 0.8355, 0.8073],
  'en-m': [0.4562, 0.7109, 0.7688, 0.8307],
};

export interface AboutOptions {
  base: string;
  lang: 'es' | 'en';
  large: boolean;
  maxAniso: number;
  cv: string;
  warm: (t: THREE.Texture) => void;
}

export function createAbout(o: AboutOptions) {
  const key = `${o.lang}${o.large ? '-m' : ''}`;
  const rect = BUTTON[key];
  const blank = new THREE.DataTexture(new Uint8Array([230, 225, 216, 255]), 1, 1);
  blank.colorSpace = THREE.SRGBColorSpace;
  blank.needsUpdate = true;
  const map = { value: blank as THREE.Texture };
  const mix = { value: 0 };
  let loaded = false;
  let loading: Promise<void> | null = null;
  let active = false;
  let busyUntil = 0;

  const load = () => {
    if (loading) return loading;
    loading = new Promise<void>((res) => {
      new THREE.TextureLoader().load(
        `${o.base}about-${key}.webp`,
        (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.flipY = false;
          t.anisotropy = o.maxAniso;
          t.generateMipmaps = true;
          t.minFilter = THREE.LinearMipmapLinearFilter;
          o.warm(t);
          map.value = t;
          loaded = true;
          res();
        },
        undefined,
        () => res(),
      );
    });
    return loading;
  };

  const patch = (m: THREE.MeshBasicMaterial) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.abMap = map;
      s.uniforms.abMix = mix;
      s.fragmentShader = s.fragmentShader
        .replace('void main() {', 'uniform sampler2D abMap;\nuniform float abMix;\nvoid main() {')
        .replace(
          '#include <map_fragment>',
          `#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D(map, vMapUv);
  if (abMix > 0.0005) sampledDiffuseColor = mix(sampledDiffuseColor, texture2D(abMap, vMapUv) / 0.95, abMix);
  diffuseColor *= sampledDiffuseColor;
#endif`,
        );
    };
  };

  const fade = (to: number, dur: number) => {
    gsap.killTweensOf(mix);
    busyUntil = performance.now() + dur * 1000 + 80;
    gsap.to(mix, { value: to, duration: dur, ease: 'power2.inOut' });
  };

  const enter = () => {
    active = true;
    if (loaded) fade(1, 0.7);
    else
      void load().then(() => {
        if (active && loaded) fade(1, 0.7);
      });
  };

  const leave = () => {
    if (!active) return;
    active = false;
    fade(0, 0.5);
  };

  const inButton = (u: number, v: number) => active && mix.value > 0.9 && u >= rect[0] && u <= rect[2] && v >= rect[1] && v <= rect[3];

  const click = (u: number, v: number) => {
    if (!inButton(u, v)) return false;
    window.open(o.cv, '_blank', 'noopener');
    return true;
  };

  return {
    patch,
    enter,
    leave,
    preload: () => void load(),
    update: () => performance.now() < busyUntil,
    shown: () => mix.value >= 0.999,
    click,
    hover: inButton,
  };
}
