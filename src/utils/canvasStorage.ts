import {
  DEFAULT_BOOK_SETTINGS,
  type BookSettings,
  type CanvasMap,
} from '../types/canvasEditor';

const STORAGE_KEY = 'digital_and_books_canvas_v5';
const SETTINGS_KEY = 'digital_and_books_settings_v5';
const READER_NOTES_KEY = 'digital_and_books_reader_notes_v1';
const QUIZ_SOLVED_KEY = 'digital_and_books_quiz_solved_v1';
const UNLOCKED_KEY = 'digital_and_books_unlocked_v1';
const PIN_KEY = 'el_cronista_vivo_editor_pin_v1';
const DB_NAME = 'el_cronista_vivo_media_db';
const STORE_NAME = 'media';

/** Pre-seeded workbook note zones, selective magic effects on highlight pages, "¿Sabías que?" cards, and a sample quiz gate */
const DEFAULT_CANVAS_MAP: CanvasMap = {
  2: {
    magicEffect: 'butterflies',
    elements: [
      {
        id: 'seed-fact-p2',
        type: 'fact',
        x: 50,
        y: 84,
        width: 82,
        rotation: 0,
        opacity: 0.98,
        zIndex: 4,
        factLabel: '¿Sabías que?',
        factText:
          'Los efectos mágicos NO salen en todas las páginas: el autor decide en qué momentos especiales destacar una idea o dato curioso.',
        factAccent: '#8B261D',
        factMagicEffect: 'sparkles',
      },
    ],
  },
  10: {
    magicEffect: 'sparkles',
    elements: [
      {
        id: 'seed-fact-p10',
        type: 'fact',
        x: 50,
        y: 84,
        width: 82,
        rotation: 0,
        opacity: 0.98,
        zIndex: 4,
        factLabel: 'Dato rápido',
        factText:
          'Toca esta tarjeta para lanzar destellos. Dentro del estudio puedes crear plantillas compartibles en archivo JSON.',
        factAccent: '#9C7838',
        factMagicEffect: 'butterflies',
      },
    ],
  },
  22: {
    magicEffect: 'confetti',
    elements: [
      {
        id: 'seed-quiz-p22',
        type: 'quiz',
        x: 50,
        y: 52,
        width: 84,
        rotation: 0,
        opacity: 1,
        zIndex: 5,
        quizQuestion: '¿Qué hace especial a las zonas de notas de Digital & Books?',
        quizOptions: [
          'Se borran cada vez que pasas la hoja',
          'Guardan tus apuntes en tu dispositivo, incluso sin internet',
          'Solo funcionan si imprimes el libro en papel',
        ],
        quizCorrectIndex: 1,
        quizExplanation:
          '¡Correcto! Como el libro funciona con PWA offline, tus notas se guardan automáticamente en tu propio dispositivo y siguen disponibles aunque el autor selle el libro.',
        quizLockNext: true,
      },
    ],
  },
  9: {
    elements: [
      {
        id: 'seed-note-ch1',
        type: 'note',
        x: 50,
        y: 80,
        width: 82,
        heightPct: 28,
        rotation: 0,
        opacity: 0.98,
        zIndex: 4,
        noteTitle: 'Mi idea de libro vivo',
        notePlaceholder: '¿Qué historia, curso o catálogo te gustaría liberar de un PDF?',
        notePaperStyle: 'lined',
      },
    ],
  },
  17: {
    elements: [
      {
        id: 'seed-note-ch2',
        type: 'note',
        x: 50,
        y: 80,
        width: 82,
        heightPct: 28,
        rotation: 0,
        opacity: 0.98,
        zIndex: 4,
        noteTitle: 'Escenas en movimiento',
        notePlaceholder: '1. …   2. …   3. …',
        notePaperStyle: 'lined',
      },
    ],
  },
  23: {
    blankBackground: true,
    backgroundColor: '#F9F5EC',
    elements: [
      {
        id: 'seed-title-p23',
        type: 'text',
        x: 50,
        y: 12,
        width: 84,
        rotation: 0,
        opacity: 1,
        zIndex: 3,
        text: 'Cuaderno de Campo · Cuadrícula',
        fontFamily: '"Playfair Display", Georgia, serif',
        fontSize: 28,
        color: '#1B1612',
        bold: true,
        textAlign: 'left',
      },
      {
        id: 'seed-note-p23',
        type: 'note',
        x: 50,
        y: 55,
        width: 84,
        heightPct: 72,
        rotation: 0,
        opacity: 1,
        zIndex: 4,
        noteTitle: 'Espacio de ejercicios y apuntes',
        notePlaceholder: 'Escribe tus respuestas, esquemas o notas de clase aquí. Todo se guarda offline en tu dispositivo…',
        notePaperStyle: 'grid',
      },
    ],
  },
  24: {
    blankBackground: true,
    backgroundColor: '#F9F5EC',
    elements: [
      {
        id: 'seed-title-p24',
        type: 'text',
        x: 50,
        y: 12,
        width: 84,
        rotation: 0,
        opacity: 1,
        zIndex: 3,
        text: 'Diario Creativo · Punteado',
        fontFamily: '"Caveat", cursive',
        fontSize: 38,
        color: '#8B261D',
        bold: true,
        textAlign: 'left',
      },
      {
        id: 'seed-note-p24',
        type: 'note',
        x: 50,
        y: 55,
        width: 84,
        heightPct: 72,
        rotation: 0,
        opacity: 1,
        zIndex: 4,
        noteTitle: 'Ideas y bocetos libres',
        notePlaceholder: 'Planifica tus capítulos, tareas o reflexiones diarias sin distracciones…',
        notePaperStyle: 'dotted',
      },
    ],
  },
  25: {
    elements: [
      {
        id: 'seed-note-ch3',
        type: 'note',
        x: 50,
        y: 80,
        width: 82,
        heightPct: 28,
        rotation: 0,
        opacity: 0.98,
        zIndex: 4,
        noteTitle: 'Pregunta para mis lectores',
        notePlaceholder: 'Redacta una pregunta abierta para tu cuaderno de trabajo…',
        notePaperStyle: 'lined',
      },
    ],
  },
  26: {
    elements: [
      {
        id: 'seed-terminal-p26',
        type: 'terminal',
        x: 50,
        y: 78,
        width: 86,
        rotation: 0,
        opacity: 1,
        zIndex: 5,
        terminalTitle: 'Práctica · Publicar tu libro',
        terminalPrompt: '~/digital-books $',
        terminalInstruction:
          'Simulador seguro (sin ejecución real): escribe el comando para desplegar tu libro en Firebase Hosting.',
        terminalExpected: 'firebase deploy --only hosting',
        terminalOutput:
          '=== Deploying to digital-books-demo...\n✔  hosting: 54 files uploaded\n✔  Deploy complete!\n\nTu libro ya está vivo en: https://digital-books.web.app',
        terminalHint: 'firebase deploy --only hosting',
        terminalLockNext: false,
      },
    ],
  },
  33: {
    elements: [
      {
        id: 'seed-note-ch4',
        type: 'note',
        x: 50,
        y: 80,
        width: 82,
        heightPct: 28,
        rotation: 0,
        opacity: 0.98,
        zIndex: 4,
        noteTitle: 'Identidad de mi portada',
        notePlaceholder: 'Título, subtítulo y material de encuadernación favorito…',
        notePaperStyle: 'blank',
      },
    ],
  },
  41: {
    elements: [
      {
        id: 'seed-note-ch5',
        type: 'note',
        x: 50,
        y: 80,
        width: 82,
        heightPct: 28,
        rotation: 0,
        opacity: 0.98,
        zIndex: 4,
        noteTitle: 'Lectura sin conexión',
        notePlaceholder: '¿Dónde o en qué clase te imaginas usando este libro offline?',
        notePaperStyle: 'dotted',
      },
    ],
  },
  49: {
    elements: [
      {
        id: 'seed-note-ch6',
        type: 'note',
        x: 50,
        y: 80,
        width: 82,
        heightPct: 28,
        rotation: 0,
        opacity: 0.98,
        zIndex: 4,
        noteTitle: 'Dedicatoria de primera edición',
        notePlaceholder: 'Escribe unas palabras antes de abrir el candado de la página 50…',
        notePaperStyle: 'lined',
      },
    ],
  },
};

