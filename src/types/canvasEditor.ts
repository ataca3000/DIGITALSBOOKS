export type CanvasElementType = 'text' | 'image' | 'video' | 'emoji' | 'note' | 'quiz' | 'fact' | 'terminal';

export type NotePaperStyle = 'lined' | 'grid' | 'dotted' | 'blank';

export type MagicEffectId =
  | 'none'
  | 'butterflies'
  | 'sparkles'
  | 'petals'
  | 'fireflies'
  | 'confetti';

export const MAGIC_EFFECT_OPTIONS: Array<{
  id: MagicEffectId;
  label: string;
  emoji: string;
}> = [
  { id: 'none', label: 'Sin efecto', emoji: '○' },
  { id: 'butterflies', label: 'Mariposas', emoji: '🦋' },
  { id: 'sparkles', label: 'Destellos', emoji: '✨' },
  { id: 'petals', label: 'Pétalos', emoji: '🌸' },
  { id: 'fireflies', label: 'Luciérnagas', emoji: '🌟' },
  { id: 'confetti', label: 'Estrellas', emoji: '🎉' },
];

export interface CanvasElement {
  id: string;
  type: CanvasElementType;
  /** Center position in page percentage (0..100) for flawless responsive scaling */
  x: number;
  y: number;
  /** Width in page percentage (4..100) */
  width: number;
  /** Rotation angle in degrees (-180..180) */
  rotation: number;
  opacity: number;
  zIndex: number;

  // Text properties
  text?: string;
  fontFamily?: string;
  fontSize?: number; // px relative to 540px reference page width (scales via cqw)
  color?: string;
  bgColor?: string;
  bold?: boolean;
  italic?: boolean;
  textAlign?: 'left' | 'center' | 'right';

  // Image / Video properties
  mediaId?: string; // IndexedDB key for local uploaded files
  mediaUrl?: string; // External URL or resolved object URL
  borderRadius?: number;

  // Emoji properties
  emoji?: string;

  // Reader Note Zone properties (interactive for readers even when sealed!)
  noteTitle?: string;
  notePlaceholder?: string;
  notePaperStyle?: NotePaperStyle;
  heightPct?: number; // Height in page percentage (16..88)

  // Interactive Quiz / Children's Book Challenge properties
  quizQuestion?: string;
  quizOptions?: string[];
  quizCorrectIndex?: number;
  quizExplanation?: string;
  quizLockNext?: boolean;

  // "¿Sabías que?" / Quick highlight callout card
  factLabel?: string;
  factText?: string;
  factAccent?: string;
  factMagicEffect?: MagicEffectId;

  // Safe Terminal Simulator (zero code execution — strict author-defined matching)
  terminalTitle?: string;
  terminalPrompt?: string;
  terminalInstruction?: string;
  terminalExpected?: string; // Expected command or lines (one per line)
  terminalOutput?: string; // Simulated console output shown on match
  terminalHint?: string;
  terminalLockNext?: boolean;
}

export interface PageCanvasData {
  blankBackground?: boolean;
  backgroundColor?: string;
  magicEffect?: MagicEffectId;
  elements: CanvasElement[];
}

export type CanvasMap = Record<number, PageCanvasData>;

export type ReaderNotesMap = Record<string, string>;

export type QuizSolvedMap = Record<string, boolean>;

export type CoverThemeId =
  | 'revista'
  | 'piel-espresso'
  | 'piel-burdeos'
  | 'piel-bosque'
  | 'piel-medianoche'
  | 'lino-marfil';

export interface CoverThemeMeta {
  id: CoverThemeId;
  label: string;
  subtitle: string;
  surfaceClass: string;
  foilColor: string;
  mutedColor: string;
  borderColor: string;
  swatchHex: string;
}

export const COVER_THEMES: CoverThemeMeta[] = [
  {
    id: 'piel-espresso',
    label: 'Piel Espresso',
    subtitle: 'Cuero oscuro con grabado dorado',
    surfaceClass: 'leather-espresso',
    foilColor: '#E5C37A',
    mutedColor: '#C4B092',
    borderColor: 'rgba(229, 195, 122, 0.48)',
    swatchHex: '#2E2017',
  },
  {
    id: 'piel-burdeos',
    label: 'Piel Burdeos',
    subtitle: 'Encuadernación clásica en oro',
    surfaceClass: 'leather-burgundy',
    foilColor: '#EAC984',
    mutedColor: '#D6B8AC',
    borderColor: 'rgba(234, 201, 132, 0.46)',
    swatchHex: '#431819',
  },
  {
    id: 'piel-bosque',
    label: 'Piel Biblioteca',
    subtitle: 'Verde inglés con nervios de lomo',
    surfaceClass: 'leather-forest',
    foilColor: '#DFC07C',
    mutedColor: '#B5C2B8',
    borderColor: 'rgba(223, 192, 124, 0.46)',
    swatchHex: '#182A22',
  },
  {
    id: 'piel-medianoche',
    label: 'Piel Medianoche',
    subtitle: 'Azul nocturno con sello plata',
    surfaceClass: 'leather-midnight',
    foilColor: '#DCE2EC',
    mutedColor: '#A9B4C4',
    borderColor: 'rgba(220, 226, 236, 0.42)',
    swatchHex: '#161D29',
  },
  {
    id: 'lino-marfil',
    label: 'Lino Marfil',
    subtitle: 'Tela artesanal con tinta carbón',
    surfaceClass: 'linen-ivory',
    foilColor: '#1B1612',
    mutedColor: '#5B5044',
    borderColor: 'rgba(27, 22, 18, 0.35)',
    swatchHex: '#ECE4D3',
  },
  {
    id: 'revista',
    label: 'Revista Editorial',
    subtitle: 'Portada fotográfica a sangre',
    surfaceClass: 'bg-[#181410]',
    foilColor: '#FFFDF9',
    mutedColor: '#E8DEC8',
    borderColor: 'rgba(249, 245, 238, 0.32)',
    swatchHex: '#181410',
  },
];

