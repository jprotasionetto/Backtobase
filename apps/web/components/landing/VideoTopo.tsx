'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';

/**
 * Fundo do topo: a imagem da porta sempre (é também o poster) e, por cima, o vídeo em loop.
 * Com "reduzir movimento" ou economia de dados no celular, fica só a imagem.
 */
export function VideoTopo() {
  const [video, setVideo] = useState(false);
  useEffect(() => {
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const economia =
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ===
      true;
    setVideo(!reduzir && !economia);
  }, []);
  return (
    <>
      <Image
        src="/arte/landing/porta.webp"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
        style={{ objectPosition: '62% 50%' }}
      />
      {video && (
        <video
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: '62% 50%' }}
          src="/arte/landing/porta-loop.mp4"
          poster="/arte/landing/porta.webp"
          autoPlay
          muted
          loop
          playsInline
          aria-hidden
          tabIndex={-1}
        />
      )}
    </>
  );
}
