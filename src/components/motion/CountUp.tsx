'use client';

import { useInView } from 'framer-motion';
import { useEffect, useRef } from 'react';

export default function CountUp({ value, suffix = '' }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const label = `${value.toLocaleString()}${suffix}`;

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    const finalText = `${value.toLocaleString()}${suffix}`;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = finalText;
      return;
    }
    const start = performance.now();
    const dur = 1200;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = `${Math.round(value * eased).toLocaleString()}${suffix}`;
      if (t < 1) raf = requestAnimationFrame(tick);
      else el.textContent = finalText;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, suffix, value]);

  return (
    <span ref={ref} aria-label={label}>
      {label}
    </span>
  );
}
