import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { formatPrice, type CatalogPage } from '../data/catalogData';
import {
  COVER_THEMES,
  DEFAULT_BOOK_SETTINGS,
  type BookSettings,
  type MagicEffectId,
  type PageCanvasData,
  type QuizSolvedMap,
  type ReaderNotesMap,
} from '../types/canvasEditor';
import { CanvasLayer } from './CanvasLayer';
import { LivingPhoto } from './LivingPhoto';

interface CatalogPageViewProps {
  page: CatalogPage;
  side: 'left' | 'right' | 'single';
  customVideoUrl?: string;
  canvasData?: PageCanvasData;
  mediaUrls?: Record<string, string>;
  readerNotes?: ReaderNotesMap;
  quizSolved?: QuizSolvedMap;
  bookSettings?: BookSettings;
  readerUnlocked?: boolean;
  onDropVideo?: (pageNumber: number, file: File) => void;
  onOpenLock?: () => void;
  onUnlockWithCode?: (code: string) => boolean;
  onUpdateReaderNote?: (noteKey: string, value: string) => void;
  onSolveQuiz?: (quizKey: string) => void;
  onTriggerMagic?: (effect: MagicEffectId) => void;
  onAdvancePage?: () => void;
  onPurchasePlayBilling?: () => Promise<string | null>;
}

