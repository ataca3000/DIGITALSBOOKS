import React, { useEffect, useMemo, useState } from 'react';
import type { MagicEffectId } from '../types/canvasEditor';

interface MagicEffectsOverlayProps {
  effect: MagicEffectId;
  /** Incrementing token triggers a fresh burst of particles */
  triggerKey: number;
}

interface ParticleSpec {
  id: number;
  leftPct: number;
  topPct: number;
  size: number;
  delayMs: number;
  durationMs: number;
  color: string;
  dx1: number;
  dy1: number;
  dx2: number;
  dy2: number;
  dx3: number;
  dy3: number;
}

const BUTTERFLY_COLORS = ['#F2D794', '#E8B86D', '#FBF1DC', '#DF8A6C', '#E6C57A'];
const SPARKLE_COLORS = ['#FFF6D6', '#F2D794', '#E8C068', '#FFFFFF', '#E5B25D'];
const PETAL_COLORS = ['#F4C7C3', '#E8A598', '#FBF2E6', '#D98E73', '#F2D4C2'];
const CONFETTI_COLORS = ['#F2D794', '#D86A5E', '#7FA88C', '#E9C46A', '#F4EFE6', '#8AB4F8'];

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export const MagicEffectsOverlay: React.FC<MagicEffectsOverlayProps> = ({
  effect,
  triggerKey,
}) => {
  const [visibleKey, setVisibleKey] = useState<number>(0);

  useEffect(() => {
    if (triggerKey === 0 || effect === 'none') return;
    setVisibleKey(triggerKey);
    const timer = window.setTimeout(() => {
      setVisibleKey((prev) => (prev === triggerKey ? 0 : prev));
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [triggerKey, effect]);

  const particles = useMemo<ParticleSpec[]>(() => {
    if (visibleKey === 0 || effect === 'none') return [];
    const rand = seededRandom(visibleKey * 97 + effect.length * 13);
    const count =
      effect === 'butterflies'
        ? 9
        : effect === 'sparkles'
          ? 24
          : effect === 'petals'
            ? 16
            : effect === 'fireflies'
              ? 18
              : 26;

    const palette =
      effect === 'butterflies'
        ? BUTTERFLY_COLORS
        : effect === 'petals'
          ? PETAL_COLORS
          : effect === 'confetti'
            ? CONFETTI_COLORS
            : SPARKLE_COLORS;

    return Array.from({ length: count }, (_, idx) => {
      const dir = rand() > 0.5 ? 1 : -1;
      return {
        id: idx,
        leftPct: effect === 'confetti' ? 28 + rand() * 44 : 12 + rand() * 76,
        topPct:
          effect === 'petals'
            ? -4 + rand() * 18
            : effect === 'confetti'
              ? 36 + rand() * 28
              : 32 + rand() * 52,
        size:
          effect === 'butterflies'
            ? 18 + rand() * 16
            : effect === 'petals'
              ? 10 + rand() * 10
              : effect === 'fireflies'
                ? 6 + rand() * 7
                : 8 + rand() * 12,
        delayMs: Math.round(rand() * 480),
        durationMs:
          effect === 'butterflies'
            ? Math.round(2100 + rand() * 900)
            : effect === 'petals'
              ? Math.round(2200 + rand() * 950)
              : Math.round(1400 + rand() * 900),
        color: palette[idx % palette.length],
        dx1: Math.round(dir * (28 + rand() * 56)),
        dy1: Math.round(-(55 + rand() * 85)),
        dx2: Math.round(-dir * (18 + rand() * 70)),
        dy2: Math.round(-(120 + rand() * 110)),
        dx3: Math.round(dir * (45 + rand() * 120)),
        dy3: Math.round(-(180 + rand() * 140)),
      };
    });
  }, [visibleKey, effect]);

  if (visibleKey === 0 || effect === 'none' || particles.length === 0) {
    return null;
  }

  return (
    <div
      key={visibleKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-50 overflow-hidden"
    >
      {particles.map((p) => {
        const cssVars = {
          left: `${p.leftPct}%`,
          top: `${p.topPct}%`,
          width: `${p.size}px`,
          height: `${p.size}px`,
          animationDelay: `${p.delayMs}ms`,
          animationDuration: `${p.durationMs}ms`,
          animationFillMode: 'both' as const,
          '--dx': `${p.dx3}px`,
          '--dy': `${p.dy2}px`,
          '--dx1': `${p.dx1}px`,
          '--dy1': `${p.dy1}px`,
          '--dx2': `${p.dx2}px`,
          '--dy2': `${p.dy2}px`,
          '--dx3': `${p.dx3}px`,
          '--dy3': `${p.dy3}px`,
        } as React.CSSProperties;

        if (effect === 'butterflies') {
          return (
            <div
              key={p.id}
              style={{
                ...cssVars,
                position: 'absolute',
                animationName: 'magic-butterfly-flight',
                animationTimingFunction: 'ease-in-out',
              }}
            >
              <svg
                viewBox="0 0 36 28"
                className="h-full w-full drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
                style={{
                  animation: `magic-wing-flap ${220 + (p.id % 4) * 35}ms ease-in-out infinite`,
                }}
              >
                <path
                  d="M18 14 C12 4, 2 2, 3 12 C4 18, 12 18, 18 15 Z"
                  fill={p.color}
                  opacity="0.95"
                />
                <path
                  d="M18 14 C24 4, 34 2, 33 12 C32 18, 24 18, 18 15 Z"
                  fill={p.color}
                  opacity="0.95"
                />
                <path
                  d="M18 15 C12 17, 6 22, 9 25 C12 27, 16 23, 18 16 Z"
                  fill={p.color}
                  opacity="0.8"
                />
                <path
                  d="M18 15 C24 17, 30 22, 27 25 C24 27, 20 23, 18 16 Z"
                  fill={p.color}
                  opacity="0.8"
                />
                <line x1="18" y1="8" x2="18" y2="21" stroke="#3D2B1F" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </div>
          );
        }

        if (effect === 'sparkles' || effect === 'confetti') {
          return (
            <div
              key={p.id}
              style={{
                ...cssVars,
                position: 'absolute',
                animationName: effect === 'confetti' ? 'magic-confetti-pop' : 'magic-sparkle-rise',
                animationTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-full w-full"
                style={{ filter: `drop-shadow(0 0 6px ${p.color})` }}
              >
                <path
                  d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4 Z"
                  fill={p.color}
                />
              </svg>
            </div>
          );
        }

        if (effect === 'petals') {
          return (
            <div
              key={p.id}
              style={{
                ...cssVars,
                position: 'absolute',
                backgroundColor: p.color,
                borderRadius: '80% 0% 80% 0%',
                opacity: 0.9,
                animationName: 'magic-petal-drift',
                animationTimingFunction: 'ease-in-out',
                boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
              }}
            />
          );
        }

        // Fireflies
        return (
          <div
            key={p.id}
            style={{
              ...cssVars,
              position: 'absolute',
              borderRadius: '9999px',
              backgroundColor: p.color,
              boxShadow: `0 0 12px 4px ${p.color}AA`,
              animationName: 'magic-firefly-pulse',
              animationTimingFunction: 'ease-in-out',
            }}
          />
        );
      })}
    </div>
  );
};
