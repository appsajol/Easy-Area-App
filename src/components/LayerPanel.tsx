import React from 'react';
import { Layers, Trash2, X } from 'lucide-react';
import { useMeasurements } from '../context/MeasurementContext';
import { cn } from '../lib/utils';

interface LayerPanelProps {
  layers: { id: string, name: string, points: any[], area: number }[];
  activeArea?: number;
  onDelete: (id: string) => void;
  onClose: () => void;
  unitSymbol: string;
  selectedLayerId?: string | null;
  onSelectLayer?: (id: string | null) => void;
}

export function LayerPanel({ 
  layers, 
  activeArea, 
  onDelete, 
  onClose, 
  unitSymbol,
  selectedLayerId,
  onSelectLayer
}: LayerPanelProps) {
  const layersTotal = layers.reduce((acc, layer) => acc + layer.area, 0);
  const totalArea = layersTotal + (activeArea || 0);

  return (
    <div className="absolute top-20 right-4 z-[7000] w-64 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in slide-in-from-right-4">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-indigo-600" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Measurements</h3>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-slate-200 rounded-lg transition-all">
          <X className="w-4 h-4 text-slate-400" />
        </button>
      </div>

      <div className="max-h-64 overflow-y-auto p-2 space-y-1">
        {layers.length === 0 && (!activeArea || activeArea === 0) ? (
          <p className="text-center py-8 text-[10px] text-slate-400 font-medium italic">No layers added yet.</p>
        ) : (
          <>
            {layers.map((layer) => (
              <div 
                key={layer.id} 
                onClick={() => onSelectLayer?.(selectedLayerId === layer.id ? null : layer.id)}
                className={cn(
                  "flex items-center justify-between p-2 rounded-xl group transition-all border cursor-pointer",
                  selectedLayerId === layer.id 
                    ? "bg-indigo-50 border-indigo-200" 
                    : "hover:bg-slate-50 border-transparent hover:border-slate-100"
                )}
              >
                <div className="flex flex-col">
                  <span className={cn(
                    "text-[10px] font-bold",
                    selectedLayerId === layer.id ? "text-indigo-700" : "text-slate-700"
                  )}>{layer.name}</span>
                  <span className={cn(
                    "text-[9px] tabular-nums",
                    selectedLayerId === layer.id ? "text-indigo-400" : "text-slate-400"
                  )}>
                    {layer.area.toLocaleString(undefined, { maximumFractionDigits: 2 })} {unitSymbol}
                  </span>
                </div>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(layer.id);
                  }}
                  className="p-1.5 opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            
            {activeArea && activeArea > 0 ? (
              <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-100/50">
                <div className="flex flex-col">
                  <span className="text-[10px] font-black uppercase text-indigo-600 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse" />
                    Active Area
                  </span>
                  <span className="text-[9px] text-indigo-400 tabular-nums font-bold">
                    {activeArea.toLocaleString(undefined, { maximumFractionDigits: 2 })} {unitSymbol}
                  </span>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      {(layers.length > 0 || (activeArea && activeArea > 0)) && (
        <div className="p-3 bg-indigo-600 text-white flex items-center justify-between">
          <span className="text-[9px] font-black uppercase tracking-widest opacity-80">Final Total</span>
          <span className="text-xs font-mono font-bold tabular-nums">
            {totalArea.toLocaleString(undefined, { maximumFractionDigits: 2 })} {unitSymbol}
          </span>
        </div>
      )}
    </div>
  );
}
