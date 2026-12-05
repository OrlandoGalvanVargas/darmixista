import { heroName } from './hero';
import { LANG_STORAGE_KEY } from '../../lib/lang-redirect';
import type { ScreenText } from './screens';
import { deskFiles, fetchAll } from './assets';
import type { DeskHandle, ShotKey } from './scene';
import { forced3d, goLite, rememberedLite } from '../../lib/view-mode';
import { SRGB_KEY } from './color';
import type { Lang } from '../../i18n/ui';

interface DeskConfig {
  lang: string;
  hashes: Record<ShotKey, string>;
  screen: ScreenText;
}

const ORDER: ShotKey[] = ['home', 'projects', 'about', 'contact'];
const WHEEL_STEP = 40;
const WHEEL_GAP = 220;

const SOFT_GPU = /swiftshader|llvmpipe|softpipe|lavapipe|software|basic render|warp|mesa offscreen/i;
const OLD_GPU =
  /mali-[2-4]\d\d\b|mali-t[6-8]\d\d|adreno \(tm\) [2-4]\d\d\b|powervr sgx|ge8[1-3]\d\d|intel\(r\) (?:g41|g45|q45|gma|hd graphics (?:[23]000|2500)\b)|videocore|vivante|\bgc\d{3,4}\b/i;

function webgl() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return { max: 0, soft: false };
    const max = (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 2048;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const strict = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    strict?.getExtension('WEBGL_lose_context')?.loseContext();
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    return { max, soft: SOFT_GPU.test(name) || !strict || OLD_GPU.test(name) || (mem !== undefined && mem < 1.5) };
  } catch {
    return { max: 0, soft: false };
  }
}

