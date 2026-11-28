import { attachPointer } from './input/pointer';
import { startLoop } from './game/loop';
import { W, H } from './render/draw';

const canvas = document.getElementById('c');
if (canvas instanceof HTMLCanvasElement) {
  const pointer = attachPointer(canvas, W, H);
  startLoop(canvas, pointer, new Date());
}
