import * as THREE from 'three';
import { canvas, drawTabs, SANS, texture } from './screens';

type Rect = [number, number, number, number];

interface Item {
  id: number;
  text: string;
  done: boolean;
}

interface Layout {
  head: number;
  headFont: number;
  add: Rect;
  addFont: number;
  top: number;
  row: number;
  max: number;
  box: number;
  boxX: number;
  textX: number;
  font: number;
  btn: [number, number];
  edit: number;
  del: number;
  emptyFont: number;
  hintFont: number;
}

const W = 1280;
const H = 768;
const S = 1.5;
const KEY = 'darmixista.tasks.v1';
const LIMIT = 80;

const DESK: Layout = {
  head: 72,
  headFont: 30,
  add: [1066, 33, 172, 52],
  addFont: 24,
  top: 104,
  row: 84,
  max: 6,
  box: 38,
  boxX: 60,
  textX: 122,
  font: 29,
  btn: [62, 56],
  edit: 1094,
  del: 1176,
  emptyFont: 34,
  hintFont: 24,
};

const LARGE: Layout = {
  head: 84,
  headFont: 36,
  add: [1012, 35, 226, 64],
  addFont: 30,
  top: 116,
  row: 104,
  max: 5,
  box: 48,
  boxX: 58,
  textX: 136,
  font: 36,
  btn: [86, 78],
  edit: 1050,
  del: 1152,
  emptyFont: 42,
  hintFont: 31,
};

const TEXT = {
  es: { head: 'Hoy', add: 'Agregar', empty: 'Sin tareas para hoy', hint: 'Usa Agregar para anotar una.', label: 'Escribe una tarea', ph: 'Nueva tarea…' },
  en: { head: 'Today', add: 'Add', empty: 'No tasks for today', hint: 'Use Add to write one down.', label: 'Write a task', ph: 'New task…' },
};

const ICON: Record<string, [string, boolean][]> = {
  plus: [['M12 5v14M5 12h14', true]],
  check: [['M5 12.5l4.5 4.5L19 7.5', true]],
  pen: [
    ['M4 20l4-1L19 8l-3-3L5 16z', true],
    ['M14 7l3 3', true],
  ],
  bin: [['M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10.5 11v5M13.5 11v5', true]],
};

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

export interface TasksOptions {
  lang: 'es' | 'en';
  large: boolean;
  maxAniso: number;
  tabs: string[];
  active: number;
}

