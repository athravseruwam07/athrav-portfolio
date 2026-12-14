export function attachWordmark(root: HTMLElement, signal: AbortSignal) {
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');

  const name = root.querySelector<HTMLButtonElement>('.signature')!,
    svg = name.querySelector('svg')!;
  const letters = [...svg.querySelectorAll('path')].map((el) => {
    const b = el.getBBox(),
      box = svg.viewBox.baseVal;
    return { el, center: (b.x + b.width * 0.5 - box.x) / box.width, lift: 0, tilt: 0 };
  });
  let target: number | null = null,
    ripple: number | null = null,
    raf = 0,
    last = 0;
  function draw(t: number) {
    raf = 0;
    const step = 1 - Math.exp(-Math.min(40, t - last) / 54);
    last = t;
    let active = false;
    if (ripple !== null && t - ripple > 730) ripple = null;
    letters.forEach(({ el, center }, i) => {
      const l = letters[i],
        d = target === null ? 10 : (center - target) * 12;
      const near = Math.exp(-d * d * 0.81);
      const phase = ripple === null ? 0 : Math.min(1, Math.max(0, (t - ripple - i * 31) / 330));
      const wave = Math.sin(Math.PI * phase) ** 2;
      const lift = Math.max(near * 13, wave * 17),
        tilt = d * near * 3 + wave * (i % 2 ? 1.6 : -1.6);
      l.lift += (lift - l.lift) * step;
      l.tilt += (tilt - l.tilt) * step;
      if (Math.abs(l.lift - lift) + Math.abs(l.tilt - tilt) > 0.02) active = true;
      el.style.transform =
        l.lift < 0.02 ? '' : 'translateY(' + -l.lift + 'px) rotate(' + l.tilt + 'deg)';
    });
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
    }
  }
  motionMode();
  reduced.addEventListener('change', motionMode, { signal });
  return () => {
    name.onclick = null;
    cancelAnimationFrame(raf);
  };
}
export function attachPreview(root: HTMLElement, signal: AbortSignal) {
  const school = root.querySelector<HTMLElement>('.school')!,
    program = school.querySelector<HTMLElement>('.program')!,
    preview = school.querySelector<HTMLElement>('.school-card')!;
  let closer: number | undefined,
    opener: number | undefined,
    viaTouch = false,
    firstTap = false;
  function show(open: boolean) {
    clearTimeout(closer);
    clearTimeout(opener);
    preview.hidden = !open;
    program.setAttribute('aria-expanded', String(open));
  }
  school.addEventListener(
    'pointerenter',
    (e) => {
      clearTimeout(closer);
      if (e.pointerType === 'mouse') opener = window.setTimeout(() => show(true), 110);
    },
    { signal },
  );
  school.addEventListener(
    'pointerleave',
    (e) => {
      clearTimeout(opener);
      if (e.pointerType === 'mouse' && !preview.contains(document.activeElement))
        closer = window.setTimeout(() => show(false), 160);
    },
    { signal },
  );
  program.addEventListener(
    'pointerdown',
    (e) => {
      viaTouch = e.pointerType !== 'mouse';
      firstTap = viaTouch && preview.hidden;
    },
    { signal },
  );
  program.addEventListener(
    'focus',
    () => {
      if (program.matches(':focus-visible')) show(true);
    },
    { signal },
  );
  school.addEventListener(
    'click',
    (e) => {
      if (!(e.target instanceof Element)) return;
      const link = e.target.closest('a');
      if (!link || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (link === program && e.detail !== 0 && firstTap) {
        e.preventDefault();
        firstTap = false;
        show(true);
        return;
      }
      const touch = viaTouch || matchMedia('(pointer:coarse)').matches;
      show(false);
      if (!touch && window.innerWidth >= 800 && window.top === window.self) {
        const w = Math.min(1000, screen.availWidth - 48),
          h = Math.min(840, screen.availHeight - 80);
        try {
          const tab = window.open(
            'about:blank',
            '_blank',
            'popup,width=' +
              w +
              ',height=' +
              h +
              ',left=' +
              Math.max(0, Math.round((screen.availWidth - w) / 2)) +
              ',top=' +
              Math.max(0, Math.round((screen.availHeight - h) / 2)),
          );
          if (tab) {
            tab.opener = null;
            tab.location.replace(link.href);
            e.preventDefault();
          }
        } catch {}
      }
    },
    { signal },
  );
  school.addEventListener(
    'focusout',
    (e) => {
      if (!(e.relatedTarget instanceof Node && school.contains(e.relatedTarget))) show(false);
    },
    { signal },
  );
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target instanceof Node && !school.contains(e.target)) show(false);
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !preview.hidden) {
        if (preview.contains(document.activeElement)) program.focus({ preventScroll: true });
        show(false);
      }
    },
    { signal },
  );
  return () => {
    clearTimeout(closer);
    clearTimeout(opener);
  };
}
