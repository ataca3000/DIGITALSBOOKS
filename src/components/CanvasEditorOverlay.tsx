import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Feather,
  Heart,
  HelpCircle,
  ImagePlus,
  Italic,
  KeyRound,
  Layers,
  Lightbulb,
  Lock,
  Magnet,
  NotebookPen,
  RotateCcw,
  ShieldCheck,
  Smile,
  Sparkles,
  TerminalSquare,
  Trash2,
  Type,
  Undo2,
  Upload,
  Video,
} from 'lucide-react';
import { CATALOG_PAGES, TOTAL_PAGES } from '../data/catalogData';
import {
  BG_SWATCHES,
  COLOR_SWATCHES,
  COVER_THEMES,
  EDITOR_FONTS,
  EMOJI_GROUPS,
  MAGIC_EFFECT_OPTIONS,
  type BillingProvider,
  type BookSettings,
  type CanvasElement,
  type CanvasMap,
  type MagicEffectId,
  type NotePaperStyle,
  type PageCanvasData,
} from '../types/canvasEditor';
import { exportSealedBookJson, saveEditorPin, saveMediaBlob } from '../utils/canvasStorage';
import { isPlayBillingSupported } from '../utils/playBilling';
import { BUILT_IN_TEMPLATES, exportTemplatePack, parseTemplatePack } from '../utils/templates';
import { CanvasLayer } from './CanvasLayer';
import { CatalogPageView } from './CatalogPageView';
import { ClosedBookBackCover } from './ClosedBookBackCover';
import { PWAInstallButton } from './PWAInstallButton';
import { SignaturePad } from './SignaturePad';

type StudioTab = 'canvas' | 'cover' | 'templates' | 'rights' | 'guide';

interface CanvasEditorOverlayProps {
  open: boolean;
  initialPageNumber: number;
  canvasMap: CanvasMap;
  mediaUrls: Record<string, string>;
  customVideos: Record<number, string>;
  bookSettings: BookSettings;
  readerUnlocked: boolean;
  currentPin: string;
  onPinChange: (nextPin: string) => void;
  onUpdateSettings: (patch: Partial<BookSettings>) => void;
  onToggleReaderUnlocked: (unlocked: boolean) => void;
  onUpdatePage: (pageNumber: number, data: PageCanvasData) => void;
  onRegisterMedia: (id: string, url: string) => void;
  onDropVideo: (pageNumber: number, file: File) => void;
  onSealBook: () => void;
  onApplyTemplate: (nextSettings: Partial<BookSettings>, nextCanvasMap: CanvasMap) => void;
  onClose: () => void;
}

interface SnapGuides {
  x?: number;
  y?: number;
}

