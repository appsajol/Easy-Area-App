/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Toast } from './components/Toast';
import { MapWorkspace } from './components/MapWorkspace';
import { ImageWorkspace } from './components/ImageWorkspace';
import { UnitConverter } from './components/UnitConverter';
import { GeometricCalculator } from './components/GeometricCalculator';
import { AppMode } from './types';
import { motion, AnimatePresence } from 'motion/react';
import { Layers, ArrowRight, Share2, Download, History, Image as ImageIcon, Calculator, Settings, Square } from 'lucide-react';
import { cn } from './lib/utils';
import { SavedView } from './components/SavedView';
import { SettingsView } from './components/SettingsView';
import { useMeasurements } from './context/MeasurementContext';
import { useAuth } from './context/AuthContext';
import { Loader2, User as UserIcon, LogIn } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';

export default function App() {
  const { user, loading, login } = useAuth();
  const [activeMode, setActiveMode] = useState<AppMode>('map');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { measurements, notification, setNotification } = useMeasurements();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const handle = CapacitorApp.addListener('backButton', () => {
      if (activeMode !== 'map') {
        setActiveMode('map');
        return;
      }
      CapacitorApp.exitApp();
    });

    return () => {
      void handle.then((listener) => listener.remove());
    };
  }, [activeMode]);

  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
        <p className="font-bold text-slate-400 animate-pulse">Initializing app...</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      <Sidebar 
        activeMode={activeMode} 
        onModeChange={setActiveMode} 
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />
      
      <main className={cn(
        "flex-1 relative h-full transition-all duration-300",
        "pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-0", // Space for mobile nav + safe area
        sidebarOpen ? "md:ml-64" : "md:ml-20"
      )}>
        <AnimatePresence mode="wait">
          {activeMode === 'map' && (
            <motion.div 
              key="map"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full h-full"
            >
              <MapWorkspace />
            </motion.div>
          )}

          {activeMode === 'image' && (
            <motion.div 
              key="image"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full h-full"
            >
              <ImageWorkspace />
            </motion.div>
          )}
          {activeMode === 'converter' && (
            <motion.div 
              key="converter"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="w-full h-full flex items-center justify-center p-4 sm:p-8 bg-slate-100/50"
            >
              <UnitConverter />
            </motion.div>
          )}

          {activeMode === 'geometric' && (
            <motion.div 
              key="geometric"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full h-full overflow-y-auto"
            >
              <GeometricCalculator />
            </motion.div>
          )}

          {activeMode === 'saved' && (
            <motion.div 
              key="saved"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full h-full"
            >
               <SavedView onNavigate={setActiveMode} />
            </motion.div>
          )}
          {activeMode === 'settings' && (
            <motion.div 
              key="settings"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="w-full h-full"
            >
               <SettingsView />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Global Unit Converter Modal Overlay (If needed, or just a page) */}
        {/* For now, it's triggered from the sidebar but I'll make it a full view if activeMode becomes 'converter' */}
        
        {/* Mobile Bottom Navigation */}
        <div className="md:hidden fixed bottom-1.5 left-1.5 right-1.5 bg-white/90 backdrop-blur-xl border border-slate-200/50 z-[5000] flex items-center justify-around px-2 shadow-[0_-4px_24px_-8px_rgba(0,0,0,0.05)] rounded-2xl" style={{ height: 'calc(4rem + env(safe-area-inset-bottom, 0px))', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
          <button 
            onClick={() => setActiveMode('map')}
            className={cn(
              "flex flex-col items-center justify-center gap-1.5 flex-1 h-full relative transition-all duration-300", 
              activeMode === 'map' ? "text-indigo-600" : "text-slate-400"
            )}
          >
            {activeMode === 'map' && (
              <motion.div layoutId="mobile-nav-indicator" className="absolute top-0 w-8 h-1 bg-indigo-600 rounded-b-full" />
            )}
            <Layers className={cn("w-5 h-5 transition-all duration-300", activeMode === 'map' ? "scale-110 drop-shadow-[0_0_8px_rgba(79,70,229,0.3)]" : "")} />
            <span className="text-[10px] font-black uppercase tracking-widest">Map</span>
          </button>
          <button 
            onClick={() => setActiveMode('image')}
            className={cn(
              "flex flex-col items-center justify-center gap-1.5 flex-1 h-full relative transition-all duration-300", 
              activeMode === 'image' ? "text-indigo-600" : "text-slate-400"
            )}
          >
            {activeMode === 'image' && (
              <motion.div layoutId="mobile-nav-indicator" className="absolute top-0 w-8 h-1 bg-indigo-600 rounded-b-full" />
            )}
            <ImageIcon className={cn("w-5 h-5 transition-all duration-300", activeMode === 'image' ? "scale-110 drop-shadow-[0_0_8px_rgba(79,70,229,0.3)]" : "")} />
            <span className="text-[10px] font-black uppercase tracking-widest">Image</span>
          </button>
          <button 
            onClick={() => setActiveMode('geometric')}
            className={cn(
              "flex flex-col items-center justify-center gap-1.5 flex-1 h-full relative transition-all duration-300", 
              activeMode === 'geometric' ? "text-indigo-600" : "text-slate-400"
            )}
          >
            {activeMode === 'geometric' && (
              <motion.div layoutId="mobile-nav-indicator" className="absolute top-0 w-8 h-1 bg-indigo-600 rounded-b-full" />
            )}
            <Square className={cn("w-5 h-5 transition-all duration-300", activeMode === 'geometric' ? "scale-110 drop-shadow-[0_0_8px_rgba(79,70,229,0.3)]" : "")} />
            <span className="text-[10px] font-black uppercase tracking-widest">Shapes</span>
          </button>
          <button 
            onClick={() => setActiveMode('converter')}
            className={cn(
              "flex flex-col items-center justify-center gap-1.5 flex-1 h-full relative transition-all duration-300", 
              activeMode === 'converter' ? "text-indigo-600" : "text-slate-400"
            )}
          >
            {activeMode === 'converter' && (
              <motion.div layoutId="mobile-nav-indicator" className="absolute top-0 w-8 h-1 bg-indigo-600 rounded-b-full" />
            )}
            <Calculator className={cn("w-5 h-5 transition-all duration-300", activeMode === 'converter' ? "scale-110 drop-shadow-[0_0_8px_rgba(79,70,229,0.3)]" : "")} />
            <span className="text-[10px] font-black uppercase tracking-widest">Calc</span>
          </button>
          <button 
            onClick={() => setActiveMode('saved')}
            className={cn(
              "flex flex-col items-center justify-center gap-1.5 flex-1 h-full relative transition-all duration-300", 
              activeMode === 'saved' ? "text-indigo-600" : "text-slate-400"
            )}
          >
            {activeMode === 'saved' && (
              <motion.div layoutId="mobile-nav-indicator" className="absolute top-0 w-8 h-1 bg-indigo-600 rounded-b-full" />
            )}
            <History className={cn("w-5 h-5 transition-all duration-300", activeMode === 'saved' ? "scale-110 drop-shadow-[0_0_8px_rgba(79,70,229,0.3)]" : "")} />
            <span className="text-[10px] font-black uppercase tracking-widest">Logs</span>
          </button>
          <button 
            onClick={() => setActiveMode('settings')}
            className={cn(
              "flex flex-col items-center justify-center gap-1.5 flex-1 h-full relative transition-all duration-300", 
              activeMode === 'settings' ? "text-indigo-600" : "text-slate-400"
            )}
          >
            {activeMode === 'settings' && (
              <motion.div layoutId="mobile-nav-indicator" className="absolute top-0 w-8 h-1 bg-indigo-600 rounded-b-full" />
            )}
            <Settings className={cn("w-5 h-5 transition-all duration-300", activeMode === 'settings' ? "scale-110 drop-shadow-[0_0_8px_rgba(79,70,229,0.3)]" : "")} />
            <span className="text-[10px] font-black uppercase tracking-widest">Set</span>
          </button>
        </div>

        <AnimatePresence shadow-none>
          {notification && (
            <Toast 
              message={notification.message} 
              type={notification.type} 
              onClose={() => setNotification(null)} 
            />
          )}
        </AnimatePresence>
      </main>

      {/* Quick Converter Mini-Widget (Optional) */}
      <div className="fixed bottom-8 left-[calc(100%-400px)] z-50 pointer-events-none group">
         {/* Could be a floating calculator button */}
      </div>
    </div>
  );
}
