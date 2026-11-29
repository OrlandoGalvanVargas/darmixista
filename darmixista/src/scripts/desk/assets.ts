import { v } from './v';

export const SIZE: Record<string, number> = {
  'scene.json': 1,
  'desk.glb': 887,
  'hero.glb': 672,
  'room.webp': 62,
  'furn.webp': 61,
  'props.webp': 378,
  'props-m.webp': 152,
  'base.webp': 17,
  'hero.webp': 231,
  'kbd.webp': 574,
  'kbd-m.webp': 261,
  'lpt.webp': 233,
  'lpt-m.webp': 100,
  'lmp.webp': 561,
  'lmp-m.webp': 252,
  'nbp.webp': 116,
  'nbp-m.webp': 50,
  'nbp-en.webp': 115,
  'nbp-en-m.webp': 44,
  'wbd.webp': 37,
  'wbd-m.webp': 13,
  'crt.webp': 109,
  'crt-m.webp': 36,
  'stk.webp': 134,
  'stk-m.webp': 61,
};

export interface DeskFiles {
  data: string;
  desk: string;
  hero: string;
  textures: string[];
}

export function deskFiles(maxTex: number): DeskFiles {
  const small = Math.min(screen.width, screen.height) < 700;
  const lite = small || maxTex < 4096;
  const en = document.documentElement.lang.startsWith('en');
  const pick = (name: string, low: boolean) => `${name}${low ? '-m' : ''}.webp`;
  return {
    data: 'scene.json',
    desk: 'desk.glb',
    hero: 'hero.glb',
    textures: [
      'room.webp',
      'furn.webp',
      pick('props', lite),
      'base.webp',
      'hero.webp',
      pick('kbd', lite),
      pick('lpt', lite),
      pick('lmp', lite),
      `nbp${en ? '-en' : ''}${small ? '-m' : ''}.webp`,
      pick('wbd', small),
      pick('crt', lite),
      pick('stk', small),
    ],
  };
}

export function fetchAll(base: string, names: string[], onProgress: (p: number) => void) {
  const loaded = new Map<string, number>();
  const total = new Map<string, number>();
  names.forEach((n) => total.set(n, (SIZE[n] ?? 150) * 1024));
  const report = () => {
    let a = 0;
    let b = 0;
    total.forEach((t, n) => {
      const l = loaded.get(n) ?? 0;
      a += Math.min(l, t);
      b += t;
    });
    onProgress(b ? a / b : 0);
  };
  const one = async (name: string) => {
    const res = await fetch(v(`${base}${name}`));
    if (!res.ok) throw new Error(String(res.status));
    const len = Number(res.headers.get('content-length')) || 0;
    const encoded = !!res.headers.get('content-encoding');
    if (len && !encoded) total.set(name, len);
    if (!res.body) {
      const blob = await res.blob();
      loaded.set(name, total.get(name)!);
      report();
      return blob;
    }
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.byteLength;
      if (got > total.get(name)!) total.set(name, got);
      loaded.set(name, got);
      report();
    }
    total.set(name, got || total.get(name)!);
    loaded.set(name, got || total.get(name)!);
    report();
    return new Blob(chunks as BlobPart[], { type: res.headers.get('content-type') ?? '' });
  };
  const files = new Map<string, Promise<Blob>>();
  names.forEach((n) => {
    const p = one(n);
    p.catch(() => {
      loaded.set(n, total.get(n)!);
      report();
    });
    files.set(n, p);
  });
  return files;
}
