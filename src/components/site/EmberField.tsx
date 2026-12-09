'use client';

import { useEffect, useRef, useState } from 'react';

type Phase = 'boot' | 'static' | 'css' | 'live';

function canRunEmber() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (window.matchMedia('(max-width: 820px)').matches) return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return false;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0 && nav.deviceMemory <= 2) return false;
  return true;
}

export default function EmberField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>('boot');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let stop: (() => void) | null = null;
    let cancelled = false;

    (async () => {
      if (!canRunEmber()) {
        setPhase('static');
        return;
      }
      const { mountEmber } = await import('./emberShader');
      if (cancelled) return;
      setPhase('css');
      const cleanup = mountEmber(canvas);
      if (cancelled) {
        cleanup?.();
        return;
      }
      if (!cleanup) {
        setPhase('css');
        return;
      }
      stop = cleanup;
      setPhase('live');
    })();

    const onMotion = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        stop?.();
        stop = null;
        setPhase('static');
      }
    };
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    motion.addEventListener('change', onMotion);

    return () => {
      cancelled = true;
      stop?.();
      motion.removeEventListener('change', onMotion);
    };
  }, []);

  return (
    <div className="ember-field" aria-hidden="true">
      <div className={phase === 'css' ? 'ember-fallback is-live' : 'ember-fallback'} />
      <canvas ref={canvasRef} className={phase === 'live' ? 'ember-canvas is-on' : 'ember-canvas'} />
      <div className="ember-grain" />
    </div>
  );
}
