import type { PointerState } from '../input/pointer';
import { loadLandData } from '../data/load';
import { W, H, C, hit } from '../render/draw';
import { drawTitle } from '../render/title';
import { drawCard, trackToSlider } from '../render/card';
import { drawJudge, drawResult } from '../render/result';
import { shareText } from '../share/text';
import { loadBest, saveBest, loadMuted, saveMuted } from '../storage/best';
import { playBeep, setMuted, unlock } from '../audio/synth';
import {
  createState,
  answerCurrent,
  nextQuestion,
  sliderToPrice,
  totalScore,
  LIMIT_MS,
  type GameState,
} from './state';

/** 日付を「2026年11月16日」の形にします。 */
function dateLabelOf(d: Date): string {
  const jst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
  return `${jst.getUTCFullYear()}年${jst.getUTCMonth() + 1}月${jst.getUTCDate()}日`;
}

/**
 * ループです。ここだけが可変状態を持ちます。
 * ★canvas の寸法を変えると内容が消えるため、変えたフレームで必ず描き直します。
 */
export function startLoop(canvas: HTMLCanvasElement, pointer: PointerState, now: Date): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const data = loadLandData();
  const dateLabel = dateLabelOf(now);
  let state: GameState = createState(now);
  let best = loadBest();
  let muted = loadMuted();
  setMuted(muted);
  let copied = false;
  let savedThisRound = false;
  let dragging = false;
  /** 最後に秒読みを鳴らした残り秒数です。1秒に1回だけ鳴らすために持ちます。 */
  let lastTick = 0;
  let cssW = 0;
  let cssH = 0;

  const fit = (): void => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    const w = Math.round(W * s);
    const h = Math.round(H * s);
    if (w === cssW && h === cssH) return;
    cssW = w;
    cssH = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
  };

  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  // ★音の解錠は、ポインタ操作のハンドラの中で行います（rAF の中では解錠されません）。
  canvas.addEventListener('pointerdown', unlock);

  /** 1問の判定で鳴らす音です。中間の点では鳴らしません。 */
  const judgeSound = (s: GameState): void => {
    const a = s.answers[s.index];
    if (!a) return;
    if (a.score >= 100) playBeep('good');
    else if (a.score === 0) playBeep('bad');
  };

  const frame = (t: number): void => {
    fit();
    const took = pointer.pressed;
    pointer.pressed = false;

    if (state.phase === 'title') {
      const v = drawTitle(ctx, dateLabel, data, best, muted);
      if (took && hit(v.start, pointer.x, pointer.y)) {
        state = { ...state, phase: 'quiz', startedAt: 0 };
        lastTick = 0;
        copied = false;
        savedThisRound = false;
      } else if (took && hit(v.mute, pointer.x, pointer.y)) {
        muted = !muted;
        saveMuted(muted);
        setMuted(muted);
        playBeep('tick');
      }
    } else if (state.phase === 'quiz') {
      if (state.startedAt === 0) state = { ...state, startedAt: t };
      const q = state.questions[state.index];
      if (!q) return;
      const remain = LIMIT_MS - (t - state.startedAt);
      const v = drawCard(ctx, q, state.index, state.questions.length, remain, state.slider);

      if (remain <= 0) {
        state = answerCurrent(state, null);
        judgeSound(state);
        dragging = false;
      } else {
        // ★秒読みは1秒に1回だけ鳴らします（毎フレーム鳴らさないため、鳴らした秒を覚えます）。
        const sec = Math.ceil(remain / 1000);
        if (sec <= 3 && sec >= 1 && sec !== lastTick) {
          lastTick = sec;
          playBeep('tick');
        }
        // ★押した時点で帯の上なら「つかんだ」ことにし、離すまで横位置を追います。
        // 指が帯の外へ出ても止まらないようにするためです（帯は縦72pxで、スマホでは約36pxです）。
        // ★押すたびに判定し直します。帯の外を押したときは、必ずつかみを解きます。
        //   解かないと、確定ボタンを押したときにも横位置が動いてしまいます。
        if (took) {
          dragging = pointer.y >= v.track.y - 24 && pointer.y <= v.track.y + v.track.h + 24;
        }
        if (!pointer.down) dragging = false;
        if (dragging) {
          state = { ...state, slider: trackToSlider(pointer.x) };
        }
        if (took && hit(v.confirm, pointer.x, pointer.y)) {
          state = answerCurrent(state, sliderToPrice(state.slider));
          judgeSound(state);
          dragging = false;
        }
      }
    } else if (state.phase === 'judge') {
      const q = state.questions[state.index];
      const a = state.answers[state.index];
      if (!q || !a) return;
      const souba = data.souba[`${q.cityCode}/${q.region}`];
      const isLast = state.index === state.questions.length - 1;
      const v = drawJudge(ctx, q, a.answer, a.score, souba, isLast);
      if (took && hit(v.next, pointer.x, pointer.y)) {
        state = nextQuestion(state);
        lastTick = 0;
      }
    } else {
      if (!savedThisRound) {
        const total = totalScore(state);
        saveBest(total);
        best = loadBest();
        savedThisRound = true;
      }
      const v = drawResult(ctx, state, best, copied);
      if (took && hit(v.copy, pointer.x, pointer.y)) {
        // ★約束（Promise）の失敗は try/catch では捕まらないため、.catch も付けます。
        //   クリップボードを許していない環境や file:// では失敗します。
        try {
          navigator.clipboard
            .writeText(shareText(state, dateLabel))
            .then(() => {
              copied = true;
            })
            .catch(() => {
              // コピーできなくても画面は止めません。
            });
        } catch {
          // navigator.clipboard そのものが無い環境でも止めません。
        }
      } else if (took && hit(v.again, pointer.x, pointer.y)) {
        state = createState(now);
        copied = false;
      }
    }

    requestAnimationFrame(frame);
  };

  ctx.fillStyle = C.bg;
  requestAnimationFrame(frame);
}
