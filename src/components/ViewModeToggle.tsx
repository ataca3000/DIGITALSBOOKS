export type BookViewMode = 'left' | 'spread' | 'right';

interface ViewModeToggleProps {
  mode: BookViewMode;
  onChange: (next: BookViewMode) => void;
}

export function ViewModeToggle({ mode, onChange }: ViewModeToggleProps) {
  const options: Array<{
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

  return (
    <div
      role="group"
      aria-label="Modo de vista del libro"
      className="fixed bottom-3 right-3 z-30 hidden items-center gap-0.5 rounded-full border border-[#F4EFE6]/16 bg-[#14110E]/68 p-1 opacity-45 backdrop-blur-sm transition-opacity duration-200 hover:opacity-100 focus-within:opacity-100 md:flex"
    >
      {options.map((opt) => {
        const active = mode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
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
    </div>
  );
}
