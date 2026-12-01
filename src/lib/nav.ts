import { get } from 'svelte/store';
import { route, focusMemory, ui } from './router';

type Dir = 'left' | 'right' | 'up' | 'down';
type Target = HTMLElement | Window;

const anims = new Map<Target, number>();
const pending = new Map<Target, number>();
let lastX = -1;
let lastY = -1;

const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
const inNav = (el: Element) => !!el.closest('nav');
const inDock = (el: Element) => !!el.closest('.dock');

const visible = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && !(el as HTMLButtonElement).disabled;
};
const all = () => {
  const list = Array.from(document.querySelectorAll<HTMLElement>('[data-focus]')).filter(visible);
  const modal = document.querySelector('[data-modal]');
  return modal ? list.filter((el) => modal.contains(el)) : list;
};

// Egen rAF-animasjon: native smooth scroll avbrytes når flere containere scroller samtidig.
function tween(target: Target, axis: 'x' | 'y', to: number, animate: boolean) {
  const read = () =>
    target === window ? window.scrollY : axis === 'x' ? (target as HTMLElement).scrollLeft : (target as HTMLElement).scrollTop;
  const write = (v: number) => {
    if (target === window) window.scrollTo(0, v);
    else if (axis === 'x') (target as HTMLElement).scrollLeft = v;
    else (target as HTMLElement).scrollTop = v;
  };
  const prev = anims.get(target);
  if (prev) cancelAnimationFrame(prev);
  anims.delete(target);
  const from = read();
  if (!animate || Math.abs(to - from) < 1) {
    write(to);
    pending.delete(target);
    return;
  }
  pending.set(target, to);
  const start = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / 240);
    write(from + (to - from) * (1 - Math.pow(1 - p, 3)));
    if (p < 1) anims.set(target, requestAnimationFrame(step));
    else {
      anims.delete(target);
      pending.delete(target);
    }
  };
  anims.set(target, requestAnimationFrame(step));
}

function ensureVisible(el: HTMLElement, animate: boolean) {
  const u = rem();
  const r = el.getBoundingClientRect();

  const hs = el.closest<HTMLElement>('[data-hscroll]');
  if (hs) {
    const c = hs.getBoundingClientRect();
    const m = 4 * u;
    const base = pending.get(hs) ?? hs.scrollLeft;
    const left = r.left - c.left + hs.scrollLeft;
    const right = r.right - c.left + hs.scrollLeft;
    let to = base;
    if (left < base + m) to = left - m;
    else if (right > base + c.width - m) to = right - c.width + m;
    if (to !== base) tween(hs, 'x', Math.max(0, to), animate);
  }

  const vs = el.closest<HTMLElement>('[data-vscroll]');
  if (vs) {
    const c = vs.getBoundingClientRect();
    const m = 2 * u;
    const base = pending.get(vs) ?? vs.scrollTop;
    const top = r.top - c.top + vs.scrollTop;
    const bottom = r.bottom - c.top + vs.scrollTop;
    let to = base;
    if (top < base + m) to = top - m;
    else if (bottom > base + c.height - m) to = bottom - c.height + m;
    if (to !== base) tween(vs, 'y', Math.max(0, to), animate);
    return;
  }

  if (inNav(el) || inDock(el)) return;
  const sy = window.scrollY;
  const topM = 11 * u;
  const avail = window.innerHeight - topM - 10 * u;
  const base = pending.get(window) ?? sy;
  const ref = el.closest<HTMLElement>('[data-scroll-ref]');
  const elTop = r.top + sy;
  const elBottom = r.bottom + sy;
  // Vis radens overskrift hvis hele raden får plass.
  const refTop = ref ? ref.getBoundingClientRect().top + sy : elTop;
  const useTop = elBottom - refTop <= avail ? refTop : elTop;
  let to = base;
  if (useTop < base + topM) to = useTop - topM;
  else if (elBottom > base + topM + avail) to = elBottom - topM - avail;
  if (to !== base) tween(window, 'y', Math.max(0, to), animate);
}

export function focusEl(el: HTMLElement | null | undefined, animate = true) {
  if (!el) return;
  el.focus({ preventScroll: true });
  ensureVisible(el, animate);
}

export function focusMain(selector = 'main [data-focus]') {
  const key = get(route).key;
  const mem = focusMemory.get(key);
  if (mem) {
    focusMemory.delete(key);
    const el = Array.from(document.querySelectorAll<HTMLElement>('main [data-focus]'))[mem.idx];
    if (el) {
      window.scrollTo(0, mem.y);
      focusEl(el, false);
      return;
    }
  }
  focusEl(
    document.querySelector<HTMLElement>(selector) ??
      document.querySelector<HTMLElement>('main [data-focus]') ??
      all()[0],
  );
}

