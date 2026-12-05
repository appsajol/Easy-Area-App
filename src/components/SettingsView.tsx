import React, { useState } from 'react';
import { useMeasurements } from '../context/MeasurementContext';
import { useAuth } from '../context/AuthContext';
import { Settings, Plus, Trash2, Check, Scale, Cloud, Palette } from 'lucide-react';
import { cn } from '../lib/utils';
import { AREA_UNITS } from '../utils/units';

export function SettingsView() {
  const { 
    allUnits, 
    customUnits, 
    addCustomUnit, 
    deleteCustomUnit, 
    preferredUnitId, 
    setPreferredUnitId,
    labelColor,
    setLabelColor
  } = useMeasurements();
  const { user, login, error, clearError } = useAuth();
  
  const [isAdding, setIsAdding] = useState(false);
  const [newUnit, setNewUnit] = useState({
    name: '',
    symbol: '',
    factor: '',
    category: 'standard' as const
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const factorNum = parseFloat(newUnit.factor);
    if (newUnit.name && newUnit.symbol && !isNaN(factorNum)) {
      addCustomUnit({
        name: newUnit.name,
        symbol: newUnit.symbol,
        factor: factorNum,
        category: newUnit.category
      });
      setNewUnit({ name: '', symbol: '', factor: '', category: 'standard' });
      setIsAdding(false);
    }
  };

  return (
    <div className="w-full h-full bg-slate-50 overflow-y-auto px-8 py-20 lg:py-24">
      <div className="max-w-2xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">Settings</h1>
              <p className="text-slate-500 font-medium text-sm mt-1">Configure units and preferences</p>
            </div>
          </div>
          {user ? (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 border border-indigo-100 rounded-full text-indigo-600 text-[10px] font-black uppercase tracking-wider">
              <Cloud className="w-3.5 h-3.5" />
              Synced to your account
            </div>
          ) : (
            <button 
              onClick={login}
              className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all text-xs"
            >
              Sign In with Google
            </button>
          )}
        </div>

        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-100 rounded-2xl animate-in slide-in-from-top-2">
            <div className="flex items-start justify-between">
              <div className="flex gap-3">
                <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center text-red-600 flex-shrink-0">
                  <span className="font-black text-xs">!</span>
                </div>
                <div>
                  <h3 className="text-red-900 font-bold text-sm">Account Connection Error</h3>
                  <p className="text-red-700 text-xs mt-1 leading-relaxed">{error}</p>
                  
                  {error.includes('domain is not authorized') && (
                    <div className="mt-3 p-3 bg-white/50 rounded-xl space-y-2 border border-red-200/50">
                      <p className="text-[10px] font-bold text-red-600 uppercase tracking-wider">How to Fix:</p>
                      <ol className="text-[10px] text-red-800 space-y-1.5 list-decimal list-inside font-medium italic">
                        <li>Go to <b>Firebase Console</b></li>
                        <li>Authentication &gt; Settings &gt; Authorized domains</li>
                        <li>Add: <b>{window.location.hostname}</b></li>
                      </ol>
                    </div>
                  )}
                </div>
              </div>
              <button onClick={clearError} className="text-red-300 hover:text-red-500">
                <Plus className="w-4 h-4 rotate-45" />
              </button>
            </div>
          </div>
        )}

        {/* Unit Selection Section */}
        <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden mb-8">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <h2 className="font-bold text-slate-800 flex items-center gap-2">
              <Check className="w-4 h-4 text-indigo-500" />
              Primary Measurement Unit
            </h2>
            <p className="text-xs text-slate-500 mt-1 uppercase font-black tracking-widest opacity-60">Applied to all workspace calculations</p>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {allUnits.map((u) => (
                <button
                  key={u.id}
                  onClick={() => setPreferredUnitId(u.id)}
                  className={cn(
                    "relative p-4 rounded-2xl border-2 transition-all flex flex-col items-center text-center gap-1 group",
                    preferredUnitId === u.id 
                      ? "border-indigo-600 bg-indigo-50/30 ring-4 ring-indigo-50" 
                      : "border-slate-100 hover:border-slate-200 hover:bg-slate-50"
                  )}
                >
                  <span className={cn(
                    "text-sm font-black",
                    preferredUnitId === u.id ? "text-indigo-600" : "text-slate-700"
                  )}>{u.name}</span>
                  <span className="text-[10px] font-bold text-slate-400 group-hover:text-slate-500">{u.symbol}</span>
                  {preferredUnitId === u.id && (
                    <div className="absolute top-2 right-2">
                      <div className="w-4 h-4 bg-indigo-600 rounded-full flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 text-white stroke-[4]" />
                      </div>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Label Color Section */}
        <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden mb-8">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <h2 className="font-bold text-slate-800 flex items-center gap-2">
              <Palette className="w-4 h-4 text-indigo-500" />
              Measurement Text Color
            </h2>
            <p className="text-xs text-slate-500 mt-1 uppercase font-black tracking-widest opacity-60">Color for measurement labels on map</p>
          </div>
          <div className="p-6">
            <div className="flex flex-wrap gap-4">
              {[
                { name: 'White', value: '#ffffff', class: 'bg-white border-slate-200' },
                { name: 'Black', value: '#000000', class: 'bg-black border-black' },
                { name: 'Red', value: '#ef4444', class: 'bg-red-500 border-red-600' },
                { name: 'Blue', value: '#3b82f6', class: 'bg-blue-500 border-blue-600' },
                { name: 'Yellow', value: '#eab308', class: 'bg-yellow-400 border-yellow-500' },
              ].map((color) => (
                <button
                  key={color.value}
                  onClick={() => setLabelColor(color.value)}
                  className={cn(
                    "group flex flex-col items-center gap-2 transition-all",
                    labelColor === color.value ? "scale-110" : "hover:scale-105"
                  )}
                >
                  <div className={cn(
                    "w-12 h-12 rounded-2xl border-2 flex items-center justify-center transition-all shadow-sm",
                    color.class,
                    labelColor === color.value 
                      ? "ring-4 ring-indigo-100 border-indigo-600 shadow-lg" 
                      : "group-hover:shadow-md"
                  )}>
                    {labelColor === color.value && (
                      <Check className={cn(
                        "w-6 h-6 stroke-[4]",
                        color.value === '#ffffff' || color.value === '#eab308' ? "text-slate-900" : "text-white"
                      )} />
                    )}
                  </div>
                  <span className={cn(
                    "text-[10px] font-black uppercase tracking-wider",
                    labelColor === color.value ? "text-indigo-600" : "text-slate-400"
                  )}>{color.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Custom Units Section */}
        <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-800 flex items-center gap-2">
                <Plus className="w-4 h-4 text-indigo-500" />
                Custom Units
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">Define your own area conversion factors</p>
            </div>
            {!isAdding && (
              <button 
                onClick={() => setIsAdding(true)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-bold hover:bg-indigo-100 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                Add New
              </button>
            )}
          </div>

          <div className="p-6">
            {isAdding && (
              <form onSubmit={handleAdd} className="bg-slate-50 rounded-2xl p-6 border border-slate-100 mb-6 animate-in slide-in-from-top-2 fade-in">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase text-slate-400 pl-1">Unit Name</label>
                    <input 
                      required
                      type="text" 
                      placeholder="e.g. Katha"
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:ring-2 ring-indigo-500/20"
                      value={newUnit.name}
                      onChange={e => setNewUnit({...newUnit, name: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase text-slate-400 pl-1">Symbol</label>
                    <input 
                      required
                      type="text" 
                      placeholder="e.g. kt"
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:ring-2 ring-indigo-500/20"
                      value={newUnit.symbol}
                      onChange={e => setNewUnit({...newUnit, symbol: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase text-slate-400 pl-1">Conversion (Sq Meters)</label>
                    <div className="relative">
                      <input 
                        required
                        type="number" 
                        step="any"
                        placeholder="e.g. 66.89"
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:ring-2 ring-indigo-500/20 pr-10"
                        value={newUnit.factor}
                        onChange={e => setNewUnit({...newUnit, factor: e.target.value})}
                      />
                      <Scale className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                    </div>
                  </div>
                  <div className="flex items-end gap-3 pt-3 sm:pt-0">
                    <button 
                      type="submit"
                      className="flex-1 bg-indigo-600 text-white rounded-xl py-2.5 text-xs font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all"
                    >
                      Save Unit
                    </button>
                    <button 
                      type="button"
                      onClick={() => setIsAdding(false)}
                      className="px-4 py-2.5 bg-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-300 transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {customUnits.length === 0 && !isAdding && (
                <div className="text-center py-8">
                  <p className="text-sm text-slate-400 font-medium italic">No custom units saved yet.</p>
                </div>
              )}
              {customUnits.map((u) => (
                <div 
                  key={u.id}
                  className="flex items-center justify-between p-4 bg-slate-50/50 rounded-2xl border border-slate-100 hover:border-slate-200 transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-500 shadow-sm border border-slate-100">
                      <Scale className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">{u.name}</h4>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{u.symbol} • {u.factor} sq meters</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => deleteCustomUnit(u.id)}
                    className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 p-6 bg-amber-50 rounded-3xl border border-amber-100/50">
          <h3 className="text-amber-800 font-bold text-sm flex items-center gap-2 mb-2">
            <span className="w-5 h-5 bg-amber-200 rounded-full flex items-center justify-center text-[10px]">!</span>
            Conversion Tip
          </h3>
          <p className="text-xs text-amber-900/60 leading-relaxed font-medium">
            The factor should be the area of 1 unit in **Square Meters**. Total area = (Measured Area in Sq Meters) / factor.
          </p>
        </div>
      </div>
    </div>
  );
}