export function initDesk(): void {
  const root = document.querySelector<HTMLElement>('[data-desk]');
  if (!root || root.dataset.init) return;
  root.dataset.init = 'true';
  const cfg = JSON.parse(root.querySelector('[data-desk-config]')!.textContent!) as DeskConfig;
  const host = root.querySelector<HTMLElement>('[data-desk-canvas]')!;
  const heroEl = root.querySelector<HTMLElement>('.desk-hero')!;
  const hero = heroName(root);
  const loader = root.querySelector<HTMLElement>('[data-desk-loader]')!;
  const enterBtn = root.querySelector<HTMLButtonElement>('[data-desk-enter]')!;
  const status = root.querySelector<HTMLElement>('[data-desk-status]')!;
  const menu = root.querySelector<HTMLElement>('[data-mobile-menu]')!;
  const menuBtn = root.querySelector<HTMLButtonElement>('[data-menu-toggle]')!;
  const menuLabel = root.querySelector<HTMLElement>('[data-menu-label]')!;
  const zoomIn = root.querySelector<HTMLButtonElement>('[data-zoom="in"]')!;
  const zoomOut = root.querySelector<HTMLButtonElement>('[data-zoom="out"]')!;
  const labels = { open: menuLabel.textContent ?? '', close: menuBtn.dataset.closeLabel ?? '' };

  let desk: DeskHandle | null = null;
  const fromHash = (): ShotKey => {
    const h = decodeURIComponent(location.hash.slice(1));
    return ([...ORDER, 'board'] as ShotKey[]).find((k) => k !== 'home' && cfg.hashes[k] === h) ?? 'home';
  };

  const projEl = root.querySelector<HTMLElement>('[data-proj]')!;
  const projTrack = projEl.querySelector<HTMLElement>('[data-proj-track]')!;
  const projRow = projEl.querySelector<HTMLElement>('[data-proj-row]')!;
  const projItems = [...projEl.querySelectorAll<HTMLButtonElement>('[data-proj-i]')];
  const projTags = projEl.querySelector<HTMLElement>('[data-proj-tags]')!;
  const projMeta = JSON.parse(projEl.querySelector('[data-proj-meta]')?.textContent ?? '[]') as string[][];
  let projIdx = 0;
  let projBar = projItems[0]?.querySelector<HTMLElement>('.desk-proj-bar i') ?? null;
  let tagTimer = 0;
  const centerProj = (instant = false) => {
    const it = projItems[projIdx];
    if (!it) return;
    const x = projTrack.clientWidth / 2 - (it.offsetLeft + it.offsetWidth / 2);
    if (instant) projRow.style.transition = 'none';
    projRow.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    if (instant) {
      void projRow.offsetWidth;
      projRow.style.transition = '';
    }
  };
  const showProject = (i: number) => {
    if (!projItems[i]) return;
    if (i !== projIdx) {
      projItems[projIdx].setAttribute('aria-current', 'false');
      if (projBar) projBar.style.transform = 'scaleX(0)';
      projIdx = i;
      projItems[i].setAttribute('aria-current', 'true');
      projBar = projItems[i].querySelector<HTMLElement>('.desk-proj-bar i');
      if (projBar) projBar.style.transform = 'scaleX(0)';
      window.clearTimeout(tagTimer);
      projTags.classList.add('is-swap');
      tagTimer = window.setTimeout(() => {
        projTags.replaceChildren(
          ...(projMeta[i] ?? []).map((tag) => {
            const li = document.createElement('li');
            li.textContent = tag;
            return li;
          }),
        );
        projTags.classList.remove('is-swap');
      }, 180);
    }
    centerProj();
  };
  let ticking = false;
  const tick = () => {
    if (!desk || root.dataset.shot !== 'projects') {
      ticking = false;
      return;
    }
    if (projBar) projBar.style.transform = `scaleX(${desk.projects.progress().toFixed(4)})`;
    requestAnimationFrame(tick);
  };
  const startTick = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(tick);
  };
  projItems.forEach((b, i) =>
    b.addEventListener('click', () => {
      if (swiped) return;
      desk?.projects.select(i);
    }),
  );
  projEl.querySelectorAll<HTMLButtonElement>('[data-proj-step]').forEach((b) => b.addEventListener('click', () => desk?.projects.step(Number(b.dataset.projStep))));
  let swipeX = 0;
  let swipeId = -1;
  let swiped = false;
  projTrack.addEventListener('pointerdown', (e) => {
    swipeId = e.pointerId;
    swipeX = e.clientX;
    swiped = false;
  });
  projTrack.addEventListener('pointerup', (e) => {
    if (e.pointerId !== swipeId) return;
    swipeId = -1;
    const dx = e.clientX - swipeX;
    if (Math.abs(dx) < 32) return;
    swiped = true;
    window.setTimeout(() => (swiped = false), 60);
    desk?.projects.step(dx < 0 ? 1 : -1);
  });
  projTrack.addEventListener('pointercancel', () => (swipeId = -1));
  window.addEventListener('resize', () => centerProj(true));
  centerProj(true);

  const dock = root.querySelector<HTMLElement>('[data-dock]');
  const mark = (key: ShotKey) => {
    root.dataset.shot = key;
    if (key === 'projects') startTick();
    const di = ORDER.indexOf(key);
    if (dock && di >= 0) dock.style.setProperty('--i', String(di));
    root.querySelectorAll<HTMLElement>('[data-shot-link]').forEach((el) => {
      if (el.classList.contains('desk-brand')) return;
      el.setAttribute('aria-current', el.dataset.shotLink === key ? 'true' : 'false');
    });
    const hash = cfg.hashes[key];
    const url = hash ? `#${hash}` : location.pathname + location.search;
    if (decodeURIComponent(location.hash.slice(1)) !== hash) history.replaceState(null, '', url);
  };

  const brandEl = root.querySelector<HTMLElement>('.desk-brand');
  let pulseTimer = 0;
  brandEl?.addEventListener('click', () => {
    window.clearTimeout(pulseTimer);
    brandEl.classList.remove('is-pulse');
    void brandEl.offsetWidth;
    brandEl.classList.add('is-pulse');
    pulseTimer = window.setTimeout(() => brandEl.classList.remove('is-pulse'), 1100);
  });

  const setMenu = (open: boolean) => {
    root.dataset.menu = open ? 'open' : 'closed';
    menu.inert = !open;
    if (dock) dock.inert = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuLabel.textContent = open ? labels.close : labels.open;
  };
  menuBtn.addEventListener('click', () => setMenu(root.dataset.menu !== 'open'));
  const outside = (e: Event) => {
    if (root.dataset.menu !== 'open') return;
    const t = e.target as Node;
    if (menu.contains(t) || menuBtn.contains(t) || dock?.contains(t)) return;
    setMenu(false);
  };
  document.addEventListener('pointerdown', outside, true);
  document.addEventListener('wheel', outside, { capture: true, passive: true });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.dataset.menu === 'open') setMenu(false);
  });

  root.querySelectorAll<HTMLAnchorElement>('[data-lang-link]').forEach((a) =>
    a.addEventListener('click', () => {
      try {
        localStorage.setItem(LANG_STORAGE_KEY, a.dataset.langLink ?? '');
      } catch {}
    }),
  );

  const go = (key: ShotKey) => {
    setMenu(false);
    if (desk) desk.go(key);
    else mark(key);
  };
  root.querySelectorAll<HTMLElement>('[data-shot-link]').forEach((el) =>
    el.addEventListener('click', (e) => {
      e.preventDefault();
      go(el.dataset.shotLink as ShotKey);
    }),
  );

  const target = (dir: 1 | -1): ShotKey | null => {
    if (!desk) return null;
    const cur = desk.current();
    if (cur === 'board') return 'home';
    const i = ORDER.indexOf(cur);
    const n = Math.max(0, Math.min(ORDER.length - 1, i + dir));
    return n !== i ? ORDER[n] : null;
  };
  const step = (dir: 1 | -1) => {
    root.classList.add('has-scrolled');
    if (!desk || desk.busy()) return false;
    const t = target(dir);
    if (!t) return false;
    desk.go(t);
    return true;
  };
  root.querySelector('[data-desk-next]')?.addEventListener('click', () => step(1));

  let acc = 0;
  let last = 0;
  let used = false;
  root.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation();
      const now = performance.now();
      if (now - last > WHEEL_GAP) {
        acc = 0;
        used = false;
      }
      last = now;
      if (used || root.dataset.menu === 'open') return;
      if (!desk || desk.busy()) {
        used = true;
        return;
      }
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
      if (acc !== 0 && Math.sign(dy) !== Math.sign(acc)) acc = 0;
      acc += dy;
      if (Math.abs(acc) < WHEEL_STEP) return;
      const dir = acc > 0 ? 1 : -1;
      acc = 0;
      if (step(dir)) used = true;
    },
    { passive: false, capture: true },
  );
  window.addEventListener('keydown', (e) => {
    if (root.dataset.menu === 'open' || (e.target as HTMLElement)?.closest('input,textarea')) return;
    if (desk?.current() === 'projects' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      desk.projects.step(e.key === 'ArrowRight' ? 1 : -1);
      return;
    }
    if (['ArrowDown', 'PageDown', ' '].includes(e.key)) step(1);
    else if (['ArrowUp', 'PageUp'].includes(e.key)) step(-1);
    else if (e.key === 'Home') desk?.go('home');
    else if (e.key === 'Escape' && desk?.current() === 'board') desk.go('home');
    else return;
    e.preventDefault();
  });

  zoomIn.addEventListener('click', () => desk?.zoom(1));
  zoomOut.addEventListener('click', () => desk?.zoom(-1));
  root.querySelector('[data-zoom="reset"]')?.addEventListener('click', () => desk?.reset());

  const wb = root.querySelector<HTMLElement>('[data-wb]')!;
  const wbTrack = wb.querySelector<HTMLElement>('[data-wb-track]')!;
  const marker = wb.querySelector<HTMLElement>('[data-wb-tool="marker"]')!;
  const press = (sel: string, on: Element) => wb.querySelectorAll(sel).forEach((b) => b.setAttribute('aria-pressed', String(b === on)));
  const setMode = (m: 'draw' | 'move') => {
    press('[data-wb-mode]', wb.querySelector(`[data-wb-mode="${m}"]`)!);
    desk?.board.mode(m);
  };
  wb.querySelectorAll<HTMLButtonElement>('[data-wb-tool]').forEach((b) =>
    b.addEventListener('click', () => {
      press('[data-wb-tool]', b);
      desk?.board.tool(b.dataset.wbTool as 'marker' | 'eraser');
      setMode('draw');
    }),
  );
  wb.querySelectorAll<HTMLButtonElement>('[data-wb-color]').forEach((b) =>
    b.addEventListener('click', () => {
      press('[data-wb-color]', b);
      press('[data-wb-tool]', marker);
      marker.style.setProperty('--ink', b.dataset.wbColor!);
      desk?.board.color(b.dataset.wbColor!);
      setMode('draw');
    }),
  );
  wb.querySelectorAll<HTMLButtonElement>('[data-wb-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.wbMode as 'draw' | 'move')));
  const onBoard = (s: { pan: boolean; left: number; width: number }) => {
    wb.dataset.pan = s.pan ? '1' : '0';
    if (!s.pan && wb.querySelector('[data-wb-mode="move"]')!.getAttribute('aria-pressed') === 'true') setMode('draw');
    wbTrack.style.width = `${s.width * 100}%`;
    wbTrack.style.left = `${s.left * 100}%`;
  };

  const topLimit = () => {
    const r = heroEl.getBoundingClientRect();
    const h = host.clientHeight || window.innerHeight;
    const bottom = r.bottom + Math.min(36, h * 0.04);
    return 1 - (2 * bottom) / h;
  };

  const lang = (cfg.lang === 'en' ? 'en' : 'es') as Lang;
  const liteHash = () => {
    const k = fromHash();
    return k === 'home' || k === 'board' ? '' : cfg.hashes[k];
  };
  const force = forced3d();
  if (!force && rememberedLite()) {
    goLite(lang, liteHash(), false);
    return;
  }
  const gpu = webgl();
  const maxTex = gpu.max;
  if (!force && (!maxTex || gpu.soft)) {
    goLite(lang, liteHash(), true);
    return;
  }
  if (!maxTex) {
    root.classList.add('is-fallback');
    status.textContent = root.querySelector('template[data-desk-nowebgl]')?.innerHTML ?? '';
    return;
  }

  const gateLead = root.querySelector<HTMLElement>('.desk-gate-lead')!;
  const gateSub = root.querySelector<HTMLElement>('[data-gate-sub]')!;
  const gateLite = root.querySelector<HTMLAnchorElement>('[data-gate-lite]')!;
  const slow = root.querySelector<HTMLElement>('[data-desk-slow]')!;
  const offerGate = () => {
    gateLead.textContent = gateSub.dataset.lead ?? '';
    gateSub.hidden = false;
    gateLite.hidden = false;
    enterBtn.textContent = gateSub.dataset.enter ?? '';
    enterBtn.classList.add('desk-gate-alt');
    root.classList.add('is-weak');
  };
  gateLite.addEventListener('click', (e) => {
    e.preventDefault();
    goLite(lang, liteHash(), true);
  });
  const slowText = slow.querySelector('p')!;
  const slowOffer = (broken = false) => {
    try {
      if (sessionStorage.getItem('darmixista:slow')) return;
      sessionStorage.setItem('darmixista:slow', '1');
    } catch {}
    if (broken) slowText.textContent = slow.dataset.broken ?? slowText.textContent;
    slow.hidden = false;
    requestAnimationFrame(() => slow.classList.add('is-on'));
  };
  slow.querySelector('[data-slow-lite]')!.addEventListener('click', (e) => {
    e.preventDefault();
    goLite(lang, liteHash(), true);
  });
  slow.querySelector('[data-slow-close]')!.addEventListener('click', () => {
    slow.classList.remove('is-on');
    window.setTimeout(() => (slow.hidden = true), 400);
  });

  const start = fromHash();
  mark(start);
  const loadBorn = performance.now();
  let loadTo = 0;
  let loadAt = 0;
  let loadLast = loadBorn;
  let loadLoop = 0;
  let loadDone: (() => void) | null = null;
  const loadTick = (now: number) => {
    const dt = Math.min(0.1, (now - loadLast) / 1000);
    loadLast = now;
    const gap = loadTo - loadAt;
    if (gap > 0) loadAt = Math.min(loadTo, loadAt + Math.max(gap * Math.min(1, dt * 5), dt * 0.12));
    loader.style.setProperty('--p', loadAt.toFixed(4));
    if (loadAt >= 0.999 && loadDone && now - loadBorn >= 700) {
      const f = loadDone;
      loadDone = null;
      loadLoop = 0;
      f();
      return;
    }
    loadLoop = requestAnimationFrame(loadTick);
  };
  loadLoop = requestAnimationFrame(loadTick);
  const progress = (p: number) => {
    loadTo = Math.max(loadTo, Math.min(1, p));
  };

  let jsDone = 0;
  let bytes = 0;
  const sync = () => progress(jsDone * 0.06 + bytes * 0.84);
  const list = deskFiles(maxTex);
  const files = fetchAll('/desk/', [list.data, list.desk, list.hero, ...list.textures], (p) => {
    bytes = p;
    sync();
  });
  const scene = import('./scene').then((m) => {
    jsDone = 1;
    sync();
    return m;
  });
  Promise.all([document.fonts.ready, scene])
    .then(([, m]) =>
      m.createDesk({
        host,
        base: '/desk/',
        screen: cfg.screen,
        topLimit,
        onProgress: () => {},
        files,
        texSize: maxTex,
        onSlow: () => {
          slowOffer();
        },
        onFail: () => goLite(lang, liteHash(), true),
        onBroken: () => {
          try {
            localStorage.setItem(SRGB_KEY, '1');
          } catch {}
          slowOffer(true);
        },
        onShot: mark,
        onBoard,
        onProject: showProject,
        reserve: () => {
          const hb = host.getBoundingClientRect();
          const nav = root.querySelector<HTMLElement>('.desk-nav');
          const top = nav ? nav.getBoundingClientRect().bottom - hb.top : 0;
          const bottom = hb.height - projEl.offsetTop + 10;
          return { top, bottom };
        },
        onZoom: (canIn, canOut) => {
          zoomIn.disabled = !canIn;
          zoomOut.disabled = !canOut;
        },
      }),
    )
    .then((d) => {
      if (d.perf.black) {
        let retried = false;
        try {
          retried = localStorage.getItem(SRGB_KEY) === '1';
          if (!retried) localStorage.setItem(SRGB_KEY, '1');
        } catch {
          retried = true;
        }
        if (!retried) {
          location.reload();
          return;
        }
        if (!force) {
          goLite(lang, liteHash(), true);
          return;
        }
        slowOffer(true);
      }
      if (!force && d.perf.ms > 50) {
        goLite(lang, liteHash(), true);
        return;
      }
      const weak = !force && d.perf.ms > 25;
      if (weak) offerGate();
      if (start !== 'home') d.go(start, true);
      d.stage();
      let entered = false;
      const enter = () => {
        if (entered) return;
        entered = true;
        desk = d;
        root.classList.add('is-ready');
        enterBtn.blur();
        enterBtn.tabIndex = -1;
        void d.enter();
        window.setTimeout(() => hero.wave(), 500);
      };
      loadDone = () => {
        root.classList.add('is-loaded');
        enterBtn.tabIndex = 0;
        enterBtn.addEventListener('click', enter);
        if (weak) gateLite.tabIndex = 0;
        window.setTimeout(() => {
          if (!entered) (weak ? gateLite : enterBtn).focus({ preventScroll: true });
        }, 650);
      };
      progress(1);
      if (!loadLoop) loadLoop = requestAnimationFrame(loadTick);
      window.addEventListener('hashchange', () => {
        const k = fromHash();
        if (k !== d.current()) d.go(k);
      });
    })
    .catch(() => {
      cancelAnimationFrame(loadLoop);
      if (!force) {
        goLite(lang, liteHash(), false);
        return;
      }
      root.classList.add('is-fallback');
      status.textContent = root.querySelector('template[data-desk-nowebgl]')?.innerHTML ?? '';
    });
}
