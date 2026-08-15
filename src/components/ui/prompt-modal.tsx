'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  type ReactNode,
  type FormEvent,
} from 'react';
import { Link2 } from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

interface PromptOptions {
  title?: string;
  message: string;
  placeholder?: string;
  defaultValue?: string;
  confirmText?: string;
  cancelText?: string;
}

interface PromptState extends PromptOptions {
  open: boolean;
  resolve: ((value: string | null) => void) | null;
}

interface PromptContextValue {
  prompt: (options: PromptOptions | string) => Promise<string | null>;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const PromptContext = createContext<PromptContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function PromptProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PromptState>({
    open: false,
    message: '',
    resolve: null,
  });
  const [inputValue, setInputValue] = useState('');

  const prompt = useCallback(
    (options: PromptOptions | string): Promise<string | null> => {
      const opts =
        typeof options === 'string' ? { message: options } : options;

      return new Promise<string | null>((resolve) => {
        setInputValue(opts.defaultValue ?? '');
        setState({
          open: true,
          resolve,
          title: opts.title,
          message: opts.message,
          placeholder: opts.placeholder,
          defaultValue: opts.defaultValue,
          confirmText: opts.confirmText ?? 'Tamam',
          cancelText: opts.cancelText ?? 'İptal',
        });
      });
    },
    []
  );

  const handleResponse = (value: string | null) => {
    state.resolve?.(value);
    setState((prev) => ({ ...prev, open: false, resolve: null }));
    setInputValue('');
  };

  return (
    <PromptContext.Provider value={{ prompt }}>
      {children}
      {state.open && (
        <PromptModal
          state={state}
          inputValue={inputValue}
          setInputValue={setInputValue}
          onResponse={handleResponse}
        />
      )}
    </PromptContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function usePrompt() {
  const ctx = useContext(PromptContext);
  if (!ctx) throw new Error('usePrompt must be used within PromptProvider');
  return ctx.prompt;
}

// ─── Modal Bileşeni ───────────────────────────────────────────────────────────

function PromptModal({
  state,
  inputValue,
  setInputValue,
  onResponse,
}: {
  state: PromptState;
  inputValue: string;
  setInputValue: (v: string) => void;
  onResponse: (value: string | null) => void;
}) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onResponse(inputValue || null);
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[9998] bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={() => onResponse(null)}
      />
      {/* Modal */}
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="prompt-title"
      >
        <div className="w-full max-w-sm bg-card border border-border rounded-2xl shadow-2xl animate-in zoom-in-95 fade-in duration-200">
          <form onSubmit={handleSubmit}>
            <div className="p-6 flex flex-col gap-4">
              {/* Icon + Title */}
              <div className="flex items-start gap-4">
                <div className="p-2.5 rounded-xl shrink-0 bg-primary/10 border border-primary/20">
                  <Link2 className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 pt-0.5">
                  {state.title && (
                    <h2 id="prompt-title" className="font-semibold text-foreground text-sm mb-1">
                      {state.title}
                    </h2>
                  )}
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {state.message}
                  </p>
                </div>
              </div>

              {/* Input */}
              <input
                type="url"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={state.placeholder ?? 'https://'}
                className={cn(
                  'w-full px-3 py-2.5 rounded-xl text-sm',
                  'bg-background border border-border',
                  'text-foreground placeholder:text-muted-foreground',
                  'focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/60',
                  'transition-colors'
                )}
                autoFocus
              />

              {/* Buttons */}
              <div className="flex gap-2 justify-end pt-1">
                <button
                  type="button"
                  onClick={() => onResponse(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-secondary hover:bg-secondary/80 text-foreground transition-colors"
                >
                  {state.cancelText}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground transition-colors"
                >
                  {state.confirmText}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
