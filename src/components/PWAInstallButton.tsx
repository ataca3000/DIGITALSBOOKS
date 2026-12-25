import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="Instalar libro para lectura offline"
        className={
          compact
            ? 'inline-flex h-8 items-center gap-1.5 border border-[#C8A464]/35 px-2.5 font-mono text-[10.5px] text-[#E6C57A] transition-colors hover:border-[#D8B064] hover:bg-[#D8B064]/12 whitespace-nowrap'
            : 'inline-flex items-center gap-2 border border-[#D8B064]/50 bg-[#D8B064]/12 px-4 py-2.5 font-mono text-xs text-[#E6C57A] transition-colors hover:bg-[#D8B064]/22 whitespace-nowrap'
        }
      >
        <Download className="h-3.5 w-3.5" />
        <span>{compact ? 'Instalar offline' : 'Instalar libro offline (PWA)'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0C0907]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Instalar libro offline"
          onClick={() => setShowGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm border border-[#C8A464]/35 bg-[#1A1511] p-5 text-[#F4EFE6] shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#F4EFE6]/12 pb-2.5">
              <div className="flex items-center gap-2">
                <Download className="h-4 w-4 text-[#D8B064]" />
                <h3 className="font-display text-lg font-bold text-[#FBF7F0]">
                  Lectura offline en tu dispositivo
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar"
                className="text-[#9E907C] hover:text-[#F4EFE6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <p className="font-serif text-xs leading-relaxed text-[#D8CCB8]">
                En Safari para iPhone o iPad:
                <br />
                <span className="mt-2 inline-flex items-center gap-1 font-medium text-[#E6C57A]">
                  1. Toca Compartir <Share className="h-3.5 w-3.5" />
                </span>
                <br />
                2. Selecciona <strong>Agregar a pantalla de inicio</strong>.
                <br />
                <br />
                Las 50 páginas e imágenes quedarán guardadas localmente para abrirlas sin conexión.
              </p>
            ) : (
              <p className="font-serif text-xs leading-relaxed text-[#D8CCB8]">
                Al abrir tu despliegue en Chrome, Edge o Safari, toca el icono de instalación en la barra de direcciones (o en el menú del navegador: <strong>Instalar aplicación / Agregar a pantalla de inicio</strong>).
                <br />
                <br />
                El Service Worker ya está activo y guarda en caché el libro completo para leerlo sin internet en cualquier dispositivo.
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full bg-[#8B261D] py-2 font-mono text-xs text-[#FBF7F0] hover:bg-[#6E1C15]"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
