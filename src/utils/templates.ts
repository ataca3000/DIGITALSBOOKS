import type { BookSettings, CanvasMap, MagicEffectId } from '../types/canvasEditor';

export interface BookTemplatePack {
  schema: 'digital-and-books-template/v1';
  id?: string;
  name: string;
  description: string;
  exportedAt?: string;
  settings: Partial<
    Pick<
      BookSettings,
      | 'coverTheme'
      | 'defaultMagicEffect'
      | 'hasClasp'
      | 'claspLabel'
      | 'backCoverBadge'
      | 'backCoverHeading'
      | 'backCoverSynopsis'
      | 'backCoverFooter'
      | 'showWaxSeal'
    >
  >;
  /** Optional per-page magic effects & reusable highlight/note/quiz blocks */
  canvasMap: CanvasMap;
}

export const BUILT_IN_TEMPLATES: BookTemplatePack[] = [
  {
    schema: 'digital-and-books-template/v1',
    id: 'editorial-sobrio',
    name: 'Editorial Sobrio',
    description:
      'Piel espresso con broche de latón, sin efectos automáticos en cada vuelta y una sola tarjeta "¿Sabías que?" sutil en la apertura.',
    settings: {
      coverTheme: 'piel-espresso',
      defaultMagicEffect: 'none',
      hasClasp: true,
      claspLabel: 'Abrir broche',
      backCoverBadge: 'Catálogo Editorial',
      showWaxSeal: true,
    },
    canvasMap: {
      2: {
        elements: [
          {
            id: 'tpl-ed-fact-p2',
            type: 'fact',
            x: 50,
            y: 84,
            width: 82,
            rotation: 0,
            opacity: 0.98,
            zIndex: 4,
            factLabel: 'Dato rápido',
            factText:
              'Esta plantilla mantiene las páginas tranquilas y limpias; toca esta tarjeta si quieres ver un destello discreto.',
            factAccent: '#9C7838',
            factMagicEffect: 'sparkles',
          },
        ],
      },
    },
  },
  {
    schema: 'digital-and-books-template/v1',
    id: 'cuento-magico',
    name: 'Cuento Infantil Mágico',
    description:
      'Piel burdeos con broche dorado, mariposas en la apertura, pétalos a mitad de la historia y un desafío interactivo con confeti.',
    settings: {
      coverTheme: 'piel-burdeos',
      defaultMagicEffect: 'none',
      hasClasp: true,
      claspLabel: 'Abrir cuento',
      backCoverBadge: 'Edición Ilustrada',
      showWaxSeal: true,
    },
    canvasMap: {
      2: {
        magicEffect: 'butterflies',
        elements: [
          {
            id: 'tpl-kid-fact-p2',
            type: 'fact',
            x: 50,
            y: 84,
            width: 82,
            rotation: 0,
            opacity: 1,
            zIndex: 4,
            factLabel: '¿Sabías que?',
            factText:
              'Las mariposas solo aparecen en escenas especiales del cuento. ¡Toca esta nota para lanzar destellos!',
            factAccent: '#8B261D',
            factMagicEffect: 'butterflies',
          },
        ],
      },
      14: { magicEffect: 'petals', elements: [] },
      18: { magicEffect: 'fireflies', elements: [] },
      22: {
        magicEffect: 'confetti',
        elements: [
          {
            id: 'tpl-kid-quiz-p22',
            type: 'quiz',
            x: 50,
            y: 52,
            width: 84,
            rotation: 0,
            opacity: 1,
            zIndex: 5,
            quizQuestion: '¿Qué aparece cuando respondes correctamente este reto?',
            quizOptions: [
              'Se cierra el libro para siempre',
              'Llegan estrellas y una explicación del porqué',
              'Desaparecen todas las palabras',
            ],
            quizCorrectIndex: 1,
            quizExplanation:
              '¡Exacto! Así cada niño aprende jugando y descubre el porqué antes de avanzar a la siguiente página.',
            quizLockNext: true,
          },
        ],
      },
    },
  },
  {
    schema: 'digital-and-books-template/v1',
    id: 'cuaderno-escolar',
    name: 'Cuaderno Escolar Interactivo',
    description:
      'Lino marfil sin distracciones, hojas rayadas y en cuadrícula para alumnos, y pregunta de repaso que desbloquea la lectura.',
    settings: {
      coverTheme: 'lino-marfil',
      defaultMagicEffect: 'none',
      hasClasp: false,
      backCoverBadge: 'Cuaderno de Trabajo',
      showWaxSeal: false,
    },
    canvasMap: {
      9: {
        elements: [
          {
            id: 'tpl-sch-note-9',
            type: 'note',
            x: 50,
            y: 80,
            width: 82,
            heightPct: 28,
            rotation: 0,
            opacity: 1,
            zIndex: 4,
            noteTitle: 'Resumen de la lección 1',
            notePlaceholder: 'Escribe tres ideas clave con tus propias palabras…',
            notePaperStyle: 'lined',
          },
        ],
      },
      22: {
        elements: [
          {
            id: 'tpl-sch-quiz-22',
            type: 'quiz',
            x: 50,
            y: 52,
            width: 84,
            rotation: 0,
            opacity: 1,
            zIndex: 5,
            quizQuestion: '¿Dónde se guardan las notas que escriben los alumnos?',
            quizOptions: [
              'Se pierden al recargar la página',
              'Privadas en su propio dispositivo, incluso sin internet',
              'Se publican automáticamente en redes',
            ],
            quizCorrectIndex: 1,
            quizExplanation:
              '¡Correcto! Cada estudiante conserva su cuaderno completo en su dispositivo gracias al almacenamiento offline.',
            quizLockNext: true,
          },
        ],
      },
      23: {
        blankBackground: true,
        backgroundColor: '#F9F5EC',
        elements: [
          {
            id: 'tpl-sch-note-23',
            type: 'note',
            x: 50,
            y: 52,
            width: 86,
            heightPct: 78,
            rotation: 0,
            opacity: 1,
            zIndex: 4,
            noteTitle: 'Ejercicios · Cuadrícula',
            notePlaceholder: 'Resuelve aquí los problemas de la clase…',
            notePaperStyle: 'grid',
          },
        ],
      },
    },
  },
  {
    schema: 'digital-and-books-template/v1',
    id: 'exposicion-presentacion',
    name: 'Exposición / Presentación',
    description:
      'Piel medianoche con cierre de broche elegante y tarjetas destacadas para exponer ideas clave como un mazo editorial.',
    settings: {
      coverTheme: 'piel-medianoche',
      defaultMagicEffect: 'none',
      hasClasp: true,
      claspLabel: 'Iniciar exposición',
      backCoverBadge: 'Presentación Interactiva',
      showWaxSeal: true,
    },
    canvasMap: {
      2: {
        magicEffect: 'sparkles',
        elements: [
          {
            id: 'tpl-exp-fact-p2',
            type: 'fact',
            x: 50,
            y: 84,
            width: 84,
            rotation: 0,
            opacity: 1,
            zIndex: 4,
            factLabel: 'Idea clave · 01',
            factText:
              'En lugar de diapositivas planas, cada capítulo puede combinar texto editorial, clips en bucle y preguntas en vivo.',
            factAccent: '#2F4858',
            factMagicEffect: 'sparkles',
          },
        ],
      },
      10: {
        elements: [
          {
            id: 'tpl-exp-fact-p10',
            type: 'fact',
            x: 50,
            y: 84,
            width: 84,
            rotation: 0,
            opacity: 1,
            zIndex: 4,
            factLabel: 'Dato rápido · 02',
            factText:
              'Comparte esta plantilla en archivo JSON para que todo tu equipo publique presentaciones con el mismo estilo.',
            factAccent: '#2F6B45',
            factMagicEffect: 'none',
          },
        ],
      },
    },
  },
  {
    schema: 'digital-and-books-template/v1',
    id: 'libro-codigo-terminal',
    name: 'Libro de Código · Terminal',
    description:
      'Piel medianoche con ejercicios prácticos en consola simulada segura (sin ejecutar código real) y paso de página bloqueable hasta escribir cada comando.',
    settings: {
      coverTheme: 'piel-medianoche',
      defaultMagicEffect: 'none',
      hasClasp: true,
      claspLabel: 'Abrir manual',
      backCoverBadge: 'Guía Práctica de Código',
      showWaxSeal: true,
    },
    canvasMap: {
      2: {
        elements: [
          {
            id: 'tpl-code-term-p2',
            type: 'terminal',
            x: 50,
            y: 78,
            width: 86,
            rotation: 0,
            opacity: 1,
            zIndex: 5,
            terminalTitle: 'Ejercicio 01 · Git inicial',
            terminalPrompt: '~/mi-libro $',
            terminalInstruction:
              'Inicia el repositorio y comprueba el estado (dos comandos, uno por línea).',
            terminalExpected: 'git init\ngit status',
            terminalOutput:
              'Initialized empty Git repository in ~/mi-libro/.git/\nOn branch main\nNo commits yet — listo para tu primer libro.',
            terminalHint: 'Primero git init y después git status',
            terminalLockNext: true,
          },
        ],
      },
      26: {
        elements: [
          {
            id: 'tpl-code-term-p26',
            type: 'terminal',
            x: 50,
            y: 78,
            width: 86,
            rotation: 0,
            opacity: 1,
            zIndex: 5,
            terminalTitle: 'Ejercicio 02 · Compilar',
            terminalPrompt: '~/mi-libro $',
            terminalInstruction: 'Genera la compilación de producción antes de publicar.',
            terminalExpected: 'npm run build',
            terminalOutput: 'vite v6 building for production...\n✓ built in 1.24s (listo para Hosting).',
            terminalHint: 'npm run build',
            terminalLockNext: false,
          },
        ],
      },
    },
  },
];

