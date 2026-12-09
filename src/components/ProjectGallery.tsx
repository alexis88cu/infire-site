'use client';

import { useEffect, useState } from 'react';

interface Props {
  images: string[];
  projectName: string;
}

export default function ProjectGallery({ images, projectName }: Props) {
  const [lightbox, setLightbox] = useState(false);
  const mainImg = images[0];

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightbox(false);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [lightbox]);

  if (!mainImg) {
    return <div className="gallery-empty">INFIRE</div>;
  }

  return (
    <>
      <button type="button" className="gallery-open" onClick={() => setLightbox(true)}>
        <img src={mainImg} alt={projectName} />
        <span className="scrim" />
        <span className="float-chip bottom">⤢ Click to expand</span>
      </button>

      {lightbox && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={projectName} onClick={() => setLightbox(false)}>
          <img src={mainImg} alt={projectName} onClick={event => event.stopPropagation()} />
          <button type="button" className="lightbox-close" onClick={() => setLightbox(false)} aria-label="Close">
            ✕
          </button>
        </div>
      )}
    </>
  );
}
