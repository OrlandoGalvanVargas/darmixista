import type { Lang } from '../i18n/ui';

const LITE_KEY = 'darmixista:lite';
const FORCE_KEY = 'darmixista:3d';
const LITE_TTL = 14 * 24 * 3600 * 1000;

export const litePath = (lang: Lang) => (lang === 'es' ? '/lite/' : '/en/lite/');
export const deskPath = (lang: Lang) => (lang === 'es' ? '/' : '/en/');

export function forced3d(): boolean {
  try {
    const url = new URL(location.href);
    if (url.searchParams.has('3d')) {
      sessionStorage.setItem(FORCE_KEY, '1');
      localStorage.removeItem(LITE_KEY);
      url.searchParams.delete('3d');
      history.replaceState(history.state, '', url.pathname + url.search + url.hash);
      return true;
    }
    return sessionStorage.getItem(FORCE_KEY) === '1';
  } catch {
    return false;
  }
}

export function rememberedLite(): boolean {
  try {
    const t = Number(localStorage.getItem(LITE_KEY) ?? '0');
    return t > 0 && Date.now() - t < LITE_TTL;
  } catch {
    return false;
  }
}

export function goLite(lang: Lang, hash: string, remember: boolean): void {
  try {
    if (remember) localStorage.setItem(LITE_KEY, String(Date.now()));
    sessionStorage.removeItem(FORCE_KEY);
  } catch {}
  location.replace(litePath(lang) + (hash ? `#${hash}` : ''));
}
