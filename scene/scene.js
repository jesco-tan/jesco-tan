// Draws the workshop. Works with any Canvas 2D implementation: pass a createCanvas(width, height).
export const WIDTH = 420;
export const HEIGHT = 188;
export const LOOP_MS = 10800; // every animation below repeats a whole number of times in this loop

const PANE = { x: 33, y: 29, w: 127, h: 85 };

// Each base-32 digit is one row of pixels. Glyphs are three pixels wide unless listed in glyphWidths.
const glyphs = {
  A:'25755', B:'65656', C:'34443', D:'65556', E:'74647', F:'74644', G:'34553',
  H:'55755', I:'72227', J:'11152', K:'55655', L:'44447', M:'hrlhh', N:'9DB99',
  O:'25552', P:'65644', Q:'25573', R:'65655', S:'34216', T:'72222', U:'55557',
  V:'55552', W:'hhlrh', X:'55255', Y:'55222', Z:'71247', '0':'75557', '1':'26227',
  '2':'61247', '3':'61216', '4':'55711', '5':'74616',
  '6':'34652', '7':'71244', '8':'25252', '9':'25316', '°':'25200', ' ':'00000'
};
const glyphWidths = { M: 5, N: 4, W: 5, ' ': 2 };

function paint(surface, x, y, w, h, color) {
  surface.fillStyle = color;
  surface.fillRect(x, y, w, h);
}
function labelWidth(value, scale) {
  return ([...value].reduce((sum, c) => sum + (glyphWidths[c] ?? 3) + 1, 0) - 1) * scale;
}
function label(value, x, y, scale, color, surface) {
  let left = x;
  for (const character of value) {
    const width = glyphWidths[character] ?? 3;
    [...glyphs[character]].forEach((row, dy) => {
      for (let dx = 0; dx < width; dx++) {
        if (parseInt(row, 32) & (1 << (width - 1 - dx))) {
          paint(surface, left + dx * scale, y + dy * scale, scale, scale, color);
        }
      }
    });
    left += (width + 1) * scale;
  }
}
// Sleeping cat, drawn at two canvas pixels per character.
const catColors = {
  D: '#754738', S: '#a75937', B: '#c9794b', H: '#de925a',
  O: '#e6a266', P: '#a8584a', L: '#f9d3a3', E: '#4a2b2c'
};
const catBody = [
  '............DDDDDDD...........',
  '..........DDHHSHHSHDD.........',
  '.........DHHHSHHSHHSHD........',
  '.........DBBBSBBSBBSBBD.......',
  '........DBBBBSBBSBBSBBBD......',
  '........DBBBBBBBBBBBBBBD......',
  '........DBBBBBBBBBDDDBBBD.....',
  '........DBBBBBBBBDBBBDBBD.....',
  '........DBBBBBBBDBBBBBBBD.....',
  '........DBBBBBBBDBBBBBBBD.....'
];
const catFront = [
  '.O.....O......................',
  '.OO...OO......................',
  '.OPO.OPO......................',
  'OOPOOOPOO.................OOO.',
  'OOOOSOOOO................OO.OO',
  'OOOOSOOOO................L..OO',
  'OEEOOOEEO...................OO',
  'OOOLPLOOO...................OO',
  '.OOLLLOO...................OO.',
  '..OOOOO.................OOOOO.',
  '.LLLOLLLOODDDDDDBBBBBBBBOOO...'
];
function sprite(rows, x, y, surface) {
  rows.forEach((row, dy) => [...row].forEach((key, dx) => {
    if (key !== '.') paint(surface, x + dx * 2, y + dy * 2, 2, 2, catColors[key]);
  }));
}

const skies = {
  night: { clear: ['#141d3a', '#3c5276'], cloudy: ['#202d4c', '#536c83'] },
  day: { clear: ['#5b9cc6', '#b8d8df'], cloudy: ['#77899a', '#aebbc0'] }
};
const cloudShape = [[6, 0, 10, 2], [3, 2, 18, 2], [0, 4, 26, 3]];

