import React, { useState } from 'react';
import { useMeasurements } from '../context/MeasurementContext';
import { useAuth } from '../context/AuthContext';
import { Trash2, Map as MapIcon, Image as ImageIcon, Calendar, Cloud, CloudOff, ChevronRight, Layers, ArrowRight } from 'lucide-react';
import { AppMode, Measurement } from '../types';

interface SavedViewProps {
  onNavigate?: (mode: AppMode) => void;
}

export function SavedView({ onNavigate }: SavedViewProps) {
  const { measurements, deleteMeasurement, allUnits, loadMeasurement } = useMeasurements();
  const { user, login } = useAuth();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleOpen = (m: Measurement) => {
    loadMeasurement(m);
    if (onNavigate) {
      onNavigate(m.mode as AppMode);
    }
  };

  return (
    <div className="w-full h-full bg-slate-50 overflow-y-auto px-4 sm:px-8 py-20 lg:py-24 pb-32">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Saved Calculations</h1>
            <p className="text-slate-500 font-medium text-sm mt-1">Found {measurements.length} archived measurements</p>
          </div>
          
          {user ? (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-100 rounded-full text-green-600 text-[10px] font-black uppercase tracking-wider self-start md:self-auto">
              <Cloud className="w-3.5 h-3.5" />
              Cloud Sync Active
            </div>
          ) : (
            <button 
              onClick={login}
              className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-100 rounded-lg text-amber-700 text-[10px] font-black uppercase tracking-wider hover:bg-amber-100 transition-all shadow-sm self-start md:self-auto"
            >
              <CloudOff className="w-3.5 h-3.5" />
              Not Synced • Login to Backup
            </button>
          )}
        </div>

        {measurements.length === 0 ? (
          <div className="w-full py-20 flex flex-col items-center justify-center text-center bg-white rounded-3xl border border-slate-200/60 shadow-sm">
            <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center text-slate-200 mb-6">
              <MapIcon className="w-10 h-10" />
            </div>
            <h2 className="text-xl font-bold text-slate-800">No saved measurements yet</h2>
            <p className="text-slate-500 mt-2 max-w-xs">
              Start measuring areas on the Map or an Image and click "Save" to build your calculation history.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
          {measurements.map((m) => {
            const unit = allUnits.find(u => u.id === m.unit) || allUnits[0];
            const isExpanded = expandedId === m.id;
            return (
              <div 
                key={m.id}
                className="group bg-white rounded-2xl border border-slate-200/60 shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-300 overflow-hidden flex flex-col"
              >
                <div className="p-5 flex-1">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                        {m.mode === 'map' ? <MapIcon className="w-5 h-5" /> : <ImageIcon className="w-5 h-5" />}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-sm group-hover:text-indigo-600 transition-colors truncate max-w-[150px] sm:max-w-none">{m.title}</h3>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold uppercase mt-0.5 tracking-wider">
                          <Calendar className="w-3 h-3" />
                          {new Date(m.timestamp).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                       <button 
                        onClick={() => deleteMeasurement(m.id)}
                        className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <span className="block text-[8px] font-black uppercase text-slate-400 leading-none mb-1.5">Total Area</span>
                      <span className="text-sm font-black text-slate-800 tabular-nums">
                        {m.area.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
                        <span className="text-[10px] font-bold text-slate-400 ml-1 italic">{unit.name}</span>
                      </span>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <span className="block text-[8px] font-black uppercase text-slate-400 leading-none mb-1.5">Perimeter</span>
                      <span className="text-sm font-black text-slate-800 tabular-nums">
                        {m.perimeter.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                        <span className="text-[10px] font-bold text-slate-400 ml-1 italic">{m.perimeterUnit}</span>
                      </span>
                    </div>
                  </div>

                  {m.layers && m.layers.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedId(isExpanded ? null : m.id);
                        }}
                        className="flex items-center justify-between w-full text-[10px] font-black uppercase tracking-wider text-slate-400 hover:text-indigo-600 transition-all"
                      >
                        <div className="flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5" />
                          {m.layers.length} Components
                        </div>
                        <ChevronRight className={`w-3.5 h-3.5 transition-transform duration-300 ${isExpanded ? 'rotate-90' : ''}`} />
                      </button>
                      
                      {isExpanded && (
                        <div className="mt-3 space-y-2 animate-in fade-in slide-in-from-top-2">
                          {m.layers.map((layer, idx) => (
                            <div key={idx} className="flex items-center justify-between p-2 bg-slate-50/50 rounded-lg border border-slate-100/50">
                              <span className="text-[10px] font-bold text-slate-600 truncate mr-2">{layer.name}</span>
                              <span className="text-[10px] font-black text-slate-800 tabular-nums">
                                {layer.area.toLocaleString(undefined, { maximumFractionDigits: 2 })} {unit.symbol}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <button 
                  onClick={() => handleOpen(m)}
                  className="w-full py-3 bg-slate-50 group-hover:bg-indigo-600 text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-white transition-all border-t border-slate-100 group-hover:border-indigo-600 flex items-center justify-center gap-2"
                >
                  View Details
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            );
        })}
      </div>
    )}
  </div>
</div>
  );
}
