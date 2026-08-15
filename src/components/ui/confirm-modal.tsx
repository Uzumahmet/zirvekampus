'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'default';
}

interface ConfirmState extends ConfirmOptions {
  open: boolean;
  resolve: ((value: boolean) => void) | null;
}

interface ConfirmContextValue {
  confirm: (options: ConfirmOptions | string) => Promise<boolean>;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ConfirmState>({
    open: false,
    message: '',
    resolve: null,
  });

  const confirm = useCallback(
    (options: ConfirmOptions | string): Promise<boolean> => {
      const opts =
        typeof options === 'string' ? { message: options } : options;

      return new Promise<boolean>((resolve) => {
        setState({
          open: true,
          resolve,
          title: opts.title,
          message: opts.message,
          confirmText: opts.confirmText ?? 'Onayla',
          cancelText: opts.cancelText ?? 'İptal',
          variant: opts.variant ?? 'danger',
        });
      });
    },
    []
  );

  const handleResponse = (value: boolean) => {
    state.resolve?.(value);
    setState((prev) => ({ ...prev, open: false, resolve: null }));
  };

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {state.open && (
        <ConfirmModal state={state} onResponse={handleResponse} />
      )}
    </ConfirmContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider');
  return ctx.confirm;
}

// ─── Modal Bileşeni ───────────────────────────────────────────────────────────

const VARIANT_STYLES = {
  danger: {
    icon: <Trash2 className="w-5 h-5 text-red-400" />,
    iconBg: 'bg-red-500/10 border border-red-500/20',
    btn: 'bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-900/30',
  },
  warning: {
    icon: <AlertTriangle className="w-5 h-5 text-amber-400" />,
    iconBg: 'bg-amber-500/10 border border-amber-500/20',
    btn: 'bg-amber-600 hover:bg-amber-700 text-white',
  },
  default: {
    icon: <AlertTriangle className="w-5 h-5 text-blue-400" />,
    iconBg: 'bg-blue-500/10 border border-blue-500/20',
    btn: 'bg-primary hover:bg-primary/90 text-primary-foreground',
  },
};

function ConfirmModal({
  state,
  onResponse,
}: {
  state: ConfirmState;
  onResponse: (value: boolean) => void;
}) {
  const variant = VARIANT_STYLES[state.variant ?? 'danger'];

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[9998] bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={() => onResponse(false)}
      />
      {/* Modal */}
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
      >
        <div className="w-full max-w-sm bg-card border border-border rounded-2xl shadow-2xl animate-in zoom-in-95 fade-in duration-200">
          <div className="p-6 flex flex-col gap-4">
            {/* Icon + Title */}
            <div className="flex items-start gap-4">
              <div className={cn('p-2.5 rounded-xl shrink-0', variant.iconBg)}>
                {variant.icon}
              </div>
              <div className="flex-1 pt-0.5">
                {state.title && (
                  <h2 id="confirm-title" className="font-semibold text-foreground text-sm mb-1">
                    {state.title}
                  </h2>
                )}
                <p id="confirm-desc" className="text-sm text-muted-foreground leading-relaxed">
                  {state.message}
                </p>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-2 justify-end pt-1">
              <button
                onClick={() => onResponse(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-secondary hover:bg-secondary/80 text-foreground transition-colors"
              >
                {state.cancelText}
              </button>
              <button
                onClick={() => onResponse(true)}
                className={cn(
                  'px-4 py-2 rounded-xl text-xs font-semibold transition-colors',
                  variant.btn
                )}
              >
                {state.confirmText}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