const SNAP_THRESHOLD = 2.6;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function CanvasEditorOverlay({
  open,
  initialPageNumber,
  canvasMap,
  mediaUrls,
  customVideos,
  bookSettings,
  readerUnlocked,
  currentPin,
  onPinChange,
  onUpdateSettings,
  onToggleReaderUnlocked,
  onUpdatePage,
  onRegisterMedia,
  onDropVideo,
  onSealBook,
  onApplyTemplate,
  onClose,
}: CanvasEditorOverlayProps) {
  const [studioTab, setStudioTab] = useState<StudioTab>('guide');
  const [pageNumber, setPageNumber] = useState(initialPageNumber);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [magnetEnabled, setMagnetEnabled] = useState(true);
  const [guides, setGuides] = useState<SnapGuides>({});
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showPinEditor, setShowPinEditor] = useState(false);
  const [newPin, setNewPin] = useState(currentPin);
  const [urlPromptOpen, setUrlPromptOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [confirmSealOpen, setConfirmSealOpen] = useState(false);
  const [coverPreviewSide, setCoverPreviewSide] = useState<'front' | 'back'>('front');
  const [templateName, setTemplateName] = useState('');
  const [templateDesc, setTemplateDesc] = useState('');
  const [templateFeedback, setTemplateFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [history, setHistory] = useState<PageCanvasData[]>([]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    rectW: number;
    rectH: number;
  } | null>(null);

  useEffect(() => {
    if (open) {
      setPageNumber(initialPageNumber);
      setSelectedId(null);
      setHistory([]);
      setGuides({});
      setShowEmojiPicker(false);
      setShowPinEditor(false);
      setUrlPromptOpen(false);
      setConfirmSealOpen(false);
    }
  }, [open, initialPageNumber]);

  const pageMeta = CATALOG_PAGES[Math.max(0, Math.min(TOTAL_PAGES - 1, pageNumber - 1))];
  const pageData: PageCanvasData = canvasMap[pageNumber] ?? {
    blankBackground: false,
    elements: [],
  };

  const selectedEl = pageData.elements.find((el) => el.id === selectedId) ?? null;

  const commitPage = (nextData: PageCanvasData, pushUndo = true) => {
    if (pushUndo) {
      setHistory((prev) => [...prev.slice(-14), pageData]);
    }
    onUpdatePage(pageNumber, nextData);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    onUpdatePage(pageNumber, prev);
  };

  const updateSelected = (patch: Partial<CanvasElement>, pushUndo = false) => {
    if (!selectedId) return;
    const nextElements = pageData.elements.map((el) =>
      el.id === selectedId ? { ...el, ...patch } : el
    );
    commitPage({ ...pageData, elements: nextElements }, pushUndo);
  };

  const nextZ = () =>
    pageData.elements.reduce((max, el) => Math.max(max, el.zIndex), 1) + 1;

  const addText = () => {
    const id = makeId('txt');
    const el: CanvasElement = {
      id,
      type: 'text',
      x: 50,
      y: 42,
      width: 62,
      rotation: 0,
      opacity: 1,
      zIndex: nextZ(),
      text: 'Escribe tu título',
      fontFamily: EDITOR_FONTS[0].family,
      fontSize: 34,
      color: pageData.backgroundColor === '#1B1612' ? '#F9F6F0' : '#1B1612',
      bgColor: 'transparent',
      bold: true,
      italic: false,
      textAlign: 'center',
    };
    commitPage({ ...pageData, elements: [...pageData.elements, el] });
    setSelectedId(id);
    setShowEmojiPicker(false);
  };

  const addEmoji = (emoji: string) => {
    const id = makeId('emj');
    const el: CanvasElement = {
      id,
      type: 'emoji',
      x: 50 + (Math.random() - 0.5) * 14,
      y: 50 + (Math.random() - 0.5) * 14,
      width: 16,
      rotation: 0,
      opacity: 1,
      zIndex: nextZ(),
      emoji,
      fontSize: 54,
    };
    commitPage({ ...pageData, elements: [...pageData.elements, el] });
    setSelectedId(id);
    setShowEmojiPicker(false);
  };

  const addNoteZone = () => {
    const id = makeId('note');
    const el: CanvasElement = {
      id,
      type: 'note',
      x: 50,
      y: 66,
      width: 78,
      heightPct: 34,
      rotation: 0,
      opacity: 0.98,
      zIndex: nextZ(),
      noteTitle: 'Notas personales',
      notePlaceholder: 'Escribe tus apuntes, reflexiones o respuestas…',
      notePaperStyle: 'lined',
    };
    commitPage({ ...pageData, elements: [...pageData.elements, el] });
    setSelectedId(id);
    setShowEmojiPicker(false);
  };

  const addQuizZone = () => {
    const id = makeId('quiz');
    const el: CanvasElement = {
      id,
      type: 'quiz',
      x: 50,
      y: 52,
      width: 82,
      rotation: 0,
      opacity: 1,
      zIndex: nextZ(),
      quizQuestion: '¿Qué aprendimos en esta página?',
      quizOptions: [
        'Primera opción',
        'Segunda opción (correcta)',
        'Tercera opción',
      ],
      quizCorrectIndex: 1,
      quizExplanation: '¡Muy bien! Aquí explicas brevemente por qué esta respuesta es la correcta.',
      quizLockNext: true,
    };
    commitPage({ ...pageData, elements: [...pageData.elements, el] });
    setSelectedId(id);
    setShowEmojiPicker(false);
  };

  const addFactCard = () => {
    const id = makeId('fact');
    const el: CanvasElement = {
      id,
      type: 'fact',
      x: 50,
      y: 80,
      width: 82,
      rotation: 0,
      opacity: 0.98,
      zIndex: nextZ(),
      factLabel: '¿Sabías que?',
      factText: 'Comparte aquí un dato curioso, cita breve o idea clave para destacar.',
      factAccent: '#8B261D',
      factMagicEffect: 'sparkles',
    };
    commitPage({ ...pageData, elements: [...pageData.elements, el] });
    setSelectedId(id);
    setShowEmojiPicker(false);
  };

  const addTerminalZone = () => {
    const id = makeId('term');
    const el: CanvasElement = {
      id,
      type: 'terminal',
      x: 50,
      y: 74,
      width: 86,
      rotation: 0,
      opacity: 1,
      zIndex: nextZ(),
      terminalTitle: 'Práctica en terminal',
      terminalPrompt: '~/proyecto $',
      terminalInstruction: 'Escribe el comando para compilar el proyecto:',
      terminalExpected: 'npm run build',
      terminalOutput: '✓ Compilación completada en 1.2s.\nListo para desplegar.',
      terminalHint: 'npm run build',
      terminalLockNext: false,
    };
    commitPage({ ...pageData, elements: [...pageData.elements, el] });
    setSelectedId(id);
    setShowEmojiPicker(false);
  };

  const handleImportTemplateFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const res = parseTemplatePack(text);
    if (!res.ok) {
      setTemplateFeedback({ ok: false, text: res.error });
      return;
    }
    onApplyTemplate(res.pack.settings, res.pack.canvasMap);
    setTemplateFeedback({
      ok: true,
      text: `Plantilla "${res.pack.name}" aplicada correctamente.`,
    });
  };

  const handleUploadMedia = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const isVideo = file.type.startsWith('video/');
    const mediaId = makeId(isVideo ? 'vid' : 'img');
    const objectUrl = URL.createObjectURL(file);

    onRegisterMedia(mediaId, objectUrl);
    await saveMediaBlob(mediaId, file);

    const el: CanvasElement = {
      id: makeId('med'),
      type: isVideo ? 'video' : 'image',
      x: 50,
      y: 50,
      width: isVideo ? 56 : 48,
      rotation: 0,
      opacity: 1,
      zIndex: nextZ(),
      mediaId,
      borderRadius: 4,
    };
    commitPage({ ...pageData, elements: [...pageData.elements, el] });
    setSelectedId(el.id);
  };

  const handleAddMediaUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = urlInput.trim();
    if (!cleaned) return;
    const isVideo = /\.(mp4|webm|mov|m4v)(\?|$)/i.test(cleaned);
    const el: CanvasElement = {
      id: makeId('med'),
      type: isVideo ? 'video' : 'image',
      x: 50,
      y: 50,
      width: isVideo ? 56 : 48,
      rotation: 0,
      opacity: 1,
      zIndex: nextZ(),
      mediaUrl: cleaned,
      borderRadius: 4,
    };
    commitPage({ ...pageData, elements: [...pageData.elements, el] });
    setSelectedId(el.id);
    setUrlInput('');
    setUrlPromptOpen(false);
  };

  const duplicateSelected = () => {
    if (!selectedEl) return;
    const copy: CanvasElement = {
      ...selectedEl,
      id: makeId(selectedEl.type),
      x: Math.min(92, selectedEl.x + 5),
      y: Math.min(92, selectedEl.y + 5),
      zIndex: nextZ(),
    };
    commitPage({ ...pageData, elements: [...pageData.elements, copy] });
    setSelectedId(copy.id);
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    commitPage({
      ...pageData,
      elements: pageData.elements.filter((el) => el.id !== selectedId),
    });
    setSelectedId(null);
  };

  const shiftZ = (delta: number) => {
    if (!selectedEl) return;
    updateSelected({ zIndex: Math.max(1, selectedEl.zIndex + delta) }, true);
  };

  const handleElPointerDown = (e: React.PointerEvent, el: CanvasElement) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    setSelectedId(el.id);
    setHistory((prev) => [...prev.slice(-14), pageData]);
    dragRef.current = {
      id: el.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: el.x,
      origY: el.y,
      rectW: rect.width,
      rectH: rect.height,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleStagePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;

    const dxPct = ((e.clientX - drag.startClientX) / drag.rectW) * 100;
    const dyPct = ((e.clientY - drag.startClientY) / drag.rectH) * 100;
    let nextX = Math.max(2, Math.min(98, drag.origX + dxPct));
    let nextY = Math.max(2, Math.min(98, drag.origY + dyPct));

    const nextGuides: SnapGuides = {};
    if (magnetEnabled) {
      const targetXs = [50, 8, 92];
      const targetYs = [50, 8, 92];
      for (const other of pageData.elements) {
        if (other.id !== drag.id) {
          targetXs.push(other.x);
          targetYs.push(other.y);
        }
      }

      for (const tx of targetXs) {
        if (Math.abs(nextX - tx) <= SNAP_THRESHOLD) {
          nextX = tx;
          nextGuides.x = tx;
          break;
        }
      }
      for (const ty of targetYs) {
        if (Math.abs(nextY - ty) <= SNAP_THRESHOLD) {
          nextY = ty;
          nextGuides.y = ty;
          break;
        }
      }
    }

    setGuides(nextGuides);
    onUpdatePage(pageNumber, {
      ...pageData,
      elements: pageData.elements.map((el) =>
        el.id === drag.id ? { ...el, x: nextX, y: nextY } : el
      ),
    });
  };

  const handleStagePointerUp = () => {
    dragRef.current = null;
    setGuides({});
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPin.trim();
    if (cleaned.length < 2) return;
    saveEditorPin(cleaned);
    onPinChange(cleaned);
    setShowPinEditor(false);
  };

  const switchPage = (nextNum: number) => {
    const clamped = Math.max(1, Math.min(TOTAL_PAGES, nextNum));
    setPageNumber(clamped);
    setSelectedId(null);
    setHistory([]);
    setGuides({});
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#120F0C] text-[#F4EFE6]"
      role="dialog"
      aria-modal="true"
      aria-label="Estudio de personalización Digital & Books"
    >
      {/* Top Studio Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4EFE6]/12 bg-[#1A1511] px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="font-display text-base font-bold text-[#FBF7F0] whitespace-nowrap">
            Digital & Books
          </span>

          {/* Studio Mode Tabs */}
          <nav className="flex flex-wrap items-center gap-1 border-l border-[#F4EFE6]/15 pl-3">
            {(
              [
                { id: 'guide', label: 'Instructivo', Icon: BookOpen },
                { id: 'canvas', label: 'Lienzo libre', Icon: Magnet },
                { id: 'cover', label: 'Portada piel', Icon: Type },
                { id: 'templates', label: 'Plantillas', Icon: Layers },
                { id: 'rights', label: 'Firma y Pago', Icon: ShieldCheck },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setStudioTab(id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[10.5px] whitespace-nowrap transition-colors ${
                  studioTab === id
                    ? 'bg-[#8B261D] text-[#FBF7F0]'
                    : 'text-[#C8B9A2] hover:bg-[#F4EFE6]/10 hover:text-[#F4EFE6]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Right: Install PWA, PIN & Close */}
        <div className="flex items-center gap-2">
          <PWAInstallButton compact />
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNewPin(currentPin);
                setShowPinEditor((v) => !v);
              }}
              title="Cambiar clave del candado"
              className="flex h-8 w-8 items-center justify-center border border-[#F4EFE6]/18 text-[#C8B9A2] hover:border-[#D8B064] hover:text-[#E6C57A]"
            >
              <KeyRound className="h-3.5 w-3.5" />
            </button>

            {showPinEditor && (
              <form
                onSubmit={handleSavePin}
                className="absolute right-0 top-10 z-50 w-56 space-y-2 border border-[#C8A464]/35 bg-[#1C1712] p-3 shadow-2xl"
              >
                <p className="font-mono text-[10px] text-[#C8A464]">Nueva clave del candado</p>
                <input
                  type="text"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  maxLength={12}
                  className="w-full border border-[#F4EFE6]/20 bg-[#120F0C] px-2.5 py-1.5 font-mono text-xs text-[#F4EFE6] focus:border-[#D8B064] focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full bg-[#8B261D] py-1.5 font-mono text-[11px] text-[#FBF7F0] hover:bg-[#6E1C15]"
                >
                  Guardar clave
                </button>
              </form>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 bg-[#8B261D] px-3.5 py-1.5 font-mono text-[11px] text-[#FBF7F0] hover:bg-[#6E1C15] whitespace-nowrap"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Cerrar y bloquear</span>
          </button>
        </div>
      </header>

      {/* TAB 1: INSTRUCTIVO, LICENCIA MIT & GITHUB SPONSORS */}
      {studioTab === 'guide' && (
        <div className="editorial-scroll flex-1 overflow-y-auto px-5 py-7 sm:px-10">
          <div className="mx-auto max-w-4xl space-y-7">
            <div className="border-b border-[#F4EFE6]/14 pb-5">
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#D8B064] uppercase">
                Digital & Books · Licencia MIT
              </p>
              <h1 className="mt-1.5 font-display text-3xl font-bold text-[#FBF7F0] sm:text-4xl">
                Guía de personalización y despliegue propio
              </h1>
              <p className="mt-2 max-w-[66ch] font-serif text-sm leading-relaxed text-[#C8B9A2]">
                Todas las páginas de lectura (1 a 49) permanecen en pantalla completa pura sin botones ni distracciones. Este panel se abre únicamente desde el candado permanente de la página 50 para que personalices, protejas o monetices tu propia obra.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <section className="space-y-2 border-t border-[#D8B064]/35 pt-4">
                <p className="font-mono text-[10px] text-[#D8B064]">01 · Lienzo magnético libre</p>
                <h2 className="font-display text-xl font-bold text-[#FBF7F0]">
                  Edita cualquier página de 1 a 50
                </h2>
                <p className="font-serif text-sm leading-relaxed text-[#D8CCB8]">
                  Abre la pestaña <strong>Lienzo libre</strong>, selecciona la página y añade textos con 5 fuentes y colores, emojis, fotos o videos MP4/WebM en bucle. Activa el botón <strong>Imán</strong> para alinear elementos automáticamente al centro o a los bordes.
                </p>
              </section>

              <section className="space-y-2 border-t border-[#D8B064]/35 pt-4">
                <p className="font-mono text-[10px] text-[#D8B064]">02 · Portadas tipo piel o libro</p>
                <h2 className="font-display text-xl font-bold text-[#FBF7F0]">
                  Elige el material de encuadernación
                </h2>
                <p className="font-serif text-sm leading-relaxed text-[#D8CCB8]">
                  En <strong>Portada piel</strong> puedes alternar entre Piel Espresso, Piel Burdeos, Piel Biblioteca, Piel Medianoche, Lino Marfil o Revista Editorial, además de personalizar el título, subtítulo y etiqueta de edición.
                </p>
              </section>

              <section className="space-y-2 border-t border-[#D8B064]/35 pt-4">
                <p className="font-mono text-[10px] text-[#D8B064]">03 · Videos vivos estilo periódico</p>
                <h2 className="font-display text-xl font-bold text-[#FBF7F0]">
                  Arrastra MP4 / WebM directamente
                </h2>
                <p className="font-serif text-sm leading-relaxed text-[#D8CCB8]">
                  Además de subir clips desde el editor, puedes arrastrar un video en bucle desde tu computadora directamente sobre el marco visual de cualquier página del libro abierto.
                </p>
              </section>

              <section className="space-y-2 border-t border-[#D8B064]/35 pt-4">
                <p className="font-mono text-[10px] text-[#D8B064]">04 · Notas del lector / Cuadernos</p>
                <h2 className="font-display text-xl font-bold text-[#FBF7F0]">
                  Convierte cualquier página en cuaderno de trabajo
                </h2>
                <p className="font-serif text-sm leading-relaxed text-[#D8CCB8]">
                  En <strong>Lienzo libre</strong> pulsa <strong>Notas</strong> para insertar zonas editables (rayas, cuadrícula, puntos o blanco). Cada lector o alumno escribe y guarda sus apuntes localmente en su dispositivo, incluso si el libro está sellado.
                </p>
              </section>

              <section className="space-y-2 border-t border-[#D8B064]/35 pt-4">
                <p className="font-mono text-[10px] text-[#D8B064]">05 · Modo Firma y Sellado</p>
                <h2 className="font-display text-xl font-bold text-[#FBF7F0]">
                  Sella tu obra y reemplaza el candado por tu firma
                </h2>
                <p className="font-serif text-sm leading-relaxed text-[#D8CCB8]">
                  En <strong>Firma y Pago</strong> dibuja tu firma o usa tipografía caligráfica, activa el sello de lacre y exporta <code className="font-mono text-xs text-[#E6C57A]">book-config.sealed.json</code>. Al desplegar con <code className="font-mono text-xs text-[#E6C57A]">?sealed=1</code> o en modo sellado, el candado desaparece para siempre.
                </p>
              </section>

              <section className="space-y-2 border-t border-[#D8B064]/35 pt-4">
                <p className="font-mono text-[10px] text-[#D8B064]">06 · Firebase Hosting y Play Billing</p>
                <h2 className="font-display text-xl font-bold text-[#FBF7F0]">
                  Escala de forma nativa en Google
                </h2>
                <p className="font-serif text-sm leading-relaxed text-[#D8CCB8]">
                  El proyecto incluye <code className="font-mono text-xs text-[#E6C57A]">firebase.json</code> listo para Firebase Hosting (<code className="font-mono text-xs text-[#E6C57A]">firebase deploy --only hosting</code>) y soporte nativo para <strong>Google Play Billing</strong> vía Digital Goods API al empaquetar tu PWA como app Android (TWA), además de Stripe opcional.
                </p>
              </section>

              <section className="space-y-2 border-t border-[#D8B064]/35 pt-4 md:col-span-2">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="max-w-[58ch]">
                    <p className="font-mono text-[10px] text-[#D8B064]">07 · App offline (PWA + Service Worker)</p>
                    <h2 className="mt-1 font-display text-xl font-bold text-[#FBF7F0]">
                      Lleva el libro sin conexión en cualquier dispositivo
                    </h2>
                    <p className="mt-1 font-serif text-sm leading-relaxed text-[#D8CCB8]">
                      El Service Worker almacena automáticamente las 50 páginas, estilos, tipografías e imágenes editoriales para que los lectores puedan instalar el libro en iOS, Android o escritorio y hojearlo incluso sin internet.
                    </p>
                  </div>
                  <div className="shrink-0">
                    <PWAInstallButton />
                  </div>
                </div>
              </section>
            </div>

            {/* LinkedIn & MIT Open Source Support */}
            <div className="flex flex-col justify-between gap-5 border-y border-[#F4EFE6]/16 py-6 sm:flex-row sm:items-center">
              <div className="max-w-[54ch]">
                <h3 className="font-display text-xl font-bold text-[#FBF7F0]">
                  Código abierto · Licencia MIT
                </h3>
                <p className="mt-1 font-serif text-xs leading-relaxed text-[#C8B9A2]">
                  Puedes bifurcar, desplegar, conectar tu analítica propia y usar <strong>Digital & Books</strong> para catálogos, cursos o libros interactivos comerciales sin costo. Si el proyecto te resulta útil, considera apoyarlo.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href={bookSettings.githubSponsorUrl || 'https://github.com/sponsors'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#8B261D] px-4 py-2.5 font-mono text-xs text-[#FBF7F0] transition-colors hover:bg-[#6E1C15] whitespace-nowrap"
                >
                  <Heart className="h-3.5 w-3.5" />
                  <span>GitHub Sponsors</span>
                </a>
                <a
                  href={bookSettings.githubRepoUrl || 'https://github.com'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 border border-[#F4EFE6]/22 px-4 py-2.5 font-mono text-xs text-[#E8DEC8] transition-colors hover:border-[#D8B064] whitespace-nowrap"
                >
                  <span>Repositorio MIT</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PORTADAS TIPO PIEL / LIBRO */}
      {studioTab === 'cover' && (
        <div className="editorial-scroll flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-6 lg:flex-row lg:items-start lg:justify-center lg:px-10">
          {/* Live Cover Preview (Front / Exterior Back Cover) */}
          <div className="mx-auto w-full max-w-[360px] shrink-0 space-y-3">
            <div className="flex items-center gap-1 border border-[#F4EFE6]/16 bg-[#18130F] p-1">
              <button
                type="button"
                onClick={() => setCoverPreviewSide('front')}
                className={`flex-1 py-1.5 font-mono text-[10.5px] transition-colors ${
                  coverPreviewSide === 'front'
                    ? 'bg-[#8B261D] text-[#FBF7F0]'
                    : 'text-[#C8B9A2] hover:text-[#F4EFE6]'
                }`}
              >
                Portada (Frente)
              </button>
              <button
                type="button"
                onClick={() => setCoverPreviewSide('back')}
                className={`flex-1 py-1.5 font-mono text-[10.5px] transition-colors ${
                  coverPreviewSide === 'back'
                    ? 'bg-[#8B261D] text-[#FBF7F0]'
                    : 'text-[#C8B9A2] hover:text-[#F4EFE6]'
                }`}
              >
                Pasta trasera
              </button>
            </div>
            <div className="aspect-[0.74/1] w-full overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.72)]">
              {coverPreviewSide === 'front' ? (
                <CatalogPageView
                  page={CATALOG_PAGES[0]}
                  side="single"
                  customVideoUrl={customVideos[1]}
                  canvasData={canvasMap[1]}
                  mediaUrls={mediaUrls}
                  bookSettings={bookSettings}
                />
              ) : (
                <ClosedBookBackCover bookSettings={bookSettings} showFlipButton={false} />
              )}
            </div>
          </div>

          {/* Cover Controls */}
          <div className="w-full max-w-lg space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#FBF7F0]">
                Material de portada y contraportada
              </h2>
              <p className="mt-1 font-serif text-xs text-[#B8A994]">
                Se aplica automáticamente a la página 1 y la página 50.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {COVER_THEMES.map((t) => {
                  const active = bookSettings.coverTheme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onUpdateSettings({ coverTheme: t.id })}
                      className={`flex items-center gap-3 border p-3 text-left transition-colors ${
                        active
                          ? 'border-[#D8B064] bg-[#D8B064]/12'
                          : 'border-[#F4EFE6]/16 bg-[#18130F] hover:border-[#F4EFE6]/35'
                      }`}
                    >
                      <span
                        className="h-9 w-9 shrink-0 border border-[#F4EFE6]/25"
                        style={{ backgroundColor: t.swatchHex }}
                      />
                      <span className="min-w-0">
                        <span className="block font-display text-sm font-bold text-[#FBF7F0] truncate">
                          {t.label}
                        </span>
                        <span className="block font-serif text-[10.5px] text-[#B8A994] truncate">
                          {t.subtitle}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 border-t border-[#F4EFE6]/14 pt-5">
              <label className="block">
                <span className="mb-1 block font-mono text-[10px] text-[#C8A464]">
                  Título del libro o catálogo
                </span>
                <input
                  type="text"
                  value={bookSettings.bookTitle}
                  onChange={(e) => onUpdateSettings({ bookTitle: e.target.value })}
                  className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-2 font-display text-sm text-[#FBF7F0] focus:border-[#D8B064] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-mono text-[10px] text-[#C8A464]">Subtítulo</span>
                <input
                  type="text"
                  value={bookSettings.bookSubtitle}
                  onChange={(e) => onUpdateSettings({ bookSubtitle: e.target.value })}
                  className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-2 font-serif text-xs text-[#FBF7F0] focus:border-[#D8B064] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-mono text-[10px] text-[#C8A464]">
                  Etiqueta de edición
                </span>
                <input
                  type="text"
                  value={bookSettings.editionLabel}
                  onChange={(e) => onUpdateSettings({ editionLabel: e.target.value })}
                  className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-2 font-mono text-xs text-[#FBF7F0] focus:border-[#D8B064] focus:outline-none"
                />
              </label>

              <div className="border-t border-[#F4EFE6]/14 pt-4">
                <p className="mb-2 flex items-center gap-1.5 font-mono text-[10px] text-[#C8A464] uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Efecto mágico global al pasar página</span>
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {MAGIC_EFFECT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSettings({ defaultMagicEffect: opt.id })}
                      className={`flex items-center justify-center gap-1.5 border py-2 font-mono text-[10.5px] transition-colors ${
                        bookSettings.defaultMagicEffect === opt.id
                          ? 'border-[#D8B064] bg-[#D8B064]/18 text-[#E6C57A]'
                          : 'border-[#F4EFE6]/16 text-[#C8B9A2] hover:border-[#F4EFE6]/35'
                      }`}
                    >
                      <span>{opt.emoji}</span>
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 font-serif text-[10.5px] text-[#9E907C]">
                  Recomendado: dejar en <strong>Sin efecto</strong> y activar mariposas o destellos solo en páginas clave o dentro de tarjetas <strong>¿Sabías que?</strong> en <strong>Lienzo libre</strong>.
                </p>
              </div>

              {/* Physical Clasp & Exterior Back Cover Editor */}
              <div className="space-y-3 border-t border-[#F4EFE6]/14 pt-4">
                <p className="font-mono text-[10px] text-[#C8A464] uppercase">
                  Broche físico y pasta trasera (libro cerrado)
                </p>

                <label className="flex items-center justify-between font-serif text-xs text-[#E8DEC8]">
                  <span>Incluir broche de latón para abrir la portada</span>
                  <input
                    type="checkbox"
                    checked={bookSettings.hasClasp}
                    onChange={(e) => onUpdateSettings({ hasClasp: e.target.checked })}
                    className="h-4 w-4 accent-[#8B261D]"
                  />
                </label>

                {bookSettings.hasClasp && (
                  <label className="block">
                    <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                      Texto accesible del broche
                    </span>
                    <input
                      type="text"
                      value={bookSettings.claspLabel}
                      onChange={(e) => onUpdateSettings({ claspLabel: e.target.value })}
                      className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-1.5 font-mono text-xs text-[#FBF7F0]"
                    />
                  </label>
                )}

                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                    Etiqueta superior (pasta trasera)
                  </span>
                  <input
                    type="text"
                    value={bookSettings.backCoverBadge}
                    onChange={(e) => onUpdateSettings({ backCoverBadge: e.target.value })}
                    onFocus={() => setCoverPreviewSide('back')}
                    className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-1.5 font-mono text-xs text-[#FBF7F0]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                    Titular de pasta trasera
                  </span>
                  <input
                    type="text"
                    value={bookSettings.backCoverHeading}
                    onChange={(e) => onUpdateSettings({ backCoverHeading: e.target.value })}
                    onFocus={() => setCoverPreviewSide('back')}
                    className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-1.5 font-display text-sm text-[#FBF7F0]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                    Sinopsis o mensaje del autor
                  </span>
                  <textarea
                    rows={3}
                    value={bookSettings.backCoverSynopsis}
                    onChange={(e) => onUpdateSettings({ backCoverSynopsis: e.target.value })}
                    onFocus={() => setCoverPreviewSide('back')}
                    className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-2 font-serif text-xs text-[#FBF7F0]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                    Enlace opcional en pasta trasera (URL)
                  </span>
                  <input
                    type="url"
                    value={bookSettings.backCoverUrl}
                    onChange={(e) => onUpdateSettings({ backCoverUrl: e.target.value })}
                    onFocus={() => setCoverPreviewSide('back')}
                    placeholder="https://tu-sitio-o-catalogo.com"
                    className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-1.5 font-mono text-xs text-[#FBF7F0]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                    Pie editorial (pasta trasera)
                  </span>
                  <input
                    type="text"
                    value={bookSettings.backCoverFooter}
                    onChange={(e) => onUpdateSettings({ backCoverFooter: e.target.value })}
                    onFocus={() => setCoverPreviewSide('back')}
                    className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-1.5 font-mono text-xs text-[#FBF7F0]"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: SHAREABLE TEMPLATES & EFFECT PACKS */}
      {studioTab === 'templates' && (
        <div className="editorial-scroll flex-1 overflow-y-auto px-5 py-7 sm:px-10">
          <div className="mx-auto max-w-4xl space-y-7">
            <div className="border-b border-[#F4EFE6]/14 pb-4">
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#D8B064] uppercase">
                Estándar abierto · JSON
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold text-[#FBF7F0]">
                Plantillas y efectos compartibles
              </h2>
              <p className="mt-1.5 max-w-[66ch] font-serif text-sm text-[#C8B9A2]">
                Aplica una plantilla base en un clic o exporta tu portada, broche, pasta trasera, tarjetas <strong>¿Sabías que?</strong>, preguntas y efectos selectivos para compartirlos con otros autores, escuelas o equipos.
              </p>
            </div>

            {templateFeedback && (
              <div
                className={`border px-4 py-2.5 font-mono text-xs ${
                  templateFeedback.ok
                    ? 'border-[#2F6B45] bg-[#2F6B45]/18 text-[#BFE5CB]'
                    : 'border-[#B83A2D] bg-[#8B261D]/20 text-[#F4B6AD]'
                }`}
              >
                {templateFeedback.text}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {BUILT_IN_TEMPLATES.map((tpl) => {
                const swatch =
                  COVER_THEMES.find((t) => t.id === tpl.settings.coverTheme)?.swatchHex ??
                  '#2E2017';
                return (
                  <article
                    key={tpl.id}
                    className="flex flex-col justify-between border border-[#F4EFE6]/16 bg-[#18130F] p-5"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <span
                          className="h-8 w-8 shrink-0 border border-[#F4EFE6]/25"
                          style={{ backgroundColor: swatch }}
                        />
                        <h3 className="font-display text-xl font-bold text-[#FBF7F0]">
                          {tpl.name}
                        </h3>
                      </div>
                      <p className="mt-3 font-serif text-xs leading-relaxed text-[#C8B9A2]">
                        {tpl.description}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[#F4EFE6]/10 pt-3">
                      <span className="font-mono text-[9.5px] text-[#9E907C]">
                        {tpl.settings.hasClasp ? 'Con broche' : 'Sin broche'} ·{' '}
                        {Object.keys(tpl.canvasMap).length} pág. prep.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onApplyTemplate(tpl.settings, tpl.canvasMap);
                          setTemplateFeedback({
                            ok: true,
                            text: `Se aplicó la plantilla "${tpl.name}".`,
                          });
                        }}
                        className="bg-[#8B261D] px-3.5 py-1.5 font-mono text-[10.5px] text-[#FBF7F0] hover:bg-[#6E1C15]"
                      >
                        Aplicar
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-6 border-t border-[#F4EFE6]/14 pt-6 md:grid-cols-2">
              <section className="space-y-3 border border-[#D8B064]/35 bg-[#18130F] p-5">
                <p className="font-mono text-[10px] text-[#D8B064] uppercase">
                  Exportar mi plantilla
                </p>
                <p className="font-serif text-xs text-[#C8B9A2]">
                  Descarga un archivo <code className="font-mono text-[#E6C57A]">.template.json</code> listo para compartir en GitHub, tu clase o tu equipo.
                </p>
                <input
                  type="text"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="Nombre (ej. Cuento de Ciencia)"
                  className="w-full border border-[#F4EFE6]/20 bg-[#120F0C] px-3 py-1.5 font-mono text-xs text-[#FBF7F0]"
                />
                <input
                  type="text"
                  value={templateDesc}
                  onChange={(e) => setTemplateDesc(e.target.value)}
                  placeholder="Descripción breve opcional"
                  className="w-full border border-[#F4EFE6]/20 bg-[#120F0C] px-3 py-1.5 font-serif text-xs text-[#FBF7F0]"
                />
                <button
                  type="button"
                  onClick={() => {
                    exportTemplatePack(templateName, templateDesc, bookSettings, canvasMap);
                    setTemplateFeedback({
                      ok: true,
                      text: 'Archivo .template.json descargado y listo para compartir.',
                    });
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 bg-[#D8B064] px-4 py-2 font-mono text-xs font-medium text-[#16120E] hover:bg-[#E5C37A]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Exportar plantilla (.json)</span>
                </button>
              </section>

              <section className="flex flex-col justify-between space-y-3 border border-[#F4EFE6]/16 bg-[#18130F] p-5">
                <div className="space-y-2">
                  <p className="font-mono text-[10px] text-[#D8B064] uppercase">
                    Importar plantilla compartida
                  </p>
                  <p className="font-serif text-xs leading-relaxed text-[#C8B9A2]">
                    Carga cualquier archivo <code className="font-mono text-[#E6C57A]">.template.json</code> o <code className="font-mono text-[#E6C57A]">book-config.sealed.json</code> creado con Digital & Books para reutilizar su diseño y efectos al instante.
                  </p>
                </div>
                <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 border border-[#D8B064]/55 px-4 py-2.5 font-mono text-xs text-[#E6C57A] hover:bg-[#D8B064]/12">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Cargar archivo .json</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    className="sr-only"
                    onChange={handleImportTemplateFile}
                  />
                </label>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DERECHOS DE AUTOR & MONETIZACIÓN OPCIONAL STRIPE */}
      {studioTab === 'rights' && (
        <div className="editorial-scroll flex-1 overflow-y-auto px-5 py-7 sm:px-10">
          <div className="mx-auto grid max-w-4xl grid-cols-1 gap-8 md:grid-cols-2">
            {/* Copyright protection */}
            <section className="space-y-4">
              <div className="border-b border-[#F4EFE6]/14 pb-3">
                <p className="font-mono text-[10px] text-[#D8B064] uppercase">
                  Propiedad intelectual
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#FBF7F0]">
                  Derechos de autor
                </h2>
              </div>

              <label className="block">
                <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                  Autor o estudio propietario
                </span>
                <input
                  type="text"
                  value={bookSettings.authorName}
                  onChange={(e) => onUpdateSettings({ authorName: e.target.value })}
                  className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-2 font-serif text-sm text-[#FBF7F0] focus:border-[#D8B064] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">Año</span>
                  <input
                    type="text"
                    value={bookSettings.copyrightYear}
                    onChange={(e) => onUpdateSettings({ copyrightYear: e.target.value })}
                    className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-2 font-mono text-xs text-[#FBF7F0] tabular-nums"
                  />
                </label>
                <label className="col-span-2 block">
                  <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                    Aviso legal (colofón)
                  </span>
                  <input
                    type="text"
                    value={bookSettings.copyrightNotice}
                    onChange={(e) => onUpdateSettings({ copyrightNotice: e.target.value })}
                    className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-2 font-serif text-xs text-[#FBF7F0]"
                  />
                </label>
              </div>

              <label className="flex items-center justify-between border-t border-[#F4EFE6]/12 pt-3 font-serif text-sm text-[#E8DEC8]">
                <span>Mostrar marca de agua discreta en páginas</span>
                <input
                  type="checkbox"
                  checked={bookSettings.showWatermark}
                  onChange={(e) => onUpdateSettings({ showWatermark: e.target.checked })}
                  className="h-4 w-4 accent-[#8B261D]"
                />
              </label>

              {bookSettings.showWatermark && (
                <label className="block font-mono text-[10px] text-[#B8A994]">
                  <div className="mb-1 flex justify-between">
                    <span>Intensidad de marca de agua</span>
                    <span className="text-[#E6C57A] tabular-nums">
                      {Math.round(bookSettings.watermarkOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.04}
                    max={0.28}
                    step={0.01}
                    value={bookSettings.watermarkOpacity}
                    onChange={(e) =>
                      onUpdateSettings({ watermarkOpacity: Number(e.target.value) })
                    }
                    className="brass-scrubber w-full"
                  />
                </label>
              )}

              <label className="flex items-center justify-between font-serif text-sm text-[#E8DEC8]">
                <span>Bloquear clic derecho y arrastre de imágenes</span>
                <input
                  type="checkbox"
                  checked={bookSettings.protectCopy}
                  onChange={(e) => onUpdateSettings({ protectCopy: e.target.checked })}
                  className="h-4 w-4 accent-[#8B261D]"
                />
              </label>

              <div className="space-y-2 border-t border-[#F4EFE6]/12 pt-4">
                <p className="font-mono text-[10px] text-[#B8A994]">
                  Enlaces de comunidad (visibles solo en el instructivo)
                </p>
                <input
                  type="url"
                  value={bookSettings.githubSponsorUrl}
                  onChange={(e) => onUpdateSettings({ githubSponsorUrl: e.target.value })}
                  placeholder="https://github.com/sponsors/tu-usuario"
                  className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-1.5 font-mono text-[11px] text-[#FBF7F0]"
                />
                <input
                  type="url"
                  value={bookSettings.githubRepoUrl}
                  onChange={(e) => onUpdateSettings({ githubRepoUrl: e.target.value })}
                  placeholder="https://github.com/tu-usuario/digital-and-books"
                  className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-1.5 font-mono text-[11px] text-[#FBF7F0]"
                />
              </div>
            </section>

            {/* Optional Monetization Paywall: Google Play Billing (TWA), Stripe, or Access Code */}
            <section className="space-y-4">
              <div className="border-b border-[#F4EFE6]/14 pb-3">
                <p className="font-mono text-[10px] text-[#D8B064] uppercase">
                  Monetización escalable
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#FBF7F0]">
                  Google Play Billing · Stripe
                </h2>
              </div>

              <label className="flex items-center justify-between font-serif text-sm text-[#E8DEC8]">
                <span>Activar bloqueo después de las páginas de muestra</span>
                <input
                  type="checkbox"
                  checked={bookSettings.enablePaywall}
                  onChange={(e) => onUpdateSettings({ enablePaywall: e.target.checked })}
                  className="h-4 w-4 accent-[#8B261D]"
                />
              </label>

              <div>
                <p className="mb-1.5 font-mono text-[10px] text-[#B8A994]">Proveedor de cobro</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'play-billing', label: 'Google Play' },
                      { id: 'stripe', label: 'Stripe Link' },
                      { id: 'code', label: 'Solo código' },
                    ] as Array<{ id: BillingProvider; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSettings({ billingProvider: opt.id })}
                      className={`border py-2 font-mono text-[10.5px] transition-colors ${
                        bookSettings.billingProvider === opt.id
                          ? 'border-[#D8B064] bg-[#D8B064]/18 text-[#E6C57A]'
                          : 'border-[#F4EFE6]/16 text-[#C8B9A2] hover:border-[#F4EFE6]/35'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block font-mono text-[10px] text-[#B8A994]">
                <div className="mb-1 flex justify-between">
                  <span>Páginas gratis antes del bloqueo</span>
                  <span className="text-[#E6C57A] tabular-nums">
                    pp. 1–{bookSettings.freePreviewPages}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={49}
                  value={bookSettings.freePreviewPages}
                  onChange={(e) =>
                    onUpdateSettings({ freePreviewPages: Number(e.target.value) })
                  }
                  className="brass-scrubber w-full"
                />
              </label>

              <div className="grid grid-cols-3 gap-3">
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">Precio</span>
                  <input
                    type="text"
                    value={bookSettings.paywallPriceLabel}
                    onChange={(e) => onUpdateSettings({ paywallPriceLabel: e.target.value })}
                    placeholder="$19 USD"
                    className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-2 font-mono text-xs text-[#FBF7F0]"
                  />
                </label>
                <label className="col-span-2 block">
                  <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                    Código manual de acceso
                  </span>
                  <input
                    type="text"
                    value={bookSettings.unlockAccessCode}
                    onChange={(e) => onUpdateSettings({ unlockAccessCode: e.target.value })}
                    placeholder="LIBRO2026"
                    className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-2 font-mono text-xs text-[#FBF7F0]"
                  />
                </label>
              </div>

              {bookSettings.billingProvider === 'play-billing' && (
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                    SKU de producto único en Google Play Console
                  </span>
                  <input
                    type="text"
                    value={bookSettings.playBillingSku}
                    onChange={(e) => onUpdateSettings({ playBillingSku: e.target.value })}
                    placeholder="cronista_edicion_completa"
                    className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-2 font-mono text-xs text-[#FBF7F0]"
                  />
                  <span className="mt-1 block font-serif text-[10.5px] text-[#9E907C]">
                    Usa Digital Goods API al empaquetar tu PWA en Google Play (TWA). Estado en este navegador:{' '}
                    <strong className="text-[#E6C57A]">
                      {isPlayBillingSupported() ? 'Disponible (TWA)' : 'Solo activo dentro de Google Play'}
                    </strong>
                  </span>
                </label>
              )}

              {bookSettings.billingProvider === 'stripe' && (
                <label className="block">
                  <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                    Enlace de pago Stripe (Payment Link)
                  </span>
                  <input
                    type="url"
                    value={bookSettings.stripePaymentUrl}
                    onChange={(e) => onUpdateSettings({ stripePaymentUrl: e.target.value })}
                    placeholder="https://buy.stripe.com/..."
                    className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-2 font-mono text-xs text-[#FBF7F0]"
                  />
                  <span className="mt-1 block font-serif text-[10.5px] text-[#9E907C]">
                    Configura en Stripe la redirección posterior al pago hacia <code className="font-mono text-[#E6C57A]">tu-dominio.web.app/?unlocked=1</code>.
                  </span>
                </label>
              )}

              <label className="block">
                <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                  Título del aviso de bloqueo
                </span>
                <input
                  type="text"
                  value={bookSettings.paywallTitle}
                  onChange={(e) => onUpdateSettings({ paywallTitle: e.target.value })}
                  className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-2 font-display text-sm text-[#FBF7F0]"
                />
              </label>

              <div className="flex items-center justify-between border-t border-[#F4EFE6]/12 pt-3">
                <span className="font-mono text-[10.5px] text-[#C8B9A2]">
                  Estado de lector: {readerUnlocked ? 'Desbloqueado' : 'Vista previa'}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleReaderUnlocked(!readerUnlocked)}
                  className="border border-[#F4EFE6]/22 px-3 py-1 font-mono text-[10.5px] text-[#E6C57A] hover:border-[#D8B064]"
                >
                  {readerUnlocked ? 'Simular bloqueado' : 'Simular pagado'}
                </button>
              </div>
            </section>

            {/* MODO FIRMA Y SELLADO INMUTABLE */}
            <section className="space-y-4 border-t border-[#D8B064]/35 pt-6 md:col-span-2">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                <div>
                  <p className="font-mono text-[10px] text-[#D8B064] uppercase">
                    Edición firmada · Controles inmutables
                  </p>
                  <h2 className="mt-1 flex items-center gap-2 font-display text-2xl font-bold text-[#FBF7F0]">
                    <Feather className="h-5 w-5 text-[#D8B064]" />
                    <span>Modo Firma y Sellado</span>
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => exportSealedBookJson(bookSettings, canvasMap)}
                    className="inline-flex items-center gap-1.5 border border-[#C8A464]/45 px-3.5 py-2 font-mono text-[11px] text-[#E6C57A] hover:bg-[#D8B064]/15"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Exportar edición sellada (.json)</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ signatureMode: 'text' })}
                      className={`border py-2 font-mono text-[10.5px] ${
                        bookSettings.signatureMode === 'text'
                          ? 'border-[#D8B064] bg-[#D8B064]/18 text-[#E6C57A]'
                          : 'border-[#F4EFE6]/16 text-[#C8B9A2]'
                      }`}
                    >
                      Firma caligráfica
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ signatureMode: 'drawn' })}
                      className={`border py-2 font-mono text-[10.5px] ${
                        bookSettings.signatureMode === 'drawn'
                          ? 'border-[#D8B064] bg-[#D8B064]/18 text-[#E6C57A]'
                          : 'border-[#F4EFE6]/16 text-[#C8B9A2]'
                      }`}
                    >
                      Dibujar firma
                    </button>
                  </div>

                  {bookSettings.signatureMode === 'text' ? (
                    <label className="block">
                      <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                        Nombre de la firma
                      </span>
                      <input
                        type="text"
                        value={bookSettings.signatureText}
                        onChange={(e) => onUpdateSettings({ signatureText: e.target.value })}
                        placeholder="Tu nombre o estudio"
                        className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-2 text-2xl text-[#E6C57A] focus:border-[#D8B064] focus:outline-none"
                        style={{ fontFamily: '"Caveat", cursive' }}
                      />
                    </label>
                  ) : (
                    <SignaturePad
                      value={bookSettings.signatureDataUrl}
                      onChange={(dataUrl) => onUpdateSettings({ signatureDataUrl: dataUrl })}
                    />
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                        Etiqueta del sello
                      </span>
                      <input
                        type="text"
                        value={bookSettings.sealedEdition}
                        onChange={(e) => onUpdateSettings({ sealedEdition: e.target.value })}
                        placeholder="Primera Edición · 001"
                        className="w-full border border-[#F4EFE6]/20 bg-[#18130F] px-3 py-1.5 font-mono text-xs text-[#FBF7F0]"
                      />
                    </label>
                    <label className="flex items-center justify-between border border-[#F4EFE6]/16 px-3 py-2 font-serif text-xs text-[#E8DEC8]">
                      <span>Sello de lacre</span>
                      <input
                        type="checkbox"
                        checked={bookSettings.showWaxSeal}
                        onChange={(e) => onUpdateSettings({ showWaxSeal: e.target.checked })}
                        className="h-4 w-4 accent-[#8B261D]"
                      />
                    </label>
                  </div>
                </div>

                {/* Live Seal Preview + Action */}
                <div className="flex flex-col justify-between gap-4 border border-[#C8A464]/30 bg-[#1A1410] p-5">
                  <div>
                    <p className="font-mono text-[9.5px] tracking-[0.18em] text-[#B8A994] uppercase">
                      Vista previa en contraportada (pág. 50)
                    </p>
                    <div className="mt-4 flex flex-col items-center gap-2 py-2">
                      <div className="flex items-center gap-3">
                        {bookSettings.showWaxSeal && (
                          <div className="wax-seal-badge flex h-10 w-10 items-center justify-center rounded-full border border-[#E5C37A]/55 font-display text-sm font-bold text-[#F2D794]">
                            {(bookSettings.authorName || 'D').slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        {bookSettings.signatureMode === 'drawn' && bookSettings.signatureDataUrl ? (
                          <img
                            src={bookSettings.signatureDataUrl}
                            alt="Vista previa de firma"
                            className="h-12 max-w-[180px] object-contain"
                            style={{ filter: 'brightness(0) invert(0.88) sepia(0.32) saturate(1.2)' }}
                          />
                        ) : (
                          <span
                            className="text-3xl leading-none text-[#E5C37A]"
                            style={{ fontFamily: '"Caveat", cursive' }}
                          >
                            {bookSettings.signatureText || bookSettings.authorName}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[9px] tracking-[0.2em] text-[#C4B092] uppercase">
                        {bookSettings.sealedEdition}
                      </span>
                    </div>
                  </div>

                  {!confirmSealOpen ? (
                    <button
                      type="button"
                      onClick={() => setConfirmSealOpen(true)}
                      className="w-full bg-[#8B261D] py-2.5 font-mono text-xs text-[#FBF7F0] transition-colors hover:bg-[#6E1C15]"
                    >
                      Sellar libro y reemplazar candado por firma
                    </button>
                  ) : (
                    <div className="space-y-2 border border-[#D86A5E]/60 bg-[#2C1412] p-3">
                      <p className="font-serif text-[11.5px] leading-snug text-[#F6DFD8]">
                        Al sellar, el candado de la página 50 desaparecerá en este navegador y quedará tu firma. Las zonas de notas seguirán activas para los lectores. Recomendamos exportar el <code className="font-mono text-[#E6C57A]">.json</code> antes para tu despliegue en Firebase Hosting.
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={onSealBook}
                          className="flex-1 bg-[#8B261D] py-1.5 font-mono text-[11px] text-[#FBF7F0] hover:bg-[#6E1C15]"
                        >
                          Confirmar sellado
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmSealOpen(false)}
                          className="border border-[#F4EFE6]/25 px-3 py-1.5 font-mono text-[11px] text-[#E8DEC8]"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 4: FREESTYLE MAGNETIC CANVAS EDITOR */}
      {studioTab === 'canvas' && (
        <>
          {/* Canvas toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F4EFE6]/12 bg-[#16120E] px-4 py-2 sm:px-6">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => switchPage(pageNumber - 1)}
                disabled={pageNumber <= 1}
                aria-label="Página anterior"
                className="flex h-8 w-8 items-center justify-center border border-[#F4EFE6]/18 text-[#F4EFE6] hover:border-[#D8B064] disabled:opacity-25"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <select
                value={pageNumber}
                onChange={(e) => switchPage(Number(e.target.value))}
                aria-label="Elegir página"
                className="border border-[#F4EFE6]/18 bg-[#120F0C] px-2.5 py-1.5 font-mono text-xs text-[#F4EFE6] focus:border-[#D8B064] focus:outline-none tabular-nums"
              >
                {CATALOG_PAGES.map((p) => (
                  <option key={p.pageNumber} value={p.pageNumber}>
                    Pág. {p.pageNumber} — {p.chapterTitle}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => switchPage(pageNumber + 1)}
                disabled={pageNumber >= TOTAL_PAGES}
                aria-label="Página siguiente"
                className="flex h-8 w-8 items-center justify-center border border-[#F4EFE6]/18 text-[#F4EFE6] hover:border-[#D8B064] disabled:opacity-25"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={addText}
                className="flex items-center gap-1.5 border border-[#F4EFE6]/18 px-3 py-1.5 font-mono text-[11px] hover:border-[#D8B064] hover:text-[#E6C57A]"
              >
                <Type className="h-3.5 w-3.5" />
                <span>Texto</span>
              </button>

              <button
                type="button"
                onClick={addNoteZone}
                title="Insertar espacio editable para notas del lector o alumnos"
                className="flex items-center gap-1.5 border border-[#C8A464]/45 bg-[#D8B064]/12 px-3 py-1.5 font-mono text-[11px] text-[#E6C57A] hover:border-[#D8B064]"
              >
                <NotebookPen className="h-3.5 w-3.5" />
                <span>Notas</span>
              </button>

              <button
                type="button"
                onClick={addQuizZone}
                title="Insertar pregunta interactiva para niños o estudiantes con bloqueo opcional de página"
                className="flex items-center gap-1.5 border border-[#C8A464]/45 bg-[#8B261D]/25 px-3 py-1.5 font-mono text-[11px] text-[#F2D794] hover:border-[#D8B064]"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>Pregunta</span>
              </button>

              <button
                type="button"
                onClick={addFactCard}
                title="Insertar tarjeta destacada ¿Sabías que? con efecto opcional al tocarla"
                className="flex items-center gap-1.5 border border-[#C8A464]/45 bg-[#D8B064]/12 px-3 py-1.5 font-mono text-[11px] text-[#E6C57A] hover:border-[#D8B064]"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                <span>¿Sabías que?</span>
              </button>

              <button
                type="button"
                onClick={addTerminalZone}
                title="Insertar consola interactiva simulada (sin ejecutar código real)"
                className="flex items-center gap-1.5 border border-[#537B60]/55 bg-[#19231C] px-3 py-1.5 font-mono text-[11px] text-[#97CFA8] hover:border-[#8CC09C]"
              >
                <TerminalSquare className="h-3.5 w-3.5" />
                <span>Terminal</span>
              </button>

              <label className="flex cursor-pointer items-center gap-1.5 border border-[#F4EFE6]/18 px-3 py-1.5 font-mono text-[11px] hover:border-[#D8B064] hover:text-[#E6C57A]">
                <ImagePlus className="h-3.5 w-3.5" />
                <span>Media</span>
                <input
                  type="file"
                  accept="image/*,video/mp4,video/webm,video/quicktime"
                  className="sr-only"
                  onChange={handleUploadMedia}
                />
              </label>

              <button
                type="button"
                onClick={() => setUrlPromptOpen((v) => !v)}
                className="flex items-center gap-1.5 border border-[#F4EFE6]/18 px-2.5 py-1.5 font-mono text-[11px] hover:border-[#D8B064] hover:text-[#E6C57A]"
                title="Añadir imagen o video desde URL"
              >
                <Video className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">URL</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker((v) => !v)}
                  className={`flex items-center gap-1.5 border px-3 py-1.5 font-mono text-[11px] ${
                    showEmojiPicker
                      ? 'border-[#D8B064] bg-[#D8B064]/15 text-[#E6C57A]'
                      : 'border-[#F4EFE6]/18 hover:border-[#D8B064] hover:text-[#E6C57A]'
                  }`}
                >
                  <Smile className="h-3.5 w-3.5" />
                  <span>Emojis</span>
                </button>

                {showEmojiPicker && (
                  <div className="editorial-scroll absolute left-0 top-10 z-50 w-64 max-h-72 overflow-y-auto border border-[#C8A464]/35 bg-[#1C1712] p-3 shadow-2xl">
                    {EMOJI_GROUPS.map((grp) => (
                      <div key={grp.label} className="mb-3 last:mb-0">
                        <p className="mb-1.5 font-mono text-[9.5px] tracking-wider text-[#C8A464]">
                          {grp.label}
                        </p>
                        <div className="grid grid-cols-6 gap-1">
                          {grp.items.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => addEmoji(emoji)}
                              className="flex h-8 w-8 items-center justify-center text-lg hover:bg-[#F4EFE6]/12"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMagnetEnabled((v) => !v)}
                className={`flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] ${
                  magnetEnabled
                    ? 'border-[#D8B064] bg-[#D8B064]/18 text-[#E6C57A]'
                    : 'border-[#F4EFE6]/18 text-[#9E907C]'
                }`}
              >
                <Magnet className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Imán</span>
              </button>

              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0}
                aria-label="Deshacer"
                className="flex h-8 w-8 items-center justify-center border border-[#F4EFE6]/18 text-[#F4EFE6] hover:border-[#D8B064] disabled:opacity-25"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {urlPromptOpen && (
            <form
              onSubmit={handleAddMediaUrl}
              className="flex items-center gap-2 border-b border-[#F4EFE6]/12 bg-[#16120E] px-4 py-2 sm:px-6"
            >
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Pega enlace de imagen (.jpg, .png) o video en bucle (.mp4, .webm)..."
                className="flex-1 border border-[#F4EFE6]/20 bg-[#120F0C] px-3 py-1.5 font-mono text-xs text-[#F4EFE6] focus:border-[#D8B064] focus:outline-none"
              />
              <button
                type="submit"
                className="bg-[#D8B064] px-3.5 py-1.5 font-mono text-xs font-medium text-[#16120E]"
              >
                Insertar
              </button>
            </form>
          )}

          <div className="flex flex-1 min-h-0 flex-col lg:flex-row">
            <div
              className="flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-6"
              onPointerDown={() => setSelectedId(null)}
            >
              <div
                ref={stageRef}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                onPointerCancel={handleStagePointerUp}
                className="relative h-full max-h-[calc(100vh-170px)] w-auto max-w-full overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.72)]"
                style={{
                  aspectRatio: '0.76 / 1',
                  containerType: 'inline-size',
                  backgroundColor: pageData.backgroundColor ?? '#F9F6F0',
                }}
              >
                {!pageData.blankBackground && (
                  <div className="pointer-events-none absolute inset-0">
                    <CatalogPageView
                      page={pageMeta}
                      side="single"
                      customVideoUrl={customVideos[pageNumber]}
                      canvasData={{ ...pageData, elements: [] }}
                      mediaUrls={mediaUrls}
                      bookSettings={{ ...bookSettings, enablePaywall: false }}
                      onDropVideo={onDropVideo}
                    />
                  </div>
                )}

                {guides.x !== undefined && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 z-40 w-[1px] bg-[#E6C57A]"
                    style={{ left: `${guides.x}%` }}
                  />
                )}
                {guides.y !== undefined && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 z-40 h-[1px] bg-[#E6C57A]"
                    style={{ top: `${guides.y}%` }}
                  />
                )}

                <CanvasLayer
                  data={pageData}
                  mediaUrls={mediaUrls}
                  interactive
                  selectedId={selectedId}
                  onPointerDownElement={handleElPointerDown}
                />
              </div>
            </div>

            <aside className="editorial-scroll flex w-full shrink-0 flex-col gap-4 overflow-y-auto border-t border-[#F4EFE6]/12 bg-[#1A1511] p-4 lg:w-72 lg:border-l lg:border-t-0">
              {selectedEl ? (
                <>
                  <div className="flex items-center justify-between border-b border-[#F4EFE6]/12 pb-2">
                    <span className="font-mono text-[10.5px] tracking-wider text-[#E6C57A] uppercase">
                      {selectedEl.type === 'text'
                        ? 'Texto'
                        : selectedEl.type === 'note'
                          ? 'Notas del lector'
                          : selectedEl.type === 'quiz'
                            ? 'Pregunta interactiva'
                            : selectedEl.type === 'fact'
                              ? '¿Sabías que?'
                              : selectedEl.type === 'terminal'
                                ? 'Terminal simulada'
                                : selectedEl.type === 'emoji'
                                  ? 'Emoji'
                                  : selectedEl.type === 'video'
                                    ? 'Video'
                                    : 'Imagen'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => shiftZ(1)} className="p-1 text-[#C8B9A2] hover:text-[#F4EFE6]">
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => shiftZ(-1)} className="p-1 text-[#C8B9A2] hover:text-[#F4EFE6]">
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={duplicateSelected} className="p-1 text-[#C8B9A2] hover:text-[#F4EFE6]">
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={deleteSelected} className="p-1 text-[#D86A5E] hover:text-[#FF8577]">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {selectedEl.type === 'text' && (
                    <div className="space-y-3">
                      <textarea
                        rows={3}
                        value={selectedEl.text ?? ''}
                        onChange={(e) => updateSelected({ text: e.target.value })}
                        className="w-full border border-[#F4EFE6]/18 bg-[#120F0C] p-2 font-serif text-xs text-[#F4EFE6] focus:border-[#D8B064] focus:outline-none"
                      />

                      <div className="grid grid-cols-2 gap-1.5">
                        {EDITOR_FONTS.map((font) => (
                          <button
                            key={font.id}
                            type="button"
                            onClick={() => updateSelected({ fontFamily: font.family }, true)}
                            style={{ fontFamily: font.family }}
                            className={`border px-2 py-1.5 text-xs ${
                              selectedEl.fontFamily === font.family
                                ? 'border-[#D8B064] bg-[#D8B064]/18 text-[#E6C57A]'
                                : 'border-[#F4EFE6]/15 text-[#D8CCB8]'
                            }`}
                          >
                            {font.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateSelected({ bold: !selectedEl.bold }, true)}
                          className={`flex h-8 w-8 items-center justify-center border ${
                            selectedEl.bold ? 'border-[#D8B064] text-[#E6C57A]' : 'border-[#F4EFE6]/15 text-[#C8B9A2]'
                          }`}
                        >
                          <Bold className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSelected({ italic: !selectedEl.italic }, true)}
                          className={`flex h-8 w-8 items-center justify-center border ${
                            selectedEl.italic ? 'border-[#D8B064] text-[#E6C57A]' : 'border-[#F4EFE6]/15 text-[#C8B9A2]'
                          }`}
                        >
                          <Italic className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSelected({ textAlign: 'left' }, true)}
                          className={`flex h-8 w-8 items-center justify-center border ${
                            selectedEl.textAlign === 'left' ? 'border-[#D8B064] text-[#E6C57A]' : 'border-[#F4EFE6]/15 text-[#C8B9A2]'
                          }`}
                        >
                          <AlignLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSelected({ textAlign: 'center' }, true)}
                          className={`flex h-8 w-8 items-center justify-center border ${
                            (selectedEl.textAlign ?? 'center') === 'center' ? 'border-[#D8B064] text-[#E6C57A]' : 'border-[#F4EFE6]/15 text-[#C8B9A2]'
                          }`}
                        >
                          <AlignCenter className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSelected({ textAlign: 'right' }, true)}
                          className={`flex h-8 w-8 items-center justify-center border ${
                            selectedEl.textAlign === 'right' ? 'border-[#D8B064] text-[#E6C57A]' : 'border-[#F4EFE6]/15 text-[#C8B9A2]'
                          }`}
                        >
                          <AlignRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-[#B8A994]">
                          <span>Color de texto</span>
                          <input
                            type="color"
                            value={selectedEl.color ?? '#1B1612'}
                            onChange={(e) => updateSelected({ color: e.target.value })}
                            className="h-5 w-7 cursor-pointer border-0 bg-transparent p-0"
                          />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {COLOR_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => updateSelected({ color: hex }, true)}
                              className={`h-6 w-6 rounded-full border ${
                                selectedEl.color === hex ? 'border-[#E6C57A] scale-110' : 'border-[#F4EFE6]/25'
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-[#B8A994]">
                          <span>Fondo</span>
                          <button
                            type="button"
                            onClick={() => updateSelected({ bgColor: 'transparent' }, true)}
                            className="text-[9.5px] text-[#D8B064] hover:underline"
                          >
                            Transparente
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {BG_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => updateSelected({ bgColor: hex }, true)}
                              className={`h-5 w-5 border ${
                                selectedEl.bgColor === hex ? 'border-[#E6C57A]' : 'border-[#F4EFE6]/25'
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedEl.type === 'note' && (
                    <div className="space-y-3">
                      <label className="block">
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Título del bloque
                        </span>
                        <input
                          type="text"
                          value={selectedEl.noteTitle ?? ''}
                          onChange={(e) => updateSelected({ noteTitle: e.target.value })}
                          placeholder="Notas personales"
                          className="w-full border border-[#F4EFE6]/18 bg-[#120F0C] px-2.5 py-1.5 font-mono text-xs text-[#F4EFE6] focus:border-[#D8B064] focus:outline-none"
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Texto guía (placeholder)
                        </span>
                        <input
                          type="text"
                          value={selectedEl.notePlaceholder ?? ''}
                          onChange={(e) => updateSelected({ notePlaceholder: e.target.value })}
                          placeholder="Escribe tus apuntes…"
                          className="w-full border border-[#F4EFE6]/18 bg-[#120F0C] px-2.5 py-1.5 font-serif text-xs text-[#F4EFE6] focus:border-[#D8B064] focus:outline-none"
                        />
                      </label>

                      <div>
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Tipo de hoja
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { id: 'lined', label: 'Rayas' },
                              { id: 'grid', label: 'Cuadrícula' },
                              { id: 'dotted', label: 'Puntos' },
                              { id: 'blank', label: 'En blanco' },
                            ] as Array<{ id: NotePaperStyle; label: string }>
                          ).map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => updateSelected({ notePaperStyle: st.id }, true)}
                              className={`border py-1.5 font-mono text-[10.5px] ${
                                (selectedEl.notePaperStyle ?? 'lined') === st.id
                                  ? 'border-[#D8B064] bg-[#D8B064]/18 text-[#E6C57A]'
                                  : 'border-[#F4EFE6]/15 text-[#D8CCB8]'
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <label className="block font-mono text-[10px] text-[#B8A994]">
                        <div className="mb-1 flex justify-between">
                          <span>Alto</span>
                          <span className="tabular-nums text-[#E6C57A]">
                            {Math.round(selectedEl.heightPct ?? 36)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={16}
                          max={88}
                          value={selectedEl.heightPct ?? 36}
                          onChange={(e) => updateSelected({ heightPct: Number(e.target.value) })}
                          className="brass-scrubber w-full"
                        />
                      </label>
                    </div>
                  )}

                  {selectedEl.type === 'quiz' && (
                    <div className="space-y-3">
                      <label className="block">
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Pregunta para el lector / niño
                        </span>
                        <textarea
                          rows={2}
                          value={selectedEl.quizQuestion ?? ''}
                          onChange={(e) => updateSelected({ quizQuestion: e.target.value })}
                          className="w-full border border-[#F4EFE6]/18 bg-[#120F0C] p-2 font-serif text-xs text-[#F4EFE6] focus:border-[#D8B064] focus:outline-none"
                        />
                      </label>

                      <div className="space-y-2">
                        <span className="block font-mono text-[10px] text-[#B8A994]">
                          Incisos (marca la respuesta correcta)
                        </span>
                        {(selectedEl.quizOptions ?? ['Opción A', 'Opción B', 'Opción C']).map(
                          (opt, idx) => (
                            <div key={idx} className="flex items-center gap-1.5">
                              <input
                                type="radio"
                                name={`correct-${selectedEl.id}`}
                                checked={(selectedEl.quizCorrectIndex ?? 0) === idx}
                                onChange={() => updateSelected({ quizCorrectIndex: idx }, true)}
                                className="h-3.5 w-3.5 accent-[#2F6B45]"
                                title="Marcar como respuesta correcta"
                              />
                              <input
                                type="text"
                                value={opt}
                                onChange={(e) => {
                                  const next = [...(selectedEl.quizOptions ?? ['Opción A', 'Opción B', 'Opción C'])];
                                  next[idx] = e.target.value;
                                  updateSelected({ quizOptions: next });
                                }}
                                className="flex-1 border border-[#F4EFE6]/18 bg-[#120F0C] px-2 py-1 font-serif text-xs text-[#F4EFE6] focus:border-[#D8B064] focus:outline-none"
                              />
                            </div>
                          )
                        )}
                      </div>

                      <label className="block">
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Explicación al acertar (el porqué)
                        </span>
                        <textarea
                          rows={3}
                          value={selectedEl.quizExplanation ?? ''}
                          onChange={(e) => updateSelected({ quizExplanation: e.target.value })}
                          placeholder="¡Muy bien! Es correcto porque…"
                          className="w-full border border-[#F4EFE6]/18 bg-[#120F0C] p-2 font-serif text-xs text-[#F4EFE6] focus:border-[#D8B064] focus:outline-none"
                        />
                      </label>

                      <label className="flex items-center justify-between font-serif text-xs text-[#E8DCC6]">
                        <span>Bloquear paso de página hasta acertar</span>
                        <input
                          type="checkbox"
                          checked={Boolean(selectedEl.quizLockNext)}
                          onChange={(e) =>
                            updateSelected({ quizLockNext: e.target.checked }, true)
                          }
                          className="h-4 w-4 accent-[#8B261D]"
                        />
                      </label>
                    </div>
                  )}

                  {selectedEl.type === 'fact' && (
                    <div className="space-y-3">
                      <label className="block">
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Etiqueta (ej. ¿Sabías que? / Dato rápido)
                        </span>
                        <input
                          type="text"
                          value={selectedEl.factLabel ?? ''}
                          onChange={(e) => updateSelected({ factLabel: e.target.value })}
                          className="w-full border border-[#F4EFE6]/18 bg-[#120F0C] px-2.5 py-1.5 font-mono text-xs text-[#F4EFE6] focus:border-[#D8B064] focus:outline-none"
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Texto destacado
                        </span>
                        <textarea
                          rows={3}
                          value={selectedEl.factText ?? ''}
                          onChange={(e) => updateSelected({ factText: e.target.value })}
                          className="w-full border border-[#F4EFE6]/18 bg-[#120F0C] p-2 font-serif text-xs text-[#F4EFE6] focus:border-[#D8B064] focus:outline-none"
                        />
                      </label>

                      <div>
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Color de acento
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {['#8B261D', '#9C7838', '#2F6B45', '#2F4858', '#1B1612'].map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => updateSelected({ factAccent: hex }, true)}
                              className={`h-6 w-6 rounded-full border ${
                                (selectedEl.factAccent ?? '#8B261D') === hex
                                  ? 'border-[#E6C57A] scale-110'
                                  : 'border-[#F4EFE6]/25'
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Efecto mágico al tocar la tarjeta
                        </span>
                        <div className="grid grid-cols-3 gap-1">
                          {MAGIC_EFFECT_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updateSelected({ factMagicEffect: opt.id as MagicEffectId }, true)
                              }
                              className={`flex flex-col items-center gap-0.5 border py-1.5 font-mono text-[9.5px] ${
                                (selectedEl.factMagicEffect ?? 'none') === opt.id
                                  ? 'border-[#D8B064] bg-[#D8B064]/18 text-[#E6C57A]'
                                  : 'border-[#F4EFE6]/15 text-[#C8B9A2]'
                              }`}
                            >
                              <span className="text-sm">{opt.emoji}</span>
                              <span>{opt.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedEl.type === 'terminal' && (
                    <div className="space-y-3">
                      <label className="block">
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Título de la consola
                        </span>
                        <input
                          type="text"
                          value={selectedEl.terminalTitle ?? ''}
                          onChange={(e) => updateSelected({ terminalTitle: e.target.value })}
                          className="w-full border border-[#F4EFE6]/18 bg-[#120F0C] px-2.5 py-1.5 font-mono text-xs text-[#F4EFE6] focus:border-[#D8B064] focus:outline-none"
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Prompt (ej. ~/proyecto $)
                        </span>
                        <input
                          type="text"
                          value={selectedEl.terminalPrompt ?? ''}
                          onChange={(e) => updateSelected({ terminalPrompt: e.target.value })}
                          className="w-full border border-[#F4EFE6]/18 bg-[#120F0C] px-2.5 py-1.5 font-mono text-xs text-[#E6C57A] focus:border-[#D8B064] focus:outline-none"
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Instrucción del ejercicio
                        </span>
                        <textarea
                          rows={2}
                          value={selectedEl.terminalInstruction ?? ''}
                          onChange={(e) => updateSelected({ terminalInstruction: e.target.value })}
                          className="w-full border border-[#F4EFE6]/18 bg-[#120F0C] p-2 font-serif text-xs text-[#F4EFE6] focus:border-[#D8B064] focus:outline-none"
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Comando(s) esperado(s) — uno por línea
                        </span>
                        <textarea
                          rows={2}
                          value={selectedEl.terminalExpected ?? ''}
                          onChange={(e) => updateSelected({ terminalExpected: e.target.value })}
                          placeholder="npm run build"
                          className="w-full border border-[#F4EFE6]/18 bg-[#120F0C] p-2 font-mono text-xs text-[#97CFA8] focus:border-[#D8B064] focus:outline-none"
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Salida simulada al acertar
                        </span>
                        <textarea
                          rows={3}
                          value={selectedEl.terminalOutput ?? ''}
                          onChange={(e) => updateSelected({ terminalOutput: e.target.value })}
                          className="w-full border border-[#F4EFE6]/18 bg-[#120F0C] p-2 font-mono text-[11px] text-[#D8CCB8] focus:border-[#D8B064] focus:outline-none"
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 block font-mono text-[10px] text-[#B8A994]">
                          Pista opcional
                        </span>
                        <input
                          type="text"
                          value={selectedEl.terminalHint ?? ''}
                          onChange={(e) => updateSelected({ terminalHint: e.target.value })}
                          className="w-full border border-[#F4EFE6]/18 bg-[#120F0C] px-2.5 py-1.5 font-mono text-xs text-[#F4EFE6] focus:border-[#D8B064] focus:outline-none"
                        />
                      </label>

                      <label className="flex items-center justify-between font-serif text-xs text-[#E8DCC6]">
                        <span>Bloquear avance hasta completar</span>
                        <input
                          type="checkbox"
                          checked={Boolean(selectedEl.terminalLockNext)}
                          onChange={(e) =>
                            updateSelected({ terminalLockNext: e.target.checked }, true)
                          }
                          className="h-4 w-4 accent-[#8B261D]"
                        />
                      </label>
                    </div>
                  )}

                  <div className="space-y-3 border-t border-[#F4EFE6]/12 pt-3 font-mono text-[10px] text-[#B8A994]">
                    {(selectedEl.type === 'text' || selectedEl.type === 'emoji') && (
                      <label className="block">
                        <div className="mb-1 flex justify-between">
                          <span>Tamaño</span>
                          <span className="tabular-nums text-[#E6C57A]">{selectedEl.fontSize ?? 28}px</span>
                        </div>
                        <input
                          type="range"
                          min={14}
                          max={120}
                          value={selectedEl.fontSize ?? 28}
                          onChange={(e) => updateSelected({ fontSize: Number(e.target.value) })}
                          className="brass-scrubber w-full"
                        />
                      </label>
                    )}

                    {selectedEl.type !== 'emoji' && (
                      <label className="block">
                        <div className="mb-1 flex justify-between">
                          <span>Ancho</span>
                          <span className="tabular-nums text-[#E6C57A]">{Math.round(selectedEl.width)}%</span>
                        </div>
                        <input
                          type="range"
                          min={12}
                          max={100}
                          value={selectedEl.width}
                          onChange={(e) => updateSelected({ width: Number(e.target.value) })}
                          className="brass-scrubber w-full"
                        />
                      </label>
                    )}

                    <label className="block">
                      <div className="mb-1 flex justify-between">
                        <span>Rotación</span>
                        <span className="tabular-nums text-[#E6C57A]">{Math.round(selectedEl.rotation)}°</span>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={selectedEl.rotation}
                        onChange={(e) => updateSelected({ rotation: Number(e.target.value) })}
                        className="brass-scrubber w-full"
                      />
                    </label>

                    <label className="block">
                      <div className="mb-1 flex justify-between">
                        <span>Opacidad</span>
                        <span className="tabular-nums text-[#E6C57A]">{Math.round(selectedEl.opacity * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={selectedEl.opacity}
                        onChange={(e) => updateSelected({ opacity: Number(e.target.value) })}
                        className="brass-scrubber w-full"
                      />
                    </label>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="border-b border-[#F4EFE6]/12 pb-2">
                    <p className="font-mono text-[10.5px] tracking-wider text-[#E6C57A] uppercase">
                      Página {pageNumber}
                    </p>
                    <p className="mt-1 font-serif text-xs text-[#C8B9A2]">
                      Selecciona o agrega texto, emojis, imágenes o videos en bucle sobre el lienzo magnético.
                    </p>
                  </div>

                  <label className="flex items-center justify-between font-serif text-xs text-[#E8DCC6]">
                    <span>Lienzo en blanco (sin plantilla)</span>
                    <input
                      type="checkbox"
                      checked={Boolean(pageData.blankBackground)}
                      onChange={(e) =>
                        commitPage({
                          ...pageData,
                          blankBackground: e.target.checked,
                          backgroundColor: pageData.backgroundColor ?? '#F9F6F0',
                        })
                      }
                      className="h-4 w-4 accent-[#8B261D]"
                    />
                  </label>

                  <div className="border-t border-[#F4EFE6]/12 pt-3">
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[#B8A994]">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="h-3 w-3 text-[#D8B064]" />
                        Efecto mágico en esta página
                      </span>
                      {pageData.magicEffect && (
                        <button
                          type="button"
                          onClick={() =>
                            commitPage({ ...pageData, magicEffect: undefined })
                          }
                          className="text-[9.5px] text-[#D8B064] hover:underline"
                        >
                          Usar global
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {MAGIC_EFFECT_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            commitPage({
                              ...pageData,
                              magicEffect: opt.id as MagicEffectId,
                            })
                          }
                          className={`flex flex-col items-center gap-0.5 border py-1.5 font-mono text-[9.5px] ${
                            pageData.magicEffect === opt.id
                              ? 'border-[#D8B064] bg-[#D8B064]/18 text-[#E6C57A]'
                              : 'border-[#F4EFE6]/15 text-[#C8B9A2]'
                          }`}
                        >
                          <span className="text-sm">{opt.emoji}</span>
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-[#B8A994]">
                      <span>Color de fondo</span>
                      <input
                        type="color"
                        value={pageData.backgroundColor ?? '#F9F6F0'}
                        onChange={(e) =>
                          commitPage({ ...pageData, backgroundColor: e.target.value }, false)
                        }
                        className="h-5 w-7 cursor-pointer border-0 bg-transparent p-0"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {BG_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => commitPage({ ...pageData, backgroundColor: hex })}
                          className={`h-6 w-6 border ${
                            pageData.backgroundColor === hex
                              ? 'border-[#E6C57A] scale-110'
                              : 'border-[#F4EFE6]/25'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {pageData.elements.length > 0 && (
                    <button
                      type="button"
                      onClick={() => commitPage({ blankBackground: false, elements: [] })}
                      className="flex w-full items-center justify-center gap-1.5 border border-[#8B261D]/60 py-2 font-mono text-[10.5px] text-[#E08378] hover:bg-[#8B261D]/20"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Restablecer página</span>
                    </button>
                  )}
                </div>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