// Hopper til toppmenyen (langt trykk opp).
export function focusNav() {
  const cur = document.activeElement as HTMLElement | null;
  if (cur && cur !== document.body && !inNav(cur) && !inDock(cur)) ui.lastContent = cur;
  const t =
    document.querySelector<HTMLElement>('nav .pill button.on') ?? document.querySelector<HTMLElement>('nav [data-focus]');
  focusEl(t);
}

// Hopper til Spilles nå-stripen nederst (langt trykk ned).
export function focusDock() {
  const cur = document.activeElement as HTMLElement | null;
  if (cur && cur !== document.body && !inNav(cur) && !inDock(cur)) ui.lastContent = cur;
  focusEl(document.querySelector<HTMLElement>('.dock [data-focus]'));
}

// Elementer i en horisontal rad som er klippet bort regnes ikke som mål for opp/ned.
function shown(el: HTMLElement): boolean {
  const sc = el.closest<HTMLElement>('[data-hscroll]');
  if (!sc) return true;
  const a = el.getBoundingClientRect();
  const c = sc.getBoundingClientRect();
  const w = Math.min(a.right, c.right) - Math.max(a.left, c.left);
  return w >= a.width * 0.6;
}

function pick(cur: HTMLElement, pool: HTMLElement[], dir: Dir): HTMLElement | null {
  const r = cur.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const horiz = dir === 'left' || dir === 'right';
  const scroller = cur.closest<HTMLElement>('[data-hscroll]');
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  let fb: HTMLElement | null = null;
  let fbScore = Infinity;

  for (const el of pool) {
    if (el === cur) continue;
    const b = el.getBoundingClientRect();
    const dx = b.left + b.width / 2 - cx;
    const dy = b.top + b.height / 2 - cy;

    if (horiz) {
      if (dir === 'right' ? dx <= 4 : dx >= -4) continue;
      if (scroller && !scroller.contains(el)) continue;
      const overlap = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
      const gap = dir === 'right' ? Math.max(0, b.left - r.right) : Math.max(0, r.left - b.right);
      if (overlap >= Math.min(r.height, b.height) * 0.5) {
        const s = gap + Math.abs(dy) * 0.5;
        if (s < bestScore) { bestScore = s; best = el; }
      } else if (!scroller) {
        const s = gap + Math.abs(dy) * 3;
        if (s < fbScore) { fbScore = s; fb = el; }
      }
    } else {
      if (dir === 'down' ? dy <= 4 : dy >= -4) continue;
      if (!shown(el)) continue;
      const gap = dir === 'down' ? Math.max(0, b.top - r.bottom) : Math.max(0, r.top - b.bottom);
      const s = gap + Math.abs(dx) * 2;
      if (s < bestScore) { bestScore = s; best = el; }
    }
  }
  return best ?? fb;
}

export function moveFocus(dir: Dir) {
  const items = all();
  const cur = document.activeElement as HTMLElement | null;
  if (!cur || !items.includes(cur)) {
    focusMain();
    return;
  }

  if (inDock(cur)) {
    if (dir === 'up') {
      if (ui.lastContent && ui.lastContent.isConnected && visible(ui.lastContent)) focusEl(ui.lastContent);
      else focusMain();
    }
    return;
  }

  if (inNav(cur)) {
    if (dir === 'up') return;
    if (dir === 'down') {
      if (ui.lastContent && ui.lastContent.isConnected && visible(ui.lastContent)) focusEl(ui.lastContent);
      else focusMain();
      return;
    }
    focusEl(pick(cur, items.filter(inNav), dir));
    return;
  }

  const found = pick(cur, items.filter((e) => !inNav(e) && !inDock(e)), dir);
  if (found) {
    focusEl(found);
    return;
  }

  // Helt nederst: ned går videre til Spilles nå-stripen.
  if (dir === 'down') {
    const dock = document.querySelector<HTMLElement>('.dock [data-focus]');
    if (dock && visible(dock)) {
      ui.lastContent = cur;
      focusEl(dock);
    }
    return;
  }

  // Helt øverst: opp går videre til toppmenyen.
  if (dir === 'up') {
    const navs = items.filter(inNav);
    if (!navs.length) return;
    ui.lastContent = cur;
    const cx = cur.getBoundingClientRect().left + cur.getBoundingClientRect().width / 2;
    navs.sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      return Math.abs(ra.left + ra.width / 2 - cx) - Math.abs(rb.left + rb.width / 2 - cx);
    });
    focusEl(navs[0]);
  }
}

// Kun ekte musebevegelse flytter fokus; innhold som scroller under pekeren gjør det ikke.
export function hoverFocus(e: MouseEvent) {
  if (Math.abs(e.clientX - lastX) < 3 && Math.abs(e.clientY - lastY) < 3) return;
  lastX = e.clientX;
  lastY = e.clientY;
  const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-focus]');
  if (el && el !== document.activeElement) el.focus({ preventScroll: true });
}