export type BillingProvider = 'play-billing' | 'stripe' | 'code';

export interface BookSettings {
  bookTitle: string;
  bookSubtitle: string;
  editionLabel: string;
  coverTheme: CoverThemeId;

  // Copyright & IP protection
  authorName: string;
  copyrightYear: string;
  copyrightNotice: string;
  showWatermark: boolean;
  watermarkOpacity: number; // 0.04..0.28
  protectCopy: boolean;

  // Author Signature / Immutable Seal Mode (replaces Page 50 padlock)
  isSealed: boolean;
  signatureMode: 'text' | 'drawn';
  signatureText: string;
  signatureDataUrl: string;
  sealedDate: string;
  sealedEdition: string;
  showWaxSeal: boolean;

  // Optional Monetization / Paywall (Google Play Billing via TWA, Stripe, or Code)
  enablePaywall: boolean;
  billingProvider: BillingProvider;
  playBillingSku: string;
  freePreviewPages: number; // 1..49
  paywallTitle: string;
  paywallMessage: string;
  paywallPriceLabel: string;
  stripePaymentUrl: string;
  unlockAccessCode: string;

  // Open-source links (shown exclusively inside Personalization Studio)
  githubSponsorUrl: string;
  githubRepoUrl: string;

  // Magic page-turn effect (defaults to 'none' so creators place effects selectively)
  defaultMagicEffect: MagicEffectId;

  // Exterior closed-book clasp (broche) & customizable back cover (pasta trasera)
  hasClasp: boolean;
  claspLabel: string;
  backCoverBadge: string;
  backCoverHeading: string;
  backCoverSynopsis: string;
  backCoverFooter: string;
  backCoverUrl: string;
}

export const DEFAULT_BOOK_SETTINGS: BookSettings = {
  bookTitle: 'Digital & Books',
  bookSubtitle: 'El libro que cobró vida · Movimiento · Notas · Offline · Firma',
  editionLabel: 'Edición Fundacional · 50 Páginas',
  coverTheme: 'piel-espresso',

  authorName: 'Digital & Books',
  copyrightYear: '2026',
  copyrightNotice: 'Código abierto bajo licencia MIT · Edición de muestra interactiva.',
  showWatermark: false,
  watermarkOpacity: 0.1,
  protectCopy: true,

  isSealed: false,
  signatureMode: 'text',
  signatureText: 'Digital & Books',
  signatureDataUrl: '',
  sealedDate: '',
  sealedEdition: 'Primera Edición · 001',
  showWaxSeal: true,

  enablePaywall: false,
  billingProvider: 'play-billing',
  playBillingSku: 'digital_books_edicion_completa',
  freePreviewPages: 4,
  paywallTitle: 'Continúa leyendo esta edición completa',
  paywallMessage:
    'Desbloquea las 50 páginas interactivas con fotografías y videos en movimiento para siempre.',
  paywallPriceLabel: '$19 USD',
  stripePaymentUrl: '',
  unlockAccessCode: 'LIBRO2026',

  githubSponsorUrl: 'https://github.com/sponsors',
  githubRepoUrl: 'https://github.com',

  defaultMagicEffect: 'none',

  hasClasp: true,
  claspLabel: 'Abrir broche',
  backCoverBadge: 'Edición Interactiva',
  backCoverHeading: 'Más que un PDF: un libro vivo',
  backCoverSynopsis:
    'Creado para autores, editoriales, docentes y creadores que quieren publicar historias, cuadernos escolares o catálogos con movimiento, zonas de notas privadas, lectura sin conexión y firma editorial.',
  backCoverFooter: 'Digital & Books · Licencia MIT · Plantillas abiertas',
  backCoverUrl: '',
};

export interface FontOption {
  id: string;
  label: string;
  family: string;
}

export const EDITOR_FONTS: FontOption[] = [
  { id: 'playfair', label: 'Playfair', family: '"Playfair Display", Georgia, serif' },
  { id: 'lora', label: 'Lora', family: '"Lora", Georgia, serif' },
  { id: 'oswald', label: 'Oswald', family: '"Oswald", sans-serif' },
  { id: 'caveat', label: 'Caveat', family: '"Caveat", cursive' },
  { id: 'mono', label: 'Mono', family: '"IBM Plex Mono", monospace' },
];

export const COLOR_SWATCHES = [
  '#1B1612',
  '#8B261D',
  '#F9F6F0',
  '#D8B064',
  '#2F4858',
  '#3A5A40',
  '#7F4F24',
  '#C9ADA7',
];

export const BG_SWATCHES = [
  '#F9F6F0',
  '#EFE6D5',
  '#1B1612',
  '#26201A',
  '#3C1C18',
  '#1F2D27',
  '#FFFFFF',
];

export const EMOJI_GROUPS: Array<{ label: string; items: string[] }> = [
  {
    label: 'Magia & Luz',
    items: ['✨', '🕯️', '🔮', '🌙', '⭐', '🌟', '⚡', '🦉', '📜', '🗝️', '🪄', '🪶'],
  },
  {
    label: 'Editorial & Arte',
    items: ['📸', '🎬', '💎', '🕰️', '🧭', '☕', '🍵', '🌹', '🌿', '🖤', '❤️', '🔥'],
  },
  {
    label: 'Sellos & Guías',
    items: ['✓', '★', '✦', '→', '↗', '👑', '🏷️', '📌', '🎀', '💫', '🫧', '🍂'],
  },
];
