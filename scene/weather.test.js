import { expect, test } from 'bun:test';
import { createCanvas } from '@napi-rs/canvas';
import { createScene, HEIGHT, LOOP_MS, WIDTH } from './scene.js';
import { toCondition, toWeather } from './weather.js';

const now = new Date('2027-01-01T13:10:00Z');
const temperature = (timestamp) => ({
  stations: [
    { id: 'FAR', name: 'Far', location: { latitude: 1.44, longitude: 103.78 } },
    { id: 'NEAR', name: 'Near', location: { latitude: 1.28, longitude: 103.86 } },
    { id: 'SILENT', name: 'Silent', location: { latitude: 1.287, longitude: 103.855 } }
  ],
  readings: [{ timestamp, data: [{ stationId: 'FAR', value: 30 }, { stationId: 'NEAR', value: 25.6 }] }]
});
const forecast = (text) => ({
  items: [{
    valid_period: { start: '2027-01-01T20:30:00+08:00', end: '2027-01-01T22:30:00+08:00' },
    forecasts: [{ area: 'Bedok', forecast: 'Cloudy' }, { area: 'City', forecast: text }]
  }]
});

test('maps NEA forecast wording', () => {
  const expected = {
    'Heavy Thundery Showers with Gusty Winds': 'STORM', 'Light Rain': 'RAIN', 'Passing Showers': 'RAIN',
    'Slightly Hazy': 'HAZY', Windy: 'WINDY', 'Partly Cloudy (Day)': 'CLOUDY', Overcast: 'CLOUDY',
    'Fair (Day)': 'SUNNY', 'Fair & Warm': 'SUNNY', 'Something new': null
  };
  for (const [text, condition] of Object.entries(expected)) expect(toCondition(text, true)).toBe(condition);
  expect(toCondition('Fair (Night)', false)).toBe('CLEAR');
});

test('uses the nearest station that reported', () => {
  expect(toWeather(temperature('2027-01-01T21:06:00+08:00'), forecast('Light Rain'), now)).toMatchObject({
    temperature: 26, condition: 'RAIN', day: false, stamp: '1 JAN 9 PM', station: 'Near'
  });
});

test('drops stale or missing data', () => {
  expect(toWeather(temperature('2027-01-01T15:00:00+08:00'), forecast('Windy'), now)).toBeNull();
  expect(toWeather(null, null, now)).toBeNull();
  expect(toWeather(temperature('2027-01-01T21:06:00+08:00'), null, now).condition).toBeNull();
});

test('every reading draws and loops cleanly', () => {
  const ctx = createCanvas(WIDTH, HEIGHT).getContext('2d');
  const at = (draw, time) => (draw(ctx, time), Buffer.from(ctx.getImageData(0, 0, WIDTH, HEIGHT).data.buffer));
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const conditions = ['STORM', 'RAIN', 'HAZY', 'WINDY', 'CLOUDY', 'SUNNY', 'CLEAR', null];
  for (let i = 0; i < 24; i++) {
    const weather = {
      temperature: 18 + i, condition: conditions[i % 8], day: i % 3 > 0, stamp: `${i + 5} ${months[i % 12]} ${i % 12 + 1} PM`
    };
    const draw = createScene(createCanvas, weather);
    expect(at(draw, 0).equals(at(draw, LOOP_MS))).toBe(true);
  }
  expect(() => at(createScene(createCanvas, null), 0)).not.toThrow();
});
