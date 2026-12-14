'use client';
import Image from 'next/image';
import Wordmark from './wordmark';
import { useEffect, useRef, useState } from 'react';
import { attachWordmark } from './interactions';
import { mountModel } from './model';
import { Waterloo } from './waterloo';
import { useSounds } from './sounds';

function GitHubIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

const projects = {
  dextera: {
    method: 'hand tracking',
    highlights: 'mediapipe · esp32',
    notes: [
      ['sensing', 'five flex sensors track how your fingers bend'],
      ['calibration', 'games adapt to your range of motion'],
      ['vision', 'mediapipe lets you play with just a webcam'],
      ['stack', 'esp32 · mediapipe · typescript · react · websockets'],
    ],
  },
  darwin: {
    method: 'self-supervised learning',
    highlights: 'python · opencv',
    notes: [
      ['perception', 'opencv tracks speed and turn rate via an aruco marker'],
      ['learning', 'ridge regression maps motor inputs to motion'],
      ['simulation', '5/180 targets after motor changes → 180/180 after retraining'],
      ['stack', 'python · opencv · numpy · fastapi · arduino'],
    ],
  },
};

type Project = keyof typeof projects;

function ProjectStack({
  name,
  expanded,
  onToggle,
}: {
  name: Project;
  expanded: boolean;
  onToggle: (name: Project) => void;
}) {
  const { method, highlights } = projects[name];
  return (
    <button
      type="button"
      className="project-stack"
      aria-expanded={expanded}
      id={`inspect-${name}`}
      aria-controls={`notes-${name}`}
      aria-label={`${method} · ${highlights}. ${expanded ? 'Close' : 'Show'} ${name} details and exploded view`}
      onClick={() => onToggle(name)}
    >
      <span>{method}</span>
      <span className="stack-tools">
        {highlights}
        <span className="details-action">
          {expanded ? 'close' : 'details'}
          <svg
            viewBox="0 0 16 16"
            width="14"
            height="14"
            aria-hidden="true"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M2.5 8h11" />
            <path d="M8 2.5v11" />
          </svg>
        </span>
      </span>
    </button>
  );
}

