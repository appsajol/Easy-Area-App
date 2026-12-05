import React from 'react';
import { 
  Map as MapIcon, 
  Image as ImageIcon, 
  Settings, 
  User as UserIcon, 
  Layers,
  History,
  Calculator,
  ChevronLeft,
  ChevronRight,
  LogOut,
  LogIn,
  Square
} from 'lucide-react';
import { cn } from '../lib/utils';
import { AppMode } from '../types';
import { useAuth } from '../context/AuthContext';

interface SidebarProps {
  activeMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export function Sidebar({ activeMode, onModeChange, isOpen, setIsOpen }: SidebarProps) {
  const { user, login, logout, error, clearError } = useAuth();
  
  const menuItems = [
    { id: 'map', icon: MapIcon, label: 'Map View' },
    { id: 'image', icon: ImageIcon, label: 'Draw on Image' },
    { id: 'geometric', icon: Square, label: 'Plot Shapes' },
    { id: 'saved', icon: History, label: 'Saved Measurements' },
    { id: 'converter', icon: Calculator, label: 'Unit Converter' },
  ];

  return (
    <aside 
      className={cn(
        "fixed left-0 top-0 h-full bg-white border-r border-slate-200 transition-all duration-300 z-50 hidden md:flex flex-col shadow-[4px_0_24px_-12px_rgba(0,0,0,0.05)]",
        isOpen ? "w-64" : "w-20"
      )}
    >
      <div className="p-6 border-b border-slate-100 flex items-center gap-3">
        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-indigo-200">
          <Layers className="text-white w-6 h-6" />
        </div>
        {isOpen && (
          <div className="flex flex-col">
            <span className="font-black text-xl tracking-tighter text-slate-800 whitespace-nowrap leading-none">
              EASY AREA
            </span>
            <span className="text-[10px] font-bold text-slate-400 mt-1 tracking-wider uppercase">
              Made By Sajol
            </span>
          </div>
        )}
      </div>

      <nav className="flex-1 px-3 space-y-1.5 py-6">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => {
                onModeChange(item.id as AppMode);
            }}
            className={cn(
              "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all group relative",
              activeMode === item.id 
                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100" 
                : "text-slate-500 hover:bg-slate-50 hover:text-indigo-600"
            )}
          >
            <item.icon className={cn("w-6 h-6", activeMode === item.id ? "text-white" : "text-slate-400 group-hover:text-indigo-500")} />
            {isOpen && <span className="font-bold text-sm tracking-tight">{item.label}</span>}
            {!isOpen && (
              <div className="absolute left-full ml-4 px-2 py-1 bg-slate-800 text-white text-[10px] font-black uppercase tracking-widest rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                {item.label}
              </div>
            )}
          </button>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-100 space-y-1.5 bg-slate-50/50">
        <button 
          onClick={() => onModeChange('settings')}
          className={cn(
            "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all group",
            activeMode === 'settings' ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100" : "text-slate-500 hover:bg-slate-50 hover:text-indigo-600"
          )}
        >
          <Settings className={cn("w-6 h-6", activeMode === 'settings' ? "text-white" : "text-slate-400 group-hover:text-indigo-500")} />
          {isOpen && <span className="font-bold text-sm tracking-tight">Settings</span>}
        </button>

        {isOpen && error && (
          <div className="mx-4 my-2 p-3 bg-red-50 border border-red-100 rounded-xl relative">
            <p className="text-[10px] font-bold text-red-600 uppercase tracking-widest mb-1">Auth Error</p>
            <p className="text-[10px] text-red-500 font-medium leading-tight">{error}</p>
            <button 
              onClick={clearError}
              className="mt-1.5 text-[10px] font-black text-red-700 hover:underline"
            >
              DISMISS
            </button>
          </div>
        )}

        {user ? (
          <div className="pt-2">
            <div className={cn(
              "flex items-center gap-4 px-4 py-3 rounded-lg text-slate-500 group relative",
              isOpen ? "mb-2" : "mb-1 justify-center"
            )}>
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || ''} className="w-6 h-6 rounded-full" />
              ) : (
                <UserIcon className="w-6 h-6 text-slate-400" />
              )}
              {isOpen && (
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">{user.displayName || 'User'}</p>
                  <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
                </div>
              )}
            </div>
            <button 
              onClick={() => logout()}
              className={cn(
                "w-full flex items-center gap-4 px-4 py-3 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all group",
                !isOpen && "justify-center"
              )}
            >
              <LogOut className="w-6 h-6 text-slate-400 group-hover:text-red-500" />
              {isOpen && <span className="font-medium">Sign Out</span>}
            </button>
          </div>
        ) : (
          <button 
            onClick={() => login()}
            className={cn(
              "w-full flex items-center gap-4 px-4 py-3 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-all shadow-md active:scale-95 mt-2",
              !isOpen && "justify-center px-0"
            )}
          >
            <LogIn className="w-6 h-6" />
            {isOpen && <span className="font-bold">Sign In</span>}
          </button>
        )}
      </div>

      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="absolute -right-3 top-20 w-6 h-6 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 shadow-sm"
      >
        {isOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>
    </aside>
  );
}
