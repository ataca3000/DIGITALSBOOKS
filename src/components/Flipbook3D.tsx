import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LockOpen, RotateCw } from 'lucide-react';
import {
  CATALOG_PAGES,
  TOTAL_PAGES,
  TOTAL_SPREADS,
  getSpreadPages,
  type CatalogPage,
} from '../data/catalogData';
import type {
  BookSettings,
  CanvasMap,
  MagicEffectId,
  QuizSolvedMap,
  ReaderNotesMap,
} from '../types/canvasEditor';
import { soundEngine } from '../utils/soundEngine';
import { CatalogPageView } from './CatalogPageView';
import { ClosedBookBackCover } from './ClosedBookBackCover';
import { MagicEffectsOverlay } from './MagicEffectsOverlay';

interface Flipbook3DProps {
  spreadIndex: number;
  singlePageNumber: number;
  isSingleMode: boolean;
  focusSide?: 'left' | 'right' | 'spread';
  customVideos: Record<number, string>;
  canvasMap: CanvasMap;
  mediaUrls: Record<string, string>;
  readerNotes: ReaderNotesMap;
  quizSolved: QuizSolvedMap;
  magicBurst?: { effect: MagicEffectId; key: number } | null;
  bookSettings: BookSettings;
  readerUnlocked: boolean;
  keyboardEnabled?: boolean;
  onSpreadChange: (nextSpread: number) => void;
  onSinglePageChange: (nextPage: number) => void;
  onDropVideo: (pageNumber: number, file: File) => void;
  onOpenLock: () => void;
  onUnlockWithCode: (code: string) => boolean;
  onUpdateReaderNote: (noteKey: string, value: string) => void;
  onSolveQuiz: (quizKey: string) => void;
  onTriggerMagic?: (effect: MagicEffectId) => void;
  onPurchasePlayBilling: () => Promise<string | null>;
}

interface FoldState {
  direction: 'forward' | 'backward';
  fromPos: number;
  toPos: number;
  progress: number; // 0 (flat) -> 1 (fully turned)
  cornerBias: number; // +1 bottom corner peel, -1 top corner peel, 0 flat edge
  dragging: boolean;
}

/**
 * Exact 2D crease geometry for a real physical magazine sheet folding along line A(xTop, 0) -> B(xBot, 1).
 * Works in normalized page coordinates [0..1] x [0..1], where x=0 is the spine and x=1 is the outer edge.
 * For backward turns (left page peeling rightwards), coordinates are mirrored horizontally at render time.
 */
function computeCreaseLines(progress: number, cornerBias: number) {
  const t = Math.max(0, Math.min(1, progress));
  const arc = Math.sin(t * Math.PI); // 0 at ends, 1 mid-turn

  // Diagonal slant gives the unmistakable organic feel of a real paper sheet lifting from a corner
  const slant = arc * 0.34 * cornerBias;
  const center = 1 - t;

  let xTop = center - slant;
  let xBot = center + slant;

  // Allow smooth entry/exit without snapping at endpoints
  xTop = Math.max(-0.08, Math.min(1.08, xTop));
  xBot = Math.max(-0.08, Math.min(1.08, xBot));

  // Clamp strictly at t=0 and t=1
  if (t <= 0.001) {
    xTop = 1;
    xBot = 1;
  } else if (t >= 0.999) {
    xTop = 0;
    xBot = 0;
  }

  return { xTop, xBot, arc };
}

/** Build CSS clip-path polygon strings for the unpeeled front region and peeled flap region */
function buildClipPolygons(xTop: number, xBot: number) {
  const topPct = (Math.max(0, Math.min(1, xTop)) * 100).toFixed(2);
  const botPct = (Math.max(0, Math.min(1, xBot)) * 100).toFixed(2);

  // Kept (flat) portion of the front page on the spine side [0..crease]
  const frontClip = `polygon(0% 0%, ${topPct}% 0%, ${botPct}% 100%, 0% 100%)`;

  // Peeled portion on the outer side [crease..100%]
  // Corresponding polygon on the mirrored back-face (x -> 100 - x)
  const backTopPct = (100 - Number(topPct)).toFixed(2);
  const backBotPct = (100 - Number(botPct)).toFixed(2);
  const backClip = `polygon(${backTopPct}% 0%, 100% 0%, 100% 100%, ${backBotPct}% 100%)`;

  // Shadow wedge clipped to the revealed underlying page region [crease..100%]
  const underClip = `polygon(${topPct}% 0%, 100% 0%, 100% 100%, ${botPct}% 100%)`;

  return { frontClip, backClip, underClip };
}

