import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';

// 音は耳で確かめられないため、偽の AudioContext を置いて、
// 「いつ作るか」「何音鳴らすか」「ミュート中は鳴らさないか」を機械で確かめます。

class FakeParam {
  value = 0;
  setValueAtTime(): this {
    return this;
  }
  linearRampToValueAtTime(): this {
    return this;
  }
  exponentialRampToValueAtTime(): this {
    return this;
  }
}

class FakeOsc {
  type = '';
  frequency = new FakeParam();
  started = false;
  connect(): void {}
  start(): void {
    this.started = true;
  }
  stop(): void {}
}

class FakeGain {
  gain = new FakeParam();
  connect(): void {}
}

const made: FakeCtx[] = [];

class FakeCtx {
  state = 'running';
  currentTime = 0;
  destination = {};
  oscs: FakeOsc[] = [];
  constructor() {
    made.push(this);
  }
  createOscillator(): FakeOsc {
    const o = new FakeOsc();
    this.oscs.push(o);
    return o;
  }
  createGain(): FakeGain {
    return new FakeGain();
  }
  resume(): Promise<void> {
    return Promise.resolve();
  }
}

type Synth = typeof import('../src/audio/synth');
let synth: Synth;

describe('合成音（設計仕様書 8.1）', () => {
  beforeAll(async () => {
    (globalThis as unknown as { AudioContext: unknown }).AudioContext = FakeCtx;
    synth = await import('../src/audio/synth');
  });

  beforeEach(() => {
    synth.setMuted(false);
    for (const c of made) c.oscs.length = 0;
  });

  it('解錠するまでは音を作りません（自動再生の制限に触れないためです）', () => {
    // ★この検査は、まだ unlock() を呼んでいない最初の1回だけ意味を持ちます。
    expect(made.length).toBe(0);
    synth.playBeep('tick');
    expect(made.length).toBe(0);
  });

  it('解錠は AudioContext を1つだけ作ります（何度呼んでも増えません）', () => {
    synth.unlock();
    synth.unlock();
    synth.unlock();
    expect(made.length).toBe(1);
  });

  it('tick は1音、good は2音、bad は1音です', () => {
    const c = made[0]!;
    synth.playBeep('tick');
    expect(c.oscs.length).toBe(1);
    c.oscs.length = 0;
    synth.playBeep('good');
    expect(c.oscs.length).toBe(2);
    c.oscs.length = 0;
    synth.playBeep('bad');
    expect(c.oscs.length).toBe(1);
  });

  it('作った音は必ず鳴らし始めます', () => {
    const c = made[0]!;
    synth.playBeep('good');
    expect(c.oscs.every((o) => o.started)).toBe(true);
  });

  it('ミュート中は1音も作りません', () => {
    const c = made[0]!;
    synth.setMuted(true);
    synth.playBeep('tick');
    synth.playBeep('good');
    synth.playBeep('bad');
    expect(c.oscs.length).toBe(0);
  });
});

describe('AudioContext が無い環境（設計仕様書 8.1）', () => {
  it('解錠しても例外になりません', async () => {
    const g = globalThis as unknown as { AudioContext?: unknown };
    const keep = g.AudioContext;
    delete g.AudioContext;
    // 取り込み直して、AudioContext が無い状態で解錠します。
    vi.resetModules();
    const fresh: Synth = await import('../src/audio/synth');
    expect(() => {
      fresh.unlock();
      fresh.playBeep('tick');
    }).not.toThrow();
    g.AudioContext = keep;
  });
});
