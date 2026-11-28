/**
 * 合成音です。音源ファイルは使いません（Web Audio API の合成のみ）。
 *
 * ★AudioContext は、最初のポインタ操作の中で作ります。iOS Safari は、利用者の操作の
 *   ハンドラの中で作るか resume したときだけ音を許します。requestAnimationFrame の中で
 *   作っても解錠されません。そのため unlock() を pointerdown のリスナーから呼びます。
 * ★Node（Vitest）では AudioContext が存在しないため、取り込んだだけで例外にならないよう
 *   型の有無を毎回確かめます。
 */

export type BeepKind = 'tick' | 'good' | 'bad';

let ctx: AudioContext | null = null;
let muted = false;

type Ctor = new () => AudioContext;

function ctor(): Ctor | null {
  const g = globalThis as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor };
  return g.AudioContext ?? g.webkitAudioContext ?? null;
}

/** 音を鳴らすかどうかを決めます。タイトル画面の切り替えから呼びます。 */
export function setMuted(v: boolean): void {
  muted = v;
}

/**
 * 最初のポインタ操作の中から呼びます。何度呼んでも差し支えありません。
 * ミュート中でも作ります（切り替えた直後に鳴らせるようにするためです）。
 */
export function unlock(): void {
  const C = ctor();
  if (C === null) return;
  try {
    if (ctx === null) ctx = new C();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null; // 作れなくても遊べます。
  }
}

/** 1音を鳴らします。 */
function tone(from: number, to: number, startAt: number, dur: number, peak: number): void {
  if (ctx === null) return;
  const t0 = ctx.currentTime + startAt;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(from, t0);
  if (to !== from) osc.frequency.linearRampToValueAtTime(to, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/**
 * 3つの音を鳴らします。
 * - tick：残り3秒から1秒ごとの短い高音
 * - good：誤差10%以内のときの上がる2音
 * - bad ：時間切れ・誤差50%以上のときの低い1音
 */
export function playBeep(kind: BeepKind): void {
  if (muted || ctx === null) return;
  try {
    if (kind === 'tick') tone(1180, 1180, 0, 0.07, 0.1);
    else if (kind === 'good') {
      tone(660, 660, 0, 0.1, 0.13);
      tone(990, 990, 0.1, 0.18, 0.13);
    } else tone(200, 130, 0, 0.3, 0.14);
  } catch {
    // 鳴らなくても画面は止めません。
  }
}