/** Build exact CSS matrix() reflection across line A(xTop*W, 0) -> B(xBot*W, H) */
function buildReflectionMatrix(xTop: number, xBot: number, W: number, H: number) {
  const ax = xTop * W;
  const ay = 0;
  const vx = (xBot - xTop) * W;
  const vy = H;
  const len = Math.hypot(vx, vy) || 1;
  const dx = vx / len;
  const dy = vy / len;

  const a = dx * dx - dy * dy;
  const b = 2 * dx * dy;
  const c = 2 * dx * dy;
  const d = dy * dy - dx * dx;
  const tx = ax - (a * ax + c * ay);
  const ty = ay - (b * ax + d * ay);

  // Combine with local horizontal mirror (x -> W - x) so the backface page reads left-to-right!
  // M_total = M_reflect * [ -1 0 W ; 0 1 0 ]
  const ma = -a;
  const mb = -b;
  const mc = c;
  const md = d;
  const mtx = a * W + tx;
  const mty = b * W + ty;

  const angleDeg = (Math.atan2(dx, dy) * 180) / Math.PI;
  return {
    matrix: `matrix(${ma.toFixed(5)}, ${mb.toFixed(5)}, ${mc.toFixed(5)}, ${md.toFixed(5)}, ${mtx.toFixed(2)}, ${mty.toFixed(2)})`,
    angleDeg,
    creaseXAtMid: ((xTop + xBot) * 0.5) * 100,
  };
}

