import { useEffect, useRef, useState } from 'react';

const preference = 'portfolio:sound';

// A tiny burst of filtered noise with a soft attack and no pitched tail.
function makeClick(ctx: AudioContext) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.032), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  const smoothing = 1 - Math.exp((-2 * Math.PI * 1500) / ctx.sampleRate);
  let filtered = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate;
    filtered += smoothing * (Math.random() * 2 - 1 - filtered);
    samples[i] = filtered * Math.min(1, t / 0.002) * Math.exp(-t / 0.005) * 0.095;
  }
  return buffer;
}

export function useSounds() {
  const [enabled, setEnabled] = useState(false);
  const context = useRef<AudioContext | null>(null);
  const click = useRef<AudioBuffer | null>(null);
  const nextTap = useRef(0);

  useEffect(() => {
    try {
      setEnabled(localStorage.getItem(preference) === 'on');
    } catch {
      // Storage can be disabled in private browsing.
    }
    return () => {
      void context.current?.close();
      context.current = null;
    };
  }, []);

  function tap() {
    const now = performance.now();
    if (!window.AudioContext || now < nextTap.current) return;
    nextTap.current = now + 110;
    try {
      const ctx = (context.current ??= new AudioContext({ latencyHint: 'interactive' }));
      if (ctx.state !== 'running') void ctx.resume().catch(() => {});
      const source = ctx.createBufferSource();
      source.buffer = click.current ??= makeClick(ctx);
      source.connect(ctx.destination);
      source.start();
    } catch {
      // Controls still work when audio is unavailable.
    }
  }

  function toggle() {
    setEnabled(!enabled);
    if (!enabled) tap();
    else {
      void context.current?.close();
      context.current = null;
    }
    try {
      localStorage.setItem(preference, enabled ? 'off' : 'on');
    } catch {
      // Keep the setting for this visit.
    }
  }

  return { enabled, toggle, play: () => enabled && tap() };
}
