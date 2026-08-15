// LoadingOverlay component
import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingOverlay: React.FC<{ visible: boolean }> = ({ visible }) => {
  if (!visible) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md">
      <Loader2 className="w-12 h-12 animate-spin text-white" />
    </div>
  );
};