export function Flipbook3D({
  spreadIndex,
  singlePageNumber,
  isSingleMode,
  focusSide = 'spread',
  customVideos,
  canvasMap,
  mediaUrls,
  readerNotes,
  quizSolved,
  magicBurst,
  bookSettings,
  readerUnlocked,
  keyboardEnabled = true,
  onSpreadChange,
  onSinglePageChange,
  onDropVideo,
  onOpenLock,
  onUnlockWithCode,
  onUpdateReaderNote,
  onSolveQuiz,
  onTriggerMagic,
  onPurchasePlayBilling,
}: Flipbook3DProps) {
  const bookRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<number | null>(null);
  const wheelLockRef = useRef(0);
  const closedSwipeStartXRef = useRef<number | null>(null);
  const lastDragRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const dragCtxRef = useRef<{
    direction: 'forward' | 'backward';
    startX: number;
    startY: number;
    startTime: number;
    cornerBias: number;
    pageWidth: number;
    pageHeight: number;
  } | null>(null);

  const [fold, setFold] = useState<FoldState | null>(null);
  const [hoverCorner, setHoverCorner] = useState<{ side: 'left' | 'right'; bias: number } | null>(
    null
  );
  const [pageSize, setPageSize] = useState({ w: 540, h: 720 });
  const [turnMagic, setTurnMagic] = useState<{ effect: MagicEffectId; key: number }>({
    effect: 'none',
    key: 0,
  });

  // Closed-book state: 3D flip to exterior back cover + physical brass/leather clasp
  const [isFlippedBack, setIsFlippedBack] = useState(false);
  const [isClaspOpen, setIsClaspOpen] = useState(false);
  const [claspTugKey, setClaspTugKey] = useState(0);

  const maxPos = isSingleMode ? TOTAL_PAGES - 1 : TOTAL_SPREADS - 1;
  const currentPos = isSingleMode ? singlePageNumber - 1 : spreadIndex;
  const isOnClosedFront = currentPos === 0 && !fold;
  const isClaspLocked = isOnClosedFront && Boolean(bookSettings.hasClasp) && !isClaspOpen;

  // Reset exterior flip whenever navigating away from closed cover
  useEffect(() => {
    if (currentPos !== 0) {
      setIsFlippedBack(false);
    }
  }, [currentPos]);

  const triggerClaspTug = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClaspTug();
    setClaspTugKey((k) => k + 1);
  }, []);

  const handleToggleClasp = useCallback((openNext: boolean) => {
    soundEngine.unlock();
    soundEngine.playClaspLatch(openNext);
    setIsClaspOpen(openNext);
    if (openNext) setIsFlippedBack(false);
  }, []);

  const handleFlipClosedBook = useCallback((nextFlipped: boolean) => {
    soundEngine.unlock();
    soundEngine.playCoverThud(nextFlipped ? 'forward' : 'backward');
    setIsFlippedBack(nextFlipped);
  }, []);

  // Check if any currently visible page has an unsolved quiz blocking forward turn
  const isForwardQuizLocked = (() => {
    const visiblePages = isSingleMode
      ? [CATALOG_PAGES[currentPos]].filter(Boolean)
      : getSpreadPages(currentPos).filter((p): p is CatalogPage => Boolean(p));

    return visiblePages.some((p) => {
      const elements = canvasMap[p.pageNumber]?.elements ?? [];
      return elements.some(
        (el) =>
          ((el.type === 'quiz' && el.quizLockNext) ||
            (el.type === 'terminal' && el.terminalLockNext)) &&
          !quizSolved[`${p.pageNumber}:${el.id}`]
      );
    });
  })();

  // Measure exact rendered single-page dimensions for exact reflection math
  useEffect(() => {
    const el = bookRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      setPageSize({
        w: isSingleMode ? rect.width : rect.width * 0.5,
        h: rect.height,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isSingleMode]);

  useEffect(() => {
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
      soundEngine.updateDragFriction(false, 0, 0);
    };
  }, []);

  const commitPosition = useCallback(
    (nextPos: number) => {
      const clamped = Math.max(0, Math.min(maxPos, nextPos));
      if (isSingleMode) {
        onSinglePageChange(clamped + 1);
      } else {
        onSpreadChange(clamped);
      }

      // Resolve magic effect for destination page (per-page override > book default)
      const destPages = isSingleMode
        ? [CATALOG_PAGES[clamped]].filter(Boolean)
        : getSpreadPages(clamped).filter((p): p is CatalogPage => Boolean(p));
      const pageOverride = destPages.map((p) => canvasMap[p.pageNumber]?.magicEffect).find(Boolean);
      const chosenEffect: MagicEffectId = pageOverride ?? bookSettings.defaultMagicEffect ?? 'none';
      if (chosenEffect !== 'none') {
        setTurnMagic((prev) => ({ effect: chosenEffect, key: prev.key + 1 }));
      }
    },
    [isSingleMode, maxPos, onSinglePageChange, onSpreadChange, canvasMap, bookSettings.defaultMagicEffect]
  );

  const animateFold = useCallback(
    (
      direction: 'forward' | 'backward',
      fromPos: number,
      toPos: number,
      startProgress: number,
      targetProgress: number,
      cornerBias: number,
      durationMs: number,
      commit: boolean
    ) => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
      soundEngine.updateDragFriction(false, 0, 0);
      const startTime = performance.now();

      const step = (now: number) => {
        const raw = Math.min(1, (now - startTime) / durationMs);
        // Smooth physical paper settling curve (quick lift, soft cushion landing)
        const eased =
          targetProgress > startProgress
            ? 1 - Math.pow(1 - raw, 3.1)
            : 1 - Math.pow(1 - raw, 2.5);
        const progress = startProgress + (targetProgress - startProgress) * eased;

        if (raw < 1) {
          setFold({
            direction,
            fromPos,
            toPos,
            progress,
            cornerBias,
            dragging: false,
          });
          animRef.current = requestAnimationFrame(step);
        } else {
          animRef.current = null;
          setFold(null);
          if (commit) commitPosition(toPos);
        }
      };

      animRef.current = requestAnimationFrame(step);
    },
    [commitPosition]
  );

  const triggerTurn = useCallback(
    (direction: 'forward' | 'backward', cornerBias = 0.72) => {
      if (fold && !fold.dragging) return;
      if (isFlippedBack) {
        handleFlipClosedBook(false);
        return;
      }
      if (direction === 'forward' && isClaspLocked) {
        triggerClaspTug();
        return;
      }
      if (direction === 'forward' && isForwardQuizLocked) return;
      const target = direction === 'forward' ? currentPos + 1 : currentPos - 1;
      if (target < 0 || target > maxPos) return;

      soundEngine.unlock();
      const isCover =
        (!isSingleMode &&
          (currentPos === 0 || target === 0 || currentPos === maxPos || target === maxPos)) ||
        (isSingleMode && (currentPos === 0 || target === 0));

      if (isCover) soundEngine.playCoverThud(direction);
      else soundEngine.playPageFlip(direction, 0.96 + Math.random() * 0.14);

      animateFold(direction, currentPos, target, 0, 1, cornerBias, 780, true);
    },
    [
      animateFold,
      currentPos,
      fold,
      handleFlipClosedBook,
      isClaspLocked,
      isFlippedBack,
      isForwardQuizLocked,
      isSingleMode,
      maxPos,
      triggerClaspTug,
    ]
  );

  // Keyboard navigation (← / → / Home / End)
  useEffect(() => {
    if (!keyboardEnabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        triggerTurn('forward', 0.65);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerTurn('backward', 0.65);
      } else if (e.key === 'Home') {
        e.preventDefault();
        soundEngine.playCoverThud('backward');
        commitPosition(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        soundEngine.playCoverThud('forward');
        commitPosition(maxPos);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commitPosition, keyboardEnabled, maxPos, triggerTurn]);

  // Subtle mouse-wheel page turning (natural trackpad / scroll browsing)
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      const now = performance.now();
      if (now - wheelLockRef.current < 560) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 18) return;
      wheelLockRef.current = now;
      if (delta > 0) triggerTurn('forward', 0.58);
      else triggerTurn('backward', 0.58);
    },
    [triggerTurn]
  );

  // Pointer drag-to-fold across ANY edge or corner
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    // Allow permanent Page 50 padlock, reader note textareas, and paywall controls to interact cleanly
    if ((e.target as HTMLElement | null)?.closest('button, a, input, textarea, form')) return;
    if (fold && !fold.dragging) return;
    const el = bookRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;

    const direction: 'forward' | 'backward' = relX >= 0.5 ? 'forward' : 'backward';

    // When inspecting the closed exterior back cover or while clasped, horizontal swipe flips the closed book in 3D!
    if (isOnClosedFront && (isFlippedBack || isClaspLocked)) {
      closedSwipeStartXRef.current = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (direction === 'forward' && isForwardQuizLocked) return;
    const canTurn = direction === 'forward' ? currentPos < maxPos : currentPos > 0;
    if (!canTurn) return;

    soundEngine.unlock();
    const cornerBias = relY >= 0.5 ? 0.92 : -0.92;
    const pW = isSingleMode ? rect.width : rect.width * 0.5;
    dragCtxRef.current = {
      direction,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      cornerBias,
      pageWidth: Math.max(200, pW),
      pageHeight: Math.max(240, rect.height),
    };
    lastDragRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = bookRef.current;
    if (!el) return;

    if (closedSwipeStartXRef.current !== null) return;

    const ctx = dragCtxRef.current;
    if (!ctx) {
      // Track subtle corner peel invite on hover
      const rect = el.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      const relY = (e.clientY - rect.top) / rect.height;
      if (isOnClosedFront && (isFlippedBack || isClaspLocked)) {
        setHoverCorner(null);
        return;
      }
      if (relX > 0.72 && currentPos < maxPos && !isForwardQuizLocked) {
        setHoverCorner({ side: 'right', bias: relY >= 0.5 ? 1 : -1 });
      } else if (relX < 0.28 && currentPos > 0) {
        setHoverCorner({ side: 'left', bias: relY >= 0.5 ? 1 : -1 });
      } else {
        setHoverCorner(null);
      }
      return;
    }

    const now = performance.now();
    const dx = ctx.direction === 'forward' ? ctx.startX - e.clientX : e.clientX - ctx.startX;
    const progress = Math.max(0, Math.min(0.99, dx / (ctx.pageWidth * 1.15)));

    // Vertical drag dynamically steers the diagonal fold angle in real time!
    const dy = (e.clientY - ctx.startY) / ctx.pageHeight;
    const liveBias = Math.max(-1, Math.min(1, ctx.cornerBias - dy * 2.2));

    const prev = lastDragRef.current;
    if (prev) {
      const dt = Math.max(8, now - prev.time);
      const speedPx = Math.hypot(e.clientX - prev.x, e.clientY - prev.y) / dt;
      soundEngine.updateDragFriction(progress > 0.02, speedPx * 0.85, progress);
    }
    lastDragRef.current = { x: e.clientX, y: e.clientY, time: now };

    if (progress > 0.015) {
      const target = ctx.direction === 'forward' ? currentPos + 1 : currentPos - 1;
      setHoverCorner(null);
      setFold({
        direction: ctx.direction,
        fromPos: currentPos,
        toPos: target,
        progress,
        cornerBias: liveBias,
        dragging: true,
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (closedSwipeStartXRef.current !== null) {
      const dx = e.clientX - closedSwipeStartXRef.current;
      closedSwipeStartXRef.current = null;
      if (Math.abs(dx) > 48) {
        handleFlipClosedBook(!isFlippedBack);
      } else if (!isFlippedBack && isClaspLocked) {
        triggerClaspTug();
      }
      return;
    }

    const ctx = dragCtxRef.current;
    dragCtxRef.current = null;
    lastDragRef.current = null;
    soundEngine.updateDragFriction(false, 0, 0);

    if (!ctx) return;

    if (!fold || !fold.dragging) {
      // Crisp tap/click turns smoothly from the tapped corner!
      triggerTurn(ctx.direction, ctx.cornerBias);
      return;
    }

    const elapsed = Math.max(1, performance.now() - ctx.startTime);
    const commit = fold.progress > 0.25 || (fold.progress > 0.08 && elapsed < 260);
    const remaining = commit ? 1 - fold.progress : fold.progress;
    const duration = Math.max(210, remaining * 620);

    if (commit) {
      soundEngine.playPageFlip(fold.direction, 1.08);
      animateFold(fold.direction, fold.fromPos, fold.toPos, fold.progress, 1, fold.cornerBias, duration, true);
    } else {
      animateFold(fold.direction, fold.fromPos, fold.toPos, fold.progress, 0, fold.cornerBias, duration, false);
    }
  };

  const renderPage = (page: CatalogPage | null, side: 'left' | 'right' | 'single') => {
    if (!page) return <div className="h-full w-full" />;
    return (
      <CatalogPageView
        page={page}
        side={side}
        customVideoUrl={customVideos[page.pageNumber]}
        canvasData={canvasMap[page.pageNumber]}
        mediaUrls={mediaUrls}
        readerNotes={readerNotes}
        quizSolved={quizSolved}
        bookSettings={bookSettings}
        readerUnlocked={readerUnlocked}
        onDropVideo={onDropVideo}
        onOpenLock={onOpenLock}
        onUnlockWithCode={onUnlockWithCode}
        onUpdateReaderNote={onUpdateReaderNote}
        onSolveQuiz={onSolveQuiz}
        onTriggerMagic={onTriggerMagic}
        onAdvancePage={() => {
          if (fold && !fold.dragging) return;
          const target = Math.min(maxPos, currentPos + 1);
          if (target !== currentPos) {
            soundEngine.unlock();
            soundEngine.playPageFlip('forward', 0.9);
            animateFold('forward', currentPos, target, 0, 1, 0.72, 620, true);
          }
        }}
        onPurchasePlayBilling={onPurchasePlayBilling}
      />
    );
  };

  // Dynamic 50-page thickness stack on left & right outer edges
  const ratio = maxPos > 0 ? currentPos / maxPos : 0;
  const leftThickness = isSingleMode ? 0 : Math.round(ratio * 10);
  const rightThickness = isSingleMode ? 0 : Math.round((1 - ratio) * 10);

  // Subtle corner hover peel value (gentle tactile invite)
  const effectiveFold: FoldState | null = fold
    ? fold
    : hoverCorner
      ? {
          direction: hoverCorner.side === 'right' ? 'forward' : 'backward',
          fromPos: currentPos,
          toPos: hoverCorner.side === 'right' ? currentPos + 1 : currentPos - 1,
          progress: 0.055,
          cornerBias: hoverCorner.bias * 1.05,
          dragging: false,
        }
      : null;

  // Determine spread contents for base layer + flipping leaf
  const [leftStatic, rightStatic] = isSingleMode
    ? [null, null]
    : getSpreadPages(currentPos);

  const [revealPage, peelFrontPage, peelBackPage] = (() => {
    if (!effectiveFold) return [null, null, null];
    if (isSingleMode) {
      const from = CATALOG_PAGES[effectiveFold.fromPos] ?? null;
      const to = CATALOG_PAGES[effectiveFold.toPos] ?? null;
      return [to, from, null];
    }
    const fromPages = getSpreadPages(effectiveFold.fromPos);
    const toPages = getSpreadPages(effectiveFold.toPos);
    if (effectiveFold.direction === 'forward') {
      // Peeling RIGHT page over to LEFT: reveals toPages[1] on right, back face shows toPages[0]
      return [toPages[1], fromPages[1], toPages[0]];
    }
    // Peeling LEFT page over to RIGHT: reveals toPages[0] on left, back face shows toPages[1]
    return [toPages[0], fromPages[0], toPages[1]];
  })();

  const crease = effectiveFold
    ? computeCreaseLines(effectiveFold.progress, effectiveFold.cornerBias)
    : null;
  const polygons = crease ? buildClipPolygons(crease.xTop, crease.xBot) : null;
  const reflection = crease
    ? buildReflectionMatrix(crease.xTop, crease.xBot, pageSize.w, pageSize.h)
    : null;

  // Smoothly center closed front/back covers and glide continuously into the open spread while folding
  const bookShiftPct = (() => {
    if (isSingleMode) return 0;
    if (fold) {
      if (fold.direction === 'forward' && fold.fromPos === 0) return -25 * (1 - fold.progress);
      if (fold.direction === 'backward' && fold.toPos === 0) return -25 * fold.progress;
      if (fold.direction === 'forward' && fold.toPos === maxPos) return 25 * fold.progress;
      if (fold.direction === 'backward' && fold.fromPos === maxPos) return 25 * (1 - fold.progress);
      return 0;
    }
    if (currentPos === 0) return -25;
    if (currentPos === maxPos) return 25;
    return 0;
  })();

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden p-3 sm:p-5 lg:p-6"
      onWheel={handleWheel}
    >
      {/* Pure fullscreen magazine book canvas — ZERO buttons or titles outside */}
      <div
        ref={bookRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onMouseLeave={() => {
          if (!dragCtxRef.current) setHoverCorner(null);
        }}
        className={`relative h-full max-h-[calc(100vh-24px)] w-full touch-none select-none ${
          isSingleMode
            ? 'max-w-[calc((100vh-24px)*0.74)] cursor-grab active:cursor-grabbing'
            : 'max-w-[calc((100vh-32px)*1.52)] cursor-grab active:cursor-grabbing'
        }`}
        style={{
          aspectRatio: isSingleMode ? '0.74 / 1' : '1.52 / 1',
          transform: `translateX(${bookShiftPct}%)`,
          transition: fold ? 'none' : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Ground contact shadow beneath the open magazine */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-8 -bottom-7 top-6 rounded-[36%] bg-black/72 blur-3xl"
        />

        {/* CLOSED BOOK 3D VIEW: Flip to inspect exterior back cover + physical brass clasp */}
        {isOnClosedFront ? (
          <div className="closed-flip-stage relative h-full w-full flex items-center justify-center">
            <div
              className={`closed-flip-inner relative h-full ${
                isSingleMode ? 'w-full' : 'w-1/2'
              } ${isFlippedBack ? 'is-flipped' : ''}`}
              style={{
                transform: isSingleMode
                  ? `rotateY(${isFlippedBack ? 180 : 0}deg)`
                  : `translateX(50%) rotateY(${isFlippedBack ? 180 : 0}deg)`,
              }}
            >
              {/* FRONT COVER FACE */}
              <div className="closed-flip-face relative h-full w-full overflow-visible shadow-[0_28px_72px_rgba(0,0,0,0.72)]">
                {/* Visible 50-page thickness edge on right side of closed book */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-[4px] right-0 z-0"
                  style={{
                    width: '12px',
                    transform: 'translateX(12px)',
                    background:
                      'repeating-linear-gradient(90deg, #F2ECE0 0px, #F2ECE0 1px, #C7BCA7 1px, #C7BCA7 2px)',
                    boxShadow: '6px 10px 26px rgba(0,0,0,0.58)',
                  }}
                />
                <div className="relative h-full w-full overflow-hidden">
                  {renderPage(CATALOG_PAGES[0], isSingleMode ? 'single' : 'right')}
                </div>

                {/* Tactile physical brass/leather clasp (broche) on the fore-edge */}
                {bookSettings.hasClasp && !isClaspOpen && (
                  <button
                    key={claspTugKey}
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleClasp(true);
                    }}
                    aria-label={bookSettings.claspLabel || 'Abrir broche del libro'}
                    title={bookSettings.claspLabel || 'Abrir broche'}
                    className={`brass-clasp-plate group absolute right-[-14px] top-1/2 z-40 flex h-16 w-12 -translate-y-1/2 flex-col items-center justify-center gap-1 rounded-l-md rounded-r-sm border border-[#F5E0AC]/65 text-[#2C1E0B] transition-transform hover:scale-105 ${
                      claspTugKey > 0 ? 'animate-clasp-tug' : ''
                    }`}
                  >
                    <LockOpen className="h-4 w-4 transition-transform group-hover:scale-110" />
                    <span className="h-1.5 w-1.5 rounded-full bg-[#3A270D]/70 shadow-inner" />
                  </button>
                )}

                {/* Subtle discreet edge cue to flip closed book over OR re-fasten clasp */}
                <div className="absolute bottom-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2">
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleFlipClosedBook(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#F4EFE6]/28 bg-[#16120E]/72 px-3 py-1 font-mono text-[9.5px] tracking-wider text-[#E8DEC8] backdrop-blur-sm transition-colors hover:border-[#D8B064] hover:text-[#F2D794]"
                  >
                    <RotateCw className="h-3 w-3" />
                    <span>Voltear</span>
                  </button>
                  {bookSettings.hasClasp && isClaspOpen && (
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleClasp(false);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#D8B064]/45 bg-[#16120E]/72 px-2.5 py-1 font-mono text-[9.5px] text-[#E6C57A] backdrop-blur-sm hover:border-[#D8B064]"
                    >
                      <span>Cerrar broche</span>
                    </button>
                  )}
                </div>
              </div>

              {/* EXTERIOR BACK COVER FACE (Pasta trasera customizable por el autor) */}
              <div className="closed-flip-face closed-flip-back absolute inset-0 overflow-hidden shadow-[0_28px_72px_rgba(0,0,0,0.72)]">
                <ClosedBookBackCover
                  bookSettings={bookSettings}
                  onFlipToFront={() => handleFlipClosedBook(false)}
                />
              </div>
            </div>
          </div>
        ) : isSingleMode ? (
          /* SINGLE-PAGE FULLSCREEN MODE (mobile OR desktop Left/Right focused view) */
          <div className="relative h-full w-full shadow-[0_28px_72px_rgba(0,0,0,0.72)]">
            {focusSide === 'left' && currentPos > 0 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-[3px] left-0 z-0"
                style={{
                  width: '10px',
                  transform: 'translateX(-10px)',
                  background:
                    'repeating-linear-gradient(90deg, #C7BCA7 0px, #C7BCA7 1px, #F2ECE0 1px, #F2ECE0 2px)',
                  boxShadow: '-6px 10px 24px rgba(0,0,0,0.55)',
                }}
              />
            )}
            {focusSide === 'right' && currentPos < maxPos && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-[3px] right-0 z-0"
                style={{
                  width: '10px',
                  transform: 'translateX(10px)',
                  background:
                    'repeating-linear-gradient(90deg, #F2ECE0 0px, #F2ECE0 1px, #C7BCA7 1px, #C7BCA7 2px)',
                  boxShadow: '6px 10px 24px rgba(0,0,0,0.55)',
                }}
              />
            )}
            <div className="relative h-full w-full overflow-hidden">
            {/* Underlying page revealed beneath */}
            {effectiveFold && (
              <div className="absolute inset-0">
                {renderPage(revealPage, focusSide === 'left' ? 'left' : focusSide === 'right' ? 'right' : 'single')}
                {crease && polygons && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(${
                        effectiveFold.direction === 'forward' ? '90deg' : '270deg'
                      }, rgba(10,8,5,${crease.arc * 0.45}) 0%, rgba(10,8,5,${
                        crease.arc * 0.14
                      }) 42%, transparent 80%)`,
                    }}
                  />
                )}
              </div>
            )}

            {/* Current page clipped along the dynamic real-paper crease */}
            <div
              className="absolute inset-0"
              style={
                polygons && effectiveFold?.direction === 'forward'
                  ? { clipPath: polygons.frontClip }
                  : polygons && effectiveFold?.direction === 'backward'
                    ? {
                        clipPath: polygons.backClip,
                      }
                    : undefined
              }
            >
              {renderPage(
                CATALOG_PAGES[currentPos] ?? null,
                focusSide === 'left' ? 'left' : focusSide === 'right' ? 'right' : 'single'
              )}
            </div>

            {/* Folded matte paper flap peeking back */}
            {effectiveFold && crease && polygons && reflection && (
              effectiveFold.direction === 'forward' ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                  style={{
                    transformOrigin: '0 0',
                    transform: reflection.matrix,
                    clipPath: polygons.backClip,
                    background:
                      'linear-gradient(108deg, #EFE9DC 0%, #FFFFFF 36%, #DDD3C0 86%, #BEB29B 100%)',
                    filter: `drop-shadow(-10px 6px 22px rgba(0,0,0,${0.25 + crease.arc * 0.3}))`,
                  }}
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    transformOrigin: '0 0',
                    transform: `translateX(${pageSize.w}px) scaleX(-1)`,
                  }}
                >
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{
                      transformOrigin: '0 0',
                      transform: reflection.matrix,
                      clipPath: polygons.backClip,
                      background:
                        'linear-gradient(108deg, #EFE9DC 0%, #FFFFFF 36%, #DDD3C0 86%, #BEB29B 100%)',
                      filter: `drop-shadow(-10px 6px 22px rgba(0,0,0,${0.25 + crease.arc * 0.3}))`,
                    }}
                  />
                </div>
              )
            )}
            </div>
          </div>
        ) : (
          /* DOUBLE-PAGE LUXURY MAGAZINE SPREAD (desktop / landscape) */
          <div className="relative h-full w-full">
            {/* Layered paper thickness edge stack (left side) */}
            {leftStatic && leftThickness > 0 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-[3px] left-0 z-0"
                style={{
                  width: `${leftThickness * 1.8}px`,
                  transform: `translateX(-${leftThickness * 1.8}px)`,
                  background:
                    'repeating-linear-gradient(90deg, #C7BCA7 0px, #C7BCA7 0.9px, #F2ECE0 0.9px, #F2ECE0 1.8px)',
                  boxShadow: '-8px 12px 28px rgba(0,0,0,0.6)',
                }}
              />
            )}

            {/* Layered paper thickness edge stack (right side) */}
            {rightStatic && rightThickness > 0 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-[3px] right-0 z-0"
                style={{
                  width: `${rightThickness * 1.8}px`,
                  transform: `translateX(${rightThickness * 1.8}px)`,
                  background:
                    'repeating-linear-gradient(90deg, #F2ECE0 0px, #F2ECE0 0.9px, #C7BCA7 0.9px, #C7BCA7 1.8px)',
                  boxShadow: '8px 12px 28px rgba(0,0,0,0.6)',
                }}
              />
            )}

            {/* LEFT PAGE CONTAINER */}
            <div
              className={`absolute inset-y-0 left-0 w-1/2 overflow-hidden ${
                leftStatic || (effectiveFold?.direction === 'forward' && effectiveFold.progress > 0.05)
                  ? 'shadow-[0_28px_68px_rgba(0,0,0,0.65)]'
                  : ''
              }`}
            >
              {effectiveFold?.direction === 'backward' && crease && polygons ? (
                <>
                  {/* Newly revealed left page underneath */}
                  <div className="absolute inset-0">{renderPage(revealPage, 'left')}</div>
                  {/* Soft cast shadow across newly revealed left page */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20"
                    style={{
                      background: `linear-gradient(${90 + reflection!.angleDeg}deg, rgba(12,9,6,${
                        0.46 * crease.arc + 0.08
                      }) 0%, rgba(12,9,6,${0.12 * crease.arc}) 48%, transparent 78%)`,
                    }}
                  />
                  {/* Static unpeeled inner portion of the left page */}
                  <div
                    className="absolute inset-0 z-10"
                    style={{
                      clipPath: `polygon(${((1 - Math.max(0, Math.min(1, crease.xTop))) * 100).toFixed(2)}% 0%, 100% 0%, 100% 100%, ${((1 - Math.max(0, Math.min(1, crease.xBot))) * 100).toFixed(2)}% 100%)`,
                    }}
                  >
                    {renderPage(peelFrontPage, 'left')}
                  </div>
                </>
              ) : (
                renderPage(leftStatic, 'left')
              )}
            </div>

            {/* RIGHT PAGE CONTAINER */}
            <div
              className={`absolute inset-y-0 right-0 w-1/2 overflow-hidden ${
                rightStatic || (effectiveFold?.direction === 'backward' && effectiveFold.progress > 0.05)
                  ? 'shadow-[0_28px_68px_rgba(0,0,0,0.65)]'
                  : ''
              }`}
            >
              {effectiveFold?.direction === 'forward' && crease && polygons ? (
                <>
                  {/* Newly revealed right page underneath */}
                  <div className="absolute inset-0">{renderPage(revealPage, 'right')}</div>
                  {/* Deep crease shadow cast by the lifted sheet onto the page beneath */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20"
                    style={{
                      clipPath: polygons.underClip,
                      background: `linear-gradient(${90 - reflection!.angleDeg}deg, rgba(10,8,5,${
                        0.12 + crease.arc * 0.48
                      }) 0%, rgba(10,8,5,${0.05 + crease.arc * 0.16}) 28%, transparent 62%)`,
                    }}
                  />
                  {/* Unpeeled front portion of the turning right page */}
                  <div className="absolute inset-0 z-10" style={{ clipPath: polygons.frontClip }}>
                    {renderPage(peelFrontPage, 'right')}
                    {/* Subtle shadow right along the front edge of the bend */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: `linear-gradient(90deg, transparent ${Math.max(
                          0,
                          reflection!.creaseXAtMid - 18
                        )}%, rgba(20,16,10,${crease.arc * 0.16}) ${reflection!.creaseXAtMid}%)`,
                      }}
                    />
                  </div>
                </>
              ) : (
                renderPage(rightStatic, 'right')
              )}
            </div>

            {/* REAL-PAPER FOLDED BACKSIDE FLAP — Forward turn (right -> left) */}
            {effectiveFold?.direction === 'forward' && crease && polygons && reflection && (
              <div
                className="pointer-events-none absolute inset-y-0 left-1/2 z-30 w-1/2 overflow-visible"
              >
                <div
                  className="absolute inset-0 origin-top-left will-change-transform"
                  style={{
                    transform: reflection.matrix,
                    filter: `drop-shadow(${(-10 - crease.arc * 16).toFixed(1)}px ${
                      (6 + crease.arc * 12).toFixed(1)
                    }px ${(18 + crease.arc * 24).toFixed(1)}px rgba(0,0,0,${
                      0.26 + crease.arc * 0.28
                    }))`,
                  }}
                >
                  <div
                    className="h-full w-full overflow-hidden bg-[#F5F0E6]"
                    style={{ clipPath: polygons.backClip }}
                  >
                    {peelBackPage ? (
                      renderPage(peelBackPage, 'left')
                    ) : (
                      <div className="newsprint-surface-cover h-full w-full" />
                    )}
                    {/* Cylindrical paper sheen + deep crease darkening */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: `linear-gradient(270deg, rgba(22,17,11,${
                          0.08 + crease.arc * 0.18
                        }) 0%, rgba(255,252,244,${0.28 * crease.arc + 0.08}) 22%, rgba(255,255,255,0.0) 56%, rgba(16,12,8,${
                          0.26 * crease.arc
                        }) 100%)`,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* REAL-PAPER FOLDED BACKSIDE FLAP — Backward turn (left -> right) */}
            {effectiveFold?.direction === 'backward' && crease && polygons && reflection && (
              <div className="pointer-events-none absolute inset-y-0 left-0 z-30 w-1/2 overflow-visible">
                {/* Mirror the exact same crease math around the vertical center of the left page */}
                <div
                  className="h-full w-full"
                  style={{
                    transform: `translateX(${pageSize.w}px) scaleX(-1)`,
                    transformOrigin: '0 0',
                  }}
                >
                  <div
                    className="absolute inset-0 origin-top-left will-change-transform"
                    style={{
                      transform: reflection.matrix,
                      filter: `drop-shadow(${(-10 - crease.arc * 16).toFixed(1)}px ${
                        (6 + crease.arc * 12).toFixed(1)
                      }px ${(18 + crease.arc * 24).toFixed(1)}px rgba(0,0,0,${
                        0.26 + crease.arc * 0.28
                      }))`,
                    }}
                  >
                    <div
                      className="h-full w-full overflow-hidden bg-[#F5F0E6]"
                      style={{ clipPath: polygons.backClip }}
                    >
                      <div
                        className="h-full w-full"
                        style={{
                          transform: `translateX(${pageSize.w}px) scaleX(-1)`,
                          transformOrigin: '0 0',
                        }}
                      >
                        {peelBackPage ? (
                          renderPage(peelBackPage, 'right')
                        ) : (
                          <div className="newsprint-surface-cover h-full w-full" />
                        )}
                      </div>
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background: `linear-gradient(270deg, rgba(22,17,11,${
                            0.08 + crease.arc * 0.18
                          }) 0%, rgba(255,252,244,${0.28 * crease.arc + 0.08}) 22%, rgba(255,255,255,0.0) 56%, rgba(16,12,8,${
                            0.26 * crease.arc
                          }) 100%)`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Central stitched magazine spine gutter shadow */}
            {leftStatic && rightStatic && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/2 z-40 w-[2px] -translate-x-1/2 bg-gradient-to-b from-[#14100C]/16 via-[#14100C]/38 to-[#14100C]/16"
              />
            )}
          </div>
        )}

        {/* Magic page-turn & quiz-victory particle overlay */}
        <MagicEffectsOverlay
          effect={turnMagic.effect}
          triggerKey={turnMagic.key}
        />
        {magicBurst && (
          <MagicEffectsOverlay
            effect={magicBurst.effect}
            triggerKey={magicBurst.key}
          />
        )}
      </div>
    </div>
  );
}
