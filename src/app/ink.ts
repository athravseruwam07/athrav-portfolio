type Letter = { el: SVGPathElement; bounds: DOMRect; lift: number; tilt: number };

function sampleLetter(ctx: CanvasRenderingContext2D, { el, bounds }: Letter) {
  const shape = new Path2D(el.getAttribute('d')!);
  const dots = [];
  ctx.save();
  ctx.resetTransform();
  // Sample the actual outlines once. Keep each grain in place between frames.
  for (let y = bounds.y; y < bounds.y + bounds.height; y += 4.4) {
    for (let x = bounds.x; x < bounds.x + bounds.width; x += 4.4) {
      const px = x + Math.random() * 4.4,
        py = y + Math.random() * 4.4;
      if (!ctx.isPointInPath(shape, px, py, 'evenodd')) continue;
      const angle = Math.random() * Math.PI * 2;
      const spread = 2 + Math.random() ** 5 * 34;
      dots.push({
        x: px,
        y: py,
        dx: Math.cos(angle) * spread,
        dy: Math.sin(angle) * spread,
        size: 1.95 + Math.random() * 2.15,
      });
    }
  }
  ctx.restore();
  return dots;
}

export function attachInk(svg: SVGSVGElement, letters: Letter[], signal: AbortSignal) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const box = svg.viewBox.baseVal;
  const samples = new Map<Letter, ReturnType<typeof sampleLetter>>();
  canvas.className = 'ink';
  canvas.setAttribute('aria-hidden', 'true');
  svg.after(canvas);

  const clear = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    letters.forEach(({ el }) => el.style.removeProperty('opacity'));
  };
  const draw = () => {
    const style = getComputedStyle(svg);
    const ink = style.getPropertyValue('--ink');
    const fg = style.color;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(canvas.width / (box.width * 1.06), canvas.height / (box.height * 1.5));
    ctx.translate(box.width * 0.03 - box.x, box.height * 0.25 - box.y);
    for (const letter of letters) {
      const { el, bounds, lift, tilt } = letter;
      const amount = Math.min(1, (lift / 12) ** 2);
      if (amount < 0.003) {
        el.style.removeProperty('opacity');
        continue;
      }
      el.style.opacity = String(1 - amount * 0.85);
      const cx = bounds.x + bounds.width / 2,
        cy = bounds.y + bounds.height * 0.65;
      ctx.save();
      ctx.translate(cx, cy - lift);
      ctx.rotate((tilt * Math.PI) / 180);
      ctx.translate(-cx, -cy);
      ctx.fillStyle = el.hasAttribute('fill') ? ink : fg;
      ctx.globalAlpha = Math.sqrt(amount);
      let dots = samples.get(letter);
      if (!dots) {
        dots = sampleLetter(ctx, letter);
        samples.set(letter, dots);
      }
      for (const { x, y, dx, dy, size } of dots) {
        ctx.fillRect(x + dx * amount - size / 2, y + dy * amount - size / 2, size, size);
      }
      ctx.restore();
    }
    ctx.restore();
  };
  const resize = new ResizeObserver(() => {
    const scale = Math.min(3, Math.max(2, window.devicePixelRatio));
    canvas.width = Math.round(canvas.clientWidth * scale);
    canvas.height = Math.round(canvas.clientHeight * scale);
    draw();
  });
  resize.observe(canvas);
  signal.addEventListener('abort', () => {
    resize.disconnect();
    clear();
    canvas.remove();
  });
  return { draw, clear };
}
