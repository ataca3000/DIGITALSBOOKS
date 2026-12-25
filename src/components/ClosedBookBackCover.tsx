import { ExternalLink, RotateCw } from 'lucide-react';
import { COVER_THEMES, type BookSettings } from '../types/canvasEditor';

interface ClosedBookBackCoverProps {
  bookSettings: BookSettings;
  onFlipToFront?: () => void;
  showFlipButton?: boolean;
}

export function ClosedBookBackCover({
  bookSettings,
  onFlipToFront,
  showFlipButton = true,
}: ClosedBookBackCoverProps) {
  const theme =
    COVER_THEMES.find((t) => t.id === bookSettings.coverTheme) ?? COVER_THEMES[0];
  const isMagazine = bookSettings.coverTheme === 'revista';
  const isLight = theme.id === 'lino-marfil' && !isMagazine;

  const safeUrl = (() => {
    const raw = bookSettings.backCoverUrl.trim();
    if (!raw) return '';
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
    } catch {
      return '';
    }
  })();

  const textColor = isMagazine ? '#F9F5EE' : theme.foilColor;
  const mutedColor = isMagazine ? '#DDD1BC' : theme.mutedColor;
  const borderColor = isMagazine ? 'rgba(249,245,238,0.28)' : theme.borderColor;

  return (
    <article
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden px-7 py-7 text-center select-none sm:px-10 sm:py-9 ${
        isMagazine ? 'bg-[#181410]' : theme.surfaceClass
      }`}
      style={{ containerType: 'inline-size', color: textColor }}
    >
      {/* Binding spine crease along the right edge (back cover anatomy) */}
      <div
        aria-hidden="true"
        className="book-spine-crease pointer-events-none absolute inset-y-0 right-0 w-7 rotate-180 opacity-75"
      />
      {/* Blind-debossed double frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 border sm:inset-5"
        style={{ borderColor }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[22px] border border-dashed opacity-45 sm:inset-[27px]"
        style={{ borderColor }}
      />

      {/* Top badge */}
      <header className="relative z-10 flex flex-col items-center gap-2 pt-2">
        {bookSettings.backCoverBadge && (
          <p
            className="font-mono text-[9px] tracking-[0.26em] uppercase"
            style={{ color: mutedColor }}
          >
            {bookSettings.backCoverBadge}
          </p>
        )}
        <div
          aria-hidden="true"
          className="h-px w-12 opacity-60"
          style={{ backgroundColor: textColor }}
        />
      </header>

      {/* Author synopsis & emblem */}
      <div className="relative z-10 mx-auto flex max-w-[34ch] flex-1 flex-col items-center justify-center px-2">
        {bookSettings.showWaxSeal && (
          <div
            aria-hidden="true"
            className="wax-seal-badge mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-[#E5C37A]/55 font-display text-lg font-bold text-[#F2D794]"
          >
            {(bookSettings.authorName || 'D').slice(0, 1).toUpperCase()}
          </div>
        )}

        <h2
          className="font-display text-[clamp(1.35rem,2.6vw,2.1rem)] font-bold leading-snug"
          style={{
            textWrap: 'balance',
            textShadow: isLight ? 'none' : '0 2px 10px rgba(0,0,0,0.42)',
          }}
        >
          {bookSettings.backCoverHeading || bookSettings.bookTitle}
        </h2>

        <p
          className="mt-4 font-serif text-[clamp(0.76rem,1.25vw,0.92rem)] leading-relaxed"
          style={{ color: mutedColor }}
        >
          {bookSettings.backCoverSynopsis}
        </p>

        <p
          className="mt-4 font-mono text-[9px] tracking-[0.2em] uppercase opacity-80"
          style={{ color: textColor }}
        >
          {bookSettings.authorName} · {bookSettings.copyrightYear}
        </p>

        {safeUrl && (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="mt-5 inline-flex items-center gap-1.5 border px-4 py-1.5 font-mono text-[10px] tracking-wider uppercase transition-opacity hover:opacity-80"
            style={{ borderColor, color: textColor }}
          >
            <span>Visitar enlace</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      {/* Footer colophon + discreet flip-back trigger */}
      <footer className="relative z-10 flex flex-col items-center gap-3 pb-1">
        <div
          aria-hidden="true"
          className="h-px w-full max-w-[160px] opacity-30"
          style={{ backgroundColor: textColor }}
        />
        {bookSettings.backCoverFooter && (
          <p
            className="font-mono text-[8.5px] tracking-[0.18em] uppercase opacity-75"
            style={{ color: mutedColor }}
          >
            {bookSettings.backCoverFooter}
          </p>
        )}

        {showFlipButton && onFlipToFront && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onFlipToFront();
            }}
            className="inline-flex items-center gap-1.5 border px-3 py-1 font-mono text-[9.5px] tracking-wider uppercase opacity-85 transition-opacity hover:opacity-100"
            style={{ borderColor, color: textColor }}
          >
            <RotateCw className="h-3 w-3" />
            <span>Volver a portada</span>
          </button>
        )}
      </footer>
    </article>
  );
}
