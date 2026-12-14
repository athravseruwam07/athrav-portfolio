import { attachInk } from './ink';

export function attachWordmark(root: HTMLElement, signal: AbortSignal) {
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');

  const name = root.querySelector<HTMLButtonElement>('.signature')!,
    svg = name.querySelector('svg')!;
  const letters = [...svg.querySelectorAll('path')].map((el) => {
    const b = el.getBBox(),
      box = svg.viewBox.baseVal;
    return { el, bounds: b, center: (b.x + b.width * 0.5 - box.x) / box.width, lift: 0, tilt: 0 };
  });
  const ink = new URLSearchParams(location.search).has('classic')
    ? undefined
    : attachInk(svg, letters, signal);
  let target: number | null = null,
    ripple: number | null = null,
    raf = 0,
    last = 0;
  function draw(t: number) {
    raf = 0;
    const step = 1 - Math.exp(-Math.min(40, t - last) / 54);
    last = t;
    let active = false;
    const stepTime = ink ? 54 : 31;
    if (ripple !== null && t - ripple > 330 + letters.length * stepTime) ripple = null;
    letters.forEach(({ el, center }, i) => {
      const l = letters[i],
        d = target === null ? 10 : (center - target) * 12;
      const near = Math.exp(-d * d * 0.81);
      const phase =
        ripple === null ? 0 : Math.min(1, Math.max(0, (t - ripple - i * stepTime) / 330));
      const wave = Math.sin(Math.PI * phase) ** 2;
      const lift = Math.max(near * 13, wave * 17),
        tilt = d * near * 3 + wave * (i % 2 ? 1.6 : -1.6);
      l.lift += (lift - l.lift) * step;
      l.tilt += (tilt - l.tilt) * step;
      if (Math.abs(l.lift - lift) + Math.abs(l.tilt - tilt) > 0.02) active = true;
      el.style.transform =
        l.lift < 0.02 ? '' : 'translateY(' + -l.lift + 'px) rotate(' + l.tilt + 'deg)';
    });
    ink?.draw();
    if (active || ripple !== null) wake();
  }
  function wake() {
    if (!raf && !reduced.matches) raf = requestAnimationFrame(draw);
  }
  name.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch' || reduced.matches) return;
      const b = svg.getBoundingClientRect();
      target = (e.clientX - b.left) / b.width;
      wake();
    },
    { signal },
  );
  for (const ev of ['pointerleave', 'pointercancel', 'blur'])
    name.addEventListener(
      ev,
      () => {
        target = null;
        wake();
      },
      { signal },
    );
  name.onclick = () => {
    if (!reduced.matches) {
      if (ink) target = null;
      ripple = performance.now();
      wake();
    }
  };
  function motionMode() {
    name.disabled = reduced.matches;
    if (reduced.matches) {
      cancelAnimationFrame(raf);
      raf = 0;
      ripple = target = null;
      letters.forEach((l) => {
        l.lift = l.tilt = 0;
        l.el.style.transform = '';
      });
      ink?.clear();
    }
  }
  motionMode();
  reduced.addEventListener('change', motionMode, { signal });
  return () => {
    name.onclick = null;
    cancelAnimationFrame(raf);
  };
}