// weather is null, or { temperature, condition, day, stamp }
function drawWindow(surface, weather, time) {
  const condition = weather?.condition ?? null;
  const day = weather?.day ?? false;
  const wet = condition === 'RAIN' || condition === 'STORM';
  const clear = condition === 'SUNNY' || condition === 'CLEAR';
  const progress = time / LOOP_MS;
  const rect = (x, y, w, h, color) => paint(surface, x, y, w, h, color);

  const flash = condition === 'STORM' && [4000, 4100, 4400].includes(time % LOOP_MS);
  const colors = skies[day ? 'day' : 'night'][clear ? 'clear' : 'cloudy'];
  const sky = surface.createLinearGradient(0, PANE.y, 0, PANE.y + PANE.h);
  sky.addColorStop(0, flash ? '#8d9cb4' : colors[0]);
  sky.addColorStop(1, flash ? '#a5b3c0' : colors[1]);
  rect(PANE.x, PANE.y, PANE.w, PANE.h, sky);

  if (clear && day) {
    rect(143, 37, 10, 14, '#ffd772');
    rect(141, 39, 14, 10, '#ffd772');
    rect(144, 39, 8, 10, '#ffe9a8');
  } else if (clear) {
    for (const [x, y, w, h] of [[146,36,5,2],[144,38,5,2],[143,40,4,6],[144,46,5,2],[146,48,8,2],[152,46,3,2]]) {
      rect(x, y, w, h, '#f0e6c8');
    }
    for (const [x, y] of [[40, 62], [63, 60], [88, 64], [112, 61], [134, 57], [138, 33], [156, 55]]) {
      rect(x, y, 1, 1, '#e9e4cf');
    }
  }

  // Clouds repeat every 60 px, so a drift of 60 or 120 px closes the loop.
  if (condition && !clear) {
    const drift = Math.floor(progress * (condition === 'WINDY' ? 120 : 60)) % 60;
    const shades = day ? ['#c9d2d5', '#dfe5e5'] : ['#40546c', '#4d627a'];
    for (let tile = -1; tile < 3; tile++) {
      cloudShape.forEach(([dx, dy, w, h]) => {
        rect(PANE.x + tile * 60 + drift + dx, 58 + dy, w, h, shades[0]);
        rect(PANE.x + tile * 60 + 34 + drift + dx, 36 + dy, w, h, shades[1]);
      });
    }
  }
  if (condition === 'WINDY') {
    for (const [offset, y] of [[0, 70], [70, 78], [35, 88]]) {
      const x = PANE.x - 20 + (offset + Math.floor(progress * 4 * 150)) % 150;
      rect(x, y, 16, 1, day ? '#eef3f3' : '#a9bccb');
    }
  }

  // Skyline and bay.
  rect(PANE.x, 103, PANE.w, 11, day ? '#5b919c' : '#3d6675');
  const towers = [[36,76,17,29],[56,67,20,39],[89,79,12,25],[133,82,13,23],[149,69,11,35]];
  towers.forEach(([x, y, w, h], i) => {
    rect(x, y, w, h, day ? '#48637a' : '#253950');
    for (let dx = 3; dx < w - 1; dx += 5) {
      for (let dy = 5; dy < h - 1; dy += 6) {
        if ((dx + dy + i) % 4) rect(x + dx, y + dy, 2, 2, day ? '#86a3b2' : '#a8a27c');
      }
    }
  });
  for (const x of [102, 111, 120]) {
    rect(x, 74, 6, 30, day ? '#a3b1ba' : '#708395');
    rect(x + 4, 76, 2, 28, day ? '#71879a' : '#43586f');
    rect(x + 1, 81, 2, 15, day ? '#cfd6d6' : '#b1a688');
  }
  rect(98, 71, 33, 4, day ? '#d5d8d0' : '#a3a69b');
  rect(103, 69, 25, 2, day ? '#d5d8d0' : '#a3a69b');

  if (condition === 'HAZY') {
    rect(PANE.x, PANE.y, PANE.w, PANE.h, day ? '#cdbf9f8c' : '#7d77668c');
  }
  if (wet) {
    const heavy = condition === 'STORM';
    for (let drop = 0; drop < (heavy ? 54 : 27); drop++) {
      const x = PANE.x + 2 + (drop * 41) % 122;
      const y = PANE.y + 2 + (drop * 17 + Math.floor(progress * (heavy ? 324 : 162))) % 81;
      rect(x, y, 1, 3, day ? '#f2f8fb80' : '#b3d7ef5c');
      if (y < 111) rect(x - 1, y + 3, 1, 2, day ? '#f2f8fb60' : '#b3d7ef40');
    }
  }

  if (!weather) {
    rect(34, 33, labelWidth('SINGAPORE', 2) + 12, 20, '#1b2a4a');
    label('SINGAPORE', 40, 38, 2, '#f5ecdb', surface);
    return;
  }
  const heading = `SINGAPORE ${weather.stamp}`;
  const reading = `${weather.temperature}°C${condition ? ` ${condition}` : ''}`;
  const width = Math.max(labelWidth(heading, 1), labelWidth(reading, 2));
  rect(34, 33, width + 10, 24, '#1b2a4a');
  label(heading, 39, 36, 1, '#f5ecdb', surface);
  label(reading, 39, 44, 2, '#f2c14e', surface);
}

