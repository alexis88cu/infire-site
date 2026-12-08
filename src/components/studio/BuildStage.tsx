'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { buildProgress } from './buildProgress';
import SplitLine from './SplitLine';

gsap.registerPlugin(ScrollTrigger);

const BuildScene = dynamic(() => import('./BuildScene'), { ssr: false });

const SERVICES = [
  'System Design',
  'Standpipe & Hose',
  'Fire Pumps',
  'ITM & Inspection',
];

export type Metrics = {
  totalSprinklers: number;
  totalProjects: number;
  cities: number;
  yearsActive: number;
};

function stageFrom(p: number) {
  if (p < 0.22) return 0;
  if (p < 0.46) return 1;
  if (p < 0.7) return 2;
  return 3;
}

export default function BuildStage({ metrics }: { metrics: Metrics }) {
  const [stage, setStage] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [lite, setLite] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const liteMq = window.matchMedia('(max-width: 820px)');
    const sync = () => {
      setReduced(reduceMq.matches);
      setLite(liteMq.matches);
    };
    sync();
    setReady(true);
    reduceMq.addEventListener('change', sync);
    liteMq.addEventListener('change', sync);
    return () => {
      reduceMq.removeEventListener('change', sync);
      liteMq.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!ready || reduced) {
      buildProgress.current = reduced ? 0.82 : 0;
      setStage(reduced ? 0 : 0);
      return;
    }
    const pin = document.getElementById('build-pin');
    const sticky = document.getElementById('build-sticky');
    if (!pin || !sticky) return;

    const trigger = ScrollTrigger.create({
      trigger: pin,
      start: 'top top',
      end: () => `+=${window.innerHeight * (lite ? 2.4 : 3.6)}`,
      pin: sticky,
      scrub: 0.65,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: self => {
        buildProgress.current = self.progress;
        const next = stageFrom(self.progress);
        setStage(prev => (prev === next ? prev : next));
      },
    });
    ScrollTrigger.refresh();
    return () => trigger.kill();
  }, [ready, reduced, lite]);

  const stats = [
    { value: metrics.totalSprinklers.toLocaleString(), label: 'Sprinkler Heads Designed' },
    { value: `${metrics.totalProjects}+`, label: 'Projects Completed' },
    { value: `${metrics.cities}+`, label: 'Cities Served' },
    { value: `${metrics.yearsActive} yrs`, label: 'In Business' },
  ];

  return (
    <section className="build-pin" id="build-pin">
      <div className="build-sticky" id="build-sticky">
        <div className="build-scene" aria-hidden="true">
          {ready && <BuildScene reduced={reduced} lite={lite} />}
        </div>

        <div className="build-shade" aria-hidden="true" />

        <div className="build-copy">
          <div className={stage === 0 ? 'chapter is-on' : 'chapter'} aria-hidden={stage !== 0}>
            <span className="tick" aria-hidden="true" />
            <h1 className="display">
              <SplitLine key={`a-${stage === 0}`} text="Fire Protection" />
              <br />
              <SplitLine key={`b-${stage === 0}`} text="Engineering" accent />
              <br />
              <SplitLine key={`c-${stage === 0}`} text="That Gets Built." />
            </h1>
            <p className="lead">
              Full-service fire protection design, inspection, and permitting. NFPA 13, 14, 20 &amp; 25. From luxury high-rises to affordable housing.
            </p>
            <div className="hero-actions">
              <a href="/portfolio" className="btn-primary">View Our Work</a>
              <a href="/contact" className="btn-ghost">Get a Quote</a>
            </div>
          </div>

          <div className={stage === 1 ? 'chapter is-on' : 'chapter'} aria-hidden={stage !== 1}>
            <span className="tick" aria-hidden="true" />
            <p className="display" role="heading" aria-level={2}>
              <SplitLine key={`d-${stage === 1}`} text="From luxury" />
              <br />
              <SplitLine key={`e-${stage === 1}`} text="high-rises" />
              <br />
              <SplitLine key={`f-${stage === 1}`} text="to affordable housing." accent />
            </p>
          </div>

          <div className={stage === 2 ? 'chapter is-on' : 'chapter'} aria-hidden={stage !== 2}>
            <span className="tick" aria-hidden="true" />
            <p className="display" role="heading" aria-level={2}>
              <SplitLine key={`g-${stage === 2}`} text="NFPA 13, 14," />
              <br />
              <SplitLine key={`h-${stage === 2}`} text="20 & 25." accent />
            </p>
            <p className="lead">Full-service fire protection design, inspection, and permitting.</p>
          </div>

          <div className={stage === 3 ? 'chapter chapter-split is-on' : 'chapter chapter-split'} aria-hidden={stage !== 3}>
            <div>
              <span className="tick" aria-hidden="true" />
              <p className="display" role="heading" aria-level={2}>
                <SplitLine key={`i-${stage === 3}`} text="What" />
                <br />
                <SplitLine key={`j-${stage === 3}`} text="we do" accent />
              </p>
            </div>
            <ol className="service-index">
              {SERVICES.map((name, i) => (
                <li key={name}>
                  <span>0{i + 1}</span>
                  {name}
                </li>
              ))}
            </ol>
          </div>
        </div>

        {stage === 0 && (
          <aside className="stat-float" aria-label="Firm metrics">
            {stats.map(item => (
              <div key={item.label}>
                <strong>{item.value}</strong>
                <span>{item.label}</span>
              </div>
            ))}
          </aside>
        )}

        <div className="ticker" aria-hidden="true">
          <div className="ticker-track">
            {Array.from({ length: 2 }, (_, copy) => (
              <span key={copy}>
                NFPA 13 ✦ NFPA 14 ✦ NFPA 20 ✦ NFPA 25 ✦ Fire Protection ✦ Miami ✦ South Florida ✦ Nationwide ✦
              </span>
            ))}
          </div>
        </div>

        <a className={stage === 0 ? 'scroll-hint' : 'scroll-hint is-gone'} href="#work">
          <span>Scroll</span>
          <i aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