const VALID_EFFECTS: MagicEffectId[] = [
  'none',
  'butterflies',
  'sparkles',
  'petals',
  'fireflies',
  'confetti',
];

export function exportTemplatePack(
  name: string,
  description: string,
  settings: BookSettings,
  canvasMap: CanvasMap
): void {
  const payload: BookTemplatePack = {
    schema: 'digital-and-books-template/v1',
    name: name.trim() || settings.bookTitle || 'Mi Plantilla',
    description:
      description.trim() ||
      'Plantilla compartible con portada, broche, pasta trasera, efectos selectivos y bloques.',
    exportedAt: new Date().toISOString(),
    settings: {
      coverTheme: settings.coverTheme,
      defaultMagicEffect: settings.defaultMagicEffect,
      hasClasp: settings.hasClasp,
      claspLabel: settings.claspLabel,
      backCoverBadge: settings.backCoverBadge,
      backCoverHeading: settings.backCoverHeading,
      backCoverSynopsis: settings.backCoverSynopsis,
      backCoverFooter: settings.backCoverFooter,
      showWaxSeal: settings.showWaxSeal,
    },
    canvasMap,
  };

  const slug = payload.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '') || 'digital-books';
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}.template.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseTemplatePack(rawJson: string): {
  ok: true;
  pack: BookTemplatePack;
} | {
  ok: false;
  error: string;
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<BookTemplatePack>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'El archivo no tiene un formato JSON válido.' };
    }
    if (
      parsed.schema !== 'digital-and-books-template/v1' &&
      parsed.schema !== ('digital-and-books/v1' as string)
    ) {
      return {
        ok: false,
        error: 'Este archivo no es una plantilla compatible de Digital & Books.',
      };
    }

    const s = parsed.settings ?? {};
    const safeSettings: BookTemplatePack['settings'] = {};
    if (s.coverTheme) safeSettings.coverTheme = s.coverTheme;
    if (s.defaultMagicEffect && VALID_EFFECTS.includes(s.defaultMagicEffect)) {
      safeSettings.defaultMagicEffect = s.defaultMagicEffect;
    }
    if (typeof s.hasClasp === 'boolean') safeSettings.hasClasp = s.hasClasp;
    if (typeof s.claspLabel === 'string') safeSettings.claspLabel = s.claspLabel.slice(0, 40);
    if (typeof s.backCoverBadge === 'string') {
      safeSettings.backCoverBadge = s.backCoverBadge.slice(0, 60);
    }
    if (typeof s.backCoverHeading === 'string') {
      safeSettings.backCoverHeading = s.backCoverHeading.slice(0, 120);
    }
    if (typeof s.backCoverSynopsis === 'string') {
      safeSettings.backCoverSynopsis = s.backCoverSynopsis.slice(0, 600);
    }
    if (typeof s.backCoverFooter === 'string') {
      safeSettings.backCoverFooter = s.backCoverFooter.slice(0, 120);
    }
    if (typeof s.showWaxSeal === 'boolean') safeSettings.showWaxSeal = s.showWaxSeal;

    const rawMap = parsed.canvasMap && typeof parsed.canvasMap === 'object' ? parsed.canvasMap : {};
    const safeMap: CanvasMap = {};
    for (const [k, v] of Object.entries(rawMap)) {
      const pageNum = Number(k);
      if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > 50) continue;
      if (!v || typeof v !== 'object') continue;
      const elements = Array.isArray(v.elements) ? v.elements : [];
      const magicEffect =
        v.magicEffect && VALID_EFFECTS.includes(v.magicEffect) ? v.magicEffect : undefined;
      safeMap[pageNum] = {
        blankBackground: Boolean(v.blankBackground),
        backgroundColor: typeof v.backgroundColor === 'string' ? v.backgroundColor : undefined,
        magicEffect,
        elements,
      };
    }

    return {
      ok: true,
      pack: {
        schema: 'digital-and-books-template/v1',
        name: typeof parsed.name === 'string' ? parsed.name.slice(0, 80) : 'Plantilla importada',
        description: typeof parsed.description === 'string' ? parsed.description.slice(0, 240) : '',
        settings: safeSettings,
        canvasMap: safeMap,
      },
    };
  } catch {
    return { ok: false, error: 'No se pudo leer el archivo JSON. Verifica que no esté dañado.' };
  }
}
