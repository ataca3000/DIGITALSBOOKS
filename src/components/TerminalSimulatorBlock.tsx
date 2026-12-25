import { useState } from 'react';
import { ArrowRight, CheckCircle2, CornerDownLeft, RotateCcw, TerminalSquare } from 'lucide-react';
import type { CanvasElement } from '../types/canvasEditor';

interface TerminalSimulatorBlockProps {
  el: CanvasElement;
  solved: boolean;
  interactive: boolean;
  onSolve: () => void;
  onAdvancePage?: () => void;
}

function normalizeCmd(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function TerminalSimulatorBlock({
  el,
  solved,
  interactive,
  onSolve,
  onAdvancePage,
}: TerminalSimulatorBlockProps) {
  const expectedLines = (el.terminalExpected ?? 'npm run build')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const safeLines = expectedLines.length > 0 ? expectedLines : ['npm run build'];
  const prompt = el.terminalPrompt || '~/proyecto $';

  const [stepIndex, setStepIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [history, setHistory] = useState<Array<{ kind: 'cmd' | 'err' | 'ok'; text: string }>>([]);
  const [showHint, setShowHint] = useState(false);
  const [wobbleKey, setWobbleKey] = useState(0);

  const isCompleted = solved || stepIndex >= safeLines.length;
  const activeExpected = safeLines[Math.min(stepIndex, safeLines.length - 1)];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (interactive || isCompleted) return;
    const raw = inputValue.trim();
    if (!raw) return;

    if (raw.toLowerCase() === 'clear') {
      setHistory([]);
      setInputValue('');
      return;
    }

    if (normalizeCmd(raw) === normalizeCmd(activeExpected)) {
      const nextStep = stepIndex + 1;
      setHistory((prev) => [
        ...prev,
        { kind: 'cmd', text: `${prompt} ${raw}` },
        ...(nextStep >= safeLines.length
          ? [{ kind: 'ok' as const, text: el.terminalOutput || 'Listo. Comando completado correctamente.' }]
          : [{ kind: 'ok' as const, text: `✓ Línea ${nextStep} de ${safeLines.length} verificada.` }]),
      ]);
      setInputValue('');
      setStepIndex(nextStep);
      setShowHint(false);
      if (nextStep >= safeLines.length) {
        onSolve();
      }
    } else {
      setHistory((prev) => [
        ...prev,
        { kind: 'cmd', text: `${prompt} ${raw}` },
        {
          kind: 'err',
          text: `No coincide con el comando esperado (${activeExpected.split(' ')[0]}…). Revisa la sintaxis.`,
        },
      ]);
      setWobbleKey((k) => k + 1);
      setInputValue('');
    }
  };

  const handleReset = () => {
    setStepIndex(0);
    setHistory([]);
    setInputValue('');
    setShowHint(false);
  };

  return (
    <div
      onPointerDown={(e) => {
        if (!interactive) e.stopPropagation();
      }}
      onWheel={(e) => {
        if (!interactive) e.stopPropagation();
      }}
      className="flex w-full flex-col overflow-hidden rounded-sm border border-[#C8A464]/42 bg-[#14100C] text-[#EFE7D8] shadow-[0_14px_34px_rgba(0,0,0,0.42)]"
    >
      {/* Editorial obsidian window bar */}
      <div className="flex items-center justify-between border-b border-[#F4EFE6]/12 bg-[#1E1813] px-[2.4cqw] py-[1.4cqw]">
        <div className="flex items-center gap-[1.4cqw] min-w-0">
          <div className="flex items-center gap-[0.9cqw]" aria-hidden="true">
            <span className="h-[1.5cqw] w-[1.5cqw] rounded-full bg-[#A14034]/85" />
            <span className="h-[1.5cqw] w-[1.5cqw] rounded-full bg-[#C8A464]/85" />
            <span className="h-[1.5cqw] w-[1.5cqw] rounded-full bg-[#537B60]/85" />
          </div>
          <TerminalSquare className="h-[2.3cqw] w-[2.3cqw] shrink-0 text-[#D8B064]" />
          <span className="truncate font-mono text-[1.7cqw] tracking-[0.12em] uppercase text-[#DFD2BA]">
            {el.terminalTitle || 'Terminal simulada'}
          </span>
        </div>

        <div className="flex items-center gap-[1.4cqw] shrink-0">
          {safeLines.length > 1 && !isCompleted && (
            <span className="font-mono text-[1.5cqw] tabular-nums text-[#C8A464]">
              {stepIndex + 1}/{safeLines.length}
            </span>
          )}
          {isCompleted ? (
            <span className="inline-flex items-center gap-[0.8cqw] font-mono text-[1.5cqw] text-[#8CC09C]">
              <CheckCircle2 className="h-[2.2cqw] w-[2.2cqw]" />
              <span>Completado</span>
            </span>
          ) : (
            el.terminalLockNext && (
              <span className="font-mono text-[1.4cqw] text-[#B8A994]">
                Escribe para avanzar
              </span>
            )
          )}
        </div>
      </div>

      {/* Task instruction */}
      <div className="border-b border-[#F4EFE6]/10 bg-[#191410] px-[2.6cqw] py-[1.6cqw]">
        <p className="font-serif text-[2.15cqw] leading-snug text-[#E8DEC8]">
          {el.terminalInstruction || `Escribe exactamente: ${safeLines[0]}`}
        </p>
        {!isCompleted && el.terminalHint && (
          <div className="mt-[1cqw] flex items-center gap-[1.5cqw]">
            <button
              type="button"
              disabled={interactive}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setShowHint((v) => !v);
              }}
              className="font-mono text-[1.5cqw] text-[#D8B064] underline-offset-2 hover:underline"
            >
              {showHint ? 'Ocultar pista' : 'Ver pista'}
            </button>
            {showHint && (
              <span className="font-mono text-[1.55cqw] text-[#C8B9A2]">
                {el.terminalHint}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Console transcript */}
      <div className="flex max-h-[28cqw] flex-col gap-[0.9cqw] overflow-y-auto px-[2.6cqw] py-[1.8cqw] font-mono text-[1.9cqw] leading-relaxed">
        {history.length === 0 && !isCompleted && (
          <p className="text-[#8E8170] italic">
            Simulador seguro: no se ejecuta código real en tu equipo.
          </p>
        )}

        {history.map((entry, i) => (
          <pre
            key={i}
            className={`whitespace-pre-wrap break-words font-mono ${
              entry.kind === 'cmd'
                ? 'text-[#E6C57A]'
                : entry.kind === 'err'
                  ? 'text-[#E38D81]'
                  : 'text-[#97CFA8]'
            }`}
          >
            {entry.text}
          </pre>
        ))}

        {isCompleted && history.length === 0 && (
          <pre className="whitespace-pre-wrap break-words font-mono text-[#97CFA8]">
            {`${prompt} ${safeLines[safeLines.length - 1]}\n${el.terminalOutput || 'Listo.'}`}
          </pre>
        )}
      </div>

      {/* Live command input OR completion footer */}
      {isCompleted ? (
        <div className="flex flex-wrap items-center justify-between gap-[1.5cqw] border-t border-[#537B60]/35 bg-[#19231C] px-[2.6cqw] py-[1.6cqw]">
          <button
            type="button"
            disabled={interactive}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              handleReset();
            }}
            className="inline-flex items-center gap-[0.9cqw] font-mono text-[1.6cqw] text-[#B8D8C2] hover:text-white"
          >
            <RotateCcw className="h-[2cqw] w-[2cqw]" />
            <span>Practicar de nuevo</span>
          </button>

          {!interactive && onAdvancePage && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onAdvancePage();
              }}
              className="inline-flex items-center gap-[1cqw] bg-[#2F6B45] px-[2.4cqw] py-[1.1cqw] font-mono text-[1.7cqw] text-[#FBF7F0] hover:bg-[#235234]"
            >
              <span>Siguiente página</span>
              <ArrowRight className="h-[2cqw] w-[2cqw]" />
            </button>
          )}
        </div>
      ) : (
        <form
          key={wobbleKey}
          onSubmit={handleSubmit}
          onPointerDown={(e) => {
            if (!interactive) e.stopPropagation();
          }}
          className={`flex items-center gap-[1.2cqw] border-t border-[#F4EFE6]/14 bg-[#100D0A] px-[2.4cqw] py-[1.4cqw] ${
            wobbleKey > 0 ? 'animate-quiz-wobble' : ''
          }`}
        >
          <span className="shrink-0 font-mono text-[1.8cqw] text-[#D8B064]">{prompt}</span>
          <input
            type="text"
            disabled={interactive}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
            placeholder="escribe el comando aquí…"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent font-mono text-[1.95cqw] text-[#F4EFE6] placeholder:text-[#6E6254] focus:outline-none"
          />
          <button
            type="submit"
            disabled={interactive}
            aria-label="Comprobar comando"
            className="inline-flex shrink-0 items-center justify-center rounded-sm bg-[#8B261D] px-[1.6cqw] py-[0.8cqw] font-mono text-[1.55cqw] text-[#FBF7F0] hover:bg-[#A63126]"
          >
            <CornerDownLeft className="h-[2cqw] w-[2cqw]" />
          </button>
        </form>
      )}
    </div>
  );
}
