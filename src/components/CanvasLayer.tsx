import { useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, Lightbulb, Sparkles } from 'lucide-react';
import type {
  CanvasElement,
  MagicEffectId,
  NotePaperStyle,
  PageCanvasData,
  QuizSolvedMap,
  ReaderNotesMap,
} from '../types/canvasEditor';
import { TerminalSimulatorBlock } from './TerminalSimulatorBlock';

interface CanvasLayerProps {
  pageNumber?: number;
  data?: PageCanvasData;
  mediaUrls: Record<string, string>;
  readerNotes?: ReaderNotesMap;
  quizSolved?: QuizSolvedMap;
  interactive?: boolean;
  selectedId?: string | null;
  onUpdateReaderNote?: (noteKey: string, value: string) => void;
  onSolveQuiz?: (quizKey: string) => void;
  onTriggerMagic?: (effect: MagicEffectId) => void;
  onAdvancePage?: () => void;
  onPointerDownElement?: (e: React.PointerEvent, el: CanvasElement) => void;
  onDoubleClickElement?: (el: CanvasElement) => void;
}

const NOTE_PAPER_CLASS: Record<NotePaperStyle, string> = {
  lined: 'note-paper-lined',
  grid: 'note-paper-grid',
  dotted: 'note-paper-dotted',
  blank: 'note-paper-blank',
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function CanvasLayer({
  pageNumber = 1,
  data,
  mediaUrls,
  readerNotes = {},
  quizSolved = {},
  interactive = false,
  selectedId = null,
  onUpdateReaderNote,
  onSolveQuiz,
  onTriggerMagic,
  onAdvancePage,
  onPointerDownElement,
  onDoubleClickElement,
}: CanvasLayerProps) {
  const [wrongState, setWrongState] = useState<Record<string, { idx: number; stamp: number }>>({});

  if (!data || data.elements.length === 0) return null;

  const sorted = [...data.elements].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <div
      className={`absolute inset-0 z-30 overflow-hidden ${
        interactive ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {sorted.map((el) => {
        const isSelected = interactive && selectedId === el.id;
        const resolvedSrc = el.mediaId ? mediaUrls[el.mediaId] || el.mediaUrl : el.mediaUrl;
        // Convert reference font size (based on 540px width) to responsive container width units
        const fontCqw = `${(((el.fontSize ?? 28) / 540) * 100).toFixed(2)}cqw`;
        const isNote = el.type === 'note';
        const isQuiz = el.type === 'quiz';
        const isFact = el.type === 'fact';
        const isTerminal = el.type === 'terminal';
        const noteKey = `${pageNumber}:${el.id}`;
        const noteValue = readerNotes[noteKey] ?? '';
        const isSolved = Boolean(quizSolved[noteKey]);
        const wrongInfo = wrongState[el.id];

        const handlePickOption = (idx: number) => {
          if (interactive || isSolved) return;
          if (idx === (el.quizCorrectIndex ?? 0)) {
            onSolveQuiz?.(noteKey);
          } else {
            setWrongState((prev) => ({
              ...prev,
              [el.id]: { idx, stamp: Date.now() },
            }));
          }
        };

        return (
          <div
            key={el.id}
            data-canvas-el={el.id}
            onPointerDown={
              interactive && onPointerDownElement
                ? (e) => {
                    e.stopPropagation();
                    onPointerDownElement(e, el);
                  }
                : undefined
            }
            onDoubleClick={
              interactive && onDoubleClickElement
                ? (e) => {
                    e.stopPropagation();
                    onDoubleClickElement(el);
                  }
                : undefined
            }
            style={{
              position: 'absolute',
              left: `${el.x}%`,
              top: `${el.y}%`,
              width: el.type === 'emoji' ? 'auto' : `${el.width}%`,
              height: isNote ? `${el.heightPct ?? 36}%` : undefined,
              transform: `translate(-50%, -50%) rotate(${el.rotation}deg)`,
              opacity: el.opacity,
              zIndex: el.zIndex,
            }}
            className={`${(isNote || isQuiz || isFact || isTerminal) && !interactive ? 'pointer-events-auto select-text' : 'select-none'} ${
              interactive ? 'cursor-move touch-none' : ''
            } ${
              isSelected
                ? 'outline-2 outline-dashed outline-[#D8B064] outline-offset-4'
                : interactive
                  ? 'hover:outline-1 hover:outline-dashed hover:outline-[#D8B064]/60 hover:outline-offset-2'
                  : ''
            }`}
          >
            {el.type === 'text' && (
              <div
                style={{
                  fontFamily: el.fontFamily ?? '"Playfair Display", Georgia, serif',
                  fontSize: fontCqw,
                  color: el.color ?? '#1B1612',
                  backgroundColor: el.bgColor && el.bgColor !== 'transparent' ? el.bgColor : undefined,
                  fontWeight: el.bold ? 700 : 400,
                  fontStyle: el.italic ? 'italic' : 'normal',
                  textAlign: el.textAlign ?? 'center',
                  lineHeight: 1.18,
                  padding: el.bgColor && el.bgColor !== 'transparent' ? '0.28em 0.55em' : '0.08em',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {el.text || 'Escribe tu texto'}
              </div>
            )}

            {el.type === 'emoji' && (
              <div
                style={{
                  fontSize: fontCqw,
                  lineHeight: 1,
                }}
                aria-label={el.emoji}
              >
                {el.emoji}
              </div>
            )}

            {el.type === 'image' && resolvedSrc && (
              <img
                src={resolvedSrc}
                alt="Elemento de media"
                draggable={false}
                style={{
                  borderRadius: `${el.borderRadius ?? 0}px`,
                }}
                className="block h-auto w-full object-cover shadow-md"
              />
            )}

            {el.type === 'video' && resolvedSrc && (
              <video
                src={resolvedSrc}
                autoPlay
                loop
                muted
                playsInline
                style={{
                  borderRadius: `${el.borderRadius ?? 0}px`,
                }}
                className="block h-auto w-full object-cover shadow-md"
              />
            )}

            {isNote && (
              <div
                className={`flex h-full w-full flex-col overflow-hidden border border-[#7A6347]/40 shadow-[0_8px_20px_rgba(27,22,18,0.14)] ${
                  NOTE_PAPER_CLASS[el.notePaperStyle ?? 'lined']
                }`}
              >
                <div className="flex items-center justify-between border-b border-[#7A6347]/28 bg-[#F4ECDC]/90 px-2.5 py-1">
                  <span className="truncate font-mono text-[1.85cqw] tracking-[0.14em] uppercase text-[#5C4A36]">
                    {el.noteTitle || 'Notas personales'}
                  </span>
                  <span className="font-mono text-[1.5cqw] text-[#8B7355]">✎</span>
                </div>
                {interactive ? (
                  <div className="flex-1 px-2.5 py-2 font-serif text-[2.2cqw] italic text-[#8B7355]/75">
                    {el.notePlaceholder || 'Espacio editable para apuntes del lector…'}
                  </div>
                ) : (
                  <textarea
                    value={noteValue}
                    onChange={(e) => onUpdateReaderNote?.(noteKey, e.target.value)}
                    onPointerDown={(e) => e.stopPropagation()}
                    onWheel={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    placeholder={el.notePlaceholder || 'Escribe tus notas aquí…'}
                    aria-label={el.noteTitle || 'Notas personales'}
                    className="h-full w-full flex-1 resize-none bg-transparent px-2.5 py-1.5 font-serif text-[2.6cqw] leading-[24px] text-[#241D17] placeholder:italic placeholder:text-[#8B7355]/65 focus:outline-none"
                  />
                )}
              </div>
            )}

            {isQuiz && (
              <div
                onPointerDown={(e) => {
                  if (!interactive) e.stopPropagation();
                }}
                className="flex w-full flex-col gap-[1.8cqw] border border-[#C8A464]/55 bg-[#FBF6EC]/96 p-[3.2cqw] text-[#1B1612] shadow-[0_14px_30px_rgba(27,22,18,0.28)]"
              >
                <div className="flex items-center justify-between border-b border-[#C8A464]/35 pb-[1.2cqw]">
                  <span className="inline-flex items-center gap-[1.1cqw] font-mono text-[1.8cqw] tracking-[0.16em] uppercase text-[#8B261D]">
                    {isSolved ? (
                      <CheckCircle2 className="h-[2.6cqw] w-[2.6cqw] text-[#2F6B45]" />
                    ) : (
                      <HelpCircle className="h-[2.6cqw] w-[2.6cqw]" />
                    )}
                    {isSolved ? '¡Respuesta correcta!' : 'Desafío interactivo'}
                  </span>
                  {el.quizLockNext && !isSolved && (
                    <span className="font-mono text-[1.55cqw] text-[#7A6347]">
                      Acierta para avanzar
                    </span>
                  )}
                </div>

                <p className="font-display text-[3.1cqw] font-bold leading-snug text-[#1B1612]">
                  {el.quizQuestion || '¿Cuál es la respuesta correcta?'}
                </p>

                <div className="flex flex-col gap-[1.3cqw]">
                  {(el.quizOptions ?? ['Opción A', 'Opción B', 'Opción C']).map((opt, idx) => {
                    const isCorrectOpt = idx === (el.quizCorrectIndex ?? 0);
                    const isWrongPick = !isSolved && wrongInfo?.idx === idx;
                    return (
                      <button
                        key={`${idx}-${isWrongPick ? wrongInfo.stamp : 0}`}
                        type="button"
                        disabled={interactive}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePickOption(idx);
                        }}
                        className={`flex items-start gap-[1.6cqw] border px-[2.2cqw] py-[1.4cqw] text-left font-serif text-[2.3cqw] leading-snug transition-colors ${
                          isSolved && isCorrectOpt
                            ? 'border-[#2F6B45] bg-[#E8F4EC] text-[#1E472D]'
                            : isWrongPick
                              ? 'animate-quiz-wobble border-[#B83A2D] bg-[#FBEBE8] text-[#7A231B]'
                              : 'border-[#7A6347]/30 bg-white/80 text-[#2B231C] hover:border-[#8B261D] hover:bg-[#F5ECD9]'
                        }`}
                      >
                        <span className="font-mono text-[2cqw] font-semibold text-[#8B261D]">
                          {OPTION_LETTERS[idx] ?? idx + 1}.
                        </span>
                        <span className="flex-1">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {!isSolved && wrongInfo && (
                  <p className="font-serif text-[2.1cqw] italic text-[#8B261D]">
                    ¡Casi! Intenta elegir otro inciso.
                  </p>
                )}

                {isSolved && (
                  <div className="space-y-[1.4cqw] border-t border-[#2F6B45]/25 pt-[1.6cqw]">
                    <p className="font-serif text-[2.25cqw] leading-relaxed text-[#253B2C]">
                      {el.quizExplanation || '¡Muy bien! Ya puedes continuar leyendo.'}
                    </p>
                    {!interactive && onAdvancePage && (
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onAdvancePage();
                        }}
                        className="inline-flex items-center gap-[1.2cqw] bg-[#2F6B45] px-[2.8cqw] py-[1.4cqw] font-mono text-[1.9cqw] text-[#FBF7F0] hover:bg-[#235234]"
                      >
                        <span>Siguiente página</span>
                        <ArrowRight className="h-[2.2cqw] w-[2.2cqw]" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {isFact && (() => {
              const accent = el.factAccent || '#8B261D';
              const hasBurst = Boolean(el.factMagicEffect && el.factMagicEffect !== 'none');
              return (
                <div
                  role={hasBurst && !interactive ? 'button' : undefined}
                  tabIndex={hasBurst && !interactive ? 0 : undefined}
                  onPointerDown={(e) => {
                    if (!interactive && hasBurst) e.stopPropagation();
                  }}
                  onClick={(e) => {
                    if (!interactive && hasBurst && el.factMagicEffect) {
                      e.stopPropagation();
                      onTriggerMagic?.(el.factMagicEffect);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (!interactive && hasBurst && el.factMagicEffect && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      e.stopPropagation();
                      onTriggerMagic?.(el.factMagicEffect);
                    }
                  }}
                  className={`flex w-full items-start gap-[2.2cqw] border border-[#7A6347]/30 bg-[#FCF8EF]/95 px-[2.8cqw] py-[2.2cqw] text-left shadow-[0_8px_22px_rgba(27,22,18,0.16)] ${
                    hasBurst && !interactive ? 'cursor-pointer transition-transform hover:-translate-y-0.5' : ''
                  }`}
                  style={{ borderLeftWidth: '4px', borderLeftColor: accent }}
                >
                  <div
                    className="mt-[0.3cqw] flex h-[4.8cqw] w-[4.8cqw] shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: `${accent}18`, color: accent }}
                  >
                    <Lightbulb className="h-[2.6cqw] w-[2.6cqw]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-mono text-[1.75cqw] font-semibold tracking-[0.16em] uppercase"
                        style={{ color: accent }}
                      >
                        {el.factLabel || '¿Sabías que?'}
                      </span>
                      {hasBurst && (
                        <Sparkles
                          className="h-[2.3cqw] w-[2.3cqw] opacity-80"
                          style={{ color: accent }}
                        />
                      )}
                    </div>
                    <p className="mt-[0.8cqw] font-serif text-[2.25cqw] leading-snug text-[#251E18]">
                      {el.factText || 'Escribe aquí un dato curioso o idea destacada.'}
                    </p>
                  </div>
                </div>
              );
            })()}

            {isTerminal && (
              <TerminalSimulatorBlock
                el={el}
                solved={isSolved}
                interactive={interactive}
                onSolve={() => onSolveQuiz?.(noteKey)}
                onAdvancePage={onAdvancePage}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
