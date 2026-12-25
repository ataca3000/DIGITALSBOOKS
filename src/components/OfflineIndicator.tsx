import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 border border-[#D8B064]/45 bg-[#1A1511]/95 px-3 py-1.5 font-mono text-[10.5px] text-[#E6C57A] shadow-xl backdrop-blur-xs"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#D8B064]" />
      <span>Modo sin conexión · Libro offline</span>
    </div>
  );
};
