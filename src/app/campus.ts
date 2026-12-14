// Render at a fixed pixel grid so the small scene stays crisp at any display density.
export function drawCampus(canvas: HTMLCanvasElement, day: boolean) {
  const ctx = canvas.getContext('2d')!;
  const { width, height } = canvas;
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  let seed = 7;
  function random(n: number) {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed * n) / 2147483647);
  }
  const sky = ctx.createLinearGradient(0, 0, 0, 46);
  sky.addColorStop(0, day ? '#79bdff' : '#101944');
  sky.addColorStop(0.64, day ? '#bcdeff' : '#505bb4');
  sky.addColorStop(1, day ? '#ffefd5' : '#e6a3ab');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  if (!day) {
    for (let i = 0; i < 55; i++) rect(random(width), random(36), 1, 1, '#dfe6ff99');
    for (const [x, y] of [
      [49, 11],
      [102, 21],
      [75, 6],
    ]) {
      rect(x - 1, y, 3, 1, '#dceaff');
      rect(x, y - 1, 1, 3, '#dceaff');
    }
  }
  // A crescent by night, a full sun by day.
  for (let y = -6; y <= 6; y++) {
    for (let x = -6; x <= 6; x++) {
      if (x * x + y * y <= 36 && (day || (x - 3) ** 2 + (y + 2) ** 2 > 29)) {
        rect(91 + x, 12 + y, 1, 1, day ? '#fff6bb' : '#fff7da');
      }
    }
  }
  for (const [x, y, w] of [
    [6, 8, 24],
    [52, 18, 15],
    [78, 24, 22],
    [110, 9, 27],
  ]) {
    const color = day ? '#ffffffc4' : '#a9b3fa42';
    rect(x, y, w, 1, color);
    rect(x + 4, y - 2, w - 8, 2, color);
    rect(x + 8, y - 3, 5, 1, color);
  }

  const frame = day ? '#405574' : '#1b2446';
  const glass = day ? '#87b1d9' : '#394c85';
  const edge = day ? '#f7faf7' : '#8391c0';
  function windows(x: number, y: number, cols: number, rows: number) {
    rect(x - 1, y - 2, cols * 5 + 1, rows * 6 + 2, frame);
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const lit = !day && random(6) === 0;
        rect(x + i * 5, y + j * 6, 4, 4, lit ? '#ffdb95' : glass);
        rect(x + i * 5, y + j * 6, 4, 1, lit ? '#fff4ca' : edge);
      }
  }
  // The engineering buildings and glass walkway.
  windows(110, 22, 8, 5);
  windows(39, 33, 15, 1);
  rect(36, 30, 75, 1, edge);
  for (const x of [55, 100]) rect(x, 39, 2, 12, frame);
  windows(1, 17, 9, 6);
  rect(0, 14, 48, 2, edge);
  rect(33, 16, 2, 33, edge);
  for (let i = 0; i < 32; i++) {
    rect(3 + i, 16 + i, 2, 1, edge);
    rect(32 - i, 16 + i, 2, 1, edge);
  }
  rect(35, 16, 14, 13, frame);
  // E7 signage.
  for (const [y, row] of [
    '111101111',
    '100000001',
    '111000010',
    '100000100',
    '111100100',
  ].entries()) {
    [...row].forEach((v, x) => {
      if (v === '1') rect(38 + x, 20 + y, 1, 1, '#fff2bb');
    });
  }
  const tree = day ? '#2f7062' : '#151c3b';
  for (const [x, y] of [
    [-1, 22],
    [14, 33],
    [50, 36],
    [90, 37],
    [119, 28],
    [133, 20],
    [144, 31],
  ]) {
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 8; j++) {
        const w = Math.floor(j * 0.7) + i;
        rect(x - w, y + i * 5 + j, w * 2 + 1, 1, tree);
      }
    }
    rect(x - 1, y + 17, 3, 33 - y, tree);
  }
  rect(0, 48, width, 16, tree);
  rect(0, 50, width, 14, day ? '#79b67a' : '#354478');
  rect(0, 54, width, 6, day ? '#dbccab' : '#7078a5');
  for (let i = 0; i < 115; i++) {
    const x = random(width),
      y = random(2) ? 48 + random(5) : 60 + random(4);
    rect(x, y, random(4) + 1, 1, random(6) ? tree : '#ffda72');
  }
  // Banner pole and fabric. The original Waterloo shield is overlaid at full resolution.
  rect(114, 9, 2, 43, '#10172b');
  rect(114, 10, 1, 41, '#66738d');
  rect(113, 10, 21, 1, '#0d1222');
  rect(117, 11, 15, 23, '#101421');
  rect(117, 32, 15, 2, '#ffda48');
  rect(112, 51, 6, 1, '#131934');
  const backdrop = ctx.getImageData(0, 0, width, height);

  // Canada goose. The feet alternate with a one-pixel body bob.
  function goose(x: number, facing: number, step: number, blink: boolean) {
    ctx.putImageData(backdrop, 0, 0);
    ctx.save();
    ctx.translate(x, 58);
    ctx.scale(facing, 1);
    const black = '#141624',
      white = '#fff9e8',
      feather = '#94816f';
    rect(-14, 0, 26, 1, '#15183370');
    for (const side of [-1, 1]) {
      const foot = side * [3, 5, 3, 2][step % 4];
      const rise = step < 16 && step % 4 === (side === 1 ? 0 : 2) ? 1 : 0;
      rect(foot, -6, 2, 6 - rise, black);
      rect(foot, -1 - rise, 4, 1, black);
    }
    ctx.translate(0, -(step % 2));
    rect(-14, -14, 6, 3, black);
    rect(-12, -13, 23, 7, black);
    rect(-9, -14, 19, 10, black);
    rect(-8, -13, 17, 8, white);
    rect(-11, -12, 21, 5, white);
    rect(-9, -7, 16, 2, '#d2c9be');
    rect(-8, -15, 13, 7, black);
    rect(-11, -13, 14, 5, black);
    rect(-8, -14, 12, 5, feather);
    rect(-11, -12, 13, 3, feather);
    rect(-9, -12, 8, 1, '#c7b19a');
    rect(-10, -10, 6, 1, '#65584e');
    rect(5, -25, 6, 14, black);
    rect(4, -16, 6, 3, black);
    rect(6, -28, 8, 7, black);
    rect(8, -29, 5, 1, black);
    rect(14, -26, 3, 3, black);
    rect(17, -25, 1, 2, black);
    rect(7, -24, 3, 3, white);
    rect(10, -24, 2, 2, white);
    if (!blink) rect(11, -27, 1, 1, white);
    ctx.restore();
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const start = performance.now();
  const render = () => {
    const tick = reduced.matches ? 0 : Math.floor((performance.now() - start) / 130);
    const phase = tick % 64;
    const direction = phase < 32 ? 1 : -1;
    const step = Math.min(16, phase % 32);
    goose(72 + direction * (step - 8), direction, step, tick % 29 === 22);
  };
  render();
  const timer = reduced.matches ? undefined : window.setInterval(render, 130);
  return () => window.clearInterval(timer);
}
