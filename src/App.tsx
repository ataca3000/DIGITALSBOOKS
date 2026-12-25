import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { TOTAL_PAGES, getSpreadPages, pageToSpread } from './data/catalogData';
import type {
  BookSettings,
  CanvasMap,
  MagicEffectId,
  PageCanvasData,
  QuizSolvedMap,
  ReaderNotesMap,
} from './types/canvasEditor';
import {
  getMediaBlobUrl,
  loadBookSettings,
  loadCanvasMap,
  loadEditorPin,
  loadQuizSolved,
  loadReaderNotes,
  loadReaderUnlocked,
  saveBookSettings,
  saveCanvasMap,
  saveQuizSolved,
  saveReaderNotes,
  saveReaderUnlocked,
} from './utils/canvasStorage';
import { checkPlayBillingEntitlement, purchaseViaPlayBilling } from './utils/playBilling';
import { soundEngine } from './utils/soundEngine';
import { Flipbook3D } from './components/Flipbook3D';
import { CanvasEditorOverlay } from './components/CanvasEditorOverlay';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ViewModeToggle, type BookViewMode } from './components/ViewModeToggle';

const VIEW_MODE_KEY = 'digital_and_books_view_mode_v1';
const BOOKMARK_KEY = 'digital_and_books_bookmark_v1';

function loadViewMode(): BookViewMode {
  try {
    const saved = localStorage.getItem(VIEW_MODE_KEY);
    if (saved === 'left' || saved === 'right' || saved === 'spread') return saved;
  } catch {
    // ignore storage errors
  }
  return 'spread';
}

function loadBookmarkPage(): number | null {
  try {
    const raw = Number(localStorage.getItem(BOOKMARK_KEY) ?? '');
    if (Number.isFinite(raw) && raw >= 1 && raw <= TOTAL_PAGES) return Math.round(raw);
  } catch {
    // ignore
  }
  return null;
}

function readInitialPage(): number {
  if (typeof window === 'undefined') return 1;
  const params = new URLSearchParams(window.location.search);
  const raw = Number(params.get('page') ?? '1');
  if (Number.isFinite(raw) && raw >= 1 && raw <= TOTAL_PAGES) {
    return Math.round(raw);
  }
  return 1;
}