export function loadCanvasMap(): CanvasMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CanvasMap) : DEFAULT_CANVAS_MAP;
  } catch {
    return DEFAULT_CANVAS_MAP;
  }
}

export function saveCanvasMap(map: CanvasMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore quota issues
  }
}

export function loadBookSettings(): BookSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const parsed = raw
      ? { ...DEFAULT_BOOK_SETTINGS, ...(JSON.parse(raw) as Partial<BookSettings>) }
      : { ...DEFAULT_BOOK_SETTINGS };

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('sealed') === '1') {
        parsed.isSealed = true;
      }
    }
    return parsed;
  } catch {
    return DEFAULT_BOOK_SETTINGS;
  }
}

export function saveBookSettings(settings: BookSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadReaderNotes(): Record<string, string> {
  try {
    const raw = localStorage.getItem(READER_NOTES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function saveReaderNotes(notes: Record<string, string>): void {
  try {
    localStorage.setItem(READER_NOTES_KEY, JSON.stringify(notes));
  } catch {
    // ignore quota issues
  }
}

export function loadQuizSolved(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(QUIZ_SOLVED_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function saveQuizSolved(map: Record<string, boolean>): void {
  try {
    localStorage.setItem(QUIZ_SOLVED_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function exportSealedBookJson(settings: BookSettings, canvasMap: CanvasMap): void {
  const payload = {
    schema: 'digital-and-books/v1',
    exportedAt: new Date().toISOString(),
    settings: {
      ...settings,
      isSealed: true,
      sealedDate:
        settings.sealedDate ||
        new Date().toLocaleDateString('es-ES', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
    },
    canvasMap,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'book-config.sealed.json';
  a.click();
  URL.revokeObjectURL(url);
}

export function loadReaderUnlocked(): boolean {
  try {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('unlocked') === '1') {
        localStorage.setItem(UNLOCKED_KEY, '1');
        return true;
      }
    }
    return localStorage.getItem(UNLOCKED_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveReaderUnlocked(unlocked: boolean): void {
  try {
    if (unlocked) localStorage.setItem(UNLOCKED_KEY, '1');
    else localStorage.removeItem(UNLOCKED_KEY);
  } catch {
    // ignore
  }
}

export function loadEditorPin(): string {
  try {
    return localStorage.getItem(PIN_KEY) || '1234';
  } catch {
    return '1234';
  }
}

export function saveEditorPin(pin: string): void {
  try {
    localStorage.setItem(PIN_KEY, pin);
  } catch {
    // ignore
  }
}

function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveMediaBlob(id: string, blob: Blob): Promise<void> {
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // gracefully ignore if IndexedDB is blocked
  }
}

export async function getMediaBlobUrl(id: string): Promise<string | null> {
  try {
    const db = await openMediaDB();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!blob) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}