function drawRoom(base) {
  const rect = (x, y, w, h, color) => paint(base, x, y, w, h, color);
  const shape = (points, color) => {
    base.fillStyle = color;
    base.beginPath();
    points.forEach(([x, y], index) => index ? base.lineTo(x, y) : base.moveTo(x, y));
    base.closePath();
    base.fill();
  };
  const wall = base.createLinearGradient(0, 0, 440, 137);
  wall.addColorStop(0, '#34486f');
  wall.addColorStop(0.55, '#1b2a4a');
  wall.addColorStop(1, '#201d25');
  rect(0, 0, 440, 155, wall);
  rect(0, 0, 440, 3, '#ff8c2b');
  rect(0, 150, 440, 5, '#101a29');
  rect(0, 155, 440, 69, '#342c38');
  for (let row = 0; row < 9; row++) {
    const y = 158 + row * 8;
    rect(0, y, 440, 1, '#4a3941');
    for (let x = row % 2 ? 12 : 45; x < 440; x += 69) {
      rect(x, y, 1, 7, '#292631');
      rect(x + 6, y + 4, 21, 1, '#3d323b');
    }
  }

  // Window frame. The view behind it is drawn by drawWindow.
  rect(23, 19, 147, 106, '#142030');
  rect(26, 22, 141, 99, '#667985');
  rect(30, 26, 133, 91, '#152635');
  base.clearRect(PANE.x, PANE.y, PANE.w, PANE.h);
  rect(25, 117, 145, 4, '#94a1a5');
  rect(22, 121, 151, 5, '#425769');

  // Open notebook with a force-versus-displacement sketch.
  rect(192, 19, 80, 47, '#152332');
  rect(195, 21, 74, 41, '#3e6973');
  rect(198, 24, 68, 35, '#30505d');
  for (let x = 201; x < 266; x += 7) rect(x, 26, 1, 31, '#395e69');
  for (let y = 28; y < 57; y += 7) rect(200, y, 63, 1, '#395e69');
  label('KINETIC 104', 201, 29, 1, '#c5e1d7', base);
  rect(202, 41, 1, 14, '#86aaa9');
  rect(202, 54, 58, 1, '#86aaa9');
  shape([[204,51],[215,49],[229,45],[240,44],[248,40],[259,39],[259,41],[249,42],[240,46],[229,47],[215,51],[204,53]], '#e1bf7d');

  // Shelves, language spines and parts bins.
  rect(298, 55, 115, 7, '#4e393b');
  rect(298, 55, 115, 2, '#b28166');
  rect(303, 62, 4, 6, '#26242e');
  rect(400, 62, 4, 6, '#26242e');
  const books = [
    ['PY',301,30,21,25,'#377a90'], ['JS',324,24,20,31,'#8a431c'],
    ['TS',346,32,20,23,'#7b4954'], ['NB',368,28,20,27,'#6b5b7b']
  ];
  books.forEach(([name,x,y,w,h,color]) => {
    rect(x,y,w,h,color);
    rect(x,y,2,h,'#c3a58b');
    rect(x + 3,y + 4,w - 5,1,'#e1cda9');
    label(name,x + 3,y + 8,2,'#f5ecdb', base);
  });
  rect(391, 45, 13, 10, '#465267');
  rect(393, 46, 9, 2, '#8795a1');
  rect(400, 41, 2, 4, '#a4adad');

  rect(319, 77, 86, 54, '#16232e');
  rect(322, 80, 81, 48, '#455260');
  rect(326, 84, 73, 40, '#384652');
  for (let x = 330; x < 397; x += 5) {
    for (let y = 87; y < 124; y += 5) rect(x,y,1,1,'#748389');
  }
  rect(334, 96, 22, 3, '#92a8a6');
  rect(351, 92, 5, 7, '#92a8a6');
  rect(336, 99, 3, 14, '#66878a');
  rect(369, 93, 3, 15, '#c89b70');
  rect(366, 107, 9, 5, '#a67b65');
  rect(383, 93, 7, 8, '#96a7a6');
  rect(385, 101, 3, 14, '#96a7a6');

  // Bench, drawer, cable and lamp.
  rect(58, 140, 351, 8, '#b17c60');
  rect(58, 145, 351, 5, '#775346');
  rect(65, 150, 9, 31, '#654c48');
  rect(70, 150, 4, 31, '#45373c');
  rect(370, 150, 30, 29, '#624945');
  rect(375, 154, 21, 9, '#806151');
  rect(375, 166, 21, 9, '#806151');
  rect(381, 157, 9, 2, '#c69372');
  rect(381, 169, 9, 2, '#c69372');
  rect(391, 177, 9, 4, '#443640');
  rect(295, 135, 31, 5, '#383045');
  rect(307, 101, 4, 35, '#9c796d');
  rect(298, 98, 13, 4, '#9c796d');
  shape([[295,89],[306,89],[312,99],[286,99]], '#c38b60');
  rect(287, 99, 24, 2, '#f7cf89');
  const light = base.createLinearGradient(0, 101, 0, 151);
  light.addColorStop(0, '#f5bb6b45');
  light.addColorStop(1, '#f5bb6b00');
  shape([[290,101],[307,101],[351,150],[260,150]], light);

  // Terminal and work-in-progress hardware on the desk.
  rect(137, 69, 151, 63, '#101c2c');
  rect(141, 73, 143, 54, '#8b7c62');
  rect(145, 77, 135, 46, '#1b2a4a');
  rect(204, 130, 10, 6, '#587186');
  rect(191, 136, 37, 4, '#1d2938');
  rect(164, 138, 21, 3, '#2e3947');
  rect(169, 137, 12, 1, '#87a8ae');
  rect(368, 127, 27, 12, '#4f7770');
  rect(375, 129, 10, 6, '#243d4a');
  for (let x = 369; x < 394; x += 4) {
    rect(x,127,1,3,'#d3b47f');
    rect(x,136,1,3,'#d3b47f');
  }
  rect(392, 130, 2, 2, '#ea9f75');
  rect(105, 132, 13, 8, '#c0a18a');
  rect(115, 132, 6, 5, '#aa8876');
  rect(116, 133, 3, 2, '#334454');
  rect(104, 130, 13, 2, '#e1c7a7');
}