export function CatalogPageView({
  page,
  side,
  customVideoUrl,
  canvasData,
  mediaUrls = {},
  readerNotes = {},
  quizSolved = {},
  bookSettings = DEFAULT_BOOK_SETTINGS,
  readerUnlocked = false,
  onDropVideo,
  onOpenLock,
  onUnlockWithCode,
  onUpdateReaderNote,
  onSolveQuiz,
  onTriggerMagic,
  onAdvancePage,
  onPurchasePlayBilling,
}: CatalogPageViewProps) {
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState(false);
  const [billingMessage, setBillingMessage] = useState<string | null>(null);
  const [billingLoading, setBillingLoading] = useState(false);

  const isCover = page.layout === 'cover';
  const isBackCover = page.layout === 'back-cover';
  const handleDrop = onDropVideo ? (file: File) => onDropVideo(page.pageNumber, file) : undefined;

  const theme =
    COVER_THEMES.find((t) => t.id === bookSettings.coverTheme) ?? COVER_THEMES[0];
  const isMagazineCover = bookSettings.coverTheme === 'revista';

  const spineShadow =
    side === 'left'
      ? 'right-0 bg-gradient-to-l from-[#181410]/20 via-[#181410]/5 to-transparent'
      : side === 'right'
        ? 'left-0 bg-gradient-to-r from-[#181410]/20 via-[#181410]/5 to-transparent'
        : 'hidden';

  const folioStr = String(page.pageNumber).padStart(2, '0');

  const handleContextMenu = (e: React.MouseEvent) => {
    if (bookSettings.protectCopy) e.preventDefault();
  };

  // Subtle copyright watermark overlay across inner pages when enabled
  const watermarkNode =
    bookSettings.showWatermark && !isCover && !isBackCover ? (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden"
      >
        <span
          className="-rotate-24 whitespace-nowrap font-mono text-[3.4cqw] tracking-[0.26em] uppercase text-[#1B1612]"
          style={{ opacity: bookSettings.watermarkOpacity }}
        >
          © {bookSettings.copyrightYear} {bookSettings.authorName}
        </span>
      </div>
    ) : null;

  // Optional Stripe Paywall sheet on locked inner pages (never locks Cover or Page 50 padlock!)
  const isPaywallLocked =
    bookSettings.enablePaywall &&
    !readerUnlocked &&
    !isCover &&
    !isBackCover &&
    page.pageNumber > bookSettings.freePreviewPages;

  if (isPaywallLocked) {
    const handleUnlockSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (onUnlockWithCode && onUnlockWithCode(codeInput)) {
        setCodeError(false);
        setCodeInput('');
      } else {
        setCodeError(true);
      }
    };

    const hasStripeUrl = Boolean(bookSettings.stripePaymentUrl.trim());

    return (
      <article
        onContextMenu={handleContextMenu}
        className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-7 py-8 text-center select-none ${theme.surfaceClass}`}
        style={{ containerType: 'inline-size', color: theme.foilColor }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-5 border"
          style={{ borderColor: theme.borderColor }}
        />
        <div className="relative z-10 flex max-w-[30ch] flex-col items-center">
          <div
            className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border"
            style={{ borderColor: theme.borderColor }}
          >
            <Lock className="h-5 w-5" />
          </div>
          <p
            className="font-mono text-[9.5px] tracking-[0.2em] uppercase"
            style={{ color: theme.mutedColor }}
          >
            Página {folioStr} · Edición Protegida
          </p>
          <h2
            className="mt-2 font-display text-2xl font-bold leading-tight"
            style={{ textWrap: 'balance' }}
          >
            {bookSettings.paywallTitle}
          </h2>
          <p
            className="mt-2 font-serif text-xs leading-relaxed"
            style={{ color: theme.mutedColor }}
          >
            {bookSettings.paywallMessage}
          </p>

          {bookSettings.billingProvider === 'play-billing' && onPurchasePlayBilling ? (
            <button
              type="button"
              disabled={billingLoading}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={async (e) => {
                e.stopPropagation();
                setBillingLoading(true);
                setBillingMessage(null);
                const msg = await onPurchasePlayBilling();
                setBillingMessage(msg);
                setBillingLoading(false);
              }}
              className="mt-5 inline-flex items-center justify-center bg-[#8B261D] px-6 py-2.5 font-mono text-xs text-[#FBF7F0] transition-colors hover:bg-[#6E1C15] disabled:opacity-60"
            >
              {billingLoading
                ? 'Conectando con Google Play…'
                : `Desbloquear con Google Play — ${bookSettings.paywallPriceLabel}`}
            </button>
          ) : bookSettings.billingProvider === 'stripe' && hasStripeUrl ? (
            <a
              href={bookSettings.stripePaymentUrl}
              target="_blank"
              rel="noopener noreferrer"
              onPointerDown={(e) => e.stopPropagation()}
              className="mt-5 inline-flex items-center justify-center bg-[#8B261D] px-6 py-2.5 font-mono text-xs text-[#FBF7F0] transition-colors hover:bg-[#6E1C15]"
            >
              Desbloquear — {bookSettings.paywallPriceLabel}
            </a>
          ) : (
            <p
              className="mt-4 font-mono text-[10px]"
              style={{ color: theme.mutedColor }}
            >
              {bookSettings.paywallPriceLabel} · Usa tu código de acceso para abrir la edición
            </p>
          )}
          {billingMessage && (
            <p
              className="mt-2 max-w-[30ch] font-serif text-[10.5px] leading-snug"
              style={{ color: theme.mutedColor }}
            >
              {billingMessage}
            </p>
          )}

          {onUnlockWithCode && (
            <form
              onSubmit={handleUnlockSubmit}
              onPointerDown={(e) => e.stopPropagation()}
              className="mt-5 flex w-full max-w-[230px] gap-1.5"
            >
              <input
                type="text"
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value);
                  if (codeError) setCodeError(false);
                }}
                placeholder="Código de acceso"
                className="flex-1 border bg-black/20 px-2.5 py-1.5 font-mono text-[10.5px] text-current placeholder:opacity-60 focus:outline-none"
                style={{ borderColor: codeError ? '#D86A5E' : theme.borderColor }}
              />
              <button
                type="submit"
                className="border px-3 py-1.5 font-mono text-[10.5px] hover:opacity-80"
                style={{ borderColor: theme.borderColor }}
              >
                Abrir
              </button>
            </form>
          )}
          {codeError && (
            <p className="mt-1.5 font-mono text-[9.5px] text-[#E88A7E]">
              Código no válido
            </p>
          )}
        </div>
      </article>
    );
  }

  // Blank freestyle canvas background mode
  if (canvasData?.blankBackground) {
    return (
      <article
        onContextMenu={handleContextMenu}
        className="relative flex h-full w-full overflow-hidden select-none"
        style={{
          containerType: 'inline-size',
          backgroundColor: canvasData.backgroundColor ?? '#F9F6F0',
        }}
      >
        <div aria-hidden="true" className="paper-grain-overlay absolute inset-0" />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 z-20 w-12 ${spineShadow}`}
        />
        {watermarkNode}
        <CanvasLayer
          pageNumber={page.pageNumber}
          data={canvasData}
          mediaUrls={mediaUrls}
          readerNotes={readerNotes}
          quizSolved={quizSolved}
          onUpdateReaderNote={onUpdateReaderNote}
          onSolveQuiz={onSolveQuiz}
          onTriggerMagic={onTriggerMagic}
          onAdvancePage={onAdvancePage}
        />
        {isBackCover && (
          bookSettings.isSealed ? (
            <div className="pointer-events-none absolute bottom-4 left-1/2 z-40 flex -translate-x-1/2 flex-col items-center gap-1">
              {bookSettings.signatureMode === 'drawn' && bookSettings.signatureDataUrl ? (
                <img
                  src={bookSettings.signatureDataUrl}
                  alt={`Firma de ${bookSettings.authorName}`}
                  className="h-10 max-w-[160px] object-contain"
                />
              ) : (
                <span
                  className="text-2xl leading-none text-[#1B1612]"
                  style={{ fontFamily: '"Caveat", cursive' }}
                >
                  {bookSettings.signatureText || bookSettings.authorName}
                </span>
              )}
              <span className="font-mono text-[8px] tracking-[0.18em] uppercase text-[#6B5A45]">
                {bookSettings.sealedEdition}
              </span>
            </div>
          ) : (
            onOpenLock && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenLock();
                }}
                aria-label="Personalizar libro"
                title="Abrir personalización"
                className="absolute bottom-4 left-1/2 z-40 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border border-[#1B1612]/25 bg-[#1B1612]/10 text-[#1B1612]/70 transition-all hover:bg-[#1B1612]/80 hover:text-[#F9F6F0]"
              >
                <Lock className="h-3.5 w-3.5" />
              </button>
            )
          )
        )}
      </article>
    );
  }

  // FRONT COVER (Page 1): Either Leather/Linen Bookbinding OR Full-Bleed Magazine
  if (isCover) {
    if (isMagazineCover) {
      return (
        <article
          onContextMenu={handleContextMenu}
          className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#181410] text-[#F9F5EE] select-none"
          style={{ containerType: 'inline-size' }}
        >
          <div className="absolute inset-0">
            <LivingPhoto
              config={page.livingPhoto}
              customVideoUrl={customVideoUrl}
              onDropVideo={handleDrop}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#120E0A]/72 via-[#120E0A]/14 to-[#120E0A]/82"
            />
          </div>

          <header className="relative z-10 px-6 pt-7 text-center sm:px-10 sm:pt-9">
            <div className="mb-2 flex items-center justify-between border-b border-[#F9F5EE]/30 pb-1.5 font-mono text-[9.5px] tracking-[0.18em] text-[#E8DEC8] uppercase">
              <span>{bookSettings.editionLabel}</span>
              <span>50 pp.</span>
            </div>
            <h1
              className="font-display text-[clamp(2.2rem,4.4vw,3.9rem)] font-bold leading-[0.94] tracking-tight text-[#FFFDF9]"
              style={{ textWrap: 'balance' }}
            >
              {bookSettings.bookTitle}
            </h1>
          </header>

          <footer className="relative z-10 px-6 pb-7 text-center sm:px-10 sm:pb-9">
            <p className="mx-auto max-w-[34ch] font-serif text-xs italic leading-relaxed text-[#EFE6D6] sm:text-sm">
              {bookSettings.bookSubtitle}
            </p>
          </footer>
          <CanvasLayer
            pageNumber={page.pageNumber}
            data={canvasData}
            mediaUrls={mediaUrls}
            readerNotes={readerNotes}
            quizSolved={quizSolved}
            onUpdateReaderNote={onUpdateReaderNote}
            onSolveQuiz={onSolveQuiz}
            onTriggerMagic={onTriggerMagic}
            onAdvancePage={onAdvancePage}
          />
        </article>
      );
    }

    // Stitched Leather / Linen Book Cover
    return (
      <article
        onContextMenu={handleContextMenu}
        className={`relative flex h-full w-full flex-col justify-between overflow-hidden px-7 py-7 text-center select-none sm:px-10 sm:py-9 ${theme.surfaceClass}`}
        style={{ containerType: 'inline-size', color: theme.foilColor }}
      >
        {/* Tactile binding spine crease along left edge */}
        <div
          aria-hidden="true"
          className="book-spine-crease pointer-events-none absolute inset-y-0 left-0 w-7 opacity-70"
        />
        {/* Blind-debossed double frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 border sm:inset-5"
          style={{ borderColor: theme.borderColor }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[22px] border border-dashed opacity-50 sm:inset-[27px]"
          style={{ borderColor: theme.borderColor }}
        />

        <header className="relative z-10 pt-2">
          <p
            className="font-mono text-[9px] tracking-[0.26em] uppercase"
            style={{ color: theme.mutedColor }}
          >
            {bookSettings.editionLabel}
          </p>
          <h1
            className="mt-3 font-display text-[clamp(2rem,3.6vw,3.3rem)] font-bold leading-[0.98] tracking-wide"
            style={{
              textWrap: 'balance',
              textShadow:
                theme.id === 'lino-marfil' ? 'none' : '0 2px 10px rgba(0,0,0,0.45)',
            }}
          >
            {bookSettings.bookTitle}
          </h1>
        </header>

        {/* Living photo inset window mounted into the leather cover */}
        <div className="relative z-10 mx-auto my-4 w-[76%] max-w-[300px] flex-1 min-h-0 flex items-center justify-center">
          <div
            className="aspect-[4/3] w-full overflow-hidden border p-1.5 shadow-[0_14px_30px_rgba(0,0,0,0.45)]"
            style={{ borderColor: theme.borderColor, backgroundColor: 'rgba(0,0,0,0.18)' }}
          >
            <LivingPhoto
              config={page.livingPhoto}
              customVideoUrl={customVideoUrl}
              onDropVideo={handleDrop}
            />
          </div>
        </div>

        <footer className="relative z-10 pb-2">
          <p
            className="mx-auto max-w-[32ch] font-serif text-[11px] italic leading-relaxed sm:text-xs"
            style={{ color: theme.mutedColor }}
          >
            {bookSettings.bookSubtitle}
          </p>
          <p
            className="mt-2 font-mono text-[8.5px] tracking-[0.2em] uppercase opacity-75"
            style={{ color: theme.mutedColor }}
          >
            {bookSettings.authorName}
          </p>
        </footer>
        <CanvasLayer
          pageNumber={page.pageNumber}
          data={canvasData}
          mediaUrls={mediaUrls}
          readerNotes={readerNotes}
          quizSolved={quizSolved}
          onUpdateReaderNote={onUpdateReaderNote}
          onSolveQuiz={onSolveQuiz}
          onTriggerMagic={onTriggerMagic}
          onAdvancePage={onAdvancePage}
        />
      </article>
    );
  }

  // BACK COVER (Page 50): Hosts the PERMANENT discreet Padlock button!
  if (isBackCover) {
    return (
      <article
        onContextMenu={handleContextMenu}
        className={`relative flex h-full w-full flex-col justify-between overflow-hidden px-7 py-7 text-center select-none sm:px-10 sm:py-9 ${
          isMagazineCover ? 'bg-[#181410] text-[#F9F5EE]' : theme.surfaceClass
        }`}
        style={{
          containerType: 'inline-size',
          color: isMagazineCover ? '#F9F5EE' : theme.foilColor,
        }}
      >
        {isMagazineCover ? (
          <div className="absolute inset-0">
            <LivingPhoto
              config={page.livingPhoto}
              customVideoUrl={customVideoUrl}
              onDropVideo={handleDrop}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120E0A]/90 via-[#120E0A]/52 to-[#120E0A]/64"
            />
          </div>
        ) : (
          <>
            <div
              aria-hidden="true"
              className="book-spine-crease pointer-events-none absolute inset-y-0 right-0 w-7 rotate-180 opacity-70"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 border sm:inset-5"
              style={{ borderColor: theme.borderColor }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[22px] border border-dashed opacity-45 sm:inset-[27px]"
              style={{ borderColor: theme.borderColor }}
            />
          </>
        )}

        <header className="relative z-10 pt-2">
          <p
            className="font-mono text-[9.5px] tracking-[0.24em] uppercase"
            style={{ color: isMagazineCover ? '#E6D9C2' : theme.mutedColor }}
          >
            Colofón · 50 / 50
          </p>
        </header>

        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-4">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">
            {bookSettings.bookTitle}
          </h2>
          <p
            className="mt-3 max-w-[32ch] font-serif text-xs italic leading-relaxed"
            style={{ color: isMagazineCover ? '#E8DEC8' : theme.mutedColor }}
          >
            © {bookSettings.copyrightYear} {bookSettings.authorName}
          </p>
          <p
            className="mt-1 max-w-[36ch] font-serif text-[10.5px] leading-snug opacity-80"
            style={{ color: isMagazineCover ? '#D8CCB8' : theme.mutedColor }}
          >
            {bookSettings.copyrightNotice}
          </p>
        </div>

        {/* Page 50 Footer: Either SEALED Author Signature OR Permanent Padlock */}
        <footer className="relative z-40 flex flex-col items-center gap-2 pb-1">
          {bookSettings.isSealed ? (
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex items-center gap-3">
                {bookSettings.showWaxSeal && (
                  <div
                    aria-hidden="true"
                    className="wax-seal-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E5C37A]/55 font-display text-sm font-bold text-[#F2D794]"
                  >
                    {(bookSettings.authorName || 'D').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="flex flex-col items-center">
                  {bookSettings.signatureMode === 'drawn' && bookSettings.signatureDataUrl ? (
                    <img
                      src={bookSettings.signatureDataUrl}
                      alt={`Firma de ${bookSettings.authorName}`}
                      className="h-12 max-w-[190px] object-contain"
                      style={{
                        filter:
                          theme.id === 'lino-marfil' && !isMagazineCover
                            ? 'none'
                            : 'brightness(0) invert(0.88) sepia(0.32) saturate(1.2)',
                      }}
                    />
                  ) : (
                    <span
                      className="text-[clamp(1.75rem,3vw,2.4rem)] leading-none"
                      style={{
                        fontFamily: '"Caveat", cursive',
                        color: isMagazineCover ? '#F2D794' : theme.foilColor,
                      }}
                    >
                      {bookSettings.signatureText || bookSettings.authorName}
                    </span>
                  )}
                </div>
              </div>
              <span
                className="font-mono text-[8.5px] tracking-[0.2em] uppercase opacity-80"
                style={{ color: isMagazineCover ? '#E6D9C2' : theme.mutedColor }}
              >
                {bookSettings.sealedEdition}
                {bookSettings.sealedDate ? ` · ${bookSettings.sealedDate}` : ''}
              </span>
            </div>
          ) : (
            <>
              {onOpenLock && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenLock();
                  }}
                  aria-label="Abrir personalización"
                  title="Personalizar libro, portada, notas, firma y monetización"
                  className="flex h-10 w-10 items-center justify-center rounded-full border transition-all hover:scale-105 hover:bg-black/25 focus-visible:outline-[#D8B064]"
                  style={{
                    borderColor: isMagazineCover ? 'rgba(249,245,238,0.45)' : theme.borderColor,
                    color: isMagazineCover ? '#F9F5EE' : theme.foilColor,
                  }}
                >
                  <Lock className="h-4 w-4" />
                </button>
              )}
              <span
                className="font-mono text-[8.5px] tracking-[0.18em] uppercase opacity-65"
                style={{ color: isMagazineCover ? '#E6D9C2' : theme.mutedColor }}
              >
                Personalizar
              </span>
            </>
          )}
        </footer>

        <CanvasLayer
          pageNumber={page.pageNumber}
          data={canvasData}
          mediaUrls={mediaUrls}
          readerNotes={readerNotes}
          quizSolved={quizSolved}
          onUpdateReaderNote={onUpdateReaderNote}
          onSolveQuiz={onSolveQuiz}
          onTriggerMagic={onTriggerMagic}
          onAdvancePage={onAdvancePage}
        />
      </article>
    );
  }

  const product = page.product;

  return (
    <article
      onContextMenu={handleContextMenu}
      className="newsprint-surface relative flex h-full w-full flex-col overflow-hidden text-[#1B1612] select-none"
      style={{
        containerType: 'inline-size',
        backgroundColor: canvasData?.backgroundColor,
      }}
    >
      <div aria-hidden="true" className="paper-grain-overlay absolute inset-0" />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 z-20 w-12 ${spineShadow}`}
      />

      {/* GALLERY PLATE */}
      {page.layout === 'gallery-plate' && (
        <div className="relative flex h-full w-full flex-col">
          <div className="relative flex-1 min-h-0">
            <LivingPhoto
              config={page.livingPhoto}
              customVideoUrl={customVideoUrl}
              onDropVideo={handleDrop}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#120E0A]/78 via-[#120E0A]/28 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 px-7 pb-6 text-[#FBF7F0] sm:px-9 sm:pb-7">
              <p className="font-mono text-[9.5px] tracking-[0.18em] text-[#E6D5B8] uppercase">
                {page.chapterTitle}
              </p>
              <h2
                className="mt-1 font-display text-xl font-bold leading-tight sm:text-2xl"
                style={{ textWrap: 'balance' }}
              >
                {page.headline}
              </h2>
              {product && (
                <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#EDE3D2] tabular-nums">
                  <span>{product.name}</span>
                  <span>{formatPrice(product.price)}</span>
                </div>
              )}
            </div>
          </div>
          <span className="absolute right-5 top-4 z-10 font-mono text-[9.5px] tracking-[0.18em] text-[#F9F5EE]/80 tabular-nums">
            {folioStr}
          </span>
        </div>
      )}

      {/* LEAD STORY */}
      {page.layout === 'lead-story' && (
        <div className="flex h-full w-full flex-col px-7 py-6 sm:px-9 sm:py-7">
          <header className="mb-3 flex items-baseline justify-between gap-4 border-b border-[#1B1612]/18 pb-2">
            <span className="font-mono text-[9.5px] tracking-[0.18em] text-[#7A6B5B] uppercase truncate">
              {page.chapterTitle}
            </span>
            <span className="font-mono text-[9.5px] tracking-[0.18em] text-[#7A6B5B] tabular-nums">
              {folioStr}
            </span>
          </header>

          <h2
            className="font-display text-[clamp(1.35rem,2.2vw,2rem)] font-bold leading-[1.06] tracking-tight text-[#1B1612]"
            style={{ textWrap: 'balance' }}
          >
            {page.headline}
          </h2>
          <p className="mt-1.5 font-serif text-xs italic leading-snug text-[#4E4237] sm:text-[13px]">
            {page.deck}
          </p>

          <div className="my-4 flex-1 min-h-0 overflow-hidden">
            <LivingPhoto
              config={page.livingPhoto}
              customVideoUrl={customVideoUrl}
              onDropVideo={handleDrop}
            />
          </div>

          <footer className="grid grid-cols-1 gap-3 border-t border-[#1B1612]/18 pt-3 sm:grid-cols-12 sm:items-end">
            <p className="editorial-dropcap font-serif text-[11.5px] leading-[1.58] text-[#2B231C] line-clamp-3 sm:col-span-8">
              {page.body}
            </p>
            {product && (
              <div className="text-left sm:col-span-4 sm:text-right">
                <p className="font-display text-xs font-bold text-[#1B1612]">{product.name}</p>
                <p className="mt-0.5 font-mono text-[10.5px] text-[#8B261D] tabular-nums">
                  {formatPrice(product.price)}
                </p>
              </div>
            )}
          </footer>
        </div>
      )}

      {/* PRODUCT SHOWCASE */}
      {page.layout === 'product-showcase' && (
        <div className="flex h-full w-full flex-col justify-between px-8 py-6 sm:px-11 sm:py-8">
          <header className="flex items-center justify-between font-mono text-[9.5px] tracking-[0.18em] text-[#7A6B5B] uppercase">
            <span className="truncate">{page.chapterTitle}</span>
            <span className="tabular-nums">{folioStr}</span>
          </header>

          <div className="my-4 flex flex-1 min-h-0 flex-col justify-center">
            <div className="mx-auto h-full w-full max-h-[68%] overflow-hidden">
              <LivingPhoto
                config={page.livingPhoto}
                customVideoUrl={customVideoUrl}
                onDropVideo={handleDrop}
              />
            </div>
            <div className="mt-5 text-center">
              <h2
                className="mx-auto max-w-[26ch] font-display text-[clamp(1.2rem,1.9vw,1.65rem)] font-bold leading-tight text-[#1B1612]"
                style={{ textWrap: 'balance' }}
              >
                {product?.name ?? page.headline}
              </h2>
              <p className="mx-auto mt-1.5 max-w-[42ch] font-serif text-[11.5px] leading-relaxed text-[#4E4237] line-clamp-2">
                {page.deck}
              </p>
            </div>
          </div>

          <footer className="flex items-center justify-center gap-3 border-t border-[#1B1612]/16 pt-2.5 font-mono text-[10px] tracking-[0.1em] text-[#54493E] tabular-nums">
            {product && (
              <>
                <span>{product.origin}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#8B261D]">{formatPrice(product.price)}</span>
              </>
            )}
          </footer>
        </div>
      )}

      {/* TWO-COLUMN ESSAY */}
      {page.layout === 'two-column-essay' && (
        <div className="flex h-full w-full flex-col justify-between px-7 py-6 sm:px-9 sm:py-7">
          <header className="flex items-center justify-between border-b border-[#1B1612]/18 pb-2 font-mono text-[9.5px] tracking-[0.18em] text-[#7A6B5B] uppercase">
            <span className="truncate">{page.chapterTitle}</span>
            <span className="tabular-nums">{folioStr}</span>
          </header>

          <div className="my-4 grid flex-1 min-h-0 grid-cols-1 gap-5 sm:grid-cols-12 items-stretch">
            <div className="sm:col-span-7 overflow-hidden">
              <LivingPhoto
                config={page.livingPhoto}
                customVideoUrl={customVideoUrl}
                onDropVideo={handleDrop}
              />
            </div>

            <div className="flex flex-col justify-between sm:col-span-5">
              <div>
                <h2
                  className="font-display text-lg font-bold leading-[1.12] text-[#1B1612] sm:text-xl"
                  style={{ textWrap: 'balance' }}
                >
                  {page.headline}
                </h2>
                <p className="mt-3 editorial-dropcap font-serif text-[11.5px] leading-[1.6] text-[#2B231C] line-clamp-6">
                  {page.body}
                </p>
              </div>

              {page.pullQuote && (
                <blockquote className="my-3 border-y border-[#1B1612]/18 py-2.5 font-display text-sm italic leading-snug text-[#1B1612]">
                  {page.pullQuote}
                </blockquote>
              )}

              {product && (
                <div className="font-mono text-[10px] text-[#54493E] tabular-nums">
                  <span className="text-[#1B1612] font-medium">{product.name}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="text-[#8B261D]">{formatPrice(product.price)}</span>
                </div>
              )}
            </div>
          </div>

          <footer className="flex items-center justify-between font-serif text-[10.5px] italic text-[#7A6B5B]">
            <span className="truncate">{page.livingPhoto.caption}</span>
          </footer>
        </div>
      )}

      {/* FEATURE CALLOUT */}
      {page.layout === 'feature-callout' && (
        <div className="flex h-full w-full flex-col justify-between">
          <div className="relative h-[66%] w-full overflow-hidden">
            <LivingPhoto
              config={page.livingPhoto}
              customVideoUrl={customVideoUrl}
              onDropVideo={handleDrop}
            />
            <span className="absolute right-5 top-4 font-mono text-[9.5px] tracking-[0.18em] text-[#F9F5EE]/85 tabular-nums">
              {folioStr}
            </span>
          </div>

          <div className="flex flex-1 flex-col justify-between px-7 py-5 sm:px-10 sm:py-6">
            <div>
              <p className="font-mono text-[9.5px] tracking-[0.18em] text-[#8B261D] uppercase">
                {page.chapterTitle}
              </p>
              <h2
                className="mt-1 font-display text-xl font-bold leading-tight text-[#1B1612] sm:text-[1.6rem]"
                style={{ textWrap: 'balance' }}
              >
                {page.headline}
              </h2>
              <p className="mt-2 max-w-[48ch] font-serif text-[11.5px] leading-[1.58] text-[#3A3027] line-clamp-3">
                {page.body}
              </p>
            </div>

            {product && (
              <div className="flex items-baseline justify-between border-t border-[#1B1612]/16 pt-2.5 font-mono text-[10px] tabular-nums">
                <span className="text-[#1B1612]">{product.name}</span>
                <span className="text-[#8B261D]">{formatPrice(product.price)}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {watermarkNode}
      <CanvasLayer
        pageNumber={page.pageNumber}
        data={canvasData}
        mediaUrls={mediaUrls}
        readerNotes={readerNotes}
        quizSolved={quizSolved}
        onUpdateReaderNote={onUpdateReaderNote}
        onSolveQuiz={onSolveQuiz}
        onTriggerMagic={onTriggerMagic}
        onAdvancePage={onAdvancePage}
      />
    </article>
  );
}
