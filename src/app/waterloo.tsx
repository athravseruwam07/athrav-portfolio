import { useEffect, useRef, useState } from 'react';
import { drawCampus } from './campus';

function WaterlooShield() {
  // The shield sits inside the circular seal in the existing university logo.
  return (
    <svg className="campus-shield" viewBox="136 134 230 276" aria-hidden="true">
      <clipPath id="uw-shield">
        <path d="M138 136H363C363 269 348 361 251 407C154 361 138 269 138 136Z" />
      </clipPath>
      <image href="/logos/uwaterloo.png" width="500" height="500" clipPath="url(#uw-shield)" />
    </svg>
  );
}

export function Waterloo({ light }: { light: boolean }) {
  const [position, setPosition] = useState<'above' | 'below' | 'beside' | null>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const scene = useRef<HTMLCanvasElement>(null);
  const touch = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  function show() {
    const box = link.current!.getBoundingClientRect();
    const beside =
      window.innerWidth - box.right >= 300 && box.top >= 25 && window.innerHeight - box.top > 150;
    setPosition(beside ? 'beside' : box.top < 173 ? 'below' : 'above');
  }
  function hide() {
    window.clearTimeout(timer.current);
    setPosition(null);
  }
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!position) return;
    const cleanup = drawCampus(scene.current!, light);
    const dismiss = (event: PointerEvent) => {
      if (!link.current?.contains(event.target as Node)) hide();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide();
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    window.addEventListener('resize', hide);
    return () => {
      cleanup();
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('resize', hide);
    };
  }, [position, light]);

  return (
    <a
      id="education"
      ref={link}
      className="program"
      href="https://uwaterloo.ca/future-students/programs/mechatronics-engineering"
      target="_blank"
      rel="noopener"
      onPointerEnter={(event) => {
        if (event.pointerType !== 'mouse') return;
        window.clearTimeout(timer.current);
        if (!position) timer.current = window.setTimeout(show, 180);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== 'mouse') return;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(hide, 110);
      }}
      onPointerDown={(event) => {
        touch.current = event.pointerType !== 'mouse';
      }}
      onClick={(event) => {
        if (touch.current && !position && event.detail && !event.metaKey && !event.ctrlKey) {
          event.preventDefault();
          show();
        } else hide();
      }}
      onFocus={(event) => {
        if (event.target.matches(':focus-visible')) show();
      }}
      onBlur={hide}
    >
      mechatronics engineering <span className="school-name">@ university of waterloo</span>
      {position && (
        <span className="campus" data-side={position} aria-hidden="true">
          <span className="campus-print">
            <span className="campus-art">
              <canvas width="144" height="64" ref={scene} />
              <WaterlooShield />
            </span>
            <span className="campus-caption">
              uwaterloo.ca
              <span className="campus-visit">
                view program
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 10 10 2M3 2h7v7" />
                </svg>
              </span>
            </span>
          </span>
        </span>
      )}
    </a>
  );
}