export default function App() {
  const [initialPage] = useState<number>(() => readInitialPage());
  const [spreadIndex, setSpreadIndex] = useState<number>(() => pageToSpread(initialPage));
  const [singlePageNumber, setSinglePageNumber] = useState<number>(initialPage);
  const [isNarrow, setIsNarrow] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 860 : false
  );
  const [viewMode, setViewMode] = useState<BookViewMode>(() => loadViewMode());
  const [bookmarkPage, setBookmarkPage] = useState<number | null>(() => loadBookmarkPage());
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [customVideos, setCustomVideos] = useState<Record<number, string>>({});

  // Persistent book customization & optional Stripe reader unlock state
  const [canvasMap, setCanvasMap] = useState<CanvasMap>(() => loadCanvasMap());
  const [readerNotes, setReaderNotes] = useState<ReaderNotesMap>(() => loadReaderNotes());
  const [quizSolved, setQuizSolved] = useState<QuizSolvedMap>(() => loadQuizSolved());
  const [magicBurst, setMagicBurst] = useState<{ effect: MagicEffectId; key: number } | null>(null);
  const [bookSettings, setBookSettings] = useState<BookSettings>(() => loadBookSettings());
  const [readerUnlocked, setReaderUnlocked] = useState<boolean>(() => loadReaderUnlocked());
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});
  const [editorPin, setEditorPin] = useState<string>(() => loadEditorPin());

  // PIN gate opened exclusively from Page 50's permanent padlock (disabled when sealed!)
  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);

  useEffect(() => {
    saveCanvasMap(canvasMap);
  }, [canvasMap]);

  useEffect(() => {
    saveReaderNotes(readerNotes);
  }, [readerNotes]);

  useEffect(() => {
    saveQuizSolved(quizSolved);
  }, [quizSolved]);

  useEffect(() => {
    saveBookSettings(bookSettings);
  }, [bookSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_MODE_KEY, viewMode);
    } catch {
      // ignore
    }
  }, [viewMode]);

  // Verify existing Google Play Billing purchase when running inside Play Store TWA
  useEffect(() => {
    if (!bookSettings.enablePaywall || bookSettings.billingProvider !== 'play-billing') return;
    if (!bookSettings.playBillingSku.trim()) return;
    let active = true;
    checkPlayBillingEntitlement(bookSettings.playBillingSku).then((owned) => {
      if (active && owned) {
        setReaderUnlocked(true);
        saveReaderUnlocked(true);
      }
    });
    return () => {
      active = false;
    };
  }, [bookSettings.enablePaywall, bookSettings.billingProvider, bookSettings.playBillingSku]);

  // Hydrate uploaded images/videos stored in IndexedDB
  useEffect(() => {
    let active = true;
    const ids = new Set<string>();
    Object.values(canvasMap).forEach((pageData) => {
      pageData.elements.forEach((el) => {
        if (el.mediaId) ids.add(el.mediaId);
      });
    });

    ids.forEach((id) => {
      if (mediaUrls[id]) return;
      getMediaBlobUrl(id).then((url) => {
        if (active && url) {
          setMediaUrls((prev) => ({ ...prev, [id]: url }));
        }
      });
    });

    return () => {
      active = false;
    };
  }, [canvasMap, mediaUrls]);

  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 860);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleDropVideo = useCallback((pageNumber: number, file: File) => {
    const objectUrl = URL.createObjectURL(file);
    setCustomVideos((prev) => ({
      ...prev,
      [pageNumber]: objectUrl,
    }));
  }, []);

  const handleUpdatePage = useCallback((pageNumber: number, data: PageCanvasData) => {
    setCanvasMap((prev) => ({
      ...prev,
      [pageNumber]: data,
    }));
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<BookSettings>) => {
    setBookSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleToggleReaderUnlocked = useCallback((unlocked: boolean) => {
    setReaderUnlocked(unlocked);
    saveReaderUnlocked(unlocked);
  }, []);

  const handleUnlockWithCode = useCallback(
    (code: string) => {
      if (
        code.trim().toLowerCase() === bookSettings.unlockAccessCode.trim().toLowerCase() &&
        bookSettings.unlockAccessCode.trim().length > 0
      ) {
        handleToggleReaderUnlocked(true);
        return true;
      }
      return false;
    },
    [bookSettings.unlockAccessCode, handleToggleReaderUnlocked]
  );

  const handleUpdateReaderNote = useCallback((noteKey: string, value: string) => {
    setReaderNotes((prev) => ({
      ...prev,
      [noteKey]: value,
    }));
  }, []);

  const handleTriggerMagic = useCallback((effect: MagicEffectId) => {
    if (effect === 'none') return;
    setMagicBurst((prev) => ({
      effect,
      key: (prev?.key ?? 0) + 1,
    }));
  }, []);

  const handleSolveQuiz = useCallback((quizKey: string) => {
    setQuizSolved((prev) => ({
      ...prev,
      [quizKey]: true,
    }));
    handleTriggerMagic('confetti');
  }, [handleTriggerMagic]);

  const handleApplyTemplate = useCallback(
    (nextSettings: Partial<BookSettings>, nextCanvasMap: CanvasMap) => {
      setBookSettings((prev) => ({ ...prev, ...nextSettings }));
      setCanvasMap(nextCanvasMap);
    },
    []
  );

  const handlePurchasePlayBilling = useCallback(async (): Promise<string | null> => {
    const result = await purchaseViaPlayBilling(bookSettings.playBillingSku);
    if (result.ok) {
      handleToggleReaderUnlocked(true);
      return null;
    }
    return result.message ?? null;
  }, [bookSettings.playBillingSku, handleToggleReaderUnlocked]);

  const handleSealBook = useCallback(() => {
    const today = new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    setBookSettings((prev) => ({
      ...prev,
      isSealed: true,
      sealedDate: prev.sealedDate || today,
    }));
    setEditorOpen(false);
    setPinDialogOpen(false);
  }, []);

  const handleRegisterMedia = useCallback((id: string, url: string) => {
    setMediaUrls((prev) => ({ ...prev, [id]: url }));
  }, []);

  const effectiveSingleMode = isNarrow || viewMode !== 'spread';

  const handleSpreadChange = useCallback((nextSpread: number) => {
    setSpreadIndex(nextSpread);
    const [left, right] = getSpreadPages(nextSpread);
    const syncedPage = (left ?? right)?.pageNumber;
    if (syncedPage) setSinglePageNumber(syncedPage);
  }, []);

  const handleSinglePageChange = useCallback((nextPage: number) => {
    setSinglePageNumber(nextPage);
    setSpreadIndex(pageToSpread(nextPage));
  }, []);

  const handleViewModeChange = useCallback(
    (nextMode: BookViewMode) => {
      if (nextMode === 'spread') {
        setSpreadIndex(pageToSpread(singlePageNumber));
        setViewMode('spread');
        return;
      }
      const targetSpread = effectiveSingleMode ? pageToSpread(singlePageNumber) : spreadIndex;
      const [leftPage, rightPage] = getSpreadPages(targetSpread);
      const picked =
        nextMode === 'left'
          ? (leftPage ?? rightPage)?.pageNumber ?? 1
          : (rightPage ?? leftPage)?.pageNumber ?? 1;
      setSinglePageNumber(picked);
      setSpreadIndex(pageToSpread(picked));
      setViewMode(nextMode);
    },
    [effectiveSingleMode, singlePageNumber, spreadIndex]
  );

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleSaveBookmark = useCallback((pageNum: number) => {
    setBookmarkPage(pageNum);
    try {
      localStorage.setItem(BOOKMARK_KEY, String(pageNum));
    } catch {
      // ignore
    }
  }, []);

  const handleJumpToPage = useCallback((pageNum: number) => {
    const clamped = Math.max(1, Math.min(TOTAL_PAGES, Math.round(pageNum)));
    setSinglePageNumber(clamped);
    setSpreadIndex(pageToSpread(clamped));
  }, []);

  const currentPageNumber = useMemo(() => {
    if (effectiveSingleMode) return singlePageNumber;
    const [left, right] = getSpreadPages(spreadIndex);
    return (left ?? right)?.pageNumber ?? 1;
  }, [effectiveSingleMode, singlePageNumber, spreadIndex]);

  const handleOpenLock = useCallback(() => {
    if (bookSettings.isSealed) return;
    setPinInput('');
    setPinError(false);
    setPinDialogOpen(true);
  }, [bookSettings.isSealed]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === editorPin) {
      setPinError(false);
      setPinInput('');
      setPinDialogOpen(false);
      setEditorOpen(true);
    } else {
      setPinError(true);
    }
  };

  return (
    <main className="walnut-desk-bg relative flex h-screen w-screen items-center justify-center overflow-hidden">
      {/* Pages 1–49 stay 100% pure fullscreen — padlock lives ONLY permanently on Page 50 */}
      <Flipbook3D
        spreadIndex={spreadIndex}
        singlePageNumber={singlePageNumber}
        isSingleMode={effectiveSingleMode}
        focusSide={isNarrow ? 'spread' : viewMode}
        customVideos={customVideos}
        canvasMap={canvasMap}
        mediaUrls={mediaUrls}
        readerNotes={readerNotes}
        quizSolved={quizSolved}
        magicBurst={magicBurst}
        bookSettings={bookSettings}
        readerUnlocked={readerUnlocked}
        keyboardEnabled={!editorOpen && !pinDialogOpen}
        onSpreadChange={handleSpreadChange}
        onSinglePageChange={handleSinglePageChange}
        onDropVideo={handleDropVideo}
        onOpenLock={handleOpenLock}
        onUnlockWithCode={handleUnlockWithCode}
        onUpdateReaderNote={handleUpdateReaderNote}
        onSolveQuiz={handleSolveQuiz}
        onTriggerMagic={handleTriggerMagic}
        onPurchasePlayBilling={handlePurchasePlayBilling}
      />

      {!editorOpen && !pinDialogOpen && (
        <ViewModeToggle
          mode={viewMode}
          currentPage={currentPageNumber}
          bookmarkPage={bookmarkPage}
          muted={muted}
          isNarrow={isNarrow}
          onChangeMode={handleViewModeChange}
          onToggleMute={handleToggleMute}
          onSaveBookmark={handleSaveBookmark}
          onJumpToPage={handleJumpToPage}
        />
      )}

      {/* PIN Gate opened exclusively from Page 50 */}
      {pinDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C0907]/72 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Acceso al estudio de personalización"
          onClick={() => setPinDialogOpen(false)}
        >
          <form
            onSubmit={handlePinSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[270px] border border-[#C8A464]/35 bg-[#1A1511] p-5 text-[#F4EFE6] shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-[#D8B064]" />
                <span className="font-mono text-[11px] tracking-wider text-[#E6C57A]">
                  Digital & Books
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPinDialogOpen(false)}
                aria-label="Cerrar"
                className="text-[#9E907C] hover:text-[#F4EFE6]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <input
              type="password"
              autoFocus
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                if (pinError) setPinError(false);
              }}
              placeholder="Clave"
              className={`w-full border bg-[#120F0C] px-3 py-2 text-center font-mono text-sm tracking-[0.35em] text-[#F4EFE6] focus:outline-none ${
                pinError
                  ? 'border-[#C44536]'
                  : 'border-[#F4EFE6]/20 focus:border-[#D8B064]'
              }`}
            />

            {pinError ? (
              <p className="mt-1.5 text-center font-mono text-[10px] text-[#E08378]">
                Clave incorrecta
              </p>
            ) : (
              <p className="mt-1.5 text-center font-mono text-[10px] text-[#8E8170]">
                Clave inicial: 1234
              </p>
            )}

            <button
              type="submit"
              className="mt-3.5 w-full bg-[#8B261D] py-2 font-mono text-xs text-[#FBF7F0] transition-colors hover:bg-[#6E1C15]"
            >
              Entrar
            </button>
          </form>
        </div>
      )}

      {/* Personalization Studio (contains Guide, Canvas, Leather Covers, Copyright, Stripe & Sponsors) */}
      <CanvasEditorOverlay
        open={editorOpen}
        initialPageNumber={currentPageNumber}
        canvasMap={canvasMap}
        mediaUrls={mediaUrls}
        customVideos={customVideos}
        bookSettings={bookSettings}
        readerUnlocked={readerUnlocked}
        currentPin={editorPin}
        onPinChange={setEditorPin}
        onUpdateSettings={handleUpdateSettings}
        onToggleReaderUnlocked={handleToggleReaderUnlocked}
        onUpdatePage={handleUpdatePage}
        onRegisterMedia={handleRegisterMedia}
        onDropVideo={handleDropVideo}
        onSealBook={handleSealBook}
        onApplyTemplate={handleApplyTemplate}
        onClose={() => setEditorOpen(false)}
      />

      <OfflineIndicator />
    </main>
  );
}