function ProjectNotes({
  name,
  other,
  active,
  onSwitch,
}: {
  name: Project;
  other: Project;
  active: boolean;
  onSwitch: (name: Project) => void;
}) {
  return (
    <div
      id={`notes-${name}`}
      className="project-notes"
      data-slot={other}
      aria-hidden={!active}
    >
      <dl aria-label={`How ${name} works`}>
        {projects[name].notes.map(([label, detail]) => (
          <div key={label} className={label === 'stack' ? 'tech-list' : undefined}>
            <dt>{label}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
      <button className="switch-project" onClick={() => onSwitch(other)}>
        inspect {other}
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M2 8h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </button>
    </div>
  );
}

function Footer() {
  return (
    <footer>
      <a className="monogram" href="#top" aria-label="Back to top" title="Back to top">
        <svg width="66" height="36" viewBox="-13 0 58 32" fill="currentColor" aria-hidden="true">
          <path className="initial-a" fillRule="evenodd" d="M2.4 26.1C2.9 18.7 5.4 7.8 9.1 5.1C10.6 4 11.5 5.1 12 7.3 C13.1 12.1 14.7 22.5 14.6 26C14.6 27.7 13.6 27.7 12.3 26 L9.1 21.2Q8.4 20.1 7.6 21.4L4.1 26.3Q2.2 28.5 2.4 26.1Z M7.25 14.6C6.5 16.9 9.9 16.7 10.2 14.6C10.6 11.1 8.1 11.3 7.25 14.6Z" />
          <path className="initial-s" fill="var(--ink)" d="M28.8 5.9C27.1 3.2 21 5 18 9.6C13.5 16.6 22.4 18.4 21.1 20.9 C20.1 22.9 16.6 19.3 15.8 23.6C14.8 28.2 20.3 28.5 24 26 C27.2 23.9 29.5 19.8 26.1 16.3C23.9 14.1 21.8 13.8 23 11.9 C24.7 9.3 27.1 12 28.5 9.7Q29.7 7.6 28.8 5.9Z" />
          <path className="up" d="M16 22V10m-5 5 5-5 5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </a>
    </footer>
  );
}

export default function Portfolio() {
  const root = useRef<HTMLElement>(null);
  const glove = useRef<HTMLButtonElement>(null);
  const bot = useRef<HTMLButtonElement>(null);
  const [light, setLight] = useState(false);
  const { enabled, toggle, play } = useSounds();
  const [selected, setSelected] = useState<Project | null>(null);
  const switchTarget = useRef<Project | null>(null);
  function toggleProject(name: Project) {
    play();
    setSelected((current) => (current === name ? null : name));
  }
  function switchProject(name: Project) {
    switchTarget.current = name;
    toggleProject(name);
  }
  const models = useRef<ReturnType<typeof mountModel>[]>([]);
  useEffect(() => {
    const element = root.current!;
    const controller = new AbortController();
    const stopName = attachWordmark(element, controller.signal);
    const atTop = !window.scrollY && (!location.hash || location.hash === '#top');
    const entrance = atTop ? element.querySelector('h1')?.getAnimations()[0] : undefined;
    models.current = [
      mountModel(glove.current!, 'glove', entrance),
      mountModel(bot.current!, 'bot', entrance),
    ];
    return () => {
      controller.abort();
      stopName();
      models.current.forEach((model) => model.dispose());
      models.current = [];
    };
  }, []);
  useEffect(() => {
    models.current.forEach((model) => model.setLight(light));
  }, [light]);
  useEffect(() => {
    if (switchTarget.current) {
      document.getElementById(`inspect-${switchTarget.current}`)?.focus({ preventScroll: true });
      switchTarget.current = null;
    }
    models.current[0].inspect(selected === 'dextera');
    models.current[1].inspect(selected === 'darwin');
  }, [selected]);
  return (
    <main id="top" ref={root} className={light ? 'day' : undefined}>
      <header>
        <button
          className="sound"
          onClick={toggle}
          aria-label="Sound effects"
          aria-pressed={enabled}
          title={enabled ? 'Mute sound effects' : 'Enable sound effects'}
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <path d="M11 4 5.5 9H2v6h3.5l5.5 5z" />
            {enabled ? (
              <path d="M15 8a6 6 0 0 1 0 8M18.5 4.5a10.5 10.5 0 0 1 0 15" />
            ) : (
              <path d="m16 9.5 5 5m0-5-5 5" />
            )}
          </svg>
        </button>
        <button
          className="theme"
          onClick={() => {
            play();
            setLight(!light);
          }}
          aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <g className="sun">
              <circle cx="12" cy="12" r="4.5" />
              <path d="M12 1v2M12 21v2M1 12h2M21 12h2M4.22 4.22l1.42 1.42m12.72 12.72 1.42 1.42M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
            </g>
            <path className="moon" d="M20.9 14A9.1 9.1 0 0 1 10 3.1 9.1 9.1 0 1 0 20.9 14Z" />
          </svg>
        </button>
        <h1 aria-label="Athrav Seruwam">
          <button
            type="button"
            className="signature"
            aria-label="Athrav Seruwam · animate lettering"
          >
            <Wordmark />
          </button>
        </h1>
        <p className="tag">building at the intersection of software and robotics.</p>
        <div className="bio">
          <Waterloo light={light} />
          <div className="avail">seeking summer 2027 internships</div>
        </div>

        <nav id="contact" aria-label="Contact and profiles">
          <a href="mailto:athravmk@gmail.com">
            <svg
              aria-hidden="true"
              focusable="false"
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              fill="currentColor"
              className="bi bi-envelope-fill"
              viewBox="0 0 16 16"
            >
              <path d="M.05 3.555A2 2 0 0 1 2 2h12a2 2 0 0 1 1.95 1.555L8 8.414zM0 4.697v7.104l5.803-3.558zM6.761 8.83l-6.57 4.027A2 2 0 0 0 2 14h12a2 2 0 0 0 1.808-1.144l-6.57-4.027L8 9.586zm3.436-.586L16 11.801V4.697z" />
            </svg>
            email
          </a>
          <a
            className="gh"
            href="https://github.com/athravseruwam07"
            target="_blank"
            rel="noopener"
          >
            <GitHubIcon />
            github
          </a>
          <a href="https://linkedin.com/in/a-seruwam/" target="_blank" rel="noopener">
            <svg
              aria-hidden="true"
              focusable="false"
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              fill="currentColor"
              className="bi bi-linkedin"
              viewBox="0 0 16 16"
            >
              <path d="M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854zm4.943 12.248V6.169H2.542v7.225zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248S2.4 3.226 2.4 3.934c0 .694.521 1.248 1.327 1.248zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016l.016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225z" />
            </svg>
            linkedin
          </a>
        </nav>
      </header>
      <section id="experience" className="experience" aria-labelledby="work">
        <h2 id="work">experience</h2>
        <article>
          <span aria-hidden="true" className="brand swish">
            <svg
              width="693"
              height="693"
              viewBox="0 0 693 693"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M467.117 598.456C457.544 613.311 435.456 625.354 417.783 625.354H0.00195312L115.539 446.073H449.783L577.893 247.282H693.43L467.117 598.456ZM432.405 414.2H136.079L243.648 247.282H539.975L432.405 414.2ZM577.893 247.282H539.975L539.976 247.281H577.894L577.893 247.282Z"
                fill="#33394A"
              ></path>
              <path
                d="M577.892 247.281H539.975L634.971 99.873H277.025C268.189 99.873 257.145 105.895 252.358 113.322L58.459 414.2H136.077L115.537 446.073H0L226.313 94.8984C235.887 80.0431 257.974 68.0002 275.647 68H693.429L577.892 247.281Z"
                fill="#DF5B12"
              ></path>
            </svg>
          </span>
          <h3>
            software engineer intern{' '}
            <span className="employer">
              @{' '}
              <a href="https://www.swishsolar.com/team" target="_blank" rel="noopener">
                swish solar
              </a>
            </span>
          </h3>
          <p>data infrastructure and analytics for solar power plants</p>
          <time>sept 2026 – present</time>
        </article>
        <article>
          <span aria-hidden="true" className="brand quotograph">
            <Image unoptimized src="/logos/quotograph.png" alt="" width="500" height="500" />
          </span>
          <h3>
            software engineer intern <span className="employer">@ quotograph</span>
          </h3>
          <p>ai-powered software for the construction industry</p>
          <time>jan – apr 2026</time>
        </article>
        <article>
          <span aria-hidden="true" className="brand uwfe">
            <Image unoptimized src="/logos/uwfe.png" alt="" width="200" height="200" />
          </span>
          <h3>
            firmware developer <span className="employer">@ uw formula electric</span>
          </h3>
          <p>embedded software and hardware validation for electric race cars</p>
          <time>sept 2025 – jan 2026</time>
        </article>
      </section>
      <h2 id="projects" className="section-title">
        projects
      </h2>
      <section
        className="projects"
        aria-label="Projects"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && selected) {
            if ((event.target as HTMLElement).closest('.switch-project')) switchTarget.current = selected;
            setSelected(null);
          }
        }}
      >
        <article data-slot="dextera" aria-hidden={selected === 'darwin'}>
          <button
            className="model"
            ref={glove}
            aria-label={
              selected === 'dextera'
                ? 'Rotate Dextera, showing the glove, flex sensors, wiring and ESP32 separately'
                : 'Rotate Dextera, a wired sensor glove'
            }
            aria-describedby="how"
          >
            <canvas></canvas>
            <Image
              unoptimized
              width={450}
              height={600}
              className="real"
              alt=""
              src="/projects/dextera-glove.jpg"
            />
          </button>
          <h3>
            <a
              href="https://devpost.com/software/dextera-smart-rehab-glove"
              target="_blank"
              rel="noopener"
            >
              dextera
            </a>
          </h3>
          <p>
            a{' '}
            <a
              className="glove-link"
              aria-label="glove, see the original photo"
              href="https://github.com/athravseruwam07/dextera/blob/main/docs/glove-photo.jpg"
              target="_blank"
              rel="noopener"
            >
              glove
            </a>{' '}
            that turns finger movements into rehab games.
          </p>
          <ProjectStack name="dextera" expanded={selected === 'dextera'} onToggle={toggleProject} />
          <div className="credits">
            <span>2nd at conhacks</span>
            <a
              className="gh"
              href="https://github.com/athravseruwam07/dextera"
              target="_blank"
              rel="noopener"
            >
              <GitHubIcon />
              github
            </a>
            <a
              className="demo"
              href="https://www.youtube.com/watch?v=APtFJH6uppM"
              target="_blank"
              rel="noopener"
            >
              demo
            </a>
          </div>
        </article>
        <article data-slot="darwin" aria-hidden={selected === 'dextera'}>
          <button
            className="model"
            ref={bot}
            aria-label={
              selected === 'darwin'
                ? 'Rotate Darwin, showing the wheels, chassis, Arduino and tracking marker separately'
                : 'Rotate Darwin, a two-wheeled robot'
            }
            aria-describedby="how"
          >
            <canvas></canvas>
          </button>
          <h3>
            <a href="https://devpost.com/software/whisperbud" target="_blank" rel="noopener">
              darwin
            </a>
          </h3>
          <p>a robot that relearns to drive using camera feedback.</p>
          <ProjectStack name="darwin" expanded={selected === 'darwin'} onToggle={toggleProject} />
          <div className="credits">
            <span>hack the north</span>
            <a
              className="gh"
              href="https://github.com/athravseruwam07/darwin"
              target="_blank"
              rel="noopener"
            >
              <GitHubIcon />
              github
            </a>
            <a
              className="demo"
              href="https://www.youtube.com/watch?v=kqAfVTaAQJU"
              target="_blank"
              rel="noopener"
            >
              demo
            </a>
          </div>
        </article>
        <ProjectNotes
          name="dextera"
          other="darwin"
          active={selected === 'dextera'}
          onSwitch={switchProject}
        />
        <ProjectNotes
          name="darwin"
          other="dextera"
          active={selected === 'darwin'}
          onSwitch={switchProject}
        />
      </section>
      <Footer />
      <div id="how">
        Drag to rotate. Tap for a turn. Use arrow keys to adjust the angle and Home to reset.
      </div>
    </main>
  );
}
