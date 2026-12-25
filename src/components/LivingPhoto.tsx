import React, { useState } from 'react';
import type { LivingPhotoConfig, PhotoGrade } from '../data/catalogData';

interface LivingPhotoProps {
  config: LivingPhotoConfig;
  customVideoUrl?: string;
  playing?: boolean;
  className?: string;
  onDropVideo?: (file: File) => void;
}

const GRADE_FILTERS: Record<PhotoGrade, string> = {
  'archival-warm': 'sepia(0.14) contrast(1.06) brightness(0.98) saturate(0.96)',
  'sepia-noir': 'sepia(0.32) contrast(1.18) brightness(0.9) saturate(0.72)',
  'brass-glow': 'sepia(0.18) contrast(1.1) brightness(0.99) saturate(1.08)',
  'slate-ink': 'sepia(0.08) contrast(1.14) brightness(0.93) saturate(0.8)',
  'amber-film': 'sepia(0.22) contrast(1.08) brightness(0.97) saturate(1.06)',
  'parchment-mono': 'grayscale(0.68) sepia(0.24) contrast(1.14) brightness(0.96)',
};

const MOTION_CLASS: Record<LivingPhotoConfig['motion'], string> = {
  'pan-slow': 'anim-pan-slow',
  'zoom-drift': 'anim-zoom-drift',
  'parallax-breath': 'anim-parallax-breath',
  'tilt-glide': 'anim-tilt-glide',
};

/**
 * Living magazine media container supporting:
 * 1) Real looping HTML5 <video> (from config.videoSrc, custom URL, or direct drag-and-drop MP4/WebM/MOV)
 * 2) Seamless animated Harry Potter-style living photography when no external video is supplied
 */
export function LivingPhoto({
  config,
  customVideoUrl,
  playing = true,
  className = '',
  onDropVideo,
}: LivingPhotoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const activeVideoSrc = !videoFailed ? customVideoUrl || config.videoSrc : undefined;

  const handleDragOver = (e: React.DragEvent) => {
    if (!onDropVideo) return;
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      e.stopPropagation();
      setDragOver(true);
    }
  };

  const handleDragLeave = () => {
    if (dragOver) setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!onDropVideo) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const file = Array.from(e.dataTransfer.files).find((f) =>
      f.type.startsWith('video/')
    );
    if (file) {
      setVideoFailed(false);
      onDropVideo(file);
    }
  };

  return (
    <div
      data-video-container="true"
      data-figure={config.figureNumber}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative h-full w-full overflow-hidden bg-[#181410] ${
        dragOver ? 'ring-2 ring-inset ring-[#D8B064]' : ''
      } ${playing ? '' : 'paused-motion'} ${className}`}
    >
      {/* Native looping <video> slot for Harry Potter living newspaper clips */}
      {activeVideoSrc ? (
        <video
          key={activeVideoSrc}
          poster={config.src}
          autoPlay={playing}
          loop
          muted
          playsInline
          preload="auto"
          onError={() => setVideoFailed(true)}
          className="h-full w-full object-cover select-none"
          style={{
            objectPosition: config.objectPosition,
            filter: GRADE_FILTERS[config.grade],
          }}
        >
          <source src={activeVideoSrc} type={config.videoType ?? 'video/mp4'} />
        </video>
      ) : imgFailed ? (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#2B231B] to-[#14110D] text-[#E6DCCB]">
          <span className="font-display text-sm tracking-wide">{config.figureNumber}</span>
        </div>
      ) : (
        <div
          className="h-full w-full overflow-hidden"
          style={{
            transform: config.zoomBase > 1.01 ? `scale(${config.zoomBase})` : undefined,
          }}
        >
          <img
            src={config.src}
            alt={config.alt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover select-none ${MOTION_CLASS[config.motion]}`}
            style={{
              objectPosition: config.objectPosition,
              filter: GRADE_FILTERS[config.grade],
            }}
            draggable={false}
          />
        </div>
      )}

      {/* Subtle living light & archival depth overlays */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${
          config.effect === 'candle' ? 'anim-flicker' : ''
        }`}
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, transparent 52%, rgba(14, 10, 6, 0.38) 100%)',
        }}
      />

      <div
        aria-hidden="true"
        className="anim-light-sweep pointer-events-none absolute inset-y-0 w-2/5"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(255, 240, 206, 0.19), transparent)',
        }}
      />

      {(config.effect === 'steam' || config.effect === 'mist') && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="anim-steam-1 absolute bottom-0 left-[20%] h-[70%] w-[54%] rounded-full blur-2xl"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 246, 228, 0.3) 0%, transparent 72%)',
            }}
          />
          <div
            className="anim-steam-2 absolute bottom-0 right-[16%] h-[62%] w-[48%] rounded-full blur-2xl"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 238, 206, 0.24) 0%, transparent 70%)',
            }}
          />
        </div>
      )}

      {config.effect === 'clockwork' && (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="anim-gear-spin pointer-events-none absolute -right-10 -top-10 h-32 w-32 opacity-[0.16] mix-blend-screen"
        >
          <circle cx="60" cy="60" r="46" fill="none" stroke="#F5D996" strokeWidth="0.9" strokeDasharray="3 5" />
          <circle cx="60" cy="60" r="34" fill="none" stroke="#F5D996" strokeWidth="0.6" />
          <line x1="60" y1="8" x2="60" y2="24" stroke="#F5D996" strokeWidth="0.8" />
          <line x1="60" y1="96" x2="60" y2="112" stroke="#F5D996" strokeWidth="0.8" />
          <line x1="8" y1="60" x2="24" y2="60" stroke="#F5D996" strokeWidth="0.8" />
          <line x1="96" y1="60" x2="112" y2="60" stroke="#F5D996" strokeWidth="0.8" />
        </svg>
      )}

      {(config.effect === 'dust' || config.effect === 'shimmer') && (
        <div
          aria-hidden="true"
          className="anim-flicker pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 22% 30%, rgba(255,228,166,0.65) 0.8px, transparent 1.8px), radial-gradient(circle at 74% 62%, rgba(255,228,166,0.55) 1px, transparent 2px), radial-gradient(circle at 58% 24%, rgba(255,228,166,0.45) 0.8px, transparent 1.6px)',
          }}
        />
      )}

      <div aria-hidden="true" className="paper-grain-overlay absolute inset-0 opacity-50" />
    </div>
  );
}
