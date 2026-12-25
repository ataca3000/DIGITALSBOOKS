import { useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Check, Link2, Volume2, VolumeX } from 'lucide-react';
import { CATALOG_PAGES, TOTAL_PAGES } from '../data/catalogData';

export type BookViewMode = 'left' | 'spread' | 'right';

interface ViewModeToggleProps {
  mode: BookViewMode;
  currentPage: number;
  bookmarkPage: number | null;
  muted: boolean;
  isNarrow: boolean;
  onChangeMode: (next: BookViewMode) => void;
  onToggleMute: () => void;
  onSaveBookmark: (page: number) => void;
  onJumpToPage: (page: number) => void;
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

export function ViewModeToggle({
  mode,
  currentPage,
  bookmarkPage,
  muted,
  isNarrow,
  onChangeMode,
  onToggleMute,
  onSaveBookmark,
  onJumpToPage,
}: ViewModeToggleProps) {
  const [indexOpen, setIndexOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const chapters = useMemo(() => {
    const seen = new Set<number>();
    const list: Array<{ index: number; title: string; startPage: number }> = [];
    for (const p of CATALOG_PAGES) {
      if (p.chapterIndex > 0 && !seen.has(p.chapterIndex)) {
        seen.add(p.chapterIndex);
        list.push({
          index: p.chapterIndex,
          title: p.chapterTitle,
          startPage: p.pageNumber,
        });
      }
    }
    return list;
  }, []);

  useEffect(() => {
    if (!indexOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIndexOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIndexOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [indexOpen]);

  const handleCopyShareLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?page=${currentPage}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // silently ignore clipboard permission denials
    }
  };

  const viewOptions: Array<{
    id: BookViewMode;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'left',
      label: 'Vista izquierda',
      icon: (
        <svg viewBox="0 0 24 18" className="h-3.5 w-4" fill="none" aria-hidden="true">
          <path
            d="M2 3.2C5.2 2.4 8.6 2.8 11.4 4.2V15.4C8.6 14 5.2 13.6 2 14.4V3.2Z"
            fill="currentColor"
            fillOpacity={mode === 'left' ? 0.92 : 0.45}
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M22 3.2C18.8 2.4 15.4 2.8 12.6 4.2V15.4C15.4 14 18.8 13.6 22 14.4V3.2Z"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeOpacity="0.32"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      id: 'spread',
      label: 'Libro abierto (ambas páginas)',
      icon: (
        <svg viewBox="0 0 24 18" className="h-3.5 w-4" fill="none" aria-hidden="true">
          <path
            d="M2 3.2C5.2 2.4 8.6 2.8 11.4 4.2V15.4C8.6 14 5.2 13.6 2 14.4V3.2Z"
            fill="currentColor"
            fillOpacity={mode === 'spread' ? 0.86 : 0.25}
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M22 3.2C18.8 2.4 15.4 2.8 12.6 4.2V15.4C15.4 14 18.8 13.6 22 14.4V3.2Z"
            fill="currentColor"
            fillOpacity={mode === 'spread' ? 0.86 : 0.25}
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      id: 'right',
      label: 'Vista derecha',
      icon: (
        <svg viewBox="0 0 24 18" className="h-3.5 w-4" fill="none" aria-hidden="true">
          <path
            d="M2 3.2C5.2 2.4 8.6 2.8 11.4 4.2V15.4C8.6 14 5.2 13.6 2 14.4V3.2Z"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeOpacity="0.32"
            strokeLinejoin="round"
          />
          <path
            d="M22 3.2C18.8 2.4 15.4 2.8 12.6 4.2V15.4C15.4 14 18.8 13.6 22 14.4V3.2Z"
            fill="currentColor"
            fillOpacity={mode === 'right' ? 0.92 : 0.45}
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
  ];

  const isBookmarkedHere = bookmarkPage === currentPage;

  return (
    <div ref={containerRef} className="fixed bottom-3 right-3 z-30 flex flex-col items-end gap-2">
      {/* Compact chapter index & bookmark ribbon popover */}
      {indexOpen && (
        <div
          role="menu"
          aria-label="Índice y marcador"
          className="editorial-scroll w-64 max-h-[70vh] overflow-y-auto border border-[#C8A464]/35 bg-[#16120E]/96 p-3 text-[#EFE7D8] shadow-2xl backdrop-blur-md"
        >
          <div className="mb-2 flex items-center justify-between border-b border-[#F4EFE6]/12 pb-2">
            <span className="font-mono text-[9.5px] tracking-[0.18em] uppercase text-[#D8B064]">
              Índice · pág. {currentPage}/{TOTAL_PAGES}
            </span>
            <button
              type="button"
              onClick={() => onSaveBookmark(currentPage)}
              className={`font-mono text-[9.5px] transition-colors ${
                isBookmarkedHere
                  ? 'text-[#E6C57A]'
                  : 'text-[#B8A994] hover:text-[#E6C57A]'
              }`}
            >
              {isBookmarkedHere ? 'Listón aquí' : 'Poner listón'}
            </button>
          </div>

          {bookmarkPage && bookmarkPage > 1 && bookmarkPage !== currentPage && (
            <button
              type="button"
              onClick={() => {
                onJumpToPage(bookmarkPage);
                setIndexOpen(false);
              }}
              className="mb-2 flex w-full items-center justify-between border border-[#8B261D]/55 bg-[#8B261D]/20 px-2.5 py-1.5 text-left font-serif text-xs text-[#F4E6C8] hover:bg-[#8B261D]/35"
            >
              <span className="inline-flex items-center gap-1.5">
                <Bookmark className="h-3 w-3 fill-current text-[#E6C57A]" />
                <span>Retomar lectura</span>
              </span>
              <span className="font-mono text-[10px] tabular-nums text-[#E6C57A]">
                p. {bookmarkPage}
              </span>
            </button>
          )}

          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                onJumpToPage(1);
                setIndexOpen(false);
              }}
              className="flex w-full items-center justify-between px-2 py-1.5 text-left font-serif text-xs text-[#D8CCB8] hover:bg-[#F4EFE6]/8 hover:text-[#FBF7F0]"
            >
              <span>Portada</span>
              <span className="font-mono text-[10px] tabular-nums text-[#9E907C]">1</span>
            </button>

            {chapters.map((ch) => (
              <button
                key={ch.index}
                type="button"
                onClick={() => {
                  onJumpToPage(ch.startPage);
                  setIndexOpen(false);
                }}
                className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left font-serif text-xs text-[#D8CCB8] hover:bg-[#F4EFE6]/8 hover:text-[#FBF7F0]"
              >
                <span className="truncate">
                  <span className="mr-1.5 font-mono text-[9.5px] text-[#C8A464]">
                    {ROMAN[ch.index] ?? ch.index}
                  </span>
                  {ch.title}
                </span>
                <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#9E907C]">
                  {ch.startPage}
                </span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                onJumpToPage(TOTAL_PAGES);
                setIndexOpen(false);
              }}
              className="flex w-full items-center justify-between px-2 py-1.5 text-left font-serif text-xs text-[#D8CCB8] hover:bg-[#F4EFE6]/8 hover:text-[#FBF7F0]"
            >
              <span>Colofón y firma</span>
              <span className="font-mono text-[10px] tabular-nums text-[#9E907C]">
                {TOTAL_PAGES}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Whisper-quiet discreet corner strip */}
      <div
        role="group"
        aria-label="Controles discretos de lectura"
        className={`flex items-center gap-0.5 rounded-full border border-[#F4EFE6]/16 bg-[#14110E]/68 p-1 backdrop-blur-sm transition-opacity duration-200 ${
          indexOpen ? 'opacity-100' : 'opacity-45 hover:opacity-100 focus-within:opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={() => setIndexOpen((v) => !v)}
          aria-label="Índice y listón separador"
          aria-expanded={indexOpen}
          title="Índice y listón separador"
          className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
            indexOpen || bookmarkPage
              ? 'text-[#E6C57A] hover:bg-[#F4EFE6]/8'
              : 'text-[#C8B9A2]/75 hover:bg-[#F4EFE6]/8 hover:text-[#F4EFE6]'
          }`}
        >
          <Bookmark
            className="h-3.5 w-3.5"
            fill={bookmarkPage === currentPage ? 'currentColor' : 'none'}
          />
        </button>

        <button
          type="button"
          onClick={handleCopyShareLink}
          aria-label="Copiar enlace directo a esta página"
          title={copied ? 'Enlace copiado' : `Copiar enlace a pág. ${currentPage}`}
          className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
            copied
              ? 'text-[#8CC09C]'
              : 'text-[#C8B9A2]/75 hover:bg-[#F4EFE6]/8 hover:text-[#F4EFE6]'
          }`}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Activar sonido de páginas' : 'Silenciar sonido'}
          title={muted ? 'Activar sonido' : 'Silenciar sonido'}
          className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
            muted
              ? 'text-[#E08378] hover:bg-[#F4EFE6]/8'
              : 'text-[#C8B9A2]/75 hover:bg-[#F4EFE6]/8 hover:text-[#F4EFE6]'
          }`}
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>

        {!isNarrow && (
          <>
            <span aria-hidden="true" className="mx-0.5 h-3.5 w-px bg-[#F4EFE6]/16" />
            {viewOptions.map((opt) => {
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeMode(opt.id)}
                  aria-label={opt.label}
                  aria-pressed={active}
                  title={opt.label}
                  className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                    active
                      ? 'bg-[#D8B064]/20 text-[#E6C57A]'
                      : 'text-[#C8B9A2]/75 hover:bg-[#F4EFE6]/8 hover:text-[#F4EFE6]'
                  }`}
                >
                  {opt.icon}
                </button>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
