import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { cn } from '../lib/utils';

interface ToastProps {
  message: string;
  type: 'success' | 'error';
  onClose: () => void;
}

export function Toast({ message, type, onClose }: ToastProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.9 }}
      className={cn(
        "fixed bottom-24 md:bottom-10 left-1/2 -translate-x-1/2 z-[10000]",
        "flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl border backdrop-blur-xl",
        type === 'success' 
          ? "bg-emerald-500/90 border-emerald-400/50 text-white" 
          : "bg-red-500/90 border-red-400/50 text-white"
      )}
    >
      {type === 'success' ? (
        <CheckCircle2 className="w-5 h-5 shrink-0" />
      ) : (
        <AlertCircle className="w-5 h-5 shrink-0" />
      )}
      <span className="text-sm font-bold tracking-tight whitespace-nowrap">{message}</span>
      <button 
        onClick={onClose}
        className="ml-2 p-1 hover:bg-white/20 rounded-lg transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </motion.div>
  );
}