function drawDesk(ctx, time) {
  const rect = (x, y, w, h, color) => paint(ctx, x, y, w, h, color);
  const projects = [
    ['URBAN ANALYTICS', 'SPATIAL STATS'],
    ['DEMAND FORECAST', 'INVENTORY POLICY'],
    ['MAINTENANCE 3D', 'POLICY REPLAY']
  ];
  const [project, detail] = projects[Math.floor(time / 3600) % projects.length];
  label('FEATURED PROJECTS', 150, 81, 1, '#ff8c2b', ctx);
  rect(150,89,125,1,'#8b7c62');
  label(project, 150, 94, 2, '#f5ecdb', ctx);
  label(detail, 150, 108, 2, '#f2c14e', ctx);
  if (Math.floor(time / 600) % 2 === 0) rect(268, 81, 7, 2, '#ff8c2b');
  rect(278,128,3,1,'#ff8c2b');

  const breath = Math.floor(time / 900) % 2;
  rect(290,138,60,3,'#5e4037');
  sprite(catBody, 290, 117 - breath, ctx);
  sprite(catFront, 290, 116, ctx);
}

export function createScene(createCanvas, weather) {
  const room = createCanvas(WIDTH, HEIGHT);
  drawRoom(room.getContext('2d'));
  return (ctx, time) => {
    drawWindow(ctx, weather, time);
    ctx.drawImage(room, 0, 0);
    drawDesk(ctx, time);
  };
}
