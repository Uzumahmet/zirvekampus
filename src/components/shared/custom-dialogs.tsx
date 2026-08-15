'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Info, X } from 'lucide-react';

interface AlertProps {
  title: string;
  message: string;
  onClose?: () => void;
}

interface ConfirmProps {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

export function CustomAlertDialog({ title, message, onClose }: AlertProps) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
      />

      {/* Content */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="relative bg-card border border-border rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl z-10"
      >
        <div className="mx-auto w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500">
          <Info className="w-6 h-6" />
        </div>

        <div className="space-y-1.5">
          <h3 className="text-base font-black text-foreground">{title}</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">{message}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 transition-opacity"
        >
          Tamam
        </button>
      </motion.div>
    </div>
  );
}

export function CustomConfirmDialog({ title, message, onConfirm, onCancel }: ConfirmProps) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onCancel}
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
      />

      {/* Content */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="relative bg-card border border-border rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl z-10"
      >
        <div className="mx-auto w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
          <AlertTriangle className="w-6 h-6" />
        </div>

        <div className="space-y-1.5">
          <h3 className="text-base font-black text-foreground">{title}</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">{message}</p>
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-border bg-secondary/50 text-foreground text-xs font-bold hover:bg-secondary transition-colors"
          >
            İptal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-destructive hover:bg-destructive/90 text-white text-xs font-bold transition-colors shadow-sm"
          >
            Evet, Onayla
          </button>
        </div>
      </motion.div>
    </div>
  );
}
