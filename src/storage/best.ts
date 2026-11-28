const KEY_BEST = 'tochikan.best';
const KEY_MUTED = 'tochikan.muted';

/** ★プライベートモードでは例外が出るため、必ず try/catch で囲みます。 */
function get(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function set(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // 保存できなくても遊べます。
  }
}

export function loadBest(): number | null {
  const v = get(KEY_BEST);
  if (v === null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function saveBest(score: number): void {
  const cur = loadBest();
  if (cur === null || score > cur) set(KEY_BEST, String(score));
}

export function loadMuted(): boolean {
  return get(KEY_MUTED) === '1';
}

export function saveMuted(v: boolean): void {
  set(KEY_MUTED, v ? '1' : '0');
}
