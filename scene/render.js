// Renders the workshop to a looping GIF. Usage: bun scene/render.js <output.gif>
import { writeFileSync } from 'node:fs';
import { createCanvas } from '@napi-rs/canvas';
import { GIFEncoder, nearestColorIndex, quantize } from 'gifenc';
import { createScene, HEIGHT, LOOP_MS, WIDTH } from './scene.js';
import { fetchWeather } from './weather.js';

const STEP_MS = 100;
const SCALE = 2;
const TRANSPARENT = 255;

export function renderGif(weather) {
  const draw = createScene(createCanvas, weather);
  const ctx = createCanvas(WIDTH, HEIGHT).getContext('2d');
  const frame = (time) => {
    draw(ctx, time);
    return new Uint32Array(ctx.getImageData(0, 0, WIDTH, HEIGHT).data.buffer.slice(0));
  };

  // One palette for the whole loop, leaving the last slot for "unchanged pixel".
  const samples = [0, 1300, 4000, 7600].map(frame);
  const pixels = new Uint32Array(samples.length * WIDTH * HEIGHT);
  samples.forEach((sample, i) => pixels.set(sample, i * sample.length));
  const palette = quantize(new Uint8Array(pixels.buffer), TRANSPARENT, { format: 'rgb565' });
  const nearest = new Map();
  const toIndex = (pixel) => {
    let index = nearest.get(pixel);
    if (index === undefined) {
      index = nearestColorIndex(palette, [pixel & 255, (pixel >> 8) & 255, (pixel >> 16) & 255]);
      nearest.set(pixel, index);
    }
    return index;
  };
  while (palette.length < 256) palette.push([0, 0, 0]);

  const gif = GIFEncoder();
  let previous = null;
  for (let time = 0; time < LOOP_MS; time += STEP_MS) {
    const indexes = Uint8Array.from(frame(time), toIndex);
    const output = new Uint8Array(WIDTH * SCALE * HEIGHT * SCALE);
    for (let i = 0; i < output.length; i++) {
      const source = Math.floor(i / (WIDTH * SCALE) / SCALE) * WIDTH + Math.floor((i % (WIDTH * SCALE)) / SCALE);
      output[i] = previous && previous[source] === indexes[source] ? TRANSPARENT : indexes[source];
    }
    gif.writeFrame(output, WIDTH * SCALE, HEIGHT * SCALE, {
      palette: previous ? undefined : palette,
      delay: STEP_MS,
      repeat: 0,
      transparent: previous !== null,
      transparentIndex: TRANSPARENT,
      dispose: 1
    });
    previous = indexes;
  }
  gif.finish();
  return gif.bytes();
}

if (import.meta.main) {
  const weather = await fetchWeather();
  console.log(weather ?? 'No current reading: drawing the window without one.');
  const bytes = renderGif(weather);
  writeFileSync(process.argv[2], bytes);
  console.log(`${process.argv[2]}: ${Math.round(bytes.length / 1024)} KB`);
}
