'use client';

import { m, useScroll, useTransform } from 'framer-motion';
import { useRef, type ReactNode } from 'react';
import { useMotionOk } from '@/components/motion/useMotionOk';
import EmberField from './EmberField';

export default function HeroStage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const ok = useMotionOk();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  });
  const yBg = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const yText = useTransform(scrollYProgress, [0, 1], [0, 28]);

  return (
    <div
      ref={ref}
      className="hero-stage"
      onPointerMove={event => {
        const glow = glowRef.current;
        const stage = ref.current;
        if (!glow || !stage) return;
        if (window.matchMedia('(pointer: coarse)').matches) return;
        const rect = stage.getBoundingClientRect();
        glow.style.transform = `translate(${event.clientX - rect.left}px, ${event.clientY - rect.top}px)`;
      }}
    >
      <m.div className="ember-parallax" style={ok ? { y: yBg } : undefined}>
        <EmberField />
        <div className="hero-shade" />
      </m.div>
      <div ref={glowRef} className="pointer-glow" aria-hidden="true" />
      <m.div className="hero-copy-wrap" style={ok ? { y: yText } : undefined}>
        {children}
      </m.div>
    </div>
  );
}