export function createTasks(o: TasksOptions) {
  const L = o.large ? LARGE : DESK;
  const T = TEXT[o.lang];
  const [c, ctx] = canvas(W * S, H * S);
  ctx.scale(S, S);
  const tex = texture(c, o.maxAniso);
  const paths = new Map<string, Path2D>();

  let items: Item[] = [];
  let day = today();
  let seq = 1;
  let editing: number | null = null;
  let draft = false;
  let dirty = true;
  let input: HTMLInputElement | null = null;
  let locked: { el: HTMLElement; h: string; b: string } | null = null;
  let wantFocus = false;
  let blurred: { id: number; t: number } | null = null;

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ day, items: items.filter((i) => i.text) }));
    } catch {}
  };

  const roll = () => {
    const d = today();
    if (d === day) return false;
    day = d;
    items = items.filter((i) => !i.done);
    save();
    return true;
  };

  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { day?: string; items?: Item[] } | null;
    if (raw && Array.isArray(raw.items)) {
      items = raw.items
        .filter((i) => i && typeof i.text === 'string' && i.text.trim())
        .slice(0, L.max)
        .map((i) => ({ id: seq++, text: i.text.slice(0, LIMIT), done: !!i.done }));
      day = typeof raw.day === 'string' ? raw.day : day;
    }
  } catch {}
  roll();

  const path = (d: string) => {
    let p = paths.get(d);
    if (!p) {
      p = new Path2D(d);
      paths.set(d, p);
    }
    return p;
  };

  const glyph = (name: string, cx: number, cy: number, size: number, color: string, width = 2.4) => {
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(size / 24, size / 24);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [d] of ICON[name]) ctx.stroke(path(d));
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

  const fit = (text: string, max: number) => {
    if (ctx.measureText(text).width <= max) return text;
    let lo = 0;
    let hi = text.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(`${text.slice(0, mid).trimEnd()}…`).width <= max) lo = mid;
      else hi = mid - 1;
    }
    return `${text.slice(0, lo).trimEnd()}…`;
  };

  const rowY = (i: number) => L.top + i * L.row;
  const btnRect = (x: number, i: number): Rect => [x, rowY(i) + (L.row - L.btn[1]) / 2, L.btn[0], L.btn[1]];
  const boxRect = (i: number): Rect => [L.boxX, rowY(i) + (L.row - L.box) / 2, L.box, L.box];
  const canAdd = () => editing === null && items.length < L.max;

  const smallButton = (r: Rect, icon: string, green = false) => {
    const [x, y, w, h] = r;
    round(x, y, w, h, 7);
    ctx.fillStyle = green ? '#2fbf63' : 'rgba(95,165,215,.22)';
    ctx.fill();
    round(x + 0.75, y + 0.75, w - 1.5, h - 1.5, 6.5);
    ctx.strokeStyle = green ? '#3ccf6e' : 'rgba(150,210,245,.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    glyph(icon, x + w / 2, y + h / 2, h * 0.5, green ? '#ffffff' : '#dceaf3', green ? 3 : 2.2);
  };

  const draw = () => {
    roll();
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

    const hy = 23 + L.head / 2;
    ctx.save();
    ctx.shadowColor = '#7cc9f2';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#7cc9f2';
    ctx.beginPath();
    ctx.arc(54, hy, L.head * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `600 ${L.headFont}px ${SANS}`;
    ctx.fillStyle = '#e8f4fb';
    ctx.fillText(T.head, 72, hy + 1);
    const hw = ctx.measureText(T.head).width;
    const count = String(items.length);
    ctx.font = `500 ${Math.round(L.headFont * 0.74)}px ${SANS}`;
    const cw = Math.max(L.headFont * 1.4, ctx.measureText(count).width + L.headFont * 0.8);
    const ch = L.headFont * 1.14;
    round(72 + hw + 14, hy - ch / 2, cw, ch, ch / 2);
    ctx.fillStyle = 'rgba(140,200,240,.22)';
    ctx.fill();
    ctx.fillStyle = '#dceaf3';
    ctx.textAlign = 'center';
    ctx.fillText(count, 72 + hw + 14 + cw / 2, hy + 1);
    ctx.textAlign = 'left';

    const on = canAdd();
    const [ax, ay, aw, ah] = L.add;
    ctx.save();
    ctx.globalAlpha = on ? 1 : 0.38;
    const g = ctx.createLinearGradient(0, ay, 0, ay + ah);
    g.addColorStop(0, 'rgba(95,165,215,.5)');
    g.addColorStop(1, 'rgba(45,100,150,.42)');
    round(ax, ay, aw, ah, 8);
    ctx.fillStyle = g;
    ctx.fill();
    round(ax + 0.75, ay + 0.75, aw - 1.5, ah - 1.5, 7.5);
    ctx.strokeStyle = 'rgba(150,210,245,.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.2)';
    ctx.fillRect(ax + 6, ay + 1.5, aw - 12, 1);
    ctx.font = `600 ${L.addFont}px ${SANS}`;
    const lw = ctx.measureText(T.add).width;
    const iz = L.addFont * 1.05;
    const lx = ax + aw / 2 - (lw + iz + 10) / 2;
    glyph('plus', lx + iz / 2, ay + ah / 2, iz, '#e8f4fb', 2.8);
    ctx.fillStyle = '#e8f4fb';
    ctx.fillText(T.add, lx + iz + 10, ay + ah / 2 + 1);
    ctx.restore();

    if (!items.length) {
      ctx.textAlign = 'center';
      ctx.font = `600 ${L.emptyFont}px ${SANS}`;
      ctx.fillStyle = '#dceaf3';
      ctx.fillText(T.empty, W / 2, 330);
      ctx.font = `${L.hintFont}px ${SANS}`;
      ctx.fillStyle = '#9fc6de';
      ctx.fillText(T.hint, W / 2, 330 + L.emptyFont * 1.35);
      ctx.textAlign = 'left';
    }

    items.forEach((it, i) => {
      const y = rowY(i);
      const ed = editing === it.id;
      if (ed) {
        ctx.save();
        ctx.shadowColor = 'rgba(124,201,242,.45)';
        ctx.shadowBlur = 16;
        round(42, y + 5, 1196, L.row - 10, 10);
        ctx.fillStyle = 'rgba(10,30,50,.45)';
        ctx.fill();
        ctx.restore();
        round(42, y + 5, 1196, L.row - 10, 10);
        ctx.strokeStyle = '#7cc9f2';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else if (i < items.length - 1 || items.length < L.max) {
        ctx.fillStyle = 'rgba(140,200,240,.14)';
        ctx.fillRect(42, y + L.row - 1, 1196, 1);
      }
      const [bx, by, bs] = boxRect(i);
      round(bx + 1.25, by + 1.25, bs - 2.5, bs - 2.5, 7);
      if (it.done && !ed) {
        ctx.fillStyle = '#3ccf6e';
        ctx.fill();
        glyph('check', bx + bs / 2, by + bs / 2, bs * 0.7, '#ffffff', 3.4);
      } else {
        ctx.strokeStyle = '#a9c7da';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      const tx = L.textX;
      const room = L.edit - 22 - tx;
      const cy = y + L.row / 2 + 1;
      ctx.font = `500 ${L.font}px ${SANS}`;
      if (ed && input) {
        const value = input.value;
        const caret = Math.min(value.length, input.selectionStart ?? value.length);
        const cx = ctx.measureText(value.slice(0, caret)).width;
        const shift = Math.max(0, cx - room + 8);
        ctx.save();
        ctx.beginPath();
        ctx.rect(tx - 2, y, room + 4, L.row);
        ctx.clip();
        if (value) {
          ctx.fillStyle = '#f2f8fb';
          ctx.fillText(value, tx - shift, cy);
        } else {
          ctx.fillStyle = '#8fb3c9';
          ctx.fillText(T.ph, tx, cy);
        }
        if (document.activeElement === input) {
          ctx.fillStyle = '#e8f4fb';
          ctx.fillRect(tx + cx - shift + 1, cy - L.font * 0.58, 2.5, L.font * 1.12);
        }
        ctx.restore();
        smallButton(btnRect(L.edit, i), 'check', true);
        smallButton(btnRect(L.del, i), 'bin');
        return;
      }
      ctx.fillStyle = it.done ? '#7f9cb0' : '#f2f8fb';
      const shown = fit(it.text, room);
      ctx.fillText(shown, tx, cy);
      if (it.done) {
        const sw = ctx.measureText(shown).width;
        ctx.fillRect(tx, cy - 1, sw, 2);
      }
      smallButton(btnRect(L.edit, i), 'pen');
      smallButton(btnRect(L.del, i), 'bin');
    });

    drawTabs(ctx, o.tabs, o.active);
    ctx.restore();
    tex.needsUpdate = true;
    dirty = false;
  };

  let restore = 0;
  const vk = () => (navigator as Navigator & { virtualKeyboard?: { overlaysContent: boolean } }).virtualKeyboard;

  const unlock = () => {
    try {
      const k = vk();
      if (k) k.overlaysContent = false;
    } catch {}
    if (!locked) return;
    window.clearTimeout(restore);
    restore = window.setTimeout(() => {
      if (!locked || (input && document.activeElement === input)) return;
      locked.el.style.height = locked.h;
      locked.el.style.bottom = locked.b;
      locked = null;
      if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
    }, 350);
  };

  const lock = () => {
    try {
      const k = vk();
      if (k) k.overlaysContent = true;
    } catch {}
    window.clearTimeout(restore);
    if (locked) return;
    const el = document.querySelector<HTMLElement>('.desk');
    if (!el) return;
    locked = { el, h: el.style.height, b: el.style.bottom };
    el.style.height = `${el.getBoundingClientRect().height}px`;
    el.style.bottom = 'auto';
  };

  const field = () => {
    if (input) return input;
    const f = document.createElement('input');
    f.type = 'text';
    f.maxLength = LIMIT;
    f.autocomplete = 'off';
    f.spellcheck = true;
    f.enterKeyHint = 'done';
    f.setAttribute('aria-label', T.label);
    f.setAttribute('data-desk-type', '');
    Object.assign(f.style, {
      position: 'fixed',
      left: '0',
      top: '0',
      width: '1px',
      height: '1px',
      padding: '0',
      border: '0',
      margin: '0',
      opacity: '0',
      fontSize: '16px',
      pointerEvents: 'none',
      zIndex: '-1',
    });
    const redraw = () => {
      dirty = true;
    };
    f.addEventListener('input', redraw);
    f.addEventListener('keyup', redraw);
    f.addEventListener('select', redraw);
    f.addEventListener('focus', () => {
      lock();
      redraw();
    });
    f.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commit();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        cancel();
      }
      redraw();
    });
    f.addEventListener('blur', () => {
      if (wantFocus && editing !== null) return;
      unlock();
      if (editing === null) return;
      blurred = { id: editing, t: performance.now() };
      commit();
    });
    const refocus = () => {
      if (!wantFocus) return;
      wantFocus = false;
      if (input && editing !== null && document.activeElement !== input) {
        input.focus({ preventScroll: true });
        if (document.activeElement !== input) {
          unlock();
          commit();
        }
      }
    };
    document.addEventListener('click', refocus, true);
    document.addEventListener('touchend', () => window.setTimeout(refocus, 600), { passive: true });
    document.body.appendChild(f);
    input = f;
    return f;
  };

  const begin = (id: number) => {
    const it = items.find((i) => i.id === id);
    if (!it) return;
    const f = field();
    editing = id;
    f.value = it.text;
    wantFocus = true;
    f.focus({ preventScroll: true });
    try {
      f.setSelectionRange(f.value.length, f.value.length);
    } catch {}
    dirty = true;
  };

  const finish = () => {
    editing = null;
    draft = false;
    if (input && document.activeElement === input) input.blur();
    dirty = true;
  };

  const commit = () => {
    if (editing === null) return;
    const it = items.find((i) => i.id === editing);
    const text = (input?.value ?? '').replace(/\s+/g, ' ').trim().slice(0, LIMIT);
    if (it) {
      if (text) it.text = text;
      else items = items.filter((i) => i !== it);
    }
    finish();
    save();
  };

  const cancel = () => {
    if (editing === null) return;
    if (draft) items = items.filter((i) => i.id !== editing);
    finish();
    save();
  };

  const remove = (id: number) => {
    const wasEditing = editing === id;
    items = items.filter((i) => i.id !== id);
    if (wasEditing) finish();
    save();
    dirty = true;
  };

  const add = () => {
    if (!canAdd()) return;
    const it: Item = { id: seq++, text: '', done: false };
    items = [it, ...items];
    draft = true;
    begin(it.id);
  };

  const inside = (r: Rect, u: number, v: number, pad = 4) => {
    const x = u * W;
    const y = v * H;
    return x >= r[0] - pad && x <= r[0] + r[2] + pad && y >= r[1] - pad && y <= r[1] + r[3] + pad;
  };

  type Hit = { k: 'add' } | { k: 'box' | 'edit' | 'del' | 'text'; id: number } | null;

  const hit = (u: number, v: number): Hit => {
    if (inside(L.add, u, v)) return canAdd() ? { k: 'add' } : null;
    for (let i = 0; i < items.length; i++) {
      const id = items[i].id;
      if (inside(btnRect(L.edit, i), u, v)) return { k: 'edit', id };
      if (inside(btnRect(L.del, i), u, v)) return { k: 'del', id };
      if (editing === id) continue;
      if (inside([L.boxX - 14, rowY(i), L.textX - L.boxX + 4, L.row], u, v, 0)) return { k: 'box', id };
    }
    return null;
  };

  const click = (u: number, v: number) => {
    const h = hit(u, v);
    const recent = blurred && performance.now() - blurred.t < 500 ? blurred : null;
    blurred = null;
    if (recent && h && 'id' in h && h.id === recent.id) {
      if (h.k === 'del') remove(h.id);
      dirty = true;
      return true;
    }
    if (editing !== null && (!h || h.k === 'add' || ('id' in h && h.id !== editing))) {
      commit();
      if (!h) return true;
    }
    if (!h) return false;
    if (h.k === 'add') add();
    else if (h.k === 'edit') {
      if (editing === h.id) commit();
      else begin(h.id);
    } else if (h.k === 'del') {
      if (editing === h.id && draft) cancel();
      else remove(h.id);
    } else if (h.k === 'box') {
      const it = items.find((i) => i.id === h.id);
      if (it) {
        it.done = !it.done;
        save();
      }
    }
    dirty = true;
    return true;
  };

  return {
    texture: tex as THREE.Texture,
    update: (visible: boolean) => {
      if (!visible || !dirty) return false;
      draw();
      return true;
    },
    click,
    hover: (u: number, v: number) => hit(u, v) !== null,
    refresh: () => {
      if (roll()) dirty = true;
      if (dirty) draw();
    },
    leave: () => {
      if (editing !== null) commit();
    },
  };
}
